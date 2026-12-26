/**
 * 응용 · 단답형 (통합 — HC10302 순열 · HC10303 조합) — 일대일함수 가운데 f(1)<f(2)<…<f(k) 인 것의 개수.
 * 결정적인 판단(둘): 대소가 정해진 k 개 원소의 함숫값은 Y 에서 k 개를 고르기만 하면 정해지고(조합), 일대일함수이므로
 * 나머지 원소는 고르고 남은 m−k 개의 값에 서로 다르게 보내야 한다(순열). 같은 묶음의 «조건이 없는 원소는 아무 값»
 * (orderPart)과 갈리는 자리가 이 둘째 판단이다.
 * 흔한 오해 «나머지 원소를 아무 값에나 보냄» · «대소를 보지 않고 일대일함수 전체를 셈» · «n 개를 골라 대소 원소에
 * 가장 작은 값을 줌»은 모든 문항에서 다른 답을 낸다(test).
 */
import { n as num, eq, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  C,
  P,
  cEq,
  cT,
  countFunctions,
  fact,
  natural,
  oneToOne,
  pEq,
  pT,
  rising,
  steady,
  upTo,
} from "./kit";

const COMB = "h1-03-03-c2";
const PERM = "h1-03-02-c2";

const CHAIN = [2, 3, 4].map((k) =>
  upTo(k)
    .map((i) => `f(${i})`)
    .join("<"),
);
/** X 의 원소 수 n, Y 의 원소 수 m, 대소를 거는 원소 수 k */
type A = [n: number, m: number, k: number];
const answerOf = (n: number, m: number, k: number) => C(m, k) * P(m - k, n - k);
function brute(n: number, m: number, k: number) {
  need(n >= k && m >= n, "일대일함수가 없거나 원소가 없다");
  return countFunctions(
    upTo(n),
    upTo(m),
    (f) => oneToOne(f) && rising(f.slice(0, k)),
  );
}

export const oneToOneOrder = spec<A>({
  key: "count-one-to-one-functions-with-partial-order",
  format: "단답형",
  difficulty: "응용",
  title: "몇 원소의 대소가 정해진 일대일함수의 개수",
  ability: "reasoning",
  plan: "대소가 정해진 원소의 함숫값을 Y 에서 조합으로 고르고, 나머지 원소는 남은 값에 서로 다르게 보내는 순열의 수를 곱한다.",
  why: "대소가 정해진 원소는 값을 고르기만 하면 자리가 정해지지만, 일대일함수이므로 나머지 원소는 이미 쓴 값을 피해 서로 다른 값으로 가야 한다.",
  concepts: [2, 1],
  pre: [COMB, PERM],
  bundle: "대소 조합",
  prompt: CHAIN.map(
    (c) =>
      `$@$ 이하의 자연수 전체의 집합을 $X$, $@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, $X$에서 $Y$로의 일대일함수 $f$ 가운데 $${c}$인 것의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "대소를 거는 원소 k 는 2 ~ 4, X 는 k+1 · k+2 이하의 자연수, Y 는 X 보다 크고 8 이하인 자연수 집합",
    when: "조건이 없는 원소가 하나 이상 있다. 나머지 원소를 아무 값에나 보낸 값 · 대소를 보지 않은 일대일함수의 수 · n 개를 골라 대소 원소에 가장 작은 값을 준 값이 답과 다르다. 답이 발문에 보이지 않는다.",
    branch: "조건이 없는 원소가 하나 / 둘",
    load: "답 10 이상 420 이하",
    each: () =>
      spread(
        grid([2, 3, 4], [1, 2], span(3, 8)).map(
          ([k, free, m]) => [k + free, m, k] as A,
        ),
        "h2-0303-one-to-one-order",
      ),
    test: (n, m, k) => {
      if (m < n) return "일대일함수가 없음";
      // X 와 Y 가 같은 집합이면 «X 에서 X 로의 일대일대응»이라 써야 해서 이 발문에 두지 않는다.
      if (m === n) return "X 와 Y 가 같음";
      const ans = answerOf(n, m, k);
      return (
        (ans > 420 && "답이 큼") ||
        (ans < 10 && "답이 작음") ||
        (C(m, k) * m ** (n - k) === ans &&
          "나머지를 아무 값에 보내도 같은 답") ||
        (P(m, n) === ans && "대소를 보지 않아도 같은 답") ||
        (C(m, n) * fact(n - k) === ans && "가장 작은 값을 주어도 같은 답") ||
        (echoes(`$${ans}$`, `${n} ${m} ${CHAIN[k - 2]}`) &&
          "답이 발문에 보임") ||
        (steady([String(n), String(m)], ([nt, mt]) => {
          const [a, b] = [natural(nt), natural(mt)];
          need(b >= a, "일대일함수가 없음");
          return `${answerOf(a, b, k)}|${P(b - k, a - k)}`;
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (n, m, k) => `${n}|${m}|${k}`,
    same: (n, m, k) => [`h2f3:chain11:${k}|${n - k}|${m}`],
    count: 10,
    // 묶음 «대소 조합»에 더하는 판단: 나머지 원소도 일대일이어야 한다. 빼면 나머지 원소를 아무 값에나 보낸 수가 된다.
    drop: (n, m, k) => `$${C(m, k) * m ** (n - k)}$`,
  },
  make(n, m, k) {
    const ans = answerOf(n, m, k);
    const head = upTo(k).map((i) => `$f(${i})$`);
    const free = upTo(n).slice(k);
    const freeNames = free.map((i) => `$f(${i})$`).join(", ");
    const word = ["", "", "두", "세", "네"][k];
    const rest = P(m - k, n - k);
    return {
      branch: n - k === 1 ? "조건이 없는 원소가 하나" : "조건이 없는 원소가 둘",
      form: k - 2,
      slots: [String(n), String(m)],
      answer: `$${ans}$`,
      steps: [
        `$${CHAIN[k - 2]}$이므로 $Y$의 원소 가운데 서로 다른 ${word} 수를 고르면 작은 것부터 차례로 ${head.join(", ")}의 값이 되는 한 가지로 정해진다. 그 방법의 수는 $${cEq(m, k)}$이다.`,
        free.length === 1
          ? `$f$는 일대일함수이므로 $f(${free[0]})$은 앞에서 고른 $${k}$개의 값과 달라야 한다. 따라서 $f(${free[0]})$은 남은 $${m - k}$개의 값 가운데 하나로 $${m - k}$가지이다.`
          : `$f$는 일대일함수이므로 ${freeNames}는 앞에서 고른 $${k}$개의 값과 다르고 서로도 달라야 한다. 따라서 남은 $${m - k}$개의 값 가운데 $${n - k}$개를 골라 차례로 놓는 순열의 수 $${pEq(m - k, n - k)}$이다.`,
        `곱의 법칙에 따라 구하는 함수의 개수는 $${C(m, k)}\\times ${rest}=${ans}$이다.`,
        `일대일함수 전체 $${pT(m, n)}=${P(m, n)}$개는 ${head.join(", ")}의 값을 서로 바꾼 것끼리 $${k}!=${fact(k)}$개씩 묶이고, 한 묶음에서 대소 조건을 만족하는 것은 하나뿐이므로 $${P(m, n)}\\div ${fact(k)}=${ans}$으로 구해도 된다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 X, Y 의 크기로 일대일함수를 모두 늘어놓아 대소 조건을 만족하는 것을 센다.
    const [n, m] = [natural(slots[0]), natural(slots[1])];
    const k = form + 2;
    const all = brute(n, m, k);
    const head = countFunctions(upTo(k), upTo(m), rising);
    // 나머지 n−k 개 원소를 남은 m−k 개의 값에 서로 다르게 보내는 방법의 수
    const rest = countFunctions(upTo(n - k), upTo(m - k), oneToOne);
    return res(num(all), [eq(cT(m, k), num(head)), num(rest)]);
  },
});
