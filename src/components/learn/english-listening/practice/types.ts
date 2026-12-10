/**
 * 듣기평가 연습(D-166) — 학생 화면이 받는 꼴. 서버의 `PracticeRunView` · `PracticeExamView`
 * (`src/lib/english/listening/practice/view.ts`)와 같은 모양을 여기 다시 적는다.
 *
 * 🔴 다시 적는 까닭: 학생 화면(`src/components/learn/**` · `src/app/learn/**`)은 영어 울타리의 금지 뿌리라
 *    `src/lib/english/**` 를 type 으로도 부를 수 없다(`englishFence.test.ts`). 모양이 어긋나면
 *    `listeningPracticeViewShape.test.ts` 가 타입으로 운다 — 서버 꼴이 이 꼴에 들어가야 한다.
 */
import type {
  ListeningPracticeChoice,
  ListeningPracticeGrade,
  ListeningPracticeImageRef,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";

export type PracticeDictationForm = "basic" | "advanced";
export type PracticePhase =
  "listen" | "question" | "practice" | "dictation" | "done";

export interface PracticeAudio {
  assetId: string;
  startMs: number;
  endMs: number;
}

export type PracticeDictationPart =
  | { kind: "text"; text: string }
  | { kind: "blank"; slot: number; letters: number };

export interface PracticeItemRecord {
  done: boolean;
  firstTryCorrect: boolean | null;
  wrongCount: number;
  sentencePlays: number;
  heardCounts: number[];
  translationUsed: boolean;
  dictationForm: PracticeDictationForm | null;
  dictationScore: number | null;
  dictationPassed: boolean | null;
  dictationFirstScore: number | null;
  dictationFirstPassed: boolean | null;
  dictationAttempts: number;
  elapsedMs: number | null;
}

export interface PracticeDictationResult {
  form: PracticeDictationForm;
  sentences: {
    index: number;
    scored: boolean;
    skipped: boolean;
    correct: boolean;
    slots: boolean[];
    answers: string[];
  }[];
  scoredCount: number;
  correctCount: number;
  score: number;
  passMark: number;
  passed: boolean;
}

export interface PracticeQuestion {
  number: number;
  type: string;
  stemKo: string;
  stemImage?: ListeningPracticeImageRef;
  choices: ListeningPracticeChoice[];
}

export interface PracticeRunView {
  runId: string;
  revision: number;
  setId: string;
  itemId: string;
  homeworkId: string | null;
  homeworkDate: string | null;
  phase: PracticePhase;
  /**
   * 이 판의 받아쓰기 형 — 연습 서버 4차(547c73a84 · feature.md §0-2)부터 늘 있다. 열린 판을 다른 형으로
   * 다시 열면 열린 판의 형이 온다. 합치기 전 서버에는 없어 선택 칸으로 둔다.
   */
  dictationForm?: PracticeDictationForm;
  /**
   * 문장 다시 듣기의 넘어가기 — 판을 시작할 때 적힌 값(숙제 판은 숙제를 만들 때 고른 값 · 혼자 연습은 시험 종류의 기본값,
   * 원장님 2026-12-11). `manual` = 한 문장이 끝나면 멈춤 · `auto` = 0.8초 쉬고 다음 문장. 없으면 `manual`.
   * 연습 서버가 판 응답에 싣는 중이라 이름은 합친 뒤 맞춘다(보고서).
   */
  relistenAdvance?: "manual" | "auto";
  audio: PracticeAudio;
  sentenceTimes: { index: number; startMs: number; endMs: number }[];
  question: PracticeQuestion | null;
  answers: number[];
  wrongCount: number;
  practice: {
    round: number;
    heard: number[];
    translationOn: boolean;
    translationAllowed: boolean;
    sentences: { index: number; speaker: string; en: string; ko?: string }[];
  } | null;
  dictation: {
    form: PracticeDictationForm;
    attempts: number;
    lastScore: number | null;
    passMark: number;
    sheet: {
      index: number;
      speaker: string;
      parts: PracticeDictationPart[];
      answers: string[];
    }[];
  } | null;
  result: {
    correctAnswer: number;
    record: PracticeItemRecord;
    script: { index: number; speaker: string; en: string; ko: string }[];
    dictation: PracticeDictationResult | null;
  } | null;
}

export interface PracticeTally {
  total: number;
  correct: number;
}

export interface PracticeExamView {
  examId: string;
  revision: number;
  setId: string;
  startedAt: string;
  finished: boolean;
  total: number;
  current: number;
  deadline: string | null;
  /** 서버의 시각으로 끝났다(마지막 «다음»을 누르지 않았다) — 4차(§0-7)부터. 합치기 전 서버에는 없다 */
  timeUp?: boolean;
  item:
    | (PracticeQuestion & {
        audio: PracticeAudio;
        choice: number | null;
        played: boolean;
        audioEnded: boolean;
      })
    | null;
  grade: {
    total: number;
    correct: number;
    unanswered: number;
    score: number;
    byType: Record<string, PracticeTally>;
    items: {
      itemId: string;
      type: string;
      choice: number | null;
      correct: boolean;
    }[];
    answers: Record<string, number>;
  } | null;
  wrong: { itemId: string; number: number; type: string }[] | null;
}

/** 회차 목록의 한 줄 — `GET sets` 의 꼴에 화면이 아는 기록을 얹을 수 있다(서버는 아직 기록을 안 준다). */
export interface PracticeSetSummary {
  setId: string;
  grade: ListeningPracticeGrade;
  year: number;
  round: number;
  kind: ListeningPracticeSetKind;
  items: number;
  /** 이 학생의 혼자 연습 기록 — 모르면 null(화면은 «–») */
  progress?: PracticeSetProgress | null;
}

export interface PracticeSetProgress {
  /** 끝낸 문항 가운데 한 번에 맞힌 수 */
  firstTry: number;
  /** 끝낸 문항 수 */
  done: number;
  /** 처음 받아쓰기 점수의 평균(받아쓰기 한 문항이 없으면 null) */
  dictationAverage: number | null;
  /** 이어 할 문항 번호(다 끝냈거나 시작 전이면 null) */
  resumeNumber: number | null;
}

/** 회차 안 문항 — 한 문항 흐름의 차례 */
export interface PracticeSetItem {
  itemId: string;
  number: number;
  type: string;
}

export interface PracticeTodayItem {
  setId: string;
  itemId: string;
  grade: ListeningPracticeGrade | null;
  year: number | null;
  round: number | null;
  kind: ListeningPracticeSetKind | null;
  number: number | null;
  type: string | null;
  runId: string | null;
  status: "todo" | "doing" | "done";
}

export interface PracticeTodayHomework {
  homeworkId: string;
  policy: {
    dictationScope: "none" | "all" | "wrongOnly";
    dictationForm: PracticeDictationForm;
    passMark: number;
    retryBelowPass: boolean;
  };
  items: PracticeTodayItem[];
  late: { date: string; items: PracticeTodayItem[] }[];
}

export interface PracticeToday {
  date: string;
  homeworks: PracticeTodayHomework[];
}

export type PracticeRunEvent =
  | { type: "listened" }
  | { type: "answer"; choice: number }
  | { type: "heard"; sentence: number }
  | { type: "translation"; on: boolean }
  | { type: "retry" }
  | {
      type: "dictation";
      form: PracticeDictationForm;
      sentences: { index: number; answers?: string[]; skipped?: boolean }[];
    };

export type PracticeExamEvent =
  | { type: "played"; index: number }
  | { type: "audioEnded"; index: number }
  | { type: "answer"; index: number; choice: number }
  | { type: "next"; index: number };

export interface PracticeRunStart {
  setId: string;
  itemId: string;
  homeworkId?: string;
  homeworkDate?: string;
  dictationForm?: PracticeDictationForm;
  fromExamId?: string;
}

/**
 * 학생 회차 기록 — `GET records[?setId=]`(연습 서버 4차 · 계약 `PracticeStudentRecords`). 회차 목록의
 * «한 번에 맞힌 수»와 이어 하기가 이것을 읽는다. 판이나 실전이 하나라도 있는 회차만 온다.
 */
export interface PracticeStudentRecords {
  rounds: {
    setId: string;
    grade: string;
    year: number;
    round: number;
    kind: string;
    total: number;
    done: number;
    firstTryCorrect: number;
    dictationAverage: number | null;
    sentencePlays: number;
    byType: Record<
      string,
      { total: number; done: number; firstTryCorrect: number }
    >;
  }[];
}
