/**
 * 확장 분석 에이전트(취약점 · 학습 계획 · 성과 예측 · 단원 전략 · 시험 대비 · 점수대 계획) — mathlab `agents/*`.
 *
 * mathlab: gemini-3.5-flash · JSON 모드 · temperature · 출력 4096.
 * 여기: Claude Sonnet 5.5 · effort low · **json_schema 구조화 출력** · 본문 4096 + 생각 여유(검토서 §4 표).
 * 프롬프트 · 파싱 · 규칙 기반 폴백은 mathlab 그대로다. 실제 AI 를 부르지 않는다.
 */
import { describe, expect, it, vi } from "vitest";

import {
  fixtureBasicAnalysis,
  scriptedLlm,
} from "../helpers/examAnalysisFixture";
import { ExamPrepAgent } from "@/lib/exam-analysis/agents/exam-prep-agent";
import { LearningAgent } from "@/lib/exam-analysis/agents/learning-agent";
import {
  AGENT_BODY_MAX_TOKENS,
  AGENT_TIMEOUT_MS,
  assertClaudeJsonSchema,
} from "@/lib/exam-analysis/agents/output-schemas";
import { PredictionAgent } from "@/lib/exam-analysis/agents/prediction-agent";
import { ScoreLevelPlanAgent } from "@/lib/exam-analysis/agents/score-level-plan-agent";
import { TopicStrategyAgent } from "@/lib/exam-analysis/agents/topic-strategy-agent";
import { WeaknessAgent } from "@/lib/exam-analysis/agents/weakness-agent";
import { THINKING_HEADROOM_TOKENS } from "@/lib/exam-analysis/shared/commentary-llm";
import type { ExamAnalysisLlm } from "@/lib/exam-analysis/shared/commentary-llm";

/** 각 에이전트의 프롬프트 «출력 형식»을 그대로 채운 답 — 스키마를 통과해야 하는 모양 */
const SAMPLE: Record<string, unknown> = {
  weakness: {
    difficulty_weakness: {
      high: { severity: "high", main_issue: "고난도 $\\dfrac{1}{2}$ 처리" },
      medium: { severity: "medium", main_issue: "중" },
      low: { severity: "low", main_issue: "하" },
    },
    type_weakness: {
      number: { severity: "low", main_issue: "a" },
      change_relation: { severity: "high", main_issue: "b" },
      shape_measure: { severity: "medium", main_issue: "c" },
      data_possibility: { severity: "low", main_issue: "d" },
    },
    topic_weaknesses: [
      {
        topic: "중2 > 함수 > 일차함수",
        severity_score: 0.7,
        recommendation: "r",
      },
    ],
    mistake_patterns: [
      {
        pattern_type: "concept_gap",
        description: "개념 공백",
        example_questions: [3, "서술형1"],
      },
    ],
    cognitive_assessment: {
      knowledge: { achieved: 80 },
      comprehension: { achieved: 70 },
      application: { achieved: 60 },
      analysis: { achieved: 50 },
    },
  },
  learning: {
    duration: "8주",
    weekly_hours: 10,
    phases: [
      {
        phase_number: 1,
        title: "기초",
        duration: "2주",
        topics: [
          {
            topic: "일차함수",
            duration_hours: 4,
            resources: ["교과서"],
            checkpoint: "80점",
          },
        ],
      },
    ],
    daily_schedule: [
      {
        day: "월요일",
        topics: ["개념"],
        duration_minutes: 90,
        activities: ["풀이"],
      },
    ],
    expected_improvement: {
      current_estimated_score: 60,
      target_score: 80,
      improvement_points: 20,
      achievement_confidence: 0.75,
    },
  },
  prediction: {
    trajectory: [
      {
        timeframe: "3개월 후",
        predicted_score: 75,
        confidence_interval: [70, 80],
        required_effort: "주 5시간",
      },
    ],
    goal_achievement: {
      goal: "80점",
      current_probability: 0.4,
      with_current_plan: 0.65,
      with_optimized_plan: 0.8,
    },
    risks: [{ factor: "시간", impact_on_goal: "high", mitigation: "계획" }],
  },
  "topic-strategy": {
    strategies: [
      {
        topic: "중2 > 함수 > 일차함수",
        current_level: "중",
        target_level: "상",
        study_method: "m",
        recommended_problems: "p",
        estimated_hours: 10,
        priority: 1,
      },
    ],
    overall_strategy: "요약",
  },
  "exam-prep": {
    timeline: [
      {
        period: "D-28 ~ D-21",
        focus: "기초",
        daily_plan: "2시간",
        checkpoint: "90%",
      },
    ],
    exam_day_tips: ["팁"],
    time_management: "배분",
    mental_preparation: "준비",
  },
  "score-level-plan": {
    current_level: "중급",
    target_level: "상위권",
    key_strategy: "전략",
    action_items: [
      {
        action: "a",
        frequency: "매일",
        duration: "30분",
        expected_effect: "e",
      },
    ],
    milestone: [{ score: 70, expected_weeks: 2, focus: "기본기" }],
    common_traps: ["함정"],
  },
};

type AnyAgent = {
  agentType: string;
  outputSchema: Readonly<Record<string, unknown>>;
  lastAiFailure: string | null;
  run(input: unknown): Promise<unknown>;
};
const AGENTS: Array<[string, (llm: ExamAnalysisLlm) => AnyAgent]> = [
  ["weakness", (llm) => new WeaknessAgent(llm) as unknown as AnyAgent],
  ["learning", (llm) => new LearningAgent(llm) as unknown as AnyAgent],
  ["prediction", (llm) => new PredictionAgent(llm) as unknown as AnyAgent],
  [
    "topic-strategy",
    (llm) => new TopicStrategyAgent(llm) as unknown as AnyAgent,
  ],
  ["exam-prep", (llm) => new ExamPrepAgent(llm) as unknown as AnyAgent],
  [
    "score-level-plan",
    (llm) => new ScoreLevelPlanAgent(llm) as unknown as AnyAgent,
  ],
];

/** 순차 에이전트(학습 → 예측 · 단원 전략 · 대비 · 점수대)는 앞 결과를 입력으로 받는다(오케스트레이터와 같은 모양) */
function input() {
  const noLlm = scriptedLlm([]).llm;
  const weaknessProfile = new WeaknessAgent(noLlm).parseResponse(
    SAMPLE.weakness as Record<string, unknown>,
  );
  const learningPlan = new LearningAgent(noLlm).parseResponse(
    SAMPLE.learning as Record<string, unknown>,
  );
  return {
    basicAnalysis: fixtureBasicAnalysis(),
    subject: "MATH",
    weaknessProfile,
    learningPlan,
  };
}

/** 스키마가 허락하는 모양인지 — 구조화 출력이 지키는 규칙만 손으로 잰다(키 · 형 · enum · 필수) */
function conforms(value: unknown, schema: Record<string, unknown>): string[] {
  const errs: string[] = [];
  const walk = (v: unknown, s: Record<string, unknown>, at: string) => {
    if (Array.isArray(s.anyOf)) {
      const ok = (s.anyOf as Record<string, unknown>[]).some(
        (alt) => conformsInner(v, alt).length === 0,
      );
      if (!ok) errs.push(`${at}: anyOf`);
      return;
    }
    const t = s.type;
    if (t === "object") {
      if (!v || typeof v !== "object" || Array.isArray(v)) {
        errs.push(`${at}: object 아님`);
        return;
      }
      const props = (s.properties ?? {}) as Record<
        string,
        Record<string, unknown>
      >;
      for (const k of Object.keys(v)) {
        if (!(k in props)) errs.push(`${at}.${k}: 스키마에 없는 키`);
      }
      for (const k of (s.required ?? []) as string[]) {
        if (!(k in (v as object))) errs.push(`${at}.${k}: 빠짐`);
      }
      for (const [k, sub] of Object.entries(props)) {
        if (k in (v as object))
          walk((v as Record<string, unknown>)[k], sub, `${at}.${k}`);
      }
    } else if (t === "array") {
      if (!Array.isArray(v)) errs.push(`${at}: array 아님`);
      else
        v.forEach((item, i) =>
          walk(item, s.items as Record<string, unknown>, `${at}[${i}]`),
        );
    } else if (t === "string") {
      if (typeof v !== "string") errs.push(`${at}: string 아님`);
      else if (Array.isArray(s.enum) && !s.enum.includes(v))
        errs.push(`${at}: enum 밖`);
    } else if (t === "number") {
      if (typeof v !== "number") errs.push(`${at}: number 아님`);
    } else if (t === "null") {
      if (v !== null) errs.push(`${at}: null 아님`);
    }
  };
  const conformsInner = (v: unknown, s: Record<string, unknown>) => {
    const saved = errs.length;
    walk(v, s, "");
    const added = errs.splice(saved);
    return added;
  };
  walk(value, schema, "$");
  return errs;
}

describe("확장 분석 에이전트 — 구조화 출력 스키마", () => {
  it.each(AGENTS)(
    "%s: 스키마가 Claude 구조화 출력 규칙을 지킨다",
    (_t, make) => {
      const agent = make(scriptedLlm([]).llm);
      expect(() => assertClaudeJsonSchema(agent.outputSchema)).not.toThrow();
      expect(agent.outputSchema).not.toHaveProperty("$schema");
    },
  );

  it.each(AGENTS)(
    "%s: 프롬프트의 «출력 형식» 그대로의 답이 스키마를 지난다",
    (type, make) => {
      const agent = make(scriptedLlm([]).llm);
      expect(agent.agentType).toBe(type);
      expect(
        conforms(SAMPLE[type], agent.outputSchema as Record<string, unknown>),
      ).toEqual([]);
    },
  );

  it("규칙 검사는 어긋난 스키마를 잡는다(최소 · 최대 · 열린 객체)", () => {
    expect(() =>
      assertClaudeJsonSchema({
        type: "object",
        properties: { a: { type: "number", minimum: 0 } },
        required: ["a"],
        additionalProperties: false,
      }),
    ).toThrow(/minimum/);
    expect(() =>
      assertClaudeJsonSchema({
        type: "object",
        properties: { a: { type: "string" } },
        required: ["a"],
      }),
    ).toThrow(/additionalProperties/);
    expect(() =>
      assertClaudeJsonSchema({
        type: "object",
        properties: { a: { type: "string" } },
        required: [],
        additionalProperties: false,
      }),
    ).toThrow(/required/);
  });
});

describe("확장 분석 에이전트 — 부르는 모양과 폴백", () => {
  it.each(AGENTS)(
    "%s: json_schema · 본문 4096 + 생각 여유 · 시간 제한 · temperature 없음",
    async (type, make) => {
      const { llm, complete } = scriptedLlm([JSON.stringify(SAMPLE[type])]);
      const agent = make(llm);
      await agent.run(input());
      expect(complete).toHaveBeenCalledTimes(1);
      const sent = (complete.mock.calls[0] as unknown[])[0] as Record<
        string,
        unknown
      >;
      expect(sent.jsonSchema).toBe(agent.outputSchema);
      expect(sent.label).toBe(type);
      expect(sent.maxTokens).toBe(
        AGENT_BODY_MAX_TOKENS + THINKING_HEADROOM_TOKENS,
      );
      expect(AGENT_BODY_MAX_TOKENS).toBe(4096);
      expect(sent.timeoutMs).toBe(AGENT_TIMEOUT_MS);
      expect(sent).not.toHaveProperty("temperature");
      expect(String(sent.user)).toContain("JSON");
      expect(agent.lastAiFailure).toBeNull();
    },
  );

  it("AI 가 실패하면 규칙 기반으로 내고, 실패 사유를 남긴다(mathlab 그대로)", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { llm } = scriptedLlm([new Error("boom")]);
    const agent = new WeaknessAgent(llm);
    const out = await agent.run(input());
    expect(agent.lastAiFailure).toBe("AI 응답을 받지 못했습니다");
    expect(out).toHaveProperty("difficulty_weakness");
    spy.mockRestore();
  });

  it("응답의 모든 문자열에 수식 정규화가 걸린다(\\dfrac → \\frac)", async () => {
    const { llm } = scriptedLlm([JSON.stringify(SAMPLE.weakness)]);
    const agent = new WeaknessAgent(llm);
    const out = await agent.run(input());
    expect(JSON.stringify(out)).not.toContain("dfrac");
  });

  it("코드 펜스로 감싼 답도 읽는다(mathlab 그대로)", async () => {
    const { llm } = scriptedLlm([
      "```json\n" + JSON.stringify(SAMPLE["exam-prep"]) + "\n```",
    ]);
    const agent = new ExamPrepAgent(llm);
    const out = (await agent.run(input())) as Record<string, unknown>;
    expect(agent.lastAiFailure).toBeNull();
    expect(out.time_management).toBe("배분");
  });
});
