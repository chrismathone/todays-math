import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StudioView from "@/components/unified/StudioView";
import { DevAiProvider } from "@/components/unified/useDevAi";
import type { StudioSessionData } from "@/components/unified/studioSessionStore";
import type { EnglishExtractPageRegions } from "@/contracts/englishExtract.contract";

/**
 * 오늘 영어 «문제 추출» — 수학 «문제 추출»에만 있던 두 확인을 영어 화면에 배선했나(2026-12-08 원장님 «수학 «문제 추출»에만
 * 있는 두 기능을 영어에도 넣는다»). 판단은 `studioEnglishPageCheck.ts` · `useStudioAi.ts` 의 시험이 자세히 본다.
 *  ① 거꾸로 스캔된 쪽 — 쪽 인식 응답이 `upsideDown: true` 면 그 쪽을 180° 돌려 한 번 더 인식한다(그 쪽만 AI 한 번 더).
 *  ② PDF 글자층 — 그 쪽 문항 · 머리 읽기가 다 끝나면 읽은 글을 글자층과 견줘 수학과 같은 자리(작업 진행 상세)에 경고한다.
 * 유료 AI 는 부르지 않는다 — 쪽 · 읽기 응답은 모두 대역이다.
 */
const fixture = JSON.parse(
  readFileSync(
    path.resolve(
      __dirname,
      "../fixtures/english-extract/yeongjin-g1-regions.json",
    ),
    "utf8",
  ),
) as { pages: EnglishExtractPageRegions[] };

const store = vi.hoisted(() => ({
  saved: null as unknown,
  saves: [] as unknown[],
  textLayer: "",
}));
vi.mock("@/components/unified/studioSessionStore", () => ({
  StudioSessionStore: class {
    load = async () => store.saved;
    save = async (data: unknown) => {
      store.saves.push(structuredClone(data));
    };
    clear = async () => {};
    retain() {}
    release() {}
  },
}));
vi.mock("pdfjs-dist", () => ({
  version: "test",
  GlobalWorkerOptions: {},
  OPS: {},
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: 1,
      getPage: async (number: number) => ({
        cleanup() {},
        getViewport: ({ scale }: { scale: number }) => ({
          width: 400 * scale,
          height: 560 * scale,
        }),
        // PDF 글자층 — 스캔 PDF 는 비어 있다
        getTextContent: async () => ({
          items: store.textLayer ? [{ str: store.textLayer }] : [],
        }),
        getOperatorList: async () => ({ fnArray: [], argsArray: [] }),
        render: ({ canvas }: { canvas: HTMLCanvasElement }) => {
          canvas.dataset.page = String(number);
          return { promise: Promise.resolve(), cancel() {} };
        },
      }),
      loadingTask: { destroy: async () => {} },
    }),
    destroy: async () => {},
  }),
}));
vi.mock("@/components/math/ProblemContent", () => ({
  ProblemContent: ({ content }: { content: string }) => <div>{content}</div>,
}));

const ENGLISH_PAGE = "/api/english/extract/page";
const ENGLISH_READ = "/api/english/extract/read";
const posts: { url: string; body: Record<string, unknown> }[] = [];
const pagePosts = () => posts.filter((post) => post.url === ENGLISH_PAGE);
const readPosts = () => posts.filter((post) => post.url === ENGLISH_READ);
/** 쪽 인식의 답 — 몇 번째 쪽 요청인지(1부터)를 받는다 */
let respondPage: (call: number) => Record<string, unknown>;
const regions = (extra: Record<string, unknown> = {}) => ({
  regions: fixture.pages[0].regions,
  columns: 2,
  detectedGrade: null,
  warnings: [],
  ...extra,
});

/** 문항마다 지문 — 읽은 글과 PDF 글자층이 같은 글을 갖는다 */
const PASSAGES: Record<string, string> = {
  "1": "Volunteers planted thousands of mangrove seedlings along the eroding shoreline, hoping the roots would stabilize sediment and shelter juvenile fish.",
  "2": "Researchers compared handwritten lecture notes with typed transcripts and discovered that summarizing ideas improved long-term retention considerably.",
  "3": "Ancient merchants traveled across deserts carrying spices, textiles, and porcelain, exchanging languages and customs at every oasis settlement.",
  "4": "Engineers designed lightweight bicycles from bamboo frames, demonstrating that renewable materials could rival expensive aluminum components.",
};
const GROUP = "[3~4] 다음 글을 읽고 물음에 답하시오.";
const PDF_TEXT = [
  "2019학년도 2학기 중간고사 1학년 영어",
  GROUP,
  ...["1", "2", "3", "4"].map(
    (label) =>
      `${label}. 다음 글의 주제로 가장 적절한 것은? [2.7점] ${PASSAGES[label]}`,
  ),
].join(" ");
/** 읽기의 답 — `withPassage` 가 거짓이면 지문을 못 읽은 것처럼 빈칸으로 */
let withPassage = true;
let holdReads: Promise<void> | null = null;
const readAnswer = (body: Record<string, unknown>) =>
  body.kind === "group"
    ? Response.json({
        kind: "group",
        fields: { instruction: GROUP, passage: "", notes: [], warnings: [] },
      })
    : Response.json({
        kind: "question",
        fields: {
          prompt: "다음 글의 주제로 가장 적절한 것은?",
          points: 2.7,
          given: "",
          passage: withPassage ? PASSAGES[String(body.label)] : "",
          notes: [],
          options: [],
          optionHeader: null,
          figure: null,
          warnings: [],
        },
      });

beforeEach(() => {
  store.saved = null;
  store.saves = [];
  store.textLayer = "";
  posts.length = 0;
  withPassage = true;
  holdReads = null;
  respondPage = () => regions();
  vi.stubGlobal("indexedDB", {});
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 420;
      naturalHeight = 120;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(value: string) {
        if (value) queueMicrotask(() => this.onload?.());
      }
    },
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === "POST") {
        const body = JSON.parse(init.body as string) as Record<string, unknown>;
        posts.push({ url, body });
        if (url === ENGLISH_PAGE)
          return Response.json(respondPage(pagePosts().length));
        if (url === ENGLISH_READ) {
          if (holdReads) await holdReads;
          return readAnswer(body);
        }
        return Response.json({ error: "모르는 경로" }, { status: 500 });
      }
      return Response.json({
        enabled: false,
        mode: "subscription-cli",
        defaultProvider: "codex",
        providers: [],
      });
    }),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy({}, { get: () => vi.fn() }) as CanvasRenderingContext2D,
  );
  // 쪽 그림은 «page1», 돌린 쪽 그림(새 캔버스)은 «turned»
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(
    function (this: HTMLCanvasElement) {
      return this.dataset.page
        ? `data:image/png;base64,page${this.dataset.page}`
        : "data:image/png;base64,dHVybmVk";
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 1000,
    bottom: 1400,
    width: 1000,
    height: 1400,
    toJSON() {},
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function pdf(name: string) {
  const file = new File(["%PDF"], name, { type: "application/pdf" });
  Object.defineProperty(file, "arrayBuffer", {
    value: async () => new ArrayBuffer(8),
  });
  return file;
}
function open() {
  return render(
    <DevAiProvider>
      <StudioView subject="english" onAdd={vi.fn()} onExport={vi.fn()} />
    </DevAiProvider>,
  );
}
const listLabels = () =>
  Array.from(
    screen.getByLabelText("자른 문제 목록").querySelectorAll("strong"),
  ).map((item) => item.textContent?.replace(/^문제 0*(\d+)$/, "$1"));
async function startExam() {
  const input = screen.getByLabelText("PDF 또는 이미지 파일 가져오기");
  await waitFor(() => expect(input).toBeEnabled());
  await act(async () => {
    fireEvent.change(input, { target: { files: [pdf("영어 시험.pdf")] } });
  });
  const start = await screen.findByRole("button", { name: "이 순서로 시작 →" });
  await waitFor(() => expect(start).toBeEnabled());
  fireEvent.click(start);
}
const lastSave = () => store.saves.at(-1) as StudioSessionData;
const questionReads = () =>
  readPosts().filter((post) => post.body.kind === "question");

describe("① 거꾸로 스캔된 쪽 — 수학처럼 한 번만 돌려 그 쪽만 다시 인식", () => {
  it("쪽 인식이 뒤집혔다고 하면 원본 쪽을 180° 돌리고 돌린 그림으로 한 번 더 보낸다 — 문항 · 읽기는 돌린 결과로만", async () => {
    respondPage = (call) => regions(call === 1 ? { upsideDown: true } : {});
    open();
    await startExam();
    await waitFor(() => expect(listLabels()).toEqual(["1", "2", "3", "4"]));
    expect(pagePosts()).toHaveLength(2);
    expect(pagePosts()[0].body.imageDataUrl).toBe(
      "data:image/png;base64,page1",
    );
    // 두 번째는 돌린 캔버스로 그린 쪽 그림이다
    expect(pagePosts()[1].body.imageDataUrl).toBe(
      "data:image/png;base64,dHVybmVk",
    );
    await waitFor(() =>
      expect(lastSave().sources[0].pageRotations).toEqual({ 1: 180 }),
    );
    // 뒤집힌 첫 결과는 넣지 않았다 — 문항마다 한 번씩만 읽는다
    await waitFor(() => expect(questionReads()).toHaveLength(4));
    expect(
      questionReads()
        .map((post) => post.body.label)
        .sort(),
    ).toEqual(["1", "2", "3", "4"]);
  });

  it("뒤집히지 않은 쪽은 한 번만 보낸다", async () => {
    open();
    await startExam();
    await waitFor(() => expect(listLabels()).toEqual(["1", "2", "3", "4"]));
    await waitFor(() => expect(questionReads()).toHaveLength(4));
    expect(pagePosts()).toHaveLength(1);
  });
});

describe("② PDF 글자층 — 그 쪽 읽기가 다 끝나면 읽은 글과 견줘 수학과 같은 자리에 경고", () => {
  const openDetails = async () =>
    fireEvent.click(
      await screen.findByRole("button", { name: /^작업 진행 상세/ }),
    );
  const warningLine = /^1쪽 · PDF 원문 낱말 중 \d+%만 인식 결과에 있음/;

  it("지문을 못 읽은 쪽은 읽기가 다 끝난 뒤에 경고한다 — 읽는 동안에는 견주지 않는다", async () => {
    store.textLayer = PDF_TEXT;
    withPassage = false;
    let release!: () => void;
    holdReads = new Promise((resolve) => {
      release = resolve;
    });
    open();
    await startExam();
    await waitFor(() => expect(listLabels()).toEqual(["1", "2", "3", "4"]));
    await waitFor(() => expect(readPosts().length).toBeGreaterThan(0));
    await openDetails();
    expect(screen.queryByText(warningLine)).toBeNull();
    await act(async () => {
      release();
    });
    expect(await screen.findByText(warningLine)).toBeInTheDocument();
    // 빠진 낱말에 지문의 영어 낱말이 선다(수학과 같은 줄)
    expect(screen.getByText(/^빠진 낱말: /).textContent).toMatch(/[a-z]{8,}/);
    await waitFor(() =>
      expect(lastSave().completedPages?.[0]?.textLayerWarning?.rule).toBe(
        "text-layer-mismatch",
      ),
    );
  });

  it("다 읽은 쪽 · 글자층이 없는 쪽(스캔)은 경고하지 않는다", async () => {
    store.textLayer = PDF_TEXT;
    open();
    await startExam();
    await waitFor(() => expect(questionReads()).toHaveLength(4));
    await waitFor(() =>
      expect(lastSave().crops.every((crop) => crop.english?.read)).toBe(true),
    );
    await openDetails();
    expect(screen.queryByText(/PDF 원문 낱말 중/)).toBeNull();
    cleanup();

    store.textLayer = "";
    withPassage = false;
    posts.length = 0;
    open();
    await startExam();
    await waitFor(() => expect(questionReads()).toHaveLength(4));
    await waitFor(() =>
      expect(lastSave().crops.every((crop) => crop.english?.read)).toBe(true),
    );
    await openDetails();
    expect(screen.queryByText(/PDF 원문 낱말 중/)).toBeNull();
  });
});
