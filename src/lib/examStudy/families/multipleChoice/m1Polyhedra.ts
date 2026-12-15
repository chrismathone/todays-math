import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_POLYHEDRA_MCQ = [
  nativeNumericChoice({
    key: "polyhedron-prism-minimum-third-color-with-fixed-side-faces",
    title: "색이 정해진 옆면 사이에 세 번째 색을 최소로 칠하기",
    grade: "중1",
    section: "다면체",
    difficulty: "심화하",
    recipeScopedVersion: true,
    basis:
      "이웃한 옆면을 두 색으로 번갈아 칠할 때 두 끝면의 색을 정하는 간격의 홀짝을 이용한다.",
    make(rng) {
      const anchors = intBetween(rng, 4, 5);
      const gaps = Array.from({ length: anchors }, () => intBetween(rng, 2, 5));
      const faces = gaps.reduce((sum, gap) => sum + gap, 0);
      const positions = [1];
      for (const gap of gaps.slice(0, -1))
        positions.push(positions.at(-1)! + gap);
      const colors = [
        0,
        ...gaps.slice(1, -1).map(() => intBetween(rng, 0, 1)),
        1,
      ];
      const fixed = (color: number) =>
        positions.filter((_, i) => colors[i] === color);
      const joined = gaps.map((gap, i) => {
        const next = (i + 1) % anchors;
        return {
          start: positions[i],
          end: positions[next],
          gap,
          needsThird: (colors[i] !== colors[next]) !== (gap % 2 === 1),
        };
      });
      const answer = joined.filter(({ needsThird }) => needsThird).length;
      const choices = Array.from({ length: anchors + 1 }, (_, i) => i).filter(
        (i) => i !== answer,
      );
      const check = joined.map(
        ({ start, end, gap, needsThird }) =>
          `$${start}$번에서 $${end}$번까지는 $${gap}$칸이어서 ${needsThird ? "다색이 필요하다" : "가색과 나색만으로 된다"}`,
      );
      return {
        parameters: { faces, first: fixed(0), second: fixed(1) },
        stem: `$${faces}$각기둥의 옆면에 둘레를 따라 $1$번부터 $${faces}$번까지 차례로 번호를 붙였다. $1$번 옆면과 $${faces}$번 옆면도 이웃한다. 가색으로 칠하기로 정한 옆면의 번호는 $${fixed(0).join(", ")}$, 나색으로 정한 옆면의 번호는 $${fixed(1).join(", ")}$이다. 나머지 옆면은 가색, 나색, 다색 중 한 색으로 칠한다. 이웃한 옆면의 색을 모두 다르게 할 때, 다색으로 칠하는 옆면은 최소 몇 개인가?`,
        answer,
        distractors: [choices[0], choices[1], choices[2], choices[3]],
        solution: `가색과 나색만 번갈아 칠하면 옆면을 옮기는 횟수가 짝수일 때 두 끝의 색이 같고, 홀수일 때는 다르다. 색이 정해진 옆면에서 다음에 색이 정해진 옆면까지 둘레 순서로 검사한다. ${check.join(". ")}. 두 색으로 칠할 수 없는 구간에는 다색이 한 번 이상 필요하다. 각 구간에는 색이 정해지지 않은 옆면이 있으므로 첫 번째 빈 옆면을 다색으로 칠하고, 구간의 끝에서 그 다색 옆면 직전까지 가색과 나색을 번갈아 칠하면 된다. 구간끼리 공유하는 옆면은 이미 색이 정해진 끝뿐이므로 다색은 최소 $${answer}$개다.`,
      };
    },
    solve(stem) {
      const [faces] = readNumbers(stem, /\$(\d+)\$각기둥의 옆면에/);
      const marked = stem.match(
        /번호는 \$([\d, ]+)\$, 나색으로 정한 옆면의 번호는 \$([\d, ]+)\$/,
      );
      if (!marked) return NaN;
      const first = new Set(marked[1].split(",").map(Number));
      const second = new Set(marked[2].split(",").map(Number));
      let costs = [0, Infinity, Infinity];
      for (let face = 2; face <= faces; face++) {
        costs = costs.map((_, color) => {
          if (
            (first.has(face) && color !== 0) ||
            (second.has(face) && color !== 1)
          )
            return Infinity;
          return (
            Math.min(...costs.filter((_, previous) => previous !== color)) +
            Number(color === 2)
          );
        });
      }
      // Face 1 is fixed to the first color. Close the cycle at its last edge.
      return Math.min(costs[1], costs[2]);
    },
  }),
  nativeNumericChoice({
    key: "polyhedron-prism-shortest-boundary-walk-with-two-crossings",
    title: "정다각형 밑면의 외각으로 각기둥 모서리 최단 거리 찾기",
    grade: "중1",
    section: "다면체",
    difficulty: "심화하",
    recipeScopedVersion: true,
    choiceUnit: "\\,\\mathrm{cm}",
    basis:
      "정다각형의 외각으로 밑면 꼭짓점 수를 구하고, 허용된 두 옆모서리별로 가능한 최단 경로를 비교한다.",
    make(rng) {
      const sides = pick(rng, [15, 18, 20, 24, 30]);
      const destination = intBetween(rng, 3, 5);
      const back = intBetween(rng, 1, 2);
      const first = destination + intBetween(rng, 3, 4);
      const second = sides - back + 1;
      const sideLength = intBetween(rng, 3, 9);
      const height = intBetween(rng, 2, 8);
      const exterior = 360 / sides;
      const around = (a: number, b: number) =>
        Math.min(Math.abs(a - b), sides - Math.abs(a - b));
      const counts = [first, second].map((gate) => [
        around(1, gate),
        around(gate, destination),
      ]);
      const lengths = counts.map(
        ([upper, lower]) => sideLength * (upper + lower) + height,
      );
      const answer = Math.min(...lengths);
      return {
        parameters: {
          exterior,
          destination,
          first,
          second,
          sideLength,
          height,
        },
        stem: `밑면이 정다각형인 각기둥에서 밑면의 한 외각은 $${exterior}^\\circ$이다. 위 밑면의 꼭짓점에 둘레를 따라 $1$번부터 차례로 번호를 붙이고, 바로 아래 꼭짓점에는 같은 번호를 붙였다. 밑면 모서리의 길이는 모두 $${sideLength}\\,\\mathrm{cm}$이고 옆모서리의 길이는 모두 $${height}\\,\\mathrm{cm}$이다. 모서리만 따라 위 밑면 $1$번에서 아래 밑면 $${destination}$번까지 가려 한다. 층을 바꿀 때에는 $${first}$번끼리 또는 $${second}$번끼리 잇는 옆모서리만 사용할 수 있다. 가장 짧게 가는 길의 길이는?`,
        answer,
        distractors: [lengths[0], answer - 1, answer + 1, answer + sideLength],
        solution: `정다각형의 외각을 모두 더하면 $360^\\circ$이므로 한 밑면의 꼭짓점은 $360\\div${exterior}=${sides}$개이다. 위아래의 모서리 배열과 길이가 같다. 층을 여러 번 오르내리는 길은 첫 번째로 내려간 뒤의 둘레 이동을 아래 밑면에서 그대로 이어 가면 더 짧아진다. 따라서 옆모서리는 한 번만 사용하면 된다. $${first}$번으로 내려가면 둘레에서 위쪽 $${counts[0][0]}$칸과 아래쪽 $${counts[0][1]}$칸을 걸어 길이가 $(${counts[0][0]}+${counts[0][1]})\\times${sideLength}+${height}=${lengths[0]}$이다. $${second}$번으로 내려가면 위쪽 $${counts[1][0]}$칸과 아래쪽 $${counts[1][1]}$칸을 걸어 길이가 $(${counts[1][0]}+${counts[1][1]})\\times${sideLength}+${height}=${lengths[1]}$이다. 따라서 최단 거리는 $${answer}\\,\\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [exterior, sideLength, height, destination, first, second] =
        readNumbers(
          stem,
          /한 외각은 \$(\d+)\^\\circ.*밑면 모서리의 길이는 모두 \$(\d+)\\,\\mathrm\{cm\}.*옆모서리의 길이는 모두 \$(\d+)\\,\\mathrm\{cm\}.*아래 밑면 \$(\d+)\$번.*에는 \$(\d+)\$번끼리 또는 \$(\d+)\$번끼리/,
        );
      const sides = 360 / exterior;
      if (
        !Number.isInteger(sides) ||
        Math.max(destination, first, second) > sides
      )
        return NaN;
      // Follow the two full rims and the only two permitted connecting edges.
      const costs = Array<number>(2 * sides).fill(Infinity);
      costs[0] = 0;
      const pending = new Set(costs.keys());
      while (pending.size) {
        const vertex = [...pending].reduce((a, b) =>
          costs[a] <= costs[b] ? a : b,
        );
        if (vertex === sides + destination - 1) return costs[vertex];
        pending.delete(vertex);
        const index = vertex % sides;
        const layer = vertex - index;
        const rim = [(index + 1) % sides, (index + sides - 1) % sides];
        for (const adjacent of rim.map((i) => i + layer))
          costs[adjacent] = Math.min(
            costs[adjacent],
            costs[vertex] + sideLength,
          );
        if ([first, second].includes(index + 1)) {
          const adjacent = sides - layer + index;
          costs[adjacent] = Math.min(costs[adjacent], costs[vertex] + height);
        }
      }
      return NaN;
    },
  }),
];
