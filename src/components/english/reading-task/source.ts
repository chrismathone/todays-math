/**
 * 지문 과제 — 교사 화면이 아는 원천. 화면은 이 꼴만 안다: 운영은 `httpSource.ts`, 시연은 `/dev/english-reading-teacher` 의
 * 지어낸 원천이다. 응답의 꼴은 서비스(`src/lib/english/reading/service.ts`)의 것을 형으로만 가져온다 — 여기서 다시 적지 않는다.
 */
import type {
  EnglishReadingGrant,
  EnglishReadingJudge,
  EnglishReadingTaskCreateInput,
} from "@/contracts/englishReading.contract";
import type { EnglishSetStatus } from "@/contracts/english.contract";
import type { ReadingFreezeIssue } from "@/lib/english/reading/freeze";
import type {
  ReadingClassOption,
  ReadingStudentRecord,
  ReadingTaskDetail,
  ReadingTaskSummary,
} from "@/lib/english/reading/service";

export type {
  ReadingClassOption,
  ReadingFreezeIssue,
  ReadingStudentRecord,
  ReadingTaskDetail,
  ReadingTaskSummary,
};
export type ReadingTarget = ReadingTaskDetail["targets"][number];
export type ReadingRecordQuestion = ReadingStudentRecord["questions"][number];

/** 과제에 담을 수 있는 세트 한 줄 — 문제 보관함의 세트와 그 시험 */
export interface ReadingSetOption {
  id: string;
  title: string;
  examId: string;
  /** «침산중학교 · 중2 · 2학기 기말고사» */
  exam: string;
  status: EnglishSetStatus;
  questions: number;
}

export interface ReadingTaskSource {
  /** 학원 날짜 오늘(YYYY-MM-DD) */
  today(): string;
  classes(signal?: AbortSignal): Promise<ReadingClassOption[]>;
  sets(signal?: AbortSignal): Promise<ReadingSetOption[]>;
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
  /** 응시 횟수 더 열기 — `from` 은 보고 있던 기록의 `extraAttempts`. 그 값이 아니면 409(다시 보낸 요청이 두 번 더해지지 않는다) */
  grant(
    taskId: string,
    studentId: string,
    input: EnglishReadingGrant,
  ): Promise<ReadingStudentRecord>;
  revoke(taskId: string, studentId: string): Promise<ReadingStudentRecord>;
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
