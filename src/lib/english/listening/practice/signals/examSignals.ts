/**
 * 실전 한 판의 신호 — 걸음마다(문항 하나 또는 19 · 20 묶음): 보인 때 → 재생 · 늦게 시작 · 소리 끝 · 물음마다 첫 반응 · 고른
 * 차례 · 바꾼 횟수 · 마지막 답 · 잠김 동안 남은 시간 · 묶음 안에서 고른 차례 · «다음»(학생 · 시간) · 잠긴 «다음» 누름. 순수 함수.
 *
 *  - 🔴 고름 · 맞음 · 안 고름은 **서버 실전 상태**(`entries[i].choice` · `timedOut` · 실전을 연 때의 정답 `items[i].answer`)에서
 *    읽는다(검토 F3) — 실전 결과(`gradeExam`)와 같은 원천. 안 고른 물음의 맞음은 모름(null)이지 틀림이 아니다.
 *  - 🔴 한 걸음의 사건은 화면(새로 고쳐 이어 간 걸음)을 가로질러 모은다. 간격은 화면 안에서만 — 반응 · 남은 시간은 그 물음을
 *    처음 · 마지막으로 고른 화면의 소리 끝에서 잰다.
 *  - 잠김 동안 남은 시간(`windowLeftMs`): 소리가 끝난 뒤에 마지막으로 골랐으면 (소리 끝 + 10초) − 마지막 고름. 마감에 얼마나
 *    가까이 골랐나. 소리 중에 골랐으면 null(잠김 전).
 *  - 묶음 안에서 고른 차례(`order`): 걸음의 물음을 처음 고른 차례. 시험지 차례(19 → 20)와 다르면 `inOrder: false`.
 */
import { SIGNAL_EXAM_WINDOW_MS } from "./constants";
import { pageSignals, type PageSignals } from "./pageSignals";
import { partsOf, type AnswerReaction, type SignalPart } from "./runSignals";
import {
  measure,
  ofType,
  sessionsOf,
  type Measured,
  type SignalPacketRow,
  type TimedEvent,
} from "./timeline";

/** 서버 실전 상태의 물음 하나 — 🔴 고름 · 맞음의 정본 */
export interface ExamItemFacts {
  itemId: string;
  type: string;
  /** 실전을 연 때의 정답(`state.items[i].answer`) */
  answer: number;
  choice: number | null;
  /** 안 고른 채 걸음이 넘어갔다(`entries[i].timedOut`) */
  timedOut: boolean;
}

export interface ExamItemSignals {
  itemId: string;
  type: string | null;
  reaction: AnswerReaction;
  /** 고른 차례 — `ms` 는 그 화면의 소리 끝에서(소리 끝이 없는 화면은 null) */
  chooses: { choice: number; ms: number | null }[];
  changes: number;
  /** 서버가 받은 답 · 판정(안 고름이면 둘 다 null) */
  choice: number | null;
  correct: boolean | null;
  timedOut: boolean;
  windowLeftMs: number | null;
}

export interface ExamStepSignals {
  step: number;
  itemIds: string[];
  /** 이 걸음의 사건이 있던 화면(차례대로) — 비면 화면이 그 걸음을 못 봤다(꾸러미를 잃었거나 창을 닫은 뒤 시간이 넘김) */
  sessions: string[];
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
  /** 시간이 넘긴 걸음 · 안 고른 물음(서버 — 시간이 넘긴 걸음의 안 고른 물음) · 시험지 차례와 다르게 고른 묶음 */
  autoNext: number;
  unanswered: number;
  outOfOrder: number;
}

export interface ExamSignalInput {
  examId: string;
  finished: boolean;
  timeUp: boolean | null;
  /** 걸음마다 물음(시험지 차례) — 서버 실전 상태(시각으로 닫아 본 것)의 `steps` · `items` · `entries` */
  steps: ExamItemFacts[][];
  rows: readonly SignalPacketRow[];
}

type Choose = TimedEvent & {
  e: Extract<TimedEvent["e"], { type: "choose" }>;
};

function stepSignal(
  step: number,
  facts: ExamItemFacts[],
  parts: SignalPart[],
): ExamStepSignals {
  const itemIds = facts.map((f) => f.itemId);
  const endOf = (part: SignalPart) =>
    ofType(part.events, "end").find((x) => x.e.s === undefined) ?? null;
  const ofItem = (x: Choose) =>
    x.e.item ?? (itemIds.length === 1 ? itemIds[0]! : null);
  const chooses = parts.flatMap((part) =>
    ofType(part.events, "choose").map((x) => ({ part, x })),
  );
  const order: string[] = [];
  for (const { x } of chooses) {
    const id = ofItem(x);
    if (id && !order.includes(id)) order.push(id);
  }
  const items = facts.map((fact): ExamItemSignals => {
    const list = chooses.filter(({ x }) => ofItem(x) === fact.itemId);
    const first = list[0] ?? null;
    const last = list.at(-1) ?? null;
    let reaction: AnswerReaction = {
      ms: null,
      early: false,
      excluded: false,
      from: null,
    };
    const firstEnd = first ? endOf(first.part) : null;
    if (first && firstEnd) {
      const m = measure(first.part.session, firstEnd.t, first.x.t);
      reaction = {
        ms: m.ms,
        early: first.x.t < firstEnd.t,
        excluded: m.excluded,
        from: "audioEnd",
      };
    }
    let changes = 0;
    list.forEach(({ x }, i) => {
      if (i > 0 && x.e.choice !== list[i - 1]!.x.e.choice) changes++;
    });
    const lastEnd = last ? endOf(last.part) : null;
    return {
      itemId: fact.itemId,
      type: fact.type,
      reaction,
      chooses: list.map(({ part, x }) => {
        const end = endOf(part);
        return { choice: x.e.choice, ms: end ? x.t - end.t : null };
      }),
      changes,
      choice: fact.choice,
      correct: fact.choice === null ? null : fact.choice === fact.answer,
      timedOut: fact.timedOut,
      windowLeftMs:
        last && lastEnd && last.x.t >= lastEnd.t
          ? lastEnd.t + SIGNAL_EXAM_WINDOW_MS - last.x.t
          : null,
    };
  });
  // 보인 때 → 재생 · 늦게 시작은 재생을 누른 첫 화면에서
  const playPart = parts.find((p) => ofType(p.events, "play").length) ?? null;
  const play = playPart ? ofType(playPart.events, "play")[0]! : null;
  const shown = playPart
    ? (ofType(playPart.events, "shown").find((x) => x.t <= play!.t) ?? null)
    : null;
  const next = parts.flatMap((p) => ofType(p.events, "next")).at(-1) ?? null;
  const expected = itemIds.filter((id) => order.includes(id));
  return {
    step,
    itemIds,
    sessions: parts.map((p) => p.session.id),
    playAfter:
      shown && play && playPart
        ? measure(playPart.session, shown.t, play.t)
        : null,
    playDelay: play?.e.delay ?? null,
    audioEnded: parts.some((p) => endOf(p) !== null),
    items,
    order,
    inOrder: order.every((id, i) => expected[i] === id),
    next: next?.e.by ?? null,
    lockedLeft: parts.flatMap((p) =>
      ofType(p.events, "locked").map((x) => x.e.left),
    ),
  };
}

export function examSignals(input: ExamSignalInput): ExamSignals {
  const sessions = sessionsOf(input.rows);
  const steps = input.steps.map((facts, step) =>
    stepSignal(
      step,
      facts,
      partsOf(sessions, (x) => x.step === "exam" && x.round === step),
    ),
  );
  const finish = sessions.flatMap((s) => ofType(s.events, "finish")).at(-1);
  return {
    examId: input.examId,
    finished: input.finished,
    timeUp: input.timeUp ?? finish?.e.timeUp ?? null,
    page: pageSignals(sessions, input.rows.length),
    steps,
    autoNext: steps.filter((s) => s.next === "auto").length,
    unanswered: input.steps.flat().filter((f) => f.timedOut).length,
    outOfOrder: steps.filter((s) => s.itemIds.length > 1 && !s.inOrder).length,
  };
}
