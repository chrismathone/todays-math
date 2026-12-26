import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { conclusionRule } from "../HC20304/conclusionRule";
import { signed, wrong, tex, read, ratio, grid, spread, nonzero } from "./kit";
type A = [i: number, h: number, k: number, x: number, y: number];
const branches = ["옮긴 함수를 뒤집기", "뒤집은 함수를 옮기기"];
const intro =
  "실수 전체의 집합에서 자기 자신으로의 일대일대응을 $f$라 하자. $y=f(x)$의 그래프를 $x$축의 방향으로 $@$, $y$축의 방향으로 $@$만큼 평행이동한 그래프를 $y=g(x)$라 하자. $y=f^{-1}(x)$의 그래프를 같은 방향으로 각각 같은 양만큼 평행이동한 그래프를 $y=h(x)$라 하자. ";
const prompts = [
  intro + "$g^{-1}(@)=@$일 때, $h(@)$의 값을 구하는 과정을 서술하시오.",
  intro +
    "$h(@)=@$이고 $g^{-1}(a)=@$일 때, $a$의 값을 구하는 과정을 서술하시오.",
];
function solve(i: number, h: number, k: number, x: number, y: number) {
  const a = y + h,
    b = x + k,
    r = x + h,
    s = y + k;
  const answer = i ? s : b,
    base = i ? a : r;
  return {
    a,
    b,
    r,
    s,
    answer,
    errors: [
      base,
      base + h,
      base + k,
      base - h,
      base - k,
      base + h + k,
      base - h - k,
      base + h - k,
      base + 2 * k,
      i ? r : s,
      i ? b : a,
      i ? r + h - k : s + k - h,
      -answer,
    ],
  };
}
export const shiftOrder = spec<A>({
  key: "compare-order-of-shift-and-inversion",
  title: "역함수를 구하는 순서와 평행이동",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "주어진 점의 이동을 되돌려 원래 대응을 얻고 다른 순서로 옮긴 그래프의 대응을 구한다.",
  why: "같은 두 이동량이 뒤집는 시점에 따라 서로 다른 좌표에 더해진다. 마지막에는 대응의 방향을 다시 확인해야 한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "대응점",
  prompt: prompts,
  args: [],
  more: {
    domain: "절댓값 6 이하의 서로 다른 좌표와 두 이동량",
    when: "두 이동을 맞바꾸거나 부호를 틀리거나 역함수를 생략한 결과가 서로 구별된다.",
    branch: branches.join(" / "),
    load: "입출력 교환과 평행이동 두 차례",
    each: () =>
      spread(
        grid([0, 1], nonzero(5), nonzero(5), nonzero(6), nonzero(6)),
        "차례",
      ).slice(0, 1800),
    test: (...g) => {
      const [i, h, k, x, y] = g,
        { a, b, r, s, answer, errors } = solve(...g);
      if (
        new Set([h, k, x, y].map(Math.abs)).size < 4 ||
        new Set([a, b, r, s].map(Math.abs)).size < 4 ||
        [a, b, r, s].includes(0) ||
        [h, k, x, y].map(Math.abs).includes(Math.abs(answer)) ||
        Math.abs(answer) > 12
      )
        return "겹치는 좌표";
      return wrong(answer, errors);
    },
    same: (i, h, k, x, y) => ["차례:" + i + ":" + ratio(h, k, x, y)],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(solve(...g).errors[0]!),
    audit: (...g) => {
      const [i, h, k, x, y] = g,
        { a, b, r, s, answer, errors } = solve(...g);
      const fine = [2, -3].every((m) => {
        const f = (t: number) => m * (t - x) + y;
        const G = (t: number) => f(t - h) + k;
        const H = (t: number) => x + (t - h - y) / m + k;
        return i
          ? H(a) === b && G(r) === answer
          : G(r) === s && H(s + h - k) === answer;
      });
      return !fine || wrong(answer, errors) ? "두 함수의 검산" : "";
    },
  },
  make(...g) {
    const [i, h, k, x, y] = g,
      { a, b, r, s, answer } = solve(...g);
    return {
      form: i,
      branch: branches[i]!,
      slots: [h, k, i ? a : s, i ? b : r, i ? r : a],
      answer: tex(answer),
      answerError: "다른 좌표의 값을 답으로 썼다. " + conclusionRule,
      steps: [
        "두 그래프에서 가로와 세로로 옮긴 양을 각각 되돌린다.",
        [
          i
            ? "$h(" +
              a +
              ")=" +
              b +
              "$이므로 $f^{-1}(" +
              a +
              signed(-h) +
              ")=" +
              b +
              signed(-k) +
              "$이다. 따라서 $f^{-1}(" +
              y +
              ")=" +
              x +
              "$이다."
            : "$g^{-1}(" +
              s +
              ")=" +
              r +
              "$이므로 $g(" +
              r +
              ")=" +
              s +
              "$이다.",
          "주어진 점을 찾았으나 원래 대응으로 바꾸지 못했다.",
          "점의 이동을 화살표로 나타내도 된다.",
          "대칭과 평행이동의 순서를 바꾸었다.",
          undefined,
          { evidence: "주어진 그래프의 대응" },
        ],
        [
          i
            ? "그러므로 $f(" + x + ")=" + y + "$이다."
            : "$g(x)=f(x" +
              signed(-h) +
              ")" +
              signed(k) +
              "$이므로 $f(" +
              r +
              signed(-h) +
              ")=" +
              s +
              signed(-k) +
              "$이다. 따라서 $f(" +
              x +
              ")=" +
              y +
              "$이다.",
          "원래 함수의 한쪽 좌표만 맞게 구했다.",
          "역함수의 대응으로만 나타내도 된다.",
          "입력과 출력을 바꾸지 않았다.",
          undefined,
          { evidence: "원래 함수의 대응" },
        ],
        [
          i
            ? "$g(" +
              r +
              ")=f(" +
              x +
              ")" +
              signed(k) +
              "=" +
              s +
              "$이므로 $g^{-1}(" +
              s +
              ")=" +
              r +
              "$이다. 역함수도 일대일대응이므로 $a=" +
              s +
              "$이다."
            : "$f^{-1}(" +
              y +
              ")=" +
              x +
              "$이므로 두 좌표에 이동량을 더하면 $h(" +
              a +
              ")=" +
              b +
              "$이다.",
          "이동한 좌표를 하나만 바르게 구했다.",
          "두 이동을 합쳐도 각 방향의 근거가 있으면 만점이다. 대입식이 바르면 계산 실수와 따로 본다.",
          "두 축의 이동량을 맞바꾸었다.",
          undefined,
          { evidence: "나중 그래프의 대응" },
        ],
        "따라서 구하는 값은 $" + answer + "$이다.",
      ],
    };
  },
  check(slots, i) {
    const [h, k, p, q, r] = slots.map(read) as [
      number,
      number,
      number,
      number,
      number,
    ];
    const x = i ? q - k : q - h,
      y = i ? p - h : p - k;
    need(i ? r === x + h : r === y + h, "대응이 정해지는 입력");
    return res(
      n(i ? y + k : x + k),
      [eq(i ? "h(" + p + ")" : "g(" + q + ")", i ? q : p)],
      [eq("f(" + x + ")", y)],
      [eq(i ? "g(" + r + ")" : "h(" + r + ")", i ? y + k : x + k)],
    );
  },
});
