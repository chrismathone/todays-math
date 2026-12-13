import type { ReasoningCase } from "../types";
import {
  gcd,
  mark,
  pairs,
  parallelArea,
  plane,
  point,
  possible,
  questions,
  roman,
  segment,
  triangle,
  tuples,
} from "./common";

const [B, C, D, E, P, Q] = [..."BCDEPQ"].map(point);
const [ac, bc, dc, be, ce, de, ap, aq] = [
  "AC",
  "BC",
  "DC",
  "BE",
  "CE",
  "DE",
  "AP",
  "AQ",
].map(segment);
const [abe, abc, acd, ace, abp, adq] = [
  "ABE",
  "ABC",
  "ACD",
  "ACE",
  "ABP",
  "ADQ",
].map(triangle);
const [poly, middle] = ["ABCD", "APCQ"].map(roman);
const given = {
  부분: `${bc}:${ce}`,
  앞: `${bc}:${be}`,
  뒤: `${ce}:${be}`,
};
const compare = {
  전체: "가운데 사각형과 처음 사각형의 넓이의 비는 $#:#$이다",
  차: "가운데 사각형의 넓이는 두 삼각형의 넓이 차의 $2$배이다",
  작은쪽:
    "가운데 사각형의 넓이는 한 삼각형의 넓이와 같고 다른 삼각형의 넓이보다 크지 않다",
  큰쪽: "가운데 사각형의 넓이는 한 삼각형의 넓이와 같고 다른 삼각형의 넓이보다 작지 않다",
};
const prompt = questions(
  ["부분", "앞", "뒤"],
  ["전체", "차", "작은쪽", "큰쪽"],
  ["위치"],
  (measure, condition) =>
    `볼록사각형 $${poly}$에서 $${bc}$를 ${C} 쪽으로 연장하여 $${de}\\parallel ${ac}$인 점 ${E}를 잡았다. $${given[measure]}=#:#$이다. 변 $${bc}$의 $#$등분점 중 ${B}에서 $i$번째를 ${P}, 변 $${dc}$의 $#$등분점 중 ${D}에서 $j$번째를 ${Q}라 한다. 양 끝점은 세지 않는다. $${ap}$와 $${aq}$로 나눈 세 조각에서 ${compare[condition]}. 가능한 $(i,j)$를 모두 구하고 그 이유를 설명하시오.`,
);
// Mark counts, relative area of one step from either end, and (only
// for the area-ratio prompt) the central part in the same units.
const choices = [
  [5, 6, 3, 2, 11],
  [5, 6, 1, 1, 0],
  [5, 8, 2, 1, 0],
  [4, 5, 3, 2, 0],
  [4, 8, 4, 1, 13],
  [6, 9, 5, 3, 0],
  [7, 9, 1, 1, 0],
  [6, 8, 3, 2, 0],
  [7, 6, 3, 2, 14],
  [6, 10, 2, 1, 0],
  [7, 10, 2, 1, 0],
  [4, 7, 5, 2, 0],
] as const;
const series = (a: number[]) => `$${a.join(",")}$`;
function make(
  [n, m, u, v, mid]: (typeof choices)[number],
  idx: number,
): ReasoningCase {
  const { a: measure, b: condition, print } = prompt.at(idx);
  const L = n * u,
    R = m * v,
    total = L + R,
    g = gcd(L, R),
    l = L / g,
    r = R / g;
  const [p, q] =
    measure === "부분" ? [l, r] : [measure === "앞" ? l : r, l + r];
  const h = gcd(mid, total);
  const extra = condition === "전체" ? [mid / h, total / h] : [];
  const base =
    measure === "부분"
      ? `주어진 비는 $${l}:${r}$이다.`
      : measure === "앞"
        ? `$${be}$의 $${q}$몫 중 $${bc}$가 $${p}$몫이면 $${ce}$는 $${q}-${p}=${r}$몫이다.`
        : `$${be}$의 $${q}$몫 중 $${ce}$가 $${p}$몫이면 $${bc}$는 $${q}-${p}=${l}$몫이다.`;
  const left = Array.from({ length: n - 1 }, (_, i) => u * (i + 1));
  const right = Array.from({ length: m - 1 }, (_, i) => v * (i + 1));
  const both = [...new Set([...left, ...right])].sort((a, b) => a - b);
  const solutions: [number, number][] = [];
  const steps: string[] = [];
  function evaluate(a: number, b: number) {
    const i = left.indexOf(a) + 1,
      j = right.indexOf(b) + 1;
    if (!i || !j)
      return `$(${a},${b})$는 ${!i ? `첫 목록에 $${a}$가` : `둘째 목록에 $${b}$가`} 없어 제외한다.`;
    solutions.push([i, j]);
    return `$(i,j)=(${a}\\div ${u},${b}\\div ${v})=(${i},${j})$이다.`;
  }
  if (condition === "전체") {
    const sum = total - mid;
    steps.push(
      `전체가 $${total}$몫이므로 가운데 넓이는 $${total}\\div ${total / h}\\times ${mid / h}=${h}\\times ${mid / h}=${mid}$몫이다. 양 끝 넓이의 합은 $${total}-${mid}=${sum}$몫이다. 첫 목록에서 하나씩 골라 둘째 넓이를 정한다.`,
    );
    for (const a of left)
      steps.push(
        `첫 넓이가 $${a}$몫이면 둘째는 $${sum}-${a}=${sum - a}$몫이다. ${evaluate(a, sum - a)}`,
      );
  } else {
    const gap = condition === "차",
      small = condition === "작은쪽";
    if (gap) {
      steps.push(
        `두 삼각형의 넓이를 큰 쪽부터 $x$몫, $y$몫이라 한다. 넓이가 같으면 가운데 넓이가 $0$이 되어 불가능하다. 전체가 $x+y+2(x-y)=3x-y=${total}$이므로 $y=3x-${total}$이다.`,
        `$0<y<x$에서 $0<3x-${total}$이므로 $3x>${total}$이다. 또 $3x-${total}<x$이므로 $2x<${total}$이다.`,
      );
    } else {
      steps.push(
        `가운데 사각형과 넓이가 같은 삼각형의 넓이를 $x$몫, 남은 삼각형의 넓이를 $y$몫이라 한다. 전체는 $x+x+y=2x+y=${total}$이므로 $y=${total}-2x$이다. ${small ? `$x\\le y$에서 $x\\le ${total}-2x$이므로 $3x\\le ${total}$이다.` : `$x\\ge y$에서 $x\\ge ${total}-2x$이므로 $3x\\ge ${total}$이다. 또 $y>0$이므로 $2x<${total}$이다.`}`,
      );
    }
    const biggest = both.at(-1)!;
    const low = small
      ? Math.ceil((total - biggest) / 2)
      : gap
        ? Math.floor(total / 3) + 1
        : Math.ceil(total / 3);
    const high = small ? Math.floor(total / 3) : Math.floor((total - 1) / 2);
    const xs = both.filter((z) => low <= z && z <= high);
    const lower = small
      ? `두 목록에서 가장 큰 수도 $${biggest}$이므로 $${total}-2x\\le ${biggest}$이다. 따라서 $2x\\ge ${total}-${biggest}=${total - biggest}$이고 $2\\times ${low - 1}=${2 * (low - 1)}<${total - biggest}\\le ${2 * low}=2\\times ${low}$이다.`
      : `$3\\times ${low - 1}=${3 * (low - 1)}${gap ? "\\le " : "<"}${total}${gap ? "<" : "\\le "}${3 * low}=3\\times ${low}$이다.`;
    const upper = small
      ? `$3\\times ${high}=${3 * high}\\le ${total}<${3 * (high + 1)}=3\\times ${high + 1}$이다.`
      : `$2\\times ${high}=${2 * high}<${total}\\le ${2 * (high + 1)}=2\\times ${high + 1}$이다.`;
    steps.push(
      `${lower} 또 ${upper} 따라서 $${low}\\le x\\le ${high}$이다. 두 목록에서 ${series(xs)}만 남는다.`,
      `$(x,y)$와 $(y,x)$를 대조해 한 칸의 몫으로 나눈다.`,
    );
    for (const x of xs) {
      const y = gap ? 3 * x - total : total - 2 * x;
      const value = gap
        ? `3\\times ${x}-${total}=${3 * x}-${total}`
        : `${total}-2\\times ${x}=${total}-${2 * x}`;
      steps.push(
        `$x=${x}$, $y=${value}=${y}$이다. ${evaluate(x, y)} ${x === y ? "두 수가 같아 순서를 바꾸어도 같다." : evaluate(y, x)}`,
      );
    }
  }

  solutions.sort(([a, b], [c, d]) => a - c || b - d);
  const answer = tuples(solutions);
  const checks = solutions.map(([i, j]) => {
    const a = u * i,
      b = v * j,
      z = total - a - b,
      larger = Math.max(a, b),
      smaller = Math.min(a, b);
    const relation =
      condition === "전체"
        ? `$${z}:${total}=${extra[0]}:${extra[1]}$`
        : condition === "차"
          ? `$2\\times (${larger}-${smaller})=2\\times ${larger - smaller}=${z}$`
          : a === b
            ? `세 넓이가 모두 $${z}$몫`
            : `두 삼각형 중 ${condition === "작은쪽" ? "작은" : "큰"} 쪽도 $${z}$몫`;
    return `$(${i},${j})$이면 $${total}-${a}-${b}=${total - a}-${b}=${z}$몫이다. ${relation}이므로 맞는다.`;
  });
  return {
    parameters: {
      baseRatio: [measure, p, q],
      divisions: [n, m],
      areaRelation: [condition, ...extra],
    },
    branch:
      condition === "전체"
        ? "두 끝의 합을 고정"
        : condition === "차"
          ? "큰 넓이에서 작은 넓이를 복원"
          : condition === "작은쪽"
            ? "작은 넓이가 가운데에도 반복"
            : "큰 넓이가 가운데에도 반복",
    content: print(p, q, n, m, ...extra),
    answer,
    steps: [
      `$${acd}$와 $${ace}$는 밑변 $${ac}$가 공통이고 $${de}\\parallel ${ac}$이므로 높이가 같아 넓이가 같다. $${abc}$를 더하면 사각형 $${poly}$와 $${abe}$의 넓이가 같다.`,
      `$${abc}$와 $${ace}$는 밑변이 한 직선에 있어 높이가 같다. ${base} 따라서 $${abc}$와 $${acd}$의 넓이의 비는 $${l}:${r}$이다.`,
      `등분하기 쉽게 ${g === 1 ? "이 비를 그대로 쓴다." : `두 수에 각각 $${g}$를 곱한다. $${l}\\times ${g}=${L}$, $${r}\\times ${g}=${R}$이다.`} 전체는 $${L}+${R}=${total}$몫이다.`,
      `각 변의 등분점을 ${point("A")}와 이으면 같은 변에 붙은 삼각형은 밑변과 높이가 각각 같아 넓이가 같다. 따라서 $${abp}$의 넓이는 한 칸에 $${L}\\div ${n}=${u}$몫씩 늘고 $${adq}$의 넓이는 한 칸에 $${R}\\div ${m}=${v}$몫씩 는다.`,
      `끝점을 빼면 $1\\le i\\le ${n}-1=${n - 1}$, $1\\le j\\le ${m}-1=${m - 1}$이다. $${abp}$의 넓이를 몫의 수로 적은 첫 목록은 ${series(left)}이고 $${adq}$의 둘째 목록은 ${series(right)}이다. 나머지는 사각형 $${middle}$의 넓이이다.`,
      ...steps,
      "전체에서 두 삼각형의 넓이를 뺀다.",
      ...checks,
      `볼록사각형이므로 세 조각이 모두 생긴다. 가능한 짝은 모두 ${answer}이다.`,
    ],
    methods: [
      mark(
        `평행선을 이용해 $${acd}$와 $${ace}$의 넓이가 같음을 밝히고 두 부분의 넓이의 비 $${l}:${r}$를 구했다.`,
        `$${ac}$를 공통 밑변으로 하는 두 삼각형의 높이가 같음을 지적했다.`,
        `사각형과 $${abe}$의 넓이가 같음을 보인 뒤 전체에서 $${abc}$가 차지하는 비 $${l}:${l + r}$로 나머지 넓이를 구했다.`,
        `$${bc}:${ce}=${l}:${r}$를 길이가 주어지지 않은 $${bc}$와 $${dc}$의 비로 잘못 해석했다.`,
      ),
      mark(
        `두 변에서 한 칸이 차지하는 넓이를 $${u}$몫, $${v}$몫으로 구하고 끝점을 제외한 두 목록을 만들었다.`,
        `$${bc}$의 $${n}$등분점 하나를 옮기면 넓이가 $${u}$몫만큼 달라짐을 보였다.`,
        `두 점에서 ${C} 쪽으로 남은 칸을 세어 가운데 넓이를 $${u}(${n}-i)+${v}(${m}-j)$몫으로 나타냈다.`,
        `두 번째 점을 ${D}에서 세는 대신 ${C}에서 세어 $${m}-j$와 $j$를 바꾸었다.`,
      ),
      mark(
        `전체 $${total}$몫에서 세 넓이의 관계를 만족하는 두 번호를 모두 구하고 검산했다. 그 결과는 ${answer}이다.`,
        `$1\\le i\\le ${n - 1}$, $1\\le j\\le ${m - 1}$에서 주어진 관계에 맞는 한 쌍을 구했다.`,
        `세 넓이를 직접 적은 표로 $${n - 1}\\times ${m - 1}=${(n - 1) * (m - 1)}$개 위치를 모두 확인했다. 그 결과는 ${answer}이다.`,
        `각 변의 등분 수 $${n}$, $${m}$을 마지막으로 쓸 수 있는 번호로 잘못 보아 ${C}를 포함했다.`,
      ),
    ],
  };
}
export const markedCuts = plane({
  id: "reasoning-m2-plane-marked-cuts",
  section: parallelArea,
  difficulty: "심화상",
  geometryPoints: "ABCDEPQ",
  title: "두 변의 등분점으로 나눈 세 조각",
  insight:
    "평행선을 이용해 사각형을 한 삼각형으로 바꿔 두 변의 한 칸이 각각 얼마의 넓이를 차지하는지 알아낸다. 가운데 넓이와 두 끝의 관계를 이용하여 가능한 모든 배치를 증명해야 한다.",
  cases: choices.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [p, q, n, m, h, k],
    } = prompt.read(content, figure);
    const first = a === "뒤" ? q - p : p,
      last = a === "부분" ? q : a === "앞" ? q - p : p;
    possible(first > 0 && last > 0 && n >= 2 && m >= 2);
    // Enumerate marks from the actual sides. In a scaled copy of
    // triangle ABE the cut-off triangles have integral areas. Compute
    // the central piece from the two triangles still attached to C.
    const rows: [number, number][] = [];
    for (let i = 1; i < n; i++)
      for (let j = 1; j < m; j++) {
        const x = first * i * m,
          y = last * j * n;
        const central = first * (n - i) * m + last * (m - j) * n;
        const ok =
          b === "전체"
            ? central * k === (x + central + y) * h
            : b === "차"
              ? central === 2 * Math.abs(x - y)
              : b === "작은쪽"
                ? central === Math.min(x, y)
                : central === Math.max(x, y);
        if (ok) rows.push([i, j]);
      }
    return pairs(rows);
  },
});
