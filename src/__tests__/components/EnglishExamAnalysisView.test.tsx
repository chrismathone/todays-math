/**
 * 오늘 영어 «기출분석»(2026-12-08) — 수학 «기출분석» 화면의 영어판. 부품은 수학 것이고 과목 판만 다르다:
 * 영어 API · 영어 축과 문구(mathlab 영어 갈래) · 교과서 → 레슨 올리기 · 수학과 같은 난이도 신호등(H1) · 변별 절 없음.
 * fetch 대역만 쓴다(운영 · 유료 API 에 닿지 않는다). 시험지 · 학교 이름은 지어낸 것이다.
 */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EnglishExamAnalysisView from "@/components/english/exam-analysis/EnglishExamAnalysisView";
import type {
  ExamPaperDetail,
  ExamPaperListResponse,
} from "@/contracts/examAnalysis.contract";
import {
  getEnglishLessonScopeOptions,
  getEnglishTextbooks,
} from "@/lib/exam-analysis/english/textbooks";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { buildTrendDashboard } from "@/lib/exam-analysis/trendDashboard";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();

const API = "/api/exam-analysis/english";

const q = (
  n: number | string,
  extra: Partial<AnalyzedQuestion> = {},
): AnalyzedQuestion => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  difficulty_reason: null,
  question_type: "reading",
  ability_domain: "understanding",
  points: 5,
  topic: "고1 영어 > 독해 > 주제 찾기",
  ai_comment: `${n}번 코멘트`,
  confidence: 0.9,
  confidence_reason: null,
  is_correct: null,
  student_answer: null,
  earned_points: null,
  error_type: null,
  ...extra,
});

const list = (): ExamPaperListResponse => ({
  data: [
    {
      id: "p1",
      title: "가람고 2026 1학기 중간 영어",
      grade: "고1",
      category: "공통영어1",
      schoolName: "가람고",
      status: "COMPLETED",
      analysisStep: 4,
      createdAt: "2026-05-02T03:00:00.000Z",
      teacher: { id: "t1", name: "강사 가" },
      totalQuestions: 3,
      totalPoints: 15,
      commentary: "none",
    },
    {
      id: "p2",
      title: "누리중 2025 2학기 기말 영어",
      grade: "중2",
      category: null,
      schoolName: null,
      status: "PENDING",
      analysisStep: 0,
      createdAt: "2026-04-01T03:00:00.000Z",
      teacher: { id: "t2", name: "원장 나" },
      totalQuestions: null,
      totalPoints: null,
      commentary: "none",
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 2,
    totalPages: 1,
    owners: [
      { id: "t1", name: "강사 가" },
      { id: "t2", name: "원장 나" },
    ],
    canUpload: true,
  },
});

const detail = (over: Partial<ExamPaperDetail> = {}): ExamPaperDetail => ({
  id: "p1",
  title: "가람고 2026 1학기 중간 영어",
  grade: "고1",
  category: "공통영어1",
  schoolName: "가람고",
  schoolId: null,
  examScope: null,
  examStats: null,
  fileType: "pdf",
  fileCount: 1,
  status: "COMPLETED",
  analysisStep: 4,
  errorMessage: null,
  createdAt: "2026-05-02T03:00:00.000Z",
  updatedAt: "2026-05-02T03:00:00.000Z",
  teacher: { id: "t1", name: "강사 가" },
  analysis: {
    id: "a1",
    questions: [
      q(1),
      q(2, {
        question_type: "grammar",
        ability_domain: "accuracy",
        ai_comment: null,
      }),
      q(3, {
        question_format: "essay",
        difficulty: "4",
        question_type: "writing",
        ability_domain: "expression",
      }),
    ],
    summary: { difficulty_distribution: {}, type_distribution: {} },
    modelVersion: "claude-sonnet-5-5 / prompt en-v1.6.0",
    totalQuestions: 3,
    totalPoints: 15,
    analyzedAt: "2026-05-02T03:00:00.000Z",
    analyzedBy: { id: "t1", name: "강사 가" },
  },
  commentary: { state: "none", overallComment: null },
  ...over,
});

type Call = { url: string; method: string; body: unknown };
let calls: Call[] = [];
let routes: (call: Call) => Response | Promise<Response> | undefined;
const ok = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

beforeEach(() => {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call: Call = {
        url: String(input),
        method: init?.method ?? "GET",
        body:
          typeof init?.body === "string"
            ? JSON.parse(init.body)
            : (init?.body ?? null),
      };
      calls.push(call);
      const res = await routes(call);
      if (!res)
        throw new Error(`fetch 대역에 없는 요청: ${call.method} ${call.url}`);
      return res;
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const papersRoute = (c: Call) =>
  c.method === "GET" && c.url.startsWith(`${API}?`) ? ok(list()) : undefined;

/** 문항별 분석 표 — 단원 절 · 방사형에도 같은 이름이 있어 표 안에서 찾는다 */
const table = () =>
  screen.getByRole("columnheader", { name: "유형" }).closest("table")!;

async function openPaper(
  d: ExamPaperDetail,
  extra?: (c: Call) => Response | undefined,
) {
  routes = (c) =>
    extra?.(c) ??
    papersRoute(c) ??
    (c.method === "GET" && c.url === `${API}/${d.id}`
      ? ok({ data: d })
      : undefined);
  render(<EnglishExamAnalysisView />);
  fireEvent.click(
    await screen.findByRole("button", { name: `${d.title} 열기` }),
  );
  await screen.findByRole("heading", { name: d.title });
}

describe("목록", () => {
  it("401이 이어지면 자동 반복을 멈추고 복귀 때 한 번만 다시 읽는다", async () => {
    const row = detail({ status: "ANALYZING" });
    let count = 0;
    routes = (c) => {
      if (c.url !== `${API}/p1`) return papersRoute(c);
      count++;
      if (count === 2 || count === 3)
        return new Response(null, { status: 401 });
      return ok({ data: count === 1 ? row : detail() });
    };
    render(<EnglishExamAnalysisView />);
    const open = await screen.findByRole("button", {
      name: `${row.title} 열기`,
    });
    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(open);
      });
      await act(() => vi.advanceTimersByTimeAsync(20000));
      expect(count).toBe(3);
      expect(screen.queryByRole("heading", { name: row.title })).toBeNull();
      expect(screen.getByRole("alert")).toHaveTextContent("로그인");
      await act(async () => {
        fireEvent(document, new Event("visibilitychange"));
        fireEvent.focus(window);
      });
      expect(count).toBe(4);
      expect(screen.getByRole("heading", { name: row.title })).toBeVisible();
      await act(() => vi.advanceTimersByTimeAsync(8000));
      expect(count).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it("분석 조회가 느릴 때 겹쳐 읽지 않고 권한 거절 뒤에는 멈춘다", async () => {
    const row = detail({ status: "ANALYZING" });
    const pending = Promise.withResolvers<Response>();
    let count = 0;
    routes = (c) => {
      if (c.url === `${API}/p1`) {
        count += 1;
        return count === 1 ? ok({ data: row }) : pending.promise;
      }
      return papersRoute(c);
    };
    render(<EnglishExamAnalysisView />);
    const open = await screen.findByRole("button", {
      name: `${row.title} 열기`,
    });
    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(open);
      });
      await act(() => vi.advanceTimersByTimeAsync(8500));
      expect(count).toBe(2);
      await act(async () =>
        pending.resolve(new Response(null, { status: 403 })),
      );
      await act(() => vi.advanceTimersByTimeAsync(4500));
      expect(count).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("영어 API 를 읽는다 · 과목 줄은 세부 과목(없으면 «영어») · 총평 칸 · 거르기는 없다 · 탭은 «시험지 · 학교 경향» · [시험지 올리기]", async () => {
    routes = papersRoute;
    render(<EnglishExamAnalysisView />);
    const table = await screen.findByRole("table", { name: "시험지 목록" });
    expect(calls[0]!.url).toBe(`${API}?page=1`);
    const rows = within(table).getAllByRole("row");
    expect(
      within(rows[0]!)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).not.toContain("총평");
    const cells1 = within(rows[1]!)
      .getAllByRole("cell")
      .map((c) => c.textContent);
    expect(cells1).toContain("고1");
    expect(cells1).toContain("3");
    expect(rows[1]!.textContent).not.toMatch(/공통영어1|만점/);
    expect(within(rows[2]!).getByText("중2")).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "총평" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "학년" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("tablist", { name: "기출분석 메뉴" }))
        .getAllByRole("tab")
        .map((t) => t.textContent),
    ).toEqual(["시험지", "학교 경향"]);
    expect(
      screen.getByRole("heading", { name: "기출분석" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "시험지 올리기" }),
    ).toBeInTheDocument();
  });

  it("지우기도 영어 API 로", async () => {
    routes = (c) =>
      c.method === "DELETE" ? ok({ data: { ok: true } }) : papersRoute(c);
    render(<EnglishExamAnalysisView />);
    await screen.findByRole("table", { name: "시험지 목록" });
    fireEvent.click(
      screen.getAllByRole("button", { name: "시험지 지우기" })[0]!,
    );
    fireEvent.click(await screen.findByRole("button", { name: "지우기" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "DELETE")?.url).toBe(`${API}/p1`),
    );
  });
});

describe("시험지 한 장 — mathlab 영어 화면의 차례 · 문구", () => {
  it("머리는 «영어» 꼬리표 · «시험 추정 난이도» · 탭은 기본 분석 · AI 코멘트 · 학습 대책(3단계) 셋", async () => {
    await openPaper(detail());
    expect(screen.getByText("영어")).toBeInTheDocument();
    expect(screen.getByText("시험 추정 난이도")).toBeInTheDocument();
    expect(
      screen.getAllByRole("tab").map((t) => t.textContent?.replace(/\d+$/, "")),
    ).toEqual(["기본 분석", "AI 코멘트", "학습 대책"]);
    expect(screen.queryByText("prompt en-v1.6.0")).toBeInTheDocument();
    // 최신 판이라 재분석 권유가 없다
    expect(screen.queryByText(/이전 버전/)).not.toBeInTheDocument();
  });

  it("🔴 AI 코멘트 — mathlab 영어 표: 머리 넷 · 영어 유형 · 능력 칩 · «추정 난이도 분석» · 핵심 단어 칩 · 피드백", async () => {
    const d = detail();
    d.analysis!.questions[0] = q(1, {
      difficulty_reason: "지문이 길다",
      key_vocab: [{ word: "resilient", meaning: "회복력 있는" }],
    } as Partial<AnalyzedQuestion>);
    await openPaper(d);
    fireEvent.click(screen.getByRole("tab", { name: /AI 코멘트/ }));
    const region = within(screen.getByRole("region", { name: "AI 코멘트" }));
    const rows = region.getAllByRole("row");
    expect(
      within(rows[0]!)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["번호", "단원", "AI 코멘트", "피드백"]);
    expect(rows).toHaveLength(4);
    const r1 = within(rows[1]!);
    expect(r1.getByText("독해")).toBeInTheDocument();
    expect(r1.getByText("resilient")).toBeInTheDocument();
    expect(r1.getByRole("button", { name: "1번 피드백" })).toBeInTheDocument();
    expect(within(rows[2]!).getByText("어법")).toBeInTheDocument();
    fireEvent.click(
      region.getByRole("button", { name: "추정 난이도 분석 (3)" }),
    );
    expect(r1.getByText("난이도 근거: 지문이 길다")).toBeInTheDocument();
  });

  it("«학습 대책» 탭(3단계) — 저장분을 GET 으로 읽고 탭이 선다", async () => {
    const d = detail();
    await openPaper(d, (c) =>
      c.method === "GET" && c.url === `${API}/${d.id}/study`
        ? ok({ data: { analysisId: d.analysis!.id, pack: null } })
        : c.method === "POST" && c.url === `${API}/${d.id}/study`
          ? ok(
              { error: { message: "시험지에서 단어·구문을 찾지 못했습니다" } },
              500,
            )
          : undefined,
    );
    fireEvent.click(screen.getByRole("tab", { name: /학습 대책/ }));
    expect(
      await screen.findByRole("region", { name: "학습 대책" }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        calls.some(
          (c) => c.method === "GET" && c.url === `${API}/${d.id}/study`,
        ),
      ).toBe(true),
    );
  });

  it("변별 문항 절은 없고 · 서술형 절은 영어 문구 · 문항 표 위에 «난이도는 AI 추정» 알림", async () => {
    await openPaper(detail());
    expect(
      screen.queryByRole("region", { name: "변별력 분석" }),
    ).not.toBeInTheDocument();
    const essay = screen.getByRole("region", { name: "서술형 문항 집중 분석" });
    expect(within(essay).getByText("AI 추정·교사 판단")).toBeInTheDocument();
    expect(
      within(essay).getByText(
        "서술형 배점은 전체의 33%입니다. 실제 변별력은 학생 응답으로 확인해야 하며, 부분점수·감점은 문항별 채점 기준을 따릅니다.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "난이도는 AI 추정 또는 교사 판단입니다. 실제 오답률·변별력을 뜻하지 않습니다. 문항별 응답 통계가 있으면 아래 확인·수정에서 응답 집단과 출처를 함께 기록할 수 있습니다.",
      ),
    ).toBeInTheDocument();
    // 문항별 «피드백» 칸(수학과 같다 — 계획 §6.4)
    expect(
      within(table()).getByRole("columnheader", { name: "피드백" }),
    ).toBeInTheDocument();
  });

  it("🔴 난이도 색은 수학과 같은 H1 신호등(4단계 주황 #f97316 · 잉크 글자) — 원장님 2026-12-13", async () => {
    await openPaper(detail());
    const essay = screen.getByRole("region", { name: "서술형 문항 집중 분석" });
    // 난이도 분포 막대(색을 칠한 칸) — 서술형 하나가 4단계
    const [bar] = [...essay.querySelectorAll<HTMLElement>("i[style]")];
    expect(bar).toHaveStyle({
      background: "#f97316",
      color: "var(--learn-ink)",
    });
  });

  it("유형 · 능력 축은 영어 — 방사형 «유형»과 표의 고르기(듣기는 듣기 문항에만)", async () => {
    await openPaper(
      detail({
        analysis: {
          ...detail().analysis!,
          questions: [
            q(1),
            q(2, { question_type: "listening", ability_domain: "reasoning" }),
            q(3, { question_type: "grammar", ability_domain: "accuracy" }),
          ],
        },
      }),
    );
    const radar = screen.getByRole("region", { name: "능력 영역 분포" });
    expect(within(radar).getByRole("img").getAttribute("aria-label")).toBe(
      // 옛 넷(understanding · reasoning · accuracy)은 영어 다섯으로 읽는다
      "능력 영역 분포: 세부 정보 파악 1문항, 중심 내용 파악 0문항, 맥락·함축 추론 1문항, 언어 형식·어휘 1문항, 표현·쓰기 0문항",
    );
    fireEvent.click(within(radar).getByRole("button", { name: "유형" }));
    expect(
      within(screen.getByRole("region", { name: "유형 분포" }))
        .getByRole("img")
        .getAttribute("aria-label"),
    ).toBe(
      "유형 분포: 어법 1문항, 어휘 0문항, 독해 1문항, 서술·영작 0문항, 의사소통 0문항, 듣기 1문항",
    );
    // 유형 고르기 — 독해 문항에는 듣기가 없고, 듣기 문항에는 있다
    const menu = (current: string) => {
      const cell = within(table()).getByRole("button", { name: current });
      fireEvent.click(cell);
      const items = [
        ...table().querySelectorAll<HTMLElement>("[data-menu] button"),
      ].map((b) => b.textContent);
      fireEvent.click(cell);
      return items;
    };
    expect(menu("독해")).toEqual([
      "어법",
      "어휘",
      "독해",
      "서술·영작",
      "의사소통",
    ]);
    expect(menu("듣기")).toEqual([
      "어법",
      "어휘",
      "독해",
      "서술·영작",
      "의사소통",
      "듣기",
    ]);
  });

  it("교정은 영어 API 로 · 영어 유형 값으로", async () => {
    await openPaper(detail(), (c) =>
      c.method === "PATCH" ? ok({ data: { ok: true } }) : undefined,
    );
    fireEvent.click(within(table()).getByRole("button", { name: "독해" }));
    fireEvent.click(within(table()).getByRole("button", { name: "어휘" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")).toEqual({
        url: `${API}/p1/questions/1`,
        method: "PATCH",
        body: { question_type: "vocabulary", analysisId: "a1" },
      }),
    );
  });

  it("올린 뒤(분석 없음) — [분석 실행] 이 영어 분석을 부르고 끝나면 다시 읽는다", async () => {
    const pending = detail({
      status: "PENDING",
      analysisStep: 0,
      analysis: null,
    });
    let analyzed = false;
    await openPaper(pending, (c) => {
      if (c.method === "POST" && c.url === `${API}/p1/analyze`) {
        analyzed = true;
        return ok({ data: { analysisId: "a1" } });
      }
      if (analyzed && c.method === "GET" && c.url === `${API}/p1`)
        return ok({ data: detail() });
      return undefined;
    });
    fireEvent.click(screen.getByRole("button", { name: "분석 실행" }));
    expect(
      await screen.findByRole("tab", { name: "기본 분석" }),
    ).toBeInTheDocument();
    expect(analyzed).toBe(true);
  });

  it("학교 공지 지표 저장도 영어 API 로", async () => {
    await openPaper(detail(), (c) =>
      c.method === "PATCH" && c.url === `${API}/p1`
        ? ok({ data: detail() })
        : undefined,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /학교 공지 지표 입력/ }),
    );
    const box = within(
      screen.getByRole("dialog", { name: "학교 공지 지표 입력" }),
    );
    fireEvent.change(box.getByRole("textbox", { name: "과목평균" }), {
      target: { value: "73.4" },
    });
    fireEvent.click(box.getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.url).toBe(`${API}/p1`),
    );
  });
});

describe("올리기 — mathlab 영어 갈래(세부 과목 → 교과서 → 레슨)", () => {
  const file = (name: string, type: string, size: number) => {
    const f = new File(["%PDF-1.7"], name, { type });
    Object.defineProperty(f, "size", { value: size });
    return f;
  };
  const pick = (files: File[]) =>
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files },
    });

  it("고1 — 세부 과목을 고르기 전에는 교과서가 잠기고, 고르면 그 과목 책 · 레슨을 고른다 · 만들기는 영어 API 로", async () => {
    routes = (c) => {
      if (c.url === "/api/exam-analysis/signed-upload-urls")
        return ok({
          data: [
            {
              key: "exam-analysis/b/k.pdf",
              uploadUrl: "https://s.example/upload?token=t",
              contentType: "application/pdf",
            },
          ],
        });
      if (c.url.startsWith("https://s.example/"))
        return new Response("{}", { status: 200 });
      if (c.method === "POST" && c.url === API)
        return ok({ data: { id: "p9" } }, 201);
      if (c.method === "POST" && c.url === `${API}/p9/analyze`)
        return new Promise<Response>(() => {});
      if (c.url === `${API}/p9`)
        return ok({
          data: detail({
            id: "p9",
            title: "새 영어 시험지",
            status: "PENDING",
            analysis: null,
          }),
        });
      return papersRoute(c);
    };
    render(<EnglishExamAnalysisView />);
    fireEvent.click(
      await screen.findByRole("button", { name: "시험지 올리기" }),
    );
    pick([file("시험지.pdf", "application/pdf", 1000)]);
    fireEvent.change(screen.getByPlaceholderText("예: 2025 1학기 중간고사"), {
      target: { value: "새 영어 시험지" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /학년/ }), {
      target: { value: "고1" },
    });
    const course = screen.getByRole("combobox", { name: "세부 과목" });
    expect(
      within(course)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["선택", "공통영어1", "공통영어2"]);
    const book = screen.getByRole("combobox", { name: "교과서" });
    expect(book).toBeDisabled();
    expect(within(book).getAllByRole("option")[0]!.textContent).toBe(
      "세부 과목을 먼저 선택",
    );
    expect(
      screen.getByText(/교과서를 고르면 해당 책의 Lesson\/Unit을/),
    ).toBeInTheDocument();
    fireEvent.change(course, { target: { value: "공통영어1" } });
    const books = getEnglishTextbooks("고1", "공통영어1");
    expect(within(book).getAllByRole("option")).toHaveLength(books.length + 1);
    const first = books[0]!;
    fireEvent.change(book, { target: { value: first.id } });
    fireEvent.click(
      screen.getByRole("button", { name: "출제범위 고르기: 고른 레슨 없음" }),
    );
    const dialog = screen.getByRole("dialog", { name: "출제범위 고르기" });
    const lesson = getEnglishLessonScopeOptions(first.id)[0]!;
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: new RegExp(
          `^${lesson.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
        ),
      }),
    );
    expect(within(dialog).getByText("1개 레슨 선택됨")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    fireEvent.click(screen.getByRole("button", { name: "업로드" }));
    expect(
      await screen.findByRole("heading", { name: "새 영어 시험지" }),
    ).toBeInTheDocument();
    const create = calls.find((c) => c.method === "POST" && c.url === API)!;
    expect(create.body).toMatchObject({
      title: "새 영어 시험지",
      grade: "고1",
      category: "공통영어1",
      textbookId: first.id,
      examScope: [lesson.value],
      fileKeys: ["exam-analysis/b/k.pdf"],
    });
    expect(calls.some((c) => c.url.startsWith("/api/exam-analysis?"))).toBe(
      false,
    );
    // 원장님 2026-12-08 «업로드하면 바로 분석시작되게» — 영어 분석 API 로 한 번
    await waitFor(() =>
      expect(
        calls.filter(
          (c) => c.method === "POST" && c.url === `${API}/p9/analyze`,
        ),
      ).toHaveLength(1),
    );
    expect(calls.some((c) => c.url === "/api/exam-analysis/p9/analyze")).toBe(
      false,
    );
  });

  it("중3 은 «2027 적용 — 단원 미공고» · 알림 없음 / 중1 은 세부 과목 칸 없이 바로 교과서", async () => {
    routes = papersRoute;
    render(<EnglishExamAnalysisView />);
    fireEvent.click(
      await screen.findByRole("button", { name: "시험지 올리기" }),
    );
    const grade = screen.getByRole("combobox", { name: /학년/ });
    fireEvent.change(grade, { target: { value: "중3" } });
    expect(
      within(screen.getByRole("combobox", { name: "교과서" })).getByRole(
        "option",
      ).textContent,
    ).toBe("중3은 2027 적용 — 단원 미공고");
    expect(
      screen.queryByText(/교과서를 고르면 해당 책의/),
    ).not.toBeInTheDocument();
    fireEvent.change(grade, { target: { value: "중1" } });
    expect(
      screen.queryByRole("combobox", { name: "세부 과목" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "교과서" })).toBeEnabled();
  });

  it("파일명 자동 채움은 영어 약어를 읽는다(공영1 → 고1 · 공통영어1)", async () => {
    routes = papersRoute;
    render(<EnglishExamAnalysisView />);
    fireEvent.click(
      await screen.findByRole("button", { name: "시험지 올리기" }),
    );
    pick([
      file("[가람고][1학년][공영1][26-1-중간].pdf", "application/pdf", 1000),
    ]);
    expect(screen.getByRole("combobox", { name: /학년/ })).toHaveValue("고1");
    expect(screen.getByRole("combobox", { name: "세부 과목" })).toHaveValue(
      "공통영어1",
    );
    expect(screen.getByPlaceholderText("예: 2025 1학기 중간고사")).toHaveValue(
      "가람고 1학년 공영1 2026년 1학기 중간고사",
    );
  });
});

describe("학교 경향(계획 문서 §4 5단계) — 수학과 같은 자리 · 같은 꼴 · 영어 주소", () => {
  const TRENDS = "/api/exam-analysis/english/trends";
  const dashboard = {
    ...buildTrendDashboard(
      [
        [
          { difficulty: "4", question_type: "grammar", points: 4 },
          { difficulty: "4", question_type: "grammar", points: 4 },
          { difficulty: "2", question_type: "reading", points: 3 },
        ],
      ],
      "ENGLISH",
    ),
    duplicatesSkipped: 0,
  };

  it("🔴 탭을 누르면 영어 경향 주소만 읽는다 — 수학 주소를 부르지 않는다 · 유형은 영어 라벨 · 난이도는 수학과 같은 신호등", async () => {
    routes = (c) =>
      papersRoute(c) ??
      (c.url.startsWith(`${TRENDS}/branches`)
        ? ok({
            data: {
              canPick: false,
              current: {
                id: "b0000000-0000-4000-8000-00000000000b",
                name: "가지점",
              },
              options: [],
            },
          })
        : c.url.startsWith(`${TRENDS}/insights`)
          ? ok({ data: { kind: "none" } })
          : c.url.startsWith(`${TRENDS}?`)
            ? ok({ data: dashboard })
            : undefined);
    render(<EnglishExamAnalysisView />);
    await screen.findByRole("table", { name: "시험지 목록" });
    fireEvent.click(screen.getByRole("tab", { name: "학교 경향" }));
    expect(
      await screen.findByRole("heading", { name: "문항 유형 분포" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "학교 경향" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const typeCard = screen
      .getByRole("heading", { name: "문항 유형 분포" })
      .closest("section")!;
    expect(within(typeCard).getByText("어법")).toBeInTheDocument();
    expect(within(typeCard).getByText("독해")).toBeInTheDocument();
    const trendCalls = calls.filter((c) => c.url.includes("/trends"));
    expect(trendCalls.length).toBeGreaterThan(0);
    expect(trendCalls.every((c) => c.url.startsWith(TRENDS))).toBe(true);
    // 난이도 «심화»(4) 막대는 수학과 같은 신호등 4단계(주황)
    const diffCard = screen
      .getByRole("heading", { name: "난이도 분포" })
      .closest("section")!;
    expect(diffCard.innerHTML).toContain("rgb(249, 115, 22)");
  });
});

describe("기출분석 → 문제 추출 다리(계획 문서 §4 6단계) — 두 메뉴가 다 켜질 때만 작업실이 넘긴다", () => {
  it("시험지 머리의 [문제 추출로 열기] — 그 시험지 id 를 넘긴다", async () => {
    const onOpenInStudio = vi.fn();
    routes = (c) =>
      papersRoute(c) ??
      (c.url === `${API}/p1` ? ok({ data: detail() }) : undefined);
    render(<EnglishExamAnalysisView onOpenInStudio={onOpenInStudio} />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "가람고 2026 1학기 중간 영어 열기",
      }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "문제 추출로 열기" }),
    );
    expect(onOpenInStudio).toHaveBeenCalledWith("p1");
  });

  it("넘겨받지 않으면(한 메뉴만 켜짐) · 원본이 없으면 서지 않는다", async () => {
    await openPaper(detail());
    expect(
      screen.queryByRole("button", { name: "문제 추출로 열기" }),
    ).not.toBeInTheDocument();
  });
});
