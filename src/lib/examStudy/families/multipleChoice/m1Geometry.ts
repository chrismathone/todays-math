import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_GEOMETRY_MCQ = [
  nativeNumericChoice({
    key: "reflected-point-offset",
    title: "축까지의 거리로 좌표를 복원하여 대칭이동",
    grade: "중1",
    section: "순서쌍과 좌표평면(기본)",
    difficulty: "심화하",
    basis:
      "사분면과 축까지의 거리에서 부호를 복원하고 대칭과 가로 이동을 연달아 적용한다.",
    make(rng) {
      const a = intBetween(rng, 6, 12);
      const d = intBetween(rng, 3, 8);
      const b = intBetween(rng, 1, d - 1);
      return {
        parameters: { a, b, d },
        stem: `제3사분면의 점 $\\mathrm{A}$에서 $y$축까지의 거리는 $${a}$이고, $x$축까지의 거리는 그보다 $${d}$만큼 크다. 점 $\\mathrm{A}$를 $x$축에 대하여 대칭이동한 뒤 오른쪽으로 $${b}$만큼 옮긴 점을 $\\mathrm{B}$라 할 때, 점 $\\mathrm{B}$의 두 좌표의 합은?`,
        answer: b + d,
        distractors: [d - b, b - d, 2 * a + b + d, b - 2 * a - d],
        solution: `$y$축까지의 거리는 $x$좌표의 절댓값이고, $x$축까지의 거리는 $y$좌표의 절댓값이다. 제3사분면에서는 두 좌표가 모두 음수이므로 $\\mathrm{A}(-${a},-${a + d})$이다. $x$축에 대한 대칭이동은 $y$좌표의 부호를 바꾸고, 오른쪽으로 $${b}$만큼 움직이면 $x$좌표에 $${b}$를 더한다. 따라서 $\\mathrm{B}(${b - a},${a + d})$에서 두 좌표의 합은 $${b + d}$이다.`,
      };
    },
    solve(stem) {
      const [distance, difference, offset] = readNumbers(
        stem,
        /제3사분면.*거리는 \$(\d+)\$이고.*그보다 \$(\d+)\$만큼.*\$x\$축에 대하여 대칭이동한 뒤 오른쪽으로 \$(\d+)\$/,
      );
      const x = -distance;
      const y = x - difference;
      return x - y + offset;
    },
  }),
  nativeNumericChoice({
    key: "lattice-rectangle-quadrant",
    title: "두 축을 지나는 직사각형의 내부 격자점",
    grade: "중1",
    section: "순서쌍과 좌표평면(응용)",
    difficulty: "심화하",
    basis:
      "꼭짓점과 가로·세로 길이로 직사각형의 경계를 역산한 다음 사분면과 내부 조건을 함께 적용한다.",
    make(rng) {
      const x = intBetween(rng, 2, 6);
      const y = intBetween(rng, 4, 8);
      const left = y + intBetween(rng, 1, 5);
      const bottom = intBetween(rng, 2, 5);
      const width = x + left;
      const height = y + bottom;
      const answer = (left - 1) * (y - 1);
      return {
        parameters: { x, y, width, height },
        stem: `좌표축과 평행한 변을 가진 직사각형의 오른쪽 위 꼭짓점은 $(${x},${y})$이고, 가로의 길이는 $${width}$, 세로의 길이는 $${height}$이다. 직사각형의 내부에 있고 두 좌표가 모두 정수인 점 중 제2사분면에 있는 점은 몇 개인가?`,
        answer,
        distractors: [
          left * (y - 1),
          (left - 1) * y,
          left * y,
          (width - 1) * (height - 1),
        ],
        solution: `직사각형의 왼쪽 변은 $x=${-left}$, 아래쪽 변은 $y=${-bottom}$에 놓인다. 제2사분면에서는 $x<0$, $y>0$이고, 직사각형 내부에서는 어떤 변 위에도 점이 놓이지 않는다. 따라서 가능한 $x$는 $${1 - left}$부터 $-1$까지 $${left - 1}$개이고, 가능한 $y$는 $1$부터 $${y - 1}$까지 $${y - 1}$개이다. 두 좌표를 각각 고를 수 있으므로 점은 모두 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [x, y, width, height] = readNumbers(
        stem,
        /오른쪽 위 꼭짓점은 \$\((\d+),(\d+)\)\$.*가로의 길이는 \$(\d+)\$.*세로의 길이는 \$(\d+)\$.*내부.*제2사분면/,
      );
      let count = 0;
      for (let i = x - width + 1; i < x; i++) {
        for (let j = y - height + 1; j < y; j++) {
          if (i < 0 && j > 0) count++;
        }
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "straight-angle-progression",
    title: "평각 안에서 각의 차이를 이용한 각도",
    grade: "중1",
    section: "각",
    difficulty: "심화하",
    basis:
      "세 각의 합과 이웃한 각의 크기 차를 함께 이용해 떨어진 두 반직선 사이의 각을 구한다.",
    choiceUnit: "^\\circ",
    make(rng) {
      const delta = intBetween(rng, 6, 19);
      return {
        parameters: { delta },
        stem: `한 직선 위에 $\\mathrm{A}$, $\\mathrm{O}$, $\\mathrm{D}$가 이 순서대로 있다. 반직선 $\\overrightarrow{\\mathrm{OA}}$에서 반직선 $\\overrightarrow{\\mathrm{OD}}$까지 직선의 한쪽에서 돌 때 반직선 $\\overrightarrow{\\mathrm{OB}}$, $\\overrightarrow{\\mathrm{OC}}$를 이 순서대로 만난다. $\\angle\\mathrm{BOC}$는 $\\angle\\mathrm{AOB}$보다, $\\angle\\mathrm{COD}$는 $\\angle\\mathrm{BOC}$보다 각각 $${delta}^\\circ$ 더 크다. $\\angle\\mathrm{AOC}$의 크기는?`,
        answer: 120 - delta,
        distractors: [60, 60 + delta, 120 + delta, 120 - 2 * delta],
        solution: `세 각을 합하면 $\\angle\\mathrm{AOD}=180^\\circ$이다. $\\angle\\mathrm{BOC}$를 기준으로 $\\angle\\mathrm{AOB}$와 $\\angle\\mathrm{COD}$의 크기는 각각 $${delta}^\\circ$만큼 작고 크므로, 세 각의 합은 $\\angle\\mathrm{BOC}$의 $3$배이다. 따라서 $\\angle\\mathrm{BOC}=60^\\circ$, $\\angle\\mathrm{AOB}=${60 - delta}^\\circ$이다. 두 각을 합하면 $\\angle\\mathrm{AOC}=${120 - delta}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [delta] = readNumbers(stem, /각각 \$(\d+)\^\\circ\$ 더 크다/);
      for (let b = 1; b < 180; b++) {
        const c = 2 * b + delta;
        if (180 - c - (c - b) === delta) return c;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "annular-sector-from-rims",
    title: "안팎 호의 길이 차로 부채꼴 띠의 넓이 구하기",
    grade: "중1",
    section: "부채꼴의 호의 길이와 넓이",
    difficulty: "심화하",
    basis:
      "같은 중심각의 두 호에서 길이 차가 생기는 이유를 이용하고 두 부채꼴의 넓이 차를 구한다.",
    choiceUnit: "\\pi",
    make(rng) {
      const gap = 2 * intBetween(rng, 2, 8);
      const inner = intBetween(rng, 2, 4) * gap;
      const outer = inner + gap;
      const arcDiff = 2 * intBetween(rng, 1, gap / 2);
      const answer = ((outer + inner) * arcDiff) / 2;
      return {
        parameters: { inner, outer, arcDiff },
        stem: `반지름이 각각 $${inner}\\,\\mathrm{cm}$, $${outer}\\,\\mathrm{cm}$인 두 부채꼴이 중심과 양쪽 반지름의 방향을 공유한다. 큰 부채꼴의 호가 작은 부채꼴의 호보다 $${arcDiff}\\pi\\,\\mathrm{cm}$ 길 때, 큰 부채꼴에서 작은 부채꼴을 뺀 부분의 넓이는 몇 $\\mathrm{cm}^2$인가?`,
        answer,
        distractors: [
          (outer ** 2 * arcDiff) / (2 * gap),
          (inner ** 2 * arcDiff) / (2 * gap),
          (gap * arcDiff) / 2,
          2 * answer,
        ],
        solution: `두 부채꼴의 중심각은 서로 같다. 원 한 바퀴에서 이 중심각이 차지하는 비율을 $t$라 하면, 두 호의 길이 차는 원의 둘레의 차에 $t$를 곱한 $2\\pi(${outer}-${inner})t$이다. 이 값이 $${arcDiff}\\pi$이므로 $t=\\dfrac{${arcDiff}}{${2 * gap}}$이다. 두 부채꼴의 넓이 차도 두 원의 넓이 차에 $t$를 곱한 값이므로 $\\pi(${outer}^2-${inner}^2)\\times\\dfrac{${arcDiff}}{${2 * gap}}=${answer}\\pi$이다. 따라서 넓이는 $${answer}\\pi\\,\\mathrm{cm}^2$이다.`,
      };
    },
    solve(stem) {
      const [inner, outer, arcDiff] = readNumbers(
        stem,
        /반지름이 각각 \$(\d+)\\,\\mathrm\{cm\}\$, \$(\d+)\\,\\mathrm\{cm\}\$.*보다 \$(\d+)\\pi\\,\\mathrm\{cm\}\$/,
      );
      const meanRadius = (outer + inner) / 2;
      return meanRadius * arcDiff;
    },
  }),
  nativeNumericChoice({
    key: "prism-pyramid-incidence",
    title: "면 수가 같은 각기둥과 각뿔의 모서리",
    grade: "중1",
    section: "다면체",
    difficulty: "심화하",
    basis:
      "같은 면 수와 서로 다른 꼭짓점 수를 결합해 각각의 밑면을 복원하고 모서리를 센다.",
    make(rng) {
      const n = intBetween(rng, 4, 14);
      return {
        parameters: { difference: n - 2 },
        stem: `각기둥과 각뿔의 면의 수는 같다. 각기둥의 꼭짓점은 각뿔의 꼭짓점보다 $${n - 2}$개 더 많다. 두 입체도형의 모서리의 수의 합은?`,
        answer: 5 * n + 2,
        distractors: [5 * n, 3 * n, 4 * n + 2, 5 * n + 4],
        solution: `각기둥의 밑면을 $n$각형이라 하면 옆면이 $n$개이고 밑면이 $2$개이므로 면은 $n+2$개이다. 각뿔의 면도 $n+2$개이므로 밑면은 $(n+1)$각형이다. 각기둥과 각뿔의 꼭짓점은 각각 $2n$개와 $n+2$개이고, 차가 $${n - 2}$이므로 $n=${n}$이다. 각기둥에는 두 밑면의 모서리와 옆 모서리가 각각 $${n}$개씩 있어 모두 $${3 * n}$개이고, 각뿔은 밑면의 모서리와 꼭짓점에 모이는 모서리가 각각 $${n + 1}$개씩 있어 모두 $${2 * n + 2}$개이다. 따라서 모서리의 수의 합은 $${5 * n + 2}$이다.`,
      };
    },
    solve(stem) {
      const [difference] = readNumbers(
        stem,
        /면의 수는 같다.*각뿔의 꼭짓점보다 \$(\d+)\$개 더 많다/,
      );
      for (let faces = 5; faces <= 50; faces++) {
        const prismBase = faces - 2;
        const pyramidBase = faces - 1;
        if (prismBase * 2 - (pyramidBase + 1) === difference)
          return (
            (2 * prismBase + 4 * prismBase + pyramidBase + 3 * pyramidBase) / 2
          );
      }
      return NaN;
    },
  }),
];
