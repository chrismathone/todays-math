/**
 * 듣기평가 연습 — 교사 화면이 읽고 쓰는 한 곳(D-166 · 교사 Hi-fi H1 + A4 H4).
 *
 * 화면은 이 `TeacherPracticeSource` 하나만 안다. 운영은 `createHttpTeacherSource`(교사 API · 미리 듣기 · 반 목록),
 * 서버 없이 도는 시연(`/dev/listening-practice-teacher`)은 메모리 원천(`practiceTeacherLocalSource.ts`)이다.
 *
 * 🔴 응답 꼴은 **여기서만** 맞춘다. 서버 갈래의 4차(`chrismathone/listen-feature` 547c73a84 · feature.md §0)가 바꾼 꼴로
 *    적었다 — A4 의 기간을 빼면 지난달 · `from` · `to` 는 함께 · `days[].items[].firstTry` · 실전 줄에 학년 없음 · `timeUp`.
 *    이 가지의 서비스는 아직 3차라 타입을 서비스 반환형에서 끌어오지 않고 손으로 적었다 — 합칠 때 이 파일만 견준다.
 * 숫자는 서버가 센 것을 그대로 보인다(검사표 · 옆 창 · A4 가 한 원천). 화면이 다시 세는 것은 «낮음» 문턱(적힌 숫자끼리)과
 * «반 · 한 학생» 줄의 칸별 다 한 학생 수뿐이다.
 */
import type { z } from "zod";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSet,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import type {
  ListeningPracticeHomeworkSettings,
  PracticeRelistenAdvance,
  practiceHomeworkCreateSchema,
} from "@/contracts/listeningPracticeHttp.contract";
import type { ListeningClassOption } from "@/contracts/englishListeningHttp.contract";
import { practicePreviewPaths } from "@/lib/english/listening/practice/mediaPaths";

/** 다시 듣기에서 다음 문장으로 넘어가는 법 — 숙제(시험)를 만들 때 고르는 옵션(계약 5차 · 세트 칸이 아니다) */
export type RelistenAdvance = PracticeRelistenAdvance;
export type HomeworkSettings = ListeningPracticeHomeworkSettings;
export type HomeworkCreateInput = z.input<typeof practiceHomeworkCreateSchema>;
export type ClassOption = ListeningClassOption;
export type DayMark = "done" | "partial" | "missed" | "open";

export interface HomeworkSummary {
  homeworkId: string;
  revision: number;
  settings: HomeworkSettings;
  sequenceLength: number;
  createdAt: string;
  cancelledAt: string | null;
}
export interface HomeworkDetail extends HomeworkSummary {
  students: { studentId: string; name: string; classId: string | null }[];
}
export interface HomeworkCreated {
  homeworkId: string;
  revision: number;
  students: number;
  sequenceLength: number;
}

/** 숙제 칸 넷의 셈 — 검사표의 학생 줄 · A4 의 `homework` 가 같은 꼴(`report.ts` summarizeDays) */
export interface HomeworkNumbers {
  dueDays: number;
  doneDays: number;
  partialDays: number;
  missedDays: number;
  lateDays: number;
  performanceRate: number | null;
  itemsPlanned: number;
  itemsDone: number;
  firstTryCorrect: number;
  firstTryRate: number | null;
  dictated: number;
  dictationDays: number;
  passFirstDays: number;
  passRetryDays: number;
  passRate: number | null;
  averageScore: number | null;
}
export type CheckRow = HomeworkNumbers & {
  studentId: string;
  name: string;
  marks: Record<string, DayMark | null>;
  late: Record<string, boolean>;
};
export interface CheckSheet {
  homeworkId: string;
  dictationScope: HomeworkSettings["dictationScope"];
  passMark: number;
  month: string;
  from: string;
  to: string;
  dates: string[];
  rows: CheckRow[];
  lastDue: { date: string; missedStudentIds: string[] } | null;
  totals: {
    students: number;
    performanceRate: number | null;
    passRate: number | null;
    firstTryRate: number | null;
    averageScore: number | null;
  };
}

/** 첫 답이 난 판 — `earlier` = 이 숙제 판보다 앞선 판(혼자 연습 · 실전 · 다른 숙제 날) */
export interface FirstTryMark {
  correct: boolean;
  kind: "self" | "exam" | "homework";
  date: string;
  earlier: boolean;
}
export interface ReportDay {
  date: string;
  homeworkId: string;
  mark: DayMark | null;
  late: boolean;
  planned: number;
  done: number;
  firstTryCorrect: number;
  dictationScore: number | null;
  passMark: number;
  pass: "first" | "retry" | null;
  items: {
    itemId: string;
    number: number | null;
    done: boolean;
    firstTry: FirstTryMark | null;
  }[];
}
export interface ReportRound {
  setId: string;
  grade: ListeningPracticeGrade | null;
  year: number | null;
  round: number | null;
  kind: ListeningPracticeSetKind | null;
  done: number;
  firstTryCorrect: number;
  sentencePlays: number;
  averageScore: number | null;
}
export interface ReportReplayed {
  itemId: string;
  date: string;
  sentence: number;
  plays: number;
  setId: string | null;
  number: number | null;
  type: string | null;
  speaker: string | null;
  en: string | null;
}
export interface ReportExam {
  examId: string;
  setId: string;
  year: number | null;
  round: number | null;
  kind: ListeningPracticeSetKind | null;
  finishedAt: string;
  score: number;
  correct: number;
  total: number;
  timeUp: boolean;
}
/** 학생 리포트(A4) — `GET students/{id}/report` (4차 꼴) */
export interface StudentReport {
  student: { id: string; name: string };
  period: { from: string; to: string };
  today: string;
  homeworks: {
    homeworkId: string;
    startDate: string;
    endDate: string;
    dictationScope: HomeworkSettings["dictationScope"];
    passMark: number;
    cancelledAt: string | null;
  }[];
  homework: HomeworkNumbers;
  days: ReportDay[];
  rounds: ReportRound[];
  byType: Record<string, { done: number; firstTryCorrect: number }>;
  replayed: ReportReplayed[];
  exams: ReportExam[];
}

/**
 * 검사표 칸을 누른 그날 기록(final-3). 🔴 서버에 이 꼴의 길이 아직 없다 — 운영은 A4 의 `days[].items` 로 문항 · 맞음만
 * 채우고 «처음 답 · 다시 들음 · 받아쓰기 다시»는 비운다(`null`). 시연은 다 채운다. 리드에게 물은 것: teacher-ui.md §5.
 */
export interface DayRecord {
  studentId: string;
  date: string;
  mark: DayMark | null;
  /** 기한 뒤 7일 안에 냈다(서버 `days[].late`) */
  late: boolean;
  /** 늦게 냈으면 낸 날(학원 날짜) — 서버가 아직 주지 않는다(teacher-ui.md §6.1) */
  lateOn: string | null;
  setId: string | null;
  items: {
    itemId: string;
    /** 문항의 회차(세트) — «유형만» 숙제의 하루는 회차 여럿에 걸친다 */
    setId: string | null;
    number: number | null;
    type: string | null;
    done: boolean;
    firstChoice: number | null;
    correct: boolean | null;
    answer: number | null;
    replays: number | null;
    /** 첫 답이 이 숙제 판보다 앞선 판에서 났다 */
    earlier: FirstTryMark | null;
  }[];
  dictation: {
    wrong: number;
    form: "basic" | "advanced" | null;
    /** 그날 점수(서버 `days[].dictationScore`) */
    firstScore: number | null;
    /** 서버의 그날 판정 — first = 첫 번 합격 · retry = 다시 해서 합격 · null = 미달 */
    pass: "first" | "retry" | null;
    /** 다시 한 점수 — 서버가 아직 주지 않는다(시연만) */
    lastScore: number | null;
  } | null;
}

/** 교사 미리 듣기 — `GET preview/sets` 의 한 줄 */
export interface PreviewSetSummary {
  setId: string;
  grade: ListeningPracticeGrade;
  year: number;
  round: 1 | 2;
  kind: ListeningPracticeSetKind;
  items: { itemId: string; number: number; type: string }[];
  version: number;
  origin: "original" | "variant";
  durationMs: number;
}
/** `GET preview/sets/{id}` */
export interface PreviewSet {
  version: number;
  origin: "original" | "variant";
  audio: { assetId: string; durationMs: number }[];
  set: ListeningPracticeSet;
}

export interface TeacherPracticeSource {
  /** 학원 날짜(KST) 오늘 */
  today(): string;
  /** A4 머리의 학원 이름 — 모르면 null(머리에 «오늘의 영어») */
  academy: string | null;
  classes(signal?: AbortSignal): Promise<ClassOption[]>;
  homeworks(signal?: AbortSignal): Promise<HomeworkSummary[]>;
  homework(id: string, signal?: AbortSignal): Promise<HomeworkDetail>;
  createHomework(
    input: HomeworkCreateInput,
    signal?: AbortSignal,
  ): Promise<HomeworkCreated>;
  check(
    homeworkId: string,
    month: string | null,
    signal?: AbortSignal,
  ): Promise<CheckSheet>;
  day(
    homeworkId: string,
    studentId: string,
    date: string,
    signal?: AbortSignal,
  ): Promise<DayRecord>;
  report(
    studentId: string,
    query: { from: string; to: string; homeworkId?: string },
    signal?: AbortSignal,
  ): Promise<StudentReport>;
  previewSets(signal?: AbortSignal): Promise<PreviewSetSummary[]>;
  previewSet(setId: string, signal?: AbortSignal): Promise<PreviewSet>;
  audioUrl(setId: string, assetId: string): string;
  imageUrl(setId: string, key: string): string;
}

export class PracticeRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "PracticeRequestError";
  }
}

export const PRACTICE_TEACHER_API = "/api/english/listening/practice";

/** 연습 API 는 몸통을 그대로 준다(`{ data }` 봉투가 없다) · 오류는 `{ error: { code, message } }` */
async function request<T>(
  url: string,
  signal: AbortSignal | undefined,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(url, {
    method,
    signal,
    credentials: "same-origin",
    cache: "no-store",
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || result.error)
    throw new PracticeRequestError(
      typeof result?.error?.message === "string"
        ? result.error.message
        : "요청을 처리하지 못했습니다. 다시 시도해 주세요.",
      response.status,
      typeof result?.error?.code === "string"
        ? result.error.code
        : "REQUEST_FAILED",
    );
  return result as T;
}

export function practiceErrorText(error: unknown): string {
  if (error instanceof PracticeRequestError) {
    if (error.status === 503)
      return "듣기평가 연습을 아직 쓸 수 없습니다. 잠시 뒤 다시 시도해 주세요.";
    return error.message;
  }
  return "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
}

/** KST 오늘(학원 날짜 — UTC 15시에 바뀐다) */
export function kstToday(now = new Date()): string {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * 운영 원천. 그날 기록(`day`)은 서버에 길이 없어 A4 의 그날 하루(`from = to = 그날`)로 문항 · 맞음만 채운다.
 */
export function createHttpTeacherSource(
  options: { academy?: string | null } = {},
): TeacherPracticeSource {
  const api = PRACTICE_TEACHER_API;
  const source: TeacherPracticeSource = {
    today: () => kstToday(),
    academy: options.academy ?? null,
    classes: async (signal) => {
      const response = await request<{ data: ClassOption[] }>(
        "/api/english/listening/classes",
        signal,
      );
      return response.data;
    },
    homeworks: (signal) => request(`${api}/homeworks`, signal),
    homework: (id, signal) =>
      request(`${api}/homeworks/${encodeURIComponent(id)}`, signal),
    createHomework: (input, signal) =>
      request(`${api}/homeworks`, signal, "POST", input),
    check: (homeworkId, month, signal) =>
      request(
        `${api}/homeworks/${encodeURIComponent(homeworkId)}/check${
          month ? `?month=${month}` : ""
        }`,
        signal,
      ),
    report: (studentId, query, signal) => {
      const params = new URLSearchParams({ from: query.from, to: query.to });
      if (query.homeworkId) params.set("homeworkId", query.homeworkId);
      return request(
        `${api}/students/${encodeURIComponent(studentId)}/report?${params}`,
        signal,
      );
    },
    day: async (homeworkId, studentId, date, signal) => {
      const [report, sets] = await Promise.all([
        source.report(studentId, { from: date, to: date, homeworkId }, signal),
        source.previewSets(signal).catch(() => [] as PreviewSetSummary[]),
      ]);
      return dayFromReport(report, sets, studentId, date);
    },
    previewSets: async (signal) =>
      (
        await request<{ sets: PreviewSetSummary[] }>(
          practicePreviewPaths.sets(),
          signal,
        )
      ).sets,
    previewSet: (setId, signal) =>
      request(practicePreviewPaths.set(setId), signal),
    audioUrl: (setId, assetId) => practicePreviewPaths.audio(setId, assetId),
    imageUrl: (setId, key) => practicePreviewPaths.image(setId, key),
  };
  return source;
}

/** A4 의 하루로 그날 기록을 채운다(운영) — 문항 번호 · 유형 · 맞음 · 앞선 판. 처음 답 · 다시 들음은 서버에 없다 */
export function dayFromReport(
  report: StudentReport,
  sets: readonly PreviewSetSummary[],
  studentId: string,
  date: string,
): DayRecord {
  const day = report.days.find((d) => d.date === date) ?? null;
  const typeOf = new Map(
    sets.flatMap((s) =>
      s.items.map((i) => [i.itemId, { type: i.type, setId: s.setId }] as const),
    ),
  );
  // A4 의 날 문항에는 세트 id 가 없다 — 문항 id 가 세트마다 달라 미리 듣기 목록에서 회차를 찾는다
  const items = (day?.items ?? []).map((x) => ({
    itemId: x.itemId,
    setId: typeOf.get(x.itemId)?.setId ?? null,
    number: x.number,
    type: typeOf.get(x.itemId)?.type ?? null,
    done: x.done,
    firstChoice: null,
    correct: x.firstTry ? x.firstTry.correct : null,
    answer: null,
    replays: null,
    earlier: x.firstTry?.earlier ? x.firstTry : null,
  }));
  return {
    studentId,
    date,
    mark: day?.mark ?? null,
    late: day?.late ?? false,
    lateOn: null,
    setId: items.map((i) => typeOf.get(i.itemId)?.setId).find(Boolean) ?? null,
    items,
    dictation:
      day && day.dictationScore !== null
        ? {
            wrong: items.filter((i) => i.correct === false).length,
            form: null,
            firstScore: day.dictationScore,
            pass: day.pass,
            lastScore: null,
          }
        : null,
  };
}
