import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction, tuples } from "../middle/shared";
import { readText } from "./printed";

// The two recorded acute angles are unordered. Last columns give the ratio
// of the outer sectors, or just their (unsigned) difference in degrees.
const problems = [
  [35, 50, 50, 2, 3],
  [45, 75, 100, 20],
  [30, 75, 95, 3, 2],
  [25, 45, 80, 30],
  [25, 65, 120, 3, 2],
  [35, 55, 55, 25],
  [45, 70, 85, 3, 1],
  [45, 55, 90, 10],
  [45, 50, 125, 1, 4],
  [30, 70, 125, 35],
  [30, 60, 120, 1, 2],
  [55, 70, 115, 40],
  [30, 75, 105, 1, 2],
  [20, 55, 80, 15],
  [60, 70, 110, 2, 3],
  [45, 85, 75, 25],
] as const;

const angle = (name: string) => `\\angle \\mathrm{${name}}`;
const triangle = (name: string) => `\\triangle \\mathrm{${name}}`;

function make([p, q, apex, r, s]: (typeof problems)[number]): ReasoningCase {
  const relation = s
    ? `$${angle("BAD")}$와 $${angle("EAC")}$의 크기의 비가 $${r}:${s}$`
    : `$${angle("BAD")}$와 $${angle("EAC")}$ 중 큰 각에서 작은 각을 뺀 값이 $${r}^\\circ$`;
  const content = `삼각형 $\\mathrm{ABC}$의 변 $\\overline{\\mathrm{BC}}$ 위에 두 점 $\\mathrm{D}$와 $\\mathrm{E}$를 $\\mathrm{B},\\mathrm{D},\\mathrm{E},\\mathrm{C}$ 순서로 잡고 $\\overline{\\mathrm{AD}}$와 $\\overline{\\mathrm{AE}}$를 그었어.\n\n직선 $\\mathrm{AD}$와 $\\mathrm{AE}$가 각각 직선 $\\mathrm{BC}$와 만나서 이루는 예각을 쟀어. $${p}^\\circ$와 $${q}^\\circ$라는 기록만 남고 어느 직선에서 잰 값인지는 지워졌어.\n\n$${angle("BAC")}=${apex}^\\circ$이고 ${relation}인 것은 알고 있어. 두 각 $${angle("ABC")}$와 $${angle("ACB")}$의 크기를 이 순서로 짝지어 도 단위로 모두 구하고, 그 밖에 다른 답이 없는 이유를 설명해 봐.`;
  const base = 180 - apex;
  const choices = [
    [p, q],
    [q, p],
    [p, 180 - q],
    [180 - q, p],
  ];
  const steps = [
    `측정한 예각이 가운데 삼각형의 안쪽인지 바깥쪽인지 모르므로, 먼저 $${triangle("ADE")}$의 두 내각을 살핀다. 각의 크기는 모두 도 단위로 쓰고 $x=${angle("ADE")}$, $y=${angle("AED")}$라 한다.`,
    `두 직선이 만나서 이루는 이웃한 두 각의 합은 $180$이다. 따라서 한쪽 내각은 $${p}$ 또는 $180-${p}=${180 - p}$, 다른 쪽은 $${q}$ 또는 $180-${q}=${180 - q}$이다. 한 내각이 $${180 - p}$이면 다른 내각은 아무리 작아도 $${q}$이다. 이때는 $${180 - p}+${q}=${180 - p + q}>180$이므로 삼각형의 두 내각이 될 수 없다. 남는 $(x,y)$는 순서까지 따져 ${tuples(choices)}뿐이다.`,
    `$b=${angle("ABC")}$, $c=${angle("ACB")}$라 하고 $u=${angle("BAD")}$, $v=${angle("EAC")}$라 한다. $x$는 $${triangle("ABD")}$의 외각이고 $y$는 $${triangle("AEC")}$의 외각이므로 $x=b+u$, $y=c+v$이다. 따라서 $b=x-u$, $c=y-v$이다.`,
    `$${triangle("ABC")}$에서 $b+c=180-${apex}=${base}$이다. 그러므로 $x+y=b+c+u+v$에서 $u+v=x+y-${base}$임을 알 수 있다. $u,v$가 둘 다 양수이고, 이를 뺀 $b,c$도 둘 다 양수여야 네 점이 주어진 순서로 놓인다.`,
  ];
  const pairs: number[][] = [];
  const failures: string[] = [];
  for (const other of [q, 180 - q]) {
    const sum = p + other - base;
    const heading = `$x,y$가 순서에 관계없이 $${p},${other}$이면 $u+v=${p}+${other}-${base}=${sum}$이다.`;
    if (sum <= 0 || (!s && sum <= r)) {
      const why =
        sum <= 0
          ? "양수인 두 각의 합이 될 수 없다."
          : `두 각의 차가 $${r}$이면 작은 각은 $(${sum}-${r})\\div 2=${(sum - r) / 2}$이므로 양수가 아니다.`;
      steps.push(`${heading} ${why} 두 순서 모두 제외한다.`);
      failures.push(`${heading} ${why}`);
      continue;
    }
    const first = s ? (r * sum) / (r + s) : (sum + r) / 2;
    const second = sum - first;
    const splits = s
      ? [[first, second]]
      : [
          [first, second],
          [second, first],
        ];
    const splitReason = s
      ? `$u:v=${r}:${s}$이므로 한 몫은 $${sum}\\div(${r}+${s})=${sum / (r + s)}$이다. 따라서 $u=${sum / (r + s)}\\times ${r}=${first}$, $v=${sum / (r + s)}\\times ${s}=${second}$이다.`
      : `큰 각에서 차를 빼면 작은 각과 같아진다. 작은 각은 $(${sum}-${r})\\div 2=${second}$이고 큰 각은 $${second}+${r}=${first}$이다. 어느 각이 더 큰지 모르므로 $(u,v)$는 ${tuples(splits)} 두 가지다.`;
    const measured =
      other === q
        ? `두 내각이 그대로 측정한 예각이다.`
        : `둔각 $${other}$에 이웃한 예각은 $180-${other}=${q}$이므로 기록과 맞는다.`;
    steps.push(`${heading} ${splitReason} ${measured}`);
    for (const [x, y] of [
      [p, other],
      [other, p],
    ])
      for (const [u, v] of splits) {
        const b = x - u,
          c = y - v;
        const line = `$(x,y)=(${x},${y})$, $(u,v)=(${u},${v})$이면 $b=${x}-${u}=${b}$, $c=${y}-${v}=${c}$이다.`;
        if (b <= 0 || c <= 0) {
          const reject = `${line} $${b <= 0 ? "b" : "c"}$가 $0$ 이하이므로 삼각형이 만들어지지 않는다.`;
          steps.push(reject);
          failures.push(reject);
        } else {
          const middle = 180 - x - y;
          const check = s
            ? `${u}:${v}=${r}:${s}`
            : `${Math.max(u, v)}-${Math.min(u, v)}=${r}`;
          steps.push(
            `${line} 두 값이 양수이고 $${angle("DAE")}=180-${x}-${y}=${middle}$이다. $${u}+${middle}+${v}=${apex}$이고 $${check}$이므로 꼭짓점 $\\mathrm{A}$의 조건도 맞는다.`,
          );
          pairs.push([b, c]);
        }
      }
  }
  if (!pairs.length || !failures.length)
    throw new Error("밑각 후보의 검토가 필요합니다.");
  pairs.sort(([a], [b]) => a - b);
  const answer = tuples(pairs);
  steps.push(
    `남은 각 쌍이 실제로 가능한지 확인한다. 임의의 선분 $\\overline{\\mathrm{BC}}$의 양 끝에서 밑변과 각각 $b,c$만큼의 각을 이루는 두 반직선을 밑변 위쪽에 그린다. $b,c$가 모두 양수이고 $b+c=${base}<180$이므로 두 반직선은 한 점 $\\mathrm{A}$에서 만난다.`,
    `꼭짓점 $\\mathrm{A}$에서 $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{AC}}$를 기준으로 안쪽에 각각 $u,v$만큼 벌어진 반직선을 그린다. 그 사이에 양수인 $${angle("DAE")}$가 남아 두 반직선은 변 $\\overline{\\mathrm{BC}}$와 서로 다른 점에서 만난다. 그 교점은 $\\mathrm{B}$ 쪽부터 차례로 $\\mathrm{D}$와 $\\mathrm{E}$가 된다. 외각의 성질로 다시 $b+u=x$, $c+v=y$가 되어 측정값도 그대로 얻는다.`,
    `두 내각 $x,y$의 순서와 $u,v$의 배정을 모두 확인했으므로 가능한 $(b,c)$는 ${answer}이다.`,
  );
  return {
    parameters: s
      ? { p, q, apex, ratio: [r, s] }
      : { p, q, apex, difference: r },
    branch: s ? "ordered-ratio" : "unsigned-angle-gap",
    content,
    answer,
    steps,
    methods: [
      {
        full: `내각의 합과 이웃한 각의 관계로 한 내각이 $${180 - p}$인 경우를 제외하고 $(x,y)$의 후보가 ${tuples(choices)}뿐임을 보였다.`,
        partial: `측정값 $${q}$에 대응하는 내각은 $${q}$ 또는 $${180 - q}$임을 보였다.`,
        alternative: `$${angle("ADB")}$와 $${angle("AEC")}$가 될 수 있는 각을 기록별로 적고, 그 합이 $180$을 넘어야 가운데 각이 남는다는 조건을 적용했다.`,
        error: `어느 직선에서 잰 값인지 모르는 데도 $${angle("ADE")}=${p}^\\circ$로 고정했다.`,
      },
      {
        full: `두 외각에서 각각 $x=b+u$, $y=c+v$를 얻고 $u+v=x+y-${base}$까지 설명했다.`,
        partial: `삼각형의 내각의 합에서 $b+c=180-${apex}=${base}$임을 보였다.`,
        alternative: `$${angle("DAE")}=180-x-y$를 먼저 계산해 $u+v=${apex}-(180-x-y)$를 얻었다.`,
        error: `$${angle("DAE")}$를 빼지 않아 $u+v=${apex}$라고 잘못 놓았다.`,
      },
      {
        full: `${relation}인 조건에서 $u,v$를 모두 구하고 양수가 아닌 각이 생기는 배정을 제외했다. ${failures[0]}`,
        partial: `$x=${p}$, $y=${180 - q}$일 때 $u+v=${p + 180 - q - base}$임을 구했다.`,
        alternative: s
          ? `두 각을 $${r}$배와 $${s}$배로 나타낸 뒤, 바깥 두 삼각형의 내각의 합을 이용해 배정마다 원래 한 몫을 구했다.`
          : `두 각 중 작은 것을 미지수로 두고 큰 것은 그보다 $${r}$만큼 크게 놓은 뒤, 어느 쪽이 큰지에 따라 두 식을 세워 검사했다.`,
        error: s
          ? `각의 비가 $${r}:${s}$인데 $u,v$를 각각 $${s}$몫, $${r}$몫으로 배분했다.`
          : `차가 $${r}$이라는 이유로 $u$만 더 크다고 보고 $v$가 큰 경우를 뺐다.`,
      },
      {
        full: `가능한 밑각이 ${answer}임을 보이고, 각 쌍으로 그린 삼각형의 두 반직선이 주어진 순서와 측정값을 만족함을 설명했다.`,
        partial: `두 밑각 한 쌍 $(${pairs[0].join(",")})$에 대해 조건을 만족함을 계산으로 확인했다.`,
        alternative: `가운데 삼각형 양옆에 $u,v$만큼씩 더 벌려 변을 그었을 때 두 밑각이 모두 양수가 되어 각 변이 밑변의 연장선과 만남을 보였다.`,
        error: `밑각의 합 $${base}$만 확인하고 $${angle("ABC")}$와 $${angle("ACB")}$의 순서를 구별하지 않았다.`,
      },
    ],
  };
}

// Start with the angle at A on the B side. Its possible denominators divide
// r+s (or 2), since the directions measured against BC and the apex are integral.
// Work in those subunits and check the two side triangles directly.
function solve(text: string, figure?: Record<string, unknown>) {
  const [p, q, apex, ratioLeft, ratioRight, difference] = readText(
    text,
    figure,
    /^삼각형 \$\\mathrm\{ABC\}\$의 변 \$\\overline\{\\mathrm\{BC\}\}\$ 위에 두 점 \$\\mathrm\{D\}\$와 \$\\mathrm\{E\}\$를 \$\\mathrm\{B\},\\mathrm\{D\},\\mathrm\{E\},\\mathrm\{C\}\$ 순서로 잡고 \$\\overline\{\\mathrm\{AD\}\}\$와 \$\\overline\{\\mathrm\{AE\}\}\$를 그었어\.\n\n직선 \$\\mathrm\{AD\}\$와 \$\\mathrm\{AE\}\$가 각각 직선 \$\\mathrm\{BC\}\$와 만나서 이루는 예각을 쟀어\. \$([1-9]\d?)\^\\circ\$와 \$([1-9]\d?)\^\\circ\$라는 기록만 남고 어느 직선에서 잰 값인지는 지워졌어\.\n\n\$\\angle \\mathrm\{BAC\}=([1-9]\d{0,2})\^\\circ\$이고 \$\\angle \\mathrm\{BAD\}\$와 \$\\angle \\mathrm\{EAC\}\$(?:의 크기의 비가 \$([1-9]\d?):([1-9]\d?)\$| 중 큰 각에서 작은 각을 뺀 값이 \$([1-9]\d{0,2})\^\\circ\$)인 것은 알고 있어\. 두 각 \$\\angle \\mathrm\{ABC\}\$와 \$\\angle \\mathrm\{ACB\}\$의 크기를 이 순서로 짝지어 도 단위로 모두 구하고, 그 밖에 다른 답이 없는 이유를 설명해 봐\.$/,
  ).map(Number);
  if (p >= 90 || q >= 90 || apex >= 180)
    throw new Error("주어진 각의 범위를 벗어납니다.");
  const scale = difference ? 2 : ratioLeft + ratioRight;
  const straight = 180 * scale,
    top = apex * scale;
  const results = new Set<number>();
  for (let bad = 1; bad < top; bad++) {
    const angles = difference
      ? [bad + difference * scale, bad - difference * scale]
      : [(bad * ratioRight) / ratioLeft];
    for (const eac of angles) {
      if (!Number.isInteger(eac) || eac <= 0 || bad + eac >= top) continue;
      for (const [atD, atE] of [
        [p, q],
        [q, p],
      ])
        for (const adb of [atD * scale, straight - atD * scale]) {
          const b = straight - bad - adb,
            c = straight - top - b;
          if (b <= 0 || c <= 0) continue;
          const aec = straight - c - eac;
          if (Math.min(aec, straight - aec) === atE * scale) results.add(b);
        }
    }
  }
  if (!results.size) throw new Error("작도할 수 있는 삼각형이 없습니다.");
  return [...results]
    .sort((a, b) => a - b)
    .map(
      (b) => `$(${fraction(b, scale)},${fraction(straight - top - b, scale)})$`,
    )
    .join(", ");
}

export const missingAngles: ReasoningFamily = {
  id: "reasoning-m1-missing-angles",
  grade: "중1",
  section: "삼각형의 내각과 외각",
  difficulty: "심화상",
  title: "위치가 지워진 두 각의 기록",
  insight:
    "두 측정값을 어느 선에 붙일지와 내각이 예각인지 둔각인지를 스스로 정리해야 한다. 외각으로 복원한 각이 양수인지, 실제로 그 순서대로 그릴 수 있는지도 증명해야 한다.",
  cases: problems.map(make),
  solve,
};
