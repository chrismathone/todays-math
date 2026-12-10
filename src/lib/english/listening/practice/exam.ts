/**
 * 듣기평가 연습 — 실전 모드(D-166). 회차 20문항을 한 번에 푼다. 순수 함수다.
 *
 * 서일 ELTO 듣기 인증시험의 진행 방식(분석 보고서 §4.4)을 기능으로 따랐다.
 *  - 시작하면 취소가 없다(취소 사건이 없다).
 *  - 문항마다 음원은 한 번만(원장님 2026-12-11 «실전처럼»). 화면이 막고, 서버는 재생 사건(`played`)을 받아 두어
 *    **두 번째 재생 요청을 거절한다**(`ALREADY_PLAYED`). 기록에 «다시 들음»만 남기는 길은 쓰지 않았다 — 막는 화면은
 *    두 번째 재생을 알리지 않으니 그 기록은 늘 0 이다. 거절은 상태 하나(`playedAt`)로 끝나고, 학생 음원 길이
 *    구간을 내 줄 때 «이 문항을 이미 틀었나»를 물을 자리가 된다.
 *  - 답을 고르면 바로 다음으로 넘길 수 있다(음성이 끝나기 전이어도 — 원장님 2026-12-11 학생 Hi-fi 세부). 고르지 않았으면
 *    음성 끝 + 10초(마감)가 지나야 넘긴다 — 서버도 지킨다(`NOT_YET` · 검토 F3). 마감이 지나면 저절로 다음. 안 고른
 *    문항은 틀림(빈 답 = 틀림).
 *  - 재생을 늦춰 문제를 먼저 읽는 시간은 10초까지(검토 S5) — 마감은 «보인 때 + 10초 + 음원 길이 + 10초»를 넘지 않는다.
 *  - 학생이 창을 닫아도 서버가 시각으로 넘긴다 — `settleExam` 이 지난 문항을 «시간 끝»으로 닫는다. 그렇게 끝난 실전은
 *    `timeUp`(검토 F2 — 리포트의 «시간 끝»). 읽기(GET · 리포트)는 메모리에서만 닫고, 저장은 쓰는 요청이 한다.
 *  - 음성이 끝났다는 알림은 재생 전이면 `NOT_PLAYED`, 재생 + 음원 길이보다 이르면 `TOO_EARLY`(듣기를 건너뛰지 못하게).
 *  - 끝나면 채점 — 유형별 · 묶음별 맞힌 수 · 점수(100점 환산). 🔴 등급 · 학년 이름은 붙이지 않는다(원장님 2026-12-11).
 *  - 끝난 뒤 결과 다시 보기는 횟수 제한이 없다(원장님 2026-12-11).
 */

export const EXAM_ANSWER_WINDOW_MS = 10_000;
/** 망 지연 여유 — 마감 뒤 이만큼은 받아 준다 */
export const EXAM_GRACE_MS = 2_000;
/** 음원 끝 알림을 음원 길이보다 이만큼까지는 일찍 받아 준다(재생기 반올림) */
export const EXAM_AUDIO_TOLERANCE_MS = 1_000;
/** 문항이 보인 뒤 재생을 늦출 수 있는 시간 — 이보다 늦게 틀어도 마감은 «보인 때 + 이 값 + 음원 길이 + 10초» */
export const EXAM_PLAY_SLACK_MS = 10_000;

export interface ExamItemShape {
  itemId: string;
  type: string;
  answer: number;
  choiceCount: number;
  durationMs: number;
}

export interface ExamEntry {
  shownAt: string | null;
  /** 재생한 때 — 문항마다 한 번 */
  playedAt: string | null;
  audioEndedAt: string | null;
  choice: number | null;
  answeredAt: string | null;
  timedOut: boolean;
}

export interface ExamState {
  v: 1;
  startedAt: string;
  finishedAt: string | null;
  current: number;
  items: ExamItemShape[];
  entries: ExamEntry[];
  /** 끝난 실전이 서버의 시각으로 닫혔다(학생이 마지막 «다음»을 누르지 않았다) — 옛 판에는 칸이 없다 */
  timeUp?: boolean;
}

/**
 * 사건마다 화면이 보이던 문항 번호(`index` = 그때의 `current`)를 싣는다. 서버가 시각으로 문항을 넘긴 뒤에
 * 늦게 온 사건이 아직 안 본 다음 문항에 적히지 않게 — 다르면 `MOVED_ON`(넘긴 상태는 서비스가 저장한다).
 */
export type ExamEvent =
  | { type: "played"; index: number }
  | { type: "audioEnded"; index: number }
  | { type: "answer"; index: number; choice: number }
  | { type: "next"; index: number };

export type ExamRejection =
  | "FINISHED"
  | "TOO_EARLY"
  | "INVALID"
  | "NOT_YET"
  | "MOVED_ON"
  | "ALREADY_PLAYED"
  | "NOT_PLAYED";
export type ExamResult =
  | { ok: true; state: ExamState }
  | { ok: false; code: ExamRejection; message: string };

const MESSAGES: Record<ExamRejection, string> = {
  FINISHED: "이미 끝난 시험입니다.",
  TOO_EARLY: "음성이 끝난 뒤에 알려 주세요.",
  INVALID: "요청 값을 확인해 주세요.",
  NOT_YET:
    "답을 고르지 않았으면 음성이 끝나고 10초 뒤에 다음 문제로 넘어갑니다.",
  MOVED_ON: "시간이 지나 다음 문제로 넘어갔습니다.",
  ALREADY_PLAYED: "실전에서는 문항마다 한 번만 들을 수 있습니다.",
  NOT_PLAYED: "음성을 먼저 재생해 주세요.",
};
const reject = (code: ExamRejection): ExamResult => ({
  ok: false,
  code,
  message: MESSAGES[code],
});
const ms = (iso: string) => Date.parse(iso);
const iso = (t: number) => new Date(t).toISOString();

export function startExam(items: ExamItemShape[], now: string): ExamState {
  return {
    v: 1,
    startedAt: now,
    finishedAt: null,
    current: 0,
    items,
    entries: items.map((_, i) => ({
      shownAt: i === 0 ? now : null,
      playedAt: null,
      audioEndedAt: null,
      choice: null,
      answeredAt: null,
      timedOut: false,
    })),
  };
}

/**
 * 지금 문항이 저절로 넘어가는 시각(망 여유 제외) — 음성 끝(알림 또는 재생 · 보인 때 + 길이) + 10초.
 * 음성 끝은 «보인 때 + 재생 늦춤 10초 + 길이»를 넘지 않는다(재생을 미뤄 문제를 오래 읽지 못하게 — 검토 S5).
 */
export function examDeadline(state: ExamState): number | null {
  if (state.finishedAt) return null;
  const item = state.items[state.current]!;
  const entry = state.entries[state.current]!;
  const shown = ms(entry.shownAt!);
  const ended = entry.audioEndedAt
    ? ms(entry.audioEndedAt)
    : ms(entry.playedAt ?? entry.shownAt!) + item.durationMs;
  const latest = shown + EXAM_PLAY_SLACK_MS + item.durationMs;
  return Math.min(ended, latest) + EXAM_ANSWER_WINDOW_MS;
}

/** `by` — 서버의 시각(settle)이 넘겼나, 학생의 «다음»인가. 마지막 문항을 시각으로 넘기면 실전이 «시간 끝» */
function moveOn(state: ExamState, at: number, by: "time" | "next"): ExamState {
  // 안 고른 문항은 어느 쪽이든 «시간 끝» — 안 고른 «다음»은 마감 뒤에만 받는다
  const entries = state.entries.map((e, i) =>
    i === state.current ? { ...e, timedOut: e.choice === null } : e,
  );
  const current = state.current + 1;
  if (current >= state.items.length)
    return {
      ...state,
      entries,
      current,
      finishedAt: iso(at),
      timeUp: by === "time",
    };
  entries[current] = { ...entries[current]!, shownAt: iso(at) };
  return { ...state, entries, current };
}

/** 마감이 지난 문항을 차례로 닫는다 — 다음 문항은 앞 문항의 마감 시각에 나온 것으로 본다 */
export function settleExam(state: ExamState, now: string): ExamState {
  let next = state;
  for (;;) {
    const deadline = examDeadline(next);
    if (deadline === null || deadline + EXAM_GRACE_MS > ms(now)) return next;
    next = moveOn(next, deadline, "time");
  }
}

export function advanceExam(
  state: ExamState,
  event: ExamEvent,
  now: string,
): ExamResult {
  const settled = settleExam(state, now);
  if (settled.finishedAt) return reject("FINISHED");
  if (event.index !== settled.current) return reject("MOVED_ON");
  const item = settled.items[settled.current]!;
  const entry = settled.entries[settled.current]!;
  const replace = (patch: Partial<ExamEntry>): ExamState => ({
    ...settled,
    entries: settled.entries.map((e, i) =>
      i === settled.current ? { ...e, ...patch } : e,
    ),
  });
  switch (event.type) {
    case "played":
      if (entry.playedAt) return reject("ALREADY_PLAYED");
      return { ok: true, state: replace({ playedAt: now }) };
    case "audioEnded": {
      if (!entry.playedAt) return reject("NOT_PLAYED");
      if (entry.audioEndedAt) return { ok: true, state: settled };
      const earliest =
        ms(entry.playedAt) + item.durationMs - EXAM_AUDIO_TOLERANCE_MS;
      if (ms(now) < earliest) return reject("TOO_EARLY");
      return { ok: true, state: replace({ audioEndedAt: now }) };
    }
    case "answer":
      if (
        !Number.isInteger(event.choice) ||
        event.choice < 1 ||
        event.choice > item.choiceCount
      )
        return reject("INVALID");
      return {
        ok: true,
        state: replace({ choice: event.choice, answeredAt: now }),
      };
    case "next":
      // 안 고른 채로는 마감(음성 끝 + 10초)이 와야 — 화면의 잠긴 단추를 서버도 지킨다
      if (entry.choice === null && ms(now) < examDeadline(settled)!)
        return reject("NOT_YET");
      return { ok: true, state: moveOn(settled, ms(now), "next") };
    default:
      return reject("INVALID");
  }
}

/**
 * 유형 묶음 — 우리 묶음이다(ELTO 의 영역 이름 · 배점을 옮기지 않았다). 유형 키는 assessment-patterns 의 것.
 * 묶음에 없는 유형(unknown)은 «기타».
 */
export const EXAM_GROUPS = {
  main: ["gist", "purpose", "opinion"],
  context: ["relationship", "location", "emotion", "inference"],
  detail: ["detail", "sequence"],
  visual: ["visual", "number"],
  response: ["reply"],
} as const;
export type ExamGroup = keyof typeof EXAM_GROUPS | "other";
export function examGroupOf(type: string): ExamGroup {
  for (const [group, types] of Object.entries(EXAM_GROUPS))
    if ((types as readonly string[]).includes(type)) return group as ExamGroup;
  return "other";
}

export interface Tally {
  total: number;
  correct: number;
}
export interface ExamGrade {
  total: number;
  correct: number;
  unanswered: number;
  score: number;
  byType: Record<string, Tally>;
  byGroup: Partial<Record<ExamGroup, Tally>>;
  items: {
    itemId: string;
    type: string;
    choice: number | null;
    correct: boolean;
  }[];
}

export function gradeExam(state: ExamState): ExamGrade {
  const byType: Record<string, Tally> = {};
  const byGroup: Partial<Record<ExamGroup, Tally>> = {};
  const add = (bucket: Record<string, Tally>, key: string, ok: boolean) => {
    const tally = (bucket[key] ??= { total: 0, correct: 0 });
    tally.total++;
    if (ok) tally.correct++;
  };
  const items = state.items.map((item, i) => {
    const choice = state.entries[i]!.choice;
    const correct = choice === item.answer;
    add(byType, item.type, correct);
    add(byGroup as Record<string, Tally>, examGroupOf(item.type), correct);
    return { itemId: item.itemId, type: item.type, choice, correct };
  });
  const correct = items.filter((i) => i.correct).length;
  const total = items.length;
  const score = total ? Math.round((100 * correct) / total) : 0;
  return {
    total,
    correct,
    unanswered: items.filter((i) => i.choice === null).length,
    score,
    byType,
    byGroup,
    items,
  };
}
