/**
 * 영어 기출분석 계획 §6.4 · §6.5(2026-12-08) — 기본 분석에 더한 영어 절(형식 줄 · 고르는 꼴 · 선지 언어 · 출처별 · 세부 유형별 ·
 * 어려운 문항 · 서술형 조건) · 문항 근거 분석표와 편집 · 문항 피드백 · 핵심 단어 칩 · 영어 능력 다섯.
 * fetch 대역만 쓴다(운영 · 유료 API 에 닿지 않는다). 시험지 이름은 지어낸 것이다.
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EnglishExamAnalysisView from "@/components/english/exam-analysis/EnglishExamAnalysisView";
import { PaperHead } from "@/components/exam-analysis/BasicAnalysis";
import { toAQ } from "@/components/exam-analysis/analysisView";
import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();

const API = "/api/exam-analysis/english";

const ev = (over: Record<string, unknown> = {}) => ({
  version: 1,
  source: {
    kind: "unknown",
    title: null,
    location: null,
    evidence: null,
    verification: "unverified",
  },
  transformation: "unknown",
  transformation_evidence: null,
  passage_id: null,
  subtype: null,
  choice_form: null,
  option_language: null,
  skills: [],
  thinking: null,
  distractors: null,
  writing_conditions: [],
  accepted_answers: null,
  scoring_criteria: null,
  scoring_source: null,
  achievement_standards: [],
  standards_source: null,
  next_practice: null,
  subquestions: [],
  observation: null,
  ...over,
});

const q = (
  n: number | string,
  extra: Partial<AnalyzedQuestion> = {},
): AnalyzedQuestion => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  difficulty_reason: null,
  question_type: "reading",
  ability_domain: "detail",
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

const questions = (): AnalyzedQuestion[] => [
  q(1, {
    ability_domain: "main_idea",
    key_vocab: [{ word: "however", meaning: "그러나" }],
    key_structures: [{ pattern: "too ~ to", meaning: "너무 ~해서" }],
    english_analysis: ev({
      subtype: "main_idea",
      choice_form: "single",
      option_language: "english",
      source: {
        kind: "textbook",
        title: null,
        location: null,
        evidence: "출제 레슨 소재와 맞음",
        verification: "estimated",
      },
    }) as never,
  }),
  q(2, {
    difficulty: "5",
    difficulty_reason: "숨은 뜻",
    question_type: "grammar",
    ability_domain: "form",
    english_analysis: ev({
      subtype: "grammar_error",
      choice_form: "choose_all",
      option_language: "korean",
      source: {
        kind: "mock",
        title: "2025 6월 학력평가",
        location: "31번",
        evidence: "문항 아래 출처",
        verification: "printed",
      },
    }) as never,
  }),
  q(3, {
    question_format: "essay",
    difficulty: "4",
    difficulty_reason: "조건 영작",
    question_type: "writing",
    ability_domain: "production",
    english_analysis: ev({
      subtype: "conditional_writing",
      writing_conditions: ["7단어", "관계대명사 사용"],
    }) as never,
  }),
];

const detail = (): ExamPaperDetail => ({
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
    questions: questions(),
    summary: { difficulty_distribution: {}, type_distribution: {} },
    modelVersion: "claude-sonnet-5-5 / prompt en-v1.6.0",
    totalQuestions: 3,
    totalPoints: 15,
    analyzedAt: "2026-05-02T03:00:00.000Z",
    analyzedBy: { id: "t1", name: "강사 가" },
  },
  commentary: { state: "none", overallComment: null },
});

type Call = { url: string; method: string; body: unknown };
let calls: Call[] = [];
let routes: (call: Call) => Response | undefined;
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
        body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
      };
      calls.push(call);
      const res = routes(call);
      if (!res)
        throw new Error(`fetch 대역에 없는 요청: ${call.method} ${call.url}`);
      return res;
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

async function openPaper(extra?: (c: Call) => Response | undefined) {
  const d = detail();
  routes = (c) =>
    extra?.(c) ??
    (c.method === "GET" && c.url.startsWith(`${API}?`)
      ? ok({
          data: [
            {
              id: d.id,
              title: d.title,
              grade: d.grade,
              category: d.category,
              schoolName: d.schoolName,
              status: d.status,
              analysisStep: 4,
              createdAt: d.createdAt,
              teacher: d.teacher,
              totalQuestions: 3,
              totalPoints: 15,
              commentary: "none",
            },
          ],
          meta: {
            page: 1,
            limit: 20,
            total: 1,
            totalPages: 1,
            owners: [],
            canUpload: true,
          },
        })
      : c.method === "GET" && c.url === `${API}/${d.id}`
        ? ok({ data: d })
        : undefined);
  render(<EnglishExamAnalysisView />);
  fireEvent.click(
    await screen.findByRole("button", { name: `${d.title} 열기` }),
  );
  await screen.findByRole("heading", { name: d.title });
}

const table = () =>
  screen.getByRole("columnheader", { name: "유형" }).closest("table")!;

describe("기본 분석 — 영어 절(계획 §6.4 · §6.5)", () => {
  it("머리 줄 «객관식 N문항 · N점 / 서술형 N문항 · N점» · 고르는 꼴 · 선지 언어 줄", async () => {
    await openPaper();
    expect(
      screen.getByText("객관식 2문항 · 10점 / 서술형 1문항 · 5점"),
    ).toBeInTheDocument();
    expect(screen.getByText("복수 정답형 1문항 · 5점")).toBeInTheDocument();
    expect(
      screen.getByText("영어 선지 1문항 · 한글 선지 1문항"),
    ).toBeInTheDocument();
  });

  it("출처별 — 확인된 출처만(AI 추정은 미확인) / 세부 유형별 — 배점 / 어려운 문항 — 번호 · 세부 유형 · 까닭", async () => {
    await openPaper();
    const src = screen.getByRole("region", { name: "출처별 출제 현황" });
    expect(within(src).getByText("학력평가·모의고사")).toBeInTheDocument();
    expect(within(src).getByText(/시험지 명시 1 · 2번/)).toBeInTheDocument();
    // 🔴 1번(AI 추정 교과서)은 «미확인»에 든다 — «교과서» 막대 · «AI 추정» 글자가 없다
    expect(within(src).queryByText("교과서")).not.toBeInTheDocument();
    expect(within(src).getByText(/1, 3번/)).toBeInTheDocument();
    expect(src.textContent).not.toMatch(/AI 추정/);
    const sub = screen.getByRole("region", { name: "세부 유형별 출제 현황" });
    expect(within(sub).getByText("문장 속 어법 오류")).toBeInTheDocument();
    expect(within(sub).getAllByText("5점")).toHaveLength(3);
    const hard = within(
      screen.getByRole("region", { name: "어려운 문항" }),
    ).getByRole("table");
    expect(
      within(hard)
        .getAllByRole("row")
        .slice(1)
        .map((r) => r.textContent),
    ).toEqual([
      "2번5단계문장 속 어법 오류숨은 뜻",
      "3번4단계조건 영작조건 영작",
    ]);
  });

  it("🔴 확인된 출처(시험지 명시 · 교사 확인)가 한 문항도 없으면 «출처별 출제 현황» 절을 그리지 않는다", async () => {
    await openPaper((c) => {
      if (c.method !== "GET" || c.url !== `${API}/p1`) return undefined;
      const d = detail();
      d.analysis!.questions = d.analysis!.questions.map((x) =>
        x.question_number === 2
          ? {
              ...x,
              english_analysis: ev({ subtype: "grammar_error" }) as never,
            }
          : x,
      );
      return ok({ data: d });
    });
    expect(
      screen.queryByRole("region", { name: "출처별 출제 현황" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "세부 유형별 출제 현황" }),
    ).toBeInTheDocument();
  });

  it("서술형 절에 세부 유형 · 조건 · 배점 목록", async () => {
    await openPaper();
    const essay = screen.getByRole("region", {
      name: "서술형 문항 집중 분석",
    });
    const list = within(essay).getByRole("table", { name: "서술형 조건" });
    expect(within(list).getAllByRole("row")[1]!.textContent).toBe(
      "3조건 영작7단어 · 관계대명사 사용5점",
    );
  });

  it("능력 고르기는 영어 다섯 · 고치면 새 키로 보낸다", async () => {
    await openPaper((c) =>
      c.method === "PATCH" ? ok({ data: { ok: true } }) : undefined,
    );
    fireEvent.click(
      within(table()).getByRole("button", { name: "중심 내용 파악" }),
    );
    const items = [
      ...table().querySelectorAll<HTMLElement>("[data-menu] button"),
    ].map((b) => b.textContent);
    expect(items).toEqual([
      "세부 정보 파악",
      "중심 내용 파악",
      "맥락·함축 추론",
      "언어 형식·어휘",
      "표현·쓰기",
    ]);
    fireEvent.click(
      within(table()).getByRole("button", { name: "맥락·함축 추론" }),
    );
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
        ability_domain: "inference",
        analysisId: "a1",
      }),
    );
  });

  it("문항별 «피드백»은 공용 주소로 · 이 시험지 · 분석", async () => {
    await openPaper((c) =>
      c.method === "POST" && c.url === "/api/exam-analysis/feedback"
        ? ok({ data: { id: "f1" } }, 201)
        : undefined,
    );
    fireEvent.click(screen.getByRole("button", { name: "1번 피드백" }));
    fireEvent.click(screen.getByRole("button", { name: "단원오류" }));
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    await waitFor(() =>
      expect(
        calls.find((c) => c.url === "/api/exam-analysis/feedback")?.body,
      ).toMatchObject({
        examPaperId: "p1",
        analysisId: "a1",
        feedbackType: "wrong_topic",
      }),
    );
  });

  it("🔴 수학 머리에는 형식 줄이 없다(수학 화면은 바뀌지 않는다)", () => {
    render(<PaperHead title="수학" grade="중1" qs={questions().map(toAQ)} />);
    expect(screen.queryByText(/객관식 2문항/)).not.toBeInTheDocument();
  });
});

describe("문항별 분석에 합친 근거(원장님 2026-12-08 «문항별 분석과 병합»)", () => {
  const qTable = () =>
    within(
      screen
        .getByRole("region", { name: "문항별 분석" })
        .querySelector("table")!,
    );
  const rowOf = (no: string) =>
    screen
      .getByRole("cell", { name: new RegExp(`^${no}번 · `) })
      .closest("tr")!;

  it("따로 서던 «출처·세부 유형·채점 조건» 표 · «분석 근거·조건 보기»가 없다 · 칸은 문항·배점 · 세부 유형 · 출처", async () => {
    await openPaper();
    expect(
      screen.queryByRole("region", { name: "출처·세부 유형·채점 조건" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("table", { name: "영어 문항 근거 분석" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("분석 근거·조건 보기")).not.toBeInTheDocument();
    expect(
      qTable()
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual([
      "문항·배점",
      "난이도",
      "유형",
      "능력",
      "단원",
      "세부 유형",
      "출처",
      "신뢰도",
      "피드백",
    ]);
    // 묶음 줄은 칸 수만큼 걸친다
    for (const cell of screen
      .getByRole("region", { name: "문항별 분석" })
      .querySelectorAll("tr[data-f] td"))
      expect(cell).toHaveAttribute("colspan", "9");
  });

  it("번호와 배점은 한 줄 «1번 · 5점» · 세부 유형 아래 요구 사고 · 출처는 확인된 것만(AI 추정은 «—»)", async () => {
    await openPaper();
    const no1 = screen.getByRole("cell", { name: /^1번 · / });
    expect(no1.textContent).toContain("1번 · 5점");
    expect(no1.querySelector("br")).toBeNull();
    const r1 = within(rowOf("1"));
    expect(r1.getByText("주제·제목·요지")).toBeInTheDocument();
    expect(rowOf("1").textContent).not.toMatch(/AI 추정|교과서/);
    expect(r1.getByText("—")).toBeInTheDocument();
    expect(
      within(rowOf("2")).getByText(
        "학력평가·모의고사 · 2025 6월 학력평가 · 31번 · 시험지 명시",
      ),
    ).toBeInTheDocument();
  });

  it("행 아래 한 줄 — 서술형 조건 · 인쇄된 채점 기준만 · 다음 연습 · 핵심 단어 칩 · [확인·수정]", async () => {
    await openPaper((c) => {
      if (c.method !== "GET" || c.url !== `${API}/p1`) return undefined;
      const d = detail();
      d.analysis!.questions = d.analysis!.questions.map((x) =>
        x.question_number === 3
          ? {
              ...x,
              english_analysis: ev({
                subtype: "conditional_writing",
                writing_conditions: ["7단어", "관계대명사 사용"],
                scoring_criteria: "어순 2점",
                scoring_source: "시험지 하단",
                next_practice: "조건 번호 매기기",
              }) as never,
            }
          : x.question_number === 2
            ? {
                ...x,
                english_analysis: ev({
                  subtype: "grammar_error",
                  scoring_criteria: "AI 가 지어낸 기준",
                }) as never,
              }
            : x,
      );
      return ok({ data: d });
    });
    const line3 = screen.getByRole("group", { name: "3번 근거" });
    expect(line3.textContent).toContain("서술형 조건7단어 · 관계대명사 사용");
    expect(line3.textContent).toContain("채점 기준어순 2점");
    expect(line3.textContent).toContain("다음 연습조건 번호 매기기");
    expect(
      within(line3).getByRole("button", { name: "3번 확인·수정" }),
    ).toBeInTheDocument();
    // 인쇄 출처 없는 채점 기준은 싣지 않는다
    expect(
      screen.getByRole("group", { name: "2번 근거" }).textContent,
    ).not.toMatch(/AI 가 지어낸 기준/);
    const line1 = screen.getByRole("group", { name: "1번 근거" });
    expect(
      within(line1).getByLabelText("1번 핵심 단어 · 구문").textContent,
    ).toBe("however그러나too ~ to너무 ~해서");
  });

  it("«분석표 복사»는 «문항별 분석» 머리에 있다 — 추정 출처는 «미확인»으로 복사한다", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    await openPaper();
    const card = within(screen.getByRole("region", { name: "문항별 분석" }));
    fireEvent.click(card.getByRole("button", { name: "분석표 복사" }));
    expect(
      await card.findByText("문항 분석표를 복사했습니다"),
    ).toBeInTheDocument();
    const text = writeText.mock.calls[0]![0];
    const [head, row1] = text.split("\n");
    expect(head).toContain("난이도");
    expect(head).not.toContain("난도");
    expect(row1!.split("\t")[2]).toBe("미확인");
    // 1번의 추정 갈래(교과서)가 어디에도 실리지 않는다
    expect(row1).not.toMatch(/교과서/);
  });

  it("[확인·수정]은 그 행에서 편집기를 연다 — 출처를 고치면 «교사 확인»으로 영어 API 에 보내고 출처 칸에 선다", async () => {
    await openPaper((c) =>
      c.method === "PATCH" && c.url === `${API}/p1/questions/1`
        ? ok({
            data: {
              question: {
                ...questions()[0],
                english_analysis: ev({
                  subtype: "main_idea",
                  source: {
                    kind: "workbook",
                    title: "부교재 3과",
                    location: null,
                    evidence: "출제 레슨 소재와 맞음",
                    verification: "teacher_verified",
                  },
                }),
              },
              summary: null,
            },
          })
        : undefined,
    );
    fireEvent.click(screen.getByRole("button", { name: "1번 확인·수정" }));
    const formEl = screen.getByRole("form", { name: "1번 문항 근거 수정" });
    // 편집기는 1번 행 바로 아래 줄 안에 선다
    expect(rowOf("1").nextElementSibling!.contains(formEl)).toBe(true);
    const form = within(formEl);
    fireEvent.change(form.getByRole("combobox", { name: "주 출처" }), {
      target: { value: "workbook" },
    });
    expect(
      (
        form.getByRole("combobox", {
          name: "출처 확인 상태",
        }) as HTMLSelectElement
      ).value,
    ).toBe("teacher_verified");
    fireEvent.change(form.getByRole("textbox", { name: "교재·자료명" }), {
      target: { value: "부교재 3과" },
    });
    fireEvent.click(form.getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toMatchObject({
        analysisId: "a1",
        english_analysis: {
          source: {
            kind: "workbook",
            title: "부교재 3과",
            verification: "teacher_verified",
          },
        },
      }),
    );
    expect(
      await within(rowOf("1")).findByText("부교재 · 부교재 3과 · 교사 확인"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("form", { name: "1번 문항 근거 수정" }),
    ).not.toBeInTheDocument();
  });

  it("서버가 거절하면 그 문장을 편집기 안에 보이고 닫지 않는다", async () => {
    await openPaper((c) =>
      c.method === "PATCH"
        ? ok(
            {
              error: {
                code: "BAD_REQUEST",
                message: "소문항 배점 합계가 문항 배점과 일치해야 합니다",
              },
            },
            400,
          )
        : undefined,
    );
    fireEvent.click(screen.getByRole("button", { name: "2번 확인·수정" }));
    const form = within(
      screen.getByRole("form", { name: "2번 문항 근거 수정" }),
    );
    fireEvent.click(form.getByRole("button", { name: "저장" }));
    expect(
      await form.findByText("소문항 배점 합계가 문항 배점과 일치해야 합니다"),
    ).toBeInTheDocument();
  });

  it("확인된 출처가 한 문항도 없으면 «출처» 칸을 뺀다", async () => {
    await openPaper((c) => {
      if (c.method !== "GET" || c.url !== `${API}/p1`) return undefined;
      const d = detail();
      d.analysis!.questions = d.analysis!.questions.map((x) =>
        x.question_number === 2
          ? {
              ...x,
              english_analysis: ev({ subtype: "grammar_error" }) as never,
            }
          : x,
      );
      return ok({ data: d });
    });
    expect(
      qTable()
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).not.toContain("출처");
  });
});

describe("AI 코멘트 — 핵심 단어 · 구문 칩", () => {
  it("문항에 있을 때만 칩을 그린다", async () => {
    await openPaper();
    fireEvent.click(screen.getByRole("tab", { name: /AI 코멘트/ }));
    expect(screen.getByLabelText("1번 핵심 단어 · 구문").textContent).toBe(
      "however그러나too ~ to너무 ~해서",
    );
    expect(
      screen.queryByLabelText("3번 핵심 단어 · 구문"),
    ).not.toBeInTheDocument();
  });
});
