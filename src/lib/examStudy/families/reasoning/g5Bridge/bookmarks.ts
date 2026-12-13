import type { ReasoningCase } from "../types";
import { fifth, mark, read } from "../g5Depth/common";

type Fair = [
  firstCount: number,
  firstMean: number,
  secondMean: number,
  solo: number,
  combined: number,
];

const fairs: Fair[] = [
  [6, 5, 14, 18, 9],
  [7, 6, 19, 26, 13],
  [7, 9, 19, 23, 13],
  [5, 5, 11, 25, 10],
  [6, 9, 12, 20, 11],
  [4, 8, 18, 25, 15],
  [3, 12, 21, 8, 17],
  [3, 4, 20, 3, 15],
  [4, 6, 20, 4, 11],
  [4, 6, 21, 4, 14],
  [4, 7, 21, 2, 16],
  [6, 13, 18, 4, 14],
];

function make([
  firstCount,
  firstMean,
  secondMean,
  solo,
  combined,
]: Fair): ReasoningCase {
  const above = solo > combined;
  const each = combined - firstMean;
  const lack = firstCount * each;
  const difference = Math.abs(solo - combined);
  const need = lack + combined - solo;
  const surplus = secondMean - combined;
  const count = need / surplus;
  const first = firstCount * firstMean;
  const second = count * secondMean;
  const sum = first + second;
  const people = firstCount + count;
  const average = sum / people;
  const answer = `나 모둠 $${count}$명, 두 모둠의 평균 $${average}$개`;
  return {
    parameters: { firstCount, firstMean, secondMean, solo, combined },
    branch: above ? "solo-supplies" : "solo-needs",
    content: `가 모둠 $${firstCount}$명은 책갈피를 한 사람당 평균 $${firstMean}$개, 나 모둠은 한 사람당 평균 $${secondMean}$개 만들었다. 두 모둠에 속하지 않은 수아는 혼자 $${solo}$개를 만들었다. 두 모둠과 수아를 모두 합하면 한 사람당 평균 $${combined}$개이다.\n\n나 모둠의 인원수와 수아를 제외한 두 모둠 전체의 한 사람당 평균을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `모두 합한 평균이 $${combined}$개이므로 만든 책갈피를 전부 모아 한 사람에게 $${combined}$개씩 나누면 남거나 모자라지 않는다. 모둠마다 먼저 자기 모둠의 평균만큼씩 나누었다고 생각하면 어디에서 몇 개가 모자라는지 알 수 있다.`,
      `가 모둠은 한 사람에게 $${combined}-${firstMean}=${each}$(개)씩 모자란다. $${firstCount}$명이므로 모자란 책갈피는 모두 $${each}\\times${firstCount}=${lack}$(개)이다.`,
      above
        ? `수아는 $${solo}-${combined}=${difference}$(개)가 남는다. 이것을 가 모둠에 주면 $${lack}-${difference}=${need}$(개)가 더 필요하다.`
        : `수아도 $${combined}-${solo}=${difference}$(개)가 모자란다. 따라서 가 모둠과 수아에게 필요한 책갈피는 모두 $${lack}+${difference}=${need}$(개)이다.`,
      `나 모둠은 한 사람당 $${secondMean}-${combined}=${surplus}$(개)씩 남는다. 이 책갈피가 필요한 $${need}$개와 정확히 같아야 하므로 나 모둠은 $${need}\\div${surplus}=${count}$(명)이다. 한 명이 더 있거나 덜 있으면 $${surplus}$개씩 남거나 모자라게 된다.`,
      `가 모둠과 나 모둠은 인원수가 다르므로 두 평균에 각각의 인원수를 곱해 모둠별 합을 구한다. 가 모둠은 $${firstMean}\\times${firstCount}=${first}$(개), 나 모둠은 $${secondMean}\\times${count}=${second}$(개)를 만들었다.`,
      `두 모둠이 만든 책갈피는 $${first}+${second}=${sum}$(개)이고 인원수는 $${firstCount}+${count}=${people}$(명)이므로 두 모둠의 평균은 $${sum}\\div${people}=${average}$(개)이다.`,
      `수아까지 합하면 $(${sum}+${solo})\\div(${people}+1)=${sum + solo}\\div${people + 1}=${combined}$(개)로 주어진 평균과 같다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `모두에게 $${combined}$개씩 줄 때 가 모둠에 $${lack}$개가 모자라며 수아의 몫을 반영하면 나 모둠에서 $${need}$개가 와야 함을 밝힌다.`,
        `가 모둠의 부족분 $${lack}$개는 찾았지만 수아가 만든 수를 반영하지 않는다.`,
        `가 모둠과 수아가 합해 만든 $${first + solo}$개를 $${firstCount + 1}$명이 $${combined}$개씩 갖는 데 필요한 $${(firstCount + 1) * combined}$개와 비교한다.`,
        `수아가 만든 $${solo}$개는 더하지만 수아를 인원수에서 빠뜨린다.`,
      ),
      mark(
        `나 모둠에 한 사람당 $${surplus}$개가 남으므로 $${count}$명일 때만 모자란 수를 채울 수 있음을 설명한다.`,
        `나 모둠의 평균과 전체 평균의 차 $${surplus}$개를 구한다.`,
        `나 모둠 인원수를 한 명씩 늘려 남는 책갈피가 $${surplus}$개씩 늘고 $${count}$명에서 처음 $${need}$개가 됨을 보인다.`,
        `필요한 $${need}$개를 나 모둠 평균 $${secondMean}$개로 나눈다.`,
      ),
      mark(
        `인원수가 다른 두 모둠의 합 $${sum}$개를 $${people}$명으로 나누고 수아까지 포함한 평균도 확인한다.`,
        `두 모둠의 합 $${sum}$개만 구한다.`,
        `수아까지 합한 $${combined}\\times${people + 1}=${sum + solo}$(개)에서 $${solo}$개를 뺀 뒤 $${people}$명으로 나눈다.`,
        `$${firstCount}$명과 $${count}$명의 차이를 고려하지 않고 $${firstMean}$과 $${secondMean}$만 더해 $2$로 나눈다.`,
      ),
    ],
  };
}

export const bookmarks = fifth({
  id: "reasoning-g5-bridge-bookmarks",
  section: "2-6-2 평균을 이용하여 문제해결하기",
  title: "전시회에 내놓은 책갈피",
  difficulty: "심화중",
  insight:
    "모두의 평균을 기준으로 수아의 몫과 두 모둠의 남고 모자란 수를 비교하여 모르는 인원수를 정한 뒤 두 모둠의 합과 인원수로 평균을 다시 구한다.",
  cases: fairs.map(make),
  solve(content, figure) {
    const [n, a, b, solo, mean] = read(
      content,
      /^가 모둠 \$([1-9]\d?)\$명은 책갈피를 한 사람당 평균 \$([1-9]\d?)\$개, 나 모둠은 한 사람당 평균 \$([1-9]\d?)\$개 만들었다\. 두 모둠에 속하지 않은 수아는 혼자 \$([1-9]\d?)\$개를 만들었다\. 두 모둠과 수아를 모두 합하면 한 사람당 평균 \$([1-9]\d?)\$개이다\.\n\n나 모둠의 인원수와 수아를 제외한 두 모둠 전체의 한 사람당 평균을 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (b === mean) throw Error("인원수를 한 가지로 정할 수 없습니다.");
    // The initial total and target for n + 1 people are both at most 99(n + 1).
    // With each further person the difference changes by at least one.
    for (let m = 1; m <= 99 * (n + 1); m++) {
      const work = n * a + m * b;
      if (work + solo !== mean * (n + m + 1)) continue;
      return `나 모둠 $${m}$명, 두 모둠의 평균 $${work / (n + m)}$개`;
    }
    throw Error("평균에 맞는 인원수가 없습니다.");
  },
});
