/**
 * 확장 분석 에이전트의 구조화 출력 스키마(Claude `output_config.format` json_schema).
 *
 * mathlab 은 Gemini 의 JSON 모드(`responseMimeType: 'application/json'`)만 걸고, 모양은 프롬프트의
 * «출력 형식(JSON)»에 맡겼다. 오늘의수학은 그 «출력 형식»을 글자 그대로 스키마로 옮겨 Claude 가
 * 그 모양 밖으로 못 나가게 한다(검토서 §4 표 «확장 분석 7종 → json_schema»). 프롬프트는 그대로다.
 *
 * 🔴 프롬프트의 «출력 형식»을 고치면 여기도 같이 고친다 — `examAnalysisAgents.test.ts` 가
 *    «출력 형식 그대로의 답이 스키마를 지나는가»를 에이전트마다 본다.
 * Claude 구조화 출력의 규칙(모든 객체 `additionalProperties: false`, 최소 · 최대 · 길이 제약 · 재귀 없음)은
 * `assertClaudeJsonSchema` 가 지키고, 시험이 스키마를 따로 끝까지 걸어 센 수와 견준다. 그래서 수 범위(0~100 등)는 스키마가 아니라 프롬프트 · 파싱이 맡는다.
 */
import { z } from "zod";

/** 본문 기준 출력 상한 — mathlab `maxOutputTokens: 4096` 그대로. 생각 여유는 commentary-llm 이 더한다. */
export const AGENT_BODY_MAX_TOKENS = 4096;

/** 에이전트 호출 하나의 시간 제한 — 라우트 maxDuration 300초 안에서 순차 셋(취약점 → 학습 → 예측)이 돈다 */
export const AGENT_TIMEOUT_MS = 90_000;

const severity = z.enum(["critical", "high", "medium", "low"]);
const severityInfo = z.strictObject({
  severity,
  main_issue: z.string(),
});

const weakness = z.strictObject({
  difficulty_weakness: z.strictObject({
    high: severityInfo,
    medium: severityInfo,
    low: severityInfo,
  }),
  type_weakness: z.strictObject({
    number: severityInfo,
    change_relation: severityInfo,
    shape_measure: severityInfo,
    data_possibility: severityInfo,
  }),
  topic_weaknesses: z.array(
    z.strictObject({
      topic: z.string(),
      severity_score: z.number(),
      recommendation: z.string(),
    }),
  ),
  mistake_patterns: z.array(
    z.strictObject({
      pattern_type: z.enum([
        "calculation_error",
        "concept_gap",
        "careless",
        "time_pressure",
      ]),
      description: z.string(),
      // 문항 번호는 «서술형1» 같은 글도 있다(시험지 인쇄 그대로)
      example_questions: z.array(z.union([z.number(), z.string()])),
    }),
  ),
  cognitive_assessment: z.strictObject({
    knowledge: z.strictObject({ achieved: z.number() }),
    comprehension: z.strictObject({ achieved: z.number() }),
    application: z.strictObject({ achieved: z.number() }),
    analysis: z.strictObject({ achieved: z.number() }),
  }),
});

const learning = z.strictObject({
  duration: z.string(),
  weekly_hours: z.number(),
  phases: z.array(
    z.strictObject({
      phase_number: z.number(),
      title: z.string(),
      duration: z.string(),
      topics: z.array(
        z.strictObject({
          topic: z.string(),
          duration_hours: z.number(),
          resources: z.array(z.string()),
          checkpoint: z.string(),
        }),
      ),
    }),
  ),
  daily_schedule: z.array(
    z.strictObject({
      day: z.string(),
      topics: z.array(z.string()),
      duration_minutes: z.number(),
      activities: z.array(z.string()),
    }),
  ),
  expected_improvement: z.strictObject({
    current_estimated_score: z.number(),
    target_score: z.number(),
    improvement_points: z.number(),
    achievement_confidence: z.number(),
  }),
});

const prediction = z.strictObject({
  trajectory: z.array(
    z.strictObject({
      timeframe: z.string(),
      predicted_score: z.number(),
      // [하한, 상한] — 튜플(prefixItems)은 구조화 출력이 받지 않아 배열로 둔다. 파싱이 앞 둘을 읽는다.
      confidence_interval: z.array(z.number()),
      required_effort: z.string(),
    }),
  ),
  goal_achievement: z.strictObject({
    goal: z.string(),
    current_probability: z.number(),
    with_current_plan: z.number(),
    with_optimized_plan: z.number(),
  }),
  risks: z.array(
    z.strictObject({
      factor: z.string(),
      impact_on_goal: severity,
      mitigation: z.string(),
    }),
  ),
});

const topicStrategy = z.strictObject({
  strategies: z.array(
    z.strictObject({
      topic: z.string(),
      current_level: z.string(),
      target_level: z.string(),
      study_method: z.string(),
      recommended_problems: z.string(),
      estimated_hours: z.number(),
      priority: z.number(),
    }),
  ),
  overall_strategy: z.string(),
});

const examPrep = z.strictObject({
  timeline: z.array(
    z.strictObject({
      period: z.string(),
      focus: z.string(),
      daily_plan: z.string(),
      checkpoint: z.string(),
    }),
  ),
  exam_day_tips: z.array(z.string()),
  time_management: z.string(),
  mental_preparation: z.string(),
});

const scoreLevelPlan = z.strictObject({
  current_level: z.string(),
  target_level: z.string(),
  key_strategy: z.string(),
  action_items: z.array(
    z.strictObject({
      action: z.string(),
      frequency: z.string(),
      duration: z.string(),
      expected_effect: z.string(),
    }),
  ),
  milestone: z.array(
    z.strictObject({
      score: z.number(),
      expected_weeks: z.number(),
      focus: z.string(),
    }),
  ),
  common_traps: z.array(z.string()),
});

/**
 * 구조화 출력이 받지 않는(또는 우리가 쓰지 않기로 한) 키. fetch 전송이라 SDK 가 대신 걷어 주지 않는다 —
 * 하나라도 남으면 400 이다(리드 2026-12-07). 재귀(`$ref` · `$defs`)와 `oneOf` · `not` · 조건문도 막는다.
 */
const UNSUPPORTED = [
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minLength",
  "maxLength",
  "pattern",
  "format",
  "minItems",
  "maxItems",
  "prefixItems",
  "uniqueItems",
  "contains",
  "minContains",
  "maxContains",
  "minProperties",
  "maxProperties",
  "patternProperties",
  "propertyNames",
  "dependentSchemas",
  "dependentRequired",
  "unevaluatedProperties",
  "unevaluatedItems",
  "$ref",
  "$defs",
  "definitions",
  "$dynamicRef",
  "oneOf",
  "not",
  "if",
  "then",
  "else",
] as const;

/**
 * Claude 구조화 출력이 받는 모양인지 — 어긋나면 어디가 왜인지 던진다.
 * 모든 객체는 `additionalProperties: false` 이고 모든 속성이 `required` 다(빠뜨리면 모델이 칸을 건너뛴다).
 * 돌려주는 값은 **걸어 본 스키마 칸의 수** — 시험이 스키마 JSON 을 따로 끝까지 걸어 센 수와 견준다
 * (이 검사가 내려가지 않는 갈래가 생기면 수가 갈린다).
 */
export function assertClaudeJsonSchema(
  schema: Readonly<Record<string, unknown>>,
  at = "$",
): number {
  for (const key of UNSUPPORTED) {
    if (key in schema)
      throw new Error(`${at}: 구조화 출력이 받지 않는 키 ${key}`);
  }
  let visited = 1;
  if (schema.type === "object") {
    if (schema.additionalProperties !== false)
      throw new Error(`${at}: additionalProperties 는 false 여야 한다`);
    const props = (schema.properties ?? {}) as Record<
      string,
      Record<string, unknown>
    >;
    const required = new Set((schema.required ?? []) as string[]);
    for (const [k, sub] of Object.entries(props)) {
      if (!required.has(k)) throw new Error(`${at}.${k}: required 에 없다`);
      visited += assertClaudeJsonSchema(sub, `${at}.${k}`);
    }
  }
  if (schema.type === "array" && schema.items)
    visited += assertClaudeJsonSchema(
      schema.items as Record<string, unknown>,
      `${at}[]`,
    );
  for (const k of ["anyOf", "allOf"] as const) {
    const alts = schema[k];
    if (Array.isArray(alts))
      alts.forEach((alt, i) => {
        visited += assertClaudeJsonSchema(
          alt as Record<string, unknown>,
          `${at}.${k}${i}`,
        );
      });
  }
  return visited;
}

/** zod → Claude 가 받는 JSON 스키마(`$schema` 머리는 뗀다) */
export function toClaudeJsonSchema(
  schema: z.ZodType,
): Readonly<Record<string, unknown>> {
  const { $schema: _drop, ...rest } = z.toJSONSchema(schema) as Record<
    string,
    unknown
  >;
  void _drop;
  assertClaudeJsonSchema(rest);
  return Object.freeze(rest);
}

export const AGENT_OUTPUT_SCHEMAS = {
  weakness: toClaudeJsonSchema(weakness),
  learning: toClaudeJsonSchema(learning),
  prediction: toClaudeJsonSchema(prediction),
  "topic-strategy": toClaudeJsonSchema(topicStrategy),
  "exam-prep": toClaudeJsonSchema(examPrep),
  "score-level-plan": toClaudeJsonSchema(scoreLevelPlan),
} as const;
