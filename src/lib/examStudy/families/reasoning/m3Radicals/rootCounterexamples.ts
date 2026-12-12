import { eulReul } from "@/lib/middle/m2Josa";
import { read, root, times } from "../m3Depth/shared";
import { gcd } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { radicals } from "./shared";

// Only the two printed pairs of radicands: ln, ln+d and an+b, cn+e.
const givens = [
  [1, 9, 1, 0, 1, 24],
  [1, 15, 1, 0, 2, 7],
  [1, 16, 1, 3, 5, 3],
  [1, 21, 1, 2, 1, 20],
  [1, 25, 2, 12, 3, 0],
  [1, 27, 2, 2, 3, 18],
  [1, 32, 1, 14, 2, 0],
  [2, 21, 1, 0, 2, 4],
  [4, 25, 1, 3, 1, 27],
  [2, 32, 1, 1, 6, 0],
  [1, 15, 5, -2, 1, 26],
  [4, 33, 2, 19, 1, 8],
] as const;

function powers(square: number) {
  const list: string[] = [];
  for (let p = 2; p <= square; p++) {
    let exp = 0;
    while (square % p === 0) {
      square /= p;
      exp++;
    }
    if (exp) list.push(`${p}^{${exp}}`);
  }
  return list.join("\\times ");
}

const inner = (k: number, j = 0) =>
  times(k, "n") + (j > 0 ? `+${j}` : j < 0 ? String(j) : "");
const term = (k: number, j = 0) => root(inner(k, j));

// Exhibit the common factor of a pair which really can be combined.
function combined(u: number, v: number) {
  const h = gcd(u, v);
  const m = Math.sqrt(u / h),
    k = Math.sqrt(v / h);
  const terms = h === 1 ? `${m}+${k}` : `(${m}+${k})${root(h)}`;
  return `${root(u)}+${root(v)}=${terms}=${root((m + k) ** 2 * h)}`;
}

function make([l, d, a, b, c, e]: (typeof givens)[number]): ReasoningCase {
  const head = term(l),
    tail = term(l, d);
  const qs = Array.from({ length: d - 1 }, (_, i) => d - 1 - i).filter(
    (q) => (d * d) % q === 0,
  );
  const ps = qs.map((q) => (d * d) / q);
  const sides = ps.map((p, i) => p + qs[i] - 2 * d);
  const bad = sides.filter((t) => t % (4 * l) !== 0);
  const ns = sides.filter((t) => t % (4 * l) === 0).map((t) => t / (4 * l));
  const trials = ns.map((n) => {
    const u = a * n + b,
      v = c * n + e;
    const h = gcd(u, v),
      m = u / h,
      k = v / h;
    const z = Number.isInteger(Math.sqrt(m)) ? k : m;
    const floor = Math.floor(Math.sqrt(z)),
      works = floor * floor === z;
    const ratio = `\\frac{${u}}{${v}}${h > 1 ? `=\\frac{${m}}{${k}}` : ""}`;
    const check = works
      ? `$b=${combined(u, v)}$이므로 반례에서 뺀다.`
      : `$\\frac{u}{v}=${ratio}$에서 $${floor}^2<${z}<${floor + 1}^2$이므로 반례이다.`;
    const show = `$n=${n}$이면 $a=${combined(l * n, l * n + d)}$이다. ${check}`;
    return { n, works, show, u, v };
  });
  const fails = trials.filter((t) => !t.works);
  const yes = trials.find((t) => t.works)!;
  const answer = `$n=${fails.map((t) => t.n).join(",")}$`;
  const positive =
    b < 0 || e < 0
      ? `$n\\ge 1$에서 근호 안의 최솟값은 차례로 $${l},${l + d},${a + b},${c + e}$이다. `
      : "";
  return {
    parameters: { l, d, a, b, c, e },
    branch: bad.length
      ? "약수 쌍 중 자연수가 아닌 경우 제외"
      : ns.length - fails.length === 1
        ? "뒤의 합이 한 번만 성립"
        : "뒤의 합이 두 번 성립",
    content: `자연수 $n$에 대하여 $a=${head}+${tail}$, $b=${term(a, b)}+${term(c, e)}$이다. $a$가 자연수의 양의 제곱근이면 $b$도 자연수의 양의 제곱근이라는 주장이 있다. 반례가 되는 $n$을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `${positive}두 합은 양수이므로 반례가 되려면 $a^2$은 자연수이고 $b^2$은 자연수가 아니어야 한다. 먼저 $a^2$이 자연수인 경우를 모두 찾는다.`,
      `$x=${tail}$, $y=${head}$이면 $x^2-y^2=${d}$로 일정하다. 이 차를 이용하여 $p=(x+y)^2$, $q=(x-y)^2$으로 놓는다.`,
      `두 식을 더하면 $2xy$와 $-2xy$가 없어져 $p+q=2x^2+2y^2=${4 * l}n+${2 * d}$이다. $(x+y)(x-y)=x^2-y^2$이므로 $pq=${d}^2=${d * d}$이다.`,
      `$p=a^2$이 자연수이면 $q=${4 * l}n+${2 * d}-p$도 정수이다. $x>y>0$이므로 $0<q<p$이고 $q^2<pq=${d}^2$에서 $q<${d}$이다.`,
      `$${d * d}=${powers(d * d)}$의 양의 약수 중 $${d}$보다 작은 것은 $${qs.join(",")}$이다. 이 순서로 $p=${d * d}\\div q$는 $${ps.join(",")}$이다.`,
      `$${4 * l}n=p+q-${2 * d}$의 값은 차례로 $${sides.join(",")}$이다. ${bad.length ? `$${4 * l}$의 배수가 아닌 $${bad.join(",")}$${eulReul(bad.at(-1)!)} 빼고 ` : "모두 나누어떨어지므로 "}$${4 * l}$로 나누면 $n=${ns.join(",")}$이다.`,
      `$u=${inner(a, b)}$, $v=${inner(c, e)}$${e === 0 ? "으로" : "로"} 놓는다. 근호 안만 더하면 $b^2=u+v+2\\sqrt{uv}$에서 마지막 항이 빠진다. 양변에서 $u+v$를 빼고 $2v$로 나누면 $\\frac{b^2-u-v}{2v}=\\frac{\\sqrt{uv}}{v}=\\frac{\\sqrt u}{\\sqrt v}$이다.`,
      `$b^2$이 자연수이면 이 비는 유리수이다. 기약분수는 제곱해도 분자와 분모에 공통인 소인수가 없다. 따라서 이 비의 제곱 $\\frac{u}{v}$를 약분하면 분자와 분모가 모두 제곱수여야 한다.`,
      `거꾸로 자연수 $h,r,s$에 대하여 $u=hr^2$, $v=hs^2$이면 $b=(r+s)\\sqrt h$이므로 $b^2=(r+s)^2h$는 자연수이다. 각 후보에서 두 합을 확인한다.`,
      ...trials.map((t) => t.show),
      `앞의 조건을 만족하면서 뒤의 조건을 만족하지 않는 경우는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$a^2$이 자연수이면 $q$도 자연수이고 $pq=${d * d}$, $0<q<${d}$임을 밝혔다.`,
        partial: `두 근호의 합에 차를 곱하여 $${d}$를 얻었다.`,
        alternative: `$p=${2 * l}n+${d}+2xy$에서 $2xy$가 정수임을 보이고 제곱의 차를 이용해 약수 쌍을 구했다.`,
        error: `$q=${d}$이면 $p=${d}$, $${4 * l}n=0$인데도 후보에 넣었다.`,
      },
      {
        full: `$q$의 후보 $${qs.length}$개를 모두 조사하고 $n=${ns.join(",")}$에서 처음 합을 검산했다.`,
        partial: `$${4 * l}n=p+q-${2 * d}$로 $n$을 구하는 식을 세웠다.`,
        alternative: `$1\\le q<${d}$, $p\\le ${d * d}$에서 $n$의 상한을 얻어 그 안의 자연수를 전수 조사했다.`,
        error: bad.length
          ? `$${4 * l}n=${bad[0]}$에서 $n$이 자연수가 아닌데도 남겼다.`
          : `약수 중 $q=${qs[0]}$을 빠뜨려 $n=${ns[0]}$에서 첫 합을 확인하지 않았다.`,
      },
      {
        full: `기약분수의 분자와 분모가 제곱수여야 함을 밝혀 ${answer}에서만 뒤의 조건이 깨짐을 보였다.`,
        partial: `$n=${yes.n}$에서 두 합이 모두 자연수의 양의 제곱근임을 보였다.`,
        alternative: `$b^2$이 자연수일 조건이 $uv$가 제곱수인 것임을 증명하고 $${fails[0].u}\\times ${fails[0].v}$ 등 각 곱을 확인했다.`,
        error: `$n=${yes.n}$에서 $${yes.u}\\ne ${yes.v}$라는 이유만으로 뒤의 합을 묶을 수 없다고 보았다.`,
      },
    ],
  };
}

export const rootCounterexamples = radicals({
  id: "reasoning-m3-root-counterexamples",
  title: "두 근호의 합에 관한 주장의 반례를 빠짐없이 찾기",
  difficulty: "심화상",
  insight:
    "앞의 합과 차를 각각 제곱하면 곱이 일정한 두 자연수가 생긴다. 뒤의 두 근호를 같은 근호로 바꿀 수 있는지는 그 비를 약분하여 판별한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [m, again, d, p, t, s, r] = read(
      content,
      figure,
      /^자연수 \$n\$에 대하여 \$a=\\sqrt\{([2-9]?)n\}\+\\sqrt\{([2-9]?)n\+([1-9]\d?)\}\$, \$b=\\sqrt\{([2-9]?)n([+-][1-9]\d?)?\}\+\\sqrt\{([2-9]?)n([+-][1-9]\d?)?\}\$이다\. \$a\$가 자연수의 양의 제곱근이면 \$b\$도 자연수의 양의 제곱근이라는 주장이 있다\. 반례가 되는 \$n\$을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const l = Number(m || 1),
      a = Number(p || 1),
      b = Number(t || 0),
      c = Number(s || 1),
      e = Number(r || 0);
    if (m !== again || a + b <= 0 || c + e <= 0)
      throw Error("자연수에서 근호 안의 조건을 확인해야 합니다.");
    // For z = ln, an integral square of the sum implies
    // 2√(z(z+d)) is an integer below 2z+d. The two squares
    // differ by d² ≥ 2(2z+d)−1, hence n < d². Scan n directly,
    // testing integer products without the author's factor pairs or ratios.
    const result: number[] = [];
    for (let n = 1; n < Number(d) ** 2; n++) {
      const first = l * n;
      if (!Number.isInteger(Math.sqrt(first * (first + Number(d))))) continue;
      if (!Number.isInteger(Math.sqrt((a * n + b) * (c * n + e))))
        result.push(n);
    }
    if (!result.length) throw Error("주어진 조건의 반례가 없습니다.");
    return `$n=${result.join(",")}$`;
  },
});
