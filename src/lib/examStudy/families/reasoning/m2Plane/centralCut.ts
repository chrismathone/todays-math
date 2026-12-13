import type { ReasoningCase } from "../types";
import {
  angle,
  gcd,
  mark,
  plane,
  point,
  possible,
  properties,
  questions,
  ratio,
  recover,
  roman,
  segment,
  triangle,
  type Balance,
} from "./common";

const [A, D, O, P, Q] = [..."ADOPQ"].map(point);
const [ab, ad, bc, cd, ap, cq, pb, dq, ao, oc, op, oq, pq] = [
  "AB",
  "AD",
  "BC",
  "CD",
  "AP",
  "CQ",
  "PB",
  "DQ",
  "AO",
  "OC",
  "OP",
  "OQ",
  "PQ",
].map(segment);
const [whole, left, right] = ["ABCD", "APQD", "PBCQ"].map(roman);
const scales = {
  바깥: `원래 평행사변형의 둘레는`,
  안쪽: `사각형 $${left}$의 둘레는`,
  두개: `원래 평행사변형과 사각형 $${right}$의 둘레의 합은`,
  모두: "세 사각형의 둘레의 합은",
};
const prompt = questions(
  ["바깥", "안쪽", "두개", "모두"],
  ["차", "비", "선분"],
  ["둘레"],
  (scale, kind) =>
    `평행사변형 $${whole}$의 두 대각선의 교점 ${O}를 지나는 직선이 변 $${ab}$, $${cd}$의 내부에서 각각 ${P}, ${Q}와 만난다. 원래 사각형과 잘린 두 사각형의 둘레 중 가장 긴 것을 $u$, 가장 짧은 것을 $v$라 한다. ${scales[scale]} $#$이고 $${kind === "차" ? "u-v=#" : kind === "비" ? "u:v=#:#" : `${pq}:v=#:#`}$이다. 세 둘레를 큰 것부터 쓰고 $${op}$의 길이와 그 이유를 설명하시오.`,
);
// Each pair also gives a rectangular realisation of the two observations.
const pieces = [
  [5, 8],
  [7, 4],
  [8, 10],
  [9, 12],
  [6, 8],
  [11, 6],
  [13, 10],
  [8, 14],
  [4, 12],
  [15, 6],
  [10, 16],
  [12, 18],
] as const;
function make(
  [width, height]: (typeof pieces)[number],
  i: number,
): ReasoningCase {
  const { a: scale, b: kind, print } = prompt.at(i);
  const u = 2 * (width + height),
    v = width + 2 * height;
  const m = { 바깥: u, 안쪽: v, 두개: u + v, 모두: u + 2 * v }[scale];
  const g = gcd(kind === "비" ? u : height, v);
  const p = (kind === "비" ? u : height) / g,
    q = v / g,
    opLength = height / 2;
  const shown = kind === "차" ? [width] : [p, q];
  const steps: string[] = [];
  const expr = { 바깥: "u", 안쪽: "v", 두개: "u+v", 모두: "u+2v" }[scale];
  if (kind === "차") {
    const coeff = scale === "모두" ? 3 : 2;
    const obtain = {
      바깥: `$u=${m}$이므로 $v=${m}-${width}=${v}$이다.`,
      안쪽: `$v=${m}$이므로 $u=${m}+${width}=${u}$이다.`,
      두개: `$u=v+${width}$를 $u+v=${m}$에 대입하면 $2v+${width}=${m}$이다.`,
      모두: `$u=v+${width}$를 $u+2v=${m}$에 대입하면 $3v+${width}=${m}$이다.`,
    };
    steps.push(`$u-v=${width}$에서 $u=v+${width}$이다. ${obtain[scale]}`);
    if (scale === "두개" || scale === "모두")
      steps.push(
        `$${coeff}v=${m}-${width}=${m - width}$이므로 $v=${m - width}\\div ${coeff}=${v}$이고 $u=${v}+${width}=${u}$이다.`,
      );
  } else {
    const a = kind === "비" ? p : 2 * (q - p);
    if (kind === "선분")
      steps.push(
        `$v$가 $${q}$몫일 때 $${pq}$는 $${p}$몫이다. $v$에서 $${pq}$를 빼면 원래 둘레의 절반이므로 이는 $${q}-${p}=${q - p}$몫이다. 따라서 $u$는 $2\\times ${q - p}=${a}$몫이다.`,
      );
    const count = m / g;
    const total = {
      바깥: `$u$는 $${a}$몫`,
      안쪽: `$v$는 $${q}$몫`,
      두개: `$u+v$는 $${a}+${q}=${count}$몫`,
      모두: `$u+2v$는 $${a}+2\\times ${q}=${a}+${2 * q}=${count}$몫`,
    }[scale];
    steps.push(
      `$u:v=${a}:${q}$이고 ${total}이다. 한 몫은 $${m}\\div ${count}=${g}$이므로 $u=${g}\\times ${a}=${u}$, $v=${g}\\times ${q}=${v}$이다.`,
    );
  }
  const answer = `둘레 $${u}$, $${v}$, $${v}$, $${op}=${opLength}$`;
  const proof = {
    바깥: `$2\\times ${u / 2}=${m}$`,
    안쪽: `$${u / 2}+${height}=${m}$`,
    두개: `$${u}+${v}=${m}$`,
    모두: `$${u}+${v}+${v}=${u + v}+${v}=${m}$`,
  }[scale];
  return {
    parameters: { total: [scale, m], comparison: [kind, ...shown] },
    branch:
      kind === "차"
        ? "두 둘레의 차로 복원"
        : kind === "비"
          ? "두 둘레를 같은 몫으로 환산"
          : "절단선의 비를 바깥 둘레의 비로 전환",
    content: print(m, ...shown),
    answer,
    steps: [
      `잘린 두 사각형의 둘레를 비교하려면 마주 보는 변 위에서 서로 대응하는 부분을 찾아야 한다. 두 대각선이 서로를 이등분하므로 $${ao}=${oc}$이다. 맞꼭지각이므로 $${angle("AOP")}=${angle("COQ")}$이고 평행선의 엇각이므로 $${angle("OAP")}=${angle("OCQ")}$이다.`,
      `한 변과 양 끝 각이 각각 같으므로 $${triangle("AOP")}\\equiv ${triangle("COQ")}$이다. 따라서 $${ap}=${cq}$, $${op}=${oq}$이다. 또 $${ab}=${cd}$에서 같은 길이를 빼면 $${pb}=${dq}$이다.`,
      `$${ap}+${dq}=${ap}+${pb}=${ab}$이고 $${pb}+${cq}=${ab}$이다. $${ad}=${bc}$이므로 두 조각의 둘레는 모두 $${ab}+${ad}+${pq}$이다.`,
      `곧바로 ${P}에서 ${Q}로 가는 길은 ${A}, ${D}를 거쳐 가는 길보다 짧다. 실제로 $${pq}<${ap}+${segment("AQ")}$이고 $${segment("AQ")}<${ad}+${dq}$이므로 $${pq}<${ab}+${ad}$이다. 따라서 원래 둘레 $2(${ab}+${ad})$가 가장 길다.`,
      `세 둘레는 $u$, $v$, $v$이고 $v=\\frac{u}{2}+${pq}$이다. 주어진 둘레 기록은 $${expr}=${m}$이다.`,
      ...steps,
      `$${pq}=v-\\frac{u}{2}=${v}-${u}\\div 2=${v}-${u / 2}=${height}$이다. $${op}=${oq}$이므로 $${op}=${height}\\div 2=${opLength}$이다.`,
      `실제로 $${ab}=${u / 2}-${height}=${width}$, $${ad}=${height}$인 직사각형을 그리고 마주 보는 변 $${ab}$, $${cd}$의 중점을 이으면 중심을 지나고 길이가 $${height}$인 선분이 된다. 이때 둘레 기록은 ${proof}이고 ${kind === "차" ? `차는 $${u}-${v}=${width}$이다.` : `주어진 비는 $${kind === "비" ? u : height}:${v}=${p}:${q}$이다.`} 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `두 대각선의 성질과 합동으로 $${op}=${oq}$, $${ap}=${cq}$, $${pb}=${dq}$를 확인했다.`,
        `마주 보는 두 삼각형에서 $${ao}=${oc}$와 같은 각 한 쌍을 찾았다.`,
        `${O}를 중심으로 반 바퀴 돌려 두 쌍의 대각 꼭짓점과 두 교점이 서로 바뀜을 보여 둘레가 둘 다 $${v}$임을 밝혔다.`,
        `둘레가 $${u}$인 평행사변형에서 임의의 두 대변을 이은 선분도 항상 이등분된다고 가정했다.`,
      ),
      mark(
        `두 조각의 둘레에서 $${pq}$를 빼면 원래 둘레의 절반이 됨을 보이고 꺾인 길과 비교해 $u=${u}>${v}=v$를 설명했다.`,
        `잘린 두 사각형의 둘레가 모두 $${v}$로 같음을 설명했다.`,
        `두 조각의 둘레를 합할 때 $${pq}=${height}$가 두 번 들어감을 보이고 반대편 경계로 돌아가는 길보다 짧음을 이용했다.`,
        `주어진 $${expr}=${m}$을 해석할 때 잘린 사각형의 둘레를 가장 큰 값으로 정했다.`,
      ),
      mark(
        `주어진 조건으로 $u=${u}$, $v=${v}$를 얻고 $${op}=${opLength}$를 구하여 검산했다.`,
        `$${pq}=${height}$를 계산했다.`,
        `$v=\\frac{u}{2}+2${op}$에 기록을 직접 대입해 $${op}=${opLength}$를 먼저 구했다.`,
        `구한 절단선 전체 길이 $${height}$를 $${op}$의 길이로 썼다.`,
      ),
    ],
  };
}
export const centralCut = plane({
  id: "reasoning-m2-plane-central-cut",
  section: properties,
  difficulty: "심화중",
  geometryPoints: "ABCDOPQ",
  title: "평행사변형을 가른 선분과 세 둘레",
  insight:
    "교점 양쪽의 두 선분을 맞바꿔 잘린 두 사각형의 둘레가 같음을 증명하고, 꺾인 길과 곧은 길을 비교하여 크기 순서까지 결정해야 한다.",
  cases: pieces.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [m, p, q],
    } = prompt.read(content, figure);
    // The boundary from P to Q on either side is u. Let v be the
    // straight cut, so the three records are 2u, u+v and u+v.
    const record: Record<typeof a, Balance> = {
      바깥: [2, 0, m],
      안쪽: [1, 1, m],
      두개: [3, 1, m],
      모두: [4, 2, m],
    };
    const comparison: Balance =
      b === "차"
        ? [1, -1, p]
        : b === "비"
          ? [2 * q - p, -p, 0]
          : [-p, q - p, 0];
    const hit = recover(record[a], comparison);
    possible(!!hit && hit.u > hit.v);
    const { u, v, unit } = hit;
    const small = ratio(u + v, unit);
    return `둘레 $${ratio(2 * u, unit)}$, $${small}$, $${small}$, $${op}=${ratio(v, 2 * unit)}$`;
  },
});
