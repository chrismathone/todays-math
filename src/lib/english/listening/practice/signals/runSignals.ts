/**
 * 문항 한 판(혼자 연습 · 숙제)의 신호 — 듣기 · 답(첫 반응 · 고른 차례 · 바꾼 횟수 · 확인까지) · 틀린 뒤 다시 듣기 ·
 * 받아쓰기 문장들. 순수 함수 — 꾸러미와 그 판의 세트 문항(있으면)만 받는다.
 *
 *  - 첫 반응: 첫 «고름» − 문항 소리가 끝난 때(처음 풀기) · «문제로 돌아가기»(둘째부터). 소리가 끝나기 전 고름은 음수 · `early`.
 *  - 맞음: 세트의 정답(그 판을 연 세트 판)으로 본다. 세트를 못 읽었으면 화면이 받은 응답의 `ok`.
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

export interface TrySignals {
  /** 몇 번째 풀기(1 = 처음) */
  try: number;
  session: string;
  reaction: AnswerReaction;
  /** 고른 차례 전부 — `ms` 는 반응의 기준(소리 끝 · 돌아온 때)에서, 기준이 없으면 첫 고름에서 */
  chooses: { choice: number; ms: number }[];
  /** 답을 바꾼 횟수(앞 고름과 다른 보기를 고른 수) */
  changes: number;
  /** 마지막 고름 → 확인 */
  decide: Measured | null;
  answer: number | null;
  correct: boolean | null;
}

export interface PracticeRoundSignals {
  round: number;
  session: string;
  /** 틀린 확인 → 문제로 돌아가기 */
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
  rows: readonly SignalPacketRow[];
  hesitationMs?: number;
}

const inStep = (step: TimedEvent["step"], round?: number) => (x: TimedEvent) =>
  x.step === step && (round === undefined || x.round === round);

function answerTries(
  sessions: readonly SignalSession[],
  item: SignalItemContext | null,
): TrySignals[] {
  const out: TrySignals[] = [];
  for (const session of sessions) {
    const rounds = [
      ...new Set(session.events.filter(inStep("question")).map((x) => x.round)),
    ].sort((a, b) => a - b);
    for (const round of rounds) {
      const events = session.events.filter(inStep("question", round));
      const chooses = ofType(events, "choose");
      const confirm = ofType(events, "confirm").at(-1) ?? null;
      const first = chooses[0] ?? confirm;
      // 반응의 기준 — 처음이면 문항 소리 끝(듣기 · 문제 걸음의 문항 음원 끝), 둘째부터는 «문제로 돌아가기»
      let anchor: { t: number; from: AnswerReaction["from"] } | null = null;
      let early = false;
      if (first) {
        const backs = ofType(session.events, "back").filter(
          (x) => x.t <= first.t,
        );
        const ends = ofType(session.events, "end").filter(
          (x) =>
            x.e.s === undefined &&
            (x.step === "listen" || x.step === "question"),
        );
        const endBefore = ends.filter((x) => x.t <= first.t).at(-1);
        if (backs.length && (!endBefore || backs.at(-1)!.t >= endBefore.t))
          anchor = { t: backs.at(-1)!.t, from: "back" };
        else if (endBefore) anchor = { t: endBefore.t, from: "audioEnd" };
        else {
          const endAfter = ends.find((x) => x.t > first.t);
          if (endAfter) {
            anchor = { t: endAfter.t, from: "audioEnd" };
            early = true;
          }
        }
      }
      const m = anchor && first ? measure(session, anchor.t, first.t) : null;
      const base = anchor?.t ?? chooses[0]?.t ?? 0;
      let changes = 0;
      chooses.forEach((x, i) => {
        if (i > 0 && x.e.choice !== chooses[i - 1]!.e.choice) changes++;
      });
      const lastChoose = chooses.at(-1) ?? null;
      const answer = confirm?.e.choice ?? null;
      out.push({
        try: round,
        session: session.id,
        reaction: {
          // 소리 중에 고른 것은 음수(기준이 고름보다 늦다)
          ms: m?.ms ?? null,
          early,
          excluded: m?.excluded ?? false,
          from: anchor?.from ?? null,
        },
        chooses: chooses.map((x) => ({ choice: x.e.choice, ms: x.t - base })),
        changes,
        decide:
          confirm && lastChoose
            ? measure(session, lastChoose.t, confirm.t)
            : null,
        answer,
        correct:
          answer === null
            ? null
            : item
              ? answer === item.answer
              : (confirm?.e.ok ?? null),
      });
    }
  }
  return out.sort((a, b) => a.try - b.try);
}

function practiceRounds(
  sessions: readonly SignalSession[],
): PracticeRoundSignals[] {
  const out: PracticeRoundSignals[] = [];
  for (const session of sessions) {
    const rounds = [
      ...new Set(session.events.filter(inStep("practice")).map((x) => x.round)),
    ].sort((a, b) => a - b);
    for (const round of rounds) {
      const events = session.events.filter(inStep("practice", round));
      const back = ofType(events, "back").at(-1) ?? null;
      const startT = events[0]!.t;
      // 틀린 확인 — 이 라운드 앞의 마지막 «확인»(같은 화면)
      const wrong = ofType(session.events, "confirm")
        .filter((x) => x.t <= startT)
        .at(-1);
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
      for (const x of events) {
        const e = x.e;
        if (e.type === "play" && e.s !== undefined) at(e.s).plays++;
        if (e.type === "end" && e.s !== undefined) at(e.s).ended++;
        if (e.type === "stop" && e.s !== undefined) at(e.s).cuts++;
      }
      // 머문 시간 — 지금 문장이 바뀐 때(`sentence`)가 경계. 그 사건이 없으면 문장 재생이 경계
      const marks = ofType(events, "sentence").length
        ? ofType(events, "sentence").map((x) => ({ t: x.t, s: x.e.s }))
        : events
            .filter((x) => x.e.type === "play" && x.e.s !== undefined)
            .map((x) => ({ t: x.t, s: (x.e as { s: number }).s }));
      const endT = back?.t ?? events.at(-1)!.t;
      let excludedSpans = 0;
      marks.forEach((mark, i) => {
        const to = marks[i + 1]?.t ?? endT;
        const m = measure(session, mark.t, to);
        if (m.excluded) excludedSpans++;
        else at(mark.s).dwellMs += m.ms!;
      });
      const toggles = ofType(events, "translation");
      out.push({
        round,
        session: session.id,
        toBack: back && wrong ? measure(session, wrong.t, back.t) : null,
        sentences: [...bySentence.values()].sort((a, b) => a.s - b.s),
        translation: {
          toggles: toggles.length,
          on: toggles.at(-1)?.e.on ?? false,
        },
        excludedSpans,
      });
    }
  }
  return out.sort((a, b) => a.round - b.round);
}

function dictationSentences(
  sessions: readonly SignalSession[],
  input: Pick<RunSignalInput, "item" | "dictationForm" | "hesitationMs">,
): DictationSentenceSignal[] {
  const out: DictationSentenceSignal[] = [];
  for (const session of sessions) {
    const events = session.events.filter(inStep("dictation"));
    const keys = new Map<string, TimedEvent[]>();
    for (const x of events) {
      const s = "s" in x.e ? x.e.s : undefined;
      if (s === undefined) continue;
      const key = `${x.round}:${s}`;
      keys.set(key, [...(keys.get(key) ?? []), x]);
    }
    for (const [key, list] of keys) {
      const [attempt, sentence] = key.split(":").map(Number) as [
        number,
        number,
      ];
      const start = list.find((x) => x.e.type === "dictStart");
      const form =
        (start?.e.type === "dictStart" ? start.e.form : null) ??
        input.dictationForm;
      const map =
        input.item && form
          ? dictationWordMap(input.item.sentences, sentence, form)
          : null;
      out.push(
        dictationSentenceSignal({
          session,
          attempt,
          sentence,
          events: list,
          map,
          form,
          hesitationMs: input.hesitationMs,
        }),
      );
    }
  }
  return out.sort((a, b) => a.attempt - b.attempt || a.sentence - b.sentence);
}

export function runSignals(input: RunSignalInput): RunSignals {
  const sessions = sessionsOf(input.rows);
  const tries = answerTries(sessions, input.item);
  const listenEvents = sessions.flatMap((s) =>
    s.events.filter(inStep("listen")),
  );
  const first = tries[0] ?? null;
  const last = tries.at(-1) ?? null;
  return {
    runId: input.runId,
    itemId: input.itemId,
    type: input.item?.type ?? null,
    number: input.item?.number ?? null,
    finished: input.finished,
    page: pageSignals(sessions, input.rows.length),
    listen: {
      plays: listenEvents.filter((x) => x.e.type === "play").length,
      ended: listenEvents.some((x) => x.e.type === "end"),
    },
    tries,
    practice: practiceRounds(sessions),
    dictation: dictationSentences(sessions, input),
    firstAnswer: first?.answer ?? null,
    firstCorrect: first?.correct ?? null,
    secondAnswer: tries[1]?.answer ?? null,
    lastAnswer: last?.answer ?? null,
    lastCorrect: last?.correct ?? null,
    answerChanges: tries.reduce((sum, x) => sum + x.changes, 0),
  };
}
