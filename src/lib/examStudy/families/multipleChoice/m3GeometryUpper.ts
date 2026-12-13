import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M3_GEOMETRY_UPPER_MCQ = [
  nativeNumericChoice({
    key: "ladder-complementary-ratio-possibilities",
    title: "기울기 기록의 기준이 두 가지일 때 사다리 밑의 거리",
    grade: "중3",
    section: "삼각비의 뜻",
    difficulty: "심화상",
    basis:
      "기록된 탄젠트가 어느 예각의 것인지 나누고, 서로 여각인 두 경우에서 가로·세로의 비를 각각 구한다.",
    make(rng) {
      const [a, b] = pick(rng, [
        [3, 4],
        [5, 12],
        [7, 24],
        [8, 15],
        [9, 40],
        [20, 21],
      ]);
      const k = intBetween(rng, 1, 7);
      const h = a * b * k;
      return {
        parameters: { a, b, h },
        stem: `수직인 벽에 사다리를 기대어 벽과 바닥이 만나는 곳에서 높이 $${h}\\,\\mathrm{cm}$인 곳에 사다리 윗끝을 댔다. 기록에는 사다리가 벽과 이루는 예각과 바닥과 이루는 예각 중 하나의 탄젠트가 $\\dfrac{${a}}{${b}}$라고만 적혀 있다. 사다리 밑끝에서 벽까지의 가능한 거리를 모두 더하면 몇 $\\mathrm{cm}$인가?`,
        answer: k * (a * a + b * b),
        distractors: [k * a * a, k * b * b, 2 * h, k * (b * b - a * a)],
        solution: `밑끝에서 벽까지의 거리를 $u\\,\\mathrm{cm}$라 하면, 사다리와 바닥이 이루는 각의 탄젠트는 $\\dfrac{${h}}u$이고 사다리와 벽이 이루는 각의 탄젠트는 $\\dfrac u{${h}}$이다. 전자가 기록에 해당하면 $u=${k * b * b}$이고, 후자라면 $u=${k * a * a}$이다. 두 값은 서로 다르므로 가능한 거리의 합은 $${k * (a * a + b * b)}\\,\\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [h, a, b] = readNumbers(
        stem,
        /높이 \$(\d+)\\,\\mathrm\{cm\}\$.*탄젠트가 \$\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      let sum = 0;
      for (let x = 1; x <= h * b; x++)
        if (b * h === a * x || b * x === a * h) sum += x;
      return sum;
    },
  }),
  nativeNumericChoice({
    key: "two-sightlines-same-height",
    title: "탑 양쪽에서 잰 두 탄젠트와 높이",
    grade: "중3",
    section: "삼각비의 활용",
    difficulty: "심화중",
    basis:
      "두 관측점의 수평거리를 각각 높이와 연결하고 관측점 사이 거리에서 공통 높이를 복원한다.",
    make(rng) {
      const [p, q] = pick(rng, [
        [5, 2],
        [5, 3],
        [7, 3],
        [8, 3],
        [9, 4],
      ]);
      const h = p * q * (p - q) * intBetween(rng, 2, 8);
      const distance = (p + q) * h;
      return {
        parameters: { p, q, distance },
        stem: `평평한 바닥에서 탑의 밑점 $\\mathrm{O}$는 두 점 $\\mathrm{A}$, $\\mathrm{B}$ 사이의 선분 위에 있고, 탑의 꼭대기는 $\\mathrm{T}$이다. $\\overline{\\mathrm{AB}}=${distance}$이고 $\\tan\\angle\\mathrm{OAT}=\\dfrac1{${p}}$, $\\tan\\angle\\mathrm{OBT}=\\dfrac1{${q}}$이다. 탑의 높이 $\\overline{\\mathrm{OT}}$는?`,
        answer: h,
        distractors: [distance / p, distance / q, distance / (p - q), distance],
        solution: `탑의 높이가 $h$이면, 탄젠트는 수직 높이를 수평 거리로 나눈 값이므로 $\\overline{\\mathrm{AO}}=${p}h$, $\\overline{\\mathrm{BO}}=${q}h$이다. 점 $\\mathrm{O}$는 두 관측점 사이에 있어 두 수평거리를 더한 것이 $\\overline{\\mathrm{AB}}$이다. 따라서 $(${p}+${q})h=${distance}$에서 높이는 $${h}$이다.`,
      };
    },
    solve(stem) {
      const [distance, p, q] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+).*\\angle\\mathrm\{OAT\}=\\dfrac1\{(\d+)\}\$, \$\\tan\\angle\\mathrm\{OBT\}=\\dfrac1\{(\d+)\}/,
      );
      for (let ao = 1; ao < distance; ao++) {
        const h = ao / p;
        if (h === (distance - ao) / q) return h;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "incircle-integer-side-constraints",
    title: "접선 길이로 변의 순서와 홀짝을 만족하는 삼각형",
    grade: "중3",
    section: "원의 접선",
    difficulty: "심화상",
    basis:
      "세 꼭짓점에서 그은 접선의 길이 관계로 두 변을 함께 표시하고, 길이의 순서·하한·홀짝을 교차 적용한다.",
    make(rng) {
      const q = intBetween(rng, 3, 8);
      const u = intBetween(rng, q + 1, q + 8);
      const a = 2 * intBetween(rng, 1, 7) + 1;
      const n = 2 * u + 2 * q;
      const min = a + 2 * u;
      return {
        parameters: { a, base: 2 * n, min },
        stem: `삼각형 $\\mathrm{ABC}$의 내접원이 변 $\\overline{\\mathrm{AB}}$에 닿는 점을 $\\mathrm{P}$라 하자. $\\overline{\\mathrm{AP}}=${a}$, $\\overline{\\mathrm{BC}}=${2 * n}$이고, $\\overline{\\mathrm{AC}}\\geq ${min}$이다. $\\overline{\\mathrm{AB}}$가 짝수이고 $\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$일 때, 가능한 $\\overline{\\mathrm{AB}}$의 길이는 몇 가지인가?`,
        answer: q,
        distractors: [q - 1, q + 1, 2 * q, q + u],
        solution: `원 밖의 한 점에서 원에 그은 두 접선의 접점까지의 거리는 같다. 따라서 $\\overline{\\mathrm{BP}}=x$라 하면 $\\overline{\\mathrm{AB}}=${a}+x$이고, $\\overline{\\mathrm{AC}}=${a}+(${2 * n}-x)$이다. $\\overline{\\mathrm{AB}}>\\overline{\\mathrm{AC}}$에서 $x>${n}$이고, $\\overline{\\mathrm{AC}}\\geq ${min}$에서 $x\\leq ${2 * n - 2 * u}$이다. $${a}$가 홀수이므로 $\\overline{\\mathrm{AB}}$가 짝수이려면 $x$는 홀수여야 한다. 이 범위의 홀수는 $${n + 1}$부터 $${2 * n - 2 * u - 1}$까지 $${q}$개이며, 접선 길이 세 개가 모두 양수라 각 후보로 삼각형이 성립한다.`,
      };
    },
    solve(stem) {
      const [a, base, minimum] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AP\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BC\}\}=(\d+).*\\overline\{\\mathrm\{AC\}\}\\geq (\d+)/,
      );
      let count = 0;
      for (let ab = 2; ab < a + base; ab += 2) {
        const ac = base + 2 * a - ab;
        if (ac >= minimum && ab > ac && ab - ac < base && base < ab + ac)
          count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "inscribed-angle-two-arc-locations",
    title: "원주 위 점이 놓이는 두 호에 따른 각의 합 비교",
    grade: "중3",
    section: "원주각",
    difficulty: "심화상",
    choiceUnit: "^\\circ",
    basis:
      "예각인 원주각에서 점이 놓일 호를 가리고, 남은 두 호에서 각각 가로막는 호의 길이를 다시 읽는다.",
    make(rng) {
      const a = intBetween(rng, 18, 24);
      const b = intBetween(rng, 26, 31);
      return {
        parameters: { arcAB: 2 * a, arcBC: 2 * b },
        stem: `원 위에 점 $\\mathrm{A},\\mathrm{B},\\mathrm{C}$가 이 순서로 놓여 있다. 점 $\\mathrm{C}$를 포함하지 않는 호 $\\mathrm{AB}$의 중심각은 $${2 * a}^\\circ$이고, 점 $\\mathrm{A}$를 포함하지 않는 호 $\\mathrm{BC}$의 중심각은 $${2 * b}^\\circ$이다. 원 위의 다른 점 $\\mathrm{D}$에 대하여 $\\angle\\mathrm{ADB}$가 예각이다. $\\angle\\mathrm{ADC}+\\angle\\mathrm{BDC}$의 최댓값에서 최솟값을 빼면?`,
        answer: 360 - 2 * a - 4 * b,
        distractors: [
          a + 2 * b,
          360 - a - 2 * b,
          180 - a - 2 * b,
          360 - 2 * a - 2 * b,
        ],
        solution: `$\\mathrm{D}$가 짧은 호 $\\mathrm{AB}$ 위에 있으면 $\\angle\\mathrm{ADB}$는 나머지 호에 대한 원주각이라 둔각이다. 따라서 $\\mathrm{D}$는 호 $\\mathrm{BC}$ 또는 $\\mathrm{CA}$에 놓인다. 호 $\\mathrm{BC}$에 있으면 $\\angle\\mathrm{ADC}=180^\\circ-${a + b}^\\circ$이고 $\\angle\\mathrm{BDC}=180^\\circ-${b}^\\circ$이므로 각의 합은 $${360 - a - 2 * b}^\\circ$이다. 호 $\\mathrm{CA}$에 있으면 두 각은 각각 $${a + b}^\\circ$, $${b}^\\circ$라 합이 $${a + 2 * b}^\\circ$이다. 두 값의 차는 $${360 - 2 * a - 4 * b}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [ab, bc] = readNumbers(
        stem,
        /\\mathrm\{AB\}\$의 중심각은 \$(\d+)\^\\circ\$이고.*\\mathrm\{BC\}\$의 중심각은 \$(\d+)\^\\circ/,
      );
      const A = 0,
        B = ab,
        C = ab + bc;
      const oppositeArc = (u: number, v: number, d: number) =>
        u < d && d < v ? 360 - v + u : v - u;
      const sums = [(A + B) / 2, (B + C) / 2, (C + 360) / 2]
        .filter((d) => oppositeArc(A, B, d) < 180)
        .map((d) => (oppositeArc(A, C, d) + oppositeArc(B, C, d)) / 2);
      return Math.max(...sums) - Math.min(...sums);
    },
  }),
  nativeNumericChoice({
    key: "external-secant-angle-from-two-inscribed-angles",
    title: "두 할선의 연장선에서 원주각으로 바깥 각 찾기",
    grade: "중3",
    section: "원주각의 활용",
    difficulty: "심화중",
    choiceUnit: "^\\circ",
    make(rng) {
      const a = intBetween(rng, 9, 21);
      const b = 2 * a + intBetween(rng, 3, 10);
      return {
        parameters: { a, b },
        stem: `원 밖의 점 $\\mathrm{P}$에서 그은 두 할선이 원과 만난다. 첫째 할선 위에 점 $\\mathrm{P},\\mathrm{A},\\mathrm{B}$가 이 순서대로, 둘째 할선 위에 점 $\\mathrm{P},\\mathrm{C},\\mathrm{D}$가 이 순서대로 있다. 점 $\\mathrm{B}$를 포함하지 않는 호 $\\mathrm{AC}$의 중심각이 $${2 * a}^\\circ$, 점 $\\mathrm{C}$를 포함하지 않는 호 $\\mathrm{BD}$의 중심각이 $${2 * b}^\\circ$일 때, $\\angle\\mathrm{APC}$는?`,
        answer: b - a,
        distractors: [a, b, a + b, 180 - a - b],
        solution: `주어진 두 중심각의 절반을 구하면 $\\angle\\mathrm{ABC}=${a}^\\circ$, $\\angle\\mathrm{BCD}=${b}^\\circ$이다. 삼각형 $\\mathrm{PBC}$에서 반직선 $\\overrightarrow{\\mathrm{BP}}$와 $\\overrightarrow{\\mathrm{BA}}$의 방향이 같으므로 $\\angle\\mathrm{PBC}=\\angle\\mathrm{ABC}=${a}^\\circ$이다. 반직선 $\\overrightarrow{\\mathrm{CP}}$와 $\\overrightarrow{\\mathrm{CD}}$는 서로 반대 방향이므로 $\\angle\\mathrm{BCP}=180^\\circ-${b}^\\circ$이다. 삼각형의 내각의 합을 이용하면 $\\angle\\mathrm{BPC}=${b}^\\circ-${a}^\\circ=${b - a}^\\circ$이다. 점 $\\mathrm{A}$는 선분 $\\overline{\\mathrm{PB}}$ 위에 있으므로 $\\angle\\mathrm{APC}=\\angle\\mathrm{BPC}$이다.`,
      };
    },
    basis:
      "할선에 놓인 점의 순서에서 같은 반직선과 반대 반직선을 구별하고 원주각을 외부 삼각형의 내각으로 연결한다.",
    solve(stem) {
      const [ac, bd] = readNumbers(
        stem,
        /\\mathrm\{AC\}\$의 중심각이 \$(\d+)\^\\circ\$.*\\mathrm\{BD\}\$의 중심각이 \$(\d+)\^\\circ\$/,
      );
      return (bd - ac) / 2;
    },
  }),
];
