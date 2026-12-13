import { eulReul, waGwa, iGa, euroRo } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction, gcd } from "../middle/shared";
import { read, times } from "./shared";

const givens = [
  [5, 5, 8, 2, 1],
  [6, 4, 11, 4, 2],
  [7, 7, 12, 3, 3],
  [4, 10, 17, 2, 5],
  [4, 7, 10, 2, 2],
  [5, 10, 13, 2, 2],
  [8, 10, 12, 2, 3],
  [7, 9, 16, 5, 6],
  [6, 3, 5, 4, 2],
  [5, 4, 6, 2, 1],
  [7, 6, 9, 3, 2],
  [8, 10, 15, 5, 7],
  [3, 5, 9, 2, 3],
  [5, 6, 14, 4, 4],
  [4, 8, 17, 3, 5],
  [6, 6, 11, 5, 5],
] as const;

function make([p, a, b, q, c]: (typeof givens)[number]): ReasoningCase {
  // Half of (actual - proposed) is linear on each of the four regions.
  const first = b + q * c,
    middle = p * a - b - q * c,
    last = p * a - q * c;
  const m = p - q - 1;
  const left = fraction(first, q + 1),
    right = fraction(last, p - q);
  const mid = m ? fraction(middle, m) : "";
  const inside = middle < b * m,
    atEnd = middle === b * m;
  const answer = !m
    ? `$${a}\\le x\\le ${b}$`
    : `$x=${left}$ 또는 $x=${inside ? mid : right}$`;
  const counter = p * (a - c) + b - c;
  function verify(n: number, d: number) {
    const g = gcd(n, d);
    const scale = d / g,
      x = n / g;
    const [u, v, w] = [a * scale - x, x - b * scale, c * scale - x];
    const value = p * u + v - q * w;
    const factor =
      scale === 1
        ? "대입하면"
        : `대입하고 두 값에 각각 $${scale}$${eulReul(scale)} 곱하면`;
    return `$x=${fraction(n, d)}$${eulReul(x)} ${factor} 원래 식에서는 $${p}\\times ${Math.abs(u)}+${Math.abs(v)}-${q}\\times ${Math.abs(w)}=${value}$, 바꾼 식에서는 $${p}\\times(${u})+(${v})-${q}\\times(${w})=${value}$이므로 두 값이 같다.`;
  }
  const band = `$${a}\\le x\\le ${b}$에서는 $${a}-x$, $x-${b}$, $${c}-x$가 모두 $0$ 이하이다. 따라서 $D=${p}(x-${a})+(${b}-x)-${q}(x-${c})$이다.`;
  const expand = `괄호를 풀면 $D=${p}x-${p * a}+${b}-x-${q}x+${q * c}$이다.`;
  return {
    parameters: { p, a, b, q, c },
    branch: !m
      ? "interval"
      : atEnd
        ? "endpoint"
        : inside
          ? "middle"
          : "outside",
    content: `실수 $x$에 대하여 식 $${p}\\sqrt{(${a}-x)^2}+\\sqrt{(x-${b})^2}-${q}\\sqrt{(${c}-x)^2}$을 생각하자. 세 근호에서 각각 $\\sqrt{u^2}$을 $u$로 바꾸어도 식 전체의 값은 항상 같다는 주장이 있다. 이 주장의 잘못을 설명하고, 실제로 두 값이 같아지는 $x$를 모두 구하시오.`,
    answer,
    steps: [
      `$\\sqrt{u^2}$은 음수가 될 수 없으므로 $u<0$이면 $-u$이다. 예를 들어 $x=${c}$일 때 원래 값은 $${p}\\times ${a - c}+${b - c}-0=${counter}$이고, 바꾼 값은 $${p}\\times ${a - c}-${b - c}-0=${p * (a - c) - (b - c)}$이다. 따라서 주장은 틀렸다.`,
      `항마다 생긴 차이가 서로 없어질 수도 있다. $u\\ge 0$이면 $\\sqrt{u^2}-u=0$이고 $u<0$이면 $\\sqrt{u^2}-u=-u-u=-2u$이다. 원래 값에서 바꾼 값을 뺀 뒤 $2$로 나눈 수를 $D$라 하면 $D=0$인 경우를 찾으면 된다.`,
      `세 식의 부호가 달라지는 곳은 $${c}<${a}<${b}$ 순서이다. $x\\le ${c}$이면 $x-${b}$만 음수이므로 $D=${b}-x\\ge ${b}-${c}=${b - c}>0$이다.`,
      `$${c}\\le x\\le ${a}$에서는 $${a}-x\\ge 0$이므로 첫째 항의 차이는 없다. $x-${b}\\le 0$, $${c}-x\\le 0$이므로 둘째 항과 셋째 항에서 생기는 차이를 모은다. $D=(${b}-x)-${q}(x-${c})=${b}+${q * c}-${q + 1}x$이다. $D=0$에서 $${q + 1}x=${first}$이므로 $x=${left}$이다. ${m ? `$${c}<${left}<${a}$이므로` : `오른쪽 끝 $${a}$${waGwa(a)} 같으므로`} 남긴다.`,
      band,
      !m
        ? `${expand} $x$의 계수는 $${p}-1-${q}=0$이고 수만 모아도 $-${p * a}+${b}+${q * c}=0$이다. 이 범위에서는 어느 값을 넣어도 $D=0$이다.`
        : `${expand} $D=0$에서 $(${p}-1-${q})x=${p * a}-${b}-${q * c}$, 곧 $${times(m, "x")}=${middle}$이다. ${m === 1 ? "" : `따라서 $x=${mid}$이고 `}${inside ? `$${a}<${mid}<${b}$이므로 남긴다` : atEnd ? `오른쪽 끝 $${b}$${waGwa(b)} 같으므로 남긴다` : `$${mid}>${b}$이므로 이 범위에서는 제외한다`}.`,
      `$x\\ge ${b}$이면 $x-${b}\\ge 0$이므로 가운데 항에서 차이가 없다. $${a}-x$와 $${c}-x$는 모두 음수이다. $D=${p}(x-${a})-${q}(x-${c})$이다. $D=0$에서 $(${p}-${q})x=${p * a}-${q * c}$이므로 $${times(p - q, "x")}=${last}$이다. ${m ? `따라서 $x=${right}$이고 ` : ""}${inside ? `$${right}<${b}$이므로 제외한다` : atEnd ? `이미 포함한 끝값 $${b}$${waGwa(b)} 같다` : `$${right}>${b}$이므로 남긴다`}.`,
      ...(!m
        ? [
            `$${a}\\le x\\le ${b}$에서 원래 식은 $${p}(x-${a})+(${b}-x)-${q}(x-${c})=0$이고, 바꾼 식도 이 식에 $-1$을 곱한 값이므로 $0$이다. 양 끝에서도 마찬가지이다.`,
          ]
        : [
            verify(first, q + 1),
            inside ? verify(middle, m) : verify(last, p - q),
          ]),
      `모든 실수를 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$x=${c}$에서 두 결과 $${counter}$, $${p * (a - c) - (b - c)}$${iGa(p * (a - c) - (b - c))} 다른 이유를 $x-${b}<0$과 근호의 뜻으로 설명했다.`,
        partial: `$\\sqrt{(x-${b})^2}$은 $x<${b}$에서 $${b}-x$가 된다고 지적했다.`,
        alternative: `$x=${c - 1}$에서 둘째 항만 부호가 달라 식 전체의 값이 $${2 * (b - c + 1)}$만큼 달라짐을 보였다.`,
        error: `$x-${b}<0$일 때에도 근호와 제곱을 지워 $x-${b}$${euroRo(b)} 썼다.`,
      },
      {
        full: `$${c},${a},${b}$에서 범위를 나누고 마지막 항의 차이에 $-${q}$${eulReul(q)} 곱해 네 범위의 식을 세웠다.`,
        partial: `$${c}<x<${a}$에서 차이의 절반을 $${b}-x-${q}(x-${c})$로 구했다.`,
        alternative: `부호별로 원래 식을 직접 풀어 $${p}(${a}-x)+(x-${b})-${q}(${c}-x)$와 각각 비교했다.`,
        error: `각 항이 개별적으로 같아야 한다고 보고 $x\\le ${a}$, $x\\ge ${b}$${eulReul(b)} 동시에 요구했다.`,
      },
      {
        full: `${!m ? `$${a}$부터 $${b}$까지 두 식이 모두 $0$이고 밖에서는 같지 않음을 증명했다` : `각 후보를 범위에 대조하고 $x=${left}$${waGwa(first / gcd(first, q + 1))} $x=${inside ? mid : right}$에서 두 값이 같음을 보였다`}.`,
        partial: `$x=${left}$에서 값이 같음을 확인했지만 $x>${a}$인 경우는 마치지 않았다.`,
        alternative: `경계 $${c},${a},${b}$에서의 차이와 각 범위에서 $x$가 한 단위 변할 때 생기는 차이의 변화량으로 두 값이 같은 곳을 찾았다.`,
        error: !m
          ? `$0x=0$을 보고 $x=${a}$, $x=${b}$만 남겼다.`
          : atEnd
            ? `$x=${b}$${iGa(b)} 두 구간에 속한다는 이유로 양쪽에서 모두 제외했다.`
            : `$x=${inside ? right : mid}$도 식을 세운 범위에 속하는지 확인하지 않고 포함했다.`,
      },
    ],
  };
}

export const signAudit: ReasoningFamily = {
  id: "reasoning-m3-sign-audit",
  grade: "중3",
  section: "제곱근의 뜻과 성질",
  title: "근호를 잘못 벗겨도 값이 같아지는 경우",
  difficulty: "심화상",
  insight:
    "각 항의 부호 오류가 식 전체에서는 사라질 수 있으므로, 반례를 보인 뒤에도 세 항의 차이가 상쇄되는 범위를 빠짐없이 찾아야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [p, a, b, q, c] = read(
      content,
      figure,
      /^실수 \$x\$에 대하여 식 \$([2-9])\\sqrt\{\(([1-9]\d?)-x\)\^2\}\+\\sqrt\{\(x-([1-9]\d?)\)\^2\}-([2-9])\\sqrt\{\(([1-9]\d?)-x\)\^2\}\$을 생각하자\. 세 근호에서 각각 \$\\sqrt\{u\^2\}\$을 \$u\$로 바꾸어도 식 전체의 값은 항상 같다는 주장이 있다\. 이 주장의 잘못을 설명하고, 실제로 두 값이 같아지는 \$x\$를 모두 구하시오\.$/,
    ).map(Number);
    if (!(c < a && a < b))
      throw new Error("부호를 나눌 조건이 올바르지 않습니다.");
    // Assign all eight signs independently, intersecting their half-lines.
    // Compare the *whole* expanded expressions, including endpoints.
    const terms = [
      [p, -1, a],
      [1, 1, -b],
      [-q, -1, c],
    ];
    const points = new Map<string, number>();
    let band: [number, number] | undefined;
    for (let bits = 0; bits < 8; bits++) {
      let lo = -Infinity,
        hi = Infinity,
        slope = 0,
        rhs = 0;
      for (const [i, [w, d, e]] of terms.entries()) {
        const sign = bits & (1 << i) ? 1 : -1;
        if (d * sign > 0) lo = Math.max(lo, -e / d);
        else hi = Math.min(hi, -e / d);
        slope += w * d * sign - w * d;
        rhs += w * e - w * e * sign;
      }
      if (lo > hi) continue;
      if (!slope) {
        if (!rhs) band = [lo, hi];
        continue;
      }
      if (slope < 0) {
        rhs = -rhs;
        slope = -slope;
      }
      if (rhs >= lo * slope && rhs <= hi * slope)
        points.set(fraction(rhs, slope), rhs / slope);
    }
    if (band) return `$${band[0]}\\le x\\le ${band[1]}$`;
    if (!points.size) throw new Error("값이 같아지는 실수가 없습니다.");
    return [...points]
      .sort((a, b) => a[1] - b[1])
      .map(([x]) => `$x=${x}$`)
      .join(" 또는 ");
  },
};
