import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const angleTangentPair = m3({
  code: "m3-tangent-wedge-two-touching-circles",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "ABCO",
  title: "두 반직선과 서로에게 닿는 두 원의 크기 복원",
  insight:
    "두 원의 중심이 같은 각의 이등분선 위에 있음을 보여, 중심 사이 길이의 차와 두 반지름의 합을 한 식으로 연결한다.",
  content: m`점 $\mathrm{O}$에서 출발하여 $60^{\circ}$의 각을 이루는 두 반직선 사이에 두 원이 있다. 두 원은 각각 두 반직선에 접하고, 서로도 바깥쪽에서 한 점 $\mathrm{C}$에서 접한다. 작은 원의 반지름이 $4$일 때 큰 원의 반지름과 $\overline{\mathrm{OC}}$의 길이를 구하시오.`,
  expected: m`큰 원의 반지름은 $12$이고 $\overline{\mathrm{OC}}=12$이다.`,
  steps: [
    m`작은 원의 중심을 $\mathrm{A}$, 큰 원의 중심을 $\mathrm{B}$라 한다. 각 중심에서 두 반직선까지 내린 수선은 모두 그 원의 반지름만큼 길다. 두 직각삼각형은 빗변과 수선의 길이가 같아 합동이므로 중심은 각의 이등분선 위에 있다.`,
    m`이등분선은 두 반직선과 $30^{\circ}$를 이루므로, 꼭짓점에서 중심까지의 거리는 그 원 반지름의 두 배이다. 큰 원의 반지름을 $r$라 하면 $\overline{\mathrm{OA}}=8$, $\overline{\mathrm{OB}}=2r$이다.`,
    m`큰 원의 중심이 더 멀리 있으므로 두 중심 사이의 거리는 $2r-8$이다. 바깥쪽에서 서로 접하므로 두 반지름의 합과 같아 $2r-8=r+4$이다.`,
    m`따라서 $r=12$이다. 이때 두 중심 사이 거리는 $24-8=16$이며 $12+4=16$이어서 실제로 서로 접한다.`,
    m`접점 $\mathrm{C}$는 두 중심을 잇는 선분 위에 있고 $\overline{\mathrm{AC}}=4$이다. $\mathrm{O},\mathrm{A},\mathrm{C},\mathrm{B}$ 순서이므로 $\overline{\mathrm{OC}}=8+4=12$이다.`,
  ],
  methods: [
    mark(
      m`두 원의 중심이 이등분선 위에 있음을 설명하고 $30^{\circ}$의 삼각비를 이용해 $\overline{\mathrm{OA}}=8$, $\overline{\mathrm{OB}}=2r$을 구한다.`,
      "중심이 이등분선 위에 있는 이유를 바르게 설명한다.",
      "두 반직선에 대한 내각의 이등분선 성질을 먼저 쓰고 특수각으로 계산한다.",
      "각의 꼭짓점에서 중심까지의 거리를 반지름과 같다고 본다.",
    ),
    mark(
      m`$2r-8=r+4$에서 큰 반지름 $12$를 얻고, 접점의 순서로 $\overline{\mathrm{OC}}=8+4=12$임을 구한다.`,
      "큰 반지름이나 접점 거리 중 한 가지만 구한다.",
      "두 원 사이 접점을 기준으로 작은 원과 큰 원의 두 반지름을 비교한다.",
      "바깥쪽에서 접하는데 중심 거리를 두 반지름의 차로 둔다.",
    ),
  ],
  calculate(text) {
    const [angle, r] = readNumbers(
      text,
      /\$(\d+)\^\{\\circ\}\$의 각.*반지름이 \$(\d+)\$/u,
    );
    assert(angle === 60 && r > 0);
    // Count along the bisector from the wedge vertex to the two contact points.
    // The outermost point of the small circle is 3r away; it is also
    // the closest point of the large circle and is then one large radius away.
    const contact = 3 * r;
    const outerRadius = contact;
    assert(2 * outerRadius - 2 * r === outerRadius + r);
    return {
      answer:
        "큰 원의 반지름은 $" +
        outerRadius +
        m`$이고 $\overline{\mathrm{OC}}=` +
        contact +
        "$이다.",
      facts: [
        [m`\overline{\mathrm{OA}}=` + 2 * r],
        [String(outerRadius), 2 * r + "+" + r + "=" + contact],
      ],
    };
  },
});

export const perpendicularChordInvariant = m3({
  code: "m3-chords-perpendicular-half-square-invariant",
  section: "원과 현",
  difficulty: "심화상",
  geometryPoints: "ABCDMNOP",
  title: "직교하는 두 현의 길이가 함께 변하는 규칙",
  insight:
    "중심에서 두 현까지의 거리를 한 직각삼각형 안에서 연결하여, 두 반현 길이의 제곱합이 일정함을 증명한다.",
  content: m`반지름이 $13$인 원의 중심은 $\mathrm{O}$이고 원 안의 점 $\mathrm{P}$는 $\overline{\mathrm{OP}}=5$를 만족한다. $\mathrm{P}$를 지나는 서로 수직인 두 현을 그린다. 두 현을 함께 돌려도 두 현의 반쪽 길이의 제곱합이 바뀌지 않음을 보이고 그 값을 구하시오. 한 현의 길이가 $24$이면 다른 현은 무슨 선분인지 설명하시오.`,
  expected:
    "반쪽 길이의 제곱합은 항상 $313$이고, 길이 $24$인 현과 수직인 다른 현은 지름이다.",
  steps: [
    m`중심에서 두 현에 내린 수선의 발을 $\mathrm{M},\mathrm{N}$이라 하고, 두 현의 반쪽 길이를 $u,v$라 한다. 중심에서 내린 수선이 현을 이등분하므로 $u^2=169-\overline{\mathrm{OM}}^2$, $v^2=169-\overline{\mathrm{ON}}^2$이다.`,
    m`$\mathrm{O}$가 두 현 위에 놓이지 않을 때, $\overline{\mathrm{OM}}$은 $\overline{\mathrm{PN}}$과 평행하고 $\overline{\mathrm{ON}}$은 $\overline{\mathrm{PM}}$과 평행하다. 따라서 $\mathrm{OMPN}$은 직사각형이다.`,
    m`그 직사각형의 대각선이 $\overline{\mathrm{OP}}$이므로 $\overline{\mathrm{OM}}^2+\overline{\mathrm{ON}}^2=25$이다. 한 현이 중심을 지나는 경우에는 그 현까지의 거리가 $0$이고 다른 현까지의 거리는 $5$여서 합은 여전히 $25$이다.`,
    m`이 관계를 두 반현의 식에 대입하면 $u^2+v^2=169+169-25=313$이다. 두 현을 돌려도 $\overline{\mathrm{OP}}$ 길이가 고정되어 값은 변하지 않는다.`,
    m`한 현의 길이가 $24$이면 반쪽 길이의 제곱은 $12^2=144$이다. 다른 반쪽 길이의 제곱은 $313-144=169$이므로 다른 반쪽은 반지름 $13$과 같은 길이이다. 그 현 전체는 $26$이며 중심을 지나는 지름이다.`,
  ],
  methods: [
    mark(
      m`수선의 발이 만드는 직사각형과 중심을 지나는 경우를 설명해 $\overline{\mathrm{OM}}^2+\overline{\mathrm{ON}}^2=25$를 얻는다.`,
      "두 수선 길이가 직사각형의 변이라는 사실을 찾는다.",
      "한 현에 평행하고 중심을 지나는 보조선으로 직각삼각형을 만들어도 된다.",
      "두 현이 수직이면 중심까지 거리가 같다고 본다.",
    ),
    mark(
      "$169+169-25=313$이 일정함을 보이고 $313-144=169$를 사용해 다른 현이 지름임을 확인한다.",
      "제곱합과 다른 현이 지름이라는 판정 중 하나를 근거로 설명한다.",
      "첫 현의 중심 거리를 먼저 구해 나머지 중심 거리가 영임을 확인한다.",
      "현 전체 길이를 사용하여 처음부터 제곱합을 구한다.",
    ),
  ],
  calculate(text) {
    const [r, d, l] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\overline\{\\mathrm\{OP\}\}=(\d+).*길이가 \$(\d+)\$이면/u,
    );
    const invariant = 2 * r * r - d * d;
    const terminal = (l / 2) ** 2;
    const other = invariant - terminal;
    assert(0 < d && d < r && other === r * r);
    return {
      answer:
        "반쪽 길이의 제곱합은 항상 $" +
        invariant +
        "$이고, 길이 $" +
        l +
        "$인 현과 수직인 다른 현은 지름이다.",
      facts: [
        [String(d * d)],
        [
          r * r + "+" + r * r + "-" + d * d + "=" + invariant,
          invariant + "-" + terminal + "=" + other,
        ],
      ],
    };
  },
});
