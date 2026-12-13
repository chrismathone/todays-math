import type { ReasoningCase } from "../types";
import {
  mark,
  medium,
  rates,
  ratio,
  read,
  requireData,
  tuples,
} from "./common";

const logs = [
  [2, 9, 3, 3, 1, 1, 0, 3],
  [4, 6, 4, 1, 1, 1, 1, 2],
  [9, 4, 7, 1, 1, 1, 2, 2],
  [3, 10, 5, 1, 1, 1, 3, 3],
  [3, 6, 6, 2, 1, 2, 0, 2],
  [5, 4, 7, 7, 1, 2, 1, 4],
  [6, 2, 6, 2, 1, 2, 2, 1],
  [4, 2, 2, 5, 1, 2, 3, 3],
  [6, 2, 4, 2, 2, 3, 0, 2],
  [4, 6, 5, 7, 2, 3, 1, 3],
  [8, 4, 3, 6, 2, 3, 2, 2],
  [8, 2, 4, 6, 2, 3, 3, 2],
] as const;
const intro =
  "민서와 준호는 각자 일정한 속도로 일하며 함께 일하면 두 사람의 작업량이 더해진다";
const whole =
  "모든 일은 한 건의 양이 같고 각자 혼자 한 건을 끝내는 데 걸리는 일수는 자연수이다";
const amount = [
  "한 건을 끝냈다",
  "한 건의 절반을 마쳤다",
  "한 건의 $\\frac{2}{3}$를 마쳤다",
] as const;
const shifts = ["민서만", "준호만", "두 사람이 함께"] as const;
const ask =
  "가능한 (민서 혼자 걸리는 일수, 준호 혼자 걸리는 일수, 새 일의 총 소요 일수)를 모두 구하고 이유를 설명하시오";
function make([
  a,
  b,
  h,
  k,
  p,
  q,
  mode,
  t,
]: (typeof logs)[number]): ReasoningCase {
  const m = (a * q) / p,
    n = (b * q) / p;
  const person = mode % 2,
    alone = mode < 2;
  const before = shifts[alone ? person : 2],
    after = shifts[alone ? 2 : person];
  const valid: number[][] = [];
  const workers: string[] = [];
  const alternatives = [0, 1].flatMap((i) => {
    const A = h + (i === 0 ? k : 0),
      B = h + (i === 1 ? k : 0);
    const den = m * B - n * A,
      u = B - n,
      v = m - A;
    const lines = [
      `${shifts[i]} 추가로 일했다면 $${A}x+${B}y=1$이다. 첫 기록의 식을 $${B}$배 한 뒤 여기서 둘째 기록의 식을 $${n}$배 한 것을 빼면 $${den}x=${B}-${n}=${u}$이다.`,
      `따라서 $x=${ratio(u, den)}$이고 $y=(1-${m}x)\\div ${n}=${ratio(v, den)}$이다.`,
    ];
    if (u / den <= 0 || v / den <= 0)
      return [
        ...lines,
        "혼자서도 일을 끝낼 수 있어야 하므로 하루 작업량이 양수가 아닌 이 경우는 불가능하다.",
      ];
    const x = den / u,
      y = den / v;
    if (!Number.isInteger(x) || !Number.isInteger(y))
      return [
        ...lines,
        `혼자 걸리는 일수는 각각 $${ratio(den, u)}$일, $${ratio(den, v)}$일이다. 두 일수가 모두 자연수여야 하므로 제외한다.`,
      ];
    const unit = x * y;
    const single = person === 0 ? y : x;
    const start = alone ? single : x + y,
      end = alone ? x + y : single;
    const remaining = unit - t * start,
      total = t + remaining / end;
    valid.push([x, y, total]);
    workers.push(shifts[i]);
    return [
      ...lines,
      `한 건을 하루 작업량으로 나누면 혼자 걸리는 일수는 각각 $${x}$일, $${y}$일로 모두 자연수이다. 실제로 $${ratio(a, x)}+${ratio(b, y)}=${ratio(p, q)}$, $${ratio(A, x)}+${ratio(B, y)}=1$이다.`,
      `한 건을 $${x}\\times ${y}=${unit}$등분하면 민서는 하루에 $${y}$칸, 준호는 $${x}$칸을 처리한다. 새 일은 처음 $${t}$일 뒤 $${unit}-${t}\\times ${start}=${remaining}$칸이 남는다.`,
      `이후 하루에 $${end}$칸씩 처리하므로 총 $${t}+${remaining}\\div ${end}=${total}$일이 걸린다.`,
    ];
  });
  const [x, y, z] = valid[0],
    answer = tuples(valid);
  return {
    parameters: { a, b, h, k, p, q, mode, t },
    branch: valid.length === 2 ? "두 사람 모두 가능" : workers[0] + " 가능",
    content: `${intro}. ${whole}. 첫 기록에서는 민서가 혼자 $${a}$일, 이어서 준호가 혼자 $${b}$일 동안 일하여 ${amount[p === 2 ? 2 : q - 1]}. 둘째 기록에서는 둘이 함께 $${h}$일 동안 일하고 이어서 둘 중 한 사람만 $${k}$일 더 일해 한 건을 끝냈다. 새 일 한 건은 처음 $${t}$일 동안 ${before} 일하고 이어서 ${after} 끝까지 일한다. ${ask}.`,
    answer,
    steps: [
      `한 건의 양을 $1$로 놓고 민서, 준호의 하루 작업량을 각각 $x$, $y$라 한다. 첫 기록에서 $${a}x+${b}y=${ratio(p, q)}$이다.${q === 1 ? "" : ` 양변에 $${ratio(q, p)}$을 곱하면 $${m}x+${n}y=1$이다.`}`,
      `둘째 기록에서 한 사람은 $${h}$일, 다른 사람은 $${h}+${k}=${h + k}$일 일했다. 누가 더 일했는지에 따라 식이 달라진다.`,
      ...alternatives,
      `각 경우 가감법으로 하루 작업량이 하나씩 결정된다. 두 경우를 모두 검토했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫 기록을 $${m}x+${n}y=1$로 나타내고 둘째 기록에서 두 사람의 작업일 $${h}$일과 $${h + k}$일의 배치를 모두 고려했다.`,
        `첫 기록에서 $${a}x+${b}y=${ratio(p, q)}$를 세웠다.`,
        `혼자 걸리는 일수를 미지수로 정하고 $${a}$일과 $${b}$일의 양을 각각 걸리는 일수로 나누어 더했다.`,
        `함께 일한 $${h}$일을 두 사람이 절반씩 나누어 일한 것으로 보았다.`,
      ),
      mark(
        `두 배치를 모두 풀어 양수인 하루 작업량과 자연수인 단독 일수 조건으로 $${valid.length}$가지 경우를 남겼다.`,
        `혼자 $${x}$일과 $${y}$일이 걸리는 한 배치를 정확히 구했다.`,
        `민서가 혼자 $${x}$일 걸리는 경우 등 단독 일수 후보를 빠짐없이 찾고 각 기록의 합계로 확인했다.`,
        `민서의 하루 작업량 $${ratio(1, x)}$을 혼자 걸리는 일수로 보았다.`,
      ),
      mark(
        `처음 $${t}$일의 일을 빼고 나머지를 이후 작업량으로 나눠 각 경우의 총 소요 일수를 구했다.`,
        `단독 일수가 $${x}$일과 $${y}$일인 경우 처음 $${t}$일 뒤 남은 양을 구했다.`,
        `전체 일수를 새 미지수로 놓고 처음 $${t}$일과 나머지 기간의 작업량 합을 $1$로 두어 풀었다.`,
        `총 $${z}$일이 필요한 경우 뒤에 일한 $${z - t}$일만 답했다.`,
      ),
    ],
  };
}

export const workShifts = medium({
  id: "reasoning-m2-systems-work-shifts",
  section: rates,
  title: "이름이 빠진 작업 기록과 새 작업 일정",
  insight:
    "추가로 일한 사람이 누구인지에 따라 두 연립방정식이 생긴다. 각 해를 하루 작업량과 단독 작업 일수의 조건으로 검사한 뒤 새 일정에 적용해야 한다.",
  cases: logs.map(make),
  solve(content, figure) {
    const [, , [A, B, work], [H, K], [T, start, end]] = read(
      content,
      figure,
      intro,
      whole,
      /첫 기록에서는 민서가 혼자 \$([1-9]\d?)\$일, 이어서 준호가 혼자 \$([1-9]\d?)\$일 동안 일하여 (한 건을 끝냈다|한 건의 절반을 마쳤다|한 건의 \$\\frac\{2\}\{3\}\$를 마쳤다)/,
      /둘째 기록에서는 둘이 함께 \$([1-9]\d?)\$일 동안 일하고 이어서 둘 중 한 사람만 \$([1-9]\d?)\$일 더 일해 한 건을 끝냈다/,
      /새 일 한 건은 처음 \$([1-9]\d?)\$일 동안 (민서만|준호만|두 사람이 함께) 일하고 이어서 (민서만|준호만|두 사람이 함께) 끝까지 일한다/,
      ask,
    );
    const [a, b, h, k, t] = [A, B, H, K, T].map(Number);
    const [p, q] =
      work === amount[0] ? [1, 1] : work === amount[1] ? [1, 2] : [2, 3];
    requireData((start === shifts[2]) !== (end === shifts[2]));
    // Enumerate integer solo durations. y is strictly above bq/p, so
    // x = aq*y/(py-bq) is largest at the first such integer y.
    const minY = Math.floor((b * q) / p) + 1;
    const answers: number[][][] = [[], []];
    for (let x = 1; x * (p * minY - b * q) <= a * q * minY; x++) {
      if (p * x <= a * q) continue;
      const y = (b * q * x) / (p * x - a * q);
      if (!Number.isInteger(y) || y <= 0) continue;
      const scale = x * y,
        left = scale - h * (x + y);
      const pace = (who: string) =>
        who === shifts[0] ? y : who === shifts[1] ? x : x + y;
      const remaining = scale - t * pace(start);
      if (remaining <= 0) continue;
      const days = t + remaining / pace(end);
      if (left === k * y) answers[0].push([x, y, days]);
      if (left === k * x && x !== y) answers[1].push([x, y, days]);
    }
    requireData(answers.flat().length);
    return tuples(answers.flat());
  },
});
