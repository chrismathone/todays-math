import { intBetween, pick } from "@/lib/elementary/rng";
import type { Rng } from "@/lib/elementary/types";
import { elementaryChoice, type NumericTask } from "../elementary";
import { readNumbers } from "../shared";

type ColumnOperation = {
  code: string;
  verb: string;
  action: string;
  symbol: string;
  note: string;
  range: readonly [number, number];
  stride?: number;
  skipZeroOnes?: boolean;
  fixed: (rng: Rng) => number;
  result: (candidate: number, fixed: number) => number;
  valid: (candidate: number, fixed: number) => boolean;
  solveValid: (candidate: number, fixed: number) => boolean;
  skipMiddle?: boolean;
};

function choose(rng: Rng, values: number[], count: number): number[] {
  const left = [...values];
  return Array.from(
    { length: count },
    () => left.splice(intBetween(rng, 0, left.length - 1), 1)[0],
  );
}

function columns(operation: ColumnOperation) {
  const {
    code,
    verb,
    action,
    note,
    range: [lo, hi],
    stride = 1,
    skipZeroOnes = false,
    fixed,
    result,
    valid,
    solveValid,
  } = operation;
  const accepts = (a: number) => !skipZeroOnes || a % 10 !== 0;
  const makeDomain = () =>
    Array.from(
      { length: Math.floor((hi - lo) / stride) + 1 },
      (_, i) => lo + i * stride,
    ).filter(accepts);
  const ask = (b: number) =>
    `어떤 수${operation.symbol === "-" ? "에서" : operation.symbol === "\\div" ? "를" : "에"} $${b}$${action} 계산합니다. ${note}${skipZeroOnes ? " 어떤 수의 일의 자리 숫자는 0이 아닙니다." : ""}`;
  const check = (value: number, b: number) =>
    `$${value}${operation.symbol}${b}=${result(value, b)}$`;
  const subject =
    verb === "곱셈"
      ? "곱"
      : verb === "나눗셈"
        ? "몫"
        : operation.symbol === "+"
          ? "합"
          : "차";
  const middle = elementaryChoice("초3", code, {
    difficulty: "심화중",
    title: `${verb} 결과의 한 자리와 자리 조건으로 수 고르기`,
    basis:
      "계산 결과의 끝자리만으로는 여러 후보가 남아 자리 조건까지 확인해야 한다.",
    make(rng): NumericTask {
      const domain = makeDomain();
      for (let attempt = 0; attempt < 120; attempt++) {
        const b = fixed(rng);
        const wanted = domain.filter((a) => valid(a, b));
        if (wanted.length < 3) continue;
        const answer = pick(rng, wanted);
        const place = intBetween(rng, 0, 1);
        const name = place ? "십" : "일";
        const digit = (a: number) =>
          Math.floor(result(a, b) / 10 ** place) % 10;
        const end = digit(answer);
        const correctTrace = wanted.filter((a) => digit(a) !== end);
        const correctDigit = domain.filter(
          (a) => result(a, b) >= 0 && digit(a) === end && !valid(a, b),
        );
        const extra = domain.filter(
          (a) => result(a, b) >= 0 && !valid(a, b) && digit(a) !== end,
        );
        if (!correctTrace.length || !correctDigit.length || !extra.length)
          continue;
        const wrongTrace = choose(
          rng,
          correctTrace,
          Math.min(correctTrace.length, 2),
        );
        const wrongDigit = choose(
          rng,
          correctDigit,
          Math.min(correctDigit.length, 4 - wrongTrace.length),
        );
        const wrong = [
          ...wrongTrace,
          ...wrongDigit,
          ...choose(rng, extra, 4 - wrongTrace.length - wrongDigit.length),
        ];
        return {
          parameters: { b, place, end, answer },
          stem: `${ask(b)} ${subject}의 ${name}의 자리 숫자가 $${end}$인 경우에 어떤 수를 고르세요.`,
          answer,
          distractors: [wrong[0], wrong[1], wrong[2], wrong[3]],
          solution: `각 보기를 계산하여 ${subject}의 ${name}의 자리를 확인합니다. ${name}의 자리 숫자가 $${end}$인 보기는 $${[answer, ...wrongDigit].sort((a, b) => a - b).join(", ")}$입니다. 이 중 $${wrongDigit.sort((a, b) => a - b).join(", ")}$로 계산한 경우에는 ${verb}의 자리 조건이 맞지 않습니다. ${check(answer, b)}에서는 두 조건이 모두 맞으므로 $${answer}$가 정답입니다.`,
        };
      }
      throw new Error(
        "자리 조건과 끝자리 조건을 따로 어기는 보기를 찾을 수 없습니다.",
      );
    },
    solve(stem, choices) {
      const [b, end] = readNumbers(
        stem,
        /어떤 수(?:에|를|에서) \$(\d+)\$.*[일십]의 자리 숫자가 \$(\d+)\$/,
      );
      const place = stem.includes("의 십의 자리 숫자가") ? 10 : 1;
      const matches = choices.filter(
        (a) =>
          accepts(a) &&
          solveValid(a, b) &&
          Math.floor(result(a, b) / place) % 10 === end,
      );
      return matches.length === 1 ? matches[0] : NaN;
    },
  });
  const high = elementaryChoice("초3", code, {
    version: "2",
    difficulty: "심화상",
    title: `두 범위에서 ${verb}의 자리 조건을 만족하는 후보 개수`,
    basis:
      "결과의 경계를 거꾸로 적용해 후보를 좁히고 정해진 자리 조건을 만족하는 경우만 센다.",
    make(rng): NumericTask {
      const domain = makeDomain();
      for (let attempt = 0; attempt < 1024; attempt++) {
        const b = fixed(rng);
        const start = intBetween(rng, 0, domain.length - 16);
        const group = domain.slice(
          start,
          start + intBetween(rng, 8, Math.min(domain.length - start, 21)),
        );
        if (result(group[0], b) < 0) continue;
        const ordered = group.map((a) => result(a, b)).sort((a, b) => a - b);
        const lower = ordered[intBetween(rng, 1, 2)];
        const upper = ordered[ordered.length - intBetween(rng, 2, 3)];
        const byResult = group.filter(
          (a) => lower <= result(a, b) && result(a, b) < upper,
        );
        const byTrace = group.filter((a) => valid(a, b));
        const good = byResult.filter((a) => valid(a, b));
        if (
          good.length < 2 ||
          byResult.length <= good.length ||
          byTrace.length <= good.length
        )
          continue;
        const includeUpper =
          good.length +
          Number(group.some((a) => result(a, b) === upper && valid(a, b)));
        const omitLower =
          good.length - Number(good.some((a) => result(a, b) === lower));
        const alternatives = [
          byResult.length,
          byTrace.length,
          group.length,
          includeUpper,
          omitLower,
          good.length - 1,
          good.length + 1,
          group.length - good.length,
        ].filter((a) => a !== good.length);
        const unique = [...new Set(alternatives)];
        if (unique.length < 4) continue;
        const first = group[0],
          last = group[group.length - 1];
        const step = operation.stride ? `이고 $${stride}$의 배수` : "";
        return {
          parameters: { b, first, last, lower, upper },
          stem: `${ask(b)} 어떤 수가 $${first}$ 이상 $${last}$ 이하${step}입니다. ${subject}${subject === "차" ? "가" : "이"} $${lower}$ 이상 $${upper}$ 미만이 되게 하는 어떤 수는 몇 개입니까?`,
          answer: good.length,
          distractors: [unique[0], unique[1], unique[2], unique[3]],
          solution: `${subject}이 $${lower}$ 이상 $${upper}$ 미만인 후보를 먼저 찾으면 $${byResult.join(", ")}$입니다. 윗경계의 값과 같은 결과는 포함하지 않습니다. 이 후보의 계산에서 자리 조건을 확인하면 ${good.map((a) => check(a, b)).join(", ")}만 조건에 맞습니다. 따라서 모두 $${good.length}$개입니다.`,
        };
      }
      throw new Error(
        "결과와 자리 조건을 따로 적용할 수 있는 범위를 찾을 수 없습니다.",
      );
    },
    solve(stem) {
      const [b, first, last, lower, upper] = readNumbers(
        stem,
        /어떤 수(?:에|를|에서) \$(\d+)\$.*어떤 수가 \$(\d+)\$ 이상 \$(\d+)\$ 이하.* \$(\d+)\$ 이상 \$(\d+)\$ 미만/,
      );
      let count = 0;
      for (let a = first; a <= last; a += stride)
        if (
          accepts(a) &&
          lower <= result(a, b) &&
          result(a, b) < upper &&
          solveValid(a, b)
        )
          count++;
      return count;
    },
  });
  return operation.skipMiddle ? [high] : [middle, high];
}

function transferUsingDigits(a: number, b: number, subtract: boolean) {
  let carried = false,
    count = 0;
  while (a > 0 || b > 0) {
    const term: number = subtract
      ? (a % 10) - (b % 10) - Number(carried)
      : (a % 10) + (b % 10) + Number(carried);
    carried = subtract ? term < 0 : term >= 10;
    if (carried) count++;
    a = Math.floor(a / 10);
    b = Math.floor(b / 10);
  }
  return count;
}

function transferUsingSuffix(a: number, b: number, subtract: boolean) {
  return [10, 100, 1000].filter((unit) =>
    subtract ? a % unit < b % unit : (a % unit) + (b % unit) >= unit,
  ).length;
}

const additive = (
  [
    ["1-1-1", false, false],
    ["1-1-2", false, true],
    ["1-1-3", true, false],
    ["1-1-4", true, true],
  ] as const
).flatMap(([code, subtract, frequent]) => {
  const ok = (a: number, b: number, count: number) =>
    subtract && a <= b ? false : frequent ? count >= 2 : count <= 1;
  return columns({
    code,
    verb: subtract ? "뺄셈" : "덧셈",
    action: subtract ? "를 빼어" : "를 더해",
    symbol: subtract ? "-" : "+",
    note: `받아${subtract ? "내림" : "올림"}은 ${frequent ? (subtract ? "두 번" : "두 번 또는 세 번") : "없거나 한 번"}입니다.`,
    range: [100, 999],
    fixed: (rng) => intBetween(rng, 110, 565),
    result: (a, b) => (subtract ? a - b : a + b),
    valid: (a, b) => ok(a, b, transferUsingDigits(a, b, subtract)),
    solveValid: (a, b) => ok(a, b, transferUsingSuffix(a, b, subtract)),
  });
});

function traceProduct(a: number, b: number) {
  let carry = 0,
    mask = 0,
    place = 1;
  while (a > 0) {
    carry = Math.floor(((a % 10) * b + carry) / 10);
    if (carry > 0) mask |= place;
    place <<= 1;
    a = Math.floor(a / 10);
  }
  return mask;
}

function traceProductBySuffix(a: number, b: number) {
  return [10, 100, 1000].reduce(
    (mask, unit, i) =>
      mask | (a >= unit / 10 && (a % unit) * b >= unit ? 1 << i : 0),
    0,
  );
}

const multiplication = (
  [
    ["1-4-2", 0, false, 99],
    ["1-4-3", 2, true, 99],
    ["1-4-4", 1, false, 99],
    ["1-4-5", 3, true, 99],
  ] as const
).flatMap(([code, mask, skipMiddle, max]) =>
  columns({
    code,
    verb: "곱셈",
    action: "를 곱하여",
    symbol: "\\times",
    note: `일의 자리에서는 올림이 ${mask & 1 ? "있고" : "없고"}, 십의 자리에서는 올림이 ${mask & 2 ? "있습니다" : "없습니다"}.`,
    range: [10, max],
    skipZeroOnes: true,
    fixed: (rng) => intBetween(rng, 2, 7),
    result: (a, b) => a * b,
    valid: (a, b) => traceProduct(a, b) === mask,
    solveValid: (a, b) => traceProductBySuffix(a, b) === mask,
    skipMiddle,
  }),
);

const hundredsProduct = columns({
  code: "2-1-1",
  verb: "곱셈",
  action: "를 곱하여",
  symbol: "\\times",
  note: "올림은 없거나 한 번입니다.",
  range: [100, 999],
  skipMiddle: true,
  fixed: (rng) => intBetween(rng, 2, 5),
  result: (a, b) => a * b,
  valid: (a, b) => [0, 1, 2, 4].includes(traceProduct(a, b)),
  solveValid: (a, b) => [0, 1, 2, 4].includes(traceProductBySuffix(a, b)),
});

export const E3_COLUMNS_MCQ = [
  ...additive,
  ...multiplication,
  ...hundredsProduct,
];
