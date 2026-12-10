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
  PracticeRunEvent,
  PracticeRunStart,
  PracticeRunView,
  PracticeSetItem,
  PracticeSetSummary,
  PracticeToday,
} from "./types";
import type { ListeningPracticeGrade } from "@/contracts/listeningPractice.contract";

export interface PracticeSource {
  sets(): Promise<PracticeSetSummary[]>;
  /** 회차 안 문항의 차례 — 모르면 null(그때는 문항 수만큼 번호로 짐작하지 않고 서버에 맡긴다) */
  setItems(setId: string): Promise<PracticeSetItem[] | null>;
  today(): Promise<PracticeToday>;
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
  getExam(examId: string): Promise<PracticeExamView>;
  examEvent(
    examId: string,
    revision: number,
    event: PracticeExamEvent,
  ): Promise<PracticeExamView>;
  /** 회차 음원 전체의 주소 — 문항 · 문장 구간은 시각으로 고른다 */
  setAudioUrl(setId: string, assetId: string): string;
  imageUrl(setId: string, key: string): string;
  /** 실전 지금 문항의 소리 — 주소와 그 안의 구간(운영은 문항만 든 음원이라 0 ~ 길이) */
  examClip(exam: PracticeExamView): PracticeAudioClip | null;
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
  EXAM_OPEN: "실전 중인 회차입니다. 실전이 끝난 뒤에 연습할 수 있습니다.",
  HOMEWORK_FIRST:
    "숙제로 받은 문항이 있는 회차입니다. 숙제에서 먼저 풀어 주세요.",
  LATE_CLOSED: "기한이 지난 숙제입니다. 숙제는 그날부터 7일까지 받습니다.",
  NOT_TODAY: "오늘 숙제에 없는 문항입니다.",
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
