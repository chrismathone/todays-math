import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const nums = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const f = (a: number, b: number) => `$\\dfrac{${a}}{${b}}$`;
const fractions = (stem: string) =>
  [...stem.matchAll(/\\dfrac\{(\d+)\}\{(\d+)\}/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);

const comparisonRows = [
  ["1-4-1", "심화중"],
  ["1-4-1", "심화상"],
  ["1-4-2", "심화상"],
  ["1-4-4", "심화중"],
  ["1-4-4", "심화상"],
  ["1-4-5", "심화중"],
  ["1-4-5", "심화상"],
] as const;
const comparisons = comparisonRows.map(([code, difficulty]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    title:
      code === "1-4-1"
        ? "크기가 같은 분수의 분모와 분자의 합 비교"
        : code === "1-4-2"
          ? "두 분수에서 공통인 기약분수 복원"
          : code === "1-4-4"
            ? "분모가 다른 두 분수 사이에 들어가는 분수 계산"
            : "분수와 소수 사이의 수 비교",
    basis:
      "분수의 크기를 유지하는 변환을 한 다음 주어진 범위와 끝값 조건을 적용한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 3, 8),
        k = intBetween(rng, 3, 7);
      const high = difficulty === "심화상";
      if (code === "1-4-1" || code === "1-4-2") {
        const p = a,
          q = a + 1;
        if (code === "1-4-2") {
          const factor = p + k;
          const another = factor + q - p + 1;
          const sum = (factor + another) * p;
          return {
            parameters: { p, q, factor, another },
            stem: `어떤 두 분수의 분모는 각각 $${q * factor}$와 $${q * another}$이고 분자는 두 분수에서 모두 자연수입니다. 두 분수의 크기는 같고, 두 분자의 합은 $${sum}$입니다. 두 분수를 가장 간단한 분수로 나타냈을 때 분모와 분자를 더하면 얼마입니까?`,
            answer: p + q,
            distractors: [p, q, factor * (p + q), another * (p + q)],
            solution: `크기가 같은 분수끼리는 분자끼리 더하고 분모끼리 더해도 그 크기가 유지됩니다. 새 분수는 ${f(sum, (factor + another) * q)}입니다. 분자와 분모를 $${factor + another}$으로 나누면 ${f(p, q)}입니다. 연속한 두 수는 공약수가 $1$뿐이므로 기약분수이며 두 수의 합은 $${p + q}$입니다.`,
          };
        }
        const end = 2 * k + 1;
        return {
          parameters: { p, q, k },
          stem: high
            ? `${f(p, q)}와 크기가 같고 분모와 분자가 자연수인 분수를 찾습니다. 분모와 분자의 합이 $${(p + q) * k}$보다 크고 $${(p + q) * end}$보다 작을 때 가능한 분수는 몇 개입니까?`
            : `분수 ${f(p, q)}와 크기가 같은 분수 중 분모가 $${q * k}$이고 분자가 자연수인 분수의 분모와 분자를 더하면 얼마입니까?`,
          answer: high ? k : (p + q) * k,
          distractors: high
            ? [k - 1, k + 1, k + 2, end]
            : [p * k, p + q * k, q + p * k, p + q],
          solution: high
            ? `분모와 분자가 연속하므로 더 약분할 수 없습니다. 같은 크기의 분수는 분자와 분모에 같은 자연수를 곱합니다. 합을 비교하면 곱할 자연수는 $${k}$보다 크고 $${end}$보다 작으므로 $${k + 1}$부터 $${end - 1}$까지 $${k}$개입니다.`
            : `분모가 $${q}$의 $${k}$배이므로 분자도 $${p}$의 $${k}$배인 $${p * k}$입니다. 따라서 합은 $${(p + q) * k}$입니다.`,
        };
      }
      if (code === "1-4-4") {
        const d = intBetween(rng, 8, 13),
          gap = intBetween(rng, 2, high ? 7 : 4);
        const D = 6 * d,
          lo = 3 * a,
          hi = lo + 2 * gap;
        const first = Math.floor(lo / 2) + 1,
          last = Math.floor(hi / 2);
        if (high) {
          const seconds = Math.floor(hi / 3) - Math.floor(lo / 3);
          const both = Math.floor(hi / 6) - Math.floor(lo / 6);
          const halves = last - first + 1;
          const answer = halves + seconds - both;
          return {
            parameters: { d, a, gap },
            stem: `분모가 $${D / 2}$ 또는 $${D / 3}$이고 분자가 자연수인 분수를 모읍니다. ${f(a, D / 3)}보다 크고 ${f(hi, D)} 이하인 분수만 모으며, 크기가 같은 것은 하나로 셉니다. 모두 몇 가지 크기의 분수를 모을 수 있습니까?`,
            answer,
            distractors: [
              answer - 1,
              answer + 1,
              answer + 2,
              answer + both + 3,
            ],
            solution: `모두 분모가 $${D}$인 분수로 바꾸면 분자가 $${lo}$보다 크고 $${hi}$ 이하여야 합니다. 두 모둠에서 통분한 분자는 각각 $2$의 배수 $${halves}$개와 $3$의 배수 $${seconds}$개입니다. 양쪽에 나타나는 $6$의 배수 $${both}$개를 한 번 빼면 $${halves}+${seconds}-${both}=${answer}$가지입니다.`,
          };
        }
        const ans = first;
        return {
          parameters: { d, a, gap },
          stem: `분모가 $${D / 2}$인 분수 중 ${f(a, D / 3)}보다 크고 ${f(hi, D)} 이하인 분수를 고릅니다. 분자는 자연수입니다. 가장 작은 분수의 분자는 얼마입니까?`,
          answer: ans,
          distractors: [ans - 1, ans + 1, ans + 2, 2 * ans + 1],
          solution: `분모를 $${D}$로 통분하면 작은 쪽 경계의 분자는 $${lo}$, 큰 쪽 경계의 분자는 $${hi}$입니다. 분모가 $${D / 2}$인 분수의 분자를 두 배 한 값이 이 범위에 들어야 합니다. 분자는 $${first}$부터 $${last}$까지이므로 가장 작은 분자는 $${ans}$입니다.`,
        };
      }
      const x = intBetween(rng, 2, 7),
        add = intBetween(rng, 41, 68);
      const base = x * 25,
        top = base + add;
      const answer = high ? Math.floor(top / 5) - Math.floor(base / 5) : add;
      return {
        parameters: { x, top },
        stem: `분수 ${f(x, 4)}보다 크고 소수 $${(top / 100).toFixed(2)}$ 이하인 수 중에서 $0.01$이 자연수 개 들어 있는 수를 고릅니다. ${high ? "단, $0.01$의 개수가 $5$의 배수인 경우만 셉니다. " : ""}고를 수 있는 수는 몇 개입니까?`,
        answer,
        distractors: high
          ? [answer - 1, answer + 1, add, top]
          : [add - 1, add + 1, top, top + base],
        solution: `${f(x, 4)}는 ${f(base, 100)}과 같습니다. 소수 끝값은 $0.01$이 $${top}$개인 수입니다. $${base + 1}$개에서 $${top}$개까지 ${high ? "$5$의 배수만 세면" : "모두 세면"} $${answer}$개입니다.`,
      };
    },
    solve(stem) {
      const high = difficulty === "심화상";
      if (code === "1-4-2") {
        const [first, second, sum] = nums(stem);
        for (let n = 1; n < sum; n++) {
          if (n * second !== (sum - n) * first) continue;
          for (let common = n; common >= 1; common--)
            if (n % common === 0 && first % common === 0)
              return (n + first) / common;
        }
        return NaN;
      }
      const [[p, q], end] = fractions(stem);
      if (code === "1-4-1") {
        const [first, last] = nums(stem);
        if (!high) return first + (first * p) / q;
        let count = 0;
        for (let n = first + 1; n < last; n++)
          if ((n * p) % (p + q) === 0) count++;
        return count;
      }
      if (code === "1-4-4") {
        const [d, other] = nums(stem);
        const found = new Set<number>();
        for (const denominator of high ? [d, other] : [d])
          for (let n = 1; n <= denominator; n++)
            if (n * q > p * denominator && n * end[1] <= end[0] * denominator) {
              if (!high) return n;
              found.add((n * end[1]) / denominator);
            }
        return found.size;
      }
      const top = Math.round(100 * Number(stem.match(/\$(\d+\.\d+)\$/)?.[1]));
      let count = 0;
      for (let n = 1; n <= top; n++)
        if (n * q > p * 100 && (!high || n % 5 === 0)) count++;
      return count;
    },
  }),
);

const operationRows = [
  ["1-5-1", "심화상", false],
  ["1-5-2", "심화중", true],
  ["1-5-2", "심화상", true],
] as const;
const adding = operationRows.map(([code, difficulty, mixed]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    title: !mixed
      ? "세 진분수만큼 반죽을 합쳐 통에서 넘친 양 확인"
      : difficulty === "심화상"
        ? "대분수 두 양의 합을 이용해 셋째 통의 양까지 구하기"
        : "대분수인 두 사용량을 합친 뒤 남은 양 확인",
    basis:
      "분모를 통분하고 자연수 부분을 같은 단위로 보아 전체에서 합을 빼고 답을 확인한다.",
    make(rng): NumericTask {
      const d = 2 * intBetween(rng, 5, 9);
      const a = intBetween(rng, 2, d / 2 - 1);
      const b = intBetween(rng, d - 2 * a + 1, d - 1);
      const p = mixed ? intBetween(rng, 1, 4) : 0;
      const q = mixed ? intBetween(rng, 2, 5) : 0;
      const used = (p + q) * d + 2 * a + b;
      if (!mixed) {
        const c = intBetween(rng, 2, 4);
        const unit = 2 * d;
        const over = 2 * used + c - unit;
        return {
          parameters: { d, a, b, c },
          stem: `서로 다른 세 사람이 반죽을 각각 ${f(a, d / 2)} kg, ${f(b, d)} kg, ${f(c, unit)} kg 만들었습니다. 세 반죽을 합쳐 $1$ kg짜리 통 하나를 채웠습니다. 넘친 반죽은 ${f(1, unit)} kg가 몇 개인 양입니까?`,
          answer: over,
          distractors: [
            2 * used - unit,
            2 * used + c,
            over + a,
            over + unit + 1,
          ],
          solution: `같은 단위인 ${f(1, unit)} kg으로 바꾸면 각 사람의 반죽은 $${4 * a}$개, $${2 * b}$개, $${c}$개 분량입니다. 세 양을 더한 뒤 $1$ kg에 해당하는 $${unit}$개 분량을 빼면 $${over}$개 분량이 남습니다.`,
        };
      }
      if (difficulty === "심화상") {
        const gap = intBetween(rng, 2, d - 1);
        const total = 2 * used - gap;
        return {
          parameters: { d, a, b, p, q, gap },
          stem: `갑 통에 $${p}$ L와 ${f(a, d / 2)} L를 넣고, 을 통에 $${q}$ L와 ${f(b, d)} L를 넣었습니다. 병 통의 물은 갑과 을의 물을 합한 양보다 ${f(gap, d)} L 적습니다. 세 통을 합친 양은 ${f(1, d)} L가 몇 개인 양입니까?`,
          answer: total,
          distractors: [used - gap, 2 * used, total - gap, total + gap * 2],
          solution: `갑과 을에서 나온 물을 ${f(1, d)} L 단위로 셉니다. 갑은 $${p * d}+${2 * a}$개 분량, 을은 $${q * d}+${b}$개 분량으로 합이 $${used}$개 분량입니다. 병은 그 합보다 $${gap}$개 분량 적은 $${used - gap}$개 분량입니다. 세 통에는 모두 $${used}+${used - gap}=${total}$개 분량이 들어 있습니다.`,
        };
      }
      const begin = Math.floor(used / d) + 1;
      const left = begin * d - used;
      return {
        parameters: { d, a, b, p, q, begin },
        stem: `물통에 물이 $${begin}$ L 있었습니다. 처음에는 ${mixed ? `$${p}$ L와 ` : ""}${f(a, d / 2)} L를 썼고, 다음에는 ${mixed ? `$${q}$ L와 ` : ""}${f(b, d)} L를 썼습니다. 남은 양은 ${f(1, d)} L가 몇 개인 양입니까?`,
        answer: left,
        distractors: [
          left + a,
          left + 2 * a,
          left + 2 * a + b,
          left + 2 * a + b + 1,
        ],
        solution: `처음 쓴 물의 분수 부분을 통분하면 ${f(2 * a, d)} L입니다. 두 번 사용한 양은 자연수 부분까지 같은 단위로 바꾸면 ${f(1, d)} L가 모두 $${used}$개인 양입니다. 처음은 그 단위가 $${begin * d}$개인 양이므로 $${left}$개만큼 남습니다.`,
      };
    },
    solve(stem) {
      const [[a, d], [b, e], [c, unit], last] = fractions(stem);
      if (!mixed) return (a * unit) / d + (b * unit) / e + c - unit;
      if (difficulty === "심화상") {
        const [p, q] = nums(stem);
        const first = (p * d + a) * (last[1] / d);
        const second = (q * e + b) * (last[1] / e);
        return first + second + (first + second - (c * last[1]) / unit);
      }
      const [total, p = 0, q = 0] = nums(stem);
      let left = (total - p - q) * unit;
      left -= (a * unit) / d;
      left -= (b * unit) / e;
      return left;
    },
  }),
);

const products = (["2-2-1", "2-2-2", "2-2-4"] as const).map((code) =>
  elementaryChoice("초5", code, {
    difficulty: "심화상",
    version: "2",
    title:
      code === "2-2-1"
        ? "두 종류의 분수 길이를 여러 장씩 이어 쓸 때 완성 길이"
        : code === "2-2-2"
          ? "두 양의 분수만큼 사용한 뒤 한 번 더 쓰기에 부족한 양"
          : "분수만큼 사용한 재료에서 다시 일부를 쓰고 남은 양 확인",
    basis:
      "처음의 전체와 새로 만들어진 부분을 구별하고 각 전체에 알맞은 분수를 곱한다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 5, 9),
        c = intBetween(rng, 3, 6),
        u = intBetween(rng, 4, 8);
      const a = intBetween(rng, 2, d - 1);
      const one = d * c * u;
      if (code === "2-2-4") {
        const p = intBetween(rng, 2, c - 1),
          used = a * p * u;
        return {
          parameters: { d, c, u, a, p },
          stem: `곡물 $${one}$ g에서 ${f(a, d)}를 작은 그릇에 덜었습니다. 작은 그릇의 ${f(p, c)}를 사용하고, 나머지는 모두 처음 그릇에 되돌렸습니다. 마지막에 처음 그릇에는 몇 g이 남았습니까?`,
          answer: one - used,
          distractors: [one - a * c * u, one - used - u, one - a * u, one],
          solution: `작은 그릇에 담은 것은 전체 $${one}$ g의 ${f(a, d)}인 $${a * c * u}$ g입니다. 이 중 ${f(p, c)}를 사용했으므로 사용량은 $${used}$ g입니다. 나머지를 되돌려 처음 그릇에는 처음 양에서 사용량만 빠진 $${one - used}$ g이 남습니다.`,
        };
      }
      if (code === "2-2-1") {
        const second = d - a + 1;
        const secondCount = c + 1;
        const length = a * c + second * secondCount;
        return {
          parameters: { a, d, c, second, secondCount },
          stem: `종이 띠를 ${f(a, d)} m짜리 $${c}$장과 ${f(second, d)} m짜리 $${secondCount}$장으로 준비했습니다. 모두 이어 붙일 때 이어진 곳마다 ${f(1, d)} m씩 정확히 겹칩니다. 완성된 띠는 ${f(1, d)} m가 몇 개인 길이입니까?`,
          answer: length - 2 * c,
          distractors: [
            length,
            length - (2 * c + 1),
            length - c,
            length - (2 * c - 1),
          ],
          solution: `겹치기 전의 두 종류 길이를 ${f(1, d)} m 단위로 세면 각각 $${a}\\times${c}=${a * c}$개와 $${second}\\times${secondCount}=${second * secondCount}$개 분량입니다. 띠는 모두 $${2 * c + 1}$장이어서 붙인 곳은 $${2 * c}$군데입니다. 따라서 길이는 $${length}-${2 * c}=${length - 2 * c}$개 분량입니다.`,
        };
      }
      const numerator = intBetween(rng, Math.floor(d / 2) + 1, d - 1);
      const firstWeight = d * c * u;
      const secondWeight = c * (numerator + 1) * u;
      const firstUse = numerator * c * u;
      const secondUse = (c - 1) * (numerator + 1) * u;
      const total = firstUse + secondUse;
      const answer = 2 * total - firstWeight - secondWeight;
      return {
        parameters: { numerator, d, c, firstWeight, secondWeight },
        stem: `첫째 통에는 $${firstWeight}$ g, 둘째 통에는 $${secondWeight}$ g의 풀이 있습니다. 작업에 첫째 통의 ${f(numerator, d)}와 둘째 통의 ${f(c - 1, c)}를 사용했습니다. 같은 양을 한 번 더 쓰려면, 두 통에 남은 풀을 모두 사용해도 몇 g이 더 부족합니까?`,
        answer,
        distractors: [
          total,
          2 * total,
          total + firstWeight + secondWeight,
          answer - 1,
        ],
        solution: `첫째 통에서 $${firstWeight}\\div${d}\\times${numerator}=${firstUse}$ g, 둘째 통에서 $${secondWeight}\\div${c}\\times${c - 1}=${secondUse}$ g을 씁니다. 같은 작업을 두 번 하면 총 $${2 * total}$ g이 필요합니다. 두 통의 처음 양 $${firstWeight + secondWeight}$ g을 빼면 $${answer}$ g이 부족합니다.`,
      };
    },
    solve(stem) {
      const [[a, d], s] = fractions(stem);
      const [n, count] = nums(stem);
      if (code === "2-2-4") return (n * (d * s[1] - a * s[0])) / (d * s[1]);
      if (code === "2-2-1") return a * n + s[0] * count - (n + count - 1);
      const remaining = (n * (d - a)) / d + (count * (s[1] - s[0])) / s[1];
      return n + count - 2 * remaining;
    },
  }),
);

export const E5_FRACTION_MCQ = [...comparisons, ...adding, ...products];
