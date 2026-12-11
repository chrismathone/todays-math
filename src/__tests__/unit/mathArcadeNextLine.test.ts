/**
 * 수학 오락실 E «다음 줄 고르기» — 한 판의 계산(`src/lib/math-arcade/nextLine.ts`).
 *
 * 화면 없이 판만 돌린다. 정답 번호는 판이 쓰는 값(`answerIndex`)이 아니라 엔진의 바른 풀이(`solvePath`)에서
 * 따로 구한다 — 판이 «맞다»고 한 줄이 정말 다음 줄인지를 같은 값으로 되묻지 않으려고.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  NEXT_LINE_PROBLEMS,
  NEXT_LINE_TARGET_MS,
  nextLineContinue,
  nextLinePick,
  nextLineStart,
  nextLineSummary,
  nextLineView,
  type NextLineState,
} from "@/lib/math-arcade/nextLine";
import { streakWindowMs } from "@/lib/math-arcade/streak";
import type { ArcadeMark } from "@/lib/math-arcade/types";
import { solutionOf, toLatex } from "@/lib/stepwise/equation";
import {
  STEP_RULE,
  actionFor,
  solvePath,
  type buildGuidedItem,
  type GuidedItem,
  type GuidedStep,
} from "@/lib/stepwise/generate";

type EngineCall = Parameters<typeof buildGuidedItem>;

/**
 * 엔진이 지은 문항을 시험에서 바꿔 끼우고(기본은 그대로 둔다), 엔진을 어떻게 불렀는지 적어 둔다.
 * 지금 엔진은 1 ~ 3단에서 «보기가 하나뿐인 단계»를 내지 않고 같은 식도 거의 겹치지 않는다 —
 * 그 길을 일부러 밟으려면 엔진의 답을 손봐야 한다. 판의 계산은 진짜 엔진 그대로다.
 */
const engine = vi.hoisted(() => ({
  reshape: null as ((item: GuidedItem, call: number) => GuidedItem) | null,
  calls: 0,
  seen: [] as EngineCall[],
}));

vi.mock("@/lib/stepwise/generate", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/stepwise/generate")>();
  return {
    ...actual,
    buildGuidedItem: (...args: EngineCall) => {
      const item = actual.buildGuidedItem(...args);
      engine.calls += 1;
      engine.seen.push(args);
      return engine.reshape ? engine.reshape(item, engine.calls) : item;
    },
  };
});

afterEach(() => {
  engine.reshape = null;
  engine.calls = 0;
  engine.seen = [];
});

const SEEDS = Array.from({ length: 50 }, (_, i) => i * 7919 + 13);
/** «제때»의 끝 — 목표 시간의 1.5배(한 걸음 복습과 같은 잣대). */
const WINDOW = streakWindowMs(NEXT_LINE_TARGET_MS);
const IN_TIME = 3000;
const LATE = WINDOW + 1;

const revive = (state: NextLineState): NextLineState =>
  JSON.parse(JSON.stringify(state));

const itemNow = (state: NextLineState): GuidedItem =>
  state.items[state.problem];
const stepNow = (state: NextLineState): GuidedStep =>
  itemNow(state).steps[state.step];
const askedSteps = (item: GuidedItem) =>
  item.steps.filter((step) => step.choices.length > 1);
const askedTotal = (state: NextLineState) =>
  state.items.reduce((n, item) => n + askedSteps(item).length, 0);

/** 지금 묻는 줄의 정답 번호 — 엔진의 바른 풀이에서 따로 구한다. */
function rightIndex(state: NextLineState): number {
  const target = toLatex(solvePath(itemNow(state).problem.eq)[state.step].eq);
  const index = nextLineView(state).choices.findIndex(
    (choice) => choice.latex === target,
  );
  if (index < 0) throw new Error(`보기에 바른 다음 줄이 없다: ${target}`);
  return index;
}

/** 아직 고를 수 있는 오답 번호. */
function wrongIndex(state: NextLineState): number {
  const right = rightIndex(state);
  const index = nextLineView(state).choices.findIndex(
    (choice, i) => i !== right && !choice.disabled,
  );
  if (index < 0) throw new Error("고를 수 있는 오답이 없다");
  return index;
}

const pickRight = (state: NextLineState, ms = IN_TIME) =>
  nextLinePick(state, rightIndex(state), ms);
const pickWrong = (state: NextLineState, ms = IN_TIME) =>
  nextLinePick(state, wrongIndex(state), ms);
const pass = (state: NextLineState, ms = IN_TIME) =>
  nextLinePick(state, null, ms);

/** 다음 물음(또는 판의 끝)까지 넘긴다. */
function toQuestion(state: NextLineState): NextLineState {
  let s = state;
  for (let guard = 0; s.phase !== "asking" && s.phase !== "done"; guard++) {
    if (guard > 10) throw new Error("물음으로 돌아오지 않는다");
    s = nextLineContinue(s);
  }
  return s;
}

/** 늘 첫 답에 맞히며 끝까지 — 문제마다 다 쓴 칠판(줄의 식)을 모은다. */
function playAllRight(start: NextLineState): {
  end: NextLineState;
  boards: string[][];
} {
  const boards: string[][] = [];
  let s = start;
  for (let guard = 0; s.phase !== "done"; guard++) {
    if (guard > 100) throw new Error("끝나지 않는 판");
    if (s.phase === "asking") {
      s = pickRight(s);
      continue;
    }
    // 줄을 쓴 뒤의 칠판 — 그 문제의 마지막 줄 뒤에 본 것이 «다 쓴 칠판»으로 남는다
    boards[s.problem] = nextLineView(s).lines.map((line) => line.latex);
    s = nextLineContinue(s);
  }
  return { end: s, boards };
}

type Move = "right" | "late" | "wrong" | "pass";
/** 줄마다 돌려 쓰는 답의 꼴(첫 답 · 첫 답이 틀렸을 때의 둘째 답) — 판이 갈 수 있는 길을 다 밟는다. */
const PATTERNS: readonly (readonly [Move, Move?])[] = [
  ["right"],
  ["wrong", "right"],
  ["wrong", "wrong"],
  ["pass"],
  ["wrong", "pass"],
  ["late"],
];
const MARK_OF: Record<Move, ArcadeMark> = {
  right: "right",
  late: "right",
  wrong: "wrong",
  pass: "pass",
};

function move(state: NextLineState, how: Move): NextLineState {
  if (how === "pass") return pass(state);
  if (how === "wrong") return pickWrong(state);
  return pickRight(state, how === "late" ? LATE : IN_TIME);
}

/**
 * 대본대로 끝까지 — 지나간 상태를 차례대로 돌려준다.
 * `through` 는 걸음마다 상태가 지나는 문이다(JSON 왕복을 끼워 넣어 본다).
 */
function playScript(
  seed: number,
  through: (state: NextLineState) => NextLineState = (state) => state,
): NextLineState[] {
  let s = through(nextLineStart(seed));
  const seen = [s];
  for (let guard = 0; s.phase !== "done"; guard++) {
    if (guard > 200) throw new Error("끝나지 않는 판");
    if (s.phase !== "asking") s = nextLineContinue(s);
    else {
      // 한 번 더 묻는 중이면 첫 답의 눈금이 이미 들어가 있다 — 줄의 차례는 하나 앞이다
      const ordinal = s.tries === 0 ? s.marks.length : s.marks.length - 1;
      const pattern = PATTERNS[ordinal % PATTERNS.length];
      s = move(s, s.tries === 0 ? pattern[0] : (pattern[1] ?? "right"));
    }
    s = through(s);
    seen.push(s);
  }
  return seen;
}

/** 엔진이 보기를 못 지었을 때 내는 꼴 그대로 — 보기 하나 · 자동 채움. */
const forced = (step: GuidedStep): GuidedStep => ({
  ...step,
  choices: [step.choices[step.answerIndex]],
  answerIndex: 0,
  autoFilled: true,
});
const forceWhere =
  (pick: (step: GuidedStep, index: number, item: GuidedItem) => boolean) =>
  (item: GuidedItem): GuidedItem => ({
    ...item,
    steps: item.steps.map((step, i) =>
      pick(step, i, item) ? forced(step) : step,
    ),
  });

describe("다음 줄 고르기 — 판 열기", () => {
  it("씨앗 50개에서 던지지 않고, 난이도 1 · 2 · 3 차례의 서로 다른 문제 셋을 낸다", () => {
    expect(NEXT_LINE_PROBLEMS).toBe(3);
    for (const seed of SEEDS) {
      const state = nextLineStart(seed);
      expect(state.items).toHaveLength(NEXT_LINE_PROBLEMS);
      expect(state.items.map((item) => item.problem.tier)).toEqual([1, 2, 3]);
      expect(
        new Set(state.items.map((item) => toLatex(item.problem.eq))).size,
      ).toBe(NEXT_LINE_PROBLEMS);
      expect(nextLineView(state).problemCount).toBe(NEXT_LINE_PROBLEMS);
    }
  });

  it("같은 씨앗은 같은 판이다 — 처음 상태도, 같은 대본으로 간 길도", () => {
    for (const seed of SEEDS) {
      expect(nextLineStart(seed)).toEqual(nextLineStart(seed));
      expect(playScript(seed)).toEqual(playScript(seed));
    }
  });

  it("씨앗이 다르면 판이 달라진다", () => {
    const games = new Set(
      SEEDS.map((seed) =>
        nextLineStart(seed)
          .items.map((item) => toLatex(item.problem.eq))
          .join(" | "),
      ),
    );
    // 문제 셋이 통째로 겹칠 일은 사실상 없다 — 씨앗이 판에 닿지 않으면(늘 같은 판) 여기서 운다
    expect(games.size).toBeGreaterThanOrEqual(45);
  });

  it("괄호 풀기도 «다음 줄»로 묻고 익힌 단계 자동 채움 없이 전부 묻는다 — 지금 엔진에서 보기는 늘 넷", () => {
    // 화면의 보기 칸(폰 2 × 2 · PC 한 줄에 하나)이 «넷»에 기댄다 — 이 사실이 깨지면 화면도 같이 본다
    let steps = 0;
    for (const seed of SEEDS)
      for (const item of nextLineStart(seed).items)
        for (const step of item.steps) {
          steps += 1;
          expect(step.ask).toBe("next");
          expect(step.autoFilled).toBe(false);
          expect(step.choices).toHaveLength(4);
        }
    // 본 단계가 없으면 위의 단언은 아무것도 말하지 않는다(문제마다 적어도 두 줄)
    expect(steps).toBeGreaterThanOrEqual(SEEDS.length * 6);
  });

  it("물은 줄 수는 한 판에 7 ~ 11 이다(문제마다 2 ~ 4줄)", () => {
    for (const seed of SEEDS) {
      const state = nextLineStart(seed);
      for (const item of state.items) {
        expect(askedSteps(item).length).toBeGreaterThanOrEqual(2);
        expect(askedSteps(item).length).toBeLessThanOrEqual(4);
      }
      const { totalSteps } = nextLineView(state);
      expect(totalSteps).toBe(askedTotal(state));
      expect(totalSteps).toBeGreaterThanOrEqual(7);
      expect(totalSteps).toBeLessThanOrEqual(11);
    }
  });

  it("처음 상태 — 첫 문제의 첫 줄을 묻고, 칠판에는 문제 식만 있다", () => {
    const state = nextLineStart(SEEDS[0]);
    expect(state).toMatchObject({
      seed: SEEDS[0],
      problem: 0,
      step: 0,
      tries: 0,
      eliminated: [],
      phase: "asking",
      marks: [],
      streak: 0,
      bestStreak: 0,
      grew: false,
      elapsedMs: 0,
      missed: [],
    });
    const view = nextLineView(state);
    expect(view.problemIndex).toBe(0);
    expect(view.doneSteps).toBe(0);
    // 첫 줄(문제)에는 딱지가 없다
    expect(view.lines).toEqual([{ latex: toLatex(state.items[0].problem.eq) }]);
    expect(view.linesLeft).toBe(state.items[0].steps.length);
    expect(view.prompt).toBe("다음 줄은?");
    expect(view.choices.map((choice) => choice.disabled)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(view.reason).toBeNull();
    expect(view.reveal).toBeNull();
  });

  it("이미 낸 식이 다시 나오면 다시 뽑는다 — 문제 셋은 늘 서로 다르다", () => {
    // 1 · 2단은 둘 다 a(x + b) = c 꼴을 내서 드물게 같은 식이 된다. 둘째 문제의 첫 뽑기를 첫 문제와 같은 식으로 바꿔 끼워 그 길을 밟는다.
    const held: { first: GuidedItem | null } = { first: null };
    engine.calls = 0;
    engine.reshape = (item, call) => {
      if (call === 1) held.first = item;
      return call === 2 && held.first
        ? { ...held.first, problem: { ...held.first.problem, tier: 2 } }
        : item;
    };
    const state = nextLineStart(SEEDS[0]);
    expect(engine.calls).toBe(4); // 첫 문제 1 + 둘째 문제(겹침 1 · 다시 1) + 셋째 문제 1
    expect(engine.seen.map(([tier]) => tier)).toEqual([1, 2, 2, 3]);
    // 다시 뽑을 때는 새 문제 씨앗으로 — 같은 씨앗이면 같은 문제가 또 나온다
    expect(engine.seen[2][1]).not.toBe(engine.seen[1][1]);
    expect(
      new Set(state.items.map((item) => toLatex(item.problem.eq))).size,
    ).toBe(3);
  });

  it("서로 다른 문제를 끝내 못 뽑으면 끝없이 돌지 않고 던진다", () => {
    // 엔진이 늘 같은 문제만 내는 일은 없다 — 그래도 판을 여는 고리가 멈추지 않는 일은 없어야 한다
    const held: { first: GuidedItem | null } = { first: null };
    engine.reshape = (item) => (held.first ??= item);
    expect(() => nextLineStart(SEEDS[0])).toThrow();
    expect(engine.calls).toBeLessThanOrEqual(100);
  });

  it("엔진에는 작은 문제 씨앗을 넘긴다 — 판의 씨앗이 커도, 난이도 1 · 2 · 3 을 «다음 줄» 꼴로 전부 묻게", () => {
    // 엔진은 문제 씨앗에 2654435761 을 곱해 난수를 연다 — 판의 씨앗(시연의 기본값 20261211 · 시각)을 그대로 넘기면
    // 곱이 2^53 을 넘어 아래 자리가 뭉개진다
    for (const seed of [20261211, 1_765_432_100_123, SEEDS[5]]) {
      engine.seen = [];
      nextLineStart(seed);
      expect(engine.seen.map(([tier]) => tier)).toEqual([1, 2, 3]);
      for (const [, itemSeed, mastered, opts] of engine.seen) {
        expect(Number.isInteger(itemSeed)).toBe(true);
        expect(itemSeed).toBeGreaterThanOrEqual(1);
        expect(itemSeed * 2654435761 + 4).toBeLessThanOrEqual(
          Number.MAX_SAFE_INTEGER,
        );
        // 익힌 단계 자동 채움 없이(빈 묶음) · 괄호 풀기도 «다음 줄»로
        expect(mastered.size).toBe(0);
        expect(opts).toEqual({ distributeAsk: "next" });
      }
      // 세 문제의 씨앗이 따로다
      expect(new Set(engine.seen.map(([, itemSeed]) => itemSeed)).size).toBe(3);
    }
  });

  it("유한하지 않은 씨앗도 직렬화되는 상태를 낸다", () => {
    // NaN · Infinity 는 JSON 에서 null 이 된다 — 상태에 그대로 두면 왕복 뒤 다른 판이 된다
    for (const seed of [Number.NaN, Number.POSITIVE_INFINITY]) {
      const state = nextLineStart(seed);
      expect(revive(state)).toEqual(state);
      expect(state).toEqual(nextLineStart(0));
    }
    // 음수 · 소수 · 큰 수(Date.now)도 던지지 않는다
    for (const seed of [0, -7, 12.5, 1_765_432_100_123])
      expect(nextLineStart(seed).items).toHaveLength(3);
  });
});

describe("다음 줄 고르기 — 직렬화", () => {
  it("상태는 JSON 을 거쳐도 같다 — 화면 · 요약이 같고, 이어 해도 같은 길로 간다", () => {
    for (const seed of SEEDS) {
      const plain = playScript(seed);
      // 걸음마다 JSON 을 거친 판 — 엔진의 식(Eq · Rat)이 평범한 객체가 아니게 되면 여기서 갈린다
      const revived = playScript(seed, revive);
      expect(revived).toHaveLength(plain.length);
      plain.forEach((state, i) => {
        expect(revive(state)).toEqual(state);
        expect(revived[i]).toEqual(state);
        expect(nextLineView(revived[i])).toEqual(nextLineView(state));
        expect(nextLineSummary(revived[i])).toEqual(nextLineSummary(state));
      });
      // 대본이 모든 단계를 밟았는지 — 밟지 않은 길은 위에서 본 것이 아니다
      expect(new Set(plain.map((state) => state.phase))).toEqual(
        new Set(["asking", "reason", "right", "reveal", "done"]),
      );
    }
  });
});

describe("다음 줄 고르기 — 늘 정답", () => {
  it("끝까지 가고 score = total, 칠판은 엔진의 바른 풀이 그대로 x = … 로 끝난다", () => {
    for (const seed of SEEDS) {
      const start = nextLineStart(seed);
      const total = nextLineView(start).totalSteps;
      const { end, boards } = playAllRight(start);

      expect(end.phase).toBe("done");
      expect(boards).toHaveLength(3);
      boards.forEach((lines, p) => {
        const { eq, x } = end.items[p].problem;
        expect(lines[0]).toBe(toLatex(eq));
        expect(lines.slice(1)).toEqual(
          solvePath(eq).map((line) => toLatex(line.eq)),
        );
        // 마지막 줄은 해 — 문제에 넣어 확인한 값과 같다
        expect(lines.at(-1)).toMatch(/^x = -?\d+$/);
        expect(solutionOf(eq)).toEqual({ kind: "one", x: { n: x, d: 1 } });
        expect(lines.at(-1)).toBe(`x = ${x}`);
      });

      const summary = nextLineSummary(end);
      expect(summary.score).toBe(total);
      expect(summary.total).toBe(total);
      expect(summary.marks).toEqual(Array(total).fill("right"));
      expect(summary.wrong).toEqual([]);
      expect(summary.bestStreak).toBe(total);

      // 끝난 판의 화면 — 마지막 문제의 다 쓴 칠판, 물음은 없다
      const view = nextLineView(end);
      expect(view.lines.map((line) => line.latex)).toEqual(boards[2]);
      expect(view.doneSteps).toBe(total);
      expect(view.linesLeft).toBe(0);
      expect(view.choices).toEqual([]);
      expect(view.prompt).toBe("");
    }
  });

  it("맞히면 그 줄을 칠판에 쓰고(right), 넘기면 다음 줄을 묻는다 — 눈금은 줄마다 하나씩", () => {
    let s = nextLineStart(SEEDS[3]);
    let asked = 0;
    for (let guard = 0; s.phase !== "done"; guard++) {
      if (guard > 100) throw new Error("끝나지 않는 판");
      const item = itemNow(s);
      const before = nextLineView(s);
      expect(before.problemIndex).toBe(s.problem);
      expect(before.doneSteps).toBe(asked);
      expect(before.lines.length - 1 + before.linesLeft).toBe(
        item.steps.length,
      );
      // 묻는 동안 칠판에는 앞 줄까지만 있다
      expect(before.lines).toHaveLength(s.step + 1);

      const right = stepNow(s).choices[stepNow(s).answerIndex];
      s = pickRight(s);
      asked += 1;
      const after = nextLineView(s);
      expect(s.phase).toBe("right");
      expect(after.doneSteps).toBe(asked);
      expect(after.lines).toHaveLength(before.lines.length + 1);
      // 쓴 줄 + 남은 줄 = 그 문제의 풀이 줄 수 — 줄을 쓴 뒤에도 맞는다
      expect(after.lines.length - 1 + after.linesLeft).toBe(item.steps.length);
      // 줄 옆의 딱지는 그 줄을 만든 규칙, 한 일은 엔진의 글 그대로
      expect(after.lines.at(-1)).toEqual({
        latex: right.latex,
        note: STEP_RULE[stepNow(s).kind],
        act: actionFor(stepNow(s).before, stepNow(s).kind).act,
      });
      expect(after.reason).toBeNull();
      expect(after.reveal).toBeNull();
      s = nextLineContinue(s);
    }
    expect(asked).toBe(askedTotal(s));
    expect(s.marks).toHaveLength(asked);
  });
});

describe("다음 줄 고르기 — 첫 오답", () => {
  it("까닭을 보이고 그 보기를 끈 뒤 같은 줄을 한 번 더 묻는다 — 맞히면 다음 줄, 눈금은 wrong 하나", () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const start = nextLineStart(seed);
      const asking = nextLineView(start);
      const wrong = wrongIndex(start);
      const wrongChoice = stepNow(start).choices[wrong];

      const reasoned = nextLinePick(start, wrong, IN_TIME);
      expect(reasoned.phase).toBe("reason");
      expect(reasoned.tries).toBe(1);
      expect(reasoned.eliminated).toEqual([wrong]);
      expect(reasoned.marks).toEqual(["wrong"]);
      const shown = nextLineView(reasoned);
      // 까닭은 고른 보기의 것 — 비어 있지 않다
      expect(shown.reason).toBe(wrongChoice.reason);
      expect((shown.reason ?? "").length).toBeGreaterThan(0);
      expect(shown.choices.map((choice) => choice.disabled)).toEqual(
        asking.choices.map((_, i) => i === wrong),
      );
      // 틀린 줄은 칠판에 쓰지 않는다 · 아직 지난 줄이 아니다
      expect(shown.lines).toEqual(asking.lines);
      expect(shown.doneSteps).toBe(0);
      expect(shown.reveal).toBeNull();

      const again = nextLineContinue(reasoned);
      expect(again.phase).toBe("asking");
      expect(again.problem).toBe(start.problem);
      expect(again.step).toBe(start.step);
      const reasked = nextLineView(again);
      expect(reasked.prompt).toBe(asking.prompt);
      expect(reasked.choices.map((choice) => choice.latex)).toEqual(
        asking.choices.map((choice) => choice.latex),
      );
      expect(reasked.choices[wrong].disabled).toBe(true);
      expect(reasked.reason).toBeNull();
      // 꺼진 보기는 못 고른다
      expect(nextLinePick(again, wrong, IN_TIME)).toBe(again);

      const solved = pickRight(again);
      expect(solved.phase).toBe("right");
      // 둘째 답은 눈금 · 연속에 넣지 않는다
      expect(solved.marks).toEqual(["wrong"]);
      expect(solved.streak).toBe(0);
      expect(solved.grew).toBe(false);
      const written = nextLineView(solved).lines.at(-1);
      expect(written?.latex).toBe(
        stepNow(start).choices[stepNow(start).answerIndex].latex,
      );
      // 다시 골라 맞힌 줄은 «풀이로 보여 준 줄»이 아니다
      expect(written?.revealed).toBeUndefined();

      const next = nextLineContinue(solved);
      expect(next.phase).toBe("asking");
      expect(next.step).toBe(start.step + 1);
      expect(next.tries).toBe(0);
      expect(next.eliminated).toEqual([]);
      expect(
        nextLineView(next).choices.every((choice) => !choice.disabled),
      ).toBe(true);
      expect(next.marks).toEqual(["wrong"]);
    }
  });

  it("까닭을 보는 중에 바로 골라도 «한 번 더»의 답이다 — 물음으로 돌아와 고른 것과 같은 결과", () => {
    // 화면은 까닭을 보기 옆에 둔 채 다시 고르게 한다(넘김 단추를 거치지 않는다) — 그 누름이 버려지면 판이 멈춘다
    let reasons = 0;
    for (const seed of SEEDS.slice(0, 10))
      for (const state of playScript(seed)) {
        if (state.phase !== "reason") continue;
        reasons += 1;
        const asking = nextLineContinue(state);
        const [gone] = state.eliminated;
        const right = rightIndex(asking);
        for (const index of [0, 1, 2, 3, null]) {
          const direct = nextLinePick(state, index, 2200);
          if (index === gone) {
            expect(direct).toBe(state);
            continue;
          }
          expect(direct).toEqual(nextLinePick(asking, index, 2200));
          expect(direct.phase).toBe(index === right ? "right" : "reveal");
          // 둘째 답은 눈금 · 연속 · 틀린 것을 건드리지 않는다
          expect(direct.marks).toEqual(state.marks);
          expect(direct.streak).toBe(state.streak);
          expect(direct.missed).toEqual(state.missed);
          expect(direct.elapsedMs).toBe(state.elapsedMs + 2200);
        }
      }
    expect(reasons).toBeGreaterThan(10);
  });

  it("틀린 줄을 한 판 끝의 «틀린 것»에 남긴다 — 그때의 식 · 내 답 · 맞는 줄 · 까닭", () => {
    const start = nextLineStart(SEEDS[1]);
    const step = stepNow(start);
    const wrong = wrongIndex(start);
    const state = nextLinePick(start, wrong, IN_TIME);
    expect(state.missed).toEqual([
      {
        id: "p0-s0",
        prompt: `$${toLatex(start.items[0].problem.eq)}$`,
        mine: `$${step.choices[wrong].latex}$`,
        correct: `$${step.choices[step.answerIndex].latex}$`,
        why: step.choices[wrong].reason,
      },
    ]);
    // 다시 골라 맞혀도 «틀린 것»은 그대로다(첫 답의 기록)
    const solved = pickRight(nextLineContinue(state));
    expect(solved.missed).toEqual(state.missed);
  });

  it("까닭이 없는 오답에는 답을 흘리지 않는 말을 보인다 — «틀린 것»에는 그 단계의 규칙 글을 남긴다", () => {
    // 지금 엔진의 «다음 줄» 오답에는 늘 까닭이 있다 — 까닭 없는 보기가 생겨도 빈 상자 · 빈 줄을 내지 않는지 본다
    engine.reshape = (item) => ({
      ...item,
      steps: item.steps.map((step) => ({
        ...step,
        choices: step.choices.map((choice) => ({
          ...choice,
          reason: undefined,
        })),
      })),
    });
    const start = nextLineStart(SEEDS[13]);
    const step = stepNow(start);
    const right = step.choices[step.answerIndex];
    const reasoned = pickWrong(start);
    expect(reasoned.phase).toBe("reason");
    expect(nextLineView(reasoned).reason).toBe("다시 생각해 보세요.");
    expect(reasoned.missed[0].why).toBe(
      `${STEP_RULE[step.kind]} — ${actionFor(step.before, step.kind).act} $${right.latex}$`,
    );
  });
});

describe("다음 줄 고르기 — 둘째 오답", () => {
  it("맞는 줄을 풀이로 보여 주고 다음 줄로 넘어간다 — 그 줄은 «풀이로 보여 준 줄»로 남는다", () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const start = nextLineStart(seed);
      const step = stepNow(start);
      const right = step.choices[step.answerIndex];
      const firstWrong = wrongIndex(start);
      const again = nextLineContinue(nextLinePick(start, firstWrong, IN_TIME));
      const secondWrong = wrongIndex(again);
      expect(secondWrong).not.toBe(firstWrong);

      const revealed = nextLinePick(again, secondWrong, IN_TIME);
      expect(revealed.phase).toBe("reveal");
      // 눈금 · 틀린 것은 첫 답의 것 하나뿐
      expect(revealed.marks).toEqual(["wrong"]);
      expect(revealed.missed).toHaveLength(1);
      expect(revealed.missed[0].mine).toBe(
        `$${step.choices[firstWrong].latex}$`,
      );

      const view = nextLineView(revealed);
      expect(view.reveal).toEqual({
        latex: right.latex,
        note: STEP_RULE[step.kind],
        act: actionFor(step.before, step.kind).act,
      });
      expect(view.reason).toBeNull();
      expect(view.lines.at(-1)).toEqual({
        latex: right.latex,
        note: STEP_RULE[step.kind],
        act: actionFor(step.before, step.kind).act,
        revealed: true,
      });
      expect(view.doneSteps).toBe(1);
      // 풀이를 보는 동안에는 고를 수 없다
      expect(nextLinePick(revealed, rightIndex(again), IN_TIME)).toBe(revealed);

      const next = nextLineContinue(revealed);
      expect(next.phase).toBe("asking");
      expect(next.step).toBe(start.step + 1);
      expect(next.tries).toBe(0);
      expect(next.eliminated).toEqual([]);
      // 다음 줄을 묻는 동안에도 앞의 줄은 풀이로 보여 준 줄이다
      expect(nextLineView(next).lines.at(-1)?.revealed).toBe(true);
      // 그 뒤에 스스로 맞힌 줄에는 표시가 없다
      const solved = pickRight(next);
      const lines = nextLineView(solved).lines;
      expect(lines.at(-2)?.revealed).toBe(true);
      expect(lines.at(-1)?.revealed).toBeUndefined();
    }
  });

  it("다음 문제의 칠판에는 앞 문제의 «풀이로 보여 준 줄» 표시가 넘어오지 않는다", () => {
    let s = nextLineStart(SEEDS[2]);
    // 첫 문제의 줄을 모두 «모르겠어요»로 넘긴다(걸음 수를 막아 둔다 — 판이 안 넘어가면 시험이 멈추지 않고 운다)
    for (let guard = 0; s.problem === 0 && s.phase !== "done"; guard++) {
      if (guard > 100) throw new Error("첫 문제가 끝나지 않는다");
      s = s.phase === "asking" ? pass(s) : nextLineContinue(s);
    }
    expect(s.problem).toBe(1);
    expect(nextLineView(s).lines).toEqual([
      { latex: toLatex(s.items[1].problem.eq) },
    ]);
    s = pickRight(s);
    expect(nextLineView(s).lines.at(-1)?.revealed).toBeUndefined();
  });
});

describe("다음 줄 고르기 — 아직 모르겠어요", () => {
  it("풀이로 넘어가고 눈금은 pass — 연속 정답은 그대로다", () => {
    let s = nextLineStart(SEEDS[4]);
    s = toQuestion(pickRight(s));
    s = toQuestion(pickRight(s));
    expect(s.streak).toBe(2);
    const step = stepNow(s);
    const right = step.choices[step.answerIndex];
    const id = `p${s.problem}-s${s.step}`;

    const passed = pass(s);
    expect(passed.phase).toBe("reveal");
    expect(passed.marks).toEqual(["right", "right", "pass"]);
    expect(passed.streak).toBe(2);
    expect(passed.bestStreak).toBe(2);
    expect(passed.grew).toBe(false);
    expect(nextLineView(passed).reveal?.latex).toBe(right.latex);
    expect(nextLineView(passed).lines.at(-1)?.revealed).toBe(true);

    // «틀린 것»에는 «모르겠어요»와 그 단계의 규칙 글(한 일과 맞는 줄)이 남는다
    expect(passed.missed).toHaveLength(1);
    const missed = passed.missed[0];
    expect(missed.id).toBe(id);
    expect(missed.prompt).toBe(`$${toLatex(step.before)}$`);
    expect(missed.mine).toBe("모르겠어요");
    expect(missed.correct).toBe(`$${right.latex}$`);
    expect(missed.why).toContain(STEP_RULE[step.kind]);
    expect(missed.why).toContain(actionFor(step.before, step.kind).act);
    expect(missed.why).toContain(`$${right.latex}$`);

    // 넘긴 뒤 제때 맞히면 이어서 는다
    const next = pickRight(toQuestion(passed));
    expect(next.streak).toBe(3);
    expect(next.grew).toBe(true);
  });

  it("한 번 틀린 뒤의 «모르겠어요»도 풀이로 간다 — 눈금은 첫 답(wrong) 그대로", () => {
    const start = nextLineStart(SEEDS[5]);
    const wrong = wrongIndex(start);
    const again = nextLineContinue(nextLinePick(start, wrong, IN_TIME));
    const passed = pass(again);
    expect(passed.phase).toBe("reveal");
    expect(passed.marks).toEqual(["wrong"]);
    expect(passed.missed).toHaveLength(1);
    expect(passed.missed[0].mine).toBe(
      `$${stepNow(start).choices[wrong].latex}$`,
    );
    expect(nextLineView(passed).lines.at(-1)?.revealed).toBe(true);
  });
});

describe("다음 줄 고르기 — 연속 정답", () => {
  it("첫 답에만 센다 — 제때 맞힘 +1 · 늦게 맞힘 그대로 · 모르겠어요 그대로 · 틀림 0", () => {
    let s = nextLineStart(SEEDS[6]);
    // 물은 줄은 적어도 일곱 — 아래 일곱 걸음이 한 판 안에 들어간다
    expect(nextLineView(s).totalSteps).toBeGreaterThanOrEqual(7);

    s = pickRight(s, IN_TIME);
    expect([s.streak, s.grew]).toEqual([1, true]);

    // «방금 늘었다»는 다음 줄로 넘어가면 꺼진다 — 연속 수는 남는다(다음 물음에서 딱지가 또 튀지 않게)
    s = toQuestion(s);
    expect([s.streak, s.grew]).toEqual([1, false]);

    // 목표 시간의 1.5배까지가 «제때»
    s = pickRight(s, WINDOW);
    expect([s.streak, s.grew]).toEqual([2, true]);

    s = pickRight(toQuestion(s), LATE);
    expect([s.streak, s.grew]).toEqual([2, false]);
    expect(s.marks.at(-1)).toBe("right");

    s = pass(toQuestion(s));
    expect([s.streak, s.grew]).toEqual([2, false]);

    s = pickRight(toQuestion(s), IN_TIME);
    expect([s.streak, s.grew, s.bestStreak]).toEqual([3, true, 3]);

    s = pickWrong(toQuestion(s), IN_TIME);
    expect([s.streak, s.grew, s.bestStreak]).toEqual([0, false, 3]);
    // 한 번 더 물은 답은 맞혀도 연속 · 눈금에 넣지 않는다
    const marks = s.marks.length;
    s = pickRight(toQuestion(s), IN_TIME);
    expect(s.phase).toBe("right");
    expect([s.streak, s.grew, s.bestStreak]).toEqual([0, false, 3]);
    expect(s.marks).toHaveLength(marks);

    s = pickRight(toQuestion(s), IN_TIME);
    expect([s.streak, s.grew, s.bestStreak]).toEqual([1, true, 3]);
  });

  it("걸린 시간은 고를 때마다 더한다 — 첫 답 · 다시 고른 답 · 모르겠어요 모두", () => {
    let s = nextLineStart(SEEDS[7]);
    s = pickWrong(s, 1500);
    s = pickRight(nextLineContinue(s), 2500);
    expect(s.elapsedMs).toBe(4000);
    s = pass(toQuestion(s), 700);
    expect(s.elapsedMs).toBe(4700);
    // 받지 않는 호출(줄을 쓰는 중 · 풀이를 보는 중)은 시간도 더하지 않는다
    expect(nextLinePick(s, 0, 9999).elapsedMs).toBe(4700);
    expect(nextLineSummary(s).elapsedMs).toBe(4700);
  });

  it("잴 수 없는 시간(NaN · 무한대)에 맞힌 답은 연속 정답을 늘리지 않는다 — 0 으로 더하고, 음수는 0 으로 쳐서 제때다", () => {
    // 화면의 시계가 깨져도 합이 NaN 이 되지 않는다(NaN 은 JSON 을 못 건넌다) — 형제 게임과 같은 규칙
    for (const broken of [Number.NaN, Infinity, -Infinity]) {
      const s = pickRight(nextLineStart(SEEDS[7]), broken);
      expect(s.marks).toEqual(["right"]);
      expect(s.elapsedMs).toBe(0);
      expect([s.streak, s.grew]).toEqual([0, false]);
      expect(revive(s)).toEqual(s);
    }
    const early = pickRight(nextLineStart(SEEDS[7]), -40);
    expect(early.elapsedMs).toBe(0);
    expect([early.streak, early.grew]).toEqual([1, true]);
  });
});

describe("다음 줄 고르기 — 맞지 않는 호출", () => {
  it("단계가 맞지 않는 호출 · 없는 보기 · 꺼진 보기는 상태를 그대로 돌려준다(던지지 않는다)", () => {
    const seen = new Set<string>();
    let eliminated = 0;
    for (const state of playScript(SEEDS[8])) {
      seen.add(state.phase);
      if (state.phase === "asking" || state.phase === "reason") {
        // 고를 수 있는 단계 — 없는 보기 · 꺼진 보기만 돌려보낸다
        for (const index of [-1, 4, 1.5, Number.NaN, Infinity])
          expect(nextLinePick(state, index, IN_TIME)).toBe(state);
        for (const index of state.eliminated) {
          eliminated += 1;
          expect(nextLinePick(state, index, IN_TIME)).toBe(state);
        }
      } else {
        // 줄을 쓰는 중 · 풀이를 보는 중 · 끝난 판 — 늦은 누름이 기록을 바꾸지 않는다
        for (const index of [0, 1, 2, 3, null])
          expect(nextLinePick(state, index, IN_TIME)).toBe(state);
      }
      // 넘길 것이 없는 단계(묻는 중 · 끝난 판)의 넘김
      if (state.phase === "asking" || state.phase === "done")
        expect(nextLineContinue(state)).toBe(state);
    }
    expect(seen).toEqual(
      new Set(["asking", "reason", "right", "reveal", "done"]),
    );
    // 꺼진 보기를 실제로 눌러 봤는지(까닭을 보는 중 + 한 번 더 묻는 중)
    expect(eliminated).toBeGreaterThan(1);
  });
});

describe("다음 줄 고르기 — 한 판 끝", () => {
  it("요약의 수가 판과 맞는다 — 점수 · 물은 줄 수 · 눈금 · 최장 연속 · 걸린 시간 · 틀린 것", () => {
    let missedLater = 0;
    for (const seed of SEEDS.slice(0, 20)) {
      const end = playScript(seed).at(-1)!;
      expect(end.phase).toBe("done");
      const total = askedTotal(end);
      const firsts = Array.from(
        { length: total },
        (_, i) => PATTERNS[i % PATTERNS.length],
      );
      const marks = firsts.map((pattern) => MARK_OF[pattern[0]]);

      // 연속 정답을 규칙대로 따로 센다
      let streak = 0;
      let best = 0;
      for (const pattern of firsts) {
        if (pattern[0] === "right") streak += 1;
        else if (pattern[0] === "wrong") streak = 0;
        best = Math.max(best, streak);
      }
      const elapsed = firsts.reduce(
        (sum, pattern) =>
          sum +
          (pattern[0] === "late" ? LATE : IN_TIME) +
          (pattern[0] === "wrong" ? IN_TIME : 0),
        0,
      );

      const summary = nextLineSummary(end);
      expect(summary).toEqual({
        game: "nextLine",
        score: marks.filter((mark) => mark === "right").length,
        total,
        bestStreak: best,
        elapsedMs: elapsed,
        marks,
        wrong: end.missed,
        extras: [{ label: "방정식", value: "3문제" }],
        retryOnly: false,
      });

      // 틀린 것의 줄 수 = 첫 답이 right 가 아닌 눈금 수
      expect(summary.wrong).toHaveLength(
        marks.filter((mark) => mark !== "right").length,
      );
      expect(new Set(summary.wrong.map((item) => item.id)).size).toBe(
        summary.wrong.length,
      );
      for (const item of summary.wrong) {
        // 번호는 문제 · 단계의 번호(0부터) — 엔진의 바른 풀이에서 그 줄을 따로 찾아 맞댄다
        const found = /^p([0-2])-s(\d+)$/.exec(item.id);
        expect(found).not.toBeNull();
        const at = Number(found?.[2]);
        const { eq } = end.items[Number(found?.[1])].problem;
        const path = solvePath(eq).map((line) => toLatex(line.eq));
        if (at > 0) missedLater += 1;
        // 그때의 식 = 바로 앞 줄(첫 줄이면 문제 식) · 정답 = 바른 다음 줄
        expect(item.prompt).toBe(`$${at === 0 ? toLatex(eq) : path[at - 1]}$`);
        expect(item.correct).toBe(`$${path[at]}$`);
        expect(item.mine).toMatch(/^(\$.+\$|모르겠어요)$/);
        expect(item.mine).not.toBe(item.correct);
        expect(item.why.length).toBeGreaterThan(0);
      }
      // 눈금의 차례대로 — 틀린 것도 답한 차례대로 남는다
      const missedMarks = marks.filter((mark) => mark !== "right");
      summary.wrong.forEach((item, i) => {
        expect(item.mine === "모르겠어요").toBe(missedMarks[i] === "pass");
      });
    }
    // 문제의 첫 줄이 아닌 줄에서 틀린 것도 봤는지 — 첫 줄에서는 «그때의 식»이 문제 식과 같아 갈리지 않는다
    expect(missedLater).toBeGreaterThan(10);
  });

  it("판 도중의 요약은 지금까지의 눈금과 판 전체의 줄 수를 낸다", () => {
    const start = nextLineStart(SEEDS[9]);
    const s = pickRight(start);
    const summary = nextLineSummary(s);
    expect(summary.score).toBe(1);
    expect(summary.marks).toEqual(["right"]);
    expect(summary.total).toBe(askedTotal(start));
  });

  it("요약은 판의 기록을 베낀 것이다 — 받은 쪽이 고쳐도 판은 그대로다", () => {
    const s = pickWrong(nextLineStart(SEEDS[9]));
    const summary = nextLineSummary(s);
    summary.marks.push("right");
    summary.wrong[0].why = "";
    summary.wrong.pop();
    expect(s.marks).toEqual(["wrong"]);
    expect(s.missed).toHaveLength(1);
    expect(s.missed[0].why.length).toBeGreaterThan(0);
  });
});

describe("다음 줄 고르기 — 보기가 하나뿐인 단계", () => {
  it("괄호 풀기를 물을 수 없으면 묻지 않고 칠판에 바로 쓴다 — 물은 줄 수에 세지 않는다", () => {
    // 엔진이 실제로 이 꼴을 내는 자리는 괄호 풀기다(괄호 앞이 1 뿐이라 오답을 못 지을 때)
    engine.reshape = forceWhere((step) => step.kind === "distribute");
    let opened = 0;
    for (const seed of SEEDS.slice(0, 20)) {
      const start = nextLineStart(seed);
      const asked = start.items.reduce(
        (n, item) =>
          n + item.steps.filter((step) => step.kind !== "distribute").length,
        0,
      );
      expect(nextLineView(start).totalSteps).toBe(asked);

      // 첫 문제가 괄호로 시작하면 — 판을 열자마자 그 줄이 쓰여 있고 다음 줄을 묻는다
      const first = start.items[0];
      if (first.steps[0].kind === "distribute") {
        opened += 1;
        expect(start.step).toBe(1);
        expect(nextLineView(start).lines.map((line) => line.latex)).toEqual([
          toLatex(first.problem.eq),
          first.steps[0].choices[0].latex,
        ]);
        expect(nextLineView(start).doneSteps).toBe(0);
      } else expect(start.step).toBe(0);

      let s = start;
      const boards: string[][] = [];
      for (let guard = 0; s.phase !== "done"; guard++) {
        if (guard > 100) throw new Error("끝나지 않는 판");
        if (s.phase === "asking") {
          // 묻는 줄에는 늘 고를 보기가 있다
          expect(stepNow(s).choices.length).toBeGreaterThan(1);
          const view = nextLineView(s);
          expect(view.lines.length - 1 + view.linesLeft).toBe(
            itemNow(s).steps.length,
          );
          s = pickRight(s);
          continue;
        }
        boards[s.problem] = nextLineView(s).lines.map((line) => line.latex);
        const next = nextLineContinue(s);
        // 둘째 문제(2단)는 늘 괄호로 시작한다 — 넘어오자마자 그 줄이 쓰여 있다
        if (next.problem !== s.problem && next.phase !== "done") {
          const item = itemNow(next);
          const lead = item.steps[0].kind === "distribute" ? 1 : 0;
          expect(next.step).toBe(lead);
          expect(nextLineView(next).lines).toHaveLength(1 + lead);
        }
        s = next;
      }
      // 묻지 않은 줄도 칠판에는 풀이 차례대로 다 있다
      boards.forEach((lines, p) => {
        expect(lines.slice(1)).toEqual(
          solvePath(s.items[p].problem.eq).map((line) => toLatex(line.eq)),
        );
      });
      const summary = nextLineSummary(s);
      expect(summary.total).toBe(asked);
      expect(summary.score).toBe(asked);
      expect(summary.marks).toHaveLength(asked);
    }
    // 첫 문제가 괄호로 시작한 판이 있어야 «판을 열자마자»를 본 것이다
    expect(opened).toBeGreaterThan(0);
  });

  it("가운데 · 끝의 묻지 않는 줄은 앞 줄을 쓸 때 같이 쓴다 — 문제의 마지막 줄까지 칠판에 보인 뒤 넘어간다", () => {
    // 지금 엔진은 이런 문항을 내지 않는다 — 판의 계산이 자리를 가리지 않는지 본다
    for (const where of ["middle", "last"] as const) {
      engine.reshape = forceWhere((_, i, item) =>
        where === "middle"
          ? item.steps.length >= 3 && i === 1
          : i === item.steps.length - 1,
      );
      let s = nextLineStart(SEEDS[10]);
      let checked = 0;
      for (let guard = 0; s.phase !== "done"; guard++) {
        if (guard > 100) throw new Error("끝나지 않는 판");
        if (s.phase !== "asking") {
          s = nextLineContinue(s);
          continue;
        }
        const item = itemNow(s);
        const at = s.step;
        const problem = s.problem;
        s = pickRight(s);
        const follower = item.steps[at + 1];
        if (follower && follower.choices.length === 1) {
          checked += 1;
          // 맞힌 줄과 그다음의 묻지 않는 줄이 같이 쓰인다
          expect(nextLineView(s).lines.map((line) => line.latex)).toEqual([
            toLatex(item.problem.eq),
            ...item.steps
              .slice(0, at + 2)
              .map((step) => step.choices[step.answerIndex].latex),
          ]);
          const next = nextLineContinue(s);
          if (at + 2 < item.steps.length) {
            expect(next.problem).toBe(problem);
            expect(next.step).toBe(at + 2);
          } else {
            // 끝 줄까지 쓴 문제 — 칠판에 남은 줄이 없고, 넘기면 다음 문제(또는 판의 끝)
            expect(nextLineView(s).linesLeft).toBe(0);
            expect(next.phase === "done" || next.problem === problem + 1).toBe(
              true,
            );
          }
        }
      }
      expect(checked).toBeGreaterThan(0);
      const summary = nextLineSummary(s);
      expect(summary.total).toBe(askedTotal(s));
      expect(summary.score).toBe(summary.total);
    }
  });

  it("물을 줄이 하나도 없는 문항은 쓰지 않고 다시 뽑는다", () => {
    engine.calls = 0;
    engine.reshape = (item, call) =>
      call === 1 ? forceWhere(() => true)(item) : item;
    const state = nextLineStart(SEEDS[11]);
    expect(engine.calls).toBe(4);
    for (const item of state.items)
      expect(askedSteps(item).length).toBeGreaterThan(0);
  });
});

describe("다음 줄 고르기 — 보기의 «한 일» 글", () => {
  it("넷이 같은 일을 말하면 보기에 싣지 않는다 — 같은 문장을 네 번 읽히지 않는다", () => {
    let choices = 0;
    for (const seed of SEEDS.slice(0, 10))
      for (const state of playScript(seed))
        for (const choice of nextLineView(state).choices) {
          choices += 1;
          expect(choice.label).toBeUndefined();
        }
    expect(choices).toBeGreaterThan(0);
  });

  it("보기마다 한 일이 다르면 그 글을 같이 싣는다", () => {
    engine.reshape = (item) => ({
      ...item,
      steps: item.steps.map((step) => ({
        ...step,
        choices: step.choices.map((choice, i) =>
          i === step.answerIndex
            ? choice
            : { ...choice, act: `다른 일 ${i}을 하면` },
        ),
      })),
    });
    const state = nextLineStart(SEEDS[12]);
    const step = stepNow(state);
    expect(nextLineView(state).choices.map((choice) => choice.label)).toEqual(
      step.choices.map((choice) => choice.act),
    );
  });
});
