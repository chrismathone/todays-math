// @vitest-environment node
/**
 * 과제의 «문제풀이 단계»(원장님 2026-12-22) — 칸의 차례 배열과, 서버의 상태 기계가 그 차례로만 넘기는가.
 */
import { describe, expect, it } from "vitest";
import {
  PRACTICE_BLOCKS_MAX,
  PRACTICE_BUILTIN_TEMPLATES,
  PRACTICE_DEFAULT_STEPS,
  practiceFlowStepsSchema,
  practicePath,
  practiceRelistens,
  practiceStepIssues,
  practiceStepsLine,
  settingsForSteps,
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
import { SET } from "../helpers/listeningPracticeFixture";

const T0 = "2026-12-22T01:00:00.000Z";
const SHAPE = {
  sentenceCount: 3,
  choiceCount: 5,
  answer: 2,
  audioMs: 30_000,
  sentenceMs: [2_000, 3_000, 2_000],
};
const ITEM = SET.items[0]!; // 정답 2

let n = 0;
const nid = () => `b${++n}`;
const B = {
  notice: (): PracticeBlock => ({ id: nid(), kind: "notice", who: "wrong" }),
  relisten: (
    over: Partial<Extract<PracticeBlock, { kind: "relisten" }>> = {},
  ): PracticeBlock => ({
    id: nid(),
    kind: "relisten",
    who: "wrong",
    text: "en",
    advance: "manual",
    ...over,
  }),
  retry: (
    over: Partial<Extract<PracticeBlock, { kind: "retry" }>> = {},
  ): PracticeBlock => ({
    id: nid(),
    kind: "retry",
    who: "wrong",
    until: "once",
    ...over,
  }),
  dictation: (
    over: Partial<Extract<PracticeBlock, { kind: "dictation" }>> = {},
  ): PracticeBlock => ({
    id: nid(),
    kind: "dictation",
    who: "wrong",
    form: "basic",
    until: "once",
    ko: false,
    ...over,
  }),
  explain: (who: "wrong" | "all" = "wrong"): PracticeBlock => ({
    id: nid(),
    kind: "explain",
    who,
  }),
};
const stepsOf = (
  blocks: PracticeBlock[],
  listen: PracticeFlowSteps["listen"] = "together",
): PracticeFlowSteps => ({ v: 1, listen, blocks });
const policyFor = (
  steps: PracticeFlowSteps,
  passMark = 70,
): ItemFlowPolicy => ({
  ...settingsForSteps(
    {
      dictationScope: "none" as const,
      dictationForm: "basic" as const,
      passMark,
      retryBelowPass: true,
    },
    steps,
  ),
  steps,
});

/** 시각은 사건마다 1분씩 — 이른 한계는 따로 본다 */
function machine(steps: PracticeFlowSteps, passMark?: number) {
  let clock = Date.parse(T0);
  let state = startItem(SHAPE, policyFor(steps, passMark), T0);
  const at = () => new Date((clock += 60_000)).toISOString();
  const api = {
    get state() {
      return state;
    },
    /** 지금 칸의 종류 — 듣기 · 문제면 «첫 문제», 끝이면 «끝» */
    get here(): string {
      if (state.phase === "done") return "끝";
      const block = steps.blocks[state.cursor!.at];
      return block ? block.kind : "첫 문제";
    },
    send(event: ItemFlowEvent) {
      const next = advanceItem(state, event, at());
      if (next.ok) state = next.state;
      return next.ok ? null : next.code;
    },
    must(event: ItemFlowEvent) {
      const code = api.send(event);
      if (code) throw new Error(`${event.type}: ${code}`);
      return api;
    },
    answer: (choice: number) => api.must({ type: "answer", choice }),
    hearAll() {
      for (let i = 0; i < 3; i++) api.must({ type: "heard", sentence: i });
      return api.must({ type: "next" });
    },
    dictate(score: number) {
      return api.must({
        type: "dictated",
        form: state.dictation.form,
        score,
      });
    },
    next: () => api.must({ type: "next" }),
  };
  return api;
}

/** 원장님의 예 — 틀림 안내 → 다시 듣기(영문) → 다시 풀기 → 다시 듣기(해석) → 받아쓰기(기본) → 받아쓰기(심화) → 해설 */
const example = () =>
  stepsOf([
    B.notice(),
    B.relisten(),
    B.retry(),
    B.relisten({ text: "enKo" }),
    B.dictation(),
    B.dictation({ form: "advanced" }),
    B.explain(),
  ]);

describe("칸의 차례 — 서버가 배열의 차례로만 넘긴다", () => {
  it("원장님의 예 — 틀린 학생이 끝까지(다시 풀기도 틀림)", () => {
    const m = machine(example());
    expect(m.state.phase).toBe("listen");
    m.answer(1);
    expect(m.here).toBe("notice");
    m.next();
    expect(m.here).toBe("relisten");
    m.hearAll();
    expect(m.state.phase).toBe("question");
    m.answer(3);
    expect(m.here).toBe("relisten");
    expect(m.state.practice?.translationOn).toBe(true);
    m.hearAll();
    expect(m.state).toMatchObject({
      phase: "dictation",
      dictation: { form: "basic" },
    });
    m.dictate(80);
    expect(m.state).toMatchObject({
      phase: "dictation",
      dictation: { form: "advanced" },
    });
    m.dictate(40);
    expect(m.here).toBe("explain");
    m.next();
    expect(m.state.phase).toBe("done");
    expect(m.state.finishedAt).not.toBeNull();
    expect(itemRecord(m.state)).toMatchObject({
      done: true,
      firstTryCorrect: false,
      wrongCount: 2,
      // 다시 듣기 칸 둘의 합
      sentencePlays: 6,
      heardCounts: [2, 2, 2],
      translationUsed: true,
    });
  });

  it("처음에 맞히면 «모든 문항» 칸만 지난다", () => {
    const m = machine(example());
    m.answer(2);
    expect(m.state.phase).toBe("done");

    const all = machine(
      stepsOf([
        B.notice(),
        B.relisten(),
        B.dictation({ who: "all" }),
        B.dictation({ form: "advanced" }),
        B.explain("all"),
      ]),
    );
    all.answer(2);
    expect(all.here).toBe("dictation");
    all.dictate(100);
    expect(all.here).toBe("explain");
    all.next();
    expect(all.state.phase).toBe("done");
  });

  it("다시 풀기에서 맞히면 남은 안내 · 다시 듣기 · 다시 풀기는 건너뛰고 받아쓰기 · 해설은 한다", () => {
    const m = machine(example());
    m.answer(1).next().hearAll().answer(2);
    expect(m.state).toMatchObject({
      phase: "dictation",
      dictation: { form: "basic" },
    });
    m.dictate(90).dictate(90);
    expect(m.here).toBe("explain");
  });

  it("같은 단계를 두 번 — 다시 듣기를 이어 두 번 놓으면 두 번 다 듣는다", () => {
    const m = machine(stepsOf([B.relisten(), B.relisten({ text: "none" })]));
    m.answer(1).hearAll();
    expect(m.here).toBe("relisten");
    expect(m.state.practice?.heard).toEqual([]);
    m.hearAll();
    expect(m.state.phase).toBe("done");
    expect(m.state.sentencePlays).toBe(6);
  });

  it("맞힐 때까지 다시 풀기 — 또 틀리면 앞 문제 뒤의 첫 칸부터, 맞히면 다음으로", () => {
    const m = machine(
      stepsOf([
        B.notice(),
        B.relisten(),
        B.retry(),
        B.relisten({ text: "enKo" }),
        B.retry({ until: "correct" }),
        B.dictation(),
      ]),
    );
    m.answer(1).next().hearAll().answer(1);
    expect(m.state.cursor?.at).toBe(3);
    m.hearAll().answer(4);
    // 첫 칸(안내)이 아니라 앞 다시 풀기 뒤의 다시 듣기로
    expect(m.state.cursor?.at).toBe(3);
    m.hearAll().answer(2);
    expect(m.state.phase).toBe("dictation");
    m.dictate(0);
    expect(m.state.phase).toBe("done");
    expect(m.state.wrongCount).toBe(3);
  });

  it("칸이 없으면 답하고 끝 — 틀려도 끝", () => {
    const m = machine(stepsOf([]));
    m.answer(1);
    expect(m.state.phase).toBe("done");
    expect(m.state.firstTryCorrect).toBe(false);
  });

  it("듣고 나서 보기 — 듣는 동안의 답은 거절 · 함께 보기 — 듣는 도중에도 답한다", () => {
    const after = machine(stepsOf([], "after"));
    expect(after.send({ type: "answer", choice: 2 })).toBe("OUT_OF_ORDER");
    after.must({ type: "listened" }).answer(2);
    expect(after.state.phase).toBe("done");
    const together = machine(stepsOf([]));
    together.answer(2);
    expect(together.state.phase).toBe("done");
  });

  it("차례에 없는 요청은 거절 — 건너뛰기 · 덜 듣고 넘기기 · 해석 없는 칸의 해석 · 다른 형의 받아쓰기", () => {
    const m = machine(example());
    expect(m.send({ type: "next" })).toBe("OUT_OF_ORDER");
    m.answer(1);
    expect(m.send({ type: "answer", choice: 2 })).toBe("OUT_OF_ORDER");
    expect(m.send({ type: "heard", sentence: 0 })).toBe("OUT_OF_ORDER");
    expect(m.send({ type: "dictated", form: "basic", score: 100 })).toBe(
      "OUT_OF_ORDER",
    );
    m.next();
    expect(m.send({ type: "translation", on: true })).toBe(
      "TRANSLATION_LOCKED",
    );
    m.must({ type: "heard", sentence: 0 });
    expect(m.send({ type: "next" })).toBe("NOT_ALL_HEARD");
    m.must({ type: "heard", sentence: 1 })
      .must({ type: "heard", sentence: 2 })
      .next()
      .answer(2);
    expect(m.send({ type: "dictated", form: "advanced", score: 100 })).toBe(
      "INVALID",
    );
    // 다음 칸이 심화형이라도 지금 칸의 형만
    m.dictate(100);
    expect(m.send({ type: "dictated", form: "basic", score: 100 })).toBe(
      "INVALID",
    );
  });

  it("구성이 없는 판에는 «다음 칸» 사건이 없다", () => {
    const state = startItem(
      SHAPE,
      {
        dictationScope: "all",
        dictationForm: "basic",
        passMark: 70,
        retryBelowPass: false,
      },
      T0,
    );
    expect(advanceItem(state, { type: "next" }, T0)).toMatchObject({
      ok: false,
      code: "OUT_OF_ORDER",
    });
  });

  it("배속 1.75 로 들은 것까지 받는다 — 그보다 이르면 거절", () => {
    const at = (ms: number) => new Date(Date.parse(T0) + ms).toISOString();
    const state = startItem(SHAPE, policyFor(stepsOf([], "after")), T0);
    // 30초 ÷ 1.75 − 1초 = 16.14초
    expect(advanceItem(state, { type: "listened" }, at(16_000)).ok).toBe(false);
    expect(advanceItem(state, { type: "listened" }, at(16_200)).ok).toBe(true);
    const wrong = advanceItem(
      startItem(SHAPE, policyFor(stepsOf([B.relisten()])), T0),
      { type: "answer", choice: 1 },
      T0,
    );
    if (!wrong.ok) throw new Error(wrong.code);
    // 둘째 문장 3초 ÷ 1.75 − 1초 = 0.71초
    const hear = (ms: number) =>
      advanceItem(wrong.state, { type: "heard", sentence: 1 }, at(ms)).ok;
    expect(hear(700)).toBe(false);
    expect(hear(720)).toBe(true);
  });
});

describe("받아쓰기를 언제 마치나 · 점수는 첫 받아쓰기 칸의 것", () => {
  it("한 번 — 미달이어도 다음 · 합격선까지 — 미달이면 다시 · 맞힐 때까지 — 100 이어야 다음", () => {
    const once = machine(stepsOf([B.dictation()]));
    once.answer(1).dictate(10);
    expect(once.state.phase).toBe("done");

    const pass = machine(stepsOf([B.dictation({ until: "pass" })]));
    pass.answer(1).dictate(60);
    expect(pass.state.phase).toBe("dictation");
    pass.dictate(70);
    expect(pass.state.phase).toBe("done");

    const correct = machine(stepsOf([B.dictation({ until: "correct" })]));
    correct.answer(1).dictate(90);
    expect(correct.state.phase).toBe("dictation");
    correct.dictate(100);
    expect(correct.state.phase).toBe("done");
  });

  it("받아쓰기 칸이 둘이면 — 첫 점수 · 마지막 점수 · 합격 · 형 · 횟수가 모두 첫 칸의 것", () => {
    const m = machine(
      stepsOf([
        B.dictation({ until: "pass" }),
        B.dictation({ form: "advanced" }),
      ]),
    );
    m.answer(1).dictate(50).dictate(80).dictate(20);
    expect(m.state.phase).toBe("done");
    expect(itemRecord(m.state)).toMatchObject({
      dictationForm: "basic",
      dictationFirstScore: 50,
      dictationFirstPassed: false,
      dictationScore: 80,
      dictationPassed: true,
      dictationAttempts: 2,
    });
  });

  it("맞힌 학생의 첫 칸은 그 학생이 처음 한 칸이다(«틀린 문항만» 칸은 건너뛰었으니까)", () => {
    const m = machine(
      stepsOf([B.dictation(), B.dictation({ form: "advanced", who: "all" })]),
    );
    m.answer(2).dictate(65);
    expect(itemRecord(m.state)).toMatchObject({
      dictationForm: "advanced",
      dictationFirstScore: 65,
      dictationAttempts: 1,
    });
  });

  it("되돌아와 같은 칸을 다시 하면 그 칸의 다시로 센다", () => {
    const m = machine(stepsOf([B.dictation(), B.retry({ until: "correct" })]));
    m.answer(1).dictate(30).answer(1).dictate(90).answer(2);
    expect(m.state.phase).toBe("done");
    expect(itemRecord(m.state)).toMatchObject({
      dictationFirstScore: 30,
      dictationScore: 90,
      dictationAttempts: 2,
    });
  });
});

describe("지금 흐름도 이 배열로 적힌다", () => {
  /** 구성이 없는 판 — 같은 답을 넣어 끝까지 */
  function plain(policy: ItemFlowPolicy, events: ItemFlowEvent[]) {
    let clock = Date.parse(T0);
    let state: ItemFlowState = startItem(SHAPE, policy, T0);
    const trail = [state.phase];
    for (const event of events) {
      const next = advanceItem(
        state,
        event,
        new Date((clock += 60_000)).toISOString(),
      );
      if (!next.ok) throw new Error(`${event.type}: ${next.code}`);
      state = next.state;
      trail.push(state.phase);
    }
    return { trail, record: itemRecord(state) };
  }
  const base = {
    dictationForm: "basic" as const,
    passMark: 70,
    retryBelowPass: true,
  };

  it("첫 기본 틀 = 수정안(지금 학생 화면) — 맞힘 · 틀림의 단계와 기록이 같다", () => {
    const revised = {
      ...base,
      dictationScope: "wrongOnly" as const,
      revised: true,
    };
    const steps = policyFor(PRACTICE_DEFAULT_STEPS);
    for (const events of [
      [{ type: "answer", choice: 2 }],
      [{ type: "listened" }, { type: "answer", choice: 2 }],
      [
        { type: "answer", choice: 1 },
        { type: "dictated", form: "basic", score: 100 },
      ],
      [
        { type: "listened" },
        { type: "answer", choice: 1 },
        { type: "dictated", form: "basic", score: 100 },
      ],
    ] as ItemFlowEvent[][])
      expect(plain(steps, events)).toEqual(plain(revised, events));
  });

  it("혼자 연습(옛 흐름) — 다시 듣기 · 다시 풀기를 맞힐 때까지 · 모든 문항 받아쓰기", () => {
    const self = {
      ...base,
      dictationScope: "all" as const,
      retryBelowPass: false,
    };
    const steps = policyFor(
      stepsOf(
        [
          B.relisten(),
          B.retry(),
          B.relisten({ text: "enKo" }),
          B.retry({ until: "correct" }),
          B.dictation({ who: "all" }),
        ],
        "after",
      ),
    );
    const hear = [0, 1, 2].map((sentence) => ({
      type: "heard" as const,
      sentence,
    }));
    const end = [
      { type: "answer", choice: 2 },
      { type: "dictated", form: "basic", score: 40 },
    ];
    /** `go` = 다시 듣기를 마치는 사건 — 옛 흐름은 `retry` · 칸은 `next` */
    const wrongTimes = (times: number, go: "retry" | "next", on: boolean) =>
      [
        { type: "listened" },
        ...Array.from({ length: times }, (_, i) => [
          { type: "answer", choice: 1 },
          // 옛 흐름의 해석은 두 번째부터 켤 수 있다 — 칸은 처음부터 켜져 있다
          ...(on && i === 1 ? [{ type: "translation", on: true }] : []),
          ...hear,
          { type: go },
        ]).flat(),
        ...end,
      ] as ItemFlowEvent[];
    for (const times of [0, 1, 2, 3])
      expect(plain(steps, wrongTimes(times, "next", false)).record).toEqual({
        ...plain(self, wrongTimes(times, "retry", true)).record,
        // 해석 사건 하나만큼 시각이 다르다
        elapsedMs: expect.any(Number),
      });
  });
});

describe("막는 것은 까닭이 분명한 것만", () => {
  const issue = (blocks: PracticeBlock[]) =>
    practiceStepIssues(blocks).map((i) => [i.at, i.message.slice(0, 11)]);

  it("다시 볼 것 없는 다시 풀기 — 맨 앞 · 안내만 뒤 · 다시 풀기 바로 뒤", () => {
    expect(issue([B.retry()])).toEqual([[0, "다시 풀기 앞에 다시"]]);
    expect(issue([B.notice(), B.retry()])).toHaveLength(1);
    expect(issue([B.relisten(), B.retry(), B.retry()])).toEqual([
      [2, "다시 풀기 앞에 다시"],
    ]);
    expect(issue([B.dictation(), B.retry({ until: "correct" })])).toEqual([]);
    expect(issue([B.explain(), B.retry()])).toEqual([]);
  });

  it("모든 문항이 다시 풀려면 볼 것도 모든 문항이", () => {
    expect(issue([B.relisten(), B.retry({ who: "all" })])).toEqual([
      [1, "«모든 문항»이 다시"],
    ]);
    expect(
      issue([B.relisten({ who: "all" }), B.retry({ who: "all" })]),
    ).toEqual([]);
  });

  it("계약도 같은 까닭으로 거절한다 · 칸은 12개까지 · 모르는 칸은 거절", () => {
    const parsed = practiceFlowStepsSchema.safeParse(stepsOf([B.retry()]));
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]).toMatchObject({ path: ["blocks", 0] });
    expect(parsed.error?.issues[0]?.message).toContain("다시 볼 것 없이");
    const many = (count: number) =>
      practiceFlowStepsSchema.safeParse(
        stepsOf(Array.from({ length: count }, () => B.dictation())),
      ).success;
    expect(many(PRACTICE_BLOCKS_MAX)).toBe(true);
    expect(many(PRACTICE_BLOCKS_MAX + 1)).toBe(false);
    expect(
      practiceFlowStepsSchema.safeParse({
        v: 1,
        listen: "together",
        blocks: [{ id: "a", kind: "song", who: "all" }],
      }).success,
    ).toBe(false);
    const twin = B.dictation();
    expect(
      practiceFlowStepsSchema.safeParse(stepsOf([twin, twin])).success,
    ).toBe(false);
  });

  it("틀림 안내는 «틀린 문항만» 하나다", () => {
    expect(
      practiceFlowStepsSchema.safeParse(
        stepsOf([{ id: "a", kind: "notice", who: "all" } as never]),
      ).success,
    ).toBe(false);
  });

  it("받는 구성은 어떤 답을 해도 끝이 난다 — 두세 칸의 모든 짝을 굴린다", () => {
    const kinds: (() => PracticeBlock)[] = [
      B.notice,
      () => B.relisten(),
      () => B.relisten({ who: "all", text: "enKo" }),
      () => B.retry(),
      () => B.retry({ until: "correct" }),
      () => B.retry({ who: "all", until: "correct" }),
      () => B.dictation({ until: "pass" }),
      () => B.dictation({ who: "all", until: "correct", form: "advanced" }),
      () => B.explain("all"),
    ];
    let tried = 0;
    for (const a of kinds)
      for (const b of kinds)
        for (const c of [null, ...kinds]) {
          const steps = stepsOf([a(), b(), ...(c ? [c()] : [])]);
          if (!practiceFlowStepsSchema.safeParse(steps).success) continue;
          tried++;
          for (const first of [1, 2]) {
            const m = machine(steps);
            m.answer(first);
            // 다시 풀기는 두 번 더 틀린 뒤 맞힌다 · 받아쓰기는 한 번 미달 뒤 만점
            let wrongs = 2;
            let low = true;
            for (let i = 0; m.state.phase !== "done"; i++) {
              if (i > 60)
                throw new Error(`끝나지 않음 ${JSON.stringify(steps)}`);
              if (m.state.phase === "question") m.answer(wrongs-- > 0 ? 1 : 2);
              else if (m.state.phase === "dictation") {
                m.dictate(low ? 50 : 100);
                low = !low;
              } else if (m.here === "relisten") m.hearAll();
              else m.next();
            }
          }
        }
    expect(tried).toBeGreaterThan(300);
  });
});

describe("화면에 적는 차례 · 옛 칸으로 옮기기", () => {
  it("틀린 학생 · 맞힌 학생이 지나는 칸", () => {
    const steps = example();
    expect(practicePath(steps, "wrong")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(practicePath(steps, "right")).toEqual([]);
    // 맞힐 때까지 푼 뒤의 «틀린 문항만» 다시 듣기는 아무도 지나지 않는다
    const dead = stepsOf([
      B.relisten(),
      B.retry({ until: "correct" }),
      B.relisten({ text: "enKo" }),
      B.dictation({ who: "all" }),
    ]);
    expect(practicePath(dead, "wrong")).toEqual([0, 1, 3]);
    expect(practicePath(dead, "right")).toEqual([3]);
  });

  it("한 줄 요약", () => {
    expect(practiceStepsLine(PRACTICE_DEFAULT_STEPS)).toBe(
      "듣기 · 문제 함께 → 받아쓰기(기본형 · 맞힐 때까지)",
    );
    expect(practiceStepsLine(stepsOf([], "after"))).toBe("듣고 나서 문제");
  });

  it("설정의 옛 칸 — 받아쓰기 없음 · 틀린 문항 · 전부 · 첫 칸의 형", () => {
    const base = {
      dictationScope: "all" as const,
      dictationForm: "advanced" as const,
      retryBelowPass: false,
      relistenAdvance: "manual" as const,
      passMark: 80,
    };
    expect(settingsForSteps(base, stepsOf([B.explain()]))).toEqual({
      ...base,
      dictationScope: "none",
      dictationForm: "basic",
      retryBelowPass: true,
    });
    expect(
      settingsForSteps(
        base,
        stepsOf([
          B.relisten({ advance: "auto" }),
          B.dictation({ until: "pass" }),
          B.dictation({ who: "all", form: "advanced" }),
        ]),
      ),
    ).toEqual({
      dictationScope: "all",
      dictationForm: "basic",
      retryBelowPass: true,
      relistenAdvance: "auto",
      passMark: 80,
    });
    expect(practiceRelistens(null)).toBeNull();
    expect(practiceRelistens(stepsOf([]))).toBe(false);
    expect(practiceRelistens(example())).toBe(true);
  });

  it("코드에 든 기본 틀은 계약을 지난다 · «실전처럼»은 맨 끝", () => {
    expect(PRACTICE_BUILTIN_TEMPLATES).toHaveLength(4);
    expect(PRACTICE_BUILTIN_TEMPLATES.map((t) => t.mode)).toEqual([
      undefined,
      undefined,
      undefined,
      "exam",
    ]);
    for (const t of PRACTICE_BUILTIN_TEMPLATES) {
      expect(t.id).toMatch(/^builtin:/);
      expect(practiceFlowStepsSchema.parse(t.steps)).toEqual(t.steps);
    }
  });
});

describe("학생에게 보내는 값 — 차례 전에 정답 · 대본 · 해석이 새지 않는다", () => {
  const viewOf = (state: ItemFlowState) =>
    projectRun(
      {
        id: "r1",
        revision: 1,
        set_id: SET.setId,
        set_version: 1,
        item_id: ITEM.itemId,
        homework_id: "h1",
        homework_date: "2026-12-22",
        state,
        dictation_result: null,
      },
      ITEM,
      T0,
    );

  it("듣고 나서 보기면 듣는 동안 발문이 없다 · 함께 보기면 있다", () => {
    expect(viewOf(machine(stepsOf([], "after")).state).question).toBeNull();
    const v = viewOf(machine(example()).state);
    expect(v.question?.stemKo).toBe("1번 발문");
    expect(v.steps).toMatchObject({ listen: "together", block: null });
    expect(v.revised).toBeUndefined();
  });

  it("칸마다 그 칸의 것만", () => {
    const m = machine(
      stepsOf([
        B.notice(),
        B.relisten({ text: "none" }),
        B.relisten({ advance: "auto" }),
        B.relisten({ text: "enKo" }),
        B.dictation({ until: "pass" }),
        B.dictation({ ko: true }),
        B.explain(),
      ]),
    );
    const text = () => JSON.stringify(viewOf(m.state));
    m.answer(1);
    let v = viewOf(m.state);
    expect(v.steps?.block?.kind).toBe("notice");
    expect(v.practice).toBeNull();
    expect(text()).not.toMatch(/apples|사과|correctAnswer/);
    m.next();
    v = viewOf(m.state);
    expect(v.practice?.sentences).toHaveLength(3);
    expect(v.practice?.translationAllowed).toBe(false);
    expect(text()).not.toMatch(/apples|사과|correctAnswer/);
    m.hearAll();
    v = viewOf(m.state);
    expect(v.relistenAdvance).toBe("auto");
    expect(v.practice?.sentences[0]?.en).toBe("Do you like apples?");
    expect(text()).not.toMatch(/사과|correctAnswer/);
    m.hearAll();
    v = viewOf(m.state);
    expect(v.practice).toMatchObject({
      translationAllowed: true,
      translationOn: true,
    });
    expect(v.practice?.sentences[0]?.ko).toBe("사과 좋아해?");
    m.hearAll();
    v = viewOf(m.state);
    expect(v.dictation).toMatchObject({ attempts: 0, lastScore: null });
    expect(v.dictation?.sheet[0]?.ko).toBeUndefined();
    const turn = v.steps!.turn;
    m.dictate(20);
    v = viewOf(m.state);
    expect(v.dictation).toMatchObject({ attempts: 1, lastScore: 20 });
    expect(v.steps!.turn).toBe(turn);
    m.dictate(90);
    v = viewOf(m.state);
    // 둘째 받아쓰기 칸 — 앞 칸의 횟수 · 점수가 따라오지 않는다
    expect(v.dictation).toMatchObject({ attempts: 0, lastScore: null });
    expect(v.dictation?.sheet[0]?.ko).toBe("사과 좋아해?");
    expect(v.steps!.turn).toBe(turn + 1);
    expect(v.steps?.explain).toBeNull();
    m.dictate(90);
    v = viewOf(m.state);
    expect(v.steps?.explain).toMatchObject({ correctAnswer: 2 });
    expect(v.steps?.explain?.script[0]).toMatchObject({
      en: "Do you like apples?",
      ko: "사과 좋아해?",
    });
    expect(v.result).toBeNull();
  });
});
