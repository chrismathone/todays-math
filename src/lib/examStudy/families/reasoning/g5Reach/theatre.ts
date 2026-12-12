import type { ReasoningCase } from "../types";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import { limits, section, type Lower, type Upper } from "./bounds";

type Cast = [number, Lower, number, Upper, number, "많이" | "적게"];
const casts: Cast[] = [
  [1, "초과", 8, "미만", 18, "많이"],
  [2, "이상", 8, "이하", 27, "적게"],
  [3, "이상", 9, "미만", 21, "많이"],
  [1, "초과", 10, "미만", 36, "적게"],
  [2, "초과", 9, "이하", 29, "많이"],
  [3, "이상", 11, "미만", 42, "적게"],
  [4, "이상", 10, "이하", 33, "많이"],
  [2, "초과", 11, "이하", 52, "적게"],
  [3, "초과", 12, "미만", 45, "많이"],
  [4, "이상", 12, "이하", 60, "적게"],
  [6, "이상", 13, "이하", 55, "많이"],
  [3, "초과", 14, "미만", 72, "적게"],
];

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const addition = (xs: number[]) => `$${xs.join("+")}=${sum(xs)}$`;
const grouping = (count: number, rows: number[][]) =>
  `$${count}$모둠, ${pairs(rows)}`;

function make([a, from, b, to, total, goal]: Cast): ReasoningCase {
  const { first, last, low, high, reason } = limits(a, from, b, to);
  const allowed = range(first, last),
    most = goal === "많이";
  const order = most ? allowed : [...allowed].reverse();
  const boundary = order.findIndex(
    (_, i) => sum(order.slice(0, i + 1)) >= total,
  );
  const count = most ? boundary : boundary + 1;
  const ruledOut = order.slice(0, most ? count + 1 : count - 1);
  const missing = sum(allowed) - total;
  const smaller = Math.max(first, missing - last);
  const stop = Math.ceil(missing / 2);
  const skipped = range(smaller, stop - 1).map((x) => [x, missing - x]);
  if (
    allowed.length - count !== 2 ||
    skipped.length < 2 ||
    (most && sum(ruledOut) <= total)
  )
    throw Error("모둠 수의 경계와 빠지는 인원수 확인");
  const rows = skipped.map((pair) => allowed.filter((n) => !pair.includes(n)));
  const answer = grouping(count, [...rows].reverse());
  const limit = most
    ? `모둠을 많이 만들려면 작은 인원수부터 써야 같은 수의 모둠에 필요한 학생이 가장 적다. $${count + 1}$모둠이라면 아무리 적어도 ${addition(ruledOut)}명이 필요하다. $${sum(ruledOut)}>${total}$이므로 $${count}$모둠보다 많이 만들 수 없다.`
    : `모둠을 적게 만들려면 큰 인원수부터 써야 같은 수의 모둠에 가장 많은 학생이 들어간다. $${count - 1}$모둠이라면 아무리 많아도 ${addition(ruledOut)}명이다. $${sum(ruledOut)}<${total}$이므로 적어도 $${count}$모둠을 만들어야 한다.`;
  return {
    parameters: { a, from, b, to, total, goal },
    branch: most ? "smallest-groups" : "largest-groups",
    content: `연극 동아리 학생 $${total}$명을 빠짐없이 모둠으로 나눈다. 한 모둠의 인원수는 $${a}$명 ${from} $${b}$명 ${to}이고 모둠마다 인원수가 달라야 한다.\n\n모둠을 가장 ${goal} 만들면 몇 모둠인지 구하시오. 이때 각 모둠의 인원수를 작은 수부터 한 줄로 적는 방법을 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `사람 수는 자연수이다. ${reason} 한 모둠은 ${low}명부터 ${high}명까지 가능하므로 쓸 수 있는 인원수는 ${list(allowed)}이다. 같은 인원수를 두 번 쓸 수 없다.`,
      limit,
      `실제로 $${count}$모둠이 되는지 확인하려면 쓰지 않은 인원수를 찾는 편이 간단하다. 가능한 인원수는 $${last}-${first}+1=${allowed.length}$가지라서 $${allowed.length}-${count}=2$가지만 빼면 되기 때문이다.`,
      `전부 한 번씩 더하면 ${addition(allowed)}이다. 남긴 인원수의 합이 $${total}$이려면 뺀 두 수의 합은 $${sum(allowed)}-${total}=${missing}$이다.`,
      (smaller > first
        ? `뺀 두 수 중 큰 수가 $${last}$ 이하여야 하므로 작은 수는 $${missing}-${last}=${smaller}$ 이상이다.`
        : `뺀 두 수 중 작은 수가 가장 작은 $${first}$일 때도 짝은 $${missing}-${first}=${missing - first}$로 $${last}$ 이하이다.`) +
        ` 작은 수가 $${stop}$ 이상이면 두 수의 합은 $${stop}+${stop}=${2 * stop}$보다 커서 $${missing}$이 될 수 없다.`,
      `따라서 작은 수는 ${list(skipped.map(([x]) => x))} 중 하나이다. ${skipped.map(([x, y]) => `$${missing}-${x}=${y}$`).join(", ")}이므로 뺄 수 있는 짝은 ${pairs(skipped)}뿐이다.`,
      ...rows.map(
        (row, i) =>
          `뺀 짝이 ${tuple(skipped[i])}이면 남는 인원수는 ${tuple(row)}이다. 합은 ${addition(row)}명으로 맞는다.`,
      ),
      `각 줄에는 허용된 인원수만 서로 다르게 $${count}$개씩 있다. 이대로 나누면 남거나 모자라는 학생이 없으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `허용된 인원수 ${list(allowed)}에서 ${most ? "작은" : "큰"} 수부터 $${ruledOut.length}$개를 골라도 합이 $${sum(ruledOut)}$이어서 $${count}$모둠보다 ${goal} 만들 수 없음을 설명한다.`,
        `$${first}$명부터 $${last}$명까지가 허용된다는 점을 찾았다.`,
        `모둠을 ${most ? "작은" : "큰"} 순으로 세워 첫 모둠은 $${order[0]}$명 ${most ? "이상" : "이하"}, 다음은 $${order[1]}$명 ${most ? "이상" : "이하"}처럼 각 자리의 한계를 차례로 적는다.`,
        `모든 모둠에 $${order[0]}$명씩 넣을 수 있다고 본다.`,
      ),
      mark(
        `빠지는 두 인원수의 합이 $${missing}$임을 구하고 가능한 짝이 ${pairs(skipped)}뿐임을 보인다.`,
        `$${count}$모둠을 만들 때 인원수 두 가지가 남는다는 점을 알아냈다.`,
        `$${count}$개를 작은 수부터 적어 가며 남은 인원과 남은 모둠 수가 맞는 줄을 빠짐없이 고른다.`,
        `뺄 두 수의 합만 맞으면 $${first}$보다 작거나 $${last}$보다 큰 수도 허용한다.`,
      ),
      mark(
        `${pairs(rows)}의 각 줄에서 인원수가 겹치지 않고 합이 $${total}$임을 확인한다.`,
        `${tuple(rows[0])}처럼 실제로 가능한 한 줄을 제시했다.`,
        `각 줄에 맞게 $${total}$명의 출석 번호를 차례로 끊어 남는 사람과 겹치는 사람이 없음을 보인다.`,
        `인원수의 순서만 바뀐 줄을 다른 방법으로 한 번 더 센다.`,
      ),
    ],
  };
}

export const theatre = fifth({
  id: "reasoning-g5-reach-theatre",
  section,
  title: "연극 동아리의 모둠 편성",
  insight:
    "인원수의 양 끝에서 서로 다른 수를 골라 모둠 수에 한계를 세우고, 쓰지 않은 인원수의 합을 이용해 그 한계를 실제로 이루는 편성을 빠짐없이 만든다.",
  cases: casts.map(make),
  solve(content, figure) {
    const [total, a, from, b, to, goal] = read(
      content,
      /^연극 동아리 학생 \$([1-9]\d?)\$명을 빠짐없이 모둠으로 나눈다\. 한 모둠의 인원수는 \$([1-9]\d?)\$명 (이상|초과) \$([1-9]\d?)\$명 (이하|미만)이고 모둠마다 인원수가 달라야 한다\.\n\n모둠을 가장 (많이|적게) 만들면 몇 모둠인지 구하시오\. 이때 각 모둠의 인원수를 작은 수부터 한 줄로 적는 방법을 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    if (+b - +a > 15) throw Error("모둠 인원수의 검산 범위 초과");
    const valid: number[][] = [];
    function split(smallest: number, left: number, groups: number[]) {
      if (left === 0) {
        valid.push(groups);
        return;
      }
      for (let n = smallest; n <= left && n <= +b; n++) {
        if ((n === +a && from === "초과") || (n === +b && to === "미만"))
          continue;
        split(n + 1, left - n, [...groups, n]);
      }
    }
    split(+a, +total, []);
    const counts = requireList(valid).map((row) => row.length);
    const answerCount =
      goal === "많이" ? Math.max(...counts) : Math.min(...counts);
    return grouping(
      answerCount,
      valid.filter((row) => row.length === answerCount),
    );
  },
});
