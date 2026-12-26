/**
 * 공통수학1 모자란 여섯 단원 보강(2026-12-26)의 공용 도우미 — `six*.ts` 만 쓴다.
 * 보고서: `docs/planning/tracks/reports/high-common1-six-20261226.md`.
 */
import {
  buildCatalog,
  catalogPicker,
  type Candidate,
} from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import type { GapBody } from "../gap/shared";
import { q, qTex, qValue, type Q } from "../numbers";
import { $ } from "../pick";

export type Valued = readonly [tex: string, value: number];
export const qv = (x: Q): Valued => [qTex(x), qValue(x)] as const;
export const iv = (n: number): Valued => [String(n), n] as const;

/** 열쇠에서 고른 0 ~ 4 — 정답이 보기 다섯 가운데 몇째로 작은지(한쪽에 몰리지 않게). */
export function rankOf(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i += 1)
    h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
  return (h >>> 0) % 5;
}

/**
 * 오답 넷 — 풀이의 실수(`mistakes`)를 앞에서부터 쓰되, 정답보다 작은 보기가 `below` 개가 되게 고른다.
 * 실수로 모자란 쪽은 `fillers`(값이 될 수 있는 범위 안의 수)로 채운다. 실수는 적어도 둘 들어가야 한다.
 * `lo` · `hi` 밖의 값(값이 될 수 없는 수 — 개수의 음수 따위)은 쓰지 않는다. 서지 않으면 null.
 */
export function pickFour(
  ans: number,
  mistakes: readonly Valued[],
  fillers: readonly Valued[],
  below: number,
  lo = -Infinity,
  hi = Infinity,
): string[] | null {
  const ok = (v: number) =>
    Number.isFinite(v) && v >= lo - 1e-9 && v <= hi + 1e-9;
  const uniq = (xs: readonly Valued[], seen: number[]) => {
    const out: Valued[] = [];
    for (const x of xs) {
      if (!ok(x[1]) || seen.some((s) => Math.abs(s - x[1]) < 1e-9)) continue;
      seen.push(x[1]);
      out.push(x);
    }
    return out;
  };
  const seen = [ans];
  const ms = uniq(mistakes, seen);
  const fs = uniq(fillers, seen);
  const lowM = ms.filter((x) => x[1] < ans);
  const highM = ms.filter((x) => x[1] > ans);
  const lowF = fs.filter((x) => x[1] < ans);
  const highF = fs.filter((x) => x[1] > ans);
  // 첫 실수(핵심 실수)는 꼭 넣는다 — 그 실수가 들어가는 자리 가운데 `below` 에서 가장 가까운 것을 쓴다.
  const first = ms[0];
  for (const b of [0, 1, -1, 2, -2, 3, -3, 4, -4].map((d) => below + d)) {
    if (b < 0 || b > 4) continue;
    const takeLow = [...lowM, ...lowF].slice(0, b);
    const takeHigh = [...highM, ...highF].slice(0, 4 - b);
    if (takeLow.length !== b || takeHigh.length !== 4 - b) continue;
    const chosen = [...takeLow, ...takeHigh];
    // 실수 값은 쪽마다 앞에 서 있어 자리가 있으면 먼저 들어간다 — 핵심 실수 하나만 꼭 지킨다
    if (first && !chosen.includes(first)) continue;
    return chosen.map((x) => $(x[0]));
  }
  return null;
}

/**
 * 보기를 낼 때 쓰는 오답 넷(2026-12-26 독립 검토 2.2 뒤) — 실수에서 나온 값을 넷까지 모두 쓰고, 모자란 만큼만
 * `fillers` 로 채운다. 채움은 정답보다 작은 보기가 `below` 개에 가깝게 고른다. 서지 않으면 null.
 * 후보를 받아들일지는 여전히 `pickFour` 로 정한다(목록의 차례 · 문항이 바뀌지 않게) — 이 함수는 보기만 다시 고른다.
 */
/** `seededCatalog` 이 순위를 고를 때만 켠다 — 켜져 있으면 `pickReal` 은 바란 순위 그대로만 낸다 */
let exactRank = false;
/** 마지막 `pickReal` 이 받은 실수의 값(시험이 «실수에서 나온 보기»를 세는 데 쓴다) */
let lastReal: string[] = [];
const REAL = new WeakMap<GapBody, string[]>();
/** 이 문항의 보기 가운데 실수에서 나온 값 — `pickReal` 로 다시 고른 문항만 */
export const realChoices = (body: GapBody): string[] | undefined =>
  REAL.get(body);

export function pickReal(
  ans: number,
  mistakes: readonly Valued[],
  fillers: readonly Valued[],
  below: number,
  lo = -Infinity,
  hi = Infinity,
): string[] | null {
  const ok = (v: number) =>
    Number.isFinite(v) && v >= lo - 1e-9 && v <= hi + 1e-9;
  const seen = [ans];
  const take = (xs: readonly Valued[]) => {
    const out: Valued[] = [];
    for (const x of xs) {
      if (!ok(x[1]) || seen.some((s) => Math.abs(s - x[1]) < 1e-9)) continue;
      seen.push(x[1]);
      out.push(x);
    }
    return out;
  };
  const all = take(mistakes);
  const fills = take(fillers);
  lastReal = all.map((x) => $(x[0]));
  // 실수의 값은 둘(있는 만큼)을 꼭 넣고, 나머지 자리는 남은 실수를 먼저, 그다음 채움으로 — 정답보다 작은 보기가
  // `below` 개에 가깝게. 꼭 넣을 둘은 앞의 실수부터 짝을 바꾸어 본다(핵심 실수가 늘 한쪽이면 순위가 몰린다).
  // 맨 앞의 값은 핵심 실수 — 늘 넣는다. 짝만 바꾼다.
  const pairs: number[][] = [];
  for (let j = 1; j < all.length; j += 1) pairs.push([0, j]);
  if (!pairs.length) pairs.push(all.map((_, i) => i));
  for (const d of exactRank ? [0] : [0, 1, -1, 2, -2, 3, -3, 4, -4])
    for (const pair of pairs) {
      const must = pair.map((i) => all[i]!);
      const rest = [...all.filter((_, i) => !pair.includes(i)), ...fills];
      const need = 4 - must.length;
      const wantLow = below + d - must.filter((x) => x[1] < ans).length;
      if (wantLow < 0 || wantLow > need) continue;
      const low = rest.filter((x) => x[1] < ans);
      const high = rest.filter((x) => x[1] > ans);
      if (low.length < wantLow || high.length < need - wantLow) continue;
      return [
        ...must,
        ...low.slice(0, wantLow),
        ...high.slice(0, need - wantLow),
      ].map((x) => $(x[0]));
    }
  return null;
}

/** `(x-3)(x+2)` · `x(x-4)` — 두 근의 곱 꼴 */
export function twoFactors(r1: number, r2: number, v = "x"): string {
  const one = (r: number) =>
    r === 0 ? v : r > 0 ? `(${v}-${r})` : `(${v}+${-r})`;
  if (r1 === 0) return `${v}${one(r2)}`;
  if (r2 === 0) return `${v}${one(r1)}`;
  return `${one(r1)}${one(r2)}`;
}

/** 정답 둘레의 정수 — 보기를 채우는 수 */
export const around = (ans: number, step = 1, n = 6): Valued[] =>
  Array.from({ length: n }, (_, i) => {
    const k = (Math.floor(i / 2) + 1) * step * (i % 2 === 0 ? 1 : -1);
    return iv(ans + k);
  });

/** 분수 정답 둘레 — 분모가 2 이하이면 1/2 걸음, 그 밖은 1 걸음(분모가 바뀐 낯선 분수를 만들지 않는다) */
export const aroundQ = (ans: Q, n = 6): Valued[] =>
  Array.from({ length: n }, (_, i) => {
    const step = ans.d <= 2 ? 2 : 1;
    const k = q((Math.floor(i / 2) + 1) * (i % 2 === 0 ? 1 : -1), step);
    return qv(q(ans.n * k.d + k.n * ans.d, ans.d * k.d));
  });

/** 음수면 괄호 — 분수는 `\left( \right)` */
export const parTex = (t: string) =>
  !t.startsWith("-")
    ? t
    : t.includes("\\dfrac")
      ? `\\left(${t}\\right)`
      : `(${t})`;

/**
 * 보기를 다시 고르는 함수 — 목록을 다 고른 뒤 꼴 안에서 정답의 크기 순위를 돌려 가며 매긴다.
 * 생성기는 `choose` 로 보기를 고르고 그 함수를 몸통에 달아 둔다.
 */
const REDO = new WeakMap<object, (below: number) => string[] | null>();
/** 후보에 «보기를 다시 고르는 함수»를 단다 */
export function attach(
  cand: Candidate<GapBody>,
  redo: (below: number) => string[] | null,
): Candidate<GapBody> {
  REDO.set(cand.body, redo);
  return cand;
}

/** 정해진 씨앗으로 후보를 모아 꼴마다 정한 수만큼 — 같은 문항 열쇠는 하나만. */
export function seededCatalog(
  make: (rng: Rng) => Candidate<GapBody> | null,
  seedBase: number,
  quotas: Readonly<Record<string, number>>,
  tries = 4000,
  /**
   * 독립 검토가 바꾼 문항(목록의 차례 0 부터 → 새 수로 만든 후보). 목록을 다 고른 뒤 그 자리만 바꾼다 — 앞뒤 문항은
   * 그대로다. 새 후보의 꼴은 바뀌는 문항의 꼴과 같아야 하고, 열쇠는 목록의 다른 문항과 겹치지 않아야 한다.
   */
  fix: Readonly<Record<number, () => Candidate<GapBody> | null>> = {},
) {
  return catalogPicker(() => {
    const c = buildCatalog(make, { seedBase, tries, quotas });
    for (const [tag, n] of Object.entries(c.short))
      if (n > 0) throw new Error(`꼴 ${tag} 의 문항이 ${n} 모자란다`);
    const items = [...c.items];
    for (const [at, f] of Object.entries(fix)) {
      const i = Number(at);
      const next = f();
      if (!next) throw new Error(`바꿀 문항 ${i} 를 만들 수 없다`);
      if (next.tag !== items[i]?.tag)
        throw new Error(`바꿀 문항 ${i} 의 꼴이 다르다(${next.tag})`);
      items[i] = next;
    }
    const keys = items.map((it) => it.key);
    for (const [i, k] of keys.entries())
      if (keys.indexOf(k) !== i)
        throw new Error(`목록 ${i} 의 열쇠가 겹친다(${k})`);
    // 꼴마다 정답의 순위를 0, 2, 4, 1, 3 … 으로 돌린다(한쪽에 몰리지 않게)
    // 실수의 값을 둘씩 꼭 넣으면 바란 순위가 안 되는 문항이 있다 — 그때는 아직 덜 쓴 순위를 바란 순위 그대로 찾고,
    // 그래도 없을 때만 가까운 순위로 물러선다(한 순위가 꼴의 절반을 넘지 않게).
    const at = new Map<string, number>();
    const size = new Map<string, number>();
    for (const it of items) size.set(it.tag, (size.get(it.tag) ?? 0) + 1);
    const used = new Map<string, number[]>();
    const out = items.map((it) => {
      const redo = REDO.get(it.body);
      const i = at.get(it.tag) ?? 0;
      at.set(it.tag, i + 1);
      if (!redo) return it;
      const want = [0, 2, 4, 1, 3][i % 5]!;
      const cap = Math.ceil((size.get(it.tag) ?? 1) / 2);
      const n = used.get(it.tag) ?? [0, 0, 0, 0, 0];
      used.set(it.tag, n);
      const order = [
        want,
        ...[0, 1, 2, 3, 4]
          .filter((r) => r !== want)
          .sort((x, y) => n[x]! - n[y]!),
      ];
      let got: string[] | null = null;
      exactRank = true;
      try {
        for (const r of order) {
          if (n[r]! >= cap) continue;
          got = redo(r);
          if (got) {
            n[r]! += 1;
            break;
          }
        }
      } finally {
        exactRank = false;
      }
      got ??= redo(want);
      if (!got) return it;
      const body = { ...it.body, distractors: got };
      REAL.set(
        body,
        got.filter((g) => lastReal.includes(g)),
      );
      return { ...it, body };
    });
    return { items: out, short: c.short };
  });
}

/** `(x-p)(x-q)` 꼴의 전개 — x² − (p+q)x + pq 의 계수(오름차순) */
export const fromTwo = (p: number, r: number): number[] => [p * r, -(p + r), 1];

/** 합의 식 — 0 은 빼고(합의 식 규칙), 음수는 괄호. 모두 0 이면 `0` */
export function sumTex(xs: readonly number[]): string {
  const ts = xs.filter((x) => x !== 0);
  if (ts.length === 0) return "0";
  return ts.map((x, i) => (i > 0 && x < 0 ? `(${x})` : `${x}`)).join("+");
}

/** 부호 붙은 항 `+3` · `-3` */
export const signed = (k: number) => (k < 0 ? `${k}` : `+${k}`);
/** 음수면 괄호 */
export const par = (k: number | string) =>
  String(k).startsWith("-") ? `(${k})` : `${k}`;
