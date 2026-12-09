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
import type { StudioCrop } from "@/components/unified/studioHelpers";
import type { EnglishExtractPageRegions } from "@/contracts/englishExtract.contract";

/**
 * 오늘 영어 «문제 추출» ③ 문항 검토(2026-12-08 · 원장님 «수학하고 같은 디자인하면되잖아»).
 * 수학 ③ 문항 검수(`StudioReviewPane`) 그대로에 영어 칸만 넣었다.
 * - ③ 에 들어서면 읽는다 — 머리는 머리 열쇠마다 한 번(`kind: "group"`), 문항은 본문 조각만(`kind: "question"`).
 * - 3 · 4번은 같은 머리 칸을 본다. `<u>` 만 밑줄, 다른 꺾쇠는 글자 그대로.
 * - 고치기 → 저장 → 다시 열기 · ② 에서 조각을 고치면 «다시 읽기 필요» · 실패 → 다시 시도.
 * 유료 AI 는 부르지 않는다 — 쪽 · 읽기 응답은 계약 꼴의 대역이다.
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
const ENGLISH_READ = "/api/english/extract/read";
const ENGLISH_SOLUTION = "/api/english/extract/solution";
const solutionPosts = () =>
  posts
    .filter((post) => post.url === ENGLISH_SOLUTION)
    .map((post) => post.body);
/** 해설 응답 — 계약 꼴의 대역(유료 AI 를 부르지 않는다) */
const solutionResponse = (body: Record<string, unknown>) =>
  body.kind === "group"
    ? Response.json({
        kind: "group",
        solution: {
          translation: "공유 지문의 해석.",
          vocabulary: [{ term: "shared", meaning: "공유된" }],
          warnings: [],
        },
      })
    : Response.json({
        kind: "question",
        solution: {
          answer: "③",
          kind: "어법",
          translation: "",
          explanation: `${String(body.label)}번 — 가장 적절한 것은 ③이다.`,
          evidence: [],
          distractors: [{ mark: "①", reason: "a 는 글과 맞지 않는다." }],
          vocabulary: [{ term: "paragraph", meaning: "문단" }],
          warnings: [],
        },
      });
interface ReadBody {
  imageDataUrl: string;
  kind: "group" | "question";
  label: string | null;
}
const posts: { url: string; body: Record<string, unknown> }[] = [];
const reads = () =>
  posts
    .filter((post) => post.url === ENGLISH_READ)
    .map((post) => post.body as unknown as ReadBody);
let headCount = 0;
const prompt3 = "어법상 <u>틀린</u> 것은? <script>alert(1)</script>";
const passage =
  "M: Hi.\nW: Hello (   ) _____ [go/went] <u>this</u>.\n\nSecond paragraph.";
let readRespond: (body: ReadBody) => Response;
/** 읽기 응답을 붙잡아 둔다 — 풀면 그때의 `readRespond` 로 답한다. 끊으면(취소) 끊김으로 돌아간다. */
let holdReads: boolean | ((body: ReadBody) => boolean) = false;
/** 이번 응답의 3번 발문 · 머리 발문 줄(비우면 보통 응답) */
let prompt3Now = prompt3;
let headText: string | null = null;
const heldReads: (() => void)[] = [];
const releaseReads = () => {
  holdReads = false;
  for (const release of heldReads.splice(0)) release();
};
/** 해설 요청을 붙잡아 둔다 — 풀면 그때 답한다(해설이 도는 동안 누른 읽기를 재려고) */
let holdSolutions = false;
const heldSolutions: (() => void)[] = [];
/** 붙잡아 둔 해설 가운데 앞의 몇 개만 푼다(없으면 다) */
const releaseSolutions = (count = Infinity) => {
  for (const release of heldSolutions.splice(0, count)) release();
};
/** 그림 읽기(이어 붙이기)를 붙잡아 둔다 */
let holdImages = false;
const heldImages: (() => void)[] = [];
const releaseImages = () => {
  holdImages = false;
  for (const release of heldImages.splice(0)) release();
};
const readResponse = (body: ReadBody) =>
  body.kind === "group"
    ? Response.json({
        kind: "group",
        fields: {
          instruction:
            headText ?? `[머리 ${++headCount}] 다음 글을 읽고 물음에 답하시오.`,
          passage: "Shared passage.",
          notes: ["*foothold 발판, 기반"],
          warnings: [],
        },
      })
    : Response.json({
        kind: "question",
        fields: {
          prompt: body.label === "3" ? prompt3Now : `${body.label}번 발문`,
          points: 2.7,
          given: "",
          passage,
          notes: [],
          options: ["a", "b", "c", "d", "e"],
          optionHeader: null,
          figure: null,
          warnings: body.label === "5" ? ["밑줄이 흐립니다."] : [],
        },
      });
const pageResponse = (page: number) =>
  Response.json({
    regions: fixture.pages[page - 1].regions,
    columns: 2,
    detectedGrade: { grade: "고1", confidence: "high", evidence: "영진고" },
    warnings: [],
  });

beforeEach(() => {
  store.saved = null;
  store.saves = [];
  posts.length = 0;
  headCount = 0;
  readRespond = readResponse;
  holdReads = false;
  prompt3Now = prompt3;
  headText = null;
  heldReads.length = 0;
  holdSolutions = false;
  heldSolutions.length = 0;
  holdImages = false;
  heldImages.length = 0;
  vi.stubGlobal("indexedDB", {});
  for (const name of [
    "setPointerCapture",
    "releasePointerCapture",
    "hasPointerCapture",
  ])
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      value: () => false,
    });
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
        if (!value) return;
        if (holdImages) heldImages.push(() => this.onload?.());
        else queueMicrotask(() => this.onload?.());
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
        if (url === ENGLISH_SOLUTION) {
          if (!holdSolutions) return solutionResponse(body);
          return new Promise<Response>((resolve, reject) => {
            heldSolutions.push(() => resolve(solutionResponse(body)));
            init.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("취소", "AbortError")),
              { once: true },
            );
          });
        }
        if (url === ENGLISH_READ) {
          if (
            !(typeof holdReads === "function"
              ? holdReads(body as unknown as ReadBody)
              : holdReads)
          )
            return readRespond(body as unknown as ReadBody);
          return new Promise<Response>((resolve, reject) => {
            heldReads.push(() =>
              resolve(readRespond(body as unknown as ReadBody)),
            );
            init.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("취소", "AbortError")),
              { once: true },
            );
          });
        }
        return Response.json({ error: "수학 경로" }, { status: 500 });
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
  for (const name of [
    "setPointerCapture",
    "releasePointerCapture",
    "hasPointerCapture",
  ])
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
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
const steps = () =>
  within(screen.getByRole("navigation", { name: "제작 단계 이동" }));
const card = (label: string) =>
  screen.getByRole("article", {
    // 수학 카드와 같은 이름 — 인쇄된 번호가 수이면 «문제 3», «서술형 1» 은 그대로
    name: `${/^\d+$/.test(label) ? `문제 ${label}` : label} 인식 결과`,
  });
const head = (label: string) =>
  within(card(label)).getByRole("region", { name: /같이 쓰는 머리/ });
const goToPage = (index: number) =>
  fireEvent.change(screen.getByRole("combobox", { name: "페이지 선택" }), {
    target: { value: String(index) },
  });
const lastSave = () => store.saves.at(-1) as StudioSessionData;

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
async function review() {
  const tab = steps().getByRole("button", { name: /2 문항 검토/ });
  await waitFor(() => expect(tab).toBeEnabled());
  fireEvent.click(tab);
}
/** ② 로 가서 그 쪽의 상자를 아래(1) · 위(-1)로 옮긴다 */
async function moveBox(
  name: string,
  direction: 1 | -1,
  page = 0,
  /** 그 쪽에 같은 이름의 상자가 몇 개인가 · 몇째를 옮기나(본문 조각이 둘인 문항) */
  { count = 1, which = 0 } = {},
) {
  if (!screen.queryByRole("button", { name: "선택" }))
    fireEvent.click(steps().getByRole("button", { name: /1 영역 지정/ }));
  goToPage(page);
  await waitFor(() => expect(boxes(name)).toHaveLength(count));
  fireEvent.click(screen.getByRole("button", { name: "선택" }));
  const box = boxes(name)[which];
  const top = box.style.top;
  box.focus();
  fireEvent.keyDown(box, {
    key: direction > 0 ? "ArrowDown" : "ArrowUp",
    shiftKey: true,
  });
  await waitFor(() => expect(boxes(name)[which].style.top).not.toBe(top));
}
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 60));
  });
const instructionOf = (label: string) =>
  within(head(label)).queryByText(/^\[머리 \d+\]|손으로 고친 머리/)
    ?.textContent;
/** 다 읽을 때까지 — 머리 8 + 문항 29 */
async function readAll(total = 37) {
  await waitFor(() => expect(reads()).toHaveLength(total), { timeout: 5000 });
  await waitFor(() =>
    expect(screen.queryAllByText(/문제 인식 (대기 )?중/)).toEqual([]),
  );
}

describe("③ 읽기 — 머리는 한 번, 문항은 본문 조각만", () => {
  it("수학처럼 ② 에서 쪽 인식이 끝나면 바로 읽는다 — 머리 8개 · 문항 29개를 한 번씩(2026-12-08)", async () => {
    open();
    await startExam();
    // ③ 에 들어서지 않아도 읽는다 — 진행 띠에 «문제» 가 선다(수학 «문제 인식»과 같은 자리)
    await readAll();
    expect(
      steps().getByRole("button", { name: /1 영역 지정/ }),
    ).toHaveAttribute("aria-pressed", "true");
    await review();
    const all = reads();
    expect(all.filter((body) => body.kind === "group")).toHaveLength(8);
    expect(
      all.filter((body) => body.kind === "group").map((body) => body.label),
    ).toEqual(Array(8).fill(null));
    expect(
      all
        .filter((body) => body.kind === "question")
        .map((body) => body.label)
        .sort(),
    ).toEqual([...LABELS].sort());
    for (const body of all)
      expect(Object.keys(body).sort()).toEqual([
        "imageDataUrl",
        "kind",
        "label",
      ]);
    // ③ 을 오가도 다시 읽지 않는다(읽은 지문이 그대로)
    fireEvent.click(steps().getByRole("button", { name: /1 영역 지정/ }));
    await review();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(reads()).toHaveLength(37);
  });

  it("3 · 4번은 같은 머리 칸을 보이고, <u> 만 밑줄로 · 다른 꺾쇠는 글자로 · 빈칸과 줄바꿈은 그대로 보인다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    const three = await screen.findByRole("article", {
      name: "문제 3 인식 결과",
    });
    expect(within(head("3")).getByText(/^\[머리 \d\]/).textContent).toBe(
      within(head("4")).getByText(/^\[머리 \d\]/).textContent,
    );
    expect(head("3")).toHaveAccessibleName("같이 쓰는 머리 [3~4]");
    expect(within(card("1")).queryByRole("region")).toBeNull();
    const underline = three.querySelector("u");
    expect(underline).toHaveTextContent("틀린");
    expect(three.querySelector("script")).toBeNull();
    expect(
      within(three).getByText(/<script>alert\(1\)<\/script>/),
    ).toBeVisible();
    expect(within(three).getByText(/\[2\.7점\]/)).toBeVisible();
    const passageField = within(three)
      .getByText("지문")
      .parentElement!.querySelector("div")!;
    // 빈칸 · 괄호 칸 · 대괄호 고르기 · 대화 줄바꿈 · 문단 사이 빈 줄은 그대로, 지문 속 <u> 도 밑줄
    expect(passageField.textContent).toBe(passage.replace(/<\/?u>/g, ""));
    expect(passageField.querySelector("u")).toHaveTextContent("this");
    // 수학 칸(배점)은 없다 — «출력»(원본 이미지 · 인식한 텍스트)은 수학 카드와 같은 자리에 있다(④ — en-x-output).
    // 정답 · 해설 칸은 해설을 만든 뒤에만 선다 — 바닥에는 수학 카드와 같은 «해설 생성» 단추(2026-12-08 해설 생성)
    for (const name of [/^정답$/, /^해설$/, /^해석$/, /배점 표시/])
      expect(within(three).queryByText(name)).toBeNull();
    expect(
      within(three).getByRole("button", { name: "해설 생성" }),
    ).toBeInTheDocument();
    // 도형 칸은 도형이 있을 때만 선다(원장님 2026-12-08 «영어는 대부분 도형이 없다 · 필요할때만») — «그림 다시 찾기»도 없다
    expect(within(three).queryByText(/도형 \d+개/)).toBeNull();
    expect(within(three).queryByText(/분리된 도형이 없습니다/)).toBeNull();
    expect(
      within(three).queryByRole("button", { name: "그림 다시 찾기" }),
    ).toBeNull();
    expect(
      within(three).getByRole("combobox", { name: "문제 3 출력 방식" }),
    ).toHaveDisplayValue("인식한 텍스트");
    expect(screen.queryByRole("checkbox", { name: "배점 표시" })).toBeNull();
    // 모델 경고는 수학 경고 줄 꼴로 — 5번은 2쪽
    goToPage(1);
    expect(await screen.findByText("밑줄이 흐립니다.")).toBeVisible();
    expect(within(card("5")).getByText("인식 확인 필요")).toBeVisible();
  });

  it("문제 고르기(드롭다운) — 이름은 카드 제목과 같고(«서술형 1»), 고르면 그 문항의 쪽 · 카드로 간다(2026-12-08)", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    const problem = screen.getByRole("combobox", { name: "문제 선택" });
    expect(problem.className).toBe(
      screen.getByRole("combobox", { name: "페이지 선택" }).className,
    );
    expect(
      within(problem)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(
      LABELS.map((label) => (/^\d+$/.test(label) ? `문제 ${label}` : label)),
    );
    fireEvent.change(problem, {
      target: { value: String(LABELS.indexOf("서술형 1")) },
    });
    await waitFor(() => expect(problem).toHaveDisplayValue("서술형 1"));
    expect(card("서술형 1")).toHaveAttribute("data-selected", "true");
  });
});

describe("고치기 · 검수 · 다시 열기", () => {
  it("머리와 문항을 고쳐 저장하면 머리는 3 · 4 모두에 보이고, 다시 열어도 그대로다(다시 읽지 않는다)", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 4 인식 결과" });
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "이 문제 검수 완료" }),
    );
    expect(within(card("4")).getByText("검수 완료")).toBeVisible();
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "검수 완료 취소" }),
    );
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "이 문제 검수 완료" }),
    );
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "내용 수정" }),
    );
    expect(
      within(card("4")).getByText(
        "이 머리를 고치면 문항 3 · 4에 같이 반영됩니다.",
      ),
    ).toBeVisible();
    fireEvent.change(within(card("4")).getByLabelText("발문 줄"), {
      target: { value: "[3~4] 고친 발문 줄" },
    });
    fireEvent.change(within(card("4")).getByLabelText("발문"), {
      target: { value: "고친 <u>발문</u>" },
    });
    fireEvent.change(within(card("4")).getByLabelText("배점"), {
      target: { value: "3" },
    });
    fireEvent.change(within(card("4")).getByLabelText("보기 ⑤"), {
      target: { value: "" },
    });
    fireEvent.change(within(card("4")).getByLabelText("각주 (줄마다 하나)"), {
      target: { value: "*a 가\n**b 나" },
    });
    fireEvent.click(within(card("4")).getByRole("button", { name: "저장" }));
    expect(within(head("3")).getByText("[3~4] 고친 발문 줄")).toBeVisible();
    expect(within(head("4")).getByText("[3~4] 고친 발문 줄")).toBeVisible();
    const promptField = within(card("4"))
      .getByText("발문", { selector: "strong" })
      .parentElement!.querySelector("div")!;
    expect(promptField.textContent).toBe("고친 발문 [3점]");
    expect(promptField.querySelector("u")).toHaveTextContent("발문");
    expect(within(card("4")).getByText(/\[3점\]/)).toBeVisible();
    // 머리가 바뀌었다 — 검수 완료였던 3번은 검수를 푼다
    expect(within(card("3")).getByText("검수 전")).toBeVisible();

    await waitFor(() => {
      const saved = lastSave();
      const four = saved.crops.find((crop) => crop.english?.label === "4")!;
      expect(four.english!.read!.fields).toMatchObject({
        prompt: "고친 <u>발문</u>",
        points: 3,
        options: ["a", "b", "c", "d"],
        notes: ["*a 가", "**b 나"],
      });
      expect(
        saved.english!.heads![four.english!.groupKeys[0]].fields.instruction,
      ).toBe("[3~4] 고친 발문 줄");
    });

    // 다시 열기 — 이 브라우저 저장소에서 되살린다(읽기 요청은 다시 나가지 않는다)
    const saved = lastSave();
    cleanup();
    posts.length = 0;
    store.saved = {
      data: saved,
      originals: new Map([
        [saved.sources[0].id, new Blob(["%PDF"], { type: "application/pdf" })],
      ]),
    };
    vi.spyOn(File.prototype, "arrayBuffer").mockResolvedValue(
      new ArrayBuffer(8),
    );
    open();
    await waitFor(
      () => expect(head("4")).toHaveTextContent("[3~4] 고친 발문 줄"),
      {
        timeout: 5000,
      },
    );
    expect(within(card("4")).getByText(/\[3점\]/)).toBeVisible();
    expect(head("3")).toHaveTextContent("[3~4] 고친 발문 줄");
    expect(reads()).toEqual([]);
  });
});

describe("③ 문제 번호 고치기 — 수학 카드의 번호 칸(2026-12-08 «수학의 기능 … 전부 가져와서»)", () => {
  it("묶은 문항의 번호를 고치면 그 영역에 적혀 목록 · 카드 · 저장이 따라오고, 다시 열어도 남는다 — 같은 번호는 «저장»이 꺼진다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(6);
    await screen.findByRole("article", { name: "문제 24 인식 결과" });
    fireEvent.click(
      within(card("24")).getByRole("button", { name: "내용 수정" }),
    );
    const input = within(card("24")).getByRole("textbox", {
      name: "문제 번호",
    });
    expect(input).toHaveValue("24");
    const save = within(card("24")).getByRole("button", { name: "저장" });
    // 바로 앞 문항(23)과 같은 번호면 두 문항이 하나로 붙는다 — 받지 않는다
    fireEvent.change(input, { target: { value: "23" } });
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute("title", "같은 번호의 문제가 이미 있습니다.");
    fireEvent.change(input, { target: { value: "25" } });
    expect(save).toBeEnabled();
    fireEvent.click(save);

    await screen.findByRole("article", { name: "문제 25 인식 결과" });
    expect(
      screen.queryByRole("article", { name: "문제 24 인식 결과" }),
    ).toBeNull();
    expect(listLabels()).toEqual([
      ...LABELS.slice(0, 23),
      "25",
      ...LABELS.slice(24),
    ]);
    await waitFor(() => {
      const saved = lastSave();
      const renamed = saved.crops.find((crop) => crop.english?.label === "25")!;
      expect(renamed).toBeDefined();
      // 다른 문항은 이름 그대로
      expect(saved.crops.map((crop) => crop.english?.label)).toEqual([
        ...LABELS.slice(0, 23),
        "25",
        ...LABELS.slice(24),
      ]);
      const regions = Object.values(saved.english!.pages).flat();
      expect(regions.find((region) => region.label === "25")).toMatchObject({
        labelEdited: true,
      });
    });
    // 읽은 칸은 그대로 — 번호만 바꾸면 다시 읽지 않는다
    const before = reads().length;

    const saved = lastSave();
    cleanup();
    posts.length = 0;
    store.saved = {
      data: saved,
      originals: new Map([
        [saved.sources[0].id, new Blob(["%PDF"], { type: "application/pdf" })],
      ]),
    };
    vi.spyOn(File.prototype, "arrayBuffer").mockResolvedValue(
      new ArrayBuffer(8),
    );
    open();
    await waitFor(
      () =>
        expect(listLabels()).toEqual([
          ...LABELS.slice(0, 23),
          "25",
          ...LABELS.slice(24),
        ]),
      { timeout: 5000 },
    );
    expect(before).toBe(37);
    expect(reads()).toEqual([]);
  });
});

describe("③ 해설 — 수학 «전체 해설 생성» 과 같은 자리 · 같은 흐름(2026-12-08)", () => {
  it("«전체 해설 생성» — 머리는 머리마다 한 번 · 문항은 하나씩, 카드에 정답 · 해설 · 머리 해석이 서고 다시 열어도 남는다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    // ② 오른쪽 목록 위 — 수학과 같은 «해설 없는 N개 생성»(다 읽은 문항만 센다)
    fireEvent.click(steps().getByRole("button", { name: /1 영역 지정/ }));
    expect(
      await screen.findByRole("button", { name: "해설 없는 29개 생성" }),
    ).toBeInTheDocument();
    await review();
    const bulk = screen.getByRole("button", { name: "전체 해설 생성" });
    await waitFor(() => expect(bulk).toBeEnabled());
    fireEvent.click(bulk);
    await waitFor(
      () =>
        expect(
          solutionPosts().filter((body) => body.kind === "question"),
        ).toHaveLength(29),
      { timeout: 8000 },
    );
    // 머리 해석은 머리 열쇠마다 한 번(같이 쓰는 머리 8개)
    expect(
      solutionPosts().filter((body) => body.kind === "group"),
    ).toHaveLength(8);
    // 문항 요청 — 읽은 칸 · 같이 쓰는 머리 글을 싣는다. 도표가 없는 문항은 그림을 보내지 않는다
    const three = solutionPosts().find(
      (body) => body.kind === "question" && body.label === "3",
    )!;
    expect(three).toMatchObject({
      kind: "question",
      label: "3",
      grade: "고1",
      question: { prompt: prompt3, passage },
    });
    expect(three.heads).toHaveLength(1);
    expect(three).not.toHaveProperty("imageDataUrl");

    goToPage(0);
    const card3 = await screen.findByRole("article", {
      name: "문제 3 인식 결과",
    });
    expect(within(card3).getByText("정답").parentElement).toHaveTextContent(
      /^정답③$/,
    );
    expect(
      within(card3).getByText("3번 — 가장 적절한 것은 ③이다."),
    ).toBeVisible();
    expect(within(card3).getByText("① a 는 글과 맞지 않는다.")).toBeVisible();
    expect(within(card3).getByText("paragraph 문단")).toBeVisible();
    // 유형명은 데이터에만
    expect(within(card3).queryByText("어법")).toBeNull();
    expect(within(head("3")).getByText("공유 지문의 해석.")).toBeVisible();
    expect(
      within(card3).getByRole("button", { name: "해설 다시 생성" }),
    ).toBeInTheDocument();
    // 다 만들었으면 «전체 해설 생성» 대상이 없다
    expect(
      screen.getByRole("button", { name: "전체 해설 생성" }),
    ).toBeDisabled();

    // 저장에 남는다 — 크롭의 정답 · 해설, 영어 작업의 머리 해석
    await waitFor(() => {
      const saved = lastSave();
      const crop3 = saved.crops.find((crop) => crop.english?.label === "3")!;
      expect(crop3.answer).toBe("③");
      expect(crop3.englishSolution).toMatchObject({
        explanation: "3번 — 가장 적절한 것은 ③이다.",
        kind: "어법",
      });
      expect(crop3.englishSolution!.basis).toBeTruthy();
      expect(
        saved.english!.headSolutions![crop3.english!.groupKeys[0]],
      ).toMatchObject({ translation: "공유 지문의 해석." });
    });
    const saved = lastSave();
    cleanup();
    posts.length = 0;
    store.saved = {
      data: saved,
      originals: new Map([
        [saved.sources[0].id, new Blob(["%PDF"], { type: "application/pdf" })],
      ]),
    };
    vi.spyOn(File.prototype, "arrayBuffer").mockResolvedValue(
      new ArrayBuffer(8),
    );
    open();
    await waitFor(
      () =>
        expect(
          within(card("3")).getByText("3번 — 가장 적절한 것은 ③이다."),
        ).toBeVisible(),
      { timeout: 5000 },
    );
    expect(within(head("3")).getByText("공유 지문의 해석.")).toBeVisible();
    expect(solutionPosts()).toEqual([]);
  });

  it("카드 «해설 생성» → 읽은 칸을 고치면 «해설 다시 생성 필요» · 손으로 고친 해설은 그대로 저장된다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    const card3 = await screen.findByRole("article", {
      name: "문제 3 인식 결과",
    });
    const make = within(card3).getByRole("button", { name: "해설 생성" });
    await waitFor(() => expect(make).toBeEnabled());
    fireEvent.click(make);
    await waitFor(() =>
      expect(
        within(card("3")).getByText("3번 — 가장 적절한 것은 ③이다."),
      ).toBeVisible(),
    );
    // 이 문항만 — 머리 하나 · 문항 하나
    expect(solutionPosts().map((body) => body.kind)).toEqual([
      "group",
      "question",
    ]);
    expect(within(card("3")).queryByText(/해설 다시 생성 필요/)).toBeNull();

    // 발문을 고치면 해설은 지우지 않고 «다시 생성 필요»
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.change(within(card("3")).getByLabelText("발문"), {
      target: { value: "고친 발문" },
    });
    fireEvent.click(within(card("3")).getByRole("button", { name: "저장" }));
    expect(
      within(card("3")).getByText(
        "해설 다시 생성 필요 — 읽은 글이 바뀌었습니다.",
      ),
    ).toBeVisible();
    expect(
      within(card("3")).getByText("3번 — 가장 적절한 것은 ③이다."),
    ).toBeVisible();

    // 해설 칸을 손으로 고치면 지금 읽은 글을 본 것으로 적는다 — «다시 생성 필요»가 걷힌다
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.change(within(card("3")).getByLabelText("정답"), {
      target: { value: "④" },
    });
    fireEvent.change(within(card("3")).getByLabelText("해설"), {
      target: { value: "손으로 고친 해설. 가장 적절한 것은 ④이다." },
    });
    fireEvent.click(within(card("3")).getByRole("button", { name: "저장" }));
    expect(
      within(card("3")).getByText("손으로 고친 해설. 가장 적절한 것은 ④이다."),
    ).toBeVisible();
    expect(within(card("3")).queryByText(/해설 다시 생성 필요/)).toBeNull();
    await waitFor(() => {
      const crop3 = lastSave().crops.find(
        (crop) => crop.english?.label === "3",
      )!;
      expect(crop3.answer).toBe("④");
      expect(crop3.englishSolution!.explanation).toBe(
        "손으로 고친 해설. 가장 적절한 것은 ④이다.",
      );
    });
  });
});

describe("다시 읽기 필요 · 실패", () => {
  it("② 에서 머리 조각을 고치면 3 · 4가 «다시 읽기 필요» — ③ 으로 돌아오면 그 머리만 다시 읽는다. 실패는 문항마다 알리고 다시 시도한다", async () => {
    open();
    await startExam();
    await review();
    await readAll();

    fireEvent.click(steps().getByRole("button", { name: /1 영역 지정/ }));
    goToPage(0);
    await waitFor(() => expect(boxes("[3~4]")).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "선택" }));
    const box = boxes("[3~4]")[0];
    const top = box.style.top;
    box.focus();
    fireEvent.keyDown(box, { key: "ArrowDown", shiftKey: true });
    await waitFor(() => expect(boxes("[3~4]")[0].style.top).not.toBe(top));

    // 머리 읽기가 실패한다 — 서버 문구 그대로
    readRespond = (body) =>
      body.kind === "group"
        ? Response.json(
            { error: "글을 읽지 못했습니다. 다시 시도해 주세요." },
            { status: 502 },
          )
        : readResponse(body);
    await review();
    goToPage(0);
    await waitFor(() =>
      expect(within(card("3")).getByRole("alert")).toHaveTextContent(
        "글을 읽지 못했습니다. 다시 시도해 주세요.",
      ),
    );
    expect(within(card("4")).getByRole("alert")).toHaveTextContent(
      "글을 읽지 못했습니다. 다시 시도해 주세요.",
    );
    expect(within(card("3")).getByText("다시 읽기 필요")).toBeVisible();
    expect(within(card("1")).queryByText("다시 읽기 필요")).toBeNull();
    // 3 · 4 가 같이 기다린 머리는 한 번만 불렀다 · 본문은 그대로라 다시 읽지 않는다
    expect(reads().slice(37)).toEqual([
      expect.objectContaining({ kind: "group", label: null }),
    ]);

    readRespond = readResponse;
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 시도" }),
    );
    await waitFor(() =>
      expect(within(card("3")).getByText("인식 완료")).toBeVisible(),
    );
    expect(reads().slice(38)).toEqual([
      expect.objectContaining({ kind: "group", label: null }),
    ]);
    // 4번은 같은 머리를 이제 읽었으므로 다시 시도해도 부를 것이 없다
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "다시 시도" }),
    );
    await waitFor(() =>
      expect(within(card("4")).getByText("인식 완료")).toBeVisible(),
    );
    expect(reads()).toHaveLength(39);
  });

  it("문항 읽기가 실패하면 그 카드에 알리고 «다시 시도»로 다시 읽는다 — «다시 인식»은 머리까지 새로 읽는다", async () => {
    let failFive = true;
    readRespond = (body) =>
      body.kind === "question" && body.label === "5" && failFive
        ? Response.json(
            {
              error: "AI 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.",
            },
            { status: 503 },
          )
        : readResponse(body);
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(1);
    const five = await screen.findByRole("article", {
      name: "문제 5 인식 결과",
    });
    expect(within(five).getByRole("alert")).toHaveTextContent(
      "AI 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.",
    );
    expect(
      within(five).getByText(/아직 문자 인식 결과가 없습니다/),
    ).toBeVisible();
    failFive = false;
    fireEvent.click(within(five).getByRole("button", { name: "다시 시도" }));
    await waitFor(() =>
      expect(within(card("5")).getByText(/5번 발문/)).toBeVisible(),
    );
    expect(reads().slice(37)).toEqual([
      expect.objectContaining({ kind: "question", label: "5" }),
    ]);
    fireEvent.click(
      within(card("5")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(reads()).toHaveLength(40));
    expect(
      reads()
        .slice(38)
        .map((body) => body.kind),
    ).toEqual(["group", "question"]);
  });
});

describe("리드 검토(2026-12-08) — 읽기 경로", () => {
  it("1 · «다시 인식»을 곧 취소해도 처음부터 읽기가 남지 않는다 — 손으로 고친 머리를 자동 읽기가 덮지 않는다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    holdReads = true;
    fireEvent.click(
      within(
        await screen.findByRole("article", { name: "문제 3 인식 결과" }),
      ).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(reads()).toHaveLength(38));
    fireEvent.click(within(card("3")).getByRole("button", { name: "취소" }));
    await waitFor(() =>
      expect(within(card("3")).queryByText(/문제 인식/)).toBeNull(),
    );
    holdReads = false;
    // 공통 머리를 손으로 고친다
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.change(within(card("3")).getByLabelText("발문 줄"), {
      target: { value: "손으로 고친 머리" },
    });
    fireEvent.click(within(card("3")).getByRole("button", { name: "저장" }));
    expect(instructionOf("4")).toBe("손으로 고친 머리");
    // ② 에서 3번 본문을 조금 옮기고 돌아온다 — 본문만 다시 읽는다
    await moveBox("3", 1);
    await review();
    goToPage(0);
    await waitFor(() =>
      expect(within(card("3")).getByText("인식 완료")).toBeVisible(),
    );
    expect(reads().slice(38)).toEqual([
      expect.objectContaining({ kind: "question", label: "3" }),
    ]);
    expect(instructionOf("3")).toBe("손으로 고친 머리");
    expect(instructionOf("4")).toBe("손으로 고친 머리");
  });

  it("1 · 손으로 고친 머리 · 문항은 조각이 바뀌어도 자동 읽기 · «전체 디지털화»이 덮지 않는다 — 카드의 «다시 인식»만 덮는다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.change(within(card("3")).getByLabelText("발문 줄"), {
      target: { value: "손으로 고친 머리" },
    });
    fireEvent.change(within(card("3")).getByLabelText("발문"), {
      target: { value: "손으로 고친 발문" },
    });
    fireEvent.click(within(card("3")).getByRole("button", { name: "저장" }));
    await moveBox("3", 1);
    await moveBox("[3~4]", 1);
    await review();
    goToPage(0);
    await settle();
    expect(reads()).toHaveLength(37);
    expect(within(card("3")).getByText("다시 읽기 필요")).toBeVisible();
    expect(within(card("4")).getByText("다시 읽기 필요")).toBeVisible();
    expect(within(card("3")).getByText("손으로 고친 발문")).toBeVisible();
    expect(instructionOf("4")).toBe("손으로 고친 머리");
    expect(
      screen.getByRole("button", { name: "전체 디지털화" }),
    ).toBeDisabled();
    // 원장님이 누른 읽기는 고친 칸도 다시 읽는다
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() =>
      expect(within(card("3")).getByText("인식 완료")).toBeVisible(),
    );
    expect(
      reads()
        .slice(37)
        .map((body) => [body.kind, body.label]),
    ).toEqual([
      ["group", null],
      ["question", "3"],
    ]);
    expect(card("3").querySelector("u")).toHaveTextContent("틀린");
    expect(instructionOf("4")).toMatch(/^\[머리 \d+\]/);
    expect(within(card("4")).getByText("인식 완료")).toBeVisible();
  });

  it("2 · «다시 인식»으로 머리 글이 바뀌면 그 머리를 쓰는 검수 완료 문항의 검수를 푼다 — 글이 같으면 그대로", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 4 인식 결과" });
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "이 문제 검수 완료" }),
    );
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(reads()).toHaveLength(39));
    await waitFor(() =>
      expect(within(card("4")).getByText("검수 전")).toBeVisible(),
    );
    // 같은 글로 다시 읽으면 검수는 그대로
    const same = instructionOf("3")!;
    readRespond = (body) =>
      body.kind === "group"
        ? Response.json({
            kind: "group",
            fields: {
              instruction: same,
              passage: "Shared passage.",
              notes: ["*foothold 발판, 기반"],
              warnings: ["흐립니다."],
            },
          })
        : readResponse(body);
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "이 문제 검수 완료" }),
    );
    await waitFor(() =>
      expect(
        within(card("3")).getByRole("button", { name: "다시 인식" }),
      ).toBeEnabled(),
    );
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(reads()).toHaveLength(41));
    await waitFor(() =>
      expect(within(card("3")).queryByText(/문제 인식/)).toBeNull(),
    );
    expect(within(card("4")).getByText("검수 완료")).toBeVisible();
  });

  it("3 · 편집 창이 열린 채 읽기 결과가 들어오면 — 안 고친 칸은 새 결과를 두고, 고친 칸은 덮지 않고 알린다", async () => {
    let failing = true;
    readRespond = (body) =>
      failing &&
      (body.kind === "group" || body.label === "3" || body.label === "4")
        ? Response.json(
            { error: "AI 서버가 응답하지 않습니다." },
            { status: 503 },
          )
        : readResponse(body);
    open();
    await startExam();
    await review();
    goToPage(0);
    await waitFor(() =>
      expect(within(card("3")).getByRole("alert")).toBeVisible(),
    );
    await waitFor(() =>
      expect(within(card("4")).getByRole("alert")).toBeVisible(),
    );
    // 안 읽은 3 · 4 의 편집 창을 연다 — 3 은 그대로, 4 는 발문을 고친다
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.change(within(card("4")).getByLabelText("발문"), {
      target: { value: "손으로 고친 발문" },
    });
    failing = false;
    const before = reads().length;
    fireEvent.click(screen.getByRole("button", { name: "전체 디지털화" }));
    await waitFor(() =>
      expect(
        reads()
          .slice(before)
          .filter((body) => body.label === "3" || body.label === "4"),
      ).toHaveLength(2),
    );
    await waitFor(() =>
      expect(screen.queryAllByText(/문제 인식 (대기 )?중/)).toEqual([]),
    );
    // 3 — 아무것도 안 고치고 저장하면 새 결과가 남는다(빈 칸 · 빈 머리를 저장하지 않는다)
    fireEvent.click(within(card("3")).getByRole("button", { name: "저장" }));
    expect(card("3").querySelector("u")).toHaveTextContent("틀린");
    expect(instructionOf("3")).toMatch(/^\[머리 \d+\]/);
    // 4 — 고친 발문은 새 결과를 덮지 않고 알린다 · 다시 저장하면 고친 내용으로
    fireEvent.click(within(card("4")).getByRole("button", { name: "저장" }));
    expect(
      within(card("4")).getByText(
        "편집하는 동안 새 인식 결과가 들어왔습니다. 다시 저장하면 고친 내용으로 덮습니다.",
      ),
    ).toBeVisible();
    expect(within(card("4")).getByLabelText("발문")).toHaveValue(
      "손으로 고친 발문",
    );
    fireEvent.click(within(card("4")).getByRole("button", { name: "저장" }));
    expect(within(card("4")).getByText("손으로 고친 발문")).toBeVisible();
    expect(instructionOf("4")).toMatch(/^\[머리 \d+\]/);
  });

  it("4 · 단계를 오가도 읽기를 끊지 않는다 — 수학처럼 ② 에서 시작한 읽기가 ③ 에서도 이어지고, 문항마다 한 번만 읽는다", async () => {
    const view = open();
    holdReads = true;
    await startExam();
    // ② 에서 이미 읽기가 나갔다
    await waitFor(() => expect(reads().length).toBeGreaterThan(0));
    const first = reads().length;
    view.rerender(
      <DevAiProvider>
        <StudioView
          subject="english"
          onAdd={vi.fn()}
          onExport={vi.fn()}
          stepRequest={{ id: 1, step: "review" }}
        />
      </DevAiProvider>,
    );
    view.rerender(
      <DevAiProvider>
        <StudioView
          subject="english"
          onAdd={vi.fn()}
          onExport={vi.fn()}
          stepRequest={{ id: 2, step: "crop" }}
        />
      </DevAiProvider>,
    );
    expect(
      await screen.findByRole("button", { name: "선택" }),
    ).toBeInTheDocument();
    // 단계를 오가는 동안 붙잡힌 읽기가 끊기지 않았다 — 풀면 그 결과를 받고 나머지를 읽는다
    expect(reads()).toHaveLength(first);
    releaseReads();
    await readAll();
    await review();
    await settle();
    expect(reads()).toHaveLength(37);
  });

  it("5 · 머리 조각이 A → B → A 로 돌아와도 다시 읽는다(«다시 읽기 필요»에 갇히지 않는다)", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    await moveBox("[3~4]", 1);
    await review();
    goToPage(0);
    await waitFor(() => expect(reads()).toHaveLength(38));
    await waitFor(() =>
      expect(within(card("3")).getByText("인식 완료")).toBeVisible(),
    );
    await moveBox("[3~4]", -1);
    await review();
    goToPage(0);
    await waitFor(() => expect(reads()).toHaveLength(39));
    expect(reads()[38]).toMatchObject({ kind: "group" });
    await waitFor(() =>
      expect(within(card("3")).getByText("인식 완료")).toBeVisible(),
    );
    expect(within(card("4")).getByText("인식 완료")).toBeVisible();
  });

  it("6 · 손으로 누른 읽기도 이어 붙이기가 끝나기를 기다린다", async () => {
    // 크롭 그림은 본문 조각만이라(2026-12-08) 이어 붙이는 문항은 본문 조각이 둘인 6번이다
    open();
    await startExam();
    await review();
    await readAll();
    holdImages = true;
    await moveBox("6", 1, 1, { count: 2, which: 1 });
    await review();
    goToPage(1);
    await settle();
    expect(reads()).toHaveLength(37);
    fireEvent.click(
      within(card("6")).getByRole("button", { name: "다시 인식" }),
    );
    await settle();
    expect(reads()).toHaveLength(37);
    releaseImages();
    await waitFor(() => expect(reads()).toHaveLength(38));
    await waitFor(() =>
      expect(within(card("6")).getByText("인식 완료")).toBeVisible(),
    );
  });
});

/**
 * ④ 로 담기(2026-12-08 · en-x-output) — 수학 ③ 과 같은 자리 · 같은 단추(«담은 문항» · «N문항 담기» · «담고 내보내기»),
 * 카드 바닥의 «출력» · «담음» · «반영 전» · «반영». 담는 문항은 영어 칸(`englishExtract`)을 싣고, 영어 글은 수학 본문에 없다.
 */
describe("④ 로 담기 — 수학 ③ 과 같은 자리", () => {
  type Added = import("@/components/unified/types").StudioProblem[];
  const added = (onAdd: ReturnType<typeof vi.fn>, call = -1) =>
    onAdd.mock.calls.at(call)![0] as Added;
  const byLabel = (problems: Added, label: string) =>
    problems.find((problem) => problem.englishExtract?.label === label)!;

  it("다 읽으면 «29문항 담기» — 읽은 칸을 글 모드로 싣고(머리 포함), 영어 글은 수학 본문에 넣지 않는다", async () => {
    const onAdd = vi.fn();
    const onExport = vi.fn();
    open({ onAdd, onExport });
    await startExam();
    await review();
    await readAll();
    expect(screen.getByRole("button", { name: /담은 문항 0/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "29문항 담기" }));
    const problems = added(onAdd);
    expect(problems).toHaveLength(29);
    const three = byLabel(problems, "3");
    expect(three.englishExtract).toMatchObject({
      mode: "text",
      label: "3",
      question: { prompt: prompt3, passage, points: 2.7 },
    });
    expect(three.englishExtract!.heads).toHaveLength(1);
    expect(three.englishExtract!.heads[0]!.fields!.instruction).toMatch(
      /^\[머리 \d\] 다음 글을 읽고/,
    );
    expect(problems.every((problem) => problem.content === "")).toBe(true);
    expect(three.croppedImage).toBeUndefined();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    expect(within(card("3")).getByText("담음")).toBeVisible();
    expect(screen.getByRole("button", { name: /담은 문항 29/ })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: /내보내기/ }));
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it("«출력»을 원본 이미지로 바꾸면 «반영 전» — «반영»이 본문 그림으로 다시 담고, 읽은 머리는 글로 싣는다", async () => {
    const onAdd = vi.fn();
    open({ onAdd });
    await startExam();
    await review();
    await readAll();
    fireEvent.click(screen.getByRole("button", { name: "29문항 담기" }));
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    fireEvent.change(
      within(card("3")).getByRole("combobox", { name: "문제 3 출력 방식" }),
      { target: { value: "image" } },
    );
    expect(within(card("3")).getByText("반영 전")).toBeVisible();
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "문제 3 고친 내용 반영" }),
    );
    const [three] = added(onAdd);
    // 크롭 그림에는 머리가 없다(2026-12-08) — 머리는 묶음 위에 한 번, 읽었으니 글로
    expect(three!.englishExtract).toMatchObject({
      mode: "image",
      label: "3",
      question: null,
    });
    expect(three!.englishExtract!.heads).toHaveLength(1);
    expect(three!.englishExtract!.heads[0].fields).not.toBeNull();
    expect(three!.croppedImage).toMatch(/^data:image\//);
    expect(within(card("3")).getByText("담음")).toBeVisible();
  });

  it("같이 쓰는 머리를 고치면 그 머리를 쓰는 담은 문항(3 · 4)이 «반영 전» — 판 번호가 그대로여도", async () => {
    const onAdd = vi.fn();
    open({ onAdd });
    await startExam();
    await review();
    await readAll();
    fireEvent.click(screen.getByRole("button", { name: "29문항 담기" }));
    goToPage(0);
    await screen.findByRole("article", { name: "문제 4 인식 결과" });
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.change(within(card("4")).getByLabelText("발문 줄"), {
      target: { value: "[3~4] 고친 발문 줄" },
    });
    fireEvent.click(within(card("4")).getByRole("button", { name: "저장" }));
    expect(within(card("3")).getByText("반영 전")).toBeVisible();
    expect(within(card("4")).getByText("반영 전")).toBeVisible();
    expect(within(card("1")).getByText("담음")).toBeVisible();
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "문제 3 고친 내용 반영" }),
    );
    expect(added(onAdd)[0]!.englishExtract!.heads[0]!.fields!.instruction).toBe(
      "[3~4] 고친 발문 줄",
    );
  });

  it("못 읽은 문항은 «인식한 텍스트»를 고를 수 없고 원본 이미지로 담긴다(수학 «인식 전»과 같다)", async () => {
    readRespond = () => Response.json({ error: "읽기 실패" }, { status: 502 });
    const onAdd = vi.fn();
    open({ onAdd });
    await startExam();
    await review();
    await waitFor(() => expect(reads().length).toBeGreaterThan(0));
    await waitFor(() =>
      expect(screen.queryAllByText(/문제 인식 (대기 )?중/)).toEqual([]),
    );
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    const output = within(card("3")).getByRole("combobox", {
      name: "문제 3 출력 방식",
    });
    expect(output).toHaveDisplayValue("원본 이미지");
    expect(
      within(output).getByRole("option", { name: "인식한 텍스트" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "29문항 담기" }));
    expect(
      added(onAdd).every(
        (problem) =>
          problem.englishExtract?.mode === "image" &&
          problem.croppedImage &&
          problem.content === "",
      ),
    ).toBe(true);
  });
});

/**
 * 영어 읽기 결과는 판이 아니라 «읽은 조각 지문»으로 가린다(리드 검토 ③ · 2026-12-08). 출력 방식 · 이름 · 검수 표시처럼
 * 판만 올린 고침은 결과를 버릴 까닭이 아니다. 조각이 바뀌었으면 버리고 «다시 읽기 필요» — 자동 읽기가 새 조각을 읽는다.
 */
describe("읽기 결과는 읽은 조각 지문으로 가린다", () => {
  const toCrop = (view: ReturnType<typeof open>) =>
    view.rerender(
      <DevAiProvider>
        <StudioView
          subject="english"
          onAdd={vi.fn()}
          onExport={vi.fn()}
          stepRequest={{ id: 1, step: "crop" }}
        />
      </DevAiProvider>,
    );

  it("읽는 사이 «출력»을 원본 이미지로 바꿔도 읽은 결과가 들어간다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    const output = () =>
      within(card("3")).getByRole("combobox", { name: "문제 3 출력 방식" });
    expect(output()).toHaveDisplayValue("인식한 텍스트");
    holdReads = (body) => body.kind === "question";
    prompt3Now = "새로 읽은 발문";
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(heldReads).toHaveLength(1));
    fireEvent.change(output(), { target: { value: "image" } });
    releaseReads();
    await waitFor(() =>
      expect(within(card("3")).getByText("새로 읽은 발문")).toBeVisible(),
    );
    expect(output()).toHaveDisplayValue("원본 이미지");
    expect(within(card("3")).getByText("인식 완료")).toBeVisible();
  });

  it("읽는 사이 ② 에서 본문 조각을 옮기면 결과는 버리고 «다시 읽기 필요» — ③ 으로 돌아오면 새 조각을 읽는다", async () => {
    const view = open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    holdReads = (body) => body.kind === "question";
    prompt3Now = "옛 조각을 읽은 발문";
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(heldReads).toHaveLength(1));
    // 읽는 동안 단계 띠는 막혀 있다 — 바깥 단계 요청으로 ② 로 가서 3번 본문을 옮긴다
    toCrop(view);
    await screen.findByRole("button", { name: "선택" });
    await moveBox("3", 1);
    releaseReads();
    await settle();
    holdReads = true;
    prompt3Now = "새 조각을 읽은 발문";
    await review();
    goToPage(0);
    await waitFor(() => expect(heldReads).toHaveLength(1));
    expect(reads().at(-1)).toMatchObject({ kind: "question", label: "3" });
    expect(within(card("3")).getByText("다시 읽기 필요")).toBeVisible();
    expect(within(card("3")).queryByText("옛 조각을 읽은 발문")).toBeNull();
    releaseReads();
    await waitFor(() =>
      expect(within(card("3")).getByText("새 조각을 읽은 발문")).toBeVisible(),
    );
    expect(within(card("3")).getByText("인식 완료")).toBeVisible();
  });

  it("머리도 같다 — 읽는 사이 ② 에서 머리 조각을 옮기면 머리 결과는 버리고, ③ 으로 돌아오면 새 조각을 읽는다", async () => {
    const view = open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    const before = instructionOf("3");
    holdReads = (body) => body.kind === "group";
    headText = "옛 조각을 읽은 머리";
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(heldReads).toHaveLength(1));
    toCrop(view);
    await screen.findByRole("button", { name: "선택" });
    await moveBox("[3~4]", 1);
    releaseReads();
    await settle();
    holdReads = true;
    headText = null;
    await review();
    goToPage(0);
    await waitFor(() =>
      expect(reads().at(-1)).toMatchObject({ kind: "group", label: null }),
    );
    expect(within(card("4")).getByText("다시 읽기 필요")).toBeVisible();
    expect(within(head("4")).queryByText("옛 조각을 읽은 머리")).toBeNull();
    expect(instructionOf("4")).toBe(before);
    releaseReads();
    await waitFor(() =>
      expect(within(card("4")).getByText("인식 완료")).toBeVisible(),
    );
    expect(instructionOf("4")).not.toBe(before);
    expect(instructionOf("4")).toMatch(/^\[머리 \d+\]/);
  });
});

/**
 * 원장님 2026-12-08 — ③ 에서 «전체 해설 생성»이 도는 중(해설 14/27)에 «전체 디지털화»가 켜져 보였는데 눌러도 아무 일이
 * 없었다. 재현: 읽기 하나가 실패한 채 해설을 돌리면, 누른 읽기는 같은 대기열(동시 2)의 해설 스물여덟 개 뒤에 섰다(카드에만
 * «문제 인식 대기 중», 위 띠는 «해설»). 그리고 다시 누르면 대상이 이미 줄에 있어 정말로 아무것도 안 했다 — 단추는 켜진 채.
 */
describe("«전체 디지털화» — 해설을 만드는 동안(원장님 2026-12-08 «눌러도 아무 일이 없다»)", () => {
  /** 5번 읽기만 실패시키고 다 읽는다 — «전체 디지털화»가 읽을 것이 5번 하나 남는다 */
  async function failFiveThenReadAll() {
    let failFive = true;
    readRespond = (body) =>
      body.kind === "question" && body.label === "5" && failFive
        ? Response.json(
            {
              error: "AI 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.",
            },
            { status: 503 },
          )
        : readResponse(body);
    await startExam();
    await review();
    await readAll();
    failFive = false;
  }
  const digitize = () => screen.getByRole("button", { name: "전체 디지털화" });
  const solveAll = () => screen.getByRole("button", { name: "전체 해설 생성" });

  it("누른 읽기는 해설 대기열 뒤에 서지 않는다 — 자리가 나면 먼저 읽는다", async () => {
    open();
    await failFiveThenReadAll();
    expect(digitize()).toBeEnabled();
    holdSolutions = true;
    fireEvent.click(solveAll());
    await waitFor(() => expect(heldSolutions).toHaveLength(2));
    fireEvent.click(digitize());
    await settle();
    const before = posts.length;
    holdSolutions = false;
    releaseSolutions();
    await waitFor(() => expect(reads()).toHaveLength(38), { timeout: 8000 });
    expect(reads()[37]).toMatchObject({ kind: "question", label: "5" });
    // 앞의 두 자리가 비자마자 읽었다 — 남은 해설 스물여섯 개가 끝나기를 기다리지 않았다
    const readAt = posts.findIndex(
      (post, index) => index >= before && post.url === ENGLISH_READ,
    );
    expect(
      posts
        .slice(before, readAt)
        .filter((post) => post.url === ENGLISH_SOLUTION).length,
    ).toBeLessThan(5);
    goToPage(1);
    await waitFor(() =>
      expect(within(card("5")).getByText(/5번 발문/)).toBeVisible(),
    );
  });

  it("대상이 다 줄에 섰으면 꺼지고 까닭을 보인다 — «전체 해설 생성»도 같다", async () => {
    open();
    await failFiveThenReadAll();
    holdSolutions = true;
    fireEvent.click(solveAll());
    await waitFor(() => expect(heldSolutions).toHaveLength(2));
    // 해설은 대상 전부가 이미 줄에 섰다 — 또 눌러도 할 일이 없다
    await waitFor(() => expect(solveAll()).toBeDisabled());
    expect(solveAll()).toHaveAccessibleDescription("해설 생성 중입니다.");
    expect(digitize()).toBeEnabled();
    holdReads = true;
    fireEvent.click(digitize());
    await waitFor(() => expect(digitize()).toBeDisabled());
    expect(digitize()).toHaveAccessibleDescription("문제 인식 중입니다.");
    holdSolutions = false;
    releaseSolutions();
    releaseReads();
    await waitFor(() => expect(reads()).toHaveLength(38), { timeout: 8000 });
    // 다 읽었으면 읽을 것이 없다
    await waitFor(() =>
      expect(digitize()).toHaveAccessibleDescription("읽을 문항이 없습니다."),
    );
  });

  it("«N문항 담기» · «담고 내보내기»는 해설이 끝날 때까지 꺼지고 그 까닭을 보인다", async () => {
    open();
    await startExam();
    await review();
    await readAll();
    const add = screen.getByRole("button", { name: "29문항 담기" });
    expect(add).toBeEnabled();
    expect(add).not.toHaveAttribute("title");
    holdSolutions = true;
    fireEvent.click(solveAll());
    await waitFor(() => expect(add).toBeDisabled());
    expect(add).toHaveAccessibleDescription(
      "해설 생성 중입니다. 끝나면 담을 수 있습니다.",
    );
    expect(
      screen.getByRole("button", { name: /담고 내보내기/ }),
    ).toHaveAccessibleDescription(
      "해설 생성 중입니다. 끝나면 내보낼 수 있습니다.",
    );
    // 아무것도 안 담았다
    expect(screen.getByRole("button", { name: /담은 문항 0/ })).toHaveAttribute(
      "title",
      "담은 문항이 없습니다.",
    );
    // 카드 — 해설을 만드는 문항은 «해설 생성» · «이 문제 검수 완료»가 작업이 끝나기를 기다린다
    goToPage(0);
    const one = await screen.findByRole("article", {
      name: "문제 1 인식 결과",
    });
    await waitFor(() =>
      expect(
        within(one).getByRole("button", { name: "이 문제 검수 완료" }),
      ).toBeDisabled(),
    );
    expect(
      within(one).getByRole("button", { name: "이 문제 검수 완료" }),
    ).toHaveAccessibleDescription(
      "해설 생성 중입니다. 끝나면 누를 수 있습니다.",
    );
    holdSolutions = false;
    releaseSolutions();
    await waitFor(() => expect(add).toBeEnabled(), { timeout: 8000 });
    expect(add).not.toHaveAttribute("title");
  });

  it("반증 — 읽는 동안 다른 카드에서 같이 쓰는 머리를 고쳐도 «읽을 문항»에 갇히지 않는다", async () => {
    // 리드가 본 후보(a): 머리 읽기가 «읽은 머리» 표를 «손으로 고쳤으면 덮지 않는다»보다 먼저 적는다. 고친 머리는 지금 조각의
    // 지문으로 저장돼 «읽음»이라 대상에 남지 않는다 — 단추가 켜진 채 헛도는 길이 아니다.
    open();
    await startExam();
    await review();
    await readAll();
    goToPage(0);
    await screen.findByRole("article", { name: "문제 3 인식 결과" });
    holdReads = true;
    fireEvent.click(
      within(card("3")).getByRole("button", { name: "다시 인식" }),
    );
    await waitFor(() => expect(reads()).toHaveLength(38));
    // 3번이 머리를 읽는 동안 4번 카드에서 같은 머리를 고친다
    fireEvent.click(
      within(card("4")).getByRole("button", { name: "내용 수정" }),
    );
    fireEvent.change(within(card("4")).getByLabelText("발문 줄"), {
      target: { value: "손으로 고친 머리" },
    });
    fireEvent.click(within(card("4")).getByRole("button", { name: "저장" }));
    releaseReads();
    await waitFor(() =>
      expect(within(card("3")).getByText("인식 완료")).toBeVisible(),
    );
    expect(instructionOf("3")).toBe("손으로 고친 머리");
    expect(within(card("4")).queryByText("다시 읽기 필요")).toBeNull();
    expect(digitize()).toBeDisabled();
    expect(digitize()).toHaveAccessibleDescription("읽을 문항이 없습니다.");
  });
});

describe("④ «원본 편집» — 지금 작업의 문항만 ③ 카드로(수학 ④ 와 같은 길 · 2026-12-08)", () => {
  /** 셸이 넘기는 복원 요청 — 담은 문항의 크롭 그대로(`problem.studioCrop`) */
  const reopen = (view: ReturnType<typeof open>, crops: StudioCrop[], id = 1) =>
    view.rerender(
      <DevAiProvider>
        <StudioView
          subject="english"
          onAdd={vi.fn()}
          onExport={vi.fn()}
          restoreRequest={{ id, crops }}
        />
      </DevAiProvider>,
    );

  it("작업에 있는 문항 id 를 밖에 알린다 — 불러오는 동안은 «모름»(null)", async () => {
    const onCropIdsChange = vi.fn();
    open({ onCropIdsChange });
    // 저장된 작업을 되살리는 동안 — ④ 는 «작업에 없다»가 아니라 «불러오는 중»이라 말해야 한다
    expect(onCropIdsChange.mock.calls[0]).toEqual([null]);
    await startExam();
    await waitFor(() => {
      const ids = onCropIdsChange.mock.calls.at(-1)![0] as string[];
      expect(ids).toHaveLength(LABELS.length);
      expect(new Set(ids)).toEqual(
        new Set(lastSave().crops.map((crop) => crop.id)),
      );
    });
  });

  it("작업에 있는 문항 — 그 쪽 · ③ 카드를 고른다. 원본 · 문항을 새로 만들지 않는다", async () => {
    const view = open();
    await startExam();
    await waitFor(() =>
      expect(
        lastSave().crops.some((crop) => crop.english?.label === "서술형 1"),
      ).toBe(true),
    );
    const before = lastSave();
    const target = before.crops.find(
      (crop) => crop.english?.label === "서술형 1",
    )!;
    reopen(view, [structuredClone(target)]);
    await waitFor(() =>
      expect(card("서술형 1")).toHaveAttribute("data-selected", "true"),
    );
    await waitFor(() => {
      expect(lastSave().step).toBe("review");
      expect(lastSave().activeCropId).toBe(target.id);
    });
    expect(lastSave().sources).toHaveLength(before.sources.length);
    expect(lastSave().crops.map((crop) => crop.id)).toEqual(
      before.crops.map((crop) => crop.id),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("작업에 없는 문항 — 수학처럼 새 그림 원본으로 되살리지 않고 까닭을 알린다(영어 문항은 쪽 영역에서 묶여 나온다)", async () => {
    const view = open();
    await startExam();
    await waitFor(() => expect(lastSave()?.crops).toHaveLength(LABELS.length));
    const before = lastSave();
    const stranger: StudioCrop = {
      ...structuredClone(before.crops[0]),
      id: "다른-작업의-문항",
      sourceId: "다른-작업의-원본",
      english: undefined,
    };
    reopen(view, [stranger]);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "이 문제를 추출한 작업이 열려 있지 않습니다.",
    );
    await settle();
    expect(listLabels()).toEqual(LABELS);
    expect(lastSave().sources).toHaveLength(before.sources.length);
    expect(lastSave().crops.map((crop) => crop.id)).toEqual(
      before.crops.map((crop) => crop.id),
    );
    expect(lastSave().step).toBe(before.step);
  });
});
