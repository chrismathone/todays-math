import type { ReasoningCase } from "../types";
import { coefficient, formulas, mark, read, reals, root } from "./shared";

// Total, known sign and count, known rationality and count, desired sign and class.
const givens = [
  [7, true, 2, true, 3, true, false],
  [8, false, 5, true, 2, true, false],
  [9, true, 3, false, 7, true, false],
  [7, false, 4, false, 4, true, false],
  [7, true, 2, true, 4, false, true],
  [8, false, 3, true, 6, false, true],
  [9, true, 4, false, 3, false, true],
  [7, false, 5, false, 4, false, true],
  [7, true, 3, true, 2, true, true],
  [8, false, 4, true, 5, true, true],
  [9, true, 2, false, 6, true, true],
  [8, false, 5, false, 2, true, true],
] as const;

type Row = {
  x: number;
  y: number;
  s: number;
  t: number;
  zero: number;
  fixed: number;
  free: number;
};

function variety(positive: boolean, irrational: boolean) {
  return `${positive ? "양" : "음"}의 ${irrational ? "무리수" : "유리수"}`;
}

function make([
  n,
  positive,
  p,
  knownIrr,
  count,
  same,
  irr,
]: (typeof givens)[number]): ReasoningCase {
  const first = positive ? "양수" : "음수",
    second = positive ? "음수" : "양수";
  const goal = variety(same, irr);
  const total = knownIrr ? count : n - count;
  const pair = (m: number) => (m * (m - 1)) / 2;
  const rows: Row[] = [];
  const analysis: string[] = [];
  const m = same ? (irr ? "xs+yt" : "f(s)+f(t)") : "xt+ys";
  const h = same ? "f(x)+f(y)" : "xy";
  const numbers = (xs: number[]) => `$${xs.join(",")}$`;
  for (const zero of [0, 1]) {
    const q = n - p - zero;
    const start = Math.max(0, total - q),
      end = Math.min(total, p);
    const part: Row[] = [];
    for (let x = start; x <= end; x++) {
      const y = total - x,
        s = p - x,
        t = q - y;
      const fixed = same
        ? irr
          ? x * s + y * t
          : pair(s) + pair(t)
        : x * t + y * s;
      const free = same ? pair(x) + pair(y) : x * y;
      part.push({ x, y, s, t, zero, fixed, free });
    }
    const pick = (fn: (row: Row) => number) => numbers(part.map(fn));
    const tuples = formulas(part.map((t) => `(${t.y},${t.s},${t.t})`));
    analysis.push(
      `$0$이 ${zero ? "있으면" : "없으면"} ${second}는 $${n}-${p}${zero ? "-1" : ""}=${q}$개이다. $0\\le ${total}-x\\le ${q}$이고 $0\\le x\\le ${p}$이므로 $x$는 ${pick((t) => t.x)}이다. 이 순서로 $(y,s,t)$는 ${tuples}이다. 따라서 $m$은 ${pick((t) => t.fixed)}, $h$는 ${pick((t) => t.free)}이고 $m+h$는 ${pick((t) => t.fixed + t.free)}이다.`,
    );
    rows.push(...part);
  }
  const low = Math.min(...rows.map((r) => r.fixed)),
    high = Math.max(...rows.map((r) => r.fixed + r.free));
  const minima = rows.filter((r) => r.fixed === low),
    maxima = rows.filter((r) => r.fixed + r.free === high);
  const counts = (rows: Row[]) =>
    formulas([...new Set(rows.map((r) => r.x))].sort((a, b) => a - b));
  const answer = `최소 $${low}$쌍일 때 $x$는 ${counts(minima)}, 최대 $${high}$쌍일 때 $x$는 ${counts(maxima)}`;
  function example({ x, y, s, t, zero, fixed, free }: Row, maximum: boolean) {
    const distinctRoots = irr === maximum;
    const primes = [2, 3, 5, 7, 11, 13];
    const show = (j: number) =>
      distinctRoots ? root(primes[j]) : `${coefficient(j + 1)}${root(2)}`;
    const values: string[] = [];
    for (let j = 0; j < x + y; j++)
      values.push(`${j < x === positive ? "" : "-"}${show(j)}`);
    for (const [size, plus] of [
      [s, positive],
      [t, !positive],
    ] as const)
      for (let i = 1; i <= size; i++) values.push(String(plus ? i : -i));
    if (zero) values.push("0");
    const calc = same
      ? irr
        ? `${x}\\times ${s}+${y}\\times ${t}`
        : `f(${s})+f(${t})`
      : `${x}\\times ${t}+${y}\\times ${s}`;
    const extra = same ? `f(${x})+f(${y})` : `${x}\\times ${y}`;
    return `${maximum ? "최대" : "최소"}인 예는 ${formulas(values)}이다. $x=${x}$이고 $m=${calc}=${fixed}$, $h=${extra}=${free}$이다. 무리수끼리의 곱이 ${distinctRoots ? "무리수" : "유리수"}이므로 모두 $${maximum ? `${fixed}+${free}=${high}` : low}$쌍이다.`;
  }
  const [a] = minima,
    [b] = maxima;
  return {
    parameters: { n, positive, p, knownIrr, count, same, irr },
    branch: !same
      ? "부호가 다른 두 수의 무리수 곱"
      : irr
        ? "같은 부호의 무리수 곱"
        : "같은 부호의 유리수 곱",
    content: `서로 다른 실수 $${n}$개 중 ${first}는 $${p}$개, ${knownIrr ? "무리수" : "유리수"}는 $${count}$개이다. 두 수를 골라 곱이 ${goal}가 되는 쌍을 순서 없이 센다. ${variety(positive, true)}의 개수를 $x$라 할 때 쌍의 수의 최솟값과 최댓값, 각각에서 가능한 $x$를 모두 구하고 두 끝값을 만드는 예를 들어 설명하시오.`,
    answer,
    steps: [
      `무리수는 모두 $${knownIrr ? total : `${n}-${count}=${total}`}$개이다. 유리수 $0$은 많아야 하나이고 곱을 $0$으로 만들므로 쌍을 셀 때 뺀다.`,
      `곱이 ${same ? "양수" : "음수"}이려면 두 수의 부호가 ${same ? "같아야" : "달라야"} 한다. ${first} 중 무리수와 유리수의 개수를 각각 $x$, $s$라 하고 ${second}에서는 각각 $y$, $t$라 한다. 그러면 $y=${total}-x$, $s=${p}-x$이고 $t$는 ${second}의 개수에서 $y$를 뺀 값이다.`,
      `유리수끼리 곱하면 유리수이다. 무리수에 $0$이 아닌 유리수를 곱하면 무리수이다. 곱이 유리수라면 곱을 처음에 곱한 유리수로 나누어 무리수를 유리수로 나타낼 수 있으므로 모순이다.`,
      `${same ? "수 $j$개에서 두 개를 차례로 고르면 한 쌍이 두 번 세어지므로 $f(j)=j(j-1)\\div 2$가지이다. " : ""}부호가 맞는 쌍 중 ${irr ? "유리수와 무리수 하나씩인" : "유리수 두 개를 고르는"} $m=${m}$쌍은 반드시 센다. 무리수끼리의 $h=${h}$쌍은 더 셀 수도 있으므로 $m$쌍 이상 $m+h$쌍 이하이다.`,
      ...analysis,
      `$m$의 최솟값은 $x$가 ${counts(minima)}일 때 $${low}$이고 $m+h$의 최댓값은 $x$가 ${counts(maxima)}일 때 $${high}$이다.`,
      `각 배치에서 유리수는 서로 다른 정수로 정한다. 무리수의 절댓값을 $${root(2)}$의 서로 다른 자연수배로 정하면 무리수끼리의 곱은 $2$의 정수배이다. 서로 다른 소수의 제곱근으로 정하면 두 소수의 곱이 제곱수가 아니므로 무리수끼리의 곱도 무리수이다. 부호만 맞추면 두 끝값이 모두 가능하다.`,
      example(a, false),
      example(b, true),
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `영이 없거나 하나인 경우에 $x+y=${total}$, $x+s=${p}$를 이용해 모두 분류한다.`,
        `$0$은 ${first}도 ${second}도 아니지만 유리수에 포함함을 밝힌다.`,
        `${second}의 개수를 $${n - p}$ 또는 $${n - p - 1}$로 정하고 그쪽 무리수부터 센다.`,
        `$0$이 없어야 한다고 보아 ${second}가 $${n - p - 1}$개일 때를 놓친다.`,
      ),
      mark(
        `반드시 세는 $m=${m}$과 추가할 수 있는 $h=${h}$를 구별한다.`,
        `곱이 ${goal}가 되려면 부호가 ${same ? "같아야" : "달라야"} 함을 확인한다.`,
        `부호가 맞는 전체 쌍에서 종류가 맞지 않는 쌍을 빼서 양쪽 한계를 구한다.`,
        `무리수끼리 곱하면 항상 ${irr ? "무리수" : "유리수"}라고 한다.`,
      ),
      mark(
        `모든 배치를 비교해 $${low}$쌍과 $${high}$쌍이 가능한 $x$를 빠짐없이 찾는다.`,
        `$x=${a.x}$일 때 $m=${a.fixed}$인 배치를 찾는다.`,
        `유리수의 개수 $s$를 바꾸며 표를 만들고 $x=${p}-s$로 되돌린다.`,
        `$x=${b.x}$에서 추가 가능한 $${b.free}$쌍을 제외한 채 최댓값을 정한다.`,
      ),
      mark(
        `유리수와 무리수의 곱에 맞는 실제 수를 골라 두 끝값이 모두 가능함을 보인다.`,
        `$${low}$쌍인 예에서 ${first}가 $${p}$개인지 확인한다.`,
        `무리수의 절댓값으로 $\\sqrt{3}$의 서로 다른 양의 유리수배 또는 서로 다른 소수의 제곱근을 쓴다.`,
        `같은 수를 두 번 써서 $${n}$개의 수가 서로 다르다는 조건을 어긴다.`,
      ),
    ],
  };
}

export const productPairs = reals({
  id: "reasoning-m3-product-pairs",
  title: "곱의 부호와 종류가 맞는 쌍의 두 끝값 만들기",
  difficulty: "심화상",
  insight:
    "영의 유무와 무리수의 부호를 함께 나누고, 반드시 세는 쌍과 곱의 종류가 달라질 수 있는 쌍을 구별한 뒤 실제 수로 두 한계를 달성해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [size, side, known, group, amount, target, kind, ask] = read(
      content,
      figure,
      /^서로 다른 실수 \$([5-9]|10)\$개 중 (양|음)수는 \$([1-9])\$개, (무리수|유리수)는 \$([1-9])\$개이다\. 두 수를 골라 곱이 (양|음)의 (무리수|유리수)가 되는 쌍을 순서 없이 센다\. (양|음)의 무리수의 개수를 \$x\$라 할 때 쌍의 수의 최솟값과 최댓값, 각각에서 가능한 \$x\$를 모두 구하고 두 끝값을 만드는 예를 들어 설명하시오\.$/,
    );
    const n = +size,
      p = +known;
    if (ask !== side || p >= n || +amount >= n)
      throw Error("개수 또는 물어본 부호가 잘못되었습니다.");
    // Use explicit signed representatives. In one set the irrational
    // magnitudes are j√2, in the other they are roots of different primes.
    // These exhaust both extremes, since only irrational-irrational pairs
    // can change type at fixed signs. Count every unordered pair directly.
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
    const scores = new Map<number, Set<number>>();
    for (let zero = 0; zero <= 1; zero++)
      for (let mask = 0; mask < 1 << (n - zero); mask++) {
        const bits = Array.from(
          { length: n - zero },
          (_, i) => !!(mask & (1 << i)),
        );
        const irrs = bits.filter(Boolean).length;
        if ((group === "무리수" ? irrs : n - irrs) !== +amount) continue;
        const x = bits.slice(0, p).filter(Boolean).length;
        for (const split of [false, true]) {
          const squares = bits.map((isI, i) => {
            const d = isI
              ? split
                ? primes[i]
                : 2 * (i + 1) ** 2
              : (i + 1) ** 2;
            return i < p === (side === "양") ? d : -d;
          });
          let count = 0;
          for (let i = 0; i < squares.length; i++)
            for (let j = 0; j < i; j++) {
              const product = squares[i] * squares[j];
              if (
                product > 0 === (target === "양") &&
                Number.isInteger(Math.sqrt(Math.abs(product))) ===
                  (kind === "유리수")
              )
                count++;
            }
          if (!scores.has(count)) scores.set(count, new Set());
          scores.get(count)!.add(x);
        }
      }
    if (!scores.size) throw Error("조건에 맞는 실수의 배치가 없습니다.");
    const low = Math.min(...scores.keys()),
      high = Math.max(...scores.keys());
    const xs = (r: number) =>
      formulas([...scores.get(r)!].sort((a, b) => a - b));
    return `최소 $${low}$쌍일 때 $x$는 ${xs(low)}, 최대 $${high}$쌍일 때 $x$는 ${xs(high)}`;
  },
});
