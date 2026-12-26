import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { span, read, tex, wrong } from "./kit";
type A = [n: number, d: number, a: number, b: number, c: number, e: number];
const choose = (n: number, r: number): number =>
  r < 0 || r > n
    ? 0
    : !r || r === n
      ? 1
      : choose(n - 1, r) + choose(n - 1, r - 1);
const pairings = (n: number): number =>
  n === 0 ? 1 : n < 0 || n % 2 ? 0 : (n - 1) * pairings(n - 2);
const count = (n: number, d: number) => choose(n, d) * pairings(n - d);
function values(
  n: number,
  d: number,
  a: number,
  b: number,
  ..._rest: number[]
) {
  const m = n - (a === b ? 1 : 2),
    left = d - Number(a === b);
  const total = count(m, left),
    bad = count(m - 2, left);
  const answer = total - bad;
  const misses = [
    total,
    bad,
    total + bad,
    count(n, d) - count(n - 2, d),
    count(m, left - 2) - count(m - 2, left - 2),
    count(m, left + 2) - count(m - 2, left + 2),
    count(m, 0) - count(m - 2, 0),
    ...(m - left > 2 ? [choose(m, left) - choose(m - 2, left)] : []),
    2 * answer,
    answer / 2,
  ];
  return { m, left, total, bad, answer, misses };
}
const cases = ["한 쌍을 먼저 맞바꿈", "한 원소가 그 자리에 남음"];
const rows: A[] = [
  [7, 3, 2, 6, 1, 5],
  [7, 3, 5, 5, 4, 7],
  [7, 1, 2, 3, 6, 4],
  [9, 5, 3, 3, 1, 6],
];
export const pairCount = spec<A>({
  key: "inverse-pairing-count",
  title: "역함수가 자기 자신인 대응의 수",
  format: "단답형",
  difficulty: "심화중",
  ability: "reasoning",
  plan: "주어진 대응을 먼저 확정하고 그대로 남길 원소와 맞바꾸는 두 원소씩을 정한 뒤 금지한 짝을 뺀다.",
  why: "한 대응에서 정해지는 자리 수를 구분하고 한 쌍이 이미 정해졌을 때와 금지된 경우의 수를 따로 세어야 한다.",
  concepts: [4],
  pre: ["h1-03-03-c2"],
  bundle: "두 번의 대응",
  prompt: [6, 8].map((end) =>
    "집합 $X=\\{1,2,3,4,5,6,@\\}$에서 $X$로의 일대일대응 $f$가 다음 조건을 모두 만족시킨다.\n\n(가) $f=f^{-1}$이고 $f(@)=@$이다.\n\n(나) $f(x)=x$를 만족시키는 $X$의 원소 $x$는 모두 $@$개이다.\n\n(다) $f(@)\\ne @$이다.\n\n이러한 $f$의 개수를 구하시오."
      .replace("6,@", end === 6 ? "6,@" : "6,7,8,@")
      .replace("다음 조건", end === 6 ? "다음 조건" : "아래 조건"),
  ),
  args: [],
  idle: {
    slots: [1, 2, 4, 5],
    why: "정해진 대응에서 두 원소가 같은지와 금지한 두 원소가 이들과 겹치는지만 같으면 이름을 바꾸어도 개수가 같다.",
  },
  more: {
    domain: "일곱 또는 아홉 원소 중 홀수 개를 제자리에 대응",
    when: "금지한 짝을 세거나 고정되는 개수 조건을 버려도 같은 수가 되는 경우는 제외한다.",
    branch: cases.join(" / "),
    load: "원소 선택과 짝짓기 두 번",
    each: () => rows,
    test: (...g) => {
      const [n, d, a, b, c, e] = g,
        { answer, misses, left } = values(...g);
      if (
        ![7, 9].includes(n) ||
        ![1, 3, 5].includes(d) ||
        new Set([a, b, c, e]).size !== (a === b ? 3 : 4) ||
        left < 0
      )
        return "지정한 원소";
      return wrong(answer, misses);
    },
    same: (n, d, a, b) => ["제자리개수:" + d + ":" + Number(a === b)],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(values(...g).misses[0]!),
  },
  make(...g) {
    const [, , a, b, c, e] = g,
      { m, left, total, bad, answer } = values(...g);
    const r = m - left;
    const countLine = (m0: number, total0: number) => {
      const j = m0 - left;
      const first =
        left && left < m0 ? "{}_{" + m0 + "}\\mathrm{C}_{" + left + "}" : "";
      const pairs = j > 2 ? (j === 6 ? "5\\times 3" : "3") : "";
      return first && pairs
        ? first + "\\times " + pairs + "=" + total0
        : first
          ? first + "=" + total0
          : pairs && j === 6
            ? pairs + "=" + total0
            : String(total0);
    };
    return {
      form: Number(g[0] === 9),
      branch: cases[Number(a === b)]!,
      slots: [g[0], a, b, g[1], c, e],
      answer: tex(answer),
      steps: [
        "$f=f^{-1}$이면 $f(x)=y$일 때 $f(y)=x$이다. 거꾸로 각 원소를 자기 자신에 대응시키거나 두 원소씩 맞바꾸면 $f=f^{-1}$이다.",
        (a === b
          ? "$" + a + "$가 자기 자신에 대응하므로"
          : "$" + a + "$와 $" + b + "$가 서로 대응하므로") +
          " 나머지 $" +
          m +
          "$개 중 $" +
          left +
          "$개를 자기 자신에 대응시킨다.",
        (r === 2
          ? "남은 두 원소는 서로 맞바꾼다. "
          : "남은 $" +
            r +
            "$개 중 가장 작은 수와 맞바꿀 수를 $" +
            (r - 1) +
            "$개 중에서 고른다. " +
            (r === 6
              ? "다시 남은 네 수 중 가장 작은 수의 짝을 정하는 방법은 $3$가지이다. "
              : "") +
            "마지막 두 수는 자동으로 짝이 된다. ") +
          "따라서 (가), (나)를 만족시키는 경우는 $" +
          countLine(m, total) +
          "$가지이다.",
        "이 중 $" +
          c +
          "$와 $" +
          e +
          "$를 맞바꾸면 나머지 $" +
          (m - 2) +
          "$개 중 $" +
          left +
          "$개가 자기 자신에 대응해야 하므로 $" +
          countLine(m - 2, bad) +
          "$가지이다.",
        "따라서 구하는 개수는 $" + total + "-" + bad + "=" + answer + "$이다.",
      ],
    };
  },
  check(slots, form) {
    const [size, first, b, d, c, e] = slots.map(read) as A;
    const X = span(1, size);
    const countAll = (rest: number[], row: number[]): number => {
      if (!rest.length)
        return Number(
          row[first - 1] === b &&
            row[c - 1] !== e &&
            row.filter((x, j) => x === j + 1).length === d &&
            row.every((x, j) => row[x - 1] === j + 1),
        );
      return rest.reduce(
        (s, t) =>
          s +
          countAll(
            rest.filter((v) => v !== t),
            [...row, t],
          ),
        0,
      );
    };
    need(
      size === (form ? 9 : 7) &&
        [first, b, c, e].every((t) => X.includes(t)) &&
        ![first, b].includes(c) &&
        ![first, b, c].includes(e),
      "원소 수와 지정",
    );
    return res(n(countAll(X, [])));
  },
});
