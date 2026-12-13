import type { ReasoningCase } from "../types";
import { algebra, mark, read, sequence } from "./shared";

// There are three distinct boundaries: crossing the original constant,
// crossing the original linear coefficient, and a change in the cheaper
// direction between them. Both interior and boundary ties are represented.
const givens = [
  [17, 18, 2, 1],
  [21, 26, 4, 2],
  [24, 38, 3, 1],
  [28, 54, 2, 1],
  [19, 14, 3, 2],
  [21, 19, 3, 2],
  [25, 28, 5, 2],
  [27, 40, 5, 2],
  [20, 10, 6, 1],
  [23, 17, 7, 1],
  [26, 31, 17, 2],
  [31, 41, 19, 2],
  [11, 13, 8, 1],
  [14, 19, 10, 1],
  [17, 26, 19, 2],
  [19, 39, 12, 1],
] as const;
const squares = (ts: number[]) => ts.map((t) => `$(x+${t})^2$`).join(", ");

function make([a, b, p, q]: (typeof givens)[number]): ReasoningCase {
  const k = Math.floor(Math.sqrt(b)),
    j = Math.floor(a / 2);
  const increase = (t: number) => q * (2 * t + 1);
  const pivot = sequence(k + 1, j - 1).find((t) => increase(t) >= 2 * p) ?? j;
  const same = pivot < j && increase(pivot) === 2 * p;
  const compare = [k, pivot, ...(same ? [pivot + 1] : [])];
  const cost = (t: number) => p * (a - 2 * t) + q * Math.abs(b - t * t);
  const min = Math.min(cost(k), cost(pivot));
  const winners = compare.filter((t) => cost(t) === min);
  const answer = `최소 비용은 $${min}$점, 가능한 식은 ${squares(winners)}`;
  return {
    parameters: { a, b, p, q },
    branch:
      pivot === j
        ? "일차항의 경계에서 멈춤"
        : same
          ? "비용이 같은 두 이웃"
          : pivot > k + 1
            ? "두 경계 사이에서 역전"
            : winners.length > 1
              ? "상수항 양쪽에서 동점"
              : "상수항 양쪽의 비용 비교",
    content: `$x^2+${a}x+${b}$의 일차항의 계수와 상수항 중 하나를 골라 $1$을 더하거나 빼는 일을 반복한다. 한 번에 드는 비용은 일차항의 계수를 바꾸면 $${p}$점, 상수항을 바꾸면 $${q}$점이다. 완전제곱식을 만드는 최소 비용과 그때 가능한 식을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `바뀐 식도 이차항의 계수가 $1$이므로 완전제곱식이 되려면 $(x+t)^2=x^2+2tx+t^2$ 꼴이어야 한다. $2t$가 정수이므로 $t$가 정수가 아니라면 홀수를 $2$로 나눈 수이다. 그러면 $t^2$은 홀수를 $4$로 나눈 수라서 정수인 상수항이 될 수 없다.`,
      `목표가 정해지면 각 수를 차이만큼 한 방향으로 바꾸는 것이 가장 싸다. 되돌아가면 횟수만 늘어난다. 따라서 정수 $t$에 대한 최소 비용은 $${p}|${a}-2t|+${q}|${b}-t^2|$이다.`,
      `$t<0$이면 부호를 바꾸어도 상수항은 같고 일차항의 계수는 양수 $${a}$에 더 가까워진다. 또 $${k}^2=${k * k}<${b}<${(k + 1) ** 2}=${k + 1}^2$이다. $0\\le t<${k}$이면 $2t<${2 * k}<${a}$이고 $t^2<${k * k}<${b}$이므로 $t=${k}$가 더 싸다.`,
      `$t=${j}$이면 $2t=${2 * j}$이므로 $${a}$와의 차이는 $${a - 2 * j}$이다. $t\\ge ${j + 1}$이면 $2t\\ge ${2 * j + 2}$이므로 $${a}$까지의 차이가 $${a - 2 * j}$보다 작지 않다. $t^2>${j}^2=${j * j}>${b}$이므로 상수항도 $${b}$에서 더 멀어져 $t=${j}$보다 불리하다.`,
      `$t=${k}$는 따로 남기고 $${k + 1}\\le t\\le ${j}$에서 이웃한 비용을 비교한다. $t<${j}$에서 $t$를 $1$ 늘리면 $2t$가 $${a}$을 넘지 않으면서 $2$ 커져 $2\\times ${p}=${2 * p}$점을 아낀다.`,
      `반면 상수항은 이미 $${b}$보다 크다. $(t+1)^2-t^2=2t+1$이므로 상수항에 더 드는 비용은 $${q}\\times(2t+1)$점이다. 이 비용은 $t$가 커질수록 커진다.`,
      ...(pivot > k + 1
        ? [
            `$t=${pivot - 1}$에서도 더 드는 비용은 $${q}\\times ${2 * pivot - 1}=${increase(pivot - 1)}<${2 * p}$이다. 따라서 $${k + 1}$부터 $${pivot}$까지는 총비용이 계속 줄어든다.`,
          ]
        : []),
      pivot === j
        ? `이제 허용한 마지막 값 $t=${j}$에 이르렀으므로 $t=${k}$와 $t=${j}$만 비교하면 된다.`
        : same
          ? `$t=${pivot}$에서 더 드는 비용은 $${q}\\times ${2 * pivot + 1}=${2 * p}$점이다. 아끼는 비용과 같아 $t=${pivot + 1}$도 남는다. 그다음부터는 $${q}\\times ${2 * pivot + 3}=${increase(pivot + 1)}$점 이상 더 들어 총비용이 커진다.`
          : `$t=${pivot}$에서 더 드는 비용은 $${q}\\times ${2 * pivot + 1}=${increase(pivot)}>${2 * p}$이다. 여기서부터 총비용이 커지므로 $t=${k}$와 $t=${pivot}$만 남는다.`,
      ...compare.map(
        (t) =>
          `$t=${t}$이면 두 수의 차이는 각각 $${a}-${2 * t}=${a - 2 * t}$, $|${b}-${t * t}|=${Math.abs(b - t * t)}$이다. 비용은 $${p}\\times ${a - 2 * t}+${q}\\times ${Math.abs(b - t * t)}=${cost(t)}$점이다.`,
      ),
      ...winners.map(
        (t) =>
          `일차항의 계수는 ${a === 2 * t ? "그대로 두고" : `$${a - 2 * t}$번 줄이고`} 상수항은 $${Math.abs(b - t * t)}$번 ${b > t * t ? "줄이면" : "늘리면"} $x^2+${2 * t}x+${t * t}=(x+${t})^2$이 된다.`,
      ),
      `더 적은 비용이 드는 경우는 없으므로 ${answer}이다.`,
    ],
    methods: [
      mark(
        `정수 $t$에 대해 두 항의 비용 $${p}|${a}-2t|+${q}|${b}-t^2|$을 얻었다.`,
        `가능한 두 계수를 $2t,t^2$으로 썼다.`,
        `바뀐 일차항의 계수가 홀수이면 그 제곱이 $4$의 배수가 아님을 보였다.`,
        `일차항의 계수도 $t$라고 보고 $${a}$와의 차이를 구했다.`,
      ),
      mark(
        `두 수가 원래 값에 더 가까워지는 방향을 밝혀 $${k}\\le t\\le ${j}$로 좁혔다.`,
        `$${k * k}<${b}<${(k + 1) ** 2}$을 확인했다.`,
        `가능한 비용 하나를 정한 뒤 각 항의 비용만으로 그보다 비싼 후보를 뺐다.`,
        `$t=${k + 1}$보다 큰 수는 비교 없이 모두 제외했다.`,
      ),
      mark(
        `추가되는 상수항 비용을 $${2 * p}$점과 비교해 $t=${pivot}$까지 조사했다.`,
        `$t$가 $1$ 늘면 상수항이 $2t+1$ 커짐을 밝혔다.`,
        `$${k}$부터 $${j}$까지 모든 정수에 대한 비용을 직접 나열했다.`,
        `$t=${k}$에서도 상수항 비용이 $${q}\\times ${2 * k + 1}$점 늘어난다고 보았다.`,
      ),
      mark(
        `$${min}$점으로 ${squares(winners)}을 만들고 다른 식은 더 비쌈을 밝혔다.`,
        `$t=${winners[0]}$에서 $${min}$점을 계산했다.`,
        `두 수를 바꾼 횟수의 모든 짝에서 $${min}$점 이하인 식을 검사했다.`,
        winners.length > 1
          ? `$${min}$점으로 가능한 다른 완전제곱식을 빠뜨렸다.`
          : `$${min}$점으로 바꾼 두 계수가 한 제곱에서 나오는지 확인하지 않았다.`,
      ),
    ],
  };
}

export const squareCost = algebra({
  id: "reasoning-m3-reach-square-cost",
  section: "인수분해",
  title: "완전제곱식을 만드는 비용",
  difficulty: "심화상",
  insight:
    "완전제곱식으로 가능한 계수 쌍을 정수로 좁힌 뒤, 두 변경 비용이 서로 반대로 움직이는 구간에서 이웃한 후보의 차이와 경계의 동점을 함께 따져야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, p, q] = read(
      content,
      figure,
      /^\$x\^2\+([1-9]\d?)x\+([1-9]\d?)\$의 일차항의 계수와 상수항 중 하나를 골라 \$1\$을 더하거나 빼는 일을 반복한다\. 한 번에 드는 비용은 일차항의 계수를 바꾸면 \$([1-9]\d?)\$점, 상수항을 바꾸면 \$([1-9]\d?)\$점이다\. 완전제곱식을 만드는 최소 비용과 그때 가능한 식을 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // A feasible budget comes from reaching x². Enumerate final constants
    // under that budget and test integral linear coefficients in both signs.
    let best = a * p + b * q;
    const hits: number[] = [];
    for (let c = 0; q * (c - b) <= best; c++) {
      const u = Math.sqrt(4 * c);
      if (!Number.isInteger(u)) continue;
      for (const linear of new Set([u, -u])) {
        const cost =
          (linear < a ? a - linear : linear - a) * p +
          (c < b ? b - c : c - b) * q;
        if (cost > best) continue;
        if (cost < best) hits.length = 0;
        best = cost;
        hits.push(linear / 2);
      }
    }
    if (!hits.length || hits.some((t) => t <= 0))
      throw Error("완전제곱식의 후보를 확인해야 합니다.");
    return `최소 비용은 $${best}$점, 가능한 식은 ${squares(hits)}`;
  },
});
