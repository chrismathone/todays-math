import type { ReasoningCase } from "../types";

import { angle, point, roman, segment } from "./notation";

const [A, B, C, D, H, P] = ["A", "B", "C", "D", "H", "P"].map(point);
const [AB, AC, AD, AH, BC, BD, BH, CD, CH, HD, PH] = [
  "AB",
  "AC",
  "AD",
  "AH",
  "BC",
  "BD",
  "BH",
  "CD",
  "CH",
  "HD",
  "PH",
].map(segment);
const [BAH, ABH] = ["BAH", "ABH"].map(angle);
const line = roman("AB");

// Construct two right triangles sharing HD. Only their reduced ratios and
// the observations go on the paper. Both positions give integral heights.
const shapes = [
  // AD, BD, HD, PH in common units, actual AB (m), midpoint, angle at C larger
  [15, 6, 8, 5, 63, "C", true],
  [9, 5, 12, 9, 28, "B", true],
  [16, 9, 12, 10, 35, "B", false],
  [20, 8, 15, 11, 84, "C", false],
  [36, 20, 15, 13, 112, "C", true],
  [72, 28, 21, 20, 55, "B", true],
  [10, 7, 24, 8, 51, "B", false],
  [18, 7, 24, 15, 55, "C", false],
  [42, 33, 56, 20, 45, "C", true],
  [15, 6, 8, 7, 27, "B", true],
  [9, 5, 12, 10, 28, "B", false],
  [16, 9, 12, 5, 70, "C", false],
  [20, 8, 15, 13, 84, "C", true],
  [36, 20, 15, 15, 112, "B", true],
  [72, 28, 21, 25, 44, "B", false],
  [10, 7, 24, 4, 51, "C", false],
  [18, 7, 24, 20, 55, "C", true],
  [42, 33, 56, 30, 30, "B", true],
  [20, 8, 15, 8, 63, "B", false],
  [9, 5, 12, 12, 28, "C", false],
] as const;

function ratio(a: number, b: number): [number, number] {
  let d = a;
  let r = b;
  while (r) [d, r] = [r, d % r];
  return [a / d, b / d];
}

function fraction([a, b]: [number, number]) {
  return `\\frac{${a}}{${b}}`;
}

function build([
  ad,
  bd,
  hd,
  ph,
  ab,
  midpoint,
  larger,
]: (typeof shapes)[number]): ReasoningCase {
  const ah = Math.sqrt(ad * ad + hd * hd);
  const bh = Math.sqrt(bd * bd + hd * hd);
  if (!Number.isInteger(ah) || !Number.isInteger(bh) || ad <= bd)
    throw new Error("두 직각삼각형의 변을 확인하세요.");
  const cosine = ratio(ad, ah);
  const tanA = ratio(ph, ah);
  const tanB = ratio(ph, bh);
  const inner = midpoint === "C";
  const mark = inner
    ? `선분 $${AB}$의 중점을 ${C}라 하자.`
    : `${B}가 선분 $${AC}$의 중점이 되도록 ${C}를 잡자.`;
  const comparison = larger ? "크다" : "작다";

  // For C at the midpoint compare 2CD with 2BD to avoid half units.
  const distances = [ad + bd, ad - bd];
  const cd = distances.map((length) =>
    Math.abs(inner ? 2 * ad - length : ad - 2 * length),
  );
  const compareTo = inner ? 2 * bd : bd;
  const choices = distances.filter((_, i) =>
    larger ? cd[i] < compareTo : cd[i] > compareTo,
  );
  if (choices.length !== 1 || distances.some((d) => (ab * ph) % d))
    throw new Error("세 번째 관측으로 두 높이 중 하나가 정해져야 합니다.");
  const [length] = choices;
  const [inside, outside] = distances;
  const heights = distances.map((d) => (ab * ph) / d);
  const [num, den] = ratio(ab, length);
  const scale = den === 1 ? String(num) : fraction([num, den]);
  const relation = inner
    ? `$2${AC}=${AB}$이므로 $2${CD}=|2${AD}-${AB}|$`
    : `$${AC}=2${AB}$이므로 $${CD}=|${AD}-2${AB}|$`;
  const comparisonSteps = distances.map((d, i) => {
    const difference = inner ? `${2 * ad}-${d}` : `${ad}-${2 * d}`;
    return `$|${difference}|x=${cd[i] === 1 ? "" : cd[i]}x$`;
  });
  const nearer = larger ? "짧다" : "길다";
  const selected = length === inside ? "첫" : "둘";
  const answer = `${(ab * ph) / length} m`;
  return {
    parameters: { ab, cosine, tanA, tanB, midpoint, larger },
    branch: `${midpoint.toLowerCase()}-midpoint-${length === inside ? "inside" : "outside"}`,
    content:
      `평지에 수직으로 세운 탑의 밑점은 ${H}, 꼭대기는 ${P}이다. ` +
      `평지의 두 지점 ${A}, ${B} 사이의 거리는 ${ab} m이고 $\\cos${BAH}=${fraction(cosine)}$이다. ${A}와 ${B}에서 ${P}를 올려다본 각의 탄젠트값은 각각 $${fraction(tanA)}$, $${fraction(tanB)}$이다.\n\n` +
      `${mark} ${C}에서 ${P}를 올려다본 각은 ${B}에서보다 ${comparison}. 탑의 높이는 몇 m일까? 다른 높이는 왜 불가능한지도 설명하시오.`,
    answer,
    steps: [
      `올려다본 각의 탄젠트값은 탑의 높이를 밑점 ${H}까지의 거리로 나눈 값이다. 길이는 m 단위로 나타낸다. 두 탄젠트값으로 나누기 쉽도록 분자들의 공배수인 ${ph}에 맞춰 $${PH}=${ph}x$로 놓는다. 이때 $x>0$이다.`,
      `높이를 각 탄젠트값으로 나누면 $${AH}=${ph}x\\div${fraction(tanA)}=${ah}x$, $${BH}=${ph}x\\div${fraction(tanB)}=${bh}x$이다.`,
      `코사인값을 쓰기 위해 ${H}에서 직선 $${line}$에 내린 수선의 발을 ${D}라 한다. $${BH}<${AH}$이므로 $${BAH}<${ABH}$이다. 두 각의 합이 $180^\\circ$보다 작아 $${BAH}$는 예각이고 ${D}는 반직선 $${line}$ 위에 있다.`,
      `$${AD}=${AH}\\cos${BAH}$이므로 $${AD}=${ah}x\\times${fraction(cosine)}=${ad}x$이다. 피타고라스 정리에 따라 $${HD}^2=${AH}^2-${AD}^2=(${ah}^2-${ad}^2)x^2=${hd * hd}x^2$에서 $${HD}=${hd}x$이다. 또 $${BD}^2=${BH}^2-${HD}^2=(${bh}^2-${hd}^2)x^2=${bd * bd}x^2$이므로 $${BD}=${bd}x$이다.`,
      `${B}는 ${D}에서 양쪽으로 $${bd}x$만큼 떨어진 두 점 중 하나다. ${D}가 ${A}와 ${B} 사이에 있으면 $${AB}=(${ad}+${bd})x=${inside}x$, ${B} 너머에 있으면 $${AB}=(${ad}-${bd})x=${outside}x$이다. 둘 다 양수이다.`,
      `$${AB}=${ab}$이므로 $x$는 차례로 $${fraction([ab, inside])}$, $${fraction([ab, outside])}$이다. 따라서 높이 $${ph}x$는 ${heights[0]} m 또는 ${heights[1]} m이다. ${C}에서 본 각으로 두 경우를 구분한다.`,
      `같은 높이에서는 밑점과 가까울수록 탄젠트값과 올려다본 각이 커진다. 따라서 $${CH}$가 $${BH}$보다 ${nearer}. $${CH}^2=${CD}^2+${HD}^2$, $${BH}^2=${BD}^2+${HD}^2$에서 $${CD}$도 $${BD}$보다 ${nearer}.`,
      `${C}와 ${D}가 모두 반직선 $${line}$ 위에 있어 $${CD}=|${AD}-${AC}|$이다. ${relation}이다. 두 경우의 값은 차례로 ${comparisonSteps.join(", ")}이다. $${inner ? "2" : ""}${BD}=${compareTo}x$와 비교하면 ${selected}째 경우만 조건에 맞는다.`,
      `따라서 $${length}x=${ab}$에서 $x=${scale}$이다. 지면에서 ${D}를 지나는 수선 위에 $${HD}=${hd}x$가 되도록 ${H}를 잡으면 $${AD}/${AH}=${fraction([ad, ah])}$, 두 탄젠트값은 $${fraction([ph, ah])}$, $${fraction([ph, bh])}$이다. 모두 주어진 값과 같다. 탑의 높이는 $${ph}\\times${scale}$이므로 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 탄젠트값에서 $${AH}:${BH}:${PH}=${ah}:${bh}:${ph}$임을 얻는다.`,
        partial: `$${PH}$를 $${AH}$로 나눈 값이 $${fraction(tanA)}$임을 쓴다.`,
        alternative: `$${PH}$를 미지수로 잡고 $${AH}$와 $${BH}$를 각각 나타낸다.`,
        error: `탄젠트값이 큰 ${B}에서 ${H}까지 더 멀다고 본다.`,
      },
      {
        full: `$${AD}=${ad}x$, $${BD}=${bd}x$에서 $${AB}$의 두 값 $${inside}x$, $${outside}x$를 얻는다.`,
        partial: `수선을 그어 $${AD}$와 $${HD}$를 구한다.`,
        alternative: `${B}에서 직선 $${roman("AH")}$에 수선을 내려 피타고라스 정리로 두 해를 구한다.`,
        error: `수선의 발이 반드시 선분 $${AB}$ 안에 있다고 단정한다.`,
      },
      {
        full: `$${CD}$와 $${BD}$를 비교해 $${AB}=${length}x$인 배치만 남긴다.`,
        partial: `올려다본 각으로 $${CH}$와 $${BH}$의 대소를 판단한다.`,
        alternative: `선분 $${BC}$의 수직이등분선을 기준으로 ${H}가 놓일 쪽을 판단한다.`,
        error: `중점을 바꾸어 $${AC}$를 $${AB}$의 ${inner ? "두 배" : "절반"}로 쓴다.`,
      },
    ],
  };
}
export const towerCases = shapes.map(build);
