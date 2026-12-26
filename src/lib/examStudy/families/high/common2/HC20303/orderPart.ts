/**
 * 기본 · 단답형 (통합 — HC10303 조합 · HC10301 곱의 법칙) — f(1)<f(2)<…<f(k) 이고 나머지 원소는 조건이 없는 함수의 개수.
 * 결정적인 판단(둘): 대소가 정해진 원소의 함숫값은 Y 에서 서로 다른 k 개를 고르기만 하면 작은 것부터 차례로 정해지고
 * (조합), 조건이 없는 원소는 Y 의 어느 원소로 가도 되므로 그 수를 곱한다(곱의 법칙).
 * 흔한 오해 «고른 값을 늘어놓는 순열로 센다» · «조건이 없는 원소를 빼먹는다» · «나머지 원소도 고른 값을 피한다» ·
 * «두 경우를 더한다»는 모든 문항에서 다른 답을 낸다(test).
 */
import { n as num, eq, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { C, P, cEq, cT, countFunctions, natural, upTo } from "./kit";

const COMB = "h1-03-03-c1";
const PRODUCT = "h1-03-01-c2";

/** 대소를 거는 원소의 수 k(2 · 3 · 4)마다의 조건 */
const CHAIN = [2, 3, 4].map((k) =>
  upTo(k)
    .map((i) => `f(${i})`)
    .join("<"),
);
/** X 의 원소 수 n, Y 의 원소 수 m, 대소를 거는 원소 수 k */
type A = [n: number, m: number, k: number];
const answerOf = (n: number, m: number, k: number) => C(m, k) * m ** (n - k);
function solveSlots(form: number, [nt, mt]: readonly string[]) {
  const [n, m] = [natural(nt), natural(mt)];
  const k = form + 2;
  need(n >= k, "대소를 거는 원소가 정의역에 없다");
  // 함수를 모두 늘어놓아 f(1)<f(2)<…<f(k)인 것을 센다.
  const all = countFunctions(upTo(n), upTo(m), (f) =>
    f.slice(0, k).every((v, i) => i === 0 || f[i - 1] < v),
  );
  const head = countFunctions(upTo(k), upTo(m), (f) =>
    f.every((v, i) => i === 0 || f[i - 1] < v),
  );
  return { all, head, rest: m ** (n - k), k };
}

export const orderPart = spec<A>({
  key: "count-functions-with-partial-order",
  format: "단답형",
  difficulty: "기본",
  title: "몇 원소의 대소가 정해진 함수의 개수",
  ability: "understanding",
  plan: "대소가 정해진 원소의 함숫값은 Y 에서 서로 다른 값을 고르는 조합의 수로 세고, 조건이 없는 원소의 함숫값의 수를 곱한다.",
  why: "대소가 정해진 원소의 함숫값은 고른 값을 작은 것부터 놓는 한 가지뿐이므로 조합으로 세고, 조건이 없는 원소는 따로 곱해야 한다.",
  concepts: [1],
  pre: [COMB, PRODUCT],
  bundle: "대소 조합",
  prompt: CHAIN.map(
    (c) =>
      `$@$ 이하의 자연수 전체의 집합을 $X$, $@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, $X$에서 $Y$로의 함수 $f$ 가운데 $${c}$인 것의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "대소를 거는 원소 k 는 2 ~ 4, X 는 k+1 · k+2 이하의 자연수, Y 는 k+1 ~ 8 이하의 자연수(k=2 이면 5 이하)",
    when: "조건이 없는 원소가 하나 이상 있다. Y 의 원소가 k 보다 많다. 순열로 센 값 · 조건이 없는 원소를 뺀 값 · 나머지 원소가 고른 값을 피한 값 · 더한 값이 답과 다르다. 답이 발문에 보이지 않는다.",
    branch: "조건이 없는 원소가 하나 / 둘",
    load: "답 300 이하",
    each: () =>
      spread(
        grid([2, 3, 4], [1, 2], span(3, 8))
          // 대소를 거는 원소가 둘인 조건이 고르는 열을 다 차지하지 않게 Y 를 5 이하로 둔다.
          .filter(([k, , m]) => k > 2 || m <= 5)
          .map(([k, free, m]) => [k + free, m, k] as A),
        "h2-0303-order-part",
      ),
    test: (n, m, k) => {
      if (m <= k) return "Y 의 원소가 모자람";
      const ans = answerOf(n, m, k);
      const slots = [String(n), String(m)];
      return (
        (ans > 300 && "답이 큼") ||
        (P(m, k) * m ** (n - k) === ans && "순열로 세도 같은 답") ||
        (C(m, k) === ans && "나머지 원소를 빼도 같은 답") ||
        (C(m, k) * (m - k) ** (n - k) === ans && "고른 값을 피해도 같은 답") ||
        (C(m, k) + m ** (n - k) === ans && "더해도 같은 답") ||
        (echoes(`$${ans}$`, `${slots.join(" ")} ${CHAIN[k - 2]}`) &&
          "답이 발문에 보임")
      );
    },
    twin: (n, m, k) => `${n}|${m}|${k}`,
    // 대소를 거는 원소의 수 · 조건이 없는 원소의 수 · Y 의 원소 수가 같으면 같은 문항이다(원소의 이름과 대소의 방향은
    // 답을 바꾸지 않는다).
    same: (n, m, k) => [`h2f3:chain:${k}|${n - k}|${m}`],
    count: 10,
    // 묶음 «대소 조합»에 더하는 판단: 조건이 없는 원소의 함숫값을 곱한다. 빼면 조합의 수만 남는다.
    drop: (_n, m, k) => `$${C(m, k)}$`,
  },
  make(n, m, k) {
    const ans = answerOf(n, m, k);
    const head = upTo(k).map((i) => `f(${i})`);
    const free = upTo(n).slice(k);
    const freeNames = free.map((i) => `$f(${i})$`).join(", ");
    const rest = m ** (n - k);
    const word = ["", "", "두", "세", "네"][k];
    return {
      branch: n - k === 1 ? "조건이 없는 원소가 하나" : "조건이 없는 원소가 둘",
      form: k - 2,
      slots: [String(n), String(m)],
      answer: `$${ans}$`,
      steps: [
        `$${head.join("<")}$이므로 $Y$의 원소 가운데 서로 다른 ${word} 수를 고르면 작은 것부터 차례로 ${head.map((h) => `$${h}$`).join(", ")}의 값이 되는 한 가지로 정해진다.`,
        `따라서 ${head.map((h) => `$${h}$`).join(", ")}의 값을 정하는 방법의 수는 $Y$의 원소 $${m}$개 가운데 $${k}$개를 고르는 조합의 수 $${cEq(m, k)}$이다.`,
        free.length === 1
          ? `$f(${free[0]})$은 대소 조건이 없으므로 $Y$의 원소 $${m}$개 가운데 어느 것이어도 되어 $${m}$가지이다.`
          : `${freeNames}는 대소 조건이 없으므로 각각 $Y$의 원소 $${m}$개 가운데 어느 것이어도 되어 $${m}\\times ${m}=${rest}$가지이다.`,
        `곱의 법칙에 따라 구하는 함수의 개수는 $${C(m, k)}\\times ${rest}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 X, Y 의 크기로 함수를 모두 늘어놓아 대소 조건을 만족하는 것을 센다.
    const { all, head, rest, k } = solveSlots(form, slots.map(String));
    const m = natural(slots[1]);
    return res(num(all), [eq(cT(m, k), num(head)), num(rest)]);
  },
});
