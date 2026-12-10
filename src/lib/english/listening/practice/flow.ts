/**
 * 듣기평가 연습 — 한 문항의 흐름(D-166). 순수 상태 기계다. 서버가 이 함수로만 차례를 넘긴다.
 *
 *   듣기(listen) → 문제(question) ─맞음→ 받아쓰기(dictation) → 끝(done)
 *                       └─틀림→ 문장별 다시 듣기(practice) ─모든 문장을 다 들음→ 문제
 *
 * 서일 Power Listening 의 한 문항 흐름(분석 보고서 §2)을 기능으로 따랐다.
 *  - 다시 듣기는 **모든 문장을 다 들어야** 문제로 돌아간다(라운드마다 새로 센다).
 *  - 첫 다시 듣기는 영문만, **두 번째로 틀린 뒤부터** 해석을 켤 수 있다.
 *  - 맞힐 때까지 되풀이한다. 틀린 횟수가 기록의 «HINT» 자리다.
 *  - 받아쓰기 범위: 없음 · 전부 · 틀린 것만(한 번이라도 틀린 문항만).
 *  - 받아쓰기 형: 숙제가 정했으면 그 형, 안 정했으면 학생이 먼저 고른다.
 *  - 합격선 미달이면 다시(숙제 설정이 켰을 때만).
 * 🔴 차례에 맞지 않는 요청은 `OUT_OF_ORDER` 로 거절한다(건너뛰기 금지). 시각은 서버가 넣는다.
 * 🔴 «듣기 끝»은 판 시작 + 음원 길이, «들음»은 앞 표시(틀린 때 · 앞 «들음») + 그 문장 길이보다 일찍 오면
 *    `TOO_EARLY` — 재생기 반올림 1초까지 받는다(실전과 같은 결). 기록 «다시 들은 문장 · 걸린 시간»을 지킨다.
 */
import type { DictationForm } from "./dictation";

export type ItemPhase =
  "listen" | "question" | "practice" | "dictation" | "done";
export const DICTATION_SCOPES = ["none", "all", "wrongOnly"] as const;
export type DictationScope = (typeof DICTATION_SCOPES)[number];

export interface ItemFlowPolicy {
  dictationScope: DictationScope;
  /** null = 학생이 고른다 */
  dictationForm: DictationForm | null;
  passMark: number;
  retryBelowPass: boolean;
}

export interface ItemShape {
  sentenceCount: number;
  choiceCount: number;
  answer: number;
  /** 문항 음원 길이 */
  audioMs: number;
  /** 문장마다의 길이(문장 차례) */
  sentenceMs: number[];
}

/** 재생기 반올림 · 요청 지연을 받아 주는 너비(실전 `EXAM_AUDIO_TOLERANCE_MS` 와 같은 값) */
export const PRACTICE_AUDIO_TOLERANCE_MS = 1_000;
const ms = (iso: string) => Date.parse(iso);

export interface DictationAttempt {
  form: DictationForm;
  score: number;
  passed: boolean;
  at: string;
}

export interface ItemFlowState {
  v: 1;
  phase: ItemPhase;
  item: ItemShape;
  policy: ItemFlowPolicy;
  startedAt: string;
  finishedAt: string | null;
  /** 고른 답을 고른 차례대로 */
  answers: number[];
  wrongCount: number;
  firstTryCorrect: boolean | null;
  /** `since` = 이 라운드에서 마지막으로 표시한 때(틀린 때 · 앞 «들음») — 다음 «들음»은 여기서 센다 */
  practice: {
    round: number;
    heard: number[];
    translationOn: boolean;
    since: string;
  } | null;
  /** 다시 듣기에서 문장을 튼 횟수의 합 */
  sentencePlays: number;
  translationUsed: boolean;
  dictation: { form: DictationForm | null; attempts: DictationAttempt[] };
}

export type ItemFlowEvent =
  | { type: "listened" }
  | { type: "answer"; choice: number }
  | { type: "heard"; sentence: number }
  | { type: "translation"; on: boolean }
  | { type: "retry" }
  | { type: "chooseDictation"; form: DictationForm }
  | { type: "dictated"; form: DictationForm; score: number };

export type ItemFlowRejection =
  | "OUT_OF_ORDER"
  | "INVALID"
  | "NOT_ALL_HEARD"
  | "TRANSLATION_LOCKED"
  | "TOO_EARLY";

export type ItemFlowResult =
  | { ok: true; state: ItemFlowState }
  | { ok: false; code: ItemFlowRejection; message: string };

const MESSAGES: Record<ItemFlowRejection, string> = {
  OUT_OF_ORDER: "지금 단계에서 할 수 없는 요청입니다.",
  INVALID: "요청 값을 확인해 주세요.",
  NOT_ALL_HEARD: "모든 문장을 다 들어야 문제로 돌아갈 수 있습니다.",
  TRANSLATION_LOCKED: "해석은 두 번째로 틀린 뒤부터 볼 수 있습니다.",
  TOO_EARLY: "음성이 끝난 뒤에 알려 주세요.",
};
const reject = (code: ItemFlowRejection): ItemFlowResult => ({
  ok: false,
  code,
  message: MESSAGES[code],
});

export function startItem(
  item: ItemShape,
  policy: ItemFlowPolicy,
  now: string,
): ItemFlowState {
  return {
    v: 1,
    phase: "listen",
    item,
    policy,
    startedAt: now,
    finishedAt: null,
    answers: [],
    wrongCount: 0,
    firstTryCorrect: null,
    practice: null,
    sentencePlays: 0,
    translationUsed: false,
    dictation: { form: null, attempts: [] },
  };
}

function needsDictation(state: ItemFlowState): boolean {
  const { dictationScope } = state.policy;
  return (
    dictationScope === "all" ||
    (dictationScope === "wrongOnly" && state.wrongCount > 0)
  );
}

const finish = (state: ItemFlowState, now: string): ItemFlowState => ({
  ...state,
  phase: "done",
  practice: null,
  finishedAt: now,
});

export function advanceItem(
  state: ItemFlowState,
  event: ItemFlowEvent,
  now: string,
): ItemFlowResult {
  switch (event.type) {
    case "listened":
      if (state.phase !== "listen") return reject("OUT_OF_ORDER");
      if (
        ms(now) <
        ms(state.startedAt) + state.item.audioMs - PRACTICE_AUDIO_TOLERANCE_MS
      )
        return reject("TOO_EARLY");
      return { ok: true, state: { ...state, phase: "question" } };

    case "answer": {
      if (state.phase !== "question") return reject("OUT_OF_ORDER");
      if (
        !Number.isInteger(event.choice) ||
        event.choice < 1 ||
        event.choice > state.item.choiceCount
      )
        return reject("INVALID");
      const answers = [...state.answers, event.choice];
      const firstTryCorrect =
        state.firstTryCorrect ?? event.choice === state.item.answer;
      if (event.choice !== state.item.answer) {
        const wrongCount = state.wrongCount + 1;
        return {
          ok: true,
          state: {
            ...state,
            answers,
            firstTryCorrect,
            wrongCount,
            phase: "practice",
            practice: {
              round: wrongCount,
              heard: [],
              translationOn: false,
              since: now,
            },
          },
        };
      }
      const answered = { ...state, answers, firstTryCorrect, practice: null };
      if (!needsDictation(answered))
        return { ok: true, state: finish(answered, now) };
      return {
        ok: true,
        state: {
          ...answered,
          phase: "dictation",
          dictation: {
            form: state.policy.dictationForm,
            attempts: state.dictation.attempts,
          },
        },
      };
    }

    case "heard": {
      if (state.phase !== "practice" || !state.practice)
        return reject("OUT_OF_ORDER");
      if (
        !Number.isInteger(event.sentence) ||
        event.sentence < 0 ||
        event.sentence >= state.item.sentenceCount
      )
        return reject("INVALID");
      if (
        ms(now) <
        ms(state.practice.since) +
          (state.item.sentenceMs[event.sentence] ?? 0) -
          PRACTICE_AUDIO_TOLERANCE_MS
      )
        return reject("TOO_EARLY");
      const heard = state.practice.heard.includes(event.sentence)
        ? state.practice.heard
        : [...state.practice.heard, event.sentence].sort((a, b) => a - b);
      return {
        ok: true,
        state: {
          ...state,
          sentencePlays: state.sentencePlays + 1,
          practice: { ...state.practice, heard, since: now },
        },
      };
    }

    case "translation": {
      if (state.phase !== "practice" || !state.practice)
        return reject("OUT_OF_ORDER");
      if (event.on && state.practice.round < 2)
        return reject("TRANSLATION_LOCKED");
      return {
        ok: true,
        state: {
          ...state,
          translationUsed: state.translationUsed || event.on,
          practice: { ...state.practice, translationOn: event.on },
        },
      };
    }

    case "retry":
      if (state.phase !== "practice" || !state.practice)
        return reject("OUT_OF_ORDER");
      if (state.practice.heard.length < state.item.sentenceCount)
        return reject("NOT_ALL_HEARD");
      return {
        ok: true,
        state: { ...state, phase: "question", practice: null },
      };

    case "chooseDictation":
      if (state.phase !== "dictation" || state.dictation.form !== null)
        return reject("OUT_OF_ORDER");
      return {
        ok: true,
        state: {
          ...state,
          dictation: { ...state.dictation, form: event.form },
        },
      };

    case "dictated": {
      if (state.phase !== "dictation" || state.dictation.form === null)
        return reject("OUT_OF_ORDER");
      if (
        event.form !== state.dictation.form ||
        !Number.isInteger(event.score) ||
        event.score < 0 ||
        event.score > 100
      )
        return reject("INVALID");
      const passed = event.score >= state.policy.passMark;
      const dictation = {
        form: state.dictation.form,
        attempts: [
          ...state.dictation.attempts,
          { form: event.form, score: event.score, passed, at: now },
        ],
      };
      const next = { ...state, dictation };
      if (passed || !state.policy.retryBelowPass)
        return { ok: true, state: finish(next, now) };
      return { ok: true, state: next };
    }
    default:
      return reject("INVALID");
  }
}

/** 문항 하나의 기록 — 표 칸과 1:1 */
export interface ItemRecord {
  done: boolean;
  firstTryCorrect: boolean | null;
  wrongCount: number;
  sentencePlays: number;
  translationUsed: boolean;
  dictationForm: DictationForm | null;
  /** 마지막 받아쓰기 점수 */
  dictationScore: number | null;
  dictationPassed: boolean | null;
  dictationAttempts: number;
  elapsedMs: number | null;
}

export function itemRecord(state: ItemFlowState): ItemRecord {
  const last = state.dictation.attempts.at(-1) ?? null;
  return {
    done: state.phase === "done",
    firstTryCorrect: state.firstTryCorrect,
    wrongCount: state.wrongCount,
    sentencePlays: state.sentencePlays,
    translationUsed: state.translationUsed,
    dictationForm: last?.form ?? null,
    dictationScore: last?.score ?? null,
    dictationPassed: last?.passed ?? null,
    dictationAttempts: state.dictation.attempts.length,
    elapsedMs: state.finishedAt
      ? Date.parse(state.finishedAt) - Date.parse(state.startedAt)
      : null,
  };
}
