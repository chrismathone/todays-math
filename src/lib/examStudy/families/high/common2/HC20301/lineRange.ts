/**
 * 응용 · 단답형 — 한쪽 끝만 포함한 구간에서 정의된 일차함수의 치역에 속하는 모든 정수의 합.
 * 결정적인 판단: 치역의 양 끝은 정의역의 끝점의 함숫값이고, 기울기의 부호에 따라 «포함하는 끝»이 치역의 아래쪽인지
 * 위쪽인지 바뀐다. 묶음 «치역»에 더하는 판단: 정의역이 구간이어서 함숫값은 끝점 사이의 모든 실수이다 — 빼면(정의역의
 * 정수만 넣으면) 함숫값의 합이 된다.
 */
import { eq, n, res } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { polyText, steady, sumText, wrap } from "./kit";

const FUNC = "m2-04-01-c2";
const LINEAR = "m2-04-01-c4";
const SLOPE = "m2-04-03-c4";

/** 기울기 p, 상수 q, 끝 a<b, 왼쪽 끝을 포함하는가(1) 오른쪽 끝을 포함하는가(0) */
type A = [p: number, q: number, a: number, b: number, left: number];
const domText = (a: number, b: number, left: number) =>
  left ? `${a}\\le x<${b}` : `${a}<x\\le ${b}`;
/** 치역의 정수: 포함하는 끝의 함숫값은 넣고 다른 끝은 뺀다. */
function rangeInts(p: number, q: number, a: number, b: number, left: number) {
  const [fa, fb] = [p * a + q, p * b + q];
  const [lo, hi] = [Math.min(fa, fb), Math.max(fa, fb)];
  const keep = left ? fa : fb;
  return span(lo, hi).filter((y) => (y === lo || y === hi ? y === keep : true));
}
const total = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0);
function readDomain(text: string): [number, number, number] {
  const m = /^(-?\d+)(\\le|<)\s*x\s*(\\le|<)\s*(-?\d+)$/.exec(text.trim());
  if (!m) throw Error(`정의역을 읽지 못했다: ${text}`);
  if ((m[2] === "\\le") === (m[3] === "\\le"))
    throw Error("양 끝을 함께 포함하거나 함께 뺀다");
  return [Number(m[1]), Number(m[4]), m[2] === "\\le" ? 1 : 0];
}
function readLinear(text: string): [number, number] {
  const m = /^(-?\d*)x([+-]\d+)?$/.exec(text.trim());
  if (!m) throw Error(`일차식을 읽지 못했다: ${text}`);
  const p = m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]);
  return [p, Number(m[2] ?? 0)];
}
const solveSlots = ([d, f]: readonly string[]) => {
  const [a, b, left] = readDomain(d);
  const [p, q] = readLinear(f);
  if (!(a < b) || !p) throw Error("정의역이 비거나 상수함수");
  return `${total(rangeInts(p, q, a, b, left))}`;
};

export const lineRange = spec<A>({
  key: "integers-in-linear-range-half-open",
  format: "단답형",
  difficulty: "응용",
  title: "한쪽 끝만 포함한 구간에서 일차함수의 치역에 속하는 정수의 합",
  ability: "reasoning",
  plan: "끝점의 함숫값으로 치역의 양 끝을 구하고, 기울기의 부호로 포함하는 끝을 정한 뒤 그 사이의 정수를 더한다.",
  why: "기울기가 음수이면 정의역의 왼쪽 끝이 치역의 위쪽 끝이 되어 포함하는 끝이 바뀐다.",
  concepts: [2, 3],
  pre: [LINEAR, SLOPE],
  bundle: "치역",
  prompt:
    "정의역이 $\\{x\\mid @\\}$인 함수 $f(x)=@$의 치역에 속하는 모든 정수의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "기울기 ±2 · ±3 · ±4, 상수 −4~4, 정의역의 끝은 −4~4 에서 1~5 떨어짐, 한쪽 끝만 포함",
    when: "답이 0 이 아니고 정의역의 정수만 넣은 합과 다르다. 치역의 두 끝이 0이 아니어서 열린 끝을 넣거나 닫힌 끝을 빼면 답이 바뀐다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "기울기가 양수 / 음수",
    load: "치역의 정수 열 개 이하",
    each: () =>
      spread(
        grid(
          [2, 3, 4, -2, -3, -4],
          span(-4, 4),
          span(-4, 4),
          span(-4, 4),
          [1, 0],
        ).filter(([, , a, b]) => b - a >= 1 && b - a <= 5),
        "h2-0301-line-range",
      ) as A[],
    test: (p, q, a, b, left) => {
      const ys = rangeInts(p, q, a, b, left);
      return (
        (ys.length > 10 && "정수가 많음") ||
        (!total(ys) && "답이 0") ||
        (!(p * a + q) && "치역의 끝이 0") ||
        (!(p * b + q) && "치역의 끝이 0") ||
        (total(ys) === dropOf(p, q, a, b, left) && "정수만 넣어도 같음") ||
        (steady([domText(a, b, left), polyText([p, q])], solveSlots) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (p, q, a, b, left) => `${p}|${q}|${a}|${b}|${left}`,
    // 정의역과 식을 함께 옮기거나 뒤집고 함숫값을 옮기거나 부호를 바꾸면 기울기의 크기와 정의역의 길이만 남는다.
    // 같은 식은 한 문항에만 쓴다(재검토 13 — 94 · 98: 식과 열린 끝의 함숫값이 같았다).
    same: (p, q, a, b) => [
      `h2f1:line:${Math.abs(p)}|${b - a}`,
      `h2f1:line-f:${p}|${q}`,
    ],
    count: 10,
    drop: (p, q, a, b, left) => `$${dropOf(p, q, a, b, left)}$`,
  },
  make(p, q, a, b, left) {
    const [fa, fb] = [p * a + q, p * b + q];
    const ys = rangeInts(p, q, a, b, left);
    const [lo, hi] = [Math.min(fa, fb), Math.max(fa, fb)];
    const f = polyText([p, q]);
    const keep = left ? fa : fb;
    const range = keep === lo ? `${lo}\\le y<${hi}` : `${lo}<y\\le ${hi}`;
    const put = (x: number) =>
      f.replace(/(\d)x/, `$1\\times ${wrap(x)}`).replace(/x/, wrap(x));
    return {
      branch: p > 0 ? "기울기가 양수" : "기울기가 음수",
      slots: [domText(a, b, left), f],
      answer: `$${total(ys)}$`,
      steps: [
        `함수 $y=${f}$의 그래프의 기울기가 ${p > 0 ? "양수이므로 $x$의 값이 커지면 $f(x)$의 값도 커진다" : "음수이므로 $x$의 값이 커지면 $f(x)$의 값은 작아진다"}.`,
        `$f(${a})=${put(a)}=${fa}$, $f(${b})=${put(b)}=${fb}$이다.`,
        `정의역은 $x=${left ? a : b}$를 포함하고 $x=${left ? b : a}$를 포함하지 않으므로 치역은 $\\{y\\mid ${range}\\}$이다.`,
        `이 범위의 정수는 ${ys.map((y) => `$${y}$`).join(", ")}이다.`,
        `따라서 구하는 합은 $${sumText(ys)}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 정의역과 식을 읽어 끝점의 함숫값과 포함하는 끝으로 치역의 정수를 모은다.
    const [a, b] = readDomain(slots[0]);
    const [p, q] = readLinear(slots[1]);
    return res(n(Number(solveSlots(slots))), [
      eq(`f(${a})`, n(p * a + q)),
      eq(`f(${b})`, n(p * b + q)),
    ]);
  },
});

/** 정의역의 정수만 넣어 더한 값(묶음의 «뺀 판단») */
function dropOf(p: number, q: number, a: number, b: number, left: number) {
  return span(a, b)
    .filter((x) => (left ? x !== b : x !== a))
    .reduce((s, x) => s + p * x + q, 0);
}
