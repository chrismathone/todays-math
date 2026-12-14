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
        if (code === "1-4-2")
          return {
            parameters: { p, q, k },
            stem: `분수 ${f(p * k, q * k)}와 ${f(p * (k + 3), q * (k + 3))}를 약분하면 같은 기약분수가 됩니다. 기약분수의 분모와 분자의 합은 얼마입니까?`,
            answer: p + q,
            distractors: [p, q, k * (p + q), (k + 3) * (p + q)],
            solution: `첫째 분수는 분모와 분자를 $${k}$로, 둘째 분수는 각각 $${k + 3}$으로 나누면 ${f(p, q)}입니다. 연속한 두 수는 공약수가 $1$뿐이므로 기약분수이며 분모와 분자의 합은 $${p + q}$입니다.`,
          };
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
          gap = intBetween(rng, 2, 4);
        const D = 6 * d,
          lo = 3 * a,
          hi = lo + 2 * gap;
        const first = Math.floor(lo / 2) + 1,
          last = Math.floor(hi / 2);
        const ans = high ? last - first + 1 : first;
        return {
          parameters: { d, a, gap },
          stem: `분모가 $${D / 2}$인 분수 중 ${f(a, D / 3)}보다 크고 ${f(hi, D)} 이하인 분수를 고릅니다. 분자는 자연수입니다. ${high ? "고를 수 있는 분수는 몇 개입니까?" : "가장 작은 분수의 분자는 얼마입니까?"}`,
          answer: ans,
          distractors: [ans - 1, ans + 1, ans + 2, 2 * ans + 1],
          solution: `분모를 $${D}$로 통분하면 작은 쪽 경계의 분자는 $${lo}$, 큰 쪽 경계의 분자는 $${hi}$입니다. 분모가 $${D / 2}$인 분수의 분자를 두 배 한 값이 이 범위에 들어야 합니다. 분자는 $${first}$부터 $${last}$까지이므로 ${high ? `모두 $${ans}$개` : `가장 작은 분자는 $${ans}$`}입니다.`,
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
      const [[p, q], end] = fractions(stem);
      const high = difficulty === "심화상";
      if (code === "1-4-2") {
        for (let d = 2; d <= q; d++)
          if ((p * d) % q === 0) return d + (p * d) / q;
      }
      if (code === "1-4-1") {
        const [first, last] = nums(stem);
        if (!high) return first + (first * p) / q;
        let count = 0;
        for (let n = first + 1; n < last; n++)
          if ((n * p) % (p + q) === 0) count++;
        return count;
      }
      if (code === "1-4-4") {
        const [d] = nums(stem);
        let count = 0;
        for (let n = 1; n <= d; n++)
          if (n * q > p * d && n * end[1] <= end[0] * d) {
            if (!high) return n;
            count++;
          }
        return count;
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
    title: "두 분수의 사용량을 합친 뒤 남은 물의 양 복원",
    basis:
      "분모를 통분하고 자연수 부분을 같은 단위로 보아 전체에서 합을 빼고 답을 확인한다.",
    make(rng): NumericTask {
      const d = 2 * intBetween(rng, 5, 9);
      const a = intBetween(rng, 2, d / 2 - 1);
      const b = intBetween(rng, 3, d - 1);
      const p = mixed ? intBetween(rng, 1, 4) : 0;
      const q = mixed ? intBetween(rng, 2, 5) : 0;
      const used = (p + q) * d + 2 * a + b;
      const begin = Math.floor(used / d) + (difficulty === "심화상" ? 2 : 1);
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
      const [[a, d], [b, e], [, unit]] = fractions(stem);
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
    title: "분수만큼 사용한 재료에서 다시 일부를 쓰고 남은 양 확인",
    basis:
      "처음의 전체와 새로 만들어진 부분을 구별하고 각 전체에 알맞은 분수를 곱한다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 5, 9),
        c = intBetween(rng, 3, 6),
        u = intBetween(rng, 4, 8);
      const a = intBetween(rng, 2, d - 1);
      const one = d * c * u,
        total = one * c;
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
      const used = a * c * c * u;
      const x = code === "2-2-1";
      return {
        parameters: { d, c, u, a },
        stem: x
          ? `재료 $${one}$ g이 든 상자마다 ${f(a, d)}씩 써서 같은 작업을 했습니다. 이렇게 상자 $${c}$개의 재료를 각각 사용한 뒤, 남은 양을 모두 모으면 몇 g입니까?`
          : `풀 $${total}$ g을 똑같이 $${c}$병에 나누었습니다. 각 병의 ${f(a, d)}만큼을 사용하고, 남은 풀을 모두 합하면 몇 g입니까?`,
        answer: total - used,
        distractors: [
          total,
          total - a * c * u,
          total - a * u,
          total - a * c * u + 1,
        ],
        solution: `한 ${x ? "상자" : "병"}의 양은 $${one}$ g입니다. 그 양의 ${f(a, d)}만큼을 쓰면 $${a * c * u}$ g을 씁니다. 이런 ${x ? "상자" : "병"}가 $${c}$개이므로 총 $${used}$ g을 사용합니다. 따라서 $${total}-${used}=${total - used}$ g이 남습니다.`,
      };
    },
    solve(stem) {
      const [[a, d], s] = fractions(stem);
      const [n, count] = nums(stem);
      if (code === "2-2-4") return (n * (d * s[1] - a * s[0])) / (d * s[1]);
      const total = code === "2-2-1" ? n * count : n;
      return (total / d) * (d - a);
    },
  }),
);

export const E5_FRACTION_MCQ = [...comparisons, ...adding, ...products];
