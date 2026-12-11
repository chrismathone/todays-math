/**
 * 수학 오락실 E «다음 줄 고르기» — 한 판의 계산 (05 §8.27 «E 다음 줄» · 합의
 * `docs/planning/tracks/reports/math-arcade-hifi-consensus-20261211.md`).
 *
 * 일차방정식 세 문제를 한 줄씩 푼다. 줄마다 «다음 줄은?» 보기에서 고르고,
 *   - 첫 오답: 고른 보기가 왜 틀렸는지 보이고 같은 줄을 **한 번 더** 묻는다(그 보기는 꺼진다)
 *   - 둘째 오답 · «아직 모르겠어요»: 맞는 줄을 풀이로 보여 주고 넘어간다.
 * 점수는 «첫 답에 맞힌 줄 수 / 물은 줄 수»다. 다시 골라 맞힌 줄은 세지 않는다 — 첫 답과 다시 고른 답을 한데 세면
 * 실력이 부풀려진다(`docs/planning/stepwise-solve-handoff-20261125.md` §3 원칙 1).
 *
 * 문항 · 오답 보기 · 까닭은 단계별 풀이 엔진(`src/lib/stepwise/generate.ts`)이 짓는다. 여기서는 새 문항 규칙도,
 * 새 까닭 글도 짓지 않는다 — 엔진이 준 줄을 판의 차례대로 내놓을 뿐이다.
 * 화면 없이 도는 순수 함수다: 씨앗이 같으면 같은 판이고, 상태는 JSON 을 거쳐도 같은 판이다.
 */
import { formKey, toLatex } from "@/lib/stepwise/equation";
import {
  buildGuidedItem,
  type GuidedItem,
  type GuidedStep,
  type Tier,
} from "@/lib/stepwise/generate";
import { arcadeRng } from "./rng";
import { answeredInTime, streakNext } from "./streak";
import type { ArcadeMark, ArcadeSummary, ArcadeWrongItem } from "./types";

/**
 * 문제 셋의 난이도 — 엔진의 1단(양수 · 괄호 하나) → 2단(괄호 + 상수 정리) → 3단(음수) 차례.
 * 4단(양변에 x)은 쓰지 않는다. 세 단 모두 씨앗 2만 개에서 엔진이 던지지 않고 지었다(2026-12-11 에 잼).
 */
const TIERS = [1, 2, 3] as const satisfies readonly Tier[];

export const NEXT_LINE_PROBLEMS = TIERS.length;
/** 한 줄의 목표 시간(연속 정답의 «제때») — 12초(어림). 연속이 느는 창은 이 값의 1.5배다(`streak.ts`). */
export const NEXT_LINE_TARGET_MS = 12000;

/**
 * 엔진에 넘기는 문제 씨앗의 끝. 엔진은 문제 씨앗에 2654435761 을 곱해 난수를 연다 — 곱이 2^53 을 넘으면(문제 씨앗이
 * 339만을 넘으면) 아래 자리가 뭉개져 씨앗 · 난이도의 차이가 반올림에 묻힌다. 판의 씨앗은 그보다 크다
 * (시연의 기본값이 20261211) — 그래서 그대로 넘기지 않고, 판의 씨앗으로 연 난수에서 작은 문제 씨앗을 뽑는다.
 */
const ITEM_SEED_MAX = 999_999;
/**
 * 한 문제를 다시 뽑는 횟수의 끝. 씨앗 2만 개에서 다시 뽑은 판은 14개였고 모두 한 번에 끝났다(2026-12-11 에 잼) —
 * 이 값에 닿는 것은 엔진이 서로 다른 문제를 못 낼 때뿐이고, 그때는 끝없이 돌지 않고 던진다.
 */
const DRAW_LIMIT = 50;
/** 까닭이 없는 오답에 보일 말(단계별 풀이 시연과 같은 말) — 지금 엔진의 «다음 줄» 오답에는 늘 까닭이 있다. */
const NO_REASON = "다시 생각해 보세요.";
/** «아직 모르겠어요»로 넘긴 줄의 «내 답». */
const PASS_ANSWER = "모르겠어요";

/** 칠판에 쓰인 줄 하나. */
export type NextLineLine = {
  latex: string;
  /** 그 줄을 만든 규칙의 딱지(«분배법칙» · «동류항 계산» · «등식의 성질») — 첫 줄(문제)은 없다. */
  note?: string;
  /** 그 줄에서 한 일(«양변에서 $5$를 빼면» — `$…$` 수식이 섞인 엔진의 글 그대로). 첫 줄(문제)은 없다. */
  act?: string;
  /** 풀이로 보여 준 줄인가(둘째 오답 · 모르겠어요) — 스스로 맞힌 줄에는 이 칸이 없다. */
  revealed?: boolean;
};

export type NextLineChoice = {
  latex: string;
  /**
   * 보기에 같이 보일 «한 일» 글 — 보기마다 한 일이 다를 때만 싣는다.
   * 지금 엔진의 «다음 줄» 보기는 넷이 같은 일을 하다 계산이 갈린 줄이라 늘 비어 있다(식만 보인다).
   */
  label?: string;
  /** 첫 오답으로 꺼진 보기. */
  disabled: boolean;
};

export type NextLineView = {
  /** 0 ~ 2 */
  problemIndex: number;
  problemCount: number;
  /** 물은 줄의 총수(세 문제 합) — 보기가 하나뿐이라 묻지 않고 쓴 줄은 세지 않는다. */
  totalSteps: number;
  /** 그 가운데 지나간 줄 수 — 맞혔거나 풀이를 본 줄. 한 번 더 묻는 중인 줄은 아직 세지 않는다. */
  doneSteps: number;
  /**
   * 지금 문제에서 칠판에 쓰인 줄(문제 식 포함).
   * 답이 정해진 줄은 `right` · `reveal` 단계에서 이미 들어 있다 — 화면이 그 줄을 쓰는 것을 보여 준 뒤 넘긴다.
   */
  lines: NextLineLine[];
  /** 이 문제에서 아직 쓰지 않은 줄 수(묻는 중이면 그 줄부터) — 칠판의 «다음 줄은?» · «아직» 칸. */
  linesLeft: number;
  /** «다음 줄은?» — 엔진의 물음 그대로. 판이 끝나면 빈 글. */
  prompt: string;
  /** 지금 줄의 보기(대개 넷). 판이 끝나면 없다. */
  choices: NextLineChoice[];
  /** 첫 오답 뒤의 까닭(고른 보기의 것) — `reason` 단계에서만. */
  reason: string | null;
  /** 둘째 오답 · 모르겠어요 뒤의 풀이 — `reveal` 단계에서만: 맞는 줄 · 그 규칙의 딱지 · 한 일. */
  reveal: { latex: string; note: string; act: string } | null;
};

export type NextLineState = {
  seed: number;
  /**
   * 이 판의 문제 셋 — 엔진의 안내 풀이 문항 그대로. 엔진의 식(`Eq` · `Rat`)은 평범한 객체라 JSON 을 거쳐도 같다.
   * 씨앗에서 그릴 때마다 다시 짓지 않고 여기 담아 둔다: 판 도중에 엔진이 바뀌어도 하던 판은 제 문항으로 끝난다.
   */
  items: GuidedItem[];
  /** 지금 문제의 번호(0부터). */
  problem: number;
  /** 지금 묻는 — `right` · `reveal` 단계에서는 방금 답이 정해진 — 단계의 번호(엔진 `steps` 의 번호, 0부터). */
  step: number;
  /** 이 줄의 첫 답이 틀렸는가(0 · 1) — 1 이면 지금 고르는 것은 «한 번 더»의 답이다. 둘째 오답은 세지 않는다(바로 풀이로 간다). */
  tries: number;
  /** 꺼진 보기 번호 — 첫 오답으로 고른 보기 하나. 다음 줄로 넘어가면 비운다. */
  eliminated: number[];
  /**
   * 지금 문제에서 풀이로 보여 준 단계의 번호. 첫 답의 눈금만으로는 «다시 골라 맞힌 줄»과 «풀이로 본 줄»이
   * 갈리지 않아(둘 다 wrong) 따로 적는다. 문제가 바뀌면 비운다.
   */
  revealedSteps: number[];
  /**
   * asking 묻는 중 · reason 첫 오답의 까닭을 보는 중(같은 줄을 한 번 더 묻는다 — 이때 고른 것도 받는다) ·
   * right 맞힌 줄을 칠판에 쓰는 중 · reveal 맞는 줄을 풀이로 보는 중 · done 판의 끝.
   */
  phase: "asking" | "reason" | "right" | "reveal" | "done";
  /** 물은 줄마다의 첫 답 — 답한 차례대로. */
  marks: ArcadeMark[];
  streak: number;
  bestStreak: number;
  /** 방금 첫 답으로 연속 정답이 늘었는가 — 다음 줄로 넘어가면 꺼진다(참·거짓 가리기 · 초성 빈칸과 같다). */
  grew: boolean;
  /**
   * 고를 때마다 넘겨받은 시간의 합(첫 답 · 다시 고른 답 · 모르겠어요 모두).
   * 그래서 한 번 더 물을 때는 화면이 시간을 다시 재서 넘겨야 한다 — 안 그러면 첫 답의 시간이 두 번 들어간다.
   */
  elapsedMs: number;
  /** 첫 답이 맞지 않은 줄 — 한 판 끝의 «틀린 것». */
  missed: ArcadeWrongItem[];
};

const math = (latex: string) => `$${latex}$`;

/** 묻는 줄인가 — 엔진이 오답을 못 지어 보기를 하나만 둔 단계는 묻지 않고 칠판에 바로 쓴다. */
const isAsked = (step: GuidedStep) => step.choices.length > 1;

const askedCount = (steps: readonly GuidedStep[]) =>
  steps.filter(isAsked).length;

const askedTotal = (items: readonly GuidedItem[]) =>
  items.reduce((n, item) => n + askedCount(item.steps), 0);

/** `from` 부터 처음으로 묻는 단계의 번호 — 없으면 단계 수(문제의 끝). */
function askedFrom(steps: readonly GuidedStep[], from: number): number {
  let i = from;
  while (i < steps.length && !isAsked(steps[i])) i++;
  return i;
}

/**
 * 문제 셋을 뽑는다. 문제 씨앗은 판의 씨앗에서 난수로 이어 낸다(같은 씨앗 → 같은 셋).
 * 엔진의 1 · 2단은 둘 다 a(x + b) = c 꼴을 내서 드물게 같은 식이 된다 — 이미 낸 식이면 다시 뽑는다.
 * 물을 줄이 하나도 없는 문항(지금 엔진은 내지 않는다)도 쓰지 않는다: 문제마다 물음이 있어야 판이 이어진다.
 */
function drawItems(seed: number): GuidedItem[] {
  const r = arcadeRng(seed);
  const used = new Set<string>();
  return TIERS.map((tier) => {
    for (let attempt = 0; attempt < DRAW_LIMIT; attempt++) {
      // 괄호 풀기도 «다음 줄»로 묻고, 익힌 단계 자동 채움은 쓰지 않는다(빈 묶음) — 전부 묻는다
      const item = buildGuidedItem(tier, r.int(1, ITEM_SEED_MAX), new Set(), {
        distributeAsk: "next",
      });
      const key = formKey(item.problem.eq);
      if (used.has(key) || askedCount(item.steps) === 0) continue;
      used.add(key);
      return item;
    }
    throw new Error(`nextLineStart: no problem for tier ${tier} seed ${seed}`);
  });
}

export function nextLineStart(seed: number): NextLineState {
  // NaN · Infinity · -0 은 JSON 을 거치면 다른 값이 된다 — 상태에는 왕복해도 같은 수만 담는다
  const safeSeed = Number.isFinite(seed) ? seed || 0 : 0;
  const items = drawItems(safeSeed);
  return {
    seed: safeSeed,
    items,
    problem: 0,
    step: askedFrom(items[0].steps, 0),
    tries: 0,
    eliminated: [],
    revealedSteps: [],
    phase: "asking",
    marks: [],
    streak: 0,
    bestStreak: 0,
    grew: false,
    elapsedMs: 0,
    missed: [],
  };
}

/** 풀이 한 줄 — 엔진의 맞는 보기가 곧 그 줄이다(식 · 쓴 규칙 · 한 일). */
function lineOf(step: GuidedStep, revealed: boolean): NextLineLine {
  const right = step.choices[step.answerIndex];
  return {
    latex: right.latex,
    note: right.rule,
    act: right.act,
    ...(revealed ? { revealed: true } : {}),
  };
}

function choicesOf(
  step: GuidedStep,
  eliminated: readonly number[],
): NextLineChoice[] {
  const first = step.choices[0];
  // 넷이 같은 일을 말하면 보기에는 식만 둔다 — 같은 문장을 네 번 읽히지 않는다(단계별 풀이 시연과 같은 규칙)
  const shared = step.choices.every(
    (choice) => choice.act === first.act && choice.rule === first.rule,
  );
  return step.choices.map((choice, i) => ({
    latex: choice.latex,
    ...(shared ? {} : { label: choice.act }),
    disabled: eliminated.includes(i),
  }));
}

export function nextLineView(state: NextLineState): NextLineView {
  const item: GuidedItem | undefined = state.items[state.problem];
  const steps = item?.steps ?? [];
  const done = state.phase === "done";
  const settled = state.phase === "right" || state.phase === "reveal";
  const step: GuidedStep | undefined = done ? undefined : steps[state.step];
  const right = step ? step.choices[step.answerIndex] : undefined;
  // 까닭은 방금 꺼진(첫 오답으로 고른) 보기의 것이다
  const picked = step ? step.choices[state.eliminated.at(-1) ?? -1] : undefined;

  // 칠판에 쓰인 풀이 줄 수. 답이 정해진 줄은 넘기기 전에 이미 쓰여 있고, 그 뒤에 묻지 않는 줄이 이어지면 같이 쓴다 —
  // 문제의 끝 줄이 묻지 않는 줄이어도 칠판에 보인 뒤에 다음 문제로 간다.
  const written = done
    ? steps.length
    : settled
      ? askedFrom(steps, state.step + 1)
      : Math.min(state.step, steps.length);

  return {
    problemIndex: state.problem,
    problemCount: state.items.length,
    totalSteps: askedTotal(state.items),
    doneSteps:
      askedTotal(state.items.slice(0, state.problem)) +
      askedCount(steps.slice(0, settled ? state.step + 1 : state.step)),
    lines: item
      ? [
          { latex: toLatex(item.problem.eq) },
          ...steps
            .slice(0, written)
            .map((line, i) => lineOf(line, state.revealedSteps.includes(i))),
        ]
      : [],
    linesLeft: steps.length - written,
    prompt: step?.prompt ?? "",
    choices: step ? choicesOf(step, state.eliminated) : [],
    reason: state.phase === "reason" ? picked?.reason || NO_REASON : null,
    reveal:
      state.phase === "reveal" && right
        ? { latex: right.latex, note: right.rule, act: right.act }
        : null,
  };
}

/**
 * 그 단계의 규칙 글 — «등식의 성질 — 양변에서 $5$를 빼면 $5x = 30$».
 * 엔진의 규칙 · 한 일 · 맞는 줄을 이어 붙일 뿐 새 말을 짓지 않는다(«…면» 뒤에 그 결과가 온다).
 */
function ruleText(step: GuidedStep): string {
  const right = step.choices[step.answerIndex];
  return `${right.rule} — ${right.act} ${math(right.latex)}`;
}

/** 첫 답이 맞지 않은 줄의 기록. 번호는 상태의 `problem` · `step` 그대로(0부터)다. */
function missedItem(
  state: NextLineState,
  step: GuidedStep,
  picked: number | null,
): ArcadeWrongItem {
  const right = step.choices[step.answerIndex];
  const mine = picked === null ? undefined : step.choices[picked];
  return {
    id: `p${state.problem}-s${state.step}`,
    prompt: math(toLatex(step.before)),
    mine: mine ? math(mine.latex) : PASS_ANSWER,
    correct: math(right.latex),
    // 모르겠어요로 넘긴 줄에는 고른 보기가 없다 — 그 단계의 규칙 글을 대신 남긴다
    why: mine?.reason || ruleText(step),
  };
}

/**
 * 보기를 고른다. `choiceIndex` 가 null 이면 «아직 모르겠어요».
 * `elapsedMs` 는 이 물음이 뜬 뒤(한 번 더 물었으면 까닭이 뜬 뒤) 고르기까지 걸린 시간이다 — 화면이 재서 넘긴다.
 *
 * 묻는 중(`asking`)과 까닭을 보는 중(`reason`)에 받는다. 까닭을 보는 중에 고른 것은 «한 번 더»의 답이다 —
 * 화면이 까닭을 보기 옆에 둔 채 바로 다시 고르게 해도 되고, `nextLineContinue` 로 물음에 돌아온 뒤 고르게 해도 된다(같은 결과).
 * 그 밖의 단계 · 없는 보기 · 꺼진 보기는 상태를 그대로 돌려준다 — 줄을 쓰는 동안의 늦은 누름이 기록을 바꾸지 않는다.
 */
export function nextLinePick(
  state: NextLineState,
  choiceIndex: number | null,
  elapsedMs: number,
): NextLineState {
  if (state.phase !== "asking" && state.phase !== "reason") return state;
  const step: GuidedStep | undefined =
    state.items[state.problem]?.steps[state.step];
  if (!step) return state;
  if (
    choiceIndex !== null &&
    (!Number.isInteger(choiceIndex) ||
      choiceIndex < 0 ||
      choiceIndex >= step.choices.length ||
      state.eliminated.includes(choiceIndex))
  )
    return state;

  // 걸린 시간은 화면이 잰 값이다 — 음수 · 잴 수 없는 값(NaN · ∞)은 0 으로 더하고(합이 깨지면 상태가 JSON 을 못 건넌다),
  // 잴 수 없는 값은 제때로 치지 않는다(참·거짓 가리기와 같은 규칙)
  const measured = Number.isFinite(elapsedMs);
  const spent = measured && elapsedMs > 0 ? elapsedMs : 0;
  const timed: NextLineState = {
    ...state,
    elapsedMs: state.elapsedMs + spent,
  };
  const shown: NextLineState = {
    ...timed,
    phase: "reveal",
    revealedSteps: [...state.revealedSteps, state.step],
  };
  const isRight = choiceIndex === step.answerIndex;

  // 한 번 더 물은 답 — 눈금과 연속은 첫 답이 이미 정했다. 맞히면 줄을 쓰고, 또 틀리거나 모르겠으면 풀이로 간다.
  if (state.tries > 0) return isRight ? { ...timed, phase: "right" } : shown;

  const mark: ArcadeMark =
    choiceIndex === null ? "pass" : isRight ? "right" : "wrong";
  const { streak, grew } = streakNext(
    state.streak,
    mark,
    measured && answeredInTime(spent, NEXT_LINE_TARGET_MS),
  );
  const scored = {
    marks: [...state.marks, mark],
    streak,
    grew,
    bestStreak: Math.max(state.bestStreak, streak),
  };
  if (isRight) return { ...timed, ...scored, phase: "right" };

  const missed = [...state.missed, missedItem(state, step, choiceIndex)];
  if (choiceIndex === null) return { ...shown, ...scored, missed };
  return {
    ...timed,
    ...scored,
    missed,
    phase: "reason",
    tries: 1,
    eliminated: [choiceIndex],
  };
}

/**
 * 넘긴다 — `reason` 에서는 같은 줄을 한 번 더 묻고(꺼진 보기는 그대로), `right` · `reveal` 에서는 다음 줄 · 다음 문제 ·
 * 판의 끝으로 간다. 그 밖의 단계에서는 상태를 그대로 돌려준다.
 */
export function nextLineContinue(state: NextLineState): NextLineState {
  if (state.phase === "reason") return { ...state, phase: "asking" };
  if (state.phase !== "right" && state.phase !== "reveal") return state;

  const steps = state.items[state.problem]?.steps ?? [];
  // 새 줄 — 틀린 횟수 · 꺼진 보기를 비우고, «방금 늘었다»도 끈다(다음 물음에서 연속 정답 딱지가 또 튀지 않게)
  const fresh = { tries: 0, eliminated: [], grew: false };
  const next = askedFrom(steps, state.step + 1);
  if (next < steps.length)
    return { ...state, ...fresh, step: next, phase: "asking" };

  const following: GuidedItem | undefined = state.items[state.problem + 1];
  if (following)
    return {
      ...state,
      ...fresh,
      problem: state.problem + 1,
      step: askedFrom(following.steps, 0),
      revealedSteps: [],
      phase: "asking",
    };
  // 판의 끝 — 마지막 문제의 칠판은 그대로 둔다(끝 화면이 다 쓴 풀이를 보일 수 있게)
  return { ...state, ...fresh, step: steps.length, phase: "done" };
}

/**
 * 한 판 끝 — 다섯 게임이 같은 꼴로 낸다. 판 도중에 불러도 «물은 줄 수»는 판 전체의 것이다.
 * 눈금 · 틀린 것은 베껴서 낸다 — 받은 쪽이 요약을 고쳐도 판의 기록은 그대로다.
 */
export function nextLineSummary(state: NextLineState): ArcadeSummary {
  return {
    game: "nextLine",
    score: state.marks.filter((mark) => mark === "right").length,
    total: askedTotal(state.items),
    bestStreak: state.bestStreak,
    elapsedMs: state.elapsedMs,
    marks: [...state.marks],
    wrong: state.missed.map((item) => ({ ...item })),
    extras: [{ label: "방정식", value: `${state.items.length}문제` }],
    retryOnly: false,
  };
}
