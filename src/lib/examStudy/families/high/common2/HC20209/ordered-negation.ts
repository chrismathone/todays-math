import { int, range, res } from "../../check";
import { guard, ratio } from "./cells";
import { spec } from "../../spec";

const eligible = (x: number, y: number, d: number, k: number) =>
  k ? x * y >= d : x + y >= d;
const excluded = (x: number, y: number, k: number) =>
  k ? x === y + 2 : y === 2 * x;
function listed(a: number, b: number, d: number, k: number) {
  return range(1, a).map((x) => {
    const ys = range(1, b).filter((y) => eligible(x, y, d, k));
    return { x, ys, keep: ys.filter((y) => !excluded(x, y, k)) };
  });
}
const total = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const set = (ys: number[]) =>
  ys.length ? "\\{" + ys.join(", ") + "\\}" : "\\varnothing";
function countBy(
  a: number,
  b: number,
  rule: (x: number, y: number) => boolean,
) {
  return total(
    range(1, a).map((x) => range(1, b).filter((y) => rule(x, y)).length),
  );
}
type Row = [a: number, b: number, d: number, k: number];
const rows: Row[] = [
  [3, 4, 4, 0],
  [4, 6, 5, 0],
  [5, 7, 6, 0],
  [4, 5, 4, 1],
  [5, 3, 6, 1],
  [6, 4, 8, 1],
];

export const orderedNegation = spec<Row>({
  key: "ordered-negation",
  title: "두 변수의 조건을 부정하여 순서쌍 세기",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "부정한 두 조건을 동시에 지키는 순서쌍을 첫째 성분별로 분류해 센다.",
  why: "부등호와 연결어를 바꾼 뒤 첫째 성분마다 빠지는 둘째 성분을 가려야 한다.",
  prompt: ["x+y<@", "xy<@", "xy<@"].map(
    (f, k) =>
      "두 자연수 $x$, $y$의 범위는 $1\\le x" +
      (k === 2 ? "<" : "\\le ") +
      "@$, $1\\le y\\le @$이다. 다음 조건 $p$의 부정을 참이 되게 하는 순서쌍 $(x,y)$의 개수를 구하시오.\n$p: " +
      f +
      "$ 또는 " +
      (k ? "$x=y+2$" : "$y=2x$"),
  ),
  args: [],
  more: {
    domain: "첫째 성분 1부터 6 이하, 둘째 성분 1부터 7 이하",
    when: "순서를 바꾸거나 금지한 등식의 처리를 생략해도 같은 값이 나오는 수를 뺀다.",
    branch: "합의 하한 / 곱의 하한",
    load: "순서쌍 스물다섯 쌍 안팎",
    count: 6,
    each: () => rows,
    test(a, b, d, k) {
      const ans = total(listed(a, b, d, k).map((row) => row.keep.length));
      const v = (x: number, y: number) => (k ? x * y : x + y);
      return guard(
        ans,
        [k && b === 3 ? a + 1 : a, b, d, 2],
        [
          countBy(b, a, (x, y) => v(x, y) >= d && !excluded(x, y, k)),
          countBy(a, b, (x, y) => v(x, y) > d && !excluded(x, y, k)),
          countBy(a, b, (x, y) => v(x, y) >= d || !excluded(x, y, k)),
          countBy(a, b, (x, y) => v(x, y) < d || excluded(x, y, k)),
          countBy(a, b, (x, y) => v(x, y) < d && !excluded(x, y, k)),
          countBy(a, b, (x, y) => v(x, y) >= d && excluded(x, y, k)),
          countBy(a, b, (x, y) => v(x, y) >= d),
          countBy(a, b, (x, y) => !excluded(x, y, k)),
        ],
      );
    },
    twin: (...values) => ratio(...values.slice(0, -1)),
    same: (...values) => ["ordered-negation:" + ratio(...values.slice(0, -1))],
  },
  make(a, b, d, k) {
    const lines = listed(a, b, d, k),
      sizes = lines.map((row) => row.keep.length),
      ans = total(sizes);
    return {
      form: k && b === 3 ? 2 : k,
      slots: [k && b === 3 ? a + 1 : a, b, d],
      branch: k ? "곱의 하한" : "합의 하한",
      answer: `$${ans}$`,
      steps: [
        `두 조건을 ‘또는’으로 이은 문장이 거짓이려면 두 조건이 모두 거짓이어야 한다. 따라서 $${k ? "xy" : "x+y"}\\ge ${d}$이고 $${k ? "x\\ne y+2" : "y\\ne 2x"}$이다.`,
        `$x$를 $1$부터 $${a}$까지 차례로 고정하고 $${k ? "xy" : "x+y"}\\ge ${d}$을 만족시키는 $${b}$ 이하의 자연수 $y$를 찾는다.`,
        ...lines.map(({ x, ys, keep }) =>
          !ys.length
            ? `$x=${x}$일 때 가능한 $y$는 없다.`
            : `$x=${x}$일 때 후보는 $${set(ys)}$${ys.length === keep.length ? "이고 모두 남는다." : `이고 $${k ? "x=y+2" : "y=2x"}$인 것을 빼면 $${set(keep)}$이다.`}`,
        ),
        `따라서 순서쌍은 $${sizes.filter(Boolean).join("+")}=${ans}$개이다.`,
      ],
    };
  },
  check(slots, form) {
    const [end, b, d] = slots.map(int);
    const a = form === 2 ? end - 1 : end;
    let answer = 0;
    for (let j = 1; j <= b; j += 1)
      for (let i = 1; i <= a; i += 1) {
        const p =
          (form ? i * j : i + j) < d || (form ? i - j === 2 : j === i + i);
        if (!p) answer += 1;
      }
    return res(answer);
  },
});
