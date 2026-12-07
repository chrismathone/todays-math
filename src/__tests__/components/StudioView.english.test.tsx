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
 * 오늘 영어 «문제 추출»(2026-12-07 원장님 «시안이 왜 필요해. 수학하고 같은 디자인하면되잖아»).
 * 수학 «문제 추출»(`StudioView`)을 그대로 쓰고, 영어에서 달라지는 것만 본다.
 * - 단계 띠는 쪽 순서 · ① 영역 지정 · ② 문항 검토까지(④ 양식 구성 · 출력 없음).
 * - 담기 · 해설 · 도형 · «기출분석 하기» · «내 보관함 저장»이 없다.
 * - 쪽 인식은 `POST /api/english/extract/page` — 개발용 AI 연결(수학 `/ai`)을 부르지 않는다.
 * - 쪽마다 영역을 살아 있는 쪽 차례대로 묶어 문항 하나 = 크롭 하나(영진고 8쪽 → 29문항).
 * 유료 AI 는 부르지 않는다 — 쪽 응답은 시험대 픽스처를 계약 꼴로 돌려준다.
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
  constructed: [] as unknown[][],
  saves: [] as unknown[],
}));
vi.mock("@/components/unified/studioSessionStore", () => ({
  StudioSessionStore: class {
    constructor(...args: unknown[]) {
      store.constructed.push(args);
    }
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
      numPages: 8,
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
const posts: { url: string; body: Record<string, unknown> }[] = [];
let respond: (page: number) => Response;
const pageResponse = (page: number) =>
  Response.json({
    regions: fixture.pages[page - 1].regions,
    columns: 2,
    detectedGrade: {
      grade: "고1",
      confidence: "high",
      evidence: "영진고 1학년",
    },
    warnings: [],
  });

beforeEach(() => {
  store.saved = null;
  store.constructed = [];
  store.saves = [];
  posts.length = 0;
  respond = pageResponse;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  // 이어 붙이기는 잘라 둔 조각 그림을 다시 읽는다 — jsdom 은 그림을 안 읽으므로 크기만 있는 대역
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
          return respond(
            Number(/page(\d+)$/.exec(String(body.imageDataUrl))?.[1]),
          );
        return Response.json({ error: "수학 경로" }, { status: 500 });
      }
      // 개발용 AI 연결은 꺼져 있다 — 영어 쪽 인식은 그것을 보지 않는다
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
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(
    function (this: HTMLCanvasElement) {
      return this.dataset.page
        ? `data:image/png;base64,page${this.dataset.page}`
        : "data:image/png;base64,Y3JvcA==";
    },
  );
  // 상자를 방향키로 옮기려면 쪽 칸의 크기가 있어야 한다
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

function open(props: Partial<Parameters<typeof StudioView>[0]> = {}) {
  return render(
    <DevAiProvider>
      <StudioView
        subject="english"
        onAdd={vi.fn()}
        onExport={vi.fn()}
        {...props}
      />
    </DevAiProvider>,
  );
}

const LABELS = [
  ...Array.from({ length: 24 }, (_, index) => String(index + 1)),
  ...Array.from({ length: 5 }, (_, index) => `서술형 ${index + 1}`),
];
const listLabels = () =>
  Array.from(
    screen.getByLabelText("자른 문제 목록").querySelectorAll("strong"),
  ).map((item) => item.textContent);
const boxes = (name: string) =>
  screen.queryAllByRole("button", { name: `${name} 영역` });

async function startExam() {
  const input = screen.getByLabelText("PDF 또는 이미지 파일 가져오기");
  await waitFor(() => expect(input).toBeEnabled());
  await act(async () => {
    fireEvent.change(input, {
      target: { files: [pdf("[영진고][1학년][영어][2019-2-중간].pdf")] },
    });
  });
  const start = await screen.findByRole("button", { name: "이 순서로 시작 →" });
  await waitFor(() => expect(start).toBeEnabled());
  fireEvent.click(start);
  await waitFor(() => expect(listLabels()).toEqual(LABELS));
}
const goToPage = (index: number) =>
  fireEvent.change(screen.getByRole("combobox", { name: "페이지 선택" }), {
    target: { value: String(index) },
  });
const lastSave = () => store.saves.at(-1) as StudioSessionData;
/** 다시 인식한 쪽의 답에서 한 문항을 뺀다 — 그 문항이 목록에서 사라지면 새 결과가 들어와 다시 묶인 것이다. */
const respondWithout = (target: number, label: string) => {
  respond = (page) =>
    page === target
      ? Response.json({
          regions: fixture.pages[page - 1].regions.filter(
            (region) => region.label !== label,
          ),
          columns: 2,
          detectedGrade: null,
          warnings: [],
        })
      : pageResponse(page);
};

describe("영어판 단계 띠와 숨기는 것", () => {
  it("단계 띠는 ①②③까지 — ④ 양식 구성 · 출력이 없고 ③은 다음 갈래에서 연다", async () => {
    open();
    await startExam();
    const steps = within(
      screen.getByRole("navigation", { name: "제작 단계 이동" }),
    );
    expect(
      steps.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["쪽 순서", "1 영역 지정", "2 문항 검토 29"]);
    expect(steps.getByRole("button", { name: /2 문항 검토/ })).toBeDisabled();
    expect(
      within(screen.getByRole("navigation", { name: "원본 범위 작업" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["원본 가져오기", "문제 잘라내기"]);
  });

  it("담기 · 해설 · 도형 · «기출분석 하기» · «내 보관함 저장»이 없다 — 넘겨받아도 세우지 않는다", async () => {
    open({ onExamAnalysis: vi.fn(), storageScope: "owner-a" });
    await startExam();
    const names = screen
      .getAllByRole("button")
      .map((button) => button.textContent ?? "");
    for (const hidden of [
      /담기|담음|담은 문항|내보내기/,
      /해설/,
      /도형/,
      /기출분석/,
      /에 저장/,
      /디지털화|OCR/,
    ])
      expect(names.filter((name) => hidden.test(name))).toEqual([]);
    expect(
      within(screen.getByLabelText("영역 편집 도구"))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["선택", "문제 추가", "삭제"]);
    expect(screen.queryByLabelText("내부 도형 검수")).toBeNull();
    expect(screen.queryByText("작업은 계정에 자동 저장됩니다.")).toBeNull();
  });
});

describe("쪽 인식 — POST /api/english/extract/page", () => {
  it("쪽마다 영어 경로를 부르고(수학 AI 경로 없음), 묶어서 29문항을 «1 … 24 · 서술형 1 … 5» 차례로 세운다", async () => {
    open();
    await startExam();
    expect(posts.map((post) => post.url)).toEqual(Array(8).fill(ENGLISH_PAGE));
    expect(posts[0].body).toEqual({
      imageDataUrl: expect.stringMatching(/^data:image\/png;base64,page\d$/),
      sourceName: "[영진고][1학년][영어][2019-2-중간].pdf",
    });
    expect(posts.map((post) => post.body.imageDataUrl).sort()).toEqual(
      Array.from(
        { length: 8 },
        (_, index) => `data:image/png;base64,page${index + 1}`,
      ),
    );
    // 학년 칸은 수학 그대로 — 쪽 인식이 고1 로 맞춘다
    expect(screen.getByRole("combobox", { name: "시험지 학년" })).toHaveValue(
      "auto",
    );
    expect(
      screen.getByRole("option", { name: "고1", selected: true }),
    ).toBeInTheDocument();
  });

  it("쪽 위 영역 — 6번은 본문 조각 둘, 머리 조각은 한 번만 «[5~8]» 로 그린다", async () => {
    open();
    await startExam();
    expect(boxes("[3~4]")).toHaveLength(1);
    expect(boxes("3")).toHaveLength(1);
    goToPage(1);
    await waitFor(() => expect(boxes("6")).toHaveLength(2));
    expect(boxes("[5~8]")).toHaveLength(1);
    expect(boxes("5")).toHaveLength(1);
    expect(boxes("7")).toHaveLength(1);
  });

  it("실패한 쪽은 수학처럼 쪽 오류로 남고 «이 페이지 재시도»가 영어 경로를 다시 부른다", async () => {
    respond = (page) =>
      page === 1
        ? Response.json(
            { error: "쪽 그림을 읽지 못했습니다." },
            { status: 422 },
          )
        : pageResponse(page);
    open();
    const input = screen.getByLabelText("PDF 또는 이미지 파일 가져오기");
    await waitFor(() => expect(input).toBeEnabled());
    await act(async () => {
      fireEvent.change(input, { target: { files: [pdf("영진고.pdf")] } });
    });
    const start = await screen.findByRole("button", {
      name: "이 순서로 시작 →",
    });
    await waitFor(() => expect(start).toBeEnabled());
    fireEvent.click(start);
    // 1쪽이 없으니 2쪽의 «이어지는» 6번이 1쪽 문항에 붙지 않는다 — 1 · 2 · 3 · 4 가 없다
    await waitFor(() => expect(listLabels()).toEqual(LABELS.slice(4)));
    fireEvent.click(
      await screen.findByRole("button", { name: /작업 진행 상세/ }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "쪽 그림을 읽지 못했습니다.",
    );
    respond = pageResponse;
    fireEvent.click(
      screen.getAllByRole("button", { name: "이 페이지 재시도" })[0],
    );
    await waitFor(() => expect(listLabels()).toEqual(LABELS));
    expect(posts.filter((post) => post.url === ENGLISH_PAGE)).toHaveLength(9);
  });
});

describe("고치기와 세션 저장", () => {
  beforeEach(() => {
    // 세션 저장소 대역이 불리도록 — 영어판은 이 브라우저(IndexedDB)에만 둔다
    vi.stubGlobal("indexedDB", {});
  });

  it("영어판은 계정 저장소가 아니라 따로 둔 이 브라우저 저장소에 둔다 — 크롭의 영어 칸과 쪽 영역을 그대로 담는다", async () => {
    open({ storageScope: "owner-a", documentId: "math-doc" });
    await startExam();
    expect(store.constructed[0]).toEqual([
      "english-extract:owner-a",
      undefined,
      { autoResume: true, localOnly: true },
    ]);
    await waitFor(() => expect(lastSave()?.crops).toHaveLength(29));
    const saved = lastSave();
    const six = saved.crops.find((crop) => crop.english?.label === "6")!;
    expect(six.english!.parts.map((part) => part.role)).toEqual([
      "group",
      "own",
      "own",
    ]);
    expect(six.page).toBe(2);
    expect(Object.keys(saved.english!.pages)).toHaveLength(8);
  });

  it("머리 조각을 옮기면 그 머리를 쓰는 문항(3 · 4)이 같이 바뀌고, 쪽을 다시 인식해도 고친 머리는 지킨다", async () => {
    open({ storageScope: "owner-a" });
    await startExam();
    fireEvent.click(screen.getByRole("button", { name: "선택" }));
    const head = boxes("[3~4]")[0];
    const top = head.style.top;
    head.focus();
    fireEvent.keyDown(head, { key: "ArrowDown", shiftKey: true });
    await waitFor(() => expect(boxes("[3~4]")[0].style.top).not.toBe(top));
    await waitFor(() => {
      const crops = lastSave().crops;
      const [three, four] = ["3", "4"].map((label) =>
        crops.find((crop) => crop.english?.label === label)!,
      );
      expect(three.english!.parts[0].rect.y).toBeGreaterThan(0.1809);
      expect(four.english!.parts[0].rect).toEqual(three.english!.parts[0].rect);
    });
    const moved = boxes("[3~4]")[0].style.top;
    respondWithout(1, "2");
    fireEvent.click(
      screen.getByRole("button", { name: "현재 1쪽만 다시 인식" }),
    );
    // 고치지 않은 영역은 새 결과로 바뀌고(2번이 빠진 답) 고친 머리는 그 자리에 남는다
    await waitFor(() =>
      expect(listLabels()).toEqual(LABELS.filter((label) => label !== "2")),
    );
    expect(posts).toHaveLength(9);
    expect(boxes("[3~4]")).toHaveLength(1);
    expect(boxes("[3~4]")[0].style.top).toBe(moved);
  });

  it("문항을 지우면 다시 묶어도 되살리지 않고, 손으로 그린 영역은 이름 없는 문항 하나가 된다", async () => {
    open({ storageScope: "owner-a" });
    await startExam();
    fireEvent.click(screen.getByRole("button", { name: "선택" }));
    const one = boxes("1")[0];
    one.focus();
    fireEvent.keyDown(one, { key: "Delete" });
    await waitFor(() => expect(listLabels()).toEqual(LABELS.slice(1)));
    // 다른 쪽을 다시 인식해 다시 묶어도 1번은 없다
    goToPage(1);
    respondWithout(2, "7");
    fireEvent.click(
      await screen.findByRole("button", { name: "현재 2쪽만 다시 인식" }),
    );
    await waitFor(() => expect(listLabels()).not.toContain("7"));
    expect(listLabels()).toEqual(
      LABELS.slice(1).filter((label) => label !== "7"),
    );

    fireEvent.click(screen.getByRole("button", { name: "문제 추가" }));
    const surface = screen.getByRole("group", { name: "문제 자르기 영역" });
    fireEvent.keyDown(surface, { key: "ArrowDown" });
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => expect(listLabels()).toContain("번호 없음"));
    await waitFor(() => {
      const manual = lastSave().crops.find(
        (crop) => crop.english && !crop.english.key,
      )!;
      expect(manual.english).toMatchObject({
        label: "",
        groupKeys: [],
        parts: [{ key: manual.id, page: 2, role: "own", rect: manual.rect }],
      });
    });
  });
});

describe("수학 동작은 그대로", () => {
  it("수학판은 영어 경로를 부르지 않는다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string, init?: RequestInit) => {
        if (init?.method === "POST") {
          posts.push({ url: String(input), body: {} });
          return Response.json({ error: "응답 지연" }, { status: 502 });
        }
        return Response.json({
          enabled: true,
          mode: "subscription-cli",
          defaultProvider: "codex",
          providers: [
            { id: "codex", label: "Codex", status: "ready", image: true },
          ],
        });
      }),
    );
    render(
      <DevAiProvider>
        <StudioView onAdd={vi.fn()} onExport={vi.fn()} />
      </DevAiProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "예제로 시작" }));
    const recognize = await screen.findByRole("button", {
      name: "페이지 자동 인식",
    });
    await waitFor(() => expect(recognize).toBeEnabled());
    fireEvent.click(recognize);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0].url).not.toContain("/api/english/");
    expect(
      screen.getByRole("button", { name: "3 양식 구성·출력 0" }),
    ).toBeInTheDocument();
  });
});
