/**
 * 듣기평가 연습 — 교사 화면이 읽고 쓰는 한 곳(D-166 · 교사 Hi-fi H1 + A4 H4).
 *
 * 화면은 이 `TeacherPracticeSource` 하나만 안다. 운영은 `createHttpTeacherSource`(교사 API · 미리 듣기 · 반 목록),
 * 서버 없이 도는 시연(`/dev/listening-practice-teacher`)은 메모리 원천(`practiceTeacherLocalSource.ts`)이다.
 *
 * 🔴 응답 꼴은 **여기서만** 맞춘다. 서버 7차(`chrismathone/listen-feature` 0e1adcf8f · feature.md §0 43 ~ 52 · §10.8)의 꼴 —
 *    그날 기록 경로(`GET homeworks/{id}/students/{id}/days/{date}`) · 선생님 한마디(`PUT students/{id}/report-note`) · A4 의
 *    `homeworks[]` 설정 칸 · `setIds` · 날마다 `counted` · `lateOn`.
 * 숫자는 서버가 센 것을 그대로 보인다(검사표 · 옆 창 · A4 · 그날 기록이 한 원천 — 받아쓰기 합격률 · 날 합격은 원장님 규칙의
 * 서버 셈). 화면이 다시 세는 것은 «낮음» 문턱(적힌 숫자끼리)과 «반 · 한 학생» 줄의 칸별 다 한 학생 수뿐이다.
 */
import { kstDateOf } from "@/lib/kstDate";
import type { z } from "zod";
import type {
  ListeningPracticeGrade,
  ListeningPracticeItem,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import type { SharedPracticeSet } from "@/contracts/listeningPracticeBank.contract";
import type { MadeListeningItem } from "@/contracts/listeningPracticeOwn.contract";
import type {
  ListeningPracticeHomeworkSettings,
  PracticeHomeworkDay,
  PracticeRelistenAdvance,
  PracticeReportNote,
  PracticeReportNoteInput,
  PracticeReportNoteSaved,
  PracticeTemplate,
  PracticeTemplateCreate,
  PracticeTemplateUpdate,
} from "@/contracts/listeningPracticeHttp.contract";
import type { practiceHomeworkCreateSchema } from "@/contracts/listeningPracticeHomework.contract";
import type {
  PracticeFlowSteps,
  PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";
import type { HomeworkExamSummary } from "@/lib/english/listening/practice/report";
import type { ListeningClassOption } from "@/contracts/englishListeningHttp.contract";
import {
  englishItemPaths,
  type EnglishItemPage,
  type EnglishItemPatch,
  type EnglishItemQuery,
  type EnglishItemRow,
} from "@/contracts/englishItem.contract";
import {
  practiceBodyPaths,
  practicePreviewPaths,
  type PracticeBodyStore,
} from "@/lib/english/listening/practice/mediaPaths";
import {
  httpStudentMenus,
  type StudentMenuSource,
} from "../../student-menu/source";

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
  /** 낼 때 얼린 문제풀이 단계 — null 이면 단계 구성이 생기기 전의 과제(지금 학생 화면의 흐름) */
  steps: PracticeFlowSteps | null;
  /** 푸는 방식 — `exam` 이면 하루 몫을 «실전처럼» 이어 듣고 끝에 채점한다 */
  mode: PracticeHomeworkMode;
  /** 직접 고른 문항 수 — null 이면 범위로 고른 과제 */
  picked: number | null;
  sequenceLength: number;
  /** 숙제가 실제로 쓰는 세트(처음 나온 차례 · 취소한 날부터는 안 셈 — 서버 `homeworkSetIds`) */
  setIds: string[];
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
  /** «실전처럼» 낸 과제만 — 날마다의 판(진행 중 포함)과 끝낸 판의 점수 셈 */
  exam?: HomeworkExamSummary;
};
export interface CheckSheet {
  homeworkId: string;
  mode: PracticeHomeworkMode;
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
    /** «실전처럼» 낸 과제만 — 학생마다의 평균 점수의 평균 */
    examAverage?: number | null;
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
  /** 셈에 든 날 — 오늘(학원 날짜)은 false(수치 · 점 그래프에는 내일부터 든다 · «오늘 · 아직 셈 전») */
  counted: boolean;
  mark: DayMark | null;
  late: boolean;
  /** 늦게 끝낸 문항 가운데 가장 늦게 끝낸 학원 날짜(모르면 null) */
  lateOn: string | null;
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
  /** 만든 자료의 이름 — 회차가 없다 */
  title?: string;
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
  /** 만든 자료의 이름 — 회차가 없다 */
  title?: string;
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
  /** A4 머리의 학원 이름 — 보는 교사의 지점 이름(서버 `PracticeReportHead`). null 이면 머리에 «오늘의 영어» */
  branchName: string | null;
  period: { from: string; to: string };
  today: string;
  /** 숙제 설정 계약의 칸 그대로(서버 7차 45 · 46) — 머리의 «숙제» 줄은 이것으로 쓴다(숙제 목록에서 따로 찾지 않는다) */
  homeworks: (Pick<
    HomeworkSettings,
    | "startDate"
    | "endDate"
    | "weekdays"
    | "itemsPerDay"
    | "start"
    | "kind"
    | "afterRounds"
    | "dictationScope"
    | "passMark"
  > & {
    homeworkId: string;
    mode: PracticeHomeworkMode;
    /** «실전처럼» 낸 과제만 — 이 기간의 날마다의 판과 점수 셈(검사표와 같은 값) */
    exam?: HomeworkExamSummary;
    /** 다시 듣기 칸이 있는 과제인가 — 단계 구성이 없는 과제는 null(모른다) */
    relisten: boolean | null;
    setIds: string[];
    cancelledAt: string | null;
  })[];
  /** 이 기간의 선생님 한마디(학생 · 기간마다 한 글) — 없으면 null */
  note: PracticeReportNote | null;
  homework: HomeworkNumbers;
  days: ReportDay[];
  rounds: ReportRound[];
  byType: Record<string, { done: number; firstTryCorrect: number }>;
  replayed: ReportReplayed[];
  exams: ReportExam[];
}

/**
 * 검사표 칸을 누른 그날 기록(final-3) — 서버 `GET homeworks/{id}/students/{id}/days/{date}`(계약 `PracticeHomeworkDay`).
 * `dictation.firstPassed` = 날 합격(날 점수 ≥ 합격선 — 검사표 · A4 의 합격과 같은 값) · `firstScore` = 날 점수 ·
 * `wrong` = 이 숙제 판에서 처음 고른 답이 틀린 문항 수(«틀린 문항만» 받아쓰기의 대상).
 */
export type DayRecord = PracticeHomeworkDay;
export type ReportNoteInput = PracticeReportNoteInput;
export type ReportNoteSaved = PracticeReportNoteSaved;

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
/** `GET preview/sets/{id}` — 회차 세트이거나 은행 묶음 */
export interface PreviewSet {
  version: number;
  origin: "original" | "variant" | "bank";
  audio: { assetId: string; durationMs: number }[];
  set: SharedPracticeSet;
}

/** 문항의 본문 — 만든 자료는 정답 · 음원이 아직 없거나, 문장마다 시각이 없을 수 있다(그때는 `script` 글만) */
export type BodyItem =
  | ListeningPracticeItem
  | (Omit<MadeListeningItem, "choices"> &
      Pick<ListeningPracticeItem, "choices">);
export interface SetBody {
  items: readonly BodyItem[];
  audioUrl(assetId: string): string;
  imageUrl(key: string): string;
}

export interface TeacherPracticeSource {
  /** 학생의 영어 메뉴가 열려 있나 — 과제 내기 폼의 안내. 없으면 안내하지 않는다 */
  studentMenus?: StudentMenuSource;
  /** 학원 날짜(KST) 오늘 */
  today(): string;
  classes(signal?: AbortSignal): Promise<ClassOption[]>;
  homeworks(signal?: AbortSignal): Promise<HomeworkSummary[]>;
  homework(id: string, signal?: AbortSignal): Promise<HomeworkDetail>;
  createHomework(
    input: HomeworkCreateInput,
    signal?: AbortSignal,
  ): Promise<HomeworkCreated>;
  /** 숙제 취소 — 판 번호가 다르면 409(남이 먼저 고쳤다) · 학생 화면에서 그날부터 사라진다(원장님 2026-12-22) */
  cancelHomework(
    homeworkId: string,
    revision: number,
    signal?: AbortSignal,
  ): Promise<{ homeworkId: string; revision: number }>;
  /** 저장한 과제 틀(코드에 든 기본 틀은 여기 없다) — 표가 아직 없으면 503 */
  templates(signal?: AbortSignal): Promise<PracticeTemplate[]>;
  createTemplate(
    input: PracticeTemplateCreate,
    signal?: AbortSignal,
  ): Promise<PracticeTemplate>;
  /** 판 번호가 다르면 409(남이 먼저 고쳤다) · 이미 낸 과제는 바뀌지 않는다 */
  updateTemplate(
    templateId: string,
    input: PracticeTemplateUpdate,
    signal?: AbortSignal,
  ): Promise<PracticeTemplate>;
  deleteTemplate(
    templateId: string,
    revision: number,
    signal?: AbortSignal,
  ): Promise<{ templateId: string }>;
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
  /** 선생님 한마디 저장 — 409 = 남이 먼저 고쳤다 · 503 = 표가 아직 없다 */
  saveNote(
    studentId: string,
    input: ReportNoteInput,
    signal?: AbortSignal,
  ): Promise<ReportNoteSaved>;
  previewSets(signal?: AbortSignal): Promise<PreviewSetSummary[]>;
  previewSet(setId: string, signal?: AbortSignal): Promise<PreviewSet>;
  /** 세트 하나의 본문 — 연습 세트 · 만든 자료(발행 전이어도) · 과제로 나간 발행본이 같은 꼴 */
  body(
    store: PracticeBodyStore,
    setId: string,
    signal?: AbortSignal,
  ): Promise<SetBody>;
  audioUrl(setId: string, assetId: string): string;
  imageUrl(setId: string, key: string): string;
  /** «듣기 문항» — 문항 · 묶음 찾기(개수까지) · 한 문항 · 교사가 고치는 칸(`englishItem.contract.ts`) */
  items(
    query: EnglishItemQuery,
    signal?: AbortSignal,
  ): Promise<EnglishItemPage>;
  item(code: string, signal?: AbortSignal): Promise<EnglishItemRow>;
  patchItem(
    code: string,
    patch: EnglishItemPatch,
    signal?: AbortSignal,
  ): Promise<EnglishItemRow>;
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

/** 계약이 거절한 까닭 가운데 우리가 쓴 말(한국어) — 단계 구성은 왜 안 되는지를 여기에 싣는다 */
function invalidReason(details: unknown): string {
  if (!Array.isArray(details)) return "";
  const own = details
    .map((d) => (d as { message?: unknown } | null)?.message)
    .find((m) => typeof m === "string" && /[가-힣]/.test(m));
  return typeof own === "string" ? ` ${own}` : "";
}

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
        ? result.error.message + invalidReason(result.error.details)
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
  return kstDateOf(now);
}

/** 운영 원천 — 교사 연습 API · 미리 듣기 · 반 목록 */
export function createHttpTeacherSource(): TeacherPracticeSource {
  const api = PRACTICE_TEACHER_API;
  const source: TeacherPracticeSource = {
    studentMenus: httpStudentMenus,
    today: () => kstToday(),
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
    cancelHomework: (homeworkId, revision, signal) =>
      request(
        `${api}/homeworks/${encodeURIComponent(homeworkId)}/cancel`,
        signal,
        "POST",
        { revision },
      ),
    templates: async (signal) =>
      (
        await request<{ templates: PracticeTemplate[] }>(
          `${api}/templates`,
          signal,
        )
      ).templates,
    createTemplate: (input, signal) =>
      request(`${api}/templates`, signal, "POST", input),
    updateTemplate: (templateId, input, signal) =>
      request(
        `${api}/templates/${encodeURIComponent(templateId)}`,
        signal,
        "PUT",
        input,
      ),
    deleteTemplate: (templateId, revision, signal) =>
      request(
        `${api}/templates/${encodeURIComponent(templateId)}/delete`,
        signal,
        "POST",
        { revision },
      ),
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
    day: (homeworkId, studentId, date, signal) =>
      request(
        `${api}/homeworks/${encodeURIComponent(homeworkId)}/students/${encodeURIComponent(
          studentId,
        )}/days/${encodeURIComponent(date)}`,
        signal,
      ),
    saveNote: (studentId, input, signal) =>
      request(
        `${api}/students/${encodeURIComponent(studentId)}/report-note`,
        signal,
        "PUT",
        input,
      ),
    previewSets: async (signal) =>
      (
        await request<{ sets: PreviewSetSummary[] }>(
          practicePreviewPaths.sets(),
          signal,
        )
      ).sets,
    previewSet: (setId, signal) =>
      request(practicePreviewPaths.set(setId), signal),
    body: async (store, setId, signal) => {
      const paths = practiceBodyPaths[store];
      const { set } = await request<{ set: Pick<SetBody, "items"> }>(
        paths.set(setId),
        signal,
      );
      return {
        items: set.items,
        audioUrl: (assetId) => paths.audio(setId, assetId),
        imageUrl: (key) => paths.image(setId, key),
      };
    },
    audioUrl: (setId, assetId) => practicePreviewPaths.audio(setId, assetId),
    imageUrl: (setId, key) => practicePreviewPaths.image(setId, key),
    items: (query, signal) =>
      request<{ data: EnglishItemPage }>(
        englishItemPaths.list(query),
        signal,
      ).then(({ data }) => data),
    item: (code, signal) =>
      request<{ data: EnglishItemRow }>(
        englishItemPaths.item(code),
        signal,
      ).then(({ data }) => data),
    patchItem: (code, patch, signal) =>
      request<{ data: EnglishItemRow }>(
        englishItemPaths.item(code),
        signal,
        "PATCH",
        patch,
      ).then(({ data }) => data),
  };
  return source;
}
