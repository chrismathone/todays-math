import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원주각의 활용";

export const tangentAndSecantLengths = m3({
  code: "m3-cyclic-tangent-secant-two-distances",
  section,
  difficulty: "심화중",
  geometryPoints: "ABPT",
  title: "접선과 현의 각으로 할선의 두 거리 복원",
  insight:
    "접선과 현의 각에서 서로 닮은 삼각형을 찾고, 한 할선에서 서로 다른 두 거리를 구한다.",
  content: m`원 밖의 점 $\mathrm{P}$에서 그은 접선이 원과 $\mathrm{T}$에서 접한다. $\mathrm{P}$를 출발한 다른 반직선이 원과 $\mathrm{A},\mathrm{B}$에서 이 순서로 만난다. $\overline{\mathrm{PT}}=6$, $\overline{\mathrm{AB}}=5$일 때 $\overline{\mathrm{PA}}$와 $\overline{\mathrm{PB}}$를 각각 구하시오. 접선과 현이 이루는 각을 이용하여 식의 근거도 설명하시오.`,
  expected: m`$\overline{\mathrm{PA}}=4$이고 $\overline{\mathrm{PB}}=9$이다.`,
  steps: [
    m`현 $\overline{\mathrm{TA}}$와 접선이 $\mathrm{P}$ 쪽에서 이루는 각은 $\angle\mathrm{PTA}$이다. $\mathrm{P},\mathrm{B}$는 직선 $\overleftrightarrow{\mathrm{TA}}$의 반대쪽에 있으므로, 접선과 현이 이루는 각의 성질에 따라 $\angle\mathrm{PTA}=\angle\mathrm{TBA}$이다.`,
    m`$\mathrm{B}$에서 보면 $\mathrm{A}$와 $\mathrm{P}$는 같은 방향이어서 $\angle\mathrm{TBA}=\angle\mathrm{TBP}$이다. 또 $\angle\mathrm{TPA}=\angle\mathrm{BPT}$이므로 두 삼각형 $\mathrm{PTA},\mathrm{PBT}$는 이 순서로 닮았다.`,
    m`대응하는 변의 비는 $\overline{\mathrm{PA}}:\overline{\mathrm{PT}}=\overline{\mathrm{PT}}:\overline{\mathrm{PB}}$이다. 따라서 $\overline{\mathrm{PA}}\cdot\overline{\mathrm{PB}}=\overline{\mathrm{PT}}^2=36$이다.`,
    m`$\overline{\mathrm{PA}}=x$라 하면 $\overline{\mathrm{PB}}=x+5$이다. $x(x+5)=36$에서 $(x-4)(x+9)=0$이므로 $x=4$ 또는 $x=-9$이다. 길이는 양수이므로 $x=4$만 성립한다.`,
    m`따라서 $\overline{\mathrm{PA}}=4$이고 $\overline{\mathrm{PB}}=9$이다. 두 거리의 차는 $9-4=5$이고 곱은 $4\cdot9=36$이어서 현과 접선에 관한 두 조건을 모두 만족한다.`,
  ],
  methods: [
    mark(
      m`접선과 현의 각에서 $\angle\mathrm{PTA}=\angle\mathrm{TBA}$임을 보이고 삼각형의 닮음으로 $\overline{\mathrm{PA}}\cdot\overline{\mathrm{PB}}=\overline{\mathrm{PT}}^2=36$을 얻는다.`,
      "접선과 현의 각 또는 닮은 두 삼각형의 대응 관계를 바르게 찾는다.",
      "현의 반대편 원주각과 보각 관계를 먼저 정리해 같은 닮음 관계를 얻는다.",
      "접선 길이의 제곱과 현 길이의 제곱이 같다고 본다.",
    ),
    mark(
      m`$x(x+5)=36$에서 양의 해를 골라 $\overline{\mathrm{PA}}=4$, $\overline{\mathrm{PB}}=9$를 구한다.`,
      "이차방정식을 세우거나 두 거리 중 하나를 바르게 구한다.",
      "두 양의 거리의 차가 $5$이며 곱이 $36$임을 만족하는 쌍을 찾고 유일성을 설명한다.",
      "음수 해를 그대로 거리로 사용한다.",
    ),
  ],
  calculate(text) {
    const [tangent, chord] = readNumbers(
      text,
      /\\mathrm\{PT\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AB\}\}=(\d+)/u,
    );
    assert(tangent > 0 && chord > 0);
    // The secant's midpoint projection gives half the sum of distances.
    // Solve via the right triangles from the center to chord and tangent.
    const half = chord / 2;
    const middle = Math.hypot(tangent, half);
    const near = middle - half;
    const far = middle + half;
    assert(near > 0 && near * far === tangent ** 2 && far - near === chord);
    return {
      answer: m`$\overline{\mathrm{PA}}=${near}$이고 $\overline{\mathrm{PB}}=${far}$이다.`,
      facts: [
        [
          m`\angle\mathrm{PTA}=\angle\mathrm{TBA}`,
          m`\overline{\mathrm{PA}}\cdot\overline{\mathrm{PB}}=\overline{\mathrm{PT}}^2=${tangent ** 2}`,
        ],
        [
          `x(x+${chord})=${tangent ** 2}`,
          m`\overline{\mathrm{PA}}=${near}`,
          m`\overline{\mathrm{PB}}=${far}`,
        ],
      ],
    };
  },
});

export const inscribedParallelBasesOptions = m3({
  code: "m3-cyclic-parallel-bases-leg-projection-options",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCD",
  title: "평행한 두 변 사이의 높이로 내접사각형의 윗변 고르기",
  insight:
    "옆변이 기울어지는 방향을 빠짐없이 나눈 뒤 마주 보는 각의 합으로 내접 가능한 경우를 가린다.",
  content: m`볼록사각형 $\mathrm{ABCD}$에서 아랫변 $\overline{\mathrm{AB}}$와 윗변 $\overline{\mathrm{DC}}$가 평행하며, 두 변이 놓인 직선 사이 거리는 $4$이다. $\overline{\mathrm{AB}}=16$이고 두 옆변 $\overline{\mathrm{AD}},\overline{\mathrm{BC}}$의 길이는 각각 $5$이다. 네 꼭짓점이 한 원 위에 있을 때 가능한 $\overline{\mathrm{DC}}$의 길이를 모두 구하고, 다른 길이가 불가능한 이유를 설명하시오.`,
  expected: m`$\overline{\mathrm{DC}}$의 길이는 $10$ 또는 $22$이다.`,
  steps: [
    m`각 옆변의 윗끝에서 밑변을 포함하는 직선에 수선을 내린다. 두 직각삼각형에서 높이는 $4$, 빗변은 $5$이므로 수평 방향으로 움직인 거리는 각각 $\sqrt{5^2-4^2}=3$이다.`,
    m`$\mathrm{A}$에서 $\mathrm{B}$ 쪽을 오른쪽으로 정한다. 윗끝 $\mathrm{D}$와 $\mathrm{C}$가 각각 안으로 $3$씩 들어오면 윗변은 $16-6=10$이다. 둘 다 밖으로 $3$씩 나가면 윗변은 $16+6=22$이다. 한쪽만 들어오고 다른 쪽이 나가면 두 끝이 같은 방향으로 $3$씩 이동하여 윗변은 $16$이다.`,
    m`두 윗끝이 모두 안으로 들어오거나 모두 밖으로 나가면 아랫변의 중점을 지나는 수직선에 대해 두 옆변이 서로 대칭이다. 이때 아랫변 양 끝의 내각이 서로 같다. 한 옆변과 두 평행한 변이 만드는 안쪽의 두 각의 합이 $180^{\circ}$이므로, 서로 마주 보는 내각의 합도 $180^{\circ}$이다. 따라서 이 두 사각형은 모두 원에 내접한다.`,
    m`두 윗끝이 같은 방향으로 이동하면 두 옆변도 서로 평행하여 평행사변형이 된다. 이 평행사변형은 옆변의 수평 이동이 $3$이어서 직사각형이 아니다. 마주 보는 각이 서로 같으므로 두 각의 합이 $180^{\circ}$가 되려면 두 각이 모두 직각이어야 하는데, 여기서는 성립하지 않는다.`,
    m`네 방향 배치를 모두 나누어 보았으므로 원에 내접하는 윗변 길이는 $10$ 또는 $22$뿐이다.`,
  ],
  methods: [
    mark(
      m`수평 이동이 $\sqrt{5^2-4^2}=3$임을 구하고 $16-6=10$, $16+6=22$, $16$인 배치를 빠짐없이 나눈다.`,
      "두 옆변의 수평 이동 거리를 바르게 구하거나 세 길이의 후보를 찾는다.",
      "아랫변 직선에 수를 표시하여 윗끝의 정사영 네 가지를 비교해도 된다.",
      "윗변은 언제나 아랫변보다 짧다고 가정한다.",
    ),
    mark(
      m`마주 보는 내각의 합이 $180^{\circ}$인지를 비교하여 대칭인 두 배치는 가능하고 직각이 아닌 평행사변형은 불가능함을 설명한다.`,
      "가능한 두 배치 또는 불가능한 배치 중 한 쪽을 내접 조건으로 정확히 판정한다.",
      "대칭인 배치에서는 두 밑변의 수직이등분선이 하나라는 점으로 외접원의 존재를 보일 수 있다.",
      "마주 보는 두 각의 크기가 같기만 하면 내접한다고 본다.",
    ),
  ],
  calculate(text) {
    const [height, base, leg] = readNumbers(
      text,
      /사이 거리는 \$(\d+)\$.*\\mathrm\{AB\}\}=(\d+)\$.*각각 \$(\d+)\$/u,
    );
    const run = Math.sqrt(leg * leg - height * height);
    assert(run > 0 && height > 0 && base > 2 * run);
    const tops = [-run, run].flatMap((x) =>
      [-run, run].map((offset) => [x, base + offset]),
    );
    // For a cyclic arrangement the perpendicular bisectors of the two
    // parallel chords must be the same vertical line.
    const widths = tops
      .filter(([x, y]) => x + y === base)
      .map(([x, y]) => y - x)
      .sort((a, b) => a - b);
    assert(widths.length === 2);
    return {
      answer: m`$\overline{\mathrm{DC}}$의 길이는 $${widths[0]}$ 또는 $${widths[1]}$이다.`,
      facts: [
        [
          m`\sqrt{${leg}^2-${height}^2}=${run}`,
          `${base}-${2 * run}=${widths[0]}`,
          `${base}+${2 * run}=${widths[1]}`,
        ],
        [m`${180}^{\circ}`, "평행사변형"],
      ],
    };
  },
});

export const crossedTangentsFromSharedChord = m3({
  code: "m3-cyclic-two-circles-tangents-opposite-ends",
  section,
  difficulty: "심화중",
  geometryPoints: "ABPQT",
  title: "공통 현의 양 끝에서 다른 원에 그은 접선의 교점",
  insight:
    "두 원에서 원주각이 보는 호를 구별해 접선의 방향을 정하고, 교점이 생기는 쪽과 그 위치를 복원한다.",
  content: m`서로 다른 두 원이 점 $\mathrm{A},\mathrm{B}$에서 만나고 $\overline{\mathrm{AB}}=10$이다. 첫째 원의 점 $\mathrm{P}$와 둘째 원의 점 $\mathrm{Q}$가 직선 $\overleftrightarrow{\mathrm{AB}}$의 같은 쪽에 놓이며, $\angle\mathrm{APB}=30^{\circ}$, $\angle\mathrm{AQB}=60^{\circ}$이다. 첫째 원에서 $\mathrm{A}$에 그은 접선과 둘째 원에서 $\mathrm{B}$에 그은 접선의 교점을 $\mathrm{T}$라 한다. $\mathrm{T}$가 $\mathrm{P},\mathrm{Q}$와 같은 쪽인지 반대쪽인지 설명하고 $\overline{\mathrm{AT}},\overline{\mathrm{BT}}$를 각각 구하시오.`,
  expected: m`$\mathrm{T}$는 $\mathrm{P},\mathrm{Q}$의 반대쪽에 있고 $\overline{\mathrm{AT}}=5\sqrt{3}$, $\overline{\mathrm{BT}}=5$이다.`,
  steps: [
    m`각 원에서 $\angle\mathrm{APB}$와 $\angle\mathrm{AQB}$가 모두 예각이므로, 두 원에서 각이 보는 호는 각각 짧은 호이다. 두 짧은 호는 $\mathrm{P},\mathrm{Q}$가 놓인 쪽의 반대편에 있다.`,
    m`$\mathrm{P},\mathrm{Q}$의 반대편으로 향하는 접선의 두 반직선을 생각한다. 접선과 현이 이루는 각의 성질에 따라, 첫째 접선과 반직선 $\overrightarrow{\mathrm{AB}}$가 이루는 각은 $30^{\circ}$이고, 둘째 접선과 반직선 $\overrightarrow{\mathrm{BA}}$가 이루는 각은 $60^{\circ}$이다.`,
    m`두 각의 합은 $30^{\circ}+60^{\circ}=90^{\circ}<180^{\circ}$이므로 두 반직선은 그쪽에서 삼각형을 이루며 만난다. $\mathrm{P},\mathrm{Q}$ 쪽의 나머지 두 반직선은 각각 $150^{\circ}$와 $120^{\circ}$를 이루므로 그쪽에서는 만날 수 없다.`,
    m`삼각형 $\mathrm{ABT}$에서 남은 각 $\angle\mathrm{ATB}=90^{\circ}$이다. 빗변 $\overline{\mathrm{AB}}$의 길이가 $10$이고 $30^{\circ}$의 맞은편 변이 $\overline{\mathrm{BT}}$이므로 $\overline{\mathrm{BT}}=5$이다.`,
    m`다른 직각변은 피타고라스 정리로 $\overline{\mathrm{AT}}=\sqrt{10^2-5^2}=5\sqrt{3}$이다. 따라서 두 길이와 교점의 위치가 모두 정해진다.`,
  ],
  methods: [
    mark(
      m`두 짧은 호가 $\mathrm{P},\mathrm{Q}$의 반대쪽임을 확인하고 접선과 현의 각에서 $30^{\circ}+60^{\circ}=90^{\circ}<180^{\circ}$로 교점의 쪽을 설명한다.`,
      "한 접선의 안쪽 각을 구하거나 반대편을 선택하는 이유를 밝힌다.",
      "이미 두 접선이 이루는 삼각형의 밑각이 되어야 하므로 안쪽 각 합의 범위로 같은 쪽의 두 각을 제외한다.",
      "접선이 두 가지 각을 만든다는 점을 고려하지 않고 어느 쪽을 향해도 원주각과 같다고 본다.",
    ),
    mark(
      m`$\angle\mathrm{ATB}=90^{\circ}$와 $30^{\circ}$의 맞은편에서 $\overline{\mathrm{BT}}=5$, 그리고 $\sqrt{10^2-5^2}=5\sqrt{3}$을 구한다.`,
      "교점 각을 찾고 두 변 중 하나의 길이를 근거와 함께 구한다.",
      "특수각의 사인과 코사인으로 두 접선분 길이를 구한다.",
      m`빗변의 절반을 $60^{\circ}$와 마주 보는 변으로 둔다.`,
    ),
  ],
  calculate(text) {
    const [base, atA, atB] = readNumbers(
      text,
      /\\mathrm\{AB\}\}=(\d+)\$.*\\angle\\mathrm\{APB\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{AQB\}=(\d+)\^\{\\circ\}/u,
    );
    assert(base > 0 && atA === 30 && atB === 60);
    // With the opposite side as positive height, intersect the two
    // support lines of slopes tan(30°) and -tan(60°).
    const x = (3 * base) / 4;
    const ySquared = (x * x) / 3;
    const sqA = x * x + ySquared;
    const sqB = (base - x) ** 2 + ySquared;
    const short = Math.sqrt(sqB);
    assert(sqA === 3 * sqB && 0 < x && x < base);
    return {
      answer: m`$\mathrm{T}$는 $\mathrm{P},\mathrm{Q}$의 반대쪽에 있고 $\overline{\mathrm{AT}}=${short}\sqrt{3}$, $\overline{\mathrm{BT}}=${short}$이다.`,
      facts: [
        [m`${atA}^{\circ}+${atB}^{\circ}=${atA + atB}^{\circ}<180^{\circ}`],
        [
          m`\angle\mathrm{ATB}=${180 - atA - atB}^{\circ}`,
          m`\overline{\mathrm{BT}}=${short}`,
          m`\sqrt{${base}^2-${short}^2}=${short}\sqrt{3}`,
        ],
      ],
    };
  },
});
