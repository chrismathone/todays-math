import { E, at, eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  grid,
  spread,
  nonzero,
  expr,
  signed,
  wrap,
  tex,
  ratio,
  bounded,
  read,
} from "./kit";

type Args = [a: number, b: number, c: number, k: number];
const branches = ["두 입력이 모두 음수", "두 입력의 부호가 다름"];
function solve(a: number, b: number, c: number, k: number) {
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
  why: "같은 수를 넣어도 절댓값을 취하는 차례에 따라 부호를 바꿀 수가 달라진다.",
  concepts: [1],
  pre: [],
  bundle: "순서와 대입",
  prompt:
    "두 함수 $f(x)=@$, $g(x)=@$에 대하여 $(f\\circ g)(@)-(g\\circ f)(@)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "기울기의 절댓값은 2 또는 3, 상수항과 입력의 절댓값은 1 이상 6 이하이다.",
    when: "절댓값을 빼거나 순서를 바꾼 결과, 안쪽 값만 쓴 결과가 모두 답과 다르다.",
    branch: branches.join(" / "),
    load: "두 번씩 대입하고 뺀다.",
    each: () =>
      spread(
        grid([-3, -2, 2, 3], nonzero(6), nonzero(6), nonzero(6)),
        "합성 차",
      ),
    test: (...args) => {
      const [a, b, c, k] = args;
      const { u, v, p, q, answer, errors } = solve(...args);
      if (k > 0 || u === 0 || [u, v, p, q].includes(0) || !Number.isInteger(a))
        return "절댓값의 부호 또는 중간값";
      if (errors.slice(7, 9).includes(answer) && u > 0) return "첫 절댓값 생략";
      return bounded(answer, u > 0 ? errors.filter((_, i) => i !== 9) : errors);
    },
    same: (a, b, c, k) => [
      "합성차:" + Math.abs(a) + ":" + ratio(b, c, k),
      "합성차의 입력:" + ratio(k, a * k + b, c),
    ],
    twin: (...g) => g.join("|"),
    count: 8,
    drop: (...g) => tex(-solve(...g).answer),
  },
  make(a, b, c, k) {
    const { u, v, p, q, answer } = solve(a, b, c, k);
    return {
      branch: branches[Number(u > 0)]!,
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
    const m = /^\|x\|([+-]\d+)$/.exec(g!);
    need(!!m, "절댓값 식");
    const outer = (v: number) => Math.abs(v) + Number(m![1]);
    const a = read(x!),
      b = read(y!);
    need(a === b, "두 입력이 다릅니다.");
    const u = at(E(f!), "x", b),
      v = outer(a);
    return res(
      n(at(E(f!), "x", v) - outer(u)),
      [eq("f(" + b + ")", u)],
      [eq("g(" + a + ")", v)],
    );
  },
});
