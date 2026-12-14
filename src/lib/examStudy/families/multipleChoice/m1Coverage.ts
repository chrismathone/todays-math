import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_COVERAGE_MCQ = [
  nativeNumericChoice({
    key: "linear-equation-given-solution",
    title: "주어진 해를 대입해 방정식의 상수 정하기",
    grade: "중1",
    section: "일차방정식의 활용(해의 응용)",
    difficulty: "기본",
    basis: "해를 대입하여 양변의 값이 같아지는 상수항을 구한다.",
    make(rng) {
      const p = intBetween(rng, 2, 11);
      const q = intBetween(rng, 3 * p + 1, 4 * p + 7);
      return {
        parameters: { p, q },
        stem: `방정식 $2x+a=3x+${q}$의 해가 $x=${p}$일 때, $a$의 값은?`,
        answer: q + p,
        distractors: [q - p, q, q + 2 * p, q + 3 * p],
        solution: `$x=${p}$를 대입하면 왼쪽은 $${2 * p}+a$, 오른쪽은 $${3 * p + q}$이다. 방정식의 해이므로 두 값이 같아야 한다. 양변에서 $${2 * p}$를 빼면 $a=${3 * p + q}-${2 * p}=${q + p}$이다.`,
      };
    },
    solve(stem) {
      const [q, p] = readNumbers(stem, /2x\+a=3x\+(\d+)\$의 해가 \$x=(\d+)\$/);
      for (let a = 0; a <= q + 3 * p; a++)
        if (2 * p + a === 3 * p + q) return a;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "sector-arc-part-of-circumference",
    title: "원의 둘레에서 부채꼴의 호에 해당하는 길이",
    grade: "중1",
    section: "부채꼴의 호의 길이와 넓이",
    difficulty: "기본",
    basis: "전체 원의 둘레에 중심각이 한 바퀴에서 차지하는 비율을 적용한다.",
    choiceUnit: "\\pi",
    make(rng) {
      const q = pick(rng, [3, 5, 6, 8, 10, 12]);
      const m = intBetween(rng, 2, 8);
      const r = q * m;
      return {
        parameters: { r, angle: 360 / q },
        stem: `반지름이 $${r}\\,\\mathrm{cm}$이고 중심각의 크기가 $${360 / q}^\\circ$인 부채꼴의 호의 길이는 몇 $\\mathrm{cm}$인가?`,
        answer: 2 * m,
        distractors: [m, 2 * r - 2 * m, 2 * r, r],
        solution: `반지름이 $${r}\\,\\mathrm{cm}$인 원의 둘레는 $${2 * r}\\pi\\,\\mathrm{cm}$이다. 중심각 $${360 / q}^\\circ$는 한 바퀴 $360^\\circ$의 $\\dfrac{1}{${q}}$이므로, 호의 길이도 전체 둘레의 $\\dfrac{1}{${q}}$이다. 따라서 호의 길이는 $${2 * m}\\pi\\,\\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [r, angle] = readNumbers(
        stem,
        /반지름이 \$(\d+)\\,\\mathrm\{cm\}\$.*크기가 \$(\d+)\^\\circ\$/,
      );
      return (r * angle) / 180;
    },
  }),
  nativeNumericChoice({
    key: "cone-vertical-height-volume",
    title: "원뿔의 높이와 모선을 구별하여 부피 계산",
    grade: "중1",
    section: "뿔의 겉넓이와 부피",
    difficulty: "기본",
    basis: "원뿔의 부피 공식에서 모선과 수직 높이를 구별한다.",
    choiceUnit: "\\pi",
    make(rng) {
      const k = intBetween(rng, 2, 15);
      const r = 3 * k;
      const h = 4 * k;
      const s = 5 * k;
      const v = (r * r * h) / 3;
      return {
        parameters: { r, h, s },
        stem: `어떤 원뿔의 밑면의 반지름은 $${r}\\,\\mathrm{cm}$, 높이는 $${h}\\,\\mathrm{cm}$, 모선의 길이는 $${s}\\,\\mathrm{cm}$이다. 이 원뿔의 부피는 몇 $\\mathrm{cm}^3$인가?`,
        answer: v,
        distractors: [(r * r * s) / 3, 3 * v, 4 * v, (r * h) / 3],
        solution: `밑면이 원이므로 넓이는 $\\pi\\times${r}^2=${r * r}\\pi\\,\\mathrm{cm}^2$이다. 같은 밑면과 수직 높이를 가진 원기둥 부피의 $\\dfrac13$이 원뿔의 부피이다. 따라서 모선의 길이 대신 높이 $${h}\\,\\mathrm{cm}$를 사용하여 $\\dfrac13\\times${r * r}\\pi\\times${h}=${v}\\pi\\,\\mathrm{cm}^3$를 얻는다.`,
      };
    },
    solve(stem) {
      const [r, h, s] = readNumbers(
        stem,
        /반지름은 \$(\d+)\\,\\mathrm\{cm\}\$, 높이는 \$(\d+)\\,\\mathrm\{cm\}\$, 모선의 길이는 \$(\d+)\\,\\mathrm\{cm\}\$/,
      );
      if (s * s !== r * r + h * h) return NaN;
      return ((2 * r) ** 2 * h) / 12;
    },
  }),
  nativeNumericChoice({
    key: "relative-frequency-one-class",
    title: "두 반 자료에서 한 반의 상대도수 읽기",
    grade: "중1",
    section: "상대도수",
    difficulty: "기본",
    basis:
      "관심 있는 반의 도수와 전체 도수만 사용하여 상대도수를 백분율로 구한다.",
    choiceUnit: "\\%",
    make(rng) {
      const k = intBetween(rng, 2, 11);
      const [a, b] = pick(rng, [
        [2, 4],
        [3, 6],
      ]);
      return {
        parameters: { k, a, b },
        stem: `같은 설문에 가반은 $${10 * k}$명 중 $${a * k}$명, 나반은 $${10 * k}$명 중 $${b * k}$명이 찬성했다. 가반의 응답만으로 표를 만들 때, 가반에서 찬성한 학생의 상대도수를 백분율로 나타낸 것은?`,
        answer: 10 * a,
        distractors: [10 * b, 5 * (a + b), 100 - 10 * a, 100 - 10 * b],
        solution: `가반만 조사 대상으로 삼으므로 전체 도수는 $${10 * k}$이고 찬성의 도수는 $${a * k}$이다. 찬성의 상대도수는 $\\dfrac{${a * k}}{${10 * k}}=\\dfrac{${a}}{10}$이다. 이에 $100$을 곱하면 $${10 * a}\\%$이다.`,
      };
    },
    solve(stem) {
      const [total, count] = readNumbers(
        stem,
        /가반은 \$(\d+)\$명 중 \$(\d+)\$명.*가반에서 찬성한 학생/,
      );
      return (100 * count) / total;
    },
  }),
  nativeNumericChoice({
    key: "frequency-polygon-two-missing-heights",
    title: "도수분포다각형의 전체 도수와 두 높이의 차",
    grade: "중1",
    section: "도수분포다각형",
    difficulty: "심화하",
    basis:
      "계급값을 구간으로 되돌리고, 전체 도수와 꼭짓점 높이 차에서 두 계급의 도수를 복원한다.",
    make(rng) {
      const a = intBetween(rng, 2, 5);
      const b = intBetween(rng, 11, 17);
      const delta = intBetween(rng, 3, 5);
      const c = a + delta;
      return {
        parameters: { a, b, c },
        stem: `계급의 크기가 $10$인 도수분포표에서 모든 자료는 계급값이 $15$, $25$, $35$인 세 계급에 속한다. 도수분포다각형에서 가로좌표가 $25$인 꼭짓점의 높이는 $${b}$이고, 가로좌표가 $35$인 꼭짓점은 가로좌표가 $15$인 꼭짓점보다 $${delta}$만큼 높다. 전체 도수가 $${a + b + c}$일 때, 값이 $20$ 이상인 자료는 몇 개인가?`,
        answer: b + c,
        distractors: [a + b, c, a + c, a + b + c],
        solution: `가로좌표 $15,25,35$는 각각 $10$ 이상 $20$ 미만, $20$ 이상 $30$ 미만, $30$ 이상 $40$ 미만인 계급의 계급값이다. 세 꼭짓점의 높이는 해당 계급의 도수이다. 첫 계급과 끝 계급의 도수 합은 $${a + b + c}-${b}=${a + c}$이고 끝 계급이 $${delta}$만큼 더 크므로, 끝 계급의 도수는 $(${a + c}+${delta})\\div2=${c}$이다. $20$ 이상인 자료는 가운데와 끝 계급에 있으므로 모두 $${b}+${c}=${b + c}$개이다.`,
      };
    },
    solve(stem) {
      const [b, delta, total, cutoff] = readNumbers(
        stem,
        /높이는 \$(\d+)\$이고.*보다 \$(\d+)\$만큼 높다.*전체 도수가 \$(\d+)\$일 때, 값이 \$(\d+)\$ 이상/,
      );
      for (let first = 0; first < total; first++) {
        const heights = [first, b, first + delta];
        if (heights.reduce((sum, value) => sum + value) === total)
          return heights.reduce(
            (sum, value, i) => sum + (10 + 10 * i >= cutoff ? value : 0),
            0,
          );
      }
      return NaN;
    },
  }),
];
