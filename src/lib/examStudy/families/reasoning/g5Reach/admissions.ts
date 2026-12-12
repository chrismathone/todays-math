import type { ReasoningCase } from "../types";
import {
  fifth,
  mark,
  pairs,
  range,
  read,
  requireList,
} from "../g5Depth/common";
import { limits, section, type Lower, type Upper } from "./bounds";

type Visit = [number, Lower, number, Upper, size: number, badges: number];
const visits: Visit[] = [
  [18, "초과", 26, "미만", 6, 3],
  [23, "이상", 31, "미만", 5, 5],
  [36, "초과", 41, "이하", 7, 5],
  [28, "이상", 32, "이하", 8, 4],
  [45, "초과", 53, "이하", 6, 6],
  [12, "이상", 16, "미만", 8, 4],
  [53, "이상", 63, "미만", 7, 2],
  [32, "초과", 42, "미만", 5, 5],
  [67, "이상", 73, "이하", 10, 7],
  [39, "초과", 45, "이하", 9, 3],
  [72, "이상", 81, "이하", 7, 7],
  [56, "초과", 63, "미만", 11, 6],
];

function make([a, from, b, to, size, badges]: Visit): ReasoningCase {
  const { first, last, low, high, reason } = limits(a, from, b, to);
  const width = last - first + 1,
    span = size - 1;
  const everyone = badges === size,
    whole = badges === width;
  const left = first + badges - size,
    right = last - badges + 1;
  const starts = everyone || whole ? range(left, right) : [left, right];
  const answer = pairs(starts.map((n) => [n, n + span]));
  const proof = everyone
    ? [
        `모둠의 $${size}$명이 모두 배지를 받았다. 한 명이라도 $${first}$번 앞이나 $${last}$번 뒤에 있으면 안 되므로 모둠 전체가 배지를 받는 범위 안에 있어야 한다.`,
        `맨 앞 번호는 $${first}$ 이상이다. 맨 뒤 번호가 $${last}$ 이하여야 하므로 맨 앞 번호는 $${last}-${span}=${right}$ 이하이다.`,
        `실제로 $${left}$번에서 시작하면 $${left}+${span}=${left + span}$번까지이고, $${right}$번에서 시작하면 $${right}+${span}=${last}$번까지이다. 그 사이에서 시작해도 양 끝이 모두 범위 안에 있어 $${badges}$명이 빠짐없이 배지를 받는다.`,
      ]
    : whole
      ? [
          `배지를 받을 수 있는 번호가 모두 $${width}$개인데 이 모둠에서 배지를 받은 사람도 $${badges}$명이다. 따라서 $${first}$번부터 $${last}$번까지 하나도 빠짐없이 모둠에 들어 있어야 한다.`,
          `맨 앞 번호가 $${first}$보다 크면 $${first}$번이 빠진다. 맨 뒤 번호가 $${last}$ 이상이려면 맨 앞 번호는 $${last}-${span}=${left}$ 이상이어야 한다.`,
          `실제로 $${left}$번에서 시작하면 $${left}+${span}=${last}$번까지이고, $${right}$번에서 시작하면 $${right}+${span}=${right + span}$번까지이다. 그 사이에서 시작해도 $${first}$번부터 $${last}$번까지를 모두 포함하므로 배지를 받는 사람은 정확히 $${badges}$명이다.`,
        ]
      : [
          `배지를 받은 $${badges}$명은 모둠 전체 $${size}$명보다 적고 배지를 받는 번호 $${width}$개보다도 적다. 따라서 모둠 전체가 그 범위 안에 들어갈 수도, 모둠이 그 범위를 전부 덮을 수도 없다.`,
          `번호가 이어져 있고 배지를 받은 사람이 있으므로 모둠은 배지를 받는 범위의 앞쪽이나 뒤쪽 한 곳에만 걸친다. 배지를 받은 첫 사람과 마지막 사람의 번호 차는 $${badges}-1=${badges - 1}$이다.`,
          `앞쪽에 걸치면 $${first}$번부터 배지를 받아 모둠의 맨 뒤 번호가 $${first}+${badges - 1}=${left + span}$이다. 맨 앞 번호는 $${left + span}-${span}=${left}$이다. 실제로 $${left}$번부터 $${left + span}$번까지 중 $${first}$번부터 $${left + span}$번까지 $${left + span}-${first}+1=${badges}$명만 받는다.`,
          `뒤쪽에 걸치면 $${last}$번까지 배지를 받으므로 맨 앞 번호는 $${last}-${badges - 1}=${right}$이다. 맨 뒤 번호는 $${right}+${span}=${right + span}$이다. 실제로 $${right}$번부터 $${right + span}$번까지 중 $${right}$번부터 $${last}$번까지 $${last}-${right}+1=${badges}$명만 받는다.`,
        ];
  return {
    parameters: { a, from, b, to, size, badges },
    branch: everyone ? "all-visitors" : whole ? "all-badges" : "one-end",
    content: `놀이공원에서 입장하는 사람에게 $1$번부터 차례로 번호를 하나씩 준다. 번호가 $${a}$ ${from} $${b}$ ${to}인 사람에게만 한 사람당 배지를 하나씩 준다. 한 모둠 $${size}$명이 연이어 번호를 받았는데 그중 정확히 $${badges}$명이 배지를 받았다.\n\n이 모둠의 맨 앞 사람과 맨 뒤 사람이 받은 번호를 순서대로 짝지어 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `배지를 받는 사람도 모둠 사람도 번호가 이어지므로 두 줄의 번호가 어디부터 어디까지 겹치는지를 살핀다. ${reason} 배지를 받는 가장 작은 번호는 ${low}이고 가장 큰 번호는 ${high}이다.`,
      `양 끝의 번호를 모두 세면 배지를 받는 번호는 $${last}-${first}+1=${width}$개이다. 모둠의 맨 앞 사람도 한 명으로 세므로 맨 뒤 번호는 맨 앞 번호보다 $${size}-1=${span}$만큼 크다.`,
      ...proof,
      `맨 앞 번호는 자연수이고 여기에 $${span}$를 더하면 맨 뒤 번호가 된다. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `배지를 받는 번호가 $${first}$번부터 $${last}$번까지 $${width}$개이고 모둠 양 끝의 차가 $${span}$임을 보인다.`,
        `배지를 받는 첫 번호 $${first}$와 끝 번호 $${last}$를 찾았다.`,
        `번호를 한 칸에 하나씩 쓰고 배지를 받는 칸에 표시한 뒤 $${size}$칸짜리 띠를 그린다.`,
        `맨 앞 번호에 $${size}$를 더해 맨 뒤 번호로 삼는다.`,
      ),
      mark(
        everyone
          ? `모둠 전체가 들어가려면 시작 번호가 $${first}$부터 $${right}$까지임을 양 끝으로 확인한다.`
          : whole
            ? `$${width}$개를 모두 덮어야 하므로 시작 번호가 $${left}$부터 $${first}$까지임을 양 끝으로 확인한다.`
            : `$${first}$번에서 받기 시작하거나 $${last}$번까지 받는 두 경우를 나누어 각각 $${badges}$명이 받는지 확인한다.`,
        `$${left}$번으로 시작하는 한 가지 예에서 배지를 받은 $${badges}$명을 바르게 표시했다.`,
        `$${first}$번이 맨 끝에 오는 경우부터 $${last}$번이 맨 앞에 오는 경우까지 한 칸씩 옮기며 배지를 받은 사람이 $${badges}$명인 경우만 남긴다.`,
        everyone
          ? `맨 앞 번호만 $${last}$ 이하이면 맨 뒤 번호가 범위를 벗어나도 세어 넣는다.`
          : whole
            ? `배지를 처음 받는 $${first}$번이 반드시 모둠 맨 앞 번호라고 여긴다.`
            : `배지를 받지 못한 $${size - badges}$명이 모두 앞에 있다고만 생각한다.`,
      ),
    ],
  };
}

export const admissions = fifth({
  id: "reasoning-g5-reach-admissions",
  title: "놀이공원의 입장 번호",
  section,
  difficulty: "심화중",
  insight:
    "배지를 받은 사람 수를 모둠 인원과 대상 번호 수에 각각 견주어 어느 한쪽이 다른 쪽을 전부 포함하는지, 한쪽 끝만 겹치는지 구별한다.",
  cases: visits.map(make),
  solve(content, figure) {
    const [a, from, b, to, total, count] = read(
      content,
      /^놀이공원에서 입장하는 사람에게 \$1\$번부터 차례로 번호를 하나씩 준다\. 번호가 \$([1-9]\d?)\$ (이상|초과) \$([1-9]\d?)\$ (이하|미만)인 사람에게만 한 사람당 배지를 하나씩 준다\. 한 모둠 \$([1-9]\d?)\$명이 연이어 번호를 받았는데 그중 정확히 \$([1-9]\d?)\$명이 배지를 받았다\.\n\n이 모둠의 맨 앞 사람과 맨 뒤 사람이 받은 번호를 순서대로 짝지어 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    const possible = range(1, +b).filter((start) => {
      let given = 0;
      for (let n = start; n < start + +total; n++) {
        if (
          (from === "이상" ? n >= +a : n > +a) &&
          (to === "이하" ? n <= +b : n < +b)
        )
          given++;
      }
      return given === +count;
    });
    return pairs(
      requireList(possible).map((start) => [start, start + +total - 1]),
    );
  },
});
