import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const ints = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const fraction = (n: number, d: number) => `$\\dfrac{${n}}{${d}}$`;
const fracs = (stem: string) =>
  [...stem.matchAll(/\$(\d*)\\dfrac\{(\d+)\}\{(\d+)\}\$/g)].map((m) => [
    Number(m[1]) * Number(m[3]) + Number(m[2]),
    Number(m[3]),
  ]);
const dec = (n: number, places: number) =>
  `$${Math.floor(n / 10 ** places)}.${String(n % 10 ** places).padStart(places, "0")}$`;
const decimals = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\.(\d{1,3})\$/g)].map(
    (m) => Number(m[1]) * 1000 + Number(m[2].padEnd(3, "0")),
  );
const tiers = ["심화중", "심화상"] as const;

const byNaturalRows = [
  ["1-1-1", "심화상", "whole"],
  ["1-1-2", "심화상", "fraction"],
  ["1-1-3", "심화중", "mixed"],
] as const;
const byNatural = byNaturalRows.map(([code, difficulty, kind]) =>
  elementaryChoice("초6", code, {
    difficulty,
    title: "나눠 갖고 남겨 둔 분수 몫의 일부분 비교",
    basis:
      "나누는 수와 분수의 분모를 구별하고, 한 사람의 몫에서 몇 사람의 양을 합치는 조건을 적용한다.",
    make(rng): NumericTask {
      const g = intBetween(rng, 4, 8),
        n = intBetween(rng, 6, 11);
      const p = intBetween(rng, 2, n - 2);
      const d = intBetween(rng, 3, 7),
        r = intBetween(rng, 2, d - 1);
      const mixed = kind === "mixed";
      const amount =
        kind === "whole"
          ? `$${g}$`
          : mixed
            ? `$${g}\\dfrac{${r}}{${d}}$`
            : fraction(r, d);
      const numerator = kind === "whole" ? g : mixed ? g * d + r : r;
      const bottom = n * (kind === "whole" ? 1 : d);
      const ans = numerator * p;
      return {
        parameters: { g, n, p, d, r },
        stem: `주스 ${amount} L를 $${n}$명에게 똑같이 나누었습니다. 그중 $${p}$명의 몫을 다시 한 통에 모았습니다. 한 통의 주스 양을 분모가 $${bottom}$인 분수로 나타내면 분자는 얼마입니까?`,
        answer: ans,
        distractors: [
          numerator,
          numerator * (p - 1) + 1,
          numerator * (p + 1),
          numerator * n,
        ],
        solution: `처음 양은 ${kind === "whole" ? `$${numerator}$ L` : fraction(numerator, d) + " L"}입니다. $${n}$명에게 나눈 한 사람의 몫은 ${fraction(numerator, bottom)} L입니다. 같은 몫을 $${p}$명에게서 모으므로 분모는 그대로 두고 분자에 $${p}$를 곱하여 분자는 $${ans}$입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = ints(stem);
      if (kind === "whole") return (a * c * d) / b;
      const [[p, q]] = fracs(stem);
      return (p * b * c) / (a * q);
    },
  }),
);

const decimalRows = [
  ["1-3-1", "심화중", "normal"],
  ["1-3-1", "심화상", "normal"],
  ["1-3-2", "심화상", "small"],
  ["1-3-3", "심화중", "zero"],
  ["1-3-4", "심화중", "zeroTenth"],
  ["1-3-5", "심화중", "est"],
  ["1-3-5", "심화상", "est"],
] as const;
const decimalDivision = decimalRows.map(([code, difficulty, kind]) =>
  elementaryChoice("초6", code, {
    difficulty,
    title:
      kind === "est"
        ? "자연수의 나눗셈에서 몫의 소수점 위치를 어림해 찾기"
        : "소수의 나눗셈을 단위의 개수로 검산하고 두 묶음 비교",
    basis:
      "나누기 전의 전체와 한 몫의 크기를 비교하고 소수점 위치를 다른 단위에서 확인한다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 5, 9),
        m = intBetween(rng, 2, 4);
      const high = difficulty === "심화상";
      if (kind === "est") {
        const base = intBetween(rng, 13, 26);
        const q = 100 * base + 25;
        const dividend = (q * 4 * d) / 100;
        const divisor = 4 * d;
        return {
          parameters: { dividend, divisor, q },
          stem: `자연수 $${dividend}$을 자연수 $${divisor}$로 나누었습니다. ${high ? `이 몫을 $2$배 한 값` : "이 몫"}을 어림하면 $${high ? 2 * base : base}$에 가깝습니다. 구한 값을 $0.01$의 개수로 나타내면 몇 개입니까?`,
          answer: q * (high ? 2 : 1),
          distractors: high
            ? [q, q * 20, q * 2 - 50, q * 2 + 50]
            : [q * 10, q - 25, q + 25, q * 100],
          solution: `$${divisor}\\times${base}=${divisor * base}$이므로 몫은 $${base}$보다 조금 큽니다. 남은 $${d}$을 $${divisor}$로 나누면 $0.25$입니다. ${high ? `몫의 두 배는 $${2 * base}.50$이므로 $0.01$이 $${2 * q}$개 들어 있습니다.` : `따라서 몫 $${base}.25$에는 $0.01$이 $${q}$개 들어 있습니다.`}`,
        };
      }
      const q =
        kind === "small"
          ? intBetween(rng, 210, 379)
          : kind === "zeroTenth"
            ? 1000 + intBetween(rng, 20, 89)
            : kind === "zero"
              ? 125 * intBetween(rng, 5, 22)
              : intBetween(rng, 1240, 1589);
      const factor = kind === "zero" ? 8 : d;
      const amount = factor * q;
      const next = (factor + m) * (q + 125);
      const ans = high ? (kind === "small" ? q * 2 : 125) : q;
      return {
        parameters: { factor, amount, next, m },
        stem: `물 ${kind === "zero" ? dec(amount / 100, 1) : dec(amount, 3)} L를 $${factor}$통에 똑같이 나눕니다. ${high ? (kind === "small" ? "이 중 두 통의 양을 합했습니다. 합한 양은 " : `다른 물 ${dec(next, 3)} L를 $${factor + m}$통에 똑같이 나누었습니다. 두 경우에 한 통의 양의 차는 `) : "한 통의 양은 "}$0.001$ L가 몇 개인 양입니까?`,
        answer: ans,
        distractors: high
          ? kind === "small"
            ? [q, 3 * q, 10 * q, amount]
            : [q, q + 125, 1250 + q, q + q + 125]
          : [q - 10, q + 10, 10 * q, amount],
        solution: `첫 물의 양은 $0.001$ L가 $${amount}$개인 양입니다. $${factor}$통에 나누면 한 통에 $${q}$개분이 들어갑니다. ${high ? (kind === "small" ? `두 통에는 두 배인 $${ans}$개분이 들어갑니다.` : `둘째 물 한 통에는 같은 단위가 $${q + 125}$개분 들어가므로 차는 $${ans}$개입니다.`) : `따라서 한 통에 $0.001$ L가 $${q}$개 들어갑니다.`}`,
      };
    },
    solve(stem) {
      const [a, b] = ints(stem);
      const high = difficulty === "심화상";
      if (kind === "est") return (a * (high ? 200 : 100)) / b;
      const [n, p] = decimals(stem);
      const one = n / a;
      return high ? (kind === "small" ? 2 * one : p / b - one) : one;
    },
  }),
);

const byFractionRows = [
  ["2-1-1", "심화중", "same"],
  ["2-1-1", "심화상", "same"],
  ["2-1-2", "심화중", "different"],
  ["2-1-2", "심화상", "different"],
  ["2-1-3", "심화중", "whole"],
  ["2-1-3", "심화상", "whole"],
  ["2-1-4", "심화중", "inverse"],
  ["2-1-4", "심화상", "inverse"],
  ["2-1-5", "심화상", "mixed"],
] as const;
const byFraction = byFractionRows.map(([code, difficulty, kind]) =>
  elementaryChoice("초6", code, {
    difficulty,
    title:
      kind === "inverse"
        ? "분수로 나누는 식을 곱셈으로 바꾸어 배수 차이 찾기"
        : "한 몫의 용량이 분수일 때 채우는 통의 수 비교",
    basis:
      kind === "same"
        ? "같은 분모의 분수에서 단위분수의 개수를 나눈 뒤 두 몫의 차나 남긴 통을 확인한다."
        : "전체와 한 몫을 같은 기준으로 읽어 몇 배인지 계산하고 다른 조건의 결과와 비교한다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 5, 9),
        a = intBetween(rng, 2, 4),
        m = intBetween(rng, 3, 8);
      const x = intBetween(rng, 3, 6),
        grow = intBetween(rng, 2, 6);
      const high = difficulty === "심화상";
      let amount = fraction(a * (m + grow), d),
        first = fraction(a, d);
      let one = m + grow,
        two = m;
      let other = fraction(a * m, d);
      if (kind === "different" || kind === "inverse") {
        amount = fraction(a * one, d);
        other = fraction(a * two, d);
        first = fraction(a, 2 * d);
        one *= 2;
        two *= 2;
      }
      if (kind === "whole") {
        first = fraction(1, d);
        amount = `$${m + grow}$`;
        other = `$${m}$`;
        one *= d;
        two *= d;
      }
      if (kind === "mixed") {
        amount = `$${x}\\dfrac{${a}}{${d}}$`;
        first = fraction(1, d);
        other = fraction(a * m, d);
        one = x * d + a;
        two = a * m;
      }
      const returning = intBetween(rng, 1, 2);
      const ans = high ? one + two - returning : one - two;
      return {
        parameters: { d, a, m, x, grow, returning },
        stem: `첫째 주전자의 물은 ${amount} L, 둘째 주전자의 물은 ${other} L입니다. 각각 같은 크기의 컵에 ${first} L씩 남김없이 담습니다. ${high ? `물이 찬 컵을 모두 모은 뒤 그중 $${returning}$개를 꺼냈습니다. 남은 컵은 몇 개입니까?` : "두 주전자에서 담아 낸 컵 수의 차는 몇 개입니까?"}`,
        answer: ans,
        distractors: high
          ? [
              one + two,
              one + two + returning,
              one + two - returning - 1,
              one + two + 2 * returning,
            ]
          : [one, two + one, one + two + 2, one + two + 1],
        solution:
          kind === "inverse"
            ? `물의 양을 컵 한 개의 양으로 나눕니다. 분수로 나누려면 그 분수의 분모와 분자를 바꾼 수를 곱합니다. 따라서 첫째는 $${one}$개, 둘째는 $${two}$개입니다. ${high ? `두 수를 합한 뒤 $${returning}$개를 빼면 $${one + two - returning}$개입니다.` : `두 몫의 차는 $${one - two}$개입니다.`}`
            : `각 주전자 물의 양을 컵 한 개의 양으로 나눕니다. 분모를 맞춰 단위분수의 개수로 나누면 첫째에서 $${one}$개, 둘째에서 $${two}$개를 채웁니다. ${high ? `두 수를 합한 뒤 꺼낸 $${returning}$개를 빼면 $${ans}$개입니다.` : `두 몫의 차는 $${ans}$개입니다.`}`,
      };
    },
    solve(stem) {
      const high = difficulty === "심화상";
      const vs = ints(stem);
      const f = fracs(stem);
      const [a, b, unit] =
        kind === "whole" ? [[vs[0], 1], [vs[1], 1], f[0]] : f;
      const ratio = (r: number[]) => (r[0] * unit[1]) / (r[1] * unit[0]);
      const [p, q] = [ratio(a), ratio(b)];
      return high ? p + q - vs[vs.length - 1] : Math.abs(p - q);
    },
  }),
);

export const E6_DIVISION_MCQ = [
  ...byNatural,
  ...decimalDivision,
  ...byFraction,
];
