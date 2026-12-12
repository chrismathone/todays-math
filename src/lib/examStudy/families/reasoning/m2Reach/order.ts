import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  grams,
  less,
  mark,
  percent,
  ratio,
  read,
  salinity,
  signed,
} from "./common";

// A number in the third column describes extra water or a multiple.
const batches = [
  [6, 300, ["같음"], 4, 8, 20, true, true],
  [3, 300, ["같음"], 4, 5, 14, true, false],
  [9, 300, ["같음"], 4, 10, 20, false, true],
  [5, 360, ["같음"], 3, 7, 15, false, false],
  [2, 300, ["배수", 2], 2, 5, 10, true, true],
  [5, 300, ["배수", 3], 3, 7, 20, true, false],
  [10, 280, ["배수", 2], 2, 13, 22, false, true],
  [5, 320, ["배수", 2], 2, 8, 14, false, false],
  [5, 480, ["추가", 40], 4, 7, 24, true, true],
  [7, 400, ["추가", 10], 4, 8, 20, true, false],
  [5, 420, ["추가", 70], 2, 10, 20, false, true],
  [10, 440, ["추가", 90], 2, 13, 24, false, false],
] as const;
const finish = "남은 소금물에 다른 한 가지를 전부 넣고 잘 섞었다";
const ask = "가능한 자연수 $x$를 모두 구하고 그 이유를 설명하시오";

function make([
  p,
  m,
  water,
  r,
  l,
  h,
  left,
  right,
]: (typeof batches)[number]): ReasoningCase {
  const amount =
    water[0] === "같음"
      ? "그와 무게가 같은"
      : water[0] === "배수"
        ? `무게가 소금의 $${water[1]}$배인`
        : `소금보다 ${grams(water[1])} 무거운`;
  const d = water[0] === "배수" ? water[1] : 1,
    c = water[0] === "추가" ? water[1] : 0;
  const w = `${coefficient(d)}x${signed(c)}`;
  const a = (m * p) / 100;
  const s = m + r * c,
    u = 1 + r * d,
    t = m + c,
    v = d + r;
  const S = `${s}+${u}x`,
    T = `${t}+${v}x`;
  const lower = 100 - l * u,
    lowRhs = l * s - 100 * a;
  const upper = 100 * r - h * v,
    highRhs = h * t - 100 * a;
  const lo = lowRhs / lower,
    hi = highRhs / upper;
  const min = lo + Number(!left),
    max = hi - Number(!right);
  if (
    lower <= 0 ||
    upper <= 0 ||
    !Number.isInteger(lo) ||
    !Number.isInteger(hi) ||
    min >= max
  )
    throw Error("두 순서에서 서로 다른 정수 경계가 필요합니다.");
  const A = less(left),
    B = less(right);
  const answer = `$x=${Array.from({ length: max - min + 1 }, (_, i) => min + i).join(",")}$`;
  const denominator =
    water[0] === "같음"
      ? `분모는 둘 다 $${S}$로 같다.`
      : `소금을 먼저 넣을 때의 분모에서 물을 먼저 넣을 때의 분모를 빼면 $(${S})-(${T})=${c ? s - t : `${coefficient(u - v)}x`}>0$이다.`;
  const outside = (below: boolean) => {
    const x = below ? min - 1 : max + 1,
      value = below ? l : h;
    const num = 100 * (a + (below ? 1 : r) * x),
      den = below ? s + u * x : t + v * x;
    const which = below ? "소금" : "물";
    const reason =
      num === value * den
        ? "등호가 허용되지 않아"
        : below
          ? "최소 농도에 미치지 못해"
          : "최대 농도를 넘어";
    return `$x=${x}$일 때 ${which}을 먼저 넣으면 $y=\\frac{100(${a}+${below ? x : `${r}\\times${x}`})}{${below ? s : t}+${below ? u : v}\\times${x}}=\\frac{${num}}{${den}}$이다. $${num}${num === value * den ? "=" : below ? "<" : ">"}${value}\\times${den}=${value * den}$이므로 ${reason} 제외된다.`;
  };
  const check = (x: number) => {
    const liquid = d * x + c;
    const den1 = m + x + r * liquid,
      den2 = m + liquid + r * x;
    const num1 = 100 * (a + x),
      num2 = 100 * (a + r * x);
    return `$x=${x}$이면 준비한 물은 ${grams(d === 1 && !c ? liquid : `${d === 1 ? x : `${d}\\times${x}`}${signed(c)}=${liquid}`)}이다. 소금을 먼저 넣으면 $y=\\frac{(${a}+${x})\\div${r}}{(${m}+${x})\\div${r}+${liquid}}\\times100=${ratio(num1, den1)}$이다. 물을 먼저 넣으면 $y=\\frac{${a}\\div${r}+${x}}{(${m}+${liquid})\\div${r}+${x}}\\times100=${ratio(num2, den2)}$이다. 실제로 $${l}${A}${ratio(num1, den1)}<${ratio(num2, den2)}${B}${h}$이다.`;
  };
  return {
    parameters: { p, m, water, r, l, h, left, right },
    branch:
      water[0] === "같음"
        ? "두 순서의 전체 무게가 같음"
        : water[0] === "배수"
          ? "전체 무게의 차가 소금의 양에 비례"
          : "전체 무게의 차가 일정",
    content: `${percent(p)} 소금물 ${grams(m)}이 있다. 소금 ${grams("x")}과 ${amount} 물을 준비했다. 둘 중 하나를 전부 넣고 잘 섞은 다음 소금물의 $\\frac{1}{${r}}$만 남겼다. ${finish}. 마지막 농도를 $y\\%$라 하면 어느 쪽을 먼저 넣어도 $${l}${A}y${B}${h}$이다. ${ask}.`,
    answer,
    steps: [
      `먼저 넣은 재료는 일부만 남고 나중에 넣은 재료는 전부 남는다. 잘 섞고 나누므로 소금도 전체 소금물과 같은 비율로 남는다. 처음 소금은 $${m}\\times\\frac{${p}}{100}=${a}\\,\\mathrm{g}$이고 준비한 물은 ${grams(c ? `(${w})` : w)}이다.`,
      `소금을 먼저 넣으면 소금과 소금물은 모두 ${grams("x")}씩 늘어난다. 남은 소금은 ${grams(`\\frac{${a}+x}{${r}}`)}이고 남은 소금물은 ${grams(`\\frac{${m}+x}{${r}}`)}이다. 물을 더하면 소금은 그대로이고 전체만 물의 양만큼 늘어난다.`,
      `농도를 구할 때 분자와 분모에 $${r}$을 곱하면 분자는 $${a}+x$, 분모는 $${m}+x+${r}(${w})=${S}$가 된다. 따라서 소금을 먼저 넣었을 때는 $y=\\frac{100(${a}+x)}{${S}}$이다.`,
      `물을 먼저 넣으면 소금은 그대로이고 전체는 ${grams(`(${m}+${w})`)}이다. 일부만 남기고 소금을 넣은 뒤 소금은 ${grams(`(\\frac{${a}}{${r}}+x)`)}, 전체는 ${grams(`(\\frac{${m}+${w}}{${r}}+x)`)}이다. 같은 방법으로 분자와 분모에 $${r}$을 곱하면 분모는 $${m}+${w}+${r}x=${T}$이므로 $y=\\frac{100(${a}+${r}x)}{${T}}$이다.`,
      `$x\\ge1$이므로 두 분모는 모두 양수이고 $0<${a}+x<${a}+${r}x$이다. ${denominator} 소금을 먼저 넣으면 분자가 더 작고 분모는 같거나 더 크므로 그때의 농도가 항상 더 낮다. 이 낮은 농도에서 아래쪽 조건만, 더 높은 농도에서 위쪽 조건만 확인하면 두 순서에서 모두 맞는다.`,
      `낮은 농도에 대한 조건은 $${l}${A}\\frac{100(${a}+x)}{${S}}$이다. 양수인 분모를 양변에 곱하면 $${l}(${S})${A}100(${a}+x)$이다. 괄호를 풀면 $${l * s}+${l * u}x${A}${100 * a}+100x$이므로 $${l * s}-${100 * a}${A}(100-${l * u})x$이다. 따라서 $${lowRhs}${A}${lower}x$이다. 양변을 양수 $${lower}$로 나누면 $${lowRhs}\\div${lower}=${lo}${A}x$이다.`,
      `높은 농도에 대한 조건은 $\\frac{100(${a}+${r}x)}{${T}}${B}${h}$이다. 양수인 분모를 곱하면 $100(${a}+${r}x)${B}${h}(${T})$이다. 괄호를 풀면 $${100 * a}+${100 * r}x${B}${h * t}+${h * v}x$이므로 $(${100 * r}-${h * v})x${B}${h * t}-${100 * a}$이다. 따라서 $${upper}x${B}${highRhs}$이다. 양변을 양수 $${upper}$로 나누면 $x${B}${highRhs}\\div${upper}=${hi}$이다.`,
      `두 조건을 합치면 $${lo}${A}x${B}${hi}$이다. 작은 끝 $${lo}$은 ${left ? "포함하고" : "제외하고"} 큰 끝 $${hi}$은 ${right ? "포함하므로" : "제외하므로"} 자연수는 $${min}$부터 $${max}$까지이다. ${outside(true)} ${outside(false)}`,
      check(min),
      check(max),
      `분모가 양수인 것을 확인하고 양변에 같은 양수를 곱하거나 나누었으므로 모든 계산을 거꾸로 할 수 있다. 두 끝 사이의 자연수도 두 순서에서 모두 조건을 만족한다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `남긴 비율 $\\frac{1}{${r}}$을 소금과 전체에 함께 적용하여 두 농도의 분모 $${S}$, $${T}$와 분자 $100(${a}+x)$, $100(${a}+${r}x)$를 구했다.`,
        `처음 소금이 ${grams(a)}이고 소금을 먼저 넣고 일부만 남기면 ${grams(`\\frac{${a}+x}{${r}}`)}이 남음을 구했다.`,
        `처음 물 ${grams(m - a)}과 소금 ${grams(a)}을 따로 추적해 마지막에 둘을 합하여 전체 무게를 구했다.`,
        `먼저 넣은 소금 ${grams("x")}이 전부 남는다고 하여 남은 소금의 양을 ${grams(`(\\frac{${a}}{${r}}+x)`)}으로 보았다.`,
      ),
      mark(
        `$x\\ge1$에서 두 분모의 크기와 $${a}+x<${a}+${r}x$를 함께 따져 어느 순서가 낮은 농도와 높은 농도를 정하는지 밝혔다.`,
        `소금을 먼저 넣으면 마지막에 남는 소금의 양이 ${grams(`\\frac{${coefficient(r - 1)}x}{${r}}`)}만큼 더 적음을 확인했다.`,
        `어느 쪽이 더 진한지 비교하지 않고 두 순서에 $${l}${A}y${B}${h}$를 각각 적용한 네 부등식을 모두 풀어 공통 범위를 구했다.`,
        `소금을 먼저 넣어도 $y${B}${h}$이면 충분하다고 보고 물을 먼저 넣을 때 더 높은 농도를 놓쳤다.`,
      ),
      mark(
        `$${lowRhs}${A}${lower}x$, $${upper}x${B}${highRhs}$를 풀고 $${min}$부터 $${max}$까지의 자연수가 두 조건을 모두 만족함을 확인했다.`,
        `낮은 농도에서 $${lo}${A}x$를 얻고 작은 끝의 포함 여부를 판정했다.`,
        `목표 농도 ${percent(l)}, ${percent(h)}에 필요한 소금과 실제로 남는 소금의 차를 비교하여 가능한 자연수와 바로 바깥의 정수를 검산했다.`,
        `물부터 넣었을 때 농도가 ${percent(h)}인 $x=${hi}$를 ${right ? "제외했다" : "포함했다"}.`,
      ),
    ],
  };
}

export const order = advanced({
  id: "reasoning-m2-reach-order",
  section: salinity,
  title: "두 재료를 넣은 뒤의 농도",
  insight:
    "먼저 넣은 재료가 일부만 남아 두 순서에서 소금의 양은 물론 전체 무게도 달라질 수 있다. 어느 순서가 더 진한지 밝히고 두 경계의 등호를 따로 확인해야 한다.",
  cases: batches.map(make),
  solve(content, figure) {
    const [[p, start], [relation, factor, extra], [divisor], , [lo, L, H, hi]] =
      read(
        content,
        figure,
        /\$([1-9]\d?)\\%\$ 소금물 \$([1-9]\d\d)\\,\\mathrm\{g\}\$이 있다/,
        /소금 \$x\\,\\mathrm\{g\}\$과 (그와 무게가 같은|무게가 소금의 \$([2-4])\$배인|소금보다 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$ 무거운) 물을 준비했다/,
        /둘 중 하나를 전부 넣고 잘 섞은 다음 소금물의 \$\\frac\{1\}\{([2-4])\}\$만 남겼다/,
        finish,
        /마지막 농도를 \$y\\%\$라 하면 어느 쪽을 먼저 넣어도 \$([1-9]\d?)(<|\\le )y(<|\\le )([1-9]\d?)\$이다/,
        ask,
      );
    const m = Number(start),
      r = Number(divisor),
      l = Number(lo),
      h = Number(hi);
    if (!relation || l >= h || h > 25) throw Error("농도 범위를 확인하세요.");
    // Use hundredths of a gram times r for both water and salt. For
    // x >= m+extra, even ignoring the initial salt, water first gives at
    // least 100r/(1+factor+r) percent, always above 25 in this grammar.
    const salt = Number(p) * m,
      water = m * 100 - salt;
    const valid: number[] = [];
    for (let x = 1; x < m + Number(extra || 0); x++) {
      const add = 100 * x,
        pour = 100 * (x * Number(factor || 1) + Number(extra || 0));
      const orders = [
        [salt + add, water + r * pour],
        [salt + r * add, water + pour],
      ];
      if (
        orders.every(
          ([a, b]) =>
            100 * a >= l * (a + b) + Number(L === "<") &&
            100 * a <= h * (a + b) - Number(H === "<"),
        )
      )
        valid.push(x);
    }
    if (!valid.length)
      throw Error("어느 순서에서나 가능한 소금의 양이 없습니다.");
    return `$x=${valid.join(",")}$`;
  },
});
