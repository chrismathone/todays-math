import type { ReasoningCase } from "../types";
import { measure, mark, minus, mm, read, ruler, ticks, tuple } from "./common";

// The marks themselves are the only data. Repeated differences sometimes
// share an indispensable middle mark, even when the list contains five marks.
const rulers = [
  [13, 19, 41, 47],
  [26, 37, 54, 65],
  [17, 39, 49, 71],
  [24, 33, 49, 58],
  [11, 14, 17, 23, 26],
  [16, 20, 28, 32, 36],
  [27, 32, 37, 47, 52],
  [34, 40, 52, 58, 64],
  [19, 26, 33, 47, 54],
  [23, 31, 47, 55, 63],
  [26, 35, 44, 62, 71],
  [17, 27, 47, 57, 67],
  [24, 29, 34, 49, 54],
  [15, 22, 43, 50, 57],
  [19, 30, 41, 52, 74],
  [12, 38, 51, 64, 77],
] as const;

function make(marks: readonly number[]): ReasoningCase {
  const pairs = new Map<number, number[][]>();
  const calculations = marks.slice(0, -1).map((a, i) => {
    const readings = marks.slice(i + 1).map((b) => {
      const distance = b - a;
      const same = pairs.get(distance) ?? [];
      same.push([a, b]);
      pairs.set(distance, same);
      return minus(b, a);
    });
    return `왼쪽 끝이 ${a}이면 ${readings.join(", ")}이다.`;
  });
  const singles: number[] = [];
  const survives: number[] = [];
  const evidence: string[] = [];
  let lost: number | undefined;
  for (const [length, choices] of [...pairs].sort(([a], [b]) => a - b)) {
    if (choices.length === 1) {
      singles.push(length);
      continue;
    }
    const [first] = choices;
    const other = choices.find((pair) => pair.every((x) => !first.includes(x)));
    if (other) {
      survives.push(length);
      evidence.push(
        `${mm(length)}는 ${tuple(first)}, ${tuple(other)} 두 쌍에 같은 눈금이 없으므로 언제나 잴 수 있다.`,
      );
    } else {
      const common = first.find((x) =>
        choices.every((pair) => pair.includes(x)),
      );
      if (common === undefined) throw Error("공통 눈금이 없습니다.");
      lost = length;
      evidence.push(
        `${mm(length)}는 ${choices.map(tuple).join(", ")}로 재지만 두 쌍 모두 ${common}의 점을 쓴다. 이 점이 지워지면 잴 수 없다.`,
      );
    }
  }
  const answer = survives.map(mm).join(", ");
  const unique = singles.map(mm).join(", ");
  const discarded = lost ?? singles[0];
  return {
    parameters: { marks },
    branch: lost
      ? "두 쌍이 한 점을 함께 씀"
      : marks.length === 4
        ? "네 점에서 두 길이가 남음"
        : "세 쌍으로도 잴 수 있는 길이가 남음",
    content: `자의 ${marks.map(ticks.print).join(", ")} 눈금에만 점을 찍었습니다. 점 하나가 지워진 뒤 남은 점 중 두 곳에 막대의 양 끝을 맞춰 한 번에 길이를 잽니다. 어느 점이 지워져도 잴 수 있는 길이를 모두 구하고, 그 까닭을 써 보세요.`,
    answer,
    steps: [
      "점이 하나 지워진 뒤에 쓸 수 있는 두 점은 처음에도 있었다. 따라서 처음에 찍은 점을 두 개씩 빠짐없이 짝지은 다음, 점 하나가 없어져도 잴 수 있는 길이를 찾으면 된다.",
      ticks.work(marks),
      `막대는 왼쪽 눈금에서 시작하므로 오른쪽 눈금에서 왼쪽 눈금을 뺀다. 왼쪽 끝을 작은 수부터 차례로 정하고 그보다 큰 수를 하나씩 짝지으면 빠짐이 없다. ${calculations.join(" ")}`,
      `${unique}는 ${singles.length === 1 ? "" : "각각 "}한 쌍으로만 잴 수 있다. 그 쌍의 왼쪽 점을 지우면 해당 길이는 잴 수 없다. 나머지는 왼쪽과 오른쪽 눈금을 차례로 묶어 살핀다. 한 길이를 재는 두 쌍에 같은 눈금이 없으면 어느 점을 지워도 적어도 한 쌍이 남는다.`,
      ...evidence,
      `남은 쌍의 눈금에 막대의 양 끝을 맞추면 중간의 점과 관계없이 길이를 한 번에 잴 수 있다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `눈금을 모두 같은 단위로 바꾸고 시작 눈금을 빼서 두 점 사이의 길이를 ${marks.length === 4 ? 6 : 10}번 빠짐없이 구한다.`,
        `처음 두 점으로 잰 길이가 ${mm(marks[1] - marks[0])}임을 구한다.`,
        `이웃한 눈금 사이의 길이부터 잰 다음 한 칸씩 더 이어 ${mm(marks.at(-1)! - marks[0])}까지 모든 짝의 길이를 구한다.`,
        `왼쪽 끝이 ${mm(marks[0])}인데도 오른쪽 끝 ${mm(marks[1])}를 그대로 길이로 쓴다.`,
      ),
      mark(
        `${unique}를 한 번씩만 잴 수 있어 제외하고${lost ? ` ${mm(lost)}도 한 점이 꼭 필요하므로 빼야 함을` : " 다른 길이에는 다른 쌍이 있음을"} 설명한다.`,
        `${mm(singles.at(-1)!)}는 맨 끝의 두 점으로만 잴 수 있다고 설명한다.`,
        `점 하나씩을 실제로 가려 가며 ${mm(discarded)}를 잴 수 없는 때를 찾고 나머지 길이에도 같은 확인을 한다.`,
        lost
          ? `${mm(lost)}가 두 번 나왔다는 이유만으로 점을 하나 지워도 된다고 본다.`
          : `지울 점을 마음대로 하나 골라 ${mm(discarded)}를 잴 수 있으면 된다고 본다.`,
      ),
      mark(
        `${answer} 각각에 대하여 한 점을 잃어도 남는 쌍을 보이고 한 번에 잴 수 있음을 밝힌다.`,
        `${mm(survives[0])}를 잴 수 있는 서로 겹치지 않는 두 쌍의 눈금을 찾는다.`,
        `각 점을 지웠을 때마다 남는 길이를 적어 ${marks.length}번 모두 나온 길이만 남긴다.`,
        `${mm(survives.at(-1)!)}를 잴 때 양 끝 사이에 다른 점이 있어서는 안 된다고 여긴다.`,
      ),
    ],
  };
}

export const faded = measure({
  id: "reasoning-g3-measure-faded",
  section: ruler,
  difficulty: "심화중",
  title: "점이 지워진 자",
  insight:
    "같은 길이가 여러 번 나와도 그 길이를 재는 데 꼭 필요한 눈금이 있을 수 있다. 어느 점이 사라져도 그 길이를 잴 두 끝이 남는지 확인해야 한다.",
  cases: rulers.map(make),
  solve(content, figure) {
    const [data] = read(
      content,
      figure,
      /^자의 (\$[^$\n]{1,55}\$(?:, \$[^$\n]{1,55}\$){3,4}) 눈금에만 점을 찍었습니다\. 점 하나가 지워진 뒤 남은 점 중 두 곳에 막대의 양 끝을 맞춰 한 번에 길이를 잽니다\. 어느 점이 지워져도 잴 수 있는 길이를 모두 구하고, 그 까닭을 써 보세요\.$/,
    );
    const marks = data.split(", ").map(ticks.parse);
    if (marks.some((m, i) => i > 0 && marks[i - 1] >= m))
      throw Error("서로 다른 눈금을 순서대로 적으세요.");
    // Try each erasure first, independent of the author's disjoint-pair proof.
    const usable: string[] = [];
    for (let size = 1; size <= marks.at(-1)! - marks[0]; size++) {
      const safe = marks.every((erased) =>
        marks.some(
          (left) =>
            left !== erased &&
            left + size !== erased &&
            marks.includes(left + size),
        ),
      );
      if (safe) usable.push(mm(size));
    }
    if (!usable.length) throw Error("어느 때나 잴 수 있는 길이가 없습니다.");
    return usable.join(", ");
  },
});
