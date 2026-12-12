import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import {
  expand,
  improper,
  mixed,
  mixedPattern,
  partPattern,
  proper,
  readMixed,
  reduce,
  timesCount,
  type Mixed,
  type Part,
} from "./common";

type Ride = [turn: Mixed, runs: number, first: Part];
const rides: Ride[] = [
  [[1, 2, 5], 4, [3, 4]],
  [[2, 5, 8], 6, [1, 3]],
  [[1, 4, 9], 5, [3, 8]],
  [[2, 3, 7], 4, [5, 7]],
  [[1, 5, 12], 6, [2, 3]],
  [[2, 2, 3], 5, [1, 4]],
  [[1, 3, 8], 8, [5, 12]],
  [[2, 5, 6], 4, [1, 3]],
  [[3, 3, 10], 7, [2, 5]],
  [[1, 4, 7], 6, [1, 3]],
  [[2, 5, 9], 6, [7, 12]],
  [[1, 7, 12], 8, [3, 5]],
];

function make([turn, runs, first]: Ride): ReasoningCase {
  const [w, n, d] = turn;
  const top = d * w + n,
    total = top * runs,
    full = Math.floor(total / d),
    part = total % d;
  const base = lcm(d, first[1]),
    r = part * (base / d),
    p = first[0] * (base / first[1]);
  const hit = r >= p,
    count = full + Number(hit),
    more = hit ? base + p - r : p - r;
  const f = (v: number) => fraction(v, base);
  const answer = `$${count}$번, $${fmtFrac(more, base)}$바퀴`;
  const leftover = part
    ? `$${total}=${d}\\times${full}+${part}$이므로 $${fraction(total, d)}=${full}+${fraction(part, d)}$이다.`
    : `$${total}=${d}\\times${full}$이므로 $${fraction(total, d)}=${full}$이다. 남은 부분은 $0$바퀴이다.`;
  const next = hit ? base + p : p;
  return {
    parameters: { turn, runs, first },
    branch: hit ? "one-more-arrival" : "before-the-mark",
    content: `회전목마가 한 번에 $${mixed(turn)}$바퀴씩 $${runs}$번 돌았다. 멈춘 자리에서 늘 같은 방향으로 다시 돈다. 별 표시가 매표소 앞에 처음 닿은 것은 맨 처음 출발한 뒤 $${fraction(...first)}$바퀴를 돌았을 때이다. 멈추는 순간에 닿아도 한 번으로 세고 다시 출발할 때에는 세지 않는다.\n\n별 표시가 매표소 앞에 모두 몇 번 닿았는지 구하시오. 마지막에 멈춘 뒤 다음에 닿으려면 몇 바퀴를 더 돌아야 하는지도 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `한 바퀴를 다 돌 때마다 별은 처음 자리로 돌아오고 그동안 매표소 앞에 꼭 한 번 닿는다. 중간에 멈춰도 그 자리에서 다시 돌므로 전부 몇 바퀴를 돌았는지부터 구한다.`,
      `한 번에 도는 바퀴 수를 가분수로 나타내면 $${improper(turn)}$이다. 이만큼씩 $${runs}$번 도니 모두 $${timesCount(top, d, runs)}$바퀴이다.`,
      `${leftover} 따라서 온전히 돈 $${full}$바퀴 동안 별은 매표소 앞에 $${full}$번 닿았다.`,
      `그 뒤에 돈 부분은 $${expand([part, d], base)}$바퀴이고 처음 자리에서 매표소 앞까지는 $${expand(first, base)}$바퀴이다. 남은 부분은 한 바퀴보다 작으므로 한 번 더 닿을 수는 있어도 두 번 더 닿을 수는 없다.`,
      hit
        ? `$${f(r)}${r === p ? "=" : ">"}${f(p)}$이므로 ${r === p ? "바로 멈추는 순간에 한 번 더 닿았다" : "매표소 앞에 한 번 더 닿고 지나갔다"}. 모두 $${full}+1=${count}$번이다.`
        : `$${f(r)}<${f(p)}$이므로 매표소 앞에 더 닿지 못해 횟수는 그대로 $${count}$번이다.`,
      hit
        ? `이번에 닿은 뒤 다음에 닿기까지는 다시 한 바퀴가 필요하다. 온전한 $${full}$바퀴를 돈 자리부터 다음에 닿을 때까지는 $${f(p)}+1=${f(p)}+${f(base)}=\\frac{${p}+${base}}{${base}}=${f(next)}$바퀴이다.`
        : `별이 멈춘 자리부터 매표소 앞까지는 처음 자리에서 매표소 앞까지의 $${f(p)}$바퀴에서 이미 돈 $${f(r)}$바퀴를 뺀 만큼 남았다.`,
      `따라서 더 돌아야 할 바퀴 수는 $${f(next)}-${f(r)}=\\frac{${next}-${r}}{${base}}=${reduce(more, base)}$이다. 실제로 $${f(r)}+${f(more)}=\\frac{${r}+${more}}{${base}}=${f(next)}$이므로 바로 다음에 닿는 자리가 맞다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${mixed(turn)}$바퀴씩 $${runs}$번 돈 양을 가분수의 곱셈으로 구하고 온전한 $${full}$바퀴와 나머지 $${f(r)}$바퀴로 나눈다.`,
        `총 회전량 $${fraction(total, d)}$바퀴만 구한다.`,
        `자연수 부분 $${w}\\times${runs}=${w * runs}$바퀴와 분수 부분 $${timesCount(n, d, runs)}$바퀴를 따로 구하여 더한다.`,
        `매번 $${fraction(n, d)}$바퀴씩 도는 부분을 버리고 $${w * runs}$바퀴만 센다.`,
      ),
      mark(
        `나머지 $${f(r)}$바퀴와 처음 닿는 데 필요한 $${f(p)}$바퀴를 비교하여 $${count}$번과 남은 $${fmtFrac(more, base)}$바퀴를 구한다.`,
        `별이 매표소 앞에 닿은 횟수 $${count}$번만 알아낸다.`,
        `$${fraction(...first)}$바퀴부터 한 바퀴씩 더하여 마지막 정지 전후에 매표소 앞에 닿는 두 지점을 찾는다.`,
        hit
          ? `온전히 돈 $${full}$바퀴 뒤에도 별이 한 번 더 닿는데 이를 빠뜨린다.`
          : `아직 $${f(p)}$바퀴를 채우지 못했는데도 $${full + 1}$번째로 닿았다고 센다.`,
      ),
    ],
  };
}

export const carousel = fifth({
  id: "reasoning-g5-parts-carousel",
  section: "2-2-1 (분수)×(자연수)의 계산",
  title: "회전목마의 별 표시",
  difficulty: "심화중",
  insight:
    "한 번에 도는 바퀴 수에 작동 횟수를 곱한다. 온전히 돈 바퀴마다 한 번씩 센 뒤 남은 부분에 정지 순간까지 포함해서 다음에 닿는 자리를 정한다.",
  cases: rides.map(make),
  solve(text, figure) {
    const data = read(
      text,
      new RegExp(
        String.raw`^회전목마가 한 번에 ${mixedPattern}바퀴씩 \$([1-9]\d?)\$번 돌았다\. 멈춘 자리에서 늘 같은 방향으로 다시 돈다\. 별 표시가 매표소 앞에 처음 닿은 것은 맨 처음 출발한 뒤 ${partPattern}바퀴를 돌았을 때이다\. 멈추는 순간에 닿아도 한 번으로 세고 다시 출발할 때에는 세지 않는다\.\n\n별 표시가 매표소 앞에 모두 몇 번 닿았는지 구하시오\. 마지막에 멈춘 뒤 다음에 닿으려면 몇 바퀴를 더 돌아야 하는지도 구하고 그 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    const [w, n, d] = readMixed(data, 0);
    const [p, q] = proper(data[4], data[5]);
    // Walk each ride up to the next stop, carrying the next encounter forward.
    const lap = d * q;
    let stop = 0,
      next = p * d,
      count = 0;
    for (let i = 0; i < data[3]; i++) {
      stop += w * lap + n * q;
      while (next <= stop) {
        count++;
        next += lap;
      }
    }
    return `$${count}$번, $${fmtFrac(next - stop, lap)}$바퀴`;
  },
});
