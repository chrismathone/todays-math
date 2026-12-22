/** 방정식과 부등식 앞부분(HC10201~HC10206) 저작 파일이 함께 쓰는 표기 도구. 검산은 `check.ts`에 따로 둔다. */
import { P } from "../../mp";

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
