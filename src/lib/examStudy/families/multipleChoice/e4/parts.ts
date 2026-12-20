import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const simple = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((match) => Number(match[1]));
const fraction = (n: number, d: number) =>
  `$${n >= d ? Math.floor(n / d) : ""}\\dfrac{${n % d}}{${d}}$`;
const parseFraction = (stem: string) =>
  [...stem.matchAll(/\$(\d*)\\dfrac\{(\d+)\}\{(\d+)\}\$/g)].map(
    (m) => Number(m[1]) * Number(m[3]) + Number(m[2]),
  );
const fractionRecipes = [
  elementaryChoice("초4", "2-1-1", {
    version: "2",
    difficulty: "심화상",
    title: "같은 분모를 가진 두 진분수의 합과 분자의 차",
    basis:
      "받아올린 합을 진분수의 단위로 되돌리고 분자 사이의 차를 동시에 적용한다.",
    make(rng) {
      const d = intBetween(rng, 15, 22);
      const a = intBetween(rng, Math.max(9, Math.floor(d / 2) + 1), 13);
      const diff = intBetween(rng, 1, Math.min(4, d - a - 1));
      const b = a + diff;
      return {
        parameters: { d, a, b },
        stem: `분모가 $${d}$인 서로 다른 두 진분수를 더하면 ${fraction(a + b, d)}입니다. 큰 진분수의 분자는 작은 진분수의 분자보다 $${diff}$만큼 큽니다. 작은 진분수의 분자는 얼마입니까?`,
        answer: a,
        distractors: [b, a - 1, a + b, a + 2 * diff],
        solution: `합을 분모가 $${d}$인 단위분수로 세면 $${a + b}$개입니다. 큰 쪽의 분자에서 차이인 $${diff}$를 빼면 작은 쪽과 같으므로, 분자 두 개의 합에서 $${diff}$를 뺀 뒤 반으로 나누면 $${a}$입니다.`,
      };
    },
    solve(stem, choices) {
      const [d, diff] = simple(stem);
      const [sum] = parseFraction(stem);
      return choices.find((a) => a + diff < d && a + (a + diff) === sum) ?? NaN;
    },
  }),
  elementaryChoice("초4", "2-1-3", {
    version: "2",
    difficulty: "심화상",
    title: "자연수로 받아올림이 두 번 일어나는 대분수의 합",
    basis:
      "세 대분수의 분수 부분에 먼저 같은 분모를 적용하고 받아올림 횟수를 계산한다.",
    make(rng) {
      const d = intBetween(rng, 9, 16);
      const a = intBetween(rng, 2, 7);
      const b = intBetween(rng, 3, 8);
      const c = intBetween(rng, 4, 9);
      const A = a * d + d - 1;
      const B = b * d + d - 2;
      const C = c * d + d - 3;
      const whole = a + b + c + 2;
      return {
        parameters: { d, A, B, C },
        stem: `세 길이는 각각 ${fraction(A, d)} m, ${fraction(B, d)} m, ${fraction(C, d)} m입니다. 세 길이를 모두 이어 붙여 대분수로 나타냈을 때 자연수 부분은 얼마입니까?`,
        answer: whole,
        distractors: [whole - 2, whole - 1, whole + 1, whole + 2],
        solution: `처음에 적힌 자연수 부분만 더하면 $${whole - 2}$입니다. 분수 부분에 있는 단위분수를 더하면 $${3 * d - 6}$개인데, 분모가 $${d}$이므로 두 묶음을 자연수로 올릴 수 있습니다. 따라서 자연수 부분은 $${whole}$입니다.`,
      };
    },
    solve(stem) {
      const d = Number(stem.match(/\\dfrac\{\d+\}\{(\d+)\}/)?.[1]);
      let units = parseFraction(stem).reduce((a, b) => a + b, 0);
      let whole = 0;
      while (units >= d && d > 0) {
        units -= d;
        whole++;
      }
      return whole;
    },
  }),
  elementaryChoice("초4", "2-1-4", {
    version: "2",
    difficulty: "심화상",
    title: "남은 두 대분수 길이가 같아지는 추가 사용량",
    basis: "각자 먼저 써 버린 길이를 뺀 뒤 서로 다른 남은 양을 비교한다.",
    make(rng) {
      const d = intBetween(rng, 11, 19);
      const left = 5 * d + intBetween(rng, 2, 4);
      const usedLeft = d + intBetween(rng, 6, 9);
      const right = 7 * d + intBetween(rng, 2, 5);
      const usedRight = 2 * d + intBetween(rng, 4, 7);
      const answer = right - usedRight - (left - usedLeft);
      return {
        parameters: { d, left, usedLeft, right, usedRight },
        stem: `가의 끈 ${fraction(left, d)} m에서 ${fraction(usedLeft, d)} m를, 나의 끈 ${fraction(right, d)} m에서 ${fraction(usedRight, d)} m를 먼저 사용했습니다. 나의 남은 끈이 가의 남은 끈과 같은 길이가 되려면, 나의 끈을 분모가 $${d}$인 단위분수 m로 세어 몇 개만큼 더 써야 합니까?`,
        answer,
        distractors: [answer - 1, answer + 1, answer + d, right - usedRight],
        solution: `길이를 분모가 $${d}$인 단위분수로 세면 가에 남은 양은 $${left}-${usedLeft}=${left - usedLeft}$개, 나에 남은 양은 $${right}-${usedRight}=${right - usedRight}$개입니다. 길이를 같게 하려면 나에서 차이인 $${answer}$개만큼 더 씁니다.`,
      };
    },
    solve(stem, choices) {
      const [a, removeA, b, removeB] = parseFraction(stem);
      return choices.find((used) => b - removeB - used === a - removeA) ?? NaN;
    },
  }),
];

const decimal = (n: number, places: number) =>
  `$${Math.floor(n / 10 ** places)}.${String(n % 10 ** places).padStart(places, "0")}$`;
const decimals = (stem: string, places: number) =>
  [...stem.matchAll(/\$(\d+)\.(\d+)\$/g)].map(
    (m) => Number(m[1]) * 10 ** places + Number(m[2].padEnd(places, "0")),
  );
const decimalBasics = [
  ["2-3-1", "심화상"],
  ["2-3-2", "심화중"],
  ["2-3-2", "심화상"],
] as const;

const decimalsComparing = decimalBasics.map(([code, difficulty]) =>
  elementaryChoice("초4", code, {
    difficulty,
    title:
      code === "2-3-1"
        ? "소수 첫째와 셋째 자릿값으로 수 맞추기"
        : "자릿수가 서로 다른 두 소수 사이의 수 비교",
    basis:
      "소수 부분을 같은 자리에서 읽고 자연수 부분을 뛰어넘는 경우에도 자리값을 확인한다.",
    make(rng): NumericTask {
      const whole = intBetween(rng, 2, 8);
      const a = intBetween(rng, 61, 85);
      const b = intBetween(rng, 12, 33);
      const low = 100 * whole + a;
      const high = 100 * (whole + 1) + b;
      if (code === "2-3-1") {
        const tenth = intBetween(rng, 3, 7);
        const hundredth = intBetween(rng, 2, 7);
        const thousandth = intBetween(rng, 2, 6);
        const count = 1000 * whole + 100 * tenth + 10 * hundredth + thousandth;
        return {
          parameters: { whole, tenth, hundredth, thousandth },
          stem: `소수 세 자리 수에 $1$이 $${whole}$개, $0.1$이 $${tenth}$개, $0.01$이 $${hundredth}$개, $0.001$이 $${thousandth}$개 들어 있습니다. 여기에서 $0.01$ 두 개를 $0.001$로 바꾸어 세고, 남은 자리까지 같은 단위인 $0.001$로 모두 나타내면 $0.001$이 몇 개입니까?`,
          answer: count,
          distractors: [count - 20, count - 18, count - thousandth, count + 20],
          solution: `$1$은 $0.001$이 $1000$개이고 $0.1$은 $100$개, $0.01$은 $10$개입니다. 두 개의 $0.01$을 먼저 바꾸어도 수의 크기는 같으므로 모두 더하면 $${whole * 1000}+${tenth * 100}+${hundredth * 10}+${thousandth}=${count}$개입니다.`,
        };
      }
      const upper = difficulty === "심화상";
      const bound = upper ? 100 * (whole + 1) + 10 * Math.floor(b / 10) : high;
      const count = upper
        ? Math.floor(bound / 5) - Math.floor(low / 5)
        : bound - low - 1;
      return {
        parameters: { low, bound },
        stem: `${decimal(low, 2)}보다 크고 ${decimal(bound / (upper ? 10 : 1), upper ? 1 : 2)}${upper ? " 이하" : "보다 작은"} 수 중, $0.01$이 자연수 개 들어 있는 수를 고릅니다. ${upper ? "$0.01$의 개수가 $5$씩 뛰어 세어 나오는 수일 때만 고릅니다. " : ""}고를 수 있는 수는 모두 몇 개입니까?`,
        answer: count,
        distractors: upper
          ? [count - 1, count + 1, bound - low, Math.floor((bound - low) / 2)]
          : [count - 1, count + 1, count + 2, count + 10],
        solution: `두 끝값을 $0.01$로 세면 각각 $${low}$개와 $${bound}$개입니다. 처음 끝값은 뺍니다. ${upper ? `두 번째 끝값까지 $5$씩 뛰어 세어 나오는 수만 남겨 $${count}$개를 얻습니다.` : `두 번째 끝값도 빼므로 $${low + 1}$부터 $${bound - 1}$까지 $${count}$개입니다.`}`,
      };
    },
    solve(stem) {
      if (code === "2-3-1") {
        const [, a, b, c, d] = simple(stem);
        return decimals(`$${a}.${b}${c}${d}$`, 3)[0];
      }
      const [a, b] = decimals(stem, 2);
      let count = 0;
      const upper = difficulty === "심화상";
      for (let n = a + 1; n < b + (upper ? 1 : 0); n++)
        if (!upper || n % 5 === 0) count++;
      return count;
    },
  }),
);

const decimalCalculating = [
  elementaryChoice("초4", "2-3-4", {
    version: "2",
    difficulty: "심화상",
    title: "서로 다른 두 합에서 전체를 중복 없이 구하기",
    basis: "두 소수의 합에 공통으로 들어 있는 한 항목을 한 번만 센다.",
    make(rng) {
      const a = intBetween(rng, 26, 38);
      const b = intBetween(rng, 17, 25);
      const c = intBetween(rng, 41, 52);
      const answer = a + b + c;
      return {
        parameters: { a, b, c },
        stem: `세 끈 가, 나, 다를 잰 결과, 가와 나의 합은 ${decimal(a + b, 1)} m, 나와 다의 합은 ${decimal(b + c, 1)} m입니다. 나가 ${decimal(b, 1)} m이면 전체 길이는 $0.1$ m가 몇 개 들어 있는 길이입니까?`,
        answer,
        distractors: [a + b + 2 * c, answer + b, answer - b, answer + 1],
        solution: `두 길이의 합을 더하면 ${decimal(answer + b, 1)} m이지만 나의 길이는 두 번 더했습니다. 나의 길이 ${decimal(b, 1)} m를 한 번 빼면 전체는 ${decimal(answer, 1)} m로, $0.1$ m가 $${answer}$개인 길이입니다.`,
      };
    },
    solve(stem) {
      const [aAndB, bAndC, b] = decimals(stem, 1);
      const a = aAndB - b;
      const c = bAndC - b;
      return a + b + c;
    },
  }),
  elementaryChoice("초4", "2-3-5", {
    version: "2",
    difficulty: "심화상",
    title: "덜어 옮기면서 한 자리 소수 두 양을 맞추기",
    basis:
      "한 번 따를 때 양쪽 양이 반대 방향으로 바뀌어 차가 두 배씩 줄어든다.",
    make(rng) {
      const small = intBetween(rng, 17, 29);
      const amount = intBetween(rng, 6, 13);
      const large = small + 2 * amount;
      return {
        parameters: { small, large },
        stem: `두 통에 물이 각각 ${decimal(small, 1)} L와 ${decimal(large, 1)} L 있습니다. 큰 양이 든 통에서 작은 양이 든 통으로 물을 옮겨 두 통에 같은 양이 있게 하려면 $0.1$ L가 몇 개인 양을 옮겨야 합니까?`,
        answer: amount,
        distractors: [2 * amount, amount - 1, amount + 1, small + amount],
        solution: `두 통의 차는 ${decimal(2 * amount, 1)} L입니다. 옮긴 양만큼 한 통은 줄고 다른 통은 늘어나므로, 두 통을 맞추려면 차의 반인 ${decimal(amount, 1)} L를 옮깁니다. 이는 $0.1$ L가 $${amount}$개인 양입니다.`,
      };
    },
    solve(stem, choices) {
      const [a, b] = decimals(stem, 1);
      return choices.find((n) => a + n === b - n) ?? NaN;
    },
  }),
  elementaryChoice("초4", "2-3-6", {
    version: "2",
    difficulty: "심화상",
    title: "소수 두 자리 기록의 합으로 빠진 값을 맞추기",
    basis: "소수점 자리를 맞춰 세 구간을 더하고 목표량을 넘는지 비교한다.",
    make(rng) {
      const a = intBetween(rng, 117, 196);
      const b = intBetween(rng, 238, 319);
      const c = intBetween(rng, 131, 189);
      const total = a + b + c;
      return {
        parameters: { a, b, c },
        stem: `이어달리기에서 세 사람이 뛴 거리의 합이 정확히 ${decimal(total, 2)} km가 되면 목표를 달성합니다. 첫째는 ${decimal(a, 2)} km, 둘째는 ${decimal(b, 2)} km를 뛰었습니다. 셋째는 $0.01$ km가 몇 개인 거리를 뛰어야 합니까?`,
        answer: c,
        distractors: [a + c, b + c, c - 10, c + 10],
        solution: `먼저 뛴 두 사람의 거리를 소수점 자리에 맞춰 더하면 ${decimal(a + b, 2)} km입니다. 전체가 ${decimal(total, 2)} km가 되려면 여기에 ${decimal(c, 2)} km를 더해야 합니다. 이 거리는 $0.01$ km가 $${c}$개인 거리입니다.`,
      };
    },
    solve(stem, choices) {
      const [total, a, b] = decimals(stem, 2);
      return choices.find((c) => a + b + c === total) ?? NaN;
    },
  }),
  elementaryChoice("초4", "2-3-7", {
    version: "2",
    difficulty: "심화상",
    title: "두 번 재어 남긴 길이 차와 필요한 추가 절단량",
    basis:
      "두 소수의 차에 두 차례의 절단을 반영하여 마지막 길이가 같아지는 양을 구한다.",
    make(rng) {
      const shorter = intBetween(rng, 165, 216);
      const gap = intBetween(rng, 24, 39);
      const cutShort = intBetween(rng, 8, 15);
      const cutLong = intBetween(rng, 11, 22);
      const longer = shorter + gap;
      const answer = gap - cutLong + cutShort;
      return {
        parameters: { shorter, longer, cutShort, cutLong },
        stem: `가 끈의 길이는 ${decimal(shorter, 2)} m, 나 끈의 길이는 ${decimal(longer, 2)} m입니다. 가에서 ${decimal(cutShort, 2)} m를, 나에서 ${decimal(cutLong, 2)} m를 잘랐습니다. 이제 나에서 $0.01$ m를 몇 개만큼 더 잘라야 남은 두 끈의 길이가 같아집니까?`,
        answer,
        distractors: [
          answer + 1,
          answer - 1,
          answer + cutLong,
          answer + cutShort + cutLong,
        ],
        solution: `먼저 자른 뒤 가는 ${decimal(shorter - cutShort, 2)} m, 나는 ${decimal(longer - cutLong, 2)} m입니다. 나의 남은 양에서 가의 남은 양을 빼면 ${decimal(answer, 2)} m이므로 $0.01$ m를 $${answer}$개만큼 더 자릅니다.`,
      };
    },
    solve(stem, choices) {
      const [a, b, c, d] = decimals(stem, 2);
      return choices.find((n) => b - (d + n) === a - c) ?? NaN;
    },
  }),
];

export const E4_PART_MCQ = [
  ...fractionRecipes,
  ...decimalsComparing,
  ...decimalCalculating,
];
