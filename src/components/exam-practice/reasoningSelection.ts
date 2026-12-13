import type { ExamStudyFamilySummary } from "@/contracts/examStudy.contract";

/** Every input row is already a different method matching the selected grade,
 * concept and difficulty. Never borrow from a wider filter to hit a target.
 * Within the unused pool, use all lessons once before a second method in any of them. */
export function chooseReasoningSet(
  rows: readonly Pick<
    ExamStudyFamilySummary,
    "id" | "unitSections" | "concepts" | "difficulties"
  >[],
  count: number,
  previous: readonly string[] = [],
  offset = 0,
  generated?: ReadonlySet<string>,
) {
  const chosen = new Set<string>(),
    prior = new Set(previous);
  const units = new Map<string, number>(),
    chapters = new Map<string, number>(),
    levels = new Map<string, number>(),
    concepts = new Map<string, number>();
  const bump = (map: Map<string, number>, key: string) =>
    map.set(key, 1 + (map.get(key) ?? 0));
  const options = rows.map((r, i) => ({
    id: r.id,
    unit: r.unitSections[0] ?? r.id,
    chapter: r.concepts?.[0]?.chapter ?? "",
    level: r.difficulties[0] ?? "",
    terms: r.concepts?.map((c) => c.id) ?? [],
    tie: (i + rows.length - (offset % rows.length)) % rows.length,
  }));
  function compare(a: number[], b: number[]) {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  }
  while (chosen.size < count && options.length) {
    const score = (o: (typeof options)[number]) => [
      Number(generated?.has(o.id) ?? false),
      units.get(o.unit) ?? 0,
      chapters.get(o.chapter) ?? 0,
      levels.get(o.level) ?? 0,
      Number(prior.has(o.id)),
      Math.max(0, ...o.terms.map((x) => concepts.get(x) ?? 0)),
      o.tie,
    ];
    const best = options.sort((a, b) => compare(score(a), score(b))).shift()!;
    if (chosen.has(best.id)) continue;
    chosen.add(best.id);
    bump(units, best.unit);
    bump(chapters, best.chapter);
    bump(levels, best.level);
    for (const x of best.terms) bump(concepts, x);
  }
  return chosen;
}
