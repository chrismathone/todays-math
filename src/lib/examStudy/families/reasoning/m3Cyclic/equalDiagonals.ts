import type { ReasoningCase } from "../types";
import {
  angle,
  arc,
  cyclic,
  fraction,
  line,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, M, N, O] = [..."ABCDMNO"].map(point);
const [ab, cd, ad, ac, bd, mn, om, on, oa, od] = [
  "AB",
  "CD",
  "AD",
  "AC",
  "BD",
  "MN",
  "OM",
  "ON",
  "OA",
  "OD",
].map(segment);
const [base, top, axis] = ["AB", "CD", "MN"].map(line);
const [abc, bcd, bad, bc, da] = ["ABC", "BCD", "BAD", "BC", "DA"].map(arc);
const bases = {
  both: ["ab", "cd"],
  totalAB: ["ab", "sum"],
  gapCD: ["cd", "difference"],
  bothParts: ["sum", "difference"],
} as const;
const sideNames = { ab, cd, sum: `${ab}+${cd}`, difference: `${ab}-${cd}` };
const prompt = questions(
  ["both", "totalAB", "gapCD", "bothParts"],
  ["AD", "BC"],
  ["AB", "CD"],
  (pair, side, target) => {
    const [a, b] = bases[pair];
    return `사각형 $${roman("ABCD")}$가 중심이 ${O}인 원에 내접한다. $${ac}=${bd}$이고 $${sideNames[a]}=#$, $${sideNames[b]}=#$, $${segment(side)}=#$이다. 직선 $${base}$를 기준으로 ${O}가 ${C}와 같은 쪽인지 반대쪽인지 밝히고, ${O}에서 직선 $${line(target)}$까지의 거리를 구하여 그 이유를 설명하시오.`;
  },
);

// The two bases and a leg. Both positions of the centre occur, with
// genuinely different shapes even after removing a common scale.
const lengths = [
  [34, 14, 26],
  [22, 10, 10],
  [30, 6, 20],
  [26, 10, 10],
  [46, 10, 30],
  [16, 8, 5],
  [46, 26, 26],
  [30, 18, 10],
  [26, 6, 26],
  [38, 22, 10],
  [20, 4, 17],
  [58, 22, 30],
  [32, 16, 17],
  [38, 26, 10],
  [58, 38, 26],
  [46, 14, 20],
] as const;

function make(
  [long, short, leg]: (typeof lengths)[number],
  i: number,
): ReasoningCase {
  const { a: pair, b: sideName, goal, print } = prompt.at(i);
  const [u, v] = bases[pair],
    given = {
      ab: long,
      cd: short,
      sum: long + short,
      difference: long - short,
    };
  const { sum, difference } = given;
  const restore = {
    both: "",
    totalAB: `$${cd}=${sum}-${long}=${short}$이다.`,
    gapCD: `$${ab}=${short}+${difference}=${long}$이다.`,
    bothParts: `합과 차에서 $${ab}=(${sum}+${difference})\\div 2=${long}$, $${cd}=${sum}-${long}=${short}$이다.`,
  }[pair];
  const a = long / 2,
    b = short / 2;
  const h2 = leg ** 2 - (a - b) ** 2,
    h = Math.sqrt(h2);
  const delta = a * a - b * b;
  if (!Number.isInteger(h) || h <= 0 || h2 === delta || a <= b)
    throw new Error("외심의 위치를 확인해야 합니다.");
  const inside = delta < h2;
  const other = fraction(delta, h);
  const larger = inside ? h : other,
    smaller = inside ? other : h;
  const distance = fraction(Math.abs(h2 - delta), 2 * h);
  const far = fraction(h2 + delta, 2 * h);
  const side = inside ? "같은 쪽" : "반대쪽";
  const answer = `${side}, 거리 $${goal === "AB" ? distance : far}$`;
  return {
    parameters: { [u]: given[u], [v]: given[v], [sideName]: leg },
    branch: inside ? "두 변 사이의 중심" : "긴 변 너머의 중심",
    content: print(given[u], given[v], leg),
    answer,
    steps: [
      `길이가 같은 두 대각선이 지름이면 각각 원을 두 반원으로 나눈다. 아니면 양 끝을 중심과 이은 두 삼각형은 세 변이 각각 같아 합동이다. 따라서 호 $${abc}$는 현 $${bd}$가 나눈 두 호 중 하나와 길이가 같다.`,
      `${restore ? `${restore} ` : ""}호 $${abc}$와 호 $${bcd}$가 같으면 공통 부분인 호 $${bc}$를 뺀 두 호도 같아 $${ab}=${cd}$가 된다. $${long}\\ne ${short}$이므로 호 $${abc}$와 호 $${bad}$가 같다. 공통인 ${A}와 ${B} 사이를 빼면 호 $${bc}$와 호 $${da}$의 길이가 같다.`,
      `${sideName === "BC" ? `두 현도 같아 $${ad}=${segment("BC")}=${leg}$이다. ` : ""}이 두 호에 대한 원주각이 같아 $${angle("BAC")}=${angle("ACD")}$이다. 엇각이 같으므로 $${base}\\parallel ${top}$이다. 두 현의 수직이등분선은 모두 ${O}를 지나고 방향도 같아 한 직선이다.`,
      `$${ab}$와 $${cd}$의 중점을 ${M}, ${N}이라 하면 ${O}는 직선 $${axis}$ 위에 있다. 두 변 $${ad}$와 $${segment("BC")}$가 교차하지 않으므로 ${A}와 ${D}는 이 직선의 같은 쪽에 있고 이 직선까지의 거리는 $${long}\\div 2=${a}$, $${short}\\div 2=${b}$이다.`,
      `${D}에서 직선 $${base}$에 수선을 내리면 밑변이 $${a}-${b}=${a - b}$, 높이가 $${mn}$, 빗변이 $${ad}$인 직각삼각형이 생긴다. $${mn}^2=${leg}^2-${a - b}^2=${h2}$이므로 $${mn}=${h}$이다.`,
      `두 반지름 $${oa}$와 $${od}$는 길이가 같다. $x=${om}$, $y=${on}$이라 두면 $x^2+${a}^2=y^2+${b}^2$이다. 따라서 $y^2-x^2=${a * a}-${b * b}=${delta}$이고 $y>x$이다.`,
      `${O}가 ${M}과 ${N} 사이에 있으면 $x+y=${h}$이다. 바깥에 있으면 $y>x$이므로 ${M} 쪽으로만 나갈 수 있고 $y-x=${h}$이다. ${O}와 ${M}이 겹치면 두 식이 모두 성립한다.`,
      `$(y+x)(y-x)=${delta}$이므로 나머지 한 값은 $${delta}\\div ${h}=${other}$이다. $${larger}>${smaller}$이므로 겹치지 않고 $y+x=${larger}$, $y-x=${smaller}$이다. 따라서 ${O}는 ${inside ? `${M}과 ${N} 사이` : `${N}에서 ${M}을 지난 곳`}에 있다.`,
      `두 식을 빼면 $2x=${larger}-${smaller}$이므로 $x=${distance}$이다. 더하면 $2y=${larger}+${smaller}$이므로 $y=${far}$이다.`,
      `거꾸로 $${mn}=${h}$인 선분의 양 끝에 각각 길이 $${long}$, $${short}$인 선분을 중점에서 수직으로 교차하게 놓는다. ${A}와 ${D}를 같은 쪽에 두면 대칭에 의해 $${ac}=${bd}$이고 $${ad}^2=${segment("BC")}^2=${h2}+${(a - b) ** 2}=${leg ** 2}$이다.`,
      `정한 위치에 ${O}를 놓으면 $${far}${inside ? "+" : "-"}${distance}=${h}$이고 $${larger}\\times ${smaller}=${delta}$이다. $y^2-x^2=${delta}$이므로 네 꼭짓점은 ${O}에서 같은 거리에 있다. 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${long}\\ne ${short}$임을 이용해 호의 한 경우를 제외하고 두 변이 평행함을 보인다.`,
        `같은 길이의 두 현 $${ac}$, $${bd}$가 나누는 호를 비교한다.`,
        `두 대각선에 대한 원주각이 같거나 보각임을 써서 평행한 변을 정한다.`,
        `두 대각선이 같으면 항상 $${ab}=${cd}$라고 본다.`,
      ),
      mark(
        `두 현의 공통 수직이등분선을 찾아 $${mn}=${h}$를 얻는다.`,
        `두 현의 절반인 $${a}$와 $${b}$를 구한다.`,
        `대각선의 제곱을 $${leg}^2+${long}\\times ${short}$로 구하고 $${a + b}^2$을 뺀다.`,
        `수선을 내렸을 때 밑변을 $${a + b}$로 놓는다.`,
      ),
      mark(
        `거리의 합과 차가 차례로 $${larger}$, $${smaller}$인 이유를 설명한다.`,
        `두 반지름을 비교해 $y^2-x^2=${delta}$를 얻는다.`,
        `$y=${h}-x$와 $y=${h}+x$를 따로 풀어 음의 거리가 나오는 쪽을 버린다.`,
        `$y>x$인데도 ${N} 너머에 중심이 올 수 있다고 본다.`,
      ),
      mark(
        `$${goal === "AB" ? om : on}=${goal === "AB" ? distance : far}$를 구하고 ${side}에 놓이는 배치를 확인한다.`,
        goal === "AB"
          ? `$2x=${larger}-${smaller}$에서 거리를 구한다.`
          : `$2y=${larger}+${smaller}$에서 거리를 구한다.`,
        `세 점 ${A}, ${B}, ${D}가 이루는 삼각형의 외심을 정하고 대칭으로 ${C}까지의 거리도 확인한다.`,
        goal === "AB"
          ? `두 식을 더해 얻은 $${far}$를 긴 변까지의 거리로 쓴다.`
          : `두 식을 빼서 얻은 $${distance}$를 짧은 변까지의 거리로 쓴다.`,
      ),
    ],
  };
}

export const equalDiagonals = cyclic({
  id: "reasoning-m3-equal-diagonals",
  title: "대각선의 길이가 같은 사각형과 원의 중심",
  difficulty: "심화중",
  geometryPoints: "ABCDMNO",
  insight:
    "두 대각선에 대응하는 호의 두 가능성을 구별한 뒤 한 외심에서 두 현까지의 거리의 합과 차를 가려야 한다.",
  cases: lengths.map(make),
  solve(content, figure) {
    const {
      a: pair,
      goal,
      values: [u, v, leg],
    } = prompt.read(content, figure);
    const long =
      pair === "bothParts" ? (u + v) / 2 : pair === "gapCD" ? u + v : u;
    const short =
      pair === "both"
        ? v
        : pair === "totalAB"
          ? v - u
          : pair === "gapCD"
            ? u
            : u - long;
    if (long <= short || short <= 0)
      throw new Error("두 현의 길이를 확인해야 합니다.");
    // Reconstruct the diagonal and seek a centre at equal radii. The
    // half-bases can be quarters if their sum and difference are given.
    // Work at four times actual size, with signed distance k/(2h).
    // The difference of squared radii is strictly increasing in k.
    const a = 2 * long,
      b = 2 * short;
    const diagonal2 = 16 * (leg ** 2 + long * short);
    const h2 = diagonal2 - (a + b) ** 2;
    if (h2 <= 0) throw new Error("높이가 올바르지 않습니다.");
    let lo = -a * a,
      hi = 2 * h2;
    while (lo <= hi) {
      const k = Math.floor((lo + hi) / 2);
      const left = 4 * h2 * a * a + k * k;
      const right = 4 * h2 * b * b + (2 * h2 - k) ** 2;
      if (left < right) lo = k + 1;
      else if (left > right) hi = k - 1;
      else if (k === 0) break;
      else {
        const n = goal === "AB" ? Math.abs(k) : 2 * h2 - k;
        const h = Math.sqrt(h2);
        const distance = Number.isInteger(h)
          ? fraction(n, 8 * h)
          : `\\sqrt{${fraction(n * n, 64 * h2)}}`;
        return `${k > 0 ? "같은 쪽" : "반대쪽"}, 거리 $${distance}$`;
      }
    }
    throw new Error("중심의 위치를 정할 수 없습니다.");
  },
});
