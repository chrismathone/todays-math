import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_PLANE_SHAPES_UPPER_MCQ = [
  nativeNumericChoice({
    key: "sas-crossed-lines-perimeter",
    title: "교차한 두 직선에서 합동인 삼각형의 변 옮기기",
    grade: "중1",
    section: "합동",
    difficulty: "심화중",
    basis:
      "맞꼭지각과 두 쌍의 같은 길이로 합동을 판단하고 대응변을 둘레 조건에 적용한다.",
    make(rng) {
      const a = intBetween(rng, 7, 14),
        b = intBetween(rng, a + 3, a + 9);
      const c = intBetween(rng, b - a + 1, b - 1);
      const P = a + b + c;
      return {
        parameters: { a, b, P },
        stem: `두 직선이 점 $\\mathrm{O}$에서 만난다. 한 직선 위에 점 $\\mathrm{A},\\mathrm{O},\\mathrm{D}$가 이 순서로 있고, 다른 직선 위에 점 $\\mathrm{B},\\mathrm{O},\\mathrm{C}$가 이 순서로 있다. $\\overline{\\mathrm{OA}}=\\overline{\\mathrm{OD}}=${a}$, $\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OC}}=${b}$이고 삼각형 $\\mathrm{AOB}$의 둘레가 $${P}$일 때, $\\overline{\\mathrm{CD}}+\\overline{\\mathrm{AD}}$는?`,
        answer: c + 2 * a,
        distractors: [c, c + a, P, P + a],
        solution: `$\\angle\\mathrm{AOB}$와 $\\angle\\mathrm{DOC}$는 맞꼭지각이고, 그 각을 끼는 두 변은 각각 길이가 같다. 따라서 $\\triangle\\mathrm{AOB}\\cong\\triangle\\mathrm{DOC}$이다. $\\overline{\\mathrm{AB}}=${P}-${a}-${b}=${c}$이며 대응변인 $\\overline{\\mathrm{CD}}$도 $${c}$이다. $\\overline{\\mathrm{AD}}=\\overline{\\mathrm{AO}}+\\overline{\\mathrm{OD}}=${2 * a}$이므로 두 길이의 합은 $${c + 2 * a}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, P] = readNumbers(
        stem,
        /\\mathrm\{OD\}\}=(\d+)\$.*\\mathrm\{OC\}\}=(\d+)\$.*둘레가 \$(\d+)\$/,
      );
      return P + a - b;
    },
  }),
  nativeNumericChoice({
    key: "three-consecutive-vertices-diagonals",
    title: "이웃한 세 꼭짓점에서 그은 대각선의 중복 제거",
    grade: "중1",
    section: "다각형",
    difficulty: "심화중",
    basis:
      "다각형 전체의 대각선 수에서 꼭짓점 수를 복원하고, 표시한 꼭짓점 사이의 중복만 제거한다.",
    make(rng) {
      const n = intBetween(rng, 6, 21);
      const total = (n * (n - 3)) / 2;
      const answer = 3 * (n - 3) - 1;
      return {
        parameters: { total },
        stem: `어떤 볼록다각형의 대각선은 모두 $${total}$개이다. 이 다각형에서 연달아 놓인 꼭짓점 세 개를 표시했다. 적어도 한 끝점이 표시된 대각선은 서로 다른 것을 기준으로 몇 개인가?`,
        answer,
        distractors: [n - 3, 3 * (n - 3), 3 * (n - 3) - 2, 3 * (n - 2)],
        solution: `$n$각형의 한 꼭짓점에서 대각선을 $n-3$개 그을 수 있고, 모두 합하면 각 대각선을 두 번씩 세므로 전체 대각선은 $\\dfrac{n(n-3)}2$개이다. 이 값이 $${total}$인 경우는 $n=${n}$이다. 표시한 세 꼭짓점에서 그은 대각선은 일단 $3\\times${n - 3}$개로 센다. 표시한 꼭짓점 중 이웃한 짝끼리는 변이고 첫째와 셋째를 잇는 것만 대각선이므로, 이 한 개만 두 번 셌다. 따라서 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [total] = readNumbers(stem, /대각선은 모두 \$(\d+)\$개/);
      for (let n = 3; n <= total + 3; n++) {
        let all = 0,
          marked = 0;
        for (let a = 0; a < n; a++)
          for (let b = a + 1; b < n; b++) {
            if (b - a === 1 || b - a === n - 1) continue;
            all++;
            if (a < 3 || b < 3) marked++;
          }
        if (all === total) return marked;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "obtuse-triangle-integer-angle-cases",
    title: "두 각의 관계를 만족하는 둔각삼각형의 정수 각",
    grade: "중1",
    section: "삼각형의 내각과 외각",
    difficulty: "심화상",
    basis:
      "내각의 합에서 세 번째 각을 표현하고 서로 다른 두 각이 둔각이 되는 경우를 따로 센다.",
    make(rng) {
      const pickIndex = intBetween(rng, 1, 11);
      const k = pickIndex < 5 ? pickIndex : pickIndex + 1;
      const countB = 29 - 2 * k,
        countC = 14 + k;
      return {
        parameters: { k },
        stem: `삼각형 $\\mathrm{ABC}$에서 $\\angle\\mathrm{BCA}$는 $\\angle\\mathrm{CAB}$의 두 배보다 $${6 * k}^\\circ$ 크다. $\\angle\\mathrm{CAB}$의 크기가 도 단위의 자연수이고 이 삼각형이 둔각삼각형일 때, 가능한 $\\angle\\mathrm{CAB}$의 크기는 몇 가지인가?`,
        answer: countB + countC,
        distractors: [countB, countC, countB + countC + 2, 59 - 2 * k],
        solution: `$\\angle\\mathrm{CAB}=t^\\circ$라 하면 $\\angle\\mathrm{BCA}=(2t+${6 * k})^\\circ$, $\\angle\\mathrm{ABC}=(180-3t-${6 * k})^\\circ$이다. 세 각이 양수이려면 $1\\leq t\\leq ${59 - 2 * k}$이므로 $\\angle\\mathrm{CAB}$는 둔각이 될 수 없다. $\\angle\\mathrm{ABC}>90^\\circ$이면 $t$는 $1$부터 $${countB}$까지이고, $\\angle\\mathrm{BCA}>90^\\circ$이면 $${46 - 3 * k}$부터 $${59 - 2 * k}$까지이다. 두 범위의 $${countB}$개와 $${countC}$개를 더하면 $${countB + countC}$가지이다.`,
      };
    },
    solve(stem) {
      const [d] = readNumbers(stem, /두 배보다 \$(\d+)\^\\circ\$ 크다/);
      let count = 0;
      for (let A = 1; A < 180; A++) {
        const C = 2 * A + d,
          B = 180 - A - C;
        if (Math.min(A, B, C) > 0 && Math.max(A, B, C) > 90) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "regular-polygons-exterior-ratio",
    title: "외각의 비와 내각 전체의 차로 꼭짓점 수 찾기",
    grade: "중1",
    section: "다각형의 내각과 외각",
    difficulty: "심화중",
    basis:
      "정다각형의 외각에서 꼭짓점 수의 비를 뒤집고, 내각 합의 차로 절대적인 꼭짓점 수를 구한다.",
    make(rng) {
      const a = intBetween(rng, 2, 5),
        b = a + 1,
        k = intBetween(rng, 3, 10);
      return {
        parameters: { a, b, k },
        stem: `두 정다각형의 한 외각의 크기의 비가 가:나=$${b}:${a}$이고, 나의 내각의 크기의 합은 가보다 $${180 * k}^\\circ$ 크다. 두 정다각형의 꼭짓점 수를 합하면?`,
        answer: k * (a + b),
        distractors: [k * a, k * b, k * (a + b) + 2, k * (a + b) - 4],
        solution: `정다각형의 한 외각은 $360^\\circ$를 꼭짓점의 수로 나눈 값이다. 따라서 꼭짓점 수의 비는 외각의 비의 역비인 $${a}:${b}$이다. 내각의 합은 꼭짓점이 하나 늘 때마다 $180^\\circ$씩 증가하므로 두 꼭짓점 수의 차는 $${k}$이다. 비에서 두 수의 차가 한 단위이므로 꼭짓점 수는 $${a * k}$개와 $${b * k}$개이다. 따라서 합은 $${k * (a + b)}$개이다.`,
      };
    },
    solve(stem) {
      const [b, a, D] = readNumbers(
        stem,
        /비가 가:나=\$(\d+):(\d+)\$.*\$([0-9]+)\^\\circ\$ 크다/,
      );
      const diff = D / 180;
      for (let x = 3; x <= a * D; x++)
        if (b * x === a * (x + diff)) return 2 * x + diff;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-sectors-cover-a-circle",
    title: "겹쳐서 한 원을 채우는 두 부채꼴의 중심각",
    grade: "중1",
    section: "원과 부채꼴",
    difficulty: "심화중",
    choiceUnit: "^\\circ",
    basis:
      "전체 원과 두 번 포함된 부채꼴의 중심각을 구별하고, 두 중심각의 합과 차를 함께 이용한다.",
    make(rng) {
      const a = 2 * intBetween(rng, 8, 13);
      const b = 2 * intBetween(rng, 11, 18);
      const d = 2 * intBetween(rng, 2, 6);
      const answer = (360 + a + b + d) / 2;
      return {
        parameters: { a, b, d },
        stem: `중심과 반지름이 같은 두 부채꼴 가와 나를 겹쳐 놓으니 원판 전체가 덮였다. 두 부채꼴이 동시에 덮는 부분은 중심각이 $${a}^\\circ$인 부채꼴과 $${b}^\\circ$인 부채꼴의 두 조각이다. 가의 중심각이 나의 중심각보다 $${d}^\\circ$ 클 때, 가의 중심각은?`,
        answer,
        distractors: [
          answer - d,
          answer + d,
          180 + (a + b) / 2,
          180 + (a + b) / 2 - d,
        ],
        solution: `두 중심각을 더하면 원판 전체의 $360^\\circ$에 두 번 센 겹친 부분 $${a}^\\circ+${b}^\\circ$가 한 번 더 들어간다. 따라서 두 중심각의 합은 $${360 + a + b}^\\circ$이다. 가의 중심각은 두 각의 평균보다 중심각 차의 절반인 $${d / 2}^\\circ$만큼 크므로 $${answer}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [a, b, d] = readNumbers(
        stem,
        /중심각이 \$(\d+)\^\\circ\$인 부채꼴과 \$(\d+)\^\\circ\$인.*보다 \$(\d+)\^\\circ\$ 클 때/,
      );
      for (let x = 181; x < 360; x++)
        if (x + (x - d) - (a + b) === 360) return x;
      return NaN;
    },
  }),
];
