/**
 * 지문 과제 — 학생 화면이 아는 원천. 화면은 이 여섯 가지만 안다: 받은 과제 · 한 과제 · 시작 · 답 저장 · 제출 · 해설 확인.
 * 운영은 `httpReadingSource`(학생 API), 서버 없는 시연(`/dev/english-reading`)은 같은 순수 함수로 지은 메모리 원천이 붙는다.
 *
 * 🔴 학생 화면은 영어 모듈과 교사 계약을 부르지 않는다(영어 울타리). 여기서 아는 꼴은 학생 계약 하나다.
 */
import type {
  EnglishReadingStudentTask,
  EnglishReadingStudentView,
} from "@/contracts/englishReadingStudent.contract";

export type ReadingAnswers = Record<string, string>;

export interface ReadingSource {
  tasks(): Promise<EnglishReadingStudentTask[]>;
  view(taskId: string): Promise<EnglishReadingStudentView>;
  start(taskId: string): Promise<EnglishReadingStudentView>;
  /** 지금 묶음의 답을 저장한다. `advance` 면 다음 묶음으로 — 넘어간 묶음은 다시 고칠 수 없다 */
  save(
    taskId: string,
    input: { revision: number; answers: ReadingAnswers; advance: boolean },
  ): Promise<EnglishReadingStudentView>;
  submit(
    taskId: string,
    input: { revision: number; answers: ReadingAnswers },
  ): Promise<EnglishReadingStudentView>;
  /** 해설을 본 것으로 적는다 — «해설을 본 뒤 재응시» 규칙이 이것을 본다 */
  review(taskId: string): Promise<EnglishReadingStudentView>;
}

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

/** 다른 기기 · 다른 창에서 먼저 바뀐 경우 — 화면을 다시 읽어 맞춘다 */
export function readingStale(reason: unknown): boolean {
  return (
    reason instanceof ReadingSourceError &&
    reason.status === 409 &&
    ["CONFLICT", "NOT_OPEN", "NOT_LAST", "TIME_OVER"].includes(reason.code)
  );
}
