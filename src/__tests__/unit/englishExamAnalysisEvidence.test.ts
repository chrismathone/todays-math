/**
 * 영어 기출분석 §6.4(2026-12-08) — 출처 «AI 추정» · EBS · 세부 유형 보강 · 영어 능력 다섯 · 근거 저장 검증 · 지시문 판.
 * 계획 문서 `docs/planning/english-exam-analysis-20261208.md` §6.4 · 원장님 «영어와 수학의 능력/유형이 요구하는 표현치가 각각 다르므로».
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  get db() {
    throw new Error("no db in unit test");
  },
}));

import {
  ENGLISH_ABILITY_DOMAIN_LABELS,
  ENGLISH_ABILITY_KEYS,
  ENGLISH_PROMPT_VERSION,
} from "@/lib/exam-analysis/english/constants";
import { EnglishExamPromptBuilder } from "@/lib/exam-analysis/english/prompt-builder";
import {
  CHOICE_FORM_LABELS,
  OPTION_LANGUAGE_LABELS,
  buildEnglishEvidenceBreakdown,
  isConfirmedSource,
  parseEnglishQuestionAnalysisFromAI,
  readEnglishQuestionAnalysis,
  SOURCE_LABELS,
  SUBTYPE_LABELS,
  VERIFICATION_LABELS,
} from "@/lib/exam-analysis/english/question-evidence";
import {
  englishQuestionAnalysisSchema,
  validateEnglishSubquestionPoints,
} from "@/lib/exam-analysis/english/question-evidence-schema";
import { isStalePromptVersion } from "@/lib/exam-analysis/shared/constants";
import {
  abilityDomainLabel,
  normalizeAbilityDomain,
} from "@/lib/exam-analysis/shared/subject";
import type { AnalyzedQuestion, ExamContext } from "@/lib/exam-analysis/types";

const context = (over: Partial<ExamContext> = {}): ExamContext => ({
  subject: "ENGLISH",
  grade_level: "고1",
  unit: null,
  category: null,
  exam_scope: null,
  paper_type: "blank",
  has_essay: true,
  exam_year: 2026,
  exam_semester: 1,
  exam_category: "MIDTERM",
  ...over,
});

describe("출처 «AI 추정»(estimated) · EBS", () => {
  it("확인 값에 «AI 추정», 출처 갈래에 «EBS 연계 교재»가 있다", () => {
    expect(VERIFICATION_LABELS.estimated).toBe("AI 추정");
    expect(SOURCE_LABELS.ebs).toBe("EBS 연계 교재");
  });

  it("🔴 AI 경로가 estimated 를 미확인으로 지우지 않는다 — 대신 책 이름 · 위치는 비운다(지어내지 않는다)", () => {
    const a = parseEnglishQuestionAnalysisFromAI({
      source: {
        kind: "textbook",
        title: "지어낸 책",
        location: "Lesson 3",
        evidence: "출제 레슨 Lesson 3 본문 소재(환경)와 맞음",
        verification: "estimated",
      },
    });
    expect(a.source).toEqual({
      kind: "textbook",
      title: null,
      location: null,
      evidence: "출제 레슨 Lesson 3 본문 소재(환경)와 맞음",
      verification: "estimated",
    });
  });

  it("printed 는 그대로 · 교사 확인(teacher_verified)을 AI 가 내면 미확인", () => {
    const printed = parseEnglishQuestionAnalysisFromAI({
      source: {
        kind: "mock",
        title: "2025 6월 학력평가",
        location: "31번",
        evidence: "문항 아래 출처 표기",
        verification: "printed",
      },
    });
    expect(printed.source).toMatchObject({
      verification: "printed",
      title: "2025 6월 학력평가",
      location: "31번",
    });
    const teacher = parseEnglishQuestionAnalysisFromAI({
      source: {
        kind: "textbook",
        evidence: "x",
        verification: "teacher_verified",
      },
    });
    expect(teacher.source.verification).toBe("unverified");
  });

  it("근거 없는 AI 추정은 미확인 · 교사 확인은 근거 없이도 남는다", () => {
    expect(
      readEnglishQuestionAnalysis({
        source: { kind: "external", verification: "estimated" },
      }).source.verification,
    ).toBe("unverified");
    expect(
      readEnglishQuestionAnalysis({
        source: { kind: "workbook", verification: "teacher_verified" },
      }).source.verification,
    ).toBe("teacher_verified");
  });

  it("🔴 출처 집계 — AI 추정은 «미확인»으로 센다(원장님 2026-12-08 · 저장값은 그대로) · 갈래마다 확인 상태를 센다", () => {
    const qq = (n: number, source: unknown, points = 4) =>
      ({
        question_number: n,
        points,
        english_analysis: { source },
      }) as unknown as AnalyzedQuestion;
    const { groups } = buildEnglishEvidenceBreakdown(
      [
        qq(1, { kind: "textbook", evidence: "인쇄", verification: "printed" }),
        qq(2, {
          kind: "textbook",
          evidence: "소재",
          verification: "estimated",
        }),
        qq(3, { kind: "ebs", evidence: "인쇄", verification: "printed" }),
        qq(4, { kind: "unknown" }),
      ],
      "source",
      null,
    );
    const textbook = groups.find((g) => g.label === "교과서")!;
    expect(textbook.count).toBe(1);
    expect(textbook.verifications).toEqual({ printed: 1 });
    expect(groups.find((g) => g.label === "EBS 연계 교재")!.count).toBe(1);
    const unknown = groups.find((g) => g.label === "미확인")!;
    expect(unknown.questions).toEqual(["2", "4"]);
    expect(unknown.verifications).toEqual({ unverified: 2 });
  });

  it("확인된 출처는 시험지 명시 · 교사 확인뿐 — AI 추정 · 미확인 · 갈래 모름은 아니다", () => {
    expect(
      isConfirmedSource({ kind: "textbook", verification: "printed" }),
    ).toBe(true);
    expect(
      isConfirmedSource({ kind: "workbook", verification: "teacher_verified" }),
    ).toBe(true);
    expect(
      isConfirmedSource({ kind: "textbook", verification: "estimated" }),
    ).toBe(false);
    expect(
      isConfirmedSource({ kind: "external", verification: "unverified" }),
    ).toBe(false);
    expect(
      isConfirmedSource({ kind: "unknown", verification: "printed" }),
    ).toBe(false);
  });
});

describe("세부 유형 보강", () => {
  it("목적·심경·분위기 · 도표 · 문장 전환", () => {
    expect(SUBTYPE_LABELS.purpose_mood).toBe("목적·심경·분위기");
    expect(SUBTYPE_LABELS.chart).toBe("도표");
    expect(SUBTYPE_LABELS.sentence_transform).toBe("문장 전환");
  });
});

describe("지시문 판 · 지시문의 출처 · 세부 유형 · 능력", () => {
  const prompt = () =>
    EnglishExamPromptBuilder.build(context()).combined_prompt;

  it("판이 올랐다 — en-v1.5.0 분석은 옛 판", () => {
    expect(ENGLISH_PROMPT_VERSION).toBe("en-v1.6.0");
    expect(
      isStalePromptVersion("claude-sonnet-5-5 / prompt en-v1.5.0", "ENGLISH"),
    ).toBe(true);
    expect(
      isStalePromptVersion(
        `claude-sonnet-5-5 / prompt ${ENGLISH_PROMPT_VERSION}`,
        "ENGLISH",
      ),
    ).toBe(false);
  });

  it("인쇄가 없으면 출제 레슨 · 범위 밖 글로 estimated — 모의고사 연 · 월 · 번호 · 책 이름은 인쇄됐을 때만", () => {
    const p = prompt();
    expect(p).toContain("verification=estimated");
    expect(p).toContain("교과서 출제 레슨");
    expect(p).toMatch(/estimated[^\n]*title[^\n]*location[^\n]*null/);
    expect(p).toContain('"ebs"');
    expect(p).toContain('"purpose_mood"');
    expect(p).toContain('"sentence_transform"');
  });

  it("능력은 영어 다섯 — 수학 본뜬 넷(accuracy …)은 지시문에 없다", () => {
    const p = prompt();
    expect(p).toContain("detail | main_idea | inference | form | production");
    expect(p).not.toContain('"accuracy"');
    expect(p).not.toContain("accuracy | understanding");
  });
});

describe("영어 능력 축 — 다섯(수능 영어 행동영역)", () => {
  it("키 · 이름", () => {
    expect([...ENGLISH_ABILITY_KEYS]).toEqual([
      "detail",
      "main_idea",
      "inference",
      "form",
      "production",
    ]);
    expect(ENGLISH_ABILITY_DOMAIN_LABELS).toEqual({
      detail: "세부 정보 파악",
      main_idea: "중심 내용 파악",
      inference: "맥락·함축 추론",
      form: "언어 형식·어휘",
      production: "표현·쓰기",
    });
  });

  it("옛 키는 새 키로 읽는다 · 새 키는 그대로", () => {
    expect(normalizeAbilityDomain("ENGLISH", "accuracy")).toBe("form");
    expect(normalizeAbilityDomain("ENGLISH", "UNDERSTANDING")).toBe("detail");
    expect(normalizeAbilityDomain("ENGLISH", "reasoning")).toBe("inference");
    expect(normalizeAbilityDomain("ENGLISH", "expression")).toBe("production");
    expect(normalizeAbilityDomain("ENGLISH", "main_idea")).toBe("main_idea");
    expect(normalizeAbilityDomain("ENGLISH", "MAIN-IDEA")).toBe("main_idea");
    expect(normalizeAbilityDomain("ENGLISH", null, "grammar")).toBe("form");
    expect(normalizeAbilityDomain("ENGLISH", null, "writing")).toBe(
      "production",
    );
    expect(abilityDomainLabel("understanding", "ENGLISH")).toBe(
      "세부 정보 파악",
    );
  });

  it("🔴 수학 능력 정규화는 그대로", () => {
    expect(normalizeAbilityDomain("MATH", "understanding")).toBe(
      "understanding",
    );
    expect(normalizeAbilityDomain("MATH", "reasoning")).toBe("reasoning");
    expect(normalizeAbilityDomain("MATH", "calculation")).toBe("calculation");
    expect(abilityDomainLabel("understanding", "MATH")).toBe("이해력");
  });
});

describe("문항 근거 저장 검증(mathlab `question-evidence-schema` + estimated · 교사 확인)", () => {
  const valid = () => readEnglishQuestionAnalysis(null);

  it("빈 기록 · 교사 확인(근거 없이)은 통과 · 시험지 명시 · AI 추정은 근거가 있어야", () => {
    expect(englishQuestionAnalysisSchema.safeParse(valid()).success).toBe(true);
    const teacher = valid();
    teacher.source = {
      ...teacher.source,
      kind: "workbook",
      verification: "teacher_verified",
    };
    expect(englishQuestionAnalysisSchema.safeParse(teacher).success).toBe(true);
    const printed = valid();
    printed.source = {
      ...printed.source,
      kind: "mock",
      verification: "printed",
    };
    expect(englishQuestionAnalysisSchema.safeParse(printed).success).toBe(
      false,
    );
  });

  it("모르는 칸 · 채점 기준만 있고 출처 없음은 거절", () => {
    expect(
      englishQuestionAnalysisSchema.safeParse({ ...valid(), extra: 1 }).success,
    ).toBe(false);
    expect(
      englishQuestionAnalysisSchema.safeParse({
        ...valid(),
        scoring_criteria: "부분점수 2점",
      }).success,
    ).toBe(false);
  });

  it("소문항 배점 합계는 문항 배점과 맞아야", () => {
    expect(
      validateEnglishSubquestionPoints([{ points: 2 }, { points: 2 }], 5),
    ).toBe("소문항 배점 합계가 문항 배점과 일치해야 합니다");
    expect(
      validateEnglishSubquestionPoints([{ points: 2 }, { points: 3 }], 5),
    ).toBeNull();
    expect(
      validateEnglishSubquestionPoints([{ points: 2 }, { points: null }], 5),
    ).toBeNull();
  });
});

describe("§6.5 — 객관식 고르는 꼴 · 선지 언어(시험지만으로 판정)", () => {
  it("값 · 이름 · 모르는 값은 null · 옛 기록에는 칸이 null", () => {
    expect(Object.keys(CHOICE_FORM_LABELS)).toEqual([
      "single",
      "choose_n",
      "choose_all",
      "combination",
      "count",
      "matching",
    ]);
    expect(Object.keys(OPTION_LANGUAGE_LABELS)).toEqual([
      "english",
      "korean",
      "mixed",
    ]);
    const a = parseEnglishQuestionAnalysisFromAI({
      choice_form: "combination",
      option_language: "korean",
    });
    expect(a).toMatchObject({
      choice_form: "combination",
      option_language: "korean",
    });
    expect(
      readEnglishQuestionAnalysis({ choice_form: "many", option_language: 1 }),
    ).toMatchObject({ choice_form: null, option_language: null });
  });

  it("저장 검증은 두 칸을 받고 · 옛 화면이 칸 없이 보내도 받는다", () => {
    const base = readEnglishQuestionAnalysis(null);
    expect(
      englishQuestionAnalysisSchema.safeParse({
        ...base,
        choice_form: "count",
        option_language: "mixed",
      }).success,
    ).toBe(true);
    const old: Record<string, unknown> = { ...base };
    delete old.choice_form;
    delete old.option_language;
    expect(englishQuestionAnalysisSchema.safeParse(old).success).toBe(true);
    expect(
      englishQuestionAnalysisSchema.safeParse({ ...base, choice_form: "x" })
        .success,
    ).toBe(false);
  });

  it("지시문에 두 칸과 «시험지에 보이는 대로만»", () => {
    const p = EnglishExamPromptBuilder.build(context()).combined_prompt;
    expect(p).toContain("choice_form");
    expect(p).toContain('"combination"');
    expect(p).toContain("option_language");
    expect(p).toContain("시험지에 보이는 대로만");
  });
});
