import type { ReasoningCase } from "../types";
import {
  mark,
  measure,
  minus,
  mm,
  only,
  plus,
  qty,
  read,
  ruler,
  ticks,
} from "./common";

type Given = readonly [
  red: number,
  hole: number,
  blue: number,
  shift: number,
  line: number,
];
// First and second start marks, the observed hole movement and a witness
// mark. Nothing specifies the direction in which the hole moved.
const readings: readonly Given[] = [
  [18, 45, 27, 6, 57],
  [33, 52, 16, 7, 77],
  [24, 58, 32, 8, 99],
  [37, 63, 26, 9, 98],
  [15, 58, 23, 5, 91],
  [39, 67, 21, 3, 97],
  [26, 52, 37, 4, 74],
  [33, 76, 16, 8, 129],
  [12, 49, 34, 9, 55],
  [41, 73, 27, 5, 109],
  [21, 67, 26, 6, 118],
  [36, 59, 29, 3, 87],
  [13, 46, 29, 7, 61],
  [28, 58, 15, 6, 93],
  [32, 81, 45, 8, 125],
  [42, 71, 25, 4, 114],
];

const result = (length: number, position: number) =>
  `막대 길이 ${mm(length)}, 두 번째에 구멍이 온 곳은 ${mm(position)} 눈금`;

function make([red, hole, blue, shift, line]: Given): ReasoningCase {
  const left = hole - red;
  const choices = [hole - shift, hole + shift].map((position) => {
    const right = position - blue;
    const length = left + right;
    const x = red + length,
      y = blue + length;
    const relation = (end: number) =>
      end === line
        ? "눈금에 닿기만 한다"
        : end > line
          ? "눈금을 넘는다"
          : "눈금에 못 미친다";
    const check = `처음에는 오른쪽 끝이 ${plus(red, length)}에 와서 ${line} ${relation(x)}. 두 번째에는 ${plus(blue, length)}에 와서 ${line} ${relation(y)}.`;
    const fits = Math.min(x, y) <= line && line < Math.max(x, y);
    return {
      position,
      right,
      length,
      x,
      y,
      fits,
      proof: `구멍이 ${position}에 왔다면 파란 끝에서 구멍까지는 ${minus(position, blue)}이다. 막대는 구멍을 사이에 둔 두 부분을 이어 놓은 것이므로 전체 길이는 ${plus(left, right)}이다. ${check} 따라서 ${fits ? "딱 한 번만 넘어 조건에 맞는다" : x > line ? "두 번 다 넘어 조건에 맞지 않는다" : "한 번도 넘지 않아 조건에 맞지 않는다"}.`,
    };
  });
  const pass = only(choices.filter((x) => x.fits)),
    fail = only(choices.filter((x) => !x.fits));
  const answer = result(pass.length, pass.position);
  const towardLeft = pass.position < hole;
  return {
    parameters: { red, hole, blue, shift, line },
    branch: `구멍이 ${towardLeft ? "왼쪽" : "오른쪽"}으로 가고 ${pass.x > line ? "처음에만" : "두 번째에만"} 넘음`,
    content: `오른쪽으로 눈금의 수가 커지는 자에 구멍이 하나인 막대를 놓습니다. 왼쪽의 빨간 끝을 ${ticks.print(red)}에 맞추니 구멍이 ${ticks.print(hole)}에 왔습니다. 돌려서 왼쪽에 온 파란 끝을 ${ticks.print(blue)}에 맞추니 구멍이 처음 자리에서 ${mm(shift)} 떨어진 곳에 왔습니다. 오른쪽 끝이 ${mm(line)} 눈금을 넘은 것은 딱 한 번입니다. 막대 길이와 두 번째에 구멍이 온 눈금을 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "막대를 돌려도 구멍에서 두 끝까지의 길이는 각각 그대로이다. 두 번 모두 왼쪽 끝부터 구멍까지 재면 서로 다른 두 부분의 길이를 알 수 있다.",
      ticks.work([red, hole, blue]),
      `처음에 빨간 끝은 ${red}에, 구멍은 ${hole}에 있으므로 빨간 끝부터 구멍까지는 ${minus(hole, red)}이다. 두 번째에 구멍이 움직인 쪽은 알 수 없다. 왼쪽이면 ${minus(hole, shift)}, 오른쪽이면 ${plus(hole, shift)}이고 두 수 모두 파란 끝의 눈금 ${blue}보다 크다.`,
      `오른쪽 끝은 왼쪽 끝의 눈금에 막대 길이를 더한 곳이다. 그 눈금이 ${line}보다 커야 넘은 것이므로 ${line}과 같을 때는 넘은 것으로 세지 않는다.`,
      ...choices.map((x) => x.proof),
      `실제로 이 막대를 놓으면 처음 구멍은 ${plus(red, left)}, 돌린 뒤에는 ${plus(blue, pass.right)}에 온다. 두 눈금의 차는 ${towardLeft ? minus(hole, pass.position) : minus(pass.position, hole)}이므로 움직인 거리도 맞다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `빨간 끝에서 구멍까지의 길이 ${mm(left)}와 두 번째에 가능한 구멍 눈금 ${mm(hole - shift)}, ${mm(hole + shift)}를 구한다.`,
        `시작 눈금 ${mm(red)}를 빼서 빨간 쪽 길이 ${mm(left)}를 구한다.`,
        `처음 구멍에서 양옆으로 작은 눈금을 ${shift}칸씩 세어 같은 거리인 두 곳을 짚는다.`,
        `떨어졌다는 말만으로 구멍이 ${mm(fail.position)} 쪽으로 움직였다고 정한다.`,
      ),
      mark(
        `두 경우에 파란 쪽 길이 ${mm(choices[0].right)}, ${mm(choices[1].right)}를 구하고 빨간 쪽과 이어 막대 길이 두 가지를 찾는다.`,
        `두 번째에 구멍이 ${mm(pass.position)}에 오면 파란 쪽은 ${mm(pass.right)}임을 구한다.`,
        `두 번째에 구멍이 온 곳에서 오른쪽으로 ${mm(left)}만큼 더 간 다음 파란 끝 ${mm(blue)}부터 거기까지를 잰다.`,
        `두 번째에도 처음과 같은 ${mm(red)}를 빼서 파란 쪽 길이를 구한다.`,
      ),
      mark(
        `오른쪽 끝의 두 위치 ${mm(pass.x)}, ${mm(pass.y)} 중 한 곳만 ${mm(line)}를 넘고 다른 길이는 안 됨을 보인다.`,
        `길이 ${mm(fail.length)}일 때 처음 오른쪽 끝 ${mm(fail.x)}를 구한다.`,
        `${mm(line)}에서 시작 눈금 두 개를 각각 빼어 길이 ${mm(pass.length)}만 두 차 중 작은 쪽보다 길고 큰 쪽을 넘지 않음을 보인다.`,
        `시작 눈금을 무시하고 막대 길이 ${mm(pass.length)}만 ${mm(line)}와 비교한다.`,
      ),
    ],
  };
}
export const pin = measure({
  id: "reasoning-g3-measure-pin",
  section: ruler,
  difficulty: "심화상",
  title: "두 색 막대의 작은 구멍",
  insight:
    "막대를 돌리면 같은 구멍으로 양쪽 끝에서 잰 길이를 얻는다. 구멍이 움직인 두 방향마다 막대 전체와 두 끝의 눈금을 다시 정해야 한다.",
  cases: readings.map(make),
  solve(content, figure) {
    const [a, h, b, delta, limit] = read(
      content,
      figure,
      new RegExp(
        String.raw`^오른쪽으로 눈금의 수가 커지는 자에 구멍이 하나인 막대를 놓습니다\. 왼쪽의 빨간 끝을 ${qty}에 맞추니 구멍이 ${qty}에 왔습니다\. 돌려서 왼쪽에 온 파란 끝을 ${qty}에 맞추니 구멍이 처음 자리에서 \$([1-9]\d?)\\,\\mathrm\{mm\}\$ 떨어진 곳에 왔습니다\. 오른쪽 끝이 \$([1-9]\d{0,2})\\,\\mathrm\{mm\}\$ 눈금을 넘은 것은 딱 한 번입니다\. 막대 길이와 두 번째에 구멍이 온 눈금을 구하고, 까닭을 써 보세요\.$`,
      ),
    );
    const red = ticks.parse(a),
      hole = ticks.parse(h),
      blue = ticks.parse(b);
    const line = Number(limit);
    if (hole <= red || line <= Math.max(red, blue))
      throw Error("막대의 시작 눈금을 확인하세요.");
    // Test whole rods. On the second placement the hole is measured back
    // from the right end, without reconstructing the two pieces.
    const valid: string[] = [];
    for (
      let length = hole - red + 1;
      length <= line - Math.min(red, blue);
      length++
    ) {
      if (Number(red + length > line) + Number(blue + length > line) !== 1)
        continue;
      const second = blue + length - (hole - red);
      if (Math.abs(second - hole) === Number(delta))
        valid.push(result(length, second));
    }
    return only(valid);
  },
});
