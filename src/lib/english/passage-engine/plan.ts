/**
 * 지문 엔진의 배정표 — 학년과 묶음 번호를 주면 늘 같은 54문항의 표가 나온다. 번호를 올리면 새 표가 끝없이 이어진다.
 *
 * 분야 · 글의 종류 · 정답 자리 · 익힐 낱말과 숙어를 **짓기 전에** 정한다. 모델에게 맡기면 쏠린다(듣기 은행에서 겪음).
 * 비율과 길이의 근거는 `docs/planning/english-external-passage-trends-20261224.md` §4 · §5, 낱말 · 숙어 · 문법은
 * `docs/planning/english-essential-language-20261224.md`.
 */
import type { ENGLISH_ITEM_THEMES } from "@/contracts/englishItem.contract";
import { CURRICULUM_COMMON, CURRICULUM_OTHER } from "../text/basicWords";
import curriculumGrammar from "./data/curriculumGrammar.json";
import examWords from "./data/examWords.json";
import idioms from "./data/idioms.json";
import {
  grammarTopics,
  isOpen,
  type PassageGrade,
  type PassageLevel,
  type PassageType,
} from "./types";

type Theme = keyof typeof ENGLISH_ITEM_THEMES;

/** 분야 열셋 — [이름, 고1 · 고2 · 고3 논설 지문에서 차지한 %, 듣기와 같이 쓰는 소재 16 가운데 하나] */
export const PASSAGE_FIELDS = {
  psychology: ["심리 · 행동 · 뇌", [30, 28, 16], "humanities"],
  living: ["동식물 · 진화", [9, 9, 14], "nature"],
  economy: ["경제 · 경영 · 직장", [6, 15, 11], "society"],
  digital: ["디지털 · 미디어 · 기술", [7, 13, 8], "science"],
  history: ["역사 · 문화 · 인류", [6, 7, 9], "history"],
  arts: ["예술 · 문학 · 건축", [4, 6, 11], "arts"],
  society: ["사회 · 정치 · 법 · 도시", [4, 6, 7], "society"],
  thought: ["철학 · 언어 · 논리", [11, 4, 3], "humanities"],
  education: ["교육 · 양육", [6, 2, 7], "school"],
  life: ["삶의 태도 · 소통", [7, 4, 3], "social"],
  physical: ["수학 · 물리 · 천문 · 공학", [6, 2, 6], "science"],
  environment: ["환경 · 에너지", [4, 4, 3], "environment"],
  health: ["건강 · 의학", [2, 2, 2], "health"],
} as const satisfies Record<
  string,
  readonly [string, readonly [number, number, number], Theme]
>;
export type PassageField = keyof typeof PASSAGE_FIELDS;
const FIELD_KEYS = Object.keys(PASSAGE_FIELDS) as PassageField[];
const GRADE_COLUMN: Record<PassageGrade, 0 | 1 | 2> = {
  고1: 0,
  고2: 1,
  고3: 2,
};

export type PassageTextType =
  "expository" | "letter" | "narrative" | "notice" | "chart" | "dialogue";
/** `single` 한 문항 · `together` 늘 같이 내는 장문 · `pool` 골라서 내는 내신 묶음 */
export type PassageGrouping = "single" | "together" | "pool";

export interface QuestionSlot {
  /** 글 안의 번호 — 글 속 표시 `[[q.…]]` 의 q */
  q: number;
  type: PassageType;
  level: PassageLevel;
  /** 정답 자리 1 ~ 5. 서술형은 0 */
  answer: number;
}
export interface UnitSlot {
  /** «고1-1-07» */
  id: string;
  grade: PassageGrade;
  batch: number;
  number: number;
  grouping: PassageGrouping;
  textCount: 1 | 2;
  textType: PassageTextType;
  /** 논설이 아니면 null */
  field: PassageField | null;
  theme: Theme;
  /** 원문의 낱말 수(두 글이면 한 편마다) */
  words: readonly [number, number];
  /** 익힐 것의 후보 — 어울리는 것만 쓴다 */
  targetWords: string[];
  targetPhrases: string[];
  grammarTopic: string;
  /** 글에 사람이 나오면 쓸 이름 — 여자 둘, 남자 둘. 맡겨 두면 한 이름으로 쏠린다(첫 묶음 38편에서 Mina 12편). */
  names: string[];
  /** 설명문의 첫머리 — 맡겨 두면 «이름 있는 사람의 짧은 일화»로 몰린다. 다른 글은 null */
  opening: string | null;
  questions: QuestionSlot[];
}

type Length = readonly [number, number];
/** 학년마다의 길이. 고1 · 고3 은 잰 값에서, 고2 는 그 사이(재지 않았다). */
const LENGTHS: Record<
  PassageGrade,
  Record<"essay" | "short" | "title" | "story" | "pool" | "pair", Length>
> = {
  고1: {
    essay: [115, 170],
    short: [95, 150],
    title: [220, 290],
    story: [265, 345],
    pool: [150, 215],
    pair: [95, 140],
  },
  고2: {
    essay: [125, 185],
    short: [100, 160],
    title: [230, 300],
    story: [285, 365],
    pool: [165, 230],
    pair: [105, 150],
  },
  고3: {
    essay: [135, 200],
    short: [110, 170],
    title: [235, 310],
    story: [310, 385],
    pool: [180, 245],
    pair: [115, 160],
  },
};

interface Template {
  grouping?: PassageGrouping;
  textCount?: 2;
  textType?: PassageTextType;
  length?: keyof (typeof LENGTHS)["고1"];
  questions: [PassageType, PassageLevel][];
}
const single = (
  type: PassageType,
  levels: PassageLevel[],
  more: Omit<Template, "questions"> = {},
): Template[] =>
  levels.map((level) => ({ ...more, questions: [[type, level]] }));
const LMH: PassageLevel[] = ["low", "mid", "high"];

/**
 * 한 묶음 — 모의고사형 열여섯 유형 × 하 · 중 · 상 48문항에 서술형 넷 · 대화 둘. 글로는 단독 32 · 장문 넷 · 내신 묶음 둘.
 * 지칭 추론은 장문과 내신 묶음에서만 나온다.
 */
export const BATCH: Template[] = [
  ...single("purpose", LMH, { textType: "letter", length: "short" }),
  ...single("mood", LMH, { textType: "narrative", length: "short" }),
  ...single("gist", ["low", "high"]),
  ...single("topic", ["low", "high"]),
  ...single("title", ["high"]),
  ...single("implication", ["mid", "high"]),
  ...single("detail", ["low"], { textType: "notice", length: "short" }),
  ...single("chart", LMH, { textType: "chart", length: "short" }),
  ...single("grammar", ["mid", "high"]),
  ...single("blank", ["low", "high"]),
  ...single("irrelevant", LMH),
  ...single("order", ["high"]),
  ...single("insertion", ["low", "high"]),
  ...single("summary", LMH),
  ...single("dialogue_blank", ["mid"], {
    textType: "dialogue",
    length: "short",
  }),
  ...single("dialogue_odd", ["high"], {
    textType: "dialogue",
    length: "short",
  }),
  {
    grouping: "together",
    length: "title",
    questions: [
      ["title", "low"],
      ["vocabulary", "mid"],
    ],
  },
  {
    grouping: "together",
    length: "title",
    questions: [
      ["title", "mid"],
      ["vocabulary", "high"],
    ],
  },
  {
    grouping: "together",
    textType: "narrative",
    length: "story",
    questions: [
      ["order", "low"],
      ["reference", "low"],
      ["detail", "mid"],
    ],
  },
  {
    grouping: "together",
    textType: "narrative",
    length: "story",
    questions: [
      ["order", "mid"],
      ["reference", "mid"],
      ["detail", "high"],
    ],
  },
  {
    grouping: "pool",
    length: "pool",
    questions: [
      ["topic", "mid"],
      ["grammar", "low"],
      ["vocabulary", "low"],
      ["blank", "mid"],
      ["write_condition", "high"],
      ["word_form", "mid"],
    ],
  },
  {
    grouping: "pool",
    textCount: 2,
    length: "pair",
    questions: [
      ["gist", "mid"],
      ["implication", "low"],
      ["reference", "high"],
      ["insertion", "mid"],
      ["summary_writing", "high"],
      ["word_order", "mid"],
    ],
  },
];
export const BATCH_QUESTIONS = BATCH.reduce(
  (sum, { questions }) => sum + questions.length,
  0,
);

/** 논설이 아닌 글의 소재 — 묶음마다 자리를 옮겨 돈다. */
const THEMES: Record<Exclude<PassageTextType, "expository">, Theme[]> = {
  letter: ["school", "career", "culture", "environment", "leisure", "social"],
  narrative: ["daily", "leisure", "social", "nature", "career", "arts"],
  notice: ["culture", "environment", "leisure", "school", "science"],
  chart: ["society", "health", "leisure", "science", "food_shopping"],
  dialogue: ["school", "daily", "leisure", "food_shopping", "health"],
};

/** 씨앗 있는 난수(mulberry32) */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 끝없는 차례에서 `from` 번째부터 `count` 개 — 목록을 다 쓰면 다시 섞어 처음부터. */
function stretch<T>(
  list: readonly T[],
  seed: number,
  from: number,
  count: number,
): T[] {
  const out: T[] = [];
  for (let at = from; out.length < count; at++) {
    const lap = Math.floor(at / list.length);
    const start = at % list.length;
    const order = shuffled(list, seeded(seed + lap * 7919));
    const take = order.slice(start, start + count - out.length);
    out.push(...take);
    at += take.length - 1;
  }
  return out;
}

/** 비율대로 도는 끝없는 분야의 차례 — 늘 가장 모자란 분야가 다음이다. */
function fieldRun(grade: PassageGrade, from: number, count: number) {
  const weights = FIELD_KEYS.map(
    (key) => PASSAGE_FIELDS[key][1][GRADE_COLUMN[grade]],
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const used = weights.map(() => 0);
  const out: PassageField[] = [];
  for (let i = 0; i < from + count; i++) {
    const lack = weights.map(
      (weight, k) => ((i + 1) * weight) / total - used[k],
    );
    const pick = lack.indexOf(Math.max(...lack));
    used[pick]++;
    if (i >= from) out.push(FIELD_KEYS[pick]);
  }
  return out;
}

/** 익힐 낱말로 주지 않는 말 — 목록에는 있으나 일부러 심을 까닭이 없는 기능어 · 너무 쉬운 말, 교재에 어울리지 않는 말 */
const NOT_TO_PLANT = new Set(
  (
    "among apart aside each else even ever few forth just lay let list main maybe mean nor none odd off once other ought own pair per " +
    "since shall should such than then thus till toe until upon via which while whole will within without would yet zero " +
    "ant bar bay beg bet bin bow bug cop fur jaw log oak pan pot pub rat rob tie tin van beer bomb gun hell kill naked nude sex sew suicide"
  ).split(" "),
);
const wordList = (grade: PassageGrade): string[] =>
  [
    ...new Set([
      ...CURRICULUM_COMMON.split(" "),
      ...(grade === "고1"
        ? []
        : [
            ...CURRICULUM_OTHER.split(" "),
            ...examWords.map(([word]) => word as string),
          ]),
    ]),
  ].filter((word) => !NOT_TO_PLANT.has(word));
export const PHRASES = idioms.map(([phrase]) => phrase as string);
/**
 * 설명문이 들어야 할 읽기 학년(Flesch-Kincaid). 고1 의 바닥 7 은 영진고 고1 시험지 26편(4분위 4.8 · 9.0 · 12.1), 고3 의 10 은
 * 최근 평가원 6회분 44편(10.9 · 12.4 · 13.9)을 같은 자로 잰 값에서 잡았다. 고2 는 그 사이로 둔 값이고 재지 않았다.
 */
export const READING_GRADES: Record<PassageGrade, readonly [number, number]> = {
  고1: [7, 12],
  고2: [8.5, 13],
  고3: [10, 15],
};
const OPENINGS = [
  "흔히 믿는 생각을 한 문장으로 말하고 바로 의심한다",
  "눈앞의 장면이나 물건 하나를 이름 없이 그린다(사람 이름을 쓰지 않는다)",
  "하려는 말의 앞쪽 절반을 일반 진술로 곧장 말한다",
  "이름 있는 한 사람의 짧은 일로 연다",
  "서로 달라 보이는 두 가지를 나란히 놓는다",
  "뜻밖의 사실 하나를 말한다(널리 알려져 틀릴 일이 없는 것)",
  "독자가 스스로 답해 볼 물음 하나를 던진다",
];
const WOMEN =
  "Clara Priya Hana Lucy Zoe Amara Elena Ruth Yuna Ivy Leila Tessa Grace Mei Sofia Jade Nadia Holly Ingrid Paula Seoyeon Bella Carmen Dahye Esther Freya Gina Harin Iris Julia Kate Lena Megan Naomi Olive Rosa Sunny Talia Vera Wendy".split(
    " ",
  );
const MEN =
  "Omar Jake Theo Minho Carlos Felix Ravi Simon Jisoo Marcus Eric Hugo Tomas Ben Kofi Aaron Dylan Henry Junho Oscar Peter Samir Victor Walter Adam Brian Caleb Dohyun Ethan Frank George Ian Jonas Kevin Luis Martin Noah Paul Seojun Tariq".split(
    " ",
  );
const NAMES_PER_UNIT = 2;
const WORDS_PER_UNIT = 14;
const PHRASES_PER_UNIT = 6;

const seedOf = (grade: PassageGrade, salt: number) =>
  2027 + PASSAGE_GRADE_SEED[grade] * 1009 + salt * 104729;
const PASSAGE_GRADE_SEED: Record<PassageGrade, number> = {
  고1: 1,
  고2: 2,
  고3: 3,
};

/** 배정표 한 묶음. `batch` 는 1부터. */
export function planBatch(grade: PassageGrade, batch: number): UnitSlot[] {
  if (!Number.isInteger(batch) || batch < 1)
    throw new Error("묶음 번호는 1 이상의 정수입니다.");
  const lap = batch - 1;
  const random = seeded(seedOf(grade, 0) + batch * 15485863);
  const essays = BATCH.filter(({ textType }) => !textType).length;
  const fields = shuffled(fieldRun(grade, lap * essays, essays), random);
  const choices =
    BATCH_QUESTIONS -
    BATCH.flatMap(({ questions }) => questions).filter(([type]) => isOpen(type))
      .length;
  const answers = shuffled(
    Array.from({ length: choices }, (_, i) => (i % 5) + 1),
    random,
  );
  const words = wordList(grade);
  const topics = grammarTopics(grade);
  const turn = new Map<PassageTextType, number>();
  return BATCH.map((template, index) => {
    const textType = template.textType ?? "expository";
    const nth = turn.get(textType) ?? 0;
    turn.set(textType, nth + 1);
    const field = textType === "expository" ? fields.pop()! : null;
    const at = lap * BATCH.length + index;
    const list = textType === "expository" ? null : THEMES[textType];
    const perBatch = BATCH.filter(
      (t) => (t.textType ?? "expository") === textType,
    ).length;
    return {
      id: `${grade}-${batch}-${String(index + 1).padStart(2, "0")}`,
      grade,
      batch,
      number: index + 1,
      grouping: template.grouping ?? "single",
      textCount: template.textCount ?? 1,
      textType,
      field,
      theme: field
        ? PASSAGE_FIELDS[field][2]
        : list![(lap * perBatch + nth) % list!.length],
      words: LENGTHS[grade][template.length ?? "essay"],
      targetWords: stretch(
        words,
        seedOf(grade, 1),
        at * WORDS_PER_UNIT,
        WORDS_PER_UNIT,
      ),
      targetPhrases: stretch(
        PHRASES,
        seedOf(grade, 2),
        at * PHRASES_PER_UNIT,
        PHRASES_PER_UNIT,
      ),
      grammarTopic: topics[at % topics.length],
      names: [WOMEN, MEN].flatMap((list, i) =>
        stretch(
          list,
          seedOf(grade, 3 + i),
          at * NAMES_PER_UNIT,
          NAMES_PER_UNIT,
        ),
      ),
      opening:
        textType === "expository"
          ? OPENINGS[(lap * perBatch + nth) % OPENINGS.length]
          : null,
      questions: template.questions.map(([type, level], i) => ({
        q: i + 1,
        type,
        level,
        answer: isOpen(type) ? 0 : answers.pop()!,
      })),
    };
  });
}

/** 단원 → 교육과정 별표 4 의 범주 번호. 보기 문장을 쓰는 이에게 준다. */
const GRAMMAR_CATEGORIES: Record<string, readonly number[]> = {
  "가정법 과거, 과거완료": [25],
  분사구문: [32],
  명사절: [39, 23],
  부사절: [24, 28],
  "형용사절 (관계대명사 심화)": [30],
  관계부사: [30],
  "강조, 도치": [37, 35],
  "시제 일치·완료시제 심화": [9, 22],
  "복합 관계사": [30],
  "가정법 도치": [25],
  병렬구조: [27],
  "준동사 종합": [16, 18, 32],
  "복합 구문": [39, 30],
};
/** 그 단원의 교육과정 보기 문장 — 고등학교에서 시작하라고 한 것을 앞에. */
export function grammarExamples(topic: string): string[] {
  const numbers = GRAMMAR_CATEGORIES[topic];
  if (!numbers) throw new Error(`교육과정 범주가 없는 단원: ${topic}`);
  const rank = { high: 0, middle: 1, elementary: 2 } as Record<string, number>;
  return numbers
    .flatMap((no) => curriculumGrammar.find((row) => row.no === no)!.examples)
    .map(([text, level]) => ({ text: text!, at: rank[level ?? ""] ?? 1 }))
    .sort((a, b) => a.at - b.at)
    .slice(0, 6)
    .map(({ text }) => text);
}
