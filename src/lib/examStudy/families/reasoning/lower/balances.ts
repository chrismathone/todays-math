import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { pairs } from "./cards";

type Balance = readonly [
  stones: number[],
  firstWeight: number,
  secondWeight: number,
];

// Sign records which pan takes the second weight. Every row has a tempting
// pair with exactly the right difference but no three-against-three placement.
const clues: readonly Balance[] = [
  [[40, 50, 60, 70, 90, 130], 40, 0],
  [[20, 30, 40, 70, 80, 110], 70, -10],
  [[24, 30, 36, 42, 48, 78], 42, 30],
  [[15, 25, 30, 40, 55, 60], 25, -5],
  [[20, 40, 60, 70, 80, 100], 50, 10],
  [[14, 21, 49, 56, 63, 77], 14, 0],
  [[40, 50, 70, 90, 110, 130], 50, 10],
  [[32, 48, 64, 80, 112, 128], 48, -16],
  [[18, 45, 54, 63, 72, 108], 18, 0],
  [[36, 48, 60, 84, 108, 132], 36, -12],
  [[20, 25, 35, 40, 45, 65], 20, 10],
  [[30, 40, 50, 70, 90, 100], 40, 0],
  [[18, 36, 72, 90, 144, 162], 18, -90],
  [[16, 20, 36, 52, 64, 68], 48, 16],
  [[28, 42, 70, 84, 98, 126], 28, 0],
  [[20, 50, 70, 80, 90, 110], 60, 20],
];

const grams = (value: number) => unitNum(value, "g");

function balanceCase([
  stones,
  firstWeight,
  secondWeight,
]: Balance): ReasoningCase {
  const side = secondWeight < 0 ? "오른쪽" : "왼쪽";
  const after = Math.abs(secondWeight);
  const secondReading = after
    ? `이번에는 ${side}에 ${grams(after)}짜리 추를 올리니 수평이 되었습니다.`
    : "이번에는 추 없이 수평이 되었습니다.";
  const change = firstWeight - secondWeight;
  const difference = change / 2;
  const combined = stones.reduce((sum, n) => sum + n, firstWeight);
  const left = combined / 2 - firstWeight;
  const candidates = pairs(stones)
    .filter(([a, b]) => b - a === difference)
    .map(([a, b]) => {
      const others = pairs(stones.filter((n) => n !== a && n !== b));
      const need = left - a;
      const rest = others.find(([x, y]) => x + y === need);
      return { a, b, label: `(${a}, ${b})`, need, rest };
    });
  const fits = candidates.filter((p) => p.rest);
  const rejected = candidates.filter((p) => !p.rest);
  if (rejected.length !== 1 || fits.length < 2)
    throw new Error("무게 차가 맞는 짝과 실제 배치를 확인하세요.");
  const miss = rejected[0];
  const answer = fits.map((p) => p.label).join(", ");
  const right = combined / 2;
  const total = combined - firstWeight;
  const reading = !after
    ? `바꾼 뒤에는 추 없이 수평이 되었으므로 처음의 차이 ${grams(firstWeight)}이 모두 없어졌습니다.`
    : secondWeight < 0
      ? `바꾼 뒤에는 오른쪽에 ${grams(after)}을 올려야 하니 이제는 왼쪽이 ${grams(after)} 더 무겁습니다. 처음의 차이 ${grams(firstWeight)}을 없애고도 ${grams(after)}만큼 더 바뀐 셈입니다. 그래서 두 값을 더한 ${grams(change)}만큼 달라졌습니다.`
      : `바꾼 뒤에도 왼쪽에 ${grams(after)}을 올려야 하니 왼쪽이 아직 ${grams(after)} 더 가볍습니다. 처음의 차이 ${grams(firstWeight)}에서 남은 차이 ${grams(after)}을 빼면 ${grams(change)}만큼 줄었습니다.`;
  const examples = fits.map(({ a, b, label, need, rest }) => {
    const [x, y] = rest!;
    const [u, v] = stones.filter((n) => ![a, b, x, y].includes(n));
    return `${label}의 경우 왼쪽에 ${a}, ${x}, ${y}을 놓습니다. ${left}에서 ${a}을 빼면 ${need}인데, ${x}와 ${y}의 합이 바로 ${need}입니다. 왼쪽은 $${a}+${x}+${y}=${left}$, 오른쪽은 $${b}+${u}+${v}=${right}$입니다.`;
  });
  const remaining = stones.filter((n) => n !== miss.a && n !== miss.b);
  const wrongSums = remaining.slice(0, -1).map((small, i) => {
    const larger = remaining.slice(i + 1);
    return `${small}에 ${larger.join(", ")}을 ${larger.length === 1 ? "" : "각각 "}더하면 ${larger.map((n) => small + n).join(", ")}입니다.`;
  });
  const newLeft = left + difference,
    newRight = right - difference;
  const verify = after
    ? `${side}에 ${after}을 더하면 양쪽이 모두 ${Math.max(newLeft, newRight)}이 됩니다.`
    : "추를 올리지 않아도 양쪽의 무게가 같습니다.";
  return {
    parameters: {
      stones,
      firstWeight,
      secondReading: after ? [side, after] : "수평",
    },
    branch: !after ? "level" : secondWeight < 0 ? "opposite-pan" : "same-pan",
    content:
      `무게가 각각 ${stones.map(grams).join(", ")}인 돌 6개를 양팔저울의 두 접시에 3개씩 올렸습니다. 왼쪽에 ${grams(firstWeight)}짜리 추를 더 올리니 수평이 되었습니다.\n\n` +
      `추를 내리고 양쪽에서 돌을 한 개씩 골라 서로 바꿨습니다. ${secondReading} 바꾼 두 돌의 무게를 g 단위로 짝지어 모두 쓰고, 빠짐없이 찾은 까닭을 설명하세요.`,
    answer,
    steps: [
      `처음에는 왼쪽에 ${grams(firstWeight)}짜리 추를 더 올려야 수평이 되었습니다. 따라서 돌만 놓고 보면 왼쪽이 오른쪽보다 ${grams(firstWeight)} 더 가벼웠습니다.`,
      reading,
      `돌을 바꾸어 왼쪽이 더 가벼워졌다면 오른쪽은 더 무거워져 처음의 차이가 더 커졌을 것입니다. 따라서 가벼운 돌이 처음에 왼쪽에 있었고, 더 무거운 돌이 왼쪽으로 왔습니다. 이때 왼쪽은 두 돌의 무게 차만큼 늘고 오른쪽은 그만큼 줄어듭니다. 그러므로 ${grams(change)}은 두 돌의 무게 차를 두 번 더한 값입니다. 이를 똑같이 둘로 나누면 ${grams(difference)}입니다.`,
      `이제부터 무게는 g 단위로 씁니다. 가벼운 돌부터 하나씩 골라 ${difference}을 더하면 차례로 ${stones.map((n) => n + difference).join(", ")}입니다. 이 중 실제로 있는 돌과 짝지으면 ${candidates.map((p) => p.label).join(", ")}뿐입니다.`,
      `차가 맞아도 두 돌을 서로 다른 접시에 놓을 수 있어야 합니다. 처음 왼쪽에 놓인 세 돌의 합을 구해 봅시다. 여섯 돌의 합은 $${stones.join("+")}$을 계산한 ${total}이고, 추 ${firstWeight}까지 더하면 ${combined}입니다. 수평일 때 한쪽은 그 절반인 ${right}입니다. 왼쪽에서 추 ${firstWeight}을 빼면 ${left}입니다.`,
      ...examples,
      `${miss.label}의 경우 왼쪽에 ${miss.a}을 놓으면 함께 놓을 두 돌의 합으로 필요한 값은 ${left}에서 ${miss.a}을 뺀 ${miss.need}입니다. ${miss.b}는 오른쪽에 있어야 하므로 남은 ${remaining.join(", ")} 중에서만 둘을 고를 수 있습니다.`,
      `두 돌 중 가벼운 돌을 먼저 정하고 더 무거운 돌을 하나씩 골라 봅시다. ${wrongSums.join(" ")} 여섯 가지 중 합이 ${miss.need}인 경우가 없으므로 이 짝은 안 됩니다.`,
      `남은 짝을 확인해 봅시다. 처음 왼쪽 합 ${left}에 추 ${firstWeight}을 더하면 오른쪽 합 ${right}과 같습니다. 추를 내리고 두 돌을 바꾸면 왼쪽은 ${difference}만큼 늘어 ${newLeft}, 오른쪽은 ${difference}만큼 줄어 ${newRight}입니다. ${verify} 따라서 가능한 짝은 ${answer}입니다.`,
    ],
    methods: [
      {
        full: `처음과 나중에 어느 쪽이 더 무거운지 따져 왼쪽에 늘고 오른쪽에서 줄어든 무게의 합이 ${grams(change)}이고 두 돌의 차가 ${grams(difference)}임을 보인다.`,
        partial: `추를 내린 직후 왼쪽이 ${grams(firstWeight)} 더 가벼움을 알아내고 바꾼 뒤 달라진 방향이나 크기를 설명한다.`,
        alternative: `두 번의 수평 상태에서 추의 무게를 빼고 왼쪽 돌의 합을 각각 ${grams(left)}, ${grams(left + difference)}으로 구해 비교한다.`,
        error: `한쪽에서 늘어난 만큼 반대편이 줄어드는 것을 놓쳐 ${grams(change)}을 두 돌의 무게 차로 본다.`,
      },
      {
        full: `무게 차가 ${grams(difference)}인 ${candidates.length}쌍을 빠짐없이 찾고, 처음 왼쪽 돌 세 개의 합이 ${grams(left)}임을 밝힌다.`,
        partial: `${fits[0]!.label} 등 차가 맞는 짝을 일부만 찾거나 처음 왼쪽 돌의 합만 정확히 구한다.`,
        alternative: `처음 왼쪽에 올릴 돌 세 개의 합이 ${grams(left)}인 경우를 모두 찾고 각 경우에서 서로 다른 접시의 돌만 바꾼다.`,
        error: `추를 포함한 ${grams(combined / 2)}을 왼쪽 돌 세 개의 무게로 사용한다.`,
      },
      {
        full: `${answer} 각각에 맞는 실제 배치를 보이고 ${miss.label}에서는 나머지 두 돌로 ${grams(miss.need)}을 만들 수 없음을 설명한다.`,
        partial: `${fits[0]!.label}에 맞는 실제 배치를 보이지만 다른 짝의 가능성을 모두 확인하지 못한다.`,
        alternative: `맞바꿀 두 돌을 덜어 낸 뒤 남은 네 돌을 두 개씩 나누는 세 가지 방법을 비교해 양쪽의 차가 ${grams(Math.abs(firstWeight - difference))}이 되는지 살핀다.`,
        error: `두 돌의 차만 보고 ${miss.label}까지 답에 넣는다.`,
      },
    ],
  };
}

export const balanceCases = clues.map(balanceCase);
