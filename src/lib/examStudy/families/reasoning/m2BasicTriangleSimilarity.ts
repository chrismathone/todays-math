import { stableStringify } from "../../identity";
import { angle, roman, segment } from "./challenge/notation";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "삼각형의 닮음 조건";
const tex = String.raw;
const tri = (name: string) => tex`\triangle ${roman(name)}`;
const deg = (value: number) => tex`${value}^{\circ}`;
const [A, B, C, D, E, F, X] = Array.from("ABCDEFX", roman);
const [ab, ac, cb, de, df] = ["AB", "AC", "CB", "DE", "DF"].map(segment);
const [abc, bac, acb, abx, edf, def, dfe] = [
  "ABC",
  "BAC",
  "ACB",
  "ABX",
  "EDF",
  "DEF",
  "DFE",
].map(angle);

function exteriorFigure() {
  // Show the collinear extension only. The acute/obtuse angle types and the
  // order of the three internal angles hold for every parameter combination.
  return {
    version: 2,
    style: { padding: 16, font_size: 19 },
    points: {
      A: [112, -172],
      B: [0, 0],
      C: [160, 0],
      X: [-56, 0],
    },
    labels: {
      A: { text: "A", dx: 0, dy: -13 },
      B: { text: "B", dx: 0, dy: 15 },
      C: { text: "C", dx: 10, dy: 13 },
      X: { text: "X", dx: -6, dy: 14 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      AC: ["A", "C"],
      BX: { points: ["B", "X"], dash: "4 4" },
    },
    angles: { exterior: { vertex: "B", points: ["A", "X"], radius: 26 } },
  };
}

function exteriorPrompt(atA: number, exteriorAtB: number, atE: number) {
  return tex`두 삼각형 $${tri("ABC")}$와 $${tri("DEF")}$가 있다. 점 $${X}$는 선분 $${cb}$를 점 $${B}$ 너머로 연장한 부분 위에 있다. $${bac}=${edf}=${deg(atA)}$, $${abx}=${deg(exteriorAtB)}$, $${def}=${deg(atE)}$이다. 둘째 삼각형의 꼭짓점 순서를 $${roman("DEF")}$와 $${roman("DFE")}$ 중 어느 것으로 써야 $${tri("ABC")}$와의 닮음 관계가 바른지 구하시오. 첫째 삼각형의 외각을 어떻게 이용했는지와 닮음 조건을 설명하시오. 그림은 첫째 삼각형에서 점의 위치를 나타내며 각의 실제 크기와 다를 수 있다.`;
}

function exteriorAnswer(eMatchesB: boolean) {
  const other = eMatchesB ? "DEF" : "DFE";
  return tex`$${tri("ABC")}\sim${tri(other)}$이고 닮음 조건은 $\text{AA}$이다.`;
}

function readExterior(content: string) {
  const numbers = [...content.matchAll(/(\d+)\^\{\\circ\}\$/g)];
  const [atA, exteriorAtB, atE] = numbers.map(([, value]) => Number(value)) as [
    number,
    number,
    number,
  ];
  const atB = 180 - exteriorAtB;
  const atC = exteriorAtB - atA;
  requireCondition(
    atA > 0 &&
      atA < atB &&
      atB < atC &&
      atC < 90 &&
      (atE === atB || atE === atC) &&
      content === exteriorPrompt(atA, exteriorAtB, atE),
  );
  return { atA, exteriorAtB, atE };
}

const fromExteriorAngle: ReasoningFamily = {
  id: "reasoning-m2-basic-similarity-exterior-angle-aa-order",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDEFX",
  title: "외각에서 내각을 구해 AA 닮음의 순서 정하기",
  insight:
    "연장선에서 읽은 외각을 안쪽 각으로 바꾸고, 세 내각이 서로 다른 두 삼각형의 대응 순서를 확정한다.",
  cases: range(42, 49).flatMap((atA) =>
    [56, 60].flatMap((atB) => {
      const exteriorAtB = 180 - atB;
      const atC = exteriorAtB - atA;
      return [true, false].map((eMatchesB) => {
        const atE = eMatchesB ? atB : atC;
        const atF = eMatchesB ? atC : atB;
        const [bPartner, cPartner] = eMatchesB ? [E, F] : [F, E];
        const answer = exteriorAnswer(eMatchesB);
        return {
          parameters: { atA, exteriorAtB, atE },
          branch: eMatchesB
            ? "둘째 삼각형은 DEF 순서"
            : "둘째 삼각형은 DFE 순서",
          content: exteriorPrompt(atA, exteriorAtB, atE),
          figureSpec: exteriorFigure(),
          ...response(
            answer,
            tex`점 $${C}$, $${B}$, $${X}$가 한 직선 위에 이 순서로 있다. 따라서 $${abx}$는 첫째 삼각형에서 점 $${B}$의 내각과 이웃한 외각이다.`,
            mark(
              tex`두 각의 합은 $180^{\circ}$이므로 $${abc}=(180-${exteriorAtB})^{\circ}=${deg(atB)}$이다. 첫째 삼각형의 내각의 합을 이용하면 $${acb}=(180-${atA}-${atB})^{\circ}=${deg(atC)}$이다.`,
              tex`내각과 이웃한 외각의 합이 $180^{\circ}$임을 설명했거나, 첫째 삼각형의 알려지지 않은 내각 하나를 구했다.`,
              "외각은 이웃하지 않는 두 내각의 합이라는 성질로 점의 각을 먼저 구해도 된다.",
              "외각을 첫째 삼각형의 내각으로 그대로 사용했다.",
            ),
            tex`둘째 삼각형에서 $${dfe}=(180-${atA}-${atE})^{\circ}=${deg(atF)}$이다. 두 삼각형의 각이 모두 양수이고 각각의 합이 $180^{\circ}$이므로 안쪽 각이 $0^{\circ}$인 경우는 없다.`,
            mark(
              tex`$${A}$와 $${D}$의 각은 모두 $${deg(atA)}$이다. $${B}$와 $${bPartner}$의 각은 모두 $${deg(atB)}$이므로 두 쌍의 각이 각각 같아 $\text{AA}$ 닮음이다. 남은 $${C}$와 $${cPartner}$의 각은 $${deg(atC)}$로 같다. 세 내각의 크기가 모두 서로 달라 이 대응 순서가 하나로 정해진다.`,
              "둘째 삼각형의 남은 각을 구했거나, 같은 크기의 각 한 쌍을 더 찾아 대응을 정했다.",
              "한 쌍의 대응을 각의 같음으로 먼저 정하고, 남은 양쪽 두 각을 내각의 합으로 비교해도 된다.",
              "각의 크기를 비교하지 않고 삼각형의 이름에 적힌 순서로 대응시켰다.",
            ),
            answer,
          ),
        };
      });
    }),
  ),
  solve(content, figure) {
    const { atA, exteriorAtB, atE } = readExterior(content);
    requireCondition(
      stableStringify(figure) === stableStringify(exteriorFigure()),
    );
    // The exterior angle equals the sum of the two nonadjacent inner angles.
    const firstAngles = [atA, 180 - exteriorAtB, exteriorAtB - atA];
    const secondAngles = [
      { vertex: "D", degrees: atA },
      { vertex: "E", degrees: atE },
      { vertex: "F", degrees: 180 - atA - atE },
    ];
    const order = firstAngles
      .map((degrees) => secondAngles.find((v) => v.degrees === degrees)?.vertex)
      .join("");
    requireCondition(order === "DEF" || order === "DFE");
    return exteriorAnswer(order === "DEF");
  },
  methodEvidence(content) {
    const { atA, exteriorAtB, atE } = readExterior(content);
    const atB = 180 - exteriorAtB;
    const atC = exteriorAtB - atA;
    return [
      [
        tex`${abc}=(180-${exteriorAtB})^{\circ}=${deg(atB)}`,
        tex`${acb}=(180-${atA}-${atB})^{\circ}=${deg(atC)}`,
      ],
      [
        tex`$${B}$와 $${atE === atB ? E : F}$`,
        tex`$\text{AA}$ 닮음`,
        "이 대응 순서가 하나",
      ],
    ];
  },
};

function recordPrompt(
  first: number,
  second: number,
  firstAtD: number,
  firstAtF: number,
  theta: number,
) {
  return tex`두 삼각형 $${tri("ABC")}$와 $${tri("DEF")}$에서 $${ab}=${first}$, $${ac}=${second}$, $${de}=${firstAtD}$, $${df}=${firstAtF}$이고 두 끼인각은 $${bac}=${edf}=${deg(theta)}$이다. 여기에 $${abc}=${dfe}$라는 기록을 덧붙였다. 주어진 변과 끼인각으로 두 삼각형의 닮음 관계를 대응 순서에 맞게 쓰시오. 덧붙인 기록이 맞는지 판단하고, 둘째 삼각형에서 $${abc}$와 크기가 같은 각을 쓰시오. 기록이 틀렸다면 둘째 삼각형에서 두 각이 같을 때의 변의 길이 관계를 이용해 이유를 설명하시오.`;
}

function recordAnswer(fMatchesB: boolean) {
  return tex`$${tri("ABC")}\sim${tri(fMatchesB ? "DFE" : "DEF")}$이다. $${abc}$와 같은 크기의 각은 $${fMatchesB ? dfe : def}$이고, 덧붙인 기록은 ${fMatchesB ? "맞다" : "틀렸다"}.`;
}

function readRecord(content: string) {
  const [, first, second, dSide, fSide, thetaText] =
    /\$\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{DE\}\}=(\d+)\$, \$\\overline\{\\mathrm\{DF\}\}=(\d+)\$.*=(\d+)\^\{\\circ\}\$이다/.exec(
      content,
    ) ?? [];
  const [abLength, acLength, deLength, dfLength, theta] = [
    first,
    second,
    dSide,
    fSide,
    thetaText,
  ].map(Number) as [number, number, number, number, number];
  requireCondition(
    abLength > 0 &&
      abLength < acLength &&
      deLength > 0 &&
      dfLength > 0 &&
      deLength !== dfLength &&
      theta > 0 &&
      theta < 180 &&
      content === recordPrompt(abLength, acLength, deLength, dfLength, theta),
  );
  return { abLength, acLength, deLength, dfLength, theta };
}

const auditSasAngleRecord: ReasoningFamily = {
  id: "reasoning-m2-basic-similarity-sas-audit-angle-record",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDEF",
  title: "SAS 닮음으로 뒤에 덧붙인 각 기록 검토하기",
  insight:
    "끼인각을 고정해 두 변의 비로 대응을 확정한 뒤, 덧붙인 각의 등식이 그 대응과 양립하는지 판단한다.",
  cases: range(4, 11).flatMap((abLength) =>
    [2, 3].flatMap((scale) => {
      const acLength = abLength + 3;
      const theta = scale === 2 ? 65 : 75;
      return [false, true].map((fMatchesB) => {
        const [deLength, dfLength] = fMatchesB
          ? [acLength * scale, abLength * scale]
          : [abLength * scale, acLength * scale];
        const [bSide, cSide] = fMatchesB ? [df, de] : [de, df];
        const [bPartner, cPartner] = fMatchesB ? [F, E] : [E, F];
        const answer = recordAnswer(fMatchesB);
        return {
          parameters: { abLength, acLength, deLength, dfLength, theta },
          branch: fMatchesB
            ? "덧붙인 각의 기록이 맞음"
            : "덧붙인 각의 기록이 틀림",
          content: recordPrompt(abLength, acLength, deLength, dfLength, theta),
          ...response(
            answer,
            tex`모든 주어진 변의 길이는 양수이고, 두 변이 이루는 각이 $${deg(theta)}$이므로 각 삼각형에서 두 변이 한 직선 위에 놓이지 않는다. 같은 끼인각의 꼭짓점 $${A}$와 $${D}$를 대응시킨다.`,
            mark(
              tex`끼인각의 양옆에서 길이가 짧은 변끼리, 긴 변끼리 대응시키면 $${ab}:${bSide}=${abLength}:${abLength * scale}=1:${scale}$, $${ac}:${cSide}=${acLength}:${acLength * scale}=1:${scale}$이다. 이 두 비가 같고 끼인각의 크기도 같으므로 $\text{SAS}$ 닮음이다. 따라서 $${B}$는 $${bPartner}$, $${C}$는 $${cPartner}$에 대응한다.`,
              "끼인각을 바르게 찾고 한 쌍의 대응변의 비를 구했거나, 두 쌍의 대응변을 바르게 짝 지었다.",
              "짝을 바꾸면 공통 비율이 나오지 않음을 계산해 대응을 찾아도 된다.",
              "끼인각을 이루는 변의 양 끝점을 살피지 않고 문자 순서대로 대응시켰다.",
            ),
            tex`대응하는 각의 크기는 서로 같으므로 $${abc}=${fMatchesB ? dfe : def}$이다.`,
            mark(
              fMatchesB
                ? tex`둘째 삼각형에서 $${B}$에 대응하는 꼭짓점이 $${F}$이므로 $${abc}=${dfe}$라는 기록은 맞다. $${de}$와 $${df}$의 길이가 다르므로 둘째 삼각형에서 그 두 변의 맞은편 각도 서로 다르다. 따라서 $${E}$를 $${B}$에 대응시키면 같은 각의 짝이 되지 않는다.`
                : tex`$${abc}=${dfe}$라는 기록도 참이라면 $${def}=${dfe}$가 된다. 한 삼각형에서 크기가 같은 두 각의 맞은편 변 길이는 같으므로 $${df}=${de}$이어야 한다. 주어진 두 길이 $${dfLength}$와 $${deLength}$는 서로 다르므로 덧붙인 기록은 틀렸다.`,
              "실제로 같은 크기의 각을 썼거나, 기록의 참·거짓을 대응이나 맞은편 변의 길이로 설명했다.",
              "둘째 삼각형에서 서로 다른 길이의 두 변에 마주 보는 각은 서로 크기가 다르다는 사실을 써도 된다.",
              "길이가 다른 두 변의 맞은편 각이 서로 같다고 판단했다.",
            ),
            answer,
          ),
        };
      });
    }),
  ),
  solve(content) {
    const { abLength, acLength, deLength, dfLength } = readRecord(content);
    const matching = [
      [deLength, dfLength, false],
      [dfLength, deLength, true],
    ] as const;
    const [match] = matching.filter(
      ([bSide, cSide]) => cSide * abLength === bSide * acLength,
    );
    requireCondition(match !== undefined);
    return recordAnswer(match[2]);
  },
  methodEvidence(content) {
    const { abLength, acLength, deLength, dfLength } = readRecord(content);
    const fMatchesB = deLength > dfLength;
    const scale = Math.min(deLength, dfLength) / abLength;
    return [
      [
        tex`${abLength}:${abLength * scale}=1:${scale}`,
        tex`${acLength}:${acLength * scale}=1:${scale}`,
        tex`$\text{SAS}$ 닮음`,
      ],
      fMatchesB
        ? [tex`$${abc}=${dfe}$`, "기록은 맞다"]
        : [tex`$${def}=${dfe}$`, tex`$${df}=${de}$`, "기록은 틀렸다"],
    ];
  },
};

export const m2BasicTriangleSimilarity = [
  fromExteriorAngle,
  auditSasAngleRecord,
];
