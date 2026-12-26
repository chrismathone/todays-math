/** 14-5 선분의 양 끝은 그림에만 둔다. 무한 직선 위의 후보를 근호의 부호와 선분의 범위로 거른다. */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { plot, type Plot, type Pt } from "../../plot";
import { spec } from "../../spec";
import { linear, plusText, readLinear } from "../HC20311/kit";

import { readNamed, seg, ft, gcd } from "../HC20105/kit";
type Args = [
  form: number,
  a: number,
  b: number,
  q: number,
  l: number,
  u: number,
  r: number,
  v: number,
];
const CASES: Args[] = [
  [0, 2, 12, 2, -7, -2, 11, 10],
  [1, 6, -6, -3, 2, -1, 7, 4],
];
const BRANCH = ["근호와 같아야 하는 식이 음수", "선분 밖에 놓인 점"] as const;
const print = (x: string, y: string) =>
  x.includes("\\dfrac") || y.includes("\\dfrac")
    ? `$\\left(${x}, ${y}\\right)$`
    : `$(${x}, ${y})$`;
function chart(a: number, b: number, q: number, A: Pt, B: Pt): Plot {
  const stop = B[0] + 3;
  const root = {
    type: "radical" as const,
    xScale: a,
    xShift: -b / a,
    yShift: q,
    name: "y=f(x)",
    on: [-b / a, stop] as const,
  };
  return {
    equal: true,
    curves: [root],
    lines: [[A, B]],
    x: [A[0], B[0]],
    y: [A[1], B[1]],
    dots: [
      { at: A, name: "A", guide: "xy" },
      { at: B, name: "B", guide: "xy" },
    ],
  };
}
function solve(
  f: number,
  a: number,
  b: number,
  q: number,
  l: number,
  u: number,
  r: number,
  v: number,
) {
  const m = (v - u) / (r - l),
    z = u - m * l - q;
  // 양변을 제곱해 얻은 가로좌표의 중심과 간격
  const c = (a - 2 * m * z) / (2 * m * m),
    offset = Math.sqrt(c * c + (b - z * z) / (m * m));
  const xs = [c - offset, c + offset],
    Y = (x: number) => m * (x - l) + u;
  const kept = xs.filter((x) => l <= x && x <= r && Y(x) >= q);
  const result = (sign: string) =>
    f
      ? print(
          `${c}${sign}\\sqrt{${Math.round(offset * offset)}}`,
          `${sign === "-" ? "-" : ""}\\sqrt{${Math.round(offset * offset)}}`,
        )
      : print(
          ft(sign === "+" ? xs[1]! : xs[0]!),
          ft(Y(xs[sign === "+" ? 1 : 0]!)),
        );
  const answer = result("+"),
    slips = [
      result("-"),
      result("-") + ", " + answer,
      print(String(l), String(u)),
      print(String(r), String(v)),
      print(ft(c), ft(Y(c))),
    ];
  return { xs, kept, answer, slips, c, m, z };
}
function bad(...g: Args) {
  const [f, a, b, q, l, u, r, v] = g;
  if (a <= 0 || r <= l || u >= v || !q || !l || !u || !v || !r)
    return "좌표와 방향";
  const { xs, kept, answer, slips, c, m, z } = solve(...g);
  if (
    kept.length !== 1 ||
    kept[0] !== xs[1] ||
    Number.isInteger(xs[1]) ||
    slips.includes(answer)
  )
    return "후보의 여과";
  if (
    f
      ? !(xs[0]! < l && m * xs[0]! + z > 0 && m === 1 && c === q * -1)
      : !(l < xs[0]! && m * xs[0]! + z < 0)
  )
    return "제외 이유";
  return false;
}
export const segmentCrossing = spec<Args>({
  key: "segment-crossing",
  format: "단답형",
  difficulty: "응용",
  title: "그림에서 읽은 선분과 무리함수의 교점",
  ability: "reasoning",
  plan: "두 끝점의 좌표로 직선의 식을 구한 뒤 제곱해서 얻은 두 후보를 원래 조건에 대조한다.",
  why: "끝점의 좌표에서 직선을 복원하고 제곱 전 부호 또는 선분 위의 위치로 다른 한 근을 제외해야 한다.",
  concepts: [3],
  pre: [],
  bundle: "교점의 위치",
  figure: {
    only: "선분의 두 끝점 A, B와 좌표축에 표시한 수",
    both: "제곱근을 포함한 그래프",
  },
  prompt:
    "그림과 같이 함수 $f(x)=@$의 그래프와 선분 $" +
    seg("AB") +
    "$가 만난다. 만나는 점의 좌표를 모두 구하시오.",
  args: [],
  more: {
    domain:
      "두 끝점은 정수 좌표를 가진다. 실제 교점의 가로좌표는 정수가 아니다.",
    when: "직선을 연장하면 근이 한 개 더 생기거나 제곱한 뒤 부호가 맞지 않는 근이 생긴다.",
    branch: BRANCH.join(" / "),
    load: "끝점 두 개 · 직선 복원 · 교점 판정",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, a, b, _q, l, _u, r) => [
      `h2f14:clip:${f}:${(a * l + b) / (a * r + b)}`,
    ],
    drop: (...g) => solve(...g).slips[1]!,
    audit(...g): false | string {
      const [f, a, b, q, l, u, r, v] = g,
        { answer, slips } = solve(...g);
      const z = byPoints(a, b, q, [l, u], [r, v]);
      return (
        (z !== answer || slips.includes(z)) &&
        "근호의 부호와 선분의 양 끝을 확인한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("그림의 선분");
    const [f, a, b, q, l, u, r, v] = g,
      { answer, xs, m, c } = solve(...g),
      L = [l, u] as const,
      R = [r, v] as const;
    const d = (r - l) / gcd(v - u, r - l),
      k = m * d,
      j = d * u - k * l,
      h = j - q * d;
    const radical = `\\sqrt{${linear(a, b)}}`;
    const alpha = k * k,
      beta = 2 * k * h - d * d * a,
      gamma = h * h - d * d * b;
    const divisor = gcd(gcd(alpha, Math.abs(beta)), Math.abs(gamma));
    const simple = `${linear(alpha / divisor, 0, "x^{2}")}${beta > 0 ? "+" : ""}${linear(beta / divisor, gamma / divisor)}`;
    const radicalTerm = `\\sqrt{${Math.round((xs[1]! - c) ** 2)}}`;
    const lo = f ? `${c}-${radicalTerm}` : ft(xs[0]!),
      hi = f ? `${c}+${radicalTerm}` : ft(xs[1]!);
    const slope = ft(m),
      right = linear(k, h);
    need(!f || (c + q === 0 && m === 1), "무리수의 세로좌표");
    return {
      form: 0,
      branch: BRANCH[f]!,
      slots: [plusText(radical, q)],
      figure: plot(chart(a, b, q, L, R)),
      answer,
      steps: [
        `그림에서 $\\mathrm{A}(${l},${u})$, $\\mathrm{B}(${r},${v})$이다. 직선의 기울기는 $\\dfrac{${v - u}}{${r - l}}=${slope}$이다.`,
        `따라서 $${linear(d, 0, "y")}=${linear(k, j)}$이고 $${l}\\le x\\le ${r}$이다. $${d === 1 ? "" : d}${radical}=${right}$이므로 $x\\ge ${ft(-h / k)}$이다.`,
        `양변을 제곱하고 정리하면 $${simple}=0$에서 $x=${lo}$ 또는 $x=${hi}$이다.`,
        f
          ? `$${lo}<${l}$이므로 선분 위에서는 $x=${hi}$이다. 이때 $y=${radicalTerm}$이다.`
          : `$x=${lo}$이면 $${right}<0$이므로 제외한다. $x=${hi}$에서 $y=${ft(u + m * (xs[1]! - l))}$이다.`,
        `따라서 구하는 좌표는 ${answer}이다.`,
      ],
    };
  },
  check(s, _f, _o, G, raw) {
    const [P, Q] = readNamed(G, raw, ["A", "B"]);
    const [, lin, base] = s[0]!.match(/^\\sqrt\{([^{}]+)\}([+-]\d+)$/)!;
    const [a, b] = readLinear(lin!),
      q = Number(base);
    need(P && Q && P[0] < Q[0] && P[1] < Q[1] && a > 0, "선분의 방향");
    const key = byPoints(a, b, q, P!, Q!);
    const extent = Q![0] + 3;
    return withGraph(res(key, [P![0], Q![0]]), {
      equal: true,
      x: [P![0], Q![0]],
      y: [P![1], Q![1]],
      curves: [
        {
          type: "radical",
          xShift: -b / a,
          xScale: a,
          yShift: q,
          name: "y=f(x)",
          on: [-b / a, extent],
        },
      ],
      lines: [[P!, Q!]],
      dots: [
        { at: P!, name: "A" },
        { at: Q!, name: "B" },
      ],
    });
  },
});
function byPoints(a: number, b: number, q: number, A: Pt, B: Pt) {
  // 세로좌표에서 q를 뺀 값을 써서 선분 위의 가로좌표와 비교한다.
  const run = B[0] - A[0],
    rise = B[1] - A[1];
  const poly = (t: number) =>
    rise * ((t * t - b) / a - A[0]) - run * (t + q - A[1]);
  const k = poly(0),
    u = (poly(1) + poly(-1) - 2 * k) / 2,
    v = (poly(1) - poly(-1)) / 2,
    D = v * v - 4 * u * k;
  need(D > 0, "보조식");
  const t = [-1, 1]
    .map((sign) => (-v + sign * Math.sqrt(D)) / (2 * u))
    .filter((z) => z >= 0 && z + q >= A[1] && z + q <= B[1]);
  need(t.length === 1, "선분 위 교점");
  const y = t[0]! + q,
    x = (t[0]! ** 2 - b) / a;
  if (Number.isInteger(y)) return print(ft(x), ft(y));
  const R = Math.round(y * y),
    z = `\\sqrt{${R}}`;
  need(
    y > 0 && Math.abs(x - 3 - y) < 1e-8 && Math.abs(R - y * y) < 1e-8,
    "무리수 좌표",
  );
  return print("3+" + z, z);
}
