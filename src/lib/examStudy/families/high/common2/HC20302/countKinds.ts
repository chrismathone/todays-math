/**
 * 기본 · 단답형 — 원소의 개수가 주어진 두 집합 사이의 일대일함수 · 일대일대응 · 상수함수 · 함수의 개수.
 * 결정적인 판단: X 에서 Y 로의 함수는 n(Y)^n(X) 개, 일대일함수는 Y 의 원소를 서로 다르게 고르므로 ₙPₘ 개,
 * X 에서 X 로의 일대일대응은 n! 개, 상수함수는 «하나뿐인 값» 을 공역에서 고르므로 n(Y) 개이다.
 * 흔한 오류: 일대일함수를 n(Y)^n(X) 로 센다 · 상수함수를 n(X) 개로 센다 · 일대일대응을 nⁿ 으로 센다.
 * 순열은 공식으로만 쓴다(HC10302 의 판단을 다시 묻지 않는다).
 */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** 꼴: 0 일대일함수 + 상수함수 · 1 일대일대응 − 상수함수 · 2 함수 − 일대일함수 */
type A = [form: number, m: number, k: number];
const perm = (k: number, m: number) => {
  let v = 1;
  for (let i = 0; i < m; i++) v *= k - i;
  return v;
};
const fact = (k: number) => perm(k, k);
function parts(form: number, m: number, k: number) {
  if (form === 0)
    return {
      a: perm(k, m),
      b: k,
      answer: perm(k, m) + k,
      slip: k ** m + k,
      slip2: perm(k, m) + m,
    };
  if (form === 1)
    return {
      a: fact(k),
      b: k,
      answer: fact(k) - k,
      slip: k ** k - k,
      slip2: fact(k) - 1,
    };
  return {
    a: k ** m,
    b: perm(k, m),
    answer: k ** m - perm(k, m),
    slip: m ** k - perm(k, m),
    slip2: k ** m - perm(m, m),
  };
}
/** 원소는 영문자 — 수로 쓰면 답이 원소와 같아지는 일이 잦다. 함수의 이름 f 와 겹치지 않게 다섯까지. */
const LETTERS = ["a", "b", "c", "d", "e"];
const setText = (k: number) => LETTERS.slice(0, k).join(", ");
const PROMPTS = [
  "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 $X$에서 $Y$로의 일대일함수의 개수를 $p$, 상수함수의 개수를 $q$라 할 때, $p+q$의 값을 구하시오.",
  "집합 $X=\\{@\\}$에 대하여 $X$에서 $X$로의 일대일대응의 개수를 $p$, 상수함수의 개수를 $q$라 할 때, $p-q$의 값을 구하시오.",
  "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 $X$에서 $Y$로의 함수 가운데 일대일함수가 아닌 것의 개수를 구하시오.",
];

export const countKinds = spec<A>({
  key: "count-one-to-one-bijection-constant",
  format: "단답형",
  difficulty: "기본",
  title: "일대일함수 · 일대일대응 · 상수함수의 개수",
  ability: "calculation",
  plan: "정의역의 원소마다 공역에서 값을 고르는 방법을 센다 — 일대일이면 서로 다르게, 상수함수이면 한 값만 고른다.",
  why: "일대일함수는 정의역의 원소에 공역의 원소를 서로 다르게 대응시키고, 상수함수는 공역의 원소 하나를 모든 원소에 대응시킨다.",
  concepts: [1, 4, 6],
  pre: [FUNC, RANGE],
  bundle: "뜻으로 값 정하기",
  prompt: PROMPTS,
  args: [],
  more: {
    domain:
      "n(X) 3 · 4, n(Y) 4 · 5(일대일함수가 있도록 n(X) < n(Y)), X 에서 X 로는 n(X) 3 ~ 5. 원소는 영문자",
    // n(X)=2 이면 일대일함수가 아닌 함수는 상수함수뿐이고, p+q 가 함수 전체의 개수와 같아진다 — 가려 세지 않아도 맞는다.
    when: "흔한 오류 둘의 답 · 함수 전체를 센 값 · 상수함수만 센 값이 정답과 다르다.",
    branch:
      "일대일함수와 상수함수 / 일대일대응과 상수함수 / 일대일함수가 아닌 함수",
    load: "답 600 이하",
    each: () => {
      const out: A[] = [];
      for (const k of [3, 4, 5]) out.push([1, k, k]);
      for (const [m, k] of [
        [3, 4],
        [3, 5],
        [4, 5],
      ]) {
        out.push([0, m, k]);
        out.push([2, m, k]);
      }
      return out;
    },
    test: (form, m, k) => {
      const v = parts(form, m, k);
      return (
        (v.answer > 600 && "답이 큼") ||
        ((v.slip === v.answer || v.slip2 === v.answer) && "오류의 답이 같음") ||
        // 두 집합의 꼴(0 · 2)에 둔다. X 에서 X 로의 꼴은 1차 검토에서 통과한 세 문항(n=3 · 4 · 5)을 그대로 둔다.
        (form !== 1 && v.answer === k ** m && "함수 전체를 센 값과 같음") ||
        (form !== 1 && v.answer === k && "상수함수만 센 값과 같음") ||
        (form !== 1 && m < 3 && "X 의 원소가 둘") ||
        (v.answer <= 0 && "답이 양수가 아님")
      );
    },
    twin: (form, m, k) => `${form}|${m}|${k}`,
    same: (form, m, k) => [`h2f2:count-kinds:${form}|${m}|${k}`],
    count: 8,
    drop: (form, m, k) => `$${parts(form, m, k).slip}$`,
  },
  make(form, m, k) {
    const v = parts(form, m, k);
    const [X, Y] = [setText(m), setText(k)];
    if (form === 1)
      return {
        form,
        branch: "일대일대응과 상수함수",
        slots: [X],
        answer: `$${v.answer}$`,
        steps: [
          `$X$에서 $X$로의 일대일대응은 $X$의 원소 $${k}$개에 $X$의 원소를 서로 다르게 하나씩 대응시키므로 $p=${Array.from({ length: k }, (_, i) => k - i).join("\\times ")}=${v.a}$이다.`,
          `상수함수는 모든 원소에 대응하는 하나의 값을 $X$의 원소 $${k}$개 가운데에서 고르므로 $q=${k}$이다.`,
          `따라서 $p-q=${v.a}-${k}=${v.answer}$이다.`,
        ],
      };
    const one = Array.from({ length: m }, (_, i) => k - i).join("\\times ");
    if (form === 0)
      return {
        form,
        branch: "일대일함수와 상수함수",
        slots: [X, Y],
        answer: `$${v.answer}$`,
        steps: [
          `일대일함수는 $X$의 원소 $${m}$개에 $Y$의 원소를 서로 다르게 대응시키므로 $p=${one}=${v.a}$이다.`,
          `상수함수는 하나의 값을 공역 $Y$의 원소 $${k}$개 가운데에서 고르므로 $q=${k}$이다.`,
          `따라서 $p+q=${v.a}+${k}=${v.answer}$이다.`,
        ],
      };
    return {
      form,
      branch: "일대일함수가 아닌 함수",
      slots: [X, Y],
      answer: `$${v.answer}$`,
      steps: [
        `$X$의 원소 $${m}$개마다 $Y$의 원소 $${k}$개 가운데 하나를 대응시키므로 함수의 개수는 $${k}^${m}=${v.a}$이다.`,
        `일대일함수는 $X$의 원소에 $Y$의 원소를 서로 다르게 대응시키므로 $${one}=${v.b}$개이다.`,
        `따라서 일대일함수가 아닌 것의 개수는 $${v.a}-${v.b}=${v.answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 집합의 원소의 개수를 세어 공식으로 다시 구한다.
    const count = (t: string) =>
      String(t)
        .split(",")
        .filter((c) => c.trim()).length;
    const m = count(String(slots[0]));
    const k = form === 1 ? m : count(String(slots[1]));
    need(form === 1 || m < k, "일대일함수가 없다");
    const v = parts(Number(form), m, k);
    return res(n(v.answer), form === 2 ? [] : [eq("p", v.a), eq("q", k)]);
  },
});
