/** 11-3 교점이 한 개일 때와 없을 때를 구별한 뒤 절편에 대한 조건을 쓴다. */
import { eq, n, res, need, E } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  plusText,
  graph,
  linear,
  minusText,
  par,
  readGeneral,
  readLinear,
  shape,
} from "./kit";
type Args = [gap: number, p: number, q: number, k: number, r: number];
const CASES: Args[] = [
  [0, -3, 4, 8, -2],
  [1, -3, 5, -50, 2],
  [0, 2, 5, 25, -4],
  [1, 2, -2, 16, -4],
];
const BRANCH = ["한 점에서 만남", "실수인 교점이 없음"] as const;
const WHY = [
  "분모의 근의 부호를 바꾸고 일차항의 계수를 정했다.",
  "가로 점근선의 높이를 그대로 두 후보의 가운데 값으로 썼다.",
  "식을 고칠 때 분자의 상수항을 그대로 남는 분자로 삼았다.",
  "중근 조건에서 상수항과 일차항의 제곱을 비교하며 최고차항과 상수항의 곱에 넷을 곱하지 않았다.",
  "한 점에서 만나는 두 끝값도 포함하여 더했다.",
  "제곱한 식이 양수여야 한다고 보아 열린구간에서 가운데 정수만 빼고 더했다.",
];
function label(gap: number, i: number, p: number, r: number) {
  if (!gap) return WHY[i]!;
  if (r > 0) {
    return [
      `분모를 $${plusText("x", p)}$으로 잘못 읽어 $(m+1)^{2}<160$을 얻고 $-13$부터 $11$까지 더했다.`,
      "가운데 값을 $5$로 잘못 잡아 $-14$부터 $24$까지 더했다.",
      "판별식에서 넷을 빠뜨려 $(m-11)^{2}<100$에서 $2$부터 $20$까지 더했다.",
      "두 끝을 포함해 $-9$부터 $31$까지 더했다.",
    ][i]!;
  }
  if (i === 0)
    return `$t=${minusText("x", p)}$에서 $x=${minusText("t", p)}$로 잘못 놓고 직선에만 대입했다.`;
  if (i === 1) return WHY[1]!;
  return WHY[i + 2]!;
}
function solve(gap: number, p: number, q: number, k: number, r: number) {
  const h = q - r * p,
    b = k - p * q,
    N = Math.sqrt(-4 * r * k);
  const value = (t: number) => (gap ? t * (2 * N - 1) : t * t - N * N);
  const answer = value(h);
  const wrong = [
    gap && r > 0
      ? (q + r * p) * (2 * Math.floor(Math.sqrt(-4 * r * (b - p * q))) + 1)
      : value(q + r * p),
    value(q),
    ...(gap
      ? r > 0
        ? [h * (N - 1), h * (2 * N + 1)]
        : [h * (2 * N + 1), h * (2 * N - 2)]
      : [h * h + 4 * r * b, h * h + r * k]),
  ];
  const A = h - N,
    B = h + N;
  const slips = [
    h,
    A + B,
    A,
    B,
    A * B,
    A * B * -1,
    -answer,
    h * h + r * b,
    gap ? N * 2 - 1 : h * h - (-4 * r * k) ** 2,
  ];
  if (!gap) slips.splice(4, 1);
  return { h, N, A, B, b, answer, wrong, slips };
}
function bad(...g: Args) {
  const [gap, p, q, k, r] = g;
  const { h, b, N, answer, wrong, slips } = solve(...g);
  if (
    !h ||
    !r ||
    !p ||
    !q ||
    !b ||
    !Number.isInteger(N) ||
    (!gap && r * b >= 0)
  )
    return "실근과 조건";
  const opts = [answer, ...wrong];
  if (
    opts.some((x) => !x || Math.abs(x) > 460 || !Number.isInteger(x)) ||
    new Set(opts.map(Math.abs)).size !== 5
  )
    return "보기";
  if (
    opts.filter((v) => v * answer > 0).length < 2 ||
    opts.every((v) => v * answer > 0) ||
    slips.includes(answer)
  )
    return "부호나 다른 계산";
  if ([p, q, b, r].map(Math.abs).includes(Math.abs(answer))) return "답이 보임";
  return false;
}
const head = "유리함수 $y=@$의 그래프와 직선 $y=@+m$이 ";
export const slantedLine = spec<Args>({
  key: "slanted-line",
  format: "객관식",
  difficulty: "응용",
  title: "기울어진 직선과 유리함수의 교점 수",
  ability: "reasoning",
  plan: "교점의 가로 좌표가 만족하는 이차방정식을 세운 뒤 판별식의 부호를 교점의 개수로 읽는다.",
  why: "교점의 개수가 실근의 개수와 같은지 확인하고 중근인 경우를 따로 판단한다.",
  concepts: [2],
  pre: [],
  bundle: "교점",
  prompt: [
    head + "한 점에서만 만나도록 하는 실수 $m$의 두 값의 곱은?",
    head + "만나지 않도록 하는 모든 정수 $m$의 합은?",
  ],
  args: [],
  more: {
    domain:
      "직선의 기울기는 절댓값이 2 이상 4 이하인 정수이고 점근선은 두 좌표축과 다르다.",
    when: "한 점에서 만나는 두 절편은 서로 다른 정수이다. 두 부호를 바꾸거나 가로 점근선의 높이만 보거나 경계를 포함하면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "분모의 근 제외 · 판별식 · 두 값의 곱 또는 정수의 합",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_t, p, q, k, r) => [
      shape(k),
      `h2f11:cut:${Math.abs(r)}:${Math.abs(q - r * p)}`,
    ],
    drop: (...g) => `$${solve(...g).wrong[1]}$`,
    audit(...g): false | string {
      const row = slantedLine.make(...g),
        o = byText(row.slots.map(String), g[0]);
      return (
        row.wrong!.some(
          ([t, l], i) =>
            t !== `$${o.mistakes[i]}$` || l !== label(g[0], i, g[1], g[4]),
        ) && "오답을 다시 구한 값이 다르다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("직선 조건");
    const [gap, p, q, k, r] = g;
    const { h, N, A, B, answer, wrong } = solve(...g);
    const z = minusText("m", h);
    const wrongs: Wrong[] = wrong.map((a, i) => [
      `$${a}$`,
      label(gap, i, p, r),
    ]);
    const l = minusText("x", p);
    return {
      form: gap,
      branch: BRANCH[gap]!,
      slots: [graph(p, q, k), linear(r, 0)],
      answer: `$${answer}$`,
      wrong: wrongs,
      steps: [
        `$t=${l}$로 놓으면 $t\\ne 0$이다. 두 식에서 $y$를 없애면 $${linear(r, 0, "t")}+m=${q - r * p}${k < 0 ? "-" : "+"}\\dfrac{${Math.abs(k)}}{t}$이다.`,
        `정리하면 $${linear(r, 0, "t^{2}")}+(${z})t${-k > 0 ? "+" : ""}${-k}=0$이다. 상수항이 $0$이 아니므로 $t=0$은 근이 아니다.`,
        `판별식은 $D=(${z})^{2}-${N * N}$이다.`,
        gap
          ? `$D<0$에서 $${A}<m<${B}$이다. 정수는 $${2 * N - 1}$개이고 가운데 값은 $${h}$이므로 합은 $${2 * N - 1}\\times ${par(h)}=${answer}$이다.`
          : `$D=0$에서 $m=${A}$ 또는 $m=${B}$이다. 따라서 곱은 $${A}\\times ${par(B)}=${answer}$이다.`,
      ],
    };
  },
  check(s, f) {
    const { h, N, answer } = byText(s, f);
    return res(n(answer), [eq("D", E(`(${minusText("m", h)})^{2}-${N * N}`))]);
  },
});
function byText(s: readonly string[], f: number) {
  const { a, b, c, d } = readGeneral(s[0]!);
  const [r] = readLinear(s[1]!);
  need(c === 1 && !!r, "이차항의 계수");
  // x에 대한 식의 세 계수는 r, rd+m-a, md-b이다.
  const disc = (m: number) => (r * d + m - a) ** 2 - 4 * r * (d * m - b);
  const h = (disc(-1) - disc(1)) / 4,
    N = Math.sqrt(-disc(h));
  const values = (h: number, k: number, mode = 0) => {
    const scale = mode === 3 ? 1 : 4;
    const R = Math.sqrt(-scale * r * k);
    if (!f) return h * h + scale * r * k;
    let sum = 0;
    for (let m = Math.floor(h - R); m <= Math.ceil(h + R); m++) {
      const v = (m - h) ** 2 + scale * r * k;
      if (mode === 2 ? v <= 0 : v < 0 && (mode !== 4 || m !== h)) sum += m;
    }
    return sum;
  };
  const k = b - a * d;
  return {
    h,
    N,
    a: r,
    answer: values(h, k),
    mistakes: [
      values(a - d * r, f && r > 0 ? b + a * d : k),
      values(a, k),
      f ? values(h, k, r > 0 ? 3 : 2) : values(h, b),
      values(h, k, f ? (r > 0 ? 2 : 4) : 3),
    ],
  };
}
