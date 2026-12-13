import type { ReasoningCase } from "../types";
import {
  integerSpan,
  list,
  mark,
  medium,
  prices,
  ratio,
  read,
  requireData,
  signed,
  tuples,
} from "./common";

const sales = [
  [9, 7, 4000, 1000, 1600, 100, 0, 0, 18800],
  [12, 5, 3000, 2000, 300, 800, 0, 1, 23000],
  [12, 7, 4000, 3000, 800, 300, 0, 2, 38900],
  [14, 7, 3000, 2000, 10, 800, 1, 0, 31900],
  [15, 6, 2000, 1000, 50, 500, 1, 1, 13500],
  [17, 7, 3500, 2000, 40, 400, 1, 2, 39200],
  [17, 6, 2000, 1000, 1000, 50, 2, 0, 16000],
  [19, 5, 4000, 3000, 400, 30, 2, 1, 69000],
  [20, 6, 3000, 2000, 1500, 50, 2, 2, 43000],
  [21, 5, 3000, 2000, 10, 40, 3, 0, 57500],
  [21, 7, 4000, 1000, 30, 20, 3, 1, 27600],
  [22, 7, 4000, 2000, 30, 10, 3, 2, 61600],
] as const;
const goals = [
  "성인 수가 가장 적은",
  "성인 수가 가장 많은",
  "성인 수와 청소년 수의 차가 가장 작은",
] as const;
const give = "같은 사람에게 두 장을 쓸 수 없고 다른 할인은 없다";
const ask =
  "(성인 수, 청소년 수, 성인에게 쓴 장수, 청소년에게 쓴 장수)의 순서로 모두 구하고 이유를 설명하시오";
const discount = (amount: number, percent: number) =>
  percent ? `$${amount}\\%$` : `$${amount}$원`;
function make([
  n,
  k,
  a,
  b,
  l,
  r,
  mode,
  goal,
  total,
]: (typeof sales)[number]): ReasoningCase {
  const c = mode & 1 ? (a * l) / 100 : l,
    d = mode & 2 ? (b * r) / 100 : r;
  const fixed = total - b * n + d * k;
  const paid = integerSpan(0, k).map((u) => ({
    u,
    x: (fixed + (c - d) * u) / (a - b),
  }));
  const candidates = paid.filter((z) => Number.isInteger(z.x));
  const valid: number[][] = [];
  const checks = candidates.map(({ u, x }) => {
    const y = n - x,
      v = k - u;
    const ok = x > 0 && y > 0 && x >= u && y >= v;
    if (ok) valid.push([x, y, u, v]);
    const reason = ok
      ? `$${u}\\le ${x}$이고 $${v}\\le ${y}$이므로 배분할 수 있다.`
      : x < 1 || y < 1
        ? "두 종류의 인원이 모두 양수는 아니므로 제외한다."
        : `${u > x ? `성인 $${x}$명에게 $${u}$장` : `청소년 $${y}$명에게 $${v}$장`}을 쓸 수 없어 제외한다.`;
    return `$u=${u}$이면 $(x,y)=(${x},${y})$이다. ${reason}`;
  });
  const score = ([x, y]: number[]) => (goal === 2 ? Math.abs(x - y) : x);
  const scores = valid.map(score);
  const best = goal === 1 ? Math.max(...scores) : Math.min(...scores);
  const wins = valid.filter((pair) => score(pair) === best);
  const answer = tuples(wins),
    [x, y, u, v] = wins[0];
  const amount = (p: number, s: number, f: number, value: number) =>
    f ? `$${p}\\times ${s}\\div 100=${value}$원` : `$${value}$원`;
  const fractional = paid.find((z) => !Number.isInteger(z.x))!;
  return {
    parameters: { n, k, a, b, l, r, mode, goal, total },
    branch: goals[goal],
    content: `성인 입장료는 $${a}$원이고 청소년 입장료는 $${b}$원이다. 두 종류의 손님이 각각 한 명 이상인 일행 $${n}$명이 할인권 $${k}$장을 모두 썼다. 할인권 한 장의 할인액은 성인이면 ${discount(l, mode & 1)}, 청소년이면 ${discount(r, mode & 2)}이다. ${give}. 실제 낸 돈은 $${total}$원이다. ${goals[goal]} 경우를 ${ask}.`,
    answer,
    steps: [
      `한 장의 할인액은 성인 ${amount(a, l, mode & 1, c)}, 청소년 ${amount(b, r, mode & 2, d)}이다. 성인에게 쓴 장수를 $u$라 하면 청소년에게 쓴 장수는 $${k}-u$이다.`,
      `성인 수를 $x$, 청소년 수를 $y$라 한다. $u$를 고정하면 $x+y=${n}$, $${a}x+${b}y=${total}+${c}u+${d}(${k}-u)$이다. 정가의 합은 낸 돈에 할인액을 더한 값이기 때문이다.`,
      `둘째 식에서 첫 식의 $${b}$배를 빼면 $${a - b}x=${fixed}${signed(c - d)}u$이다. 상수항은 $${total}+${d}\\times ${k}-${b}\\times ${n}=${fixed}$이다.`,
      `$u$가 $0$부터 $${k}$까지일 때 $x$는 차례로 ${list(paid.map((z) => ratio(fixed + (c - d) * z.u, a - b)))}이다. 정수인 경우만 남겨 $y=${n}-x$를 구한다.`,
      ...checks,
      `남은 순서대로 ${goal === 2 ? "두 인원수의 차" : "성인 수"}는 ${list(scores)}이다. 이 중 ${goal === 1 ? "최댓값" : "최솟값"}은 $${best}$이다.`,
      `선택한 경우 $${x}+${y}=${n}$이고 실제 금액은 $${a}\\times ${x}+${b}\\times ${y}-${c}\\times ${u}-${d}\\times ${v}=${total}$원이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$x+y=${n}$과 정가 합의 식에 두 할인액 $${c}$원, $${d}$원을 사용해 배분을 반영했다.`,
        `성인에게 $u$장을 쓰면 청소년에게 $${k}-u$장을 쓴다고 나타냈다.`,
        `할인받은 두 종류의 가격 $${a - c}$원과 $${b - d}$원 및 정가를 낸 사람 수로 식을 세웠다.`,
        `할인액을 일괄적으로 한 장에 $${c}$원씩 계산해 두 대상의 차이를 무시했다.`,
      ),
      mark(
        `$${a - b}x=${fixed}${signed(c - d)}u$를 얻고 정수 후보마다 장수가 해당 인원 이하인지 확인했다.`,
        `$u=${fractional.u}$에서는 성인 수 $${ratio(fixed + (c - d) * fractional.u, a - b)}$가 정수가 아님을 확인했다.`,
        `성인 수를 $1$부터 $${n - 1}$까지 정하고 돈에 맞는 장수가 음이 아닌 정수이며 해당 인원 이하인지 확인했다.`,
        `$u=${fractional.u}$일 때의 성인 수를 반올림해 포함했다.`,
      ),
      mark(
        `사용 가능한 $${valid.length}$가지에서 ${goal === 2 ? "두 인원수의 차" : "성인 수"}를 비교해 $${best}$가 최선임을 보이고 금액을 검산했다.`,
        `성인 $${x}$명, 청소년 $${y}$명일 때 할인권 $${u}$장과 $${v}$장을 실제로 배분했다.`,
        `$${total}$원을 내는 각 경우를 인원수와 장수의 표로 만들고 ${goals[goal]} 행을 표시했다.`,
        `$${x}$명과 $${y}$명이 가능하다는 것만 확인하고 다른 가능한 경우와 비교하지 않았다.`,
      ),
    ],
  };
}
export const ticketDiscounts = medium({
  id: "reasoning-m2-systems-ticket-discounts",
  section: prices,
  title: "입장료에 맞는 할인권 배분과 인원수",
  insight:
    "할인권을 누구에게 나누었는지에 따라 원래 금액이 달라진다. 정수 해에서도 인원보다 많은 할인권은 쓸 수 없으므로 실제 배분이 되는 경우끼리 비교해야 한다.",
  cases: sales.map(make),
  solve(content, figure) {
    const [[A, B], [N, K], [L, F, R, G], , [T], [goal]] = read(
      content,
      figure,
      /성인 입장료는 \$([1-9]\d{3})\$원이고 청소년 입장료는 \$([1-9]\d{3})\$원이다/,
      /두 종류의 손님이 각각 한 명 이상인 일행 \$([1-9]\d?)\$명이 할인권 \$([1-9]\d?)\$장을 모두 썼다/,
      /할인권 한 장의 할인액은 성인이면 \$([1-9]\d{0,3})(\\%\$|\$원), 청소년이면 \$([1-9]\d{0,3})(\\%\$|\$원)이다/,
      give,
      /실제 낸 돈은 \$([1-9]\d{3,5})\$원이다/,
      new RegExp(
        `(성인 수가 가장 적은|성인 수가 가장 많은|성인 수와 청소년 수의 차가 가장 작은) 경우를 ${ask.replace("(", "\\(").replace(")", "\\)")}`,
      ),
    );
    const [a, b, n, k, l, r, total] = [A, B, N, K, L, R, T].map(Number);
    const ca = F.includes("%") ? a * (100 - l) : 100 * (a - l),
      cb = G.includes("%") ? b * (100 - r) : 100 * (b - r);
    requireData(ca > 0 && cb > 0 && k <= n);
    let best = Infinity;
    const out: number[][] = [];
    for (let x = 1; x < n; x++) {
      const y = n - x;
      for (let u = 0; u <= Math.min(k, x); u++) {
        const v = k - u;
        if (
          v > y ||
          ca * u + cb * v + 100 * (a * (x - u) + b * (y - v)) !== total * 100
        )
          continue;
        const value =
          goal === goals[0] ? x : goal === goals[1] ? y : Math.max(x, y);
        if (value < best) {
          out.length = 0;
          best = value;
        }
        if (value === best) out.push([x, y, u, v]);
      }
    }
    requireData(out.length);
    return tuples(out.sort((a, b) => a[2] - b[2]));
  },
});
