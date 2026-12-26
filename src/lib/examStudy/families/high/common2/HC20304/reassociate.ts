import { conclusionRule } from "./conclusionRule";
import { E, at, eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { expr, read, ratio, tex, wrap } from "./kit";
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

const pairs = ["g\\circ h", "f\\circ g"];
// 처음 식이 안쪽 합성이면 x는 h에 넣을 값, 아니면 물어보는 입력이다.
const rows: A[] = [
  [1, 3, 2, 2, 1, -10, 7],
  [0, 2, -1, 3, 1, 3, -4],
  [1, -2, 3, 3, 1, 5, 4],
  [0, -2, -2, 3, 2, 1, 5],
  [1, -3, 4, 2, 1, 7, 8],
  [0, 3, 3, -2, -4, -4, 3],
];
const names = ["f", "h"];
const forms = names.map(
  (name, i) =>
    "실수 전체의 집합에서 실수 전체의 집합으로의 세 함수 $f$, $g$, $h$에 대하여 $(" +
    pairs[i] +
    ")(x)=@$, $(" +
    pairs[1 - i] +
    ")(x)=@$, $" +
    names[1 - i] +
    "(@)=@$이다. $" +
    name +
    "(@)$의 값을 함수의 적용 순서가 드러나도록 구하는 과정을 서술하시오.",
);
function solve(
  i: number,
  a: number,
  b: number,
  c: number,
  d: number,
  x: number,
  z: number,
) {
  const t = i ? c * x + d : a * x + b,
    y = i ? a * z + b : c * z + d;
  const answer = i ? z : y;
  return {
    t,
    y,
    answer,
    errors: i
      ? [a * x + b, t, c * y + d, y / a, (y + b) / a, (t - b) / a, (x - b) / a]
      : [x, t, c * t + d, c * x + d, c * z, c * z - d, c * z + b],
  };
}
const pairsText = (i: number, x: number) => "(" + pairs[i] + ")(" + x + ")";
// 주어진 식과 한 점을 만족하는 세 함수를 직접 두 세트 만든다.
// g(X)=mX+b인 일차함수를 중간에 두고 앞뒤 관계를 각각 복원한다.
export function witness(
  i: number,
  L: string,
  R: string,
  p: number,
  q: number,
  t: number,
) {
  const first = (x: number) => at(E(i ? L : R), "x", x),
    second = (x: number) => at(E(i ? R : L), "x", x);
  const found: number[] = [];
  for (const m of [1, -2, 3]) {
    const intercept = i
      ? p - (m * (q - first(0))) / (first(1) - first(0))
      : second(p) - m * q;
    const g = (x: number) => m * x + intercept;
    const f = (x: number) =>
      (first(1) - first(0)) * ((x - intercept) / m) + first(0);
    const h = (x: number) => (second(x) - intercept) / m;
    const close = (x: number, y: number) => Math.abs(x - y) < 1e-8;
    need(
      [0, 1, t, p].every(
        (x) => close(f(g(x)), first(x)) && close(g(h(x)), second(x)),
      ) && close(i ? f(p) : h(p), q),
      "세 함수 조건",
    );
    found.push(i ? h(t) : f(t));
  }
  need(
    found.every((x) => Math.abs(x - found[0]!) < 1e-8),
    "세 함수의 선택에 따라 값이 달라진다.",
  );
  return Math.round(found[0]! * 1e6) / 1e6;
}
export const reassociate = spec<A>({
  key: "reassociate-function-values",
  title: "세 함수의 결합법칙으로 구하는 함숫값",
  format: "서술형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "먼저 g와 h의 합성값을 확인한다. 같은 차례로 f를 이어 붙여 함숫값을 구하거나 안쪽 입력을 정한다.",
  why: "함수의 적용 순서를 지키면서 묶는 위치만 바꾸고, 구할 값이 입력인지 출력인지 가려야 한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "순서와 대입",
  prompt: forms,
  args: [],
  more: {
    domain: "두 합성은 기울기의 절댓값이 2 또는 3인 일차함수이다.",
    when: "입력과 출력을 맞추고 세 함수의 차례를 지킨 풀이와 차례를 바꾼 실수의 값이 다르다.",
    branch: branches.join(" / "),
    load: "일차식 대입과 일차방정식",
    each: () => rows,
    test: (...g) => {
      const { answer, errors } = solve(...g);
      return errors.includes(answer) && "대입 실수";
    },
    same: (i, a, b, c, d, x, z) => [
      "세함수:" +
        i +
        ":" +
        Math.abs(a) +
        ":" +
        Math.abs(c) +
        ":" +
        ratio(b, a * x, d, c * z),
    ],
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (...args) => tex(solve(...args).errors[1]!),
    audit: (...args) => {
      const [i, a, b, c, d, x, z] = args;
      const { t, y, answer, errors } = solve(...args);
      return witness(
        i,
        expr(a, b),
        expr(c, d),
        i ? t : x,
        i ? y : z,
        i ? x : t,
      ) !== answer || errors.includes(answer)
        ? "서로 다른 세 함수의 대조"
        : "";
    },
  },
  make(...g) {
    const [i, a, b, c, d, x, z] = g;
    const { answer, t, y, errors } = solve(...g);
    const B = pairsText(0, x),
      A = (s: string | number) => "(" + pairs[1] + ")(" + s + ")",
      F = "f(" + t + ")",
      H = "h(" + x + ")";
    const alt =
      "괄호를 바꾸거나 대응표로 이어도 된다. 대입식이 바르면 계산 실수와 따로 본다.";
    return {
      branch: branches[i]!,
      form: i,
      slots: [expr(a, b), expr(c, d), i ? t : x, i ? y : z, i ? x : t],
      answer: tex(answer),
      answerError: "결론에 다른 값을 썼다. " + conclusionRule,
      steps: [
        "먼저 $h$, $g$, $f$의 차례로 값을 잇는다.",
        [
          "$" + B + "=" + t + "$이므로 $g(" + H + ")=" + t + "$이다.",
          "입력 조건을 세웠으나 그에 맞는 입력 또는 출력을 정하지 못했다.",
          "입력을 직접 대입하거나 표에서 확인해도 된다.",
          "$" +
            (i ? A(x) : "x") +
            "=" +
            errors[0] +
            "$을 안쪽 합성값으로 보았다.",
          undefined,
          { evidence: "안쪽 두 함수의 대응" },
        ],
        "합성의 결합법칙에서는 함수의 차례를 지키면서 괄호의 위치만 바꾼다.",
        [
          "$" +
            F +
            "=f(g(" +
            H +
            "))=" +
            A(H) +
            "$이다. " +
            (i
              ? "주어진 조건에서 $" + F + "=" + y + "$이다."
              : "$" + H + "=" + z + "$이므로 $g(" + z + ")=" + t + "$이다."),
          "중간값을 얻었으나 두 합성의 관계를 연결하지 못했다.",
          "함숫값을 차례로 이어 설명해도 된다. 앞 오류는 다시 깎지 않는다.",
          i
            ? "차례까지 바꾸어 $h(" + A(x) + ")=" + y + "$로 썼다."
            : "$" +
              F +
              "$ 대신 $f(g(" +
              t +
              "))$를 계산해 $" +
              A(t) +
              "=" +
              errors[2] +
              "$로 보았다.",
          undefined,
          { evidence: "세 함수를 차례로 연결" },
        ],
        [
          i
            ? "$" +
              H +
              "=u$라 놓으면 $" +
              expr(a, b).replace("x", "u") +
              "=" +
              y +
              "$이므로 $" +
              expr(a, 0).replace("x", "u") +
              "=" +
              (y - b) +
              "$이다."
            : "$" +
              F +
              "=" +
              A(z) +
              "=" +
              c +
              "\\times " +
              wrap(z) +
              (d > 0 ? "+" : "") +
              d +
              "$이다.",
          "사용할 합성식을 찾았으나 대입값을 잘못 골랐다.",
          alt,
          i
            ? "상수항을 무시해 $u=" +
              (y / a < 0 ? "-" : "") +
              "\\dfrac{" +
              Math.abs(y) +
              "}{" +
              Math.abs(a) +
              "}$을 얻었다."
            : "$h$를 빠뜨려 $" + A(x) + "=" + errors[3] + "$을 구했다.",
          undefined,
          { evidence: i ? "미지의 입력에 대한 방정식" : "바깥 합성식의 대입" },
        ],
        "따라서 $" + (i ? H : F) + "=" + answer + "$이다.",
      ],
    };
  },
  check([l, r, p, q, t], form) {
    const [x, y, z] = [p, q, t].map((a) => read(a!));
    const v = at(E(form ? r! : l!), "x", form ? z : x);
    need(v === (form ? x : z), "입력 일치");
    const answer = witness(form, l!, r!, x!, y!, z!);
    const A = E(form ? l! : r!);
    return res(
      n(answer),
      [eq(pairsText(0, form ? z! : x!), v)],
      [eq(form ? "f(" + x + ")" : "h(" + x + ")", y!)],
      form
        ? [
            eq(
              expr(at(A, "x", 1) - at(A, "x", 0), 0).replace("x", "u"),
              y! - at(A, "x", 0),
            ),
          ]
        : [eq("f(" + z + ")", answer)],
    );
  },
});
