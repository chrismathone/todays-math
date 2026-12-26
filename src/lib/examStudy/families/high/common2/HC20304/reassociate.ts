import { E, at, eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { expr, grid, spread, nonzero, read, ratio, bounded, tex } from "./kit";
type A = [
  side: number,
  a: number,
  b: number,
  c: number,
  d: number,
  x: number,
  z: number,
];
const branches = ["안쪽부터 묶기", "바깥쪽부터 묶기"];
function solve(
  side: number,
  a: number,
  b: number,
  c: number,
  d: number,
  x: number,
  z: number,
) {
  const v = a * x + b,
    w = c * z + d;
  return {
    v,
    w,
    answer: w,
    errors: [
      v,
      x,
      z,
      c * v + d,
      c * x + d,
      a * z + b,
      v * z,
      c * z - d,
      c * z,
      d * z + c,
    ],
  };
}
const names = ["f", "h"];
const pairs = ["g\\circ h", "f\\circ g"];
const prompts = names.map(
  (name, i) =>
    "실수 전체의 집합에서 실수 전체의 집합으로의 세 함수 $f$, $g$, $h$에 대하여 $(" +
    pairs[i] +
    ")(x)=@$, $(" +
    pairs[1 - i] +
    ")(x)=@$, $" +
    names[1 - i] +
    "(@)=@$이다. $" +
    name +
    "(@)$의 값을 합성함수의 결합법칙을 이용하여 구하는 과정을 서술하시오.",
);
const input = [-3, -2, 2, 3];
export const reassociate = spec<A>({
  key: "reassociate-function-values",
  title: "세 함수의 결합법칙으로 구하는 함숫값",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "주어진 합성식에서 목표 입력을 얻고 함수의 차례를 유지하여 묶는 위치만 바꾼다.",
  why: "세 함수 각각의 식을 알 수 없어도 두 합성을 서로 다른 위치에서 쓰면 구하려는 값이 정해진다.",
  concepts: [1, 3],
  pre: [],
  bundle: "순서와 대입",
  prompt: prompts,
  args: [],
  more: {
    domain:
      "기울기의 절댓값은 2 또는 3, 상수항과 입력의 절댓값은 1부터 5까지이다.",
    when: "짝을 바꾸면서 함수의 차례까지 바꾼 대입이나 안쪽을 생략한 대입의 결과가 정답과 다르다.",
    branch: branches.join(" / "),
    load: "일차방정식 하나와 일차식의 값 한 번",
    each: () =>
      spread(
        grid(
          [0, 1],
          input,
          nonzero(4),
          input,
          nonzero(5),
          nonzero(4),
          nonzero(5),
        ),
        "결합",
      ).slice(0, 500),
    test: (...g) => {
      const { v, answer, errors } = solve(...g);
      if (
        !v ||
        Math.abs(v) > 12 ||
        v === -g[5] ||
        g[5] === g[6] ||
        g[5] === -g[6] ||
        Math.abs(g[1]) === Math.abs(g[3]) ||
        g[1] * g[6] + g[2] === g[6]
      )
        return "같은 자리";
      return bounded(answer, errors);
    },
    same: (_i, a, b, c, d, x, z) => [
      "세함수:" +
        Math.abs(a) +
        ":" +
        Math.abs(c) +
        ":" +
        ratio(b, a * x, d, c * z),
    ],
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (...g) => tex(solve(...g).errors[3]!),
    audit: (...args) => {
      const [i, a, b, c, d, x, z] = args;
      const { v, answer, errors } = solve(...args);
      if ((v - b) / a !== x || c * z + d !== answer || errors.includes(answer))
        return "결합과 실수의 셈";
      if (i !== 0 && i !== 1) return "짝을 정하는 방향";
      return false;
    },
  },
  make(...g) {
    const [i, a, b, c, d, x, z] = g;
    const { v, w, errors } = solve(...g),
      name = names[i]!,
      other = names[1 - i]!,
      pair = pairs[i]!,
      second = pairs[1 - i]!;
    const L = "f\\circ(g\\circ h)",
      R = "(f\\circ g)\\circ h";
    const fact = "(" + pair + ")(" + x + ")";
    return {
      branch: branches[i]!,
      form: i,
      slots: [expr(a, b), expr(c, d), x, z, v],
      answer: tex(w),
      answerError:
        "마지막에 $" +
        second +
        "$의 상수항을 빼고 $" +
        errors[8] +
        "$로 답하였다.",
      steps: [
        "$" + name + "$의 입력 $" + v + "$을 합성함수의 값으로 나타낸다.",
        [
          "$" +
            expr(a, b) +
            "=" +
            v +
            "$을 풀면 $x=" +
            x +
            "$이므로 $" +
            fact +
            "=" +
            v +
            "$이다.",
          "입력에 대한 방정식을 세웠으나 풀지 못했다.",
          "주어진 $" + other + "(" + x + ")$의 입력을 직접 넣어 확인해도 된다.",
          "$" + fact + "$의 값으로 $" + x + "$을 그대로 썼다.",
          undefined,
          { evidence: "합성값을 만드는 입력" },
        ],
        "$(" +
          L +
          ")(x)=f(g(h(x)))=(" +
          R +
          ")(x)$이므로 차례를 유지한 채 묶는 위치를 바꿀 수 있다.",
        [
          "$" +
            fact +
            "=" +
            v +
            "$에서 $" +
            name +
            "(" +
            v +
            ")=(" +
            (i ? R : L) +
            ")(" +
            x +
            ")=(" +
            (i ? L : R) +
            ")(" +
            x +
            ")$이다.",
          "세 함수를 차례대로 썼으나 주어진 다른 합성으로 묶지 못했다.",
          "괄호를 풀어 $f(g(h(" +
            x +
            ")))$로 연결해도 된다. 앞 실수는 다시 깎지 않는다.",
          "함수의 차례를 바꾸어 $(" +
            second +
            ")(" +
            v +
            ")=" +
            errors[3] +
            "$을 구했다.",
          undefined,
          { evidence: "함수의 차례와 묶는 위치" },
        ],
        [
          "$" +
            other +
            "(" +
            x +
            ")=" +
            z +
            "$이므로 $" +
            name +
            "(" +
            v +
            ")=(" +
            second +
            ")(" +
            z +
            ")=" +
            w +
            "$이다.",
          "넣을 값은 찾았으나 대입이나 계산이 틀렸다.",
          "앞에서 구한 값을 일관되게 사용하면 이 기준은 만점이다.",
          "안쪽 함수를 생략하여 $(" +
            second +
            ")(" +
            x +
            ")=" +
            errors[4] +
            "$을 구했다.",
          undefined,
          { evidence: "주어진 함숫값의 대입" },
        ],
        "따라서 구하는 값은 $" + w + "$이다.",
      ],
    };
  },
  check([l, r, x, z, v], form) {
    const y = at(E(l!), "x", read(x!));
    need(y === read(v!), "목표 입력");
    const answer = at(E(r!), "x", read(z!));
    return res(
      n(answer),
      [eq("x", read(x!))],
      [eq("(" + pairs[form] + ")(" + x + ")", y)],
      [eq(names[1 - form] + "(" + x + ")", read(z!))],
    );
  },
});
