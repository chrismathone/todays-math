import type { ReasoningCase } from "../types";
import {
  fraction,
  line,
  list,
  mark,
  point,
  questions,
  rangeFamily,
  ray,
  segment,
} from "./shared";
const [O, P, M, N, E] = [..."OPMNE"].map(point);
const [op, om, pn, mn, oe, pe] = ["OP", "OM", "PN", "MN", "OE", "PE"].map(
  segment,
);
const radii = {
  each: `반지름은 차례로 $#$, $#$이다.`,
  together: `반지름의 합은 $#$이고 원 ${P}의 반지름은 $#$이다.`,
  area: `원 ${O}의 넓이가 원 ${P}의 넓이보다 $#\\pi$만큼 크고 원 ${P}의 반지름은 $#$이다.`,
};
const measures = {
  each: "$a=#$, $b=#$",
  sum: "$a=#$, $a+b=#$",
  squares: "$b=#$, $a^2-b^2=#$",
  both: "$a+b=#$, $a-b=#$",
};
const prompt = questions(
  ["each", "together", "area"],
  ["each", "sum", "squares", "both"],
  ["count"],
  (size, cut) =>
    `두 원 ${O}, ${P}에서 $${op}=#$이다. ${radii[size]} 두 원을 각각 두 점에서 만나는 한 직선이 만드는 현의 길이를 차례로 $a$, $b$라 한다. ${measures[cut]}일 때 가능한 직선의 개수와 두 현의 중점 사이의 거리의 제곱으로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
);

// Radius O, radius P, chord widths, distance between the fixed centres.
// The chord endpoints do not need arbitrary names or an assumed order.
const configurations = [
  [13, 5, 24, 6, 6],
  [13, 5, 10, 8, 15],
  [17, 10, 16, 12, 26],
  [17, 13, 30, 24, 3],
  [10, 5, 16, 6, 10],
  [15, 10, 18, 16, 21],
  [15, 5, 24, 6, 5],
  [10, 5, 12, 8, 7],
  [20, 17, 32, 30, 4],
  [25, 13, 48, 24, 10],
  [25, 10, 14, 12, 32],
  [20, 15, 24, 18, 30],
] as const;

function make(
  [r, s, a, b, d]: (typeof configurations)[number],
  i: number,
): ReasoningCase {
  const { a: size, b: cut, print } = prompt.at(i);
  const h = a / 2,
    k = b / 2,
    x = Math.sqrt(r * r - h * h),
    y = Math.sqrt(s * s - k * k);
  if (
    !(x > y && y > 0 && x - y <= d) ||
    !Number.isInteger(x) ||
    !Number.isInteger(y)
  )
    throw Error("두 현과 중심 사이 거리를 확인해야 합니다.");
  const rv = { each: r, together: r + s, area: r * r - s * s }[size];
  const parts: Record<string, number> = {
    each: { a, b },
    sum: { a, total: a + b },
    squares: { b, squareGap: a * a - b * b },
    both: { total: a + b, difference: a - b },
  }[cut];
  const recover = [
    {
      each: "",
      together: `원 ${O}의 반지름은 $${r + s}-${s}=${r}$이다.`,
      area: `원 ${O}의 반지름을 $r$이라 하면 넓이의 차가 $${r * r - s * s}\\pi$이므로 $r^2-${s}^2=${r * r - s * s}$이다. 따라서 $r^2=${r * r - s * s}+${s * s}=${r * r}$, $r=${r}$이다.`,
    }[size],
    {
      each: "",
      sum: `$b=${a + b}-${a}=${b}$이다.`,
      squares: `$a^2=${a * a - b * b}+${b}^2=${a * a - b * b}+${b * b}=${a * a}$이므로 $a=${a}$이다.`,
      both: `두 식을 더하면 $2a=${a + b}+${a - b}=${2 * a}$이다. 따라서 $a=${2 * a}\\div 2=${a}$이고 $b=${a + b}-${a}=${b}$이다.`,
    }[cut],
  ]
    .filter(Boolean)
    .join(" ");
  const trials = [x - y, x + y].map((t) => ({
    t,
    count: t > d ? 0 : t === d ? 1 : 2,
    dist: d * d - t * t,
  }));
  const num = trials[0].count + trials[1].count;
  const answer = `$${num}$개, 거리의 제곱 ${list(
    trials
      .filter((v) => v.count)
      .map((v) => v.dist)
      .reverse(),
  )}`;
  return {
    parameters: {
      op: d,
      [size === "each"
        ? "radius"
        : size === "together"
          ? "radiusSum"
          : "areaDifferenceOverPi"]: rv,
      secondRadius: s,
      ...parts,
    },
    branch: [
      "",
      "중심선에 수직인 한 직선",
      "같은 쪽에만 두 직선",
      "두 중점이 겹치는 경우도 포함",
      "양쪽 배치에 두 직선씩",
    ][num],
    content: print(d, rv, s, ...Object.values(parts)),
    answer,
    steps: [
      `현의 길이로 직선과 각 중심 사이의 거리를 먼저 정한다. ${recover} 두 현의 중점을 차례로 ${M}, ${N}이라 한다. 현의 수직이등분선은 중심을 지나므로 양쪽 모두 반지름이 빗변인 직각삼각형을 이용할 수 있다.`,
      `원 ${O}에서 현의 반은 $${a}\\div 2=${h}$이다. $${om}^2=${r}^2-${h}^2=${r * r}-${h * h}=${x * x}$이므로 $${om}=${x}$이다. 원 ${P}에서는 $${b}\\div 2=${k}$, $${pn}^2=${s}^2-${k}^2=${s * s}-${k * k}=${y * y}$이므로 $${pn}=${y}$이다.`,
      `${P}를 지나고 두 현에 평행한 직선과 직선 $${line("OM")}$의 교점을 ${E}라 한다. 평행선 사이의 거리는 일정하므로 $${segment("EM")}=${pn}=${y}$이고 $${pe}=${mn}$이다. ${E}가 ${P}이면 ${M}과 ${N}도 겹친다.`,
      `$${x}>${y}$이므로 ${E}는 반직선 $${ray("OM")}$ 위에 있다. 두 중심이 현의 같은 쪽이면 ${E}가 ${O}와 ${M} 사이에 있어 $${oe}=${x}-${y}=${x - y}$이다. 반대쪽이면 ${M} 너머에 있어 $${oe}=${x}+${y}=${x + y}$이다.`,
      `$${oe}=t$라 두면 ${E}에서 직각이므로 $${mn}^2=${pe}^2=${d}^2-t^2$이다. ${E}와 ${P}가 겹치면 $t=${d}$이고 이 식도 성립한다.`,
      ...trials.map(({ t, count, dist }) => {
        const compare =
          t === d ? `$t=${d}$` : `$t=${t}${t < d ? "<" : ">"}${d}$`;
        const square = `$${d}^2-${t}^2=${d * d}-${t * t}=${dist}$`;
        return `${compare}이면 ${square}이다. ${count === 0 ? "거리의 제곱이 음수일 수 없으므로 불가능하다." : count === 1 ? `${E}는 ${P} 한 곳뿐이므로 직선도 하나이다.` : `양수이므로 빗변이 $${d}$, 두 직각변이 $${t}$, $\\sqrt{${dist}}$인 삼각형이 생긴다. 세 변이 정해져 직선 $${line("OP")}$의 양쪽에 한 개씩만 놓인다.`}`;
      }),
      `거꾸로 각 ${E}에 대해 반직선 $${ray("OE")}$에 $${om}=${x}$인 ${M}을 잡는다. ${M}을 지나고 $${om}$에 수직인 직선은 하나이고 ${P}까지의 거리는 ${trials
        .filter((t) => t.count)
        .map(({ t }) => `$|${x}-${t}|=${y}$`)
        .join(" 또는 ")}이다.`,
      `$${r * r}-${x * x}=${h * h}$, $${s * s}-${y * y}=${k * k}$이므로 현의 길이는 각각 $2\\times ${h}=${a}$, $2\\times ${k}=${b}$이다. 직선 하나에 ${M}과 ${E}는 각각 하나뿐이므로 중복이 없다. $${trials[0].count}+${trials[1].count}=${num}$이므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `현을 이등분하고 중심에서 직선까지의 두 거리 $${x}$, $${y}$를 얻었다.`,
        `첫 현의 절반이 $${h}$임을 밝혔다.`,
        `각 직각삼각형에서 빗변과 한 변의 길이로 남은 변을 구했다.`,
        `현의 전체 길이 $${a}$를 직각변의 길이로 썼다.`,
      ),
      mark(
        `중심의 위치에 따라 $${oe}$가 $${x - y}$ 또는 $${x + y}$임을 보였다.`,
        `두 현의 수직이등분선이 서로 평행하거나 일치함을 밝혔다.`,
        `두 중심에서 현에 내린 수선 중 짧은 쪽을 긴 수선 위로 평행이동했다.`,
        `중심의 위치와 상관없이 두 거리의 차 $${x - y}$만 썼다.`,
      ),
      mark(
        `$${op}=${d}$와 비교하여 두 배치에서 각각 $${trials[0].count}$개와 $${trials[1].count}$개가 가능함을 밝혔다.`,
        `$${mn}^2=${d * d}-t^2$을 얻었다.`,
        `빗변이 되는 선분과 한 직각변으로 직각삼각형을 그려 위치를 셌다.`,
        num % 2
          ? `중점이 겹친 경우를 두 번 세었다.`
          : num === 2
            ? `$${x + y}>${d}$인데도 반대쪽 배치가 된다고 했다.`
            : `직선 $${line("OP")}$의 한쪽만 확인했다.`,
      ),
      mark(
        `두 현의 길이 $${a}$, $${b}$를 확인하고 직선끼리 중복되지 않음을 보였다.`,
        `구한 ${E}에서 ${M}의 위치를 정했다.`,
        `수선 두 개를 평행하게 세워 원래 직선과 두 중점을 복원했다.`,
        `같은 중점에 서로 다른 두 현이 가능하다고 했다.`,
      ),
    ],
  };
}

export const jointCuts = rangeFamily({
  id: "reasoning-m3-range-joint-cuts",
  section: "원과 현",
  difficulty: "심화상",
  geometryPoints: "OPMNE",
  title: "두 원을 자르는 한 직선",
  insight:
    "두 원에서 따로 구한 수선의 길이를 중심의 배치에 따라 연결하고, 두 중점이 겹치는 경우와 서로 대칭인 경우의 직선 수를 구분해야 한다.",
  cases: configurations.map(make),
  solve(content, figure) {
    const {
      a: size,
      b: cut,
      values: [d, u, v, g, h],
    } = prompt.read(content, figure);
    const r2 =
      size === "each" ? u * u : size === "area" ? u + v * v : (u - v) ** 2;
    const [a2, b2] = {
      each: [4 * g * g, 4 * h * h],
      sum: [4 * g * g, 4 * (h - g) ** 2],
      squares: [4 * (h + g * g), 4 * g * g],
      both: [(g + h) ** 2, (g - h) ** 2],
    }[cut];
    if (
      (size === "together" && u <= v) ||
      (cut === "sum" && h <= g) ||
      (cut === "both" && g <= h) ||
      a2 > 16 * r2 ||
      b2 > 16 * v * v
    )
      throw Error("주어진 길이로 현을 그을 수 없습니다.");
    // Independently work with squared distances in units of a quarter.
    // If z is the squared gap of the midpoints, then
    // (z + x² + y² - OP²)² = 4 x² y². Count the two mirror images
    // for each positive root, only one when the gap is zero.
    const p = 16 * r2 - a2,
      q = 16 * v * v - b2;
    const k = 16 * d * d - p - q,
      rad = 4 * p * q;
    if (!Number.isSafeInteger(rad) || !Number.isSafeInteger(k * k))
      throw Error("검산 범위를 벗어났습니다.");
    const root = Math.sqrt(rad);
    const values: string[] = [];
    let count = 0;
    for (const sign of rad === 0 ? [1] : [-1, 1]) {
      const z = k + sign * root;
      if (z < 0) continue;
      count += z === 0 ? 1 : 2;
      const exact = Number.isInteger(root)
        ? fraction(z, 16)
        : `\\frac{${k}${sign < 0 ? "-" : "+"}\\sqrt{${rad}}}{16}`;
      values.push(`$${exact}$`);
    }
    if (!count) throw Error("두 원을 동시에 자르는 직선이 없습니다.");
    return `$${count}$개, 거리의 제곱 ${values.join(", ")}`;
  },
});
