import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { readGivens } from "./readGivens";

function prompt(teams: number, slots: number, last: number) {
  return `체험 행사에 $${teams}$팀이 참가한다. 신청할 수 있는 시간대는 모두 $${slots}$개이며, 각 팀은 서로 다른 시간대 두 곳 또는 세 곳을 신청했다. 마지막 시간대에는 $${last}$팀이 신청했고 그 밖의 시간대에는 각각 네 팀이 신청했다. 세 곳을 신청한 팀은 몇 팀인지 구하시오. 또한 세 곳을 신청한 팀 하나와 그 팀이 신청한 시간대 한 곳을 짝짓는 방법이 몇 가지인지, 시간대별 신청 수와 팀별 신청 수를 연결하여 설명하시오.`;
}

function answerFor(three: number, pairs: number) {
  return `세 곳을 신청한 팀 $${three}$팀, 팀과 시간대를 짝짓는 방법 $${pairs}$가지`;
}

function make(teams: number, slots: number, last: number) {
  const total = (slots - 1) * 4 + last;
  const three = total - 2 * teams;
  const answer = answerFor(three, 3 * three);
  return {
    parameters: { teams, slots, last },
    branch:
      last < 4 ? "마지막 시간대의 신청이 적음" : "마지막 시간대의 신청이 많음",
    content: prompt(teams, slots, last),
    ...response(
      answer,
      "신청 기록을 시간대별로 묶든 팀별로 묶든 전체 기록의 수는 같다.",
      mark(
        `신청 기록 한 건은 신청한 팀과 그 팀이 선택한 시간대의 한 짝이다. 같은 팀이 여러 시간대를 신청해도 시간대가 다르면 서로 다른 기록이다. 시간대별로 모으면 기록은 $(${slots}-1)\\times4+${last}=${total}$건이다.`,
        "시간대별 팀 수를 빠짐없이 더해 전체 기록 수를 구했다.",
        "각 시간대의 기록 수를 차례로 적어 합을 구해도 된다.",
        "마지막 시간대에도 네 팀이 신청한 것으로 셌다.",
      ),
      mark(
        `같은 기록을 이번에는 팀별로 모은다. 모든 팀에 신청 기록 두 건씩을 먼저 배정하면 $2\\times${teams}=${2 * teams}$건이다. 세 곳을 신청한 팀만 한 건이 더 있으므로 그런 팀은 $${total}-${2 * teams}=${three}$팀이다.`,
        "세 곳을 신청한 팀마다 두 건보다 한 건씩 더 있다는 점을 밝혔다.",
        `세 곳을 신청한 팀을 $x$팀으로 두고 $2(${teams}-x)+3x=${total}$을 풀어도 된다.`,
        "전체 기록에서 두 곳을 신청했다고 가정한 기록 수 대신 전체 팀 수만 뺐다.",
      ),
      mark(
        `세 곳을 신청한 팀 $${three}$팀 중 하나를 먼저 정하면 시간대는 언제나 그 팀이 신청한 세 곳 중 하나이다. 팀과 시간대 두 가지를 모두 골라야 하고, 어느 쪽이 달라도 다른 짝이므로 $${three}\\times3=${3 * three}$가지이다.`,
        "각 팀마다 짝지을 수 있는 시간대가 세 곳임을 밝혔다.",
        "세 곳을 신청한 팀의 기록만 모아 각 팀의 세 건을 더해도 된다.",
        "서로 다른 팀이 같은 시간대를 신청하면 한 짝으로 합쳐 세었다.",
      ),
      `따라서 ${answer}이다.`,
    ),
  };
}

export const bookingDoubleCount = written({
  id: "reasoning-m2-lower-booking-double-count",
  section: "경우의 수",
  grade: "중2",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-02-05-c1"],
  title: "두 방향으로 센 체험 예약표",
  insight:
    "한 건을 팀과 시간대의 짝으로 정의한다. 같은 기록을 시간대별로 센 합계에서 팀마다 잡아 둔 기본 두 건을 빼면 신청 횟수가 세 번인 팀의 수가 남는다.",
  cases: range(5, 10).flatMap((slots) => [
    make(slots + 3, slots, 2),
    make(slots + 4, slots, 5),
  ]),
  inspect(content) {
    const [teams, slots, last] = readGivens(content, prompt);
    requireCondition(slots > 1 && teams >= 4 && last > 0 && last <= teams);
    const records = [
      ...Array.from({ length: slots - 1 }, () => range(1, 4)),
      range(1, last),
    ].flat();
    // Fill each time column with consecutive team numbers, wrapping at the
    // last team. No column repeats a team, and the total fixes both row counts.
    const timesByTeam = Array<number>(teams).fill(0);
    for (const index of records.keys()) timesByTeam[index % teams]++;
    requireCondition(timesByTeam.every((count) => count === 2 || count === 3));
    const extended = timesByTeam.filter((count) => count === 3);
    const pairs = extended.reduce((sum, count) => sum + count, 0);
    return {
      answer: answerFor(extended.length, pairs),
      methods: [
        ["팀과", `=${records.length}$건`],
        ["한 건이 더", `=${extended.length}$팀`],
        ["어느 쪽이 달라도 다른 짝", `=${pairs}$가지`],
      ],
    };
  },
});
