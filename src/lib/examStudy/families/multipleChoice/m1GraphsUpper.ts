import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const inverseCases = [
  48, 60, 72, 84, 90, 96, 108, 120, 144, 168, 180, 210, 240, 252,
].flatMap((area) =>
  Array.from({ length: 16 }, (_, i) => i + 15).flatMap((lo) => {
    const pairs: [number, number][] = [];
    for (let x = 1; x * x < area; x++)
      if (area % x === 0) pairs.push([x, area / x]);
    const hi = lo + 11;
    const ok = pairs.filter(([x, y]) => lo <= x + y && x + y < hi);
    const answer = ok.reduce((s, [x]) => s + x, 0);
    const wrong = [
      ok.reduce((s, [, y]) => s + y, 0),
      pairs.reduce((s, [x]) => s + x, 0),
      answer + ok.reduce((s, [, y]) => s + y, 0),
      ok[0]?.[0] ?? 0,
    ];
    return ok.length >= 2 && new Set([answer, ...wrong]).size === 5
      ? [{ area, lo, hi, ok, pairs, answer, wrong }]
      : [];
  }),
);

const graphPoints = (coordinates: number[][]) =>
  coordinates.map(([x, y]) => "(" + x + "," + y + ")").join(", ");

export const M1_GRAPHS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "axis-cut-rectangle-two-equal-areas",
    title: "두 사분면의 넓이가 같은 직사각형의 둘레",
    grade: "중1",
    section: "순서쌍과 좌표평면(응용)",
    difficulty: "심화중",
    basis: "사분면별 넓이를 좌표로 나타내어 주어진 점에 없는 좌표를 역산한다.",
    make(rng) {
      const u = intBetween(rng, 2, 6);
      const b = intBetween(rng, 2, 7),
        c = intBetween(rng, b, b + 7),
        a = c * u,
        d = b * u;
      const answer = 2 * (a + b + c + d);
      return {
        parameters: { a, b, c },
        stem: `좌표축에 평행한 변을 가진 직사각형의 왼쪽 위 꼭짓점은 $(-${a},${b})$이고, 오른쪽 아래 꼭짓점은 $(${c},-t)$이다. 이 직사각형 중 제2사분면에 들어간 부분과 제4사분면에 들어간 부분의 넓이가 서로 같을 때, 직사각형의 둘레는?`,
        answer,
        distractors: [
          answer / 2,
          answer - 2 * d,
          answer + 2 * b,
          answer + 2 * d,
        ],
        solution: `제2사분면의 부분은 가로가 $${a}$, 세로가 $${b}$이므로 넓이는 $${a * b}$이다. 제4사분면의 부분은 가로가 $${c}$, 세로가 $t$이므로 $${c}t=${a * b}$에서 $t=${d}$이다. 전체 가로 길이는 $${a}+${c}$, 세로 길이는 $${b}+${d}$이므로 둘레는 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = readNumbers(
        stem,
        /왼쪽 위 꼭짓점은 \$\(-(\d+),(\d+)\)\$이고.*오른쪽 아래 꼭짓점은 \$\((\d+),-t\)/,
      );
      const area = a * b;
      for (let lower = 1; lower <= area; lower++)
        if (c * lower === area) return 2 * (a + c + b + lower);
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "distance-time-graphs-ahead-duration",
    title: "거리-시간 그래프에서 한 사람이 더 멀리 있던 시간",
    grade: "중1",
    section: "그래프의 이해",
    difficulty: "심화중",
    basis:
      "두 꺾은선 그래프에서 멈춤 구간을 읽고, 교점의 시각부터 먼 쪽 사람이 돌아오는 시각까지 비교한다.",
    make(rng) {
      const b = intBetween(rng, 4, 10);
      const e = 2 * b + intBetween(rng, 2, 8);
      const q = intBetween(rng, 2, 7);
      const s = intBetween(rng, 2, 6);
      const crossing = 2 * e + q - b;
      const plateau = crossing + s;
      const A = [
        [0, 0],
        [e, 2 * e],
        [e + q, 2 * e],
        [2 * e + q, 0],
        [plateau + 2 * b, 0],
      ];
      const B = [
        [0, 0],
        [2 * b, 2 * b],
        [plateau, 2 * b],
        [plateau + 2 * b, 0],
      ];
      return {
        parameters: { A, B },
        stem: `두 사람 가와 나의 출발점에서부터의 거리를 나타낸 꺾은선 그래프에서, 가는 점 $${graphPoints(A)}$를 차례로 잇고 나는 점 $${graphPoints(B)}$를 차례로 잇는다. 가로좌표는 출발 후 시간(분), 세로좌표는 출발점에서부터의 거리이다. 나가 가보다 출발점에서 더 멀리 있었던 시간은 모두 몇 분인가?`,
        answer: 2 * b + s,
        distractors: [s, 2 * b, plateau + 2 * b, 2 * b + s + q],
        solution: `처음에는 가의 그래프가 나보다 위에 있고, 가가 멈춰 있는 구간에서도 가가 더 멀리 있다. 가가 돌아올 때 거리 값은 $${e + q}$분부터 분당 $2$씩 줄어든다. 이때 나는 거리 $${2 * b}$에서 멈춰 있으므로, 가의 거리가 $${2 * b}$가 되는 $${crossing}$분에 두 그래프가 만난다. 이후 나의 그래프가 더 위에 있다가 나가 $${plateau + 2 * b}$분에 돌아오면 두 거리가 다시 같아진다. 더 멀리 있던 시간은 두 시각의 차인 $${2 * b + s}$분이다.`,
      };
    },
    solve(stem) {
      const lists = stem.match(
        /가는 점 \$([\d(), ]+)\$를 차례로 잇고 나는 점 \$([\d(), ]+)\$/,
      );
      if (!lists) return NaN;
      const read = (row: string) =>
        [...row.matchAll(/\((\d+),(\d+)\)/g)].map(([, x, y]) => [
          Number(x),
          Number(y),
        ]);
      const [A, B] = [read(lists[1]), read(lists[2])];
      const value = (points: number[][], time: number) => {
        const i = points.findIndex(([x]) => time <= x);
        const [x, y] = points[i],
          [u, v] = points[i - 1];
        return v + ((y - v) * (time - u)) / (x - u);
      };
      let duration = 0;
      for (let t = 0; t < B[B.length - 1][0]; t++)
        if (value(B, t + 0.5) > value(A, t + 0.5)) duration++;
      return duration;
    },
  }),
  nativeNumericChoice({
    key: "two-direct-proportions-integer-ordinate-sums",
    title: "두 정비례 그래프의 정수 좌표와 홀수 차",
    grade: "중1",
    section: "정비례 관계 y=ax의 그래프",
    difficulty: "심화상",
    basis:
      "같은 가로좌표에서 두 정비례 값을 정수로 만드는 공배수를 찾고, 두 세로좌표의 합과 차에 대한 조건을 적용한다.",
    make(rng) {
      const a = intBetween(rng, 3, 8),
        b = a + 1;
      const lower = 2 * intBetween(rng, 2, 6);
      const count = intBetween(rng, 4, 8);
      const upper = lower + 2 * count - 1;
      return {
        parameters: { a, b, lower, upper },
        stem: `두 정비례 그래프 $y=\\dfrac{x}{${a}}$, $y=\\dfrac{x}{${b}}$에서 자연수 $x$에 대한 두 점을 고른다. 두 점의 $y$좌표는 모두 자연수이며, 차는 홀수이고, 합은 $${(a + b) * lower}$ 이상 $${(a + b) * upper}$ 이하이다. 가능한 $x$는 몇 개인가?`,
        answer: count,
        distractors: [
          count - 1,
          count + 1,
          2 * count,
          (a + b) * (upper - lower) + 1,
        ],
        solution: `$x$가 $${a}$와 $${b}$ 모두의 배수여야 두 세로좌표가 자연수이다. 두 수는 서로소이므로 $x=${a * b}k$라 놓을 수 있다. 두 세로좌표는 $${b}k$, $${a}k$이다. 차는 $k$이므로 $k$는 홀수이고, 합은 $${a + b}k$이므로 $${lower}\\leq k\\leq ${upper}$이어야 한다. 이 범위의 홀수는 $${lower + 1}$부터 $${upper}$까지 $${count}$개이다.`,
      };
    },
    solve(stem) {
      const [a, b, lo, hi] = readNumbers(
        stem,
        /\\dfrac\{x\}\{(\d+)\}\$, \$y=\\dfrac\{x\}\{(\d+)\}.*합은 \$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      let found = 0;
      for (let x = 1; x <= hi * Math.min(a, b); x++)
        if (
          x % a === 0 &&
          x % b === 0 &&
          Math.abs(x / a - x / b) % 2 === 1 &&
          x / a + x / b >= lo &&
          x / a + x / b <= hi
        )
          found++;
      return found;
    },
  }),
  nativeNumericChoice({
    key: "inverse-graph-rectangle-integer-perimeters",
    title: "반비례 그래프 위의 점으로 만드는 직사각형들",
    grade: "중1",
    section: "반비례 관계 y=a/x의 그래프",
    difficulty: "심화상",
    basis:
      "반비례 그래프에서 가로·세로의 곱이 일정함을 이용해 정수 좌표 후보를 만들고 둘레 범위로 거른다.",
    make(rng) {
      const { area, lo, hi, ok, pairs, answer, wrong } = pick(
        rng,
        inverseCases,
      );
      return {
        parameters: { area, lo, hi },
        stem: `반비례 그래프 $y=\\dfrac{${area}}x$ 위의 제1사분면에 있는 점 $\\mathrm{P}(x,y)$의 두 좌표가 모두 자연수이다. 원점과 $\\mathrm{P}$를 마주 보는 꼭짓점으로 하고 변이 좌표축에 평행한 직사각형을 만든다. 세로가 가로보다 길고 둘레가 $${2 * lo}$ 이상 $${2 * hi}$ 미만인 경우에 가능한 모든 $x$를 더하면?`,
        answer,
        distractors: [wrong[0], wrong[1], wrong[2], wrong[3]],
        solution: `직사각형의 가로와 세로는 $x,y$이므로 $xy=${area}$이며 세로가 길려면 $x<y$이다. 따라서 후보 $(x,y)$는 $${graphPoints(pairs)}$이다. 둘레가 주어진 범위에 있으려면 $${lo}\\leq x+y<${hi}$이어야 한다. 이 조건까지 만족하는 것은 $${graphPoints(ok)}$이므로 가능한 가로 길이의 합은 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [area, lo, hi] = readNumbers(
        stem,
        /y=\\dfrac\{(\d+)\}x.*둘레가 \$(\d+)\$ 이상 \$(\d+)\$ 미만/,
      );
      let answer = 0;
      for (let y = 1; y <= area; y++) {
        const x = area / y;
        if (
          Number.isInteger(x) &&
          x < y &&
          lo <= 2 * (x + y) &&
          2 * (x + y) < hi
        )
          answer += x;
      }
      return answer;
    },
  }),
];
