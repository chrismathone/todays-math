/**
 * 보강 유형의 «서로 다른 문항 목록» (2026-12-25 · 중등 보강 4차 검토 fix-mid1a).
 *
 * 생성기를 정해진 씨앗으로 여러 번 돌려 후보를 모으고,
 *   ⑴ **답을 정하는 값**으로 정규화한 열쇠(`key`)가 같은 후보는 하나만 남기고
 *      (닮음 · 배수 · 평행이동 · 좌우 바꿈 · 부호 바꿈을 없앤 열쇠는 생성기가 짓는다),
 *   ⑵ 같은 묶음(`group` — 예: 같은 ∠A)은 `groupCap` 까지만,
 *   ⑶ 물음의 꼴(`tag`)마다 정한 수(`quotas`)만큼 고른다.
 * 꼴에 후보가 모자라면 모자란 채로 멈춘다(수만 바꾼 되풀이로 채우지 않는다).
 *
 * 생성기는 이 목록에서 하나를 고른다 — 적재기가 `collectDistinctVariants` 로 모으는 문항이
 * 곧 이 목록이 되어, «같은 문항»이 열쇠 단위로 막힌다.
 */
import { createRng } from "../elementary/rng";
import type { Rng } from "../elementary/types";

export type Candidate<B> = {
  body: B;
  /** 답을 정하는 값을 정규화한 열쇠 — 물음의 꼴을 포함한다. */
  key: string;
  /** 물음의 꼴 */
  tag: string;
  /** 같은 묶음 — 상한을 둔다(없으면 상한 없음). */
  group?: string;
};

export type CatalogOptions = {
  seedBase: number;
  tries: number;
  quotas: Readonly<Record<string, number>>;
  groupCap?: number;
};

export type Catalog<B> = {
  items: readonly Candidate<B>[];
  /** 꼴마다 못 채운 수 */
  short: Readonly<Record<string, number>>;
};

export function buildCatalog<B>(
  make: (rng: Rng) => Candidate<B> | null,
  opts: CatalogOptions,
): Catalog<B> {
  const pools = new Map<string, Candidate<B>[]>();
  const seen = new Set<string>();
  for (let i = 0; i < opts.tries; i += 1) {
    const got = make(createRng(opts.seedBase + i * 7919));
    if (!got || seen.has(got.key) || !(got.tag in opts.quotas)) continue;
    seen.add(got.key);
    const pool = pools.get(got.tag) ?? [];
    pool.push(got);
    pools.set(got.tag, pool);
  }
  const used = new Map<string, number>();
  const take = new Map<string, Candidate<B>[]>();
  const cap = opts.groupCap ?? Infinity;
  // 꼴을 번갈아 하나씩 — 앞의 꼴이 묶음 상한을 다 먹지 않게.
  let moved = true;
  while (moved) {
    moved = false;
    for (const [tag, want] of Object.entries(opts.quotas)) {
      const got = take.get(tag) ?? [];
      if (got.length >= want) continue;
      const pool = pools.get(tag) ?? [];
      const at = pool.findIndex(
        (c) => c.group === undefined || (used.get(c.group) ?? 0) < cap,
      );
      if (at < 0) continue;
      const [c] = pool.splice(at, 1);
      if (c!.group !== undefined)
        used.set(c!.group, (used.get(c!.group) ?? 0) + 1);
      got.push(c!);
      take.set(tag, got);
      moved = true;
    }
  }
  const items = Object.keys(opts.quotas).flatMap((t) => take.get(t) ?? []);
  const short = Object.fromEntries(
    Object.entries(opts.quotas).map(([t, n]) => [
      t,
      n - (take.get(t)?.length ?? 0),
    ]),
  );
  return { items, short };
}

/** 목록을 한 번만 짓고, 생성기는 rng 로 그 가운데 하나를 고른다. */
export function catalogPicker<B>(build: () => Catalog<B>) {
  let memo: Catalog<B> | null = null;
  const catalog = () => (memo ??= build());
  return {
    catalog,
    pick: (rng: Rng): B => {
      const { items } = catalog();
      if (items.length === 0) throw new Error("목록이 비었습니다");
      return items[Math.floor(rng() * items.length)]!.body;
    },
  };
}

/** 열쇠용 — 정수 묶음을 최대공약수로 나눈다(0 은 그대로). */
export function reduceInts(xs: readonly number[]): number[] {
  const g = xs.reduce((a, b) => gcdInt(a, Math.abs(b)), 0);
  return g === 0 ? [...xs] : xs.map((x) => x / g);
}
function gcdInt(a: number, b: number): number {
  return b ? gcdInt(b, a % b) : a;
}
