import { unitNum } from "@/lib/elementary/format";
import { readGridLines, unitLineGrid } from "../../../unitLineGrid";
import type { ReasoningCase } from "../types";
import {
  applicationSection,
  coefficient,
  mark,
  medium,
  read,
  signed,
  ratio,
} from "../m2Bridge/common";

const litres = (n: number | string) => unitNum(n, "L");
const intro =
  "한 수조에 급수관과 배수관이 하나씩 있다. 그림은 급수관만 열고 $x$분 후의 물의 양 $y\\,\\mathrm{L}$를 나타내는 직선을 연장한 것이다";
const scale =
  "두 축의 한 눈금은 각각 $1$이다. 각 관에서 매분 흐르는 물의 양은 일정하다";
const process =
  "처음 물의 양을 그림에서와 같게 한 후 한 관만 열었다. 도중에 그 관을 잠그는 동시에 다른 관을 열었고 이후에는 이 상태를 유지했다";
const request =
  "실험을 시작한 순간부터 마칠 때까지 수조가 가득 차거나 빈 적은 없었다. 처음 연 관과 시작부터 관을 바꿀 때까지 걸린 시간을 모두 구하고 그 이유를 설명하시오";

// Initial volume, inflow, loss with both open (negative for net gain),
// total elapsed minutes, final volume and capacity. No switching time stored.
const records = [
  [1, 1, 1, 7, 2, 8],
  [3, 2, 1, 3, 4, 8],
  [4, 3, -1, 5, 9, 15],
  [2, 3, 1, 3, 4, 9],
  [3, 1, 1, 6, 6, 7],
  [4, 1, 2, 5, 5, 8],
  [3, 2, -1, 6, 9, 10],
  [4, 3, -2, 5, 7, 10],
  [3, 3, -2, 5, 10, 14],
  [4, 2, 1, 5, 9, 14],
  [4, 1, 1, 5, 6, 10],
  [4, 2, -1, 5, 5, 10],
] as const;
function make([
  b,
  a,
  k,
  total,
  final,
  cap,
]: (typeof records)[number]): ReasoningCase {
  const drain = a + k;
  const input = (final - b + total * drain) / (a + drain);
  const output = total - input;
  const peak = b + input * a,
    low = b - output * drain;
  const firstIn = peak < cap,
    firstOut = low > 0;
  if (!(
    input > 0 &&
    output > 0 &&
    Number.isInteger(input) &&
    b < cap &&
    final < cap &&
    (firstIn || firstOut)
  ))
    throw Error("유량 기록 오류");
  const order =
    firstIn && firstOut ? "두 순서" : firstIn ? "급수부터" : "배수부터";
  const answer = [
    firstIn && `급수관을 먼저 연 경우 $${input}$분`,
    firstOut && `배수관을 먼저 연 경우 $${output}$분`,
  ]
    .filter(Boolean)
    .join(", ");
  const net = k > 0 ? `${litres(k)}씩 줄어든다` : `${litres(-k)}씩 늘어난다`;
  const forward = b + a <= 5;
  const rise = forward
    ? `(0,${b})$, $(1,${b + a})`
    : `(-1,${b - a})$, $(0,${b})`;
  const calc = forward ? `${b + a}-${b}` : `${b}-${b - a}`;
  return {
    parameters: { initial: b, inflow: a, netLoss: k, total, final, cap },
    branch: order,
    answer,
    figureSpec: unitLineGrid({ slope: a, yIntercept: b }),
    content: `${intro}. ${scale}. 두 관을 함께 열면 물의 양은 매분 ${net}.\n\n${process}. 수조의 용량은 ${litres(cap)}이고 시작한 지 $${total}$분 후의 물의 양은 ${litres(final)}이다. ${request}.`,
    steps: [
      `그림의 직선이 $y$축과 만나는 점은 $(0,${b})$이므로 처음 물의 양은 ${litres(b)}이다. 직선 위의 두 점 $${rise}$에서 $x$가 $1$만큼 증가할 때 $y$는 $${calc}=${a}$만큼 증가한다. 따라서 직선의 식은 $y=${coefficient(a)}x+${b}$이다.`,
      `급수관으로 매분 ${litres(a)}가 들어온다. 두 관을 함께 열면 매분 ${net}. 따라서 배수관으로 매분 빠져나가는 물의 양은 $${a}${signed(k)}=${drain}\\,(\\mathrm{L})$이다.`,
      `어느 관을 먼저 열더라도 물이 넘치거나 바닥난 적이 없으므로 들어온 양과 나간 양만으로 마지막 양을 나타낼 수 있다. 급수관을 연 시간을 $t$분이라 하면 배수관을 연 시간은 $(${total}-t)$분이다.`,
      `마지막 양을 이용하면 $${b}+${coefficient(a)}t-${coefficient(drain)}(${total}-t)=${final}$이다. 괄호를 풀면 $${b}+${coefficient(a)}t-${drain * total}+${coefficient(drain)}t=${final}$이므로 $${a + drain}t=${final}-${b}+${drain * total}=${input * (a + drain)}$이다. 따라서 급수 시간은 $${input * (a + drain)}\\div ${a + drain}=${input}$분, 배수 시간은 $${total}-${input}=${output}$분이다.`,
      `급수관을 먼저 열면 바꿀 때까지 물의 양이 늘어 $${b}+${a}\\times ${input}=${peak}$가 된다. ${firstIn ? `이 값은 용량인 $${cap}$보다 작고, 이후 $${peak}-${drain}\\times ${output}=${final}$까지 줄어도 물이 남으므로 가능하다.` : `이 값은 용량인 $${cap}$${peak === cap ? "과 같아 관을 바꿀 때" : "보다 커서 관을 바꾸기 전에"} 수조가 가득 차므로 불가능하다.`}`,
      `배수관을 먼저 열면 바꿀 때까지 물의 양은 $${b}-${drain}\\times ${output}=${low}$로 계산된다. ${firstOut ? `이 값은 양수이고, 이후 $${low}+${a}\\times ${input}=${final}$까지 늘어도 용량인 $${cap}$보다 작으므로 가능하다.` : `${low === 0 ? "관을 바꿀 때" : "계산한 양이 음수이므로 관을 바꾸기 전에 이미"} 수조가 비게 되어 불가능하다.`}`,
      `각 관을 연 시간은 한 가지로 정해지고 처음 연 관은 둘 중 하나이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `그래프에서 처음 양 ${litres(b)}와 급수량을 읽고 배수량이 분당 ${litres(drain)}임을 보인다.`,
        `기울기로 분당 급수량 ${litres(a)}를 구한다.`,
        "자료의 두 점 사이에서 늘어난 양으로 급수량을 설명해도 된다.",
        "함께 열었을 때의 변화량을 배수량으로 본다.",
      ),
      mark(
        `두 관을 연 시간이 각각 $${input}$분, $${output}$분으로 결정됨을 보인다.`,
        "급수 시간과 배수 시간의 합을 이용해 한쪽을 다른 쪽의 식으로 나타낸다.",
        "모든 시간 동안 한 관만 연 경우와 비교하여 시간을 구해도 된다.",
        "처음 물의 양을 빼고 마지막 물의 양을 계산한다.",
      ),
      mark(
        "두 순서에서 물의 양이 가장 많거나 적은 순간을 찾아 허용 여부를 모두 판정한다.",
        "한 순서에서만 관을 바꿀 때의 양과 용량 또는 바닥 조건을 비교한다.",
        "각 구간의 그래프가 허용 범위 안에 있는지 확인해도 된다.",
        "마지막 물의 양만 확인하고 도중에 수조가 비거나 가득 차는 경우를 허용한다.",
      ),
    ],
  };
}

export const valves = medium({
  id: "reasoning-m2-valve-order",
  section: applicationSection,
  title: "수조의 두 관과 물의 양",
  insight:
    "두 관을 함께 열 때와 따로 열 때의 변화량을 구별하고, 순서와 무관한 사용 시간과 순서에 좌우되는 수조의 한계를 나누어 판단한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [line] = readGridLines(figure, 1);
    const [, , , , [change, verb], , , [limit, elapsed, level]] = read(
      content.replace(".\n\n", ". "),
      undefined,
      ...intro.split(". "),
      ...scale.split(". "),
      /^두 관을 함께 열면 물의 양은 매분 \$([1-9])\\,\\mathrm\{L\}\$씩 (줄어든다|늘어난다)$/,
      ...process.split(". "),
      /^수조의 용량은 \$([1-9]\d?)\\,\\mathrm\{L\}\$이고 시작한 지 \$([1-9]\d?)\$분 후의 물의 양은 \$([1-9]\d?)\\,\\mathrm\{L\}\$이다$/,
      ...request.split(". "),
    );
    const before = line.yIntercept,
      after = Number(level),
      end = Number(elapsed),
      capacity = Number(limit);
    const rates = [
      line.slope,
      (verb === "늘어난다" ? 1 : -1) * Number(change) - line.slope,
    ];
    if (!(
      before > 0 &&
      before < capacity &&
      after < capacity &&
      rates[0] > 0 &&
      rates[1] < 0
    ))
      throw Error("수조 조건 오류");
    const answer: string[] = [];
    // Intersect the forward ray from the start and the backward ray from the
    // finish for each order. The switching level has to lie in the open strip.
    for (const i of [0, 1]) {
      const left = 2 * rates[i],
        right = 2 * rates[1 - i];
      const den = Math.abs(left - right),
        num = (2 * (after - before) - end * right) * Math.sign(left - right);
      const water = 2 * before * den + left * num;
      if (num > 0 && num < end * den && water > 0 && water < 2 * capacity * den)
        answer.push(
          `${i ? "배수" : "급수"}관을 먼저 연 경우 $${ratio(num, den)}$분`,
        );
    }
    if (!answer.length) throw Error("가능한 순서가 없습니다.");
    return answer.join(", ");
  },
});
