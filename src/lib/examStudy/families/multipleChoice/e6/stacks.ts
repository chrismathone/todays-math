import { intBetween } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { elementaryChoice, type NumericTask } from "../elementary";

const ints = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const tiers = ["심화중", "심화상"] as const;
const codes = [1, 2, 3, 4, 5, 6] as const;
const fromFront = ([a, b, c, d]: number[]) => [Math.max(a, c), Math.max(b, d)];
const fromSide = ([a, b, c, d]: number[]) => [Math.max(a, b), Math.max(c, d)];
const total = (v: number[]) => v.reduce((s, n) => s + n, 0);
const positions = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];
const stackHeights = (heights: readonly number[]) =>
  positions.map(([x, y], i) => [x, y, heights[i]]);

function stackFigure(unit: number, [a, b, c, d]: number[], match?: number[]) {
  const top = {
    type: "view",
    which: "top",
    numbers: true,
    frontArrow: true,
    heights: stackHeights([a, b, c, d]),
    caption: "위에서 본 높이",
  };
  const panels =
    unit === 3
      ? [
          {
            type: "view",
            which: "front",
            heights: stackHeights([1, b, a, 1]),
            caption: "앞에서 본 모습",
          },
          {
            type: "view",
            which: "side",
            heights: stackHeights([1, c, d, 1]),
            caption: "오른쪽에서 본 모습",
          },
        ]
      : unit === 4
        ? [
            {
              type: "tiles",
              cols: 2,
              rows: 2,
              grid: true,
              caption: "위에서 본 높이",
              labels: [a, b, "?", c].map((text, i) => ({
                at: positions[i].map((x) => x + 0.5),
                text: String(text),
              })),
            },
          ]
        : match
          ? [
              top,
              {
                type: "layer",
                cols: 2,
                rows: Math.max(...match),
                filled: match.flatMap((height, col) =>
                  Array.from({ length: height }, (_, row) => [col, row]),
                ),
                caption: "어느 방향에서 본 모습",
              },
            ]
          : [top];
  return { version: "elem-1", kind: "stackCubes", voxels: [[0, 0, 0]], panels };
}

const stackProblems = codes.flatMap((unit) =>
  tiers.map((difficulty) =>
    elementaryChoice("초6", `2-3-${unit}`, {
      difficulty,
      version: "2",
      figure: "elem-1",
      figureKind: "stackCubes",
      title: [
        "같은 쌓기나무에서 방향에 따른 그림의 높이 비교",
        "자리의 높이로 전체 모양을 복원",
        "앞과 옆에서 본 높이로 숨은 쌓기나무의 범위 확인",
        "위에서 본 수의 기록과 조건으로 빠진 높이 복원",
        "층별 모양과 보는 방향을 함께 적용해 칸 세기",
        "쌓기나무를 옮겨 다른 모양을 만든 뒤 보이는 칸 확인",
      ][unit - 1],
      basis:
        "칸마다 실제로 쌓인 높이와 특정 방향에서 겹쳐 보이는 최고 높이를 구별하여 계산한다.",
      make(rng): NumericTask {
        const a = intBetween(rng, 2, 3),
          b = a + intBetween(rng, 1, 2);
        const c = b + intBetween(rng, 1, 2),
          d = intBetween(rng, 1, a - 1);
        const [front, back] = [b, c];
        const high = difficulty === "심화상";
        const locations = `바닥은 가로 두 칸, 세로 두 칸입니다. 앞줄의 왼쪽과 오른쪽은 각각 $${a}$층, $${b}$층이고 뒷줄의 왼쪽과 오른쪽은 각각 $${c}$층, $${d}$층입니다.`;
        if (unit === 1) {
          const u = c + intBetween(rng, 1, Math.min(2, 8 - c));
          const layout = locations.replace(
            `$${c}$층, $${d}$층`,
            `$${c}$층, $${u}$층`,
          );
          const direction = intBetween(rng, 1, 5);
          const pairs = [
            [c, u],
            [u, c],
            [b, u],
            [u, b],
            [2, 2],
          ];
          const directions = ["앞", "뒤", "오른쪽", "왼쪽", "위"];
          const [x, y] = pairs[direction - 1];
          const relation =
            x === y
              ? "두 높이가 같습니다"
              : x < y
                ? "오른쪽이 더 높습니다"
                : "왼쪽이 더 높습니다";
          return {
            parameters: { a, b, c, u, direction },
            stem: `${layout} 그림에서 어느 방향으로 본 모양을 찾으세요. 오른쪽에서 보면 앞줄이 보는 사람의 왼쪽에 놓입니다. 위에서 보면 그림의 아래쪽이 앞줄입니다. ${high ? `한 방향에서 본 그림의 두 열을 합하면 $${x + y}$칸이고 ${relation}.` : `한 방향에서 본 그림의 두 열 높이는 왼쪽부터 $${x}$칸, $${y}$칸입니다.`} 어느 방향에서 본 것입니까? 앞은 1, 뒤는 2, 오른쪽은 3, 왼쪽은 4, 위는 5로 답합니다.`,
            figureSpec: stackFigure(unit, [a, b, c, u], [x, y]),
            answer: direction,
            distractors: [1, 2, 3, 4, 5].filter((n) => n !== direction) as [
              number,
              number,
              number,
              number,
            ],
            solution: `앞뒤에서는 같은 열에서 더 높은 자리의 층 수가, 왼쪽과 오른쪽에서는 같은 줄에서 더 높은 자리의 층 수가 보입니다. 위에서는 두 열의 바닥 칸이 모두 두 칸입니다. 두 열에서 각각 보이는 칸 수는 ${pairs.map(([p, q], i) => `${directions[i]} $${p}$칸과 $${q}$칸`).join(", ")}입니다. ${high ? `합이 $${x + y}$칸이고 높이의 비교도 주어진 조건에 맞는 방향은` : "그림과 칸 수가 같은 방향은"} ${directions[direction - 1]}입니다. 따라서 $${direction}$을 고릅니다.`,
          };
        }
        if (unit === 2) {
          const answer = high ? a + d - 2 : a + d;
          return {
            parameters: { a, b, c, d },
            stem: `${locations} 앞에서 볼 때 같은 열과 같은 높이에 쌓기나무가 두 개 있으면 앞줄 것만 보입니다. ${high ? "둘째 층 이상에서 앞에 가려 보이지 않는" : "앞에 가려 보이지 않는"} 쌓기나무는 몇 개입니까?`,
            figureSpec: stackFigure(unit, [a, b, c, d]),
            answer,
            distractors: [answer - 1, answer + 1, b + c, a + b + c + d],
            solution: `한 열에 앞뒤 모두 쌓기나무가 있는 층에서만 뒤의 것이 가려집니다. 왼쪽 열은 앞줄 높이인 $${a}$층까지, 오른쪽 열은 뒷줄 높이인 $${d}$층까지 겹칩니다. ${high ? `각 열의 첫째 층을 빼므로 모두 $${a - 1}+${d - 1}=${answer}$개입니다.` : `가려진 쌓기나무는 모두 $${a}+${d}=${answer}$개입니다.`}`,
          };
        }
        if (unit === 3) {
          // 답은 두 높이에만 달려 있어 그대로면 여섯 쌍뿐이다. 쓰지 않던 a, d 로 나머지 여섯 쌍을 연다.
          // a = 2, 그리고 a = 3 · front = 5 · d = 1 은 검토해 은행에 실은 문항이 있어 그대로 둔다.
          const b = a === 3 && d === 2 ? front - 2 : front;
          const c = a === 3 && d === 1 && front === 4 ? back + 2 : back;
          const max = 2 * b + c + b;
          const min = b + c + 2;
          const answer = high ? max - min : min;
          return {
            parameters: { b, c },
            stem: `바닥 가로 두 칸, 세로 두 칸에 모두 쌓기나무를 적어도 한 개씩 쌓았습니다. 앞에서 본 모습의 왼쪽과 오른쪽 높이는 각각 $${c}$층과 $${b}$층입니다. 오른쪽에서 본 모습에서 앞줄은 $${b}$층, 뒷줄은 $${c}$층으로 보입니다. ${high ? "이 조건에 맞는 전체 쌓기나무 수의 최댓값과 최솟값의 차" : "전체 쌓기나무 수의 최솟값"}는 얼마입니까?`,
            figureSpec: stackFigure(unit, [c, b, b, c]),
            answer: high ? 2 * b - 2 : answer,
            distractors: high
              ? [b - 1, 2 * b - 1, 2 * b, c + 2 * b]
              : [min - 1, min + 1, min + 2, c + 3 * b + 1],
            solution: `왼쪽과 뒷줄에서만 $${c}$층이 가능하므로 뒷줄 왼쪽은 반드시 $${c}$층입니다. 앞줄과 오른쪽을 한 번에 $${b}$층으로 보이게 할 수 있는 앞줄 오른쪽에 $${b}$층을 두고 나머지 두 칸을 한 층씩만 쌓으면 최소 $${min}$개입니다.${high ? ` 나머지 위치 세 곳은 각 자리에서 최대 $${b}$층까지 올릴 수 있으므로 최대 $${max}$개입니다. 따라서 차는 $${2 * b - 2}$개입니다.` : ""}`,
          };
        }
        if (unit === 4) {
          const sum = a + b + c + d;
          const answer = high ? c + b : c;
          return {
            parameters: { a, b, c, d },
            stem: `바닥 가로 두 칸, 세로 두 칸을 위에서 본 그림에 높이를 적었습니다. 앞줄 왼쪽은 $${a}$, 앞줄 오른쪽은 $${b}$, 뒷줄 오른쪽은 $${d}$입니다. 뒷줄 왼쪽 기록은 가려져 있습니다. 모두 $${sum}$개로 쌓은 모양입니다. ${high ? "앞에서 본 모양에서 보이는 칸은 모두 몇 칸입니까?" : "가려진 기록은 얼마입니까?"}`,
            figureSpec: stackFigure(unit, [a, b, d]),
            answer,
            distractors: high
              ? [a + b, answer + d, answer + d + 1, sum + d]
              : [c - 1, c + 1, sum, c + a + 1],
            solution: `전체 $${sum}$개에서 알려진 세 수의 합 $${a + b + d}$를 빼면 가려진 높이는 $${c}$층입니다.${high ? ` 앞에서 보면 같은 열의 큰 높이만 보이므로 왼쪽은 $${c}$층, 오른쪽은 $${b}$층입니다. 따라서 보이는 칸은 $${answer}$칸입니다.` : ""}`,
          };
        }
        if (unit === 5) {
          const height = high ? d + 1 : a + 1;
          const answer = b + c - 2 * (height - 1);
          return {
            parameters: { a, b, c, d, height },
            stem: `${locations} 바닥부터 $${height - 1}$층까지의 쌓기나무를 모두 빼고 윗부분의 모양을 그대로 살펴봅니다. ${high ? "남은 모양을 오른쪽에서 보면 몇 칸이 보입니까?" : "남아 있는 쌓기나무는 모두 몇 개입니까?"}`,
            figureSpec: stackFigure(unit, [a, b, c, d]),
            answer,
            distractors: [
              answer + 1,
              answer - 1,
              answer + height + 1,
              answer + height + b + 2,
            ],
            solution: high
              ? `앞줄의 두 자리에 각각 $${a - d}$층과 $${b - d}$층이 남습니다. 오른쪽에서 같은 줄을 볼 때는 더 높은 자리의 층 수만 보이므로 앞줄에서는 $${b - d}$칸이 보입니다. 뒷줄은 왼쪽에만 $${c - d}$층이 남아 뒷줄에서는 $${c - d}$칸이 보입니다. 모두 $${b - d}+${c - d}=${answer}$칸입니다.`
              : `잘라 낸 층보다 높은 자리는 앞줄 오른쪽과 뒷줄 왼쪽뿐입니다. 두 자리에는 각각 $${b - a}$층, $${c - a}$층이 남으므로 $${b - a}+${c - a}=${answer}$개입니다.`,
          };
        }
        const n = intBetween(rng, 2, b - 1);
        const next = [a, b - n, c, d + n];
        const answer = high ? total(fromSide(next)) : total(fromFront(next));
        return {
          parameters: { a, b, c, d, n },
          stem: `${locations} 앞줄 오른쪽에서 위쪽 쌓기나무 $${n}$개를 떼어 뒷줄 오른쪽 위에 모두 올렸습니다. 이제 ${high ? "오른쪽" : "앞"}에서 본 그림에서 보이는 모눈 칸은 몇 칸입니까?`,
          figureSpec: stackFigure(unit, [a, b, c, d]),
          answer,
          distractors: [answer - 1, answer + 1, answer + 2, answer + a + d],
          solution: `옮긴 뒤 높이는 앞줄에서 $${a}$층, $${b - n}$층, 뒷줄에서는 $${c}$층, $${d + n}$층입니다. ${high ? "오른쪽에서 보면 각 줄" : "앞에서 보면 같은 열"}에서 더 높은 곳의 층 수만 보입니다. 이 두 높이를 더하면 $${answer}$칸입니다.`,
        };
      },
      solve(stem, _choices, figure) {
        const [a, b, c, d, e] = ints(stem);
        const high = difficulty === "심화상";
        if (unit === 1) {
          const pair = [fromFront([a, b, c, d]), fromSide([a, b, c, d])];
          const [front, side] = pair;
          const observed = [
            front,
            [...front].reverse(),
            side,
            [...side].reverse(),
            [2, 2],
          ];
          const sixth = ints(stem)[5];
          const relation = stem.includes("두 높이가 같습니다")
            ? 0
            : stem.includes("오른쪽이 더 높습니다")
              ? -1
              : 1;
          const matches = observed.flatMap(([x, y], i) =>
            high
              ? x + y === e && Math.sign(x - y) === relation
                ? [i]
                : []
              : x === e && y === sixth
                ? [i]
                : [],
          );
          if (
            matches.length !== 1 ||
            stableStringify(figure) !==
              stableStringify(
                stackFigure(unit, [a, b, c, d], observed[matches[0]]),
              )
          )
            throw Error("보는 방향이 그림과 하나로 대응해야 합니다.");
          return matches[0] + 1;
        }
        if (
          stableStringify(figure) !==
          stableStringify(stackFigure(unit, [a, b, c, d]))
        )
          throw Error("발문의 위치와 높이가 그림과 일치해야 합니다.");
        if (unit === 2) {
          const visible = total(fromFront([a, b, c, d]));
          return a + b + c + d - visible - (high ? 2 : 0);
        }
        if (unit === 3) {
          const sums = [];
          for (let x = 1; x <= a; x++)
            for (let y = 1; y <= a; y++)
              for (let z = 1; z <= a; z++)
                for (let w = 1; w <= a; w++)
                  if (
                    Math.max(x, z) === a &&
                    Math.max(y, w) === b &&
                    Math.max(x, y) === c &&
                    Math.max(z, w) === d
                  )
                    sums.push(x + y + z + w);
          return high
            ? Math.max(...sums) - Math.min(...sums)
            : Math.min(...sums);
        }
        if (unit === 4) {
          const z = d - a - b - c;
          return high ? total(fromFront([a, b, z, c])) : z;
        }
        if (unit === 5) {
          const levels = [a, b, c, d].map((x) => Math.max(0, x - e));
          return total(high ? fromSide(levels) : levels);
        }
        const levels = [a, b - e, c, d + e];
        return total(high ? fromSide(levels) : fromFront(levels));
      },
    }),
  ),
);
export const E6_STACK_MCQ = stackProblems;
