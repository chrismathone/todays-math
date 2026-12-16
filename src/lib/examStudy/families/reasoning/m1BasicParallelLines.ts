import { stableStringify } from "../../identity";
import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, deg, line, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "평행선";
const tex = String.raw;
const [A, B, C, D, E, F, P, Q] = Array.from("ABCDEFPQ", roman);
const [ab, cd, ef] = ["AB", "CD", "EF"].map(line);
const [abSegment, cdSegment] = ["AB", "CD"].map(segment);
const [apq, bpq, cqp, pqd, ape, dqf] = [
  "APQ",
  "BPQ",
  "CQP",
  "PQD",
  "APE",
  "DQF",
].map(angle);
const layout = tex`수평선 $${ef}$ 위의 점은 왼쪽부터 $${E}$, $${P}$, $${Q}$, $${F}$이다. 점 $${P}$와 점 $${Q}$는 각각 선분 $${abSegment}$와 선분 $${cdSegment}$의 내부에 있다. 점 $${A}$와 점 $${C}$는 수평선 위쪽에, 점 $${B}$와 점 $${D}$는 아래쪽에 있다. `;

function angleFigure(top: boolean) {
  // The schematic encodes positions only. Integer coordinates keep recipe
  // digests independent of platform trigonometric rounding.
  return {
    version: 2,
    style: { padding: 17, font_size: 17 },
    points: {
      A: [145, -64],
      B: [75, 64],
      C: [305, -64],
      D: [235, 64],
      E: [25, 0],
      F: [355, 0],
      P: [110, 0],
      Q: [270, 0],
    },
    segments: { AB: ["A", "B"], CD: ["C", "D"], EF: ["E", "F"] },
    labels: {
      A: { text: "A", dx: 1, dy: -11 },
      B: { text: "B", dx: -3, dy: 13 },
      C: { text: "C", dx: 1, dy: -11 },
      D: { text: "D", dx: -3, dy: 13 },
      E: { text: "E", dx: -12, dy: 1 },
      F: { text: "F", dx: 12, dy: 1 },
      P: { text: "P", dx: -11, dy: -13 },
      Q: { text: "Q", dx: 11, dy: 13 },
    },
    angles: {
      given: { vertex: "P", points: [top ? "A" : "B", "Q"], radius: 19 },
    },
  };
}

function alternateAnswer(top: boolean, atC: number, atD: number) {
  const alternate = top ? pqd : cqp;
  return tex`엇각에 해당하는 것은 $${alternate}$이다. $${cqp}=${deg(atC)}$, $${pqd}=${deg(atD)}$이다.`;
}

function readAlternate(content: string) {
  requireCondition(content.startsWith(layout));
  const [ray, printed] = read(
    content.slice(layout.length),
    /^직선 \$\\overleftrightarrow\{\\mathrm\{AB\}\}\$와 직선 \$\\overleftrightarrow\{\\mathrm\{CD\}\}\$는 서로 평행하고 \$\\angle\\mathrm\{([AB])PQ\}=(\d+)\^\{\\circ\}\$이다\. 이 각의 엇각을 \$\\angle\\mathrm\{CQP\}\$와 \$\\angle\\mathrm\{PQD\}\$ 중에서 고르고, 두 각의 크기를 각각 구하여 근거를 설명하시오\. 그림은 위치를 나타내며 각의 실제 크기와 다를 수 있다\.$/,
  );
  const top = ray === "A";
  const given = Number(printed);
  requireCondition(given > 0 && given < 180);
  // P and Q see opposite directions along EF; the direction of the ray
  // above EF is shared by the two parallel lines.
  const atC = top ? 180 - given : given;
  return { top, given, atC, atD: 180 - atC };
}

const alternate: ReasoningFamily = {
  id: "reasoning-m1-basic-parallel-alternate-and-adjacent",
  grade: "중1",
  section,
  difficulty: "기본",
  geometryPoints: "ABCDEFPQ",
  directSelectionOnly: true,
  title: "엇각을 골라 같은 각과 이웃한 각 구하기",
  insight:
    "두 직선 사이에서 가로지르는 직선의 반대쪽에 있는 각을 찾는다. 평행선의 엇각에 크기를 옮기고, 옮긴 각과 평각을 이루는 각도 계산한다.",
  cases: range(39, 54).flatMap((acute) =>
    [true, false].map((top) => {
      const given = top ? acute : 180 - acute;
      const chosen = top ? apq : bpq;
      const matching = top ? pqd : cqp;
      const adjacent = top ? cqp : pqd;
      const other = 180 - given;
      const atC = top ? other : given;
      const atD = top ? given : other;
      return {
        parameters: { acute, top },
        branch: top ? "아래쪽에서 엇각 찾기" : "위쪽에서 엇각 찾기",
        content: tex`${layout}직선 $${ab}$와 직선 $${cd}$는 서로 평행하고 $${chosen}=${deg(given)}$이다. 이 각의 엇각을 $${cqp}$와 $${pqd}$ 중에서 고르고, 두 각의 크기를 각각 구하여 근거를 설명하시오. 그림은 위치를 나타내며 각의 실제 크기와 다를 수 있다.`,
        figureSpec: angleFigure(top),
        ...response(
          alternateAnswer(top, atC, atD),
          tex`$${chosen}$에서 수평선 위의 변은 점 $${P}$에서 점 $${Q}$를 향한다. 두 각 후보의 수평선 위의 변은 모두 점 $${Q}$에서 점 $${P}$를 향하므로 후보 두 각은 모두 두 평행선 사이에 있다.`,
          mark(
            tex`$${chosen}$는 수평선의 ${top ? "위쪽" : "아래쪽"}에 있고 $${matching}$는 수평선의 ${top ? "아래쪽" : "위쪽"}에 있다. 두 평행선 사이에서 엇갈려 있으므로 두 각은 엇각이다.`,
            "평행선 사이의 각이라는 점과 수평선의 반대쪽에 있다는 점 중 하나를 바르게 설명했다.",
            "두 각을 만드는 반직선이 수평선의 어느 쪽에 놓이는지 표시해도 된다.",
            "안쪽에 있다는 사실만으로 같은 쪽의 각을 엇각으로 골랐다.",
          ),
          tex`두 직선이 평행하므로 엇각의 크기는 같아 $${matching}=${deg(given)}$이다.`,
          mark(
            tex`점 $${C}$, $${Q}$, $${D}$는 한 직선 위에 있고 $${Q}$가 가운데에 있다. 점 $${Q}$에서 수평선의 왼쪽 반직선을 공유하는 두 각은 이웃하여 평각을 이루므로 $${adjacent}=${deg(180)}-${deg(given)}=${deg(other)}$이다.`,
            "평행선의 엇각이 같다는 사실을 써서 한 각을 구하거나, 두 각이 평각을 이룬다고 설명했다.",
            "두 각의 크기를 더한 값이 평각이 되도록 다른 각을 찾아도 된다.",
            "한 교점의 이웃한 각 두 개를 크기가 같은 맞꼭지각으로 보았다.",
          ),
          alternateAnswer(top, atC, atD),
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { top, atC, atD } = readAlternate(content);
    requireCondition(
      stableStringify(figure) === stableStringify(angleFigure(top)),
    );
    return alternateAnswer(top, atC, atD);
  },
  methodEvidence(content) {
    const { top, given } = readAlternate(content);
    return [
      [`$${top ? pqd : cqp}$`, "엇각"],
      [`${deg(180)}-${deg(given)}=${deg(180 - given)}`],
    ];
  },
};

function parallelAnswer(equal: boolean) {
  return tex`첫 각의 맞꼭지각은 $${bpq}$이고, 이 각과 $${dqf}$는 동위각이다. 두 직선 $${ab}$와 $${cd}$는 서로 ${equal ? "평행하다" : "평행하지 않다"}.`;
}

function readParallel(content: string) {
  requireCondition(content.startsWith(layout));
  const [a, b] = read(
    content.slice(layout.length),
    /^\$\\angle\\mathrm\{APE\}=(\d+)\^\{\\circ\}\$이고 \$\\angle\\mathrm\{DQF\}=(\d+)\^\{\\circ\}\$이다\. 점 \$\\mathrm\{P\}\$에서 첫 각과 맞꼭지각인 각을 찾고, 점 \$\\mathrm\{Q\}\$의 주어진 각과 어떤 관계인지 설명하여 두 직선 \$\\overleftrightarrow\{\\mathrm\{AB\}\}\$와 \$\\overleftrightarrow\{\\mathrm\{CD\}\}\$가 평행한지 판단하시오\.$/,
  ).map(Number);
  requireCondition(a > 0 && a < 180 && b > 0 && b < 180);
  return { a, b };
}

const parallel: ReasoningFamily = {
  id: "reasoning-m1-basic-parallel-vertical-to-corresponding",
  grade: "중1",
  section,
  difficulty: "기본",
  geometryPoints: "ABCDEFPQ",
  directSelectionOnly: true,
  title: "맞꼭지각으로 옮긴 뒤 동위각으로 평행 판정하기",
  insight:
    "두 교점의 측정값을 바로 비교하기 전에 한 각을 맞꼭지각으로 옮긴다. 같은 쪽 같은 방향에 놓인 동위각을 비교해 평행 여부를 판단한다.",
  cases: range(40, 55).flatMap((a) =>
    [true, false].map((equal) => {
      const b = equal ? a : a + (a % 2 === 0 ? 8 : -6);
      const comparison = `${deg(a)}${equal ? "=" : tex`\ne `}${deg(b)}`;
      return {
        parameters: { a, b },
        branch: equal ? "동위각 크기가 같음" : "동위각 크기가 다름",
        content: tex`${layout}$${ape}=${deg(a)}$이고 $${dqf}=${deg(b)}$이다. 점 $${P}$에서 첫 각과 맞꼭지각인 각을 찾고, 점 $${Q}$의 주어진 각과 어떤 관계인지 설명하여 두 직선 $${ab}$와 $${cd}$가 평행한지 판단하시오.`,
        ...response(
          parallelAnswer(equal),
          tex`점 $${P}$에서 점 $${A}$와 점 $${B}$로 향하는 두 반직선은 서로 반대 방향이다. 점 $${E}$와 점 $${Q}$로 향하는 두 반직선도 서로 반대 방향이다.`,
          mark(
            tex`따라서 $${ape}$와 $${bpq}$는 맞꼭지각이다. 맞꼭지각의 크기는 같으므로 $${bpq}=${deg(a)}$이다.`,
            "첫 각과 맞꼭지각인 각을 바르게 찾았다.",
            "두 각을 만드는 반직선이 각각 반대 방향임을 짝지어 설명해도 된다.",
            "한 변을 공유하는 이웃한 각을 맞꼭지각으로 골랐다.",
          ),
          tex`$${bpq}$와 $${dqf}$는 각 교점에서 수평선의 오른쪽 방향과 아래쪽으로 뻗는 반직선으로 이루어져 있다. 두 각은 각 교점에서 같은 위치에 있으므로 동위각이다.`,
          mark(
            equal
              ? tex`동위각의 크기가 $${comparison}$로 같다. 동위각의 크기가 같으면 두 직선은 평행하다.`
              : tex`동위각의 크기가 $${comparison}$로 다르다. 두 직선이 평행하면 동위각의 크기가 같아야 하므로 두 직선은 평행하지 않다.`,
            "두 각이 동위각임을 찾거나 두 크기를 바르게 비교했다.",
            "아래로 향하는 두 반직선이 수평선의 오른쪽과 이루는 각을 나란히 적어도 된다.",
            "목표인 두 직선이 평행하다고 먼저 가정한 뒤 동위각이 같다고 보았다.",
          ),
          parallelAnswer(equal),
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { a, b } = readParallel(content);
    return parallelAnswer(180 - a === 180 - b);
  },
  methodEvidence(content) {
    const { a, b } = readParallel(content);
    return [
      [`${bpq}=${deg(a)}`, "맞꼭지각"],
      [`${deg(a)}${a === b ? "=" : tex`\ne `}${deg(b)}`, "동위각"],
    ];
  },
};

export const m1BasicParallelLines = [alternate, parallel];
