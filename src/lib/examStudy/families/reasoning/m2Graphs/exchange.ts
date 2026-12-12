import { unitNum } from "@/lib/elementary/format";
import { readGridLines, unitLineGrid } from "../../../unitLineGrid";
import type { ReasoningCase } from "../types";
import {
  advanced,
  applicationSection,
  coefficient,
  mark,
  read,
  ratio,
  factor,
} from "../m2Bridge/common";

const data = [
  [2, 1, 1, 2, 24, 11],
  [3, 1, 1, 4, 27, 16],
  [3, 2, 3, 4, 24, 19],
  [6, 2, 1, 3, 27, 32],
  [2, 1, 1, 2, 26, 14],
  [3, 1, 1, 4, 29, 20],
  [4, 1, 1, 4, 20, 18],
  [6, 2, 2, 4, 17, 25],
  [2, 1, 1, 3, 34, 17],
  [3, 1, 1, 2, 25, 19],
  [3, 2, 1, 4, 40, 30],
  [4, 2, 2, 4, 28, 30],
] as const;
const l = (value: number | string) => unitNum(value, "L");
const intro =
  "두 수조에 유량이 서로 다른 급수관을 하나씩 연결했다. 그림은 그대로 물을 넣을 때 $x$분 후의 물의 양 $y\\,\\mathrm{L}$를 나타내는 두 직선을 연장한 것이다. 가로와 세로의 한 칸은 각각 $1$을 나타낸다";
const swap =
  "처음에는 그림대로 물을 넣다가 시작한 지 $s$분 후 두 관의 위치를 서로 바꾸고 $e$분 후에 원래대로 돌려놓았다. 두 시각은 모두 시작부터 잰 것이며 $s$, $e$는 $s<e$인 자연수이다. 관을 옮길 때에도 물은 끊기지 않고 각 관의 유량은 일정하다";
const end = "가능한 순서쌍 $(s,e)$를 모두 구하고 그 이유를 설명하시오";
const pair = (s: number, e: number) => `$(${s},${e})$`;
function slope(b: number, m: number) {
  const to = b + m <= 5 ? 2 : -2;
  const calc = to === 2 ? `${b + m}-${b}` : `${b}-${factor(b - m)}`;
  return `$(0,${b})$, $(${to},${b + Math.sign(to) * m})$을 지나므로 기울기는 $(${calc})\\div 2=${ratio(m, 2)}$`;
}
function make([m, n, a, b, sum, limit]: (typeof data)[number]): ReasoningCase {
  // Work in half litres. p is the first crossing and d is the duration
  // for which the two supply lines have been exchanged.
  const rate = m - n,
    G = 2 * (b - a);
  const p = G / rate,
    y = 2 * a + p * m;
  const e = (sum - p) / 2;
  const min = Math.floor((e - p) / 2) + 1,
    max = Math.floor((2 * limit - y) / (m + n));
  if (
    !Number.isInteger(p) ||
    !Number.isInteger(e) ||
    min > max ||
    max >= e - p - 1
  )
    throw Error("시각 조건 오류");
  const checks: string[] = [],
    answers: string[] = [];
  for (let d = max; d >= min; d--) {
    const s = e - d,
      t = 2 * s - p,
      u = p + 2 * d;
    answers.push(pair(s, e));
    checks.push(
      `$d=${d}$이면 $s=${e}-${d}=${s}$이다. 세 시각은 $${p}$분, $2\\times ${s}-${p}=${t}$분, $${p}+2\\times ${d}=${u}$분 후이다. $${p}<${s}<${t}<${e}<${u}$로 바꾸는 시각과 번갈아 나타나고 $${p}+${t}+${u}=${sum}$이다. 마지막에 한 수조의 물의 양은 $(${y}+${m + n}\\times ${d})\\div 2=${ratio(y + (m + n) * d, 2)}\\,(\\mathrm{L})$이므로 넘치지 않는다.`,
    );
  }
  const answer = answers.join(", ");
  const top = 2 * limit - y;
  const slopeTerm = (k: number) => (k === 2 ? "" : ratio(k, 2));
  return {
    parameters: { firstHalfRate: m, secondHalfRate: n, a, b, sum, limit },
    branch: `허용 시간 ${answers.length}개`,
    answer,
    figureSpec: unitLineGrid(
      { slope: m / 2, yIntercept: a },
      { slope: n / 2, yIntercept: b },
    ),
    content: `${intro}.\n\n${swap}.\n\n두 수조의 물의 양이 세 번째로 같아지는 순간에 급수를 끝냈다. 같아진 세 시각을 시작부터 분 단위로 나타낸 수의 합은 $${sum}$이다. 두 수조의 용량은 각각 ${l(limit)}이며 물은 넘치지 않았다. ${end}.`,
    steps: [
      `처음 양이 적은 쪽을 수조 가, 다른 쪽을 수조 나라고 한다. 가의 직선은 ${slope(a, m)}이고, 나의 직선은 ${slope(b, n)}이다. 따라서 처음 두 식은 각각 $y=${slopeTerm(m)}x+${a}$, $y=${slopeTerm(n)}x+${b}$이다.`,
      `물을 넣는 동안 두 양의 차가 어떻게 바뀌는지 살핀다. 물의 양을 리터로 나타내고 가의 양에서 나의 양을 뺀 값의 두 배를 $D$라 하면, 처음에는 $D=2(${a}-${b})=-${G}$이다. 매분 증가량은 $2\\times ${ratio(m, 2)}-2\\times ${ratio(n, 2)}=${m}-${n}=${rate}$이다. 관을 바꾸어 둔 동안에는 같은 크기만큼 줄고, 돌려놓은 뒤에는 다시 그만큼 늘어난다.`,
      `두 물의 양이 같을 때는 $D=0$이다. 세 구간에서 $D$는 각각 한 방향으로만 변하므로 한 구간에서 많아야 한 번만 $0$이 된다. 관을 옮긴 바로 그 순간에 $0$이 되면 이웃한 두 구간의 해가 겹친다. 세 번이 되려면 첫 두 구간의 안쪽에서 한 번씩, 원래대로 돌린 뒤에 한 번 더 같아져야 한다.`,
      `첫 구간에서는 $D=-${G}+${coefficient(rate)}x$이므로 처음 같은 시각은 $x=${G}\\div ${rate}=${p}$이다. 따라서 $s>${p}$이다. 처음 같아진 순간부터 관을 처음 바꾼 때까지 $D$가 늘어난 시간은 $(s-${p})$분이다. 관을 바꾸면 같은 빠르기로 줄어드므로 다시 $0$이 되는 시각은 $s+(s-${p})=2s-${p}$이다.`,
      `두 번째로 같아진 뒤 관을 돌려놓을 때까지 $e-(2s-${p})$분 동안 $D$가 더 줄어든다. 돌려놓은 뒤 같은 시간만큼 늘어나야 $0$으로 돌아오므로 세 번째 시각은 $e+e-(2s-${p})=${p}+2(e-s)$이다.`,
      `세 시각을 더하면 $${p}+(2s-${p})+${p}+2(e-s)=${p}+2e$이다. 따라서 $${p}+2e=${sum}$에서 $e=(${sum}-${p})\\div 2=${e}$이다.`,
      `관을 바꿔 둔 시간을 $d=e-s$라 하면 $s=${e}-d$이다. 두 번째 시각이 $e$보다 앞서야 하므로 $2(${e}-d)-${p}<${e}$이다. 따라서 $2d>${e}-${p}=${e - p}$이고 $d$는 자연수이므로 $d\\ge ${min}$이다. 또 $s>${p}$이므로 $d<${e - p}$이다.`,
      `두 수조에는 계속 물이 들어가기만 하므로 용량은 마지막에만 확인해도 된다. 처음 같아졌을 때 각 수조의 양은 $${a}+${ratio(m, 2)}\\times ${p}=${ratio(y, 2)}\\,(\\mathrm{L})$이다. 그때부터 세 번째로 같아질 때까지 $(${p}+2d)-${p}=2d$분 동안 두 수조에는 모두 $\\left(${ratio(m, 2)}+${ratio(n, 2)}\\right)\\times 2d=${m + n}d\\,(\\mathrm{L})$가 더 들어간다.`,
      `마지막에도 두 양은 같으므로 한 수조에는 $\\dfrac{${y}+${m + n}d}{2}\\,(\\mathrm{L})$가 있다. 따라서 $${y}+${m + n}d\\le ${2 * limit}$에서 $${m + n}d\\le ${top}$이다. $${m + n}\\times ${max}=${(m + n) * max}\\le ${top}<${(m + n) * (max + 1)}=${m + n}\\times ${max + 1}$이므로 $d\\le ${max}$이다.`,
      `지금까지의 범위를 모두 만족하는 자연수 $d$는 ${Array.from({ length: answers.length }, (_, i) => `$${min + i}$`).join(", ")}뿐이다. 각각에서 관을 바꾸는 두 시각과 물의 양을 확인한다.`,
      ...checks,
      `각 구간에서 같아지는 시각이 하나씩이고 다른 시간은 범위 밖이므로 구하는 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      mark(
        "두 그래프의 기울기와 처음 양을 읽고 관을 바꿀 때 두 양의 차의 변화 방향이 바뀜을 보인다.",
        "그래프의 두 일차함수 식을 구한다.",
        "분수 상태로 두 양의 차를 이용하거나 각 구간의 식을 따로 세워도 된다.",
        "관을 서로 바꾸는 순간에 수조 속의 물까지 서로 바뀐다고 본다.",
      ),
      mark(
        `세 번 만나려면 두 번의 교환 시각이 연달아 만나는 시각 사이에 있어야 함을 밝히고 $e=${e}$를 구한다.`,
        "첫 만남 이후 변화가 반대로 일어남을 이용해 둘째 시각을 나타낸다.",
        "각 구간의 두 일차함수 식을 연립해 세 시각의 합을 구해도 된다.",
        "관을 바꾸는 바로 그 시각에 같을 때를 두 번으로 센다.",
      ),
      mark(
        "시간의 범위에 용량으로 정해지는 조건을 함께 적용하고 허용되는 모든 경우에 세 시각과 용량을 확인한다.",
        "시각의 순서 또는 물의 양으로부터 가능한 범위 한쪽을 찾는다.",
        "시작 시각을 하나씩 대입하여 모든 후보의 용량과 교점 수를 확인해도 된다.",
        "두 양이 같아지는 시각만 구하고 수조에 물이 넘치는 후보를 포함한다.",
      ),
    ],
  };
}
export const exchange = advanced({
  id: "reasoning-m2-exchange-flows",
  section: applicationSection,
  title: "두 수조의 급수 기록",
  insight:
    "두 양의 차가 한 방향으로 변하는 구간마다 같은 양이 되는 시각은 많아야 한 번이다. 세 시각의 관계에 전체 유량이 변하지 않는다는 사실과 용량 제한을 결합한다.",
  cases: data.map(make),
  solve(content, spec) {
    const lines = readGridLines(spec, 2).sort(
      (p, q) => p.yIntercept - q.yIntercept,
    );
    const [a, b] = lines;
    if (
      a.yIntercept <= 0 ||
      a.yIntercept === b.yIntercept ||
      a.slope <= b.slope ||
      b.slope <= 0
    )
      throw Error("급수 그래프의 시작 위치와 기울기를 확인하세요.");
    const [, [sum], [limit]] = read(
      content.split("\n\n").slice(2).join("\n\n"),
      undefined,
      "두 수조의 물의 양이 세 번째로 같아지는 순간에 급수를 끝냈다",
      /^같아진 세 시각을 시작부터 분 단위로 나타낸 수의 합은 \$([1-9]\d?)\$이다$/,
      /^두 수조의 용량은 각각 \$([1-9]\d?)\\,\\mathrm\{L\}\$이며 물은 넘치지 않았다$/,
      end,
    );
    if (!content.startsWith(intro + ".\n\n" + swap + ".\n\n"))
      throw Error("급수와 교환 조건을 확인하세요.");
    const answers: string[] = [];
    // Enumerate every positive integer change time before the last meeting.
    // Solve on each segment using the actual levels at its left endpoint.
    for (let s = 1; s < Number(sum); s++)
      for (let e = s + 1; e < Number(sum); e++) {
        let left = 2 * a.yIntercept,
          right = 2 * b.yIntercept,
          total = 0;
        const den = 2 * (a.slope - b.slope);
        let ok = true;
        for (const [time, stop, r, v] of [
          [0, s, a.slope, b.slope],
          [s, e, b.slope, a.slope],
          [e, Number(sum), a.slope, b.slope],
        ]) {
          const gap = (right - left) * Math.sign(r - v);
          if (
            gap <= 0 ||
            gap >= (stop - time) * den ||
            left * den + 2 * r * gap > 2 * Number(limit) * den
          ) {
            ok = false;
            break;
          }
          total += time * den + gap;
          left += 2 * r * (stop - time);
          right += 2 * v * (stop - time);
        }
        if (ok && total === Number(sum) * den) answers.push(pair(s, e));
      }
    if (!answers.length) throw Error("세 시각의 급수 기록이 맞지 않습니다.");
    return answers.join(", ");
  },
});
