/**
 * 문장마다 시각이 없는 문항의 단계 — 받아쓰기 · 문장 다시 듣기 대신 통째로 다시 듣고 다시 푼다(원장님 2026-12-22).
 */
import { describe, expect, it } from "vitest";
import type { OwnListeningItem } from "@/contracts/listeningPracticeOwn.contract";
import {
  PRACTICE_BUILTIN_TEMPLATES,
  practiceFlowStepsSchema,
  practiceStepIssues,
  practiceStepsLine,
  type PracticeBlock,
  type PracticeFlowSteps,
} from "@/contracts/listeningPracticeSteps.contract";
import {
  advanceItem,
  itemRecord,
  startItem,
  type ItemFlowEvent,
  type ItemFlowPolicy,
  type ItemFlowState,
} from "@/lib/english/listening/practice/flow";
import { projectRun } from "@/lib/english/listening/practice/view";
import {
  itemShape,
  wholeListenPolicy,
  wholeListenSteps,
} from "@/lib/english/listening/practice/wholeListen";

const item: OwnListeningItem = {
  itemId: "00000000-0000-4000-8000-000000000001",
  number: 3,
  type: "unknown",
  stemKo: "대화를 듣고 알맞은 것을 고르시오.",
  choices: ["one", "two", "three"].map((text) => ({ kind: "text", text })),
  answer: 2,
  audio: {
    assetId: "00000000-0000-4000-8000-000000000002",
    startMs: 5_000,
    endMs: 25_000,
  },
  sentences: [],
  script: [
    { speaker: "M", en: "Hello there.", ko: "안녕." },
    { speaker: "W", en: "It is late.", ko: "늦었어." },
  ],
};
const steps = (...blocks: PracticeBlock[]): PracticeFlowSteps => ({
  v: 1,
  listen: "together",
  blocks,
});
const dictation = (
  id: string,
  who: "wrong" | "all" = "wrong",
): PracticeBlock => ({
  id,
  kind: "dictation",
  who,
  form: "basic",
  until: "correct",
  ko: true,
});
const retry = (
  id: string,
  who: "wrong" | "all" = "wrong",
  until: "once" | "correct" = "once",
): PracticeBlock => ({ id, kind: "retry", who, until });
const line = (from: PracticeFlowSteps) =>
  practiceStepsLine(wholeListenSteps(from));
const builtin = (name: string) =>
  PRACTICE_BUILTIN_TEMPLATES.find((t) => t.id === `builtin:${name}`)!.steps;

describe("받아쓰기를 뺀 단계", () => {
  it("기본 틀은 받아쓰기 자리에서 통째로 다시 듣고 맞힐 때까지 푼다", () => {
    expect(line(builtin("basic"))).toBe(
      "듣기 · 문제 함께 → 다시 듣기(영문) → 다시 풀기(맞힐 때까지)",
    );
    expect(line(builtin("dictation"))).toBe(
      "듣기 · 문제 함께 → 다시 듣기(영문) → 다시 풀기(맞힐 때까지) → 정답 · 해설",
    );
    // 다시 풀기가 이미 있으면 받아쓰기만 빠진다
    expect(line(builtin("careful"))).toBe(
      "듣기 · 문제 함께 → 틀림 안내 → 다시 듣기(영문) → 다시 풀기(한 번) → 다시 듣기(영문과 해석) → 다시 풀기(맞힐 때까지)",
    );
  });

  it("받아쓰기를 보고 다시 풀던 자리에는 다시 듣기가 선다 — 모든 문항이 풀면 모든 문항이 듣는다", () => {
    const { blocks } = wholeListenSteps(
      steps(dictation("d1", "all"), retry("r1", "all")),
    );
    expect(blocks.map(({ id, kind, who }) => [id, kind, who])).toEqual([
      ["d1", "relisten", "all"],
      ["r1", "retry", "all"],
    ]);
  });

  it("받아쓰기가 없는 단계는 그대로다", () => {
    for (const same of [
      steps(),
      steps({ id: "e", kind: "explain", who: "all" }),
    ])
      expect(wholeListenSteps(same)).toBe(same);
  });

  it("어떤 단계를 넣어도 받아쓰기가 없고 계약을 지킨다", () => {
    const pool: ((id: string) => PracticeBlock)[] = [
      (id) => ({ id, kind: "notice", who: "wrong" }),
      (id) => ({
        id,
        kind: "relisten",
        who: "wrong",
        text: "none",
        advance: "auto",
      }),
      (id) => ({ id, kind: "explain", who: "all" }),
      (id) => dictation(id),
      (id) => dictation(id, "all"),
      (id) => retry(id),
      (id) => retry(id, "all", "correct"),
      (id) => retry(id, "wrong", "correct"),
    ];
    let seed = 7;
    const next = () => (seed = (seed * 48_271) % 2_147_483_647);
    let valid = 0;
    for (let i = 0; i < 4_000; i++) {
      const blocks = Array.from({ length: 1 + (next() % 12) }, (_, at) =>
        pool[next() % (i % 2 ? 5 : pool.length)]!(
          at ? `b${at}` : "retry-whole",
        ),
      );
      if (practiceStepIssues(blocks).length) continue;
      valid++;
      const out = wholeListenSteps(steps(...blocks));
      practiceFlowStepsSchema.parse(out);
      expect(out.blocks.some(({ kind }) => kind === "dictation")).toBe(false);
    }
    expect(valid).toBeGreaterThan(1_000);
  });
});

describe("시각이 없는 문항을 끝까지 푼다", () => {
  const policy: ItemFlowPolicy = {
    dictationScope: "wrongOnly",
    dictationForm: "basic",
    passMark: 70,
    retryBelowPass: true,
  };
  const at = (second: number) =>
    new Date(Date.UTC(2026, 11, 23) + second * 1000).toISOString();
  const send = (
    state: ItemFlowState,
    event: ItemFlowEvent,
    second: number,
  ): ItemFlowState => {
    const result = advanceItem(state, event, at(second));
    if (!result.ok) throw new Error(result.code);
    return result.state;
  };
  const view = (state: ItemFlowState) =>
    projectRun(
      {
        id: "run",
        revision: 1,
        set_id: "set",
        set_version: 1,
        item_id: item.itemId,
        homework_id: "hw",
        homework_date: "2026-12-23",
        state,
        dictation_result: null,
      },
      item,
      at(0),
    );

  it.each([
    ["단계가 있는 과제", { ...policy, steps: builtin("basic") }],
    ["단계가 없는 옛 꼴", policy],
  ])("%s — 틀리면 음원 전체를 다시 듣고 맞힐 때까지 푼다", (_, given) => {
    let state = startItem(itemShape(item), wholeListenPolicy(given), at(0));
    expect(state.item).toEqual({
      sentenceCount: 1,
      choiceCount: 3,
      answer: 2,
      audioMs: 20_000,
      sentenceMs: [20_000],
    });
    state = send(state, { type: "answer", choice: 1 }, 10);
    let shown = view(state);
    expect(shown.phase).toBe("practice");
    // 문장이 아니라 음원 구간 하나다 — 대본 글에는 시각이 없다
    expect(shown.whole).toBe(true);
    expect(shown.sentenceTimes).toEqual([
      { index: 0, startMs: 5_000, endMs: 25_000 },
    ]);
    expect(shown.practice!.sentences).toEqual([
      { index: 0, speaker: "M", en: "Hello there." },
      { index: 1, speaker: "W", en: "It is late." },
    ]);
    expect(shown.dictation).toBeNull();
    expect(shown.result).toBeNull();
    // 다 듣기 전에는 넘어가지 않는다
    expect(advanceItem(state, { type: "next" }, at(12))).toMatchObject({
      ok: false,
      code: "NOT_ALL_HEARD",
    });
    expect(
      advanceItem(state, { type: "heard", sentence: 0 }, at(12)),
    ).toMatchObject({ ok: false, code: "TOO_EARLY" });
    state = send(state, { type: "heard", sentence: 0 }, 31);
    state = send(state, { type: "next" }, 32);
    expect(state.phase).toBe("question");
    // 또 틀리면 다시 듣기부터
    state = send(state, { type: "answer", choice: 3 }, 33);
    expect(view(state).practice?.heard).toEqual([]);
    state = send(state, { type: "heard", sentence: 0 }, 60);
    state = send(state, { type: "next" }, 61);
    state = send(state, { type: "answer", choice: 2 }, 62);
    shown = view(state);
    expect(shown.phase).toBe("done");
    expect(shown.result).toMatchObject({
      correctAnswer: 2,
      script: [
        { index: 0, speaker: "M", en: "Hello there.", ko: "안녕." },
        { index: 1, speaker: "W", en: "It is late.", ko: "늦었어." },
      ],
      dictation: null,
    });
    expect(itemRecord(state)).toMatchObject({
      done: true,
      firstTryCorrect: false,
      wrongCount: 2,
      sentencePlays: 2,
      dictationAttempts: 0,
    });
  });

  it("맞히면 끝난다", () => {
    const state = startItem(itemShape(item), wholeListenPolicy(policy), at(0));
    expect(send(state, { type: "answer", choice: 2 }, 1).phase).toBe("done");
  });

  it("받아쓰기 없는 과제는 틀려도 다시 듣지 않는다", () => {
    const state = startItem(
      itemShape(item),
      wholeListenPolicy({ ...policy, dictationScope: "none" }),
      at(0),
    );
    expect(send(state, { type: "answer", choice: 1 }, 1).phase).toBe("done");
  });

  it("«대본 없이» 듣는 칸에는 글이 나가지 않는다", () => {
    const quiet = steps(
      {
        id: "a",
        kind: "relisten",
        who: "wrong",
        text: "none",
        advance: "manual",
      },
      retry("b"),
    );
    const state = send(
      startItem(
        itemShape(item),
        wholeListenPolicy({ ...policy, steps: quiet }),
        at(0),
      ),
      { type: "answer", choice: 1 },
      1,
    );
    expect(view(state).practice!.sentences).toEqual([]);
    expect(JSON.stringify(view(state))).not.toContain("Hello");
  });
});
