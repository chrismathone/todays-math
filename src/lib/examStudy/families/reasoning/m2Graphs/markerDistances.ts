import { readGridLines, unitLineGrid } from "../../../unitLineGrid";
import type { ReasoningCase } from "../types";
import {
  advanced,
  applicationSection,
  coefficient,
  factor,
  mark,
  ratio,
  read,
} from "../m2Bridge/common";

const data = [
  [1, 4, 2, 2],
  [1, 3, 1, 3],
  [2, 3, 1, 6],
  [2, 4, 1, 7],
  [2, 1, 1, 5],
  [2, 2, 1, 8],
  [1, 1, 1, 10],
  [2, 3, 2, 11],
  [1, 1, 2, 4],
  [3, 2, 1, 9],
  [2, 1, 2, 12],
  [3, 1, 2, 13],
] as const;
const grid =
  "두 로봇 (가), (나)가 동서 방향으로 나란한 두 직선 길에서 동시에 출발하여 각각 동쪽과 서쪽으로 일정한 속력으로 계속 간다";
const rule =
  "그림에서 가로축은 출발 후 지난 시간, 세로축은 두 로봇의 위치를 나타내며 두 직선은 모눈 밖으로도 이어진다";
const condition =
  "자연수 $k$에 대하여 출발 후 기준선에서 (가)까지의 거리가 기준선에서 (나)까지의 거리의 $k$배가 되는 순간은 정확히 두 번이다. 그 두 순간까지 걸린 시간은 각각 초 단위로 자연수이다";
const ask =
  "가능한 $k$와 그때의 두 시각을 각각 모두 구하고 다른 경우가 없는 이유를 설명하시오";
const when = (k: number, t: number, s: number) =>
  `$k=${k}$일 때 $${t}$초와 $${s}$초`;
const list = (values: number[]) => values.map((n) => `$${n}$`).join(", ");
function make([m, b, c, w]: (typeof data)[number]): ReasoningCase {
  const n = w * (m * c + b),
    base = w * c,
    shift = w * b;
  const small: number[] = [],
    large: number[] = [];
  for (let i = 1; i * i <= n; i++)
    if (n % i === 0) {
      small.push(i);
      if (i * i !== n) large.unshift(n / i);
    }
  const divs = small.concat(large);
  const pairs = divs.filter((d) => divs.includes(d + 2 * m));
  const answers: string[] = [],
    checks: string[] = [];
  let boundary = false;
  for (const d of pairs) {
    const k = d + m,
      t = base - n / (d + 2 * m),
      s = base + n / d;
    const values = `약수의 짝 $(${d},${d + 2 * m})$에서 $k=${d}+${m}=${k}$이다. 두 식에 대입하면 $${base}-${n}\\div ${d + 2 * m}=${t}$, $${base}+${n}\\div ${d}=${s}$이다.`;
    if (t <= 0) {
      checks.push(
        values +
          ` 앞의 값이 ${t === 0 ? "출발 순간인 $0$" : "음수"}이므로 양의 시각이 두 개가 될 수 없다.`,
      );
      boundary = true;
    } else {
      checks.push(
        values +
          ` $0<${t}<${base}<${s}$이므로 둘 다 해당 구간의 자연수이다. 실제로 $${m * t + shift}=${k}\\times ${base - t}$, $${m * s + shift}=${k}\\times ${s - base}$이므로 두 시각에 모두 거리 조건이 성립한다.`,
      );
      answers.push(when(k, t, s));
    }
  }
  if (!answers.length) throw Error("거리의 비를 확인하세요.");
  const answer = answers.join(", ");
  const readSlope =
    b + m <= 5
      ? `$(0,${b})$, $(1,${b + m})$을 지나므로 기울기가 $${b + m}-${b}=${m}$`
      : `$(-1,${b - m})$, $(0,${b})$을 지나므로 기울기가 $${b}-${factor(b - m)}=${m}$`;
  const N = `${m}\\times ${base}+${shift}=${n}`;
  const differences = small.map((i) => `$${i}\\times ${n / i}$`).join(", ");
  return {
    parameters: { rise: m, up: b, down: c, secondsPerCell: w },
    branch: boundary
      ? "출발 전후 구별"
      : answers.length === 1
        ? "한 쌍"
        : "여러 쌍",
    answer,
    figureSpec: unitLineGrid(
      { slope: m, yIntercept: b },
      { slope: -1, yIntercept: c },
    ),
    content: `${grid}. ${rule}. 가로 한 칸은 $${w}$초이고 세로 한 칸은 $1\\,\\mathrm{m}$이다. 두 길을 가로지르는 같은 기준선에서 동쪽은 양수로, 서쪽은 음수로 나타낸다.\n\n${condition}. ${ask}.`,
    steps: [
      `가로와 세로를 모두 칸 수로 읽고 가로를 $x$, 세로를 $y$라고 한다. 동쪽으로 가는 로봇 (가)의 위치는 시간이 지날수록 커지므로 오른쪽 위로 향하는 직선이 (가)의 기록이다. 이 직선은 두 점 ${readSlope}이고 $y$절편이 $${b}$이므로 식은 $y=${coefficient(m)}x+${b}$이다.`,
      `서쪽으로 가는 로봇 (나)의 직선은 두 점 $(0,${c})$, $(${c},0)$을 지난다. 따라서 기울기는 $(0-${c})\\div(${c}-0)=-1$이고 식은 $y=${c}-x$이다.`,
      `가로 한 칸은 $${w}$초이므로 출발 후 $t$초일 때 $x=\\dfrac{t}{${w}}$이다. 세로 한 칸은 $1\\,\\mathrm{m}$이므로 두 로봇의 위치를 미터 단위로 나타내면 (가)는 $${m}\\times\\dfrac{t}{${w}}+${b}=\\dfrac{${coefficient(m)}t+${shift}}{${w}}$, (나)는 $${c}-\\dfrac{t}{${w}}=\\dfrac{${base}-t}{${w}}$이다.`,
      `(가)는 항상 기준선 동쪽에 있으므로 위치가 곧 기준선까지의 거리이다. (나)는 $t=${base}$일 때 기준선을 지나간다. 이때 (나)의 거리는 $0$이고 (가)의 거리는 양수여서 조건을 만족할 수 없다. 지나가기 전과 후에는 위치의 부호가 달라지므로 (나)의 거리를 나누어 구한다.`,
      `$0<t<${base}$일 때 (나)의 남은 거리는 $\\dfrac{${base}-t}{${w}}$이다. 두 거리의 관계에서 양변에 $${w}$를 곱하면 $${coefficient(m)}t+${shift}=k(${base}-t)$이다. 양변에 $${coefficient(m)}(${base}-t)$를 더하면 왼쪽은 $${N}$이 되므로 $(k+${m})(${base}-t)=${n}$이다. 따라서 $t=${base}-\\dfrac{${n}}{k+${m}}$이다.`,
      `$t>${base}$일 때 (나)는 기준선 서쪽에 있다. 위치의 부호를 바꾸면 거리는 $\\dfrac{t-${base}}{${w}}$이므로 $${coefficient(m)}t+${shift}=k(t-${base})$이다. 양변에서 $${coefficient(m)}(t-${base})$를 빼면 $(k-${m})(t-${base})=${n}$이다. 이때 $t-${base}>0$이므로 $k>${m}$이고 $t=${base}+\\dfrac{${n}}{k-${m}}$이다.`,
      `각 구간에서 시각은 많아야 하나이므로 두 번이 되려면 두 구간에서 한 번씩 나와야 한다. 두 시각이 자연수이면 $${base}$와의 차가 모두 양의 정수이다. 따라서 $k-${m}$과 $k+${m}$은 모두 $${n}$의 양의 약수이고 두 약수의 차는 $${2 * m}$이다.`,
      `작은 수부터 곱이 $${n}$인 짝을 찾으면 ${differences}이다. 작은 쪽이 $${Math.floor(Math.sqrt(n)) + 1}$ 이상이면 두 수의 곱이 적어도 $${Math.floor(Math.sqrt(n)) + 1}^2=${(Math.floor(Math.sqrt(n)) + 1) ** 2}$이 되어 $${n}$보다 크므로 빠진 짝은 없다.`,
      `따라서 양의 약수는 ${list(divs)}이다. 이 중 작은 약수에 $${2 * m}$을 더한 값도 약수인 짝은 ${pairs.map((d) => `$(${d},${d + 2 * m})$`).join(", ")}이다. 작은 수가 $k-${m}$이므로 여기에 $${m}$을 더하면 $k$를 얻는다. 두 식에서 구한 시각이 각각 해당 구간에 속하는지 확인한다.`,
      ...checks,
      `두 구간의 식에서 나오는 모든 짝을 확인했고 각 구간에 다른 해는 없다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        "두 직선의 식을 구하고 시간 단위에 맞게 두 로봇의 위치를 나타낸다.",
        "모눈의 두 점을 읽어 한 직선의 식을 구한다.",
        "가로축을 초 단위로 바꿔 두 속력을 직접 구해도 된다.",
        "거리의 비와 두 직선의 기울기의 비를 같다고 본다.",
      ),
      mark(
        `$${base}$초를 경계로 위치의 부호를 처리하고 양쪽에서 시각을 하나씩 구할 조건을 세운다.`,
        "한 구간에서 거리의 조건을 올바른 일차방정식으로 나타낸다.",
        "분모를 없애기 전의 거리로 직접 두 식을 풀어도 된다.",
        "기준선 서쪽에서 음수인 위치를 그대로 거리로 쓴다.",
      ),
      mark(
        `차가 $${2 * m}$인 $${n}$의 양의 약수 쌍을 빠짐없이 찾고 각 시각의 범위를 확인한다.`,
        "시각이 자연수라는 조건에서 한쪽의 약수 조건을 이끌어 낸다.",
        "앞 시각으로 가능한 자연수를 모두 대입하고 뒤 시각의 존재와 정수 여부를 확인해도 된다.",
        "약수 조건만 확인하고 첫 시각이 양수인지 점검하지 않는다.",
      ),
    ],
  };
}

export const markerDistances = advanced({
  id: "reasoning-m2-marker-distances",
  section: applicationSection,
  title: "두 로봇과 기준선 사이의 거리",
  insight:
    "위치에서 거리를 구할 때 기준선을 지나는 순간의 앞뒤를 나눈다. 각 구간에서 한 번씩이라는 조건과 두 시각이 자연수라는 조건을 동시에 만족시켜야 한다.",
  cases: data.map(make),
  solve(content, spec) {
    const lines = readGridLines(spec, 2),
      up = lines.find((l) => l.slope > 0),
      down = lines.find((l) => l.slope < 0);
    if (
      !up ||
      !down ||
      down.slope !== -1 ||
      !Number.isInteger(up.slope) ||
      up.yIntercept <= 0 ||
      down.yIntercept <= 0
    )
      throw Error("가로축을 지나는 방향을 확인하세요.");
    const [, , [rate]] = read(
      content.replace(".\n\n", ". "),
      undefined,
      grid,
      rule,
      /^가로 한 칸은 \$([2-9]|1[0-3])\$초이고 세로 한 칸은 \$1\\,\\mathrm\{m\}\$이다$/,
      "두 길을 가로지르는 같은 기준선에서 동쪽은 양수로, 서쪽은 음수로 나타낸다",
      ...condition.split(". "),
      ask,
    );
    const w = Number(rate),
      end = w * down.yIntercept;
    const matches: string[] = [];
    // On either side of the crossing, an equality of linear functions can
    // hold at most once (their constants have opposite signs on the right).
    // Enumerate every integer second before the crossing. Then chase the
    // scaled gap after the crossing one second at a time, without divisors.
    for (let t = 1; t < end; t++) {
      const high = up.slope * t + up.yIntercept * w,
        low = end - t;
      if (high % low !== 0) continue;
      const k = high / low;
      if (k <= up.slope) continue;
      let s = end,
        delta = up.slope * end + up.yIntercept * w;
      while (delta > 0) {
        s++;
        delta -= k - up.slope;
      }
      if (delta === 0) matches.push(when(k, t, s));
    }
    if (!matches.length) throw Error("자연수인 두 시각이 없습니다.");
    return matches.join(", ");
  },
});
