/**
 * HC10302 순열 — 확장 판의 마지막 채우기(2026-12-25 · task_6035edf3d8b3). 후보 표는
 * `docs/planning/tracks/reports/high-common1-count-fill-20261225.md` §2.
 *
 * 앞의 묶음(`xk02extra.ts` · `xk02more.ts`)과 같은 원칙을 따른다. 유형마다 «결정적인 판단»이 공개한 서른 유형 · 앞의 두 묶음과
 * 다르고, 발문 틀(`form`)을 셋 두어 계산의 길이 · 경우가 갈리게 한다. 한 유형은 열 문항까지.
 *
 * - 순열의 수 `{}_{n}\mathrm{P}_{r}`, 계승, 합의 법칙 · 곱의 법칙만 쓴다. 조합의 수 · 기호와 확률은 쓰지 않는다.
 * - 서술형 채점 줄의 흔한 오류는 끝까지 이어져 다른 답이 나오고(`row`의 `final`), 맞는 다른 풀이는 뒤 기준에도 있다.
 * - 흔한 실수의 값이 정답과 같은 조건은 고르지 않는다.
 * - 검산(check)은 발문의 수만 읽어 모두 늘어놓고 센다.
 */
import { res } from "../../check";
import { spec, type HighCase, type HighSpec, type Marked } from "../../spec";
import { spread } from "../grid";
import { count, fresh, int, lines, need, range } from "./check";
import {
  P,
  fact,
  factEq,
  fallT,
  pEq,
  pT,
  placed,
  row,
  rows,
  startOf,
  type At,
} from "./kit";
import {
  INEQUALITY,
  LINE_UP,
  PART_LINE,
  PRODUCT_RULE,
  QUAD_FACTOR,
  SUM_RULE,
} from "./names";
import { guarded, rubricFault } from "./xkit";

/** 이차부등식(공통수학1 이차부등식 차시) */
const QUAD_INEQUALITY = "h1-02-26-c1";

const tryMake = (f: () => HighCase): HighCase | null => {
  try {
    return f();
  } catch {
    return null;
  }
};
/** 서술형의 풀이: 머리 · 채점 줄 · 사이 · 채점 줄 · 맺음 */
const twoRows = (
  head: string,
  first: Marked,
  middle: string,
  second: Marked,
  last: string,
): (string | Marked)[] => {
  const [a, b] = rows(first, second);
  return [head, a, middle, b, last];
};
/** 수 뒤의 «으로/로»: 끝자리가 0 · 3 · 6이면 «으로», 그 밖은 «로» */
const ro = (v: number) =>
  [0, 3, 6].includes(Math.abs(v) % 10) ? "으로" : "로";
/** 수 뒤의 «와/과»: 끝자리가 2 · 4 · 5 · 9이면 «와» */
const wa = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "와" : "과";
/** 수 뒤의 «을/를»: 끝자리가 0 · 1 · 3 · 6 · 7 · 8이면 «을» */
const eul = (v: number) =>
  [0, 1, 3, 6, 7, 8].includes(Math.abs(v) % 10) ? "을" : "를";
/** lo부터 hi까지의 합의 식과 값. 다섯 항 이하이면 모두 적는다. `3+4+5=12` */
const sumT = (lo: number, hi: number) => {
  const xs = range(lo, hi);
  const v = xs.reduce((s, x) => s + x, 0);
  if (xs.length === 1) return `${v}`;
  return xs.length <= 5
    ? `${xs.join("+")}=${v}`
    : `${lo}+${lo + 1}+\\cdots+${hi}=${v}`;
};
const sumOf = (lo: number, hi: number) =>
  range(lo, hi).reduce((s, x) => s + x, 0);

/* ── 기본 서술형: 순열의 수에 대한 부등식 ─────────────────────────────── */
// 결정적인 판단: 순열의 수를 n의 식으로 바꿔 부등식을 풀면 해가 범위로 나오고, 그 범위에는 순열의 수가 뜻을 갖지 않는
// 작은 n이 섞인다. 공개한 «순열의 수에 대한 등식»(근이 하나)과 달리, n ≥ r 가 해의 아래 끝을 바꾸고, 부등호의 등호가
// 위 끝을 바꾼다.

const INEQ_FORMS = [
  "자연수 $n$에 대하여 ${}_{n}\\mathrm{P}_{3}$의 값이 ${}_{n}\\mathrm{P}_{2}$의 값의 $@$배보다 작을 때, 모든 $n$의 값의 합을 구하고, 그 과정을 서술하시오.",
  "자연수 $n$에 대하여 ${}_{n}\\mathrm{P}_{2}$의 값이 $@$보다 작을 때, 모든 $n$의 값의 합을 구하고, 그 과정을 서술하시오.",
  "자연수 $n$에 대하여 부등식 ${}_{n}\\mathrm{P}_{3}\\le @\\times {}_{n}\\mathrm{P}_{2}+@\\times {}_{n}\\mathrm{P}_{1}$을 만족시키는 모든 $n$의 값의 합을 구하고, 그 과정을 서술하시오.",
] as const;
const INEQ_BRANCH = [
  "나누면 일차 — n ≥ 3 으로 아래 끝",
  "이차부등식 — n ≥ 2 로 아래 끝",
  "이차부등식의 두 근 — n ≥ 3 으로 아래 끝",
] as const;
/** 공개한 · 늘린 «순열의 수에 대한 등식»의 (a, b) — 같은 이차식의 부등식은 쓰지 않는다. */
const EQ_USED = new Set(
  [
    [2, 4],
    [2, 10],
    [3, 21],
    [4, 6],
    [2, 40],
    [9, 11],
    [5, 40],
    [7, 9],
  ].map((p) => p.join()),
);
/**
 * 틀마다의 수. 첫째 틀은 x = a(배), 둘째 틀은 x = k(b = k(k − 1)), 셋째 틀은 x = N(큰 근) · y = t(작은 근 −t).
 * hi는 부등식을 푼 범위의 위 끝, lo는 순열의 수가 뜻을 가지는 아래 끝이다.
 */
const ineqParts = (form: number, x: number, y: number) => {
  if (form === 0) return { lo: 3, hi: x + 1, a: x, b: 0 };
  if (form === 1) return { lo: 2, hi: x - 1, a: 0, b: x * (x - 1) };
  return { lo: 3, hi: x, a: x - y - 3, b: (x - 1) * (y + 1) };
};
const ineqValue = (form: number, x: number, y: number) => {
  const { lo, hi } = ineqParts(form, x, y);
  return sumOf(lo, hi);
};

function makeIneq(form: number, x: number, y: number): HighCase {
  const { lo, hi, a, b } = ineqParts(form, x, y);
  need(hi >= lo + 1, "n이 둘 이상이어야 합니다.");
  const v = sumOf(lo, hi);
  // 2026-12-25 검토 HC10302 1: 합은 답의 기준(기준 3)에서만 본다. 기준 2 의 만점은 n의 값을 정한 데서 끝낸다(덧셈만
  // 틀려도 두 기준에서 깎이던 것).
  const last = `따라서 구하는 합은 $${sumT(lo, hi)}$이다.`;
  const middle = `이제 순열의 수가 뜻을 가지는 $n$의 값만 남긴다.`;
  /** 둘째 채점 줄: 아래 끝 n ≥ lo 로 작은 n을 뺀다. */
  const lower = () => {
    const small = range(1, lo - 1);
    const smallT = small.map((s) => `$${s}$`).join(", ");
    const out = small.reduce((s, t) => s + t, 0);
    const list =
      range(lo, hi).length <= 4
        ? range(lo, hi).join(", ")
        : `${lo}, ${lo + 1}, \\cdots, ${hi}`;
    return row(
      `$${pT("n", lo)}$${lo === 3 ? "은" : "는"} 서로 다른 $n$개에서 $${lo}$개를 택하는 순열의 수이므로 $n\\ge ${lo}$일 때만 뜻을 가진다. 그러므로 $n$은 ${smallT}${lo === 3 ? "가" : "이"} 될 수 없고 $n=${list}$이다.`,
      `$n\\ge ${lo}$이어야 함을 밝혔으나 $n$의 값을 바르게 정하지 못했다.`,
      [
        `부등식을 만족시키는 $1$부터 $${hi}$까지의 자연수 가운데 $${pT("n", lo)}$${lo === 3 ? "이" : "가"} 뜻을 갖지 않는 ${smallT}${eul(small.at(-1)!)} 빼면 $n=${list}$이다.`,
        `n:${lo}-${hi}`,
      ],
      [
        `$${pT("n", lo)}$${lo === 3 ? "이" : "가"} 뜻을 가지는 범위를 생각하지 않아 ${smallT}까지 넣어 $n$을 $1$부터 $${hi}$까지로 정했다.`,
        `n:1-${hi}`,
      ],
      `n:${lo}-${hi}`,
      v + out,
    );
  };
  if (form === 0) {
    return {
      branch: INEQ_BRANCH[0],
      form,
      slots: [a],
      answer: `$${v}$`,
      steps: twoRows(
        `순열의 수를 $n$에 대한 식으로 나타내어 부등식을 푼다.`,
        row(
          `$${pT("n", 3)}=n(n-1)(n-2)$, $${pT("n", 2)}=n(n-1)$이므로 $n(n-1)(n-2)<${a}n(n-1)$이다. $${pT("n", 3)}$이 뜻을 가지는 $n\\ge 3$에서 $n(n-1)>0$이므로 양변을 $n(n-1)$로 나누면 $n-2<${a}$, 곧 $n<${a + 2}$이다. 그러므로 $n$은 $${hi}$ 이하이다.`,
          `순열의 수를 $n$에 대한 식으로 나타냈으나 부등식을 바르게 풀지 못했다.`,
          [
            `$${pT("n", 3)}=${pT("n", 2)}\\times (n-2)$이고 $${pT("n", 2)}>0$이므로 부등식은 $n-2<${a}$${wa(a)} 같다. 그러므로 $n$은 $${hi}$ 이하이다.`,
            hi,
          ],
          [
            `부등호를 $\\le$로 보아 $n-2\\le ${a}$에서 $n$을 $${a + 2}$ 이하로 구했다.`,
            a + 2,
          ],
          hi,
          sumOf(lo, a + 2),
        ),
        middle,
        lower(),
        last,
      ),
    };
  }
  if (form === 1) {
    const k = x;
    return {
      branch: INEQ_BRANCH[1],
      form,
      slots: [b],
      answer: `$${v}$`,
      steps: twoRows(
        `순열의 수를 $n$에 대한 식으로 나타내어 부등식을 푼다.`,
        row(
          `$${pT("n", 2)}=n(n-1)$이므로 $n(n-1)<${b}$, 곧 $n^{2}-n-${b}<0$이다. 좌변을 인수분해하면 $(n+${k - 1})(n-${k})<0$이므로 $-${k - 1}<n<${k}$이다. 그러므로 $n$은 $${hi}$ 이하이다.`,
          `순열의 수를 $n$에 대한 식으로 나타냈으나 이차부등식을 바르게 풀지 못했다.`,
          [
            `$n(n-1)$은 $n$이 커질수록 커지고 $n=${k}$일 때 $${k}\\times ${k - 1}=${b}$이므로 $n(n-1)<${b}$인 $n$은 $${hi}$ 이하이다.`,
            hi,
          ],
          [
            `부등호를 $\\le$로 보아 $n=${k}$까지 넣어 $n$을 $${k}$ 이하로 구했다.`,
            k,
          ],
          hi,
          sumOf(lo, k),
        ),
        middle,
        lower(),
        last,
      ),
    };
  }
  const [N, t] = [x, y];
  const s = 3 + a;
  const quad = t === 0 ? `n^{2}-${s}n\\le 0` : `n^{2}-${s}n-${t * N}\\le 0`;
  const factored = t === 0 ? `n(n-${N})\\le 0` : `(n+${t})(n-${N})\\le 0`;
  const span = t === 0 ? `0\\le n\\le ${N}` : `-${t}\\le n\\le ${N}`;
  return {
    branch: INEQ_BRANCH[2],
    form,
    slots: [a, b],
    answer: `$${v}$`,
    steps: twoRows(
      `순열의 수를 $n$에 대한 식으로 나타내어 부등식을 푼다.`,
      row(
        `$${pT("n", 3)}=n(n-1)(n-2)$, $${pT("n", 2)}=n(n-1)$, $${pT("n", 1)}=n$이므로 $n(n-1)(n-2)\\le ${a}n(n-1)+${b}n$이다. $n>0$이므로 양변을 $n$으로 나누면 $(n-1)(n-2)\\le ${a}(n-1)+${b}$, 곧 $${quad}$이고 $${factored}$이므로 $${span}$이다. 그러므로 $n$은 $${hi}$ 이하이다.`,
        `순열의 수를 $n$에 대한 식으로 나타냈으나 이차부등식을 바르게 풀지 못했다.`,
        [
          `양변을 $n$으로 나눈 $(n-1)(n-2)\\le ${a}(n-1)+${b}$에서 $m=n-1$로 놓으면 $m^{2}-${a + 1}m-${b}\\le 0$, $(m+${t + 1})(m-${N - 1})\\le 0$이므로 $m\\le ${N - 1}$이다. 그러므로 $n$은 $${hi}$ 이하이다.`,
          hi,
        ],
        [`부등식의 등호를 빼고 풀어 $n$을 $${N - 1}$ 이하로 구했다.`, N - 1],
        hi,
        sumOf(lo, N - 1),
      ),
      middle,
      lower(),
      last,
    ),
  };
}

const ineq = spec({
  key: "permutation-inequality-for-n",
  format: "서술형",
  difficulty: "기본",
  title: "순열의 수에 대한 부등식을 만족시키는 n",
  ability: "calculation",
  plan: "순열의 수를 n에 대한 곱으로 나타내어 부등식을 풀고, 순열의 수가 뜻을 가지는 n ≥ r 인 값만 남겨 더한다.",
  why: "등식과 달리 부등식의 해는 범위라서, 식을 풀어 나온 작은 n 가운데 순열의 수가 뜻을 갖지 않는 것을 빼야 한다. 등호가 있는지가 위 끝을 정한다.",
  concepts: [3],
  pre: [QUAD_FACTOR, QUAD_INEQUALITY, INEQUALITY],
  prompt: INEQ_FORMS,
  args: [],
  more: {
    domain:
      "첫째 틀은 배 a 3~11, 둘째 틀은 b = k(k - 1)(k 4~13), 셋째 틀은 두 근 −t(t 0~4) · N(N 5~12)이고 계수 a = N − t − 3 이 2 이상",
    when: "부등식의 해에 순열의 수가 뜻을 갖지 않는 n이 섞이고, 남는 n이 둘 이상이다. 셋째 틀은 공개한 · 늘린 «순열의 수에 대한 등식»의 (a, b)를 쓰지 않는다.",
    branch: INEQ_BRANCH.join(" / "),
    load: "n이 13 이하",
    each: () =>
      spread(
        [
          ...range(3, 11).map((a) => [0, a, 0]),
          ...range(4, 13).map((k) => [1, k, 0]),
          ...range(0, 4).flatMap((t) =>
            range(t + 5, 12)
              .filter(
                (N) => !EQ_USED.has([N - t - 3, (N - 1) * (t + 1)].join()),
              )
              .map((N) => [2, N, t]),
          ),
        ],
        "permutation-inequality-for-n",
      ),
    test: (form, x, y) =>
      rubricFault(
        tryMake(() => makeIneq(form as number, x as number, y as number)),
      ),
    twin: (form, x, y) => [
      `${form},${x},${y}`,
      `v:${ineqValue(form as number, x as number, y as number)}`,
    ],
    audit: (form, x, y) =>
      rubricFault(
        tryMake(() => makeIneq(form as number, x as number, y as number)),
      ),
    count: 10,
  },
  make: (form: number, x: number, y: number) => makeIneq(form, x, y),
  check(slots, form) {
    fresh();
    const [A, B] = [int(slots[0]!), slots[1] === undefined ? 0 : int(slots[1])];
    need(A >= 1 && A <= 200 && B >= 0 && B <= 200, "수가 알맞지 않습니다.");
    // 순열의 수는 실제로 늘어놓아 센다. 뜻을 갖지 않는 n(n < r)은 해가 아니다.
    const per = (n: number, r: number) =>
      r > n ? null : lines(range(1, n), r).length;
    const ok = range(1, 16).filter((n) => {
      if (form === 0) {
        const [p3, p2] = [per(n, 3), per(n, 2)];
        return p3 !== null && p2 !== null && p3 < A * p2;
      }
      if (form === 1) {
        const p2 = per(n, 2);
        return p2 !== null && p2 < A;
      }
      const [p3, p2, p1] = [per(n, 3), per(n, 2), per(n, 1)];
      return p3 !== null && p2 !== null && p1 !== null && p3 <= A * p2 + B * p1;
    });
    need(ok.length >= 2 && !ok.includes(16), "n의 범위가 알맞지 않습니다.");
    // 둘째 틀은 경계가 등호에 걸리는 수(b = k(k - 1))만, 셋째 틀은 두 근이 정수인 것만 만든다.
    const hi = ok.at(-1)!;
    if (form === 1) need(A === (hi + 1) * hi, "경계의 수가 아닙니다.");
    if (form === 2) {
      const f = (n: number) => (n - 1) * (n - 2) - A * (n - 1) - B;
      need(f(hi) === 0, "큰 근이 정수가 아닙니다.");
      need(
        range(-10, 2).some((m) => f(m) === 0),
        "작은 근이 정수가 아닙니다.",
      );
    }
    // 둘째 채점 줄의 중간값은 n의 가장 작은 값(순열의 수가 뜻을 가지는 아래 끝)이다. 합은 답에서만 본다(2026-12-25 검토).
    return res(
      ok.reduce((s, n) => s + n, 0),
      [hi],
      [ok[0]!],
    );
  },
});

/* ── 응용 서술형: 이웃하지 않게 세는 풀이 고치기 ─────────────────────── */
// 결정적인 판단: 이웃하지 않게 세우는 방법(나머지를 세우고 그 사이와 양 끝에 넣기)이 조건에 맞는지를 조건의 말로 가린다.
// «서로 이웃하지 않음»은 양 끝도 넣을 곳이고, «양 끝에는 어른»이면 양 끝은 넣을 곳이 아니며, «모두 이웃하지는 않음»은
// 일부만 이웃하는 경우도 들어가 여사건으로 세야 한다. 공개한 «어린이끼리 이웃하지 않게 서는 사진»은 바르게 세고,
// «정해진 책을 넣어 꽂기» 고치기는 자리 고르기 · 여사건의 대상을 고친다.

const ADJ_HEAD =
  "어른 $@$명과 어린이 $@$명이 한 줄로 서서 사진을 찍으려고 한다.";
const ADJ_GAP_ALL =
  "«어른을 먼저 한 줄로 세우고, 어른과 어른 사이와 양 끝에 어린이를 한 명씩 세운다.»";
const ADJ_FORMS = [
  `${ADJ_HEAD} 어린이끼리 서로 이웃하지 않게 서는 경우의 수를 한 학생이 다음과 같이 구했다. «어른을 먼저 한 줄로 세우고, 어른과 어른 사이에 어린이를 한 명씩 세운다.» 이 풀이에서 잘못된 점을 밝히고, 어린이끼리 서로 이웃하지 않게 서는 경우의 수를 바르게 구하는 과정을 서술하시오.`,
  `${ADJ_HEAD} 어린이가 모두 이웃하지는 않게, 곧 어린이 전부가 한꺼번에 나란히 서지는 않게 서는 경우의 수를 한 학생이 다음과 같이 구했다. ${ADJ_GAP_ALL} 이 풀이에서 잘못된 점을 밝히고, 어린이가 모두 이웃하지는 않게 서는 경우의 수를 바르게 구하는 과정을 서술하시오.`,
  `${ADJ_HEAD} 양 끝에는 어른이 서고 어린이끼리는 서로 이웃하지 않게 서는 경우의 수를 한 학생이 다음과 같이 구했다. ${ADJ_GAP_ALL} 이 풀이에서 잘못된 점을 밝히고, 이 경우의 수를 바르게 구하는 과정을 서술하시오.`,
] as const;
const ADJ_BRANCH = [
  "서로 이웃하지 않음 — 양 끝을 빠뜨림",
  "모두 이웃하지는 않음 — 일부만 이웃하는 경우를 빠뜨림",
  "양 끝에 어른 — 양 끝을 넣음",
] as const;
/** 공개한 · 늘린 «어린이끼리 이웃하지 않게 서는 사진»의 (어른, 어린이) — 첫째 틀은 같은 셈이라 쓰지 않는다. */
const GAPS_USED = new Set(
  [
    [3, 4],
    [4, 3],
    [3, 2],
    [4, 2],
    [5, 3],
    [6, 2],
  ].map((p) => p.join()),
);
/** 틀의 정답과 풀이(학생)의 값 */
const adjValues = (form: number, a: number, b: number) => {
  const n = a + b;
  const gapAll = fact(a) * P(a + 1, b);
  // 어른 사이(양 끝 뺌)에 어린이가 다 들어가지 않으면 0이다(둘째 틀에만 생긴다).
  const inner = b <= a - 1 ? fact(a) * P(a - 1, b) : 0;
  const block = fact(a + 1) * fact(b);
  const v = [gapAll, fact(n) - block, inner][form]!;
  const student = [inner, gapAll, gapAll][form]!;
  // 흔한 오류를 끝까지 따라 푼 답(채점 줄의 차례)과 풀이의 값
  const finals =
    form === 1
      ? [fact(n) - fact(a + 1), gapAll]
      : [fact(a) * P(a, b), P(form === 0 ? a + 1 : a - 1, b)];
  return { n, v, student, finals, block, gapAll };
};

/**
 * 2026-12-25 검토 HC10302 5: 기준 2 의 만점 문장에 마지막 값까지 들어 있어 마지막 계산만 틀려도 기준 2 · 3 에서 함께
 * 깎였다. 기준 2 의 허용 칸 끝에 이 규칙을 적는다(«선행 오류» 칸은 공용 틀이 쓴다).
 */
const LAST_SLIP =
  "식이 맞고 마지막 계산만 틀리면 이 기준은 만점으로 하고 답의 기준에서만 깎는다.";

function makeAdj(form: number, a: number, b: number): HighCase {
  const { n, v, finals, block, gapAll } = adjValues(form, a, b);
  const last = `따라서 구하는 경우의 수는 $${v}$이다.`;
  const lineAdults = `어른 $${a}$명을 한 줄로 세우는 경우는 $${factEq(a)}$가지이다.`;
  if (form === 1) {
    const T = fact(n);
    // 2026-12-25 검토 HC10302 2: 정확히 두 명만 이웃하는 경우와 아무도 이웃하지 않는 경우(풀이가 센 것)를 더한
    // 바른 풀이도 받는다. 어린이가 셋일 때만 «두 명 묶음과 남은 한 명»으로 갈린다.
    const two = b === 3 ? P(3, 2) * P(a + 1, 2) * fact(a) : 0;
    const direct =
      b === 3
        ? ` 풀이가 빠뜨린 경우, 곧 정확히 두 명만 이웃하는 경우를 바로 세어도 된다. 이웃하는 두 명을 차례로 정하는 $${P(3, 2)}$가지, 이 묶음과 남은 한 명을 $${a + 1}$곳 가운데 두 곳에 세우는 $${P(a + 1, 2)}$가지, 어른을 세우는 $${fact(a)}$가지를 곱하면 $${two}$가지이다.`
        : "";
    const directSum =
      b === 3
        ? ` 정확히 두 명만 이웃하는 $${two}$가지에 풀이가 센 $${gapAll}$가지를 더해 $${two}+${gapAll}=${v}$${ro(v)} 구해도 된다.`
        : "";
    return {
      branch: ADJ_BRANCH[1],
      form,
      slots: [a, b],
      answer: `$${v}$`,
      steps: twoRows(
        `«어린이가 모두 이웃하지는 않음»의 여사건은 «어린이 $${b}$명이 모두 이웃함»이다.`,
        row(
          `풀이처럼 세면 어린이끼리 어느 두 명도 이웃하지 않는 경우만 센다. 구하는 경우에는 어린이 가운데 일부만 이웃하는 경우도 들어가므로, 풀이는 이 경우를 빠뜨린 것이 잘못이다. 빼야 하는 «어린이가 모두 이웃하는» 경우는 어린이 $${b}$명을 한 묶음으로 보아 어른 $${a}$명과 함께 늘어놓는 $${a + 1}!=${fact(a + 1)}$가지에 묶음 안에서 어린이끼리 자리를 바꾸는 $${b}!=${fact(b)}$가지를 곱한 $${fact(a + 1)}\\times ${fact(b)}=${block}$가지이다.`,
          `풀이의 잘못을 밝혔으나 어린이가 모두 이웃하는 경우의 수를 바르게 세지 못했다.`,
          b === 3
            ? startOf(
                `풀이는 어린이 가운데 일부만 이웃하는 경우를 빠뜨렸다. 어린이가 모두 이웃하는 경우는 어린이 $${b}$명이 이어 서는 자리가 왼쪽 끝에서부터 $${a + 1}$가지, 그 자리에 어린이를 늘어놓는 $${fact(b)}$가지, 나머지 자리에 어른을 늘어놓는 $${fact(a)}$가지이므로 $${a + 1}\\times ${fact(b)}\\times ${fact(a)}=${block}$가지이다.${direct}`,
                two,
              )
            : [
                `풀이는 어린이 가운데 일부만 이웃하는 경우를 빠뜨렸다. 어린이가 모두 이웃하는 경우는 어린이 $${b}$명이 이어 서는 자리가 왼쪽 끝에서부터 $${a + 1}$가지, 그 자리에 어린이를 늘어놓는 $${fact(b)}$가지, 나머지 자리에 어른을 늘어놓는 $${fact(a)}$가지이므로 $${a + 1}\\times ${fact(b)}\\times ${fact(a)}=${block}$가지이다.`,
                block,
              ],
          [
            `묶음 안에서 어린이끼리 자리를 바꾸는 경우를 생각하지 않아 모두 이웃하는 경우를 $${a + 1}!=${fact(a + 1)}$가지로 셌다.`,
            fact(a + 1),
          ],
          block,
          finals[0],
        ),
        `모든 경우는 어른과 어린이 $${n}$명이 한 줄로 서는 것이다.`,
        row(
          `모든 경우는 $${factEq(n)}$가지이므로 구하는 경우의 수는 $${T}-${block}=${v}$이다.`,
          `모든 경우를 구했으나 빼는 식을 바르게 세우지 못했다.`,
          [
            `모든 경우를 어린이의 자리부터 정해 $${pT(n, b)}\\times ${a}!=${P(n, b)}\\times ${fact(a)}=${T}$가지로 세어도 구하는 경우의 수는 $${T}-${block}=${v}$이다.${directSum} ${LAST_SLIP}`,
            v,
          ],
          [
            `여사건을 쓰지 않고 풀이대로 어른 사이와 양 끝에 어린이를 세워 $${fact(a)}\\times ${pT(a + 1, b)}=${gapAll}$${ro(gapAll)} 구했다.`,
            gapAll,
          ],
          v,
          finals[1],
        ),
        last,
      ),
    };
  }
  const places = form === 0 ? a + 1 : a - 1;
  const pv = P(places, b);
  return {
    branch: ADJ_BRANCH[form],
    form,
    slots: [a, b],
    answer: `$${v}$`,
    steps: twoRows(
      form === 0
        ? `어른을 먼저 세운 뒤, 어린이가 설 수 있는 곳을 센다.`
        : `양 끝에 어른이 서야 하므로, 어른을 먼저 세운 뒤 어린이가 설 수 있는 곳을 다시 센다.`,
      form === 0
        ? row(
            `어린이가 줄의 맨 앞이나 맨 뒤에 서도 그 옆에는 어른이 서므로 다른 어린이와 이웃하지 않는다. 그러므로 어린이가 설 수 있는 곳은 어른과 어른 사이 $${a - 1}$곳과 양 끝 $2$곳, 모두 $${a + 1}$곳이고, 풀이는 양 끝을 빠뜨린 것이 잘못이다.`,
            `풀이의 잘못을 밝혔으나 어린이가 설 수 있는 곳의 수를 바르게 세지 못했다.`,
            [
              `어른 $${a}$명 저마다의 바로 왼쪽 $${a}$곳과 맨 오른쪽 어른의 바로 오른쪽 $1$곳으로 보아도 어린이가 설 수 있는 곳은 $${a + 1}$곳이므로, 풀이는 맨 앞과 맨 뒤를 빠뜨린 것이 잘못이다.`,
              a + 1,
            ],
            [
              `양 끝 가운데 한쪽만 더해 어린이가 설 수 있는 곳을 $${a}$곳으로 셌다.`,
              a,
            ],
            a + 1,
            finals[0],
          )
        : row(
            `어린이가 줄의 맨 앞이나 맨 뒤에 서면 양 끝에 어른이 선다는 조건에 어긋난다. 그러므로 어린이는 어른과 어른 사이의 $${a - 1}$곳에만 설 수 있고, 풀이는 양 끝까지 넣어 $${a + 1}$곳으로 센 것이 잘못이다.`,
            `풀이의 잘못을 밝혔으나 어린이가 설 수 있는 곳의 수를 바르게 세지 못했다.`,
            [
              `맨 오른쪽 어른을 뺀 어른 $${a - 1}$명 저마다의 바로 오른쪽으로 보아도 어린이가 설 수 있는 곳은 $${a - 1}$곳이므로, 풀이는 양 끝을 넣은 것이 잘못이다.`,
              a - 1,
            ],
            [
              `양 끝 가운데 한쪽만 빼서 어린이가 설 수 있는 곳을 $${a}$곳으로 셌다.`,
              a,
            ],
            a - 1,
            finals[0],
          ),
      lineAdults,
      row(
        `$${places}$곳 가운데 서로 다른 $${b}$곳에 어린이를 한 명씩 세우는 경우는 $${pEq(places, b)}$가지이므로 곱의 법칙에 의하여 $${fact(a)}\\times ${pv}=${v}$이다.`,
        `어른과 어린이를 세우는 경우를 생각했으나 바르게 세지 못했거나 곱의 법칙을 쓰지 않았다.`,
        [
          `어린이를 한 명씩 차례로 세우면 첫째 어린이는 $${places}$곳, 그다음 어린이는 남은 곳 가운데 한 곳에 서므로 $${fallT(places, b)}=${pv}$가지이고, 어른을 세우는 $${fact(a)}$가지와 곱하면 $${v}$이다. ${LAST_SLIP}`,
          v,
        ],
        [
          `어른끼리 자리를 바꾸는 경우를 생각하지 않아 $${pEq(places, b)}$${ro(pv)} 구했다.`,
          pv,
        ],
        v,
        finals[1],
      ),
      last,
    ),
  };
}

const fixAdj = spec({
  key: "fix-not-adjacent-solution",
  format: "서술형",
  difficulty: "응용",
  title: "잘못된 풀이 고치기 — 이웃하지 않게 서기",
  ability: "reasoning",
  plan: "조건의 말(서로 이웃하지 않음 · 양 끝에 어른 · 모두 이웃하지는 않음)로 어린이가 설 수 있는 곳을 다시 정하거나 여사건을 세워, 풀이가 빠뜨리거나 더 넣은 경우를 밝히고 바르게 센다.",
  why: "나머지를 세우고 그 사이와 양 끝에 넣는 방법은 «서로 이웃하지 않음»에만 맞다. 양 끝이 막히면 넣을 곳이 줄고, «모두 이웃하지는 않음»은 일부만 이웃하는 경우까지 들어가 여사건으로 세야 한다.",
  concepts: [4],
  pre: [LINE_UP, PART_LINE, PRODUCT_RULE],
  prompt: ADJ_FORMS,
  args: [],
  more: {
    domain:
      "어른 a · 어린이 b(모두 9명 이하). 첫째 · 셋째 틀은 b ≤ a − 1, 둘째 틀은 3 ≤ b ≤ a + 1",
    when: "풀이의 방법으로 셀 수 있고(넣을 곳이 어린이 수 이상), 둘째 틀은 어린이가 셋 이상이라 «모두 이웃하지는 않음»과 «서로 이웃하지 않음»이 갈린다. 첫째 틀은 공개한 «어린이끼리 이웃하지 않게 서는 사진»의 (a, b)를 쓰지 않고, 첫째 · 셋째 틀은 같은 (a, b)를 함께 쓰지 않는다(서로 맞바꾼 풀이).",
    branch: ADJ_BRANCH.join(" / "),
    load: "아홉 명 이하",
    each: () =>
      spread(
        [
          ...range(3, 7).flatMap((a) =>
            range(2, a - 1)
              .filter((b) => a + b <= 9)
              .flatMap((b) => [
                ...(GAPS_USED.has([a, b].join()) ? [] : [[0, a, b]]),
                [2, a, b],
              ]),
          ),
          ...range(2, 6).flatMap((a) =>
            range(3, a + 1)
              .filter((b) => a + b <= 9)
              .map((b) => [1, a, b]),
          ),
        ],
        "fix-not-adjacent-solution",
      ),
    test: (form, a, b) => {
      const { v, student, finals } = adjValues(
        form as number,
        a as number,
        b as number,
      );
      if ([student, ...finals].includes(v))
        return "흔한 오류의 값이 정답과 같음";
      return rubricFault(
        tryMake(() => makeAdj(form as number, a as number, b as number)),
      );
    },
    twin: (form, a, b) => [
      form === 1 ? `1:${a},${b}` : `gap:${a},${b}`,
      `v:${adjValues(form as number, a as number, b as number).v}`,
    ],
    audit: (form, a, b) =>
      rubricFault(
        tryMake(() => makeAdj(form as number, a as number, b as number)),
      ),
    count: 10,
  },
  make: (form: number, a: number, b: number) => makeAdj(form, a, b),
  check([as, bs], form) {
    fresh();
    const [A, B] = [int(as!), int(bs!)];
    need(A >= 2 && B >= 2 && A + B <= 9, "사람 수가 알맞지 않습니다.");
    // 어른은 0 ~ A-1, 어린이는 A ~ A+B-1. 한 줄을 모두 늘어놓아 조건을 대어 센다.
    const kid = (p: number) => p >= A;
    const all = lines(range(0, A + B - 1));
    const apart = (s: readonly number[]) =>
      s.every((p, i) => i === 0 || !(kid(p) && kid(s[i - 1]!)));
    const together = (s: readonly number[]) => {
      const at = s.flatMap((p, i) => (kid(p) ? [i] : []));
      return at.at(-1)! - at[0]! === B - 1;
    };
    const ok = [
      apart,
      (s: readonly number[]) => !together(s),
      (s: readonly number[]) => apart(s) && !kid(s[0]!) && !kid(s.at(-1)!),
    ][form]!;
    const v = count(all, ok);
    // 첫 채점 줄의 값: 어른 줄에 어린이 한 명을 넣을 수 있는 곳(첫째 · 셋째 틀) · 어린이가 모두 이웃하는 경우(둘째 틀)
    const first =
      form === 1
        ? count(all, together)
        : range(0, A).filter((i) => form === 0 || (i > 0 && i < A)).length;
    return res(v, [first], [v]);
  },
});

/* ── 심화상 객관식: 키 차례가 정해진 줄 ─────────────────────────────── */
// 결정적인 판단: 키가 가장 큰 학생의 한쪽이 키 차례로 서야 하면, 그쪽에 설 학생이 정해지는 순간 차례는 하나로 정해진다.
// 그래서 차례가 자유로운 쪽에 설 학생만 차례로 골라 늘어놓으면 되고(순열의 수), 가장 큰 학생의 자리마다 그 수가 달라
// 자리로 경우를 나누어 더한다. 양쪽이 모두 키 차례(산 모양)이면 큰 학생부터 줄의 왼쪽 끝 · 오른쪽 끝에 붙여 세우는
// 두 갈래의 곱이 되고, 가장 큰 학생이 끝에 서는 줄(모두 한쪽)을 뺀다. 공개한 이웃 · 자리 조건의 유형은 정해진 사람의
// 자리를 먼저 정하고, 여기는 세우는 차례를 바꾸어 센다.

const PEAK_HEAD =
  "키가 서로 다른 학생 $@$명이 한 줄로 설 때, 키가 가장 큰 학생의 왼쪽에 선 학생들은 왼쪽 끝으로 갈수록 키가 작아지고,";
const PEAK_FORMS = [
  // 2026-12-25 검토 HC10302 3: «학생은 … 자리이거나»는 주어와 서술어가 맞지 않아 «자리 또는 그보다 … 자리에»로 쓴다.
  `${PEAK_HEAD} 키가 가장 큰 학생은 오른쪽에서 $@$번째 자리 또는 그보다 오른쪽 자리에 서는 경우의 수는? (단, 키가 가장 큰 학생의 오른쪽에 선 학생들은 키와 상관없이 선다.)`,
  `${PEAK_HEAD} 키가 가장 큰 학생은 왼쪽에서 $@$번째 자리 또는 그보다 왼쪽 자리에 서는 경우의 수는? (단, 키가 가장 큰 학생의 오른쪽에 선 학생들은 키와 상관없이 선다.)`,
  `${PEAK_HEAD} 키가 가장 큰 학생의 오른쪽에 선 학생들은 오른쪽 끝으로 갈수록 키가 작아지며, 키가 가장 큰 학생은 양 끝에 서지 않는 경우의 수는?`,
] as const;
const PEAK_BRANCH = [
  "한쪽만 키 차례 — 오른쪽 자리(오른쪽에 선 학생이 적음)",
  "한쪽만 키 차례 — 왼쪽 자리(오른쪽에 선 학생이 많음)",
  "산 모양 — 두 갈래의 곱에서 끝을 뺌",
] as const;
/** m명에서 j명(lo ≤ j ≤ hi)을 차례로 골라 늘어놓는 수의 합 */
const pSum = (m: number, lo: number, hi: number) =>
  range(lo, hi).reduce((s, j) => s + P(m, j), 0);
/** m명에서 j명을 고르기만 하는 수(차례 없음)의 합 — 흔한 실수의 값에만 쓴다 */
const pickSum = (m: number, lo: number, hi: number) =>
  range(lo, hi).reduce((s, j) => s + P(m, j) / fact(j), 0);
/** 틀의 오른쪽에 선 학생 수의 범위 [lo, hi] */
const peakSpan = (form: number, n: number, k: number) =>
  form === 0 ? [0, k - 1] : [n - k, n - 1];
const peakValue = (form: number, n: number, k: number) => {
  if (form === 2) return 2 ** (n - 1) - 2;
  const [lo, hi] = peakSpan(form, n, k);
  return pSum(n - 1, lo!, hi!);
};
const peakSlips = (form: number, n: number, k: number): [number, string][] => {
  const v = peakValue(form, n, k);
  const m = n - 1;
  if (form === 2) {
    const all = 2 ** m;
    return [
      [
        n - 2,
        `가장 큰 학생이 설 자리만 세어 $${n}-2=${n - 2}$${ro(n - 2)} 구했다.`,
      ],
      [
        2 ** (m - 1),
        `둘째로 큰 학생의 자리를 한 가지로 보아 $2^{${m - 1}}=${2 ** (m - 1)}$${ro(2 ** (m - 1))} 구했다.`,
      ],
      [
        2 * m,
        `학생마다 두 갈래를 곱하지 않고 더해 $2\\times ${m}=${2 * m}$${ro(2 * m)} 구했다.`,
      ],
      [
        2 ** (m - 1) - 2,
        `둘째로 큰 학생의 두 갈래를 빠뜨린 $2^{${m - 1}}$에서 양 끝의 $2$가지를 빼어 $${2 ** (m - 1) - 2}$${ro(2 ** (m - 1) - 2)} 구했다.`,
      ],
      [
        all - 1,
        `양 끝 가운데 한쪽만 빼어 $2^{${m}}-1=${all - 1}$${ro(all - 1)} 구했다.`,
      ],
      [
        all,
        `가장 큰 학생이 양 끝에 서는 경우를 빼지 않아 $2^{${m}}=${all}$${ro(all)} 구했다.`,
      ],
      [
        (n - 2) * 2 ** (m - 1),
        `가장 큰 학생의 자리 $${n - 2}$가지에 나머지 $${m - 1}$명의 두 갈래를 곱해 $${n - 2}\\times 2^{${m - 1}}=${(n - 2) * 2 ** (m - 1)}$${ro((n - 2) * 2 ** (m - 1))} 구했다.`,
      ],
      [
        2 ** n - 2,
        `가장 큰 학생도 두 갈래로 보아 $2^{${n}}-2=${2 ** n - 2}$${ro(2 ** n - 2)} 구했다.`,
      ],
    ];
  }
  const [lo, hi] = peakSpan(form, n, k) as [number, number];
  const side = form === 0 ? "오른쪽" : "왼쪽";
  const one = form === 0 ? P(m, k - 1) : P(m, n - k);
  const fewer = form === 0 ? pSum(m, 0, k - 2) : pSum(m, n - k + 1, m);
  const more = form === 0 ? pSum(m, 0, k) : pSum(m, n - k - 1, m);
  const flip = form === 0 ? pSum(m, n - k, m) : pSum(m, 0, k - 1);
  const end = form === 0 ? v - 1 : v - fact(m);
  const small: [number, string][] = [
    [
      one,
      `가장 큰 학생이 ${side}에서 $${k}$번째 자리에 서는 경우만 세어 $${pEq(m, form === 0 ? k - 1 : n - k)}$${ro(one)} 구했다.`,
    ],
    [
      fewer,
      `${side}에서 $${k}$번째 자리를 빠뜨리고 그보다 ${side}의 자리만 세어 $${fewer}$${ro(fewer)} 구했다.`,
    ],
    [
      end,
      `가장 큰 학생이 ${side} 끝에 서는 경우를 빠뜨려 $${v}-${v - end}=${end}$${ro(end)} 구했다.`,
    ],
    [
      pickSum(m, lo, hi),
      `오른쪽에 선 학생들도 오른쪽 끝으로 갈수록 키가 작아진다고 보아 $${pickSum(m, lo, hi)}$${ro(pickSum(m, lo, hi))} 구했다.`,
    ],
  ];
  const large: [number, string][] = [
    [
      k * fact(m),
      `왼쪽에 선 학생들의 차례를 생각하지 않아 자리마다 $${m}!$가지로 보고 $${k}\\times ${fact(m)}=${k * fact(m)}$${ro(k * fact(m))} 구했다.`,
    ],
    [
      more,
      `${side}에서 $${k + 1}$번째 자리까지 넣어 $${more}$${ro(more)} 구했다.`,
    ],
    [
      flip,
      `왼쪽과 오른쪽을 바꾸어 왼쪽에 선 학생을 차례로 골라 늘어놓아 $${flip}$${ro(flip)} 구했다.`,
    ],
    [fact(n), `조건을 생각하지 않고 $${factEq(n)}$${ro(fact(n))} 구했다.`],
  ];
  return [...small, ...large];
};

function makePeak(form: number, n: number, k: number, at: At): HighCase {
  const v = peakValue(form, n, k);
  const m = n - 1;
  const slips = peakSlips(form, n, k);
  need(!slips.some(([w]) => w === v), "흔한 실수의 값이 정답과 같습니다.");
  if (form === 2) {
    return {
      branch: PEAK_BRANCH[2],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: [
        `키가 큰 학생부터 차례로 세운다고 생각한다. 가장 큰 학생을 먼저 세우고, 그다음으로 큰 학생부터는 이미 선 줄의 왼쪽 끝이나 오른쪽 끝에 붙여 세우면 양쪽 모두 끝으로 갈수록 키가 작아진다. 거꾸로 조건에 맞는 줄에서는 키가 가장 작은 학생이 늘 왼쪽 끝이나 오른쪽 끝에 있다. 작은 학생부터 한 명씩 빼도 남은 줄이 조건에 맞으므로, 조건에 맞는 줄은 모두 이렇게 한 가지로 만들어진다.`,
        `가장 큰 학생을 뺀 $${m}$명이 저마다 왼쪽 끝과 오른쪽 끝의 $2$가지이므로 곱의 법칙에 의하여 $2^{${m}}=${2 ** m}$가지이다.`,
        `이 가운데 가장 큰 학생이 양 끝에 서는 경우는 나머지 학생이 모두 오른쪽에 서거나 모두 왼쪽에 서는 $2$가지이다.`,
        `따라서 구하는 경우의 수는 $${2 ** m}-2=${v}$이다.`,
      ],
      wrong: placed(v, slips, at),
    };
  }
  const [lo, hi] = peakSpan(form, n, k) as [number, number];
  const terms = range(lo, hi);
  return {
    branch: PEAK_BRANCH[form],
    form,
    slots: [n, k],
    answer: `$${v}$`,
    steps: [
      `가장 큰 학생의 오른쪽에 $j$명이 서면, 그 $j$자리에 설 학생을 나머지 $${m}$명 가운데에서 차례로 골라 늘어놓는 경우는 $${pT(m, "j")}$가지이다. 남은 학생은 모두 왼쪽에 서고, 왼쪽 끝으로 갈수록 키가 작아져야 하므로 서는 차례는 한 가지로 정해진다.`,
      form === 0
        ? `가장 큰 학생이 오른쪽에서 $${k}$번째 자리 또는 그보다 오른쪽 자리에 서면, 그 오른쪽에 선 학생은 $0$명부터 $${k - 1}$명까지이다.`
        : `가장 큰 학생이 왼쪽에서 $${k}$번째 자리 또는 그보다 왼쪽 자리에 서면, 그 왼쪽에 선 학생은 $0$명부터 $${k - 1}$명까지이므로 오른쪽에 선 학생은 $${lo}$명부터 $${hi}$명까지이다.`,
      `그러므로 구하는 경우의 수는 $${terms.map((j) => pT(m, j)).join("+")}=${terms.map((j) => P(m, j)).join("+")}=${v}$이다.`,
    ],
    wrong: placed(v, slips, at),
  };
}

const peak = spec({
  key: "height-ordered-side-lineup",
  format: "객관식",
  difficulty: "심화상",
  title: "키 차례가 정해진 쪽이 있는 줄 세우기",
  ability: "reasoning",
  plan: "키 차례로 서야 하는 쪽은 설 학생만 정하면 차례가 하나로 정해지므로, 차례가 자유로운 쪽에 설 학생을 순열로 골라 늘어놓고 가장 큰 학생의 자리로 경우를 나누어 더한다. 양쪽이 모두 키 차례이면 큰 학생부터 양 끝에 붙여 세우는 두 갈래의 곱에서 끝에 서는 줄을 뺀다.",
  why: "한 줄을 왼쪽부터 채우면 키 조건을 셀 수 없다. 세우는 차례를 «차례가 정해진 쪽은 고르기만»으로 바꾸거나 «큰 학생부터 끝에 붙이기»로 바꾸어야 하고, 가장 큰 학생의 자리마다 수가 달라 경우를 나눈다.",
  concepts: [2, 1],
  pre: [LINE_UP, SUM_RULE, PRODUCT_RULE],
  prompt: PEAK_FORMS,
  args: [],
  more: {
    domain:
      "학생 n 5~8. 첫째 · 둘째 틀의 자리 k 3 ~ n − 1(셋째 틀 산 모양은 심화중이라 쓰지 않는다 — 2026-12-25 검토). 여섯 조건을 적어 둔다",
    when: "가장 큰 학생의 자리가 셋 이상이고(경우를 나눔), 흔한 실수의 값이 정답과 같지 않다. 첫째 틀의 (n, k)와 둘째 틀의 (n, n − k)는 서로 여사건이라 함께 쓰지 않는다.",
    branch: PEAK_BRANCH.join(" / "),
    load: "학생 여덟 명 이하(늘어놓는 줄 40320개 이하)",
    // 2026-12-25 검토 HC10302 4: 산 모양(셋째 틀 — 191 · 195 · 198)은 2^(n-1) - 2 하나로 끝나 심화중이 맞다. 한 유형에
    // 난도가 둘일 수 없어 셋을 뺐다. 남는 일곱은 «오른쪽 자리»가 넷이라 갈래 절반 규칙(7 이면 3)에 걸려, 192 와 자리
    // 조건이 같은 193(8명 · 오른쪽에서 5번째)도 뺐다(총괄 승인). 남는 여섯은 처음 고른 그대로(정답 번호까지) 적는다.
    each: () =>
      (
        [
          [1, 8, 4, 2],
          [0, 7, 4, 5],
          [1, 5, 3, 3],
          [0, 5, 3, 4],
          [1, 7, 4, 2],
          [0, 7, 5, 3],
        ] as [number, number, number, At][]
      ).map((t) => [...t]),
    test: (form, n, k) =>
      peakSlips(form as number, n as number, k as number).some(
        ([w]) => w === peakValue(form as number, n as number, k as number),
      ) && "흔한 실수의 값이 정답과 같음",
    twin: (form, n, k) => [
      form === 2
        ? `2:${n}`
        : `pos:${n}:${form === 0 ? k : (n as number) - (k as number)}`,
      `v:${peakValue(form as number, n as number, k as number)}`,
    ],
    count: 6,
  },
  make: (form: number, n: number, k: number, at: At) =>
    makePeak(form, n, k, at),
  check(slots, form) {
    fresh();
    const n = int(slots[0]!);
    const k = form === 2 ? 0 : int(slots[1]!);
    need(n >= 4 && n <= 8, "학생 수가 알맞지 않습니다.");
    need(form === 2 || (k >= 2 && k <= n - 1), "자리가 알맞지 않습니다.");
    // 키는 1 ~ n(n이 가장 큼). 한 줄을 모두 늘어놓아 조건을 대어 센다.
    const ok = (s: readonly number[]) => {
      const p = s.indexOf(n);
      const leftUp = range(1, p - 1).every((i) => s[i - 1]! < s[i]!);
      if (!leftUp) return false;
      if (form === 0) return n - p <= k;
      if (form === 1) return p + 1 <= k;
      const rightDown = range(p + 1, n - 2).every((i) => s[i]! > s[i + 1]!);
      return rightDown && p > 0 && p < n - 1;
    };
    return res(count(lines(range(1, n)), ok));
  },
});

export const xk02Fill: readonly HighSpec[] = [ineq, fixAdj, peak].map(guarded);
