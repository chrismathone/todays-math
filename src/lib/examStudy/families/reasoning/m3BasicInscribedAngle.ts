import { stableStringify } from "../../identity";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, arc, deg, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "원주각";
const tex = String.raw;
const [A, B, C, O, P] = [..."ABCOP"].map(roman);
const [ab, bc, ac, pb] = ["AB", "BC", "AC", "PB"].map(segment);
const [apb, bpc, apc] = ["APB", "BPC", "APC"].map(angle);
const [abArc, bcArc, abcArc] = ["AB", "BC", "ABC"].map(arc);

function circlePoint(angleFromRight: number) {
  return {
    type: "on_circle",
    circle: "disk",
    angle: angleFromRight,
    dot: true,
  };
}

function diameterFigure(first: number, second: number) {
  return {
    version: 2,
    style: { padding: 16, font_size: 17 },
    points: {
      O: [0, 0],
      A: circlePoint(180),
      B: circlePoint(180 + 2 * first),
      C: circlePoint((180 + 2 * (first + second)) % 360),
      P: circlePoint(86),
    },
    circles: { disk: { center: "O", radius: 90 } },
    segments: {
      AC: ["A", "C"],
      PA: ["P", "A"],
      PB: ["P", "B"],
      PC: ["P", "C"],
    },
    labels: {
      A: { text: "A", position: "radial" },
      B: { text: "B", position: "radial" },
      C: { text: "C", position: "radial" },
      P: { text: "P", position: "radial" },
    },
  };
}

function diameterPrompt(first: number, second: number) {
  return tex`서로 다른 네 점 $${A}$, $${B}$, $${C}$, $${P}$가 한 원 위에 이 순서로 있다. $${apb}=${deg(first)}$이고 $${bpc}=${deg(second)}$이다. $${apc}$의 크기를 구하고, 점 $${B}$를 지나는 호를 근거로 현 $${ac}$가 지름인지 설명하시오.`;
}

function diameterAnswer(total: number) {
  return tex`$${apc}=${deg(total)}$이다. 현 $${ac}$는 지름${total === 90 ? "이다" : "이 아니다"}.`;
}

function readDiameter(content: string) {
  const [first, second] = [...content.matchAll(/=(\d+)\^\{\\circ\}\$/g)].map(
    ([, value]) => Number(value),
  );
  requireCondition(
    first !== undefined &&
      second !== undefined &&
      first > 0 &&
      second > 0 &&
      first + second < 180 &&
      content === diameterPrompt(first, second),
  );
  return { first, second };
}

const joinedArcDiameter: ReasoningFamily = {
  id: "reasoning-m3-basic-inscribed-joined-arc-diameter",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCP",
  title: "이웃한 원주각을 합쳐 지름 판정하기",
  insight:
    "꼭짓점을 피하는 두 호를 이어 한 호를 정하고, 그 호가 반원인지 판정하여 현이 지름인지 결론짓는다.",
  cases: range(20, 35).flatMap((first) =>
    [true, false].map((isDiameter) => {
      const total = isDiameter ? 90 : 90 + (first % 2 === 0 ? -10 : 10);
      const second = total - first;
      const answer = diameterAnswer(total);
      return {
        parameters: { first, second },
        branch: isDiameter
          ? "두 원주각의 합이 직각"
          : "두 원주각의 합이 직각이 아님",
        content: diameterPrompt(first, second),
        figureSpec: diameterFigure(first, second),
        ...response(
          answer,
          "원주각이 바라보는 호는 그 각의 꼭짓점을 포함하지 않는 쪽이다.",
          mark(
            tex`점 $${A}$, $${B}$, $${C}$, $${P}$가 이 순서로 있으므로 두 주어진 원주각이 바라보는 호를 이으면 점 $${B}$를 지나는 호 $${abcArc}$가 된다. $${pb}$가 $${apc}$ 안에 있으므로 $${apc}=${deg(first)}+${deg(second)}=${deg(total)}$이다.`,
            "호가 점 B를 지난다는 점을 밝히거나 두 원주각을 바르게 더했다.",
            "두 호에 대응하는 중심각을 더하고 그 절반으로 원주각을 구해도 된다.",
            "각의 꼭짓점이 들어 있는 쪽의 호를 골랐다.",
          ),
          tex`호 $${abcArc}$에 대응하는 중심각은 $${apc}$의 두 배이다.`,
          mark(
            tex`그 중심각은 $2\times${deg(total)}=${deg(2 * total)}$이다. ${isDiameter ? "중심각이 평각이므로 양 끝을 잇는 현은 중심을 지나며 지름이다." : "지름을 양 끝으로 하는 호의 중심각은 평각이다. 이 호의 중심각은 평각이 아니므로 양 끝을 잇는 현은 지름이 아니다."}`,
            "중심각의 크기를 바르게 구하거나 반원과 지름의 관계를 밝혔다.",
            "반원에 대한 원주각이 직각이라는 사실을 사용해 판정해도 된다.",
            "원주각의 크기를 중심각의 크기로 읽었다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { first, second } = readDiameter(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(diameterFigure(first, second)),
    );
    const sweep = 2 * first + 2 * second;
    return diameterAnswer(sweep / 2);
  },
  methodEvidence(content) {
    const { first, second } = readDiameter(content);
    return [
      [abcArc, tex`${deg(first)}+${deg(second)}=${deg(first + second)}`],
      [tex`2\times${deg(first + second)}=${deg(2 * (first + second))}`, "평각"],
    ];
  },
};

function bisectorFigure(first: number, equallyDistant: boolean) {
  const second = equallyDistant ? first : first + 12;
  return {
    version: 2,
    style: { padding: 16, font_size: 17 },
    points: {
      O: { x: 0, y: 0, dot: true },
      A: circlePoint(145),
      B: circlePoint(145 + 2 * first),
      C: circlePoint(145 + 2 * (first + second)),
      P: circlePoint(36),
    },
    circles: { disk: { center: "O", radius: 90 } },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      PA: ["P", "A"],
      PB: ["P", "B"],
      PC: ["P", "C"],
    },
    labels: {
      O: { text: "O", position: "auto" },
      A: { text: "A", position: "radial" },
      B: { text: "B", position: "radial" },
      C: { text: "C", position: "radial" },
      P: { text: "P", position: "radial" },
    },
  };
}

function bisectorPrompt(first: number, equallyDistant: boolean) {
  return tex`중심이 $${O}$인 원 위에 서로 다른 네 점 $${A}$, $${B}$, $${C}$, $${P}$가 이 순서로 있다. 이 순서에서 이웃한 호 $${abArc}$와 $${bcArc}$는 모두 짧은 호이다. 중심 $${O}$에서 현 $${ab}$와 현 $${bc}$까지의 거리는 ${equallyDistant ? "서로 같다" : "서로 다르다"}. $${apb}=${deg(first)}$일 때, 선분 $${pb}$가 $${apc}$를 이등분하는지 현과 호의 관계로 설명하시오. 이등분한다면 $${bpc}$의 크기도 구하시오.`;
}

function bisectorAnswer(first: number, equallyDistant: boolean) {
  return equallyDistant
    ? tex`선분 $${pb}$는 $${apc}$를 이등분하고, $${bpc}=${deg(first)}$이다.`
    : tex`선분 $${pb}$는 $${apc}$를 이등분하지 않는다.`;
}

function readBisector(content: string) {
  const [, value] = /=(\d+)\^\{\\circ\}\$/.exec(content) ?? [];
  const first = Number(value);
  const equallyDistant = content.includes("까지의 거리는 서로 같다");
  requireCondition(
    first > 0 &&
      first < 78 &&
      content === bisectorPrompt(first, equallyDistant),
  );
  return { first, equallyDistant };
}

const chordDistanceBisector: ReasoningFamily = {
  id: "reasoning-m3-basic-inscribed-chord-distance-bisector",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCOP",
  title: "중심에서 현까지의 거리로 이등분선 판정하기",
  insight:
    "같은 원에서 현까지의 거리를 비교해 현과 짧은 호의 길이 관계를 옮긴 뒤, 두 원주각이 같은지 판단한다.",
  cases: range(18, 33).flatMap((first) =>
    [true, false].map((equallyDistant) => {
      const answer = bisectorAnswer(first, equallyDistant);
      return {
        parameters: { first, equallyDistant },
        branch: equallyDistant
          ? "거리가 같아 원주각을 이등분"
          : "거리가 달라 원주각이 서로 다름",
        content: bisectorPrompt(first, equallyDistant),
        figureSpec: bisectorFigure(first, equallyDistant),
        ...response(
          answer,
          tex`점 $${P}$를 포함하지 않는 짧은 호 $${abArc}$와 $${bcArc}$에 대한 원주각은 각각 $${apb}$와 $${bpc}$이다.`,
          mark(
            equallyDistant
              ? tex`한 원에서 중심까지의 거리가 같은 현은 길이가 같으므로 $${ab}=${bc}$이다. 길이가 같은 두 현에 대응하는 짧은 호 $${abArc}$와 $${bcArc}$의 길이도 같다.`
              : tex`두 현 $${ab}$와 $${bc}$의 길이가 같으면 중심까지의 거리가 같아야 한다. 거리가 다르므로 두 현의 길이가 다르다. 두 짧은 호 $${abArc}$와 $${bcArc}$의 길이가 같다면 두 현의 길이도 같아야 하므로 두 호의 길이도 다르다.`,
            "중심까지의 거리와 두 현의 길이 관계를 바르게 설명했다.",
            "두 현과 반지름으로 이루어진 두 삼각형에서 중심각의 관계를 확인해도 된다.",
            "두 호가 같은 원 위에 있다는 이유만으로 호의 길이가 같다고 했다.",
          ),
          tex`같은 원에서는 원주각의 크기가 바라보는 호의 길이에 비례한다.`,
          mark(
            equallyDistant
              ? tex`두 짧은 호의 길이가 같으므로 $${bpc}=${apb}=${deg(first)}$이다. 선분 $${pb}$는 $${apc}$ 안에서 같은 크기의 두 각을 만들므로 그 각을 이등분한다.`
              : tex`두 짧은 호의 길이가 다르므로 $${apb}$와 $${bpc}$의 크기도 서로 다르다. 따라서 선분 $${pb}$는 $${apc}$를 이등분하지 않는다.`,
            "두 호의 길이를 근거로 원주각이 같은지 바르게 판단했다.",
            "두 호에 대응하는 중심각부터 비교한 뒤 원주각을 비교해도 된다.",
            "현까지의 거리를 원주각의 크기로 바꾸어 썼다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { first, equallyDistant } = readBisector(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(bisectorFigure(first, equallyDistant)),
    );
    return bisectorAnswer(first, equallyDistant);
  },
  methodEvidence(content) {
    const { first, equallyDistant } = readBisector(content);
    return [
      [
        abArc,
        bcArc,
        equallyDistant ? tex`${ab}=${bc}` : "두 현의 길이가 다르다",
      ],
      [apb, bpc, equallyDistant ? deg(first) : "크기도 서로 다르다"],
    ];
  },
};

export const m3BasicInscribedAngle = [joinedArcDiameter, chordDistanceBisector];
