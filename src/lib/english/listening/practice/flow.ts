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
 *
 * ── 과제의 «문제풀이 단계»(원장님 2026-12-22 · 계약 `listeningPracticeSteps.contract.ts`)
 * 정책에 `steps`(칸의 차례 배열)가 있으면 판은 그 차례로만 간다 — 상태가 «지금 몇 번째 칸인가»(`cursor`)를 들고, 칸을 마치면 이
 * 학생이 지나는 다음 칸(`practiceBlockApplies`)으로 넘긴다. 위의 두 흐름(옛 흐름 · `revised`)도 이 배열로 적을 수 있지만,
 * **`steps` 가 없는 판은 아래의 옛 길을 글자 그대로 간다**(`listeningPracticeStepsRegression.test.ts` 가 지문으로 잠근다).
 *  - 단계 이름(`phase`)은 늘리지 않는다 — DB 의 CHECK 와 이 코드보다 옛 판이 다섯만 안다. 틀림 안내 · 정답 해설 칸은
 *    `practice` 로 적고 어느 칸인지는 `cursor` 가 말한다. 옛 판이 그런 판을 열면 «다시 듣기»로 보고 이어 간다(깨지지 않는다).
 *  - 받아쓰기 칸이 여럿이면 기록(첫 점수 · 마지막 점수 · 합격 · 형 · 횟수)은 모두 **그 학생이 처음 한 받아쓰기 칸**의 것이다.
 *    뒤의 칸은 연습이라 검사표 · 리포트에 세지 않는다. 다시 들은 횟수는 다시 듣기 칸 전부의 합.
 */
import type { PracticeRelistenAdvance } from "@/contracts/listeningPracticeHttp.contract";
import {
  PRACTICE_MAX_PLAYBACK_RATE,
  practiceBlockApplies,
  practiceRetryAnchor,
  type PracticeBlock,
  type PracticeFlowSteps,
} from "@/contracts/listeningPracticeSteps.contract";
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
  /**
   * 과제의 문제풀이 단계(원장님 2026-12-22) — 있으면 이 차례가 흐름의 전부다(위의 받아쓰기 범위 · 형 · 다시 · 넘어가기 칸은 보지
   * 않는다 — 합격선만 쓴다). 판을 열 때 적어 판 동안 바뀌지 않는다.
   */
  steps?: PracticeFlowSteps;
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
  /** 단계 구성이 있는 판만 — 어느 받아쓰기 칸에서 했나(칸의 id) */
  block?: string;
}

/** 단계 구성이 있는 판의 지금 자리 */
export interface ItemFlowCursor {
  /** `steps.blocks` 의 자리 — 듣기 · 문제면 -1, 끝나면 칸 수 */
  at: number;
  /** 칸에 들어온 횟수 — 같은 종류의 칸이 이어져도(또는 되돌아와도) «다른 칸»임을 안다 */
  turn: number;
  /** 이 칸에 들어온 때까지 한 받아쓰기 횟수 — 이 칸에서 몇 번째인가를 센다 */
  tried: number;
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
  /** 단계 구성이 있는 판만(`policy.steps`) */
  cursor?: ItemFlowCursor;
}

export type ItemFlowEvent =
  | { type: "listened" }
  | { type: "answer"; choice: number }
  | { type: "heard"; sentence: number }
  | { type: "translation"; on: boolean }
  | { type: "retry" }
  /** 단계 구성이 있는 판만 — 틀림 안내 · 다시 듣기 · 정답 해설 칸을 마쳤다 */
  | { type: "next" }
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
const reject = (
  code: ItemFlowRejection,
  message: string = MESSAGES[code],
): ItemFlowResult => ({ ok: false, code, message });

export function startItem(
  item: ItemShape,
  given: ItemFlowPolicy,
  now: string,
  carried?: { examId: string },
): ItemFlowState {
  if (given.steps) return startSteps(item, given, given.steps, now, carried);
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
  if (state.policy.steps)
    return advanceSteps(state, state.policy.steps, event, now);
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
    case "next":
      return reject("OUT_OF_ORDER");
    default:
      return reject("INVALID");
  }
}

// ── 과제의 문제풀이 단계 ─────────────────────────────────────────────────

/** 배속으로 들으면 음원 길이보다 일찍 끝난다 — 가장 빠른 배속까지 받는다 */
const earliest = (length: number) =>
  length / PRACTICE_MAX_PLAYBACK_RATE - PRACTICE_AUDIO_TOLERANCE_MS;

/** 지금 칸 — 듣기 · 문제(-1)와 끝(칸 수)이면 null */
export function currentBlock(state: ItemFlowState): PracticeBlock | null {
  return state.policy.steps?.blocks[state.cursor?.at ?? -1] ?? null;
}

/** 이 학생이 `from` 부터 지나는 첫 칸의 자리 — 없으면 칸 수 */
function blockFrom(
  state: ItemFlowState,
  steps: PracticeFlowSteps,
  from: number,
): number {
  const facts = {
    firstWrong: state.firstTryCorrect === false,
    solved: state.answers.at(-1) === state.item.answer,
  };
  let at = from;
  while (
    at < steps.blocks.length &&
    !practiceBlockApplies(steps.blocks[at]!, facts)
  )
    at++;
  return at;
}

/**
 * 지금 칸(틀림 안내 · 다시 듣기 · 해설)을 마치면 갈 칸의 종류 — 화면이 단추에 «다음에 무엇인지»를 적는 데 쓴다. 이 칸들은 답을
 * 받지 않아 다음이 이미 정해져 있다. 문제 · 받아쓰기 칸은 결과에 따라 갈리므로 null.
 */
export function nextBlockKind(
  state: ItemFlowState,
): PracticeBlock["kind"] | "end" | null {
  const steps = state.policy.steps;
  if (!steps || state.phase !== "practice") return null;
  const at = blockFrom(state, steps, (state.cursor?.at ?? -1) + 1);
  return steps.blocks[at]?.kind ?? "end";
}

/** `from` 부터 이 학생이 지나는 첫 칸에 들어간다 — 없으면 끝 */
function enterBlock(
  state: ItemFlowState,
  steps: PracticeFlowSteps,
  from: number,
  now: string,
): ItemFlowState {
  const at = blockFrom(state, steps, from);
  const cursor: ItemFlowCursor = {
    at,
    turn: (state.cursor?.turn ?? 0) + 1,
    tried: state.dictation.attempts.length,
  };
  const block = steps.blocks[at];
  if (!block) return finish({ ...state, cursor }, now);
  if (block.kind === "retry")
    return { ...state, cursor, phase: "question", practice: null };
  if (block.kind === "dictation")
    return {
      ...state,
      cursor,
      phase: "dictation",
      practice: null,
      dictation: { ...state.dictation, form: block.form },
    };
  // 틀림 안내 · 정답 해설도 `practice` 로 적고 `practice` 칸을 채워 둔다 — 단계를 모르는 옛 판이 «다시 듣기»로 이어 가게
  const korean = block.kind === "relisten" && block.text === "enKo";
  return {
    ...state,
    cursor,
    phase: "practice",
    practice: {
      round: Math.max(1, state.wrongCount),
      heard: [],
      translationOn: korean,
      since: now,
    },
    translationUsed: state.translationUsed || korean,
  };
}

function startSteps(
  item: ItemShape,
  policy: ItemFlowPolicy,
  steps: PracticeFlowSteps,
  now: string,
  carried?: { examId: string },
): ItemFlowState {
  const plain: ItemFlowPolicy = { ...policy };
  delete plain.steps;
  delete plain.revised;
  const state: ItemFlowState = {
    ...startItem(item, plain, now, carried),
    policy: { ...plain, steps },
    cursor: { at: -1, turn: 0, tried: 0 },
  };
  // 실전에서 틀린 문항을 잇는 판은 듣기 · 문제를 이미 했다 — 첫 칸부터
  return carried ? enterBlock(state, steps, 0, now) : state;
}

function advanceSteps(
  state: ItemFlowState,
  steps: PracticeFlowSteps,
  event: ItemFlowEvent,
  now: string,
): ItemFlowResult {
  const at = state.cursor?.at ?? -1;
  const block = currentBlock(state);
  const go = (next: ItemFlowState, from: number): ItemFlowResult => ({
    ok: true,
    state: enterBlock(next, steps, from, now),
  });
  switch (event.type) {
    case "listened":
      if (state.phase !== "listen") return reject("OUT_OF_ORDER");
      if (ms(now) < ms(state.startedAt) + earliest(state.item.audioMs))
        return reject("TOO_EARLY");
      return { ok: true, state: { ...state, phase: "question" } };

    case "answer": {
      if (
        state.phase !== "question" &&
        !(state.phase === "listen" && steps.listen === "together")
      )
        return reject("OUT_OF_ORDER");
      if (
        !Number.isInteger(event.choice) ||
        event.choice < 1 ||
        event.choice > state.item.choiceCount
      )
        return reject("INVALID");
      const correct = event.choice === state.item.answer;
      const answered: ItemFlowState = {
        ...state,
        answers: [...state.answers, event.choice],
        firstTryCorrect: state.firstTryCorrect ?? correct,
        firstAnsweredAt: state.firstAnsweredAt ?? now,
        wrongCount: state.wrongCount + (correct ? 0 : 1),
        practice: null,
      };
      // «맞힐 때까지»인 다시 풀기에서 또 틀리면 앞 문제 바로 뒤의 칸부터 다시
      if (!correct && block?.kind === "retry" && block.until === "correct")
        return go(answered, practiceRetryAnchor(steps.blocks, at));
      return go(answered, at + 1);
    }

    case "heard":
      if (
        state.phase !== "practice" ||
        !state.practice ||
        block?.kind !== "relisten"
      )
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
          earliest(state.item.sentenceMs[event.sentence] ?? 0)
      )
        return reject("TOO_EARLY");
      return {
        ok: true,
        state: {
          ...state,
          sentencePlays: state.sentencePlays + 1,
          heardCounts: state.heardCounts.map((n, i) =>
            i === event.sentence ? n + 1 : n,
          ),
          practice: {
            ...state.practice,
            heard: state.practice.heard.includes(event.sentence)
              ? state.practice.heard
              : [...state.practice.heard, event.sentence].sort((a, b) => a - b),
            since: now,
          },
        },
      };

    case "translation":
      if (
        state.phase !== "practice" ||
        !state.practice ||
        block?.kind !== "relisten"
      )
        return reject("OUT_OF_ORDER");
      if (event.on && block.text !== "enKo")
        return reject(
          "TRANSLATION_LOCKED",
          "이 다시 듣기는 해석 없이 듣습니다.",
        );
      return {
        ok: true,
        state: {
          ...state,
          translationUsed: state.translationUsed || event.on,
          practice: { ...state.practice, translationOn: event.on },
        },
      };

    // `retry` 는 단계를 모르는 화면이 다시 듣기를 마칠 때 보내는 이름 — 같은 일로 받는다
    case "retry":
    case "next":
      if (state.phase !== "practice" || !state.practice)
        return reject("OUT_OF_ORDER");
      if (
        block?.kind === "relisten" &&
        state.practice.heard.length < state.item.sentenceCount
      )
        return reject(
          "NOT_ALL_HEARD",
          "모든 문장을 다 들어야 넘어갈 수 있습니다.",
        );
      return go(state, at + 1);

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
      const next: ItemFlowState = {
        ...state,
        dictation: {
          form: state.dictation.form,
          attempts: [
            ...state.dictation.attempts,
            {
              form: event.form,
              score: event.score,
              passed,
              at: now,
              ...(block ? { block: block.id } : {}),
            },
          ],
        },
      };
      const until = block?.kind === "dictation" ? block.until : "once";
      const over =
        until === "once" || (until === "pass" ? passed : event.score === 100);
      return over ? go(next, at + 1) : { ok: true, state: next };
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
  /** 마지막 받아쓰기 점수 — 받아쓰기 칸이 여럿이면 형 · 점수 · 합격 · 횟수 모두 그 학생이 처음 한 칸의 것 */
  dictationScore: number | null;
  dictationPassed: boolean | null;
  /** 처음 받아쓰기 점수 — «첫 번에 합격» · 평균은 이것으로 센다(다시 해서 합격한 것과 가른다) */
  dictationFirstScore: number | null;
  dictationFirstPassed: boolean | null;
  dictationAttempts: number;
  elapsedMs: number | null;
}

export function itemRecord(state: ItemFlowState): ItemRecord {
  const first = state.dictation.attempts[0] ?? null;
  // 받아쓰기 칸이 여럿이면 처음 한 칸의 것만 센다(뒤의 칸은 연습) — 단계 구성이 없는 판은 모두 한 칸이다
  const own = state.dictation.attempts.filter((a) => a.block === first?.block);
  const last = own.at(-1) ?? null;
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
    dictationAttempts: own.length,
    elapsedMs: state.finishedAt
      ? Date.parse(state.finishedAt) - Date.parse(state.startedAt)
      : null,
  };
}
