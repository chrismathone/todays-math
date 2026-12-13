import type { ReasoningCase } from "../types";
import { lcm, readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Plans = [
  musicA: number,
  storyA: number,
  musicB: number,
  storyB: number,
  minutes: number,
];

function plan(sum: boolean, [a, b, c, d, minutes]: Plans): ReasoningCase {
  const first = a + b;
  const second = c + d;
  const slots = lcm(first, second);
  const scaleA = slots / first;
  const scaleB = slots / second;
  const left = scaleA * a;
  const right = scaleB * c;
  const relation = sum ? "합" : "차";
  const compare = (x: number, y: number) =>
    sum ? `${x}+${y}` : `${Math.max(x, y)}-${Math.min(x, y)}`;
  const count = sum ? left + right : Math.abs(left - right);
  const part = minutes / count;
  const total = slots * part;
  const x = left * part;
  const y = right * part;
  const answer = `전체 $${total}$분, 첫째 안의 음악 $${x}$분, 둘째 안의 음악 $${y}$분`;
  return {
    parameters: { first: [a, b], second: [c, d], relation, minutes },
    branch: sum
      ? "두 안의 음악 시간을 합친 경우"
      : "두 안의 음악 시간 차를 아는 경우",
    content:
      `방송반에서 전체 방송 시간이 같은 두 가지 안을 만들었다. 음악과 이야기로만 시간을 채운다. 음악 시간과 이야기 시간의 비는 첫째 안에서 $${a}:${b}$, 둘째 안에서 $${c}:${d}$이다.\n\n` +
      `두 안에서 정한 음악 시간의 ${sum ? "합은" : "차는"} $${minutes}$분이다. 전체 방송 시간과 각 안의 음악 시간을 구하고, 두 비와 시간의 ${relation}에 모두 맞는 이유를 설명하시오.`,
    answer,
    steps: [
      `첫째 안은 전체를 $${a}+${b}=${first}$등분한 것 중 $${a}$몫, 둘째 안은 $${c}+${d}=${second}$등분한 것 중 $${c}$몫이 음악이다. 두 안에서 한 몫의 길이가 달라서 이 몫의 수끼리 바로 ${sum ? "더할" : "뺄"} 수 없다.`,
      `전체 방송 시간이 같으므로 같은 길이의 띠 두 개에 나타낼 수 있다. $${first}\\times${scaleA}=${slots}$이고 $${second}\\times${scaleB}=${slots}$이므로 두 띠를 똑같이 $${slots}$칸으로 나누면 한 칸의 시간이 같아진다.`,
      `첫째 안의 한 몫은 $${scaleA}$칸이므로 음악은 $${a}\\times${scaleA}=${left}$칸이다. 둘째 안의 한 몫은 $${scaleB}$칸이므로 음악은 $${c}\\times${scaleB}=${right}$칸이다.`,
      `${sum ? "두 띠에서 음악에 해당하는 칸을 모두 더하면" : "두 띠에서 음악 부분을 나란히 맞추면 더 긴 쪽에"} $${compare(left, right)}=${count}$칸${sum ? "이다" : "이 남는다"}. 이 길이가 $${minutes}$분이므로 한 칸은 $${minutes}\\div${count}=${part}$분이다.`,
      `전체 방송 시간은 한 띠의 길이이므로 $${slots}\\times${part}=${total}$분이다. 음악 시간은 첫째 안에서 $${left}\\times${part}=${x}$분, 둘째 안에서 $${right}\\times${part}=${y}$분이다.`,
      `이야기 시간은 각각 $${total}-${x}=${total - x}$분, $${total}-${y}=${total - y}$분이다. 음악 시간과 이야기 시간의 비를 줄이면 첫째 안은 $${x}:${total - x}=${a}:${b}$, 둘째 안은 $${y}:${total - y}=${c}:${d}$이다.`,
      `음악 시간의 ${sum ? "합도" : "차도"} $${compare(x, y)}=${minutes}$분으로 조건에 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 안의 전체가 같음을 이용해 $${first}$몫과 $${second}$몫을 같은 크기로 잘게 나누고 음악 부분의 칸 수를 각각 $${left}$칸, $${right}$칸으로 구한다.`,
        `각각 전체를 $${first}$등분, $${second}$등분해야 함을 보인다.`,
        `전체를 일단 $${first * second}$분으로 정해 각 비로 나눈 뒤 음악 시간끼리 비교한다.`,
        `두 안의 한 몫이 같다고 보고 비의 앞 수인 $${a}$와 $${c}$만 ${sum ? "더한다" : "비교한다"}.`,
      ),
      mark(
        `음악 시간의 ${relation}에 해당하는 $${count}$칸으로 $${minutes}$분을 나누어 한 칸의 시간을 구한다.`,
        `음악 부분의 ${sum ? "합을" : "차를"} $${count}$칸으로 나타낸다.`,
        `두 음악 시간을 $${left}:${right}$의 비로 나타내고 ${sum ? "주어진 합을 이 비로 나눈다" : "비의 두 항의 차에 해당하는 시간부터 구한다"}.`,
        `음악 시간의 ${relation}인 $${minutes}$분을 띠 전체 $${slots}$칸의 시간으로 본다.`,
      ),
      mark(
        `한 띠의 시간과 각 음악 시간을 구한 뒤 남은 이야기 시간 $${total - x}$분, $${total - y}$분으로 두 비를 확인하고 ${relation}도 검산한다.`,
        `전체에서 음악 시간을 빼서 한 안의 비를 확인한다.`,
        `구한 음악 시간을 각각 $${a}$등분, $${c}$등분하여 이야기 시간을 복원하고 두 안의 전체 시간과 음악 시간의 ${sum ? "합을" : "차를"} 비교한다.`,
        `두 안을 연달아 방송한다고 보아 전체 시간을 $${total * 2}$분으로 쓴다.`,
      ),
    ],
  };
}

export const airtimeFamily = sixth({
  id: "reasoning-g6-airtime",
  section: "2-4-5 비례배분",
  title: "전체 시간이 같은 두 방송 계획",
  insight:
    "두 비에서 한 몫의 길이가 서로 다름을 알아차리고 전체를 같은 수의 칸으로 나누어야 음악 시간의 합이나 차로 한 칸의 시간을 거꾸로 정할 수 있다.",
  cases: [
    ...(
      [
        [2, 3, 1, 2, 44],
        [3, 1, 2, 3, 69],
        [1, 3, 4, 5, 50],
        [4, 3, 1, 5, 62],
        [1, 2, 5, 3, 69],
        [3, 2, 5, 2, 92],
        [1, 4, 5, 7, 74],
        [3, 4, 7, 2, 152],
      ] satisfies Plans[]
    ).map((p) => plan(true, p)),
    ...(
      [
        [2, 1, 1, 3, 25],
        [2, 5, 1, 4, 6],
        [1, 5, 5, 4, 35],
        [5, 3, 1, 4, 34],
        [3, 5, 2, 1, 21],
        [2, 3, 5, 1, 39],
        [5, 2, 1, 3, 39],
        [3, 1, 2, 7, 38],
      ] satisfies Plans[]
    ).map((p) => plan(false, p)),
  ],
  solve(content, figure) {
    const [p, q, r, s, clue, given] = readPrompt(
      content,
      /^방송반에서 전체 방송 시간이 같은 두 가지 안을 만들었다\. 음악과 이야기로만 시간을 채운다\. 음악 시간과 이야기 시간의 비는 첫째 안에서 \$([1-9]):([1-9])\$, 둘째 안에서 \$([1-9]):([1-9])\$이다\.\n\n두 안에서 정한 음악 시간의 (합은|차는) \$([1-9]\d{0,2})\$분이다\. 전체 방송 시간과 각 안의 음악 시간을 구하고, 두 비와 시간의 (?:합|차)에 모두 맞는 이유를 설명하시오\.$/,
      figure,
    );
    const [a, b, c, d, m] = [p, q, r, s, given].map(Number);
    const add = clue === "합은";
    if (!content.includes(`시간의 ${clue[0]}에`) || (!add && a * d === b * c))
      throw Error("방송 시간의 관계가 맞지 않습니다.");
    // Try actual programme lengths. A nonzero difference between the two
    // shares is at least 1 / ((a+b)(c+d)), so this includes every whole minute.
    for (let t = 1; t <= m * (a + b) * (c + d); t++) {
      const one = (t * a) / (a + b),
        two = (t * c) / (c + d);
      if (!Number.isInteger(one) || !Number.isInteger(two)) continue;
      if ((add ? one + two : Math.abs(one - two)) === m)
        return `전체 $${t}$분, 첫째 안의 음악 $${one}$분, 둘째 안의 음악 $${two}$분`;
    }
    throw Error("조건에 맞는 방송 시간을 분 단위로 정할 수 없습니다.");
  },
});
