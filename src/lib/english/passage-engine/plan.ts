/**
 * 지문 엔진의 배정표 — 학년과 묶음 번호를 주면 늘 같은 54문항의 표가 나온다. 번호를 올리면 새 표가 끝없이 이어진다.
 *
 * 분야 · 글의 종류 · 정답 자리 · 익힐 낱말과 숙어를 **짓기 전에** 정한다. 모델에게 맡기면 쏠린다(듣기 은행에서 겪음).
 * 비율과 길이의 근거는 `docs/planning/english-external-passage-trends-20261224.md` §4 · §5, 낱말 · 숙어 · 문법은
 * `docs/planning/english-essential-language-20261224.md`. 중학교의 값은 `middle.ts` 에 있다.
 */
import type { ENGLISH_ITEM_THEMES } from "@/contracts/englishItem.contract";
import { CURRICULUM_COMMON, CURRICULUM_OTHER } from "../text/basicWords";
import curriculumGrammar from "./data/curriculumGrammar.json";
import easyWords from "./data/easyWords.json";
import examWords from "./data/examWords.json";
import highWords from "./data/highWords.json";
import idioms from "./data/idioms.json";
import { PASSAGE_FIELDS, type PassageField } from "./fields";
import {
  MIDDLE_GRAMMAR,
  MIDDLE_LENGTHS,
  MIDDLE_READING,
  middleBatch,
  middleGrammar,
  middleManners,
  middlePhraseList,
  middleWordList,
} from "./middle";
import { NOT_IN_CLASS, NOT_IN_HIGH, NOT_IN_SECOND } from "./notInClass";
import { seeded, shuffled } from "./random";
import { FIRST_ROUND, freshBefore, UNMET } from "./rounds";
import {
  grammarTopics,
  isMiddle,
  isOpen,
  type HighGrade,
  type PassageGrade,
  type PassageLevel,
  type PassageType,
} from "./types";

export { PASSAGE_FIELDS, seeded, shuffled };
export type { PassageField };

type Theme = keyof typeof ENGLISH_ITEM_THEMES;

const FIELD_KEYS = Object.keys(PASSAGE_FIELDS) as PassageField[];
const GRADE_COLUMN: Record<PassageGrade, 0 | 1 | 2 | 3> = {
  중1: 3,
  중2: 3,
  중3: 3,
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
  /** 글을 끌고 가는 법 — 첫머리 · 뼈대 · 말씨 · 끝. 맡겨 두면 모든 글이 한 가지로 간다(`MANNERS`) */
  manner: string[];
  /** 글에 사람 이름을 써도 되는가 — 설명문은 일곱에 하나만 */
  named: boolean;
  questions: QuestionSlot[];
}

export type Length = readonly [number, number];
export type LengthKey = "essay" | "short" | "title" | "story" | "pool" | "pair";
/**
 * 학년마다의 길이. 고3 의 한 문항짜리는 평가원 6회분 36편을 다시 재어 고쳤다(12-25 — 설명문 가운데값 158, 편지 114, 심경 121.
 * 앞의 폭 135 ~ 200 으로는 첫 원고 일곱이 179 ~ 194 였다). 고2 는 인천교육청 2020년 9월 고2 학력평가 한 회를 잰 값이다(설명문 17편의
 * 가운데값 160, 편지 117, 심경 141, 도표 148, 장문 239 · 351).
 */
const LENGTHS: Record<HighGrade, Record<LengthKey, Length>> = {
  고1: {
    essay: [115, 170],
    short: [95, 150],
    title: [220, 290],
    story: [265, 345],
    pool: [150, 215],
    pair: [95, 140],
  },
  고2: {
    essay: [128, 182],
    short: [100, 152],
    title: [230, 300],
    story: [285, 365],
    pool: [165, 230],
    pair: [105, 150],
  },
  고3: {
    essay: [130, 186],
    short: [95, 145],
    title: [235, 310],
    story: [310, 385],
    pool: [180, 245],
    pair: [115, 160],
  },
};

export interface Template {
  grouping?: PassageGrouping;
  textCount?: 2;
  textType?: PassageTextType;
  length?: LengthKey;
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

/**
 * 둘째 바퀴의 묶음에 더하는 것 — 첫 바퀴에서 여섯 문항뿐이던 조건 영작 · 요약문 완성. 요약문 완성은 발문이 «두 글»이라 글 두 편에
 * 온다. 난이도는 `BATCH` 의 것과 같이 돌아 묶음마다 하 · 중 · 상이 하나씩이다.
 */
const SECOND_MORE: Template[] = (
  [
    ["low", "mid"],
    ["mid", "low"],
  ] as const
).map(([write, summary]) => ({
  grouping: "pool",
  textCount: 2,
  length: "pair",
  questions: [
    ["write_condition", write],
    ["summary_writing", summary],
  ],
}));

/** 한 묶음에 하나뿐인 유형 — 대화 둘 · 서술형 넷 */
const ONCE = new Set(
  BATCH.flatMap(({ questions }) => questions.map(([type]) => type)).filter(
    (type, _, all) => all.indexOf(type) === all.lastIndexOf(type),
  ),
);
/** 그 유형의 난이도를 묶음마다 돌린다 — 첫 두 묶음은 표대로 지었으므로 셋째부터. 여섯 묶음이면 하 · 중 · 상이 둘씩이다 */
function turnedLevel(type: PassageType, level: PassageLevel, lap: number) {
  if (!ONCE.has(type)) return level;
  const by = lap < 6 ? [0, 0, 1, 2, 1, 2][lap] : lap;
  return LMH[(LMH.indexOf(level) + by) % LMH.length];
}

/** 논설이 아닌 글의 소재 — 묶음마다 자리를 옮겨 돈다. */
const THEMES: Record<Exclude<PassageTextType, "expository">, Theme[]> = {
  letter: ["school", "career", "culture", "environment", "leisure", "social"],
  narrative: ["daily", "leisure", "social", "nature", "career", "arts"],
  notice: ["culture", "environment", "leisure", "school", "science"],
  chart: ["society", "health", "leisure", "science", "food_shopping"],
  dialogue: ["school", "daily", "leisure", "food_shopping", "health"],
};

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

/** 고등학생에게 익힐 낱말로 주지 않는 말 — 너무 쉬운 말과 `notInClass.ts` 의 말 */
const NOT_TO_PLANT: ReadonlySet<string> = new Set([
  // 초등 수준(CEFR-J A1) — frog · hungry 를 고등학생의 익힐 낱말로 주지 않는다. The CEFR-J Wordlist Version 1.5. Compiled by
  // Yukio Tono, Tokyo University of Foreign Studies. 글에는 얼마든지 쓴다.
  ...easyWords,
  ...NOT_IN_CLASS,
]);
/** 중학교에서 이미 익힌 숙어. 하나만 쓰면 되니 맡겨 두면 쓰는 이가 이쪽을 고른다(5묶음에서 at home · next to · each other) */
const EASY_PHRASES = new Set(
  (
    "for example/for instance/such as/from A to B/both A and B/between A and B/out of/kind of/in fact/because of/think of/at least/at all/" +
    "help A (to)/used to/each other/look for/give up/instead of/wait for/in front of/of course/come from/enough to/feel like/go on/ask for/" +
    "pick up/as soon as/grow up/hear from/next to/at first/for free/agree with/at home/at last/come true/look up/make a mistake/slow down/" +
    "turn on/take care of/make money/write down/by the way/do one's best/fall asleep/go ahead/laugh at/on foot/on time/right away/so far"
  ).split("/"),
);
const wordList = (grade: PassageGrade): string[] => {
  if (isMiddle(grade)) return middleWordList(grade);
  return [
    ...new Set([
      ...CURRICULUM_COMMON.split(" "),
      ...(grade === "고1"
        ? []
        : [
            ...CURRICULUM_OTHER.split(" "),
            ...examWords.map(([word]) => word as string),
          ]),
    ]),
  ].filter(
    (word) =>
      !NOT_TO_PLANT.has(word) && (grade === "고1" || !NOT_IN_HIGH.has(word)),
  );
};
/**
 * 고2 · 고3 설명문의 높이를 올리는 말 — 교육과정 기본 어휘 3,000 밖이고 CEFR-J 가 B1 · B2 로 매긴 말에서 설명문에 쓸 만한 것만 골랐다.
 * 익힐 낱말의 목록은 거의 다 기본 어휘라(280개 가운데 밖이 열 안팎) 비율만 말해서는 높이가 오르지 않았다(12-25).
 */
export const HIGH_WORDS: readonly string[] = highWords;
/** 열 개를 건넸더니 글감에 맞아 쓰인 것이 0 ~ 3개였다 — 고를 폭을 넓힌다 */
const HIGH_WORDS_PER_UNIT = 30;
/** 그 글에 건넬 후보(고2 · 고3 의 설명문만) — 배정표에 적지 않고 번호에서 바로 낸다(이미 지은 글의 배정을 바꾸지 않는다) */
export function highWordsFor({
  grade,
  batch,
  number,
  textType,
}: Pick<UnitSlot, "grade" | "batch" | "number" | "textType">): string[] {
  if (!WORD_HEIGHTS[grade] || textType !== "expository") return [];
  const at = (batch - 1) * BATCH.length + number - 1;
  // 한 바퀴를 덩이로 자른다 — 바퀴의 이음매에 걸치면 한 글에 같은 말이 두 번 간다
  const blocks = Math.floor(HIGH_WORDS.length / HIGH_WORDS_PER_UNIT);
  const lap = Math.floor(at / blocks);
  const from = (at % blocks) * HIGH_WORDS_PER_UNIT;
  return shuffled(HIGH_WORDS, seeded(seedOf(grade, 3) + lap * 7919)).slice(
    from,
    from + HIGH_WORDS_PER_UNIT,
  );
}
export const PHRASES = idioms
  .map(([phrase]) => phrase as string)
  .filter((phrase) => !EASY_PHRASES.has(phrase));
/**
 * 설명문의 읽기 학년(Flesch-Kincaid) — [바닥, 겨냥, 천장]. 같은 자로 잰 영진고 고1 시험지 26편의 4분위가 4.8 · 9.0 · 12.1,
 * 최근 평가원 6회분 44편이 10.9 · 12.4 · 13.9, 고2 학력평가 한 회(인천 2020-09) 17편이 9.8 · 11.8 · 12.4 다. 바닥만 주면 쓰는 이가 바닥에
 * 맞춘다(바닥 7 로 지은 여섯 편의 가운데값이 7.4) — 겨냥을 같이 알린다.
 */
export const READING_GRADES: Record<
  PassageGrade,
  readonly [number, number, number]
> = {
  ...MIDDLE_READING,
  고1: [8, 9.5, 12],
  고2: [9.5, 11.5, 14],
  고3: [10.5, 12.5, 15],
};
/**
 * 설명문에서 교육과정 기본 어휘 3,000 밖의 낱말이 차지하는 몫(이름과 기능어를 뺀 낱말 가운데) — [바닥, 겨냥, 천장].
 * 평가원 설명문 24편의 4분위가 3 · 7 · 10% 인데 우리 고3 첫 원고 일곱은 0 ~ 4% 였다. 고2 학력평가 한 회의 17편은 4 · 6 · 10% 다.
 * 고1 과 중학교는 바닥이 없다(천장은 `BEYOND_BASIC_MAX` · `BEYOND_GRADE_MAX`).
 */
export const WORD_HEIGHTS: Partial<
  Record<PassageGrade, readonly [number, number, number]>
> = { 고2: [0.02, 0.06, 0.12], 고3: [0.03, 0.07, 0.13] };
/**
 * 글을 끌고 가는 법의 배정표. 이름표 없이 평가원 문항과 섞어 채점시키니 짜임 · 생각 · 영어는 뒤지지 않는데 «실제 시험 같음»이
 * 50 대 89 였다(2026-12-24). 소재가 달라도 «뜻밖의 현상 → 통념 반박 → 한마디로 맺기»를 되풀이하고, 이름 있는 사람의 일화와
 * 빗댐이 잦은 탓이다. 목록의 길이가 서로소에 가까워 같은 짝이 늦게 돌아온다.
 */
const NAMED_OPENING = "이름 있는 한 사람의 짧은 일로 연다";
const MANNERS: Partial<Record<PassageTextType, Record<string, string[]>>> = {
  expository: {
    첫머리: [
      "그 분야의 넓은 변화나 배경에서 시작해 두세 문장에 걸쳐 좁혀 들어간다",
      "글쓴이의 판단을 첫 문장에서 곧장 말한다",
      "널리 믿는 생각이 통하는 조건을 먼저 인정한다",
      NAMED_OPENING,
      "가까운 다른 개념이나 현상을 먼저 말하고 거기서 본론으로 옮겨 간다",
      "두 가지를 나란히 놓고 견준다",
      "물음 하나를 던지고 글 안에서 답한다",
    ],
    뼈대: [
      "서로 다른 관찰 셋을 모아 하나의 변화나 경향을 보인다",
      "한 현상에서 갈라져 나오는 결과를 차례로 따라간다(앞 결과가 뒤 결과를 낳는다)",
      "주장 → 까닭 둘 → 그 주장이 통하는 범위",
      "일이 돌아가는 과정을 단계로 풀고 그 뜻을 밝힌다",
      "두 방식을 견주어 어느 때 어느 쪽이 나은지 가른다",
      "널리 믿는 생각 → 맞지 않는 사례 → 다른 설명",
    ],
    말씨: [
      "격식 있는 설명문. 분야의 추상 명사(influence · response · access 같은 것)를 주어로 세운다. 빗댐을 쓰지 않는다",
      "격식 있는 논증문. 판단과 그 근거를 밝힌다. 빗댐을 쓰지 않는다",
      "대중을 위한 책의 목소리. 짧은 단언을 문단 가운데에도 섞고, 소재에 맞는 빗댐 하나를 쓴다",
      "격식 있는 설명문. 조건과 까닭을 한 문장 안에서 이어 가고, 짧은 선언문으로 전환을 알리지 않는다",
      "잡지 글의 목소리. 독자에게 말을 걸어도 된다",
    ],
    끝: [
      "사례에서 멈추지 않고 그것이 미칠 영향을 한 걸음 더 짚으며 끝낸다",
      "설명하던 대상의 특성을 담담하게 한 번 더 말하며 끝낸다. 충고나 경구를 덧붙이지 않는다",
      "그 생각이 어디까지 통하는지 밝히며 끝낸다",
      "중심 생각을 다른 말로 한 번 더 말하며 끝낸다",
    ],
  },
  // 용건을 맡겨 두면 아홉 편이 모두 부탁 · 제안 · 초대가 되어 «부탁하려고»만 고르면 맞았다(3 ~ 5묶음). 평가원 여섯은
  // 문의 둘 · 변경 알림 · 요청 · 거절 · 독려다. 바라는 일을 청하는 용건 셋은 서로 떨어뜨려 한 묶음에 하나만 온다.
  letter: {
    용건: [
      "모르는 것을 묻는다(문의)",
      "정해진 일정 · 장소 · 방법이 바뀌었음을 알린다",
      "무엇을 해 달라고 부탁한다",
      "받은 초대나 제안을 정중히 거절한다",
      "잘못된 일을 알리고 바로잡으라고 항의한다",
      "참가나 신청을 권한다",
      "받은 도움에 감사를 전한다",
      "지키지 못한 일을 사과한다",
      "새로운 일을 하자고 제안한다",
      "새로 시작하는 일을 안내한다",
    ],
    첫머리: [
      "보낸 이의 신분을 밝히며 시작한다",
      "앞서 둘 사이에 있던 일을 짚으며 시작한다",
      "받는 이가 한 일을 짧게 칭찬하거나 고마워하며 시작한다",
    ],
    끝: [
      "답신을 기다린다는 인사로 짧게 닫는다",
      "상대에게 건네는 덕담으로 짧게 닫는다",
    ],
    이름: [
      "받는 이와 보낸 이는 성과 이름을 다 쓰고 단체 일이면 직함을 붙인다. 첫 두 문장 안에 보낸 이의 신분이나 둘 사이의 앞일이 드러난다",
    ],
  },
  // 맡겨 두면 늘 묶음 막대였다(1 · 5묶음의 여섯 도표 모두). 이어지는 셋에 막대와 꺾은선이 함께 온다.
  chart: {
    도표: [
      "두세 무리를 항목마다 견주는 세로 막대(groupedBarChart, series 2 ~ 3)",
      "해마다의 흐름을 보이는 꺾은선(multiLineChart, categories 는 해 4 ~ 5개, series 2, 같은 해의 두 값은 눈금 한 칸 넘게 떨어진다)",
      '이름이 긴 항목을 위에서 아래로 놓은 가로 막대(groupedBarChart, "orient":"horizontal", series 2)',
      "두 갈래가 도중에 엇갈리는 꺾은선(multiLineChart, categories 는 달이나 요일이나 나이 4 ~ 5개, series 2, 같은 항목의 두 값은 눈금 한 칸 넘게 떨어진다)",
    ],
  },
  narrative: {
    전환점: [
      "상대의 한마디로 마음이 바뀐다",
      "눈앞에서 벌어진 일 하나로 뒤집힌다",
      "기다리던 결과를 확인하는 순간 바뀐다",
      "잘못 알았던 것이 풀리며 바뀐다",
    ],
    끝: [
      "마음이 바뀐 자리에서 인물이 보이는 반응으로 끝난다",
      "바라던 것을 얻었거나 잃었음을 확인하며 끝난다",
      "짧은 혼잣말로 끝난다",
    ],
  },
};
/**
 * 심경의 마음이 바뀌는 방향(중학교, 고등학교는 둘째 바퀴부터). 맡겨 두면 36문항 가운데 13이 «→ relieved»로 끝나고, 보기에 relieved 가 있으면 셋에 둘이 정답이었다.
 * 평가원 여섯 회는 뒷마음이 모두 다르다. 셋씩 한 묶음에 쓰고, 셋마다 나쁜 쪽으로 가는 것이 하나 있다.
 */
const MOODS = [
  "걱정하거나 겁먹었다가 마음을 놓는다",
  "지루하거나 시큰둥했다가 놀라며 빠져든다",
  "들떠 기대했다가 실망하거나 서운해진다",
  "풀이 죽었다가 자랑스러워지거나 신이 난다",
  "자신만만했다가 당황하거나 부끄러워진다",
  "화나거나 샘이 났다가 고마워하거나 미안해진다",
  "느긋했다가 덜컥 겁이 나거나 다급해진다",
  "쓸쓸했다가 반갑고 마음이 따뜻해진다",
  "어리둥절했다가 재미있어하며 기뻐한다",
];
/** 한 바퀴(세 묶음)를 돌면 같은 셋이 다른 난이도에 온다 */
const moodOf = (lap: number, nth: number) =>
  MOODS[3 * (lap % 3) + ((nth + Math.floor(lap / 3)) % 3)];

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
  중1: 4,
  중2: 5,
  중3: 6,
  고1: 1,
  고2: 2,
  고3: 3,
};

/** 13묶음부터 장문을 통째로 고를 때만 나왔던 유형과 난이도를 단독으로도 낸다. */
const THIRD_MORE: Template[] = [
  ...single("vocabulary", ["mid", "high"]),
  ...single("title", ["low", "mid"]),
  ...single("detail", ["mid", "high"], { textType: "notice", length: "short" }),
  ...single("reference", ["low", "mid"], {
    textType: "narrative",
    length: "pool",
  }),
  ...single("order", ["low"]),
];

const sheetOf = (grade: PassageGrade, batch: number): Template[] => {
  if (isMiddle(grade)) return middleBatch(grade, batch);
  if (batch > 2 * FIRST_ROUND) return [...BATCH, ...SECOND_MORE, ...THIRD_MORE];
  return batch > FIRST_ROUND ? [...BATCH, ...SECOND_MORE] : BATCH;
};
const typeOf = ({ textType }: Template) => textType ?? "expository";
/**
 * 둘째 바퀴의 정답 자리 — 유형마다 다섯 자리를 고르게 돈다. 첫 바퀴는 묶음 안에서만 골라, 중학교 빈칸의 ④ 가 54문항 가운데 2였다.
 */
function seatsOf(grade: PassageGrade, before: Template[], sheet: Template[]) {
  const used = new Map<PassageType, number>();
  const next = (type: PassageType): number => {
    if (isOpen(type)) return 0;
    const nth = used.get(type) ?? 0;
    used.set(type, nth + 1);
    const salt = [...type].reduce((n, c) => n * 31 + c.charCodeAt(0), 7);
    const lap = Math.floor(nth / 5);
    return shuffled(
      [1, 2, 3, 4, 5],
      seeded(seedOf(grade, 5) + (salt % 99991) * 7919 + lap * 15485863),
    )[nth % 5];
  };
  for (const { questions } of before)
    for (const [type] of questions) next(type);
  return sheet.map(({ questions }) => questions.map(([type]) => next(type)));
}
/** 둘째 바퀴의 익힐 말 — 아직 안 나온 말을 먼저, 나머지는 한 번 이상 나온 말에서 */
function secondTargets(
  grade: PassageGrade,
  nth: number,
  all: readonly string[],
  fresh: readonly string[],
  size: number,
  salt: number,
): string[] {
  const most = Math.round(size * 0.65);
  const from = freshBefore(fresh, most, nth);
  const own = freshBefore(fresh, most, nth + 1) - from;
  const old = all.filter(
    (one) => !fresh.includes(one) && !NOT_IN_SECOND.has(one),
  );
  return [
    ...new Set([
      ...stretch(fresh, seedOf(grade, salt), from, own),
      // 목록의 끝과 처음이 만나는 자리에서 같은 말이 둘 나올 수 있어 넉넉히 뽑아 자른다
      ...stretch(old, seedOf(grade, salt + 1), nth * size - from, size * 2),
    ]),
  ].slice(0, size);
}

/** 배정표 한 묶음. `batch` 는 1부터. */
export function planBatch(grade: PassageGrade, batch: number): UnitSlot[] {
  if (!Number.isInteger(batch) || batch < 1)
    throw new Error("묶음 번호는 1 이상의 정수입니다.");
  const lap = batch - 1;
  const middle = isMiddle(grade);
  const second = batch > FIRST_ROUND;
  const sheet = sheetOf(grade, batch);
  /** 둘째 바퀴는 묶음의 크기가 달라져 앞의 칸을 하나하나 센다 */
  const before = second
    ? Array.from({ length: lap }, (_, i) => sheetOf(grade, i + 1))
    : [];
  const earlier = before.flat();
  const sinceFirst = before.slice(FIRST_ROUND).flat();
  const seats = second ? seatsOf(grade, sinceFirst, sheet) : null;
  const lengths = middle ? MIDDLE_LENGTHS[grade] : LENGTHS[grade];
  const phrases = middle ? middlePhraseList(grade) : PHRASES;
  const manners = middle
    ? { ...MANNERS, expository: middleManners(NAMED_OPENING) }
    : MANNERS;
  const random = seeded(seedOf(grade, 0) + batch * 15485863);
  const essays = sheet.filter(({ textType }) => !textType).length;
  const essaysBefore = second
    ? earlier.filter(({ textType }) => !textType).length
    : lap * essays;
  const fields = shuffled(fieldRun(grade, essaysBefore, essays), random);
  const choices = sheet
    .flatMap(({ questions }) => questions)
    .filter(([type]) => !isOpen(type)).length;
  const answers = shuffled(
    Array.from({ length: choices }, (_, i) => (i % 5) + 1),
    random,
  );
  const words = wordList(grade);
  const topics = grammarTopics(grade);
  const turn = new Map<PassageTextType, number>();
  let moods = 0;
  return sheet.map((template, index) => {
    const textType = template.textType ?? "expository";
    const nth = turn.get(textType) ?? 0;
    turn.set(textType, nth + 1);
    const field = textType === "expository" ? fields.pop()! : null;
    const at = (second ? earlier.length : lap * sheet.length) + index;
    const list = textType === "expository" ? null : THEMES[textType];
    const ofType = (units: Template[]) =>
      units.filter((t) => typeOf(t) === textType).length;
    /** 이 종류의 글로 몇 번째인가 — 소재와 글을 끌고 가는 법이 이 차례로 돈다 */
    const turnAt = (second ? ofType(earlier) : lap * ofType(sheet)) + nth;
    const manner = Object.entries(manners[textType] ?? {}).map(
      ([name, list]) => `${name}: ${list[turnAt % list.length]}`,
    );
    if (
      (middle || second) &&
      template.questions.some(([type]) => type === "mood")
    )
      manner.push(`마음: ${moodOf(lap, moods++)}`);
    return {
      id: `${grade}-${batch}-${String(index + 1).padStart(2, "0")}`,
      grade,
      batch,
      number: index + 1,
      grouping: template.grouping ?? "single",
      textCount: template.textCount ?? 1,
      textType,
      field,
      theme: field ? PASSAGE_FIELDS[field][2] : list![turnAt % list!.length],
      words: lengths[template.length ?? "essay"]!,
      targetWords: second
        ? secondTargets(
            grade,
            sinceFirst.length + index,
            words,
            UNMET[grade].words,
            WORDS_PER_UNIT,
            6,
          )
        : stretch(words, seedOf(grade, 1), at * WORDS_PER_UNIT, WORDS_PER_UNIT),
      targetPhrases: second
        ? secondTargets(
            grade,
            sinceFirst.length + index,
            phrases,
            UNMET[grade].phrases,
            PHRASES_PER_UNIT,
            8,
          )
        : stretch(
            phrases,
            seedOf(grade, 2),
            at * PHRASES_PER_UNIT,
            PHRASES_PER_UNIT,
          ),
      grammarTopic: middle
        ? middleGrammar(grade, at)
        : topics[at % topics.length],
      names: [WOMEN, MEN].flatMap((list, i) =>
        stretch(
          list,
          seedOf(grade, 3 + i),
          at * NAMES_PER_UNIT,
          NAMES_PER_UNIT,
        ),
      ),
      manner,
      named: textType !== "expository" || manner[0].includes(NAMED_OPENING),
      questions: template.questions.map(([type, level], i) => ({
        q: i + 1,
        type,
        level: middle ? level : turnedLevel(type, level, lap),
        answer: seats ? seats[index][i] : isOpen(type) ? 0 : answers.pop()!,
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
const examplesOf = (no: number) =>
  curriculumGrammar.find((row) => row.no === no)!.examples;
/**
 * 그 단원의 교육과정 보기 문장. 고등학교는 고등학교에서 시작하라고 한 것을 앞에, 중학교는 그것을 빼고 우리가 쓴 쉬운 보기를 앞에 둔다.
 */
export function grammarExamples(topic: string, grade: PassageGrade): string[] {
  if (isMiddle(grade)) {
    const spec = MIDDLE_GRAMMAR[topic];
    if (!spec) throw new Error(`교육과정 범주가 없는 단원: ${topic}`);
    return [
      ...(spec.own ?? []),
      ...spec.numbers
        .flatMap(examplesOf)
        .flatMap(([text, level]) => (level === "high" ? [] : [text!]))
        .filter(
          (text) => (spec.only?.test(text) ?? true) && !spec.not?.test(text),
        ),
    ].slice(0, 6);
  }
  const numbers = GRAMMAR_CATEGORIES[topic];
  if (!numbers) throw new Error(`교육과정 범주가 없는 단원: ${topic}`);
  const rank = { high: 0, middle: 1, elementary: 2 } as Record<string, number>;
  return numbers
    .flatMap(examplesOf)
    .map(([text, level]) => ({ text: text!, at: rank[level ?? ""] ?? 1 }))
    .sort((a, b) => a.at - b.at)
    .slice(0, 6)
    .map(({ text }) => text);
}
