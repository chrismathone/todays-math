import { eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { list, sum, tex, read, span, bounded } from "./kit";
type Args = [inner: number[], outer: number[], target: number];
const xs = span(1, 5);
const branches = ["안쪽에서 두 입력이 만남", "바깥쪽에서 두 값이 만남"];
const hits = (values: number[], goal: number) =>
  xs.filter((x) => values[x - 1] === goal);
function solve(f: number[], g: number[], target: number) {
  const mid = hits(g, target);
  const answers = mid.flatMap((t) => hits(f, t));
  const reverse = xs.filter((x) => f[g[x - 1]! - 1] === target);
  return {
    mid,
    answers,
    answer: sum(answers),
    errors: [
      sum(reverse),
      sum(mid),
      sum(hits(f, target)),
      sum(xs.filter((x) => f[f[x - 1]! - 1] === target)),
      sum(xs.filter((x) => g[g[x - 1]! - 1] === target)),
      ...answers,
      answers.length,
    ],
  };
}
// 입력과 출력을 함께 바꾸어도 같은 그림이다. 목표가 어디에 있는지도 함께 바꾼다.
function shape(f: number[], g: number[], t: number) {
  const keys: string[] = [];
  function visit(order: number[]) {
    if (order.length === 5) {
      const name = (v: number) => order.indexOf(v);
      keys.push(
        [
          name(t),
          ...order.map((x) => name(f[x - 1]!)),
          ...order.map((x) => name(g[x - 1]!)),
        ].join(""),
      );
      return;
    }
    for (const x of xs) if (!order.includes(x)) visit([...order, x]);
  }
  visit([]);
  return keys.sort()[0]!;
}
const cases: Args[] = [
  [[4, 5, 2, 2, 1], [4, 1, 5, 3, 2], 1],
  [[5, 3, 4, 2, 1], [5, 1, 2, 5, 3], 5],
  [[2, 1, 4, 5, 1], [3, 5, 2, 4, 1], 3],
  [[4, 1, 3, 5, 2], [2, 4, 4, 1, 4], 4],
  [[3, 5, 1, 4, 2], [3, 4, 5, 4, 1], 4],
];
const head =
  "집합 $X=\\{1, 2, 3, 4, 5\\}$에서 $X$로의 두 함수 $f$, $g$가 다음 표와 같다.\n\n$\\begin{array}{c|ccccc}x&1&2&3&4&5\\\\ \\hline f(x)&@&@&@&@&@\\\\ g(x)&@&@&@&@&@\\end{array}$\n\n";
export const tableSum = spec<Args>({
  key: "inputs-for-composite-value",
  format: "단답형",
  difficulty: "기본",
  title: "대응표에서 합성한 값이 주어진 입력 찾기",
  ability: "understanding",
  plan: "바깥 함수에서 주어진 값을 얻는 입력을 모두 찾고 안쪽 함수에서 이 입력으로 가는 원소를 찾는다.",
  why: "표에서 같은 값으로 가는 원소가 어느 단계에 있는지 확인해야 한다.",
  concepts: [1],
  pre: [],
  bundle: "순서와 대입",
  prompt:
    head + "$(g\\circ f)(x)=@$를 만족시키는 모든 $x$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain: "원소 다섯인 집합의 두 함수",
    when: "합성 순서를 맞바꾸거나 안쪽 결과에서 멈추거나 해를 하나만 쓰면 답과 다르다.",
    branch: branches.join(" / "),
    load: "다섯 입력을 하나씩 확인한다.",
    each: () => cases,
    test: (...args) => {
      const { mid, answers, answer, errors } = solve(...args);
      if (
        answers.length < 2 ||
        mid.length !== new Set(answers.map((x) => args[0][x - 1])).size
      )
        return "쓰지 않는 중간값";
      return bounded(answer, errors);
    },
    same: (...args) => ["대응표:" + shape(...args)],
    twin: (...args) => args.flat().join("|"),
    count: 6,
    drop: (...args) => tex(solve(...args).errors[0]!),
  },
  make(...args) {
    const [f, g, t] = args;
    const { mid, answers, answer } = solve(...args);
    return {
      branch: branches[Math.min(1, mid.length - 1)]!,
      slots: [...f, ...g, t],
      answer: tex(answer),
      steps: [
        "$(g\\circ f)(x)=g(f(x))$이므로 $g$의 값이 $" +
          t +
          "$인 입력을 먼저 찾는다.",
        (answers.length === 3 || f.join("") === "45221"
          ? "표에서 "
          : list(xs).replace(/^/, "$x$가 차례로 ") + "일 때 ") +
          xs.map((i) => "$g(" + i + ")=" + g[i - 1] + "$").join(", ") +
          "이므로 $f(x)$의 값은 " +
          list(mid) +
          (mid.length === 1 ? "이다." : " 중 하나이다."),
        xs.map((i) => "$f(" + i + ")=" + f[i - 1] + "$").join(", ") +
          "이다. 따라서 조건을 만족시키는 $x$는 " +
          list(answers) +
          "이다.",
        "구하는 합은 $" + answers.join("+") + "=" + answer + "$이다.",
      ],
    };
  },
  check(slots) {
    const row = slots.map(read);
    need(
      row.every((x) => xs.includes(x)),
      "집합 밖의 원소",
    );
    const ok = xs.filter((i) => row[row[i - 1]! + 4] === row[10]);
    return res(
      n(sum(ok)),
      ...xs.map((i) => [
        eq("f(" + i + ")", row[i - 1]!),
        eq("g(" + i + ")", row[i + 4]!),
      ]),
    );
  },
});
