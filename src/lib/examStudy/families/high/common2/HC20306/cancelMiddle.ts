import { conclusionRule } from "../HC20304/conclusionRule";
import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { E, at } from "../../check";
import {
  expr,
  spread,
  span,
  nonzero,
  read,
  grid,
  tex,
  wrong,
  ratio,
} from "./kit";
type A = [i: number, a: number, b: number, c: number, d: number, k: number];
const branches = ["바깥 두 함수의 합성 식", "바깥 두 함수의 합성의 역함수 식"];
const prompts = ["(f\\circ g)", "(f\\circ g)^{-1}"].map(
  (pair) =>
    "실수 전체의 집합에서 실수 전체의 집합으로의 세 일대일대응 $f$, $g$, $h$에 대하여 $" +
    pair +
    "(x)=@$, $(g^{-1}\\circ h)(x)=@$이다. $(f\\circ h)(@)$의 값을 구하는 과정을 서술하시오.",
);
function solve(
  i: number,
  a: number,
  b: number,
  c: number,
  d: number,
  k: number,
) {
  const u = c * k + d;
  const last = (z: number) => (i ? (z - b) / a : a * z + b);
  return {
    u,
    answer: last(u),
    errors: [
      last(c * k - d),
      last(c * k),
      last(k),
      u,
      i ? a * u + b : (u - b) / a,
      i ? u - b : a * u,
      last(c * (a * k + b) + d),
      last(c + k + d),
      i ? (c * (k - b)) / a + d : c * (a * k + b) + d,
    ],
  };
}
export const cancelMiddle = spec<A>({
  key: "cancel-middle-function",
  title: "중간 대응을 지워 얻는 두 함수의 합성값",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "안쪽의 합성값을 먼저 구하여 원래 함수의 대응으로 고친 다음 바깥 두 함수의 묶음을 사용한다.",
  why: "중간 대응을 이어 붙인 후 합성 자체를 주었는지 합성의 역함수를 주었는지에 따라 마지막 계산이 달라진다.",
  concepts: [4, 5],
  pre: [],
  bundle: "항등 성질",
  prompt: prompts,
  args: [],
  more: {
    domain:
      "일차식의 기울기의 절댓값은 2 또는 3이고 입력과 상수항은 0이 아닌 정수이다.",
    when: "상수항의 부호를 바꾸거나 바깥 합성의 방향을 바꾸면 답이 다르다.",
    branch: branches.join(" / "),
    load: "일차식에 대입하거나 일차방정식 한 개를 푼다.",
    each: () =>
      spread(
        grid(
          [0, 1],
          [-3, -2, 2, 3],
          nonzero(5),
          [-3, -2, 2, 3],
          nonzero(6),
          nonzero(5),
        ),
        "가운데",
      ).slice(0, 650),
    test: (...g) => {
      const { u, answer, errors } = solve(...g);
      if (
        !u ||
        Math.abs(u) > 16 ||
        !Number.isInteger(answer) ||
        Math.abs(answer) > 50 ||
        !answer ||
        Math.abs(g[1]) === Math.abs(g[3])
      )
        return "입력과 계산";
      return wrong(answer, errors);
    },
    same: (_i, a, b, c, d, k) => [
      "중간대응:" + ratio(c * k, d, b) + ":" + Math.abs(a),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(solve(...g).errors[3]!),
    audit: (...args) => {
      const [i, a, b, c, d, k] = args;
      const { u, answer, errors } = solve(...args);
      return (i ? a * answer + b !== u : answer !== a * u + b) ||
        wrong(answer, errors) ||
        errors[0] !== solve(i, a, b, c, -d, k).answer ||
        errors[2] !== (i ? (k - b) / a : a * k + b)
        ? "풀이 대조"
        : "";
    },
  },
  make(...g) {
    const [i, a, b, c, d, k] = g;
    const { u, answer } = solve(...g);
    const fg = "(f\\circ g)",
      gh = "(g^{-1}\\circ h)";
    return {
      form: i,
      branch: branches[i]!,
      slots: [expr(a, b), expr(c, d), k],
      answer: tex(answer),
      answerError:
        "앞에서 얻은 $" + u + "$을 그대로 답하였다. " + conclusionRule,
      steps: [
        "$h(" +
          k +
          ")$를 $g$의 함숫값으로 나타낸다. $g$가 실수 전체의 집합에서 자기 자신으로의 일대일대응이므로 $g(g^{-1}(y))=y$이다.",
        [
          "$" +
            gh +
            "(" +
            k +
            ")=" +
            u +
            "$이므로 $g^{-1}(h(" +
            k +
            "))=" +
            u +
            "$이다.",
          "합성 순서를 바르게 썼으나 대입값이 틀렸다.",
          "주어진 식을 먼저 $h(x)=g(" + expr(c, d) + ")$로 바꾸어도 된다.",
          "상수항의 부호를 바꾸어 $" +
            gh +
            "(" +
            k +
            ")=" +
            (u - 2 * d) +
            "$을 얻었다.",
          undefined,
          { evidence: "첫 대입" },
        ],
        [
          "$g^{-1}(h(" +
            k +
            "))=" +
            u +
            "$이고 $g$가 일대일대응이므로 $h(" +
            k +
            ")=g(" +
            u +
            ")$이고 $f(h(" +
            k +
            "))=" +
            fg +
            "(" +
            u +
            ")$이다.",
          "$h(" + k + ")$를 $g$의 값으로 고쳤으나 $f$와 연결하지 못했다.",
          "$" +
            fg +
            "\\circ(g^{-1}\\circ h)=f\\circ h$를 써도 된다. 앞의 오류는 다시 깎지 않는다.",
          "안쪽을 생략하고 $" + fg + "(" + k + ")$를 구하였다.",
          undefined,
          { evidence: "중간값의 대응" },
        ],
        [
          i
            ? "$" +
              fg +
              "(" +
              u +
              ")=t$라 하면 $" +
              fg +
              "^{-1}(t)=" +
              u +
              "$이므로 $" +
              expr(a, b).replace("x", "t") +
              "=" +
              u +
              "$에서 $t=" +
              answer +
              "$이다."
            : "$" +
              fg +
              "(x)=" +
              expr(a, b) +
              "$에 $x=" +
              u +
              "$을 넣으면 $" +
              fg +
              "(" +
              u +
              ")=" +
              answer +
              "$이다.",
          "마지막 식은 옳으나 계산을 마치지 못했다.",
          "합성식을 문자로 먼저 정리한 뒤 대입해도 된다. 대입식이 바르면 계산 실수와 따로 본다.",
          i ? "역함수 식을 그대로 적용하였다." : "상수항을 빼먹었다.",
          undefined,
          { evidence: "바깥 합성의 계산" },
        ],
        "따라서 $(f\\circ h)(" + k + ")=" + answer + "$이다.",
      ],
    };
  },
  check([A, B, k], i) {
    const u = at(E(B!), "x", read(k!)),
      f = E(A!);
    const ans = i
      ? span(-60, 60).filter((x) => at(f, "x", x) === u)
      : [at(f, "x", u)];
    need(ans.length === 1, "답 하나");
    return res(
      n(ans[0]!),
      [eq("(g^{-1}\\circ h)(" + k + ")", u)],
      [eq("g^{-1}(h(" + k + "))", u)],
      [eq(i ? "t" : "(f\\circ g)(" + u + ")", ans[0]!)],
    );
  },
});
