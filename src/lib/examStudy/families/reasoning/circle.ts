import type { ReasoningCase, ReasoningFamily } from "./types";
import { solveFeet, solveParallel } from "./circle/solve";
import { feetDrawing, verifyFeetDrawing } from "./circle/drawing";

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
    figureSpec: feetDrawing(abc, acb, acute),
    branch: x === small ? "e-past-c" : "d-past-b",
    content:
      "한 원 위에 서로 다른 네 점 A, B, P, C가 시계 방향으로 이 순서로 놓여 있다. " +
      `∠ABC=${abc}°, ∠ACB=${acb}°이다. P에서 직선 AB, AC에 내린 수선의 발을 각각 D, E라 하고, 두 직선 AP, BC의 교점을 X라 하자. ` +
      `두 직선 DE, BC가 이루는 예각이 ${acute}°일 때, ∠AXB의 크기를 구하고 그 값이 하나로 정해지는 이유를 설명하시오.`,
    answer,
    steps: [
      `사각형 ABPC의 두 대각선은 두 현 AP, BC이다. 네 점이 원 위에 A, B, P, C의 순서로 놓였으므로 두 현은 원 안에서 만난다. 따라서 X는 두 선분 AP, BC의 양 끝점 사이에 있다.`,
      `∠ABP=x°로 놓는다. 반직선 BC는 ∠ABP의 내부를 지나므로 ∠ABP=∠ABC+∠CBP이다. 따라서 $x>${abc}$이고 ∠PBC=$(x-${abc})^\\circ$이다.`,
      `같은 이유로 ∠ACP>∠ACB이다. 원에 내접하는 사각형 ABPC의 두 대각의 합은 180°이므로 ∠ACP=$(180-x)^\\circ$이다. 따라서 $180-x>${acb}$에서 $x<${upper}$를 얻는다. 두 조건을 합치면 ${range}이다.`,
      `삼각형 ABC에서 ∠BAC=180°−${abc}°−${acb}°=${bac}°이다. 선분 AX가 이 예각 안에 있으므로 ∠BAP와 ∠PAC는 모두 예각이다. 따라서 수선의 발 D, E는 각각 A에서 B, C로 향하는 반직선 위에 있다. 다만 D가 B를 지나거나 E가 C를 지나는 위치도 가능하다.`,
      `수선을 내렸으므로 ∠ADP=∠AEP=90°이다. 두 직각삼각형 ADP, AEP는 빗변 AP가 같다. 직각삼각형의 빗변의 중점은 세 꼭짓점에서 같은 거리에 있으므로 D와 E는 모두 선분 AP를 지름으로 하는 원 위에 있다.`,
      `원래의 원에서 ∠PAC와 ∠PBC는 같은 호 PC에 대한 원주각이다. 따라서 ∠PAC=∠PBC=$(x-${abc})^\\circ$이다. E가 반직선 AC 위에 있으므로 ∠PAE도 이와 같다.`,
      `새로 찾은 원에서는 D와 P가 직선 AE의 같은 쪽에 있으므로 같은 호 AE에 대한 원주각 ∠ADE와 ∠APE가 같다. 직각삼각형 APE의 두 예각을 더하면 90°이므로 ∠ADE=90°−∠PAE이다. 이 값은 $90^\\circ-(x-${abc})^\\circ=(${90 + abc}-x)^\\circ$이다.`,
      `점 D에서 반직선 BC와 방향이 같은 반직선 DT를 그린다. 반직선 DA는 반직선 BA와 방향이 같으므로 ∠ADT=∠ABC=${abc}°이다. E와 T는 모두 직선 AB에서 C가 있는 쪽에 있다.`,
      `반직선 DE와 DT는 같은 반직선 DA를 기준으로 같은 쪽에서 각각 예각을 이룬다. 따라서 두 직선 DE, BC 사이의 예각은 ∠ADE와 ∠ADT 중 큰 각에서 작은 각을 뺀 값이다.`,
      `∠ADE가 더 크면 $(${90 + abc}-x)-${abc}=${acute}$이다. 정리하면 $90-x=${acute}$이므로 $x=90-${acute}=${small}$이다. 반대로 ∠ADT가 더 크면 $${abc}-(${90 + abc}-x)=${acute}$이다. 이때 $x-90=${acute}$이므로 $x=90+${acute}=${large}$이다.`,
      `이 중 $x=${rejected}$이면 ${reason}. 처음에 구한 범위 ${range}에 맞는 값은 $x=${x}$뿐이다. 이때 ∠PAC=∠PBC=${x}°−${abc}°=${pac}°이다.`,
      `이 값에 맞는 점 P가 실제로 존재하는지도 확인한다. A를 지나지 않는 호 BC에 대한 중심각은 ∠BAC의 두 배인 ${2 * bac}°이다. 이 호를 따라 C에서 B 쪽으로 중심각 ${2 * pac}°만큼 이동하면 $0<${2 * pac}<${2 * bac}$이므로 B와 C 사이의 점 P를 얻는다.`,
      `이렇게 잡은 P에 대하여 ∠PBC=$${2 * pac}^\\circ\\div 2=${pac}^\\circ$이고 ∠ABP=${abc}°+${pac}°=${x}°이다. 따라서 ∠ADE=${90 + abc}°−${x}°=${90 + abc - x}°이고, ∠ADT와의 차는 ${Math.max(90 + abc - x, abc)}°−${Math.min(90 + abc - x, abc)}°=${acute}°로 주어진 조건과 같다.`,
      `마지막으로 X가 B와 C 사이에 있으므로 ∠AXB는 삼각형 AXC에서 변 CX를 X 쪽으로 연장해 얻은 외각이다. ∠XAC=∠PAC이고 ∠ACX=∠ACB이므로 ∠AXB=∠XAC+∠ACX이다. 따라서 구하는 각은 ${pac}°+${acb}°=${answer}이다.`,
    ],
    methods: [
      {
        full: `지름이 AP인 원과 ∠PAC=∠PBC를 이용해 ∠ADE=(${90 + abc}−x)°를 얻는다. 여기서 ∠ABP=x°이다.`,
        partial: "두 수선의 발 D, E가 지름이 AP인 원 위에 있음을 보인다.",
        alternative: `P를 두 직선 AB, AC에 대하여 각각 대칭시킨 점을 M, N이라 하고, 두 직선 DE, MN이 평행하다는 사실과 ∠AMN=${90 - bac}°를 이용해 ∠ADE를 구한다.`,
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
      `원의 중심을 O라 한다. 반지름 OA는 점 A에서의 접선에 수직이다. 현 PQ가 이 접선과 평행하므로 직선 OA는 현 PQ에도 수직이다. 원의 중심을 지나는 이 직선이 현 PQ를 수직이등분하므로 그 위에 있는 A에서 P와 Q까지의 거리는 같다.`,
      `따라서 AP=AQ이므로 ∠APQ=∠AQP=x°라 둘 수 있다. 삼각형 APQ의 내각의 합에서 ∠PAQ=(180−2x)°이다. 세 각이 모두 양수이므로 $0<x<90$이다.`,
      `호는 첫 점에서 끝 점까지 시계 방향으로 읽는다. 중심각은 그 호를 따라 잰 각이므로 반원보다 긴 호에서는 180°보다 크다. 원주각 ∠AQP가 보는 호 AP와 ∠APQ가 보는 호 QA의 중심각은 각각 2x°이다. 마찬가지로 ∠ACB가 보는 호 AB의 중심각은 $${acb}^\\circ\\times 2=${2 * acb}^\\circ$이고, ∠ABC가 보는 호 CA의 중심각은 $${abc}^\\circ\\times 2=${2 * abc}^\\circ$이다.`,
      `두 현 PQ와 BC가 원 안에서 만나려면 직선 PQ를 사이에 두고 B와 C가 서로 반대쪽에 있어야 한다. 따라서 A가 있는 호 QAP에는 B와 C 중 꼭 한 점이 있어야 한다. 끝점이 겹치면 안 되므로 B가 P에 놓이거나 C가 Q에 놓이는 경우도 제외한다.`,
      `A에서 시계 방향으로 P까지 가는 동안 B를 만나려면 호 AB가 호 AP보다 짧아야 하므로 $${2 * acb}<2x$, 즉 $${acb}<x$이어야 한다. A에서 반시계 방향으로 Q까지 가는 동안 C를 만나려면 같은 방법으로 $${2 * abc}<2x$, 즉 $${abc}<x$이어야 한다. 각 호의 중심각은 모두 180°보다 작아 반대 방향의 호로 넘어가지 않는다.`,
      `두 부등식 중 하나만 성립하고 등호가 허용되지 않으므로 ${range}이다. 따라서 시계 방향으로 만나는 순서는 ${clockwise}이다. 이제 ${same}와 A는 현 PQ의 같은 쪽에 있고 ${opposite}와 A는 서로 반대쪽에 있다.`,
      `먼저 삼각형 ${same}PQ의 세 각을 구한다. 점 ${same}와 A에서 같은 호 PQ를 보므로 ∠P${same}Q=∠PAQ=(180−2x)°이다. 나머지 두 각을 구하려면 각이 보는 호의 중심각을 각각 구하면 된다.`,
      `호 ${sameArcs.split(", ")[0]}의 중심각은 $2x^\\circ-${2 * lo}^\\circ$이고, A를 거치는 호 ${sameArcs.split(", ")[1]}의 중심각은 $2x^\\circ+${2 * lo}^\\circ$이다. 각 중심각의 절반이 원주각이므로 호 ${sameArcs}를 보면 ∠${shortAngle}=(x−${lo})°, ∠${longAngle}=(x+${lo})°이다.`,
      `두 각은 $${2 * lo}^\\circ$만큼 차이가 나므로 서로 같지 않다. 따라서 이등변삼각형이 되려면 ∠P${same}Q가 나머지 두 각 중 하나와 같아야 한다. $180-2x=x+${lo}$이면 $3x=180-${lo}=${180 - lo}$에서 $x=${samePair[0]}$이다. $180-2x=x-${lo}$이면 $3x=180+${lo}=${180 + lo}$에서 $x=${samePair[1]}$이다.`,
      `다음은 삼각형 ${opposite}PQ이다. 점 ${opposite}와 A는 현 PQ의 반대쪽에 있으므로 두 원주각 ∠P${opposite}Q와 ∠PAQ의 합은 180°이다. 따라서 ∠P${opposite}Q=$180^\\circ-(180-2x)^\\circ=2x^\\circ$이다.`,
      `호 ${otherArcs.split(", ")[0]}의 중심각은 $${2 * hi}^\\circ-2x^\\circ$이다. A가 없는 호 PQ 전체의 중심각은 한 바퀴에서 두 호 AP, QA의 중심각을 뺀 $360^\\circ-4x^\\circ$이다. 여기서 방금 구한 각을 빼면 호 ${otherArcs.split(", ")[1]}의 중심각은 $(360-4x)-(${2 * hi}-2x)=${360 - 2 * hi}-2x$에 해당하는 각이다.`,
      `두 중심각을 각각 이등분한다. 호 ${otherArcs}를 보면 ∠${firstAngle}=(${hi}−x)°, ∠${secondAngle}=(${180 - hi}−x)°이다. $${hi}\\ne ${180 - hi}$이므로 이 두 각도 서로 다르다.`,
      `따라서 ∠P${opposite}Q가 그중 한 각과 같아야 한다. $2x=${hi}-x$이면 $3x=${hi}$에서 $x=${otherPair[0]}$이고, $2x=${180 - hi}-x$이면 $3x=${180 - hi}$에서 $x=${otherPair[1]}$이다.`,
      `두 삼각형 중 적어도 하나가 이등변삼각형이면 되므로 두 곳에서 나온 후보를 모두 모은다. 그 값은 ${[...candidates].sort((a, b) => a - b).join(", ")}이다. 이 중 범위 ${range}에 들지 않는 값을 살핀다. ${exclusions} 따라서 남는 값은 ${kept.join(", ")}이다.`,
      `거꾸로 남은 값마다 A에서 시계 방향과 반시계 방향으로 각각 중심각 2x°만큼 떨어진 점을 P, Q로 잡는다. 두 점은 직선 OA에 대하여 대칭이므로 현 PQ는 접선과 평행하다. 또한 앞에서 얻은 범위 ${range}에 들기 때문에 두 현은 원 안에서 만난다. 각 값이 위의 등식 중 하나를 만족하므로 이등변삼각형 조건도 성립한다.`,
      `앞에서 정한 순서에 따르면 B와 Q는 현 PC의 같은 쪽에 있다. 따라서 같은 호 PC에 대한 원주각 ∠PBC와 ∠PQC가 같다. ∠PQC는 앞에서 구한 ∠CQP와 같은 각이므로 ∠PBC=(${angle})°이다.`,
      `${kept.map((v) => (bBeforeP ? `$x=${v}$일 때 $${180 - abc}^\\circ-${v}^\\circ=${180 - abc - v}^\\circ$` : `$x=${v}$일 때 $${abc}^\\circ+${v}^\\circ=${abc + v}^\\circ$`)).join(", ")}이다. 그러므로 가능한 각의 크기를 작은 것부터 쓰면 ${answer}이다.`,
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
    solve(content, figure) {
      if (figure !== undefined && !verifyFeetDrawing(content, figure))
        throw new Error("수선의 발 그림이 주어진 조건에 맞지 않습니다.");
      return solveFeet(content);
    },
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
