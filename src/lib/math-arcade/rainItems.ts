import { withParticle } from "@/lib/stepwise/josa";
import type { ArcadeRng } from "./rng";

/**
 * 연산 산성비(D)의 식 — 학년별 짧은 계산식과 보기 넷 (Wire · Hi-fi · 합의 2026-12-11).
 *
 * 방울 하나는 2 ~ 4초 안에 암산으로 풀고 번호를 고른다(직접 치는 입력은 없다). 그래서
 *  - 답은 전부 정수고, 그 학년까지 배운 것만 쓴다(초등에 음수 · 문자 · 제곱근 없음).
 *  - 오답은 «그 식에서 흔한 실수»의 값이다. 모자랄 때만 답 ± 1 · ± 2 · ± 10 으로 채운다.
 *    계산 없이 지워지는 값(나눗셈의 몫이 나뉘는 수보다 큼 · 전체의 일부가 전체보다 큼)은 내지 않는다.
 *  - 보기는 크기 차례로 놓는다(수는 그래야 찾기 쉽다). 대신 정답이 그 네 자리에 고르게 오도록
 *    **정답이 설 자리를 먼저 뽑고** 거기에 맞춰 오답을 고른다 — 가운데만 고르는 학생이 계산 없이 맞히면 안 된다
 *    (`src/lib/stepwise/generate.ts` 의 `rankBalanced` 와 같은 까닭).
 *  - 답과 부호만 다른 값(7 과 −7) · 열 배인 값(4 와 40)은 **혼자 내지 않는다.** 그런 짝이 하나뿐이면 계산 없이
 *    그 짝 안에서 고르게 된다(열 배 쪽은 늘 작은 쪽이 답이다). 낼 때는 다른 보기에도 같은 짝을 붙여 둘씩 낸다
 *    — [−10, −4, 4, 10] · [4, 8, 40, 80]. «부호를 틀렸나 · 크기를 틀렸나» 두 가지 실수가 그대로 네 보기가 된다.
 *
 * 전부 순수 함수다 — 같은 난수면 같은 식.
 */
export type RainItem = {
  /**
   * 방울에 적히는 글 — 일반 글자(«9 × 6» · «56 ÷ 7» · «12와 18의 최대공약수» · «(−7) + 3» · «√49»).
   * 곱하기 ×, 나누기 ÷, 빼기 · 음수 부호는 − (U+2212).
   */
  text: string;
  /** 정수. */
  answer: number;
  /** 보기 넷 — 서로 다른 정수 · 오름차순. */
  choices: number[];
  answerIndex: number;
  /** 식의 종류 이름(시험 · 집계용). */
  kind: string;
};

export const RAIN_GRADES = [
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
] as const;
type RainGrade = (typeof RAIN_GRADES)[number];

/** 빼기 · 음수 부호(U+2212) — 자판의 «-» 가 아니다. */
const MINUS = "−";

/** 수를 글로 — 음수 부호는 U+2212. 화면의 보기와 한 판 끝의 «내 답 · 정답»도 방울의 글과 같은 부호로 적는다. */
export function rainNumber(n: number): string {
  return n < 0 ? `${MINUS}${-n}` : String(n);
}

/** 식 안의 수 — 음수는 괄호로 감싼다: (−7) + 3. */
const inParens = (n: number) => (n < 0 ? `(${rainNumber(n)})` : String(n));

/* ── 식 하나의 밑그림 ─────────────────────────────────────────────── */

type Draft = {
  text: string;
  answer: number;
  /** 흔한 실수에서 나온 값 — 그럴듯한 차례. 답보다 작은 쪽 · 큰 쪽에서 각각 앞의 것부터 쓴다. */
  slips?: number[];
  /** 오답 셋을 종류가 직접 짰다(두 가지 실수의 짝) — 그대로 쓴다. 정답의 자리도 종류가 맞춰 둔다. */
  wrong?: number[];
  /** 모자랄 때 채우는 간격 — 답 ± step · ± 2step …(기본 1). */
  step?: number;
  /** 보기의 아래 끝(기본 1 — 자연수만 낸다). 음수 보기가 나오는 식만 null. */
  floor?: number | null;
  /** 보기의 위 끝 — 그 위는 계산 없이 지워지는 식만 둔다(구구단의 몫 · 전체의 일부). */
  ceiling?: number;
};

/** `want` — 정답이 설 자리(크기 차례의 0 ~ 3). */
type Maker = (r: ArcadeRng, want: number) => Draft;

const range = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
const coin = (r: ArcadeRng) => r.next() < 0.5;

function greatestCommonDivisor(a: number, b: number): number {
  let [x, y] = [a, b];
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

/**
 * 구구단 옆 칸의 곱 — 두 수 가운데 하나를 `step` 만큼 옮긴 곱(7 × 8 → 7 × 9 · 8 × 8).
 * 1 을 곱한 칸(7 × 1)은 곱셈 실수로 보이지 않아, 다른 칸이 있으면 피한다.
 */
function besideProduct(a: number, b: number, step: number, r: ArcadeRng) {
  const moved = [
    ...(b + step >= 2 ? [a * (b + step)] : []),
    ...(a + step >= 2 ? [(a + step) * b] : []),
  ];
  return r.pick(moved.length > 0 ? moved : [a * (b + step)]);
}

/* ── 초3 ─────────────────────────────────────────────── */

/**
 * 곱셈구구(2 ~ 9단) — 오답은 구구단 표의 옆 칸(한 수가 하나 · 둘 다른 곱). 덧셈으로 본 값은 맨 뒤.
 * 1 을 곱한 칸은 옆 칸으로 치지 않는다 — «7 × 2» 의 보기에 7 은 식에 적힌 수 그대로라 계산 없이 지워진다.
 */
const timesTable: Maker = (r) => {
  const a = r.int(2, 9);
  const b = r.int(2, 9);
  /** 한 수를 d 만큼 옮긴 칸 넷 — 섞은 뒤 1 · 0 을 곱한 칸을 뺀다. */
  const cells = (d: number) =>
    r
      .shuffle<[number, number]>([
        [a, b + d],
        [a, b - d],
        [a + d, b],
        [a - d, b],
      ])
      .filter(([x, y]) => x >= 2 && y >= 2)
      .map(([x, y]) => x * y);
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    slips: [...cells(1), ...cells(2), a + b],
  };
};

/**
 * 곱셈구구 범위의 나눗셈 — 옆 몫(구구단 한 칸 실수)과 나누는 수를 답으로 쓴 값.
 * 보기는 10 까지만 낸다: 구구단의 몫에 11 · 12 는 계산 없이 지워진다.
 */
const divideTable: Maker = (r) => {
  const divisor = r.int(2, 9);
  const quotient = r.int(2, 9);
  return {
    text: `${divisor * quotient} ÷ ${divisor}`,
    answer: quotient,
    slips: [
      ...r.shuffle([quotient + 1, quotient - 1]),
      divisor,
      ...r.shuffle([quotient + 2, quotient - 2]),
    ],
    ceiling: 10,
  };
};

/**
 * 두 자리 ± 한 자리 — 받아올림 · 받아내림 실수와 기호를 잘못 본 값.
 *   받아올림을 빼먹음: 47 + 8 → 45 · 받아내림한 십의 자리를 그대로 둠: 31 − 4 → 37
 *   큰 수에서 작은 수를 뺌: 31 − 4 → 33 · 기호: 47 + 8 → 39
 */
const addSubTwoByOne: Maker = (r) => {
  const b = r.int(2, 9);
  if (coin(r)) {
    const a = r.int(11, 99 - b);
    const sum = a + b;
    const carried = (a % 10) + b >= 10;
    return {
      text: `${a} + ${b}`,
      answer: sum,
      slips: [...(carried ? [sum - 10] : []), a - b, sum + 10],
    };
  }
  const a = r.int(21, 99);
  const left = a - b;
  const ones = a % 10;
  const borrowSlips = ones < b ? [left + 10, a - ones + (b - ones)] : [];
  return {
    text: `${a} ${MINUS} ${b}`,
    answer: left,
    slips: [...borrowSlips, a + b, left - 10],
  };
};

/** 두 자리 + 두 자리(합 100 미만) — 받아올림을 빼먹은 값과 십의 자리 실수. */
const addTwoByTwo: Maker = (r) => {
  const a = r.int(11, 88);
  const b = r.int(11, 99 - a);
  const sum = a + b;
  const carried = (a % 10) + (b % 10) >= 10;
  return {
    text: `${a} + ${b}`,
    answer: sum,
    slips: [...(carried ? [sum - 10] : []), ...r.shuffle([sum + 10, sum - 10])],
  };
};

/* ── 초4 ─────────────────────────────────────────────── */

/**
 * (두 자리) × (한 자리) — 곱이 120 을 넘지 않는 것만(2 ~ 4초에 암산). 몇십은 구구단 한 번이면 끝나 뺀다.
 * 오답: 받아올림을 빼먹음(27 × 3 → 61) · 구구단 옆 칸 · 일의 자리를 안 곱함(27 × 3 → 67).
 */
const timesTwoByOne: Maker = (r) => {
  const b = r.int(2, 5);
  const a = r.pick(
    range(11, Math.min(39, Math.floor(120 / b))).filter((n) => n % 10 !== 0),
  );
  const tens = Math.floor(a / 10);
  const ones = a % 10;
  const product = a * b;
  return {
    text: `${a} × ${b}`,
    answer: product,
    slips: [
      tens * b * 10 + ((ones * b) % 10),
      // 1 을 곱한 칸(35 × 2 → 35)은 식에 적힌 수 그대로라 뺀다
      ...r
        .shuffle([b + 1, b - 1])
        .filter((m) => m >= 2)
        .map((m) => a * m),
      tens * b * 10 + ones,
      ...r.shuffle([product + 10, product - 10]),
      product + b,
      product - b,
    ],
  };
};

/**
 * 나누어떨어지는 (두 자리) ÷ (한 자리) — 몫이 두 자리. 나누는 수는 2 ~ 6(더 크면 암산이 길다).
 * 오답: 십의 자리의 나머지를 버림(72 ÷ 3 → 20) · 옆 몫 · 십의 자리 실수 · 자리를 바꿔 씀.
 */
const divideTwoByOne: Maker = (r) => {
  const divisor = r.int(2, 6);
  const quotient = r.int(11, Math.floor(99 / divisor));
  const dividend = divisor * quotient;
  const digitByDigit =
    Math.floor(Math.floor(dividend / 10) / divisor) * 10 +
    Math.floor((dividend % 10) / divisor);
  const swapped = (quotient % 10) * 10 + Math.floor(quotient / 10);
  // 멀리 떨어진 값은 두 자리이고 나뉘는 수보다 작을 때만 — 34 ÷ 2 의 보기에 7 · 71 은 계산 없이 지워진다
  const far = [...r.shuffle([quotient + 10, quotient - 10]), swapped].filter(
    (v) => v >= 10 && v < dividend,
  );
  return {
    text: `${dividend} ÷ ${divisor}`,
    answer: quotient,
    slips: [
      digitByDigit,
      ...r.shuffle([quotient + 1, quotient - 1]),
      ...far,
      ...r.shuffle([quotient + 2, quotient - 2]),
    ],
  };
};

/**
 * (몇십) × (몇십) — 실수는 둘이다: 0 의 개수 · 구구단 옆 칸. 그 둘의 짝으로 보기를 짠다.
 *   30 × 40 → [120, 150, 1200, 1500] (0 을 하나 빠뜨린 쪽) · [1200, 1500, 12000, 15000] (하나 더 붙인 쪽)
 * 0 의 개수만 다른 값을 혼자 내면 «같은 숫자 셋 가운데 가운데»가 답이 된다.
 */
const timesTens: Maker = (r, want) => {
  const a = r.int(2, 9);
  const b = r.int(2, 9);
  const digits = a * b;
  // 옆 칸이 더 큰 쪽이면 답은 짝의 앞자리(0 · 2), 더 작은 쪽이면 뒷자리(1 · 3)
  const near = besideProduct(a, b, want === 0 || want === 2 ? 1 : -1, r);
  // 0 을 하나 더 붙인 값이 섞이면 답은 아래 두 자리(0 · 1), 하나 빠뜨린 값이면 위 두 자리(2 · 3)
  const slipped = want <= 1 ? 1000 : 10;
  return {
    text: `${a * 10} × ${b * 10}`,
    answer: digits * 100,
    wrong: [near * 100, digits * slipped, near * slipped],
  };
};

/**
 * 세 자리 ± 두 자리 — 일의 자리에서는 받아올림 · 받아내림이 없는 것만(있으면 암산이 4초를 넘는다).
 * 십의 자리에서는 있다: 245 + 62 = 307 · 312 − 40 = 272.
 * 오답: 그 받아올림 · 받아내림 실수(± 100) · 십의 자리 실수(± 10) · 기호 · 백의 자리 실수.
 */
const addSubThreeByTwo: Maker = (r) => {
  const tens = r.int(0, 9);
  const ones = r.int(0, 9);
  const tens2 = r.int(1, 9);
  if (coin(r)) {
    const a = r.int(1, 8) * 100 + tens * 10 + ones;
    const b = tens2 * 10 + r.int(0, 9 - ones);
    const sum = a + b;
    return {
      text: `${a} + ${b}`,
      answer: sum,
      slips: [
        ...(tens + tens2 >= 10 ? [sum - 100] : []),
        ...r.shuffle([sum + 10, sum - 10]),
        a - b,
        sum + 100,
      ],
    };
  }
  const a = r.int(2, 9) * 100 + tens * 10 + ones;
  const b = tens2 * 10 + r.int(0, ones);
  const left = a - b;
  return {
    text: `${a} ${MINUS} ${b}`,
    answer: left,
    slips: [
      ...(tens < tens2 ? [left + 100] : []),
      ...r.shuffle([left + 10, left - 10]),
      a + b,
      // 두 자리로 떨어지는 값(220 − 30 → 90)은 내지 않는다
      ...(left - 100 >= 100 ? [left - 100] : []),
    ],
  };
};

/* ── 초5 ─────────────────────────────────────────────── */

/**
 * 덧셈과 곱셈이 섞인 식 a + b × c — 곱셈 먼저. 가장 흔한 오답은 앞에서부터 계산한 (a + b) × c 다.
 * 그 값은 늘 답보다 커서, 답이 가장 큰 자리에 올 때(넷에 한 번)만 보기에서 빠진다.
 */
const mixedOrder: Maker = (r) => {
  const a = r.int(2, 9);
  const b = r.int(2, 9);
  const c = r.int(2, 9);
  return {
    text: `${a} + ${b} × ${c}`,
    answer: a + b * c,
    slips: [
      (a + b) * c,
      a + b + c,
      a * b + c,
      ...r.shuffle([
        a + b * (c + 1),
        a + b * (c - 1),
        a + (b + 1) * c,
        a + (b - 1) * c,
      ]),
    ],
  };
};

/** 서로소인 두 수 (m, n) — 1 ≤ m < n ≤ 6. 최대공약수 g 를 곱해 두 수 gm · gn 을 만든다. */
const COPRIME_PAIRS = range(1, 6).flatMap((m) =>
  range(m + 1, 6)
    .filter((n) => greatestCommonDivisor(m, n) === 1)
    .map((n): [number, number] => [m, n]),
);

/**
 * «a와 b의 최대공약수» — 두 수 36 이하 · 답 2 ~ 12. 답을 먼저 고르고 수를 짓는다(쌍을 고르면 답이 2 에 몰린다).
 * 오답: 다른 공약수(큰 것부터) · 한 수만 나누는 수 · 최소공배수 · 두 수의 곱.
 */
const commonDivisor: Maker = (r) => {
  const g = r.int(2, 12);
  const usable = COPRIME_PAIRS.filter(([m, n]) => g * n <= 36 && g * m >= 4);
  // 한 수가 다른 수의 약수인 쌍(6과 18)은 쉬워서 넷에 한 번쯤만
  const proper = usable.filter(([m]) => m > 1);
  const [m, n] = r.pick(proper.length > 0 && r.next() < 0.75 ? proper : usable);
  const a = g * m;
  const b = g * n;
  const upTo = range(1, b);
  const common = upTo.filter((d) => d > 1 && d < g && g % d === 0).reverse();
  const oneSided = upTo.filter((d) => (a % d === 0) !== (b % d === 0));
  return {
    text: `${a}${withParticle(String(a))} ${b}의 최대공약수`,
    answer: g,
    slips: [
      ...common,
      ...oneSided.filter((d) => d < g).reverse(),
      1,
      g * m * n,
      ...oneSided.filter((d) => d > g),
      a * b,
    ],
  };
};

/**
 * 최소공배수를 물을 두 수(12 이하 · 최소공배수 60 이하) — 세 갈래로 나눠 둔다.
 *   얽힌 쌍(4와 6): 곱이 답이 아니다 — 이 식의 본론 · 서로소(3과 4): 곱이 답 · 품은 쌍(3과 6): 큰 수가 답
 */
const MULTIPLE_PAIRS = (() => {
  const tangled: [number, number][] = [];
  const apart: [number, number][] = [];
  const nested: [number, number][] = [];
  for (const a of range(2, 11))
    for (const b of range(a + 1, 12)) {
      const g = greatestCommonDivisor(a, b);
      if ((a * b) / g > 60) continue;
      (b % a === 0 ? nested : g === 1 ? apart : tangled).push([a, b]);
    }
  return { tangled, apart, nested };
})();

/** «a와 b의 최소공배수» — 오답: 두 수의 곱 · 최대공약수 · 한 수만의 배수(배수를 한 칸 덜 · 더 센 값). */
const commonMultiple: Maker = (r) => {
  const roll = r.next();
  const [a, b] = r.pick(
    roll < 0.5
      ? MULTIPLE_PAIRS.tangled
      : roll < 0.8
        ? MULTIPLE_PAIRS.apart
        : MULTIPLE_PAIRS.nested,
  );
  const g = greatestCommonDivisor(a, b);
  const multiple = (a * b) / g;
  return {
    text: `${a}${withParticle(String(a))} ${b}의 최소공배수`,
    answer: multiple,
    slips: [
      a * b,
      ...(g > 1 ? [g] : []),
      ...r.shuffle([multiple - a, multiple - b, multiple + a, multiple + b]),
      2 * multiple,
      a + b,
    ],
  };
};

/* ── 초6 ─────────────────────────────────────────────── */

const UNIT_DENOMINATORS = [2, 3, 4, 5, 6, 8, 10];

/**
 * «a의 1/n»(답이 정수) — 오답: 옆 분모로 나눈 값(가까운 분모부터) · 분모를 답으로 · 분모를 뺀 값.
 * 전체보다 큰 값은 내지 않는다.
 */
const fractionOf: Maker = (r) => {
  const n = r.pick(UNIT_DENOMINATORS);
  const part = r.int(2, 12);
  const whole = n * part;
  const byOthers = UNIT_DENOMINATORS.filter((m) => m !== n && whole % m === 0)
    .sort((x, y) => Math.abs(x - n) - Math.abs(y - n))
    .map((m) => whole / m);
  return {
    text: `${whole}의 1/${n}`,
    answer: part,
    slips: [...byOthers, n, whole - n],
    ceiling: whole,
  };
};

/** 백분율 → 나누는 수. `others` 는 헷갈리는 차례(25% 를 절반으로 · 20% 를 2 로 나눔 …). */
const PERCENTS = [
  { percent: 50, divisor: 2, others: [4, 5, 10] },
  { percent: 25, divisor: 4, others: [2, 5, 10] },
  { percent: 20, divisor: 5, others: [2, 4, 10] },
  { percent: 10, divisor: 10, others: [5, 2, 4] },
];

/**
 * «a의 25%»(답이 정수) — 오답: 다른 비율로 나눈 값 · 백분율 수로 나눈 값(100 ÷ 25) · 뺀 값(120 − 20).
 * 전체보다 큰 값은 내지 않는다.
 */
const percentOf: Maker = (r) => {
  const { percent, divisor, others } = r.pick(PERCENTS);
  const part = r.int(2, 25);
  const whole = divisor * part;
  return {
    text: `${whole}의 ${percent}%`,
    answer: part,
    slips: [
      ...others.filter((k) => whole % k === 0).map((k) => whole / k),
      ...(whole % percent === 0 ? [whole / percent] : []),
      whole - percent,
    ],
    ceiling: whole,
  };
};

/** 소수 = top / bottom. 곱하는 자연수는 bottom 의 from ~ to 배 — 답이 정수(top 의 from ~ to 배)가 되게. */
const DECIMALS = [
  { text: "0.5", top: 1, bottom: 2, whole: 0, from: 2, to: 12 },
  { text: "0.2", top: 1, bottom: 5, whole: 0, from: 2, to: 8 },
  { text: "0.25", top: 1, bottom: 4, whole: 0, from: 2, to: 6 },
  { text: "1.5", top: 3, bottom: 2, whole: 1, from: 1, to: 6 },
  { text: "2.5", top: 5, bottom: 2, whole: 2, from: 1, to: 4 },
  { text: "0.4", top: 2, bottom: 5, whole: 0, from: 1, to: 4 },
  { text: "0.6", top: 3, bottom: 5, whole: 0, from: 1, to: 3 },
  { text: "0.8", top: 4, bottom: 5, whole: 0, from: 1, to: 3 },
  { text: "1.2", top: 6, bottom: 5, whole: 1, from: 1, to: 2 },
];

/**
 * 소수 × 자연수(답이 정수) — 가장 흔한 실수는 소수점을 빼먹은 값(0.5 × 8 → 40)이다.
 * 그 값은 답의 열 배라 혼자 내면 «짝의 작은 쪽이 답»이 된다. 그래서 낼 때는 곁에 둔 다른 값에도 열 배 짝을 붙인다
 * — [4, 8, 40, 80] · [16, 20, 160, 200]. 답이 뒤 두 자리에 올 때는 열 배 값을 아예 내지 않는다.
 * 곁에 두는 값: 자연수 부분만 곱한 값(2.5 × 8 → 16) · 곱하는 수 그대로(0.5 × 8 → 8) · 그 소수의 옆 곱(0.6 × 15 → 6 · 12).
 */
const decimalTimes: Maker = (r, want) => {
  const decimal = r.pick(DECIMALS);
  const times = r.int(decimal.from, decimal.to);
  const natural = decimal.bottom * times;
  const answer = decimal.top * times;
  const text = `${decimal.text} × ${natural}`;
  const wholeOnly = decimal.whole * natural;
  const { top } = decimal;
  if (want <= 1 && r.next() < 0.7) {
    // 답이 맨 앞(0)이면 더 큰 값, 둘째(1)면 더 작은 값을 곁에 둔다 — 열 배 해도 차례가 안 섞이는 것만
    const beside =
      want === 0
        ? [natural, answer + top, answer + 1].find(
            (v) => v > answer && v < answer * 10,
          )
        : [wholeOnly, natural, answer - top, answer - 1].find(
            (v) => v >= 1 && v < answer && v * 10 > answer,
          );
    if (beside !== undefined)
      return { text, answer, wrong: [beside, answer * 10, beside * 10] };
  }
  return {
    text,
    answer,
    slips: [
      natural,
      wholeOnly,
      ...(decimal.text === "0.5" ? [natural * 2] : []),
      ...r.shuffle([answer + top, answer - top]),
      ...r.shuffle([answer + 2 * top, answer - 2 * top]),
    ],
  };
};

/* ── 중1 ─────────────────────────────────────────────── */

/**
 * 정수의 덧셈 · 뺄셈 — «(−7) + 3» · «5 − 9» · «3 − (−5)». 실수는 둘이다: 부호 · 더할지 뺄지.
 * 그래서 보기는 늘 ±(절댓값의 합) · ±(절댓값의 차) 넷이고, 정답이 설 자리에 맞는 꼴을 고른다.
 *   0: −합 · 1: −차 · 2: +차 · 3: +합
 */
const integerAddSub: Maker = (r, want) => {
  const low = r.int(1, 11);
  const high = r.int(low + 1, 12);
  // 차례가 상관없는 꼴(합이 답)에서는 큰 수 · 작은 수를 섞는다
  const [p, q] = coin(r) ? [low, high] : [high, low];
  type Form = [number, "+" | typeof MINUS, number];
  const forms: Form[] =
    want === 0
      ? [
          [-p, MINUS, q],
          [-p, "+", -q],
        ]
      : want === 1
        ? [
            [-high, "+", low],
            [low, MINUS, high],
            [low, "+", -high],
            [-high, MINUS, -low],
          ]
        : want === 2
          ? [
              [-low, "+", high],
              [high, "+", -low],
              [-low, MINUS, -high],
            ]
          : [[p, MINUS, -q]];
  const [x, sign, y] = r.pick(forms);
  const answer = sign === "+" ? x + y : x - y;
  return {
    text: `${inParens(x)} ${sign} ${inParens(y)}`,
    answer,
    wrong: [-(low + high), low - high, high - low, low + high].filter(
      (v) => v !== answer,
    ),
    floor: null,
  };
};

/**
 * 정수의 곱셈 — «(−4) × 6» · «5 × (−3)» · «(−7) × (−2)». 실수는 부호 · 구구단 옆 칸.
 * 보기는 ±(곱) · ±(옆 칸의 곱) 넷이다. 답이 음수면 아래 두 자리, 양수면 위 두 자리에 온다.
 */
const integerTimes: Maker = (r, want) => {
  const a = r.int(2, 9);
  const b = r.int(2, 9);
  const [x, y] = want >= 2 ? [-a, -b] : coin(r) ? [-a, b] : [a, -b];
  // 옆 칸의 곱이 더 커야 답이 안쪽 자리(1 · 2)에 온다
  const near = besideProduct(a, b, want === 1 || want === 2 ? 1 : -1, r);
  return {
    text: `${inParens(x)} × ${inParens(y)}`,
    answer: x * y,
    wrong: [-(x * y), near, -near],
    floor: null,
  };
};

/**
 * 거듭제곱 — «3²» · «2³» · «(−3)²» · «−3²» · «(−2)³». 위첨자는 ² ³ 만 쓴다(글꼴이 고르게 그리는 글자).
 * 부호가 없는 꼴의 오답: 밑 × 지수(3² → 6) · 한 번 덜 · 더 곱함 · 구구단 옆 칸.
 * 부호가 붙은 꼴은 부호를 바꾼 값이 본론이라 ±(값) · ±(다른 크기) 넷으로 낸다.
 */
const power: Maker = (r, want) => {
  if (r.next() < 0.4) {
    if (r.next() < 0.6) {
      const a = r.int(2, 10);
      return {
        text: `${a}²`,
        answer: a * a,
        slips: [
          2 * a,
          ...r.shuffle([a * (a + 1), a * (a - 1)]),
          ...r.shuffle([(a + 1) ** 2, (a - 1) ** 2]),
          a * (a + 2),
          a * (a - 2),
        ],
      };
    }
    const a = r.int(2, 5);
    return {
      text: `${a}³`,
      answer: a ** 3,
      slips: [
        3 * a,
        a * a,
        a ** 4,
        2 * a * a,
        a * a * (a + 1),
        (a + 1) ** 3,
        ...(a === 2 ? [9] : [(a - 1) ** 3]),
      ],
    };
  }
  // 다른 크기가 더 크면 답은 안쪽 자리(1 · 2), 더 작으면 바깥 자리(0 · 3)
  const larger = want === 1 || want === 2;
  if (want >= 2 || coin(r)) {
    // (−a)² = a² 이고 −a² = −(a²) 다 — 괄호가 있고 없고. a 는 3 부터(2² 과 2 × 2 는 같은 값이다)
    const a = r.int(3, 10);
    const value = want >= 2 ? a * a : -(a * a);
    const other = larger ? a * (a + 1) : 2 * a;
    return {
      text: want >= 2 ? `(${MINUS}${a})²` : `${MINUS}${a}²`,
      answer: value,
      wrong: [-value, other, -other],
      floor: null,
    };
  }
  const a = r.int(2, 5);
  const other = larger ? a ** 4 : 3 * a;
  return {
    text: `(${MINUS}${a})³`,
    answer: -(a ** 3),
    wrong: [a ** 3, other, -other],
    floor: null,
  };
};

/* ── 중2 ─────────────────────────────────────────────── */

/** 지수 1 은 쓰지 않는다 — «2³ × 2». */
const POWER_MARK = ["", "", "²", "³"];
const powerText = (base: number, exponent: number) =>
  `${base}${POWER_MARK[exponent]}`;

/** [밑, 지수, 지수] — 값을 외우고 있을 만한 것만(2 의 6제곱 · 3 의 4제곱 · 5 의 3제곱까지). */
const PRODUCT_CASES: [number, number, number][] = [
  [2, 2, 2],
  [2, 3, 2],
  [2, 2, 3],
  [2, 3, 3],
  [2, 3, 1],
  [2, 1, 3],
  [2, 2, 1],
  [2, 1, 2],
  [3, 2, 2],
  [3, 2, 1],
  [3, 1, 2],
  [3, 3, 1],
  [3, 1, 3],
  [4, 2, 1],
  [4, 1, 2],
  [5, 2, 1],
  [5, 1, 2],
];
const NESTED_CASES: [number, number, number][] = [
  [2, 2, 3],
  [2, 3, 2],
  [2, 2, 2],
  [3, 2, 2],
];
const QUOTIENT_CASES: [number, number][] = [
  [3, 2],
  [3, 1],
  [2, 1],
];

/**
 * 지수법칙의 값 — «2³ × 2²» · «(2²)³» · «5³ ÷ 5²». 밑이 10 인 것은 뺀다(0 의 개수 세기가 된다).
 * 오답: 지수를 곱함 ↔ 더함 · 지수끼리 거듭제곱함((2³)² → 2⁹) · 밑 × 지수 · 거듭제곱끼리 더함 · 뺌
 * · 한 번 덜 · 더 곱함 · «같은 수라 1». 모자라면 밑만큼 떨어진 값으로 채운다(64 곁에 65 보다 68).
 */
const exponentLaw: Maker = (r) => {
  const roll = r.next();
  if (roll < 0.5) {
    const [a, m, n] = r.pick(PRODUCT_CASES);
    return {
      text: `${powerText(a, m)} × ${powerText(a, n)}`,
      answer: a ** (m + n),
      step: a,
      slips: [
        a ** (m * n),
        a * m * (a * n),
        a ** m + a ** n,
        a * (m + n),
        a ** (m + n - 1),
        a ** (m + n + 1),
        a ** (m + n + 2),
      ].filter((v) => v <= 1000),
    };
  }
  if (roll < 0.65) {
    const [a, m, n] = r.pick(NESTED_CASES);
    return {
      text: `(${powerText(a, m)})${POWER_MARK[n]}`,
      answer: a ** (m * n),
      step: a,
      slips: [
        a ** (m + n),
        a ** (m ** n),
        a ** m * n,
        a * m * n,
        a ** (m * n - 1),
        a ** (m * n + 1),
        a ** (m * n - 2),
        a ** (m * n + 2),
      ].filter((v) => v <= 1000),
    };
  }
  const a = r.int(2, 9);
  const [m, n] = r.pick(QUOTIENT_CASES);
  return {
    text: `${powerText(a, m)} ÷ ${powerText(a, n)}`,
    answer: a ** (m - n),
    step: a,
    slips: [
      a ** (m + n),
      a ** m - a ** n,
      a * (m - n),
      a ** (m - n + 1),
      1,
      a ** (m - n + 2),
    ].filter((v) => v <= 1000),
  };
};

/**
 * 식의 값 — «x = 3일 때 2x − 5». 글이 16자를 넘지 않게 계수 · 상수는 한 자리다.
 * x 가 음수면 실수는 둘(부호를 빼고 넣음 · 뒤의 기호를 바꿈)이라 그 짝 넷을 그대로 낸다: [−m−c, −m+c, m−c, m+c].
 * 답은 그 가운데 아래 두 자리다. 위 두 자리는 x 가 양수인 식으로 채운다.
 */
const substitute: Maker = (r, want) => {
  const a = r.int(2, 9);
  if (want <= 1) {
    const x = -r.int(1, 5);
    const size = a * -x;
    // c 가 a·|x| 보다 작아야 네 값이 위의 차례로 선다
    const c = r.int(1, Math.min(9, size - 1));
    const answer = want === 1 ? -size + c : -size - c;
    return {
      text: `x = ${rainNumber(x)}일 때 ${a}x ${want === 1 ? "+" : MINUS} ${c}`,
      answer,
      wrong: [-size - c, -size + c, size - c, size + c].filter(
        (v) => v !== answer,
      ),
      floor: null,
    };
  }
  const x = r.int(2, 6);
  const c = r.int(1, 9);
  const sign = coin(r) ? 1 : -1;
  return {
    text: `x = ${x}일 때 ${a}x ${sign > 0 ? "+" : MINUS} ${c}`,
    answer: a * x + sign * c,
    // 뒤의 기호를 바꿈 · 상수항을 빼먹음 · 곱 대신 더함(2x → 2 + 3) · 나란히 읽음(2x → 23)
    slips: [a * x - sign * c, a * x, a + x + sign * c, 10 * a + x + sign * c],
    floor: null,
  };
};

/* ── 중3 ─────────────────────────────────────────────── */

/** 제곱수가 아닌 수 — (−√5)² 에 쓴다. */
const NON_SQUARES = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15];
/** (√5)² 에 쓰는 수 — 10 은 뺀다: 제곱만 한 값(100)이 답의 열 배라 혼자 낼 수 없어, 이 식의 본론이 보기에서 빠진다. */
const PLAINLY_SQUARED = NON_SQUARES.filter((k) => k !== 10);

/**
 * 제곱근 — «√49» · «(√5)²» · «−√49» · «(−√7)²».
 * «√49» 의 보기에는 −7 을 넣지 않는다 — «±7» 을 고를 수 없는 보기에서 −7 은 답(7)만 가리킨다.
 * 부호가 본론인 꼴(«−√49» · «(−√7)²»)만 ±(값) · ±(다른 크기) 넷으로 낸다. 앞의 것은 답이 아래 두 자리, 뒤의 것은 셋째 자리.
 * «(√5)²» 의 실수(제곱만 함 → 25 · 두 배 → 10)는 전부 답보다 커서, 답이 앞 두 자리에 설 때만 낸다.
 */
const squareRoot: Maker = (r, want) => {
  const roll = r.next();
  if (want <= 1 && roll < 0.3) {
    const n = r.int(2, 12);
    // 답 −n 이 맨 앞에 오려면 다른 크기(옆 제곱수의 근)가 더 작아야 한다
    const other = want === 0 ? n - 1 : n + 1;
    return {
      text: `${MINUS}√${n * n}`,
      answer: -n,
      wrong: [n, other, -other],
      floor: null,
    };
  }
  if (want === 2 && roll < 0.4) {
    // 부호를 그대로 둔 값(−7)과 제곱을 한 번 더 한 값(49)
    const k = r.pick(NON_SQUARES);
    return {
      text: `(${MINUS}√${k})²`,
      answer: k,
      wrong: [-k, k * k, -(k * k)],
      floor: null,
    };
  }
  if (want <= 1 && roll >= 0.7) {
    const k = r.pick(PLAINLY_SQUARED);
    return {
      text: `(√${k})²`,
      answer: k,
      slips: [k * k, 2 * k, ...(k % 2 === 0 ? [k / 2] : [])],
    };
  }
  // 옆 제곱수와 헷갈림(√49 → 6 · 8) · 근호를 «절반»으로 읽음(√36 → 18).
  // 답이 뒷자리에 서려면 그 아래에 둘 수가 있어야 한다(넷째 자리면 4 이상).
  const n = r.int(Math.max(2, want + 1), 15);
  const inside = n * n;
  return {
    text: `√${inside}`,
    answer: n,
    slips: [
      ...r.shuffle([n + 1, n - 1]),
      ...(inside % 2 === 0 ? [inside / 2] : []),
      ...r.shuffle([n + 2, n - 2]),
      // 채우는 값 ± 10 보다 옆의 옆 제곱수가 그럴듯하다(√169 → 16 · 10)
      n + 3,
      n - 3,
    ],
  };
};

/**
 * 제곱근의 합 · 차 — «√36 + √16» · «√81 − √25».
 * 오답: 근호 안을 먼저 계산함(√9 + √16 → √25 = 5) · 근호를 «절반»으로 읽음 · 기호를 잘못 봄 · 근호를 무시함.
 * 이 오답들은 거의 다 답보다 크다. 차는 답이 작아(2 ~ 8) 그 아래에 둘 수가 모자라므로,
 * 답이 뒷자리에 서야 할 때는 차가 그만큼 큰 두 수를 고른다(셋째 자리면 3 이상 · 넷째 자리면 4 이상).
 */
const squareRootSum: Maker = (r, want) => {
  if (coin(r)) {
    const b = r.int(2, 8);
    const drawn = r.int(2, 9);
    const a = drawn === b ? drawn + 1 : drawn;
    const inside = a * a + b * b;
    const root = Math.round(Math.sqrt(inside));
    return {
      text: `√${a * a} + √${b * b}`,
      answer: a + b,
      slips: [
        ...(root * root === inside ? [root] : []),
        ...(inside % 2 === 0 ? [inside / 2] : []),
        Math.abs(a - b),
        inside,
      ],
    };
  }
  const least = Math.max(2, want + 1);
  const b = r.int(2, 10 - least);
  const a = r.int(b + least, 10);
  const inside = a * a - b * b;
  const root = Math.round(Math.sqrt(inside));
  return {
    text: `√${a * a} ${MINUS} √${b * b}`,
    answer: a - b,
    slips: [
      ...(root * root === inside ? [root] : []),
      ...(inside % 2 === 0 ? [inside / 2] : []),
      a + b,
      inside,
    ],
  };
};

/**
 * 제곱 — «15²»(11 ~ 20 · 25: 외우고 있을 만한 것). 오답은 곱셈 공식의 실수다:
 * (10 + 5)² 에서 2ab 의 2 를 빼먹음(175) · 2ab 를 통째로 빼먹음(125) · 옆 제곱수 · 두 배.
 * 모자라면 10 씩 떨어진 값으로 채운다 — 일의 자리가 같아야 끝자리만 보고 지울 수 없다.
 */
const square: Maker = (r) => {
  const n = r.pick([...range(11, 20), 25]);
  const tens = Math.floor(n / 10) * 10;
  const ones = n - tens;
  return {
    text: `${n}²`,
    answer: n * n,
    step: 10,
    slips: [
      tens * tens + tens * ones + ones * ones,
      tens * tens + ones * ones,
      ...r.shuffle([(n + 1) ** 2, (n - 1) ** 2]),
      2 * n,
    ],
  };
};

/**
 * 곱셈 공식의 값 — «(10 + 1)(10 − 1)» = 10² − 1². 글이 16자라 몇십과 한 자리만 쓴다.
 * 오답: 더함(t² + k²) · k 를 제곱하지 않음 · k² 을 빼지 않음 · 완전제곱식으로 봄((t − k)² · (t + k)²) · 제곱을 두 배로.
 */
const productFormula: Maker = (r) => {
  const t = r.int(1, 5) * 10;
  const k = r.int(1, 5);
  const [first, second] = coin(r) ? ["+", MINUS] : [MINUS, "+"];
  return {
    text: `(${t} ${first} ${k})(${t} ${second} ${k})`,
    answer: t * t - k * k,
    slips: [
      t * t + k * k,
      t * t - k,
      t * t,
      (t - k) ** 2,
      t * t - 2 * k,
      (t + k) ** 2,
      t * t - (k + 1) ** 2,
    ],
  };
};

/* ── 학년별 종류 ─────────────────────────────────────────────── */

const MAKERS = {
  "times-table": timesTable,
  "divide-table": divideTable,
  "add-sub-2by1": addSubTwoByOne,
  "add-2by2": addTwoByTwo,
  "times-2by1": timesTwoByOne,
  "divide-2by1": divideTwoByOne,
  "times-tens": timesTens,
  "add-sub-3by2": addSubThreeByTwo,
  "mixed-order": mixedOrder,
  "greatest-common-divisor": commonDivisor,
  "least-common-multiple": commonMultiple,
  "fraction-of": fractionOf,
  "percent-of": percentOf,
  "decimal-times": decimalTimes,
  "integer-add-sub": integerAddSub,
  "integer-times": integerTimes,
  power,
  "exponent-law": exponentLaw,
  substitute,
  "square-root": squareRoot,
  "square-root-sum": squareRootSum,
  square,
  "product-formula": productFormula,
} satisfies Record<string, Maker>;
type KindName = keyof typeof MAKERS;

/** 그 학년까지 배운 것만 — 윗학년 내용을 내려 쓰지 않는다. */
const GRADE_KINDS: Record<RainGrade, readonly KindName[]> = {
  초3: ["times-table", "divide-table", "add-sub-2by1", "add-2by2"],
  초4: ["times-2by1", "divide-2by1", "times-tens", "add-sub-3by2"],
  초5: [
    "times-table",
    "divide-table",
    "mixed-order",
    "greatest-common-divisor",
    "least-common-multiple",
  ],
  초6: ["fraction-of", "percent-of", "decimal-times", "divide-2by1"],
  중1: ["integer-add-sub", "integer-times", "power", "greatest-common-divisor"],
  중2: ["exponent-law", "substitute", "integer-add-sub", "integer-times"],
  중3: ["square-root", "square-root-sum", "square", "product-formula"],
};
const FALLBACK_GRADE: RainGrade = "초5";

function kindsOf(grade: string): readonly KindName[] {
  const known = RAIN_GRADES.find((g) => g === grade);
  return GRADE_KINDS[known ?? FALLBACK_GRADE];
}

/** 그 학년에서 나오는 종류. 모르는 학년은 초5 로 본다. */
export function rainKinds(grade: string): string[] {
  return [...kindsOf(grade)];
}

/* ── 보기 고르기 ─────────────────────────────────────────────── */

/** 답과 눈에 띄는 짝을 이루는 값 — 부호만 다른 값 · 열 배(0 하나 차이). */
const isTwin = (a: number, b: number) =>
  a === -b || a === 10 * b || b === 10 * a;

/**
 * 모자랄 때 채우는 값 — 가까운 것부터. ± 10 은 답도 그 값도 두 자리는 돼야 그럴듯하다
 * (35 ÷ 7 의 보기에 15 · √169 의 보기에 3 은 뜬금없다 — 그때는 ± 3 · ± 4 로 채운다).
 */
function fillers(answer: number, step: number): number[] {
  const twoDigits = (v: number) => Math.abs(v) >= 10 * step;
  const far = twoDigits(answer)
    ? [answer + 10 * step, answer - 10 * step].filter(twoDigits)
    : [];
  const near = (k: number) => [answer + k * step, answer - k * step];
  return [...near(1), ...near(2), ...far, ...near(3), ...near(4), ...near(5)];
}

type Bounds = { floor: number | null; ceiling: number | null };

/**
 * 후보를 답보다 작은 것 · 큰 것으로 가른다 — 받은 차례 그대로(그럴듯한 것이 앞).
 * 답의 부호 짝 · 열 배 짝은 여기서는 내지 않는다(파일 머리말).
 */
function sides(answer: number, candidates: readonly number[], bounds: Bounds) {
  const seen = new Set([answer]);
  const below: number[] = [];
  const above: number[] = [];
  for (const raw of candidates) {
    const v = raw + 0; // −0 은 0 으로
    if (!Number.isInteger(v) || seen.has(v) || isTwin(v, answer)) continue;
    if (bounds.floor !== null && v < bounds.floor) continue;
    if (bounds.ceiling !== null && v > bounds.ceiling) continue;
    seen.add(v);
    (v < answer ? below : above).push(v);
  }
  // 작은 것 k 개 · 큰 것 3 − k 개를 고르면 정답은 k 번째 자리에 선다
  const places = [0, 1, 2, 3].filter(
    (k) => below.length >= k && above.length >= 3 - k,
  );
  return { below, above, places };
}

/**
 * 후보에서 오답 셋을 고른다. 바라는 자리 `want` 에 세울 수 있으면 그대로,
 * 아니면(답이 작아 그 아래에 둘 수가 모자란 식) 되는 자리 가운데 하나.
 */
function around(
  answer: number,
  candidates: readonly number[],
  bounds: Bounds,
  want: number,
  r: ArcadeRng,
): number[] {
  const bounded = sides(answer, candidates, bounds);
  // 위 끝 때문에 셋을 못 채우면(아주 작은 전체) 위 끝을 푼다 — 채우는 값은 위로 얼마든지 있다
  const { below, above, places } =
    bounded.places.length > 0
      ? bounded
      : sides(answer, candidates, { ...bounds, ceiling: null });
  const k = places.includes(want) ? want : r.pick(places);
  return [...below.slice(0, k), ...above.slice(0, 3 - k)];
}

function finish(
  kind: string,
  draft: Draft,
  want: number,
  r: ArcadeRng,
): RainItem {
  const floor = draft.floor === undefined ? 1 : draft.floor;
  const answer = draft.answer + 0;
  const given = (draft.wrong ?? []).map((v) => v + 0);
  // 종류가 짠 셋이 멀쩡하면(서로 다른 정수 · 아래 끝 안쪽) 그대로 쓴다.
  const whole =
    given.length === 3 &&
    given.every((v) => Number.isInteger(v) && (floor === null || v >= floor)) &&
    new Set([answer, ...given]).size === 4;
  const step = draft.step ?? 1;
  const wrong = whole
    ? given
    : around(
        answer,
        [
          ...given,
          ...(draft.slips ?? []),
          ...fillers(answer, step),
          // 간격이 넓으면 작은 답 아래에 둘 수가 모자란다(5 − 5 = 0) — 그때는 ± 1 로 마저 채운다
          ...(step === 1 ? [] : fillers(answer, 1)),
        ],
        { floor, ceiling: draft.ceiling ?? null },
        want,
        r,
      );
  const choices = [answer, ...wrong].sort((x, y) => x - y);
  return {
    text: draft.text,
    answer,
    choices,
    answerIndex: choices.indexOf(answer),
    kind,
  };
}

/** 정해진 식과 답(단원 재료)에 보기 넷을 붙인다 — 배치 규칙은 학년 식과 같다. */
export function rainItemOf(
  item: { text: string; answer: number; kind: string },
  rng: ArcadeRng,
): RainItem {
  const { text, answer, kind } = item;
  // 음수가 보이는 식이거나 답이 작으면 0 · 음수 보기도 그럴듯하다
  const floor = answer < 1 || text.includes("(−") ? null : 1;
  return finish(kind, { text, answer, floor }, rng.int(0, 3), rng);
}

/**
 * 그 학년의 식 하나 — 종류 · 정답이 설 자리 · 수를 차례로 뽑는다. 모르는 학년은 초5.
 * 같은 난수(같은 씨앗의 `arcadeRng`)면 같은 식이다.
 */
export function rainItem(grade: string, rng: ArcadeRng): RainItem {
  const kind = rng.pick(kindsOf(grade));
  const want = rng.int(0, 3);
  return finish(kind, MAKERS[kind](rng, want), want, rng);
}
