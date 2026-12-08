// @vitest-environment node
/**
 * 오늘 영어 «기출분석» 3단계 «학습 대책»(2026-12-08)의 계산 — mathlab 그대로 옮긴 것(팩 · 추출 · 단원 · 수준 전략)과
 * 오늘의수학에서 더한 것(공부법 규칙 · 서술형 대비 · 이 시험의 성격 · 능력 축 문항 번호 · 바꿔 쓴 말).
 * AI 는 가짜만 쓴다(유료 API 호출 금지). 문항은 지어낸 것이다.
 */
import { describe, expect, it, vi } from "vitest";

import { buildAbilityBreakdown } from "@/lib/exam-analysis/shared/ability-breakdown";
import { ENGLISH_TOPICS } from "@/lib/exam-analysis/english/prompt-config";
import { SUBTYPE_LABELS } from "@/lib/exam-analysis/english/question-evidence";
import { ENGLISH_STUDY_RULES } from "@/lib/exam-analysis/english/study/data/studyRules";
import {
  buildEnglishStudyPrompt,
  extractEnglishStudyFromExam,
} from "@/lib/exam-analysis/english/study/extract";
import {
  buildEnglishStudyFromQuestions,
  ENGLISH_STUDY_PACK_VERSION,
  isCurrentEnglishStudyPack,
  parseEnglishStudyResult,
  splitEnglishTraps,
} from "@/lib/exam-analysis/english/study/pack";
import {
  buildEnglishEssayPrep,
  buildEnglishExamProfile,
  buildEnglishRequirements,
} from "@/lib/exam-analysis/english/study/requirements";
import {
  allEnglishCurriculumKeywords,
  buildEnglishTopicStrategies,
  englishLevelStrategiesFor,
  englishTopicLeaf,
  matchEnglishStrategy,
  SUBTYPE_KEYWORDS,
  TOPIC_ALIASES,
} from "@/lib/exam-analysis/english/study/strategy";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

const ev = (over: Record<string, unknown> = {}) => ({
  source: { kind: "unknown", verification: "unverified" },
  ...over,
});
const q = (
  n: number | string,
  extra: Partial<AnalyzedQuestion> & Record<string, unknown> = {},
): AnalyzedQuestion =>
  ({
    question_number: n,
    question_format: "objective",
    difficulty: "2",
    difficulty_reason: null,
    question_type: "reading",
    ability_domain: "detail",
    points: 5,
    topic: "고1 영어 > 독해 > 빈칸 추론 (단어·구)",
    ai_comment: `${n}번 소견`,
    confidence: 0.9,
    confidence_reason: null,
    is_correct: null,
    student_answer: null,
    earned_points: null,
    error_type: null,
    ...extra,
  }) as AnalyzedQuestion;

describe("단어 · 구문 팩 — 문항 경로", () => {
  it("문항 번호를 근거로 싣고, 한 문항 안의 중복은 한 번만 센다 · 판 번호를 찍는다", () => {
    const pack = buildEnglishStudyFromQuestions([
      q(1, {
        key_vocab: [
          { word: "however", meaning: "그러나" },
          { word: "However", meaning: null },
        ],
      }),
      q(2, {
        difficulty: "5",
        key_vocab: [{ word: "however", meaning: null }],
        key_structures: [{ pattern: "so ~ that", meaning: "너무 ~해서" }],
      }),
      q(3, { key_vocab: [{ word: "빈칸 추론", meaning: null }] }),
    ])!;
    expect(pack.source).toBe("questions");
    expect(pack.version).toBe(ENGLISH_STUDY_PACK_VERSION);
    expect(isCurrentEnglishStudyPack(pack)).toBe(true);
    expect(pack.vocab).toEqual([
      {
        word: "however",
        meaning: "그러나",
        count: 2,
        trap: true,
        questions: ["1", "2"],
        original: null,
      },
    ]);
    expect(pack.structures[0]).toMatchObject({
      pattern: "so ~ that",
      questions: ["2"],
      trap: true,
    });
  });

  it("옛 판(es-v1.1.0)은 지금 판이 아니다", () => {
    const old = parseEnglishStudyResult({
      vocab: [{ word: "decline", count: 1 }],
      structures: [],
      version: "es-v1.1.0",
    });
    expect(isCurrentEnglishStudyPack(old)).toBe(false);
  });
});

describe("단어 · 구문 팩 — 시험지 경로(AI 가짜)", () => {
  const usage = {
    inputTokens: 10,
    outputTokens: 5,
    cacheReadInputTokens: 0,
    cacheCreationInputTokens: 0,
  };
  it("지시문에 문항 번호 · 바꿔 쓴 말 칸이 있고, 분석에 없는 번호는 버린다 · 원래 표현 짝을 받는다 · 사용량을 모은다", async () => {
    const questions = [q(3), q("서술형1", { question_format: "essay" })];
    const call = vi.fn(async () => ({
      text: JSON.stringify({
        vocab: [
          {
            word: "decrease",
            meaning: "줄다",
            count: 2,
            trap: false,
            questions: ["3", "99"],
            original: "decline",
          },
          { word: "abandon", meaning: "버리다", count: "3회", questions: [] },
        ],
        structures: [
          {
            pattern: "not only ~ but also",
            count: 1,
            trap: true,
            questions: ["서술형1"],
            original: "not only ~ but also",
          },
        ],
      }),
      usage,
      costNanoUsd: 7,
    }));
    const calls: { usage: typeof usage; costNanoUsd: number | null }[] = [];
    const pack = await extractEnglishStudyFromExam({
      files: [{ mime: "application/pdf", data: "JVBERi0=" }],
      questions,
      grade: "고1",
      call,
      calls,
    });
    expect(call).toHaveBeenCalledTimes(1);
    const sent = (call.mock.calls[0] as unknown[])[0] as {
      prompt: string;
      effort: string;
    };
    expect(sent.prompt).toContain("문항 번호(questions)");
    expect(sent.prompt).toContain("바꿔 쓴 말(original)");
    expect(sent.effort).toBe("low");
    expect(calls).toHaveLength(1);
    expect(pack.source).toBe("exam");
    const decrease = pack.vocab.find((v) => v.word === "decrease")!;
    expect(decrease.questions).toEqual(["3"]);
    expect(decrease.original).toBe("decline");
    expect(pack.vocab.find((v) => v.word === "abandon")!.count).toBe(3);
    // 자기 자신과 같은 «원래 표현»은 짝이 아니다
    expect(pack.structures[0]!.original).toBeNull();
    const traps = splitEnglishTraps(pack);
    expect(traps.paraphrased.map((t) => t.text)).toEqual(["decrease"]);
    expect(traps.others.map((t) => t.text)).toEqual(["not only ~ but also"]);
  });

  it("뽑은 것이 없으면 실패를 던진다(문구는 사용자용)", async () => {
    const call = vi.fn(async () => ({
      text: '{"vocab":[],"structures":[]}',
      usage,
      costNanoUsd: null,
    }));
    await expect(
      extractEnglishStudyFromExam({
        files: [],
        questions: [q(1)],
        call,
        calls: [],
      }),
    ).rejects.toThrow("시험지에서 단어·구문을 찾지 못했습니다");
  });

  it("지시문은 학년을 넣고 문항 힌트를 싣는다", () => {
    const p = buildEnglishStudyPrompt([q(7)], "고2");
    expect(p).toContain("한국 고2 영어 내신");
    expect(p).toContain("7 독해 난이도2");
  });
});

describe("단원별 학습 전략 — 우리 단원표 · 세부 유형에 맞춤", () => {
  const leaves = new Set<string>();
  for (const [g, areas] of Object.entries(ENGLISH_TOPICS))
    for (const [a, items] of Object.entries(areas))
      for (const it of items)
        leaves.add(englishTopicLeaf(`${g} 영어 > ${a} > ${it}`));
  const keywords = allEnglishCurriculumKeywords();

  it("별칭 표의 열쇠는 우리 단원표에 있는 소단원 · 값은 교육과정 키워드 글자 그대로", () => {
    for (const [leaf, kw] of Object.entries(TOPIC_ALIASES)) {
      expect(leaves.has(leaf), leaf).toBe(true);
      if (kw) expect(keywords.has(kw), kw).toBe(true);
    }
  });

  it("세부 유형 표는 갈래 전부(새 셋 포함)를 적고, 값은 교육과정 키워드 — 새 셋은 전략 없음", () => {
    expect(Object.keys(SUBTYPE_KEYWORDS).sort()).toEqual(
      Object.keys(SUBTYPE_LABELS).sort(),
    );
    for (const kw of Object.values(SUBTYPE_KEYWORDS))
      if (kw) expect(keywords.has(kw), kw).toBe(true);
    expect(SUBTYPE_KEYWORDS.purpose_mood).toBeNull();
    expect(SUBTYPE_KEYWORDS.chart).toBeNull();
    expect(SUBTYPE_KEYWORDS.sentence_transform).toBeNull();
  });

  it("원본이 틀리게 잇던 단원은 막고, 못 잇던 단원은 잇는다", () => {
    expect(matchEnglishStrategy("중1 영어 > 문법 > 의문문")?.unit).toBe(
      "의문사",
    );
    expect(matchEnglishStrategy("중1 영어 > 문법 > 비인칭 주어 it")).toBeNull();
    expect(matchEnglishStrategy("중1 영어 > 문법 > 형용사, 부사")).toBeNull();
    expect(matchEnglishStrategy("고1 영어 > 독해 > 글의 구조")?.unit).toBe(
      "글의 순서/문장 삽입",
    );
    expect(
      matchEnglishStrategy("고1 영어 > 문법 > 형용사절 (관계대명사 심화)")
        ?.unit,
    ).toBe("관계대명사");
    expect(matchEnglishStrategy("고1 영어 > 독해 > 세부 정보 파악")).toBeNull();
  });

  it("단원으로 못 맞추면 세부 유형으로 · 그래도 없으면 문장을 만들지 않는다", () => {
    const groups = buildEnglishTopicStrategies([
      q(1, {
        topic: "고1 영어 > 독해 > 세부 정보 파악",
        english_analysis: ev({ subtype: "insertion" }) as never,
      }),
      q(2, {
        topic: "고1 영어 > 독해 > 주제·요지",
        english_analysis: ev({ subtype: "purpose_mood" }) as never,
      }),
    ]);
    const detail = groups.find((g) => g.leaf === "세부 정보 파악")!;
    expect(detail.strategies.length).toBeGreaterThan(0);
    expect(detail.via).toContain("세부 유형");
    expect(detail.numbers).toEqual(["1"]);
    const main = groups.find((g) => g.leaf === "주제·요지")!;
    expect(main.strategies).toEqual([]);
    expect(main.unit).toBeNull();
  });
});

describe("수준별 학습 전략 — 원본 그대로(고등만)", () => {
  it("중학은 빈 배열 · 고등은 세 단계 · 교재 이름 그대로 · 느낌표는 화면에서 걷는다", () => {
    expect(englishLevelStrategiesFor("중3")).toEqual([]);
    const lv = englishLevelStrategiesFor("고1");
    expect(lv.map((l) => l.level)).toEqual(["하위권", "중위권", "상위권"]);
    expect(lv[1]!.recommendedBooks).toContain("수능특강 영어");
    for (const l of lv) expect(l.keyPrinciple).not.toContain("!");
    // 조사로 확인된 하위권 문장은 원본 항목 뒤에 덧붙는다
    expect(lv[0]!.coreStrategies.at(-1)).toBe(
      "서술형은 비우지 말고 주어와 동사라도 쓰세요.",
    );
    expect(lv[2]!.coreStrategies).not.toContain(
      "서술형은 비우지 말고 주어와 동사라도 쓰세요.",
    );
  });
});

describe("이 시험이 요구한 것 → 공부법", () => {
  const textbook = (n: number, extra: Record<string, unknown> = {}) =>
    q(n, {
      english_analysis: ev({
        source: {
          kind: "textbook",
          evidence: "레슨 2 본문",
          verification: "printed",
        },
        ...extra,
      }) as never,
    });

  it("교과서 비중 · 조건 영작 · 서술형 감점 — 근거 번호 · 배점 · 비율과 함께, 배점 큰 순 · 공부법은 셋까지", () => {
    const qs = [
      textbook(1),
      textbook(2),
      textbook(3),
      q(4),
      q("서술형1", {
        question_format: "essay",
        points: 10,
        english_analysis: ev({
          subtype: "conditional_writing",
          writing_conditions: ["8단어 이상"],
        }) as never,
      }),
    ];
    const req = buildEnglishRequirements(qs);
    expect(req.map((r) => r.id)).toEqual([
      "textbook-heavy",
      "conditional-writing",
      "essay-deduction",
    ]);
    expect(req[0]).toMatchObject({
      numbers: ["1", "2", "3"],
      points: 15,
      pointsPercent: 50,
      countPercent: 60,
      fact: "교과서 본문 출제",
      evidenceCount: 14,
    });
    expect(req[0]!.actions).toHaveLength(3);
    expect(req[1]!.numbers).toEqual(["서술형1"]);
  });

  it("맞는 규칙이 없으면 빈 배열 — 문장을 지어내지 않는다", () => {
    expect(buildEnglishRequirements([q(1), q(2)])).toEqual([]);
  });

  it("«미확인» 출처는 세지 않는다 · 선지 언어 비율의 분모는 그 칸을 아는 문항", () => {
    const unverified = q(1, {
      english_analysis: ev({
        source: { kind: "textbook", verification: "unverified" },
      }) as never,
    });
    expect(buildEnglishRequirements([unverified])).toEqual([]);
    // 🔴 AI 추정도 세지 않는다(원장님 2026-12-08 «교과서를 전부 넣지 않는 이상 다 이렇게 나올 거 같네»)
    const estimated = (n: number) =>
      q(n, {
        english_analysis: ev({
          source: {
            kind: "textbook",
            evidence: "레슨 2 본문",
            verification: "estimated",
          },
        }) as never,
      });
    expect(
      buildEnglishRequirements([estimated(1), estimated(2), estimated(3)]),
    ).toEqual([]);
    const en = (n: number) =>
      q(n, { english_analysis: ev({ option_language: "english" }) as never });
    const r = buildEnglishRequirements([en(1), en(2), en(3), q(4), q(5)]);
    expect(r[0]).toMatchObject({
      id: "english-options",
      countPercent: 100,
      denominator: 3,
    });
  });

  it("고난도 비율이 높으면 «시간 안에 풀기»(보수적 문턱 — 다섯 문항 · 35%)", () => {
    const hard = (n: number) => q(n, { difficulty: "5" });
    const r = buildEnglishRequirements([
      hard(1),
      hard(2),
      hard(3),
      hard(4),
      hard(5),
      q(6),
      q(7),
    ]);
    expect(r.map((x) => x.id)).toEqual(["time-pressure"]);
    expect(
      buildEnglishRequirements([hard(1), hard(2), hard(3), hard(4), q(5)]),
    ).toEqual([]);
  });

  it("규칙 표 — 열쇠는 하나씩 · 조사 편수 · 공부법이 있고 · 느낌표가 없다 · 근거 1~2편 갈래(도표 · 목적 · 심경)는 없다", () => {
    const ids = ENGLISH_STUDY_RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of ENGLISH_STUDY_RULES) {
      expect(r.evidenceCount).toBeGreaterThanOrEqual(3);
      for (const sig of r.signals)
        if (sig.field === "subtype")
          for (const k of sig.in)
            expect(["chart", "purpose_mood"]).not.toContain(k);
      expect(r.actions.length).toBeGreaterThan(0);
      expect(`${r.title}${r.actions.join("")}`).not.toMatch(/!/);
    }
  });
});

describe("서술형 대비 · 이 시험의 성격 · 능력 축 문항 번호", () => {
  it("채점 기준은 시험지에 인쇄된 것만(scoring_source) — 없으면 null", () => {
    const prep = buildEnglishEssayPrep([
      q("서술형1", {
        question_format: "essay",
        english_analysis: ev({
          subtype: "conditional_writing",
          writing_conditions: ["주어진 단어 사용"],
          scoring_criteria: "어순 2점",
          scoring_source: null,
          next_practice: "조건 체크하며 다시 쓰기",
          subquestions: [
            {
              label: "(1)",
              points: 3,
              conditions: ["5단어"],
              scoring_criteria: null,
            },
          ],
        }) as never,
      }),
      q("서술형2", {
        question_format: "essay",
        points: null,
        english_analysis: ev({
          scoring_criteria: "철자 하나 0.5 감점",
          scoring_source: "시험지 하단",
        }) as never,
      }),
      q(3),
    ]);
    expect(prep).toHaveLength(2);
    expect(prep[0]).toMatchObject({
      number: "서술형1",
      subtype: "조건 영작",
      scoring: null,
      conditions: ["주어진 단어 사용", "((1)) 5단어"],
      nextPractice: "조건 체크하며 다시 쓰기",
    });
    expect(prep[0]!.solvingOrder[0]).toBe("조건에 번호를 매기세요.");
    expect(prep[1]!.solvingOrder).toEqual([]);
    expect(prep[1]).toMatchObject({
      scoring: "철자 하나 0.5 감점",
      points: null,
    });
  });

  it("성격 한 줄 — 고난도 비율 · 출처(미확인 따로) · 서술형 배점 비율", () => {
    const p = buildEnglishExamProfile([
      q(1, {
        difficulty: "5",
        english_analysis: ev({
          source: {
            kind: "external",
            evidence: "범위 밖",
            verification: "printed",
          },
        }) as never,
      }),
      // AI 추정은 미확인으로 센다
      q(2, {
        english_analysis: ev({
          source: {
            kind: "textbook",
            evidence: "레슨 1 소재",
            verification: "estimated",
          },
        }) as never,
      }),
      q("서술형1", { question_format: "essay", points: 10 }),
      q(4),
    ])!;
    expect(p.hardRatio).toBe(0.25);
    expect(p.sources).toEqual([{ label: "외부 지문", count: 1 }]);
    expect(p.sourceUnknown).toBe(3);
    expect(p.essayCount).toBe(1);
    expect(p.essayPercent).toBe(40);
  });

  it("능력은 영어 다섯 축 — 옛 넷도 읽고, 축마다 문항 번호", () => {
    const b = buildAbilityBreakdown("ENGLISH", [
      q(1, { ability_domain: "inference" }),
      q(2, { ability_domain: "reasoning" }),
      q(3, { ability_domain: "accuracy" }),
    ]);
    const inf = b.groups.find((g) => g.domain === "inference")!;
    expect(inf.numbers).toEqual(["1", "2"]);
    expect(b.groups.find((g) => g.domain === "form")!.numbers).toEqual(["3"]);
    expect(b.absent.map((a) => a.domain).sort()).toEqual(
      ["detail", "main_idea", "production"].sort(),
    );
  });
});
