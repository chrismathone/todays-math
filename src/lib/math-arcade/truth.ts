import { arcadeRng } from "./rng";
import { answeredInTime, readingTargetMs, streakNext } from "./streak";
import type { ArcadeMark, ArcadeSummary, ArcadeTruthItem } from "./types";

/**
 * A «참·거짓 가리기» — 개념 문장 10개를 하나씩 보고 맞다 · 틀리다를 가린다.
 *
 * 이 파일은 «한 판을 고르는 일»과 «한 판의 걸음»(묻기 → 풀이 → 다음 … → 끝)만 한다. 전부 순수 함수이고 상태는
 * JSON 으로 옮길 수 있는 값이다 — 난수는 씨앗에서, 걸린 시간은 화면이 재서 넘긴다.
 * 여기서 나온 맞음 · 틀림은 그 판의 기록일 뿐이다(`types.ts` 머리말 — 복습 일정 · 별 · 하루 칸을 건드리지 않는다).
 */

export const TRUTH_ROUND_SIZE = 10;

/** 한 판에 같은 딱지(소단원)는 셋까지 — 한 소단원의 문장만 잇달아 나오지 않게. */
const LABEL_CAP = 3;
/** 같은 답(참 · 거짓)은 세 번까지 잇따른다 — 넷부터는 «또 ○ 겠지» 로 누르게 된다. */
const RUN_CAP = 3;

/** 판을 고를 때 지킬 것 — 참인 문장의 수가 `lo` ~ `hi`, 같은 딱지는 `cap` 까지. */
type RoundRule = { lo: number; hi: number; cap: number };

/**
 * `order` 의 `from` 번째부터 남은 문장으로 `need` 개를 더 골라 규칙을 지킬 수 있는가.
 * `trues` · `perLabel` 은 지금까지 고른 것의 참 수 · 딱지별 수다.
 *
 * 딱지마다 «더 받을 자리»(cap − 이미 고른 수) 안에서 낼 수 있는 참 · 거짓 · 둘 합친 수를 더하면 된다.
 * 참을 t 개, 거짓을 need − t 개 더 고를 수 있으려면 t ≤ (참의 합), need − t ≤ (거짓의 합), need ≤ (둘 합친 합)이면
 * 충분하다(딱지 → 참 · 거짓으로 흐르는 수송 문제의 최대 유량 = 최소 절단 — 받는 쪽이 둘뿐이라 절단이 이 셋이다).
 */
function canComplete(
  order: readonly ArcadeTruthItem[],
  from: number,
  need: number,
  trues: number,
  perLabel: ReadonlyMap<string, number>,
  rule: RoundRule,
): boolean {
  const left = new Map<string, { trues: number; falses: number }>();
  for (let at = from; at < order.length; at++) {
    const item = order[at]!;
    const count = left.get(item.label) ?? { trues: 0, falses: 0 };
    if (item.answer) count.trues += 1;
    else count.falses += 1;
    left.set(item.label, count);
  }
  let maxTrues = 0;
  let maxFalses = 0;
  let maxAny = 0;
  for (const [label, count] of left) {
    const room = Math.max(0, rule.cap - (perLabel.get(label) ?? 0));
    maxTrues += Math.min(room, count.trues);
    maxFalses += Math.min(room, count.falses);
    maxAny += Math.min(room, count.trues + count.falses);
  }
  if (maxAny < need) return false;
  const fewestTrues = Math.max(0, rule.lo - trues, need - maxFalses);
  const mostTrues = Math.min(need, rule.hi - trues, maxTrues);
  return fewestTrues <= mostTrues;
}

/**
 * 같은 답이 넷 잇따르지 않게 줄을 세운다 — 받은 차례(이미 섞인 차례)에서 «놓아도 되는 첫 문장»을 차례로 놓는다.
 *
 * «놓아도 된다» = 지금 넷이 되지 않고, 남은 문장으로도 끝까지 세울 수 있다. 끝에 같은 답이 r 번 잇따른 줄 뒤에
 * 그 답 a 개 · 다른 답 b 개가 남았다면 a ≤ (3 − r) + 3b 이고 b ≤ 3(a + 1) 일 때만 끝까지 간다
 * (다른 답 하나를 끼울 때마다 세 자리가 새로 열린다). 참 7 · 거짓 3 처럼 쏠린 판은 아무렇게나 늘어놓으면 넷이 잇따르기 쉽다.
 * 재료가 안 되면(한쪽 답이 너무 많으면) 되는 데까지만 피한다.
 */
function lineUp(items: readonly ArcadeTruthItem[]): ArcadeTruthItem[] {
  const rest = [...items];
  const line: ArcadeTruthItem[] = [];
  let run = 0;
  while (rest.length > 0) {
    const last = line[line.length - 1];
    const runWith = (item: ArcadeTruthItem) =>
      last !== undefined && last.answer === item.answer ? run + 1 : 1;
    const reachesEnd = (item: ArcadeTruthItem) => {
      const same =
        rest.filter((each) => each.answer === item.answer).length - 1;
      const other = rest.length - 1 - same;
      return (
        runWith(item) <= RUN_CAP &&
        same <= RUN_CAP - runWith(item) + RUN_CAP * other &&
        other <= RUN_CAP * (same + 1)
      );
    };
    let at = rest.findIndex(reachesEnd);
    if (at < 0) at = rest.findIndex((item) => runWith(item) <= RUN_CAP);
    if (at < 0) at = 0;
    const next = rest.splice(at, 1)[0]!;
    run = runWith(next);
    line.push(next);
  }
  return line;
}

/**
 * 씨앗으로 한 판을 고른다 — 같은 씨앗이면 같은 판이다. 풀이 `size` 보다 작으면 있는 만큼 낸다.
 *
 * 재료가 되는 한 세 가지를 지킨다.
 * ⑴ 참인 문장이 3 ~ 7개(10개 기준 — 다른 크기는 같은 비율). 한쪽 답만 눌러도 되는 판을 내지 않는다.
 * ⑵ 같은 딱지(소단원)는 셋까지. ⑶ 같은 답이 넷 잇따르지 않는다.
 * 재료가 모자라면 ⑴ 을 먼저 지키고(폭을 한 칸씩 넓힌다) 그 안에서 ⑵ 의 상한을 한 칸씩 푼다 — 소단원이 셋뿐인 대단원은
 * 처음부터 넷까지 나온다(3 × 3 = 9 < 10).
 *
 * 고르는 법: 섞은 차례대로 보며 «이 문장을 넣고도 판을 채울 수 있으면» 넣는다. 상한에 안 걸리는 것부터 집기만 하면
 * 길이 있는데도 막힌다(거짓이 한 소단원에만 있는데 그 소단원의 참을 먼저 집은 경우) — 그래서 넣기 전에 끝을 본다.
 */
export function pickTruthRound(
  pool: readonly ArcadeTruthItem[],
  seed: number,
  size: number = TRUTH_ROUND_SIZE,
): ArcadeTruthItem[] {
  const order = arcadeRng(seed).shuffle(pool);
  const wanted = Number.isNaN(size) ? 0 : Math.max(0, Math.floor(size));
  const count = Math.min(wanted, order.length);
  if (count === 0) return [];

  const lo = Math.ceil((count * 3) / 10);
  const hi = Math.floor((count * 7) / 10);
  const fits = (rule: RoundRule) =>
    canComplete(order, 0, count, 0, new Map(), rule);
  // 딱지 상한을 `count` 로 두면 «상한 없음» 이다. 폭을 `count` 만큼 넓히면 어떤 판이든 들어오므로 반드시 멈춘다.
  let slack = 0;
  while (!fits({ lo: lo - slack, hi: hi + slack, cap: count })) slack += 1;
  let cap = Math.min(LABEL_CAP, count);
  while (!fits({ lo: lo - slack, hi: hi + slack, cap })) cap += 1;
  const rule: RoundRule = { lo: lo - slack, hi: hi + slack, cap };

  const picked: ArcadeTruthItem[] = [];
  const perLabel = new Map<string, number>();
  let trues = 0;
  for (let at = 0; at < order.length && picked.length < count; at++) {
    const item = order[at]!;
    const used = perLabel.get(item.label) ?? 0;
    if (used >= rule.cap) continue;
    const truesWith = trues + (item.answer ? 1 : 0);
    perLabel.set(item.label, used + 1);
    if (
      canComplete(
        order,
        at + 1,
        count - picked.length - 1,
        truesWith,
        perLabel,
        rule,
      )
    ) {
      picked.push(item);
      trues = truesWith;
    } else perLabel.set(item.label, used);
  }
  return lineUp(picked);
}

/** 고른 것 — `true` 맞다 · `false` 틀리다 · `null` «아직 모르겠어요». */
export type TruthPick = boolean | null;

export type TruthAnswer = {
  item: ArcadeTruthItem;
  pick: TruthPick;
  mark: ArcadeMark;
  elapsedMs: number;
  /** 제때(목표 시간의 1.5배 안) 답했는가 — 연속 정답은 제때 맞힌 답으로만 는다. */
  inTime: boolean;
};

export type TruthState = {
  items: ArcadeTruthItem[];
  /** 지금 묻는(풀이 중이면 방금 답한) 문장의 자리. 판이 끝나면 `items.length`. */
  index: number;
  /** 답한 차례대로 — 문장마다 첫 답 하나뿐이다. */
  answers: TruthAnswer[];
  streak: number;
  bestStreak: number;
  /** 방금 답으로 연속 정답이 늘었는가 — 풀이 화면이 «N문제 연속 정답» 을 말할지 정한다. 다음 문장으로 가면 꺼진다. */
  grew: boolean;
  phase: "asking" | "feedback" | "done";
  /** 틀린 것만 다시 하는 판인가 — 기록에 넣지 않는다. */
  retryOnly: boolean;
};

export function truthStart(
  items: readonly ArcadeTruthItem[],
  opts?: { retryOnly?: boolean },
): TruthState {
  return {
    items: [...items],
    index: 0,
    answers: [],
    streak: 0,
    bestStreak: 0,
    grew: false,
    phase: items.length > 0 ? "asking" : "done",
    retryOnly: opts?.retryOnly ?? false,
  };
}

/** 이 문장의 목표 시간 — 읽는 시간 + 고르는 시간(`readingTargetMs`). 연속 시간 막대는 이 값의 1.5배 동안 준다. */
export function truthTargetMs(item: ArcadeTruthItem): number {
  return readingTargetMs(item.statement);
}

/**
 * 지금 문장에 답한다(asking → feedback). 묻는 중이 아니면 상태를 그대로 돌려준다 — 풀이가 뜬 뒤의 두 번째 누름,
 * 끝난 판의 늦은 누름이 기록을 바꾸지 않는다.
 * 걸린 시간은 화면이 잰 값이다: 음수 · 잴 수 없는 값(NaN · ∞)이 와도 요약의 합이 깨지지 않게 0 으로 적고,
 * 잴 수 없는 값은 제때로 치지 않는다.
 */
export function truthAnswer(
  state: TruthState,
  pick: TruthPick,
  elapsedMs: number,
): TruthState {
  const item = state.items[state.index];
  if (state.phase !== "asking" || !item) return state;
  const mark: ArcadeMark =
    pick === null ? "pass" : pick === item.answer ? "right" : "wrong";
  const measured = Number.isFinite(elapsedMs);
  const spent = measured && elapsedMs > 0 ? elapsedMs : 0;
  const inTime = measured && answeredInTime(spent, truthTargetMs(item));
  const next = streakNext(state.streak, mark, inTime);
  return {
    ...state,
    answers: [...state.answers, { item, pick, mark, elapsedMs: spent, inTime }],
    streak: next.streak,
    bestStreak: Math.max(state.bestStreak, next.streak),
    grew: next.grew,
    phase: "feedback",
  };
}

/** 풀이를 보고 다음으로(feedback → asking, 마지막 문장이면 done). 풀이 중이 아니면 상태를 그대로 돌려준다. */
export function truthNext(state: TruthState): TruthState {
  if (state.phase !== "feedback") return state;
  const index = state.index + 1;
  return {
    ...state,
    index,
    grew: false,
    phase: index < state.items.length ? "asking" : "done",
  };
}

/** 다시 풀 문장 — 틀림 · «아직 모르겠어요» 였던 것만, 낸 차례대로. `truthStart(…, { retryOnly: true })` 로 연다. */
export function truthRetryItems(state: TruthState): ArcadeTruthItem[] {
  return state.answers
    .filter((answer) => answer.mark !== "right")
    .map((answer) => answer.item);
}

const said = (answer: boolean) => (answer ? "맞다" : "틀리다");

/** 한 판 끝 — 판 중간에 불러도 답한 데까지로 낸다(`total` 은 판의 문항 수). */
export function truthSummary(state: TruthState): ArcadeSummary {
  return {
    game: "truth",
    score: state.answers.filter((answer) => answer.mark === "right").length,
    total: state.items.length,
    bestStreak: state.bestStreak,
    elapsedMs: state.answers.reduce((sum, answer) => sum + answer.elapsedMs, 0),
    marks: state.answers.map((answer) => answer.mark),
    wrong: state.answers
      .filter((answer) => answer.mark !== "right")
      .map((answer) => ({
        id: answer.item.id,
        prompt: answer.item.statement,
        mine: answer.pick === null ? "모르겠어요" : said(answer.pick),
        correct: said(answer.item.answer),
        why: answer.item.why,
      })),
    extras: [],
    retryOnly: state.retryOnly,
  };
}
