import { eq, res, need } from "../../check";
import { spec } from "../../spec";
import { at, E, range } from "../../check";
import { conclusionRule } from "../HC20304/conclusionRule";
import {
  expr,
  sequence,
  quad,
  factor,
  term,
  signed,
  ratio,
  spread,
  grid,
  nonzero,
} from "./kit";
type A = [i: number, p: number, u: number, v: number, s: number, d: number];
const branches = ["한 분수의 공통인수", "나눗셈에서 없어진 두 조건"];
const first =
  "다음 방정식의 실수해가 존재하지 않도록 하는 실수 $a$의 값을 모두 구하는 과정을 서술하시오.\n\n$\\dfrac{@}{@}";
const prompts = [
  first + "=a$",
  first.replace("다음 방정식", "다음과 같이 나눗셈을 포함한 방정식") +
    "\\div\\dfrac{@}{@}=a$",
];
function calc(
  i: number,
  p: number,
  u: number,
  v: number,
  s: number,
  d: number,
) {
  const val = (t: number) => s + d / (t - p);
  const us = val(u),
    vs = val(v);
  const bad = [u, ...(i ? [v] : [])];
  const answers = [s, us, ...(i ? [vs] : [])];
  const errors = [
    sequence([s]),
    sequence(answers.slice(1)),
    sequence(bad),
    sequence([s, ...bad]),
    sequence(answers.map((z) => -z)),
    sequence([s, s - d / (u - p)]),
    sequence([s, s + (u - p) / d]),
    ...(!i
      ? []
      : [
          sequence([s, us]),
          sequence([s, vs]),
          sequence([s, s - d / (u - p), s - d / (v - p)]),
        ]),
  ];
  return { us, vs, bad, answers, answer: sequence(answers), errors };
}
export const noParameter = spec<A>({
  key: "no-real-input-after-cancellation",
  title: "원래 식의 제한 때문에 해가 없는 경우",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "원래 식이 정의되지 않는 입력을 표시하고 약분한 방정식에서 일차항이 없어지거나 해가 제외된 수가 되는 경우를 나눈다.",
  why: "약분으로 보이지 않는 입력도 챙기고 일차식이 상수식으로 바뀌는 경우까지 확인한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "원래 식의 제한",
  prompt: prompts,
  args: [],
  more: {
    domain: "제외할 입력은 절댓값 6 이하의 정수이고 몫은 영이 아닌 정수이다.",
    when: "일차항 소거와 금지값에 의한 탈락이 각각 다른 수를 낸다.",
    branch: branches.join(" / "),
    load: "인수분해와 일차방정식의 경우 구분",
    each: () =>
      spread(
        grid(
          [0, 1],
          [-3, -2, 2, 3],
          [-5, -4, -1, 1, 4, 5],
          [-4, -1, 1, 4],
          [2, 3, -2, -3],
          [-12, -10, -8, -6, 6, 8, 10, 12],
        ),
        "없는해",
      ).slice(0, 2300),
    test: (...g) => {
      const [i, p, u, v, s, d] = g,
        { answers, answer, errors } = calc(...g);
      if (
        new Set([p, u, v].map(Math.abs)).size < 3 ||
        s * p === d ||
        d + s * (u - p) === 0 ||
        d + s * (v - p) === 0 ||
        Math.abs(s * u * s) > 45 ||
        Math.abs(u * (d - s * p)) > 36 ||
        s * (u + p) === d ||
        answers.some(
          (x) =>
            !Number.isInteger(x) ||
            Math.abs(x) > 13 ||
            [u, p, ...(i ? [v] : [])].includes(x),
        ) ||
        Math.abs(u - p) === 1
      )
        return "사라진 입력";
      return errors.includes(answer) ? "조건 생략" : "";
    },
    same: (i, p, u, v, s, d) => [
      "해없음:" + i + ":" + ratio(u - p, i ? v - p : p, s, d),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => calc(...g).errors[1]!,
    audit: (...g) => {
      const [i, p, u, v, s, d] = g,
        { answers, errors, answer } = calc(...g);
      const ban = [p, u, ...(i ? [v] : [])];
      const valid = answers.every((a) =>
        a === s ? d !== 0 : ban.includes((d - s * p + a * p) / (a - s)),
      );
      return !valid ||
        new Set(answers).size !== answers.length ||
        errors.includes(answer)
        ? "제외값의 원상"
        : "";
    },
  },
  make(...g) {
    const [i, p, u, v, s, d] = g,
      { us, vs, answer } = calc(...g);
    const r = d - s * p,
      F = expr(s, r - s * u, -u * r),
      G = quad(p, i ? v : u);
    const names = i ? [p, v, u] : [p, u];
    const forbidden = names.map((x) => "$x=" + x + "$").join(", ");
    const substitute = (x: number, y: number) =>
      "$x=" + x + "$가 되려면 $a=" + y + "$";
    return {
      form: i,
      branch: branches[i]!,
      slots: [F, G, ...(i ? [term(u), term(v)] : [])],
      answer,
      answerError: "후보 일부만 썼다. " + conclusionRule,
      steps: [
        [
          "분모는 $" +
            factor(p) +
            factor(i ? v : u) +
            "$이다. " +
            (i ? "나누는 식도 정의되고 그 값이 $0$이 아니어야 한다. " : "") +
            "따라서 " +
            forbidden +
            "는 제외한다.",
          i
            ? "원래 제외값 세 개 중 한두 개만 근거와 함께 찾았다."
            : "분모가 영인 값 중 하나만 찾았다.",
          "정의되지 않는 값을 마지막에 대조해도 된다.",
          "약분한 뒤의 분모만 확인했다.",
          undefined,
          { evidence: "원래 식의 모든 제한" },
        ],
        "$" +
          F +
          "=" +
          factor(u) +
          "(" +
          expr(s, r) +
          ")$이다. " +
          (i ? "역수를 곱한 뒤 " : "") +
          "약분하면 $\\dfrac{" +
          expr(s, r) +
          "}{" +
          term(p) +
          "}=a$이다.",
        [
          "$" +
            expr(s, r) +
            "=a" +
            factor(p) +
            "$에서 $(a" +
            signed(-s) +
            ")" +
            factor(p) +
            "=" +
            d +
            "$이다. $a=" +
            s +
            "$이면 좌변은 $0$이고 우변은 $0$이 아니므로 해가 없다.",
          "일차식으로 고쳤으나 $x$의 계수가 $0$인 경우를 확인하지 않았다.",
          "몫과 나머지로 분리해도 된다.",
          "$x$의 계수가 $0$일 때 모든 실수가 해라고 보았다.",
          undefined,
          { evidence: "$x$의 계수가 사라질 조건" },
        ],
        "$a\\ne " +
          s +
          "$이면 제외 조건을 적용하기 전의 일차방정식에서 후보가 하나 나온다. 우변이 $0$이 아니므로 $x=" +
          p +
          "$는 해가 될 수 없다.",
        [
          substitute(u, us) +
            (i ? "이고 " + substitute(v, vs) + "이다." : "이다.") +
            " 이때에는 유일한 후보가 원래 식에서 제외된다. 위에서 구한 $a$를 모두 제외하면 유일한 후보가 원래 식의 조건을 만족한다.",
          i
            ? "두 대응 중 하나만 구했거나 두 대입식까지만 맞았다."
            : "제외할 입력을 찾았으나 대응하는 상수 $a$의 값을 계산하지 못했다.",
          "원래 제한을 끝에 확인해도 된다. 대입식이 옳으면 계산 실수와 따로 본다.",
          "제외할 입력 자체를 상수 $a$의 값으로 보았다.",
          undefined,
          { evidence: "제외된 입력과 상수 $a$의 대응" },
        ],
        "따라서 구하는 $a$의 값은 " + answer + "이다.",
      ],
    };
  },
  check(slots, i) {
    const [F, G, H, J] = slots.map(E);
    const num = (x: number) => at(F!, "x", x) * (i ? at(J!, "x", x) : 1);
    const den = (x: number) => at(G!, "x", x) * (i ? at(H!, "x", x) : 1);
    const banned = range(-12, 12).filter(
      (x) => den(x) === 0 || (i && at(J!, "x", x) === 0),
    );
    const common = banned.filter((x) => num(x) === 0);
    need(
      common.length === (i ? 2 : 1) && banned.length === common.length + 1,
      "금지 입력과 공통인수",
    );
    const ys = range(14, 17).map((x) => {
      const product = common.reduce((a, b) => a * (x - b), 1);
      return [num(x) / product, den(x) / product];
    });
    const slope = ys[1]![0]! - ys[0]![0]!,
      delta = ys[1]![1]! - ys[0]![1]!;
    const value = (x: number) => [
      ys[0]![0]! + slope * (x - 14),
      ys[0]![1]! + delta * (x - 14),
    ];
    need(
      delta !== 0 &&
        ys.every(
          ([f, g], i) => value(14 + i)[0] === f && value(14 + i)[1] === g,
        ),
      "일차식",
    );
    const omitted = slope / delta;
    const gone = common.map((x) => {
      const [f, g] = value(x);
      return f! / g!;
    });
    need(
      gone.every((x) => x !== omitted && Number.isInteger(x)),
      "후보",
    );
    return res(
      "$" + [omitted, ...gone].sort((a, b) => a - b).join(", ") + "$",
      [...banned.map((x) => eq("x", x))],
      [eq("a", omitted)],
      [...gone.map((v) => eq("a", v))],
    );
  },
});
