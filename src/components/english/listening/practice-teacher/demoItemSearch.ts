/**
 * 메모리에 둔 문항 줄에서 찾기 — 시연 화면들이 같이 쓴다(듣기 문항 `demoItems.ts` · 지문 은행 `/dev/english-reading-teacher`).
 * 뒷단(`src/lib/english/items/search.ts`)과 뜻이 같아야 하는 것: 칸 안은 «또는» · 칸끼리는 «그리고» · 개수는 그 칸만 풀었을 때 ·
 * `total` 은 보기에 따라 문항 수 또는 묶음 수 · 같은 `family` 의 묶음은 이어서 나온다.
 */
import {
  ENGLISH_ITEM_THEMES,
  englishItemQuerySchema,
  type EnglishItemMetadata,
  type EnglishItemPage,
  type EnglishItemQuery,
  type EnglishItemRow,
  type EnglishItemSetRow,
} from "@/contracts/englishItem.contract";
import { ENGLISH_GRADES } from "@/contracts/english.contract";

type Difficulty = "low" | "mid" | "high";
const KIND_ORDER = { low: 1, mid: 2, high: 3 } as const;
const GRADES: readonly string[] = ENGLISH_GRADES;

/** 글에서 잰 값 — 듣기는 대본, 지문은 글 */
const textOf = (m: EnglishItemMetadata) =>
  m.skill === "listening" ? m.script : m.passage;

function matcher(query: ReturnType<typeof englishItemQuerySchema.parse>) {
  const inside = <T>(list: readonly T[] | undefined, value: T | null) =>
    !list?.length || (value !== null && list.includes(value));
  const between = (range: [number, number] | undefined, v: number | null) =>
    !range || (v !== null && v >= range[0] && v <= range[1]);
  const words = (query.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const checks: Record<
    string,
    (r: EnglishItemRow, m: EnglishItemMetadata) => boolean
  > = {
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
        textOf(m).grammar.some((g) => query.grammar!.includes(g))) &&
      between(query.words, textOf(m).words) &&
      between(
        query.wordsPerMinute,
        m.skill === "listening" ? m.audio.wordsPerMinute : null,
      ) &&
      (query.mine === undefined || r.mine === query.mine) &&
      (query.assignable === undefined || r.assignable === query.assignable) &&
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
          ...textOf(m).vocabulary.hardWords,
        ]
          .join("\n")
          .toLowerCase()
          .includes(word),
      ),
  };
  return (row: EnglishItemRow, except?: string) =>
    row.metadata.skill === query.skill &&
    Object.entries(checks).every(
      ([key, check]) => key === except || check(row, row.metadata),
    );
}

export function createItemSearch(
  rows: readonly EnglishItemRow[],
  sets: readonly EnglishItemSetRow[],
  /** 묶음마다 회차의 차례(큰 것이 최근) — 회차가 없는 자료는 뒤 */
  roundOf: ReadonlyMap<string, number> = new Map(),
) {
  const setOf = new Map(sets.map((s) => [s.setId, s]));
  /** 최근 회차 · 학년 · 난이도 차례 — 같은 회차의 넷이 이어진다 */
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

  return function search(input: EnglishItemQuery): EnglishItemPage {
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
  };
}
