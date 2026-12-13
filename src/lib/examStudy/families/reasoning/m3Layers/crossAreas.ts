import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  layer,
  mark,
  pairs,
  point,
  prompt,
  roman,
  segment,
  triangles,
} from "./shared";
const [ac, bd, ao, bo, oc, od] = ["AC", "BD", "AO", "BO", "OC", "OD"].map(
  segment,
);
const [front, right, back, left] = ["AOB", "BOC", "COD", "DOA"].map(roman);
const O = point("O");

const question = prompt(
  `볼록사각형 $${roman("ABCD")}$의 두 대각선이 점 ${O}에서 만나고 $${angle("AOB")}=${deg(30)}$이다. $${ac}=#$이고 사각형의 넓이는 $#$이다. 두 삼각형 $${front}$, $${back}$의 넓이는 순서 없이 $#$, $#$이다. $${ao}<${oc}$일 때 가능한 $(${ao},${bo})$를 모두 구하고 그 이유를 설명하시오.`,
);

// Split both diagonals in n units, with different physical lengths per
// unit. The order of the given areas and of the missing ones is unknown.
const settings = [
  [5, 1, 1, 2, 4],
  [7, 2, 2, 4, 2],
  [9, 4, 4, 2, 6],
  [6, 1, 3, 4, 2],
  [8, 3, 4, 2, 6],
  [10, 2, 5, 6, 2],
  [5, 1, 2, 2, 6],
  [8, 1, 3, 4, 2],
  [9, 2, 4, 2, 4],
  [7, 1, 5, 2, 4],
  [9, 2, 6, 4, 2],
  [10, 1, 6, 2, 6],
] as const;

function ordered(rows: number[][]) {
  return pairs(rows.sort(([a, b], [c, d]) => a - c || b - d));
}

function make([n, i, j, k, l]: (typeof settings)[number]): ReasoningCase {
  const a = k * n,
    b = l * n,
    unit = (k * l) / 4,
    total = (a * b) / 4;
  const small = i * j * unit,
    big = (n - i) * (n - j) * unit;
  const u = i * (n - j) * unit,
    v = (n - i) * j * unit;
  const sum = u + v,
    product = u * v;
  const rows: number[][] = [],
    steps: string[] = [],
    checks: string[] = [];
  let atMiddle = false;
  for (const p of [small, big]) {
    for (const x of new Set([u, v])) {
      const y = sum - x,
        r = (a * (p + y)) / total,
        s = (b * (p + x)) / total;
      const prefix = `$p=${p}$, $x=${x}$이면 $y=${sum}-${x}=${y}$이고 $${ao}=${a}\\times\\frac{${p}+${y}}{${total}}=${r}$`;
      if (2 * r >= a) {
        steps.push(
          `${prefix}이다. $${r}${2 * r === a ? "=" : ">"}${a / 2}$이므로 뺀다.`,
        );
        if (2 * r === a) atMiddle = true;
        continue;
      }
      steps.push(
        `${prefix}이므로 $${ao}<${a / 2}$이다. $${bo}=${b}\\times\\frac{${p}+${x}}{${total}}=${s}$이다.`,
      );
      rows.push([r, s]);
      checks.push(
        `$(${r},${s})$에서 $${oc}=${a}-${r}=${a - r}$, $${od}=${b}-${s}=${b - s}$이다. 따라서 $${r}\\times ${s}\\div 4=${p}$, $${a - r}\\times ${b - s}\\div 4=${small + big - p}$이다.`,
      );
    }
  }
  const answer = ordered(rows);
  return {
    parameters: { ac: a, total, areas: [small, big] },
    content: question.print(a, total, small, big),
    answer,
    branch:
      u === v
        ? "나머지 두 넓이가 같음"
        : atMiddle
          ? "대각선 중점 제외"
          : 2 * j > n
            ? "두 넓이의 순서 모두 가능"
            : "작은 넓이만 앞에 옴",
    steps: [
      `두 대각선이 이루는 예각이 $${deg(30)}$이고 $\\sin ${deg(30)}=\\frac{1}{2}$이다. 사각형의 넓이는 $\\frac12\\times ${a}\\times ${bd}\\times\\frac12=${total}$이므로 $${bd}=4\\times ${total}\\div ${a}=${b}$이다.`,
      `삼각형 $${front}$, $${right}$, $${back}$, $${left}$의 넓이를 차례로 $p,x,q,y$라 한다. ${point("B")}에서의 높이가 같아 $p:x=${ao}:${oc}$이다. ${point("D")}에서도 마찬가지로 $y:q=${ao}:${oc}$이다. 따라서 $pq=xy$이다.`,
      `$x+y=${total}-${small}-${big}=${sum}$이고 $xy=${small}\\times ${big}=${product}$이다. $y=${sum}-x$를 넣어 $x(${sum}-x)=${product}$을 얻는다. 따라서 $x^2-${sum}x+${product}=0$이다.`,
      `$${u}+${v}=${sum}$, $${u}\\times ${v}=${product}$이므로 $(x-${u})(x-${v})=0$이다. ${u === v ? `두 근이 같아 $x=y=${u}$뿐이다.` : `$(x,y)$는 $(${u},${v})$ 또는 $(${v},${u})$이다.`} $p$는 $${small}$과 $${big}$을 모두 살핀다.`,
      `앞 항끼리, 뒤 항끼리 더하면 $(p+y):(x+q)=${ao}:${oc}$이다. 다른 대각선에서도 $(p+x):(y+q)=${bo}:${od}$이다. 따라서 $${ao}=${a}\\times\\frac{p+y}{${total}}$, $${bo}=${b}\\times\\frac{p+x}{${total}}$이다. 이때 $${ao}<${a}\\div 2=${a / 2}$이다.`,
      ...steps,
      `구한 대로 두 대각선을 $${deg(30)}$로 교차시키면 넓이가 $${a}\\times ${b}\\div 4=${total}$인 볼록사각형이 된다. 맞꼭지각이 같아 두 삼각형의 넓이는 각각 두 변의 곱의 $\\frac14$이다.`,
      ...checks,
      `모든 순서를 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `대각선 $${bd}=${b}$를 구하고 네 넓이의 관계 $pq=xy$를 밝혔다.`,
        `$x+y=${sum}$을 얻었다.`,
        "각 삼각형의 넓이를 두 대각선 조각의 곱으로 써서 마주 보는 넓이의 곱을 비교했다.",
        "교점이 두 대각선을 각각 이등분한다고 가정했다.",
      ),
      mark(
        `합 $${sum}$과 곱 $${product}$으로 나머지 두 넓이를 구하고 두 순서를 따졌다.`,
        "나머지 두 넓이가 만족하는 이차방정식을 세웠다.",
        "대각선을 나누는 비를 문자로 두고 마주 보는 두 삼각형의 넓이에서 두 식을 세웠다.",
        u === v
          ? "같은 넓이를 맞바꾼 것을 다른 경우로 세었다."
          : "작은 넓이가 어느 삼각형인지 미리 정했다.",
      ),
      mark(
        `$${ao}<${a / 2}$인 경우를 남겨 원래 두 넓이 $${small}$, $${big}$를 검산했다.`,
        "넓이비 한 가지를 대각선 조각의 길이비로 바꾸었다.",
        `한 대각선의 조각을 먼저 구하고 $${ao}\\times ${bo}=4p$에서 나머지를 구했다.`,
        atMiddle
          ? "교점이 정확히 중점인 경우를 포함했다."
          : "넓이 순서를 바꿀 때 길이의 대소를 다시 확인하지 않았다.",
      ),
    ],
  };
}

export const crossAreas = layer({
  id: "reasoning-m3-layers-cross-areas",
  section: triangles,
  difficulty: "심화상",
  geometryPoints: "ABCDO",
  title: "사각형의 대각선과 두 삼각형",
  insight:
    "서로 다른 밑변으로 넓이비를 비교하여 알려지지 않은 넓이를 복원하고 두 쌍의 순서와 대각선의 중점에 따른 제약을 함께 처리해야 한다.",
  cases: settings.map(make),
  solve(text, figure) {
    const [a, total, u, v] = question.read(text, figure);
    const rows: number[][] = [];
    // Let AO=r. Then BO=4p/r and OD=4q/(a-r). Use the known sum of
    // those lengths. Test all real roots before the strict midpoint cut.
    for (const [p, q] of [
      [u, v],
      [v, u],
    ]) {
      const coefficient = a * (p - q + total);
      const delta = coefficient ** 2 - 4 * total * p * a * a;
      if (delta < 0) continue;
      for (const sign of delta === 0 ? [1] : [-1, 1]) {
        const r = (coefficient + sign * Math.sqrt(delta)) / (2 * total);
        if (r <= 0 || 2 * r >= a) continue;
        const s = (4 * p) / r;
        if (
          s >= (4 * total) / a ||
          !Number.isInteger(r) ||
          !Number.isInteger(s)
        )
          throw Error("대각선의 길이 재확인");
        rows.push([r, s]);
      }
    }
    if (!rows.length) throw Error("삼각형의 넓이를 확인할 수 없습니다.");
    return ordered(rows);
  },
});
