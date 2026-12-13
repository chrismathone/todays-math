import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_STATISTICS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "replace-extreme-mean-and-median",
    title: "측정값 하나를 고친 뒤 평균과 중앙값의 차",
    grade: "중1",
    section: "대푯값",
    difficulty: "심화중",
    basis:
      "수정된 합으로 평균을 구하고 관측값의 순서를 다시 정해 중앙값을 비교한다.",
    make(rng) {
      const u = intBetween(rng, 1, 8);
      const d = 5 * u;
      const a = intBetween(rng, 4 * d + 1, 4 * d + 21);
      const list = [a - 4 * d, a - d, a, a + 2 * d, a + 3 * d];
      return {
        parameters: { a, d },
        stem: `자료 $${list.join(", ")}$ 중 가장 작은 값 $${a - 4 * d}$가 잘못 적혀 있어 $${a + 5 * d}$로 고쳤다. 새 자료의 평균에서 중앙값을 빼면?`,
        answer: -u,
        distractors: [u, -2 * d, 9 * u, 0],
        solution: `고친 값을 포함하여 작은 순서대로 놓으면 $${[a - d, a, a + 2 * d, a + 3 * d, a + 5 * d].join(", ")}$이다. 가운데 세 번째 값이므로 중앙값은 $${a + 2 * d}$이다. 평균은 다섯 값의 합 $${5 * a + 9 * d}$를 $5$로 나눈 $${a + 9 * u}$이다. 따라서 평균에서 중앙값을 빼면 $${a + 9 * u}-${a + 2 * d}=${-u}$이다.`,
      };
    },
    solve(stem) {
      const match = stem.match(
        /자료 \$([\d, ]+)\$ 중 가장 작은 값 \$(\d+)\$가 잘못 적혀 있어 \$(\d+)\$/,
      );
      if (!match) return NaN;
      const list = match[1].split(", ").map(Number);
      list[list.indexOf(Number(match[2]))] = Number(match[3]);
      list.sort((a, b) => a - b);
      return list.reduce((sum, x) => sum + x, 0) / list.length - list[2];
    },
  }),
  nativeNumericChoice({
    key: "missing-leaf-order-statistics",
    title: "빠진 잎을 복원하여 두 순위의 실제 값 비교",
    grade: "중1",
    section: "줄기와 잎 그림",
    difficulty: "심화중",
    basis:
      "줄기와 잎에서 수를 복원한 뒤 둘째 줄의 합으로 빠진 잎을 찾고 전체 순위에 다시 적용한다.",
    make(rng) {
      const t = intBetween(rng, 1, 8);
      const leaf = intBetween(rng, 4, 7);
      const sum = 40 * (t + 1) + 11 + leaf;
      return {
        parameters: { t, leaf },
        stem: `다음 줄기와 잎 그림에서 줄기는 십의 자리, 잎은 일의 자리이다. 줄기 $${t}$의 잎은 $1, 3, 5, 8$이고, 줄기 $${t + 1}$의 잎은 $0, 2, k, 9$이다. $2<k<9$이고 둘째 줄 네 자료의 합이 $${sum}$일 때, 전체에서 두 번째로 큰 값과 두 번째로 작은 값의 차는?`,
        answer: 7 + leaf,
        distractors: [leaf - 3, 16, 5 + leaf, 18],
        solution: `둘째 줄의 자료는 $${10 * (t + 1)},${10 * (t + 1) + 2},${10 * (t + 1)}+k,${10 * (t + 1) + 9}$이다. 합이 $${sum}$이므로 $k=${leaf}$이다. 전체에서 두 번째로 큰 값은 둘째 줄에서 두 번째로 큰 $${10 * (t + 1) + leaf}$이고, 두 번째로 작은 값은 첫째 줄의 두 번째 값 $${10 * t + 3}$이다. 따라서 차는 $${7 + leaf}$이다.`,
      };
    },
    solve(stem) {
      const [first, second, total] = readNumbers(
        stem,
        /줄기 \$(\d+)\$의 잎은 \$1, 3, 5, 8\$이고, 줄기 \$(\d+)\$의 잎은 \$0, 2, k, 9\$.*합이 \$(\d+)\$/,
      );
      for (let k = 3; k < 9; k++) {
        const right = [0, 2, k, 9].map((l) => 10 * second + l);
        if (right.reduce((sum, x) => sum + x, 0) !== total) continue;
        const values = [
          ...right,
          ...[1, 3, 5, 8].map((l) => 10 * first + l),
        ].sort((a, b) => a - b);
        return values[6] - values[1];
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "combined-frequency-with-partial-totals",
    title: "두 도수분포표의 부분합으로 합친 계급 도수 복원",
    grade: "중1",
    section: "도수분포표",
    difficulty: "심화중",
    basis:
      "전체 도수와 겹치는 구간의 누적 도수를 이용해 두 표에서 같은 계급을 찾고 합친다.",
    make(rng) {
      const a = intBetween(rng, 2, 8);
      const b = intBetween(rng, 9, 14);
      const c = intBetween(rng, 2, 7);
      const x = intBetween(rng, 2, 8);
      const y = intBetween(rng, 15, 22);
      const z = x + intBetween(rng, 1, 5);
      return {
        parameters: { a, b, c, x, y, z },
        stem: `두 반의 기록은 $0$ 이상 $10$ 미만, $10$ 이상 $20$ 미만, $20$ 이상 $30$ 미만인 세 계급에 모두 속한다. 가반은 전체 $${a + b + c}$명 중 $10$ 미만이 $${a}$명, $20$ 이상이 $${c}$명이다. 나반은 $10$ 미만이 $${x}$명, $20$ 미만이 $${x + y}$명, 그 밖의 학생은 $${z}$명이다. 두 반을 합친 도수분포표에서 $10$ 이상 $20$ 미만 계급의 도수는?`,
        answer: b + y,
        distractors: [b, y, b + x + y, b + y + z],
        solution: `가반의 가운데 계급은 전체에서 양 끝 계급을 뺀 $${a + b + c}-${a}-${c}=${b}$명이다. 나반의 $20$ 미만은 첫 계급과 가운데 계급을 합한 수이므로 가운데 계급은 $${x + y}-${x}=${y}$명이다. 두 반의 같은 계급끼리 더하면 $${b}+${y}=${b + y}$명이다.`,
      };
    },
    solve(stem) {
      const [total, first, last, below10, below20] = readNumbers(
        stem,
        /가반은 전체 \$(\d+)\$명 중 \$10\$ 미만이 \$(\d+)\$명, \$20\$ 이상이 \$(\d+)\$명이다\. 나반은 \$10\$ 미만이 \$(\d+)\$명, \$20\$ 미만이 \$(\d+)\$명/,
      );
      return total + below20 - (first + last + below10);
    },
  }),
  nativeNumericChoice({
    key: "histograms-equal-area-different-widths",
    title: "계급 너비가 다른 두 히스토그램의 도수 역산",
    grade: "중1",
    section: "히스토그램",
    difficulty: "심화상",
    basis:
      "같은 넓이도 계급 너비가 다르면 도수는 달라진다는 점을 전체와 부분 구간에 각각 적용한다.",
    make(rng) {
      const k = intBetween(rng, 2, 8);
      const m = 5 * k + intBetween(rng, 1, 7);
      return {
        parameters: { k, m },
        stem: `가반과 나반의 히스토그램에서 가로축과 세로축의 눈금 간격은 각각 두 반에서 같다. 세로축은 모두 도수이고, 계급의 너비는 가반이 $10$, 나반이 $5$이다. 두 히스토그램에서 전체 직사각형의 넓이 합은 같고, 값이 $20$ 미만인 계급들이 차지하는 넓이의 비는 가반과 나반이 $1:2$이다. 가반은 전체 $${m}$명이고 나반에서 $20$ 미만이 $${4 * k}$명일 때, 두 반에서 $20$ 이상인 학생은 몇 명인가?`,
        answer: 3 * m - 5 * k,
        distractors: [3 * m - 6 * k, 2 * m - 4 * k, m - k, 2 * m - 5 * k],
        solution: `각 히스토그램에서 넓이의 합은 계급 너비에 도수의 합을 곱한 값이다. 너비가 나반의 $2$배인 가반의 전체 넓이가 나반과 같으므로 전체 도수는 나반이 가반의 $2$배인 $${2 * m}$명이다. $20$ 미만인 계급만 보면 나반의 넓이는 $5\\times${4 * k}=${20 * k}$이고 가반의 넓이는 그 절반인 $${10 * k}$이다. 이 값을 가반의 계급 너비 $10$으로 나누면 가반의 $20$ 미만인 학생은 $${k}$명이다. 따라서 두 반 전체 $${3 * m}$명에서 $20$ 미만인 $${5 * k}$명을 빼면 $${3 * m - 5 * k}$명이다.`,
      };
    },
    solve(stem) {
      const [a, b, m, low] = readNumbers(
        stem,
        /너비는 가반이 \$(\d+)\$, 나반이 \$(\d+)\$이다.*가반은 전체 \$(\d+)\$명이고 나반에서 \$20\$ 미만이 \$(\d+)\$명/,
      );
      return (a * m) / b + m - low - (b * low) / (2 * a);
    },
  }),
  nativeNumericChoice({
    key: "frequency-polygon-area-gap",
    title: "도수분포다각형의 넓이에서 빠진 꼭짓점 높이 복원",
    grade: "중1",
    section: "도수분포다각형",
    difficulty: "심화중",
    basis:
      "이웃한 꼭짓점 사이의 사다리꼴을 합해 도수와 다각형 넓이의 관계를 도출한다.",
    make(rng) {
      const w = intBetween(rng, 4, 13);
      const a = intBetween(rng, 3, 8);
      const c = intBetween(rng, 9, 13);
      const b = c + intBetween(rng, 3, 9);
      const area = w * (a + b + c);
      return {
        parameters: { w, a, c, area },
        stem: `도수분포다각형의 꼭짓점은 왼쪽부터 $(0,0)$, $(${w},${a})$, $(${2 * w},t)$, $(${3 * w},${c})$, $(${4 * w},0)$이다. 이 도수분포다각형과 가로축 사이의 넓이가 $${area}$일 때, 가장 큰 도수와 가장 작은 양의 도수의 차는?`,
        answer: b - a,
        distractors: [b, c - a, b + c, a + b + c],
        solution: `이웃한 꼭짓점 사이의 사다리꼴 넓이는 높이 두 개의 합에 $\\dfrac{${w}}2$를 곱한 값이다. 세 양의 높이는 왼쪽과 오른쪽 사다리꼴에 한 번씩 들어가므로 전체 넓이는 $${w}(${a}+t+${c})$이다. 이 값이 $${area}$이므로 $t=${b}$이다. 가장 큰 도수는 $${b}$, 가장 작은 양의 도수는 $${a}$라서 차는 $${b - a}$이다.`,
      };
    },
    solve(stem) {
      const [x1, a, x2, x3, c, x4, S] = readNumbers(
        stem,
        /\$\(0,0\)\$, \$\((\d+),(\d+)\)\$, \$\((\d+),t\)\$, \$\((\d+),(\d+)\)\$, \$\((\d+),0\)\$.*넓이가 \$(\d+)\$/,
      );
      for (let t = 1; t <= 2 * S; t++) {
        const coords = [
          [0, 0],
          [x1, a],
          [x2, t],
          [x3, c],
          [x4, 0],
        ];
        const twice = coords
          .slice(1)
          .reduce(
            (sum, [x, y], i) => sum + (x - coords[i][0]) * (y + coords[i][1]),
            0,
          );
        if (twice === 2 * S) return Math.max(a, t, c) - Math.min(a, t, c);
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "pooled-relative-frequency-integer-totals",
    title: "두 반과 전체 상대도수를 만족하는 학생 수",
    grade: "중1",
    section: "상대도수",
    difficulty: "심화상",
    basis:
      "합친 상대도수로 두 반의 크기 비율을 복원하고, 각 반의 도수가 정수가 되는 전체 인원을 센다.",
    make(rng) {
      const lo = intBetween(rng, 3, 8);
      const count = intBetween(rng, 3, 7);
      const hi = lo + count;
      return {
        parameters: { lo, hi },
        stem: `같은 설문에서 가반의 찬성 상대도수는 $0.2$, 나반은 $0.5$, 두 반을 합친 찬성 상대도수는 $0.3$이다. 전체 학생 수가 $${30 * lo}$명 초과 $${30 * hi}$명 이하일 때, 가능한 전체 학생 수는 몇 가지인가?`,
        answer: count,
        distractors: [count - 1, count + 1, 2 * count, 5 * count],
        solution: `가반과 나반 인원수를 각각 $a,b$라 하면 $0.2a+0.5b=0.3(a+b)$에서 $a=2b$이다. 가반 찬성 인원 $2b/5$와 나반 찬성 인원 $b/2$가 모두 정수이려면 $b$는 $10$의 배수여야 한다. 전체 인원은 $3b$이므로 $30$의 배수이다. 주어진 범위의 해당 배수는 $${30 * (lo + 1)}$부터 $${30 * hi}$까지 $${count}$가지이다.`,
      };
    },
    solve(stem) {
      const [lo, hi] = readNumbers(
        stem,
        /전체 학생 수가 \$(\d+)\$명 초과 \$(\d+)\$명 이하/,
      );
      let total = 0;
      for (let n = lo + 1; n <= hi; n++) {
        for (let a = 1; a < n; a++) {
          const b = n - a;
          if (a % 5 === 0 && b % 2 === 0 && 2 * a + 5 * b === 3 * n) {
            total++;
            break;
          }
        }
      }
      return total;
    },
  }),
];
