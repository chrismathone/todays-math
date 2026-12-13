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
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import StudioView from "@/components/unified/StudioView";
import { DevAiProvider } from "@/components/unified/useDevAi";
import type { StudioSessionData } from "@/components/unified/studioSessionStore";
import {
  studioEnglishImageSignature,
  studioEnglishNeedsStitch,
} from "@/components/unified/studioEnglishExtract";
import type { EnglishExtractPageRegions } from "@/contracts/englishExtract.contract";

/**
 * 오늘 영어 «문제 추출»(2026-12-07 원장님 «시안이 왜 필요해. 수학하고 같은 디자인하면되잖아»).
 * 수학 «문제 추출»(`StudioView`)을 그대로 쓰고, 영어에서 달라지는 것만 본다.
 * - 단계 띠는 수학과 같다(쪽 순서 · ① 영역 지정 · ② 문항 검토 · ③ 양식 구성 · 출력 — ④ 는 셸이 열어 줄 때만).
 * - «기출분석 하기»는 수학과 같다 — 셸이 넘길 때만(영어 «기출분석»으로 · 2026-12-08 · `StudioView.examAnalysis`). 담기는 ③ 문항 검토에서(수학과 같다). 해설은 수학과 같은 자리에 있되 다 읽은 문항에만 선다
 *   (2026-12-08 «영어도 전체 해설 생성» — `StudioView.englishReview` 의 «③ 해설»).
 * - 도형은 수학과 같다(2026-12-08 «필요한건 당겨써야지») — «도형 추가» · 내부 도형 · ③ 다시 그리기(`StudioView.englishFigures`).
 * - 작업은 수학처럼 계정에 자동 저장한다(2026-12-08 원장님 승인) — 아래 줄(«… 에 저장» · 저장 상태 · «다시 시도»)과
 *   바닥 글이 수학과 같다. 계정 자료의 종류만 영어 것(`englishExtraction`)이다.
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
  sharing: [] as unknown[],
  failSave: null as Error | null,
}));
vi.mock("@/components/unified/studioSessionStore", () => ({
  StudioSessionStore: class {
    constructor(...args: unknown[]) {
      store.constructed.push(args);
    }
    documentId = "en-doc";
    load = async () => store.saved;
    save = async (data: unknown, _originals: unknown, sharing?: unknown) => {
      if (store.failSave) throw store.failSave;
      store.saves.push(structuredClone(data));
      if (sharing) store.sharing.push(sharing);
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
const gets: string[] = [];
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
  store.sharing = [];
  store.failSave = null;
  posts.length = 0;
  gets.length = 0;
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
        // 수학처럼 ② 에서 쪽이 끝나면 바로 읽는다(2026-12-08) — 읽기는 `StudioView.englishReview` 가 자세히 본다
        if (url === ENGLISH_READ) return readAnswer(body);
        return Response.json({ error: "수학 경로" }, { status: 500 });
      }
      gets.push(url);
      // 시연 계정 — 수학 시연 시험지가 있다(영어판은 묻지도 않는다)
      if (url.includes("file=info"))
        return Response.json({ name: "시연 시험지.pdf" });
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

const ENGLISH_READ = "/api/english/extract/read";
const pagePosts = () => posts.filter((post) => post.url === ENGLISH_PAGE);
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
          passage: "",
          notes: [],
          options: ["a", "b", "c", "d", "e"],
          optionHeader: null,
          figure: null,
          warnings: [],
        },
      });

const LABELS = [
  ...Array.from({ length: 24 }, (_, index) => String(index + 1)),
  ...Array.from({ length: 5 }, (_, index) => `서술형 ${index + 1}`),
];
// 화면의 이름은 수학과 같은 «문제 03»(목록) · «문제 3»(상자) — 시험은 인쇄된 번호(«3» · «서술형 1» · «[5~8]»)로 부른다
const listLabels = () =>
  Array.from(
    screen.getByLabelText("자른 문제 목록").querySelectorAll("strong"),
  ).map((item) => item.textContent?.replace(/^문제 0*(\d+)$/, "$1"));
const boxName = (name: string) => (/^\d+$/.test(name) ? `문제 ${name}` : name);
const boxes = (name: string) =>
  screen.queryAllByRole("button", {
    // 유형을 고르면 «문제 5 · 객관식», 다 읽으면 «… · 완료»
    name: new RegExp(
      `^${boxName(name).replace(/[[\]~]/g, "\\$&")}( · .+)? 영역( · 완료)?$`,
    ),
  });

async function startExam(expected: readonly string[] = LABELS) {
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
  await waitFor(() => expect(listLabels()).toEqual(expected));
}
const goToPage = (index: number) =>
  fireEvent.change(screen.getByRole("combobox", { name: "페이지 선택" }), {
    target: { value: String(index) },
  });
const lastSave = () => store.saves.at(-1) as StudioSessionData;
const pageSelect = () => screen.getByRole("combobox", { name: "페이지 선택" });
const editorHeading = () => screen.getByRole("heading", { level: 3 });
const questionType = () => screen.getByRole("combobox", { name: /문제 유형/ });
/**
 * 쪽을 넘는 문항 — 3쪽 첫 영역(8번 자리)을 2쪽 7번에 «이어지는» 조각으로, 8쪽 첫머리에 7쪽 서술형 3 의
 * 이어지는 조각을 둔다. 7 · 서술형 3 은 앞 쪽에서 시작해 다음 쪽 위로 이어진다(8번은 없어진다).
 */
const crossPage = (page: number) => {
  const regions = fixture.pages[page - 1].regions;
  if (page === 3)
    return Response.json({
      regions: regions.map((region) =>
        region.label === "8"
          ? { ...region, label: "", continues: true }
          : region,
      ),
      columns: 2,
      detectedGrade: null,
      warnings: [],
    });
  if (page === 8)
    return Response.json({
      regions: [
        {
          ...regions[0],
          label: "",
          continues: true,
          box: { left: 66, top: 40, width: 420, height: 50 },
        },
        ...regions,
      ],
      columns: 2,
      detectedGrade: null,
      warnings: [],
    });
  return pageResponse(page);
};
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
  it("단계 띠는 수학과 같은 ①②③④ — ③ 은 문항이 있으면 열리고, ④ 는 담을 문항이 있으면 열린다(수학 규칙과 같다)", async () => {
    open();
    await startExam();
    const steps = within(
      screen.getByRole("navigation", { name: "제작 단계 이동" }),
    );
    expect(
      steps.getAllByRole("button").map((button) => button.textContent),
    ).toEqual([
      "쪽 순서",
      "1 영역 지정",
      "2 문항 검토 29",
      "3 양식 구성·출력 0",
    ]);
    expect(steps.getByRole("button", { name: /2 문항 검토/ })).toBeEnabled();
    expect(
      steps.getByRole("button", { name: /3 양식 구성·출력/ }),
    ).toBeEnabled();
    expect(
      within(screen.getByRole("navigation", { name: "원본 범위 작업" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["원본 가져오기", "문제 잘라내기"]);
  });

  it("셸이 영어 ④ 를 열어 주지 않으면(`canExport` 거짓) ④ 탭 · 담기를 세우지 않는다", async () => {
    open({ canExport: false });
    await startExam();
    expect(
      within(screen.getByRole("navigation", { name: "제작 단계 이동" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["쪽 순서", "1 영역 지정", "2 문항 검토 29"]);
    fireEvent.click(screen.getByRole("button", { name: /2 문항 검토/ }));
    expect(
      screen.queryByRole("button", { name: /담기|담은 문항|내보내기/ }),
    ).toBeNull();
  });

  it("② 에는 담기가 없다 · 읽기 전에는 해설 단추도 없다 · 도형 도구는 수학과 같다 · «기출분석 하기»는 넘겨받지 않으면 없다", async () => {
    open({ storageScope: "owner-a" });
    await startExam();
    const names = screen
      .getAllByRole("button")
      .map((button) => button.textContent ?? "");
    for (const hidden of [/담기|담음|담은 문항|내보내기/, /해설/, /기출분석/])
      expect(names.filter((name) => hidden.test(name))).toEqual([]);
    expect(
      within(screen.getByLabelText("영역 편집 도구"))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["선택", "문제 추가", "도형 추가", "삭제"]);
    // 도형이 없는 문항에는 «내부 도형 0 / 지정한 도형이 없습니다» 묶음을 세우지 않는다(원장님 2026-12-08 —
    // 영어는 대부분 도형이 없다). 도형이 있는 문항은 수학 그대로 보인다(`StudioView.englishFigures`).
    // 고른 문항의 칸(«문제 유형»)이 선 뒤에 본다 — 그 전에는 어느 칸도 없어 «없다»가 거저 참이다
    await screen.findByText("문제 유형");
    expect(screen.queryByLabelText("내부 도형 검수")).toBeNull();
    expect(screen.queryByText("지정한 도형이 없습니다")).toBeNull();
    expect(screen.queryByRole("button", { name: "그림 다시 찾기" })).toBeNull();
  });
});

/**
 * 2026-12-08 원장님 승인 — 리드 «영어 작업도 계정에 저장할까요? 하면 아래 줄이 수학과 같아집니다» → «승인».
 * 아래 줄 · 바닥 글이 수학(`StudioView.restoreCopy` · 수학 작업실)과 같은 글자다.
 */
describe("아래 줄 · 바닥 글이 수학과 같다 — 작업은 계정에 자동 저장", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", {});
  });
  const footer = () =>
    within(screen.getByRole("contentinfo", { name: "문제 제작 주요 작업" }));
  const status = () =>
    screen.getByRole("status", { name: "문제 추출 저장 상태" });

  it("파일을 열기 전에는 «작업 준비 완료»(저장 단추 없음), 연 뒤에는 «계정에 저장됨» · «내 시험지에 저장» · 계정 자동 저장 바닥 글", async () => {
    open({ storageScope: "owner-a" });
    await waitFor(() => expect(status()).toHaveTextContent("작업 준비 완료"));
    expect(screen.getByText("작업은 계정에 자동 저장됩니다.")).toBeTruthy();
    expect(screen.queryByText("작업은 이 브라우저에 저장됩니다.")).toBeNull();
    // 원본이 없으면 저장 단추를 세우지 않는다(수학과 같다 — 2026-12-08 아래 줄 정리)
    expect(
      footer().queryByRole("button", { name: "내 시험지에 저장" }),
    ).toBeNull();
    await startExam();
    await waitFor(() => expect(status()).toHaveTextContent("계정에 저장됨"));
    const save = footer().getByRole("button", { name: "내 시험지에 저장" });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    // 지점이 없는 계정은 확인 창 없이 바로 저장한다(수학과 같다)
    await waitFor(() => expect(store.saves.length).toBeGreaterThan(1));
    expect(footer().queryByRole("button", { name: "다시 시도" })).toBeNull();
  });

  it("학원 계정은 «우리학원 시험지에 저장» — 공개 범위를 묻고 그 범위로 저장한다", async () => {
    // jsdom 은 `showModal()` 이 없다 — 수학 시험(`StudioView.restoreCopy`)과 같은 대역
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    });
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    });
    open({ storageScope: "owner-a", branchId: "branch-a" });
    await startExam();
    fireEvent.click(
      footer().getByRole("button", { name: "우리학원 시험지에 저장" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "우리학원 시험지에 저장",
    });
    expect(dialog).toHaveTextContent("추출한 자료");
    fireEvent.click(within(dialog).getByRole("button", { name: "저장 확인" }));
    await waitFor(() =>
      expect(store.sharing).toEqual([
        { visibility: "private", sharedBranchId: null },
      ]),
    );
  });

  it("계정 저장이 실패하면 «저장 실패»와 «다시 시도» — 수학과 같다", async () => {
    open({ storageScope: "owner-a" });
    await waitFor(() => expect(status()).toHaveTextContent("작업 준비 완료"));
    store.failSave = new Error("연결을 확인한 뒤 다시 저장해 주세요.");
    await startExam();
    await waitFor(() => expect(status()).toHaveTextContent("저장 실패"));
    const retry = footer().getByRole("button", { name: "다시 시도" });
    store.failSave = null;
    fireEvent.click(retry);
    await waitFor(() => expect(status()).toHaveTextContent("계정에 저장됨"));
  });

  it("로그인 없는 미리보기만 이 브라우저에 둔다", async () => {
    open();
    expect(store.constructed[0]).toEqual([
      "english-extract:preview",
      undefined,
      { autoResume: true, localOnly: true },
    ]);
    expect(screen.getByText("작업은 이 브라우저에 저장됩니다.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /에 저장$/ })).toBeNull();
  });
});

describe("쪽 인식 — POST /api/english/extract/page", () => {
  it("쪽마다 영어 경로를 부르고(수학 AI 경로 없음), 묶어서 29문항을 «1 … 24 · 서술형 1 … 5» 차례로 세운다", async () => {
    open();
    await startExam();
    expect(pagePosts()).toHaveLength(8);
    expect(pagePosts()[0].body).toEqual({
      imageDataUrl: expect.stringMatching(/^data:image\/png;base64,page\d$/),
      sourceName: "[영진고][1학년][영어][2019-2-중간].pdf",
    });
    expect(
      pagePosts()
        .map((post) => post.body.imageDataUrl)
        .sort(),
    ).toEqual(
      Array.from(
        { length: 8 },
        (_, index) => `data:image/png;base64,page${index + 1}`,
      ),
    );
    // 수학처럼 보던 쪽의 인식이 끝나면 그 쪽 첫 문제를 고른다(2026-12-08 — 전에는 아무것도 안 골랐다)
    await waitFor(() => expect(editorHeading()).toHaveTextContent("문제 01"));
    expect(boxes("1")[0]).toHaveAttribute("aria-pressed", "true");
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
    // 세션 저장소 대역이 불리도록 — 로그인 없는 미리보기는 이 브라우저(IndexedDB)에 둔다
    vi.stubGlobal("indexedDB", {});
  });

  it("영어판도 계정 저장소에 둔다 — 영어 종류 · 고른 작업 · 옛 작업 한 번 옮기기, 크롭의 영어 칸과 쪽 영역을 그대로 담는다", async () => {
    open({ storageScope: "owner-a", documentId: "en-doc" });
    await startExam();
    // 수학처럼 내 시험지(영어)에서 골라 연다(`autoResume: false`) — 그동안 이 브라우저에만 둔 작업은 한 번 옮긴다
    expect(store.constructed[0]).toEqual([
      "owner-a",
      "en-doc",
      {
        autoResume: false,
        kind: "englishExtraction",
        importLegacyOnce: true,
      },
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
    expect(pagePosts()).toHaveLength(9);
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
    fireEvent.click(screen.getByRole("button", { name: /예제 지면 둘러보기/ }));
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

describe("검토 반영(2026-12-07 리드)", () => {
  it("A · 쪽을 넘는 문항의 상자를 눌러도 그 쪽에 머문다 — 고르고 끌고 «영역 확인»까지", async () => {
    respond = crossPage;
    open();
    await startExam(LABELS.filter((label) => label !== "8"));
    goToPage(2); // 원본 3쪽 — 2쪽에서 시작한 7번의 이어지는 조각이 맨 위에 있다
    await waitFor(() => expect(boxes("7")).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "선택" }));
    fireEvent.keyDown(boxes("7")[0], { key: "Enter" });
    expect(pageSelect()).toHaveValue("2");
    expect(boxes("7")[0]).toHaveAttribute("aria-pressed", "true");
    expect(editorHeading()).toHaveTextContent("7");
    const top = boxes("7")[0].style.top;
    fireEvent.keyDown(boxes("7")[0], { key: "ArrowDown", shiftKey: true });
    await waitFor(() => expect(boxes("7")[0].style.top).not.toBe(top));
    expect(pageSelect()).toHaveValue("2");

    // 목록에서 고르면 그 문항이 시작하는 쪽으로 간다(수학 그대로)
    goToPage(4);
    fireEvent.click(
      within(screen.getByLabelText("자른 문제 목록")).getByRole("button", {
        name: /^문제 07/,
      }),
    );
    expect(pageSelect()).toHaveValue("1");

    // 마지막 쪽이 앞 쪽 문항(서술형 3)의 이어지는 조각으로 시작해도 «영역 확인»이 앞 쪽으로 돌려보내지 않는다 —
    // 수학처럼 ③ 으로 넘어가도(읽기가 끝났으면) 보던 쪽에 머문다
    await waitFor(() =>
      expect(screen.queryAllByText(/문제 인식 (대기 )?중/)).toEqual([]),
    );
    goToPage(7);
    await waitFor(() => expect(boxes("서술형 3")).toHaveLength(1));
    fireEvent.click(
      screen.getByRole("button", { name: "영역 확인 · 문항 검수" }),
    );
    expect(pageSelect()).toHaveValue("7");
    expect(
      within(
        screen.getByRole("navigation", { name: "제작 단계 이동" }),
      ).getByRole("button", { name: /2 문항 검토/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("B · 쪽을 다시 인식해도 문항마다의 상태는 그 문항에 남는다 — 앞 영역을 고쳐 둔 때에도", async () => {
    open();
    await startExam();
    goToPage(1);
    await waitFor(() => expect(boxes("5")).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "선택" }));
    fireEvent.keyDown(boxes("5")[0], { key: "Enter" });
    expect(editorHeading()).toHaveTextContent("5");
    fireEvent.change(questionType(), { target: { value: "multiple-choice" } });
    const six = boxes("6")[0];
    const top = six.style.top;
    fireEvent.keyDown(six, { key: "ArrowDown", shiftKey: true });
    await waitFor(() => expect(boxes("6")[0].style.top).not.toBe(top));
    expect(editorHeading()).toHaveTextContent("6");

    respondWithout(2, "7");
    fireEvent.click(
      screen.getByRole("button", { name: "현재 2쪽만 다시 인식" }),
    );
    await waitFor(() => expect(listLabels()).not.toContain("7"));
    expect(editorHeading()).toHaveTextContent("6");
    expect(questionType()).toHaveValue("");
    fireEvent.keyDown(boxes("5")[0], { key: "Enter" });
    expect(editorHeading()).toHaveTextContent("5");
    expect(questionType()).toHaveValue("multiple-choice");
  });

  it("D · 이어 붙인 크롭은 그 그림을 만든 조각 묶음을 적어 저장한다 — 비어 있으면 되살린 뒤 다시 붙인다", async () => {
    // 세션 저장소 대역이 불리도록
    vi.stubGlobal("indexedDB", {});
    open();
    await startExam();
    await waitFor(() => {
      // 크롭 그림은 본문 조각만 — 머리는 넣지 않는다(원장님 2026-12-08 «문항 크롭에서 빼고 한 번만»)
      const many = (lastSave()?.crops ?? []).filter(
        (crop) => crop.english && studioEnglishNeedsStitch(crop.english),
      );
      expect(many.length).toBeGreaterThan(0);
      for (const crop of many)
        expect(crop.english!.imageParts).toBe(
          studioEnglishImageSignature(crop.english!),
        );
    });
    // 본문 조각 하나짜리는 이어 붙이지 않는다 — 그림은 그 조각 그대로, 지문은 그 본문 조각
    const one = lastSave().crops.find((crop) => crop.english?.label === "1")!;
    expect(one.english!.imageParts).toBe(
      studioEnglishImageSignature(one.english!),
    );
  });

  it("E · ① 의 예제는 영어 예제 지면이다(원장님 2026-12-08) — 수학 시연 시험지는 없고 시연 파일을 묻지도 않는다", async () => {
    // 영어 예제는 글을 폭에 맞춰 나눈다 — 글 폭을 재는 대역
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      new Proxy(
        {},
        {
          get: (_, key) =>
            key === "measureText" ? () => ({ width: 10 }) : vi.fn(),
        },
      ) as CanvasRenderingContext2D,
    );
    const english = open();
    const input = screen.getByLabelText("PDF 또는 이미지 파일 가져오기");
    await waitFor(() => expect(input).toBeEnabled());
    // 수학과 같은 자리 · 같은 글
    expect(
      screen.getByText("파일을 가져오거나 예제 지면으로 자르기를 연습하세요."),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: /예제 지면 둘러보기/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "시연 시험지 열기" }),
    ).toBeNull();
    expect(gets.filter((url) => url.includes("file=info"))).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: /예제 지면 둘러보기/ }));
    expect(
      await screen.findByRole("option", { name: "오늘 영어 · 연습용 예제" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "오늘 수학 · 연습용 예제" }),
    ).toBeNull();
    english.unmount();

    // 수학도 «시연 시험지 열기» 줄을 걷었다(원장님 2026-12-13 «시연 이거 지워» — 녹화 화면에 «시연»이 보였다)
    render(
      <DevAiProvider>
        <StudioView onAdd={vi.fn()} onExport={vi.fn()} />
      </DevAiProvider>,
    );
    expect(
      await screen.findByRole("button", { name: /예제 지면 둘러보기/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "시연 시험지 열기" }),
    ).toBeNull();
    expect(screen.queryByText(/시연 계정/)).toBeNull();
  });

  it("F · 수학판과 같이 떠도 id 가 겹치지 않고, 영어판 «새로 시작» 창은 담은 문항 줄 없이 읽힌다", async () => {
    render(
      <DevAiProvider>
        <StudioView onAdd={vi.fn()} onExport={vi.fn()} />
        {/* ④ 를 열지 않은 영어판 — 담은 문항이 없으니 «담은 문항은 유지» 줄도 없다 */}
        <StudioView
          subject="english"
          onAdd={vi.fn()}
          onExport={vi.fn()}
          canExport={false}
        />
      </DevAiProvider>,
    );
    await waitFor(() =>
      expect(
        screen.getAllByLabelText("PDF 또는 이미지 파일 가져오기")[1],
      ).toBeEnabled(),
    );
    const ids = Array.from(document.querySelectorAll("[id]")).map(
      (element) => element.id,
    );
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    const [math, english] = screen.getAllByRole("dialog", { hidden: true });
    expect(math).toHaveAccessibleDescription(
      "원본과 자른 문제, 검수 내용을 지웁니다.이미 내 시험지에 담은 문항은 유지됩니다.",
    );
    // 닫힌 창은 이름을 셈하지 않는다(숨김) — 이름표가 제 창의 제목을 가리키는지 본다
    expect(
      document.getElementById(english.getAttribute("aria-labelledby")!),
    ).toBe(within(english).getByRole("heading", { hidden: true }));
    expect(english).toHaveAccessibleDescription(
      "원본과 자른 문제, 검수 내용을 지웁니다.",
    );
  });
});
