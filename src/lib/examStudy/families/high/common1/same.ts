/**
 * 차시 전체에서 견주는 «같은 수» 열쇠(`More.same`, HC10104 검토 뒤). 문항이 실제로 다루는 두 수 · 세 수를 구해
 * 배수 · 부호 · 순서를 지운다. 다른 유형이라도 열쇠가 같으면 «묻는 값만 다른 문항» 또는 «조건과 답을 맞바꾼
 * 문항»이다(HC10104 검토: 공개-1과 늘린 191, 152와 공개-25, 83과 163).
 */
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 약분한 분수의 글(분모는 양수) */
export const frac = (a: number, b: number): string => {
  if (!Number.isInteger(a) || !Number.isInteger(b) || b === 0) throw Error(`분수가 아닙니다: ${a}/${b}`);
  const g = gcd(a, b) || 1;
  const [n, d] = b < 0 ? [-a / g, -b / g] : [a / g, b / g];
  return `${n}/${d}`;
};
/** 제곱 인수를 걷어 낸 수(부호는 따로) */
export const squareFreePart = (v: number): number => {
  let n = Math.abs(v);
  for (let q = 2; q * q <= n; q++) while (n % (q * q) === 0) n /= q * q;
  return n;
};
/**
 * 두 실수 x, y의 열쇠. sq=(x+y)², dq=(x-y)²(정수, 같은 수를 곱해 정수로 만든 것이어도 된다).
 * 두 수를 같은 배로 늘이거나 한 수의 부호를 바꾸면(두 값이 맞바뀜) 같은 열쇠가 된다.
 */
export const pair = (sq: number, dq: number): string => {
  // (x-y)²이 음수이면 실수 x, y가 없다. «!»로 시작하는 열쇠는 고르는 단계가 버리고 시험이 막는다.
  if (sq < 0 || dq < 0) return `!2:실수 아님(${sq},${dq})`;
  const [lo, hi] = [Math.min(sq, dq), Math.max(sq, dq)];
  return hi === 0 ? "2:0" : `2:${frac(lo, hi)}`;
};
/**
 * 합 s, 곱 m인 두 수가 유리수인가((x-y)²=s²-4m이 제곱수). 차시 전체에서 «같은 두 수»를 피하면 정수인 두 수의
 * 묶음(배수 · 부호를 지운 것)은 몇십 개뿐이다. 답이 합과 곱만으로 정해지는 유형은 무리수인 두 수를 써서, 차의
 * 제곱근이 필요한 유형에 정수인 두 수를 남긴다(HC10104 검토 뒤).
 */
export const rationalPair = (s: number, m: number): boolean => {
  const g = s * s - 4 * m;
  return g >= 0 && Number.isInteger(Math.sqrt(g));
};
/** 합 s, 곱 m인 두 수의 열쇠 */
export const pairOf = (s: number, m: number): string => pair(s * s, s * s - 4 * m);
/**
 * 세 실수의 열쇠. s=a+b+c, e=ab+bc+ca, p=abc(정수). 세 수를 같은 배로 늘이거나 모두 부호를 바꾸거나 순서를
 * 바꾸면 같은 열쇠가 된다. 곱을 모르는 문항(합과 곱의 합만 쓰는 문항)은 `tripleFamily`만 쓴다.
 */
export const triple = (s: number, e: number, p: number): string[] => [
  // 세 실수가 있으려면 t³-st²+et-p의 판별식이 0 이상이어야 한다(조건을 고를 때만 쓴다).
  ...(18 * s * e * p - 4 * s ** 3 * p + s * s * e * e - 4 * e ** 3 - 27 * p * p < 0
    ? [`!3:실수 아님(${s},${e},${p})`]
    : []),
  tripleFamily(s, e),
  s !== 0
    ? `3:${frac(e, s * s)},${frac(p, s ** 3)}`
    : e !== 0
      ? `3:0,${Math.sign(e)},${frac(p * p, Math.abs(e) ** 3)}`
      : `3:0,0,${Math.sign(p)}`,
];
/** 합과 곱의 합만 정해진 세 수의 묶음의 열쇠. 합이 0이면 곱의 합의 제곱 인수를 걷어 낸다(유리수배만 같다고 본다). */
export const tripleFamily = (s: number, e: number): string =>
  s * s < 3 * e
    ? `!3f:실수 아님(${s},${e})`
    : s !== 0
      ? `3f:${frac(e, s * s)}`
      : `3f:0,${Math.sign(e)}${squareFreePart(e)}`;
/**
 * 차만 쓰는 세 수(모든 수에 같은 수를 더해도 같은 문항)의 열쇠. 작은 것부터 늘어놓은 세 수의 이웃한 차 p, q.
 * 배수와 거꾸로 늘어놓은 것(부호를 모두 바꿈)을 지운다.
 */
export const gaps = (p: number, q: number): string => {
  const g = gcd(Math.abs(p), Math.abs(q)) || 1;
  const [u, v] = [Math.abs(p) / g, Math.abs(q) / g];
  return `g:${Math.min(u, v)},${Math.max(u, v)}`;
};
