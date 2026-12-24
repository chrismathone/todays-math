/**
 * 지문 과제 — 학생 화면이 아는 원천. 화면은 이 일곱 가지만 안다: 받은 과제 · 한 과제 · 시작 · 답 저장 · 제출 · 나가고 돌아옴 · 해설 확인.
 * 운영은 `httpReadingSource`(학생 API), 서버 없는 시연(`/dev/english-reading`)은 같은 순수 함수로 지은 메모리 원천이 붙는다.
 *
 * 🔴 학생 화면은 영어 모듈과 교사 계약을 부르지 않는다(영어 울타리). 여기서 아는 꼴은 학생 계약 하나다.
 */
import type { EnglishReadingAnalysis } from "@/contracts/englishReadingAnalysis.contract";
import type {
  EnglishReadingStudentTask,
  EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";
import type {
  EnglishReadingWeeklyAnswers,
  EnglishReadingWeeklyResult,
  EnglishReadingWeeklyView,
} from "@/contracts/englishReadingWeekly.contract";

export type ReadingAnswers = Record<string, string>;

/** 어느 차수의 어느 판을 보고 보내는가 — 뷰의 `attempt.ordinal` · `attempt.revision`. 둘 중 하나라도 어긋나면 409 */
export interface ReadingAttemptAt {
  attempt: number;
  revision: number;
}

export interface ReadingSource {
  tasks(): Promise<EnglishReadingStudentTask[]>;
  view(taskId: string): Promise<EnglishReadingStudentView>;
  /**
   * 차수를 연다 — `attempt` 는 열려는 차수의 번호(처음이면 1, 다시 풀기면 보고 있던 `attempt.ordinal` + 1). 그 차수를 이미 푸는 중이면
   * 그대로 돌려주고, 다음에 열 번호가 아니면 409 `CONFLICT`
   */
  start(
    taskId: string,
    input: { attempt: number },
  ): Promise<EnglishReadingStudentView>;
  /** 지금 묶음의 답을 저장한다. `advance` 면 다음 묶음으로 — 넘어간 묶음은 다시 고칠 수 없다 */
  save(
    taskId: string,
    input: ReadingAttemptAt & { answers: ReadingAnswers; advance: boolean },
  ): Promise<EnglishReadingStudentView>;
  submit(
    taskId: string,
    input: ReadingAttemptAt & { answers: ReadingAnswers },
  ): Promise<EnglishReadingStudentView>;
  /** 푸는 도중에 화면을 나갔다 · 돌아왔다 — 시각은 서버가 적는다. 늦게 닿은 신호는 거절 없이 버려진다 */
  presence(
    taskId: string,
    input: { attempt: number; event: "exit" | "away" | "back" },
  ): Promise<void>;
  /** 해설을 본 것으로 적는다 — «해설을 본 뒤 재응시» 규칙이 이것을 본다. 보던 차수가 가장 최근 차수가 아니면 409 `CONFLICT` */
  review(
    taskId: string,
    input: { attempt: number },
  ): Promise<EnglishReadingStudentView>;
}

/** 주간 오답 다시 풀기 — 과제의 원천과 따로다. 이것을 못 읽어도 받은 과제는 그대로 보여야 한다 */
export interface ReadingWeeklySource {
  weekly(): Promise<EnglishReadingWeeklyView>;
  /**
   * 적은 문항만 채점한다. 같은 `requestId` 로 다시 보내면 처음 채점을 돌려준다. 묶음에서 빠진 문항이 섞이면 409 `CONFLICT`
   */
  answerWeekly(
    input: EnglishReadingWeeklyAnswers,
  ): Promise<EnglishReadingWeeklyResult>;
}

/** «내 학습»의 셈 — 풀이 화면은 부르지 않는다 */
export interface ReadingAnalysisSource {
  analysis(): Promise<EnglishReadingAnalysis>;
}

/** 네 주의 오답 가운데 아직 다시 맞히지 못한 문항 수 */
export const readingWrongLeft = (view: EnglishReadingWeeklyView) =>
  view.weeks.reduce((sum, week) => sum + week.count - week.solvedLater, 0);

export class ReadingSourceError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
  }
}

/** 화면에 보일 까닭 한 줄 */
export function readingErrorLine(reason: unknown): string {
  if (reason instanceof ReadingSourceError) return reason.message;
  return "요청을 확인하지 못했습니다. 다시 시도해 주세요.";
}

/** 받는 기간(마감 뒤 늦게 받는 날까지)이 지났다 — 답은 더 받지 않고, 푸는 중이던 차수의 제출만 받는다 */
export function readingClosed(reason: unknown): boolean {
  return reason instanceof ReadingSourceError && reason.code === "CLOSED";
}

/** 보고 있던 화면이 낡아 거절된 경우(받는 기간이 지난 것 말고는 409 전부) — 화면을 다시 읽어 맞춘다 */
export function readingStale(reason: unknown): boolean {
  return (
    reason instanceof ReadingSourceError &&
    reason.status === 409 &&
    !readingClosed(reason)
  );
}

/** 그 가운데 차수나 판이 어긋난 것 — 다른 창 · 다른 기기에서 먼저 바뀌었거나, 앞 요청이 들어갔는데 응답만 잃었다 */
export function readingMoved(reason: unknown): boolean {
  return (
    reason instanceof ReadingSourceError &&
    ["CONFLICT", "NOT_OPEN"].includes(reason.code)
  );
}
