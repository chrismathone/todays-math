/**
 * 기본 · 객관식 — 정의역이 주어진 함수 f와 서로 같은 함수 g를 고르기.
 * 결정적인 판단: 정의역의 «모든» 원소에서 함숫값이 같아야 한다. 오답은 정의역의 한 원소에서만 값이 다른 식이다 —
 * 그 원소를 빼고 견주면 같아 보인다(오답 설명). 식의 꼴이 달라도(x³과 x, x|x|와 x) 정의역에서 같으면 같은 함수다.
 * f를 발문에 두어 같은 정의역에서도 발문이 갈린다(정의역만 둔 발문은 정의역이 같거나 배수이면 겹침에 걸렸다).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { listText, readList, tableKey, valueAt } from "./kit";

const FUNC = "m2-04-01-c2";
const VALUE = "m2-04-01-c3";

const F = [
  "x^2",
  "x^3",
  "|x|",
  "x^2-x",
  "x^3-x",
  "|x-1|",
  "x^2+x",
  "2x^2",
  "|x|+x",
  "x^2-1",
  "x^2-2x",
  "|x+1|",
  "x^3+x",
  "|x|-x",
  "|x|+1",
  "2|x|",
  "|x-2|",
  "|x+2|",
  "|2x-1|",
  "|x^2-2|",
  "|x^2-x|",
  "x|x|",
  "|x|-1",
];
const G = [
  "x",
  "-x",
  "1",
  "0",
  "2x",
  "x+1",
  "x-1",
  "2",
  "1-x",
  "2x-1",
  "-2x",
  "2-x",
  "x+2",
  "3x",
  "3x-2",
  "4x",
  "x+3",
  "-x-1",
  "2x+2",
  "3",
  "-1",
  "4",
  "-3x",
  "x-2",
  // 이차식: 세 원소에서 값이 한 직선 위에 있지 않은 f와도 짝이 되게 한다(값의 표가 갈려야 같은 문항이 안 된다).
  "x^2",
  "-x^2",
  "x^2+1",
  "x^2-1",
  "x^2+x",
  "x^2-x",
  "2x^2",
  "x^2+2x",
  "x^2-2x",
  "-x^2+x",
  "-x^2+2",
  "x^2-x+1",
  "2x^2-x",
  "2x^2-1",
  "-x^2-x",
  "x^2+x-1",
];
const SETS = [
  [-1, 0, 1],
  [0, 1],
  [-1, 1],
  [0, 1, 2],
  [-2, 0, 2],
  [1, 2],
  [-1, 0],
  [-2, -1],
  [-1, 2],
  [0, 2],
  [-1, 0, 2],
  [-2, 1],
  [1, 3],
  [-1, 3],
  [0, 3],
  [-2, -1, 0],
  // 간격이 다른 세 원소: 값의 표의 꼴이 늘어 같은 문항이 덜 생긴다.
  [-1, 0, 3],
  [-2, -1, 2],
  [0, 1, 3],
  [-3, 0, 1],
  [-1, 1, 2],
  [-2, 0, 1],
];
/** 정의역, f, g의 식 다섯(첫째가 같은 함수) */
type A = [xs: number[], f: string, gs: string[]];
/** 정의역에서 f와 g의 값이 다른 원소 */
const differ = (xs: readonly number[], f: string, g: string) =>
  xs.filter((x) => valueAt(f, x) !== valueAt(g, x));
const choice = (g: string) => `$g(x)=${g}$`;

function* candidates(): Generator<A> {
  for (const xs of SETS) {
    // 같은 식은 정의역의 원소 바로 곁(정의역 밖)에서는 값이 달라야 한다. 그래야 정의역이 답을 가른다
    // (|x|=x 처럼 음이 아닌 수 전체에서 같은 식은 정의역의 원소를 하나 바꾸어도 같은 함수로 남는다).
    const edge = [...new Set(xs.flatMap((x) => [x - 1, x + 1]))].filter(
      (x) => !xs.includes(x),
    );
    for (const f of F) {
      const right = G.filter(
        (g) =>
          !differ(xs, f, g).length && differ(edge, f, g).length === edge.length,
      );
      // 한 원소에서만 다른 식. 다른 원소가 고루 나오게 넷을 고른다(같은 까닭의 오답이 몰리지 않게).
      const near = spread(
        G.filter((g) => differ(xs, f, g).length === 1),
        `h2-0301-same-near-${xs}-${f}`,
      );
      const pick: string[] = [];
      const used = new Map<number, number>();
      // 보기끼리 정의역에서의 값이 모두 같으면 계산하지 않고 함께 지울 수 있으므로 같은 값의 보기는 하나만 둔다.
      const seen = new Set<string>();
      for (const g of near) {
        const at = differ(xs, f, g)[0];
        const vals = `${xs.map((x) => valueAt(g, x))}`;
        if ((used.get(at) ?? 0) >= Math.ceil(4 / xs.length) || seen.has(vals))
          continue;
        seen.add(vals);
        pick.push(g);
        used.set(at, (used.get(at) ?? 0) + 1);
        if (pick.length === 4) break;
      }
      if (pick.length < 4) continue;
      for (const r of right) yield [xs, f, [r, ...pick]];
    }
  }
}

export const sameChoice = spec<A>({
  key: "same-function-choice",
  format: "객관식",
  difficulty: "기본",
  title: "정의역이 주어진 함수와 서로 같은 함수 고르기",
  ability: "understanding",
  plan: "정의역의 원소마다 두 함수의 함숫값을 구해 모든 원소에서 같은 식을 찾는다.",
  why: "식의 꼴이 달라도 정의역의 모든 원소에서 값이 같으면 같은 함수이고, 한 원소라도 다르면 같은 함수가 아니다.",
  concepts: [4],
  pre: [FUNC, VALUE],
  bundle: "같은 함수",
  prompt:
    "정의역이 $X=\\{@\\}$이고 공역이 실수 전체의 집합인 두 함수 $f(x)=@$, $g(x)$가 서로 같은 함수일 때, $g(x)$가 될 수 있는 것은?",
  args: [],
  more: {
    domain:
      "정의역은 원소 둘 · 셋인 집합 열여섯 가지, f는 이차 · 삼차식과 절댓값이 든 식, g는 일차식 · 상수 · 이차식",
    when: "같은 함수인 g는 하나이고 f와 식으로는 같지 않다(정의역 곁의 수에서 다르다). 오답 넷은 정의역의 한 원소에서만 값이 다르다.",
    branch: "f에 절댓값이 듦 / f가 다항식",
    load: "원소 셋 이하, 함숫값의 절댓값 9 이하",
    each: candidates,
    test: (xs, f, gs) =>
      [f, ...gs].some((s) => xs.some((x) => Math.abs(valueAt(s, x)) > 9)) &&
      "함숫값이 큼",
    twin: (xs, f, gs) => `${xs}|${f}|${gs[0]}`,
    // 정의역과 식을 함께 옮기거나 뒤집고 함숫값을 옮기거나 부호를 바꾸거나 배수로 한 것은 같은 문항이다
    // (HC20301 첫 검토 11·15·19: {0, 1}에서 x²−1, x², 2x²).
    // 두 함수에 같은 식을 더하거나 빼도 같은 문항이다(HC20301 재검토 1 — 17·18): 오답마다 «값이 다른 원소와 g−f 의 값»을
    // 적고, 오답 넷 가운데 셋이 같으면 같은 문항으로 본다(보기 다섯 가운데 넷이 겹침 — 11 ~ 14).
    same: (xs, f, gs) => {
      const marks = gs
        .slice(1)
        .map((g) => {
          const at = differ(xs, f, g)[0];
          return `${at}:${valueAt(g, at) - valueAt(f, at)}`;
        })
        .sort();
      const threes = marks.map((_, i) =>
        marks.filter((_, j) => j !== i).join(","),
      );
      return [
        `h2f1:same:${tableKey(
          xs,
          xs.map((x) => valueAt(f, x)),
        )}`,
        ...threes.map((t) => `h2f1:same-diff:${xs}|${t}`),
      ];
    },
    count: 10,
    audit: (xs, f, gs) => {
      // 오답 설명: 「값이 다른 원소 하나를 빼고 견주었다」 — 그 원소를 빼면 실제로 같고, 그 원소에서는 다르다.
      if (differ(xs, f, gs[0]).length) return "정답인 g가 같은 함수가 아님";
      for (const g of gs.slice(1))
        if (differ(xs, f, g).length !== 1)
          return `오답 ${g}이 한 원소에서만 다르지 않음`;
      return false;
    },
  },
  make(xs, f, gs) {
    const [r, ...rest] = gs;
    const rows = xs.map((x) => `$f(${x})=${valueAt(f, x)}=g(${x})$`);
    return {
      branch: f.includes("|") ? "f에 절댓값이 듦" : "f가 다항식",
      slots: [listText(xs), f],
      answer: choice(r),
      steps: [
        `두 함수의 정의역은 $X$로 같고 공역도 실수 전체의 집합으로 같으므로, 서로 같으려면 정의역의 모든 원소에서 함숫값이 같아야 한다.`,
        `$g(x)=${r}$이면 ${rows.join(", ")}이므로 모든 원소에서 같다.`,
        `나머지 식은 정의역의 한 원소에서 $f$와 함숫값이 다르므로 서로 같은 함수가 아니다.`,
      ],
      wrong: rest.map((g) => {
        const at = differ(xs, f, g)[0];
        return [
          choice(g),
          `$x=${at}$에서 $f(${at})=${valueAt(f, at)}$, $g(${at})=${valueAt(g, at)}$로 다른데 그 원소를 빼고 견주었다.`,
        ] as const;
      }),
    };
  },
  check([xsText, f], _form, choices) {
    // 인쇄된 정의역과 f, 보기의 g를 읽어 정의역의 모든 원소에서 견준다. 같은 보기가 꼭 하나여야 한다.
    const xs = readList(String(xsText));
    const equal = choices.filter((c) => {
      const m = /g\(x\)=([^$]+)\$/.exec(c);
      if (!m) throw Error(`보기를 읽지 못했다: ${c}`);
      return !differ(xs, String(f), m[1]).length;
    });
    need(equal.length === 1, `같은 함수인 보기가 ${equal.length}개`);
    return res(equal[0], []);
  },
});
