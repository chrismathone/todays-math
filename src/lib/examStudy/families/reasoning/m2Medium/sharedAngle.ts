import type { ReasoningCase } from "../types";
import { fraction, mark, medium, numbers, read } from "./common";
import { angle, point, segment, sentence, triangle } from "./geometry";

const layouts = [
  [5, 10, ["남은 길이", 3], "반직선"],
  [8, 4, ["남은 길이", 6], "내부"],
  [9, 6, ["남은 길이", 3], "연장"],
  [8, 12, ["남은 길이", 2], "가까운 쪽"],
  [15, 10, ["비", 4, 1], "반직선"],
  [20, 15, ["비", 3, 2], "내부"],
  [15, 6, ["비", 2, 1], "연장"],
  [12, 6, ["비", 1, 5], "가까운 쪽"],
  [18, 12, ["짧다", 6], "반직선"],
  [20, 12, ["길다", 10], "내부"],
  [10, 5, ["짧다", 2], "연장"],
  [7, 14, ["길다", 1], "가까운 쪽"],
] as const;

const A = point("A"),
  B = point("B"),
  C = point("C"),
  D = point("D"),
  E = point("E");
const AB = segment("AB"),
  AC = segment("AC"),
  AD = segment("AD"),
  DB = segment("DB"),
  AE = segment("AE");
const abc = triangle("ABC"),
  ade = triangle("ADE");
const locations = {
  반직선: `점 $${E}$는 점 $${A}$에서 점 $${C}$를 지나는 반직선 위에 있고 점 $${A}$와 다르다`,
  내부: `점 $${E}$는 선분 $${AC}$의 양 끝을 제외한 부분에 있다`,
  연장: `점 $${E}$는 선분 $${AC}$를 점 $${C}$ 쪽으로 연장한 부분에 있고 점 $${C}$와 다르다`,
  "가까운 쪽": `점 $${E}$는 선분 $${AC}$의 내부에 있고 점 $${C}$보다 점 $${A}$에 더 가깝다`,
};
const ask = `$${ade}$와 $${abc}$가 닮은 도형이 되도록 하는 $(${AD},${AE})$의 짝을 모두 구하고, 각 경우의 대응 관계를 밝혀 그 이유를 설명하시오`;

function make([b, c, division, area]: (typeof layouts)[number]): ReasoningCase {
  const [kind, m, n] = division;
  const clue =
    kind === "남은 길이"
      ? `$${DB}=${m}$이다`
      : kind === "비"
        ? `$${AD}:${DB}=${m}:${n}$이다`
        : `$${AD}$가 $${DB}$보다 $${m}$만큼 ${kind}`;
  const d =
    kind === "남은 길이"
      ? b - m
      : kind === "비"
        ? (b * m) / (m + n)
        : kind === "길다"
          ? (b + m) / 2
          : (b - m) / 2;
  const split =
    kind === "남은 길이"
      ? `$${AD}=${AB}-${DB}=${b}-${m}=${d}$이다.`
      : kind === "비"
        ? `$${AB}$를 $${m}+${n}=${m + n}$등분하면 한 조각의 길이는 $${b}\\div ${m + n}=${b / (m + n)}$이다. 따라서 $${AD}=${b / (m + n)}\\times ${m}=${d}$이다.`
        : `두 조각의 길이를 더하면 $${b}$이다. ${kind === "길다" ? `합에 차 $${m}$을 더하면 긴 쪽인 $${AD}$의 두 배이므로 $${AD}=(${b}+${m})\\div 2=${d}$이다.` : `합에서 차 $${m}$을 빼면 짧은 쪽인 $${AD}$의 두 배이므로 $${AD}=(${b}-${m})\\div 2=${d}$이다.`}`;
  const bound =
    area === "반직선"
      ? `$${AE}>0$이면 된다`
      : area === "내부"
        ? `선분의 양 끝은 안 되므로 $0<${AE}<${c}$이다`
        : area === "연장"
          ? `점 $${C}$ 너머에 있어야 하므로 $${AE}>${c}$이다`
          : `$${AE}<${segment("EC")}=${c}-${AE}$이므로 $0<2${AE}<${c}$이다`;
  const candidates = [false, true].map((swapped) => {
    const [toD, toE, leg, other, side, rest] = swapped
      ? ([C, B, AC, AB, c, b] as const)
      : ([B, C, AB, AC, b, c] as const);
    const e = (d * rest) / side;
    const fits =
      area === "반직선" ||
      (area === "내부" ? e < c : area === "연장" ? e > c : 2 * e < c);
    const checked =
      area === "반직선"
        ? `${e}>0`
        : `${area === "가까운 쪽" ? `2\\times ${e}=${2 * e}` : e}${(area === "가까운 쪽" ? 2 * e : e) > c ? ">" : (area === "가까운 쪽" ? 2 * e : e) < c ? "<" : "="}${c}`;
    const proof = `$${D}$와 $${E}$가 각각 $${toD}$와 $${toE}$에 대응하면 $${AD}:${leg}=${AE}:${other}$이다. 따라서 $${d}:${side}=${AE}:${rest}$에서 $${side}${AE}=${d}\\times ${rest}=${d * rest}$이므로 $${AE}=${d * rest}\\div ${side}=${e}$이다.`;
    const verification = fits
      ? `$${checked}$이므로 위치 조건을 만족한다. 실제로 $${d}\\times ${rest}=${side}\\times ${e}=${d * rest}$이므로 두 변의 비가 같고 끼인각도 같다. 따라서 $${ade}\\backsim ${swapped ? triangle("ACB") : abc}$이다.`
      : `$${checked}$이므로 이 길이로는 점 $${E}$의 위치 조건을 만족하지 못한다.`;
    return { e, fits, proof, verification };
  });
  const kept = candidates.filter((v) => v.fits);
  const answer = kept
    .sort((i, j) => i.e - j.e)
    .map(({ e }) => `$(${d},${e})$`)
    .join(", ");
  const branch =
    kept.length === 2
      ? "두 대응이 모두 성립"
      : candidates[0].fits
        ? "같은 방향의 변끼리 대응"
        : "두 변을 바꾸어 대응";

  const checkD =
    kind === "남은 길이"
      ? `$${DB}=${b}-${d}=${m}$이다`
      : kind === "비"
        ? `$${DB}=${b}-${d}=${b - d}$이므로 $${AD}:${DB}=${d}:${b - d}=${m}:${n}$이다`
        : `$${DB}=${b}-${d}=${b - d}$이고 $${AD}$가 이보다 $${m}$만큼 ${kind}`;
  return {
    parameters: { b, c, division, area },
    branch,
    content: `$${abc}$에서 $${AB}=${b}$, $${AC}=${c}$이다. 점 $${D}$는 선분 $${AB}$의 내부에 있고 ${clue}. ${locations[area]}. ${ask}.`,
    answer,
    steps: [
      `점 $${D}$와 점 $${E}$가 각각 점 $${A}$에서 점 $${B}$와 점 $${C}$ 쪽에 있으므로 $${angle("DAE")}=${angle("BAC")}$이다. 닮은 삼각형에서는 세 각의 크기가 각각 같다. 양쪽에서 공통인 각을 하나씩 빼도 남은 두 각의 크기가 각각 같으므로 이 공통인 각끼리 대응시켜도 된다.`,
      `공통인 각을 끼고 있는 두 변의 비가 같으면 $\\mathrm{SAS}$ 닮음이 된다. $${AD}$에 대응하는 변은 $${AB}$ 또는 $${AC}$이므로 두 경우를 모두 살핀다.`,
      `${split} 점 $${E}$에 대해서는 ${bound}.`,
      ...candidates.flatMap((v) => [v.proof, v.verification]),
      `처음 조건에 다시 대입하면 ${checkD}. 두 대응에서 각각 $${AE}$가 하나로 정해지므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${AD}=${d}$를 구하고 점 $${E}$의 위치를 길이의 조건으로 바꾸었다.`,
        `점 $${D}$가 두 끝 사이에 있으므로 $${AD}+${DB}=${b}$임을 이용했다.`,
        `선분 $${AB}$에 두 조각의 길이를 표시하고 $${DB}=${b - d}$부터 구했다.`,
        kind === "비"
          ? `$${AD}:${DB}$를 $${AD}:${AB}$로 읽었다.`
          : `$${AD}$와 $${DB}$를 뒤바꾸었다.`,
      ),
      mark(
        `끼인각이 같은 이유를 밝히고 $${D}$에 $${B}$ 또는 $${C}$를 대응시켜 $${AE}$의 후보 $${candidates[0].e}$와 $${candidates[1].e}$를 모두 구했다.`,
        `공통각을 찾아 두 변의 비로 한 후보를 구했다.`,
        `$${AD}:${AE}$가 $${b}:${c}$와 $${c}:${b}$ 중 하나임을 이용했다.`,
        `$${segment("DE")}\\parallel ${segment("BC")}$일 때만 두 삼각형이 닮는다고 보아 대응 하나를 생략했다.`,
      ),
      mark(
        `각 후보의 위치를 확인하고 남은 ${kept.length === 1 ? "한" : "두"} 경우에 두 변의 비와 끼인각으로 닮음을 보였다.`,
        `한 후보에 대해 실제로 두 변의 비가 같음을 확인했다.`,
        `점 $${A}$에서 두 후보의 길이만큼 떨어진 점을 표시해 허용된 부분에 놓이는지 확인하고 각 삼각형의 대응을 적었다.`,
        kept.length === 2
          ? "두 길이 모두 허용되는데 한 위치만 선택했다."
          : "두 위치 중 주어진 범위에 들어가지 않는 곳까지 답에 포함했다.",
      ),
    ],
  };
}

export const sharedAngle = medium({
  id: "reasoning-m2-shared-angle",
  section: "삼각형의 닮음 조건",
  geometryPoints: "ABCDE",
  title: "공통각을 낀 두 변의 대응과 점의 위치",
  insight:
    "같은 각을 끼는 두 변을 짝짓는 방법은 두 가지이다. 각 대응에서 얻은 후보를 실제 위치와 대조하고 닮음이 성립하는지 확인해야 한다.",
  cases: layouts.map(make),
  solve(content, figure) {
    const [[sizes], [cut], [where]] = read(
      content,
      figure,
      sentence(`$${abc}$에서 $${AB}=#$, $${AC}=#$이다`),
      sentence(
        ...[
          `$${DB}=#$이다`,
          `$${AD}:${DB}=#:#$이다`,
          `$${AD}$가 $${DB}$보다 $#$만큼 길다`,
          `$${AD}$가 $${DB}$보다 $#$만큼 짧다`,
        ].map((v) => `점 $${D}$는 선분 $${AB}$의 내부에 있고 ${v}`),
      ),
      sentence(...Object.values(locations)),
      ask,
    );
    const [ab, ac] = numbers(sizes),
      [m, n] = numbers(cut);
    // Find the cut by testing all possible locations on the grid dictated
    // by the given division, without assuming an integral side length.
    const unit = cut.includes(":") ? m + n : cut.includes("만큼") ? 2 : 1;
    const answers = new Map<number, string>();
    for (let d = 1; d < ab * unit; d++) {
      const rest = ab * unit - d;
      if (
        cut.includes(":")
          ? d * n !== rest * m
          : cut.endsWith("길다")
            ? d - rest !== m * unit
            : cut.endsWith("짧다")
              ? rest - d !== m * unit
              : rest !== m * unit
      )
        continue;
      // Scale the whole broken line B-A-C by AD/the matching side.
      // Its new length is AD+AE, so the remainder is AE.
      for (const from of [ab, ac]) {
        const den = from * unit;
        const e = (ab + ac) * d - d * from;
        const toC = ac * den - e;
        if (where.includes("양 끝") && toC <= 0) continue;
        if (where.includes("연장") && toC >= 0) continue;
        if (where.includes("가깝다") && toC <= e) continue;
        answers.set(e / den, `$(${fraction(d, unit)},${fraction(e, den)})$`);
      }
    }
    if (!answers.size) throw Error("그 위치에 맞는 닮은 삼각형이 없습니다.");
    return [...answers]
      .sort(([x], [y]) => x - y)
      .map(([, answer]) => answer)
      .join(", ");
  },
});
