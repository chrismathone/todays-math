import { unitNum } from "@/lib/elementary/format";
import { simplify } from "@/lib/elementary/math";
import { printed } from "../g6Depth/print";
import { reduced } from "../g6Depth/measures";
import { readPrompt } from "../upper/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Weighing = [
  spacePercent: number,
  space: number,
  dinosaurs: number,
  minerals: number,
];
const readings: Weighing[] = [
  [15, 24, 65, 38],
  [20, 65, 98, 152],
  [24, 26, 64, 16],
  [25, 84, 177, 66],
  [28, 30, 15, 61],
  [30, 40, 33, 57],
  [35, 40, 33, 42],
  [40, 127, 46, 148],
  [45, 100, 70, 60],
  [48, 104, 68, 52],
  [50, 154, 61, 97],
  [55, 120, 68, 42],
];
const grams = (n: number | string) => unitNum(n, "g");
const report = (m: number | string, q: number | string, r: number | string) =>
  `자석 한 개 ${grams(m)}, 공룡 $${q}\\%$, 광물 $${r}\\%$`;
function weigh([p, a, b, c]: Weighing): ReasoningCase {
  const [front, rest] = simplify(p, 100 - p);
  const first = rest * a,
    other = front * (b + c),
    moreFirst = rest > 2 * front;
  const difference = Math.abs(first - other),
    count = Math.abs(rest - 2 * front);
  const m = difference / count;
  const x = a - m,
    y = b - m,
    z = c - m,
    total = x + y + z;
  const q = (y * 100) / total,
    r = (z * 100) / total;
  const answer = report(m, q, r);
  const factor = p / front;
  const left = moreFirst ? "우주" : "공룡과 광물",
    right = moreFirst ? "공룡과 광물" : "우주";
  return printed({
    parameters: { spacePercent: p, space: a, dinosaurs: b, minerals: c },
    branch: moreFirst
      ? "우주 쪽 자석이 더 많음"
      : "공룡과 광물 쪽 자석이 더 많음",
    content: `과학관에서 가장 보고 싶은 전시를 우주, 공룡, 광물 중 하나씩 고른 결과를 나무판에 원그래프로 나타냈다. 우주 조각은 원 전체의 $${p}\\%$이다. 나무판은 넓이가 같으면 무게도 같다. 세 조각을 잘라 각각 똑같은 자석 한 개씩을 붙였다.\n\n자석을 붙인 무게는 우주 ${grams(a)}, 공룡 ${grams(b)}, 광물 ${grams(c)}이다. 자석 한 개의 무게와 공룡, 광물의 백분율을 구하고 그렇게 정해지는 까닭을 설명하시오.`,
    answer,
    steps: [
      `원그래프에서는 조각의 넓이가 전체에서 차지하는 비율이 곧 그 전시를 고른 비율이다. 같은 넓이의 나무판끼리 비교하면 나무의 무게가 같아 자석 때문에 생긴 무게 차만 남는다.`,
      `공룡과 광물을 합친 넓이는 원 전체의 $100\\%-${p}\\%=${100 - p}\\%$이다. 우주와 나머지 두 조각을 합친 넓이의 비는 $${p}:${100 - p}$이다. 두 수를 각각 $${factor}$로 나누면 $${p}\\div${factor}=${front}$, $${100 - p}\\div${factor}=${rest}$이므로 넓이의 비는 $${front}:${rest}$이다.`,
      `우주 조각을 $${rest}$장 모은 것과 공룡과 광물을 한 쌍씩 $${front}$쌍 모은 것을 생각하면 양쪽 나무판의 넓이는 각각 $${front}\\times${rest}=${front * rest}$몫으로 같다. 자석은 우주 쪽에 $${rest}$개, 공룡과 광물 쪽에 $2\\times${front}=${2 * front}$개이다.`,
      `자석을 붙인 무게는 우주 쪽이 ${grams(`${a}\\times${rest}=${first}`)}이다. 공룡과 광물은 한 쌍이 ${grams(`${b}+${c}=${b + c}`)}이므로 이쪽은 ${grams(`${b + c}\\times${front}=${other}`)}이다.`,
      `${left} 쪽이 ${right} 쪽보다 ${grams(`${Math.max(first, other)}-${Math.min(first, other)}=${difference}`)} 무겁고 자석은 $${Math.max(rest, 2 * front)}-${Math.min(rest, 2 * front)}=${count}$개 더 많다. 따라서 자석 한 개의 무게는 ${grams(`${difference}\\div${count}=${m}`)}로 정해진다.`,
      `각각 자석 한 개의 무게를 빼면 우주 ${grams(`${a}-${m}=${x}`)}, 공룡 ${grams(`${b}-${m}=${y}`)}, 광물 ${grams(`${c}-${m}=${z}`)}이다. 나무판 전체는 ${grams(`${x}+${y}+${z}=${total}`)}이다.`,
      `나무판만의 무게를 비교하면 공룡은 $\\frac{${y}}{${total}}=\\frac{${q}}{100}=${q}\\%$, 광물은 $\\frac{${z}}{${total}}=\\frac{${r}}{100}=${r}\\%$이다. 우주는 $\\frac{${x}}{${total}}=${p}\\%$로 처음 조건에 맞고 $${p}\\%+${q}\\%+${r}\\%=100\\%$이다.`,
      `나무판 세 조각에 각각 자석을 붙이면 ${grams(`${x}+${m}=${a}`)}, ${grams(`${y}+${m}=${b}`)}, ${grams(`${z}+${m}=${c}`)}으로 원래 무게가 된다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `원그래프의 넓이의 비 $${front}:${rest}$에서 우주 $${rest}$장과 공룡, 광물 $${front}$쌍의 나무판 무게가 같음을 보인다.`,
        partial: `공룡과 광물을 합친 넓이가 전체의 $${100 - p}\\%$임을 밝힌다.`,
        alternative: `우주 조각 $${front + rest}$장과 원 전체 $${front}$장의 넓이가 같으므로 이 두 묶음의 나무판 무게도 같다고 놓는다.`,
        error: `자석까지 더한 우주의 무게 ${grams(a)}가 자석을 모두 붙인 무게의 $${p}\\%$라고 가정한다.`,
      },
      {
        full: `나무판 넓이가 같은 두 묶음의 무게 차 ${grams(difference)}가 자석 $${count}$개의 무게임을 이용해 한 개가 ${grams(m)}임을 보인다.`,
        partial: `나무판 넓이가 같은 두 묶음에서 자석 개수의 차 $${count}$개를 찾는다.`,
        alternative: `원 전체에 붙인 자석이 세 개임을 이용해 우주 $${front + rest}$장과 원 전체 $${front}$장의 자석 개수와 무게의 차를 비교한다.`,
        error: `공룡과 광물 한 쌍에 붙인 자석을 한 개로 세어 두 조각의 자석을 합한 ${grams(2 * m)}를 빼지 못한다.`,
      },
      {
        full: `나무판 총무게 ${grams(total)}를 기준으로 공룡 $${q}\\%$, 광물 $${r}\\%$를 구하고 우주의 비율과 세 무게를 확인한다.`,
        partial: `세 조각 중 공룡에서 자석을 뺀 ${grams(y)}를 구해 나무판 전체와 비교한다.`,
        alternative: `공룡, 광물 두 조각의 무게의 비 $${y}:${z}$로 남은 $${100 - p}\\%$를 나누어 각 비율을 구한다.`,
        error: `자석을 떼고도 공룡 나무판 ${grams(y)}를 자석을 포함한 ${grams(a + b + c)}와 비교한다.`,
      },
    ],
  });
}
export const magnets: ReasoningFamily = {
  id: "reasoning-g6-reach-magnets",
  grade: "초6",
  difficulty: "심화중",
  section: "1-5-3 원그래프",
  title: "과학관의 나무 원그래프",
  insight:
    "조각의 넓이와 자석을 붙인 무게의 비가 다르다. 넓이를 같게 모았을 때 남는 무게 차의 원인을 밝혀야 실제 비율을 복원할 수 있다.",
  cases: readings.map(weigh),
  solve(content, figure) {
    const [p, a, b, c] = readPrompt(
      content,
      /^과학관에서 가장 보고 싶은 전시를 우주, 공룡, 광물 중 하나씩 고른 결과를 나무판에 원그래프로 나타냈다\. 우주 조각은 원 전체의 \$([1-9]\d?)\\%\$이다\. 나무판은 넓이가 같으면 무게도 같다\. 세 조각을 잘라 각각 똑같은 자석 한 개씩을 붙였다\.\n\n자석을 붙인 무게는 우주 \$([1-9]\d{0,2})\\,\\mathrm\{g\}\$, 공룡 \$([1-9]\d{0,2})\\,\\mathrm\{g\}\$, 광물 \$([1-9]\d{0,2})\\,\\mathrm\{g\}\$이다\. 자석 한 개의 무게와 공룡, 광물의 백분율을 구하고 그렇게 정해지는 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    // Instead of weighing two stacks, solve for the total unmounted wood.
    // 3*space - (all three weights) removes all magnets even for fractional grams.
    const k = 3 * p - 100;
    const total = (2 * a - b - c) * 100 * Math.sign(k),
      base = Math.abs(k);
    const magnet = a * base * 100 - p * total;
    const dino = b * base * 100 - magnet,
      mineral = c * base * 100 - magnet;
    if (Math.min(total, magnet, dino, mineral) <= 0)
      throw Error("원그래프의 넓이와 무게가 맞지 않습니다.");
    return report(
      reduced(magnet, 100 * base),
      reduced(dino, total),
      reduced(mineral, total),
    );
  },
};
