import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원의 접선";

export const incirclesSharedBaseContact = m3({
  code: "m3-tangent-two-triangles-shared-base-contact",
  section,
  difficulty: "심화중",
  geometryPoints: "ABPQT",
  title: "같은 밑변에서 맞닿는 두 내접원으로 옆변 복원",
  insight:
    "두 내접원이 서로 닿을 수 있는 위치가 공통 밑변임을 보이고, 두 삼각형에서 같은 접점으로부터 옆변 길이를 연결한다.",
  content: m`삼각형 $\mathrm{ABP}$와 삼각형 $\mathrm{ABQ}$는 $\overline{\mathrm{AB}}$를 공통 밑변으로 하고, $\mathrm{P}$와 $\mathrm{Q}$는 그 밑변이 놓인 직선의 반대쪽에 있다. 각 삼각형의 세 변에 닿는 내접원 두 개가 서로 바깥쪽에서 접한다. $\overline{\mathrm{AB}}=12$, $\overline{\mathrm{AP}}=10$, $\overline{\mathrm{BP}}=8$이고 삼각형 $\mathrm{ABQ}$의 둘레가 $44$일 때, $\overline{\mathrm{AQ}}$와 $\overline{\mathrm{BQ}}$의 길이를 각각 구하시오.`,
  expected: m`$\overline{\mathrm{AQ}}=17$, $\overline{\mathrm{BQ}}=15$이다.`,
  steps: [
    m`두 원은 모두 자기 삼각형 안에 있고, 두 삼각형이 겹치는 부분은 밑변 $\overline{\mathrm{AB}}$뿐이다. 따라서 두 원이 서로 닿는 점 $\mathrm{T}$는 두 원이 공통 밑변에 닿는 점이기도 하다.`,
    m`삼각형 $\mathrm{ABP}$에서 $\mathrm{P}$부터 두 옆변의 각 접점까지의 길이는 서로 같다. 그 길이를 $u$라 한다. $\mathrm{A}$에서 두 접점까지의 길이도 서로 같고 $\mathrm{B}$에서도 마찬가지이므로 $\overline{\mathrm{AT}}=10-u$, $\overline{\mathrm{BT}}=8-u$이다.`,
    m`두 길이의 합이 $12$이므로 $18-2u=12$를 얻는다. $u=3$이어서 $\overline{\mathrm{AT}}=7$, $\overline{\mathrm{BT}}=5$이다.`,
    m`삼각형 $\mathrm{ABQ}$에서 $\mathrm{Q}$부터 두 옆변의 각 접점까지의 길이를 $v$라 한다. 공통 밑변의 접점이 그대로 $\mathrm{T}$이므로 $\overline{\mathrm{AQ}}=7+v$, $\overline{\mathrm{BQ}}=5+v$이다. 둘레가 $44$이므로 $24+2v=44$에서 $v=10$이다.`,
    m`따라서 $\overline{\mathrm{AQ}}=17$, $\overline{\mathrm{BQ}}=15$이다. $17-15<12<17+15$이므로 이 세 변으로 다른 쪽에 삼각형을 만들 수 있다. 그 내접원도 $\mathrm{A}$에서 $7$ 떨어진 점에서 밑변에 닿으므로 두 원의 접점이 실제로 일치한다.`,
  ],
  methods: [
    mark(
      m`두 원이 만나는 곳은 공통 밑변 위라는 사실과 접선 길이의 성질로 $18-2u=12$를 세워 $\overline{\mathrm{AT}}=7$, $\overline{\mathrm{BT}}=5$를 구한다.`,
      "공통 밑변 접점을 설명하거나 삼각형의 한 꼭짓점에서 두 접선 길이가 같음을 적용한다.",
      "첫 삼각형의 반둘레와 두 옆변 길이의 차를 각각 이용해 밑변 위의 두 길이를 구한다.",
      "두 내접원이 닿으므로 공통 밑변을 반드시 이등분한다고 본다.",
    ),
    mark(
      m`$24+2v=44$에서 $v=10$을 구하여 $\overline{\mathrm{AQ}}=17$, $\overline{\mathrm{BQ}}=15$를 얻는다.`,
      "둘째 삼각형에서 변의 길이 합이나 두 옆변 중 하나를 바르게 구한다.",
      "두 옆변의 합과 접점으로부터 얻는 두 옆변의 차를 이용해도 된다.",
      "둘레의 절반에서 두 옆변의 길이 합을 뺀 값을 접선 길이로 둔다.",
    ),
  ],
  calculate(text) {
    const [base, a, b, perimeter] = readNumbers(
      text,
      /\\mathrm\{AB\}\}=(\d+)\$.*\\mathrm\{AP\}\}=(\d+)\$.*\\mathrm\{BP\}\}=(\d+)\$.*둘레가 \$(\d+)\$/u,
    );
    assert(Math.abs(a - b) < base && base < a + b);
    const sum = perimeter - base;
    // Distances from the apex to its two contacts cancel in the side
    // difference, so solve using that difference and the new perimeter.
    const diff = a - b;
    const left = (sum + diff) / 2;
    const right = (sum - diff) / 2;
    const contactA = (base + left - right) / 2;
    const contactB = base - contactA;
    assert(Math.abs(left - right) < base && base < left + right);
    assert(contactA === (base + a - b) / 2 && contactA > 0 && contactB > 0);
    return {
      answer: m`$\overline{\mathrm{AQ}}=${left}$, $\overline{\mathrm{BQ}}=${right}$이다.`,
      facts: [
        [
          `${a + b}-2u=${base}`,
          m`\overline{\mathrm{AT}}=${contactA}`,
          m`\overline{\mathrm{BT}}=${contactB}`,
        ],
        [
          `${2 * base}+2v=${perimeter}`,
          m`\overline{\mathrm{AQ}}=${left}`,
          m`\overline{\mathrm{BQ}}=${right}`,
        ],
      ],
    };
  },
});

export const discPassingOuterCorner = m3({
  code: "m3-tangent-disc-center-path-outer-corner",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCMN",
  title: "직각 모서리를 지나는 원판 중심의 경로",
  insight:
    "곧은 변과 모서리에 닿는 동안 중심의 경로를 각각 평행선과 원호로 나타낸다.",
  content: m`직사각형 모양의 벽에서 두 변 $\overline{\mathrm{AB}},\overline{\mathrm{BC}}$가 만나는 모서리를 따라 원판을 움직였다. 원판은 벽 바깥에 있으며 계속 벽과 한 점에서 닿는다. 닿는 점은 $\overline{\mathrm{AB}}$ 위의 $\mathrm{M}$에서 $\mathrm{B}$를 거쳐 $\overline{\mathrm{BC}}$ 위의 $\mathrm{N}$까지 한 방향으로 이동한다. $\mathrm{B}$에 닿는 동안에도 원판의 중심은 처음 변 쪽에서 다음 변 쪽으로 되돌아가지 않고 움직인다. $\overline{\mathrm{MB}}=7$, $\overline{\mathrm{BN}}=11$이고 원판 중심이 움직인 전체 길이는 $18+4\pi$이다. 원판의 반지름을 구하고, $\mathrm{B}$에 닿기 시작할 때와 닿기를 끝낼 때의 두 중심을 직선으로 이은 경로를 사용할 수 없는 이유를 설명하시오.`,
  expected: m`반지름은 $8$이다. 두 중심을 잇는 선분의 내부는 $\mathrm{B}$에서 거리 $8$보다 가까워 원판이 벽 안으로 들어간다.`,
  steps: [
    m`닿는 점이 변 위를 움직이는 동안, 그 점에서 중심을 향하는 반지름은 변에 수직이고 길이가 일정하다. 그러므로 중심은 그 변과 평행한 선분을 움직이며, 이동한 거리는 닿는 점이 변을 따라 움직인 거리와 같다.`,
    m`첫째 변을 따라 움직인 구간에서는 중심이 $7$, 다음 변을 따라 움직인 구간에서는 $11$만큼 이동한다. 이 두 구간의 길이는 $7+11=18$이다.`,
    m`닿는 점이 $\mathrm{B}$일 때에는 원판 중심이 항상 $\mathrm{B}$에서 반지름 $r$만큼 떨어져 있다. 두 변에서의 바깥 방향 수선은 서로 수직이다. 그 두 수선 사이의 바깥 쪽에서는 $\mathrm{B}$가 벽에서 가장 가까운 점이다. 그 각을 벗어나 어느 한 변 쪽으로 중심이 기울면 그 변에서 $\mathrm{B}$보다 중심에 가까운 점이 생겨 원판이 벽을 침범한다. 따라서 중심은 $\mathrm{B}$ 주위의 사분원호를 따라 움직인다.`,
    m`전체 길이에서 직선 구간의 길이를 빼면 사분원호의 길이는 $4\pi$이다. 따라서 $\frac{2\pi r}{4}=4\pi$에서 $r=8$이다.`,
    m`곡선 구간의 두 끝은 $\mathrm{B}$에서 거리 $8$에 있다. 이 두 끝을 이은 선분의 내부는 그 원호의 안쪽에 있어 $\mathrm{B}$에서 거리 $8$보다 가깝다. 중심이 그 선분 안에 있으면 $\mathrm{B}$가 원판 내부에 들어가며, $\mathrm{B}$ 가까이에 있는 벽의 내부도 함께 침범하므로 그 경로를 사용할 수 없다.`,
  ],
  methods: [
    mark(
      m`변 위의 접점에서 반지름이 수직임을 이용해 직선 구간 길이 $7+11=18$을 얻고, 모서리에서의 중심 경로를 $\mathrm{B}$ 중심의 사분원호로 설명한다.`,
      m`평행한 직선 구간의 길이를 구하거나 중심이 $\mathrm{B}$에서 일정한 거리로 움직임을 설명한다.`,
      "모서리에서 접하는 방향의 변화가 직각임을 들어 원호의 길이 비를 구해도 된다.",
      "접점이 모서리에 멈추어 있으므로 원판 중심도 움직이지 않는다고 본다.",
    ),
    mark(
      m`$\frac{2\pi r}{4}=4\pi$에서 반지름 $8$을 구하고, 두 중심을 잇는 선분의 내부가 $\mathrm{B}$에서 거리 $8$보다 가까워 벽을 침범함을 설명한다.`,
      "반지름 또는 직선 경로를 사용할 수 없는 이유 중 하나를 바르게 구한다.",
      "두 중심을 잇는 선분의 중점에서 거리가 반지름보다 작아짐을 계산해 직선 경로를 배제해도 된다.",
      "두 경로가 양 끝점만 공유하면 원판이 벽을 침범하지 않는다고 판단한다.",
    ),
  ],
  calculate(text) {
    const [first, second, straight, coefficient] = readNumbers(
      text,
      /\\mathrm\{MB\}\}=(\d+)\$.*\\mathrm\{BN\}\}=(\d+)\$.*전체 길이는 \$(\d+)\+(\d+)\\pi\$/u,
    );
    // At the corner the contact directions sweep a right angle. Scale
    // the measured sector length up to a full circumference.
    assert(first + second === straight && coefficient > 0);
    const radius = 2 * coefficient;
    const midpointDistanceSquared = (radius / 2) ** 2 * 2;
    assert(midpointDistanceSquared < radius ** 2);
    return {
      answer: m`반지름은 $${radius}$이다. 두 중심을 잇는 선분의 내부는 $\mathrm{B}$에서 거리 $${radius}$보다 가까워 원판이 벽 안으로 들어간다.`,
      facts: [
        [`${first}+${second}=${straight}`, "사분원호"],
        [m`\frac{2\pi r}{4}=${coefficient}\pi`, `거리 $${radius}$보다`],
      ],
    };
  },
});

export const enclosingTwoTangentsAndArc = m3({
  code: "m3-tangent-enclose-center-with-one-arc",
  section,
  difficulty: "심화중",
  geometryPoints: "ABOP",
  title: "두 접선과 한 호로 원의 중심을 둘러싸는 줄",
  insight:
    "두 접선이 만드는 중심각으로 호의 길이 두 후보를 얻고, 중심이 들어가는 닫힌 영역을 구별한다.",
  content: m`반지름이 $6$인 원의 중심을 $\mathrm{O}$라 한다. 원 밖의 점 $\mathrm{P}$에서 두 접선을 긋고 접점을 $\mathrm{A},\mathrm{B}$라 하니 $\angle\mathrm{APB}=60^{\circ}$이다. 한 줄을 $\mathrm{P}$에서 $\mathrm{A}$까지 접선분에 맞추고, $\mathrm{A}$에서 $\mathrm{B}$까지 두 호 중 하나를 따라 놓은 다음, 다른 접선분을 따라 $\mathrm{B}$에서 $\mathrm{P}$로 되돌아오게 한다. 이 줄로 둘러싸인 영역의 내부에 $\mathrm{O}$가 들어가도록 할 때 어느 호를 골라야 하는지 설명하고 줄 전체의 길이를 구하시오.`,
  expected: m`긴 호 $\mathrm{AB}$를 골라야 하며 줄 전체의 길이는 $12\sqrt{3}+8\pi$이다.`,
  steps: [
    m`반지름은 접점에서 접선에 수직이다. 사각형 $\mathrm{OAPB}$에서 접점의 두 각이 각각 직각이므로 $\angle\mathrm{AOB}=360^{\circ}-90^{\circ}-90^{\circ}-60^{\circ}=120^{\circ}$이다. 두 호의 중심각은 $120^{\circ}$와 $240^{\circ}$이다.`,
    m`$\mathrm{O},\mathrm{P}$가 각각 두 접점에서 같은 거리에 있으므로 직선 $\overleftrightarrow{\mathrm{OP}}$는 현의 수직이등분선이다. 현과 그 직선의 교점은 직각삼각형 $\mathrm{OAP}$에서 빗변에 내린 수선의 발이므로 $\mathrm{O},\mathrm{P}$의 사이다. 짧은 호와 두 접선분은 현의 $\mathrm{P}$ 쪽에 있고 $\mathrm{O}$는 반대쪽에 있어, 짧은 호를 쓰면 줄 안에 중심이 들어가지 않는다.`,
    m`긴 호를 쓰면, 현 $\overline{\mathrm{AB}}$의 중심 쪽에 있는 큰 원의 부분과 삼각형 $\mathrm{APB}$가 현을 사이에 두고 붙는다. 이 두 부분을 합친 도형의 바깥 경계가 줄의 경로이므로 $\mathrm{O}$가 내부에 들어간다.`,
    m`두 접선 길이가 같고 $\overline{\mathrm{OA}}=\overline{\mathrm{OB}}$이므로 두 직각삼각형 $\mathrm{OAP},\mathrm{OBP}$는 합동이다. 따라서 $\angle\mathrm{APO}=30^{\circ}$이고, 그 맞은편 변 $\overline{\mathrm{OA}}$의 길이가 $6$이므로 접선분 $\overline{\mathrm{AP}},\overline{\mathrm{BP}}$의 길이는 각각 $6\sqrt{3}$이다.`,
    m`긴 호의 길이는 $2\pi\cdot6\cdot\frac{240}{360}=8\pi$이다. 줄에는 접선분 두 개가 모두 들어가므로 전체 길이는 $2\cdot6\sqrt{3}+8\pi=12\sqrt{3}+8\pi$이다.`,
  ],
  methods: [
    mark(
      m`중심각 $120^{\circ}$를 구하고 현을 기준으로 $\mathrm{O}$와 두 접선분의 위치를 비교하여 $240^{\circ}$인 긴 호에 해당하는 영역만 중심을 둘러쌈을 설명한다.`,
      "두 호에 대응하는 중심각을 구하거나 긴 호가 필요한 이유를 설명한다.",
      "원을 둘로 나눈 뒤 중심이 포함되는 부분의 경계를 살펴보아도 된다.",
      "줄 길이가 가장 짧아야 한다고 가정해 짧은 호를 고른다.",
    ),
    mark(
      m`접선분의 길이 $6\sqrt{3}$과 긴 호의 길이 $8\pi$를 구해 전체 $12\sqrt{3}+8\pi$를 구한다.`,
      "접선분이나 긴 호 중 한 길이를 근거와 함께 구한다.",
      "각 이등분선과 접점이 만드는 직각삼각형의 세 변의 비를 이용한다.",
      "접선분 하나의 길이만 호의 길이에 더한다.",
    ),
  ],
  calculate(text) {
    const [radius, angle] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\angle\\mathrm\{APB\}=(\d+)\^\{\\circ\}/u,
    );
    assert(angle === 60 && radius > 0);
    const minorArc = 180 - angle;
    const majorArc = 360 - minorArc;
    // The contact radii are symmetric about OP. Their projections
    // onto OP are positive, so the minor arc lies on the P side of AB.
    const halfCenterAngle = (minorArc * Math.PI) / 360;
    assert(radius * Math.cos(halfCenterAngle) > 0);
    const centerToVertex = radius / Math.cos(halfCenterAngle);
    const tangentSquared = centerToVertex ** 2 - radius ** 2;
    assert(Math.abs(tangentSquared - 3 * radius ** 2) < 1e-10);
    const arcCoefficient = (2 * radius * majorArc) / 360;
    assert(Number.isInteger(arcCoefficient));
    return {
      answer: m`긴 호 $\mathrm{AB}$를 골라야 하며 줄 전체의 길이는 $${2 * radius}\sqrt{3}+${arcCoefficient}\pi$이다.`,
      facts: [
        [m`${minorArc}^{\circ}`, m`${majorArc}^{\circ}`],
        [
          m`${radius}\sqrt{3}`,
          m`${arcCoefficient}\pi`,
          m`${2 * radius}\sqrt{3}+${arcCoefficient}\pi`,
        ],
      ],
    };
  },
});
