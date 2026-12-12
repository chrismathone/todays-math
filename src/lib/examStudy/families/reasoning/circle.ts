import type { ReasoningCase, ReasoningFamily } from "./types";
import { solveFeet, solveParallel } from "./circle/solve";

// ∠ABC, ∠ACB, acute angle between DE and BC. Defining X by lines leaves
// a second genuine intersection if the circular order is omitted.
const feetGivens = [
  [42, 72, 26],
  [74, 48, 25],
  [34, 65, 29],
  [73, 47, 23],
  [47, 73, 33],
  [68, 41, 28],
  [54, 80, 16],
  [79, 57, 22],
  [48, 69, 25],
  [69, 46, 29],
  [53, 76, 18],
  [79, 51, 17],
  [42, 67, 34],
  [75, 38, 24],
  [55, 72, 25],
  [69, 56, 27],
  [41, 78, 28],
  [81, 44, 35],
  [36, 74, 35],
  [73, 43, 37],
  [47, 82, 15],
  [78, 48, 24],
  [49, 76, 19],
  [80, 34, 31],
] as const;

function feetCase(abc: number, acb: number, acute: number): ReasoningCase {
  const bac = 180 - abc - acb;
  const small = 90 - acute;
  const large = 90 + acute;
  const upper = 180 - acb;
  const possible = [small, large].filter((x) => abc < x && x < upper);
  if (
    Math.max(abc, acb, bac) >= 90 ||
    possible.length !== 1 ||
    small === abc ||
    large === upper
  )
    throw new Error(
      "끝점과 겹치지 않는 두 후보 중 하나만 순서에 맞아야 합니다.",
    );
  const x = possible[0];
  const rejected = x === small ? large : small;
  const reason =
    rejected < abc
      ? `∠ABP가 ∠ABC(${abc}°)보다 작아진다`
      : `∠ACP가 ${180 - rejected}°로 ∠ACB(${acb}°)보다 작아진다`;
  const pac = x - abc;
  const answer = `${acb + pac}°`;
  const range = `$${abc}<x<${upper}$`;
  return {
    parameters: { abc, acb, acute },
    branch: x === small ? "e-past-c" : "d-past-b",
    content:
      "한 원 위에 서로 다른 네 점 A, B, P, C가 시계 방향으로 이 순서로 놓여 있다. " +
      `∠ABC=${abc}°, ∠ACB=${acb}°이다. P에서 직선 AB, AC에 내린 수선의 발을 각각 D, E라 하고, 두 직선 AP, BC의 교점을 X라 하자. ` +
      `두 직선 DE, BC가 이루는 예각이 ${acute}°일 때, ∠AXB의 크기를 구하고 그 값이 하나로 정해지는 이유를 설명하시오.`,
    answer,
    steps: [
      "∠ABP=x°라 하자. 원 위의 순서에 따라 ∠ABP>∠ABC이고 ∠ACP>∠ACB이다. " +
        `내접사각형 ABPC에서 ∠ABP와 ∠ACP의 합은 180°이므로 ${range}이다.`,
      `∠BAC=${bac}°이므로 D, E는 각각 반직선 AB, AC 위에 있다. ∠ADP=∠AEP=90°이므로 네 점 A, D, P, E는 지름이 AP인 원 위에 있다. ` +
        `원래 원에서 ∠PAC=∠PBC=(x−${abc})°이다. 새 원에서 같은 호 AE를 보는 두 각은 ∠ADE=∠APE=90°−∠PAC=(${90 + abc}−x)°이다.`,
      `D에서 반직선 BC와 방향이 같은 반직선 DT를 그으면 ∠ADT=${abc}°이다. E와 T는 직선 AB의 같은 쪽에 있고 ∠ADE와 ∠ADT는 모두 예각이다. ` +
        `두 각의 차가 ${acute}°이므로 $|(${90 + abc}-x)-${abc}|=${acute}$, 즉 x=${small} 또는 x=${large}이다.`,
      `x=${rejected}이면 ${reason}. ` +
        `x=${x}일 때는 C에서 B 쪽으로 A를 지나지 않는 호를 따라 중심각 ${2 * pac}°만큼 이동한 곳에 P를 잡을 수 있다. ` +
        `이때 ∠PBC=${pac}°이므로 ∠ABP=${x}°이고 두 직선이 이루는 예각도 ${acute}°이다.`,
      `두 현 AP, BC가 원 안에서 만나므로 ∠AXB는 삼각형 AXC의 외각이다. 따라서 ∠AXB=∠XAC+∠ACX=${pac}°+${acb}°=${answer}이다.`,
    ],
    methods: [
      {
        full: `지름이 AP인 원과 ∠PAC=∠PBC를 이용해 ∠ADE=(${90 + abc}−x)°를 얻는다. 여기서 ∠ABP=x°이다.`,
        partial: "두 수선의 발 D, E가 지름이 AP인 원 위에 있음을 보인다.",
        alternative: `P를 직선 AB, AC에 대칭시킨 점을 M, N이라 하고 DE∥MN과 ∠AMN=${90 - bac}°를 이용해 ∠ADE를 구한다.`,
        error: "같은 호 AE를 보는 ∠ADE와 ∠APE의 합이 180°라고 본다.",
      },
      {
        full: `평행선을 이용해 두 예각의 차가 ${acute}°임을 보이고 x의 두 후보가 ${small}, ${large}임을 밝힌다.`,
        partial: `DE의 방향을 비교할 기준으로 D에 ∠ABC와 같은 ${abc}°의 각을 옮긴다.`,
        alternative: `∠ADE가 ${abc}°보다 ${acute}°만큼 크거나 작은 두 경우를 직접 나누어 검토한다.`,
        error: `두 직선의 예각 ${acute}°를 ∠ADE의 크기로 사용한다.`,
      },
      {
        full: `x=${rejected}이면 ${reason}. 이 모순을 원 위의 순서로 설명하여 x=${x}로 정한다.`,
        partial: `원 위의 순서에서 ∠ABP>${abc}° 또는 ∠ACP>${acb}°를 얻지만 어느 후보를 제외할지 밝히지 않는다.`,
        alternative: `시계 방향으로 P에서 A까지의 호에 대한 중심각이 ${2 * abc}°보다 크고 ${2 * upper}°보다 작아야 함을 보인다.`,
        error: `원 위의 순서를 확인하지 않고 ∠ABP=${rejected}°도 가능하다고 판단한다.`,
      },
      {
        full: `∠PBC=${pac}°가 되는 P가 실제로 존재함을 보이고 삼각형 AXC의 외각으로 ${answer}를 구한다.`,
        partial: `∠AXB=∠PAC+${acb}°를 설명하되 P의 존재는 확인하지 않는다.`,
        alternative: `교차하는 두 현이 만드는 각을 호 AB, PC의 중심각 ${2 * acb}°, ${2 * pac}°의 합의 절반으로 구한다.`,
        error: `원 안에 있는 X를 원 위의 점으로 보고 ∠AXB를 ${acb}°라고 한다.`,
      },
    ],
  };
}

// ∠ACB, ∠ABC. Neither triangle alone accounts for all the answers. Depending
// on the order and the angles, either triangle can supply a second placement.
const parallelGivens = [
  [12, 60],
  [72, 24],
  [21, 63],
  [63, 12],
  [27, 75],
  [60, 21],
  [15, 60],
  [72, 27],
  [24, 57],
  [63, 18],
  [30, 75],
  [66, 30],
  [15, 63],
  [78, 27],
  [27, 69],
  [66, 18],
  [30, 78],
  [63, 33],
  [36, 60],
  [81, 27],
  [33, 66],
  [57, 30],
  [30, 81],
  [60, 24],
] as const;

function parallelCase(acb: number, abc: number): ReasoningCase {
  const bBeforeP = acb < abc;
  const order = bBeforeP ? "ABPCQ" : "APBQC";
  const clockwise = order.split("").join(", ");
  const lo = Math.min(acb, abc);
  const hi = Math.max(acb, abc);
  const range = `$${lo}<x<${hi}$`;

  // x = ∠APQ = ∠AQP in degrees. For the vertex on A's side of PQ the
  // angle at that vertex is 180−2x. For the vertex across PQ it is 2x.
  const samePair = [(180 - lo) / 3, (180 + lo) / 3];
  const otherPair = [hi / 3, (180 - hi) / 3];
  const candidates = [...otherPair, ...samePair];
  const inside = (x: number) => lo < x && x < hi;
  const kept = candidates.filter(inside);
  const excluded = candidates.filter((x) => !inside(x));
  if (
    hi >= 90 ||
    !candidates.every(Number.isInteger) ||
    !excluded.length ||
    !samePair.some(inside) ||
    !otherPair.some(inside)
  )
    throw new Error(
      "두 삼각형 모두 해에 기여하고 제외할 위치도 있어야 합니다.",
    );
  const exclusions = excluded
    .map((x) => {
      if (x === acb) return `x=${x}이면 P가 B와 겹친다.`;
      if (x === abc) return `x=${x}이면 Q가 C와 겹친다.`;
      return x < lo
        ? `x=${x}이면 B와 C가 모두 A를 지나지 않는 호 PQ 위에 있다.`
        : `x=${x}이면 B와 C가 모두 호 QAP 위에 있다.`;
    })
    .join(" ");
  const angle = bBeforeP ? `${180 - abc}−x` : `${abc}+x`;
  const answer = kept
    .map((x) => (bBeforeP ? 180 - abc - x : abc + x))
    .sort((a, b) => a - b)
    .map((n) => `${n}°`)
    .join(", ");
  // Each pair of arcs is named clockwise, in the order of the two angles.
  const [same, shortAngle, longAngle, sameArcs] = bBeforeP
    ? ["B", "BQP", "BPQ", "BP, QAB"]
    : ["C", "CPQ", "CQP", "QC, CAP"];
  const [opposite, firstAngle, secondAngle, otherArcs] = bBeforeP
    ? ["C", "CPQ", "CQP", "CQ, PC"]
    : ["B", "BQP", "BPQ", "PB, BQ"];

  return {
    parameters: { acb, abc },
    branch: `${order.toLowerCase()}-${samePair.filter(inside).length}-${otherPair.filter(inside).length}`,
    content:
      "한 원 위에 서로 다른 다섯 점 A, B, C, P, Q가 있다. A에서 출발하여 원을 시계 방향으로 한 바퀴 돌면 B를 C보다 먼저, P를 Q보다 먼저 만난다. " +
      `∠ACB=${acb}°, ∠ABC=${abc}°이다. 현 PQ는 점 A에서의 접선과 평행하고 현 BC와 원 안에서 만난다. ` +
      "두 삼각형 BPQ, CPQ 중 적어도 하나가 이등변삼각형일 때, ∠PBC의 크기로 가능한 값을 모두 구하고 그 값들만 가능한 이유를 설명하시오.",
    answer,
    steps: [
      "원의 중심을 O라 하자. OA는 A에서의 접선에 수직이므로 PQ에도 수직이다. 직선 OA가 현 PQ의 수직이등분선이므로 AP=AQ이다. " +
        "∠APQ=∠AQP=x°라 두면 $0<x<90$이다.",
      `호는 첫 점에서 끝 점까지 시계 방향으로 읽자. 호 AP, QA의 중심각은 각각 2x°이고 호 AB, CA의 중심각은 차례로 ${2 * acb}°, ${2 * abc}°이다. ` +
        `두 현이 원 안에서 만나려면 B, C 중 한 점만 호 QAP 위에 있어야 한다. 따라서 ${range}이고 시계 방향 순서는 ${clockwise}이다.`,
      `점 ${same}는 A와 현 PQ의 같은 쪽에 있으므로 ∠P${same}Q=∠PAQ=(180−2x)°이다. ` +
        `호 ${sameArcs}를 보면 ∠${shortAngle}=(x−${lo})°, ∠${longAngle}=(x+${lo})°로 두 각이 다르다. ` +
        `삼각형 ${same}PQ가 이등변삼각형이려면 $180-2x=x\\pm${lo}$, 즉 x=${samePair.join(" 또는 x=")}이어야 한다.`,
      `점 ${opposite}는 A와 현 PQ의 반대쪽에 있으므로 ∠P${opposite}Q=180°−∠PAQ=2x°이다. ` +
        `호 ${otherArcs}를 보면 ∠${firstAngle}=(${hi}−x)°, ∠${secondAngle}=(${180 - hi}−x)°로 두 각이 다르다. ` +
        `삼각형 ${opposite}PQ가 이등변삼각형이려면 $2x=${hi}-x$ 또는 $2x=${180 - hi}-x$이므로 x=${otherPair.join(" 또는 x=")}이다.`,
      `${exclusions} 따라서 x의 값은 ${kept.join(", ")}만 남는다. ` +
        "각 값에 대해 A에서 시계 방향과 반시계 방향으로 각각 중심각 2x°만큼 떨어진 곳에 P, Q를 잡으면 PQ는 접선과 평행하고 BC와 원 안에서 만난다. 위의 등식에 따라 두 삼각형 중 하나가 이등변삼각형이 된다.",
      `B와 Q는 현 PC의 같은 쪽에 있으므로 ∠PBC=∠PQC=(${angle})°이다. 남은 값을 대입하면 가능한 크기는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `접선과 평행한 현의 대칭성을 밝혀 ∠APQ=∠AQP=x°로 두고 호 AB, CA에 대응하는 중심각 ${2 * acb}°, ${2 * abc}°를 구한다.`,
        partial: "접점으로 가는 반지름을 그어 AP=AQ를 증명한다.",
        alternative: `접선과 현 AP가 이루는 각을 ∠AQP로 옮기고 평행선의 성질로 ∠APQ와 같음을 보인 뒤 주어진 두 원주각을 이용한다.`,
        error: `호 AB의 중심각을 원주각과 같은 ${acb}°로 놓는다.`,
      },
      {
        full: `현의 끝점이 번갈아 놓여야 하므로 순서는 ${clockwise}이고 x의 범위는 ${range}임을 밝힌다.`,
        partial: `시계 방향 순서가 ${clockwise}임을 찾되 x의 범위를 설명하지 않는다.`,
        alternative: `현 BC가 나눈 두 호에 P, Q가 하나씩 놓이는 조건을 이용해 ${range}임을 보인다.`,
        error:
          "교점이 원 안에 있는데도 B와 C가 현 PQ의 같은 쪽에 있을 수 있다고 본다.",
      },
      {
        full: `∠P${same}Q=(180−2x)°를 서로 다른 두 각 (x±${lo})°와 비교해 x의 후보가 ${samePair.join(", ")}임을 밝힌다.`,
        partial: `∠P${same}Q=(180−2x)°임을 보이고 같은 두 각을 한 쌍만 검토한다.`,
        alternative: `현 ${same}P, ${same}Q의 길이가 다름을 보이고 각각 PQ와 길이가 같아지는 호를 찾는다.`,
        error: `${same}가 A와 같은 쪽인데 ∠P${same}Q=2x°라고 본다.`,
      },
      {
        full: `삼각형 ${opposite}PQ의 세 각 2x°, (${hi}−x)°, (${180 - hi}−x)°를 비교해 x의 후보가 ${otherPair.join(", ")}임을 밝힌다.`,
        partial: `∠P${opposite}Q=2x°임을 보이고 이등변삼각형이 되는 한 경우만 찾는다.`,
        alternative: `현 ${opposite}P와 ${opposite}Q의 길이가 같을 수 없음을 보이고 각각 PQ와 길이가 같아지는 위치를 찾는다.`,
        error: `∠P${opposite}Q와 ∠PAQ가 서로 보각임을 놓치고 두 각이 같다고 한다.`,
      },
      {
        full: `x가 ${excluded.join(", ")}인 경우를 제외하고 ${kept.join(", ")}에서 실제 배치가 성립함을 확인한 뒤 ∠PBC=(${angle})°를 적용한다.`,
        partial: `${range}에 맞는 ${kept.length}개 후보를 남기되 실제 배치가 성립하는지 확인하지 않는다.`,
        alternative: `중심각이 ${kept.map((x) => 2 * x + "°").join(", ")}인 호 AP를 각각 잡고 B를 포함하지 않는 호 PC의 중심각을 이등분한다.`,
        error: `교차 조건에 어긋나는 배치를 허용한다. ${exclusions}`,
      },
    ],
  };
}

export const circleFamilies: readonly ReasoningFamily[] = [
  {
    id: "reasoning-m3-circle-perpendicular-feet",
    geometryPoints: "ABPCDEXTMN",
    grade: "중3",
    section: "원주각의 활용",
    title: "두 수선의 발과 교차하는 현의 각",
    difficulty: "심화중",
    insight:
      "수선의 발이 만드는 원과 원래 원을 연결하고, 두 직선의 예각에서 생긴 두 후보 중 원 위의 순서에 어긋나는 쪽을 가려야 한다.",
    cases: feetGivens.map(([abc, acb, acute]) => feetCase(abc, acb, acute)),
    solve: solveFeet,
  },
  {
    id: "reasoning-m3-circle-parallel-chord",
    geometryPoints: "ABCPQO",
    grade: "중3",
    section: "원주각의 활용",
    title: "접선과 평행한 현으로 만든 두 삼각형",
    difficulty: "심화상",
    insight:
      "평행과 교차 조건으로 두 꼭짓점이 보는 호를 구별하고, 어느 두 각이 같은지 빠짐없이 나누어 가능한 현을 직접 구성해야 한다.",
    cases: parallelGivens.map(([acb, abc]) => parallelCase(acb, abc)),
    solve: solveParallel,
  },
];
