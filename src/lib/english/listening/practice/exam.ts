/**
 * 듣기평가 연습 — 실전 모드(D-166). 회차 20문항을 한 번에 푼다. 순수 함수다.
 *
 * 🔴 실전은 «걸음» 단위로 간다(원장님 2026-12-11). 한 걸음은 문항 하나, 또는 **한 담화를 같이 쓰는 묶음**(고2 · 고3
 * 19 · 20번 — 긴 대화 하나 · 물음 둘). 묶음은 실제 시험지처럼 한 화면에 두 물음이고, 담화는 **한 번** 들으며 둘 다
 * 고른다. 묶음은 세트에서 읽어 낸다(`examSteps` 한 곳 — 계약 무변경). 재생 · 음성 끝 · 마감 · «다음» · 시간 끝은
 * 걸음마다, 답 · 채점 · «틀린 문항 연습» · «한 번에 맞힘»은 문항마다다. 혼자 연습 · 숙제는 묶음을 모른다(문항마다).
 *
 * 서일 ELTO 듣기 인증시험의 진행 방식(분석 보고서 §4.4)을 기능으로 따랐다.
 *  - 시작하면 취소가 없다(취소 사건이 없다).
 *  - 걸음마다 음원은 한 번만(원장님 2026-12-11 «실전처럼»). 화면이 막고, 서버는 재생 사건(`played`)을 받아 두어
 *    **두 번째 재생 요청을 거절한다**(`ALREADY_PLAYED`). 기록에 «다시 들음»만 남기는 길은 쓰지 않았다 — 막는 화면은
 *    두 번째 재생을 알리지 않으니 그 기록은 늘 0 이다. 거절은 상태 하나(`playedAt`)로 끝나고, 학생 음원 길이
 *    구간을 내 줄 때 «이 문항을 이미 틀었나»를 물을 자리가 된다.
 *  - 걸음의 물음을 다 고르면 바로 다음으로 넘길 수 있다(음성이 끝나기 전이어도 — 원장님 2026-12-11 학생 Hi-fi 세부).
 *    하나라도 안 골랐으면 음성 끝 + 10초(마감)가 지나야 넘긴다 — 서버도 지킨다(`NOT_YET` · 검토 F3). 마감이 지나면
 *    저절로 다음. 안 고른 물음은 틀림(빈 답 = 틀림).
 *  - 안 고른 «다음»은 «음성 끝 + 10초»와 «재생 + 길이 + 10초» 가운데 이른 때의 1초 전부터 받고, 위 끝은 없다 — 서버가
 *    이미 시각으로 닫은 걸음의 «다음»은 거절하지 않고 지금 상태를 돌려준다(검토 2차 F7 — 음성 끝 알림이 늦게 닿거나 화면의
 *    시계가 서버보다 이르면 생기던 409 를 없앴다). 받기 전이면 `NOT_YET` 과 남은 ms.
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
  /**
   * 문항이 든 세트와 그 판 — «실전처럼» 낸 과제의 판만(하루 몫이 회차 여럿 · 은행 · 만든 자료에 걸친다). 회차 하나를 푸는 혼자 하는
   * 실전은 판의 칸(`set_id` · `set_version`)에 하나만 적는다.
   */
  setId?: string;
  setVersion?: number;
}

/** 걸음의 짜임 — 문항 자리(`items` 의 index · 차례대로)와 그 걸음의 음원 길이(묶음은 한 구간이라 한 번) */
export interface ExamStepShape {
  items: number[];
  durationMs: number;
}

export interface ExamStep extends ExamStepShape {
  shownAt: string | null;
  /** 재생한 때 — 걸음마다 한 번 */
  playedAt: string | null;
  audioEndedAt: string | null;
}

/** 문항마다의 답 */
export interface ExamEntry {
  choice: number | null;
  answeredAt: string | null;
  /** 안 고른 채 걸음이 넘어갔다 */
  timedOut: boolean;
}

export interface ExamState {
  /** 2 = 걸음 단위(원장님 2026-12-11). 표가 아직 공유 DB 에 없어 1판(문항 단위) 행은 없다 — 1판은 읽지 않는다 */
  v: 2;
  startedAt: string;
  finishedAt: string | null;
  /** 지금 걸음(`steps` 의 index) */
  current: number;
  items: ExamItemShape[];
  steps: ExamStep[];
  /** 문항마다(`items` 와 같은 자리) */
  entries: ExamEntry[];
  /** 끝난 실전이 서버의 시각으로 닫혔다(학생이 마지막 «다음»을 누르지 않았다) — 옛 판에는 칸이 없다 */
  timeUp?: boolean;
}

/**
 * 사건마다 화면이 보이던 걸음 번호(`index` = 그때의 `current`)를 싣는다. 서버가 시각으로 걸음을 넘긴 뒤에
 * 늦게 온 사건이 아직 안 본 다음 걸음에 적히지 않게 — 다르면 `MOVED_ON`(넘긴 상태는 서비스가 저장한다).
 * 답은 어느 물음의 것인지 `itemId` 를 싣는다(그 걸음의 문항이 아니면 `INVALID`).
 */
export type ExamEvent =
  | { type: "played"; index: number }
  | { type: "audioEnded"; index: number }
  | { type: "answer"; index: number; itemId: string; choice: number }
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
  | {
      ok: false;
      code: ExamRejection;
      message: string;
      /** `NOT_YET` 만 — 안 고른 «다음»을 받기까지 남은 ms */
      waitMs?: number;
    };

const MESSAGES: Record<ExamRejection, string> = {
  FINISHED: "이미 끝난 시험입니다.",
  TOO_EARLY: "음성이 끝난 뒤에 알려 주세요.",
  INVALID: "요청 값을 확인해 주세요.",
  NOT_YET:
    "답을 다 고르지 않았으면 음성이 끝나고 10초 뒤에 다음 문제로 넘어갑니다.",
  MOVED_ON: "시간이 지나 다음 문제로 넘어갔습니다.",
  ALREADY_PLAYED: "실전에서는 한 번만 들을 수 있습니다.",
  NOT_PLAYED: "음성을 먼저 재생해 주세요.",
};
const reject = (code: ExamRejection): ExamResult => ({
  ok: false,
  code,
  message: MESSAGES[code],
});
const ms = (iso: string) => Date.parse(iso);
const iso = (t: number) => new Date(t).toISOString();

/** 걸음을 짓는 데 필요한 문항의 칸 — 세트 문항(`ListeningPracticeItem`)이 그대로 들어온다 */
interface StepSource {
  audio: { assetId: string; startMs: number; endMs: number };
}

/**
 * 세트에서 실전 걸음을 읽어 낸다 — **묶음의 정의는 여기 한 곳.** 같은 회차에서 이웃한 문항의 음원 구간
 * (`assetId` · `startMs` · `endMs`)이 똑같으면 한 걸음이다. 실제 자료: 고2 · 고3 원본 8회차 · 변형 18세트의 19 · 20번
 * (세트 저장소 검토 store-review.md F1) — 변형 원고의 `sharedWith` 와 모두 같은 답이다(시험).
 * 걸음의 길이는 그 구간 하나 — 묶음의 담화를 한 번만 센다.
 */
export function examSteps(set: {
  items: readonly StepSource[];
}): ExamStepShape[] {
  const steps: ExamStepShape[] = [];
  set.items.forEach((item, i) => {
    const before = set.items[i - 1]?.audio;
    const { audio } = item;
    if (
      before &&
      before.assetId === audio.assetId &&
      before.startMs === audio.startMs &&
      before.endMs === audio.endMs
    )
      steps[steps.length - 1]!.items.push(i);
    else steps.push({ items: [i], durationMs: audio.endMs - audio.startMs });
  });
  return steps;
}

export function startExam(
  items: ExamItemShape[],
  steps: readonly ExamStepShape[],
  now: string,
): ExamState {
  return {
    v: 2,
    startedAt: now,
    finishedAt: null,
    current: 0,
    items,
    steps: steps.map((step, i) => ({
      items: [...step.items],
      durationMs: step.durationMs,
      shownAt: i === 0 ? now : null,
      playedAt: null,
      audioEndedAt: null,
    })),
    entries: items.map(() => ({
      choice: null,
      answeredAt: null,
      timedOut: false,
    })),
  };
}

/** 지난 걸음들의 문항 자리 — 답이 정해진 문항(끝났으면 전부) */
export function passedItems(state: ExamState): Set<number> {
  const passed = state.finishedAt ? state.steps.length : state.current;
  return new Set(state.steps.slice(0, passed).flatMap((step) => step.items));
}

/**
 * 지금 걸음이 저절로 넘어가는 시각(망 여유 제외) — 음성 끝(알림 또는 재생 · 보인 때 + 길이) + 10초.
 * 음성 끝은 «보인 때 + 재생 늦춤 10초 + 길이»를 넘지 않는다(재생을 미뤄 문제를 오래 읽지 못하게 — 검토 S5).
 */
export function examDeadline(state: ExamState): number | null {
  if (state.finishedAt) return null;
  const step = state.steps[state.current]!;
  const shown = ms(step.shownAt!);
  const ended = step.audioEndedAt
    ? ms(step.audioEndedAt)
    : ms(step.playedAt ?? step.shownAt!) + step.durationMs;
  const latest = shown + EXAM_PLAY_SLACK_MS + step.durationMs;
  return Math.min(ended, latest) + EXAM_ANSWER_WINDOW_MS;
}

/**
 * 안 고른 «다음»을 받기 시작하는 때(검토 2차 F7) — 마감(음성 끝 알림 + 10초)과 서버 시각의 «재생 + 길이 + 10초» 가운데
 * 이른 때에서 재생기 반올림 여유(1초)를 뺀다. 음성 끝 알림이 망에서 늦어도 화면의 «10초 뒤 다음»이 거절되지 않게.
 */
export function examNextOpensAt(state: ExamState): number | null {
  const deadline = examDeadline(state);
  if (deadline === null) return null;
  const step = state.steps[state.current]!;
  const byClock =
    ms(step.playedAt ?? step.shownAt!) +
    step.durationMs +
    EXAM_ANSWER_WINDOW_MS;
  return Math.min(deadline, byClock) - EXAM_AUDIO_TOLERANCE_MS;
}

/** `by` — 서버의 시각(settle)이 넘겼나, 학생의 «다음»인가. 마지막 걸음을 시각으로 넘기면 실전이 «시간 끝» */
function moveOn(state: ExamState, at: number, by: "time" | "next"): ExamState {
  // 안 고른 물음은 어느 쪽이든 «시간 끝» — 다 고르지 않은 «다음»은 마감 뒤에만 받는다
  const mine = new Set(state.steps[state.current]!.items);
  const entries = state.entries.map((e, i) =>
    mine.has(i) ? { ...e, timedOut: e.choice === null } : e,
  );
  const current = state.current + 1;
  if (current >= state.steps.length)
    return {
      ...state,
      entries,
      current,
      finishedAt: iso(at),
      timeUp: by === "time",
    };
  const steps = state.steps.map((step, i) =>
    i === current ? { ...step, shownAt: iso(at) } : step,
  );
  return { ...state, steps, entries, current };
}

/** 마감이 지난 걸음을 차례로 닫는다 — 다음 걸음은 앞 걸음의 마감 시각에 나온 것으로 본다 */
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
  // 서버가 시각으로 이미 닫은 걸음의 «다음» — 위 끝 없이 받는다. 상태는 그대로(한 번 더 넘기지 않는다 · 검토 2차 F7)
  if (
    event.type === "next" &&
    Number.isInteger(event.index) &&
    event.index >= 0 &&
    event.index < settled.current &&
    event.index < settled.steps.length
  )
    return { ok: true, state: settled };
  if (settled.finishedAt) return reject("FINISHED");
  if (event.index !== settled.current) return reject("MOVED_ON");
  const step = settled.steps[settled.current]!;
  const stepPatch = (patch: Partial<ExamStep>): ExamState => ({
    ...settled,
    steps: settled.steps.map((s, i) =>
      i === settled.current ? { ...s, ...patch } : s,
    ),
  });
  switch (event.type) {
    case "played":
      if (step.playedAt) return reject("ALREADY_PLAYED");
      return { ok: true, state: stepPatch({ playedAt: now }) };
    case "audioEnded": {
      if (!step.playedAt) return reject("NOT_PLAYED");
      if (step.audioEndedAt) return { ok: true, state: settled };
      const earliest =
        ms(step.playedAt) + step.durationMs - EXAM_AUDIO_TOLERANCE_MS;
      if (ms(now) < earliest) return reject("TOO_EARLY");
      return { ok: true, state: stepPatch({ audioEndedAt: now }) };
    }
    case "answer": {
      // 이 걸음의 물음이어야 — 다른 걸음(지난 · 앞) 문항의 답은 받지 않는다
      const position = step.items.find(
        (i) => settled.items[i]!.itemId === event.itemId,
      );
      if (position === undefined) return reject("INVALID");
      if (
        !Number.isInteger(event.choice) ||
        event.choice < 1 ||
        event.choice > settled.items[position]!.choiceCount
      )
        return reject("INVALID");
      return {
        ok: true,
        state: {
          ...settled,
          entries: settled.entries.map((e, i) =>
            i === position
              ? { ...e, choice: event.choice, answeredAt: now }
              : e,
          ),
        },
      };
    }
    case "next": {
      // 다 고르지 않은 채로는 마감(음성 끝 + 10초)이 와야 — 화면의 잠긴 단추를 서버도 지킨다
      const opensAt = examNextOpensAt(settled)!;
      if (
        step.items.some((i) => settled.entries[i]!.choice === null) &&
        ms(now) < opensAt
      )
        return {
          ...reject("NOT_YET"),
          waitMs: opensAt - ms(now),
        } as ExamResult;
      return { ok: true, state: moveOn(settled, ms(now), "next") };
    }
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
