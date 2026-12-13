import type { ReasoningCase } from "../types";
import { layer, list, mark, operand, prompt, samples, signed } from "./shared";

const question = prompt(
  "정수 $#$개로 이루어진 자료의 평균은 $#$이고 분산은 $#$이다. 같은 값이 여러 번 나와도 각각 센다. 이 자료에서 $#$ 이상인 값의 개수의 최댓값을 구하시오. 그때 자료의 최솟값으로 가능한 수를 모두 구하고 그 이유를 설명하시오.",
);

// Size, mean, variance and lower limit. Only printed data are stored.
const reports = [
  [10, 11, 4, 14],
  [10, 16, 7, 20],
  [12, 21, 3, 23],
  [12, 17, 18, 22],
  [14, 12, 9, 16],
  [14, 25, 14, 30],
  [6, 9, 5, 12],
  [6, 12, 13, 17],
  [8, 18, 10, 22],
  [8, 14, 22, 20],
  [10, 10, 3, 12],
  [10, 19, 17, 24],
] as const;
function result(count: number, mins: number[]) {
  return `최대 $${count}$개이고 그때 자료의 최솟값은 ${list(mins)}이다.`;
}

function make([
  n,
  mean,
  variance,
  lower,
]: (typeof reports)[number]): ReasoningCase {
  const t = lower - mean,
    q = Math.floor(variance / t),
    sq = n * variance,
    step = (t + q) * (t + q + 1);
  const total = sq + n * q * (q + 1),
    count = Math.floor(total / step),
    rest = total - count * step;
  const under = n - count,
    need = under * q - count * t;
  if (rest !== 0 && rest !== 2) throw Error("편차를 다시 확인해야 합니다.");
  const checks: string[] = [],
    mins: number[] = [];
  for (const extra of rest ? [-2, 1] : [0]) {
    const minus = extra - need,
      zero = under - minus - Number(rest > 0);
    if (minus < 0 || zero < 0 || (minus === 0 && extra !== -2))
      throw Error("자료 구성 오류");
    const min = mean - q + Math.min(extra, -1);
    mins.push(min);
    const special = rest ? `$z=${extra}$이면 ` : "";
    const zsum = rest
      ? `${extra}-j=${need}$에서 $j=${extra}-${operand(need)}=${minus}`
      : `-j=${need}$에서 $j=${minus}`;
    const minDelta = min - mean;
    checks.push(
      `${special}$${zsum}$이다. $z=0$은 $${under}-${minus}${rest ? "-1" : ""}=${zero}$개이다. $d=z-${q}$에서 편차는 ${rest ? `$${extra - q}$ 한 개와 ` : ""}$${-q - 1}$이 $${minus}$개, $${-q}$이 $${zero}$개이다.`,
      `최솟값은 $${mean}${signed(minDelta)}=${min}$이다. 제곱합은 $${count}\\times ${t}^2+${minus}\\times ${q + 1}^2+${zero}\\times ${q}^2${rest ? `+${Math.abs(extra - q)}^2` : ""}$이고 $${count * t * t}+${minus * (q + 1) ** 2}+${zero * q * q}${rest ? `+${(extra - q) ** 2}` : ""}=${sq}$이다.`,
    );
  }
  const answer = result(count, mins);
  return {
    parameters: { n, mean, variance, lower },
    branch: rest ? "한 편차에 곱이 남음" : "나머지 곱이 모두 영",
    content: question.print(n, mean, variance, lower),
    answer,
    steps: [
      `각 편차를 $d$라 하면 $d$는 정수이고 합은 $0$이다. 편차의 제곱합은 $${n}\\times ${variance}=${sq}$이다. 세려는 값은 $d\\ge ${lower}-${mean}=${t}$인 수이다.`,
      `편차의 합이 $0$이므로 각 제곱에 편차의 같은 배를 더해도 총합은 그대로이다.`,
      `편차가 $${t},-a$뿐이라면 $(d-${t})(d+a)=0$에서 $d^2=(${t}-a)d+${t}a$이다. 양변의 평균을 내면 편차의 평균이 $0$이므로 분산은 $${t}a$이다. 이에 착안해 $${variance}\\div ${t}$의 몫 $${q}$를 쓴다.`,
      `$z=d+${q}$로 놓으면 $z(z+1)=d^2+${2 * q + 1}d+${q * (q + 1)}$이다. 정수 $z$는 $z\\ge 0$ 또는 $z\\le -1$이어서 곱은 음수가 아니다. 곱의 합은 $${sq}+${n}\\times ${q * (q + 1)}=${total}$이다.`,
      `$d\\ge ${t}$이면 $z\\ge ${t}+${q}=${t + q}$이므로 한 곱이 적어도 $${t + q}\\times ${t + q + 1}=${step}$이다. $${step}\\times ${count}=${step * count}$이고 $${step}\\times ${count + 1}=${step * (count + 1)}>${total}$이므로 많아야 $${count}$개이다.`,
      `$${count}$개라면 남는 합은 $${total}-${step * count}=${rest}$이다. 편차가 $${t + 1}$ 이상이면 곱이 적어도 $${t + q + 1}\\times ${t + q + 2}=${(t + q + 1) * (t + q + 2)}$이다. $${(t + q + 1) * (t + q + 2)}-${step}=${2 * (t + q + 1)}>${rest}$이므로 큰 편차는 전부 $${t}$이다.`,
      rest
        ? `연속한 두 정수의 곱은 짝수라 하나만 $2$이다. $z(z+1)=2$는 $(z+2)(z-1)=0$이므로 $z=-2$ 또는 $z=1$이다. 곱이 $0$이면 $z=-1$ 또는 $z=0$이다.`
        : "나머지 곱의 합이 $0$이고 음수인 곱이 없으므로 모두 $0$이다. 따라서 나머지 수에서는 $z=-1$ 또는 $z=0$이다.",
      `나머지 $${n}-${count}=${under}$개에서 편차의 합은 $-${count}\\times ${t}=${-count * t}$이다. 따라서 이들의 $z$의 합은 $${-count * t}+${under}\\times ${q}=${need}$이다. $z=-1$인 수의 개수를 $j$라 한다.`,
      ...checks,
      `편차의 합은 $${count * t}${signed(-count * t)}=0$이다. 각 편차에 $${mean}$을 더하면 평균은 $${mean}$이고 분산은 $${sq}\\div ${n}=${variance}$이다. $${lower}$ 이상은 정확히 $${count}$개이다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `편차의 합과 제곱합을 함께 써서 음수가 아닌 곱의 총합 $${total}$을 구했다.`,
        `편차의 제곱합 $${sq}$을 구했다.`,
        "합이 같은 두 정수의 차가 클 때 두 수를 가까이 옮기면 제곱합이 작아짐을 보였다.",
        "음의 편차도 제곱합에 포함된다는 것을 놓쳤다.",
      ),
      mark(
        `$${count + 1}$개를 배제하고 $${count}$개일 때 큰 편차가 모두 $${t}$임을 밝혔다.`,
        `편차가 $${t}$ 이상이면 곱이 $${step}$ 이상임을 보였다.`,
        "큰 편차를 하나 더 놓을 때 나머지 정수들의 최소 제곱합으로 모순을 보였다.",
        `개수의 한계만 계산하고 편차 $${t + 1}$도 가능하다고 보았다.`,
      ),
      mark(
        `나머지 편차의 합 $${-count * t}$과 남은 곱 $${rest}$로 모든 최솟값을 복원하고 실현했다.`,
        "조건에 맞는 정수 자료 하나를 구성했다.",
        "나머지 편차를 작은 것부터 놓고 합과 제곱합으로 가능한 빈도를 전부 조사했다.",
        rest
          ? "곱이 $2$인 경우 양의 정수만 남겼다."
          : "곱이 $0$이면 두 인수가 모두 $0$이어야 한다고 판단했다.",
      ),
    ],
  };
}

export const upperCount = layer({
  id: "reasoning-m3-layers-upper-count",
  section: samples,
  difficulty: "심화상",
  title: "정수 자료와 기준값",
  insight:
    "편차의 합이 정하는 제약을 제곱합에 함께 반영해 개수의 한계를 세우고, 그 한계에서 남은 편차의 구성이 유일한지 확인해야 한다.",
  cases: reports.map(make),
  solve(text, figure) {
    const [n, mean, variance, lower] = question.read(text, figure);
    if (n > 16 || n * variance > 240 || lower <= mean)
      throw Error("정수 자료의 범위를 확인해야 합니다.");
    // Enumerate sorted observations by their actual sums and sums of
    // squares. A prefix is impossible if the tail would have negative
    // variance, or if even repeating its largest entry gives too small a sum.
    let best = -1;
    const mins = new Set<number>();
    function search(
      size: number,
      sum: number,
      squares: number,
      ceiling: number,
      hits: number,
    ) {
      if (size === 0) {
        if (sum || squares || hits < best) return;
        if (hits > best) {
          best = hits;
          mins.clear();
        }
        mins.add(mean + ceiling);
        return;
      }
      if (
        sum > size * ceiling ||
        sum * sum > size * squares ||
        hits + size < best
      )
        return;
      const cap = Math.min(ceiling, Math.floor(Math.sqrt(squares)));
      if (mean + cap < lower && hits < best) return;
      for (let d = cap; d * size >= sum; d--)
        search(
          size - 1,
          sum - d,
          squares - d * d,
          d,
          hits + Number(mean + d >= lower),
        );
    }
    search(n, 0, n * variance, n * variance, 0);
    if (best < 0) throw Error("자료가 없습니다.");
    return result(
      best,
      [...mins].sort((a, b) => a - b),
    );
  },
});
