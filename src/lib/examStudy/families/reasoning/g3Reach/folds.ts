import type { ReasoningCase } from "../types";
import {
  addition,
  divide,
  list,
  mark,
  minus,
  only,
  partition,
  plus,
  range,
  reach,
  read,
  times,
} from "./common";

type Given = readonly [length: number, fold: number, cuts: number];
const strips: readonly Given[] = [
  [12, 2, 2],
  [30, 4, 2],
  [36, 5, 2],
  [24, 9, 2],
  [30, 15, 2],
  [24, 3, 3],
  [28, 3, 3],
  [36, 4, 3],
  [36, 15, 3],
  [30, 3, 4],
  [48, 21, 4],
  [36, 9, 4],
  [36, 18, 4],
  [40, 3, 4],
  [45, 3, 4],
  [45, 4, 4],
];

const conclusion = (pieces: number, distances: number[]) =>
  `$${pieces}$조각, 접은 선에서 오른쪽으로 ${list(distances, "칸")} 떨어진 곳`;

function make([length, fold, cuts]: Given): ReasoningCase {
  const min = cuts + 1,
    max = cuts * 2 + 1;
  const viable: number[] = [];
  const trials = range(min, max).map((pieces) => {
    const width = Math.floor(length / pieces);
    const required = (cells: number) =>
      cells > 9
        ? addition(range(1, pieces).map(() => cells))
        : times(cells, pieces);
    if (length % pieces)
      return `${pieces}조각이면 한 조각이 ${width}칸일 때 ${required(width)}칸으로 모자라고, ${width + 1}칸일 때 ${required(width + 1)}칸으로 너무 길다.`;
    viable.push(pieces);
    if (width > 9)
      return `${pieces}조각이면 ${width}칸씩 나눌 때 ${required(width)}칸으로 맞는다. 한 칸씩 줄이면 모자라고 한 칸씩 늘리면 넘친다.`;
    return `${pieces}조각이면 한 조각이 ${divide(length, pieces)}칸이다.`;
  });
  const plans = viable.map((pieces) => {
    const width = length / pieces;
    const marks = range(1, pieces - 1).map((i) => width * i);
    const distances: number[] = [];
    const evidence = [
      `${pieces}조각으로 나누려면 원래 왼쪽 끝에서 ${width}칸씩 세어 ${list(marks, "칸")}인 자리를 빠짐없이 잘라야 한다.`,
    ];
    let failed = false;
    if (marks.includes(fold)) {
      evidence.push(
        `그중 ${fold}칸인 자리는 바로 접은 선이므로 그 오른쪽만 잘라서는 이 자리를 자를 수 없다.`,
      );
      failed = true;
    } else {
      for (const m of marks) {
        const d = m < fold ? fold - m : m - fold;
        if (distances.includes(d)) continue;
        const where = m < fold ? minus(fold, m) : minus(m, fold);
        const needed = `${m}칸인 자리를 자르려면 접은 선에서 ${where}칸 떨어진 곳을 잘라야 한다.`;
        if (d < fold) {
          const other = m < fold ? fold + d : fold - d;
          const position = m < fold ? plus(fold, d) : minus(fold, d);
          evidence.push(
            `${needed} 두 겹이라 반대편 ${position}칸인 자리도 잘린다.`,
          );
          if (!marks.includes(other)) {
            evidence.push(
              `${other}칸인 자리는 잘라야 할 곳에 없으므로 한 조각이 더 작게 나뉘어 버린다. 그래서 ${pieces}조각은 불가능하다.`,
            );
            failed = true;
            break;
          }
        } else
          evidence.push(
            `${needed} ${d === fold ? "여기는 접어 올린 종이의 끝이라" : "접어 올린 " + fold + "칸을 벗어나므로"} 아래쪽 종이만 잘린다.`,
          );
        distances.push(d);
      }
      if (!failed && distances.length !== cuts) {
        evidence.push(
          `이렇게 자를 자리는 ${distances.length}곳으로 정해져 ${cuts}곳을 자르는 조건과 맞지 않는다.`,
        );
        failed = true;
      }
    }
    distances.sort((a, b) => a - b);
    return { pieces, width, marks, distances, evidence, failed };
  });
  const ok = only(plans.filter((p) => !p.failed));
  const bad = plans.find((p) => p.failed)!;
  const { marks, pieces, distances, width } = ok;
  const limits = [0, ...marks, length];
  const answer = conclusion(pieces, distances);
  return {
    parameters: { length, fold, cuts },
    branch:
      distances[0] < fold
        ? "한 번에 두 자리가 잘리는 곳이 있음"
        : distances[0] === fold
          ? "접은 끝에서 시작"
          : "한 겹만 있는 곳에서 시작",
    content: `크기가 같은 칸 ${length}개가 한 줄로 이어진 종이띠에서 맨 왼쪽 ${fold}칸을 오른쪽으로 접어 포갰습니다. 접은 선 오른쪽에서 칸과 칸 사이의 금 ${cuts}곳을 골라 각 금을 따라 위에서 아래까지 자릅니다. 종이를 움직이지 않고 겹친 곳은 두 겹을 함께 자릅니다. 펼쳤을 때 종이띠를 똑같이 나눈 것이 되려면 몇 조각이 되는지와 접은 선에서 오른쪽으로 몇 칸 떨어진 곳들을 잘라야 하는지 구하고, 다른 방법이 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `종이띠의 폭과 한 칸의 크기가 일정하다. 펼친 뒤 모든 조각의 칸 수가 같아야 하므로 먼저 나올 수 있는 조각 수를 살핀다.`,
      `한 곳을 자르면 펼친 띠에서 한 겹인 곳은 한 자리, 두 겹인 곳은 두 자리가 잘린다. 접은 선에서 떨어진 칸 수가 다르면 잘리는 자리도 다르다. 따라서 자른 자리는 적어도 ${cuts}곳이고 많아야 ${times(cuts, 2)}곳이다.`,
      `한 줄인 띠는 자른 자리마다 조각이 하나씩 늘어나므로 적어도 ${plus(cuts, 1)}조각, 많아야 ${plus(2 * cuts, 1)}조각이다. 칸과 칸 사이에서만 자르므로 한 칸을 더 쪼갤 수 없다.`,
      ...trials,
      `접은 선에서 왼쪽으로 떨어져 있던 칸 사이는 접으면 똑같은 칸 수만큼 오른쪽으로 떨어진 곳에 포개진다. 따라서 필요한 자리를 자르면 함께 잘리는 곳까지 모두 필요한 자리여야 한다.`,
      ...plans.flatMap((p) => p.evidence),
      `실제로 접은 선에서 ${list(distances, "칸")} 떨어진 ${cuts}곳을 자르면 펼쳤을 때 원래 왼쪽 끝에서 ${list(marks, "칸")}인 자리만 잘린다. 왼쪽 조각부터 칸 수는 ${limits
        .slice(1)
        .map((v, i) => minus(v, limits[i]))
        .join(", ")}로 모두 ${width}칸이다.`,
      `필요한 자리마다 접은 선에서 떨어진 칸 수가 하나로 정해지므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${cuts}곳을 자르면 ${min}조각부터 ${max}조각까지 가능성을 살펴야 함을 보이고 ${length}칸을 똑같이 나눌 수 있는 ${list(viable, "조각")}을 가려낸다.`,
        `${cuts}곳 모두 한 겹을 자를 때 ${min}조각이 된다고 설명한다.`,
        `한 조각의 칸 수를 바꾸어 띠를 끝까지 채울 때마다 자를 자리가 ${cuts}곳부터 ${cuts * 2}곳 사이인지 확인한다.`,
        `접힌 부분도 한 번에 한 자리만 잘린다고 보아 ${min}조각만 검사한다.`,
      ),
      mark(
        `${fold}칸을 접었을 때 필요한 자리가 포개지는지 살펴 ${bad.pieces}조각으로는 나눌 수 없는 까닭을 밝힌다.`,
        `${bad.pieces}조각으로 나누려면 ${bad.width}칸마다 잘라야 한다고 구한다.`,
        `종이에 왼쪽부터 칸 번호를 적어 ${fold}칸을 접고, ${bad.width}칸마다 표시한 금을 모두 자를 수 있는지 직접 포개어 확인한다.`,
        `${times(bad.width, bad.pieces)}만 맞으면 ${bad.pieces}조각을 만들 수 있다고 본다.`,
      ),
      mark(
        `${list(distances, "칸")} 떨어진 곳을 자르면 필요한 ${marks.length}자리만 잘리고 각 조각이 ${width}칸이 됨을 보인다.`,
        `똑같은 ${pieces}조각에 필요한 원래의 첫 자리가 왼쪽 끝에서 ${width}칸임을 찾는다.`,
        `오른쪽 끝에서 ${width}칸씩 세어 표시한 뒤 접은 선을 기준으로 다시 읽어 ${cuts}곳이 됨을 확인한다.`,
        `접은 선에서 떨어진 칸 수를 묻는데 원래 왼쪽 끝에서 잰 ${list(marks, "칸")}을 그대로 쓴다.`,
      ),
    ],
  };
}

export const folds = reach({
  id: "reasoning-g3-reach-folds",
  section: partition,
  title: "접었다가 펼친 종이띠",
  difficulty: "심화상",
  insight:
    "칸 수가 같은 조각을 만들려면 자를 자리가 정해진다. 접은 뒤에는 두 자리가 함께 잘리기도 하므로 필요한 자리가 빠지거나 다른 곳이 더 잘리지 않는지도 확인해야 한다.",
  cases: strips.map(make),
  solve(content, figure) {
    const [n, k, count] = read(
      content,
      figure,
      /^크기가 같은 칸 \$([1-9]\d?)\$개가 한 줄로 이어진 종이띠에서 맨 왼쪽 \$([1-9]\d?)\$칸을 오른쪽으로 접어 포갰습니다\. 접은 선 오른쪽에서 칸과 칸 사이의 금 \$([1-4])\$곳을 골라 각 금을 따라 위에서 아래까지 자릅니다\. 종이를 움직이지 않고 겹친 곳은 두 겹을 함께 자릅니다\. 펼쳤을 때 종이띠를 똑같이 나눈 것이 되려면 몇 조각이 되는지와 접은 선에서 오른쪽으로 몇 칸 떨어진 곳들을 잘라야 하는지 구하고, 다른 방법이 없는 이유를 써 보세요\.$/,
    ).map(Number);
    if (2 * k > n || n > 50)
      throw new Error("종이띠와 접을 길이를 확인하세요.");
    // Enumerate scissors positions on the folded strip. Walk the original
    // cells in order, counting runs instead of predicting a target width.
    const cut = new Set<number>();
    const matches: string[] = [];
    function tryCuts(from: number) {
      if (cut.size === count) {
        let current = 0,
          first = 0,
          pieces = 0;
        for (let cell = 1; cell <= n; cell++) {
          current++;
          if (cell !== n && !cut.has(Math.abs(cell - k))) continue;
          if (!first) first = current;
          if (current !== first) return;
          pieces++;
          current = 0;
        }
        matches.push(conclusion(pieces, [...cut]));
        return;
      }
      for (let d = from; d <= n - k - (count - cut.size); d++) {
        cut.add(d);
        tryCuts(d + 1);
        cut.delete(d);
      }
    }
    tryCuts(1);
    return only(matches);
  },
});
