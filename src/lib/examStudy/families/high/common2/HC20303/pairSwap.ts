/**
 * 심화중 · 단답형 (통합 — HC10303 조합 · HC10301 합의 법칙) — «f(a)=b 이면 f(b)=a»인 X 에서 X 로의 함수의 개수.
 * 꼴 0: 그 조건만. 꼴 1: 더해 f(1)≠1. 꼴 2: 더해 f(1)≠1, f(2)≠2.
 * 결정적인 판단(둘):
 * ① 조건에서 각 원소는 자기 자신이 함숫값이거나 다른 원소 하나와 짝을 이루어 함숫값을 맞바꾼다 — f 는 겹치지 않는
 *    짝을 고르는 방법으로 정해진다.
 * ② 꼴 0 은 짝의 수로 나누어 세되 짝을 고르는 순서를 나눈다(j!). 꼴 1 은 1 의 짝을 먼저 정하고 나머지를 같은 방법으로,
 *    꼴 2 는 1 의 짝이 2 인지 아닌지로 나눈다.
 * 흔한 오해(짝의 순서를 나누지 않음 · 항등함수만 뺌 · 나머지를 아무 일대일대응으로 봄 · f(1)=2 인 경우를 빠뜨림)는
 * 모든 문항에서 다른 답을 낸다(test).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { cT, fact, pairings, pairingsAll, perms } from "./kit";

const HEAD =
  "$@$ 이하의 자연수 전체의 집합을 $X$라 할 때, $X$에서 $X$로의 함수 $f$가 $X$의 임의의 두 원소 $a$, $b$에 대하여 $f(a)=b$이면 $f(b)=a$를 만족시킨다.";
const PROMPT = [
  `${HEAD} 이러한 함수 $f$의 개수를 구하시오.`,
  `${HEAD} $f(1)\\ne 1$인 함수 $f$의 개수를 구하시오.`,
  `${HEAD} $f(1)\\ne 1$, $f(2)\\ne 2$인 함수 $f$의 개수를 구하시오.`,
];
/** 꼴, X 의 원소 수 n */
type A = [form: number, n: number];

const inv = pairingsAll;
function answerOf(form: number, n: number): number {
  if (form === 0) return inv(n);
  if (form === 1) return (n - 1) * inv(n - 2);
  return inv(n - 2) + (n - 2) * (n - 3) * inv(n - 4);
}
/** 오해로 끝까지 센 값 */
function errorsOf(form: number, n: number): number[] {
  if (form === 0) {
    let noDiv = 0;
    for (let j = 0; 2 * j <= n; j++) noDiv += pairings(n, j) * fact(j);
    return [noDiv, inv(n) - 1, 1 + pairings(n, 1)];
  }
  if (form === 1) return [inv(n) - 1, (n - 1) * fact(n - 2)];
  // f(1)=2 인 경우를 빠뜨림 · 그 경우만 셈 · f(2)≠2 를 보지 않음 · 2 의 짝에서 1 의 짝을 빼지 않음
  return [
    (n - 2) * (n - 3) * inv(n - 4),
    inv(n - 2),
    (n - 1) * inv(n - 2),
    inv(n - 2) + (n - 2) * (n - 2) * inv(n - 4),
  ];
}
/** 나머지 원소 m 개에서 짝을 고르는 방법을 센 한 문장 — «… 짝이 없으면 1가지, 하나이면 … 모두 T가지이다.» */
function pairingText(m: number, rest = "나머지"): string {
  if (m === 0) return "남은 원소는 없다.";
  if (m === 1)
    return `${rest} 원소 하나는 자기 자신이 함숫값이므로 $1$가지이다.`;
  return `${rest} $${m}$개의 원소에서 짝을 고르는 방법은 ${pairingParts(m)}로 모두 $${inv(m)}$가지이다.`;
}
/** «짝이 없으면 1가지, 하나이면 ₘC₂=…가지, 둘이면 …가지» */
function pairingParts(m: number): string {
  const parts: string[] = ["짝이 없으면 $1$가지"];
  for (let j = 1; 2 * j <= m; j++) {
    const word = ["", "하나", "둘", "셋"][j];
    const cs = Array.from({ length: j }, (_, i) => cT(m - 2 * i, 2));
    const v = pairings(m, j);
    parts.push(
      j === 1
        ? `${word}이면 $${cs[0]}=${v}$가지`
        : `${word}이면 $\\dfrac{${cs.join("\\times ")}}{${j}!}=${v}$가지`,
    );
  }
  return parts.join(", ");
}

export const pairSwap = spec<A>({
  key: "count-functions-swapping-pairs",
  format: "단답형",
  difficulty: "심화중",
  title: "f(a)=b 이면 f(b)=a 인 함수의 개수",
  ability: "reasoning",
  plan: "조건을 «각 원소는 자기 자신이 함숫값이거나 다른 원소 하나와 함숫값을 맞바꾼다»로 바꾸어 겹치지 않는 짝을 고르는 방법을 센다.",
  why: "f(a)=b 이면 f(b)=a 이므로 a 와 b 는 서로의 함숫값이 되고, 한 원소의 함숫값은 하나뿐이라 짝은 겹치지 않는다.",
  concepts: [2],
  pre: ["h1-03-03-c1", "h1-03-01-c1"],
  prompt: PROMPT,
  args: [],
  more: {
    domain: "꼴 0 은 n 이 4 · 5 · 6, 꼴 1 은 5 · 6 · 7, 꼴 2 는 4 · 5 · 6 · 7",
    when: "오해의 답이 모두 정답과 다르다(꼴 1 의 n=4 는 «나머지를 아무 일대일대응으로 봄»이 정답과 같아 뺀다).",
    branch: "꼴 0 조건만 / 꼴 1 f(1)≠1 / 꼴 2 f(1)≠1, f(2)≠2",
    load: "답 200 이하",
    each: function* () {
      const list: A[] = [
        [0, 4],
        [1, 5],
        [2, 4],
        [0, 5],
        [1, 6],
        [2, 5],
        [0, 6],
        [2, 6],
        [1, 4],
        [1, 7],
        [2, 7],
      ];
      yield* list;
    },
    test: (form, n) => {
      const ans = answerOf(form, n);
      return (
        (ans > 200 && "답이 큼") ||
        (errorsOf(form, n).includes(ans) && "오해가 정답을 냄") ||
        (echoes(`$${ans}$`, `${n}`) && "답이 발문에 보임")
      );
    },
    audit: (form, n) => {
      let want = 0;
      for (const f of perms(n)) {
        if (!f.every((b, i) => f[b - 1] === i + 1)) continue;
        if (form >= 1 && f[0] === 1) continue;
        if (form === 2 && f[1] === 2) continue;
        want++;
      }
      return (
        want !== answerOf(form, n) &&
        `직접 센 값 ${want} ≠ ${answerOf(form, n)}`
      );
    },
    twin: (form, n) => `${form}|${n}`,
    same: (form, n) => [`h2f3:pair-swap:${form}|${n}`],
    count: 9,
  },
  make(form, n) {
    const ans = answerOf(form, n);
    const head = `$f(a)=b$이면 $f(b)=a$이므로, $X$의 각 원소 $a$는 $f(a)=a$이거나 다른 원소 $b$와 짝을 이루어 $f(a)=b$, $f(b)=a$이다. 한 원소의 함숫값은 하나뿐이므로 짝끼리는 겹치지 않고, $f$는 서로 겹치지 않는 짝을 고르는 방법으로 정해진다.`;
    let steps: string[];
    if (form === 0) {
      const parts: number[] = [];
      for (let j = 0; 2 * j <= n; j++) parts.push(pairings(n, j));
      steps = [
        head,
        `짝의 수로 나누어 센다. 짝을 하나씩 차례로 고르면 같은 짝들을 고르는 순서만큼 겹쳐 세므로, 짝이 둘이면 $2!=2$로${n >= 6 ? ", 셋이면 $3!=6$으로" : ""} 나눈다.`,
        `${pairingParts(n)}이다.`,
        `따라서 구하는 함수의 개수는 $${parts.join("+")}=${ans}$이다.`,
      ];
    } else if (form === 1) {
      steps = [
        head,
        `$f(1)\\ne 1$이므로 $1$은 다른 원소 $a$와 짝을 이룬다. $a$는 $2$부터 $${n}$까지의 $${n - 1}$가지이고, 그때 $f(a)=1$이다.`,
        pairingText(n - 2),
        `따라서 구하는 함수의 개수는 $${n - 1}\\times ${inv(n - 2)}=${ans}$이다.`,
      ];
    } else {
      const first = inv(n - 2);
      const second = (n - 2) * (n - 3) * inv(n - 4);
      steps = [
        head,
        `$f(1)\\ne 1$이므로 $1$은 다른 원소와 짝을 이룬다. 그 원소가 $2$인지 아닌지로 나눈다.`,
        `$f(1)=2$이면 $f(2)=1$이므로 $f(2)\\ne 2$도 성립한다. ${pairingText(n - 2)}`,
        `$1$의 짝이 $2$가 아니면 그 짝은 $3$부터 $${n}$까지의 $${n - 2}$가지이다. 또 $f(2)\\ne 2$이므로 $2$도 짝을 이루는데, 그 짝은 $1$도 $1$의 짝도 아니므로 $${n - 3}$가지이다. ${pairingText(n - 4)} 그러므로 이 경우는 $${n - 2}\\times ${n - 3}\\times ${inv(n - 4)}=${second}$가지이다.`,
        `따라서 구하는 함수의 개수는 $${first}+${second}=${ans}$이다.`,
      ];
    }
    return {
      branch: ["꼴 0 조건만", "꼴 1 f(1)≠1", "꼴 2 f(1)≠1, f(2)≠2"][form],
      form,
      slots: [String(n)],
      answer: `$${ans}$`,
      steps,
    };
  },
  check(slots, form) {
    // 인쇄된 n 으로 X 에서 X 로의 함수를 모두 돌려 조건을 만족하는 것을 센다. 조건을 만족하면 일대일대응이므로 순열만 본다.
    const n = Number(slots[0]);
    need(n >= 2 && n <= 8, "범위 밖");
    let count = 0;
    for (const f of perms(n)) {
      if (!f.every((b, i) => f[b - 1] === i + 1)) continue;
      if (form >= 1 && f[0] === 1) continue;
      if (form === 2 && f[1] === 2) continue;
      count++;
    }
    need(count > 0, "함수가 없다");
    const facts =
      form === 0
        ? [eq(cT(n, 2), num(pairings(n, 1)))]
        : form === 1
          ? [eq(`${n - 1}\\times ${inv(n - 2)}`, num(count))]
          : [eq(`${inv(n - 2)}+${count - inv(n - 2)}`, num(count))];
    return res(num(count), facts);
  },
});
