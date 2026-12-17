import { stableStringify } from "../../../identity";
import { point, roman, segment } from "../challenge/notation";
import { mark } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const [A, B, C, D, E, F, X, Y] = Array.from("ABCDEFXY", point);
const [ab, ae, cd, ed, ef, fb, fc, xf, ye] = [
  "AB",
  "AE",
  "CD",
  "ED",
  "EF",
  "FB",
  "FC",
  "XF",
  "YE",
].map(segment);
const equalRuns = tex`$${xf}=${ye}$`;

function prompt(base: number, top: number, left: number) {
  return tex`사다리꼴 $${roman("ABCD")}$의 아랫변은 $${ab}$, 윗변은 $${cd}$이다. 점 ${D}, ${C}에서 아랫변에 내린 수선의 발을 각각 ${E}, ${F}라 하고, 점 ${A}, ${E}, ${F}, ${B}는 이 순서로 놓여 있다. $${ab}=${base}$, $${cd}=${top}$, $${ae}=${left}$이다. 새 아랫변의 양 끝을 ${X}, ${Y}라 하자. 점 ${X}는 $${ae}$에서 ${E}가 아닌 점이고, 점 ${Y}는 $${fb}$에서 ${F}가 아닌 점이다. 양 끝 중 적어도 한 곳은 원래대로 둔다. 새 사다리꼴 $${roman("XYCD")}$의 두 대각선의 길이가 같아지려면 어느 끝을 얼마나 옮겨야 하는지 구하시오. 옮길 필요가 없으면 없다고 쓰고, 새 사다리꼴이 등변사다리꼴인지 그 이유와 함께 설명하시오.`;
}

function diagram(left: number, top: number, right: number) {
  const x = left * 13,
    y = (left + top) * 13,
    z = (left + top + right) * 13;
  return {
    version: 2,
    style: { font_size: 13, padding: 19 },
    points: {
      A: [0, 0],
      B: [z, 0],
      C: [y, -75],
      D: [x, -75],
      E: [x, 0],
      F: [y, 0],
    },
    labels: {
      A: { text: "A", dx: -10, dy: 10 },
      B: { text: "B", dx: 10, dy: 10 },
      C: { text: "C", dx: 8, dy: -10 },
      D: { text: "D", dx: -8, dy: -10 },
      E: { text: "E", dx: 0, dy: 11 },
      F: { text: "F", dx: 0, dy: 11 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      ED: { points: ["E", "D"], dash: "4 3" },
      FC: { points: ["F", "C"], dash: "4 3" },
    },
    angles: {
      atE: { vertex: "E", points: ["F", "D"], right: true, radius: 9 },
      atF: { vertex: "F", points: ["E", "C"], right: true, radius: 9 },
    },
  };
}

const overhang = (n: number) => tex`$${fb}=${n}$`;
const conclusion = "새 사다리꼴은 등변사다리꼴이다.";
function answerFor(left: number, right: number) {
  if (left === right) return tex`어느 끝도 옮길 필요가 없다. ${conclusion}`;
  const [start, toward] = left > right ? [A, E] : [B, F];
  return tex`점 ${start}를 점 ${toward} 쪽으로 $${Math.abs(left - right)}$만큼 옮긴다. ${conclusion}`;
}

function readTrapezoid(content: string, figure?: Record<string, unknown>) {
  const [base, top, left] = [...content.matchAll(/=(\d+)\$/gu)].map(([, n]) =>
    Number(n),
  );
  const right = base - (top + left);
  if (
    !(top > 0 && left > 0 && right > 0) ||
    content !== prompt(base, top, left) ||
    stableStringify(figure) !== stableStringify(diagram(left, top, right))
  ) {
    throw Error("사다리꼴의 평행한 두 변과 수선의 발을 확인해야 합니다.");
  }
  // For the original left and right endpoints the horizontal parts
  // of the diagonals are left + top and base - left. The longer of
  // these alone can be shortened to match the other.
  const leftRun = left + top;
  const rightRun = base - left;
  return { right, answer: answerFor(leftRun, rightRun) };
}

function makeCase(left: number, top: number, right: number): ReasoningCase {
  const base = left + top + right;
  const answer = answerFor(left, right);
  return {
    parameters: { left, top, right },
    branch:
      left === right
        ? "그대로 둠"
        : left > right
          ? "왼쪽 끝을 옮김"
          : "오른쪽 끝을 옮김",
    content: prompt(base, top, left),
    figureSpec: diagram(left, top, right),
    answer,
    steps: [
      tex`사각형 $${roman("EFCD")}$는 평행한 두 밑변과 그에 수직인 두 수선으로 이루어진 직사각형이다. 따라서 $${ef}=${cd}=${top}$이고 $${ed}=${fc}$이다. $${fb}=${base}-${left}-${top}$이므로 ${overhang(right)}이다.`,
      tex`두 대각선 $${segment("XC")}$와 $${segment("YD")}$은 두 직각삼각형 $\triangle ${roman("XFC")}$와 $\triangle ${roman("YED")}$의 빗변이다. 대각선 길이가 같으면 수선 길이도 같으므로 $\mathrm{RHS}$ 합동에 의해 ${equalRuns}이다.`,
      tex`거꾸로 ${equalRuns}이면 두 직각삼각형이 각각 직각을 이루는 두 변의 길이가 같아 합동이므로 대각선 길이도 같다. 두 가로 길이는 각각 $${ef}$에 $${segment("XE")}$와 $${segment("YF")}$의 길이를 더한 것이므로 대각선 길이가 같을 조건은 $${segment("XE")}=${segment("YF")}$이다.`,
      left === right
        ? "처음 두 끝에서 수선의 발까지의 길이가 이미 같으므로 두 끝을 그대로 둔다. 한 끝만 안쪽으로 옮기면 두 길이는 달라진다."
        : tex`처음 두 끝에서 수선의 발까지의 길이는 각각 $${left}$, $${right}$이다. 한 끝만 안쪽으로 옮기면 그쪽 길이만 줄어드므로 더 긴 쪽의 끝을 차이인 $${Math.abs(left - right)}$만큼 옮겨야 한다. 옮긴 끝에서 수선의 발까지의 길이는 $${Math.min(left, right)}$이므로 수선의 발과 겹치지 않는다.`,
      tex`끝을 정한 뒤 직각삼각형 $\triangle ${roman("XED")}$와 $\triangle ${roman("YFC")}$는 직각을 이루는 두 변의 길이가 같아 합동이다. 따라서 아랫변의 양 끝 각이 같으므로 ${conclusion} ${answer}`,
    ],
    methods: [
      mark(
        tex`직사각형 안의 윗변과 아랫변의 길이가 같음을 이용했다. ${overhang(right)}이다.`,
        "두 수선의 발 사이의 거리가 윗변 길이와 같음을 확인했다.",
        "아랫변을 세 선분의 합으로 나타내 오른쪽 끝 조각의 길이를 찾았다.",
        "아랫변과 윗변의 길이의 차를 전부 오른쪽 끝에 남은 길이로 보았다.",
      ),
      mark(
        tex`대각선이 같을 조건이 ${equalRuns}이고, 따라서 양 끝에서 가까운 수선의 발까지의 길이가 같을 조건이라고 설명했다.`,
        "두 대각선이 수선을 한 변으로 가진 직각삼각형의 빗변임을 밝혔다.",
        "두 대각선에 대해 같은 높이를 가진 직각삼각형의 합동을 필요조건과 충분조건으로 나누어 보였다.",
        "두 대각선이 같다는 사실에서 어느 방향의 가로 길이가 대응하는지 확인하지 않았다.",
      ),
      mark(
        tex`한쪽 끝만 안쪽으로 옮길 수 있는 조건을 사용하고 새 아랫변 양 끝의 각을 확인했다. ${answer}`,
        "옮길 끝과 길이를 바르게 구했거나 아랫변 양 끝의 각이 같음을 증명했다.",
        "바뀐 양 끝이 윗변의 중점을 지나는 수직선에 서로 대칭임을 증명했다.",
        "두 밑각을 확인하지 않고 한 쌍의 대변이 평행하다는 이유만으로 등변이라 판단했다.",
      ),
    ],
  };
}

export const trimmedTrapezoid: ReasoningFamily = {
  id: "reasoning-m2-phase2-trapezoid-one-end-trim",
  grade: "중2",
  section: "등변사다리꼴, 여러 가지 사각형",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-05-02-c5", "m2-05-05-c5", "m2-05-07-c1"],
  geometryPoints: "ABCDEFXY",
  title: "아랫변 한쪽 끝을 옮겨 대각선 길이 맞추기",
  insight:
    "두 대각선이 같은 높이의 직각삼각형에서 각각 빗변임을 이용한다. 가로 길이가 같아질 조건으로 한쪽 끝의 이동을 결정하고 밑각으로 등변사다리꼴을 확인한다.",
  cases: [
    [8, 7, 3],
    [4, 9, 7],
    [5, 6, 5],
    [9, 5, 4],
    [3, 8, 6],
    [6, 7, 6],
    [7, 10, 3],
    [5, 7, 9],
    [7, 5, 7],
    [10, 6, 6],
    [4, 8, 8],
    [8, 9, 8],
  ].map(([l, t, r]) => makeCase(l, t, r)),
  solve(content, figure) {
    return readTrapezoid(content, figure).answer;
  },
  methodEvidence(content, figure) {
    const { right, answer } = readTrapezoid(content, figure);
    return [[overhang(right)], [equalRuns], [answer]];
  },
};
