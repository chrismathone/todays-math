/**
 * 지문 엔진의 중학교 — 묶음의 짜임 · 길이 · 난도 · 익힐 말 · 문법. 고등학교와 같은 배정 함수(`plan.ts`)가 읽는다.
 *
 * 값의 근거(2026-12-25, 엔진과 같은 자로 잰 것 — `docs/planning/english-reading-bank-metadata-20261224.md` §9)
 *  - 교과서 본문 90낱말 토막: 중1 문장 하나 7.2낱말 · 읽기 학년 2.6(최대 3.6), 중2 8.3낱말 · 2.5(최대 5.2). 한 출판사씩이다.
 *  - 전국 듣기평가 담화의 읽기 학년: 중1 2.9 · 중2 4.1 · 중3 5.7. 중졸 검정고시 3.7. 중3 교과서 다섯 종 평균 3.69(논문).
 *  - 유형의 몫: 중2 내신 예상문제 여섯 부 169문항 — 낱말 뜻 · 관계 14% · 서술형 14% · 내용 일치 13% · 어법 10% · 주제 · 제목 10% · 대화 8%.
 */
import { CURRICULUM_ELEMENTARY } from "../text/basicWords";
import type { KrLevel } from "../text/vocabulary";
import type { HardGrammar } from "./beyondGrammar";
import middlePhrases from "./data/middlePhrases.json";
import middleWords from "./data/middleWords.json";
import { NOT_IN_CLASS, NOT_IN_MIDDLE } from "./notInClass";
import type { Length, LengthKey, Template } from "./plan";
import { FIRST_ROUND } from "./rounds";
import {
  grammarTopics,
  MIDDLE_GRADES,
  type MiddleGrade,
  type PassageLevel,
  type PassageType,
} from "./types";

export const MIDDLE_LENGTHS: Record<
  MiddleGrade,
  Partial<Record<LengthKey, Length>>
> = {
  중1: { essay: [65, 100], short: [50, 85], pool: [100, 140], pair: [55, 85] },
  중2: {
    essay: [80, 120],
    short: [60, 100],
    pool: [125, 170],
    pair: [65, 100],
  },
  중3: {
    essay: [95, 140],
    short: [75, 120],
    pool: [145, 195],
    pair: [80, 120],
  },
};

/** 읽기 학년 [바닥, 겨냥, 천장]. 바닥은 설명문에만, 천장은 편지 · 이야기에도 댄다. */
export const MIDDLE_READING: Record<
  MiddleGrade,
  readonly [number, number, number]
> = {
  중1: [1, 2.7, 4.2],
  중2: [1.7, 3.4, 5.2],
  중3: [3, 4.8, 6.8],
};

/**
 * 그 학년까지의 낱말 밖(내용어 가운데)의 상한 — 교과서 본문(중1 · 중2)과 듣기 담화(중3)에서 열에 아홉이 드는 값. 짧은 글도 셋까지는
 * 된다(소재의 말). 가운데값은 10% 안팎이라 지시문은 «두셋만»이라고 말한다.
 */
export const BEYOND_GRADE_MAX: Record<MiddleGrade, number> = {
  중1: 0.2,
  중2: 0.18,
  중3: 0.16,
};

/** 어려운 문법을 100낱말에 몇 번까지 쓰는가. 교과서 본문은 중1 0번 · 중2 가운데 0.7번, 많은 과가 1.8번이다. */
export const HARD_GRAMMAR_MAX: Record<
  MiddleGrade,
  { per100: number; kinds: readonly HardGrammar[] }
> = {
  중1: { per100: 0, kinds: [] },
  중2: { per100: 1.8, kinds: ["relative", "perfect", "passive"] },
  중3: {
    per100: 4,
    kinds: ["relative", "perfect", "passive", "participial", "unreal"],
  },
};

/* ───────────── 묶음의 짜임 ───────────── */

const single = (
  type: PassageType,
  levels: PassageLevel[],
  more: Omit<Template, "questions"> = {},
): Template[] =>
  levels.map((level) => ({ ...more, questions: [[type, level]] }));
const LMH: PassageLevel[] = ["low", "mid", "high"];
const pool = (
  questions: Template["questions"],
  more: Omit<Template, "questions"> = {},
): Template => ({ grouping: "pool", length: "pool", ...more, questions });

/**
 * 한 묶음 60문항 — 객관식 50 · 서술형 10. 내신은 글 하나에 문항 셋에서 다섯이 붙으므로 절반이 묶음 글이다. 순서 · 문장 넣기 ·
 * 요약은 중학교 시험에 드물어 하나씩만 두고, 그 난이도는 묶음마다 하 → 중 → 상으로 돈다(늘 같으면 묶음을 아무리 지어도 빈 칸이
 * 남는다). 함축 의미는 단원표에 있는 중3 에만 내고, 중3 은 그 자리에 도표 · 어색한 말을 번갈아 둔다. 둘째 바퀴에는 첫 바퀴에서
 * 얇았던 도표 · 요지 · 요약문 완성(중3 은 함축 의미도)을 뒤에 더한다.
 */
export function middleBatch(grade: MiddleGrade, batch: number): Template[] {
  const lap = batch - 1;
  const third = grade === "중3";
  const turn = (first: PassageLevel, by = lap): PassageLevel =>
    LMH[(LMH.indexOf(first) + by) % LMH.length];
  const pair = third ? Math.floor(lap / 2) : lap;
  /** 앞에서 내지 않은 난이도 */
  const rest = (used: PassageLevel[]) =>
    LMH.filter((level) => !used.includes(level));
  const implied = third && lap % 2 === 0;
  const more: Template[] =
    batch <= FIRST_ROUND
      ? []
      : [
          ...single("chart", rest(implied ? [] : [turn("low", pair)]), {
            textType: "chart",
            length: "short",
          }),
          ...(third
            ? single(
                "implication",
                rest(implied ? [turn("mid", pair), turn("high", pair)] : []),
              )
            : []),
          ...single("gist", [turn("high")]),
          pool(
            [
              ["gist", turn("low")],
              ["summary_writing", turn("low")],
            ],
            { textCount: 2, length: "pair" },
          ),
        ];
  return [
    ...single("purpose", LMH, { textType: "letter", length: "short" }),
    ...single("mood", LMH, { textType: "narrative", length: "short" }),
    ...single("detail", ["low", "mid"], {
      textType: "notice",
      length: "short",
    }),
    ...single("dialogue_blank", LMH, { textType: "dialogue", length: "short" }),
    ...single("irrelevant", LMH),
    ...single("order", [turn("mid")]),
    ...single("insertion", [turn("mid")]),
    ...(implied
      ? single("implication", [turn("mid", pair), turn("high", pair)])
      : [
          ...single("chart", [turn("low", pair)], {
            textType: "chart",
            length: "short",
          }),
          ...single("dialogue_odd", [turn("mid", pair)], {
            textType: "dialogue",
            length: "short",
          }),
        ]),
    ...single("summary", LMH),
    pool([
      ["topic", "low"],
      ["grammar", "mid"],
      ["definition", "low"],
      ["detail", "mid"],
      ["word_form", "mid"],
    ]),
    pool([
      ["title", "mid"],
      ["vocabulary", "mid"],
      ["unanswerable", "mid"],
      ["blank", "low"],
      ["word_order", "low"],
    ]),
    pool(
      [
        ["reference", "mid"],
        ["detail", "high"],
        ["grammar", "low"],
        ["word_order", "mid"],
        ["write_condition", "low"],
      ],
      { textType: "narrative" },
    ),
    pool([
      ["topic", "mid"],
      ["definition", "mid"],
      ["grammar", "high"],
      ["unanswerable", "low"],
      ["write_condition", "high"],
    ]),
    pool([
      ["title", "low"],
      ["blank", "mid"],
      ["vocabulary", "low"],
      ["word_order", "high"],
    ]),
    pool(
      [
        ["unanswerable", "high"],
        ["detail", "low"],
        ["definition", "high"],
        ["vocabulary", "high"],
        ["word_form", "low"],
      ],
      { textType: "narrative" },
    ),
    pool([
      ["topic", "high"],
      ["reference", "high"],
      ["blank", "high"],
      ["detail", "mid"],
      ["write_condition", "mid"],
    ]),
    pool(
      [
        ["gist", turn("mid")],
        ["title", "high"],
        ["reference", "low"],
        ["summary_writing", turn("high")],
        ["word_form", "high"],
      ],
      { textCount: 2, length: "pair" },
    ),
    ...more,
  ];
}

/* ───────────── 익힐 것 ───────────── */

/** 그 학년에서 새로 익힐 낱말 — 학년끼리 겹치지 않는다 */
export const middleWordList = (grade: MiddleGrade): string[] =>
  [
    ...middleWords[grade],
    ...(grade === "중1" ? middleWords["초등"] : []),
  ].filter(
    (word) =>
      word.length > 2 && !NOT_IN_CLASS.has(word) && !NOT_IN_MIDDLE.has(word),
  );
export const middlePhraseList = (grade: MiddleGrade): string[] =>
  middlePhrases.flatMap(([phrase, at]) =>
    at === grade ? [phrase as string] : [],
  );
const known = new Map<MiddleGrade, Map<string, KrLevel>>();
/** 그 학년까지 아는 것으로 보는 낱말 — 초등 낱말, 그 학년까지의 익힐 낱말, 초등 · 공통 목록에 없는 쉬운 말(different · grandmother) */
export function knownWords(grade: MiddleGrade): Map<string, KrLevel> {
  const saved = known.get(grade);
  if (saved) return saved;
  const list = new Map<string, KrLevel>();
  for (const word of [
    ...CURRICULUM_ELEMENTARY.split(" "),
    "ha",
    "haha",
    // 도표 글마다 나오고 우리말로도 쓰는 말
    "graph",
    "percent",
    ...middleWords["아는A1"],
    ...(grade === "중1" ? [] : middleWords["아는A2"]),
    ...MIDDLE_GRADES.slice(0, MIDDLE_GRADES.indexOf(grade) + 1).flatMap(
      (at) => middleWords[at],
    ),
  ])
    list.set(word, "E");
  known.set(grade, list);
  return list;
}

const OWN_TOPICS: Record<MiddleGrade, number> = { 중1: 19, 중2: 8, 중3: 6 };
/** `at` 번째 글이 익힐 문법 — 셋 가운데 둘은 그 학년의 단원, 하나는 아래 학년의 복습 */
export function middleGrammar(grade: MiddleGrade, at: number): string {
  const topics = grammarTopics(grade);
  const own = topics.slice(0, OWN_TOPICS[grade]);
  const review = topics.slice(OWN_TOPICS[grade]);
  const [lap, turn] = [Math.floor(at / 3), at % 3];
  if (!review.length) return own[at % own.length];
  return turn === 2
    ? review[lap % review.length]
    : own[(lap * 2 + turn) % own.length];
}

/**
 * 단원 → 교육과정 별표 4 의 범주 번호와, 그 범주에서 이 단원의 보기만 고르는 규칙. 별표 4 의 범주는 단원보다 넓어(«Sentence
 * Patterns» 에 감각동사 · 수여동사가 함께 있다) 그대로 주면 엉뚱한 문법의 보기가 간다. 맞는 보기가 셋이 안 되거나 그 학년에
 * 어려운 단원에는 우리가 쓴 보기(`own`)를 앞에 둔다.
 */
export const MIDDLE_GRAMMAR: Record<
  string,
  {
    numbers: readonly number[];
    only?: RegExp;
    not?: RegExp;
    own?: readonly string[];
  }
> = {
  "be동사 (am, is, are)": {
    numbers: [10, 19, 20, 21],
    only: /\b(?:am|is|are)\b/i,
    not: /\w+ing\b/,
  },
  "일반동사 (현재시제)": {
    numbers: [7],
    not: /ed\b|yesterday|\blast\b|\bago\b|\bwill\b|going to|\b(?:was|were|is|are|am)\b/i,
    own: [
      "My sister gets up at seven.",
      "Penguins live in cold places.",
      "He doesn’t eat meat.",
    ],
  },
  "일반동사 (과거시제)": {
    numbers: [7],
    only: /\w{2,}ed\b|yesterday|\blast\b|\bago\b/i,
    own: [
      "I went to the library last Sunday.",
      "She found a small box and opened it.",
      "We didn’t have any money.",
    ],
  },
  "There is/are": {
    numbers: [36],
    only: /^There (?:is|are)\b/,
    own: ["There is a big tree in the yard.", "Is there a bank near here?"],
  },
  의문문: { numbers: [21], only: /\?/ },
  명령문: {
    numbers: [19, 20],
    only: /^(?:Open|Don’t|Don't|Let’s|Let's|Be|Please|Close|Come|Never|Take|Go) ?/,
    not: /\?/,
    own: [
      "Wash your hands first.",
      "Don’t touch the glass.",
      "Be careful with the hot water.",
    ],
  },
  감탄문: { numbers: [19], only: /^(?:What|How)\b.*!/ },
  현재진행형: {
    numbers: [8, 21],
    only: /\b(?:am|is|are)\b.*\b\w+ing\b/i,
    not: /^There/,
    own: ["The children are playing in the park.", "I’m not reading now."],
  },
  "조동사 (can, will)": { numbers: [26, 7], only: /\b(?:can|will)\b/i },
  "to부정사 (명사적 용법)": {
    numbers: [16],
    only: /^To \w+ is|\b(?:want|wanted|hope|like|plan|decided) to \w+/,
    own: ["I like to draw animals.", "Her dream is to be a cook."],
  },
  "비인칭 주어 it": { numbers: [6] },
  동명사: { numbers: [18], not: /help doing/ },
  감각동사: {
    numbers: [10, 15],
    only: /\b(?:looks?|looked|sounds?|smells?|tastes?|feels?|felt)\b/i,
    not: /\blook(?:s|ed)? at\b/i,
    own: [
      "This soup smells good.",
      "Your idea sounds great.",
      "The blanket feels soft.",
    ],
  },
  비교급: { numbers: [13], not: /^The more|prefer/ },
  "접속사 (when, that)": {
    numbers: [28, 23],
    only: /\b(?:when|that)\b/i,
    not: /so (?:that|\(that\)|nice)|whose/,
    own: [
      "When it rains, I read books at home.",
      "I know that he likes music.",
    ],
  },
  수여동사: {
    numbers: [10],
    only: /\b(?:gave|give|sent|send|bought|showed|told|made|lent)\b/i,
    not: /told me not/,
    own: [
      "My uncle sent me a letter.",
      "She made us some cookies.",
      "Can you show me your album?",
    ],
  },
  "관사 (a, an, the)": { numbers: [1, 2], only: /\b(?:a|an|the)\b/i },
  "형용사, 부사": {
    numbers: [2, 1, 7, 10],
    only: /\b(?:very|usually|always|often|early|interesting|smart|red|two|old|new)\b/i,
  },
  전치사: { numbers: [1, 10, 36], only: /\b(?:in|on|at|from|after|under)\b/ },
  "to부정사 (명사적·형용사적·부사적 용법)": { numbers: [16, 17] },
  "too ~ to / enough to": {
    numbers: [11],
    only: /\b(?:too|enough)\b/,
    own: [
      "The box was too heavy to carry.",
      "She is strong enough to move the desk.",
    ],
  },
  접속사: { numbers: [28, 24, 27] },
  "비교급, 최상급": { numbers: [14, 13] },
  "조동사 (can, may, must, should, will)": { numbers: [26] },
  "현재진행형, 과거진행형": {
    numbers: [8],
    only: /\b(?:am|is|are|was|were)\b/,
    own: ["They were waiting for the bus.", "What are you looking for?"],
  },
  "문장 형식": { numbers: [10] },
  "관계대명사 (who, which, that)": {
    numbers: [30],
    only: /\b(?:who|which|that|whose|whom)\b/,
  },
  현재완료: { numbers: [9], only: /\b(?:has|have)\b/i },
  수동태: { numbers: [40], only: /\b(?:is|are|was|were|be)\b/ },
  "분사 (현재분사, 과거분사)": {
    numbers: [31],
    not: /strange happened/,
    own: [
      "Look at the sleeping baby.",
      "He fixed the broken window.",
      "I read a book written in easy English.",
    ],
  },
  간접의문문: { numbers: [23] },
  관계부사: {
    numbers: [30],
    only: /\b(?:where|when|why)\b/,
    own: [
      "This is the town where I was born.",
      "I remember the day when we first met.",
      "Tell me the reason why you were late.",
    ],
  },
};

/* ───────────── 글을 끌고 가는 법 ───────────── */

/** 설명문의 배정표. 고등학교의 것은 논증 · 추상 명사를 시켜 중학생의 글이 되지 않는다. 편지 · 이야기 · 도표는 같은 표를 쓴다. */
export const middleManners = (named: string): Record<string, string[]> => ({
  첫머리: [
    "화제를 첫 문장에서 곧장 소개한다",
    "독자가 겪었을 만한 일을 묻는 물음 하나로 연다",
    "눈에 보이는 장면 하나로 연다",
    named,
    "많은 사람이 잘못 알고 있는 것 하나를 말하고 바로잡는다",
    "견줄 두 가지를 나란히 소개한다",
    "옛날에는 어떠했는지를 먼저 말한다",
  ],
  뼈대: [
    "무엇인지 말하고 → 특징 둘을 하나씩 → 오늘날의 쓰임",
    "문제 하나 → 해 본 일 → 풀린 방법",
    "두 가지를 견주어 같은 점과 다른 점을 말한다",
    "일이 되어 가는 차례를 First · Next · Finally 같은 말로 따라간다",
    "생각 하나 → 쉬운 까닭 둘 → 권하는 말",
    "옛 모습 → 바뀐 계기 → 지금 모습",
  ],
  말씨: [
    "교과서의 읽기 글처럼 또박또박한 설명문",
    "청소년 잡지의 목소리. 독자에게 you 로 말을 건다",
    "학생이 학급 신문에 쓴 글. I 나 we 로 말한다",
    "친구들 앞에서 하는 짧은 발표",
    "박물관이나 책의 설명처럼 사실을 차례로 알려 주는 글",
  ],
  끝: [
    "중심 생각을 쉬운 말로 한 번 더 말하며 끝낸다",
    "읽는 이가 해 볼 만한 일 하나를 권하며 끝낸다",
    "오늘날의 모습이나 쓰임을 말하며 끝낸다",
    "새로 알게 된 점이나 느낀 점 하나로 끝낸다",
  ],
});
