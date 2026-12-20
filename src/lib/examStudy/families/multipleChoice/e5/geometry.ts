import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const values = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
type Cell = [number, number];

function tiles(
  cols: number,
  rows: number,
  filled: Cell[],
  marked: Cell[] = [],
) {
  return {
    version: "elem-1",
    kind: "stackCubes",
    voxels: [[0, 0, 0]],
    panels: [
      {
        type: "tiles",
        cols,
        rows,
        grid: true,
        pieces: filled.map((cell) => ({ cells: [cell], fill: "medium" })),
        labels: marked.map(([x, y], i) => ({
          at: [x + 0.5, y + 0.5],
          text: String(i + 1),
        })),
      },
    ],
  };
}

function readTiles(figure: NumericTask["figureSpec"]) {
  const [panel] = figure?.panels as ReturnType<typeof tiles>["panels"];
  if (figure?.kind !== "stackCubes" || panel?.type !== "tiles" || !panel.grid)
    throw Error("모눈의 칠한 칸과 표시를 확인할 수 없습니다.");
  return {
    cols: panel.cols,
    rows: panel.rows,
    filled: panel.pieces.map(({ cells }) => cells[0]),
    marked: panel.labels.map(({ at: [x, y] }) => [x - 0.5, y - 0.5] as Cell),
  };
}

const cellKey = ([x, y]: Cell) => `${x},${y}`;

function oppositeUnderFold(cells: [number, number, string][], focus: string) {
  type Axis = [number, number, number];
  type Frame = [Axis, Axis, Axis];
  const reverse = (v: Axis): Axis => [-v[0], -v[1], -v[2]];
  const first = cells.find((cell) => cell[2] === focus);
  if (!first) return NaN;
  const frames = new Map<string, Frame>([
    [
      cellKey([first[0], first[1]]),
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    ],
  ]);
  const queue = [first];
  while (queue.length) {
    const [x, y] = queue.pop()!;
    const [u, v, n] = frames.get(cellKey([x, y]))!;
    const around: [number, number, Frame][] = [
      [x + 1, y, [reverse(n), v, u]],
      [x - 1, y, [n, v, reverse(u)]],
      [x, y + 1, [u, reverse(n), v]],
      [x, y - 1, [u, n, reverse(v)]],
    ];
    for (const [col, row, direction] of around) {
      const next = cells.find(([i, j]) => i === col && j === row);
      const key = cellKey([col, row]);
      if (!next || frames.has(key)) continue;
      frames.set(key, direction);
      queue.push(next);
    }
  }
  const normals = [...frames.values()].map((frame) => frame[2].join(","));
  if (normals.length !== 6 || new Set(normals).size !== 6)
    throw Error("여섯 면이 서로 다른 방향으로 접혀야 합니다.");
  return Number(
    cells.find(([x, y]) => frames.get(cellKey([x, y]))?.[2][2] === -1)?.[2],
  );
}

const planeRows = [
  ["2-3-1", "심화하", "congruent"],
  ["2-3-1", "심화중", "congruent"],
  ["2-3-1", "심화상", "congruent"],
  ["2-3-2", "심화중", "match"],
  ["2-3-2", "심화상", "match"],
  ["2-3-3", "심화중", "line"],
  ["2-3-3", "심화상", "line"],
  ["2-3-4", "심화상", "point"],
] as const;
const plane = planeRows.map(([code, difficulty, type]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    ...(type !== "match" && {
      figure: "elem-1" as const,
      figureKind: "stackCubes",
    }),
    title:
      type === "congruent"
        ? "포개지는 모눈 도형의 가능한 배치 비교"
        : type === "match"
          ? "합동인 두 삼각형에서 대응변을 통해 둘레 또는 변의 길이 확인"
          : type === "line"
            ? "대칭축에서 같은 거리의 대응점을 찾아 표시 수 계산"
            : "대칭의 중심을 기준으로 돌아간 모눈의 표시 수 계산",
    basis:
      "도형을 옮기거나 뒤집어도 대응하는 위치와 거리가 유지되는 조건을 이용한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, type === "point" ? 16 : 9),
        b = a + intBetween(rng, 2, 5);
      const c = intBetween(rng, 3, 7);
      const high = difficulty === "심화상";
      if (type === "congruent") {
        const low = difficulty === "심화하";
        if (low) {
          const base = intBetween(rng, 3, 6);
          const height = intBetween(rng, 2, 4);
          const cells: Cell[] = [
            ...Array.from({ length: base }, (_, x): Cell => [x, 0]),
            ...Array.from({ length: height - 1 }, (_, y): Cell => [0, y + 1]),
          ];
          const answer = 2 * (base + height);
          return {
            parameters: { base, height },
            stem: "그림의 칠한 모양을 돌려 다른 곳에 그대로 옮겨 그립니다. 모눈 한 칸의 한 변은 1 cm입니다. 옮긴 도형의 바깥을 따라 한 바퀴 재면 몇 cm입니까?",
            figureSpec: tiles(7, 5, cells),
            answer,
            distractors: [
              base + height,
              2 * (base + height - 1),
              answer + 2,
              4 * cells.length,
            ],
            solution: `칠한 도형에서 가로 변을 모으면 긴 변의 길이 $${base}$ cm가 두 번, 세로 변을 모으면 $${height}$ cm가 두 번입니다. 옮겨 그린 합동인 도형의 대응변 길이는 같으므로 둘레는 $2\\times(${base}+${height})=${answer}$ cm입니다.`,
          };
        }
        const w = 8;
        const h = 7;
        const width = intBetween(rng, 2, 4);
        const height = width + 1;
        const x = intBetween(rng, 1, 5);
        const y = intBetween(rng, 1, 4);
        const marked: Cell[] = high
          ? [
              [x, y],
              [x + 1, y + 1],
            ]
          : [[x, y]];
        const span = (n: number, start: number, end: number, side: number) =>
          Math.min(start, n - side) - Math.max(0, end - side + 1) + 1;
        const [endX, endY] = marked.at(-1)!;
        const forward = span(w, x, endX, width) * span(h, y, endY, height);
        const turned = span(w, x, endX, height) * span(h, y, endY, width);
        const answer = forward + (high ? turned : 0);
        return {
          parameters: { width, height, x, y },
          stem: `가로 $${width}$칸, 세로 $${height}$칸인 직사각형과 합동인 도형을 그림의 모눈선에 맞추어 놓습니다. ${high ? "표시한 두 칸을 모두 덮어야 하고, 직사각형을 직각만큼 돌려도 됩니다." : "표시한 한 칸을 덮어야 하고, 짧은 변이 가로가 되게 놓습니다."} 놓는 방법은 모두 몇 가지입니까?`,
          figureSpec: tiles(w, h, [], marked),
          answer,
          distractors: high
            ? [forward, answer + 1, w * h * 2, answer + width + 1]
            : [forward - 1, forward + 1, w * h, forward + turned + 1],
          solution: `표시를 덮으면서 모눈판을 벗어나지 않는 왼쪽 끝 열이 $${span(w, x, endX, width)}$곳, 아래쪽 끝 줄이 $${span(h, y, endY, height)}$곳입니다. 짧은 변을 가로로 놓는 방법은 $${forward}$가지입니다.${high ? ` 돌려 놓으면 왼쪽 끝 열이 $${span(w, x, endX, height)}$곳, 아래쪽 끝 줄이 $${span(h, y, endY, width)}$곳이라 $${turned}$가지가 더 있습니다. 두 방향을 합치면 $${answer}$가지입니다.` : ""}`,
        };
      }
      if (type === "match") {
        const t = a + b - 2;
        return {
          parameters: { a, b, t },
          stem: `삼각형 $\\mathrm{ABC}$와 삼각형 $\\mathrm{PQR}$은 합동이고 $\\mathrm{A}$와 $\\mathrm{Q}$, $\\mathrm{B}$와 $\\mathrm{R}$, $\\mathrm{C}$와 $\\mathrm{P}$가 대응합니다. $\\overline{\\mathrm{QR}}$의 길이는 $${a}$ cm, $\\overline{\\mathrm{RP}}$의 길이는 $${b}$ cm입니다. ${high ? `삼각형 $\\mathrm{ABC}$의 둘레가 $${a + b + t}$ cm일 때 $\\overline{\\mathrm{PQ}}$의 길이는 몇 cm입니까?` : `$\\overline{\\mathrm{CA}}$의 길이가 $${t}$ cm일 때 삼각형 $\\mathrm{ABC}$의 둘레는 몇 cm입니까?`}`,
          answer: high ? t : a + b + t,
          distractors: high
            ? [a, b, a + b, a + b + t]
            : [a + t, a + b, b + t, 2 * (a + b + t)],
          solution: `$\\overline{\\mathrm{AB}}$는 $\\overline{\\mathrm{QR}}$과 대응하여 $${a}$ cm, $\\overline{\\mathrm{BC}}$는 $\\overline{\\mathrm{RP}}$와 대응하여 $${b}$ cm입니다. ${high ? `둘레에서 두 길이를 빼면 $\\overline{\\mathrm{CA}}$는 $${t}$ cm이고, 이에 대응하는 $\\overline{\\mathrm{PQ}}$도 $${t}$ cm입니다.` : `세 변의 길이를 더하면 둘레는 $${a}+${b}+${t}=${a + b + t}$ cm입니다.`}`,
        };
      }
      const cols = 7;
      const rows = 5;
      const center: Cell = [3, 2];
      const opposite = ([x, y]: Cell): Cell => [
        cols - 1 - x,
        type === "point" ? rows - 1 - y : y,
      ];
      const start = intBetween(rng, 0, 8);
      const left = Array.from({ length: c }, (_, i): Cell => [
        (start + i) % 3,
        Math.floor((start + i) / 3),
      ]);
      const fixed: Cell[] =
        type === "point"
          ? [center]
          : [
              [3, 1],
              [3, 3],
            ];
      const both = intBetween(rng, 1, c - 1);
      const filled = [...left, ...fixed, ...left.slice(0, both).map(opposite)];
      const missing = c - both;
      const extra = type === "line" && high ? intBetween(rng, 1, missing) : 0;
      const forbidden = left.slice(both, both + extra).map(opposite);
      const answer =
        type === "point"
          ? filled.length + missing
          : high
            ? filled.length + missing - 2 * extra
            : missing;
      return {
        parameters: { start, c, both, extra },
        figureSpec: tiles(cols, rows, filled, forbidden),
        stem:
          type === "point"
            ? "모눈판 가운데 칸의 한가운데를 대칭의 중심으로 삼습니다. 이미 칠한 칸을 지우지 않고 칸을 더 칠해 점대칭을 이루려 합니다. 완성된 도형에 칠한 칸은 최소 몇 개입니까?"
            : high
              ? "가운데 열의 칸을 세로로 반 가르는 선이 대칭축입니다. 번호가 적힌 칸은 칠하면 안 됩니다. 칠한 칸을 지우거나 빈칸을 칠할 수 있습니다. 선대칭을 이루면서 처음에 칠한 칸을 가능한 많이 남기면, 완성된 도형에 칠한 칸은 최대 몇 개입니까? 처음 칠한 칸과 그 대응 칸만 사용합니다."
              : "가운데 열의 칸을 세로로 반 가르는 선이 대칭축입니다. 칠한 칸을 지우지 않고 선대칭이 되도록 칠하려 합니다. 새로 칠할 칸은 최소 몇 개입니까?",
        answer,
        distractors:
          type === "line" && high
            ? [answer - 1, answer + 1, answer + 2, answer + 2 * extra + 1]
            : [answer - 1, answer + 1, answer + 2, answer + 4],
        solution:
          type === "point"
            ? `가운데 칸은 그대로이고 칠한 칸을 반 바퀴 돌렸을 때 대응 칸이 비어 있는 경우는 $${missing}$개입니다. 이미 칠한 $${filled.length}$개에서 $${missing}$개를 늘려 $${answer}$개입니다.`
            : `대칭축 위의 칸은 그대로입니다. 왼쪽의 칠한 $${c}$칸 중 오른쪽 대응 칸도 칠한 곳은 $${both}$곳이라 대응 칸이 $${missing}$개 비어 있습니다. ${high ? `그중 $${extra}$곳은 금지되어 왼쪽 칸을 지우고, 나머지 $${missing - extra}$곳만 오른쪽 칸을 칠합니다. 따라서 $${filled.length}-${extra}+${missing - extra}=${answer}$칸입니다.` : `따라서 오른쪽에 $${answer}$칸을 칠하면 됩니다.`}`,
      };
    },
    solve(stem, _choices, figure) {
      const [a, b, c] = values(stem);
      const high = difficulty === "심화상";
      if (type === "match") return high ? c - a - b : a + b + c;
      const { cols, rows, filled, marked } = readTiles(figure ?? undefined);
      const colored = new Set(filled.map(cellKey));
      if (type === "congruent") {
        if (difficulty === "심화하")
          return filled.reduce(
            (sum, [x, y]) =>
              sum +
              [
                [x + 1, y],
                [x - 1, y],
                [x, y + 1],
                [x, y - 1],
              ].filter((cell) => !colored.has(cellKey(cell as Cell))).length,
            0,
          );
        let count = 0;
        for (const [w, h] of high
          ? [
              [a, b],
              [b, a],
            ]
          : [[a, b]])
          for (let i = 0; i + w <= cols; i++)
            for (let j = 0; j + h <= rows; j++)
              if (
                marked.every(
                  ([x, y]) => i <= x && x < i + w && j <= y && y < j + h,
                )
              )
                count++;
        return count;
      }
      const markedKeys = new Set(marked.map(cellKey));
      const completion = new Set(colored);
      for (const [x, y] of filled) {
        const reflection = cellKey([
          cols - 1 - x,
          type === "point" ? rows - 1 - y : y,
        ]);
        if (markedKeys.has(reflection)) completion.delete(cellKey([x, y]));
        else completion.add(reflection);
      }
      return type === "point" || high
        ? completion.size
        : completion.size - colored.size;
    },
  }),
);

const solidRows = [
  ["2-5-1", "심화중", "box"],
  ["2-5-1", "심화상", "box"],
  ["2-5-2", "심화중", "cube"],
  ["2-5-2", "심화상", "cube"],
  ["2-5-3", "심화상", "properties"],
  ["2-5-4", "심화상", "sketch"],
  ["2-5-5", "심화중", "cubeNet"],
  ["2-5-5", "심화상", "cubeNet"],
  ["2-5-6", "심화중", "boxNet"],
] as const;
const solids = solidRows.map(([code, difficulty, type]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    ...(type === "cubeNet" || type === "boxNet"
      ? { figure: "elem-1" as const, figureKind: "netCuboid" }
      : type === "properties" || type === "sketch"
        ? { figure: "elem-1" as const, figureKind: "cuboid" }
        : {}),
    title:
      type === "box"
        ? "직육면체 여섯 면에서 마주 보는 두 면으로 길이 역산"
        : type === "cube"
          ? "정육면체를 붙이거나 서로 다른 크기의 두 면을 비교"
          : type === "cubeNet" || type === "boxNet"
            ? "전개도에서 접는 변과 바깥 변 구별"
            : "직육면체의 보이는 모서리와 숨은 모서리의 합 비교",
    basis:
      "맞닿은 면이나 변은 외곽에서 빠지며, 같은 방향의 모서리와 마주 보는 면을 대응시킨다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 11),
        b = a + intBetween(rng, 3, 6),
        c = b + intBetween(rng, 2, 4);
      const high = difficulty === "심화상";
      if (type === "box") {
        const s = 2 * (a * b + b * c + c * a);
        const area = a * b;
        const ans = high ? b : 2 * area;
        return {
          parameters: { a, b, c },
          stem: high
            ? `직육면체 밑면의 가로는 $${a}$ cm이고 높이는 $${c}$ cm입니다. 직육면체를 빈틈없이 감싼 종이의 넓이, 즉 여섯 면 넓이의 합이 $${s}$ cm²라면 밑면의 세로는 몇 cm입니까?`
            : `직육면체에 세로 $${c}$ cm인 직사각형 옆면 네 개가 있고, 나머지 두 면은 서로 합동입니다. 옆면 중 한 면의 가로는 $${a}$ cm, 이 면과 이웃한 옆면의 가로는 $${b}$ cm입니다. 나머지 두 면의 넓이를 합하면 몇 cm²입니까?`,
          answer: ans,
          distractors: high
            ? [a, b - 1, b + 1, 2 * b]
            : [area, a * c + area, b * c + area, 2 * area + c * (a + b)],
          solution: high
            ? `가로와 높이로 정해지는 두 옆면의 넓이 합은 $${2 * a * c}$ cm²입니다. 남은 네 면은 모두 아직 모르는 밑면의 세로를 한 변으로 가집니다. 그 네 면의 다른 변 길이 합은 $${2 * (a + c)}$ cm입니다. 넓이 $${s - 2 * a * c}$ cm²를 그 길이의 합으로 나누면 밑면의 세로는 $${b}$ cm입니다.`
            : `직육면체의 네 옆면은 높이가 같습니다. 이웃한 옆면의 가로 길이 $${a}$ cm와 $${b}$ cm가 밑면의 가로와 세로입니다. 나머지 두 면은 각각 넓이가 $${area}$ cm²이므로 합은 $${ans}$ cm²입니다.`,
        };
      }
      if (type === "cube") {
        const n = intBetween(rng, 3, 8);
        if (high) {
          const m = intBetween(rng, 3, 7);
          const total = n + m - 1;
          const withTwoNeighbors = total - 2;
          const answer = 4 * withTwoNeighbors * a * a;
          return {
            parameters: { a, n, m },
            stem: `한 모서리가 $${a}$ cm인 정육면체로 가로에 $${n}$개, 세로에 $${m}$개인 ㄴ자 한 층을 만듭니다. 모퉁이 정육면체 하나는 두 줄에 공통이고 붙는 면은 전체가 겹칩니다. 다른 정육면체 두 개와 면을 맞댄 정육면체만 찾아 그 바깥에 드러난 면을 모두 칠합니다. 칠한 부분의 넓이는 몇 cm²입니까?`,
            answer,
            distractors: [
              4 * total * a * a,
              6 * total * a * a,
              2 * withTwoNeighbors * a * a,
              4 * (withTwoNeighbors - 1) * a * a,
            ],
            solution: `두 줄을 합하면 모퉁이를 두 번 세었으므로 정육면체는 $${n}+${m}-1=${total}$개입니다. 두 줄 끝의 두 개만 한 면으로 맞닿습니다. 모퉁이까지 포함해 나머지 $${withTwoNeighbors}$개는 두 면에 다른 정육면체가 닿아 각각 네 면을 칠합니다. 한 면은 $${a}\\times${a}=${a * a}$ cm²이므로 전체는 $${answer}$ cm²입니다.`,
          };
        }
        const answer = (4 * n + 2) * a * a;
        return {
          parameters: { a, n },
          stem: `한 모서리 길이가 $${a}$ cm인 정육면체 $${n}$개를 한 줄로 붙였습니다. 이웃한 정육면체끼리 면 전체를 겹칩니다. 이어 붙인 도형의 바깥 전체 넓이는 몇 cm²입니까?`,
          answer,
          distractors: [
            6 * n * a * a,
            (5 * n + 1) * a * a,
            answer - a * a,
            answer + a * a,
          ],
          solution: `정육면체마다 면은 여섯 개이고 한 면의 넓이는 $${a * a}$ cm²입니다. 붙인 곳 $${n - 1}$개에서 면이 두 개씩 빠져 바깥 면은 $${4 * n + 2}$개이고 넓이는 $${answer}$ cm²입니다.`,
        };
      }
      if (type === "properties" || type === "sketch") {
        const [w, d, h] = intBetween(rng, 0, 1) === 0 ? [a, b, c] : [c, a, b];
        const sketch = type === "sketch";
        const first = sketch ? h : 2 * (w + h);
        const second = sketch ? w + d - 1 : 2 * (d + h);
        const ans = sketch ? w + d + h - second : 2 * (w + d);
        return {
          parameters: { w, d, h },
          figureSpec: {
            version: "elem-1",
            kind: "cuboid",
            w,
            d,
            h,
            ...(sketch
              ? {}
              : {
                  shadeFaces: ["front", "right"],
                  showDimensions: false,
                  vertexLabels: { E: "ㄱ", F: "ㄴ", G: "ㄷ", H: "ㄹ" },
                }),
          },
          stem: sketch
            ? `그림은 직육면체의 겨냥도입니다. 점선으로 그린 모서리 중에서 두 개에 길이 $${second}$ cm인 끈을 겹치지 않게 모두 붙였습니다. 끈이 붙지 않은 점선 부분의 길이를 모두 더하면 몇 cm입니까?`
            : `직육면체의 앞면 둘레는 $${first}$ cm, 오른쪽 면 둘레는 $${second}$ cm입니다. 두 면에 공통인 모서리는 $${h}$ cm입니다. 위쪽 면 ㄱㄴㄷㄹ의 둘레는 몇 cm입니까?`,
          answer: ans,
          distractors: sketch
            ? [h, h + 2, w + d + h, 2 * (w + d + h)]
            : [
                w + d,
                first + second,
                first + second - 2 * h,
                first + second - 3 * h,
              ],
          solution: sketch
            ? `그림의 점선 모서리는 가로·깊이·높이 방향에 하나씩입니다. 같은 방향의 모서리는 실선이든 점선이든 길이가 같습니다. 그림에서 세 길이를 읽어 더하면 $${w}+${d}+${h}=${w + d + h}$ cm입니다. 끈을 붙인 길이를 빼면 $${w + d + h}-${second}=${ans}$ cm입니다.`
            : `두 면의 둘레를 더하면 공통 모서리와 같은 높이 방향의 변이 네 번 들어갑니다. 그 길이 $4\\times${h}=${4 * h}$ cm를 빼면 나머지 변의 합은 $${ans}$ cm입니다. 이 변들은 각각 위쪽 면의 네 변과 길이가 같습니다.`,
        };
      }
      const cube = type === "cubeNet";
      if (cube) {
        const top = intBetween(rng, 1, 4);
        const bottom = intBetween(rng, 1, 4);
        const offset = intBetween(rng, 0, 5);
        const labels = Array.from({ length: 6 }, (_, i) =>
          String(1 + ((i + offset) % 6)),
        );
        const positions = [
          [1, 2],
          [2, 2],
          [3, 2],
          [4, 2],
          [top, 1],
          [bottom, 3],
        ];
        const marked = intBetween(rng, 0, 5);
        const another = (marked + intBetween(rng, 1, 5)) % 6;
        const opposite = (i: number) => (i < 4 ? (i + 2) % 4 : i === 4 ? 5 : 4);
        const far = Number(labels[opposite(marked)]);
        const otherFar = Number(labels[opposite(another)]);
        const total = far + otherFar;
        return {
          parameters: { top, bottom, offset, marked, ...(high && { another }) },
          figureSpec: {
            version: "elem-1",
            kind: "netCuboid",
            w: 1,
            d: 1,
            h: 1,
            cells: positions.map(([x, y], i) => [x, y, labels[i]]),
          },
          stem: high
            ? `이 전개도를 정육면체로 접어 각 면의 수를 읽습니다. $${labels[marked]}$가 적힌 면과 마주 보는 면의 수에, $${labels[another]}$가 적힌 면과 마주 보는 면의 수를 더하면 얼마입니까?`
            : `이 전개도를 점선을 따라 접습니다. $${labels[marked]}$가 적힌 면과 마주 보게 되는 면에 적힌 수는 얼마입니까?`,
          answer: high ? total : far,
          distractors: high
            ? [total - 2, total - 1, total + 1, total + 2]
            : (labels
                .map(Number)
                .filter(
                  (value) => value !== far && value !== Number(labels[marked]),
                ) as unknown as NumericTask["distractors"]),
          solution: `가로의 네 칸은 차례로 접어 몸통을 만듭니다. 가로에서 한 칸 건너 있는 두 면이 서로 마주 보고, 위와 아래에 하나씩 붙인 두 칸도 서로 마주 봅니다. 따라서 $${labels[marked]}$에 마주 보는 수는 $${far}$입니다.${high ? ` $${labels[another]}$에 마주 보는 수는 $${otherFar}$이므로 두 수의 합은 $${total}$입니다.` : ""}`,
        };
      }
      const ans = 3 * a + 2 * c;
      return {
        parameters: { a, b, c },
        figureSpec: { version: "elem-1", kind: "netCuboid", w: a, d: b, h: c },
        stem: "그림은 직육면체의 전개도입니다. 실선은 자르는 선이고 점선은 접는 선입니다. 겹치지 않게 모든 접는 선에 끈을 붙이려면 몇 cm가 필요합니까?",
        answer: ans,
        distractors: [
          ans + 2 * a,
          ans + 2 * b,
          ans + 2 * c + 2 * b,
          ans - 2 * b,
        ],
        solution: `점선 가운데 가로 방향의 세 개는 그림에서 가로로 표시한 길이와 같아서 각각 $${a}$ cm입니다. 세로 방향의 두 개는 옆면 높이와 같아서 각각 $${c}$ cm입니다. 합은 $3\\times${a}+2\\times${c}=${ans}$ cm입니다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [a, b, c] = values(stem);
      const high = difficulty === "심화상";
      if (type === "box") {
        if (!high) return 2 * b * c;
        for (let depth = 1; depth <= c; depth++)
          if (2 * (a * b + b * depth + depth * a) === c) return depth;
        return NaN;
      }
      if (type === "cube") {
        if (high) {
          const cells: Cell[] = [
            ...Array.from({ length: b }, (_, i): Cell => [i, 0]),
            ...Array.from({ length: c - 1 }, (_, i): Cell => [0, i + 1]),
          ];
          const occupied = new Set(cells.map(cellKey));
          return cells.reduce((sum, [x, y]) => {
            const neighbors = [
              [x - 1, y],
              [x + 1, y],
              [x, y - 1],
              [x, y + 1],
            ].filter((cell) => occupied.has(cellKey(cell as Cell))).length;
            return sum + (neighbors === 2 ? (6 - neighbors) * a * a : 0);
          }, 0);
        }
        let faces = 6;
        for (let i = 1; i < b; i++) faces += 6 - 2;
        return faces * a * a;
      }
      if (type === "properties") return 2 * (a / 2 - c + b / 2 - c);
      const w = Number(figure?.w),
        depth = Number(figure?.d),
        h = Number(figure?.h);
      if (type === "sketch")
        return [w, depth, h].reduce((remaining, edge) => remaining + edge, -a);
      if (type === "boxNet") {
        const facePerimeters = 4 * (w * 2 + depth * 2 + h * 2);
        const outline = 2 * (w + 4 * depth + 2 * h);
        return (facePerimeters - outline) / 2;
      }
      const cells = figure?.cells as [number, number, string][];
      return (
        oppositeUnderFold(cells, String(a)) +
        (high ? oppositeUnderFold(cells, String(b)) : 0)
      );
    },
  }),
);

export const E5_GEOMETRY_MCQ = [...plane, ...solids];
