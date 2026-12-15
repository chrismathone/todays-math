import { stableStringify } from "../../identity";
import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import { roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "원과 현";
const tex = String.raw;
const [O, M, N] = ["O", "M", "N"].map(roman);
const [ab, am, bm, om, oa, cd, cn, on, oc] = [
  "AB",
  "AM",
  "BM",
  "OM",
  "OA",
  "CD",
  "CN",
  "ON",
  "OC",
].map(segment);
const oma = tex`\triangle${roman("OMA")}`;
const onc = tex`\triangle${roman("ONC")}`;
const primitiveLegs = [
  [3, 4],
  [5, 12],
  [8, 15],
  [7, 24],
] as const;

function radiusFromLegs(a: number, b: number) {
  return only(
    range(Math.max(a, b) + 1, a + b).filter((r) => r * r === a * a + b * b),
  );
}

const style = { padding: 18, font_size: 17 };

function singleChordFigure(half: number, distance: number) {
  const radius = radiusFromLegs(half, distance);
  const unit = Math.floor(105 / radius);
  const x = half * unit;
  const y = distance * unit;
  return {
    version: 2,
    style,
    points: { O: [0, 0], M: [0, y], A: [-x, y], B: [x, y] },
    circles: { circle: { center: "O", radius: radius * unit } },
    segments: { AB: ["A", "B"], OM: ["O", "M"], OA: ["O", "A"] },
    labels: {
      O: { text: "O", dx: 12, dy: -8 },
      A: { text: "A", dx: -13, dy: 9 },
      B: { text: "B", dx: 13, dy: 9 },
      M: { text: "M", dx: 23, dy: -14 },
    },
    angles: {
      rightM: { vertex: "M", points: ["O", "A"], right: true, radius: 10 },
    },
  };
}

function twoChordFigure(first: number, second: number) {
  // Use the two legs in opposite roles to build one circle satisfying
  // both printed chord lengths. Position and scale use integer coordinates.
  const radius = radiusFromLegs(first, second);
  const unit = Math.floor(105 / radius);
  const x = first * unit;
  const y = second * unit;
  return {
    version: 2,
    style,
    points: {
      O: [0, 0],
      M: [0, -y],
      N: [0, x],
      A: [-x, -y],
      B: [x, -y],
      C: [-y, x],
      D: [y, x],
    },
    circles: { circle: { center: "O", radius: radius * unit } },
    segments: {
      AB: ["A", "B"],
      CD: ["C", "D"],
      OM: ["O", "M"],
      ON: ["O", "N"],
      OA: ["O", "A"],
      OC: ["O", "C"],
    },
    labels: {
      O: { text: "O", dx: 18, dy: 0 },
      A: { text: "A", dx: -12, dy: -10 },
      B: { text: "B", dx: 12, dy: -10 },
      C: { text: "C", dx: -12, dy: 11 },
      D: { text: "D", dx: 12, dy: 11 },
      M:
        first > second
          ? { text: "M", dx: 0, dy: -14 }
          : { text: "M", dx: 26, dy: 15 },
      N:
        second > first
          ? { text: "N", dx: 0, dy: 14 }
          : { text: "N", dx: 26, dy: -15 },
    },
    angles: {
      rightM: { vertex: "M", points: ["B", "O"], right: true, radius: 10 },
      rightN: { vertex: "N", points: ["D", "O"], right: true, radius: 10 },
    },
  };
}

function chordAnswer(half: number, radius: number) {
  return tex`현의 길이는 $${ab}=${2 * half}$이고, 원의 반지름은 $${radius}$이다.`;
}

function readChord(content: string) {
  const [half, distance] = read(
    content,
    /^중심이 \$\\mathrm\{O\}\$인 원의 현 \$\\overline\{\\mathrm\{AB\}\}\$에 점 \$\\mathrm\{O\}\$에서 수선을 내렸다\. 그 발을 \$\\mathrm\{M\}\$이라 할 때, \$\\overline\{\\mathrm\{AM\}\}=(\d+)\$, \$\\overline\{\\mathrm\{OM\}\}=(\d+)\$이다\. 현의 길이와 원의 반지름을 각각 구하고 근거를 설명하시오\.$/,
  ).map(Number);
  requireCondition(half > 0 && distance > 0);
  return { half, distance, radius: radiusFromLegs(half, distance) };
}

function models() {
  return primitiveLegs.flatMap(([short, long]) =>
    range(1, 4).flatMap((scale) =>
      [false, true].map((shortFirst) => ({
        first: (shortFirst ? short : long) * scale,
        second: (shortFirst ? long : short) * scale,
      })),
    ),
  );
}

const chordAndRadius: ReasoningFamily = {
  id: "reasoning-m3-basic-chord-midpoint-and-radius",
  grade: "중3",
  section,
  difficulty: "기본",
  geometryPoints: "ABMO",
  directSelectionOnly: true,
  title: "수선의 발을 이용해 현의 길이와 반지름 구하기",
  insight:
    "원의 중심에서 현으로 내린 수선이 현을 이등분한다. 반현과 수선으로 현 전체와 직각삼각형의 빗변을 각각 구한다.",
  cases: models().map(({ first: half, second: distance }) => {
    const radius = radiusFromLegs(half, distance);
    const chord = 2 * half;
    return {
      parameters: { half, distance },
      branch: half < distance ? "반현이 수선보다 짧음" : "반현이 수선보다 긺",
      content: tex`중심이 $${O}$인 원의 현 $${ab}$에 점 $${O}$에서 수선을 내렸다. 그 발을 $${M}$이라 할 때, $${am}=${half}$, $${om}=${distance}$이다. 현의 길이와 원의 반지름을 각각 구하고 근거를 설명하시오.`,
      figureSpec: singleChordFigure(half, distance),
      ...response(
        chordAnswer(half, radius),
        tex`원의 중심에서 현으로 내린 수선은 그 현을 이등분하므로, 점 $${M}$은 현 $${ab}$의 중점이다.`,
        mark(
          tex`$${bm}=${am}=${half}$이다. 따라서 현 전체의 길이는 $${ab}=${half}+${half}=${chord}$이다.`,
          "수선의 발이 중점임을 이용하여 나머지 반현의 길이를 바르게 구했다.",
          "반현의 길이를 두 배 하여 현 전체의 길이를 구해도 된다.",
          "주어진 반현의 길이를 그대로 현 전체의 길이로 보았다.",
        ),
        tex`원 위의 점 $${roman("A")}$를 중심과 이으면 $${oa}$는 반지름이면서 직각삼각형 $${oma}$의 빗변이다.`,
        mark(
          tex`피타고라스 정리를 적용하면 $${oa}^2=${distance}^2+${half}^2=${radius ** 2}$이다. 반지름은 양수이므로 $${oa}=${radius}$이다.`,
          "반현과 수선의 길이로 빗변의 제곱을 구하는 식을 바르게 세웠다.",
          "주어진 두 직각변과 해당 피타고라스 수를 확인하여 반지름을 구해도 된다.",
          "현 전체와 수선으로 피타고라스 정리를 적용했다.",
        ),
        chordAnswer(half, radius),
      ),
    };
  }),
  solve(content, figure) {
    const { half, distance, radius } = readChord(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(singleChordFigure(half, distance)),
    );
    return chordAnswer(half, radius);
  },
  methodEvidence(content) {
    const { half, distance, radius } = readChord(content);
    return [
      [`${ab}=${half}+${half}=${2 * half}`],
      [`${oa}^2=${distance}^2+${half}^2=${radius ** 2}`],
    ];
  },
};

function closerAnswer(first: number, second: number) {
  return tex`중심에서 더 가까운 현은 $${first > second ? ab : cd}$이고, $${om}${first > second ? "<" : ">"}${on}$이다.`;
}

function readCompare(content: string) {
  const [a, b] = read(
    content,
    /^중심이 \$\\mathrm\{O\}\$인 한 원에서 지름이 아닌 두 현 \$\\overline\{\\mathrm\{AB\}\}\$, \$\\overline\{\\mathrm\{CD\}\}\$의 길이는 각각 \$(\d+)\$, \$(\d+)\$이다\. 중심에서 두 현에 내린 수선의 발을 각각 \$\\mathrm\{M\}\$, \$\\mathrm\{N\}\$이라 한다\. 중심에서 더 가까운 현을 고르고 \$\\overline\{\\mathrm\{OM\}\}\$과 \$\\overline\{\\mathrm\{ON\}\}\$의 대소 관계를 반현과 반지름을 이용하여 설명하시오\. 그림은 점과 선분의 위치를 나타낸 것이다\.$/,
  ).map(Number);
  requireCondition(a > 0 && b > 0 && a !== b && a % 2 === 0 && b % 2 === 0);
  return { first: a / 2, second: b / 2 };
}

const nearerChord: ReasoningFamily = {
  id: "reasoning-m3-basic-chord-nearer-from-unequal-lengths",
  grade: "중3",
  section,
  difficulty: "기본",
  geometryPoints: "ABCDMNO",
  directSelectionOnly: true,
  title: "길이가 다른 두 현 중 중심에 가까운 현 판정하기",
  insight:
    "같은 반지름을 빗변으로 갖는 두 직각삼각형에서 반현의 제곱이 큰 쪽은 수선 길이의 제곱이 작음을 비교한다.",
  cases: models().map(({ first, second }) => {
    const longer = first > second;
    const closer = longer ? om : on;
    const farther = longer ? on : om;
    return {
      parameters: { first, second },
      branch: longer ? "첫째 현이 더 김" : "둘째 현이 더 김",
      content: tex`중심이 $${O}$인 한 원에서 지름이 아닌 두 현 $${ab}$, $${cd}$의 길이는 각각 $${2 * first}$, $${2 * second}$이다. 중심에서 두 현에 내린 수선의 발을 각각 $${M}$, $${N}$이라 한다. 중심에서 더 가까운 현을 고르고 $${om}$과 $${on}$의 대소 관계를 반현과 반지름을 이용하여 설명하시오. 그림은 점과 선분의 위치를 나타낸 것이다.`,
      figureSpec: twoChordFigure(first, second),
      ...response(
        closerAnswer(first, second),
        tex`중심에서 현에 내린 수선은 현을 이등분하므로 점 $${M}$과 점 $${N}$은 각각 두 현의 중점이다.`,
        mark(
          tex`따라서 $${am}=${2 * first}\div2=${first}$이고 $${cn}=${2 * second}\div2=${second}$이다. 직각삼각형 $${oma}$와 $${onc}$의 빗변 $${oa}$와 $${oc}$는 같은 원의 반지름이어서 길이가 같다.`,
          "두 현의 절반 길이를 구하거나 두 직각삼각형의 빗변이 같다고 설명했다.",
          "두 수선의 발과 같은 길이인 두 반지름을 표시해도 된다.",
          "현 전체를 직각삼각형의 한 변으로 썼다.",
        ),
        tex`반지름을 $r$라 두면 피타고라스 정리에 의해 $${om}^2=r^2-${first}^2$, $${on}^2=r^2-${second}^2$이다.`,
        mark(
          tex`같은 $r^2$에서 큰 제곱을 빼면 나머지가 더 작다. $${first}^2${longer ? ">" : "<"}${second}^2$이므로 $${closer}^2<${farther}^2$이고, 두 길이는 양수이므로 $${closer}<${farther}$이다.`,
          "같은 반지름의 제곱에서 두 반현의 제곱을 빼는 식을 바르게 세웠다.",
          "두 피타고라스 식을 빼서 수선 길이의 제곱 차의 부호를 구해도 된다.",
          "더 긴 반현을 가진 직각삼각형의 다른 직각변도 더 길다고 보았다.",
        ),
        closerAnswer(first, second),
      ),
    };
  }),
  solve(content, figure) {
    const { first, second } = readCompare(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(twoChordFigure(first, second)),
    );
    return closerAnswer(first, second);
  },
  methodEvidence(content) {
    const { first, second } = readCompare(content);
    const longer = first > second;
    return [
      [
        tex`${am}=${2 * first}\div2=${first}`,
        tex`${cn}=${2 * second}\div2=${second}`,
      ],
      [
        `${first}^2${longer ? ">" : "<"}${second}^2`,
        `${longer ? om : on}^2<${longer ? on : om}^2`,
      ],
    ];
  },
};

export const m3BasicCircleChords = [chordAndRadius, nearerChord];
