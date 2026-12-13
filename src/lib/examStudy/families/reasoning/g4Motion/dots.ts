import { degrees as deg } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { bySize, degreeDiff, degreeSum, measures } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Task = readonly [
  angles: readonly number[],
  side: "왼쪽" | "오른쪽",
  count: number,
];
const tasks: readonly Task[] = [
  [[28, 73, 152], "왼쪽", 1],
  [[31, 66, 90, 114, 134, 149], "오른쪽", 1],
  [[36, 64, 90, 116], "왼쪽", 1],
  [[22, 46, 77, 134, 158], "오른쪽", 1],
  [[15, 51, 96, 129, 165], "왼쪽", 2],
  [[12, 27, 68, 74, 78, 90, 112, 153, 168], "오른쪽", 2],
  [[37, 43, 69, 90, 111, 143], "왼쪽", 2],
  [[20, 35, 52, 87, 128, 145, 160], "오른쪽", 2],
  [[19, 32, 56, 71, 109, 148, 161], "왼쪽", 3],
  [[13, 24, 41, 70, 90, 139, 156, 167], "오른쪽", 1],
  [[16, 39, 63, 82, 108, 117, 142, 164], "왼쪽", 2],
  [[18, 29, 42, 65, 99, 115, 138, 151, 162], "왼쪽", 2],
];
const result = (total: number, forced: number[]) =>
  `가장 적은 표시 수는 $${total}$개, 반드시 표시할 자리는 ${forced.length ? measures(forced) : "없음"}`;
function make([angles, side, count]: Task): ReasoningCase {
  const other = side === "왼쪽" ? "오른쪽" : "왼쪽";
  const pairs = angles.filter((v) => v < 90 && angles.includes(180 - v));
  const single = angles.filter((v) => v === 90 || !angles.includes(180 - v));
  const saved = pairs.slice(0, count),
    split = pairs.slice(count);
  const forced = single
    .map((v) => (other === "왼쪽" ? v : 180 - v))
    .sort(bySize);
  const total = angles.length - count;
  const answer = result(total, forced);
  const paired = pairs.map((a) => degreeSum(a, 180 - a)).join(", ");
  const unused = single.filter((x) => x !== 90).map((v) => degreeDiff(180, v));
  const rest = single.length
    ? `${unused.length ? `${unused.join(", ")}이고 이 계산으로 나온 각도는 목록에 없다. ` : ""}${single.includes(90) ? "직각은 양쪽에서 읽어도 모두 $90^\\circ$여서 다른 각과 한 자리를 함께 쓸 수 없다. " : ""}따라서 ${measures(single)}에는 ${single.length > 1 ? "각각 " : ""}따로 표시가 필요하다.`
    : "주어진 각이 모두 이 짝에 들어간다.";
  const left = saved.map((v) => deg(v)).join(", ");
  const right = saved.map((v) => deg(180 - v)).join(", ");
  const separate = [...split.flatMap((v) => [v, 180 - v]), ...single].sort(
    bySize,
  );
  const places = separate.map((v) => (other === "왼쪽" ? v : 180 - v));
  const example = `왼쪽 눈금 ${left}에 표시하면 왼쪽에서 ${left}, 오른쪽에서 ${count > 1 ? "차례로 " : ""}${right}를 그린다. 나머지 ${measures(separate)}는 ${other}에서 그린다. 왼쪽 눈금 ${measures(places)}에 ${separate.length > 1 ? "차례로 " : ""}표시하면 된다.`;
  const all = [...saved, ...places].sort(bySize);
  check(count > 0 && count <= pairs.length && new Set(all).size === total);
  return {
    parameters: { angles, side, count },
    branch: split.length ? "일부 짝만 한 자리 사용" : "모든 짝이 한 자리 사용",
    content: `반원 각도기에 점을 표시하여 ${measures(angles)}인 각을 하나씩 그린다. 꼭짓점은 각도기의 중심에 맞춘다. 한 변은 양 끝의 $0$ 중 하나에, 다른 변은 표시한 점에 맞춘다. 점은 여러 번 써도 된다.\n\n${side} $0$에서 시작하는 각이 정확히 ${count}개일 때 필요한 점의 수를 가장 적게 하시오. 그 수와 이때 어느 방법으로도 빼놓을 수 없는 자리를 모두 구하고 이유를 설명하시오. 자리는 왼쪽 $0$에서 읽은 각도로 나타내시오.`,
    answer,
    steps: [
      `점 하나에서 그릴 수 있는 각은 왼쪽과 오른쪽에서 읽은 두 각뿐이다. 두 각을 붙이면 반원이 되므로 합이 ${deg(180)}인 두 각만 점 하나를 함께 쓸 수 있다.`,
      `목록에서 짝을 찾으면 ${paired}로 ${pairs.length}쌍이다. ${rest}`,
      `두 각이 점을 함께 쓰면 ${side} $0$을 꼭 한 번 쓴다. ${side}에서 그리는 각이 ${count}개뿐이므로 ${pairs.length}쌍 중 점을 함께 쓸 수 있는 짝은 많아야 ${count}쌍이다.`,
      `각마다 따로 표시한 ${angles.length}개에서 한 쌍이 점을 함께 쓸 때마다 하나씩 줄어든다. 아무리 줄여도 $${angles.length}-${count}=${total}$개는 필요하다.`,
      example,
      `이렇게 하면 ${side}에서 ${count}개, ${other}에서 $${angles.length}-${count}=${angles.length - count}$개를 그린다. 실제 표시는 ${measures(all)}로 서로 다른 ${total}개이다.`,
      single.length
        ? `표시가 ${total}개이면 ${count}쌍이 점을 함께 써야 하므로 ${side}에서 시작할 기회를 모두 쓴다. 짝이 없는 ${measures(single)}는 꼭 ${other}에서 시작해야 한다. 따라서 왼쪽 눈금 ${measures(forced)}에는 반드시 표시한다.`
        : `표시를 ${total}개로 줄이면 ${count}쌍이 한 자리씩 쓰고 나머지 $${pairs.length}-${count}=${split.length}$쌍은 두 자리씩 쓴다. 짝이 없는 각은 없다.`,
      `${split.length ? `${pairs.length}쌍 중 어느 쌍을 골라도 나머지 $${pairs.length}-1=${pairs.length - 1}$쌍에서 ${count === 1 ? "더 고를 필요가 없다" : `$${count}-1=${count - 1}$쌍을 더 고를 수 있다`}. ` : ""}한 자리를 쓰는 짝에서는 양쪽에서 그릴 각을 바꾸면 표시할 자리도 바뀐다. 예를 들어 ${deg(pairs[0])} 대신 ${deg(180 - pairs[0])}에 표시할 수도 있다. 따라서 짝에 속한 어느 자리도 꼭 필요하지는 않다.`,
      `따라서 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `한 점에서 양쪽으로 읽은 두 각의 합이 ${deg(180)}임을 이용하여 ${pairs.length}쌍을 빠짐없이 찾았다.`,
        `${deg(pairs[0])}와 ${deg(180 - pairs[0])}가 한 자리를 쓸 수 있음을 보였다.`,
        `왼쪽에 ${deg(angles[0])}부터 주어진 각도를 모두 표시한 뒤 각 자리의 오른쪽 눈금을 목록과 대조했다.`,
        `${deg(pairs[0])}인 각과 ${deg(180 - pairs[0])}인 각을 그리려면 반드시 두 점이 필요하다고 했다.`,
      ),
      mark(
        `${side}에서 그릴 ${count}개가 줄일 수 있는 점 수의 한계임을 밝히고 실제로 ${total}개로 그렸다.`,
        `${measures(all)}에 표시하는 예를 만들었다.`,
        `${other}에서 시작하는 ${total}개는 같은 쪽에서 읽은 크기가 모두 달라 반드시 다른 점을 써야 함을 보이고 나머지 ${count}개를 이 점들로 그렸다.`,
        `${side}에서 그리는 개수와 관계없이 임의의 두 각마다 점을 하나 줄일 수 있다고 했다.`,
      ),
      mark(
        `${count}쌍에서 ${side}의 기회를 다 쓰는 점과 짝의 두 자리를 바꿔 쓸 수 있는 점을 함께 설명했다.`,
        `${deg(pairs[0])} 자리를 빼도 되는 한 예를 보였다.`,
        `${measures(all)}의 각 점을 하나씩 금지하고 같은 수의 점으로 그리는 방법이 남는지 확인했다.`,
        `예로 든 배치에서 함께 쓴 ${deg(pairs[0])} 자리는 꼭 표시해야 한다고 했다.`,
      ),
    ],
  };
}

export const dots: ReasoningFamily = {
  id: "reasoning-g4-motion-dots",
  grade: "초4",
  section: "1-2-2 각의 크기 재기",
  difficulty: "심화상",
  title: "여러 각을 그리는 각도기",
  insight:
    "한 점을 양쪽에서 읽을 수 있는 경우와 한쪽에서 시작하는 횟수를 함께 따진다. 표시를 가장 적게 한 한 가지 배치에서 출발하여 모든 배치에 남는 자리까지 구별한다.",
  cases: tasks.map(make),
  solve(content, figure) {
    const [list, side, quota] = read(
      content,
      /^반원 각도기에 점을 표시하여 ((?:\$[1-9]\d{0,2}\^\\circ\$, ){2,8}\$[1-9]\d{0,2}\^\\circ\$)인 각을 하나씩 그린다\. 꼭짓점은 각도기의 중심에 맞춘다\. 한 변은 양 끝의 \$0\$ 중 하나에, 다른 변은 표시한 점에 맞춘다\. 점은 여러 번 써도 된다\.\n\n(왼쪽|오른쪽) \$0\$에서 시작하는 각이 정확히 \$([1-9])\$개일 때 필요한 점의 수를 가장 적게 하시오\. 그 수와 이때 어느 방법으로도 빼놓을 수 없는 자리를 모두 구하고 이유를 설명하시오\. 자리는 왼쪽 \$0\$에서 읽은 각도로 나타내시오\.$/,
      figure,
    );
    const angles = list.match(/\d+/g)!.map(Number);
    check(
      angles.every((v, i) => v < 180 && (!i || v > angles[i - 1])) &&
        +quota < angles.length,
    );
    let best = Infinity,
      common: number[] = [];
    for (let mask = 0; mask < 2 ** angles.length; mask++) {
      const marked = new Set<number>();
      let uses = 0;
      for (const [i, value] of angles.entries()) {
        const left = Boolean(mask & (1 << i));
        if (left === (side === "왼쪽")) uses++;
        marked.add(left ? value : 180 - value);
      }
      if (uses !== +quota) continue;
      if (marked.size < best) {
        best = marked.size;
        common = [...marked];
      } else if (marked.size === best)
        common = common.filter((p) => marked.has(p));
    }
    check(Number.isFinite(best));
    return result(best, common.sort(bySize));
  },
};
