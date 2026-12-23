/**
 * 듣기평가 연습 교사 화면 — 서버 없이 도는 시연 · 시험의 자료(D-166).
 *
 * 🔴 학생 · 반 · 학원 이름, 날마다의 기록, 영어 문장은 **모두 지어낸 것**이다(기출 대본 · 발문 · 보기 글을 옮기지 않는다).
 *    화면 귀퉁이에 «예시 자료 · 지어낸 이름»을 단다. 오늘은 Hi-fi 와 같은 2026-12-10(목).
 * 세트는 저장소 밖 자료(`LISTENING_PRACTICE_DEV_ROOT`)가 있으면 그 세트의 **번호 · 유형 · 정답 번호 · 문장 수**만 받아
 * 쓰고(글은 그 자리에서 미리 듣기로만 읽는다), 시연 숙제가 쓰는 학년(중1 · 중2 · 고1)의 빈 자리는 지어낸 세트로 채운다.
 */
import {
  LISTENING_PRACTICE_SET_KINDS,
  type ListeningPracticeGrade,
  type ListeningPracticeSet,
  type ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import type { PracticeHomeworkMode } from "@/contracts/listeningPracticeSteps.contract";
import type { ItemRecord } from "@/lib/english/listening/practice/flow";
import {
  addDays,
  homeworkDates,
  homeworkSequence,
  planForDate,
  type PlannedItem,
} from "@/lib/english/listening/practice/homework";
import type { ClassOption, FirstTryMark, HomeworkSettings } from "./source";

export const DEMO_TODAY = "2026-12-10";
export const DEMO_ACADEMY = "지어낸 영어학원";

/** 세트 한 벌의 요약 — 글은 없다 */
export interface DemoSet {
  setId: string;
  grade: ListeningPracticeGrade;
  year: 2025 | 2026;
  round: 1 | 2;
  kind: ListeningPracticeSetKind;
  durationMs: number;
  /** 지어낸 세트(음원 없음) */
  fabricated: boolean;
  items: {
    itemId: string;
    number: number;
    type: string;
    answer: number;
    choices: number;
    sentences: number;
  }[];
}

// ── 씨앗 있는 난수(결정적) ──
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 결정적 UUID(판 5 · 변형 8 자리) — 계약의 `z.uuid()` 를 지난다 */
export function demoUuid(seed: string): string {
  const hex = [0, 1, 2, 3]
    .map((k) => hash(`${seed}#${k}`).toString(16).padStart(8, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-8${hex.slice(
    17,
    20,
  )}-${hex.slice(20, 32)}`;
}

// ── 반 · 학생 ──
const NAMES = {
  mid2: [
    "윤채원",
    "강서윤",
    "신유나",
    "정하율",
    "서예준",
    "김도현",
    "장민서",
    "박지후",
    "최준호",
    "남궁하린",
    "이건우",
    "오태민",
  ],
  mid1: [
    "권나은",
    "문서진",
    "배하준",
    "송지아",
    "안도윤",
    "양서아",
    "엄시우",
    "유하은",
    "임건",
    "전소율",
  ],
  mid3: [
    "조은호",
    "진다인",
    "차유찬",
    "채서영",
    "하도경",
    "한결",
    "허윤아",
    "홍시온",
    "황보민",
  ],
  high1: [
    "고은채",
    "구민혁",
    "노하람",
    "도지원",
    "류서하",
    "마준서",
    "반예린",
    "변우진",
  ],
} as const;
/**
 * 큰 반 장면(`?scene=big` — 검토 F3 · F4): 30명 · 매일 숙제 + 몇 명은 월 ~ 토 숙제를 하나 더(합격선이 다른 숙제 둘).
 * 인쇄가 «한 달 31칸 · 숙제 둘 · 30명»에서 잘리지 않는지 재는 자리다. 이름은 지어낸 것.
 */
const BIG_NAMES = [
  "강다온",
  "강해솔",
  "곽지안",
  "길서후",
  "김가람",
  "김로운",
  "나윤슬",
  "남도하",
  "모하린",
  "민채운",
  "박누리",
  "방시안",
  "백이든",
  "서다솜",
  "석지율",
  "성하랑",
  "손예솔",
  "신라온",
  "안채비",
  "어진솔",
  "연서율",
  "오나래",
  "용하진",
  "우소담",
  "위주안",
  "윤다올",
  "이새벽",
  "장리아",
  "정온유",
  "추아람",
] as const;
const ALL_NAMES = { ...NAMES, big: BIG_NAMES };
export type DemoClassKey = keyof typeof ALL_NAMES;
const CLASS_NAMES: Record<DemoClassKey, string> = {
  mid2: "중2 화목반",
  mid1: "중1 월수금반",
  mid3: "중3 화목반",
  high1: "고1 토요반",
  big: "고1 매일반",
};
const classOption = (key: DemoClassKey): ClassOption => ({
  id: demoUuid(`class:${key}`),
  name: CLASS_NAMES[key],
  students: ALL_NAMES[key].map((name) => ({
    id: demoUuid(`student:${name}`),
    name,
  })),
});
export const DEMO_CLASSES: ClassOption[] = (
  Object.keys(NAMES) as (keyof typeof NAMES)[]
).map(classOption);
/** 큰 반 장면의 반 — 기본 넷 + 큰 반 */
export const DEMO_BIG_CLASSES: ClassOption[] = [
  ...DEMO_CLASSES,
  classOption("big"),
];
export const demoClass = (key: DemoClassKey) => classOption(key);
export const demoStudentId = (name: string) => demoUuid(`student:${name}`);
/** 숙제의 대상 — 반 학생(그 반 id) + 따로 넣은 학생(반 없음). 반이 없으면(`null`) 따로 넣은 학생만 */
export function homeworkStudents(h: {
  classKey: DemoClassKey | null;
  extra?: readonly string[];
}): { studentId: string; name: string; classId: string | null }[] {
  const cls = h.classKey ? demoClass(h.classKey) : null;
  return [
    ...(cls?.students ?? []).map((s) => ({
      studentId: s.id,
      name: s.name,
      classId: cls!.id,
    })),
    ...(h.extra ?? []).map((name) => ({
      studentId: demoStudentId(name),
      name,
      classId: null,
    })),
  ];
}

// ── 지어낸 세트 ──
/** 유형의 차례(문항 번호 1 ~ 20) — 학교급마다 한 벌. 글이 아니라 유형 이름이다 */
const MIDDLE_TYPES = [
  "visual",
  "visual",
  "visual",
  "purpose",
  "detail",
  "number",
  "detail",
  "emotion",
  "detail",
  "gist",
  "detail",
  "detail",
  "location",
  "detail",
  "detail",
  "detail",
  "detail",
  "relationship",
  "reply",
  "reply",
];
const HIGH_TYPES = [
  "reply",
  "reply",
  "reply",
  "gist",
  "purpose",
  "opinion",
  "opinion",
  "relationship",
  "visual",
  "detail",
  "detail",
  "number",
  "detail",
  "detail",
  "visual",
  "reply",
  "reply",
  "reply",
  "gist",
  "detail",
];
const SENTENCE_MS = 2600;
const SENTENCE_GAP_MS = 400;

export function fabricatedSet(
  grade: ListeningPracticeGrade,
  year: 2025 | 2026,
  round: 1 | 2,
  kind: ListeningPracticeSetKind,
): DemoSet {
  const key = `${grade}:${year}:${round}:${kind}`;
  const types = grade.startsWith("middle") ? MIDDLE_TYPES : HIGH_TYPES;
  const next = rng(`set:${key}`);
  const items = types.map((type, k) => ({
    itemId: demoUuid(`item:${key}:${k + 1}`),
    number: k + 1,
    type,
    answer: 1 + Math.floor(next() * 5),
    choices: 5,
    sentences: 4 + Math.floor(next() * 5),
  }));
  const durationMs = items.reduce(
    (ms, item) => ms + item.sentences * (SENTENCE_MS + SENTENCE_GAP_MS) + 1000,
    0,
  );
  return {
    setId: demoUuid(`set:${key}`),
    grade,
    year,
    round,
    kind,
    durationMs,
    fabricated: true,
    items,
  };
}

/**
 * 지어낸 발문 — «예시 · »로 시작해 가짜라는 것이 드러난다. 목록(`demoItems.ts`)과 본문이 같은 글을 쓴다.
 * 유형마다 둘 · 긴 것 하나(목록이 긴 발문을 어떻게 자르는지 보는 자리).
 */
const PROMPTS: Record<string, readonly string[]> = {
  gist: [
    "무엇에 관한 이야기인지 고르시오.",
    "남자가 하는 말의 요지를 고르시오.",
  ],
  purpose: [
    "여자가 전화한 까닭을 고르시오.",
    "안내 방송을 하는 까닭을 고르시오.",
  ],
  opinion: ["남자의 생각으로 알맞은 것을 고르시오.", "여자의 의견을 고르시오."],
  detail: [
    "남자가 할 일을 고르시오.",
    "행사에 관한 말 가운데 맞지 않는 것을 고르시오.",
    "두 사람이 학교 텃밭에 심을 것을 정하면서 나눈 이야기를 끝까지 듣고, 여자가 토요일 아침에 한 선생님을 만나기 전에 먼저 하기로 한 일로 가장 알맞은 것을 고르시오. 단, 남자가 하기로 한 일은 답이 아닙니다.",
  ],
  inference: ["여자가 이어서 할 일을 짐작해 고르시오."],
  number: ["남자가 낼 돈을 고르시오.", "두 사람이 만날 시각을 고르시오."],
  relationship: ["두 사람의 사이를 고르시오."],
  location: ["두 사람이 있는 곳을 고르시오."],
  emotion: ["여자의 기분을 고르시오."],
  sequence: ["일이 일어난 차례를 고르시오."],
  reply: [
    "여자의 마지막 말에 이어질 남자의 말을 고르시오.",
    "알맞은 대답을 고르시오.",
  ],
  visual: [
    "그림에서 두 사람이 찾는 것을 고르시오.",
    "표를 보면서 두 사람이 고른 것을 고르시오.",
  ],
};
export function demoPrompt(type: string, seed: string): string {
  const list = PROMPTS[type] ?? PROMPTS.detail!;
  return `예시 · ${list[hash(seed) % list.length]}`;
}

/** 지어낸 영어 문장 — 기출 대본이 아니다 */
const LINES: [string, string, string][] = [
  [
    "W",
    "Are you ready for the science fair next week?",
    "다음 주 과학 박람회 준비됐어?",
  ],
  [
    "M",
    "Almost. I still need to paint the poster.",
    "거의. 아직 포스터를 칠해야 해.",
  ],
  [
    "W",
    "I can lend you my brushes after school.",
    "방과 후에 내 붓을 빌려줄게.",
  ],
  [
    "M",
    "Thanks. Let's meet at the art room at four.",
    "고마워. 네 시에 미술실에서 만나자.",
  ],
  [
    "W",
    "The bus to the museum leaves every twenty minutes.",
    "박물관 가는 버스는 이십 분마다 떠나.",
  ],
  [
    "M",
    "Then we should take the one at ten forty.",
    "그럼 열 시 사십 분 버스를 타야겠다.",
  ],
  [
    "W",
    "Don't forget to bring your student card.",
    "학생증 가져오는 거 잊지 마.",
  ],
  [
    "M",
    "I left it in my locker, so I'll get it first.",
    "사물함에 두고 와서 먼저 가지러 갈게.",
  ],
  [
    "W",
    "How about planting tomatoes in the school garden?",
    "학교 텃밭에 토마토를 심는 건 어때?",
  ],
  [
    "M",
    "Good idea, but we need to ask Ms. Han first.",
    "좋은 생각이야. 그런데 한 선생님께 먼저 여쭤 봐야 해.",
  ],
  [
    "W",
    "The concert tickets were cheaper on Tuesday.",
    "콘서트 표는 화요일에 더 쌌어.",
  ],
  [
    "M",
    "I'll buy two tickets for my sister and me.",
    "누나랑 나를 위해 표 두 장을 살게.",
  ],
];

/** 지어낸 세트의 계약 꼴 — 시연 · 시험의 미리 듣기와 대본 보기가 읽는다 */
export function fabricatedPracticeSet(set: DemoSet): ListeningPracticeSet {
  const assetId = demoUuid(`audio:${set.setId}`);
  let at = 0;
  return {
    setId: set.setId,
    grade: set.grade,
    year: set.year,
    round: set.round,
    kind: set.kind,
    approval: { ...LISTENING_SOURCE_APPROVAL_D166 },
    items: set.items.map((item) => {
      const start = at;
      const sentences = Array.from({ length: item.sentences }, (_, index) => {
        const line = LINES[(item.number * 3 + index) % LINES.length]!;
        const s = at;
        at += SENTENCE_MS;
        const sentence = {
          index,
          speaker: line[0],
          en: line[1],
          ko: line[2],
          startMs: s,
          endMs: at,
        };
        at += SENTENCE_GAP_MS;
        return sentence;
      });
      at += 1000;
      return {
        itemId: item.itemId,
        number: item.number,
        type: item.type as ListeningPracticeSet["items"][number]["type"],
        stemKo: demoPrompt(item.type, item.itemId),
        choices: Array.from({ length: item.choices }, (_, k) => ({
          kind: "text" as const,
          text: `지어낸 보기 ${k + 1}`,
        })),
        answer: item.answer,
        audio: { assetId, startMs: start, endMs: at - 1000 + 600 },
        sentences,
      };
    }),
  };
}
export const fabricatedAudioId = (setId: string) => demoUuid(`audio:${setId}`);

/** 시연 숙제가 쓰는 학년 — 이 학년의 빈 자리만 지어낸 세트로 채운다 */
const FILL_GRADES: readonly ListeningPracticeGrade[] = [
  "middle1",
  "middle2",
  "high1",
];
export function demoCatalog(real: readonly DemoSet[]): DemoSet[] {
  const key = (s: Pick<DemoSet, "grade" | "year" | "round" | "kind">) =>
    `${s.grade}:${s.year}:${s.round}:${s.kind}`;
  const have = new Set(real.map(key));
  const out = [...real];
  for (const grade of FILL_GRADES)
    for (const year of [2025, 2026] as const)
      for (const round of [1, 2] as const)
        for (const kind of LISTENING_PRACTICE_SET_KINDS)
          if (!have.has(key({ grade, year, round, kind })))
            out.push(fabricatedSet(grade, year, round, kind));
  return out;
}

// ── 숙제 셋 ──
export interface DemoHomework {
  homeworkId: string;
  revision: number;
  createdAt: string;
  cancelledAt: string | null;
  settings: HomeworkSettings;
  /** 반 — `null` 이면 따로 넣은 학생만 */
  classKey: DemoClassKey | null;
  /** 반 밖에서 따로 넣은 학생(이름) */
  extra?: readonly string[];
  /** 푸는 방식 — 없으면 한 문항씩 */
  mode?: PracticeHomeworkMode;
}
const base = {
  dictationForm: "basic" as const,
  retryBelowPass: true,
  afterRounds: "nextLevel" as const,
};
export const DEMO_HOMEWORKS: DemoHomework[] = [
  {
    homeworkId: demoUuid("homework:mid2"),
    revision: 1,
    createdAt: "2026-10-29T06:10:00.000Z",
    cancelledAt: null,
    classKey: "mid2",
    settings: {
      ...base,
      start: { mode: "round", grade: "middle2", year: 2025, round: 1 },
      kind: "original",
      weekdays: [1, 2, 3, 4, 5],
      itemsPerDay: 5,
      startDate: "2026-11-02",
      endDate: "2026-12-11",
      dictationScope: "wrongOnly",
      passMark: 70,
    },
  },
  {
    homeworkId: demoUuid("homework:mid1"),
    revision: 1,
    createdAt: "2026-11-12T05:00:00.000Z",
    cancelledAt: null,
    classKey: "mid1",
    settings: {
      ...base,
      start: { mode: "round", grade: "middle1", year: 2025, round: 2 },
      kind: "low",
      weekdays: [1, 3, 5],
      itemsPerDay: 4,
      startDate: "2026-11-16",
      endDate: "2026-12-25",
      dictationScope: "all",
      dictationForm: "advanced",
      passMark: 80,
    },
  },
  {
    homeworkId: demoUuid("homework:high1"),
    revision: 1,
    createdAt: "2026-11-04T05:00:00.000Z",
    cancelledAt: null,
    classKey: "high1",
    extra: ["서예준"],
    settings: {
      ...base,
      start: { mode: "type", type: "detail", grades: ["high1"] },
      kind: "original",
      weekdays: [6],
      itemsPerDay: 10,
      startDate: "2026-11-07",
      endDate: "2026-12-26",
      dictationScope: "none",
      passMark: 70,
    },
  },
];
/** «실전처럼» 장면의 숙제 — 기본 셋에서 중2 반의 과제만 «실전처럼»으로 낸 것(받아쓰기 없음) */
export const DEMO_EXAM_HOMEWORKS: DemoHomework[] = DEMO_HOMEWORKS.map((h) =>
  h.classKey === "mid2"
    ? {
        ...h,
        mode: "exam",
        settings: { ...h.settings, dictationScope: "none" },
      }
    : h,
);
/** 큰 반 장면의 숙제 — 기본 셋 + 매일 숙제(30명) + 월 ~ 토 숙제(그중 여섯 명 · 합격선 80) */
export const DEMO_BIG_HOMEWORKS: DemoHomework[] = [
  ...DEMO_HOMEWORKS,
  {
    homeworkId: demoUuid("homework:big"),
    revision: 1,
    createdAt: "2026-10-30T05:00:00.000Z",
    cancelledAt: null,
    classKey: "big",
    settings: {
      ...base,
      start: { mode: "round", grade: "high1", year: 2025, round: 1 },
      kind: "original",
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      itemsPerDay: 3,
      startDate: "2026-11-01",
      endDate: "2026-12-31",
      dictationScope: "wrongOnly",
      passMark: 70,
    },
  },
  {
    homeworkId: demoUuid("homework:big-extra"),
    revision: 1,
    createdAt: "2026-10-31T05:00:00.000Z",
    cancelledAt: null,
    classKey: null,
    extra: BIG_NAMES.slice(0, 6),
    settings: {
      ...base,
      start: { mode: "type", type: "detail", grades: ["high1"] },
      kind: "low",
      weekdays: [1, 2, 3, 4, 5, 6],
      itemsPerDay: 2,
      startDate: "2026-11-02",
      endDate: "2026-12-26",
      dictationScope: "all",
      passMark: 80,
    },
  },
  // 숙제가 넷(설정이 다 다름)인 학생 — 머리 숙제 줄이 길어지는 장(4차 검토 4S2 · shots.mjs)
  {
    homeworkId: demoUuid("homework:big-wide-1"),
    revision: 1,
    createdAt: "2026-10-31T06:00:00.000Z",
    cancelledAt: null,
    classKey: null,
    extra: [BIG_NAMES[6]!],
    settings: {
      ...base,
      start: { mode: "round", grade: "high1", year: 2026, round: 1 },
      kind: "original",
      weekdays: [1, 3, 5],
      itemsPerDay: 4,
      startDate: "2026-11-03",
      endDate: "2026-12-31",
      dictationScope: "none",
      passMark: 70,
    },
  },
  // 숙제가 넷(설정이 다 다름)인 학생 — 머리 숙제 줄이 길어지는 장(4차 검토 4S2 · shots.mjs)
  {
    homeworkId: demoUuid("homework:big-wide-2"),
    revision: 1,
    createdAt: "2026-10-31T06:00:00.000Z",
    cancelledAt: null,
    classKey: null,
    extra: [BIG_NAMES[6]!],
    settings: {
      ...base,
      start: { mode: "type", type: "purpose", grades: ["high1"] },
      kind: "mid",
      weekdays: [2, 4],
      itemsPerDay: 5,
      startDate: "2026-11-04",
      endDate: "2026-12-31",
      dictationScope: "wrongOnly",
      passMark: 80,
    },
  },
  // 숙제가 넷(설정이 다 다름)인 학생 — 머리 숙제 줄이 길어지는 장(4차 검토 4S2 · shots.mjs)
  {
    homeworkId: demoUuid("homework:big-wide-3"),
    revision: 1,
    createdAt: "2026-10-31T06:00:00.000Z",
    cancelledAt: null,
    classKey: null,
    extra: [BIG_NAMES[6]!],
    settings: {
      ...base,
      start: { mode: "type", type: "visual", grades: ["high1"] },
      kind: "high",
      weekdays: [6, 7],
      itemsPerDay: 2,
      startDate: "2026-11-07",
      endDate: "2026-12-31",
      dictationScope: "all",
      passMark: 90,
    },
  },
];

// ── 기록 ──
export interface DemoRecord {
  homeworkId: string;
  studentId: string;
  date: string;
  itemId: string;
  setId: string;
  record: ItemRecord;
  late: boolean;
  /** 늦게 냈으면 낸 날 */
  lateOn: string | null;
  firstChoice: number;
  answer: number;
  firstTry: FirstTryMark;
}
export interface DemoExam {
  studentId: string;
  setId: string;
  finishedAt: string;
  correct: number;
  total: number;
  timeUp: boolean;
}

/**
 * 중2 화목반 11월 — Hi-fi final-2 의 칸 그대로(o 다 함 · p 일부 · x 안 함 · l 늦게 다 함). 11월 숙제 날 21.
 * 12월은 씨앗 난수로 · 12-09 는 남궁하린 · 이건우 · 오태민이 안 했다 · 오늘(12-10)은 다섯이 아직.
 */
const NOVEMBER: Record<string, string> = {
  윤채원: "ooooo ooooo ooooo ooooo o",
  강서윤: "ooxoo ooooo ooooo oooop o",
  신유나: "ooooo ooooo ooooo ooooo x",
  정하율: "xoooo ooooo ooooo ooooo o",
  서예준: "ppooo ooooo olpoo ooooo o",
  김도현: "ooooo oooop ooooo olooo o",
  장민서: "ooooo oooop ooooo ooooo p",
  박지후: "ooopo ooxlp ooooo oooop x",
  최준호: "ooooo oopxo oxolx oopoo o",
  남궁하린: "xoxpp oxooo ooooo xoolo o",
  이건우: "ooxox plxpo oopxo oolop x",
  오태민: "xpxlo xxxpo xxoxo oxxpo o",
};
/** 학생마다 처음 답이 맞을 확률 · 받아쓰기 실력 */
const ABILITY: Record<string, number> = {
  윤채원: 0.81,
  강서윤: 0.68,
  신유나: 0.86,
  정하율: 0.69,
  서예준: 0.64,
  김도현: 0.74,
  장민서: 0.62,
  박지후: 0.56,
  최준호: 0.66,
  남궁하린: 0.64,
  이건우: 0.51,
  오태민: 0.52,
};
const MISSED_LAST = new Set(["남궁하린", "이건우", "오태민"]);
const NOT_YET_TODAY = new Set([
  "남궁하린",
  "이건우",
  "오태민",
  "박지후",
  "최준호",
]);

function itemRecord(
  next: () => number,
  correct: boolean,
  sentences: number,
  settings: HomeworkSettings,
  ability: number,
): ItemRecord {
  const heardCounts = Array.from({ length: sentences }, () => 0);
  if (!correct) {
    const replays = 1 + Math.floor(next() * 4);
    for (let k = 0; k < replays; k++)
      heardCounts[Math.floor(next() * sentences)]! +=
        1 + (next() < 0.3 ? 1 : 0);
  } else if (next() < 0.25) heardCounts[Math.floor(next() * sentences)]! += 1;
  const dictates =
    settings.dictationScope === "all" ||
    (settings.dictationScope === "wrongOnly" && !correct);
  let first: number | null = null;
  let last: number | null = null;
  let attempts = 0;
  if (dictates) {
    first = Math.max(
      40,
      Math.min(100, Math.round((ability * 100 + (next() - 0.4) * 40) / 5) * 5),
    );
    attempts = 1;
    last = first;
    if (first < settings.passMark && settings.retryBelowPass) {
      attempts = 2;
      last = Math.min(100, settings.passMark + 5 + Math.floor(next() * 4) * 5);
    }
  }
  return {
    done: true,
    firstTryCorrect: correct,
    wrongCount: correct ? 0 : 1 + (next() < 0.3 ? 1 : 0),
    sentencePlays: heardCounts.reduce((a, b) => a + b, 0),
    heardCounts,
    translationUsed: next() < 0.2,
    dictationForm: dictates ? settings.dictationForm : null,
    dictationScore: last,
    dictationPassed: last === null ? null : last >= settings.passMark,
    dictationFirstScore: first,
    dictationFirstPassed: first === null ? null : first >= settings.passMark,
    dictationAttempts: attempts,
    elapsedMs: 60_000 + Math.floor(next() * 120_000),
  };
}

/** 그날의 칸 — 중2 화목반은 위 표, 나머지는 씨앗 난수 */
function plannedMark(
  homework: DemoHomework,
  name: string,
  date: string,
  index: number,
  next: () => number,
): "o" | "p" | "x" | "l" | "t" {
  if (date === DEMO_TODAY)
    return homework.classKey === "mid2" && NOT_YET_TODAY.has(name) ? "t" : "o";
  if (homework.classKey === "mid2") {
    if (date < "2026-12-01")
      return (NOVEMBER[name]!.replaceAll(" ", "")[index] ?? "o") as "o";
    if (date === "2026-12-09" && MISSED_LAST.has(name)) return "x";
  }
  const ability = ABILITY[name] ?? 0.7;
  const r = next();
  if (r < (1 - ability) * 0.18) return "x";
  if (r < (1 - ability) * 0.32) return "p";
  if (r < (1 - ability) * 0.4) return "l";
  return "o";
}

export function demoRecords(
  catalog: readonly DemoSet[],
  homeworks: readonly DemoHomework[] = DEMO_HOMEWORKS,
): {
  records: DemoRecord[];
  exams: DemoExam[];
} {
  const sets = catalog.map((s) => ({
    setId: s.setId,
    grade: s.grade,
    year: s.year,
    round: s.round,
    kind: s.kind,
    items: s.items.map(({ itemId, number, type }) => ({
      itemId,
      number,
      type,
    })),
  }));
  const items = new Map(
    catalog.flatMap((s) =>
      s.items.map((i) => [i.itemId, { ...i, setId: s.setId }] as const),
    ),
  );
  const records: DemoRecord[] = [];
  const exams: DemoExam[] = [];
  for (const homework of homeworks) {
    const sequence: PlannedItem[] = homeworkSequence(homework.settings, sets);
    const dates = homeworkDates(
      homework.settings,
      sequence,
      homework.settings.startDate,
      DEMO_TODAY,
    );
    for (const { studentId, name } of homeworkStudents(homework)) {
      const student = { id: studentId, name };
      const ability =
        ABILITY[student.name] ?? 0.55 + (hash(student.name) % 30) / 100;
      const next = rng(`records:${homework.homeworkId}:${student.id}`);
      let novemberIndex = 0;
      for (const date of dates) {
        const planned = plannedMark(
          homework,
          student.name,
          date,
          date < "2026-12-01" ? novemberIndex : -1,
          next,
        );
        // «실전처럼»은 하루 몫을 끝까지 쳐야 기록이 된다 — 일부만 한 날이 없다
        const mark =
          homework.mode === "exam" && planned === "p" ? "o" : planned;
        if (date >= "2026-11-01" && date < "2026-12-01") novemberIndex++;
        if (mark === "x" || mark === "t") continue;
        const plan = planForDate(homework.settings, sequence, date);
        const count =
          mark === "p"
            ? 1 + Math.floor(next() * (plan.length - 1))
            : plan.length;
        const lateOn =
          mark === "l" ? addDays(date, 1 + Math.floor(next() * 3)) : null;
        for (const p of plan.slice(0, count)) {
          const item = items.get(p.itemId)!;
          // 몇 문항은 숙제 전에 혼자 연습에서 먼저 풀었다(첫 답이 앞선 판)
          const earlier =
            student.name === "김도현" &&
            item.number % 7 === 3 &&
            date < "2026-11-20";
          const correct = next() < ability;
          const firstChoice = correct
            ? item.answer
            : 1 +
              ((item.answer + Math.floor(next() * (item.choices - 1))) %
                item.choices);
          records.push({
            homeworkId: homework.homeworkId,
            studentId: student.id,
            date,
            itemId: p.itemId,
            setId: p.setId,
            record: itemRecord(
              next,
              correct,
              item.sentences,
              homework.settings,
              ability,
            ),
            late: lateOn !== null,
            lateOn,
            firstChoice,
            answer: item.answer,
            firstTry: {
              correct,
              kind: earlier ? "self" : "homework",
              date: earlier ? addDays(date, -3) : date,
              earlier,
            },
          });
        }
      }
      // 실전 — 11월에 한두 번
      const tries = 1 + (hash(student.id) % 2);
      for (let k = 0; k < tries; k++) {
        const set =
          sequence[
            (k * 20 + (hash(student.name) % 3) * 20) %
              Math.max(1, sequence.length)
          ];
        if (!set) continue;
        const total = 20;
        const correct = Math.max(
          5,
          Math.min(total, Math.round(total * (ability + (next() - 0.5) * 0.2))),
        );
        exams.push({
          studentId: student.id,
          setId: set.setId,
          finishedAt: `2026-11-${String(12 + k * 11).padStart(2, "0")}T09:${String(
            10 + k * 7,
          ).padStart(2, "0")}:00.000Z`,
          correct,
          total,
          timeUp: k === 1 && next() < 0.5,
        });
      }
    }
  }
  return { records, exams };
}
