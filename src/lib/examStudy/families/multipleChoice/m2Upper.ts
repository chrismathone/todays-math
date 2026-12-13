import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_UPPER_MCQ = [
  nativeNumericChoice({
    key: "power-apparent-cancellation",
    title: "곱셈과 나눗셈을 거친 단항식의 지수 차",
    grade: "중2",
    section: "지수법칙",
    difficulty: "심화중",
    basis:
      "거듭제곱과 나눗셈을 모두 반영한 뒤 서로 다른 문자의 최종 지수를 비교해 매개변수를 역산한다.",
    make(rng) {
      const a = intBetween(rng, 4, 9);
      const b = intBetween(rng, 2, a - 1);
      const n = intBetween(rng, 2 * a + 1, 3 * a + 9);
      const delta = 2 * n + b - 2 * a;
      return {
        parameters: { a, b, delta },
        stem: `$(x^ny^{${a}})^2\\div(xy^2)^{${b}}$을 계산하면 $x$의 지수가 $y$의 지수보다 $${delta}$만큼 크다. 자연수 $n$의 값은? (단, $x,y$는 $0$이 아니다.)`,
        answer: n,
        distractors: [n - b, n + a, n + 2 * a, 2 * n],
        solution: `나누어지는 식의 두 지수는 각각 $2n$, $${2 * a}$이고, 나누는 식의 두 지수는 각각 $${b}$, $${2 * b}$이다. 같은 문자끼리 나누면 지수를 빼므로 결과에서 $x$의 지수는 $2n-${b}$이고 $y$의 지수는 $${2 * a - 2 * b}$이다. 따라서 $2n-${b}=${2 * a - 2 * b}+${delta}$이며, 이 식을 풀면 $n=${n}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, delta] = readNumbers(
        stem,
        /\(x\^ny\^\{(\d+)\}\)\^2\\div\(xy\^2\)\^\{(\d+)\}.*지수보다 \$(\d+)\$만큼 크다/,
      );
      const two = BigInt(2);
      const three = BigInt(3);
      const coefficient = (two * three ** two) ** BigInt(b);
      for (let n = 1; n <= delta + a + b; n++) {
        const numerator = (two ** BigInt(n) * three ** BigInt(a)) ** two;
        if (numerator % coefficient !== BigInt(0)) continue;
        if (
          numerator / coefficient ===
          two ** BigInt(delta) * (two * three) ** BigInt(2 * a - 2 * b)
        )
          return n;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "exclusive-divisibility-exponents",
    title: "두 거듭제곱 중 정확히 하나를 나누는 수",
    grade: "중2",
    section: "지수법칙",
    difficulty: "심화상",
    basis:
      "밑을 소인수로 바꾼 두 지수 조건에서 각 경우의 범위를 구한 뒤 공통 범위를 빼야 한다.",
    make(rng) {
      const d = intBetween(rng, 2, 7);
      const t = intBetween(rng, 3 * d + 2, 3 * d + 8);
      const total = t + d;
      return {
        parameters: { total, t },
        stem: `양의 정수 $a,b$가 $a+b=${total}$을 만족시킨다. $2^a3^b$가 $12^{${t}}$, $18^{${t}}$ 중 정확히 하나의 약수일 때, 가능한 순서쌍 $(a,b)$는 몇 개인가?`,
        answer: 2 * (d - 1),
        distractors: [d - 1, t, t - d + 1, total - 1],
        solution: `$12^{${t}}=2^{${2 * t}}3^{${t}}$, $18^{${t}}=2^{${t}}3^{${2 * t}}$이다. 각 지수는 $${total}-1<${2 * t}$이므로 $2$배로 큰 지수의 제한은 자동으로 만족한다. 첫 수만 나누려면 $b\\leq ${t}$이고 $a>${t}$여야 하며, 이때 $a$는 $${t + 1}$부터 $${total - 1}$까지 $${d - 1}$가지이다. 둘째 수만 나누는 경우는 $a,b$를 바꾼 것이므로 역시 $${d - 1}$가지이다. 두 경우는 겹치지 않아 모두 $${2 * (d - 1)}$가지이다.`,
      };
    },
    solve(stem) {
      const [total, u, v] = readNumbers(
        stem,
        /a\+b=(\d+)\$.*12\^\{(\d+)\}\$, \$18\^\{(\d+)\}\$ 중 정확히 하나/,
      );
      let count = 0;
      for (let a = 1; a < total; a++) {
        const divisor = BigInt(2) ** BigInt(a) * BigInt(3) ** BigInt(total - a);
        const divides12 = BigInt(12) ** BigInt(u) % divisor === BigInt(0);
        const divides18 = BigInt(18) ** BigInt(v) % divisor === BigInt(0);
        if (divides12 !== divides18) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "adjacent-line-slopes",
    title: "가로 간격이 다른 두 직선의 기울기로 높이 찾기",
    grade: "중2",
    section: "일차함수의 그래프와 기울기",
    difficulty: "심화중",
    basis:
      "두 기울기와 가로 간격을 각각 세로 증가량으로 바꾸고 전체 증가량에서 미지의 좌표를 구한다.",
    make(rng) {
      const a = intBetween(rng, -6, 11);
      const d = intBetween(rng, 2, 9);
      const s = intBetween(rng, 2, 7);
      return {
        parameters: { a, d, s },
        stem: `세 점 $\\mathrm{A}(0,${a})$, $\\mathrm{B}(${d},p)$, $\\mathrm{C}(${3 * d},${a + 4 * d * s})$가 있다. 직선 $\\overleftrightarrow{\\mathrm{AB}}$의 기울기가 직선 $\\overleftrightarrow{\\mathrm{BC}}$ 기울기의 $2$배일 때, $p$의 값은?`,
        answer: a + 2 * d * s,
        distractors: [a + d * s, a + 3 * d * s, a + 4 * d * s, a - 2 * d * s],
        solution: `직선 $\\overleftrightarrow{\\mathrm{BC}}$의 기울기를 $m$이라 하면, 직선 $\\overleftrightarrow{\\mathrm{AB}}$의 기울기는 $2m$이다. $\\mathrm{A}$에서 $\\mathrm{B}$까지 가로로 $${d}$만큼 움직일 때 $y$좌표는 $${2 * d}m$만큼 증가한다. $\\mathrm{B}$에서 $\\mathrm{C}$까지는 가로 간격이 $${2 * d}$이므로 역시 $y$좌표가 $${2 * d}m$만큼 증가한다. 두 구간의 세로 증가량이 같으므로 $p$는 $${a}$와 $${a + 4 * d * s}$의 평균인 $${a + 2 * d * s}$이다.`,
      };
    },
    solve(stem) {
      const [a, x, end, c] = readNumbers(
        stem,
        /\\mathrm\{A\}\(0,(-?\d+)\).+\\mathrm\{B\}\((\d+),p\).+\\mathrm\{C\}\((\d+),(-?\d+)\).*기울기의 \$2\$배/,
      );
      for (let p = a; p <= c; p++) {
        if ((p - a) * (end - x) === 2 * (c - p) * x) return p;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-integer-slopes",
    title: "두 직선의 기울기가 모두 정수가 되는 꼭짓점",
    grade: "중2",
    section: "일차함수의 그래프와 기울기",
    difficulty: "심화상",
    basis:
      "각 직선의 정수 기울기가 만드는 두 약수 조건을 구하고 교집합을 빠짐없이 센다.",
    make(rng) {
      const { h, width, both, left, either, one } = pick(
        rng,
        integerSlopeCases,
      );
      return {
        parameters: { h, width },
        stem: `세 점 $\\mathrm{A}(0,0)$, $\\mathrm{B}(${width},0)$, $\\mathrm{P}(p,${h})$가 있다. $p$는 $0$보다 크고 $${width}$보다 작은 정수이다. 직선 $\\overleftrightarrow{\\mathrm{AP}}$와 직선 $\\overleftrightarrow{\\mathrm{BP}}$의 기울기가 모두 정수가 되게 하는 $p$는 몇 개인가?`,
        answer: both.length,
        distractors: [left.length, either.length, one.length, width - 1],
        solution: `두 기울기는 $\\dfrac{${h}}p$와 $-\\dfrac{${h}}{${width}-p}$이다. 따라서 $p$와 $${width}-p$가 모두 $${h}$의 약수여야 한다. 먼저 $${width}$보다 작은 양의 약수 $${left.join(", ")}$를 $p$의 후보로 놓고, 각각에 대해 $${width}-p$도 약수인지 확인한다. 두 조건을 모두 만족하는 $p$는 $${both.join(", ")}$이므로 모두 $${both.length}$개이다.`,
      };
    },
    solve(stem) {
      const [width, h, upper] = readNumbers(
        stem,
        /\\mathrm\{B\}\((\d+),0\).+\\mathrm\{P\}\(p,(\d+)\).*작은 정수.*기울기가 모두 정수/,
      ).concat(readNumbers(stem, /크고 \$(\d+)\$보다 작은 정수/));
      if (width !== upper) return NaN;
      const divisors = Array.from({ length: h }, (_, i) => i + 1).filter(
        (x) => h % x === 0,
      );
      return divisors.filter((x) => divisors.includes(width - x)).length;
    },
  }),
  nativeNumericChoice({
    key: "isosceles-exterior-split",
    title: "이등변삼각형의 꼭짓각을 나눈 두 각과 외각",
    grade: "중2",
    section: "이등변삼각형의 성질",
    difficulty: "심화중",
    choiceUnit: "^\\circ",
    basis:
      "같은 밑각과 삼각형의 내각·외각 관계를 결합해 꼭짓각의 분할을 역산한다.",
    make(rng) {
      const k = intBetween(rng, 5, 20);
      return {
        parameters: { k },
        stem: `$\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$인 이등변삼각형 $\\mathrm{ABC}$가 있다. 점 $\\mathrm{D}$는 변 $\\overline{\\mathrm{BC}}$의 양 끝점 사이에 있고 $\\angle\\mathrm{BAD}$는 $\\angle\\mathrm{DAC}$의 $2$배이다. $\\angle\\mathrm{ADC}=${90 + k}^\\circ$일 때, $\\angle\\mathrm{ABC}$의 크기는?`,
        answer: 90 - 3 * k,
        distractors: [90 - k, 90 - 2 * k, 90 - 4 * k, 90 + k],
        solution: `$\\angle\\mathrm{DAC}=t^\\circ$라 하면 꼭짓각 $\\angle\\mathrm{BAC}=3t^\\circ$이다. 두 밑각이 같으므로 $\\angle\\mathrm{ABC}=(90-\\frac{3}{2}t)^\\circ$이다. $\\angle\\mathrm{ADC}$는 삼각형 $\\mathrm{ABD}$의 외각이어서 $\\angle\\mathrm{BAD}$와 $\\angle\\mathrm{ABD}$를 더한 $(90+\\frac{1}{2}t)^\\circ$이다. 따라서 $90+\\frac{1}{2}t=${90 + k}$에서 $t=${2 * k}$이고, $\\angle\\mathrm{ABC}=${90 - 3 * k}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [external] = readNumbers(
        stem,
        /\\angle\\mathrm\{ADC\}=(\d+)\^\\circ/,
      );
      const adcSupplement = 180 - external;
      for (let base = 1; base < 90; base++) {
        const bad = 180 - base - adcSupplement;
        const dac = 180 - base - external;
        if (dac > 0 && bad === 2 * dac) return base;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "three-possible-equal-sides",
    title: "어느 두 변이 같은지 나누어 이등변삼각형 만들기",
    grade: "중2",
    section: "이등변삼각형의 성질",
    difficulty: "심화상",
    basis:
      "같은 두 변의 세 가지 경우에서 후보를 만들고 양의 길이와 삼각형의 성립 조건을 확인한다.",
    make(rng) {
      const p = intBetween(rng, 2, 7);
      const q = 7 * p + 2 * intBetween(rng, 0, 7);
      const middle = (p + q) / 2;
      return {
        parameters: { p, q },
        stem: `자연수 $x$에 대하여 길이가 $x+${p}$, $2x$, $3x-${q}$인 세 선분이 이등변삼각형의 세 변이 된다. 가능한 $x$의 값을 모두 더하면?`,
        answer: middle + q,
        distractors: [p + middle + q, middle, q, p + q],
        solution: `$x+${p}=2x$이면 $x=${p}$인데, 이때 $3x-${q}=${3 * p - q}$여서 세 번째 길이가 양수가 아니다. $x+${p}=3x-${q}$이면 $x=${middle}$이다. 이때 같은 두 변의 길이 합 $${2 * (middle + p)}$이 나머지 변의 길이 $${2 * middle}$보다 크므로 삼각형이 된다. $2x=3x-${q}$이면 $x=${q}$이고, 같은 두 변의 길이 합 $${4 * q}$이 나머지 변의 길이 $${q + p}$보다 크므로 역시 삼각형이 된다. 따라서 가능한 값의 합은 $${middle}+${q}=${middle + q}$이다.`,
      };
    },
    solve(stem) {
      const [p, q] = readNumbers(
        stem,
        /길이가 \$x\+(\d+)\$, \$2x\$, \$3x-(\d+)\$/,
      );
      let sum = 0;
      for (let x = 1; x <= p + q; x++) {
        const sides = [x + p, 2 * x, 3 * x - q].sort((a, b) => a - b);
        if (
          sides[0] > 0 &&
          sides[0] + sides[1] > sides[2] &&
          new Set(sides).size <= 2
        )
          sum += x;
      }
      return sum;
    },
  }),
];

const integerSlopeCases = [12, 18, 24, 30, 36, 42, 48, 60, 72, 90].flatMap(
  (h) =>
    Array.from({ length: 24 }, (_, offset) => offset + 7).flatMap((width) => {
      const values = Array.from({ length: width - 1 }, (_, i) => i + 1);
      const left = values.filter((x) => h % x === 0);
      const both = left.filter((x) => left.includes(width - x));
      const either = values.filter(
        (x) => left.includes(x) || left.includes(width - x),
      );
      const one = either.filter((x) => !both.includes(x));
      if (
        both.length < 2 ||
        new Set([
          both.length,
          left.length,
          either.length,
          one.length,
          width - 1,
        ]).size !== 5
      )
        return [];
      return [{ h, width, both, left, either, one }];
    }),
);
