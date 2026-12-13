import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const values = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const tiers = ["심화중", "심화상"] as const;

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
        const w = a + b + 2,
          h = b + c + 1;
        const forward = (w - a + 1) * (h - b + 1);
        const turned = (w - b + 1) * (h - a + 1);
        const low = difficulty === "심화하";
        const answer = low ? a * b : high ? forward + turned : forward;
        return {
          parameters: { a, b, w, h },
          stem: low
            ? `가로 $${a}$칸, 세로 $${b}$칸인 모눈 직사각형과 합동인 도형을 그립니다. 도형을 돌려 겹쳐도 되지만 모눈 칸은 자르지 않습니다. 도형 하나에 들어가는 모눈은 몇 칸입니까?`
            : `모눈판은 가로 $${w}$칸, 세로 $${h}$칸입니다. 가로 $${a}$칸, 세로 $${b}$칸인 직사각형과 합동이고, 모눈선 위에 경계가 놓이는 직사각형을 그립니다. ${high ? "필요하면 직각만큼 돌려 놓을 수도 있습니다. " : "가로 변은 반드시 짧은 변으로 놓습니다. "}서로 다른 위치와 방향을 합쳐 몇 가지로 그릴 수 있습니까?`,
          answer,
          distractors: low
            ? [a + b, a * b - 1, a * b + 1, 2 * a * b]
            : high
              ? [forward, forward + turned + 1, w * h * 2, forward + turned + a]
              : [forward - 1, forward + 1, w * h, forward + turned],
          solution: low
            ? `합동인 도형은 완전히 포개집니다. 대응하는 두 변의 길이가 같으므로 방향에 관계없이 모눈은 $${a}\\times${b}=${answer}$칸입니다.`
            : `가로 변과 세로 변을 처음과 같은 방향으로 놓으면 왼쪽 끝 열의 선택은 $${w - a + 1}$가지, 아래쪽 끝 행의 선택은 $${h - b + 1}$가지라서 $${forward}$가지입니다.${high ? ` 돌려 놓으면 가로와 세로 길이가 바뀌어 $${turned}$가지입니다. 원래 도형은 정사각형이 아니므로 두 경우를 합쳐 $${answer}$가지입니다.` : ""}`,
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
      const paired = 2 * a,
        kept = type === "line" ? c : 1;
      const overlap = type === "line" && high ? intBetween(rng, 1, a - 1) : 0;
      return {
        parameters: { a, c, overlap },
        stem:
          type === "point"
            ? `모눈에서 대칭의 중심이 되는 칸 하나만 먼저 칠했습니다. 그 중심보다 위쪽에 있는 서로 다른 칸 $${a}$개를 추가로 칠했습니다. 점대칭도형이 되도록 칸을 더 칠한 뒤 전체 칸 수는 최소 몇 개입니까?`
            : `세로 대칭축이 모눈의 칸 가운데를 지납니다. 축 위에 $${c}$칸을 칠했고 축 왼쪽에는 $${a}$칸을 칠했습니다. ${high ? `오른쪽에는 왼쪽의 대응 칸 중 $${overlap}$칸만 미리 칠해 놓았습니다. ` : "오른쪽에는 아직 칠한 칸이 없습니다. "}${high ? "새로 칠해야 할 칸" : "선대칭도형으로 만든 뒤 전체 칠한 칸"}은 최소 몇 칸입니까?`,
        answer: type === "line" && high ? a - overlap : paired + kept,
        distractors:
          type === "line" && high
            ? [a, a + overlap, 2 * a, 2 * a + overlap]
            : [
                paired + kept - 1,
                paired + kept + 1,
                a + kept,
                2 * (a + kept) + 1,
              ],
        solution:
          type === "point"
            ? `점대칭에서 중심은 그대로이고 위쪽의 칸을 반 바퀴 돌리면 각각 아래쪽의 다른 칸에 대응합니다. 위쪽과 아래쪽에 $${a}$칸씩, 중심에 한 칸이므로 모두 $${paired + 1}$칸입니다.`
            : `대칭축 위 칸은 그 자리에서 대응하고, 축 왼쪽 각 칸에는 오른쪽에서 축과 같은 거리에 있는 칸 하나가 대응합니다. ${high ? `오른쪽 대응 칸 중 이미 칠한 $${overlap}$칸을 빼면 $${a - overlap}$칸을 더 칠해야 합니다.` : `오른쪽에도 $${a}$칸을 칠하면 최종 칸 수는 $${a}+${a}+${kept}=${paired + kept}$입니다.`}`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = values(stem);
      const high = difficulty === "심화상";
      if (type === "congruent") {
        if (difficulty === "심화하") return a * b;
        let count = 0;
        for (const [w, h] of high
          ? [
              [c, d],
              [d, c],
            ]
          : [[c, d]])
          for (let i = 0; i + w <= a; i++)
            for (let j = 0; j + h <= b; j++) count++;
        return count;
      }
      if (type === "match") return high ? c - a - b : a + b + c;
      if (type === "point") return a + a + 1;
      return high ? b - c : a + b + b;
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
        const answer = (4 * n + 2) * a * a;
        return {
          parameters: { a, n },
          stem: `한 모서리 길이가 $${a}$ cm인 정육면체 $${n}$개를 한 줄로 붙였습니다. 이웃한 정육면체끼리 면 전체를 겹칩니다. ${high ? `줄 끝의 정육면체 한 개에만 색을 칠하는데, 다른 정육면체와 맞댄 면에는 칠하지 않습니다. 칠한 부분과 줄 전체의 바깥 넓이의 차는 몇 cm²입니까?` : "이어 붙인 도형의 바깥 전체 넓이는 몇 cm²입니까?"}`,
          answer: high ? answer - 5 * a * a : answer,
          distractors: high
            ? [answer, answer - a * a, answer - 6 * a * a, answer + 5 * a * a]
            : [
                6 * n * a * a,
                (5 * n + 1) * a * a,
                answer - a * a,
                answer + a * a,
              ],
          solution: `정육면체마다 면은 여섯 개이고 한 면의 넓이는 $${a * a}$ cm²입니다. 붙인 곳 $${n - 1}$개에서 면이 두 개씩 빠져 바깥 면은 $${4 * n + 2}$개이고 넓이는 $${answer}$ cm²입니다.${high ? ` 끝 정육면체에서는 한 면만 숨으므로 $${5 * a * a}$ cm²를 칠합니다. 두 넓이의 차는 $${answer - 5 * a * a}$ cm²입니다.` : ""}`,
        };
      }
      if (type === "properties" || type === "sketch") {
        const spread = a + b + c;
        const ans = type === "sketch" ? 3 * spread : 2 * spread;
        return {
          parameters: { a, b, c },
          stem: `직육면체에서 꼭짓점 하나에 만나는 모서리의 길이는 $${a}$ cm, $${b}$ cm, $${c}$ cm입니다. ${type === "sketch" ? "겨냥도에서 이 꼭짓점과 만나는 세 모서리가 가려져 점선이고 다른 모서리는 모두 실선입니다. 실선 모서리의 길이를 모두 더하면 몇 cm입니까?" : "가로·세로·높이 각 방향으로 모서리를 두 개씩 골랐습니다. 고른 모서리의 길이를 모두 더하면 몇 cm입니까?"}`,
          answer: ans,
          distractors: [spread, 4 * spread, ans + a, ans - c],
          solution: `같은 방향인 모서리 네 개의 길이는 같습니다. ${type === "sketch" ? "꼭짓점에서 만나는 점선 세 개는 각 방향에 하나씩 있으므로 실선은 각 방향에 세 개씩 남습니다." : "각 방향에서 두 개씩 골랐으므로 방향별 길이를 두 번 더합니다."} 따라서 길이의 합은 $${ans}$ cm입니다.`,
        };
      }
      const cube = type === "cubeNet";
      if (cube) {
        const row = intBetween(rng, 1, 4);
        const wrong = c - a;
        const ans = 14 * a;
        return {
          parameters: { a, row, wrong },
          stem: `한 변이 $${a}$ cm인 정사각형으로 정육면체의 전개도를 그립니다. 가로 한 줄에 정사각형 $4$개를 붙이고, 그중 $${row}$번째 칸의 위에 한 칸과 아래에 한 칸을 더 붙입니다. ${high ? `전개도의 바깥 둘레에만 테이프를 붙입니다. 길이가 $${wrong * a}$ cm인 테이프를 이미 붙였다면 앞으로 몇 cm가 더 필요합니까?` : "전개도의 바깥 둘레는 몇 cm입니까?"}`,
          answer: high ? ans - wrong * a : ans,
          distractors: high
            ? [ans, ans + (wrong + 10) * a, (18 - wrong) * a, (28 - wrong) * a]
            : [24 * a, 19 * a, 12 * a, 16 * a],
          solution: `정사각형 여섯 개를 따로 세면 변은 $24$개입니다. 줄 안에서 세 곳, 위아래 칸을 붙인 두 곳에서 변이 두 개씩 바깥에서 빠집니다. 남은 $14$개의 변 길이를 합하면 $${ans}$ cm입니다.${high ? ` 이미 붙인 $${wrong * a}$ cm를 빼면 $${ans - wrong * a}$ cm가 필요합니다.` : ""}`,
        };
      }
      const ans = 4 * a + 8 * b + 2 * c;
      return {
        parameters: { a, b, c },
        stem: `밑면이 가로 $${a}$ cm, 세로 $${b}$ cm이고 높이가 $${c}$ cm인 직육면체의 전개도를 그렸습니다. $${c}$ cm인 변을 서로 접하게 하고 옆면 네 개를 가로 한 줄로 잇습니다. 밑면 두 개는 줄의 같은 $${a}$ cm 너비인 옆면 위아래에 붙입니다. 전개도의 바깥 둘레는 몇 cm입니까?`,
        answer: ans,
        distractors: [
          ans + 2 * a,
          ans + 2 * b,
          ans + 2 * c + 2 * b,
          ans - 2 * b,
        ],
        solution: `옆면 네 개를 이은 한 줄의 가로 길이는 $${2 * a + 2 * b}$ cm이고 세로 길이는 $${c}$ cm입니다. 여기에 밑면 한 개를 붙이면 공유하는 $${a}$ cm인 두 변은 바깥에서 빠지고 양쪽 $${b}$ cm인 변만큼 둘레가 늘어납니다. 따라서 전체 둘레는 $${4 * a + 8 * b + 2 * c}$ cm입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = values(stem);
      const high = difficulty === "심화상";
      if (type === "box") {
        if (!high) return 2 * b * c;
        for (let depth = 1; depth <= c; depth++)
          if (2 * (a * b + b * depth + depth * a) === c) return depth;
        return NaN;
      }
      if (type === "cube") {
        let faces = 6;
        for (let i = 1; i < b; i++) faces += 6 - 2;
        return (faces - (high ? 5 : 0)) * a * a;
      }
      if (type === "properties" || type === "sketch")
        return [a, b, c].reduce(
          (s, x) => s + x * (type === "sketch" ? 3 : 2),
          0,
        );
      if (type === "boxNet")
        return (
          [a, b, a, b].reduce(
            (perimeter, side) => perimeter + 2 * (side + c),
            0,
          ) +
          4 * (a + b) -
          2 * (3 * c + 2 * a)
        );
      const cells = [
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
        [c, 1],
        [c, -1],
      ];
      let edge = 0;
      for (const [x, y] of cells)
        for (const [dx, dy] of [
          [0, 1],
          [0, -1],
          [-1, 0],
          [1, 0],
        ])
          if (!cells.some(([u, v]) => x + dx === u && y + dy === v)) edge++;
      return edge * a - (d ?? 0);
    },
  }),
);

export const E5_GEOMETRY_MCQ = [...plane, ...solids];
