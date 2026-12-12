import { eulReul, iGa, waGwa, euroRo } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction } from "../middle/shared";
import { read, times } from "./shared";

// Each pair of irrational bounds takes a different sequence of left
// and right refinements. Integers at the ends initially have denominator 1.
const givens = [
  [37, 39, 5],
  [52, 55, 3],
  [40, 42, 5],
  [13, 15, 6],
  [84, 87, 4],
  [12, 15, 8],
  [89, 91, 6],
  [173, 176, 5],
  [17, 20, 8],
  [57, 62, 5],
  [65, 68, 3],
  [21, 23, 6],
  [57, 59, 6],
  [45, 48, 5],
  [20, 22, 11],
  [41, 42, 4],
] as const;

function make([a, b, d]: (typeof givens)[number]): ReasoningCase {
  const start = Math.floor(Math.sqrt(a) / d);
  let u = start,
    v = 1,
    w = start + 1,
    z = 1;
  const trials: string[] = [];
  let side = "";
  // v*w-u*z stays one when either neighbour is replaced by their mediant.
  for (;;) {
    if (v + z > 2 * d * Math.ceil(Math.sqrt(b)))
      throw new Error("두 무리수를 사이에 둔 분수의 범위를 확인해야 합니다.");
    const n = u + w,
      m = v + z,
      square = (d * n) ** 2;
    const lower = square < a * m * m;
    if (!lower && square < b * m * m) break;
    side = lower ? "left" : "right";
    const comparison = lower ? "<" : ">";
    const edge = lower ? a : b;
    trials.push(
      `$\\frac{${u}+${w}}{${v}+${z}}=${fraction(n, m)}$에서 $(${d}\\times ${n})^2=${square}${comparison}${edge}\\times ${m}^2=${edge * m * m}$이다. 따라서 ${lower ? "작은 무리수보다도 작으므로 왼쪽" : "큰 무리수보다도 크므로 오른쪽"} 경계를 이 분수로 바꾼다.`,
    );
    if (lower) {
      u = n;
      v = m;
    } else {
      w = n;
      z = m;
    }
  }
  const p = u + w,
    q = v + z,
    lo = fraction(u, v),
    hi = fraction(w, z);
  const answer = `$${fraction(p, q)}$`;
  const left = `${v}p-${times(u, "q")}`,
    right = `${times(w, "q")}-${z}p`;
  return {
    parameters: { a, b, d },
    branch: `last-${side}`,
    content: `두 무리수 $\\frac{\\sqrt{${a}}}{${d}}$, $\\frac{\\sqrt{${b}}}{${d}}$ 사이에 있는 양의 기약분수 중 분모가 가장 작은 것을 모두 구하시오. 어림값을 쓰지 말고 더 작은 분모가 불가능한 까닭도 설명하시오.`,
    answer,
    steps: [
      `구하는 분수를 $\\frac{p}{q}$라 한다. 두 무리수 바깥에 가까운 분수를 하나씩 잡으면 분모를 없앤 뒤 정수끼리 비교할 수 있다. $${(d * start) ** 2}<${a}<${b}<${(d * (start + 1)) ** 2}$이므로 처음에는 $\\frac{${start}}{1}$${waGwa(start)} $\\frac{${start + 1}}{1}$${eulReul(start + 1)} 경계로 삼는다.`,
      `분모가 작은 후보부터 찾기 위해 양쪽 분자의 합을 분모의 합으로 나누어 본다. 각 분수를 그 분모만큼씩 더하면 분자만 남는다. 이 합을 더한 분수의 개수로 나누어 평균을 구한 셈이므로 후보는 두 분수 사이에 있다. 후보 $\\frac{r}{s}$과 $\\frac{\\sqrt{k}}{${d}}$의 대소를 가릴 때 양쪽에 두 분모의 곱을 곱하면 $${d}r$과 $s\\sqrt{k}$를 비교하게 된다. 둘 다 양수이므로 $(${d}r)^2$과 $ks^2$을 비교하면 된다.`,
      ...trials,
      `이제 $${lo}<\\frac{p}{q}<${hi}$이다. 다음 후보는 $\\frac{${u}+${w}}{${v}+${z}}=${fraction(p, q)}$이다. 실제로 $${a}\\times ${q}^2=${a * q * q}$, $(${d}\\times ${p})^2=${(d * p) ** 2}$, $${b}\\times ${q}^2=${b * q * q}$이고 $${a * q * q}<${(d * p) ** 2}<${b * q * q}$이므로 두 무리수 사이에 있다.`,
      `분모의 최솟값을 확인하기 위해 양쪽 부등식에서 분모를 없애면 $${v}p>${times(u, "q")}$, $${z}p<${times(w, "q")}$이다. 따라서 $A=${left}$, $B=${right}$는 모두 양의 정수라서 적어도 $1$이다.`,
      `$p$가 없어지도록 첫 식에 $${z}$${eulReul(z)}, 둘째 식에 $${v}$${eulReul(v)} 곱하고 더한다. $${z}A+${v}B=${z}(${left})+${v}(${right})=(${v * w}-${z * u})q=q$이다. 그러므로 $q\\ge ${z}+${v}=${q}$이다.`,
      `$q=${q}$일 때는 $A=B=1$이어야 한다. $${v}p-${u}\\times ${q}=1$에서 $${v}p=${u * q + 1}$이므로 $p=${p}$이다. 두 수의 공약수는 $${v}\\times ${p}-${u}\\times ${q}=1$도 나누어야 하므로 이 분수는 이미 기약분수이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$${lo}$${waGwa(u)} $${hi}$${iGa(w)} 각각 두 무리수의 바깥에 있음을 제곱한 값의 비교로 보였다.`,
        partial: `$${lo}$${iGa(u)} 작은 무리수보다 작다는 것을 $${(u * d) ** 2}<${a * v * v}$${euroRo(a * v * v)} 확인했다.`,
        alternative: `각 분모에 대하여 $${a}q^2<${d * d}p^2<${b}q^2$을 만족할 수 있는 분자의 범위를 구했다.`,
        error: `$${lo}$${waGwa(u)} 작은 무리수가 가깝다는 이유로 그 대소를 확인하지 않고 이 분수까지 후보에 남겼다.`,
      },
      {
        full: `두 정수 $${left}$, $${right}$가 각각 $1$ 이상임을 이용해 $q\\ge ${q}$임을 증명했다.`,
        partial: `$${left}\\ge 1$을 얻었으나 오른쪽 부등식과 함께 쓰지 못했다.`,
        alternative: `분모가 $1$부터 $${q - 1}$까지일 때마다 작은 무리수를 처음 넘는 분수가 이미 큰 무리수도 넘음을 확인했다.`,
        error: `분모 $${v}$, $${z}$만 확인하고 두 분모의 합보다 작은 다른 분모는 근거 없이 배제했다.`,
      },
      {
        full: `$q=${q}$일 때 $p=${p}$만 가능하고 이 분수가 원래 범위에 드는 기약분수임을 확인했다.`,
        partial: `${answer}${iGa(p)} 두 무리수 사이에 들어감을 확인했다.`,
        alternative: `분모가 $${q}$일 때 분자 $${p - 1}$, $${p}$, $${p + 1}$의 제곱을 비교해 가능한 분자가 하나임을 보였다.`,
        error: `분모만 $${q}$${iGa(q)} 되면 된다고 보고 범위를 벗어난 $\\frac{${p + 1}}{${q}}$도 포함했다.`,
      },
    ],
  };
}

export const leastDenominator: ReasoningFamily = {
  id: "reasoning-m3-least-denominator",
  grade: "중3",
  section: "무리수와 실수",
  title: "두 무리수 사이에 들어가는 가장 작은 분모",
  difficulty: "심화상",
  insight:
    "무리수의 크기를 정확히 비교하여 분수를 구성하고, 양쪽에서 생기는 정수의 차이를 함께 써서 그보다 작은 모든 분모를 배제해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, d, b] = read(
      content,
      figure,
      /^두 무리수 \$\\frac\{\\sqrt\{([1-9]\d{0,2})\}\}\{([2-9]|1[0-2])\}\$, \$\\frac\{\\sqrt\{([1-9]\d{0,2})\}\}\{\2\}\$ 사이에 있는 양의 기약분수 중 분모가 가장 작은 것을 모두 구하시오\. 어림값을 쓰지 말고 더 작은 분모가 불가능한 까닭도 설명하시오\.$/,
    ).map(Number);
    if (
      a >= b ||
      Number.isInteger(Math.sqrt(a)) ||
      Number.isInteger(Math.sqrt(b))
    )
      throw new Error("서로 다른 두 무리수가 필요합니다.");
    // Direct numerator scan. The interval width exceeds 1/(2d ceil √b).
    // On the first successful row every fraction is already reduced.
    let p = 1;
    for (let q = 1; q <= 2 * d * Math.ceil(Math.sqrt(b)); q++) {
      while ((p * d) ** 2 <= a * q * q) p++;
      const hits: string[] = [];
      while ((p * d) ** 2 < b * q * q) hits.push(`$${fraction(p++, q)}$`);
      if (hits.length) return hits.join(", ");
    }
    throw new Error("분모의 범위를 확인해야 합니다.");
  },
};
