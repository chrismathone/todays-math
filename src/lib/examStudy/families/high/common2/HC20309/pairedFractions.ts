import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import {
  read,
  fraction,
  rational,
  frac,
  signed,
  wrap,
  nonzero,
  grid,
  ratio,
  spread,
  clash,
} from "./kit";
type A = [i: number, x: number, y: number, k: number];
const lanes = ["합과 곱에서 합으로", "두 제곱의 차로부터 차와 곱으로"];
const stems = ["$x+y=@$, $xy=@$", "$x+y=@$, $x^2-y^2=@$"].map(
  (s, i) =>
    "두 실수 $x$, $y$에 대하여 " +
    s +
    "일 때, 다음 식의 값을 구하시오.\n\n$\\dfrac{1}{x@}" +
    (i ? "-" : "+") +
    "\\dfrac{1}{y@}$",
);
function calc(i: number, x: number, y: number, k: number) {
  const s = x + y,
    p = x * y,
    t = x * x - y * y,
    d = p + k,
    a = i ? y - x : s;
  const errors: [number, number][] = [
    [-a, d],
    [a, p - k],
    [a, p],
    [i ? s : y - x, d],
    [a, k],
    [a, p * k],
    [d, a],
    [x, d],
    [y, d],
    [d, x],
    [s, p],
    [1, s + k],
    [a, s + k],
    [a, p + k * k],
    ...(i
      ? ([
          [t, d],
          [y + x, d],
          [a, s * s + k],
        ] as [number, number][])
      : []),
  ];
  return { a, d, s, p, t, errors };
}
export const pairedFractions = spec<A>({
  key: "nested-reciprocal-pair",
  title: "안쪽 분모가 바뀌는 두 분수",
  format: "단답형",
  difficulty: "기본",
  ability: "calculation",
  plan: "분모 속 분수를 먼저 정리하여 두 분수의 분모가 같아짐을 보고 필요한 합이나 차를 구한다.",
  why: "안쪽의 분모를 통째로 곱하고 남을 두 수를 찾는다. 제곱의 차가 주어지면 필요한 곱도 구한다.",
  concepts: [1],
  pre: [],
  bundle: "분수의 재구성",
  prompt: stems,
  args: [],
  more: {
    domain: "절댓값 7 이하의 정수 두 개와 절댓값 2 이상인 0 아닌 수",
    when: "분자 두 개를 맞바꾸거나 분모에서 한 항을 버리면 답이 다르다.",
    branch: lanes.join(" / "),
    load: "분모 정리 두 번과 약분",
    each: () =>
      spread(
        grid([0, 1], nonzero(7), nonzero(7), nonzero(6)),
        "서로 바뀐 항",
      ).slice(0, 580),
    test: (...g) => {
      const [i, x, y, k] = g,
        { a, d, s, p, t, errors } = calc(...g);
      if (
        !s ||
        !d ||
        !a ||
        Math.abs(k) < 2 ||
        Math.abs(x) === Math.abs(y) ||
        Math.abs(x) === Math.abs(k) ||
        Math.abs(y) === Math.abs(k) ||
        Math.abs(d) < 3 ||
        Math.abs(d) > 30 ||
        Math.abs(a) > 10 ||
        a % d === 0 ||
        (i && Math.abs(t) > 35) ||
        Math.abs(s) === 1
      )
        return "두 분수";
      return clash(a, d, errors);
    },
    same: (i, x, y, k) => [
      "두분모:" +
        i +
        ":" +
        ratio(...[x * x, y * y].sort((a, b) => a - b), x * y, k),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => {
      const { a, d } = calc(...g);
      return rational(-a, d);
    },
  },
  make(...g) {
    const [i, x, y, k] = g,
      { s, p, t, a, d } = calc(...g);
    const part = (v: string) => (k > 0 ? "+" : "-") + frac(Math.abs(k), v);
    const den = "xy" + signed(k);
    return {
      form: i,
      branch: lanes[i]!,
      slots: [s, i ? t : p, part("y"), part("x")],
      answer: rational(a, d),
      steps: [
        ...(i
          ? [
              "$" +
                wrap(s) +
                "(x-y)=" +
                t +
                "$에서 $x-y=" +
                (x - y) +
                "$이다. 따라서 $x=" +
                x +
                "$, $y=" +
                y +
                "$이고 $xy=" +
                p +
                "$이다.",
            ]
          : []),
        "$xy=" +
          p +
          "$와 $" +
          den +
          "=" +
          d +
          "$가 모두 $0$이 아니므로 주어진 식의 각 분모는 $0$이 아니다.",
        "분자와 분모에 각각 $y$, $x$를 곱하면 $" +
          frac("y", den) +
          (i ? "-" : "+") +
          frac("x", den) +
          "=" +
          frac(i ? "y-x" : "x+y", den) +
          "$이다.",
        "따라서 구하는 값은 $" +
          frac(a, wrap(d)) +
          (Math.abs(d) === d && fraction(a, d) === frac(a, d)
            ? ""
            : "=" + fraction(a, d)) +
          "$이다.",
      ],
    };
  },
  check([ss, ts, U, V], i) {
    const s = read(ss!),
      t = read(ts!);
    const unpack = (k: string, ch: string) => {
      const m = /^([+-])\\dfrac\{(\d+)\}\{([xy])\}$/.exec(k);
      need(m !== null && m[3] === ch, "역수 자리");
      return Number(m![1] + m![2]);
    };
    const k = unpack(U!, "y"),
      l = unpack(V!, "x");
    need(k === l, "분모의 상수");
    const roots = [...Array(41)]
      .map((_, a) => a - 20)
      .filter((x) => (i ? x * x - (s - x) * (s - x) === t : x * (s - x) === t));
    need(roots.length === (i ? 1 : 2), "조건의 순서쌍");
    const answers = roots.map((x) => {
      const y = s - x;
      need(x !== 0 && y !== 0 && x * y !== -k, "분모");
      return {
        top: y * (y * x + k) + (i ? -1 : 1) * x * (x * y + l),
        bottom: (x * y + l) * (y * x + k),
      };
    });
    const { top, bottom } = answers[0]!;
    need(
      answers.every((z) => z.top * bottom === z.bottom * top),
      "값의 결정",
    );
    return res(n(top, bottom), [eq("xy", roots[0]! * (s - roots[0]!))]);
  },
});
