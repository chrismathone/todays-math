/** 방정식과 부등식 앞부분(HC10201~HC10206) 저작 파일이 함께 쓰는 표기 도구. 검산은 `check.ts`에 따로 둔다. */
import { P } from "../../mp";
import type { Wrong } from "../../spec";

/** 정수 a, b의 복소수 a+bi를 지면에 쓰는 꼴로 적는다. */
export function cnum(a: number, b: number): string {
  if (!b) return `${a}`;
  const im = b === 1 ? "i" : b === -1 ? "-i" : `${b}i`;
  if (!a) return im;
  return b > 0 ? `${a}+${im}` : `${a}${im}`;
}
/** 실수부분과 허수부분이 식인 복소수 */
export const cpx = (re: string, im: string) => `(${re})+(${im})i`;
/** 두 수를 근으로 하고 최고차항의 계수가 1인 이차식 */
export const quad = (r: number, s: number, letter = "x") =>
  P.coef([1, -r - s, r * s], letter);
/** (x-r)(x-s). 같은 근이면 제곱으로, 0인 근은 문자만 쓴다. */
export function factored(r: number, s: number, letter = "x"): string {
  const one = (v: number) =>
    v === 0 ? letter : `(${letter}${v > 0 ? "-" : "+"}${Math.abs(v)})`;
  if (r === s) return `${one(r)}^2`;
  return r === 0
    ? one(r) + one(s)
    : s === 0
      ? one(s) + one(r)
      : one(r) + one(s);
}
/** 두 일차식이 0이 되는 x, y. 정수인 해만 저작한다. */
export function cross(f: P, g: P): [number, number] {
  const row = (h: P) => [
    h.at("x", 1).n,
    h.at("y", 1).n,
    -h.put("x", 0).put("y", 0).n,
  ];
  const [[a, b, e], [c, d, h]] = [row(f), row(g)];
  const D = a * d - b * c;
  const [x, y] = [(e * d - b * h) / D, (a * h - e * c) / D];
  if (!Number.isInteger(x) || !Number.isInteger(y))
    throw Error(`정수인 해가 아닙니다. ${x}, ${y}`);
  return [x, y];
}
/** 이어 쓸 값의 목록. `$x=1$ 또는 $x=2$` */
export const either = (letter: string, values: readonly number[]) =>
  [...new Set(values)].map((v) => `$${letter}=${v}$`).join(" 또는 ");
export const isPrime = (v: number) => {
  if (v < 2) return false;
  for (let d = 2; d * d <= v; d++) if (v % d === 0) return false;
  return true;
};

/**
 * 연립일차방정식 f=0, g=0에서 한 문자를 없애는 과정을 문장으로 쓴다. 끝맺음은 부르는 쪽에서 붙인다.
 * 예: `두 식을 변끼리 빼면 $3y=3$이므로 $y=1$이고, 이를 앞의 식에 대입하면 $x=5$`
 */
export function elim(f: P, g: P, u = "x", v = "y"): string {
  const row = (h: P) => ({
    [u]: h.at(u, 1).n,
    [v]: h.at(v, 1).n,
    c: -h.put(u, 0).put(v, 0).n,
  });
  const [F, G] = [row(f), row(g)];
  const swap = (h: P) => h.put(u, P.v("x")).put(v, P.v("y"));
  const [x, y] = cross(swap(f), swap(g));
  const value: Record<string, number> = { [u]: x, [v]: y };
  // 한 식에 문자가 하나뿐이면 바로 정해진다.
  for (const [one, name, next] of [
    [F, "앞", "뒤"],
    [G, "뒤", "앞"],
  ] as const) {
    const zero = [u, v].find((l) => !one[l]);
    if (!zero) continue;
    const first = zero === u ? v : u;
    return `${name}의 식에서 $${first}=${value[first]}$이고, 이를 ${next}의 식에 대입하면 $${zero}=${value[zero]}$`;
  }
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const cost = (l: string) => {
    const [a, b] = [Math.abs(F[l]), Math.abs(G[l])];
    return (a * b) / gcd(a, b);
  };
  const out = cost(v) <= cost(u) ? v : u;
  const keep = out === v ? u : v;
  const L = cost(out);
  const [m, n] = [L / Math.abs(F[out]), L / Math.abs(G[out])];
  const add = F[out] * G[out] < 0;
  const of = (l: string) => m * F[l] + (add ? 1 : -1) * n * G[l];
  const [K, M] = [of(keep), of("c")];
  const how =
    m === 1 && n === 1
      ? `두 식을 변끼리 ${add ? "더하면" : "빼면"}`
      : add
        ? n === 1
          ? `앞의 식에 $${m}$를 곱하여 뒤의 식과 변끼리 더하면`
          : m === 1
            ? `뒤의 식에 $${n}$를 곱하여 앞의 식과 변끼리 더하면`
            : `앞의 식에 $${m}$, 뒤의 식에 $${n}$를 곱하여 변끼리 더하면`
        : n === 1
          ? `앞의 식에 $${m}$를 곱한 식에서 뒤의 식을 변끼리 빼면`
          : m === 1
            ? `앞의 식에서 뒤의 식에 $${n}$를 곱한 식을 변끼리 빼면`
            : `앞의 식에 $${m}$를 곱한 식에서 뒤의 식에 $${n}$를 곱한 식을 변끼리 빼면`;
  const got =
    K === 1
      ? `$${keep}=${M}$이고`
      : `$${K === -1 ? "-" : K}${keep}=${M}$이므로 $${keep}=${value[keep]}$이고`;
  return `${how} ${got}, 이를 앞의 식에 대입하면 $${out}=${value[out]}$`;
}

/* ── 복소수의 사칙연산 ─────────────────────────────────────────────────────── */

/** 두 부분이 정수인 복소수 */
export type Z = readonly [re: number, im: number];
export const zadd = (z: Z, w: Z): Z => [z[0] + w[0], z[1] + w[1]];
export const zsub = (z: Z, w: Z): Z => [z[0] - w[0], z[1] - w[1]];
export const zmul = (z: Z, w: Z): Z => [
  z[0] * w[0] - z[1] * w[1],
  z[0] * w[1] + z[1] * w[0],
];
/** 허수부분의 부호만 바꾼 수 */
export const flip = (z: Z): Z => [z[0], z[1] === 0 ? 0 : -z[1]];
export const size = (z: Z) => z[0] * z[0] + z[1] * z[1];
export const zt = (z: Z) => cnum(z[0], z[1]);
const mixed = (z: Z) => !!z[0] && !!z[1];
/** 곱에 쓸 때의 꼴. 항이 둘이거나 음수이면 괄호로 묶는다. */
export const zp = (z: Z) =>
  mixed(z) || z[0] < 0 || z[1] < 0 ? `(${zt(z)})` : zt(z);
/** z를 정수 d로 나눈 수. 나누어떨어지지 않으면 분수로 쓴다. */
export function zover(z: Z, d: number): string {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const g =
    gcd(gcd(Math.abs(z[0]), Math.abs(z[1])), Math.abs(d)) * Math.sign(d);
  const [a, b, e] = [z[0] / g || 0, z[1] / g || 0, d / g];
  return e === 1 ? cnum(a, b) : `\\dfrac{${cnum(a, b)}}{${e}}`;
}
/** 약분한 유리수. 음수의 부호는 분수 앞에 쓴다. */
export const ratio = (n: number, d: number) => {
  const text = zover([Math.abs(n), 0], Math.abs(d));
  return n * d < 0 ? `-${text}` : text;
};
/** 이어지는 같은 식을 한 번만 쓰는 등식 */
export const chain = (...parts: readonly string[]) =>
  parts.filter((v, i) => v !== parts[i - 1]).join("=");
/** 분배법칙으로 전개한 네 항. i²은 아직 바꾸지 않는다. */
export function expand([a, b]: Z, [c, d]: Z): string {
  const terms = [
    [a * c, ""],
    [a * d, "i"],
    [b * c, "i"],
    [b * d, "i^2"],
  ] as const;
  return terms
    .filter(([v]) => v)
    .map(([v, l], k) => {
      const m = Math.abs(v);
      return `${v < 0 ? "-" : k ? "+" : ""}${m === 1 && l ? "" : m}${l}`;
    })
    .join("");
}
export function times(z: Z, w: Z): string {
  if (!mixed(z) && !mixed(w)) return `${zp(z)}\\times ${zp(w)}`;
  return mixed(w) || !mixed(z) ? zp(z) + zp(w) : zp(w) + zp(z);
}
/** `(2+i)(3-2i)=6-4i+3i-2i^2=8-i` */
export const product = (z: Z, w: Z) =>
  chain(times(z, w), expand(z, w), zt(zmul(z, w)));
/** 분모를 실수로 고쳐 나누는 과정 */
export function quotient(z: Z, w: Z): string {
  const head = `\\dfrac{${zt(z)}}{${zt(w)}}`;
  if (!w[1]) return chain(head, zover(z, w[0]));
  if (!w[0]) {
    const top = zmul(z, [0, 1]);
    const up = mixed(z) ? `(${zt(z)})i` : `${zp(z)}\\times i`;
    return chain(
      head,
      `\\dfrac{${up}}{${w[1]}i^2}`,
      `\\dfrac{${zt(top)}}{${-w[1]}}`,
      zover(top, -w[1]),
    );
  }
  const c = flip(w);
  const top = zmul(z, c);
  const up = mixed(z) ? times(z, c) : `${zt(z)}(${zt(c)})`;
  return chain(
    head,
    `\\dfrac{${up}}{${times(w, c)}}`,
    `\\dfrac{${zt(top)}}{${size(w)}}`,
    zover(top, size(w)),
  );
}
/* ── 음수의 제곱근 ─────────────────────────────────────────────────────────── */

/** k√m. m은 제곱인 인수가 없는 자연수이다. */
export type S = readonly [k: number, m: number];
export const rt = (v: number | string) => `\\sqrt{${v}}`;
export function pull(v: number): S {
  if (!Number.isInteger(v) || v <= 0) throw Error(`근호 안의 수 ${v}`);
  let [k, m] = [1, v];
  for (let d = 2; d * d <= m; d++)
    while (m % (d * d) === 0) [k, m] = [k * d, m / (d * d)];
  return [k, m];
}
/** `2\sqrt{3}`, i를 붙이면 `2\sqrt{3}i` */
export function surd([k, m]: S, i = false): string {
  if (!k) return "0";
  if (m === 1) return i ? cnum(0, k) : `${k}`;
  return `${k === 1 ? "" : k === -1 ? "-" : k}${rt(m)}${i ? "i" : ""}`;
}
/** 근호 안의 음수의 부호만 i로 바꾼 꼴 */
export const bare = (v: number) =>
  v > 0 ? rt(v) : v === -1 ? "i" : `${rt(-v)}i`;
/** `\sqrt{-12}=\sqrt{12}i=2\sqrt{3}i` */
export const turn = (v: number) => chain(rt(v), bare(v), surd(pull(-v), true));

/* ── 이차방정식의 근 ───────────────────────────────────────────────────────── */

/** (p+k√m i)/d. 허수가 아니면 i를 뺀다. */
export type Root = {
  p: number;
  k: number;
  m: number;
  d: number;
  imaginary: boolean;
};
/** 근의 공식으로 구한 근. k가 양수인 쪽을 적는다. */
export function formula(a: number, b: number, c: number): Root {
  const D = b * b - 4 * a * c;
  if (a <= 0 || !D) throw Error("서로 다른 두 근을 갖는 식만 저작합니다.");
  const [k, m] = pull(Math.abs(D));
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
  const g = gcd(gcd(Math.abs(b), k), 2 * a);
  return { p: -b / g || 0, k: k / g, m, d: (2 * a) / g, imaginary: D < 0 };
}
/** 근 하나. side가 -1이면 근호 앞의 부호가 반대인 근이다. */
export function rootText(r: Root, side: 1 | -1 = 1): string {
  if (!r.imaginary && r.m === 1) return ratio(r.p + side * r.k, r.d);
  const s = surd([side * r.k, r.m], r.imaginary);
  const top = r.p ? `${r.p}${s.startsWith("-") ? s : `+${s}`}` : s;
  return r.d === 1 ? top : `\\dfrac{${top}}{${r.d}}`;
}
/** 두 근을 ±로 함께 쓴 꼴 */
export function bothText(r: Root): string {
  const top = `${r.p || ""}\\pm ${surd([r.k, r.m], r.imaginary)}`;
  return r.d === 1 ? top : `\\dfrac{${top}}{${r.d}}`;
}

/** 답이 복소수인 객관식에서 저작한 오답이 겹칠 때 채우는 값 */
export const nearz = ([a, b]: Z, why: string): Wrong[] =>
  (
    [
      [a, -b],
      [-a, b],
      [b, a],
      [a + 1, b],
      [a, b + 1],
      [a - 1, b],
      [a, b - 1],
    ] as const
  ).map((z) => [cnum(z[0] || 0, z[1] || 0), why]);
