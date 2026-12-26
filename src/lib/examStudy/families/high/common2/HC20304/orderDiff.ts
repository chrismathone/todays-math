import { E, at, eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { expr, signed, wrap, tex, ratio, bounded, read } from "./kit";

type Args = [a: number, b: number, c: number, k: number];
const branches = ["일차식과 절댓값", "다른 식과 부호 판정"];
const pinned: Args[] = [
  [3, -1, -3, -2],
  [0, 1, 1, 2],
  [3, 4, 1, -3],
  [0, 2, 1, -2],
  [3, 6, -2, -5],
  [0, 3, 1, -4],
];
function solve(a: number, b: number, c: number, k: number) {
  if (!a) {
    const f = (x: number) =>
      b === 1 ? x * x - 3 * x : b === 2 ? Math.abs(2 * x - 3) : Math.abs(x + 2);
    const g = (x: number) =>
      b === 1 ? -2 * x + 1 : b === 2 ? x * x + x - 9 : Math.abs(2 * x - 9);
    const s = f(k),
      v = g(k),
      p = f(v),
      q = g(s);
    return {
      u: s,
      v,
      p,
      q,
      answer: p - q,
      errors: [
        q - p,
        v - s,
        s - v,
        v - q,
        p - s,
        0,
        p,
        q,
        ...(b === 2
          ? [2 * v - 3 - q, p - g(2 * k - 3), 2 * v - 3 - g(2 * k - 3)]
          : b === 3
            ? [
                p - 2 * s + 9,
                f(2 * k - 9) - q,
                p - g(k + 2),
                f(2 * k - 9) - 2 * (k + 2) + 9,
              ]
            : [v * v - q, p - g(k * k)]),
      ],
    };
  }
  const f = (x: number) => a * x + b;
  const g = (x: number) => Math.abs(x) + c;
  const u = f(k),
    v = g(k),
    p = f(v),
    q = g(u);
  return {
    u,
    v,
    p,
    q,
    answer: p - q,
    errors: [
      q - p,
      u - v,
      v - u,
      p,
      q,
      u,
      v,
      f(k + c) - u - c,
      f(k + c) - q,
      p - u - c,
      p - Math.abs(u + c),
      a * Math.abs(k + c) - q + b,
    ],
  };
}
export const orderDiff = spec<Args>({
  key: "difference-of-compositions",
  title: "합성 순서에 따른 함숫값의 차",
  format: "단답형",
  difficulty: "기본",
  ability: "calculation",
  plan: "두 순서에서 각각 오른쪽 함수의 값을 먼저 구하고 왼쪽 함수에 넣어 차를 구한다.",
  why: "입력과 첫 함숫값의 부호를 확인한 뒤 두 합성을 주어진 순서대로 빼야 한다.",
  concepts: [1],
  pre: [],
  bundle: "순서와 대입",
  prompt:
    "두 함수 $f(x)=@$, $g(x)=@$에 대하여 $(f\\circ g)(@)-(g\\circ f)(@)$의 값을 구하시오.",
  args: [],
  more: {
    domain: "일차식과 절댓값 또는 이차식과 절댓값을 서로 다른 차례로 적용한다.",
    when: "절댓값을 빼거나 순서를 바꾼 결과, 안쪽 값만 쓴 결과가 모두 답과 다르다.",
    branch: branches.join(" / "),
    load: "두 번씩 대입하고 뺀다.",
    each: () => pinned,
    test: (...args) => {
      const [a, b, c, k] = args;
      const { u, v, p, q, answer, errors } = solve(...args);
      if ((a && u >= 0) || !v || !p || !q) return "절댓값을 빠뜨리기";
      return bounded(answer, errors);
    },
    same: (a, b, c, k) => [
      "합성차:" + Math.abs(a) + ":" + ratio(b, c, k),
      "합성차의 입력:" + ratio(k, a * k + b, c),
    ],
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (...g) => tex(-solve(...g).answer),
  },
  make(a, b, c, k) {
    const { u, v, p, q, answer } = solve(a, b, c, k);
    if (!a) {
      const [f, g] = [
        ["x^2-3x", "-2x+1"],
        ["|2x-3|", "x^2+x-9"],
        ["|x+2|", "|2x-9|"],
      ][b - 1]!;
      const putF = (x: number) =>
        b === 1
          ? wrap(x) + "^2-3\\times " + wrap(x)
          : b === 2
            ? "|" + (2 * x - 3) + "|"
            : "|" + (x + 2) + "|";
      const putG = (x: number) =>
        b === 1
          ? "-2\\times " + wrap(x) + "+1"
          : b === 2
            ? wrap(x) + "^2" + signed(x) + "-9"
            : "|" + (2 * x - 9) + "|";
      return {
        branch: branches[1]!,
        slots: [f!, g!, k, k],
        answer: tex(answer),
        steps: [
          "$g(" +
            k +
            ")=" +
            putG(k) +
            "=" +
            v +
            "$이므로 $(f\\circ g)(" +
            k +
            ")=f(" +
            v +
            ")=" +
            putF(v) +
            "=" +
            p +
            "$이다.",
          "$f(" +
            k +
            ")=" +
            putF(k) +
            "=" +
            u +
            "$이므로 $(g\\circ f)(" +
            k +
            ")=g(" +
            u +
            ")=" +
            putG(u) +
            "=" +
            q +
            "$이다.",
          "따라서 구하는 값은 $" + p + "-" + wrap(q) + "=" + answer + "$이다.",
        ],
      };
    }
    return {
      branch: branches[0]!,
      slots: [expr(a, b), "|x|" + signed(c), k, k],
      answer: tex(answer),
      steps: [
        "$(f\\circ g)(x)=f(g(x))$에서는 $g$의 값을 먼저 구한다.",
        "$g(" +
          k +
          ")=|" +
          k +
          "|" +
          signed(c) +
          "=" +
          v +
          "$이므로 $(f\\circ g)(" +
          k +
          ")=f(" +
          v +
          ")=" +
          a +
          "\\times " +
          wrap(v) +
          signed(b) +
          "=" +
          p +
          "$이다.",
        "$f(" +
          k +
          ")=" +
          a +
          "\\times " +
          wrap(k) +
          signed(b) +
          "=" +
          u +
          "$이므로 $(g\\circ f)(" +
          k +
          ")=g(" +
          u +
          ")=|" +
          u +
          "|" +
          signed(c) +
          "=" +
          q +
          "$이다.",
        "따라서 구하는 값은 $" + p + "-" + wrap(q) + "=" + answer + "$이다.",
      ],
    };
  },
  check([f, g, x, y]) {
    const evalSlot = (text: string, k: number) => {
      const abs = /^\|([^|]+)\|(.*)$/.exec(text);
      return abs
        ? Math.abs(at(E(abs[1]!), "x", k)) + Number(abs[2] || 0)
        : at(E(text), "x", k);
    };
    const a = read(x!),
      b = read(y!);
    need(a === b, "두 입력이 다릅니다.");
    const u = evalSlot(f!, b),
      v = evalSlot(g!, a);
    return res(
      n(evalSlot(f!, v) - evalSlot(g!, u)),
      [eq("f(" + b + ")", u)],
      [eq("g(" + a + ")", v)],
    );
  },
});
