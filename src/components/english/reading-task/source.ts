/**
 * 지문 과제 — 교사 화면이 아는 원천. 화면은 이 꼴만 안다: 운영은 `httpSource.ts`, 시연은 `/dev/english-reading-teacher` 의
 * 지어낸 원천이다. 응답의 꼴은 서비스(`src/lib/english/reading/service.ts`)의 것을 형으로만 가져온다 — 여기서 다시 적지 않는다.
 */
import type {
  EnglishReadingGrant,
  EnglishReadingJudge,
  EnglishReadingTaskCreateInput,
} from "@/contracts/englishReading.contract";
import type { EnglishReadingSuggestionSwitch } from "@/contracts/englishReadingSuggestion.contract";
import type {
  EnglishItemPage,
  EnglishItemQuery,
} from "@/contracts/englishItem.contract";
import type { StoredReadingUnit } from "@/lib/english/reading-bank/store";
import type { ReadingFreezeIssue } from "@/lib/english/reading/freeze";
import type {
  ReadingClassOption,
  ReadingSetOption,
  ReadingStudentRecord,
  ReadingTaskDetail,
  ReadingTaskSummary,
  ReadingWeeklyRecord,
} from "@/lib/english/reading/service";
import type {
  ReadingRecordSuggestion,
  SuggestionRoundResult,
} from "@/lib/english/reading/suggestions/round";

import type { StudentMenuSource } from "../student-menu/source";

export type {
  EnglishReadingSuggestionSwitch,
  ReadingRecordSuggestion,
  SuggestionRoundResult,
};
export type {
  ReadingClassOption,
  ReadingFreezeIssue,
  ReadingSetOption,
  ReadingStudentRecord,
  ReadingTaskDetail,
  ReadingTaskSummary,
  ReadingWeeklyRecord,
};
export type ReadingTarget = ReadingTaskDetail["targets"][number];
export type ReadingRecordQuestion = ReadingStudentRecord["questions"][number];

export interface ReadingTaskSource {
  /** 학생의 영어 메뉴가 열려 있나 — 과제 내기 폼의 안내. 없으면 안내하지 않는다 */
  studentMenus?: StudentMenuSource;
  /** 학원 날짜 오늘(YYYY-MM-DD) */
  today(): string;
  classes(signal?: AbortSignal): Promise<ReadingClassOption[]>;
  sets(signal?: AbortSignal): Promise<ReadingSetOption[]>;
  /** 지문 문항 은행에서 찾기 — 지문 · 문항 · 칸마다의 개수(`englishItem.contract.ts`) */
  items(
    query: EnglishItemQuery,
    signal?: AbortSignal,
  ): Promise<EnglishItemPage>;
  /** 은행 지문 한 벌(정답 · 해설까지) — 고르기 창의 미리보기 */
  bankUnit(unitId: string, signal?: AbortSignal): Promise<StoredReadingUnit>;
  tasks(signal?: AbortSignal): Promise<ReadingTaskSummary[]>;
  task(taskId: string, signal?: AbortSignal): Promise<ReadingTaskDetail>;
  /** `created` 가 거짓이면 같은 열쇠 · 같은 내용의 앞 요청이 이미 들어가 있었다 */
  create(
    input: EnglishReadingTaskCreateInput,
  ): Promise<{ task: ReadingTaskDetail; created: boolean }>;
  cancel(taskId: string): Promise<ReadingTaskDetail>;
  /** 정답 · 해설 열기 — 공개 시점이 «선생님이 열 때»이고 취소하지 않은 과제에만(아니면 409) */
  release(taskId: string): Promise<ReadingTaskDetail>;
  record(
    taskId: string,
    studentId: string,
    signal?: AbortSignal,
  ): Promise<ReadingStudentRecord>;
  judge(
    taskId: string,
    studentId: string,
    input: EnglishReadingJudge,
  ): Promise<ReadingStudentRecord>;
  /**
   * 판정 대기 답에 AI 제안을 받는다 — 길게는 몇 분이 걸린다. 받은 수와 못 받은 까닭만 온다(제안은 기록을 다시 읽어 본다).
   * 기록에 `suggestions` 칸이 있을 때만 부른다(없으면 꺼진 것이고 404 다).
   */
  suggest(taskId: string, studentId: string): Promise<SuggestionRoundResult>;
  /** AI 판정 제안이 켜져 있나 · 이 계정이 바꿀 수 있나 */
  suggestionSwitch(
    signal?: AbortSignal,
  ): Promise<EnglishReadingSuggestionSwitch>;
  setSuggestionSwitch(on: boolean): Promise<EnglishReadingSuggestionSwitch>;
  /** 응시 횟수 더 열기 — `from` 은 보고 있던 기록의 `extraAttempts`. 그 값이 아니면 409(다시 보낸 요청이 두 번 더해지지 않는다) */
  grant(
    taskId: string,
    studentId: string,
    input: EnglishReadingGrant,
  ): Promise<ReadingStudentRecord>;
  revoke(taskId: string, studentId: string): Promise<ReadingStudentRecord>;
  /** 한 학생의 주간 오답 — 이 교사가 볼 수 있는 과제에서 온 것만. 볼 수 없는 학생이면 404 */
  studentWeekly(
    studentId: string,
    signal?: AbortSignal,
  ): Promise<ReadingWeeklyRecord>;
}

/** 서버의 거절 — 말은 서버 것을 그대로 올린다 */
export class ReadingRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    /** 과제로 얼리지 못한 자리(`SET_INVALID`) */
    readonly issues: readonly ReadingFreezeIssue[] = [],
  ) {
    super(message);
    this.name = "ReadingRequestError";
  }
}

export const readingErrorText = (error: unknown): string =>
  error instanceof ReadingRequestError && error.message
    ? error.message
    : "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
