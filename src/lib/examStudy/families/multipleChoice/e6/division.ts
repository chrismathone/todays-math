import { intBetween } from "@/lib/elementary/rng";
import { mathJosa } from "@/lib/elementary/format";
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

const byNaturalRows = [
  ["1-1-1", "심화상", "whole"],
  ["1-1-2", "심화상", "fraction"],
  ["1-1-3", "심화중", "mixed"],
] as const;
const byNatural = byNaturalRows.map(([code, difficulty, kind]) =>
  elementaryChoice("초6", code, {
    difficulty,
    ...(kind !== "whole" && { version: "2" }),
    title:
      kind === "fraction"
        ? "한 몫을 반씩 나눈 뒤 여러 몫의 양 합치기"
        : kind === "mixed"
          ? "대분수를 똑같이 나누고 일부를 덜어 낸 나머지"
          : "똑같이 나눈 자연수 양에서 여러 몫의 분자 구하기",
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
      if (kind === "fraction") {
        const answer = (2 * p - 1) * r;
        return {
          parameters: { n, p, d, r },
          stem: `물감 ${amount} L를 $${n}$명이 똑같이 나누었습니다. 그중 $${p}$명이 자기 몫을 모으는데, 그중 한 명은 자기 몫의 반만 보탭니다. 모은 양을 분모가 $${2 * bottom}$인 분수로 쓰면 분자는 얼마입니까?`,
          answer,
          distractors: [2 * p * r, 2 * (p - 1) * r, answer + 1, 2 * n * r],
          solution: `물감 전체를 $${n}$명에게 나누면 한 사람의 몫은 ${fraction(r, bottom)} L입니다. 분모를 $${2 * bottom}$로 맞추면 한 몫은 ${fraction(2 * r, 2 * bottom)} L, 반 몫은 ${fraction(r, 2 * bottom)} L입니다. 한 몫을 전부 보탠 사람이 $${p - 1}$명이고 반을 보탠 사람이 한 명이므로 분자는 $${p - 1}\\times${2 * r}+${r}=${answer}$입니다.`,
        };
      }
      if (mixed) {
        const answer = numerator * (n - p);
        return {
          parameters: { n, p, d, r, g },
          stem: `꿀 ${amount} L를 $${n}$병에 똑같이 담았습니다. 그중 $${p}$병을 선물하고 처음에 남겨 둔 병을 한곳에 모았습니다. 나머지 꿀을 분모가 $${bottom}$인 분수로 쓰면 분자는 얼마입니까?`,
          answer,
          distractors: [answer - 1, answer + 1, numerator, n * numerator],
          solution: `처음 꿀 ${amount} L를 가분수 ${fraction(numerator, d)} L로 바꾸어 $${n}$병으로 똑같이 나누면 한 병은 ${fraction(numerator, bottom)} L입니다. 선물하고 나면 $${n}-${p}=${n - p}$병이므로 분자는 $${numerator}\\times${n - p}=${answer}$입니다.`,
        };
      }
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
      const shares = kind === "mixed" ? a - b : b - 0.5;
      return (p * shares * c) / (a * q);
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
    version: "2",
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
          stem: mathJosa(
            `자연수 $${dividend}$을 자연수 $${divisor}$로 나누었습니다. ${high ? `이 몫을 $2$배 한 값` : "이 몫"}을 어림하면 $${high ? 2 * base : base}$에 가깝습니다. 구한 값을 $0.01$의 개수로 나타내면 몇 개입니까?`,
          ),
          answer: q * (high ? 2 : 1),
          distractors: high
            ? [q, q * 20, q * 2 - 50, q * 2 + 50]
            : [q * 10, q - 25, q + 25, q * 100],
          solution: mathJosa(
            `$${divisor}\\times${base}=${divisor * base}$이므로 몫은 $${base}$보다 조금 큽니다. 남은 $${d}$을 $${divisor}$로 나누면 $0.25$입니다. ${high ? `몫의 두 배는 $${2 * base}.50$이므로 $0.01$이 $${2 * q}$개 들어 있습니다.` : `따라서 몫 $${base}.25$에는 $0.01$이 $${q}$개 들어 있습니다.`}`,
          ),
        };
      }
      if (kind === "zero") {
        const whole = intBetween(rng, 4, 15);
        const possibleTenths = [2, 4, 6, 8].filter(
          (tenth) => (whole * 10 + tenth) % 8 !== 0,
        );
        const tenth =
          possibleTenths[intBetween(rng, 0, possibleTenths.length - 1)];
        const tenths = 10 * whole + tenth;
        const amount = 100 * tenths;
        const portion = amount / 8;
        const count = intBetween(rng, 2, 4);
        const answer = portion * count;
        return {
          parameters: { tenths, count },
          stem: `색 끈 ${dec(tenths, 1)} m를 $8$등분했습니다. 그중 $${count}$조각을 이어 붙였습니다. 이어 붙인 끈의 길이를 mm로 나타내면 얼마입니까? 끈을 붙인 자리의 길이는 겹치지 않습니다.`,
          answer,
          distractors: [portion, answer - 1, answer + 1, answer * 10],
          solution: `$${whole}.${tenth}\\div8$에서 끈 한 조각의 길이는 소수 첫째 자리 뒤에 $0$을 더 내려서 구합니다. $${whole}.${tenth}\\div8=${Math.floor(portion / 1000)}.${String(portion % 1000).padStart(3, "0")}$이므로 한 조각은 $${portion}$ mm입니다. $${count}$조각을 이으면 $${portion}\\times${count}=${answer}$ mm입니다.`,
        };
      }
      const q =
        kind === "small"
          ? intBetween(rng, 210, 379)
          : kind === "zeroTenth"
            ? 1000 + intBetween(rng, 20, 89)
            : intBetween(rng, 1240, 1589);
      const factor = d;
      const amount = factor * q;
      const next = (factor + m) * (q + 125);
      const ans = high ? (kind === "small" ? q * 2 : 125) : q;
      const ordinary = kind === "normal";
      return {
        parameters: { factor, amount, next, m },
        stem:
          ordinary || high
            ? `물 ${dec(amount, 3)} L를 $${factor}$통에 똑같이 나눕니다. ${high ? (kind === "small" ? "이 중 두 통의 양을 합했습니다. 합한 양은 " : `다른 물 ${dec(next, 3)} L를 $${factor + m}$통에 똑같이 나누었습니다. 두 경우에 한 통의 양의 차는 `) : "한 통의 양은 "}$0.001$ L가 몇 개인 양입니까?`
            : `향신료 ${dec(amount, 3)} kg을 $${factor}$봉지에 똑같이 담았습니다. 한 봉지에서 $1$ kg을 덜었을 때 남은 향신료는 몇 g입니까?`,
        answer: !high && kind === "zeroTenth" ? q - 1000 : ans,
        distractors: high
          ? kind === "small"
            ? [q, 3 * q, 10 * q, amount]
            : [q, q + 125, 1250 + q, q + q + 125]
          : kind === "zeroTenth"
            ? [q - 1001, q - 999, q, 10 * (q - 1000)]
            : [q - 10, q + 10, 10 * q, amount],
        solution:
          kind === "zeroTenth"
            ? `한 봉지의 양은 $${dec(amount, 3).slice(1, -1)}\\div${factor}=1.${String(q - 1000).padStart(3, "0")}$ kg입니다. 몫의 소수 첫째 자리에 $0$을 써야 합니다. $1$ kg을 덜면 $${q - 1000}\\times0.001$ kg이고, $0.001$ kg은 $1$ g이므로 $${q - 1000}$ g이 남습니다.`
            : `첫 물의 양은 $0.001$ L가 $${amount}$개인 양입니다. $${factor}$통으로 나누므로 한 통은 $${amount}\\div${factor}=${q}$개분입니다. ${high ? (kind === "small" ? `두 통을 합하면 $${q}\\times2=${ans}$개분입니다.` : `둘째 물 한 통에는 같은 단위가 $${next}\\div${factor + m}=${q + 125}$개 들어 있습니다. 한 통씩 비교한 차이는 $${q + 125}-${q}=${ans}$개입니다.`) : `따라서 한 통에 $0.001$ L가 $${q}$개 들어갑니다.`}`,
      };
    },
    solve(stem) {
      const [a, b] = ints(stem);
      const high = difficulty === "심화상";
      if (kind === "est") return (a * (high ? 200 : 100)) / b;
      const [n, p] = decimals(stem);
      const one = n / a;
      if (kind === "zero") return one * b;
      if (kind === "zeroTenth") return one - b * 1000;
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
    version: "2",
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
      const x = Math.floor((a * m) / d) + intBetween(rng, 2, 5),
        grow = intBetween(rng, 2, 6);
      const high = difficulty === "심화상";
      if (kind === "inverse") {
        const full = a * m + grow;
        const smaller = m + grow;
        const aCount = full * 2;
        const bCount = full;
        const answer = high ? aCount + bCount - smaller : aCount - bCount;
        return {
          parameters: { full, d, smaller },
          stem: `길이가 똑같은 색 테이프 두 줄은 각각 ${fraction(full, d)} m입니다. 파란 테이프는 ${fraction(1, 2 * d)} m씩, 노란 테이프는 ${fraction(1, d)} m씩 남김없이 자릅니다. ${high ? `노란 조각만 $${smaller}$개를 먼저 쓰고, 두 색의 남은 조각을 모두 모읍니다. 모은 조각은 몇 개입니까?` : "파란 조각은 노란 조각보다 몇 개 더 많습니까?"}`,
          answer,
          distractors: high
            ? [
                aCount + bCount,
                answer - 1,
                answer + 1,
                aCount + bCount + smaller,
              ]
            : [bCount - 1, aCount, aCount + bCount, bCount + 1],
          solution: `분수로 나누는 대신 그 분수의 분모와 분자를 바꾼 수를 곱합니다. 파란 조각은 $\\dfrac{${full}}{${d}}\\times${2 * d}=${aCount}$개, 노란 조각은 $\\dfrac{${full}}{${d}}\\times${d}=${bCount}$개입니다. ${high ? `노란 조각만 먼저 썼으므로 $${aCount}+(${bCount}-${smaller})=${answer}$개를 모읍니다.` : `파란 조각에서 노란 조각 수를 빼면 $${aCount}-${bCount}=${answer}$개입니다.`}`,
        };
      }
      let amount = fraction(a * (m + grow), d),
        first = fraction(a, d);
      let one = m + grow,
        two = m;
      let other = fraction(a * m, d);
      if (kind === "different") {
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
      if (kind === "mixed") {
        const answer = one - two + returning;
        return {
          parameters: { d, a, m, x, returning },
          stem: `두 물통에서 물을 따로 덜어 한 컵에 ${first} L씩 담습니다. 큰 물통의 ${amount} L와 작은 물통의 ${other} L를 모두 사용합니다. 큰 물통에서 나온 컵과 작은 물통에서 나온 컵을 하나씩 짝지었습니다. 이후 짝지은 큰 물통 컵 중 $${returning}$개를 가져와 큰 물통의 짝 없는 컵과 합쳤습니다. 모은 큰 물통 컵은 몇 개입니까?`,
          answer,
          distractors: [one - two, answer + 1, one, one + two],
          solution: `큰 물통은 대분수를 가분수로 바꾸면 ${fraction(one, d)} L이므로 ${first} L씩 $${one}$컵을 채웁니다. 작은 물통은 같은 방법으로 $${two}$컵을 채웁니다. 작은 물통 컵마다 큰 물통 컵을 하나씩 쓰면 큰 물통에서 $${one}-${two}=${one - two}$컵이 남습니다. 짝지은 컵에서 $${returning}$컵을 가져오므로 $${one - two}+${returning}=${answer}$컵입니다.`,
        };
      }
      const ans = high ? one + two - returning : one - two;
      return {
        parameters: { d, a, m, x, grow, returning },
        stem: `첫째 주전자의 물은 ${amount} L, 둘째 주전자의 물은 ${other} L입니다. ${kind === "different" ? "두 주전자의 물을 섞지 않고 같은 컵을 써서" : "각각 같은 크기의 컵에"} ${first} L씩 남김없이 담습니다. ${high ? `물이 찬 컵을 모두 모은 뒤 그중 $${returning}$개를 꺼냈습니다. 남은 컵은 몇 개입니까?` : "두 주전자에서 담아 낸 컵 수의 차는 몇 개입니까?"}`,
        answer: ans,
        distractors: high
          ? [
              one + two,
              one + two + returning,
              one + two - returning - 1,
              one + two + 2 * returning,
            ]
          : [one, two + one, one + two + 2, one + two + 1],
        solution: `분모를 컵 한 개의 양과 같게 맞춥니다. $${kind === "different" ? 2 * d : d}$분의 1을 기준으로 첫째 물은 $${one * (kind === "whole" ? 1 : a)}$개분, 둘째 물은 $${two * (kind === "whole" ? 1 : a)}$개분입니다. 컵 한 개가 $${kind === "whole" ? 1 : a}$개분이므로 첫째는 $${one}$컵, 둘째는 $${two}$컵입니다. ${high ? `합쳐서 $${returning}$컵을 꺼내면 $${one}+${two}-${returning}=${ans}$컵입니다.` : `두 컵 수의 차는 $${one}-${two}=${ans}$컵입니다.`}`,
      };
    },
    solve(stem) {
      const high = difficulty === "심화상";
      const vs = ints(stem);
      const f = fracs(stem);
      if (kind === "inverse") {
        const [
          [amount, denominator],
          [blue, blueDenom],
          [yellow, yellowDenom],
        ] = f;
        const first = (amount * blueDenom) / (denominator * blue);
        const second = (amount * yellowDenom) / (denominator * yellow);
        return high ? first + second - vs[0] : first - second;
      }
      const [a, b, unit] =
        kind === "whole" ? [[vs[0], 1], [vs[1], 1], f[0]] : f;
      if (kind === "mixed") {
        const [piece, large, small] = f;
        return (
          ((large[0] - small[0]) * piece[1]) / (large[1] * piece[0]) + vs[0]
        );
      }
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
