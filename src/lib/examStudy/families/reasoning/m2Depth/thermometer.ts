import type { ReasoningCase, ReasoningFamily } from "../types";
import { ratio, readNumbers, signed } from "./shared";

// Observation times and excess readings, then the interval to be calibrated.
// Both signs of the initial error occur. Rounding a real-valued adjustment
// to the nearest integer can lose, even when the real optimum is unique.
const observations = [
  [2, 8, 33, 45, 5, 10],
  [1, 5, 21, 29, 2, 13],
  [5, 7, 11, 25, 6, 12],
  [5, 9, 3, 27, 6, 11],
  [2, 5, 29, 38, 3, 10],
  [1, 3, 22, 28, 2, 8],
  [1, 7, 21, 33, 6, 15],
  [5, 9, 18, 50, 6, 17],
  [1, 4, 25, 37, 2, 9],
  [2, 5, 1, 22, 3, 7],
  [1, 5, 26, 42, 4, 10],
  [5, 8, 12, 27, 6, 10],
  [2, 6, 24, 36, 5, 14],
  [6, 8, 12, 24, 7, 10],
  [2, 4, 34, 38, 3, 6],
] as const;

function make([
  early,
  late,
  first,
  last,
  start,
  end,
]: (typeof observations)[number]): ReasoningCase {
  const m = (last - first) / (late - early),
    b = first - m * early;
  const a = m * start + b,
    z = m * end + b;
  const balance = ratio(a + z, start + end);
  const low = Math.floor((a + z) / (start + end));
  const checks = [low, low + 1].map((k) => {
    const left = a - start * k,
      right = z - end * k;
    const worst = Math.max(Math.abs(left), Math.abs(right));
    return {
      k,
      left,
      right,
      worst,
      at: Math.abs(left) === worst ? start : end,
    };
  });
  const [lower, upper] = checks;
  const best = Math.min(lower.worst, upper.worst);
  const rates = checks.filter((r) => r.worst === best).map((r) => r.k);
  const answer = `$k=${rates.join(",")}$, 가장 큰 오차는 $${best}$도`;
  return {
    parameters: { early, late, first, last, start, end },
    branch: rates.length === 2 ? "both" : rates[0] === low ? "lower" : "upper",
    content: `온도계의 표시 온도에서 실제 온도를 뺀 값은 실험 시작 후 시간에 대한 일차함수이다. 시작 후 $${early}$분과 $${late}$분에 표시 온도가 실제보다 각각 $${first}$도, $${last}$도 높았다. 시작 후 $t$분의 표시 온도에서 $kt$도를 빼서 고친다. $k$는 자연수 하나로 고정한다. 고친 온도와 실제 온도의 차의 절댓값을 오차라 하자. 시작 후 $${start}$분부터 $${end}$분까지 가장 큰 오차가 최소가 되도록 하는 $k$를 모두 찾고, 그때 가장 큰 오차와 그 이유를 쓰시오.`,
    answer,
    steps: [
      `높게 표시된 때와 낮게 표시된 때를 구별하려면 절댓값을 취하기 전의 차부터 구해야 한다. 고치기 전의 차를 $f(t)$도라 하면 두 기록에서 기울기는 $\\frac{${last}-${first}}{${late}-${early}}=\\frac{${last - first}}{${late - early}}=${m}$이다.`,
      `$f(t)=${m}t+b$에 첫 기록을 넣으면 $b=${first}-${m}\\times${early}=${b}$이다. 따라서 $f(t)=${m}t${signed(b)}$이고 $f(${late})=${m}\\times${late}${signed(b)}=${last}$이므로 뒤 기록에도 맞는다.`,
      `고친 뒤의 차는 $f(t)-kt=(${m}-k)t${signed(b)}$이다. 이 값은 시간이 흐르면서 일정하게 늘거나 줄거나 그대로이다. 중간의 값은 두 끝값 사이에 있으므로 절댓값이 가장 큰 곳은 양 끝 중 적어도 한 곳이다.`,
      `$f(${start})=${m}\\times${start}${signed(b)}=${a}$, $f(${end})=${m}\\times${end}${signed(b)}=${z}$이다. 고친 뒤 양 끝의 차는 각각 $${a}-${start}k$, $${z}-${end}k$가 된다.`,
      `$k$를 키우면 두 값이 함께 작아져 양수 쪽의 오차는 줄고 음수 쪽의 오차는 커진다. 두 값의 부호가 반대이고 절댓값이 같아지는 곳을 찾기 위해 합을 $0$으로 놓는다. $${a}+${z}-(${start}+${end})k=0$에서 $${start + end}k=${a + z}$, $k=${balance}$이다.`,
      `$${low}\\times${start + end}=${low * (start + end)}$과 $${low + 1}\\times${start + end}=${(low + 1) * (start + end)}$ 사이에 $${a + z}$이 있으므로 양옆의 자연수부터 확인한다. 두 시각의 계수가 달라 가까운 자연수가 꼭 유리한 것은 아니다.`,
      ...checks.map(
        ({ k, left, right, worst, at }) =>
          `$k=${k}$일 때 양 끝의 차는 $${a}-${start}\\times${k}=${left}$, $${z}-${end}\\times${k}=${right}$이다. 각각의 절댓값은 $${Math.abs(left)}$, $${Math.abs(right)}$이므로 가장 큰 오차는 $${at}$분의 $${worst}$도이다.`,
      ),
      `$k$가 $${low}$보다 작으면 $${lower.at}$분의 차가 양수인 $${lower.worst}$보다 더 커진다. $k$가 $${low + 1}$보다 크면 $${upper.at}$분의 차가 음수인 $-${upper.worst}$보다 작아져 절댓값은 더 커진다. 따라서 이 두 자연수 밖에는 후보가 없다.`,
      `${rates.length === 2 ? "두 후보가 같은 가장 큰 오차를 주므로 둘 다 택할 수 있다." : `두 후보의 가장 큰 오차를 비교하면 $${best}$도 쪽이 더 작다.`} 따라서 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 기록으로 $f(t)=${m}t${signed(b)}$를 구해 고친 뒤 양 끝의 차를 $${a}-${start}k$, $${z}-${end}k$로 나타냈다.`,
        partial: `$${late - early}$분 동안 차가 $${last - first}$도만큼 바뀌어 기울기가 $${m}$임을 구했다.`,
        alternative: `첫 기록을 기준으로 $${first}+${m}(t-${early})$에 두 시각을 넣고 그때 빼야 할 온도를 각각 반영했다.`,
        error: `$${early}$분의 차 $${first}$도를 실험 시작 순간의 차로 놓아 두 끝값을 잘못 구했다.`,
      },
      {
        full: `고친 뒤의 차가 일정한 비율로 변하므로 $${start}$분과 $${end}$분에서 절댓값만 비교해도 됨을 설명했다.`,
        partial: `두 끝에서 구한 차에 각각 절댓값을 취하여 어느 쪽 오차가 큰지 계산했다.`,
        alternative: `고친 뒤의 차를 나타낸 그래프가 두 끝을 잇는 선분이므로 두 끝의 오차 중 큰 값보다 멀리 벗어나는 곳이 없음을 보였다.`,
        error: `고친 뒤 음수가 된 차를 그대로 비교하여 $k=${low + 1}$일 때 $${upper.at}$분의 오차를 놓쳤다.`,
      },
      {
        full: `$k=${low},${low + 1}$일 때의 가장 큰 오차를 모두 확인하고 양 바깥의 자연수에서는 한쪽 끝의 오차가 더 커짐을 증명했다.`,
        partial: `양 끝의 차의 합을 $0$으로 만드는 $k=${balance}$를 구해 두 자연수를 후보로 잡았다.`,
        alternative: `얻은 오차 $${best}$도를 양 끝에서 모두 넘지 않는 자연수를 각각 찾아 두 목록에 공통으로 남는 값만 직접 검산했다.`,
        error: `$k=${balance}$에서 양 끝의 절댓값이 같다는 이유로 양옆의 자연수를 비교하지 않고 반올림만 했다.`,
      },
    ],
  };
}

export const thermometer: ReasoningFamily = {
  id: "reasoning-m2-thermometer",
  grade: "중2",
  section: "일차함수의 활용(온도, 길이)",
  title: "가장 큰 오차를 줄이는 온도계 조정",
  difficulty: "심화상",
  insight:
    "일차함수의 양 끝에서 오차를 살피고, 조정값에 따라 서로 다른 속도로 바뀌는 두 오차를 비교해야 한다. 반올림만으로는 최선의 자연수와 동점을 가릴 수 없다.",
  cases: observations.map(make),
  solve(content, figure) {
    const [r, s, u, v, a, b] = readNumbers(
      content,
      figure,
      /^온도계의 표시 온도에서 실제 온도를 뺀 값은 실험 시작 후 시간에 대한 일차함수이다\. 시작 후 \$(\d+)\$분과 \$(\d+)\$분에 표시 온도가 실제보다 각각 \$(\d+)\$도, \$(\d+)\$도 높았다\. 시작 후 \$t\$분의 표시 온도에서 \$kt\$도를 빼서 고친다\. \$k\$는 자연수 하나로 고정한다\. 고친 온도와 실제 온도의 차의 절댓값을 오차라 하자\. 시작 후 \$(\d+)\$분부터 \$(\d+)\$분까지 가장 큰 오차가 최소가 되도록 하는 \$k\$를 모두 찾고, 그때 가장 큰 오차와 그 이유를 쓰시오\.$/,
    );
    if (s <= r || u === v || b <= a)
      throw new Error("시각 순서와 일차함수 조건을 확인하세요.");
    // Interpolate the *corrected observations* in integer units of 1/(s-r).
    // Stop only when both errors are nonpositive; both magnitudes then grow.
    const span = s - r;
    let least = Infinity;
    let winners: number[] = [];
    for (let k = 1; ; k++) {
      const corrected = (t: number) =>
        (s - t) * (u - k * r) + (t - r) * (v - k * s);
      const p = corrected(a),
        q = corrected(b);
      const cost = Math.max(Math.abs(p), Math.abs(q));
      if (cost < least) {
        least = cost;
        winners = [];
      }
      if (cost === least) winners.push(k);
      if (p <= 0 && q <= 0) break;
    }
    return `$k=${winners.join(",")}$, 가장 큰 오차는 $${ratio(least, span)}$도`;
  },
};
