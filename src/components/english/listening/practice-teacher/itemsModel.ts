/**
 * «듣기 문항» 화면의 낱말과 작은 셈(2026-12-22) — 조건 ↔ 찾기 계약 · 묶음 한 줄로 모으기 · 담기 · 메타데이터 줄.
 * 개수(`facets`)와 맞는 문항 수는 서버가 센 것을 그대로 보인다. 화면이 다시 세지 않는다.
 */
import {
  ENGLISH_ITEM_DIFFICULTY_LABELS,
  ENGLISH_ITEM_GRAMMAR,
  ENGLISH_ITEM_THEMES,
  ENGLISH_PICKED_ITEMS_MAX,
  englishPickedItemsSchema,
  type EnglishItemOrigin,
  type EnglishItemQuery,
  type EnglishItemRef,
  type EnglishItemRow,
  type EnglishItemSetRow,
  type EnglishListeningMetadata,
} from "@/contracts/englishItem.contract";
import {
  ENGLISH_GRADES,
  type EnglishGrade,
} from "@/contracts/english.contract";
import {
  LISTENING_QUESTION_TYPE_LABELS,
  type ListeningQuestionMetadata,
} from "@/contracts/englishListeningMetadata.contract";
import type { ListeningPracticeSetKind } from "@/contracts/listeningPractice.contract";
import { ENGLISH_ABILITY_DOMAIN_LABELS } from "@/lib/exam-analysis/english/constants";
import { KIND_LONG, KINDS } from "./model";
import type { PickedPrefill } from "./HomeworkForm";

type Difficulty = keyof typeof ENGLISH_ITEM_DIFFICULTY_LABELS;
type Theme = keyof typeof ENGLISH_ITEM_THEMES;
type ListeningType = ListeningQuestionMetadata["questionType"];
type Ability = NonNullable<EnglishListeningMetadata["ability"]>;

// ── 고를 수 있는 값 ──
/** 듣기에 오는 출처 여섯 — «원문 복원»은 지문형에만 있다 */
export const ORIGIN_OPTIONS: readonly (readonly [EnglishItemOrigin, string])[] =
  [
    ["national", "실제 기출"],
    ["national_variant", "기출 변형"],
    ["bank", "은행"],
    ["ai", "AI로 만든 것"],
    ["authored", "직접 쓴 것"],
    ["pdf", "문제지에서 가져온 것"],
  ];
const originLabels = new Map<string, string>(ORIGIN_OPTIONS);
export const originLabel = (origin: string) =>
  originLabels.get(origin) ?? "원문 복원";
export const GRADE_OPTIONS = ENGLISH_GRADES.map((g) => [g, g] as const);
export const DIFFICULTY_OPTIONS = Object.entries(
  ENGLISH_ITEM_DIFFICULTY_LABELS,
) as [Difficulty, string][];
export const TYPE_OPTIONS = Object.entries(LISTENING_QUESTION_TYPE_LABELS) as [
  ListeningType,
  string,
][];
export const THEME_OPTIONS = Object.entries(ENGLISH_ITEM_THEMES) as [
  Theme,
  string,
][];
export const ABILITY_OPTIONS = Object.entries(
  ENGLISH_ABILITY_DOMAIN_LABELS,
) as [Ability, string][];
export const ROUND_OPTIONS = [
  [1, "1회"],
  [2, "2회"],
] as const;
/** 빠르기(분당 낱말) · 길이(대본 낱말 수) — 끝 값까지 그 칸에 든다 */
export const SPEED_BANDS = {
  slow: { label: "분당 120낱말까지", range: [0, 120] },
  normal: { label: "분당 121 ~ 150낱말", range: [121, 150] },
  fast: { label: "분당 151낱말부터", range: [151, 100_000] },
} as const;
export const LENGTH_BANDS = {
  short: { label: "60낱말까지", range: [0, 60] },
  normal: { label: "61 ~ 120낱말", range: [61, 120] },
  long: { label: "121낱말부터", range: [121, 100_000] },
} as const;
export type SpeedBand = keyof typeof SPEED_BANDS;
export type LengthBand = keyof typeof LENGTH_BANDS;

export type ItemView = "items" | "sets";
export type ItemSort = NonNullable<EnglishItemQuery["sort"]>;
export const SORT_OPTIONS: readonly (readonly [ItemSort, string])[] = [
  ["recent", "최근 것부터"],
  ["source", "최근 회차부터"],
  ["difficulty", "쉬운 것부터"],
  ["least_used", "덜 낸 것부터"],
];

// ── 조건 ──
export interface ItemFilters {
  q: string;
  origins: EnglishItemOrigin[];
  grades: EnglishGrade[];
  difficulties: Difficulty[];
  types: ListeningType[];
  themes: Theme[];
  years: number[];
  rounds: number[];
  abilities: Ability[];
  speed: SpeedBand | null;
  length: LengthBand | null;
  unused: boolean;
  mine: boolean;
}
export const EMPTY_FILTERS: ItemFilters = {
  q: "",
  origins: [],
  grades: [],
  difficulties: [],
  types: [],
  themes: [],
  years: [],
  rounds: [],
  abilities: [],
  speed: null,
  length: null,
  unused: false,
  mine: false,
};
/** 여럿 고르는 칸 — 칸 안은 «또는» */
export type ManyKey =
  | "origins"
  | "grades"
  | "difficulties"
  | "types"
  | "themes"
  | "years"
  | "rounds"
  | "abilities";
export function toggleFilter<K extends ManyKey>(
  filters: ItemFilters,
  key: K,
  value: ItemFilters[K][number],
): ItemFilters {
  const list = filters[key] as (typeof value)[];
  return {
    ...filters,
    [key]: list.includes(value)
      ? list.filter((v) => v !== value)
      : [...list, value],
  };
}

export function toItemQuery(
  filters: ItemFilters,
  view: ItemView,
  sort: ItemSort,
): EnglishItemQuery {
  const q = filters.q.trim();
  const many = <T>(list: readonly T[]) => (list.length ? [...list] : undefined);
  const query: EnglishItemQuery = {
    skill: "listening",
    view,
    sort,
    q: q || undefined,
    origins: many(filters.origins),
    grades: many(filters.grades),
    difficulties: many(filters.difficulties),
    types: many(filters.types),
    themes: many(filters.themes),
    years: many(filters.years),
    rounds: many(filters.rounds),
    abilities: many(filters.abilities),
    wordsPerMinute: filters.speed
      ? [...SPEED_BANDS[filters.speed].range]
      : undefined,
    words: filters.length ? [...LENGTH_BANDS[filters.length].range] : undefined,
    unused: filters.unused || undefined,
    mine: filters.mine || undefined,
  };
  // 빈 칸은 주소에 싣지 않는다
  return Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined),
  ) as EnglishItemQuery;
}

/** 목록 위에 모이는 «고른 조건» 한 칸 */
export interface FilterChip {
  key: keyof ItemFilters;
  value: string | number | null;
  label: string;
}
export function filterChips(filters: ItemFilters): FilterChip[] {
  const chips: FilterChip[] = [];
  const q = filters.q.trim();
  if (q) chips.push({ key: "q", value: null, label: `«${q}»` });
  const many = (
    key: ManyKey,
    options: readonly (readonly [string | number, string])[],
  ) => {
    for (const value of filters[key])
      chips.push({
        key,
        value,
        label: options.find(([v]) => v === value)?.[1] ?? String(value),
      });
  };
  many("origins", ORIGIN_OPTIONS);
  many("grades", GRADE_OPTIONS);
  many("difficulties", DIFFICULTY_OPTIONS);
  many("types", TYPE_OPTIONS);
  many("themes", THEME_OPTIONS);
  many("years", []);
  many("rounds", ROUND_OPTIONS);
  many("abilities", ABILITY_OPTIONS);
  if (filters.speed)
    chips.push({
      key: "speed",
      value: null,
      label: SPEED_BANDS[filters.speed].label,
    });
  if (filters.length)
    chips.push({
      key: "length",
      value: null,
      label: LENGTH_BANDS[filters.length].label,
    });
  if (filters.unused)
    chips.push({ key: "unused", value: null, label: "낸 적 없음" });
  if (filters.mine) chips.push({ key: "mine", value: null, label: "내 것" });
  return chips;
}
export function clearChip(filters: ItemFilters, chip: FilterChip): ItemFilters {
  if (chip.value === null)
    return { ...filters, [chip.key]: EMPTY_FILTERS[chip.key] };
  return {
    ...filters,
    [chip.key]: (filters[chip.key] as (string | number)[]).filter(
      (v) => v !== chip.value,
    ),
  };
}

// ── 묶음 ──
const DIFFICULTY_KIND: Record<Difficulty, ListeningPracticeSetKind> = {
  low: "low",
  mid: "mid",
  high: "high",
};
/** 회차 안의 자리 — 실제 기출 · 변형 하 · 중 · 상. 그 밖의 묶음은 null */
export function setKind(
  set: Pick<EnglishItemSetRow, "origin" | "difficulty">,
): ListeningPracticeSetKind | null {
  if (set.origin === "national") return "original";
  if (set.origin === "national_variant" && set.difficulty)
    return DIFFICULTY_KIND[set.difficulty];
  return null;
}
export interface FamilyRow {
  key: string;
  title: string;
  grade: EnglishGrade;
  /** 회차의 네 칸 — 빈 자리는 `set: null`. 만든 자료는 빈 배열 */
  cells: {
    kind: ListeningPracticeSetKind;
    label: string;
    set: EnglishItemSetRow | null;
  }[];
  sets: EnglishItemSetRow[];
}
/**
 * 같은 `family` 를 한 줄로 — 줄의 차례는 처음 나온 차례(서버의 차례)다.
 * `kindOf` 는 회차 안의 자리를 확실히 아는 쪽(연습 세트 목록) — 교사가 한 문항의 난이도를 고치면 묶음의 난이도가 비어, 그것만 보면
 * 변형 칸이 제자리를 잃는다.
 */
export function familyRows(
  sets: readonly EnglishItemSetRow[],
  kindOf: (setId: string) => ListeningPracticeSetKind | null = () => null,
): FamilyRow[] {
  const rows: FamilyRow[] = [];
  const byFamily = new Map<string, FamilyRow>();
  for (const set of sets) {
    const kind = set.family ? (kindOf(set.setId) ?? setKind(set)) : null;
    if (!set.family || !kind) {
      rows.push({
        key: set.setId,
        title: set.title,
        grade: set.grade,
        cells: [],
        sets: [set],
      });
      continue;
    }
    const row = byFamily.get(set.family);
    const cell = row?.cells.find((c) => c.kind === kind);
    if (row && cell && !cell.set) {
      cell.set = set;
      row.sets.push(set);
      continue;
    }
    const next: FamilyRow = {
      // 같은 칸이 이미 찼으면(같은 회차의 다른 판) 버리지 않고 제 줄로
      key: row ? set.setId : set.family,
      title: set.title.split(" · ")[0]!,
      grade: set.grade,
      cells: KINDS.map((k) => ({
        kind: k,
        label: KIND_LONG[k],
        set: k === kind ? set : null,
      })),
      sets: [set],
    };
    if (!row) byFamily.set(set.family, next);
    rows.push(next);
  }
  return rows;
}

// ── 담기 ──
export const refKey = (ref: Pick<EnglishItemRef, "setId" | "itemId">) =>
  `${ref.setId}/${ref.itemId}`;
export const itemKey = (row: Pick<EnglishItemRow, "ref">) => refKey(row.ref);

/** 뒤에 더 담는다 — 이미 담은 것 · 과제로 못 내는 것은 건너뛰고, 한도를 넘는 것은 세어 돌려준다 */
export function addPicks(
  picks: readonly EnglishItemRow[],
  rows: readonly EnglishItemRow[],
): { picks: EnglishItemRow[]; added: number; over: number } {
  const have = new Set(picks.map(itemKey));
  const fresh: EnglishItemRow[] = [];
  for (const row of rows) {
    if (!row.assignable || have.has(itemKey(row))) continue;
    have.add(itemKey(row));
    fresh.push(row);
  }
  const room = Math.max(0, ENGLISH_PICKED_ITEMS_MAX - picks.length);
  const added = fresh.slice(0, room);
  return {
    picks: [...picks, ...added],
    added: added.length,
    over: fresh.length - added.length,
  };
}
export function movePick<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export const listeningOf = (
  row: EnglishItemRow,
): EnglishListeningMetadata | null =>
  row.metadata.skill === "listening" ? row.metadata : null;
export const durationOf = (row: EnglishItemRow) =>
  listeningOf(row)?.audio.durationMs ?? null;

/** 1:02 */
export const lengthText = (ms: number) => {
  const sec = Math.round(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};
/** 2분 20초 · 1분이 안 되면 50초 */
export const minutesText = (ms: number) => {
  const sec = Math.round(ms / 1000);
  return sec < 60 ? `${sec}초` : `${Math.floor(sec / 60)}분 ${sec % 60}초`;
};
export function pickedSummary(picks: readonly EnglishItemRow[]): string {
  const known = picks.map(durationOf).filter((ms) => ms !== null);
  const unknown = picks.length - known.length;
  return [
    `${picks.length}문항`,
    ...(known.length ? [minutesText(known.reduce((a, b) => a + b, 0))] : []),
    ...(unknown ? [`길이를 모르는 문항 ${unknown}개`] : []),
  ].join(" · ");
}
export function pickedPrefill(
  picks: readonly EnglishItemRow[],
): PickedPrefill | null {
  const items = englishPickedItemsSchema.safeParse(picks.map((p) => p.ref));
  return items.success
    ? {
        items: items.data,
        summary: pickedSummary(picks),
        rows: picks.map((pick) => ({
          title: pick.setTitle,
          number: pick.number,
          timed: listeningOf(pick)?.audio.sentenceTimed ?? false,
        })),
      }
    : null;
}

// ── 한 문항의 글 ──
/** «중2 2026 1회 · 변형 중 · 7번» */
export const sourceText = (row: EnglishItemRow) =>
  `${row.setTitle} · ${row.number}번`;
/** «과제 3번 · 마지막 12-08 · 첫 답 정답률 64%(25명)» */
export function useText(use: EnglishItemRow["use"]): string {
  if (!use.assignments) return "과제로 낸 적 없음";
  return [
    `과제 ${use.assignments}번`,
    ...(use.lastUsedOn ? [`마지막 ${use.lastUsedOn}`] : []),
    ...(use.correctRate === null
      ? []
      : [
          `첫 답 정답률 ${Math.round(use.correctRate * 100)}%(${use.answered}명)`,
        ]),
  ].join(" · ");
}

const FORMAT = {
  dialogue: "대화",
  monologue: "혼자 하는 말",
  announcement: "안내",
  phone: "전화 통화",
  broadcast: "방송",
} as const;
const REGISTER = {
  casual: "편한 말",
  neutral: "보통 말",
  formal: "격식 있는 말",
} as const;
const VOICES = { female: "여", male: "남", mixed: "남녀" } as const;
const ACCENT = {
  us: "미국",
  uk: "영국",
  au: "호주",
  mixed: "섞임",
} as const;
const IMAGE = {
  picture: "그림",
  people: "인물 그림",
  map: "지도",
  table: "표",
  chart: "도표",
  schedule: "일정표",
} as const;
const percent = (v: number) => `${Math.round(v * 100)}%`;
const place = (at: number) =>
  `${at < 0.34 ? "앞쪽" : at < 0.67 ? "가운데" : "뒤쪽"}(${percent(at)})`;

/** 아무도 정하지 않아 규칙으로 어림한 난이도인가(`src/lib/english/items/difficulty.ts`) */
export const isEstimatedDifficulty = (row: EnglishItemRow) =>
  row.difficulty !== null && row.metadata.provenance.difficulty === "measured";

/** 고칠 수 없는 문항의 분류 — 읽기만 */
export const classificationLines = (row: EnglishItemRow): [string, string][] =>
  (
    [
      [
        "난이도",
        row.difficulty &&
          `${ENGLISH_ITEM_DIFFICULTY_LABELS[row.difficulty]}${isEstimatedDifficulty(row) ? " · 추정" : ""}`,
      ],
      ["유형", TYPE_OPTIONS.find(([type]) => type === row.type)?.[1]],
      ["소재", row.theme && ENGLISH_ITEM_THEMES[row.theme]],
      ["주제어", row.metadata.keywords.join(" · ")],
    ] as [string, string | null | undefined][]
  ).filter((line): line is [string, string] => !!line[1]);

export interface MetadataGroup {
  title: string;
  lines: [label: string, value: string][];
}
/** 읽기 좋은 묶음 — 모르는 값은 줄을 뺀다(«—»를 찍지 않는다) */
export function metadataGroups(row: EnglishItemRow): MetadataGroup[] {
  const m = listeningOf(row);
  if (!m) return [];
  const { audio, script, question, source, generation } = m;
  const path = question.path;
  const vocabulary = script.vocabulary;
  const groups: { title: string; lines: [string, string | null | false][] }[] =
    [
      {
        title: "음성",
        lines: [
          ["길이", audio.durationMs !== null && lengthText(audio.durationMs)],
          [
            "빠르기",
            audio.wordsPerMinute !== null &&
              `분당 ${Math.round(audio.wordsPerMinute)}낱말`,
          ],
          [
            "쉼",
            audio.pauseMs !== null && `${Math.round(audio.pauseMs / 1000)}초`,
          ],
          [
            "목소리",
            audio.voice &&
              [
                audio.voice === "recorded" ? "녹음" : "합성",
                ...(audio.accent ? [`${ACCENT[audio.accent]} 발음`] : []),
              ].join(" · "),
          ],
          ["문장 다시 듣기", audio.sentenceTimed && "문장마다 나뉨"],
        ],
      },
      {
        title: "대본",
        lines: [
          [
            "꼴",
            [
              ...(script.format ? [FORMAT[script.format]] : []),
              ...(script.register ? [REGISTER[script.register]] : []),
            ].join(" · "),
          ],
          ["상황", script.situation],
          ["사이", script.relationship],
          [
            "말하는 사람",
            [
              // 화자 표지가 없는 대본은 몇 명인지 적지 않는다
              ...(script.speakers === null ? [] : [`${script.speakers}명`]),
              ...(script.voices ? [VOICES[script.voices]] : []),
              ...(script.speakers !== null && script.turns > 1
                ? [`주고받은 말 ${script.turns}번`]
                : []),
            ].join(" · "),
          ],
          ["길이", `${script.words}낱말 · ${script.sentences}문장`],
          [
            "문장",
            script.sentences > 0 &&
              `평균 ${Math.round(script.averageSentenceWords)}낱말 · 가장 긴 문장 ${script.longestSentenceWords}낱말`,
          ],
          ["부정 표현", script.negatives > 0 && `${script.negatives}문장`],
          ["나오는 수", script.numbers > 0 && `${script.numbers}개`],
          ["흐름", script.changesMind === true && "말하다가 계획이 바뀜"],
          ["기능", script.functions.join(" · ")],
          [
            "문법",
            script.grammar.map((g) => ENGLISH_ITEM_GRAMMAR[g]).join(", "),
          ],
        ],
      },
      {
        title: "정답을 찾는 길",
        lines: [
          [
            "평가 요소",
            m.ability && (ENGLISH_ABILITY_DOMAIN_LABELS[m.ability] ?? null),
          ],
          [
            "근거",
            path.explicitness &&
              (path.explicitness === "explicit"
                ? "대본에 그대로 있음"
                : "미루어 알아야 함"),
          ],
          [
            "근거 자리",
            [
              ...(path.evidenceAt === null ? [] : [place(path.evidenceAt)]),
              ...(path.evidenceSentences
                ? [`${path.evidenceSentences}문장`]
                : []),
            ].join(" · "),
          ],
          [
            "보기의 낱말이 대본에",
            [
              ...(path.answerOverlap === null
                ? []
                : [`정답 ${percent(path.answerOverlap)}`]),
              ...(path.distractorOverlap === null
                ? []
                : [`오답 ${percent(path.distractorOverlap)}`]),
            ].join(" · "),
          ],
          [
            "셈",
            !!question.calculationSteps && `${question.calculationSteps}단계`,
          ],
          ["그림", question.image && IMAGE[question.image]],
          [
            "답하는 사람",
            question.respondent &&
              (question.respondent === "female" ? "여" : "남"),
          ],
          ["발문", m.answer.negativeStem && "«않은 것»을 물음"],
        ],
      },
      {
        title: "소재와 낱말",
        lines: [
          ["다룬 것", m.topics.join(" · ")],
          [
            "내용어",
            vocabulary.contentWords > 0 &&
              `${vocabulary.contentWords}개 · 서로 다른 것 ${vocabulary.uniqueWords}개`,
          ],
          [
            "기본 어휘 밖",
            vocabulary.beyondBasicShare !== null &&
              percent(vocabulary.beyondBasicShare),
          ],
          ["어려운 낱말", vocabulary.hardWords.join(", ")],
        ],
      },
      {
        title: "만든 조건",
        lines: [
          ["출처", source.label],
          ["낸 곳", source.provider],
          ["학교", source.school],
          ["교재", source.textbook],
          [
            "해",
            [
              ...(source.year ? [`${source.year}`] : []),
              ...(source.round ? [`${source.round}회`] : []),
              ...(source.month ? [`${source.month}월`] : []),
            ].join(" "),
          ],
          ["원본 문항", source.parentCode],
          [
            "성취기준",
            m.standards.map((s) => `${s.code}(${s.curriculum})`).join(", "),
          ],
          ["모델", generation?.model ?? null],
          ["프롬프트", generation?.promptVersion ?? null],
          ["만든 날", generation?.generatedAt?.slice(0, 10) ?? null],
        ],
      },
    ];
  return groups
    .map(({ title, lines }) => ({
      title,
      lines: lines.filter((l): l is [string, string] => !!l[1]),
    }))
    .filter((g) => g.lines.length > 0);
}
