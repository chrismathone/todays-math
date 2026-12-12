import type { ReasoningCase } from "../types";
import {
  angle,
  cyclic,
  fraction,
  line,
  mark,
  point,
  question,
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
const prompt = question(
  `원에 내접하는 사각형 $${roman("ABCD")}$의 두 대각선이 ${P}에서 수직으로 만난다. $${cd}$의 중점을 ${M}이라 한다. $${ab}=#$이고 $${ap}$와 $${bp}$ 중 긴 것과 짧은 것의 길이의 비는 $#:#$이다. $${am}$의 제곱이 $${pm}$의 제곱보다 $#$만큼 클 때, $${cd}$의 길이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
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
  [25, 4, 3, 345],
  [25, 4, 3, 465],
  [26, 3, 2, 364],
  [26, 3, 2, 540],
  [25, 2, 1, 500],
  [25, 2, 1, 560],
] as const;

function make([s, p, q, k]: (typeof givens)[number]): ReasoningCase {
  const sum = p * p + q * q,
    u = (s * s) / sum,
    product = p * q * u;
  const small = q * q * u,
    big = p * p * u;
  if (!Number.isInteger(u) || p <= q || k <= small)
    throw new Error("대각선의 길이 조건 오류");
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
  const answer = valid.map((t) => `$${t.length}$`).join(", ");
  return {
    parameters: { ab: s, long: p, short: q, excess: k },
    branch: valid.length === 2 ? "비의 두 순서가 모두 가능" : "긴 쪽 제외",
    content: prompt.print(s, p, q, k),
    answer,
    steps: [
      `제곱의 차에서 공통인 길이를 없애기 위해 ${M}에서 직선 $${line("AC")}$에 내린 수선의 발을 ${H}라 한다. $${mh}$는 $${pd}$와 평행하고 ${M}은 $${cd}$의 중점이다. 따라서 삼각형 $${roman("CHM")}$과 $${roman("CPD")}$는 닮음비가 $1:2$이므로 ${H}는 $${pc}$의 중점이다.`,
      `${A}, ${P}, ${H}, ${C}가 이 순서이므로 $${segment("AH")}=${ap}+${ph}$이다. 두 직각삼각형에서 $${am}^2=(${ap}+${ph})^2+${mh}^2$이고 $${pm}^2=${ph}^2+${mh}^2$이다.`,
      `두 식을 빼면 $${ap}^2+2${ap}\\times ${ph}=${k}$이다. $2${ph}=${pc}$이므로 $${ap}\\times ${pc}=${k}-${ap}^2$이다. 교점이 두 대각선 내부에 있으므로 이 값은 양수여야 한다.`,
      `긴 쪽과 짧은 쪽을 $${p}u$, $${q === 1 ? "" : q}u$라 둔다. 삼각형 $${roman("APB")}$에서 $(${p}^2+${q}^2)u^2=${s}^2$이다. $${sum}u^2=${s * s}$이므로 $u^2=${u}$이다. 두 길이의 제곱은 $${p * p}\\times ${u}=${big}$, $${q * q}\\times ${u}=${small}$이고 곱은 $${p}\\times ${q}\\times ${u}=${product}$이다.`,
      `미지의 변 $${cd}$와 $${ab}$를 연결하려고 두 직각삼각형을 비교한다. 같은 호를 보는 원주각이므로 $${angle("PAB")}=${angle("PDC")}$이다. 두 각이 각각 같아 $\\triangle${roman("PAB")}\\sim\\triangle${roman("PDC")}$이다.`,
      `$t=\\frac{${cd}}{${ab}}$로 놓으면 대응변에서 $${pc}=t${bp}$, $${pd}=t${ap}$이다. 따라서 $${ap}\\times ${pc}=${product}t$이고 $${cd}=${s}t$이다.`,
      ...cases.map(({ square, excess, ratio, length }) => {
        const start = `$${ap}^2=${square}$이면 $${product}t=${k}-${square}=${excess}$이다.`;
        if (excess <= 0)
          return `${start} ${excess === 0 ? `${P}와 ${C}가 겹치므로 제외한다.` : "두 양수의 곱이 음수가 될 수 없어 제외한다."}`;
        return `${start} 따라서 $t=${ratio}>0$이고 $${cd}=${s}\\times ${ratio}=${length}$이다.`;
      }),
      `거꾸로 직각을 낀 두 변의 비가 $${p}:${q}$인 직각삼각형을 빗변이 $${s}$가 되도록 확대하거나 축소한다. 허용된 순서로 두 변을 $${ap}$와 $${bp}$에 배정한다. ${A}에서 ${P}를 지나 $${pc}=t${bp}$가 되도록 ${C}를, ${B}에서 ${P}를 지나 $${pd}=t${ap}$가 되도록 ${D}를 잡는다.`,
      `두 변의 비가 같고 끼인각이 직각이므로 앞의 닮음이 성립한다. 따라서 $${angle("BAC")}=${angle("BDC")}$이다. 두 대각선이 내부에서 만나 ${A}와 ${D}는 직선 $${line("BC")}$의 같은 쪽에 있다. 원주각의 성질의 역으로 네 점이 한 원 위에 있다.`,
      `$${cd}$의 중점을 잡으면 처음에 계산한 제곱의 차는 ${valid.map(({ square, ratio, excess }) => `$${square}+${product}\\times ${ratio}=${square}+${excess}=${k}$`).join(", ")}로 모두 맞는다. 따라서 구하는 길이는 ${answer}이다.`,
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
        `$${sum}u^2=${s * s}$를 얻는다.`,
        `두 제곱의 비 $${p * p}:${q * q}$로 $${s * s}$을 나누어 곱을 찾는다.`,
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
    const [base, p, q, area] = prompt.read(content, figure);
    if (p <= q) throw new Error("긴 쪽과 짧은 쪽의 비가 올바르지 않습니다.");
    // Independent construction: MP meets AB at a right angle at K.
    // PM=MD, so BPK=MPD=PDM=BAP and BPK+PBK=90°. Now 2PM=CD,
    // hence AM²−PM² = AK² + (PK+PM)² − PM² = AK² + PK² + PK·CD.
    // The altitude divides AB in the squared ratio of the legs.
    // Scale all lengths by p²+q², keeping the projection AK integral.
    const scale = p * p + q * q,
      height = base * p * q;
    const values: string[] = [];
    for (const leg of [p, q]) {
      const projection = base * leg * leg;
      // A positive result implies both squares are below 999·(2·999²)²,
      // hence every term of the accepted subtraction is an exact integer.
      const difference = area * scale ** 2 - projection ** 2 - height ** 2;
      if (difference > 0)
        values.push(`$${fraction(difference, height * scale)}$`);
    }
    if (!values.length) throw new Error("교점이 대각선 안에 없습니다.");
    return values.join(", ");
  },
});
