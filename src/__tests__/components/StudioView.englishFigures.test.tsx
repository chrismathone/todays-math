import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StudioView from "@/components/unified/StudioView";
import { DevAiProvider } from "@/components/unified/useDevAi";
import type { StudioSessionData } from "@/components/unified/studioSessionStore";
import type { EnglishExtractPageRegions } from "@/contracts/englishExtract.contract";

/**
 * 오늘 영어 «문제 추출»의 도형(2026-12-08 원장님 «수학의 도형 엔진을 빌려오면 … 도표같은건 그려낼수 있을텐데» ·
 * «필요한건 당겨써야지. 따로 만들필요 전혀 없지» · «진행 막대 포함 모든 과정을 시험지만 다르고 일치하게»).
 * 수학 작업실의 도형 경로를 그대로 쓴다 — 이 파일은 영어 화면에 그것이 배선됐는지를 잰다.
 *  ② 쪽 인식이 찾은 도형이 그 문항의 «내부 도형» 상자로 선다 · «도형 추가» · 옮기기 · 지우기(다시 묶어도 안 살아난다).
 *  ③ 수학처럼 ② 에서는 다시 그리지 않고 ③ 에 들어오면 그때 보낸다(같은 `figure-redraw` · 같은 진행 띠 «도형»).
 * 유료 AI 는 부르지 않는다 — 쪽 · 읽기 · 도형 응답은 모두 대역이다.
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
      numPages: 2,
      getPage: async (number: number) => ({
        cleanup() {},
        getViewport: ({ scale }: { scale: number }) => ({
          width: 400 * scale,
          height: 560 * scale,
        }),
        getTextContent: async () => ({ items: [] }),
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
const AI = "/api/dev/unified/ai";
const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect x="10" y="10" width="20" height="40"/><text x="10" y="58">2019</text></svg>';
const posts: { url: string; body: Record<string, unknown> }[] = [];
/** 1쪽 2번 문항 안의 도표 하나(쪽 0~1000) — 2번 영역은 left 79 · top 496 · 429 × 357 */
const CHART = { left: 120, top: 600, width: 300, height: 150 };
let figureReady = true;
let holdRedraw: Promise<void> | null = null;

const pageResponse = (page: number) =>
  Response.json({
    regions: fixture.pages[page - 1].regions.map((region) =>
      page === 1 && region.label === "2"
        ? { ...region, figures: [CHART] }
        : region,
    ),
    columns: 2,
    detectedGrade: null,
    warnings: [],
  });
const readAnswer = (body: Record<string, unknown>) =>
  body.kind === "group"
    ? Response.json({
        kind: "group",
        fields: {
          instruction: "다음 글을 읽고 물음에 답하시오.",
          passage: "Shared passage.",
          notes: [],
          warnings: [],
        },
      })
    : Response.json({
        kind: "question",
        fields: {
          prompt: `${String(body.label)}번 발문`,
          points: null,
          given: "",
          passage: "A passage.",
          notes: [],
          options: ["a", "b", "c", "d", "e"],
          optionHeader: null,
          figure: body.label === "2" ? "Internet Use (2019)" : null,
          warnings: [],
        },
      });
const redraws = () =>
  posts.filter(
    (post) => post.url === AI && post.body.action === "figure-redraw",
  );

beforeEach(() => {
  store.saved = null;
  store.saves = [];
  posts.length = 0;
  figureReady = true;
  holdRedraw = null;
  // 세션 저장소 대역이 불리도록 — 영어판은 이 브라우저(IndexedDB)에만 둔다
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
          return pageResponse(
            Number(/page(\d+)$/.exec(String(body.imageDataUrl))?.[1]),
          );
        if (url === ENGLISH_READ) return readAnswer(body);
        if (url === AI && body.action === "figure-redraw") {
          if (holdRedraw) await holdRedraw;
          return Response.json({
            provider: body.provider,
            action: "figure-redraw",
            result: {
              content: "",
              answer: "",
              solution: "",
              warnings: [],
              svg: SVG,
            },
          });
        }
        return Response.json({ error: "모르는 경로" }, { status: 500 });
      }
      // 도형이 가는 AI 연결(수학과 같은 `/ai`) — 영어 쪽 인식 · 읽기는 이것을 보지 않는다
      return Response.json({
        enabled: figureReady,
        mode: "subscription-cli",
        defaultProvider: "codex",
        providers: figureReady
          ? [
              {
                id: "codex",
                label: "Codex",
                status: "ready",
                detail: "사용 가능",
                image: true,
              },
            ]
          : [],
      });
    }),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy({}, { get: () => vi.fn() }) as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(
    function (this: HTMLCanvasElement) {
      return this.dataset.page
        ? `data:image/png;base64,page${this.dataset.page}`
        : "data:image/png;base64,Y3JvcA==";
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
  await waitFor(() => expect(listLabels()).toContain("2"));
}
const lastSave = () => store.saves.at(-1) as StudioSessionData | undefined;
const savedCrop = (label: string) =>
  lastSave()?.crops.find((crop) => crop.english?.label === label);
const figureBox = (name: string) =>
  screen.queryByRole("button", {
    name: new RegExp(`^${name} 영역( · 완료)?$`),
  });
const questionBox = (label: string) =>
  screen.getAllByRole("button", {
    name: new RegExp(`^문제 ${label}( · .+)? 영역( · 완료)?$`),
  })[0];
const page = (x: number) => x / 1000;

describe("② 내부 도형 — 수학 도형 상자 그대로", () => {
  it("쪽 인식이 찾은 도표가 그 문항의 «도형 2-1» 상자로 서고(쪽 좌표 · 조각 열쇠), 검수 칸 · 쪽 셈에 보인다 — ② 에서는 다시 그리지 않는다", async () => {
    open();
    await startExam();
    expect(
      await screen.findByRole("button", { name: "도형 2-1 영역" }),
    ).toBeVisible();
    await waitFor(() => {
      const two = savedCrop("2")!;
      expect(two.figures).toHaveLength(1);
      expect(two.figures![0]).toMatchObject({
        detected: true,
        part: two.english!.parts.find((part) => part.role === "own")!.key,
      });
      expect(two.figures![0].rect.x).toBeCloseTo(page(CHART.left));
      expect(two.figures![0].rect.y).toBeCloseTo(page(CHART.top));
      expect(two.figures![0].rect.width).toBeCloseTo(page(CHART.width));
      expect(two.english!.figureSeeds).toEqual([two.figures![0].id]);
    });
    // 도형 없는 문항에는 칸이 없다 — 옛 저장본과 같은 꼴
    expect(savedCrop("1")).not.toHaveProperty("figures");
    expect(screen.getByText(/^\d+문제 · 1도형$/)).toBeVisible();
    fireEvent.click(questionBox("2"));
    const review = within(await screen.findByLabelText("내부 도형 검수"));
    expect(review.getByText("내부 도형 1")).toBeVisible();
    expect(review.getByRole("button", { name: "도형 2-1" })).toBeVisible();
    // 수학처럼 ② 에서는 도형을 만들지 않는다(원장님 2026-09-21 — 칸을 고친 뒤 두 번 만들지 않게)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(redraws()).toEqual([]);
  });

  it("«도형 추가»는 고른 문항의 본문 조각 안에 상자를 더하고, 옮기면 다시 잘라 «찾은 도형» 표시를 걷고, 지운 도형은 다시 묶어도 살아나지 않는다", async () => {
    open();
    await startExam();
    await screen.findByRole("button", { name: "도형 2-1 영역" });
    // 1번에 도형을 더한다 — 키보드로 영역 지정(끌기와 같은 저장 길)
    fireEvent.click(questionBox("1"));
    fireEvent.click(screen.getByRole("button", { name: "도형 추가" }));
    const surface = screen.getByRole("group", { name: "문제 자르기 영역" });
    fireEvent.keyDown(surface, { key: "ArrowDown" });
    fireEvent.keyDown(surface, { key: "Enter" });
    expect(
      await screen.findByRole("button", { name: "도형 1-1 영역" }),
    ).toBeVisible();
    await waitFor(() => expect(savedCrop("1")?.figures).toHaveLength(1));
    const one = savedCrop("1")!;
    const part = one.english!.parts.find((item) => item.role === "own")!;
    const added = one.figures![0];
    expect(added.part).toBe(part.key);
    expect(added).not.toHaveProperty("detected");
    // 조각 안 — 수학 «도형은 문제 영역 안»과 같은 울타리
    expect(added.rect.x).toBeGreaterThanOrEqual(part.rect.x);
    expect(added.rect.y).toBeGreaterThanOrEqual(part.rect.y);
    expect(added.rect.x + added.rect.width).toBeLessThanOrEqual(
      part.rect.x + part.rect.width + 1e-9,
    );
    expect(added.rect.y + added.rect.height).toBeLessThanOrEqual(
      part.rect.y + part.rect.height + 1e-9,
    );

    // 찾은 도형을 옮긴다 — 자리가 바뀌면 손댄 도형(다시 인식이 바꾸지 않는다)
    fireEvent.click(screen.getByRole("button", { name: "선택" }));
    const before = savedCrop("2")!.figures![0];
    fireEvent.keyDown(screen.getByRole("button", { name: "도형 2-1 영역" }), {
      key: "ArrowUp",
      shiftKey: true,
    });
    await waitFor(() =>
      expect(savedCrop("2")!.figures![0].rect.y).toBeLessThan(before.rect.y),
    );
    expect(savedCrop("2")!.figures![0]).not.toHaveProperty("detected");
    expect(savedCrop("2")!.figures![0].id).toBe(before.id);

    // 지운다 — 1번 상자를 옮겨 다시 묶어도(영역이 바뀐다) 2번 도형은 살아나지 않는다
    fireEvent.keyDown(screen.getByRole("button", { name: "도형 2-1 영역" }), {
      key: "Delete",
    });
    await waitFor(() => expect(figureBox("도형 2-1")).toBeNull());
    fireEvent.keyDown(questionBox("1"), { key: "ArrowDown" });
    await waitFor(() =>
      expect(
        Object.values(lastSave()?.english?.pages ?? {})
          .flat()
          .some((region) => region.edited),
      ).toBe(true),
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(figureBox("도형 2-1")).toBeNull();
    expect(savedCrop("2")!.figures ?? []).toEqual([]);
    expect(savedCrop("2")!.english!.figureSeeds).toEqual([before.id]);
  });
});

/**
 * 원장님 2026-12-08 «영어는 사실상 대부분의 문제에서 '도형'이 존재하지 않기 때문에, 특별히 도형을 크롭한다는
 * 이런 문구는 없애도 될거같은데. 필요할때만 크롭이 스마트하게 되면 좋을듯» — 영어판의 «도형» 말은 도형이
 * 있을 때만 선다. «도형 추가» 도구는 그대로 둔다(도표가 있는 문항에서 쓴다). 수학은 그대로.
 */
describe("② 도형 말은 도형이 있을 때만 선다(영어)", () => {
  it("도형 1 이면 검수 칸 묶음 · «N도형» 셈 · «내부 도형» 범례가 서고, 지우면 사라지며, «도형 추가»를 고르면 범례만 다시 선다", async () => {
    open();
    await startExam();
    await screen.findByRole("button", { name: "도형 2-1 영역" });
    // 탭 이름 — «도형»이 없다
    expect(
      within(screen.getByRole("navigation", { name: "원본 범위 작업" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["원본 가져오기", "문제 잘라내기"]);
    // 도형 1 — 지금처럼 모두 보인다
    fireEvent.click(questionBox("2"));
    const review = within(await screen.findByLabelText("내부 도형 검수"));
    expect(review.getByText("내부 도형 1")).toBeVisible();
    expect(screen.getByText(/^\d+문제 · 1도형$/)).toBeVisible();
    expect(screen.getByText("내부 도형")).toBeVisible();
    // 도형이 없는 문항 — 묶음 전체가 서지 않는다
    fireEvent.click(questionBox("1"));
    await waitFor(() =>
      expect(screen.queryByLabelText("내부 도형 검수")).toBeNull(),
    );
    expect(screen.queryByText("지정한 도형이 없습니다")).toBeNull();
    // 도형을 지우면(쪽에 도형 0) 셈 · 범례에서도 «도형»이 빠진다
    fireEvent.click(questionBox("2"));
    fireEvent.click(
      within(await screen.findByLabelText("내부 도형 검수")).getByRole(
        "button",
        { name: "도형 2-1 삭제" },
      ),
    );
    await waitFor(() => expect(figureBox("도형 2-1")).toBeNull());
    expect(screen.queryByLabelText("내부 도형 검수")).toBeNull();
    expect(screen.getByText(/^\d+문제$/)).toBeVisible();
    expect(screen.queryByText(/도형$/)).toBeNull();
    expect(screen.queryByText("내부 도형")).toBeNull();
    expect(screen.getByText("문제 영역")).toBeVisible();
    // 도구는 그대로 — 고르면 범례가 다시 선다(긋는 상자의 색을 읽는 말)
    fireEvent.click(screen.getByRole("button", { name: "도형 추가" }));
    expect(screen.getByText("내부 도형")).toBeVisible();
  });
});

describe("③ 다시 그리기 — 수학과 같은 때 · 같은 경로 · 같은 진행 띠", () => {
  it("③ 에 들어오면 그때 figure-redraw 를 보내고(도표 지시) 진행 띠 «도형»에 «도형 2-1 생성 중» — 끝나면 SVG 가 카드 · 저장에 남고 다시 보내지 않는다", async () => {
    open();
    await startExam();
    await screen.findByRole("button", { name: "도형 2-1 영역" });
    let release!: () => void;
    holdRedraw = new Promise((resolve) => {
      release = resolve;
    });
    expect(redraws()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: /^2 문항 검토 \d+$/ }));
    await waitFor(() => expect(redraws()).toHaveLength(1));
    const [request] = redraws();
    expect(request.body).toMatchObject({
      action: "figure-redraw",
      imageDataUrl: expect.stringMatching(/^data:image\//),
    });
    expect(String(request.body.content)).toMatch(
      /^인쇄된 도표 · 그래프 · 그림을 도형 엔진으로/,
    );
    // 진행 띠 — 수학과 같은 «도형» 칸, 펼치면 이름은 인쇄된 번호
    fireEvent.click(
      await screen.findByRole("button", { name: /작업 진행 상세/ }),
    );
    expect(await screen.findByText("도형 2-1 생성 중")).toBeInTheDocument();
    const card = await screen.findByRole("article", {
      name: "문제 2 인식 결과",
    });
    expect(within(card).getByText("도형 1개")).toBeVisible();
    await act(async () => {
      release();
    });
    await waitFor(() =>
      expect(savedCrop("2")!.figures![0].svg).toContain("<rect"),
    );
    expect(savedCrop("2")!.figures![0].originalImage).toMatch(
      /^data:image\/png/,
    );
    // SVG 가 끝난 도형은 «도형 N개» 칸에서 빠지고 그림을 눌러 고친다(수학 카드와 같다)
    await waitFor(() =>
      expect(within(card).queryByText(/도형 2-1 · 원본/)).toBeNull(),
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(redraws()).toHaveLength(1);
  });

  it("AI 연결이 꺼져 있으면(영어 쪽 인식 · 읽기는 돈다) 보내지 않고 «SVG 생성»이 잠긴다", async () => {
    figureReady = false;
    open();
    await startExam();
    await screen.findByRole("button", { name: "도형 2-1 영역" });
    fireEvent.click(screen.getByRole("button", { name: /^2 문항 검토 \d+$/ }));
    const card = await screen.findByRole("article", {
      name: "문제 2 인식 결과",
    });
    expect(
      within(card).getByText(/도형 2-1 · 원본 크롭 · SVG 미생성/),
    ).toBeVisible();
    expect(
      within(card).getByRole("button", { name: "SVG 생성" }),
    ).toBeDisabled();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(redraws()).toEqual([]);
  });
});
