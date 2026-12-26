/** 10-2 약분하기 전부터 빠져 있던 수에 대응하는 출력도 치역에서 제외한다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { linear, minusText, par, ratio, readLinear, shape } from "./kit";
type Args = [p: number, a: number, b: number, h: number];
const BRANCH = ["약분하면 일차식", "약분하면 일차식의 비"] as const;
const CASES: Args[] = [
  [-3, 3, 4, 0],
  [4, -2, -1, 1],
  [4, -2, -3, 0],
  [-4, 2, -17, 1],
];
const list = (r: number[]) =>
  r
    .slice()
    .sort((x, y) => x - y)
    .map((x) => `$${x}$`)
    .join(", ");
const output = (p: number, a: number, b: number, h: number) =>
  h ? (a * p + b) / (p - h) : a * p + b;
function bad(p: number, a: number, b: number, h: number) {
  if (!a || !p || !b || p === h || (h && a * h + b === 0))
    return "제외 조건이나 약분 결과";
  const y = output(p, a, b, h);
  if (!Number.isInteger(y) || !y || Math.abs(y) > 14) return "계산 범위";
  const slips = [
    -p,
    p,
    output(-p, a, b, h),
    a * p - b,
    h ? (a * p + b) / (p + h) : b,
    h ? a : 0,
  ];
  if (slips.includes(y))
    return "제외하는 입력을 잘못 읽거나 부호를 바꾸어도 같다";
  return false;
}
export const missingInput = spec<Args>({
  key: "missing-input",
  format: "단답형",
  difficulty: "기본",
  title: "약분 전의 정의역과 치역",
  ability: "calculation",
  plan: "원래 분모에서 제외한 값을 약분한 식에 넣어 치역에서 빠지는 값을 찾는다.",
  why: "정의역에 없는 값에 대응하는 함숫값을 다른 입력으로 얻을 수 있는지 확인한다.",
  concepts: [2],
  pre: [],
  bundle: "식과 제외하는 값",
  prompt:
    "함수 $y=@$의 정의역에 속하지 않는 실수와 치역에 속하지 않는 실수를 각각 모두 구하시오.",
  args: [],
  more: {
    domain:
      "공통인수의 근과 분자에 남는 일차식의 계수와 상수항은 절댓값 17 이하인 정수이다.",
    when: "약분 후의 식은 일차식 또는 일차식의 비이고, 공통인수의 근에서 그 식의 값이 다른 제외값과 다르다.",
    branch: BRANCH.join(" / "),
    load: "분모의 근과 치역에서 제외할 값",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (p, a, b, h) => [
      h ? shape(a * h + b) : `h2f10:linear:${Math.abs(a)}`,
    ],
    drop: (_p, a, _b, h) =>
      h ? `정의역에서 $${h}$, 치역에서 $${a}$` : "정의역과 치역 모두 실수 전체",
  },
  make(p, a, b, h) {
    if (bad(p, a, b, h)) throw Error("약분 조건");
    const t = minusText("x", p),
      u = linear(a, b),
      v = minusText("x", h);
    const y = output(p, a, b, h),
      xs = list(h ? [p, h] : [p]),
      ys = list(h ? [a, y] : [y]);
    const num = `(${t})(${u})`,
      den = h ? `(${t})(${v})` : t;
    const at = `${a}\\times ${par(p)}${b > 0 ? "+" : ""}${b}`;
    return {
      form: 0,
      branch: BRANCH[h ? 1 : 0],
      slots: [ratio(num, den)],
      answer: `정의역에서 ${xs}, 치역에서 ${ys}`,
      steps: [
        "정의역을 따로 정하지 않은 이 분수식의 정의역은 분모가 $0$이 되지 않는 실수 전체이다.",
        `처음 식의 분모가 $0$이 되는 $x$의 값은 ${xs}이다. 이 값을 제외하고 약분하면 $y=${h ? ratio(u, v) : u}$이다.`,
        h
          ? `$y=${ratio(u, v)}$에서 $${minusText("y", a)}=0$이면 해가 없고 다른 경우에는 $x=${ratio(linear(h, b, "y"), minusText("y", a))}$로 하나씩 정해진다. 약분한 식에서 $x=${h}$일 때 분모는 $0$, 분자는 $${a * h + b}$이므로 분모를 곱해 얻은 방정식의 해는 $${h}$와 다르다.`
          : `$y=${u}$에서 실수 $y$마다 $x=${ratio(minusText("y", b), String(a))}$로 하나씩 정해진다.`,
        `약분한 식에서 $x=${p}$일 때 $y=${h ? ratio(at, minusText(p, h)) : at}=${y}$이다. 따라서 치역에서 제외하는 값은 ${ys}이다.`,
      ],
    };
  },
  check(s) {
    const m = /^\\dfrac\{\(([^()]+)\)\(([^()]+)\)\}\{([^{}]+)\}$/.exec(
      s[0]!.trim(),
    );
    need(!!m, "약분 전의 식을 읽는다.");
    const [c, d] = readLinear(m![1]!),
      [a, b] = readLinear(m![2]!);
    const den = m![3]!,
      p = -d / c;
    need(!!a && !!c, "상수함수이거나 약분할 수 없다.");
    if (den === m![1])
      return res(`정의역에서 $${p}$, 치역에서 $${b - (a * d) / c}$`, [
        p,
        b - (a * d) / c,
      ]);
    const z = /^\(([^()]+)\)\(([^()]+)\)$/.exec(den);
    need(!!z && z[1] === m![1], "공통인수를 확인한다.");
    const [e, f] = readLinear(z![2]!);
    const h = -f / e;
    need(h !== p && e * b !== f * a, "약분 뒤 조건을 확인한다.");
    // y가 주어지면 (ey-a)x=b-fy이다. 그 해가 빠진 근일 때의 y를 찾는다.
    const y = (b * c - a * d) / (f * c - e * d);
    return res(`정의역에서 ${list([p, h])}, 치역에서 ${list([a / e, y])}`, [
      p,
      h,
      a / e,
      y,
    ]);
  },
});
