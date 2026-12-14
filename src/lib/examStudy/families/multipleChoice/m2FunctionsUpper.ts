import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_FUNCTIONS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "piecewise-two-applications-preimages",
    title: "두 번 적용한 함수값에서 처음 입력 두 개 찾기",
    grade: "중2",
    section: "함수와 함숫값",
    difficulty: "심화중",
    basis:
      "짝수·홀수에 다른 규칙을 두 번 적용하고, 같은 함수값이 나오는 두 입력을 직접 확인한다.",
    make(rng) {
      const d = 2 * intBetween(rng, 2, 7),
        u = d + intBetween(rng, 2, 9);
      const T = 4 * u + d + 2,
        even = T - 2 * d,
        odd = 2 * u + 1;
      return {
        parameters: { d, T },
        stem: `자연수 $n$이 짝수이면 $f(n)=n+${d}$, 홀수이면 $f(n)=2n$이다. $f(f(n))=${T}$를 만족하는 모든 자연수 $n$의 합은?`,
        answer: even + odd,
        distractors: [even, odd, T, even + odd + d],
        solution: `$n$이 짝수이면 $${d}$도 짝수라서 $f(n)$이 다시 짝수이다. 따라서 $f(f(n))=n+${2 * d}$이고 $n=${even}$이다. $n$이 홀수이면 $f(n)=2n$은 짝수이므로 $f(f(n))=2n+${d}$, 따라서 $n=${odd}$이다. 두 결과가 각각 처음에 가정한 홀짝과 일치하므로 합은 $${even + odd}$이다.`,
      };
    },
    solve(stem) {
      const [d, T] = readNumbers(
        stem,
        /f\(n\)=n\+(\d+)\$.*f\(f\(n\)\)=(\d+)\$/,
      );
      const f = (n: number) => (n % 2 === 0 ? n + d : 2 * n);
      let sum = 0;
      for (let n = 1; n <= T; n++) if (f(f(n)) === T) sum += n;
      return sum;
    },
  }),
  nativeNumericChoice({
    key: "signed-intercepts-from-area-and-ratio",
    title: "절편의 절댓값 비와 삼각형 넓이로 두 절편 찾기",
    grade: "중2",
    section: "일차함수의 그래프와 절편",
    difficulty: "심화중",
    basis:
      "부호를 구별하여 절편을 축 위 선분 길이로 바꾼 뒤 넓이와 길이의 비를 함께 사용한다.",
    make(rng) {
      const a = intBetween(rng, 4, 17);
      return {
        parameters: { area: a * a },
        stem: `어떤 일차함수의 그래프에서 $x$절편은 음수이고 $y$절편은 양수이다. $y$절편은 $x$절편의 절댓값의 $2$배이고 그래프와 두 좌표축이 만드는 삼각형의 넓이는 $${a * a}$이다. $y$절편에서 $x$절편을 빼면?`,
        answer: 3 * a,
        distractors: [a, 2 * a, 4 * a, 3 * a * a],
        solution: `$x$절편을 $-t$라 하면 $y$절편은 $2t$이다. 두 축 위의 선분 길이는 $t$와 $2t$이므로 삼각형의 넓이는 $t\\times2t\\div2=t^2$이다. $t^2=${a * a}$이고 $t>0$이므로 $t=${a}$이다. 따라서 두 절편의 차는 $${2 * a}-(-${a})=${3 * a}$이다.`,
      };
    },
    solve(stem) {
      const [ratio, area] = readNumbers(
        stem,
        /절댓값의 \$(\d+)\$배.*삼각형의 넓이는 \$(\d+)\$/,
      );
      for (let x = 1; x <= area; x++)
        if (ratio * x * x === 2 * area) return x * (ratio + 1);
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "line-slope-two-signed-intercept-bands",
    title: "한 점을 지나는 직선의 기울기와 절편 범위",
    grade: "중2",
    section: "일차함수의 그래프의 성질",
    difficulty: "심화상",
    basis:
      "한 점을 지나는 직선의 절편을 기울기로 나타내고 기울기의 부호에 상관없이 두 떨어진 구간을 처리한다.",
    make(rng) {
      const p = intBetween(rng, 2, 5),
        q = intBetween(rng, 3, 8);
      const t = intBetween(rng, 4, 10);
      const lo = 2 * p,
        hi = (t + 1) * p;
      const actual =
        Math.floor((q - lo) / p) -
        Math.ceil((q - hi) / p) +
        1 +
        Math.floor((q + hi) / p) -
        Math.ceil((q + lo) / p) +
        1 -
        Number(lo <= q && q <= hi);
      return {
        parameters: { p, q, lo, hi },
        stem: `그래프 $y=ax+b$가 점 $(${p},${q})$를 지나고 $a$는 $0$이 아닌 정수이다. $y$절편의 절댓값이 $${lo}$ 이상 $${hi}$ 이하일 때, 가능한 기울기 $a$는 몇 개인가?`,
        answer: actual,
        distractors: [actual - 1, actual + 1, actual + 2, 2 * (hi - lo + 1)],
        solution: `점 $(${p},${q})$를 지나므로 절편은 $b=${q}-${p}a$이다. 절댓값 조건은 $${lo}\\leq ${q}-${p}a\\leq ${hi}$ 또는 $-${hi}\\leq ${q}-${p}a\\leq -${lo}$이다. 두 범위를 각각 $a$에 대해 정리하면, 가능한 정수는 $${Math.ceil((q - hi) / p)}$부터 $${Math.floor((q - lo) / p)}$까지와 $${Math.ceil((q + lo) / p)}$부터 $${Math.floor((q + hi) / p)}$까지이다. 이 범위에서 $a=0$은 제외하므로 총 $${actual}$개이다.`,
      };
    },
    solve(stem) {
      const [p, q, lo, hi] = readNumbers(
        stem,
        /점 \$\((\d+),(\d+)\)\$.*절댓값이 \$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      let count = 0;
      for (let b = -hi; b <= hi; b++)
        if (lo <= Math.abs(b) && b !== q && (q - b) % p === 0) count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "line-through-two-dependent-readings",
    title: "두 점으로 직선을 정해 다른 입력의 함숫값 찾기",
    grade: "중2",
    section: "일차함수의 식 구하기",
    difficulty: "심화중",
    basis:
      "가로 간격이 서로 다른 위치에서 기울기와 절편을 차례로 찾아 음의 가로좌표에 적용한다.",
    make(rng) {
      const a = intBetween(rng, 3, 8),
        b = intBetween(rng, 2, 7),
        m = intBetween(rng, 2, 6),
        k = intBetween(rng, 6, 12),
        q = intBetween(rng, 2, 5);
      const y1 = k - m * a,
        y2 = k + m * b,
        target = k - m * (a + q);
      return {
        parameters: { a, b, m, k, q },
        stem: `일차함수 $f(x)$의 그래프가 두 점 $(-${a},${y1})$, $(${b},${y2})$를 지난다. $f(-${a + q})$의 값은?`,
        answer: target,
        distractors: [target - k, y1, y1 - q, y2 + m * q],
        solution: `두 점의 세로좌표 차는 $${y2 - y1}$이고 가로좌표 차는 $${a + b}$이므로 기울기는 $${m}$이다. $f(x)=${m}x+c$에 점 $(-${a},${y1})$를 넣으면 $c=${k}$이다. 따라서 $f(-${a + q})=${m}\\times(-${a + q})+${k}=${target}$이다.`,
      };
    },
    solve(stem) {
      const [x1, y1, x2, y2, x] = readNumbers(
        stem,
        /\$f\(x\)\$의 그래프가 두 점 \$\((-\d+),(-?\d+)\)\$, \$\((\d+),(-?\d+)\)\$를 지난다\. \$f\((-\d+)\)\$/,
      );
      return ((x2 - x) * y1 + (x - x1) * y2) / (x2 - x1);
    },
  }),
  nativeNumericChoice({
    key: "melting-and-matching-two-lengths",
    title: "두 양초의 길이 관측값에서 같아지는 시각 찾기",
    grade: "중2",
    section: "일차함수의 활용(온도, 길이)",
    difficulty: "심화중",
    basis:
      "한 양초는 두 시점에서 줄어드는 속도를 복원하고, 다른 양초의 일차식과 비교한다.",
    make(rng) {
      const a = intBetween(rng, 4, 7),
        b = intBetween(rng, 1, 3);
      const t = intBetween(rng, 6, 14),
        initial = 8 * a * t;
      const other = initial - (a - b) * t;
      const offset = intBetween(rng, 2, 4);
      return {
        parameters: { a, b, t, initial, offset },
        stem: `양초 가와 나를 동시에 켰더니 두 양초의 길이는 각각 일정한 속도로 줄어들었다. 가는 $${offset}$분 후 $${initial - a * offset}\\,\\mathrm{mm}$, $${offset + 3}$분 후 $${initial - a * (offset + 3)}\\,\\mathrm{mm}$였다. 나는 켜기 전 길이가 $${other}\\,\\mathrm{mm}$이고 $1$분에 $${b}\\,\\mathrm{mm}$씩 줄어든다. 두 양초의 길이가 같아지는 때는 켠 지 몇 분 후인가?`,
        answer: t,
        distractors: [t - offset, t + offset, 2 * t, 3 * t],
        solution: `가는 $3$분 동안 $${3 * a}\\,\\mathrm{mm}$ 짧아졌으므로 $1$분에 $${a}\\,\\mathrm{mm}$씩 줄어든다. 처음 길이는 $${offset}$분 후 길이에 $${a * offset}\\,\\mathrm{mm}$를 더한 $${initial}\\,\\mathrm{mm}$이다. 켠 지 $x$분 후 두 길이는 $${initial}-${a}x$와 $${other}-${b}x$이므로 이를 같게 놓으면 $x=${t}$이다. 이때 두 양초는 아직 길이가 양수이다.`,
      };
    },
    solve(stem) {
      const [t1, y1, t2, y2, b, d] = readNumbers(
        stem,
        /가는 \$(\d+)\$분 후 \$(\d+)\\,\\mathrm\{mm\}\$, \$(\d+)\$분 후 \$(\d+)\\,\\mathrm\{mm\}\$.*길이가 \$(\d+)\\,\\mathrm\{mm\}\$이고 \$1\$분에 \$(\d+)\\,\\mathrm\{mm\}/,
      );
      for (let t = 0; t <= b + y1; t++) {
        const first = y1 + ((y2 - y1) * (t - t1)) / (t2 - t1);
        if (first > 0 && first === b - d * t) return t;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "moving-markers-measure-from-opposite-ends",
    title: "기준점이 다른 두 거리의 일차함수",
    grade: "중2",
    section: "일차함수의 활용(속력, 도형, 기타)",
    difficulty: "심화중",
    basis:
      "같은 방향으로 움직이는 두 사람의 거리를 서로 반대쪽 끝점에서 재므로 기울기의 부호를 구별한다.",
    make(rng) {
      const a = intBetween(rng, 3, 6),
        b = intBetween(rng, 7, 10),
        t = intBetween(rng, 5, 12);
      const init = intBetween(rng, 14, 29),
        D = 2 * init + (a + b) * t;
      return {
        parameters: { a, b, t, init },
        stem: `선분 $\\overline{\\mathrm{AB}}$ 길이가 $${D}\\,\\mathrm{m}$인 길에서 가는 $\\mathrm{A}$를 출발해 $\\mathrm{B}$ 쪽으로 분속 $${a}\\,\\mathrm{m}$로 움직인다. 나는 $\\mathrm{A}$에서 $${2 * init}\\,\\mathrm{m}$ 떨어진 곳에서 동시에 출발해 $\\mathrm{B}$ 쪽으로 분속 $${b}\\,\\mathrm{m}$로 움직인다. 가에서 $\\mathrm{A}$까지의 거리와 나에서 $\\mathrm{B}$까지의 거리가 같아지는 때는 출발 후 몇 분인가?`,
        answer: t,
        distractors: [t - 2, t + 2, 2 * t, t + init],
        solution: `출발 후 $x$분일 때 가의 $\\mathrm{A}$까지의 거리는 $${a}x$이다. 나의 $\\mathrm{A}$까지의 거리는 $${2 * init}+${b}x$이므로, $\\mathrm{B}$까지의 거리는 $${D}-(${2 * init}+${b}x)$이다. 두 거리가 같은 조건은 $${a}x=${D}-(${2 * init}+${b}x)$이며, 이를 풀면 $x=${t}$이다.`,
      };
    },
    solve(stem) {
      const [D, a, init, b] = readNumbers(
        stem,
        /길이가 \$(\d+)\\,\\mathrm\{m\}\$.*분속 \$(\d+)\\,\\mathrm\{m\}\$.*에서 \$(\d+)\\,\\mathrm\{m\}\$ 떨어진.*분속 \$(\d+)\\,\\mathrm\{m\}/,
      );
      return (D - init) / (a + b);
    },
  }),
  nativeNumericChoice({
    key: "equation-coefficients-from-parallel-graph",
    title: "평행과 점의 조건을 식의 계수로 변환",
    grade: "중2",
    section: "일차함수와 일차방정식",
    difficulty: "심화중",
    basis:
      "일차방정식의 그래프를 일차함수 꼴로 고쳐 평행 조건과 한 점의 좌표를 적용한다.",
    make(rng) {
      const m = intBetween(rng, 2, 6),
        b = intBetween(rng, 2, 5),
        x = intBetween(rng, 2, 6);
      const y = m * x + intBetween(rng, 3, 8);
      const a = -b * m,
        c = a * x + b * y;
      return {
        parameters: { m, b, x, y },
        stem: `일차방정식 $ax+${b}y=c$의 그래프가 $y=${m}x+1$의 그래프와 평행하고 점 $(${x},${y})$를 지난다. $c-a$의 값은?`,
        answer: c - a,
        distractors: [c, c + a, a, 2 * c - a],
        solution: `일차방정식을 $y=-\\dfrac a{${b}}x+\\dfrac c{${b}}$로 바꾸면 기울기는 $-\\dfrac a{${b}}$이다. 평행하므로 이 값이 $${m}$이라 $a=${a}$이다. 점 $(${x},${y})$를 넣으면 $c=${a}\\times${x}+${b}\\times${y}=${c}$이다. 따라서 $c-a=${c}-(${a})=${c - a}$이다.`,
      };
    },
    solve(stem) {
      const [b, m, x, y] = readNumbers(
        stem,
        /ax\+(\d+)y=c\$.*y=(\d+)x\+1\$.*점 \$\((\d+),(\d+)\)/,
      );
      const intercept = y - m * x;
      return b * (intercept + m);
    },
  }),
  nativeNumericChoice({
    key: "intersection-after-horizontal-shift",
    title: "한 그래프를 가로로 옮긴 뒤 교점의 좌표",
    grade: "중2",
    section: "일차함수의 그래프와 연립방정식의 해",
    difficulty: "심화중",
    basis:
      "평행이동을 한 식에만 반영하고, 두 그래프의 교점과 연립방정식의 해를 연결한다.",
    make(rng) {
      const a = intBetween(rng, 2, 5),
        b = a + intBetween(rng, 2, 5);
      const d = b - a,
        k = intBetween(rng, 2, 4),
        t = intBetween(rng, a * k + 2, a * k + 8);
      const first = intBetween(rng, 2, 8) + d * t;
      const second = first - d * (t - a * k);
      const shift = d * k;
      return {
        parameters: { a, b, first, second, shift, t },
        stem: `두 그래프 $y=${a}x+${first}$, $y=${b}x+${second}$ 중 첫 그래프만 왼쪽으로 $${shift}$만큼 평행이동했다. 이동한 그래프와 둘째 그래프의 교점의 $x$좌표는?`,
        answer: t,
        distractors: [t - a * k, t - 2 * a * k, t + shift, t + 2 * shift],
        solution: `첫 그래프를 왼쪽으로 $${shift}$만큼 옮기면 $x$ 대신 $x+${shift}$를 넣은 $y=${a}(x+${shift})+${first}$가 된다. 이동 후 식과 둘째 식의 오른쪽을 같게 놓으면 $${b - a}x=${d * t}$이다. 따라서 새 교점의 $x$좌표는 $${t}$이다.`,
      };
    },
    solve(stem) {
      const [a, c, b, d, s] = readNumbers(
        stem,
        /y=(\d+)x\+(\d+)\$, \$y=(\d+)x\+(\d+)\$.*왼쪽으로 \$(\d+)\$/,
      );
      return (c + a * s - d) / (b - a);
    },
  }),
];
