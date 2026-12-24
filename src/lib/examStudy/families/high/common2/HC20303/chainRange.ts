/**
 * 심화하 · 단답형 (통합 — HC10303 조합) — (가) f(1)≤f(2)≤…≤f(n), (나) 치역의 원소의 개수가 r 인 함수의 개수.
 * 난도: 조합 둘을 곱하면 끝나 경우 나누기가 없다 — 심화상에서 심화하로 내렸다(HC20303 검토 뒤-5). 조건을 더하지 않았다.
 * 결정적인 판단(셋, 잇닿음): ① (나)에서 치역이 될 r 개를 Y 에서 고른다. ② (가)에서 함숫값은 작아지지 않으므로 고른 r 개가
 * 작은 것부터 차례로, 같은 값끼리 붙어서 나온다 — 그래서 함수는 «값이 커지는 자리»로 정해진다. ③ f(1), …, f(n) 사이의
 * n−1 자리 가운데 값이 커지는 r−1 자리를 고르는 경우(셋 이상)를 늘어놓아 센다.
 * 흔한 오해 «고르기만 함(C(m, r))» · «고른 값을 늘어놓음(×r!)» · «등호를 보지 않고 모두 다르다고 봄(C(m, n))»은 모든
 * 문항에서 다른 답을 낸다(test). 중복조합은 쓰지 않는다 — 등호의 자리로 경우를 나눈다.
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { C, cEq, cT, countFunctions, fact, upTo } from "./kit";

const COMB = "h1-03-03-c1";

const PROMPT =
  "$@$ 이하의 자연수 전체의 집합을 $X$, $@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, $X$에서 $Y$로의 함수 $f$ 가운데 다음 조건을 만족시키는 것의 개수를 구하시오.\n\n(가) $X$의 임의의 두 원소 $x_1$, $x_2$에 대하여 $x_1<x_2$이면 $f(x_1)\\le f(x_2)$이다.\n(나) 함수 $f$의 치역의 원소의 개수는 $@$이다.";
/** X 의 원소 수 n, Y 의 원소 수 m, 치역의 원소 수 r */
type A = [n: number, m: number, r: number];

/** 값이 커지는 자리(1 ~ n−1 사이의 r−1 개)마다 «f(1)=f(2)<f(3)=f(4)» 꼴의 글 */
function patterns(n: number, r: number): string[] {
  const out: string[] = [];
  const pick = (start: number, left: number, acc: number[]) => {
    if (!left) {
      let s = "f(1)";
      for (let i = 1; i < n; i++)
        s += `${acc.includes(i) ? "<" : "="}f(${i + 1})`;
      out.push(s);
      return;
    }
    for (let i = start; i <= n - 1; i++) pick(i + 1, left - 1, [...acc, i]);
  };
  pick(1, r - 1, []);
  return out;
}

export const chainRange = spec<A>({
  key: "count-nondecreasing-functions-with-range-size",
  format: "단답형",
  difficulty: "심화하",
  title: "함숫값이 작아지지 않고 치역의 원소의 개수가 정해진 함수의 개수",
  ability: "reasoning",
  plan: "치역이 될 r 개를 고르고, 함숫값이 작아지지 않으므로 고른 값이 작은 것부터 붙어서 나오는 꼴을 «값이 커지는 자리»로 나누어 센다.",
  why: "(가)에서 함숫값의 차례가 정해지므로 고른 값의 순서는 하나뿐이고, 남는 자유는 같은 값이 몇 번씩 이어지는가 — 곧 값이 커지는 자리 — 뿐이다.",
  concepts: [1, 6],
  pre: [COMB],
  bundle: "대소 조합",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "(n, r) 은 (4, 2) · (4, 3) · (5, 2) · (5, 3) · (5, 4), Y 는 r+1 ~ 7 이하의 자연수(X 와 다름)",
    when: "값이 커지는 자리를 고르는 경우가 셋 이상. 세 오해의 답이 정답과 다르다.",
    branch: "치역의 원소가 둘 / 셋 / 넷",
    load: "답 200 이하",
    each: function* () {
      const pairs = [
        [4, 2],
        [5, 3],
        [4, 3],
        [5, 2],
        [5, 4],
      ];
      for (const m of [5, 6, 7, 4])
        for (const [n, r] of pairs) yield [n, m, r] as A;
    },
    test: (n, m, r) => {
      if (m <= r || m === n) return "Y 가 작거나 X 와 같음";
      const ans = C(m, r) * C(n - 1, r - 1);
      return (
        (C(n - 1, r - 1) < 3 && "경우가 셋 미만") ||
        (ans > 200 && "답이 큼") ||
        (C(m, r) === ans && "고르기만 해도 같은 답") ||
        (C(m, r) * fact(r) === ans && "늘어놓아도 같은 답") ||
        ((m >= n ? C(m, n) : 0) === ans && "등호를 보지 않아도 같은 답") ||
        (echoes(`$${ans}$`, `${n} ${m} ${r}`) && "답이 발문에 보임")
      );
    },
    twin: (n, m, r) => `${n}|${m}|${r}`,
    // Y 의 크기만 바꾼 것은 수만 바꾼 것이다 — X 의 크기와 치역의 크기로 견준다.
    same: (n, _m, r) => [`h2f3:chain-range:${n}|${r}`],
    // (5, 3)은 r!=6 이 ₄C₂=6 과 같아 «늘어놓음» 오해가 정답을 내므로 늘 빠진다 — 다른 열쇠는 넷에서 끝난다.
    count: 4,
    // 묶음 «대소 조합»에 더하는 판단: 등호가 붙어 같은 값이 이어질 수 있다. 빼면 모두 다른 값으로 보아 C(m, n)을 낸다.
    drop: (n, m) => `$${m >= n ? C(m, n) : 0}$`,
  },
  make(n, m, r) {
    const pick = C(m, r);
    const ways = C(n - 1, r - 1);
    const pats = patterns(n, r);
    return {
      branch: `치역의 원소가 ${["", "", "둘", "셋", "넷"][r]}`,
      slots: [String(n), String(m), String(r)],
      answer: `$${pick * ways}$`,
      steps: [
        `(나)에서 치역은 $Y$의 원소 $${r}$개로 이루어지므로, 그 $${r}$개를 고르는 방법은 $${cEq(m, r)}$가지이다.`,
        `(가)에서 함숫값은 작아지지 않으므로 고른 $${r}$개의 값은 작은 것부터 차례로 나오고, 같은 값은 이어서 나온다. 따라서 함수는 $f(1)$, $f(2)$, $\\cdots$, $f(${n})$ 사이에서 값이 커지는 자리로 정해진다.`,
        `사이의 $${n - 1}$자리 가운데 값이 커지는 $${r - 1}$자리를 고르면 ${pats.map((p) => `$${p}$`).join(", ")}의 $${ways}$가지이다. 이것은 $${cT(n - 1, r - 1)}=${ways}$과 같다.`,
        `따라서 구하는 함수의 개수는 $${pick}\\times ${ways}=${pick * ways}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 n, m, r 로 X 에서 Y 로의 함수를 모두 돌려 (가) · (나)를 만족하는 것을 센다.
    const [n, m, r] = slots.map(Number);
    need(n >= 2 && n <= 6 && m >= 2 && m <= 8 && r >= 1 && r <= n, "범위 밖");
    const count = countFunctions(upTo(n), upTo(m), (f) => {
      for (let i = 1; i < f.length; i++) if (f[i - 1] > f[i]) return false;
      return new Set(f).size === r;
    });
    need(count > 0, "함수가 없다");
    const pick = C(m, r);
    need(count % pick === 0, "고르는 수로 나누어지지 않는다");
    return res(num(count), [
      eq(cT(m, r), num(pick)),
      eq(cT(n - 1, r - 1), num(count / pick)),
    ]);
  },
});
