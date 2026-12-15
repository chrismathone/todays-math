import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "일차함수와 일차방정식";
const tex = String.raw;
const signed = (n: number) => (n < 0 ? `(${n})` : String(n));
const offset = (n: number) => (n < 0 ? String(n) : `+${n}`);
const integers = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i);
const total = (values: number[]) => values.reduce((sum, n) => sum + n, 0);

export const M2_ADVANCED_EQUATION_GRAPHS_MCQ = [
  nativeNumericChoice({
    key: "line-invariant-after-swapping-and-shifting-coordinates",
    title: "좌표를 바꾸고 옮겨도 같은 직선이 되는 계수 세기",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "원래 직선의 점을 바꾼 뒤에도 모든 입력에서 방정식을 만족시키는 계수를 찾고, 두 경우에 주어진 함숫값의 범위를 적용한다.",
    make(rng) {
      const shift = intBetween(rng, 2, 6);
      const input = intBetween(rng, 2, 6);
      const width = pick(rng, [3, 4, 6]);
      const position = pick(rng, [
        -1,
        0,
        Math.floor(width / 2),
        width,
        width + 1,
      ]);
      const observed = input - shift;
      const low = observed - position;
      const high = low + width;
      const increasingFits = low <= observed && observed <= high;
      const falling = width + 1;
      const answer = falling + Number(increasingFits);
      const verdict = increasingFits
        ? tex`$${low}\le ${observed}\le ${high}$이므로 $(a,b)=(-1,-${shift})$도 가능하다.`
        : `$${observed}$은 주어진 범위 밖에 있으므로 이 경우는 제외한다.`;
      const wrong = [
        falling,
        falling + 1,
        7 * falling,
        2 * falling,
        falling - 1,
      ].filter((value) => value !== answer);
      return {
        parameters: { shift, input, low, high },
        stem: tex`정수 $a,b$에 대하여 $-3\le a\le 3$이다. 일차방정식 $ax+y=b$의 그래프 위의 점 $(x,y)$를 $(y+${shift},x-${shift})$로 바꾸면, 어느 점에서 시작하든 바꾼 점도 같은 그래프 위에 있다. 이 그래프에서 $x=${input}$인 점의 $y$좌표가 $${low}$ 이상 $${high}$ 이하일 때, 가능한 순서쌍 $(a,b)$는 몇 개인가?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`방정식 $ax+y=b$를 $y=-ax+b$로 정리한다. 바꾼 점도 방정식을 만족하므로 $a(y+${shift})+(x-${shift})=b$이다. 여기에 $y=-ax+b$를 대입하면 $(1-a^2)x+(a-1)(b+${shift})=0$을 얻는다.

어느 실수 $x$에서도 이 등식이 성립해야 한다. $x=0$을 넣으면 $(a-1)(b+${shift})=0$이고, $x=1$을 넣으면 상수항이 이미 $0$이므로 $1-a^2=0$이다. 따라서 $a=1$이면 $b$에 제한이 없고, $a=-1$이면 $b=-${shift}$이다. 두 경우는 모두 대입한 식의 두 항이 $0$이므로 바뀐 점이 항상 원래 직선 위에 놓인다.

$a=1$이면 $y=-x+b$이므로 $x=${input}$에서 $${low}\le b-${input}\le ${high}$이다. 각 항에 $${input}$만큼 더하면 $${low + input}\le b\le ${high + input}$이어서 정수 $b$는 $${high + input}-${signed(low + input)}+1=${falling}$개이다. $a=-1$이면 $y=x-${shift}$이므로 $x=${input}$에서 $y=${input}-${shift}=${observed}$이다. ${verdict} 따라서 가능한 순서쌍은 모두 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [shift, reverseShift, input, low, high] = readNumbers(
        stem,
        /\(y\+(\d+),x-(\d+)\).*x=(\d+)\$인 점의 \$y\$좌표가 \$(-?\d+)\$ 이상 \$(-?\d+)\$/,
      );
      let count = 0;
      for (let a = -3; a <= 3; a++) {
        for (let y = low; y <= high; y++) {
          const b = a * input + y;
          // A linear identity holds precisely when two distinct inputs agree.
          if (
            [input, input + 1].every(
              (x) => a * (b - a * x + shift) + x - reverseShift === b,
            )
          )
            count++;
        }
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "integer-line-solutions-in-absolute-difference-bands",
    title: "좌표 차가 두 구간에 놓이는 정수점의 가로 좌표 합",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "직선 위의 정수 좌표를 좌표의 차 하나로 나타내고, 절댓값이 주는 양쪽 범위와 좌표 합의 상한을 함께 적용한다.",
    make(rng) {
      const q = intBetween(rng, 2, 4);
      const c = pick(rng, [-5, -3, 2, 5, 8]);
      const center = pick(rng, [3, 5]);
      const inner = intBetween(rng, 2, 3);
      const outer = inner + intBetween(rng, 2, 3);
      const cutoff = center + inner + intBetween(rng, -1, 1);
      const factor = 2 * q + 1;
      const remainder = pick(rng, [0, q]);
      const limit = 2 * c + factor * cutoff + remainder;
      const left = integers(center - outer, center - inner);
      const right = integers(center + inner, cutoff);
      const values = [...left, ...right].map((d) => c + q * d);
      const answer = total(values);
      const unboundedBySum = total(
        [...left, ...integers(center + inner, center + outer)].map(
          (d) => c + q * d,
        ),
      );
      const filledGap = total(
        integers(center - outer, cutoff).map((d) => c + q * d),
      );
      const wrong = [
        ...new Set([
          unboundedBySum,
          filledGap,
          total(right.map((d) => c + q * d)),
          total(left.map((d) => c + q * d)),
          answer - 1,
          answer + 1,
          answer + 2,
          answer + 3,
        ]),
      ].filter((value) => value !== answer);
      const rightRange =
        right.length === 0
          ? `$${cutoff}<${center + inner}$이므로 오른쪽 범위에서는 가능한 $d$가 없다.`
          : right.length === 1
            ? `오른쪽 범위에서 $d$는 $${cutoff}$ 하나이다.`
            : tex`오른쪽 범위에서는 $${center + inner}\le d\le ${cutoff}$가 남는다.`;
      const boundReason =
        remainder === 0
          ? tex`$${limit - 2 * c}=${factor}\times ${cutoff}$이므로 $d\le ${cutoff}$이다.`
          : tex`$${limit - 2 * c}=${factor}\times ${cutoff}+${remainder}$이고 $0<${remainder}<${factor}$이므로 정수 $d$는 $${cutoff}$ 이하이다.`;
      return {
        parameters: { q, c, center, inner, outer, limit },
        stem: tex`일차방정식 $${q + 1}x-${q}y=${c}$의 그래프 위에 있고 두 좌표가 모두 정수인 점 $(x,y)$ 중에서 $${inner}\le |y-x-${center}|\le ${outer}$이고 $x+y\le ${limit}$인 점을 고른다. 고른 점의 $x$좌표를 모두 더한 값은?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`방정식을 $x-${q}(y-x)=${c}$로 고치고 두 정수 좌표의 차를 $d=y-x$라 하면 $x=${c}+${q}d$, $y=x+d=${c}+${q + 1}d$이다. 반대로 정수 $d$마다 이 두 좌표는 정수이고 원래 방정식을 만족한다. 따라서 조건을 만족하는 정수 $d$마다 점이 하나씩 정해진다.

절댓값 조건 $${inner}\le |d-${center}|\le ${outer}$에서 $-${outer}\le d-${center}\le-${inner}$ 또는 $${inner}\le d-${center}\le ${outer}$이다. 따라서 $${center - outer}\le d\le ${center - inner}$ 또는 $${center + inner}\le d\le ${center + outer}$이다. 좌표의 합은 $x+y=${factor}d${offset(2 * c)}$이므로 상한 조건을 정리하면 $${factor}d\le ${limit}-${signed(2 * c)}=${limit - 2 * c}$이다. ${boundReason}

왼쪽 범위 $${center - outer}\le d\le ${center - inner}$는 모두 남는다. ${rightRange} 남은 정수 $d$들을 $x=${c}+${q}d$에 넣으면 $x$좌표는 $${values.join(", ")}$이다. 따라서 그 합은 $${values[0]}${values
          .slice(1)
          .map((n) => "+" + signed(n))
          .join("")}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [p, q, c, inner, center, outer, limit] = readNumbers(
        stem,
        /\$(\d+)x-(\d+)y=(-?\d+)\$.*\$(\d+)\\le \|y-x-(\d+)\|\\le (\d+)\$.*\$x\+y\\le (-?\d+)\$/,
      );
      const minX = Math.ceil((c + q * (center - outer)) / (p - q));
      const maxX = Math.floor((q * limit + c) / (p + q));
      let sum = 0;
      for (let x = minX; x <= maxX; x++) {
        const y = (p * x - c) / q;
        if (!Number.isInteger(y)) continue;
        const gap = Math.abs(y - x - center);
        if (inner <= gap && gap <= outer) sum += x;
      }
      return sum;
    },
  }),
];
