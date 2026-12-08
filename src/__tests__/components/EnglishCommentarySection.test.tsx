/**
 * 오늘 영어 «기출분석» 2단계 — 영어 총평 띠. 2026-12-09 «영어 총평도 수학급으로»: 수학 총평 띠 · V3 총평지를 그대로 쓴다.
 * 지키는 것: 없으면 [총평지 생성] → 영어 주소로 요청 · 총평지(표지 있는 행)는 수학과 같은 `.v3` 뿌리 · 테마 갈래 ·
 * 지면 이름 «오늘 영어» · 템플릿 · 블로그용 총평지 단추 · 난이도 표의 근거 ·
 * 옛 영어 보고서는 지우지 않고 그대로 보이며 «새 총평지로» 안내 · 문항이 바뀌면 «이전 근거» 알림 ·
 * 준비가 안 되면 단추가 잠기고 까닭을 보인다 · 요금제 · 데모 문구는 없다.
 * 🔴 CSS 는 jsdom 이 못 본다 — 총평지 CSS(`v3-sheet.css`)를 수학과 같은 파일로 싣는지는 `examAnalysisV3Sheet.test.ts` 가 지킨다.
 * fetch 대역만 쓴다. 시험지 · 학교 이름은 지어낸 것이다.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EnglishCommentarySection } from "@/components/english/exam-analysis/EnglishCommentarySection";
import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import {
  buildEnglishCommentaryContext,
  englishCommentarySignature,
  ENGLISH_COMMENTARY_CONTRACT,
  ENGLISH_COMMENTARY_KIND,
  ENGLISH_COMMENTARY_VERSION,
  type EnglishCommentaryDocument,
} from "@/lib/exam-analysis/english/commentary";
import { DEFAULT_TEMPLATE } from "@/lib/exam-analysis/blocks/default-template";
import { ENGLISH_V3_STAMP_KEY } from "@/lib/exam-analysis/english/commentary/v3";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

const q = (
  n: string,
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

function detail(over: Partial<ExamPaperDetail> = {}): ExamPaperDetail {
  return {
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
        q("1"),
        q("2", { question_type: "grammar", ability_domain: "accuracy" }),
        q("3", {
          question_format: "essay",
          difficulty: "4",
          difficulty_reason: "조건을 지키며 직접 써야 한다",
          question_type: "writing",
          ability_domain: "expression",
        }),
      ],
      summary: {},
      modelVersion: "claude-sonnet-5-5 / prompt en-v1.6.0",
      totalQuestions: 3,
      totalPoints: 15,
      analyzedAt: "2026-05-02T03:00:00.000Z",
      analyzedBy: { id: "t1", name: "강사 가" },
    },
    commentary: { state: "none", overallComment: null, result: null },
    ...over,
  };
}

function storedDocument(d: ExamPaperDetail): EnglishCommentaryDocument {
  const ctx = buildEnglishCommentaryContext({
    examPaper: d,
    analysis: { ...d.analysis!, questions: d.analysis!.questions },
  });
  return {
    kind: ENGLISH_COMMENTARY_KIND,
    contract: ENGLISH_COMMENTARY_CONTRACT,
    version: ENGLISH_COMMENTARY_VERSION,
    inputSignature: englishCommentarySignature(ctx),
    generatedAt: "2026-12-08T00:00:00.000Z",
    context: ctx,
    report: {
      headline: "글의 중심과 조건 쓰기를 함께 요구한 시험",
      dek: "덱 문장",
      overview: "개요 문장",
      features: [{ title: "특징 제목", body: "특징 본문", refs: ["1"] }],
      representatives: [],
      actions: [],
      difficulty: {
        body: "서술형은 조건을 지키며 직접 써야 해서 높은 단계입니다.",
        refs: ["3"],
      },
      conclusion: "결론 문장",
    },
    generation: { repaired: false, durationMs: 10 },
    migratedFrom: null,
  };
}

afterEach(() => vi.unstubAllGlobals());

/** 템플릿 읽기는 기본값, 총평지 만들기는 주어진 답 */
function stubFetch(commentaryReply?: unknown, templateConfig: unknown = null) {
  const fetchMock = vi.fn(async (url: string) => {
    if (String(url).endsWith("/template"))
      return new Response(
        JSON.stringify({
          data: {
            config: templateConfig,
            source: templateConfig ? "analysis" : "default",
          },
        }),
        { status: 200 },
      );
    return new Response(JSON.stringify(commentaryReply ?? {}), {
      status: 200,
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function sheet(d: ExamPaperDetail, signature?: string) {
  const ctx = buildEnglishCommentaryContext({
    examPaper: d,
    analysis: { ...d.analysis!, questions: d.analysis!.questions },
  });
  return {
    overall_comment: "글의 중심과 조건 쓰기를 함께 요구한 시험입니다.",
    blog_headline: "조건 쓰기가 점수를 가르는 구조",
    blog_qa: [],
    v4_difficulty_rows: [
      {
        question_number: "3",
        topic: "쓰기",
        difficulty: "4",
        points: 5,
        difficulty_basis: "AI 추정",
      },
    ],
    [ENGLISH_V3_STAMP_KEY]: {
      subject: "ENGLISH",
      version: "en-v3-1.0.0",
      inputSignature: signature ?? englishCommentarySignature(ctx),
      removed: 0,
      removedPaths: [],
    },
  };
}

const render0 = (d: ExamPaperDetail, onRefresh = () => {}) =>
  render(
    <EnglishCommentarySection
      detail={d}
      analyzing={false}
      onRefresh={onRefresh}
    />,
  );

describe("영어 총평 띠 — 수학 총평지 길", () => {
  it("없으면 [총평지 생성] → 영어 주소로 요청하고 다시 읽는다 · 요금제 문구는 없다", async () => {
    const fetchMock = stubFetch({
      data: [
        {
          agentType: "commentary",
          status: "completed",
          result: { overall_comment: "총평" },
        },
      ],
    });
    const onRefresh = vi.fn();
    render0(detail(), onRefresh);
    expect(screen.queryByText(/Pro 플랜|데모 계정/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "총평지 생성" }));
    await waitFor(() => expect(onRefresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/exam-analysis/english/p1/commentary",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ forceRegenerate: false }),
      }),
    );
    // 영어는 메타를 따로 부르지 않는다(영어 주소 하나가 메타 + V3)
    expect(
      fetchMock.mock.calls.some((c) =>
        String(c[0]).includes("generate-metadata"),
      ),
    ).toBe(false);
    expect(await screen.findByText("총평이 생성되었습니다")).toBeTruthy();
  });

  it("총평지는 수학과 같은 `.v3` 뿌리 · 테마 갈래 · «오늘 영어» · 템플릿 · 블로그용 총평지 · 난이도 근거", async () => {
    // 저장된 템플릿(영어 주소)의 테마가 뿌리 갈래로 — 수학과 같은 `.v3.v3-theme-*`
    const fetchMock = stubFetch(undefined, {
      ...DEFAULT_TEMPLATE,
      themeId: "sepia",
    });
    const d = detail();
    d.commentary = {
      state: "ready",
      overallComment: null,
      result: sheet(d) as unknown as Record<string, unknown>,
    };
    const { container } = render0(d);
    fireEvent.click(screen.getByRole("button", { name: "펼치기" }));
    await waitFor(() =>
      expect(container.querySelector(".v3.v3-theme-sepia")).toBeTruthy(),
    );
    expect(container.textContent).toContain("오늘 영어");
    expect(container.textContent).not.toContain("오늘수학");
    expect(container.textContent).toContain("AI 추정");
    expect(screen.getByRole("button", { name: /템플릿/ })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "블로그용 총평지" }),
    ).toBeTruthy();
    // 템플릿은 영어 주소에서 읽는다
    expect(fetchMock.mock.calls.map((c) => String(c[0]))).toContain(
      "/api/exam-analysis/english/p1/template",
    );
    expect(screen.queryByText(/이전 형식의 영어 총평/)).toBeNull();
    expect(screen.queryByText(/이전 근거로 만든 총평입니다/)).toBeNull();
  });

  it("옛 영어 보고서는 그대로 보이고 «새 총평지로» 안내 — 지우지 않는다", () => {
    stubFetch();
    const d = detail();
    d.commentary = {
      state: "ready",
      overallComment: null,
      result: storedDocument(d) as unknown as Record<string, unknown>,
    };
    render0(d);
    expect(screen.getByText(/이전 형식의 영어 총평입니다/)).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "글의 중심과 조건 쓰기를 함께 요구한 시험",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("columnheader", { name: "확인 상태" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "총평지 생성" })).toBeTruthy();
  });

  it("문항이 바뀌면 «이전 근거» 알림 · 준비가 안 되면 단추가 잠기고 까닭을 보인다", () => {
    stubFetch();
    const d = detail();
    d.commentary = {
      state: "ready",
      overallComment: null,
      result: storedDocument(d) as unknown as Record<string, unknown>,
    };
    d.analysis = {
      ...d.analysis!,
      totalPoints: 20,
      questions: d.analysis!.questions.map((x) => ({
        ...x,
        ai_comment: "바뀜",
      })),
    };
    render0(d);
    expect(screen.getByText(/이전 근거로 만든 총평입니다/)).toBeTruthy();
    expect(screen.getByText("총평지 생성 전 다음을 완성하세요:")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "총평지 생성" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it("총평지의 서명이 지금과 다르면 «이전 근거» 알림", () => {
    stubFetch();
    const d = detail();
    d.commentary = {
      state: "ready",
      overallComment: null,
      result: sheet(d, "옛 서명") as unknown as Record<string, unknown>,
    };
    render0(d);
    expect(screen.getByText(/이전 근거로 만든 총평입니다/)).toBeTruthy();
  });
});
