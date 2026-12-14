import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const codeDigits = Array.from({ length: 1 << 10 }, (_, mask) =>
  Array.from({ length: 10 }, (_, d) => d).filter((d) => mask & (1 << d)),
).filter(
  (digits) =>
    digits.length >= 6 &&
    digits.includes(0) &&
    digits.includes(5) &&
    digits.filter((d) => d % 2 === 0).length >= 3 &&
    digits.filter((d) => d % 2 === 1).length >= 3,
);

export const M2_PYTH_PROBABILITY_UPPER_MCQ = [
  nativeNumericChoice({
    key: "right-triangles-common-leg-two-square-differences",
    title: "직각변을 공유하는 두 삼각형의 나머지 변",
    grade: "중2",
    section: "피타고라스 정리",
    difficulty: "심화중",
    basis:
      "빗변 길이 합에서 둘째 빗변을 복원하고 공통 직각변을 써서 두 제곱식의 길이를 비교한다.",
    make(rng) {
      const k = intBetween(rng, 2, 18);
      return {
        parameters: { k },
        stem: `두 직각삼각형이 길이 $${15 * k}$인 직각변을 공유한다. 첫 번째 삼각형의 빗변은 $${17 * k}$이고, 두 삼각형의 빗변 길이의 합은 $${42 * k}$이다. 두 삼각형에서 공유하지 않는 직각변끼리 길이의 차를 구하면?`,
        answer: 12 * k,
        distractors: [8 * k, 20 * k, 28 * k, 42 * k],
        solution: `둘째 삼각형의 빗변은 $${42 * k}-${17 * k}=${25 * k}$이다. 두 삼각형의 공유하지 않는 직각변 길이의 제곱은 각각 $${17 * k}^2-${15 * k}^2=${(8 * k) ** 2}$와 $${25 * k}^2-${15 * k}^2=${(20 * k) ** 2}$이다. 양의 제곱근을 취하면 $${8 * k}$와 $${20 * k}$이므로 길이의 차는 $${12 * k}$이다.`,
      };
    },
    solve(stem) {
      const [leg, a, sum] = readNumbers(
        stem,
        /길이 \$(\d+)\$인 직각변.*빗변은 \$(\d+)\$이고.*길이의 합은 \$(\d+)\$/,
      );
      return Math.abs(
        Math.sqrt((sum - a) ** 2 - leg ** 2) - Math.sqrt(a * a - leg * leg),
      );
    },
  }),
  nativeNumericChoice({
    key: "box-space-diagonal-two-right-triangles",
    title: "직육면체의 밑면과 높이를 이어 공간 대각선 계산",
    grade: "중2",
    section: "피타고라스 정리의 활용",
    difficulty: "심화중",
    basis:
      "공간 대각선을 구하기 위해 밑면과 수직인 평면에 있는 두 직각삼각형을 차례로 찾는다.",
    make(rng) {
      const k = intBetween(rng, 2, 16);
      return {
        parameters: { k },
        stem: `가로, 세로, 높이가 각각 $${3 * k},${4 * k},${12 * k}$인 직육면체가 있다. 밑면의 한 꼭짓점과, 그 점에서 가장 멀리 있는 윗면의 꼭짓점을 잇는 선분의 길이는?`,
        answer: 13 * k,
        distractors: [5 * k, 12 * k, 17 * k, 19 * k],
        solution: `윗면의 그 꼭짓점 바로 아래 점은 밑면에서 처음 꼭짓점과 마주 본다. 따라서 밑면 위에서 두 점을 이은 길이는 $\\sqrt{${3 * k}^2+${4 * k}^2}=${5 * k}$이다. 이 밑면 대각선과 높이 $${12 * k}$가 만나 직각을 이루므로, 구하는 선분은 두 선분을 직각변으로 하는 삼각형의 빗변이다. 피타고라스 정리를 적용하면 $\\sqrt{${5 * k}^2+${12 * k}^2}=${13 * k}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = readNumbers(stem, /각각 \$(\d+),(\d+),(\d+)\$/);
      return Math.sqrt(a * a + b * b + c * c);
    },
  }),
  nativeNumericChoice({
    key: "four-digit-multiples-of-five-two-even",
    title: "두 짝수만 써서 만들 수 있는 네 자리 5의 배수",
    grade: "중2",
    section: "여러 가지 경우의 수",
    difficulty: "심화상",
    basis:
      "일의 자리가 0인지 5인지에 따라 남은 짝수 자리와 첫 자리 0 금지를 따로 적용한다.",
    make(rng) {
      const digits = pick(rng, codeDigits);
      const e = digits.filter((n) => n !== 0 && n % 2 === 0).length,
        o = digits.length - e - 1;
      const last0 = 3 * e * o * (o - 1);
      const zeroFirst = 2 * e * (o - 1);
      const last5 = 3 * (e + 1) * e * (o - 1) - zeroFirst;
      const all =
        (digits.length - 1) * (digits.length - 2) * (digits.length - 3) +
        (digits.length - 2) ** 2 * (digits.length - 3);
      return {
        parameters: { digits },
        stem: `숫자 $${digits.join(", ")}$ 중 서로 다른 네 개로 네 자리 자연수를 만든다. 짝수 숫자를 정확히 두 개 쓴 $5$의 배수는 몇 개인가? (단, $0$도 짝수이다.)`,
        answer: last0 + last5,
        distractors: [last0, last5, last0 + last5 + zeroFirst, all],
        solution: `일의 자리가 $0$이면 남은 세 자리에서 짝수를 한 개 더 골라야 한다. 그 자리는 $3$가지이고, 그 짝수는 $${e}$가지, 두 홀수는 순서대로 $${o}$가지와 $${o - 1}$가지이므로 $${last0}$개이다. 일의 자리가 $5$이면 남은 세 자리 중 두 곳에 짝수를 넣는다. 첫 자리에 $0$이 오는 경우까지 세면 $3\\times${e + 1}\\times${e}\\times${o - 1}$개이지만, 그중 첫 자리가 $0$인 $2\\times${e}\\times${o - 1}=${zeroFirst}$개를 빼야 하므로 $${last5}$개이다. 두 경우를 더하면 $${last0 + last5}$개이다.`,
      };
    },
    solve(stem) {
      const printed = stem.match(/숫자 \$([\d, ]+)\$/);
      if (!printed) return NaN;
      const digits = printed[1].split(", ").map(Number);
      let n = 0;
      for (const a of digits)
        for (const b of digits)
          for (const c of digits)
            for (const d of digits) {
              const z = [a, b, c, d];
              if (
                a !== 0 &&
                d % 5 === 0 &&
                new Set(z).size === 4 &&
                z.filter((v) => v % 2 === 0).length === 2
              )
                n++;
            }
      return n;
    },
  }),
  nativeNumericChoice({
    key: "same-color-probability-red-blue-swapped",
    title: "빨강과 파랑의 개수를 바꾼 두 실험에서 확률 비교",
    grade: "중2",
    section: "확률의 뜻과 성질",
    difficulty: "심화상",
    basis:
      "똑같이 일어날 수 있는 두 주머니의 짝에서 같은 색의 경우를 세고, 확률 차의 두 부호에 맞는 후보를 찾는다.",
    make(rng) {
      const k = intBetween(rng, 2, 6);
      const n = 3 * k + intBetween(rng, 3, 8);
      const a = intBetween(rng, 2, 7);
      return {
        parameters: { k, n, a },
        stem: `가와 나 두 주머니에서 각각 구슬 한 개를 무작위로 뽑는다. 처음에 가는 빨간 구슬 $${3 * a}$개와 파란 구슬 $${a}$개, 나는 두 색의 구슬이 합쳐서 $${2 * n}$개이다. 두 번째 실험에서는 가에 있는 빨간 구슬과 파란 구슬의 개수만 서로 맞바꿨다. 두 실험에서 같은 색 두 개를 뽑을 확률의 차의 절댓값이 $\\dfrac{${k}}{${2 * n}}$일 때, 나의 빨간 구슬 개수로 가능한 두 값의 차는?`,
        answer: 2 * k,
        distractors: [k, n - k, n + k, 2 * n],
        solution: `나의 빨간 구슬 수를 $x$라 하면 파란 구슬은 $${2 * n}-x$개이다. 첫 실험에서 같은 색이 나오는 경우의 수는 $${3 * a}x+${a}(${2 * n}-x)$이고, 둘째 실험에서는 $${a}x+${3 * a}(${2 * n}-x)$이다. 두 실험의 모든 경우는 각각 $${4 * a}\\times${2 * n}$가지이다. 따라서 확률 차의 절댓값은 $\\dfrac{|x-${n}|}{${2 * n}}$이다. 조건에서 $x$는 $${n - k}$ 또는 $${n + k}$이므로 두 값의 차는 $${2 * k}$이다.`,
      };
    },
    solve(stem) {
      const [red, blue, total, n, d] = readNumbers(
        stem,
        /빨간 구슬 \$(\d+)\$개와 파란 구슬 \$(\d+)\$개, 나는.*합쳐서 \$(\d+)\$개.*절댓값이 \$\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      const possible = [];
      for (let x = 0; x <= total; x++) {
        const first = red * x + blue * (total - x),
          second = blue * x + red * (total - x);
        if (Math.abs(first - second) * d === (red + blue) * total * n)
          possible.push(x);
      }
      return possible.length === 2 ? possible[1] - possible[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "draw-without-replacement-two-color-event",
    title: "되돌려 넣지 않고 뽑을 때 두 사건의 확률 합",
    grade: "중2",
    section: "확률의 계산",
    difficulty: "심화중",
    basis:
      "순서를 구별해 서로 다른 두 색을 뽑는 경우와 같은 색 두 개를 뽑는 경우를 따로 센다.",
    make(rng) {
      const g = intBetween(rng, 3, 7),
        r = intBetween(rng, 1, 9 - g),
        b = 10 - g - r;
      return {
        parameters: { g, r, b },
        stem: `상자에 빨간 공 $${r}$개, 파란 공 $${b}$개, 초록 공 $${g}$개가 있다. 공 한 개를 뽑아 되돌려 넣지 않고 다시 한 개를 뽑는다. 빨강과 파랑을 한 개씩 뽑거나 초록을 두 개 뽑을 확률이 $\\dfrac{k}{90}$일 때, $k$는?`,
        answer: 2 * r * b + g * (g - 1),
        distractors: [
          r * b + g * (g - 1),
          2 * r * b + g * g,
          2 * r * b + 2 * g * (g - 1),
          r * b,
        ],
        solution: `첫 공은 $10$가지, 둘째 공은 남은 $9$가지라 순서를 구별한 전체 경우는 $90$가지이다. 빨강 다음 파랑과 파랑 다음 빨강은 각각 $${r}\\times${b}$가지로 합이 $${2 * r * b}$가지이다. 초록 두 개는 처음 고른 공을 되돌려 넣지 않으므로 $${g}\\times${g - 1}=${g * (g - 1)}$가지이다. 두 사건은 겹치지 않아 확률은 $\\dfrac{${2 * r * b + g * (g - 1)}}{90}$이고 $k=${2 * r * b + g * (g - 1)}$이다.`,
      };
    },
    solve(stem) {
      const [r, b, g] = readNumbers(
        stem,
        /빨간 공 \$(\d+)\$개, 파란 공 \$(\d+)\$개, 초록 공 \$(\d+)\$개/,
      );
      const colors = [
        ...Array(r).fill(0),
        ...Array(b).fill(1),
        ...Array(g).fill(2),
      ];
      let count = 0;
      for (const [i, a] of colors.entries())
        for (const [j, b] of colors.entries())
          if (i !== j && (a + b === 1 || (a === 2 && b === 2))) count++;
      return count;
    },
  }),
];
