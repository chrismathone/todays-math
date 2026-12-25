/**
 * 은행 시험지의 자동 구성 — 범위마다 정한 수를, 난이도 · 형식의 수까지 맞춰 뽑는다. 순수 함수다(DB 없음).
 *
 * - 같은 글은 한 시험지에 한 번만 낸다(같은 글의 어법 · 배열 문항을 함께 내면 서로의 답이 보인다).
 * - 장문은 한 지문의 문항 둘 이상을 붙여 낸다. 늘 같이 내는 지문은 통째로, 골라 내는 지문은 필요한 만큼.
 * - 범위와 난이도의 짝은 흐름(최대 유량)으로 정한다 — 앞 범위가 난이도를 먼저 써 버려 뒤 범위가 못 맞추는 일이 없다.
 * - 모자라면 모자란 대로 두고 알린다. 다른 범위 · 난이도로 채우지 않는다(수학의 «구성 조건»과 같다).
 */
import {
  bankFormatOf,
  bankScopeOf,
  ENGLISH_BANK_SET_SCOPE,
  type EnglishBankSheetFormat,
  type EnglishBankSheetRef,
  type EnglishBankSheetTier,
} from "@/contracts/englishBankSheet.contract";
import type { EnglishBankType } from "@/contracts/englishReadingBank.contract";

import { shuffled } from "../passage-engine/random";

export interface SheetCandidate extends EnglishBankSheetRef {
  scopeId: string;
  type: EnglishBankType;
  tier: EnglishBankSheetTier;
  /** 같은 글인가를 가르는 열쇠 */
  passage: string;
  grouping: "single" | "together" | "pool";
}
export interface SheetComposition {
  picks: SheetCandidate[];
  notes: string[];
}
interface Input {
  candidates: readonly SheetCandidate[];
  allocations: readonly { scopeId: string; count: number }[];
  /** 정한 칸만 — 없는 칸은 지정 없음, 0 은 내지 않음 */
  difficulty?: Partial<Record<EnglishBankSheetTier, number>>;
  formats?: Partial<Record<EnglishBankSheetFormat, number>>;
  random: () => number;
}

/** 같은 글이 여러 범위에 걸려 자리가 비면 다시 뽑아 본다 */
const TRIES = 12;
const TIERS: readonly EnglishBankSheetTier[] = ["하", "중", "상"];

const isSet = (scopeId: string) =>
  bankScopeOf(scopeId)?.type === ENGLISH_BANK_SET_SCOPE;

/** 정한 칸은 그 수까지, 정하지 않은 칸은 남은 자리를 나눠 쓴다 */
class Quota<K extends string> {
  private left = new Map<K, number>();
  private free: number;
  constructor(want: Partial<Record<K, number>> | undefined, total: number) {
    const set = Object.entries(want ?? {}) as [K, number][];
    for (const [key, n] of set) this.left.set(key, n);
    this.free = Math.max(0, total - set.reduce((sum, [, n]) => sum + n, 0));
  }
  specified = (key: K) => this.left.has(key);
  room = (key: K) => this.left.get(key) ?? this.free;
  get shared() {
    return this.free;
  }
  take(key: K) {
    const n = this.left.get(key);
    if (n === undefined) this.free = Math.max(0, this.free - 1);
    else this.left.set(key, Math.max(0, n - 1));
  }
}

/** 작은 그물의 최대 유량 — 백 문항이라 한 개씩 넓혀도 빠르다 */
class Flow {
  private cap = new Map<string, Map<string, number>>();
  edge(from: string, to: string, n: number) {
    const put = (a: string, b: string, value: number) => {
      const row = this.cap.get(a) ?? new Map<string, number>();
      row.set(b, (row.get(b) ?? 0) + value);
      this.cap.set(a, row);
    };
    put(from, to, n);
    put(to, from, 0);
  }
  run(source: string, sink: string) {
    for (;;) {
      const before = new Map<string, string>([[source, source]]);
      const queue = [source];
      while (queue.length && !before.has(sink)) {
        const at = queue.shift()!;
        for (const [next, n] of this.cap.get(at) ?? [])
          if (n > 0 && !before.has(next)) {
            before.set(next, at);
            queue.push(next);
          }
      }
      if (!before.has(sink)) return;
      for (let at = sink; at !== source; at = before.get(at)!) {
        const from = before.get(at)!;
        this.cap.get(from)!.set(at, this.cap.get(from)!.get(at)! - 1);
        this.cap.get(at)!.set(from, this.cap.get(at)!.get(from)! + 1);
      }
    }
  }
  /** 이 길로 흐른 양 — 되돌아오는 쪽에 남은 양과 같다 */
  passed = (from: string, to: string) => this.cap.get(to)?.get(from) ?? 0;
}

const byScope = (candidates: readonly SheetCandidate[]) => {
  const map = new Map<string, SheetCandidate[]>();
  for (const one of candidates)
    map.set(one.scopeId, [...(map.get(one.scopeId) ?? []), one]);
  return map;
};

/** 장문 — 남은 수를 딱 채우게 지문을 고른다(하나가 남지 않게) */
function pickSets(
  rows: readonly SheetCandidate[],
  need: number,
  used: Set<string>,
  tiers: Quota<EnglishBankSheetTier>,
  formats: Quota<EnglishBankSheetFormat>,
  random: () => number,
): SheetCandidate[] {
  const units = new Map<string, SheetCandidate[]>();
  for (const row of rows)
    units.set(row.unitId, [...(units.get(row.unitId) ?? []), row]);
  const queue = shuffled(
    [...units.values()].filter((unit) => unit.length > 1),
    random,
  );
  const out: SheetCandidate[] = [];
  let left = need;
  // 늘 같이 내는 지문은 크기가 정해져 있어 먼저 놓고, 골라 내는 지문으로 남은 수를 맞춘다
  for (const unit of [
    ...queue.filter(([one]) => one!.grouping === "together"),
    ...queue.filter(([one]) => one!.grouping === "pool"),
  ]) {
    if (left < 2) break;
    if (used.has(unit[0]!.passage)) continue;
    const together = unit[0]!.grouping === "together";
    let size = Math.min(unit.length, left);
    if (left - size === 1) size -= 1;
    if (size < 2 || (together && size !== unit.length)) continue;
    // 늘 같이 내는 지문만으로 다 채우지 않는다 — 골라 내는 지문이 있으면 반은 그쪽에서
    if (
      together &&
      out.length + size > Math.ceil(need / 2) &&
      left > size &&
      queue.some(([one]) => one!.grouping === "pool" && !used.has(one!.passage))
    )
      continue;
    const wanted = (one: SheetCandidate) =>
      Number(tiers.specified(one.tier) && tiers.room(one.tier) > 0) +
      Number(tiers.room(one.tier) > 0) +
      Number(formats.room(bankFormatOf(one.type)) > 0);
    const chosen = shuffled(unit, random)
      .sort((a, b) => wanted(b) - wanted(a))
      .slice(0, size)
      .sort((a, b) => a.q - b.q);
    used.add(unit[0]!.passage);
    for (const one of chosen) {
      tiers.take(one.tier);
      formats.take(bankFormatOf(one.type));
    }
    out.push(...chosen);
    left -= size;
  }
  return out;
}

function attempt(input: Input): Map<string, SheetCandidate[]> {
  const { candidates, allocations, difficulty, formats, random } = input;
  const total = allocations.reduce((sum, { count }) => sum + count, 0);
  const tiers = new Quota(difficulty, total);
  const shapes = new Quota(formats, total);
  const pool = byScope(candidates);
  const used = new Set<string>();
  const out = new Map<string, SheetCandidate[]>();
  for (const { scopeId, count } of allocations)
    if (isSet(scopeId))
      out.set(
        scopeId,
        pickSets(pool.get(scopeId) ?? [], count, used, tiers, shapes, random),
      );

  const singles = allocations.filter(({ scopeId }) => !isSet(scopeId));
  const flow = new Flow();
  const seen = new Set<string>();
  const once = (from: string, to: string, n: number) => {
    if (seen.has(`${from}>${to}`)) return;
    seen.add(`${from}>${to}`);
    flow.edge(from, to, n);
  };
  const cells = new Map<string, SheetCandidate[]>();
  const open = new Set<EnglishBankSheetTier>();
  for (const { scopeId, count } of singles) {
    const rows = (pool.get(scopeId) ?? []).filter(
      ({ passage }) => !used.has(passage),
    );
    if (!rows.length) continue;
    const shape = bankFormatOf(rows[0]!.type);
    if (shapes.specified(shape))
      once("시작", `형식 ${shape}`, shapes.room(shape));
    else {
      once("시작", "형식 자유", shapes.shared);
      once("형식 자유", `형식 ${shape}`, total);
    }
    once(`형식 ${shape}`, `범위 ${scopeId}`, count);
    // 앞 범위라고 늘 쉬운 것을 받지 않게 — 난이도를 보는 차례도 범위마다 섞는다
    for (const tier of shuffled(TIERS, random)) {
      const cell = shuffled(
        rows.filter((row) => row.tier === tier),
        random,
      );
      if (!cell.length) continue;
      cells.set(`${scopeId}|${tier}`, cell);
      once(
        `범위 ${scopeId}`,
        `난이도 ${tier}`,
        new Set(cell.map(({ passage }) => passage)).size,
      );
      if (tiers.specified(tier)) once(`난이도 ${tier}`, "끝", tiers.room(tier));
      else {
        open.add(tier);
        once("난이도 자유", "끝", tiers.shared);
      }
    }
  }
  // 정하지 않은 난이도는 한 문항씩 번갈아 넓힌다 — 한꺼번에 열면 먼저 본 난이도가 자리를 다 쓴다
  flow.run("시작", "끝");
  for (let round = 0; open.size && round < tiers.shared; round++) {
    for (const tier of shuffled([...open], random)) {
      flow.edge(`난이도 ${tier}`, "난이도 자유", 1);
      flow.run("시작", "끝");
    }
  }
  // 고를 것이 적은 칸부터 — 여러 범위에 걸친 글을 넉넉한 칸이 먼저 쓰지 않게
  const slack = ([key, cell]: [string, SheetCandidate[]]) => {
    const [scopeId, tier] = key.split("|");
    return cell.length - flow.passed(`범위 ${scopeId}`, `난이도 ${tier}`);
  };
  for (const [key, cell] of [...cells].sort((a, b) => slack(a) - slack(b))) {
    const [scopeId, tier] = key.split("|") as [string, string];
    let need = flow.passed(`범위 ${scopeId}`, `난이도 ${tier}`);
    for (const one of cell) {
      if (!need) break;
      if (used.has(one.passage)) continue;
      used.add(one.passage);
      out.set(scopeId, [...(out.get(scopeId) ?? []), one]);
      need -= 1;
    }
  }
  return out;
}

export function composeBankSheet(input: Input): SheetComposition {
  const { allocations, difficulty, formats } = input;
  const total = allocations.reduce((sum, { count }) => sum + count, 0);
  let best: SheetCandidate[] = [];
  let bestMiss = Infinity;
  const missing = (picks: readonly SheetCandidate[]) => {
    const short = <K extends string>(
      want: Partial<Record<K, number>> | undefined,
      of: (one: SheetCandidate) => K,
    ) =>
      (Object.entries(want ?? {}) as [K, number][]).map(([key, n]) => ({
        key,
        want: n,
        got: picks.filter((one) => of(one) === key).length,
      }));
    return {
      tiers: short(difficulty, ({ tier }) => tier),
      formats: short(formats, ({ type }) => bankFormatOf(type)),
    };
  };
  for (let turn = 0; turn < TRIES && bestMiss > 0; turn++) {
    const made = attempt(input);
    // 한 범위 안에서는 쉬운 것부터 — 장문은 지문의 번호 차례 그대로
    const picks = allocations.flatMap(({ scopeId }) => {
      const rows = made.get(scopeId) ?? [];
      return isSet(scopeId)
        ? rows
        : [...rows].sort(
            (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier),
          );
    });
    const { tiers, formats: shapes } = missing(picks);
    const miss =
      (total - picks.length) * 1_000 +
      [...tiers, ...shapes].reduce(
        (sum, { want, got }) => sum + Math.abs(want - got),
        0,
      );
    if (miss < bestMiss) [best, bestMiss] = [picks, miss];
  }
  const { tiers, formats: shapes } = missing(best);
  return {
    picks: best,
    notes: [
      ...allocations.flatMap(({ scopeId, count }) => {
        const got = best.filter((one) => one.scopeId === scopeId).length;
        const scope = bankScopeOf(scopeId);
        return isSet(scopeId) && got < count
          ? [
              `${scope?.grade} 장문은 ${count}문항 가운데 ${got}문항만 뽑았습니다. 장문은 한 지문에 두 문항부터입니다.`,
            ]
          : [];
      }),
      ...tiers.flatMap(({ key, want, got }) =>
        got < want
          ? [
              `난이도 «${key}»${key === "하" ? "는" : "은"} ${want}문항 가운데 ${got}문항만 뽑았습니다. 다른 난이도로 채우지 않았습니다.`,
            ]
          : [],
      ),
      ...shapes.flatMap(({ key, want, got }) =>
        got < want
          ? [
              `형식 «${key}»은 ${want}문항 가운데 ${got}문항만 뽑았습니다. 다른 형식으로 채우지 않았습니다.`,
            ]
          : [],
      ),
    ],
  };
}
