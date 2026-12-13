import type { ReasoningCase } from "../types";
import { algebra, coefficient, list, mark, pairs, read } from "./shared";

// An endpoint of a band may or may not be included. Its inclusion is
// independent of a tie between the two nearest possible horizontal shifts.
const givens = [
  [2, 2, 0, 1],
  [2, 6, 1, 0],
  [2, 10, 1, 1],
  [4, 4, 0, 0],
  [6, 6, 0, 1],
  [2, 3, 1, 1],
  [2, 7, 0, 0],
  [3, 2, 0, 1],
  [3, 5, 1, 0],
  [4, 5, 1, 1],
  [5, 4, 1, 0],
  [2, 5, 0, 1],
  [3, 4, 1, 0],
  [3, 7, 0, 0],
  [4, 3, 1, 1],
  [5, 3, 0, 0],
] as const;

function make([a, d, low, high]: (typeof givens)[number]): ReasoningCase {
  const lower = a - 1,
    upper = a + 1;
  const left = low ? "<" : "\\le ",
    right = high ? "<" : "\\le ";
  const s = 2 * a,
    t = upper * d,
    C = a * lower,
    D = a * upper;
  const i = Math.floor(t / s),
    j = i + 1;
  const r = t - i * s,
    h = j * s - t;
  const ps = [i, j].filter((p) => Math.abs(p * s - t) === Math.min(r, h));
  const rows = ps.map((p) => ({
    p,
    l: C * p * p,
    u: D * (d - p) ** 2,
    q: C * p * p + low,
  }));
  const base = rows[0].l + rows[0].u,
    k = base + low + high;
  const answer = `최솟값은 $${k}$, 그때의 $(p,q)$는 ${pairs(rows.map(({ p, q }) => [p, q]))}`;
  return {
    parameters: { a, lower, upper, d, left: left.trim(), right: right.trim() },
    branch:
      r === h
        ? "이웃한 두 이동 모두 가능"
        : r < h
          ? "작은 이동만 가능"
          : "큰 이동만 가능",
    content: `정수 $p,q,k$에 대하여 $y=${a}x^2$의 그래프를 $x$축 방향으로 $p$만큼, $y$축 방향으로 $q$만큼 평행이동하면 $y=f(x)$의 그래프가 된다. 모든 실수 $x$에서 $${coefficient(lower)}x^2${left}f(x)${right}${upper}(x-${d})^2+k$이다. $k$의 최솟값과 그때의 $(p,q)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `평행이동해도 이차항의 계수 $${a}$은 그대로이므로 $f(x)=${a}(x-p)^2+q$이다. 모든 $x$에서 성립하려면 각 부등호의 오른쪽에서 왼쪽을 뺀 값의 최솟값을 살펴야 한다.`,
      `왼쪽의 차를 $A$라 하면 $A=x^2-${s}px+${a}p^2+q$이다. $x^2-${s}px=(x-${a}p)^2-${a * a}p^2$이므로 $A=(x-${a}p)^2+q-${C}p^2$이다.`,
      `제곱은 음수가 아니고 $x=${a}p$에서 $0$이다. 따라서 $q-${C}p^2$${low ? "은 양의 정수여야 하므로 적어도 $1$" : "은 $0$ 이상"}이다. 거꾸로 이 조건이면 충분하다.`,
      `오른쪽의 차를 $B$라 한다. $z=x-${d}$, $w=${d}-p$라 두면 $x-p=z+w$이다. $B=${upper}z^2+k-${a}(z+w)^2-q$를 전개하면 $B=z^2-${s}wz-${a}w^2+k-q$이다.`,
      `$z^2-${s}wz=(z-${a}w)^2-${a * a}w^2$이므로 $B=(z-${a}w)^2+k-q-${D}w^2$이다. $x=${d}+${a}w$에서 제곱이 $0$이 된다. 따라서 $k-q-${D}w^2$${high ? "은 양의 정수이므로 적어도 $1$이어야" : "은 $0$ 이상이어야"} 하고 거꾸로도 성립한다.`,
      `$T=${C}p^2+${D}(${d}-p)^2$이라 두면 두 조건을 더하여 $k\\ge T${low + high ? "+" + (low + high) : ""}$이다. $q=${C}p^2${low ? "+1" : ""}$이면 등호가 가능하고, $q$가 더 크면 $k$도 더 커진다.`,
      `정수 $p$를 고르기 위해 $T$를 전개한다. $T=${C + D}p^2-${2 * D * d}p+${D * d * d}$이다. 두 배 하면 $2T=${s * s}p^2-${2 * s * t}p+${2 * D * d * d}$이므로 $2T=(${s}p-${t})^2+${2 * D * d * d}-${t * t}$이다.`,
      `$${s}p$는 $${s}$의 배수이므로 $${t}$ 바로 양쪽의 $${s}\\times ${i}=${s * i}$, $${s}\\times ${j}=${s * j}$만 비교하면 된다. 차의 절댓값은 각각 $${t}-${s * i}=${r}$, $${s * j}-${t}=${h}$이다. 다른 배수는 더 멀다. 따라서 $p$는 ${list(ps)}${r === h ? " 모두 가능하다." : " 한 가지만 가능하다."}`,
      ...rows.flatMap(({ p, l, u, q }) => [
        `$p=${p}$이면 $${C}\\times ${p}^2=${l}$, $${D}\\times (${d}-${p})^2=${u}$이다. 따라서 $q=${l}${low ? `+1=${q}` : ""}$, $k=${l}+${u}${low + high ? "+" + (low + high) : ""}=${k}$이다.`,
        `대입하면 $A=(x-${a * p})^2+${q}-${l}$, $B=(x-${t - a * p})^2+${k}-${q}-${u}$이다. 최솟값이 각각 $${low}$, $${high}$이므로 모든 $x$에서 성립한다.`,
      ]),
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫 번째 차가 $x=${a}p$에서 가장 작아지므로 $q\\ge ${C}p^2${low ? "+1" : ""}$임을 보였다.`,
        `평행이동한 식을 $f(x)=${a}(x-p)^2+q$로 썼다.`,
        `$x=${a}p$를 먼저 대입한 뒤 다른 $x$에서는 제곱만큼 여유가 생김을 보였다.`,
        `모든 $x$가 조건인데 $x=p$만 대입해 첫 번째 비교를 끝냈다.`,
      ),
      mark(
        `두 번째 차에서 $k-q\\ge ${D}(${d}-p)^2${high ? "+1" : ""}$임을 보이고 거꾸로도 확인했다.`,
        `$x-${d}$를 새 문자로 바꾸고 두 번째 차를 전개했다.`,
        `두 번째 차를 바로 $x$의 식으로 전개하여 $x=${t}-${a}p$에서 최소임을 보였다.`,
        high
          ? `오른쪽에서 두 값이 같아지는 경우도 허용했다.`
          : `오른쪽의 등호를 제외하여 $k$를 $1$ 더 크게 구했다.`,
      ),
      mark(
        `$2T$를 제곱꼴로 바꿔 $${s * i}$와 $${s * j}$를 비교하고 다른 배수를 배제했다.`,
        `두 비교를 합하여 $p$만으로 $k$가 적어도 얼마인지 나타냈다.`,
        `$p$를 $1$씩 바꿔 $T$의 변화량을 구하고 작아지다가 커지는 경계를 찾았다.`,
        r === h
          ? `$${t}$에서 같은 만큼 떨어진 두 배수 중 하나를 빠뜨렸다.`
          : `정수 조건을 무시하고 $${s}p=${t}$로 정했다.`,
      ),
      mark(
        `$k=${k}$일 때 가능한 모든 $q$를 정하고 두 차의 최솟값을 검사했다.`,
        `$p=${ps[0]}$에서 가장 작은 $q=${rows[0].q}$를 구했다.`,
        `$k=${k}$를 대입하여 $q$가 가질 수 있는 양 끝값이 같음을 확인했다.`,
        `$q$를 더 크게 해도 같은 $k$가 가능하다고 보았다.`,
      ),
    ],
  };
}

export const graphBand = algebra({
  id: "reasoning-m3-reach-graph-band",
  section: "이차함수와 그래프",
  title: "두 그래프 사이의 평행이동",
  difficulty: "심화상",
  insight:
    "평행이동한 함수와 두 함수의 차가 각각 가장 작아지는 입력을 구하고, 등호의 허용 여부와 정수 이동에서 가장 가까운 두 후보를 함께 판단해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [A, L, left, right, U, H] = read(
      content,
      figure,
      /^정수 \$p,q,k\$에 대하여 \$y=([2-8])x\^2\$의 그래프를 \$x\$축 방향으로 \$p\$만큼, \$y\$축 방향으로 \$q\$만큼 평행이동하면 \$y=f\(x\)\$의 그래프가 된다\. 모든 실수 \$x\$에서 \$([2-7]?)x\^2(<|\\le )f\(x\)(<|\\le )([3-9])\(x-([1-9]\d?)\)\^2\+k\$이다\. \$k\$의 최솟값과 그때의 \$\(p,q\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const a = Number(A),
      l = Number(L || 1),
      u = Number(U),
      d = Number(H);
    if (l >= a || u <= a) throw Error("세 그래프의 모양을 확인해야 합니다.");
    // Reconstruct each gap -b*x²+2v*x+c from the printed functions at
    // 0,1,-1. Its largest value is (bc+v²)/b; round only at the end.
    const required = (gap: (x: number) => number, strict: boolean) => {
      const c = gap(0),
        minus = gap(-1),
        plus = gap(1);
      const b = c - (plus + minus) / 2,
        v = (plus - minus) / 4;
      const max = (b * c + v * v) / b;
      return strict ? Math.floor(max) + 1 : Math.ceil(max);
    };
    const least = (p: number) => {
      const base = (x: number) => a * (x - p) ** 2;
      const q = required((x) => l * x * x - base(x), left === "<");
      return [
        p,
        q,
        q + required((x) => base(x) - u * (x - d) ** 2, right === "<"),
      ];
    };
    // p=0 supplies a feasible k. Testing at x=p and x=d rules out
    // any p with l*p² > k because k >= q >= l*p².
    let min = least(0)[2];
    const bound = Math.floor(Math.sqrt(min / l));
    const hits: number[][] = [];
    for (let p = -bound; p <= bound; p++) {
      const [, q, k] = least(p);
      if (k > min) continue;
      if (k < min) {
        hits.length = 0;
        min = k;
      }
      hits.push([p, q]);
    }
    return `최솟값은 $${min}$, 그때의 $(p,q)$는 ${pairs(hits)}`;
  },
});
