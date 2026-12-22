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
import type { PracticeHomeworkExamDay } from "@/contracts/listeningPracticeHttp.contract";
import type {
  PracticeBlock,
  PracticeFlowSteps,
  PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";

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
  /** 응답을 지은 서버 시각(연습 서버 §0 48) — 판 화면은 마감이 없어 쓰지 않는다 */
  serverNow: string;
  revision: number;
  setId: string;
  /** 이 판이 연 세트의 판 — 그림 주소에 싣는다(세트 저장소 2차 b9f542cb7 · store.md §14.1 · 서버가 늘 싣는다) */
  setVersion: number;
  itemId: string;
  homeworkId: string | null;
  homeworkDate: string | null;
  phase: PracticePhase;
  /** 수정안 판(원장님 2026-12-14 — 시연 «수정안» 줄) · 듣는 동안 문제를 같이 그린다 */
  revised?: true;
  /**
   * 문제풀이 단계가 있는 과제의 판만(원장님 2026-12-22) — 선생님이 놓은 칸의 차례로 간다. 화면은 지금 칸(`block`)대로 그리고, 틀림
   * 안내 · 다시 듣기 · 해설 칸은 `next` 사건으로 마친다. 정답 · 대본은 해설 칸에 왔을 때만 온다.
   */
  steps?: {
    /** 듣는 동안 문제를 같이 보이나 */
    listen: "together" | "after";
    /** 칸에 들어온 횟수 — 같은 종류의 칸이 이어져도 «새 칸»임을 안다 */
    turn: number;
    /** 지금 칸 — 듣기 · 문제와 문항 끝이면 null */
    block: PracticeBlock | null;
    /** 이 칸을 마치면 갈 칸의 종류(없으면 «end») — 답에 따라 갈리는 칸이면 null */
    next: PracticeBlock["kind"] | "end" | null;
    explain: {
      correctAnswer: number;
      script: { index: number; speaker: string; en: string; ko: string }[];
    } | null;
  };
  /** 이 판의 받아쓰기 형 — 열린 판을 다른 형으로 다시 열면 열린 판의 형이 온다(연습 서버 4차 · feature.md §0-2) */
  dictationForm: PracticeDictationForm;
  /**
   * 문장 다시 듣기의 넘어가기 — 판을 시작할 때 적힌 값(숙제 판은 숙제를 만들 때 고른 값 · 혼자 연습은 시험 종류의 기본값,
   * 원장님 2026-12-11). `manual` = 한 문장이 끝나면 멈춤 · `auto` = 0.8초 쉬고 다음 문장. 서버가 늘 싣는다(`view.ts`).
   */
  relistenAdvance: "manual" | "auto";
  audio: PracticeAudio;
  /**
   * 문장마다 시각이 없는 문항(직접 녹음) — 다시 듣기는 음원을 통째로 한 번(`sentenceTimes` 는 음원 구간 하나). 다시 듣기의
   * `sentences` 는 읽기만 하는 대본이다(`view.ts`)
   */
  whole?: true;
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
      /** 해석 — 수정안과, 해석을 켠 받아쓰기 칸만 */
      ko?: string;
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

/** 실전 걸음의 물음 하나 — 걸음은 문항 하나 또는 한 담화를 같이 쓰는 묶음(고2 · 고3 19 · 20번 · 원장님 2026-12-11) */
export interface PracticeExamQuestion extends PracticeQuestion {
  itemId: string;
  /** 문항이 든 세트와 그 판 — 그림 주소에 싣는다(과제의 판은 문항마다 다르다) */
  setId: string;
  setVersion: number;
  choice: number | null;
}

export interface PracticeExamStep {
  /** 걸음의 음원은 한 구간 · 한 번 */
  audio: PracticeAudio;
  played: boolean;
  audioEnded: boolean;
  /** 물음 하나 또는 둘(한 화면에 위아래로) */
  items: PracticeExamQuestion[];
}

export interface PracticeExamView {
  examId: string;
  /**
   * 응답을 지은 서버 시각(연습 서버 §0 48 — 마감을 셈한 시각과 같다 · 409 의 `exam` 에도). 받은 때 기기 시계와의 차를 재
   * 서버 마감 · 경과를 서버 시각으로 견준다(검토 S2).
   */
  serverNow: string;
  revision: number;
  setId: string;
  /** 이 실전이 연 세트의 판(세트 저장소 2차 · 서버가 늘 싣는다) — 그림 주소는 문항의 것(`step.items`)을 쓴다 */
  setVersion: number;
  /** «실전처럼» 낸 과제의 하루 판이면 그 과제 — 혼자 하는 실전에는 칸이 없다 */
  homework?: { homeworkId: string; date: string; passMark: number };
  startedAt: string;
  finished: boolean;
  /** 서버의 시각으로 끝났다(마지막 «다음»을 누르지 않았다) */
  timeUp: boolean;
  /** 문항 수(채점의 분모) */
  total: number;
  /** 걸음 수 */
  steps: number;
  /** 지금 걸음(사건의 `index`) */
  current: number;
  deadline: string | null;
  step: PracticeExamStep | null;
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
  wrong: PracticeWrongItem[] | null;
}

export interface PracticeWrongItem {
  itemId: string;
  setId: string;
  number: number;
  type: string;
  /** 이 과제에서 다시 해 봤다 — 과제의 판만 */
  practiced?: true;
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

/** 회차의 차례 · 이어 할 번호(`GET sets/{id}` — 이어 할 번호는 연습 서버가 싣는 칸 · 검토 F7) */
export interface PracticeSetPlan {
  items: PracticeSetItem[];
  /** 이어 할 문항 번호 — 다 끝냈거나 시작 전이면 null */
  resumeNumber: number | null;
}

/**
 * 회차 하나의 서버 기록(`GET records?setId=` 의 회차 줄 — 계약 `PracticeStudentRecords`) — 회차 끝의 숫자(검토 F8).
 * «한 번에»는 서버가 센 첫 실행의 첫 답(답한 시각 — 혼자 연습 · 실전 · 숙제 가운데 처음). 화면은 다시 세지 않는다.
 */
export interface PracticeRoundRecord {
  setId: string;
  total: number;
  done: number;
  firstTryCorrect: number;
  dictationAverage: number | null;
  sentencePlays: number;
  byType: Record<
    string,
    { total: number; done: number; firstTryCorrect: number }
  >;
  /** 문항 칸(번호 차례 · 연습 서버 feature.md §0 52) — 회차 끝의 아랫줄 · 숙제 회차 끝은 이것으로 */
  items: PracticeRoundItem[];
}

/**
 * 회차 줄의 문항 칸 — `firstTryCorrect` 는 그 문항의 첫 답(아직 없으면 null), 나머지는 그 문항을 마지막으로 끝낸 판(끝낸 판이
 * 없으면 마지막 판)의 것. `elapsedMs` 는 끝나지 않았으면 null.
 */
export interface PracticeRoundItem {
  itemId: string;
  number: number;
  type: string;
  done: boolean;
  firstTryCorrect: boolean | null;
  dictationFirstScore: number | null;
  dictationFirstPassed: boolean | null;
  sentencePlays: number;
  elapsedMs: number | null;
}

export interface PracticeTodayItem {
  setId: string;
  itemId: string;
  grade: ListeningPracticeGrade | null;
  year: number | null;
  round: number | null;
  kind: ListeningPracticeSetKind | null;
  /** 만든 자료의 이름 — 회차가 없다 */
  title?: string;
  number: number | null;
  type: string | null;
  runId: string | null;
  status: "todo" | "doing" | "done";
}

/** «실전처럼» 낸 과제의 그날 판 — 점수 칸은 끝난 뒤에만 */
export interface PracticeTodayExam extends PracticeHomeworkExamDay {
  examId: string;
}

export interface PracticeTodayHomework {
  homeworkId: string;
  /** 푸는 방식 — 없으면 한 문항씩 */
  mode?: PracticeHomeworkMode;
  /** «실전처럼» 낸 과제만 — 오늘의 판(아직 시작하지 않았으면 null) */
  exam?: PracticeTodayExam | null;
  policy: {
    dictationScope: "none" | "all" | "wrongOnly";
    dictationForm: PracticeDictationForm;
    passMark: number;
    retryBelowPass: boolean;
    /** 선생님이 놓은 문제풀이 단계 — 없으면 기본 흐름 */
    steps?: PracticeFlowSteps;
  };
  items: PracticeTodayItem[];
  late: {
    date: string;
    items: PracticeTodayItem[];
    exam?: PracticeTodayExam | null;
  }[];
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
  /** 문제풀이 단계가 있는 판만 — 틀림 안내 · 다시 듣기 · 해설 칸을 마쳤다 */
  | { type: "next" }
  | {
      type: "dictation";
      form: PracticeDictationForm;
      sentences: { index: number; answers?: string[]; skipped?: boolean }[];
    };

export type PracticeExamEvent =
  | { type: "played"; index: number }
  | { type: "audioEnded"; index: number }
  | { type: "answer"; index: number; itemId: string; choice: number }
  | { type: "next"; index: number };

export interface PracticeRunStart {
  setId: string;
  itemId: string;
  homeworkId?: string;
  homeworkDate?: string;
  dictationForm?: PracticeDictationForm;
  /** «틀린 문항 연습하기» — 이어받을 실전. 과제의 판이면 그 과제 · 그날(`homeworkId` · `homeworkDate`)과 같이 보낸다 */
  fromExamId?: string;
  /**
   * 수정안 판으로 연다 — 메모리 원천(시연 · 교사의 «학생 화면»)만 읽는다. 운영 원천은 보내지 않는다 — 학생 판은 서버가
   * 늘 수정안으로 연다(원장님 2026-12-22 · 요청 계약에 이 칸이 없다)
   */
  revised?: boolean;
}
