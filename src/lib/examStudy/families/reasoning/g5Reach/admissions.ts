import type { ReasoningCase } from "../types";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
} from "../g5Depth/common";
import { limits, section, type Lower, type Upper } from "./bounds";

type Visit = [
  number,
  Lower,
  number,
  Upper,
  children: number,
  adult: number,
  badges: number,
];
const visits: Visit[] = [
  [18, "초과", 26, "미만", 6, 2, 3],
  [23, "이상", 28, "미만", 6, 2, 4],
  [36, "초과", 42, "이하", 7, 6, 5],
  [28, "이상", 35, "이하", 7, 6, 4],
  [45, "초과", 54, "이하", 6, 3, 3],
  [12, "이상", 18, "미만", 8, 3, 5],
  [53, "이상", 59, "미만", 8, 7, 4],
  [32, "초과", 38, "미만", 7, 7, 4],
  [67, "이상", 74, "이하", 8, 4, 4],
  [39, "초과", 43, "이하", 5, 3, 3],
  [72, "이상", 78, "이하", 9, 6, 5],
  [56, "초과", 64, "미만", 9, 8, 6],
];

function make([a, from, b, to, children, adult, badges]: Visit): ReasoningCase {
  const { first, last, low, high, reason } = limits(a, from, b, to);
  const size = children + 1,
    span = size - 1,
    offset = adult - 1,
    width = last - first + 1;
  function overlap(n: number) {
    if (n === width) {
      const least = last - span;
      return {
        starts: range(least, first),
        line: `겹친 번호가 $${n}$개라면 $${first}$번부터 $${last}$번까지 전부 일행에 들어 있다. 맨 앞 번호는 $${first}$ 이하여야 하고, 맨 뒤 번호가 $${last}$ 이상이려면 맨 앞 번호는 $${last}-${span}=${least}$ 이상이어야 한다. 따라서 맨 앞 번호의 후보는 ${list(range(least, first))}이다.`,
      };
    }
    const end = first + n - 1,
      start = end - span,
      other = last - n + 1;
    return {
      starts: [start, other],
      line: `겹친 번호가 $${n}$개라면 $${n}<${width}$이고 $${n}<${size}$이므로 한쪽 범위가 다른 쪽을 모두 덮을 수 없다. 번호가 이어지므로 앞쪽 끝이나 뒤쪽 끝에서만 겹친다. 겹친 번호의 양 끝은 $${n}-1=${n - 1}$만큼 떨어져 있다. 앞쪽에서 겹치면 맨 뒤 번호가 $${first}+${n - 1}=${end}$이므로 맨 앞 번호는 $${end}-${span}=${start}$이다. 뒤쪽에서 겹치면 맨 앞 번호가 $${last}-${n - 1}=${other}$이다.`,
    };
  }
  const outside = overlap(badges),
    inside = overlap(badges + 1);
  const trials = [...outside.starts, ...inside.starts]
    .sort((x, y) => x - y)
    .map((start) => {
      const end = start + span,
        number = start + offset;
      const l = Math.max(first, start),
        h = Math.min(last, end);
      const k = h - l + 1;
      const given = number >= first && number <= last ? k - 1 : k;
      const count =
        given === k
          ? `어른의 번호는 범위 밖이므로 어린이 $${k}$명이 받는다.`
          : `어른의 번호가 범위 안에 있으므로 어린이는 $${k}-1=${given}$명이 받는다.`;
      return {
        start,
        end,
        valid: given === badges,
        line: `맨 앞이 $${start}$번이면 맨 뒤는 $${start}+${span}=${end}$번, 어른은 $${start}+${offset}=${number}$번이다. $${l}$번부터 $${h}$번까지 $${h}-${l}+1=${k}$개가 겹친다. ${count} ${given === badges ? "조건에 맞는다." : `$${badges}$명이 아니므로 제외한다.`}`,
      };
    });
  const possible = trials.filter((row) => row.valid);
  const answer = pairs(possible.map((row) => [row.start, row.end]));
  return {
    parameters: { a, from, b, to, children, adult, badges },
    branch: width === badges + 1 ? "whole-range" : "one-end",
    content: `놀이공원에서는 줄을 선 순서대로 이어지는 자연수를 입장 번호로 준다. 번호가 $${a}$ ${from} $${b}$ ${to}인 어린이에게만 배지를 준다.\n\n어린이 $${children}$명과 어른 한 명이 한 일행으로 연이어 번호를 받았다. 어른은 일행의 앞에서 $${adult}$번째이고, 어린이 중 정확히 $${badges}$명이 배지를 받았다. 이 일행의 맨 앞 사람과 맨 뒤 사람이 받은 번호를 순서대로 짝지어 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `배지를 받으려면 입장 번호도 범위에 들어야 하고 어린이여야 한다. ${reason} 따라서 해당하는 번호는 ${low}부터 ${high}까지 $${last}-${first}+1=${width}$개이다.`,
      `일행은 $${children}+1=${size}$명이다. 맨 앞 사람도 한 명으로 세므로 맨 뒤 번호는 맨 앞 번호보다 $${size}-1=${span}$만큼 크고 어른의 번호는 맨 앞 번호보다 $${adult}-1=${offset}$만큼 크다.`,
      `일행의 번호와 배지를 주는 번호가 겹치는 부분을 살핀다. 어른의 번호가 범위 밖이면 배지를 받은 어린이의 번호 $${badges}$개만 겹친다. 범위 안이면 어른의 번호도 겹치므로 $${badges}+1=${badges + 1}$개가 겹친다.`,
      outside.line,
      inside.line,
      `맨 앞 번호별로 어른의 자리를 확인해야 두 경우가 뒤바뀌지 않는다.`,
      ...trials.map((row) => row.line),
      `어른의 번호가 범위에 드는 경우와 들지 않는 경우를 모두 살폈으므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${first}$번부터 $${last}$번까지 살피고, 어른의 자리에 따라 겹친 개수가 $${badges}$ 또는 $${badges + 1}$임을 보인다.`,
        `두 경계를 확인하여 해당하는 자연수가 $${width}$개임을 보였다.`,
        `번호를 한 칸씩 쓰고 일행을 나타내는 $${size}$칸짜리 띠의 $${adult}$번째 칸을 가린 뒤 겹치는 어린이만 센다.`,
        `어른까지 포함하여 무조건 $${badges}$개가 겹친다고 여긴다.`,
      ),
      mark(
        `맨 앞 번호 ${list(trials.map((row) => row.start))}만 가능한 이유를 밝히고 어른의 번호를 대조하여 조건에 맞는 $${possible.length}$가지 짝을 고른다.`,
        `$${possible[0].start}$번으로 시작할 때 어른을 빼고 어린이 $${badges}$명이 받음을 확인했다.`,
        `$${first}$번이 맨 끝에 오는 경우부터 $${last}$번이 맨 앞에 오는 경우까지 띠를 한 칸씩 옮기며 가리지 않은 칸이 $${badges}$개 겹치는 때를 모두 찾는다.`,
        `맨 앞 번호에 $${offset}$ 대신 $${adult}$를 더해 어른의 번호를 잘못 판단한다.`,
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
    "어른은 배지를 받지 않으므로 번호가 겹친 개수와 배지를 받은 어린이 수가 다를 수 있다. 겹친 범위에서 일행의 양 끝을 찾고 어른의 자리까지 대조한다.",
  cases: visits.map(make),
  solve(content, figure) {
    const [a, from, b, to, children, adult, count] = read(
      content,
      /^놀이공원에서는 줄을 선 순서대로 이어지는 자연수를 입장 번호로 준다\. 번호가 \$([1-9]\d?)\$ (이상|초과) \$([1-9]\d?)\$ (이하|미만)인 어린이에게만 배지를 준다\.\n\n어린이 \$([1-9]\d?)\$명과 어른 한 명이 한 일행으로 연이어 번호를 받았다\. 어른은 일행의 앞에서 \$([1-9]\d?)\$번째이고, 어린이 중 정확히 \$([1-9]\d?)\$명이 배지를 받았다\. 이 일행의 맨 앞 사람과 맨 뒤 사람이 받은 번호를 순서대로 짝지어 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    if (+adult > +children + 1)
      throw Error("일행에서 어른의 순서를 확인합니다.");
    const possible = range(1, +b).filter((start) => {
      let given = 0;
      for (let i = 0; i <= +children; i++) {
        const n = start + i;
        if (
          i + 1 !== +adult &&
          (from === "이상" ? n >= +a : n > +a) &&
          (to === "이하" ? n <= +b : n < +b)
        )
          given++;
      }
      return given === +count;
    });
    return pairs(
      requireList(possible).map((start) => [start, start + +children]),
    );
  },
});
