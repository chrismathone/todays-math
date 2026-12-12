import type { ReasoningCase } from "../types";
import {
  advanced,
  applicationSection,
  coefficient,
  mark,
  read,
  tuples,
} from "./common";

const shipments = [
  [41, 9, 7, 20, 2, 18, 3, "일반", "적게"],
  [42, 11, 6, 42, 2, 16, 3, "일반", "많게"],
  [42, 9, 6, 26, 2, 12, 3, "일반", "차", 25],
  [33, 9, 6, 48, 4, 32, 6, "일반", "짝수"],
  [42, 9, 8, 54, 1, 14, 4, "가", "적게"],
  [28, 7, 6, 46, 2, 8, 3, "가", "많게"],
  [38, 11, 6, 46, 1, 16, 2, "가", "차", 20],
  [29, 7, 9, 50, 2, 30, 4, "가", "짝수"],
  [47, 10, 8, 14, 1, 8, 2, "나", "적게"],
  [33, 9, 6, 42, 3, 6, 7, "나", "많게"],
  [46, 10, 11, 46, 4, 32, 8, "나", "차", 26],
  [37, 13, 8, 44, 4, 16, 7, "나", "짝수"],
] as const;

const unit =
  "차 한 대의 요금은 기본요금에 실은 상자 수만큼 상자당 요금을 더한 값이고 금액은 천 원 단위이다";
const ask =
  "총요금의 최솟값과 그때 가능한 (가의 상자 수, 나의 상자 수)를 모두 구하고 그 이유를 설명하시오";

function restriction(
  n: number,
  kind: "적게" | "많게" | "차" | "짝수",
  gap?: number,
) {
  if (kind === "짝수") {
    const hi = n - (n % 2);
    return {
      text: "가에 맡기는 상자 수는 짝수여야 한다",
      lo: 0,
      hi,
      work: `$0$도 짝수이므로 $x$는 $0$부터 $${hi}$까지의 짝수이다. 각 구간에서 마지막 수가 홀수이면 바로 앞의 짝수로 내린다.`,
    };
  }
  if (kind === "차") {
    if (!gap) throw Error("상자 수의 차가 필요합니다.");
    const lo = Math.ceil((n - gap) / 2),
      hi = Math.floor((n + gap) / 2);
    return {
      text: `두 업체에 맡기는 상자 수의 차는 $${gap}$개 이하여야 한다`,
      lo,
      hi,
      work: `두 수의 차는 어느 쪽이 더 많은지에 관계없이 $${gap}$ 이하여야 한다. $-${gap}\\le x-(${n}-x)\\le ${gap}$에서 $${n - gap}\\le 2x\\le ${n + gap}$이므로 정수 $x$의 범위는 $${lo}\\le x\\le ${hi}$이다.`,
    };
  }
  const less = kind === "적게",
    lo = less ? 0 : Math.floor(n / 2) + 1,
    hi = less ? Math.ceil(n / 2) - 1 : n;
  const sign = less ? "<" : ">";
  return {
    text: `가에 맡기는 상자 수가 나에 맡기는 상자 수보다 ${less ? "적어야" : "많아야"} 한다`,
    lo,
    hi,
    work: `$x${sign}${n}-x$에서 $2x${sign}${n}$이다. $${less ? `2\\times${hi}=${2 * hi}<${n}$이지만 $2\\times${hi + 1}=${2 * (hi + 1)}\\ge ${n}` : `2\\times${lo - 1}=${2 * (lo - 1)}\\le ${n}$이지만 $2\\times${lo}=${2 * lo}>${n}`}$이므로 $${lo}\\le x\\le ${hi}$이다.`,
  };
}

function bill(
  load: number,
  cars: number,
  base: number,
  price: number,
  deal: boolean,
) {
  if (!cars) return { text: "0", total: 0 };
  const discounted = deal && cars > 1;
  const fixed = discounted ? base + ((cars - 1) * base) / 2 : cars * base;
  const detail = discounted
    ? `${base}+${base / 2}\\times${cars - 1}`
    : `${base}\\times${cars}`;
  return {
    text: `${detail}+${price}\\times${load}=${fixed + price * load}`,
    total: fixed + price * load,
  };
}

function loading(name: string, boxes: number, cap: number, cars: number) {
  if (!cars) return `${name} 업체에는 상자를 맡기지 않으므로 차도 쓰지 않는다.`;
  if (cars === 1)
    return `${name} 업체에는 $${boxes}\\le ${cap}$이므로 한 대에 모두 싣는다.`;
  return `${name} 업체에서는 앞의 $${cars - 1}$대에 $${cap}$개씩, 마지막 차에 $${boxes}-${cap}\\times${cars - 1}=${boxes - cap * (cars - 1)}$개를 싣는다.`;
}

function make([
  n,
  c,
  d,
  a,
  r,
  b,
  s,
  deal,
  kind,
  gap,
]: (typeof shipments)[number]): ReasoningCase {
  const { lo, hi, text, work } = restriction(n, kind, gap);
  const half = deal === "가" ? a / 2 : b / 2;
  const discount =
    deal === "일반"
      ? "모든 차에 이 요금을 적용한다"
      : `${deal} 업체만 두 번째 차부터 기본요금을 반값으로 낮춘다`;
  const options = [];
  for (let i = 0; i <= Math.ceil(hi / c); i++) {
    const low = Math.max(lo, i ? (i - 1) * c + 1 : 0),
      high = Math.min(hi, i * c);
    const x = kind === "짝수" ? high - (high % 2) : high;
    if (x < low) continue;
    const y = n - x,
      j = Math.ceil(y / d);
    const left = bill(x, i, a, r, deal === "가"),
      right = bill(y, j, b, s, deal === "나");
    const cost = left.total + right.total;
    const range =
      i === 0
        ? `가를 이용하지 않으면 $x=0$이다.`
        : `가 업체의 차가 $${i}$대 필요한 조건은 $${(i - 1) * c}<x\\le ${i * c}$이다. 상자 수 조건까지 맞추면 이 중 가장 큰 값은 $x=${x}$이다.`;
    const rest = y
      ? `나에 맡길 상자 수는 $${n}-${x}=${y}$이고 $${d}\\times${j - 1}=${d * (j - 1)}<${y}\\le ${d}\\times${j}=${d * j}$이므로 $${j}$대가 필요하다.`
      : `나에는 $${n}-${x}=0$개를 맡기므로 차가 필요 없다.`;
    options.push({
      x,
      y,
      i,
      j,
      cost,
      detail: `${range} ${rest} 가 업체의 요금은 $${left.text}$, 나 업체의 요금은 $${right.text}$이므로 합계는 $${left.total}+${right.total}=${cost}$이다.`,
    });
  }
  const best = Math.min(...options.map((o) => o.cost));
  const wins = options.filter((o) => o.cost === best);
  const first = wins[0];
  const list = tuples(wins.map((o) => [o.x, o.y]));
  const answer = `최소 $${best * 1000}$원, ${list}`;
  return {
    parameters:
      gap === undefined
        ? { n, c, d, a, r, b, s, deal, kind }
        : { n, c, d, a, r, b, s, deal, kind, gap },
    branch: {
      적게: "가에 절반보다 적게",
      많게: "가에 절반보다 많이",
      차: "차이로 양쪽 끝 제한",
      짝수: "짝수로 한정",
    }[kind],
    content: `상자 $${n}$개를 운송 업체 가와 나를 이용해 모두 보낸다. 아래 조건에 맞으면 한 업체만 이용해도 된다. ${unit}. (한 대의 최대 상자 수, 기본요금, 상자당 요금)은 가 업체가 $(${c},${a},${r})$, 나 업체가 $(${d},${b},${s})$이다. ${discount}. ${text}. ${ask}.`,
    answer,
    steps: [
      `한 업체에 맡긴 상자 수가 같으면 차를 더 써도 상자당 요금의 합은 같다. ${deal === "일반" ? `기본요금은 한 대마다 가 업체에서 $${a}$, 나 업체에서 $${b}$씩 든다.` : `${deal} 업체는 첫 차 이후에도 기본요금이 한 대마다 $${deal === "가" ? a : b}\\div2=${half}$씩 든다.`} 차를 늘리면 기본요금의 합은 반드시 커지므로 각 업체에서 필요한 최소 대수만 쓴다.`,
      `가에 맡기는 상자 수를 $x$라 하면 나에 맡기는 상자 수는 $${n}-x$이다. ${work}`,
      `가 업체의 차 대수가 같을 때 상자당 요금의 합은 $${coefficient(r)}x+${s}(${n}-x)=${s * n}-${coefficient(s - r)}x$이다. 가에 상자를 한 개 더 맡길 때마다 $${s}-${r}=${s - r}$씩 줄고 나 업체의 차 대수는 줄거나 그대로이다. 따라서 가 업체의 차 대수가 같은 배분 중에서는 허용되는 가장 큰 $x$에서만 합계가 가장 작다.`,
      `가 업체의 차 한 대에 $${c}$개까지 실을 수 있으므로 차가 한 대 더 필요해지는 경계는 $${c}$의 배수 바로 다음이다. 상자 수는 $${lo}$개부터 $${hi}$개까지이므로 조건이 허용하는 각 구간의 마지막 수에서만 요금을 계산한다.`,
      ...options.map((o) => o.detail),
      `계산한 합계는 $${options.map((o) => o.cost).join(",")}$이고 가장 작은 값은 $${best}$이다. 구간 안의 다른 배분은 그 구간에서 계산한 합계보다 반드시 비싸다.`,
      ...wins.map(
        ({ x, y, i, j }) =>
          `$(${x},${y})$에서는 $${x}+${y}=${n}$이다. ${loading("가", x, c, i)} ${loading("나", y, d, j)} 어느 차도 한 대에 실을 수 있는 상자 수를 넘기지 않는다.`,
      ),
      `천 원 단위이므로 $${best}\\times1000=${best * 1000}$원이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${lo}$부터 $${hi}$까지 ${kind === "짝수" ? "짝수" : "정수"}만 조사하고 차를 더 쓰면 상자당 요금은 그대로인데 기본요금만 늘어남을 밝혔다.`,
        `나의 상자 수를 $${n}-x$로 나타내고 가에 맡길 수 있는 상자 수의 범위를 정했다.`,
        `각 업체에서 차를 하나씩 더 쓰는 비용을 따져 ${deal === "일반" ? `$${a}$ 또는 $${b}$` : `적어도 $${Math.min(a, b, half)}$`}만큼 총요금이 늘어남을 확인했다.`,
        deal === "일반"
          ? `가에 상자 $${first.x}$개를 맡길 때 차가 $${first.i}$대 필요한데도 기본요금을 한 번만 더했다.`
          : `${deal} 업체의 첫 차까지 기본요금을 $${half}$로 계산했다.`,
      ),
      mark(
        `가 업체의 차 대수를 고정하면 $x$가 커질수록 합계가 줄어듦을 보여 후보가 $${options.map((o) => o.x).join(",")}$임을 밝혔다.`,
        `상자당 요금의 합 $${s * n}-${coefficient(s - r)}x$가 $x$에 따라 줄어듦을 보였다.`,
        `허용된 $x$마다 가 업체의 차에는 $${c}$개씩, 나 업체의 차에는 $${d}$개씩 가능한 한 가득 실어 최소 대수를 정하고 기본요금과 상자당 요금을 더해 비교했다.`,
        `가 업체의 상자당 요금이 $${r}$로 더 싸다는 이유만으로 상자 수가 $${c}$의 양의 배수보다 한 개 더 많아질 때 차 한 대의 기본요금 $${deal === "가" ? half : a}$이 추가됨을 고려하지 않았다.`,
      ),
      mark(
        `후보의 실제 요금을 모두 비교하고 ${list}에서 실을 수 있는 상자 수를 확인하여 $${best * 1000}$원이 최소임을 입증했다.`,
        `$(${first.x},${first.y})$에서 필요한 차가 각각 $${first.i}$대와 $${first.j}$대임을 구해 합계를 계산했다.`,
        `각 후보의 요금에서 공통인 상자당 요금 $${r * n}$을 뺀 뒤 두 업체의 기본요금과 나 업체의 상자당 추가 비용만 비교하고 공통 금액을 다시 더했다.`,
        wins.length > 1
          ? `합계가 $${best}$로 같은 배분 중 $(${first.x},${first.y})$만 썼다.`
          : `합계 $${best}$의 단위가 천 원임을 빠뜨려 $${best}$원이라고 답했다.`,
      ),
    ],
  };
}

export const freight = advanced({
  id: "reasoning-m2-bridge-freight",
  title: "차량 대수가 달라지는 두 운송 업체의 최소 요금",
  section: applicationSection,
  insight:
    "기본요금은 차량 수가 바뀔 때 달라지지만 상자 수에 따라 붙는 요금은 일정하게 변한다. 한 업체의 차량 수가 같을 때 상대 업체의 차량 수가 늘지 않는 방향을 찾아 후보를 줄인 뒤 실제 배분까지 확인해야 한다.",
  cases: shipments.map(make),
  solve(content, figure) {
    const [[total], , , record, [deal], [limit]] = read(
      content,
      figure,
      /상자 \$([1-9]\d?)\$개를 운송 업체 가와 나를 이용해 모두 보낸다/,
      "아래 조건에 맞으면 한 업체만 이용해도 된다",
      unit,
      /\(한 대의 최대 상자 수, 기본요금, 상자당 요금\)은 가 업체가 \$\(([1-9]\d?),([1-9]\d?),([1-9]\d?)\)\$, 나 업체가 \$\(([1-9]\d?),([1-9]\d?),([1-9]\d?)\)\$이다/,
      /(모든 차에 이 요금을 적용한다|[가나] 업체만 두 번째 차부터 기본요금을 반값으로 낮춘다)/,
      /(가에 맡기는 상자 수는 짝수여야 한다|두 업체에 맡기는 상자 수의 차는 \$[1-9]\d?\$개 이하여야 한다|가에 맡기는 상자 수가 나에 맡기는 상자 수보다 (?:적어야|많아야) 한다)/,
      ask,
    );
    const [c, a, r, d, b, s] = record.map(Number),
      n = Number(total);
    const bound = Number(limit.match(/\d+/)?.[0]);
    // Append the last truck with every positive load that fits. Doubling
    // keeps half charges integral. This makes no monotonicity assumption.
    function costs(cap: number, base: number, price: number, label: string) {
      const prices = [0];
      for (let m = 1; m <= n; m++) {
        let cost = Infinity;
        for (let w = 1; w <= Math.min(m, cap); w++) {
          const fee = deal.startsWith(label) && m > w ? base : 2 * base;
          cost = Math.min(cost, prices[m - w] + fee + 2 * w * price);
        }
        prices.push(cost);
      }
      return prices;
    }
    const A = costs(c, a, r, "가"),
      B = costs(d, b, s, "나");
    let best = Infinity;
    const results: number[][] = [];
    for (let x = 0; x <= n; x++) {
      const y = n - x;
      if (
        limit.includes("짝수")
          ? x % 2
          : limit.includes("차는")
            ? Math.abs(x - y) > bound
            : limit.includes("적어야")
              ? x >= y
              : x <= y
      )
        continue;
      const charge = A[x] + B[y];
      if (charge < best) {
        results.length = 0;
        best = charge;
      }
      if (charge === best) results.push([x, y]);
    }
    if (!results.length) throw Error("가능한 배분이 없습니다.");
    return `최소 $${best * 500}$원, ${tuples(results)}`;
  },
});
