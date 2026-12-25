/**
 * 중학 보강 4차 2차 — 중3-1 둘째 묶음 M3-129 ~ M3-134 (총괄 처분표 수락 msg_a1bc99e5f5fa · 규칙 fix-mid2a).
 *
 * 🔴 줄마다 수를 적은 **고정 목록** — 줄의 차례가 적재기가 모으는 차례(검토 번호)다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다(`midKit`). 넷이 안 되면 단답형만.
 *    핵심 실수(`core`)가 정답과 같으면 목록이 서지 않는다.
 * 🔴 상황 · 수치는 우리가 지었다 — 기출 · 문제집의 문장과 수를 옮기지 않는다.
 * 🔴 중3 의 도구로만 푼다 — 근과 계수의 관계 공식을 쓰지 않는다. 근호의 크기는 제곱해서 견준다.
 */
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { eulReul, iGa, waGwa } from "../m2Josa";
import type { TypeEntry } from "../types";
import {
  type Built,
  choose5,
  fixedCatalog,
  hashOf,
  lin,
  type Named,
  type Opt,
  type WrongOpt,
  wrongs4,
} from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────────── M3-129 값을 올리면 손님이 주는 이차방정식 ─────────────────────────────

/**
 * 067 — 값을 `s`원씩 올릴 때마다 손님이 `d`명씩 줄어든다. 올린 횟수를 `y` 로 두고 총액의 식을 세운다.
 * `same` 은 총액이 그대로(근 0 을 버린다), `more` 는 총액이 `R`원 늘어(두 양수 근 가운데 조건으로 고른다).
 * 묻는 것은 **올린 뒤의 값** — 버릴 근 · `s` 를 안 곱한 값 · 올린 금액만 답하는 실수를 오답으로 둔다.
 */
const PLACES = [
  ["어느 체험관", "입장료", "입장객"],
  ["어느 전시관", "관람료", "관람객"],
  ["어느 수영장", "이용료", "이용객"],
  ["어느 공연장", "관람료", "관람객"],
  ["어느 놀이 시설", "이용료", "이용객"],
  ["어느 과학관", "입장료", "입장객"],
] as const;

type FareRow = {
  tag: "same" | "more";
  place: number;
  P: number;
  N: number;
  s: number;
  d: number;
  /** more — 두 근(올린 횟수) */
  y1?: number;
  y2?: number;
  /** more — `few` 는 손님이 M 명 이상(작은 근), `big` 은 값이 Q 원 이상(큰 근) */
  ask?: "few" | "big";
};
function fareFrom({ tag, place, P, N, s, d, y1, y2, ask }: FareRow): Built {
  const [where, fee, who] = PLACES[place]!;
  const B = s * N - d * P;
  const quad = (y: number) => s * d * y * y - B * y;
  let Y: number;
  let other: number;
  let R = 0;
  let cond = "";
  if (tag === "same") {
    if (B <= 0 || B % (s * d) !== 0) throw new Error(`횟수가 자연수가 아니다`);
    Y = B / (s * d);
    other = 0;
  } else {
    if (!y1 || !y2 || y1 >= y2) throw new Error(`두 근이 없다`);
    if (B !== s * d * (y1 + y2)) throw new Error(`두 근이 식과 안 맞다`);
    R = s * d * y1 * y2;
    // 조건은 손님 수로만 건다 — 값으로 걸면 조건의 수가 곧 답이 된다
    if (ask === "few") {
      Y = y1;
      other = y2;
      cond = `그렇게 되는 경우 가운데 하루 ${who}이 더 많은 쪽으로`;
    } else {
      Y = y2;
      other = y1;
      cond = `그렇게 되는 경우 가운데 하루 ${who}이 더 적은 쪽으로`;
    }
  }
  if (N - d * Y <= 0) throw new Error(`손님이 남지 않는다`);
  const x = s * Y;
  const ans = P + x;
  // 묻는 것은 올린 뒤의 값 — 오답도 모두 «원»의 값이 되게 한다(작은 수가 끼면 크기만 보고 지운다)
  const named: Named[] = [
    tag === "same"
      ? { name: "y=0 인 근을 고름", v: P }
      : { name: "조건에 맞지 않는 근을 고름", v: P + s * other },
    { name: "올린 횟수에 s 를 곱하지 않음", v: P + Y },
    { name: "올린 금액만 답함", v: x },
    ...(tag === "more"
      ? [{ name: "늘어난 총액을 빼먹음", v: P + s * (y1! + y2!) }]
      : []),
    { name: "값을 내리고 손님이 는다고 봄", v: P - x },
  ];
  const head = `${where}의 ${fee}는 $${P}$원이고, 하루 ${who}은 $${N}$명이다. ${fee}를 $${s}$원씩 올릴 때마다 하루 ${who}이 $${d}$명씩 줄어든다고 한다.`;
  const story =
    tag === "same"
      ? `${fee}를 올렸더니 하루 ${fee} 총액이 올리기 전과 같았다. 올린 뒤의 ${fee}는 몇 원인지 구하시오.`
      : `${fee}를 올려서 하루 ${fee} 총액이 올리기 전보다 $${R}$원 늘어나게 하려고 한다. ${cond} 정할 때, ${fee}를 몇 원으로 정해야 하는지 구하시오.`;
  const g = s * d;
  const eq =
    tag === "same"
      ? `$(${P}+${s}y)(${N}-${d}y)=${P}\\times ${N}$`
      : `$(${P}+${s}y)(${N}-${d}y)=${P}\\times ${N}+${R}$`;
  const solved =
    tag === "same"
      ? [
          `전개하여 정리하면 $${lin([
            [g, "y^{2}"],
            [-B, "y"],
          ])}=0$, $y^{2}-${Y}y=0$, $y(y-${Y})=0$이므로 $y=0$ 또는 $y=${Y}$이다.`,
          `${fee}를 올렸으므로 $y\\ne 0$이고 $y=${Y}$이다.`,
        ]
      : [
          `전개하여 정리하면 $${lin([
            [g, "y^{2}"],
            [-B, "y"],
            [R, ""],
          ])}=0$, $${lin([
            [1, "y^{2}"],
            [-(y1! + y2!), "y"],
            [y1! * y2!, ""],
          ])}=0$, $(y-${y1})(y-${y2})=0$이므로 $y=${y1}$ 또는 $y=${y2}$이다.`,
          `$y=${y1}$이면 하루 ${who}이 $${N - d * y1!}$명, $y=${y2}$이면 $${N - d * y2!}$명이므로 ${who}이 더 ${ask === "few" ? "많은" : "적은"} 쪽은 $y=${Y}$이다.`,
        ];
  // 식이 맞는지 — 고른 근에서 총액의 차가 0 또는 R
  if (quad(Y) !== -R) throw new Error(`식이 안 맞다`);
  return {
    key: `fare|${P}|${N}|${s}|${d}`,
    // 두 근과 묻는 쪽이 같으면 수만 바꾼 같은 문항이다
    distinct: [
      `${tag}|답|${ans}`,
      ...(tag === "more" ? [`more|근|${Y}|${other}`] : []),
    ],
    tag,
    answer: ans,
    named,
    core: [
      tag === "more" ? "조건에 맞지 않는 근을 고름" : "y=0 인 근을 고름",
      "올린 횟수에 s 를 곱하지 않음",
    ],
    body: {
      content: `${head} ${story}`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `${fee}를 $${s}$원씩 $y$번 올린다고 하면 ${fee}는 $(${P}+${s}y)$원, 하루 ${who}은 $(${N}-${d}y)$명이므로 ${eq}이다.`,
        ...solved,
        `따라서 올린 뒤의 ${fee}는 $${P}+${s}\\times ${Y}=${ans}$(원)${tag === "same" ? "이다" : "으로 정해야 한다"}.`,
      ].join("\n"),
      difficulty: tag === "same" ? "응용" : "심화하",
      facts: { P, N, s, d, y: Y },
    },
  };
}

// ───────────────────────────── M3-130 근호의 크기로 세는 자연수 ─────────────────────────────

/**
 * 012 — 두 기준 수보다 작은(또는 크지 않은) 자연수의 개수를 각각 구해 차.
 * A 는 «작다»(등호 없음), B 는 «크지 않다»(등호 있음) — 등호를 한쪽에만 걸어야 등호를 빠뜨린 실수가 답을 바꾼다.
 * 기준 수: A 는 $c\sqrt{d}$, B 는 `mul` 이면 $\sqrt{p}\times\sqrt{q}$, `div` 이면 $\sqrt{p}\div\sqrt{q}$.
 */
type CountRow = {
  tag: "mul" | "div";
  c: number;
  d: number;
  p: number;
  q: number;
};
function countFrom({ tag, c, d, p, q }: CountRow): Built {
  const A2 = c * c * d;
  const A = A2 - 1;
  const Bv = tag === "mul" ? p * q : p / q;
  if (!Number.isInteger(Bv)) throw new Error(`나눈 값이 자연수가 아니다`);
  const B = Bv;
  const ans = A - B;
  if (ans <= 0) throw new Error(`A−B 가 양수가 아니다`);
  const sq = (n: number) => Number.isInteger(Math.sqrt(n));
  if (sq(d) || sq(p) || sq(q)) throw new Error(`근호 안이 제곱수다`);
  const named: Named[] = [
    { name: "계수를 제곱하지 않고 근호 안에 넣음", v: c * d - 1 - B },
    {
      name: tag === "mul" ? "곱을 근호 안의 합으로" : "몫을 근호 안의 차로",
      v: A - (tag === "mul" ? p + q : p - q),
    },
    { name: "B 의 등호를 빠뜨림", v: A - (B - 1) },
    // 정답과 이웃한 수를 둘 넘게 쓰지 않는다 — 이어진 세 수의 맨 끝이 답이 되어 버린다
    { name: "A−B 대신 A+B 를 구함", v: A + B },
    { name: "A 에 등호를 넣고 B 의 등호를 빠뜨림", v: A + 1 - (B - 1) },
    { name: "B−A 를 구함", v: -ans },
  ];
  const op = tag === "mul" ? "\\times" : "\\div";
  return {
    key: `${tag}|${A2}|${B}`,
    distinct: [`count|답|${ans}`],
    tag,
    answer: ans,
    named,
    core: ["계수를 제곱하지 않고 근호 안에 넣음"],
    body: {
      content: `$\\sqrt{n}<${c}\\sqrt{${d}}$${eulReul(d)} 만족시키는 자연수 $n$의 개수를 $A$, $\\sqrt{n}\\le\\sqrt{${p}}${op}\\sqrt{${q}}$${eulReul(q)} 만족시키는 자연수 $n$의 개수를 $B$라 할 때, $A-B$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$${c}\\sqrt{${d}}=\\sqrt{${c}^{2}\\times ${d}}=\\sqrt{${A2}}$이므로 $\\sqrt{n}<\\sqrt{${A2}}$에서 $n<${A2}$이다. 자연수 $n$은 $1$부터 $${A}$까지이므로 $A=${A}$이다.`,
        `$\\sqrt{${p}}${op}\\sqrt{${q}}=\\sqrt{${tag === "mul" ? `${p}\\times ${q}` : `${p}\\div ${q}`}}=\\sqrt{${B}}$이므로 $\\sqrt{n}\\le\\sqrt{${B}}$에서 $n\\le ${B}$이다. 자연수 $n$은 $1$부터 $${B}$까지이므로 $B=${B}$이다.`,
        `따라서 $A-B=${A}-${B}=${ans}$이다.`,
      ].join("\n"),
      difficulty: tag === "mul" ? "기본" : "응용",
      facts: { c, d, p, q, A, B },
    },
  };
}

// ───────────────────────────── M3-131 정수 부분과 자릿수로 세는 자연수 ─────────────────────────────

/**
 * 068 — 미지수가 든 무리식의 정수 부분 조건과 자릿수 조건을 함께 만족시키는 자연수의 개수.
 * `up` 은 $\sqrt{mn}$ 의 정수 부분이 k, `down` 은 $c-\sqrt{mn}$ 의 정수 부분이 k(부등식을 뒤집어야 한다).
 * 자릿수 조건이 범위를 잘라야 한다 — 안 자르면 그 조건을 안 본 실수로도 맞는다.
 */
type DigitRow = {
  tag: "up" | "down";
  m: number;
  k: number;
  c?: number;
  /** 자릿수 — 1 · 2 · 3 */
  dg: 1 | 2 | 3;
};
const DIGIT_WORD = { 1: "한", 2: "두", 3: "세" } as const;
/** lo ≤ m n ≤ hi (등호 여부는 bounds 로) 인 자연수 n — dg 가 0 이 아니면 그 자릿수만 */
function countN(
  m: number,
  lo: number,
  loEq: boolean,
  hi: number,
  hiEq: boolean,
  dg: 0 | 1 | 2 | 3,
): number[] {
  const out: number[] = [];
  for (let n = 1; n <= 3000; n += 1) {
    if (dg && (n < 10 ** (dg - 1) || n >= 10 ** dg)) continue;
    const v = m * n;
    if (loEq ? v < lo : v <= lo) continue;
    if (hiEq ? v > hi : v >= hi) continue;
    out.push(n);
  }
  return out;
}
function digitFrom({ tag, m, k, c = 0, dg }: DigitRow): Built {
  // 정수 부분이 k ⇔ k ≤ 식 < k+1
  // up: k² ≤ mn < (k+1)²  ·  down: c−k−1 < √(mn) ≤ c−k ⇔ (c−k−1)² < mn ≤ (c−k)²
  const [lo, loEq, hi, hiEq] =
    tag === "up"
      ? [k * k, true, (k + 1) ** 2, false]
      : [(c - k - 1) ** 2, false, (c - k) ** 2, true];
  if (tag === "down" && c - k - 1 < 0) throw new Error(`범위가 음수다`);
  const ns = countN(m, lo, loEq, hi, hiEq, dg);
  const all = countN(m, lo, loEq, hi, hiEq, 0);
  const ans = ns.length;
  const word = DIGIT_WORD[dg];
  if (ans === 0) throw new Error(`${word} 자리 자연수가 없다`);
  if (all.length === ans) throw new Error(`자릿수 조건이 범위를 안 자른다`);
  const named: Named[] =
    tag === "up"
      ? [
          { name: "자릿수 조건을 안 봄", v: all.length },
          { name: "m 을 빠뜨림", v: countN(1, lo, true, hi, false, dg).length },
          {
            name: "끝의 등호를 반대로",
            v: countN(m, lo, false, hi, true, dg).length,
          },
          {
            name: "정수 부분 k 를 k−1 < 식 ≤ k 로",
            v: countN(m, (k - 1) ** 2, false, k * k, true, dg).length,
          },
        ]
      : [
          {
            name: "부등식을 뒤집지 않음",
            v: countN(m, k * k, true, (k + 1) ** 2, false, dg).length,
          },
          { name: "자릿수 조건을 안 봄", v: all.length },
          {
            name: "m 을 빠뜨림",
            v: countN(1, lo, false, hi, true, dg).length,
          },
          {
            name: "끝의 등호를 반대로",
            v: countN(m, lo, true, hi, false, dg).length,
          },
        ];
  const expr = tag === "up" ? `\\sqrt{${m}n}` : `${c}-\\sqrt{${m}n}`;
  const first = ns[0]!;
  const last = ns.at(-1)!;
  const range =
    tag === "up"
      ? [
          `$${expr}$의 정수 부분이 $${k}$이므로 $${k}\\le\\sqrt{${m}n}<${k + 1}$이다.`,
          `각 변을 제곱하면 $${k * k}\\le ${m}n<${(k + 1) ** 2}$이다.`,
        ]
      : [
          `$${expr}$의 정수 부분이 $${k}$이므로 $${k}\\le ${c}-\\sqrt{${m}n}<${k + 1}$이다.`,
          `각 변에서 $${c}$${eulReul(c)} 빼고 $-1$을 곱하면 부등호의 방향이 바뀌어 $${c - k - 1}<\\sqrt{${m}n}\\le ${c - k}$이다.`,
          `각 변을 제곱하면 $${lo}<${m}n\\le ${hi}$이다.`,
        ];
  return {
    key: `${tag}|${m}|${lo}|${hi}|${dg}`,
    tag,
    answer: ans,
    named,
    core: [tag === "up" ? "자릿수 조건을 안 봄" : "부등식을 뒤집지 않음"],
    body: {
      content: `$${expr}$의 정수 부분이 $${k}$${iGa(k)} 되도록 하는 ${word} 자리 자연수 $n$의 개수를 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        ...range,
        `이를 만족시키는 자연수 $n$은 ${all.length === 1 ? `$${all[0]}$` : `$${all[0]}$부터 $${all.at(-1)}$까지`}이고, 이 가운데 ${word} 자리 자연수는 ${ans === 1 ? `$${first}$` : `$${first}$부터 $${last}$까지`}이다.`,
        `따라서 구하는 개수는 $${ans}$이다.`,
      ].join("\n"),
      difficulty: tag === "up" ? "응용" : "심화하",
      facts: { m, k, c, lo, hi, dg },
    },
  };
}

// ───────────────────────────── M3-132 제곱근의 곱과 자연수 ─────────────────────────────

/** 제곱수 인수를 뺀 나머지(제곱 인수가 없는 수) */
function sqFree(n: number): number {
  let r = n;
  for (let f = 2; f * f <= r; f += 1) while (r % (f * f) === 0) r /= f * f;
  return r;
}

/**
 * 015 `mul3` — $c\sqrt{a}\times\sqrt{x}\times\sqrt{b}=N$ 의 자연수 x.
 * 100 `same` — $\sqrt{an}$, $\sqrt{bn}$ 이 모두 자연수인 두 자리 n 의 개수(a, b 의 제곱 인수가 없는 부분이 같다).
 */
type RootProdRow =
  | { tag: "mul3"; c: number; a: number; b: number; N: number }
  | { tag: "same"; a: number; b: number };
function rootProdFrom(row: RootProdRow): Built {
  if (row.tag === "mul3") {
    const { c, a, b, N } = row;
    const half = N / c;
    const x = (half * half) / (a * b);
    if (!Number.isInteger(half) || !Number.isInteger(x))
      throw new Error(`x 가 자연수가 아니다`);
    if (Number.isInteger(Math.sqrt(a)) || Number.isInteger(Math.sqrt(b)))
      throw new Error(`근호 안이 제곱수다`);
    const named: Named[] = [
      { name: "계수를 빠뜨림", v: (N * N) / (a * b) },
      { name: "계수를 근호 안에 그대로 곱함", v: (N * N) / (c * a * b) },
      { name: "양변을 제곱하지 않음", v: half / (a * b) },
      { name: "근호 안을 더함", v: half * half - a - b },
    ];
    return {
      key: `mul3|${a * b}|${half}`,
      distinct: [`mul3|답|${x}`],
      tag: "mul3",
      answer: x,
      named,
      core: ["계수를 빠뜨림"],
      body: {
        content: `$${c}\\sqrt{${a}}\\times\\sqrt{x}\\times\\sqrt{${b}}=${N}$${eulReul(N)} 만족시키는 자연수 $x$의 값을 구하시오.`,
        answer: M(x),
        distractors: wrongs4(x, named),
        solution: [
          `$${c}\\sqrt{${a}}\\times\\sqrt{x}\\times\\sqrt{${b}}=${c}\\sqrt{${a * b}x}$이므로 $${c}\\sqrt{${a * b}x}=${N}$, $\\sqrt{${a * b}x}=${half}$이다.`,
          `양변을 제곱하면 $${a * b}x=${half * half}$이므로 $x=${x}$이다.`,
        ].join("\n"),
        difficulty: "기본",
        facts: { c, a, b, N, x },
      },
    };
  }
  const { a, b } = row;
  const s = sqFree(a);
  if (sqFree(b) !== s) throw new Error(`제곱 인수가 없는 부분이 다르다`);
  if (a === s || b === s) throw new Error(`a, b 에 제곱 인수가 없다`);
  if (s === 1) throw new Error(`a, b 가 제곱수다`);
  const twoDigit = (base: number, from = 10) => {
    const out: number[] = [];
    for (let m = 1; base * m * m <= 99; m += 1)
      if (base * m * m >= from) out.push(base * m * m);
    return out;
  };
  const ns = twoDigit(s);
  const ans = ns.length;
  if (ans === 0) throw new Error(`두 자리 n 이 없다`);
  const named: Named[] = [
    { name: "n 을 a×(제곱수) 로 봄", v: twoDigit(a).length },
    { name: "n 을 b×(제곱수) 로 봄", v: twoDigit(b).length },
    { name: "한 자리 수까지 셈", v: twoDigit(s, 1).length },
    { name: "n 을 제곱 인수가 없는 부분 하나만으로 봄", v: 1 },
    { name: "n 을 a×b×(제곱수) 로 봄", v: twoDigit(a * b).length },
  ];
  const ua = Math.sqrt(a / s);
  const ub = Math.sqrt(b / s);
  return {
    key: `same|${s}`,
    distinct: [`same|${a}|${b}`],
    tag: "same",
    answer: ans,
    named,
    core: ["n 을 a×(제곱수) 로 봄"],
    body: {
      content: `$\\sqrt{${a}n}$과 $\\sqrt{${b}n}$이 모두 자연수가 되도록 하는 두 자리 자연수 $n$의 개수를 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$\\sqrt{${a}n}=\\sqrt{${ua}^{2}\\times ${s}n}=${ua}\\sqrt{${s}n}$, $\\sqrt{${b}n}=\\sqrt{${ub}^{2}\\times ${s}n}=${ub}\\sqrt{${s}n}$이다.`,
        `두 수가 모두 자연수가 되려면 $\\sqrt{${s}n}$이 자연수이어야 하므로 $n=${s}\\times(\\text{자연수})^{2}$의 꼴이다.`,
        `이 가운데 두 자리 자연수는 ${ns.map((v) => `$${v}$`).join(", ")}이다.`,
        `따라서 구하는 개수는 $${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, s, count: ans },
    },
  };
}

// ───────────────────────────── M3-133 제곱근의 성질과 부호 ─────────────────────────────

/** 일차식 ka·a + kc — 보기에 쓰는 글과, 범위 안의 한 점에서의 값 */
const linA = (ka: number, kc: number) =>
  lin([
    [ka, "a"],
    [kc, ""],
  ]);

/**
 * 040 `abs` — 근호 안이 완전제곱식인 두 근호의 합 · 차를 범위 안에서 간단히.
 * 두 일차식 a−p, a−q 의 부호가 범위 안에서 서로 다르게 잡는다 — 둘 다 양수면 부호를 안 보는 실수로도 맞는다.
 * 보기 다섯: 정답 · 부호를 안 봄 · 한쪽 부호만 반대 · 두 부호 반대 · 완전제곱식을 (a+p)² 로.
 * 정답 · 실수의 값은 범위 안의 한 점에서 잰다(다른 일차식은 그 점에서 값이 다르다).
 */
type AbsRow = { lo: number; hi: number; p: number; q: number; op: 1 | -1 };
function absFrom({ lo, hi, p, q, op }: AbsRow): Built {
  const t = lo + 0.3719 * (hi - lo);
  const sg = (r: number) => {
    if (r >= lo && r <= hi) throw new Error(`부호가 범위 안에서 바뀐다: ${r}`);
    return r <= lo ? 1 : -1; // a − r 의 부호
  };
  const sp = sg(p);
  const sq = sg(q);
  if (sp === sq) throw new Error(`두 일차식의 부호가 같다`);
  const make = (
    s1: number,
    r1: number,
    s2: number,
  ): Opt & { ka: number; kc: number } => {
    const ka = s1 + op * s2;
    const kc = -s1 * r1 - op * s2 * q;
    return { ka, kc, tex: linA(ka, kc), v: ka * t + kc };
  };
  const right = make(sp, p, sq);
  const wrong: WrongOpt[] = [
    { name: "부호를 안 보고 그대로 꺼냄", ...make(1, p, 1) },
    { name: "앞의 부호를 반대로", ...make(-sp, p, sq) },
    { name: "뒤의 부호를 반대로", ...make(sp, p, -sq) },
    { name: "두 부호를 모두 반대로", ...make(-sp, p, -sq) },
    { name: "완전제곱식을 (a+p)² 로", ...make(sg(-p), -p, sq) },
  ];
  const c = choose5(right, wrong, [lo, hi, p, q, op]);
  if (!c) throw new Error(`보기가 모자란다: ${lo} ${hi} ${p} ${q}`);
  const sqTex = (r: number) =>
    `\\sqrt{${lin([
      [1, "a^{2}"],
      [-2 * r, "a"],
      [r * r, ""],
    ])}}`;
  const E = `${sqTex(p)}${op === 1 ? "+" : "-"}${sqTex(q)}`;
  const fac = (r: number) =>
    r === 0 ? "a" : `a${r > 0 ? "-" : "+"}${Math.abs(r)}`;
  const out = (s: number, r: number) => (s === 1 ? fac(r) : `-(${fac(r)})`);
  return {
    key: `abs|${right.ka}|${right.kc}|${lo}|${hi}`,
    distinct: [`abs|${p}|${q}|${op}`],
    tag: "abs",
    answer: right.v,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["부호를 안 보고 그대로 꺼냄"],
    body: {
      content: [
        `$${lo}<a<${hi}$일 때, 다음 식을 간단히 한 것은?`,
        `$${E}$`,
        ...c.lines,
      ].join("\n"),
      answer: CHOICE_MARKS[c.at]!,
      solution: [
        `$${sqTex(p)}=\\sqrt{(${fac(p)})^{2}}$, $${sqTex(q)}=\\sqrt{(${fac(q)})^{2}}$이다.`,
        `$\\sqrt{A^{2}}$는 $A\\ge 0$이면 $A$, $A<0$이면 $-A$이다.`,
        `$${lo}<a<${hi}$에서 $${fac(p)}${sp === 1 ? ">" : "<"}0$, $${fac(q)}${sq === 1 ? ">" : "<"}0$이므로 $\\sqrt{(${fac(p)})^{2}}=${out(sp, p)}$, $\\sqrt{(${fac(q)})^{2}}=${out(sq, q)}$이다.`,
        `따라서 주어진 식은 $${out(sp, p)}${op === 1 ? "+" : "-"}${sq === 1 ? `(${fac(q)})` : `\\{-(${fac(q)})\\}`}=${right.tex}$이고, 답은 ${CHOICE_MARKS[c.at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { lo, hi, p, q, op },
    },
  };
}

/**
 * 041 `stmt` — 제곱근의 성질로 쓴 등식 다섯 가운데 옳지 않은 것.
 * 옳지 않은 등식은 «$\sqrt{A^{2}}=A$ 라고 믿는 실수»로 보면 옳아 보이고, 옳은 등식 하나는 그 실수로 보면
 * 틀려 보인다 — 그 실수를 한 학생은 다른 번호를 고른다(핵심 실수). 보기마다 까닭을 해설에 쓴다.
 * 값의 약속: 정답과 실수의 값은 **고른 번호**(1 ~ 5).
 */
type StmtKind =
  | "negRoot"
  | "sqOfRoot"
  | "sqOfNegRoot"
  | "prod"
  | "okNeg"
  | "okNegOut"
  | "badNeg"
  | "badNegOut"
  | "badSum";
type StmtRow = { items: readonly (readonly [StmtKind, number, number?])[] };
function stmtOf(kind: StmtKind, k: number, m = 0) {
  // truth: 참인가 · belief: √(A²)=A 라고 믿으면 참인가 · reason: 해설
  switch (kind) {
    case "negRoot":
      return {
        tex: `-\\sqrt{${k}^{2}}=-${k}`,
        truth: true,
        belief: true,
        reason: `$\\sqrt{${k}^{2}}=${k}$이므로 옳다.`,
      };
    case "sqOfRoot":
      return {
        tex: `(\\sqrt{${k}})^{2}=${k}`,
        truth: true,
        belief: true,
        reason: `양수의 제곱근을 제곱하면 근호 안의 수이므로 옳다.`,
      };
    case "sqOfNegRoot":
      return {
        tex: `(-\\sqrt{${k}})^{2}=${k}`,
        truth: true,
        belief: true,
        reason: `$(-\\sqrt{${k}})^{2}=(\\sqrt{${k}})^{2}=${k}$이므로 옳다.`,
      };
    case "prod":
      return {
        tex: `\\sqrt{${k}^{2}}\\times\\sqrt{(-${m})^{2}}=${k * m}`,
        truth: true,
        belief: false,
        reason: `$\\sqrt{${k}^{2}}=${k}$, $\\sqrt{(-${m})^{2}}=${m}$이므로 옳다.`,
      };
    case "okNeg":
      return {
        tex: `\\sqrt{(-${k})^{2}}=${k}`,
        truth: true,
        belief: false,
        reason: `$\\sqrt{(-${k})^{2}}=\\sqrt{${k * k}}=${k}$이므로 옳다.`,
      };
    case "okNegOut":
      return {
        tex: `-\\sqrt{(-${k})^{2}}=-${k}`,
        truth: true,
        belief: false,
        reason: `$\\sqrt{(-${k})^{2}}=${k}$이므로 $-\\sqrt{(-${k})^{2}}=-${k}$이고 옳다.`,
      };
    case "badNeg":
      return {
        tex: `\\sqrt{(-${k})^{2}}=-${k}`,
        truth: false,
        belief: true,
        reason: `$\\sqrt{(-${k})^{2}}=\\sqrt{${k * k}}=${k}$이므로 옳지 않다.`,
      };
    case "badNegOut":
      return {
        tex: `-\\sqrt{(-${k})^{2}}=${k}`,
        truth: false,
        belief: true,
        reason: `$\\sqrt{(-${k})^{2}}=${k}$이므로 $-\\sqrt{(-${k})^{2}}=-${k}$이고 옳지 않다.`,
      };
    case "badSum":
      return {
        tex: `\\sqrt{(-${k})^{2}}+\\sqrt{${m}^{2}}=${m - k}`,
        truth: false,
        belief: true,
        reason: `$\\sqrt{(-${k})^{2}}+\\sqrt{${m}^{2}}=${k}+${m}=${k + m}$이므로 옳지 않다.`,
      };
  }
}
function stmtFrom({ items }: StmtRow): Built {
  if (items.length !== 5) throw new Error(`보기가 다섯이 아니다`);
  const ss = items.map(([kind, k, m]) => stmtOf(kind, k, m));
  const bad = ss.flatMap((s, i) => (s.truth ? [] : [i]));
  const looksBad = ss.flatMap((s, i) => (s.belief ? [] : [i]));
  if (bad.length !== 1) throw new Error(`옳지 않은 것이 하나가 아니다`);
  if (looksBad.length !== 1)
    throw new Error(`실수로 틀려 보이는 것이 하나가 아니다`);
  if (!ss[bad[0]!]!.belief)
    throw new Error(`옳지 않은 것이 실수로도 틀려 보인다`);
  const at = bad[0]!;
  return {
    key: `stmt|${items.map(([k, a, b]) => `${k}${a}${b ?? ""}`).join(",")}`,
    distinct: [`stmt|bad|${items[at]![0]}|${items[at]![1]}`],
    tag: "stmt",
    answer: at + 1,
    named: [{ name: "√(A²)=A 라고 봄", v: looksBad[0]! + 1 }],
    core: ["√(A²)=A 라고 봄"],
    body: {
      content: [
        `다음 중 옳지 않은 것은?`,
        ...ss.map((s, i) => `${CHOICE_MARKS[i]} $${s.tex}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: [
        ...ss.map((s, i) => `${CHOICE_MARKS[i]} ${s.reason}`),
        `$\\sqrt{A^{2}}$는 $A$가 음수이면 $-A$이다. 따라서 옳지 않은 것은 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { at },
    },
  };
}

/**
 * 054 `order` — $0<x<1$ 일 때 $x$, $x^{2}$, $\sqrt{x}$, $\dfrac{1}{x}$, $\dfrac{1}{\sqrt{x}}$ 의 크기.
 * 핵심 실수는 «1 보다 큰 수처럼 줄 세움»(제곱하면 커지고 제곱근은 작아진다고 봄) — 순서가 뒤집힌다.
 * 가운데(√x)는 뒤집어도 같아 묻지 않는다. 값의 약속: 고른 번호.
 */
const ORDER_TEX = [
  "x^{2}",
  "x",
  "\\sqrt{x}",
  "\\dfrac{1}{\\sqrt{x}}",
  "\\dfrac{1}{x}",
] as const; // 0<x<1 에서 작은 것부터
const ORDER_ASK = {
  min: ["가장 작은 것", 0],
  max: ["가장 큰 것", 4],
  min2: ["두 번째로 작은 것", 1],
  max2: ["두 번째로 큰 것", 3],
} as const;
type OrderRow = { ask: keyof typeof ORDER_ASK; shift: number };
function orderFrom({ ask, shift }: OrderRow): Built {
  const [word, rank] = ORDER_ASK[ask];
  // 보기 자리: 작은 것부터의 차례를 shift 만큼 돌린 뒤 둘씩 맞바꾼다(크기 차례로 늘어놓지 않으려고)
  const slots = [0, 1, 2, 3, 4].map((i) => (i * 2 + shift) % 5);
  const posOf = (r: number) => slots.indexOf(r);
  const at = posOf(rank);
  const wrongRank = 4 - rank;
  return {
    key: `order|${ask}`,
    distinct: [`order|shift|${shift}`],
    tag: "order",
    answer: at + 1,
    named: [{ name: "1 보다 큰 수처럼 줄 세움", v: posOf(wrongRank) + 1 }],
    core: ["1 보다 큰 수처럼 줄 세움"],
    body: {
      content: [
        `$0<x<1$일 때, 다음 중 ${word}은?`,
        ...slots.map((r, i) => `${CHOICE_MARKS[i]} $${ORDER_TEX[r]}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: [
        `$0<x<1$이면 $x$에 $x$를 곱한 $x^{2}$은 $x$보다 작고, $(\\sqrt{x})^{2}=x$에서 $\\sqrt{x}$는 $x$보다 크고 $1$보다 작다.`,
        `또 $1$보다 작은 양수의 역수는 $1$보다 크고, 작은 수의 역수일수록 크므로 $1<\\dfrac{1}{\\sqrt{x}}<\\dfrac{1}{x}$이다.`,
        `따라서 $x^{2}<x<\\sqrt{x}<\\dfrac{1}{\\sqrt{x}}<\\dfrac{1}{x}$이다. 예를 들어 $x=\\dfrac{1}{4}$이면 차례로 $\\dfrac{1}{16}$, $\\dfrac{1}{4}$, $\\dfrac{1}{2}$, $2$, $4$이다.`,
        `${word}은 ${CHOICE_MARKS[at]} $${ORDER_TEX[rank]}$이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { rank, at },
    },
  };
}

// ───────────────────────────── M3-134 무리수와 유리수 사이의 수 ─────────────────────────────

/**
 * 024 — 무리수 √a 와 자연수 b 를 두 끝으로 하는 범위에 있지 않은 수 고르기.
 * `lo` 는 √a 가 작은 끝(정답은 √a 바로 아래), `hi` 는 √a 가 큰 끝(정답은 √a 바로 위).
 * 핵심 실수는 √a 를 소수 첫째 자리까지 반올림한 값으로 견주는 것 — 그 값은 범위를 넓혀(`lo` 는 내림,
 * `hi` 는 올림이 되게 a 를 고른다) 정답까지 안쪽으로 보이게 한다. 그 실수로는 고를 보기가 없다(값 0).
 * 근호와 소수는 제곱해서 견준다(중3 의 도구). 값의 약속: 정답은 그 보기의 값.
 */
type BetweenRow = {
  tag: "lo" | "hi";
  a: number;
  b: number;
  /** 정답 — 소수 둘째 자리까지(100 배한 정수) */
  d: number;
  /** 안쪽의 근호 √c */
  c: number;
  /** 안쪽의 소수(100 배한 정수) */
  e: number;
  /** 안쪽의 분수 u/v */
  u: number;
  v: number;
};
/** 100 배한 정수를 소수로 — 끝의 0 은 안 쓴다 */
const dec2 = (n100: number) => String(n100 / 100);
/** 소수의 제곱 — 넷째 자리까지 정확하다(둘째 자리 소수의 제곱) */
const sq4 = (x: number) => String(Number((x * x).toFixed(4)));
function betweenFrom({ tag, a, b, d, c, e, u, v }: BetweenRow): Built {
  const ra = Math.sqrt(a);
  if (Number.isInteger(ra)) throw new Error(`√a 가 자연수다`);
  const r1 = Math.round(ra * 10) / 10;
  if (tag === "lo" ? !(r1 < ra && b > ra) : !(r1 > ra && b < ra))
    throw new Error(`반올림이 범위를 넓히지 않는다: ${a}`);
  const lo = Math.min(ra, b);
  const hi = Math.max(ra, b);
  const dv = d / 100;
  // 정답은 반올림한 끝으로 보면 안쪽, 참값으로는 바깥
  const wideLo = Math.min(r1, b);
  const wideHi = Math.max(r1, b);
  if (!(dv > wideLo && dv < wideHi))
    throw new Error(`정답이 반올림으로 보아도 바깥이다`);
  if (dv > lo && dv < hi) throw new Error(`정답이 안쪽이다`);
  const inside = (x: number) => x > lo && x < hi;
  const rc = Math.sqrt(c);
  const ev = e / 100;
  const fv = u / v;
  const mid = (ra + b) / 2;
  for (const [name, x] of [
    ["√c", rc],
    ["소수", ev],
    ["분수", fv],
  ] as const)
    if (!inside(x)) throw new Error(`${name} 이 바깥이다`);
  if (Number.isInteger(rc)) throw new Error(`√c 가 자연수다`);
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
  if (v < 2 || gcd(u, v) !== 1) throw new Error(`기약분수가 아니다: ${u}/${v}`);
  // 안쪽의 소수도 둘째 자리까지 — 정답만 둘째 자리 소수이면 겉모양으로 고른다
  if (e % 10 === 0) throw new Error(`안쪽 소수가 둘째 자리 소수가 아니다`);
  const cmp = (x: number) => (x < ra ? "<" : ">");
  const opts: (Opt & { reason: string })[] = [
    {
      tex: `\\dfrac{\\sqrt{${a}}+${b}}{2}`,
      v: mid,
      reason: `두 수의 한가운데에 있는 수이므로 두 수 사이에 있다.`,
    },
    {
      tex: `\\sqrt{${c}}`,
      v: rc,
      reason:
        tag === "lo"
          ? `$${a}<${c}<${b * b}$이므로 $\\sqrt{${a}}<\\sqrt{${c}}<\\sqrt{${b * b}}=${b}$이다.`
          : `$${b * b}<${c}<${a}$이므로 $${b}=\\sqrt{${b * b}}<\\sqrt{${c}}<\\sqrt{${a}}$이다.`,
    },
    {
      tex: dec2(e),
      v: ev,
      reason: `$${dec2(e)}^{2}=${sq4(ev)}${cmp(ev)}${a}$이므로 $${dec2(e)}${cmp(ev)}\\sqrt{${a}}$이고, ${tag === "lo" ? `$${dec2(e)}<${b}$` : `$${dec2(e)}>${b}$`}이다.`,
    },
    {
      tex: `\\dfrac{${u}}{${v}}`,
      v: fv,
      reason: `$\\left(\\dfrac{${u}}{${v}}\\right)^{2}=\\dfrac{${u * u}}{${v * v}}$이고 $${a}=\\dfrac{${a * v * v}}{${v * v}}$이므로 $\\dfrac{${u}}{${v}}${cmp(fv)}\\sqrt{${a}}$이고, ${tag === "lo" ? `$\\dfrac{${u}}{${v}}<${b}$` : `$\\dfrac{${u}}{${v}}>${b}$`}이다.`,
    },
  ];
  const ans: Opt & { reason: string } = {
    tex: dec2(d),
    v: dv,
    reason: `$${dec2(d)}^{2}=${sq4(dv)}${dv < ra ? "<" : ">"}${a}$이므로 $${dec2(d)}${dv < ra ? "<" : ">"}\\sqrt{${a}}$이다. 두 수 사이에 있지 않다.`,
  };
  const at = hashOf([a, b, d, c, e, u, v], 5);
  const five = [...opts];
  five.splice(at, 0, ans);
  if (new Set(five.map((o) => o.v.toFixed(6))).size !== 5)
    throw new Error(`보기의 값이 겹친다`);
  const ends =
    tag === "lo"
      ? `$\\sqrt{${a}}$${waGwa(a)} $${b}$`
      : `$${b}$${waGwa(b)} $\\sqrt{${a}}$`;
  return {
    key: `between|${tag}|${a}|${b}`,
    distinct: [`between|d|${d}`],
    tag,
    answer: dv,
    named: [{ name: "√a 를 소수 첫째 자리까지 반올림해 견줌", v: 0 }],
    core: ["√a 를 소수 첫째 자리까지 반올림해 견줌"],
    body: {
      content: [
        `다음 중 두 수 ${ends} 사이에 있지 않은 수는?`,
        ...five.map((o, i) => `${CHOICE_MARKS[i]} $${o.tex}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: [
        ...five.map((o, i) => `${CHOICE_MARKS[i]} ${o.reason}`),
        `따라서 두 수 사이에 있지 않은 수는 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, d, at },
    },
  };
}

/** 줄 하나로 문항을 짓는 함수들 — 시험과 줄 고르기 도구가 부른다 */
export const MID_H_FROM = {
  fareFrom,
  countFrom,
  digitFrom,
  rootProdFrom,
  absFrom,
  stmtFrom,
  orderFrom,
  betweenFrom,
};

// ───────────────────────────── 목록 ─────────────────────────────

const FARE_ROWS: readonly FareRow[] = [
  { tag: "same", place: 0, P: 4000, N: 120, s: 200, d: 5 },
  { tag: "same", place: 1, P: 6000, N: 150, s: 500, d: 10 },
  { tag: "same", place: 2, P: 8000, N: 180, s: 200, d: 4 },
  { tag: "same", place: 3, P: 3000, N: 200, s: 200, d: 10 },
  { tag: "same", place: 4, P: 10000, N: 100, s: 500, d: 4 },
  { tag: "same", place: 5, P: 5000, N: 120, s: 1000, d: 10 },
  {
    tag: "more",
    place: 1,
    P: 5000,
    N: 200,
    s: 500,
    d: 10,
    y1: 4,
    y2: 6,
    ask: "few",
  },
  {
    tag: "more",
    place: 0,
    P: 3000,
    N: 240,
    s: 200,
    d: 10,
    y1: 2,
    y2: 7,
    ask: "few",
  },
  {
    tag: "more",
    place: 3,
    P: 8000,
    N: 150,
    s: 1000,
    d: 10,
    y1: 2,
    y2: 5,
    ask: "few",
  },
  {
    tag: "more",
    place: 2,
    P: 4000,
    N: 120,
    s: 200,
    d: 4,
    y1: 3,
    y2: 7,
    ask: "big",
  },
  {
    tag: "more",
    place: 5,
    P: 5000,
    N: 400,
    s: 200,
    d: 10,
    y1: 7,
    y2: 8,
    ask: "big",
  },
  {
    tag: "more",
    place: 4,
    P: 8000,
    N: 500,
    s: 200,
    d: 10,
    y1: 4,
    y2: 6,
    ask: "big",
  },
];
export const FARE_CATALOG = fixedCatalog(FARE_ROWS, fareFrom);

const COUNT_ROWS: readonly CountRow[] = [
  { tag: "mul", c: 2, d: 5, p: 2, q: 5 },
  { tag: "mul", c: 2, d: 7, p: 5, q: 3 },
  { tag: "mul", c: 3, d: 2, p: 5, q: 3 },
  { tag: "mul", c: 3, d: 3, p: 6, q: 3 },
  { tag: "mul", c: 3, d: 5, p: 7, q: 2 },
  { tag: "mul", c: 3, d: 6, p: 3, q: 7 },
  { tag: "div", c: 2, d: 5, p: 6, q: 3 },
  { tag: "div", c: 2, d: 5, p: 12, q: 2 },
  { tag: "div", c: 2, d: 3, p: 20, q: 5 },
  { tag: "div", c: 2, d: 3, p: 15, q: 3 },
  { tag: "div", c: 2, d: 5, p: 45, q: 5 },
  { tag: "div", c: 2, d: 2, p: 10, q: 5 },
];
export const COUNT_CATALOG = fixedCatalog(COUNT_ROWS, countFrom);

const DIGIT_ROWS: readonly DigitRow[] = [
  { tag: "up", m: 2, k: 4, dg: 1 },
  { tag: "up", m: 2, k: 14, dg: 2 },
  { tag: "up", m: 6, k: 24, dg: 2 },
  { tag: "up", m: 3, k: 17, dg: 3 },
  { tag: "up", m: 2, k: 44, dg: 3 },
  { tag: "up", m: 5, k: 70, dg: 3 },
  { tag: "down", m: 2, k: 2, c: 7, dg: 1 },
  { tag: "down", m: 3, k: 3, c: 9, dg: 2 },
  { tag: "down", m: 2, k: 7, c: 22, dg: 2 },
  { tag: "down", m: 6, k: 12, c: 37, dg: 2 },
  { tag: "down", m: 3, k: 9, c: 27, dg: 3 },
  { tag: "down", m: 2, k: 22, c: 67, dg: 3 },
];
export const DIGIT_CATALOG = fixedCatalog(DIGIT_ROWS, digitFrom);

const ROOT_PROD_ROWS: readonly RootProdRow[] = [
  { tag: "mul3", c: 2, a: 2, b: 3, N: 12 },
  { tag: "mul3", c: 2, a: 3, b: 5, N: 60 },
  { tag: "mul3", c: 2, a: 2, b: 7, N: 28 },
  { tag: "mul3", c: 3, a: 5, b: 6, N: 90 },
  { tag: "mul3", c: 2, a: 6, b: 10, N: 60 },
  { tag: "mul3", c: 3, a: 2, b: 5, N: 30 },
  { tag: "same", a: 8, b: 18 },
  { tag: "same", a: 12, b: 27 },
  { tag: "same", a: 20, b: 45 },
  { tag: "same", a: 24, b: 54 },
  { tag: "same", a: 28, b: 63 },
  { tag: "same", a: 40, b: 90 },
];
export const ROOT_PROD_CATALOG = fixedCatalog(ROOT_PROD_ROWS, rootProdFrom);

type RootSignRow =
  | ({ kind: "abs" } & AbsRow)
  | ({ kind: "stmt" } & StmtRow)
  | ({ kind: "order" } & OrderRow);
const ROOT_SIGN_ROWS: readonly RootSignRow[] = [
  { kind: "abs", lo: -2, hi: 3, p: 4, q: -3, op: 1 },
  { kind: "abs", lo: -1, hi: 4, p: -5, q: 6, op: -1 },
  { kind: "abs", lo: -3, hi: 2, p: 6, q: -4, op: -1 },
  { kind: "abs", lo: 1, hi: 5, p: 7, q: -2, op: 1 },
  {
    kind: "stmt",
    items: [
      ["negRoot", 5],
      ["okNeg", 6],
      ["sqOfRoot", 7],
      ["badNegOut", 3],
      ["sqOfNegRoot", 2],
    ],
  },
  {
    kind: "stmt",
    items: [
      ["badNeg", 4],
      ["sqOfRoot", 3],
      ["negRoot", 7],
      ["sqOfNegRoot", 5],
      ["okNegOut", 8],
    ],
  },
  {
    kind: "stmt",
    items: [
      ["sqOfNegRoot", 6],
      ["prod", 2, 5],
      ["badSum", 3, 7],
      ["negRoot", 9],
      ["sqOfRoot", 10],
    ],
  },
  {
    kind: "stmt",
    items: [
      ["sqOfRoot", 11],
      ["negRoot", 4],
      ["okNeg", 9],
      ["sqOfNegRoot", 7],
      ["badSum", 2, 6],
    ],
  },
  { kind: "order", ask: "min", shift: 1 },
  { kind: "order", ask: "max", shift: 3 },
  { kind: "order", ask: "min2", shift: 4 },
  { kind: "order", ask: "max2", shift: 2 },
];
export const ROOT_SIGN_CATALOG = fixedCatalog(ROOT_SIGN_ROWS, (row) =>
  row.kind === "abs"
    ? absFrom(row)
    : row.kind === "stmt"
      ? stmtFrom(row)
      : orderFrom(row),
);

const BETWEEN_ROWS: readonly BetweenRow[] = [
  { tag: "lo", a: 5, b: 3, d: 223, c: 7, e: 253, u: 8, v: 3 },
  { tag: "lo", a: 7, b: 4, d: 264, c: 11, e: 314, u: 7, v: 2 },
  { tag: "lo", a: 11, b: 5, d: 331, c: 19, e: 427, u: 9, v: 2 },
  { tag: "lo", a: 6, b: 4, d: 244, c: 10, e: 326, u: 7, v: 2 },
  { tag: "lo", a: 8, b: 4, d: 282, c: 13, e: 318, u: 10, v: 3 },
  { tag: "lo", a: 14, b: 5, d: 374, c: 20, e: 436, u: 9, v: 2 },
  { tag: "hi", a: 10, b: 2, d: 317, c: 6, e: 284, u: 5, v: 2 },
  { tag: "hi", a: 19, b: 3, d: 438, c: 13, e: 412, u: 10, v: 3 },
  { tag: "hi", a: 21, b: 3, d: 459, c: 17, e: 394, u: 13, v: 3 },
  { tag: "hi", a: 15, b: 2, d: 388, c: 8, e: 327, u: 7, v: 2 },
  { tag: "hi", a: 30, b: 4, d: 548, c: 20, e: 513, u: 14, v: 3 },
  { tag: "hi", a: 38, b: 5, d: 617, c: 30, e: 586, u: 11, v: 2 },
];
export const BETWEEN_CATALOG = fixedCatalog(BETWEEN_ROWS, betweenFrom);

export const GAP2_MID_H: TypeEntry[] = [
  midGapEntry(
    "중3",
    "이차방정식의 활용",
    "M3-129",
    "값을 올리면 손님이 줄 때 총액으로 세우는 이차방정식",
    FARE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "제곱근의 뜻과 성질",
    "M3-130",
    "근호로 나타낸 두 기준 수보다 작은 자연수의 개수",
    COUNT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "근호를 포함한 식의 계산",
    "M3-131",
    "무리식의 정수 부분과 자릿수 조건을 만족시키는 자연수",
    DIGIT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "제곱근의 뜻과 성질",
    "M3-132",
    "제곱근의 곱과 근호 안의 자연수",
    ROOT_PROD_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "제곱근의 뜻과 성질",
    "M3-133",
    "제곱근의 성질과 부호 · 크기",
    ROOT_SIGN_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "무리수와 실수",
    "M3-134",
    "무리수와 유리수를 두 끝으로 하는 범위에 있지 않은 수",
    BETWEEN_CATALOG.pick,
  ),
];
