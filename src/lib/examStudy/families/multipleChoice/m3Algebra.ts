import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const square = (n: number) => Number.isInteger(Math.sqrt(n));

const irrationalCases = [5, 7, 9, 12, 15, 16, 20, 21, 24, 25].flatMap((shift) =>
  [8, 12, 16, 20, 24, 28, 32].flatMap((extra) =>
    [46, 52, 57, 63, 69, 75].flatMap((last) => {
      const audit = [0, 0, 0, 0];
      let firstPair = 0;
      for (let n = 1; n <= last; n++) {
        const flags = [square(n), square(n + shift), square(n + shift + extra)];
        audit[flags.filter(Boolean).length]++;
        if (flags[0] !== flags[1]) firstPair++;
      }
      const [, proper, two, three] = audit;
      const wrong = [
        proper + two + three,
        two + three,
        firstPair,
        last - proper,
      ];
      if (two === 0 || proper === 0 || new Set([proper, ...wrong]).size !== 5)
        return [];
      return [{ shift, extra, last, proper, wrong }];
    }),
  ),
);

export const M3_ALGEBRA_MCQ = [
  nativeNumericChoice({
    key: "two-square-roots-one-shift",
    title: "두 제곱근이 자연수가 되는 제곱수 후보",
    grade: "중3",
    section: "제곱근의 뜻과 성질",
    difficulty: "심화중",
    basis:
      "처음 제곱근의 범위를 제곱수 후보로 바꾸고, 다른 제곱근까지 자연수가 되는 후보를 찾아 합산한다.",
    make(rng) {
      const k = intBetween(rng, 2, 17);
      const first = 2 * k + 2;
      const second = 3 * k + 2;
      const diff = second ** 2 - first ** 2;
      const lo = first - 1;
      const hi = first + 1;
      return {
        parameters: { lo, hi, diff },
        stem: `자연수 $n$에 대하여 $${lo}\\leq\\sqrt n\\leq ${hi}$이고, $\\sqrt n$과 $\\sqrt{n+${diff}}$가 모두 자연수이다. 조건을 만족하는 $n$의 값을 모두 더하면?`,
        answer: first ** 2,
        distractors: [
          lo ** 2,
          hi ** 2,
          second ** 2,
          lo ** 2 + first ** 2 + hi ** 2,
        ],
        solution: `$\\sqrt n$은 $${lo}$, $${first}$, $${hi}$ 중 하나이므로 $n$의 후보는 $${lo ** 2}$, $${first ** 2}$, $${hi ** 2}$이다. 각각에 $${diff}$를 더하면 $${lo ** 2 + diff}$, $${second ** 2}$, $${hi ** 2 + diff}$이다. 첫 번째 값은 $${second - 1}^2$과 $${second}^2$ 사이, 세 번째 값은 $${second}^2$과 $${second + 1}^2$ 사이에 있다. 가운데 값만 완전제곱수이므로 가능한 $n$은 $${first ** 2}$이다.`,
      };
    },
    solve(stem) {
      const [lo, hi, diff] = readNumbers(
        stem,
        /\$(\d+)\\leq\\sqrt n\\leq (\d+)\$.*\\sqrt\{n\+(\d+)\}/,
      );
      let sum = 0;
      for (let b = 1; b <= hi ** 2 + diff; b++) {
        const n = b ** 2 - diff;
        if (lo ** 2 <= n && n <= hi ** 2 && square(n)) sum += n;
      }
      return sum;
    },
  }),
  nativeNumericChoice({
    key: "exactly-two-irrational",
    title: "제곱근 세 개 중 정확히 두 개가 무리수가 되는 경우",
    grade: "중3",
    section: "무리수와 실수",
    difficulty: "심화상",
    basis:
      "서로 겹칠 수 있는 세 제곱수 조건을 각각 만들고, 두 조건 이상을 만족하는 후보를 제거한다.",
    make(rng) {
      const { shift, extra, last, proper, wrong } = pick(rng, irrationalCases);
      const shifts = [0, shift, shift + extra];
      const candidates = shifts.map((offset) => {
        const row = [];
        for (let root = 1; root ** 2 <= last + offset; root++) {
          const n = root ** 2 - offset;
          if (n >= 1) row.push(n);
        }
        return row;
      });
      const counts = new Map<number, number>();
      candidates.flat().forEach((n) => counts.set(n, (counts.get(n) ?? 0) + 1));
      const repeated = [...counts]
        .filter(([, count]) => count > 1)
        .map(([n]) => n)
        .sort((a, b) => a - b);
      return {
        parameters: { shifts, last },
        stem: `$1\\leq n\\leq ${last}$인 자연수 $n$에 대하여 $\\sqrt n$, $\\sqrt{n+${shift}}$, $\\sqrt{n+${shift + extra}}$ 중 정확히 두 수가 무리수이다. 가능한 $n$은 몇 개인가?`,
        answer: proper,
        distractors: [wrong[0], wrong[1], wrong[2], wrong[3]],
        solution: `자연수의 제곱근에서 제곱근 안의 수가 완전제곱수일 때만 유리수이다. 세 수가 차례로 유리수가 되는 $n$의 목록은 각각 $${candidates[0].join(", ")}$, $${candidates[1].join(", ")}$, $${candidates[2].join(", ")}$이다. 두 목록 이상에 나타나는 $${repeated.join(", ")}$은 유리수가 둘 이상이므로 모두 뺀다. 나머지 중 한 목록에만 있는 것이 정확히 두 수가 무리수인 경우이므로, $${candidates.map((r) => r.length).join("+")}$번의 등장에서 중복된 수의 등장 횟수 $${repeated.reduce((total, n) => total + counts.get(n)!, 0)}$를 빼면 $${proper}$개이다.`,
      };
    },
    solve(stem) {
      const [last, b, c] = readNumbers(
        stem,
        /1\\leq n\\leq (\d+)\$.*\\sqrt\{n\+(\d+)\}\$, \$\\sqrt\{n\+(\d+)\}/,
      );
      const squares = new Set(
        Array.from(
          { length: Math.floor(Math.sqrt(last + c)) },
          (_, i) => (i + 1) ** 2,
        ),
      );
      let found = 0;
      for (let n = 1; n <= last; n++)
        if ([n, n + b, n + c].filter((x) => squares.has(x)).length === 1)
          found++;
      return found;
    },
  }),
  nativeNumericChoice({
    key: "paired-conjugate-cancellation",
    title: "두 분모를 유리화한 뒤 가운데 근호 소거",
    grade: "중3",
    section: "근호를 포함한 식의 계산",
    difficulty: "심화중",
    basis:
      "각 분모를 유리화할 때 분자의 차를 약분하고 서로 다른 두 근호 항의 소거를 이용한다.",
    make(rng) {
      const a = intBetween(rng, 2, 7);
      const c = intBetween(rng, 2 * a + 1, 2 * a + 9);
      const d = pick(rng, [2, 3, 5, 6, 7]);
      const A = a * a * d;
      const C = c * c * d;
      const B = intBetween(rng, A + 1, C - 1);
      return {
        parameters: { A, B, C, d },
        stem: `$\\dfrac{${B - A}}{\\sqrt{${B}}+\\sqrt{${A}}}+\\dfrac{${C - B}}{\\sqrt{${C}}+\\sqrt{${B}}}=k\\sqrt{${d}}$일 때, $k$의 값은?`,
        answer: c - a,
        distractors: [c + a, c, a, a - c],
        solution: `첫 분수의 분자와 분모에 $\\sqrt{${B}}-\\sqrt{${A}}$를 곱하면 분모가 $${B - A}$가 되어 $\\sqrt{${B}}-\\sqrt{${A}}$가 남는다. 같은 방법으로 둘째 분수는 $\\sqrt{${C}}-\\sqrt{${B}}$가 된다. 두 식을 더하면 $\\sqrt{${B}}$ 항은 없어지고 $\\sqrt{${C}}-\\sqrt{${A}}=(${c}-${a})\\sqrt{${d}}$이므로 $k=${c - a}$이다.`,
      };
    },
    solve(stem) {
      const [u, B, A, v, C, B2, d] = readNumbers(
        stem,
        /\\dfrac\{(\d+)\}\{\\sqrt\{(\d+)\}\+\\sqrt\{(\d+)\}\}\+\\dfrac\{(\d+)\}\{\\sqrt\{(\d+)\}\+\\sqrt\{(\d+)\}\}=k\\sqrt\{(\d+)\}/,
      );
      const value =
        (u / (Math.sqrt(B) + Math.sqrt(A)) +
          v / (Math.sqrt(C) + Math.sqrt(B2))) /
        Math.sqrt(d);
      const candidate = Math.round(value);
      return Math.abs(value - candidate) < 1e-9 ? candidate : NaN;
    },
  }),
  nativeNumericChoice({
    key: "even-product-three-coefficients",
    title: "두 이차식의 곱에서 홀수 차수 항이 사라지는 경우",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화상",
    basis:
      "서로 다른 세 차수의 계수 조건을 결합하고 두 부호와 지수 조건으로 정수 후보를 모두 센다.",
    make(rng) {
      const m = intBetween(rng, 2, 7);
      const k = intBetween(rng, 3, 9);
      const high = m + k;
      const c = 2 * (m - 1) ** 2;
      const bMax = 2 * high ** 2 - c;
      return {
        parameters: { c, bMax },
        stem: `정수 $a,c,d$와 자연수 $b$가 $a\\ne 0$, $b\\leq ${bMax}$를 만족시킨다. $(x^2+ax+b)(x^2+cx+d)$를 전개하니 $x^3$항과 $x$항이 없고 $x^2$의 계수가 $${-2 * c}$이었다. 가능한 순서쌍 $(a,b)$는 몇 개인가?`,
        answer: 2 * (k + 1),
        distractors: [k + 1, 2 * (k + 2), 2 * k, 4 * (k + 1)],
        solution: `$x^3$의 계수는 $a+c$이므로 $c=-a$이다. $x$의 계수가 $ad+bc=a(d-b)=0$인데 $a\\ne 0$이므로 $d=b$이다. 이제 $x^2$의 계수 $b+d+ac$는 $2b-a^2=${-2 * c}$가 된다. 따라서 $a$는 짝수이고, $1\\leq b\\leq ${bMax}$에서 $${2 * (m - 1)}<|a|\\leq ${2 * high}$를 얻는다. 가능한 양의 $|a|$는 $${2 * m}$부터 $${2 * high}$까지의 짝수 $${k + 1}$개이다. 각 값은 $a$의 두 부호를 허용하고 $b$를 하나로 정하므로 답은 $${2 * (k + 1)}$개이다.`,
      };
    },
    solve(stem) {
      const [upper, coefficient] = readNumbers(
        stem,
        /b\\leq (\d+)\$.*\(x\^2\+ax\+b\)\(x\^2\+cx\+d\).*계수가 \$(-?\d+)\$/,
      );
      let count = 0;
      for (let b = 1; b <= upper; b++) {
        const atOne = 1 + coefficient + b ** 2;
        const asSquareDifference = (1 + b) ** 2 - atOne;
        if (asSquareDifference > 0 && square(asSquareDifference)) count += 2;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "shifted-polynomials-share-known-factors",
    title: "상수항을 바꾼 두 다항식의 인수로 계수 복원",
    grade: "중3",
    section: "인수분해",
    difficulty: "심화중",
    basis:
      "서로 다른 두 인수가 만들어 내는 영 조건을 옮긴 뒤 미지의 상수항을 제거한다.",
    make(rng) {
      const a = intBetween(rng, 10, 17);
      const gap = intBetween(rng, 2, 6);
      const b = a + gap;
      const k = intBetween(rng, 1, 4);
      const t = k * gap;
      return {
        parameters: { a, b, t },
        stem: `$P(x)=x^2+mx+n$이다. $P(x)+${t}$의 한 인수가 $x-${a}$이고, $P(x)-${t}$의 한 인수가 $x-${b}$일 때, $m$의 값은?`,
        answer: 2 * k - a - b,
        distractors: [-a - b, -a - b - 2 * k, k - a - b, 2 * k],
        solution: `$P(x)+${t}$는 $x-${a}$를 곱하는 식이므로 $x=${a}$이면 값이 $0$이다. 마찬가지로 $x=${b}$이면 $P(x)-${t}=0$이다. 따라서 $P(${b})-P(${a})=${2 * t}$이다. 두 값을 빼면 $n$이 없어지고 $(${b}-${a})(${b}+${a}+m)=${2 * t}$이므로 $m=${2 * k}-${a + b}=${2 * k - a - b}$이다.`,
      };
    },
    solve(stem) {
      const [u, a, v, b] = readNumbers(
        stem,
        /P\(x\)\+(\d+)\$의 한 인수가 \$x-(\d+)\$이고, \$P\(x\)-(\d+)\$의 한 인수가 \$x-(\d+)\$/,
      );
      for (let m = -2 * (a + b); m <= a + b; m++) {
        const n = -u - a * a - m * a;
        if (b * b + m * b + n === v) return m;
      }
      return NaN;
    },
  }),
];
