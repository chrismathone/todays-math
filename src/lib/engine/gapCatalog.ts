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
  /**
   * 고른 문항끼리 겹치면 안 되는 값 — 꼴이 달라도 하나만 고른다(예: 같은 분자 · 같은 배수).
   * 앞의 꼴(`quotas` 차례)이 먼저 고른 것이 남는다. `key` 와 달리 후보를 모을 때는 거르지 않는다.
   */
  distinct?: readonly string[];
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
  const order = Object.keys(opts.quotas);
  const cap = opts.groupCap ?? Infinity;
  /** 꼴을 번갈아 하나씩 — 앞의 꼴이 묶음 상한을 다 먹지 않게. `banned` 후보는 건너뛴다. */
  const select = (banned: ReadonlySet<Candidate<B>>) => {
    const used = new Map<string, number>();
    const take = new Map<string, Candidate<B>[]>();
    const left = new Map(
      [...pools].map(([t, p]) => [t, p.filter((c) => !banned.has(c))]),
    );
    let moved = true;
    while (moved) {
      moved = false;
      for (const [tag, want] of Object.entries(opts.quotas)) {
        const got = take.get(tag) ?? [];
        if (got.length >= want) continue;
        const pool = left.get(tag) ?? [];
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
    return take;
  };
  // `distinct` 가 겹치면 뒤의 꼴(quotas 차례)이 고른 것을 빼고 다시 고른다 — 앞의 꼴이 고른 것은 그대로 남는다.
  const banned = new Set<Candidate<B>>();
  let take = select(banned);
  for (;;) {
    const owner = new Map<string, Candidate<B>>();
    let clash: Candidate<B> | null = null;
    for (const c of order.flatMap((t) => take.get(t) ?? [])) {
      for (const d of c.distinct ?? []) {
        if (owner.has(d)) clash ??= c;
        else owner.set(d, c);
      }
      if (clash) break;
    }
    if (!clash) break;
    banned.add(clash);
    take = select(banned);
  }
  const items = order.flatMap((t) => take.get(t) ?? []);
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
