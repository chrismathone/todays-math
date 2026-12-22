/**
 * 듣기평가 연습 — 교사 검사표 · 학생 리포트(A4) · 학생 회차 리포트(D-166). 순수 함수다(기록은 부르는 쪽이 읽어 넘긴다).
 *
 * 서일 IMS «숙제 검사 · Report»(분석 보고서 §4.2)를 기능으로 따랐고, 셈은 교사 Wire A(원장님 2026-12-11)의 것이다.
 *  - 달력: 숙제 날마다 ○(done) · △(partial) · X(missed) · 오늘 아직(open) · 앞날은 비움. 늦게 한 날은 따로 표시(late).
 *  - 수행률 = ○ 날 ÷ 숙제 날. 합격률 = 받아쓰기 **첫 번에** 합격한 날 ÷ 숙제 날(받아쓰기 없는 숙제는 없음 — 대신
 *    «한 번에 맞힘»). 한 번에 맞힘 = 처음 고른 답이 맞은 문항 ÷ 푼 문항. 받아쓰기 평균은 처음 점수로.
 *  - 🔴 «처음 고른 답»은 그 학생 · 그 문항을 **처음 푼 판**의 것이다(원장님 2026-12-11 — 검토 F1 · F6). 혼자 연습 · 실전 ·
 *    숙제 어느 판이든 가장 먼저 시작한 판(답을 고른 것)의 첫 답 하나(`firstAnswers`). 그 뒤의 판은 이 셈을 바꾸지 않는다 —
 *    숙제 날의 문항이라도 첫 답이 숙제 전의 혼자 연습 · 실전에서 났을 수 있다(그날 기록에 `earlier` 표지).
 *    실전은 고른 답이 그 문항의 답(안 고름 = 틀림) · 실전에서 이어받은 판은 새 첫 답을 만들지 않는다.
 *  - 🔴 «숙제 날»은 **오늘 전**의 숙제 날이다(오늘은 칸에만 찍고 셈에서 뺀다). 늦게 다 한 날도 ○ 로 세고 «늦음» 수를 따로 낸다.
 *  - 🔴 셈은 `homeworkDays` → `summarizeDays` 한 길이다. 검사표의 학생 줄과 학생 리포트(A4)의 숙제 칸이 같은 원천이다.
 * 🔴 그날 계획에 없는 문항의 기록은 세지 않는다(계획이 바뀐 뒤의 옛 기록이 섞이지 않게). 취소한 날부터는 숙제 날이 아니다.
 */
import type { PracticeHomeworkExamDay } from "@/contracts/listeningPracticeHttp.contract";
import type { ExamGrade, ExamState } from "./exam";
import type { ItemRecord } from "./flow";
import {
  homeworkDates,
  monthRange,
  planForDate,
  type HomeworkPlanSettings,
  type PlannedItem,
} from "./homework";

export type DayMark = "done" | "partial" | "missed" | "open";

/** 첫 답이 난 판 — 혼자 연습 · 실전 · 숙제 */
export type FirstAnswerKind = "self" | "exam" | "homework";
/** 학생 한 명이 문항 하나에 답을 고른(또는 고를) 판 하나 */
export interface AnswerAttempt {
  itemId: string;
  kind: FirstAnswerKind;
  /** 판 id(연습 판 · 실전) */
  sourceId: string;
  /**
   * 첫 답을 고른 시각(검토 2차 B5) — 연습 판은 처음 고른 때, 실전은 그 걸음이 넘어간 때(답이 정해진 때). 판을 연 때가
   * 아니다 — 먼저 열어만 둔 판에서 나중에 고른 답이 첫 답이 되지 않게
   */
  answeredAt: string;
  /** 첫 답을 고른 학원 날짜 */
  date: string;
  /** 처음 고른 답이 맞았나 — 아직 안 골랐으면 null */
  correct: boolean | null;
}
export interface FirstAnswer {
  correct: boolean;
  kind: FirstAnswerKind;
  date: string;
  sourceId: string;
}
/** 학생 · 문항의 첫 답 — 부르는 쪽이 학생의 모든 판(`firstAnswers`)으로 짓는다 */
export type FirstTryOf = (
  studentId: string,
  itemId: string,
) => FirstAnswer | null;
/** 그날 기록에 싣는 첫 답 표지 — `earlier` = 첫 답이 이 숙제 판이 아닌 앞선 판에서 났다 */
export interface FirstTryMark {
  correct: boolean;
  kind: FirstAnswerKind;
  date: string;
  earlier: boolean;
}

/**
 * 문항마다 첫 답 — 가장 먼저 고른 답(원장님 2026-12-11 «처음 푼 때로» · 검토 2차 B5 «처음 = 답을 고른 때»).
 * 같은 시각이면 판 id 차례(결정적으로).
 */
export function firstAnswers(
  attempts: readonly AnswerAttempt[],
): Map<string, FirstAnswer> {
  const out = new Map<string, FirstAnswer>();
  const sorted = attempts
    .filter((a) => a.correct !== null)
    .sort(
      (a, b) =>
        Date.parse(a.answeredAt) - Date.parse(b.answeredAt) ||
        a.sourceId.localeCompare(b.sourceId),
    );
  for (const a of sorted)
    if (!out.has(a.itemId))
      out.set(a.itemId, {
        correct: a.correct!,
        kind: a.kind,
        date: a.date,
        sourceId: a.sourceId,
      });
  return out;
}

/**
 * 실전 한 판의 문항마다 — 넘어간 걸음의 문항만 답이 정해졌다(안 고른 것은 틀림). 지금 걸음 · 남은 걸음은 아직(null).
 * 답을 고른 때는 그 걸음이 넘어간 때(다음 걸음이 보인 때 · 끝난 때)다 — 그때까지는 답을 바꿀 수 있다.
 * `dateOf` — 그 시각의 학원 날짜(부르는 쪽이 준다). `kind` — «실전처럼» 낸 과제의 판이면 `homework`.
 */
export function examAttempts(
  examId: string,
  state: ExamState,
  dateOf: (iso: string) => string,
  kind: "exam" | "homework" = "exam",
): AnswerAttempt[] {
  const closedAt = new Map<number, string>();
  state.steps.forEach((step, s) => {
    const closed =
      s < state.current
        ? (state.steps[s + 1]?.shownAt ?? state.finishedAt)
        : null;
    if (closed) for (const i of step.items) closedAt.set(i, closed);
  });
  return state.items.map((item, i) => {
    const at = closedAt.get(i) ?? null;
    return {
      itemId: item.itemId,
      kind,
      sourceId: examId,
      answeredAt: at ?? state.startedAt,
      date: dateOf(at ?? state.startedAt),
      correct: at ? state.entries[i]!.choice === item.answer : null,
    };
  });
}

/**
 * 판이 오른 뒤의 첫 답 판정(검토 2차 S9 — 리드 결정 · 원장님 위임 · 3차 B6). 그 문항의 **정답만** 고쳐졌으면 고른 답을
 * 지금 판의 정답으로 다시 본다 — 맞게 고른 학생이 틀림으로 남지 않게. «정답만»은 학생이 본 것 · 들은 것이 다 같다는 뜻이다:
 *  - 본 것 — 발문 · 발문 그림 · 보기(글 · 그림 · 차례)
 *  - 들은 것 — 음원(자산 id · 구간)과 대본(문장마다 화자 · 영어 글). 음원 자산 id 는 음원 파일의 sha256 에서 정해진다
 *    (세트 싣기 `setImport.ts`) — 다시 만든 음원은 새 id 라 자산 id 가 곧 음원의 지문이다.
 * 하나라도 바뀌었으면 고른 때의 판정 그대로다(검토 3차 B6 — 변형은 다시 만들어도 `itemId` 가 같아(UUID v5 · 이름에서 만든 값)
 * 대화를 새로 쓴 판도 같은 문항으로 닿는다). 문장의 구간 · 해석은 보지 않는다(같은 음원 안의 맞춤 · 우리 말 고침은 학생이
 * 고른 답의 근거를 바꾸지 않는다). 어느 판인지 모르거나(옛 판이 없다) 고른 답이 없으면 그대로.
 * 그림(발문 그림 · 그림 보기)은 열쇠 · 크기 · 설명에 **그림 바이트의 sha256** 까지 같아야 같다(세트 저장소 3차 3F1 — 열쇠는 이름이라
 * 같은 열쇠의 다른 그림이 있다). 두 판 가운데 어느 한쪽이라도 그림에 sha256 이 없으면 «바뀜»이다(다시 판정하지 않는다).
 */
export function rejudgeFirstAnswer(
  stored: boolean,
  choice: number | null,
  answeredOn: QuestionFace | undefined,
  current: QuestionFace | undefined,
): boolean {
  if (choice === null || !answeredOn || !current) return stored;
  if (answeredOn.answer === current.answer) return stored;
  // 그림 바이트를 모르는 판은 «같다»고 말할 수 없다
  if (!imagesPinned(answeredOn) || !imagesPinned(current)) return stored;
  if (faceOf(answeredOn) !== faceOf(current)) return stored;
  return choice === current.answer;
}
/** 그림 자리 하나의 겉 — 칸 차례와 무관하게 열쇠 · 크기 · 설명 · 바이트 지문 */
interface ImageFace {
  key?: unknown;
  width?: unknown;
  height?: unknown;
  alt?: unknown;
  sha256?: unknown;
}
const imageFace = (img: ImageFace) => [
  img.key ?? null,
  img.width ?? null,
  img.height ?? null,
  img.alt ?? null,
  img.sha256 ?? null,
];
const isImageChoice = (c: unknown): c is { kind: "image"; image: ImageFace } =>
  typeof c === "object" &&
  c !== null &&
  (c as { kind?: unknown }).kind === "image" &&
  typeof (c as { image?: unknown }).image === "object" &&
  (c as { image?: unknown }).image !== null;
/** 문항에 든 그림 — 발문 그림 · 그림 보기 */
const imagesOf = (q: QuestionFace): ImageFace[] => [
  ...(q.stemImage ? [q.stemImage as ImageFace] : []),
  ...(Array.isArray(q.choices) ? q.choices : [])
    .filter(isImageChoice)
    .map((c) => c.image),
];
const SHA256 = /^[0-9a-f]{64}$/;
/** 그림마다 바이트 지문이 있다(그림이 없는 문항은 참) */
const imagesPinned = (q: QuestionFace) =>
  imagesOf(q).every(
    (img) => typeof img.sha256 === "string" && SHA256.test(img.sha256),
  );
/** 정답을 뺀 문항의 겉 — 학생이 본 것 · 들은 것 */
const faceOf = (q: QuestionFace) =>
  JSON.stringify([
    q.stemKo,
    q.stemImage ? imageFace(q.stemImage as ImageFace) : null,
    Array.isArray(q.choices)
      ? q.choices.map((c) =>
          isImageChoice(c) ? ["image", imageFace(c.image)] : c,
        )
      : q.choices,
    [q.audio.assetId, q.audio.startMs, q.audio.endMs],
    q.sentences.map((x) => [x.speaker, x.en]),
  ]);
/** 판정에 쓰는 문항의 겉 — 발문 · 발문 그림 · 보기 · 음원 · 대본 · 정답 */
export interface QuestionFace {
  stemKo: string;
  stemImage?: unknown;
  choices: unknown;
  audio: { assetId: string; startMs: number; endMs: number };
  sentences: readonly { speaker: string; en: string }[];
  answer: number;
}

export function dayMark(
  planned: number,
  done: number,
  date: string,
  today: string,
): DayMark | null {
  if (date > today || planned === 0) return null;
  if (done >= planned) return "done";
  if (done > 0) return "partial";
  return date === today ? "open" : "missed";
}

/** 숙제 한 날 · 한 문항의 기록. `late` = 기한(그날) 뒤에 끝냈다 */
export interface HomeworkItemRecord {
  studentId: string;
  date: string;
  itemId: string;
  record: ItemRecord;
  late: boolean;
  /** 판 id — 첫 답이 이 판에서 났는지(`earlier`)를 가른다 */
  runId?: string;
  /** 판이 연 세트의 판 — 다시 들은 문장의 글을 그 판에서 읽는다(없으면 1) */
  setVersion?: number;
  /** 판을 끝낸 학원 날짜 — 늦게 한 날의 «낸 날»(`lateOn`). 없으면 모른다 */
  finishedOn?: string | null;
}

export type CheckPlanSettings = Pick<
  HomeworkPlanSettings,
  | "start"
  | "weekdays"
  | "startDate"
  | "endDate"
  | "itemsPerDay"
  | "dictationScope"
  | "passMark"
>;

/** 학생 한 명 · 숙제 한 날의 사실 — 검사표와 리포트가 모두 이것에서 센다 */
export interface DayFact {
  date: string;
  mark: DayMark | null;
  /** 늦게 끝낸 문항이 있다 */
  late: boolean;
  planned: number;
  /** 그날 계획의 문항(계획 차례) — 끝냈나 · 그 문항의 첫 답 */
  items: { itemId: string; done: boolean; firstTry: FirstTryMark | null }[];
  /** 계획에 든 끝낸 문항 — `firstTry` 는 그 문항의 첫 답(이 판의 것이 아닐 수 있다) · `setVersion` 은 그 판이 연 세트의 판 */
  done: {
    itemId: string;
    record: ItemRecord;
    firstTry: FirstTryMark | null;
    setVersion: number;
  }[];
  /** 늦게 끝낸 문항 가운데 가장 늦게 끝낸 학원 날짜(교사 화면 검토 F1) — 늦은 것이 없거나 모르면 null */
  lateOn: string | null;
  /** 이 숙제에 받아쓰기가 있다 */
  dictation: boolean;
  passMark: number;
  /**
   * 날 점수 — 그날 받아쓰기를 한 문항(끝낸 문항)의 처음 점수 평균(반올림). 받아쓰기를 한 문항이 없으면 null — «받아쓰기가 없는
   * 날»(처음에 다 맞힌 날 · 안 한 날 — 원장님 규칙)이라 합격률 · 평균의 분모에서 빠진다. A4 점 그래프의 점 하나와 같은 값.
   */
  dictationScore: number | null;
  /**
   * 받아쓰기 한 날의 합격(리드 결정 — 날 단위): 날 점수 ≥ 합격선이면 첫 번에(`first`), 아니고 그 문항들의 마지막 점수 평균 ≥ 합격선이면
   * 다시 해서(`retry`), 아니면 null. 받아쓰기가 없는 날도 null(분모에 없다)
   */
  pass: "first" | "retry" | null;
  /** 오늘 전의 숙제 날 — 셈에 든다 */
  counted: boolean;
}

interface DaysInput {
  settings: CheckPlanSettings;
  sequence: readonly PlannedItem[];
  records: readonly HomeworkItemRecord[];
  from: string;
  to: string;
  today: string;
  /** 취소한 날(학원 날짜) — 이날부터는 숙제 날이 아니다 */
  cancelledDate?: string | null;
  /** 문항의 첫 답 — 없으면 숙제 판의 처음 고른 답(그 판이 첫 판인 것으로 본다) */
  firstTry?: FirstTryOf;
}

function planned(input: Omit<DaysInput, "records" | "today">) {
  const dates = homeworkDates(
    input.settings,
    input.sequence,
    input.from,
    input.to,
  ).filter((d) => !input.cancelledDate || d < input.cancelledDate);
  // Set 은 넣은 차례를 지킨다 — 그날 기록의 문항 차례가 계획 차례
  const plans = new Map(
    dates.map((date) => [
      date,
      new Set(
        planForDate(input.settings, input.sequence, date).map((p) => p.itemId),
      ),
    ]),
  );
  return { dates, plans };
}

function firstTryMark(
  studentId: string,
  itemId: string,
  own: HomeworkItemRecord | undefined,
  firstTry: FirstTryOf | undefined,
): FirstTryMark | null {
  if (firstTry) {
    const first = firstTry(studentId, itemId);
    return first
      ? {
          correct: first.correct,
          kind: first.kind,
          date: first.date,
          earlier: own?.runId === undefined || first.sourceId !== own.runId,
        }
      : null;
  }
  if (!own || own.record.firstTryCorrect === null) return null;
  return {
    correct: own.record.firstTryCorrect,
    kind: "homework",
    date: own.date,
    earlier: false,
  };
}

/** 학생 · 날 · 문항마다 하나 — 끝난 기록이 있으면 먼저 끝난 것 */
function pick(
  records: readonly HomeworkItemRecord[],
  plans: Map<string, Set<string>>,
) {
  const out = new Map<string, Map<string, HomeworkItemRecord>>();
  for (const r of records) {
    if (!plans.get(r.date)?.has(r.itemId)) continue;
    const key = `${r.studentId}|${r.date}`;
    const day = out.get(key) ?? new Map<string, HomeworkItemRecord>();
    const prior = day.get(r.itemId);
    if (!prior || (!prior.record.done && r.record.done)) day.set(r.itemId, r);
    out.set(key, day);
  }
  return out;
}

function dayFact(
  date: string,
  plan: Set<string>,
  day: Map<string, HomeworkItemRecord> | undefined,
  settings: CheckPlanSettings,
  today: string,
  studentId: string,
  firstTry: FirstTryOf | undefined,
): DayFact {
  const mark = (itemId: string) =>
    firstTryMark(studentId, itemId, day?.get(itemId), firstTry);
  const done = [...(day?.values() ?? [])].filter((r) => r.record.done);
  const dayMarked = dayMark(plan.size, done.length, date, today);
  const dictation = settings.dictationScope !== "none";
  // 원장님 규칙(교사 화면 검토 B3 · F2): 받아쓰기 한 날만 센다 · 날 점수 = 받아쓴 문항의 처음 점수 평균 · 합격 = 날 점수 ≥ 합격선
  // 받아쓰기 없음 숙제는 받아쓰기 한 날이 없다
  const dictated = dictation
    ? done.filter((r) => r.record.dictationAttempts > 0)
    : [];
  const scoreOf = (pickScore: (r: ItemRecord) => number | null) =>
    average(
      dictated
        .map((r) => pickScore(r.record))
        .filter((v): v is number => v !== null),
    );
  const dictationScore = scoreOf((r) => r.dictationFirstScore);
  const pass = dictationDayPass(
    dictated.map((r) => ({
      first: r.record.dictationFirstScore,
      last: r.record.dictationScore,
    })),
    settings.passMark,
  );
  const late = done.filter((r) => r.late);
  return {
    date,
    mark: dayMarked,
    late: late.length > 0,
    lateOn:
      late
        .map((r) => r.finishedOn ?? null)
        .filter((d): d is string => d !== null)
        .sort()
        .at(-1) ?? null,
    planned: plan.size,
    items: [...plan].map((itemId) => ({
      itemId,
      done: day?.get(itemId)?.record.done === true,
      firstTry: mark(itemId),
    })),
    done: done.map((r) => ({
      itemId: r.itemId,
      record: r.record,
      firstTry: mark(r.itemId),
      setVersion: r.setVersion ?? 1,
    })),
    dictation,
    passMark: settings.passMark,
    dictationScore,
    pass,
    counted: dayMarked !== null && date < today,
  };
}

/** 학생 한 명 · 숙제 한 벌의 기간 안 숙제 날 */
export function homeworkDays(
  input: DaysInput & { studentId: string },
): DayFact[] {
  const { dates, plans } = planned(input);
  const records = pick(
    input.records.filter((r) => r.studentId === input.studentId),
    plans,
  );
  return dates.map((date) =>
    dayFact(
      date,
      plans.get(date)!,
      records.get(`${input.studentId}|${date}`),
      input.settings,
      input.today,
      input.studentId,
      input.firstTry,
    ),
  );
}

const percent = (part: number, whole: number) =>
  whole ? Math.round((100 * part) / whole) : null;
const average = (values: number[]) =>
  values.length
    ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
    : null;

/**
 * 받아쓰기 날 합격의 기준 — **바꾸려면 이 값 하나만**(5차 검토 S16 · 원장님 확인 2026-12-11 «그날 평균»). 원장님 글(«첫 번에 합격선 이상인 날
 * ÷ 받아쓰기 한 날»)은 두 읽기를 다 받는다.
 *  - `dayAverage`(쓰는 값 · 원장님 확인 2026-12-11): 날 점수(그날 받아쓴 문항의 처음 점수 평균 · 반올림) ≥ 합격선. 다시 해서 합격 = 마지막 점수
 *    평균 ≥ 합격선. 미달 문항이 있어도 평균이 넘으면 합격이다.
 *  - `everyItem`: 그날 받아쓴 문항이 다 처음 점수 ≥ 합격선. 다시 해서 합격 = 다 마지막 점수 ≥ 합격선.
 * 날 점수(A4 점 그래프의 점 · 평균)는 어느 쪽이든 처음 점수 평균이다. 검사표 · A4 · 그날 기록(`firstPassed`)이 다 이 함수를 거친다.
 */
export type DictationDayPassRule = "dayAverage" | "everyItem";
export const DICTATION_DAY_PASS_RULE: DictationDayPassRule = "dayAverage";

/** 받아쓰기 한 날의 합격 — 받아쓴 문항마다 처음 · 마지막 점수. 받아쓴 문항이 없으면 null */
export function dictationDayPass(
  scores: readonly { first: number | null; last: number | null }[],
  passMark: number,
  rule: DictationDayPassRule = DICTATION_DAY_PASS_RULE,
): "first" | "retry" | null {
  const firsts = scores
    .map((x) => x.first)
    .filter((v): v is number => v !== null);
  if (!firsts.length) return null;
  const lasts = scores
    .map((x) => x.last)
    .filter((v): v is number => v !== null);
  if (rule === "everyItem") {
    if (scores.every((x) => x.first !== null && x.first >= passMark))
      return "first";
    return scores.every((x) => x.last !== null && x.last >= passMark)
      ? "retry"
      : null;
  }
  if (average(firsts)! >= passMark) return "first";
  const last = average(lasts);
  return last !== null && last >= passMark ? "retry" : null;
}

export interface HomeworkSummary {
  /** 숙제 날(오늘 전) */
  dueDays: number;
  doneDays: number;
  partialDays: number;
  missedDays: number;
  /** 늦게 한 문항이 있는 날 */
  lateDays: number;
  performanceRate: number | null;
  itemsPlanned: number;
  itemsDone: number;
  firstTryCorrect: number;
  firstTryRate: number | null;
  /** 받아쓰기를 한 문항 */
  dictated: number;
  /** 받아쓰기 한 날(날 점수가 있는 날) — 합격률 · 평균의 분모. 처음에 다 맞힌 날 · 안 한 날은 빠진다(원장님 규칙) */
  dictationDays: number;
  /** 날 점수 ≥ 합격선인 날 */
  passFirstDays: number;
  /** 날 점수는 미달 · 마지막 점수 평균 ≥ 합격선인 날 */
  passRetryDays: number;
  /** 첫 번에 합격한 날 ÷ 받아쓰기 한 날 */
  passRate: number | null;
  /** 받아쓰기 한 날의 날 점수 평균(날 단위 — A4 점 그래프의 점들의 평균) */
  averageScore: number | null;
}

export function summarizeDays(days: readonly DayFact[]): HomeworkSummary {
  const counted = days.filter((d) => d.counted);
  const done = counted.flatMap((d) => d.done);
  const items = done.map((x) => x.record);
  const dictated = items.filter((r) => r.dictationAttempts > 0);
  const dueDays = counted.length;
  const doneDays = counted.filter((d) => d.mark === "done").length;
  // 받아쓰기 한 날만(원장님 규칙 · 교사 화면 검토 B3 · F2)
  const scored = counted.filter((d) => d.dictationScore !== null);
  const dictationDays = scored.length;
  const passFirstDays = scored.filter((d) => d.pass === "first").length;
  // 그 문항의 첫 답으로 센다(숙제 판의 처음 고른 답이 아니다 — 원장님 2026-12-11)
  const firstTryCorrect = done.filter((x) => x.firstTry?.correct).length;
  return {
    dueDays,
    doneDays,
    partialDays: counted.filter((d) => d.mark === "partial").length,
    missedDays: counted.filter((d) => d.mark === "missed").length,
    lateDays: counted.filter((d) => d.late).length,
    performanceRate: percent(doneDays, dueDays),
    itemsPlanned: counted.reduce((n, d) => n + d.planned, 0),
    itemsDone: items.length,
    firstTryCorrect,
    firstTryRate: percent(firstTryCorrect, items.length),
    dictated: dictated.length,
    dictationDays,
    passFirstDays,
    passRetryDays: scored.filter((d) => d.pass === "retry").length,
    passRate: dictationDays ? percent(passFirstDays, dictationDays) : null,
    averageScore: average(scored.map((d) => d.dictationScore!)),
  };
}

export type CheckSheetRow = {
  studentId: string;
  marks: Record<string, DayMark | null>;
  late: Record<string, boolean>;
} & HomeworkSummary;

export interface CheckSheet {
  month: string;
  from: string;
  to: string;
  dates: string[];
  rows: CheckSheetRow[];
  /** 오늘 전 마지막 숙제 날에 하나도 안 한 학생 */
  lastDue: { date: string; missedStudentIds: string[] } | null;
  totals: {
    students: number;
    performanceRate: number | null;
    passRate: number | null;
    firstTryRate: number | null;
    averageScore: number | null;
  };
}

export function checkSheet(input: {
  settings: CheckPlanSettings;
  sequence: readonly PlannedItem[];
  studentIds: readonly string[];
  records: readonly HomeworkItemRecord[];
  month: string;
  today: string;
  cancelledDate?: string | null;
  firstTry?: FirstTryOf;
}): CheckSheet {
  const { from, to } = monthRange(input.month);
  const { dates } = planned({ ...input, from, to });
  const rows = input.studentIds.map((studentId): CheckSheetRow => {
    const days = homeworkDays({ ...input, from, to, studentId });
    return {
      studentId,
      marks: Object.fromEntries(days.map((d) => [d.date, d.mark])),
      late: Object.fromEntries(days.map((d) => [d.date, d.late])),
      ...summarizeDays(days),
    };
  });
  const lastDate = dates.filter((d) => d < input.today).at(-1) ?? null;
  const mean = (values: (number | null)[]) =>
    average(values.filter((v): v is number => v !== null));
  return {
    month: input.month,
    from,
    to,
    dates,
    rows,
    lastDue: lastDate
      ? {
          date: lastDate,
          missedStudentIds: rows
            .filter((r) => r.marks[lastDate] === "missed")
            .map((r) => r.studentId),
        }
      : null,
    totals: {
      students: rows.length,
      performanceRate: mean(rows.map((r) => r.performanceRate)),
      passRate: mean(rows.map((r) => r.passRate)),
      firstTryRate: mean(rows.map((r) => r.firstTryRate)),
      averageScore: mean(rows.map((r) => r.averageScore)),
    },
  };
}

/** 리포트에 올릴 «가장 많이 다시 들은 문장» 수 */
export const REPORT_REPLAYED_SENTENCES = 5;

/**
 * 학생 리포트(A4 — 교사 Wire D 의 한 장)의 자료. 화면과 인쇄가 이 한 벌을 쓴다(인쇄 지면은 Hi-fi 뒤).
 * 숙제 칸 넷은 `summarizeDays` 그대로 — 검사표의 그 학생 줄과 같은 셈이다. 날마다 · 회차별 · 유형별 · 다시 들은 문장도
 * 같은 «오늘 전 숙제 날의 끝낸 문항»에서 센다.
 */
export function studentReport(input: {
  studentId: string;
  from: string;
  to: string;
  today: string;
  /** `whole` = 문장마다 시각이 없어 음원을 통째로 다시 듣는 문항 — «다시 들은 문장»이 없다 */
  items: ReadonlyMap<
    string,
    { setId: string; number: number; type: string; whole?: boolean }
  >;
  homeworks: readonly {
    homeworkId: string;
    settings: CheckPlanSettings;
    sequence: readonly PlannedItem[];
    cancelledDate: string | null;
    records: readonly HomeworkItemRecord[];
  }[];
  firstTry?: FirstTryOf;
}) {
  const days = input.homeworks
    .flatMap((hw) =>
      homeworkDays({
        settings: hw.settings,
        sequence: hw.sequence,
        records: hw.records,
        cancelledDate: hw.cancelledDate,
        studentId: input.studentId,
        from: input.from,
        to: input.to,
        today: input.today,
        firstTry: input.firstTry,
      }).map((d) => ({ ...d, homeworkId: hw.homeworkId })),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.homeworkId.localeCompare(b.homeworkId),
    );
  const counted = days.filter((d) => d.counted);
  const done = counted.flatMap((d) =>
    d.done.map((x) => ({ ...x, date: d.date })),
  );
  const firstScores = (records: ItemRecord[]) =>
    average(
      records
        .map((r) => r.dictationFirstScore)
        .filter((v): v is number => v !== null),
    );

  const rounds = new Map<
    string,
    { setId: string; records: ItemRecord[]; firstTryCorrect: number }
  >();
  const byType: Record<string, { done: number; firstTryCorrect: number }> = {};
  for (const x of done) {
    const item = input.items.get(x.itemId);
    const setId = item?.setId ?? "unknown";
    const round = rounds.get(setId) ?? {
      setId,
      records: [],
      firstTryCorrect: 0,
    };
    round.records.push(x.record);
    if (x.firstTry?.correct) round.firstTryCorrect++;
    rounds.set(setId, round);
    const t = (byType[item?.type ?? "unknown"] ??= {
      done: 0,
      firstTryCorrect: 0,
    });
    t.done++;
    if (x.firstTry?.correct) t.firstTryCorrect++;
  }
  const replayed = done
    .filter((x) => !input.items.get(x.itemId)?.whole)
    .flatMap((x) =>
      x.record.heardCounts.map((plays, sentence) => ({
        itemId: x.itemId,
        date: x.date,
        sentence,
        plays,
        setVersion: x.setVersion,
      })),
    )
    .filter((r) => r.plays > 0)
    .sort(
      (a, b) =>
        b.plays - a.plays ||
        a.date.localeCompare(b.date) ||
        a.itemId.localeCompare(b.itemId) ||
        a.sentence - b.sentence,
    )
    .slice(0, REPORT_REPLAYED_SENTENCES);

  return {
    homework: summarizeDays(days),
    // 오늘(학원 날짜)까지의 숙제 날(교사 화면 검토 B2) — 오늘은 `counted: false`(수치 · 회차별 · 유형별에는 내일부터 든다)
    days: days
      .filter((d) => d.mark !== null)
      .map((d) => ({
        date: d.date,
        homeworkId: d.homeworkId,
        counted: d.counted,
        mark: d.mark,
        late: d.late,
        lateOn: d.lateOn,
        planned: d.planned,
        done: d.done.length,
        firstTryCorrect: d.done.filter((x) => x.firstTry?.correct).length,
        /** 날 점수(점 그래프의 점) — 받아쓰기를 한 문항이 없으면 null */
        dictationScore: d.dictationScore,
        passMark: d.passMark,
        pass: d.pass,
        /** 그날의 문항 — 첫 답이 앞선 판(혼자 연습 · 실전 · 다른 숙제 날)에서 났으면 `firstTry.earlier` */
        items: d.items.map((x) => ({
          itemId: x.itemId,
          number: input.items.get(x.itemId)?.number ?? null,
          done: x.done,
          firstTry: x.firstTry,
        })),
      })),
    rounds: [...rounds.values()].map((r) => ({
      setId: r.setId,
      done: r.records.length,
      firstTryCorrect: r.firstTryCorrect,
      sentencePlays: r.records.reduce((n, x) => n + x.sentencePlays, 0),
      averageScore: firstScores(r.records),
    })),
    byType,
    replayed,
  };
}

export interface RoundRun {
  itemId: string;
  record: ItemRecord;
  /** 시작 시각 — 같은 문항의 여러 판 중 처음 · 마지막을 고르는 데 쓴다 */
  startedAt: string;
}

export interface RoundReport {
  items: {
    itemId: string;
    number: number;
    type: string;
    runs: number;
    /** 그 문항을 처음 푼 판(혼자 연습 · 실전 · 숙제)에서 처음 고른 답이 맞았나 — «한 번에 맞힘»(원장님 2026-12-11) */
    firstTry: boolean | null;
    record: ItemRecord | null;
  }[];
  done: number;
  firstTryCorrect: number;
  averageScore: number | null;
  byType: Record<
    string,
    { total: number; done: number; firstTryCorrect: number }
  >;
}

/**
 * 학생 한 명 · 회차 하나 — 문항마다 마지막으로 끝낸 판(끝낸 판이 없으면 마지막 판)의 기록.
 * «한 번에 맞힘»은 그 문항의 **첫 답**(`firstTry` — 혼자 연습 · 실전 · 숙제 가운데 처음 푼 판)으로 센다 — 되풀이해
 * 나중 판에서 한 번에 맞혀도 «처음 고른 답»은 바뀌지 않는다. `firstTry` 를 안 넘기면 이 연습 판들 가운데 첫 판.
 */
export function roundReport(
  set: { items: readonly { itemId: string; number: number; type: string }[] },
  runs: readonly RoundRun[],
  firstTry?: (itemId: string) => FirstAnswer | null,
): RoundReport {
  const items = [...set.items]
    .sort((a, b) => a.number - b.number)
    .map((item) => {
      const mine = runs
        .filter((r) => r.itemId === item.itemId)
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
      const chosen =
        mine.filter((r) => r.record.done).at(-1) ?? mine.at(-1) ?? null;
      const first = firstTry
        ? (firstTry(item.itemId)?.correct ?? null)
        : (mine.find((r) => r.record.firstTryCorrect !== null)?.record
            .firstTryCorrect ?? null);
      return {
        itemId: item.itemId,
        number: item.number,
        type: item.type,
        runs: mine.length,
        firstTry: first,
        record: chosen?.record ?? null,
      };
    });
  const byType: RoundReport["byType"] = {};
  let scoreSum = 0;
  let scored = 0;
  for (const item of items) {
    const t = (byType[item.type] ??= { total: 0, done: 0, firstTryCorrect: 0 });
    t.total++;
    if (item.record?.done) t.done++;
    if (item.firstTry) t.firstTryCorrect++;
    if (item.record?.dictationScore != null) {
      scoreSum += item.record.dictationScore;
      scored++;
    }
  }
  return {
    items,
    done: items.filter((i) => i.record?.done).length,
    firstTryCorrect: items.filter((i) => i.firstTry).length,
    averageScore: scored ? Math.round(scoreSum / scored) : null,
    byType,
  };
}

// ── 교사 화면 갈래의 빈 자리(7차 — teacher-ui.md §6) ─────────────────────────

/** 그날 기록에 싣는 숙제 판 하나 — 고른 보기(차례대로)를 더한다 */
export type HomeworkDayRun = HomeworkItemRecord & {
  choices: readonly number[];
};

/**
 * 학생 한 명 · 숙제 한 날의 기록(교사 화면 갈래 §6.1 · 응답 꼴은 계약 `PracticeHomeworkDay`). 검사표 · A4 와 같은 날 사실
 * (`homeworkDays` — 날 표지 · 첫 답)에서 짓는다 — 화면이 A4 와 다른 «맞음»을 보지 않게. 숙제 날이 아니면(취소한 날부터 포함) null.
 * `answerOf(setId, itemId, version)` — 그 판의 정답(판이 없으면 `version` 없이 지금 판).
 */
export function homeworkDayRecord(input: {
  studentId: string;
  date: string;
  today: string;
  settings: CheckPlanSettings;
  sequence: readonly PlannedItem[];
  cancelledDate: string | null;
  items: ReadonlyMap<string, { number: number; type: string }>;
  records: readonly HomeworkDayRun[];
  answerOf: (setId: string, itemId: string, version?: number) => number | null;
  firstTry?: FirstTryOf;
}) {
  const runs = input.records.filter(
    (r) => r.studentId === input.studentId && r.date === input.date,
  );
  const [fact] = homeworkDays({
    ...input,
    records: runs,
    from: input.date,
    to: input.date,
  });
  if (!fact) return null;
  const plan = planForDate(input.settings, input.sequence, input.date);
  // 날 사실과 같은 판을 고른다(끝난 판이 있으면 그것)
  const chosen =
    pick(runs, new Map([[input.date, new Set(plan.map((p) => p.itemId))]])).get(
      `${input.studentId}|${input.date}`,
    ) ?? new Map<string, HomeworkItemRecord>();
  const runOf = (itemId: string) =>
    chosen.get(itemId) as HomeworkDayRun | undefined;
  const items = plan.map((p, i) => {
    const run = runOf(p.itemId);
    const mark = fact.items[i]!.firstTry;
    const item = input.items.get(p.itemId);
    return {
      itemId: p.itemId,
      setId: p.setId,
      number: item?.number ?? null,
      type: item?.type ?? null,
      done: run?.record.done === true,
      firstChoice: run?.choices[0] ?? null,
      laterChoices: run ? run.choices.slice(1) : [],
      correct: mark?.correct ?? null,
      answer: input.answerOf(p.setId, p.itemId, run?.setVersion),
      replays: run ? run.record.sentencePlays : null,
      earlier: mark?.earlier ? mark : null,
    };
  });
  const finished = plan
    .map((p) => runOf(p.itemId))
    .filter((r): r is HomeworkDayRun => r?.record.done === true);
  const dictated = finished.filter((r) => r.record.dictationAttempts > 0);
  const scores = (pickScore: (r: ItemRecord) => number | null) =>
    average(
      dictated
        .map((r) => pickScore(r.record))
        .filter((v): v is number => v !== null),
    );
  return {
    date: input.date,
    mark: fact.mark,
    lateOn: fact.lateOn,
    // 머리의 회차는 첫 문항의 것(옛 화면 호환) — 화면은 문항마다의 `setId` 를 쓴다
    setId: plan[0]?.setId ?? null,
    items,
    dictation:
      fact.dictation && dictated.length
        ? {
            wrong: finished.filter((r) => r.record.firstTryCorrect === false)
              .length,
            form: dictated[0]!.record.dictationForm,
            firstScore: fact.dictationScore,
            // 날 합격(날 점수 ≥ 합격선) — 검사표 · A4 의 합격과 같은 값
            firstPassed: fact.pass === "first",
            lastScore: scores((r) => r.dictationScore),
          }
        : null,
  };
}

/**
 * «실전처럼» 낸 과제의 하루 판을 문항마다의 기록으로 편다(원장님 2026-12-22) — 검사표 · 학생 리포트 · 그날 기록이 한 문항씩 푼 과제와
 * 같은 셈(`homeworkDays`)을 지나게. 🔴 끝난 판만이다 — 진행 중인 판은 기록이 없고, 판을 끝까지 쳐야 그날 몫 전부가 «끝냄»이 된다.
 * 끝난 뒤의 «틀린 문항 연습하기» 판은 이 과제의 셈에 넣지 않는다(부르는 쪽이 판 기록을 넘기지 않는다).
 */
export function homeworkExamRecords(
  exam: {
    id: string;
    student_id: string;
    homework_date: string;
    state: ExamState;
  },
  dateOf: (iso: string) => string,
): HomeworkDayRun[] {
  const { state } = exam;
  if (!state.finishedAt) return [];
  const finishedOn = dateOf(state.finishedAt);
  return state.items.map((item, i) => {
    const { choice } = state.entries[i]!;
    const correct = choice === item.answer;
    return {
      studentId: exam.student_id,
      date: exam.homework_date,
      itemId: item.itemId,
      runId: exam.id,
      setVersion: item.setVersion,
      late: finishedOn > exam.homework_date,
      finishedOn,
      choices: choice === null ? [] : [choice],
      record: {
        done: true,
        firstTryCorrect: correct,
        wrongCount: correct ? 0 : 1,
        sentencePlays: 0,
        heardCounts: [],
        translationUsed: false,
        dictationForm: null,
        dictationScore: null,
        dictationPassed: null,
        dictationFirstScore: null,
        dictationFirstPassed: null,
        dictationAttempts: 0,
        elapsedMs: null,
      },
    };
  });
}

/** 하루 판의 점수 칸 — 합격선은 표시만 한다(미달이어도 다시 치지 않는다) */
export function homeworkExamDay(
  exam: { homework_date: string; state: ExamState; grade: ExamGrade | null },
  passMark: number,
): PracticeHomeworkExamDay {
  const { grade } = exam;
  return {
    date: exam.homework_date,
    finished: grade !== null,
    score: grade?.score ?? null,
    correct: grade?.correct ?? null,
    total: exam.state.items.length,
    passed: grade ? grade.score >= passMark : null,
  };
}

/** 학생 한 명 · 과제 한 벌의 하루 판들과 그 점수의 셈 — 검사표의 줄과 학생 리포트가 같이 쓴다 */
export interface HomeworkExamSummary {
  /** 날마다의 판 — 진행 중인 것도 든다(열지 않은 날은 없다) */
  days: PracticeHomeworkExamDay[];
  /** 끝낸 판의 점수 평균 · 합격선 이상인 판 — `counted`(오늘 전 과제 날)만 센다. 받아쓰기 평균과 같은 분모 규칙이다 */
  average: number | null;
  finished: number;
  passed: number;
}
/** 검사표 합계 줄의 평균 점수 — 다른 칸처럼 학생 평균의 평균(끝낸 판이 없는 학생은 뺀다) */
export const homeworkExamClassAverage = (
  rows: readonly { exam?: HomeworkExamSummary }[],
) => average(rows.flatMap(({ exam }) => exam?.average ?? []));

export function homeworkExamSummary(
  days: PracticeHomeworkExamDay[],
  counted: (date: string) => boolean,
): HomeworkExamSummary {
  const done = days.filter((d) => d.finished && counted(d.date));
  return {
    days,
    average: average(done.map((d) => d.score!)),
    finished: done.length,
    passed: done.filter((d) => d.passed).length,
  };
}

/**
 * 숙제가 실제로 쓰는 세트(교사 화면 갈래 §6.4) — 기간 안 숙제 날의 계획에 든 세트를 처음 나온 차례로(취소한 날부터는 안 센다).
 * 화면이 숙제 차례를 다시 셈하지 않게 서버가 준다. 기간이 차례보다 짧으면 앞쪽 세트만 든다.
 */
export function homeworkSetIds(
  settings: Pick<
    HomeworkPlanSettings,
    "start" | "weekdays" | "startDate" | "endDate" | "itemsPerDay"
  >,
  sequence: readonly PlannedItem[],
  cancelledDate: string | null,
): string[] {
  const out = new Set<string>();
  for (const date of homeworkDates(
    settings,
    sequence,
    settings.startDate,
    settings.endDate,
  )) {
    if (cancelledDate && date >= cancelledDate) break;
    for (const p of planForDate(settings, sequence, date)) out.add(p.setId);
  }
  return [...out];
}

/**
 * 이어 할 번호(학생 화면 갈래 2026-12-11 · 계약 `PracticeSetOutline.resumeNumber`). 혼자 연습 판만 센다(`homework` 판 · 끝나지
 * 않은 판은 빼고) — 문항마다 끝낸 판의 수, 가장 적은 수가 이번 회독이다. 그 수인 문항 가운데 가장 앞 번호.
 * **이어 할 것이 없으면 null**(학생 화면 2차 검토 §2-3) — 이번 회독에 끝낸 문항이 0 이다 = 문항마다 끝낸 수가 다 같다
 * (안 한 회차 · 연 판만 있는 회차 · 한 회독을 막 끝낸 회차). 그래서 null 이 아니면 늘 «이어 하기»다.
 */
export function resumeNumber(
  items: readonly { itemId: string; number: number }[],
  runs: readonly { itemId: string; done: boolean; homework: boolean }[],
): number | null {
  if (!items.length) return null;
  const finished = new Map<string, number>();
  for (const r of runs)
    if (r.done && !r.homework)
      finished.set(r.itemId, (finished.get(r.itemId) ?? 0) + 1);
  const ordered = [...items].sort((a, b) => a.number - b.number);
  const counts = ordered.map((i) => finished.get(i.itemId) ?? 0);
  const least = Math.min(...counts);
  if (counts.every((c) => c === least)) return null;
  return ordered[counts.indexOf(least)]!.number;
}
