import type { ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  frac,
  given,
  listed,
  lowest,
  numberAnswer,
  numberValue,
  plus,
  poly,
  type Q,
  q,
  readSurd,
  rootAt,
  shown,
  surd,
  surdAnswer,
  tail,
  times,
} from "./algebraShared";
import { defineHigh, nonzero, range, tuples, once } from "./core";
import { baseText } from "./exponent";
import { log } from "./logarithm";
import {
  labelledAnswer,
  oneIn,
  readDistinctRoots,
  readLabelled,
  rootsAnswer,
  squareFree,
} from "./solutions";

const basic = {
  grade: "대수" as const,
  strand: "수열" as const,
  unit: "등차수열과 등비수열",
};
const sums = { ...basic, unit: "수열의 합" };
const inductive = { ...basic, unit: "수열의 귀납적 정의" };
const SEQUENCE = "수열 $\\{a_{n}\\}$";
const ARITHMETIC = `등차${SEQUENCE}`;
const GEOMETRIC = `등비${SEQUENCE}`;
const GENERAL = "의 일반항 $a_{n}$을 구하시오.";
const VALUE = "값을 구하시오.";

const at = (name: string, k: number | string, t: boolean) =>
  t
    ? `${name}_{${k}}`
    : `${name}_${typeof k === "number" || k.length === 1 ? k : `(${k})`}`;
const raised = (b: string, e: string, t: boolean) =>
  t ? `${b}^{${e}}` : `${b}^(${e})`;
const by = (t: boolean) => (t ? " \\times " : "×");
/** 첫 네 항과 줄임표. */
const terms = (values: readonly string[], t: boolean) =>
  [...values, t ? "\\cdots" : "…"].join(t ? ",\\ " : ", ");
const sumOf = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

// ───────────────────────── 일반항을 적는 답 ─────────────────────────

/** n 의 다항식 — 정규형은 높은 차수부터의 정수 계수. */
const polynomialOf = (head: (t: boolean) => string) =>
  shown(
    "expression",
    (v, t) => `${head(t)}${poly(v, t, "n")}`,
    (v) => v.length > 0 && v.length <= 5 && (v.length === 1 || v[0] !== 0),
  );
const general = polynomialOf((t) => `${at("a", "n", t)}=`);
const inN = polynomialOf(() => "");
const evaluate = (v: readonly number[], n: number) =>
  v.reduce((sum, c) => sum * n + c, 0);

const powerOf = (r: number, k: number) => r ** k;
/** a·r^(n−1). a 가 r 의 거듭제곱이면 한 거듭제곱으로 모은다. */
function geometricText(
  [an, ad, rn, rd]: readonly number[],
  t: boolean,
): string {
  const [a, r] = [an / ad, rn / rd];
  const base = baseText(rn, rd, t);
  // 밑이 음수면 앞의 부호가 헷갈려 +일 때(와 −1 배일 때)만 모은다.
  for (const s of [1, -1])
    for (const k of range(0, rn < 0 && s < 0 ? 0 : 6))
      if (close(a, s * powerOf(r, k)))
        return `${s < 0 ? "-" : ""}${raised(base, poly([1, k - 1], t, "n"), t)}`;
  return `${frac(an, ad, t)}${by(t)}${raised(base, poly([1, -1], t, "n"), t)}`;
}
const isGeometric = ([an, ad, rn, rd]: readonly number[]) =>
  lowest(an, ad) &&
  lowest(rn, rd) &&
  an !== 0 &&
  rn !== 0 &&
  Math.abs(rn) !== rd;
const geometricGeneral = shown(
  "expression",
  (v, t) => `${at("a", "n", t)}=${geometricText(v, t)}`,
  (v) => v.length === 4 && isGeometric(v),
);

// ───────────────────────── 등차수열 ─────────────────────────

const arithmeticGeneral = defineHigh({
  ...basic,
  id: "alg-arithmetic-general",
  title: "등차수열의 일반항",
  description: "첫째항과 공차를 찾아 일반항을 세웁니다.",
  domain: () =>
    tuples(range(-15, 20).flatMap((a) => nonzero(9).map((d) => [a, d]))),
  prompt: ([a, d]) =>
    both(
      (t) =>
        terms(
          range(0, 3).map((i) => String(a + i * d)),
          t,
        ),
      `다음 ${ARITHMETIC}${GENERAL}`,
    ),
  solve: ([a, d]) => general.write(d, a - d),
  check([a, d], answer) {
    const v = general.read(answer);
    return (
      v !== null &&
      v.length === 2 &&
      range(1, 6).every(
        (n) => evaluate(v, n) === a + sumOf(Array(n - 1).fill(d)),
      )
    );
  },
});

/** [a, d, p, m]: 제p항과 제m항을 준다. */
const ARITHMETIC_PAIRS = once(() =>
  range(-12, 15).flatMap((a) =>
    nonzero(6).flatMap((d) =>
      range(2, 8).flatMap((p) =>
        range(p + 2, 14)
          .filter((m) => oneIn(6, a, d, p, m))
          .map((m) => [a, d, p, m]),
      ),
    ),
  ),
);
const givenPair = ([a, d, p, m]: readonly number[], t: boolean) => [
  `${at("a", p, t)}=${a + (p - 1) * d}`,
  `${at("a", m, t)}=${a + (m - 1) * d}`,
];
const FIRST_DIFFERENCE = ["첫째항", "공차"];
const arithmeticPair = defineHigh({
  ...basic,
  id: "alg-arithmetic-two-terms",
  title: "두 항으로 첫째항과 공차 구하기",
  description:
    "두 항의 차를 항의 번호의 차로 나누어 공차를 구한 뒤 첫째항을 구합니다.",
  domain: () => tuples(ARITHMETIC_PAIRS()),
  prompt: (v) =>
    both(
      (t) => listed(givenPair(v, t), t),
      `${ARITHMETIC}이 다음을 만족시킬 때, 첫째항과 공차를 차례로 구하시오.`,
    ),
  solve: ([a, d]) =>
    labelledAnswer(FIRST_DIFFERENCE, [
      [a, 1],
      [d, 1],
    ]),
  check([a, d, p, m], answer) {
    const v = readLabelled(answer, FIRST_DIFFERENCE);
    if (!v || v[0][1] !== 1 || v[1][1] !== 1) return false;
    const list = range(1, m).map((n) => v[0][0] + (n - 1) * v[1][0]);
    return list[p - 1] === a + (p - 1) * d && list[m - 1] === a + (m - 1) * d;
  },
});
const arithmeticTerm = defineHigh({
  ...basic,
  id: "alg-arithmetic-term",
  title: "두 항으로 등차수열의 다른 항 구하기",
  description: "공차를 먼저 구해 묻는 항의 값을 계산합니다.",
  domain: () =>
    tuples(
      ARITHMETIC_PAIRS().flatMap((v) =>
        [10, 12, 15, 18, 20, 25, 30]
          .filter((k) => k > v[3] && oneIn(4, k, ...v))
          .map((k) => [...v, k]),
      ),
    ),
  prompt: (v) =>
    both(
      (t) => listed(givenPair(v, t), t),
      `${ARITHMETIC}이 다음을 만족시킬 때, $a_{${v[4]}}$의 값을 구하시오.`,
    ),
  solve: ([a, d, , , k]) => numberAnswer(a + (k - 1) * d),
  // 세 점이 한 직선 위에 있는가(기울기가 같은가).
  check([a, d, p, m, k], answer) {
    const [u, v] = [a + (p - 1) * d, a + (m - 1) * d];
    return (numberValue(answer) - u) * (m - p) === (v - u) * (k - p);
  },
});

const linear = (v: readonly number[], t: boolean) => poly(v, t);
const arithmeticMean = defineHigh({
  ...basic,
  id: "alg-arithmetic-mean",
  title: "등차중항",
  description: "가운데 항의 2배가 양 끝 항의 합과 같음을 이용합니다.",
  domain: () =>
    tuples(
      [1, 2, 3].flatMap((a) =>
        [1, 2, 3].flatMap((c) =>
          [1, 2, 3, 4, 5].flatMap((e) =>
            range(-4, 4).flatMap((b) =>
              range(-4, 5).flatMap((d) =>
                range(-5, 9)
                  .filter((f) => {
                    const m = 2 * c - a - e;
                    const n = b + f - 2 * d;
                    if (m === 0 || n % m !== 0 || Math.abs(n / m) > 9)
                      return false;
                    if (!oneIn(12, a, b, c, d, e, f)) return false;
                    // 공차가 0 인 것은 뺀다.
                    return (c - a) * (n / m) + d - b !== 0;
                  })
                  .map((f) => [a, b, c, d, e, f]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, d, e, f]) =>
    both(
      (t) =>
        listed([linear([a, b], t), linear([c, d], t), linear([e, f], t)], t),
      "다음 세 수가 이 순서대로 등차수열을 이룰 때, $x$의 값을 구하시오.",
    ),
  solve: ([a, b, c, d, e, f]) => numberAnswer(b + f - 2 * d, 2 * c - a - e),
  check([a, b, c, d, e, f], answer) {
    const x = numberValue(answer);
    return close(c * x + d - (a * x + b), e * x + f - (c * x + d));
  },
});

const arithmeticSum = defineHigh({
  ...basic,
  id: "alg-arithmetic-sum",
  title: "등차수열의 합",
  description: "첫째항과 공차 또는 끝항으로 합을 구합니다.",
  // [0, a, d, n] 첫째항 · 공차 · [1, a, d, n] 첫째항 · 끝항
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        range(-10, 15).flatMap((a) =>
          nonzero(6).flatMap((d) =>
            [8, 9, 10, 11, 12, 15, 16, 20]
              .filter((n) => a !== 0 && oneIn(3, mode, a, d, n))
              .map((n) => [mode, a, d, n]),
          ),
        ),
      ),
    ),
  prompt: ([mode, a, d, n]) =>
    both(
      (t) =>
        listed(
          [
            `${at("a", 1, t)}=${a}`,
            mode ? `${at("a", n, t)}=${a + (n - 1) * d}` : `d=${d}`,
          ],
          t,
        ),
      mode
        ? `${ARITHMETIC}이 다음을 만족시킬 때, 첫째항부터 제$${n}$항까지의 합을 구하시오.`
        : `공차가 $d$인 ${ARITHMETIC}이 다음을 만족시킬 때, 첫째항부터 제$${n}$항까지의 합을 구하시오.`,
    ),
  solve: ([, a, d, n]) => numberAnswer(n * (2 * a + (n - 1) * d), 2),
  check: ([, a, d, n], answer) =>
    numberValue(answer) === sumOf(range(0, n - 1).map((i) => a + i * d)),
});

const sumToGeneral = defineHigh({
  ...basic,
  id: "alg-sum-to-general",
  title: "합으로 일반항 구하기",
  description:
    "제n항까지의 합에서 제(n−1)항까지의 합을 빼고, 첫째항도 그 식에 맞는지 확인합니다.",
  domain: () =>
    tuples(nonzero(6).flatMap((a) => range(-12, 12).map((b) => [a, b]))),
  prompt: ([a, b]) =>
    both(
      (t) => `${at("S", "n", t)}=${poly([a, b, 0], t, "n")}`,
      `${SEQUENCE}의 첫째항부터 제$n$항까지의 합 $S_{n}$이 다음과 같을 때, 일반항 $a_{n}$을 구하시오.`,
    ),
  solve: ([a, b]) => general.write(2 * a, b - a),
  // 일반항을 처음부터 더해 합과 견준다.
  check([a, b], answer) {
    const v = general.read(answer);
    return (
      v !== null &&
      range(1, 6).every(
        (n) =>
          sumOf(range(1, n).map((k) => evaluate(v, k))) === a * n * n + b * n,
      )
    );
  },
});

const sumExtremum = defineHigh({
  ...basic,
  id: "alg-arithmetic-sum-extremum",
  title: "등차수열의 합의 최댓값과 최솟값",
  description: "항의 부호가 바뀌는 곳을 찾아 그 앞까지 더합니다.",
  // 첫째항의 부호 s, 크기 a, 공차의 크기 d (부호는 반대)
  domain: () =>
    tuples(
      [1, -1].flatMap((s) =>
        range(8, 60).flatMap((a) =>
          range(2, 9)
            .filter((d) => a / d >= 2 && a / d <= 14 && oneIn(2, s, a, d))
            .map((d) => [s, a, d]),
        ),
      ),
    ),
  prompt: ([s, a, d]) =>
    both(
      (t) => listed([`${at("a", 1, t)}=${s * a}`, `d=${-s * d}`], t),
      `공차가 $d$인 ${ARITHMETIC}이 다음을 만족시킬 때, 첫째항부터 제$n$항까지의 합 $S_{n}$의 ${s > 0 ? "최댓값" : "최솟값"}을 구하시오.`,
    ),
  solve([s, a, d]) {
    const n = Math.floor(a / d) + 1;
    return numberAnswer(s * n * (2 * a - (n - 1) * d), 2);
  },
  check([s, a, d], answer) {
    let sum = 0;
    const all = range(0, 199).map((i) => (sum += s * (a - i * d)));
    return (
      numberValue(answer) === (s > 0 ? Math.max(...all) : Math.min(...all))
    );
  },
});

const termNumber = shown("expression", ([n], t) =>
  t ? `\\text{제}${n}\\text{항}` : `제${n}항`,
);
const whichTerm = defineHigh({
  ...basic,
  id: "alg-arithmetic-which-term",
  title: "등차수열에서 제몇 항인지 구하기",
  description: "일반항으로 방정식이나 부등식을 세웁니다.",
  // [0, a, d, k] 제k항의 값이 주어짐 · [1, a, d, 0] 처음으로 부호가 바뀌는 항
  domain: () =>
    tuples([
      ...range(-20, 20).flatMap((a) =>
        nonzero(7).flatMap((d) =>
          range(8, 40)
            .filter((k) => oneIn(14, a, d, k))
            .map((k) => [0, a, d, k]),
        ),
      ),
      ...[1, -1].flatMap((s) =>
        range(15, 100).flatMap((a) =>
          range(2, 9)
            .filter((d) => a / d >= 5 && a / d <= 30 && oneIn(2, s, a, d))
            .map((d) => [1, s * a, -s * d, 0]),
        ),
      ),
    ]),
  prompt: ([mode, a, d, k]) =>
    both(
      (t) =>
        listed(
          [
            `${at("a", 1, t)}=${a}`,
            `d=${d}`,
            ...(mode ? [] : [`${at("a", "k", t)}=${a + (k - 1) * d}`]),
          ],
          t,
        ),
      mode
        ? `공차가 $d$인 ${ARITHMETIC}이 다음을 만족시킬 때, 처음으로 ${d < 0 ? "음수" : "양수"}가 되는 항은 제몇 항인지 구하시오.`
        : `공차가 $d$인 ${ARITHMETIC}이 다음을 만족시킬 때, 자연수 $k$의 값을 구하시오.`,
    ),
  solve: ([mode, a, d, k]) =>
    mode
      ? termNumber.write(Math.floor(Math.abs(a) / Math.abs(d)) + 2)
      : numberAnswer(k),
  check([mode, a, d, k], answer) {
    const list = range(0, 60).map((i) => a + i * d);
    const place = list.findIndex((v) =>
      mode ? (d < 0 ? v < 0 : v > 0) : v === a + (k - 1) * d,
    );
    return mode
      ? termNumber.read(answer)?.join() === String(place + 1)
      : numberValue(answer) === place + 1;
  },
});

// ───────────────────────── 등비수열 ─────────────────────────

const RATIOS = [
  [2, 1],
  [3, 1],
  [4, 1],
  [5, 1],
  [-2, 1],
  [-3, 1],
  [1, 2],
  [1, 3],
  [-1, 2],
  [3, 2],
  [2, 3],
];
const ratioPower = (rn: number, rd: number, k: number): Q =>
  k >= 0 ? q(rn ** k, rd ** k) : q(rd ** -k, rn ** -k);
const termOf = (a: number, rn: number, rd: number, n: number): Q =>
  times([a, 1], ratioPower(rn, rd, n - 1));
const tidy = ([n, d]: Q, top = 1500, bottom = 81) =>
  Math.abs(n) <= top && d <= bottom;
const FIRSTS = [...nonzero(9), 12, 16, 18, 24, 27, 32, 48, 54, 64, 81, 96];

const geometricGeneralType = defineHigh({
  ...basic,
  id: "alg-geometric-general",
  title: "등비수열의 일반항",
  description: "첫째항과 공비를 찾아 일반항을 세웁니다.",
  domain: () =>
    tuples(
      RATIOS.flatMap(([rn, rd]) =>
        FIRSTS.filter(
          (a) =>
            tidy(termOf(a, rn, rd, 4), 700, rd === 1 ? 1 : 9) && a % rd === 0,
        ).map((a) => [a, rn, rd]),
      ),
    ),
  prompt: ([a, rn, rd]) =>
    both(
      (t) =>
        terms(
          range(1, 4).map((n) => frac(...termOf(a, rn, rd, n), t)),
          t,
        ),
      `다음 ${GEOMETRIC}${GENERAL}`,
    ),
  solve: ([a, rn, rd]) => geometricGeneral.write(a, 1, rn, rd),
  check([a, rn, rd], answer) {
    const v = geometricGeneral.read(answer);
    if (!v) return false;
    let real = a;
    return range(1, 5).every((n) => {
      const same = close((v[0] / v[1]) * (v[2] / v[3]) ** (n - 1), real);
      real = (real * rn) / rd;
      return same;
    });
  },
});

/** [a, rn, rd, p, m]: 제p항과 제m항. 번호의 차가 짝수면 공비가 양수라는 조건을 붙인다. */
const GEOMETRIC_PAIRS = once(() =>
  RATIOS.flatMap(([rn, rd]) =>
    FIRSTS.flatMap((a) =>
      range(2, 5).flatMap((p) =>
        [2, 3, 4]
          .filter(
            (gap) =>
              (gap === 3 || rn > 0) &&
              [p, p + gap].every((n) => tidy(termOf(a, rn, rd, n), 1000, 1)) &&
              oneIn(2, a, rn, rd, p, gap),
          )
          .map((gap) => [a, rn, rd, p, p + gap]),
      ),
    ),
  ),
);
const geometricGiven = ([a, rn, rd, p, m]: readonly number[], t: boolean) =>
  [p, m].map((n) => `${at("a", n, t)}=${frac(...termOf(a, rn, rd, n), t)}`);
const positiveRatio = ([, , , p, m]: readonly number[]) =>
  (m - p) % 2 ? "(단, 공비는 실수이다.)" : "(단, 공비는 양수이다.)";
const FIRST_RATIO = ["첫째항", "공비"];
const geometricPair = defineHigh({
  ...basic,
  id: "alg-geometric-two-terms",
  title: "두 항으로 첫째항과 공비 구하기",
  description: "두 항을 나누어 공비를 구한 뒤 첫째항을 구합니다.",
  domain: () => tuples(GEOMETRIC_PAIRS()),
  prompt: (v) =>
    both(
      (t) => listed(geometricGiven(v, t), t),
      `${GEOMETRIC}이 다음을 만족시킬 때, 첫째항과 공비를 차례로 구하시오. ${positiveRatio(v)}`,
    ),
  solve: ([a, rn, rd]) =>
    labelledAnswer(FIRST_RATIO, [
      [a, 1],
      [rn, rd],
    ]),
  check([a, rn, rd, p, m], answer) {
    const v = readLabelled(answer, FIRST_RATIO);
    if (!v) return false;
    const [first, r] = v.map(([n, d]) => n / d);
    if ((m - p) % 2 === 0 && r <= 0) return false;
    const given = (n: number) => a * (rn / rd) ** (n - 1);
    return [p, m].every((n) => close(first * r ** (n - 1), given(n)));
  },
});
const geometricTerm = defineHigh({
  ...basic,
  id: "alg-geometric-term",
  title: "두 항으로 등비수열의 다른 항 구하기",
  description: "공비를 먼저 구해 묻는 항의 값을 계산합니다.",
  domain: () =>
    tuples(
      GEOMETRIC_PAIRS().flatMap((v) =>
        range(1, 9)
          .filter(
            (k) =>
              k !== v[3] &&
              k !== v[4] &&
              tidy(termOf(v[0], v[1], v[2], k), 3000, 32),
          )
          .map((k) => [...v, k]),
      ),
    ),
  prompt: (v) =>
    both(
      (t) => listed(geometricGiven(v, t), t),
      `${GEOMETRIC}이 다음을 만족시킬 때, $a_{${v[5]}}$의 값을 구하시오. ${positiveRatio(v)}`,
    ),
  solve: ([a, rn, rd, , , k]) => numberAnswer(...termOf(a, rn, rd, k)),
  // 주어진 두 항에서 공비를 거듭제곱근으로 다시 구한다.
  check([a, rn, rd, p, m, k], answer) {
    const [u, v] = [p, m].map((n) => a * (rn / rd) ** (n - 1));
    const r = Math.sign(v / u) * Math.abs(v / u) ** (1 / (m - p));
    return close(numberValue(answer), u * r ** (k - p));
  },
});

const geometricMean = defineHigh({
  ...basic,
  id: "alg-geometric-mean",
  title: "등비중항",
  description: "가운데 항의 제곱이 양 끝 항의 곱과 같음을 이용합니다.",
  // [0, a, b, 0] a, x, b · [1, a, b, c] x+a, x+b, x+c
  domain: () =>
    tuples([
      ...range(1, 18).flatMap((a) =>
        range(a + 1, 50)
          .filter((b) => {
            const [, free] = squareFree(a * b);
            return free <= 6 && a * b <= 900 && (free === 1 || oneIn(4, a, b));
          })
          .flatMap((b) => [
            [0, a, b, 0],
            [0, -a, -b, 0],
          ]),
      ),
      ...range(-9, 9).flatMap((a) =>
        range(-9, 9).flatMap((b) =>
          range(-9, 12)
            .filter((c) => {
              const m = 2 * b - a - c;
              if (a === b || b === c || a === c || m === 0) return false;
              const x = (a * c - b * b) / m;
              return (
                Number.isInteger(x) &&
                Math.abs(x) <= 20 &&
                [a, b, c].every((n) => x + n !== 0) &&
                // x 하나만 쓰인 항이 있는 것을 앞세운다.
                (a * b * c === 0 || oneIn(4, a, b, c))
              );
            })
            .map((c) => [1, a, b, c]),
        ),
      ),
    ]),
  prompt: ([mode, a, b, c]) =>
    both(
      (t) =>
        listed(
          mode
            ? [linear([1, a], t), linear([1, b], t), linear([1, c], t)]
            : [String(a), "x", String(b)],
          t,
        ),
      `다음 세 수가 이 순서대로 등비수열을 이룰 때, 실수 $x$의 값을 ${mode ? "" : "모두 "}구하시오.`,
    ),
  solve([mode, a, b, c]) {
    if (mode) return rootsAnswer([rootAt(a * c - b * b, 2 * b - a - c)]);
    const [m, free] = squareFree(a * b);
    // [0, k, r, 1] 하나가 ± 두 근이다.
    return rootsAnswer([[0, m, free, 1]]);
  },
  check([mode, a, b, c], answer) {
    const roots = readDistinctRoots(answer);
    if (!roots || roots.length !== 1) return false;
    const [n, k, r, d] = roots[0];
    // 유리수 근 하나인가, ± 두 근인가가 꼴과 맞아야 한다.
    if ((k === 0) !== (mode === 1)) return false;
    return [1, -1].every((sign) => {
      const x = (n + sign * k * Math.sqrt(r)) / d;
      const [u, v, w] = mode ? [x + a, x + b, x + c] : [a, x, b];
      return u !== 0 && v !== 0 && close(v / u, w / v);
    });
  },
});

const geometricSumValue = (a: number, rn: number, rd: number, n: number): Q =>
  range(1, n).reduce((sum, k) => plus(sum, termOf(a, rn, rd, k)), [0, 1] as Q);
const geometricSum = defineHigh({
  ...basic,
  id: "alg-geometric-sum",
  title: "등비수열의 합",
  description: "첫째항과 공비로 합의 공식을 씁니다.",
  domain: () =>
    tuples(
      RATIOS.flatMap(([rn, rd]) =>
        FIRSTS.flatMap((a) =>
          range(4, 10)
            .filter(
              (n) =>
                tidy(geometricSumValue(a, rn, rd, n), 6000, 32) &&
                (rd === 1 || a > 0),
            )
            .map((n) => [a, rn, rd, n]),
        ),
      ),
    ),
  prompt: ([a, rn, rd, n]) =>
    both(
      (t) => listed([`${at("a", 1, t)}=${a}`, `r=${frac(rn, rd, t)}`], t),
      `공비가 $r$인 ${GEOMETRIC}이 다음을 만족시킬 때, 첫째항부터 제$${n}$항까지의 합을 구하시오.`,
    ),
  // a(rⁿ − 1)/(r − 1)
  solve([a, rn, rd, n]) {
    const top = plus(ratioPower(rn, rd, n), [-1, 1]);
    return numberAnswer(...times([a, 1], times(top, q(rd, rn - rd))));
  },
  check([a, rn, rd, n], answer) {
    let [sum, term] = [0, a];
    for (let i = 0; i < n; i++) {
      sum += term;
      term = (term * rn) / rd;
    }
    return close(numberValue(answer), sum);
  },
});

const blockSum = defineHigh({
  ...basic,
  id: "alg-sum-of-blocks",
  title: "일정한 개수씩 묶은 합으로 합 구하기",
  description: "같은 개수씩 묶은 합이 이루는 수열을 이용합니다.",
  // [0, n, u, e] 등차: 묶음의 합 u, u+e, u+2e · [1, n, u, R] 등비: u, uR, uR²
  domain: () =>
    tuples([
      ...[4, 5, 6, 8, 10].flatMap((n) =>
        nonzero(12).flatMap((k) =>
          range(-6, 6)
            .filter((d) => d !== 0 && oneIn(2, n, k, d))
            // 공차 d 인 수열의 묶음 합의 차는 n²d 이다.
            .map((d) => [0, n, k * n + ((n * (n - 1)) / 2) * d, n * n * d]),
        ),
      ),
      ...[2, 3, 4, 5, 10].flatMap((n) =>
        range(1, 24).flatMap((u) =>
          [2, 3, 4, 5, 6, 8, 9]
            .filter((R) => u * (1 + R + R * R) <= 1500 && oneIn(3, n, u, R))
            .map((R) => [1, n, u, R]),
        ),
      ),
    ]),
  prompt: ([mode, n, u, e]) =>
    both(
      (t) =>
        listed(
          [
            `${at("S", n, t)}=${u}`,
            `${at("S", 2 * n, t)}=${mode ? u + u * e : 2 * u + e}`,
          ],
          t,
        ),
      `${mode ? GEOMETRIC : ARITHMETIC}의 첫째항부터 제$n$항까지의 합 $S_{n}$이 다음을 만족시킬 때, $S_{${3 * n}}$의 값을 구하시오.`,
    ),
  solve: ([mode, , u, e]) =>
    numberAnswer(mode ? u * (1 + e + e * e) : 3 * u + 3 * e),
  // 조건에 맞는 수열을 실제로 만들어 더한다.
  check([mode, n, u, e], answer) {
    const [first, step] = mode
      ? [u / sumOf(range(0, n - 1).map((i) => e ** (i / n))), e ** (1 / n)]
      : [u / n - ((n - 1) * e) / (2 * n * n), e / (n * n)];
    const total = sumOf(
      range(0, 3 * n - 1).map((i) =>
        mode ? first * step ** i : first + i * step,
      ),
    );
    return close(numberValue(answer), total);
  },
});

// ───────────────────────── 수열의 합 ─────────────────────────

const sigma = (n: number | string, body: string, t: boolean) =>
  t ? `\\sum_{k=1}^{${n}}{${body}}` : `Σ_(k=1)^(${n}) ${body}`;
const inK = (v: readonly number[], t: boolean) => {
  const body = poly(v, t, "k");
  return v.filter((c) => c !== 0).length > 1 || body.startsWith("-")
    ? `(${body})`
    : body;
};
const direct = (n: number, f: (k: number) => number) =>
  sumOf(range(1, n).map(f));

const sigmaLinear = defineHigh({
  ...sums,
  id: "alg-sigma-linear",
  title: "합의 기호로 나타낸 일차식의 합",
  description: "자연수의 합의 공식을 이용합니다.",
  domain: () =>
    tuples(
      nonzero(6).flatMap((a) =>
        range(-9, 9).flatMap((b) =>
          [5, 6, 8, 9, 10, 12, 15, 20]
            .filter((n) => oneIn(2, a, b, n) && !(a < 0 && b < 0))
            .map((n) => [a, b, n]),
        ),
      ),
    ),
  prompt: ([a, b, n]) => both((t) => sigma(n, inK([a, b], t), t), VALUE),
  solve: ([a, b, n]) => numberAnswer((a * n * (n + 1)) / 2 + b * n),
  check: ([a, b, n], answer) =>
    numberValue(answer) === direct(n, (k) => a * k + b),
});

const sigmaPowers = defineHigh({
  ...sums,
  id: "alg-sigma-powers",
  title: "자연수의 거듭제곱의 합",
  description: "자연수의 거듭제곱의 합의 공식을 이용합니다.",
  // 계수 [k³, k², k, 상수] 와 n
  domain: () =>
    tuples(
      [
        ...[1, 2, 3].flatMap((a) =>
          range(-4, 4).flatMap((b) =>
            range(-4, 5).flatMap((c) =>
              range(4, 12)
                .filter((n) => oneIn(4, a, b, c, n))
                .map((n) => [0, a, b, c, n]),
            ),
          ),
        ),
        ...[1, 2].flatMap((a) =>
          [-1, 0, 1].flatMap((b) =>
            range(-3, 3).flatMap((c) =>
              range(4, 8).map((n) => [
                a,
                0,
                b * Math.abs(c) || 0,
                b ? 0 : c,
                n,
              ]),
            ),
          ),
        ),
      ].filter(
        (v, i, all) => all.findIndex((w) => w.join() === v.join()) === i,
      ),
    ),
  prompt: ([a, b, c, d, n]) =>
    both((t) => sigma(n, inK(a ? [a, b, c, d] : [b, c, d], t), t), VALUE),
  solve: ([a, b, c, d, n]) =>
    numberAnswer(
      a * ((n * (n + 1)) / 2) ** 2 +
        (b * n * (n + 1) * (2 * n + 1)) / 6 +
        (c * n * (n + 1)) / 2 +
        d * n,
    ),
  check: ([a, b, c, d, n], answer) =>
    numberValue(answer) === direct(n, (k) => evaluate([a, b, c, d], k)),
});

const sigmaProperties = defineHigh({
  ...sums,
  id: "alg-sigma-properties",
  title: "합의 기호의 성질",
  description: "합을 나누고 상수를 앞으로 꺼냅니다.",
  // [0, n, A, B, x, y, c]: Σ(xa+yb+c) · [1, n, P, Q, c, 0, 0]: Σa²=P, Σa=Q, Σ(a+c)²
  domain: () =>
    tuples([
      ...[5, 8, 10, 12, 15, 20].flatMap((n) =>
        nonzero(12).flatMap((A) =>
          nonzero(12).flatMap((B) =>
            [1, 2, 3].flatMap((x) =>
              [1, 2, -1, -2, -3].flatMap((y) =>
                range(-3, 4)
                  .filter((c) => oneIn(90, n, A, B, x, y, c))
                  .map((c) => [0, n, A, B, x, y, c]),
              ),
            ),
          ),
        ),
      ),
      ...[5, 8, 10, 12, 15, 20].flatMap((n) =>
        range(6, 40).flatMap((P) =>
          nonzero(8).flatMap((Q) =>
            nonzero(4)
              .filter((c) => 2 * P >= Q * Q && oneIn(20, n, P, Q, c))
              .map((c) => [1, n, P, Q, c, 0, 0]),
          ),
        ),
      ),
    ]),
  prompt([mode, n, A, B, x, y, c]) {
    const square = (body: string, t: boolean) =>
      t ? `${body}^{2}` : `${body}^2`;
    const [ak, bk] = [at("a", "k", true), at("b", "k", true)];
    return both(
      (t) => {
        const [a, b] = [at("a", "k", t), at("b", "k", t)];
        const one = (k: number, body: string) =>
          `${Math.abs(k) === 1 ? "" : Math.abs(k)}${body}`;
        return mode
          ? sigma(n, square(`(${a}${tail(x)})`, t), t)
          : sigma(
              n,
              `(${one(x, a)} ${y > 0 ? "+" : "-"} ${one(y, b)}${tail(c)})`,
              t,
            );
      },
      `${given(
        `${sigma(n, mode ? square(ak, true) : ak, true)}=${A}`,
        `${sigma(n, mode ? ak : bk, true)}=${B}`,
      )}일 때, 다음 식의 값을 구하시오.`,
    );
  },
  solve: ([mode, n, A, B, x, y, c]) =>
    numberAnswer(mode ? A + 2 * x * B + n * x * x : x * A + y * B + n * c),
  // 조건에 맞는 수열을 실제로 만든다.
  check([mode, n, A, B, x, y, c], answer) {
    const [a, b] = [Array(n).fill(0), Array(n).fill(0)] as number[][];
    if (mode) {
      const half = Math.sqrt(2 * A - B * B) / 2;
      [a[0], a[1]] = [B / 2 + half, B / 2 - half];
      return close(numberValue(answer), sumOf(a.map((v) => (v + x) ** 2)));
    }
    [a[0], b[n - 1]] = [A, B];
    return numberValue(answer) === sumOf(a.map((v, i) => x * v + y * b[i] + c));
  },
});

const sigmaGeneral = defineHigh({
  ...sums,
  id: "alg-sigma-general",
  title: "합을 문자로 된 식으로 나타내기",
  description: "합의 공식을 쓰고 전개하여 정리합니다.",
  // Σ(ak² + bk + c), 답이 정수 계수가 되는 것만
  domain: () =>
    tuples([
      ...nonzero(5).flatMap((b) => range(-9, 9).map((c) => [0, 2 * b, c])),
      ...[3, 6].flatMap((a) =>
        range(-8, 9).flatMap((b) =>
          range(-6, 6)
            .filter((c) => (a + b) % 2 === 0 && oneIn(a === 3 ? 2 : 4, a, b, c))
            .map((c) => [a, b, c]),
        ),
      ),
    ]),
  prompt: ([a, b, c]) =>
    both(
      (t) => sigma("n", inK([a, b, c], t), t),
      "다음 합을 $n$에 대한 식으로 나타내시오.",
    ),
  solve([a, b, c]) {
    const v = [a / 3, (a + b) / 2, a / 6 + b / 2 + c];
    return inN.write(...(a ? v : v.slice(1)).map(Math.round), 0);
  },
  check([a, b, c], answer) {
    const v = inN.read(answer);
    return (
      v !== null &&
      range(1, 7).every(
        (n) => evaluate(v, n) === direct(n, (k) => a * k * k + b * k + c),
      )
    );
  },
});

const partialFraction = defineHigh({
  ...sums,
  id: "alg-sigma-partial-fraction",
  title: "분수로 된 수열의 합",
  description: "한 분수를 두 분수의 차로 나타내어 이웃한 항을 소거합니다.",
  // [0, p, r, c, n] c/((pk+r)(pk+r+p)) · [1, 1, r, c, n] c/((k+r)(k+r+2))
  domain: () =>
    tuples([
      ...[1, 2, 3, 4].flatMap((p) =>
        range(1 - p, 4).flatMap((r) =>
          [1, 2, 3, 4]
            .filter((c) => c === 1 || c === p || c === 2)
            .flatMap((c) =>
              range(5, 20)
                .filter(
                  (n) =>
                    coprime(p, r) &&
                    oneIn(p === 1 ? 1 : 2, p, r, c, n) &&
                    q(c * n, (p + r) * (p * n + p + r))[1] <= 120,
                )
                .map((n) => [0, p, r, c, n]),
            ),
        ),
      ),
      ...[0, 1, 2].flatMap((r) =>
        [1, 2, 4].flatMap((c) =>
          range(5, 12)
            .filter((n) => (n + r + 1) * (n + r + 2) <= 200)
            .map((n) => [1, 1, r, c, n]),
        ),
      ),
    ]),
  prompt: ([mode, p, r, c, n]) =>
    both((t) => {
      const [x, y] = [inK([p, r], t), inK([p, r + (mode ? 2 : p)], t)];
      return sigma(n, t ? `\\frac{${c}}{${x}${y}}` : `${c}/(${x}${y})`, t);
    }, VALUE),
  solve([mode, p, r, c, n]) {
    if (!mode) return numberAnswer(c * n, (p + r) * (p * n + p + r));
    const v = [
      [1, r + 1],
      [1, r + 2],
      [-1, n + r + 1],
      [-1, n + r + 2],
    ].reduce((sum, x) => plus(sum, x as unknown as Q), [0, 1] as Q);
    return numberAnswer(...times(v, [c, 2]));
  },
  check: ([mode, p, r, c, n], answer) =>
    close(
      numberValue(answer),
      direct(n, (k) => c / ((p * k + r) * (p * k + r + (mode ? 2 : p)))),
    ),
});

const sigmaRadical = defineHigh({
  ...sums,
  id: "alg-sigma-radical",
  title: "근호가 있는 수열의 합",
  description: "분모를 유리화하여 이웃한 항을 소거합니다.",
  // 1/(√(pk+r) + √(pk+r+p)) → (√(pn+p+r) − √(p+r))/p. 순서가 바뀐 꼴은 s = 1
  domain: () =>
    tuples(
      [0, 1].flatMap((s) =>
        [1, 2, 3, 4].flatMap((p) =>
          range(1 - p, 8).flatMap((r) =>
            range(5, 60)
              .filter((n) => {
                const [low, high] = [
                  squareFree(p + r),
                  squareFree(p * n + p + r),
                ];
                return (
                  coprime(p, r) &&
                  (low[1] === 1 || high[1] === 1 || low[1] === high[1]) &&
                  high[1] <= 13 &&
                  oneIn(3, s, p, r, n)
                );
              })
              .map((n) => [s, p, r, n]),
          ),
        ),
      ),
    ),
  prompt: ([s, p, r, n]) =>
    both((t) => {
      const one = (e: number) => {
        const body = poly([p, e], t, "k");
        return t ? `\\sqrt{${body}}` : `√(${body})`;
      };
      const [x, y] = s ? [one(r + p), one(r)] : [one(r), one(r + p)];
      return sigma(n, t ? `\\frac{1}{${x} + ${y}}` : `1/(${x} + ${y})`, t);
    }, VALUE),
  solve([, p, r, n]) {
    const [low, high] = [squareFree(p + r), squareFree(p * n + p + r)];
    let [whole, k, free] = [0, 0, 1];
    for (const [m, f, sign] of [
      [...high, 1],
      [...low, -1],
    ]) {
      if (f === 1) whole += sign * m;
      else [k, free] = [k + sign * m, f];
    }
    return surdAnswer(surd(whole, k, free, p));
  },
  check: ([, p, r, n], answer) =>
    close(
      readSurd(answer),
      direct(n, (k) => 1 / (Math.sqrt(p * k + r) + Math.sqrt(p * k + r + p))),
    ),
});

const sigmaGeometric = defineHigh({
  ...sums,
  id: "alg-sigma-geometric",
  title: "등비수열이 포함된 합",
  description: "합을 나눈 뒤 첫째항과 공비를 찾아 등비수열의 합을 구합니다.",
  // Σ (a·r^(k+e) + c)
  domain: () =>
    tuples(
      [
        [2, 1],
        [3, 1],
        [4, 1],
        [-2, 1],
        [1, 2],
        [1, 3],
      ].flatMap(([rn, rd]) =>
        [1, 2, 3, 5].flatMap((a) =>
          [-1, 0, 1].flatMap((e) =>
            range(-3, 3).flatMap((c) =>
              range(4, 9)
                .filter((n) => {
                  const v = geometricSumValue(1, rn, rd, n);
                  return (
                    a !== Math.abs(rn) &&
                    Math.abs(v[0] / v[1]) * a * Math.abs(rn / rd) ** (e + 1) <=
                      4000 &&
                    rd ** (n + e) <= 256 &&
                    (rd === 1 || c === 0) &&
                    oneIn(3, rn, rd, a, e, c, n)
                  );
                })
                .map((n) => [rn, rd, a, e, c, n]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([rn, rd, a, e, c, n]) =>
    both((t) => {
      const body = `${a === 1 ? "" : `${a}${by(t)}`}${raised(baseText(rn, rd, t), poly([1, e], t, "k"), t)}${tail(c)}`;
      return sigma(n, a === 1 && c === 0 ? body : `(${body})`, t);
    }, VALUE),
  solve([rn, rd, a, e, c, n]) {
    // 첫째항 a·r^(1+e), 공비 r
    const first = times([a, 1], ratioPower(rn, rd, 1 + e));
    const top = plus(ratioPower(rn, rd, n), [-1, 1]);
    return numberAnswer(
      ...plus(times(first, times(top, q(rd, rn - rd))), [c * n, 1]),
    );
  },
  check: ([rn, rd, a, e, c, n], answer) =>
    close(
      numberValue(answer),
      direct(n, (k) => a * (rn / rd) ** (k + e) + c),
    ),
});

const sigmaMixed = defineHigh({
  ...sums,
  id: "alg-sigma-arithmetic-geometric",
  title: "등차수열과 등비수열의 곱으로 된 수열의 합",
  description: "공비를 곱한 식을 빼서 등비수열의 합으로 고칩니다.",
  // Σ (ak + b)·r^(k−1+e)
  domain: () =>
    tuples(
      [2, 3, -2].flatMap((r) =>
        [1, 2, 3].flatMap((a) =>
          range(-2, 2)
            .filter((b) => coprime(a, b) && a + b !== 0)
            .flatMap((b) =>
              [0, 1].flatMap((e) =>
                range(4, 9)
                  .filter(
                    (n) => (a * n + b) * Math.abs(r) ** (n - 1 + e) <= 4000,
                  )
                  .map((n) => [r, a, b, e, n]),
              ),
            ),
        ),
      ),
    ),
  prompt: ([r, a, b, e, n]) =>
    both(
      (t) =>
        sigma(
          n,
          `${inK([a, b], t)}${by(t)}${raised(baseText(r, 1, t), poly([1, e - 1], t, "k"), t)}`,
          t,
        ),
      VALUE,
    ),
  // S(1 − r) = (첫째항) + a·(r + … + r^(n−1)) − (끝 계수)·rⁿ
  solve([r, a, b, e, n]) {
    const middle = (a * (r ** n - r)) / (r - 1);
    const total = (a + b + middle - (a * n + b) * r ** n) / (1 - r);
    return numberAnswer(Math.round(total) * r ** e);
  },
  check: ([r, a, b, e, n], answer) =>
    numberValue(answer) === direct(n, (k) => (a * k + b) * r ** (k - 1 + e)),
});

const sigmaLog = defineHigh({
  ...sums,
  id: "alg-sigma-logarithm",
  title: "로그로 된 수열의 합",
  description: "로그의 합을 진수의 곱으로 고쳐 약분합니다.",
  // [꼴, c, r, n]: 꼴 0 log_c (1 + 1/(k+r)), 1 log_c ((k+r+1)/(k+r)), 2 log_c ((k+r)/(k+r+1))
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        [2, 3, 4, 5, 6, 7, 10].flatMap((c) =>
          range(0, 9).flatMap((r) =>
            range(4, 250)
              .filter((n) => {
                const k = Math.log((n + r + 1) / (r + 1)) / Math.log(c);
                // 밑의 거듭제곱 또는 (밑이 4 일 때) 2 의 거듭제곱까지
                return close(
                  k * (c === 4 ? 2 : 1),
                  Math.round(k * (c === 4 ? 2 : 1)),
                );
              })
              .map((n) => [mode, c, r, n]),
          ),
        ),
      ),
    ),
  prompt: ([mode, c, r, n]) =>
    both((t) => {
      const [x, y] = [poly([1, r], t, "k"), poly([1, r + 1], t, "k")];
      const over = (a: string, b: string) =>
        t
          ? `\\frac{${a}}{${b}}`
          : `${a.length > 1 ? `(${a})` : a}/${b.length > 1 ? `(${b})` : b}`;
      const inside =
        mode === 0
          ? `1 + ${over("1", x)}`
          : mode === 1
            ? over(y, x)
            : over(x, y);
      return sigma(
        n,
        log(String(c), t ? `\\left(${inside}\\right)` : `(${inside})`, t),
        t,
      );
    }, VALUE),
  solve([mode, c, r, n]) {
    const twice = Math.round(
      (2 * Math.log((n + r + 1) / (r + 1))) / Math.log(c),
    );
    return numberAnswer(mode === 2 ? -twice : twice, 2);
  },
  check: ([mode, c, r, n], answer) =>
    Math.abs(
      numberValue(answer) -
        direct(
          n,
          (k) =>
            ((mode === 2 ? -1 : 1) * Math.log((k + r + 1) / (k + r))) /
            Math.log(c),
        ),
    ) < 1e-7,
});

// ───────────────────────── 귀납적 정의 ─────────────────────────

const next = (t: boolean) => at("a", "n + 1", t);
const now = (t: boolean) => at("a", "n", t);
const relation = (first: number | string, body: string, t: boolean) =>
  listed([`${at("a", 1, t)}=${first}`, `${next(t)}=${body}`], t);
/** 문자 앞의 계수. 글에서는 분수를 괄호로 묶는다. */
const scale = (n: number, d: number, t: boolean) =>
  d === 1 || t ? frac(n, d, t) : `(${frac(n, d, t)})`;
const NATURAL = "(단, $n=1,\\ 2,\\ 3,\\ \\cdots$)";
const DEFINED = `${SEQUENCE}이 다음과 같이 정의될 때, `;
const askTerm = (k: number) =>
  `${DEFINED}$a_{${k}}$의 값을 구하시오. ${NATURAL}`;
const askGeneral = `${DEFINED}일반항 $a_{n}$을 구하시오. ${NATURAL}`;
/** 정의대로 한 항씩 이어 제k항을 구한다. */
const iterate = (
  first: number,
  k: number,
  f: (a: number, n: number) => number,
) => range(1, k - 1).reduce((a, n) => f(a, n), first);

const inductiveBasic = defineHigh({
  ...inductive,
  id: "alg-recurrence-basic",
  title: "귀납적으로 정의된 등차수열과 등비수열",
  description: "이웃하는 두 항의 관계에서 공차나 공비를 읽습니다.",
  // [0, a, d, 1] aₙ₊₁ = aₙ + d · [1, a, d, 1] aₙ₊₁ − aₙ = d · [2, a, rn, rd] aₙ₊₁ = r aₙ
  domain: () =>
    tuples([
      ...[0, 1].flatMap((mode) =>
        range(-9, 10).flatMap((a) =>
          nonzero(6)
            .filter((d) => oneIn(2, mode, a, d))
            .map((d) => [mode, a, d, 1]),
        ),
      ),
      ...nonzero(9).flatMap((a) => RATIOS.map((r) => [2, a, ...r])),
    ]),
  prompt: ([mode, a, x, y]) =>
    both((t) => {
      if (mode === 0) return relation(a, `${now(t)}${tail(x)}`, t);
      if (mode === 1)
        return listed(
          [`${at("a", 1, t)}=${a}`, `${next(t)} - ${now(t)}=${x}`],
          t,
        );
      return relation(a, `${scale(x, y, t)}${now(t)}`, t);
    }, askGeneral),
  solve: ([mode, a, x, y]) =>
    mode < 2 ? general.write(x, a - x) : geometricGeneral.write(a, 1, x, y),
  check([mode, a, x, y], answer) {
    const f = (v: number) => (mode < 2 ? v + x : (v * x) / y);
    const v = (mode < 2 ? general : geometricGeneral).read(answer);
    return (
      v !== null &&
      range(1, 6).every((n) =>
        close(
          mode < 2 ? evaluate(v, n) : (v[0] / v[1]) * (v[2] / v[3]) ** (n - 1),
          iterate(a, n, f),
        ),
      )
    );
  },
});

const inductiveTerms = defineHigh({
  ...inductive,
  id: "alg-recurrence-substitute",
  title: "차례로 대입하여 항의 값 구하기",
  description: "n에 1, 2, 3, …을 차례로 대입하여 계산합니다.",
  // [0, a, p, s, k] aₙ₊₁ = p aₙ + s n · [1, a, b, s, k] aₙ₊₂ = aₙ₊₁ + s aₙ
  domain: () =>
    tuples([
      ...nonzero(5).flatMap((a) =>
        [2, 3, -1, -2].flatMap((p) =>
          nonzero(3).flatMap((s) =>
            [4, 5, 6]
              .filter((k) => oneIn(2, a, p, s, k))
              .map((k) => [0, a, p, s, k]),
          ),
        ),
      ),
      ...nonzero(5).flatMap((a) =>
        nonzero(5).flatMap((b) =>
          [1, -1, 2, -2, 3].flatMap((s) =>
            [5, 6, 7]
              .filter((k) => oneIn(4, a, b, s, k))
              .map((k) => [1, a, b, s, k]),
          ),
        ),
      ),
    ]),
  prompt: ([mode, a, b, s, k]) =>
    both((t) => {
      const one = (c: number, body: string) =>
        `${Math.abs(c) === 1 ? "" : Math.abs(c)}${body}`;
      const sign = s > 0 ? "+" : "-";
      if (mode === 0)
        return relation(
          a,
          `${b < 0 ? "-" : ""}${one(b, now(t))} ${sign} ${one(s, "n")}`,
          t,
        );
      return listed(
        [
          `${at("a", 1, t)}=${a}`,
          `${at("a", 2, t)}=${b}`,
          `${at("a", "n + 2", t)}=${next(t)} ${sign} ${one(s, now(t))}`,
        ],
        t,
      );
    }, askTerm(k)),
  solve([mode, a, b, s, k]) {
    if (mode === 0) return numberAnswer(iterate(a, k, (v, n) => b * v + s * n));
    const list = [a, b];
    while (list.length < k) list.push(list.at(-1)! + s * list.at(-2)!);
    return numberAnswer(list[k - 1]);
  },
  // 거꾸로: aₖ 를 미지수로 두고 처음 항까지 되돌아간다.
  check([mode, a, b, s, k], answer) {
    const v = numberValue(answer);
    if (mode === 0) {
      const back = range(1, k - 1)
        .reverse()
        .reduce((x, n) => (x - s * n) / b, v);
      return close(back, a);
    }
    // aₖ = a·u + b·w 의 계수를 두 처음값 (1, 0), (0, 1)에서 따로 구한다.
    const from = (x: number, y: number) => {
      let [p, r] = [x, y];
      for (let i = 2; i < k; i++) [p, r] = [r, r + s * p];
      return r;
    };
    return v === a * from(1, 0) + b * from(0, 1);
  },
});

const inductiveAdd = defineHigh({
  ...inductive,
  id: "alg-recurrence-add",
  title: "더해지는 수가 변하는 귀납적 정의",
  description: "n에 1, 2, 3, …을 차례로 대입한 식을 변끼리 더합니다.",
  // [0, a, p, r, k] f(n) = pn + r · [1, a, c, 0, k] f(n) = cⁿ
  domain: () =>
    tuples([
      ...range(-5, 6).flatMap((a) =>
        [1, 2, 3, 4, -1, -2].flatMap((p) =>
          range(-3, 4).flatMap((r) =>
            [8, 10, 11, 12, 15, 16, 20, 21]
              .filter((k) => oneIn(6, a, p, r, k))
              .map((k) => [0, a, p, r, k]),
          ),
        ),
      ),
      ...range(-5, 6).flatMap((a) =>
        [2, 3, 4].flatMap((c) =>
          range(5, c === 2 ? 10 : 6).map((k) => [1, a, c, 0, k]),
        ),
      ),
    ]),
  prompt: ([mode, a, p, r, k]) =>
    both((t) => {
      if (mode)
        return relation(a, `${now(t)} + ${raised(String(p), "n", t)}`, t);
      const size = Math.abs(p);
      return relation(
        a,
        `${now(t)} ${p > 0 ? "+" : "-"} ${size === 1 ? "" : size}n${tail(r)}`,
        t,
      );
    }, askTerm(k)),
  solve: ([mode, a, p, r, k]) =>
    numberAnswer(
      mode
        ? a + (p ** k - p) / (p - 1)
        : a + (p * k * (k - 1)) / 2 + r * (k - 1),
    ),
  check: ([mode, a, p, r, k], answer) =>
    numberValue(answer) ===
    iterate(a, k, (v, n) => v + (mode ? p ** n : p * n + r)),
});

const inductiveMultiply = defineHigh({
  ...inductive,
  id: "alg-recurrence-multiply",
  title: "곱해지는 수가 변하는 귀납적 정의",
  description: "n에 1, 2, 3, …을 차례로 대입한 식을 변끼리 곱합니다.",
  // [0, a, r, e, k] aₙ₊₁ = (n+r)/(n+r+e) aₙ (e = ±1, 2) · [1, a, c, 0, k] aₙ₊₁ = cⁿ aₙ
  domain: () =>
    tuples([
      ...nonzero(12).flatMap((a) =>
        [0, 1, 2, 3].flatMap((r) =>
          [1, -1, 2]
            .filter((e) => r + e >= 0)
            .flatMap((e) =>
              [8, 9, 10, 12, 15, 20]
                .filter((k) => {
                  const v = productTerm(a, r, e, k);
                  return tidy(v, 400, 60) && oneIn(3, a, r, e, k);
                })
                .map((k) => [0, a, r, e, k]),
            ),
        ),
      ),
      ...[1, -1, 3, 5].flatMap((a) => [4, 5, 6].map((k) => [1, a, 2, 0, k])),
      ...[1, -1, 2].flatMap((a) => [4].map((k) => [1, a, 3, 0, k])),
    ]),
  prompt: ([mode, a, r, e, k]) =>
    both((t) => {
      if (mode)
        return relation(
          a,
          `${raised(String(r), "n", t)}${t ? "\\," : " "}${now(t)}`,
          t,
        );
      const [x, y] = [poly([1, r], t, "n"), poly([1, r + e], t, "n")];
      const wrapped = (b: string) => (b.length > 1 ? `(${b})` : b);
      return relation(
        a,
        t
          ? `\\frac{${x}}{${y}}${now(t)}`
          : `${wrapped(x)}/${wrapped(y)}×${now(t)}`,
        t,
      );
    }, askTerm(k)),
  solve: ([mode, a, r, e, k]) =>
    mode
      ? numberAnswer(a * r ** ((k * (k - 1)) / 2))
      : numberAnswer(...productTerm(a, r, e, k)),
  check: ([mode, a, r, e, k], answer) =>
    close(
      numberValue(answer),
      iterate(a, k, (v, n) =>
        mode ? v * r ** n : (v * (n + r)) / (n + r + e),
      ),
    ),
});
/** a·∏(n+r)/(n+r+e), n = 1 … k−1 을 약분된 꼴로. */
function productTerm(a: number, r: number, e: number, k: number): Q {
  if (e === 1) return q(a * (r + 1), k + r);
  if (e === -1) return q(a * (k - 1 + r), r);
  return q(a * (r + 1) * (r + 2), (k + r) * (k + r + 1));
}

const shiftedGeometric = shown(
  "expression",
  ([a, rn, rd, c], t) =>
    `${at("a", "n", t)}=${geometricText([a, 1, rn, rd], t)}${tail(c)}`,
  ([a, rn, rd]) => isGeometric([a, 1, rn, rd]),
);
const inductiveLinear = defineHigh({
  ...inductive,
  id: "alg-recurrence-linear",
  title: "같은 수를 더하거나 빼서 등비수열로 고치기",
  description: "양변에 같은 수를 더하거나 빼서 등비수열을 만듭니다.",
  // aₙ₊₁ − c = r(aₙ − c), a₁ = A + c
  domain: () =>
    tuples(
      [
        [2, 1],
        [3, 1],
        [4, 1],
        [5, 1],
        [-2, 1],
        [-3, 1],
        [1, 2],
        [1, 3],
        [2, 3],
      ].flatMap(([rn, rd]) =>
        nonzero(9).flatMap((A) =>
          nonzero(9)
            .filter(
              (c) =>
                (c * (rd - rn)) % rd === 0 &&
                Math.abs((c * (rd - rn)) / rd) <= 20 &&
                Math.abs(A + c) <= 10 &&
                oneIn(rd === 1 ? 2 : 1, rn, rd, A, c),
            )
            .map((c) => [A, rn, rd, c]),
        ),
      ),
    ),
  prompt: ([A, rn, rd, c]) =>
    both(
      (t) =>
        relation(
          A + c,
          `${scale(rn, rd, t)}${now(t)}${tail((c * (rd - rn)) / rd)}`,
          t,
        ),
      askGeneral,
    ),
  solve: (v) => shiftedGeometric.write(...v),
  check([A, rn, rd, c], answer) {
    const v = shiftedGeometric.read(answer);
    if (!v || v.length !== 4) return false;
    const term = (n: number) => v[0] * (v[1] / v[2]) ** (n - 1) + v[3];
    const add = (c * (rd - rn)) / rd;
    return range(1, 6).every((n) =>
      close(
        term(n),
        iterate(A + c, n, (x) => (x * rn) / rd + add),
      ),
    );
  },
});

const inductiveFraction = defineHigh({
  ...inductive,
  id: "alg-recurrence-fraction",
  title: "분수식으로 된 귀납적 정의",
  description: "양변의 역수를 취하여 등차수열로 고칩니다.",
  // a₁ = x/y, aₙ₊₁ = aₙ/(p aₙ + 1): 1/aₙ 은 공차 p 인 등차수열
  domain: () =>
    tuples(
      [
        [1, 1],
        [2, 1],
        [3, 1],
        [1, 2],
        [1, 3],
        [2, 3],
        [1, 4],
        [1, 5],
        [3, 2],
      ].flatMap(([x, y]) =>
        range(1, 6).flatMap((p) =>
          [5, 6, 8, 10, 11, 12, 15, 20]
            .filter((k) => oneIn(2, x, y, p, k))
            .map((k) => [x, y, p, k]),
        ),
      ),
    ),
  prompt: ([x, y, p, k]) =>
    both((t) => {
      const a = now(t);
      const bottom = `${p === 1 ? "" : p}${a} + 1`;
      return relation(
        frac(x, y, t),
        t ? `\\frac{${a}}{${bottom}}` : `${a}/(${bottom})`,
        t,
      );
    }, askTerm(k)),
  solve: ([x, y, p, k]) => numberAnswer(x, y + (k - 1) * p * x),
  check: ([x, y, p, k], answer) =>
    close(
      numberValue(answer),
      iterate(x / y, k, (v) => v / (p * v + 1)),
    ),
});

export const HIGH_SEQUENCE_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  arithmeticGeneral,
  arithmeticPair,
  arithmeticTerm,
  whichTerm,
  arithmeticMean,
  arithmeticSum,
  sumExtremum,
  geometricGeneralType,
  geometricPair,
  geometricTerm,
  geometricMean,
  geometricSum,
  blockSum,
  sumToGeneral,
  sigmaProperties,
  sigmaLinear,
  sigmaPowers,
  sigmaGeneral,
  sigmaGeometric,
  partialFraction,
  sigmaRadical,
  sigmaMixed,
  sigmaLog,
  inductiveBasic,
  inductiveTerms,
  inductiveAdd,
  inductiveMultiply,
  inductiveLinear,
  inductiveFraction,
];
