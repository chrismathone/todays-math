import { stableStringify } from "../../identity";
import { roman, segment } from "./challenge/notation";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "평행사변형이 되는 조건";
const tex = String.raw;
const [A, B, C, D, E, F, O] = Array.from("ABCDEFO", roman);
const [ab, ac, bc, bd, cd, da, bo, od, eo, of, ef] = [
  "AB",
  "AC",
  "BC",
  "BD",
  "CD",
  "DA",
  "BO",
  "OD",
  "EO",
  "OF",
  "EF",
].map(segment);
const tri = (name: string) => tex`\triangle ${roman(name)}`;

function crossedRodsFigure(longerOnB: boolean) {
  // Constant schematic distances in each direction branch. The relative
  // order is faithful, but the drawing does not give the amount to move.
  return {
    version: 2,
    style: { padding: 16, font_size: 19 },
    points: {
      A: [-42, -64],
      B: [longerOnB ? -86 : -58, 0],
      C: [42, 64],
      D: [longerOnB ? 58 : 86, 0],
      O: { x: 0, y: 0, dot: true },
    },
    labels: {
      A: { text: "A", dx: -7, dy: -12 },
      B: { text: "B", dx: -14, dy: 0 },
      C: { text: "C", dx: 7, dy: 13 },
      D: { text: "D", dx: 14, dy: 0 },
      O: { text: "O", dx: 12, dy: -14 },
    },
    segments: {
      AC: ["A", "C"],
      BD: ["B", "D"],
      AB: { points: ["A", "B"], dash: "4 4" },
      BC: { points: ["B", "C"], dash: "4 4" },
      CD: { points: ["C", "D"], dash: "4 4" },
      DA: { points: ["D", "A"], dash: "4 4" },
    },
  };
}

function rodsPrompt(total: number, left: number) {
  return tex`볼록사각형 $${roman("ABCD")}$에서 대각선 $${ac}$와 $${bd}$는 두 곧은 막대이고, 두 막대는 점 $${O}$에서 만난다. 점 $${O}$는 $${ac}$의 중점이다. $${bd}$와 $${bo}$의 길이는 차례로 $${total}\,\mathrm{cm}$, $${left}\,\mathrm{cm}$이다. 막대 $${ac}$는 고정하고 막대 $${bd}$만 처음 놓인 직선을 따라 길이를 바꾸지 않고 민다. 두 막대는 계속 점 $${O}$에서 만나며, 밀어 옮긴 점 $${B}$와 $${D}$의 새 위치를 각각 $${E}$, $${F}$라 한다. $${A}$, $${E}$, $${C}$, $${F}$를 이 순서로 이은 볼록사각형이 평행사변형이 되게 하려면 막대 $${bd}$를 처음 $${B}$ 쪽과 처음 $${D}$ 쪽 중 어느 쪽으로 몇 $\mathrm{cm}$ 밀어야 하는지 구하고 이유를 설명하시오. 그림은 처음 위치의 관계를 나타내며 길이의 비율은 실제와 다를 수 있다.`;
}

function rodsAnswer(shift: number) {
  const toward = shift > 0 ? D : B;
  return tex`막대 $${bd}$를 처음 $${toward}$ 쪽으로 $${Math.abs(shift)}\,\mathrm{cm}$ 밀면 사각형 $${roman("AECF")}$가 평행사변형이 된다.`;
}

function readRods(content: string) {
  const [, totalText, leftText] =
    /길이는 차례로 \$(\d+)\\,\\mathrm\{cm\}\$, \$(\d+)\\,\\mathrm\{cm\}\$이다/.exec(
      content,
    ) ?? [];
  const total = Number(totalText);
  const left = Number(leftText);
  requireCondition(
    Number.isInteger(total / 2) &&
      left > 0 &&
      left < total &&
      2 * left !== total &&
      content === rodsPrompt(total, left),
  );
  return { total, left };
}

const centerMovedRod: ReasoningFamily = {
  id: "reasoning-m2-basic-parallelogram-center-sliding-diagonal",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDEFO",
  title: "막대를 밀어 두 대각선의 중점 맞추기",
  insight:
    "한 대각선을 직선 위로 밀 때 전체 길이는 같고 교점까지의 두 길이가 반대로 변함을 이용해 공통 중점을 만든다.",
  cases: range(5, 12).flatMap((half) =>
    [-2, -1, 1, 2].map((shift) => {
      const total = 2 * half;
      const left = half + shift;
      const right = total - left;
      const toward = shift > 0 ? D : B;
      const moveDistance = Math.abs(shift);
      const change = shift > 0 ? "줄어든다" : "늘어난다";
      const sign = shift > 0 ? "-" : "+";
      const answer = rodsAnswer(shift);
      return {
        parameters: { total, left },
        branch: shift > 0 ? "처음 D 쪽으로 움직임" : "처음 B 쪽으로 움직임",
        content: rodsPrompt(total, left),
        figureSpec: crossedRodsFigure(shift > 0),
        ...response(
          answer,
          tex`막대를 밀어도 고정된 $${ac}$의 중점 $${O}$는 그대로이다. 새 사각형의 두 대각선은 $${ac}$와 $${ef}$이고, 두 선분의 교점은 $${O}$이다.`,
          mark(
            tex`옮긴 뒤에도 막대 길이 $${ef}$는 $${total}\,\mathrm{cm}$이다. $${O}$가 이 막대의 중점이 되려면 $${eo}$와 $${of}$가 각각 $${total}\div 2=${half}\,\mathrm{cm}$이어야 한다. 처음에는 $${od}=${total}-${left}=${right}\,\mathrm{cm}$이므로 두 끝에서 $${O}$까지의 길이가 서로 다르다.`,
            "한쪽의 목표 길이를 전체 길이의 절반으로 구했거나 처음 양쪽 길이가 다름을 계산했다.",
            "처음 양쪽 길이의 차를 반으로 나누어 옮길 거리를 찾아도 된다.",
            "막대 전체 길이의 차 또는 처음 양쪽 길이의 차만큼 옮겨야 한다고 판단했다.",
          ),
          mark(
            tex`처음 $${toward}$ 쪽으로 밀면 $${B}$에서 옮겨진 끝과 점 $${O}$ 사이의 길이는 민 거리만큼 ${change}. $${left}$에서 $${half}$로 바꾸려면 $${moveDistance}\,\mathrm{cm}$ 밀어야 하며, 이때 $${eo}=${left}${sign}${moveDistance}=${half}\,\mathrm{cm}$, $${of}=${total}-${half}=${half}\,\mathrm{cm}$이다.`,
            "옮기는 방향과 거리를 둘 중 하나만 올바르게 구했거나 옮긴 뒤 한쪽 길이를 바르게 구했다.",
            "길었던 쪽의 끝이 교점에 가까워지도록 막대를 민다고 설명해도 된다.",
            "짧은 쪽의 길이가 더 짧아지는 방향으로 막대를 밀었다.",
          ),
          tex`따라서 $${O}$는 $${ac}$와 $${ef}$의 공통 중점이다. 볼록사각형의 두 대각선이 서로를 이등분하므로 사각형 $${roman("AECF")}$는 평행사변형이다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { total, left } = readRods(content);
    // Record endpoints on opposite sides of the fixed crossing. Translating
    // both coordinates by the same amount must leave a coordinate sum of zero.
    const right = total - left;
    const shift = (left - right) / 2;
    requireCondition(
      stableStringify(figure) === stableStringify(crossedRodsFigure(shift > 0)),
    );
    return rodsAnswer(shift);
  },
  methodEvidence(content) {
    const { total, left } = readRods(content);
    const half = total / 2;
    const shift = left - half;
    return [
      [tex`${total}\div 2=${half}`, tex`${total}-${left}=${total - left}`],
      [
        tex`$${shift > 0 ? D : B}$ 쪽으로`,
        tex`$${eo}=${left}${shift > 0 ? "-" : "+"}${Math.abs(shift)}=${half}`,
        tex`$${of}=${total}-${half}=${half}`,
      ],
    ];
  },
};

function perimetersPrompt(
  equalSide: number,
  diagonal: number,
  perimeter: number,
) {
  return tex`볼록사각형 $${roman("ABCD")}$에 대각선 $${ac}$를 그었다. 두 삼각형 $${tri("ABC")}$, $${tri("CDA")}$의 둘레는 서로 같고, 삼각형 $${roman("ABC")}$의 둘레는 $${perimeter}\,\mathrm{cm}$이다. $${ab}=${cd}=${equalSide}\,\mathrm{cm}$이고 $${ac}=${diagonal}\,\mathrm{cm}$이다. 두 변 $${bc}$와 $${da}$의 길이를 구하고, 이 사각형이 평행사변형인 이유를 대변의 길이로 설명하시오.`;
}

function perimetersAnswer(missing: number) {
  return tex`$${bc}=${da}=${missing}\,\mathrm{cm}$이고 사각형 $${roman("ABCD")}$는 평행사변형이다.`;
}

function readPerimeters(content: string) {
  const [, perimeterText, equalSideText, diagonalText] =
    /둘레는 \$(\d+)\\,\\mathrm\{cm\}\$이다\. \$\\overline\{\\mathrm\{AB\}\}=\\overline\{\\mathrm\{CD\}\}=(\d+)\\,\\mathrm\{cm\}\$이고 \$\\overline\{\\mathrm\{AC\}\}=(\d+)\\,\\mathrm\{cm\}\$/.exec(
      content,
    ) ?? [];
  const [perimeter, equalSide, diagonal] = [
    Number(perimeterText),
    Number(equalSideText),
    Number(diagonalText),
  ] as const;
  const other = perimeter - equalSide - diagonal;
  requireCondition(
    Math.abs(equalSide - diagonal) < other &&
      other < equalSide + diagonal &&
      content === perimetersPrompt(equalSide, diagonal, perimeter),
  );
  return { equalSide, diagonal, perimeter };
}

const equalOppositeSidesFromPerimeters: ReasoningFamily = {
  id: "reasoning-m2-basic-parallelogram-opposite-sides-from-perimeters",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  title: "같은 삼각형 둘레에서 대변의 길이 관계 찾기",
  insight:
    "같은 둘레에서 공통 대각선과 길이가 같은 대변을 각각 빼어, 나머지 대변의 길이가 같음을 판단한다.",
  cases: range(5, 12).flatMap((equalSide) =>
    [1, 2].flatMap((step) =>
      [3, 4].map((diagonalStep) => {
        const missing = equalSide + step;
        const diagonal = equalSide + diagonalStep;
        const perimeter = equalSide + missing + diagonal;
        const answer = perimetersAnswer(missing);
        return {
          parameters: { equalSide, diagonal, perimeter },
          branch:
            step === 1
              ? "나머지 변이 한 단위 더 김"
              : "나머지 변이 두 단위 더 김",
          content: perimetersPrompt(equalSide, diagonal, perimeter),
          ...response(
            answer,
            tex`두 삼각형의 둘레는 모두 $${perimeter}\,\mathrm{cm}$이다. 대각선 $${ac}$는 두 삼각형에 공통인 변이며, $${ab}$와 $${cd}$의 길이도 서로 같다.`,
            mark(
              tex`삼각형 $${roman("ABC")}$의 둘레에서 $${ab}$의 길이와 $${ac}$의 길이를 빼면 다른 한 변의 길이 $${bc}=${perimeter}-${equalSide}-${diagonal}=${missing}\,\mathrm{cm}$를 얻는다.`,
              "둘레에서 빼야 하는 두 변을 밝혔거나 한 변의 길이를 바르게 구했다.",
              "세 변 길이의 합이 둘레가 되도록 식을 세워도 된다.",
              "삼각형의 둘레에서 공통 대각선의 길이를 빼지 않았다.",
            ),
            mark(
              tex`삼각형 $${roman("CDA")}$에서도 같은 둘레에서 $${cd}$와 공통 대각선 $${ac}$의 길이를 각각 빼므로 $${da}=${perimeter}-${equalSide}-${diagonal}=${missing}\,\mathrm{cm}$이다. 따라서 두 번째 대변의 길이 관계는 $${bc}=${da}$이다.`,
              "다른 삼각형에서도 같은 두 길이를 빼는 것을 설명했거나 두 번째 대변의 길이가 같음을 바르게 구했다.",
              "두 둘레를 식으로 놓고 길이가 같은 두 항을 양쪽에서 각각 빼도 된다.",
              "둘레만 같다는 이유로 대응하는 모든 변의 길이가 같다고 판단했다.",
            ),
            tex`이미 $${ab}=${cd}$이고 새로 $${bc}=${da}$를 확인했다. 두 쌍의 대변의 길이가 각각 같은 볼록사각형이므로 $${roman("ABCD")}$는 평행사변형이다.`,
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { equalSide, diagonal, perimeter } = readPerimeters(content);
    const candidates = range(1, perimeter).filter(
      (other) => other + diagonal + equalSide === perimeter,
    );
    requireCondition(candidates.length === 1);
    return perimetersAnswer(candidates[0]!);
  },
  methodEvidence(content) {
    const { equalSide, diagonal, perimeter } = readPerimeters(content);
    const subtraction = tex`${perimeter}-${equalSide}-${diagonal}=${perimeter - equalSide - diagonal}`;
    return [
      [tex`$${bc}=${subtraction}`],
      [tex`$${da}=${subtraction}`, tex`$${bc}=${da}$`],
    ];
  },
};

export const m2BasicParallelogramCriteria = [
  centerMovedRod,
  equalOppositeSidesFromPerimeters,
];
