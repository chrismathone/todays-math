import { eulReul, euroRo, iGa, waGwa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { read, root, times } from "./shared";

const givens = [
  [2, 6, 2],
  [3, 8, 3],
  [5, 7, 1],
  [6, 7, 4],
  [7, 10, 3],
  [10, 11, 3],
  [11, 9, 5],
  [13, 10, 2],
  [14, 1, 5],
  [15, 2, 8],
  [17, 3, 7],
  [19, 4, 9],
  [21, 5, 8],
  [22, 2, 9],
  [23, 3, 11],
  [26, 2, 7],
] as const;

function make([radicand, p, q]: (typeof givens)[number]): ReasoningCase {
  const k = Math.floor(Math.sqrt(radicand)),
    r = root(radicand);
  const h = Math.abs(p - q),
    positive = p > q;
  const v = h * h * radicand;
  const m = Math.floor(Math.sqrt(v)),
    whole = m - h * k;
  const low = positive ? q + whole : q - whole - 1,
    high = low + 1;
  const boundary = positive ? `${m + 1}-${h}${r}` : `${h}${r}-${m}`;
  const answer = `$0\\le x<${boundary}$이면 $${low}$번, $${boundary}\\le x<1$이면 $${high}$번`;
  const sign = positive ? "+" : "-";
  return {
    parameters: { radicand, p, q },
    branch: positive ? "more-r" : "more-complements",
    content: `$${r}$의 소수 부분을 $r$이라 하자. 처음 수 $x$는 $0\\le x<1$이다. $r$을 더하는 일을 $${p}$번, $1-r$을 더하는 일을 $${q}$번 임의의 순서로 하되 더할 때마다 소수 부분만 남긴다. 바로 전보다 수가 작아진 횟수를 $x$의 범위에 따라 구하시오. 순서를 바꾸어도 그 횟수가 같은 까닭과 두 범위를 나누는 수가 무리수인 까닭을 설명하시오.`,
    answer,
    steps: [
      `매번 얼마를 버리는지 살피면 덧셈의 순서를 일일이 따질 필요가 없다. $${k}^2=${k * k}<${radicand}<${(k + 1) ** 2}=${k + 1}^2$이므로 $${k}<${r}<${k + 1}$이고 $r=${r}-${k}$이다. 따라서 $0<r<1$이고 $0<1-r<1$이다.`,
      `남아 있는 수를 $y$, 더하는 수를 $u$라 하면 $0\\le y<1$이고 $0<u<1$이다. $y+u<1$이면 더한 뒤의 수와 더하기 전의 수의 차는 $(y+u)-y=u>0$이다. $1\\le y+u<2$이면 $1$을 빼므로 그 차는 $(y+u-1)-y=u-1<0$이다. 합이 정확히 $1$일 때도 $0$이 되므로 작아진다.`,
      `더한 수의 총합을 $T$, 작아진 횟수를 $N$이라 한다. 작아질 때마다 $1$씩 빼므로 마지막 수는 $x+T-N$이다. $0\\le x+T-N<1$에서 $N\\le x+T<N+1$이다. 즉 $N$은 $x+T$의 정수 부분으로, 순서가 달라도 총합이 같으면 변하지 않는다.`,
      `$T=${times(p, "r")}+${times(q, "(1-r)")}=${q}+(${p}-${q})r=${q}${sign}${h}r$이다. 여기서 $${h}r=${h}(${r}-${k})=${h}${r}-${h * k}$이므로 $${h}${r}$${iGa(radicand)} 어느 두 정수 사이에 있는지 찾는다.`,
      `$${m}^2=${m * m}<${h}^2\\times ${radicand}=${v}<${(m + 1) ** 2}=${m + 1}^2$이다. 따라서 $${m}<${h}${r}<${m + 1}$이고 세 수에서 $${h * k}$${eulReul(h * k)} 빼면 $${whole}<${h}r<${whole + 1}$이다.`,
      positive
        ? `각 수에 $${q}$${eulReul(q)} 더하면 $${q}+${whole}<T<${q}+${whole + 1}$이므로 $${low}<T<${high}$이다.`
        : `$${q}$에서 큰 수를 뺄수록 작아지므로 $${q}-${whole + 1}<T<${q}-${whole}$이다. 즉 $${low}<T<${high}$이다.`,
      `$0\\le x<1$이므로 $${low}<x+T<${high + 1}$이다. 가능한 정수 부분은 $${low}$${waGwa(low)} $${high}$뿐이다. $x+T=${high}$${iGa(high)} 되는 경계는 $x=${high}-T=${high}-\\{${q}${sign}(${h}${r}-${h * k})\\}=${boundary}$이다.`,
      `이 경계는 $0$보다 크고 $1$보다 작다. 경계보다 작게 출발하면 $x+T<${high}$이므로 $N=${low}$이다. 경계에서 출발하면 $x+T-N=${high}-${high}=0$이 되고, 그보다 크게 출발해도 $x+T<${high + 1}$이므로 $N=${high}$이다.`,
      `만일 경계가 유리수이면 $${h}${r}$도 정수와 유리수의 합 또는 차이므로 유리수이다. 이를 $${h}$${euroRo(h)} 나누면 $${r}$도 유리수가 된다. 기약분수를 제곱해 정수가 되려면 처음부터 분모가 $1$이어야 하는데, $${radicand}$${iGa(radicand)} 제곱수가 아니므로 그럴 수 없다. 따라서 경계는 무리수이다.`,
      `처음 수가 $0$이면 마지막 수는 $T-${low}$${euroRo(low)} $0$과 $1$ 사이에 있고, 경계에서 시작하면 마지막 수가 $0$이므로 두 경우 모두 가능하다. 따라서 순서에 관계없이 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$r=${r}-${k}$일 때 더하는 두 수가 모두 $0$과 $1$ 사이임을 보이고, 수가 작아질 때만 $1$을 뺀다는 사실을 확인했다.`,
        partial: `$${k}<${r}<${k + 1}$에서 $r=${r}-${k}$${eulReul(k)} 구했다.`,
        alternative: `$r$을 더할 때는 직전 값이 $1-r$ 이상, $1-r$을 더할 때는 $r$ 이상인 경우에만 작아짐을 나누어 보였다.`,
        error: `직전 값이 $${r}-${k}$일 때 $1-r$을 더하면 정확히 $1$이므로 작아지지 않는다고 판단했다.`,
      },
      {
        full: `마지막 수가 $x+${q}${sign}${h}r-N$이고 $0$ 이상 $1$ 미만임을 써서 순서에 관계없이 $N$이 결정됨을 밝혔다.`,
        partial: `더하는 양의 합을 $${q}${sign}${h}r$로 정리했다.`,
        alternative: `이웃한 두 덧셈의 순서를 바꿔도 그 두 번의 합에서 빠지는 정수와 남는 수가 같음을 보이고, $r$과 $1-r$을 한 쌍씩 모아 $${Math.min(p, q)}$쌍을 먼저 처리했다.`,
        error: `$${p + q}$번의 덧셈에서 $1$을 뺀 횟수를 마지막 수에 반영하지 않았다.`,
      },
      {
        full: `$${m}<${h}${r}<${m + 1}$에서 두 횟수의 경계를 구하고 그 수가 무리수이며 경계에서는 $${high}$번임을 증명했다.`,
        partial: `$${low}<T<${high}$에서 가능한 두 횟수만 구했다.`,
        alternative: `$N=${low}$ 또는 $N=${high}$${eulReul(high)} 마지막 수의 식에 대입해 $0$ 이상 $1$ 미만인 출발 범위를 각각 구하고 경계의 무리수 여부를 설명했다.`,
        error: `$x=${boundary}$일 때 $N=${low}$${euroRo(low)} 잡아 마지막 수가 $1$이 되게 했다.`,
      },
    ],
  };
}

// A point on [0,1] is an exact pair a + b√d. Split each starting
// interval at the actual next jump, without using a formula for T.
type Point = [number, number];
type Piece = { lo: Point; hi: Point; shift: Point; drops: number };

export const fractionalDrops: ReasoningFamily = {
  id: "reasoning-m3-fractional-drops",
  grade: "중3",
  section: "무리수와 실수",
  title: "소수 부분만 남길 때 수가 작아지는 횟수",
  difficulty: "심화상",
  insight:
    "직전 수보다 작아지는 사건을 버린 정수와 연결해야 순서와 무관한 양을 찾고, 무리수인 경계에서 어느 쪽의 횟수를 적용할지 판단할 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [d, p, q] = read(
      content,
      figure,
      /^\$\\sqrt\{([1-9]\d?)\}\$의 소수 부분을 \$r\$이라 하자\. 처음 수 \$x\$는 \$0\\le x<1\$이다\. \$r\$을 더하는 일을 \$([1-9]|1\d|20)\$번, \$1-r\$을 더하는 일을 \$([1-9]|1\d|20)\$번 임의의 순서로 하되 더할 때마다 소수 부분만 남긴다\. 바로 전보다 수가 작아진 횟수를 \$x\$의 범위에 따라 구하시오\. 순서를 바꾸어도 그 횟수가 같은 까닭과 두 범위를 나누는 수가 무리수인 까닭을 설명하시오\.$/,
    ).map(Number);
    const k = Math.floor(Math.sqrt(d));
    if (k * k === d || p === q)
      throw new Error("서로 다른 두 범위가 없습니다.");
    function before([a, b]: Point, [c, e]: Point) {
      const x = a - c,
        y = b - e;
      if (x * y >= 0) return (x || y) < 0;
      return x * (x * x - y * y * d) < 0;
    }
    let pieces: Piece[] = [{ lo: [0, 0], hi: [1, 0], shift: [0, 0], drops: 0 }];
    for (let i = 0; i < p + q; i++) {
      const next: Piece[] = [];
      for (const { lo, hi, shift, drops } of pieces) {
        const a = shift[0] + (i < p ? -k : k + 1),
          b = shift[1] + (i < p ? 1 : -1);
        const cut: Point = [1 - a, -b];
        if (before(lo, cut))
          next.push({
            lo,
            hi: before(hi, cut) ? hi : cut,
            shift: [a, b],
            drops,
          });
        if (before(cut, hi))
          next.push({
            lo: before(lo, cut) ? cut : lo,
            hi,
            shift: [a - 1, b],
            drops: drops + 1,
          });
      }
      pieces = next;
    }
    const left = pieces[0],
      right = pieces.find((piece) => piece.drops !== left.drops);
    if (!right) throw new Error("횟수가 바뀌는 경계가 없습니다.");
    const [a, b] = right.lo;
    const threshold =
      b > 0 ? `${times(b, root(d))}-${-a}` : `${a}${times(b, root(d))}`;
    return `$0\\le x<${threshold}$이면 $${left.drops}$번, $${threshold}\\le x<1$이면 $${right.drops}$번`;
  },
};
