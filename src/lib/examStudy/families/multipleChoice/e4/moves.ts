import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
type Point = [number, number];
const point = (x: number, y: number) => `$(${x},${y})$`;
const points = (stem: string): Point[] =>
  [...stem.matchAll(/\$\((-?\d+),(-?\d+)\)\$/g)].map((match) => [
    Number(match[1]),
    Number(match[2]),
  ]);
const numbers = (stem: string) =>
  [...stem.matchAll(/\$(-?\d+)\$/g)].map((match) => Number(match[1]));
const grid =
  "오른쪽으로 갈수록 열 번호가, 위로 갈수록 행 번호가 커지는 모눈입니다. 위치를 (열, 행)으로 씁니다.";

const pointMove = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-4-1", {
    difficulty,
    title: "서로 다른 두 이동을 되돌려 시작점 또는 끝점 찾기",
    basis:
      "가로와 세로의 이동을 차례로 합치고, 거꾸로 찾을 때에는 각 방향을 반대로 적용한다.",
    make(rng): NumericTask {
      const y = intBetween(rng, 19, 32),
        x = intBetween(rng, 14, 25);
      const n = intBetween(rng, 3, 8),
        p = 2 * n + intBetween(rng, 2, 5);
      const up = intBetween(rng, 2, 5),
        down = intBetween(rng, 3, 8);
      const high = difficulty === "심화상";
      const answer = high ? x - n + p : x + n - p;
      return {
        parameters: { x, y, n, p, up, down },
        stem: `${grid} 한 점을 오른쪽으로 $${n}$칸, 위로 $${up}$칸, 왼쪽으로 $${p}$칸, 아래로 $${down}$칸 차례로 옮겼습니다. ${high ? `도착점이 ${point(x, y)}일 때 처음 점` : `처음 점이 ${point(x, y)}일 때 도착점`}의 열 번호는 얼마입니까?`,
        answer,
        distractors: high
          ? [x + n - p, x + p, x - n, x + p + n]
          : [x + n, x - p, x + n + p, x - n + p],
        solution: `세로 이동은 행만 바꾸므로 열에는 영향을 주지 않습니다. ${high ? `도착점에서 먼저 왼쪽 이동을 되돌려 오른쪽으로 $${p}$칸, 그다음 오른쪽 이동을 되돌려 왼쪽으로 $${n}$칸을 갑니다.` : `오른쪽으로 $${n}$칸 가면 열이 그만큼 커지고, 왼쪽으로 $${p}$칸 가면 그만큼 작아집니다.`} 따라서 열 번호는 $${answer}$입니다.`,
      };
    },
    solve(stem) {
      const [n, , p] = numbers(stem);
      const [[x]] = points(stem);
      return x + (difficulty === "심화상" ? p - n : n - p);
    },
  }),
);

const sliding = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-4-2", {
    difficulty,
    title: "사각형을 밀어 겹치는 모눈이나 띠의 너비 구하기",
    basis:
      "도형을 밀면 각 행과 열의 차가 유지된다는 것을 이용해 두 도형의 공통 부분을 찾는다.",
    make(rng): NumericTask {
      const w = intBetween(rng, 7, 11),
        h = intBetween(rng, 8, 10);
      const x = 2,
        y = 4;
      const high = difficulty === "심화상";
      const v = high ? w * h - (w - x) * (h - y) : (w - x) * (h - y);
      return {
        parameters: { w, h, x, y },
        stem: `한 모눈 직사각형은 가로 $${w}$칸, 세로 $${h}$칸입니다. 똑같은 종이를 겹쳐 놓았다가 위 종이만 오른쪽으로 $${x}$칸, 위로 $${y}$칸 밀었습니다. ${high ? "위쪽 종이에서 아래쪽 종이와 겹치지 않는 칸" : "두 종이가 서로 겹치는 칸"}은 몇 칸입니까?`,
        answer: v,
        distractors: high
          ? [x * y, w * y + h * x, h * x, w * h]
          : [w * h, (w - x) * h, w * (h - y), x * y],
        solution: `오른쪽으로 민 칸 수를 가로에서 빼고 위로 민 칸 수를 세로에서 빼면 겹친 부분은 가로 $${w - x}$칸, 세로 $${h - y}$칸입니다. 따라서 겹친 칸은 $${(w - x) * (h - y)}$칸입니다.${high ? ` 위 종이 전체 $${w * h}$칸에서 그만큼 빼면 겹치지 않는 칸은 $${v}$칸입니다.` : ""}`,
      };
    },
    solve(stem) {
      const [w, h, x, y] = numbers(stem);
      let n = 0;
      for (let i = x; i < x + w; i++)
        for (let j = y; j < y + h; j++)
          if ((i < w && j < h) === (difficulty === "심화중")) n++;
      return n;
    },
  }),
);

const flipping = (["기본", ...tiers] as const).map((difficulty) =>
  elementaryChoice("초4", "1-4-3", {
    difficulty,
    title: "접는 선을 기준으로 도형의 표시가 옮겨지는 위치",
    basis:
      difficulty === "기본"
        ? "뒤집은 자리는 접는 선에서 반대 방향으로 같은 거리만큼 떨어져 있다."
        : "서로 다른 접는 선에서 뒤집기 전후에 보존되는 거리와 방향을 비교한다.",
    make(rng): NumericTask {
      const axis = intBetween(rng, 14, 25);
      const d = intBetween(rng, 3, 8);
      const gap = intBetween(rng, 17, 20);
      const x = axis - d;
      const high = difficulty === "심화상";
      const mid = difficulty === "심화중";
      const right = axis + gap;
      const last = mid ? right + gap - d : axis + d;
      const answer = high ? 2 * gap + d : last;
      return {
        parameters: { axis, d, gap },
        stem: `${grid} 종이 도형의 표시 한 곳은 열 $${x}$에 있습니다. 열 $${axis}$의 세로 모눈선을 접는 선으로 삼아 뒤집습니다. ${mid ? `뒤집은 도형을 이제 열 $${right}$의 세로 모눈선을 기준으로 한 번 더 뒤집습니다. 마지막 표시의 열 번호는 얼마입니까?` : high ? `처음 도형을 같은 자리에 다시 두고, 이번에는 열 $${right}$의 세로 모눈선을 기준으로 한 번 뒤집습니다. 두 방법에서 얻은 표시 중 더 오른쪽의 표시가 열 $${axis}$에서 가로로 몇 칸 떨어져 있습니까?` : "뒤집고 난 표시의 열 번호는 얼마입니까?"}`,
        answer,
        distractors: high
          ? [d, d + gap, 2 * gap, 2 * d + 2 * gap]
          : mid
            ? [axis + d, axis + gap + d, x, last + 2 * d]
            : [x, axis - 1, axis, axis + 2 * d],
        solution: `세로선을 기준으로 뒤집어도 선에서 떨어진 칸 수는 같고 왼쪽과 오른쪽만 바뀝니다. 열 $${axis}$을 기준으로 뒤집은 표시의 열은 $${axis + d}$입니다.${mid ? ` 이를 열 $${right}$에서 다시 뒤집으면 접는 선을 기준으로 거리를 보존한 열 $${last}$에 놓입니다.` : high ? ` 열 $${right}$에서 처음 도형을 바로 뒤집으면 열 $${2 * right - x}$에 표시가 놓입니다. 두 결과 중 이것이 더 오른쪽이며 열 $${axis}$에서 $${answer}$칸 떨어져 있습니다.` : ""}`,
      };
    },
    solve(stem) {
      const [x, a, b] = numbers(stem);
      const first = a + (a - x);
      if (difficulty === "기본") return first;
      if (difficulty === "심화중") return b - (first - b);
      return Math.max(first, b + (b - x)) - a;
    },
  }),
);

const rotating = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-4-4", {
    difficulty,
    title: "직각만큼 돌린 점의 열 위치를 방향으로 판단하기",
    basis:
      "회전 중심으로부터 떨어진 가로·세로 칸 수의 역할이 바뀌는지 회전 횟수에 따라 판단한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 12, 24),
        b = intBetween(rng, 9, 18);
      const x = intBetween(rng, 2, 6),
        y = x + intBetween(rng, 2, 6);
      const high = difficulty === "심화상";
      const answer = high ? a - y : a + y;
      return {
        parameters: { a, b, x, y },
        stem: `${grid} ${point(a, b)}을 중심으로 표시점 ${point(a + x, b + y)}이 그려진 종이 도형을 시계 방향으로 직각만큼 돌립니다. ${high ? "그 자리에서 그리고 같은 중심을 기준으로 시계 반대 방향으로 직각 두 번만큼 더 돌립니다. " : ""}돌리기가 끝났을 때 표시점의 열 번호는 얼마입니까?`,
        answer,
        distractors: high ? [a - x, a + x, a + y, a] : [a - y, a - x, a + x, a],
        solution: `표시는 처음에 중심에서 오른쪽으로 $${x}$칸, 위로 $${y}$칸에 있습니다. 시계 방향 직각 회전에서는 위쪽이 오른쪽으로 바뀌어 표시가 열 $${a + y}$로 갑니다.${high ? ` 시계 반대 방향으로 직각 두 번 더 돌리면 전체는 처음에서 시계 반대 방향으로 직각 한 번을 돌린 것과 같습니다. 처음 위쪽 방향이 왼쪽으로 바뀌므로 열은 $${a}-${y}=${a - y}$입니다.` : ""}`,
      };
    },
    solve(stem) {
      const [[a, b], [x, y]] = points(stem);
      let dx = x - a,
        dy = y - b;
      const turns = difficulty === "심화상" ? 3 : 1;
      for (let i = 0; i < turns; i++) [dx, dy] = [dy, -dx];
      return a + dx;
    },
  }),
);

export const E4_MOVE_MCQ = [...pointMove, ...sliding, ...flipping, ...rotating];
