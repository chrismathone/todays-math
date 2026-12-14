import type {
  ExamStudyDraft,
  ExamStudyFamily,
} from "@/contracts/examStudy.contract";

export const NEGATIVE_ROOT_FAMILY = "legacy:mid:1-1|일차방정식의 풀이|17";
export const MULTIPLE_OF_THREE_REQUEST = " 중 $3$의 배수인 $a$를 모두 더하면?";
export const BOUNDED_SOLUTIONS_FAMILY = "legacy:mid:2-1|일차부등식|118X";
export const EVEN_LAST_SOLUTION = "가장 큰 자연수 해가 짝수";

function negativeRootData(content: string) {
  const match = /\$(-?\d*)x\+a=(-?\d*)x\+(\d+)\$/.exec(content);
  if (!match) return;
  const coefficient = (s: string) =>
    Number(s === "" ? "1" : s === "-" ? "-1" : s);
  return {
    step: coefficient(match[2]) - coefficient(match[1]),
    constant: Number(match[3]),
  };
}

function negativeIntegerSolution(content: string) {
  const data = negativeRootData(content);
  if (!data) return [];
  const { step, constant } = data;
  if (step <= 1) return [];
  const count = Math.floor((constant - 1) / step);
  return [
    count + 1, // Include the zero root.
    constant - 1, // Check negativity alone.
    Math.floor((constant - 1) / (step + 1)), // Miscombine the x coefficients.
    Math.floor((constant - 1) / (step - 1)),
    Math.floor((constant - 1) / (2 * step)), // Skip every other multiple.
  ];
}

function boundedNaturalSolutions(content: string) {
  const match = /\$(\d+)\(ax\+(\d+)\)\\leq? ax\+(\d+)\$.*\$(\d+)\$개/.exec(
    content,
  );
  if (!match) return [];
  const [, m, c, rhs, n] = match.map(Number);
  const bound = (rhs - m * c) / (m - 1);
  const lo = Math.floor(bound / (n + 1)) + 1;
  const hi = Math.floor(bound / n);
  if (lo >= hi) return [];
  const sum = ((hi + lo) * (hi + 1 - lo)) / 2;
  // Move one of the two inclusive integer endpoints by one step.
  return [sum - lo, sum - hi, sum + lo - 1, sum + hi + 1];
}

function rationalQuadraticRoots(content: string) {
  const match = /\$(\d+)x\^\{?2\}?([+-]\d+)x\+k=0\$/.exec(content);
  if (!match) return [];
  const [, a, b] = match.map(Number);
  const bound = Math.floor((b * b) / (4 * a));
  const values = [];
  for (let k = 1; k <= bound; k++)
    if (Number.isInteger(Math.sqrt(b * b - 4 * a * k))) values.push(k);
  const total = values.reduce((sum, k) => sum + k, 0);
  // Miss one valid coefficient, or count the admissible coefficients instead of adding them.
  return [...values.map((k) => total - k), values.length];
}

const choicesByFamily: Readonly<
  Record<string, (question: string) => number[]>
> = {
  [NEGATIVE_ROOT_FAMILY]: negativeIntegerSolution,
  [BOUNDED_SOLUTIONS_FAMILY]: boundedNaturalSolutions,
  "legacy:mid:3-1|이차방정식의 활용|53V": rationalQuadraticRoots,
};

/** Repurpose only the source tasks whose printed answer already has an
 * independent verifier and whose four mistakes can be explained. */
export function withLegacyDistractors(familyId: string, item: ExamStudyDraft) {
  const pack = choicesByFamily[familyId];
  const answer = /^\$(\d+)\$(개)?$/.exec(item.answer);
  if (!pack || !answer || item.distractors || item.questionType !== "단답형")
    return item;
  const distractors = [...new Set(pack(item.content))]
    .filter(
      (value) =>
        Number.isSafeInteger(value) && value > 0 && value !== Number(answer[1]),
    )
    .slice(0, 4)
    .map((value) => "$" + value + "$" + (answer[2] ?? ""));
  return distractors.length === 4 ? { ...item, distractors } : item;
}

/** Reuse the registered equation and introduce a divisibility filter on
 * the parameter, separate from counting all the original solutions. */
export function extendStockLegacy(family: ExamStudyFamily): ExamStudyFamily {
  if (family.id === BOUNDED_SOLUTIONS_FAMILY)
    return extendBoundedSolutions(family);
  if (family.id !== NEGATIVE_ROOT_FAMILY) return family;
  return {
    ...family,
    generate(seed, variant) {
      const base = family.generate(seed, variant);
      const originalRequest = "의 개수를 구하시오.";
      if (variant % 2 === 0 || !base.content.endsWith(originalRequest))
        return base;
      const data = negativeRootData(base.content);
      if (!data || data.step < 2 || !family.verify(base).valid) return base;
      const { step, constant } = data;
      const sum = (values: readonly number[]) =>
        values.reduce((a, b) => a + b, 0);
      const given = [];
      for (let a = constant - step; a > 0; a -= step) given.unshift(a);
      const kept = given.filter((a) => a % 3 === 0);
      if (kept.length < 2 || kept.length === given.length) return base;
      const answer = sum(kept);
      const distractors = [
        ...new Set([
          sum(given),
          sum(given.filter((a) => a % 3 !== 0)),
          kept.length,
          answer - kept[0],
          answer - kept[kept.length - 1],
        ]),
      ]
        .filter((n) => n > 0 && n !== answer)
        .slice(0, 4);
      if (distractors.length !== 4) return base;
      return {
        ...base,
        content:
          base.content.slice(0, -originalRequest.length) +
          MULTIPLE_OF_THREE_REQUEST,
        answer: "$" + answer + "$",
        distractors: distractors.map((n) => "$" + n + "$"),
        difficultyBasis: [
          "음의 정수 해가 만드는 매개변수의 나열에서 3의 배수 조건을 함께 적용한다.",
        ],
        solution:
          "방정식을 정리하면 $" +
          step +
          "x=a-" +
          constant +
          "$이다. " +
          "$x=-1,-2,\\ldots$를 넣고 $a$가 양수인 경우를 남기면 $" +
          given.join(",") +
          "$이다. " +
          "이 중 $3$의 배수는 $" +
          kept.join(",") +
          "$이므로 합은 $" +
          answer +
          "$이다.",
      };
    },
    verify(item) {
      if (!item.content.endsWith(MULTIPLE_OF_THREE_REQUEST))
        return family.verify(item);
      const data = negativeRootData(item.content);
      let total = 0;
      if (data && data.step > 0)
        for (let a = 3; a < data.constant; a += 3)
          if ((a - data.constant) % data.step === 0) total += a;
      const valid = total > 0 && item.answer === "$" + total + "$";
      return {
        valid,
        checks: ["independent-solution", "essential-conditions"],
        errors: valid
          ? []
          : ["음의 정수 해와 3의 배수 조건을 다시 확인해야 합니다."],
      };
    },
  };
}

function extendBoundedSolutions(family: ExamStudyFamily): ExamStudyFamily {
  const printed = /\$(\d+)\(ax\+(\d+)\)\\leq? ax\+(\d+)\$.*\$(\d+)\$개/;
  return {
    ...family,
    generate(seed, variant) {
      const base = family.generate(seed, variant);
      const match = printed.exec(base.content);
      if (variant % 2 === 0 || !match || !family.verify(base).valid)
        return base;
      const [, m, c, rhs, n] = match.map(Number);
      const bound = (rhs - m * c) / (m - 1);
      const lo = Math.floor(bound / (2 * n + 1)) + 1;
      const hi = Math.floor(bound / (2 * n));
      if (lo > hi) return base;
      const sumForLast = (last: number) => {
        const min = Math.floor(bound / (last + 1)) + 1;
        const max = Math.floor(bound / last);
        return min <= max ? ((max + min) * (max - min + 1)) / 2 : 0;
      };
      const answer = sumForLast(2 * n);
      const offByOne = sumForLast(2 * n - 1);
      const distractors = [
        ...new Set([
          answer + offByOne,
          offByOne,
          answer + hi + 1,
          answer + lo - 1,
          answer - hi,
          answer - lo,
          sumForLast(n),
        ]),
      ]
        .filter((value) => value > 0 && value !== answer)
        .slice(0, 4);
      if (distractors.length !== 4) return base;
      const coefficients = Array.from(
        { length: hi - lo + 1 },
        (_, i) => lo + i,
      );
      return {
        ...base,
        content:
          "일차부등식 $" +
          m +
          "(ax+" +
          c +
          ")\\le ax+" +
          rhs +
          "$을 만족하는 자연수 해 중 홀수는 $" +
          n +
          "$개이다. " +
          EVEN_LAST_SOLUTION +
          "일 때 가능한 정수 $a$를 모두 더하면?",
        answer: "$" + answer + "$",
        distractors: distractors.map((value) => "$" + value + "$"),
        difficultyBasis: [
          "홀수 해 개수와 마지막 해의 짝수 조건을 함께 읽어 자연수 해의 끝점을 정한다.",
        ],
        solution:
          "정리하면 $ax\\le " +
          bound +
          "$이다. $a$가 $0$ 이하이면 모든 자연수가 해가 되므로 $a>0$이다. " +
          "자연수 해는 $1$부터 차례로 이어진다. 이 중 홀수가 $" +
          n +
          "$개이고 가장 큰 해가 짝수이므로 마지막 해는 $" +
          2 * n +
          "$이다. " +
          "$" +
          2 * n +
          "a\\le " +
          bound +
          "<" +
          (2 * n + 1) +
          "a$를 만족하는 자연수 $a$는 $" +
          coefficients.join(",") +
          "$이고 합은 $" +
          answer +
          "$이다.",
      };
    },
    verify(item) {
      if (!item.content.includes(EVEN_LAST_SOLUTION))
        return family.verify(item);
      const match = printed.exec(item.content);
      if (!match)
        return {
          valid: false,
          checks: [],
          errors: ["지면의 부등식을 읽을 수 없습니다."],
        };
      const [, m, c, rhs, n] = match.map(Number);
      let total = 0;
      for (let a = 1; a <= rhs; a++) {
        let x = 1,
          odd = 0;
        for (; m * (a * x + c) <= a * x + rhs; x++) odd += x % 2;
        if (odd === n && (x - 1) % 2 === 0) total += a;
      }
      const valid = total > 0 && item.answer === "$" + total + "$";
      return {
        valid,
        checks: ["independent-solution", "essential-conditions"],
        errors: valid
          ? []
          : ["인쇄된 부등식에서 홀수 개수와 끝점 조건이 맞지 않습니다."],
      };
    },
  };
}
