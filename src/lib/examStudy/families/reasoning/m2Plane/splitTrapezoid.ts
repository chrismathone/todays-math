import type { ReasoningCase } from "../types";
import {
  gcd,
  mark,
  plane,
  point,
  possible,
  questions,
  pairs,
  recover,
  roman,
  segment,
  trapezoids,
  triangle,
  tuples,
  type Balance,
} from "./common";

const [C, D, E, F, P, Q] = [..."CDEFPQ"].map(point);
const [ab, bc, cd, ad, ae, bf, ef, ap, dq, bp, cq, pq, de, cf] = [
  "AB",
  "BC",
  "CD",
  "AD",
  "AE",
  "BF",
  "EF",
  "AP",
  "DQ",
  "BP",
  "CQ",
  "PQ",
  "DE",
  "CF",
].map(segment);
const [poly, left, right] = ["ABCD", "APQD", "PBCQ"].map(roman);
const sizes = {
  아랫변: `$${ab}=#$`,
  윗변: `$${cd}=#$`,
  차: `$${ab}-${cd}=#$`,
  비: `$${ab}:${cd}=#:#$`,
};
const comparisons = {
  순서: `사각형 $${left}$와 사각형 $${right}$의 넓이의 비는 차례로`,
  크기: "두 조각 중 큰 넓이와 작은 넓이의 비는",
  전체: `사각형 $${left}$와 사각형 $${poly}$의 넓이의 비는 차례로`,
};
const prompt = questions(
  ["아랫변", "윗변", "차", "비"],
  ["순서", "크기", "전체"],
  ["길이"],
  (size, order) =>
    `$${ab}\\parallel ${cd}$, $${ab}>${cd}$인 등변사다리꼴 $${poly}$에서 ${sizes[size]}이다. 두 변 $${ab}$, $${cd}$의 내부에 각각 ${P}, ${Q}를 잡아 $${pq}\\perp ${ab}$가 되게 했다. 두 조각의 둘레의 차는 $#$이고 ${comparisons[order]} $#:#$이다. 가능한 $(${ap},${dq})$를 모두 구하고 그 이유를 설명하시오.`,
);
// The two equal overhangs and the two portions of the shorter base.
const slices = [
  [3, 4, 7],
  [5, 8, 2],
  [4, 9, 3],
  [6, 10, 4],
  [2, 5, 11],
  [7, 3, 8],
  [4, 2, 9],
  [8, 7, 3],
  [3, 6, 10],
  [5, 12, 7],
  [4, 3, 13],
  [6, 5, 9],
] as const;

function make([x, u, v]: (typeof slices)[number], i: number): ReasoningCase {
  const { a: size, b: order, print } = prompt.at(i);
  const a = 2 * x + u + v,
    b = u + v,
    leftSum = x + 2 * u,
    rightSum = x + 2 * v,
    total = a + b;
  const delta = Math.abs(leftSum - rightSum),
    legGcd = gcd(a, b),
    g = gcd(leftSum, rightSum);
  const pair = order === "크기" ? [Math.max(u, v), Math.min(u, v)] : [u, v];
  const p = (x + 2 * pair[0]) / g,
    q = (x + 2 * pair[1]) / g;
  const k = order === "전체" ? p + q : q;
  const info =
    size === "비"
      ? [a / legGcd, b / legGcd]
      : [size === "아랫변" ? a : size === "윗변" ? b : a - b];
  const gap = Math.abs(p - q);
  const split = {
    아랫변: `$${cd}=${total}-${a}=${b}$이다.`,
    윗변: `$${ab}=${total}-${b}=${a}$이다.`,
    차: `합에서 차를 빼면 $2${cd}=${total}-${a - b}=${2 * b}$이므로 $${cd}=${2 * b}\\div 2=${b}$, $${ab}=${total}-${b}=${a}$이다.`,
    비: `두 밑변의 합은 $${info[0]}+${info[1]}=${total / legGcd}$몫이고 한 몫은 $${total}\\div ${total / legGcd}=${legGcd}$이다. 따라서 $${ab}=${legGcd}\\times ${info[0]}=${a}$, $${cd}=${legGcd}\\times ${info[1]}=${b}$이다.`,
  };
  const options = order === "크기" ? [Math.min(u, v), Math.max(u, v)] : [u];
  const answer = tuples(options.map((f) => [x + f, f]));
  const transitions = options.map((t) => {
    const h = x + 2 * t,
      other = total - h;
    const verify =
      order === "크기"
        ? `$${Math.max(h, other)}:${Math.min(h, other)}=${p}:${q}$`
        : `$${h}:${order === "전체" ? total : other}=${p}:${k}$`;
    return `$${ap}+${dq}=${h}$인 경우 $2${dq}=${h}-${x}=${2 * t}$이므로 $${dq}=${2 * t}\\div 2=${t}$, $${ap}=${x}+${t}=${x + t}$이다. $0<${t}<${b}$이고 다른 쪽의 합은 $${total}-${h}=${other}$이다. 따라서 넓이의 비는 ${verify}이고 둘레의 차는 $${Math.max(h, other)}-${Math.min(h, other)}=${delta}$이다.`;
  });
  return {
    parameters: {
      bases: [size, ...info],
      perimeterGap: delta,
      areas: [order, p, k],
    },
    branch:
      order === "크기"
        ? "양쪽을 바꾸어도 넓이 조건이 같음"
        : order === "순서"
          ? "기록 순서대로 두 밑변의 합 배분"
          : "전체 넓이에서 다른 조각을 복원",
    content: print(...info, delta, p, k),
    answer,
    steps: [
      `조각마다 평행한 두 변의 길이를 더한 값을 비교한다. $u=${ap}+${dq}$, $v=${bp}+${cq}$로 놓으면 두 조각의 높이는 모두 $${pq}$이므로 넓이는 각각 $u\\times ${pq}\\div 2$, $v\\times ${pq}\\div 2$이다. 따라서 두 넓이의 비는 $u:v$이다.`,
      `두 조각의 둘레는 각각 $u+${ad}+${pq}$, $v+${bc}+${pq}$이다. 등변사다리꼴이므로 $${ad}=${bc}$이다. 따라서 둘레의 차는 $u$와 $v$의 차인 $${delta}$이다.`,
      `${order === "전체" ? `전체가 $${k}$몫이고 한쪽이 $${p}$몫이므로 나머지는 $${k}-${p}=${q}$몫이다.` : order === "크기" ? "어느 조각이 큰지는 정해지지 않았으므로 큰 쪽부터 계산한다." : "주어진 순서로 두 조각을 비교한다."} 양쪽에 배정된 몫의 수는 $${Math.max(p, q)}$와 $${Math.min(p, q)}$이다. 그 차는 $${Math.max(p, q)}-${Math.min(p, q)}=${gap}$이므로 한 몫은 $${delta}\\div ${gap}=${g}$이다. 두 합은 $${p}\\times ${g}=${p * g}$, $${q}\\times ${g}=${q * g}$이다.`,
      `$${ab}+${cd}=u+v=${p * g}+${q * g}=${total}$이다. ${split[size]}`,
      `${D}, ${C}에서 $${ab}$에 내린 수선의 발을 각각 ${E}, ${F}라 한다. 아랫변이 더 길고 두 밑각이 같으므로 두 발은 아랫변 안에 있다. 직사각형 $${roman("EFCD")}$에서 $${ef}=${cd}=${b}$, $${de}=${cf}$이다. 빗변도 같으므로 $${triangle("ADE")}$와 $${triangle("BCF")}$는 합동이다.`,
      `$${ae}=${bf}$이므로 $2${ae}=${a}-${b}=${2 * x}$, $${ae}=${2 * x}\\div 2=${x}$이다. $${segment("EP")}=${dq}$이므로 $${ap}=${x}+${dq}$이다. 따라서 $u=${x}+2${dq}$이다.`,
      ...transitions,
      `길이가 $${a}$인 밑변 양 끝에서 $${x}$씩 들어간 두 점에 같은 쪽으로 길이가 같은 수선을 세우면 윗변의 길이가 $${a}-2\\times ${x}=${a}-${2 * x}=${b}$인 등변사다리꼴을 만들 수 있다. ${D}에서 ${C} 쪽으로 구한 길이만큼 옮겨 ${Q}를 잡고 수선을 내리면 ${P}도 밑변 안에 있다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `높이와 양쪽 옆변을 비교하여 평행한 변들의 두 합이 $${p}:${q}$의 비를 이루고 그 차가 $${delta}$임을 보였다.`,
        `조각의 둘레를 비교하면서 공통인 $${pq}$와 길이가 같은 두 변을 지웠다.`,
        `두 조각을 각각 한 번 더 그려 평행사변형으로 붙이면 높이는 같고 밑변의 비가 $${p}:${q}$임을 보였다.`,
        `둘레의 차 $${delta}$를 넓이의 차로 사용하여 공통 높이를 빠뜨렸다.`,
      ),
      mark(
        `주어진 비와 차에서 두 합 $${p * g}$, $${q * g}$를 구하고 양쪽으로 튀어나온 길이 $${x}$를 얻었다.`,
        `두 넓이의 비 $${p}:${q}$와 둘레의 차 $${delta}$에서 한 몫에 해당하는 길이 $${g}$를 구했다.`,
        `두 밑변의 중점을 이은 대칭축을 이용해 $${ab}-${cd}=${2 * x}$가 반씩 나뉨을 보였다.`,
        `밑변 길이의 차 $${2 * x}$가 모두 한쪽에 있다고 보았다.`,
      ),
      mark(
        `두 합을 놓을 수 있는 모든 순서를 따져 ${answer}을 얻고 두 점이 모두 변 안에 있음을 확인했다.`,
        `$${ap}=${x}+${dq}$를 세우고 한 가지 순서에서 $${dq}$를 구했다.`,
        `둘레의 차가 이동 거리의 $4$배이므로 대칭축에서 $${delta}\\div 4=${delta / 4}$만큼 옮기는 방향을 정했다.`,
        `윗변의 길이 $${b}$를 둘로 나눌 때 조각의 길이 차를 $${delta}$로 보아 아랫변에서 생기는 차를 세지 않았다.`,
      ),
    ],
  };
}

export const splitTrapezoid = plane({
  id: "reasoning-m2-plane-split-trapezoid",
  section: trapezoids,
  difficulty: "심화중",
  geometryPoints: "ABCDEFPQ",
  title: "등변사다리꼴을 나눈 두 조각의 둘레와 넓이",
  insight:
    "둘레와 넓이에서 같은 길이의 합을 찾아 두 조각에 배분한다. 두 밑변의 차를 양쪽에서 똑같이 나누는 이유와 배분 순서를 확인해야 한다.",
  cases: slices.map(make),
  solve(content, figure) {
    const { a: size, b: order, values } = prompt.read(content, figure);
    const [n, t] = values;
    const [D, p, k] = values.slice(size === "비" ? 2 : 1);
    const q = order === "전체" ? k - p : k;
    possible(q > 0 && p !== q && (order !== "크기" || p > q));
    // Use a cut through the two midpoints as reference. Translating
    // this cut by a length e creates a perimeter difference of 4e.
    const div = Math.abs(p - q);
    const constraint: Balance =
      size === "아랫변"
        ? [1, 0, n * div]
        : size === "윗변"
          ? [0, 1, n * div]
          : size === "차"
            ? [1, -1, n * div]
            : [t, -n, 0];
    const lengths = recover([1, 1, (p + q) * D], constraint);
    possible(!!lengths);
    const { u, v, unit } = lengths;
    const scale = div * unit;
    possible(u > v && D * scale < 2 * v);
    const directions = order === "크기" ? [-1, 1] : [Math.sign(p - q)];
    return pairs(
      directions.map((s) => [2 * u + s * D * scale, 2 * v + s * D * scale]),
      4 * scale,
    );
  },
});
