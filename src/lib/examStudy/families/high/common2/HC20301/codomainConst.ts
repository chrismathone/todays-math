/**
 * 응용 · 단답형 — X에서 Y로의 함수 f(x)=g(x)+a가 되게 하는 모든 정수 a의 합.
 * 결정적인 판단: X의 원소마다 g(x)+a가 Y의 «원소»여야 하므로 a는 원소마다 «Y의 원소 − g(x)» 가운데 하나이고,
 * 모든 원소의 조건을 함께 만족해야 한다. 묶음 «공역 안»에 더하는 판단: Y를 최솟값과 최댓값 사이의 구간으로 보면
 * (빼면) 사이의 a가 모두 들어와 합이 달라진다.
 */
import { n, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  absText,
  distinct,
  gcd,
  lineShape,
  listText,
  polyText,
  readList,
  steady,
  sumText,
  valueAt,
} from "./kit";

const FUNC = "m2-04-01-c2";
const VALUE = "m2-04-01-c3";

const SETS = [
  [-1, 0, 1],
  [0, 1, 2],
  [-1, 0, 2],
  [-2, 0, 1],
  [-1, 1, 2],
  [0, 1, 3],
  [-2, -1, 1],
  [-2, -1, 0],
  [-2, 0, 2],
  [-1, 0, 3],
  [1, 2, 3],
  [-3, -1, 0],
  [-2, 1, 2],
  [0, 2, 3],
  [-3, 0, 1],
];
/** g 의 식들: x²+bx · −x²+bx · |x−p| (상수항은 a 가 맡는다) */
const G = [
  ...span(-3, 3).map((b) => polyText([1, b, 0])),
  ...span(-3, 3).map((b) => polyText([-1, b, 0])),
  ...span(-2, 2).map((p) => absText(1, p, 0)),
  ...span(-2, 2).map((p) => absText(2, p, 0)),
  ...span(-2, 2).map((b) => polyText([2, b, 0])),
  ...span(-2, 2).map((b) => polyText([-2, b, 0])),
  ...span(-2, 2).map((p) => absText(-1, p, 0)),
];
/** X, g, a 의 두 값(서로 2 이상 떨어짐) */
type A = [xs: number[], g: string, a1: number, a2: number];
const fText = (g: string) => `${g}+a`;
/** Y 의 원소 */
const yOf = (xs: readonly number[], g: string, as: readonly number[]) =>
  distinct(as.flatMap((a) => xs.map((x) => valueAt(g, x) + a)));
/** 칸에서 a 의 값들을 다시 구한다(교집합). */
function allowed(xs: readonly number[], ys: readonly number[], g: string) {
  const sets = xs.map((x) => ys.map((y) => y - valueAt(g, x)));
  return sets[0]
    .filter((a) => sets.every((s) => s.includes(a)))
    .sort((p, q) => p - q);
}
/** Y 를 구간으로 본 a 의 값들 */
function between(xs: readonly number[], ys: readonly number[], g: string) {
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  const vs = xs.map((x) => valueAt(g, x));
  return span(lo - Math.min(...vs), hi - Math.max(...vs));
}
/** 함숫값이 가장 큰 원소와 가장 작은 원소 */
function ends(xs: readonly number[], g: string) {
  const vs = xs.map((x) => valueAt(g, x));
  return xs.filter((x) =>
    [Math.max(...vs), Math.min(...vs)].includes(valueAt(g, x)),
  );
}
/** |x−p| 꼴에서 p의 양쪽에 X의 원소가 있는가(절댓값 안의 부호가 정의역에서 바뀜) */
function turns(xs: readonly number[], g: string) {
  const m = /\|x(?:([+-])(\d+))?\|/.exec(g);
  if (!m) throw Error(`절댓값 식을 읽지 못했다: ${g}`);
  const p = m[1] ? (m[1] === "-" ? +m[2] : -m[2]) : 0;
  return xs.some((x) => x < p) && xs.some((x) => x > p);
}
/**
 * 같은 문항의 열쇠: a가 g의 평행이동을 맡으므로 g의 함숫값 모음과 Y를 따로 옮기고, 함께 부호를 바꾸거나 배수로 맞춘다.
 */
function constKey(gs: readonly number[], ys: readonly number[]) {
  const form = (us: readonly number[], vs: readonly number[]) => {
    const a = [...us].map((u) => u - Math.min(...us)).sort((p, q) => p - q);
    const b = [...vs].map((v) => v - Math.min(...vs)).sort((p, q) => p - q);
    const g = [...a, ...b].reduce(gcd, 0) || 1;
    return `${a.map((v) => v / g)}|${b.map((v) => v / g)}`;
  };
  const up = form(gs, ys);
  const down = form(
    gs.map((v) => -v),
    ys.map((v) => -v),
  );
  return up < down ? up : down;
}
const sumOf = (vs: readonly number[]) => vs.reduce((s, v) => s + v, 0);
const solveSlots = ([xsText, ysText, ft]: readonly string[]) => {
  const g = String(ft).replace(/\+a$/, "");
  const as = allowed(readList(xsText), readList(ysText), g);
  if (!as.length) throw Error("a 가 없다");
  return `${as.reduce((s, a) => s + a, 0)}`;
};

export const codomainConst = spec<A>({
  key: "constant-for-function-into-codomain",
  format: "단답형",
  difficulty: "응용",
  title: "X에서 Y로의 함수가 되게 하는 상수",
  ability: "reasoning",
  plan: "X의 원소마다 g(x)+a가 Y의 원소가 되는 a를 모두 구하고, 모든 원소에서 함께 되는 a만 남긴다.",
  why: "a는 원소마다 Y의 원소에서 g(x)를 뺀 값 가운데 하나여야 하고, 한 원소의 조건만 맞아서는 함수가 되지 않는다.",
  concepts: [1, 2],
  pre: [FUNC, VALUE],
  bundle: "공역 안",
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 $f(x)=@$가 $X$에서 $Y$로의 함수가 되도록 하는 모든 상수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "X는 원소 셋인 집합 일곱 가지, g는 x²+bx · −x²+bx(b는 −3~3) · |x−p| · 2|x−p|(p는 −2~2), a의 두 값은 −4~4 에서 2 이상 떨어짐",
    when: "Y는 두 a에서의 함숫값을 모은 것이고 원소는 여섯 이하. 함수가 되는 a는 그 둘뿐이다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "g가 이차식 / 절댓값이 든 식",
    load: "Y의 원소는 여섯 이하, 절댓값 12 이하",
    each: () =>
      spread(
        grid(SETS, G, span(-5, 5), span(-5, 5)).filter(
          ([, , a1, a2]) => a2 - a1 >= 2,
        ),
        "h2-0301-codomain-const",
      ) as A[],
    test: (xs, g, a1, a2) => {
      const ys = yOf(xs, g, [a1, a2]);
      const as = allowed(xs, ys, g);
      return (
        (ys.length > 6 && "Y가 큼") ||
        (ys.some((y) => Math.abs(y) > 12) && "Y의 수가 큼") ||
        (as.join() !== `${a1},${a2}` && "다른 a도 됨") ||
        (!(a1 + a2) && "답이 0") ||
        // 답의 수가 발문에 그대로 보이면 고르지 않는다(공용 `echoes`와 같은 규칙).
        (echoes(`$${a1 + a2}$`, `${listText(xs)} ${listText(ys)} ${g}`) &&
          "답이 발문에 보임") ||
        (between(xs, ys, g).join() === as.join() && "구간으로 보아도 같음") ||
        // 함숫값이 가장 큰 원소와 가장 작은 원소만, 또는 정의역의 양 끝만 보아도 같은 합이 나오면 «모든 원소»의 판단이
        // 답에 드러나지 않는다(떨어지는 a가 0이어도 합은 그대로이므로 합으로 견준다 — 재검토 4 · 5).
        (sumOf(allowed(ends(xs, g), ys, g)) === a1 + a2 &&
          "함숫값이 가장 큰 · 작은 원소만 보아도 같은 합") ||
        (sumOf(allowed([Math.min(...xs), Math.max(...xs)], ys, g)) ===
          a1 + a2 &&
          "정의역의 양 끝만 보아도 같은 합") ||
        // 원소를 차례로 보다 앞의 두 원소에서 멈춰도 같은 합이면 마지막 원소가 떨어뜨리는 a가 없다(셋째 검토 6 — 86).
        (sumOf(allowed([...xs].sort((p, q) => p - q).slice(0, 2), ys, g)) ===
          a1 + a2 &&
          "앞의 두 원소만 보아도 같은 합") ||
        (g.includes("|") &&
          !turns(xs, g) &&
          "절댓값 안의 부호가 정의역에서 안 바뀜") ||
        (steady([listText(xs), listText(ys), fText(g)], solveSlots) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (xs, g, a1, a2) => `${xs}|${g}|${a1}|${a2}`,
    // 둘째 열쇠: 식과 정의역을 함께 옮기거나 뒤집어 g의 함숫값 모음이 같아지면 Y의 수만 조금 달라도 같은 문항으로 본다
    // (재검토 11 — 75 · 83 · 77, 76 · 78).
    same: (xs, g, a1, a2) => {
      const gs = xs.map((x) => valueAt(g, x)).sort((p, q) => p - q);
      return [
        `h2f1:const:${constKey(gs, yOf(xs, g, [a1, a2]))}`,
        // 부호를 바꾼 모음도 작은 것부터 다시 늘어놓아 견준다 — −|x−1|과 |x−1|을 같은 정의역에서 묻는 둘(셋째 검토 5 — 81·83).
        `h2f1:const-g:${[lineShape(gs), lineShape(gs.map((v) => -v).sort((p, q) => p - q))].sort()[0]}`,
      ];
    },
    count: 10,
    drop: (xs, g, a1, a2) => {
      const ys = yOf(xs, g, [a1, a2]);
      return `$${between(xs, ys, g).reduce((s, a) => s + a, 0)}$`;
    },
  },
  make(xs, g, a1, a2) {
    const ys = yOf(xs, g, [a1, a2]);
    const as = [a1, a2];
    const rows = xs.map((x) => {
      const v = valueAt(g, x);
      const can = ys.map((y) => y - v);
      return `$x=${x}$이면 $f(${x})=${v ? `${v}+a` : "a"}$가 $Y$의 원소여야 하므로 $a$는 ${can.map((c) => `$${c}$`).join(", ")} 가운데 하나이다.`;
    });
    return {
      branch: g.includes("|") ? "g가 절댓값이 든 식" : "g가 이차식",
      slots: [listText(xs), listText(ys), fText(g)],
      answer: `$${a1 + a2}$`,
      steps: [
        `$X$에서 $Y$로의 함수이려면 $X$의 모든 원소의 함숫값이 $Y$의 원소여야 한다.`,
        ...rows,
        `세 조건을 모두 만족하는 상수 $a$는 $${as.join("$, $")}$이다.`,
        `따라서 모든 상수 $a$의 값의 합은 $${sumText(as)}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 X, Y, f를 읽어 원소마다 a의 후보를 모아 교집합을 구한다.
    return res(n(Number(solveSlots(slots))));
  },
});
