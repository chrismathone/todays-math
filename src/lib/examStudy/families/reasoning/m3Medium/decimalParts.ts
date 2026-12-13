import type { ReasoningCase } from "../types";
import { coefficient, list, mark, medium, read, root, signed } from "./shared";

// x [+ a] + weight*b = integer + sign*sqrt(radicand).
const data = [
  [false, 3, 0, 1, 5],
  [false, 3, 1, 1, 3],
  [false, 2, 4, -1, 6],
  [true, 4, 0, 1, 7],
  [true, 6, 2, 1, 5],
  [true, 5, 6, -1, 10],
  [false, -5, 0, -1, 6],
  [false, -6, -5, 1, 5],
  [false, -5, 1, -1, 8],
  [true, -7, 0, -1, 11],
  [true, -8, -4, 1, 3],
  [true, -7, 2, -1, 23],
] as const;

function surd(k: number, sign: number, d: number) {
  if (!k) return `${coefficient(sign)}${root(d)}`;
  return k < 0 && sign === 1
    ? `${root(d)}${k}`
    : `${k}${sign === 1 ? "+" : "-"}${root(d)}`;
}

function make([
  addA,
  weight,
  integer,
  sign,
  d,
]: (typeof data)[number]): ReasoningCase {
  const lhs = `x${addA ? "+a" : ""}${signed(weight)}b`;
  const rhs = surd(integer, sign, d);
  const p = addA ? 2 : 1;
  const q = Math.abs(1 + weight);
  const direction = Math.sign(1 + weight);
  const descending = direction > 0;
  const pa = `${coefficient(p)}a`;
  const h = surd(integer * direction, sign * direction, d);
  const floor = Math.floor(Math.sqrt(d));
  const lower = integer * direction + (sign === direction ? floor : -floor - 1);
  const limit = descending ? lower : q - lower - 1;
  const candidates = Array.from(
    { length: Math.floor(limit / p) + 1 },
    (_, i) => i,
  );
  const next = candidates.length;
  const numerators = candidates.map((a) =>
    surd(direction * (integer - p * a), direction * sign, d),
  );
  const answer = `${candidates.map((a, i) => `$(${a},\\frac{${numerators[i]}}{${q}})$`).join(", ")}이고 $x$는 모두 무리수`;
  const formula = `${q}b=h${descending ? "-" : "+"}${pa}`;
  const bounds = descending ? `${pa}\\le h` : `${pa}<${q}-h`;
  return {
    parameters: { addA, weight, integer, sign, d },
    branch: descending
      ? "정수 부분이 커질수록 소수 부분이 감소"
      : "정수 부분이 커질수록 소수 부분이 증가",
    content: `양수 $x$의 정수 부분을 $a$, 소수 부분을 $b$라 할 때 $${lhs}=${rhs}$이다. 가능한 $(a,b)$를 모두 구하고 각 경우에 $x$가 유리수인지 무리수인지 그 이유를 설명하시오.`,
    answer,
    steps: [
      `정수 부분과 소수 부분은 $x=a+b$로 연결된다. $a$는 $0$ 이상의 정수이고 $0\\le b<1$이므로 $b$의 범위를 이용하면 $a$의 후보를 정할 수 있다.`,
      `$x$ 대신 $a+b$를 넣으면 $a+b${addA ? "+a" : ""}${signed(weight)}b=${rhs}$이다. $b$의 계수가 $1${signed(weight)}=${1 + weight}$이므로 $${pa}${signed(1 + weight)}b=${rhs}$이다.`,
      `오른쪽의 절댓값을 $h$라 하면 $h=${h}$이다. ${descending ? `양변에서 $${pa}$를 빼서` : `$${pa}-${q}b=-h$의 양변에 $${q}b$와 $h$를 더해서`} $${formula}$를 얻는다.`,
      `$${floor}^2<${d}<${floor + 1}^2$이므로 $${floor}<${root(d)}<${floor + 1}$이다. ${integer ? (sign * direction === 1 ? `각 수에 $${integer * direction}$을 더하면` : `$${integer * direction}$에서 각각 빼면`) : "따라서"} $${lower}<h<${lower + 1}$이다.`,
      descending
        ? `$0\\le ${q}b<${q}$이어야 한다. $${pa}\\ge 0$이고 $h<${q}$이므로 $h-${pa}<${q}$는 항상 맞는다. $h-${pa}\\ge 0$, 곧 $${bounds}$만 확인하면 된다.`
        : `$0\\le ${q}b<${q}$이어야 한다. $h>0$이고 $${pa}\\ge 0$이므로 $h+${pa}>0$이다. $h+${pa}<${q}$에서 $${bounds}$이고 $${limit}<${q}-h<${limit + 1}$이다.`,
      `$${pa}$의 값은 정수이므로 $${pa}\\le ${limit}$이다. 따라서 가능한 $a$는 ${list(candidates)}이다. $a=${next}$부터는 $${pa}\\ge ${p * next}$이므로 제외한다.`,
      `$${formula}$에 대입하면 $${q}b$의 값은 차례로 ${numerators.map((v) => `$${v}$`).join(", ")}이다. 각각 $${q}$로 나누면 $b$를 얻는다. 모두 $0<b<1$이므로 $x=a+b$는 양수이고 실제로 정수 부분이 $a$이다.`,
      `이때 처음 식의 왼쪽은 $${pa}${signed(1 + weight)}b=${pa}${descending ? "+" : "-"}(h${descending ? "-" : "+"}${pa})$이므로 $${descending ? "" : "-"}h=${rhs}$이다. 따라서 원래 식을 만족한다.`,
      `$${d}$는 제곱수가 아니므로 $${root(d)}$의 값은 무리수이다.${integer ? ` 정수를 더하거나 무리수의 부호를 바꾸어도 유리수가 될 수 없으므로 $${rhs}$도 무리수이다.` : sign < 0 ? " 그 부호를 바꿔도 무리수이다." : ""} 만약 $x$가 유리수라면 $b=x-a$도 유리수이다. 그러면 처음 식의 왼쪽도 유리수가 되어 오른쪽과 같을 수 없다.`,
      `따라서 가능한 $(a,b)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$x=a+b$를 대입하여 $h=${h}$일 때 $${formula}$임을 보인다.`,
        `처음 식에 $x=a+b$를 바르게 넣는다.`,
        `$b=x-a$로 바꾼 뒤 $a\\le x<a+1$을 적용한다.`,
        `$b$의 계수를 $${weight}$ 그대로 둔다.`,
      ),
      mark(
        `$${bounds}$에서 가능한 정수 ${list(candidates)}를 찾고 대응하는 소수 부분을 검산한다.`,
        `$a=0$일 때 $b$를 구한다.`,
        `각 $a$에서 $b$가 $0$부터 $1$ 직전까지 변할 때 식의 양 끝을 비교한다.`,
        `양수의 정수 부분도 항상 양수라고 보고 $a=0$을 빠뜨린다.`,
      ),
      mark(
        `$x$가 유리수이면 처음 식의 값이 $${rhs}$일 수 없음을 설명한다.`,
        `$${root(d)}$의 값이 무리수임을 밝힌다.`,
        `각 $b$가 유리수라고 가정해 $${root(d)}$의 값까지 유리수가 되는 모순을 보인다.`,
        "근호가 보이면 그 식은 언제나 무리수라고 한다.",
      ),
    ],
  };
}

export const decimalParts = medium({
  id: "reasoning-m3-decimal-parts",
  section: "무리수와 실수",
  title: "소수 부분의 몇 배를 더하거나 뺀 식에서 원래 수 찾기",
  insight:
    "소수 부분이 가질 수 있는 범위를 정수 부분의 조건으로 바꾸고, 유리수끼리의 계산으로는 주어진 값을 만들 수 없음을 보여야 한다.",
  cases: data.map(make),
  solve(content, figure) {
    const [extra, weight, base, s, rad, tail] = read(
      content,
      figure,
      /^양수 \$x\$의 정수 부분을 \$a\$, 소수 부분을 \$b\$라 할 때 \$x(\+a)?([+-][2-9])b=(?:([1-9]\d?))?([+-]?)\\sqrt\{([1-9]\d?)\}(-[1-9]\d?)?\$이다\. 가능한 \$\(a,b\)\$를 모두 구하고 각 경우에 \$x\$가 유리수인지 무리수인지 그 이유를 설명하시오\.$/,
    );
    const r = Math.sqrt(+rad);
    if (Number.isInteger(r) || (base && (!s || tail)) || (!base && s === "+"))
      throw Error("무리수 조건을 확인해야 합니다.");
    const target = Number(base || tail || 0) + (s === "-" ? -r : r);
    // For each integer part evaluate the original expression at both
    // ends of its unit interval. Irrational target excludes equality.
    const matches: string[] = [];
    for (let a = 0; a <= Math.abs(target) + Math.abs(+weight) + 1; a++) {
      const at = (x: number) => x + (extra ? a : 0) + Number(weight) * (x - a);
      const start = at(a),
        end = at(a + 1);
      if ((start - target) * (end - target) >= 0) continue;
      const width = Math.abs(end - start);
      const numerator =
        end > start
          ? surd(Number(base || tail || 0) - start, s === "-" ? -1 : 1, +rad)
          : surd(start - Number(base || tail || 0), s === "-" ? 1 : -1, +rad);
      matches.push(`$(${a},\\frac{${numerator}}{${width}})$`);
    }
    if (!matches.length) throw Error("양수인 원래 수가 없습니다.");
    return `${matches.join(", ")}이고 $x$는 모두 무리수`;
  },
});
