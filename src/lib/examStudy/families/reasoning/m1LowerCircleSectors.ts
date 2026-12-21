import { stableStringify } from "../../identity";
import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, arc, roman, segment } from "./m3Cyclic/shared";
import {
  circleSectorPoints,
  exteriorChordExtensions,
} from "./m1LowerCircleSectorGeometry";
import type { ReasoningCase, ReasoningFamily } from "./types";

const section = "원과 부채꼴";
const tex = String.raw;
const [A, B, C, O, P] = Array.from("ABCOP", roman);
const [aob, boc, aoc, bao, abo, pao] = [
  "AOB",
  "BOC",
  "AOC",
  "BAO",
  "ABO",
  "PAO",
].map(angle);
const [arcAB, arcBC, arcAC] = ["AB", "BC", "AC"].map(arc);
const deg = (n: number) => tex`${n}^{\circ}`;
const pi = (n: number) => tex`${n}\pi`;
const style = { padding: 16, font_size: 18 };
const radius = 90;

function radialLabel(text: string, [x, y]: [number, number]) {
  return { text, dx: (16 * x) / radius, dy: (16 * y) / radius };
}

function neighboringSectors(first: number, second: number) {
  const start = -145;
  const points = {
    O: [0, 0],
    A: circleSectorPoints[start],
    B: circleSectorPoints[start + 15 * first],
    C: circleSectorPoints[start + 15 * (first + second)],
  };
  return {
    version: 2,
    style,
    points,
    circles: { c: { center: "O", radius } },
    segments: { OA: ["O", "A"], OB: ["O", "B"], OC: ["O", "C"] },
    labels: {
      A: radialLabel("A", points.A),
      B: radialLabel("B", points.B),
      C: radialLabel("C", points.C),
      O: { text: "O", dx: 0, dy: 14 },
    },
  };
}

function chordExteriorFigure(atCenter: number, outerAngle: number) {
  const start = -161;
  const a = circleSectorPoints[start];
  const b = circleSectorPoints[start + atCenter];
  const c = circleSectorPoints[start + outerAngle];
  const {
    point,
    label: [dx, dy],
  } = exteriorChordExtensions[atCenter];
  return {
    version: 2,
    style,
    points: {
      O: [0, 0],
      A: { x: a[0], y: a[1], dot: true },
      B: b,
      C: c,
      P: point,
    },
    circles: { c: { center: "O", radius } },
    segments: {
      OA: ["O", "A"],
      OB: ["O", "B"],
      OC: ["O", "C"],
      BP: ["B", "P"],
    },
    labels: {
      A: radialLabel("A", a),
      B: radialLabel("B", b),
      C: radialLabel("C", c),
      O: { text: "O", dx: 0, dy: 14 },
      P: { text: "P", dx, dy },
    },
  };
}

const perimeterAnswer = (a: number, b: number, r: number) =>
  `짧은 호 $${arcAB}$와 $${arcBC}$의 길이는 각각 $${pi(a)}$, $${pi(b)}$이고, 원의 반지름은 $${r}$이다.`;

function readPerimeters(content: string) {
  const [left, right, constant, perimeterCoefficient, difference] = read(
    content,
    /^한 원의 중심을 \$\\mathrm\{O\}\$라 하고, 짧은 호 \$\\overset\{\\frown\}\{\\mathrm\{AC\}\}\$의 내부에 점 \$\\mathrm\{B\}\$가 있다\. 짧은 호를 따르는 두 부채꼴 \$\\mathrm\{AOB\}\$, \$\\mathrm\{BOC\}\$의 중심각의 비는 \$(\d+):(\d+)\$이다\. 부채꼴 \$\\mathrm\{AOB\}\$의 둘레는 \$(\d+)\+(\d+)\\pi\$이고, 부채꼴 \$\\mathrm\{BOC\}\$의 둘레는 이보다 \$(\d+)\\pi\$만큼 길다\. 두 짧은 호 \$\\overset\{\\frown\}\{\\mathrm\{AB\}\}\$, \$\\overset\{\\frown\}\{\\mathrm\{BC\}\}\$의 길이와 원의 반지름을 구하고 그 이유를 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  requireCondition(
    left > 0 &&
      right > left &&
      difference > 0 &&
      constant > 0 &&
      constant % 2 === 0,
  );
  const a = (difference * left) / (right - left);
  const b = (difference * right) / (right - left);
  // The arc coefficient must cancel in the first perimeter, leaving 2r.
  requireCondition(a === perimeterCoefficient);
  const r = constant / 2;
  requireCondition(a + b < r);
  return { left, right, a, b, r };
}

const joinedSectorEnd =
  "두 부채꼴을 이어 붙인 뒤 둘레에서 사라진 선분을 설명하고, 두 짧은 호의 길이와 원의 반지름을 구하시오.";
function joinedSectorPrompt(
  left: number,
  right: number,
  sum: number,
  joined: number,
  arcs: number,
) {
  return tex`한 원의 중심을 $${O}$라 하고, 짧은 호 $${arcAC}$의 내부에 점 $${B}$가 있다. 짧은 호를 따르는 두 부채꼴 $${roman("AOB")}$, $${roman("BOC")}$의 중심각의 비는 $${left}:${right}$이다. 이 두 부채꼴의 둘레를 따로 재어 더하면 $${sum}+${pi(arcs)}$이다. 두 부채꼴을 겹치지 않게 이어 붙인 부채꼴 $${roman("AOC")}$의 둘레는 $${joined}+${pi(arcs)}$이다. ${joinedSectorEnd}`;
}

function joinedSectorCase(
  left: number,
  right: number,
  factor: number,
): ReasoningCase {
  const r = 12 * factor;
  const a = left * factor;
  const b = right * factor;
  const sum = 4 * r;
  const joined = 2 * r;
  const removed = tex`두 부채꼴을 따로 잴 때에는 반지름 $${segment("OB")}$가 둘레에 한 번씩 들어간다. 이어 붙이면 이 반지름은 안쪽에 놓이므로 둘레에 들어가지 않는다. 따라서 두 둘레 합에서 합친 둘레를 빼면 반지름 두 개의 길이가 남는다. 이 차는 $${sum}-${joined}=${2 * r}$이므로 반지름은 $${r}$이다.`;
  const divide = tex`이어 붙인 둘레에서 두 바깥 반지름을 빼면 두 호의 길이 합은 $${pi(a + b)}$이다. 같은 원의 호의 길이비는 중심각의 비이므로 $${pi(a + b)}$를 $${left}:${right}$로 나누면 각각 $${pi(a)}$, $${pi(b)}$이다.`;
  const answer = perimeterAnswer(a, b, r);
  return {
    parameters: { left, right, sum, joined, arcs: a + b, commonRadius: true },
    branch: "합친 둘레에서 안쪽 경계가 빠지는 길이로 반지름 복원",
    figureSpec: neighboringSectors(left, right),
    content: joinedSectorPrompt(left, right, sum, joined, a + b),
    ...response(
      answer,
      "두 짧은 호는 이어 붙인 뒤에도 바깥에 남는다.",
      mark(
        removed,
        "공통인 반지름이 내부에 들어가거나 둘레의 차가 반지름 두 개라는 점을 설명했다.",
        "두 둘레의 합과 합친 둘레를 반지름과 호의 길이로 나타낸 뒤 뺐다.",
        "공통인 반지름이 한 번만 빠진 것으로 보았다.",
      ),
      "두 짧은 호가 이루는 중심각의 합은 합친 부채꼴의 중심각이다.",
      mark(
        divide,
        "두 호의 합을 구하거나 그 합을 중심각의 비로 나누어 한 호의 길이를 구했다.",
        "원의 둘레 중 각 중심각이 한 바퀴에서 차지하는 비율로 호의 길이를 각각 구했다.",
        "두 호의 길이 합을 중심각의 비와 관계없이 똑같이 나누었다.",
      ),
      answer,
    ),
  };
}

function readJoinedSector(content: string) {
  const [[, rawLeft, rawRight], [, rawSum, rawArcs], [, rawJoined, sameArcs]] =
    [...content.matchAll(/\$(\d+)(?::(\d+)|\+(\d+)\\pi)\$/g)].map((match) => [
      0,
      match[1],
      match[2] ?? match[3],
    ]);
  const [left, right, sum, joined, arcs] = [
    rawLeft,
    rawRight,
    rawSum,
    rawJoined,
    rawArcs,
  ].map(Number);
  requireCondition(
    content === joinedSectorPrompt(left, right, sum, joined, arcs) &&
      sameArcs === rawArcs &&
      joined * 2 === sum &&
      arcs * 12 === (left + right) * (joined / 2),
  );
  const r = joined / 2;
  return {
    left,
    right,
    a: (left * r) / 12,
    b: (right * r) / 12,
    r,
    sum,
    joined,
  };
}

const perimeterDifference: ReasoningFamily = {
  id: "reasoning-m1-lower-sector-perimeter-difference",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCO",
  title: "부채꼴 둘레의 차에서 호의 길이와 반지름 복원",
  insight:
    "같은 원의 두 부채꼴에서 반지름 두 개가 공통임을 알아내 둘레의 차를 호의 차로 옮긴다. 중심각의 비로 호를 나눈 뒤 남은 두 반지름의 길이를 구한다.",
  cases: [
    ...[
      [1, 3],
      [2, 3],
      [2, 5],
      [3, 5],
    ].flatMap(([left, right]) =>
      range(2, 9).map((factor) => {
        const a = left * factor;
        const b = right * factor;
        const r = 12 * factor;
        const difference = b - a;
        return {
          parameters: { left, right, a, difference, r },
          branch:
            right - left === 1 ? "두 호의 차가 한 몫" : "두 호의 차가 여러 몫",
          figureSpec: neighboringSectors(left, right),
          content: tex`한 원의 중심을 $${O}$라 하고, 짧은 호 $${arcAC}$의 내부에 점 $${B}$가 있다. 짧은 호를 따르는 두 부채꼴 $${roman("AOB")}$, $${roman("BOC")}$의 중심각의 비는 $${left}:${right}$이다. 부채꼴 $${roman("AOB")}$의 둘레는 $${2 * r}+${pi(a)}$이고, 부채꼴 $${roman("BOC")}$의 둘레는 이보다 $${pi(difference)}$만큼 길다. 두 짧은 호 $${arcAB}$, $${arcBC}$의 길이와 원의 반지름을 구하고 그 이유를 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
          ...response(
            perimeterAnswer(a, b, r),
            tex`두 부채꼴의 둘레는 각각 반지름 두 개와 짧은 호 하나로 이루어진다.`,
            mark(
              tex`두 부채꼴은 같은 원의 일부이므로 두 둘레에 들어 있는 반지름 두 개의 길이 합은 서로 같다. 둘레끼리 빼면 이 부분은 없어지므로 짧은 호 $${arcBC}$의 길이는 짧은 호 $${arcAB}$의 길이보다 $${pi(difference)}$만큼 길다.`,
              "두 부채꼴의 둘레가 호 하나와 반지름 두 개로 이루어짐을 바르게 설명했다.",
              "반지름을 하나의 문자로 놓고 두 둘레에 대한 식을 서로 빼도 된다.",
              "부채꼴 전체 둘레의 비를 그대로 중심각의 비와 같다고 두었다.",
            ),
            tex`같은 원에서 호의 길이비는 중심각의 비와 같다. 따라서 두 호는 각각 비의 $${left}$몫, $${right}$몫이고 한 몫은 $${pi(difference)}\div(${right}-${left})=${pi(factor)}$이다.`,
            mark(
              tex`짧은 호 $${arcAB}$는 $${left}\times${pi(factor)}=${pi(a)}$, 짧은 호 $${arcBC}$는 $${right}\times${pi(factor)}=${pi(b)}$이다. 첫 부채꼴의 둘레에서 짧은 호를 빼면 반지름 두 개의 길이 합은 $(${2 * r}+${pi(a)})-${pi(a)}=${2 * r}$이다. 따라서 원의 반지름은 $${2 * r}\div2=${r}$이다.`,
              "호의 길이를 한 가지 바르게 구했거나, 둘레에서 호의 길이를 빼고 반으로 나누는 식을 바르게 썼다.",
              "둘째 부채꼴의 둘레에서 그 짧은 호를 빼어 반지름을 구해도 된다.",
              "둘레에서 호의 길이를 뺀 값을 반지름 한 개의 길이로 보았다.",
            ),
            tex`두 호의 차는 $${pi(b)}-${pi(a)}=${pi(difference)}$이고, 두 호의 길이비는 $${a}:${b}=${left}:${right}$이어서 주어진 조건과 일치한다.`,
          ),
        };
      }),
    ),
    ...[
      [1, 3],
      [2, 3],
      [2, 5],
      [3, 5],
    ].flatMap(([left, right]) =>
      range(3, 6).map((factor) => joinedSectorCase(left, right, factor)),
    ),
  ],
  solve(content, figure) {
    if (content.endsWith(joinedSectorEnd)) {
      const { left, right, a, b, r } = readJoinedSector(content);
      requireCondition(
        stableStringify(figure) ===
          stableStringify(neighboringSectors(left, right)),
      );
      return perimeterAnswer(a, b, r);
    }
    const { left, right, a, b, r } = readPerimeters(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(neighboringSectors(left, right)),
    );
    return perimeterAnswer(a, b, r);
  },
  methodEvidence(content) {
    if (content.endsWith(joinedSectorEnd)) {
      const { a, b, r, sum, joined } = readJoinedSector(content);
      return [
        [`$${sum}-${joined}=${2 * r}$`],
        [`$${pi(a + b)}$`, `$${pi(a)}$`, `$${pi(b)}$`],
      ];
    }
    const { a, b, r } = readPerimeters(content);
    return [[`$${pi(b - a)}$`], [`=${pi(a)}$`, `=${pi(b)}$`, `=${r}$`]];
  },
};

const exteriorAnswer = (first: number, gap: number) =>
  `$${aob}=${deg(first)}$, $${boc}=${deg(gap)}$이고, 짧은 호 $${arcAB}$와 $${arcBC}$의 길이의 비는 $${first / gap}:1$이다.`;

function readExterior(content: string) {
  const [order, exterior, outerAngle] = read(
    content,
    /^중심이 \$\\mathrm\{O\}\$인 원 위에 서로 다른 세 점 \$\\mathrm\{A\}\$, \$\\mathrm\{B\}\$, \$\\mathrm\{C\}\$가 있다\. (점 \$\\mathrm\{C\}\$는 짧은 호 \$\\overset\{\\frown\}\{\\mathrm\{AB\}\}\$의 내부에 있다|점 \$\\mathrm\{B\}\$는 짧은 호 \$\\overset\{\\frown\}\{\\mathrm\{AC\}\}\$의 내부에 있다)\. 선분 \$\\overline\{\\mathrm\{BA\}\}\$를 \$\\mathrm\{A\}\$ 쪽으로 연장한 직선 위에 점 \$\\mathrm\{P\}\$를 잡아 \$\\mathrm\{A\}\$가 \$\\mathrm\{B\}\$와 \$\\mathrm\{P\}\$ 사이에 있게 한다\. \$\\angle\s*\\mathrm\{PAO\}=(\d+)\^\{\\circ\}\$, \$\\angle\s*\\mathrm\{AOC\}=(\d+)\^\{\\circ\}\$일 때 \$\\angle\s*\\mathrm\{AOB\}\$와 \$\\angle\s*\\mathrm\{BOC\}\$의 크기 및 두 짧은 호 \$\\overset\{\\frown\}\{\\mathrm\{AB\}\}\$, \$\\overset\{\\frown\}\{\\mathrm\{BC\}\}\$의 길이의 비를 구하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  );
  const containsC = order.startsWith(`점 $${C}$는`);
  const outside = Number(exterior);
  const third = Number(outerAngle);
  // Solve the exterior-angle equality: exterior = central + the other
  // base angle, while both base angles plus the central angle are 180°.
  const first = 2 * outside - 180;
  const gap = containsC ? first - third : third - first;
  requireCondition(
    first > 0 &&
      first < 180 &&
      third > 0 &&
      third < 180 &&
      gap > 0 &&
      first % gap === 0,
  );
  return { first, third, gap };
}

const exteriorChordAngle: ReasoningFamily = {
  id: "reasoning-m1-lower-sector-exterior-chord-angle",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCOP",
  title: "현을 연장하여 얻은 외각에서 두 짧은 호의 비 구하기",
  insight:
    "외각을 반지름이 만드는 이등변삼각형의 밑각으로 바꾸고, 지정된 짧은 호의 점 순서를 이용해 가운데 중심각에 대응하는 호의 길이비를 구한다.",
  cases: range(4, 11).flatMap((scale) =>
    [3, 4].flatMap((multiple) =>
      [true, false].map((containsC) => {
        const first = 12 * scale;
        const exterior = (180 + first) / 2;
        const base = 180 - exterior;
        const gap = first / multiple;
        const third = first + (containsC ? -gap : gap);
        const difference = containsC
          ? `${deg(first)}-${deg(third)}`
          : `${deg(third)}-${deg(first)}`;
        return {
          parameters: { exterior, third, containsC },
          branch: containsC ? "C가 짧은 호 AB의 내부" : "B가 짧은 호 AC의 내부",
          figureSpec: chordExteriorFigure(first, third),
          content: tex`중심이 $${O}$인 원 위에 서로 다른 세 점 $${A}$, $${B}$, $${C}$가 있다. ${containsC ? `점 $${C}$는 짧은 호 $${arcAB}$` : `점 $${B}$는 짧은 호 $${arcAC}$`}의 내부에 있다. 선분 $\overline{\mathrm{BA}}$를 $${A}$ 쪽으로 연장한 직선 위에 점 $${P}$를 잡아 $${A}$가 $${B}$와 $${P}$ 사이에 있게 한다. $${pao}=${deg(exterior)}$, $${aoc}=${deg(third)}$일 때 $${aob}$와 $${boc}$의 크기 및 두 짧은 호 $${arcAB}$, $${arcBC}$의 길이의 비를 구하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
          ...response(
            exteriorAnswer(first, gap),
            tex`$${B}$, $${A}$, $${P}$가 차례로 한 직선 위에 놓여 있으므로 $${bao}$와 $${pao}$의 합은 $${deg(180)}$이다.`,
            mark(
              tex`따라서 $${bao}=${deg(180)}-${deg(exterior)}=${deg(base)}$이다. 삼각형 $${roman("AOB")}$의 두 변 $${segment("OA")}$와 $${segment("OB")}$는 같은 원의 반지름이므로 길이가 같다. 삼각형 $\triangle${roman("OAB")}$와 $\triangle${roman("OBA")}$는 이 두 변과 그 끼인각이 각각 같아 합동이다. 따라서 다른 밑각도 $${abo}=${deg(base)}$이고, 내각의 합에서 $${aob}=${deg(180)}-2\times${deg(base)}=${deg(first)}$이다.`,
              "평각에서 외각을 빼어 한 밑각을 구했거나, 반지름이 같다는 사실로 두 밑각이 같음을 설명했다.",
              "외각은 이웃하지 않는 두 내각의 합이라는 성질을 쓰고 두 밑각이 같음을 이용해도 된다.",
              "삼각형 바깥의 각을 그대로 밑각이나 중심각으로 보았다.",
            ),
            tex`점 $${containsC ? C : B}$가 짧은 호 $${containsC ? arcAB : arcAC}$의 안에 있으므로 반직선 $\overrightarrow{\mathrm{${containsC ? "OC" : "OB"}}}$는 $${containsC ? aob : aoc}$의 안쪽에 있다.`,
            mark(
              tex`큰 중심각 $${containsC ? aob : aoc}$는 두 작은 중심각의 합이다. 여기에서 $${containsC ? aoc : aob}$의 크기를 빼면 $${boc}=${difference}=${deg(gap)}$이다. 같은 원에서 짧은 호의 길이비는 그 중심각의 비와 같으므로 짧은 호 $${arcAB}$와 $${arcBC}$의 길이의 비는 $${first}:${gap}=${multiple}:1$이다.`,
              "지정된 짧은 호의 점 순서를 바르게 읽어 가운데 각을 구했거나, 구한 두 중심각으로 호의 길이비를 바르게 나타냈다.",
              "큰 중심각을 두 작은 중심각의 합으로 놓고 빠진 각을 구해도 된다.",
              "같은 짧은 호 내부에 있는 두 각을 더해 가운데 각을 구했다.",
            ),
            tex`$${deg(Math.min(first, third))}+${deg(gap)}=${deg(Math.max(first, third))}$이므로 두 작은 각을 합하면 주어진 점의 순서와도 맞는다.`,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const { first, third, gap } = readExterior(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(chordExteriorFigure(first, third)),
    );
    return exteriorAnswer(first, gap);
  },
  methodEvidence(content) {
    const { first, gap } = readExterior(content);
    return [[`=${deg(first)}$`], [`=${deg(gap)}$`, `=${first / gap}:1$`]];
  },
};

export const m1LowerCircleSectors = [perimeterDifference, exteriorChordAngle];
