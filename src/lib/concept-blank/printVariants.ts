import type {
  ConceptBlankBank,
  ConceptBlankSheet,
} from "@/contracts/conceptBlank.contract";
import { conceptSupportsForm } from "./questions";

/** 원순서(0)나 분산한 초기값, 또는 조합을 재현하는 은행 항목의 선두 순서. */
export type PrintOrder = { seed: number } | { priority: string[] };
type Entry = ConceptBlankBank[keyof ConceptBlankBank][number];
type Choice = { ids: string[]; take: number; ways: number };

const poolOf = (entry: Entry) => entry.section + "|" + entry.level;
const idOf = (kind: keyof ConceptBlankBank, entry: Entry) =>
  kind + "/" + entry.id;

/** n개 중 k개를 고르는 수. 탐색 한계보다 큰 경우 정확한 큰 정수는 필요 없다. */
function choose(n: number, k: number, cap: number) {
  let value = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) {
    value = (value * (n - i + 1)) / i;
    if (value > cap) return cap + 1;
  }
  return value;
}

/** 앞에 이 항목을 넣는 경우의 수만큼 건너뛰어 사전순 조합 하나를 구한다. */
function combination({ ids, take }: Choice, rank: number) {
  const selected = new Set<string>();
  for (let i = 0; selected.size < take; i++) {
    const size = choose(ids.length - i - 1, take - selected.size - 1, rank);
    if (rank < size) selected.add(ids[i]);
    else rank -= size;
  }
  return selected;
}

/**
 * 원본 조판이 정한 소단원·난이도별 문항 수를 따른다. 같은 개념 은행을 쓰는
 * B·C·D는 형식별 제외 항목을 반영한다. A는 채점표만 달라지므로 제외한다.
 */
function choices(
  bank: ConceptBlankBank,
  sheets: ConceptBlankSheet[],
  cap: number,
) {
  const groups = new Map<string, Choice[]>();
  const add = (
    kind: keyof ConceptBlankBank,
    selected: Entry[],
    candidates: Entry[] = bank[kind],
  ) => {
    const counts = new Map<string, number>();
    for (const item of selected)
      counts.set(poolOf(item), (counts.get(poolOf(item)) ?? 0) + 1);
    const available = new Map<string, string[]>();
    for (const item of candidates) {
      const pool = poolOf(item);
      if (!counts.has(pool)) continue;
      if (!available.has(pool)) available.set(pool, []);
      available.get(pool)!.push(idOf(kind, item));
    }
    for (const [pool, take] of counts) {
      const ids = available.get(pool)!;
      if (ids.length <= take) continue;
      const key = kind + "/" + pool;
      const rules = groups.get(key) ?? [];
      if (
        rules.some(
          (r) =>
            r.take === take &&
            r.ids.length === ids.length &&
            ids.every((id, i) => r.ids[i] === id),
        )
      )
        continue;
      rules.push({ ids, take, ways: choose(ids.length, take, cap) });
      groups.set(key, rules);
    }
  };
  for (const sheet of sheets) {
    switch (sheet.form) {
      case "term":
      case "map":
        add(
          "concepts",
          sheet.form === "term"
            ? sheet.terms
            : sheet.maps.flatMap((m) => m.nodes),
          bank.concepts.filter((c) => conceptSupportsForm(c, "term")),
        );
        if (sheet.form === "term") add("ox", sheet.ox);
        break;
      case "cloze":
        add(
          "concepts",
          sheet.sentences,
          bank.concepts.filter((c) => conceptSupportsForm(c, "cloze")),
        );
        add("apply", sheet.apply);
        break;
      case "figure":
        add("figures", sheet.figures);
        break;
    }
  }
  return Array.from(groups.values());
}

function priorityAt(groups: Choice[][], rank: number) {
  const priority: string[] = [];
  for (const group of groups) {
    const picks = group.map((rule) => {
      const selected = combination(rule, rank % rule.ways);
      rank = Math.floor(rank / rule.ways);
      return { selected, ids: rule.ids };
    });
    if (picks.length === 1) {
      priority.push(...picks[0].selected);
      continue;
    }
    // 함께 쓰는 은행에서는 모든 형식에서 뽑힌 문항이 해당 형식의 나머지보다 먼저 와야 한다.
    const left = Array.from(new Set(picks.flatMap((p) => [...p.selected])));
    while (left.length) {
      const index = left.findIndex((id) =>
        picks.every(
          (p) => !p.selected.size || p.selected.has(id) || !p.ids.includes(id),
        ),
      );
      if (index < 0) return null; // 이 조합들을 동시에 만족하는 은행 순서가 없다.
      const [next] = left.splice(index, 1);
      priority.push(next);
      for (const p of picks) p.selected.delete(next);
    }
  }
  return priority;
}

export function* printOrders(
  bank: ConceptBlankBank,
  base: ConceptBlankSheet[],
  count: number,
): Generator<PrintOrder> {
  yield { seed: 0 };
  if (count === 1) return;
  const cap = 8 * count;
  const groups = choices(bank, base, cap);
  const total = groups
    .flat()
    .reduce((n, g) => Math.min(cap + 1, n * g.ways), 1);
  if (total > cap) {
    // 이웃한 초기값은 작은 후보군의 뒤쪽에서 같은 항목을 고르기 쉽다.
    for (let i = 1; i <= count * 4 + 32; i++)
      yield { seed: Math.imul(i, 0x9e3779b9) >>> 0 };
  }
  // 작은 후보군은 전수 순회, 큰 후보군은 위 시도 뒤 결정적 대체 탐색. 0번은 원본이다.
  for (let rank = 1; rank < total; rank++) {
    const priority = priorityAt(groups, rank);
    if (priority) yield { priority };
  }
}

/** 같은 소단원·난이도 안의 순서만 바꾼다. 화면과 서버 조판에서 함께 쓴다. */
export function printVariantBank(
  bank: ConceptBlankBank,
  sections: string[],
  order: PrintOrder,
): ConceptBlankBank {
  if ("seed" in order && order.seed === 0) return bank;
  const active = new Set(sections);
  let state = "seed" in order ? order.seed : 0;
  const priority =
    "priority" in order
      ? new Map(order.priority.map((id, i) => [id, i]))
      : null;
  const arrange = <T extends Entry>(
    kind: keyof ConceptBlankBank,
    items: T[],
  ) => {
    const pools = new Map<string, T[]>();
    for (const item of items)
      if (active.has(item.section)) {
        const key = poolOf(item);
        if (!pools.has(key)) pools.set(key, []);
        pools.get(key)!.push(item);
      }
    for (const pool of pools.values()) {
      if (priority) {
        const position = (item: T) =>
          priority.get(idOf(kind, item)) ?? priority.size;
        pool.sort((a, b) => position(a) - position(b));
        continue;
      }
      for (let n = pool.length; n > 1; n--) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const j = Math.floor((state / 4294967296) * n);
        [pool[n - 1], pool[j]] = [pool[j], pool[n - 1]];
      }
    }
    return [...pools.values()].flat();
  };
  return {
    concepts: arrange("concepts", bank.concepts),
    ox: arrange("ox", bank.ox),
    apply: arrange("apply", bank.apply),
    figures: arrange("figures", bank.figures),
  };
}
