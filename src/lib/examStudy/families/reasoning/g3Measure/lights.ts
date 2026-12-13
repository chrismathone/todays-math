import type { ReasoningCase } from "../types";
import {
  mark,
  measure,
  minus,
  duration,
  plus,
  read,
  seconds,
  times,
} from "./common";

type Log = readonly [
  start: number,
  blue: number,
  redFlashes: number,
  blueFlashes: number,
];
const logs: readonly Log[] = [
  [12, 35, 2, 2],
  [42, 28, 2, 2],
  [19, 48, 2, 3],
  [51, 36, 3, 2],
  [28, 56, 3, 3],
  [53, 17, 3, 3],
  [23, 30, 3, 4],
  [56, 21, 4, 3],
  [31, 44, 4, 4],
  [48, 25, 4, 4],
  [16, 53, 4, 5],
  [58, 9, 5, 4],
  [7, 32, 5, 5],
  [55, 37, 5, 5],
  [18, 41, 2, 3],
  [37, 12, 3, 2],
];
const result = (first: number, last: number) =>
  `가장 짧을 때 ${duration(first)}, 가장 길 때 ${duration(last)}`;
function convert(total: number) {
  const minutes = Math.floor(total / 60);
  return `${total}초에서 ${minutes}분에 해당하는 ${times(60, minutes)}초를 빼면 ${minus(total, 60 * minutes)}초가 남는다. 남은 시간이 60초보다 짧으므로 ${duration(total)}이다.`;
}

function make([start, blue, redFlashes, blueFlashes]: Log): ReasoningCase {
  const redFirst = 60 - start;
  const beforeBlue = start < blue;
  const blueFirst = beforeBlue ? blue - start : redFirst + blue;
  const events = (name: string, first: number, count: number) => {
    const passed = first + 60 * (count - 1);
    return {
      name,
      passed,
      next: passed + 60,
      work: `${name} 불이 처음 켜진 뒤 ${count}번째로 켜질 때까지 초침은 ${minus(count, 1)}바퀴를 더 돈다. 그 시간은 ${times(60, count - 1)}초이다. 따라서 ${plus(first, 60 * (count - 1))}초가 되면 ${count}번째 불이 켜지고, 다음에는 ${plus(passed, 60)}초가 될 때 켜진다.`,
    };
  };
  const red = events("빨간", redFirst, redFlashes),
    sky = events("파란", blueFirst, blueFlashes);
  const [earlier, later] = red.passed < sky.passed ? [red, sky] : [sky, red];
  const min = later.passed,
    max = earlier.next - 1;
  const answer = result(min, max);
  return {
    parameters: { start, blue, redFlashes, blueFlashes },
    branch: `${beforeBlue ? "파란" : "빨간"} 불부터 켜지고 ${later.name} 불로 끝남`,
    content: `시계의 초침이 0초 눈금에 닿을 때마다 빨간 불이, ${blue}초 눈금에 닿을 때마다 파란 불이 한 번씩 켜집니다. 초침이 ${start}초 눈금에 있을 때부터 어느 작은 눈금에 멈출 때까지 빨간 불은 ${redFlashes}번, 파란 불은 ${blueFlashes}번 켜졌습니다. 멈추는 순간도 셉니다. 걸릴 수 있는 가장 짧은 시간과 가장 긴 시간을 각각 몇 분 몇 초로 나타내고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "두 불이 모두 정해진 횟수만큼 켜진 순간부터 멈출 수 있다. 다음에 어느 불이든 한 번 더 켜지면 늦으므로, 각 불이 정해진 횟수를 채우는 때와 그다음에 켜지는 때를 찾는다.",
      `초침은 작은 눈금 한 칸을 1초에 가고 한 바퀴를 60초에 돈다. ${start}초 눈금에서 0초 눈금까지는 ${minus(60, start)}칸이므로 빨간 불은 ${redFirst}초 뒤 처음 켜진다. 파란 불은 ${beforeBlue ? `0초 눈금에 닿기 전 ${minus(blue, start)}초 뒤` : `0초 눈금을 거쳐 ${blue}칸을 더 가는 ${plus(redFirst, blue)}초 뒤`} 처음 켜진다.`,
      red.work,
      sky.work,
      `${earlier.name} 불이 횟수를 채운 ${earlier.passed}초에는 아직 ${later.name} 불이 한 번 모자란다. ${later.passed}초에 ${later.name} 불이 켜지는 순간도 세므로 이때부터 두 횟수가 모두 맞는다. 그보다 1초 이른 ${minus(later.passed, 1)}초에는 마지막 ${later.name} 불을 세지 못한다.`,
      `다음 ${earlier.name} 불은 ${earlier.next}초, 다음 ${later.name} 불은 ${later.next}초에 켜진다. ${earlier.next}초에는 이미 ${earlier.name} 불이 한 번 더 켜진다. 따라서 그보다 한 칸 앞인 ${minus(earlier.next, 1)}초까지 가능하다. ${min}초부터 ${max}초까지는 추가로 켜지는 불이 없어 빨간 불 ${redFlashes}번과 파란 불 ${blueFlashes}번이 그대로이다.`,
      convert(min),
      convert(max),
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `한 칸에 1초씩 세어 첫 빨간 불은 ${redFirst}초 뒤, 첫 파란 불은 ${blueFirst}초 뒤임을 보인다.`,
        `${start}초 눈금에서 0초 눈금까지 ${redFirst}칸임을 구한다.`,
        `시계판에서 ${start}초 눈금부터 초침을 한 칸씩 옮겨 ${beforeBlue ? "파란" : "빨간"} 불이 먼저 켜지는 때와 다른 불까지 더 가는 칸 수를 센다.`,
        `초침이 처음부터 0초 눈금에 있었다고 여겨 파란 불이 ${blue}초 뒤 켜진다고 쓴다.`,
      ),
      mark(
        `같은 불은 60초마다 켜지므로 각 불의 마지막 시점 ${red.passed}초와 ${sky.passed}초, 그다음 시점 ${red.next}초와 ${sky.next}초를 구한다.`,
        `첫 빨간 불이 켜진 뒤 ${redFlashes - 1}바퀴를 더 돌아야 한다고 설명한다.`,
        `${Math.min(redFirst, blueFirst)}초 뒤부터 두 색이 번갈아 켜지는 때를 시간 순으로 적어 다음 불까지의 기록을 완성한다.`,
        `첫 빨간 불을 세고 나서 다시 ${redFlashes}바퀴를 돈다고 생각한다.`,
      ),
      mark(
        `${min}초는 세고 ${max + 1}초는 빼야 하는 이유를 밝히고 두 끝의 시간을 분과 초로 바꾼다.`,
        `두 색이 처음으로 모두 맞는 때가 ${min}초임을 찾는다.`,
        `${earlier.name} 불이 다시 켜지는 ${earlier.next}초에서 한 칸씩 되돌아가며 두 횟수를 유지할 수 있는 처음과 끝을 찾는다.`,
        `멈춘 순간의 불을 빼고 ${earlier.next}초까지 괜찮다고 본다.`,
      ),
    ],
  };
}

export const lights = measure({
  id: "reasoning-g3-measure-lights",
  section: seconds,
  difficulty: "심화중",
  title: "시계에 달린 두 불",
  insight:
    "두 색의 횟수가 모두 맞기 시작하는 순간과 먼저 한 번 더 켜지는 순간은 서로 다른 색으로 정해진다. 멈춘 눈금까지 세므로 양 끝의 처리도 다르다.",
  cases: logs.map(make),
  solve(content, figure) {
    const [blue, start, r, b] = read(
      content,
      figure,
      /^시계의 초침이 \$0\$초 눈금에 닿을 때마다 빨간 불이, \$([1-9]|[1-5]\d)\$초 눈금에 닿을 때마다 파란 불이 한 번씩 켜집니다\. 초침이 \$([1-9]|[1-5]\d)\$초 눈금에 있을 때부터 어느 작은 눈금에 멈출 때까지 빨간 불은 \$([1-9])\$번, 파란 불은 \$([1-9])\$번 켜졌습니다\. 멈추는 순간도 셉니다\. 걸릴 수 있는 가장 짧은 시간과 가장 긴 시간을 각각 몇 분 몇 초로 나타내고, 까닭을 써 보세요\.$/,
    ).map(Number);
    if (blue === start) throw Error("첫 눈금에서 불이 켜집니다.");
    const valid: number[] = [];
    let redOn = 0,
      blueOn = 0,
      pointer = start;
    for (let s = 1; redOn <= r && blueOn <= b; s++) {
      pointer = (pointer + 1) % 60;
      if (!pointer) redOn++;
      if (pointer === blue) blueOn++;
      if (redOn === r && blueOn === b) valid.push(s);
    }
    if (!valid.length) throw Error("두 색의 횟수가 맞지 않습니다.");
    return result(valid[0], valid.at(-1)!);
  },
});
