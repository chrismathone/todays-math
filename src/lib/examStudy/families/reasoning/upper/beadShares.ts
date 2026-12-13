import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, range, readPrompt, requireResults, tuples } from "./shared";

// Total followed by the three reduced ratios, in red, yellow, blue order.
type Beads = [
  total: number,
  redA: number,
  redB: number,
  yellowA: number,
  yellowB: number,
  blueA: number,
  blueB: number,
];

function distribute([total, a, b, c, d, e, f]: Beads): ReasoningCase {
  const red = a + b;
  const yellow = c + d;
  const blue = e + f;
  const redExtra = a - b;
  const yellowExtra = c - d;
  const copies = f - e;
  // Across this many identical distributions each original red/yellow
  // bundle can be balanced by a whole number of blue bundles.
  const redPack = copies * red + redExtra * blue;
  const yellowPack = copies * yellow + yellowExtra * blue;
  const all = total * copies;
  const maxYellow = Math.floor((all - redPack) / yellowPack);
  const remainder = (all - redPack) % yellowPack;
  const left = range(1, maxYellow).map((k) => all - k * yellowPack);
  const fits = left
    .flatMap((remaining, index) => {
      if (remaining % redPack !== 0) return [];
      const r = remaining / redPack;
      const y = index + 1;
      const z = (r * redExtra + y * yellowExtra) / copies;
      return Number.isInteger(z) ? [{ r, y, z }] : [];
    })
    .reverse();
  const pairs = tuples(fits.map(({ r, y }) => [r, y]));
  const answer = tuples(
    fits.map(({ r, y, z }) => [r * red, y * yellow, z * blue]),
  );
  const howMany =
    copies === 1
      ? "파랑 한 묶음으로 두 모둠의 차이를 한 개씩 메울 수 있습니다."
      : `파랑 한 묶음은 차이를 $${copies}$개씩 메웁니다. 묶음을 쪼개지 않고 계산하기 위해 처음과 똑같이 구슬을 나누어 놓은 것을 $${copies}$벌 모아 생각합니다. 구슬은 모두 $${total}\\times${copies}=${all}$개입니다.`;
  const factor = copies === 1 ? "" : `${copies}\\times`;
  const blueWork = fits.map(({ r, y, z }) => {
    const sum = `${r}\\times${redExtra}+${y}\\times${yellowExtra}`;
    return copies === 1 ? `$${sum}=${z}$` : `$(${sum})\\div${copies}=${z}$`;
  });
  const first = fits[0];
  const invalid = left.findIndex((n) => n % redPack !== 0);
  return {
    parameters: { total, red: [a, b], yellow: [c, d], blue: [e, f] },
    branch: copies === 1 ? "one-to-one" : "combined-differences",
    content:
      `빨강, 노랑, 파랑 구슬이 모두 $${total}$개 있습니다. 이 구슬을 두 모둠에 남김없이 나누어 주었습니다. ` +
      `가 모둠과 나 모둠이 받은 구슬 수의 비는 빨강이 $${a}:${b}$, 노랑이 $${c}:${d}$, 파랑이 $${e}:${f}$입니다. 세 색을 합하면 두 모둠이 받은 구슬 수는 서로 같습니다. ` +
      `처음에 각 색 구슬이 몇 개씩 있었을지 빨강, 노랑, 파랑 순으로 가능한 경우를 모두 쓰고, 빠짐없이 찾은 까닭을 설명하세요.`,
    answer,
    steps: [
      `세 비가 모두 가장 간단한 자연수의 비이므로 빨강은 $${red}$개, 노랑은 $${yellow}$개, 파랑은 $${blue}$개씩 묶을 수 있습니다. 한 묶음씩 나누면 가 모둠은 빨강 $${redExtra}$개와 노랑 $${yellowExtra}$개를 더 받고, 나 모둠은 파랑 $${copies}$개를 더 받습니다.`,
      howMany,
      `빨강 $${copies}$묶음에 파랑 $${redExtra}$묶음을 붙이면 두 모둠에 같은 수가 돌아갑니다. 이 꾸러미는 $${factor}${red}+${redExtra}\\times${blue}=${redPack}$개입니다. 마찬가지로 노랑 $${copies}$묶음과 파랑 $${yellowExtra}$묶음으로 만든 꾸러미는 $${factor}${yellow}+${yellowExtra}\\times${blue}=${yellowPack}$개입니다.`,
      `빨강과 노랑을 모두 이렇게 묶으면 파랑도 꼭 맞아야 합니다. 파랑이 남으면 나 모둠이, 모자라면 가 모둠이 더 많이 받기 때문입니다.`,
      `빨강 꾸러미 하나를 남겨 놓으면 $${all}-${redPack}=${yellowPack}\\times${maxYellow}${remainder ? `+${remainder}` : ""}$입니다. 따라서 노랑 꾸러미는 $1$개부터 $${maxYellow}$개까지만 살피면 됩니다. 이 순서대로 전체에서 노랑 꾸러미를 빼면 남는 구슬 수는 ${numbers(left)}입니다.`,
      `남은 구슬은 빨강 꾸러미로 묶어야 하므로 $${redPack}$의 배수만 고릅니다. (빨강 꾸러미 수, 노랑 꾸러미 수)로 쓰면 ${pairs}입니다. ${copies === 1 ? "각 꾸러미에 해당 색이 한 묶음씩 들어 있습니다." : `처음 빨강 한 묶음을 $${copies}$벌 모아 빨강 꾸러미 하나를 만든 셈입니다. 노랑도 마찬가지이므로 이 두 수는 곧 한 벌의 빨강, 노랑 묶음 수입니다.`}`,
      `${copies === 1 ? "두 종류의 꾸러미에 든 파랑 묶음 수를 더하면" : `두 종류의 꾸러미에 든 파랑 묶음 수를 모두 더해 $${copies}$등분하면`} 처음 파랑 묶음 수는 차례로 ${blueWork.join(", ")}입니다. 각 색의 묶음 수에 한 묶음의 구슬 수를 곱하면 ${answer}입니다. 모두 세 색이 있고 두 모둠이 각각 $${total / 2}$개씩 받습니다.`,
    ],
    methods: [
      {
        full: `세 비가 가장 간단한 비임을 이용해 색별로 한 묶음의 크기가 각각 ${numbers([red, yellow, blue])}개임을 보이고 어느 모둠이 몇 개 더 받는지 밝힌다.`,
        partial: `빨강 한 묶음은 $${red}$개이고 가 모둠이 $${redExtra}$개 더 받는다는 식으로 일부 색만 분석한다.`,
        alternative: `각 색에서 가와 나의 몫을 ${tuples([
          [a, b],
          [c, d],
          [e, f],
        ])}부터 각각 두 배, 세 배로 늘려 적고 차이의 규칙을 찾는다.`,
        error: `세 색 전체 $${total}$개를 빨강의 비 $${a}:${b}$에 맞춰 나눈다.`,
      },
      {
        full: `${copies === 1 ? "파랑을 짝지어" : `같은 배분 $${copies}$벌의 차이를 메워`} $${redPack}$개와 $${yellowPack}$개짜리 두 꾸러미로 모두 묶이는 이유를 설명한다.`,
        partial: `나 모둠이 파랑을 한 묶음마다 $${copies}$개 더 받으므로 빨강과 노랑의 차이를 메워야 함을 찾지만 묶는 방법을 완성하지 못한다.`,
        alternative: `모둠별로 $${total / 2}$개씩 받는다는 조건으로 각 색의 몫을 따로 기록하고 양쪽 합을 동시에 비교한다.`,
        error: `빨강과 노랑 한 묶음씩에서 가 모둠이 더 받는 수를 $${redExtra}+${yellowExtra}$ 대신 $${yellowExtra}-${redExtra}$처럼 빼서 계산한다.`,
      },
      {
        full: `노랑 꾸러미 수의 범위와 남은 수의 배수 조건으로 가능한 짝을 모두 찾는다. (빨강, 노랑)은 ${pairs}이다.`,
        partial: `노랑 꾸러미 $${first.y}$개인 경우처럼 가능한 조합을 일부만 찾거나 범위의 근거를 생략한다.`,
        alternative: `빨강과 노랑을 각각 $${red}$개, $${yellow}$개씩 늘려 $${total}$개 안에서 조사하고 남은 파랑의 비와 두 모둠의 합을 모두 검사한다.`,
        error: `노랑 꾸러미 $${invalid + 1}$개를 빼고 남은 $${left[invalid]}$개를 $${redPack}$개씩 나눌 수 있다고 본다.`,
      },
      {
        full: `파랑이 차례로 ${numbers(fits.map((row) => row.z))}묶음임을 밝히고 세 색의 실제 개수와 두 모둠의 총수가 맞는지 확인한다.`,
        partial: `파랑이 $${first.z}$묶음인 한 경우에만 색별 개수를 구해 확인한다.`,
        alternative: `$${total}$개에서 빨강과 노랑의 원래 개수를 빼서 파랑을 구하고 $${e}:${f}$의 비로 나누어 양쪽을 검산한다.`,
        error:
          copies === 1
            ? `파랑 $${first.z}$묶음을 $${first.z}$개로 잘못 적는다.`
            : `$${copies}$벌에 들어간 파랑 $${first.z * copies}$묶음을 한 벌의 묶음 수로 사용한다.`,
      },
    ],
  };
}

const givens: Beads[] = [
  [88, 3, 2, 3, 1, 1, 2],
  [120, 3, 2, 3, 1, 3, 4],
  [112, 2, 1, 4, 1, 2, 3],
  [126, 2, 1, 5, 4, 2, 3],
  [150, 3, 1, 4, 1, 1, 2],
  [132, 5, 4, 7, 4, 1, 2],
  [136, 2, 1, 3, 1, 2, 3],
  [128, 3, 2, 7, 4, 1, 2],
  [80, 2, 1, 3, 2, 1, 3],
  [120, 2, 1, 4, 1, 1, 3],
  [108, 2, 1, 5, 4, 5, 7],
  [144, 4, 3, 8, 3, 1, 3],
  [112, 2, 1, 6, 1, 2, 5],
  [120, 2, 1, 7, 6, 4, 7],
  [180, 3, 2, 7, 2, 1, 4],
  [150, 5, 4, 5, 3, 5, 8],
];

export const beadShares: ReasoningFamily = {
  id: "reasoning-g6-bead-shares",
  grade: "초6",
  section: "2-4-5 비례배분",
  title: "세 가지 비로 나누고 총수가 같아지는 경우",
  difficulty: "심화상",
  insight:
    "색마다 배분의 기준량이 다르므로 두 모둠의 차이가 서로 없어지도록 묶는 방법이나 모든 배분을 비교할 범위를 스스로 정해야 한다.",
  cases: givens.map(distribute),
  solve(content, figure) {
    const [total, a, b, c, d, e, f] = readPrompt(
      content,
      /^빨강, 노랑, 파랑 구슬이 모두 \$([1-9]\d{0,2})\$개 있습니다\. 이 구슬을 두 모둠에 남김없이 나누어 주었습니다\. 가 모둠과 나 모둠이 받은 구슬 수의 비는 빨강이 \$([1-9]\d?):([1-9]\d?)\$, 노랑이 \$([1-9]\d?):([1-9]\d?)\$, 파랑이 \$([1-9]\d?):([1-9]\d?)\$입니다\. 세 색을 합하면 두 모둠이 받은 구슬 수는 서로 같습니다\. 처음에 각 색 구슬이 몇 개씩 있었을지 빨강, 노랑, 파랑 순으로 가능한 경우를 모두 쓰고, 빠짐없이 찾은 까닭을 설명하세요\.$/,
      figure,
    ).map(Number);
    // Try every positive colour composition and actually distribute to team 가.
    const result: number[][] = [];
    for (let red = 1; red < total - 1; red++) {
      const first = (red * a) / (a + b);
      if (!Number.isInteger(first)) continue;
      for (let yellow = 1; yellow < total - red; yellow++) {
        const blue = total - red - yellow;
        const second = (yellow * c) / (c + d);
        const third = (blue * e) / (e + f);
        if (
          Number.isInteger(second) &&
          Number.isInteger(third) &&
          first + second + third === total / 2
        )
          result.push([red, yellow, blue]);
      }
    }
    return tuples(requireResults(result));
  },
};
