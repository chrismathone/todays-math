import { eq, n, res, need } from "../../check";
import { spec } from "../../spec";
import { frac, fraction, signed, rational, read } from "./kit";
type A = [form: number, sum: number, given: number, k: number];
const lanes = [
  "합과 곱에서 합으로",
  "두 제곱의 차로부터 차와 곱으로",
  "제곱이 있는 분자를 통분",
];
const stems = [
  "$x+y=@$, $xy=@$",
  "$x+y=@$, $x^2-y^2=@$",
  "$x+y=@$, $xy=@$",
].map(
  (s, i) =>
    "두 실수 $x$, $y$에 대하여 " +
    s +
    "일 때, 다음 식의 값을 구하시오.\n\n$" +
    frac(i === 2 ? "x^2" : 1, "x@") +
    (i === 1 ? "-" : "+") +
    frac(i === 2 ? "y^2" : 1, "y@") +
    "$",
);
function calc(i: number, s: number, t: number, k: number) {
  const delta = i === 1 ? t / s : Math.sqrt(s * s - 4 * t);
  const p = i === 1 ? (s * s - delta * delta) / 4 : t;
  const d = p + k,
    a = i === 1 ? -delta : i ? p * s : s;
  return { delta, p, d, a };
}
function fault(i: number, s: number, t: number, k: number) {
  const { delta, p, d, a } = calc(i, s, t, k);
  if (
    !s ||
    !p ||
    !d ||
    !a ||
    !delta ||
    !Number.isFinite(a) ||
    !Number.isFinite(delta) ||
    Math.abs(p) === Math.abs(k)
  )
    return "조건";
  const mistakes = [
    -a / d,
    a / (p - k),
    a / p,
    a / k,
    a / (p * k),
    a / (s + k),
    p / d,
    d / a,
  ];
  if (i === 1)
    mistakes.push(
      s / d,
      t / d,
      a / (s * s + k),
      a / ((s * s + delta * delta) / 4 + k),
    );
  if (i === 2)
    mistakes.push(
      s / d,
      (s * s * s - 3 * p * s) / d,
      (s * s - 2 * p) / d,
      p / d,
    );
  const x = (s + delta) / 2,
    y = s - x,
    u = i === 2 ? x * x : 1,
    v = i === 2 ? y * y : 1,
    b = i === 1 ? -1 : 1;
  // 안쪽 분모를 곱하면서 두 항 중 한 항만 바꾼 경우
  mistakes.push(
    (u * y) / (x + k) + (b * v * x) / (y + k),
    (u * y) / (p + k / y) + (b * v * x) / (p + k / x),
    (u * y) / (x + k / y) + (b * v) / (y + k / x),
    u / (x + k / y) + (b * v * x) / (y + k / x),
  );
  return mistakes.some((z) => !Number.isFinite(z) || Math.abs(z - a / d) < 1e-8)
    ? "잘못 곱한 분모"
    : "";
}
export const pairedFractions = spec<A>({
  key: "nested-reciprocal-pair",
  title: "안쪽 분모가 바뀌는 두 분수",
  format: "단답형",
  difficulty: "기본",
  ability: "calculation",
  plan: "분모를 이루는 두 항에 모두 같은 수를 곱한 뒤 분자에 남은 합이나 차를 정리한다.",
  why: "안쪽의 분모를 없앨 때 남는 분자가 단순한 합인지 곱의 배수인지 구별한다. 제곱의 차가 주어지면 곱도 따로 구한다.",
  concepts: [1],
  pre: [],
  bundle: "분수의 재구성",
  prompt: stems,
  args: [],
  more: {
    domain:
      "합과 곱의 조건은 두 실수를 허용한다. 제곱의 차가 주어진 경우는 유리수 한 쌍이다.",
    when: "안쪽 분수항이나 정수항에만 선택적으로 곱한 답과 다르다.",
    branch: lanes.join(" / "),
    load: "분모 정리 두 번과 약분",
    each: (): A[] => [
      [0, -10, 22, -2],
      [1, 7, 7, -5],
      [2, 7, 5, 6],
      [1, 8, 12, 2],
    ],
    test: (...g) => fault(...g),
    same: (i, s, t, k) => [
      "안쪽두분수:" + i + ":" + t / (s * s) + ":" + k / (s * s),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => {
      const { d, a } = calc(...g);
      return rational(-16 * a, 16 * d);
    },
  },
  make(...g) {
    const [i, s, t, k] = g,
      { delta, p, d, a } = calc(...g);
    const sub = (z: string) => (k > 0 ? "+" : "-") + frac(Math.abs(k), z);
    const den = "xy" + signed(k);
    const t0 = fraction(4 * p, 4),
      d0 = fraction(4 * d, 4),
      u = fraction(2 * delta, 2);
    const top = i === 1 ? "y-x" : i ? "xy(x+y)" : "x+y";
    const answer = fraction(16 * a, 16 * d);
    return {
      form: i,
      branch: lanes[i]!,
      slots: [s, t, sub("y"), sub("x")],
      answer: "$" + answer + "$",
      steps: [
        ...(i === 1
          ? [
              "$(x+y)(x-y)=" +
                t +
                "$에서 $x-y=" +
                u +
                "$이다. 두 식을 더하거나 빼면 $x=" +
                fraction(2 * (s + delta), 4) +
                "$, $y=" +
                fraction(2 * (s - delta), 4) +
                "$이므로 $xy=" +
                t0 +
                "$이다.",
            ]
          : []),
        "$xy=" +
          t0 +
          "$, $" +
          den +
          "=" +
          d0 +
          "$이므로 원래 식의 분모는 모두 $0$이 아니다.",
        "첫 분수의 분자와 분모에 $y$를, 둘째 분수의 분자와 분모에 $x$를 곱하면 $" +
          frac(i === 2 ? "x^2y" : "y", den) +
          (i === 1 ? "-" : "+") +
          frac(i === 2 ? "xy^2" : "x", den) +
          "=" +
          frac(top, den) +
          "$이다.",
        (i === 1 ? "$y-x=-" + u + "$이므로 " : "따라서 ") +
          "구하는 값은 $" +
          frac(fraction(4 * a, 4), d0) +
          (frac(fraction(4 * a, 4), d0) === answer ? "" : "=" + answer) +
          "$이다.",
      ],
    };
  },
  check([ss, ts, U, V], i) {
    const s = read(ss!),
      t = read(ts!);
    const unpack = (k: string, ch: string) => {
      const z = /^([+-])\\dfrac\{(\d+)\}\{([xy])\}$/.exec(k);
      need(z !== null && z[3] === ch, "분모");
      return Number(z![1] + z![2]);
    };
    const k = unpack(U!, "y"),
      l = unpack(V!, "x");
    need(k === l && s !== 0, "조건");
    const diff = i === 1 ? t / s : Math.sqrt(s * s - 4 * t);
    const roots = i === 1 ? [(s + diff) / 2] : [(s + diff) / 2, (s - diff) / 2];
    const values = roots.map((x) => {
      const y = s - x;
      need(
        Number.isFinite(y) && x !== 0 && y !== 0 && Math.abs(x + k / y) > 1e-6,
        "분모",
      );
      return (
        (i === 2 ? x * x : 1) / (x + k / y) +
        ((i === 1 ? -1 : 1) * (i === 2 ? y * y : 1)) / (y + l / x)
      );
    });
    const pairs = Array.from({ length: 150 }, (_, z) => z + 1)
      .map((q) => [Math.round(values[0]! * q), q] as const)
      .filter(([p, q]) => values.every((v) => Math.abs(v - p / q) < 1e-8));
    need(pairs.length > 0, "모든 실근에서 한 값");
    const [p, q] = pairs[0]!;
    return res(n(p, q), [
      eq("xy", n(Math.round(16 * roots[0]! * (s - roots[0]!)), 16)),
    ]);
  },
});
