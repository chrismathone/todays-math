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
 *  - 받아쓰기 형은 판을 열 때 정해진다(원장님 2026-12-11) — 숙제는 교사가 숙제 설정에서, 혼자 연습은 학생이
 *    회차를 시작할 때 한 번 고른다. 문항마다 고르는 사건은 없다.
 *  - 합격선 미달이면 다시(숙제 설정이 켰을 때만). 혼자 연습은 다시 없이 끝나고 기록에 «미달»이 남는다.
 *  - 문장마다 다시 들은 횟수(`heardCounts`)와 처음 받아쓰기 점수를 따로 둔다 — 리포트 · 검사표가 쓴다.
 *  - 실전에서 틀린 문항을 잇는 판(«틀린 문항 연습하기»)은 실전의 틀림을 «첫 번째 틀림»으로 이어받는다(원장님
 *    2026-12-11 학생 Hi-fi 세부) — 틀린 횟수 1 · 처음 고른 답은 틀림으로 시작해, 연습에서 한 번 더 틀리면 해석이 열린다.
 * 🔴 차례에 맞지 않는 요청은 `OUT_OF_ORDER` 로 거절한다(건너뛰기 금지). 시각은 서버가 넣는다.
 * 🔴 «듣기 끝»은 판 시작 + 음원 길이, «들음»은 앞 표시(틀린 때 · 앞 «들음») + 그 문장 길이보다 일찍 오면
 *    `TOO_EARLY` — 재생기 반올림 1초까지 받는다(실전과 같은 결). 기록 «다시 들은 문장 · 걸린 시간»을 지킨다.
 */
import type { PracticeRelistenAdvance } from "@/contracts/listeningPracticeHttp.contract";
import type { DictationForm } from "./dictation";

export type ItemPhase =
  "listen" | "question" | "practice" | "dictation" | "done";
export const DICTATION_SCOPES = ["none", "all", "wrongOnly"] as const;
export type DictationScope = (typeof DICTATION_SCOPES)[number];

export interface ItemFlowPolicy {
  dictationScope: DictationScope;
  /** 숙제는 교사가 정한 형 · 혼자 연습은 학생이 회차를 시작할 때 고른 형 */
  dictationForm: DictationForm;
  passMark: number;
  retryBelowPass: boolean;
  /**
   * 다시 듣기 넘어가기(원장님 2026-12-11) — 판을 시작할 때 적어 판 동안 바뀌지 않는다(숙제 판은 숙제의 값 · 혼자 연습은
   * 종류 기본값). 이 칸이 없는 옛 상태는 `manual`.
   */
  relistenAdvance?: PracticeRelistenAdvance;
  /**
   * 수정안(원장님 2026-12-14 · 시연 «수정안» 줄에서만 켠다) — 듣는 동안 문제와 보기를 보이고 듣는 도중에도 답한다.
   * 맞히면 끝 · 틀리면 문장 다시 듣기 없이 곧장 받아쓰기(해석을 처음부터 보인다) · 받아쓰기는 기본형만.
   * 없으면 지금 흐름 그대로.
   */
  revised?: boolean;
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
  /**
   * 처음 답을 고른 때(서버 시각) — «한 번에 맞힘»의 «처음»은 판을 연 때가 아니라 이 때다(검토 2차 B5 · 원장님 2026-12-11).
   * 아직 안 골랐으면 null. 이 칸이 없는 옛 상태는 판을 연 때로 읽는다.
   */
  firstAnsweredAt?: string | null;
  /** `since` = 이 라운드에서 마지막으로 표시한 때(틀린 때 · 앞 «들음») — 다음 «들음»은 여기서 센다 */
  practice: {
    round: number;
    heard: number[];
    translationOn: boolean;
    since: string;
  } | null;
  /** 실전에서 틀린 문항을 이은 판이면 그 실전 — 틀린 횟수 1 로 시작했다 */
  fromExam: string | null;
  /** 다시 듣기에서 문장을 튼 횟수의 합 */
  sentencePlays: number;
  /** 문장마다 다시 들은 횟수(문장 차례) — 합이 `sentencePlays` */
  heardCounts: number[];
  translationUsed: boolean;
  dictation: { form: DictationForm; attempts: DictationAttempt[] };
}

export type ItemFlowEvent =
  | { type: "listened" }
  | { type: "answer"; choice: number }
  | { type: "heard"; sentence: number }
  | { type: "translation"; on: boolean }
  | { type: "retry" }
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
  given: ItemFlowPolicy,
  now: string,
  carried?: { examId: string },
): ItemFlowState {
  // 수정안은 받아쓰기 기본형만(원장님 2026-12-14 «받아쓰기 심화형 제거»)
  const policy: ItemFlowPolicy = given.revised
    ? { ...given, dictationForm: "basic" }
    : given;
  // 수정안에서 실전의 틀린 문항을 잇는 판은 곧장 받아쓰기부터
  if (carried && policy.revised)
    return {
      ...startItem(item, { ...policy, revised: false }, now, carried),
      policy,
      phase: policy.dictationScope === "none" ? "done" : "dictation",
      practice: null,
      finishedAt: policy.dictationScope === "none" ? now : null,
    };
  return {
    v: 1,
    // 실전에서 틀린 문항을 잇는 판은 다시 듣기 첫 라운드부터(학생 Hi-fi 최종 17 — 실전에서 이미 들었다 · 검토 B1)
    phase: carried ? "practice" : "listen",
    item,
    policy,
    startedAt: now,
    finishedAt: null,
    answers: [],
    wrongCount: carried ? 1 : 0,
    firstTryCorrect: carried ? false : null,
    firstAnsweredAt: null,
    fromExam: carried?.examId ?? null,
    practice: carried
      ? { round: 1, heard: [], translationOn: false, since: now }
      : null,
    sentencePlays: 0,
    heardCounts: Array.from({ length: item.sentenceCount }, () => 0),
    translationUsed: false,
    dictation: { form: policy.dictationForm, attempts: [] },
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
      // 수정안은 배속(최대 1.75배)이 있어 음원 길이보다 일찍 끝난다 — 이른 한계를 보지 않는다
      if (
        !state.policy.revised &&
        ms(now) <
          ms(state.startedAt) + state.item.audioMs - PRACTICE_AUDIO_TOLERANCE_MS
      )
        return reject("TOO_EARLY");
      return { ok: true, state: { ...state, phase: "question" } };

    case "answer": {
      // 수정안은 실전처럼 듣는 도중에도 답한다(원장님 2026-12-14 «듣기 · 문제 함께»)
      if (
        state.phase !== "question" &&
        !(state.phase === "listen" && state.policy.revised)
      )
        return reject("OUT_OF_ORDER");
      if (
        !Number.isInteger(event.choice) ||
        event.choice < 1 ||
        event.choice > state.item.choiceCount
      )
        return reject("INVALID");
      const answers = [...state.answers, event.choice];
      const firstTryCorrect =
        state.firstTryCorrect ?? event.choice === state.item.answer;
      const firstAnsweredAt = state.firstAnsweredAt ?? now;
      if (event.choice !== state.item.answer) {
        const wrongCount = state.wrongCount + 1;
        // 수정안 — 문장 다시 듣기 없이 곧장 받아쓰기(다시 풀지 않는다)
        if (state.policy.revised) {
          const wrong = {
            ...state,
            answers,
            firstTryCorrect,
            firstAnsweredAt,
            wrongCount,
            practice: null,
          };
          return {
            ok: true,
            state: needsDictation(wrong)
              ? { ...wrong, phase: "dictation" }
              : finish(wrong, now),
          };
        }
        return {
          ok: true,
          state: {
            ...state,
            answers,
            firstTryCorrect,
            firstAnsweredAt,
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
      const answered = {
        ...state,
        answers,
        firstTryCorrect,
        firstAnsweredAt,
        practice: null,
      };
      // 수정안은 맞히면 받아쓰기 없이 끝(원장님 2026-12-14 «맞힌 뒤 받아쓰기 없애»)
      if (state.policy.revised || !needsDictation(answered))
        return { ok: true, state: finish(answered, now) };
      return { ok: true, state: { ...answered, phase: "dictation" } };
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
          heardCounts: state.heardCounts.map((n, i) =>
            i === event.sentence ? n + 1 : n,
          ),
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

    case "dictated": {
      if (state.phase !== "dictation") return reject("OUT_OF_ORDER");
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
  /** 문장마다 다시 들은 횟수 */
  heardCounts: number[];
  translationUsed: boolean;
  dictationForm: DictationForm | null;
  /** 마지막 받아쓰기 점수 */
  dictationScore: number | null;
  dictationPassed: boolean | null;
  /** 처음 받아쓰기 점수 — «첫 번에 합격» · 평균은 이것으로 센다(다시 해서 합격한 것과 가른다) */
  dictationFirstScore: number | null;
  dictationFirstPassed: boolean | null;
  dictationAttempts: number;
  elapsedMs: number | null;
}

export function itemRecord(state: ItemFlowState): ItemRecord {
  const last = state.dictation.attempts.at(-1) ?? null;
  const first = state.dictation.attempts[0] ?? null;
  return {
    done: state.phase === "done",
    firstTryCorrect: state.firstTryCorrect,
    wrongCount: state.wrongCount,
    sentencePlays: state.sentencePlays,
    heardCounts: state.heardCounts,
    translationUsed: state.translationUsed,
    dictationForm: last?.form ?? null,
    dictationScore: last?.score ?? null,
    dictationPassed: last?.passed ?? null,
    dictationFirstScore: first?.score ?? null,
    dictationFirstPassed: first?.passed ?? null,
    dictationAttempts: state.dictation.attempts.length,
    elapsedMs: state.finishedAt
      ? Date.parse(state.finishedAt) - Date.parse(state.startedAt)
      : null,
  };
}
