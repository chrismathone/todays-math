import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice } from "./shared";

export const M2_SLOPE_OBSERVATION_MCQ = [
  nativeNumericChoice({
    key: "linear-slope-from-three-unchanged-readings",
    title: "같은 오차가 섞인 다섯 기록에서 원래 기울기 찾기",
    grade: "중2",
    section: "일차함수의 그래프와 기울기",
    difficulty: "심화상",
    basis:
      "같은 양만큼 잘못 기록한 점들은 따로 평행한 직선 위에 놓임을 이용해 원래 그래프를 찾고 기울기를 계산한다.",
    make(rng) {
      const slope = intBetween(rng, 2, 8) * (intBetween(rng, 0, 1) ? 1 : -1);
      const intercept = intBetween(rng, -8, 8);
      const offset = intBetween(rng, 2, 9) * (intBetween(rng, 0, 1) ? 1 : -1);
      const firstError = intBetween(rng, 0, 4);
      const another = intBetween(rng, 0, 3);
      const secondError = another >= firstError ? another + 1 : another;
      const initialX = intBetween(rng, -3, 2);
      const xs = [initialX];
      for (let i = 1; i < 5; i++) xs.push(xs[i - 1] + intBetween(rng, 1, 4));
      const pairs = xs.map((x, i) => [
        x,
        slope * x +
          intercept +
          (i === firstError || i === secondError ? offset : 0),
      ]);
      const intact = pairs.filter(
        (_, i) => i !== firstError && i !== secondError,
      );
      const show = (row: number[][]) =>
        row.map(([x, y]) => `(${x},${y})`).join(", ");
      const [x0, y0] = intact[0];
      const [x1, y1] = intact[1];
      return {
        parameters: { pairs },
        stem: `한 일차함수의 그래프 위에서 서로 다른 다섯 점의 좌표를 기록한 결과는 $${show(pairs)}$이다. 가로좌표 다섯 개는 모두 맞게 적었다. 그중 두 점의 세로좌표에만 같은 수를 더하여 잘못 적었고, 나머지 세 점은 세로좌표도 맞게 적었다. 원래 일차함수의 그래프의 기울기는?`,
        answer: slope,
        distractors: [slope - 1, slope + 1, -slope, 2 * slope],
        solution: `두 오기록의 세로좌표 차는 같은 수를 더하기 전과 같으므로 두 점을 잇는 직선의 기울기도 원래 그래프와 같다. 두 오기록은 원래 그래프와 평행한 다른 직선 위에 있고, 나머지 세 기록은 원래 그래프에 있다. 이 두 직선과 평행하지 않은 직선은 두 직선을 각각 한 점에서만 만나므로 세 기록을 한꺼번에 지날 수 없다. 세 기록 $${show(intact)}$을 확인하면 처음 두 점 사이의 가로 변화량과 세로 변화량은 각각 $${x1 - x0}$, $${y1 - y0}$이다. 다음 두 점에서도 세로 변화량이 가로 변화량의 $${slope}$배로 같다. 따라서 원래 기울기는 $\\dfrac{${y1 - y0}}{${x1 - x0}}=${slope}$이다.`,
      };
    },
    solve(stem) {
      const match = stem.match(/기록한 결과는 \$([\d(), -]+)\$이다/);
      if (!match) return NaN;
      const points = [...match[1].matchAll(/\((-?\d+),(-?\d+)\)/g)].map(
        ([, x, y]) => [Number(x), Number(y)],
      );
      if (points.length !== 5 || new Set(points.map(([x]) => x)).size !== 5)
        return NaN;
      const slopes = new Set<number>();
      for (let i = 0; i < points.length - 1; i++) {
        const [x0, y0] = points[i];
        for (const [x1, y1] of points.slice(i + 1)) {
          const dx = x1 - x0;
          const dy = y1 - y0;
          const residuals = points
            .map(([x, y]) => dx * (y - y0) - dy * (x - x0))
            .filter((residual) => residual !== 0);
          if (residuals.length === 2 && residuals[0] === residuals[1])
            slopes.add(dy / dx);
        }
      }
      return slopes.size === 1 ? [...slopes][0] : NaN;
    },
  }),
];
