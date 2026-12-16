import { point, roman, segment } from "../challenge/notation";
import { mark } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const a = segment("AB"),
  b = segment("BC"),
  c = segment("CA");
const [P, Q] = ["P", "Q"].map(point);
type Two = readonly [number, number];
type Three = readonly [number, number, number];

function prompt([u, v, w]: Three, area: number, p: Two, q: Two) {
  return tex`삼각형 $${roman("ABC")}$에서 $${a}=${u}$, $${b}=${v}$, $${c}=${w}$이고 전체 넓이는 $${area}$이다. 내부의 서로 다른 두 점 ${P}, ${Q}를 각각 세 꼭짓점과 잇는다. 삼각형 $${roman("ABP")}$, $${roman("BCP")}$의 넓이는 각각 $${p[0]}$, $${p[1]}$이고, 삼각형 $${roman("ABQ")}$, $${roman("BCQ")}$의 넓이는 각각 $${q[0]}$, $${q[1]}$이다. 두 점 중 내심이 있는지 판정하시오. 있다면 그 점과 내접원의 반지름을 쓰고, 판정한 이유를 설명하시오.`;
}

const thirdFact = (p: number, q: number) =>
  tex`나머지 두 넓이는 각각 $${p}$, $${q}$이다.`;
const sameHeight = "세 변까지의 거리가 모두 같아야 한다.";
const answerFor = (which?: string, radius?: number) =>
  which
    ? tex`점 ${which}가 내심이고 내접원의 반지름은 $${radius}$이다.`
    : "두 점 모두 내심이 아니다.";

function readAreas(content: string, figure?: Record<string, unknown>) {
  const [u, v, w, area, p0, p1, q0, q1] = Array.from(
    content.matchAll(/(?:\$|=)(\d+)\$/gu),
    ([, n]) => Number(n),
  );
  const p2 = area - p0 - p1,
    q2 = area - q0 - q1;
  if (
    figure ||
    ![u, v, w, area, p0, p1, p2, q0, q1, q2].every((n) => n > 0) ||
    (p0 === q0 && p1 === q1) ||
    content !== prompt([u, v, w], area, [p0, p1], [q0, q1])
  ) {
    throw Error("삼각형의 변의 길이와 넓이 기록을 확인해야 합니다.");
  }
  // The incenter partitions the whole area in the ratio of the sides.
  // Cross-multiplication checks that ratio without dividing any subarea.
  const perimeter = u + v + w;
  const isIncenter = (x: number, y: number) =>
    x * perimeter === u * area && y * perimeter === v * area;
  const which = isIncenter(p0, p1) ? P : isIncenter(q0, q1) ? Q : undefined;
  return {
    sides: [u, v, w] as const,
    p: [p0, p1, p2] as const,
    q: [q0, q1, q2] as const,
    answer: answerFor(which, (2 * area) / perimeter),
  };
}

function substitution(areas: Three, sides: Three) {
  return areas
    .map((value, i) => tex`\frac{2\cdot ${value}}{${sides[i]}}`)
    .join(",\\quad ");
}

function makeCase(sides: Three, radius: number, choice: number): ReasoningCase {
  const [u, v, w] = sides;
  const [abArea, bcArea] = sides.map((length) => (radius * length) / 2);
  const p: Two = choice === 0 ? [abArea, bcArea] : [abArea + u, bcArea + v];
  const q: Two = choice === 1 ? [abArea, bcArea] : [abArea - u, bcArea - v];
  const area = (radius * (u + v + w)) / 2;
  const p2 = area - p[0] - p[1],
    q2 = area - q[0] - q[1];
  const which = choice === 0 ? P : choice === 1 ? Q : undefined;
  const answer = answerFor(which, radius);
  const sideSubtraction = tex`$${area}-${p[0]}-${p[1]}=${p2}$, $${area}-${q[0]}-${q[1]}=${q2}$`;
  const pDistances = tex`$${substitution([p[0], p[1], p2], sides)}$`;
  const qDistances = tex`$${substitution([q[0], q[1], q2], sides)}$`;
  return {
    parameters: { sides: [...sides], radius, choice },
    branch: which ?? "두 점 모두 해당하지 않음",
    content: prompt(sides, area, p, q),
    answer,
    steps: [
      tex`각 점을 세 꼭짓점과 이으면 전체 넓이는 작은 삼각형 세 개의 넓이의 합이다. 변 $${c}$를 밑변으로 하는 넓이는 두 점에서 ${sideSubtraction}이므로 ${thirdFact(p2, q2)}`,
      "작은 삼각형의 높이는 해당 점에서 밑변까지의 거리이므로, 넓이를 두 배 하여 밑변의 길이로 나누면 이 거리가 나온다.",
      tex`세 변 $${a}$, $${b}$, $${c}$까지의 거리를 차례로 쓰면 ${P}에서는 ${pDistances}, ${Q}에서는 ${qDistances}이다.`,
      "내심에서 세 변까지의 거리는 내접원의 반지름이다. 또한 삼각형 내부에서 세 변까지의 거리가 모두 같으면 각의 두 변까지의 거리가 같으므로 각의 이등분선 위에 있다. 그러므로 내심인 점은 세 변까지의 거리가 모두 같아야 한다.",
      which
        ? tex`세 거리를 비교하면 점 ${which}에서만 모두 $${radius}$로 같다. ${answer}`
        : tex`두 점 모두 첫 두 거리는 같지만 세 번째 거리가 다르다. ${answer}`,
    ],
    methods: [
      mark(
        thirdFact(p2, q2),
        "한 점에서 빠진 넓이를 전체 넓이로부터 구했다.",
        "세 부분 넓이의 합이 같음을 이용하여 빠진 두 수의 차를 먼저 찾았다.",
        "다른 점으로 나눈 삼각형끼리의 넓이를 한 합으로 보았다.",
      ),
      mark(
        tex`${P}에서의 거리는 ${pDistances}, ${Q}에서의 거리는 ${qDistances}로 비교한다.`,
        "적어도 한 점에서 작은 삼각형의 높이 두 개를 바르게 비교했다.",
        "각 점의 세 넓이의 비가 세 밑변 길이의 비와 같은지 비교했다.",
        "밑변의 길이가 다를 때도 넓이가 같아야 높이가 같다고 보았다.",
      ),
      mark(
        tex`${sameHeight} 같은 거리가 내접원의 반지름임을 이용했다. ${answer}`,
        "세 거리의 일치 여부가 내심 판정의 조건임을 설명했다.",
        "세 변에 동시에 접하는 원이 되는지, 해당 점에서 내린 수선 길이로 확인했다.",
        "세 변 중 두 변까지의 거리만 같으면 내심이라고 보았다.",
      ),
    ],
  };
}

export const areaWitness: ReasoningFamily = {
  id: "reasoning-m2-phase2-incenter-area-witness",
  grade: "중2",
  section: "삼각형의 내심",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-05-02-c2", "m2-05-02-c8"],
  geometryPoints: "ABCPQ",
  title: "삼각형의 조각 넓이로 내심 판정하기",
  insight:
    "넓이의 빈칸을 복원하고 밑변 길이가 다른 조각의 높이를 비교한다. 두 거리만 같은 점과 세 거리가 모두 같은 내심을 가린다.",
  cases: (
    [
      [[18, 24, 30], 6],
      [[26, 28, 30], 8],
      [[40, 42, 58], 12],
      [[34, 50, 52], 12],
    ] as const
  ).flatMap(([sides, radius]) =>
    [0, 1, 2].map((choice) => makeCase(sides, radius, choice)),
  ),
  solve(content, figure) {
    return readAreas(content, figure).answer;
  },
  methodEvidence(content, figure) {
    const { sides, p, q, answer } = readAreas(content, figure);
    const pDistances = tex`$${substitution(p, sides)}$`;
    const qDistances = tex`$${substitution(q, sides)}$`;
    return [
      [thirdFact(p[2], q[2])],
      [pDistances, qDistances],
      [sameHeight, answer],
    ];
  },
};
