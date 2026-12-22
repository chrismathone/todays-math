import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, response } from "../../lessons/shared";
import { distinctRealRoots, isZero, Q, q, toFrac } from "../exact";
import {
  countRegions,
  frac,
  integers,
  josa,
  less,
  num,
  poly,
  type Frac,
} from "../tex";

const write = (regions: ReturnType<typeof countRegions>) =>
  regions
    .map(
      ({ count, range }, i) =>
        `${range}이면 $${count}$개${i === regions.length - 1 ? "이다." : ""}`,
    )
    .join(", ");

function make(u: number, v: number) {
  const sum = u + v;
  const product = u * v;
  requireCondition(u < v && product !== 0 && sum !== 0);
  const zero = frac(product, sum);
  const constant = poly(integers(sum, -product), "a");
  const tail = constant.startsWith("-") ? constant : `+${constant}`;
  const breaks = [frac(u), frac(v), zero].sort((a, b) => (less(a, b) ? -1 : 1));
  // t에 대한 이차방정식의 두 근의 합 2a와 곱에서 개수를 정한다.
  const count = (a: Frac) => {
    const value = a.n / a.d;
    const disc = (value - u) * (value - v);
    if (a.d === 1 && (a.n === u || a.n === v)) return a.n > 0 ? 2 : 0;
    if (disc < 0) return 0;
    if (a.n === zero.n && a.d === zero.d) return a.n > 0 ? 3 : 1;
    if (sum * value - product < 0) return 2;
    return value > 0 ? 4 : 0;
  };
  const middle = (a: Frac, b: Frac) =>
    frac(a.n * b.d + b.n * a.d, 2 * a.d * b.d);
  const [x, y, z] = breaks;
  const points = [
    frac(x.n - x.d, x.d),
    x,
    middle(x, y),
    y,
    middle(y, z),
    z,
    frac(z.n + z.d, z.d),
  ];
  const answer = write(countRegions("a", breaks, points.map(count)));
  const negative = sum > 0 ? `a<${num(zero)}` : `a>${num(zero)}`;
  const positive = sum > 0 ? `a>${num(zero)}` : `a<${num(zero)}`;
  const outside = `$a<${u}$ 또는 $a>${v}$`;
  const single = (a: number) =>
    a > 0
      ? `$a=${a}$이면 $t=${a}$이므로 $x$는 $2$개`
      : `$a=${a}$이면 $t=${a}$이므로 $x$는 $0$개`;
  // 두 근의 곱이 양수이면서 a가 양수 또는 음수인 부분
  const four = points.flatMap((p) => (count(p) === 4 ? [p] : []));
  const both = [
    v > 0 && four.some((p) => p.n > v * p.d)
      ? `$a>${v > zero.n / zero.d ? v : num(zero)}$`
      : "",
    four.some((p) => p.n < u * p.d) ? `$${num(zero)}<a<${u}$` : "",
    four.some((p) => p.n > v * p.d) && zero.n / zero.d > v
      ? `$${v}<a<${num(zero)}$`
      : "",
  ].filter(Boolean);
  const fourText = zero.n / zero.d > v ? both.slice(1) : both;
  return {
    parameters: { linear: sum, constant: -product },
    branch: `${u > 0 ? "두 경계가 양수" : v < 0 ? "두 경계가 음수" : sum > 0 ? "경계의 합이 양수" : "경계의 합이 음수"}`,
    content: `실수 $a$에 대하여 $x$에 대한 사차방정식 $x^4-2ax^2${tail}=0$의 서로 다른 실근의 개수를 $a$의 값의 범위에 따라 빠짐없이 구하고, 경계가 되는 $a$의 값에서의 개수도 설명하시오.`,
    ...response(
      answer,
      mark(
        `$x^2=t$라 하면 $t^2-2at${tail}=0$이다. 실수 $t$가 양수이면 $x$는 $2$개, $0$이면 $1$개, 음수이면 $0$개이다. 서로 다른 $t$에서는 서로 다른 $x$가 나오므로 각각의 개수를 더하면 된다.`,
        `$x^2=t$로 바꾸고 양수인 $t$ 하나에 $x$가 $2$개 대응함을 말하였다.`,
        `$x^2$에 대한 완전제곱식으로 고쳐 $x^2$의 값의 부호를 조사해도 된다.`,
        `$t$의 실근의 개수를 그대로 $x$의 실근의 개수로 보았다.`,
      ),
      mark(
        `$t$에 대한 이차방정식의 판별식을 $D$라 하면 $\\dfrac{D}{4}=a^2-(${constant})=${factor(u)}${factor(v)}$이다. $${u}<a<${v}$이면 실수 $t$가 없으므로 $x$는 $0$개이다. ${single(u)}, ${single(v)}이다.`,
        `판별식을 $a$에 대한 두 일차식의 곱으로 나타내었다.`,
        `${josa(`(t-a)^2=${factor(u)}${factor(v)}`, "으로로")} 고쳐 우변의 부호를 조사해도 된다.`,
        `판별식이 $0$일 때 $t$가 음수일 수 있음을 확인하지 않았다.`,
      ),
      mark(
        `$t$의 두 근의 합은 $2a$, 곱은 $${constant}$이다. $${negative}$이면 곱이 음수이므로 두 근의 부호가 달라 $x$는 $2$개이다. $a=${num(zero)}$이면 $t=0$ 또는 $t=${num(frac(2 * zero.n, zero.d))}$이므로 $x$는 $${zero.n > 0 ? 3 : 1}$개이다.`,
        `두 근의 합과 곱을 구하고 곱이 음수인 경우의 개수를 정하였다.`,
        `$t^2-2at${tail}$의 그래프가 세로축과 만나는 높이로 부호를 판단해도 된다.`,
        `곱이 $0$인 경우를 곱이 양수인 경우와 함께 처리하였다.`,
      ),
      mark(
        `남은 경우는 ${outside}이면서 $${positive}$인 때이다. 이때 두 근은 부호가 같고 합이 $2a$이므로 $a>0$이면 $x$는 $4$개, $a<0$이면 $0$개이다. ${
          fourText.length
            ? `개수가 $4$인 범위는 ${fourText.join(" 또는 ")}이다.`
            : `이 범위에는 $a>0$인 값이 없으므로 개수가 $4$인 경우는 없다.`
        } 모든 경우를 모으면 ${answer}`,
        `두 근의 부호가 같을 때 합 $2a$의 부호로 개수를 정하였다.`,
        `판별식, 합, 곱의 부호를 표로 정리하여 모든 범위를 조사해도 된다.`,
        `두 근의 곱이 양수이면 언제나 두 근이 모두 양수라고 하였다.`,
      ),
      `경계가 되는 $${breaks.map(num).join("$, $")}$과 그 사이와 바깥의 네 범위를 모두 조사하였으므로 빠진 $a$의 값은 없다.`,
    ),
  };
}
function factor(r: number) {
  return `(a${r < 0 ? "+" : "-"}${Math.abs(r)})`;
}

export const quarticRootCensus = written({
  id: "reasoning-h1-equation-quartic-root-census",
  grade: "공통수학1",
  section: "삼차방정식과 사차방정식(2)",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["h1-02-08-c1", "h1-02-09-c1", "h1-02-26-c1"],
  title: "사차방정식의 실근의 개수를 모든 범위에서 분류하기",
  insight:
    "치환한 문자의 근과 원래 문자의 근은 개수가 다르다. 판별식, 두 근의 합과 곱의 부호를 함께 조사하고 세 경계값을 따로 확인해야 모든 실수에서 분류가 완성된다.",
  cases: [
    make(-2, 6),
    make(3, 6),
    make(-6, -3),
    make(-6, 2),
    make(-1, 2),
    make(2, 3),
    make(-3, -2),
    make(-2, 1),
  ],
  inspect(content) {
    const [tail] = read(
      content,
      /^실수 \$a\$에 대하여 \$x\$에 대한 사차방정식 \$x\^4-2ax\^2([+-]\d*a[+-]\d+)=0\$의 서로 다른 실근의 개수를 \$a\$의 값의 범위에 따라 빠짐없이 구하고, 경계가 되는 \$a\$의 값에서의 개수도 설명하시오\.$/,
    );
    const m = /^([+-])(\d*)a([+-]\d+)$/.exec(tail)!;
    const slope = Number(m[2] || 1) * (m[1] === "-" ? -1 : 1);
    const constant = Number(m[3]);
    const census = (a: Q) =>
      distinctRealRoots([
        a.mul(q(slope)).add(q(constant)),
        q(0),
        a.mul(q(-2)),
        q(0),
        q(1),
      ]);
    // 서로 다른 실근의 개수는 판별식이 0인 곳에서만 바뀐다. 이 사차식의
    // 판별식은 상수항과 (a²-상수항)²의 곱에 비례하므로 경계는 아래가 전부이다.
    const root = Math.round(Math.sqrt(slope * slope + 4 * constant));
    requireCondition(root > 0 && root * root === slope * slope + 4 * constant);
    const breaks = [
      new Q(-constant, slope),
      new Q(slope - root, 2),
      new Q(slope + root, 2),
    ].sort((a, b) => a.cmp(b));
    requireCondition(breaks.every((b, i) => !i || breaks[i - 1].cmp(b) < 0));
    const half = new Q(1, 2);
    const [x, y, z] = breaks;
    const points = [
      x.sub(q(1)),
      x,
      x.add(y).mul(half),
      y,
      y.add(z).mul(half),
      z,
      z.add(q(1)),
    ];
    const counts = points.map(census);
    const edge = new Q(-constant, slope);
    const [low, high] = breaks
      .filter((b) => !b.eq(edge))
      .map((b) => num(toFrac(b)));
    const answer = write(countRegions("a", breaks.map(toFrac), counts));
    requireCondition(!isZero(edge));
    return proof(
      answer,
      "$x^2=t$",
      [
        `$${low}<a<${high}$`,
        ...breaks
          .filter((b) => !b.eq(edge))
          .map(
            (b) =>
              `$a=${num(toFrac(b))}$이면 $t=${num(toFrac(b))}$이므로 $x$는 $${census(b)}$개`,
          ),
      ],
      [`$a=${num(toFrac(edge))}$이면`, `$x$는 $${census(edge)}$개이다.`],
      answer,
    );
  },
});
