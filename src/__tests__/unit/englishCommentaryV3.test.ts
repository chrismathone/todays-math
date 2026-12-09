// 합성 시험지 · 가짜 저장소 · 가짜 AI — 운영 · 공유 DB 와 유료 API 에 닿지 않는다.
/**
 * 영어 총평지(V3) — 원장님 2026-12-09 «영어 총평도 수학급으로».
 * 지키는 것
 * - 수학 총평 길(메타 → V3)을 영어 판으로 부른다: 호출 두 번(수학과 같다) · 두 지시문에 영어 근거와 규칙 · V3 시스템의 영어 능력 다섯.
 * - 판이 없으면(수학) 지시문이 글자 그대로다.
 * - 거르기: 영어 주장 규칙에 걸린 문장(미확인 출처 · 비교 · 채점 기준 지어내기 · 원문 인용)을 뺀다 ·
 *   등급컷 · 정답률 · 비교 칸을 지운다 · 난이도 표 행마다 근거(교사 판단 · AI 추정) · 표지.
 * - 오케스트레이터: 판 없이 영어는 여전히 «지원하지 않음» · 판이 있으면 미리 만든 메타 · 주변 비교를 읽지 않는다.
 * - 실행: 실패하면 지난 총평지를 지우지 않는다 · 옛 분석 판은 AI 를 부르지 않는다.
 * - 저장된 행 읽기 · 목록 상태 · 재분석 옮기기.
 */
import { describe, expect, it, vi } from "vitest";

import { scriptedLlm } from "../helpers/examAnalysisFixture";
import {
  buildSystemPromptV3,
  CommentaryAgent,
} from "@/lib/exam-analysis/agents/commentary-agent";
import {
  runExtendedAnalysis,
  type ExtendedAnalysisStore,
  type StoredExtension,
} from "@/lib/exam-analysis/agents/orchestrator";
import {
  buildEnglishCommentaryContext,
  englishCommentaryListState,
  englishCommentarySignature,
  migrateEnglishCommentaryForReanalysis,
  type EnglishCommentaryInput,
} from "@/lib/exam-analysis/english/commentary";
import {
  buildEnglishV3Profile,
  ENGLISH_V3_STAMP_KEY,
  finalizeEnglishV3,
  readEnglishV3Commentary,
} from "@/lib/exam-analysis/english/commentary/v3";
import { runEnglishV3Commentary } from "@/lib/exam-analysis/english/commentary/v3Run";
import type { BasicAnalysisResult } from "@/lib/exam-analysis/types";

const q = (n: string, extra: Record<string, unknown> = {}) => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  question_type: "grammar",
  ability_domain: "form",
  points: 5,
  topic: "Lesson 1 The Power of Habit",
  ai_comment: "관계대명사를 고르는 문제입니다. 선행사를 먼저 찾으면 됩니다.",
  ...extra,
});

function questions() {
  return [
    q("1", {
      english_analysis: {
        source: {
          kind: "textbook",
          evidence: "시험지 머리말에 Lesson 1",
          verification: "printed",
        },
        choice_form: "single",
        option_language: "english",
      },
    }),
    q("2", {
      question_type: "reading",
      ability_domain: "main_idea",
      english_analysis: {
        source: {
          kind: "textbook",
          evidence: "AI 가 본문과 비슷하다고 봄",
          verification: "estimated",
        },
        choice_form: "choose_all",
        option_language: "korean",
      },
    }),
    q("서술형1", {
      question_format: "essay",
      question_type: "writing",
      ability_domain: "production",
      difficulty: "4",
      difficulty_reason: "조건 세 가지를 지키며 문장을 직접 써야 한다",
      points: 10,
      english_analysis: {
        writing_conditions: ["주어진 낱말을 모두 쓸 것", "8단어 이상"],
      },
    }),
  ];
}

function input(): EnglishCommentaryInput {
  return {
    examPaper: {
      id: "pE",
      title: "가람고 2026 1학기 중간 영어",
      schoolName: "가람고",
      grade: "고1",
      category: "공통영어1",
      examScope: {
        topics: ["Lesson 1 The Power of Habit"],
        examYear: 2026,
        examSemester: 1,
        examCategory: "MIDTERM",
      },
      examStats: null,
    },
    analysis: {
      id: "aE",
      questions: questions(),
      summary: {},
      totalPoints: 20,
    },
  };
}

const ctx = () => buildEnglishCommentaryContext(input());
const profile = () => buildEnglishV3Profile(ctx(), "sig-1");

function basic(): BasicAnalysisResult {
  return {
    exam_info: {
      total_questions: 3,
      total_points: 20,
      format_distribution: { objective: 2, short_answer: 0, essay: 1 },
    },
    summary: {
      difficulty_distribution: { "2": 2, "4": 1 },
      type_distribution: { grammar: 1, reading: 1, writing: 1 },
    },
    questions: questions(),
  } as unknown as BasicAnalysisResult;
}

const META = JSON.stringify({
  overall_comment:
    "이번 시험은 어법과 독해, 조건 영작을 고르게 묻습니다. 2번 지문은 교과서 본문에서 나왔습니다.",
  strength_areas: ["어법 문항은 기본 규칙을 확인합니다."],
  improvement_areas: [
    "작년 시험보다 서술형이 어려워졌습니다. 조건을 지키는 연습이 필요합니다.",
  ],
  notable_questions: [
    {
      question_number: "1",
      comment: "1번은 교과서 지문에서 나온 어법 문항입니다.",
    },
  ],
  teaching_recommendations: [],
  nearby_comparison: "인근 학교보다 어렵습니다.",
});
const V3 = JSON.stringify({
  blog_kicker: "시험 분석 · 가람고 고1",
  blog_headline: "조건 영작이 점수를 가르는 구조",
  blog_dek: "**서술형1**은 AI 추정 4단계로 요구가 높습니다.",
  grade_cuts: [{ grade: "1등급", score: 90 }],
  topic_performance: [
    { topic: "Lesson 1", question_count: 3, correct_rate: 0.5, label: "weak" },
  ],
  blog_qa: [
    {
      question: "서술형은 어떻게 채점되나요?",
      answer: [
        "부분 점수는 문장마다 2점씩 깎입니다.",
        "조건을 하나씩 확인하며 쓰는 연습이 필요합니다.",
      ],
    },
    {
      question: "Lesson 1 The Power of Habit 범위는 어떻게 공부하나요?",
      answer: ["Lv4 문항은 조건을 지키는 쓰기를 요구합니다."],
    },
  ],
  v4_difficulty_rows: [
    { question_number: "1", analysis_short: "관계대명사 고르기" },
    { question_number: "서술형1", analysis_short: "조건 영작" },
  ],
  v4_key_questions: [
    {
      question_number: "1",
      title: "1번 — 어법",
      body: "Students who study every day will succeed here. 선행사를 찾는 문항입니다.",
    },
  ],
  v4_previous_comparison: { headline: "작년 대비", body: "작년보다 어렵다." },
  pull_quote: {
    text: "조건을 지키는 쓰기가 핵심이다.",
    cite: "오늘 영어 AI 분석",
  },
});

describe("영어 판 지시문", () => {
  it("영어 다섯 능력 · 문항마다 고르는 꼴 · 선지 언어 · 난이도 근거 · 확인된 출처만", () => {
    const p = profile();
    for (const name of [
      "세부 정보 파악",
      "중심 내용 파악",
      "맥락·함축 추론",
      "언어 형식·어휘",
      "표현·쓰기",
    ])
      expect(p.promptBlock).toContain(name);
    expect(p.promptBlock).toContain('"고르는 꼴": "하나 고르기"');
    expect(p.promptBlock).toContain('"선지 언어": "한글 선지"');
    expect(p.promptBlock).toContain('"고르는 꼴": "있는 대로 모두"');
    expect(p.promptBlock).toContain('"난이도 근거": "AI 추정"');
    expect(p.promptBlock).toContain("주어진 낱말을 모두 쓸 것");
    // AI 추정 출처는 «미확인»으로만 실린다 — 추정 종류를 지시문에 주지 않는다
    expect(p.promptBlock).not.toContain("로 추정");
    expect(p.promptBlock).toMatch(/AI 가 추정한 출처는 말하지 않는다/);
    expect(p.promptBlock).toMatch(/시험지에 없는 채점 기준을 지어내지 않는다/);
    expect(p.enumRule).toContain("세부 정보 파악/중심 내용 파악");
  });

  it("판이 없으면(수학) V3 시스템 지시문은 글자 그대로다", () => {
    expect(buildSystemPromptV3("수학", null)).toBe(buildSystemPromptV3("수학"));
    expect(buildSystemPromptV3("수학")).not.toContain("영어 시험지");
    expect(buildSystemPromptV3("수학")).toContain(
      "계산력/이해력/문제해결력/추론력",
    );
    const en = buildSystemPromptV3("영어", profile());
    expect(en).not.toContain("계산력/이해력/문제해결력/추론력");
    expect(en).toContain("영어 시험지 — 위 규칙보다 우선한다");
  });
});

describe("CommentaryAgent + 영어 판", () => {
  it("호출은 수학과 같은 두 번(메타 110초 → V3 170초) · 두 지시문 모두 영어 근거 · 결과는 걸러져 표지가 붙는다", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { llm, complete } = scriptedLlm([META, V3]);
    const agent = new CommentaryAgent(llm);
    const out = (await agent.run({
      basicAnalysis: basic(),
      subject: "ENGLISH",
      commentaryProfile: profile(),
    })) as Record<string, unknown>;
    warn.mockRestore();
    expect(complete).toHaveBeenCalledTimes(2);
    const sent = complete.mock.calls.map(
      (c) =>
        (c as unknown[])[0] as {
          label: string;
          user: string;
          system?: string;
          timeoutMs: number;
        },
    );
    expect(sent.map((s) => s.label)).toEqual(["metadata", "v3-extension"]);
    expect(sent.map((s) => s.timeoutMs)).toEqual([110_000, 170_000]);
    for (const s of sent) expect(s.user).toContain("영어 시험지 근거");
    expect(sent[0]!.user).toContain(
      "세부 정보 파악/중심 내용 파악/맥락·함축 추론/언어 형식·어휘/표현·쓰기",
    );
    expect(sent[0]!.user).not.toContain("정확성/이해력/추론력/표현력");
    expect(sent[1]!.system).toContain("영어 시험지 — 위 규칙보다 우선한다");
    expect(agent.lastAiFailure).toBeNull();
    expect(out[ENGLISH_V3_STAMP_KEY]).toMatchObject({
      subject: "ENGLISH",
      inputSignature: "sig-1",
    });
    expect(out.blog_headline).toBe("조건 영작이 점수를 가르는 구조");
  });

  it("V3 가 실패하면 메타만으로 내지 않는다(실패는 실패 — 영어 규칙)", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { llm } = scriptedLlm([META, new Error("v3")]);
    const agent = new CommentaryAgent(llm);
    await agent.run({
      basicAnalysis: basic(),
      subject: "ENGLISH",
      commentaryProfile: profile(),
    });
    err.mockRestore();
    expect(agent.lastAiFailure).toBeTruthy();
  });
});

describe("거르기(finalize) — 영어 주장 규칙", () => {
  const run = () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const out = finalizeEnglishV3(ctx(), "sig-1", {
      ...JSON.parse(META),
      ...JSON.parse(V3),
      v4_difficulty_rows: [
        { question_number: "1", topic: "Lesson 1", difficulty: "2", points: 5 },
        {
          question_number: "서술형1",
          topic: "Lesson 1",
          difficulty: "4",
          points: 10,
        },
      ],
    });
    warn.mockRestore();
    return out as Record<string, never> & Record<string, unknown>;
  };

  it("미확인(AI 추정) 출처 · 비교 · 채점 기준 지어내기 · 원문 인용 문장은 빠지고, 나머지 문장은 남는다", () => {
    const out = run();
    expect(out.overall_comment).toBe(
      "이번 시험은 어법과 독해, 조건 영작을 고르게 묻습니다.",
    );
    // 1번은 시험지에 출처가 찍혀 있다(확인) — 교과서라 말해도 남는다
    expect(
      (out.notable_questions as Array<{ comment: string }>)[0]!.comment,
    ).toContain("교과서");
    expect(out.improvement_areas).toEqual(["조건을 지키는 연습이 필요합니다."]);
    const qa = out.blog_qa as Array<{ question: string; answer: string[] }>;
    expect(qa[0]!.answer).toEqual([
      "조건을 하나씩 확인하며 쓰는 연습이 필요합니다.",
    ]);
    // 기록된 범위 이름 · Lv 표지는 인용이 아니다
    expect(qa[1]!.question).toContain("Lesson 1 The Power of Habit");
    expect(qa[1]!.answer[0]).toContain("Lv4");
    const key = out.v4_key_questions as Array<{ body: string }>;
    expect(key[0]!.body).toBe("선행사를 찾는 문항입니다.");
    // **굵게** 는 남는다
    expect(out.blog_dek).toContain("**서술형1**");
    const stamp = out[ENGLISH_V3_STAMP_KEY] as { removed: number };
    // 총평 둘째 문장 · 보완 첫 문장(작년 비교) · Q&A 첫 답(채점 지어내기) · 핵심 문항 첫 문장(원문 인용)
    expect(stamp.removed).toBe(4);
  });

  it("등급컷 · 정답률 · 주변 · 이전 시험 비교 칸은 지운다 · 난이도 표 행마다 근거", () => {
    const out = run();
    for (const k of [
      "grade_cuts",
      "topic_performance",
      "nearby_comparison",
      "v4_previous_comparison",
    ])
      expect(out).not.toHaveProperty(k);
    expect(
      (out.v4_difficulty_rows as Array<{ difficulty_basis?: string }>).map(
        (r) => r.difficulty_basis,
      ),
    ).toEqual(["AI 추정", "AI 추정"]);
  });
});

function memoryStore(
  subject: string,
  extensions: Record<string, StoredExtension> = {},
) {
  const rows = new Map(Object.entries(extensions));
  const store: ExtendedAnalysisStore = {
    loadAnalysis: vi.fn(async () => ({
      questions: questions(),
      summary: basic().summary,
      totalQuestions: 3,
      totalPoints: 20,
      subject,
      examStats: null,
    })),
    findExtension: vi.fn(async (_id: string, t: string) => rows.get(t) ?? null),
    saveExtension: vi.fn(async (_id: string, t: string, row) => {
      rows.set(t, { result: row.result, errorMessage: row.errorMessage });
    }),
  };
  return { store, rows };
}

describe("오케스트레이터 — 과목 판", () => {
  it("판 없이 온 영어 시험지는 여전히 «지원하지 않음»(부르지도 저장하지도 않는다)", async () => {
    const { store } = memoryStore("ENGLISH");
    const { llm, complete } = scriptedLlm([]);
    const out = await runExtendedAnalysis(
      { analysisId: "aE", agentTypes: ["commentary"] },
      { llm, store },
    );
    expect(out[0]).toMatchObject({
      status: "failed",
      code: "unsupported_subject",
    });
    expect(complete).not.toHaveBeenCalled();
  });

  it("판이 있어도 총평 밖의 에이전트는 열지 않는다", async () => {
    const { store } = memoryStore("ENGLISH");
    const { llm, complete } = scriptedLlm([]);
    const out = await runExtendedAnalysis(
      { analysisId: "aE", agentTypes: ["commentary", "weakness"] },
      { llm, store, subjectProfile: profile() },
    );
    expect(out.every((r) => r.code === "unsupported_subject")).toBe(true);
    expect(complete).not.toHaveBeenCalled();
  });

  it("판이 있으면 미리 만든 메타 · 주변 비교를 읽지 않고 두 번 부른다 · 표지가 저장된다", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { store, rows } = memoryStore("ENGLISH", {
      metadata: {
        result: { isReady: true, overall_comment: "옛 메타" },
        errorMessage: null,
      },
    });
    const findNearby = vi.fn();
    const { llm, complete } = scriptedLlm([META, V3]);
    const out = await runExtendedAnalysis(
      {
        analysisId: "aE",
        agentTypes: ["commentary"],
        forceRegenerate: true,
      },
      { llm, store, findNearby, subjectProfile: profile() },
    );
    warn.mockRestore();
    expect(out[0]!.status).toBe("completed");
    expect(complete).toHaveBeenCalledTimes(2);
    expect(findNearby).not.toHaveBeenCalled();
    const saved = rows.get("commentary")!;
    expect(saved.errorMessage).toBeNull();
    expect(readEnglishV3Commentary(saved.result)).not.toBeNull();
  });
});

describe("실행 — runEnglishV3Commentary", () => {
  const previous = {
    overall_comment: "지난 총평",
    [ENGLISH_V3_STAMP_KEY]: { subject: "ENGLISH", inputSignature: "지난 서명" },
  };

  it("🔴 AI 가 실패하면 지난 총평지를 지우지 않는다 · 실패로 돌려준다", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { store, rows } = memoryStore("ENGLISH", {
      commentary: { result: previous, errorMessage: null },
    });
    const { llm } = scriptedLlm([new Error("메타 실패")]);
    const out = await runEnglishV3Commentary(
      {
        input: input(),
        modelVersion: "x / prompt en-v1.6.0",
        userId: "u1",
        forceRegenerate: true,
      },
      { llm, store },
    );
    err.mockRestore();
    expect(out.code).toBe("done");
    if (out.code !== "done") return;
    expect(out.data[0]).toMatchObject({ status: "failed", result: null });
    expect(rows.get("commentary")!.result).toEqual(previous);
    expect(rows.get("commentary")!.errorMessage).toBeTruthy();
  });

  it("옛 분석 판 · 준비 안 된 시험지는 AI 를 부르지 않는다", async () => {
    const { store } = memoryStore("ENGLISH");
    const { llm, complete } = scriptedLlm([]);
    const stale = await runEnglishV3Commentary(
      { input: input(), modelVersion: "x / prompt en-v1.0.0", userId: "u1" },
      { llm, store },
    );
    expect(stale.code).toBe("not_ready");
    const broken = input();
    broken.analysis.totalPoints = 99;
    const notReady = await runEnglishV3Commentary(
      { input: broken, modelVersion: "x / prompt en-v1.6.0", userId: "u1" },
      { llm, store },
    );
    expect(notReady.code).toBe("not_ready");
    expect(complete).not.toHaveBeenCalled();
  });

  it("다시 만들기에 성공하면 같은 칸이 새 총평지가 된다 · 서명은 지금 입력의 서명", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { store, rows } = memoryStore("ENGLISH", {
      commentary: { result: previous, errorMessage: null },
    });
    const { llm } = scriptedLlm([META, V3]);
    const out = await runEnglishV3Commentary(
      {
        input: input(),
        modelVersion: "x / prompt en-v1.6.0",
        userId: "u1",
        forceRegenerate: true,
      },
      { llm, store },
    );
    warn.mockRestore();
    expect(out.code === "done" && out.data[0]!.status).toBe("completed");
    const saved = rows.get("commentary")!.result as Record<string, unknown>;
    expect(saved.overall_comment).not.toBe("지난 총평");
    expect(
      (saved[ENGLISH_V3_STAMP_KEY] as { inputSignature: string })
        .inputSignature,
    ).toBe(englishCommentarySignature(ctx()));
  });
});

describe("저장된 행 읽기 · 목록 · 재분석 옮기기", () => {
  const sheet = {
    overall_comment: "총평",
    [ENGLISH_V3_STAMP_KEY]: { subject: "ENGLISH", inputSignature: "s" },
  };
  it("표지가 있어야 영어 총평지 — 수학 꼴은 아니다", () => {
    expect(readEnglishV3Commentary(sheet)).not.toBeNull();
    expect(readEnglishV3Commentary({ overall_comment: "수학 꼴" })).toBeNull();
  });
  it("목록: 총평지는 «있음» · 첫머리 · 실패 기록이면 «실패»(행은 실린다)", () => {
    expect(
      englishCommentaryListState({ result: sheet, errorMessage: null }),
    ).toMatchObject({ state: "ready", overallComment: "총평", result: sheet });
    expect(
      englishCommentaryListState({ result: sheet, errorMessage: "x" }),
    ).toMatchObject({ state: "failed", result: sheet });
    // 표지 없는 행은 «없음» — 행은 실린다
    expect(
      englishCommentaryListState({
        result: { overall_comment: "수학 꼴" },
        errorMessage: null,
      }),
    ).toMatchObject({ state: "none", overallComment: null });
    expect(englishCommentaryListState(null)).toMatchObject({ state: "none" });
  });
  it("재분석: 총평지만 옮긴다(옮긴 표시) · 표지 없는 행은 옮기지 않는다", () => {
    expect(
      migrateEnglishCommentaryForReanalysis({ overall_comment: "x" }, "old"),
    ).toBeNull();
    const moved = migrateEnglishCommentaryForReanalysis(
      sheet,
      "old",
      new Date("2026-12-09T00:00:00Z"),
    ) as Record<string, unknown>;
    expect(readEnglishV3Commentary(moved)).not.toBeNull();
    expect(moved.migratedFrom).toEqual({
      analysisId: "old",
      at: "2026-12-09T00:00:00.000Z",
    });
  });
});
