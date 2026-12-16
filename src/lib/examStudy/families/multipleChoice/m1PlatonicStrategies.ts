import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { platonic } from "./m1SolidsUpper";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "정다면체";
type Solid = (typeof platonic)[number];
const corners = (solid: Solid) => (2 * solid.edges) / solid.vertices;
const angleSum = (sides: number) => 180 * (sides - 2);
const point = (name: string) => `\\mathrm{${name}}`;
const outlines = {
  3: ["A", "C", "B"],
  4: ["A", "C", "B", "D"],
  5: ["A", "D", "B", "E", "C"],
};

function faceDiagram(sides: 3 | 4 | 5) {
  const order = outlines[sides];
  return {
    version: 2,
    points: Object.fromEntries(
      order.map((name, i) => {
        const direction = Math.PI / 2 - (2 * Math.PI * i) / sides;
        return [name, [84 * Math.cos(direction), 84 * Math.sin(direction)]];
      }),
    ),
    segments: Object.fromEntries(
      order.map((name, i) => [`edge${i}`, [name, order[(i + 1) % sides]]]),
    ),
    labels: Object.fromEntries(order.map((name) => [name, name])),
  };
}

const facePatterns = platonic.flatMap((solid) => {
  const order = outlines[solid.sides as keyof typeof outlines];
  return Array.from({ length: 2 ** order.length }, (_, mask) => {
    const chosen = order.filter((_, i) => mask & (1 << i));
    return { solid, order, chosen };
  }).filter(({ chosen }) =>
    solid.sides === 3
      ? chosen.length === 1 || chosen.length === 2
      : chosen.length === 2 || (solid.sides === 5 && chosen.length === 3),
  );
});

function alternatives(answer: number, proposed: readonly number[]) {
  const values = [...new Set(proposed)].filter(
    (value) => value >= 0 && value !== answer,
  );
  return [values[0], values[1], values[2], values[3]] as const;
}

const angleCases = [
  [1, 1],
  [1, 2],
  [2, 1],
].flatMap(([originalWeight, newWeight]) =>
  platonic.flatMap((solid) => {
    const evidence =
      originalWeight * angleSum(solid.sides) +
      newWeight * angleSum(corners(solid));
    const sameEvidence = platonic.filter(
      (other) =>
        originalWeight * angleSum(other.sides) +
          newWeight * angleSum(corners(other)) ===
        evidence,
    );
    const increases = solid.vertices > solid.faces;
    return sameEvidence.length === 2 &&
      sameEvidence.some((other) => other.vertices > other.faces !== increases)
      ? [{ originalWeight, newWeight, solid, increases }]
      : [];
  }),
);

export const M1_PLATONIC_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "platonic-painted-base-face-incidences",
    title: "한 면의 꼭짓점에 붙인 표지와 이웃한 면의 관계",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "한 꼭짓점에서 모이는 내각의 합으로 면의 수를 얻고, 선택한 면의 변을 따라 표지 두 개를 함께 가진 면을 찾아 중복을 제거한다.",
    make(rng) {
      const { solid, order, chosen } = pick(rng, facePatterns);
      const sides = solid.sides as 3 | 4 | 5;
      const faceName =
        sides === 3 ? "정삼각형" : sides === 4 ? "정사각형" : "정오각형";
      const atVertex = corners(solid);
      const perCorner = angleSum(sides) / sides;
      const totalAngle = atVertex * perCorner;
      const marked = [...chosen].sort();
      const markedEdges = order.flatMap((name, i) => {
        const next = order[(i + 1) % order.length];
        return marked.includes(name) && marked.includes(next)
          ? [`$\\overline{${point(name + next)}}$`]
          : [];
      });
      const pairs = markedEdges.length;
      const pairReason = pairs
        ? `그림에서 표시한 꼭짓점끼리 이어진 변은 ${markedEdges.join(", ")}이다. 이렇게 이어진 변은 $${pairs}$개이고, 각 변에 붙은 다른 면은 앞에서 두 번씩 세었다. 이 면들은 표시가 두 개이므로 센 횟수를 모두 빼야 한다.`
        : "그림에서 표시한 꼭짓점끼리 이어진 변은 없다. 따라서 앞에서 센 면에는 각각 표시가 하나씩 있다.";
      const incidences = marked.length * (atVertex - 1);
      const answer = incidences - 2 * pairs;
      return {
        parameters: { sides, totalAngle, marked },
        figureSpec: faceDiagram(sides),
        stem: `정다면체의 면 하나가 그림과 같다. 정다면체의 한 꼭짓점에 모인 면들의 내각을 그 꼭짓점에서 모두 더한 값은 $${totalAngle}^\\circ$이다. 그림에 나타난 면에서 표시한 꼭짓점은 $${marked.map(point).join(",")}$이다. 이 면을 제외했을 때, 표시한 꼭짓점이 정확히 하나인 면은 몇 개인가?`,
        answer,
        distractors: alternatives(answer, [
          incidences,
          incidences - pairs,
          marked.length * atVertex,
          pairs,
          answer - 1,
          answer + 1,
          answer + 2,
        ]),
        solution: `그림의 면은 ${faceName}이다. 한 내각의 크기는 $180^\\circ\\times(${sides}-2)\\div${sides}=${perCorner}^\\circ$이다. 한 꼭짓점에 모이는 내각의 합은 $${totalAngle}^\\circ$이므로 그 꼭짓점에 모이는 면은 $${totalAngle}\\div${perCorner}=${atVertex}$개이다.\n\n표시한 꼭짓점 하나마다 그림의 면을 빼고 $${atVertex}-1=${atVertex - 1}$개의 면을 센다. 표시한 꼭짓점이 $${marked.length}$개이므로 이렇게 센 횟수는 $${marked.length}\\times${atVertex - 1}=${incidences}$회이다. 정다면체에서 서로 다른 두 면은 한 모서리 또는 한 꼭짓점에서 만날 수 있다. 따라서 그림의 면에 있는 표지 두 개가 다른 한 면에서 함께 나타나려면, 두 꼭짓점이 그림의 면의 한 변을 이루어야 한다. 그 변마다 그림의 면 이외의 면이 정확히 하나 붙어 있다.\n\n${pairReason} 따라서 표시가 정확히 하나인 면은 $${incidences}-2\\times${pairs}=${answer}$개이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [total] = readNumbers(stem, /모두 더한 값은 \$(\d+)\^\\circ/);
      const raw = /표시한 꼭짓점은 \$([^$]+)\$이다/.exec(stem)?.[1];
      const marked = raw
        ? [...raw.matchAll(/\\mathrm\{([A-E])\}/g)].map((match) => match[1])
        : [];
      const sides = ([3, 4, 5] as const).find(
        (p) => stableStringify(figure) === stableStringify(faceDiagram(p)),
      );
      if (!sides || !marked.length || new Set(marked).size !== marked.length)
        return NaN;
      const order = outlines[sides];
      if (marked.some((name) => !order.includes(name))) return NaN;
      const solid = platonic.find(
        (item) =>
          item.sides === sides &&
          corners(item) * angleSum(sides) === total * sides,
      );
      if (!solid) return NaN;
      return marked.reduce((sum, name) => {
        const index = order.indexOf(name);
        const sharedBefore = marked.includes(
          order[(index + sides - 1) % sides],
        );
        const sharedAfter = marked.includes(order[(index + 1) % sides]);
        return (
          sum + corners(solid) - 1 - Number(sharedBefore) - Number(sharedAfter)
        );
      }, 0);
    },
  }),
  nativeNumericChoice({
    key: "platonic-dual-inspection",
    title: "면의 중심을 이은 정다면체를 내각의 합으로 찾기",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "원래 면과 꼭짓점이 새 모형에서 맞바뀌는 대응을 이용해 내각 기록이 같은 모형을 구별하고 표지 수를 계산한다.",
    make(rng) {
      const { originalWeight, newWeight, solid, increases } = pick(
        rng,
        angleCases,
      );
      const times = intBetween(rng, 1, 3);
      const originalCount = times * originalWeight;
      const newCount = times * newWeight;
      const edgeMarks = intBetween(rng, 2, 5);
      const newSides = corners(solid);
      const total =
        originalCount * angleSum(solid.sides) + newCount * angleSum(newSides);
      const answer = solid.faces + edgeMarks * solid.edges;
      const allowed = platonic.filter(
        (candidate) =>
          originalCount * angleSum(candidate.sides) +
            newCount * angleSum(corners(candidate)) ===
          total,
      );
      const comparisons = allowed
        .map(
          (candidate) =>
            `${candidate.name}는 한 면이 정$${candidate.sides}$각형이고 한 꼭짓점에 면이 $${corners(candidate)}$개씩 모여서, 기록한 내각 합은 $${originalCount}\\times${angleSum(candidate.sides)}+${newCount}\\times${angleSum(corners(candidate))}=${total}$도이다. 이때 원래 면은 $${candidate.faces}$개, 새 면은 $${candidate.vertices}$개이다.`,
        )
        .join(" ");
      return {
        parameters: { originalCount, newCount, total, increases, edgeMarks },
        stem: `정다면체의 각 면 중심에 점을 하나씩 찍고, 모서리를 공유하는 두 면의 중심끼리 선분으로 연결해 새 정다면체를 만들었다. 원래의 한 꼭짓점에 모였던 면들의 중심을 차례로 이은 다각형 하나가 새 정다면체의 한 면이다. 원래 정다면체의 면 한 개의 내각의 합을 $${originalCount}$번, 새 정다면체의 면 한 개의 내각의 합을 $${newCount}$번 더하였더니 모두 $${total}^\\circ$이었다. 새 정다면체의 면은 원래 정다면체의 면보다 ${increases ? "많다" : "적다"}. 새 정다면체의 꼭짓점마다 표지를 하나씩 붙이고 각 모서리의 양 끝 사이에 표지를 $${edgeMarks}$개씩 더 붙일 때 표지는 모두 몇 개인가?`,
        answer,
        distractors: alternatives(answer, [
          solid.vertices + edgeMarks * solid.edges,
          solid.faces + edgeMarks * solid.vertices,
          solid.faces + solid.edges,
          solid.edges + edgeMarks * solid.faces,
          answer - 1,
          answer + 1,
          answer + 2,
        ]),
        solution: `원래 정다면체의 각 면 중심이 새 정다면체의 꼭짓점 하나가 된다. 원래 정다면체에서 한 꼭짓점에 면이 $q$개 모이면, 그 면의 중심을 차례로 이은 새 면에는 변이 $q$개 있다. 따라서 원래 정다면체의 꼭짓점 하나가 새 면 하나에 대응한다. 또한 원래의 모서리 하나를 공유하는 두 면을 잇는 선분이 새 모서리 하나이므로 두 모형의 모서리 수는 같다.\n\n원래 면이 정$p$각형이면 원래의 면 한 개의 내각의 합은 $180^\\circ(p-2)$이고, 새 면 한 개의 내각의 합은 $180^\\circ(q-2)$이다. 기록한 합을 $180^\\circ$로 나누면 $${originalCount}(p-2)+${newCount}(q-2)=${total / 180}$이다. 다섯 정다면체의 $(p,q)$는 정사면체부터 정육면체, 정팔면체, 정십이면체, 정이십면체 순서로 $(3,3),(4,3),(3,4),(5,3),(3,5)$이다. 이 식에 맞는 두 경우를 살펴보면 다음과 같다. ${comparisons}\n\n새 면이 원래 면보다 ${increases ? "많으므로" : "적으므로"} 원래 정다면체는 ${solid.name}이다. 원래의 면 $${solid.faces}$개는 새 꼭짓점 $${solid.faces}$개에 대응하고 원래의 모서리 $${solid.edges}$개는 새 모서리 $${solid.edges}$개에 대응한다. 따라서 표지는 꼭짓점에 $${solid.faces}$개, 모서리 사이에 $${edgeMarks}\\times${solid.edges}$개를 붙여 모두 $${solid.faces}+${edgeMarks}\\times${solid.edges}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [oldCount, newCount, total, marks] = readNumbers(
        stem,
        /내각의 합을 \$(\d+)\$번,.*내각의 합을 \$(\d+)\$번 더하였더니 모두 \$(\d+)\^\\circ.*표지를 \$(\d+)\$개씩/,
      );
      const increases = stem.includes("원래 정다면체의 면보다 많다");
      if (!increases && !stem.includes("원래 정다면체의 면보다 적다"))
        return NaN;
      const valid = platonic.filter((solid) => {
        const newSolid = platonic.find(
          (other) =>
            other.faces === solid.vertices &&
            other.vertices === solid.faces &&
            other.edges === solid.edges,
        );
        return (
          newSolid &&
          (increases
            ? newSolid.faces > solid.faces
            : newSolid.faces < solid.faces) &&
          oldCount * angleSum(solid.sides) +
            newCount * angleSum(newSolid.sides) ===
            total
        );
      });
      return valid.length === 1 ? valid[0].faces + marks * valid[0].edges : NaN;
    },
  }),
];
