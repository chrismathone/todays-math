import type { ReasoningCase } from "../types";
import { advanced, applicationSection, mark, read } from "./common";

// Only the visible tariffs, allowed usage and two comparisons. Reversing
// either tie rule changes the set of possible base charges in every case.
const plans = [
  [6, 13, 7, 36, 3, "전체", false, false, 2],
  [3, 9, 6, 29, 2, "전체", true, false, 3],
  [8, 13, 9, 50, 4, "전체", false, true, 4],
  [6, 12, 7, 30, 3, "전체", true, true, 2],
  [3, 7, 5, 42, 2, "짝수", false, false, 3],
  [8, 9, 7, 54, 4, "짝수", true, false, 4],
  [5, 10, 5, 44, 3, "짝수", false, true, 2],
  [10, 11, 6, 69, 2, "짝수", true, true, 3],
  [8, 9, 7, 50, 4, "홀수", false, false, 4],
  [5, 10, 5, 31, 3, "홀수", true, false, 2],
  [10, 11, 7, 69, 2, "홀수", false, true, 3],
  [7, 13, 9, 77, 4, "홀수", true, true, 4],
] as const;

const intro =
  "녹음실 월 요금은 기본요금에 이용 횟수만큼 회당 요금을 더한 값이다";
const unit = "금액의 단위는 $100$원이고 $k$는 자연수이다";
const ask =
  "가능한 $k$를 모두 찾고 각각에 대하여 조건에 맞는 이용 횟수를 빠짐없이 구하여 그 이유를 설명하시오";

function make([
  a,
  r,
  s,
  c,
  t,
  usage,
  strictA,
  strictC,
  count,
]: (typeof plans)[number]): ReasoningCase {
  const mode = usage === "전체" ? "모든 자연수" : `양의 ${usage}`;
  const start = usage === "짝수" ? 2 : 1,
    stride = usage === "전체" ? 1 : 2;
  const p = r - s,
    q = s - t;
  const base = a - Number(strictA),
    top = c - Number(strictC);
  const caps = Array.from({ length: count + 3 }, (_, i) => {
    const x = start + i * stride;
    const left = base + p * x,
      right = top - q * x;
    return { x, left, right, cap: Math.min(left, right) };
  });
  const ordered = [...caps].sort((i, j) => j.cap - i.cap);
  const limit = ordered[count - 1].cap,
    extra = ordered[count].cap,
    tail = caps.at(-1)!;
  if (extra < 1 || tail.right >= extra || extra >= limit)
    throw Error("경계에서 이용 횟수가 정확히 구별되어야 합니다.");
  const kept = caps.filter((o) => o.cap >= limit);
  const valid = Array.from({ length: limit - extra }, (_, i) => extra + i + 1);
  const options = kept.map((o) => o.x);
  const answer = `$k=${valid.join(",")}$, ${valid.length > 1 ? "각각 " : ""}이용 횟수 $${options.join(",")}$회`;
  const opA = strictA ? "<" : "\\le ",
    opC = strictC ? "<" : "\\le ";
  const ruleA = strictA
    ? `$k$는 정수이고 같을 때는 제외하므로 $k\\le ${base}+${p}x$로 바꾼다.`
    : `같은 금액도 허용하므로 $k=${base}+${p}x$도 가능하다.`;
  const ruleC = strictC
    ? `같은 금액은 안 되므로 정수 $k$의 범위는 $k\\le ${top}-${q}x$이다.`
    : `같은 금액도 되므로 $k=${top}-${q}x$도 가능하다.`;
  return {
    parameters: { a, r, s, c, t, usage, strictA, strictC, count },
    branch:
      usage === "전체"
        ? "한 번씩 늘려 비교"
        : usage === "짝수"
          ? "짝수 횟수만 비교"
          : "홀수 횟수만 비교",
    content: `${intro}. ${unit}. (기본요금, 회당 요금)은 가 요금제가 $(${a},${r})$, 나 요금제가 $(k,${s})$, 다 요금제가 $(${c},${t})$이다. 월 이용 횟수는 ${mode} 중에서 고른다. 나 요금제의 월 요금이 가 요금제보다 ${strictA ? "작고" : "작거나 같고"} 다 요금제보다 ${strictC ? "작은" : "작거나 같은"} 이용 횟수가 정확히 $${count}$가지이다. ${ask}.`,
    answer,
    steps: [
      `이용 횟수 하나를 정하면 $k$가 작아질수록 나 요금제의 요금만 내려간다. 따라서 각 횟수에서 두 비교를 모두 만족하는 가장 큰 $k$를 구하면, 그 값 이하의 모든 자연수가 그 횟수를 가능하게 한다.`,
      `한 달에 $x$회 이용할 때 가, 나, 다의 요금은 각각 $${a}+${r}x$, $k+${s}x$, $${c}+${t}x$이다. 먼저 $k+${s}x${opA}${a}+${r}x$에서 $${r}-${s}=${p}$이므로 $k${opA}${a}+${p}x$이다. ${ruleA}`,
      `또 $k+${s}x${opC}${c}+${t}x$에서 $${s}-${t}=${q}$이므로 $k${opC}${c}-${q}x$이다. ${ruleC} 따라서 $${base}+${p}x$와 $${top}-${q}x$ 중 작은 값까지 가능하다.`,
      `허용되는 횟수를 작은 수부터 살피면 $x$는 $${start}$부터 $${stride}$씩 늘어난다. 두 식의 값은 그때마다 각각 $${p}\\times${stride}=${p * stride}$씩 커지고 $${q}\\times${stride}=${q * stride}$씩 작아진다. 뒤의 값이 충분히 작아지면 그 뒤의 횟수들은 더 조사할 필요가 없다.`,
      ...caps.map(
        ({ x, left, right, cap }) =>
          `$x=${x}$이면 $${base}+${p}\\times${x}=${left}$, $${top}-${q}\\times${x}=${right}$이므로 $k\\le ${cap}$이다.`,
      ),
      `조사한 횟수에서 가능한 $k$의 최댓값을 큰 것부터 쓰면 $${ordered.map((o) => o.cap).join(",")}$이다. $${tail.x + stride}$회부터는 두 번째 식의 값이 $${top}-${q}\\times${tail.x + stride}=${tail.right - q * stride}$ 이하이다. 이는 앞의 $${count + 1}$번째 값 $${extra}$보다 작으므로 큰 쪽 $${count + 1}$개의 순서는 더 바뀌지 않는다.`,
      `$k\\le ${extra}$이면 $${ordered
        .slice(0, count + 1)
        .map((o) => o.x)
        .sort((i, j) => i - j)
        .join(
          ",",
        )}$회가 모두 가능하여 적어도 $${count + 1}$가지이다. $k>${limit}$이면 큰 쪽에서 $${count}$번째 값 $${limit}$도 넘으므로 많아야 $${count - 1}$가지이다. 따라서 $${extra}<k\\le ${limit}$이어야 한다.`,
      `반대로 이 범위에서는 $${options.join(",")}$회만 각각의 최댓값이 $k$ 이상이다. 가장 불리한 $k=${limit}$에서 원래 요금을 대입하여 확인한다.`,
      ...kept.map(
        ({ x }) =>
          `$${x}$회에서 나 요금제의 요금은 $${limit}+${s}\\times${x}=${limit + s * x}$이다. 가 요금제는 $${a}+${r}\\times${x}=${a + r * x}$, 다 요금제는 $${c}+${t}\\times${x}=${c + t * x}$이므로 $${limit + s * x}${opA}${a + r * x}$, $${limit + s * x}${opC}${c + t * x}$가 성립한다.`,
      ),
      `다른 횟수에서 허용되는 값은 많아야 $${extra}$이므로 이 범위에서 가장 작은 $k=${extra + 1}$일 때에도 다른 횟수는 추가되지 않는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가와 다에 대한 비교에서 같은 금액 조건을 각각 반영해 $k\\le ${base}+${p}x$, $k\\le ${top}-${q}x$를 얻었다.`,
        `세 월 요금을 각각 식으로 세워 가와의 비교에서 $k${opA}${a}+${p}x$를 얻었다.`,
        `금액을 $100$원 단위로 두고 가와 나의 차, 다와 나의 차가 각각 $${Number(strictA)}$ 이상, $${Number(strictC)}$ 이상이어야 함을 이용했다.`,
        `가와의 요금이 같을 때도 ${strictA ? "가능하다고 보아" : "불가능하다고 보아"} $k$의 한도를 $${strictA ? a : a - 1}+${p}x$로 놓았다.`,
      ),
      mark(
        `$${start}$회부터 $${stride}$회씩 늘려 두 값 중 작은 쪽을 비교하고 $${tail.x + stride}$회 이후도 큰 쪽 $${count + 1}$개 안에 들 수 없음을 설명했다.`,
        `$${start}$회와 $${start + stride}$회에서 두 한도를 비교해 각각 $${caps[0].cap}$, $${caps[1].cap}$까지 가능함을 보였다.`,
        `두 식이 같아지는 $${p + q}x=${top - base}$의 양쪽에서 각각 허용되는 이용 횟수만 골라 가운데부터 바깥쪽으로 비교했다.`,
        `$${tail.x}$회에서 계속 커지는 식의 값 $${tail.left}$만 써서 다와의 비교를 놓쳤다.`,
      ),
      mark(
        `$${extra}$ 이하에서는 너무 많고 $${limit}$ 초과에서는 너무 적음을 증명하고 남은 자연수마다 $${options.join(",")}$회가 실제로 맞음을 확인했다.`,
        `$k=${limit}$일 때 성립하는 이용 횟수가 정확히 $${count}$가지임을 확인했다.`,
        `${[...new Set([extra, extra + 1, limit, limit + 1])].map((k) => `$k=${k}$`).join(", ")}에서 각각 횟수를 세고 $k$가 커질수록 조건에 맞는 횟수가 늘지 않음을 보였다.`,
        `$k=${extra}$에서 $${ordered[count].x}$회도 가능한 것을 빼고 $${count}$가지라고 세었다.`,
      ),
    ],
  };
}

export const studioFees = advanced({
  id: "reasoning-m2-bridge-studio-fees",
  title: "세 요금제 중 두 비교에 맞는 횟수로 기본요금 찾기",
  section: applicationSection,
  insight:
    "기본요금을 먼저 정하기 어렵다. 횟수마다 두 비교가 허용하는 한도를 구하고 그중 몇 개가 남아야 하는지 따져야 한다. 같은 금액의 허용 여부와 이용할 수 있는 횟수 간격도 함께 반영한다.",
  cases: plans.map(make),
  solve(content, figure) {
    const [, , fees, [mode], [left, right, total]] = read(
      content,
      figure,
      intro,
      unit,
      /\(기본요금, 회당 요금\)은 가 요금제가 \$\(([1-9]\d?),([1-9]\d?)\)\$, 나 요금제가 \$\(k,([1-9]\d?)\)\$, 다 요금제가 \$\(([1-9]\d?),([1-9]\d?)\)\$이다/,
      /월 이용 횟수는 (모든 자연수|양의 짝수|양의 홀수) 중에서 고른다/,
      /나 요금제의 월 요금이 가 요금제보다 (작고|작거나 같고) 다 요금제보다 (작은|작거나 같은) 이용 횟수가 정확히 \$([1-9]\d?)\$가지이다/,
      ask,
    );
    const [a, r, s, c, t] = fees.map(Number);
    if (!(r > s && s > t))
      throw Error("세 회당 요금의 크기 관계를 확인하세요.");
    // At x>=c or k>=c the middle tariff already exceeds the last.
    // Compare actual bills at all remaining (k,x), with no threshold ranking.
    const possible: number[] = [];
    let entries: number[] = [];
    for (let k = 1; k < c; k++) {
      const fits = [];
      for (let x = 1; x < c; x++) {
        if (
          (mode === "양의 짝수" && x % 2 === 1) ||
          (mode === "양의 홀수" && x % 2 === 0)
        )
          continue;
        const cost = k + s * x;
        if (
          (left === "작고" ? cost < a + r * x : cost <= a + r * x) &&
          (right === "작은" ? cost < c + t * x : cost <= c + t * x)
        )
          fits.push(x);
      }
      if (fits.length !== Number(total)) continue;
      possible.push(k);
      entries = fits;
    }
    if (!possible.length) throw Error("조건을 만족하는 기본요금이 없습니다.");
    return `$k=${possible.join(",")}$, ${possible.length === 1 ? "" : "각각 "}이용 횟수 $${entries.join(",")}$회`;
  },
});
