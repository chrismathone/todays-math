import { cm, reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";
import { readPrompt, requireResults } from "../upper/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Reading = [left: number, right: number, opposite: boolean];
const readings: Reading[] = [
  [31, 52.4, false],
  [43, 72.96, false],
  [48, 84.38, false],
  [37, 79.8, false],
  [64, 115.36, false],
  [51, 110.92, false],
  [31, 64.12, true],
  [43, 96.82, true],
  [48, 139.08, true],
  [37, 99.1, true],
  [64, 138.52, true],
  [51, 154.5, true],
];

const report = (
  diameter: string | number,
  rim: string | number,
  marks: (string | number)[],
) =>
  `지름 ${cm(diameter)}, 원주 ${cm(rim)}, 함께 맞춘 눈금 ${marks.map(cm).join(" 또는 ")}`;

function measure([x, y, opposite]: Reading): ReasoningCase {
  const left = x * 100,
    right = Math.round(y * 100);
  const gap = (right - left) / 100,
    units = opposite ? 4.14 : 2.14;
  const d = (right - left) / (opposite ? 414 : 214);
  const rim = d * 314,
    fromLeft = (left + (opposite ? 1 : -1) * 100 * d) / 100;
  const fromRight = (right + (opposite ? -1 : 1) * 100 * d) / 100;
  const answer = report(d, rim / 100, [fromLeft, fromRight]);
  const effect = opposite ? "합" : "차";
  const check = (short: number, long: number, mark: number) => {
    const distance = (point: number, size: number) =>
      cm(`${Math.max(point, mark)}-${Math.min(point, mark)}=${size}`);
    return `함께 맞춘 눈금이 ${cm(mark)}이면 ${cm(short)}까지는 ${distance(short, d)}, ${cm(long)}까지는 ${distance(long, rim / 100)}이다. 두 끈은 ${opposite ? "서로 반대쪽" : short < long ? "모두 오른쪽" : "모두 왼쪽"}을 향하므로 기록에 맞는다.`;
  };
  return printed({
    parameters: { left: x, right: y, opposite },
    branch: opposite ? "두 끈이 반대 방향" : "두 끈이 한 방향",
    content: `원 모양 거울의 지름과 원주에 해당하는 길이로 끈을 하나씩 준비했다. 원주율의 어림값으로 $3.14$를 사용한다. 왼쪽에서 오른쪽으로 눈금의 수가 커지는 긴 줄자에 두 끈의 한쪽 끝을 같은 눈금에 맞추고 ${opposite ? "서로 반대 방향으로" : "둘 다 같은 방향으로"} 팽팽하게 폈다. 나머지 두 끝의 눈금은 ${cm(x)}와 ${cm(y)}이다.\n\n거울의 지름과 원주를 구하시오. 두 끈의 한쪽 끝을 함께 맞춘 눈금으로 가능한 값을 모두 구하고 다른 값은 될 수 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `두 끝의 눈금만으로는 각 끈의 길이를 바로 읽을 수 없다. 두 끝 사이의 거리는 함께 맞춘 눈금이 어디에 있든 ${cm(`${y}-${x}=${gap}`)}이다.`,
      opposite
        ? `두 끈이 서로 반대쪽으로 뻗었으므로 함께 맞춘 눈금은 ${cm(x)}와 ${cm(y)} 사이에 있다. 두 끝 사이에는 두 끈이 빈틈없이 이어져 있으므로 그 거리는 두 끈 길이의 합이다.`
        : `두 끈이 한쪽으로 뻗었으므로 함께 맞춘 눈금은 두 끝보다 왼쪽이거나 두 끝보다 오른쪽이다. 지름만큼의 길이는 두 끈에 공통이므로 두 끝 사이의 거리는 더 긴 원주에서 지름을 뺀 차이다.`,
      `원주율은 원주를 지름으로 나눈 값이므로 이 문제에서는 원주의 길이를 지름의 $3.14$배로 계산한다. 두 길이의 ${opposite ? "합은" : "차는"} 지름의 $3.14${opposite ? "+" : "-"}1=${units}$배이다.`,
      `지름은 ${cm(`${gap}\\div${units}=${d}`)}이고 원주는 ${cm(`${d}\\times3.14=${rim / 100}`)}이다. $${rim / 100}\\div${d}=3.14$로 주어진 원주율의 어림값과 맞는다.`,
      `지름에 맞춘 끈의 끝이 ${cm(x)}라면 함께 맞춘 눈금은 그보다 ${opposite ? "오른쪽" : "왼쪽"}으로 ${cm(d)} 떨어져 있다. 따라서 ${cm(`${x}${opposite ? "+" : "-"}${d}=${fromLeft}`)}이다. ${check(x, y, fromLeft)}`,
      `지름에 맞춘 끈의 끝이 ${cm(y)}라면 함께 맞춘 눈금은 그보다 ${opposite ? "왼쪽" : "오른쪽"}으로 ${cm(d)} 떨어져 있다. 따라서 ${cm(`${y}${opposite ? "-" : "+"}${d}=${fromRight}`)}이다. ${check(y, x, fromRight)}`,
      `지름에 맞춘 끈의 끝은 두 곳 중 하나이고 어느 쪽인지 정하면 함께 맞춘 눈금도 한 곳으로 정해진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 끝 사이의 거리 ${cm(gap)}가 두 끈 길이의 ${effect}인 이유를 끈의 방향으로 설명한다.`,
        partial: `두 끝의 눈금에서 거리 ${cm(gap)}를 구한다.`,
        alternative: `함께 맞춘 눈금을 종이에 표시한 뒤 ${opposite ? "양쪽 끈을 끝에서 끝까지 잇는" : "두 끈이 나란히 놓인 부분을 빼는"} 방법으로 두 끝 사이의 거리를 설명한다.`,
        error: `함께 맞춘 눈금을 모르는 채 ${cm(y)}를 원주의 길이로 읽는다.`,
      },
      {
        full: `원주를 지름의 $3.14$배로 보고 ${cm(gap)}가 지름의 $${units}$배임을 밝혀 두 길이를 구한다.`,
        partial: `원주와 지름을 각각 $3.14$몫과 한 몫으로 나타낸다.`,
        alternative: `지름이 ${cm(1)}일 때 두 끝이 ${cm(units)} 떨어지는 모형을 $${d}$배로 키운다.`,
        error: `두 끝 사이의 거리를 원주 하나로 간주하여 ${cm(gap)}를 $3.14$로 나눈다.`,
      },
      {
        full: `지름에 맞춘 끈이 끝나는 두 경우로 나누어 ${cm(fromLeft)}와 ${cm(fromRight)}를 구하고 나머지 끈의 끝까지 확인한다.`,
        partial: `지름에 맞춘 끈이 ${cm(x)}에서 끝나는 경우에 ${cm(fromLeft)}를 찾는다.`,
        alternative: `긴 끈의 끝을 ${cm(x)}와 ${cm(y)}에 차례로 놓고 ${cm(rim / 100)}만큼 되짚어 두 시작점을 찾는다.`,
        error: `짧은 끈이 언제나 ${cm(x)}에서 끝난다고 정해 ${cm(fromRight)}를 빠뜨린다.`,
      },
    ],
  });
}

export const ruler: ReasoningFamily = {
  id: "reasoning-g6-reach-ruler",
  grade: "초6",
  difficulty: "심화중",
  section: "2-5-1 원주와 원주율 알아보기",
  title: "거울을 잰 두 끈의 눈금",
  insight:
    "끈이 놓인 방향에 따라 두 끝 사이의 거리가 나타내는 양을 해석하고 원주와 지름의 관계를 이용해 어느 끝이 어떤 끈인지 두 경우를 검토해야 한다.",
  cases: readings.map(measure),
  solve(content, figure) {
    const [way, left, right] = readPrompt(
      content,
      /^원 모양 거울의 지름과 원주에 해당하는 길이로 끈을 하나씩 준비했다\. 원주율의 어림값으로 \$3\.14\$를 사용한다\. 왼쪽에서 오른쪽으로 눈금의 수가 커지는 긴 줄자에 두 끈의 한쪽 끝을 같은 눈금에 맞추고 (서로 반대 방향으로|둘 다 같은 방향으로) 팽팽하게 폈다\. 나머지 두 끝의 눈금은 \$([1-9]\d{0,2}(?:\.\d{1,2})?)\\,\\mathrm\{cm\}\$와 \$([1-9]\d{0,2}(?:\.\d{1,2})?)\\,\\mathrm\{cm\}\$이다\.\n\n거울의 지름과 원주를 구하시오\. 두 끈의 한쪽 끝을 함께 맞춘 눈금으로 가능한 값을 모두 구하고 다른 값은 될 수 없는 까닭을 설명하시오\.$/,
      figure,
    );
    const x = Math.round(+left * 100),
      y = Math.round(+right * 100);
    if (x >= y) throw Error("두 끝의 눈금을 확인하세요.");
    // Solve for the common mark from signed displacements first. The
    // published distances are then measured back from that mark.
    const sign = way.startsWith("서로") ? -1 : 1;
    const den = 314 - sign * 100;
    const matches: number[] = [];
    let small = 0,
      large = 0;
    for (const [d, c] of [
      [x, y],
      [y, x],
    ]) {
      const at = 314 * d - 100 * sign * c;
      if (at < 0) continue;
      small = Math.abs(at - d * den);
      large = Math.abs(at - c * den);
      matches.push(at);
    }
    const length = (n: number) =>
      n % den === 0 ? String(n / den / 100) : reduced(n, 100 * den);
    return report(
      length(small),
      length(large),
      requireResults(matches)
        .sort((a, b) => a - b)
        .map(length),
    );
  },
};
