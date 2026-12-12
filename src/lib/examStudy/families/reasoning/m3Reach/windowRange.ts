import type { ReasoningCase } from "../types";
import { algebra, list, mark, operand, ratio, read, signed } from "./shared";

const givens = [
  [2, -12, 12, 4, 8],
  [-3, 30, -68, 6, 27],
  [3, 12, 13, 8, 75],
  [-2, -4, 4, 10, 162],
  [3, -24, 40, 3, 12],
  [-2, 20, -39, 5, 32],
  [2, 12, 23, 6, 50],
  [-4, 16, -7, 7, 100],
  [2, -4, -4, 3, 18],
  [-3, -6, 5, 4, 48],
  [4, -24, 43, 5, 36],
  [-2, 16, -31, 2, 24],
  [3, -12, 7, 3, 99],
  [-3, -18, -35, 4, 96],
  [2, 16, 39, 5, 70],
  [-4, 8, -2, 6, 240],
] as const;

function make([
  a,
  b,
  c,
  width,
  spread,
]: (typeof givens)[number]): ReasoningCase {
  const p = -b / (2 * a),
    q = c - a * p * p,
    abs = Math.abs(a);
  const limit = abs * width * width;
  const outside = spread > limit;
  const r = outside
    ? (spread / (abs * width) + width) / 2
    : Math.sqrt(spread / abs);
  const near = Math.max(0, r - width);
  const starts = [...new Set([p - r, p + r - width])];
  const farY = a * r * r + q,
    nearY = a * near * near + q;
  const high = Math.max(farY, nearY),
    low = Math.min(farY, nearY);
  const answer = `가능한 $t$는 ${list(starts)}, 최댓값은 $${high}$, 최솟값은 $${low}$`;
  return {
    parameters: { a, b, c, width, spread },
    branch: outside
      ? "한쪽에만 놓인 두 범위"
      : r === width
        ? "꼭짓점이 한쪽 끝"
        : 2 * r === width
          ? "두 끝이 똑같이 멂"
          : "꼭짓점 양쪽의 길이가 다름",
    content: `이차함수 $y=${a}x^2${signed(b)}x${signed(c)}$에서 $t\\le x\\le t+${width}$일 때 최댓값과 최솟값의 차가 $${spread}$이다. 가능한 실수 $t$를 모두 구하고, 각 경우의 최댓값과 최솟값을 구하여 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 끝에서만 함숫값을 비교하면 꼭짓점에서의 값을 놓칠 수 있다. $x^2${signed(-2 * p)}x=(x${signed(-p)})^2-${p * p}$이므로 $y=${a}(x${signed(-p)})^2${signed(c)}-${operand(a)}\\times ${p * p}$이다. 정리하면 $y=${a}(x${signed(-p)})^2${signed(q)}$이다.`,
      `$x$가 $${p}$에서 멀어질수록 제곱이 커져 $y$는 ${a > 0 ? "커진다" : "작아진다"}. 따라서 가장 먼 곳에서 ${a > 0 ? "최댓값" : "최솟값"}을, 가장 가까운 곳에서 ${a > 0 ? "최솟값" : "최댓값"}을 얻는다. 가장 먼 곳은 끝점이므로 두 끝까지의 거리 중 큰 것을 $r$이라 한다.`,
      `범위에 $${p}$이 들어 있으면 가장 가까운 거리는 $0$이다. 양쪽 끝까지의 거리의 합이 $${width}$이므로 $${ratio(width, 2)}\\le r\\le ${width}$이다. 두 함숫값의 차는 $${abs}r^2$이므로 커도 $${abs}\\times ${width}^2=${limit}$이다.`,
      `$${p}$이 들어 있지 않으면 두 끝이 모두 같은 쪽에 있다. 가까운 끝까지의 거리는 $r-${width}>0$이다. 두 거리의 차는 $${width}$이고 합은 $2r-${width}$이다. 제곱의 차를 인수분해하면 두 함숫값의 차는 $${abs}\\{r^2-(r-${width})^2\\}=${abs * width}(2r-${width})$이다. $r>${width}$이면 $2r-${width}>${width}$이므로 이 값은 $${limit}$보다 크다.`,
      outside
        ? `$${spread}>${limit}$이므로 두 끝이 같은 쪽에 있어야 한다. $2r-${width}=${spread}\\div ${abs * width}=${2 * r - width}$이므로 $r=(${2 * r - width}+${width})\\div 2=${r}$이다. 실제로 $${r}>${width}$이고 가까운 거리는 $${r}-${width}=${near}$이다.`
        : `$${spread}${spread === limit ? "=" : "<"}${limit}$이므로 범위에 $${p}$이 들어 있어야 한다. $r^2=${spread}\\div ${abs}=${r * r}$이다. 거리는 음수가 아니므로 $r=${r}$이고 $${ratio(width, 2)}\\le ${r}\\le ${width}$에 맞는다.`,
      `왼쪽 끝이 가장 먼 경우 그 끝은 $${p}$의 왼쪽에 있어야 하므로 $t=${p}-${r}=${p - r}$이다. 오른쪽 끝이 가장 먼 경우 $t+${width}=${p}+${r}$이므로 $t=${p}+${r}-${width}=${p + r - width}$이다. ${starts.length === 1 ? "두 끝이 똑같이 멀어서 두 경우가 일치한다." : "어느 쪽 끝이 더 먼지에 따라 두 경우가 생긴다."}`,
      ...starts.map(
        (t) =>
          `$t=${t}$이면 $${t}\\le x\\le ${t + width}$이다. $${p}$에서 양 끝까지의 거리는 각각 $${Math.abs(p - t)}$, $${Math.abs(t + width - p)}$이고 ${outside ? `가까운 끝까지의 거리는 $${near}$이다.` : `$${p}$도 범위에 들어 있다.`}`,
      ),
      `가장 먼 곳에서는 $y=${a}\\times ${r}^2${signed(q)}=${farY}$이고 가장 가까운 곳에서는 $y=${a}\\times ${near}^2${signed(q)}=${nearY}$이다. 실제로 $${high}-${operand(low)}=${spread}$이다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$y=${a}(x${signed(-p)})^2${signed(q)}$에서 $${p}$까지의 거리에 따른 값의 변화를 밝혔다.`,
        `꼭짓점의 $x$좌표 $${p}$을 구했다.`,
        `꼭짓점의 양쪽에서 $${p}$로부터의 거리를 키울 때 함숫값이 어떻게 바뀌는지 전개했다.`,
        `범위를 확인하지 않고 꼭짓점에서 반드시 최댓값이나 최솟값을 얻는다고 보았다.`,
      ),
      mark(
        `$${p}$의 포함 여부에 따라 차가 $${limit}$ 이하인지 그보다 큰지 구별했다.`,
        `꼭짓점이 범위 안에 있을 때의 차 $${abs}r^2$을 구했다.`,
        `꼭짓점이 두 끝 사이에 있을 때와 양쪽 밖에 있을 때의 식을 $t$로 각각 세웠다.`,
        outside
          ? `가까운 거리가 $0$이 아닌데도 $${abs}r^2=${spread}$로 정했다.`
          : `꼭짓점을 빼고 두 끝의 함숫값만 비교했다.`,
      ),
      mark(
        `$r=${r}$에서 두 끝의 역할을 바꾸어 ${list(starts)} 외에는 불가능함을 보였다.`,
        `거리가 $${r}$인 왼쪽 끝 $${p - r}$을 찾았다.`,
        `한 범위를 얻은 뒤 $${p}$를 기준으로 좌우가 뒤바뀐 범위까지 확인했다.`,
        starts.length === 1
          ? "같은 범위를 두 번 세었다."
          : `오른쪽 끝까지의 거리가 $${r}$인 범위를 빠뜨렸다.`,
      ),
      mark(
        `각 범위에서 최댓값 $${high}$과 최솟값 $${low}$을 확인하고 차를 검산했다.`,
        `가장 먼 끝에서의 함숫값 $${farY}$을 구했다.`,
        `두 끝과 범위에 들어가는 꼭짓점에서 원래 일반형에 직접 대입했다.`,
        `제곱의 최댓값이 곧 함수의 최댓값이라고 보아 계수와 상수항을 반영하지 않았다.`,
      ),
    ],
  };
}

export const windowRange = algebra({
  id: "reasoning-m3-reach-window-range",
  section: "이차함수의 최댓값과 최솟값",
  title: "함숫값의 차가 주어진 범위",
  difficulty: "심화중",
  insight:
    "꼭짓점이 범위에 들어가는지에 따라 가장 가까운 입력이 바뀐다. 함숫값의 차가 그 두 경우를 가르는 이유를 찾고 양 끝을 바꾸어도 되는지 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, c, w, d] = read(
      content,
      figure,
      /^이차함수 \$y=(-?[2-9])x\^2([+-][1-9]\d?)x([+-][1-9]\d{0,2})\$에서 \$t\\le x\\le t\+([1-9]\d?)\$일 때 최댓값과 최솟값의 차가 \$([1-9]\d{0,2})\$이다\. 가능한 실수 \$t\$를 모두 구하고, 각 경우의 최댓값과 최솟값을 구하여 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Use the original quadratic. Either f(t+w)-f(t)=±d or one endpoint
    // differs from f(vertex) by ±d. Evaluate ALL candidate intervals,
    // including the vertex only when it lies between the two endpoints.
    // Scale x by den and y by den² to avoid rounding a boundary or a tie.
    const den = 2 * Math.abs(a) * w,
      span = w * den,
      v = -Math.sign(a) * b * w;
    const f = (x: number) => a * x * x + b * x * den + c * den * den;
    const candidates = new Set<number>();
    const delta = Math.sqrt(4 * Math.abs(a) * d);
    for (const sign of [-1, 1]) {
      candidates.add(Math.sign(a) * (sign * d - a * w * w - b * w));
      if (Number.isInteger(delta)) {
        const edge = v + sign * delta * w;
        candidates.add(edge);
        candidates.add(edge - span);
      }
    }
    const hits = [...candidates]
      .sort((x, y) => x - y)
      .flatMap((t) => {
        const ys = [f(t), f(t + span)];
        if (t <= v && v <= t + span) ys.push(f(v));
        const min = Math.min(...ys),
          max = Math.max(...ys);
        return max - min === d * den * den ? [{ t, min, max }] : [];
      });
    if (!hits.length) throw Error("범위와 함숫값의 차를 확인해야 합니다.");
    const { max, min } = hits[0];
    return `가능한 $t$는 ${hits.map((o) => `$${ratio(o.t, den)}$`).join(", ")}, 최댓값은 $${ratio(max, den * den)}$, 최솟값은 $${ratio(min, den * den)}$`;
  },
});
