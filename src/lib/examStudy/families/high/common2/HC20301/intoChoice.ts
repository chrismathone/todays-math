/**
 * 기본 · 객관식 — 두 집합 X, Y에서 X에서 Y로의 함수인 식 고르기.
 * 결정적인 판단: X의 «모든» 원소의 함숫값이 Y의 원소여야 한다. 오답은 X의 한 원소에서만 함숫값이 Y 밖으로
 * 나간다(나머지 원소만 확인하면 함수로 보인다).
 * Y는 정답의 치역 그대로다 — Y에 쓰이지 않는 원소가 있으면 그 원소를 바꾸어도 답이 그대로여서 발문이 답을 가르지 않는다.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { distinct, edgeOf, exprPool, listText, readList, valueAt } from "./kit";

const FUNC = "m2-04-01-c2";
const NOT = "m2-04-01-c7";

const SETS = [
  [-1, 0, 1],
  [-2, 0, 2],
  [0, 1, 2],
  [-1, 1, 2],
  [-2, -1, 1],
  [-1, 0, 2],
  [-2, 1, 3],
  [0, 2, 3],
  [-2, -1, 0, 1],
  [-1, 0, 1, 2],
  [-1, 1, 3],
  [-3, -1, 0],
];
/** X, 식 다섯(첫째가 정답) */
type A = [xs: number[], es: string[]];
const outside = (xs: readonly number[], ys: readonly number[], e: string) =>
  xs.filter((x) => !ys.includes(valueAt(e, x)));
const choice = (e: string) => `$f(x)=${e}$`;

function* candidates(): Generator<A> {
  const pool = exprPool();
  for (const xs of SETS) {
    const edge = edgeOf(xs);
    for (const r of spread(pool, `h2-0301-into-${xs}`)) {
      const ys = distinct(xs.map((x) => valueAt(r, x)));
      if (ys.length < 2) continue;
      // 정의역 곁의 수에서는 정답도 Y 밖으로 나가야 X의 원소가 답을 가른다.
      if (outside(edge, ys, r).length !== edge.length) continue;
      const near = spread(
        pool.filter((e) => e !== r && outside(xs, ys, e).length === 1),
        `h2-0301-into-near-${xs}-${r}`,
      );
      const pick: string[] = [];
      const used = new Map<number, number>();
      for (const e of near) {
        const at = outside(xs, ys, e)[0];
        if ((used.get(at) ?? 0) >= Math.ceil(4 / xs.length)) continue;
        pick.push(e);
        used.set(at, (used.get(at) ?? 0) + 1);
        if (pick.length === 4) break;
      }
      if (pick.length === 4) yield [xs, [r, ...pick]];
    }
  }
}

export const intoChoice = spec<A>({
  key: "function-into-codomain-choice",
  format: "객관식",
  difficulty: "기본",
  title: "X에서 Y로의 함수인 식 고르기",
  ability: "understanding",
  plan: "보기의 식마다 X의 모든 원소의 함숫값을 구해 Y의 원소인지 확인한다.",
  why: "X의 원소 가운데 하나라도 함숫값이 Y에 없으면 X에서 Y로의 함수가 아니다.",
  concepts: [1, 2],
  pre: [FUNC, NOT],
  bundle: "공역 안",
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 $X$에서 $Y$로의 함수인 것은?",
  args: [],
  more: {
    domain:
      "X는 원소 셋 · 넷인 집합 열두 가지, 식은 일차식 · 이차식 · 절댓값이 든 식, Y는 정답의 치역",
    when: "Y의 원소가 둘 이상이고 정의역 곁의 수에서는 정답도 Y 밖으로 나간다. 오답 넷은 X의 한 원소에서만 Y 밖으로 나간다.",
    branch: "Y의 원소가 X보다 적음 / 같음",
    load: "함숫값의 절댓값 9 이하",
    each: candidates,
    test: (xs, es) =>
      es.some((e) => xs.some((x) => Math.abs(valueAt(e, x)) > 9)) &&
      "함숫값이 큼",
    twin: (xs, es) => `${xs}|${es[0]}`,
    count: 10,
    audit: (xs, es) => {
      const ys = distinct(xs.map((x) => valueAt(es[0], x)));
      if (outside(xs, ys, es[0]).length) return "정답이 함수가 아님";
      for (const e of es.slice(1))
        if (outside(xs, ys, e).length !== 1)
          return `오답 ${e}이 한 원소에서만 나가지 않음`;
      return false;
    },
  },
  make(xs, es) {
    const [r, ...rest] = es;
    const ys = distinct(xs.map((x) => valueAt(r, x)));
    const rows = xs.map((x) => `$f(${x})=${valueAt(r, x)}$`).join(", ");
    return {
      branch:
        ys.length < xs.length ? "Y의 원소가 X보다 적음" : "Y의 원소가 X와 같음",
      slots: [listText(xs), listText(ys)],
      answer: choice(r),
      steps: [
        `$X$에서 $Y$로의 함수이려면 $X$의 모든 원소의 함숫값이 $Y$의 원소여야 한다.`,
        `$f(x)=${r}$이면 ${rows}이고 모두 $Y$의 원소이므로 $X$에서 $Y$로의 함수이다.`,
        `나머지 식은 $X$의 한 원소에서 함숫값이 $Y$의 원소가 아니므로 $X$에서 $Y$로의 함수가 아니다.`,
      ],
      wrong: rest.map((e) => {
        const at = outside(xs, ys, e)[0];
        return [
          choice(e),
          `$x=${at}$일 때 $f(${at})=${valueAt(e, at)}$은 $Y$의 원소가 아닌데 나머지 원소만 확인했다.`,
        ] as const;
      }),
    };
  },
  check([xsText, ysText], _form, choices) {
    // 인쇄된 X, Y와 보기의 식을 읽어 X의 모든 원소의 함숫값이 Y에 드는 보기를 찾는다.
    const [xs, ys] = [readList(String(xsText)), readList(String(ysText))];
    const ok = choices.filter((c) => {
      const m = /f\(x\)=([^$]+)\$/.exec(c);
      if (!m) throw Error(`보기를 읽지 못했다: ${c}`);
      return !outside(xs, ys, m[1]).length;
    });
    need(ok.length === 1, `함수인 보기가 ${ok.length}개`);
    return res(ok[0], []);
  },
});
