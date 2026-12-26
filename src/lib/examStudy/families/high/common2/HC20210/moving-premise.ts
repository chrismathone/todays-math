import { int, range, res } from "../../check";
import { set, sum } from "./witness";
import { spec } from "../../spec";

function centers(a: number, b: number, r: number, k: number) {
  const lo = k ? 1 + r : b - r,
    hi = k ? a - r : a + r;
  const xs = range(lo, hi),
    valid = xs.filter((y) => !k || Math.abs(y - b) > r);
  return { lo, hi, xs, valid, total: sum(valid) };
}
const eye = (u: number, v: number) => u + "~" + v;
type Row = [a: number, b: number, r: number, k: number];
const rows: Row[] = [
  [3, 8, 4, 0],
  [10, 5, 1, 1],
  [4, 13, 6, 0],
  [13, 7, 2, 1],
];

export const movingPremise = spec<Row>({
  key: "moving-premise",
  title: "가정 또는 결론의 범위가 이동할 때 명제가 참인 정수",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-09-c3"],
  plan: "가정의 원소가 빠짐없이 결론의 범위에 드는지 살피고 제외해야 할 정수까지 찾는다.",
  why: "양 끝 또는 두 근에서 제약을 함께 구한 뒤 경계와 빠진 수까지 확인해야 한다.",
  prompt: [
    "정수 $x$에 대한 두 조건은 다음과 같다.\n$p:x^2-@x+@=0$\n$q:|x-m|\\le @$\n명제 $p\\to q$가 참이 되도록 하는 정수 $m$의 합을 구하시오.",
    "정수 $x$에 대한 두 조건은 다음과 같다.\n$p:|x-m|\\le @$\n$q:1\\le x\\le @$이고 $x\\ne @$\n명제 $p\\to q$가 참이 되도록 하는 정수 $m$의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "두 근의 차는 5 또는 9, 이동하는 가정의 폭은 2 또는 4",
    when: "정수인 후보에서 가정은 항상 참인 예가 있으며 한쪽만 보면 잘못된 답이 나온다.",
    branch: "결론의 범위가 이동 / 가정의 범위가 이동",
    load: "후보 열한 개 이하",
    count: 4,
    each: () => rows,
    test(a, b, r, k) {
      const { lo, hi, xs, valid, total } = centers(a, b, r, k);
      const viable = (from: number, to: number) =>
        sum(range(from, to).filter((y) => !k || Math.abs(y - b) > r));
      if (valid.length < 2 || (k && !xs.includes(b))) return "후보";
      return [
        k ? a : a + b,
        k ? b : a * b,
        r,
        ...(k
          ? [
              sum(xs.filter((y) => y !== b)),
              sum(xs.filter((y) => Math.abs(y - b) < r)),
            ]
          : [sum(range(a - r, b + r))]),
        viable(lo + 1, hi),
        viable(lo, hi - 1),
        k ? sum(xs) : sum(range(a - r, a + r)),
        k ? viable(1, hi) : sum(range(b - r, b + r)),
        0,
      ].includes(total)
        ? "경계 또는 방향"
        : false;
    },
    twin: (a, b, r, k) => eye(a, b) + ":" + r + ":" + k,
    same: (a, b, r, k) => ["centers:" + (k ? [a, b, r] : [b - a, r]).join(":")],
  },
  make(a, b, r, k) {
    const { lo, hi, valid, total } = centers(a, b, r, k);

    return {
      form: k,
      slots: k ? [r, a, b] : [a + b, a * b, r],
      branch: k ? "가정이 이동" : "결론이 이동",
      answer: `$${total}$`,
      steps: [
        k
          ? `가정은 $m-${r}\\le x\\le m+${r}$이고 양 끝도 정수이다. 결론의 범위에 들어가려면 $m-${r}\\ge 1$, $m+${r}\\le ${a}$이어야 하므로 $${lo}\\le m\\le ${hi}$이다.`
          : `$x^2-${a + b}x+${a * b}=(x-${a})(x-${b})$이므로 가정이 참인 두 값은 $${a}$와 $${b}$이다.`,
        k
          ? `이 범위에서 $x=${b}$가 가정을 만족시키면 반례가 된다. 따라서 $|m-${b}|\\le ${r}$인 $${b - r}\\le m\\le ${b + r}$를 제외한다.`
          : `두 값에서 결론이 모두 참이어야 하므로 $${a - r}\\le m\\le ${a + r}$와 $${b - r}\\le m\\le ${b + r}$를 함께 만족시켜야 한다.`,
        `따라서 가능한 $m$의 집합은 $${set(valid)}$이고, 그 합은 $${valid.join("+")}=${total}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, v, w] = slots.map(int);
    const universe = range(-70, 70);
    const hits = range(-30, 30).filter((m) => {
      let count = 0;
      for (const x of universe) {
        if (form ? Math.abs(x - m) <= u : x * x - u * x + v === 0) {
          count++;
          if (form ? x === w || x < 1 || x > v : Math.abs(x - m) > w)
            return false;
        }
      }
      return count > 0;
    });
    return res(sum(hits));
  },
});
