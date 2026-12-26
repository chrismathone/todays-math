/**
 * 심화하 · 단답형 (통합 — HC10303 조합 · HC20207 포함배제) — 치역의 원소의 개수가 r 인 함수의 개수.
 * 결정적인 판단(둘): ① 치역이 될 r 개를 공역에서 고른다(조합). ② 고른 집합 R 위로 가는 함수 — R 의 원소를 모두 함숫값으로
 * 가지는 것 — 만 센다: R 로의 함수 전체에서 R 의 원소가 빠진 것을 뺀다(포함배제). f(1)=a 가 붙은 꼴은 a 가 치역에 들므로
 * 나머지 r−1 개만 고르고, f(1)=a 를 놓은 채 나머지 원소가 R 의 다른 원소를 모두 채워야 한다.
 * 흔한 오해 «R 로의 함수를 모두 셈(r^n)» · «일대일처럼 r! 만 곱함» · «f(1)=a 를 보지 않음»은 모든 문항에서 다른 답을 낸다(test).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  C,
  cEq,
  cT,
  countFunctions,
  fact,
  ieText,
  onto,
  ontoFixed,
  upTo,
} from "./kit";

const COMB = "h1-03-03-c1";

const HEAD =
  "$@$ 이하의 자연수 전체의 집합을 $X$, $@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, $X$에서 $Y$로의 함수 $f$ 가운데";
const PROMPT = [
  `${HEAD} 치역의 원소의 개수가 $@$인 것의 개수를 구하시오.`,
  `${HEAD} 치역의 원소의 개수가 $@$이고 $f(1)=@$인 것의 개수를 구하시오.`,
];
/** X 의 원소 수 n, Y 의 원소 수 m, 치역의 원소 수 r, f(1)의 값 a(꼴 1), 꼴 */
type A = [n: number, m: number, r: number, a: number, form: number];

function answerOf(n: number, m: number, r: number, form: number) {
  return form === 0 ? C(m, r) * onto(n, r) : C(m - 1, r - 1) * ontoFixed(n, r);
}

export const rangeSize = spec<A>({
  key: "count-functions-with-range-size",
  format: "단답형",
  difficulty: "심화하",
  title: "치역의 원소의 개수가 정해진 함수의 개수",
  ability: "reasoning",
  plan: "치역이 될 원소를 공역에서 고르고, 고른 집합의 원소를 모두 함숫값으로 가지는 함수를 포함배제로 세어 곱한다.",
  why: "치역의 원소의 개수가 r 이면 치역은 Y 의 r 개짜리 부분집합이고, 함수는 그 부분집합의 원소를 하나도 빠뜨리지 않고 함숫값으로 가져야 한다.",
  concepts: [6],
  pre: [COMB],
  bundle: "치역 위로",
  idle: {
    slots: [3],
    why: "f(1)=a 의 a 는 Y 의 어느 원소여도 개수가 같다(원소의 이름만 바뀐다) — a 가 치역에 든다는 것만이 답을 바꾼다.",
  },
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "X 는 3 · 4 이하의 자연수, Y 는 r+1 ~ 6 이하의 자연수, 치역의 원소 수 r 은 2 · 3(X 보다 작게)",
    when: "r<n<…, m>r. 세 오해(r^n · r! · f(1)=a 무시)의 답이 정답과 다르다. 발문의 수를 하나 바꾸면(a 는 빼고) 답이 바뀐다.",
    branch: "치역의 원소가 둘 / 셋",
    load: "답 200 이하",
    each: () =>
      spread(
        grid([3, 4], span(3, 6), [2, 3], [0, 1], [0, 1])
          // X 와 Y 가 같은 집합이면 «X 에서 X 로»라 써야 해서 이 발문에 두지 않는다.
          .filter(([n, m, r]) => r < n && m > r && m !== n)
          .map(
            ([n, m, r, ai, form]) =>
              [n, m, r, form ? (ai ? m : 1) : 0, form] as A,
          ),
        "h2-0303-range-size",
      ),
    test: (n, m, r, a, form) => {
      const ans = answerOf(n, m, r, form);
      const all =
        form === 0 ? C(m, r) * r ** n : C(m - 1, r - 1) * r ** (n - 1);
      // 일대일처럼 고른 값을 늘어놓기만 한 수
      const arrange =
        (form === 0 ? C(m, r) : C(m - 1, r - 1)) *
        (form === 0 ? fact(r) : fact(r - 1));
      const ignoreFixed = form === 1 ? C(m, r) * onto(n, r) : -1;
      const slots = [
        String(n),
        String(m),
        String(r),
        ...(form ? [String(a)] : []),
      ];
      return (
        (ans > 200 && "답이 큼") ||
        (all === ans && "모두 세어도 같은 답") ||
        (arrange === ans && "늘어놓기만 해도 같은 답") ||
        (ignoreFixed === ans && "f(1)=a 를 보지 않아도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임")
      );
    },
    twin: (n, m, r, a, form) => `${n}|${m}|${r}|${a}|${form}`,
    // Y 의 크기만 바꾼 것은 수만 바꾼 것이다 — X 의 크기 · 치역의 크기 · 꼴로 견준다.
    same: (n, _m, r, _a, form) => [`h2f3:range:${form}|${n}|${r}`],
    count: 6,
    // 묶음 «치역 위로»에 더하는 판단: 치역이 될 원소를 공역에서 고른다. 빼면 고른 집합 위로 가는 함수의 수만 낸다.
    drop: (n, _m, r, _a, form) =>
      `$${form === 0 ? onto(n, r) : ontoFixed(n, r)}$`,
  },
  make(n, m, r, a, form) {
    const ans = answerOf(n, m, r, form);
    const pick = form === 0 ? C(m, r) : C(m - 1, r - 1);
    const each = form === 0 ? onto(n, r) : ontoFixed(n, r);
    const lines =
      form === 0
        ? [
            `치역은 $Y$의 원소 $${r}$개로 이루어진 부분집합이므로 고르는 방법은 $${cEq(m, r)}$가지이다.`,
            `고른 집합을 $R$라 하면 $f$는 $X$에서 $R$로의 함수 가운데 $R$의 원소를 모두 함숫값으로 가지는 것이다. $X$에서 $R$로의 함수 $${r}^{${n}}$개에서 $R$의 원소 가운데 함숫값에 없는 것이 있는 함수를 빼면 $${ieText(n, r, false)}=${each}$개이다.`,
            `따라서 구하는 함수의 개수는 $${pick}\\times ${each}=${ans}$이다.`,
          ]
        : [
            `$f(1)=${a}$이므로 $${a}$는 치역의 원소이다. 치역의 나머지 원소 $${r - 1}$개를 $${a}$가 아닌 $Y$의 원소 $${m - 1}$개 가운데에서 고르는 방법은 $${cEq(m - 1, r - 1)}$가지이다.`,
            // 하나뿐인 것에 «모두» · «가운데»를 쓰지 않는다(HC20303 검토 뒤-7).
            r === 2
              ? `고른 치역을 $R$라 하면 $f(1)=${a}$로 정해졌으므로, 나머지 원소 $${n - 1}$개의 함숫값은 $R$의 원소이고 $${a}$가 아닌 $R$의 원소도 함숫값으로 나와야 한다. 나머지 원소의 함숫값을 정하는 $${r}^{${n - 1}}$가지에서 나머지 원소의 함숫값이 모두 $${a}$인 경우를 빼면 $${ieText(n, r, true)}=${each}$가지이다.`
              : `고른 치역을 $R$라 하면 $f(1)=${a}$로 정해졌으므로, 나머지 원소 $${n - 1}$개의 함숫값은 $R$의 원소이고 $${a}$가 아닌 $R$의 원소 $${r - 1}$개를 모두 함숫값으로 가져야 한다. 나머지 원소의 함숫값을 정하는 $${r}^{${n - 1}}$가지에서 그 $${r - 1}$개 가운데 함숫값에 없는 것이 있는 경우를 빼면 $${ieText(n, r, true)}=${each}$가지이다.`,
            `따라서 구하는 함수의 개수는 $${pick}\\times ${each}=${ans}$이다.`,
          ];
    return {
      branch: r === 2 ? "치역의 원소가 둘" : "치역의 원소가 셋",
      form,
      slots: [String(n), String(m), String(r), ...(form ? [String(a)] : [])],
      answer: `$${ans}$`,
      steps: lines,
    };
  },
  check(slots, form) {
    // 인쇄된 n, m, r(, a)로 X 에서 Y 로의 함수를 모두 돌려 치역의 원소의 개수(와 f(1))를 직접 세어 본다.
    const [n, m, r, a] = slots.map(Number);
    need(n >= 2 && m >= 2 && r >= 1 && n <= 6 && m <= 8, "범위 밖");
    if (form === 1) need(a >= 1 && a <= m, "f(1)이 Y 밖");
    const xs = upTo(n);
    const ys = upTo(m);
    const count = countFunctions(
      xs,
      ys,
      (f) => new Set(f).size === r && (form === 0 || f[0] === a),
    );
    const pick = form === 0 ? C(m, r) : C(m - 1, r - 1);
    need(pick > 0 && count % pick === 0, "고르는 수로 나누어지지 않는다");
    return res(num(count), [
      eq(form === 0 ? cT(m, r) : cT(m - 1, r - 1), num(pick)),
      num(count / pick),
    ]);
  },
});
