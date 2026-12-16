import { stableStringify } from "../../identity";
import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "삼각비의 값";
const tex = String.raw;
const [ab, ac, ao, bc, bd, bo] = ["AB", "AC", "AO", "BC", "BD", "BO"].map(
  segment,
);
const O = roman("O");
const ABC = roman("ABC");
const ABCD = roman("ABCD");
const DAB = angle("DAB");
const BAO = angle("BAO");
const ACB = angle("ACB");
const BAC = angle("BAC");
const deg = (n: number) => tex`${n}^{\circ}`;
const root = (n: number, radicand: number) => tex`${n}\sqrt{${radicand}}`;
const style = { padding: 16, font_size: 19 };

function diagonalFigure(acute: boolean) {
  // A schematic rhombus: the diagonals really bisect each other at a
  // right angle, while the acute/obtuse vertex and longer axis are preserved.
  const [w, h] = acute ? [118, 68] : [68, 118];
  return {
    version: 2,
    style,
    points: { A: [-w, 0], B: [0, -h], C: [w, 0], D: [0, h], O: [0, 0] },
    labels: {
      A: { text: "A", dx: -13, dy: 0 },
      B: { text: "B", dx: 0, dy: -13 },
      C: { text: "C", dx: 13, dy: 0 },
      D: { text: "D", dx: 0, dy: 13 },
      O: { text: "O", dx: -15, dy: 15 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      AC: ["A", "C"],
      BD: ["B", "D"],
    },
    angles: {
      rightO: { vertex: "O", points: ["B", "C"], right: true, radius: 12 },
    },
  };
}

function angleFigure(shortOpposite: boolean) {
  const [run, rise] = shortOpposite ? [168, 106] : [106, 168];
  return {
    version: 2,
    style,
    points: { A: [-run, 0], B: [0, -rise], C: [0, 0] },
    labels: {
      A: { text: "A", dx: -13, dy: 10 },
      B: { text: "B", dx: 5, dy: -13 },
      C: { text: "C", dx: 13, dy: 10 },
    },
    segments: { AB: ["A", "B"], BC: ["B", "C"], CA: ["C", "A"] },
    angles: {
      rightC: { vertex: "C", points: ["A", "B"], right: true, radius: 12 },
    },
  };
}

function diagonalAnswer(side: number, acute: boolean) {
  return `$${ac}=${acute ? root(side, 3) : side}$, $${bd}=${acute ? side : root(side, 3)}$이고, $${acute ? ac : bd}$가 더 길다.`;
}

function readDiagonal(content: string) {
  const [side, atA] = read(
    content,
    /^마름모 \$\\mathrm\{ABCD\}\$에서 두 대각선 \$\\overline\{\\mathrm\{AC\}\}\$와 \$\\overline\{\\mathrm\{BD\}\}\$의 교점을 \$\\mathrm\{O\}\$라 한다\. 한 변의 길이는 \$(\d+)\$이고 \$\\angle\s*\\mathrm\{DAB\}=(60|120)\^\{\\circ\}\$이다\. 두 대각선의 길이를 각각 구하고 어떤 대각선이 더 긴지 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  requireCondition(side > 0);
  // In the independent check, view each diagonal as the sum or difference
  // of the adjacent sides. Their scalar product is ±s²/2.
  const doubledProduct = (atA === 60 ? 1 : -1) * side * side;
  const acSquared = 2 * side * side + doubledProduct;
  const bdSquared = 2 * side * side - doubledProduct;
  return { side, acute: acSquared > bdSquared, atA };
}

const rhombusDiagonals: ReasoningFamily = {
  id: "reasoning-m3-lower-trig-values-rhombus-diagonals",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDO",
  title: "마름모의 대각선으로 정해지는 특수각의 변 판정",
  insight:
    "마름모의 대각선이 꼭짓각과 서로의 길이를 나누는 방식을 이용해 직각삼각형의 특수각부터 정하고, 사인·코사인으로 어느 대각선이 긴지 구별한다.",
  cases: range(5, 20).flatMap((side) =>
    [60, 120].map((atA) => {
      const acute = atA === 60;
      const halfAngle = atA / 2;
      const cosine = acute ? tex`\frac{\sqrt{3}}{2}` : tex`\frac{1}{2}`;
      const sine = acute ? tex`\frac{1}{2}` : tex`\frac{\sqrt{3}}{2}`;
      const acLength = acute ? root(side, 3) : String(side);
      const bdLength = acute ? String(side) : root(side, 3);
      return {
        parameters: { side, atA },
        branch: acute ? "AC 쪽이 더 긴 경우" : "BD 쪽이 더 긴 경우",
        figureSpec: diagonalFigure(acute),
        content: tex`마름모 $${ABCD}$에서 두 대각선 $${ac}$와 $${bd}$의 교점을 $${O}$라 한다. 한 변의 길이는 $${side}$이고 $${DAB}=${deg(atA)}$이다. 두 대각선의 길이를 각각 구하고 어떤 대각선이 더 긴지 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
        ...response(
          diagonalAnswer(side, acute),
          tex`마름모의 두 대각선은 서로를 수직이등분하므로 $${roman("AOB")}$는 $${O}$에서 직각인 삼각형이고 빗변은 $${ab}$이다.`,
          mark(
            tex`마름모에서 대각선 $${ac}$는 꼭짓각 $${DAB}$를 이등분한다. 따라서 $${BAO}=${deg(atA)}\div2=${deg(halfAngle)}$이다. 이 각이 기준각이므로 붙은 직각변은 $${ao}$이고 맞은편 직각변은 $${bo}$이다.`,
            tex`$${ac}$가 꼭짓각을 이등분함을 이용해 $${BAO}$를 구했거나 기준각에 붙은 변과 맞은편 변을 바르게 구별했다.`,
            tex`$${roman("ABC")}$와 $${roman("ADC")}$가 세 변의 길이가 각각 같아 합동임을 이용해도 된다.`,
            tex`$${DAB}$ 전체를 작은 직각삼각형의 예각으로 사용했다.`,
          ),
          tex`사인과 코사인의 정의에서 $\frac{${ao}}{${ab}}=\cos${deg(halfAngle)}=${cosine}$이고 $\frac{${bo}}{${ab}}=\sin${deg(halfAngle)}=${sine}$이다.`,
          mark(
            tex`$${O}$는 두 대각선의 중점이므로 $${ac}=2${ao}=2\times${side}\times${cosine}=${acLength}$, $${bd}=2${bo}=2\times${side}\times${sine}=${bdLength}$이다. $\sqrt{3}>1$이므로 $${acute ? ac : bd}$가 더 길다.`,
            "두 대각선이 각각 작은 삼각형의 직각변의 두 배라고 밝혔거나 한 대각선의 길이를 바르게 구했다.",
            tex`두 특수각의 변의 길이의 비 $1:\sqrt{3}:2$를 사용하여 두 직각변을 구해도 된다.`,
            "작은 삼각형의 직각변 길이를 그대로 대각선의 길이로 적었다.",
          ),
          tex`각 대각선의 절반인 $${ao}$와 $${bo}$의 길이를 제곱해서 더하면 $\frac{${side}^2}{4}+\frac{3\times${side}^2}{4}=${side}^2$이므로, 주어진 빗변 길이와도 일치한다.`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { side, acute } = readDiagonal(content);
    requireCondition(
      stableStringify(figure) === stableStringify(diagonalFigure(acute)),
    );
    return diagonalAnswer(side, acute);
  },
  methodEvidence(content) {
    const { side, atA, acute } = readDiagonal(content);
    return [
      [`=${deg(atA / 2)}$`],
      [
        `=${acute ? root(side, 3) : side}$`,
        `=${acute ? side : root(side, 3)}$`,
      ],
    ];
  },
};

const tangent = (shortOpposite: boolean) =>
  shortOpposite ? tex`\frac{\sqrt{3}}{3}` : tex`\sqrt{3}`;
const angleAnswer = (shortOpposite: boolean) =>
  `$${BAC}=${deg(shortOpposite ? 30 : 60)}$, $\\tan${BAC}=${tangent(shortOpposite)}$`;

function readArea(content: string) {
  const [h, areaScale, relation] = read(
    content,
    /^직각삼각형 \$\\mathrm\{ABC\}\$에서 \$\\angle\s*\\mathrm\{ACB\}=90\^\{\\circ\}\$이고 빗변의 길이는 \$(\d+)\$이다\. \$\\angle\s*\\mathrm\{BAC\}\$의 크기는 \$30\^\{\\circ\}\$, \$45\^\{\\circ\}\$, \$60\^\{\\circ\}\$ 중 하나이다\. 삼각형의 넓이는 \$(\d+)\\sqrt\{3\}\$이고 \$\\overline\{\\mathrm\{BC\}\}(>|<)\\overline\{\\mathrm\{AC\}\}\$이다\. \$\\angle\s*\\mathrm\{BAC\}\$의 크기와 \$\\tan\s*\\angle\s*\\mathrm\{BAC\}\$의 값을 구하시오\. 넓이는 같아도 어느 각을 골라야 하는지 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  );
  const [hypotenuse, coefficient] = [Number(h), Number(areaScale)];
  // Compare squared candidate areas to avoid relying on the authored
  // area coefficient or taking square roots around an equality boundary.
  const squaredArea = 3 * coefficient * coefficient;
  requireCondition(
    hypotenuse > 0 &&
      coefficient > 0 &&
      64 * squaredArea === 3 * hypotenuse ** 4,
  );
  requireCondition(16 * squaredArea !== hypotenuse ** 4);
  return { shortOpposite: relation === "<", coefficient };
}

const angleFromArea: ReasoningFamily = {
  id: "reasoning-m3-lower-trig-values-area-angle",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABC",
  title: "직각삼각형의 넓이와 직각변의 순서로 특수각 고르기",
  insight: tex`빗변이 정해진 특수각 후보의 넓이를 비교한다. $30^{\circ}$와 $60^{\circ}$는 두 변의 역할이 바뀌어 넓이가 같으므로, 두 직각변의 대소로 기준각을 가린다.`,
  cases: range(1, 16).flatMap((i) =>
    [true, false].map((shortOpposite) => {
      const unit = 2 * i;
      const h = 2 * unit;
      const square = unit * unit;
      const coefficient = square / 2;
      const goal = shortOpposite ? 30 : 60;
      const area = root(coefficient, 3);
      const shortLeg = shortOpposite ? bc : ac;
      const longLeg = shortOpposite ? ac : bc;
      const ratio = shortOpposite
        ? tex`\frac{${unit}}{${root(unit, 3)}}=\frac{1}{\sqrt{3}}=${tangent(true)}`
        : tex`\frac{${root(unit, 3)}}{${unit}}=${tangent(false)}`;
      return {
        parameters: { h, coefficient, shortOpposite },
        branch: shortOpposite ? "맞은편 변이 짧은 배치" : "맞은편 변이 긴 배치",
        figureSpec: angleFigure(shortOpposite),
        content: tex`직각삼각형 $${ABC}$에서 $${ACB}=90^{\circ}$이고 빗변의 길이는 $${h}$이다. $${BAC}$의 크기는 $30^{\circ}$, $45^{\circ}$, $60^{\circ}$ 중 하나이다. 삼각형의 넓이는 $${area}$이고 $${bc}${shortOpposite ? "<" : ">"}${ac}$이다. $${BAC}$의 크기와 $\tan${BAC}$의 값을 구하시오. 넓이는 같아도 어느 각을 골라야 하는지 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
        ...response(
          angleAnswer(shortOpposite),
          tex`빗변은 $${ab}$이고 넓이는 두 직각변 $${ac}$와 $${bc}$의 곱의 절반이다.`,
          mark(
            tex`기준각이 $45^{\circ}$이면 두 직각변의 길이는 모두 $${h}\times\frac{\sqrt{2}}{2}=${root(unit, 2)}$이어서 넓이는 $\frac12\times(${root(unit, 2)})^2=${square}$이다. 기준각이 $30^{\circ}$ 또는 $60^{\circ}$이면 두 직각변의 길이는 $${h}\times\frac12=${unit}$과 $${h}\times\frac{\sqrt{3}}2=${root(unit, 3)}$이고 넓이는 $\frac12\times${unit}\times${root(unit, 3)}=${area}$이다. $\sqrt{3}<2$이므로 $${area}<${square}$이다. 따라서 넓이가 맞는 후보는 $30^{\circ}$와 $60^{\circ}$이다.`,
            "특수각 한 경우의 직각변과 넓이를 바르게 구했거나, 두 각이 직각변을 서로 바꾸므로 넓이가 같음을 설명했다.",
            tex`$45^{\circ}$에서 두 직각변이 같다는 것과 피타고라스 정리를 이용해 그 넓이를 구해도 된다.`,
            "사인 값을 그대로 삼각형의 넓이로 사용했다.",
          ),
          tex`두 후보는 같은 두 직각변을 사용한다. 넓이는 두 변의 곱으로 결정되므로, 어느 변이 기준각의 맞은편인지는 넓이에서 알 수 없다.`,
          mark(
            tex`기준각 $${BAC}$의 맞은편은 $${bc}$이고 붙은 직각변은 $${ac}$이다. 주어진 대소 관계로 짧은 변 $${shortLeg}$의 길이는 $${unit}$, 긴 변 $${longLeg}$의 길이는 $${root(unit, 3)}$이다. 맞은편이 ${shortOpposite ? "짧으므로" : "기므로"} $${BAC}=${deg(goal)}$이고, $\tan${BAC}=\frac{${bc}}{${ac}}=${ratio}$이다.`,
            tex`기준각의 맞은편 변을 찾아 $30^{\circ}$와 $60^{\circ}$ 중 올바른 각을 골랐거나, 그 각의 탄젠트를 맞은편 변과 붙은 변의 비로 바르게 나타냈다.`,
            tex`같은 빗변에 대한 맞은편 변의 길이를 비교해 사인이 작은 쪽이 $30^{\circ}$임을 보여도 된다.`,
            "맞은편 변과 붙은 직각변을 바꾸어 적었다.",
          ),
          tex`선택한 두 길이의 곱을 반으로 나누면 넓이는 $${area}$이고, $${bc}${shortOpposite ? "<" : ">"}${ac}$도 만족한다.`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { shortOpposite } = readArea(content);
    requireCondition(
      stableStringify(figure) === stableStringify(angleFigure(shortOpposite)),
    );
    return angleAnswer(shortOpposite);
  },
  methodEvidence(content) {
    const { shortOpposite, coefficient } = readArea(content);
    return [
      [`=${root(coefficient, 3)}$`],
      [`=${deg(shortOpposite ? 30 : 60)}$`, tangent(shortOpposite)],
    ];
  },
};

export const m3LowerTrigValues = [rhombusDiagonals, angleFromArea];
