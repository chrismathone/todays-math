/**
 * 사람 청취 목록을 «들어 볼 조각»으로 묶는다(D-166).
 *
 * 판마다 `review.json` 의 `humanListen`(이름 · 호칭 · 감탄사의 표기 차이 — 막지 않고 사람이 듣는다)과
 * 남은 조각 흠(`clip_defect`)을 모아, 같은 이름 · 같은 호칭 · 같은 감탄사는 여러 판에 되풀이돼도 **한 줄**로 묶고
 * 대표 조각 하나를 고른다. 원고 글은 여기서 다루지 않는다(낱말 · 조각 id 만) — 글을 붙여 적는 일은
 * 명령(`human-listen.ts`)이 데이터 폴더에만 한다.
 *
 * 갈래(나쁜 차례): 조각 흠 · 빠짐(이름을 못 들음) · 다른 낱말(이름이 다른 낱말로 적힘) · 호칭 · 감탄사 ·
 * 이름을 알려 주면 맞음(옛 조각 판정) · 철자 차이(«Jisu» ≈ «Jisoo»). 이름 한 줄의 갈래는 그 이름의 가장 나쁜 줄이고,
 * 대표 조각은 그 갈래에서 **가장 잦게 들린 낱말**의 것 — 조각 판정에서 나온 줄을 문항 전사의 줄보다 먼저 고른다.
 */
import { werTokens } from "./textMetrics";
import { isNameSpelling, spellingKindOfWord } from "./transcriptCheck";

/** `review.json` 의 `humanListen` · `review` 항목 가운데 묶음이 읽는 칸. */
export interface HumanListenEntry {
  reason: string;
  note?: string;
  clipId?: string;
  number?: number;
  name?: string;
  heard?: string;
  defects?: string[];
}

export interface HumanListenSource {
  /** 판 폴더(`listening-variants` 기준) — «중2/2025-1/low». */
  set: string;
  /** 사람이 읽는 판 이름 — «중2 2025-1 하». */
  label: string;
  entry: HumanListenEntry;
}

export const LISTEN_CATEGORIES = [
  "조각 흠",
  "빠짐",
  "다른 낱말",
  "호칭",
  "감탄사",
  "이름을 알려 주면 맞음",
  "철자 차이",
] as const;
export type ListenCategory = (typeof LISTEN_CATEGORIES)[number];

export interface ListenOccurrence {
  set: string;
  label: string;
  clipId: string | null;
  number: number | null;
  /** 받아 적은 낱말(빠짐은 «∅» · 조각 흠은 흠 글). */
  heard: string | null;
  category: ListenCategory;
  from: "조각" | "문항 전사";
}

export interface ListenRow {
  category: ListenCategory;
  /** 원고 낱말(이름 · 호칭 · 감탄사) — 조각마다 한 줄인 갈래는 null. */
  word: string | null;
  /** 들린 낱말과 줄 수 — 잦은 차례. */
  heard: { word: string; count: number }[];
  /** 몇 판에 나왔나. */
  sets: number;
  /** 사람 청취 줄 수(같은 판 · 같은 조각의 되풀이 포함). */
  lines: number;
  pick: ListenOccurrence;
  occurrences: ListenOccurrence[];
}

function categoryOf(entry: HumanListenEntry): ListenCategory {
  if (entry.reason === "clip_defect") return "조각 흠";
  if (!entry.name) return "이름을 알려 주면 맞음";
  const kind = spellingKindOfWord(entry.name);
  if (kind === "title") return "호칭";
  if (kind === "interjection") return "감탄사";
  const heard = entry.heard ?? "∅";
  if (heard === "∅") return "빠짐";
  return isNameSpelling(entry.name, heard.replace(/[\s-]+/g, ""))
    ? "철자 차이"
    : "다른 낱말";
}

/** 묶는 열쇠 — 이름 · 호칭 · 감탄사는 낱말마다, 나머지는 판 · 조각마다. */
function groupKey(source: HumanListenSource, category: ListenCategory) {
  const { entry } = source;
  if (category === "조각 흠" || category === "이름을 알려 주면 맞음")
    return `${category}:${source.set}:${entry.clipId ?? entry.number ?? ""}`;
  const kind = spellingKindOfWord(entry.name ?? "");
  return `${kind}:${entry.name}`;
}

const rank = (category: ListenCategory) => LISTEN_CATEGORIES.indexOf(category);

function countHeard(occurrences: ListenOccurrence[]) {
  const counts = new Map<string, number>();
  for (const o of occurrences)
    if (o.heard !== null) counts.set(o.heard, (counts.get(o.heard) ?? 0) + 1);
  return [...counts]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
}

export function groupHumanListen(sources: HumanListenSource[]): ListenRow[] {
  const groups = new Map<string, ListenOccurrence[]>();
  const words = new Map<string, string | null>();
  for (const source of sources) {
    const { entry } = source;
    const category = categoryOf(entry);
    const key = groupKey(source, category);
    const occurrence: ListenOccurrence = {
      set: source.set,
      label: source.label,
      clipId: entry.clipId ?? null,
      number: entry.number ?? null,
      heard:
        category === "조각 흠"
          ? (entry.defects ?? []).join(", ") || null
          : category === "이름을 알려 주면 맞음"
            ? null
            : (entry.heard ?? "∅"),
      category,
      from: entry.clipId ? "조각" : "문항 전사",
    };
    groups.set(key, [...(groups.get(key) ?? []), occurrence]);
    if (!words.has(key))
      words.set(
        key,
        category === "조각 흠" || category === "이름을 알려 주면 맞음"
          ? null
          : (entry.name ?? null),
      );
  }
  const rows: ListenRow[] = [];
  for (const [key, occurrences] of groups) {
    const category = occurrences
      .map((o) => o.category)
      .sort((a, b) => rank(a) - rank(b))[0];
    const worst = occurrences.filter((o) => o.category === category);
    const top = countHeard(worst)[0]?.word ?? null;
    const candidates = worst.filter((o) => o.heard === top);
    const pool = candidates.length ? candidates : worst;
    const pick = pool.find((o) => o.from === "조각") ?? pool[0];
    rows.push({
      category,
      word: words.get(key) ?? null,
      heard: countHeard(occurrences),
      sets: new Set(occurrences.map((o) => o.set)).size,
      lines: occurrences.length,
      pick,
      occurrences,
    });
  }
  return rows.sort(
    (a, b) =>
      rank(a.category) - rank(b.category) ||
      b.sets - a.sets ||
      b.lines - a.lines ||
      (a.word ?? a.pick.clipId ?? "").localeCompare(
        b.word ?? b.pick.clipId ?? "",
      ),
  );
}

/**
 * 문항 전사에서만 나온 줄의 조각 — 그 문항 문장 가운데 이름이 든 첫 문장(`werTokens` 로 견줌 ·
 * 붙임표로 나뉜 이름은 이어 붙여 본다). 없으면 null.
 */
export function clipForName(
  item: { number: number; lines: { en: string }[] },
  name: string,
): string | null {
  for (const [index, line] of item.lines.entries()) {
    const tokens = werTokens(line.en);
    if (
      tokens.some(
        (token, i) => token === name || `${token}${tokens[i + 1]}` === name,
      )
    )
      return `q${item.number}-l${index}`;
  }
  return null;
}
