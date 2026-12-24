/**
 * 기본 · 단답형 — 유한집합을 정의역으로 하는 이차함수의 치역의 모든 원소의 합.
 * 결정적인 판단: 치역은 함숫값을 모은 집합이어서 같은 함숫값은 한 번만 든다(축에 대칭인 두 원소).
 */
import { eq, n, res } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  distinct,
  listText,
  polyText,
  readList,
  sumText,
  tableKey,
  valueAt,
} from "./kit";

const FUNC = "m2-04-01-c2";
const VALUE = "m2-04-01-c3";

/** x²의 계수 a, 축 h, 상수 c(f(x)=a(x−h)²+c 를 펼친 식), 정의역의 원소 */
type A = [a: number, h: number, c: number, xs: readonly number[]];
const coefs = (a: number, h: number, c: number) => [
  a,
  -2 * a * h,
  a * h * h + c,
];
const valuesOf = (a: number, h: number, c: number, xs: readonly number[]) =>
  xs.map((x) => a * (x - h) ** 2 + c);

export const rangeSum = spec<A>({
  key: "range-sum-on-finite-domain",
  format: "단답형",
  difficulty: "기본",
  title: "유한집합을 정의역으로 하는 함수의 치역의 원소의 합",
  ability: "understanding",
  plan: "정의역의 원소마다 함숫값을 구해 모으고, 같은 값은 한 번만 넣어 치역을 쓴 뒤 더한다.",
  why: "함숫값이 같은 두 원소가 있으면 치역에는 그 값이 한 번만 들어간다.",
  concepts: [2, 3],
  pre: [FUNC, VALUE],
  bundle: "치역",
  prompt:
    "정의역이 $X=\\{@\\}$인 함수 $f(x)=@$의 치역의 모든 원소의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "f(x)=a(x−h)²+c 를 펼친 식에서 a는 ±1 · ±2, 축 h는 −2~2, c는 −6~6, 정의역은 −3~3 에서 네 원소",
    when: "함숫값의 절댓값이 30 이하. 합이 0 이 아니다. 모든 문항에 0이 아닌 같은 함숫값이 있고(축에 대칭인 두 원소), 같은 값을 두 번 더한 합은 정답과 다르다.",
    branch: "같은 값의 쌍 하나 / 둘",
    load: "함숫값의 절댓값 30 이하",
    each: () =>
      spread(
        grid([1, -1, 2, -2], span(-2, 2), span(-6, 6), [
          [-3, -1, 0, 2],
          [-2, -1, 1, 2],
          [-2, 0, 1, 3],
          [-3, -1, 1, 2],
          [-1, 0, 2, 3],
          [-2, -1, 0, 3],
          [-3, 0, 1, 2],
          [-1, 0, 1, 3],
          [-3, -2, 0, 1],
          [-3, -1, 1, 3],
        ]),
        "h2-0301-range-sum",
      ) as A[],
    test: (a, h, c, xs) => {
      const vs = valuesOf(a, h, c, xs);
      const range = distinct(vs);
      const twice = range.filter((v) => vs.filter((w) => w === v).length > 1);
      return (
        (vs.some((v) => Math.abs(v) > 30) && "함숫값이 큼") ||
        (!range.reduce((s, v) => s + v, 0) && "합이 0") ||
        (!twice.length && "같은 함숫값이 없음") ||
        (twice.includes(0) && "겹치는 값이 0") ||
        // «같은 값을 두 번 더함»의 오해가 정답과 같은 답을 내면 판단이 답에 드러나지 않는다.
        (vs.reduce((s, v) => s + v, 0) === range.reduce((s, v) => s + v, 0) &&
          "두 번 더해도 같은 답")
      );
    },
    // x를 옮기거나 뒤집어도 함숫값의 모음이 같으면 같은 문항이다.
    twin: (a, h, c, xs) =>
      valuesOf(a, h, c, xs)
        .sort((p, q) => p - q)
        .join("|"),
    // 정의역과 식을 함께 옮기거나 뒤집고, 함숫값을 옮기거나 부호를 바꾸거나 배수로 한 것도 같은 문항이다.
    same: (a, h, c, xs) => [
      `h2f1:range:${tableKey(xs, valuesOf(a, h, c, xs))}`,
    ],
    count: 10,
  },
  make(a, h, c, xs) {
    const vs = valuesOf(a, h, c, xs);
    const range = distinct(vs);
    const s = range.reduce((t, v) => t + v, 0);
    const twice = vs.length !== range.length;
    return {
      branch:
        vs.length - range.length > 1 ? "같은 값의 쌍 둘" : "같은 값의 쌍 하나",
      slots: [listText(xs), polyText(coefs(a, h, c))],
      answer: `$${s}$`,
      steps: [
        `정의역의 원소마다 함숫값을 구하면 ${xs.map((x, i) => `$f(${x})=${vs[i]}$`).join(", ")}이다.`,
        twice
          ? `함숫값이 같은 원소가 있으므로 그 값은 치역에 한 번만 넣는다. 치역은 $\\{${range.join(", ")}\\}$이다.`
          : `함숫값이 모두 다르므로 치역은 $\\{${range.join(", ")}\\}$이다.`,
        `따라서 치역의 모든 원소의 합은 $${sumText(range)}$이다.`,
      ],
    };
  },
  check([xsText, fx]) {
    // 인쇄된 정의역과 식만 읽어 원소마다 함숫값을 구하고, 서로 다른 값을 더한다.
    const xs = readList(String(xsText));
    const vs = xs.map((x) => valueAt(String(fx), x));
    const range = distinct(vs);
    return res(
      n(range.reduce((t, v) => t + v, 0)),
      xs.map((x, i) => eq(`f(${x})`, n(vs[i]))),
    );
  },
});
