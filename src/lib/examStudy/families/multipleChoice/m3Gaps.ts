import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M3_GAP_MCQ = [
  nativeNumericChoice({
    key: "product-middle-coefficient",
    title: "두 일차식의 곱에서 일차항의 계수",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "기본",
    basis: "두 곱에서 일차항을 만드는 교차 곱을 찾아 부호를 반영한다.",
    make(rng) {
      const a = intBetween(rng, 5, 14);
      const b = intBetween(rng, 2, 6);
      const c = a * b + intBetween(rng, 2, Math.min(11, a * b - 1));
      return {
        parameters: { a, b, c },
        stem: `$(${a}x-${c})(x+${b})$를 전개했을 때 $x$의 계수는?`,
        answer: a * b - c,
        distractors: [a * b + c, c - a * b, a * b, -c],
        solution: `일차항은 첫 번째 괄호의 $${a}x$와 두 번째 괄호의 $${b}$를 곱한 항, 그리고 첫 번째 괄호의 $-${c}$와 두 번째 괄호의 $x$를 곱한 항에서 나온다. 두 항은 $${a * b}x$와 $-${c}x$이므로 합치면 $${a * b - c}x$이다. 따라서 $x$의 계수는 $${a * b - c}$이다.`,
      };
    },
    solve(stem) {
      const [a, c, b] = readNumbers(stem, /\((\d+)x-(\d+)\)\(x\+(\d+)\)/);
      const at = (x: number) => (a * x - c) * (x + b);
      return (at(1) - at(-1)) / 2;
    },
  }),
  nativeNumericChoice({
    key: "square-difference-factor-completion",
    title: "제곱수의 차를 인수분해하여 빈 수 복원",
    grade: "중3",
    section: "인수분해의 응용",
    difficulty: "기본",
    basis: "제곱의 차를 두 정수의 곱으로 바꾸고 알려진 인수를 이용한다.",
    make(rng) {
      const b = intBetween(rng, 2, 9);
      const a = b + intBetween(rng, 10, 30);
      return {
        parameters: { a, b },
        stem: `$${a}^2-${b}^2$를 인수분해한 뒤 $${a - b}$와 어떤 자연수의 곱으로 나타냈다. 그 자연수는?`,
        answer: a + b,
        distractors: [a - b, a, b, 2 * a],
        solution: `제곱의 차는 $A^2-B^2=(A-B)(A+B)$로 인수분해할 수 있다. 두 수를 대입하면 $${a}^2-${b}^2=(${a}-${b})(${a}+${b})$이다. 첫째 인수가 $${a - b}$이므로 구하려는 자연수는 둘째 인수인 $${a + b}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, factor] = readNumbers(
        stem,
        /\$(\d+)\^2-(\d+)\^2\$.*\$(\d+)\$와 어떤 자연수/,
      );
      return (a ** 2 - b ** 2) / factor;
    },
  }),
  nativeNumericChoice({
    key: "quadratic-ends-from-range",
    title: "최댓값과 꼭짓점 위치로 구간의 끝점 복원",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화중",
    basis:
      "같은 함수값을 주는 두 후보 중 구간과 큰 함수값의 조건을 함께 만족하는 끝점을 판별한다.",
    make(rng) {
      const h = intBetween(rng, 2, 9);
      const k = intBetween(rng, 1, 12);
      const length = intBetween(rng, 2, 6);
      const far = intBetween(rng, h + length + 1, h + length + 8);
      const a = intBetween(rng, 2, 5);
      return {
        parameters: { h, k, length, far, a },
        stem: `이차함수 $y=${a}(x-${h})^2+${k}$에서 $${h - length}\\leq x\\leq t$이고 $t$는 $${h}$보다 크다. 이 구간의 최댓값이 $${a * far ** 2 + k}$일 때, $t$는?`,
        answer: h + far,
        distractors: [h - far, far, h + length, h + 2 * far],
        solution: `위로 열린 포물선에서 함수값은 꼭짓점의 $x$좌표 $${h}$로부터 멀어질수록 커진다. 왼쪽 끝점과 꼭짓점의 거리는 $${length}$이므로 왼쪽 끝점의 함수값은 $${a * length ** 2 + k}$이다. 이 값이 주어진 최댓값보다 작으므로 오른쪽 끝점 $t$에서 최댓값을 얻는다. 따라서 $(t-${h})^2=${far ** 2}$이고, $t>${h}$이므로 $t=${h}+${far}=${h + far}$이다.`,
      };
    },
    solve(stem) {
      const [a, h, k, left, bound, max] = readNumbers(
        stem,
        /\$(?:y)=(\d+)\(x-(\d+)\)\^2\+(\d+)\$에서 \$(-?\d+)\\leq x\\leq t\$이고 \$t\$는 \$(\d+)\$보다 크다.*최댓값이 \$(\d+)\$/,
      );
      const f = (x: number) => a * (x - h) ** 2 + k;
      for (let t = bound + 1; t <= h + max; t++) {
        if (Math.max(f(left), f(t)) === max) return t;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "quadratic-spread-two-windows",
    title: "정해진 최댓값과 최솟값의 차를 만족하는 꼭짓점",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화상",
    basis:
      "꼭짓점이 구간의 안이나 밖인 경우에 최솟값이 달라짐을 반영하여 정수 해를 합쳐 센다.",
    make(rng) {
      const j = intBetween(rng, 2, 5);
      const t = intBetween(rng, j, j + 6);
      const L = intBetween(rng, 2 * j + 3, 2 * j + 15);
      const lower = (L - j) ** 2;
      const upper = L ** 2 + 2 * L * t;
      return {
        parameters: { L, lower, upper },
        stem: `정수 $h$에 대하여 이차함수 $y=(x-h)^2$를 $0\\leq x\\leq ${L}$에서 생각한다. 이 구간에서 최댓값과 최솟값의 차가 $${lower}$ 이상 $${upper}$ 이하인 $h$는 몇 개인가?`,
        answer: 2 * (t + j + 1),
        distractors: [t + j + 1, 2 * (t + 1), 2 * (t + j), L + 2 * t + 1],
        solution: `$0\\leq h\\leq ${L}$이면 최솟값은 $0$이고, 최댓값은 두 끝점 중 꼭짓점에서 더 먼 끝점의 함수값이다. 최댓값은 항상 $${L ** 2}$ 이하이므로, 먼 쪽 끝점까지의 거리가 $${L - j}$ 이상인 $h\\leq ${j}$ 또는 $h\\geq ${L - j}$를 고른다. $h<0$이면 차는 $(${L}-h)^2-h^2=${L ** 2}-${2 * L}h$이므로 $h\\geq -${t}$여야 하고, $h>${L}$이면 좌우 대칭으로 $h\\leq ${L + t}$여야 한다. 따라서 $h$는 $${-t}$부터 $${j}$까지, 또는 $${L - j}$부터 $${L + t}$까지이고, 두 범위에 각각 $${t + j + 1}$개가 있어 모두 $${2 * (t + j + 1)}$개이다.`,
      };
    },
    solve(stem) {
      const [L, lower, upper] = readNumbers(
        stem,
        /0\\leq x\\leq (\d+)\$.*차가 \$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      let count = 0;
      const extent = Math.ceil(upper / (2 * L));
      for (let h = -extent; h <= L + extent; h++) {
        const heights = Array.from({ length: L + 1 }, (_, x) => (x - h) ** 2);
        const spread = Math.max(...heights) - Math.min(...heights);
        if (lower <= spread && spread <= upper) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "parallel-chords-radius",
    title: "평행한 두 현의 길이와 간격으로 반지름 역산",
    grade: "중3",
    section: "원과 현",
    difficulty: "심화중",
    basis:
      "두 현의 절반과 중심거리를 연결하고 제곱의 차를 이용해 반지름을 역산한다.",
    make(rng) {
      const k = intBetween(rng, 2, 19);
      return {
        parameters: { k },
        stem: `중심이 $\\mathrm{O}$인 원에 평행한 현 $\\overline{\\mathrm{AB}}$, $\\overline{\\mathrm{CD}}$가 있다. 중심 $\\mathrm{O}$를 지나며 두 현에 평행한 직선을 그었더니 두 현이 모두 그 직선의 같은 쪽에 놓였다. $\\overline{\\mathrm{AB}}=${6 * k}$, $\\overline{\\mathrm{CD}}=${8 * k}$이고 두 현 사이의 거리가 $${k}$일 때, 원의 반지름은?`,
        answer: 5 * k,
        distractors: [3 * k, 4 * k, 6 * k, 7 * k],
        solution: `중심에서 현에 내린 수선의 발은 그 현의 중점이다. 짧은 현까지의 거리를 $u$, 긴 현까지의 거리를 $v$라 하면, 두 현이 중심의 같은 쪽에 있으므로 $u-v=${k}$이다. 두 직각삼각형의 빗변이 모두 반지름이므로 $u^2+${3 * k}^2=v^2+${4 * k}^2$이다. 따라서 $(u-v)(u+v)=${7 * k ** 2}$이고 $u+v=${7 * k}$이다. 두 식에서 $u=${4 * k}$를 얻고, 반지름은 $\\sqrt{${4 * k}^2+${3 * k}^2}=${5 * k}$이다.`,
      };
    },
    solve(stem) {
      const [first, second, gap] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{CD\}\}=(\d+)\$이고 두 현 사이의 거리가 \$(\d+)\$/,
      );
      const left = first / 2;
      const right = second / 2;
      for (let radius = right + 1; radius <= right * right; radius++) {
        const a = Math.sqrt(radius * radius - left * left);
        const b = Math.sqrt(radius * radius - right * right);
        if (Math.abs(a - b - gap) < 1e-9) return radius;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "integer-chord-spectrum",
    title: "중심거리 제한에서 가능한 정수 현 길이",
    grade: "중3",
    section: "원과 현",
    difficulty: "심화상",
    basis:
      "거리의 범위로 후보를 먼저 거르고, 수선이 현을 이등분한다는 성질로 정수 길이가 되는 경우만 남긴다.",
    make(rng) {
      const radius = pick(rng, [65, 85, 125, 130, 145, 185, 221, 325]);
      const pairs: { distance: number; half: number }[] = [];
      for (let distance = 1; distance < radius; distance++) {
        const square = radius * radius - distance * distance;
        const half = Math.floor(Math.sqrt(square));
        if (half * half === square) pairs.push({ distance, half });
      }
      const offset = intBetween(rng, 0, pairs.length - 5);
      const [outside, first, second, third, upper] = pairs.slice(
        offset,
        offset + 5,
      );
      const invalid = Array.from(
        { length: upper.distance - first.distance },
        (_, i) => first.distance + i,
      ).find((value) => !pairs.some(({ distance }) => distance === value))!;
      const distances = [
        outside.distance,
        first.distance,
        second.distance,
        third.distance,
        upper.distance,
        invalid,
      ].sort((a, b) => a - b);
      const answer = 2 * (first.half + second.half + third.half);
      return {
        parameters: {
          radius,
          low: first.distance,
          high: upper.distance,
          distances,
        },
        stem: `반지름이 $${radius}$인 원에서 중심으로부터의 거리가 $${first.distance}$ 이상 $${upper.distance}$ 미만인 현을 생각한다. 중심에서 현까지의 거리의 후보는 $${distances.join(", ")}$이다. 이 중 현의 길이의 절반이 자연수가 되는 경우를 모두 골라, 그 현의 길이를 더한 값은?`,
        answer,
        distractors: [
          answer + 2 * upper.half,
          answer - 2 * first.half,
          answer / 2,
          answer + 2 * outside.half,
        ],
        solution: `중심을 $\\mathrm{O}$, 현의 한 끝점을 $\\mathrm{A}$, 중심에서 현에 내린 수선의 발을 $\\mathrm{M}$이라 하자. $\\overline{\\mathrm{AM}}$은 현의 길이의 절반이다. $\\overline{\\mathrm{OM}}=d$, $\\overline{\\mathrm{AM}}=m$이라 하면 $m^2+d^2=${radius}^2$이다. 거리의 범위를 적용하면 $d$는 $${distances.filter((d) => first.distance <= d && d < upper.distance).join(", ")}$ 중 하나이다. 각각에 대해 $${radius}^2-d^2$을 구하면 $d=${first.distance},${second.distance},${third.distance}$에서만 $m$이 자연수가 되고, 그 값은 차례로 $${first.half},${second.half},${third.half}$이다. $d=${invalid}$일 때는 $${radius ** 2 - invalid ** 2}$이 완전제곱수가 아니다. 따라서 현의 길이의 합은 $2(${first.half}+${second.half}+${third.half})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [radius, lower, upper] = readNumbers(
        stem,
        /반지름이 \$(\d+)\$인 원에서.*거리가 \$(\d+)\$ 이상 \$(\d+)\$ 미만/,
      );
      const readings = stem.match(/거리의 후보는 \$([\d, ]+)\$/);
      if (!readings) return NaN;
      const candidates = readings[1].split(", ").map(Number);
      let sum = 0;
      for (let half = 1; half < radius; half++) {
        const distance = Math.sqrt(radius ** 2 - half ** 2);
        if (
          candidates.includes(distance) &&
          lower <= distance &&
          distance < upper
        )
          sum += 2 * half;
      }
      return sum;
    },
  }),
];
