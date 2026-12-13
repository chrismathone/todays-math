import { n } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { mark, minus, plus, range, reach, read } from "./common";
import {
  alphabet,
  line,
  linePattern,
  lines,
  point,
  points,
  ray,
  readOrder,
  segment,
  sequencePattern,
} from "./notation";

type Given = readonly [count: number, red: number, blue: number];
const paints: readonly Given[] = [
  [5, 2, 3],
  [6, 3, 2],
  [7, 3, 4],
  [8, 5, 3],
  [9, 3, 4],
  [6, 4, 3],
  [7, 3, 5],
  [8, 5, 4],
  [9, 4, 6],
  [10, 6, 5],
  [5, 3, 4],
  [6, 5, 4],
  [7, 4, 6],
  [8, 7, 5],
  [9, 5, 6],
  [10, 8, 6],
];

const printed = (part: string, single: number) => `${part}일 때 ${n(single)}개`;
const none = "겹치는 부분이 없을 때";
function make([count, red, blue]: Given): ReasoningCase {
  const names = alphabet.slice(0, count);
  const first = names[0],
    last = names[count - 1];
  const left = (k: number) => ray(names[k - 1] + first);
  const right = (k: number) => ray(names[count - k] + last);
  const small = Math.min(red, blue),
    big = Math.max(red, blue);
  const diff = big - small;
  const excess = red + blue - count;
  const choices = [
    printed(`반직선 ${left(small)}`, diff),
    printed(`반직선 ${right(small)}`, diff),
  ];
  const starts = (colour: string, size: number) =>
    `${colour} 반직선에 표시한 점이 ${size}개 들어가려면 왼쪽으로 뻗을 때는 왼쪽에서 ${size}번째인 ${point(names[size - 1])}, 오른쪽으로 뻗을 때는 오른쪽에서 ${size}번째인 ${point(names[count - size])}에서 시작한다. 따라서 ${left(size)} 또는 ${right(size)}이다.`;
  const cross = [
    [red, blue],
    [blue, red],
  ].map(([l, r], index) => {
    const begin = count - r,
      end = l - 1;
    const intro = `${index ? "파란색" : "빨간색"}은 왼쪽으로 ${left(l)}, ${index ? "빨간색" : "파란색"}은 오른쪽으로 ${right(r)}를 칠한 경우이다. 왼쪽으로 뻗은 쪽은 왼쪽에서 ${l}번째 점까지, 오른쪽으로 뻗은 쪽은 왼쪽에서 ${minus(count, r)}개를 건너뛴 ${plus(begin, 1)}번째 점부터 칠해진다.`;
    if (begin > end) {
      if (!index) choices.push(`${none} ${n(red + blue)}개`);
      return `${intro} ${point(names[end])}가 ${point(names[begin])}보다 왼쪽에 있고 두 점에서 바깥쪽으로 뻗어 만나지 않는다. 한 색만 칠한 점은 ${plus(l, r)}개이다.`;
    }
    const shared = names.slice(begin, end + 1);
    const label =
      begin === end
        ? `점 ${point(names[begin])}`
        : `선분 ${segment(names[begin] + names[end])}`;
    choices.push(printed(label, count - excess));
    const detail =
      begin === end
        ? `두 반직선이 같은 점에서 반대로 뻗으므로 겹치는 부분은 ${label} 하나뿐이다.`
        : `두 시작점 사이가 양쪽에 모두 들어가고 양 끝을 벗어나면 한 색만 있다. 따라서 겹치는 부분은 ${label}이고, 이 위에 표시한 점은 ${points(shared)}로 ${shared.length}개이다.`;
    return `${intro} ${detail} 모든 점에 색이 있으므로 두 색이 칠해진 점을 빼면 한 색만 칠한 점은 ${minus(count, shared.length)}개이다.`;
  });
  const answer = choices.join(", ");
  return {
    parameters: { names, red, blue },
    branch:
      excess < 1
        ? "두 색이 만나지 않을 수 있음"
        : excess === 1
          ? "한 점에서만 만날 수 있음"
          : "두 끝이 있는 부분에서 만남",
    content: `직선 ${line(first + last)} 위에 왼쪽부터 ${points(names)} 순서로 점을 표시했습니다. 표시한 점에서 시작하여 이 직선을 따라 뻗는 반직선 두 개를 각각 빨간색과 파란색으로 칠했습니다. 표시한 점 중 빨간색이 칠해진 점은 ${red}개, 파란색이 칠해진 점은 ${blue}개입니다. 두 반직선이 겹치는 부분과 한 색만 칠해진 표시점의 수를 짝지어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요.`,
    answer,
    steps: [
      `반직선은 한 점에서 시작하여 한쪽으로 끝없이 뻗는다. 시작점도 칠해지므로 뻗는 쪽의 맨 끝에 표시한 점부터 거꾸로 점을 세면 시작점을 찾을 수 있다.`,
      starts("빨간", red),
      starts("파란", blue),
      `둘 다 왼쪽으로 뻗으면 ${left(red)}와 ${left(blue)} 중 표시점이 ${small}개인 ${left(small)} 전체가 겹친다. 둘 다 오른쪽으로 뻗으면 ${right(red)}와 ${right(blue)} 중 ${right(small)} 전체가 겹친다. 어느 쪽이든 표시점이 많은 쪽의 ${big}개에서 두 색이 칠해진 ${small}개를 빼면 한 색만 칠해진 점은 ${minus(big, small)}개이다.`,
      ...cross,
      `각 색에 두 방향이 있고 어느 방향으로 칠해도 빨간색은 ${red}개, 파란색은 ${blue}개의 표시점을 지난다. 두 색을 같은 방향으로 칠하는 두 경우와 다른 방향으로 칠하는 두 경우를 모두 살폈다.`,
      `따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `시작점도 포함하여 왼쪽과 오른쪽에서 각각 ${red}개, ${blue}개를 세어 두 색의 시작점을 모두 정한다.`,
        `빨간색이 왼쪽으로 뻗으면 시작점이 ${point(names[red - 1])}임을 찾는다.`,
        `표시한 ${count}개 점에 차례로 손가락을 대고 양쪽으로 뻗는 반직선마다 포함되는 표시점의 수를 표로 만든다.`,
        `반직선 ${left(red)}에서 시작점 ${point(names[red - 1])}를 빼고 ${red - 1}개만 센다.`,
      ),
      mark(
        `방향이 같으면 ${left(small)} 또는 ${right(small)}가 겹치고 한 색인 점은 ${diff}개임을 보인다.`,
        `두 색이 모두 왼쪽으로 뻗을 때 ${left(small)}가 겹침을 보인다.`,
        `두 색의 시작점 사이에서 한 색만 있는 점을 하나씩 표시하여 ${diff}개를 세고 반대쪽으로도 확인한다.`,
        `같은 방향일 때 두 시작점 사이만 겹친다고 보아 ${left(small)}의 끝없는 부분을 빠뜨린다.`,
      ),
      mark(
        `방향이 다를 때 두 시작점의 순서를 모두 확인하여 두 색인 점이 각각 ${Math.max(0, excess)}개인 이유와 한 색만 칠한 점의 수를 밝힌다.`,
        `반직선 ${left(red)}와 ${right(blue)} 위의 표시점을 각각 써서 비교한다.`,
        `왼쪽에서 ${red}개와 오른쪽에서 ${blue}개에 따로 표시하고 색을 바꾼 경우도 그려서 두 표시가 있는 곳과 한 표시만 있는 곳을 센다.`,
        excess < 1
          ? `${left(red)}와 ${right(blue)}가 서로 멀어지는데도 두 시작점 사이가 겹친다고 본다.`
          : `두 반직선에 함께 들어가는 점 ${point(names[count - blue])}도 한 색인 점으로 센다.`,
      ),
    ],
  };
}

export const layers = reach({
  id: "reasoning-g3-reach-layers",
  section: lines,
  geometryPoints: alphabet,
  title: "한 직선 위의 두 색",
  difficulty: "심화중",
  insight:
    "칠해진 점의 수가 같아도 반직선의 방향에 따라 시작점이 달라진다. 양쪽으로 끝없이 이어지는 부분까지 살펴야 공통 부분의 모양과 한 색만 남는 점을 구별할 수 있다.",
  cases: paints.map(make),
  solve(content, figure) {
    const [axis, order, r, b] = read(
      content,
      figure,
      new RegExp(
        String.raw`^직선 ${linePattern} 위에 왼쪽부터 ${sequencePattern} 순서로 점을 표시했습니다\. 표시한 점에서 시작하여 이 직선을 따라 뻗는 반직선 두 개를 각각 빨간색과 파란색으로 칠했습니다\. 표시한 점 중 빨간색이 칠해진 점은 \$([1-9]|10)\$개, 파란색이 칠해진 점은 \$([1-9]|10)\$개입니다\. 두 반직선이 겹치는 부분과 한 색만 칠해진 표시점의 수를 짝지어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요\.$`,
      ),
    );
    const names = readOrder(order, axis);
    const indices = range(0, names.length - 1);
    if ([+r, +b].some((k) => k < 2 || k > names.length))
      throw new Error("표시점의 수를 확인하세요.");
    // Scan every origin. Two more sample locations beyond the outermost
    // named points distinguish infinite rays from finite intersections.
    const find = (dir: number, k: number) =>
      indices
        .map((i) => (j: number) => (j - i) * dir >= 0)
        .find((covers) => indices.filter(covers).length === k)!;
    const answers = new Set<string>();
    for (const [red, blue] of [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ]) {
      const redAt = find(red, +r),
        blueAt = find(blue, +b);
      const both = (i: number) => redAt(i) && blueAt(i);
      const overlap = indices.filter(both);
      const single = indices.filter((i) => redAt(i) !== blueAt(i)).length;
      if (!overlap.length) {
        answers.add(`${none} ${n(single)}개`);
        continue;
      }
      const start = names[overlap[0]],
        end = names[overlap.at(-1)!];
      const shape = both(-1)
        ? `반직선 ${ray(end + start)}`
        : both(names.length)
          ? `반직선 ${ray(start + end)}`
          : start === end
            ? `점 ${point(start)}`
            : `선분 ${segment(start + end)}`;
      answers.add(printed(shape, single));
    }
    return [...answers].join(", ");
  },
});
