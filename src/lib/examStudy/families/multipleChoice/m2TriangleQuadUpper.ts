import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_TRIANGLE_QUAD_UPPER_MCQ = [
  nativeNumericChoice({
    key: "right-triangle-congruence-branch-legs",
    title: "빗변을 공유하는 두 기준과 합동이 되는 직각변 후보",
    grade: "중2",
    section: "직각삼각형의 합동",
    difficulty: "심화상",
    basis:
      "빗변과 한 직각변이 같은 합동 조건에서 대응할 수 있는 두 변을 모두 보되 길이 제한을 적용한다.",
    make(rng) {
      const k = intBetween(rng, 2, 18);
      return {
        parameters: { k },
        stem: `같은 빗변 길이 $${65 * k}$를 가진 두 직각삼각형 가와 나의 직각을 끼는 변은 각각 $${16 * k},${63 * k}$와 $${33 * k},${56 * k}$이다. 직각삼각형 다의 빗변도 $${65 * k}$이고 직각을 끼는 한 변의 길이 $x$는 $${20 * k}$ 이상 $${64 * k}$ 미만이다. 다가 가 또는 나와 합동이 되게 하는 모든 $x$의 합은?`,
        answer: 152 * k,
        distractors: [89 * k, 168 * k, 96 * k, 135 * k],
        solution: `다의 빗변은 가, 나의 빗변과 길이가 같다. 따라서 다의 직각을 끼는 변 하나가 가나 나의 직각변에 대응하여 길이가 같을 때 빗변과 한 직각변에 의한 합동이 성립한다. 가능한 직각변 길이 $${16 * k},${63 * k},${33 * k},${56 * k}$ 중 주어진 범위에 있는 것은 $${63 * k},${33 * k},${56 * k}$이다. 이 길이를 모두 더하면 $${152 * k}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, lo, hi] = readNumbers(
        stem,
        /각각 \$(\d+),(\d+)\$와 \$(\d+),(\d+)\$.*길이 \$x\$는 \$(\d+)\$ 이상 \$(\d+)\$/,
      );
      return [a, b, c, d]
        .filter((x) => lo <= x && x < hi)
        .reduce((sum, x) => sum + x, 0);
    },
  }),
  nativeNumericChoice({
    key: "two-circumcenter-sides-triangle-areas",
    title: "현 양쪽에 올 수 있는 외심과 삼각형의 두 넓이",
    grade: "중2",
    section: "삼각형의 외심",
    difficulty: "심화상",
    basis:
      "수직이등분선 위에서 외심이 밑변의 어느 쪽에 있느냐에 따라 두 높이가 나오는 것을 확인한다.",
    make(rng) {
      const k = intBetween(rng, 2, 17);
      return {
        parameters: { k },
        stem: `$\\overline{\\mathrm{AB}}=${6 * k}$인 삼각형 $\\mathrm{ABC}$에서 점 $\\mathrm{C}$는 선분 $\\overline{\\mathrm{AB}}$의 수직이등분선 위에 있고, 외접원의 반지름은 $${5 * k}$이다. 외심에서 직선 $\\overleftrightarrow{\\mathrm{AB}}$까지의 거리는 $${4 * k}$이다. 가능한 삼각형의 서로 다른 넓이를 모두 더하면?`,
        answer: 30 * k * k,
        distractors: [27 * k * k, 3 * k * k, 24 * k * k, 60 * k * k],
        solution: `외심은 점 $\\mathrm{A},\\mathrm{B}$로부터 같은 거리에 있어 $\\overline{\\mathrm{AB}}$의 수직이등분선 위에 놓인다. 선분의 중점으로부터 외심까지의 길이는 $${4 * k}$이고, 그 수직이등분선과 외접원의 교점들은 외심에서 각각 $${5 * k}$만큼 떨어진다. 따라서 $\\mathrm{C}$에서 밑변까지의 거리는 $${5 * k}-${4 * k}=${k}$ 또는 $${5 * k}+${4 * k}=${9 * k}$이다. 같은 밑변을 갖는 두 삼각형의 넓이를 더하면 $\\dfrac12\\times${6 * k}\\times(${k}+${9 * k})=${30 * k * k}$이다.`,
      };
    },
    solve(stem) {
      const [base, r, h] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+).*반지름은 \$(\d+)\$이다.*거리는 \$(\d+)\$/,
      );
      const heights = [Math.abs(h - r), h + r];
      return (base * (heights[0] + heights[1])) / 2;
    },
  }),
  nativeNumericChoice({
    key: "incenter-angle-offset",
    title: "내심에서 본 각과 꼭짓각의 차로 다른 각 구하기",
    grade: "중2",
    section: "삼각형의 내심",
    difficulty: "심화중",
    choiceUnit: "^\\circ",
    basis:
      "내심이 꼭짓각을 이등분한다는 성질로 두 안쪽 삼각형의 각 관계를 차례로 구한다.",
    make(rng) {
      const d = intBetween(rng, 41, 54),
        B = 2 * intBetween(rng, 13, 20);
      return {
        parameters: { d, B },
        stem: `삼각형 $\\mathrm{ABC}$의 내심을 $\\mathrm{I}$라 한다. $\\angle\\mathrm{BIC}$는 $\\angle\\mathrm{BAC}$보다 $${d}^\\circ$ 크고, $\\angle\\mathrm{ABC}=${B}^\\circ$이다. $\\angle\\mathrm{AIC}$의 크기는?`,
        answer: 90 + B / 2,
        distractors: [180 - B / 2, 90 - B / 2, 180 - d, B / 2],
        solution: `$\\mathrm{I}$는 내심이므로 삼각형 $\\mathrm{IBC}$에서 $\\angle\\mathrm{IBC}$와 $\\angle\\mathrm{BCI}$의 합은 $(180^\\circ-\\angle\\mathrm{BAC})/2$이다. 따라서 $\\angle\\mathrm{BIC}=90^\\circ+\\angle\\mathrm{BAC}/2$이다. 주어진 각의 차를 적용하면 $\\angle\\mathrm{BAC}=${180 - 2 * d}^\\circ$이다. 같은 방법으로 삼각형 $\\mathrm{AIC}$에서 $\\angle\\mathrm{IAC}+\\angle\\mathrm{ACI}=(180^\\circ-${B}^\\circ)/2$이므로 $\\angle\\mathrm{AIC}=${90 + B / 2}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [d, B] = readNumbers(
        stem,
        /보다 \$(\d+)\^\\circ\$ 크고.*\\mathrm\{ABC\}=(\d+)\^\\circ/,
      );
      for (let A = 1; A + B < 180; A++) {
        const C = 180 - A - B;
        if (180 - (B + C) / 2 - A === d) return 180 - (A + C) / 2;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "parallelogram-triangle-perimeters",
    title: "두 대각선과 나뉜 삼각형의 둘레에서 원래 둘레 계산",
    grade: "중2",
    section: "평행사변형의 성질",
    difficulty: "심화중",
    basis:
      "대각선이 서로 이등분된다는 성질로 두 삼각형에 공통으로 들어간 반대각선 길이를 걷어낸다.",
    make(rng) {
      const [a, b, c] = pick(rng, [
        [3, 4, 5],
        [5, 12, 13],
        [8, 15, 17],
      ]);
      const k = 2 * intBetween(rng, 2, 8);
      const diagonal = c * k;
      const sum = (a + b) * k;
      return {
        parameters: { a, b, k },
        stem: `평행사변형 $\\mathrm{ABCD}$의 두 대각선은 점 $\\mathrm{O}$에서 만난다. 두 대각선의 길이의 합은 $${2 * diagonal}$이고, 삼각형 $\\mathrm{AOB}$와 삼각형 $\\mathrm{BOC}$의 둘레는 각각 $${diagonal + a * k}$, $${diagonal + b * k}$이다. 평행사변형 $\\mathrm{ABCD}$의 둘레는?`,
        answer: 2 * sum,
        distractors: [
          sum,
          2 * sum + 2 * diagonal,
          2 * sum - 2 * diagonal,
          2 * (sum + 2 * diagonal),
        ],
        solution: `평행사변형의 대각선은 서로를 이등분한다. 따라서 $\\overline{\\mathrm{OA}}+\\overline{\\mathrm{OB}}=\\overline{\\mathrm{OB}}+\\overline{\\mathrm{OC}}=${diagonal}$이다. 두 삼각형의 둘레에서 이 길이를 각각 빼면 $\\overline{\\mathrm{AB}}=${a * k}$, $\\overline{\\mathrm{BC}}=${b * k}$이다. 평행사변형의 마주 보는 변은 길이가 같으므로 둘레는 $2(${a * k}+${b * k})=${2 * sum}$이다.`,
      };
    },
    solve(stem) {
      const [diagonals, p, q] = readNumbers(
        stem,
        /길이의 합은 \$(\d+)\$이고.*둘레는 각각 \$(\d+)\$, \$(\d+)\$/,
      );
      return 2 * (p + q - diagonals);
    },
  }),
  nativeNumericChoice({
    key: "parallelogram-fourth-point-positive-abscissa",
    title: "세 점에서 순서를 바꾸어 찾는 평행사변형의 넷째 점",
    grade: "중2",
    section: "평행사변형이 되는 조건",
    difficulty: "심화상",
    basis:
      "세 점 중 어느 것을 대각선의 같은 쌍으로 놓는지가 정해지지 않아 세 후보를 모두 만들고 좌표 조건을 적용한다.",
    make(rng) {
      const b = intBetween(rng, 2, 7),
        c = b + intBetween(rng, 2, 7);
      const k = intBetween(rng, 3, 8),
        h = k + intBetween(rng, 2, 8);
      return {
        parameters: { b, c, h, k },
        stem: `세 점 $\\mathrm{A}(0,0)$, $\\mathrm{B}(${b},${h})$, $\\mathrm{C}(${c},${k})$와 서로 다른 점 $\\mathrm{D}$가 어떤 순서로 평행사변형의 네 꼭짓점이 된다. $\\mathrm{D}$의 $x$좌표가 양수인 경우에 가능한 $\\mathrm{D}$의 $y$좌표를 모두 더하면?`,
        answer: 2 * k,
        distractors: [h + k, k - h, 2 * h, 0],
        solution: `평행사변형에서는 두 대각선의 중점이 같으며, 이 조건이 성립하면 평행사변형이다. $\\mathrm{D}$와 마주 보는 점이 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$인 경우를 차례로 쓰면 $\\mathrm{D}$의 좌표는 $(${b + c},${h + k})$, $(${c - b},${k - h})$, $(${b - c},${h - k})$이다. 처음 두 후보만 $x$좌표가 양수이므로 세로좌표를 더하면 $${h + k}+(${k - h})=${2 * k}$이다.`,
      };
    },
    solve(stem) {
      const [b, h, c, k] = readNumbers(
        stem,
        /\\mathrm\{B\}\((\d+),(\d+)\)\$, \$\\mathrm\{C\}\((\d+),(\d+)\)/,
      );
      const vertices = [
        [0, 0],
        [b, h],
        [c, k],
      ];
      let sum = 0;
      for (let x = 1; x <= b + c; x++)
        for (let y = -h - k; y <= h + k; y++)
          if (
            vertices.some(
              ([u, v], i) =>
                x + u === vertices[(i + 1) % 3][0] + vertices[(i + 2) % 3][0] &&
                y + v === vertices[(i + 1) % 3][1] + vertices[(i + 2) % 3][1],
            )
          )
            sum += y;
      return sum;
    },
  }),
  nativeNumericChoice({
    key: "rectangle-diagonals-adjacent-angle-gap",
    title: "직사각형의 두 대각선이 이루는 각의 차",
    grade: "중2",
    section: "직사각형, 마름모, 정사각형",
    difficulty: "심화중",
    choiceUnit: "^\\circ",
    basis:
      "이웃한 교각의 합과 차로 한 각을 정하고, 직사각형 대각선 성질에서 나오는 이등변삼각형의 밑각을 구한다.",
    make(rng) {
      const t = intBetween(rng, 3, 14);
      return {
        parameters: { t },
        stem: `직사각형 $\\mathrm{ABCD}$의 두 대각선은 $\\mathrm{O}$에서 만난다. $\\angle\\mathrm{AOB}$는 $\\angle\\mathrm{AOD}$보다 $${4 * t}^\\circ$ 크다. $\\angle\\mathrm{OAB}$는?`,
        answer: 45 - t,
        distractors: [45 + t, 90 - 2 * t, 90 + 2 * t, 45 - 2 * t],
        solution: `$\\overrightarrow{\\mathrm{OB}}$와 $\\overrightarrow{\\mathrm{OD}}$는 반대 방향이므로 두 각의 합은 $180^\\circ$이다. 차가 $${4 * t}^\\circ$이므로 $\\angle\\mathrm{AOB}=${90 + 2 * t}^\\circ$이다. 직사각형의 대각선은 길이가 같고 서로 이등분하므로 $\\overline{\\mathrm{OA}}=\\overline{\\mathrm{OB}}$이다. 따라서 두 밑각의 크기가 같아서 $\\angle\\mathrm{OAB}=\\dfrac{180^\\circ-${90 + 2 * t}^\\circ}2=${45 - t}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [diff] = readNumbers(stem, /\\mathrm\{AOD\}\$보다 \$(\d+)\^\\circ/);
      for (let base = 1; base < 90; base++) {
        const obtuse = 180 - 2 * base;
        if (obtuse - (180 - obtuse) === diff) return base;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "trapezoid-width-two-projection-records",
    title: "등변사다리꼴의 수선과 둘레에서 윗변 복원",
    grade: "중2",
    section: "등변사다리꼴, 여러 가지 사각형",
    difficulty: "심화상",
    basis:
      "두 평행변의 길이 차를 양쪽의 같은 수평 길이로 나누고, 옆변과 수평 조각 기록의 두 경우를 각각 대조한다.",
    make(rng) {
      const base = 20 * intBetween(rng, 3, 10),
        d = 2 * intBetween(rng, 1, 4);
      const P = 2 * base + 4 * d;
      const first = base - 2 * d,
        second = base - 3 * d;
      return {
        parameters: { base, d, P },
        stem: `등변사다리꼴 $\\mathrm{ABCD}$의 윗변 $\\overline{\\mathrm{AD}}$가 밑변 $\\overline{\\mathrm{BC}}$보다 짧다. $\\mathrm{A},\\mathrm{D}$에서 밑변에 내린 수선의 발을 각각 $\\mathrm{E},\\mathrm{F}$라 하고 자연수 $x$에 대해 $\\overline{\\mathrm{BE}}=x$라 한다. 밑변 길이는 $${base}$, 둘레는 $${P}$이다. 옆변의 길이가 $2x+${d}$였는지 또는 $3x-${d}$였는지 기록이 흐리다. 이 중 적어도 한 조건을 만족하는 윗변의 길이를 모두 더하면?`,
        answer: first + second,
        distractors: [first, second, 2 * base, 2 * base - 4 * d],
        solution: `두 밑각이 같고 수선 길이도 같으므로 양쪽 직각삼각형이 합동이다. 따라서 $\\overline{\\mathrm{BE}}=\\overline{\\mathrm{FC}}=x$이고 윗변은 $${base}-2x$이다. 옆변이 $2x+${d}$이면 둘레는 $${2 * base}+2x+${2 * d}$이므로 $x=${d}$이다. 옆변이 $3x-${d}$이면 둘레는 $${2 * base}+4x-${2 * d}$이므로 $x=${(3 * d) / 2}$이다. 두 경우 모두 옆변이 $x$보다 길어 양의 높이를 만들 수 있다. 윗변은 각각 $${first},${second}$이므로 합은 $${first + second}$이다.`,
      };
    },
    solve(stem) {
      const [base, P, a, b] = readNumbers(
        stem,
        /밑변 길이는 \$(\d+)\$, 둘레는 \$(\d+)\$이다.*길이가 \$2x\+(\d+)\$.*\$3x-(\d+)\$/,
      );
      const tops = new Set<number>();
      for (let x = 1; x < base / 2; x++) {
        const top = base - 2 * x;
        if (
          [2 * x + a, 3 * x - b].some(
            (side) => side > x && base + top + 2 * side === P,
          )
        )
          tops.add(top);
      }
      return [...tops].reduce((sum, x) => sum + x, 0);
    },
  }),
  nativeNumericChoice({
    key: "parallel-area-two-orders-of-points",
    title: "평행선 사이 넓이 관계에서 중간 두 점의 순서 찾기",
    grade: "중2",
    section: "평행선과 삼각형의 넓이",
    difficulty: "심화상",
    basis:
      "공통 높이에서 넓이가 밑변 길이에 비례함을 이용하고, 중간점 두 개의 순서가 다른 경우를 따로 계산한다.",
    make(rng) {
      const d = intBetween(rng, 3, 8),
        s = intBetween(rng, 2 * d + 2, 2 * d + 11);
      return {
        parameters: { d, s },
        stem: `점 $\\mathrm{B},\\mathrm{C}$는 모두 선분 $\\overline{\\mathrm{AD}}$의 양 끝점 사이에 있다. 점 $\\mathrm{P},\\mathrm{Q}$는 직선 $\\overleftrightarrow{\\mathrm{AD}}$와 평행한 다른 직선 위에 있다. 삼각형 $\\mathrm{PAD}$의 넓이는 $${2 * s}$, 삼각형 $\\mathrm{PBC}$의 넓이는 $${2 * d}$이며 삼각형 $\\mathrm{PAB}$와 삼각형 $\\mathrm{QCD}$의 넓이는 서로 같다. 삼각형 $\\mathrm{PAC}$와 삼각형 $\\mathrm{PBD}$의 넓이의 합으로 가능한 값을 모두 더하면?`,
        answer: 4 * s,
        distractors: [2 * (s - d), 2 * (s + d), 2 * d, 4 * s + 2 * d],
        solution: `점 $\\mathrm{P}$와 $\\mathrm{Q}$에서 직선 $\\overleftrightarrow{\\mathrm{AD}}$까지의 거리는 같다. 따라서 $\\mathrm{QCD}$의 넓이는 $\\mathrm{PCD}$의 넓이와도 같다. 삼각형 $\\mathrm{PAB}$와 $\\mathrm{PAC}$의 넓이를 각각 $u,v$라 하면, $\\mathrm{PCD}$의 넓이는 $${2 * s}-v$라서 $u+v=${2 * s}$이다. 또 $\\mathrm{B},\\mathrm{C}$ 중 어느 쪽이 먼저 오는지에 따라 $\\mathrm{PBC}$의 넓이는 두 넓이의 차의 절댓값이므로 $|u-v|=${2 * d}$이다. 따라서 $v$는 $${s - d}$ 또는 $${s + d}$이다. $\\mathrm{PBD}$의 넓이도 $${2 * s}-u=v$이므로 구하려는 두 합은 $${2 * (s - d)}$와 $${2 * (s + d)}$이고, 다시 더하면 $${4 * s}$이다.`,
      };
    },
    solve(stem) {
      const [total, d] = readNumbers(
        stem,
        /\\mathrm\{PAD\}\$의 넓이는 \$(\d+)\$, 삼각형 \$\\mathrm\{PBC\}\$의 넓이는 \$(\d+)\$/,
      );
      const outcomes = new Set<number>();
      for (let a = 1; a < total; a++)
        for (let b = 1; b < total; b++)
          if (Math.abs(a - b) === d && a === total - b)
            outcomes.add(b + total - a);
      return [...outcomes].reduce((sum, x) => sum + x, 0);
    },
  }),
];
