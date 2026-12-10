/**
 * 실전 한 판의 신호 — 걸음마다(문항 하나 또는 19 · 20 묶음): 보인 때 → 재생 · 늦게 시작 · 소리 끝 · 물음마다 첫 반응 · 고른
 * 차례 · 바꾼 횟수 · 마지막 답 · 잠김 동안 남은 시간 · 묶음 안에서 고른 차례 · «다음»(학생 · 시간) · 잠긴 «다음» 누름. 순수 함수.
 *
 *  - 잠김 동안 남은 시간(`windowLeftMs`): 소리가 끝난 뒤에 마지막으로 골랐으면 (소리 끝 + 10초) − 마지막 고름. 마감에 얼마나
 *    가까이 골랐나. 소리 중에 골랐으면 null(잠김 전).
 *  - 묶음 안에서 고른 차례(`order`): 걸음의 물음을 처음 고른 차례. 시험지 차례(19 → 20)와 다르면 `inOrder: false`.
 */
import { SIGNAL_EXAM_WINDOW_MS } from "./constants";
import { pageSignals, type PageSignals } from "./pageSignals";
import type { SignalItemContext } from "./runSignals";
import {
  measure,
  ofType,
  sessionsOf,
  type Measured,
  type SignalPacketRow,
  type SignalSession,
} from "./timeline";
import type { AnswerReaction } from "./runSignals";

export interface ExamItemSignals {
  itemId: string;
  type: string | null;
  reaction: AnswerReaction;
  chooses: { choice: number; ms: number }[];
  changes: number;
  choice: number | null;
  correct: boolean | null;
  windowLeftMs: number | null;
}

export interface ExamStepSignals {
  step: number;
  itemIds: string[];
  session: string | null;
  /** 보인 때 → 재생 누름(문제를 먼저 읽은 시간) */
  playAfter: Measured | null;
  playDelay: number | null;
  audioEnded: boolean;
  items: ExamItemSignals[];
  order: string[];
  inOrder: boolean;
  next: "student" | "auto" | null;
  /** 잠긴 «다음»을 누른 때마다 남은 ms */
  lockedLeft: number[];
}

export interface ExamSignals {
  examId: string;
  finished: boolean;
  timeUp: boolean | null;
  page: PageSignals;
  steps: ExamStepSignals[];
  /** 시간이 넘긴 걸음 · 안 고른 물음 · 시험지 차례와 다르게 고른 묶음 */
  autoNext: number;
  unanswered: number;
  outOfOrder: number;
}

export interface ExamSignalInput {
  examId: string;
  finished: boolean;
  timeUp: boolean | null;
  /** 걸음마다 물음(문항 id · 시험지 차례) — 실전 상태의 `steps` */
  steps: string[][];
  items: ReadonlyMap<string, SignalItemContext>;
  rows: readonly SignalPacketRow[];
}

function stepSignal(
  step: number,
  itemIds: string[],
  sessions: readonly SignalSession[],
  items: ReadonlyMap<string, SignalItemContext>,
): ExamStepSignals {
  // 한 걸음은 한 화면에서 — 걸음 사건이 있는 마지막 화면(새로 고쳐 이어 간 걸음)
  const session =
    [...sessions]
      .reverse()
      .find((s) =>
        s.events.some((x) => x.step === "exam" && x.round === step),
      ) ?? null;
  const events = session
    ? session.events.filter((x) => x.step === "exam" && x.round === step)
    : [];
  const shown = ofType(events, "shown")[0] ?? null;
  const play = ofType(events, "play")[0] ?? null;
  const end = ofType(events, "end").find((x) => x.e.s === undefined) ?? null;
  const chooses = ofType(events, "choose");
  const ofItem = (itemId: string) =>
    chooses.filter(
      (x) =>
        (x.e.item ?? (itemIds.length === 1 ? itemIds[0] : null)) === itemId,
    );
  const order: string[] = [];
  for (const x of chooses) {
    const id = x.e.item ?? (itemIds.length === 1 ? itemIds[0]! : null);
    if (id && !order.includes(id)) order.push(id);
  }
  const itemSignals = itemIds.map((itemId): ExamItemSignals => {
    const list = ofItem(itemId);
    const first = list[0] ?? null;
    const last = list.at(-1) ?? null;
    let reaction: AnswerReaction = {
      ms: null,
      early: false,
      excluded: false,
      from: null,
    };
    if (first && end && session) {
      const m = measure(session, end.t, first.t);
      reaction = {
        ms: m.ms,
        early: first.t < end.t,
        excluded: m.excluded,
        from: "audioEnd",
      };
    }
    let changes = 0;
    list.forEach((x, i) => {
      if (i > 0 && x.e.choice !== list[i - 1]!.e.choice) changes++;
    });
    const base = end?.t ?? first?.t ?? 0;
    const choice = last?.e.choice ?? null;
    const item = items.get(itemId);
    // 걸음 사건이 없으면(화면이 그 걸음을 못 봤다 — 창을 닫은 뒤 서버가 시간으로 넘김) 맞음을 모른다
    const seen = events.length > 0;
    return {
      itemId,
      type: item?.type ?? null,
      reaction,
      chooses: list.map((x) => ({ choice: x.e.choice, ms: x.t - base })),
      changes,
      choice,
      correct: !seen || !item ? null : choice === item.answer,
      windowLeftMs:
        last && end && last.t >= end.t
          ? end.t + SIGNAL_EXAM_WINDOW_MS - last.t
          : null,
    };
  });
  const next = ofType(events, "next").at(-1) ?? null;
  const expected = itemIds.filter((id) => order.includes(id));
  return {
    step,
    itemIds,
    session: session?.id ?? null,
    playAfter:
      shown && play && session ? measure(session, shown.t, play.t) : null,
    playDelay: play?.e.delay ?? null,
    audioEnded: end !== null,
    items: itemSignals,
    order,
    inOrder: order.every((id, i) => expected[i] === id),
    next: next?.e.by ?? null,
    lockedLeft: ofType(events, "locked").map((x) => x.e.left),
  };
}

export function examSignals(input: ExamSignalInput): ExamSignals {
  const sessions = sessionsOf(input.rows);
  const steps = input.steps.map((itemIds, step) =>
    stepSignal(step, itemIds, sessions, input.items),
  );
  const finish = sessions.flatMap((s) => ofType(s.events, "finish")).at(-1);
  return {
    examId: input.examId,
    finished: input.finished,
    timeUp: input.timeUp ?? finish?.e.timeUp ?? null,
    page: pageSignals(sessions, input.rows.length),
    steps,
    autoNext: steps.filter((s) => s.next === "auto").length,
    // 화면이 본 걸음에서 안 고른 물음(못 본 걸음은 세지 않는다 — 그 판정은 서버 실전 상태의 몫)
    unanswered: steps.reduce(
      (sum, s) =>
        sum + (s.session ? s.items.filter((i) => i.choice === null).length : 0),
      0,
    ),
    outOfOrder: steps.filter((s) => s.itemIds.length > 1 && !s.inOrder).length,
  };
}
