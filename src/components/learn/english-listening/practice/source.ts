/**
 * 듣기평가 연습 화면이 기대는 원천 — 화면은 이 접점 하나만 안다(오늘의 기억의 `FadingSource` 와 같은 결).
 *
 *  - 운영: `createHttpPracticeSource()` — 학생 API `/api/english/learn/listening/practice/…`.
 *  - 서버 없이: `/dev/listening-practice` 의 메모리 원천(서버와 같은 순수 함수 · 같은 꼴).
 *
 * 음원 · 그림의 주소도 원천이 만든다 — 운영은 `practiceMedia.ts`(세트 저장소 갈래의 `practiceMediaPaths` 와 같은 이름),
 * 시연은 `/dev/listening-practice/media/…`.
 */
import type {
  PracticeExamEvent,
  PracticeExamView,
  PracticeRoundRecord,
  PracticeRunEvent,
  PracticeRunStart,
  PracticeRunView,
  PracticeSetPlan,
  PracticeSetSummary,
  PracticeToday,
} from "./types";
import type { PracticeStudentCalendar } from "@/contracts/listeningPracticeHttp.contract";
import type { ListeningPracticeGrade } from "@/contracts/listeningPractice.contract";
import { SegmentPlayError } from "./segmentPlayer";
import type { SignalTransport } from "./signalRecorder";

export interface PracticeSource {
  sets(): Promise<PracticeSetSummary[]>;
  /**
   * 회차 안 문항의 차례와 이어 할 번호 — 모르면 null(그때는 문항 수만큼 번호로 짐작하지 않고 서버에 맡긴다).
   * 이어 할 번호는 연습 서버가 `GET sets/{id}` 에 싣는 칸(검토 F7 — 오기 전에는 null)
   */
  setItems(setId: string): Promise<PracticeSetPlan | null>;
  /**
   * 회차 하나의 서버 기록(`GET records?setId=` — «한 번에»는 첫 실행의 첫 답 · 답한 시각) — 회차 끝의 숫자(검토 F8).
   * 기록이 없거나 못 읽으면 null.
   */
  roundRecord(setId: string): Promise<PracticeRoundRecord | null>;
  today(): Promise<PracticeToday>;
  /** 달력 한 달(YYYY-MM) — 지난 과제 날에 한 것 · 앞으로 있는 과제 날 */
  calendar(month: string): Promise<PracticeStudentCalendar>;
  /** 학생의 학년 — 서버가 아직 안 주면 null */
  studentGrade(): Promise<ListeningPracticeGrade | null>;
  startRun(input: PracticeRunStart): Promise<PracticeRunView>;
  getRun(runId: string): Promise<PracticeRunView>;
  runEvent(
    runId: string,
    revision: number,
    event: PracticeRunEvent,
  ): Promise<PracticeRunView>;
  startExam(setId: string): Promise<PracticeExamView>;
  /** «실전처럼» 낸 과제의 하루 몫 — 하던 판이나 끝난 판이 있으면 그 판이 온다 */
  startHomeworkExam(input: {
    homeworkId: string;
    homeworkDate: string;
  }): Promise<PracticeExamView>;
  getExam(examId: string): Promise<PracticeExamView>;
  examEvent(
    examId: string,
    revision: number,
    event: PracticeExamEvent,
  ): Promise<PracticeExamView>;
  /** 회차 음원 전체의 주소 — 문항 · 문장 구간은 시각으로 고른다 */
  setAudioUrl(setId: string, assetId: string): string;
  /** 세트의 그림 — 판(`setVersion` — 판 · 실전 응답의 것)을 싣는다(세트 저장소 2차 · 옛 판으로 연 판은 그 판의 그림) */
  imageUrl(setId: string, setVersion: number, key: string): string;
  /** 실전 지금 문항의 소리 — 주소와 그 안의 구간(운영은 문항만 든 음원이라 0 ~ 길이) */
  examClip(exam: PracticeExamView): PracticeAudioClip | null;
  /**
   * 음원을 못 틀었을 때 그 주소의 까닭(검토 B2) — 음원 요소는 상태 코드를 안 알려 준다. 받을 수 있으면 null,
   * 서버가 거절했으면 그 거절(404 · 409 `ALREADY_PLAYED` · `EXAM_OPEN`), 응답이 없으면 망 오류(던진다).
   */
  mediaProblem(url: string): Promise<PracticeSourceError | null>;
  /**
   * 학생 신호를 보낼 길(보고서 signals.md §5) — 운영 원천(서버의 판 id)만 단다. 없으면 화면은 신호를 적지 않는다
   * (시연 · 교사 «학생 화면» · `/dev` 의 메모리 원천 — 그 판 id 는 서버에 없다).
   */
  signals?: SignalTransport;
}

export interface PracticeAudioClip {
  url: string;
  startMs: number;
  endMs: number;
}

/** 서버의 거절 — 상태 · 까닭 코드 · 문장. 실전이 시각으로 넘어갔으면 새 상태(`exam`)를 같이 싣는다. */
export class PracticeSourceError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly exam?: PracticeExamView,
    /** `NOT_YET` 만 — 안 고른 «다음»을 받기까지 남은 ms(서버 5차 §0-22) */
    readonly remainingMs?: number,
  ) {
    super(message);
    this.name = "PracticeSourceError";
  }
}

/** 까닭마다 사무적인 한 줄(D-08). 모르는 까닭은 서버의 문장을 그대로. */
const LINES: Record<string, string> = {
  EXAM_OPEN: "실전 중인 문항입니다. 실전이 끝난 뒤에 연습할 수 있습니다.",
  HOMEWORK_FIRST:
    "같은 문항이 든 다른 과제가 남아 있습니다. 그 과제에서 먼저 풀어 주세요.",
  EXAM_RUNNING: "하던 실전이 있습니다. 그 실전이 끝난 뒤에 시작할 수 있습니다.",
  LATE_CLOSED: "기한이 지난 과제입니다. 과제는 그날부터 7일까지 받습니다.",
  // 학생은 배정된 숙제만(원장님 2026-12-22) — 숙제 밖의 판 · 실전 시작은 서버가 403
  HOMEWORK_ONLY: "선생님이 배정한 과제만 할 수 있습니다.",
  NOT_TODAY: "오늘 과제에 없는 문항입니다.",
  MOVED_ON: "시간이 지나 다음 문항으로 넘어갔습니다.",
  FINISHED: "끝난 실전입니다.",
  NOT_YET: "답을 고르거나 음성이 끝나고 10초가 지나야 넘어갑니다.",
  CONFLICT: "다른 화면에서 바뀌었습니다. 다시 불러왔습니다.",
  NOT_ALL_HEARD: "모든 문장을 다 들어야 문제로 돌아갈 수 있습니다.",
  UNAVAILABLE: "듣기평가 연습을 아직 쓸 수 없습니다.",
  NOT_FOUND: "듣기평가 연습을 찾을 수 없습니다.",
};

export function practiceErrorLine(error: unknown): string {
  if (error instanceof PracticeSourceError)
    return LINES[error.code] ?? error.message;
  return "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
}

/**
 * 다시 보낼 만한 실패인가 — 응답이 없었다(망 · `fetch` 의 TypeError) · 서버 오류(5xx). 거절(4xx)은 다시 보내도 같다.
 * 원장님 규칙(«heard 전송 실패는 다시 보낸다»)을 전송 전부로(검토 F1 ~ F5).
 */
export function transientFailure(reason: unknown): boolean {
  if (reason instanceof PracticeSourceError) return reason.status >= 500;
  return true;
}

/** 다시 보내기의 물러남 — 1초 · 2초 · 4초, 그래도 안 되면 그 자리의 알림 + [다시 보내기] */
export const RESEND_DELAYS_MS: readonly number[] = [1_000, 2_000, 4_000];

/**
 * 학생 사건에는 멱등 열쇠가 따로 없다 — 판 번호(revision)가 그 몫이다. 같은 판 번호로 다시 보냈는데 `CONFLICT` 면
 * 앞 전송이 실은 들어가고 응답만 잃었을 수 있어, 다시 읽은 판에 그 사건이 들어갔는지 본다(`landed`).
 */
export const isConflict = (reason: unknown) =>
  reason instanceof PracticeSourceError && reason.code === "CONFLICT";

/** 음원을 못 틀었을 때의 한 줄과 [다시 듣기]를 둘지 — 까닭은 `PracticeSource.mediaProblem` */
export function mediaFailureLine(problem: PracticeSourceError | null): {
  line: string;
  retry: boolean;
} {
  if (!problem || problem.status >= 500)
    return { line: "음원을 받지 못했습니다.", retry: true };
  if (problem.code === "ALREADY_PLAYED")
    return { line: "이 문항의 대화는 다시 들을 수 없습니다.", retry: false };
  if (problem.status === 404)
    return { line: "음원을 찾을 수 없습니다.", retry: false };
  return { line: practiceErrorLine(problem), retry: false };
}

/** 소리가 밖에서 멈췄다(이어폰 빼기 · 잠금 화면 — 2차 F2-1) */
export const PAUSED_LINE = "소리가 멈췄습니다.";

/**
 * 재생 실패를 화면의 말로 — 누름 밖에서 막혔으면 `blocked`(화면은 «듣기 시작»), 음원 오류면 원천에 그 주소의 까닭을
 * 묻고(404 · 409), 받기가 끊겼으면 «받지 못했습니다» + 다시(검토 B2). 밖에서 멈췄으면 `paused`(듣기는 [이어 듣기] ·
 * 실전은 다시 틀지 않는다 — 2차 F2-1).
 */
export async function playFailure(
  source: PracticeSource,
  reason: unknown,
): Promise<
  | { blocked: true }
  | { blocked: false; paused: boolean; line: string; retry: boolean }
> {
  if (!(reason instanceof SegmentPlayError) || reason.kind === "blocked")
    return { blocked: true };
  if (reason.kind === "paused")
    return { blocked: false, paused: true, line: PAUSED_LINE, retry: true };
  let problem: PracticeSourceError | null = null;
  if (reason.kind === "error")
    problem = await source.mediaProblem(reason.url).catch(() => null);
  return { blocked: false, paused: false, ...mediaFailureLine(problem) };
}

/** 끝내 못 보낸 사건 — 다시 보내 볼 만하면(망 · 5xx · 이름 · 엇갈림) 그 자리의 한 줄 + [다시 보내기], 거절이면 그 까닭만 */
export function sendFailure(
  reason: unknown,
  line: string,
  again: () => void,
): { line: string; again?: () => void } {
  const retryable =
    transientFailure(reason) ||
    (reason instanceof PracticeSourceError &&
      (reason.code === "TOO_EARLY" || reason.code === "CONFLICT"));
  return retryable ? { line, again } : { line: practiceErrorLine(reason) };
}
