/**
 * 문항 한 판(혼자 연습 · 숙제)의 신호 — 듣기 · 답(첫 반응 · 고른 차례 · 바꾼 횟수 · 확인까지) · 틀린 뒤 다시 듣기 ·
 * 받아쓰기 문장들. 순수 함수 — 꾸러미 · 서버 판 상태의 답 · 그 판의 세트 문항(있으면)만 받는다.
 *
 *  - 🔴 답 · 맞음은 **서버 판 상태**(`state.answers` · 판을 연 때의 정답 `state.item.answer`)에서 읽는다(검토 F1 · F2). 신호는
 *    «무엇을 했나»의 기록이고 꾸러미는 버려질 수 있다(기록기는 한 번 다시 보낸 뒤 버린다) — 신호만으로 첫 답을 정하지 않는다.
 *    풀기 n(= 꾸러미의 `question` 번호)의 답은 `answers[n − 1]`(실전에서 이은 판은 실전의 답이 1 이라 `answers[n − 2]`).
 *  - 🔴 같은 풀기 · 다시 듣기 라운드 · 받아쓰기 문장은 **화면(새로 고침 · 이어 하기)을 가로질러 하나로** 묶는다. 간격(반응 ·
 *    확인까지 · 머문 시간 · 키 간격)은 화면 안에서만 잰다 — 화면이 다르면 `t` 의 원점이 달라 잇지 않는다.
 *  - 첫 반응: 첫 «고름» − 문항 소리가 끝난 때(처음 풀기) · «문제로 돌아가기»(둘째부터) — 그 풀기를 처음 고른 화면 안에서.
 *    소리가 끝나기 전 고름은 음수 · `early`.
 *  - 다시 듣기 라운드: 문장마다 재생 · 끝까지 들음 · 끊음 · 머문 시간(지금 문장이 바뀐 때 사이) · 해석 켬/끔 · 틀린 확인 →
 *    문제로 돌아가기까지.
 */
import type { DictationForm } from "../dictation";
import {
  dictationSentenceSignal,
  type DictationSentenceSignal,
} from "./dictationSignals";
import { pageSignals, type PageSignals } from "./pageSignals";
import {
  measure,
  ofType,
  sessionsOf,
  type Measured,
  type SignalPacketRow,
  type SignalSession,
  type TimedEvent,
} from "./timeline";
import { dictationWordMap } from "./words";

/** 세트 문항에서 계산에 쓰는 칸 — 그 판(set_version)의 것 */
export interface SignalItemContext {
  itemId: string;
  number: number;
  type: string;
  answer: number;
  sentences: { index: number; speaker: string; en: string }[];
}

export interface AnswerReaction {
  ms: number | null;
  /** 소리가 끝나기 전에 골랐다(ms 는 음수) */
  early: boolean;
  /** 이탈과 겹쳐 뺐다 */
  excluded: boolean;
  from: "audioEnd" | "back" | null;
}

/** 서버 판 상태에서 읽는 답 — 🔴 맞음의 정본 */
export interface RunStateFacts {
  /** 고른 답을 고른 차례대로(`state.answers`) */
  answers: readonly number[];
  /** 판을 연 때의 정답(`state.item.answer` — 그 판의 세트 판) */
  key: number;
  /** 실전에서 틀린 문항을 이은 판(`state.fromExam`) — 첫 답은 실전의 것이다 */
  carried: boolean;
}

export interface TrySignals {
  /** 몇 번째 풀기(1 = 처음) */
  try: number;
  /** 이 풀기의 사건이 있던 화면(차례대로) */
  sessions: string[];
  /** 이 풀기의 꾸러미가 왔다(없으면 시간 값이 없다 — 답 · 맞음은 서버 판 상태에서 그대로) */
  signals: boolean;
  reaction: AnswerReaction;
  /** 고른 차례 전부 — `ms` 는 반응의 기준(소리 끝 · 돌아온 때)에서. 기준과 다른 화면의 고름은 null */
  chooses: { choice: number; ms: number | null }[];
  /** 답을 바꾼 횟수(앞 고름과 다른 보기를 고른 수 — 화면을 가로질러) */
  changes: number;
  /** 마지막 고름 → 확인(확인이 든 화면 안에서) */
  decide: Measured | null;
  /** 서버가 받은 답 · 판정 — 서버 판 상태에 없으면 null(화면의 확인 · `ok` 를 믿지 않는다) */
  answer: number | null;
  correct: boolean | null;
}

export interface PracticeRoundSignals {
  round: number;
  sessions: string[];
  /** 틀린 확인 → 문제로 돌아가기(같은 화면 안에서) */
  toBack: Measured | null;
  sentences: {
    s: number;
    plays: number;
    ended: number;
    cuts: number;
    /** 이 문장에 머문 시간(이탈과 겹친 구간은 뺐다) */
    dwellMs: number;
  }[];
  translation: { toggles: number; on: boolean };
  /** 머문 시간에서 이탈로 뺀 구간 수 */
  excludedSpans: number;
}

export interface RunSignals {
  runId: string;
  itemId: string;
  type: string | null;
  number: number | null;
  /** 세트 판을 읽었나 — `missing` 이면 유형 · 번호 · 받아쓰기 낱말이 없다(검토 S2 — «잘 쳐서 0»과 가른다) */
  context: "ok" | "missing";
  /** 실전에서 이은 판 — 첫 답이 없다(실전의 것) */
  carried: boolean;
  finished: boolean;
  page: PageSignals;
  listen: { plays: number; ended: boolean };
  tries: TrySignals[];
  practice: PracticeRoundSignals[];
  dictation: DictationSentenceSignal[];
  firstAnswer: number | null;
  firstCorrect: boolean | null;
  /** 둘째 답(틀린 뒤 다시 듣고 고른 답) */
  secondAnswer: number | null;
  lastAnswer: number | null;
  lastCorrect: boolean | null;
  answerChanges: number;
}

export interface RunSignalInput {
  runId: string;
  itemId: string;
  finished: boolean;
  /** 판의 받아쓰기 형(판 상태 · 꾸러미의 `dictStart` 가 먼저) */
  dictationForm: DictationForm | null;
  item: SignalItemContext | null;
  state: RunStateFacts;
  rows: readonly SignalPacketRow[];
  hesitationMs?: number;
}

const inStep = (step: TimedEvent["step"], round?: number) => (x: TimedEvent) =>
  x.step === step && (round === undefined || x.round === round);

/** 화면마다 그 걸음 · 라운드의 사건(화면 차례 — 사건이 있는 화면만) */
export interface SignalPart {
  session: SignalSession;
  events: TimedEvent[];
}
export function partsOf(
  sessions: readonly SignalSession[],
  pick: (x: TimedEvent) => boolean,
): SignalPart[] {
  return sessions
    .map((session) => ({ session, events: session.events.filter(pick) }))
    .filter((p) => p.events.length > 0);
}

const roundsOf = (
  sessions: readonly SignalSession[],
  step: TimedEvent["step"],
) =>
  new Set(
    sessions.flatMap((s) => s.events.filter(inStep(step)).map((x) => x.round)),
  );

const NO_REACTION: AnswerReaction = {
  ms: null,
  early: false,
  excluded: false,
  from: null,
};

/** 반응의 기준 — 처음이면 문항 소리 끝(듣기 · 문제 걸음의 문항 음원 끝), 둘째부터는 «문제로 돌아가기». 그 화면 안에서 */
function reactionOf(
  session: SignalSession,
  firstT: number,
): { anchor: number | null; reaction: AnswerReaction } {
  const backs = ofType(session.events, "back").filter((x) => x.t <= firstT);
  const ends = ofType(session.events, "end").filter(
    (x) =>
      x.e.s === undefined && (x.step === "listen" || x.step === "question"),
  );
  const endBefore = ends.filter((x) => x.t <= firstT).at(-1);
  let anchor: { t: number; from: AnswerReaction["from"] } | null = null;
  let early = false;
  if (backs.length && (!endBefore || backs.at(-1)!.t >= endBefore.t))
    anchor = { t: backs.at(-1)!.t, from: "back" };
  else if (endBefore) anchor = { t: endBefore.t, from: "audioEnd" };
  else {
    const endAfter = ends.find((x) => x.t > firstT);
    if (endAfter) {
      anchor = { t: endAfter.t, from: "audioEnd" };
      early = true;
    }
  }
  if (!anchor) return { anchor: null, reaction: NO_REACTION };
  // 소리 중에 고른 것은 음수(기준이 고름보다 늦다)
  const m = measure(session, anchor.t, firstT);
  return {
    anchor: anchor.t,
    reaction: { ms: m.ms, early, excluded: m.excluded, from: anchor.from },
  };
}

function answerTries(
  sessions: readonly SignalSession[],
  state: RunStateFacts,
): TrySignals[] {
  const offset = state.carried ? 1 : 0;
  const tries = new Set(roundsOf(sessions, "question"));
  state.answers.forEach((_, i) => tries.add(i + 1 + offset));
  return [...tries]
    .sort((a, b) => a - b)
    .map((n): TrySignals => {
      const parts = partsOf(sessions, inStep("question", n));
      const picked = (p: SignalPart) =>
        p.events.find((x) => x.e.type === "choose" || x.e.type === "confirm");
      const firstPart = parts.find(picked) ?? null;
      const { anchor, reaction } = firstPart
        ? reactionOf(firstPart.session, picked(firstPart)!.t)
        : { anchor: null, reaction: NO_REACTION };
      const base =
        anchor ??
        (firstPart ? ofType(firstPart.events, "choose")[0]?.t : null) ??
        null;
      const chooses = parts.flatMap((p) =>
        ofType(p.events, "choose").map((x) => ({
          choice: x.e.choice,
          ms: p === firstPart && base !== null ? x.t - base : null,
        })),
      );
      let changes = 0;
      chooses.forEach((x, i) => {
        if (i > 0 && x.choice !== chooses[i - 1]!.choice) changes++;
      });
      // 확인까지 — 마지막 확인이 든 화면 안의 그 앞 마지막 고름부터
      let decide: Measured | null = null;
      const confirmPart = parts
        .filter((p) => ofType(p.events, "confirm").length)
        .at(-1);
      if (confirmPart) {
        const confirm = ofType(confirmPart.events, "confirm").at(-1)!;
        const lastChoose = ofType(confirmPart.events, "choose")
          .filter((x) => x.t <= confirm.t)
          .at(-1);
        if (lastChoose)
          decide = measure(confirmPart.session, lastChoose.t, confirm.t);
      }
      const answer = state.answers[n - 1 - offset] ?? null;
      return {
        try: n,
        sessions: parts.map((p) => p.session.id),
        signals: parts.length > 0,
        reaction,
        chooses,
        changes,
        decide,
        answer,
        correct: answer === null ? null : answer === state.key,
      };
    });
}

function practiceRounds(
  sessions: readonly SignalSession[],
): PracticeRoundSignals[] {
  return [...roundsOf(sessions, "practice")]
    .sort((a, b) => a - b)
    .map((round): PracticeRoundSignals => {
      const parts = partsOf(sessions, inStep("practice", round));
      const bySentence = new Map<
        number,
        PracticeRoundSignals["sentences"][number]
      >();
      const at = (s: number) => {
        let entry = bySentence.get(s);
        if (!entry) {
          entry = { s, plays: 0, ended: 0, cuts: 0, dwellMs: 0 };
          bySentence.set(s, entry);
        }
        return entry;
      };
      let toBack: Measured | null = null;
      let excludedSpans = 0;
      let toggles = 0;
      let on = false;
      for (const { session, events } of parts) {
        for (const x of events) {
          const e = x.e;
          if (e.type === "play" && e.s !== undefined) at(e.s).plays++;
          if (e.type === "end" && e.s !== undefined) at(e.s).ended++;
          if (e.type === "stop" && e.s !== undefined) at(e.s).cuts++;
        }
        const back = ofType(events, "back").at(-1) ?? null;
        // 머문 시간 — 지금 문장이 바뀐 때(`sentence`)가 경계. 그 사건이 없으면 문장 재생이 경계
        const marks = ofType(events, "sentence").length
          ? ofType(events, "sentence").map((x) => ({ t: x.t, s: x.e.s }))
          : events
              .filter((x) => x.e.type === "play" && x.e.s !== undefined)
              .map((x) => ({ t: x.t, s: (x.e as { s: number }).s }));
        const endT = back?.t ?? events.at(-1)!.t;
        marks.forEach((mark, i) => {
          const to = marks[i + 1]?.t ?? endT;
          const m = measure(session, mark.t, to);
          const entry = at(mark.s);
          if (m.excluded) excludedSpans++;
          else entry.dwellMs += m.ms!;
        });
        // 틀린 확인 — 이 화면에서 이 라운드 앞의 마지막 «확인»
        if (back) {
          const wrong = ofType(session.events, "confirm")
            .filter((x) => x.t <= events[0]!.t)
            .at(-1);
          if (wrong) toBack = measure(session, wrong.t, back.t);
        }
        const list = ofType(events, "translation");
        toggles += list.length;
        if (list.length) on = list.at(-1)!.e.on;
      }
      return {
        round,
        sessions: parts.map((p) => p.session.id),
        toBack,
        sentences: [...bySentence.values()].sort((a, b) => a.s - b.s),
        translation: { toggles, on },
        excludedSpans,
      };
    });
}

function dictationSentences(
  sessions: readonly SignalSession[],
  input: Pick<RunSignalInput, "item" | "dictationForm" | "hesitationMs">,
): DictationSentenceSignal[] {
  const keys = new Set<string>();
  for (const session of sessions)
    for (const x of session.events)
      if (x.step === "dictation" && "s" in x.e && x.e.s !== undefined)
        keys.add(`${x.round}:${x.e.s}`);
  return [...keys]
    .map((key) => {
      const [attempt, sentence] = key.split(":").map(Number) as [
        number,
        number,
      ];
      const parts = partsOf(
        sessions,
        (x) =>
          x.step === "dictation" &&
          x.round === attempt &&
          "s" in x.e &&
          x.e.s === sentence,
      );
      const start = parts.flatMap((p) => ofType(p.events, "dictStart")).at(0);
      const form = start?.e.form ?? input.dictationForm;
      const map =
        input.item && form
          ? dictationWordMap(input.item.sentences, sentence, form)
          : null;
      return dictationSentenceSignal({
        parts,
        attempt,
        sentence,
        map,
        form,
        hesitationMs: input.hesitationMs,
      });
    })
    .sort((a, b) => a.attempt - b.attempt || a.sentence - b.sentence);
}

export function runSignals(input: RunSignalInput): RunSignals {
  const sessions = sessionsOf(input.rows);
  const tries = answerTries(sessions, input.state);
  const listenEvents = sessions.flatMap((s) =>
    s.events.filter(inStep("listen")),
  );
  const at = (n: number) => tries.find((x) => x.try === n) ?? null;
  const last = tries.filter((x) => x.answer !== null).at(-1) ?? null;
  return {
    runId: input.runId,
    itemId: input.itemId,
    type: input.item?.type ?? null,
    number: input.item?.number ?? null,
    context: input.item ? "ok" : "missing",
    carried: input.state.carried,
    finished: input.finished,
    page: pageSignals(sessions, input.rows.length),
    listen: {
      plays: listenEvents.filter((x) => x.e.type === "play").length,
      ended: listenEvents.some((x) => x.e.type === "end"),
    },
    tries,
    practice: practiceRounds(sessions),
    dictation: dictationSentences(sessions, input),
    firstAnswer: at(1)?.answer ?? null,
    firstCorrect: at(1)?.correct ?? null,
    secondAnswer: at(2)?.answer ?? null,
    lastAnswer: last?.answer ?? null,
    lastCorrect: last?.correct ?? null,
    answerChanges: tries.reduce((sum, x) => sum + x.changes, 0),
  };
}
