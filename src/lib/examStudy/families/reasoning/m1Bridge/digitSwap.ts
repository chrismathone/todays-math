import { tuples } from "../middle/shared";
import { operand, read } from "../m1Depth/shared";
import { list, mark } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { advanced } from "./advanced";

// All pages admit both traps: a swap into the original interval, and a
// swap to a single digit. Neither restriction follows from the sum.
const givens = [
  [12, 327],
  [12, 585],
  [15, 756],
  [21, 963],
  [21, 996],
  [23, 695],
  [12, 351],
  [12, 573],
  [12, 747],
  [12, 969],
  [15, 624],
  [24, 714],
  [15, 549],
  [21, 465],
  [24, 570],
  [15, 579],
] as const;

function make([n, sum]: (typeof givens)[number]): ReasoningCase {
  const extra = (n * (n - 1)) / 2;
  const left = sum - extra;
  const min = Math.max(10, Math.ceil((left - 72) / n));
  const max = Math.min(100 - n, Math.floor((left + 81) / n));
  const starts = Array.from({ length: max - min + 1 }, (_, i) => i + min);
  const delta = starts.map((x) => left - n * x);
  const shortlist = starts.filter((x) => (left - n * x) % 9 === 0);
  const candidates = shortlist.map((x) => [x, (left - n * x) / 9]);
  const kept: number[][] = [];
  const work: string[] = [];
  let clash = "",
    short = "";
  for (const [x, d] of candidates) {
    const end = x + n - 1;
    const digits: string[] = [];
    for (let a = Math.floor(x / 10); a <= Math.floor(end / 10); a++) {
      const b = a + d,
        before = 10 * a + b,
        after = 10 * b + a;
      const lead = `$a=${a}$이면 $b=${a}+${operand(d)}=${b}$`;
      if (b < 0 || b > 9) {
        digits.push(`${lead}이므로 일의 자리에 올 수 없다.`);
      } else if (!b && before >= x) {
        short = `$${before}$의 자리를 바꾸면 $${after}$로 한 자리 수가 된다.`;
        digits.push(`${lead}이므로 ${short}`);
      } else if (before < x || before > end) {
        digits.push(`${lead}이지만 $${before}$은 처음 범위에 없다.`);
      } else if (x <= after && after <= end) {
        clash = `$${before}$을 $${after}$로 바꾸면 원래 있던 $${after}$와 겹친다.`;
        digits.push(`${lead}이다. ${clash}`);
      } else {
        kept.push([x, before]);
        digits.push(
          `${lead}이다. $${before}$은 범위 안에 있고 바꾼 수 $${after}$은 범위 밖의 두 자리 수이다. $${n}\\times ${x}+${extra}-${before}+${after}=${n * x + extra}-${before}+${after}=${sum}$이므로 가능하다.`,
        );
      }
    }
    work.push(
      `$x=${x}$이면 처음 범위는 $${x}$부터 $${x}+${n - 1}=${end}$까지이고 $d=(${left}-${n}\\times ${x})\\div 9=${d}$이다. ${digits.join(" ")}`,
    );
  }
  if (!clash || !short || !kept.length)
    throw Error("두 자리 조건과 서로 다른 수 조건 모두에 반례가 필요합니다.");
  const answer = tuples(kept);
  const firstX = shortlist[0];
  return {
    parameters: { n, sum },
    branch:
      kept.length === 1
        ? "겹침과 한 자리 수를 제외하면 한 쌍"
        : new Set(kept.map(([x]) => x)).size === 1
          ? "같은 범위에서 바꿀 수가 여러 개"
          : "처음 범위가 여러 개",
    content: `연속하는 두 자리 자연수 $${n}$개를 쓴 뒤 그중 한 수의 십의 자리와 일의 자리를 서로 바꾸었다. 바꾼 뒤에도 모든 수가 서로 다른 두 자리 자연수이고 그 합은 $${sum}$이다. 처음 목록에서 가장 작은 수와 자리를 바꾸려고 고른 수를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `바뀐 수는 하나뿐이므로 처음 합에 그 수의 변화량만 더하면 된다. 처음의 가장 작은 수를 $x$라 하면 마지막 수는 $x+${n - 1}$이다. 처음 합은 $${n}x$에 $0$부터 $${n - 1}$까지의 합을 더한 값이다.`,
      `$0$부터 $${n - 1}$까지를 순서대로 쓴 줄과 거꾸로 쓴 줄을 세로로 더하면 매번 $${n - 1}$이고 모두 $${n}$쌍이다. 따라서 한 줄의 합은 $${n}\\times ${n - 1}\\div 2=${extra}$이고 처음 합은 $${n}x+${extra}$이다.`,
      `고른 수의 십의 자리와 일의 자리를 각각 $a$, $b$라 하면 바꾼 수에서 고른 수를 뺀 값은 $(10b+a)-(10a+b)=9b-9a=9(b-a)$이다. 처음 수에서 $a$는 $1$부터 $9$까지, $b$는 $0$부터 $9$까지이다. 자리를 바꾼 뒤 두 자리인지 따로 확인하기로 하면 $d=b-a$는 $0-9=-9$부터 $9-1=8$까지의 정수이다.`,
      `합의 조건에서 $${n}x+${extra}+9d=${sum}$이므로 $${n}x+9d=${sum}-${extra}=${left}$이다. $9d$는 가장 작을 때 $9\\times(-9)=-81$, 가장 클 때 $9\\times 8=72$이다. 그러므로 $${n}x$는 $${left}-72=${left - 72}$ 이상 $${left}+81=${left + 81}$ 이하이다.`,
      `처음 수가 모두 두 자리이려면 $10$부터 $99-${n - 1}=${100 - n}$까지에서 $x$를 찾아야 한다. ${min === 10 ? "아래쪽은 $10$부터이고" : `$${n}\\times ${min - 1}=${n * (min - 1)}<${left - 72}$이므로 $${min}$부터이고`} ${max === 100 - n ? `위쪽은 $${max}$까지이다.` : `$${n}\\times ${max + 1}=${n * (max + 1)}>${left + 81}$이므로 $${max}$까지이다.`} 양 끝에서 곱은 각각 $${n}\\times ${min}=${n * min}$, $${n}\\times ${max}=${n * max}$이다.`,
      `$x$가 $${min}$부터 $${max}$까지 $1$씩 커질 때 $9d=${left}-${n}x$는 $${left}-${n * min}=${delta[0]}$부터 $${n}$씩 작아진다. 차례로 ${list(delta)} 중 $9$의 배수만 남기고 $9$로 나누면 $(x,d)$는 ${tuples(candidates)}이다.`,
      `각 범위에서 가능한 십의 자리 $a$를 빠짐없이 살핀다. 일의 자리는 $b=a+d$로 정해지며, 바꾼 수가 처음 범위에 있는 다른 수와 겹쳐서는 안 된다.`,
      ...work,
      `남긴 경우에는 바꾼 수가 원래 없었으므로 모든 수가 서로 다르다. 처음 범위와 고른 수의 두 자리 숫자를 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `연속하는 수의 처음 합 $${n}x+${extra}$와 바뀐 양 $9(b-a)$를 연결해 $${n}x+9(b-a)=${left}$를 세웠다.`,
        `고른 수와 뒤집은 수의 차가 $9$의 배수임을 설명했다.`,
        `처음 합을 양 끝 수의 합과 개수로 $${n}(2x+${n - 1})\\div 2$로 나타내고 고른 수를 뺀 뒤 뒤집은 수를 더했다.`,
        `고른 수를 빼지 않고 $${n}x+${extra}$에 뒤집은 수만 더했다.`,
      ),
      mark(
        `두 자리 조건과 $9$의 배수 조건을 함께 적용해 $(x,d)$의 후보가 ${tuples(candidates)}임을 보였다.`,
        `두 자리 숫자의 범위에서 합은 최대 $72$만큼 커질 수 있음을 보였다.`,
        `$d$에 $-9$부터 $8$까지의 정수를 넣고 $x=(${left}-9d)\\div ${n}$이 자연수이며 $10$ 이상 $${100 - n}$ 이하인 경우만 남겼다.`,
        `합이 늘어나는 경우만 살펴 $d$가 음수인 후보를 처음부터 뺐다.`,
      ),
      mark(
        `각 범위 안에서 $b=a+d$로 고른 수를 찾아 뒤집어도 두 자리인지, 다른 수와 중복되지 않는지 구별했다.`,
        `$x=${firstX}$일 때 마지막 수 $${firstX + n - 1}$까지 조사하여 해당하는 십의 자리를 확인했다.`,
        `고를 수를 $10a+(a+d)=11a+d$로 놓고 처음 범위 안의 값만 모아 $10(a+d)+a$가 어디에 있는지 따졌다.`,
        `합만 확인하고 겹침을 허용했다. ${clash}`,
      ),
      mark(
        `가능한 $${kept.length}$쌍에서 뒤집은 수를 넣은 합이 $${sum}$임을 확인했다.`,
        `$${kept[0][1]}$의 자리를 바꾼 뒤 합이 $${sum}$임을 검산했다.`,
        `각 쌍에서 바꾼 뒤의 합 $${sum}$에서 뒤집은 수를 빼고 원래 수를 되더해 처음 합을 복원했다.`,
        `두 자리 조건을 확인하지 않았다. ${short}`,
      ),
    ],
  };
}

export const digitSwap = advanced({
  id: "reasoning-m1-bridge-digit-swap",
  section: "일차방정식의 활용(수)",
  title: "연속한 수 중 자리를 뒤바꾼 한 수",
  insight:
    "합의 변화가 두 자리 숫자의 차로 정해진다는 점을 이용해 연속하는 수의 시작을 좁힌다. 같은 변화량을 만드는 여러 수 가운데 자리를 바꾸면 다른 수와 겹치거나 한 자리가 되는 경우도 구별해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [n, target] = read(
      content,
      figure,
      /^연속하는 두 자리 자연수 \$([1-9]\d*)\$개를 쓴 뒤 그중 한 수의 십의 자리와 일의 자리를 서로 바꾸었다\. 바꾼 뒤에도 모든 수가 서로 다른 두 자리 자연수이고 그 합은 \$([1-9]\d*)\$이다\. 처음 목록에서 가장 작은 수와 자리를 바꾸려고 고른 수를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Actually change one entry, checking the full resulting list.
    const rows: number[][] = [];
    for (let x = 10; x + n <= 100; x++) {
      const original = Array.from({ length: n }, (_, i) => x + i);
      for (const [i, selected] of original.entries()) {
        const changed = original.slice();
        changed[i] = Number(String(selected).split("").reverse().join(""));
        if (changed[i] < 10 || new Set(changed).size !== n) continue;
        if (changed.reduce((s, v) => s + v, 0) === target)
          rows.push([x, selected]);
      }
    }
    if (!rows.length) throw Error("자리를 바꿀 수가 없습니다.");
    return tuples(rows);
  },
});
