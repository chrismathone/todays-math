/** 12-4 약분한 식의 근호가 자기 조건을 만족해도 원래 식의 분모를 확인한다. */
import { need, res, eq } from "../../check";
import { spec } from "../../spec";
import { minusText, linear, readLinear } from "../HC20311/kit";

type Args = [
  form: number,
  a: number,
  b: number,
  c: number,
  l: number,
  h: number,
];
const CASES: Args[] = [
  [0, 1, 5, 13, 116, 284],
  [1, 3, 1, 16, 32, 174],
];
const BRANCH = [
  "처음 빠진 값은 계속 제외",
  "유리화 중에만 빠진 값 복원",
] as const;
const list = (a: number[]) => a.map((t) => `$${t}$`).join(", ");
function solve(
  f: number,
  a: number,
  b: number,
  c: number,
  l: number,
  h: number,
) {
  const t = (c * c - b) / a;
  const roots: number[] = [],
    xs: number[] = [];
  for (let r = 0; r * r <= a * h + b; r++) {
    const x = (r * r - b) / a;
    if (!Number.isInteger(x) || x < l) continue;
    if ((r + (f ? -c : c)) % a === 0) {
      roots.push(r);
      xs.push(x);
    }
  }
  const answer = xs.filter((x) => f || x !== t);
  const slips = [
    xs.filter((x) => !f || x !== t),
    roots.filter((r) => f || r !== c),
    xs.filter((x) => x !== t && x !== answer[0]),
  ];
  if (f)
    slips.push(
      Array.from({ length: h - l + 1 }, (_, i) => l + i).filter((x) =>
        Number.isInteger(Math.sqrt(a * x + b)),
      ),
    );
  return { t, roots, answer, slips };
}
function bad(...g: Args) {
  const [, a, b, c, l, h] = g,
    { t, answer, slips } = solve(...g);
  if (
    a <= 0 ||
    b === 0 ||
    c < 1 ||
    l >= h ||
    !Number.isInteger(t) ||
    t <= l ||
    t >= h ||
    answer.length < 2
  )
    return "약분하는 지점";
  if (slips.some((z) => list(z) === list(answer))) return "제외 또는 정수 처리";
  return false;
}
const end = "일 때, 식 $\\dfrac{@}{\\sqrt{@}";
const tail = "}$의 값이 정수가 되는 정수 $x$를 모두 구하시오.";
export const radicalCancel = spec<Args>({
  key: "radical-cancel",
  format: "단답형",
  difficulty: "응용",
  title: "분모를 유리화하는 과정에서 달라지는 입력 조건",
  ability: "reasoning",
  plan: "근호를 문자로 두고 약분한 뒤 원래 분모에서 다시 점검한다.",
  why: "두 식을 서로 나누는 동안 어떤 점에서 원래 식이 정의되는지 확인하고 정수 조건을 원래 문자로 돌려야 한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "실수 조건",
  prompt: ["-", "+"].map((sign) => "$@\\le x\\le @$" + end + sign + "@" + tail),
  args: [],
  more: {
    domain:
      "정수 구간에서 일차식의 근호와 양의 정수가 분모에 있다. 분자의 근은 구간 안에 있다.",
    when: "약분한 뒤에만 값이 생기거나 유리화하면서만 새로 0으로 나누는 경우를 원래 식에 대입한다.",
    branch: BRANCH.join(" / "),
    load: "정수 조건과 분모의 원래 범위",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, a, b, c, l, h) => [
      `h2f12:cancel:${h - l}:${(c * c - b - a * l) / (a * (h - l))}:${f}`,
    ],
    drop: (...g) => list(solve(...g).slips[0]!),
  },
  make(...g) {
    if (bad(...g)) throw Error("원래 식 확인");
    const [f, a, b, c, l, h] = g,
      { t, roots, answer } = solve(...g),
      u = linear(a, b),
      top = minusText("x", t),
      r = `\\sqrt{${u}}`;
    const cap = Math.floor(Math.sqrt(a * h + b)),
      low = Math.ceil(Math.sqrt(Math.max(a * l + b, 0)));
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: [l, h, top, u, c],
      answer: list(answer),
      steps: [
        `$r=${r}$로 놓으면 $r\\ge 0$, $r^{2}=${u}$이다. $${a === 1 ? top : a + "(" + top + ")"}=(r-${c})(r+${c})$이다.`,
        f
          ? `분모 $r+${c}$가 항상 양수이므로 식은 $\\dfrac{r-${c}}{${a}}$이다. $r=${c}$인 $x=${t}$에서도 원래 식의 값은 $0$이다.`
          : `분모에서 $r\\ne ${c}$이므로 $x=${t}$를 제외한다. $r-${c}$로 약분하면 $r+${c}$이다.`,
        `정리한 식의 값이 정수이면 $r$도 정수이다. 양 끝 $x=${l}$, $x=${h}$를 대입하면 $${Math.max(0, a * l + b)}\\le r^{2}\\le ${a * h + b}$이므로 $${low}\\le r\\le ${cap}$이다.`,
        f
          ? `$r-${c}$가 $${a}$의 배수인 정수 $r$은 ${list(roots)}이다.`
          : `여기서 $r=${c}$를 빼면 ${list(roots.filter((x) => x !== c))}이다.`,
        `$${u}=r^{2}$에 차례로 넣으면 구하는 정수는 ${list(answer)}이다.`,
      ],
    };
  },
  check(s, f) {
    const [l = 0, h = 0] = s.map(Number),
      [k, b] = readLinear(s[3]!),
      [a, d] = readLinear(s[2]!),
      c = Number(s[4]);
    need(
      a === 1 && k > 0 && c > 0 && k * d === b - c * c,
      "분자와 근호 안의 식",
    );
    const valid: number[] = [];
    for (let x = l; x <= h; x++) {
      const r = Math.sqrt(k * x + b),
        val = (a * x + d) / (r + (f ? c : -c));
      if (Number.isInteger(val)) valid.push(x);
    }
    return res(list(valid), [-d, c, eq("x", l!), eq("x", h!), ...valid]);
  },
});
