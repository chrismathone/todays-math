import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "이차함수 y=ax^2+bx+c의 그래프";
const tex = String.raw;

export const M3_QUADRATIC_GRAPH_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "common-ordinates-in-two-sampling-windows",
    title: "서로 떨어진 두 구간의 그래프에서 공통 높이 세기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "같은 높이의 두 점으로 대칭축을 정하고, 한 구간을 그 축에 대하여 뒤집어 다른 구간과 겹치는 정수 입력을 센다.",
    make(rng) {
      const axis = intBetween(rng, 8, 24);
      const offset = intBetween(rng, 2, 7);
      const near = intBetween(rng, 1, 4);
      const nearGap = intBetween(rng, 2, 3);
      const farGap = intBetween(rng, 4, 5);
      const firstShared = near + nearGap;
      const lastShared = firstShared + intBetween(rng, 2, 5);
      const leftReachesAxis = pick(rng, [true, false]);
      const leftStart =
        axis - (leftReachesAxis ? lastShared : lastShared + farGap);
      const leftEnd = axis - (leftReachesAxis ? near : firstShared);
      const rightStart = axis + (leftReachesAxis ? firstShared : near);
      const rightEnd =
        axis + (leftReachesAxis ? lastShared + farGap : lastShared);
      const p = axis - offset;
      const q = axis + offset;
      const mirrorStart = 2 * axis - leftEnd;
      const mirrorEnd = 2 * axis - leftStart;
      const overlapStart = axis + firstShared;
      const overlapEnd = axis + lastShared;
      const answer = overlapEnd - overlapStart + 1;
      return {
        parameters: { p, q, leftStart, leftEnd, rightStart, rightEnd },
        stem: tex`이차함수 $f(x)=ax^2+bx+c$의 그래프에서 $f(${p})=f(${q})$이다. $${leftStart}\le x\le ${leftEnd}$인 정수 $x$에서의 $y$좌표를 한 목록에, $${rightStart}\le x\le ${rightEnd}$인 정수 $x$에서의 $y$좌표를 다른 목록에 적었다. 두 구간에서 공통으로 나타나는 서로 다른 $y$좌표는 몇 개인가?`,
        answer,
        distractors: [
          answer - 1,
          answer + 1,
          leftEnd - leftStart + 1,
          rightEnd - rightStart + 1,
        ],
        solution: tex`서로 다른 두 점 $(${p},f(${p}))$와 $(${q},f(${q}))$의 높이가 같으므로 두 점은 대칭축을 기준으로 서로 마주 본다. 대칭축은 $x=\dfrac{${p}+${q}}2=${axis}$이다. 이 포물선에서 한 높이에 있는 점은 많아야 두 개이고, 두 점이 있으면 그 $x$좌표의 합은 $2\times${axis}=${2 * axis}$이다.

첫 구간의 점에서 가로 좌표가 $x$이면 같은 높이의 맞은편 점의 가로 좌표는 $${2 * axis}-x$이다. $x=${leftStart}$의 맞은편은 $${mirrorEnd}$이고 $x=${leftEnd}$의 맞은편은 $${mirrorStart}$이다. 따라서 첫 구간의 점과 높이가 같은 오른쪽 점의 가로 좌표는 $${mirrorStart}$부터 $${mirrorEnd}$까지의 정수이다.

이 범위와 두 번째 구간 $${rightStart}\le x\le ${rightEnd}$에 모두 들어가는 정수는 $${overlapStart}$부터 $${overlapEnd}$까지이다. 축의 오른쪽에 있는 서로 다른 두 점의 높이는 서로 다르므로 이 정수의 개수가 곧 공통 높이의 개수이다. 따라서 $${overlapEnd}-${overlapStart}+1=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [p, q, leftStart, leftEnd, rightStart, rightEnd] = readNumbers(
        stem,
        /f\((-?\d+)\)=f\((-?\d+)\).*\$(-?\d+)\\le x\\le (-?\d+)\$.*\$(-?\d+)\\le x\\le (-?\d+)\$/,
      );
      if (p === q) return NaN;
      // Dividing f(x) by a and subtracting its constant preserves equalities.
      const normalized = (x: number) => x ** 2 - (p + q) * x;
      const leftHeights = new Set<number>();
      for (let x = leftStart; x <= leftEnd; x++) leftHeights.add(normalized(x));
      const shared = new Set<number>();
      for (let x = rightStart; x <= rightEnd; x++) {
        const height = normalized(x);
        if (leftHeights.has(height)) shared.add(height);
      }
      return shared.size;
    },
  }),
  nativeNumericChoice({
    key: "other-crossing-on-parallel-through-opposite-root",
    title: "한 절편을 지나는 직선과 평행한 직선의 다른 교점",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "절편으로 포물선의 인수와 두 평행선의 기울기를 구하고, 이미 아는 교점에 해당하는 공통인수를 이용하여 다른 교점을 결정한다.",
    make(rng) {
      const leftMagnitude = intBetween(rng, 2, 8);
      const leftRoot = -leftMagnitude;
      const rightRoot = intBetween(rng, 3, 10);
      const a = intBetween(rng, 1, 5);
      const yIntercept = -a * leftMagnitude * rightRoot;
      const slope = -a * rightRoot;
      const crossing = leftRoot - rightRoot;
      const answer = slope * (crossing - rightRoot);
      return {
        parameters: { leftRoot, rightRoot, yIntercept },
        stem: tex`이차함수 $f(x)=ax^2+bx+c$의 그래프의 두 $x$절편은 $${leftRoot}$, $${rightRoot}$이고 $y$절편은 $${yIntercept}$이다. 그래프의 음의 $x$절편에 해당하는 점과 $y$절편에 해당하는 점을 잇는 직선에 평행하게, 양의 $x$절편에 해당하는 점을 지나는 직선을 그었다. 이 직선과 $y=f(x)$의 그래프가 $x$축 밖에서 만나는 점의 $y$좌표를 구하시오.`,
        answer,
        distractors: [
          0,
          yIntercept,
          slope * (crossing - leftRoot),
          slope * crossing,
        ],
        solution: tex`두 $x$절편이 $${leftRoot}$와 $${rightRoot}$이므로 $f(x)=a(x+${leftMagnitude})(x-${rightRoot})$이다. $f(0)=${yIntercept}$이므로 $-${leftMagnitude * rightRoot}a=${yIntercept}$에서 $a=${a}$이다.

점 $(${leftRoot},0)$과 점 $(0,${yIntercept})$를 잇는 직선의 기울기는 $\dfrac{${yIntercept}-0}{0-(${leftRoot})}=${slope}$이다. 평행한 직선은 기울기가 같고 점 $(${rightRoot},0)$을 지나므로 그 식은 $y=${slope}(x-${rightRoot})$이다.

교점에서는 두 식의 $y$값이 같아서 $${a}(x+${leftMagnitude})(x-${rightRoot})=${slope}(x-${rightRoot})$이다. 우변을 좌변으로 옮기고 공통인수로 묶으면 $${a}(x-${rightRoot})(x+${leftMagnitude}+${rightRoot})=0$이다. $x=${rightRoot}$는 이미 주어진 교점이므로 다른 교점의 $x$좌표는 $-${leftMagnitude}-${rightRoot}=${crossing}$이다. 따라서 그 점의 $y$좌표는 $${slope}\bigl(${crossing}-${rightRoot}\bigr)=${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [left, right, height] = readNumbers(
        stem,
        /절편은 \$(-?\d+)\$, \$(-?\d+)\$이고 \$y\$절편은 \$(-?\d+)\$/,
      );
      if (left === 0 || right === 0 || left === right || height === 0)
        return NaN;
      // Recover the expanded coefficients, then test each offered ordinate.
      const slope = height / -left;
      const a = height / (left * right);
      const b = -a * (left + right);
      const matches = choices.filter((y) => {
        const x = right + y / slope;
        return x !== right && (a * x + b) * x + height === y;
      });
      return matches.length === 1 ? matches[0]! : NaN;
    },
  }),
];
