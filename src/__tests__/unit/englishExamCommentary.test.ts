// 합성 시험지 · 가짜 저장소 · 가짜 AI — 운영 · 공유 DB 와 유료 API 에 닿지 않는다.
/**
 * 오늘 영어 «기출분석» 2단계 — 영어 총평(mathlab `english/commentary` 이식 · 계획 §6.4-6 조사 반영).
 * 지키는 것: 바탕(context)에 형식별 수 · 배점 · 출처별 확인 상태 · 어려운 문항이 실린다 · 유형/능력은 공용 정규화로 읽는다 ·
 * 지시문이 «AI 추정» · «미확인» 출처를 단정하지 못하게 한다 · 검증기가 추정 출처의 단정을 막고 «추정»과 함께면 통과시킨다 ·
 * 생성은 본 1 + 보완 1 · 저장은 CAS · 실패해도 이전 문서가 남는다 · 재분석 옮기기 · 목록 상태(영어 판정).
 */
import { describe, expect, it, vi } from "vitest";

import {
  buildEnglishCommentaryContext,
  checkEnglishCommentaryReadiness,
  englishCommentaryListState,
  englishCommentarySignature,
  englishSourceStatus,
  migrateEnglishCommentaryForReanalysis,
  readEnglishCommentaryState,
  validateEnglishCommentaryReport,
  type EnglishCommentaryContext,
  type EnglishCommentaryInput,
  type EnglishCommentaryReport,
} from "@/lib/exam-analysis/english/commentary";
import { ENGLISH_COMMENTARY_VERSION } from "@/lib/exam-analysis/english/commentary/schema";
import {
  generateEnglishCommentary,
  type GenerateTextFn,
} from "@/lib/exam-analysis/english/commentary/generate";
import {
  buildEnglishCommentarySystemPrompt,
  buildEnglishCommentaryUserPrompt,
} from "@/lib/exam-analysis/english/commentary/prompt";
import {
  runEnglishCommentary,
  type EnglishCommentaryLoaded,
  type EnglishCommentaryRowSnapshot,
  type EnglishCommentaryStore,
} from "@/lib/exam-analysis/english/commentary/service";
import {
  abilityDomainLabel,
  normalizeAbilityDomain,
} from "@/lib/exam-analysis/shared/subject";

const q = (n: string, extra: Record<string, unknown> = {}) => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  question_type: "grammar",
  ability_domain: "accuracy",
  points: 5,
  topic: "고1 영어 > 문법 > 관계대명사",
  ai_comment: "관계대명사를 고르는 문제입니다. 선행사를 먼저 찾으면 됩니다.",
  ...extra,
});

function input(questions: unknown[] = baseQuestions()): EnglishCommentaryInput {
  return {
    examPaper: {
      id: "pE",
      title: "가람고 2026 1학기 중간 영어",
      schoolName: "가람고",
      grade: "고1",
      category: "공통영어1",
      examScope: {
        topics: ["Lesson 1"],
        examYear: 2026,
        examSemester: 1,
        examCategory: "MIDTERM",
      },
      examStats: null,
    },
    analysis: { id: "aE", questions, summary: {}, totalPoints: 20 },
  };
}
function baseQuestions() {
  return [
    q("1", {
      english_analysis: {
        source: {
          kind: "textbook",
          evidence: "시험지 머리말에 Lesson 1",
          verification: "printed",
        },
      },
    }),
    q("2", {
      question_type: "reading",
      ability_domain: "reasoning",
      topic: "고1 영어 > 독해 > 주제",
    }),
    q("서술형1", {
      question_format: "essay",
      question_type: "writing",
      ability_domain: "expression",
      difficulty: "4",
      difficulty_reason: "조건 세 가지를 지키며 문장을 직접 써야 한다",
      points: 10,
      topic: "고1 영어 > 쓰기 > 조건 영작",
    }),
  ];
}

describe("바탕(context) — 조사 반영", () => {
  const ctx = buildEnglishCommentaryContext(input());

  it("형식별 문항 수 · 배점(객관식 / 서술형)", () => {
    expect(ctx.formats.map((g) => [g.key, g.count, g.points])).toEqual([
      ["objective", 2, 10],
      ["essay", 1, 10],
    ]);
  });

  it("어려운 문항 — 난이도 4 · 5 의 번호 · 세부 유형(없으면 유형) · 까닭", () => {
    expect(ctx.hardQuestions).toEqual([
      {
        ref: "서술형1",
        level: 4,
        basis: "ai",
        label: ctx.questions[2]!.typeLabel,
        reason: "조건 세 가지를 지키며 문장을 직접 써야 한다",
      },
    ]);
  });

  it("출처 묶음마다 확인 상태 수 — 시험지 명시는 «확인», 나머지는 «미확인»", () => {
    const textbook = ctx.sources.find((g) => g.key === "textbook")!;
    expect(textbook).toMatchObject({
      count: 1,
      status: { confirmed: 1, estimated: 0, unconfirmed: 0 },
    });
    const unknown = ctx.sources.find((g) => g.label === "미확인")!;
    expect(unknown.status).toEqual({
      confirmed: 0,
      estimated: 0,
      unconfirmed: 2,
    });
    expect(ctx.evidence).toMatchObject({
      verifiedSources: 1,
      estimatedSources: 0,
    });
  });

  it("능력 이름은 공용 정규화 · 라벨을 거친다(이름을 박지 않는다)", () => {
    const expected = abilityDomainLabel(
      normalizeAbilityDomain("ENGLISH", "reasoning", "reading"),
      "ENGLISH",
    );
    expect(ctx.questions[1]!.abilityLabel).toBe(expected);
  });

  it("🔴 출처 확인 상태 — AI 추정(estimated)은 «미확인»으로 넘긴다(원장님 2026-12-08)", () => {
    expect(
      englishSourceStatus({ kind: "textbook", verification: "printed" }),
    ).toBe("confirmed");
    expect(
      englishSourceStatus({
        kind: "textbook",
        verification: "teacher_verified",
      }),
    ).toBe("confirmed");
    expect(
      englishSourceStatus({ kind: "textbook", verification: "estimated" }),
    ).toBe("unconfirmed");
    expect(
      englishSourceStatus({ kind: "unknown", verification: "estimated" }),
    ).toBe("unconfirmed");
    expect(
      englishSourceStatus({ kind: "external", verification: "unverified" }),
    ).toBe("unconfirmed");
  });

  it("🔴 AI 추정 출처는 바탕에서 지운다 — 문항 · 출처 묶음 · 근거 줄 모두 «미확인» · 총평 판을 올렸다", () => {
    const qs = baseQuestions();
    (qs[1] as Record<string, unknown>).english_analysis = {
      source: {
        kind: "external",
        evidence: "출제 범위 밖 글",
        verification: "estimated",
      },
    };
    const c = buildEnglishCommentaryContext(input(qs));
    const q2 = c.questions[1]!;
    expect(q2.sourceStatus).toBe("unconfirmed");
    expect(q2.sourceLabel).toBe("미확인");
    expect(q2.sourceKindLabel).toBeNull();
    expect(q2.verificationLabel).toBe("미확인");
    expect(q2.evidence.source).toMatchObject({
      kind: "unknown",
      evidence: null,
      verification: "unverified",
    });
    expect(c.sources.find((g) => g.key === "external")).toBeUndefined();
    expect(c.sources.find((g) => g.label === "미확인")!.status).toEqual({
      confirmed: 0,
      estimated: 0,
      unconfirmed: 2,
    });
    expect(c.evidence.estimatedSources).toBe(0);
    expect(ENGLISH_COMMENTARY_VERSION).toBe("en-c-v1.2.0");
  });

  it("준비 판정: 배점 합계가 만점과 다르면 막는다", () => {
    expect(checkEnglishCommentaryReadiness(input()).ready).toBe(true);
    const bad = input();
    bad.analysis.totalPoints = 30;
    expect(checkEnglishCommentaryReadiness(bad).ready).toBe(false);
  });

  it("서명: 같은 입력이면 같고 · 난도 까닭이 바뀌면 달라진다", () => {
    const a = englishCommentarySignature(ctx);
    expect(
      englishCommentarySignature(buildEnglishCommentaryContext(input())),
    ).toBe(a);
    const changed = baseQuestions();
    (changed[2] as Record<string, unknown>).difficulty_reason = "다른 까닭";
    expect(
      englishCommentarySignature(buildEnglishCommentaryContext(input(changed))),
    ).not.toBe(a);
  });
});

/** 2번 문항의 출처를 «AI 추정 교과서»로 둔 바탕(출처 추정 갈래가 더하는 값 — 여기서는 바탕을 직접 고친다) */
function withEstimated(): EnglishCommentaryContext {
  const ctx = buildEnglishCommentaryContext(input());
  const q2 = ctx.questions[1]!;
  q2.evidence.source = {
    ...q2.evidence.source,
    kind: "textbook",
    verification: "estimated" as never,
  };
  q2.sourceStatus = "estimated";
  q2.sourceKindLabel = "교과서";
  q2.verificationLabel = "AI 추정";
  // 묶음은 바탕을 만들 때 센다 — 고친 문항에 맞춰 출처 묶음도 고친다
  ctx.sources = [
    {
      ...ctx.sources.find((g) => g.key === "textbook")!,
      count: 2,
      questions: ["1", "2"],
      status: { confirmed: 1, estimated: 1, unconfirmed: 0 },
    },
    {
      ...ctx.sources.find((g) => g.label === "미확인")!,
      count: 1,
      questions: ["서술형1"],
      status: { confirmed: 0, estimated: 0, unconfirmed: 1 },
    },
  ];
  return ctx;
}

describe("지시문 — mathlab 글 그대로 + 조사 반영", () => {
  it("mathlab 규칙은 그대로 남는다", () => {
    const system = buildEnglishCommentarySystemPrompt(
      buildEnglishCommentaryContext(input()),
    );
    expect(system).toContain(
      "너는 한국 중·고등학교 영어 시험을 학부모에게 설명하는 분석가다.",
    );
    expect(system).toContain(
      "등급컷·예상 점수·변별력·'킬러' 표현은 쓰지 않는다.",
    );
    expect(system).toContain("features ");
  });

  it("🔴 AI 추정 · 미확인 출처는 단정하지 않는다 · 학원 분석 글의 꼴(기본 구성 · 난이도 · 특징 · 어려운 문제)", () => {
    const system = buildEnglishCommentarySystemPrompt(withEstimated());
    expect(system).toContain(
      "출처가 'AI 추정'인 문항은 출처를 단정하지 않는다",
    );
    expect(system).toContain("'출처가 확인되지 않았습니다'");
    expect(system).toContain("overview 는 '기본 구성'이다");
    expect(system).toContain("difficulty 는 '난이도와 어려운 문제'다");
    expect(system).toContain('"difficulty": {');
  });

  it("구성에 형식별 배점 · 출처별 확인 상태 · 어려운 문항 목록 · 문항의 추정 출처", () => {
    const user = buildEnglishCommentaryUserPrompt(withEstimated());
    expect(user).toContain("- 형식: 객관식 2문항 · 10점");
    expect(user).toMatch(
      /출처\(확인 상태\): .*교과서 2문항\(확인 1 · AI 추정 1\)/,
    );
    expect(user).toContain("- 서술형1: ");
    expect(user).toContain("까닭: 조건 세 가지를 지키며 문장을 직접 써야 한다");
    expect(user).toContain("교과서로 추정 (AI 추정 — 확인되지 않음)");
  });
});

/** 검증기를 통과하는 보고서(구조 중심 · 숫자 없음) */
function goodReport(
  over: Partial<EnglishCommentaryReport> = {},
): EnglishCommentaryReport {
  return {
    headline: "어법 판단과 조건에 맞춘 쓰기를 함께 요구한 시험",
    dek: "문장 속 어법을 정확히 판단하고 글의 중심 내용을 찾으며 조건에 맞게 답을 직접 쓰는 힘을 함께 확인했습니다.",
    overview:
      "객관식과 서술형이 함께 나온 시험입니다. 어법 문항은 문장의 짜임을 보고 맞는 형태를 고르는 힘을, 독해 문항은 글의 흐름을 따라 중심 내용을 찾는 힘을 요구합니다. 서술형은 답을 직접 써야 하므로 조건을 끝까지 읽고 지키는 습관이 필요합니다.",
    features: [
      {
        title: "선행사를 찾아 관계대명사를 고르는 문항",
        body: "이 문항은 문장 안에서 선행사를 먼저 찾고 그에 맞는 관계대명사를 고르는 판단을 요구합니다. 선행사를 놓치면 헷갈릴 수 있으니 수식 관계를 표시하며 읽는 연습이 도움이 됩니다.",
        refs: ["1"],
      },
      {
        title: "글의 중심 내용을 찾는 독해 문항",
        body: "이 문항은 글 전체의 흐름을 따라가며 필자가 말하려는 중심 내용을 찾는 힘을 요구합니다. 세부 내용에 머물면 헷갈릴 수 있으니 문단마다 핵심 문장을 표시하며 읽는 연습이 필요합니다.",
        refs: ["2"],
      },
    ],
    representatives: [],
    actions: [],
    difficulty: {
      body: "난도는 대체로 기본 수준으로 판단되었지만 서술형 문항은 조건을 지키며 답을 직접 써야 해서 높은 단계로 판단되었습니다. 조건을 하나씩 확인하는 연습이 필요합니다.",
      refs: ["서술형1"],
    },
    conclusion:
      "이번 시험은 어법과 독해의 기본 판단에 더해 조건에 맞게 답을 쓰는 힘을 확인했습니다. 문장의 짜임을 표시하며 읽고 쓰기 조건을 점검하는 습관을 꾸준히 들이면 다음 학습에 도움이 됩니다.",
    ...over,
  };
}

describe("검증기 — 조사 반영", () => {
  it("통과하는 보고서", () => {
    expect(
      validateEnglishCommentaryReport(
        buildEnglishCommentaryContext(input()),
        goodReport(),
      ),
    ).toEqual([]);
  });

  it("어려운 문항 목록에 없는 번호를 난이도 문단에 넣으면 막는다", () => {
    const errors = validateEnglishCommentaryReport(
      buildEnglishCommentaryContext(input()),
      goodReport({
        difficulty: { body: goodReport().difficulty.body, refs: ["1"] },
      }),
    );
    expect(errors.join("\n")).toContain(
      "difficulty.refs: 어려운 문항 목록에 없는 번호입니다",
    );
  });

  it("🔴 AI 추정 출처를 «추정» 없이 말하면 막는다 · «추정»과 함께면 통과", () => {
    const ctx = withEstimated();
    const feature = (body: string) =>
      goodReport({
        features: [
          goodReport().features[0]!,
          { title: "글의 중심 내용을 찾는 독해 문항", body, refs: ["2"] },
        ],
      });
    const flat =
      "이 문항은 교과서 본문에서 나온 글의 흐름을 따라가며 필자가 말하려는 중심 내용을 찾는 힘을 요구합니다. 문단마다 핵심 문장을 표시하며 읽는 연습이 필요합니다.";
    const flatErrors = validateEnglishCommentaryReport(ctx, feature(flat));
    expect(flatErrors.join("\n")).toContain(
      "AI 추정 출처는 같은 문장에 '추정'을 함께 쓰세요",
    );
    const hedged =
      "이 문항의 글은 교과서 본문으로 추정되지만 확인되지 않았습니다. 글 전체의 흐름을 따라가며 필자가 말하려는 중심 내용을 찾는 힘을 요구하니 문단마다 핵심 문장을 표시하며 읽는 연습이 필요합니다.";
    expect(validateEnglishCommentaryReport(ctx, feature(hedged))).toEqual([]);
  });

  it("미확인 출처 문항에 출처 종류를 말하면 «추정»이 있어도 막는다", () => {
    const ctx = buildEnglishCommentaryContext(input());
    const errors = validateEnglishCommentaryReport(
      ctx,
      goodReport({
        features: [
          goodReport().features[0]!,
          {
            title: "글의 중심 내용을 찾는 독해 문항",
            body: "이 문항의 글은 교과서 본문으로 추정됩니다. 글 전체의 흐름을 따라가며 필자가 말하려는 중심 내용을 찾는 힘을 요구하니 문단마다 핵심 문장을 표시하며 읽는 연습이 필요합니다.",
            refs: ["2"],
          },
        ],
      }),
    );
    expect(errors.join("\n")).toContain(
      "추정한 출처 종류가 연결 문항의 AI 추정 · 확인 출처와 맞지 않습니다",
    );
  });

  it("숫자는 여전히 막는다(mathlab 규칙)", () => {
    const errors = validateEnglishCommentaryReport(
      buildEnglishCommentaryContext(input()),
      goodReport({ headline: "어법 판단 3문항을 요구한 시험" }),
    );
    expect(errors.join("\n")).toContain("headline: 숫자는 쓰지 마세요");
  });
});

const reply = (
  text: string,
  extra: Partial<{ truncated: boolean; refused: boolean }> = {},
) => ({
  text,
  truncated: false,
  refused: false,
  ...extra,
});

describe("생성 — 본 1 + 보완 1", () => {
  const ctx = buildEnglishCommentaryContext(input());

  it("한 번에 통과하면 보완을 부르지 않는다 · 시간 제한을 넘긴다", async () => {
    const gen = vi.fn<GenerateTextFn>(async () =>
      reply(JSON.stringify(goodReport())),
    );
    const out = await generateEnglishCommentary(ctx, { generateText: gen });
    expect(out).toMatchObject({ ok: true, repaired: false, attempts: 1 });
    expect(gen).toHaveBeenCalledTimes(1);
    expect(gen.mock.calls[0]![0]).toMatchObject({
      label: "en-commentary",
      maxTokens: 16384,
    });
    expect(gen.mock.calls[0]![0].timeoutMs).toBeGreaterThan(0);
    expect(gen.mock.calls[0]![0]).not.toHaveProperty("temperature");
  });

  it("검증에 걸리면 위반 목록과 함께 한 번 보완한다", async () => {
    const bad = goodReport({ headline: "어법 3문항" });
    const gen = vi
      .fn<GenerateTextFn>()
      .mockResolvedValueOnce(reply(JSON.stringify(bad)))
      .mockResolvedValueOnce(reply(JSON.stringify(goodReport())));
    const out = await generateEnglishCommentary(ctx, { generateText: gen });
    expect(out).toMatchObject({ ok: true, repaired: true, attempts: 2 });
    expect(gen.mock.calls[1]![0].user).toContain("## 고쳐야 할 점");
  });

  it("잘린 응답은 복구하지 않고 실패", async () => {
    const gen = vi.fn<GenerateTextFn>(async () =>
      reply("{", { truncated: true }),
    );
    const out = await generateEnglishCommentary(ctx, { generateText: gen });
    expect(out).toMatchObject({ ok: false, code: "truncated" });
  });

  it("두 번 다 못 넘으면 실패(invalid)", async () => {
    const gen = vi.fn<GenerateTextFn>(async () => reply("총평입니다"));
    const out = await generateEnglishCommentary(ctx, { generateText: gen });
    expect(out).toMatchObject({ ok: false, code: "invalid", attempts: 2 });
  });
});

/** 메모리 저장소 — 행 하나(analysisId 하나) · CAS 는 lastRunAt */
function memoryStore(loaded: () => EnglishCommentaryLoaded | null) {
  let row: EnglishCommentaryRowSnapshot | null = null;
  const store: EnglishCommentaryStore = {
    loadInput: async () => loaded(),
    getRow: async () => row,
    createRow: async (_id, data) => {
      if (row) return null;
      row = {
        id: "x1",
        result: data.result,
        lastRunAt: data.lastRunAt,
        errorMessage: data.errorMessage ?? null,
      };
      return row;
    },
    casUpdate: async (rowId, expected, data) => {
      if (
        !row ||
        row.id !== rowId ||
        row.lastRunAt?.getTime() !== expected?.getTime()
      )
        return null;
      row = {
        ...row,
        result: data.result,
        lastRunAt: data.lastRunAt,
        errorMessage:
          data.errorMessage === undefined
            ? row.errorMessage
            : data.errorMessage,
      };
      return row;
    },
    finalize: async (_id, decide) => {
      const { write } = decide({ fresh: loaded(), row });
      if (!write) return { written: null };
      return {
        written: await store.casUpdate(
          write.rowId,
          write.expectedLastRunAt,
          write.data,
        ),
      };
    },
  };
  return { store, row: () => row };
}

describe("실행 · 저장", () => {
  const loaded = (questions?: unknown[]): EnglishCommentaryLoaded => ({
    input: input(questions),
    isLatest: true,
    reanalyzing: false,
  });
  let clock = Date.parse("2026-12-08T00:00:00Z");
  const now = () => new Date((clock += 1000));

  it("만들고 저장한다 · 같은 입력이면 다시 부르지 않는다(cached)", async () => {
    const mem = memoryStore(() => loaded());
    const gen = vi.fn<GenerateTextFn>(async () =>
      reply(JSON.stringify(goodReport())),
    );
    const first = await runEnglishCommentary({
      analysisId: "aE",
      store: mem.store,
      generateText: gen,
      now,
    });
    expect(first).toMatchObject({ status: "completed", code: "completed" });
    const state = readEnglishCommentaryState(mem.row()!.result, now());
    expect(state.status).toBe("ready");
    expect(state.document!.context.hardQuestions.map((h) => h.ref)).toEqual([
      "서술형1",
    ]);
    const again = await runEnglishCommentary({
      analysisId: "aE",
      store: mem.store,
      generateText: gen,
      now,
    });
    expect(again.code).toBe("cached");
    expect(gen).toHaveBeenCalledTimes(1);
  });

  it("🔴 실패해도 이전 문서는 남는다 · 실패 기록 · 목록은 «실패»", async () => {
    const mem = memoryStore(() => loaded());
    await runEnglishCommentary({
      analysisId: "aE",
      store: mem.store,
      generateText: async () => reply(JSON.stringify(goodReport())),
      now,
    });
    const failed = await runEnglishCommentary({
      analysisId: "aE",
      store: mem.store,
      forceRegenerate: true,
      generateText: async () => reply("아님"),
      now,
    });
    expect(failed).toMatchObject({
      status: "failed",
      code: "generation_failed",
    });
    const row = mem.row()!;
    expect(row.errorMessage).toBeTruthy();
    const state = readEnglishCommentaryState(row.result, now());
    expect(state.document).not.toBeNull();
    expect(state.lastFailure?.code).toBe("generation_failed");
    expect(englishCommentaryListState(row).state).toBe("failed");
  });

  it("생성하는 동안 문항이 바뀌면 저장하지 않는다(input_changed)", async () => {
    let questions = baseQuestions();
    const mem = memoryStore(() => loaded(questions));
    const out = await runEnglishCommentary({
      analysisId: "aE",
      store: mem.store,
      generateText: async () => {
        questions = baseQuestions().map((x) => ({ ...x, points: x.points }));
        (questions[0] as Record<string, unknown>).ai_comment =
          "바뀐 소견입니다.";
        return reply(JSON.stringify(goodReport()));
      },
      now,
    });
    expect(out.code).toBe("input_changed");
    expect(
      readEnglishCommentaryState(mem.row()!.result, now()).document,
    ).toBeNull();
  });

  it("준비 안 됨 · 최신 분석 아님은 AI 를 부르지 않는다", async () => {
    const gen = vi.fn<GenerateTextFn>();
    const notReady = memoryStore(() => ({
      ...loaded(),
      input: { ...input(), analysis: { ...input().analysis, totalPoints: 30 } },
    }));
    expect(
      (
        await runEnglishCommentary({
          analysisId: "aE",
          store: notReady.store,
          generateText: gen,
          now,
        })
      ).code,
    ).toBe("not_ready");
    const old = memoryStore(() => ({ ...loaded(), isLatest: false }));
    expect(
      (
        await runEnglishCommentary({
          analysisId: "aE",
          store: old.store,
          generateText: gen,
          now,
        })
      ).code,
    ).toBe("superseded");
    expect(gen).not.toHaveBeenCalled();
  });
});

describe("재분석 옮기기 · 목록 상태", () => {
  it("유효한 문서만 «이전 근거» 표시와 함께 옮긴다 · 진행 · 실패는 옮기지 않는다", async () => {
    const mem = memoryStore(() => ({
      input: input(),
      isLatest: true,
      reanalyzing: false,
    }));
    await runEnglishCommentary({
      analysisId: "aE",
      store: mem.store,
      generateText: async () => reply(JSON.stringify(goodReport())),
    });
    const moved = migrateEnglishCommentaryForReanalysis(
      mem.row()!.result,
      "aE",
      new Date("2026-12-09T00:00:00Z"),
    );
    expect(moved).toMatchObject({
      migratedFrom: { analysisId: "aE" },
      run: null,
      lastFailure: null,
    });
    expect(
      migrateEnglishCommentaryForReanalysis(
        { overall_comment: "수학 총평" },
        "aE",
      ),
    ).toBeNull();
    expect(migrateEnglishCommentaryForReanalysis(null, "aE")).toBeNull();
  });

  it("목록 상태: 없음 · 수학 꼴 총평은 «없음» · 문서 있음은 «있음» · 행 전체가 실린다", async () => {
    expect(englishCommentaryListState(null)).toEqual({
      state: "none",
      overallComment: null,
      result: null,
    });
    expect(
      englishCommentaryListState({
        result: { overall_comment: "수학" },
        errorMessage: null,
      }).state,
    ).toBe("none");
    const mem = memoryStore(() => ({
      input: input(),
      isLatest: true,
      reanalyzing: false,
    }));
    await runEnglishCommentary({
      analysisId: "aE",
      store: mem.store,
      generateText: async () => reply(JSON.stringify(goodReport())),
    });
    const listed = englishCommentaryListState(mem.row()!);
    expect(listed.state).toBe("ready");
    expect(listed.result).toMatchObject({ kind: "english-commentary" });
  });
});
