import type { ReasoningCase } from "../types";
import { addition, duration, mark, measure, minus, plus, read } from "./common";

// Each duration is stored in seconds, before scheduling either child.
type Jobs = readonly [
  yunaPrint: number,
  yunaPaint: number,
  siuPrint: number,
  siuPaint: number,
];
const jobs: readonly Jobs[] = [
  [95, 254, 109, 89],
  [113, 97, 94, 218],
  [82, 201, 105, 96],
  [109, 107, 93, 216],
  [92, 183, 101, 143],
  [111, 154, 96, 192],
  [88, 141, 103, 165],
  [99, 188, 107, 123],
  [106, 248, 98, 93],
  [87, 101, 114, 235],
  [105, 199, 92, 107],
  [106, 99, 112, 205],
  [121, 192, 119, 164],
  [113, 208, 112, 131],
  [124, 136, 119, 207],
  [115, 159, 87, 204],
];
function sum(a: number, b: number) {
  const x = a % 60,
    y = b % 60;
  const u = Math.floor(a / 60),
    v = Math.floor(b / 60);
  const carry =
    x + y >= 60
      ? ` ${x + y}초에서 60초를 1분으로 바꾸면 ${minus(x + y, 60)}초가 남고 분은 ${plus(u + v, 1)}분이 된다.`
      : "";
  return `${duration(a)}와 ${duration(b)}를 더한다. 초끼리 더하면 ${plus(x, y)}초이고 분끼리 더하면 ${plus(u, v)}분이다.${carry} 따라서 ${duration(a + b)}이다.`;
}
const result = (yuna: number, siu: number) =>
  `유나가 먼저일 때 ${duration(yuna)}, 시우가 먼저일 때 ${duration(siu)}`;

function make([yunaPrint, yunaPaint, siuPrint, siuPaint]: Jobs): ReasoningCase {
  const printed = yunaPrint + siuPrint;
  const schedule = (
    first: string,
    second: string,
    start: number,
    paint: number,
    other: number,
  ) => {
    const a = start + paint,
      b = printed + other;
    const end = Math.max(a, b);
    const reason =
      a === b
        ? `둘 다 ${duration(a)}에 끝나므로 이때 두 장이 한꺼번에 완성된다.`
        : `${duration(Math.min(a, b))}에는 ${a < b ? first : second}의 그림만 끝나고 ${a < b ? second : first}의 그림은 색칠이 남아 있다. 두 장이 모두 완성되려면 ${duration(end)}가 걸린다.`;
    return {
      a,
      b,
      end,
      steps: [
        `${first}가 먼저 인쇄하면 ${first}는 ${duration(start)} 뒤부터 색칠한다. ${first}의 그림이 완성될 때까지 걸리는 시간은 인쇄 시간과 색칠 시간의 합이다. ${sum(start, paint)}`,
        `${second}는 두 장을 다 인쇄한 뒤부터 색칠한다. ${second}의 그림이 완성될 때까지 걸리는 시간은 ${duration(printed)}에 색칠 시간을 더한 값이다. ${sum(printed, other)} ${reason}`,
      ],
    };
  };
  const left = schedule("유나", "시우", yunaPrint, yunaPaint, siuPaint);
  const right = schedule("시우", "유나", siuPrint, siuPaint, yunaPaint);
  const answer = result(left.end, right.end);
  const same = left.a === left.b || right.a === right.b;
  const firstSlower = left.a > left.b || right.a > right.b;
  const last = left.a > left.b ? "유나" : right.a > right.b ? "시우" : "";
  return {
    parameters: { yunaPrint, yunaPaint, siuPrint, siuPaint },
    branch: same
      ? "한 순서에서 동시에 완성"
      : firstSlower
        ? "먼저 인쇄해도 나중에 완성"
        : "두 순서 모두 나중에 인쇄한 쪽이 늦음",
    content: `유나와 시우가 프린터 한 대로 한 장씩 쉬지 않고 차례로 인쇄합니다. 자기 그림이 나오면 바로 각자 색칠합니다. 인쇄와 색칠에 유나는 각각 ${duration(yunaPrint)}, ${duration(yunaPaint)}, 시우는 각각 ${duration(siuPrint)}, ${duration(siuPaint)}가 걸립니다. 누가 먼저 인쇄하느냐에 따라 처음부터 두 그림이 모두 완성될 때까지 걸리는 시간을 각각 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "먼저 인쇄한 아이가 색칠하는 동안 다른 아이도 인쇄와 색칠을 할 수 있다. 네 시간을 모두 더하면 함께 작업한 시간이 두 번 들어간다. 처음 인쇄를 시작한 때부터 두 그림이 각각 언제 완성되는지 구하고 더 오래 걸리는 쪽을 찾는다.",
      `프린터는 한 대이므로 순서에 관계없이 두 그림의 인쇄가 모두 끝날 때까지 걸리는 시간은 같다. ${sum(yunaPrint, siuPrint)}`,
      ...left.steps,
      ...right.steps,
      `어느 순서에서도 두 번째 인쇄는 첫 번째 인쇄가 끝나자마자 시작하여 ${duration(printed)}에 끝난다. ${same ? `${left.a === left.b ? "유나" : "시우"}가 먼저일 때 두 그림의 완성 시간이 같아 어느 쪽도 더 기다리지 않는다.` : firstSlower ? `${last}가 먼저 인쇄해도 색칠하는 동안 다른 아이가 인쇄와 색칠을 모두 끝낼 수 있으므로 먼저 인쇄한 그림이 나중에 완성될 수 있다.` : "두 순서 모두 두 번째 그림이 완성될 때 첫 번째 그림은 이미 완성되어 있다."} 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `인쇄는 겹치지 않아 두 번의 인쇄 시간을 더하고 초를 분으로 올려 ${duration(printed)}를 구한다.`,
        `두 인쇄 시간에서 초끼리 더해 ${(yunaPrint % 60) + (siuPrint % 60)}초를 얻는다.`,
        `두 사람의 인쇄 시간을 모두 초로 바꾸어 더한 ${printed}초에서 60초씩 묶어 분으로 바꾼다.`,
        `한 대에서 두 그림을 한꺼번에 인쇄한다고 보고 두 시간 중 긴 ${duration(Math.max(yunaPrint, siuPrint))}만 쓴다.`,
      ),
      mark(
        `유나가 먼저이면 ${duration(left.a)}와 ${duration(left.b)}를 비교하여 ${duration(left.end)}를 정한다.`,
        `유나가 먼저일 때 유나가 그린 그림이 ${duration(left.a)} 만에 완성됨을 구한다.`,
        `유나의 인쇄가 끝난 때를 기준으로 유나의 색칠 시간과 시우의 인쇄 및 색칠 시간의 합을 비교한 뒤 ${duration(yunaPrint)}를 보탠다.`,
        `유나의 색칠까지 마친 뒤에야 시우가 인쇄한다고 보아 ${duration(yunaPaint)}를 두 그림에 모두 넣는다.`,
      ),
      mark(
        `시우가 먼저이면 ${duration(right.a)}와 ${duration(right.b)}를 비교하여 ${duration(right.end)}를 정한다.`,
        `시우가 먼저일 때 유나의 색칠이 ${duration(printed)} 뒤 시작된다고 밝힌다.`,
        `시우의 인쇄가 끝나고 두 사람이 각각 할 일을 시간 띠로 나타내어 더 긴 쪽의 끝 ${duration(right.end)}를 찾는다.`,
        `시우가 색칠을 시작하는 때를 ${duration(siuPrint)} 뒤가 아니라 ${duration(printed)} 뒤로 놓는다.`,
      ),
    ],
  };
}
const period = String.raw`\$([1-9])\$분 \$([0-9]|[1-5]\d)\$초`;
export const printing = measure({
  id: "reasoning-g3-measure-printing",
  section: addition,
  difficulty: "심화중",
  title: "미술 전시회에 낼 두 그림",
  insight:
    "인쇄하는 시간은 이어지지만 먼저 인쇄한 아이의 색칠은 다른 아이의 작업과 겹친다. 두 그림이 모두 끝나는 때를 인쇄 순서마다 따로 찾아야 한다.",
  cases: jobs.map(make),
  solve(content, figure) {
    const [a, x, b, y, c, z, d, w] = read(
      content,
      figure,
      new RegExp(
        String.raw`^유나와 시우가 프린터 한 대로 한 장씩 쉬지 않고 차례로 인쇄합니다\. 자기 그림이 나오면 바로 각자 색칠합니다\. 인쇄와 색칠에 유나는 각각 ${period}, ${period}, 시우는 각각 ${period}, ${period}가 걸립니다\. 누가 먼저 인쇄하느냐에 따라 처음부터 두 그림이 모두 완성될 때까지 걸리는 시간을 각각 구하고, 까닭을 써 보세요\.$`,
      ),
    ).map(Number);
    // Advance the printer and each painter one second at a time. A child
    // whose page has just emerged may paint only in the next second.
    function finish(first: number) {
      const queue = [first, 1 - first];
      const ink = [60 * a + x, 60 * c + z],
        paint = [60 * b + y, 60 * d + w];
      let elapsed = 0;
      while (paint[0] || paint[1]) {
        for (const child of [0, 1])
          if (!ink[child] && paint[child]) paint[child]--;
        if (queue.length) {
          const child = queue[0];
          ink[child]--;
          if (ink[child] === 0) queue.shift();
        }
        elapsed++;
      }
      return elapsed;
    }
    return result(finish(0), finish(1));
  },
});
