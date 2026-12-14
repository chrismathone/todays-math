import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const factorCases = [
  60, 72, 84, 90, 96, 120, 144, 168, 180, 192, 210, 216, 240, 252, 280, 300,
].flatMap((product) =>
  [3, 4, 5, 6].flatMap((lower) => {
    const pairs: [number, number][] = [];
    const excluded: [number, number][] = [];
    for (let a = lower; a * a < product; a++) {
      if (product % a !== 0) continue;
      const b = product / a;
      (a % 2 === b % 2 ? excluded : pairs).push([a, b]);
    }
    const add = (index: number) =>
      pairs.reduce((sum, pair) => sum + pair[index], 0);
    const answer = add(0) + add(1);
    const wrong = [
      add(0),
      add(1),
      answer + excluded.reduce((sum, [a, b]) => sum + a + b, 0),
      answer +
        Array.from({ length: lower - 1 }, (_, i) => i + 1)
          .filter((a) => product % a === 0 && a % 2 !== (product / a) % 2)
          .reduce((sum, a) => sum + a + product / a, 0),
    ];
    return pairs.length > 1 && new Set([answer, ...wrong]).size === 5
      ? [{ product, lower, pairs, answer, wrong }]
      : [];
  }),
);

export const M3_QUADRATICS_MCQ = [
  nativeNumericChoice({
    key: "parity-constrained-integer-roots",
    title: "두 정수 해의 곱과 홀짝 조건으로 계수 후보 합산",
    grade: "중3",
    section: "이차방정식의 풀이",
    difficulty: "심화상",
    basis:
      "인수분해에서 얻은 약수 짝에 해의 하한과 홀짝 조건을 적용하여 여러 계수 후보를 누락 없이 계산한다.",
    make(rng) {
      const { product, lower, pairs, answer, wrong } = pick(rng, factorCases);
      return {
        parameters: { product, lower },
        stem: `이차방정식 $x^2-kx+${product}=0$이 서로 다른 두 정수 해를 갖는다. 두 해가 모두 $${lower}$ 이상이고, 그중 정확히 하나만 홀수이다. 조건을 만족하는 $k$의 값을 모두 더하면?`,
        answer,
        distractors: [wrong[0], wrong[1], wrong[2], wrong[3]],
        solution: `작은 해를 $a$, 큰 해를 $b$라 하면 $(x-a)(x-b)=x^2-(a+b)x+ab$에서 $ab=${product}$이고 $k=a+b$이다. 작은 쪽 해는 $${lower}$ 이상이고 $a<b$이므로, 이 범위에서 $${product}$의 약수 $a$를 찾고 $b=${product}/a$를 짝짓는다. 둘의 홀짝이 다른 경우만 남기면 $${pairs.map(([a, b]) => "(" + a + "," + b + ")").join(", ")}$이다. 각 쌍의 합을 더하면 $${pairs.map(([a, b]) => a + b).join("+")}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [product, lower] = readNumbers(
        stem,
        /x\^2-kx\+(\d+)=0.*모두 \$(\d+)\$ 이상/,
      );
      let result = 0;
      for (let k = lower * 2 + 1; k <= product + 1; k++) {
        const D = k * k - 4 * product;
        if (D <= 0 || !Number.isInteger(Math.sqrt(D))) continue;
        const a = (k - Math.sqrt(D)) / 2;
        const b = k - a;
        if (a >= lower && Number.isInteger(a) && a % 2 !== b % 2) result += k;
      }
      return result;
    },
  }),
  nativeNumericChoice({
    key: "quadratic-formula-root-gap",
    title: "두 근의 거리로 이차방정식의 상수항 구하기",
    grade: "중3",
    section: "이차방정식의 근의 공식과 응용",
    difficulty: "심화중",
    basis:
      "근의 공식에서 공통 부분이 차에서 없어지는 것을 이용해 판별식 조건을 역산한다.",
    make(rng) {
      const a = intBetween(rng, 2, 6);
      const m = intBetween(rng, 8, 16);
      const d = pick(rng, [2, 3, 5, 6, 7]);
      return {
        parameters: { a, m, d },
        stem: `이차방정식 $${a}x^2-${2 * a * m}x+c=0$의 서로 다른 두 실근의 차의 절댓값이 $2\\sqrt{${d}}$이다. $c$의 값은?`,
        answer: a * (m * m - d),
        distractors: [
          a * (m * m + d),
          a * m * m - d,
          a * (m * m - 4 * d),
          m * m - d,
        ],
        solution: `근의 공식에서 두 근을 빼면 $-b$에 해당하는 부분은 없어져 차의 절댓값은 $\\dfrac{\\sqrt{${(2 * a * m) ** 2}-${4 * a}c}}{${a}}$이다. 이 값이 $2\\sqrt{${d}}$이므로 양변에 $${a}$를 곱한 뒤 제곱하여 $${(2 * a * m) ** 2}-${4 * a}c=${4 * a * a * d}$를 얻는다. 따라서 $c=${a * (m * m - d)}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, d] = readNumbers(
        stem,
        /\$(\d+)x\^2-(\d+)x\+c=0.*값이 \$2\\sqrt\{(\d+)\}/,
      );
      const center = b / (2 * a);
      const r1 = center + Math.sqrt(d);
      const r2 = center - Math.sqrt(d);
      return Math.round(a * r1 * r2);
    },
  }),
  nativeNumericChoice({
    key: "rectangle-change-original-perimeter",
    title: "변을 서로 다르게 바꾼 직사각형에서 원래 둘레 복원",
    grade: "중3",
    section: "이차방정식의 활용",
    difficulty: "심화중",
    basis:
      "새 도형의 두 길이를 같은 미지수로 표현하고 넓이 조건의 두 해 중 실제 길이에 맞는 값을 고른다.",
    make(rng) {
      const change = intBetween(rng, 2, 7);
      const gap = 2 * intBetween(rng, 1, 4) + 1;
      const w = intBetween(rng, 2 * change + gap + 4, 2 * change + gap + 14);
      const area = (w - change) * (w + gap + change);
      return {
        parameters: { gap, change, area },
        stem: `가로가 세로보다 $${gap}\\,\\mathrm{cm}$ 긴 직사각형에서, 가로는 $${change}\\,\\mathrm{cm}$ 늘리고 세로는 $${change}\\,\\mathrm{cm}$ 줄였다. 바꾼 직사각형의 넓이가 $${area}\\,\\mathrm{cm}^2$일 때, 원래 직사각형의 둘레는 몇 $\\mathrm{cm}$인가?`,
        answer: 4 * w + 2 * gap,
        distractors: [
          2 * w + gap,
          4 * w + 2 * gap - 4 * change,
          4 * w + 2 * gap + 4 * change,
          4 * w + 4 * gap,
        ],
        solution: `바꾼 직사각형의 세로를 $t\\,\\mathrm{cm}$라 하면, 가로는 세로보다 $${gap + 2 * change}\\,\\mathrm{cm}$ 길다. 넓이 조건은 $t(t+${gap + 2 * change})=${area}$이다. 정리하고 인수분해하면 $(t-${w - change})(t+${w + gap + change})=0$이다. 길이는 양수이므로 $t=${w - change}$이다. 원래 세로는 $${w}\\,\\mathrm{cm}$, 가로는 $${w + gap}\\,\\mathrm{cm}$이므로 둘레는 $2(${w}+${w + gap})=${4 * w + 2 * gap}\\,\\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [gap, plus, minus, area] = readNumbers(
        stem,
        /세로보다 \$(\d+)\\,\\mathrm\{cm\}\$ 긴.*가로는 \$(\d+)\\,\\mathrm\{cm\}\$ 늘리고 세로는 \$(\d+)\\,\\mathrm\{cm\}\$ 줄였다.*넓이가 \$(\d+)\\,\\mathrm\{cm\}\^2/,
      );
      for (let w = minus + 1; w <= area; w++) {
        if ((w - minus) * (w + gap + plus) === area) return 4 * w + 2 * gap;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "horizontal-segments-crossing-counts",
    title: "두 수평선에서 만나는 점의 개수가 서로 다른 포물선",
    grade: "중3",
    section: "이차함수와 그래프",
    difficulty: "심화상",
    basis:
      "대칭인 교점의 위치를 읽고, 서로 다른 두 높이에서 교점 개수 조건이 동시에 성립하는 두 범위를 구한다.",
    make(rng) {
      const b = intBetween(rng, 2, 7);
      const a = b + intBetween(rng, 3, 7);
      const L = intBetween(rng, 2 * a + 3, 2 * a + 13);
      const k = intBetween(rng, 2, 10);
      return {
        parameters: { a, b, L, k },
        stem: `정수 $h$가 $0\\leq h\\leq ${L}$을 만족시킨다. 포물선 $y=(x-h)^2+${k}$의 $0\\leq x\\leq ${L}$인 부분이 수평선 $y=${k + a * a}$와는 한 점에서, 수평선 $y=${k + b * b}$와는 두 점에서 만난다. 가능한 $h$는 몇 개인가?`,
        answer: 2 * (a - b),
        distractors: [a - b, 2 * (a - b) + 2, 2 * (a - b) - 2, 2 * a],
        solution: `높이가 $${k + a * a}$인 곳에서는 $x=h\\pm ${a}$이고, 높이가 $${k + b * b}$인 곳에서는 $x=h\\pm ${b}$이다. 첫 높이에서 한 점만 구간 안에 놓이는 때는 $h<${a}$이거나 $h>${L - a}$일 때이다. 둘째 높이에서 두 점 모두 구간 안에 놓이려면 $${b}\\leq h\\leq ${L - b}$여야 한다. 따라서 정수 $h$는 $${b}$부터 $${a - 1}$까지 또는 $${L - a + 1}$부터 $${L - b}$까지이다. 각 범위에 $${a - b}$개씩 있어 모두 $${2 * (a - b)}$개이다.`,
      };
    },
    solve(stem) {
      const [L, k, right, upperLine, lowerLine] = readNumbers(
        stem,
        /0\\leq h\\leq (\d+)\$.*y=\(x-h\)\^2\+(\d+)\$의 \$0\\leq x\\leq (\d+)\$.*수평선 \$y=(\d+)\$와는 한 점에서, 수평선 \$y=(\d+)\$와는 두 점/,
      );
      let count = 0;
      for (let h = 0; h <= L; h++) {
        const heights = Array.from(
          { length: right + 1 },
          (_, x) => (x - h) ** 2 + k,
        );
        if (
          heights.filter((y) => y === upperLine).length === 1 &&
          heights.filter((y) => y === lowerLine).length === 2
        )
          count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "parabola-two-intercepts-and-height",
    title: "두 x절편과 양의 y절편을 동시에 갖는 포물선",
    grade: "중3",
    section: "이차함수 y=ax^2+bx+c의 그래프",
    difficulty: "심화상",
    basis:
      "일반형에서 꼭짓점 높이와 y절편의 부호를 각각 계산하고 두 조건의 교집합을 구한다.",
    make(rng) {
      const k = intBetween(rng, 3, 17);
      return {
        parameters: { k },
        stem: `정수 $h$가 $-${3 * k}\\leq h\\leq ${3 * k}$일 때, 이차함수 $y=x^2-2hx+h^2+${k}h-${2 * k * k}$의 그래프가 $x$축과 서로 다른 두 점에서 만나고 $y$절편이 양수인 경우는 몇 가지인가?`,
        answer: 2 * k - 1,
        distractors: [2 * k, 2 * k + 1, k - 1, 5 * k],
        solution: `완전제곱식으로 고치면 $y=(x-h)^2+${k}(h-${2 * k})$이다. 위로 열린 포물선이 $x$축과 서로 다른 두 점에서 만나려면 꼭짓점의 $y$좌표가 음수여야 하므로 $h<${2 * k}$이다. $y$절편은 $x=0$일 때의 값이고, $h^2+${k}h-${2 * k * k}=(h+${2 * k})(h-${k})$이다. 이 곱이 양수인 범위는 $h<-${2 * k}$ 또는 $h>${k}$이다. 처음 정수 범위와 두 조건을 합치면 $${-3 * k}$ 이상 $${-2 * k - 1}$ 이하의 $${k}$개와, $${k + 1}$ 이상 $${2 * k - 1}$ 이하의 $${k - 1}$개가 남는다. 따라서 $${2 * k - 1}$가지이다.`,
      };
    },
    solve(stem) {
      const [lo, hi, k, constant] = readNumbers(
        stem,
        /\$(-\d+)\\leq h\\leq (\d+)\$.*x\^2-2hx\+h\^2\+(\d+)h-(\d+).*서로 다른 두 점.*\$y\$절편이 양수/,
      );
      let count = 0;
      for (let h = lo; h <= hi; h++) {
        const c = h * h + k * h - constant;
        if (c > 0 && (-2 * h) ** 2 - 4 * c > 0) count++;
      }
      return count;
    },
  }),
];
