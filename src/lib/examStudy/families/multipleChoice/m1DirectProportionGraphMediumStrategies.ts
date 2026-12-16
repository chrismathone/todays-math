import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "정비례 관계 y=ax의 그래프";
const integers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

const rates = integers(2, 6).flatMap((den) =>
  integers(1, 6)
    .filter((num) => gcd(num, den) === 1)
    .map((num) => ({ num, den })),
);

const ratePairs = rates.flatMap((first) =>
  rates.flatMap((second) => {
    const left = second.num * first.den;
    const right = first.num * second.den;
    if (first.den === second.den || left <= right) return [];
    const scale = gcd(left, right);
    const p = left / scale;
    const q = right / scale;
    return p + q <= 16 ? [{ first, second, p, q }] : [];
  }),
);

export const M1_DIRECT_PROPORTION_GRAPH_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "direct-proportion-graph-midpoint-of-two-lines",
    title: "가로축 위의 중점에서 두 정비례 그래프 위 점의 좌표 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "중점의 세로좌표가 0이면 두 끝점의 세로좌표가 서로 반대이다. 이를 두 정비례식에 적용해 가로좌표의 비를 얻고, 중점의 가로좌표를 이용해 각 좌표를 정한다.",
    make(rng) {
      const { first, second, p, q } = pick(rng, ratePairs);
      const scale = pick(rng, [-1, 1]) * 2 * intBetween(rng, 1, 5);
      const xP = p * scale;
      const xQ = q * scale;
      const midpointX = (xP + xQ) / 2;
      const firstRate = tex`\dfrac{${first.num}}{${first.den}}`;
      const secondRate = tex`\dfrac{${second.num}}{${second.den}}`;
      return {
        parameters: {
          firstRate: [first.num, first.den],
          secondRate: [second.num, second.den],
          midpointX,
        },
        stem: tex`점 $\mathrm{P}$는 정비례 관계 $y=${firstRate}x$의 그래프 위에 있고, 점 $\mathrm{Q}$는 정비례 관계 $y=-${secondRate}x$의 그래프 위에 있다. 선분 $\overline{\mathrm{PQ}}$의 중점이 $\mathrm{M}(${midpointX},0)$일 때, 점 $\mathrm{P}$의 가로좌표를 구하시오.`,
        answer: xP,
        distractors: [xQ, -xP, midpointX, 2 * xP],
        solution: tex`점 $\mathrm{P}$와 점 $\mathrm{Q}$의 가로좌표를 각각 $u$, $v$라 하자. 두 정비례식에 따라 세로좌표는 각각 $${firstRate}u$, $-${secondRate}v$이다. 중점을 중심으로 선분을 반 바퀴 돌리면 두 끝점의 위치가 서로 바뀐다. 따라서 가로좌표와 세로좌표는 각각 중점의 해당 좌표에서 서로 반대 방향으로 같은 만큼 떨어져 있다. 중점의 세로좌표가 $0$이므로 두 끝점의 세로좌표의 합은 $0$이다. 따라서 $${firstRate}u-${secondRate}v=0$이고, 분모를 없애면 $${first.num * second.den}u=${second.num * first.den}v$이다. 공약수로 나누면 $${q}u=${p}v$이므로 어떤 수 $s$에 대하여 $u=${p}s$, $v=${q}s$로 나타낼 수 있다.

중점의 가로좌표는 두 점의 가로좌표의 평균이므로 $u+v=2\times(${midpointX})=${2 * midpointX}$이다. 앞의 식을 넣으면 $(${p}+${q})s=${2 * midpointX}$이고, 양변을 $${p}+${q}$로 나누면 $s=${scale}$이다. 따라서 점 $\mathrm{P}$의 가로좌표는 $u=${p}\times(${scale})=${xP}$이다.`,
      };
    },
    solve(stem, choices) {
      const [a, b, c, d, midpoint] = readNumbers(
        stem,
        /y=\\dfrac\{(\d+)\}\{(\d+)\}x.*y=-\\dfrac\{(\d+)\}\{(\d+)\}x.*중점이 \$\\mathrm\{M\}\((-?\d+),0\)/,
      );
      const hits = choices.filter((u) => {
        const v = 2 * midpoint - u;
        return a * d * u === c * b * v;
      });
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "direct-proportion-graph-first-return-after-alternating-moves",
    title: "두 이동을 번갈아 할 때 정비례 그래프에 처음 돌아오는 차례",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "정비례식으로 계산한 세로좌표와 실제 세로좌표의 차를 추적한다. 이동 두 번을 묶어 차가 어떻게 쌓이는지 보고, 어느 차례에 그 차가 처음으로 0이 되는지 정한다.",
    make(rng) {
      const { num, den } = pick(rng, rates);
      const signedNum = pick(rng, [-num, num]);
      const rate = tex`${signedNum < 0 ? "-" : ""}\dfrac{${num}}{${den}}`;
      const xUnits = pick(rng, [-2, -1, 1, 2]);
      const firstX = den * xUnits;
      const secondX = -2 * firstX;
      const pairs = intBetween(rng, 2, 8);
      const pairChange = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const firstChange = -pairs * pairChange;
      const firstExpected = signedNum * xUnits;
      const secondExpected = -2 * firstExpected;
      const firstY = firstExpected + firstChange;
      const secondY = secondExpected + pairChange - firstChange;
      const secondChange = secondY - secondExpected;
      const answer = 2 * pairs + 1;
      return {
        parameters: { signedNum, den, firstX, firstY, secondX, secondY },
        stem: tex`좌표평면에서 점 $\mathrm{P}$가 원점에서 출발하여 다음 두 이동을 가, 나, 가, 나의 순서로 반복한다. 가에서 가로좌표와 세로좌표의 변화량은 각각 $${firstX}$, $${firstY}$이다. 나에서 가로좌표와 세로좌표의 변화량은 각각 $${secondX}$, $${secondY}$이다. 출발한 뒤 점 $\mathrm{P}$가 정비례 관계 $y=${rate}x$의 그래프 위에 처음으로 놓이는 것은 몇 번째 이동을 마친 직후인가?`,
        answer,
        distractors: [pairs, pairs + 1, 2 * pairs, 2 * pairs + 2],
        solution: tex`점 $\mathrm{P}$의 실제 세로좌표에서 같은 가로좌표에 대응하는 그래프의 세로좌표를 뺀 값을 차라고 하자. 이 차가 $0$일 때 점 $\mathrm{P}$는 그래프 위에 있다. 그래프가 원점을 지나므로 출발할 때의 차는 $0$이다.

가를 하면 그래프의 세로좌표는 $(${rate})\times(${firstX})=${firstExpected}$만큼 변하고, 실제 세로좌표는 $${firstY}$만큼 변한다. 따라서 차의 변화량은 $(${firstY})-(${firstExpected})=${firstChange}$이다. 나를 하면 그래프의 세로좌표는 $(${rate})\times(${secondX})=${secondExpected}$만큼 변하므로 차의 변화량은 $(${secondY})-(${secondExpected})=${secondChange}$이다. 가와 나를 한 번씩 하면 차가 $(${firstChange})+(${secondChange})=${pairChange}$만큼 변한다.

가와 나를 $k$번씩 마쳤다면 차는 $(${pairChange})k$이다. 차의 변화량은 $0$이 아니므로 양의 정수 $k$에서 이 값이 $0$이 되는 일은 없다. 이어 가를 한 번 더 하면 차는 $(${pairChange})k+(${firstChange})$이다. 이 차가 $0$이 되려면 $(${pairChange})k=${-firstChange}$이어야 하므로 $k=${pairs}$이다. 홀수 번째 이동 중에서 이때만 차가 $0$이므로 처음 그래프 위에 놓이는 때는 $2\times${pairs}+1=${answer}$번째 이동 직후이다.`,
      };
    },
    solve(stem, choices) {
      const [firstX, firstY, secondX, secondY] = readNumbers(
        stem,
        /변화량은 각각 \$(-?\d+)\$, \$(-?\d+)\$이다\. 나에서 .*변화량은 각각 \$(-?\d+)\$, \$(-?\d+)\$/,
      );
      const [, sign, numerator, denominator] =
        stem.match(/y=(-?)\\dfrac\{(\d+)\}\{(\d+)\}x/) ?? [];
      const num = Number(sign + numerator);
      const den = Number(denominator);
      let x = 0;
      let y = 0;
      for (let step = 1; step <= Math.max(...choices); step++) {
        x += step % 2 ? firstX : secondX;
        y += step % 2 ? firstY : secondY;
        if (den * y === num * x) return step;
      }
      return NaN;
    },
  }),
];
