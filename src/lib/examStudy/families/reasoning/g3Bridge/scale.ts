import type { ReasoningCase } from "../types";
import { bridge, mark, minus, only, plus, read } from "./common";
import { mass, grams, measurePattern as qty } from "./measure";

type Given = readonly [red: number, blue: number, together: number];
// The scale's three displayed readings, in g. The offset is unknown.
const givens: readonly Given[] = [
  [1730, 1530, 3220],
  [2390, 2030, 4360],
  [1470, 1810, 3200],
  [2010, 2290, 4200],
  [1990, 1420, 3290],
  [2030, 1850, 3740],
  [1850, 2610, 4300],
  [1710, 2010, 3540],
  [1910, 1300, 3250],
  [1990, 1220, 3270],
  [1110, 1910, 3100],
  [1150, 1980, 3230],
  [1670, 1400, 3190],
  [1990, 1590, 3720],
  [1410, 1810, 3380],
  [1630, 1980, 3790],
];
const { format: weight } = grams;
const result = (red: number, blue: number, shift: number) =>
  `빨간 상자는 ${weight(red)}, 파란 상자는 ${weight(blue)}이고, 저울은 실제보다 ${weight(Math.abs(shift))} 더 ${shift > 0 ? "무겁게" : "가볍게"} 표시한다.`;

function make([red, blue, together]: Given): ReasoningCase {
  const actualRed = together - blue;
  const actualBlue = together - red;
  const shift = red - actualRed;
  const difference = Math.abs(shift);
  const higher = shift > 0;
  const error = higher ? "무겁게" : "가볍게";
  const twice = together % 1000 < Math.min(red % 1000, blue % 1000);
  const compare = (reading: number, actual: number) =>
    higher ? minus(reading, actual) : minus(actual, reading);
  const shown = (actual: number) =>
    higher ? plus(actual, difference) : minus(actual, difference);
  const answer = result(actualRed, actualBlue, shift);
  return {
    parameters: { red, blue, together },
    branch: `${error} 표시하고 ${twice ? "두" : "한"} 번 내림`,
    content: `어떤 저울은 물건을 올릴 때마다 실제보다 늘 같은 무게만큼 더 무겁게 표시하거나 늘 같은 무게만큼 더 가볍게 표시합니다. 빨간 상자만 올리면 ${weight(red)}, 파란 상자만 올리면 ${weight(blue)}, 둘을 함께 올리면 ${weight(together)}을 가리킵니다. 각 상자의 실제 무게와 저울이 어느 쪽으로 얼마나 다르게 표시하는지 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `한 상자만 올린 뒤 다른 상자를 더 올리면 두 번 다 저울은 같은 쪽으로 같은 무게만큼 틀린다. 두 눈금에서 똑같이 더해진 무게는 빼면 사라진다. 똑같이 덜 표시된 경우에도 두 눈금에 같은 무게를 보태면 차는 그대로이다. 따라서 눈금의 차가 나중에 올린 상자의 실제 무게이다.`,
      `빨간 상자를 더 올렸을 때의 차는 두 상자의 눈금 ${weight(together)}에서 파란 상자만의 눈금 ${weight(blue)}을 빼서 구한다. ${grams.subtract(together, blue)} 이것이 빨간 상자의 실제 무게이다.`,
      `파란 상자의 실제 무게도 두 상자의 눈금에서 빨간 상자만의 눈금 ${weight(red)}을 빼서 구한다. ${grams.subtract(together, red)}`,
      grams.convert([red, blue, together, actualRed, actualBlue]),
      `빨간 상자만 올렸을 때의 눈금 ${red}은 실제 ${actualRed}보다 ${higher ? "크다" : "작다"}. 차는 ${compare(red, actualRed)}이므로 저울이 ${difference}만큼 더 ${error} 표시한다. 파란 상자도 눈금 ${blue}와 실제 ${actualBlue}의 차가 ${compare(blue, actualBlue)}로 같다.`,
      `실제 무게로 확인하면 빨간 상자만 올릴 때 ${shown(actualRed)}, 파란 상자만 올릴 때 ${shown(actualBlue)}이다. 두 상자의 실제 무게를 더하면 ${plus(actualRed, actualBlue)}이고 함께 올릴 때는 한 번만 틀리므로 ${shown(actualRed + actualBlue)}이다. 세 눈금이 모두 맞는다.`,
      `두 눈금의 차로 각 상자의 실제 무게가 하나씩 정해지므로 다른 답이 없다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `같은 만큼 틀린 두 눈금의 차로 실제 무게를 구할 수 있는 이유를 밝히고 빨간 상자가 ${weight(actualRed)}임을 구한다.`,
        `두 상자의 눈금과 파란 상자만의 눈금을 비교한다.`,
        `실제 무게와 잘못 표시한 부분을 띠로 나타내어 두 띠의 끝 차이가 빨간 상자 무게임을 보인다.`,
        `두 눈금의 차 ${weight(actualRed)}에도 저울이 잘못 표시한 양이 남아 있다고 한다.`,
      ),
      mark(
        `파란 상자의 실제 무게 ${weight(actualBlue)}를 구하고 두 상자의 눈금을 실제와 비교해 ${weight(difference)}만큼 더 ${error} 보임을 밝힌다.`,
        `빨간 상자만의 눈금과 실제 무게의 차 ${weight(difference)}를 구한다.`,
        `따로 잰 두 눈금의 합 ${weight(red + blue)}과 한꺼번에 잰 눈금 ${weight(together)}을 비교해 따로 잴 때 한 번 더 틀리는 양을 먼저 정한다.`,
        `눈금이 실제보다 ${weight(difference)} 더 ${higher ? "가볍게" : "무겁게"} 표시된다고 방향을 바꿔 읽는다.`,
      ),
      mark(
        `두 상자의 실제 무게 합 ${weight(actualRed + actualBlue)}에서 한 번만 다르게 표시하면 ${weight(together)}이 됨을 보이고 따로 잰 눈금도 확인한다.`,
        `함께 올렸을 때의 실제 무게 ${weight(actualRed + actualBlue)}를 확인한다.`,
        `세 눈금을 각각 실제 무게로 고친 다음 따로 잰 두 실제 무게의 합이 함께 잰 실제 무게와 같음을 확인한다.`,
        `함께 올릴 때도 두 번 틀린다고 보아 ${weight(red + blue)}으로 표시된다고 한다.`,
      ),
    ],
  };
}

export const scale = bridge({
  id: "reasoning-g3-bridge-scale-offset",
  title: "늘 같은 만큼 틀리는 저울의 세 눈금",
  section: mass,
  difficulty: "심화중",
  insight:
    "표시된 무게를 그대로 더하면 저울이 두 번 틀린 값이 된다. 같은 만큼 잘못 표시된 두 눈금의 차는 정확하다는 점을 이용한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [r, b, pair] = read(
      content,
      figure,
      new RegExp(
        String.raw`^어떤 저울은 물건을 올릴 때마다 실제보다 늘 같은 무게만큼 더 무겁게 표시하거나 늘 같은 무게만큼 더 가볍게 표시합니다\. 빨간 상자만 올리면 ${qty}, 파란 상자만 올리면 ${qty}, 둘을 함께 올리면 ${qty}을 가리킵니다\. 각 상자의 실제 무게와 저울이 어느 쪽으로 얼마나 다르게 표시하는지 구하고, 그 이유를 써 보세요\.$`,
      ),
    ).map(grams.parse);
    // Try a common correction of either sign, and check additivity of
    // the corrected readings. The error cannot exceed the sum of all readings.
    const answers: string[] = [];
    for (
      let correction = -Math.min(r, b) + 1;
      correction <= r + b + pair;
      correction++
    ) {
      if (!correction) continue;
      const first = r + correction,
        second = b + correction;
      if (first + second === pair + correction)
        answers.push(result(first, second, -correction));
    }
    return only(answers);
  },
});
