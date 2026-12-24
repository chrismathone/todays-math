/**
 * 공통수학2 HC20101 ~ HC20104(평면좌표)의 정확한 셈. 공용 틀(spec · more · family)에 기대지 않는다.
 *
 * 설계: `docs/planning/tracks/reports/high-common2-design-20101-20104.md` §7 · §9.
 * 이 파일의 셈은 **코드 안에서 수를 고르고 검산하는 데만** 쓴다. 외적(cross)은 기울기와 같은 뜻이라 해설 · 다른 풀이 ·
 * 오답 설명에 옮기지 않는다(HC20105 직선의 방정식이 뒤 차시다). 해설은 거리 · 내분점 · 무게중심 공식으로 쓴다.
 */
export type P = readonly [x: number, y: number];

export const d2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const dist = (a: P, b: P) => Math.sqrt(d2(a, b));
/** 세 점이 이루는 넓이의 두 배(부호 있음) */
export const cross = (a: P, b: P, c: P) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const EPS = 1e-9;
export const near = (a: number, b: number, eps = 1e-7) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
export const same = (a: P, b: P) => near(a[0], b[0]) && near(a[1], b[1]);
export const collinear = (a: P, b: P, c: P) => Math.abs(cross(a, b, c)) < EPS * Math.max(1, d2(a, b), d2(a, c));

export const gcd = (a: number, b: number): number => {
  [a, b] = [Math.abs(a), Math.abs(b)];
  while (b) [a, b] = [b, a % b];
  return a;
};
export const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;

/** 음이 아닌 정수 n = k²·r (r 은 제곱 인수가 없다) → [k, r]. √n = k√r */
export function surd(n: number): [number, number] {
  if (!Number.isInteger(n) || n < 0) throw new Error(`surd: 음이 아닌 정수가 아니다 ${n}`);
  let [k, r] = [1, n];
  for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) [k, r] = [k * f, r / (f * f)];
  return [k, r];
}
export const isSquare = (n: number) => Number.isInteger(n) && n >= 0 && surd(n)[1] === 1;

/** 삼각형의 모양 — 세 변의 제곱만으로 가른다(해설도 이 판단을 쓴다). */
export type Kind = {
  degenerate: boolean;
  equilateral: boolean;
  isosceles: boolean;
  angle: "acute" | "right" | "obtuse";
  /** 직각 · 둔각인 꼭짓점(0 · 1 · 2 = 첫째 · 둘째 · 셋째 점) */
  at?: 0 | 1 | 2;
};
export function kind(a: P, b: P, c: P): Kind {
  // 꼭짓점 i 의 맞은편 변의 제곱
  const s = [d2(b, c), d2(a, c), d2(a, b)] as const;
  const degenerate = collinear(a, b, c);
  const eq = (i: number, j: number) => near(s[i], s[j]);
  const equilateral = eq(0, 1) && eq(1, 2);
  const isosceles = eq(0, 1) || eq(1, 2) || eq(0, 2);
  const i = s.indexOf(Math.max(...s)) as 0 | 1 | 2;
  const rest = s[0] + s[1] + s[2] - s[i];
  const angle = near(s[i], rest) ? "right" : s[i] > rest ? "obtuse" : "acute";
  return { degenerate, equilateral, isosceles, angle, ...(angle !== "acute" && { at: i }) };
}

/** 선분 AB 를 m:n 으로 내분하는 점(m, n > 0) */
export function divide(a: P, b: P, m: number, n: number): P {
  if (!(m > 0 && n > 0)) throw new Error(`divide: 비가 양수가 아니다 ${m}:${n}`);
  return [(m * b[0] + n * a[0]) / (m + n), (m * b[1] + n * a[1]) / (m + n)];
}
export const mid = (a: P, b: P): P => divide(a, b, 1, 1);
export const centroid = (a: P, b: P, c: P): P => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];

/** at² + bt + c 의 꼭짓점의 t 와, 범위 [lo, hi] 에서 축이 어디 있는지 */
export function axisIn(a: number, b: number, lo: number, hi: number): "left" | "inside" | "right" {
  if (a <= 0) throw new Error("axisIn: 아래로 볼록한 이차식만");
  const t = -b / (2 * a);
  return t < lo - EPS ? "left" : t > hi + EPS ? "right" : "inside";
}
/** 이차방정식 at² + bt + c = 0 의 판별식의 부호 */
export const discSign = (a: number, b: number, c: number) => Math.sign(b * b - 4 * a * c) as -1 | 0 | 1;
