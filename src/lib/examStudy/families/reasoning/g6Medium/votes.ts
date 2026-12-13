import type { ReasoningCase } from "../types";
import { readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Poll = [total: number, yes: number, percent: number];

function poll(strict: boolean, [total, yes, percent]: Poll): ReasoningCase {
  const no = total - yes;
  const other = 100 - percent;
  const atTarget = (100 * no) / other;
  const final = atTarget + Number(strict);
  const added = final - total;
  const votes = yes + added;
  const target = (n: number) =>
    `$${n}\\times${percent / 100}=${(n * percent) / 100}$`;
  const condition = strict ? "초과" : "이상";
  const answer = `추가로 $${added}$명, 최종 투표자 $${final}$명 중 찬성 $${votes}$명`;
  return {
    parameters: { total, yes, percent, condition },
    branch: strict
      ? "기준과 같으면 한 명 더 필요한 경우"
      : "기준과 같아도 되는 경우",
    content: `동아리에서 공연 참가 여부를 투표로 정한다. 지금까지 $${total}$명이 한 표씩 투표하여 $${yes}$명이 찬성했고 나머지는 반대했다. 앞으로는 찬성하는 회원만 새로 한 명씩 투표한다.\n\n공연에 참가하려면 전체 투표자 중 찬성한 사람의 비율이 $${percent}\\%$${strict ? "를 넘어야" : " 이상이어야"} 한다. 추가로 투표할 최소 인원과 그때의 전체 투표자 수, 찬성한 사람 수를 구하고, 한 명이라도 적으면 안 되는 이유를 설명하시오.`,
    answer,
    steps: [
      `찬성하는 한 명이 더 투표하면 찬성한 사람도 전체 투표자도 한 명씩 늘어난다. 반대한 사람은 처음의 $${total}-${yes}=${no}$명으로 변하지 않으므로 반대 비율을 이용하면 된다.`,
      `찬성 비율과 반대 비율을 더하면 $100\\%$이다. 찬성 비율이 정확히 $${percent}\\%$일 때 반대 비율은 $100\\%-${percent}\\%=${other}\\%$이다. 따라서 참가하려면 반대 비율이 $${other}\\%$ ${strict ? "미만이어야" : "이하여야"} 한다.`,
      `이때 전체의 $${other}\\%$가 $${no}$명이다. 전체의 $1\\%$에 해당하는 수는 $${no}\\div${other}=${atTarget / 100}$이므로 전체 투표자 수는 $${atTarget / 100}\\times100=${atTarget}$명이다.`,
      `투표자가 늘어날수록 같은 $${no}$명이 차지하는 비율은 작아지고 찬성 비율은 커진다. 따라서 $${atTarget}$명보다 적으면 찬성 비율이 $${percent}\\%$보다 작다. ${strict ? `기준을 넘어야 하므로 정확히 같아지는 때도 제외하면 처음 가능한 인원은 $${atTarget}+1=${final}$명이다.` : `기준과 같아도 되므로 처음 가능한 인원은 $${atTarget}$명이다.`}`,
      `더 투표할 사람은 $${final}-${total}=${added}$명이고, 그때 찬성한 사람은 $${yes}+${added}=${votes}$명이다.`,
      `찬성 비율의 기준을 소수로 나타내면 $${percent}\\div100=${percent / 100}$이다. 전체가 $${final}$명일 때 찬성한 사람 수와 비교할 기준값은 ${target(final)}이다. 실제 찬성한 사람 수는 $${votes}$로 ${strict ? "이 값보다 크므로" : "이 값과 같으므로"} 참가할 수 있다.`,
      `한 명 덜 투표하면 전체는 $${final}-1=${final - 1}$명, 찬성은 $${votes}-1=${votes - 1}$명이다. 이때 기준값은 ${target(final - 1)}이다. 찬성한 사람 수가 ${strict ? "이 값과 같아 기준을 넘지 못한다" : "이 값보다 작아 기준에 이르지 못한다"}.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `반대가 $${no}$명으로 변하지 않으므로 반대 비율이 $${other}\\%$ ${strict ? "미만이어야" : "이하여야"} 함을 설명한다.`,
        `반대한 사람이 $${no}$명으로 그대로임을 알아낸다.`,
        `투표자가 한 명 늘 때마다 기준에 해당하는 수는 $${percent / 100}$만큼 늘고 찬성은 한 명씩 늘어남을 비교한다.`,
        `전체가 $${total}$명인 채로 찬성만 늘어난다고 본다.`,
      ),
      mark(
        `반대 $${no}$명이 전체의 $${other}\\%$인 때를 구하고 ${condition} 조건에 따라 전체가 처음 $${final}$명일 때 참가할 수 있음을 보인다.`,
        `찬성 비율이 정확히 $${percent}\\%$가 되는 전체 인원 $${atTarget}$명을 찾는다.`,
        `전체 투표자가 $${total}$명일 때부터 한 명씩 늘려 가며 그 수의 $${percent}\\%$와 실제 찬성 인원을 비교한다.`,
        strict
          ? `찬성률이 $${percent}\\%$에 이른 $${atTarget}$명에서 멈춘다.`
          : `찬성률이 $${percent}\\%$와 같은 때를 빼고 한 명을 더 센다.`,
      ),
      mark(
        `추가 인원 $${added}$명과 최종 찬성 인원을 구하고 한 명 적은 $${final - 1}$명일 때 참가할 수 없는 까닭까지 확인한다.`,
        `추가로 $${added}$명이 투표할 때 참가할 수 있음을 확인한다.`,
        `최종 투표자 수와 그보다 한 명 적은 수에서 각각 반대 $${no}$명의 비율을 기준과 비교한다.`,
        `전체 투표자 수 $${final}$명을 새로 투표할 사람 수로 쓴다.`,
      ),
    ],
  };
}

export const votesFamily = sixth({
  id: "reasoning-g6-votes",
  section: "1-4-6 백분율이 사용되는 경우",
  title: "찬성표가 늘어날 때 처음 기준을 충족하는 인원",
  insight:
    "찬성표와 함께 전체도 늘어날 때 고정된 반대표 수로 기준에 닿는 때를 찾고, 기준과 같을 때도 참가할 수 있는지 구별한다.",
  cases: [
    ...(
      [
        [20, 10, 60],
        [23, 14, 70],
        [26, 18, 75],
        [31, 24, 80],
        [32, 18, 65],
        [34, 28, 85],
        [41, 36, 90],
        [22, 15, 72],
      ] satisfies Poll[]
    ).map((facts) => poll(false, facts)),
    ...(
      [
        [28, 14, 60],
        [35, 23, 70],
        [24, 17, 75],
        [37, 28, 80],
        [17, 10, 65],
        [51, 42, 85],
        [24, 21, 90],
        [45, 33, 76],
      ] satisfies Poll[]
    ).map((facts) => poll(true, facts)),
  ],
  solve(content, figure) {
    const [n, v, p, rule] = readPrompt(
      content,
      /^동아리에서 공연 참가 여부를 투표로 정한다\. 지금까지 \$([1-9]\d)\$명이 한 표씩 투표하여 \$([1-9]\d?)\$명이 찬성했고 나머지는 반대했다\. 앞으로는 찬성하는 회원만 새로 한 명씩 투표한다\.\n\n공연에 참가하려면 전체 투표자 중 찬성한 사람의 비율이 \$([1-9]\d)\\%\$(를 넘어야| 이상이어야) 한다\. 추가로 투표할 최소 인원과 그때의 전체 투표자 수, 찬성한 사람 수를 구하고, 한 명이라도 적으면 안 되는 이유를 설명하시오\.$/,
      figure,
    );
    const [start, yes, percent] = [n, v, p].map(Number);
    const strict = rule === "를 넘어야";
    if (
      yes >= start ||
      100 * yes > start * percent ||
      (!strict && 100 * yes === start * percent)
    )
      throw Error("처음 투표 인원과 참가 기준이 맞지 않습니다.");
    // Try actual votes in order, comparing without rounding a percentage.
    for (let more = 1; more <= 100 * start; more++) {
      const left = 100 * (yes + more),
        right = percent * (start + more);
      if (strict ? left > right : left >= right)
        return `추가로 $${more}$명, 최종 투표자 $${start + more}$명 중 찬성 $${yes + more}$명`;
    }
    throw Error("투표 결과를 정할 수 없습니다.");
  },
});
