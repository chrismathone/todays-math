import { simplify } from "@/lib/elementary/math";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt } from "../upper/shared";

type Layout = [
  topRed: number,
  topBlue: number,
  bottomRed: number,
  bottomBlue: number,
  red: boolean,
  top: boolean,
];
const layouts: Layout[] = [
  [8, 9, 3, 12, true, true],
  [6, 9, 8, 6, true, true],
  [7, 2, 2, 6, false, false],
  [3, 10, 11, 3, false, false],
  [9, 7, 3, 12, true, true],
  [3, 11, 10, 3, false, true],
  [10, 5, 3, 8, true, false],
  [8, 9, 11, 3, true, false],
  [10, 8, 5, 10, false, true],
  [2, 8, 9, 6, false, true],
  [9, 3, 7, 9, true, false],
  [6, 6, 12, 4, false, false],
];
function rowCase([a, b, c, d, red, top]: Layout): ReasoningCase {
  const r = Math.abs(a - c),
    s = Math.abs(d - b);
  const [x, y] = simplify(s, r);
  const total = a * x + b * y,
    part = red ? (top ? a : c) * x : (top ? b : d) * y;
  const [small, whole] = simplify(part, total);
  const colour = red ? "빨간" : "파란",
    other = red ? "파란" : "빨간",
    row = top ? "윗줄" : "아랫줄";
  const first = red ? x : y,
    second = red ? y : x;
  const nth = red ? (top ? a : c) : top ? b : d;
  const answer = `한 장의 두 변은 $${first}:${second}$, ${row}의 ${colour} 부분과 전체는 $${small}:${whole}$`;
  const divide = s / x,
    shrink = part / small;
  return printed({
    parameters: { topEdges: [a, b], bottomEdges: [c, d], red, top },
    branch: `${a > c ? "윗줄" : "아랫줄"}에 빨간 변이 더 많고 ${colour} 변을 먼저 비교`,
    content: `직사각형 카드마다 이웃한 두 변을 하나는 빨갛게, 하나는 파랗게 칠했다. 모든 카드에서 같은 색의 변은 길이가 같다. 카드마다 칠한 변 하나만 골라 빈틈이나 겹침 없이 일직선으로 이었다. 윗줄은 빨간 변 $${a}$개와 파란 변 $${b}$개, 아랫줄은 빨간 변 $${c}$개와 파란 변 $${d}$개로 이루어졌고 두 줄의 길이는 같다.\n\n카드 한 장에서 ${other} 변의 길이에 대한 ${colour} 변의 길이의 비를 구하시오. ${row} 전체 길이에 대한 그 줄의 ${colour} 부분 길이의 비도 구하고 두 비가 정해지는 까닭을 설명하시오.`,
    answer,
    steps: [
      `두 줄의 길이가 같으므로 같은 색의 변을 위아래에서 한 개씩 짝지어 빼면 남은 길이도 같다. 같은 색끼리는 길이가 같아 어디에 놓였는지는 관계없다.`,
      `빨간 변은 ${a > c ? "윗줄" : "아랫줄"}에 $${Math.max(a, c)}-${Math.min(a, c)}=${r}$개, 파란 변은 ${b > d ? "윗줄" : "아랫줄"}에 $${Math.max(b, d)}-${Math.min(b, d)}=${s}$개 남는다. 따라서 빨간 변 $${r}$개와 파란 변 $${s}$개를 이은 길이가 같다.`,
      `이 남은 길이를 똑같이 $${r}\\times${s}=${r * s}$칸으로 나누면 빨간 변 하나는 $${r * s}\\div${r}=${s}$칸, 파란 변 하나는 $${r * s}\\div${s}=${r}$칸이다. ${divide > 1 ? `$${divide}$칸씩 묶어 다시 세면 각각 $${s}\\div${divide}=${x}$묶음, $${r}\\div${divide}=${y}$묶음이다.` : "한 칸을 한 묶음으로 센다."}`,
      `${other} 변이 기준이므로 ${colour} 변의 $${first}$묶음을 앞에, ${other} 변의 $${second}$묶음을 뒤에 쓴다. 한 장에서 구하는 비는 $${first}:${second}$이다. 거꾸로 놓으면 빨간 변 $${r}$개는 $${r}\\times${y}=${r * y}$묶음이고 파란 변 $${s}$개는 $${s}\\times${x}=${s * x}$묶음이 되어 남은 길이가 다르다.`,
      `실제로 윗줄 전체는 $${a}\\times${x}+${b}\\times${y}=${a * x}+${b * y}=${total}$묶음, 아랫줄 전체는 $${c}\\times${x}+${d}\\times${y}=${c * x}+${d * y}=${total}$묶음이어서 두 길이가 같다.`,
      `${row}에서 ${colour} 부분은 $${nth}\\times${first}=${part}$묶음이다. 전체가 기준이므로 비는 $${part}:${total}$이다. ${shrink > 1 ? `두 수를 각각 $${shrink}$로 나누면 $${part}\\div${shrink}=${small}$, $${total}\\div${shrink}=${whole}$이므로 $${small}:${whole}$과 같다.` : "두 수에 공통인 약수는 $1$뿐이다."}`,
      `한 묶음의 실제 길이가 바뀌어도 각 길이의 묶음 수는 그대로이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `같은 길이씩 덜어도 두 줄이 같아 빨간 변 $${r}$개와 파란 변 $${s}$개의 길이가 같음을 보인다.`,
        partial: `빨간 변은 $${Math.min(a, c)}$개씩, 파란 변은 $${Math.min(b, d)}$개씩 짝지을 수 있음을 찾는다.`,
        alternative: `한 줄을 다른 줄로 고칠 때 빨간 변 $${r}$개와 파란 변 $${s}$개를 맞바꿔도 길이가 그대로임을 설명한다.`,
        error: `같은 색끼리의 차이를 구하지 않고 윗줄의 빨간 변 $${a}$개와 아랫줄의 파란 변 $${d}$개의 길이가 같다고 본다.`,
      },
      {
        full: `같은 길이를 두 가지로 나누어 변 하나의 길이를 정하고 ${other} 변을 기준으로 $${first}:${second}$를 구한다.`,
        partial: `남은 변의 개수가 적은 ${r < s ? "빨간" : "파란"} 변이 한 개씩 비교하면 더 길다는 점을 설명한다.`,
        alternative: `남은 전체를 $1$로 놓고 빨간 변은 $\\frac{1}{${r}}$, 파란 변은 $\\frac{1}{${s}}$로 나타내어 같은 분모로 고친다.`,
        error: `같은 길이를 여러 개로 나눌수록 한 변은 짧아지는 점을 놓쳐 $${second}:${first}$로 뒤집어 쓴다.`,
      },
      {
        full: `두 줄 모두 $${total}$묶음이 되는지 확인하고 ${row}의 ${colour} 부분 $${part}$묶음과 전체의 비를 구한다.`,
        partial: `${row}의 ${colour} 부분을 $${part}$묶음으로 구한다.`,
        alternative: `한 줄의 $${total}$묶음에서 ${row}의 ${other} 부분 $${total - part}$묶음을 빼고 남은 부분을 전체와 비교한다.`,
        error: `변 한 개의 길이가 다른데도 ${row}의 변의 개수만 비교하여 $${nth}:${top ? a + b : c + d}$로 쓴다.`,
      },
    ],
  });
}

export const edges: ReasoningFamily = {
  id: "reasoning-g6-reach-edges",
  grade: "초6",
  difficulty: "심화중",
  section: "1-4-2 비",
  title: "두 줄로 이은 카드의 색칠한 변",
  insight:
    "같은 전체에서 양쪽의 같은 길이를 빼고, 같은 길이를 만드는 개수와 한 변의 길이는 순서가 반대임을 알아내어 두 가지 기준에 맞게 비를 써야 한다.",
  cases: layouts.map(rowCase),
  solve(content, figure) {
    const [a, b, c, d, base, colour, row, part] = readPrompt(
      content,
      /^직사각형 카드마다 이웃한 두 변을 하나는 빨갛게, 하나는 파랗게 칠했다\. 모든 카드에서 같은 색의 변은 길이가 같다\. 카드마다 칠한 변 하나만 골라 빈틈이나 겹침 없이 일직선으로 이었다\. 윗줄은 빨간 변 \$([1-9]\d?)\$개와 파란 변 \$([1-9]\d?)\$개, 아랫줄은 빨간 변 \$([1-9]\d?)\$개와 파란 변 \$([1-9]\d?)\$개로 이루어졌고 두 줄의 길이는 같다\.\n\n카드 한 장에서 (파란|빨간) 변의 길이에 대한 (빨간|파란) 변의 길이의 비를 구하시오\. (윗줄|아랫줄) 전체 길이에 대한 그 줄의 (빨간|파란) 부분 길이의 비도 구하고 두 비가 정해지는 까닭을 설명하시오\.$/,
      figure,
    );
    if (base === colour || part !== colour || (a === c && b === d))
      throw Error("비교할 변을 정할 수 없습니다.");
    // Try integer lengths in ascending order. If a positive ratio works,
    // the reduced terms cannot exceed the numbers of edges in either row.
    for (let red = 1; red <= 99; red++) {
      for (let blue = 1; blue <= 99; blue++) {
        const upper = +a * red + +b * blue;
        if (upper !== +c * red + +d * blue) continue;
        const lengths = colour === "빨간" ? [red, blue] : [blue, red];
        const count =
          row === "윗줄"
            ? part === "빨간"
              ? +a
              : +b
            : part === "빨간"
              ? +c
              : +d;
        const share = simplify(lengths[0] * count, upper);
        return `한 장의 두 변은 $${lengths.join(":")}$, ${row}의 ${part} 부분과 전체는 $${share.join(":")}$`;
      }
    }
    throw Error("두 줄의 길이를 같게 만들 수 없습니다.");
  },
};
