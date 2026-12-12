import type { ReasoningCase } from "../types";

type RowClues = readonly [
  circles: number,
  triangles: number,
  equalNeighbours: number,
];

// Neither the number of changes nor the number of runs is a given.
const clues: readonly RowClues[] = [
  [3, 2, 13],
  [2, 3, 7],
  [2, 4, 15],
  [4, 2, 9],
  [4, 2, 16],
  [3, 3, 14],
  [3, 3, 16],
  [2, 5, 11],
  [5, 2, 18],
  [3, 4, 16],
  [4, 3, 19],
  [6, 2, 13],
  [3, 5, 18],
  [4, 4, 45],
  [3, 5, 22],
  [4, 4, 22],
  [2, 3, 6],
  [3, 3, 8],
  [2, 4, 7],
  [2, 5, 9],
];

function splits(count: number, groups: number): number[][] {
  if (groups === 1) return count >= 1 ? [[count]] : [];
  const result: number[][] = [];
  for (let first = 1; first <= count - groups + 1; first++) {
    for (const rest of splits(count - first, groups - 1))
      result.push([first, ...rest]);
  }
  return result;
}

function describeGroups(
  shape: "○" | "△",
  count: number,
  groups: number,
  parts: number[][],
) {
  if (groups === 1) return `${shape} ${count}개는 한 묶음입니다.`;
  if (groups === count)
    return `${shape} ${count}개로 ${groups}묶음을 만들려면 한 개씩 놓아야 합니다.`;
  const sizes = parts.map((p) => `$(${p.join(", ")})$`).join(", ");
  if (groups === 2)
    return `${shape} ${count}개 중 앞 묶음에 1개부터 ${count - 1}개까지 놓고 나머지를 뒤 묶음에 놓으면 ${sizes}입니다.`;
  const distribute =
    count === groups + 1
      ? "남은 하나를 어느 묶음에 더할지 고릅니다."
      : count === groups + 2
        ? "남은 두 개를 한 묶음에 모두 더하거나 두 묶음에 하나씩 더합니다."
        : `남은 ${count - groups}개를 앞 묶음부터 차례로 나누어 봅니다.`;
  return `${shape} ${count}개를 ${groups}묶음에 하나씩 놓은 다음, ${distribute} 가능한 크기는 ${sizes}입니다.`;
}

function arrange(
  circles: number,
  triangles: number,
  runs: number,
  start: "○" | "△",
) {
  const circleRuns = start === "○" ? Math.ceil(runs / 2) : Math.floor(runs / 2);
  const triangleRuns = runs - circleRuns;
  const round = splits(circles, circleRuns);
  const pointed = splits(triangles, triangleRuns);
  const rows = round.flatMap((c) =>
    pointed.map((t) => {
      let row = "";
      for (let i = 0; i < runs; i++) {
        const circle = (i % 2 === 0) === (start === "○");
        row += circle
          ? "○".repeat(c[Math.floor(i / 2)]!)
          : "△".repeat(t[Math.floor(i / 2)]!);
      }
      return row;
    }),
  );
  const sequence = Array.from({ length: runs }, (_, i) =>
    (i % 2 === 0) === (start === "○") ? "○" : "△",
  ).join(", ");
  const reason =
    `${start}로 시작하면 묶음의 순서는 ${sequence}입니다. ` +
    (rows.length
      ? `${describeGroups("○", circles, circleRuns, round)} ${describeGroups("△", triangles, triangleRuns, pointed)}`
      : `${start} 묶음이 ${Math.ceil(runs / 2)}개라서 ${start}가 적어도 ${Math.ceil(runs / 2)}개 필요합니다. 처음에 ${start}는 ${start === "○" ? circles : triangles}개뿐이므로 안 됩니다.`);
  return { rows, reason };
}

function rowCase([
  circles,
  triangles,
  equalNeighbours,
]: RowClues): ReasoningCase {
  const count = circles + triangles;
  // A fresh pair always differs internally; each old boundary changes kind.
  // Thus with L symbols just before a change (after at least one earlier
  // change), the new number of equal neighbours is in [L/2, L-1].
  let length = count;
  let changes = 1;
  const lengths = [length];
  while (length <= equalNeighbours) {
    length *= 2;
    lengths.push(length);
    changes++;
  }
  let different = equalNeighbours;
  const backwards: string[] = [];
  const forwards: string[] = [];
  for (let n = length; n > count; n /= 2) {
    const same = n - 1 - different;
    backwards.push(
      `도형이 ${n}개인 줄에서 다른 곳은 ${different}곳입니다. 이웃한 ${n - 1}곳 중에서 그만큼 빼면 같은 곳은 ${same}곳입니다. 따라서 그 앞의 ${n / 2}개인 줄에서는 다른 곳이 ${same}곳입니다.`,
    );
    forwards.unshift(
      `${n}개인 줄에는 이웃한 ${n - 1}곳 중 ${same}곳이 같고 ${different}곳이 다르므로 다음 줄에서는 ${different}곳이 같습니다.`,
    );
    different = same;
  }
  const runs = different + 1;
  const first = arrange(circles, triangles, runs, "○");
  const second = arrange(circles, triangles, runs, "△");
  const rows = [...first.rows, ...second.rows].sort().reverse();
  if (rows.length < 2)
    throw new Error("처음 줄의 묶음 수와 도형 수를 확인하세요.");
  const example = rows[0].match(/○+|△+/g)!;
  const answer = rows.join(", ");
  const impossible = [first, second].find((option) => !option.rows.length);
  return {
    parameters: { circles, triangles, equalNeighbours },
    branch:
      runs % 2 === 0
        ? "different-ends"
        : impossible
          ? "forced-ends"
          : "either-end",
    content:
      `○ ${circles}개와 △ ${triangles}개를 한 줄로 늘어놓았습니다. 한 번 바꿀 때마다 줄에 있는 ○는 모두 ○△로, △는 모두 △○로 동시에 바꿉니다.\n\n` +
      `몇 번 바꾸고 나서 서로 이웃한 두 모양이 같은 곳을 세니 ${equalNeighbours}곳이었습니다. 처음 줄로 가능한 모습을 모두 적고, 빠짐없이 찾은 까닭을 설명하세요. 왼쪽부터 읽은 순서가 다르면 다른 줄입니다.`,
    answer,
    steps: [
      "같은 모양이 어디에서 이웃하게 되는지 살펴봅시다. ○를 바꾼 ○△와 △를 바꾼 △○는 모두 한 쌍 안에서 두 모양이 다릅니다. 그러므로 같은 모양은 두 쌍이 맞닿은 곳에서만 이웃할 수 있습니다.",
      "이웃한 두 모양이 서로 다르면 ○△는 ○△△○로, △○는 △○○△로 바뀌어 가운데 두 모양이 같습니다. 서로 같으면 ○○는 ○△○△로, △△는 △○△○로 바뀌어 가운데 두 모양이 다릅니다. 이 네 가지가 전부입니다. 이웃한 곳마다 두 쌍이 맞닿는 곳이 하나씩 생기므로 바꾼 뒤 같은 곳의 수는 바꾸기 전 다른 곳의 수와 같습니다.",
      `처음에는 ○ ${circles}개와 △ ${triangles}개로 모두 ${count}개입니다. 하나가 둘로 바뀌므로 도형 수는 ${[...lengths, length * 2].join("개, ")}개 순으로 늘어납니다. 이웃한 곳은 맨 끝 도형만 빼고 오른쪽 이웃을 하나씩 세면 되므로 도형 수보다 하나 적습니다.`,
      `같은 곳이 ${equalNeighbours}곳이려면 바로 전 줄에 다른 곳이 ${equalNeighbours}곳 있어야 합니다. 도형이 ${length / 2}개일 때는 이웃한 곳이 ${length / 2 - 1}곳뿐이고, ${length}개가 되어야 ${length - 1}곳으로 처음 ${equalNeighbours}곳 이상이 됩니다. 이 줄을 만드는 데만 ${changes - 1}번 바꾸어야 하고 여기서 적어도 한 번 더 바꾸어야 합니다.`,
      `반대로 ${changes + 1}번 이상 바꾸었다면 바로 전 줄에는 도형이 적어도 ${length * 2}개입니다. 한 쌍에 두 개씩이므로 이 줄을 만들 때 생긴 쌍이 적어도 ${length}쌍이고 각 쌍 안의 두 모양은 서로 다릅니다. 따라서 다른 곳이 ${length}곳 이상이어서 ${equalNeighbours}곳보다 많습니다. 결국 ${changes}번 바꾼 뒤에 센 것입니다.`,
      ...backwards,
      `처음 줄에서 모양이 달라지는 ${different}곳을 모두 끊어 봅시다. 한 번 끊을 때마다 묶음이 하나 늘어나므로 ${different}곳을 끊으면 ${runs}묶음입니다. 각 묶음에는 같은 모양이 하나 이상 들어 있고 ○ 묶음과 △ 묶음이 번갈아 나옵니다.`,
      "처음 묶음은 ○ 또는 △입니다. 괄호 안에는 한 모양의 묶음마다 도형이 몇 개 있는지 앞에서부터 적겠습니다.",
      first.reason,
      second.reason,
      `예를 들어 ${example.map((group) => group[0]).join(", ")} 묶음에 차례로 ${example.map((group) => group.length).join("개, ")}개씩 놓으면 ${rows[0]}입니다.`,
      `각 묶음의 크기만큼 그 모양을 이어 쓰면 ${answer}입니다. 시작 모양과 묶음의 크기를 모두 따졌고, 이것이 정해지면 줄도 하나로 정해집니다.`,
      `확인해 봅시다. 이 줄들은 모두 ○ ${circles}개와 △ ${triangles}개로 이루어지고 서로 다른 이웃이 ${different}곳입니다. 한 번 바꾸면 같은 곳이 ${different}곳입니다. ${forwards.join(" ")} 따라서 ${rows.length}줄 모두 ${changes}번 바꾸면 같은 곳이 ${equalNeighbours}곳입니다.`,
    ],
    methods: [
      {
        full: `한 쌍의 안과 쌍 사이를 구별해, 새 줄에서 같은 곳이 ${equalNeighbours}곳이면 바로 전 줄에서 다른 곳도 ${equalNeighbours}곳임을 설명한다.`,
        partial: `○△와 △○ 안에는 같은 이웃이 없음을 알아내거나 쌍 사이에서 일어나는 변화 한 가지를 설명한다.`,
        alternative: `○○, ○△, △○, △△ 네 가지를 각각 바꾸어 가운데 두 모양이 같은 경우를 가려낸다.`,
        error: `처음부터 같은 모양인 곳이 바꾼 뒤에도 같은 모양인 곳으로 남는다고 본다.`,
      },
      {
        full: `${changes}번보다 적거나 많이 바뀐 경우를 제외하고 처음의 서로 다른 이웃 ${different}곳을 복원한다.`,
        partial: `바로 전 줄의 도형이 ${length}개임을 보이거나, 그 줄에서 같은 이웃 수를 ${length - 1 - equalNeighbours}곳으로 구한다.`,
        alternative: `처음 ${count}개에서 다른 이웃 수를 하나씩 바꿔 가며 각 단계의 같은 이웃 수를 구하고 ${equalNeighbours}곳을 넘은 뒤에는 더 늘어남을 설명한다.`,
        error: `도형 ${length}개에서 이웃한 곳도 ${length}곳이라고 세어 양 끝까지 서로 이웃하게 만든다.`,
      },
      {
        full: `${runs}묶음의 시작 모양과 각 묶음의 크기를 빠짐없이 나누어 가능한 ${rows.length}줄을 찾는다.`,
        partial: `${rows[0]}처럼 조건에 맞는 줄을 적어도 하나 찾았으나 묶음 크기나 시작 모양을 모두 조사하지 않았다.`,
        alternative: `${count}자리 중 ○를 놓을 ${circles}자리를 빠짐없이 바꾸어 가며 서로 다른 이웃이 ${different}곳인 줄만 남긴다.`,
        error: impossible
          ? `${Math.ceil(runs / 2)}묶음을 만들기에 모양의 수가 모자란 쪽으로도 줄을 시작한다.`
          : `처음 모습으로 ${rows[0]}만 고려하고 다른 모양으로 시작하는 줄을 빠뜨린다.`,
      },
    ],
  };
}

export const shapeRowCases = clues.map(rowCase);
