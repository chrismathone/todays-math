import type { ReasoningCase } from "../types";
import {
  advanced,
  factor,
  integerSpan,
  list,
  mark,
  prices,
  ratio,
  read,
  requireData,
  tuples,
} from "./common";

const frames = [
  [1, 55, 2, 20, 0, 0],
  [1, 100, -2, 20, 0, 1],
  [1, 60, -3, 20, 1, 0],
  [1, 95, -3, 20, 1, 1],
  [1, 105, -6, 40, 2, 0],
  [1, 130, -13, 40, 2, 1],
  [-1, 128, -10, 25, 0, 0],
  [-1, 155, -6, 30, 0, 1],
  [-1, 150, -8, 40, 1, 0],
  [-1, 88, 2, 50, 1, 1],
  [-1, 116, 1, 50, 2, 0],
  [-1, 134, 4, 50, 2, 1],
] as const;
const limits =
  "변경 전후 모든 변의 길이는 센티미터 단위로 자연수이고 $k$는 $5$ 이상 $45$ 이하의 정수이다";
const ask =
  "그때의 원래 가로와 세로의 길이도 센티미터 단위로 구하고 다른 후보를 제외한 이유를 설명하시오";
const result = (k: number, x: number, y: number) =>
  `$k=${k}$, 가로 $${x}\\,\\mathrm{cm}$, 세로 $${y}\\,\\mathrm{cm}$`;

function primeProduct(value: number) {
  const parts: string[] = [];
  for (let p = 2; p <= value; p++) {
    let n = 0;
    while (value % p === 0) {
      n++;
      value /= p;
    }
    if (n) parts.push(n === 1 ? String(p) : `${p}^{${n}}`);
  }
  return parts.join("\\times ");
}
function make([
  direction,
  s,
  change,
  q,
  mode,
  max,
]: (typeof frames)[number]): ReasoningCase {
  const front = direction === 1;
  const before = front ? "세로" : "가로",
    after = front ? "가로" : "세로";
  const clue = [
    `원래는 ${before}가 더 길었다`,
    `바꾼 뒤에는 ${after}가 더 길다`,
    `원래는 ${before}가 더 길었지만 바꾼 뒤에는 ${after}가 더 길다`,
  ][mode];
  const t = s * q + direction * change * 100;
  const bound = Math.max(q + 5, Math.ceil(t / (s - 1)));
  const divisors = integerSpan(bound, q + 45).filter((v) => t % v === 0);
  const valid: number[][] = [];
  const rows = divisors.map((value) => {
    const x = t / value,
      y = s - x,
      k = value - q;
    const X = x * (100 + direction * k),
      Y = y * (100 - direction * q);
    const base = `$k=${k}$일 때 $(x,y)=(${x},${y})$이다.`;
    if (Y % 100)
      return `${base} 바꾼 세로가 $${ratio(Y, 100)}$이므로 자연수 조건에 맞지 않는다.`;
    const ok =
      (mode === 1 || (y - x) * direction > 0) &&
      (mode === 0 || (X - Y) * direction > 0);
    if (ok) valid.push([k, x, y]);
    return `${base} 바꾼 가로와 세로는 $(${X / 100},${Y / 100})$이다. ${ok ? "길이의 대소 조건을 만족한다." : "길이의 대소 조건을 만족하지 않는다."}`;
  });
  const [k, x, y] = valid[max ? valid.length - 1 : 0];
  const answer = result(k, x, y);
  const op = front ? "+" : "-";
  const lhs = front ? `kx-${q}y` : `${q}y-kx`;
  return {
    parameters: {
      direction,
      perimeter: 2 * s,
      changed: 2 * (s + change),
      q,
      mode,
      max,
    },
    branch: ["원래 길이 비교", "변경 후 비교", "긴 변의 방향 전환"][mode],
    content: `둘레가 $${2 * s}\\,\\mathrm{cm}$인 직사각형의 가로를 $k\\%$ ${front ? "늘리고" : "줄이고"} 세로를 $${q}\\%$ ${front ? "줄였더니" : "늘렸더니"} 둘레가 $${2 * (s + change)}\\,\\mathrm{cm}$가 되었다. ${limits}. ${clue}. 가능한 $k$의 ${max ? "최댓값" : "최솟값"}을 구하시오. ${ask}.`,
    answer,
    steps: [
      `길이는 센티미터 단위로 계산한다. 원래 가로와 세로를 $x$, $y$라 하면 $x+y=${2 * s}\\div 2=${s}$이다.`,
      `바꾼 길이의 합은 $${2 * (s + change)}\\div 2=${s + change}$이다. 백분율을 반영해 양변에 $100$을 곱하면 $(100${op}k)x+${100 - direction * q}y=${100 * (s + change)}$이다.`,
      `여기서 원래 식의 $100$배를 빼면 $${lhs}=${100 * (s + change)}-${100 * s}=${100 * change}$이다.`,
      `$y=${s}-x$를 넣고 정리하면 $(k+${q})x=${q}\\times ${s}${op}${factor(100 * change)}=${t}$이다.`,
      `따라서 $k+${q}$는 $${t}$의 약수이다. $k$의 조건에서 $${q + 5}\\le k+${q}\\le ${q + 45}$이고 $x\\le ${s - 1}$이므로 $k+${q}\\ge ${ratio(t, s - 1)}$도 필요하다.`,
      `$${t}=${primeProduct(t)}$이므로 $${bound}$부터 $${q + 45}$까지의 약수는 ${list(divisors)}이다. 각 약수로 $${t}$을 나누면 $x$가 정해진다.`,
      `바꾼 가로와 세로는 각각 $(100${op}k)x\\div 100$, $${100 - direction * q}y\\div 100$이다. 자연수 조건과 길이 비교를 함께 적용한다.`,
      ...rows,
      `남은 $(k,x,y)$는 ${tuples(valid)}이다. 이 중 $${k}$가 ${max ? "가장 크다" : "가장 작다"}.`,
      `실제로 원래 둘레는 $2\\times(${x}+${y})=${2 * s}$이고 바꾼 둘레는 $2\\times(${(x * (100 + direction * k)) / 100}+${(y * (100 - direction * q)) / 100})=${2 * (s + change)}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `둘레를 각각 반으로 나누어 $x+y=${s}$와 $(100${op}k)x+${100 - direction * q}y=${100 * (s + change)}$를 세웠다.`,
        `가로와 세로의 합이 $${s}$에서 $${s + change}$로 변함을 구했다.`,
        `두 변의 변화량 합이 $${change}$임을 이용하여 $${lhs}=${change * 100}$을 바로 구했다.`,
        `세로가 바뀐 뒤의 비율을 $${100 + direction * q}\\%$로 적용했다.`,
      ),
      mark(
        `두 식에서 $y$를 없애 $(k+${q})x=${t}$를 얻고 양의 정수인 두 인수로 해석했다.`,
        `$y=${s}-x$를 변경 후 식에 대입했다.`,
        `첫 식에 $${100 - direction * q}$를 곱해 바꾼 식에서 빼고 $x$의 계수를 비교했다.`,
        `$k+${q}$ 대신 $k$가 $${t}$의 약수라고 보았다.`,
      ),
      mark(
        `$k+${q}$의 약수 후보 ${list(divisors)}를 구하고 원래 길이와 바꾼 길이에서 자연수 조건을 검사했다.`,
        `$${q + 5}\\le k+${q}\\le ${q + 45}$로 약수의 범위를 제한했다.`,
        `$5$부터 $45$까지 각 $k$에서 $x=${t}\\div(k+${q})$와 나머지 세 길이가 자연수인지 확인했다.`,
        `원래 길이가 정수이면 바꾼 세로 $${100 - direction * q}y\\div 100$도 자동으로 정수라고 보았다.`,
      ),
      mark(
        `주어진 시점의 대소 조건까지 적용한 $${valid.length}$가지에서 $k=${k}$를 선택하고 두 둘레를 확인했다.`,
        `$k=${k}$에서 원래 길이 $${x}$, $${y}$와 변경한 두 길이를 비교했다.`,
        `허용된 $k$를 ${max ? "큰" : "작은"} 쪽부터 조사하여 $${k}$에서 처음으로 모든 조건이 맞음을 보였다.`,
        `대소 조건을 확인하지 않고 $k=${max ? 45 : 5}$를 답으로 정했다.`,
      ),
    ],
  };
}
export const frameChanges = advanced({
  id: "reasoning-m2-systems-frame-changes",
  section: prices,
  title: "바뀐 둘레와 두 변의 증감률",
  insight:
    "두 둘레의 차로 한 변을 소거하면 바뀔 수 있는 백분율이 약수로 좁혀진다. 변경 전의 정수 길이만으로는 부족하므로 변경 뒤의 길이와 대소까지 확인한다.",
  cases: frames.map(make),
  solve(content, figure) {
    const [[P, first, Q, second, R], , [clue], [goal]] = read(
      content,
      figure,
      /둘레가 \$([1-9]\d{1,2})\\,\\mathrm\{cm\}\$인 직사각형의 가로를 \$k\\%\$ (늘리고|줄이고) 세로를 \$([1-9]\d?)\\%\$ (줄였더니|늘렸더니) 둘레가 \$([1-9]\d{1,2})\\,\\mathrm\{cm\}\$가 되었다/,
      limits,
      /(원래는 (?:가로|세로)가 더 길었다|바꾼 뒤에는 (?:가로|세로)가 더 길다|원래는 (?:가로|세로)가 더 길었지만 바꾼 뒤에는 (?:가로|세로)가 더 길다)/,
      /가능한 \$k\$의 (최댓값|최솟값)을 구하시오/,
      ask,
    );
    const [p, q, z] = [P, Q, R].map(Number);
    const dir = first === "늘리고" ? 1 : -1;
    requireData(
      p % 2 === 0 && z % 2 === 0 && (second === "줄였더니") === (dir === 1),
    );
    const good: number[][] = [];
    for (let x = 1; x < p / 2; x++) {
      const y = p / 2 - x;
      if (
        (clue.includes("원래는 가로") && x <= y) ||
        (clue.includes("원래는 세로") && x >= y)
      )
        continue;
      const afterY = (y * (100 - dir * q)) / 100,
        afterX = z / 2 - afterY;
      if (!Number.isInteger(afterY) || afterX <= 0) continue;
      if (
        (clue.includes("뒤에는 가로") && afterX <= afterY) ||
        (clue.includes("뒤에는 세로") && afterX >= afterY)
      )
        continue;
      const k = (dir * 100 * (afterX - x)) / x;
      if (Number.isInteger(k) && k >= 5 && k <= 45) good.push([k, x, y]);
    }
    requireData(good.length);
    good.sort(([a], [b]) => (goal === "최댓값" ? b - a : a - b));
    const [k, x, y] = good[0];
    return result(k, x, y);
  },
});
