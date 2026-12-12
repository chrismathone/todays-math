import type { ReasoningCase } from "../types";
import { gcd } from "../middle/shared";
import { fraction, mark, medium, numbers, read } from "./common";

const drawings = [
  [["연결", 2, 3, 1, 3], "초록", "합", 231],
  [["연결", 1, 3, 2, 3], "노란", "합", 147],
  [["연결", 1, 3, 4, 5], "초록", "차", 47],
  [["연결", 2, 3, 4, 5], "노란", "차", 34],
  [["간격", 1, 5], "초록", "합", 96],
  [["간격", 2, 5], "노란", "합", 201],
  [["간격", 3, 7], "초록", "차", 48],
  [["간격", 7, 9], "노란", "차", 96],
  [["반복", 1, 3], "초록", "합", 160],
  [["반복", 2, 3], "노란", "합", 183],
  [["반복", 3, 4], "초록", "차", 98],
  [["반복", 4, 5], "노란", "차", 31],
] as const;

const inside =
  "서로 닮은 세 삼각형 가, 나, 다에서 가는 나의 내부에, 나는 다의 내부에 있다";
const colors =
  "가의 내부는 노란색, 나의 내부에서 가를 뺀 부분은 초록색, 다의 내부에서 나를 뺀 부분은 파란색으로 칠했다";
const ask =
  "노란색, 초록색, 파란색 부분의 넓이를 각각 구하고 그 값들이 둘레와 넓이 조건에 맞는 이유를 설명하시오";

type Perimeters = (typeof drawings)[number][0];

function lengths([kind, a, b, c, d]: Perimeters) {
  const pair = `$${a}:${b}$`;
  if (kind === "연결") {
    const m = (b * c) / gcd(b, c);
    const x = (a * m) / b,
      z = (d * m) / c;
    return {
      branch: "가운데 둘레를 맞추기",
      given: `가와 나의 둘레의 길이의 비는 ${pair}이고 나와 다의 둘레의 길이의 비는 $${c}:${d}$이다`,
      work: `두 비에서 나에 해당하는 수는 각각 $${b}$, $${c}$이다. 이 두 수의 최소공배수는 $${m}$이다. 앞의 비의 두 항에 $${m}\\div ${b}=${m / b}$을 곱하면 $${x}:${m}$이고, 뒤의 비의 두 항에 $${m}\\div ${c}=${m / c}$을 곱하면 $${m}:${z}$이다.`,
      partial: `나에 해당하는 두 수 $${b}$, $${c}$을 같게 만들어야 한다고 밝혔다.`,
      alternative: `나의 둘레를 $1$로 놓고 가와 다의 둘레를 각각 $${fraction(a, b)}$, $${fraction(d, c)}$로 나타냈다.`,
      error: `나에 해당하는 두 수가 다른데도 가와 나의 비 뒤에 $${d}$만 이어 붙였다.`,
      x,
      y: m,
      z,
    };
  }
  if (kind === "간격") {
    const twice = (a + b) % 2 !== 0;
    const x = twice ? 2 * a : a,
      z = twice ? 2 * b : b;
    const gap = (z - x) / 2;
    return {
      branch: "같은 길이씩 늘리기",
      given: `가와 다의 둘레의 길이의 비는 ${pair}이고 가에서 나로, 나에서 다로 갈 때 둘레의 길이가 같은 양만큼 늘어난다`,
      work: `${twice ? `나에 해당하는 수까지 자연수로 나타내기 위해 ${pair}의 두 항을 두 배로 하여 $${x}:${z}$로 쓴다. ` : ""}가에서 다까지 둘레의 길이가 늘어난 양을 똑같이 둘로 나누면 한 번에 늘어난 양은 비에서 $(${z}-${x})\\div 2=${gap}$에 해당한다. 나에 해당하는 수는 $${x}+${gap}=${x + gap}$이다.`,
      partial: "두 번에 걸쳐 둘레의 길이가 늘어난 양을 똑같이 나누었다.",
      alternative: `가와 다의 둘레를 각각 $${x}$, $${z}$로 놓고 나의 둘레를 $u$로 두어 $u-${x}=${z}-u$를 풀었다.`,
      error:
        "둘레의 길이가 같은 양만큼 늘어났으므로 넓이도 같은 양만큼 늘어난다고 보았다.",
      x,
      y: x + gap,
      z,
    };
  }
  const x = a * a,
    y = a * b,
    z = b * b;
  return {
    branch: "같은 비율로 늘리기",
    given: `가와 나의 둘레의 길이의 비와 나와 다의 둘레의 길이의 비가 모두 ${pair}이다`,
    work: `두 비를 잇기 위해 나에 해당하는 수를 $${a}\\times ${b}=${y}$로 맞춘다. 앞의 ${pair}의 두 항에 $${a}$을 곱하면 $${x}:${y}$이고 뒤의 ${pair}의 두 항에 $${b}$을 곱하면 $${y}:${z}$이다.`,
    partial: `가와 나의 비와 나와 다의 비를 각각 ${pair}로 적었다.`,
    alternative: `가의 둘레를 $1$로 놓고 $${fraction(b, a)}$을 두 번 잇달아 곱해 나와 다의 둘레를 차례로 나타냈다.`,
    error:
      "둘레의 길이의 비가 같다는 것을 둘레의 길이의 차가 같다는 뜻으로 보았다.",
    x,
    y,
    z,
  };
}

function make([
  perimeters,
  color,
  operation,
  amount,
]: (typeof drawings)[number]): ReasoningCase {
  const { x, y, z, branch, given, work, partial, alternative, error } =
    lengths(perimeters);
  const yellow = x * x,
    middle = y * y,
    whole = z * z;
  const green = middle - yellow,
    blue = whole - middle;
  const compare = color === "노란" ? yellow : green;
  const sum = operation === "합";
  const large = Math.max(compare, blue),
    small = Math.min(compare, blue);
  const units = sum ? compare + blue : large - small;
  const k = amount / units;
  const answer = `노란색 $${yellow * k}$, 초록색 $${green * k}$, 파란색 $${blue * k}$`;
  const ratio = `$${x}:${y}:${z}$`;
  const weights = `$${yellow}:${green}:${blue}$`;
  const timesU = (n: number) => (n === 1 ? "u" : `${n}u`);
  const relation = sum
    ? `${color}색과 파란색 부분의 넓이의 합은 $${timesU(compare)}+${timesU(blue)}=${timesU(units)}$이다.`
    : `$u>0$이고 $${large}>${small}$이므로 ${compare > blue ? `${color}색` : "파란색"} 부분이 더 넓다. 큰 쪽에서 작은 쪽을 빼면 $${timesU(large)}-${timesU(small)}=${timesU(units)}$이다.`;
  const check = sum
    ? `${compare * k}+${blue * k}`
    : `${large * k}-${small * k}`;
  return {
    parameters: { perimeters, color, operation, amount },
    branch,
    content: `${inside}. ${colors}. ${given}. ${color}색 부분과 파란색 부분의 넓이의 ${sum ? "합은" : "차는"} $${amount}$이다. ${ask}.`,
    answer,
    steps: [
      "닮은 삼각형에서는 대응하는 세 변의 길이가 모두 같은 비율로 변하므로 세 변의 길이를 더한 둘레도 그 비율로 변한다. 먼저 세 삼각형의 둘레의 길이의 비를 한꺼번에 나타내면 닮음비를 알 수 있다.",
      `${work} 따라서 가, 나, 다의 닮음비는 ${ratio}이다.`,
      `닮은 삼각형의 밑변과 그에 대한 높이가 모두 닮음비에 따라 변하므로 넓이의 비는 닮음비의 각 항을 제곱한 비이다. 가, 나, 다의 넓이의 비는 $${x}^2:${y}^2:${z}^2=${yellow}:${middle}:${whole}$이다.`,
      `다의 넓이를 $${whole}$등분한 한 부분의 넓이를 $u$라 놓는다. 노란색은 가의 내부 전체이므로 넓이가 $${timesU(yellow)}$이다. 초록색은 나에서 가를 뺀 부분이므로 넓이가 $${timesU(middle)}-${timesU(yellow)}=${timesU(green)}$이다. 파란색은 다에서 나를 뺀 부분이므로 넓이가 $${timesU(whole)}-${timesU(middle)}=${timesU(blue)}$이다. 세 색의 넓이의 비는 ${weights}이다.`,
      `${relation} 주어진 조건에 따라 $${timesU(units)}=${amount}$이므로 $u=${amount}\\div ${units}=${k}$이다.`,
      `따라서 노란색 부분의 넓이는 $${yellow}\\times ${k}=${yellow * k}$, 초록색 부분의 넓이는 $${green}\\times ${k}=${green * k}$, 파란색 부분의 넓이는 $${blue}\\times ${k}=${blue * k}$이다.`,
      `다시 합치면 나의 넓이는 $${yellow * k}+${green * k}=${middle * k}$이고 다의 넓이는 $${middle * k}+${blue * k}=${whole * k}$이다. 세 삼각형의 넓이의 비는 $${yellow * k}:${middle * k}:${whole * k}=${x}^2:${y}^2:${z}^2$이므로 둘레의 길이의 비 ${ratio}와 맞는다. ${color}색과 파란색 부분의 넓이의 ${sum ? "합은" : "차는"} $${check}=${amount}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `둘레의 길이의 비가 닮음비인 까닭을 밝히고 가, 나, 다 순으로 ${ratio}를 얻었다.`,
        partial,
        alternative,
        error,
      ),
      mark(
        `세 삼각형의 넓이의 비를 구하고 안쪽을 차례로 빼서 색별 넓이의 비 ${weights}를 얻었다.`,
        `세 삼각형의 넓이의 비를 $${yellow}:${middle}:${whole}$로 구했다.`,
        `다의 넓이를 $1$로 두고 나의 넓이를 $${fraction(middle, whole)}$, 가의 넓이를 $${fraction(yellow, whole)}$로 나타내어 색마다 차지하는 비율을 구했다.`,
        `파란색 부분의 비를 구할 때 두 삼각형의 둘레의 차에 해당하는 수를 먼저 제곱해 $(${z}-${y})^2=${(z - y) ** 2}$으로 보았다.`,
      ),
      mark(
        `${color}색과 파란색 부분의 넓이의 ${operation}에서 넓이의 비에서 한 단위에 해당하는 값 $${k}$을 구하고 세 넓이를 원래 조건과 대조했다.`,
        `주어진 넓이 $${amount}$이 다의 넓이의 $${fraction(units, whole)}$에 해당함을 구했다.`,
        `파란색 부분의 넓이를 $t$로 두고 ${color}색 부분의 넓이를 $${fraction(compare, blue)}t$로 나타내어 두 넓이의 ${operation}에 관한 방정식을 풀었다.`,
        sum
          ? `주어진 $${amount}$을 다의 넓이로 보고 세 색에 모두 나누었다.`
          : "넓이가 더 큰 색을 확인하지 않고 작은 넓이에서 큰 넓이를 뺐다.",
      ),
    ],
  };
}

export const areaBands = medium({
  id: "reasoning-m2-area-bands",
  section: "닮은 도형의 넓이의 비와 부피의 비",
  title: "둘레의 관계로 겹쳐 그린 삼각형의 색별 넓이 찾기",
  insight:
    "둘레의 관계를 세 삼각형의 닮음비로 바꾼 뒤 넓이의 비를 구해야 한다. 색칠한 부분은 안쪽 삼각형의 넓이를 빼서 구하므로 주어진 합이나 차가 전체의 어느 만큼인지 따져야 한다.",
  cases: drawings.map(make),
  solve(content, figure) {
    const [, , [line], [paint, op, total]] = read(
      content,
      figure,
      inside,
      colors,
      /(가와 나의 둘레의 길이의 비는 \$\d:\d\$이고 나와 다의 둘레의 길이의 비는 \$\d:\d\$이다|가와 다의 둘레의 길이의 비는 \$\d:\d\$이고 가에서 나로, 나에서 다로 갈 때 둘레의 길이가 같은 양만큼 늘어난다|가와 나의 둘레의 길이의 비와 나와 다의 둘레의 길이의 비가 모두 \$\d:\d\$이다)/,
      /(초록|노란)색 부분과 파란색 부분의 넓이의 (합은|차는) \$(\d+)\$이다/,
      ask,
    );
    const [a, b, c, d] = numbers(line);
    const gap = line.includes("같은 양");
    // A pair of one-digit ratios has a common integer representation
    // with outer term at most 9*9. Equal increments need at most 2*9.
    for (let outer = 3; outer <= 81; outer++)
      for (let mid = 2; mid < outer; mid++) {
        if (!gap && mid * (d ?? b) !== outer * (c ?? a)) continue;
        for (let inner = 1; inner < mid; inner++) {
          if (
            gap
              ? inner * b !== outer * a || mid - inner !== outer - mid
              : inner * b !== mid * a
          )
            continue;
          // Similar squares with the same perimeter ratios give the same
          // area ratios as the triangles. Count their disjoint unit cells.
          const cells = [0, 0, 0];
          for (let row = 1; row <= outer; row++)
            for (let col = 1; col <= outer; col++) {
              const limit = Math.max(row, col);
              cells[limit <= inner ? 0 : limit <= mid ? 1 : 2]++;
            }
          const part = cells[paint === "노란" ? 0 : 1];
          const known =
            op === "합은" ? part + cells[2] : Math.abs(part - cells[2]);
          if (!known)
            throw Error("두 부분의 넓이가 같아 양의 차가 나올 수 없습니다.");
          return cells
            .map(
              (count, i) =>
                `${["노란", "초록", "파란"][i]}색 $${fraction(count * Number(total), known)}$`,
            )
            .join(", ");
        }
      }
    throw Error("안에서 바깥으로 둘레가 커져야 합니다.");
  },
});
