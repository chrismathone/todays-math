import { eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { grid, span, list, tex, read } from "./kit";
type Args = [lengths: number[], order: number[]];
const branches = [
  "제자리에 있는 원소가 한 개 이하",
  "제자리에 있는 원소가 두 개 이상",
];
const examples: Args[] = [
  [
    [2, 2],
    [1, 3, 2, 4],
  ],
  [
    [1, 1, 3],
    [2, 4, 5, 3, 1],
  ],
  [
    [2, 3, 1],
    [1, 3, 2, 4, 5, 6],
  ],
  [
    [1, 1, 1, 2],
    [1, 4, 3, 2, 5],
  ],
  [
    [2, 2, 1],
    [3, 4, 2, 5, 1],
  ],
  [
    [1, 1, 2, 2],
    [4, 5, 3, 1, 6, 2],
  ],
];
function walk(lengths: number[], order: number[]) {
  let i = 0;
  return lengths.map((k) => {
    const row = order.slice(i, i + k);
    i += k;
    return row;
  });
}
function solve(lengths: number[], order: number[]) {
  const groups = walk(lengths, order);
  const fixed = groups.filter((row) => row.length === 1).flat();
  const cells = span(1, order.length);
  for (const row of groups)
    row.forEach((v, i) => {
      cells[v - 1] = row[(i + 1) % row.length]!;
    });
  const sizes = lengths.map((k) =>
    lengths.filter((d) => k % d === 0).reduce((s, d) => s + d, 0),
  );
  const product = (xs: number[]) => xs.reduce((a, b) => a * b, 1);
  const answer = product(sizes);
  const N = order.length;
  return {
    groups,
    fixed,
    cells,
    sizes,
    answer,
    errors: [
      N ** N,
      N ** groups.length,
      product(lengths),
      product(sizes.map((x, i) => (lengths[i] === 1 ? x : x - fixed.length))),
      sizes.reduce((a, b) => a + b),
      ...sizes.filter((s) => s > 1).map((s) => answer / s),
    ],
  };
}
const forms = [4, 5, 6].map(
  (N) =>
    "집합 $X=\\{" +
    span(1, N).join(", ") +
    "\\}$에서 $X$로의 함수 $g$가 다음 표와 같다.\n\n$\\begin{array}{c|" +
    "c".repeat(N) +
    "}x&" +
    span(1, N).join("&") +
    "\\\\ \\hline g(x)&" +
    Array(N).fill("@").join("&") +
    "\\end{array}$\n\n집합 $X$에서 $X$로의 함수 $f$ 중 $f\\circ g=g\\circ f$를 만족시키는 함수의 개수를 구하시오.",
);
const memo = new Map<string, number>();
function countAll(g: number[]) {
  const key = g.join("|");
  if (memo.has(key)) return memo.get(key)!;
  const inputs = span(1, g.length);
  const at = (y: number) => g[y - 1]!;
  const rows = grid(...inputs.map(() => inputs)).filter((f) =>
    inputs.every((x) => f[at(x) - 1] === at(f[x - 1]!)),
  );
  const result = rows.length;
  need(
    rows.filter((f) => new Set(f).size === g.length).length !== result,
    "일대일대응으로 좁혀도 답이 같다",
  );
  memo.set(key, result);
  return result;
}
export const commutingCount = spec<Args>({
  key: "count-commuting-finite-maps",
  title: "합성의 순서를 바꾸어도 같은 함수의 개수",
  format: "단답형",
  difficulty: "심화중",
  ability: "reasoning",
  plan: "한 원소에서 시작해 표를 따라가며 정해지는 대응을 쓰고, 처음 원소로 돌아올 때 모순이 없는 선택만 남긴다.",
  why: "처음 입력에 대한 선택이 나머지 함숫값을 정하며, 되돌아올 때 맞는 경우와 다른 모임의 선택을 함께 판단한다.",
  concepts: [5],
  pre: ["h1-03-01-c2"],
  bundle: "유한 대응",
  prompt: forms,
  args: [],
  more: {
    domain:
      "원소가 넷부터 여섯까지인 집합, 두 번 또는 세 번에 돌아오거나 제자리인 대응",
    when: "고른 첫 함숫값에서 표를 따라 원래의 값으로 돌아와야 한다. 한 모임의 선택만 세면 답이 달라진다.",
    branch: branches.join(" / "),
    load: "모임 넷 이하에서 곱의 법칙을 쓴다.",
    each: () => examples,
    test: (...g) => {
      const { answer, errors } = solve(...g);
      return (
        (answer > 220 ||
          errors[0] === answer ||
          errors.slice(5).includes(answer)) &&
        "오답과 일치"
      );
    },
    same: (lengths) => ["되돌아옴:" + [...lengths].sort().join("|")],
    twin: (a) => a.join("|"),
    count: 6,
    drop: (...g) => tex(solve(...g).errors[0]!),
    audit: (...args) => {
      const { answer, cells } = solve(...args);
      return countAll(cells) !== answer && "함수 전수 대조";
    },
  },
  make(...g) {
    const { groups, fixed, answer, cells, sizes } = solve(...g);

    const text = groups
      .filter((c) => c.length > 1)
      .map((c) => {
        const [x, y, z] = c;
        const valid = groups
          .filter((row) => c.length % row.length === 0)
          .flat()
          .sort((a, b) => a - b);
        const cycle = list([...c, c[0]!]);
        return (
          "표를 따라가면 " +
          cycle +
          "의 차례로 돌아온다. $f(" +
          x +
          ")=t$라 하면 $f(" +
          y +
          ")=g(t)$" +
          (z ? ", $f(" + z + ")=g(g(t))$" : "") +
          "이고 $" +
          (z ? "g(g(g(t)))" : "g(g(t))") +
          "=t$여야 한다. 이 조건에 맞는 $t$는 " +
          list(valid) +
          "이다."
        );
      });
    return {
      form: cells.length - 4,
      branch: branches[Number(fixed.length >= 2)]!,
      slots: cells,
      answer: tex(answer),
      steps: [
        "모든 $x\\in X$에 대하여 $f(g(x))=g(f(x))$이다. 표에서 " +
          cells.map((v, i) => "$g(" + (i + 1) + ")=" + v + "$").join(", ") +
          "이다.",
        ...(fixed.length && !(cells.length === 6 && fixed.length === 1)
          ? [
              "$g(x)=x$인 원소는 " +
                list([...fixed].sort((a, b) => a - b)) +
                (fixed.length === 1
                  ? "뿐이다. 따라서 $f(" + fixed[0] + ")=" + fixed[0] + "$이다."
                  : "이다. 이때 $f(x)=g(f(x))$이므로 $f(x)$도 이들 중 하나로 정한다."),
            ]
          : []),
        ...(cells.length === 6 && fixed.length === 1
          ? [
              "$x=6$을 대입하면 $g(f(6))=f(g(6))=f(6)$이다. 표에서 $g$가 입력을 그대로 내보내는 경우는 $6$뿐이므로 $f(6)=6$이다.",
            ]
          : []),
        ...text,
        ...(cells.length === 6 && fixed.length === 1
          ? ["처음 값으로 돌아오는 조건이 마지막 입력에서도 등식을 보장한다."]
          : []),
        "표를 따라 처음 원소로 돌아올 때까지 만나는 원소들을 한 묶음으로 본다. 각 묶음에서 처음 정한 함숫값으로 나머지가 정해진다. 서로 다른 입력에 같은 값을 써도 되므로 각 묶음에서 독립적으로 고를 수 있다.",
        "따라서 구하는 함수의 개수는 $" +
          sizes.join("\\times ") +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots) {
    const cells = slots.map(read);
    need(
      new Set(cells).size === cells.length &&
        cells.every((x) => 1 <= x && x <= cells.length),
      "표의 대응",
    );
    return res(
      n(countAll(cells)),
      ...cells.map((v, i) => [eq("g(" + (i + 1) + ")", v)]),
    );
  },
});
