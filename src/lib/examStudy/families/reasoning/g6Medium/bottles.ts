import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { numbers, range, readPrompt, requireResults } from "../upper/shared";
import { mark, sixth } from "./common";

// Givens in tenths of a litre, the unit specified on the bottles.
type Tanks = [first: number, count: number, second: number, left: number];
const litres = (units: number) => unitNum(units / 10, "L");
const reading = (units: number, count: number) =>
  `${litres(units)}일 때 $${count}$병`;
function bottles(
  minimum: boolean,
  [first, count, second, left]: Tanks,
): ReasoningCase {
  const lower = minimum
    ? Math.ceil(first / count)
    : Math.floor(first / (count + 1)) + 1;
  const upper = minimum
    ? Math.floor((first - 1) / (count - 1))
    : Math.floor(first / count);
  const initial = range(lower, upper);
  const possible = initial.filter((v) => v > left);
  const limited = possible.length < initial.length;
  const used = second - left;
  const good = possible.filter((v) => used % v === 0);
  const bad = possible.find((v) => used % v)!;
  const answer = good.map((v) => reading(v, used / v)).join(", ");
  const trials = possible.map((v) => {
    const q = Math.floor(used / v),
      r = used % v;
    return r
      ? `한 병이 $${v}$단위이면 $${used}=${v}\\times${q}+${r}$이다. 병에 담았다는 양 중 $${r}$단위가 따로 남으므로 맞지 않는다.`
      : `한 병이 $${v}$단위이면 $${used}=${v}\\times${q}$이다. 나 통에서 $${q}$병을 채우면 정확히 $${left}$단위가 남는다.`;
  });
  const checks = good.map((v) => {
    const bulk = minimum ? count - 1 : count;
    const rest = first - v * bulk;
    const after = unitNum(
      `${first / 10}-${v / 10}\\times${bulk}=${rest / 10}`,
      "L",
    );
    const proof = minimum
      ? `가 통에서 $${bulk}$병을 가득 채우면 ${after}가 남는다. 이 양으로 마지막 한 병을 ${rest === v ? "꼭 채우므로" : "다 채우지 못해도 따로 담아야 하므로"} 모두 $${count}$병이 필요하다.`
      : `가 통에서 $${count}$병을 채우고 남는 양은 ${after}이므로 한 병을 더 채울 수 없다.`;
    return `한 병의 용량을 리터로 나타내면 ${unitNum(`0.1\\times${v}=${v / 10}`, "L")}이다. ${proof} 나 통은 ${unitNum(`${v / 10}\\times${used / v}+${left / 10}=${second / 10}`, "L")}로 처음 양과 같고 남은 ${litres(left)}가 한 병보다 적다.`;
  });
  const bounds = minimum
    ? [
        `가 통의 주스가 $${count}$병에 모두 들어가야 한다. 한 병이 $${lower - 1}$단위이면 $${lower - 1}\\times${count}=${(lower - 1) * count}$단위밖에 담을 수 없다. $${lower}\\times${count}=${lower * count}$단위이면 $${first}$단위를 모두 담을 수 있으므로 한 병은 적어도 $${lower}$단위이다.`,
        `$${count - 1}$병으로는 부족해야 한다. 한 병이 $${upper + 1}$단위 이상이면 $${upper + 1}\\times${count - 1}=${(upper + 1) * (count - 1)}$단위 이상 담을 수 있어 $${count - 1}$병으로 충분하다. $${upper}\\times${count - 1}=${upper * (count - 1)}$단위로는 부족하므로 가능한 용량은 ${numbers(initial)}단위이다.`,
      ]
    : [
        `가 통에서 $${count}$병은 채웠다. $${upper}\\times${count}=${upper * count}$이고 $${upper + 1}\\times${count}=${(upper + 1) * count}$은 $${first}$보다 크므로 한 병은 많아도 $${upper}$단위이다.`,
        `가 통에서 $${count + 1}$병은 채우지 못했다. 한 병이 $${lower - 1}$단위 이하면 $${lower - 1}\\times${count + 1}=${(lower - 1) * (count + 1)}$단위로도 $${count + 1}$병을 채울 수 있으므로 제외한다. $${lower}\\times${count + 1}=${lower * (count + 1)}$은 $${first}$보다 크다. 따라서 후보는 ${numbers(initial)}단위이다.`,
      ];
  return {
    parameters: {
      first: first / 10,
      count,
      minimum,
      second: second / 10,
      left: left / 10,
    },
    branch: minimum
      ? "마지막 병까지 세어 여러 용량 찾기"
      : "남은 양으로 한 병 더 채울 수 있는 후보 제외",
    content: `가 통에는 주스가 ${litres(first)}, 나 통에는 ${litres(second)} 들어 있다. 두 통의 주스를 섞지 않고 크기가 같은 빈 병에 따로 담는다. ${minimum ? `가 통의 주스를 모두 담으려면 최소 $${count}$병이 필요하다.` : `가 통에서 가득 채울 수 있는 병은 최대 $${count}$병이다.`} 나 통의 주스로 병을 최대한 많이 가득 채우니 ${litres(left)}가 남았다.\n\n한 병의 용량은 ${litres(1)}의 자연수 배이다. 가능한 용량을 모두 구하고, 각 용량으로 나 통에서 몇 병을 채웠는지와 다른 용량이 안 되는 이유를 설명하시오.`,
    answer,
    steps: [
      `한 병의 용량이 ${litres(1)}의 자연수 배이므로 ${litres(1)}를 한 단위로 세면 병의 크기도 자연수로 나타낼 수 있다. 가 통에는 $${first / 10}\\div0.1=${first}$단위, 나 통에는 $${second / 10}\\div0.1=${second}$단위가 있었다.`,
      ...bounds,
      `나 통에 남은 양은 $${left / 10}\\div0.1=${left}$단위이다. 가장 많이 채웠으므로 이 양은 한 병의 용량보다 작아야 한다. ${limited ? `따라서 $${left}$단위 이하를 제외하고 ${numbers(possible)}단위만 살핀다.` : "가 통에서 구한 후보는 모두 이 조건에 맞는다."}`,
      `나 통에서 가득 채운 병에 들어간 양은 $${second}-${left}=${used}$단위이다. 이 양을 한 병의 용량으로 나누면 나머지가 없어야 한다.`,
      ...trials,
      ...checks,
      `두 통의 조건을 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      minimum
        ? mark(
            `${litres(1)}를 한 단위로 하여 $${count}$병이면 충분하고 $${count - 1}$병이면 모자라는 용량 ${numbers(initial)}단위를 찾는다.`,
            `$${count}$병에 모두 담으려면 한 병이 $${lower}$단위 이상이어야 함을 밝힌다.`,
            `한 병을 ${litres(1)}씩 늘려 가며 $${first}$단위를 나누고, 나머지가 있을 때만 몫의 자연수 부분에 하나를 더해 필요한 병 수를 구한다.`,
            `$${count}$병을 꼭 채워야 한다고 보아 마지막 병이 덜 차는 경우를 놓친다.`,
          )
        : mark(
            `${litres(1)}를 단위로 하여 가 통에서 $${count}$병은 되고 $${count + 1}$병은 안 되는 용량 ${numbers(initial)}단위를 구한다.`,
            `$${count}$병을 채우려면 한 병이 $${upper}$단위 이하여야 함을 밝힌다.`,
            `한 병의 용량을 ${litres(1)}씩 늘려 가 통의 양을 나눈 몫의 자연수 부분이 $${count}$인 경우만 남긴다.`,
            `가 통에서 남은 양이 없다고 단정해 처음 양을 $${count}$등분한 값만 살핀다.`,
          ),
      mark(
        `나 통의 남은 양보다 크면서 $${used}$단위를 남김없이 나누는 용량 ${numbers(good)}단위를 빠짐없이 찾는다.`,
        `나 통에서 병에 담은 양이 $${used}$단위임을 구한다.`,
        `나 통에서 병 수를 하나씩 바꾸며 $${used}$단위를 똑같이 나누어 가 통의 후보 및 나 통의 나머지와 비교한다.`,
        limited
          ? `남은 ${litres(left)}로 한 병을 더 채울 수 있는 ${litres(lower)}도 답에 넣는다.`
          : `$${used}$단위를 $${bad}$단위씩 나누면 $${used % bad}$단위가 남는데도 가능한 용량으로 센다.`,
      ),
      mark(
        minimum
          ? `리터로 바꾸어 가 통에 필요한 병이 마지막 병까지 $${count}$병이고, 나 통에서는 ${litres(left)}가 남는지 확인한다.`
          : `한 병의 용량을 리터로 되돌리고 나 통의 병 수를 구한 뒤 두 통에서 각각 한 병보다 적게 남음을 확인한다.`,
        `${litres(good[0])}씩 담아 나 통에서 $${used / good[0]}$병을 채울 수 있음을 확인한다.`,
        minimum
          ? `가 통과 나 통을 각각 한 병의 용량으로 직접 나누어 가 통에서 덜 찬 병도 세었는지, 나 통에서 남는 주스의 양이 맞는지 확인한다.`
          : `두 통에서 각각 채운 병 수에 한 병을 더하면 처음 양을 넘는지 곱셈으로 확인한다.`,
        `한 병의 용량 $${good[0]}$단위를 ${unitNum(good[0], "L")}로 쓴다.`,
      ),
    ],
  };
}

const tanks: Tanks[] = [
  [17, 2, 54, 6],
  [23, 2, 97, 9],
  [25, 2, 81, 9],
  [27, 3, 133, 7],
  [39, 3, 141, 11],
  [43, 3, 166, 12],
  [44, 4, 189, 9],
  [74, 4, 196, 16],
];
const minimumCounts: Tanks[] = [
  [18, 3, 73, 1],
  [21, 3, 76, 4],
  [24, 3, 124, 4],
  [28, 4, 65, 2],
  [41, 4, 136, 4],
  [45, 5, 106, 7],
  [58, 5, 157, 1],
  [72, 6, 171, 3],
];

export const bottlesFamily = sixth({
  id: "reasoning-g6-bottle-capacity",
  section: "2-2-5 나누어 주고 남는 양 알아보기",
  title: "병 수와 남은 주스에서 한 병의 용량 찾기",
  insight:
    "가득 채운 병 수나 모두 담는 데 필요한 병 수로 용량의 범위를 정하고, 다른 통에서 실제로 담은 양은 나누어떨어지며 남는 양은 한 병보다 적어야 함을 함께 적용한다.",
  cases: [
    ...tanks.map((row) => bottles(false, row)),
    ...minimumCounts.map((row) => bottles(true, row)),
  ],
  solve(content, figure) {
    const [a, b, condition, k, ending, r] = readPrompt(
      content,
      /^가 통에는 주스가 \$([1-9]\.\d)\\,\\mathrm\{L\}\$, 나 통에는 \$([1-9]\d?\.\d)\\,\\mathrm\{L\}\$ 들어 있다\. 두 통의 주스를 섞지 않고 크기가 같은 빈 병에 따로 담는다\. (가 통의 주스를 모두 담으려면 최소|가 통에서 가득 채울 수 있는 병은 최대) \$([1-9])\$(병이 필요하다|병이다)\. 나 통의 주스로 병을 최대한 많이 가득 채우니 \$([01]\.\d)\\,\\mathrm\{L\}\$가 남았다\.\n\n한 병의 용량은 \$0\.1\\,\\mathrm\{L\}\$의 자연수 배이다\. 가능한 용량을 모두 구하고, 각 용량으로 나 통에서 몇 병을 채웠는지와 다른 용량이 안 되는 이유를 설명하시오\.$/,
      figure,
    );
    const minimum = condition.endsWith("최소");
    if (minimum !== (ending === "병이 필요하다"))
      throw Error("병 수의 조건이 맞지 않습니다.");
    const [first, second, remaining] = [a, b, r].map((x) =>
      Number(x.replace(".", "")),
    );
    if (!remaining || remaining >= second) throw Error("남은 양을 확인하세요.");
    // Fill from each tank until the next bottle will no longer fit.
    const answers: string[] = [];
    for (let v = 1; v <= second - remaining; v++) {
      let x = first,
        y = second,
        p = 0,
        q = 0;
      while (x >= v) {
        x -= v;
        p++;
      }
      while (y >= v) {
        y -= v;
        q++;
      }
      if (p + Number(minimum && x > 0) === Number(k) && y === remaining)
        answers.push(reading(v, q));
    }
    return requireResults(answers).join(", ");
  },
});
