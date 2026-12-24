/**
 * HC20201 기본 · 응용 유형의 검산 — 발문에 찍히는 수만 받아 전수로 다시 푼다.
 *
 * 저작 쪽(`core.ts` · `h20201.ts`)을 가져오지 않는다. 같은 값은 문자열 열쇠의 `Set` 으로 한 번만 센다.
 * 바탕(spec.ts)이 올라오면 유형마다 `check(slots)` 가 이 함수들을 부른다.
 */

const range = (lo: number, hi: number) => {
  const out: number[] = [];
  for (let x = lo; x <= hi; x += 1) out.push(x);
  return out;
};
const distinct = (xs: readonly number[]) => [...new Set(xs.map((x) => `${x + 0}`))].map(Number);
const add = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** B2: 값 v 가 A 에 속하나 — 0 N 의 약수 · 1 {2k+c ∣ k 는 자연수} · 2 {x ∣ x²<N, x 는 정수} */
export function belongs(kind: number, n: number, v: number): boolean {
  if (kind === 0) return range(1, n).some((d) => d === v && n % d === 0);
  if (kind === 1) return range(1, 500).some((k) => 2 * k + n === v);
  return range(-100, 100).some((x) => x === v && x * x < n);
}

/** B3 */
export function rosterSum(form: number, p: number, q: number, r: number): number {
  if (form === 0) return add(range(1, p).filter((d) => p % d === 0));
  if (form === 1) return add(range(q, r).filter((x) => x % p === 0));
  return add(range(1, 200).filter((x) => q < 2 * x + 1 && 2 * x + 1 <= r));
}

/** B4: cx²+ax+B=0 에 r 이 들어 있을 때 a 를 구하고, 근의 공식으로 다른 근 */
export function otherRoot(c: number, r: number, b: number): number {
  const a = -(c * r * r + b) / r;
  const d = a * a - 4 * c * b;
  if (d < 0) throw Error("실근이 없습니다.");
  const roots = [(-a + Math.sqrt(d)) / (2 * c), (-a - Math.sqrt(d)) / (2 * c)];
  const other = roots.filter((x) => Math.abs(x - r) > 1e-9);
  if (other.length !== 1) throw Error("다른 근이 하나가 아닙니다.");
  return other[0];
}

/** B5 */
export function rosterExplain(form: number, p: number, q: number, n: number): number {
  if (form === 0) return add(distinct(range(1, n).map((k) => p * k + q)));
  if (form === 1) return add(distinct(range(1, n).map((k) => k * k + q)));
  return add(range(-100, 100).filter((x) => p < 2 * x + 1 && 2 * x + 1 <= q));
}

/**
 * B6: 찍힌 조건 `\{식 \mid k\text{는 }범위\}` 를 읽어 원소를 만든다.
 * 식은 `pk` · `pk+p` · `k^2` · `2k` · `p^k` · `pk` 꼴, 범위는 «n 이하의 자연수» · «n보다 작은 음이 아닌 정수».
 */
export function readRule(text: string): number[] {
  const m = /\\\{(.+)\\mid k\\text\{는 \}(\d+)\\text\{(.+)\}\\\}/.exec(text);
  if (!m) throw Error(`조건을 읽을 수 없습니다: ${text}`);
  const [, expr, bound, tail] = m;
  const n = Number(bound);
  const ks = tail.trim() === "이하의 자연수" ? range(1, n) : tail.trim() === "보다 작은 음이 아닌 정수" ? range(0, n - 1) : null;
  if (!ks) throw Error(`범위를 읽을 수 없습니다: ${tail}`);
  const f = (k: number): number => {
    let mm: RegExpExecArray | null;
    if ((mm = /^(\d*)k\+(\d+)$/.exec(expr))) return Number(mm[1] || 1) * k + Number(mm[2]);
    if ((mm = /^(\d*)k$/.exec(expr))) return Number(mm[1] || 1) * k;
    if (expr === "k^2") return k * k;
    if ((mm = /^(\d+)\^k$/.exec(expr))) return Number(mm[1]) ** k;
    throw Error(`식을 읽을 수 없습니다: ${expr}`);
  };
  return ks.map(f);
}
export const sameRoster = (a: readonly number[], b: readonly number[]) =>
  distinct(a).sort((x, y) => x - y).join(",") === distinct(b).sort((x, y) => x - y).join(",");

/** A1: 칸의 원소에서 묻는 집합 */
export function readVenn(onlyA: readonly number[], both: readonly number[], onlyB: readonly number[], ask: number): number[] {
  return distinct([...(ask ? onlyB : onlyA), ...both]).sort((x, y) => x - y);
}

/** A2 · A6: {x op y ∣ x∈A, y∈B} 의 원소의 합 */
export function opSum(op: string, a: readonly number[], b: readonly number[]): number {
  const f = op === "+" ? (x: number, y: number) => x + y : op === "-" ? (x: number, y: number) => x - y : (x: number, y: number) => x * y;
  const out: number[] = [];
  for (const x of a) for (const y of b) out.push(f(x, y));
  return add(distinct(out));
}

/** A3: 다항식 ax²+bx+c 와 부등호로 정수해를 [-60, 60] 에서 모두 찾는다 */
export function integerSolutions(a: number, b: number, c: number, strict: boolean): number[] {
  return range(-60, 60).filter((x) => {
    const v = a * x * x + b * x + c;
    return strict ? v < 0 : v <= 0;
  });
}

/**
 * A4: i 를 곱해 가며 iⁿ — 주기를 쓰지 않는다. 항(부호 × 지수의 배수, 0 은 없음)의 합으로 만든 집합
 * {… ∣ n=1, …, 24} 의 원소의 합(실수부, 허수부)
 */
export function powerSetSum(...terms: readonly number[]): [number, number] {
  const pow = (k: number): [number, number] => {
    let z: [number, number] = [1, 0];
    for (let t = 0; t < k; t += 1) z = [-z[1], z[0]];
    return z;
  };
  const seen = new Map<string, [number, number]>();
  for (let n = 1; n <= 24; n += 1) {
    const v: [number, number] = [0, 0];
    for (const t of terms) {
      if (t === 0) continue;
      const z = pow(Math.abs(t) * n);
      v[0] += Math.sign(t) * z[0];
      v[1] += Math.sign(t) * z[1];
    }
    seen.set(`${v[0] + 0},${v[1] + 0}`, [v[0] + 0, v[1] + 0]);
  }
  const vs = [...seen.values()];
  return [add(vs.map((v) => v[0])), add(vs.map((v) => v[1]))];
}

/** A5 */
export function absSetSum(form: number, a: number, b: number, lo: number, hi: number): number {
  return add(distinct(range(lo, hi).map((x) => Math.abs(x - a) + (form ? -1 : 1) * Math.abs(x - b))));
}

/** A7: 몫이 정수(꼴 0 · 1) · 자연수(꼴 2)가 되는 정수 x 를 [-3N, 3N] 에서 찾는다 */
export function quotientRoster(form: number, n: number, c: number): number[] {
  return range(-3 * n - 10, 3 * n + 10).filter((x) => {
    const d = form === 1 ? 2 * x + c : x + c;
    if (d === 0 || n % d !== 0) return false;
    return form === 2 ? n / d > 0 : true;
  });
}
