import { fraction, gcd } from "../middle/shared";
import { read } from "../m1Depth/shared";
import { list, mark, medium } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Both endpoints depend on the same unknown divisor. At every limit a
// feasible integer pair lands exactly on the stated boundary.
const givens = [
  [1, 3, 1, 2, "양수", 14, "미만"],
  [1, 2, 1, 5, "음수", 27, "미만"],
  [1, 7, 1, 2, "양수", 35, "이하"],
  [6, 5, 4, 15, "음수", 21, "이하"],
  [1, 2, 2, 3, "음수", 27, "미만"],
  [1, 3, 1, 5, "양수", 39, "미만"],
  [3, 14, 1, 2, "음수", 19, "이하"],
  [2, 3, 1, 4, "양수", 32, "이하"],
  [8, 15, 2, 3, "양수", 44, "미만"],
  [7, 9, 4, 9, "양수", 32, "미만"],
  [4, 15, 3, 5, "음수", 38, "이하"],
  [3, 5, 1, 2, "음수", 43, "이하"],
  [1, 2, 7, 10, "음수", 35, "미만"],
  [2, 5, 1, 4, "음수", 51, "미만"],
  [1, 3, 3, 5, "양수", 55, "이하"],
  [7, 8, 3, 4, "양수", 25, "이하"],
] as const;

function make([
  a,
  b,
  c,
  d,
  near,
  limit,
  bound,
]: (typeof givens)[number]): ReasoningCase {
  const left = fraction(a, b),
    right = fraction(c, d);
  const common = gcd(a * d, b * c);
  const m = (a * d) / common,
    n = (b * c) / common;
  const negative = m < n === (near === "양수");
  const sign = negative ? "-" : "";
  const max = Math.floor((limit + (bound === "이하" ? 1 : 0)) / (m + n));
  const ks = Array.from({ length: max }, (_, i) => i + 1);
  const divisor = (k: number) => sign + fraction(a, b * m * k);
  const lastInside = max * (m + n) - 1;
  const firstOutside = (max + 1) * (m + n) - 1;
  const answer = ks.map((k) => `$${divisor(k)}$`).join(", ");
  const check = ks.map((k) => {
    const abs = m * k;
    const inv = sign + fraction(b * abs, a);
    return `$k=${k}$이면 $x=${sign}(${left}\\div ${abs})=${sign}(${left}\\times\\frac{1}{${abs}})=${divisor(k)}$이다. 역수 $${inv}$를 곱하면 $(-${left})\\times(${inv})=${negative ? abs : -abs}$, $${right}\\times(${inv})=${negative ? -n * k : n * k}$이고, 두 몫 사이의 정수는 $${abs}+${n * k}-1=${abs + n * k - 1}$개이다.`;
  });
  return {
    parameters: { left: [-a, b], right: [c, d], near, limit, bound },
    branch: bound === "이하" ? "경계의 몫까지 포함" : "경계의 몫을 제외",
    content: `첫째 수는 $-${left}$, 둘째 수는 $${right}$이다. 두 수를 각각 같은 유리수 $x$로 나눈 몫은 모두 정수이다. 수직선에서 두 몫 중 원점에 더 가까운 쪽은 ${near}이다. 두 몫 사이에 있는 정수는 양 끝의 두 몫을 빼고 $${limit}$개 ${bound}이다. 가능한 $x$의 값을 모두 구하고 빠진 값이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `같은 수로 나누는 것은 같은 역수를 곱하는 것이므로 두 몫은 부호가 다르고 절댓값의 비는 변하지 않는다. 처음 두 수의 절댓값에 각각 $${b}\\times ${d}=${b * d}$을 곱하면 그 비는 $${left}:${right}=${a * d}:${b * c}${common === 1 ? "" : `=${m}:${n}`}$이다.`,
      `$${Math.min(m, n)}<${Math.max(m, n)}$이므로 원점에 더 가까운 몫은 $${m < n ? "-" + left : right}$를 나누어 얻은 값이다. 이 몫이 ${near}이려면 ${negative ? "원래 부호가 바뀌어야" : "원래 부호가 유지되어야"} 하므로 $x$는 ${negative ? "음수" : "양수"}이다.`,
      `두 몫의 절댓값은 모두 자연수이다. 첫째 몫의 절댓값에 $\\frac{${n}}{${m}}$을 곱하면 둘째 몫의 절댓값이 된다. $${m}$과 $${n}$은 서로소이므로 분모 $${m}$이 약분되려면 첫째 몫의 절댓값이 $${m}$의 배수여야 한다. 따라서 두 절댓값은 차례로 $${m}k$, $${n}k$이고 $k$는 자연수이다.`,
      `두 몫은 원점 양쪽에 있다. 양 끝을 빼면 한쪽에서 $${m}k-1$개, 다른 쪽에서 $${n}k-1$개가 남고 $0$도 세어야 한다. 모두 $(${m}k-1)+(${n}k-1)+1=${m + n}k-1$개이다.`,
      `$k=${max}$일 때는 $${m + n}\\times ${max}-1=${lastInside}$개이고, $k=${max + 1}$일 때는 $${m + n}\\times ${max + 1}-1=${firstOutside}$개이다. ${bound === "이하" ? `$${limit}$개까지 허용되므로 앞의 값은 경계에 포함되지만 뒤의 값은 너무 크다.` : `$${limit}$개 미만이어야 하므로 정확히 $${limit}$개인 뒤의 값은 제외한다.`} $k$가 $1$씩 커지면 정수도 $${m + n}$개씩 늘어나므로 가능한 $k$는 ${list(ks)}뿐이다.`,
      `나누는 수의 절댓값은 처음 수의 절댓값을 몫의 절댓값으로 나눈 값이다. 따라서 $${left}$를 $${m}k$로 나눈 뒤 앞에서 정한 부호를 붙이고, 그 역수를 두 수에 각각 곱해 확인한다.`,
      ...check,
      `어느 경우든 원점에 더 가까운 몫이 ${near}이고 두 몫 사이의 정수 개수도 조건에 맞는다. 따라서 가능한 $x$의 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `나눗셈을 역수의 곱셈으로 바꾸어 두 절댓값의 비 $${m}:${n}$과 $x$의 부호를 밝혔다.`,
        `원점에 더 가까운 몫이 $${m < n ? "-" + left : right}$에서 나옴을 보였다.`,
        `두 몫을 서로 나누면 공통인 역수가 지워져 $-\\frac{${m}}{${n}}$이 됨을 이용했다.`,
        `원점까지의 거리를 보지 않고 항상 첫째 몫이 ${m < n ? "더 멀다" : "더 가깝다"}고 보았다.`,
      ),
      mark(
        `두 절댓값을 $${m}k$, $${n}k$로 놓을 수 있는 까닭을 보이고 $${m + n}k-1$개가 남는다는 조건으로 $k$의 범위를 정했다.`,
        `끝을 빼도 원점은 세어야 하므로 정수의 개수가 두 몫의 차보다 $1$만큼 작음을 밝혔다.`,
        `두 몫 사이의 거리를 작은 자연수부터 $${bound === "이하" ? limit + 1 : limit}$까지 바꾸며 $${m}:${n}$으로 나눌 때 양쪽 길이가 모두 자연수가 되는 거리를 골랐다.`,
        `사이에 정수가 정확히 $${limit}$개인 경우를 ${bound === "이하" ? "제외했다" : "포함했다"}.`,
      ),
      mark(
        `가능한 $k$의 값 $${max}$개에서 각각 나누는 수를 구하고 두 몫이 모두 정수인지 확인했다.`,
        `$k=1$일 때 나누는 수 $${divisor(1)}$를 구했다.`,
        `둘째 몫의 절댓값 $${n}k$를 $${right}$로 나누어 역수의 절댓값을 먼저 구하고 이를 다시 뒤집었다.`,
        `$k=1$일 때 몫을 처음 수로 나누어 얻은 역수 $${sign}${fraction(b * m, a)}$를 그대로 $x$라고 했다.`,
      ),
    ],
  };
}

export const quotientGap = medium({
  id: "reasoning-m1-bridge-quotient-gap",
  section: "유리수의 나눗셈",
  title: "두 몫 사이의 정수 개수로 찾는 나누는 수",
  insight:
    "같은 수로 나눈 두 몫의 절댓값이 어떤 비로 묶이는지 알아내고, 원점 양쪽에서 끝을 뺀 정수의 개수를 그 비와 연결하여 나누는 수와 부호를 복원한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [l, u, r, v, near, count, bound] = read(
      content,
      figure,
      /^첫째 수는 \$-\\frac\{([1-9]\d*)\}\{([1-9]\d*)\}\$, 둘째 수는 \$\\frac\{([1-9]\d*)\}\{([1-9]\d*)\}\$이다\. 두 수를 각각 같은 유리수 \$x\$로 나눈 몫은 모두 정수이다\. 수직선에서 두 몫 중 원점에 더 가까운 쪽은 (양수|음수)이다\. 두 몫 사이에 있는 정수는 양 끝의 두 몫을 빼고 \$([1-9]\d*)\$개 (이하|미만)이다\. 가능한 \$x\$의 값을 모두 구하고 빠진 값이 없는 이유를 설명하시오\.$/,
    );
    // Scan the signed distance between the true quotients instead of
    // parametrizing their ratio. For each distance, divide both scaled
    // values by the full span and keep only integer endpoints.
    const a = Number(l) * Number(v),
      b = Number(r) * Number(u),
      den = Number(u) * Number(v);
    const results: string[] = [];
    for (let gap = 2; gap <= Number(count) + Number(bound === "이하"); gap++) {
      if ((a * gap) % (a + b) || (b * gap) % (a + b)) continue;
      const left = -(a * gap) / (a + b),
        right = (b * gap) / (a + b);
      for (const direction of [1, -1]) {
        const x = direction * left,
          y = direction * right;
        const wanted = near === "양수" ? Math.max(x, y) : -Math.min(x, y);
        if (2 * wanted < gap)
          results.push(
            `$${direction < 0 ? "-" : ""}${fraction(a + b, den * gap)}$`,
          );
      }
    }
    if (!results.length) throw Error("두 몫이 모두 정수가 될 수 없습니다.");
    return results.join(", ");
  },
});
