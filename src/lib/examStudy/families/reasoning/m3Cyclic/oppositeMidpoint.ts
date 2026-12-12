import type { ReasoningCase } from "../types";
import {
  angle,
  cyclic,
  fraction,
  line,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, P, M, H] = [..."ABCDPMH"].map(point);
const [ab, cd, ac, ap, bp, pc, pd, am, pm, ph, mh] = [
  "AB",
  "CD",
  "AC",
  "AP",
  "BP",
  "PC",
  "PD",
  "AM",
  "PM",
  "PH",
  "MH",
].map(segment);
const measures = {
  ab: `$${ab}=#$`,
  sumSquared: `$${ap}+${bp}$의 제곱은 $#$`,
  area: `삼각형 $${roman("APB")}$의 넓이는 $#$`,
  squareGap: `$${ap}$와 $${bp}$의 길이를 각각 제곱한 두 수의 차는 $#$`,
};
const prompt = questions(
  ["ab", "sumSquared", "area", "squareGap"],
  ["long", "sum"],
  ["CD", "PM"],
  (measure, first, goal) =>
    `원에 내접하는 사각형 $${roman("ABCD")}$의 두 대각선이 ${P}에서 수직으로 만난다. $${cd}$의 중점을 ${M}이라 한다. ${measures[measure]}이고 ${first === "long" ? `$${ap}$와 $${bp}$ 중 긴 것과 짧은 것` : `$${ap}+${bp}$와 두 선분 중 짧은 것`}의 비는 $#:#$이다. $${am}$의 제곱이 $${pm}$의 제곱보다 $#$만큼 클 때, $${segment(goal)}$의 길이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
);

// Neither the assignment of the ratio nor the missing chord is stored.
const givens = [
  [5, 2, 1, 15],
  [5, 2, 1, 29],
  [10, 2, 1, 56],
  [10, 2, 1, 108],
  [10, 3, 1, 52],
  [10, 3, 1, 114],
  [13, 3, 2, 88],
  [13, 3, 2, 136],
  [17, 4, 1, 157],
  [17, 4, 1, 301],
  [25, 4, 3, 357],
  [25, 4, 3, 465],
  [26, 3, 2, 364],
  [26, 3, 2, 540],
  [25, 2, 1, 500],
  [25, 2, 1, 560],
] as const;

function make([s, p, q, k]: (typeof givens)[number], i: number): ReasoningCase {
  const { a: measure, b: ratioKey, goal, print } = prompt.at(i);
  const sum = p * p + q * q,
    u = (s * s) / sum,
    product = p * q * u;
  const small = q * q * u,
    big = p * p * u;
  if (!Number.isInteger(u) || p <= q || k <= small)
    throw new Error("대각선의 길이 조건 오류");
  const observed = {
    ab: s,
    sumSquared: (p + q) ** 2 * u,
    area: product / 2,
    squareGap: big - small,
  }[measure];
  const ratioTerm = ratioKey === "long" ? p : p + q;
  const convert =
    ratioKey === "sum"
      ? `합에서 짧은 쪽을 빼면 두 길이의 비는 $(${ratioTerm}-${q}):${q}=${p}:${q}$이다. `
      : "";
  const start = {
    ab: `피타고라스 정리로 $(${p}^2+${q}^2)u^2=${s}^2$이므로 $${sum}u^2=${s * s}$이다.`,
    sumSquared: `합의 제곱에서 $(${p}+${q})^2u^2=${observed}$, 곧 $${(p + q) ** 2}u^2=${observed}$이다.`,
    area: `넓이의 두 배가 두 변의 곱이므로 $${p * q}u^2=2\\times ${observed}=${product}$이다.`,
    squareGap: `두 제곱의 차는 $(${p * p}-${q * q})u^2=${observed}$이므로 $${p * p - q * q}u^2=${observed}$이다.`,
  }[measure];
  const cases = [big, small].map((square) => {
    const excess = k - square;
    return {
      square,
      excess,
      ratio: fraction(excess, product),
      length: fraction(s * excess, product),
    };
  });
  const valid = cases.filter((t) => t.excess > 0);
  const answer = valid
    .map(
      (t) =>
        `$${goal === "CD" ? t.length : fraction(s * t.excess, 2 * product)}$`,
    )
    .join(", ");
  return {
    parameters: {
      [measure]: observed,
      [ratioKey]: ratioTerm,
      short: q,
      excess: k,
    },
    branch: valid.length === 2 ? "비의 두 순서가 모두 가능" : "긴 쪽 제외",
    content: print(observed, ratioTerm, q, k),
    answer,
    steps: [
      `두 제곱에서 같은 높이를 없애려고 ${M}에서 직선 $${line("AC")}$에 내린 수선의 발을 ${H}라 한다. $${mh}\\parallel ${pd}$이고 ${M}은 $${cd}$의 중점이다. 두 삼각형 $${roman("CHM")}$과 $${roman("CPD")}$의 닮음비가 $1:2$여서 ${H}는 $${pc}$의 중점이다.`,
      `${A}, ${P}, ${H}, ${C}가 이 순서이므로 $${segment("AH")}=${ap}+${ph}$이다. 두 직각삼각형에서 $${am}^2=(${ap}+${ph})^2+${mh}^2$이고 $${pm}^2=${ph}^2+${mh}^2$이다.`,
      `두 식을 빼면 $${ap}^2+2${ap}\\times ${ph}=${k}$이다. $2${ph}=${pc}$이므로 $${ap}\\times ${pc}=${k}-${ap}^2$이다. ${P}가 내부에 있어 곱은 양수이다.`,
      `${convert}두 길이를 $${p}u$, $${q === 1 ? "" : q}u$라 둔다. ${start} 따라서 $u^2=${u}$이다. 두 길이의 제곱은 $${p * p}\\times ${u}=${big}$, $${q * q}\\times ${u}=${small}$이고 곱은 $${p}\\times ${q}\\times ${u}=${product}$이다.`,
      ...(measure === "ab"
        ? []
        : [
            `직각삼각형에서 $${ab}^2=${big}+${small}=${s * s}$이므로 $${ab}=${s}$이다.`,
          ]),
      `같은 호의 원주각 $${angle("PAB")}=${angle("PDC")}$와 직각에서 $\\triangle${roman("PAB")}\\sim\\triangle${roman("PDC")}$이다.`,
      `$t=\\frac{${cd}}{${ab}}$로 놓으면 대응변에서 $${pc}=t${bp}$, $${pd}=t${ap}$이다. 따라서 $${ap}\\times ${pc}=${product}t$이고 $${cd}=${s}t$이다.${goal === "PM" ? ` 빗변의 중점은 외심이므로 $${pm}=${cd}\\div 2$이다.` : ""}`,
      ...cases.map(({ square, excess, ratio, length }) => {
        const start = `$${ap}^2=${square}$이면 $${product}t=${k}-${square}=${excess}$이다.`;
        if (excess <= 0)
          return `${start} ${excess === 0 ? `${P}와 ${C}가 겹치므로 제외한다.` : "두 양수의 곱이 음수가 될 수 없어 제외한다."}`;
        const lengthStep =
          goal === "CD"
            ? `$${cd}=${s}\\times ${ratio}=${length}$`
            : `$${pm}=${s}\\times ${ratio}\\div 2=${fraction(s * excess, 2 * product)}$`;
        return `${start} $t=${ratio}>0$이므로 ${lengthStep}이다.`;
      }),
      `거꾸로 구한 두 길이를 허용된 순서로 놓아 직각삼각형 $${roman("APB")}$를 만든다. ${A}에서 ${P}를 지나 $${pc}=t${bp}$가 되도록 ${C}를, ${B}에서 ${P}를 지나 $${pd}=t${ap}$가 되도록 ${D}를 잡는다.`,
      `두 변의 비와 끼인각으로 앞의 닮음이 성립해 $${angle("BAC")}=${angle("BDC")}$이다. 두 대각선이 내부에서 만나 ${A}와 ${D}는 직선 $${line("BC")}$의 같은 쪽에 있다. 원주각의 성질의 역으로 네 점이 한 원 위에 있다.`,
      `중점 ${M}에서 제곱의 차는 ${valid.map(({ square, ratio, excess }) => `$${square}+${product}\\times ${ratio}=${square}+${excess}=${k}$`).join(", ")}로 맞는다. 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${H}가 중점임을 보여 제곱의 차를 $${ap}\\times ${ac}$로 바꾼다.`,
        `${M}에서 내린 수선이 $${pd}$와 평행함을 밝힌다.`,
        `두 삼각형 $${roman("AMC")}$, $${roman("PMC")}$에서 같은 높이의 제곱을 없앤다.`,
        `$${ph}=${pc}$로 놓아 곱을 실제의 두 배로 계산한다.`,
      ),
      mark(
        `길이의 제곱 $${big}$, $${small}$과 곱 $${product}$를 구한다.`,
        `$u^2=${u}$를 얻는다.`,
        `두 길이의 제곱의 비를 $${p * p}:${q * q}$로 놓고 주어진 조건을 대입한다.`,
        `제곱의 비도 $${p}:${q}$라고 한다.`,
      ),
      mark(
        `같은 호와 직각으로 닮음을 보이고 $${pc}=t${bp}$를 얻는다.`,
        `두 직각삼각형에서 같은 크기의 예각을 찾는다.`,
        `$${angle("ABP")}=${angle("DCP")}$를 써서 대응을 정한다.`,
        `$${pc}=t${ap}$로 대응을 뒤바꾼다.`,
      ),
      mark(
        `$${k}-${big}$, $${k}-${small}$의 부호를 판정하고 길이 ${answer}를 구한다.`,
        `$${ap}^2=${small}$인 경우에 $t$를 구한다.`,
        `$${pc}$를 먼저 구하고 $${pd}$를 비로 구한 뒤 빗변을 계산한다.`,
        `긴 쪽이 무조건 $${ap}$라고 정한다.`,
      ),
      mark(
        `닮음으로 네 점의 같은 원 위 배치를 증명하고 제곱의 차 $${k}$를 확인한다.`,
        `두 대각선을 양의 비로 연장하여 ${C}와 ${D}를 구성한다.`,
        `세 점 ${A}, ${B}, ${C}의 외접원에서 직선 $${line("BD")}$의 나머지 교점이 일치함을 보인다.`,
        `맞꼭지각이 같다는 사실만으로 한 원 위에 있다고 한다.`,
      ),
    ],
  };
}

export const oppositeMidpoint = cyclic({
  id: "reasoning-m3-opposite-midpoint",
  title: "두 대각선의 교점과 맞은편 변의 중점",
  geometryPoints: "ABCDPMH",
  difficulty: "심화상",
  insight:
    "중점에서 얻은 제곱의 차를 한 대각선 위의 곱으로 바꾸고 어느 비가 가능한지 판정한 뒤 네 꼭짓점의 외접원을 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      goal,
      values: [measure, r, q, area],
    } = prompt.read(content, figure);
    const p = b === "long" ? r : r - q;
    if (p <= q) throw new Error("긴 쪽과 짧은 쪽의 비가 올바르지 않습니다.");
    // Independent construction: MP meets AB at a right angle at K.
    // PM=MD, so BPK=MPD=PDM=BAP and BPK+PBK=90°. Now 2PM=CD,
    // hence AM²−PM² = AK² + (PK+PM)² − PM² = AK² + PK² + PK·CD.
    // The altitude divides AB in the squared ratio of the legs.
    // Recover the squared unit of the ratio as num / den. In these
    // units AK² = leg^4 / scale and PK² = (pq)² / scale. Isolate
    // the chord using the two projections rather than extending PC.
    const scale = p * p + q * q;
    const [num, den] = {
      ab: [measure ** 2, scale],
      sumSquared: [measure, (p + q) ** 2],
      area: [measure * 2, p * q],
      squareGap: [measure, p * p - q * q],
    }[a];
    const base = Math.sqrt((num * scale) / den);
    const values: string[] = [];
    for (const leg of [p, q]) {
      const projectionSquared = num * leg ** 4;
      const heightSquared = num * (p * q) ** 2;
      const diff = area * scale * den - projectionSquared - heightSquared;
      if (diff <= 0) continue;
      const top = diff / scale,
        bottom = num * p * q * (goal === "CD" ? 1 : 2);
      const distance = Number.isInteger(base)
        ? fraction(top * base, bottom)
        : `${fraction(top, bottom)}\\sqrt{${fraction(num * scale, den)}}`;
      values.push(`$${distance}$`);
    }
    if (!values.length) throw new Error("교점이 대각선 안에 없습니다.");
    return values.join(", ");
  },
});
