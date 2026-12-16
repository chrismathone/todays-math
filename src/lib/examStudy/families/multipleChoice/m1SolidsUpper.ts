import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const platonic = [
  { name: "정사면체", faces: 4, sides: 3, edges: 6, vertices: 4 },
  { name: "정육면체", faces: 6, sides: 4, edges: 12, vertices: 8 },
  { name: "정팔면체", faces: 8, sides: 3, edges: 12, vertices: 6 },
  { name: "정십이면체", faces: 12, sides: 5, edges: 30, vertices: 20 },
  { name: "정이십면체", faces: 20, sides: 3, edges: 30, vertices: 12 },
];

const solidCases = Array.from({ length: 24 }, (_, i) => i + 14).flatMap((lo) =>
  Array.from({ length: 28 }, (_, i) => i + 36).flatMap((hi) => {
    const all = platonic.flatMap((a, i) =>
      platonic.slice(i + 1).map((b) => ({ a, b, edges: a.edges + b.edges })),
    );
    const inRange = all.filter(({ edges }) => lo <= edges && edges <= hi);
    const valid = inRange.filter(({ a, b }) => a.sides !== b.sides);
    const faces = ({
      a,
      b,
    }: {
      a: (typeof platonic)[number];
      b: (typeof platonic)[number];
    }) => a.faces + b.faces;
    const answer = valid.reduce((sum, p) => sum + faces(p), 0);
    const wrong = [
      valid.reduce((sum, p) => sum + p.edges, 0),
      valid.reduce((sum, { a, b }) => sum + a.vertices + b.vertices, 0),
      inRange.reduce((sum, p) => sum + faces(p), 0),
      valid.length,
    ];
    return valid.length >= 2 && new Set([answer, ...wrong]).size === 5
      ? [{ lo, hi, valid, answer, wrong }]
      : [];
  }),
);

const coneCases = [
  48, 56, 60, 72, 80, 84, 96, 108, 112, 120, 132, 144, 156, 168, 180,
].flatMap((difference) =>
  Array.from({ length: 5 }, (_, i) => i + 2).flatMap((lo) =>
    Array.from({ length: 14 }, (_, i) => i + 15).flatMap((hi) => {
      const pairs: [number, number][] = [];
      const excluded: [number, number][] = [];
      for (let a = lo; a <= difference; a++) {
        const b = Math.sqrt(a * a + difference);
        if (Number.isInteger(b)) (b <= hi ? pairs : excluded).push([a, b]);
      }
      const small = pairs.reduce((sum, [a]) => sum + a, 0);
      const large = pairs.reduce((sum, [, b]) => sum + b, 0);
      const answer = small + large;
      const wrong = [
        small,
        large,
        answer + (excluded[0]?.[0] ?? 0) + (excluded[0]?.[1] ?? 0),
        pairs[0] ? pairs[0][0] + pairs[0][1] : 0,
      ];
      return pairs.length >= 2 && new Set([answer, ...wrong]).size === 5
        ? [{ difference, lo, hi, pairs, answer, wrong }]
        : [];
    }),
  ),
);

export const M1_SOLIDS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "glued-pyramids-and-prism",
    title: "밑면을 맞붙인 두 각뿔과 각기둥의 꼭짓점",
    grade: "중1",
    section: "다면체",
    difficulty: "심화중",
    basis:
      "맞붙인 밑면은 면에서 사라지지만 그 둘레는 모서리로 남는다는 차이를 이용한다.",
    make(rng) {
      const n = intBetween(rng, 4, 17);
      return {
        parameters: { n },
        stem: `같은 $n$각뿔 두 개를 밑면끼리 정확히 맞붙여 한 입체도형을 만들었다. 맞붙인 면은 밖에서 보이지 않고 밑면 둘레의 각 모서리는 맞붙인 뒤에도 모서리로 남는다. 이 입체도형은 $n$각기둥보다 면이 $${n - 2}$개 더 많다. 이 입체도형과 $n$각기둥의 꼭짓점 수를 더하면?`,
        answer: 3 * n + 2,
        distractors: [2 * n + 2, 4 * n + 2, 3 * n, 3 * n + 4],
        solution: `각뿔의 밑면 두 개는 안에 묻혀 면으로 세지 않으므로 밖에 보이는 면은 각뿔마다 $n$개씩 모두 $2n$개이다. $n$각기둥의 면은 $n+2$개이므로 그 차가 $n-2=${n - 2}$에서 $n=${n}$이다. 붙인 입체에서는 두 밑면의 꼭짓점이 한 쌍씩 겹쳐 $${n}$개가 되고, 여기에 두 꼭짓점을 더하면 $${n + 2}$개이다. 각기둥에는 $${2 * n}$개의 꼭짓점이 있으므로 합은 $${3 * n + 2}$개이다.`,
      };
    },
    solve(stem) {
      const [d] = readNumbers(stem, /각기둥보다 면이 \$(\d+)\$개 더 많다/);
      for (let n = 3; n <= d + 5; n++)
        if (2 * (n + 1) - 2 - (n + 2) === d) return 2 * (n + 1) + 2 * n - n;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-platonic-solids-face-edge-budget",
    title: "정다면체 두 개의 면 모양과 모서리 조건",
    grade: "중1",
    section: "정다면체",
    difficulty: "심화상",
    basis:
      "다섯 정다면체의 면 모양과 모서리를 맞추어 짝을 만들고, 합의 범위 안에 있는 경우만 분리한다.",
    make(rng) {
      const { lo, hi, valid, answer, wrong } = pick(rng, solidCases);
      return {
        parameters: { lo, hi },
        stem: `면을 이루는 정다각형의 모양이 서로 다른 정다면체 두 개를 한 쌍으로 고른다. 두 입체의 모서리 수의 합이 $${lo}$ 이상 $${hi}$ 이하인 쌍을 모두 찾고, 각 쌍의 면의 수의 합을 다시 모두 더하면?`,
        answer,
        distractors: [wrong[0], wrong[1], wrong[2], wrong[3]],
        solution: `면 모양은 정사면체·정팔면체·정이십면체가 정삼각형, 정육면체가 정사각형, 정십이면체가 정오각형이다. 한 면의 변의 수에 면의 수를 곱하면 모서리를 두 번씩 센 것이므로, 각각의 모서리 수는 $6,12,30,12,30$이다. 면 모양이 다른 두 종류를 고르고 모서리의 합이 주어진 범위에 있는 것만 남기면 ${valid.map(({ a, b, edges }) => a.name + "와 " + b.name + "(" + edges + "개)").join(", ")}이다. 그 짝들의 면의 수 합을 더하면 $${valid.map(({ a, b }) => a.faces + b.faces).join("+")}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [lo, hi] = readNumbers(
        stem,
        /모서리 수의 합이 \$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      let answer = 0;
      for (const A of platonic)
        for (const B of platonic) {
          if (A.faces >= B.faces || A.sides === B.sides) continue;
          const e = (A.faces * A.sides + B.faces * B.sides) / 2;
          if (lo <= e && e <= hi) answer += A.faces + B.faces;
        }
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "triangle-two-axes-rotation",
    title: "같은 직각삼각형을 두 변을 축으로 각각 회전",
    grade: "중1",
    section: "회전체",
    difficulty: "심화중",
    choiceUnit: "\\pi",
    basis:
      "회전축을 바꿀 때 원뿔의 높이와 밑면 반지름이 서로 바뀌는 것을 이용해 부피를 비교한다.",
    make(rng) {
      const k = intBetween(rng, 2, 20);
      const a = 3 * k,
        b = 12 * k;
      const first = (a * b * b) / 3,
        second = (b * a * a) / 3;
      return {
        parameters: { a, b },
        stem: `직각을 끼는 두 변의 길이가 $${a}\\,\\mathrm{cm}$와 $${b}\\,\\mathrm{cm}$인 직각삼각형을 생각한다. 두 변을 각각 회전축으로 하여 한 바퀴 돌려 얻은 두 회전체의 부피의 차는 몇 $\\mathrm{cm}^3$인가?`,
        answer: first - second,
        distractors: [first, second, first + second, 3 * (first - second)],
        solution: `짧은 변을 축으로 돌리면 높이가 $${a}$, 밑면의 반지름이 $${b}$인 원뿔이 만들어진다. 긴 변을 축으로 돌리면 높이가 $${b}$이고 밑면의 반지름은 $${a}$이다. 원뿔의 부피는 밑면 넓이와 높이를 곱한 값의 $\\dfrac13$이므로, 두 부피는 $${first}\\pi$와 $${second}\\pi$이다. 따라서 부피의 차는 $${first - second}\\pi\\,\\mathrm{cm}^3$이다.`,
      };
    },
    solve(stem) {
      const [a, b] = readNumbers(
        stem,
        /두 변의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$와 \$(\d+)\\,\\mathrm\{cm\}\$/,
      );
      return Math.abs((a * b * (a - b)) / 3);
    },
  }),
  nativeNumericChoice({
    key: "prism-drilled-surface-balance",
    title: "기둥에 구멍을 낼 때 새로 드러나는 면",
    grade: "중1",
    section: "기둥의 겉넓이와 부피",
    difficulty: "심화중",
    choiceUnit: "\\pi",
    basis:
      "겉넓이에서 빠지는 두 원과 새로 겉에 드러나는 원기둥 옆면을 따로 계산한다.",
    make(rng) {
      const r = intBetween(rng, 2, 8),
        h = intBetween(rng, r + 4, r + 18);
      const diff = 2 * r * (h - r);
      return {
        parameters: { r, h },
        stem: `높이 $${h}\\,\\mathrm{cm}$인 직육면체의 윗면부터 아랫면까지 수직으로 반지름 $${r}\\,\\mathrm{cm}$인 원기둥 모양의 구멍을 뚫었다. 구멍은 직육면체의 옆면에 닿지 않는다. 구멍 안쪽 면까지 포함한 새 겉넓이에서 처음 겉넓이를 뺀 값은 몇 $\\mathrm{cm}^2$인가?`,
        answer: diff,
        distractors: [2 * r * h, -2 * r * r, 2 * r * h + 2 * r * r, diff / 2],
        solution: `윗면과 아랫면에서는 반지름이 $${r}$인 원이 하나씩 없어져 겉넓이가 $${2 * r * r}\\pi$만큼 줄어든다. 구멍의 안쪽에는 밑면 둘레 $${2 * r}\\pi$와 높이 $${h}$를 곱한 원기둥 옆면 $${2 * r * h}\\pi$가 새로 드러난다. 따라서 새 겉넓이에서 처음 겉넓이를 뺀 값은 $${2 * r * h}\\pi-${2 * r * r}\\pi=${diff}\\pi\\,\\mathrm{cm}^2$이다.`,
      };
    },
    solve(stem) {
      const [h, r] = readNumbers(
        stem,
        /높이 \$(\d+)\\,\\mathrm\{cm\}\$.*반지름 \$(\d+)\\,\\mathrm\{cm\}\$/,
      );
      const perimeter = 2 * r;
      const areaPerHole = r * r;
      return perimeter * h - areaPerHole - areaPerHole;
    },
  }),
  nativeNumericChoice({
    key: "two-cones-integer-radii-volume-difference",
    title: "부피 차가 정해진 두 원뿔의 가능한 반지름",
    grade: "중1",
    section: "뿔의 겉넓이와 부피",
    difficulty: "심화상",
    make(rng) {
      const { difference, lo, hi, pairs, answer, wrong } = pick(rng, coneCases);
      const h = 3 * intBetween(rng, 2, 7);
      return {
        parameters: { h, difference, lo, hi },
        stem: `높이가 모두 $${h}\\,\\mathrm{cm}$인 원뿔 두 개의 부피의 차는 $${(h * difference) / 3}\\pi\\,\\mathrm{cm}^3$이다. 두 밑면의 반지름은 모두 $${lo}$ 이상 $${hi}$ 이하의 자연수이다. 가능한 반지름 짝마다 두 반지름의 합을 구하고, 이 값들을 모두 더하면?`,
        answer,
        distractors: [wrong[0], wrong[1], wrong[2], wrong[3]],
        solution: `작은 반지름을 $a$, 큰 반지름을 $b$라 하면 원뿔의 부피 차는 $\\dfrac{${h}}3\\pi(b^2-a^2)$이다. 따라서 $b^2-a^2=${difference}$이다. $a$를 주어진 범위에서 바꾸어 $a^2+${difference}$이 범위 안의 제곱수가 되는 경우를 찾으면 $${pairs.map(([a, b]) => "(" + a + "," + b + ")").join(", ")}$이다. 각 짝의 반지름 합을 더하면 $${pairs.map(([a, b]) => a + b).join("+")}=${answer}$이다.`,
      };
    },
    basis:
      "원뿔 부피 식으로 반지름 제곱의 차를 얻고 정수 반지름 두 개의 가능한 짝을 모두 검토한다.",
    solve(stem) {
      const [h, v, lo, hi] = readNumbers(
        stem,
        /높이가 모두 \$(\d+)\\,\\mathrm\{cm\}\$.*차는 \$(\d+)\\pi.*반지름은 모두 \$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      const diff = (3 * v) / h;
      let answer = 0;
      for (let r = lo; r <= hi; r++) {
        const smaller = Math.sqrt(r * r - diff);
        if (Number.isInteger(smaller) && smaller >= lo) answer += r + smaller;
      }
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "sphere-recast-min-max-surface",
    title: "두 크기의 구로 다시 만들었을 때 겉넓이의 범위",
    grade: "중1",
    section: "구의 겉넓이와 부피",
    difficulty: "심화상",
    choiceUnit: "\\pi",
    basis:
      "부피가 보존되는 정수 조합을 크기 조건으로 제한하고, 겉넓이 합의 최댓값과 최솟값을 비교한다.",
    make(rng) {
      const k = intBetween(rng, 11, 23);
      const r = intBetween(rng, 2, 7);
      const n = 9 * k + intBetween(rng, 1, 7);
      const unit = 16 * r * r;
      return {
        parameters: { k, r, n },
        stem: `반지름이 $${r}\\,\\mathrm{cm}$인 같은 금속구 $${n}$개를 모두 녹여 반지름이 $${r}\\,\\mathrm{cm}$인 작은 구와 반지름이 $${2 * r}\\,\\mathrm{cm}$인 큰 구로 다시 만들었다. 큰 구가 적어도 한 개 있고, 작은 구의 개수가 큰 구보다 많다. 금속을 남기거나 잃지 않을 때, 만든 모든 구의 겉넓이 합의 최댓값과 최솟값의 차는 몇 $\\mathrm{cm}^2$인가?`,
        answer: unit * (k - 1),
        distractors: [unit * k, 2 * unit * (k - 1), unit * (k - 2), unit],
        solution: `큰 구는 작은 구의 반지름의 $2$배이므로 부피는 $8$배, 겉넓이는 $4$배이다. 큰 구를 $b$개 만들면 작은 구는 $${n}-8b$개이다. 작은 구가 더 많으므로 $${n}-8b>b$에서 $b$는 $1$ 이상 $${k}$ 이하이다. 겉넓이의 합은 작은 구의 겉넓이 $${4 * r * r}\\pi$에 $(${n}-8b)+4b=${n}-4b$를 곱한 값이다. 따라서 $b=1$일 때 가장 크고 $b=${k}$일 때 가장 작아, 둘의 차는 $${unit * (k - 1)}\\pi\\,\\mathrm{cm}^2$이다.`,
      };
    },
    solve(stem) {
      const [r, n, small, large] = readNumbers(
        stem,
        /반지름이 \$(\d+)\\,\\mathrm\{cm\}\$인 같은 금속구 \$(\d+)\$개.*반지름이 \$(\d+)\\,\\mathrm\{cm\}\$인 작은 구와 반지름이 \$(\d+)\\,\\mathrm\{cm\}\$/,
      );
      const totals = [];
      for (let b = 1; b < n; b++) {
        const a = (n * r ** 3 - b * large ** 3) / small ** 3;
        if (Number.isInteger(a) && a > b)
          totals.push(4 * (a * small * small + b * large * large));
      }
      return Math.max(...totals) - Math.min(...totals);
    },
  }),
];
