/**
 * 심화하 · 객관식 (통합 — HC10301 곱의 법칙 · HC10302 순열) — 함숫값의 대소 조건이 붙은 X 에서 X 로의 일대일대응의 개수.
 * 꼴 0: k 이하의 x 에서 f(x)≥x. 꼴 1: 모든 x 에서 f(x)≥x−1. 꼴 2: 모든 x 에서 |f(x)−x|≤1.
 * 결정적인 판단(둘):
 * - 꼴 0 · 1: ① 큰 x 부터 정하면 앞에서 쓴 값이 모두 f(x)의 범위 안에 있어 가짓수가 늘 같다(작은 x 부터 정하면
 *   쓴 값이 범위 밖일 수 있다). ② 조건이 없는 원소(꼴 0 의 k 초과 · 꼴 1 의 1)는 남은 값으로 채운다.
 * - 꼴 2: ① f(x)≠x 인 가장 작은 x 를 a 라 하면 f(a)=a+1, f(a+1)=a 로 이웃한 두 수가 맞바뀐다. ② 그래서 f 는 겹치지
 *   않는 이웃 짝을 고르는 것과 같고, 짝의 수로 경우를 나눈다.
 * 오답 넷은 꼴마다 실수를 끝까지 계산한 값이다(audit 이 일대일대응을 모두 세어 정답과 다른지 확인).
 */
import { eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { C, fact, mathList, perms, upTo } from "./kit";

const HEAD =
  "$@$ 이하의 자연수 전체의 집합을 $X$라 할 때, $X$에서 $X$로의 일대일대응 $f$ 가운데";
const PROMPT = [
  `${HEAD} $@$ 이하의 모든 자연수 $x$에 대하여 $f(x)\\ge x$인 것의 개수는?`,
  `${HEAD} $X$의 모든 원소 $x$에 대하여 $f(x)\\ge x-1$인 것의 개수는?`,
  `${HEAD} $X$의 모든 원소 $x$에 대하여 $|f(x)-x|\\le 1$인 것의 개수는?`,
];
/** 꼴, X 의 원소 수 n, (꼴 0) 조건이 붙은 원소의 끝 k */
type A = [form: number, n: number, k: number, o: number];

/** 원소 v 개에서 이웃 짝을 겹치지 않게 고르는 방법의 수(1, 2, 3, 5, 8, …) */
const swaps = (v: number): number =>
  v <= 1 ? 1 : v === 2 ? 2 : swaps(v - 1) + swaps(v - 2);
const holds = (form: number, k: number) => (f: readonly number[]) =>
  f.every((v, i) => {
    const x = i + 1;
    return form === 0
      ? x > k || v >= x
      : form === 1
        ? v >= x - 1
        : Math.abs(v - x) <= 1;
  });
function countBij(form: number, n: number, k: number): number {
  let c = 0;
  for (const f of perms(n)) if (holds(form, k)(f)) c++;
  return c;
}

function answerOf(form: number, n: number, k: number): number {
  if (form === 0) return (n - k + 1) ** k * fact(n - k);
  if (form === 1) return 2 ** (n - 1);
  return swaps(n);
}
/** 짝의 작은 수로 나타낸, 겹치지 않는 짝 j 개의 모음 */
function pairSets(n: number, j: number): number[][] {
  const out: number[][] = [];
  const go = (start: number, acc: number[]) => {
    if (acc.length === j) {
      out.push(acc);
      return;
    }
    for (let a = start; a <= n - 1; a++) go(a + 2, [...acc, a]);
  };
  go(1, []);
  return out;
}

function wrongs(form: number, n: number, k: number): Wrong[] {
  const ans = answerOf(form, n, k);
  const out: Wrong[] = [];
  const add = (v: number, why: string) => {
    if (v > 0 && v !== ans && !out.some(([w]) => w === `$${v}$`))
      out.push([`$${v}$`, why]);
  };
  if (form === 0) {
    const r = n - k + 1;
    const q = fact(n - k);
    add(
      r ** k,
      `$${k}$ 이하의 원소의 함숫값을 정하는 $${r}^{${k}}=${r ** k}$가지만 세고, 나머지 원소 $${n - k}$개에 남은 값을 대응시키는 $${n - k}!=${q}$가지를 곱하지 않은 값이다.`,
    );
    let small = 1;
    for (let x = 1; x <= k; x++) small *= n - 2 * x + 2;
    add(
      small * q,
      `작은 $x$부터 정하면서 $f(x)\\ge x$인 값의 개수에서 앞에서 쓴 값의 개수를 늘 빼 $${Array.from({ length: k }, (_, i) => n - 2 * i).join("\\times ")}\\times ${q}=${small * q}$로 센 값이다. 앞에서 쓴 값은 $x$보다 작을 수 있어 범위 밖의 값까지 뺀 것이다.`,
    );
    add(
      (r - 1) ** k * q,
      `$f(x)\\ge x$를 $f(x)>x$로 읽어 큰 $x$부터 $${r - 1}$가지씩 세어 $${r - 1}^{${k}}\\times ${q}=${(r - 1) ** k * q}$로 센 값이다.`,
    );
    add(
      fact(n),
      `큰 $x$부터 정하면서 앞에서 쓴 값을 빼지 않고 $f(x)\\ge x$인 값의 개수를 곱해 $${Array.from({ length: k }, (_, i) => n - i).join("\\times ")}\\times ${q}=${fact(n)}$으로 센 값이다. 이것은 조건 없는 일대일대응의 개수와 같다.`,
    );
    add(
      r ** k + q,
      `$${k}$ 이하의 원소를 정하는 $${r ** k}$가지와 나머지를 채우는 $${q}$가지를 곱하지 않고 더해 $${r ** k}+${q}=${r ** k + q}$로 센 값이다. 두 단계는 잇달아 일어나므로 곱의 법칙을 쓴다.`,
    );
  } else if (form === 1) {
    add(
      2 ** n,
      `$f(1)$도 두 가지로 보아 $2^{${n}}=${2 ** n}$으로 센 값이다. $f(1)$은 남은 하나의 값으로 정해진다.`,
    );
    let all = n;
    for (let x = 2; x <= n; x++) all *= n - x + 2;
    add(
      all,
      `일대일대응임을 보지 않고 $f(x)\\ge x-1$인 값의 개수를 곱해 $${[n, ...Array.from({ length: n - 1 }, (_, i) => n - i)].join("\\times ")}=${all}$으로 센 값이다. 이것은 함수의 개수이다.`,
    );
    add(
      fact(n),
      `함숫값이 $1$ 이상이므로 $f(x)\\ge x-1$이 늘 성립한다고 보아 일대일대응을 모두 세어 $${n}!=${fact(n)}$으로 센 값이다. $f(${n})=1$처럼 조건을 어기는 것이 있다.`,
    );
    add(1, `$f(x)\\ge x-1$을 $f(x)\\ge x$로 읽어 항등함수 하나만 센 값이다.`);
    add(
      2 ** (n - 2),
      `$f(${n})\\ge ${n - 1}$을 $f(${n})=${n}$으로 보아 $f(${n})$를 한 가지로 세고 나머지만 두 가지씩 곱해 $2^{${n - 2}}=${2 ** (n - 2)}$로 센 값이다.`,
    );
  } else {
    add(
      2 ** (n - 1),
      `$f(x)\\ge x-1$만 보고 $f(x)\\le x+1$을 보지 않아 $2^{${n - 1}}=${2 ** (n - 1)}$으로 센 값이다.`,
    );
    add(
      4 * 3 ** (n - 2),
      `일대일대응임을 보지 않고 $f(1)$, $f(${n})$은 $2$가지, 나머지는 $3$가지씩으로 곱해 $2\\times 3^{${n - 2}}\\times 2=${4 * 3 ** (n - 2)}$로 센 값이다. 이것은 함수의 개수이다.`,
    );
    add(
      2 * swaps(n - 1),
      `$f(1)=2$이면 $f(2)=1$로 정해짐을 놓치고, $f(1)=2$인 경우도 $f(1)=1$인 경우와 같은 $${swaps(n - 1)}$가지로 보아 $2\\times ${swaps(n - 1)}=${2 * swaps(n - 1)}$로 센 값이다.`,
    );
    add(
      n,
      `맞바꾸는 짝이 하나까지인 경우만 세어 $1+${n - 1}=${n}$으로 센 값이다. 겹치지 않는 짝 둘 이상을 함께 맞바꾸는 경우가 빠졌다.`,
    );
    const most = Math.floor(n / 2);
    const terms = [1, n - 1];
    for (let j = 2; j <= most; j++) terms.push(C(n - 1, j));
    add(
      terms.reduce((a, b) => a + b, 0),
      `짝끼리 겹치지 않아야 함을 보지 않고 $${n - 1}$개의 이웃 짝에서 짝을 고르는 조합으로 세어 $${terms.join("+")}=${terms.reduce((a, b) => a + b, 0)}$로 센 값이다. 겹치는 두 짝은 함께 맞바꿀 수 없다.`,
    );
  }
  return out;
}

const shown = (all: Wrong[], o: number) =>
  all.filter((_, i) => i !== o).slice(0, 4);

export const bijIneq = spec<A>({
  key: "count-one-to-one-correspondences-with-value-bounds",
  format: "객관식",
  difficulty: "심화하",
  title: "함숫값의 대소 조건을 만족시키는 일대일대응의 개수",
  ability: "reasoning",
  plan: "f(x)의 범위가 x 에 따라 줄어드는 조건이면 큰 x 부터 정해 가짓수가 늘 같음을 쓰고, |f(x)−x|≤1 이면 이웃한 두 수를 맞바꾸는 짝의 수로 경우를 나눈다.",
  why: "큰 x 부터 정하면 앞에서 쓴 값이 모두 f(x)가 될 수 있는 값의 범위 안에 있어 뺄 개수가 정해지고, |f(x)−x|≤1 에서 자기 자신이 아닌 함숫값은 이웃과 맞바꾸는 꼴뿐이다.",
  concepts: [2],
  pre: ["h1-03-01-c2", "h1-03-02-c1"],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "꼴 0 (n, k) 은 (4, 2) · (5, 2) · (5, 3) · (6, 3), 꼴 1 은 n 이 4 · 5, 꼴 2 는 n 이 4 · 5 · 6",
    when: "오답 넷이 서로 다르고 정답과 다르다. 꼴 0 은 k 초과의 원소가 둘 이상(남은 값을 채우는 방법이 둘 이상) · 작은 x 부터 늘 빼는 오해가 양수.",
    branch: "꼴 0 k 이하에서 f(x)≥x / 꼴 1 f(x)≥x−1 / 꼴 2 |f(x)−x|≤1",
    load: "답 400 이하",
    each: function* () {
      const base = [
        [0, 4, 2],
        [1, 4, 0],
        [2, 4, 0],
        [0, 5, 3],
        [2, 5, 0],
        [1, 5, 0],
        [0, 5, 2],
        [2, 6, 0],
        [0, 6, 3],
      ];
      // 뺄 오답의 차례 o(5 이면 빼지 않음) — 정답 번호가 한쪽에 몰리지 않게 고르는 쪽이 고른다.
      for (const [form, n, k] of base)
        for (const o of [5, 0, 1, 2, 3, 4]) yield [form, n, k, o] as A;
    },
    test: (form, n, k, o) => {
      const ans = answerOf(form, n, k);
      const all = wrongs(form, n, k);
      return (
        (form === 0 && (n - k < 2 || n - 2 * k + 2 < 1) && "k 가 큼") ||
        (form !== 0 && k !== 0 && "k 는 꼴 0 에만") ||
        (ans > 400 && "답이 큼") ||
        (shown(all, o).length < 4 && "오답이 모자람") ||
        (o < 5 && all.length < 5 && "뺄 오답이 없음")
      );
    },
    audit: (form, n, k) => {
      const want = countBij(form, n, k);
      if (want !== answerOf(form, n, k)) return `직접 센 값 ${want} ≠ 공식`;
      if (wrongs(form, n, k).some(([w]) => w === `$${want}$`))
        return "오답이 정답과 같음";
      return false;
    },
    twin: (form, n, k) => `${form}|${n}|${k}`,
    same: (form, n, k) => [`h2f3:bij-ineq:${form}|${n}|${k}`],
    count: 8,
  },
  make(form, n, k, o) {
    const ans = answerOf(form, n, k);
    let steps: string[];
    if (form === 0) {
      const r = n - k + 1;
      const q = fact(n - k);
      const rest = upTo(n)
        .slice(k)
        .map((v) => `$${v}$`)
        .join(", ");
      const heads = upTo(k)
        .map((v) => `$f(${v})$`)
        .join(", ");
      steps = [
        `$${k}$ 이하의 원소의 함숫값을 큰 것부터 정한다. $f(${k})$는 $${k}$ 이상 $${n}$ 이하의 $${r}$가지이다.`,
        k === 2
          ? `$f(1)$은 $1$ 이상 $${n}$ 이하의 $${n}$개 가운데 하나이다. 앞에서 정한 $f(2)$는 $1$보다 커서 이 범위 안에 있으므로, 그것을 빼면 $f(1)$은 $${r}$가지이다.`
          : `$x<${k}$일 때 $f(x)$는 $x$ 이상 $${n}$ 이하의 $(${n}-x+1)$개 가운데 하나이다. 앞에서 정한 $x$보다 큰 원소 $(${k}-x)$개의 함숫값은 모두 $x$보다 커서 이 범위 안에 있으므로, 그것을 빼면 $f(x)$는 늘 $${r}$가지이다.`,
        `그러므로 ${heads}를 정하는 방법은 $${r}^{${k}}=${r ** k}$가지이다.`,
        `남은 $${n - k}$개의 값을 ${rest}에 하나씩 대응시키는 방법은 $${n - k}!=${q}$가지이다.`,
        `따라서 구하는 일대일대응의 개수는 $${r ** k}\\times ${q}=${ans}$이다.`,
      ];
    } else if (form === 1) {
      steps = [
        `큰 원소부터 함숫값을 정한다. $f(${n})$는 $${n - 1}$, $${n}$의 $2$가지이다.`,
        `$2\\le x\\le ${n - 1}$일 때 $f(x)$는 $x-1$ 이상 $${n}$ 이하의 $(${n}-x+2)$개 가운데 하나이다. 앞에서 정한 $x$보다 큰 원소 $(${n}-x)$개의 함숫값은 모두 $x$ 이상이어서 이 범위 안에 있으므로, 그것을 빼면 $f(x)$는 늘 $2$가지이다.`,
        `$f(1)$은 남은 하나의 값으로 정해진다.`,
        `따라서 구하는 일대일대응의 개수는 $2^{${n - 1}}=${ans}$이다.`,
      ];
    } else {
      const counts = [1, n - 1];
      const lines = [
        `없으면 $1$가지`,
        // 줄일 수가 둘 이하이면 다 쓴다(HC20303 검토 뒤-7).
        `하나이면 짝의 작은 수 ${n - 1 <= 4 ? mathList(upTo(n - 1)) : `$1$, $\\cdots$, $${n - 1}$`} 가운데 하나를 골라 $${n - 1}$가지`,
      ];
      for (let j = 2; pairSets(n, j).length; j++) {
        const sets = pairSets(n, j);
        counts.push(sets.length);
        lines.push(
          `${["", "", "둘", "셋"][j]}이면 ${sets.map((s) => `$\\{${s.join(", ")}\\}$`).join(", ")}의 $${sets.length}$가지`,
        );
      }
      steps = [
        `$|f(x)-x|\\le 1$이므로 $f(x)$는 $x-1$, $x$, $x+1$ 가운데 하나이다.`,
        `$f(x)\\ne x$인 가장 작은 $x$를 $a$라 하면, $a$보다 작은 원소는 자기 자신이 함숫값이므로 $f(a)=a+1$이다. $a$를 함숫값으로 가지는 원소는 $a-1$, $a$가 아니므로 $a+1$이고, $f(a+1)=a$이다. 이것을 되풀이하면 $f$는 이웃한 두 수의 함숫값을 서로 맞바꾸는 짝 몇 개로 정해지고, 짝끼리는 겹치지 않는다.`,
        `짝을 그 작은 수로 나타내면 짝의 작은 수는 $1$부터 $${n - 1}$까지이고 서로 $2$ 이상 차이 난다. 맞바꾸는 짝이 ${lines.join(", ")}이다.`,
        `따라서 구하는 일대일대응의 개수는 $${counts.join("+")}=${ans}$이다.`,
      ];
    }
    return {
      branch: ["꼴 0 k 이하에서 f(x)≥x", "꼴 1 f(x)≥x−1", "꼴 2 |f(x)−x|≤1"][
        form
      ],
      form,
      slots: form === 0 ? [String(n), String(k)] : [String(n)],
      answer: `$${ans}$`,
      steps,
      wrong: shown(wrongs(form, n, k), o),
    };
  },
  check(slots, form) {
    // 인쇄된 n(, k)로 X 에서 X 로의 일대일대응을 모두 돌려 조건을 만족하는 것을 센다.
    const [n, k] = slots.map(Number);
    need(n >= 2 && n <= 7, "범위 밖");
    if (form === 0) need(k >= 1 && k <= n, "범위 밖");
    const count = countBij(form, n, form === 0 ? k : 0);
    need(count > 0, "일대일대응이 없다");
    const facts =
      form === 0
        ? [eq(`${n - k}!`, num(fact(n - k)))]
        : form === 1
          ? [eq(`2^{${n - 1}}`, num(count))]
          : [];
    return res(num(count), facts);
  },
});
