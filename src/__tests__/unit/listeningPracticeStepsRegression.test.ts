// @vitest-environment node
/**
 * 단계 구성이 없는 판은 **전과 글자 그대로 같다**(원장님 2026-12-22 단계 커스텀 — 회귀 잠금).
 *
 * 단계 구성을 넣기 전의 `flow.ts` · `view.ts` 로 정책 · 이어받기 · 사건 줄을 고르게 굴려 낸 결과의 지문을 여기에 박았다.
 * 이미 열린 판과 구성이 없는 과제는 이 길로만 간다 — 상태의 칸 하나 · 거절 문구 하나가 달라져도 운다.
 * 🔴 지문이 달라지면 고쳐 적지 말고 먼저 무엇이 달라졌는지 본다(운영의 열린 판이 바뀐다).
 */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  advanceItem,
  itemRecord,
  startItem,
  type ItemFlowEvent,
  type ItemFlowPolicy,
} from "@/lib/english/listening/practice/flow";
import { projectRun } from "@/lib/english/listening/practice/view";
import { SET } from "../helpers/listeningPracticeFixture";

const ITEM = SET.items[0]!;
const SHAPE = {
  sentenceCount: 3,
  choiceCount: 5,
  answer: ITEM.answer,
  audioMs: 30_000,
  sentenceMs: [2_000, 3_000, 2_000],
};
const T0 = Date.parse("2026-12-10T10:00:00.000Z");
/** 씨앗이 있는 난수(mulberry32) — 같은 줄이 늘 다시 나온다 */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POLICIES: ItemFlowPolicy[] = (
  ["none", "all", "wrongOnly"] as const
).flatMap((dictationScope) =>
  (["basic", "advanced"] as const).flatMap((dictationForm) =>
    [true, false].flatMap((retryBelowPass) =>
      [undefined, true].map((revised) => ({
        dictationScope,
        dictationForm,
        passMark: 70,
        retryBelowPass,
        relistenAdvance: "manual" as const,
        ...(revised ? { revised } : {}),
      })),
    ),
  ),
);

/** 판 하나를 굴린다 — 사건은 그 단계에 맞는 것을 자주, 어긋난 것을 가끔 */
function walk(policy: ItemFlowPolicy, carried: boolean, seed: number) {
  const pick = seeded(seed);
  let now = T0;
  let state = startItem(
    SHAPE,
    policy,
    new Date(now).toISOString(),
    carried ? { examId: "e1" } : undefined,
  );
  const lines: string[] = [JSON.stringify(state)];
  for (let i = 0; i < 24; i++) {
    now += Math.floor(pick() * 40_000);
    const form = pick() < 0.9 ? state.dictation.form : "advanced";
    const any: ItemFlowEvent[] = [
      { type: "listened" },
      { type: "answer", choice: pick() < 0.5 ? SHAPE.answer : 1 },
      { type: "heard", sentence: Math.floor(pick() * 4) },
      { type: "translation", on: pick() < 0.6 },
      { type: "retry" },
      { type: "dictated", form, score: Math.floor(pick() * 101) },
    ];
    const fit: Record<string, number[]> = {
      listen: [0, 0, 1],
      question: [1],
      practice: [2, 2, 2, 2, 3, 4],
      dictation: [5],
      done: [0, 1],
    };
    const own = fit[state.phase]!;
    const event =
      pick() < 0.15
        ? any[Math.floor(pick() * any.length)]!
        : any[own[Math.floor(pick() * own.length)]!]!;
    const result = advanceItem(state, event, new Date(now).toISOString());
    lines.push(JSON.stringify([event, result]));
    if (result.ok) state = result.state;
    lines.push(JSON.stringify(itemRecord(state)));
    lines.push(
      JSON.stringify(
        projectRun(
          {
            id: "r1",
            revision: 1,
            set_id: SET.setId,
            set_version: 1,
            item_id: ITEM.itemId,
            homework_id: null,
            homework_date: null,
            state,
            dictation_result: null,
          },
          ITEM,
          "2026-12-10T10:00:00.000Z",
        ),
      ),
    );
  }
  return { lines, phase: state.phase };
}

describe("단계 구성이 없는 판 — 전과 글자 그대로", () => {
  it("정책 24 × 이어받기 2 × 줄 20 의 상태 · 거절 · 기록 · 학생에게 보낸 값", () => {
    const hash = createHash("sha256");
    const phases = new Set<string>();
    let lines = 0;
    POLICIES.forEach((policy, p) => {
      for (const carried of [false, true])
        for (let seed = 1; seed <= 20; seed++) {
          const out = walk(policy, carried, p * 1000 + seed);
          phases.add(out.phase);
          for (const line of out.lines) hash.update(line).update("\n");
          lines += out.lines.length;
        }
    });
    expect(POLICIES).toHaveLength(24);
    expect(lines).toBe(70_080);
    // 줄이 여러 단계에서 끝난다 — 한 단계에서만 맴돌면 잠근 것이 없다
    expect([...phases].sort()).toContain("done");
    expect(phases.size).toBeGreaterThan(2);
    expect(hash.digest("hex")).toBe(
      "c47da8909f49b0e161c933b80dedecef40c88e0d54a1f3d906875d1796a30058",
    );
  });
});
