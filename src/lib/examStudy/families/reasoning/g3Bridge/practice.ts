import type { ReasoningCase } from "../types";
import { bridge, mark, minus, plus, read, times } from "./common";

type Session = readonly [
  fromMinute: number,
  fromSecond: number,
  toMinute: number,
  toSecond: number,
];
type Given = readonly [
  ribbonTime: Session,
  ballTime: Session,
  ribbon: number,
  ball: number,
  rest: number,
];
// Each exercise fits several times on its own. The question is how much
// of the required rest can be placed between the two different exercises.
const givens: readonly Given[] = [
  [[28, 54, 30, 51], [31, 6, 33, 5], 33, 39, 36],
  [[27, 59, 30, 40], [30, 48, 33, 7], 26, 20, 34],
  [[17, 21, 19, 11], [19, 20, 21, 45], 34, 29, 28],
  [[34, 51, 36, 56], [37, 3, 41, 2], 21, 35, 27],
  [[39, 37, 41, 16], [41, 22, 45, 3], 33, 39, 21],
  [[25, 58, 30, 7], [30, 15, 31, 38], 35, 25, 30],
  [[38, 59, 42, 48], [43, 7, 44, 49], 45, 30, 40],
  [[37, 34, 42, 4], [42, 17, 46, 3], 40, 45, 35],
  [[26, 35, 29, 3], [29, 17, 31, 41], 20, 24, 35],
  [[9, 54, 13, 56], [14, 9, 18, 2], 39, 34, 28],
  [[32, 25, 35, 22], [35, 30, 39, 4], 41, 32, 26],
  [[26, 59, 29, 9], [29, 25, 31, 33], 36, 41, 38],
  [[15, 14, 18, 56], [19, 12, 21, 10], 24, 33, 39],
  [[26, 45, 28, 35], [28, 43, 31, 9], 34, 24, 31],
  [[8, 23, 12, 3], [12, 12, 14, 24], 29, 23, 30],
  [[18, 30, 19, 59], [20, 13, 24, 1], 25, 30, 31],
];
const hours = ([m, s, end, last]: Session) =>
  `오전 9시 ${m}분 ${s}초부터 오전 9시 ${end}분 ${last}초까지`;
function elapsed([start, first, end, last]: Session) {
  const borrow = last < first;
  const minutes = end - Number(borrow);
  const seconds = last + (borrow ? 60 : 0);
  const m = minutes - start,
    s = seconds - first;
  const take = borrow
    ? `${last}초에서 ${first}초를 뺄 수 없으므로 1분을 60초로 바꾸면 ${minus(end, 1)}분 ${plus(last, 60)}초이다. `
    : "";
  const convert =
    m > 0
      ? ` ${m}분은 ${times(60, m)}초이므로 모두 ${plus(60 * m, s)}초이다.`
      : "";
  return {
    total: m * 60 + s,
    work: `${end}분 ${last}초에서 ${start}분 ${first}초를 뺀다. ${take}차는 ${minus(minutes, start)}분 ${minus(seconds, first)}초이다.${convert}`,
  };
}

function block(name: string, seconds: number, length: number, rest: number) {
  const more = length + rest;
  const additions: string[] = [];
  let used = length;
  while (used + more <= seconds) {
    additions.push(plus(used, more));
    used += more;
  }
  const count = 1 + additions.length;
  const extra = seconds - used;
  return {
    count,
    used,
    extra,
    proof: `${name} 연기는 처음에 ${length}초, 한 번 늘릴 때마다 휴식과 연기를 합해 ${plus(rest, length)}초씩 더 걸린다. 차례로 더하면 ${additions.join("초, ")}초로 ${count}번까지 들어간다. ${minus(seconds, used)}초가 남지만 한 번 더 하면 ${plus(used, more)}초로 ${seconds}초를 넘는다. 따라서 많아야 ${count}번이다.`,
  };
}
const pairing = (left: number, right: number) =>
  `(리본 $${left}$번, 공 $${right}$번)`;
const totalAnswer = (total: number, ways: string[]) =>
  `총 $${total}$번, ${ways.join(" 또는 ")}`;
const between = (a: number, b: number, c: number) =>
  `$${a}+${b}+${c}=${a + b + c}$`;

function make([
  ribbonTime,
  ballTime,
  ribbon,
  ball,
  rest,
]: Given): ReasoningCase {
  const left = elapsed(ribbonTime),
    right = elapsed(ballTime);
  const pause = elapsed([
    ribbonTime[2],
    ribbonTime[3],
    ballTime[0],
    ballTime[1],
  ]);
  const a = block("리본", left.total, ribbon, rest);
  const b = block("공", right.total, ball, rest);
  const gap = a.extra + pause.total + b.extra;
  const short = gap < rest;
  const full = a.count + b.count;
  const total = full - Number(short);
  const answer = totalAnswer(
    total,
    short
      ? [pairing(a.count - 1, b.count), pairing(a.count, b.count - 1)]
      : [pairing(a.count, b.count)],
  );
  const confirm = (x: number, y: number) =>
    `리본은 ${plus(x, left.total - x)}초, 공은 ${plus(right.total - y, y)}초로 주어진 시간에 꼭 맞는다.`;
  const reduce = (removeRibbon: boolean) => {
    const name = removeRibbon ? "리본" : "공";
    const change = removeRibbon ? a : b;
    const time = removeRibbon ? left : right;
    const duration = removeRibbon ? ribbon : ball;
    const used = change.used - rest - duration;
    const x = removeRibbon ? used : a.used,
      y = removeRibbon ? b.used : used;
    const p = removeRibbon ? a.count - 1 : a.count,
      q = removeRibbon ? b.count : b.count - 1;
    return `${removeRibbon ? "마지막 리본 연기와 그 바로 앞" : "첫 공 연기와 그 바로 뒤"}의 휴식을 뺀다. ${name}에 쓰는 시간은 $${change.used}-${duration}-${rest}=${used}$초이고 ${minus(time.total, used)}초가 남는다. 두 연기 사이에 쉴 수 있는 시간은 ${between(left.total - x, pause.total, right.total - y)}초로 ${rest}초보다 길다. ${confirm(x, y)} 따라서 리본 ${p}번과 공 ${q}번으로 ${plus(p, q)}번을 채울 수 있다.`;
  };
  return {
    parameters: { ribbonTime, ballTime, ribbon, ball, rest },
    branch: short
      ? "한 번을 어느 쪽에서든 줄임"
      : gap === rest
        ? "쉬는 시간이 꼭 맞음"
        : "더 쉬어도 두 연기 모두 가능",
    content: `민아는 리듬 체조를 연습합니다. 리본은 ${hours(ribbonTime)}, 공은 ${hours(ballTime)}만 쓸 수 있습니다. 리본 연기는 한 번에 ${ribbon}초, 공 연기는 한 번에 ${ball}초가 걸리며 한 번 시작하면 중간에 멈출 수 없습니다. 한 번 끝나면 다음 연기를 시작하기 전에 적어도 ${rest}초 쉬어야 합니다. 두 연기를 합해 가장 많이 할 수 있는 횟수와 그때 가능한 리본과 공의 연습 횟수를 짝지어 모두 구하고, 그 까닭을 써 보세요.`,
    answer,
    steps: [
      `리본과 공을 쓸 수 있는 때가 다르므로 먼저 각각 몇 번까지 할 수 있는지 따진다. 마지막 리본 연기와 첫 공 연기 사이에도 ${rest}초를 쉴 수 있어야 두 횟수를 그대로 더할 수 있다.`,
      `모두 오전 9시와 10시 사이이므로 뒤의 시각에서 앞의 시각을 뺄 때 분과 초만 살핀다. 리본을 쓸 수 있는 시간을 구하려면 ${left.work}`,
      `공을 쓸 수 있는 시간을 구하려면 ${right.work}`,
      `리본을 쓸 수 있는 시간이 끝나고 공을 쓸 수 있는 시간이 시작되기까지의 차이도 구한다. ${pause.work}`,
      `한 가지 연기를 이어서 할 때에는 연기와 연기 사이에만 ${rest}초씩 쉬면 된다. 마지막 연기 뒤에 남는 시간은 따로 두어 두 종류의 연기를 이을 때 쓸 수 있다.`,
      a.proof,
      b.proof,
      `리본은 쓸 수 있게 되자마자 연기를 시작하고 공은 쓸 수 있는 마지막 시각에 맞추어 연기를 끝낸다. 같은 연기 사이에 딱 ${rest}초씩만 쉬면 리본 뒤에 ${a.extra}초, 공 앞에 ${b.extra}초가 남는다. 리본을 더 일찍 끝내거나 공을 더 늦게 시작할 수 없으므로 두 연기 사이에는 길어도 ${between(a.extra, pause.total, b.extra)}초를 쉴 수 있다.`,
      ...(short
        ? [
            `필요한 휴식보다 ${minus(rest, gap)}초가 모자라므로 ${plus(a.count, b.count)}번은 안 된다. 한 번 줄인 ${minus(full, 1)}번이 되려면 리본이나 공 중 한쪽만 한 번 줄여야 한다. 한쪽을 더 줄이면 다른 쪽에서 할 수 있는 가장 많은 횟수를 넘겨야 하기 때문이다.`,
            reduce(true),
            reduce(false),
          ]
        : [
            `${gap === rest ? `필요한 ${rest}초가 딱 맞는다` : `필요한 ${rest}초보다 ${minus(gap, rest)}초를 더 쉴 수 있다`}. ${confirm(a.used, b.used)} 리본 ${a.count}번과 공 ${b.count}번을 합해 ${plus(a.count, b.count)}번을 할 수 있다. 한쪽을 한 번이라도 줄이면 다른 쪽에서 더 할 수 없으므로 이 짝뿐이다.`,
          ]),
      `따라서 가장 많이 할 수 있는 횟수와 그때의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `1분을 60초로 바꾸어 내려 뺀 뒤 리본 ${left.total}초와 공 ${right.total}초, 두 시간 사이 ${pause.total}초를 구한다.`,
        `리본을 쓸 수 있는 두 시각의 차가 ${left.total}초임을 구한다.`,
        `시작 시각에서 다음 분이 될 때까지 남은 초, 그 뒤 지나는 분과 초를 이어 세어 세 구간의 길이를 확인한다.`,
        `1분을 100초로 보고 초가 모자란 뺄셈에 100을 더한다.`,
      ),
      mark(
        `각 연기 사이에만 ${rest}초씩 쉬면서 리본은 ${a.count}번, 공은 ${b.count}번까지 들어가고 한 번 더 할 시간은 부족함을 보인다.`,
        `리본 ${a.count}번 사이에 ${a.count - 1}번 쉬어야 함을 보인다.`,
        `리본 ${a.count}번 사이에 ${a.count - 1}번, 공 ${b.count}번 사이에 ${b.count - 1}번 쉰다. 연기와 휴식에 든 시간을 각각 곱해 합하고 한 번 더 할 때도 같은 방법으로 비교한다.`,
        `마지막 연기 뒤에도 ${rest}초를 꼭 같은 시간 안에서 쉬어야 한다고 생각한다.`,
      ),
      mark(
        `리본을 앞에, 공을 뒤에 붙여 그 사이 가장 긴 휴식이 ${gap}초임을 보이고 ${rest}초와 비교한다.`,
        `리본 뒤에 남는 ${a.extra}초도 두 연기 사이에 쉴 수 있다고 설명한다.`,
        `리본 연기를 가장 일찍 마치고 ${rest}초를 쉰 시각과 공을 가장 늦게 시작할 수 있는 시각을 직접 비교한다.`,
        `두 연기 사이에는 두 시간표가 비는 ${pause.total}초만 쉴 수 있다고 본다.`,
      ),
      mark(
        short
          ? `한쪽 연기를 한 번만 줄인 두 짝에서 모두 휴식이 ${rest}초보다 길고 다른 짝으로는 ${total}번을 채울 수 없음을 보인다.`
          : `두 연기를 각각 가장 많이 하는 짝으로 ${total}번이 가능하고 한쪽을 줄이면 다른 쪽을 늘릴 수 없음을 보인다.`,
        short
          ? `리본을 한 번 줄인 경우 ${gap + rest + ribbon}초를 쉴 수 있음을 확인한다.`
          : `리본 ${a.count}번과 공 ${b.count}번으로 ${total}번이 되는 시간표를 하나 보인다.`,
        `리본 횟수를 0번부터 ${a.count}번까지 바꿔 가며 매번 공을 몇 번까지 할 수 있는지 구해 합이 가장 큰 짝을 모두 남긴다.`,
        short
          ? `긴 연기를 한 번 빼는 짝만 남기고 짧은 연기를 한 번 빼도 ${total}번을 채울 수 있음을 놓친다.`
          : `한 연기의 시간을 다른 연기에 옮겨 쓸 수 있다고 생각하여 ${total}번이 되는 짝을 더 만든다.`,
      ),
    ],
  };
}

const clock = String.raw`오전 \$9\$시 \$([1-5]?\d)\$분 \$([1-5]?\d)\$초`;
const period = `${clock}부터 ${clock}까지`;
export const practice = bridge({
  id: "reasoning-g3-bridge-practice",
  section: "1-5-6 시간의 뺄셈",
  title: "두 연기 사이의 휴식까지 따진 연습 횟수",
  difficulty: "심화상",
  insight:
    "리본과 공에 주어진 시간에서 각각 가능한 연습 횟수를 구한 뒤 리본은 앞에, 공은 뒤에 모아 쉬는 시간을 가장 길게 만든다. 그래도 모자라면 어느 연기를 줄여야 하는지 모두 따진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [m1, s1, m2, s2, m3, s3, m4, s4, ribbon, ball, rest] = read(
      content,
      figure,
      new RegExp(
        String.raw`^민아는 리듬 체조를 연습합니다\. 리본은 ${period}, 공은 ${period}만 쓸 수 있습니다\. 리본 연기는 한 번에 \$([1-9]\d?)\$초, 공 연기는 한 번에 \$([1-9]\d?)\$초가 걸리며 한 번 시작하면 중간에 멈출 수 없습니다\. 한 번 끝나면 다음 연기를 시작하기 전에 적어도 \$([1-9]\d?)\$초 쉬어야 합니다\. 두 연기를 합해 가장 많이 할 수 있는 횟수와 그때 가능한 리본과 공의 연습 횟수를 짝지어 모두 구하고, 그 까닭을 써 보세요\.$`,
      ),
    ).map(Number);
    const start = 60 * m1 + s1,
      change = 60 * m2 + s2,
      resume = 60 * m3 + s3,
      finish = 60 * m4 + s4;
    if (start >= change || change > resume || resume >= finish)
      throw new Error("연습 시각을 확인하세요.");
    // Enumerate each attainable number of ribbon performances. Their
    // earliest finish always leaves the most room to add ball performances.
    let best = 0;
    const choices: string[] = [];
    let ready = start;
    for (let i = 0; ; i++) {
      let next = Math.max(ready, resume);
      let j = 0;
      while (next + ball <= finish) {
        j++;
        next += ball + rest;
      }
      if (i + j > best) {
        best = i + j;
        choices.length = 0;
      }
      if (i + j === best) choices.push(pairing(i, j));
      if (ready + ribbon > change) break;
      ready += ribbon + rest;
    }
    if (!best) throw new Error("연기할 시간이 없습니다.");
    return totalAnswer(best, choices);
  },
});
