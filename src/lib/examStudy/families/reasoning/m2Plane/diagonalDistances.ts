import type { ReasoningCase } from "../types";
import {
  gcd,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  ray,
  roman,
  segment,
  special,
} from "./common";

const [O, P, Q, R, S] = [..."OPQRS"].map(point);
const [ac, bd, oa, ob, op, oq, pr, qs, ap, bq] = [
  "AC",
  "BD",
  "OA",
  "OB",
  "OP",
  "OQ",
  "PR",
  "QS",
  "AP",
  "BQ",
].map(segment);
const measures = {
  대각선: `$${ac}=#$, $${bd}=#$이다`,
  합차: `$${ac}+${bd}=#$, $${ac}-${bd}=#$이다`,
  비합: `$${ac}:${bd}=#:#$이고 두 대각선 길이의 합은 $#$이다`,
};
const conditions = {
  합: "합은",
  차: "차는",
  최대: "최댓값은",
  최소: "최솟값은",
};
const prompt = questions(
  ["대각선", "합차", "비합"],
  ["합", "차", "최대", "최소"],
  ["길이"],
  (size, kind) =>
    `마름모 $${roman("ABCD")}$의 두 대각선의 교점을 ${O}라 한다. ${measures[size]}. 반직선 ${["OA", "OB", "OC", "OD"].map((a) => `$${ray(a)}$`).join(", ")} 위에 각각 ${P}, ${Q}, ${R}, ${S}를 잡아 직사각형 $${roman("PQRS")}$를 만든다. 원래 꼭짓점과 겹쳐도 된다. 두 길이 $${ap}$, $${bq}$의 ${conditions[kind]} $#$일 때 가능한 $${pr}$의 길이를 모두 구하고 그 이유를 설명하시오.`,
);
const records = [
  [11, 5, 16],
  [13, 5, 3],
  [12, 7, 3],
  [14, 6, 3],
  [16, 8, 12],
  [15, 7, 8],
  [9, 2, 9],
  [13, 4, 6],
  [10, 4, 6],
  [12, 3, 5],
  [17, 5, 6],
  [16, 6, 5],
] as const;
function make([a, b, m]: (typeof records)[number], i: number): ReasoningCase {
  const { a: size, b: kind, print } = prompt.at(i);
  const g = gcd(a, b),
    p = a / g,
    q = b / g,
    total = a + b,
    gap = a - b;
  const diag =
    size === "대각선"
      ? [2 * a, 2 * b]
      : size === "합차"
        ? [2 * total, 2 * gap]
        : [p, q, 2 * total];
  const initial =
    size === "대각선"
      ? `두 대각선이 서로를 이등분하므로 $${oa}=${2 * a}\\div 2=${a}$, $${ob}=${2 * b}\\div 2=${b}$이다.`
      : size === "합차"
        ? `두 대각선 길이의 합에 차를 더하면 $2${ac}=${2 * total}+${2 * gap}=${4 * a}$이다. $${ac}=${4 * a}\\div 2=${2 * a}$이고 $${bd}=${2 * total}-${2 * a}=${2 * b}$이다. 교점에서 반으로 나뉘므로 $${oa}=${2 * a}\\div 2=${a}$, $${ob}=${2 * b}\\div 2=${b}$이다.`
        : `마름모의 대각선은 서로를 이등분하므로 $${oa}+${ob}=${2 * total}\\div 2=${total}$이고 그 비는 $${p}:${q}$이다. $${p}+${q}=${p + q}$몫이므로 한 몫은 $${total}\\div ${p + q}=${g}$이다. 따라서 $${oa}=${g}\\times ${p}=${a}$, $${ob}=${g}\\times ${q}=${b}$이다.`;
  const steps: string[] = [],
    values: number[] = [];
  let interval = "";
  if (kind === "합" || kind === "차") {
    steps.push(
      `두 기준 길이의 합은 $${a}+${b}=${total}$이고 차는 $${a}-${b}=${gap}$이다. $x$가 $${b}$와 $${a}$ 중 어느 쪽에 있는지에 따라 두 거리를 나타낸다.`,
    );
    if (kind === "합") {
      const near = (total - m) / 2,
        far = (total + m) / 2;
      steps.push(
        `$0<x<${b}$이면 합은 $(${a}-x)+(${b}-x)=${total}-2x$이다. $${total}-2x=${m}$이면 $2x=${total}-${m}=${2 * near}$이므로 $x=${2 * near}\\div 2=${near}$이다. ${near === 0 ? "직사각형의 대각선 길이가 $0$이 되므로 제외한다." : near === b ? `$x=${b}$는 다음 구간에 포함한다.` : `$0<${near}<${b}$이므로 가능하다.`}`,
        `$${b}\\le x\\le ${a}$이면 합은 $(${a}-x)+(x-${b})=${gap}$이다. ${gap === m ? "주어진 값과 일치하므로 양 끝을 포함하여 모두 가능하다." : `$${gap}\\ne ${m}$이므로 이 구간에서는 해가 없다.`}`,
        `$x>${a}$이면 합은 $(x-${a})+(x-${b})=2x-${total}$이다. $2x-${total}=${m}$에서 $2x=${total}+${m}=${2 * far}$이고 $x=${2 * far}\\div 2=${far}$이다. ${far === a ? `$x=${a}$는 이미 앞에서 포함했다.` : `$${far}>${a}$이므로 가능하다.`}`,
      );
      if (m === gap) interval = `$${2 * b}\\le ${pr}\\le ${2 * a}$`;
      else {
        if (near > 0) values.push(near);
        values.push(far);
      }
    } else {
      const lo = (total - m) / 2,
        hi = (total + m) / 2;
      steps.push(
        `$0<x\\le ${b}$이면 큰 길이에서 작은 길이를 빼면 $(${a}-x)-(${b}-x)=${gap}$이다. $x\\ge ${a}$이면 $(x-${b})-(x-${a})=${gap}$이다. ${m === gap ? "두 구간 모두 주어진 차와 일치한다." : `$${gap}\\ne ${m}$이므로 두 구간 모두 제외한다.`}`,
        `$${b}<x<${a}$이면 두 길이는 $${a}-x$, $x-${b}$이다. 앞에서 뒤를 빼면 $${total}-2x$이다. 차가 $${m}$이므로 $${total}-2x=${m}$ 또는 $${total}-2x=-${m}$이다.`,
        `첫 식에서는 $2x=${total}-${m}=${2 * lo}$이므로 $x=${2 * lo}\\div 2=${lo}$이다. 둘째 식에서는 $2x=${total}+${m}=${2 * hi}$이므로 $x=${2 * hi}\\div 2=${hi}$이다. ${m === gap ? `두 값은 $${b}$와 $${a}$이므로 두 끝점 사이에는 해가 없다.` : `$${b}<${lo}<${hi}<${a}$이므로 두 값이 모두 가능하다.`}`,
      );
      if (m === gap)
        interval = `$0<${pr}\\le ${2 * b}$ 또는 $${pr}\\ge ${2 * a}$`;
      else values.push(lo, hi);
    }
    if (interval)
      steps.push(
        `두 끝에서 거리는 순서만 다르고 $0$, $${gap}$이므로 ${conditions[kind]} $${m}$이다. $x$의 범위에 $2$를 곱하면 $2\\times ${b}=${2 * b}$, $2\\times ${a}=${2 * a}$가 경계가 된다.`,
      );
    for (const x of values) {
      const r = Math.abs(a - x),
        s = Math.abs(b - x);
      steps.push(
        `$x=${x}$일 때 $${ap}=${Math.max(a, x)}-${Math.min(a, x)}=${r}$, $${bq}=${Math.max(b, x)}-${Math.min(b, x)}=${s}$이다. $${kind === "합" ? `${r}+${s}` : `${Math.max(r, s)}-${Math.min(r, s)}`}=${m}$이므로 $${pr}=2\\times ${x}=${2 * x}$이다.`,
      );
    }
  } else {
    steps.push(
      `${conditions[kind]} $${m}$이므로 적어도 한 길이가 $${m}$이어야 한다. $${ap}=${m}$이면 $x=${a}-${m}=${a - m}$ 또는 $x=${a}+${m}=${a + m}$이다. $${bq}=${m}$이면 $x=${b}-${m}=${b - m}$ 또는 $x=${b}+${m}=${b + m}$이다.`,
    );
    const candidates = [a - m, a + m, b - m, b + m];
    if (new Set(candidates).size < 4)
      steps.push(
        `$${a}-${m}=${b}+${m}=${a - m}$이므로 이 값은 한 번만 조사한다.`,
      );
    for (const x of [...new Set(candidates)].sort((a, b) => a - b)) {
      if (x <= 0) {
        steps.push(
          `$x=${x}\\le 0$이면 대각선의 절반이 양수가 아니므로 제외한다.`,
        );
        continue;
      }
      const r = Math.abs(a - x),
        s = Math.abs(b - x),
        test = kind === "최대" ? Math.max(r, s) : Math.min(r, s);
      steps.push(
        `$x=${x}$이면 $${ap}=${Math.max(a, x)}-${Math.min(a, x)}=${r}$이고 $${bq}=${Math.max(b, x)}-${Math.min(b, x)}=${s}$이다. ${conditions[kind]} $${test}$${test === m ? `이므로 $${pr}=2\\times ${x}=${2 * x}$는 가능하다.` : `로 $${m}$과 다르므로 제외한다.`}`,
      );
      if (test === m) values.push(x);
    }
  }
  const answer = interval || values.map((x) => `$${pr}=${2 * x}$`).join(", ");

  return {
    parameters: { diagonals: [size, ...diag], measurement: [kind, m] },
    branch:
      kind === "합"
        ? "두 길이의 합을 세 위치에서 비교"
        : kind === "차"
          ? "큰 쪽을 바꾸어 차를 조사"
          : kind === "최대"
            ? "다른 길이가 더 크지 않은지 확인"
            : "다른 길이가 더 작지 않은지 확인",
    content: print(...diag, m),
    answer,
    steps: [
      initial,
      `직사각형의 두 대각선은 길이가 같고 서로를 이등분한다. 두 대각선이 ${O}에서 만나므로 $${op}=${oq}=x$로 놓으면 $x>0$이고 $${pr}=${qs}=2x$이다.`,
      `한 반직선 위의 두 점 사이 거리는 시작점에서 잰 두 길이의 차이다. 따라서 $${ap}$는 $${a}$와 $x$의 차, $${bq}$는 $${b}$와 $x$의 차이다.`,
      ...steps,
      `거꾸로 허용된 $x$마다 네 반직선에서 ${O}와 거리가 $x$인 점을 잡으면 두 대각선이 서로를 이등분하므로 평행사변형이다. 두 대각선의 길이가 같아 직사각형이고, 마름모의 대각선을 따라 그려 두 대각선이 수직이므로 정사각형이기도 하다. 정사각형도 직사각형에 포함된다.`,
      `다른 길이는 주어진 조건을 만족하지 못하므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${oa}=${a}$, $${ob}=${b}$를 구하고 $${op}=${oq}=x$로 놓은 이유를 밝혔다.`,
        `마름모의 대각선을 반으로 나누어 $${oa}=${a}$를 얻었다.`,
        `대각선 전체 길이를 미지수로 놓아 두 거리가 각각 $${2 * a}$, $${2 * b}$와 미지수의 차의 절반임을 보였다.`,
        `원래 대각선의 길이가 서로 달라 $${op}=${oq}$가 될 수 없다고 판단했다.`,
      ),
      mark(
        `두 기준 $${b}$, $${a}$에 대한 거리를 이용해 ${conditions[kind].slice(0, -1)} 조건 $${m}$을 만족하는 모든 후보를 확인했다.`,
        `$x$가 $${b}$보다 작은 경우 두 거리를 바르게 나타냈다.`,
        `두 기준 길이 $${b}$, $${a}$를 한 수직선에 표시해 길이의 순서와 ${conditions[kind].slice(0, -1)} 조건 $${m}$을 대조했다.`,
        `$x>${a}$인 경우에도 $${ap}=${a}-x$를 그대로 썼다.`,
      ),
      mark(
        `구한 점들이 직사각형을 이룸을 보였다. 그 결과는 ${answer}이다.`,
        `조건의 값 $${m}$에 맞는 후보 하나에서 $${pr}=2x$를 적용했다.`,
        `네 반직선에 $x$씩 표시하고 직각삼각형의 합동으로 정사각형이 되며 $${pr}=2x$임을 보였다.`,
        `${answer}에서 한 길이를 반으로 줄여 그것을 대각선 전체로 잘못 적었다.`,
      ),
    ],
  };
}
export const diagonalDistances = plane({
  id: "reasoning-m2-plane-diagonal-distances",
  section: special,
  difficulty: "심화중",
  geometryPoints: "ABCDOPQRS",
  title: "마름모와 직사각형의 꼭짓점 사이 거리",
  insight:
    "두 대각선의 절반이 같은 이유를 찾아 네 점의 위치를 한 길이로 나타낸다. 길이가 바뀌어도 조건의 값이 일정한 구간과 꼭짓점이 겹치는 경계를 확인해야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const { a, b, values } = prompt.read(content, figure);
    const [u, v, w] = values,
      m = values.at(-1)!;
    // Use the FULL new diagonal as unknown. Break the two distance
    // functions only at a zero or at their crossing. On every piece the
    // requested quantity is affine, possibly constant at the target.
    const scale = a === "비합" ? u + v : a === "합차" ? 2 : 1;
    const d = a === "비합" ? w * u : a === "합차" ? u + v : u;
    const e = a === "비합" ? w * v : a === "합차" ? u - v : v;
    possible(d > 0 && e > 0);
    const target = 2 * m * scale;
    const evalAt = (t: number) => {
      const x = Math.abs(t - d),
        y = Math.abs(t - e);
      return (
        (b === "합"
          ? x + y
          : b === "차"
            ? Math.abs(x - y)
            : b === "최대"
              ? Math.max(x, y)
              : Math.min(x, y)) - target
      );
    };
    const events = [
      0,
      Math.min(d, e),
      (d + e) / 2,
      Math.max(d, e),
      Math.max(d, e) + target + 1,
    ];
    const pieces: [number, number][] = [];
    for (let i = 1; i < events.length; i++) {
      const l = events[i - 1],
        r = events[i],
        lo = evalAt(l),
        hi = evalAt(r);
      if (lo === 0 && hi === 0)
        pieces.push([l, i === events.length - 1 ? Infinity : r]);
      else if (lo !== hi && lo * hi <= 0) {
        const root = l - ((r - l) * lo) / (hi - lo);
        if (root > 0) pieces.push([root, root]);
      }
    }
    const merged: [number, number][] = [];
    for (const [l, r] of pieces) {
      const prev = merged.at(-1);
      if (prev && prev[1] >= l) prev[1] = Math.max(prev[1], r);
      else merged.push([l, r]);
    }
    possible(merged.length > 0);
    const length = (x: number) => ratio(2 * x, 2 * scale);
    return merged
      .map(([l, r]) =>
        l === r
          ? `$${pr}=${length(l)}$`
          : r === Infinity
            ? `$${pr}\\ge ${length(l)}$`
            : `$${l ? length(l) + "\\le " : "0<"}${pr}\\le ${length(r)}$`,
      )
      .join(merged.every(([l, r]) => l === r) ? ", " : " 또는 ");
  },
});
