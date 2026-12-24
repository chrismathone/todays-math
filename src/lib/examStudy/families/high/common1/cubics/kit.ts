/**
 * 삼차방정식과 사차방정식(HC10214, HC10215), 허근의 성질(HC10218) 저작 파일이 함께 쓰는 표기 도구.
 * 검산은 `check.ts`에 따로 두고 이 파일을 가져오지 않는다.
 *
 * 세 근의 합과 곱을 계수로 바로 읽는 관계(HC10217, 정밀검토)는 쓰지 않는다. 근은 인수분해로 구한다.
 */
import { P, sgn, wrap } from "../../mp";
import type { Wrong } from "../../spec";
import { formula, bothText, ratio } from "../equations/kit";

/** 실수 계수 방정식의 한 허근 자리: 허수부분의 부호만 바꾼 수는 다른 근이라 답이 그대로다. */
export const conjIdle = (...slots: number[]) => ({
  slots,
  why: "계수가 실수이므로 한 허근의 허수부분의 부호만 바꾼 수는 다른 한 근이고, 같은 방정식을 나타낸다.",
});

/** 앞 차시와 중학교에서 배운 개념의 번호 */
export const PRE = {
  cubeFormula: "h1-01-11-c2",
  cubeOfSum: "h1-01-11-c3",
  synthetic: "h1-01-06-c1",
  factorTheorem: "h1-01-10-c2",
  factorByTheorem: "h1-01-13-c1",
  oneLetter: "h1-01-13-c2",
  symmetricQuartic: "h1-01-13-c4",
  commonPart: "h1-01-12-c1",
  squareDiff: "h1-01-12-c2",
  fourFactors: "h1-01-12-c3",
  evenQuartic: "h1-01-12-c4",
  identity: "h1-01-07-c1",
  substitute: "h1-01-07-c2",
  divisionIdentity: "h1-01-08-c1",
  remainder: "h1-01-10-c1",
  complexEqual: "h1-02-01-c1",
  complexMultiply: "h1-02-02-c3",
  complexDivide: "h1-02-02-c1",
  conj: "h1-02-03-c2",
  conjPair: "h1-02-03-c4",
  conjRule: "h1-02-03-c1",
  iPower: "h1-02-04-c2",
  iCycle: "h1-02-04-c1",
  formula: "h1-02-06-c1",
  realImag: "h1-02-06-c2",
  disc: "h1-02-08-c1",
  discSign: "h1-02-08-c2",
  vieta: "h1-02-09-c1",
  vietaValue: "h1-02-09-c2",
  fromRoots: "h1-02-10-c1",
  pairRoot: "h1-02-10-c3",
  minMax: "h1-02-12-c1",
  factor: "m3-03-01-c5",
  zeroProduct: "m3-03-01-c4",
  divisor: "m1-01-02-c5",
  volume: "m1-07-04-c2",
  surface: "m1-07-04-c3",
  consecutive: "m1-03-08-c3",
  pythagoras: "m2-08-01-c1",
  cubicByTheorem: "h1-02-14-c1",
  cubicByFormula: "h1-02-14-c2",
  cubicCoefficient: "h1-02-14-c3",
  cubicKinds: "h1-02-14-c4",
} as const;

/** 양의 정수의 제곱근. 제곱수이면 정수로 쓴다. */
export function sqrtT(v: number): string {
  const s = Math.round(Math.sqrt(v));
  if (s * s === v) return `${s}`;
  for (let k = Math.floor(Math.sqrt(v)); k > 1; k--)
    if (v % (k * k) === 0) return `${k}\\sqrt{${v / (k * k)}}`;
  return `\\sqrt{${v}}`;
}
/** 복소수 m+ni 의 글 */
export function cT(m: number, n: number): string {
  const im = `${Math.abs(n) === 1 ? "" : Math.abs(n)}i`;
  if (!n) return `${m}`;
  if (!m) return `${n < 0 ? "-" : ""}${im}`;
  return `${m}${n < 0 ? "-" : "+"}${im}`;
}

export const poly = (cs: readonly number[], letter = "x") =>
  P.coef(cs, letter).tex;
/** 높은 차수부터의 계수의 곱 */
export function mulc(a: readonly number[], b: readonly number[]): number[] {
  const out = Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((u, i) => b.forEach((v, j) => (out[i + j] += u * v)));
  return out;
}
/** 근이 rs인 최고차항의 계수가 1인 식의 계수 */
export const fromRoots = (rs: readonly number[]) =>
  rs.reduce<number[]>((f, r) => mulc(f, [1, -r]), [1]);
export const valueAt = (cs: readonly number[], v: number) =>
  cs.reduce((s, c) => s * v + c, 0);
/** 조립제법으로 x-r로 나눈 몫. 나머지가 0이 아니면 던진다. */
export function deflate(cs: readonly number[], r: number): number[] {
  const out: number[] = [];
  let carry = 0;
  for (const c of cs) {
    carry = carry * r + c;
    out.push(carry);
  }
  if (out.pop() !== 0) throw Error(`${r}은 근이 아닙니다.`);
  return out;
}
/** `(x-1)`, `x`, 같은 근은 제곱으로 */
export const lin = (r: number, letter = "x") =>
  r === 0 ? letter : `(${letter}${sgn(-r)})`;
/** 여러 일차식의 곱. 같은 근은 거듭제곱으로 묶고 `x`는 맨 앞에 쓴다. */
export function linear(rs: readonly number[], letter = "x"): string {
  const seen = [...new Set(rs)].sort(
    (a, b) => Number(b === 0) - Number(a === 0),
  );
  return seen
    .map((r) => {
      const k = rs.filter((s) => s === r).length;
      return `${lin(r, letter)}${k > 1 ? `^${k}` : ""}`;
    })
    .join("");
}
/** 이차 이상의 인수를 괄호로 묶은 꼴 */
export const par = (cs: readonly number[], letter = "x") =>
  `(${poly(cs, letter)})`;

/**
 * 다항식에 v를 넣은 값. `P(2)=8-8-18+18=0`처럼 항마다의 값을 이어 쓴다.
 * 항이 하나뿐이거나 넣은 값이 0이면 값만 쓴다.
 */
export function evalT(cs: readonly number[], v: number, name = "P"): string {
  const terms = cs
    .map((c, i) => c * v ** (cs.length - 1 - i))
    .filter((t) => t !== 0);
  const value = valueAt(cs, v);
  const body = terms.map((t, i) => (i ? sgn(t) : `${t}`)).join("");
  return terms.length > 1
    ? `${name}(${v})=${body}=${value}`
    : `${name}(${v})=${value}`;
}

/** 판별식의 계산. `D=(-2)^2-4\times 5=-16`의 `=` 뒤. 이차항의 계수 a가 1이 아니면 곱을 쓴다. */
export function discT(a: number, b: number, c: number): string {
  const D = b * b - 4 * a * c;
  const ac = a === 1 ? wrap(c) : `${a}\\times ${wrap(c)}`;
  return b === 0 ? `-4\\times ${ac}=${D}` : `${wrap(b)}^2-4\\times ${ac}=${D}`;
}
/** 계수와 문자의 항. `tm(1,"a")`는 `+a`, `tm(-3,"a")`는 `-3a`, 맨 앞이면 `+`를 쓰지 않는다. */
export function tm(c: number, s: string, first = false): string {
  if (c === 0) return "";
  const body = Math.abs(c) === 1 ? s : `${Math.abs(c)}${s}`;
  return c < 0 ? `-${body}` : first ? body : `+${body}`;
}
/** 분수를 수식 안의 글로 */
export const fx = (v: number) => String(fracText(v)).replaceAll("$", "");

/** 이차식 ax²+bx+c의 근을 지면에 쓰는 꼴과 근의 종류 */
export type QuadRoots = {
  kind: "real" | "double" | "imaginary";
  rational: boolean;
  /** `x=1 또는 x=3`, `x=-1\pm 2i`처럼 이어 쓰는 말 */
  text: string;
  /** 근 하나하나 */
  list: string[];
  /** 판별식의 값 */
  D: number;
};
export function quadRoots(a: number, b: number, c: number): QuadRoots {
  const D = b * b - 4 * a * c;
  const s = Math.round(Math.sqrt(Math.abs(D)));
  if (D >= 0 && s * s === D) {
    const roots = [...new Set([(-b - s) / (2 * a), (-b + s) / (2 * a)])]
      .sort((p, q) => p - q)
      .map((r) => {
        const [n, d] = toFrac(r, 2 * a);
        return ratio(n, d);
      });
    return {
      kind: D ? "real" : "double",
      rational: true,
      text: roots.map((r) => `$x=${r}$`).join(" 또는 "),
      list: roots,
      D,
    };
  }
  const sign = a > 0 ? 1 : -1;
  const r = formula(a * sign, b * sign, c * sign);
  const both = bothText(r);
  const one = (side: 1 | -1) => {
    const t = bothText(r).replace("\\pm ", side > 0 ? "+" : "-");
    return t.replace(/^-?0[+-]/, (m) => (m.endsWith("-") ? "-" : "")).replace(
      /^\+/,
      "",
    );
  };
  return {
    kind: D > 0 ? "real" : "imaginary",
    rational: false,
    text: `$x=${both}$`,
    list: [one(1), one(-1)],
    D,
  };
}
/** 분모를 d로 하는 분수의 분자와 분모 */
const toFrac = (v: number, d: number): [number, number] => [
  Math.round(v * Math.abs(d)),
  Math.abs(d),
];

/**
 * 실제 잘못된 풀이에서 나오는 수 넷을 고른다. 정답이 place번째(0부터)에 놓이도록 정답보다 작은 수를
 * place개 쓴다. 보기는 작은 수부터 놓이므로 정답 번호를 저작이 정한다. 모자라면 던진다.
 */
export function placed(
  v: number,
  list: readonly (readonly [number, string])[],
  place: number,
): Wrong[] {
  const once = list.filter(
    ([w], i) =>
      w !== v &&
      Number.isFinite(w) &&
      list.findIndex(([u]) => u === w) === i,
  );
  const small = once.filter(([w]) => w < v);
  const large = once.filter(([w]) => w > v);
  const can = [0, 1, 2, 3, 4].filter(
    (k) => small.length >= k && large.length >= 4 - k,
  );
  if (!can.length)
    throw Error(
      `정답 ${v}의 오답이 모자랍니다. ${once.map(([w]) => w).join()}`,
    );
  // 바라는 자리에 둘 수 없으면 가장 가까운 자리에 둔다. 유형 안의 자리가 고른지는 시험이 본다.
  if (!can.includes(place))
    place = can.reduce((a, b) =>
      Math.abs(b - place) < Math.abs(a - place) ? b : a,
    );
  return [
    ...small.slice(small.length - place),
    ...large.slice(0, 4 - place),
  ].map(([w, why]) => [fracText(w), why] as Wrong);
}
/**
 * placed 와 같되, 오류의 결과가 정답과 같거나 바라는 자리에 둘 수 없으면 생성을 멈춘다.
 * 설명한 잘못대로 풀어도 정답이 나오면 그것은 오답이 아니기 때문이다.
 */
export function strictPlaced(
  v: number,
  list: readonly (readonly [number, string])[],
  place: number,
): Wrong[] {
  for (const [w, why] of list)
    if (w === v) throw Error(`오류의 결과가 정답과 같습니다: ${why}`);
  const once = list.filter(([w], i) => Number.isFinite(w) && list.findIndex(([u]) => u === w) === i);
  const small = once.filter(([w]) => w < v).length;
  const large = once.filter(([w]) => w > v).length;
  if (small < place || large < 4 - place) throw Error(`정답을 ${place + 1}번 자리에 둘 수 없습니다.`);
  return placed(v, list, place);
}
/** 정수가 아닌 오답은 분수로 쓴다. */
export function fracText(v: number): string | number {
  if (Number.isInteger(v)) return v;
  for (let d = 2; d <= 60; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9) return `$${ratio(n, d)}$`;
  }
  throw Error(`분수로 쓸 수 없는 수 ${v}`);
}
/** 분수로 쓴 정답 */
export const fracAnswer = (v: number) => {
  const t = fracText(v);
  return typeof t === "number" ? `$${t}$` : t;
};

export const add = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
/** `2-3+4=3`. 음수를 더할 때 괄호를 쓰지 않고 뺄셈으로 쓴다. */
export const sumT = (list: readonly number[]) => {
  const s = add(list);
  const text = list.map((v, i) => (i ? sgn(v) : `${v}`)).join("");
  return list.length > 1 ? `${text}=${s}` : `${s}`;
};
/** `2\times (-3)=-6` */
export const prodT = (list: readonly number[]) => {
  const s = list.reduce((a, b) => a * b, 1);
  const text = list.map((v, i) => (i ? wrap(v) : `${v}`)).join("\\times ");
  return list.length > 1 ? `${text}=${s}` : `${s}`;
};
/** `$x=1$ 또는 $x=2$`, 근의 글을 그대로 잇는다. */
export const orList = (list: readonly (string | number)[], letter = "x") =>
  list.map((r) => `$${letter}=${r}$`).join(" 또는 ");
/** 앞에 부호를 붙여 이어 쓰는 수 */
export { sgn, wrap };
