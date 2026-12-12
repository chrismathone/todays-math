import type { ReasoningCase } from "../types";
import { frac, mark, read, third } from "./common";

type Facts = readonly [
  first: number,
  whole: number,
  spent: boolean,
  second: number,
  groups: number,
  gap: number,
];
// Reading "남겼습니다" as "썼습니다" (or vice versa) also gives whole
// numbers in every case. The referent, not a divisibility shortcut, matters.
const facts: readonly Facts[] = [
  [3, 5, true, 2, 9, 10],
  [2, 6, true, 3, 8, 6],
  [5, 7, true, 2, 5, 2],
  [5, 9, true, 2, 5, 4],
  [2, 5, true, 4, 6, 8],
  [4, 6, true, 6, 8, 8],
  [3, 7, true, 6, 8, 12],
  [6, 9, true, 4, 6, 6],
  [3, 5, false, 4, 9, 2],
  [2, 6, false, 2, 8, 8],
  [6, 8, false, 3, 8, 6],
  [4, 6, false, 2, 7, 12],
  [4, 6, false, 5, 8, 8],
  [3, 7, false, 4, 6, 8],
  [3, 8, false, 3, 5, 3],
  [6, 9, false, 5, 9, 2],
];

function make([
  first,
  whole,
  spent,
  second,
  groups,
  gap,
]: Facts): ReasoningCase {
  const kept = spent ? whole - first : first;
  const used = whole - kept;
  const other = groups - second;
  const bigger = second > other;
  const more = Math.max(second, other),
    fewer = Math.min(second, other);
  const difference = more - fewer;
  const small = gap / difference;
  const remaining = small * groups;
  const display = small * second;
  const unused = small * other;
  const originalGroup = remaining / kept;
  const total = originalGroup * whole;
  const decoration = originalGroup * used;
  const answer = `처음 $${total}$송이, 안내판에 붙인 꽃 $${display}$송이`;
  const firstAction = spent ? "썼습니다" : "남겼습니다";
  return {
    parameters: { first, whole, spent, second, groups, gap },
    branch: `처음에 ${spent ? "쓴" : "남긴"} 부분을 알고 ${bigger ? "안내판에 더 많이 붙인 경우" : "맨 끝에 더 많이 남은 경우"}`,
    content: `종이꽃으로 교실 문을 꾸밀 때 처음 꽃의 ${frac(first, whole)}만큼을 ${firstAction}. 그 뒤 남아 있는 꽃의 ${frac(second, groups)}만큼을 안내판에 붙였습니다. 안내판에 붙인 꽃 수와 맨 끝에 남은 꽃 수의 차는 $${gap}$송이입니다. 처음 꽃 수와 안내판에 붙인 꽃 수를 각각 구하고, 두 분수에서 전체가 무엇인지 밝혀 그 이유를 써 보세요.`,
    answer,
    steps: [
      `차를 아는 두 무리는 모두 문을 꾸민 뒤에 남아 있던 꽃에서 나왔다. 따라서 ${frac(second, groups)}의 전체인 이 꽃들을 먼저 똑같이 $${groups}$묶음으로 나누어 생각한다.`,
      `안내판에 $${second}$묶음을 붙였으므로 맨 끝에는 $${groups}-${second}=${other}$묶음이 남았다. ${bigger ? "안내판에 붙인 꽃" : "맨 끝에 남은 꽃"}이 $${more}-${fewer}=${difference}$묶음 더 많다.`,
      `$${difference}$묶음이 $${gap}$송이이므로 한 묶음은 $${gap}\\div${difference}=${small}$송이이다. 문을 꾸민 뒤에는 $${small}\\times${groups}=${remaining}$송이가 있었고, 그중 안내판에 붙인 꽃은 $${small}\\times${second}=${display}$송이이다.`,
      `${frac(first, whole)}의 전체는 문을 꾸미기 전의 꽃이다. 처음 꽃을 $${whole}$묶음으로 똑같이 나누어 보면 ${
        spent
          ? `$${first}$묶음을 썼으므로 $${whole}-${first}=${kept}$묶음이 남는다.`
          : `$${first}$묶음을 남겼으므로 문을 꾸미는 데 $${whole}-${first}=${used}$묶음을 쓴 것이다.`
      }`,
      `문을 꾸민 뒤 남은 $${remaining}$송이가 처음의 $${kept}$묶음이다. 처음 한 묶음은 $${remaining}\\div${kept}=${originalGroup}$송이이므로 처음에는 $${originalGroup}\\times${whole}=${total}$송이가 있었다.`,
      `처음부터 확인하면 문에 $${originalGroup}\\times${used}=${decoration}$송이를 써서 $${total}-${decoration}=${remaining}$송이가 남는다. 이를 $${groups}$묶음으로 똑같이 나누면 한 묶음이 $${remaining}\\div${groups}=${small}$송이로 맞는다.`,
      `안내판에 붙인 뒤 남은 꽃은 $${remaining}-${display}=${unused}$송이이다. 두 수의 차도 $${Math.max(display, unused)}-${Math.min(display, unused)}=${gap}$송이로 맞는다.`,
      `따라서 구하는 꽃 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `문을 꾸민 뒤 남은 꽃을 $${groups}$묶음으로 보고 $${second}$묶음과 $${other}$묶음의 차에서 한 묶음 $${small}$송이를 구한다.`,
        `안내판에 붙이고도 남는 꽃이 $${other}$묶음임을 구한다.`,
        `한쪽에 $${second}$칸, 다른 쪽에 $${other}$칸을 그리고 서로 한 칸씩 짝지은 뒤 짝이 없는 $${difference}$칸에 $${gap}$송이를 똑같이 나눈다.`,
        `$${gap}$송이를 두 무리의 차가 아닌 합으로 보고 $${groups}$묶음으로 나눈다.`,
      ),
      mark(
        `남은 $${remaining}$송이가 처음의 $${kept}$묶음임을 설명하고 한 묶음 $${originalGroup}$송이로 처음 수를 구한다.`,
        `처음 $${whole}$묶음 중 $${kept}$묶음이 남았음을 밝힌다.`,
        `남은 꽃으로 처음 한 묶음 수를 찾아 문에 쓴 $${used}$묶음의 수를 구한 뒤 남은 $${remaining}$송이와 더한다.`,
        `처음 분수에서 ${spent ? "쓴" : "남긴"} 수를 ${spent ? "남긴" : "쓴"} 수로 잘못 읽어 $${remaining}$송이를 $${used}$묶음으로 나눈다.`,
      ),
      mark(
        `처음 $${total}$송이에서 문에 쓴 꽃을 빼고 남은 것 중 $${display}$송이를 안내판에 붙이면 맨 끝의 $${unused}$송이와 차가 $${gap}$송이임을 확인한다.`,
        `안내판에 붙인 수와 맨 끝에 남은 수 중 한쪽을 구한다.`,
        `맨 끝에 남는 $${other}$묶음을 먼저 세어 $${unused}$송이를 구하고 $${gap}$송이를 ${bigger ? "더해" : "빼서"} 안내판에 붙인 수를 확인한다.`,
        `두 분수의 전체가 같다고 보고 처음 $${total}$송이에서 곧바로 ${frac(second, groups)}만큼을 찾는다.`,
      ),
    ],
  };
}

export const flowersFamily = third({
  id: "reasoning-g3-two-wholes",
  title: "두 번째로 나눈 꽃에서 처음 꽃 수 되찾기",
  section: "2-4-3 분수만큼은 얼마인지 알아보기 (2)",
  insight:
    "맨 끝의 두 무리가 몇 묶음만큼 차이 나는지 먼저 찾는다. 그렇게 구한 남은 꽃을 처음 전체의 묶음으로 다시 읽어야 한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [p, d, action, r, s, k] = read(
      content,
      /^종이꽃으로 교실 문을 꾸밀 때 처음 꽃의 \$\\frac\{([1-9])\}\{([1-9])\}\$만큼을 (썼습니다|남겼습니다)\. 그 뒤 남아 있는 꽃의 \$\\frac\{([1-9])\}\{([1-9])\}\$만큼을 안내판에 붙였습니다\. 안내판에 붙인 꽃 수와 맨 끝에 남은 꽃 수의 차는 \$([1-9]\d?)\$송이입니다\. 처음 꽃 수와 안내판에 붙인 꽃 수를 각각 구하고, 두 분수에서 전체가 무엇인지 밝혀 그 이유를 써 보세요\.$/,
      figure,
    );
    const [first, whole, second, groups, gap] = [p, d, r, s, k].map(Number);
    if (first >= whole || second >= groups)
      throw new Error("꽃의 부분이 전체보다 작아야 합니다.");
    // The second batch has at most 'gap' flowers per group, since its
    // nonzero difference contains at least one group. Run allocations forward.
    const hits: string[] = [];
    for (let total = whole; total <= whole * groups * gap; total += whole) {
      const portion = (total / whole) * first;
      const available = action === "썼습니다" ? total - portion : portion;
      if (available % groups) continue;
      const onBoard = (available / groups) * second;
      const atEnd = available - onBoard;
      if (Math.abs(onBoard - atEnd) === gap)
        hits.push(`처음 $${total}$송이, 안내판에 붙인 꽃 $${onBoard}$송이`);
    }
    if (hits.length !== 1) throw new Error("처음 꽃 수가 정해지지 않습니다.");
    return hits[0];
  },
});
