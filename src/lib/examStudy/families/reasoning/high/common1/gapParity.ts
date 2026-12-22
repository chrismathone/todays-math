import {
  mark,
  read,
  requireCondition,
  written,
} from "../../foundations/shared";
import { proof, range, response } from "../../lessons/shared";

const choose = (n: number, r: number): number =>
  r === 0 ? 1 : (choose(n - 1, r - 1) * n) / r;
const C = (n: number, r: number) => `{}_{${n}}\\mathrm{C}_{${r}}`;
const word = (even: boolean) => (even ? "짝수" : "홀수");

function make(n: number, d: number, even: boolean) {
  const move = d - 1;
  const m = n - 2 * move;
  const flip = move % 2 !== 0;
  const newEven = flip ? !even : even;
  const odds = Math.ceil(m / 2);
  const evens = Math.floor(m / 2);
  // 합이 짝수이면 짝수 셋 또는 홀수 둘, 홀수이면 홀수 셋 또는 짝수 둘
  const [same, other] = newEven ? [evens, odds] : [odds, evens];
  const [kind, opposite] = newEven ? ["짝수", "홀수"] : ["홀수", "짝수"];
  const three = choose(same, 3);
  const pair = choose(other, 2);
  const total = three + same * pair;
  const answer = `$${total}$`;
  return {
    parameters: { last: n, gap: d, even },
    branch: flip ? "합의 홀짝이 바뀌는 대응" : "합의 홀짝이 유지되는 대응",
    content: `$1$부터 $${n}$까지의 자연수 중에서 서로 다른 세 수를 동시에 뽑는다. 뽑은 어느 두 수의 차도 $${d}$ 이상이고 세 수의 합이 ${word(even)}인 경우의 수를 조합을 이용하여 구하시오. 풀이에서 빠지거나 겹치는 경우가 없는 이유도 설명하시오.`,
    ...response(
      answer,
      mark(
        `뽑은 수를 작은 것부터 $a, b, c$라 하면 $b-a\\ge ${d}$, $c-b\\ge ${d}$이다. $p=a$, $q=b-${move}$, $r=c-${2 * move}$라 하면 $q-p\\ge 1$, $r-q\\ge 1$이고 $r\\le ${n}-${2 * move}=${m}$이다. 따라서 $p, q, r$는 $1\\le p<q<r\\le ${m}$인 자연수이다.`,
        `이웃한 두 수의 차를 줄여 새로운 세 수를 정하였다.`,
        `뽑지 않은 수를 늘어놓고 그 사이에 뽑은 수를 넣는 방법으로 간격을 처리해도 된다.`,
        `가장 작은 수와 가장 큰 수의 차만 $${d}$ 이상이면 된다고 하였다.`,
      ),
      mark(
        `거꾸로 $1\\le p<q<r\\le ${m}$인 세 자연수를 잡으면 $a=p$, $b=q+${move}$, $c=r+${2 * move}$가 처음 조건을 만족한다. 두 과정은 서로를 되돌리므로 $(a, b, c)$와 $(p, q, r)$는 하나씩 짝 지어지고 빠지거나 겹치는 경우가 없다.`,
        `새로운 세 수에서 처음 세 수를 다시 구할 수 있음을 말하였다.`,
        `서로 다른 두 묶음이 같은 묶음으로 옮겨지지 않고 모든 묶음이 나옴을 각각 보여도 된다.`,
        `수의 개수가 $${m}$개라는 사실만으로 두 경우의 수가 같다고 하였다.`,
      ),
      mark(
        `세 수의 합은 $a+b+c=p+q+r+${3 * move}$이다. $${3 * move}$은 ${word(!flip)}이므로 $a+b+c$가 ${word(even)}이려면 $p+q+r$는 ${word(newEven)}이어야 한다.`,
        `두 합의 차가 $${3 * move}$임을 구하였다.`,
        `세 수의 홀짝을 각각 비교하여 합의 홀짝을 판단해도 된다.`,
        `수를 옮긴 뒤에도 합의 홀짝이 언제나 같다고 하였다.`,
      ),
      mark(
        `$1$부터 $${m}$까지 홀수는 $${odds}$개, 짝수는 $${evens}$개이다. $p+q+r$가 ${word(newEven)}인 경우는 ${kind}만 셋을 뽑거나 ${kind} 하나와 ${opposite} 둘을 뽑는 때이다. 각각 $${C(same, 3)}=${three}$가지, $${same}\\times ${C(other, 2)}=${same}\\times ${pair}=${same * pair}$가지이고 동시에 일어나지 않으므로 $${three}+${same * pair}=${total}$이다.`,
        `합이 ${word(newEven)}가 되는 두 경우를 모두 찾았다.`,
        `$1$부터 $${m}$까지에서 뽑는 전체 경우의 수에서 합이 ${word(!newEven)}인 경우를 빼도 된다.`,
        `${kind} 하나와 ${opposite} 둘을 뽑는 경우를 빠뜨렸다.`,
      ),
      `따라서 조건을 만족하는 경우의 수는 ${answer}이다.`,
    ),
  };
}

export const gapParity = written({
  id: "reasoning-h1-counting-gap-parity",
  grade: "공통수학1",
  section: "조합",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["h1-03-01-c1", "h1-03-01-c2", "m2-09-01-c7"],
  title: "간격 조건을 없애는 일대일 대응과 합의 홀짝",
  insight:
    "간격 조건을 없애는 새로운 수를 스스로 정하고 두 선택이 하나씩 짝 지어짐을 증명해야 한다. 이때 합의 홀짝이 바뀔 수 있으므로 새 수에서 조건을 다시 해석한 뒤 경우를 나누어 센다.",
  cases: [
    make(12, 2, true),
    make(15, 3, true),
    make(14, 2, false),
    make(17, 3, false),
    make(17, 4, true),
    make(21, 5, true),
    make(20, 4, false),
    make(15, 5, false),
  ],
  inspect(content) {
    const [last, gap, parity] = read(
      content,
      /^\$1\$부터 \$(\d+)\$까지의 자연수 중에서 서로 다른 세 수를 동시에 뽑는다\. 뽑은 어느 두 수의 차도 \$(\d)\$ 이상이고 세 수의 합이 (짝수|홀수)인 경우의 수를 조합을 이용하여 구하시오\. 풀이에서 빠지거나 겹치는 경우가 없는 이유도 설명하시오\.$/,
    );
    const n = Number(last);
    const d = Number(gap);
    requireCondition(n >= 3 && n <= 60 && d >= 2 && 1 + 2 * d <= n);
    // 처음 조건을 그대로 전수 조사한다. 대응은 별도로 모든 묶음에서 확인한다.
    const chosen: number[][] = [];
    for (const a of range(1, n))
      for (const b of range(a + 1, n))
        for (const c of range(b + 1, n))
          if (b - a >= d && c - b >= d) chosen.push([a, b, c]);
    const good = chosen.filter(
      (t) => (t[0] + t[1] + t[2]) % 2 === (parity === "짝수" ? 0 : 1),
    );
    const top = n - 2 * (d - 1);
    const image = good.map(([a, b, c]) => [a, b - d + 1, c - 2 * d + 2]);
    requireCondition(
      new Set(chosen.map(([a, b, c]) => [a, b - d + 1, c - 2 * d + 2].join()))
        .size === chosen.length &&
        chosen.length === (top * (top - 1) * (top - 2)) / 6,
    );
    const target = new Set(image.map((t) => (t[0] + t[1] + t[2]) % 2));
    requireCondition(target.size === 1);
    const residue = [...target][0];
    const pure = image.filter((t) => t.every((x) => x % 2 === residue)).length;
    const answer = `$${good.length}$`;
    return proof(
      answer,
      `=${top}$`,
      `$1\\le p<q<r\\le ${top}$`,
      `$p+q+r$는 ${word(residue === 0)}`,
      `$${pure}+${good.length - pure}=${good.length}$`,
    );
  },
});
