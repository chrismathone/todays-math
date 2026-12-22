/**
 * «듣기 문항» 시연 자료 — 문항마다 한 줄과 찾기(2026-12-22). 서버 없이 `englishItem.contract.ts` 와 같은 꼴 · 같은 뜻으로 답한다.
 *
 * 🔴 모두 지어낸 것이다. 발문은 «예시 · »로 시작한다. 저장소 밖 세트(`fabricated: false`)는 번호 · 유형만 알고 글을 모르니
 *    발문 자리에 유형 이름만 적고, 대본에서 재는 값은 싣지 않는다(본문은 고른 뒤 미리 듣기 길로 읽는다).
 * 거르기 · 개수의 뜻(뒷단과 같아야 하는 것): 칸 안은 «또는» · 칸끼리는 «그리고» · 개수는 그 칸만 풀었을 때 ·
 *    `total` 은 보기에 따라 문항 수 또는 묶음 수 · 같은 회차의 묶음 넷은 이어서 나온다.
 */
import {
  ENGLISH_ITEM_THEMES,
  englishItemQuerySchema,
  type EnglishItemOrigin,
  type EnglishItemPage,
  type EnglishItemPatch,
  type EnglishItemQuery,
  type EnglishItemRow,
  type EnglishItemSetRow,
  type EnglishListeningMetadata,
} from "@/contracts/englishItem.contract";
import { ENGLISH_GRADES } from "@/contracts/english.contract";
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  LISTENING_PRACTICE_GRADES,
  type ListeningPracticeGrade,
  type ListeningPracticeItem,
} from "@/contracts/listeningPractice.contract";
import { PROBLEM_CODE_ALPHABET } from "@/contracts/problemCode.contract";
import {
  demoUuid,
  fabricatedPracticeSet,
  hash,
  rng,
  type DemoSet,
} from "./demoData";
import { KIND_LONG, roundLabel, typeLabel } from "./model";

type Listening = EnglishListeningMetadata;
type Difficulty = "low" | "mid" | "high";

/** 만든 자료 한 벌 — 회차에 들지 않는다 */
export interface DemoMaterial extends DemoSet {
  title: string;
  origin: Extract<EnglishItemOrigin, "ai" | "authored" | "pdf">;
  mine: boolean;
  /** 음성을 만들었나 — 아니면 과제로 못 낸다 */
  voiced: boolean;
  updatedAt: string;
}

const pick = <T>(list: readonly T[], n: number): T => list[n % list.length]!;
const TITLES = [
  "예시 · 축제 준비",
  "예시 · 길 묻기와 교통",
  "예시 · 동아리 소개",
  "예시 · 주말 계획",
  "예시 · 병원과 건강",
  "예시 · 물건 사기",
  "예시 · 날씨와 여행",
  "예시 · 학교 텃밭",
  "예시 · 도서관 이용 안내",
  "예시 · 2학기 중간고사 대비 — 전화로 약속을 바꾸는 대화와 안내 방송을 듣고 시각과 금액을 찾는 연습",
];
const MADE_TYPES = [
  "detail",
  "reply",
  "purpose",
  "number",
  "gist",
  "opinion",
  "location",
  "emotion",
  "inference",
  "sequence",
  "relationship",
];
const HOURS = 3_600_000;
const DEMO_NOW = Date.parse("2026-12-10T03:00:00.000Z");
const isoBefore = (hours: number) =>
  new Date(DEMO_NOW - hours * HOURS).toISOString();

/** 만든 자료 서른여섯 벌 — 한 문항짜리부터 열두 문항까지, 음성이 없는 것 · 남이 만든 것도 섞는다 */
export function demoMaterials(count = 36): DemoMaterial[] {
  return Array.from({ length: count }, (_, n) => {
    const key = `material:${n}`;
    const next = rng(key);
    const origin = pick(["ai", "ai", "authored", "pdf"] as const, n);
    const items = Array.from(
      { length: 1 + Math.floor(next() * 12) },
      (_, k) => ({
        itemId: demoUuid(`item:${key}:${k + 1}`),
        number: k + 1,
        type: pick(MADE_TYPES, Math.floor(next() * MADE_TYPES.length)),
        answer: 1 + Math.floor(next() * 5),
        choices: 5,
        sentences: 3 + Math.floor(next() * 14),
      }),
    );
    return {
      setId: demoUuid(`set:${key}`),
      grade: pick(LISTENING_PRACTICE_GRADES, Math.floor(next() * 6)),
      // 본문을 연습 세트 꼴로 짓느라 채우는 값 — 자료의 해 · 회차가 아니다
      year: 2026,
      round: 1,
      kind: "mid",
      durationMs: 0,
      fabricated: true,
      items,
      title: `${pick(TITLES, n)}${n >= TITLES.length ? ` ${Math.floor(n / TITLES.length) + 1}` : ""}`,
      origin,
      mine: n % 5 !== 4,
      voiced: n % 6 !== 5,
      updatedAt: isoBefore(5 + n * 31),
    };
  });
}

const THEMES = [
  "daily",
  "school",
  "social",
  "leisure",
  "health",
  "food_shopping",
  "culture",
  "nature",
  "environment",
  "arts",
  "career",
  "science",
] as const;
const TOPICS: Record<(typeof THEMES)[number], [string, string]> = {
  daily: ["집안일 나누기", "chores"],
  school: ["과학 박람회", "science fair"],
  social: ["약속 바꾸기", "appointment"],
  leisure: ["박물관 나들이", "museum"],
  health: ["체육관 등록", "gym"],
  food_shopping: ["표 사기", "ticket"],
  culture: ["마을 축제", "festival"],
  nature: ["텃밭 가꾸기", "garden"],
  environment: ["다시 쓰기", "recycle"],
  arts: ["벽화 그리기", "mural"],
  career: ["직업 체험", "job fair"],
  science: ["별 보기", "telescope"],
};
const HARD = ["reservation", "volunteer", "exhibition", "schedule", "discount"];
const ABILITY: Record<string, Listening["ability"]> = {
  gist: "main_idea",
  purpose: "main_idea",
  opinion: "main_idea",
  inference: "inference",
  emotion: "inference",
  relationship: "inference",
  location: "inference",
  reply: "inference",
};
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;
const NEGATIVE = /\b(?:not|no|never|\w+n't)\b/i;
const NUMBER =
  /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty|forty)\b/gi;

interface RowInput {
  set: DemoSet;
  item: DemoSet["items"][number];
  /** 지어낸 본문 — 저장소 밖 세트면 null(잰 값이 없다) */
  body: ListeningPracticeItem | null;
  origin: EnglishItemOrigin;
  difficulty: Difficulty | null;
  voiced: boolean;
  prompt: string;
  generatedAt: string | null;
}
/** 문제지에서 가져온 것은 «분류를 돌리기 전»으로 둔다 — 소재 · 상황 같은 AI 칸이 비어도 화면이 서는지 본다 */
const classified = (origin: EnglishItemOrigin) => origin !== "pdf";

function metadataOf({
  set,
  item,
  body,
  origin,
  difficulty,
  voiced,
  generatedAt,
}: RowInput): Listening {
  const next = rng(`meta:${item.itemId}`);
  const theme = pick(THEMES, Math.floor(next() * THEMES.length));
  const lines = body?.sentences ?? [];
  const lengths = lines.map((l) => countWords(l.en));
  const words = lengths.reduce((a, b) => a + b, 0);
  const durationMs = body
    ? body.audio.endMs - body.audio.startMs
    : Math.round(set.durationMs / Math.max(1, set.items.length));
  const ai = classified(origin);
  const national = origin === "national" || origin === "national_variant";
  const speed =
    100 +
    (difficulty === "high" ? 45 : difficulty === "low" ? 0 : 22) +
    Math.floor(next() * 20);
  return {
    schemaVersion: 1,
    skill: "listening",
    ability: ABILITY[item.type] ?? "detail",
    standards: [],
    answer: {
      format: "choice",
      choiceCount: item.choices,
      choiceKind: item.type === "visual" ? "image" : "korean",
      position: item.answer,
      negativeStem: body ? body.stemKo.includes("맞지 않는") : false,
    },
    topics: ai ? [TOPICS[theme][0]] : [],
    keywords: ai ? [TOPICS[theme][1]] : [],
    source: {
      label: national ? "전국 영어듣기능력평가(시연)" : null,
      provider: null,
      school: origin === "pdf" ? "예시중학교" : null,
      textbook: null,
      year: national ? set.year : null,
      round: national ? set.round : null,
      month: null,
      number: national ? item.number : null,
      parentCode: null,
    },
    generation:
      origin === "ai" || origin === "national_variant"
        ? {
            model: "demo-model",
            promptVersion: "demo-1",
            mode: null,
            generatedAt,
          }
        : null,
    provenance: {
      ...(ai ? { theme: "ai" } : {}),
      difficulty:
        origin === "national"
          ? "measured"
          : origin === "ai"
            ? "generated"
            : "source",
    },
    audio: {
      durationMs: voiced ? durationMs : null,
      // 실제 기출은 말하는 시간을 재지 않는다(운영과 같이)
      wordsPerMinute: voiced && origin !== "national" ? speed : null,
      pauseMs:
        voiced && body && origin !== "national" ? lines.length * 400 : null,
      voice: voiced ? (origin === "national" ? "recorded" : "synthetic") : null,
      voiceVendor: null,
      accent: voiced ? "us" : null,
      sentenceTimed: voiced && origin !== "pdf",
    },
    script: {
      format: ai && item.type === "purpose" ? "phone" : "dialogue",
      register: ai ? "casual" : null,
      situation: ai && body ? `${TOPICS[theme][0]} 이야기` : null,
      relationship: ai
        ? pick(["친구", "가족", "선생님과 학생"], hash(item.itemId))
        : null,
      // 글을 모르는 세트는 화자도 모른다
      speakers: body ? 2 : null,
      voices: body ? "mixed" : null,
      turns: item.sentences,
      words,
      sentences: item.sentences,
      averageSentenceWords: lengths.length ? words / lengths.length : 0,
      longestSentenceWords: Math.max(0, ...lengths),
      negatives: lines.filter((l) => NEGATIVE.test(l.en)).length,
      numbers: lines.reduce((n, l) => n + (l.en.match(NUMBER)?.length ?? 0), 0),
      changesMind: ai && body ? next() < 0.2 : null,
      functions: ai
        ? [pick(["제안하기", "부탁하기", "약속 정하기"], item.number)]
        : [],
      vocabulary: {
        contentWords: Math.round(words * 0.55),
        uniqueWords: Math.round(words * 0.45),
        beyondBasicShare: body ? Math.round(next() * 18) / 100 : null,
        hardWords: difficulty === "high" ? HARD.slice(0, 3) : HARD.slice(0, 1),
      },
      grammar: !ai ? [] : next() < 0.5 ? ["tense", "infinitive"] : ["modal"],
    },
    question: {
      path: {
        explicitness: ABILITY[item.type] ? "implied" : "explicit",
        evidenceAt: body ? Math.round(next() * 100) / 100 : null,
        evidenceSentences: body ? 1 + Math.floor(next() * 3) : null,
        answerOverlap: null,
        distractorOverlap: null,
      },
      calculationSteps:
        item.type === "number" ? 1 + Math.floor(next() * 2) : null,
      image: item.type === "visual" ? "picture" : null,
      respondent: item.type === "reply" ? "male" : null,
    },
  };
}

const gradeLabelOf = (g: ListeningPracticeGrade) =>
  LISTENING_PRACTICE_GRADE_LABELS[g];
/** `EL21-K7M2` — 학교급과 학년은 세트의 것, 넷은 씨앗으로. 겹치면 다음 씨앗 */
function codeOf(grade: ListeningPracticeGrade, id: string, used: Set<string>) {
  const level = grade.startsWith("middle") ? 1 : 2;
  for (let salt = 0; ; salt++) {
    const next = rng(`code:${id}:${salt}`);
    const tail = Array.from(
      { length: 4 },
      () => PROBLEM_CODE_ALPHABET[Math.floor(next() * 32)],
    ).join("");
    const code = `EL${level}${grade.slice(-1)}-${tail}`;
    if (used.has(code)) continue;
    used.add(code);
    return code;
  }
}
const DIFFICULTY_OF = {
  original: null,
  low: "low",
  mid: "mid",
  high: "high",
} as const;

export interface DemoItems {
  rows: EnglishItemRow[];
  sets: EnglishItemSetRow[];
  materials: DemoMaterial[];
  search(query: EnglishItemQuery): EnglishItemPage;
  item(code: string): EnglishItemRow | null;
  patch(code: string, patch: EnglishItemPatch): EnglishItemRow | null;
}

export function createDemoItems(
  catalog: readonly DemoSet[],
  /** 세트마다 지금까지 낸 과제 수 */
  assignmentsOf: (setId: string) => number = () => 0,
): DemoItems {
  const materials = demoMaterials();
  const rows: EnglishItemRow[] = [];
  const sets: EnglishItemSetRow[] = [];
  const used = new Set<string>();
  const add = (
    set: DemoSet,
    info: {
      store: "practice_set" | "listening_set";
      title: string;
      family: string | null;
      origin: EnglishItemOrigin;
      difficulty: Difficulty | null;
      mine: boolean;
      voiced: boolean;
      updatedAt: string;
    },
  ) => {
    const body = set.fabricated ? fabricatedPracticeSet(set).items : null;
    const uses = assignmentsOf(set.setId);
    const blockedReason = info.voiced ? null : "음성을 아직 만들지 않았습니다";
    const mine: EnglishItemRow[] = set.items.map((item, k) => {
      const next = rng(`row:${item.itemId}`);
      const difficulty =
        info.difficulty ??
        (info.origin === "national"
          ? "mid"
          : pick(["low", "mid", "high"] as const, Math.floor(next() * 3)));
      const prompt = body
        ? body[k]!.stemKo
        : `예시 · ${typeLabel(item.type)} 문항(발문은 고르면 보입니다)`;
      const metadata = metadataOf({
        set,
        item,
        body: body?.[k] ?? null,
        origin: info.origin,
        difficulty,
        voiced: info.voiced,
        prompt,
        generatedAt: info.updatedAt,
      });
      const theme = pick(
        THEMES,
        Math.floor(rng(`meta:${item.itemId}`)() * THEMES.length),
      );
      const answered = uses ? 4 + Math.floor(next() * 26) : 0;
      return {
        code: codeOf(set.grade, item.itemId, used),
        ref: {
          store: info.store,
          setId: set.setId,
          version: 1,
          itemId: item.itemId,
        },
        skill: "listening",
        grade: gradeLabelOf(set.grade),
        difficulty,
        type: item.type as EnglishItemRow["type"],
        theme: classified(info.origin) ? theme : null,
        origin: info.origin,
        setTitle: info.title,
        setItemCount: set.items.length,
        number: item.number,
        prompt,
        mine: info.mine,
        // 연습 세트는 모든 지점이 같이 써 서비스 관리자만 고친다
        editable: info.store === "listening_set",
        assignable: info.voiced,
        blockedReason,
        use: {
          assignments: uses,
          lastUsedOn: uses ? "2026-12-08" : null,
          correctRate:
            answered >= 5 ? Math.round((0.4 + next() * 0.5) * 100) / 100 : null,
          answered,
        },
        metadata,
      };
    });
    rows.push(...mine);
    const durations = mine.map((r) =>
      r.metadata.skill === "listening" ? r.metadata.audio.durationMs : null,
    );
    sets.push({
      store: info.store,
      setId: set.setId,
      version: 1,
      title: info.title,
      family: info.family,
      origin: info.origin,
      grade: gradeLabelOf(set.grade),
      difficulty: info.difficulty,
      itemCount: mine.length,
      matched: mine.length,
      durationMs: durations.every((d) => d !== null)
        ? durations.reduce((a, b) => a + b, 0)
        : null,
      types: [...new Set(mine.map((r) => r.type))],
      mine: info.mine,
      assignable: info.voiced,
      blockedReason,
      assignments: uses,
      updatedAt: info.updatedAt,
    });
  };
  for (const set of catalog)
    add(set, {
      store: "practice_set",
      title: `${gradeLabelOf(set.grade)} ${roundLabel(set.year, set.round)} · ${KIND_LONG[set.kind]}`,
      family: `${set.grade}-${set.year}-${set.round}`,
      origin: set.kind === "original" ? "national" : "national_variant",
      difficulty: DIFFICULTY_OF[set.kind],
      mine: false,
      voiced: true,
      updatedAt: "2026-11-20T03:00:00.000Z",
    });
  for (const m of materials)
    add(m, {
      store: "listening_set",
      title: m.title,
      family: null,
      origin: m.origin,
      difficulty: null,
      mine: m.mine,
      voiced: m.voiced,
      updatedAt: m.updatedAt,
    });

  const setOf = new Map(sets.map((s) => [s.setId, s]));
  /** 최근 회차 · 학년 · 난이도 차례 — 같은 회차의 넷이 이어진다. 회차가 없는 자료는 뒤 */
  const KIND_ORDER = { low: 1, mid: 2, high: 3 } as const;
  const roundOf = new Map(
    catalog.map((set) => [set.setId, set.year * 1000 + set.round * 10]),
  );
  const GRADES: readonly string[] = ENGLISH_GRADES;
  const sourceOrder = [...sets].sort(
    (a, b) =>
      (roundOf.get(b.setId) ?? 0) - (roundOf.get(a.setId) ?? 0) ||
      GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade) ||
      (a.family ?? a.title).localeCompare(b.family ?? b.title) ||
      (a.difficulty ? KIND_ORDER[a.difficulty] : 0) -
        (b.difficulty ? KIND_ORDER[b.difficulty] : 0) ||
      a.setId.localeCompare(b.setId),
  );
  const sourceRank = new Map(sourceOrder.map((s, i) => [s.setId, i]));

  function matcher(query: ReturnType<typeof englishItemQuerySchema.parse>) {
    const inside = <T>(list: readonly T[] | undefined, value: T | null) =>
      !list?.length || (value !== null && list.includes(value));
    const between = (range: [number, number] | undefined, v: number | null) =>
      !range || (v !== null && v >= range[0] && v <= range[1]);
    const words = (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    const checks: Record<string, (r: EnglishItemRow, m: Listening) => boolean> =
      {
        origins: (r) => inside(query.origins, r.origin),
        grades: (r) => inside(query.grades, r.grade),
        difficulties: (r) => inside(query.difficulties, r.difficulty),
        types: (r) => inside(query.types, r.type),
        themes: (r) => inside(query.themes, r.theme),
        years: (_, m) => inside(query.years, m.source.year),
        rounds: (_, m) => inside(query.rounds, m.source.round),
        abilities: (_, m) => inside(query.abilities, m.ability),
        rest: (r, m) =>
          (!query.grammar?.length ||
            m.script.grammar.some((g) => query.grammar!.includes(g))) &&
          between(query.words, m.script.words) &&
          between(query.wordsPerMinute, m.audio.wordsPerMinute) &&
          (query.mine === undefined || r.mine === query.mine) &&
          (query.assignable === undefined ||
            r.assignable === query.assignable) &&
          (!query.unused || r.use.assignments === 0) &&
          (!query.setId || r.ref.setId === query.setId) &&
          // 띄어 쓴 낱말은 모두 들어 있어야 한다
          words.every((word) =>
            [
              r.code,
              r.setTitle,
              r.prompt,
              r.theme ? ENGLISH_ITEM_THEMES[r.theme] : "",
              ...m.topics,
              ...m.keywords,
              ...m.script.vocabulary.hardWords,
            ]
              .join("\n")
              .toLowerCase()
              .includes(word),
          ),
      };
    return (row: EnglishItemRow, except?: string) => {
      if (row.metadata.skill !== query.skill) return false;
      const m = row.metadata as Listening;
      return Object.entries(checks).every(
        ([key, check]) => key === except || check(row, m),
      );
    };
  }

  function search(input: EnglishItemQuery): EnglishItemPage {
    const query = englishItemQuerySchema.parse(input);
    const match = matcher(query);
    const found = rows.filter((r) => match(r));
    const tally = (
      key: string,
      value: (r: EnglishItemRow) => string | number | null,
    ) => {
      const out: Record<string, number> = {};
      for (const row of rows) {
        const v = value(row);
        if (v === null || !match(row, key)) continue;
        out[v] = (out[v] ?? 0) + 1;
      }
      return out;
    };
    const facets: EnglishItemPage["facets"] = {
      origins: tally("origins", (r) => r.origin),
      grades: tally("grades", (r) => r.grade),
      difficulties: tally("difficulties", (r) => r.difficulty),
      types: tally("types", (r) => r.type),
      themes: tally("themes", (r) => r.theme),
      years: tally("years", (r) => r.metadata.source.year),
      rounds: tally("rounds", (r) => r.metadata.source.round),
      abilities: tally("abilities", (r) => r.metadata.ability),
    };
    const rank = (setId: string) => sourceRank.get(setId)!;
    const recent = (setId: string) => setOf.get(setId)!.updatedAt;
    const start = Number(query.cursor ?? 0);
    const end = start + query.limit;
    const cut = <T>(list: readonly T[]) => ({
      page: list.slice(start, end),
      nextCursor: end < list.length ? String(end) : null,
    });
    const bySet = (
      a: { setId: string; difficulty: Difficulty | null; uses: number },
      b: { setId: string; difficulty: Difficulty | null; uses: number },
    ) =>
      (query.sort === "difficulty"
        ? (a.difficulty ? KIND_ORDER[a.difficulty] : 9) -
          (b.difficulty ? KIND_ORDER[b.difficulty] : 9)
        : query.sort === "least_used"
          ? a.uses - b.uses
          : query.sort === "source"
            ? 0
            : recent(b.setId).localeCompare(recent(a.setId))) ||
      rank(a.setId) - rank(b.setId);
    if (query.view === "sets") {
      const matched = new Map<string, number>();
      for (const r of found)
        matched.set(r.ref.setId, (matched.get(r.ref.setId) ?? 0) + 1);
      // 같은 회차의 넷은 어떤 차례에서도 이어진다 — 회차의 대표(가장 앞선 것)로 줄 세운다
      const list = sets
        .filter((s) => matched.has(s.setId))
        .sort((a, b) =>
          bySet(
            { setId: a.setId, difficulty: null, uses: a.assignments },
            { setId: b.setId, difficulty: null, uses: b.assignments },
          ),
        );
      const order: string[] = [];
      for (const s of list) {
        const key = s.family ?? s.setId;
        if (!order.includes(key)) order.push(key);
      }
      const at = new Map(order.map((key, i) => [key, i]));
      const together = [...list].sort(
        (a, b) =>
          at.get(a.family ?? a.setId)! - at.get(b.family ?? b.setId)! ||
          rank(a.setId) - rank(b.setId),
      );
      const { page, nextCursor } = cut(together);
      return {
        items: [],
        sets: page.map((s) => ({ ...s, matched: matched.get(s.setId)! })),
        total: together.length,
        facets,
        nextCursor,
      };
    }
    const list = [...found].sort(
      (a, b) =>
        bySet(
          {
            setId: a.ref.setId,
            difficulty: a.difficulty,
            uses: a.use.assignments,
          },
          {
            setId: b.ref.setId,
            difficulty: b.difficulty,
            uses: b.use.assignments,
          },
        ) || a.number - b.number,
    );
    const { page, nextCursor } = cut(list);
    return { items: page, sets: [], total: list.length, facets, nextCursor };
  }

  const indexOf = (code: string) => rows.findIndex((r) => r.code === code);
  return {
    rows,
    sets,
    materials,
    search,
    item: (code) => rows[indexOf(code)] ?? null,
    patch(code, patch) {
      const at = indexOf(code);
      const row = rows[at];
      if (!row) return null;
      const { difficulty, type, theme, ...inside } = patch;
      const saved: EnglishItemRow = {
        ...row,
        ...(difficulty === undefined ? {} : { difficulty }),
        ...(type === undefined ? {} : { type }),
        ...(theme === undefined ? {} : { theme }),
        metadata: {
          ...row.metadata,
          ...inside,
          provenance: {
            ...row.metadata.provenance,
            ...Object.fromEntries(
              Object.keys(patch).map((key) => [key, "teacher" as const]),
            ),
          },
        } as Listening,
      };
      rows[at] = saved;
      return saved;
    },
  };
}
