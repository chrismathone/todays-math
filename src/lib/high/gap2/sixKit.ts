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
) {
  return catalogPicker(() => {
    const c = buildCatalog(make, { seedBase, tries, quotas });
    for (const [tag, n] of Object.entries(c.short))
      if (n > 0) throw new Error(`꼴 ${tag} 의 문항이 ${n} 모자란다`);
    // 꼴마다 정답의 순위를 0, 2, 4, 1, 3 … 으로 돌린다(한쪽에 몰리지 않게)
    const at = new Map<string, number>();
    const out = c.items.map((it) => {
      const redo = REDO.get(it.body);
      const i = at.get(it.tag) ?? 0;
      at.set(it.tag, i + 1);
      if (!redo) return it;
      const got = redo([0, 2, 4, 1, 3][i % 5]!);
      return got ? { ...it, body: { ...it.body, distractors: got } } : it;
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
