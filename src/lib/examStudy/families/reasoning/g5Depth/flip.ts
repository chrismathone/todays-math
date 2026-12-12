import type { ReasoningCase } from "../types";
import { fifth, list, range, read, mark } from "./common";

// Different intersections of an arithmetic progression and twice a square.
const facts = [
  [11, 178, 3],
  [11, 178, 4],
  [17, 134, 3],
  [11, 178, 6],
  [11, 178, 9],
  [11, 178, 8],
  [11, 211, 5],
  [14, 310, 12],
  [47, 167, 9],
  [17, 178, 16],
  [50, 167, 3],
  [20, 178, 18],
];
function build([start, last, extra]: number[]): ReasoningCase {
  const even = 2 * Math.floor(last / 2);
  const roots = range(1, Math.floor(Math.sqrt(last / 2))).filter(
    (r) => 2 * r * r >= start,
  );
  const flips = roots.map((k) => 2 * k * k),
    common = flips.filter((k) => k % extra === 0);
  const high = Math.floor(last / extra),
    low = Math.floor((start - 1) / extra),
    count = high - low;
  const answer = `$${flips.length + count - 2 * common.length}$장`;
  const first = roots[0],
    end = roots[roots.length - 1];
  const fixed = common[0];
  return {
    parameters: { start, last, extra },
    branch: extra % 2 === 0 ? "all-even" : "also-odd",
    content: `$1$번부터 $${last}$번까지 번호가 적힌 카드가 한 장씩 있다. 모두 흰 면이 보이고 뒷면은 파란색이다.\n\n먼저 $2,4,6,\\ldots,${even}$의 순서로 짝수를 부르고, 수를 부를 때마다 그 수의 배수인 번호의 카드를 모두 한 번씩 뒤집는다. 그 일이 끝난 뒤 $${extra}$의 배수인 번호의 카드를 모두 한 번씩 더 뒤집는다.\n\n마지막에 $${start}$번부터 $${last}$번까지 파란 면이 보이는 카드는 몇 장인지 하나씩 뒤집어 보지 않고 설명하시오.`,
    answer,
    steps: [
      "카드 한 장은 두 번 뒤집으면 처음과 같아진다. 따라서 마지막 뒤집기 직전에 파란 면이 보이려면 먼저 부른 짝수 중 그 카드 번호의 약수가 홀수 개여야 한다. 홀수 번호에는 짝수인 약수가 없다.",
      "짝수 번호와 그 번호의 짝수인 약수를 각각 반으로 줄여도 나누어떨어지는 관계가 그대로이다. 거꾸로 반으로 줄인 번호의 약수를 두 배 하면 원래 번호의 짝수인 약수를 모두 얻는다.",
      "예를 들어 $36$번의 경우 반은 $18$이고, $18$의 약수를 곱이 $18$인 두 수씩 짝지으면 $(1,18)$, $(2,9)$, $(3,6)$이다. 약수가 $6$개이므로 $36$번은 여섯 번 뒤집혀 흰색이다.",
      "반면 $32$번의 경우 반은 $16$이다. $(1,16)$, $(2,8)$에 이어 $4\\times4=16$에서 $4$는 한 번만 센다. 약수가 $5$개이므로 파란색이다. 이처럼 같은 수끼리 곱한 짝이 있을 때에만 하나가 남아 약수의 개수가 홀수이다.",
      `따라서 어떤 자연수를 자기 자신과 곱한 뒤 두 배 한 번호를 찾는다. $2\\times ${first - 1}\\times ${first - 1}=${2 * (first - 1) ** 2}$은 $${start}$보다 작고 $2\\times ${end + 1}\\times ${end + 1}=${2 * (end + 1) ** 2}$은 $${last}$보다 크다. $${first}$부터 $${end}$까지 계산하면 ${list(flips)}번으로 모두 $${flips.length}$장이다.`,
      `$${last}$까지 $${extra}$의 배수는 $${extra}\\times ${high}=${extra * high}$까지 $${high}$개이다. 그중 $${start - 1}$ 이하인 것은 $${low}$개이므로 마지막에 범위 안에서 다시 뒤집히는 카드는 $${high}-${low}=${count}$(장)이다.`,
      `두 목록에 함께 들어 있는 카드는 ${list(common)}번으로 $${common.length}$장이다. 예를 들어 $${fixed}=${extra}\\times ${fixed / extra}$이므로 $${fixed}$번은 파란색에서 다시 흰색이 된다. ${extra % 2 ? "홀수 번호라도 마지막에 처음 뒤집힐 수 있으므로 두 번째 목록에서 홀수 번호를 빼지 않는다." : "마지막에 뒤집는 카드도 모두 짝수이지만 앞서 흰색으로 돌아온 것과 파란색으로 남은 것을 구별해야 한다."}`,
      `먼저 파란색이었던 카드 중 그대로 남는 것은 $${flips.length}-${common.length}=${flips.length - common.length}$(장)이다. 마지막에 흰색에서 파란색이 되는 것은 $${count}-${common.length}=${count - common.length}$(장)이다. 두 무리는 겹치지 않으므로 마지막에 파란 카드는 $${flips.length - common.length}+${count - common.length}=${flips.length + count - 2 * common.length}$(장), 즉 ${answer}이다.`,
    ],
    methods: [
      mark(
        "짝수 번호의 짝수인 약수와 그 번호를 반으로 줄인 수의 약수가 하나씩 대응함을 설명한다.",
        "뒤집힌 횟수가 홀수인 카드만 파란색이 된다고 설명한다.",
        "모든 짝수 번호에 절반인 번호를 새로 붙여 배수 관계를 비교한다.",
        "짝수만 부르는 동안 홀수인 약수도 뒤집기 횟수에 더한다.",
      ),
      mark(
        `같은 수끼리 곱하는 경우 약수가 홀수 개임을 보이고 ${list(flips)}번을 모두 찾는다.`,
        "같은 수끼리 곱한 수의 두 배에 해당하는 번호를 일부 찾는다.",
        "같은 수와 짝이 되는 약수가 있는 경우와 없는 경우를 곱셈표로 나누어 보인다.",
        "원래 번호가 같은 수끼리의 곱인 카드만 고른다.",
      ),
      mark(
        `$${extra}$의 배수 $${count}$장 중 ${list(common)}번이 흰색으로 돌아간다는 점을 반영해 계산한다.`,
        "두 목록의 겹치는 부분을 정확히 구했으나 마지막 색을 반영하지 않는다.",
        "두 목록의 개수를 더한 뒤 겹친 수의 개수를 두 번 뺀다.",
        "두 목록에 모두 든 카드를 한 번만 빼고 끝낸다.",
      ),
    ],
  };
}
export const flipFamily = fifth({
  id: "reasoning-g5-double-flips",
  section: "1-2-2 약수와 배수의 관계",
  title: "짝수 약수의 짝과 마지막 색 바꾸기",
  insight:
    "짝수인 약수만 묶어 세는 방법을 찾고, 마지막에 다시 뒤집혀 사라지는 카드와 새로 생기는 카드를 구별해야 한다.",
  cases: facts.map(build),
  solve(content, figure) {
    const [end, limit, extra, lo, hi] = read(
      content,
      /^\$1\$번부터 \$([1-9]\d{1,2})\$번까지 번호가 적힌 카드가 한 장씩 있다\. 모두 흰 면이 보이고 뒷면은 파란색이다\.\n\n먼저 \$2,4,6,\\ldots,([1-9]\d{1,2})\$의 순서로 짝수를 부르고, 수를 부를 때마다 그 수의 배수인 번호의 카드를 모두 한 번씩 뒤집는다\. 그 일이 끝난 뒤 \$([1-9]\d?)\$의 배수인 번호의 카드를 모두 한 번씩 더 뒤집는다\.\n\n마지막에 \$([1-9]\d?)\$번부터 \$([1-9]\d{1,2})\$번까지 파란 면이 보이는 카드는 몇 장인지 하나씩 뒤집어 보지 않고 설명하시오\.$/,
      figure,
    ).map(Number);
    if (end !== hi || lo > hi || limit !== hi - (hi % 2))
      throw Error("카드 범위 불일치");
    const blue = new Set<number>();
    const flip = (n: number) => (blue.has(n) ? blue.delete(n) : blue.add(n));
    for (let i = 2; i <= limit; i += 2)
      for (let j = i; j <= end; j += i) flip(j);
    for (let j = extra; j <= end; j += extra) flip(j);
    return `$${[...blue].filter((x) => x >= lo).length}$장`;
  },
});
