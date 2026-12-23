/** 판별식, 근과 계수의 관계, 이차방정식의 식 구하기(HC10208~HC10210) 저작 파일의 표기 도구. 검산은 `check.ts`에 따로 둔다. */
import { P, sgn, wrap } from "../../mp";
import { chain, ratio } from "../equations/kit";

/** 앞 차시와 중학교에서 배운 개념의 번호 */
export const PRE = {
  identity: "h1-01-07-c1",
  cube: "h1-01-04-c2",
  symmetric: "h1-01-04-c1",
  integerFactor: "h1-01-13-c5",
  equal: "h1-02-01-c1",
  parts: "h1-02-01-c3",
  divide: "h1-02-02-c1",
  multiply: "h1-02-02-c3",
  conj: "h1-02-03-c1",
  pair: "h1-02-03-c4",
  negative: "h1-02-05-c2",
  negativeProduct: "h1-02-05-c1",
  formula: "h1-02-06-c1",
  kinds: "h1-02-06-c2",
  byRoot: "h1-02-06-c3",
  disc: "h1-02-08-c1",
  discParameter: "h1-02-08-c3",
  sumProduct: "h1-02-09-c1",
  symmetricRoots: "h1-02-09-c2",
  divisor: "m1-01-02-c5",
  squareNumber: "m1-01-02-c7",
  absolute: "m1-02-02-c1",
  linear: "m1-03-06-c5",
  inequality: "m2-02-02-c3",
  naturals: "m2-02-03-c5",
  adding: "m2-03-02-c3",
  triangleSides: "m2-02-06-c3",
  rootOfSquare: "m3-01-01-c10",
  irrational: "m3-01-02-c2",
  rationalize: "m3-02-01-c8",
  expand: "m3-02-01-c7",
  squareSum: "m3-02-01-c3",
  difference: "m3-02-02-c6",
  perfect: "m3-02-02-c5",
  perfectWhen: "m3-02-02-c8",
  quadratic: "m3-03-01-c1",
  solution: "m3-03-01-c2",
  zero: "m3-03-01-c4",
  factor: "m3-03-01-c5",
  double: "m3-03-01-c6",
  squareRoot: "m3-03-01-c7",
  completing: "m3-03-01-c9",
  fromRoots: "m3-03-02-c3",
  meaning: "m3-03-03-c2",
  area: "m3-03-03-c5",
  least: "m3-04-03-c5",
} as const;

export const tri = (a: number, b: number, c: number, letter = "x") =>
  P.coef([a, b, c], letter).tex;
/** 부호만 남은 계수 자리 */
export const lead = (c: number) => (c === 1 ? "+" : c === -1 ? "-" : sgn(c));
/** 맨 앞에 오는 계수 자리. 1은 빈 글, -1은 부호이다. */
export const head = (c: number) => (c === 1 ? "" : c === -1 ? "-" : `${c}`);
export const inAlpha = (text: string) => text.replace(/x/g, "\\alpha");
export const inBeta = (text: string) => text.replace(/x/g, "\\beta");
export const disc = (a: number, b: number, c: number) => b * b - 4 * a * c;
/** `D=(-6)^2-4\times 1\times 9=0` */
export const discText = (a: number, b: number, c: number, name = "D") =>
  chain(
    name,
    `${wrap(b)}^2-4\\times ${wrap(a)}\\times ${wrap(c)}`,
    `${disc(a, b, c)}`,
  );
export const QUARTER = "\\dfrac{D}{4}";
export const KINDS = ["서로 다른 두 허근", "중근", "서로 다른 두 실근"];
/** 판별식의 값의 부호로 정한 근의 종류 */
export const kindText = (d: number) => KINDS[Math.sign(d) + 1];
export const signText = (d: number) =>
  d > 0 ? "양수" : d < 0 ? "음수" : "$0$";
export const add = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
/** `2+(-3)+4` */
export const sumText = (list: readonly number[]) =>
  list.map((v, i) => (i ? wrap(v) : `${v}`)).join("+");
/** `$x=2$ 또는 $x=-1$`을 이을 때의 마지막 말. 하나뿐이면 그대로 쓴다. */
export const orText = (letter: string, list: readonly (number | string)[]) =>
  list.map((v) => `$${letter}=${v}$`).join(" 또는 ");
/** 약분한 유리수 */
export const over = (n: number, d: number) => ratio(n, d);
export const gcd = (a: number, b: number): number =>
  b ? gcd(b, a % b) : Math.abs(a);
/** 합과 곱으로 쓴 이차식 `x^2-Sx+P` */
export const bySP = (S: number, T: number, letter = "x") =>
  tri(1, -S, T, letter);
export const SUM = "\\alpha+\\beta";
export const PROD = "\\alpha\\beta";
/** 이차방정식의 근과 계수의 관계를 쓰는 첫 문장 */
export const vieta = (a: number, b: number, c: number) =>
  `근과 계수의 관계에서 $${SUM}=${over(-b, a)}$, $${PROD}=${over(c, a)}$이다.`;
const inParen = (text: string) => `\\left(${text}\\right)`;
/** 더하거나 곱하는 자리의 수. 음수일 때만 괄호로 묶는다. */
export const paren = (text: string) =>
  text.startsWith("-") ? inParen(text) : text;
/** 거듭제곱의 밑. 음수와 분수를 괄호로 묶는다. */
export const powerBase = (text: string) =>
  /^(?:-|\\dfrac)/.test(text) ? inParen(text) : text;
/** 이차방정식의 판별식을 처음 쓸 때의 말 */
export const nameD = "판별식을 $D$라 하면";
/** 어느 방정식의 판별식인지 식으로 밝히는 말. 일차항의 부호는 판별식의 값에 드러나지 않으므로 식을 그대로 적는다. */
export const discOfText = (f: string) => `$${f}=0$의 ${nameD}`;
