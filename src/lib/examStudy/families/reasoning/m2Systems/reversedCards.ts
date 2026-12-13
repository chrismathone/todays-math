import type { ReasoningCase } from "../types";
import {
  integerSpan,
  list,
  mark,
  medium,
  numbers,
  ratio,
  read,
  requireData,
  tuples,
} from "./common";

const records = [
  ["합", 8, 30.5, 88, 0],
  ["합", 8, 37, 110, 1],
  ["합", 9, 40, 77, 2],
  ["합", 10, 34, 77, 3],
  ["합", 14, 40.5, 99, 4],
  ["합", 12, 56.5, 143, 5],
  ["차", 8, 24, 36, 0],
  ["차", 8, 46, 36, 1],
  ["차", 6, 55, 18, 2],
  ["차", 8, 61.5, 18, 3],
  ["차", 12, 68, 36, 4],
  ["차", 12, 51, 9, 5],
] as const;
const rules = [
  "바꾼 카드는 전체의 절반보다 적다",
  "바꾼 카드는 전체의 절반보다 많다",
  "바꾼 카드 수는 홀수이다",
  "바꾼 카드 수는 짝수이다",
  "바꾼 카드를 세 장씩 묶으면 남는 카드가 없다",
  "바꾼 카드를 세 장씩 묶으면 한 장이 남는다",
] as const;
const ask =
  "가능한 경우를 (처음 수, 바꾼 장수)의 순서쌍으로 모두 구하고 다른 경우가 없는 이유를 설명하시오";
const change =
  "그중 한 장 이상을 골라 각 카드에 적힌 수의 십의 자리와 일의 자리를 서로 바꾸고 나머지 한 장 이상은 그대로 두었다";
const different = "처음 수와 자리를 바꾼 수";
function make([
  kind,
  n,
  mean,
  d,
  rule,
]: (typeof records)[number]): ReasoningCase {
  const sum = kind === "합",
    total = n * mean;
  const ks = integerSpan(1, n - 1).filter(
    (k) =>
      [
        2 * k < n,
        2 * k > n,
        k % 2 === 1,
        k % 2 === 0,
        k % 3 === 0,
        k % 3 === 1,
      ][rule],
  );
  const valid: number[][] = [];
  const checks = ks.map((k) => {
    const results = (sum ? [0] : [1, -1]).map((s) => {
      const top = total - k * (sum ? d : s * d),
        den = sum ? n - 2 * k : n;
      const x = top / den,
        y = sum ? d - x : x + s * d;
      const label = sum ? "" : s > 0 ? "$y>x$이면 " : "$y<x$이면 ";
      const pair = `${label}$x=${ratio(top, den)}$`;
      if (!Number.isInteger(x)) return pair + "이므로 정수가 아니다";
      const values = `${pair}, $y=${y}$`;
      if (x < 10 || x > 99 || y < 10 || y > 99)
        return values + "로 둘 다 두 자리일 수 없다";
      if (x === y) return values + "로 두 수가 같다";
      const flip = 10 * (x % 10) + Math.floor(x / 10);
      if (flip !== y)
        return `${values}이지만 자리를 바꾸면 $${flip}$이어서 맞지 않는다`;
      valid.push([x, k]);
      return `${values}로 자리를 바꾸는 조건에 맞는다`;
    });
    return `$k=${k}$일 때 ${results.join(". ")}.`;
  });
  valid.sort(([x], [y]) => x - y);
  const answer = tuples(valid);
  const [x, k] = valid[0],
    y = 10 * (x % 10) + Math.floor(x / 10);
  return {
    parameters: { kind, n, mean, d, rule },
    branch: `${kind} · ${valid.length === 1 ? "유일한 원래 수" : "여러 원래 수"}`,
    content: `서로 다른 두 숫자로 만든 두 자리 자연수를 카드 $${n}$장에 똑같이 적었다. 두 숫자에 $0$은 없다. ${change}. ${rules[rule]}. ${different}${sum ? "의 합" : " 중 큰 수에서 작은 수를 뺀 값"}은 $${d}$이고 바꾼 뒤 전체 카드에 적힌 수의 평균은 $${mean}$이다. ${ask}.`,
    answer,
    steps: [
      `십의 자리와 일의 자리 숫자를 각각 $a$, $b$라 하면 처음 수는 $x=10a+b$, 바꾼 수는 $y=10b+a$이다. $a$, $b$는 $1$부터 $9$까지의 숫자 중 서로 다른 두 숫자이다.`,
      `바꾼 장수를 $k$라 하면 $1\\le k\\le ${n - 1}$이다. ${rules[rule]}. 따라서 $k$의 후보는 ${list(ks)}이다.`,
      `평균에서 전체 합은 $${n}\\times ${mean}=${total}$이다. 처음 수가 남은 카드는 $${n}-k$장이므로 $(${n}-k)x+ky=${total}$이다.`,
      sum
        ? `$x+y=${d}$에서 $y=${d}-x$를 대입하면 $(${n}-2k)x=${total}-${d}k$이다. 후보 중 $2k=${n}$인 경우가 없어 $x$가 하나씩 정해진다.`
        : `차가 $${d}$이므로 $y=x+${d}$ 또는 $y=x-${d}$이다. 각각 대입하면 $${n}x=${total}-${d}k$ 또는 $${n}x=${total}+${d}k$이다.`,
      ...checks,
      `예를 들어 $${x}$의 자리를 바꾸면 $${y}$이고 $${sum ? `${x}+${y}` : `${Math.max(x, y)}-${Math.min(x, y)}`}=${d}$이다. 전체 합도 $${n - k}\\times ${x}+${k}\\times ${y}=${total}$로 맞는다.`,
      `가능한 장수마다 연립한 결과와 자리 조건을 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 수를 $10a+b$, $10b+a$로 나타내고 장수의 후보 ${list(ks)}를 빠짐없이 정했다.`,
        `$1$장 이상 남기고 $1$장 이상 바꾸므로 $1\\le k\\le ${n - 1}$임을 밝혔다.`,
        `$1$부터 $${n - 1}$까지 장수 표에 주어진 조건을 표시하고 두 자리 숫자를 뒤집는 규칙을 예로 보였다.`,
        `$k=${ks.at(-1)}$도 허용되는데 장수 후보에서 제외했다.`,
      ),
      mark(
        `$(${n}-k)x+ky=${total}$에 ${sum ? `$y=${d}-x$` : `$y=x+${d}$와 $y=x-${d}$`}를 대입하여 후보별로 두 수를 구했다.`,
        `전체 카드의 합 $${total}$을 구해 장수와 연결했다.`,
        `처음 합 $${n}x$에 한 장당 변화량 $y-x$를 $k$번 더해 $${total}$을 만들었다.`,
        `두 수가 적힌 장수를 반영하지 않고 $x+y=2\\times ${mean}$만 사용했다.`,
      ),
      mark(
        `후보마다 정수와 자리바꿈 조건을 확인하여 가능한 경우 $${valid.length}$개만 남기고 카드 평균을 검산했다.`,
        `$${x}$의 자리를 바꾼 수가 $${y}$임을 확인하고 장수 $${k}$를 연결했다.`,
        `두 자리 숫자의 ${sum ? "합이" : "차가"} $${d / (sum ? 11 : 9)}$인 모든 두 자리 수를 만들고 각 수에 대해 평균을 실현하는 장수를 조사했다.`,
        `$${x}$와 $${y}$의 순서를 구분하지 않고 바꾼 장수 $${k}$만 적었다.`,
      ),
    ],
  };
}
export const reversedCards = medium({
  id: "reasoning-m2-systems-reversed-cards",
  section: numbers,
  title: "자리를 바꾼 카드의 장수와 평균",
  insight:
    "각 장수에서 평균과 두 수의 관계를 연립해야 한다. 정수 해라도 십의 자리와 일의 자리를 실제로 바꾼 두 수가 되는지 다시 확인해야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [[N], , , [text], [kind, D, M]] = read(
      content,
      figure,
      /서로 다른 두 숫자로 만든 두 자리 자연수를 카드 \$([1-9]\d?)\$장에 똑같이 적었다/,
      "두 숫자에 $0$은 없다",
      change,
      /(바꾼 카드.+)/,
      /처음 수와 자리를 바꾼 수(의 합| 중 큰 수에서 작은 수를 뺀 값)은 \$([1-9]\d{0,2})\$이고 바꾼 뒤 전체 카드에 적힌 수의 평균은 \$([1-9]\d?(?:\.5)?)\$이다/,
      ask,
    );
    const n = Number(N),
      total = n * Number(M);
    const rule = rules.findIndex((r) => r === text);
    requireData(rule >= 0 && n > 1);
    // Search the digits. The change of the total then fixes the count.
    const out: number[][] = [];
    for (let a = 1; a <= 9; a++)
      for (let b = 1; b <= 9; b++) {
        if (a === b) continue;
        const x = 10 * a + b,
          y = 10 * b + a;
        if ((kind === "의 합" ? x + y : Math.abs(x - y)) !== Number(D))
          continue;
        const k = (total - n * x) / (y - x);
        if (!Number.isInteger(k) || k < 1 || k >= n) continue;
        if (
          [
            k < n - k,
            k > n - k,
            k % 2 !== 0,
            k % 2 === 0,
            Number.isInteger(k / 3),
            Number.isInteger((k - 1) / 3),
          ][rule]
        )
          out.push([x, k]);
      }
    requireData(out.length);
    return tuples(out);
  },
});
