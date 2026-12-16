import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { factor } from "../m2Depth/shared";
import { reasoningJosa } from "../reasoningJosa";

const tex = String.raw;
type Point = readonly [number, number];
const labels = ["A", "B", "C"];
const name = (i: number) => tex`$\mathrm{${labels[i]}}$`;
const point = ([x, y]: Point, i: number) =>
  tex`$\mathrm{${labels[i]}}(${x},${y})$`;
const middleTerm = (xs: readonly number[], i: number) =>
  xs.reduce((sum, x) => sum + x, 0) - 3 * xs[i];

function prompt(points: readonly Point[]) {
  return `서로 평행한 서로 다른 일차함수의 그래프 세 개가 모두 오른쪽 아래로 향한다. 세 그래프의 $y$절편을 작은 것부터 나열하면 이웃한 두 절편의 차가 일정하다. 세 점 ${points.map(point).join(", ")}는 세 그래프 위에 하나씩 놓여 있다. 가운데 $y$절편을 가진 그래프 위에 놓일 수 있는 점을 모두 찾고, 각 경우의 공통 기울기와 세 $y$절편을 작은 것부터 차례로 구하시오.`;
}

type Layout = { middle: number; slope: number; intercepts: number[] };
const interceptList = (values: readonly number[]) =>
  values.map((value) => `$${value}$`).join(", ");
const layoutText = ({ middle, slope, intercepts }: Layout) =>
  `${name(middle)}가 가운데 그래프 위에 놓일 때 공통 기울기는 $${slope}$이고 세 $y$절편은 ${interceptList(intercepts)}이다.`;
const answerFor = (layouts: readonly Layout[]) =>
  layouts.map(layoutText).join(" ");

function make(origin: number, offset: number, trend: number, bump: number) {
  const xs = [origin, origin + 1, origin + 3];
  const ys = [offset + bump, offset + trend, offset + 3 * trend];
  const points = xs.map((x, i): Point => [x, ys[i]]);
  const options = labels.map((_, middle): Layout => {
    const slope = middleTerm(ys, middle) / middleTerm(xs, middle);
    const intercepts = points.map(([x, y]) => y - slope * x);
    return { middle, slope, intercepts };
  });
  const possible = options
    .filter(({ slope }) => slope < 0)
    .map((entry) => ({
      ...entry,
      intercepts: [...entry.intercepts].sort((a, b) => a - b),
    }));
  const answer = answerFor(possible);
  const expression = (i: number) => {
    const [x, y] = points[i];
    return `${y}-${x}a`;
  };
  return {
    parameters: { points },
    branch: possible.length === 1 ? "한 점만 가운데" : "두 점이 가운데 가능",
    content: prompt(points),
    ...response(
      answer,
      mark(
        `세 그래프는 평행하므로 기울기가 모두 같은 값 $a$이고, 오른쪽 아래로 향하므로 $a<0$이다. 세 점을 각각 $y=ax+b$에 대입하면 ${name(0)}, ${name(1)}, ${name(2)}가 놓인 그래프의 $y$절편은 각각 $${expression(0)}$, $${expression(1)}$, $${expression(2)}$이다.`,
        "기울기를 하나의 문자로 놓고 한 점에서 절편을 바르게 나타냈다.",
        "가운데 직선의 절편을 $b$라 두고 나머지 절편을 같은 간격만큼 빼고 더해 나타낼 수 있다.",
        "점의 세로 좌표를 바로 그 그래프의 절편으로 썼다.",
      ),
      mark(
        `세 절편의 간격이 같으므로 양끝 절편의 합은 가운데 절편의 두 배이다. 세 점이 서로 다른 그래프에 하나씩 놓여 있으므로 ${name(0)}, ${name(1)}, ${name(2)}가 가운데인 세 경우를 살핀다. `,
        "양끝 절편과 가운데 절편 사이의 관계를 말이나 식으로 바르게 나타냈다.",
        "가운데 절편에서 빼고 더한 두 간격이 같다고 놓을 수 있다.",
        "점의 가로 좌표 순서가 절편 순서와 반드시 같다고 보았다.",
      ),
      mark(
        options
          .map(({ middle, slope }) => {
            const [p, q] = [0, 1, 2].filter((i) => i !== middle);
            const dx = middleTerm(xs, middle);
            const dy = middleTerm(ys, middle);
            const direction =
              slope < 0 ? "오른쪽 아래" : slope > 0 ? "오른쪽 위" : "수평 방향";
            return tex`${name(middle)}가 가운데인 경우 $(${expression(p)})+(${expression(q)})=2(${expression(middle)})$이다. 우변을 왼쪽으로 모으면 $${dy}-(${dx})a=0$이다. 따라서 $a=${dy}\div ${factor(dx)}=${slope}$이다. 이 직선이 향하는 방향은 ${direction}이다. ${slope < 0 ? "방향 조건을 만족한다." : "방향 조건에 어긋난다."}`;
          })
          .join(" "),
        "가운데가 어느 점인지 한 경우 이상에서 식을 올바르게 풀고 방향 조건을 확인했다.",
        "세 경우에서 같은 간격이 되도록 점 좌표를 각각 대입한 연립식으로 기울기를 구해도 된다.",
        "양의 기울기가 나온 경우도 가능한 경우로 포함했다.",
      ),
      mark(
        possible
          .map(({ middle, slope, intercepts: ordered }) => {
            const values = options[middle].intercepts;
            const gap = ordered[1] - ordered[0];
            return tex`${name(middle)}가 가운데이고 $a=${slope}$일 때 각 점에서 세로 좌표에서 기울기와 가로 좌표의 곱을 빼면 절편은 순서대로 $${ys[0]}-${factor(slope)}\times ${xs[0]}=${values[0]}$, $${ys[1]}-${factor(slope)}\times ${xs[1]}=${values[1]}$, $${ys[2]}-${factor(slope)}\times ${xs[2]}=${values[2]}$이다. 작은 것부터 쓰면 ${interceptList(ordered)}이고, 두 절편 차가 모두 양수 $${gap}$이다. 따라서 서로 다른 세 평행선이 각 점을 지나며 절편의 간격 조건을 만족한다.`;
          })
          .join(" "),
        "가능한 기울기 하나에 대해 세 절편을 구했거나, 계산한 절편의 간격을 바르게 확인했다.",
        "구한 기울기와 세 절편으로 직선의 식을 만들어 각 점 및 간격 조건을 확인해도 된다.",
        "절편이 같은 직선들도 서로 다른 세 그래프로 셌다.",
      ),
      answer,
    ),
  };
}

export const parallelMidlineMarks = written({
  id: "reasoning-m2-high-linear-properties-parallel-midline-marks",
  grade: "중2",
  section: "일차함수의 그래프의 성질",
  difficulty: "심화상",
  directSelectionOnly: true,
  geometryPoints: "ABC",
  prerequisites: ["m2-04-02-c7", "m2-04-02-c3"],
  title: "간격이 같은 세 평행선에서 가운데 직선 찾기",
  insight:
    "각 점이 정하는 절편을 공통 기울기로 나타내고, 등간격의 가운데 후보 세 가지를 따로 검증한다.",
  cases: range(0, 7).flatMap((i) => [
    make(i % 3, 3 + i, 1 + (i % 2), 10),
    make(i % 3, 3 + i, 3 + (i % 2), 10),
  ]),
  inspect(content) {
    const points = [...content.matchAll(/\((-?\d+),(-?\d+)\)/g)].map(
      ([, x, y]): Point => [Number(x), Number(y)],
    );
    requireCondition(
      points.length === 3 && reasoningJosa(prompt(points)) === content,
    );
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const bound = 4 * Math.max(...ys.map(Math.abs));
    requireCondition(
      bound <= 120 && xs[1] === xs[0] + 1 && xs[2] === xs[0] + 3,
    );
    const options = labels.map((_, i) => {
      const dx = middleTerm(xs, i);
      const dy = middleTerm(ys, i);
      requireCondition(dy % dx === 0);
      return [dx, dy, dy / dx];
    });
    // Exhaust the integer slopes. Each midpoint equation has a nonzero
    // integer coefficient of a and its constant term is at most bound.
    const layouts = range(-bound, -1)
      .flatMap((slope) => {
        const unordered = points.map(([x, y]) => y - slope * x);
        const intercepts = [...unordered].sort((a, b) => a - b);
        const gap = intercepts[1] - intercepts[0];
        if (gap <= 0 || intercepts[2] - intercepts[1] !== gap) return [];
        return [
          { middle: unordered.indexOf(intercepts[1]), slope, intercepts },
        ];
      })
      .sort((a, b) => a.middle - b.middle);
    requireCondition(layouts.length >= 1 && layouts.length <= 2);
    return {
      answer: answerFor(layouts),
      methods: [
        ["a<0", ...points.map(([x, y]) => `${y}-${x}a`)],
        ["양끝 절편의 합은 가운데 절편의 두 배", "세 경우"],
        options.flatMap(([dx, dy, slope]) => [
          `${dy}-(${dx})a=0`,
          `=${slope}$`,
        ]),
        layouts.flatMap(({ intercepts }) => [
          interceptList(intercepts),
          `$${intercepts[1] - intercepts[0]}$`,
        ]),
      ],
    };
  },
});
