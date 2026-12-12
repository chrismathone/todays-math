import type { ReasoningCase, ReasoningFamily } from "../types";
import { cm, reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";
import { readPrompt } from "../upper/shared";

type Print = [
  first: number,
  second: number,
  pearChange: number,
  figChange: number,
  longer: boolean,
];
const charts: Print[] = [
  [40, 24, 6, 2, true],
  [20, 10, 2, 3, true],
  [50, 25, 1, 4, true],
  [40, 25, 3, 2, true],
  [30, 20, 2, 6, true],
  [60, 40, 3, 7, true],
  [60, 25, 2, 3, false],
  [50, 20, 6, 4, false],
  [60, 24, 9, 3, false],
  [25, 15, 1, 4, false],
  [50, 30, 4, 1, false],
  [50, 30, 1, 9, false],
];

const report = (p: string, q: string, r: string, s: string, t: string) =>
  `첫 띠는 배 $${p}\\%$, 무화과 $${q}\\%$, 감 $${r}\\%$, 둘째 띠는 배 $${s}\\%$, 무화과 $${t}\\%$`;

function harvestCase([first, second, x, y, longer]: Print): ReasoningCase {
  const change = x + y;
  const original = longer ? second - change : second + change;
  const dropped = first - original;
  const full = second / change,
    unit = original / change;
  const a = unit * x,
    b = unit * y,
    c = full * x,
    d = full * y;
  const p = (a * 100) / first,
    q = (b * 100) / first,
    r = (dropped * 100) / first,
    s = (c * 100) / second,
    t = (d * 100) / second;
  const answer = report(String(p), String(q), String(r), String(s), String(t));
  const direction = longer ? "길어졌다" : "짧아졌다";
  const back = longer ? "-" : "+";
  return printed({
    parameters: { first, second, pearChange: x, figChange: y, longer },
    branch: longer ? "남은 조각이 길어짐" : "남은 조각이 짧아짐",
    content: `수확한 배, 무화과, 감의 개수를 길이 ${cm(first)}인 띠그래프로 나타냈다. 그중 감을 뺀 나머지를 길이 ${cm(second)}인 띠그래프로 나타냈다. 첫 띠에 비해 둘째 띠에서 배를 나타내는 부분은 ${cm(x)}, 무화과를 나타내는 부분은 ${cm(y)} ${direction}.\n\n두 띠그래프에서 과일별 백분율을 각각 구하고 그렇게 정해지는 까닭을 설명하시오.`,
    answer,
    steps: [
      `첫 띠와 둘째 띠는 전체 길이도 다르고 전체로 삼은 과일의 수도 다르다. 그러나 배와 무화과의 개수는 각각 그대로이므로 이 두 과일의 조각을 합친 길이부터 비교한다.`,
      `배와 무화과를 합친 길이는 ${cm(`${x}+${y}=${change}`)} ${direction}. 둘째 띠는 이 두 조각뿐이므로 첫 띠에서 두 조각을 합치면 ${cm(`${second}${back}${change}=${original}`)}이다. 따라서 첫 띠에서 감 조각은 ${cm(`${first}-${original}=${dropped}`)}이다.`,
      `한 띠 안에서는 과일 한 개를 나타내는 길이가 종류에 관계없이 같다. 따라서 띠를 바꾸면 배 한 개와 무화과 한 개를 나타내는 길이는 똑같은 만큼 ${longer ? "늘어난다" : "줄어든다"}. 각 조각에서 달라진 길이의 비 $${x}:${y}$는 배와 무화과의 개수의 비이다.`,
      `배와 무화과의 길이를 각각 $${x}$몫과 $${y}$몫으로 보면 합은 $${change}$몫이다. 첫 띠의 한 몫은 ${cm(`${original}\\div${change}=${unit}`)}이므로 배 조각은 ${cm(`${unit}\\times${x}=${a}`)}, 무화과 조각은 ${cm(`${unit}\\times${y}=${b}`)}이다.`,
      `첫 띠의 전체 길이가 ${cm(first)}이므로 배는 $\\frac{${a}}{${first}}=\\frac{${p}}{100}=${p}\\%$, 무화과는 $\\frac{${b}}{${first}}=\\frac{${q}}{100}=${q}\\%$, 감은 $\\frac{${dropped}}{${first}}=\\frac{${r}}{100}=${r}\\%$이다.`,
      `둘째 띠의 한 몫은 ${cm(`${second}\\div${change}=${full}`)}이다. 배 조각은 ${cm(`${full}\\times${x}=${c}`)}, 무화과 조각은 ${cm(`${full}\\times${y}=${d}`)}이므로 배는 $\\frac{${c}}{${second}}=\\frac{${s}}{100}=${s}\\%$, 무화과는 $\\frac{${d}}{${second}}=\\frac{${t}}{100}=${t}\\%$이다.`,
      `두 띠에서 각각 $${p}\\%+${q}\\%+${r}\\%=100\\%$, $${s}\\%+${t}\\%=100\\%$이다. ${longer ? "둘째 띠에서 첫 띠" : "첫 띠에서 둘째 띠"}의 조각 길이를 빼면 배는 ${cm(`${Math.max(c, a)}-${Math.min(c, a)}=${x}`)}, 무화과는 ${cm(`${Math.max(d, b)}-${Math.min(d, b)}=${y}`)}로 두 기록에 맞는다.`,
      `두 조각의 길이의 비와 길이의 합이 각각 정해졌으므로 다른 비율은 나올 수 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 조각의 길이 변화를 합해 첫 띠에서 배와 무화과를 합친 길이 ${cm(original)}와 감의 길이 ${cm(dropped)}를 구한다.`,
        partial: `두 조각이 합하여 ${cm(change)} ${longer ? "길어졌음" : "짧아졌음"}을 찾는다.`,
        alternative: `두 띠 전체 길이의 차 ${cm(first - second)}에 두 조각의 변화 ${cm(change)}를 ${longer ? "더해" : "빼서"} 감의 길이를 구한다.`,
        error: `띠 자체가 짧아진 ${cm(first - second)}를 감 조각의 길이로 본다.`,
      },
      {
        full: `한 개를 나타내는 길이의 변화가 같으므로 배와 무화과의 개수의 비가 $${x}:${y}$임을 밝히고 첫 띠에서 각각 ${cm(a)}, ${cm(b)}를 얻는다.`,
        partial: `배 조각에서 달라진 ${cm(x)}와 무화과 조각에서 달라진 ${cm(y)}를 비교해 두 띠에서 과일 개수의 비가 변하지 않음을 밝힌다.`,
        alternative: `첫 띠의 두 조각을 합친 길이와 둘째 띠 전체 길이의 비 $${original}:${second}$가 배 조각끼리도 같음을 이용해 ${cm(x)}의 차로 배의 길이를 복원한다.`,
        error: `달라진 길이의 순서를 바꾸어 배가 $${y}$몫, 무화과가 $${x}$몫이라고 본다.`,
      },
      {
        full: `각각 ${cm(first)}와 ${cm(second)}를 전체로 삼아 과일별 백분율을 구하고 두 조각의 길이 변화가 모두 맞는지 확인한다.`,
        partial: `첫 띠에서 감 조각이 $${r}\\%$임을 바르게 구한다.`,
        alternative: `첫 띠에서 감을 제외한 $${p + q}\\%$를 새 전체로 하여 배의 몫 $${p}\\div${p + q}=${s}\\%$와 무화과의 몫을 구한다.`,
        error: `둘째 띠의 배 조각 ${cm(c)}를 첫 띠의 전체 길이 ${cm(first)}로 나누어 둘째 띠의 비율로 쓴다.`,
      },
    ],
  });
}

export const harvest: ReasoningFamily = {
  id: "reasoning-g6-reach-harvest",
  grade: "초6",
  difficulty: "심화중",
  section: "1-5-1 띠그래프",
  title: "과수원의 두 띠그래프",
  insight:
    "두 띠의 전체가 달라도 과일 한 개를 나타내는 길이의 변화는 종류에 관계없이 같다. 조각의 길이가 달라진 만큼을 비교해 두 과일의 몫을 되찾아야 한다.",
  cases: charts.map(harvestCase),
  solve(content, figure) {
    const [first, second, pear, fig, direction] = readPrompt(
      content,
      /^수확한 배, 무화과, 감의 개수를 길이 \$([1-9]\d?)\\,\\mathrm\{cm\}\$인 띠그래프로 나타냈다\. 그중 감을 뺀 나머지를 길이 \$([1-9]\d?)\\,\\mathrm\{cm\}\$인 띠그래프로 나타냈다\. 첫 띠에 비해 둘째 띠에서 배를 나타내는 부분은 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, 무화과를 나타내는 부분은 \$([1-9]\d?)\\,\\mathrm\{cm\}\$ (길어졌다|짧아졌다)\.\n\n두 띠그래프에서 과일별 백분율을 각각 구하고 그렇게 정해지는 까닭을 설명하시오\.$/,
      figure,
    );
    const sign = direction === "길어졌다" ? 1 : -1;
    // Split each centimetre into equal parts and try every position of the
    // division in the second strip. Equal proportions before and after require
    // (new pear length)*(sum of changes) = (new length)*(pear change).
    const parts = +pear + +fig,
      oldSize = +first * parts,
      newSize = +second * parts;
    for (let now = 1; now < newSize; now++) {
      const a = now - sign * +pear * parts,
        b = newSize - now - sign * +fig * parts,
        c = oldSize - a - b;
      if (Math.min(a, b, c) <= 0 || a * (newSize - now) !== b * now) continue;
      return report(
        reduced(a * 100, oldSize),
        reduced(b * 100, oldSize),
        reduced(c * 100, oldSize),
        reduced(now * 100, newSize),
        reduced((newSize - now) * 100, newSize),
      );
    }
    throw Error("두 그래프의 길이 기록이 맞지 않습니다.");
  },
};
