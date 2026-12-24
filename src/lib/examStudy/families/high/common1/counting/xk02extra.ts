/**
 * HC10302 순열 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 서른 유형과 «푸는 판단»이 다른 구조를 칸(난이도 × 형식)마다 하나씩 둔다. `args`는 비우고 `more`로 조건을
 * 고른다. 새 구조는 앞선 조건이 없으므로 갈래마다 둘까지(`pickMore`의 절반 상한)여서 발문 틀(`form`)을 셋 이상 둔다.
 *
 * - 순열의 수 `{}_{n}\mathrm{P}_{r}`, 계승, 합의 법칙 · 곱의 법칙만 쓴다. 조합의 수와 그 기호 · 말, 원순열 · 중복순열 ·
 *   같은 것이 있는 순열은 쓰지 않는다(자리를 고르는 일도 «몇 번째 자리» 하나를 고르는 곱의 법칙으로만 센다).
 * - 객관식 오답은 실제로 잘못 계산한 값이고(`placed`), 그 설명대로 계산하면 그 보기의 값이 나온다. 보기는 전체의
 *   경우의 수를 넘지 않는다.
 * - 서술형 채점 줄의 흔한 오류대로 하면 정답에 이르지 않고 맞는 중간값과도 다르다(`row` · `rowFault`).
 * - 검산(check)은 발문의 수만 읽어 모두 늘어놓고 센다.
 */
import { res } from "../../check";
import { spec, type HighCase, type HighSpec, type Marked } from "../../spec";
import { grid, span, spread } from "../grid";
import { count, fresh, int, kinds, lines, need, range } from "./check";
import { P, fact, factEq, fallT, pEq, pT, placed, prodT, row, rows, sumT, type At } from "./kit";
import { LINE_UP, PART_LINE, PRODUCT_RULE, ROLES, SUM_RULE } from "./names";
import { rowFault, withAt } from "./xkit";

/** 만들 수 없는 조건은 null(검사에서만 쓴다) */
const tryMake = (f: () => HighCase): HighCase | null => {
  try {
    return f();
  } catch {
    return null;
  }
};
/** 없는 순열(r > n)은 0 */
const P0 = (n: number, r: number) => (r > n || n < 0 ? 0 : P(n, r));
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
/** 사람의 자리 */
const at = (p: readonly number[], x: number) => p.indexOf(x);
const next = (p: readonly number[], x: number, y: number) => Math.abs(at(p, x) - at(p, y)) === 1;
/** 학생을 모두 세워 조건에 맞는 줄을 센다. A=0, B=1, C=2, D=3 */
const lineUps = (n: number, ok: (p: readonly number[]) => boolean) => {
  need(n >= 2 && n <= 9, "사람 수가 알맞지 않습니다.");
  return count(lines(range(0, n - 1)), ok);
};
/** 숫자 묶음을 `$(0, 1, 2)$`로 */
const setT = (s: readonly number[]) => `$(${s.join(", ")})$`;

/* ── 기본 객관식: 정해진 자리 ─────────────────────────────────────────── */

const FIX_FORMS = [
  "학생 $@$명이 한 줄로 설 때, 두 학생 A, B가 양 끝에 서는 경우의 수는?",
  "학생 $@$명이 한 줄로 설 때, 학생 A는 맨 앞에 서고 학생 B는 맨 뒤에 서지 않는 경우의 수는?",
  "학생 $@$명이 한 줄로 설 때, 학생 A가 학생 B의 바로 앞에 서는 경우의 수는?",
] as const;
const FIX_BRANCH = ["양 끝에 둘", "맨 앞과 맨 뒤 아님", "바로 앞"] as const;
const fixValue = (form: number, n: number) =>
  [2 * fact(n - 2), (n - 2) * fact(n - 2), fact(n - 1)][form];

function makeFixed(form: number, n: number, pick: At): HighCase {
  const [fn, f1, f2] = [fact(n), fact(n - 1), fact(n - 2)];
  const v = fixValue(form, n);
  const steps = [
    [
      `A, B가 양 끝에 서는 경우는 A가 맨 앞, B가 맨 뒤이거나 B가 맨 앞, A가 맨 뒤인 $2$가지이다.`,
      `가운데 $${n - 2}$자리에 나머지 $${n - 2}$명을 세우는 경우는 $${factEq(n - 2)}$가지이다.`,
      `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $2\\times ${f2}=${v}$이다.`,
    ],
    [
      `A가 맨 앞에 서면 B는 맨 앞과 맨 뒤를 뺀 $${n - 2}$자리 가운데 한 곳에 선다.`,
      `남은 $${n - 2}$명을 남은 $${n - 2}$자리에 세우는 경우는 $${factEq(n - 2)}$가지이다.`,
      `따라서 곱의 법칙에 의하여 구하는 경우의 수는 $${n - 2}\\times ${f2}=${v}$이다.`,
    ],
    [
      `A가 B의 바로 앞에 서려면 A, B가 이 차례로 붙어 있어야 하므로 A, B를 한 묶음으로 본다.`,
      `묶음 안의 차례는 정해져 있으므로 묶음과 나머지 $${n - 2}$명, 모두 $${n - 1}$개를 한 줄로 세우면 된다.`,
      `따라서 구하는 경우의 수는 $${factEq(n - 1)}$이다.`,
    ],
  ][form];
  const slips = [
    [
      [f2, `A와 B가 자리를 바꾸는 경우를 빠뜨려 $${factEq(n - 2)}$로 구했다.`],
      [fn, `조건을 생각하지 않고 $${n}$명을 모두 세워 $${factEq(n)}$으로 구했다.`],
      [2 * f1, `A만 양 끝 가운데 한 곳에 세우고 나머지 $${n - 1}$명을 세워 $2\\times ${f1}=${2 * f1}$로 구했다.`],
      [4 * f2, `양 끝을 고르는 $2$가지와 A, B의 차례 $2$가지를 따로 곱해 $2\\times 2\\times ${f2}=${4 * f2}$로 구했다.`],
      [f1, `A와 B를 한 사람처럼 묶어 $${factEq(n - 1)}$로 구했다.`],
      [n - 1, `A, B가 설 두 자리를 이웃한 두 자리로 보아 그 쌍의 수 $${n - 1}$을 답으로 썼다.`],
      [2, `A, B가 양 끝에 서는 차례 $2$가지만 세고 나머지 학생을 세우는 경우를 곱하지 않았다.`],
      [2 * (n - 2), `가운데 학생들의 차례를 생각하지 않고 A, B의 차례 $2$가지에 가운데 자리의 수 $${n - 2}$를 곱해 $2\\times ${n - 2}=${2 * (n - 2)}$로 구했다.`],
      [2 * fact(n - 3), `가운데 자리를 하나 덜 세어 나머지 $${n - 3}$명만 세워 $2\\times ${fact(n - 3)}=${2 * fact(n - 3)}$로 구했다.`],
    ],
    [
      [f1, `B의 조건을 쓰지 않아 $${factEq(n - 1)}$로 구했다.`],
      [(n - 3) * f2, `A가 맨 앞에 서는 경우에서 B가 양 끝에 서는 경우 $2\\times ${f2}=${2 * f2}$를 빼어 $${f1}-${2 * f2}=${(n - 3) * f2}$로 구했다.`],
      [f2, `B가 맨 뒤에 서는 경우의 수 $${factEq(n - 2)}$를 답으로 썼다.`],
      [(n - 2) * f1, `B가 설 자리 $${n - 2}$가지에 나머지 $${n - 1}$명을 세우는 $${f1}$가지를 곱해 $${n - 2}\\times ${f1}=${(n - 2) * f1}$로 구했다.`],
      [fn - f1, `A가 맨 앞에 서지 않는 경우를 세어 $${fn}-${f1}=${fn - f1}$로 구했다.`],
      [n - 2, `B가 설 자리만 세어 $${n - 2}$를 답으로 썼다.`],
      [(n - 2) * fact(n - 3), `B를 세운 뒤 남은 학생의 수를 하나 적게 세어 $${n - 2}\\times ${fact(n - 3)}=${(n - 2) * fact(n - 3)}$으로 구했다.`],
      [2 * f2, `A가 맨 앞에 서고 B가 맨 뒤에 서는 경우와 그 반대의 경우를 세어 $2\\times ${f2}=${2 * f2}$로 구했다.`],
      [fn, `조건을 생각하지 않고 $${factEq(n)}$으로 구했다.`],
    ],
    [
      [2 * f1, `묶음 안에서 A, B의 차례 $2$가지를 곱해 $2\\times ${f1}=${2 * f1}$로 구했다.`],
      [fn / 2, `A가 B보다 앞에 서기만 하면 된다고 보아 $${fn}\\div 2=${fn / 2}$로 구했다.`],
      [f2, `묶음을 빼고 나머지 $${n - 2}$명만 세워 $${factEq(n - 2)}$로 구했다.`],
      [fn, `조건을 생각하지 않고 $${factEq(n)}$으로 구했다.`],
      [n - 1, `묶음이 설 자리만 세어 $${n - 1}$을 답으로 썼다.`],
      [(n - 2) * f2, `묶음이 설 자리를 $${n - 2}$가지로 잘못 세어 $${n - 2}\\times ${f2}=${(n - 2) * f2}$로 구했다.`],
      [2 * f2, `«바로 앞»을 «양 끝»으로 읽어 A, B가 양 끝에 서는 경우의 수 $2\\times ${f2}=${2 * f2}$를 답으로 썼다.`],
      [fn - f1, `A가 B의 바로 앞에 서지 않는 경우를 세어 $${fn}-${f1}=${fn - f1}$로 구했다.`],
    ],
  ][form] as [number, string][];
  return {
    branch: FIX_BRANCH[form],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps,
    wrong: placed(v, slips, pick, fn),
  };
}

const fixedPlaces = spec({
  key: "people-in-fixed-places",
  format: "객관식",
  difficulty: "기본",
  title: "정해진 자리에 서는 줄 세우기",
  ability: "calculation",
  plan: "조건이 붙은 사람의 자리를 먼저 정하고, 남은 사람을 남은 자리에 세우는 경우를 곱한다.",
  why: "조건이 붙은 사람부터 자리를 정하면 남은 자리의 줄 세우기가 계승 하나로 끝난다.",
  concepts: [3, 4],
  pre: [LINE_UP, PRODUCT_RULE],
  prompt: FIX_FORMS,
  args: [],
  more: {
    domain: "학생 n은 5~8, 발문 틀 셋",
    when: "n이 5 이상이어야 정답보다 작은 실제 잘못의 값이 넷 이상이어서 정답을 어느 번호에나 놓을 수 있다.",
    branch: "양 끝에 둘 / 맨 앞과 맨 뒤 아님 / 바로 앞",
    load: "학생 여덟 명 이하",
    each: () => withAt(spread(grid([0, 1, 2], span(5, 8)), "people-in-fixed-places")),
    twin: (form, n) => [`${form},${n}`, `v:${fixValue(form, n)}`],
    count: 5,
  },
  make: (form: number, n: number, pick: At) => makeFixed(form, n, pick),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 4 && N <= 8, "학생 수가 알맞지 않습니다.");
    const ok = [
      (p: readonly number[]) => (p[0] === 0 && p[N - 1] === 1) || (p[0] === 1 && p[N - 1] === 0),
      (p: readonly number[]) => p[0] === 0 && p[N - 1] !== 1,
      (p: readonly number[]) => at(p, 1) === at(p, 0) + 1,
    ][form];
    return res(lineUps(N, ok));
  },
});

/* ── 기본 단답형: 잇닿은 두 순열의 수 ──────────────────────────────────── */

const RATIO_FORMS = [
  "${}_{n}\\mathrm{P}_{r}=@$, ${}_{n}\\mathrm{P}_{r+1}=@$일 때, $n$의 값을 구하시오. (단, $n$, $r$은 자연수이다.)",
  "${}_{n}\\mathrm{P}_{r}=@$, ${}_{n}\\mathrm{P}_{r+1}=@$일 때, $r$의 값을 구하시오. (단, $n$, $r$은 자연수이다.)",
  "${}_{n}\\mathrm{P}_{r}=@$, ${}_{n-1}\\mathrm{P}_{r-1}=@$일 때, $r$의 값을 구하시오. (단, $n$, $r$은 $2$ 이상의 자연수이다.)",
] as const;
const RATIO_BRANCH = ["다음 순열의 수로 n", "다음 순열의 수로 r", "앞 순열의 수로 r"] as const;

const consecutivePerm = spec({
  key: "consecutive-permutation-numbers",
  format: "단답형",
  difficulty: "기본",
  title: "이웃한 두 순열의 수의 비",
  ability: "understanding",
  plan: "두 순열의 수의 비가 곱해진 한 수임을 써서 n-r 또는 n을 먼저 구하고, 곱하는 수의 개수로 나머지를 구한다.",
  why: "순열의 수를 곱의 꼴로 쓰면 두 수의 비가 바로 드러난다.",
  concepts: [2],
  pre: [PRODUCT_RULE],
  prompt: RATIO_FORMS,
  args: [],
  more: {
    domain: "n은 5~8, r은 2 이상 n-2 이하. 발문 틀 셋",
    when: "주어진 두 수로 n과 r이 하나로 정해진다(검산이 n 8 이하에서 모두 늘어놓아 본다).",
    branch: "다음 순열의 수로 n / 다음 순열의 수로 r / 앞 순열의 수로 r",
    load: "n 8 이하",
    each: () => spread(grid([0, 1, 2], span(5, 8), span(2, 6)), "consecutive-permutation-numbers"),
    test: (form, n, r) => r > n - 2 && "r가 큼",
    // 같은 두 수로 n과 r을 묻는 것은 같은 문항이다. 정답이 같은 것도 고르지 않는다.
    twin: (form, n, r) => [`${form === 2 ? 2 : 0},${n},${r}`, `v:${form === 0 ? n : r}`],
    count: 5,
  },
  make(form: number, n: number, r: number): HighCase {
    need(r >= 2 && r <= n - 2, "r가 알맞지 않습니다.");
    const A = P(n, r);
    const B = form === 2 ? P(n - 1, r - 1) : P(n, r + 1);
    const d = n - r;
    const v = form === 0 ? n : r;
    const steps =
      form === 2
        ? [
            `$${pT("n", "r")}=n\\times ${pT("n-1", "r-1")}$이므로 $n=${A}\\div ${B}=${n}$이다.`,
            `$${pT(n, "r")}=${A}$이고, $${n}$부터 $1$씩 작아지는 자연수를 곱해 가면 $${fallT(n, r)}=${A}$이다.`,
            `곱한 자연수가 $${r}$개이므로 $r=${r}$이다.`,
          ]
        : [
            `$${pT("n", "r+1")}=${pT("n", "r")}\\times (n-r)$이므로 $n-r=${B}\\div ${A}=${d}$이다.`,
            `$${pT("n", "r")}$는 $n$부터 $1$씩 작아지는 자연수 $r$개의 곱이고, 그 가운데 가장 작은 수는 $n-r+1=${d + 1}$이다.`,
            `$${d + 1}$부터 $1$씩 커지는 자연수를 곱해 $${A}$이 되는 것은 $${fallT(n, r)}=${A}$일 때이다.`,
            form === 0 ? `따라서 $n=${n}$이다.` : `곱한 자연수가 $${r}$개이므로 $r=${r}$이다.`,
          ];
    return {
      branch: RATIO_BRANCH[form],
      form,
      slots: [A, B],
      answer: `$${v}$`,
      steps,
    };
  },
  check([a, b], form) {
    fresh();
    const [A, B] = [int(a), int(b)];
    const memo = new Map<string, number>();
    const perm = (n: number, r: number) => {
      const k = `${n},${r}`;
      if (!memo.has(k)) memo.set(k, lines(range(1, n), r).length);
      return memo.get(k)!;
    };
    const hits: [number, number][] = [];
    for (const n of range(2, 8))
      for (const r of range(form === 2 ? 2 : 1, form === 2 ? n : n - 1))
        if (perm(n, r) === A && (form === 2 ? perm(n - 1, r - 1) : perm(n, r + 1)) === B) hits.push([n, r]);
    need(hits.length === 1, "n, r이 하나로 정해지지 않습니다.");
    return res(form === 0 ? hits[0][0] : hits[0][1]);
  },
});

/* ── 기본 서술형: 영문자와 숫자로 만든 비밀번호 ───────────────────────── */

const PASS_HEAD =
  "서로 다른 영문자 $@$개 가운데 서로 다른 $2$개를 골라 차례로 쓰고, 이어서 $0$부터 $9$까지의 숫자 가운데 서로 다른 $@$개를 골라 차례로 써서 비밀번호를 만들려고 한다.";
const PASS_FORMS = [
  `${PASS_HEAD} 만들 수 있는 비밀번호의 개수를 구하고, 그 과정을 서술하시오.`,
  `${PASS_HEAD} 숫자 부분의 첫 자리에 $0$을 쓰지 않을 때, 만들 수 있는 비밀번호의 개수를 구하고, 그 과정을 서술하시오.`,
  `${PASS_HEAD} 숫자 부분의 마지막 자리에 짝수를 쓸 때, 만들 수 있는 비밀번호의 개수를 구하고, 그 과정을 서술하시오.`,
] as const;
const PASS_BRANCH = ["제한 없음", "숫자 첫 자리에 0 없음", "숫자 끝자리 짝수"] as const;
const passDigits = (form: number, m: number) =>
  [P(10, m), 9 * P(9, m - 1), 5 * P(9, m - 1)][form];

function makePassword(form: number, k: number, m: number): HighCase {
  const L = P(k, 2);
  const D = passDigits(form, m);
  const v = L * D;
  const rest = P(9, m - 1);
  const second: Marked = [
    () =>
      row(
        `숫자 부분은 서로 다른 $10$개 가운데 $${m}$개를 택하여 한 줄로 늘어놓으므로 $${pEq(10, m)}$가지이고, 곱의 법칙에 의하여 $${L}\\times ${D}=${v}$이다.`,
        `숫자 부분의 경우의 수를 구했으나 영문자 부분과 곱의 법칙으로 합치지 않았다.`,
        [`숫자 부분을 첫 자리부터 차례로 정하면 $${fallT(10, m)}=${D}$가지이므로 $${L}\\times ${D}=${v}$이다.`, v],
        [
          `같은 숫자를 두 번 쓸 수 있다고 보아 숫자 부분을 $10^{${m}}=${10 ** m}$가지로 세어 $${L}\\times ${10 ** m}=${L * 10 ** m}$으로 구했다.`,
          L * 10 ** m,
        ],
        v,
      ),
    () =>
      row(
        `숫자 부분의 첫 자리는 $0$을 뺀 $9$가지, 나머지 $${m - 1}$자리는 남은 $9$개 가운데 택하여 늘어놓으므로 $${pEq(9, m - 1)}$가지이다. 숫자 부분은 $9\\times ${rest}=${D}$가지이므로 곱의 법칙에 의하여 $${L}\\times ${D}=${v}$이다.`,
        `숫자 부분의 첫 자리에서 $0$을 뺐으나 나머지 자리를 늘어놓는 경우를 바르게 세지 못했다.`,
        [
          `숫자 부분 전체 $${pEq(10, m)}$가지에서 첫 자리가 $0$인 $${rest}$가지를 빼면 $${P(10, m)}-${rest}=${D}$가지이므로 $${L}\\times ${D}=${v}$이다.`,
          v,
        ],
        [`첫 자리에 $0$이 오는 경우를 빼지 않아 $${L}\\times ${P(10, m)}=${L * P(10, m)}$으로 구했다.`, L * P(10, m)],
        v,
      ),
    () =>
      row(
        `숫자 부분의 마지막 자리는 짝수 $0$, $2$, $4$, $6$, $8$의 $5$가지, 나머지 $${m - 1}$자리는 남은 $9$개 가운데 택하여 늘어놓으므로 $${pEq(9, m - 1)}$가지이다. 숫자 부분은 $5\\times ${rest}=${D}$가지이므로 곱의 법칙에 의하여 $${L}\\times ${D}=${v}$이다.`,
        `숫자 부분의 마지막 자리를 짝수로 정했으나 나머지 자리를 늘어놓는 경우를 바르게 세지 못했다.`,
        [
          `마지막 자리가 $0$인 경우 $${rest}$가지와 $0$이 아닌 짝수인 경우 $4\\times ${rest}=${4 * rest}$가지를 더하면 $${rest}+${4 * rest}=${D}$가지이므로 $${L}\\times ${D}=${v}$이다.`,
          v,
        ],
        [`$0$을 짝수로 보지 않아 마지막 자리를 $4$가지로 세어 $${L}\\times ${4 * rest}=${L * 4 * rest}$로 구했다.`, L * 4 * rest],
        v,
      ),
  ][form]();
  return {
    branch: PASS_BRANCH[form],
    form,
    slots: [k, m],
    answer: `$${v}$`,
    steps: twoRows(
      `비밀번호는 영문자 부분과 숫자 부분으로 나뉘고, 두 부분은 따로 정해지므로 각각의 경우의 수를 구해 곱의 법칙을 쓴다.`,
      row(
        `영문자 부분은 서로 다른 $${k}$개 가운데 $2$개를 택하여 한 줄로 늘어놓는 것이므로 $${pEq(k, 2)}$가지이다.`,
        `영문자 부분을 늘어놓는 것으로 보았으나 같은 영문자를 두 번 쓰지 않는다는 조건을 바르게 반영하지 못했다.`,
        [`영문자 부분의 첫째 자리는 $${k}$가지, 둘째 자리는 첫째에 쓴 것을 뺀 $${k - 1}$가지이므로 $${k}\\times ${k - 1}=${L}$가지이다.`, L],
        [`같은 영문자를 두 번 쓸 수 있다고 보아 $${k}\\times ${k}=${k * k}$가지로 셌다.`, k * k],
        L,
      ),
      `영문자 부분을 어떻게 정하든 숫자 부분을 정하는 경우의 수는 같다.`,
      second,
      `따라서 만들 수 있는 비밀번호의 개수는 $${v}$이다.`,
    ),
  };
}

const password = spec({
  key: "password-letters-then-digits",
  format: "서술형",
  difficulty: "기본",
  title: "영문자와 숫자로 만든 비밀번호",
  ability: "understanding",
  plan: "영문자 부분과 숫자 부분을 따로 순열로 세고, 숫자 부분의 조건은 그 자리를 먼저 정해 반영한 뒤 곱의 법칙으로 합친다.",
  why: "두 부분이 따로 정해짐을 알면 순열 둘의 곱이 된다.",
  concepts: [2, 1],
  pre: [PRODUCT_RULE, SUM_RULE],
  prompt: PASS_FORMS,
  args: [],
  more: {
    domain: "영문자 k는 4~8, 숫자 자리 m은 2~4. 발문 틀 셋",
    when: "m이 2 이상이어야 숫자 부분의 조건이 나머지 자리와 갈린다.",
    branch: "제한 없음 / 숫자 첫 자리에 0 없음 / 숫자 끝자리 짝수",
    load: "숫자 자리 넷 이하",
    each: () => spread(grid([0, 1, 2], span(4, 8), span(2, 4)), "password-letters-then-digits"),
    twin: (form, k, m) => [`${form},${k},${m}`, `v:${P(k, 2) * passDigits(form, m)}`],
    audit: (form, k, m) => rowFault(tryMake(() => makePassword(form, k, m))),
    count: 5,
  },
  make: (form: number, k: number, m: number) => makePassword(form, k, m),
  check([k, m], form) {
    fresh();
    const [K, M] = [int(k), int(m)];
    need(K >= 2 && K <= 10 && M >= 1 && M <= 4, "자리 수가 알맞지 않습니다.");
    const letters = lines(range(1, K), 2).length;
    const ok = [
      () => true,
      (d: readonly number[]) => d[0] !== 0,
      (d: readonly number[]) => d[M - 1] % 2 === 0,
    ][form];
    const digits = count(lines(range(0, 9), M), ok);
    return res(letters * digits, [letters], [letters * digits]);
  },
});

/* ── 응용 객관식: 맞바꾸기로 짝짓기 ───────────────────────────────────── */

const SWAP_FORMS = [
  "학생 $@$명이 한 줄로 설 때, 학생 A는 학생 B보다 앞에 서고 학생 C는 학생 D보다 앞에 서는 경우의 수는?",
  "학생 $@$명이 한 줄로 설 때, 학생 A가 두 학생 B, C보다 모두 앞에 서는 경우의 수는?",
  "학생 $@$명이 한 줄로 설 때, 학생 A는 학생 B보다 앞에 서고 A와 B는 이웃하지 않는 경우의 수는?",
] as const;
const SWAP_BRANCH = ["두 쌍의 앞뒤", "세 명 가운데 맨 앞", "앞뒤와 이웃하지 않음"] as const;
const swapValue = (form: number, n: number) =>
  [fact(n) / 4, fact(n) / 3, fact(n) / 2 - fact(n - 1)][form];

function makeSwap(form: number, n: number, pick: At): HighCase {
  const [fn, f1, f2] = [fact(n), fact(n - 1), fact(n - 2)];
  const v = swapValue(form, n);
  const steps = [
    [
      `한 줄에서 A와 B를 맞바꾸거나 C와 D를 맞바꾸면 줄 $4$개가 한 묶음으로 짝지어지고, 묶음마다 A가 B보다 앞이고 C가 D보다 앞인 줄은 하나뿐이다.`,
      `모든 경우는 $${factEq(n)}$가지이다.`,
      `따라서 구하는 경우의 수는 $${fn}\\div 4=${v}$이다.`,
    ],
    [
      `A, B, C가 선 세 자리는 그대로 두고 세 명의 차례만 바꾸면 줄 $3!=6$개가 한 묶음으로 짝지어진다.`,
      `묶음마다 A가 맨 앞인 차례는 A, B, C와 A, C, B의 $2$가지이다.`,
      `모든 경우는 $${factEq(n)}$가지이므로 구하는 경우의 수는 $${fn}\\times 2\\div 6=${v}$이다.`,
    ],
    [
      `A와 B를 맞바꾸면 A가 B보다 앞인 줄과 B가 A보다 앞인 줄이 하나씩 짝지어지므로, A가 B보다 앞인 경우는 모든 경우의 절반인 $${fn}\\div 2=${fn / 2}$가지이다.`,
      `이 가운데 A가 B의 바로 앞에 서는 경우는 A, B를 이 차례로 묶어 $${factEq(n - 1)}$가지이다.`,
      `따라서 구하는 경우의 수는 $${fn / 2}-${f1}=${v}$이다.`,
    ],
  ][form];
  const slips = [
    [
      [fn / 2, `C와 D의 조건을 쓰지 않아 $${fn}\\div 2=${fn / 2}$로 구했다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [(3 * fn) / 4, `조건에 맞지 않는 경우를 세어 $${fn}-${v}=${(3 * fn) / 4}$로 구했다.`],
      [fn / 24, `네 명의 차례가 하나로 정해진다고 보아 $${fn}\\div 24=${fn / 24}$로 구했다.`],
      [f2, `A가 B의 바로 앞, C가 D의 바로 앞에 선다고 보아 두 묶음과 나머지를 세워 $${factEq(n - 2)}$로 구했다.`],
      [f1, `A가 맨 앞에 서는 경우만 세어 $${factEq(n - 1)}$로 구했다.`],
      [4 * f2, `A와 B, C와 D를 저마다 묶고 묶음 안의 차례를 곱해 $2\\times 2\\times ${f2}=${4 * f2}$로 구했다.`],
      [fn / 3, `C와 D의 조건을 «A가 C보다도 앞에 선다»로 읽어 A가 B, C보다 모두 앞인 경우 $${fn}\\times 2\\div 6=${fn / 3}$을 세었다.`],
    ],
    [
      [fn / 2, `C의 조건을 쓰지 않아 A가 B보다 앞에 서는 경우만 세어 $${fn}\\div 2=${fn / 2}$로 구했다.`],
      [(2 * fn) / 3, `A가 B, C 가운데 적어도 한 명보다 앞에 서는 경우를 세어 $${fn}\\times 4\\div 6=${(2 * fn) / 3}$으로 구했다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [fn / 6, `A, B, C의 차례가 하나로 정해진다고 보아 $${fn}\\div 6=${fn / 6}$으로 구했다.`],
      [f1, `A가 맨 앞에 서는 경우만 세어 $${factEq(n - 1)}$로 구했다.`],
      [fn / 4, `A가 B보다 앞에 서는 경우와 C보다 앞에 서는 경우를 저마다 절반으로 보아 $${fn}\\div 2\\div 2=${fn / 4}$로 구했다.`],
      [f2, `A, B, C를 이 차례로 묶어 $${factEq(n - 2)}$로 구했다.`],
      [fn - f1, `«B, C보다 모두 앞»을 «줄의 맨 뒤가 아님»으로 읽어 A가 맨 뒤에 서지 않는 경우 $${fn}-${f1}=${fn - f1}$을 세었다.`],
    ],
    [
      [fn / 2, `이웃하는 경우를 빼지 않아 $${fn}\\div 2=${fn / 2}$로 구했다.`],
      [fn - 2 * f1, `앞뒤 조건을 쓰지 않아 A, B가 이웃하지 않는 경우 $${fn}-${2 * f1}=${fn - 2 * f1}$을 답으로 썼다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [fn / 2 + f1, `이웃하는 경우를 빼지 않고 더해 $${fn / 2}+${f1}=${fn / 2 + f1}$로 구했다.`],
      [fn / 2 - 2 * f1, `A, B가 이웃하는 경우를 두 차례 모두 빼어 $${fn / 2}-${2 * f1}=${fn / 2 - 2 * f1}$로 구했다.`],
      [f1, `A가 B의 바로 앞에 서는 경우의 수 $${factEq(n - 1)}$를 답으로 썼다.`],
      [f2, `A, B를 빼고 나머지 학생만 세워 $${factEq(n - 2)}$로 구했다.`],
      [fn / 4, `A가 B보다 앞인 경우와 이웃하지 않는 경우를 저마다 절반으로 보아 $${fn}\\div 4=${fn / 4}$로 구했다.`],
      [(n - 2) * f2, `A와 B 사이에 꼭 한 명이 서는 경우만 세어 $${n - 2}\\times ${f2}=${(n - 2) * f2}$로 구했다.`],
    ],
  ][form] as [number, string][];
  return {
    branch: SWAP_BRANCH[form],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps,
    wrong: placed(v, slips, pick, fn),
  };
}

const swapPairs = spec({
  key: "order-by-swapping-people",
  format: "객관식",
  difficulty: "응용",
  title: "앞뒤 조건이 있는 줄 세우기",
  ability: "reasoning",
  plan: "조건에 든 사람끼리 자리를 맞바꾸어 줄을 같은 크기의 묶음으로 짝짓고, 묶음마다 조건에 맞는 줄의 수로 전체를 나눈다.",
  why: "맞바꾸기로 짝지으면 줄 세우기 전체가 같은 크기의 묶음으로 나뉜다는 것을 보아야 한다.",
  concepts: [3, 4],
  pre: [LINE_UP, PRODUCT_RULE],
  prompt: SWAP_FORMS,
  args: [],
  more: {
    domain: "학생 n은 5~8, 발문 틀 셋",
    when: "앞뒤 조건에 드는 사람이 모두 있다.",
    branch: "두 쌍의 앞뒤 / 세 명 가운데 맨 앞 / 앞뒤와 이웃하지 않음",
    load: "학생 여덟 명 이하",
    each: () => withAt(spread(grid([0, 1, 2], span(5, 8)), "order-by-swapping-people")),
    twin: (form, n) => [`${form},${n}`, `v:${swapValue(form, n)}`],
    count: 5,
  },
  make: (form: number, n: number, pick: At) => makeSwap(form, n, pick),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 4 && N <= 8, "학생 수가 알맞지 않습니다.");
    const ok = [
      (p: readonly number[]) => at(p, 0) < at(p, 1) && at(p, 2) < at(p, 3),
      (p: readonly number[]) => at(p, 0) < at(p, 1) && at(p, 0) < at(p, 2),
      (p: readonly number[]) => at(p, 0) < at(p, 1) && !next(p, 0, 1),
    ][form];
    return res(lineUps(N, ok));
  },
});

/* ── 응용 단답형: 정해진 숫자가 든 수 ──────────────────────────────────── */

const HOLD_HEAD =
  "$1$부터 $@$까지의 자연수가 하나씩 적힌 카드가 한 장씩 있다. 이 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데";
const HOLD_FORMS = [
  `${HOLD_HEAD} 숫자 $1$이 적힌 카드를 쓴 수의 개수를 구하시오.`,
  `${HOLD_HEAD} 숫자 $1$과 $2$가 적힌 카드를 모두 쓴 수의 개수를 구하시오.`,
  `${HOLD_HEAD} 숫자 $1$이 적힌 카드는 쓰고 $2$가 적힌 카드는 쓰지 않은 수의 개수를 구하시오.`,
] as const;
const HOLD_BRANCH = ["1을 씀", "1과 2를 모두 씀", "1은 쓰고 2는 쓰지 않음"] as const;
const holdValue = (form: number, n: number, r: number) =>
  [P(n, r) - P(n - 1, r), P(n, r) - 2 * P(n - 1, r) + P0(n - 2, r), P(n - 1, r) - P0(n - 2, r)][form];

const holdingDigits = spec({
  key: "numbers-using-given-cards",
  format: "단답형",
  difficulty: "응용",
  title: "정해진 카드를 쓴 수의 개수",
  ability: "reasoning",
  plan: "모든 수에서 정해진 카드를 쓰지 않은 수를 빼고, 카드가 둘이면 두 번 빠진 수를 한 번 더한다.",
  why: "«쓴 수»를 바로 세면 그 카드의 자리로 경우가 갈리므로, 쓰지 않은 수를 빼는 편이 짧다.",
  concepts: [5, 2],
  pre: [PART_LINE, SUM_RULE],
  prompt: HOLD_FORMS,
  args: [],
  more: {
    domain: "카드 n은 5~9, 자리 r은 2~4이고 r은 n-2 이하. 발문 틀 셋",
    when: "r이 n-2 이하여야 1과 2를 모두 쓰지 않은 수가 있다.",
    branch: "1을 씀 / 1과 2를 모두 씀 / 1은 쓰고 2는 쓰지 않음",
    load: "카드 아홉 장 이하",
    each: () => spread(grid([0, 1, 2], span(5, 9), span(2, 4)), "numbers-using-given-cards"),
    test: (form, n, r) => r > n - 2 && "자리가 많음",
    twin: (form, n, r) => [`${form},${n},${r}`, `v:${holdValue(form, n, r)}`],
    count: 5,
  },
  make(form: number, n: number, r: number): HighCase {
    need(r <= n - 2, "자리가 많습니다.");
    const [a, b, c] = [P(n, r), P(n - 1, r), P(n - 2, r)];
    const v = holdValue(form, n, r);
    const steps = [
      [
        `만들 수 있는 $${r}$자리 자연수는 모두 $${pEq(n, r)}$개이다.`,
        `이 가운데 $1$을 쓰지 않은 수는 $1$을 뺀 $${n - 1}$장으로 만든 것이므로 $${pEq(n - 1, r)}$개이다.`,
        `따라서 구하는 수의 개수는 $${a}-${b}=${v}$이다.`,
      ],
      [
        `만들 수 있는 $${r}$자리 자연수는 모두 $${pEq(n, r)}$개이다.`,
        `$1$을 쓰지 않은 수와 $2$를 쓰지 않은 수는 저마다 $${pEq(n - 1, r)}$개이고, 두 카드를 모두 쓰지 않은 수는 $${pEq(n - 2, r)}$개이다.`,
        `두 카드를 모두 쓰지 않은 수는 두 번 빠지므로 한 번 더하면 구하는 수의 개수는 $${a}-${b}-${b}+${c}=${v}$이다.`,
      ],
      [
        `$2$를 쓰지 않은 수는 $2$를 뺀 $${n - 1}$장으로 만든 것이므로 $${pEq(n - 1, r)}$개이다.`,
        `이 가운데 $1$도 쓰지 않은 수는 $1$과 $2$를 뺀 $${n - 2}$장으로 만든 것이므로 $${pEq(n - 2, r)}$개이다.`,
        `따라서 구하는 수의 개수는 $${b}-${c}=${v}$이다.`,
      ],
    ][form];
    return { branch: HOLD_BRANCH[form], form, slots: [n, r], answer: `$${v}$`, steps };
  },
  check([n, r], form) {
    fresh();
    const [N, R] = [int(n), int(r)];
    need(N >= 2 && N <= 9 && R >= 1 && R <= N, "카드가 알맞지 않습니다.");
    const ok = [
      (d: readonly number[]) => d.includes(1),
      (d: readonly number[]) => d.includes(1) && d.includes(2),
      (d: readonly number[]) => d.includes(1) && !d.includes(2),
    ][form];
    return res(count(lines(range(1, N), R), ok));
  },
});

/* ── 응용 서술형: 묶음과 한 사람의 조건 ───────────────────────────────── */

const BOND_FORMS = [
  "학생 $@$명이 한 줄로 설 때, 학생 A와 B는 이웃하고 학생 C는 양 끝에 서지 않는 경우의 수를 구하고, 그 과정을 서술하시오.",
  "학생 $@$명이 한 줄로 설 때, 학생 A와 B는 이웃하고 학생 C는 맨 앞에 서지 않는 경우의 수를 구하고, 그 과정을 서술하시오.",
  "학생 $@$명이 한 줄로 설 때, 학생 A와 B는 이웃하고 학생 C는 A와도 B와도 이웃하지 않는 경우의 수를 구하고, 그 과정을 서술하시오.",
] as const;
const BOND_BRANCH = ["C는 양 끝이 아님", "C는 맨 앞이 아님", "C는 묶음과 떨어짐"] as const;
const bondUnits = (form: number, n: number) =>
  [(n - 3) * fact(n - 2), (n - 2) * fact(n - 2), (n - 3) * fact(n - 2)][form];

function makeBond(form: number, n: number): HighCase {
  const [f1, f2, f3] = [fact(n - 1), fact(n - 2), fact(n - 3)];
  const X = bondUnits(form, n);
  const v = 2 * X;
  const first = [
    () =>
      row(
        `C는 $${n - 1}$개의 자리 가운데 양 끝을 뺀 $${n - 3}$곳에 설 수 있고, 남은 $${n - 2}$개를 남은 자리에 세우는 경우가 $${factEq(n - 2)}$가지이므로 $${n - 3}\\times ${f2}=${X}$가지이다.`,
        `C가 설 자리를 정했으나 나머지를 세우는 경우를 바르게 곱하지 못했다.`,
        [`$${n - 1}$개를 세우는 $${factEq(n - 1)}$가지에서 C가 양 끝에 서는 $2\\times ${f2}=${2 * f2}$가지를 빼면 $${f1}-${2 * f2}=${X}$가지이다.`, X],
        [`C가 맨 앞에 서는 경우만 빼어 $${f1}-${f2}=${f1 - f2}$가지로 셌다.`, f1 - f2],
        X,
      ),
    () =>
      row(
        `C는 $${n - 1}$개의 자리 가운데 맨 앞을 뺀 $${n - 2}$곳에 설 수 있고, 남은 $${n - 2}$개를 남은 자리에 세우는 경우가 $${factEq(n - 2)}$가지이므로 $${n - 2}\\times ${f2}=${X}$가지이다.`,
        `C가 설 자리를 정했으나 나머지를 세우는 경우를 바르게 곱하지 못했다.`,
        [`$${n - 1}$개를 세우는 $${factEq(n - 1)}$가지에서 C가 맨 앞에 서는 $${f2}$가지를 빼면 $${f1}-${f2}=${X}$가지이다.`, X],
        [`C가 양 끝에 서는 경우를 빼어 $${f1}-${2 * f2}=${f1 - 2 * f2}$가지로 셌다.`, f1 - 2 * f2],
        X,
      ),
    () =>
      row(
        `$${n - 1}$개를 세우는 $${factEq(n - 1)}$가지에서 C가 묶음과 이웃하는 경우를 뺀다. C와 묶음을 다시 묶으면 $${n - 2}$개를 세우고 그 안의 차례 $2$가지를 곱한 $2\\times ${f2}=${2 * f2}$가지이므로 $${f1}-${2 * f2}=${X}$가지이다.`,
        `C가 묶음과 이웃하는 경우를 빼야 함을 밝혔으나 그 수를 바르게 세지 못했다.`,
        [
          `C와 묶음을 뺀 $${n - 3}$명을 먼저 세우는 $${factEq(n - 3)}$가지마다 그 사이와 양 끝 $${n - 2}$곳 가운데 서로 다른 두 곳에 묶음과 C를 차례로 세우는 $${pEq(n - 2, 2)}$가지가 있으므로 $${f3}\\times ${P(n - 2, 2)}=${X}$가지이다.`,
          X,
        ],
        [`C가 묶음의 한쪽에 붙는 경우만 빼어 $${f1}-${f2}=${f1 - f2}$가지로 셌다.`, f1 - f2],
        X,
      ),
  ][form]();
  return {
    branch: BOND_BRANCH[form],
    form,
    slots: [n],
    answer: `$${v}$`,
    steps: twoRows(
      `A, B를 한 묶음으로 보면 묶음과 나머지 $${n - 2}$명, 모두 $${n - 1}$개를 한 줄로 세우는 것과 같다.`,
      first,
      `묶음 안에서 A와 B가 서는 차례는 $2$가지이다.`,
      row(
        `앞에서 센 $${X}$가지마다 묶음 안의 차례가 $2$가지이므로 곱의 법칙에 의하여 $${X}\\times 2=${v}$이다.`,
        `묶음 안의 차례를 생각했으나 곱의 법칙으로 합치지 못했다.`,
        [`A와 B의 차례를 먼저 정하면 $2$가지이고, 그때마다 나머지를 세우는 경우가 $${X}$가지이므로 $2\\times ${X}=${v}$이다.`, v],
        [`묶음 안의 차례 $2$가지를 곱하지 않고 더해 $${X}+2=${X + 2}$로 구했다.`, X + 2],
        v,
      ),
      `따라서 구하는 경우의 수는 $${v}$이다.`,
    ),
  };
}

const bondAndOne = spec({
  key: "pair-together-and-third-person",
  format: "서술형",
  difficulty: "응용",
  title: "이웃한 두 사람과 다른 한 사람의 조건",
  ability: "reasoning",
  plan: "이웃한 두 사람을 한 묶음으로 보고, 남은 한 사람의 조건을 묶음까지 센 줄에서 반영한 뒤 묶음 안의 차례를 곱한다.",
  why: "묶음으로 줄인 줄에서 한 사람의 자리 조건을 다시 세어야 한다.",
  concepts: [4, 3],
  pre: [LINE_UP, PRODUCT_RULE],
  prompt: BOND_FORMS,
  args: [],
  more: {
    domain: "학생 n은 5~8, 발문 틀 셋",
    when: "n이 5 이상이어야 묶음과 C 말고 다른 학생이 둘 이상이다.",
    branch: "C는 양 끝이 아님 / C는 맨 앞이 아님 / C는 묶음과 떨어짐",
    load: "학생 여덟 명 이하",
    each: () => spread(grid([0, 1, 2], span(5, 8)), "pair-together-and-third-person"),
    twin: (form, n) => [`${form},${n}`, `v:${2 * bondUnits(form, n)}`],
    audit: (form, n) => rowFault(tryMake(() => makeBond(form, n))),
    count: 5,
  },
  make: (form: number, n: number) => makeBond(form, n),
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 4 && N <= 8, "학생 수가 알맞지 않습니다.");
    const ok = [
      (p: readonly number[]) => next(p, 0, 1) && at(p, 2) !== 0 && at(p, 2) !== N - 1,
      (p: readonly number[]) => next(p, 0, 1) && at(p, 2) !== 0,
      (p: readonly number[]) => next(p, 0, 1) && !next(p, 2, 0) && !next(p, 2, 1),
    ][form];
    const all = lineUps(N, ok);
    const ordered = lineUps(N, (p) => ok(p) && at(p, 0) < at(p, 1));
    return res(all, [ordered], [all]);
  },
});

/* ── 심화하 객관식: 여러 줄로 놓인 의자 ───────────────────────────────── */

const SEAT_HEAD =
  "의자가 가로로 $@$개씩 $@$줄로 놓여 있다. 학생 수가 의자 수와 같아 학생마다 의자 하나에 앉을 때,";
const SEAT_NOTE = "(단, 앞뒤나 옆으로 바로 붙어 있는 두 의자를 이웃한 의자라 한다.)";
const SEAT_FORMS = [
  `${SEAT_HEAD} 두 학생 A, B가 이웃한 의자에 앉는 경우의 수는? ${SEAT_NOTE}`,
  `${SEAT_HEAD} 두 학생 A, B가 이웃한 의자에 앉지 않는 경우의 수는? ${SEAT_NOTE}`,
  `${SEAT_HEAD} 두 학생 A, B가 같은 줄에 앉는 경우의 수는?`,
] as const;
const SEAT_BRANCH = ["이웃함", "이웃하지 않음", "같은 줄"] as const;
const seatValue = (form: number, c: number, r: number) => {
  const n = r * c;
  const E = r * (c - 1) + c * (r - 1);
  return [2 * E * fact(n - 2), fact(n) - 2 * E * fact(n - 2), r * P(c, 2) * fact(n - 2)][form];
};

function makeSeats(form: number, c: number, r: number, pick: At): HighCase {
  const n = r * c;
  const [fn, f2] = [fact(n), fact(n - 2)];
  const side = r * (c - 1);
  const down = c * (r - 1);
  const E = side + down;
  const E2 = E + 2 * (r - 1) * (c - 1);
  const v = seatValue(form, c, r);
  const pairs = `옆으로 이웃한 두 의자는 줄마다 $${c - 1}$쌍씩 $${side}$쌍, 앞뒤로 이웃한 두 의자는 이웃한 두 줄 사이마다 $${c}$쌍씩 $${down}$쌍이므로 이웃한 두 의자는 모두 $${side}+${down}=${E}$쌍이다.`;
  const rest = `나머지 $${n - 2}$명을 남은 의자에 앉히는 경우는 $${factEq(n - 2)}$가지이다.`;
  const steps = [
    [
      pairs,
      `이웃한 두 의자에 A, B가 앉는 차례가 $2$가지이므로 A, B가 앉는 경우는 $${E}\\times 2=${2 * E}$가지이고, ${rest}`,
      `따라서 구하는 경우의 수는 $${2 * E}\\times ${f2}=${v}$이다.`,
    ],
    [
      `의자는 모두 $${n}$개이므로 모든 경우는 $${factEq(n)}$가지이다. ${pairs}`,
      `A, B가 이웃한 의자에 앉는 경우는 $${E}\\times 2=${2 * E}$가지마다 나머지 $${n - 2}$명을 앉히는 $${f2}$가지이므로 $${2 * E}\\times ${f2}=${2 * E * f2}$가지이다.`,
      `따라서 구하는 경우의 수는 $${fn}-${2 * E * f2}=${v}$이다.`,
    ],
    [
      `A, B가 같은 줄에 앉으려면 $${r}$줄 가운데 한 줄을 고르고, 그 줄의 의자 $${c}$개 가운데 두 개에 A, B를 차례로 앉힌다.`,
      `그러므로 A, B가 앉는 경우는 $${r}\\times ${P(c, 2)}=${r * P(c, 2)}$가지이고, ${rest}`,
      `따라서 구하는 경우의 수는 $${r * P(c, 2)}\\times ${f2}=${v}$이다.`,
    ],
  ][form];
  const slips = [
    [
      [E * f2, `A, B가 자리를 바꾸는 경우를 빠뜨려 $${E}\\times ${f2}=${E * f2}$로 구했다.`],
      [2 * side * f2, `옆으로 이웃한 의자만 세어 $${2 * side}\\times ${f2}=${2 * side * f2}$로 구했다.`],
      [2 * E2 * f2, `대각선으로 붙은 의자도 이웃한 의자로 보아 $${2 * E2}\\times ${f2}=${2 * E2 * f2}$로 구했다.`],
      [fn - 2 * E * f2, `이웃하지 않는 경우를 세어 $${fn}-${2 * E * f2}=${fn - 2 * E * f2}$로 구했다.`],
      [2 * (n - 1) * f2, `의자가 한 줄로 놓인 것처럼 이웃한 두 의자를 $${n - 1}$쌍으로 보아 $${2 * (n - 1)}\\times ${f2}=${2 * (n - 1) * f2}$로 구했다.`],
      [2 * down * f2, `앞뒤로 이웃한 의자만 세어 $${2 * down}\\times ${f2}=${2 * down * f2}$로 구했다.`],
      [2 * E, `나머지 학생을 앉히는 경우를 곱하지 않아 $${E}\\times 2=${2 * E}$로 구했다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [4 * E * f2, `의자마다 이웃한 의자를 세어 더해 이웃한 쌍을 두 번씩 세고 $${4 * E}\\times ${f2}=${4 * E * f2}$로 구했다.`],
    ],
    [
      [fn - E * f2, `이웃한 의자에 앉는 경우에서 A, B의 차례를 빠뜨려 $${fn}-${E * f2}=${fn - E * f2}$로 구했다.`],
      [fn - 2 * side * f2, `옆으로 이웃한 의자만 빼어 $${fn}-${2 * side * f2}=${fn - 2 * side * f2}$로 구했다.`],
      [fn - 2 * E2 * f2, `대각선으로 붙은 의자도 이웃한 의자로 보아 $${fn}-${2 * E2 * f2}=${fn - 2 * E2 * f2}$로 구했다.`],
      [2 * E * f2, `A, B가 이웃한 의자에 앉는 경우의 수 $${2 * E}\\times ${f2}=${2 * E * f2}$를 답으로 썼다.`],
      [fn - 2 * (n - 1) * f2, `의자가 한 줄로 놓인 것처럼 이웃한 두 의자를 $${n - 1}$쌍으로 보아 $${fn}-${2 * (n - 1) * f2}=${fn - 2 * (n - 1) * f2}$로 구했다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [fn - 2 * down * f2, `앞뒤로 이웃한 의자만 빼어 $${fn}-${2 * down * f2}=${fn - 2 * down * f2}$로 구했다.`],
      [fn - 4 * E * f2, `의자마다 이웃한 의자를 세어 더해 이웃한 쌍을 두 번씩 세고 $${fn}-${4 * E}\\times ${f2}=${fn - 4 * E * f2}$로 구했다.`],
      [v / 2, `A, B가 자리를 바꾼 것을 같은 경우로 보아 $${v}\\div 2=${v / 2}$로 구했다.`],
    ],
    [
      [(r * P(c, 2) * f2) / 2, `A, B가 자리를 바꾸는 경우를 빠뜨려 $${(r * P(c, 2)) / 2}\\times ${f2}=${(r * P(c, 2) * f2) / 2}$로 구했다.`],
      [P(c, 2) * f2, `줄을 고르는 경우를 빠뜨려 $${P(c, 2)}\\times ${f2}=${P(c, 2) * f2}$로 구했다.`],
      [c * P(r, 2) * f2, `같은 세로줄에 앉는 경우를 세어 $${c * P(r, 2)}\\times ${f2}=${c * P(r, 2) * f2}$로 구했다.`],
      [2 * side * f2, `같은 줄에서 이웃한 의자에 앉는 경우만 세어 $${2 * side}\\times ${f2}=${2 * side * f2}$로 구했다.`],
      [2 * E * f2, `이웃한 의자에 앉는 경우를 세어 $${2 * E}\\times ${f2}=${2 * E * f2}$로 구했다.`],
      [r * P(c, 2), `나머지 학생을 앉히는 경우를 곱하지 않아 $${r}\\times ${P(c, 2)}=${r * P(c, 2)}$로 구했다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [fn - v, `A, B가 다른 줄에 앉는 경우를 세어 $${fn}-${v}=${fn - v}$로 구했다.`],
      [(c * P(r, 2) + r * P(c, 2)) * f2, `같은 세로줄에 앉는 경우도 더해 $(${c * P(r, 2)}+${r * P(c, 2)})\\times ${f2}=${(c * P(r, 2) + r * P(c, 2)) * f2}$로 구했다.`],
      [2 * v, `줄을 고르고 A, B를 차례로 앉힌 뒤 두 사람의 차례 $2$가지를 한 번 더 곱해 $2\\times ${v}=${2 * v}$로 구했다.`],
    ],
  ][form] as [number, string][];
  return {
    branch: SEAT_BRANCH[form],
    form,
    slots: [c, r],
    answer: `$${v}$`,
    steps,
    wrong: placed(v, slips, pick, fn),
  };
}

const gridSeats = spec({
  key: "seats-in-rows-neighbors",
  format: "객관식",
  difficulty: "심화하",
  title: "여러 줄로 놓인 의자에 앉는 경우",
  ability: "reasoning",
  plan: "이웃한 두 의자의 쌍을 옆으로와 앞뒤로 나누어 세고, 두 사람의 차례와 나머지 사람의 자리를 곱한다. 이웃하지 않는 경우는 전체에서 뺀다.",
  why: "한 줄이 아닌 자리에서 «이웃»을 옆과 앞뒤로 나누어 쌍을 세는 판단이 든다.",
  concepts: [4, 3],
  pre: [LINE_UP, PRODUCT_RULE, SUM_RULE],
  prompt: SEAT_FORMS,
  args: [],
  more: {
    domain: "가로 c는 2~5, 줄 r은 2~3, 의자 6~10개. 발문 틀 셋",
    when: "줄이 둘 이상이어야 앞뒤로 이웃한 의자가 있다.",
    branch: "이웃함 / 이웃하지 않음 / 같은 줄",
    load: "의자 열 개 이하",
    each: () => withAt(spread(grid([0, 1, 2], span(2, 5), span(2, 3)), "seats-in-rows-neighbors")),
    test: (form, c, r) => (r * c < 6 || r * c > 10) && "의자 수",
    // 이웃함 · 이웃하지 않음은 가로와 세로를 맞바꾸어도(의자를 돌려 놓아도) 같은 문항이다.
    twin: (form, c, r) => [
      form === 2 ? `2,${c},${r}` : `${form},${[c, r].sort().join(",")}`,
      `v:${seatValue(form, c, r)}`,
    ],
    count: 5,
  },
  make: (form: number, c: number, r: number, pick: At) => makeSeats(form, c, r, pick),
  check([c, r], form) {
    fresh();
    const [C, R] = [int(c), int(r)];
    const N = C * R;
    need(C >= 2 && R >= 2 && N <= 10, "의자가 알맞지 않습니다.");
    const near = (x: number, y: number) =>
      Math.abs(Math.floor(x / C) - Math.floor(y / C)) + Math.abs((x % C) - (y % C)) === 1;
    const ok = [
      ([x, y]: readonly number[]) => near(x, y),
      ([x, y]: readonly number[]) => !near(x, y),
      ([x, y]: readonly number[]) => Math.floor(x / C) === Math.floor(y / C),
    ][form];
    const seats = count(lines(range(0, N - 1), 2), ok);
    const rest = lines(range(1, N - 2)).length;
    return res(seats * rest);
  },
});

/* ── 심화하 단답형: 홀수와 짝수가 놓이는 자리 ─────────────────────────── */

const PARITY_HEAD =
  "$1$부터 $@$까지의 자연수가 하나씩 적힌 카드가 한 장씩 있다. 이 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데";
const PARITY_FORMS = [
  `${PARITY_HEAD} 이웃한 두 자리의 숫자가 언제나 하나는 홀수이고 하나는 짝수인 수의 개수를 구하시오.`,
  `${PARITY_HEAD} 짝수가 적힌 카드끼리는 이웃하지 않는 수의 개수를 구하시오.`,
  `${PARITY_HEAD} 각 자리의 숫자의 곱이 짝수인 수의 개수를 구하시오.`,
] as const;
const PARITY_BRANCH = ["홀짝이 번갈아", "짝수끼리 떨어짐", "곱이 짝수"] as const;
/** 짝수 두 개가 이웃하지 않게 놓일 두 자리 */
const APART: Record<number, readonly string[]> = {
  3: ["첫째와 셋째"],
  4: ["첫째와 셋째", "첫째와 넷째", "둘째와 넷째"],
};
/** 짝수끼리 이웃하지 않는 수를 쓰인 짝수의 개수(0, 1, 2)로 나눈 개수. r 4 이하에서 짝수 셋은 이웃한다. */
const apartTerms = (n: number, r: number) => {
  const o = Math.ceil(n / 2);
  const e = Math.floor(n / 2);
  return [P0(o, r), r * e * P0(o, r - 1), APART[r].length * P0(e, 2) * P0(o, r - 2)];
};
const parityValue = (form: number, n: number, r: number) => {
  const o = Math.ceil(n / 2);
  const e = Math.floor(n / 2);
  const [hi, lo] = [Math.ceil(r / 2), Math.floor(r / 2)];
  return [
    P0(o, hi) * P0(e, lo) + P0(e, hi) * P0(o, lo),
    apartTerms(n, r).reduce((s, t) => s + t, 0),
    P(n, r) - P0(o, r),
  ][form];
};

const parityDigits = spec({
  key: "odd-even-digit-patterns",
  format: "단답형",
  difficulty: "심화하",
  title: "홀수와 짝수가 놓이는 자리로 센 수",
  ability: "reasoning",
  plan: "홀수가 올 자리와 짝수가 올 자리를 먼저 정하고, 홀수끼리 · 짝수끼리 따로 늘어놓아 곱한다. 짝수끼리 떨어지는 수는 쓰인 짝수의 개수로 나누고, 곱이 짝수인 수는 모두 홀수인 수를 뺀다.",
  why: "맨 앞자리의 홀짝이나 쓰인 짝수의 개수로 경우를 나누거나, 여사건으로 바꾸는 판단이 든다.",
  concepts: [5, 2],
  pre: [PART_LINE, SUM_RULE, PRODUCT_RULE],
  prompt: PARITY_FORMS,
  args: [],
  more: {
    domain: "카드 n은 5~9, 자리 r은 3~4. 발문 틀 셋",
    when: "홀수와 짝수가 모자라지 않는다(답이 0이 아니다).",
    branch: "홀짝이 번갈아 / 짝수끼리 떨어짐 / 곱이 짝수",
    load: "카드 아홉 장 이하",
    each: () => spread(grid([0, 1, 2], span(5, 9), span(3, 4)), "odd-even-digit-patterns"),
    test: (form, n, r) => parityValue(form, n, r) <= 0 && "답이 0",
    twin: (form, n, r) => [`${form},${n},${r}`, `v:${parityValue(form, n, r)}`],
    count: 5,
  },
  make(form: number, n: number, r: number): HighCase {
    const o = Math.ceil(n / 2);
    const e = Math.floor(n / 2);
    const [hi, lo] = [Math.ceil(r / 2), Math.floor(r / 2)];
    const v = parityValue(form, n, r);
    need(v > 0, "답이 0입니다.");
    const head = `$1$부터 $${n}$까지에는 홀수가 $${o}$개, 짝수가 $${e}$개 있다.`;
    const oddFirst = P0(o, hi) * P0(e, lo);
    const evenFirst = P0(e, hi) * P0(o, lo);
    const steps =
      form === 2
        ? [
            head,
            `각 자리의 숫자의 곱이 짝수인 것은 짝수가 적어도 하나 쓰인 것이므로, 모든 수에서 홀수만 쓴 수를 뺀다.`,
            o >= r
              ? `모든 수는 $${pEq(n, r)}$개이고 홀수만 쓴 수는 $${pEq(o, r)}$개이므로 구하는 수의 개수는 $${P(n, r)}-${P(o, r)}=${v}$이다.`
              : `홀수가 $${o}$개뿐이어서 홀수만 쓴 $${r}$자리 수는 없으므로 구하는 수의 개수는 모든 수의 개수 $${pEq(n, r)}$이다.`,
          ]
        : form === 1
          ? (() => {
              const [t0, t1, t2] = apartTerms(n, r);
              const pos = APART[r];
              return [
                head,
                `$${r}$자리 수에서 짝수가 셋 이상이면 어딘가에서 이웃하므로, 쓰인 짝수가 $0$개, $1$개, $2$개인 경우로 나눈다.`,
                t0 > 0
                  ? `짝수를 쓰지 않은 수는 홀수 $${o}$개 가운데 $${r}$개를 늘어놓아 $${pEq(o, r)}$개이다.`
                  : `홀수가 $${o}$개뿐이어서 짝수를 쓰지 않은 $${r}$자리 수는 없다.`,
                `짝수를 하나 쓴 수는 짝수가 올 자리 $${r}$가지, 그 짝수 $${e}$가지, 남은 자리에 홀수를 늘어놓는 $${pEq(o, r - 1)}$가지이므로 $${r}\\times ${e}\\times ${P(o, r - 1)}=${t1}$개이다.`,
                `짝수를 둘 쓴 수는 짝수가 올 두 자리가 ${pos.join(", ")} 자리의 $${pos.length}$가지이고, 그 두 자리에 짝수를 늘어놓는 $${pEq(e, 2)}$가지, 남은 자리에 홀수를 늘어놓는 $${pEq(o, r - 2)}$가지이므로 $${pos.length}\\times ${P(e, 2)}\\times ${P(o, r - 2)}=${t2}$개이다.`,
                `따라서 구하는 수의 개수는 $${sumT([t0, t1, t2].filter((t) => t > 0))}$이다.`,
              ];
            })()
          : [
              head,
              `이웃한 두 자리의 홀짝이 언제나 다르면 홀수와 짝수가 번갈아 놓이므로 맨 앞자리가 홀수인지 짝수인지로 경우를 나눈다.`,
              `맨 앞자리가 홀수이면 홀수 $${hi}$개를 홀수가 올 자리에, 짝수 $${lo}$개를 짝수가 올 자리에 늘어놓으므로 $${P0(o, hi)}\\times ${P0(e, lo)}=${oddFirst}$개이다.`,
              evenFirst > 0
                ? `맨 앞자리가 짝수이면 같은 방법으로 $${P0(e, hi)}\\times ${P0(o, lo)}=${evenFirst}$개이다.`
                : `맨 앞자리가 짝수이면 짝수 $${hi}$개가 필요한데 짝수가 $${e}$개뿐이므로 이런 수는 없다.`,
              `따라서 구하는 수의 개수는 $${sumT([oddFirst, evenFirst])}$이다.`,
            ];
    return { branch: PARITY_BRANCH[form], form, slots: [n, r], answer: `$${v}$`, steps };
  },
  check([n, r], form) {
    fresh();
    const [N, R] = [int(n), int(r)];
    need(N >= 2 && N <= 9 && R >= 2 && R <= N, "카드가 알맞지 않습니다.");
    const ok = [
      (d: readonly number[]) => d.every((x, i) => i === 0 || (x + d[i - 1]) % 2 === 1),
      (d: readonly number[]) => d.every((x, i) => i === 0 || x % 2 === 1 || d[i - 1] % 2 === 1),
      (d: readonly number[]) => d.some((x) => x % 2 === 0),
    ][form];
    return res(count(lines(range(1, N), R), ok));
  },
});

/* ── 심화하 서술형: 세 과목의 책 ──────────────────────────────────────── */

const BOOK_HEAD = "서로 다른 국어책 $@$권, 수학책 $@$권, 영어책 $@$권을 책꽂이에 한 줄로 꽂을 때,";
const BOOK_FORMS = [
  `${BOOK_HEAD} 같은 과목의 책끼리 모두 이웃하도록 꽂는 경우의 수를 구하고, 그 과정을 서술하시오.`,
  `${BOOK_HEAD} 국어책끼리는 모두 이웃하고 수학책끼리는 어느 두 권도 이웃하지 않도록 꽂는 경우의 수를 구하고, 그 과정을 서술하시오.`,
  `${BOOK_HEAD} 국어책끼리, 수학책끼리 저마다 모두 이웃하고 국어책과 수학책은 이웃하지 않도록 꽂는 경우의 수를 구하고, 그 과정을 서술하시오.`,
] as const;
const BOOK_BRANCH = ["과목마다 이웃", "국어는 이웃, 수학은 떨어짐", "두 묶음이 떨어짐"] as const;
const bookValue = (form: number, a: number, b: number, c: number) =>
  [
    6 * fact(a) * fact(b) * fact(c),
    fact(c + 1) * fact(a) * P0(c + 2, b),
    c * fact(c + 1) * fact(a) * fact(b),
  ][form];

function makeBooks(form: number, a: number, b: number, c: number): HighCase {
  const [fa, fb, fc] = [fact(a), fact(b), fact(c)];
  const v = bookValue(form, a, b, c);
  const last = `따라서 구하는 경우의 수는 $${v}$이다.`;
  if (form === 0)
    return {
      branch: BOOK_BRANCH[0],
      form,
      slots: [a, b, c],
      answer: `$${v}$`,
      steps: twoRows(
        `과목마다 책을 한 묶음으로 보고, 묶음을 꽂는 경우와 묶음 안에서 책을 꽂는 경우를 곱한다.`,
        row(
          `국어책, 수학책, 영어책을 저마다 한 묶음으로 보면 세 묶음을 한 줄로 꽂는 경우는 $${factEq(3)}$가지이다.`,
          `과목마다 묶음으로 보았으나 묶음을 늘어놓는 경우를 세지 못했다.`,
          [`묶음 셋의 자리를 첫째부터 차례로 정하면 첫째 $3$가지, 둘째 $2$가지, 셋째 $1$가지이므로 $6$가지이다.`, 6],
          [`묶음끼리의 차례를 생각하지 않고 $1$가지로 보았다.`, 1],
          6,
        ),
        `묶음 안에서 책의 차례는 국어책 $${factEq(a)}$가지, 수학책 $${factEq(b)}$가지, 영어책 $${factEq(c)}$가지이다.`,
        row(
          `곱의 법칙에 의하여 $6\\times ${fa}\\times ${fb}\\times ${fc}=${v}$이다.`,
          `묶음 안의 차례를 구했으나 묶음을 늘어놓는 경우와 곱하지 못했다.`,
          [`묶음 안의 차례 $${fa}\\times ${fb}\\times ${fc}=${fa * fb * fc}$가지마다 묶음을 꽂는 $6$가지가 있으므로 $${fa * fb * fc}\\times 6=${v}$이다.`, v],
          [`국어책 묶음 안의 차례만 곱해 $6\\times ${fa}=${6 * fa}$로 구했다.`, 6 * fa],
          v,
        ),
        last,
      ),
    };
  if (form === 1) {
    const X = fact(c + 1) * fa;
    const Pm = P(c + 2, b);
    return {
      branch: BOOK_BRANCH[1],
      form,
      slots: [a, b, c],
      answer: `$${v}$`,
      steps: twoRows(
        `국어책은 한 묶음으로 보고, 수학책은 나머지 책을 꽂은 뒤 그 사이와 양 끝에 한 권씩 꽂는다.`,
        row(
          `국어책 $${a}$권을 한 묶음으로 보면 묶음과 영어책 $${c}$권, 모두 $${c + 1}$개를 꽂는 경우가 $${factEq(c + 1)}$가지이고, 묶음 안의 차례가 $${factEq(a)}$가지이므로 $${fact(c + 1)}\\times ${fa}=${X}$가지이다.`,
          `국어책을 묶어 늘어놓았으나 묶음 안의 차례를 바르게 곱하지 못했다.`,
          [`국어책 묶음 안의 차례 $${fa}$가지마다 묶음과 영어책을 꽂는 $${fact(c + 1)}$가지가 있으므로 $${fa}\\times ${fact(c + 1)}=${X}$가지이다.`, X],
          [`국어책 묶음 안의 차례를 빠뜨려 $${factEq(c + 1)}$가지로 셌다.`, fact(c + 1)],
          X,
        ),
        `수학책끼리 이웃하지 않으려면 수학책은 앞에서 꽂은 $${c + 1}$개의 사이와 양 끝, 모두 $${c + 2}$곳 가운데 서로 다른 곳에 한 권씩 꽂아야 한다.`,
        row(
          `수학책 $${b}$권을 $${c + 2}$곳 가운데 서로 다른 곳에 한 권씩 꽂는 경우는 $${pEq(c + 2, b)}$가지이므로 곱의 법칙에 의하여 $${X}\\times ${Pm}=${v}$이다.`,
          `수학책을 사이와 양 끝에 꽂아야 함을 밝혔으나 그 경우의 수를 바르게 구하지 못했다.`,
          [`수학책을 한 권씩 차례로 꽂으면 꽂을 곳이 $${fallT(c + 2, b)}=${Pm}$가지이므로 $${X}\\times ${Pm}=${v}$이다.`, v],
          [`양 끝 가운데 한쪽을 빠뜨려 $${c + 1}$곳에 꽂는다고 보아 $${X}\\times ${P(c + 1, b)}=${X * P(c + 1, b)}$로 구했다.`, X * P(c + 1, b)],
          v,
        ),
        last,
      ),
    };
  }
  const Y = c * fact(c + 1);
  return {
    branch: BOOK_BRANCH[2],
    form,
    slots: [a, b, c],
    answer: `$${v}$`,
    steps: twoRows(
      `국어책과 수학책을 저마다 한 묶음으로 보고, 두 묶음이 이웃하지 않게 꽂는 경우와 묶음 안의 차례를 곱한다.`,
      row(
        `두 묶음과 영어책 $${c}$권, 모두 $${c + 2}$개를 꽂는 $${factEq(c + 2)}$가지에서 두 묶음이 이웃하는 경우를 뺀다. 두 묶음이 이웃하는 경우는 두 묶음을 다시 묶어 $${c + 1}$개를 꽂고 두 묶음의 차례 $2$가지를 곱한 $2\\times ${fact(c + 1)}=${2 * fact(c + 1)}$가지이므로 $${fact(c + 2)}-${2 * fact(c + 1)}=${Y}$가지이다.`,
        `두 묶음이 이웃하는 경우를 빼야 함을 밝혔으나 그 수를 바르게 세지 못했다.`,
        [
          `영어책 $${c}$권을 먼저 꽂는 $${factEq(c)}$가지마다 그 사이와 양 끝 $${c + 1}$곳 가운데 서로 다른 두 곳에 두 묶음을 차례로 꽂는 $${pEq(c + 1, 2)}$가지가 있으므로 $${fc}\\times ${P(c + 1, 2)}=${Y}$가지이다.`,
          Y,
        ],
        [`두 묶음이 이웃하는 경우의 차례를 빠뜨려 $${fact(c + 2)}-${fact(c + 1)}=${fact(c + 2) - fact(c + 1)}$가지로 셌다.`, fact(c + 2) - fact(c + 1)],
        Y,
      ),
      `묶음 안에서 국어책의 차례는 $${factEq(a)}$가지, 수학책의 차례는 $${factEq(b)}$가지이다.`,
      row(
        `곱의 법칙에 의하여 $${Y}\\times ${fa}\\times ${fb}=${v}$이다.`,
        `묶음 안의 차례를 구했으나 묶음을 꽂는 경우와 곱하지 못했다.`,
        [`묶음 안의 차례 $${fa}\\times ${fb}=${fa * fb}$가지마다 묶음과 영어책을 꽂는 $${Y}$가지가 있으므로 $${fa * fb}\\times ${Y}=${v}$이다.`, v],
        [`국어책 묶음 안의 차례만 곱해 $${Y}\\times ${fa}=${Y * fa}$로 구했다.`, Y * fa],
        v,
      ),
      last,
    ),
  };
}

const threeSubjects = spec({
  key: "books-of-three-subjects",
  format: "서술형",
  difficulty: "심화하",
  title: "세 과목의 책을 꽂는 경우",
  ability: "reasoning",
  plan: "이웃해야 하는 책은 묶음으로, 이웃하면 안 되는 책은 나머지를 꽂은 뒤 사이와 양 끝에 꽂거나 전체에서 이웃하는 경우를 빼어 센다.",
  why: "묶음과 «사이에 꽂기»를 한 문제에서 함께 쓰거나, 묶음끼리의 이웃을 빼는 판단이 든다.",
  concepts: [4, 3],
  pre: [LINE_UP, PRODUCT_RULE],
  prompt: BOOK_FORMS,
  args: [],
  more: {
    domain: "국어 a는 2~3, 수학 b는 2~3, 영어 c는 1~3, 모두 8권 이하. 발문 틀 셋",
    when: "과목마다 이웃은 영어책도 두 권 이상, 수학책이 떨어지려면 b가 c+1 이하.",
    branch: "과목마다 이웃 / 국어는 이웃, 수학은 떨어짐 / 두 묶음이 떨어짐",
    load: "책 여덟 권 이하",
    each: () => spread(grid([0, 1, 2], span(2, 3), span(2, 3), span(1, 3)), "books-of-three-subjects"),
    test: (form, a, b, c) =>
      (a + b + c > 8 && "책이 많음") ||
      (form === 0 && c < 2 && "영어책 한 권") ||
      (form === 1 && b > c + 1 && "수학책이 많음"),
    twin: (form, a, b, c) => [
      form === 0 ? `0:${[a, b, c].sort().join(",")}` : `${form},${a},${b},${c}`,
      `v:${bookValue(form, a, b, c)}`,
    ],
    audit: (form, a, b, c) => rowFault(tryMake(() => makeBooks(form, a, b, c))),
    count: 5,
  },
  make: (form: number, a: number, b: number, c: number) => makeBooks(form, a, b, c),
  check([a, b, c], form) {
    fresh();
    const [A, B, C] = [int(a), int(b), int(c)];
    const N = A + B + C;
    need(A >= 1 && B >= 1 && C >= 1 && N <= 8, "책이 알맞지 않습니다.");
    const subject = (x: number) => (x < A ? "K" : x < A + B ? "M" : "E");
    const together = (p: readonly number[], s: string) => {
      const where = p.flatMap((x, i) => (subject(x) === s ? [i] : []));
      return where[where.length - 1] - where[0] === where.length - 1;
    };
    const touch = (p: readonly number[], s: string, t: string) =>
      p.some((x, i) => i > 0 && [subject(x), subject(p[i - 1])].sort().join() === [s, t].sort().join());
    const ok = [
      (p: readonly number[]) => together(p, "K") && together(p, "M") && together(p, "E"),
      (p: readonly number[]) => together(p, "K") && !touch(p, "M", "M"),
      (p: readonly number[]) => together(p, "K") && together(p, "M") && !touch(p, "K", "M"),
    ][form];
    const valid = lines(range(0, N - 1)).filter(ok);
    const squash = (list: readonly string[]) => list.filter((s, i) => i === 0 || s !== list[i - 1]).join();
    const first = [
      kinds(valid, (p) => squash(p.map(subject))),
      kinds(valid, (p) => p.filter((x) => subject(x) !== "M").join()),
      kinds(valid, (p) => squash(p.map((x) => (subject(x) === "E" ? `${x}` : subject(x))))),
    ][form];
    return res(valid.length, [first], [valid.length]);
  },
});

/* ── 심화중 객관식: 가장 큰 숫자 · 가장 작은 숫자의 자리 ───────────────── */

const RANK_HEAD =
  "$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드를 한 줄로 늘어놓아 만들 수 있는 $@$자리 자연수 가운데";
const RANK_FORMS = [
  `${RANK_HEAD} 맨 앞자리의 숫자가 다른 자리의 숫자보다 모두 큰 수의 개수는?`,
  `${RANK_HEAD} 일의 자리의 숫자가 다른 자리의 숫자보다 모두 큰 수의 개수는?`,
  `${RANK_HEAD} 맨 앞자리의 숫자가 다른 자리의 숫자보다 모두 작은 수의 개수는?`,
] as const;
const RANK_BRANCH = ["맨 앞이 가장 큼", "일의 자리가 가장 큼", "맨 앞이 가장 작음"] as const;
const rankTerms = (form: number, n: number, r: number): [number, number][] =>
  form === 2
    ? range(1, n)
        .map((d): [number, number] => [d, P0(n - d, r - 1)])
        .filter(([, t]) => t > 0)
    : range(Math.max(1, r - 1), n).map((d): [number, number] => [
        d,
        form === 0 ? P0(d, r - 1) : P0(d, r - 1) - P0(d - 1, r - 2),
      ]);
const rankValue = (form: number, n: number, r: number) =>
  rankTerms(form, n, r).reduce((s, [, t]) => s + t, 0);

function makeRank(form: number, n: number, r: number, pick: At): HighCase {
  const terms = rankTerms(form, n, r);
  const v = rankValue(form, n, r);
  const total = n * P(n, r - 1);
  const lo = terms[0][0];
  const hi = terms[terms.length - 1][0];
  const steps = [
    [
      `맨 앞자리의 숫자를 $d$라 하면 나머지 $${r - 1}$자리에는 $0$부터 $d-1$까지의 $d$개 가운데 서로 다른 것이 오므로 $${pT("d", r - 1)}$가지이다.`,
      `$d$는 $${lo}$ 이상 $${hi}$ 이하이므로 $d=${lo}$부터 차례로 더하면 $${terms.map(([d]) => pT(d, r - 1)).join("+")}=${sumT(terms.map(([, t]) => t))}$이다.`,
      `따라서 구하는 수의 개수는 $${v}$이다.`,
    ],
    [
      `일의 자리의 숫자를 $d$라 하면 나머지 $${r - 1}$자리에는 $0$부터 $d-1$까지의 $d$개 가운데 서로 다른 것이 오되 맨 앞자리에는 $0$이 오지 않는다.`,
      `그러므로 $d$마다의 개수는 $${pT("d", r - 1)}$가지에서 맨 앞자리가 $0$인 $${pT("d-1", r - 2)}$가지를 뺀 것이다.`,
      `$d$는 $${lo}$ 이상 $${hi}$ 이하이므로 차례로 더하면 $${terms.map(([d]) => `(${P0(d, r - 1)}-${P0(d - 1, r - 2)})`).join("+")}=${v}$이다.`,
      `따라서 구하는 수의 개수는 $${v}$이다.`,
    ],
    [
      `맨 앞자리의 숫자를 $d$라 하면 $d$는 $0$이 아니고, 나머지 $${r - 1}$자리에는 $d+1$부터 $${n}$까지의 $${n}-d$개 가운데 서로 다른 것이 오므로 $${pT(`${n}-d`, r - 1)}$가지이다.`,
      `$d$는 $${lo}$ 이상 $${hi}$ 이하이므로 $d=${lo}$부터 차례로 더하면 $${terms.map(([d]) => pT(n - d, r - 1)).join("+")}=${sumT(terms.map(([, t]) => t))}$이다.`,
      `따라서 구하는 수의 개수는 $${v}$이다.`,
    ],
  ][form];
  const sum = (f: (d: number) => number, from: number, to: number) =>
    range(from, to).reduce((s, d) => s + f(d), 0);
  const noZero = sum((d) => P0(d - 1, r - 1), 1, n);
  const third = total % r === 0 ? total / r : -1;
  const withSelf = sum((d) => P0(d + 1, r - 1), 1, n);
  const withSelfUp = sum((d) => P0(n - d + 1, r - 1), 1, n);
  const topEnd = P(n, r - 1) - P0(n - 1, r - 2);
  const common: [number, string][] = [
    [total, `조건을 쓰지 않아 만들 수 있는 모든 수 $${n}\\times ${P(n, r - 1)}=${total}$개를 세었다.`],
    [total - v, `조건에 맞지 않는 수를 세어 $${total}-${v}=${total - v}$로 구했다.`],
  ];
  const slips = [
    [
      ...common,
      [v - P(n, r - 1), `맨 앞자리의 숫자가 $${n}$인 경우를 빠뜨려 $${v}-${P(n, r - 1)}=${v - P(n, r - 1)}$로 구했다.`],
    ],
    [
      ...common,
      [v - topEnd, `일의 자리의 숫자가 $${n}$인 경우를 빠뜨려 $${v}-${topEnd}=${v - topEnd}$로 구했다.`],
      (() => {
        const w = terms.reduce((s, [d]) => s + P0(d, r - 1) - P0(d, r - 2), 0);
        return [
          w,
          `$d$마다 맨 앞자리가 $0$인 경우를 $${pT("d", r - 2)}$가지로 잘못 세어 빼어 $${w}$로 구했다.`,
        ] as [number, string];
      })(),
    ],
    [
      ...common,
      [v - P(n - 1, r - 1), `맨 앞자리의 숫자가 $1$인 경우를 빠뜨려 $${v}-${P(n - 1, r - 1)}=${v - P(n - 1, r - 1)}$로 구했다.`],
    ],
  ][form] as [number, string][];
  const own = [
    [
      [noZero, `나머지 자리에 $0$을 쓰지 않아 $${noZero}$으로 구했다.`],
      [P(n, r - 1), `맨 앞자리가 $${n}$인 경우만 세어 $${pEq(n, r - 1)}$로 구했다.`],
      [rankValue(2, n, r), `«큰»을 «작은»으로 읽어 맨 앞자리가 가장 작은 수 $${rankValue(2, n, r)}$개를 세었다.`],
      [third, `$${r}$자리 가운데 한 자리가 가장 크므로 모든 수 $${total}$개를 $${r}$로 나누어 $${total}\\div ${r}=${third}$로 구했다.`],
      [withSelf, `나머지 자리에 맨 앞자리의 숫자도 다시 쓸 수 있다고 보아 $d+1$개에서 늘어놓아 $${withSelf}$로 구했다.`],
    ],
    [
      [rankValue(0, n, r), `맨 앞자리에 $0$이 오는 경우를 빼지 않아 $${rankValue(0, n, r)}$로 구했다.`],
      [noZero, `나머지 자리에 $0$을 쓰지 않아 $${noZero}$으로 구했다.`],
      [P(n, r - 1) - P0(n - 1, r - 2), `일의 자리가 $${n}$인 경우만 세어 $${P(n, r - 1)}-${P0(n - 1, r - 2)}=${P(n, r - 1) - P0(n - 1, r - 2)}$로 구했다.`],
      [third, `$${r}$자리 가운데 한 자리가 가장 크므로 모든 수 $${total}$개를 $${r}$로 나누어 $${total}\\div ${r}=${third}$로 구했다.`],
      [rankValue(0, n, r) - noZero, `맨 앞자리가 $0$인 경우를 $0$을 쓰지 않은 수의 개수로 잘못 세어 $${rankValue(0, n, r)}-${noZero}=${rankValue(0, n, r) - noZero}$로 구했다.`],
    ],
    [
      [v + P0(n, r - 1), `맨 앞자리에 $0$이 올 수 있다고 보아 $${v}+${P0(n, r - 1)}=${v + P0(n, r - 1)}$로 구했다.`],
      [P(n - 1, r - 1), `맨 앞자리가 $1$인 경우만 세어 $${pEq(n - 1, r - 1)}$로 구했다.`],
      [rankValue(0, n, r), `«작은»을 «큰»으로 읽어 맨 앞자리가 가장 큰 수 $${rankValue(0, n, r)}$개를 세었다.`],
      [third, `$${r}$자리 가운데 한 자리가 가장 작으므로 모든 수 $${total}$개를 $${r}$로 나누어 $${total}\\div ${r}=${third}$로 구했다.`],
      [withSelfUp, `나머지 자리에 맨 앞자리의 숫자도 다시 쓸 수 있다고 보아 $${n}-d+1$개에서 늘어놓아 $${withSelfUp}$로 구했다.`],
    ],
  ][form] as [number, string][];
  // 나누어떨어지지 않는 «모든 수 ÷ 자리 수»나 0 이하는 오답이 되지 못한다.
  const usable = [...own, ...slips].filter(([x]) => Number.isInteger(x) && x > 0 && x !== v);
  return {
    branch: RANK_BRANCH[form],
    form,
    slots: [n, r],
    answer: `$${v}$`,
    steps,
    wrong: placed(v, usable, pick, total),
  };
}

const extremeDigit = spec({
  key: "largest-or-smallest-digit-place",
  format: "객관식",
  difficulty: "심화중",
  title: "가장 큰 숫자나 가장 작은 숫자가 놓인 자리",
  ability: "reasoning",
  plan: "가장 크거나 작은 숫자 d로 경우를 나누고, 나머지 자리에 올 수 있는 숫자의 개수로 순열의 수를 세어 더한다. 맨 앞자리에 0이 오는 경우를 빼야 하는지 갈래마다 따진다.",
  why: "기준이 되는 숫자로 경우를 나누고, 0이 맨 앞에 오는지를 갈래마다 따로 판단해야 한다.",
  concepts: [5, 2],
  pre: [PART_LINE, SUM_RULE, PRODUCT_RULE],
  prompt: RANK_FORMS,
  args: [],
  more: {
    domain: "카드 0~n(n은 4~8), 자리 r은 3~4. 발문 틀 셋",
    when: "r이 n 이하이다.",
    branch: "맨 앞이 가장 큼 / 일의 자리가 가장 큼 / 맨 앞이 가장 작음",
    load: "카드 아홉 장 이하",
    each: () => withAt(spread(grid([0, 1, 2], span(4, 8), span(3, 4)), "largest-or-smallest-digit-place")),
    test: (form, n, r) => r > n && "자리가 많음",
    twin: (form, n, r) => [`${form},${n},${r}`, `v:${rankValue(form, n, r)}`],
    count: 5,
  },
  make: (form: number, n: number, r: number, pick: At) => makeRank(form, n, r, pick),
  check([n, r], form) {
    fresh();
    const [N, R] = [int(n), int(r)];
    need(N >= 2 && N <= 9 && R >= 2 && R <= N + 1, "카드가 알맞지 않습니다.");
    const ok = [
      (d: readonly number[]) => d.every((x, i) => i === 0 || x < d[0]),
      (d: readonly number[]) => d.every((x, i) => i === R - 1 || x < d[R - 1]),
      (d: readonly number[]) => d.every((x, i) => i === 0 || x > d[0]),
    ][form];
    return res(count(lines(range(0, N), R), (d) => d[0] !== 0 && ok(d)));
  },
});

/* ── 심화중 단답형: 각 자리의 숫자의 홀짝 ─────────────────────────────── */

const SUM_HEAD =
  "$1$부터 $@$까지의 자연수가 하나씩 적힌 카드 가운데에서 서로 다른 카드 세 장을 한 줄로 늘어놓아 만들 수 있는 세 자리 자연수 가운데";
const SUM_FORMS = [
  `${SUM_HEAD} 각 자리의 숫자의 합이 짝수인 수의 개수를 구하시오.`,
  `${SUM_HEAD} 각 자리의 숫자의 합이 홀수인 수의 개수를 구하시오.`,
  `${SUM_HEAD} 백의 자리의 숫자와 일의 자리의 숫자의 합이 짝수인 수의 개수를 구하시오.`,
] as const;
const SUM_BRANCH = ["합이 짝수", "합이 홀수", "양 끝의 합이 짝수"] as const;
const sumValue = (form: number, n: number) => {
  const o = Math.ceil(n / 2);
  const e = Math.floor(n / 2);
  return [
    P0(e, 3) + 3 * e * P0(o, 2),
    P0(o, 3) + 3 * o * P0(e, 2),
    (P0(o, 2) + P0(e, 2)) * (n - 2),
  ][form];
};

const digitSumParity = spec({
  key: "digit-sum-parity-three-digits",
  format: "단답형",
  difficulty: "심화중",
  title: "각 자리의 숫자의 합의 홀짝",
  ability: "reasoning",
  plan: "합의 홀짝은 홀수인 숫자의 개수로 정해지므로 홀수의 개수로 경우를 나누고, 홀수 · 짝수가 올 자리와 그 자리의 숫자를 차례로 정해 곱한다.",
  why: "합의 홀짝을 홀수의 개수로 바꾸고, 홀수 · 짝수가 올 자리를 정하는 경우까지 곱해야 한다.",
  concepts: [5, 2],
  pre: [PART_LINE, SUM_RULE, PRODUCT_RULE],
  prompt: SUM_FORMS,
  args: [],
  more: {
    domain: "카드 n은 5~9. 발문 틀 셋",
    when: "홀수와 짝수가 둘 이상씩 있다.",
    branch: "합이 짝수 / 합이 홀수 / 양 끝의 합이 짝수",
    load: "카드 아홉 장 이하",
    each: () => spread(grid([0, 1, 2], span(5, 9)), "digit-sum-parity-three-digits"),
    // 합이 짝수인 것과 홀수인 것은 같은 수로 조건만 맞바꾼 것이다.
    twin: (form, n) => [`${form === 2 ? 2 : 0},${n}`, `v:${sumValue(form, n)}`],
    count: 5,
  },
  make(form: number, n: number): HighCase {
    const o = Math.ceil(n / 2);
    const e = Math.floor(n / 2);
    const v = sumValue(form, n);
    const head = `$1$부터 $${n}$까지에는 홀수가 $${o}$개, 짝수가 $${e}$개 있다.`;
    if (form === 2) {
      const [x, y] = [P0(o, 2), P0(e, 2)];
      return {
        branch: SUM_BRANCH[2],
        form,
        slots: [n],
        answer: `$${v}$`,
        steps: [
          head,
          `두 수의 합이 짝수이려면 두 수가 모두 홀수이거나 모두 짝수여야 하므로, 백의 자리와 일의 자리에 홀수를 늘어놓는 $${pEq(o, 2)}$가지와 짝수를 늘어놓는 $${pEq(e, 2)}$가지가 있다.`,
          `십의 자리에는 남은 $${n - 2}$개 가운데 하나가 온다.`,
          `따라서 구하는 수의 개수는 $(${x}+${y})\\times ${n - 2}=${v}$이다.`,
        ],
      };
    }
    // 합이 짝수: 홀수가 0개 또는 2개. 합이 홀수: 홀수가 3개 또는 1개.
    const [same, other] = form === 0 ? [e, o] : [o, e];
    const sameName = form === 0 ? "짝수" : "홀수";
    const otherName = form === 0 ? "홀수" : "짝수";
    const all3 = P0(same, 3);
    const mixed = 3 * same * P0(other, 2);
    return {
      branch: SUM_BRANCH[form],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: [
        head,
        `각 자리의 숫자의 합이 ${form === 0 ? "짝수" : "홀수"}이려면 세 숫자 가운데 홀수가 ${form === 0 ? "$0$개이거나 $2$개" : "$3$개이거나 $1$개"}여야 하므로, 세 숫자가 모두 ${sameName}인 경우와 ${sameName} 하나에 ${otherName} 둘인 경우로 나눈다.`,
        same >= 3
          ? `세 숫자가 모두 ${sameName}인 수는 ${sameName} $${same}$개 가운데 $3$개를 늘어놓아 $${pEq(same, 3)}$개이다.`
          : `${sameName}가 $${same}$개뿐이므로 세 숫자가 모두 ${sameName}인 수는 없다.`,
        `${sameName} 하나에 ${otherName} 둘인 수는 ${sameName}가 올 자리 $3$가지, 그 자리의 ${sameName} $${same}$가지, 남은 두 자리에 ${otherName} $${other}$개 가운데 $2$개를 늘어놓는 $${pEq(other, 2)}$가지이므로 $3\\times ${same}\\times ${P0(other, 2)}=${mixed}$개이다.`,
        `따라서 구하는 수의 개수는 $${sumT([all3, mixed])}$이다.`,
      ],
    };
  },
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 3 && N <= 9, "카드가 알맞지 않습니다.");
    const ok = [
      (d: readonly number[]) => (d[0] + d[1] + d[2]) % 2 === 0,
      (d: readonly number[]) => (d[0] + d[1] + d[2]) % 2 === 1,
      (d: readonly number[]) => (d[0] + d[2]) % 2 === 0,
    ][form];
    return res(count(lines(range(1, N), 3), ok));
  },
});

/* ── 심화중 서술형: 부부가 이웃하는 줄 ───────────────────────────────── */

const COUPLE_FORMS = [
  "부부 $@$쌍이 한 줄로 설 때, 부부끼리는 서로 이웃하고 남자와 여자가 번갈아 서는 경우의 수를 구하고, 그 과정을 서술하시오.",
  "부부 $@$쌍이 한 줄로 설 때, 부부끼리는 서로 이웃하고 양 끝에 모두 남자가 서는 경우의 수를 구하고, 그 과정을 서술하시오.",
  "부부 $@$쌍이 한 줄로 설 때, 부부끼리는 서로 이웃하고 정해진 두 부부 A, B는 서로 이웃하지 않는 경우의 수를 구하고, 그 과정을 서술하시오.",
  "부부 $@$쌍이 한 줄로 설 때, 부부끼리는 서로 이웃하고 남자끼리는 이웃하지 않는 경우의 수를 구하고, 그 과정을 서술하시오.",
] as const;
const COUPLE_BRANCH = ["남녀가 번갈아", "양 끝이 남자", "두 부부가 떨어짐", "남자끼리 떨어짐"] as const;
const coupleValue = (form: number, k: number) =>
  [2 * fact(k), fact(k) * 2 ** (k - 2), (fact(k) - 2 * fact(k - 1)) * 2 ** k, (k + 1) * fact(k)][form];

function makeCouples(form: number, k: number): HighCase {
  const fk = fact(k);
  const v = coupleValue(form, k);
  const X = form === 2 ? fk - 2 * fact(k - 1) : fk;
  const blocks =
    form === 2
      ? row(
          `$${k}$개의 묶음을 세우는 $${factEq(k)}$가지에서 A, B 부부의 묶음이 이웃하는 $2\\times ${fact(k - 1)}=${2 * fact(k - 1)}$가지를 빼면 $${fk}-${2 * fact(k - 1)}=${X}$가지이다.`,
          `묶음을 세우는 경우에서 A, B 부부가 이웃하는 경우를 빼야 함을 밝혔으나 그 수를 바르게 세지 못했다.`,
          [
            `A, B를 뺀 $${k - 2}$개의 묶음을 먼저 세우는 $${factEq(k - 2)}$가지마다 그 사이와 양 끝 $${k - 1}$곳 가운데 서로 다른 두 곳에 A, B의 묶음을 차례로 세우는 $${pEq(k - 1, 2)}$가지가 있으므로 $${fact(k - 2)}\\times ${P(k - 1, 2)}=${X}$가지이다.`,
            X,
          ],
          [`A, B 부부의 묶음이 이웃하는 경우의 차례를 빠뜨려 $${fk}-${fact(k - 1)}=${fk - fact(k - 1)}$가지로 셌다.`, fk - fact(k - 1)],
          X,
        )
      : row(
          `$${k}$개의 묶음을 한 줄로 세우는 경우는 $${factEq(k)}$가지이다.`,
          `부부를 묶음으로 보았으나 묶음을 늘어놓는 경우를 바르게 세지 못했다.`,
          [`묶음이 설 자리를 앞에서부터 차례로 정하면 $${fallT(k, k)}=${fk}$가지이다.`, fk],
          [`부부끼리 이웃하는 조건을 쓰지 않고 $${2 * k}$명을 모두 세워 $${factEq(2 * k)}$가지로 셌다.`, fact(2 * k)],
          fk,
        );
  const middle = [
    `남자와 여자가 번갈아 서려면 이웃한 두 묶음 사이에서도 남자와 여자가 만나야 한다.`,
    `양 끝에 서는 사람은 맨 앞 묶음의 앞사람과 맨 뒤 묶음의 뒷사람이다.`,
    `묶음마다 남편과 아내의 차례는 $2$가지씩이다.`,
    `남자끼리 이웃하는 것은 아내가 앞인 묶음 바로 뒤에 남편이 앞인 묶음이 올 때뿐이다.`,
  ][form];
  const inner = [
    () =>
      row(
        `모든 묶음이 남편이 앞이거나 모든 묶음이 아내가 앞이어야 하므로 묶음 안의 차례는 $2$가지이고, 곱의 법칙에 의하여 $${fk}\\times 2=${v}$이다.`,
        `묶음 안의 차례를 생각했으나 번갈아 서는 조건에 맞는 것만 고르지 못했다.`,
        [`맨 앞 묶음의 차례 $2$가지를 정하면 나머지 묶음의 차례는 하나로 정해지므로 $2\\times ${fk}=${v}$이다.`, v],
        [`묶음마다 차례 $2$가지를 모두 곱해 $${fk}\\times ${2 ** k}=${fk * 2 ** k}$로 구했다.`, fk * 2 ** k],
        v,
      ),
    () =>
      row(
        `맨 앞 묶음은 남편이 앞, 맨 뒤 묶음은 남편이 뒤로 정해지고, 가운데 $${k - 2}$개의 묶음은 차례가 $2$가지씩이므로 $${prodT(Array(k - 2).fill(2))}$가지이다. 곱의 법칙에 의하여 $${fk}\\times ${2 ** (k - 2)}=${v}$이다.`,
        `양 끝 묶음의 차례가 정해짐을 밝혔으나 가운데 묶음의 차례를 바르게 곱하지 못했다.`,
        [`가운데 묶음의 차례를 먼저 정하면 $${2 ** (k - 2)}$가지이고 그때마다 묶음을 세우는 $${fk}$가지가 있으므로 $${2 ** (k - 2)}\\times ${fk}=${v}$이다.`, v],
        [`양 끝 묶음의 차례도 $2$가지씩 곱해 $${fk}\\times ${2 ** k}=${fk * 2 ** k}$로 구했다.`, fk * 2 ** k],
        v,
      ),
    () =>
      row(
        `묶음 안의 차례는 $${prodT(Array(k).fill(2))}$가지이므로 곱의 법칙에 의하여 $${X}\\times ${2 ** k}=${v}$이다.`,
        `묶음 안의 차례를 생각했으나 묶음마다 곱하지 못했다.`,
        [`묶음 안의 차례 $${2 ** k}$가지마다 묶음을 세우는 $${X}$가지가 있으므로 $${2 ** k}\\times ${X}=${v}$이다.`, v],
        [`A, B 부부의 차례만 곱해 $${X}\\times 4=${4 * X}$로 구했다.`, 4 * X],
        v,
      ),
    () =>
      row(
        `앞에서부터 남편이 앞인 묶음이 몇 개 오고 그 뒤로는 아내가 앞인 묶음만 오는 꼴이어야 하므로, 남편이 앞인 묶음의 수 $0$, $1$, …, $${k}$에 따라 묶음 안의 차례는 $${k + 1}$가지이다. 곱의 법칙에 의하여 $${fk}\\times ${k + 1}=${v}$이다.`,
        `남자끼리 이웃하는 때를 찾았으나 묶음 안의 차례를 바르게 세지 못했다.`,
        [`남편이 앞인 묶음의 수를 $0$부터 $${k}$까지 하나씩 정하면 묶음 안의 차례가 하나씩 정해지므로 $${k + 1}\\times ${fk}=${v}$이다.`, v],
        [`모든 묶음이 같은 차례인 경우만 세어 $${fk}\\times 2=${2 * fk}$로 구했다.`, 2 * fk],
        v,
      ),
  ][form]();
  return {
    branch: COUPLE_BRANCH[form],
    form,
    slots: [k],
    answer: `$${v}$`,
    steps: twoRows(
      `부부마다 두 사람을 한 묶음으로 보면 $${k}$개의 묶음을 한 줄로 세우고, 묶음마다 남편과 아내의 차례를 정하면 된다.`,
      blocks,
      middle,
      inner,
      `따라서 구하는 경우의 수는 $${v}$이다.`,
    ),
  };
}

const couples = spec({
  key: "couples-standing-together",
  format: "서술형",
  difficulty: "심화중",
  title: "부부끼리 이웃하는 줄",
  ability: "reasoning",
  plan: "부부를 묶음으로 보아 묶음을 세우는 경우를 세고, 조건에 맞는 묶음 안의 차례를 묶음 사이의 경계까지 따져 센 뒤 곱한다.",
  why: "묶음 안의 차례가 묶음 사이의 조건에 묶여 있어, 차례를 하나씩 곱하지 않고 맞는 꼴만 골라 세야 한다.",
  concepts: [4, 3],
  pre: [LINE_UP, PRODUCT_RULE],
  prompt: COUPLE_FORMS,
  args: [],
  more: {
    domain: "부부 k는 3~4쌍. 발문 틀 넷",
    when: "k가 3 이상이어야 가운데 묶음과 A, B 밖의 묶음이 있다.",
    branch: "남녀가 번갈아 / 양 끝이 남자 / 두 부부가 떨어짐 / 남자끼리 떨어짐",
    load: "여덟 명 이하",
    each: () => spread(grid([0, 1, 2, 3], span(3, 4)), "couples-standing-together"),
    twin: (form, k) => [`${form},${k}`, `v:${coupleValue(form, k)}`],
    audit: (form, k) => rowFault(tryMake(() => makeCouples(form, k))),
    count: 5,
  },
  make: (form: number, k: number) => makeCouples(form, k),
  check([k], form) {
    fresh();
    const K = int(k);
    need(K >= 2 && K <= 4, "부부의 수가 알맞지 않습니다.");
    const man = (x: number) => x % 2 === 0;
    const couple = (x: number) => Math.floor(x / 2);
    const paired = (p: readonly number[]) => range(0, K - 1).every((i) => next(p, 2 * i, 2 * i + 1));
    const N = 2 * K;
    const ok = [
      (p: readonly number[]) => p.every((x, i) => i === 0 || man(x) !== man(p[i - 1])),
      (p: readonly number[]) => man(p[0]) && man(p[N - 1]),
      (p: readonly number[]) =>
        p.every((x, i) => i === 0 || [couple(x), couple(p[i - 1])].sort().join() !== "0,1"),
      (p: readonly number[]) => p.every((x, i) => i === 0 || !(man(x) && man(p[i - 1]))),
    ][form];
    const valid = lines(range(0, N - 1)).filter((p) => paired(p) && ok(p));
    const order = kinds(valid, (p) => p.filter((_, i) => i % 2 === 0).map(couple).join());
    return res(valid.length, [order], [valid.length]);
  },
});

/* ── 심화상 객관식: 2인용 의자 ────────────────────────────────────────── */

const BENCH_HEAD =
  "두 사람이 앉는 긴 의자 $@$개가 한 줄로 놓여 있다. 의자의 자리 수와 같은 수의 학생이 한 자리에 한 명씩 앉을 때,";
const BENCH_FORMS = [
  `${BENCH_HEAD} 학생 A와 B는 같은 의자에 앉고 학생 C와 D는 같은 의자에 앉지 않는 경우의 수는?`,
  `${BENCH_HEAD} 학생 A와 B도, 학생 C와 D도 같은 의자에 앉지 않는 경우의 수는?`,
  `${BENCH_HEAD} 세 학생 A, B, C가 모두 다른 의자에 앉는 경우의 수는?`,
] as const;
const BENCH_BRANCH = ["한 쌍만 같은 의자", "두 쌍 모두 다른 의자", "세 명 모두 다른 의자"] as const;
const benchParts = (k: number) => {
  const n = 2 * k;
  const S = 2 * k * fact(n - 2);
  const D = 4 * k * (k - 1) * fact(n - 4);
  return { n, S, D };
};
const benchValue = (form: number, k: number) => {
  const { n, S, D } = benchParts(k);
  return [S - D, fact(n) - 2 * S + D, n * (n - 2) * (n - 4) * fact(n - 3)][form];
};

function makeBench(form: number, k: number, pick: At): HighCase {
  const { n, S, D } = benchParts(k);
  const [fn, f2, f3, f4] = [fact(n), fact(n - 2), fact(n - 3), fact(n - 4)];
  const v = benchValue(form, k);
  const same = `A와 B가 같은 의자에 앉는 경우는 의자 $${k}$개 가운데 하나를 고르고 그 의자에서 두 사람의 차례 $2$가지를 정한 뒤 나머지 $${n - 2}$명을 앉히므로 $${k}\\times 2\\times ${f2}=${S}$가지이다.`;
  const both = `A와 B, C와 D가 모두 같은 의자에 앉는 경우는 두 쌍이 앉을 의자를 차례로 고르는 $${k}\\times ${k - 1}=${k * (k - 1)}$가지, 의자마다 두 사람의 차례 $2\\times 2=4$가지, 나머지 $${n - 4}$명을 앉히는 $${f4}$가지이므로 $${k * (k - 1)}\\times 4\\times ${f4}=${D}$가지이다.`;
  const steps = [
    [same, both, `따라서 구하는 경우의 수는 $${S}-${D}=${v}$이다.`],
    [
      `학생 $${n}$명이 앉는 모든 경우는 $${factEq(n)}$가지이다. ${same} C와 D가 같은 의자에 앉는 경우도 $${S}$가지이다.`,
      both,
      `두 쌍이 모두 같은 의자에 앉는 경우는 두 번 빠지므로 한 번 더하면 구하는 경우의 수는 $${fn}-${S}-${S}+${D}=${v}$이다.`,
    ],
    [
      `A는 $${n}$자리 가운데 어디에나 앉을 수 있고, B는 A의 의자를 뺀 $${n - 2}$자리, C는 A, B의 의자를 뺀 $${n - 4}$자리에 앉을 수 있다.`,
      `나머지 $${n - 3}$명을 남은 자리에 앉히는 경우는 $${factEq(n - 3)}$가지이다.`,
      `따라서 구하는 경우의 수는 $${n}\\times ${n - 2}\\times ${n - 4}\\times ${f3}=${v}$이다.`,
    ],
  ][form];
  const k2 = 4 * k * k * f4;
  const slips = [
    [
      [S, `C와 D의 조건을 쓰지 않아 A와 B가 같은 의자에 앉는 경우의 수 $${S}$를 답으로 썼다.`],
      [S - D / 2, `두 쌍이 모두 같은 의자에 앉는 경우에서 C, D의 차례를 빠뜨려 $${S}-${D / 2}=${S - D / 2}$로 구했다.`],
      [(S - D) / 2, `A와 B의 차례를 빠뜨려 $${S - D}\\div 2=${(S - D) / 2}$로 구했다.`],
      [D, `두 쌍이 모두 같은 의자에 앉는 경우의 수 $${D}$를 답으로 썼다.`],
      [S - k2, `C, D가 앉을 의자를 A, B의 의자까지 $${k}$개로 보아 $${S}-${k2}=${S - k2}$로 구했다.`],
      [fn - S, `A와 B가 같은 의자에 앉지 않는 경우를 세어 $${fn}-${S}=${fn - S}$로 구했다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [S - 2 * D, `두 쌍이 모두 같은 의자에 앉는 경우를 두 번 빼어 $${S}-${2 * D}=${S - 2 * D}$로 구했다.`],
      [2 * k, `A와 B가 앉을 의자와 차례만 세고 나머지 학생을 앉히는 경우를 곱하지 않아 $${k}\\times 2=${2 * k}$로 구했다.`],
    ],
    [
      [fn - 2 * S, `두 쌍이 모두 같은 의자에 앉는 경우를 더하지 않아 $${fn}-${2 * S}=${fn - 2 * S}$로 구했다.`],
      [fn - S, `한 쌍의 조건만 생각해 $${fn}-${S}=${fn - S}$로 구했다.`],
      [fn - 2 * S + D / 2, `두 쌍이 모두 같은 의자에 앉는 경우에서 한 쌍의 차례를 빠뜨려 $${fn}-${2 * S}+${D / 2}=${fn - 2 * S + D / 2}$로 구했다.`],
      [fn - 2 * S + 2 * D, `두 쌍이 모두 같은 의자에 앉는 경우를 두 번 더해 $${fn}-${2 * S}+${2 * D}=${fn - 2 * S + 2 * D}$로 구했다.`],
      [2 * S - D, `같은 의자에 앉는 쌍이 하나라도 있는 경우를 세어 $${2 * S}-${D}=${2 * S - D}$로 구했다.`],
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [fn - D, `두 쌍이 모두 같은 의자에 앉는 경우만 빼어 $${fn}-${D}=${fn - D}$로 구했다.`],
      [fn - 2 * S - D, `두 쌍이 모두 같은 의자에 앉는 경우를 더하지 않고 한 번 더 빼어 $${fn}-${2 * S}-${D}=${fn - 2 * S - D}$로 구했다.`],
    ],
    [
      [fn, `조건을 쓰지 않아 $${factEq(n)}$으로 구했다.`],
      [P(k, 3) * f3, `의자 안의 두 자리를 가르지 않아 의자를 고르는 $${P(k, 3)}$가지에 $${f3}$가지를 곱해 $${P(k, 3)}\\times ${f3}=${P(k, 3) * f3}$으로 구했다.`],
      [n * (n - 2) * (n - 2) * f3, `C가 A의 의자만 피하면 된다고 보아 $${n}\\times ${n - 2}\\times ${n - 2}\\times ${f3}=${n * (n - 2) * (n - 2) * f3}$으로 구했다.`],
      [S, `A와 B가 같은 의자에 앉는 경우의 수 $${S}$를 답으로 썼다.`],
      [(n - 2) * (n - 4) * f3, `A가 앉는 경우를 빠뜨려 $${n - 2}\\times ${n - 4}\\times ${f3}=${(n - 2) * (n - 4) * f3}$으로 구했다.`],
      [n * (n - 2) * (n - 4) * f4, `나머지 학생의 수를 $${n - 4}$명으로 잘못 세어 $${n}\\times ${n - 2}\\times ${n - 4}\\times ${f4}=${n * (n - 2) * (n - 4) * f4}$로 구했다.`],
      [n * (n - 1) * (n - 4) * f3, `B는 A가 앉은 자리만 피하면 된다고 보아 $${n}\\times ${n - 1}\\times ${n - 4}\\times ${f3}=${n * (n - 1) * (n - 4) * f3}$으로 구했다.`],
      [n * (n - 2) * (n - 3) * f3, `C가 앉을 수 있는 자리를 A, B의 의자 가운데 하나만 빼어 $${n - 3}$자리로 세어 $${n}\\times ${n - 2}\\times ${n - 3}\\times ${f3}=${n * (n - 2) * (n - 3) * f3}$으로 구했다.`],
    ],
  ][form] as [number, string][];
  return {
    branch: BENCH_BRANCH[form],
    form,
    slots: [k],
    answer: `$${v}$`,
    steps,
    wrong: placed(v, slips, pick, fn),
  };
}

const benches = spec({
  key: "two-seat-benches",
  format: "객관식",
  difficulty: "심화상",
  title: "두 사람이 앉는 긴 의자에 앉는 경우",
  ability: "reasoning",
  plan: "같은 의자에 앉는 쌍을 의자 고르기와 의자 안의 차례로 세고, 두 쌍의 조건은 두 번 빠진 경우를 더하며, 서로 다른 의자는 앞사람의 의자를 빼어 차례로 센다.",
  why: "의자라는 단위와 자리라는 단위를 갈라 세고, 두 조건이 겹치는 경우를 따져야 한다.",
  concepts: [4, 3],
  pre: [LINE_UP, PRODUCT_RULE, SUM_RULE],
  prompt: BENCH_FORMS,
  args: [],
  more: {
    domain: "의자 k는 3~5개(학생 6~10명). 발문 틀 셋",
    when: "의자가 셋 이상이어야 세 명이 모두 다른 의자에 앉을 수 있다.",
    branch: "한 쌍만 같은 의자 / 두 쌍 모두 다른 의자 / 세 명 모두 다른 의자",
    load: "학생 열 명 이하",
    each: () => withAt(spread(grid([0, 1, 2], span(3, 5)), "two-seat-benches")),
    twin: (form, k) => [`${form},${k}`, `v:${benchValue(form, k)}`],
    count: 5,
  },
  make: (form: number, k: number, pick: At) => makeBench(form, k, pick),
  check([k], form) {
    fresh();
    const K = int(k);
    need(K >= 2 && K <= 5, "의자 수가 알맞지 않습니다.");
    const N = 2 * K;
    const bench = (s: number) => Math.floor(s / 2);
    // 이름이 있는 학생(A, B, C, D 또는 A, B, C)의 자리만 늘어놓고, 나머지 학생은 남은 자리에 모두 늘어놓는다.
    const named = form === 2 ? 3 : 4;
    const ok = [
      ([a, b, c, d]: readonly number[]) => bench(a) === bench(b) && bench(c) !== bench(d),
      ([a, b, c, d]: readonly number[]) => bench(a) !== bench(b) && bench(c) !== bench(d),
      ([a, b, c]: readonly number[]) => new Set([bench(a), bench(b), bench(c)]).size === 3,
    ][form];
    const seats = count(lines(range(0, N - 1), named), ok);
    const rest = lines(range(1, N - named)).length;
    return res(seats * rest);
  },
});

/* ── 심화상 단답형: 두 조건을 함께 맞추는 세 자리 수 ──────────────────── */

const MULT_HEAD =
  "$0$부터 $@$까지의 정수가 하나씩 적힌 카드 가운데에서 서로 다른 카드 세 장을 한 줄로 늘어놓아 만들 수 있는 세 자리 자연수 가운데";
const MULT_FORMS = [
  `${MULT_HEAD} $6$의 배수의 개수를 구하시오.`,
  `${MULT_HEAD} $3$의 배수이면서 홀수인 수의 개수를 구하시오.`,
  `${MULT_HEAD} $15$의 배수의 개수를 구하시오.`,
] as const;
const MULT_BRANCH = ["6의 배수", "3의 배수인 홀수", "15의 배수"] as const;
/** 합이 3의 배수인 서로 다른 세 숫자의 묶음 */
const tripleSets = (n: number) => {
  const out: number[][] = [];
  for (const a of range(0, n))
    for (const b of range(a + 1, n))
      for (const c of range(b + 1, n)) if ((a + b + c) % 3 === 0) out.push([a, b, c]);
  return out;
};
/** 묶음 하나로 만드는 수 가운데 일의 자리가 ok인 것의 개수(맨 앞자리 0 제외) */
const endingIn = (s: readonly number[], ok: (d: number) => boolean) =>
  s.filter(ok).reduce((t, d) => t + (s.filter((x) => x !== d).includes(0) ? 1 : 2), 0);
const multEnd = (form: number) =>
  [(d: number) => d % 2 === 0, (d: number) => d % 2 === 1, (d: number) => d === 0 || d === 5][form];
const multValue = (form: number, n: number) =>
  tripleSets(n).reduce((t, s) => t + endingIn(s, multEnd(form)), 0);

const twoConditionNumbers = spec({
  key: "multiples-with-last-digit",
  format: "단답형",
  difficulty: "심화상",
  title: "3의 배수와 일의 자리 조건을 함께 맞추는 수",
  ability: "reasoning",
  plan: "각 자리의 숫자의 합이 3의 배수인 묶음을 0이 든 것과 들지 않은 것으로 나누어 찾고, 묶음마다 일의 자리에 올 숫자를 정한 뒤 맨 앞자리에 0이 오지 않게 남은 두 숫자를 늘어놓는다.",
  why: "배수 판정으로 숫자의 묶음을 고르고, 일의 자리 조건과 0의 자리를 묶음마다 함께 따져야 한다.",
  concepts: [5, 2],
  pre: [PART_LINE, SUM_RULE, PRODUCT_RULE],
  prompt: MULT_FORMS,
  args: [],
  more: {
    domain: "카드 0~n(n은 5~7). 발문 틀 셋",
    when: "15의 배수는 카드에 5가 있어야 일의 자리가 5인 경우가 생긴다(n 5 이상).",
    branch: "6의 배수 / 3의 배수인 홀수 / 15의 배수",
    load: "묶음 스무 개 이하",
    each: () => spread(grid([0, 1, 2], span(5, 7)), "multiples-with-last-digit"),
    twin: (form, n) => [`${form},${n}`, `v:${multValue(form, n)}`],
    count: 5,
  },
  make(form: number, n: number): HighCase {
    const sets = tripleSets(n);
    const withZero = sets.filter((s) => s.includes(0));
    const noZero = sets.filter((s) => !s.includes(0));
    const end = multEnd(form);
    const zeroCount = withZero.reduce((t, s) => t + endingIn(s, end), 0);
    const plainCount = noZero.reduce((t, s) => t + endingIn(s, end), 0);
    const v = zeroCount + plainCount;
    need(v > 0 && zeroCount > 0 && plainCount > 0, "한쪽 묶음이 비었습니다.");
    const rule = [
      `$6$의 배수는 $3$의 배수이면서 짝수이므로 각 자리의 숫자의 합이 $3$의 배수이고 일의 자리가 짝수인 수이다.`,
      `각 자리의 숫자의 합이 $3$의 배수이고 일의 자리가 홀수인 수를 센다.`,
      `$15$의 배수는 $3$의 배수이면서 $5$의 배수이므로 각 자리의 숫자의 합이 $3$의 배수이고 일의 자리가 $0$ 또는 $5$인 수이다.`,
    ][form];
    const endName = ["짝수", "홀수", "$0$ 또는 $5$"][form];
    /** 묶음을 만드는 수의 개수로 모아 «묶음 수×개수»의 합으로 */
    const grouped = (list: readonly number[][]) => {
      const m = new Map<number, number>();
      for (const s of list) {
        const t = endingIn(s, end);
        if (t) m.set(t, (m.get(t) ?? 0) + 1);
      }
      return [...m].sort((a, b) => a[0] - b[0]);
    };
    const expr = (g: readonly (readonly [number, number])[]) =>
      g.map(([t, c]) => (c === 1 ? `${t}` : `${c}\\times ${t}`)).join("+");
    const term = (g: readonly (readonly [number, number])[], total: number) =>
      g.length === 1 && g[0][1] === 1 ? `${total}` : `${expr(g)}=${total}`;
    const gz = grouped(withZero);
    const gp = grouped(noZero);
    return {
      branch: MULT_BRANCH[form],
      form,
      slots: [n],
      answer: `$${v}$`,
      steps: [
        rule,
        `합이 $3$의 배수인 서로 다른 세 숫자의 묶음은 $0$이 든 것이 ${withZero.map(setT).join(", ")}의 $${withZero.length}$개, $0$이 없는 것이 ${noZero.map(setT).join(", ")}의 $${noZero.length}$개이다.`,
        `$0$이 없는 묶음은 일의 자리에 ${endName}인 숫자 하나를 놓고 남은 두 숫자를 $2$가지로 늘어놓으므로, 묶음마다 그런 숫자의 개수의 $2$배만큼 수를 만든다. 모두 더하면 $${term(gp, plainCount)}$개이다.`,
        `$0$이 든 묶음은 일의 자리에 $0$을 놓으면 남은 두 숫자를 $2$가지로 늘어놓고, $0$이 아닌 숫자를 놓으면 맨 앞자리에 $0$이 올 수 없어 $1$가지뿐이다. 모두 더하면 $${term(gz, zeroCount)}$개이다.`,
        `따라서 구하는 수의 개수는 $${sumT([plainCount, zeroCount])}$이다.`,
      ],
    };
  },
  check([n], form) {
    fresh();
    const N = int(n);
    need(N >= 3 && N <= 9, "카드가 알맞지 않습니다.");
    const M = [6, 3, 15][form];
    const ok = (d: readonly number[]) => {
      const x = d[0] * 100 + d[1] * 10 + d[2];
      return d[0] !== 0 && x % M === 0 && (form !== 1 || x % 2 === 1);
    };
    return res(count(lines(range(0, N), 3), ok));
  },
});

/* ── 심화상 서술형: 남녀가 섞인 임원 ──────────────────────────────────── */

const ROLE_HEAD =
  "남학생 $@$명과 여학생 $@$명 가운데에서 회장, 부회장, 총무, 서기를 한 명씩 뽑을 때,";
const ROLE_NOTE = "(단, 한 학생이 두 가지 이상의 역할을 맡지 않는다.)";
const ROLE_FORMS = [
  `${ROLE_HEAD} 남학생과 여학생이 적어도 한 명씩 뽑히는 경우의 수를 구하고, 그 과정을 서술하시오. ${ROLE_NOTE}`,
  `${ROLE_HEAD} 회장이 남학생이면 부회장은 여학생인 경우의 수를 구하고, 그 과정을 서술하시오. ${ROLE_NOTE}`,
  `${ROLE_HEAD} 여학생이 꼭 한 명만 뽑히는 경우의 수를 구하고, 그 과정을 서술하시오. ${ROLE_NOTE}`,
] as const;
const ROLE_BRANCH = ["남녀 모두 뽑힘", "회장이 남학생이면 부회장은 여학생", "여학생 한 명"] as const;
const roleValue = (form: number, a: number, b: number) => {
  const n = a + b;
  return [
    P(n, 4) - P0(a, 4) - P0(b, 4),
    a * b * P(n - 2, 2) + b * P(n - 1, 3),
    4 * b * P0(a, 3),
  ][form];
};

function makeRoles(form: number, a: number, b: number): HighCase {
  const n = a + b;
  const v = roleValue(form, a, b);
  const last = `따라서 구하는 경우의 수는 $${v}$이다.`;
  if (form === 0) {
    const [Pa, Pb] = [P0(a, 4), P0(b, 4)];
    const boys =
      a >= 4
        ? `남학생만 뽑히는 경우는 $${pEq(a, 4)}$가지`
        : `남학생이 $${a}$명뿐이어서 남학생만 뽑히는 경우는 없고`;
    const girls =
      b >= 4
        ? `여학생만 뽑히는 경우는 $${pEq(b, 4)}$가지이다`
        : `여학생이 $${b}$명뿐이어서 여학생만 뽑히는 경우는 없다`;
    const minus = [Pa, Pb].filter((x) => x > 0);
    return {
      branch: ROLE_BRANCH[0],
      form,
      slots: [a, b],
      answer: `$${v}$`,
      steps: twoRows(
        `네 역할을 서로 다른 학생이 한 명씩 맡으므로 학생을 역할에 늘어놓는 순열로 센다.`,
        row(
          `학생 $${n}$명 가운데 네 역할을 정하는 모든 경우는 $${pEq(n, 4)}$가지이다.`,
          `모든 경우를 세려 했으나 한 학생이 한 역할만 맡는다는 조건을 반영하지 못했다.`,
          [`회장부터 차례로 정하면 $${fallT(n, 4)}=${P(n, 4)}$가지이다.`, P(n, 4)],
          [`한 학생이 여러 역할을 맡을 수 있다고 보아 $${n}^{4}=${n ** 4}$가지로 셌다.`, n ** 4],
          P(n, 4),
        ),
        `이 가운데 남학생만 뽑히거나 여학생만 뽑히는 경우를 빼면 된다.`,
        row(
          `${boys}, ${girls}. 그러므로 구하는 경우의 수는 $${[P(n, 4), ...minus].join("-")}=${v}$이다.`,
          `빼야 할 경우를 찾았으나 남학생만 뽑히는 경우와 여학생만 뽑히는 경우를 바르게 세지 못했다.`,
          [`한 성별만 뽑히는 경우 $${sumT(minus)}$가지를 모든 경우에서 빼면 $${P(n, 4)}-${Pa + Pb}=${v}$이다.`, v],
          [`한 성별만 뽑히는 경우를 빼지 않고 더해 $${P(n, 4)}+${Pa + Pb}=${P(n, 4) + Pa + Pb}$로 구했다.`, P(n, 4) + Pa + Pb],
          v,
        ),
        last,
      ),
    };
  }
  if (form === 1) {
    const x = a * b * P(n - 2, 2);
    const y = b * P(n - 1, 3);
    return {
      branch: ROLE_BRANCH[1],
      form,
      slots: [a, b],
      answer: `$${v}$`,
      steps: twoRows(
        `회장이 남학생인 경우와 여학생인 경우로 나눈다. 두 경우는 겹치지 않고 모든 경우를 덮는다.`,
        row(
          `회장이 남학생이면 회장은 $${a}$가지, 부회장은 여학생 $${b}$가지, 총무와 서기는 남은 $${n - 2}$명 가운데 $${pEq(n - 2, 2)}$가지이므로 $${a}\\times ${b}\\times ${P(n - 2, 2)}=${x}$가지이다.`,
          `회장이 남학생인 경우를 나누었으나 부회장과 나머지 역할을 정하는 경우를 바르게 곱하지 못했다.`,
          [
            `회장이 남학생인 모든 경우 $${a}\\times ${P(n - 1, 3)}=${a * P(n - 1, 3)}$가지에서 부회장도 남학생인 $${a}\\times ${a - 1}\\times ${P(n - 2, 2)}=${a * (a - 1) * P(n - 2, 2)}$가지를 빼면 $${a * P(n - 1, 3)}-${a * (a - 1) * P(n - 2, 2)}=${x}$가지이다.`,
            x,
          ],
          [`총무와 서기를 정하는 경우를 곱하지 않아 $${a}\\times ${b}=${a * b}$가지로 셌다.`, a * b],
          x,
        ),
        `회장이 여학생이면 부회장에 대한 조건이 없다.`,
        row(
          `회장이 여학생이면 회장은 $${b}$가지, 부회장, 총무, 서기는 남은 $${n - 1}$명 가운데 $${pEq(n - 1, 3)}$가지이므로 $${b}\\times ${P(n - 1, 3)}=${y}$가지이고, 합의 법칙에 의하여 $${x}+${y}=${v}$이다.`,
          `회장이 여학생인 경우를 나누었으나 부회장에게 조건이 없음을 바르게 반영하지 못했다.`,
          [
            `회장이 여학생인 경우는 모든 경우 $${P(n, 4)}$가지에서 회장이 남학생인 $${a * P(n - 1, 3)}$가지를 뺀 $${P(n, 4)}-${a * P(n - 1, 3)}=${y}$가지이므로 $${x}+${y}=${v}$이다.`,
            v,
          ],
          [
            `회장이 여학생이면 부회장은 남학생이어야 한다고 보아 $${x}+${b}\\times ${a}\\times ${P(n - 2, 2)}=${x + a * b * P(n - 2, 2)}$로 구했다.`,
            x + a * b * P(n - 2, 2),
          ],
          v,
        ),
        last,
      ),
    };
  }
  return {
    branch: ROLE_BRANCH[2],
    form,
    slots: [a, b],
    answer: `$${v}$`,
    steps: twoRows(
      `여학생 한 명이 맡을 역할과 그 여학생을 먼저 정하고, 나머지 역할에 남학생을 정한다.`,
      row(
        `여학생이 맡을 역할은 네 역할 가운데 하나이고 그 역할을 맡을 여학생은 $${b}$가지이므로 $4\\times ${b}=${4 * b}$가지이다.`,
        `여학생 한 명을 정했으나 그 여학생이 맡을 역할을 정하지 않았다.`,
        [`여학생을 먼저 $${b}$가지로 정하고 그 여학생의 역할을 $4$가지로 정하면 $${b}\\times 4=${4 * b}$가지이다.`, 4 * b],
        [`여학생이 맡을 역할을 정하지 않아 $${b}$가지로 셌다.`, b],
        4 * b,
      ),
      `나머지 세 역할은 남학생 $${a}$명 가운데 세 명이 맡는다.`,
      row(
        `세 역할을 남학생이 맡는 경우는 $${pEq(a, 3)}$가지이므로 곱의 법칙에 의하여 $${4 * b}\\times ${P(a, 3)}=${v}$이다.`,
        `남학생이 맡는 경우를 세었으나 앞의 경우와 곱하지 못했다.`,
        [`남학생이 맡을 세 역할을 차례로 정하면 $${fallT(a, 3)}=${P(a, 3)}$가지이므로 $${4 * b}\\times ${P(a, 3)}=${v}$이다.`, v],
        [`나머지 세 역할을 남은 $${n - 1}$명 가운데 정해 $${4 * b}\\times ${P(n - 1, 3)}=${4 * b * P(n - 1, 3)}$으로 구했다.`, 4 * b * P(n - 1, 3)],
        v,
      ),
      last,
    ),
  };
}

const mixedOfficers = spec({
  key: "officers-by-gender",
  format: "서술형",
  difficulty: "심화상",
  title: "남녀 조건이 있는 임원 뽑기",
  ability: "reasoning",
  plan: "«적어도»는 한 성별만 뽑히는 경우를 빼고, «~이면»은 회장의 성별로 경우를 나누며, «꼭 한 명»은 그 사람의 역할을 먼저 정한다.",
  why: "조건의 말을 여사건 · 경우 나누기 · 자리 먼저 정하기 가운데 알맞은 것으로 옮겨야 한다.",
  concepts: [2, 1],
  pre: [ROLES, SUM_RULE, PRODUCT_RULE],
  prompt: ROLE_FORMS,
  args: [],
  more: {
    domain: "남학생 a, 여학생 b는 2~6, 모두 10명 이하. 발문 틀 셋",
    when: "«적어도»는 한 성별이 넷 이상이어야 빼는 경우가 있고, «여학생 한 명»은 남학생이 셋 이상이다.",
    branch: "남녀 모두 뽑힘 / 회장이 남학생이면 부회장은 여학생 / 여학생 한 명",
    load: "학생 열 명 이하",
    each: () => spread(grid([0, 1, 2], span(2, 6), span(2, 6)), "officers-by-gender"),
    test: (form, a, b) =>
      (a + b > 10 && "학생이 많음") ||
      (form === 0 && Math.max(a, b) < 4 && "빼는 경우가 없음") ||
      (form === 2 && a < 3 && "남학생이 모자람"),
    twin: (form, a, b) => [
      form === 0 ? `0:${[a, b].sort().join(",")}` : `${form},${a},${b}`,
      `v:${roleValue(form, a, b)}`,
    ],
    audit: (form, a, b) => rowFault(tryMake(() => makeRoles(form, a, b))),
    count: 5,
  },
  make: (form: number, a: number, b: number) => makeRoles(form, a, b),
  check([a, b], form) {
    fresh();
    const [A, B] = [int(a), int(b)];
    const N = A + B;
    need(A >= 1 && B >= 1 && N <= 10, "학생 수가 알맞지 않습니다.");
    const boy = (x: number) => x < A;
    const all = lines(range(0, N - 1), 4);
    const ok = [
      (p: readonly number[]) => p.some(boy) && !p.every(boy),
      (p: readonly number[]) => !boy(p[0]) || !boy(p[1]),
      (p: readonly number[]) => count(p, (x) => !boy(x)) === 1,
    ][form];
    const valid = all.filter(ok);
    const first = [
      all.length,
      count(valid, (p) => boy(p[0])),
      kinds(valid, (p) => p.map((x) => (boy(x) ? "m" : `${x}`)).join()),
    ][form];
    return res(valid.length, [first], [valid.length]);
  },
});

export const xk02Extra: readonly HighSpec[] = [
  fixedPlaces,
  consecutivePerm,
  password,
  swapPairs,
  holdingDigits,
  bondAndOne,
  gridSeats,
  parityDigits,
  threeSubjects,
  extremeDigit,
  digitSumParity,
  couples,
  benches,
  twoConditionNumbers,
  mixedOfficers,
];
