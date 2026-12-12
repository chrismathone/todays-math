import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  fraction,
  gcd,
  mark,
  pairs,
  point,
  questions,
  rangeFamily,
  ray,
  roman,
  segment,
} from "./shared";
const [A, B, C, D, E, F] = [..."ABCDEF"].map(point);
const [ab, ac, bc, bd, cd, ae, af, be, cf] = [
  "AB",
  "AC",
  "BC",
  "BD",
  "CD",
  "AE",
  "AF",
  "BE",
  "CF",
].map(segment);
const sides = {
  basic: `${ab}=#$, $${ac}`,
  longSum: `${ab}=#$, $${ab}+${ac}`,
  shortGap: `${ac}=#$, $${ab}-${ac}`,
  pair: `${ab}+${ac}=#$, $${ab}-${ac}`,
  squareGap: `${ab}+${ac}=#$, $${ab}^2-${ac}^2`,
  legProduct: `${ab}=#$, $${ab}\\times ${ac}`,
};
const prompt = questions(
  ["basic", "longSum", "shortGap", "pair", "squareGap", "legProduct"],
  ["BD", "CD"],
  ["lengths"],
  (mode, side) =>
    `삼각형 $${roman("ABC")}$에서 $${sides[mode]}=#$이다. 세 변이 놓인 직선에 접하는 원의 접점 ${E}, ${F}는 각각 반직선 $${ray("AB")}$, $${ray("AC")}$ 위에 있고 나머지 접점 ${D}는 ${B}와 ${C} 사이에 있다. $${segment(side)}=#$일 때 가능한 순서쌍 $(${ae},${bc})$를 모두 구하고 그 이유를 설명하시오.`,
);

const measurements = [
  [11, 8, 5],
  [14, 9, 3],
  [16, 10, 10],
  [13, 9, 7],
  [15, 11, 4],
  [12, 7, 6],
  [19, 13, 8],
  [17, 12, 12],
  [18, 10, 13],
  [17, 13, 9],
  [21, 16, 7],
  [20, 14, 17],
] as const;

function make(
  [b, c, d]: (typeof measurements)[number],
  i: number,
): ReasoningCase {
  const { a: mode, b: side, print } = prompt.at(i);
  const near = side === "BD",
    v = near ? b : c;
  const sum = b + c,
    gap = b - c;
  const inputs: Record<string, number> = {
    basic: { ab: b, ac: c },
    longSum: { ab: b, sum },
    shortGap: { ac: c, gap },
    pair: { sum, gap },
    squareGap: { sum, squareGap: sum * gap },
    legProduct: { ab: b, legProduct: b * c },
  }[mode];
  const restore = {
    basic: "",
    longSum: `$${ac}=${sum}-${b}=${c}$이다. `,
    shortGap: `$${ab}=${c}+${gap}=${b}$이다. `,
    pair: `두 식을 더하면 $2${ab}=${sum}+${gap}=${2 * b}$이므로 $${ab}=${2 * b}\\div 2=${b}$, $${ac}=${sum}-${b}=${c}$이다. `,
    squareGap: `제곱의 차를 인수분해하면 $${sum}(${ab}-${ac})=${sum * gap}$이므로 두 변의 차는 $${sum * gap}\\div ${sum}=${gap}$이다. 따라서 $2${ab}=${sum}+${gap}=${2 * b}$이고 $${ab}=${2 * b}\\div 2=${b}$, $${ac}=${sum}-${b}=${c}$이다. `,
    legProduct: `$${ac}=${b * c}\\div ${b}=${c}$이다. `,
  }[mode];
  const trials = [v - d, v + d].map((t) => {
    const left = Math.abs(b - t),
      right = Math.abs(c - t);
    const third = left + right;
    return {
      t,
      left,
      right,
      third,
      possible: t > 0 && gap < third && third < sum,
    };
  });
  const valid = trials.filter((x) => x.possible);
  const inner = valid.find((x) => x.t < c),
    outer = valid.find((x) => x.t > b);
  if (!valid.length || valid.length !== Number(!!inner) + Number(!!outer))
    throw Error("접점이 놓인 쪽을 확인해야 합니다.");
  const answer = pairs(valid.map((q) => [q.t, q.third]));
  return {
    parameters: { ...inputs, [side]: d },
    branch:
      inner && outer
        ? "두 접점의 위치가 두 가지"
        : inner
          ? "두 변 위에서만 접함"
          : "두 변을 연장한 곳에서만 접함",
    content: print(...Object.values(inputs), d),
    answer,
    steps: [
      `${restore}접점이 꼭짓점을 지났을 수도 있으므로 같은 점에서 그은 두 접선의 길이부터 비교한다. ${A}에서 그은 두 접선의 길이는 $${ae}=${af}=t$이다. 한 점에서 서로 다른 두 직선에 접할 수 없으므로 $t>0$이다.`,
      `${B}와 ${C}에서도 두 접선의 길이가 같다. 따라서 $${bd}=${be}=|${b}-t|$, $${cd}=${cf}=|${c}-t|$이다. $|${v}-t|=${d}$이므로 $t=${v}-${d}=${v - d}$ 또는 $t=${v}+${d}=${v + d}$이다.`,
      `${D}가 두 꼭짓점 사이에 있으므로 $${bc}=${bd}+${cd}$이다. 삼각형을 이루려면 $${b}-${c}<${bc}<${b}+${c}$, 곧 $${gap}<${bc}<${sum}$이어야 한다.`,
      ...trials.map(({ t, left, right, third, possible }) =>
        t <= 0
          ? `$t=${t}$이면 $t>0$에 어긋나므로 제외한다.`
          : `$t=${t}$이면 $${bd}=|${b}-${t}|=${left}$, $${cd}=|${c}-${t}|=${right}$이다. $${bc}=${left}+${right}=${third}$이므로 ${possible ? `$${gap}<${third}<${sum}$에 맞는다.` : third === gap ? `$${bc}=${gap}$이 되어 세 점이 한 직선에 놓이므로 제외한다.` : `$${third}\\ge ${sum}$이므로 제외한다.`}`,
      ),
      `이제 남은 세 변으로 삼각형을 그린다. ${E}, ${F}가 두 변 위에 있으면 $${bc}=(${b}-t)+(${c}-t)$이고 두 꼭짓점 너머에 있으면 $${bc}=(t-${b})+(t-${c})$이다.`,
      ...(inner
        ? [
            `$${bc}=${inner.third}$인 삼각형의 내접원은 세 변 위에서 접한다. $${inner.third}=${sum}-2t$이므로 $t=(${sum}-${inner.third})\\div 2=${inner.t}$이다. $${segment(side)}=${v}-${inner.t}=${d}$이므로 실제로 가능하다.`,
          ]
        : []),
      ...(outer
        ? [
            `$${bc}=${outer.third}$인 삼각형에서 ${B}와 ${C}의 내각을 각각 $u$, $v$라 한다. ${A}가 없는 쪽에서 $${bc}$와 두 변의 연장선이 만드는 외각을 각각 이등분한다.`,
            `두 이등분선이 $${bc}$와 이루는 각은 $(${deg(180)}-u)\\div 2$와 $(${deg(180)}-v)\\div 2$이다. 둘 다 예각이라 합이 $${deg(180)}$보다 작으므로 두 이등분선이 만난다.`,
            `교점에서 세 직선까지의 거리는 각의 이등분선의 성질로 같다. 나눈 각들이 예각이므로 수선의 발은 ${B}와 ${C} 사이와 두 연장선 위에 놓인다. 따라서 교점을 중심으로 이 거리를 반지름으로 하는 원이 세 곳에서 접한다.`,
            `이때 $${outer.third}=2t-${sum}$이므로 $t=(${outer.third}+${sum})\\div 2=${outer.t}$이다. $${segment(side)}=${outer.t}-${v}=${d}$이므로 이 배치도 조건을 만족한다.`,
          ]
        : []),
      `처음의 두 후보를 모두 조사했으므로 구하는 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 접선의 길이를 비교해 $|${v}-t|=${d}$의 두 후보를 구했다.`,
        `$${ae}=${af}$를 확인했다.`,
        `${near ? E : F}를 ${near ? B : C}에서 거리 $${d}$인 곳에 먼저 표시했다.`,
        `접점 ${near ? E : F}가 반드시 선분 $${near ? ab : ac}$에 있다고 보았다.`,
      ),
      mark(
        `각 후보에서 $${gap}<${bc}<${sum}$과 양의 길이 조건을 확인했다.`,
        `$${bc}=|${b}-t|+|${c}-t|$임을 밝혔다.`,
        `두 접점이 모두 변 위이거나 모두 연장선 위임을 먼저 증명했다.`,
        `세 번째 변이 $${gap}$ 또는 $${sum}$일 때도 삼각형이 된다고 했다.`,
      ),
      mark(
        `세 변으로 삼각형을 그리고 ${outer ? `두 외각의 이등분선으로 바깥 원을 구성했다.` : `내접원의 접선 길이를 확인했다.`}`,
        `$${bc}=${valid[0].third}$인 삼각형이 존재함을 보였다.`,
        outer
          ? `${A}의 내각과 ${B}의 외각의 이등분선이 만나는 위치로 원을 정했다.`
          : `$${angle("BAC")}$의 이등분선 위에 중심을 두고 두 접점까지의 거리를 확인했다.`,
        outer
          ? `연장선에 접하는 원을 내접원과 같은 쪽에 그렸다.`
          : `삼각형이 되지 않는 경우에도 세 직선에 접하는 원을 그렸다.`,
      ),
    ],
  };
}

export const touchingRays = rangeFamily({
  id: "reasoning-m3-range-touching-rays",
  section: "원의 접선",
  difficulty: "심화중",
  geometryPoints: "ABCDEF",
  title: "삼각형의 세 변이 놓인 직선과 접점",
  insight:
    "같은 길이의 두 접선으로 접점의 위치를 좁힌 뒤 삼각형의 성립 조건과 실제 원을 그릴 수 있는 위치를 함께 확인해야 한다.",
  cases: measurements.map(make),
  solve(content, figure) {
    const {
      a: mode,
      b: side,
      values: [u, v, d],
    } = prompt.read(content, figure);
    const unit =
      mode === "squareGap" || mode === "legProduct" ? u / gcd(u, v) : 1;
    const [ab2, ac2] = {
      basic: [2 * u, 2 * v],
      longSum: [2 * u, 2 * (v - u)],
      shortGap: [2 * (u + v), 2 * u],
      pair: [u + v, u - v],
      squareGap: [u * unit + (v * unit) / u, u * unit - (v * unit) / u],
      legProduct: [2 * u * unit, (2 * v * unit) / u],
    }[mode];
    if (Math.min(ab2, ac2) <= 0)
      throw Error("삼각형의 두 변은 양수여야 합니다.");
    // Use a common denominator for both legs and both pieces of BC.
    // Fit the two partitions of BC back onto their respective rays.
    const results: number[][] = [];
    for (let length = Math.abs(ab2 - ac2) + 1; length < ab2 + ac2; length++) {
      const db = side === "BD" ? 2 * unit * d : length - 2 * unit * d;
      const dc = length - db;
      if (db <= 0 || dc <= 0) continue;
      for (const atB of [ab2 + db, ab2 - db])
        if (atB > 0 && Math.abs(atB - ac2) === dc) results.push([atB, length]);
    }
    if (!results.length) throw Error("원과 삼각형을 구성할 수 없습니다.");
    return results
      .sort(([a], [b]) => a - b)
      .map(([t, l]) => `$(${fraction(t, 2 * unit)},${fraction(l, 2 * unit)})$`)
      .join(", ");
  },
});
