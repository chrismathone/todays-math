/** 12-1 분모에 있는 근호는 그 값이 0일 때 식 전체가 정의되는지 먼저 살핀다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { minusText, linear, ratio, readLinear } from "../HC20311/kit";

type Args = [form: number, l: number, h: number, c: number];
const CASES: Args[] = [
  [0, 1, 3, 0],
  [1, 2, 9, 2],
  [2, -6, 3, -1],
  [3, -3, 5, 3],
];
const BRANCH = [
  "분모에 제곱근만 있는 인수",
  "여러 인수에서 0이 되는 경우",
] as const;
const list = (a: number[]) => a.map((x) => `$${x}$`).join(", ");
function solve(f: number, l: number, h: number, c: number) {
  const skip = f === 1 ? h - c * c : c;
  const remove = (a: number, b: number, u: number) =>
    Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((x) => x !== u);
  const last = f === 2 || f === 3 ? h - 1 : h;
  if (!f) {
    const collect = (a: number, b: number) =>
      remove(-b, b, Infinity).filter((n) => Math.abs(n) >= a);
    return {
      skip,
      last,
      wanted: collect(l, h - 1),
      slips: [
        collect(l, h),
        collect(l + 1, h - 1),
        collect(0, h - 1),
        remove(l, h - 1, Infinity),
      ],
    };
  }
  const first = l + Number(f === 1);
  const wanted = remove(first, last, skip);
  const slips = [remove(l, h, skip), remove(first, last, Infinity)];
  if (f === 1)
    slips.push(
      remove(first, h, h - c),
      remove(first, h - 1, skip),
      remove(first + 1, h, skip),
      remove(l, h, Infinity),
    );
  if (f === 2)
    slips.push(
      remove(l + 1, last, c),
      remove(l, last, -c),
      remove(l, h, Infinity),
    );
  if (f === 3)
    slips.push(
      remove(l, h, skip),
      remove(l, last, -skip),
      remove(l + 1, last, skip),
    );
  return { skip, last, wanted, slips };
}
function bad(...g: Args) {
  const [f, l, h, c] = g;
  if (
    !l ||
    !h ||
    l >= h ||
    h - l > 9 ||
    h - l < (f ? 4 : 2) ||
    (f === 1 && c <= 1)
  )
    return "구간과 근호";
  const { skip, last, wanted, slips } = solve(...g);
  if (f && (skip <= l || skip >= last)) return "가운데 점";
  if (slips.some((u) => list(u) === list(wanted))) return "끝이나 분모의 처리";
  return false;
}
const root = (t: string) => `\\sqrt{${t}}`;
const prompt = "식 $@$의 값이 실수가 되도록 하는 정수 $x$를 모두 쓰시오.";
export const radicalInputs = spec<Args>({
  key: "radical-inputs",
  format: "단답형",
  difficulty: "기본",
  title: "두 근호와 분모의 조건을 동시에 만족하는 정수",
  ability: "reasoning",
  plan: "두 근호 안이 모두 음수가 아닌 범위에서 분모가 0이 되는 입력을 뺀다.",
  why: "근호가 놓인 자리에 따라 양 끝의 포함 여부와 구간 안의 제외값이 달라진다.",
  concepts: [1],
  pre: [],
  bundle: "실수 조건",
  prompt: [prompt, prompt, prompt, prompt],
  args: [],
  more: {
    domain:
      "두 근호 안은 일차식이거나 제곱과 상수의 차이다. 각 경계는 정수이다.",
    when: "두 끝을 모두 넣거나 근호 안이 반드시 양수여야 한다고 두면 정수 목록이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "근호 두 개 · 분모의 근",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, l, h, c) => [
      `h2f12:allowed:${h - l}:${f ? solve(f, l, h, c).skip - l : "끝"}`,
    ],
    drop: (...g) => list(solve(...g).slips[0]!),
  },
  make(...g) {
    if (bad(...g)) throw Error("두 근호의 범위");
    const [f, l, h, c] = g,
      { skip, wanted } = solve(...g);
    const a = f ? minusText("x", l) : `x^{2}-${l * l}`,
      b = f ? linear(-1, h) : `${h * h}-x^{2}`,
      u = root(a),
      v = root(b),
      den = minusText("x", c);
    const expr = [
      ratio(u, v),
      ratio(u, `(${a})(${minusText(v, c)})`),
      ratio(u + v, `(${den})(${minusText("x", h)})`),
      ratio(u, "(" + den + ")" + v),
    ][f]!;
    const edge = f === 0 || f === 3;
    const reason = [
      `분모의 근호에서는 $${b}>0$이어야 하므로 $x^{2}<${h * h}$이다. 분자의 조건과 합치면 $-${h}<x\\le -${l}$ 또는 $${l}\\le x<${h}$이다.`,
      `분모에서 $x=${l}$을 제외한다. $${v}=${c}$이면 $${b}=${c * c}$이므로 $x=${skip}$도 뺀다. $x=${h}$일 때 둘째 인수는 $-${c}$이므로 이 값은 남는다.`,
      `분모 $(${den})(${minusText("x", h)})$가 $0$인 $x=${skip}$, $x=${h}$를 제외한다. $x=${l}$에서는 분자만 $0$이다.`,
      `분모의 근호에서 $${b}>0$이어야 하므로 $x<${h}$이다. 또 다른 인수에서 $x=${skip}$도 제외한다.`,
    ][f]!;
    return {
      form: f,
      branch: BRANCH[edge ? 0 : 1],
      slots: [expr],
      answer: list(wanted),
      steps: [
        !f
          ? `분자의 근호에서 $${a}\\ge 0$이므로 $x\\le -${l}$ 또는 $x\\ge ${l}$이다.`
          : `$${a}\\ge 0$, $${b}\\ge 0$에서 $${l}\\le x\\le ${h}$이다.`,
        reason,
        `따라서 구하는 정수는 ${list(wanted)}이다.`,
      ],
    };
  },
  check([t]) {
    if (t!.includes("x^{2}")) {
      const m = t!.match(
        /^\\dfrac\{\\sqrt\{x\^\{2\}-(\d+)\}\}\{\\sqrt\{(\d+)-x\^\{2\}\}\}$/,
      );
      need(!!m, "두 제곱식");
      const a = +m![1]!,
        b = +m![2]!,
        r = Math.sqrt(b);
      need(
        a > 0 && a < b && Number.isInteger(Math.sqrt(a)) && Number.isInteger(r),
        "제곱식의 두 끝",
      );
      const xs: number[] = [];
      for (let x = -r; x <= r; x++)
        if (Number.isFinite(Math.sqrt(x * x - a) / Math.sqrt(b - x * x)))
          xs.push(x);
      return res(list(xs), [b, Math.sqrt(a), r]);
    }
    const pair = Array.from(t!.matchAll(/\\sqrt\{([^{}]+)\}/g), (m) =>
      readLinear(m[1]!),
    );
    const [u, v] = pair;
    const factors = Array.from(
      t!.matchAll(/\((x[+-]\d+)\)/g),
      (m) => readLinear(m[1]!)[1],
    );
    const offset = Number(t!.match(/\}-(\d+)\)\}$/)?.[1] ?? 0);
    need(
      u &&
        v &&
        u[0] === 1 &&
        v[0] === -1 &&
        Math.abs(u[1]) < 25 &&
        Math.abs(v[1]) < 25,
      "두 근호의 방향",
    );
    need(
      factors.length === (t!.includes("}\\sqrt") ? 2 : 1) &&
        offset >= 0 &&
        (!offset || factors[0] === u![1]) &&
        (factors.length !== 2 || factors.includes(-v![1])),
      "분모의 근과 근호 안의 경계",
    );
    const vals: number[] = [];
    for (let x = -25; x <= 25; x++) {
      const U = Math.sqrt(x + u![1]),
        V = Math.sqrt(v![1] - x);
      const bottom = factors.reduce((a, b) => a * (x + b), 1);
      const value =
        factors.length === 2 ? (U * V) / bottom : U / (bottom * (V - offset));
      if (Number.isFinite(value)) vals.push(x);
    }
    return res(list(vals), [-u![1], v![1], ...vals]);
  },
});
