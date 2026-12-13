import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
const records = [
  [12, 3, 3, 7, 37],
  [16, 5, 2, 6, 47],
  [18, 4, 4, 9, 59],
  [20, 7, 3, 6, 86],
  [14, 5, 2, 5, 72],
  [15, 3, 3, 8, 54],
  [17, 6, 4, 7, 101],
  [13, 4, 2, 7, 73],
  [16, 3, 5, 9, 67],
  [20, 5, 4, 11, 119],
  [19, 6, 2, 8, 139],
  [14, 4, 3, 8, 102],
  [15, 4, 4, 7, 111],
  [17, 5, 5, 9, 132],
  [16, 6, 3, 9, 167],
  [20, 4, 4, 8, 128],
];
function make([first, unit, a, b, q]: number[], i: number): ReasoningCase {
  const taller = i % 2 === 0;
  const height = (n: number) => first + (n - 1) * unit;
  const h = height(a),
    k = height(b);
  const target = q + Number((q - first) % unit === 0);
  const low = Math.floor((target - first) / unit) + 1,
    high = low + 1;
  if (height(low) === target || !(low > b))
    throw Error("경계를 사이에 둔 두 높이가 필요합니다. " + target);
  const countAnswer = `$${taller ? high : low}$개`;
  const answer = `$\\triangle=${first}+${unit}\\times(\\square-1)$, ${countAnswer}`;
  const criterion = taller
    ? "정해진 높이에 닿거나 그보다 높아지게 하는 데 필요한 가장 적은"
    : "정해진 높이를 넘지 않게 쌓을 수 있는 가장 많은";
  return {
    parameters: { a, b, h, k, target, taller },
    branch: taller ? "아래 경계" : "위 경계",
    content: `같은 컵을 포개어 쌓는다. 처음 한 개를 놓은 다음부터는 컵 한 개를 더 포갤 때마다 높이가 똑같이 늘어난다. $${a}$개를 쌓은 높이는 $${h}$ cm이고 $${b}$개를 쌓은 높이는 $${k}$ cm이다.\n\n컵의 수를 $\\square$, 쌓은 높이를 cm 단위로 나타낸 수를 $\\triangle$로 하여 두 양의 관계를 식으로 쓰세요. 정해진 높이가 $${target}$ cm일 때, ${criterion} 컵의 수를 구하고 그 까닭을 설명하세요.`,
    answer,
    steps: [
      `처음 한 개의 높이가 매번 더해지는 높이와 같다고 볼 수는 없다. 포개기 전부터 있던 부분의 높이를 빼기 위해 두 기록의 차를 비교한다.`,
      `컵을 $${b}-${a}=${b - a}$개 더 포갤 때 높이는 $${k}-${h}=${k - h}$ cm 늘어났다. 따라서 컵 한 개를 더 포갤 때마다 높이가 $${k - h}\\div${b - a}=${unit}$ cm 늘어난다.`,
      `컵이 $${a}$개라면 첫 컵 위에 $${a}-1=${a - 1}$개를 더 포갠 것이다. 그러므로 처음 한 개의 높이는 $${h}-${unit}\\times${a - 1}=${first}$ cm이다.`,
      `컵의 수가 $\\square$이면 첫 컵 뒤에 더 포갠 개수는 $\\square-1$이다. 따라서 $\\triangle=${first}+${unit}\\times(\\square-1)$이다. $\\square$에 $${b}$을 넣으면 $${first}+${unit}\\times${b - 1}=${k}$이므로 두 번째 기록과도 맞는다.`,
      `첫 컵에서 정해진 높이까지의 차는 $${target}-${first}=${target - first}$ cm이다. $${target - first}=${unit}\\times${low - 1}+${target - height(low)}$이므로 $${low - 1}$개를 더 포갠 뒤에도 $${target - height(low)}$ cm가 남는다.`,
      `첫 컵까지 세면 $${low}$개일 때 $${height(low)}$ cm, $${high}$개일 때 $${height(high)}$ cm이다. 컵을 포갤수록 높이가 늘어나고 이 두 개수 사이에 다른 자연수는 없다. 따라서 ${taller ? "처음으로 정해진 높이에 이르는" : "정해진 높이를 넘지 않는 가장 많은"} 컵의 수는 ${countAnswer}이다.`,
    ],
    methods: [
      mark(
        `컵 수와 높이의 차에서 한 개를 더할 때의 높이 $${unit}$ cm를 구하고 처음 높이가 $${first}$ cm임을 찾는다.`,
        "두 기록의 차로 한 개를 더할 때 늘어나는 높이를 구했다.",
        "컵을 한 개씩 빼는 표를 그려 첫 컵 높이를 구한다.",
        "전체 높이를 컵 수로 나누어 매번 늘어나는 높이로 삼는다.",
      ),
      mark(
        `$\\triangle=${first}+${unit}\\times(\\square-1)$과 같은 식을 쓰고 $${low}$개와 $${high}$개의 높이를 비교한다.`,
        "대응 관계를 올바르게 식으로 썼다.",
        `$\\triangle=${unit}\\times\\square+${first - unit}$을 이용하여 두 개수를 확인한다.`,
        "나눗셈의 몫을 바로 전체 컵 수로 쓴다.",
      ),
    ],
  };
}
export const cups = fifth({
  id: "reasoning-g5-stacked-cups",
  difficulty: "심화중",
  section: "1-3-2 대응 관계를 식으로 나타내기",
  title: "쌓은 컵의 높이에서 경계가 되는 컵 수 찾기",
  insight:
    "두 기록의 차에서 컵을 더 포갤 때 늘어나는 높이와 첫 컵의 높이를 분리하고 대응식을 거꾸로 읽는다.",
  cases: records.map(make),
  solve(text, figure) {
    const [x, y, w, z, t, mode] = read(
      text,
      /^같은 컵을 포개어 쌓는다\. 처음 한 개를 놓은 다음부터는 컵 한 개를 더 포갤 때마다 높이가 똑같이 늘어난다\. \$(\d+)\$개를 쌓은 높이는 \$(\d+)\$ cm이고 \$(\d+)\$개를 쌓은 높이는 \$(\d+)\$ cm이다\.\n\n컵의 수를 \$\\square\$, 쌓은 높이를 cm 단위로 나타낸 수를 \$\\triangle\$로 하여 두 양의 관계를 식으로 쓰세요\. 정해진 높이가 \$(\d+)\$ cm일 때, (정해진 높이에 닿거나 그보다 높아지게 하는 데 필요한 가장 적은|정해진 높이를 넘지 않게 쌓을 수 있는 가장 많은) 컵의 수를 구하고 그 까닭을 설명하세요\.$/,
      figure,
    );
    if (!(
      0 < +x &&
      +x < +w &&
      +w <= 20 &&
      0 < +y &&
      +y < +z &&
      +z < +t &&
      +t <= 250
    ))
      throw Error("두 기록 범위");
    const matches: string[] = [];
    for (let initial = 2; initial <= +y; initial++) {
      for (let step = 1; step < initial; step++) {
        let current = initial,
          count = 1,
          valid = true;
        while (count <= +w || current < +t) {
          if (
            (count === +x && current !== +y) ||
            (count === +w && current !== +z)
          ) {
            valid = false;
            break;
          }
          count++;
          current += step;
        }
        if (valid)
          matches.push(
            `$\\triangle=${initial}+${step}\\times(\\square-1)$, $${count - Number(current > +t && mode.endsWith("많은"))}$개`,
          );
      }
    }
    if (matches.length !== 1) throw Error("기록으로 개수를 정할 수 없음");
    return matches[0];
  },
});
