import { stableStringify } from "../../identity";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, line, ray, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "원의 접선";
const tex = String.raw;
const [A, B, C, O, P, T] = [..."ABCOPT"].map(roman);
const [ot, tp, op, pa, pb, bc, pc] = [
  "OT",
  "TP",
  "OP",
  "PA",
  "PB",
  "BC",
  "PC",
].map(segment);
const ptLine = line("PT");
const pbRay = ray("PB");
const otp = angle("OTP");

function dot(x: number, y: number) {
  return { x, y, dot: true };
}

function label(text: string, position = "auto") {
  return { text, position };
}

function lineTestFigure(
  radius: number,
  fromContact: number,
  fromCenter: number,
) {
  const x = (fromCenter ** 2 + radius ** 2 - fromContact ** 2) / (2 * radius);
  const y = Math.sqrt(fromCenter ** 2 - x ** 2);
  const diagramScale = Math.ceil(70 / radius);
  return {
    version: 2,
    style: { font_size: 15, padding: 16 },
    points: {
      O: dot(0, 0),
      T: dot(diagramScale * radius, 0),
      P: dot(diagramScale * x, -diagramScale * y),
    },
    circles: { disk: { center: "O", radius: diagramScale * radius } },
    segments: { OT: ["O", "T"], TP: ["T", "P"], OP: ["O", "P"] },
    labels: { O: label("O", "SW"), T: label("T", "E"), P: label("P", "N") },
  };
}

function lineTestPrompt(
  radius: number,
  fromContact: number,
  fromCenter: number,
) {
  return tex`중심이 $${O}$인 원 위에 점 $${T}$가 있고, 원 밖에 점 $${P}$가 있다. $${ot}=${radius}$, $${tp}=${fromContact}$, $${op}=${fromCenter}$이다. 세 길이를 이용하여 직선 $${ptLine}$가 점 $${T}$에서 이 원에 접하는지 이유를 써서 판정하시오.`;
}

function lineTestAnswer(tangent: boolean) {
  return tangent
    ? tex`직선 $${ptLine}$는 점 $${T}$에서 이 원에 접한다.`
    : tex`직선 $${ptLine}$는 점 $${T}$에서 이 원에 접하지 않는다.`;
}

function lineTestValues(content: string) {
  const [radius, fromContact, fromCenter] = printedLengths(content);
  requireCondition(
    radius !== undefined &&
      fromContact !== undefined &&
      fromCenter !== undefined &&
      radius > 0 &&
      fromContact > 0 &&
      fromCenter > radius &&
      Math.abs(radius - fromContact) < fromCenter &&
      fromCenter < radius + fromContact &&
      content === lineTestPrompt(radius, fromContact, fromCenter),
  );
  return { radius, fromContact, fromCenter };
}

function printedLengths(content: string) {
  return [...content.matchAll(/=(\d+)\$/g)].map(([, value]) => Number(value));
}

const rightTriangles = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
] as const;
// For each non-right triangle the two distances to P come from integer
// right triangles of the same height, so all three plotted points are exact.
const obliqueTriangles = [
  [14, 13, 15],
  [17, 25, 26],
  [17, 26, 25],
  [25, 25, 30],
] as const;

const recoverPerpendicularity: ReasoningFamily = {
  id: "reasoning-m3-basic-tangent-test-three-lengths",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "OPT",
  title: "세 길이로 직선이 원에 접하는지 판정하기",
  insight:
    "반지름이 직선에 수직이라는 조건을 세 변의 제곱으로 확인해 접선인지 판정한다.",
  cases: [rightTriangles, obliqueTriangles].flatMap((triples, group) =>
    triples.flatMap(([r, t, h]) =>
      range(1, 4).map((scale) => {
        const [radius, fromContact, fromCenter] = [
          r * scale,
          t * scale,
          h * scale,
        ] as const;
        const tangent = group === 0;
        const legSquares = radius ** 2 + fromContact ** 2;
        const centerSquare = fromCenter ** 2;
        const answer = lineTestAnswer(tangent);
        return {
          parameters: { radius, fromContact, fromCenter },
          branch: tangent
            ? "제곱 관계가 성립하여 접함"
            : "제곱 관계가 성립하지 않아 접하지 않음",
          content: lineTestPrompt(radius, fromContact, fromCenter),
          figureSpec: lineTestFigure(radius, fromContact, fromCenter),
          ...response(
            answer,
            tex`점 $${T}$는 원 위에 있으므로 $${ot}$는 반지름이다. 접선이라면 점 $${T}$에서 이 반지름과 직선이 수직이다.`,
            mark(
              tex`점 $${T}$에서 직각이라면 마주 보는 변 $${op}$가 빗변이다. 주어진 길이에서 $${radius}^2+${fromContact}^2=${legSquares}$이고 $${fromCenter}^2=${centerSquare}$이다.`,
              "직각이라면 빗변이 되는 변을 찾았거나 비교할 두 값을 바르게 계산했다.",
              "세 변의 제곱을 구해 가장 긴 변이 직각의 맞은편인지 확인해도 된다.",
              "직각의 맞은편이 아닌 선분을 빗변으로 삼았다.",
            ),
            tex`이 두 값을 비교하여 직선 $${ptLine}$와 반지름 $${ot}$가 이루는 각이 직각인지 확인한다.`,
            mark(
              tangent
                ? tex`두 값이 같으므로 피타고라스 정리의 역에 따라 $${otp}=90^\circ$이다. 원 위의 점 $${T}$에서 반지름 $${ot}$에 수직인 직선은 그 점에서 원에 접한다.`
                : tex`두 값이 다르므로 점 $${T}$에서 직각이라면 성립해야 하는 피타고라스 정리의 등식이 성립하지 않는다. 따라서 $${otp}\ne90^\circ$이고 반지름 $${ot}$에 수직이 아니므로 그 점에서 원에 접하지 않는다.`,
              "피타고라스 정리로 직각 여부를 바르게 판정했다.",
              "접선이라고 가정한 뒤 피타고라스 정리에 맞는지 확인해도 된다.",
              "직선이 원 위의 점을 지난다는 사실만으로 접선이라 했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const { radius, fromContact, fromCenter } = lineTestValues(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(lineTestFigure(radius, fromContact, fromCenter)),
    );
    return lineTestAnswer(fromCenter ** 2 - fromContact ** 2 === radius ** 2);
  },
  methodEvidence(content) {
    const { radius, fromContact, fromCenter } = lineTestValues(content);
    return [
      [
        op,
        tex`${radius}^2+${fromContact}^2=${radius ** 2 + fromContact ** 2}`,
        tex`${fromCenter}^2=${fromCenter ** 2}`,
      ],
      [otp, "피타고라스 정리", "수직"],
    ];
  },
};

function candidateFigure(length: number, near: number, gap: number) {
  // The sight triangle uses a scaled 3–4–5 triangle. Both marked points
  // lie on the reflected tangent ray, at distances 10·near and 10·(near+gap).
  const exteriorX = (25 * length) / 2;
  return {
    version: 2,
    style: { font_size: 16, padding: 16, segment_width: 2 },
    points: {
      O: dot(0, 0),
      A: dot((9 * length) / 2, -6 * length),
      P: dot(exteriorX, 0),
      B: dot(exteriorX - 8 * near, 6 * near),
      C: dot(exteriorX - 8 * (near + gap), 6 * (near + gap)),
    },
    circles: { disk: { center: "O", radius: (15 * length) / 2 } },
    segments: { PA: ["P", "A"], PC: ["P", "C"] },
    labels: {
      O: label("O", "W"),
      P: label("P", "E"),
      A: label("A", "N"),
      B: label("B", "SE"),
      C: label("C", "SE"),
    },
  };
}

function candidatePrompt(length: number, near: number, gap: number) {
  return tex`원 밖의 점 $${P}$에서 중심이 $${O}$인 원에 두 접선을 그었다. 한 접선의 접점은 $${A}$이다. 다른 접선 위에 점 $${P}$, $${B}$, $${C}$가 이 순서로 있고, 이 접선의 접점은 반직선 $${pbRay}$ 위에 있다. $${pa}=${length}$, $${pb}=${near}$, $${bc}=${gap}$일 때 두 후보까지의 거리를 비교하여 $${B}$, $${C}$ 중 접점인 점이 있는지 설명하고, 있다면 그 점을 쓰시오.`;
}

function candidateAnswer(contact: string | null) {
  return contact
    ? tex`다른 접선의 접점은 $${contact}$이다.`
    : tex`$${B}$와 $${C}$는 모두 다른 접선의 접점이 아니다.`;
}

function candidateValues(content: string) {
  const [length, near, gap] = printedLengths(content);
  requireCondition(
    length !== undefined &&
      near !== undefined &&
      gap !== undefined &&
      length > 0 &&
      near > 0 &&
      gap > 0 &&
      content === candidatePrompt(length, near, gap),
  );
  return { length, near, gap };
}

const locateSecondContact: ReasoningFamily = {
  id: "reasoning-m3-basic-tangent-locate-second-contact",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCOP",
  title: "두 후보 중 다른 접선의 접점 찾기",
  insight:
    "같은 바깥 점에서 잰 접선 길이를 기준으로 삼아, 일직선에 놓인 두 후보까지의 거리를 각각 따져 실제 접점을 찾는다.",
  cases: range(8, 19).flatMap((length) =>
    [B, C, null].map((contact) => {
      const offset = Math.floor(length / 3);
      const gap = contact === null ? 2 * offset : offset;
      const near = contact === B ? length : length - offset;
      const far = near + gap;
      const comparison =
        contact === null
          ? tex`두 값이 모두 $${length}$와 다르므로 두 점 모두 점 $${P}$에서 $${length}$만큼 떨어져 있지 않다.`
          : tex`점 $${contact}$만 점 $${P}$에서 $${length}$만큼 떨어져 있다.`;
      const answer = candidateAnswer(contact);
      return {
        parameters: { length, near, gap },
        branch:
          contact === B
            ? "가까운 후보가 접점"
            : contact === C
              ? "먼 후보가 접점"
              : "두 후보 사이에 접점이 있음",
        content: candidatePrompt(length, near, gap),
        figureSpec: candidateFigure(length, near, gap),
        ...response(
          answer,
          tex`접선의 길이는 원 밖의 점에서 그 접선의 접점까지 잰 거리이다.`,
          mark(
            tex`같은 원 밖의 점 $${P}$에서 그은 두 접선의 길이는 서로 같다. 첫 접점 $${A}$까지의 거리가 $${pa}=${length}$이므로 다른 접점도 점 $${P}$에서 $${length}$만큼 떨어져 있다.`,
            "한 점에서 같은 원에 그은 두 접선의 길이가 같다는 성질을 밝혔다.",
            "공통 빗변과 두 반지름을 이용해 두 직각삼각형의 합동을 설명해도 된다.",
            "접점 사이의 거리를 접선의 길이로 보았다.",
          ),
          tex`반직선 $${pbRay}$ 위에서 점 $${P}$로부터 그 거리만큼 떨어진 점은 하나뿐이며 그 점이 접점이다.`,
          mark(
            tex`점 $${B}$는 $${P}$와 $${C}$ 사이에 있으므로 $${pc}=${pb}+${bc}=${near}+${gap}=${far}$이다. $${pb}=${near}$, $${pc}=${far}$를 비교한다. ${comparison}`,
            "두 점까지의 거리 중 식으로 구해야 하는 거리를 바르게 구했다.",
            "두 후보에 필요한 접선 길이를 각각 대입해도 된다.",
            "점 P에서 잰 거리에 선분 BC 대신 다른 선분 길이를 더했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { length, near, gap } = candidateValues(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(candidateFigure(length, near, gap)),
    );
    const remaining = length - near;
    return candidateAnswer(remaining === 0 ? B : remaining === gap ? C : null);
  },
  methodEvidence(content) {
    const { length, near, gap } = candidateValues(content);
    return [
      ["두 접선의 길이는 서로 같다", tex`${pa}=${length}`],
      [tex`${pc}=${pb}+${bc}=${near}+${gap}=${near + gap}`, tex`${pb}=${near}`],
    ];
  },
};

export const m3BasicCircleTangent = [
  recoverPerpendicularity,
  locateSecondContact,
];
