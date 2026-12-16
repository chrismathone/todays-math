import { angle, roman, segment } from "./challenge/notation";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "삼각형의 각의 이등분선";
const tex = String.raw;
const [A, B, C, D, E, P] = Array.from("ABCDEP", roman);
const [ab, ac, ad, ae, bc, bd, dc, be, ec, pb, pc] = [
  "AB",
  "AC",
  "AD",
  "AE",
  "BC",
  "BD",
  "DC",
  "BE",
  "EC",
  "PB",
  "PC",
].map(segment);
const [bac, bpc] = ["BAC", "BPC"].map(angle);
const [abc, pbc] = ["ABC", "PBC"].map((name) => tex`\triangle ${roman(name)}`);
const frac = (top: string | number, bottom: string | number) =>
  tex`\frac{${top}}{${bottom}}`;

type Candidate = "D" | "E" | "neither";

function candidatePrompt(
  a: number,
  c: number,
  base: number,
  fromB: number,
  fromC: number,
) {
  return tex`$${abc}$에서 점 $${A}$는 직선 $\overleftrightarrow{${roman("BC")}}$ 위에 있지 않다. 변 $${bc}$ 위에 점 $${B}$, $${D}$, $${E}$, $${C}$가 이 순서로 놓여 있다. $${ab}=${a}$, $${ac}=${c}$, $${bc}=${base}$, $${bd}=${fromB}$, $${ec}=${fromC}$이다. 두 선분 $${ad}$와 $${ae}$가 각각 내각 $${bac}$의 이등분선에 놓이는지 판단하시오. 밑변의 양 끝에서 두 후보까지의 길이를 이용하여 이유를 설명하시오.`;
}

function candidateAnswer(decision: Candidate) {
  if (decision === "neither")
    return tex`$${ad}$와 $${ae}$ 중 내각 $${bac}$의 이등분선에 놓이는 선분은 없다.`;
  const [yes, no] = decision === "D" ? [ad, ae] : [ae, ad];
  return tex`$${yes}$는 내각 $${bac}$의 이등분선에 놓이고, $${no}$는 이등분선에 놓이지 않는다.`;
}

function readLength(content: string, name: string) {
  const fragment = segment(name) + "=";
  const index = content.indexOf(fragment);
  const match =
    index < 0 ? null : /^(\d+)\$/.exec(content.slice(index + fragment.length));
  return Number(match?.[1]);
}

function readCandidates(content: string) {
  const [a, c, base, fromB, fromC] = ["AB", "AC", "BC", "BD", "EC"].map(
    (name) => readLength(content, name),
  ) as [number, number, number, number, number];
  requireCondition(
    a > 0 &&
      c > 0 &&
      base > Math.abs(a - c) &&
      base < a + c &&
      fromB > 0 &&
      fromC > 0 &&
      fromB + fromC < base &&
      content === candidatePrompt(a, c, base, fromB, fromC),
  );
  return { a, c, base, fromB, fromC };
}

const chooseBisectorCandidate: ReasoningFamily = {
  id: "reasoning-m2-basic-bisector-check-two-interior-candidates",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDE",
  title: "밑변의 두 후보에 대해 각의 이등분선인지 판단하기",
  insight:
    "밑변의 서로 다른 끝에서 잰 후보 위치를 같은 순서의 비로 바꾸어 이등분선의 조건을 검사한다.",
  cases: (
    [
      [2, 3],
      [3, 4],
      [3, 5],
      [4, 5],
    ] as const
  ).flatMap(([left, right]) =>
    range(2, 5).flatMap((unit) =>
      (["D", "E", "neither"] as const).map((decision) => {
        const a = left * (unit + 1);
        const c = right * (unit + 1);
        const base = (left + right) * unit;
        const fromB = left * unit - (decision === "D" ? 0 : 1);
        const fromC = right * unit - (decision === "E" ? 0 : 1);
        const toC = base - fromB;
        const toB = base - fromC;
        const answer = candidateAnswer(decision);
        return {
          parameters: { a, c, base, fromB, fromC },
          branch:
            decision === "D"
              ? "첫 후보만 맞음"
              : decision === "E"
                ? "둘째 후보만 맞음"
                : "두 후보 모두 맞지 않음",
          content: candidatePrompt(a, c, base, fromB, fromC),
          ...response(
            answer,
            tex`삼각형의 꼭짓점 $${A}$에서 그은 내각의 이등분선은 변 $${bc}$의 양 끝점 사이에 닿는다. 이등분선이 나눈 밑변의 두 부분을 점 $${B}$ 쪽, 점 $${C}$ 쪽 순서로 비교하면 그 비는 $${ab}:${ac}=${a}:${c}$이다.`,
            mark(
              tex`점의 순서가 $${B},\,\! ${D},\,\! ${E},\,\! ${C}$이므로 $${dc}=${bc}-${bd}=${base}-${fromB}=${toC}$, $${be}=${bc}-${ec}=${base}-${fromC}=${toB}$이다. 따라서 두 후보를 점 $${B}$ 쪽부터 쓴 길이의 비는 각각 $${bd}:${dc}=${fromB}:${toC}$, $${be}:${ec}=${toB}:${fromC}$이다.`,
              "한 후보에 대해 주어진 부분의 길이를 전체에서 빼고, 두 부분을 올바른 순서로 비교했다.",
              "각 후보에서 점과 밑변 양 끝점 사이의 거리를 먼저 써도 된다.",
              "한 후보는 왼쪽부터, 다른 후보는 오른쪽부터 길이의 비를 썼다.",
            ),
            mark(
              tex`점 $${D}$에 대해서는 $${fromB}\times ${c}=${fromB * c}$와 $${toC}\times ${a}=${toC * a}$가 ${decision === "D" ? "같다" : "다르다"}. 점 $${E}$에 대해서는 $${toB}\times ${c}=${toB * c}$와 $${fromC}\times ${a}=${fromC * a}$가 ${decision === "E" ? "같다" : "다르다"}. 따라서 $${ab}:${ac}$와 같은 비를 얻는 후보는 ${decision === "neither" ? "없다" : tex`점 $${roman(decision)}$ 하나이다`}.`,
              "한 후보의 비가 이등분선이 만드는 비와 같은지 바르게 비교했다.",
              "교차곱 대신 각 비를 가장 간단한 자연수의 비로 바꾸어 비교해도 된다.",
              "두 비에서 한 항의 크기만 비교해 전체 비가 같은지 판단했다.",
            ),
            tex`길이가 정해진 선분을 주어진 양의 비로 나누는 두 부분의 길이는 각각 하나로 정해진다. 따라서 선분 위에서 그 비로 나누는 점도 하나뿐이다. 그러므로 그 비가 맞는 후보는 실제 이등분선이 닿는 점이고, 비가 다른 후보는 이등분선이 닿는 점이 아니다.`,
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { a, c, base, fromB, fromC } = readCandidates(content);
    const splitFromB = (base * a) / (a + c);
    return candidateAnswer(
      fromB === splitFromB
        ? "D"
        : base - fromC === splitFromB
          ? "E"
          : "neither",
    );
  },
  methodEvidence(content) {
    const { a, c, base, fromB, fromC } = readCandidates(content);
    return [
      [
        tex`${dc}=${bc}-${bd}=${base}-${fromB}=${base - fromB}`,
        tex`${be}=${bc}-${ec}=${base}-${fromC}=${base - fromC}`,
      ],
      [
        tex`${fromB}\times ${c}=${fromB * c}`,
        tex`${base - fromC}\times ${c}=${(base - fromC) * c}`,
        "같은 비를 얻는 후보",
      ],
    ];
  },
};

function comparePrompt(a: number, c: number, otherA: number, otherC: number) {
  return tex`두 삼각형 $${abc}$와 $${pbc}$는 변 $${bc}$를 공유한다. 점 $${A}$와 $${P}$는 각각 직선 $\overleftrightarrow{${roman("BC")}}$ 위에 있지 않다. 내각 $${bac}$와 $${bpc}$의 이등분선이 변 $${bc}$의 양 끝점 사이에 닿는 점을 각각 $${D}$와 $${E}$라 한다. $${ab}=${a}$, $${ac}=${c}$, $${pb}=${otherA}$, $${pc}=${otherC}$이다. 점 $${B}$에서 $${D}$와 $${E}$까지의 거리 중 어느 것이 더 짧은지, 또는 두 거리가 같은지 판단하고 이유를 설명하시오.`;
}

function compareAnswer(cmp: number) {
  if (cmp === 0) return tex`$${bd}=${be}$이므로 두 거리가 같다.`;
  return cmp < 0
    ? tex`$${bd}<${be}$이므로 점 $${D}$가 점 $${B}$에 더 가깝다.`
    : tex`$${be}<${bd}$이므로 점 $${E}$가 점 $${B}$에 더 가깝다.`;
}

function readCompare(content: string) {
  const [a, c, otherA, otherC] = ["AB", "AC", "PB", "PC"].map((name) =>
    readLength(content, name),
  ) as [number, number, number, number];
  requireCondition(
    Math.min(a, c, otherA, otherC) > 0 &&
      Math.max(Math.abs(a - c), Math.abs(otherA - otherC)) <
        Math.min(a + c, otherA + otherC) &&
      content === comparePrompt(a, c, otherA, otherC),
  );
  return { a, c, otherA, otherC };
}

const compareSharedBaseSplits: ReasoningFamily = {
  id: "reasoning-m2-basic-bisector-compare-shares-of-common-base",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDEP",
  title: "같은 밑변에서 두 이등분점의 위치 비교하기",
  insight:
    "두 삼각형의 옆변 길이가 모두 달라질 때, 같은 밑변에서 한쪽 조각이 차지하는 비율을 비교한다.",
  cases: range(2, 7).flatMap((unit) =>
    [2, 3].flatMap((scale) =>
      [-1, 0, 1].map((offset) => {
        const a = 3 * unit;
        const c = 4 * unit;
        const otherA = a * scale + offset;
        const otherC = c * scale;
        const leftSum = a + c;
        const rightSum = otherA + otherC;
        const firstCross = a * rightSum;
        const secondCross = otherA * leftSum;
        const sign = offset < 0 ? ">" : offset > 0 ? "<" : "=";
        const answer = compareAnswer(-offset);
        return {
          parameters: { a, c, otherA, otherC },
          branch:
            offset < 0
              ? "둘째 이등분점이 더 가까움"
              : offset > 0
                ? "첫 이등분점이 더 가까움"
                : "두 이등분점이 같은 위치",
          content: comparePrompt(a, c, otherA, otherC),
          ...response(
            answer,
            tex`두 이등분선이 모두 같은 변 $${bc}$의 양 끝점 사이에 닿으므로 $${bc}=${bd}+${dc}=${be}+${ec}$이다.`,
            mark(
              tex`내각의 이등분선의 성질에 따라 $${bd}:${dc}=${ab}:${ac}=${a}:${c}$이고, $${be}:${ec}=${pb}:${pc}=${otherA}:${otherC}$이다. 각 비에서 두 항의 합을 전체로 보면 $${frac(bd, bc)}=${frac(a, a + "+" + c)}=${frac(a, leftSum)}$, $${frac(be, bc)}=${frac(otherA, otherA + "+" + otherC)}=${frac(otherA, rightSum)}$이다.`,
              "두 이등분선 중 하나에 대해 밑변의 두 부분의 비나 전체에 대한 비율을 바르게 구했다.",
              "두 부분의 비를 약분한 뒤 같은 밑변에 대한 한쪽의 비율을 구해도 된다.",
              "한 부분을 다른 부분으로 나눈 비를 그 부분이 밑변 전체에서 차지하는 비율로 썼다.",
            ),
            mark(
              tex`두 분수의 분모는 모두 양수이다. $${a}\times ${rightSum}=${firstCross}${sign}${secondCross}=${otherA}\times ${leftSum}$이므로 $${frac(a, leftSum)}${sign}${frac(otherA, rightSum)}$이다. 두 비율의 기준인 밑변이 같으므로 $${bd}${sign}${be}$이다.`,
              "두 분수를 비교했거나, 밑변이 같으므로 두 비율로 실제 거리를 비교할 수 있다고 설명했다.",
              "두 비율을 통분하여 분자만 비교해도 된다.",
              "밑변에 대한 비율을 구하지 않고 옆변의 길이가 더 크다는 이유만으로 위치를 정했다.",
            ),
            tex`두 점은 모두 점 $${B}$에서 점 $${C}$로 향하는 같은 방향에 있다. $${bd}$와 $${be}$의 크기 관계로 점 $${B}$에서 더 가까운 점을 판단할 수 있고, 두 길이가 같다면 $${D}$와 $${E}$는 같은 점이다.`,
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { a, c, otherA, otherC } = readCompare(content);
    return compareAnswer(a * otherC - otherA * c);
  },
  methodEvidence(content) {
    const { a, c, otherA, otherC } = readCompare(content);
    return [
      [
        tex`${bd}:${dc}=${ab}:${ac}`,
        tex`${be}:${ec}=${pb}:${pc}`,
        frac(a, a + c),
        frac(otherA, otherA + otherC),
      ],
      [
        tex`${a}\times ${otherA + otherC}=${a * (otherA + otherC)}`,
        "기준인 밑변이 같으므로",
      ],
    ];
  },
};

export const m2BasicAngleBisector = [
  chooseBisectorCandidate,
  compareSharedBaseSplits,
];
