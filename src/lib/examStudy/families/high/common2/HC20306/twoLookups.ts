import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { read, span, table, tex, wrong } from "./kit";
type A = [mode: number, f: number[], a: number, b: number];
const xs = span(1, 6);
const branches = ["원래 값과 역함숫값", "두 역함숫값"];
const forms = ["f(@)+f^{-1}(@)", "f^{-1}(@)\\times f^{-1}(@)"].map(
  (ask) =>
    "집합 $X=\\{1,2,3,4,5,6\\}$에서 $X$로의 일대일대응 $f$가 다음 표와 같다.\n\n" +
    table(6, ["f(x)&@&@&@&@&@&@"]) +
    "\n\n$" +
    ask +
    "$의 값을 구하시오.",
);
function solve(mode: number, f: number[], a: number, b: number) {
  const A = f.indexOf(a) + 1,
    B = f.indexOf(b) + 1,
    u = f[a - 1]!,
    v = f[b - 1]!;
  return {
    A,
    B,
    u,
    v,
    answer: mode ? A * B : u + B,
    errors: mode
      ? [u * v, u * B, A * v, A + B, A, B, a * b]
      : [u + v, A + B, A + v, u, B, u * B, 2 * u, 2 * B],
  };
}
function shape(mode: number, f: number[], a: number, b: number) {
  const visited = new Set<number>(),
    rings: string[] = [];
  for (const start of [a, b, ...xs]) {
    if (visited.has(start)) continue;
    let t = start,
      code = "";
    while (!visited.has(t)) {
      visited.add(t);
      code += t === a ? "가" : t === b ? "나" : "점";
      t = f[t - 1]!;
    }
    rings.push(code);
  }
  return mode + ":" + rings.join("|");
}
export const twoLookups = spec<A>({
  key: "inverse-table-pair",
  title: "대응표에서 입력과 출력 구별하기",
  format: "단답형",
  difficulty: "기본",
  ability: "understanding",
  plan: "원래 함수는 윗줄에서 아랫줄로 읽고 역함수는 아랫줄에서 윗줄로 읽는다.",
  why: "입력을 놓는 행이 기호에 따라 달라진다.",
  concepts: [1],
  pre: [],
  bundle: "대응 읽기",
  prompt: forms,
  args: [],
  more: {
    domain: "여섯 원소의 일대일대응과 서로 다른 두 입력",
    when: "아랫줄의 값을 그대로 읽거나 합과 곱을 바꾸어도 같은 값이 나오지 않는다.",
    branch: branches.join(" / "),
    load: "표의 두 칸을 읽고 계산한다.",
    each: (): A[] => [
      [1, [1, 3, 5, 2, 6, 4], 5, 4],
      [0, [1, 3, 4, 5, 2, 6], 3, 2],
      [1, [5, 4, 6, 3, 2, 1], 3, 1],
      [0, [3, 5, 4, 2, 6, 1], 4, 6],
      [1, [2, 5, 1, 4, 6, 3], 6, 3],
      [0, [2, 6, 1, 4, 3, 5], 1, 5],
    ],
    test: (...args) => {
      const [, , a, b] = args;
      const { A, B, u, v, answer, errors } = solve(...args);
      if (
        a === b ||
        A === u ||
        B === v ||
        !answer ||
        Math.abs(answer) < 2 ||
        xs.includes(answer)
      )
        return "입력과 정답";
      return wrong(answer, errors);
    },
    same: (...g) => [
      "유한역:" +
        (g[0]
          ? [shape(...g), shape(g[0], g[1], g[3], g[2])].sort()[0]
          : shape(...g)),
    ],
    twin: (...g) => g.flat().join("|"),
    count: 6,
    drop: (...g) => tex(solve(...g).errors[0]!),
  },
  make(...args) {
    const [mode, f, a, b] = args;
    const { A, B, u, answer } = solve(...args);
    return {
      branch: branches[mode]!,
      form: mode,
      slots: [...f, a, b],
      answer: tex(answer),
      steps: [
        (mode
          ? "$f(" + A + ")=" + a + "$이므로 $f^{-1}(" + a + ")=" + A + "$이고 "
          : "$f(" + a + ")=" + u + "$이고 ") +
          "$f(" +
          B +
          ")=" +
          b +
          "$이므로 $f^{-1}(" +
          b +
          ")=" +
          B +
          "$이다.",
        "따라서 구하는 값은 $" +
          (mode ? A + "\\times " : u + "+") +
          B +
          "=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots, form) {
    const f = slots.slice(0, 6).map(read);
    need(new Set(f).size === 6 && f.every((x) => xs.includes(x)), "일대일대응");
    const a = read(slots[6]!),
      b = read(slots[7]!);
    need(xs.includes(a) && xs.includes(b), "입력");
    const inv = (k: number) => xs.find((x) => f[x - 1] === k)!;
    return res(
      n(form ? inv(a) * inv(b) : f[a - 1]! + inv(b)),
      [eq("f(" + (form ? inv(a) : a) + ")", form ? a : f[a - 1]!)],
      [eq("f(" + inv(b) + ")", b)],
    );
  },
});
