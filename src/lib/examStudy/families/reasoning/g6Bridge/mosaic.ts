import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt, requireResults } from "../upper/shared";
import { cm, square, reduced } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";

const readings = {
  모두: "모든 원의 둘레의 합은",
  작은: "작은 원들의 둘레의 합은",
  차: "큰 원들의 둘레의 합과 작은 원들의 둘레의 합의 차는",
};
type Design = [
  grid: boolean,
  count: number,
  divisions: number,
  white: boolean,
  area: number,
  measurement: keyof typeof readings,
  length: number,
];
const designs: Design[] = [
  [true, 3, 2, false, 113.04, "모두", 188.4],
  [true, 4, 2, true, 495.36, "모두", 753.6],
  [false, 6, 3, false, 678.24, "모두", 527.52],
  [false, 12, 3, true, 92.88, "모두", 527.52],
  [true, 3, 4, false, 452.16, "작은", 602.88],
  [true, 4, 2, true, 55.04, "작은", 301.44],
  [false, 11, 4, false, 552.64, "작은", 200.96],
  [false, 13, 2, true, 44.72, "작은", 226.08],
  [true, 3, 2, false, 452.16, "차", 75.36],
  [true, 4, 3, true, 123.84, "차", 75.36],
  [false, 12, 2, false, 150.72, "차", 37.68],
  [false, 20, 3, true, 154.8, "차", 75.36],
];
function mosaicCase([
  grid,
  count,
  k,
  white,
  area,
  measurement,
  length,
]: Design): ReasoningCase {
  const n = grid ? count * count : count;
  const scaled = Math.round(area * 100);
  const per = scaled / n;
  const rSquare = per / (white ? 86 : 314);
  const r = Math.sqrt(rSquare),
    small = r / k;
  const rim = 628 * r;
  const units = Math.round(length * 100) / rim;
  const split = k * k;
  const start = grid
    ? `가로와 세로로 각각 $${count}$칸씩 나누었다`
    : `모두 $${count}$칸 나누었다`;
  const observed = white ? "색칠하지 않은 부분" : "색칠한 부분";
  const proof: string[] = [];
  const counts: number[] = [];
  if (measurement === "모두") {
    const extra = units - n;
    proof.push(
      `처음 크기 그대로라면 둘레의 합은 $${n}$몫이다. 한 칸을 나누면 큰 원 한 개가 빠지고 작은 원 $${split}$개가 생기므로 $${k}-1=${k - 1}$몫씩 늘어난다. 늘어난 양은 $${units}-${n}=${extra}$몫이므로 나눈 칸은 $${extra}\\div${k - 1}=${extra / (k - 1)}$개이다.`,
    );
    counts.push(extra / (k - 1));
  } else if (measurement === "작은") {
    proof.push(
      `나누지 않은 칸에는 작은 원이 없다. 나눈 칸 한 개에 작은 원의 둘레가 $${k}$몫씩 들어가므로 나눈 칸은 $${units}\\div${k}=${units / k}$개이다.`,
    );
    counts.push(units / k);
  } else {
    proof.push(
      `처음에는 큰 원 쪽이 $${n}$몫 더 길다. 한 칸을 나눌 때마다 큰 원 쪽은 한 몫 줄고 작은 원 쪽은 $${k}$몫 늘어 두 쪽의 차를 좁히는 양은 $1+${k}=${k + 1}$몫이다. 작은 원 쪽이 앞선 뒤에는 그만큼씩 차가 벌어진다.`,
    );
    for (const larger of [true, false]) {
      const change = larger ? n - units : n + units;
      const cells = change / (k + 1);
      proof.push(
        `${larger ? `큰 원 쪽이 아직 $${units}$몫 더 길면 처음 차에서 그만큼을 뺀다.` : `작은 원 쪽이 $${units}$몫 더 길면 처음 차를 없애고 그만큼 더 바뀌었다.`} 따라서 $${n}${larger ? "-" : "+"}${units}=${change}$몫이 바뀌었고 나눈 칸은 $${change}\\div${k + 1}=${cells}$개이다.`,
      );
      counts.push(cells);
    }
  }
  const results = counts.map((cells) => {
    const largeCount = n - cells,
      smallCount = cells * split;
    const a = largeCount * rim,
      b = smallCount * 628 * small;
    const check =
      measurement === "차"
        ? `${Math.max(a, b) / 100}-${Math.min(a, b) / 100}`
        : measurement === "모두"
          ? `${a / 100}+${b / 100}`
          : `${smallCount}\\times${(628 * small) / 100}`;
    return {
      label: `나눈 칸 $${cells}$개, 원 $${largeCount + smallCount}$개`,
      check: `처음 칸 중 $${cells}$개를 골라 나누면 큰 원은 $${n}-${cells}=${largeCount}$개, 작은 원은 $${cells}\\times${split}=${smallCount}$개이므로 모두 $${largeCount}+${smallCount}=${largeCount + smallCount}$개이다. ${measurement === "작은" ? "" : `큰 원의 둘레 합은 ${cm(`${largeCount}\\times${rim / 100}=${a / 100}`)}, 작은 원의 둘레 합은 ${cm(`${smallCount}\\times${(628 * small) / 100}=${b / 100}`)}이다. `}${readings[measurement]} ${cm(`${check}=${length}`)}로 기록에 맞는다.`,
    };
  });
  const answer = `작은 원의 반지름 ${cm(small)}, ${results.map((x) => x.label).join(" 또는 ")}`;
  const colored = 314 * rSquare,
    cellArea = rSquare * 4;
  return printed({
    parameters: { grid, count, divisions: k, white, area, measurement, length },
    branch: {
      모두: "전체에서 늘어난 둘레",
      작은: "작은 원의 둘레 묶음",
      차: "두 가지 차의 방향",
    }[measurement],
    content: `전시판을 같은 크기의 정사각형 칸으로 ${start}. 이 중 몇 칸을 골라 각각 가로와 세로로 $${k}$등분하여 작은 정사각형으로 나누었다. 이제 큰 칸과 작은 칸에 각각 네 변에 꼭 닿는 원을 하나씩 그리고 원 안만 색칠했다.\n\n${observed}의 넓이는 ${square(area)}이고 ${readings[measurement]} ${cm(length)}이다. 원주율은 $3.14$로 계산한다. 작은 원의 반지름을 구하시오. 다시 나눈 처음 칸의 수와 그린 원의 총수를 짝지어 모두 구하고, 다른 답이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `나눈 칸 수를 모르므로 한 칸을 나누면 원의 넓이와 둘레가 각각 어떻게 바뀌는지 비교한다. 처음 칸은 ${grid ? `$${count}\\times${count}=${n}$개` : `$${n}$개`}이고, 다시 나누는 한 칸마다 작은 원 $${k}\\times${k}=${split}$개가 들어간다.`,
      `원의 지름은 그 칸의 한 변과 같으므로 작은 원의 반지름은 큰 원의 반지름을 $${k}$등분한 길이이다. 큰 원의 반지름을 한 변으로 하는 정사각형도 가로와 세로로 $${k}$등분하면 작은 원의 반지름을 한 변으로 하는 정사각형 $${split}$개로 나뉜다.`,
      `이 정사각형들의 넓이에 각각 $3.14$를 곱하면 원의 넓이가 된다. 따라서 작은 원 $${split}$개의 넓이의 합은 큰 원 한 개의 넓이와 같다. 한 칸을 나누어도 색칠한 넓이와 남긴 넓이는 모두 그대로이다.`,
      `처음 한 칸에서 ${observed}의 넓이는 ${square(`${area}\\div${n}=${per / 100}`)}이다. ${white ? `처음 칸의 한 변은 큰 원의 반지름의 두 배이므로 처음 칸은 반지름을 한 변으로 한 정사각형 $2\\times2=4$개와 같다. 색칠하지 않은 넓이는 이 정사각형 한 개의 $4-3.14=0.86$배이다.` : "색칠한 넓이는 큰 원의 반지름을 한 변으로 한 정사각형 넓이의 $3.14$배이다."}`,
      `따라서 반지름을 한 변으로 한 정사각형의 넓이는 ${square(`${per / 100}\\div${white ? 0.86 : 3.14}=${rSquare}`)}이다. $${r}\\times${r}=${rSquare}$이고 한 변이 길수록 넓이가 커지므로 큰 원의 반지름은 ${cm(r)}, 작은 원의 반지름은 ${cm(`${r}\\div${k}=${small}`)}로 정해진다.`,
      `큰 원의 둘레는 ${cm(`${r}\\times2\\times3.14=${rim / 100}`)}, 작은 원의 둘레는 ${cm(`${small}\\times2\\times3.14=${(628 * small) / 100}`)}이다. 큰 원의 둘레를 한 몫으로 보면 한 칸의 작은 원 둘레를 모두 합한 ${cm(`${(628 * small) / 100}\\times${split}=${(rim * k) / 100}`)}는 $${(rim * k) / 100}\\div${rim / 100}=${k}$몫이다. 주어진 길이는 $${length}\\div${rim / 100}=${units}$몫이다.`,
      ...proof,
      ...results.map((t) => t.check),
      `작은 원 $${split}$개의 넓이는 ${square(`${small}\\times${small}\\times3.14\\times${split}=${colored / 100}`)}로 큰 원 하나의 넓이 ${square(`${r}\\times${r}\\times3.14=${colored / 100}`)}와 같다. ${white ? `한 칸은 ${square(`${2 * r}\\times${2 * r}=${cellArea}`)}이므로 남는 넓이는 ${square(`${cellArea}-${colored / 100}=${per / 100}`)}이다. ` : ""}전시판에서 ${observed}의 넓이도 ${square(`${per / 100}\\times${n}=${area}`)}로 맞는다.`,
      `${measurement === "차" ? "더 긴 쪽은 두 가지이고 각각 나눈 칸 수가 한 가지로 정해졌다." : "한 칸을 더 나눌 때마다 기록한 둘레의 합이 일정하게 늘어나므로 다른 칸 수는 맞지 않는다."} 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `반지름을 한 변으로 하는 정사각형을 $${split}$개로 나누어 원들의 넓이 합이 변하지 않는 까닭을 보인다.`,
        partial: `작은 원의 반지름이 큰 원의 반지름의 $\\frac{1}{${k}}$임을 찾는다.`,
        alternative: `작은 칸과 큰 칸에서 원의 넓이가 각각 칸 넓이의 $3.14\\div4=0.785$배임을 보인다.`,
        error: `반지름처럼 작은 원 한 개의 넓이도 큰 원 넓이의 $\\frac{1}{${k}}$이라고 본다.`,
      },
      {
        full: `한 칸의 ${observed} 넓이 ${square(per / 100)}로 큰 원의 반지름 ${cm(r)}와 작은 원의 반지름 ${cm(small)}를 복원한다.`,
        partial: `처음 $${n}$칸에 똑같이 나눈 넓이 ${square(per / 100)}를 구한다.`,
        alternative: `처음 칸 자체의 넓이 ${square(cellArea)}를 구해 한 변 ${cm(2 * r)}를 찾고 이를 $${2 * k}$로 나눈다.`,
        error: `${square(rSquare)}인 정사각형의 한 변을 큰 원의 지름으로 잘못 본다.`,
      },
      {
        full: `큰 원의 둘레 ${cm(rim / 100)}를 한 몫으로 삼아 ${cm(length)}가 $${units}$몫임을 밝히고 나눈 칸 수 ${counts.map((n) => `$${n}$개`).join(", ")}를 구해 원의 수와 넓이도 검산한다.`,
        partial: `나눈 한 칸에서 작은 원들의 둘레 합이 큰 원 한 개의 $${k}$배임을 보인다.`,
        alternative: `처음 $${n}$칸 중 한 칸씩 작은 칸으로 바꾸면서 큰 원과 작은 원의 둘레 합을 표에 적고, ${measurement === "차" ? "두 합의 차가" : measurement === "작은" ? "작은 원의 둘레 합이" : "두 합을 더한 값이"} ${cm(length)}와 같은 줄을 모두 찾는다.`,
        error:
          measurement === "차"
            ? `두 둘레의 합 중 큰 원 쪽이 언제나 더 길다고 보아 $${counts[1]}$칸을 놓친다.`
            : `넓이가 그대로라서 처음 $${n}$칸에서 둘레의 합도 한 칸마다 ${cm(rim / 100)}로 일정하다고 본다.`,
      },
    ],
  });
}

export const mosaic: ReasoningFamily = {
  id: "reasoning-g6-bridge-mosaic",
  grade: "초6",
  difficulty: "심화중",
  section: "2-5-4 원의 넓이 구하는 방법 알아보기",
  title: "큰 칸을 잘게 나누어 그린 원 무늬",
  insight:
    "한 칸의 원을 여러 작은 원으로 바꾸어도 색칠한 넓이는 그대로인 이유를 찾고 둘레가 달라지는 양으로 다시 나눈 칸 수를 복원한다.",
  cases: designs.map(mosaicCase),
  solve(content, figure) {
    const [side, number, sub, paint, size, measure, perimeter] = readPrompt(
      content,
      /^전시판을 같은 크기의 정사각형 칸으로 (?:가로와 세로로 각각 \$([2-9])\$칸씩|모두 \$([1-9]\d?)\$칸) 나누었다\. 이 중 몇 칸을 골라 각각 가로와 세로로 \$([2-9])\$등분하여 작은 정사각형으로 나누었다\. 이제 큰 칸과 작은 칸에 각각 네 변에 꼭 닿는 원을 하나씩 그리고 원 안만 색칠했다\.\n\n(색칠한 부분|색칠하지 않은 부분)의 넓이는 \$([1-9]\d{0,4}(?:\.\d{1,2})?)\\,\\mathrm\{cm\}\^2\$이고 (모든 원의 둘레의 합은|작은 원들의 둘레의 합은|큰 원들의 둘레의 합과 작은 원들의 둘레의 합의 차는) \$([1-9]\d{0,3}(?:\.\d{1,2})?)\\,\\mathrm\{cm\}\$이다\. 원주율은 \$3\.14\$로 계산한다\. 작은 원의 반지름을 구하시오\. 다시 나눈 처음 칸의 수와 그린 원의 총수를 짝지어 모두 구하고, 다른 답이 없는 이유를 설명하시오\.$/,
      figure,
    );
    // Try each number of divided cells. Derive the small radius from the
    // measured perimeter first, then check the original areas, in hundredths.
    const total = side ? +side * +side : +number,
      k = +sub;
    const length = Math.round(+perimeter * 100);
    const area = Math.round(+size * 100);
    const matches: string[] = [];
    let radius = "";
    for (let count = 1; count < total; count++) {
      const large = total - count,
        small = count * k * k;
      const lengthFactor = measure.startsWith("모든")
        ? large * k + small
        : measure.startsWith("작은")
          ? small
          : Math.abs(large * k - small);
      if (!lengthFactor) continue;
      const divisor = 628 * lengthFactor;
      const painted = 314 * (large * k * k + small);
      const compare =
        paint === "색칠한 부분" ? painted : 400 * total * k * k - painted;
      if (
        BigInt(compare) * BigInt(length) ** BigInt(2) !==
        BigInt(area) * BigInt(divisor) ** BigInt(2)
      )
        continue;
      radius = reduced(length, divisor);
      matches.push(`나눈 칸 $${count}$개, 원 $${large + small}$개`);
    }
    return `작은 원의 반지름 ${cm(radius)}, ${requireResults(matches).join(" 또는 ")}`;
  },
};
