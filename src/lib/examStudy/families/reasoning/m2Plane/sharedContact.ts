import type { ReasoningCase } from "../types";
import {
  incenter,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  segment,
  triangle,
} from "./common";

const [A, D, E, F, G, H] = [..."ADEFGH"].map(point);
const [ab, ac, bc, ad, bd, cd, de, df, ae, af, bg, ch, dg, dh] = [
  "AB",
  "AC",
  "BC",
  "AD",
  "BD",
  "CD",
  "DE",
  "DF",
  "AE",
  "AF",
  "BG",
  "CH",
  "DG",
  "DH",
].map(segment);
const [abc, abd, acd] = ["ABC", "ABD", "ACD"].map(triangle);
const sides = {
  양변: `$${ab}=#$, $${ac}=#$`,
  왼변: `$${ab}-${ac}=#$`,
  오른변: `$${ac}-${ab}=#$`,
};
const split = {
  두조각: `$${bd}=#$, $${cd}=#$이다`,
  전체: `$${bc}=#$, $${bd}=#$이다`,
  비: `$${bc}=#$, $${bd}:${cd}=#:#$이다`,
  중점: `${D}는 $${bc}$의 중점이다`,
};
const prompt = questions(
  ["양변", "왼변", "오른변"],
  ["두조각", "전체", "비", "중점"],
  ["위치"],
  (kind, cut) =>
    `$${abc}$의 변 $${bc}$에서 두 끝점이 아닌 점 ${D}를 잡는다. $${abd}$와 $${acd}$의 내접원이 $${ad}$에 접하는 점을 각각 ${E}, ${F}라 한다. ${sides[kind]}이고 ${split[cut]}. ${E}, ${F} 중 ${D}에 더 가까운 점과 두 점 사이의 거리를 구하시오. 두 점이 겹치면 그 사실을 밝히고, 어느 경우든 이유를 설명하시오.`,
);
const observations = [
  [15, 11, 10, 6],
  [14, 18, 20, 11],
  [22, 12, 24, 7, 5],
  [13, 19],
  [3, 11, 4],
  [6, 18, 12],
  [7, 21, 3, 4],
  [10],
  [8, 6, 12],
  [4, 22, 7],
  [6, 30, 2, 3],
  [12],
] as const;
function make(values: readonly number[], i: number): ReasoningCase {
  const { a: kind, b: cut, print } = prompt.at(i);
  const [m, n] = values;
  const [k, p, q] = values.slice(kind === "양변" ? 2 : 1);
  const side = kind === "양변" ? m - n : kind === "왼변" ? m : -m;
  const l =
    cut === "두조각"
      ? k
      : cut === "전체"
        ? p
        : cut === "비"
          ? (k * p) / (p + q)
          : 0;
  const r =
    cut === "두조각"
      ? p
      : cut === "전체"
        ? k - p
        : cut === "비"
          ? (k * q) / (p + q)
          : 0;
  const delta = l - r - side,
    distance = Math.abs(delta) / 2;
  const answer =
    delta === 0
      ? `${E}와 ${F}가 겹치고 거리 $0$`
      : `${delta < 0 ? E : F}, 거리 $${distance}$`;
  const foot =
    kind === "양변"
      ? `$${ac}-${ab}=${n}-${m}=${-side}$`
      : kind === "왼변"
        ? `$${ac}-${ab}=-(${ab}-${ac})=-${m}$`
        : `$${ac}-${ab}=${m}$`;
  const pieces =
    cut === "비"
      ? `밑변을 $${p}+${q}=${p + q}$등분한 한 몫은 $${k}\\div ${p + q}=${k / (p + q)}$이다. $${bd}=${k / (p + q)}\\times ${p}=${l}$, $${cd}=${k / (p + q)}\\times ${q}=${r}$이다.`
      : cut === "전체"
        ? `$${cd}=${bc}-${bd}=${k}-${p}=${r}$이다.`
        : cut === "중점"
          ? `${D}가 중점이므로 $${bd}=${cd}$이다.`
          : `두 조각의 길이는 주어진 대로 $${l}$, $${r}$이다.`;
  const offset = cut === "중점" ? "0" : `${l}-${r}=${l - r}`;
  const value = side > 0 ? `-${side}` : `+${-side}`;
  // A concrete triangle also witnesses consistency when just the difference
  // of two sides or the position of the midpoint is given.
  const base = cut === "중점" ? Math.abs(side) + 6 : l + r;
  const shorter = kind === "양변" ? Math.min(m, n) : base;
  const longer = shorter + Math.abs(side);
  const a = side > 0 ? longer : shorter,
    c = side > 0 ? shorter : longer;
  const proof = `$${ab}=${a}$, $${ac}=${c}$, $${bc}=${base}$${cut === "중점" ? `로 놓고 ${D}를 중점으로 잡으면` : `인 경우에`} $${longer}-${shorter}=${Math.abs(side)}<${base}<${a + c}=${a}+${c}$이므로 주어진 길이 조건으로 삼각형이 만들어진다.`;
  return {
    parameters: {
      legs: [kind, ...values.slice(0, kind === "양변" ? 2 : 1)],
      base: [cut, ...values.slice(kind === "양변" ? 2 : 1)],
    },
    branch:
      delta === 0
        ? "두 접점이 한 점에서 만남"
        : delta < 0
          ? "첫 삼각형의 접점이 더 가까움"
          : "둘째 삼각형의 접점이 더 가까움",
    content: print(...values),
    answer,
    steps: [
      `두 접점 모두 선분 $${ad}$ 위에 있으므로 $${de}$와 $${df}$의 차를 구하면 두 점의 순서도 알 수 있다. 한 꼭짓점에서 내접원의 두 접점까지의 길이가 같다는 성질을 이용한다.`,
      `$${abd}$의 내접원이 $${bd}$에 접하는 점을 ${G}라 하면 $${dg}=${de}$이다. 따라서 $${bg}=${bd}-${de}$, $${ae}=${ad}-${de}$이다. 변 $${ab}$ 위의 접점을 기준으로 두 길이를 더하면 $${ab}=${ae}+${bg}$이다.`,
      `이에 대입하면 $${ab}=${ad}-${de}+${bd}-${de}$이므로 $2${de}=${ad}+${bd}-${ab}$이다. 마찬가지로 $${acd}$의 내접원이 $${cd}$에 접하는 점을 ${H}라 하면 $${dh}=${df}$이다.`,
      `$${af}=${ad}-${df}$, $${ch}=${cd}-${df}$이므로 $${ac}=${af}+${ch}=${ad}+${cd}-2${df}$이다. 따라서 $2${df}=${ad}+${cd}-${ac}$이다.`,
      `첫 식에서 둘째 식을 빼면 $${ad}$가 없어져 $2(${de}-${df})=(${bd}-${cd})+(${ac}-${ab})$이다. ${pieces} $${bd}-${cd}=${offset}$이고 ${foot}이다.`,
      `$2(${de}-${df})=${l - r}${value}=${delta}$이므로 $${de}-${df}=${delta}\\div 2=${delta / 2}$이다. ${delta === 0 ? `같은 쪽으로 같은 거리만큼 떨어져 있으므로 두 점은 겹친다.` : `$${delta / 2}${delta < 0 ? "<" : ">"}0$이므로 $${de}${delta < 0 ? "<" : ">"}${df}$이다. 따라서 ${delta < 0 ? E : F}가 더 가깝고 거리는 $${distance}$이다.`}`,
      proof,
      `구한 차를 두 배 하면 $2\\times ${delta < 0 ? `(${delta / 2})` : delta / 2}=${delta}$로 두 조각의 차와 두 변의 차에서 구한 값과 같다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `각 삼각형에서 접선의 길이를 세 꼭짓점마다 짝지어 $2${de}$와 $2${df}$를 나타냈다.`,
        `${D}에서 재어 $${dg}=${de}$임을 보였다.`,
        `각 삼각형의 둘레를 반으로 나누고 맞은편 변을 빼서 두 길이를 각각 구했다. 이때 $${ab}-${ac}=${side}$이다.`,
        `서로 다른 내접원의 접점에도 같은 길이 성질을 그대로 적용하여 $${de}=${df}$라고 가정했다.`,
      ),
      mark(
        `공통인 길이를 없애고 $${bd}-${cd}=${l - r}$, $${ac}-${ab}=${-side}$를 더해 $${delta}$를 얻었다.`,
        `$${bd}-${cd}=${l - r}$를 구했다.`,
        `${A}에서 잰 두 접선 길이의 차를 먼저 구하고 $${ae}-${af}=${df}-${de}$에 대입해 $${delta / 2}$를 확인했다.`,
        `두 번째 식 전체를 빼지 않아 $${ac}-${ab}$ 대신 $${side}$를 더했다.`,
      ),
      mark(
        `$${de}-${df}=${delta / 2}$의 부호로 순서를 판정하고 두 점 사이의 거리 $${distance}$를 구했다.`,
        `두 배인 값 $${delta}$에서 실제 차를 구했다.`,
        `${A}에서 본 순서를 뒤집어 ${D}에서의 순서를 정했다. 결론은 ${answer}이다.`,
        delta === 0
          ? `차가 $0$인데도 두 접점은 반드시 다르다고 단정했다.`
          : `두 배인 $${Math.abs(delta)}$를 실제 거리로 썼다.`,
      ),
    ],
  };
}
export const sharedContact = plane({
  id: "reasoning-m2-plane-shared-contact",
  section: incenter,
  difficulty: "심화중",
  geometryPoints: "ABCDEFGH",
  title: "한 변 위에 놓인 두 내접원의 접점",
  insight:
    "서로 다른 원의 접선을 혼동하지 않고 각 원에서 세 쌍의 같은 길이를 찾아야 한다. 공통인 변의 길이를 없앤 뒤 차의 부호로 순서를 판별한다.",
  cases: observations.map(make),
  solve(content, figure) {
    const { a, b, values } = prompt.read(content, figure);
    const [m, n] = values,
      [k, p, q] = values.slice(a === "양변" ? 2 : 1);
    const unit = b === "비" ? p + q : 1;
    const bc = b === "중점" ? undefined : b === "두조각" ? k + p : k;
    const legs = a === "양변" ? m - n : a === "왼변" ? m : -m;
    if (bc !== undefined)
      possible(bc > Math.abs(legs) && (a !== "양변" || m + n > bc));
    const left =
      b === "중점" ? 0 : b === "두조각" ? k : b === "전체" ? p : k * p;
    const right = b === "중점" ? 0 : bc! * unit - left;
    possible(b === "중점" || (left > 0 && right > 0));
    // Compare the two semiperimeters less the side opposite A. With
    // A as origin along AD the ordering is reversed.
    const fromA1 = (a === "양변" ? m : Math.max(0, legs)) * unit - left;
    const fromA2 = (a === "양변" ? n : Math.max(0, -legs)) * unit - right;
    const change = fromA1 - fromA2;
    return change === 0
      ? `${E}와 ${F}가 겹치고 거리 $0$`
      : `${change > 0 ? E : F}, 거리 $${ratio(Math.abs(change), 2 * unit)}$`;
  },
});
