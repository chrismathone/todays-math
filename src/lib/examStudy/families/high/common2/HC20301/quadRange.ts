/**
 * 응용 · 단답형 (통합 — HC10212) — 닫힌 구간에서 정의된 이차함수의 치역 {y | m ≤ y ≤ M} 에서 m+M.
 * 결정적인 판단: 꼭짓점의 x좌표(축)가 구간 안이면 꼭짓점의 y좌표가 치역의 한 끝이고, 밖이면 두 끝점의 함숫값이
 * 치역의 양 끝이다. 묶음 «치역»에 더하는 판단이 이 «축의 자리»이다 — 빼면(다른 경우로 풀면) 답이 달라진다.
 */
import { eq, n, res } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { polyText, steady, wrap } from "./kit";

const QMAX = "m3-04-03-c3";
const RANGE = "h1-02-12-c1";
const AXIS = "h1-02-12-c2";

/** 최고차항 s(±1), 축 h, 꼭짓점의 y좌표 k, 구간 [a, b] */
type A = [s: number, h: number, k: number, a: number, b: number];
const at = (s: number, h: number, k: number, x: number) => s * (x - h) ** 2 + k;
const where = (h: number, a: number, b: number) =>
  h > a && h < b ? 0 : h <= a ? -1 : 1;
function ends(
  s: number,
  h: number,
  k: number,
  a: number,
  b: number,
  inside: boolean,
) {
  const vs = [at(s, h, k, a), at(s, h, k, b), ...(inside ? [k] : [])];
  return [Math.min(...vs), Math.max(...vs)];
}
function readDomain(text: string): [number, number] {
  const m = /^(-?\d+)\\le\s*x\s*\\le\s*(-?\d+)$/.exec(text.trim());
  if (!m) throw Error(`정의역을 읽지 못했다: ${text}`);
  return [Number(m[1]), Number(m[2])];
}
/** ±x²+px+q 를 읽는다. */
function readQuad(text: string): [number, number, number] {
  const m = /^(-?)x\^2(?:([+-]\d*)x)?([+-]\d+)?$/.exec(text.trim());
  if (!m) throw Error(`이차식을 읽지 못했다: ${text}`);
  const s = m[1] ? -1 : 1;
  const p =
    m[2] === undefined
      ? 0
      : m[2] === "+"
        ? 1
        : m[2] === "-"
          ? -1
          : Number(m[2]);
  return [s, p, Number(m[3] ?? 0)];
}
const solveSlots = ([d, f]: readonly string[]) => {
  const [a, b] = readDomain(d);
  const [s, p, q] = readQuad(f);
  if (!(a < b)) throw Error("구간이 빈다");
  const val = (x: number) => s * x * x + p * x + q;
  // 축 −p/(2s) 가 구간 안이면 그 값도 견준다.
  const h = -p / (2 * s);
  const vs = [val(a), val(b), ...(h > a && h < b ? [val(h)] : [])];
  return `${Math.min(...vs) + Math.max(...vs)}`;
};

export const quadRange = spec<A>({
  key: "quadratic-range-on-closed-interval",
  format: "단답형",
  difficulty: "응용",
  title: "닫힌 구간에서 정의된 이차함수의 치역",
  ability: "reasoning",
  plan: "식을 완전제곱식으로 고쳐 축을 찾고, 축이 정의역 안인지에 따라 꼭짓점과 끝점의 함숫값을 견준다.",
  why: "축이 정의역 안이면 꼭짓점의 y좌표가 치역의 한 끝이고, 밖이면 끝점의 함숫값만으로 치역이 정해진다.",
  concepts: [2, 3],
  pre: [QMAX, RANGE, AXIS],
  bundle: "치역",
  prompt:
    "정의역이 $\\{x\\mid @\\}$인 함수 $f(x)=@$의 치역이 $\\{y\\mid m\\le y\\le M\\}$일 때, $m+M$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "최고차항의 계수 ±1, 축 −2~2, 꼭짓점의 y좌표 −5~5, 구간의 끝은 −4~4 에서 2~4 떨어짐",
    when: "축이 구간의 끝과 겹치지 않는다. 답이 0 이 아니고, 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "축이 정의역 안 / 정의역 왼쪽 밖 / 정의역 오른쪽 밖",
    load: "함숫값의 절댓값 30 이하",
    each: () =>
      spread(
        grid(
          [1, -1],
          span(-2, 2),
          span(-5, 5),
          span(-4, 4),
          span(-4, 4),
        ).filter(([, , , a, b]) => b - a >= 2 && b - a <= 4),
        "h2-0301-quad-range",
      ) as A[],
    test: (s, h, k, a, b) => {
      const [m, M] = ends(s, h, k, a, b, where(h, a, b) === 0);
      return (
        ((h === a || h === b) && "축이 끝점") ||
        ([m, M].some((v) => Math.abs(v) > 30) && "함숫값이 큼") ||
        (!(m + M) && "답이 0") ||
        (!k && h === 0 && "꼭짓점이 원점") ||
        (steady(
          [`${a}\\le x\\le ${b}`, polyText([s, -2 * s * h, s * h * h + k])],
          solveSlots,
        ) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (s, h, k, a, b) => `${s}|${h}|${k}|${a}|${b}`,
    count: 10,
    // 축의 자리를 반대로 본 풀이: 안이면 끝점만, 밖이면 꼭짓점까지 넣는다.
    drop: (s, h, k, a, b) => {
      const [m, M] = ends(s, h, k, a, b, where(h, a, b) !== 0);
      return `$${m + M}$`;
    },
  },
  make(s, h, k, a, b) {
    const w = where(h, a, b);
    const f = polyText([s, -2 * s * h, s * h * h + k]);
    const [fa, fb] = [at(s, h, k, a), at(s, h, k, b)];
    const [m, M] = ends(s, h, k, a, b, w === 0);
    const sq = `${s < 0 ? "-" : ""}${h ? `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^2` : "x^2"}${k ? (k > 0 ? `+${k}` : k) : ""}`;
    const side =
      w === 0 ? "안에 있다" : w < 0 ? "왼쪽 밖에 있다" : "오른쪽 밖에 있다";
    return {
      branch:
        w === 0
          ? "축이 정의역 안"
          : w < 0
            ? "축이 정의역 왼쪽 밖"
            : "축이 정의역 오른쪽 밖",
      slots: [`${a}\\le x\\le ${b}`, f],
      answer: `$${m + M}$`,
      steps: [
        `$f(x)=${sq}$이므로 그래프의 축은 직선 $x=${h}$이고 꼭짓점의 $y$좌표는 $${k}$이다.`,
        `축 $x=${h}$는 정의역 $${a}\\le x\\le ${b}$의 ${side}.`,
        `끝점의 함숫값은 $f(${a})=${fa}$, $f(${b})=${fb}$이다.`,
        w === 0
          ? `축이 정의역 안에 있으므로 꼭짓점의 $y$좌표 $${k}$와 끝점의 함숫값을 견주면 $m=${m}$, $M=${M}$이다.`
          : `축이 정의역 밖에 있으므로 정의역에서 $f(x)$는 ${w < 0 === s > 0 ? "증가" : "감소"}하고 $m=${m}$, $M=${M}$이다.`,
        `따라서 $m+M=${wrap(m)}+${wrap(M)}=${m + M}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 구간과 식을 읽어 끝점의 함숫값과(축이 구간 안이면) 꼭짓점의 값을 견준다.
    const [a, b] = readDomain(slots[0]);
    const [s, p, q] = readQuad(slots[1]);
    const val = (x: number) => s * x * x + p * x + q;
    return res(n(Number(solveSlots(slots))), [
      eq(`f(${a})`, n(val(a))),
      eq(`f(${b})`, n(val(b))),
    ]);
  },
});
