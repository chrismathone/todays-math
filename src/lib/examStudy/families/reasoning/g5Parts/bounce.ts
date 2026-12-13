import { fmtFrac } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  improper,
  measure,
  measurePattern,
  partPattern,
  product,
  proper,
  readMixed,
  regroup,
  triple,
  type Mixed,
  type Part,
} from "./common";

type Drop = [start: Mixed, first: Part, second: Part];
const drops: Drop[] = [
  [
    [1, 1, 2],
    [2, 5],
    [3, 4],
  ],
  [
    [2, 2, 3],
    [7, 8],
    [3, 4],
  ],
  [
    [1, 1, 3],
    [2, 3],
    [1, 8],
  ],
  [
    [1, 1, 4],
    [1, 4],
    [1, 5],
  ],
  [
    [1, 2, 3],
    [1, 2],
    [3, 7],
  ],
  [
    [2, 1, 4],
    [7, 8],
    [2, 3],
  ],
  [
    [1, 1, 5],
    [1, 2],
    [2, 3],
  ],
  [
    [2, 4, 7],
    [4, 5],
    [2, 3],
  ],
  [
    [1, 3, 5],
    [1, 2],
    [1, 6],
  ],
  [
    [3, 1, 3],
    [2, 7],
    [1, 2],
  ],
  [
    [2, 1, 7],
    [2, 3],
    [1, 4],
  ],
  [
    [2, 1, 2],
    [2, 3],
    [5, 6],
  ],
];
const metres = (n: number, d: number) => `$${fmtFrac(n, d)}\\,\\mathrm{m}$`;

function make([start, first, second]: Drop): ReasoningCase {
  const [w, n, d] = start,
    [x, e] = first,
    [y, g] = second;
  const t = w * d + n,
    base = d * e * g;
  const before: Part = [t, d],
    peak: Part = [t * x, d * e];
  const a = t * e * g,
    b = t * x * g,
    c = t * x * y;
  const total = a + 2 * b + 2 * c,
    half = total / 2;
  if (!Number.isInteger(half) || half === a || half === a + b)
    throw Error("거리의 절반에서 공의 움직임을 확인하세요.");
  const early = half < a,
    rising = !early && half < a + b;
  const height = early ? a - half : rising ? half - a : a + 2 * b - half;
  const which = rising ? "올라가는 중" : "내려가는 중";
  const answer = `총거리 ${metres(total, base)}, 높이 ${metres(height, base)}, ${which}`;
  const location = early
    ? `바닥에 처음 닿으려면 $${a}$칸을 움직여야 한다. $${half}<${a}$이므로 처음 놓은 높이에서 아직 내려가는 중이고, 바닥까지 $${a}-${half}=${height}$칸 남았다.`
    : rising
      ? `바닥에 처음 닿기까지 $${a}$칸, 그 뒤 처음으로 가장 높이 올라갈 때까지 합하면 $${a}+${b}=${a + b}$칸이다. $${a}<${half}<${a + b}$이므로 바닥에서 올라가는 중이다. 바닥에 닿은 뒤 $${half}-${a}=${height}$칸 올라왔다.`
      : `바닥에 처음 닿은 뒤 가장 높이 올라갈 때까지 $${a}+${b}=${a + b}$칸, 다시 바닥에 닿을 때까지 $${a + b}+${b}=${a + 2 * b}$칸을 움직인다. $${a + b}<${half}<${a + 2 * b}$이므로 처음 튀어 오른 뒤 다시 내려가는 중이다. 바닥까지 $${a + 2 * b}-${half}=${height}$칸 남았다.`;
  const remaining = early
    ? `지금부터 바닥까지 내려가고 두 번 오르내리면 $${height}+${2 * b}+${2 * c}=${height + 2 * b}+${2 * c}=${half}$칸이다.`
    : rising
      ? `더 올라갈 거리는 $${b}-${height}=${b - height}$칸이다. 그 뒤 내려가고 다시 한 번 오르내리면 지금부터 $${b - height}+${b}+${2 * c}=${2 * b - height}+${2 * c}=${half}$칸이다.`
      : `바닥까지 내려간 뒤 한 번 더 오르내리면 지금부터 $${height}+${2 * c}=${half}$칸이다.`;
  return {
    parameters: { start, first, second },
    branch: rising ? "rising" : "falling",
    content: `바닥에서 ${measure(start, "m")} 높이에 있는 공을 가만히 놓았다. 공은 위아래로만 움직인다. 바닥에 처음 닿은 뒤에는 처음 높이의 $${fraction(...first)}$까지, 두 번째로 닿은 뒤에는 처음 튀어 오른 높이의 $${fraction(...second)}$까지 튀어 오른다.\n\n공을 놓은 때부터 바닥에 세 번째로 닿을 때까지 움직인 거리의 합을 구하시오. 그 거리의 절반을 움직인 순간 공의 높이와 공이 어느 방향으로 움직이는지도 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "처음에는 놓은 높이만큼 한 번 내려온다. 바닥에 처음 닿은 뒤와 두 번째로 닿은 뒤에는 각각 튀어 오른 높이만큼 올라갔다가 같은 거리만큼 내려온다. 따라서 두 번 튀어 오른 높이를 따로 구해야 한다.",
      `처음 높이를 미터 단위로 나타낸 수는 $${improper(start)}$이다. 처음 튀어 오른 높이는 $${product(before, first)}$미터이다.`,
      `두 번째에는 처음 튀어 오른 높이의 $${fraction(...second)}$까지만 올라간다. 따라서 두 번째 튀어 오른 높이는 $${triple(before, first, second)}$미터이다.`,
      `$${fraction(1, base)}\\,\\mathrm{m}$를 한 칸으로 센다. 처음 높이는 $${expand(before, base)}$미터, 처음 튀어 오른 높이는 $${expand(peak, base)}$미터이다. 두 번째로 튀어 오른 높이도 약분 전의 분수로 보면 세 높이는 차례로 $${a}$칸, $${b}$칸, $${c}$칸이다.`,
      `첫 번째로 오르내린 거리는 $${b}\\times2=${2 * b}$칸, 두 번째로 오르내린 거리는 $${c}\\times2=${2 * c}$칸이다. 처음 내려온 거리까지 합하면 $${a}+${2 * b}+${2 * c}=${a + 2 * b}+${2 * c}=${total}$칸이다.`,
      `미터 단위로 고치면 ${regroup(total, base)}이다. 총거리의 절반을 움직인 순간까지 지난 칸은 $${total}\\div2=${half}$칸이다.`,
      location,
      `이 순간 높이를 미터 단위로 나타내면 ${regroup(height, base)}이다. ${remaining} 남은 거리도 지나온 거리와 같고 $${half}+${half}=${total}$칸이므로 총거리와 맞는다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 번째 높이를 세 분수의 곱으로 나타내어 ${metres(c, base)}를 얻고, 두 높이를 오르내린 거리까지 합해 ${metres(total, base)}를 구한다.`,
        `두 높이 ${metres(b, base)}, ${metres(c, base)}를 구하지만 오르내리는 횟수를 틀린다.`,
        `처음 높이의 $${fraction(...first)}$인 ${metres(b, base)}와 그 높이의 $${fraction(...second)}$인 ${metres(c, base)}를 차례로 구한 뒤 다섯 번 움직인 거리를 모두 더한다.`,
        `두 번째 튀어 오른 높이를 처음 놓은 높이 ${measure(start, "m")}의 $${fraction(...second)}$로 계산한다.`,
      ),
      mark(
        `$${half}$칸이 되는 순간을 지나온 거리로 찾아 ${which}이며 높이는 ${metres(height, base)}임을 설명한다.`,
        `절반인 $${half}$칸을 움직였을 때 ${which}이라는 점만 알아낸다.`,
        `마지막으로 바닥에 닿은 때부터 $${c}$칸씩 두 번을 먼저 거슬러 가며 남은 $${half}$칸의 출발점을 찾아 실제 방향까지 판단한다.`,
        `오르내리며 움직인 $${half}$칸을 그대로 바닥으로부터의 높이로 본다.`,
      ),
    ],
  };
}

export const bounce = fifth({
  id: "reasoning-g5-parts-bounce",
  section: "2-2-4 여러 가지 분수의 곱셈",
  title: "공이 바닥에 세 번째로 닿기까지",
  difficulty: "심화중",
  insight:
    "두 번째로 튀어 오른 높이는 처음 높이에 두 진분수를 연이어 곱한다. 처음 떨어진 거리는 한 번만 세고 오르내린 길을 앞에서부터 차례로 더해 총거리의 절반을 지나는 방향을 판단한다.",
  cases: drops.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^바닥에서 ${measurePattern("m")} 높이에 있는 공을 가만히 놓았다\. 공은 위아래로만 움직인다\. 바닥에 처음 닿은 뒤에는 처음 높이의 ${partPattern}까지, 두 번째로 닿은 뒤에는 처음 튀어 오른 높이의 ${partPattern}까지 튀어 오른다\.\n\n공을 놓은 때부터 바닥에 세 번째로 닿을 때까지 움직인 거리의 합을 구하시오\. 그 거리의 절반을 움직인 순간 공의 높이와 공이 어느 방향으로 움직이는지도 구하고 그 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const [w, n, d] = readMixed(data, 0),
      [x, y] = proper(data[3], data[4]),
      [u, v] = proper(data[5], data[6]);
    // Reconstruct the height trace backwards from the last contact. Double
    // the measurement precision so a halfway mark never needs rounding.
    const scale = 2 * d * y * v,
      start = w * scale + n * (scale / d);
    const first = (start / y) * x,
      second = (first / v) * u;
    const levels = [0, second, 0, first, 0, start];
    const moves = levels.slice(1).map((height, i) => height - levels[i]);
    const length = moves.reduce((s, delta) => s + Math.abs(delta), 0);
    let left = length / 2;
    for (const [i, delta] of moves.entries()) {
      if (left === Math.abs(delta)) throw Error("방향을 바꾸는 순간입니다.");
      if (left < Math.abs(delta)) {
        const at = levels[i] + Math.sign(delta) * left;
        return `총거리 ${metres(length, scale)}, 높이 ${metres(at, scale)}, ${delta < 0 ? "올라가는 중" : "내려가는 중"}`;
      }
      left -= Math.abs(delta);
    }
    throw Error("움직인 거리를 확인하세요.");
  },
});
