/**
 * 수학 학습실의 공용 타입 (05 §8.27).
 *
 * 학습실은 «배운 개념을 다시 꺼내 보는 연습»이다. 여기서 나온 맞음 · 틀림은 **그 판의 기록으로만** 남는다 —
 * 장기 복습 일정(FSRS) · 별 · 하루 칸을 건드리지 않는다(`AGENTS.md` «Student SRS redesign»).
 * 이 폴더의 계산은 전부 순수 함수다(씨앗이 같으면 같은 판) — 화면 없이 시험한다.
 */
export const ARCADE_GAME_IDS = [
  "truth",
  "chosung",
  "board",
  "example",
  "drill",
  "rain",
  "nextLine",
  "crush",
] as const;
export type ArcadeGameId = (typeof ARCADE_GAME_IDS)[number];

/** 오락실의 두 분류(원장님 2026-12-23) — 목록이 이 차례로 나눠 보인다. */
export const ARCADE_CATEGORIES = [
  { id: "concept", label: "개념" },
  { id: "calc", label: "연산" },
] as const;
export type ArcadeCategoryId = (typeof ARCADE_CATEGORIES)[number]["id"];

export type ArcadeGameInfo = {
  category: ArcadeCategoryId;
  /** 시안의 안 이름 — 문서와 맞대 볼 때만 쓴다. 화면에는 찍지 않는다. */
  letter: "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
  name: string;
  /** 목록의 한 줄 — 한 판의 크기. */
  line: string;
  /** 목록 표지의 기호(흰 면 위 진한 글자 — 어느 테마에서나 같은 게임을 찾게, 합의 2차). */
  mark: string;
  /** 점수의 단위 — «8 / 10 문장». */
  unit: string;
};

export const ARCADE_GAMES: Readonly<Record<ArcadeGameId, ArcadeGameInfo>> = {
  truth: {
    category: "concept",
    letter: "A",
    name: "참·거짓 가리기",
    line: "개념 문장 10개",
    mark: "○×",
    unit: "문장",
  },
  chosung: {
    category: "concept",
    letter: "B",
    name: "초성 빈칸",
    line: "개념 낱말 10개",
    mark: "ㅅㄱ",
    unit: "낱말",
  },
  board: {
    category: "concept",
    letter: "C",
    name: "복습판 뒤집기",
    line: "3×3 · 4×4 · 5×5 빙고",
    mark: "▦",
    unit: "칸",
  },
  example: {
    category: "concept",
    letter: "H",
    name: "예·반례 쓰기",
    line: "조건에 맞는 수 쓰기",
    mark: "예?",
    unit: "문제",
  },
  drill: {
    category: "calc",
    letter: "G",
    name: "유형 계산",
    line: "단원 유형 10문제 · 시간 제한 없음",
    mark: "½π",
    unit: "문제",
  },
  rain: {
    category: "calc",
    letter: "D",
    name: "연산 산성비",
    line: "계산 60초",
    mark: "9×6",
    unit: "방울",
  },
  nextLine: {
    category: "concept",
    letter: "E",
    name: "다음 줄 고르기",
    line: "풀이 3문제",
    mark: "x=",
    unit: "줄",
  },
  crush: {
    category: "calc",
    letter: "F",
    name: "계산 블록 깨기",
    line: "계산 3분",
    mark: "▥",
    unit: "블록",
  },
};

/** 첫 답의 결과 — 눈금 줄과 한 판 끝이 같은 값을 쓴다(합의 2차: 결과 수 · 칸 · 최장 연속은 같은 판의 첫 답에서). */
export type ArcadeMark = "right" | "wrong" | "pass";

/** A 의 재료 — 개념 백지 은행의 ○× 한 줄. 글에는 `$…$` 수식이 섞여 있다(화면이 `MathText` 로 그린다). */
export type ArcadeTruthItem = {
  id: string;
  /** «개념» 딱지 — 소단원 이름(번호 뗀 것). */
  label: string;
  statement: string;
  answer: boolean;
  why: string;
};

/** B 의 재료 — 개념 백지 은행의 빈칸 문장에서 «한글 낱말» 빈칸 하나. 나머지 빈칸은 답으로 채워 둔다. */
export type ArcadeClozeItem = {
  id: string;
  /** 답을 품지 않는 딱지 — 소단원 이름, 그것이 답을 품으면 대단원 이름, 그것도 품으면 빈 글. */
  label: string;
  before: string;
  after: string;
  /** 대표 답(한글 2 ~ 7자 · 띄어쓰기 없음) — 초성은 이 낱말에서 뽑는다. */
  answer: string;
  /** 인정하는 답 전부(대표 답 포함). */
  accepted: string[];
};

/** 대단원 하나치의 재료 — 서버가 은행에서 뽑아 화면으로 보낸다(은행 전체를 브라우저에 싣지 않는다). */
/** 예·반례 문항이 묻는 개념 — 은행의 용어와 뜻 문장. */
export type ArcadeConcept = { term: string; text: string };

export type ArcadePool = {
  /** `ARCADE_EXAMPLES` 와 같은 차례. 초등 단원에는 없다. */
  exampleConcepts?: (ArcadeConcept | null)[];
  /** `학년::대단원` — 예: `초5::1-2 약수와 배수`. */
  chapterKey: string;
  grade: string;
  /** 번호 뗀 대단원 이름 — 예: `약수와 배수`. */
  chapterTitle: string;
  truth: ArcadeTruthItem[];
  cloze: ArcadeClozeItem[];
};

/**
 * C 의 재료 — 탐험 카드 한 장(`definition-content.ts` 의 `CourseCard` 에서 필요한 칸만).
 * 보기는 사람이 쓴 낱말 넷 그대로다(`words` = 맞는 낱말 둘 + 틀린 낱말 둘) — 기계로 뽑지 않는다(합의 2차).
 */
export type ArcadeBoardCard = {
  id: string;
  name: string;
  /** 빈칸 둘을 낀 뜻 문장의 조각 셋 — `pieces[0] + words[0] + pieces[1] + words[1] + pieces[2]`. */
  pieces: [string, string, string];
  words: [string, string, string, string];
  trap: string;
  truth: boolean;
  explanation: string;
};

/** 한 판 끝의 «틀린 것» 한 줄. */
export type ArcadeWrongItem = {
  id: string;
  /** 유형 · 소단원 이름과 그림 — 있는 게임만. */
  label?: string;
  svg?: string;
  prompt: string;
  mine: string;
  correct: string;
  why: string;
};

/** 한 판 끝 — 다섯 게임이 같은 꼴로 낸다. */
export type ArcadeSummary = {
  game: Exclude<ArcadeGameId, "crush">;
  /** 첫 답으로 맞힌 수. */
  score: number;
  /** 문항 수. D 는 시간으로 끝나므로 «내려온 방울 수». */
  total: number;
  bestStreak: number;
  elapsedMs: number;
  /** 첫 답의 결과를 답한 차례대로 — 눈금 줄. D 는 방울이 많아 비운다. */
  marks: ArcadeMark[];
  wrong: ArcadeWrongItem[];
  /** 게임마다의 덧붙임 — C «줄 완성 3줄» · D «틀림 2 · 놓침 1». */
  extras: { label: string; value: string }[];
  /** 틀린 것만 다시 하는 판인가 — 기록에 넣지 않는다. */
  retryOnly: boolean;
  /** 유형마다의 첫 답 — «다시 볼 유형»을 세는 게임만. */
  results?: { kind: string; label: string; right: boolean }[];
};
