import type { ReasoningCase } from "../types";
import {
  addition,
  mark,
  measure,
  minus,
  plus,
  range,
  read,
  tuple,
} from "./common";

type Reading = readonly [
  minseo: number,
  daon: number,
  totalMinutes: number,
  totalSeconds: number,
  extraM: number,
  extraD: number,
  bothRise: boolean,
];
// Only the visible minute fields, joint time, increases, and what happened
// to the minute fields are known. Neither child's seconds are recorded.
const records: readonly Reading[] = [
  [2, 3, 5, 47, 38, 37, true],
  [3, 4, 7, 43, 44, 35, true],
  [4, 2, 6, 52, 32, 37, true],
  [2, 5, 7, 56, 36, 31, true],
  [5, 3, 8, 41, 38, 42, true],
  [3, 2, 5, 55, 27, 41, true],
  [4, 4, 8, 49, 37, 36, true],
  [5, 2, 7, 45, 42, 36, true],
  [2, 3, 6, 12, 24, 20, false],
  [3, 4, 8, 18, 21, 16, false],
  [4, 2, 7, 7, 23, 26, false],
  [2, 5, 8, 22, 14, 19, false],
  [5, 3, 9, 14, 26, 15, false],
  [3, 2, 6, 8, 19, 30, false],
  [4, 4, 9, 16, 22, 18, false],
  [5, 2, 8, 25, 13, 17, false],
];

function make([
  minseo,
  daon,
  totalMinutes,
  totalSeconds,
  extraM,
  extraD,
  bothRise,
]: Reading): ReasoningCase {
  const minutes = minseo + daon;
  const carried = minutes < totalMinutes;
  const seconds = totalSeconds + (carried ? 60 : 0);
  const edge = (added: number) => (bothRise ? 60 - added : 59 - added);
  const a = edge(extraM),
    b = edge(extraD);
  const slack = Math.abs(a + b - seconds);
  const direction = bothRise ? "더" : "덜";
  const boundary = (name: string, added: number) => {
    const n = edge(added);
    return bothRise
      ? `${name}는 적어도 ${minus(60, added)}초이다. 이때 ${plus(n, added)}초이고 ${minus(n, 1)}초에서는 ${plus(n - 1, added)}초뿐이다.`
      : `${name}는 많아야 ${minus(59, added)}초이다. 이때 ${plus(n, added)}초이고 ${plus(n, 1)}초에서는 ${plus(n + 1, added)}초가 된다.`;
  };
  const adjust = bothRise ? plus : minus;
  const choices = range(0, slack)
    .map((i) => {
      const j = slack - i;
      const left = bothRise ? a + i : a - i,
        right = bothRise ? b + j : b - j;
      const today = `${plus(left, extraM)}초, ${plus(right, extraD)}초`;
      const check = bothRise
        ? `${today}에서 1분씩 올리면 ${minus(left + extraM, 60)}초, ${minus(right + extraD, 60)}초가 남는다.`
        : `${today}로 둘 다 60초보다 적다.`;
      return {
        left,
        key: tuple([left, right]),
        proof: `민서 몫이 ${i}초이면 다온이 몫은 ${minus(slack, i)}초이다. 어제는 ${adjust(a, i)}초, ${adjust(b, j)}초로 합이 ${plus(left, right)}초이다. 오늘은 ${check}`,
      };
    })
    .sort((x, y) => x.left - y.left);
  const answer = choices.map((t) => t.key).join(", ");
  const changed = bothRise ? "각각 1씩 커졌습니다" : "둘 다 그대로였습니다";
  const edgeWord = bothRise ? "가장 작은" : "가장 큰";
  return {
    parameters: {
      minseo,
      daon,
      totalMinutes,
      totalSeconds,
      extraM,
      extraD,
      bothRise,
    },
    branch: bothRise
      ? "오늘 두 사람에게서 따로 올림"
      : "어제 두 시간을 합할 때만 올림",
    content: `책을 읽은 시간은 모두 초 단위로 딱 떨어집니다. 어제 민서는 ${minseo}분 몇 초, 다온이는 ${daon}분 몇 초 동안 책을 읽었습니다. 두 기록의 합은 ${totalMinutes}분 ${totalSeconds}초였습니다. 오늘은 어제보다 민서가 ${extraM}초, 다온이가 ${extraD}초 더 읽었고, 분을 나타내는 수는 어제와 비교해 ${changed}. 어제 기록의 초 부분을 민서, 다온 순서로 짝지어 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      `초 부분은 각각 0부터 59까지이다. 합은 많아야 ${plus(59, 59)}초로 ${plus(60, 60)}초보다 적어 60초를 1분으로 바꾸는 일은 많아야 한 번이다.`,
      `어제 분끼리 더하면 ${plus(minseo, daon)}분이다. ${carried ? `기록된 합의 분 부분보다 ${minus(totalMinutes, minutes)}분 적으므로 초끼리 더해 1분을 올렸다. 두 초 부분의 합은 ${plus(60, totalSeconds)}초이다.` : `기록된 합도 분 부분이 ${totalMinutes}이므로 올린 분이 없다. 두 초 부분의 합은 ${totalSeconds}초이다.`}`,
      `오늘 더 읽은 초를 어제의 초 부분에 더한다. 분 부분이 ${bothRise ? "각각 1씩 커졌으므로 둘 다 60초를 채워야 한다" : "그대로이므로 둘 다 59초를 넘지 않아야 한다"}. 이에 맞는 어제의 ${edgeWord} 초 부분을 찾는다.`,
      boundary("민서", extraM),
      boundary("다온이", extraD),
      `두 수의 합은 ${plus(a, b)}초이다. ${seconds}초에 맞추려면 ${bothRise ? minus(seconds, a + b) : minus(a + b, seconds)}초를 ${direction} 잡아야 한다. 둘 다 ${edgeWord} 수에서 시작하므로 이 ${slack}초를 나누어 민서, 다온 순으로 각각 ${bothRise ? "더한다" : "뺀다"}.`,
      ...choices.map((t) => t.proof),
      `민서 몫을 0초부터 ${slack}초까지 모두 살폈다. 오늘 분 부분은 ${bothRise ? plus(minseo, 1) : minseo}분, ${bothRise ? plus(daon, 1) : daon}분이다. 어제는 ${carried ? `${seconds}초에서 1분을 올리면 ${minus(seconds, 60)}초가 남아 ${plus(minutes, 1)}분 ${totalSeconds}초` : `${seconds}초가 60초보다 적어 ${minutes}분 ${seconds}초`}로 합도 맞다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `어제 두 기록의 분 부분을 합친 ${minutes}분을 기록과 비교해 두 초 부분을 더한 값이 ${seconds}초임을 보인다.`,
        `어제 두 기록의 분 부분만 더하면 ${minutes}분임을 구한다.`,
        `두 초 부분의 합이 ${totalSeconds}초일 때와 ${totalSeconds + 60}초일 때를 따로 더해 ${totalMinutes}분에 맞는 경우만 남긴다.`,
        carried
          ? `1분으로 올린 60초를 빼놓고 두 초 부분의 합을 ${totalSeconds}초로 정한다.`
          : `오늘 생긴 올림을 어제 합에도 적용하여 ${totalSeconds + 60}초를 두 초 부분의 합으로 정한다.`,
      ),
      mark(
        `오늘 더한 시간으로 어제 가능한 ${edgeWord} 초 부분 ${a}와 ${b}를 각각 찾고 그 밖의 수를 제외한다.`,
        `민서의 ${extraM}초를 이용하여 어제 초 부분의 끝 ${a}를 구한다.`,
        `각 사람의 어제 초 부분을 0부터 59까지 차례로 바꾸며 ${extraM}초 또는 ${extraD}초를 더해 분 부분이 어떻게 바뀌는지 적는다.`,
        `두 사람의 오늘 기록을 먼저 더하고 합친 시간에서만 분이 바뀌는지 본다.`,
      ),
      mark(
        `${slack}초를 나누는 ${choices.length}가지가 모두 가능하고 두 날의 기록에 맞음을 보인다.`,
        `${choices[0].key}가 어제 합과 오늘 분 부분의 조건에 맞음을 확인한다.`,
        `민서의 초 부분을 하나씩 정하고 합이 ${seconds}초가 되도록 다온이의 수를 찾아 두 사람의 오늘 기록을 따로 확인한다.`,
        `${slack}초를 모두 한 사람이 ${direction} 잡아도 되는데 이를 제외한다.`,
      ),
    ],
  };
}
export const reading = measure({
  id: "reasoning-g3-measure-reading",
  section: addition,
  difficulty: "심화상",
  title: "이틀 동안 책을 읽은 기록",
  insight:
    "어제는 시간을 합쳤을 때, 오늘은 두 사람의 시간에 따로 더할 때 분이 바뀌는지 살핀다. 각자 가능한 끝에서 두 사람이 함께 채울 수 있는 초를 찾아야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [a, b, c, s, p, q, kind] = read(
      content,
      figure,
      /^책을 읽은 시간은 모두 초 단위로 딱 떨어집니다\. 어제 민서는 \$([1-9])\$분 몇 초, 다온이는 \$([1-9])\$분 몇 초 동안 책을 읽었습니다\. 두 기록의 합은 \$([1-9]\d?)\$분 \$([0-9]|[1-5]\d)\$초였습니다\. 오늘은 어제보다 민서가 \$([1-9]|[1-5]\d)\$초, 다온이가 \$([1-9]|[1-5]\d)\$초 더 읽었고, 분을 나타내는 수는 어제와 비교해 (각각 \$1\$씩 커졌습니다|둘 다 그대로였습니다)\. 어제 기록의 초 부분을 민서, 다온 순서로 짝지어 모두 구하고, 까닭을 써 보세요\.$/,
    );
    const increase = Number(kind.startsWith("각각"));
    const pairs: string[] = [];
    for (let left = 0; left < 60; left++)
      for (let right = 0; right < 60; right++) {
        const yesterdayA = 60 * Number(a) + left,
          yesterdayB = 60 * Number(b) + right;
        if (yesterdayA + yesterdayB !== 60 * Number(c) + Number(s)) continue;
        const nowA = Math.floor((yesterdayA + Number(p)) / 60);
        const nowB = Math.floor((yesterdayB + Number(q)) / 60);
        if (nowA === Number(a) + increase && nowB === Number(b) + increase)
          pairs.push(tuple([left, right]));
      }
    if (!pairs.length) throw Error("두 날의 독서 기록을 확인하세요.");
    return pairs.join(", ");
  },
});
