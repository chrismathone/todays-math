import type { ReasoningCase } from "../types";
import { gcd } from "../middle/shared";
import {
  coefficient,
  grams,
  mark,
  medium,
  mixtures,
  percent,
  ratio,
  read,
} from "./common";

type Report =
  readonly ["구리" | "아연" | "무게", number] | readonly ["비", number, number];
const batches = [
  [80, 240, 1, 2, 1, 3, ["구리", 50], ["아연", 52]],
  [160, 300, 1, 4, 2, 3, ["구리", 65], ["무게", 118]],
  [100, 300, 3, 5, 2, 5, ["구리", 50], ["비", 5, 6]],
  [180, 80, 1, 3, 1, 2, ["아연", 51], ["구리", 55]],
  [180, 240, 2, 3, 1, 4, ["아연", 25], ["무게", 150]],
  [200, 100, 1, 5, 3, 5, ["아연", 30], ["비", 3, 2]],
  [280, 120, 3, 4, 1, 3, ["무게", 137], ["구리", 66]],
  [200, 80, 2, 5, 1, 2, ["무게", 56], ["아연", 50]],
  [240, 300, 2, 3, 1, 3, ["무게", 150], ["비", 9, 5]],
  [180, 320, 1, 3, 3, 4, ["비", 3, 7], ["구리", 50]],
  [200, 300, 3, 5, 1, 5, ["비", 1, 2], ["아연", 75]],
  [240, 320, 1, 2, 3, 4, ["비", 2, 3], ["무게", 112]],
] as const;
const ask =
  "처음 가와 나에서 구리가 차지하는 무게의 비율을 각각 백분율로 구하고 그 이유를 설명하시오";

function report(name: string, mass: number, row: Report) {
  const [mode, value, other] = row;
  if (mode === "비") {
    const copper = (mass * value) / (value + other);
    return {
      copper,
      text: `${name} 제품에서 구리와 아연의 무게의 비는 $${value}:${other}$이다`,
      work: `${name} 제품의 무게를 $${value}+${other}=${value + other}$등분하면 그중 $${value}$부분이 구리이다. 따라서 구리는 $${mass}\\div${value + other}\\times${value}=${copper}\\,\\mathrm{g}$이다.`,
      check: `구리와 아연의 무게의 비는 $${copper}:(${mass}-${copper})=${copper}:${mass - copper}=${value}:${other}$이다.`,
    };
  }
  if (mode === "무게") {
    return {
      copper: value,
      text: `${name} 제품에 든 구리는 ${grams(value)}이다`,
      work: `${name} 제품의 구리는 ${grams(value)}으로 주어졌다.`,
      check: `주어진 구리의 무게 ${grams(value)}과 같다.`,
    };
  }
  const part = (mass * value) / 100,
    copper = mode === "구리" ? part : mass - part;
  return {
    copper,
    text: `${name} 제품에서 ${mode}의 무게는 전체의 ${percent(value)}이다`,
    work: `${name} 제품의 ${mode === "구리" ? "구리는" : "아연은"} $${mass}\\times\\frac{${value}}{100}=${part}\\,\\mathrm{g}$이다.${mode === "아연" ? ` 따라서 구리는 $${mass}-${part}=${copper}\\,\\mathrm{g}$이다.` : ""}`,
    check: `${mode === "아연" ? `아연은 $${mass}-${copper}=${part}\\,\\mathrm{g}$이므로 ` : ""}$\\frac{${part}}{${mass}}\\times100=${value}$에서 ${mode}의 비율은 ${percent(value)}이다.`,
  };
}

function make([
  m,
  n,
  e,
  f,
  g,
  h,
  one,
  two,
]: (typeof batches)[number]): ReasoningCase {
  const u = ratio(e, f),
    v = ratio(g, h),
    a = (m * e) / f,
    b = (n * g) / h;
  const first = report("첫째", a + b, one),
    second = report("둘째", m + n - a - b, two);
  const total = first.copper + second.copper,
    common = (f * h) / gcd(f, h);
  const cx = (common * e) / f,
    cy = (common * g) / h,
    small = Math.min(cx, cy),
    big = Math.max(cx, cy);
  const main = cx > cy ? "x" : "y",
    rest = cx > cy ? "y" : "x";
  const rhs = common * first.copper - small * total;
  const high = rhs / (big - small),
    low = total - high;
  const x = cx > cy ? high : low,
    y = total - x;
  const p = (100 * x) / m,
    q = (100 * y) / n;
  const part1 = (e * x) / f,
    part2 = (g * y) / h;
  if (
    !Number.isInteger(p) ||
    !Number.isInteger(q) ||
    !(p > 0 && p < 100 && q > 0 && q < 100)
  )
    throw Error("두 합금에 실제로 두 금속이 모두 들어 있어야 합니다.");
  const answer = `가 ${percent(p)}, 나 ${percent(q)}`;
  return {
    parameters: { m, n, e, f, g, h, one, two },
    branch: cx > cy ? "가에서 더 큰 비율을 사용" : "나에서 더 큰 비율을 사용",
    content: `구리와 아연만 고르게 섞인 합금 가 ${grams(m)}, 나 ${grams(n)}이 있다. 가에서는 $${u}$만큼, 나에서는 $${v}$만큼 떼어 함께 녹여 첫째 제품을 만들고, 남은 합금을 모두 녹여 둘째 제품을 만들었다. 만드는 동안 금속은 줄어들지 않았다. ${first.text}. ${second.text}. ${ask}.`,
    answer,
    steps: [
      `두 제품에 든 구리를 합치면 처음 두 합금에 든 구리가 모두 모인다. 또 첫째 제품에 들어간 구리를 따로 알면 두 합금에서 각각 얼마씩 왔는지 식으로 나타낼 수 있다. 그래서 먼저 두 기록을 구리의 무게로 바꾼다.`,
      `첫째 제품에는 가에서 $${m}\\times${u}=${a}\\,\\mathrm{g}$, 나에서 $${n}\\times${v}=${b}\\,\\mathrm{g}$이 들어갔다. 첫째 제품은 $${a}+${b}=${a + b}\\,\\mathrm{g}$이고, 둘째 제품은 $(${m}-${a})+(${n}-${b})=${m - a}+${n - b}=${m + n - a - b}\\,\\mathrm{g}$이다.`,
      first.work,
      second.work,
      `처음 가와 나에 든 구리를 각각 ${grams("x")}, ${grams("y")}이라 하면 두 제품에 들어간 구리를 합하여 $x+y=${first.copper}+${second.copper}=${total}$이다. 두 금속이 고르게 섞여 있으므로 가의 $${u}$을 떼면 가의 구리도 같은 비율만큼 들어간다. 나도 마찬가지이므로 첫째 제품에서 $${u}x+${v}y=${first.copper}$이다.`,
      `둘째 식의 양변에 분모의 최소공배수 $${common}$을 곱하면 $${coefficient(cx)}x+${coefficient(cy)}y=${common}\\times${first.copper}=${common * first.copper}$이다. $${rest}$의 계수를 맞추기 위해 전체 구리의 식을 $${small}$배 하면 $${coefficient(small)}x+${coefficient(small)}y=${small}\\times${total}=${small * total}$이다.`,
      `이렇게 계수를 맞춘 첫째 제품의 식에서 전체 구리의 식을 빼면 $(${big}-${small})${main}=${common * first.copper}-${small * total}=${rhs}$이다. $${big}-${small}=${big - small}>0$이므로 $${main}=${rhs}\\div${big - small}=${high}$이고 $${rest}=${total}-${high}=${low}$이다. 따라서 구리의 무게는 이 한 쌍으로 정해진다.`,
      `$0<${x}<${m}$, $0<${y}<${n}$이므로 두 합금에 모두 구리와 아연이 들어 있다. 첫째 제품의 구리는 $${x}\\times${u}+${y}\\times${v}=${part1}+${part2}=${first.copper}\\,\\mathrm{g}$이다. ${first.check}`,
      `둘째 제품의 구리는 $(${x}-${part1})+(${y}-${part2})=${x - part1}+${y - part2}=${second.copper}\\,\\mathrm{g}$이다. ${second.check} 따라서 두 기록에 모두 맞는다.`,
      `처음 두 합금에서 구리의 비율은 각각 $\\frac{${x}}{${m}}\\times100=${p}$, $\\frac{${y}}{${n}}\\times100=${q}$에서 얻는다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `첫째 제품 ${grams(a + b)}, 둘째 제품 ${grams(m + n - a - b)}에서 구리가 각각 ${grams(first.copper)}, ${grams(second.copper)}임을 구했다.`,
        `가와 나에서 가져온 양이 각각 ${grams(a)}과 ${grams(b)}임을 구했다.`,
        `제품별로 아연 ${grams(a + b - first.copper)}, ${grams(m + n - a - b - second.copper)}을 구한 뒤 각 무게에서 빼 구리의 무게로 바꾸었다.`,
        `가의 $${u}$만 사용했는데도 처음 무게 ${grams(m)}을 모두 첫째 제품에 포함했다.`,
      ),
      mark(
        `전체 구리 식 $x+y=${total}$과 첫째 제품의 식 $${u}x+${v}y=${first.copper}$를 세우고 차가 $${big - small}$인 계수로 해를 한 쌍으로 정했다.`,
        `첫째 제품에 들어간 구리 중 가에서 온 부분을 ${grams(`${u}x`)}으로 나타냈다.`,
        `첫째 제품의 식과 둘째 제품의 식 $${ratio(f - e, f)}x+${ratio(h - g, h)}y=${second.copper}$를 바로 연립했다.`,
        `첫째 제품의 구리 양을 계산하면서 가와 나에 같은 비율 $${u}$을 곱했다.`,
      ),
      mark(
        `가의 구리 ${grams(x)}, 나의 구리 ${grams(y)}으로 두 기록을 확인하고 각각의 원래 무게로 나누어 백분율을 구했다.`,
        `가에서 구리가 차지하는 비율 $\\frac{${x}}{${m}}$을 구했다.`,
        `처음 아연의 무게로 얻은 비율 ${percent(100 - p)}, ${percent(100 - q)}를 각각 $100\\%$에서 빼고 두 제품의 기록을 다시 계산했다.`,
        `처음 가의 구리 비율을 구하면서 가의 무게 ${grams(m)} 대신 두 합금의 전체 무게 ${grams(m + n)}으로 나누었다.`,
      ),
    ],
  };
}

const observation = (name: string) =>
  new RegExp(
    name +
      String.raw` 제품(?:에서 (구리|아연)의 무게는 전체의 \$([1-9]\d?)\\%\$이다|에 든 구리는 \$([1-9]\d{0,2})\\,\\mathrm\{g\}\$이다|에서 구리와 아연의 무게의 비는 \$([1-9]):([1-9])\$이다)`,
  );

export const alloys = medium({
  id: "reasoning-m2-reach-alloys",
  section: mixtures,
  title: "두 제품에 쓰인 합금",
  insight:
    "서로 다른 형식의 기록을 같은 금속의 무게로 바꾸고, 각 합금에서 꺼낸 비율을 그 안의 금속에 따로 적용해야 한다. 제품의 무게와 원래 합금의 무게도 구별해야 한다.",
  cases: batches.map(make),
  solve(content, figure) {
    const [mass, fractions, , one, two] = read(
      content,
      figure,
      /구리와 아연만 고르게 섞인 합금 가 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$, 나 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$이 있다/,
      /가에서는 \$\\frac\{([1-9])\}\{([2-9])\}\$만큼, 나에서는 \$\\frac\{([1-9])\}\{([2-9])\}\$만큼 떼어 함께 녹여 첫째 제품을 만들고, 남은 합금을 모두 녹여 둘째 제품을 만들었다/,
      "만드는 동안 금속은 줄어들지 않았다",
      observation("첫째"),
      observation("둘째"),
      ask,
    );
    const [M, N] = mass.map(Number),
      [e, f, g, h] = fractions.map(Number);
    if (e >= f || g >= h || e * h === f * g)
      throw Error("합금 두 종류를 나눌 비율이 맞지 않습니다.");
    // In units of 1/(fh) g, solve directly for the two original ZINC
    // percentages from product masses and zinc. No combined copper row.
    const scale = f * h,
      a = M * e * h,
      b = N * g * f,
      c = M * scale - a,
      d = N * scale - b;
    function zinc(values: string[], weight: number) {
      const [metal, p, cu, u, v] = values;
      if (cu) return [(weight - Number(cu) * scale) * 100, 1];
      if (p)
        return [weight * (metal === "아연" ? Number(p) : 100 - Number(p)), 1];
      return [100 * weight * Number(v), Number(u) + Number(v)];
    }
    const [z1, q1] = zinc(one, a + b),
      [z2, q2] = zinc(two, c + d);
    const det = (a * d - b * c) * q1 * q2;
    const x = 100 * det - (d * z1 * q2 - b * z2 * q1);
    const y = 100 * det - (a * z2 * q1 - c * z1 * q2);
    if (!(x / det > 0 && x / det < 100 && y / det > 0 && y / det < 100))
      throw Error("원래 합금에 두 금속이 필요합니다.");
    return `가 ${percent(ratio(x, det))}, 나 ${percent(ratio(y, det))}`;
  },
});
