/**
 * 근의 조건 차시(HC10216)의 겹침 열쇠 — 한 유형 안에서 «배수 · 부호 · 평행이동만 다른 문항»을 찾는다.
 *
 * 문항의 다항식마다 근의 모양이 바뀌는 k(이차식의 판별식이 0인 값, k에 관계없는 근이 이차식의 근이 되는 값)를 구하고,
 * 그 k마다 세 근의 모임을 늘어놓는다. 모든 모임에 나온 수를 평행이동 · 배수로 0과 1 사이로 옮기고(서로 다른 수가 둘
 * 이하이면 평행이동하면 모든 문항이 같아지므로 배수와 부호만), 뒤집은 것과 견주어 작은 쪽을 쓴다.
 * 실근의 합을 묻거나 근의 부호를 따지는 문항은 평행이동이 답의 짜임을 바꾸므로(근이 셋인 경우와 하나인 경우가 다르게
 * 옮고, 양수인 근이 바뀐다) 배수와 부호만 쓴다.
 *
 * 답을 그대로 견주지 않는다 — 배수만 다른 문항은 답도 그 배수만큼 다르다(81 · 84 · 85 는 2, 6, 4). 그 대신
 *  - 수만 든 칸(차, 범위)은 같은 배수로 나누어 열쇠에 넣고,
 *  - k가 자연수 · 정수인 문항은 k를 옮기면 셈이 달라지므로, 근의 모양이 바뀌는 k 자체(부호만 바꾼 것까지)를 열쇠에 넣는다.
 *  - 다른 문자(a)가 든 문항은 답에 적힌 그 문자의 값을 넣어 본다.
 * 열쇠를 세울 수 없는 문항(문자가 m, n 둘인 순서쌍 세기)은 null 이다.
 */
import { coef, E, minus, n, put, times, val, type Sum } from "../../check";
import { fixedRoots, quotientBy, sideOf } from "./check";

const num = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
const round = (v: number) => {
  const r = Math.round(v * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
};
const evalIn = (S: Sum, letter: string, v: number) =>
  [0, 1, 2, 3, 4].reduce((u, e) => u + num(coef(S, letter, e)) * v ** e, 0);

/** k에 대한 다항식(이차까지)의 실근. 늘 0이면 null */
function rootsIn(S: Sum, letter: string): number[] | null {
  const cs = [0, 1, 2, 3, 4].map((e) => num(coef(S, letter, e)));
  const deg = cs.reduce((d, c, e) => (Math.abs(c) > 1e-12 ? e : d), -1);
  if (deg < 0) return null;
  if (deg === 0) return [];
  if (deg === 1) return [-cs[0] / cs[1]];
  if (deg === 2) {
    const D = cs[1] * cs[1] - 4 * cs[2] * cs[0];
    if (D < -1e-12) return [];
    const s = Math.sqrt(Math.max(D, 0));
    return [(-cs[1] - s) / (2 * cs[2]), (-cs[1] + s) / (2 * cs[2])];
  }
  throw Error("삼차 이상의 k 식은 다루지 않습니다.");
}

type Part = { r: Sum; fixed: number | null; Q: Sum };
/** k에 관계없는 근(없으면 x=k)으로 나눈 몫의 이차식 */
function split(f: Sum): Part {
  const fr = fixedRoots(f);
  if (fr.length)
    return { r: n(fr[0]), fixed: fr[0], Q: quotientBy(f, n(fr[0])) };
  return { r: E("k"), fixed: null, Q: quotientBy(f, E("k")) };
}
/** 근의 모양이 바뀌는 k와 그때의 실근 */
function critical(parts: readonly Part[]): { ks: number[]; sets: number[][] } {
  const ks = new Set<number>();
  for (const { r, Q } of parts) {
    const B = coef(Q, "x", 1);
    const C = coef(Q, "x", 0);
    const disc = minus(times(B, B), times(n(4), C));
    for (const S of [disc, put(Q, "x", r)]) {
      const zs = rootsIn(S, "k");
      if (zs === null) throw Error("모든 k에서 근의 모양이 같습니다.");
      for (const z of zs) ks.add(round(z));
    }
  }
  const sorted = [...ks].sort((u, w) => u - w);
  const sets = sorted.map((k) =>
    parts
      .flatMap(({ fixed, Q }) => {
        const b = evalIn(coef(Q, "x", 1), "k", k);
        const c = evalIn(coef(Q, "x", 0), "k", k);
        const D = b * b - 4 * c;
        const quad =
          D < -1e-9
            ? []
            : [
                (-b - Math.sqrt(Math.max(D, 0))) / 2,
                (-b + Math.sqrt(Math.max(D, 0))) / 2,
              ];
        return [fixed ?? k, ...quad];
      })
      .map(round)
      .sort((u, w) => u - w),
  );
  return { ks: sorted, sets };
}

/** 모임들을 평행이동 · 배수 · 부호로 옮긴 글과 그 배수. shift 가 거짓이면 배수 · 부호만 */
function normalize(
  sets: readonly number[][],
  shift = true,
): { text: string; scale: number } {
  const all = [...new Set(sets.flat())].sort((u, w) => u - w);
  const lo = all[0] ?? 0;
  const hi = all.at(-1) ?? 0;
  const affine = shift && all.length >= 3;
  const scale = affine ? hi - lo : Math.max(...all.map(Math.abs), 1e-12);
  const map = (flip: boolean) =>
    sets
      .map((s) =>
        s
          .map((x) => {
            const y = affine ? (x - lo) / scale : x / scale;
            return round(flip ? (affine ? 1 - y : -y) : y);
          })
          .sort((u, w) => u - w)
          .join(","),
      )
      .sort()
      .join("|");
  const [a, b] = [map(false), map(true)];
  return { text: a < b ? a : b, scale };
}

/** 문항 하나의 겹침 열쇠. 세울 수 없으면 null */
export function overlapKey(
  prompt: string,
  slots: readonly string[],
  answer: string,
): string | null {
  const polys = slots.filter((s) => s.includes("x"));
  const extras = slots.filter((s) => !s.includes("x"));
  if (!polys.length || polys.some((s) => !s.includes("k"))) return null;
  const others = [...new Set(polys.join("").match(/[a-jl-wyz]/g) ?? [])];
  if (others.length > 1) return null;
  try {
    const fs = polys.map((s) => sideOf(s));
    const subs = others.length
      ? [
          ...answer.matchAll(new RegExp(`\\$${others[0]}=(-?\\d+)\\$`, "g")),
        ].map(([, v]) => Number(v))
      : [null];
    if (!subs.length) return null;
    const ks: number[] = [];
    const sets = subs.flatMap((v) => {
      const parts = fs.map((f) =>
        split(v === null ? f : put(f, others[0], n(v))),
      );
      const got = critical(parts);
      ks.push(...got.ks);
      return got.sets;
    });
    // 실근의 합을 묻거나 근의 부호를 따지는 문항은 0 의 자리가 판단을 정한다 — 평행이동하면 경우마다 더하는
    // 근의 개수만큼 다르게 옮거나(실근의 합), 양수인 근이 바뀐다(중근이 양수). 그래서 배수 · 부호만 정규화한다.
    const { text, scale } = normalize(
      sets,
      !/근의 합|양수|음수|절댓값/.test(prompt),
    );
    const extra = extras
      .map((e) => (/^-?\d+$/.test(e) ? String(round(Number(e) / scale)) : e))
      .join(",");
    const realK =
      /(실수|상수) \$k\$/.test(prompt) && !/(자연수|정수) \$k\$/.test(prompt);
    const kText = realK
      ? ""
      : [ks, ks.map((k) => -k)]
          .map((l) => [...l].sort((u, w) => u - w).join(","))
          .sort()[0];
    return `${text}#${extra}#${kText}`;
  } catch {
    return null;
  }
}
