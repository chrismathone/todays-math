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
const fractions = [
  ["2-1-1", "진분수의 합", 0],
  ["2-1-3", "대분수의 합", 1],
  ["2-1-4", "대분수의 차", 2],
] as const;
const fractionRecipes = fractions.map(([code, name, kind]) =>
  elementaryChoice("초4", code, {
    difficulty: "심화상",
    title: `${name}을 만족하는 분자 카드 찾기`,
    basis:
      "분모가 같은 분수에서 자연수와 분수를 같은 단위로 바꾸고 합이나 차로부터 숨은 분자를 확인한다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 11, 19);
      const a = intBetween(rng, 4, 7);
      const b = d - a + intBetween(rng, 2, 3);
      const q = intBetween(rng, 2, 4);
      const z = intBetween(rng, 3, 7);
      const A = (kind === 0 ? 0 : kind === 1 ? q : q + z) * d + a;
      const B = (kind === 0 ? 0 : z) * d + b;
      const unit = kind === 0 ? "" : `$${z}$과 분수 부분이 붙은 대분수로, `;
      const total = kind === 2 ? A - B : A + B;
      return {
        parameters: { d, A, B },
        stem: `${fraction(A, d)}${kind === 2 ? "에서 어떤 수를 뺐더니" : "와 어떤 수를 더했더니"} ${fraction(total, d)}이 되었습니다. 어떤 수는 ${unit}분모가 $${d}$이고 분자는 자연수입니다. 분자가 분모보다 작을 때 어떤 수의 분자는 얼마입니까?`,
        answer: b,
        distractors: [b - 1, b + 1, d + 2, d + b],
        solution: `전체 하나는 분모가 $${d}$인 단위분수 $${d}$개와 같습니다. 처음 양과 결과를 각각 단위분수의 수로 바꾸면 $${A}$개와 $${total}$개입니다. 두 수의 차는 $${B}$개입니다. ${kind ? `그중 자연수 부분인 $${z * d}$개를 빼면 ` : ""}분수 부분의 단위분수 개수는 $${b}$개여서 분자는 $${b}$입니다.`,
      };
    },
    solve(stem) {
      const [a, result] = parseFraction(stem);
      const all = simple(stem);
      const d = all[all.length - 1];
      const whole = kind === 0 ? 0 : all[0];
      for (let n = 1; n < d; n++)
        if (a + (kind === 2 ? -1 : 1) * (whole * d + n) === result) return n;
      return NaN;
    },
  }),
);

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

const decimalOperations = [
  ["2-3-4", 1, false],
  ["2-3-5", 1, true],
  ["2-3-6", 2, false],
  ["2-3-7", 2, true],
] as const;
const decimalCalculating = decimalOperations.map(([code, places, subtract]) =>
  elementaryChoice("초4", code, {
    difficulty: "심화상",
    title: `두 기록을 복원한 뒤 소수의 ${subtract ? "차" : "합"} 구하기`,
    basis:
      "소수 부분을 같은 자리에 맞춰 두 자료의 이전 값을 따로 복원하고 합이나 차를 검산한다.",
    make(rng): NumericTask {
      const scale = 10 ** places;
      const a = intBetween(rng, 2 * scale + 2, 5 * scale - 2);
      const b = intBetween(rng, 7 * scale + 2, 10 * scale - 2);
      const x = intBetween(rng, 3, Math.floor(scale * 0.7));
      const y = intBetween(rng, x + 1, Math.floor(scale * 1.2));
      const k = subtract ? b - a : b + a;
      return {
        parameters: { a, b, x, y },
        stem: `가의 끈 길이는 ${decimal(x, places)}만큼 늘여 ${decimal(a + x, places)}가 되었고, 나의 끈 길이는 ${decimal(y, places)}만큼 줄여 ${decimal(b - y, places)}가 되었습니다. 처음 두 끈 길이의 ${subtract ? "차" : "합"}은 ${decimal(1, places)}이 몇 개인 양입니까?`,
        answer: k,
        distractors: subtract
          ? [b - a - y - x, b - a - y, b - a + x, b - a + y + x]
          : [a + b + x - y, a + b - y, a + b + x, a + b - x - y],
        solution: `가는 늘인 길이에서 ${decimal(x, places)}를 빼어 처음 길이 ${decimal(a, places)}를 구합니다. 나는 줄인 길이에 ${decimal(y, places)}를 더하면 처음 길이 ${decimal(b, places)}입니다. 소수점을 맞춰 두 길이를 ${subtract ? "빼면" : "더하면"} ${decimal(k, places)}이므로 ${decimal(1, places)}이 $${k}$개인 양입니다.`,
      };
    },
    solve(stem) {
      const [x, a, y, b] = decimals(stem, places);
      const p = (a - x) / 10 ** places;
      const q = (b + y) / 10 ** places;
      return Math.round((subtract ? q - p : q + p) * 10 ** places);
    },
  }),
);

export const E4_PART_MCQ = [
  ...fractionRecipes,
  ...decimalsComparing,
  ...decimalCalculating,
];
