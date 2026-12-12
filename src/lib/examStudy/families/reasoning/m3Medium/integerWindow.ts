import type { ReasoningCase } from "../types";
import { coefficient, list, mark, medium, read, root } from "./shared";

// Both the sum and count matter. One radical cuts off the smaller n,
// the other the larger n, with either role possible for each radical.
const windows = [
  [1, 1, 25, 2, 9, false, false],
  [1, 1, 53, 3, 21, false, true],
  [1, 1, 32, 3, 21, true, false],
  [1, 1, 10, 2, 7, true, true],
  [1, 2, 7, 2, 15, false, false],
  [1, 2, 8, 3, 15, false, true],
  [1, 2, 26, 3, 18, true, false],
  [1, 2, 10, 3, 30, true, true],
  [2, 1, 20, 2, 9, false, false],
  [2, 1, 45, 4, 18, false, true],
  [2, 1, 66, 4, 30, true, false],
  [3, 1, 70, 4, 30, true, true],
] as const;
const relation = (closed: boolean) => (closed ? "\\le " : "<");

function make([
  p,
  q,
  d,
  count,
  total,
  leftClosed,
  rightClosed,
]: (typeof windows)[number]): ReasoningCase {
  const extra = (count * (count - 1)) / 2;
  const first = (total - extra) / count;
  const last = first + count - 1;
  const ks = Array.from({ length: count }, (_, i) => first + i);
  const left = `${coefficient(p)}n`;
  const right = `${coefficient(q)}n+${d}`;
  const a = relation(leftClosed);
  const b = relation(rightClosed);
  const leftCondition = `${first - 1}${relation(!leftClosed)}${root(left)}${a}${first}`;
  const rightCondition = `${last}${b}${root(right)}${relation(!rightClosed)}${last + 1}`;
  const low = (first - 1) ** 2 + Number(leftClosed);
  const high = first ** 2 - Number(!leftClosed);
  const lower = last ** 2 + Number(!rightClosed);
  const upper = (last + 1) ** 2 - Number(rightClosed);
  const l1 = Math.ceil(low / p),
    l2 = Math.floor(high / p);
  const r1 = Math.ceil((lower - d) / q),
    r2 = Math.floor((upper - d) / q);
  const from = Math.max(1, l1, r1);
  const to = Math.min(l2, r2);
  const ns = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const answer = list(ns);
  const leftRange = `${l1}\\le n\\le ${l2}`;
  const rightRange = `${r1}\\le n\\le ${r2}`;
  const offsets = ks
    .slice(1)
    .map((_, i) => i + 1)
    .join("+");
  return {
    parameters: { p, q, d, count, total, leftClosed, rightClosed },
    branch:
      l1 > r1
        ? "바깥 두 정수가 들어오지 않도록 제한"
        : "양 끝의 두 정수가 빠지지 않도록 제한",
    content: `자연수 $n$에 대하여 부등식 $${root(left)}${a}k${b}${root(right)}$의 해인 정수 $k$가 정확히 $${count}$개이고 그 합은 $${total}$이다. 가능한 $n$의 값을 모두 구하고 다른 값은 될 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `두 수 사이에 있는 정수는 중간이 비지 않고 이어진다. 가장 작은 정수를 $m$이라 하면 나머지는 $m$에 ${list(ks.slice(1).map((k) => k - first))}을 더한 수이다.`,
      `합이 $${total}$이므로 $${count}m+${offsets}=${total}$이다. $${count}m=${total}-${extra}=${total - extra}$이므로 $m=${total - extra}\\div ${count}=${first}$이다. 따라서 정수들은 ${list(ks)}이다.`,
      `가장 작은 수 $${first}$은 들어오고 바로 전 정수 $${first - 1}$은 빠져야 한다. 왼쪽 부등호에 등호가 ${leftClosed ? "있으므로" : "없으므로"} $${leftCondition}$이다.`,
      `양수끼리는 제곱해도 대소 관계가 유지되므로 $${(first - 1) ** 2}${relation(!leftClosed)}${left}${a}${first ** 2}$이다. ${p === 1 ? "정수만 남기면" : `$${low}\\le ${left}\\le ${high}$에서 각 수를 $${p}$로 나누고 정수만 남기면`} $${leftRange}$이다.`,
      `오른쪽에서는 $${last}$가 들어오고 $${last + 1}$이 빠져야 한다. 따라서 $${rightCondition}$이고 제곱하면 $${last ** 2}${b}${right}${relation(!rightClosed)}${(last + 1) ** 2}$이다.`,
      `근호 안의 수가 정수이므로 $${lower}\\le ${right}\\le ${upper}$이다. 세 수에서 각각 $${d}$를 빼면 $${lower - d}\\le ${coefficient(q)}n\\le ${upper - d}$이다.${q === 1 ? "" : ` 이를 $${q}$로 나누고 정수만 남기면 $${rightRange}$이다.`}`,
      `두 범위를 모두 만족하는 자연수는 $${from}\\le n\\le ${to}$에 있다. 이보다 작은 수는 ${l1 > r1 ? `첫 정수가 $${first}$이기 위한 왼쪽` : `마지막 정수가 $${last}$이기 위한 오른쪽`} 조건에 맞지 않고, 이보다 큰 수는 다른 쪽 조건에 맞지 않는다.`,
      `실제로 이 범위에서 $${p * from}\\le ${left}\\le ${p * to}$이고 $${q * from + d}\\le ${right}\\le ${q * to + d}$이다. 두 근호가 앞에서 정한 범위에 있으므로 정확히 $${count}$개만 들어오고 합도 $${ks.join("+")}=${total}$이다.`,
      `따라서 가능한 $n$의 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `정수가 연속함을 이용해 합이 $${total}$인 ${list(ks)}를 복원한다.`,
        `$${count}$개의 정수가 연속함을 밝힌다.`,
        `전체의 평균 $${total}\\div ${count}=${total / count}$을 중심으로 정수를 배치한다.`,
        "사이에 다른 정수가 들어오는 짝도 허용한다.",
      ),
      mark(
        `$${first}$은 포함하고 $${first - 1}$은 제외하여 $${leftRange}$를 얻는다.`,
        `$${root(left)}${a}${first}$만 확인한다.`,
        `$${left}$가 차례로 두 제곱수 $${(first - 1) ** 2}$, $${first ** 2}$일 때 포함 여부를 따진다.`,
        `왼쪽에서 $${first - 1}$과 같은 경우를 ${leftClosed ? "허용한다" : "제외한다"}.`,
      ),
      mark(
        `$${rightCondition}$에서 $${rightRange}$를 얻고 두 범위의 공통 부분을 검산한다.`,
        `$${last + 1}$이 빠져야 한다는 조건을 세운다.`,
        `왼쪽 조건으로 남긴 각 $n$에서 오른쪽 두 정수의 포함 여부를 직접 조사한다.`,
        `$${last}$가 들어오면 $${last + 1}$도 들어오는지 확인하지 않는다.`,
      ),
    ],
  };
}

export const integerWindow = medium({
  id: "reasoning-m3-integer-window",
  section: "제곱근의 뜻과 성질",
  title: "두 근호 사이에 들어온 정수의 개수와 합",
  insight:
    "합으로 연속한 정수를 복원하고 바로 바깥의 두 정수를 제외하는 조건까지 거꾸로 적용해야 한다.",
  cases: windows.map(make),
  solve(content, figure) {
    const [p, l, h, q, d, amount, sum] = read(
      content,
      figure,
      /^자연수 \$n\$에 대하여 부등식 \$\\sqrt\{([2-9]?)n\}(<|\\le )k(<|\\le )\\sqrt\{([2-9]?)n\+([1-9]\d{0,2})\}\$의 해인 정수 \$k\$가 정확히 \$([2-9])\$개이고 그 합은 \$([1-9]\d?)\$이다\. 가능한 \$n\$의 값을 모두 구하고 다른 값은 될 수 없는 이유를 설명하시오\.$/,
    );
    // All k are positive and at most the sum. Thus sqrt(n) <= sum.
    // Count directly rather than deducing the first k or endpoint windows.
    const matches: number[] = [];
    for (let n = 1; n <= Number(sum) ** 2; n++) {
      const low = Math.sqrt(+(p || 1) * n);
      const high = Math.sqrt(+(q || 1) * n + Number(d));
      let total = 0,
        count = 0;
      for (let k = Math.ceil(low); k <= high; k++) {
        if ((k === low && l === "<") || (k === high && h === "<")) continue;
        count++;
        total += k;
        if (count > Number(amount)) break;
      }
      if (count === Number(amount) && total === Number(sum)) matches.push(n);
    }
    if (!matches.length) throw Error("개수와 합을 동시에 만족하지 않습니다.");
    return list(matches);
  },
});
