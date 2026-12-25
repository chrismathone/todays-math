/**
 * HC10301 경우의 수 — 확장 판의 마지막 채우기(2026-12-25 · task_6035edf3d8b3). 후보 표는
 * `docs/planning/tracks/reports/high-common1-count-fill-20261225.md` §2.
 *
 * 앞의 묶음(`xk01extra.ts` · `xk01more.ts`)과 같은 원칙을 따른다. 유형마다 «결정적인 판단»이 공개한 서른 유형 · 앞의 두 묶음과
 * 다르고, 발문 틀(`form`)을 셋 두어 계산의 길이 · 경우가 갈리게 한다. 한 유형은 열 문항까지.
 *
 * - 합의 법칙 · 곱의 법칙 · 수형도 · 빠짐없이 세기만 쓴다. 순열 · 조합의 기호와 공식, 계승은 쓰지 않는다.
 * - 흔한 실수를 함수로 두어(`slips`) 그 값이 정답과 같은 조건은 고르지 않는다.
 * - 검산(check)은 발문의 수만 읽어 모두 늘어놓고 센다.
 */
import { res } from "../../check";
import {
  lastSound,
  spec,
  type HighCase,
  type HighSpec,
  type Marked,
} from "../../spec";
import { spread } from "../grid";
import { fresh, int, need, range } from "./check";
import { placed, row, rows, type At } from "./kit";
import {
  AND_RULE,
  CASE,
  DIVISORS,
  FACTORIZE,
  MULTIPLE,
  OR_RULE,
  OVERLAP,
  QUAD_FACTOR,
} from "./names";
import { factorize, guarded, powT, rubricFault, shapeOf } from "./xkit";

const tryMake = (f: () => HighCase): HighCase | null => {
  try {
    return f();
  } catch {
    return null;
  }
};

/** 수 뒤의 «으로/로»: 끝자리를 읽은 소리가 받침이면(0 · 3 · 6) «으로», 그 밖은 «로» */
const ro = (v: number) =>
  [0, 3, 6].includes(Math.abs(v) % 10) ? "으로" : "로";
/** 수 뒤의 «이/가»: 끝자리를 읽은 소리에 받침이 없으면(2 · 4 · 5 · 9) «가» */
const iga = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "가" : "이";
/** 수 뒤의 «와/과» */
const wa = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "와" : "과";
/** 수 뒤의 «은/는» */
const eun = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "는" : "은";
/** 수 뒤의 «을/를» */
const eul = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "를" : "을";
const ORDINAL = [
  "첫째",
  "둘째",
  "셋째",
  "넷째",
  "다섯째",
  "여섯째",
  "일곱째",
  "여덟째",
  "아홉째",
  "열째",
];
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
/** 수식 안의 늘어놓기(넷 이하면 모두, 그보다 많으면 앞 셋과 끝) */
const listT = (xs: readonly number[]) =>
  xs.length <= 4
    ? xs.map((x) => `$${x}$`).join(", ")
    : `${xs
        .slice(0, 3)
        .map((x) => `$${x}$`)
        .join(", ")}, $\\cdots$, $${xs.at(-1)}$`;

/* ── 심화중 단답형: 조건에 맞는 수의 개수로 n의 범위 정하기 ──────────────── */
// 결정적인 판단: 조건에 맞는 수는 두 수의 최소공배수마다 같은 개수씩 같은 꼴로 나오므로, 묶음의 수로 k번째 수를 찾는다.
// 개수가 k인 n은 k번째 수 이상, (k+1)번째 수보다 작다 — 최솟값은 k번째 수, 최댓값은 (k+1)번째 수 바로 앞의 수이다.

const BOUND_FORMS = [
  "$1$부터 $n$까지의 자연수 가운데 $@$의 배수도 아니고 $@$의 배수도 아닌 수의 개수가 $@$일 때, 자연수 $n$의 최댓값을 구하시오.",
  "$1$부터 $n$까지의 자연수 가운데 $@$의 배수 또는 $@$의 배수인 수의 개수가 $@$일 때, 자연수 $n$의 최솟값을 구하시오.",
  "$1$부터 $n$까지의 자연수 가운데 $@$의 배수이지만 $@$의 배수는 아닌 수의 개수가 $@$일 때, 자연수 $n$의 최댓값을 구하시오.",
] as const;
const BOUND_BRANCH = [
  "어느 것의 배수도 아님 — 최댓값",
  "어느 하나의 배수 — 최솟값",
  "한쪽의 배수만 — 최댓값",
] as const;
/** 수 x가 틀 form의 조건에 맞는가 */
const boundOk = (form: number, p: number, q: number) => (x: number) =>
  [
    x % p !== 0 && x % q !== 0,
    x % p === 0 || x % q === 0,
    x % p === 0 && x % q !== 0,
  ][form];
/** 한 묶음(1부터 최소공배수까지)에서 조건에 맞는 수 */
const boundBlock = (form: number, p: number, q: number) =>
  range(1, lcm(p, q)).filter(boundOk(form, p, q));
/** 정답(틀 0 · 2는 최댓값, 틀 1은 최솟값) */
const boundValue = (form: number, p: number, q: number, k: number) => {
  const L = lcm(p, q);
  const block = boundBlock(form, p, q);
  const c = block.length;
  const m = Math.floor(k / c);
  const s = k - c * m;
  // k = c m + s (1 ≤ s < c): k번째 수 L m + r_s, (k+1)번째 수 L m + r_{s+1}
  return form === 1 ? L * m + block[s - 1]! : L * m + block[s]! - 1;
};
/**
 * 흔한 실수의 값: 최솟값과 최댓값을 바꿔 답함 · 다 찬 묶음의 끝(L m)이나 다음 묶음의 끝(L(m+1))을 답함 ·
 * 최소공배수 대신 두 수의 곱을 묶음으로 봄(서로소가 아닐 때).
 */
const boundSlips = (form: number, p: number, q: number, k: number) => {
  const L = lcm(p, q);
  const block = boundBlock(form, p, q);
  const c = block.length;
  const m = Math.floor(k / c);
  const s = k - c * m;
  const other = form === 1 ? L * m + block[s]! - 1 : L * m + block[s - 1]!;
  const out = [other, L * m, L * (m + 1)];
  if (L !== p * q) {
    const wrong = range(1, p * q).filter(boundOk(form, p, q)).length;
    out.push(Math.round((k * p * q) / wrong));
  }
  return out;
};

function makeBound(form: number, p: number, q: number, k: number): HighCase {
  const L = lcm(p, q);
  const block = boundBlock(form, p, q);
  const c = block.length;
  const m = Math.floor(k / c);
  const s = k - c * m;
  need(m >= 1 && s >= 1, "k가 묶음의 개수로 나누어떨어지지 않아야 합니다.");
  const v = boundValue(form, p, q, k);
  const lo = L * m + block[s - 1]!;
  const hi = L * m + block[s]! - 1;
  const cm =
    L === p * q
      ? `$${p}$${wa(p)} $${q}$의 최소공배수는 $${L}$`
      : `$${p}$${wa(p)} $${q}$의 최소공배수는 $${p}\\times ${q}$${iga(q)} 아니라 $${L}$`;
  const what = [
    `$${p}$의 배수도 아니고 $${q}$의 배수도 아닌 수`,
    `$${p}$의 배수 또는 $${q}$의 배수인 수`,
    `$${p}$의 배수이지만 $${q}$의 배수는 아닌 수`,
  ][form];
  const howMany = [
    `$${L}-${L / p}-${L / q}+1=${c}$`,
    `$${L / p}+${L / q}-1=${c}$`,
    `$${L / p}-1=${c}$`,
  ][form];
  const firstOnes = block.slice(0, s + 1);
  const ask = form === 1 ? "최솟값" : "최댓값";
  return {
    branch: BOUND_BRANCH[form],
    form,
    slots: [p, q, k],
    answer: `$${v}$`,
    steps: [
      `${cm}이다. 어떤 수가 $${p}$의 배수인지, $${q}$의 배수인지는 그 수를 $${L}$${ro(L)} 나눈 나머지로 정해지므로 ${what}는 $${L}$마다 같은 꼴로 되풀이된다.`,
      // 2026-12-25 검토 4: 바로 뒤에서 쓰는 수가 «…»에 가리지 않게, 넷보다 많으면 한 묶음을 모두 적는다.
      firstOnes.length > 4
        ? `$1$부터 $${L}$까지에서 ${what}는 ${howMany}개이고, 작은 것부터 ${block.map((x) => `$${x}$`).join(", ")}이다.`
        : `$1$부터 $${L}$까지에서 ${what}는 ${howMany}개이고, 작은 것부터 ${listT(firstOnes)}${s + 1 < c ? ", $\\cdots$" : ""}이다.`,
      `$${k}=${c}\\times ${m}+${s}$이므로 $1$부터 $${L * m}$까지에 $${c * m}$개가 있다. $${k}$번째 수는 $${L * m}$ 다음 묶음의 ${ORDINAL[s - 1] ?? `$${s}$번째`} 수인 $${L * m}+${block[s - 1]}=${lo}$이고, $${k + 1}$번째 수는 $${L * m}+${block[s]}=${hi + 1}$이다.`,
      `그러므로 개수가 $${k}$${iga(k)} 되는 $n$은 $${lo}$ 이상 $${hi + 1}$보다 작은 자연수이다.`,
      `따라서 $n$의 ${ask}은 $${v}$이다.`,
    ],
  };
}

const bound = spec({
  key: "count-to-n-by-periodic-multiples",
  format: "단답형",
  difficulty: "심화중",
  title: "조건에 맞는 수의 개수로 정하는 n의 최댓값 · 최솟값",
  ability: "reasoning",
  plan: "조건에 맞는 수가 두 수의 최소공배수마다 같은 꼴로 되풀이됨을 보고 한 묶음에서 그 개수를 센 뒤, 묶음의 수와 나머지로 k번째 수와 (k+1)번째 수를 찾아 n의 범위를 정한다.",
  why: "n을 주고 세는 것과 달리, 개수가 k로 같은 n이 여럿이다 — 최솟값은 k번째 수이고 최댓값은 (k+1)번째 수의 바로 앞이다. 다 찬 묶음의 끝을 답하면 틀린다.",
  concepts: [1],
  pre: [MULTIPLE, OR_RULE, OVERLAP],
  prompt: BOUND_FORMS,
  args: [],
  more: {
    domain:
      "두 수 p, q는 2~9에서 한쪽이 다른 쪽의 배수가 아니고 최소공배수가 30 이하, 개수 k는 정답이 60~400이 되는 것",
    when: "k가 한 묶음의 개수로 나누어떨어지지 않는다(나누어떨어지면 다 찬 묶음의 끝이 답과 같아진다). 흔한 실수(최솟값과 최댓값을 바꿈 · 묶음의 끝 · 두 수의 곱을 묶음으로 봄)의 값이 정답과 다르다.",
    branch:
      "어느 것의 배수도 아님 — 최댓값 / 어느 하나의 배수 — 최솟값 / 한쪽의 배수만 — 최댓값",
    load: "n이 400 이하",
    each: () => {
      const pairs = range(2, 9).flatMap((p) =>
        range(2, 9).map((q) => [p, q] as const),
      );
      const out: number[][] = [];
      for (const form of [0, 1, 2])
        for (const [p, q] of pairs) {
          if (p % q === 0 || q % p === 0 || lcm(p, q) > 30) continue;
          if (form !== 2 && p > q) continue;
          const c = boundBlock(form, p, q).length;
          for (let k = c + 1; k <= 200; k++) {
            if (k % c === 0) continue;
            const v = boundValue(form, p, q, k);
            if (v >= 60 && v <= 400) out.push([form, p, q, k]);
          }
        }
      return spread(out, "count-to-n-by-periodic-multiples");
    },
    test: (form, p, q, k) =>
      boundSlips(form, p, q, k).includes(boundValue(form, p, q, k)) &&
      "흔한 실수의 값이 정답과 같음",
    // 두 수를 맞바꾼 것(틀 0 · 1)과 묶음의 꼴이 같은 것은 같은 문항이다. 정답이 같은 문항은 하나만.
    // 묶음 안의 자리를 최소공배수로 나눈 꼴이 같으면(예: «2의 배수이지만 3의 배수는 아님»과 «4의 배수이지만 6의 배수는
    // 아님») 배수로 늘인 같은 문항이다.
    // 같은 틀에서 두 수가 같고 개수만 다른 것은 수만 바꾼 것이라 틀마다 두 수 한 벌에 하나만 둔다.
    twin: (form, p, q, k) => [
      `${form},${form === 2 ? `${p},${q}` : [p, q].sort((a, b) => a - b).join(",")}`,
      `${form},${form === 2 ? `${p},${q}` : [p, q].sort((a, b) => a - b).join(",")},${k}`,
      `shape:${form},${k},${boundBlock(form, p, q)
        .map((b) => (b / lcm(p, q)).toFixed(6))
        .join(".")}`,
      `v:${boundValue(form, p, q, k)}`,
    ],
    count: 10,
  },
  make: (form: number, p: number, q: number, k: number) =>
    makeBound(form, p, q, k),
  check([ps, qs, ks], form) {
    fresh();
    const [p, q, k] = [ps, qs, ks].map(int);
    need(
      p >= 2 && q >= 2 && k >= 1 && k <= 400,
      "발문의 수가 알맞지 않습니다.",
    );
    const ok = boundOk(form, p, q);
    // n을 1부터 늘리며 개수를 센다.
    const hits: number[] = [];
    let c = 0;
    for (let n = 1; n <= 2000; n++) {
      if (ok(n)) c++;
      if (c === k) hits.push(n);
      if (c > k) break;
    }
    need(hits.length > 0, "개수가 k가 되는 n이 없습니다.");
    const v = form === 1 ? hits[0]! : hits.at(-1)!;
    return res(v, [hits[0]!, hits.at(-1)! + 1]);
  },
});

/* ── 심화중 객관식: (1+i)^a (1-i)^b 가 실수 · 순허수 · 음의 실수가 되는 순서쌍 ★복소수 ─────────── */
// 결정적인 판단: (1+i)(1-i) = 2 로 짝을 지우면 a ≥ b 일 때 2^b (1+i)^{a-b}, a < b 일 때 2^a (1-i)^{b-a} 가 되어 a와 b의 차만
// 남는다. (1±i)^2 = ±2i 이므로 차가 4의 배수이면 실수, 4로 나눈 나머지가 2이면 순허수이고, (1±i)^4 = -4 · (1±i)^8 = 16 이므로
// 음의 실수는 차를 8로 나눈 나머지가 4일 때이다. 차가 0인 순서쌍은 n개, 차가 d(≥ 1)인 순서쌍은 a > b와 a < b로 2(n-d)개이다.

/** 복소수 단원 — 허수단위의 거듭제곱(HC10201) · 순허수 */
const I_POWER = "h1-02-04-c2";
const PURE_IMAG = "h1-02-01-c4";

const CPX_HEAD =
  "$1$부터 $@$까지의 자연수가 하나씩 적힌 공이 들어 있는 주머니에서 공 한 개를 꺼내 수를 확인하고 다시 넣은 뒤 공 한 개를 다시 꺼낸다. 처음 꺼낸 공에 적힌 수를 $a$, 나중에 꺼낸 공에 적힌 수를 $b$라 할 때,";
const CPX_FORMS = [
  `${CPX_HEAD} $(1+i)^{a}(1-i)^{b}$가 실수가 되는 순서쌍 $(a, b)$의 개수는? (단, $i=\\sqrt{-1}$)`,
  `${CPX_HEAD} $(1+i)^{a}(1-i)^{b}$가 순허수가 되는 순서쌍 $(a, b)$의 개수는? (단, $i=\\sqrt{-1}$)`,
  `${CPX_HEAD} $(1+i)^{a}(1-i)^{b}$가 음의 실수가 되는 순서쌍 $(a, b)$의 개수는? (단, $i=\\sqrt{-1}$)`,
] as const;
const CPX_BRANCH = [
  "실수 — 차가 4의 배수",
  "순허수 — 차를 4로 나눈 나머지가 2",
  "음의 실수 — 차를 8로 나눈 나머지가 4",
] as const;
/** 차 d(0 이상)가 틀의 조건에 맞는가 */
const cpxOk = (form: number) => (d: number) =>
  [d % 4 === 0, d % 4 === 2, d % 8 === 4][form];
/** 차가 d인 순서쌍의 수 */
const pairsAt = (n: number, d: number) => (d === 0 ? n : 2 * (n - d));
const diffs = (n: number, ok: (d: number) => boolean) =>
  range(0, n - 1).filter(ok);
const pairCount = (n: number, ok: (d: number) => boolean) =>
  diffs(n, ok).reduce((s, d) => s + pairsAt(n, d), 0);
const cpxValue = (form: number, n: number) => pairCount(n, cpxOk(form));
/** a + b 의 나머지로 센 수((1-i)를 (1+i)로 잘못 봄) */
const sumCount = (n: number, ok: (d: number) => boolean) => {
  let c = 0;
  for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) if (ok(a + b)) c++;
  return c;
};

function makeCpx(form: number, n: number, at: At): HighCase {
  const ok = cpxOk(form);
  const ds = diffs(n, ok);
  const v = cpxValue(form, n);
  need(ds.length >= 2, "차가 둘 이상이어야 합니다.");
  // 2026-12-25 검토 1: (1-i)를 (1+i)로 잘못 보아 a+b로 센 값, 조건을 바꿔(실수 ↔ 순허수, 음의 실수 ↔ 양의 실수) 센
  // 값이 정답과 같으면 틀린 방법으로도 정답이 나온다. 그런 조건은 쓰지 않는다.
  const swapped = [
    cpxValue(1, n),
    cpxValue(0, n),
    pairCount(n, (d) => d % 8 === 0),
  ][form];
  need(
    sumCount(n, ok) !== v && swapped !== v,
    "틀린 방법으로 센 값이 정답과 같습니다.",
  );
  const terms = ds.map((d) => (d === 0 ? `${n}` : `2\\times ${n - d}`));
  const sumLine =
    ds.length === 1 ? `$${terms[0]}=${v}$` : `$${terms.join("+")}=${v}$`;
  const which = [
    "차가 $4$의 배수",
    "차를 $4$로 나눈 나머지가 $2$",
    "차를 $8$로 나눈 나머지가 $4$",
  ][form];
  const whichSum = [
    "$a+b$가 $4$의 배수",
    "$a+b$를 $4$로 나눈 나머지가 $2$",
    "$a+b$를 $8$로 나눈 나머지가 $4$",
  ][form];
  const listD = ds.map((d) => `$${d}$`).join(", ");
  // 2026-12-25 검토 2: k가 홀수이면 실수도 순허수도 아닌 까닭을 쓴다(결론만 있었다).
  const why =
    "$k$가 짝수이면 $(1+i)^{k}=(2i)^{\\frac{k}{2}}$이므로 $k$가 $4$의 배수일 때 실수, $4$로 나눈 나머지가 $2$일 때 순허수이다. $k$가 홀수이면 $(1+i)^{k}$은 $0$이 아닌 실수 또는 순허수에 $1+i$를 곱한 수이므로 실수부분과 허수부분이 모두 $0$이 아니다. $(1-i)^{k}$도 같다.";
  const law = [
    `$(1+i)^{2}=2i$, $(1-i)^{2}=-2i$이므로 $(1+i)^{4}=(1-i)^{4}=-4$이다. ${why}`,
    `$(1+i)^{2}=2i$, $(1-i)^{2}=-2i$이므로 $(1+i)^{4}=(1-i)^{4}=-4$이다. ${why}`,
    `$(1+i)^{2}=2i$, $(1-i)^{2}=-2i$이므로 $(1+i)^{4}=(1-i)^{4}=-4$이다. ${why} 또 $(1+i)^{8}=(1-i)^{8}=16$이므로 $k$가 $4$의 배수일 때 $k$를 $8$로 나눈 나머지가 $4$이면 음수, $0$이면 양수이다.`,
  ][form];
  const zero = ds.includes(0) ? `차가 $0$이면 순서쌍은 $${n}$개이고, ` : "";
  const steps = [
    `$(1+i)(1-i)=1-i^{2}=2$이므로 $a\\ge b$이면 $(1+i)^{a}(1-i)^{b}=2^{b}(1+i)^{a-b}$이고, $a<b$이면 $(1+i)^{a}(1-i)^{b}=2^{a}(1-i)^{b-a}$이다. $2^{a}$, $2^{b}$는 양의 실수이므로 $a$와 $b$의 차만 보면 된다.`,
    law,
    `따라서 $a$와 $b$의 ${which}인 경우이고, $1$부터 $${n}$까지에서 그런 차는 ${listD}이다. ${zero}차가 $d$($d\\ge 1$)이면 $a>b$인 것과 $a<b$인 것이 $${n}-d$개씩이다.`,
    `그러므로 구하는 순서쌍의 개수는 ${sumLine}이다.`,
  ];
  const half = ds.reduce((s, d) => s + (d === 0 ? n : n - d), 0);
  const even = pairCount(n, (d) => d % 2 === 0);
  const slips: [number, string][] = [
    [
      half,
      `$a\\ge b$인 경우만 세어 $${ds.map((d) => (d === 0 ? n : n - d)).join("+")}=${half}$${ro(half)} 구했다.`,
    ],
    [
      sumCount(n, ok),
      `$(1-i)$를 $(1+i)$로 잘못 보아 ${whichSum}인 순서쌍을 세어 $${sumCount(n, ok)}$${ro(sumCount(n, ok))} 구했다.`,
    ],
  ];
  if (form === 0) {
    slips.push([
      v - n,
      `차가 $0$인 경우를 빠뜨려 $${v}-${n}=${v - n}$${ro(v - n)} 구했다.`,
    ]);
    slips.push([
      even,
      `$(1+i)^{2}=2i$를 실수로 보아 차가 짝수인 순서쌍을 모두 세어 $${even}$${ro(even)} 구했다.`,
    ]);
    slips.push([
      v + n,
      `차가 $0$인 순서쌍도 $a>b$, $a<b$로 두 번 세어 $${v}+${n}=${v + n}$${ro(v + n)} 구했다.`,
    ]);
    slips.push([
      cpxValue(1, n),
      `실수와 순허수를 바꿔 차를 $4$로 나눈 나머지가 $2$인 순서쌍을 세어 $${cpxValue(1, n)}$${ro(cpxValue(1, n))} 구했다.`,
    ]);
  } else if (form === 1) {
    slips.push([
      even,
      `차가 $0$인 경우까지 차가 짝수인 순서쌍을 모두 세어 $${even}$${ro(even)} 구했다.`,
    ]);
    slips.push([
      cpxValue(0, n),
      `순허수와 실수를 바꿔 차가 $4$의 배수인 순서쌍을 세어 $${cpxValue(0, n)}$${ro(cpxValue(0, n))} 구했다.`,
    ]);
    const odd = pairCount(n, (d) => d % 2 === 1);
    slips.push([
      odd,
      `$(1+i)^{1}=1+i$처럼 차가 홀수이면 순허수가 된다고 보아 차가 홀수인 순서쌍을 세어 $${odd}$${ro(odd)} 구했다.`,
    ]);
    slips.push([
      v + n,
      `차가 $0$일 때의 $1$도 순허수로 보아 $${v}+${n}=${v + n}$${ro(v + n)} 구했다.`,
    ]);
    slips.push([
      2 * (n - 2),
      `$(1+i)^{2}=2i$만 생각하여 차가 $2$인 순서쌍만 세어 $2\\times ${n - 2}=${2 * (n - 2)}$${ro(2 * (n - 2))} 구했다.`,
    ]);
  } else {
    const four = pairCount(n, (d) => d > 0 && d % 4 === 0);
    slips.push([
      four,
      `$(1+i)^{8}$도 음수로 보아 차가 $0$이 아닌 $4$의 배수인 순서쌍을 모두 세어 $${four}$${ro(four)} 구했다.`,
    ]);
    slips.push([
      cpxValue(0, n),
      `양의 실수까지 넣어 차가 $4$의 배수인 순서쌍을 모두 세어 $${cpxValue(0, n)}$${ro(cpxValue(0, n))} 구했다.`,
    ]);
    const pos = pairCount(n, (d) => d % 8 === 0);
    slips.push([
      pos,
      `음의 실수와 양의 실수를 바꿔 차를 $8$로 나눈 나머지가 $0$인 순서쌍을 세어 $${pos}$${ro(pos)} 구했다.`,
    ]);
    slips.push([
      cpxValue(1, n),
      `$(1+i)^{2}=2i$의 $i$를 음수로 보아 차를 $4$로 나눈 나머지가 $2$인 순서쌍을 세어 $${cpxValue(1, n)}$${ro(cpxValue(1, n))} 구했다.`,
    ]);
    slips.push([
      2 * (n - 4),
      `$(1+i)^{4}=-4$만 생각하여 차가 $4$인 순서쌍만 세어 $2\\times ${n - 4}=${2 * (n - 4)}$${ro(2 * (n - 4))} 구했다.`,
    ]);
  }
  // 전체에서 뺀 값은 다른 보기보다 훨씬 커서 다른 실수가 모자랄 때만 쓴다.
  slips.push([
    n * n - v,
    `조건에 맞지 않는 순서쌍을 세어 $${n}^{2}-${v}=${n * n - v}$${ro(n * n - v)} 구했다.`,
  ]);
  return {
    branch: CPX_BRANCH[form],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps,
    wrong: placed(v, slips, at),
  };
}

const cpx = spec({
  key: "complex-power-of-two-draws",
  format: "객관식",
  difficulty: "심화중",
  title: "두 수의 차로 정해지는 복소수의 거듭제곱",
  ability: "reasoning",
  plan: "(1+i)(1-i)=2로 짝을 지워 두 수의 차만 남기고, (1±i)의 거듭제곱이 4마다(부호는 8마다) 되풀이됨으로 차를 가른 뒤, 차마다 순서쌍을 a > b와 a < b로 나누어 센다.",
  why: "a와 b를 따로 보면 셀 수 없고, (1+i)와 (1-i)의 짝을 지워야 차 하나로 줄어든다. 차가 0이 아니면 순서쌍이 두 방향으로 있다.",
  concepts: [1, 2],
  pre: [I_POWER, PURE_IMAG, OR_RULE],
  prompt: CPX_FORMS,
  args: [],
  more: {
    domain:
      "공에 적힌 수의 끝 n은 9~14(음의 실수는 13~20 — 조건에 맞는 차 4 · 12 와 빠지는 차 8 이 함께 있다). 열 조건을 적어 둔다",
    when: "조건에 맞는 차가 둘 이상이다. 음의 실수는 차 8(양의 실수)을 빼야 한다.",
    branch: CPX_BRANCH.join(" / "),
    load: "순서쌍 400개 이하",
    // 2026-12-25 검토 1: 열 문항의 조건을 차례대로 적는다. 145 · 148 · 151 은 처음 고른 그대로(정답 번호까지)이고,
    // 나머지 일곱은 틀린 방법(a+b로 셈 · 조건을 바꿔 셈)으로 정답이 나와 공의 수만 바꿨다(검토.md 의 표 — 다시
    // 늘어놓아 세었다). 차례는 지면 번호 151, 142, 143, …, 150 의 차례이다.
    each: () =>
      (
        [
          [1, 9, 1],
          [0, 13, 2],
          [2, 18, 3],
          [1, 10, 1],
          [0, 10, 5],
          [2, 13, 2],
          [1, 13, 3],
          [0, 9, 4],
          [2, 20, 1],
          [1, 14, 2],
        ] as [number, number, At][]
      ).map((t) => [...t]),
    test: (form, n) =>
      diffs(n as number, cpxOk(form as number)).length < 2 && "차가 하나뿐",
    // 꼴이 다르면 정답이 같아도 다른 문항이다(149 · 150 은 모두 48).
    twin: (form, n) => [
      `${form},${n}`,
      `v:${form}:${cpxValue(form as number, n as number)}`,
    ],
    count: 10,
  },
  make: (form: number, n: number, at: At) => makeCpx(form, n, at),
  check([ns], form) {
    fresh();
    const n = int(ns);
    need(n >= 2 && n <= 20, "수가 알맞지 않습니다.");
    // (1+i)^a (1-i)^b 를 정수 꼴 [실수부분, 허수부분]으로 곱해 센다.
    const mul = ([x, y]: number[], [u, w]: number[]) => [
      x * u - y * w,
      x * w + y * u,
    ];
    const pow = (z: number[], k: number) =>
      range(1, k).reduce((s) => mul(s, z), [1, 0]);
    let c = 0;
    for (let a = 1; a <= n; a++)
      for (let b = 1; b <= n; b++) {
        const [re, im] = mul(pow([1, 1], a), pow([1, -1], b));
        if ([im === 0, re === 0 && im !== 0, im === 0 && re < 0][form]) c++;
      }
    return res(c);
  },
});

/* ── 심화하 단답형: 해의 개수로 n 구하기 ─────────────────────────────── */
// 결정적인 판단: 해의 개수를 한 문자의 값마다 더해 n의 식으로 나타낸다. 그 식이 n의 홀짝에 따라 갈리면(x + 2y = n) 개수가
// 같은 n이 둘이고, 모두 홀수라는 조건은 x = 2a - 1 로 놓아 a + b + c = (n + 3)/2 로 옮겨 센 뒤 n으로 되돌린다.

const SOL_FORMS = [
  "방정식 $x+2y=n$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수가 $@$일 때, 모든 자연수 $n$의 값의 합을 구하시오.",
  "자연수 $x$, $y$, $z$가 모두 홀수이고 $x+y+z=n$을 만족시키는 순서쌍 $(x, y, z)$의 개수가 $@$일 때, 자연수 $n$의 값을 구하시오.",
  "방정식 $x+2y+2z=n$을 만족시키는 자연수 $x$, $y$, $z$의 순서쌍 $(x, y, z)$의 개수가 $@$일 때, 모든 자연수 $n$의 값의 합을 구하시오.",
] as const;
const SOL_BRANCH = [
  "x + 2y = n — 홀짝으로 n이 둘",
  "모두 홀수 — 옮겨 세고 되돌림",
  "x + 2y + 2z = n — 묶어 세고 n이 둘",
] as const;
/** 틀의 n에 대한 해의 개수(앞의 두 문자를 늘어놓고 마지막 문자가 조건에 맞는지 본다) */
const solCount = (form: number, n: number) => {
  let c = 0;
  if (form === 0) for (let y = 1; n - 2 * y >= 1; y++) c++;
  if (form === 1)
    for (let x = 1; x < n; x += 2)
      for (let y = 1; x + y < n; y += 2) if ((n - x - y) % 2 === 1) c++;
  if (form === 2)
    for (let y = 1; 2 * y < n; y++)
      for (let z = 1; n - 2 * y - 2 * z >= 1; z++) c++;
  return c;
};
/** 개수 K가 되는 n들(1 ~ 200) */
const solHits = (form: number, K: number) =>
  range(1, 200).filter((n) => solCount(form, n) === K);
const solValue = (form: number, K: number) =>
  solHits(form, K).reduce((s, n) => s + n, 0);

function makeSol(form: number, K: number): HighCase {
  const hits = solHits(form, K);
  need(
    hits.length === (form === 1 ? 1 : 2),
    "개수가 K가 되는 n이 알맞지 않습니다.",
  );
  const v = solValue(form, K);
  if (form === 0) {
    return {
      branch: SOL_BRANCH[0],
      form,
      slots: [K],
      answer: `$${v}$`,
      steps: [
        `$y$의 값을 정하면 $x=n-2y$이고, $x$가 자연수이려면 $n-2y\\ge 1$이어야 한다. 그러므로 순서쌍의 개수는 $2y\\le n-1$을 만족시키는 자연수 $y$의 개수이다.`,
        `$n$이 홀수이면 $y=1, 2, \\cdots, \\dfrac{n-1}{2}$의 $\\dfrac{n-1}{2}$개이고, $n$이 짝수이면 $y=1, 2, \\cdots, \\dfrac{n-2}{2}$의 $\\dfrac{n-2}{2}$개이다.`,
        `$\\dfrac{n-1}{2}=${K}$에서 $n=${2 * K + 1}$이고, $\\dfrac{n-2}{2}=${K}$에서 $n=${2 * K + 2}$이다.`,
        `따라서 $n$의 값은 $${2 * K + 1}$, $${2 * K + 2}$이고 그 합은 $${2 * K + 1}+${2 * K + 2}=${v}$이다.`,
      ],
    };
  }
  if (form === 1) {
    const n = hits[0]!;
    const s = (n + 3) / 2;
    return {
      branch: SOL_BRANCH[1],
      form,
      slots: [K],
      answer: `$${v}$`,
      steps: [
        `$x=2a-1$, $y=2b-1$, $z=2c-1$($a$, $b$, $c$는 자연수)로 놓으면 $2(a+b+c)-3=n$, 곧 $a+b+c=\\dfrac{n+3}{2}$이다. 그러므로 $n$은 홀수이고, 구하는 순서쌍의 개수는 $a+b+c=\\dfrac{n+3}{2}$를 만족시키는 자연수 $a$, $b$, $c$의 순서쌍의 개수와 같다.`,
        `$s=\\dfrac{n+3}{2}$라 하면 $a$의 값이 $1, 2, \\cdots, s-2$일 때 $b+c=s-a$를 만족시키는 자연수의 순서쌍이 $s-a-1$개씩이므로, 모두 $(s-2)+(s-3)+\\cdots+1=\\dfrac{(s-1)(s-2)}{2}$개이다.`,
        `$\\dfrac{(s-1)(s-2)}{2}=${K}$에서 $s^{2}-3s-${2 * K - 2}=0$, $(s-${s})(s+${s - 3})=0$이고 $s$는 자연수이므로 $s=${s}$이다.`,
        `따라서 $\\dfrac{n+3}{2}=${s}$에서 $n=${n}$이다.`,
      ],
    };
  }
  const S = Math.floor((hits[0]! - 1) / 2);
  return {
    branch: SOL_BRANCH[2],
    form,
    slots: [K],
    answer: `$${v}$`,
    steps: [
      `$t=y+z$라 하면 $x=n-2t$이고, $x$가 자연수이려면 $2t\\le n-1$이어야 한다. $y+z=t$를 만족시키는 자연수의 순서쌍은 $t-1$개이고 $t\\ge 2$이다.`,
      `$\\dfrac{n-1}{2}$ 이하인 가장 큰 자연수를 $m$이라 하면 $t=2, 3, \\cdots, m$이므로 순서쌍의 개수는 $1+2+\\cdots+(m-1)=\\dfrac{m(m-1)}{2}$이다.`,
      `$\\dfrac{m(m-1)}{2}=${K}$에서 $m^{2}-m-${2 * K}=0$, $(m-${S})(m+${S - 1})=0$이고 $m$은 자연수이므로 $m=${S}$이다.`,
      `$\\dfrac{n-1}{2}$ 이하인 가장 큰 자연수가 $${S}$이려면 $${S}\\le \\dfrac{n-1}{2}<${S + 1}$, 곧 $${2 * S + 1}\\le n<${2 * S + 3}$이므로 $n$은 $${2 * S + 1}$ 또는 $${2 * S + 2}$이다.`,
      `따라서 $n$의 값의 합은 $${2 * S + 1}+${2 * S + 2}=${v}$이다.`,
    ],
  };
}

const solN = spec({
  key: "solution-count-to-n",
  format: "단답형",
  difficulty: "심화하",
  title: "방정식의 자연수 해의 개수로 n 구하기",
  ability: "reasoning",
  plan: "한 문자의 값을 정해 나머지의 순서쌍을 세고 합의 법칙으로 더해 해의 개수를 n의 식으로 나타낸 뒤, n의 홀짝으로 갈리는 식을 모두 세워 방정식의 자연수 근을 가린다.",
  why: "n을 주고 세는 것과 달리 식이 n의 홀짝에 따라 달라 개수가 같은 n이 둘일 수 있다. 홀수 조건은 문자를 바꾸어 센 뒤 n으로 되돌려야 한다.",
  concepts: [1],
  pre: [CASE, OR_RULE, QUAD_FACTOR],
  prompt: SOL_FORMS,
  args: [],
  more: {
    domain:
      "둘째 틀은 (n + 3)/2 가 6~14 가 되는 개수, 셋째 틀은 (n - 1)/2 이하인 가장 큰 자연수가 4~13 이 되는 개수(첫째 틀 x + 2y = n 은 심화하에 못 미쳐 쓰지 않는다 — 2026-12-25 검토). 열 조건을 적어 둔다",
    when: "개수가 K인 n이 첫째 · 셋째 틀은 둘, 둘째 틀은 하나이다.",
    branch: SOL_BRANCH.join(" / "),
    load: "n이 200 이하",
    // 2026-12-25 검토 5: x + 2y = n 꼴(104 · 107 · 111 — 개수 16 · 32 · 35)은 홀짝 하나로 끝나 심화하에 못 미친다.
    // 한 유형에 난도가 둘일 수 없어 셋을 미지수가 셋인 꼴로 바꿨다(홀수 셋 개수 66 · x + 2y + 2z 개수 45 · 36 —
    // 다른 문항과 개수 · 답이 겹치지 않는다). 나머지 일곱은 처음 고른 그대로 적어 둔다.
    each: () => [
      [1, 36],
      [2, 6],
      [1, 78],
      [2, 55],
      [1, 15],
      [2, 28],
      [1, 21],
      [1, 66],
      [2, 45],
      [2, 36],
    ],
    // 흔한 실수: n을 하나만 답함(첫째 · 셋째 틀) · 바꾼 문자 s를 n으로 답함(둘째 틀)
    test: (form, K) => {
      const hits = solHits(form as number, K as number);
      if (hits.length !== (form === 1 ? 1 : 2)) return "n이 알맞지 않음";
      const v = solValue(form as number, K as number);
      const slips = form === 1 ? [(hits[0]! + 3) / 2] : hits;
      return slips.includes(v) && "흔한 실수의 값이 정답과 같음";
    },
    twin: (form, K) => [
      `${form},${K}`,
      `v:${solValue(form as number, K as number)}`,
    ],
    count: 10,
  },
  make: (form: number, K: number) => makeSol(form, K),
  check([ks], form) {
    fresh();
    const K = int(ks);
    need(K >= 1 && K <= 200, "개수가 알맞지 않습니다.");
    const hits = range(1, 200).filter((n) => {
      // 발문의 방정식을 그대로 늘어놓아 센다.
      let c = 0;
      for (let x = 1; x < n; x++)
        for (let y = 1; y < n; y++) {
          if (form === 0) {
            if (x + 2 * y === n) c++;
            continue;
          }
          const z = form === 1 ? n - x - y : (n - x - 2 * y) / 2;
          if (!Number.isInteger(z) || z < 1) continue;
          if (form === 1 && (x % 2 === 0 || y % 2 === 0 || z % 2 === 0))
            continue;
          c++;
        }
      return c === K;
    });
    need(hits.length > 0, "개수가 K가 되는 n이 없습니다.");
    return res(
      hits.reduce((s, n) => s + n, 0),
      hits,
    );
  },
});

/* ── 심화하 서술형: 약수의 개수를 잘못 센 풀이 고치기 ─────────────────────── */
// 결정적인 판단: 곱의 법칙은 고른 결과가 모두 다를 때만 개수를 준다. 서로소가 아닌 두 수로 나누어 곱하면 같은 약수가 여러 번
// 나오고, 소인수마다 «하나만 가진 꼴»을 더하면 소인수를 둘 이상 가진 약수가 빠지고 1이 여러 번 들어간다. 배수 조건이 있으면
// 조건에 없는 소인수의 지수는 0이어도 된다. 풀이의 어느 고르기가 빠지거나 겹쳤는지 실제 약수로 밝히고 바르게 다시 센다.

const FIX_FORMS = [
  "$@$의 양의 약수의 개수를 A는 다음과 같이 구했다.\n\n«$@=@\\times @$이고, $@$의 양의 약수는 $@$개, $@$의 양의 약수는 $@$개이다. 따라서 곱의 법칙에 의하여 구하는 개수는 $@\\times @=@$이다.»\n\nA의 풀이에서 잘못된 점을 밝히고, 양의 약수의 개수를 바르게 구하시오.",
  // 2026-12-25 검토 6: 5의 지수가 1뿐이면 «1≤k≤1» 이 아니라 «k=1» 로 쓴다(그 칸은 `kRange`).
  "$@$의 양의 약수 가운데 $@$의 배수인 것의 개수를 A는 다음과 같이 구했다.\n\n«$@=@$, $@=@$이므로 $@$의 양의 약수 가운데 $@$의 배수인 것은 $2^{i}\\times 3^{j}\\times 5^{k}$에서 $@\\le i\\le @$, $@\\le j\\le @$, $@$인 것이다. 따라서 구하는 개수는 $@\\times @\\times @=@$이다.»\n\nA의 풀이에서 잘못된 점을 밝히고, 개수를 바르게 구하시오.",
  "$@$의 양의 약수의 개수를 A는 다음과 같이 구했다.\n\n«$@=@$이므로 $@$의 양의 약수 가운데 $@^{i}$ 꼴인 것은 $@$의 $@$개, $@^{j}$ 꼴인 것은 $@$의 $@$개, $@^{k}$ 꼴인 것은 $@$의 $@$개이다. 따라서 합의 법칙에 의하여 구하는 개수는 $@+@+@=@$이다.»\n\nA의 풀이에서 잘못된 점을 밝히고, 양의 약수의 개수를 바르게 구하시오.",
] as const;
const FIX_BRANCH = [
  "서로소가 아닌 두 수로 나누어 곱함",
  "배수 조건에 없는 소인수의 지수 0을 빠뜨림",
  "곱의 법칙 대신 소인수마다 더함",
] as const;
const FIX_PRIMES = [
  [2, 3, 5],
  [2, 3, 7],
] as const;
const LETTER = ["i", "j", "k"] as const;
/** 양의 약수의 개수 */
const tau = (n: number) => factorize(n).reduce((s, [, e]) => s * (e + 1), 1);
/** 소인수 p의 지수 */
const expOf = (n: number, p: number) =>
  factorize(n).find(([q]) => q === p)?.[1] ?? 0;
/** 공개한 divisors-not-multiple-of-k 와 그 늘린 판의 (N, m) — 이 꼴의 «m의 배수인 약수»는 여사건으로 같은 문항이다 */
const NOT_MULTIPLE_USED = [
  [2160, 12],
  [1260, 6],
  [900, 6],
  [360, 12],
  [720, 6],
  [450, 15],
  [4200, 20],
  [36, 6],
  [1800, 20],
  [8100, 18],
] as const;
/** (N, m)의 꼴: m의 소인수마다 (N의 지수, m의 지수)와 m에 없는 소인수의 지수(크기 차례) */
const multShape = (N: number, m: number) => {
  const f = factorize(N);
  const on = f
    .filter(([p]) => m % p === 0)
    .map(([p, e]) => `${e}/${expOf(m, p)}`)
    .sort();
  const off = f
    .filter(([p]) => m % p !== 0)
    .map(([, e]) => e)
    .sort();
  return `${on.join(",")}|${off.join(",")}`;
};
const USED_SHAPES = new Set(NOT_MULTIPLE_USED.map(([N, m]) => multShape(N, m)));
/** 수식 안의 거듭제곱 늘어놓기 `1, 2, 4, 8` */
const powers = (p: number, e: number) => range(0, e).map((i) => p ** i);
/** 약수의 꼴 `2^{i}\times 3^{j}`(0 ≤ 지수 ≤ e) */
const formOf = (f: readonly (readonly [number, number])[]) =>
  `$${f.map(([p], i) => `${p}^{${LETTER[i]}}`).join("\\times ")}$(${f.map(([, e], i) => `$0\\le ${LETTER[i]}\\le ${e}$`).join(", ")})`;

/** A의 풀이에 적힌 5의 지수의 범위 */
const kRange = (c: number) => (c === 1 ? "k=1" : `1\\le k\\le ${c}`);
/** `kRange`의 글에서 c를 읽는다 */
const readK = (text: string) => {
  if (text === "k=1") return 1;
  const m = /^1\\le k\\le (\d+)$/.exec(text);
  need(m !== null && int(m[1]!) >= 2, "5의 지수의 범위가 알맞지 않습니다.");
  return int(m![1]!);
};
/**
 * 2026-12-25 검토 7: 기준 2 의 만점 문장에 마지막 값까지 들어 있어 마지막 곱셈 하나를 틀리면 기준 2 · 3 에서 함께
 * 깎였다. 기준 2 의 허용 칸 끝에 이 규칙을 적는다(«선행 오류» 칸은 공용 틀이 쓴다).
 */
const LAST_SLIP =
  "곱하는 식이 맞고 마지막 계산만 틀리면 이 기준은 만점으로 하고 답의 기준에서만 깎는다.";
/** 수 뒤의 «나 / 이나» */
const ina = (v: number) => (lastSound(`${v}`) ? "이나" : "나");
type FixArgs = [
  form: number,
  x: number,
  y: number,
  z: number,
  s: number,
  t: number,
];
/** 채점 줄 둘: 첫째 줄(잘못된 점) · 사이(채점하지 않는 줄) · 둘째 줄(바르게 세기). 사이 줄은 첫째 줄 뒤에 놓인다. */
const fixRows = (
  middle: string,
  first: Marked,
  second: Marked,
): (string | Marked)[] => {
  const [a, b] = rows(first, second);
  return [a!, middle, b!];
};
/** 틀마다 A의 값 · 정답 · 흔한 오류의 값 */
function fixValues(
  form: number,
  x: number,
  y: number,
  z: number,
  s: number,
  t: number,
) {
  if (form === 0) {
    const N = x * y;
    const W = tau(x) * tau(y);
    const dg = tau(gcd(x, y));
    return { N, W, v: tau(N), slips: [W - dg, W] };
  }
  if (form === 1) {
    const N = 2 ** x * 3 ** y * 5 ** z;
    const v = (x - s + 1) * (y - t + 1) * (z + 1);
    return {
      N,
      W: (x - s + 1) * (y - t + 1) * z,
      v,
      slips: [(x - s) * (y - t) * (z + 1), tau(N)],
    };
  }
  const [p, q, r] = FIX_PRIMES[s]!;
  const N = p ** x * q ** y * r ** z;
  const v = (x + 1) * (y + 1) * (z + 1);
  return { N, W: x + y + z + 3, v, slips: [x * y * z, v + 2] };
}

function makeFix(...[form, x, y, z, s, t]: FixArgs): HighCase {
  const { N, W, v } = fixValues(form, x, y, z, s, t);
  const f = factorize(N);
  if (form === 0) {
    const [a, b] = [x, y];
    const g = gcd(a, b);
    need(g > 1 && f.length >= 2, "서로소가 아닌 두 수로 나눈 것이어야 합니다.");
    const p = factorize(g)[0]![0];
    const [da, db, dg] = [tau(a), tau(b), tau(g)];
    const A1 = f[0]![0] ** f[0]![1];
    const B1 = N / A1;
    const prod = f.map(([, e]) => `(${e}+1)`).join("\\times ");
    return {
      branch: FIX_BRANCH[0],
      form,
      slots: [N, N, a, b, a, da, b, db, da, db, W],
      answer: `$${v}$`,
      steps: [
        `$${a}$의 약수 하나와 $${b}$의 약수 하나를 골라 곱하면 $${N}$의 약수가 되지만, 곱의 법칙으로 센 수가 약수의 개수가 되려면 서로 다른 고르기에서 언제나 서로 다른 약수가 나와야 한다.`,
        ...fixRows(
          `서로 다른 고르기에서 서로 다른 약수가 나오게 하려면 $${N}$${eul(N)} 소인수분해해 소인수마다 지수를 고르면 된다.`,
          row(
            `$${a}$${wa(a)} $${b}$${eun(b)} 서로소가 아니어서(최대공약수 $${g}$) 서로 다른 고르기에서 같은 약수가 나온다. 예를 들어 $${a}$의 약수 $${p}$${wa(p)} $${b}$의 약수 $1$을 고른 것과 $${a}$의 약수 $1$과 $${b}$의 약수 $${p}$${eul(p)} 고른 것은 모두 $${p}$이므로, A는 같은 약수를 여러 번 세었다.`,
            `같은 약수가 여러 번 세어진다고 했으나, 두 수가 서로소가 아니라는 까닭이나 그런 약수의 예를 밝히지 않았다.`,
            [
              `곱의 법칙으로 약수의 개수를 구하려면 서로소인 두 수로 나누어야 하는데, $${a}$${wa(a)} $${b}$${eun(b)} 공약수 $${p}$${eul(p)} 가져 $${p}$${wa(p)} 같은 약수가 두 번 이상 세어졌다.`,
              "서로소가 아님 · 같은 약수를 여러 번",
            ],
            [
              `곱의 법칙을 쓴 것은 맞고, $${a}$${ina(a)} $${b}$의 양의 약수의 개수를 잘못 세었다고 보았다.`,
              "약수의 개수를 잘못 셈",
            ],
            "서로소가 아님 · 같은 약수를 여러 번",
            W,
          ),
          row(
            `$${N}=${powT(f)}$이므로 $${N}$의 양의 약수는 ${formOf(f)} 꼴이고, 지수를 고르는 방법이 다르면 약수도 다르므로 곱의 법칙에 의하여 $${prod}=${v}$이다.`,
            `소인수분해로 약수의 꼴을 세웠으나 지수의 가짓수를 잘못 셌다.`,
            [
              `$${N}$${eul(N)} 서로소인 두 수 $${A1}$${wa(A1)} $${B1}$의 곱으로 나누면 두 수의 약수를 하나씩 골라 곱한 수가 모두 다르므로 $${tau(A1)}\\times ${tau(B1)}=${v}$이다. ${LAST_SLIP}`,
              v,
            ],
            [
              `같은 약수로 $${a}$${wa(a)} $${b}$의 공약수 $${dg}$개만 한 번씩 빼어 $${W}-${dg}=${W - dg}$${ro(W - dg)} 구했다.`,
              W - dg,
            ],
            v,
            W - dg,
          ),
        ),
        `따라서 $${N}$의 양의 약수의 개수는 $${v}$이다.`,
      ],
    };
  }
  if (form === 1) {
    const [a, b, c] = [x, y, z];
    const m = 2 ** s * 3 ** t;
    need(a > s && b > t && c >= 1, "지수의 범위가 알맞지 않습니다.");
    const fm = factorize(m);
    const E = (a - s) * (b - t) * (c + 1);
    const Q = N / m;
    return {
      branch: FIX_BRANCH[1],
      form,
      slots: [
        N,
        m,
        N,
        powT(f),
        m,
        powT(fm),
        N,
        m,
        s,
        a,
        t,
        b,
        kRange(c),
        a - s + 1,
        b - t + 1,
        c,
        W,
      ],
      answer: `$${v}$`,
      steps: [
        `$${N}$의 양의 약수는 ${formOf(f)} 꼴이다.`,
        ...fixRows(
          `$${m}=${powT(fm)}$이므로 $${m}$의 배수인 약수는 $2$의 지수가 $${s}$ 이상이고 $3$의 지수가 $${t}$ 이상인 약수이다.`,
          row(
            `$${m}$의 배수인지는 $2$와 $3$의 지수로만 정해지므로 $5$의 지수 $k$는 $0$이어도 된다. A는 $k$를 $1$부터 세어 $${m}$처럼 $5$를 소인수로 갖지 않는 약수를 빠뜨렸다.`,
            `빠뜨린 약수가 있다고 했으나 $5$의 지수가 $0$인 약수라는 것을 밝히지 않았다.`,
            [
              `예를 들어 $${m}$${eun(m)} $${N}$의 약수이고 $${m}$의 배수이지만 $5$의 지수가 $0$이어서 A가 센 꼴에 들지 않는다.`,
              "5의 지수 0",
            ],
            [
              `$2$와 $3$의 지수도 $0$부터 세어야 한다고 보았다.`,
              "모든 지수를 0부터",
            ],
            "5의 지수 0",
            tau(N),
          ),
          row(
            `$${m}$의 배수이려면 $${s}\\le i\\le ${a}$, $${t}\\le j\\le ${b}$이고 $0\\le k\\le ${c}$이므로 $i$는 $${a - s + 1}$가지, $j$는 $${b - t + 1}$가지, $k$는 $${c + 1}$가지이다. 지수가 다르면 약수도 다르므로 곱의 법칙에 의하여 구하는 개수는 $${a - s + 1}\\times ${b - t + 1}\\times ${c + 1}=${v}$이다.`,
            `지수의 범위를 바르게 세웠으나 가짓수를 잘못 셌다.`,
            [
              `$${m}$의 배수인 약수는 $${m}\\times d$($d$는 $${Q}=${powT(factorize(Q))}$의 약수)와 하나씩 짝지어지므로, $${Q}$의 양의 약수의 개수 $(${a - s}+1)\\times (${b - t}+1)\\times (${c}+1)=${v}$${wa(v)} 같다. ${LAST_SLIP}`,
              v,
            ],
            [
              `지수의 가짓수를 범위의 끝끼리 빼어 $i$는 $${a - s}$가지, $j$는 $${b - t}$가지로 세어 $${a - s}\\times ${b - t}\\times ${c + 1}=${E}$${ro(E)} 구했다.`,
              E,
            ],
            v,
            E,
          ),
        ),
        `따라서 구하는 개수는 $${v}$이다.`,
      ],
    };
  }
  const [a, b, c] = [x, y, z];
  const [p, q, r] = FIX_PRIMES[s]!;
  const two = a * b + b * c + c * a;
  return {
    branch: FIX_BRANCH[2],
    form,
    slots: [
      N,
      N,
      powT(f),
      N,
      p,
      powers(p, a).join(", "),
      a + 1,
      q,
      powers(q, b).join(", "),
      b + 1,
      r,
      powers(r, c).join(", "),
      c + 1,
      a + 1,
      b + 1,
      c + 1,
      W,
    ],
    answer: `$${v}$`,
    steps: [
      `$${N}$의 양의 약수는 ${formOf(f)} 꼴이다.`,
      ...fixRows(
        `그러므로 약수를 빠짐없이 한 번씩 세려면 세 지수를 함께 골라야 한다.`,
        row(
          `A는 $${p}^{i}$, $${q}^{j}$, $${r}^{k}$ 꼴인 약수만 세어 $${p * q}=${p}\\times ${q}$처럼 소인수를 두 개 이상 갖는 약수를 빠뜨렸고, $1$은 세 묶음에 모두 들어 있어 세 번 세었다.`,
          `빠뜨린 약수와 여러 번 센 약수 가운데 하나만 밝혔다.`,
          [
            // 2026-12-25 검토 3: 합의 법칙을 잘못 쓴 것을 밝힌 답도 받는다(발문은 두 잘못을 모두 쓰라고 하지 않는다).
            `예를 들어 $${p * q}$${eun(p * q)} $${N}$의 약수이지만 A가 센 어느 묶음에도 없고, $1$은 $${p}^{0}$, $${q}^{0}$, $${r}^{0}$으로 세 묶음에서 한 번씩 세어졌다. «약수는 $${p}^{i}$, $${q}^{j}$, $${r}^{k}$을 하나씩 함께 골라 곱한 수이므로 곱의 법칙을 써야 하는데, A는 셋 가운데 하나만 고르는 것으로 보아 합의 법칙을 썼다»고 밝혀도 된다.`,
            "소인수 둘 이상인 약수 · 1을 세 번",
          ],
          [
            `소인수를 두 개 이상 갖는 약수를 빠뜨린 것만 보고, $1$을 세 번 센 것은 놓쳤다.`,
            "빠뜨린 약수만",
          ],
          "소인수 둘 이상인 약수 · 1을 세 번",
          v + 2,
        ),
        row(
          `지수 $i$는 $${a + 1}$가지, $j$는 $${b + 1}$가지, $k$는 $${c + 1}$가지이고 지수가 다르면 약수도 다르므로, 곱의 법칙에 의하여 양의 약수의 개수는 $${a + 1}\\times ${b + 1}\\times ${c + 1}=${v}$이다.`,
          `곱의 법칙을 써야 함은 밝혔으나 지수의 가짓수를 잘못 셌다.`,
          [
            `A의 값에서 세 번 센 $1$을 두 번 빼고, 소인수가 두 개인 약수 $${a}\\times ${b}+${b}\\times ${c}+${c}\\times ${a}=${two}$개와 세 개인 약수 $${a}\\times ${b}\\times ${c}=${a * b * c}$개를 더하면 $${W}-2+${two}+${a * b * c}=${v}$이다. ${LAST_SLIP}`,
            v,
          ],
          [
            `지수를 $1$부터 세어 $${a}\\times ${b}\\times ${c}=${a * b * c}$${ro(a * b * c)} 구했다.`,
            a * b * c,
          ],
          v,
          a * b * c,
        ),
      ),
      `따라서 $${N}$의 양의 약수의 개수는 $${v}$이다.`,
    ],
  };
}

const fixDiv = spec({
  key: "fix-divisor-count",
  format: "서술형",
  difficulty: "심화하",
  title: "약수의 개수를 잘못 센 풀이 고치기",
  ability: "reasoning",
  plan: "주어진 풀이의 고르기가 어떤 약수를 빠뜨리거나 여러 번 세었는지 실제 약수로 밝히고, 소인수분해해 지수를 고르는 곱의 법칙으로 다시 센다.",
  why: "곱의 법칙이 약수의 개수를 주는 것은 고른 결과가 모두 다를 때이다. 서로소가 아닌 두 수로 나누면 겹치고, 소인수마다 더하면 빠지고 겹치며, 배수 조건에 없는 소인수의 지수 0을 놓치면 빠진다.",
  concepts: [4, 2],
  pre: [FACTORIZE, DIVISORS, AND_RULE],
  prompt: FIX_FORMS,
  args: [],
  more: {
    domain:
      "첫째 틀은 서로소가 아닌 두 수 4 ≤ a < b(곱 1500 이하 · 두 수 모두 약수 셋 이상 · 곱의 소인수 둘 이상), 둘째 틀은 N = 2^a 3^b 5^c(a 2~4 · b 2~3 · c 1~2)와 m = 2^s 3^t(s < a · t < b), 셋째 틀은 세 소수 2 · 3 · 5 또는 2 · 3 · 7의 지수 1~4 · 1~3 · 1~2(N 20000 이하)",
    when: "둘째 틀은 공개한 divisors-not-multiple-of-k 의 (N, m)과 꼴이 같은 것(여사건)을 쓰지 않는다. 흔한 오류의 값이 정답과 같은 조건은 쓰지 않는다.",
    branch: FIX_BRANCH.join(" / "),
    load: "약수 180개 이하",
    each: () =>
      spread(
        [
          ...range(4, 30).flatMap((a) =>
            range(a + 1, 60)
              .filter(
                (b) =>
                  a * b <= 1500 &&
                  gcd(a, b) > 1 &&
                  tau(a) >= 3 &&
                  tau(b) >= 3 &&
                  factorize(a * b).length >= 2,
              )
              .map((b): FixArgs => [0, a, b, 0, 0, 0]),
          ),
          ...range(2, 4).flatMap((a) =>
            range(2, 3).flatMap((b) =>
              range(1, 2).flatMap((c) =>
                range(1, a - 1).flatMap((s) =>
                  range(1, b - 1).map((t): FixArgs => [1, a, b, c, s, t]),
                ),
              ),
            ),
          ),
          ...[0, 1].flatMap((pi) =>
            range(1, 4).flatMap((a) =>
              range(1, 3).flatMap((b) =>
                range(1, 2)
                  .filter(
                    (c) =>
                      FIX_PRIMES[pi]![0] ** a *
                        FIX_PRIMES[pi]![1] ** b *
                        FIX_PRIMES[pi]![2] ** c <=
                      20000,
                  )
                  .map((c): FixArgs => [2, a, b, c, pi, 0]),
              ),
            ),
          ),
        ],
        "fix-divisor-count",
      ),
    test: (...args) => {
      const [form, x, y, z, s, t] = args as FixArgs;
      const { N, v, slips } = fixValues(form, x, y, z, s, t);
      if (slips.includes(v)) return "흔한 오류의 값이 정답과 같음";
      if (form === 1 && USED_SHAPES.has(multShape(N, 2 ** s * 3 ** t)))
        return "공개한 배수가 아닌 약수 문항과 꼴이 같음(여사건)";
      // 검토 HC10302 53: 조건을 거꾸로 읽은 수(배수가 아닌 약수)가 정답과 같으면 거꾸로 읽어도 맞는다.
      if (form === 1 && 2 * v === tau(N))
        return "배수가 아닌 약수의 개수가 정답과 같음";
      return rubricFault(tryMake(() => makeFix(...(args as FixArgs))));
    },
    twin: (...args) => {
      const [form, x, y, z, s, t] = args as FixArgs;
      const { N, v } = fixValues(form, x, y, z, s, t);
      // 지수의 꼴이 같으면 소수만 바꾼 것이다.
      return [
        `${form}:${form === 1 ? multShape(N, 2 ** s * 3 ** t) : shapeOf(N)}`,
        `v:${v}`,
      ];
    },
    audit: (...args) =>
      rubricFault(tryMake(() => makeFix(...(args as FixArgs)))),
    count: 10,
  },
  make: (...args: FixArgs) => makeFix(...args),
  check(slots, form) {
    fresh();
    /** `2^{3}\times 3^{2}\times 5`를 [소수, 지수]로 */
    const parse = (text: string) =>
      text.split("\\times ").map((piece) => {
        const m = /^(\d+)(?:\^\{(\d+)\})?$/.exec(piece.trim());
        need(m !== null, "소인수분해의 꼴이 알맞지 않습니다.");
        return [int(m![1]!), m![2] === undefined ? 1 : int(m![2])] as const;
      });
    const valueOf = (pf: readonly (readonly [number, number])[]) =>
      pf.reduce((s, [p, e]) => s * p ** e, 1);
    const isPrime = (p: number) =>
      p >= 2 && range(2, p - 1).every((d) => d * d > p || p % d !== 0);
    const divisors = (n: number) => range(1, n).filter((d) => n % d === 0);
    if (form === 0) {
      const [N, N2, a, b, a2, da, b2, db, da2, db2, W] = slots.map(int);
      need(
        N === N2 &&
          a === a2 &&
          b === b2 &&
          da === da2 &&
          db === db2 &&
          a * b === N,
        "A의 풀이의 수가 서로 맞지 않습니다.",
      );
      need(
        divisors(a).length === da && divisors(b).length === db && da * db === W,
        "A의 계산이 맞지 않습니다.",
      );
      // 채점 줄마다의 중간값: 두 수의 최대공약수 · 바르게 센 개수
      const g = divisors(a)
        .filter((d) => b % d === 0)
        .at(-1)!;
      need(g > 1, "두 수가 서로소입니다.");
      return res(divisors(N).length, [g], [divisors(N).length]);
    }
    if (form === 1) {
      const [Ns, ms, N2s, fN, m2s, fm, N3s, m3s, ...rest] = slots;
      const [N, m] = [int(Ns), int(ms)];
      need(
        int(N2s) === N && int(N3s) === N && int(m2s) === m && int(m3s) === m,
        "A의 풀이의 수가 서로 맞지 않습니다.",
      );
      const pN = parse(fN!);
      const pm = parse(fm!);
      need(
        valueOf(pN) === N &&
          valueOf(pm) === m &&
          pN.every(([p]) => isPrime(p)) &&
          pm.every(([p]) => isPrime(p)),
        "소인수분해가 맞지 않습니다.",
      );
      need(
        pN.map(([p]) => p).join() === "2,3,5" &&
          pm.map(([p]) => p).join() === "2,3",
        "소인수가 알맞지 않습니다.",
      );
      const [s, a, t, b, c, X, Y, Z, W] = rest.map((v, i) =>
        i === 4 ? readK(v as string) : int(v),
      );
      need(
        s === pm[0]![1] &&
          t === pm[1]![1] &&
          a === pN[0]![1] &&
          b === pN[1]![1] &&
          c === pN[2]![1],
        "지수가 맞지 않습니다.",
      );
      need(
        X === a - s + 1 && Y === b - t + 1 && Z === c && X * Y * Z === W,
        "A의 계산이 맞지 않습니다.",
      );
      const good = divisors(N).filter((d) => d % m === 0);
      // A가 빠뜨린 약수 가운데 가장 작은 것(5를 소인수로 갖지 않는 m의 배수)
      const missed = good.find((d) => d % 5 !== 0)!;
      return res(good.length, [missed], [good.length]);
    }
    const [N, N2, fN, N3, ...rest] = slots;
    const n = int(N);
    need(int(N2) === n && int(N3) === n, "A의 풀이의 수가 서로 맞지 않습니다.");
    const pN = parse(fN!);
    need(
      valueOf(pN) === n && pN.length === 3 && pN.every(([p]) => isPrime(p)),
      "소인수분해가 맞지 않습니다.",
    );
    const groups = [0, 1, 2].map((i) => rest.slice(3 * i, 3 * i + 3));
    groups.forEach(([p, list, k], i) => {
      need(int(p!) === pN[i]![0], "소수가 맞지 않습니다.");
      const xs = list!.split(", ").map(int);
      need(
        xs.join() === powers(pN[i]![0], pN[i]![1]).join() &&
          int(k!) === xs.length,
        "A가 늘어놓은 약수가 맞지 않습니다.",
      );
    });
    const [k1, k2, k3, W] = rest.slice(9).map(int);
    need(
      k1 === int(groups[0]![2]!) &&
        k2 === int(groups[1]![2]!) &&
        k3 === int(groups[2]![2]!) &&
        k1 + k2 + k3 === W,
      "A의 계산이 맞지 않습니다.",
    );
    // A가 센 묶음에 없는 가장 작은 약수(소인수를 두 개 갖는 것)
    const listed = new Set(
      groups.flatMap(([, list]) => list!.split(", ").map(int)),
    );
    const missed = divisors(n).find((d) => !listed.has(d))!;
    return res(divisors(n).length, [missed], [divisors(n).length]);
  },
});

export const xk01Fill: readonly HighSpec[] = [bound, cpx, solN, fixDiv].map(
  guarded,
);
