import type { ReasoningCase } from "../types";
import { coefficient } from "../m3Medium/shared";
import {
  angle,
  deg,
  mark,
  pairs,
  questions,
  rangeFamily,
  roman,
  segment,
} from "./shared";

const [a, b, c] = ["BAC", "ABC", "ACB"].map(angle);
const [ac, bc] = ["AC", "BC"].map(segment);
const measures = {
  sum: `${ac}+${bc}`,
  first: `2${ac}+${bc}`,
  last: `${ac}+2${bc}`,
};
const windows = {
  strictA: `${deg(45)}<${a}<${deg(60)}`,
  closedB: `${deg(30)}<${a}\\le ${deg(45)}`,
  strictB: `${a}<${b},\\quad \\tan${b}<\\frac{3}{2}`,
  closedA: `${a}\\ge ${b},\\quad \\sin${a}<\\frac{4}{5}`,
};
const prompt = questions(
  ["sum", "first", "last"],
  ["strictA", "closedB", "strictB", "closedA"],
  ["pair"],
  (sum, window) =>
    `$${c}=${deg(90)}$인 삼각형 $${roman("ABC")}$에서 $${ac}$와 $${bc}$의 길이는 모두 자연수이다. $${measures[sum]}=#$이고 $${windows[window]}$이다. 가능한 순서쌍 $(${ac},${bc})$를 모두 구하고 그 이유를 설명하시오.`,
);
const totals = [22, 24, 30, 28, 48, 57, 72, 60, 69, 45, 63, 66];

function make(k: number, i: number): ReasoningCase {
  const { a: sum, b: window, print } = prompt.at(i);
  const atA = window.endsWith("A"),
    allow = window.startsWith("closed");
  const longer = atA ? bc : ac,
    shorter = atA ? ac : bc;
  const main = atA ? a : b;
  const m = sum === (atA ? "first" : "last") ? 2 : 1,
    n = sum === (atA ? "last" : "first") ? 2 : 1;
  const mx = coefficient(m) + "x",
    ny = coefficient(n) + "y";
  const endpoint = k / (m + n);
  const start = endpoint - (allow ? 0 : n);
  const convert = {
    strictA: `$${a}$가 $${deg(45)}$보다 크므로 $${b}=${deg(90)}-${a}<${deg(45)}$이다.`,
    closedB: `$${b}=${deg(90)}-${a}$이므로 $${deg(90)}-${deg(45)}\\le ${b}$이고 $${b}<${deg(90)}-${deg(30)}$이다.`,
    strictB: `$${a}<${b}$이고 $${a}+${b}=${deg(90)}$이므로 $2${b}>${deg(90)}$이다. 따라서 $${b}>${deg(90)}\\div 2=${deg(45)}$이다.`,
    closedA: `$${a}\\ge ${b}$이고 $${a}+${b}=${deg(90)}$이므로 $2${a}\\ge ${deg(90)}$이다. 따라서 $${a}\\ge ${deg(90)}\\div 2=${deg(45)}$이다.`,
  }[window];
  const tangent = window === "strictB",
    sine = window === "closedA";
  const special = tangent || sine;
  const leftFactor = tangent ? 2 : 3,
    rightFactor = tangent ? 3 : 4;
  const upper = special ? `${leftFactor}y<${rightFactor}x` : "y^2<3x^2";
  const tested: string[] = [],
    found: number[][] = [];
  let rejected = 0;
  for (let x = start; x > 0; x -= n) {
    const product = m * x,
      remainder = k - product,
      y = remainder / n;
    const lhs = special ? leftFactor * y : y * y,
      rhs = special ? rightFactor * x : 3 * x * x;
    const ok = lhs < rhs;
    const work = m === 1 ? `${k}-${x}` : `${k}-2\\times ${x}=${k}-${product}`;
    const compare = ok ? "<" : ">";
    const check = special
      ? `$${leftFactor}\\times ${y}=${lhs}$, $${rightFactor}\\times ${x}=${rhs}$`
      : `$${y}^2=${lhs}$, $3\\times ${x}^2=3\\times ${x * x}=${rhs}$`;
    tested.push(
      `$x=${x}$이면 $${ny}=${work}=${remainder}$${n === 2 ? `이고 $y=${remainder}\\div 2=${y}$` : ""}이다. ${check}이므로 ${lhs === rhs ? `두 값이 같아 $${upper}$에 어긋난다. 따라서 제외한다.` : `$${lhs}${compare}${rhs}$이다. ${ok ? "따라서 가능하다." : "따라서 제외한다."}`}`,
    );
    if (!ok) {
      rejected = x;
      break;
    }
    found.push(atA ? [x, y] : [y, x]);
  }
  if (!found.length || !rejected || !Number.isInteger(endpoint))
    throw Error("두 직각변의 경계를 확인해야 합니다.");
  const answer = pairs(found);
  const sign = allow ? "\\le " : "<";
  const upperReason = tangent
    ? `$\\tan${main}=\\frac{y}{x}<\\frac{3}{2}$에서 양변에 양수 $2x$를 곱하면 $2y<3x$이다.`
    : sine
      ? `빗변의 길이는 $\\sqrt{x^2+y^2}$이다. $\\sin${main}=\\frac{y}{\\sqrt{x^2+y^2}}<\\frac{4}{5}$에서 양변을 제곱하면 $\\frac{y^2}{x^2+y^2}<\\frac{16}{25}$이므로 $25y^2<16(x^2+y^2)$이다. $25y^2-16y^2<16x^2$이므로 $9y^2<16x^2$이다. 두 길이가 양수여서 $3y<4x$이다.`
      : `또 $${main}<${deg(60)}$이고 $\\tan${deg(60)}=\\sqrt{3}$이므로 $\\frac{y}{x}<\\sqrt{3}$이다. $y<\\sqrt{3}x$의 양변이 양수이므로 $y^2<3x^2$이다.`;
  const lower = `${deg(45)}${sign}${main}`;
  return {
    parameters: { [sum]: k, angleRange: windows[window] },
    content: print(k),
    answer,
    branch:
      n === 2
        ? "홀짝으로 건너뛰는 후보"
        : allow
          ? "두 직각변이 같은 경우도 포함"
          : "두 직각변이 같은 경우 제외",
    steps: [
      `두 변의 비를 비교하려고 $${deg(45)}$ 이상인 각을 찾는다. ${convert}${window === "closedB" ? ` 따라서 $${lower}<${deg(60)}$이다.` : ""}`,
      `$${shorter}=x$, $${longer}=y$라 두면 $\\tan${main}=\\frac{y}{x}$이다. 예각이 클수록 탄젠트값은 커지고 $\\tan${deg(45)}=1$이다. $${lower}$에서 $1${sign}\\frac{y}{x}$이므로 $x${sign}y$이다.`,
      upperReason,
      `$x${sign}y$이므로 $${mx}+${coefficient(n)}x${sign}${mx}+${ny}=${k}$이다. 따라서 $${m + n}x${sign}${k}$이고 $x${sign}${k}\\div ${m + n}=${endpoint}$이다.`,
      `$${ny}=${k}-${mx}$이므로 ${n === 2 ? `오른쪽은 짝수여야 한다. $${k}$이 ${k % 2 ? "홀수" : "짝수"}이므로 $x$도 ${k % 2 ? "홀수" : "짝수"}이다. 따라서 $${allow ? start : `${endpoint}-2=${start}`}$부터 $2$씩` : `$x$는 $${allow ? start : `${endpoint}-1=${start}`}$부터 $1$씩`} 줄여 가며 확인한다. $x$가 작아질수록 $y$는 커지므로 한 번 $${upper}$에 어긋나면 그 뒤는 모두 제외된다.`,
      ...tested,
      `남은 쌍마다 두 변을 직각으로 잇는다. $${mx}+${ny}=${k}$이고 $x${sign}y$, $${upper}$이므로 두 예각도 조건에 맞는다. $${ac}$를 먼저 쓰면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${lower}$와 주어진 각의 조건에서 $x${sign}y$와 $${upper}$을 얻었다.`,
        `$\\tan${main}$의 값을 두 직각변의 비로 나타냈다.`,
        special
          ? `빗변을 구해 두 직각변의 길이로 주어진 삼각비의 범위를 직접 확인했다.`
          : `작은 쪽 각을 기준으로 $\\tan${deg(30)}$과 비교했다.`,
        `$${main}$의 탄젠트를 $x\\div y$로 놓았다.`,
      ),
      mark(
        `$${mx}+${ny}=${k}$에서 $x$의 첫 후보 $${start}$와 간격 $${n}$을 밝혔다.`,
        `$${m + n}x${sign}${k}$로 범위를 좁혔다.`,
        `$y$부터 정하고 $x$가 자연수가 되는지 조사했다.`,
        allow
          ? `$x=y=${endpoint}$인 경우를 누락했다.`
          : `두 각이 달라야 하는데 $x=y=${endpoint}$도 포함했다.`,
      ),
      mark(
        `$x=${rejected}$에서 멈추는 이유를 보이고 남은 쌍으로 실제 삼각형을 만들었다.`,
        `순서쌍 $(${found[0].join(",")})$이 가능함을 보였다.`,
        `두 직각변의 가능한 자연수 조합을 전부 만든 뒤 각의 조건을 적용했다.`,
        `$${ac}$와 $${bc}$의 순서를 뒤집어 큰 각의 맞은편 변이 더 짧아졌다.`,
      ),
    ],
  };
}

export const wholeLegs = rangeFamily({
  id: "reasoning-m3-range-whole-legs",
  section: "삼각비의 값",
  difficulty: "심화중",
  geometryPoints: "ABC",
  title: "자연수로 나타낸 두 직각변",
  insight:
    "두 예각을 한 각의 범위로 바꾸고 길이의 비를 정확히 비교해 자연수 후보가 어디에서 시작하고 끝나는지 밝혀야 한다.",
  cases: totals.map(make),
  solve(content, figure) {
    const {
      a: relation,
      b: condition,
      values: [k],
    } = prompt.read(content, figure);
    // Read AC and BC in print order and compare squared ratios at
    // the given boundaries, with no rounded trigonometric values.
    const result: number[][] = [];
    for (let first = 1; first < k; first++) {
      const second =
        (k - (relation === "first" ? 2 : 1) * first) /
        (relation === "last" ? 2 : 1);
      if (second <= 0 || !Number.isInteger(second)) continue;
      const h2 = first ** 2 + second ** 2;
      const value = 4 * second ** 2;
      const chosen = {
        strictA: 2 * h2 < value && value < 3 * h2,
        closedB: h2 < value && value <= 2 * h2,
        strictB: value < 2 * h2 && 4 * first ** 2 < 9 * second ** 2,
        closedA: value >= 2 * h2 && 25 * second ** 2 < 16 * h2,
      }[condition];
      if (chosen) result.push([first, second]);
    }
    if (!result.length) throw Error("가능한 두 변이 없습니다.");
    result.sort(([a, b], [c, d]) => Math.min(c, d) - Math.min(a, b));
    return pairs(result);
  },
});
