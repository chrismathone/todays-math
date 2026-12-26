import { n, res, need, eq } from "../../check";
import { spec } from "../../spec";
import { E, at, divisors, range, root } from "../../check";
import {
  expr,
  quad,
  term,
  factor,
  tex,
  sequence,
  ratio,
  signed,
  read,
} from "./kit";
type G = [
  mode: number,
  p: number,
  e: number,
  m: number,
  k: number,
  r: number,
  limit: number,
];
const branches = ["정수 전부", "범위에 드는 자연수의 개수"];
const prompts = [
  "다음 식의 값이 정수가 되도록 하는 정수 $x$의 값을 모두 구하시오.",
  "다음 식의 값이 정수가 되도록 하는 $@$ 이하의 자연수 $x$의 개수를 구하시오.",
].map((s) => s + "\n\n$\\dfrac{(@)(@)}{@}$");
function solve(
  j: number,
  p: number,
  e: number,
  m: number,
  k: number,
  r: number,
  L: number,
) {
  const ds = divisors(r)
    .flatMap((v) => [-v, v])
    .sort((a, b) => a - b);
  const all = ds.map((v) => v + p);
  const ok = (x: number) => x !== e && (!j || (x >= 1 && x <= L));
  const keep = all.filter(ok);
  const ask = (xs: number[]) => (j ? tex(xs.length) : sequence(xs));
  const answer = ask(keep);
  const errors = [
    ask(all.filter((x) => x === e || ok(x))),
    ask(keep.filter((x) => x > p)),
    ask(keep.filter((x) => x < p)),
    ask(ds.map((v) => v - p).filter(ok)),
    ask(ds.filter(ok)),
    ask(all.filter((x) => x !== e)),
    ...(j
      ? [
          ask(all.filter((x) => x !== e && x <= L)),
          ask(all.filter((x) => x !== e && x >= 1)),
        ]
      : [ask(keep.filter((x) => Math.abs(x - p) !== Math.abs(r)))]),
  ];
  return {
    ds,
    all,
    keep,
    answer,
    errors,
    coef: k - m * p,
    constant: r - p * k,
  };
}
export const integerQuotient = spec<G>({
  key: "integer-quotient-with-hole",
  title: "원래 식에서 빠지는 약수 후보",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "먼저 원래 분모의 두 근을 적고 약분한다. 이차식을 나누어 나머지의 약수로 후보를 찾은 다음 다시 처음 금지한 값을 뺀다.",
  why: "몫이 정수임을 확인하고 양과 음의 약수를 모두 센 뒤 처음에 빠진 입력과 물음의 범위를 함께 적용한다.",
  concepts: [1, 4],
  pre: [],
  bundle: "몫과 나머지",
  prompt: prompts,
  args: [],
  more: {
    domain:
      "일차인수가 하나 약분되고 남은 나눗셈의 나머지는 절댓값 4부터 18까지의 정수",
    when: "부호를 놓치거나 약분한 뒤의 조건만 적용하면 오답이다.",
    branch: branches.join(" / "),
    load: "이차식 나누기 한 번, 약수 열거와 제외",
    each: (): G[] => [
      [0, 2, -1, 2, 5, 6, 0],
      [1, 6, 4, 3, 5, 8, 13],
      [0, -3, 1, 1, 4, 8, 0],
      [1, 7, 5, 3, 2, 12, 11],
    ],
    test: (...g) => {
      const [j, p, e, m, k, r, L] = g,
        { constant, coef, keep, all, answer, errors } = solve(...g);
      if (
        !coef ||
        !constant ||
        !all.includes(e) ||
        p === e ||
        m * e * e + coef * e + constant === 0 ||
        keep.length < 3 ||
        !keep.some((v) => v < p) ||
        !keep.some((v) => v > p) ||
        (j && (e < 1 || L < e || all.every((x) => x > 0 && x <= L)))
      )
        return "입력과 나머지";
      return (j ? errors : errors.filter((_, idx) => idx !== 5)).includes(
        answer,
      )
        ? "약수 실수"
        : "";
    },
    same: (j, p, e, m, k, r) => ["약수:" + j + ":" + ratio(r, e - p, m, k)],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => solve(...g).errors[0]!,
  },
  make(...g) {
    const [j, p, e, m, k, r, L] = g,
      { ds, all, keep, answer, coef, constant } = solve(...g);
    const q = expr(m, coef, constant),
      den = quad(p, e);
    return {
      form: j,
      branch: branches[j]!,
      slots: [...(j ? [L] : []), term(e), q, den],
      answer,
      steps: [
        "분모가 $" +
          factor(p) +
          factor(e) +
          "$이므로 $x=" +
          p +
          "$, $x=" +
          e +
          "$는 제외한다.",
        "$" +
          q +
          "=" +
          factor(p) +
          "(" +
          expr(m, k) +
          ")" +
          signed(r) +
          "$이다. 나머지는 $" +
          r +
          "$이므로 주어진 식은 $" +
          expr(m, k) +
          (r > 0 ? "+" : "-") +
          "\\dfrac{" +
          Math.abs(r) +
          "}{" +
          term(p) +
          "}$이다.",
        "제외값을 뺀 정수 $x$에서는 $" +
          expr(m, k) +
          "$가 정수이다. 따라서 원래 식의 값이 정수이기 위한 필요충분조건은 $" +
          term(p) +
          "$가 $" +
          Math.abs(r) +
          "$의 양의 약수 또는 음의 약수인 것이다. 가능한 차는 " +
          sequence(ds) +
          "이다.",
        "따라서 $x$의 후보는 " +
          sequence(all) +
          "이다. 이 중 $" +
          e +
          "$" +
          (j ? "와 $1$보다 작거나 오른쪽 끝 $x=" + L + "$보다 큰 수" : "") +
          "를 제외하면 " +
          (j ? "남는 수는 " + sequence(keep) : "구하는 정수는 " + answer) +
          "이다.",
        ...(j ? ["따라서 구하는 개수는 $" + keep.length + "$이다."] : []),
      ],
    };
  },
  check(slots, i) {
    const [p, q, r] = slots.slice(i).map(E);
    // 분모의 근은 절댓값 7 이하, 약분 후 나머지는 절댓값 18 이하이므로 정수 후보의 절댓값은 25 이하이다.
    need(at(r!, "x", root(slots[i]!)) === 0, "공통인수");
    const roots = range(-10, 10).filter((x) => at(r!, "x", x) === 0);
    const pole = roots.find((x) => at(p!, "x", x) !== 0);
    need(roots.length === 2 && pole !== undefined, "나머지 계산의 기준");
    const rem = at(q!, "x", pole!);
    const limit = i ? read(slots[0]!) : 100;
    const good = range(i ? 1 : -100, limit).filter((x) => {
      const b = at(r!, "x", x);
      return b !== 0 && (at(p!, "x", x) * at(q!, "x", x)) % b === 0;
    });
    return res(i ? n(good.length) : "$" + good.join(", ") + "$", [
      pole!,
      rem,
      ...good,
      ...(i ? [eq("x", limit)] : []),
    ]);
  },
});
