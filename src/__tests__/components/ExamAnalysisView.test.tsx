/**
 * 기출분석 화면 — 목록 · 거르기 · 올리기 자리 · 시험지 한 장(기본 분석 · AI 코멘트 · 교정 · 학교 공지 지표 · 분석 실행 ·
 * 재분석 권유) · 올리기. fetch 대역만 쓴다(운영 · 유료 API 에 닿지 않는다).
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
import type {
  ExamPaperDetail,
  ExamPaperListResponse,
} from "@/contracts/examAnalysis.contract";
import ExamAnalysisView from "@/components/exam-analysis/ExamAnalysisView";
import { resetCommentaryRuns } from "@/components/exam-analysis/commentary/commentaryRuns";
import { DEFAULT_TEMPLATE } from "@/lib/exam-analysis/blocks/default-template";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { buildTrendDashboard } from "@/lib/exam-analysis/trendDashboard";
import { topicGroupsOf } from "@/components/exam-analysis/analysisView";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";
import { radarLabelLines } from "@/components/exam-analysis/BasicAnalysis";

// 확인 창(ConfirmDialog) · 고르기 창(PickerDialog)은 showModal 로 연다 — jsdom 에는 없다
installDialogPolyfill();

// 블로그용 총평지 캡처 — 누를 때만 싣는 모듈(동적 import)도 대역으로 잡힌다
const domToPng = vi.hoisted(() =>
  vi.fn(async () => "data:image/png;base64,AAAA"),
);
vi.mock("modern-screenshot", () => ({ domToPng }));

const q = (
  n: number | string,
  extra: Partial<AnalyzedQuestion> = {},
): AnalyzedQuestion => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  difficulty_reason: null,
  question_type: "number",
  ability_domain: "calculation",
  points: 5,
  topic: "중1 수학 > 소인수분해 > 소인수분해",
  ai_comment: `${n}번 코멘트`,
  confidence: 0.9,
  confidence_reason: null,
  is_correct: null,
  student_answer: null,
  earned_points: null,
  error_type: null,
  ...extra,
});

const list = (
  over: Partial<ExamPaperListResponse["meta"]> = {},
): ExamPaperListResponse => ({
  data: [
    {
      id: "p1",
      title: "가람중 2026 1학기 중간",
      grade: "중1",
      category: null,
      schoolName: "가람중",
      status: "COMPLETED",
      analysisStep: 4,
      createdAt: "2026-05-02T03:00:00.000Z",
      teacher: { id: "t1", name: "강사 가" },
      totalQuestions: 2,
      totalPoints: 10,
      commentary: "ready",
    },
    {
      id: "p2",
      title: "누리중 2025 2학기 기말",
      grade: "중2",
      category: null,
      schoolName: null,
      status: "FAILED",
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
    ...over,
  },
});

/** 저장된 V3 총평(지어낸 글 — 실제 시험지 내용이 아니다) */
const v3Result = {
  overall_comment: "이번 시험은 계산 비중이 컸다.",
  strength_areas: [],
  improvement_areas: [],
  notable_questions: [],
  blog_kicker: "시험 분석",
  blog_headline: "계산이 점수를 갈랐다",
  blog_dek: "부연 한 줄.",
  blog_qa: [{ question: "어려웠나요?", answer: ["보통이었습니다."] }],
};

const detail = (over: Partial<ExamPaperDetail> = {}): ExamPaperDetail => ({
  id: "p1",
  title: "가람중 2026 1학기 중간",
  grade: "중1",
  category: null,
  schoolName: "가람중",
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
      q(2, { question_format: "essay", difficulty: "4", ai_comment: null }),
    ],
    summary: { difficulty_distribution: {}, type_distribution: {} },
    modelVersion: "claude-sonnet-5-5 / prompt v1.6.0+nr1",
    totalQuestions: 2,
    totalPoints: 10,
    analyzedAt: "2026-05-02T03:00:00.000Z",
    analyzedBy: { id: "t1", name: "강사 가" },
  },
  commentary: {
    state: "ready",
    overallComment: v3Result.overall_comment,
    result: v3Result,
  },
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
  resetCommentaryRuns();
  window.localStorage.clear();
});

const papersRoute =
  (meta?: Partial<ExamPaperListResponse["meta"]>) => (c: Call) =>
    c.method === "GET" && c.url.startsWith("/api/exam-analysis?")
      ? ok(list(meta))
      : undefined;

describe("목록", () => {
  it("표 — 제목 · 학년 줄 · 분석 · 총평 · 만든 사람 · 올린 날, 그리고 [시험지 올리기]", async () => {
    routes = papersRoute();
    render(<ExamAnalysisView />);
    const table = await screen.findByRole("table", { name: "시험지 목록" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    const cells0 = within(rows[0]!)
      .getAllByRole("cell")
      .map((c) => c.textContent);
    expect(cells0).toContain("중1");
    expect(cells0).toContain("2");
    expect(rows[0]!.textContent).not.toMatch(/수학|만점/);
    expect(within(rows[0]!).getByText("완료")).toBeInTheDocument();
    expect(within(rows[0]!).getByText("있음")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("실패")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("원장 나")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "시험지 올리기" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "시험지" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("거르기 칸이 요청에 실린다 — 학년 · 분석 · 총평 · 만든 사람", async () => {
    routes = papersRoute();
    render(<ExamAnalysisView />);
    await screen.findByRole("table", { name: "시험지 목록" });
    fireEvent.change(screen.getByRole("combobox", { name: "학년" }), {
      target: { value: "중2" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "분석" }), {
      target: { value: "FAILED" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "총평" }), {
      target: { value: "none" },
    });
    // 만든 사람 — 범위가 넓으면 길어진다: 칸에는 고른 것 한 줄, 목록은 고르기 창(D-159)
    expect(
      screen.queryByRole("combobox", { name: "만든 사람" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "만든 사람 고르기: 전체" }),
    );
    const owners = screen.getByRole("dialog", { name: "만든 사람 고르기" });
    expect(
      within(owners)
        .getAllByRole("button", { pressed: false })
        .map((b) => b.textContent),
    ).toEqual(["강사 가", "원장 나"]);
    fireEvent.click(within(owners).getByRole("button", { name: "원장 나" }));
    expect(
      screen.queryByRole("dialog", { name: "만든 사람 고르기" }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "만든 사람 고르기: 원장 나" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      const url = new URL(calls.at(-1)!.url, "http://x");
      expect(Object.fromEntries(url.searchParams)).toEqual({
        page: "1",
        grade: "중2",
        status: "FAILED",
        commentary: "none",
        teacherId: "t2",
      });
    });
  });

  it("🔴 지점이 없는 계정 — [시험지 올리기] 자리에 까닭 한 줄, 누를 단추는 없다", async () => {
    routes = papersRoute({ canUpload: false });
    render(<ExamAnalysisView />);
    expect(
      await screen.findByText("시험지를 올리려면 소속 지점이 필요합니다."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "시험지 올리기" }),
    ).not.toBeInTheDocument();
  });

  it("학교 경향 탭 — 지점 · 집계 · 저장된 인사이트를 읽기만 한다(AI 를 부르는 요청 없음)", async () => {
    const insight = {
      kind: "scope",
      insight: {
        overallTrend: "저장된 요약 문장",
        keyPatterns: ["패턴"],
        difficultyAnalysis: "난이도",
        topicFocus: "단원",
        preparationTips: ["팁"],
      },
      sampleSize: 1,
      duplicatesSkipped: 0,
      generatedAt: "2026-12-07T05:20:00.000Z",
    };
    const dashboard = buildTrendDashboard([
      [
        {
          difficulty: "3",
          question_type: "number",
          points: 5,
          topic: "중1 수학 > 소인수분해 > 소인수분해",
        },
      ],
    ]);
    routes = (c) =>
      papersRoute()(c) ??
      (c.method !== "GET"
        ? undefined
        : c.url.startsWith("/api/exam-analysis/trends/branches")
          ? ok({
              data: {
                canPick: false,
                current: {
                  id: "a0000000-0000-4000-8000-00000000000a",
                  name: "가지점",
                },
                options: [],
              },
            })
          : c.url.startsWith("/api/exam-analysis/trends/insights")
            ? ok({ data: insight })
            : c.url.startsWith("/api/exam-analysis/trends?mode=dashboard")
              ? ok({ data: { ...dashboard, duplicatesSkipped: 0 } })
              : undefined);
    render(<ExamAnalysisView />);
    await screen.findByRole("table", { name: "시험지 목록" });
    fireEvent.click(screen.getByRole("tab", { name: "학교 경향" }));
    expect(await screen.findByText("저장된 요약 문장")).toBeInTheDocument();
    expect(
      screen.queryByText("학교 경향은 아직 열지 않았습니다."),
    ).not.toBeInTheDocument();
    // 원장 · 강사 화면에는 지점 고르기가 없다
    expect(
      screen.queryByRole("button", { name: /지점 고르기/ }),
    ).not.toBeInTheDocument();
    expect(
      calls.filter((c) => c.url.includes("/trends")).map((c) => c.method),
    ).not.toContain("POST");
  });
});

const templateRoute = (c: Call) =>
  c.method === "GET" && c.url === "/api/exam-analysis/p1/template"
    ? ok({ data: { config: DEFAULT_TEMPLATE, source: "default" } })
    : undefined;
const commentaryDone = () =>
  ok({
    data: [{ agentType: "commentary", status: "completed", result: v3Result }],
  });

async function openPaper(
  d: ExamPaperDetail,
  extra?: (c: Call) => Response | undefined,
) {
  routes = (c) =>
    extra?.(c) ??
    papersRoute()(c) ??
    (c.method === "GET" && c.url === `/api/exam-analysis/${d.id}`
      ? ok({ data: d })
      : undefined);
  render(<ExamAnalysisView />);
  fireEvent.click(
    await screen.findByRole("button", { name: `${d.title} 열기` }),
  );
  await screen.findByRole("heading", { name: d.title });
}

describe("시험지 한 장", () => {
  it("탭은 기본 분석 · AI 코멘트 · 학습 대책 셋 · 총평은 접힌 띠(블로그용 총평지 · 재분석 · 펼치기)", async () => {
    await openPaper(detail(), templateRoute);
    const tabs = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(tabs).toEqual(["기본 분석", "AI 코멘트1", "학습 대책"]);
    const bar = screen.getByRole("region", { name: "AI 시험 총평" });
    expect(
      within(bar)
        .getAllByRole("button")
        .map((b) => b.textContent || b.getAttribute("aria-label")),
    ).toEqual(["블로그 총평 만들기", "확장 설치", "재분석", "펼치기"]); // 학교가 없으면 주변 · 연도 칸이 없다
    expect(
      within(bar).queryByText("계산이 점수를 갈랐다"),
    ).not.toBeInTheDocument();
    fireEvent.click(within(bar).getByRole("button", { name: "펼치기" }));
    expect(within(bar).getByText("계산이 점수를 갈랐다")).toBeInTheDocument();
    expect(bar.querySelector(".v3")).not.toBeNull();
    expect(
      within(bar).getByRole("button", { name: "템플릿" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "분석 실행" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("prompt v1.6.0")).toBeInTheDocument();
  });

  it("오각형 꼭짓점 이름 — 긴 이름은 두 줄(안으로 파고들지 않게 · 원장님 2026-12-08)", () => {
    expect(radarLabelLines("중심 내용 파악")).toEqual(["중심 내용", "파악"]);
    expect(radarLabelLines("맥락·함축 추론")).toEqual(["맥락·함축", "추론"]);
    expect(radarLabelLines("이해력")).toEqual(["이해력"]);
    expect(radarLabelLines("서술·영작")).toEqual(["서술·영작"]);
  });

  it("🔴 신뢰도 막대 — «?» 창 안에 구간 셋(까닭 · 신뢰 정도 · 이 시험지의 문항 수)과 이 시험지 자리 화살표(원장님 2026-12-08)", async () => {
    await openPaper(detail());
    // 화면에는 막대가 없다 — «?» 를 눌러야 창 안에 나온다
    expect(
      screen.queryByRole("img", { name: /AI 분석 신뢰도 구간/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "AI 분석 신뢰도 도움말" }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "AI 분석 신뢰도 도움말",
    });
    expect(within(dialog).getByText("AI 분석 신뢰도 구간")).toBeInTheDocument();
    expect(within(dialog).queryByText("신뢰도란?")).not.toBeInTheDocument();
    const bar = screen.getByRole("img", { name: /AI 분석 신뢰도 구간/ });
    expect(bar).toHaveAccessibleName(
      "AI 분석 신뢰도 구간 — 이 시험지 90%, 높음 구간",
    );
    const marker = bar.querySelector("[data-conf-marker]")!;
    expect(marker).toHaveAttribute("data-band", "high");
    const bands = screen.getByRole("list", { name: "신뢰도 구간별 뜻" });
    const items = within(bands).getAllByRole("listitem");
    expect(items.map((i) => i.getAttribute("data-band"))).toEqual([
      "low",
      "mid",
      "high",
    ]);
    expect(items[0]).toHaveTextContent("70% 미만");
    expect(items[0]).toHaveTextContent("신뢰 낮음");
    expect(items[1]).toHaveTextContent("70~89%");
    expect(items[1]).toHaveTextContent("신뢰 보통");
    expect(items[2]).toHaveTextContent("90% 이상");
    expect(items[2]).toHaveTextContent("신뢰 높음");
    // 이 시험지의 자리 구간만 표지 · 구간마다 이 시험지 문항 수
    expect(items[2]).toHaveAttribute("data-current");
    expect(items[0]).not.toHaveAttribute("data-current");
    expect(items[2]).toHaveTextContent("이 시험지 2문항");
    expect(items[0]).toHaveTextContent("이 시험지 0문항");
  });

  it("AI 코멘트 — 코멘트가 있는 문항 전부", async () => {
    await openPaper(
      detail({
        analysis: {
          ...detail().analysis!,
          questions: Array.from({ length: 7 }, (_, i) => q(i + 1)),
        },
      }),
    );
    fireEvent.click(screen.getByRole("tab", { name: /AI 코멘트/ }));
    expect(screen.getAllByText(/번 코멘트$/)).toHaveLength(7);
  });

  it("🔴 AI 코멘트 — mathlab 표 그대로: 번호 · 단원 · AI 코멘트 · 피드백 머리, 행마다 난이도 · 유형 · 능력 · 배점 칩 아래 코멘트", async () => {
    await openPaper(
      detail({
        analysis: {
          ...detail().analysis!,
          questions: [
            q(10),
            q(2, {
              question_format: "essay",
              difficulty: "4",
              ai_comment: null,
              question_type: "shape_measure",
              ability_domain: "reasoning",
            }),
            q(1, {
              difficulty: "3",
              ai_difficulty: "2",
              difficulty_reason: "계산 단계가 둘이다",
              points: 4.5,
            }),
          ],
        },
      }),
      (c) => (c.method === "PATCH" ? ok({ data: { ok: true } }) : undefined),
    );
    fireEvent.click(screen.getByRole("tab", { name: /AI 코멘트/ }));
    // 탭 머리 숫자는 그대로 — 코멘트가 있는 문항 수
    expect(screen.getByRole("tab", { name: /AI 코멘트/ })).toHaveTextContent(
      "AI 코멘트2",
    );
    const region = within(screen.getByRole("region", { name: "AI 코멘트" }));
    const table = region.getByRole("table");
    const rows = within(table).getAllByRole("row");
    expect(
      within(rows[0]!)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["번호", "단원", "AI 코멘트", "피드백"]);
    // 코멘트가 없는 문항도 행이 선다 · 번호 차례(원본 정렬)
    const body = rows.slice(1);
    expect(
      body.map((r) => within(r).getAllByRole("cell")[0]!.textContent),
    ).toEqual(["1", "2", "10"]);
    const r1 = within(body[0]!);
    // 단원은 마지막 마디
    expect(within(body[0]!).getAllByRole("cell")[1]).toHaveTextContent(
      /^소인수분해$/,
    );
    const diff = r1.getByRole("button", {
      name: "1번 난이도 3 — 눌러서 고치기",
    });
    expect(diff).toHaveStyle({ backgroundColor: "#f59e0b" });
    expect(r1.getByText("수와 연산")).toHaveStyle({ color: "#0a84f0" });
    expect(r1.getByText("계산력")).toHaveStyle({ color: "#0a84f0" });
    expect(r1.getByText("4.5점")).toBeInTheDocument();
    expect(r1.getByText("1번 코멘트")).toBeInTheDocument();
    expect(r1.getByRole("button", { name: "1번 피드백" })).toBeInTheDocument();
    const r2 = within(body[1]!);
    expect(r2.getByText("도형과 측정")).toHaveStyle({ color: "#8b5cf6" });
    expect(r2.getByText("추론력")).toHaveStyle({ color: "#f386ce" });
    // 보정 요약 줄 · 번호 옆 점
    expect(region.getByText(/선생님 난이도 보정 1문항/)).toBeInTheDocument();
    // «난이도 분석 (3)» — 누르면 난이도 근거가 선다
    const reason = region.getByRole("button", { name: "난이도 분석 (3)" });
    expect(reason).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText(/계산 단계가 둘이다/)).not.toBeInTheDocument();
    fireEvent.click(reason);
    expect(reason).toHaveAttribute("aria-pressed", "true");
    expect(r1.getByText("난이도 근거: 계산 단계가 둘이다")).toBeInTheDocument();
    // 난이도 칩은 기본 분석 표처럼 고친다(같은 PATCH)
    fireEvent.click(diff);
    fireEvent.click(r1.getByRole("button", { name: "5" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")).toEqual({
        url: "/api/exam-analysis/p1/questions/1",
        method: "PATCH",
        body: { difficulty: "5", analysisId: "a1" },
      }),
    );
  });

  it("AI 코멘트 — 피드백 단추는 기본 분석 표와 같은 곳으로 보낸다", async () => {
    await openPaper(detail(), (c) =>
      c.method === "POST" && c.url === "/api/exam-analysis/feedback"
        ? ok({ data: { id: "f1" } }, 201)
        : undefined,
    );
    fireEvent.click(screen.getByRole("tab", { name: /AI 코멘트/ }));
    const region = within(screen.getByRole("region", { name: "AI 코멘트" }));
    fireEvent.click(region.getByRole("button", { name: "1번 피드백" }));
    fireEvent.click(region.getByRole("button", { name: "단원오류" }));
    fireEvent.click(region.getByRole("button", { name: "제출" }));
    await waitFor(() =>
      expect(
        calls.find(
          (c) => c.method === "POST" && c.url === "/api/exam-analysis/feedback",
        ),
      ).toBeTruthy(),
    );
    expect(await region.findByText("완료")).toBeInTheDocument();
  });

  it("학습 대책 — mathlab 의 절 열하나(채점 없는 시험지는 맞춤 대책 없이 열) · 모두 접기/펼치기", async () => {
    await openPaper(detail());
    fireEvent.click(screen.getByRole("tab", { name: "학습 대책" }));
    const tab = within(screen.getByRole("region", { name: "학습 대책" }));
    const heads = tab
      .getAllByRole("button", { expanded: true })
      .map((b) => b.textContent ?? "");
    expect(heads).toHaveLength(10);
    expect(heads[0]).toContain("출제 영역별 상세 분석");
    expect(heads.some((h) => h.includes("서술형 대비 전략"))).toBe(true);
    expect(heads.some((h) => h.includes("맞춤형"))).toBe(false);
    fireEvent.click(tab.getByRole("button", { name: "모든 섹션 접기" }));
    expect(tab.queryAllByRole("button", { expanded: true })).toHaveLength(0);
    expect(tab.getAllByRole("button", { expanded: false })).toHaveLength(10);
    expect(
      tab.getByRole("button", { name: "모든 섹션 펼치기" }),
    ).toBeInTheDocument();
  });

  it("난이도 교정 — 화면을 먼저 바꾸고 그 분석 id 로 PATCH", async () => {
    await openPaper(detail(), (c) =>
      c.method === "PATCH" ? ok({ data: { ok: true } }) : undefined,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "1번 난이도 2 — 눌러서 고치기" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")).toEqual({
        url: "/api/exam-analysis/p1/questions/1",
        method: "PATCH",
        body: { difficulty: "4", analysisId: "a1" },
      }),
    );
    expect(
      screen.getByRole("button", { name: "1번 난이도 4 — 눌러서 고치기" }),
    ).toBeInTheDocument();
  });

  it("교정이 거절되면(그 사이 재분석) 서버 문장을 보이고 서버 값으로 되돌린다", async () => {
    let patched = false;
    await openPaper(detail(), (c) => {
      if (c.method === "PATCH") {
        patched = true;
        return ok(
          {
            error: {
              code: "CONFLICT",
              message: "그 사이 다시 분석되었습니다.",
            },
          },
          409,
        );
      }
      return undefined;
    });
    fireEvent.click(
      screen.getByRole("button", { name: "1번 난이도 2 — 눌러서 고치기" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    expect(
      await screen.findByText("그 사이 다시 분석되었습니다."),
    ).toBeInTheDocument();
    expect(patched).toBe(true);
    await screen.findByRole("button", { name: "1번 난이도 2 — 눌러서 고치기" });
  });

  it("학교 공지 지표 — 겹쳐 뜨는 창에서 아는 값만 저장(PATCH examStats) · 저장된 값과 입력자 줄", async () => {
    const saved = detail({
      examStats: {
        subjectAverage: 73.4,
        examinees: null,
        standardDeviation: null,
        achievement: null,
        source: "학교 공지",
        enteredBy: "강사 가",
        enteredAt: "2026-05-10T03:00:00.000Z",
      },
    });
    await openPaper(detail(), (c) =>
      c.method === "PATCH" && c.url === "/api/exam-analysis/p1"
        ? ok({ data: saved })
        : undefined,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /학교 공지 지표 입력/ }),
    );
    // 본문의 큰 상자가 아니라 겹쳐 뜨는 창(원장님 2026-12-13)
    const box = screen.getByRole("dialog", { name: "학교 공지 지표 입력" });
    expect(
      screen.queryByRole("region", { name: "학교 공지 지표 입력" }),
    ).not.toBeInTheDocument();
    const dlg = within(box);
    // 열리면 첫 칸(과목평균)에 초점
    expect(dlg.getByRole("textbox", { name: "과목평균" })).toHaveFocus();
    fireEvent.change(dlg.getByRole("textbox", { name: "과목평균" }), {
      target: { value: "73.4" },
    });
    fireEvent.change(dlg.getByRole("textbox", { name: "출처" }), {
      target: { value: "학교 공지" },
    });
    fireEvent.click(dlg.getByRole("button", { name: "저장" }));
    await screen.findByRole("region", { name: "학교 공지 지표" });
    expect(
      screen.queryByRole("dialog", { name: "학교 공지 지표 입력" }),
    ).not.toBeInTheDocument();
    expect(calls.find((c) => c.method === "PATCH")!.body).toEqual({
      examStats: {
        subjectAverage: 73.4,
        examinees: null,
        standardDeviation: null,
        achievement: null,
        source: "학교 공지",
        enteredBy: null,
        enteredAt: null,
      },
    });
    expect(
      screen.getByText(/학교 공지 · 강사 가 입력 · 2026\.05\.10/),
    ).toBeInTheDocument();
  });

  it("학교 공지 지표 창 — 저장 실패면 열린 채 오류 · Esc 로 닫으면 연 단추로 초점", async () => {
    await openPaper(detail(), (c) =>
      c.method === "PATCH" && c.url === "/api/exam-analysis/p1"
        ? ok({ error: { message: "저장하지 못했습니다." } }, 500)
        : undefined,
    );
    const opener = screen.getByRole("button", { name: /학교 공지 지표 입력/ });
    fireEvent.click(opener);
    const box = screen.getByRole("dialog", { name: "학교 공지 지표 입력" });
    fireEvent.change(within(box).getByRole("textbox", { name: "응시자 수" }), {
      target: { value: "188" },
    });
    fireEvent.click(within(box).getByRole("button", { name: "저장" }));
    expect(await within(box).findByRole("alert")).toHaveTextContent(
      "저장하지 못했습니다.",
    );
    expect(box).toBeInTheDocument();
    fireEvent(box, new Event("cancel", { cancelable: true }));
    expect(
      screen.queryByRole("dialog", { name: "학교 공지 지표 입력" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /학교 공지 지표 입력/ }),
    ).toHaveFocus();
  });

  it("저장된 학교 공지 지표의 [수정]도 같은 창 — 값이 채워져 열리고 [취소]로 닫는다", async () => {
    await openPaper(
      detail({
        examStats: {
          subjectAverage: 73.4,
          examinees: 188,
          standardDeviation: null,
          achievement: null,
          source: null,
          enteredBy: null,
          enteredAt: null,
        },
      }),
    );
    const region = screen.getByRole("region", { name: "학교 공지 지표" });
    const edit = within(region).getByRole("button", { name: "수정" });
    fireEvent.click(edit);
    const box = screen.getByRole("dialog", { name: "학교 공지 지표 입력" });
    expect(within(box).getByRole("textbox", { name: "과목평균" })).toHaveValue(
      "73.4",
    );
    expect(within(box).getByRole("textbox", { name: "응시자 수" })).toHaveValue(
      "188",
    );
    // 저장된 상자는 창 뒤 본문에 그대로
    expect(
      screen.getByRole("region", { name: "학교 공지 지표" }),
    ).toBeInTheDocument();
    fireEvent.click(within(box).getByRole("button", { name: "취소" }));
    expect(
      screen.queryByRole("dialog", { name: "학교 공지 지표 입력" }),
    ).not.toBeInTheDocument();
    expect(edit).toHaveFocus();
  });

  it("올린 뒤(분석 없음) — [분석 실행] 이 분석을 부르고 끝나면 다시 읽는다", async () => {
    const pending = detail({
      status: "PENDING",
      analysisStep: 0,
      analysis: null,
      commentary: { state: "none", overallComment: null },
    });
    let analyzed = false;
    await openPaper(pending, (c) => {
      if (c.method === "POST" && c.url === "/api/exam-analysis/p1/analyze") {
        analyzed = true;
        return ok({ data: { analysisId: "a1" } });
      }
      if (analyzed && c.method === "GET" && c.url === "/api/exam-analysis/p1")
        return ok({ data: detail() });
      return undefined;
    });
    expect(
      screen.queryByRole("tab", { name: "기본 분석" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "분석 실행" }));
    expect(
      await screen.findByRole("tab", { name: "기본 분석" }),
    ).toBeInTheDocument();
    expect(analyzed).toBe(true);
  });

  it("처음 분석이 실패한 시험지 — 저장된 실패 문장과 [분석 실행]", async () => {
    await openPaper(
      detail({
        status: "FAILED",
        analysisStep: 0,
        analysis: null,
        errorMessage: "분석 시간이 초과되었습니다.",
      }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "분석 시간이 초과되었습니다.",
    );
    expect(
      screen.getByRole("button", { name: "분석 실행" }),
    ).toBeInTheDocument();
  });

  it("이전 판으로 분석된 시험지(mathlab 사본) — 재분석 권유와 [최신 버전으로 재분석]", async () => {
    await openPaper(
      detail({
        analysis: {
          ...detail().analysis!,
          modelVersion: "gemini-2.5-pro / prompt v1.5.2",
        },
      }),
      (c) =>
        c.method === "POST" ? ok({ data: { analysisId: "a2" } }) : undefined,
    );
    expect(
      screen.getByText(/이전 버전\(v1\.5\.2\)으로 분석된 시험지입니다/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "최신 버전으로 재분석" }),
    );
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.method === "POST" && c.url === "/api/exam-analysis/p1/analyze",
        ),
      ).toBe(true),
    );
  });

  it("재분석이 실패하면 서버 문장(옛 분석이 남는다는 말)을 보인다", async () => {
    await openPaper(
      detail({
        analysis: { ...detail().analysis!, modelVersion: "x / prompt v1.5.2" },
      }),
      (c) =>
        c.method === "POST"
          ? ok(
              {
                error: {
                  code: "ANALYSIS_FAILED",
                  message:
                    "분석하지 못했습니다. 기존 분석 결과는 그대로 남아 있습니다.",
                },
              },
              502,
            )
          : undefined,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "최신 버전으로 재분석" }),
    );
    expect(
      await screen.findByText(
        "분석하지 못했습니다. 기존 분석 결과는 그대로 남아 있습니다.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "기본 분석" })).toBeInTheDocument();
  });

  it("못 읽은 난이도는 «–» — 1로 그리지 않는다", async () => {
    await openPaper(
      detail({
        analysis: {
          ...detail().analysis!,
          questions: [q(1, { difficulty: null }), q(2)],
        },
      }),
    );
    expect(
      screen.getByRole("button", { name: "1번 난이도 미판독 — 눌러서 고치기" }),
    ).toHaveTextContent("–");
  });
});

describe("올리기", () => {
  const file = (name: string, type: string, size: number) => {
    const f = new File(["%PDF-1.7"], name, { type });
    Object.defineProperty(f, "size", { value: size });
    return f;
  };
  const pick = (files: File[]) =>
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files },
    });

  it("🔴 파일 하나 20MB 를 넘으면 받지 않는다", async () => {
    routes = papersRoute();
    render(<ExamAnalysisView />);
    fireEvent.click(
      await screen.findByRole("button", { name: "시험지 올리기" }),
    );
    pick([file("큰.pdf", "application/pdf", 21 * 1024 * 1024)]);
    expect(screen.getByText(/큰\.pdf: 20MB 초과/)).toBeInTheDocument();
  });

  it("서명 주소 → 저장소에 PUT → 시험지 만들기 → 그 시험지를 열고 분석을 바로 시작한다", async () => {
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
      if (c.method === "POST" && c.url === "/api/exam-analysis")
        return ok({ data: { id: "p9" } }, 201);
      if (c.method === "POST" && c.url === "/api/exam-analysis/p9/analyze")
        return new Promise<Response>(() => {});
      if (c.url === "/api/exam-analysis/p9")
        return ok({
          data: detail({
            id: "p9",
            title: "새 시험지",
            status: "PENDING",
            analysis: null,
          }),
        });
      return papersRoute()(c);
    };
    render(<ExamAnalysisView />);
    fireEvent.click(
      await screen.findByRole("button", { name: "시험지 올리기" }),
    );
    pick([file("시험지.pdf", "application/pdf", 1000)]);
    fireEvent.change(screen.getByPlaceholderText("예: 2025 1학기 중간고사"), {
      target: { value: "새 시험지" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /학년/ }), {
      target: { value: "중1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "업로드" }));
    expect(
      await screen.findByRole("heading", { name: "새 시험지" }),
    ).toBeInTheDocument();
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual(
      expect.arrayContaining([
        "POST /api/exam-analysis/signed-upload-urls",
        "PUT https://s.example/upload?token=t",
        "POST /api/exam-analysis",
      ]),
    );
    const create = calls.find(
      (c) => c.method === "POST" && c.url === "/api/exam-analysis",
    )!;
    expect(create.body).toMatchObject({
      title: "새 시험지",
      grade: "중1",
      fileKeys: ["exam-analysis/b/k.pdf"],
    });
    // 원장님 2026-12-08 «업로드하면 바로 분석시작되게» — [분석 실행]을 따로 누르지 않는다
    await waitFor(() =>
      expect(
        calls.filter(
          (c) =>
            c.method === "POST" && c.url === "/api/exam-analysis/p9/analyze",
        ),
      ).toHaveLength(1),
    );
    expect(
      screen.queryByRole("button", { name: "분석 실행" }),
    ).not.toBeInTheDocument();
  });

  it("목록에서 연 «대기» 시험지는 저절로 분석하지 않는다 — [분석 실행]을 기다린다", async () => {
    await openPaper(detail({ status: "PENDING", analysis: null }));
    expect(
      await screen.findByRole("button", { name: "분석 실행" }),
    ).toBeInTheDocument();
    expect(calls.some((c) => c.url.endsWith("/analyze"))).toBe(false);
  });
});

describe("AI 시험 총평(ea-commentary)", () => {
  it("총평이 없으면 [총평지 생성] — 주변 · 연도 비교 칸을 실어 부르고, 끝나면 알림과 다시 읽기", async () => {
    const none = detail({
      schoolId: "s1",
      commentary: { state: "none", overallComment: null, result: null },
    });
    let reads = 0;
    await openPaper(none, (c) => {
      if (
        c.method === "GET" &&
        c.url.startsWith("/api/exam-analysis/nearby-count?")
      )
        return ok({
          data: {
            nearbyCount: 2,
            yearCount: 0,
            nearbySchools: ["가 학교", "나 학교"],
            years: [],
          },
        });
      if (
        c.method === "POST" &&
        c.url === "/api/exam-analysis/p1/analyze-extended"
      )
        return commentaryDone();
      if (c.method === "GET" && c.url === "/api/exam-analysis/p1") {
        reads += 1;
        return ok({ data: reads > 1 ? detail({ schoolId: "s1" }) : none });
      }
      return templateRoute(c);
    });
    const bar = screen.getByRole("region", { name: "AI 시험 총평" });
    expect(
      within(bar).getByText(
        "시험 전체에 대한 전문가 수준의 종합 평가를 받아보세요",
      ),
    ).toBeInTheDocument();
    const nearby = await within(bar).findByRole("checkbox", { name: /주변/ });
    await waitFor(() => expect(nearby).toBeChecked());
    expect(within(bar).getByText("(2교)")).toBeInTheDocument();
    expect(nearby.closest("label")).toHaveAttribute(
      "title",
      "포함 학교: 가 학교, 나 학교",
    );
    const year = within(bar).getByRole("checkbox", { name: /연도/ });
    expect(year).toBeDisabled();
    expect(year).not.toBeChecked();
    fireEvent.click(within(bar).getByRole("button", { name: "총평지 생성" }));
    expect(
      await screen.findByText("총평이 생성되었습니다"),
    ).toBeInTheDocument();
    expect(
      calls.find((c) => c.url.endsWith("/analyze-extended"))!.body,
    ).toEqual({
      agents: ["commentary"],
      forceRegenerate: false,
      includeNearby: true,
      includeYearCompare: true,
    });
    // 다시 읽은 시험지에는 총평이 있다 — 띠가 바뀐다
    expect(
      await within(bar).findByRole("button", { name: "블로그 총평 만들기" }),
    ).toBeInTheDocument();
  });

  it("총평 만들기가 응답 안에서 실패하면 서버 문장을 알린다", async () => {
    await openPaper(
      detail({
        commentary: { state: "none", overallComment: null, result: null },
      }),
      (c) =>
        c.method === "POST"
          ? ok({
              data: [
                {
                  agentType: "commentary",
                  status: "failed",
                  error: "총평을 만들지 못했습니다.",
                },
              ],
            })
          : undefined,
    );
    fireEvent.click(screen.getByRole("button", { name: "총평지 생성" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "총평을 만들지 못했습니다.",
    );
  });

  it("배점이 빠진 문항이 있으면 [총평지 생성]이 막히고 무엇을 채울지 적는다", async () => {
    await openPaper(
      detail({
        commentary: { state: "none", overallComment: null, result: null },
        analysis: {
          ...detail().analysis!,
          questions: [q(1), q(2, { points: null })],
          totalPoints: 5,
        },
      }),
    );
    const bar = screen.getByRole("region", { name: "AI 시험 총평" });
    expect(
      within(bar).getByRole("button", { name: "총평지 생성" }),
    ).toBeDisabled();
    expect(
      within(bar).getByText("총평지 생성 전 다음을 완성하세요:"),
    ).toBeInTheDocument();
    expect(
      within(bar).getByText("1개 문항의 배점이 미인식 상태"),
    ).toBeInTheDocument();
  });

  it("[재분석](총평) — 다시 만들기라 forceRegenerate 를 싣는다", async () => {
    await openPaper(detail(), (c) =>
      c.method === "POST" ? commentaryDone() : templateRoute(c),
    );
    fireEvent.click(screen.getByRole("button", { name: "재분석" }));
    expect(
      await screen.findByText("총평이 생성되었습니다"),
    ).toBeInTheDocument();
    expect(
      calls.find((c) => c.url.endsWith("/analyze-extended"))!.body,
    ).toMatchObject({ forceRegenerate: true });
  });

  it.each([401, 200])(
    "분석 중 401·503 → %i 순서에서 로그인 거절은 한 번의 성공으로만 지운다",
    async (status) => {
      const row = detail({ status: "ANALYZING" });
      let count = 0;
      routes = (c) => {
        if (c.url === "/api/exam-analysis/p1") {
          count++;
          if (count === 2) return new Response(null, { status: 401 });
          if (count === 3) return new Response(null, { status: 503 });
          if (count === 4 && status === 401)
            return new Response(null, { status });
          return ok({ data: count === 1 ? row : detail() });
        }
        return papersRoute()(c) ?? templateRoute(c);
      };
      render(<ExamAnalysisView />);
      const open = await screen.findByRole("button", {
        name: `${row.title} 열기`,
      });
      vi.useFakeTimers();
      try {
        await act(async () => fireEvent.click(open));
        await act(() => vi.advanceTimersByTimeAsync(2000));
        expect(screen.getByRole("heading", { name: row.title })).toBeVisible();
        await act(() => vi.advanceTimersByTimeAsync(1000));
        if (status === 401) {
          expect(screen.queryByRole("heading", { name: row.title })).toBeNull();
          expect(screen.getByRole("alert")).toHaveTextContent("로그인");
          await act(async () => fireEvent.focus(window));
        }
        expect(screen.getByRole("heading", { name: row.title })).toBeVisible();
      } finally {
        vi.useRealTimers();
      }
    },
  );
  it("연속 401 뒤 시험지를 내리고 복귀 때 다시 확인한다", async () => {
    const row = detail({ status: "ANALYZING" });
    let count = 0;
    routes = (c) => {
      if (c.url === "/api/exam-analysis/p1") {
        count++;
        if (count === 2 || count === 3)
          return new Response(null, { status: 401 });
        return ok({ data: count === 1 ? row : detail() });
      }
      return papersRoute()(c) ?? templateRoute(c);
    };
    render(<ExamAnalysisView />);
    const open = await screen.findByRole("button", {
      name: `${row.title} 열기`,
    });
    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(open);
      });
      await act(() => vi.advanceTimersByTimeAsync(1000));
      await act(() => vi.advanceTimersByTimeAsync(1000));
      expect(count).toBe(3);
      expect(screen.queryByRole("heading", { name: row.title })).toBeNull();
      expect(screen.getByRole("alert")).toHaveTextContent("로그인");
      await act(async () => fireEvent.focus(window));
      expect(screen.getByRole("heading", { name: row.title })).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([400, 403, 409, 503])(
    "분석 중 상태 조회 %i 뒤에는 일시 장애만 다시 읽는다",
    async (status) => {
      const row = detail({ status: "ANALYZING" });
      let count = 0;
      routes = (c) => {
        if (c.url === "/api/exam-analysis/p1" && ++count > 1)
          return new Response(null, { status });
        return papersRoute()(c) ?? templateRoute(c) ?? ok({ data: row });
      };
      render(<ExamAnalysisView />);
      const open = await screen.findByRole("button", {
        name: `${row.title} 열기`,
      });
      vi.useFakeTimers();
      try {
        await act(async () => {
          fireEvent.click(open);
        });
        await act(() => vi.advanceTimersByTimeAsync(2500));
        expect(count).toBe(status === 503 ? 3 : 2);
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it("시험지 분석이 도는 동안에는 총평을 만들지 않는다(바뀔 분석본에 붙지 않게)", async () => {
    await openPaper(detail({ status: "ANALYZING" }), templateRoute);
    const bar = screen.getByRole("region", { name: "AI 시험 총평" });
    expect(within(bar).getByRole("button", { name: "재분석" })).toBeDisabled();
    expect(
      within(bar).getByRole("button", { name: "블로그 총평 만들기" }),
    ).toBeEnabled();
  });

  it("템플릿 — 테마를 바꿔 저장하면 이 분석본 전용으로 PUT(지점 기본값 칸 없음)", async () => {
    await openPaper(detail(), (c) =>
      c.method === "PUT" && c.url === "/api/exam-analysis/p1/template"
        ? ok({
            data: {
              config: (c.body as { config: unknown }).config,
              source: "analysis",
            },
          })
        : templateRoute(c),
    );
    const bar = screen.getByRole("region", { name: "AI 시험 총평" });
    fireEvent.click(within(bar).getByRole("button", { name: "펼치기" }));
    fireEvent.click(await within(bar).findByRole("button", { name: "템플릿" }));
    const drawer = screen.getByRole("complementary", { name: "총평 템플릿" });
    expect(
      within(drawer).getByText("기본 템플릿을 사용 중입니다"),
    ).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "저장" })).toBeDisabled();
    const theme = within(drawer)
      .getAllByRole("button", { pressed: false })
      .find((b) => b.hasAttribute("data-swatch"))!;
    fireEvent.click(theme);
    expect(theme).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(drawer).getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("complementary", { name: "총평 템플릿" }),
      ).not.toBeInTheDocument(),
    );
    const put = calls.find((c) => c.method === "PUT")!;
    expect(Object.keys(put.body as object)).toEqual(["config"]);
    expect(
      (put.body as { config: { themeId: string } }).config.themeId,
    ).not.toBe(DEFAULT_TEMPLATE.themeId);
  });

  it("[확장 설치] — 블로그 붙여넣기 확장 zip 내려받기와 설치 차례 · 시크릿 창 안내", async () => {
    await openPaper(detail(), templateRoute);
    const bar = screen.getByRole("region", { name: "AI 시험 총평" });
    // 확장이 없으면 강조된 «확장 설치»
    expect(
      within(bar).getByRole("button", { name: "확장 설치" }).className,
    ).toMatch(/extNeeded/);
    fireEvent.click(within(bar).getByRole("button", { name: "확장 설치" }));
    const dialog = within(bar).getByRole("dialog", {
      name: "네이버 블로그 붙여넣기 확장",
      hidden: true,
    });
    const link = within(dialog).getByRole("link", {
      name: "확장 내려받기",
      hidden: true,
    });
    expect(link).toHaveAttribute(
      "href",
      "/downloads/todays-math-naver-blog.zip",
    );
    expect(link).toHaveAttribute("download");
    expect(
      within(dialog).getAllByRole("listitem", { hidden: true }),
    ).toHaveLength(4);
    expect(dialog).toHaveTextContent("시크릿 창에서는 동작하지 않습니다");
    expect(dialog).toHaveTextContent("옛 폴더를 덮어쓰고");
  });

  it("[확장 설치] — 확장이 끝내 답하지 않으면 화면 아래에 알림이 뜨고, 알림에서 설치 안내를 연다", async () => {
    await openPaper(detail(), templateRoute);
    const bar = screen.getByRole("region", { name: "AI 시험 총평" });
    const alert = await within(bar).findByRole("alert", {}, { timeout: 8000 });
    expect(alert).toHaveTextContent("블로그 붙여넣기 확장이 없습니다");
    fireEvent.click(within(alert).getByRole("button", { name: "설치 안내" }));
    expect(
      within(bar).getByRole("dialog", {
        name: "네이버 블로그 붙여넣기 확장",
        hidden: true,
      }),
    ).toHaveAttribute("open");
    fireEvent.click(within(alert).getByRole("button", { name: "알림 닫기" }));
    expect(within(bar).queryByRole("alert")).toBeNull();
  }, 12_000);

  it("[블로그용 총평지] — 접혀 있으면 펼쳐 블록마다 찍어 올리고, 클립보드에 쓰고, 복사를 한 번 센다", async () => {
    const heights = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetHeight",
    );
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get: () => 100,
    });
    const write = vi.fn(async () => {});
    vi.stubGlobal(
      "ClipboardItem",
      class {
        constructor(public items: Record<string, Blob>) {}
      },
    );
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { write },
    });
    try {
      let uploads = 0;
      await openPaper(detail(), (c) => {
        if (
          c.method === "POST" &&
          c.url === "/api/exam-analysis/p1/upload-section-image"
        ) {
          uploads += 1;
          return ok({
            data: { url: `https://figures.example/s${uploads}.png` },
          });
        }
        if (
          c.method === "POST" &&
          c.url === "/api/exam-analysis/p1/article-copy"
        )
          return ok({ data: { ok: true } });
        return templateRoute(c);
      });
      const bar = screen.getByRole("region", { name: "AI 시험 총평" });
      fireEvent.click(
        within(bar).getByRole("button", { name: "블로그 총평 만들기" }),
      );
      expect(
        await within(bar).findByRole("status", {}, { timeout: 4000 }),
      ).toBeInTheDocument();
      await waitFor(() => expect(write).toHaveBeenCalledTimes(1), {
        timeout: 4000,
      });
      const blocks = bar.querySelector(".v3")!.children.length;
      expect(blocks).toBeGreaterThan(0);
      expect(domToPng).toHaveBeenCalledTimes(uploads);
      expect(uploads).toBeGreaterThan(0);
      await waitFor(() =>
        expect(
          calls.filter((c) => c.url.endsWith("/article-copy")),
        ).toHaveLength(1),
      );
      // 복사 뒤 블로그 확장의 답을 잠깐 기다린다(없으면 복사만) — 그 뒤 단추가 돌아온다
      expect(
        await within(bar).findByRole(
          "button",
          { name: "블로그 총평 복사" }, // 캡처가 저장돼 다음부터는 «복사»
          { timeout: 3000 },
        ),
      ).toBeEnabled();
    } finally {
      if (heights)
        Object.defineProperty(HTMLElement.prototype, "offsetHeight", heights);
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("[블로그용 총평지] — 확장이 글쓰기 창을 열었으면 «복사되었습니다» 알림을 띄우지 않는다", async () => {
    const heights = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetHeight",
    );
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get: () => 100,
    });
    const write = vi.fn(async () => {});
    vi.stubGlobal(
      "ClipboardItem",
      class {
        constructor(public items: Record<string, Blob>) {}
      },
    );
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { write },
    });
    // 확장 흉내 — 붙여넣기 메시지를 받으면 같은 창으로 답한다(jsdom 은 source 를 안 채워 직접 싣는다)
    const posted: unknown[] = [];
    const post = vi
      .spyOn(window, "postMessage")
      .mockImplementation((data: unknown) => {
        posted.push(data);
        const m = data as { type?: string; id?: string };
        if (m?.type !== "todays-math:naver-blog-paste") return;
        setTimeout(() =>
          window.dispatchEvent(
            new MessageEvent("message", {
              data: { type: "todays-math:naver-blog-ack", id: m.id },
              origin: window.location.origin,
              source: window,
            }),
          ),
        );
      });
    try {
      await openPaper(detail(), (c) => {
        if (
          c.method === "POST" &&
          c.url === "/api/exam-analysis/p1/upload-section-image"
        )
          return ok({ data: { url: "https://figures.example/s.png" } });
        if (
          c.method === "POST" &&
          c.url === "/api/exam-analysis/p1/article-copy"
        )
          return ok({ data: { ok: true } });
        return templateRoute(c);
      });
      const bar = screen.getByRole("region", { name: "AI 시험 총평" });
      fireEvent.click(
        within(bar).getByRole("button", { name: "블로그 총평 만들기" }),
      );
      await waitFor(() => expect(write).toHaveBeenCalledTimes(1), {
        timeout: 4000,
      });
      expect(
        await within(bar).findByRole(
          "button",
          { name: "블로그 총평 복사" }, // 캡처가 저장돼 다음부터는 «복사»
          { timeout: 3000 },
        ),
      ).toBeEnabled();
      expect(
        posted.some(
          (d) =>
            (d as { type?: string })?.type === "todays-math:naver-blog-paste",
        ),
      ).toBe(true);
      expect(bar).not.toHaveTextContent("복사되었습니다");
    } finally {
      post.mockRestore();
      if (heights)
        Object.defineProperty(HTMLElement.prototype, "offsetHeight", heights);
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("총평이 있는 시험지의 재분석 띠에만 «총평도 다시 만듭니다» 한 줄", async () => {
    const stale = (commentary: ExamPaperDetail["commentary"]) =>
      detail({
        commentary,
        analysis: { ...detail().analysis!, modelVersion: "x / prompt v1.5.2" },
      });
    await openPaper(stale(detail().commentary), templateRoute);
    expect(
      screen.getByText(
        "기존 분석 결과는 지우고 다시 분석합니다. 총평이 있던 시험지는 총평도 다시 만듭니다.",
      ),
    ).toBeInTheDocument();
  });

  it("총평이 없는 시험지의 재분석 띠에는 그 줄이 없다", async () => {
    await openPaper(
      detail({
        commentary: { state: "none", overallComment: null, result: null },
        analysis: { ...detail().analysis!, modelVersion: "x / prompt v1.5.2" },
      }),
    );
    expect(
      screen.getByText(/이전 버전\(v1\.5\.2\)으로 분석된 시험지입니다/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "기존 분석 결과는 지우고 다시 분석합니다. 총평이 있던 시험지는 총평도 다시 만듭니다.",
      ),
    ).not.toBeInTheDocument();
  });

  it("총평이 있던 시험지를 재분석하면 메타 → 총평(다시 만들기 · 비교 둘 다)을 잇는다", async () => {
    const stale = detail({
      analysis: { ...detail().analysis!, modelVersion: "x / prompt v1.5.2" },
    });
    let analyzed = false;
    await openPaper(stale, (c) => {
      if (c.method === "POST" && c.url === "/api/exam-analysis/p1/analyze") {
        analyzed = true;
        return ok({ data: { analysisId: "a2" } });
      }
      if (
        c.method === "POST" &&
        c.url === "/api/exam-analysis/p1/generate-metadata"
      )
        return ok({ data: { ok: true } });
      if (
        c.method === "POST" &&
        c.url === "/api/exam-analysis/p1/analyze-extended"
      )
        return commentaryDone();
      if (analyzed && c.method === "GET" && c.url === "/api/exam-analysis/p1")
        return ok({ data: detail() });
      return templateRoute(c);
    });
    fireEvent.click(
      screen.getByRole("button", { name: "최신 버전으로 재분석" }),
    );
    expect(
      await screen.findByText("분석 + V3 총평 자동 생성 완료"),
    ).toBeInTheDocument();
    const posts = calls.filter((c) => c.method === "POST").map((c) => c.url);
    expect(posts).toEqual([
      "/api/exam-analysis/p1/analyze",
      "/api/exam-analysis/p1/generate-metadata",
      "/api/exam-analysis/p1/analyze-extended",
    ]);
    expect(
      calls.find((c) => c.url.endsWith("/analyze-extended"))!.body,
    ).toEqual({
      agents: ["commentary"],
      forceRegenerate: true,
      includeNearby: true,
      includeYearCompare: true,
    });
  });

  it("처음 분석 뒤(총평 없음)에는 메타만 만들고 [총평지 생성]을 기다린다", async () => {
    const pending = detail({
      status: "PENDING",
      analysisStep: 0,
      analysis: null,
      commentary: { state: "none", overallComment: null, result: null },
    });
    let analyzed = false;
    await openPaper(pending, (c) => {
      if (c.method === "POST" && c.url === "/api/exam-analysis/p1/analyze") {
        analyzed = true;
        return ok({ data: { analysisId: "a1" } });
      }
      if (
        c.method === "POST" &&
        c.url === "/api/exam-analysis/p1/generate-metadata"
      )
        return ok({ data: { ok: true } });
      if (analyzed && c.method === "GET" && c.url === "/api/exam-analysis/p1")
        return ok({
          data: detail({
            commentary: { state: "none", overallComment: null, result: null },
          }),
        });
      return undefined;
    });
    fireEvent.click(screen.getByRole("button", { name: "분석 실행" }));
    expect(
      await screen.findByText(
        "V3 총평 준비 완료 — [총평지 생성]을 누르면 빠르게 생성됩니다",
      ),
    ).toBeInTheDocument();
    expect(calls.some((c) => c.url.endsWith("/analyze-extended"))).toBe(false);
  });
});

/* ───────────── ea-polish — 1단계 화면 D-07 합의(리드 · Codex 2026-12-07) ───────────── */

describe("ea-polish · 목록", () => {
  it("머리 — 보조 문장 없이 제목만(원장님 2026-12-26 «보조멘트 제거»)", async () => {
    routes = papersRoute();
    render(<ExamAnalysisView />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "기출분석" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("시험지의 문항별 단원 · 난이도 · 유형을 분석합니다."),
    ).toBeNull();
  });

  it("🔴 지우기 — [열기] 옆 휴지통 · 확인 창(제목 · 원본 파일 문장) · 지운 뒤 목록을 다시 읽는다", async () => {
    let deleted = false;
    routes = (c) => {
      if (c.method === "DELETE" && c.url === "/api/exam-analysis/p1") {
        deleted = true;
        return ok({ data: { id: "p1" } });
      }
      if (c.method === "GET" && c.url.startsWith("/api/exam-analysis?")) {
        const all = list();
        return ok(
          deleted
            ? {
                data: all.data.slice(1),
                meta: { ...all.meta, total: 1 },
              }
            : all,
        );
      }
      return undefined;
    };
    render(<ExamAnalysisView />);
    const table = await screen.findByRole("table", { name: "시험지 목록" });
    const first = within(table).getAllByRole("row")[1]!;
    const trash = within(first).getByRole("button", { name: "시험지 지우기" });
    // 열기와 따로 선다 — 같은 칸 안 [열기] 다음
    expect(
      within(first)
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label") ?? b.textContent),
    ).toEqual([
      "가람중 2026 1학기 중간",
      "가람중 2026 1학기 중간 열기",
      "시험지 지우기",
    ]);
    fireEvent.click(trash);
    const dialog = screen.getByRole("dialog", {
      name: "‘가람중 2026 1학기 중간’ 시험지를 지울까요?",
    });
    expect(dialog).toHaveTextContent(
      "원본 파일과 분석 결과도 함께 지워집니다.",
    );
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "지우기" }));
    await waitFor(() =>
      expect(
        within(screen.getByRole("table", { name: "시험지 목록" })).getAllByRole(
          "row",
        ),
      ).toHaveLength(2),
    );
    expect(
      calls.filter((c) => c.method === "DELETE").map((c) => c.url),
    ).toEqual(["/api/exam-analysis/p1"]);
    expect(
      calls.filter(
        (c) => c.method === "GET" && c.url.startsWith("/api/exam-analysis?"),
      ),
    ).toHaveLength(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("🔴 분석 중인 시험지는 휴지통이 꺼져 있다", async () => {
    const all = list();
    routes = (c) =>
      c.method === "GET" && c.url.startsWith("/api/exam-analysis?")
        ? ok({
            ...all,
            data: [{ ...all.data[0]!, status: "ANALYZING" }, all.data[1]!],
          })
        : undefined;
    render(<ExamAnalysisView />);
    await screen.findByRole("table", { name: "시험지 목록" });
    const [busy, idle] = screen.getAllByRole("button", {
      name: "시험지 지우기",
    });
    expect(busy).toBeDisabled();
    expect(idle).toBeEnabled();
  });

  it("지우기가 거절되면(그 사이 분석이 시작됨) 창 안에 서버 문장 · 목록은 그대로", async () => {
    routes = (c) =>
      c.method === "DELETE"
        ? ok(
            {
              error: {
                code: "CONFLICT",
                message:
                  "분석 중인 시험지는 지울 수 없습니다. 끝난 뒤 지워 주세요.",
              },
            },
            409,
          )
        : papersRoute()(c);
    render(<ExamAnalysisView />);
    await screen.findByRole("table", { name: "시험지 목록" });
    fireEvent.click(
      screen.getAllByRole("button", { name: "시험지 지우기" })[0]!,
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "지우기" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "분석 중인 시험지는 지울 수 없습니다.",
    );
    expect(
      calls.filter(
        (c) => c.method === "GET" && c.url.startsWith("/api/exam-analysis?"),
      ),
    ).toHaveLength(1);
  });

  it("🔴 탭 — 고른 탭만 Tab 차례 · ←/→ · Home/End · aria-controls ↔ 패널 aria-labelledby", async () => {
    routes = (c) =>
      papersRoute()(c) ??
      (c.method === "GET" && c.url.includes("/trends")
        ? ok({ error: { code: "NOT_FOUND", message: "없음" } }, 404)
        : undefined);
    render(<ExamAnalysisView />);
    await screen.findByRole("table", { name: "시험지 목록" });
    const papers = screen.getByRole("tab", { name: "시험지" });
    const trends = screen.getByRole("tab", { name: "학교 경향" });
    expect(papers).toHaveAttribute("tabindex", "0");
    expect(trends).toHaveAttribute("tabindex", "-1");
    const panel = screen.getByRole("tabpanel");
    expect(papers.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(papers.id);
    expect(panel).toContainElement(
      screen.getByRole("table", { name: "시험지 목록" }),
    );

    papers.focus();
    fireEvent.keyDown(papers, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "학교 경향" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "학교 경향" })).toHaveFocus();
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(
      screen.getByRole("tab", { name: "학교 경향" }).id,
    );
    fireEvent.keyDown(screen.getByRole("tab", { name: "학교 경향" }), {
      key: "Home",
    });
    expect(screen.getByRole("tab", { name: "시험지" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "시험지" }), {
      key: "End",
    });
    expect(screen.getByRole("tab", { name: "학교 경향" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "학교 경향" }), {
      key: "ArrowLeft",
    });
    expect(screen.getByRole("tab", { name: "시험지" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "시험지" })).toHaveFocus();
  });
});

describe("ea-polish · 시험지 한 장", () => {
  const withQs = (
    questions: AnalyzedQuestion[],
    over: Partial<NonNullable<ExamPaperDetail["analysis"]>> = {},
  ) =>
    detail({
      analysis: { ...detail().analysis!, questions, ...over },
    });

  it("🔴 하위 탭 — 고른 탭만 Tab 차례 · ←/→ · Home/End · 패널 연결", async () => {
    await openPaper(detail());
    const basic = screen.getByRole("tab", { name: "기본 분석" });
    expect(basic).toHaveAttribute("tabindex", "0");
    const panel = screen.getByRole("tabpanel");
    expect(basic.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(basic.id);
    basic.focus();
    fireEvent.keyDown(basic, { key: "ArrowRight" });
    const comments = screen.getByRole("tab", { name: /AI 코멘트/ });
    expect(comments).toHaveAttribute("aria-selected", "true");
    expect(comments).toHaveFocus();
    expect(comments).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "기본 분석" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
    fireEvent.keyDown(comments, { key: "End" });
    expect(screen.getByRole("tab", { name: "학습 대책" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "학습 대책" }), {
      key: "ArrowRight",
    });
    expect(screen.getByRole("tab", { name: "기본 분석" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "기본 분석" }), {
      key: "ArrowLeft",
    });
    expect(screen.getByRole("tab", { name: "학습 대책" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "학습 대책" }), {
      key: "Home",
    });
    expect(screen.getByRole("tab", { name: "기본 분석" })).toHaveFocus();
  });

  it("🔴 머리 난이도 — 배점을 못 읽은 문항은 배점 가중에 들지 않는다(공용 weightedAverageDifficulty)", async () => {
    await openPaper(
      withQs([
        q(1, { difficulty: "2", points: 5 }),
        q(2, { difficulty: "4", points: null }),
      ]),
    );
    const card = screen.getByRole("button", {
      name: "시험 난이도 판단 기준 보기",
    });
    expect(card).toHaveTextContent("2.0단계");
    expect(card).toHaveTextContent("2문항 배점·영향력 가중평균");
  });

  it("배점을 하나도 못 읽었으면 영향력 가중평균이라 적는다", async () => {
    await openPaper(
      withQs([
        q(1, { difficulty: "2", points: null }),
        q(2, { difficulty: "4", points: null }),
      ]),
    );
    const card = screen.getByRole("button", {
      name: "시험 난이도 판단 기준 보기",
    });
    expect(card).toHaveTextContent("3.7단계");
    expect(card).toHaveTextContent("2문항 영향력 가중평균");
  });

  it("🔴 판독한 문항이 없으면 머리는 «0.0단계»가 아니라 «미판독»", async () => {
    await openPaper(
      withQs([q(1, { difficulty: null }), q(2, { difficulty: null })]),
    );
    const card = screen.getByRole("button", {
      name: "시험 난이도 판단 기준 보기",
    });
    expect(card).toHaveTextContent("미판독");
    expect(card).not.toHaveTextContent("0.0");
  });

  it("🔴 배점 신뢰 조건을 못 지나면 배점 분포 · 서술형 분석 · 문항별 배점 · 변별력을 숨기고 까닭 한 줄 · 표의 배점 교정은 그대로", async () => {
    await openPaper(
      withQs(
        [
          q(1, { points: null }),
          q(2, { question_format: "essay", difficulty: "4", points: null }),
          q(3, { points: 5 }),
        ],
        { totalPoints: 5 },
      ),
    );
    const band = screen.getByText(/배점 인식 불안정/).closest("[data-tone]")!;
    expect(band).toHaveAttribute("data-tone", "warning");
    expect(band).toHaveTextContent(
      "2개 문항의 배점을 인식하지 못했습니다 — 배점 기반 분석(배점 분포, 서술형 분석, 문항별 배점, 변별력)이 숨겨집니다.",
    );
    // 배점 분포 — 난이도 분포 칸의 [난이도 | 배점] 고르기가 없다(원본 DifficultyDonutChart 의 pointsData 없음)
    expect(
      within(screen.getByRole("region", { name: "난이도 분포" })).queryByRole(
        "group",
        { name: "분포 기준" },
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "서술형 문항 집중 분석" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "문항별 배점" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "변별력 분석" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "단원별 출제현황" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "1번 배점 수정" }),
    ).toBeInTheDocument();
  });

  it("배점을 믿을 수 있으면 넷 다 보이고 까닭 줄은 없다", async () => {
    await openPaper(detail());
    expect(screen.queryByText(/배점 인식 불안정/)).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "난이도 분포" })).getByRole(
        "group",
        { name: "분포 기준" },
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "서술형 문항 집중 분석" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "문항별 배점" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "변별력 분석" }),
    ).toBeInTheDocument();
  });

  it("🔴 알림 띠 두 갈래 — 실패는 위험색 alert · 이전 판 권유는 주의색 status", async () => {
    await openPaper(
      detail({
        status: "FAILED",
        errorMessage: "분석하지 못했습니다.",
        analysis: {
          ...detail().analysis!,
          modelVersion: "claude-sonnet-4 / prompt v1.4.0",
        },
      }),
    );
    expect(screen.getByRole("alert")).toHaveAttribute("data-tone", "danger");
    const stale = screen.getByText(/이전 버전\(/).closest('[role="status"]')!;
    expect(stale).toHaveAttribute("data-tone", "warning");
    expect(
      within(stale as HTMLElement).getByRole("button", {
        name: "최신 버전으로 재분석",
      }),
    ).toBeInTheDocument();
  });

  it("문항 누락 · 배점 불일치 권유도 주의색 status", async () => {
    await openPaper(
      withQs([q(1), q(2)], {
        summary: {
          difficulty_distribution: {},
          type_distribution: {},
          completeness: {
            status: "incomplete",
            reason: "선언 문항 3개 중 2개만 분석되었습니다",
            declaredQuestions: 3,
            emittedQuestions: 2,
            filledQuestions: 0,
            pointsSum: 10,
            pointsShortfall: 5,
            retried: false,
          },
        },
      }),
    );
    const band = screen
      .getByText("자동 분석에서 문항이 누락되었습니다")
      .closest('[role="status"]')!;
    expect(band).toHaveAttribute("data-tone", "warning");
  });

  it("🔴 누락 문항의 시스템 코멘트 — 저장된 경고 이모지는 AI 코멘트 탭에서 걷는다", async () => {
    await openPaper(
      withQs([
        q(1),
        q(2, {
          difficulty: null,
          ai_comment:
            "⚠️ 이 문항은 자동 분석에 실패했습니다. 시험지를 확인하고 점수와 정보를 직접 입력해 주세요.",
        }),
      ]),
    );
    fireEvent.click(screen.getByRole("tab", { name: /AI 코멘트/ }));
    expect(
      screen.getByText(
        "이 문항은 자동 분석에 실패했습니다. 시험지를 확인하고 점수와 정보를 직접 입력해 주세요.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/⚠/)).not.toBeInTheDocument();
  });

  it("🔴 문항 단원 교정 — 표에는 지금 단원 한 줄 + 연필, 고르기는 고르기 창(D-159)", async () => {
    await openPaper(detail(), (c) =>
      c.method === "PATCH" ? ok({ data: { ok: true } }) : undefined,
    );
    fireEvent.click(screen.getByRole("button", { name: "1번 단원 수정" }));
    expect(
      screen.queryByRole("combobox", { name: "1번 단원" }),
    ).not.toBeInTheDocument();
    const dialog = screen.getByRole("dialog", { name: "1번 단원 고르기" });
    const target = topicGroupsOf("중1")
      .flatMap((g) => g.options)
      .find((o) => o.value !== q(1).topic)!;
    // 지금 단원은 눌린 꼴
    expect(
      within(dialog).getAllByRole("button", { pressed: true }).length,
    ).toBeLessThanOrEqual(1);
    fireEvent.click(
      within(dialog).getAllByRole("button", { name: target.label })[0]!,
    );
    expect(
      screen.queryByRole("dialog", { name: "1번 단원 고르기" }),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")).toEqual({
        url: "/api/exam-analysis/p1/questions/1",
        method: "PATCH",
        body: { topic: target.value, analysisId: "a1" },
      }),
    );
  });
});

describe("ea-polish · 올리기", () => {
  const file = (name: string, type: string, size: number) => {
    const f = new File(["%PDF-1.7"], name, { type });
    Object.defineProperty(f, "size", { value: size });
    return f;
  };
  const pick = (files: File[]) =>
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files },
    });
  async function openUpload(
    extra?: (c: Call) => Response | Promise<Response> | undefined,
  ) {
    routes = (c) => extra?.(c) ?? papersRoute()(c);
    render(<ExamAnalysisView />);
    fireEvent.click(
      await screen.findByRole("button", { name: "시험지 올리기" }),
    );
  }

  it("🔴 출제범위 — 양식에는 고른 것 한 줄 + 단추 하나, 계층 · 여러 개 고르기는 고르기 창 안(D-159)", async () => {
    await openUpload();
    fireEvent.change(screen.getByRole("combobox", { name: /학년/ }), {
      target: { value: "중1" },
    });
    // 양식에 소단원 칩 · 전체선택이 펼쳐지지 않는다
    expect(
      screen.queryByRole("button", { name: "전체선택" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "출제범위 고르기: 고른 단원 없음" }),
    );
    const dialog = screen.getByRole("dialog", { name: "출제범위 고르기" });
    fireEvent.click(within(dialog).getByRole("button", { name: "전체선택" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    expect(
      screen.queryByRole("dialog", { name: "출제범위 고르기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /^출제범위 고르기: \d+개 소단원 선택됨$/,
      }),
    ).toBeInTheDocument();
  });

  it("🔴 올리는 중에는 양식을 잠근다 — 파일 고르기 · 빼기 · 입력 · 닫기 · 놓는 자리 표시, 실패하면 다시 풀린다", async () => {
    let release: (r: Response) => void = () => {};
    await openUpload((c) =>
      c.url === "/api/exam-analysis/signed-upload-urls"
        ? new Promise<Response>((done) => {
            release = done;
          })
        : undefined,
    );
    pick([file("시험지.pdf", "application/pdf", 1000)]);
    fireEvent.change(screen.getByPlaceholderText("예: 2025 1학기 중간고사"), {
      target: { value: "새 시험지" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /학년/ }), {
      target: { value: "중1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "업로드" }));
    const input =
      document.querySelector<HTMLInputElement>('input[type="file"]')!;
    await waitFor(() => expect(input).toBeDisabled());
    expect(input.closest("label")).toHaveAttribute("data-locked");
    expect(
      screen.getByRole("button", { name: "시험지.pdf 제거" }),
    ).toBeDisabled();
    expect(
      screen.getByPlaceholderText("예: 2025 1학기 중간고사"),
    ).toBeDisabled();
    expect(screen.getByRole("combobox", { name: /학년/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "닫기" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /^출제범위 고르기/ }),
    ).toBeDisabled();
    // 끌어 놓아도 붙지 않는다
    fireEvent.drop(input.closest("label")!, {
      dataTransfer: { files: [file("또.pdf", "application/pdf", 10)] },
    });
    expect(screen.queryByText("또.pdf")).not.toBeInTheDocument();

    release(
      ok(
        { error: { code: "UNAVAILABLE", message: "저장소가 꺼져 있습니다." } },
        503,
      ),
    );
    expect(
      await screen.findByText("저장소가 꺼져 있습니다."),
    ).toBeInTheDocument();
    expect(input).toBeEnabled();
    expect(input.closest("label")).not.toHaveAttribute("data-locked");
    expect(
      screen.getByRole("button", { name: "시험지.pdf 제거" }),
    ).toBeEnabled();
    expect(
      screen.getByPlaceholderText("예: 2025 1학기 중간고사"),
    ).toBeEnabled();
  });
});
