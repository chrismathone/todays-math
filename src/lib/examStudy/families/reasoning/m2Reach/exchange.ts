import type { ReasoningCase } from "../types";
import {
  coefficient,
  grams,
  less,
  mark,
  medium,
  percent,
  ratio,
  read,
  salinity,
} from "./common";

// 가 starts with a solution, sometimes diluted with the same mass of water.
// For 나 they are concentration and mass, or salt mass and water mass.
const portions = [
  ["그대로", 6, 400, 22, 800, "차", 7, "이상"],
  ["그대로", 8, 400, 24, 800, "차", 5, "미만"],
  ["그대로", 4, 600, 16, 300, "비", 2, "초과"],
  ["그대로", 2, 700, 16, 350, "비", 2, "이하"],
  ["희석", 4, 200, 18, 800, "차", 7, "초과"],
  ["희석", 4, 225, 20, 300, "차", 3, "이하"],
  ["희석", 8, 250, 24, 250, "비", 2, "이상"],
  ["희석", 4, 450, 20, 450, "비", 2, "미만"],
  ["용해", 6, 450, 72, 228, "차", 7, "이상"],
  ["용해", 2, 500, 220, 780, "차", 7, "미만"],
  ["용해", 4, 900, 99, 351, "비", 3, "초과"],
  ["용해", 2, 500, 30, 220, "비", 2, "이하"],
] as const;
const swap =
  "자연수 $x$에 대하여 두 그릇에서 각각 $50x\\,\\mathrm{g}$을 덜어 낸 뒤 서로 바꾸어 붓고 잘 섞었다";
const after = "이때 가의 농도는 $u\\%$, 나의 농도는 $v\\%$이다";
const ask =
  "한 그릇에서 덜어 낸 양으로 가능한 값을 모두 구하고 그 이유를 설명하시오";

function make([
  source,
  rate,
  mass,
  right,
  amount,
  metric,
  target,
  rule,
]: (typeof portions)[number]): ReasoningCase {
  const a = (mass * rate) / 100,
    b = source === "용해" ? right : (right * amount) / 100;
  const m = source === "희석" ? 2 * mass : mass,
    n = source === "용해" ? right + amount : amount;
  const p = (100 * a) / m,
    q = (100 * b) / n;
  const limit = Math.floor(Math.min(m, n) / 50);
  const diff = q - p,
    net = diff / 2;
  const up = (100 * net) / m,
    down = (100 * net) / n;
  const quotient = metric === "비",
    outer = rule === "이상" || rule === "초과";
  const k = quotient ? target : 1,
    h = quotient ? 0 : target;
  const equal = rule === "이상" || rule === "이하";
  const le = less(equal),
    ge = equal ? "\\ge " : ">";
  const op = outer ? ge : le;
  const join = outer ? "또는" : "그리고";
  const left = q - k * p - h,
    lc = down + k * up,
    r = k * q + h - p,
    rc = up + k * down;
  const before = outer
    ? Math.floor((left - Number(!equal)) / lc)
    : Math.ceil((left + Number(!equal)) / lc);
  const later = outer
    ? Math.ceil((r + Number(!equal)) / rc)
    : Math.floor((r - Number(!equal)) / rc);
  const keep = Array.from({ length: limit }, (_, i) => i + 1).filter((x) =>
    outer ? x <= before || x >= later : x >= before && x <= later,
  );
  if (!Number.isInteger(up) || !Number.isInteger(down) || !keep.length)
    throw Error("농도를 바꾸는 양과 가능한 교환량을 확인하세요.");
  const answer = keep.map((x) => grams(50 * x)).join(", ");
  const leftSource = `가에는 ${percent(rate)} 소금물 ${grams(mass)}${source === "희석" ? "이 있고 여기에 같은 양의 물을 섞었다" : "이 있다"}`;
  const rightSource =
    source === "용해"
      ? `나에는 물 ${grams(amount)}에 소금 ${grams(right)}을 녹였다`
      : `나에는 ${percent(right)} 소금물 ${grams(amount)}이 있다`;
  const comparison = quotient
    ? "앞의 수를 뒤의 수로 나눈 값"
    : "앞의 수에서 뒤의 수를 뺀 값";
  const u = `${p}+${coefficient(up)}x`,
    v = `${q}-${coefficient(down)}x`;
  const relation = (z: string) =>
    quotient ? `${target}${z}` : `${z}+${target}`;
  const expanded = (z: number, change: number) =>
    quotient
      ? `${target}(${z}${change > 0 ? "+" : ""}${coefficient(change)}x)`
      : `${z}${change > 0 ? "+" : ""}${coefficient(change)}x+${h}`;
  const check = (x: number) => {
    const v1 = p + up * x,
      v2 = q - down * x;
    const high = Math.max(v1, v2),
      low = Math.min(v1, v2);
    const value = quotient ? ratio(high, low) : String(high - low);
    const compare = quotient ? high - k * low : high - low - target;
    return `$x=${x}$이면 $u=${p}+${up}\\times${x}=${v1}$, $v=${q}-${down}\\times${x}=${v2}$이다. $${high}${quotient ? "\\div" : "-"}${low}=${value}${compare === 0 ? "" : `${compare > 0 ? ">" : "<"}${target}`}$이므로 조건에 맞는다.`;
  };
  return {
    parameters: { source, rate, mass, right, amount, metric, target, rule },
    branch: quotient
      ? outer
        ? "농도의 비가 큰 두 구간"
        : "농도의 비가 작은 한 구간"
      : outer
        ? "농도 차가 큰 두 구간"
        : "농도 차가 작은 한 구간",
    content: `${leftSource}. ${rightSource}. ${swap}. ${after}. $u$, $v$를 큰 순서로 쓸 때 ${comparison}은 $${target}$ ${rule}이다. ${ask}.`,
    answer,
    steps: [
      `서로 같은 양을 내보내고 받으므로 각 그릇의 소금물 양은 그대로이다. 소금의 양만 얼마나 바뀌는지 구하면 된다. 맞바꾼 양에 따라 더 진한 쪽이 달라질 수 있다.`,
      `가에 든 소금은 $${mass}\\times\\frac{${rate}}{100}=${a}\\,\\mathrm{g}$이다. ${source === "희석" ? `물을 더해도 소금은 그대로이고 전체는 $${mass}+${mass}=${m}\\,\\mathrm{g}$이므로 $\\frac{${a}}{${m}}\\times100=${p}$에서 농도는 ${percent(p)}이다.` : `처음 농도는 ${percent(p)}이다.`} ${source === "용해" ? `나의 소금물은 전체가 $${amount}+${right}=${n}\\,\\mathrm{g}$이고 소금이 ${grams(b)}이므로 $\\frac{${b}}{${n}}\\times100=${q}$에서 농도는 ${percent(q)}이다.` : `나에 든 소금은 $${n}\\times\\frac{${q}}{100}=${b}\\,\\mathrm{g}$이다.`}`,
      `두 그릇 모두에서 덜 수 있어야 하므로 $50x\\le ${Math.min(m, n)}$이다. 전부 덜어 내도 같은 양을 돌려받으므로 $1\\le x\\le ${Math.min(m, n)}\\div50=${limit}$이다. 가에서 나로 가는 소금은 $50x\\times\\frac{${p}}{100}=${coefficient(p / 2)}x\\,\\mathrm{g}$이고 반대쪽으로 가는 소금은 $50x\\times\\frac{${q}}{100}=${coefficient(q / 2)}x\\,\\mathrm{g}$이다.`,
      `가에서는 소금이 $(${q / 2}-${p / 2})x=${coefficient(net)}x\\,\\mathrm{g}$ 늘고 나에서는 그만큼 줄어든다. 따라서 $u=\\frac{${a}+${net}x}{${m}}\\times100=${u}$, $v=\\frac{${b}-${net}x}{${n}}\\times100=${v}$이다. $x$가 커질수록 $v$는 작아지지만 $x=${limit}$에서도 $v=${q}-${down}\\times${limit}=${q - down * limit}>0$이고 $u>${p}>0$이다.`,
      `${quotient ? "두 수 모두 양수이므로 작은 값으로 나누어도 되고, 작은 값을 양변에 곱해도 부등호의 방향이 바뀌지 않는다. " : ""}${outer ? "앞의 수가 어느 쪽이든 조건을 만족하면 되므로 두 비교 중 하나라도 성립하면 된다." : "큰 수를 앞에 놓은 결과가 한도를 지키면 순서를 바꾼 결과도 그보다 크지 않다. 어느 쪽이 앞에 올지 모르므로 두 비교가 모두 성립해야 한다."} 즉 $v${op}${relation("u")}$ ${join} $u${op}${relation("v")}$이다.`,
      `첫 번째 부등식은 $${v}${op}${expanded(p, up)}$이다. $x$가 있는 항을 왼쪽에 모으면 $-(${down}+${k * up})x${op}${k * p + h}-${q}$, 즉 $-${lc}x${op}${-left}$이다. 음수 $-${lc}$로 나누면 부등호가 뒤집혀 $x${outer ? le : ge}${ratio(left, lc)}$이다. $x$가 정수이므로 $x${outer ? "\\le " : "\\ge "}${before}$이다.`,
      `두 번째 부등식은 $${u}${op}${expanded(q, -down)}$이다. 정리하면 $(${up}+${k * down})x${op}${k * q + h}-${p}$, 즉 $${rc}x${op}${r}$이다. 양수 $${rc}$으로 나누면 $x${op}${ratio(r, rc)}$이므로 정수인 $x$는 $x${outer ? "\\ge " : "\\le "}${later}$이다.`,
      `두 조건 중 ${outer ? "하나라도" : "둘 다"} 만족하는 수를 $1$부터 $${limit}$까지에서 고른다. 비교한 값이 $${target}$과 같으면 ${equal ? "포함한다" : "제외한다"}. 따라서 후보는 $${keep.join(",")}$뿐이다.`,
      ...keep.map(check),
      `후보마다 $50x\\,\\mathrm{g}$을 덜어 낼 수 있고 두 방향의 비교를 모두 조사했다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `각각 ${grams(m)}, ${grams(n)}이 유지되고 가의 소금은 ${grams(`${net}x`)}만큼 늘어 $u=${u}$, $v=${v}$가 됨을 보였다.`,
        `가와 나에 처음 든 소금이 각각 ${grams(a)}, ${grams(b)}임을 구했다.`,
        `교환 후 가의 소금을 남은 소금과 들어온 소금으로 나눠 $(${m}-50x)\\times\\frac{${p}}{100}+50x\\times\\frac{${q}}{100}$으로 구하고 나에 남은 소금도 같은 방식으로 구했다.`,
        `가에서 내보낸 소금을 빼지 않고 ${grams(a)}에 들어온 소금만 더했다.`,
      ),
      mark(
        `$v${op}${relation("u")}$와 $u${op}${relation("v")}$를 세워 ${outer ? "어느 하나만 맞아도" : "둘 다 맞아야"} 되는 이유를 설명했다.`,
        `나의 농도가 더 클 때 $${v}${op}${expanded(p, up)}$로 비교했다.`,
        `$${u}=${v}$에서 $x=${ratio(diff, up + down)}$를 경계로 두 수의 순서를 나누어 각각 비교했다.`,
        `$x=${limit}$에서 $u=${p + up * limit}$, $v=${q - down * limit}$인데도 나의 농도가 항상 높다고 보았다.`,
      ),
      mark(
        `두 부등식의 정수 경계 $${before}$, $${later}$를 구하고 $1\\le x\\le ${limit}$의 후보마다 농도를 검산했다.`,
        `음수 $-${lc}$로 나눌 때 부등호를 바꾸어 $x${outer ? le : ge}${ratio(left, lc)}$를 얻었다.`,
        `가능한 양을 ${grams(50)}부터 ${grams(50 * limit)}까지 ${grams(50)} 간격으로 모두 대입해 두 농도와 비교 결과를 표에 적었다.`,
        `비교 결과가 $${target}$과 같은 $x=${left % lc === 0 ? left / lc : r / rc}$를 ${equal ? "제외했다" : "포함했다"}.`,
      ),
    ],
  };
}

export const exchange = medium({
  id: "reasoning-m2-reach-exchange",
  section: salinity,
  title: "맞바꾼 소금물의 양",
  insight:
    "소금물의 양은 그대로인데도 두 그릇에서 농도가 바뀌는 폭은 다르다. 어느 쪽이 더 진한지 미리 정할 수 없으므로 비교 방향과 등호를 함께 판단해야 한다.",
  cases: portions.map(make),
  solve(content, figure) {
    const [[p, amt, action], [water, salt, q, second], , , [how, goal, rule]] =
      read(
        content,
        figure,
        /가에는 \$([1-9]\d?)\\%\$ 소금물 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$(이 있다|이 있고 여기에 같은 양의 물을 섞었다)/,
        /나에는 (?:물 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$에 소금 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$을 녹였다|\$([1-9]\d?)\\%\$ 소금물 \$([1-9]\d{1,2})\\,\\mathrm\{g\}\$이 있다)/,
        swap,
        after,
        /\$u\$, \$v\$를 큰 순서로 쓸 때 (앞의 수를 뒤의 수로 나눈 값|앞의 수에서 뒤의 수를 뺀 값)은 \$([1-9])\$ (이상|초과|이하|미만)이다/,
        ask,
      );
    const m = Number(amt) * (action === "이 있다" ? 1 : 2),
      n = q ? Number(second) : Number(salt) + Number(water);
    const firstSalt = Number(p) * Number(amt),
      secondSalt = q ? Number(q) * n : 100 * Number(salt);
    // Amounts are hundredths of a gram. Count all possible transfers and
    // rebuild each mixture from the retained portion and the incoming one.
    const found: string[] = [];
    for (let size = 50; size <= m && size <= n; size += 50) {
      const first = (firstSalt * (m - size) * n + secondSalt * size * m) * n;
      const last = (secondSalt * (n - size) * m + firstSalt * size * n) * m;
      const big = Math.max(first, last),
        small = Math.min(first, last);
      const gap = how.includes("나눈")
        ? big - small * Number(goal)
        : big - small - m * m * n * n * Number(goal);
      if (
        rule === "이상"
          ? gap >= 0
          : rule === "초과"
            ? gap > 0
            : rule === "이하"
              ? gap <= 0
              : gap < 0
      )
        found.push(grams(size));
    }
    if (!found.length) throw Error("조건에 맞는 교환량이 없습니다.");
    return found.join(", ");
  },
});
