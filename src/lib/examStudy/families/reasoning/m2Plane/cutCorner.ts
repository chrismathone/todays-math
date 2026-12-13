import type { ReasoningCase } from "../types";
import {
  gcd,
  incenter,
  line,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  recover,
  segment,
  triangle,
  tuples,
  type Balance,
} from "./common";

const [A, D, E, I, P, U, V, W] = [..."ADEIPUVW"].map(point);
const [ab, ac, bc, ad, ae, de, dp, du, ep, ev, au, av, bu, cv, bw, cw] = [
  "AB",
  "AC",
  "BC",
  "AD",
  "AE",
  "DE",
  "DP",
  "DU",
  "EP",
  "EV",
  "AU",
  "AV",
  "BU",
  "CV",
  "BW",
  "CW",
].map(segment);
const [abc, ade] = ["ABC", "ADE"].map(triangle);
const facts = {
  둘레: `$${abc}$의 둘레는 $#$이다`,
  밑변: `$${bc}=#$이다`,
  두변합: `$${ab}+${ac}=#$이다`,
  비: `$(${ab}+${ac}):${bc}=#:#$이다`,
};
const shapes = {
  이등변: "두 변의 길이가 같다",
  평균: "세 변의 길이가 모두 다르고 한 변의 길이가 나머지 두 변의 길이의 평균이다",
  두배: "가장 긴 변의 길이가 가장 짧은 변의 길이의 두 배이다",
};
const prompt = questions(
  ["둘레", "밑변", "두변합", "비"],
  ["이등변", "평균", "두배"],
  ["두길이"],
  (kind, shape) =>
    `$${abc}$에서 ${shapes[shape]}. 변 $${ab}$, $${ac}$의 내부에 각각 ${D}, ${E}를 잡았다. 선분 $${de}$가 $${abc}$의 내접원에 접하고 직선 $${line("DE")}$은 ${A}와 내심을 서로 다른 쪽으로 나눈다. $${ade}$의 둘레는 $#$이고 ${facts[kind]}. 가능한 $(${ab},${ac})$를 모두 구하고 그 이유를 설명하시오.`,
);
// Perimeter of the cut-off corner and length of the opposite side.
const cuts = [
  [20, 8],
  [18, 15],
  [14, 10],
  [16, 8],
  [20, 23],
  [12, 24],
  [18, 18],
  [14, 11],
  [26, 10],
  [16, 14],
  [26, 32],
  [8, 28],
] as const;
function make([p, s]: (typeof cuts)[number], i: number): ReasoningCase {
  const { a: kind, b: shape, print } = prompt.at(i);
  const x = p / 2,
    sum = p + s,
    total = sum + s,
    g = gcd(sum, s),
    m = sum / g,
    n = s / g;
  const values =
    kind === "비"
      ? [m, n]
      : [kind === "둘레" ? total : kind === "밑변" ? s : sum];
  const length = {
    둘레: `세 변의 길이를 더하면 $${p}+2${bc}=${total}$이므로 $2${bc}=${total}-${p}=${2 * s}$이고 $${bc}=${2 * s}\\div 2=${s}$이다.`,
    밑변: `주어진 밑변은 $${bc}=${s}$이다.`,
    두변합: `$${sum}=${p}+${bc}$이므로 $${bc}=${sum}-${p}=${s}$이다.`,
    비: `두 길이의 비에서 $(${p}+${bc}):${bc}=${m}:${n}$이다. 따라서 $${n}(${p}+${bc})=${m}${bc}$이고 $(${m}-${n})${bc}=${n}\\times ${p}=${n * p}$이다. $${bc}=${n * p}\\div ${m - n}=${s}$이다.`,
  };
  const steps: string[] = [];
  const choices: [number, number][] = [];
  const keep = (u: number, v: number) => {
    if (choices.some(([a, b]) => a === u && b === v)) {
      steps.push(
        `$u=${u}$, $v=${v}$인 경우는 앞에서 이미 얻었으므로 한 번만 센다.`,
      );
      return;
    }
    const ordered = [s, u, v].sort((a, b) => a - b),
      [lo, mid, hi] = ordered;
    const check =
      shape === "이등변"
        ? `$${lo === mid ? lo : hi}$인 변이 적어도 두 개이다`
        : shape === "평균"
          ? `$${lo}<${mid}<${hi}$이고 $(${lo}+${hi})\\div 2=${lo + hi}\\div 2=${mid}$이다`
          : `$2\\times ${lo}=${hi}$이므로 가장 긴 변은 가장 짧은 변의 두 배이다`;
    steps.push(
      `$${u}>${x}$이고 $${u}+${v}=${sum}$이다. 세 길이는 $${lo}$, $${mid}$, $${hi}$이고 ${check}.`,
    );
    choices.push([u, v]);
    if (u !== v) choices.push([v, u]);
  };
  if (shape === "이등변") {
    steps.push(
      `$u=v$이면 $2u=${sum}$이므로 $u=v=${sum}\\div 2=${sum / 2}$이다.`,
    );
    keep(sum / 2, sum / 2);
    const small = Math.min(p, s),
      large = Math.max(p, s);
    steps.push(
      `밑변과 다른 한 변이 같으면 그 변은 $${s}$이고 남은 길이는 $${sum}-${s}=${p}$이다. 따라서 $u=${small}$, $v=${large}$이다.`,
    );
    if (small <= x)
      steps.push(
        `$${small}+${s}=${small + s}${small === x ? "=" : "<"}${large}$이므로 두 짧은 변을 이어도 긴 변보다 길지 않다. 이 경우는 제외한다.`,
      );
    else keep(small, large);
  } else if (shape === "평균") {
    const mid = total / 3,
      other = sum - mid;
    steps.push(
      `가운데 길이의 두 배가 나머지 두 길이의 합이므로 둘레는 가운데 길이의 세 배이다. 둘레가 $${sum}+${s}=${total}$이므로 가운데 길이는 $${total}\\div 3=${mid}$이다.`,
      `$${s}\\ne ${mid}$이므로 밑변이 가운데일 수 없다. 따라서 $u$, $v$ 중 하나가 $${mid}$이고 다른 하나는 $${sum}-${mid}=${other}$이다.`,
    );
    keep(Math.min(mid, other), Math.max(mid, other));
  } else {
    const first = sum - 2 * s;
    steps.push(
      `밑변이 가장 짧다면 $${s}\\le u\\le v$이고 $v=2\\times ${s}=${2 * s}$이다. 따라서 $u=${sum}-${2 * s}=${first}$이다. ${first < s ? `$${first}<${s}$이므로 이 순서에 어긋난다.` : `$${s}\\le ${first}\\le ${2 * s}$이므로 순서에 맞는다.`}`,
    );
    if (first >= s) keep(first, 2 * s);
    const mid = sum / 3;
    steps.push(
      `밑변이 가운데라면 $u\\le ${s}\\le v$이고 $v=2u$이다. $u+2u=3u=${sum}$에서 $u=${sum}\\div 3=${mid}$, $v=2\\times ${mid}=${2 * mid}$이다. ${mid > s ? `$${mid}>${s}$이므로 제외한다.` : 2 * mid < s ? `$${2 * mid}<${s}$이므로 제외한다.` : `$${mid}\\le ${s}\\le ${2 * mid}$이므로 순서에 맞는다.`}`,
    );
    if (mid <= s && s <= 2 * mid) keep(mid, 2 * mid);
    const last = sum - s / 2;
    steps.push(
      `밑변이 가장 길다면 $u\\le v\\le ${s}$이고 $2u=${s}$이므로 $u=${s}\\div 2=${s / 2}$이다. 따라서 $v=${sum}-${s / 2}=${last}$이다. ${last > s ? `$${last}>${s}$이므로 제외한다.` : `$${s / 2}\\le ${last}\\le ${s}$이므로 순서에 맞는다.`}`,
    );
    if (last <= s) keep(s / 2, last);
  }
  const answer = tuples(choices.sort(([a, b], [c, d]) => a - c || b - d));
  const check =
    kind === "비"
      ? `$${sum}:${s}=${m}:${n}$`
      : kind === "둘레"
        ? `$${sum}+${s}=${total}$`
        : kind === "밑변"
          ? `$${bc}=${s}$`
          : `$${ab}+${ac}=${sum}$`;

  return {
    parameters: { perimeter: p, measure: [kind, ...values], sides: shape },
    branch:
      shape === "이등변"
        ? "같은 두 변의 위치를 나눔"
        : shape === "평균"
          ? "가운데 길이를 먼저 정함"
          : "밑변의 세 순서를 모두 조사",
    content: print(p, ...values),
    answer,
    steps: [
      `잘린 둘레를 원래 변과 연결하기 위해 접점을 표시한다. 내심을 ${I}, 내접원이 $${ab}$, $${ac}$, $${bc}$, $${de}$에 접하는 점을 차례로 ${U}, ${V}, ${W}, ${P}라고 한다.`,
      `접선 위에는 ${P}만 닿으므로 ${U}, ${V}는 ${I} 쪽에 있다. ${A}는 반대쪽이므로 ${D}는 ${A}와 ${U} 사이, ${E}는 ${A}와 ${V} 사이에 있다. 접점 ${P}는 두 교점 사이에 있다.`,
      `두 접점에 그은 반지름은 접선과 수직이다. 빗변 $${segment("DI")}$가 공통이고 반지름이 같은 두 직각삼각형이 합동이므로 $${dp}=${du}$이다. 마찬가지로 $${ep}=${ev}$여서 $${de}=${dp}+${ep}=${du}+${ev}$이다.`,
      `작은 삼각형의 둘레는 $(${ad}+${du})+(${ae}+${ev})=${au}+${av}$이다. $${au}=${av}$이므로 $${au}=${av}=${p}\\div 2=${x}$이다.`,
      `다른 꼭짓점에서도 $${bu}=${bw}$, $${cv}=${cw}$이다. 따라서 $${ab}+${ac}=${p}+${bu}+${cv}=${p}+${bc}$이다. ${length[kind]} 두 변의 합은 $${p}+${s}=${sum}$이다.`,
      `$${ab}$와 $${ac}$를 작은 쪽부터 $u$, $v$라 하여 $u\\le v$로 둔다. $u+v=${sum}>${s}$이고 $v+${s}>u$이다. 나머지 조건 $u+${s}>v$에 $v=${sum}-u$를 대입하면 $2u>${sum}-${s}=${p}$, 곧 $u>${p}\\div 2=${x}$이다.`,
      ...steps,
      `남은 각 삼각형에서 내접원과 $${segment("AI")}$의 교점에 반지름과 수직인 접선을 긋는다. 접점은 ${A}와 ${I} 사이이므로 위에서와 같이 각 변의 접점 ${U}, ${V}에 이르기 전에 이 직선과 만난다. 두 교점 사이에 접점이 있어 작도가 가능하다.`,
      `실제로 ${check}이고 잘린 부분의 둘레는 $${sum}-${s}=${p}$이다. 서로 다른 두 길이는 순서를 바꿔도 모든 조건이 같으므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `내심과 접선의 위치를 보고 $${de}=${du}+${ev}$를 보인 뒤 $${ab}+${ac}-${bc}=${p}$를 얻었다.`,
        `한 꼭짓점에서 두 접선의 길이를 비교해 $${dp}=${du}$를 보였다.`,
        `원래 삼각형의 둘레의 절반에서 $${bc}$를 빼면 $${au}=${x}$임을 접점별로 보이고 이를 두 배 하여 잘린 둘레와 연결했다.`,
        `접점보다 ${D}가 ${A}에 더 가까운데도 $${du}$를 더하지 않고 빼서 작은 둘레 $${p}$를 나타냈다.`,
      ),
      mark(
        `$${bc}=${s}$와 두 변의 합 $${sum}$을 구하고 ${shape === "평균" ? "가운데 길이" : shape === "이등변" ? "길이가 같은 두 변" : "가장 긴 변과 가장 짧은 변"}의 위치를 빠짐없이 따졌다.`,
        `$${ab}+${ac}=${sum}$을 구했다.`,
        `세 변을 각각 $${s}$, $${x}+${bw}$, $${x}+${cw}$로 놓고 두 조각의 합이 $${s}$임을 이용해 같은 짝들을 찾았다.`,
        `$${bc}=${s}$가 반드시 가장 짧다고 단정하여 다른 위치를 따져 보지 않았다.`,
      ),
      mark(
        `$u>${x}$와 접선을 그을 수 있는 이유를 모두 밝히고 순서까지 살펴 ${answer}을 얻었다.`,
        `한 후보에서 두 짧은 변의 합이 나머지 한 변보다 큼을 보였다. 그 후보는 ${tuples([choices[0]])}이다.`,
        `접선의 길이가 모두 양수임을 확인하고 $${au}=${x}$인 내접원에 접선을 그어 각 경우를 실현했다.`,
        `$u=${x}$이면 두 변의 합이 나머지와 같은데도 등호를 허용했다.`,
      ),
    ],
  };
}

export const cutCorner = plane({
  id: "reasoning-m2-plane-cut-corner",
  section: incenter,
  difficulty: "심화상",
  geometryPoints: "ABCDEIPUVW",
  title: "한 꼭짓점 쪽을 잘라 낸 삼각형의 두 변",
  insight:
    "접선의 어느 쪽에 내심이 있는지 살펴 길이를 더할 방향을 정한다. 세 변의 순서에 따른 경우를 나누고 실제로 삼각형과 접선을 모두 구성할 수 있어야 한다.",
  cases: cuts.map(make),
  solve(content, figure) {
    const {
      a: kind,
      b: shape,
      values: [p, m, n],
    } = prompt.read(content, figure);
    // Work in integer units for the opposite side. Each possible
    // equality is a separate linear test on the TWO labelled sides.
    const denominator = kind === "둘레" ? 2 : kind === "비" ? m - n : 1;
    const base =
      kind === "둘레" || kind === "두변합" ? m - p : kind === "비" ? p * n : m;
    possible(denominator > 0 && base > 0);
    const sum = base + denominator * p;
    const pool = new Map<string, [number, number, string]>();
    // Three length expressions a*u+b*v+c in the same units.
    const sides: Balance[] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, base],
    ];
    for (const [i, j, k] of [
      [0, 1, 2],
      [1, 2, 0],
      [2, 0, 1],
    ]) {
      const one = sides[i],
        two = sides[j],
        other = sides[k];
      const rules =
        shape === "이등변"
          ? [[1, -1, 0]]
          : shape === "평균"
            ? [[1, 1, -2]]
            : [
                [2, -1, 0],
                [1, -2, 0],
              ];
      for (const [l, r, t] of rules) {
        const coefficients = one.map(
          (v, h) => l * v + r * two[h] + t * other[h],
        );
        const hit = recover(
          [1, 1, sum],
          [coefficients[0], coefficients[1], -coefficients[2]],
        );
        if (!hit) continue;
        const { u, v, unit } = hit;
        const [small, middle, big] = [u, v, base * unit].sort((a, b) => a - b);
        if (small + middle <= big) continue;
        if (shape === "평균" && small === big) continue;
        if (shape === "두배" && 2 * small !== big) continue;
        const d = unit * denominator;
        const label = `$(${ratio(u, d)},${ratio(v, d)})$`;
        pool.set(label, [u / d, v / d, label]);
      }
    }
    possible(pool.size > 0);
    return [...pool.values()]
      .sort(([a, b], [c, d]) => a - c || b - d)
      .map(([, , label]) => label)
      .join(", ");
  },
});
