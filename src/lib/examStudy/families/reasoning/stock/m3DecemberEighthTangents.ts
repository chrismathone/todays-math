import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const oppositeBaseTangencies = m3({
  code: "m3-tangent-opposite-base-circles-restore-triangle",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "ABCHIJ",
  title: "밑변의 양쪽에서 접하는 두 원으로 삼각형 복원",
  insight:
    "꼭짓점에서 같은 방향에 놓인 두 원의 중심을 이용해 두 반지름과 삼각형 높이를 닮음으로 연결한다.",
  content: m`이등변삼각형 $\mathrm{ABC}$의 밑변은 $\overline{\mathrm{BC}}$이다. 반지름이 $2$인 원은 삼각형 내부에서 세 변에 접한다. 반지름이 $8$인 다른 원은 $\mathrm{A}$와 반대쪽에서 밑변에 접하며, $\mathrm{B}$와 $\mathrm{C}$ 너머로 연장한 두 옆변에도 각각 접한다. $\overline{\mathrm{BC}}$의 길이와 삼각형 $\mathrm{ABC}$의 넓이를 구하시오.`,
  expected: m`$\overline{\mathrm{BC}}=8$이고 삼각형의 넓이는 $\frac{64}{3}$이다.`,
  steps: [
    m`밑변의 중점을 $\mathrm{H}$라 하고 $\overline{\mathrm{AH}}=h$, $\overline{\mathrm{BH}}=b$, $\overline{\mathrm{AB}}=l$이라 한다. 작은 원의 중심은 삼각형 안에 있다. 큰 원의 중심도 밑변 위의 접점에서 밑변과 수직인 방향으로 내려간 곳에 있어, 두 옆변을 따라 넓어지는 $\mathrm{A}$의 내각 안에 있다.`,
    m`어느 원이든 중심에서 두 옆변이 놓인 직선에 내린 수선의 길이가 그 원의 반지름과 같다. 두 수선이 만드는 직각삼각형의 빗변도 서로 같으므로 합동이다. 따라서 두 중심은 $\mathrm{A}$의 내각을 이등분하는 반직선 $\overrightarrow{\mathrm{AH}}$ 위에 있다.`,
    m`작은 원의 중심을 $\mathrm{I}$, 큰 원의 중심을 $\mathrm{J}$라 하면 밑변에 접하므로 $\overline{\mathrm{AI}}=h-2$, $\overline{\mathrm{AJ}}=h+8$이다. 두 중심에서 직선 $\overleftrightarrow{\mathrm{AB}}$에 내린 수선 길이는 각각 $2$, $8$이다.`,
    m`두 수선이 만드는 직각삼각형은 $\mathrm{A}$의 각을 공유하는 직각삼각형 $\mathrm{AHB}$와 닮았다. 여기서 $\frac{2}{h-2}=\frac{8}{h+8}=\frac{b}{l}$이다.`,
    m`$2(h+8)=8(h-2)$에서 $6h=32$이므로 $h=\frac{16}{3}$이다. 또 $\frac{b}{l}=\frac{2}{\frac{16}{3}-2}=\frac{3}{5}$이므로 $l=\frac{5}{3}b$이다. $l^2=h^2+b^2$에 대입하면 $\frac{16}{9}b^2=\frac{256}{9}$여서 양의 길이는 $b=4$뿐이다.`,
    m`두 중심을 높이선에 놓았을 때 작은 원의 옆변 쪽 접점은 $\mathrm{A}$에서 $\frac{10}{3}\cdot\frac{4}{5}=\frac{8}{3}$ 떨어지고, 큰 원의 접점은 $\frac{40}{3}\cdot\frac{4}{5}=\frac{32}{3}$ 떨어진다. 옆변 길이는 $\frac{20}{3}$이므로 두 접점은 각각 옆변 위와 그 연장 위에 있다. 따라서 밑변은 $2\cdot4=8$이고, 넓이는 $\frac{8\cdot16}{2\cdot3}=\frac{64}{3}$이다.`,
  ],
  methods: [
    mark(
      m`두 중심이 높이선 위에 있음을 설명하고, 접점에서 반지름이 수직임을 이용해 $\frac{2}{h-2}=\frac{8}{h+8}=\frac{b}{l}$을 세운다.`,
      "두 중심이 높이선에 놓이는 이유 또는 높이의 합과 차를 바르게 구한다.",
      "두 원의 중심과 각각의 접점을 잇는 직각삼각형을 먼저 서로 비교한다.",
      "밑변 반대쪽 원의 중심까지의 거리를 $h-8$로 놓는다.",
    ),
    mark(
      m`$6h=32$에서 $h=\frac{16}{3}$과 $b=4$를 구하고 접점이 각각 옆변 및 연장 위에 있음을 검토하여 밑변 $8$과 넓이 $\frac{64}{3}$을 구한다.`,
      "높이를 구하고 밑변이나 넓이 중 하나를 바르게 구한다.",
      "원의 중심과 세 변으로 나눈 작은 삼각형들의 넓이를 이용해도 된다.",
      "밑변의 절반을 밑변 전체로 사용한다.",
    ),
  ],
  calculate(text) {
    const [r, s] = readNumbers(
      text,
      /반지름이 \$(\d+)\$인 원.*반지름이 \$(\d+)\$인 다른 원/u,
    );
    // Adding and subtracting the three triangle areas at the centers
    // gives area = r(l+b) = s(l-b). The product of the radii is b².
    assert(s > r && r > 0);
    const half = Math.sqrt(r * s);
    const side = (half * (s + r)) / (s - r);
    const areaNumerator = 2 * r * s * half;
    const areaDenominator = s - r;
    const height = areaNumerator / areaDenominator / half;
    const projectNear = ((height - r) * height) / side;
    const projectFar = ((height + s) * height) / side;
    assert(0 < projectNear && projectNear < side && side < projectFar);
    assert(Math.abs(side * side - half * half - height * height) < 1e-10);
    return {
      answer: m`$\overline{\mathrm{BC}}=${2 * half}$이고 삼각형의 넓이는 $\frac{${areaNumerator / 2}}{${areaDenominator / 2}}$이다.`,
      facts: [
        [m`\frac{${r}}{h-${r}}=\frac{${s}}{h+${s}}`],
        [
          `${s - r}h=${2 * r * s}`,
          `b=${half}`,
          m`\frac{${areaNumerator / 2}}{${areaDenominator / 2}}`,
        ],
      ],
    };
  },
});

export const perpendicularObservationTangents = m3({
  code: "m3-tangent-perpendicular-lines-two-observers",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "ABOPQX",
  title: "수직으로 만나는 두 접선의 반지름과 교점 위치",
  insight:
    "두 접선이 이루는 직각으로 생긴 여각 관계에서 반지름을 찾고, 수선의 발을 기준으로 접선분과 연장선을 구별한다.",
  content: m`중심이 $\mathrm{O}$인 한 원의 밖에 두 점 $\mathrm{A},\mathrm{B}$가 있다. 세 점은 한 직선에 $\mathrm{O},\mathrm{A},\mathrm{B}$ 순서로 놓이고 $\overline{\mathrm{OA}}=15$, $\overline{\mathrm{OB}}=20$이다. $\mathrm{A}$에서 접점 $\mathrm{P}$로 가는 접선과 $\mathrm{B}$에서 접점 $\mathrm{Q}$로 가는 접선이 점 $\mathrm{X}$에서 수직으로 만난다. 원의 반지름을 구하고 $\mathrm{X}$가 선분 $\overline{\mathrm{AP}},\overline{\mathrm{BQ}}$ 각각 위에 놓이는지 설명하시오.`,
  expected: m`반지름은 $12$이고, $\mathrm{X}$는 $\overline{\mathrm{BQ}}$ 위에 놓이며 $\overline{\mathrm{AP}}$ 위에는 놓이지 않는다.`,
  steps: [
    m`두 접선이 수직이므로 삼각형 $\mathrm{AXB}$는 $\mathrm{X}$에서 직각이다. $\mathrm{X}$에서 직선 $\overleftrightarrow{\mathrm{AB}}$에 내린 수선의 발은 빗변 $\overline{\mathrm{AB}}$의 내부에 있다. 따라서 $\mathrm{A},\mathrm{B}$에서 두 접선이 그 직선과 이루는 예각은 삼각형 $\mathrm{AXB}$의 나머지 두 각이고, 서로 여각이다.`,
    m`그 두 예각을 각각 $\alpha,\beta$, 반지름을 $r$라 한다. 접점에서 반지름과 접선은 수직이므로 $\sin\alpha=\frac{r}{15}$, $\sin\beta=\frac{r}{20}$이다. $\beta=90^{\circ}-\alpha$이므로 $\sin\beta=\cos\alpha$이고, 피타고라스 정리에 따라 $(\sin\alpha)^2+(\sin\beta)^2=1$이다. 두 비를 대입하면 $\frac{r^2}{225}+\frac{r^2}{400}=1$이다.`,
    m`두 분수를 정리하면 $r^2=144$이므로 양의 반지름은 $r=12$이다. 이때 직각삼각형들의 두 예각은 실제로 여각이다. $\mathrm{A},\mathrm{B}$에서 지름이 놓인 직선의 반대쪽에 접점을 하나씩 택하면 접선 두 직선이 수직으로 만난다.`,
    m`두 접점에서 직선 $\overleftrightarrow{\mathrm{OA}}$에 내린 수선의 발은 $\mathrm{O}$에서 $12$ 이내에 있다. 반면 $\mathrm{X}$의 수선의 발은 $\mathrm{A},\mathrm{B}$ 사이에 있다. 따라서 $\mathrm{X}$의 발은 $\mathrm{A}$에서 $\mathrm{P}$의 발과 반대 방향에 있어 $\mathrm{X}$는 선분 $\overline{\mathrm{AP}}$ 위에 없다.`,
    m`$\mathrm{B}$에서 보면 $\mathrm{X}$의 발은 $\mathrm{B}$와 $\mathrm{Q}$의 발 사이에 있다. 세 점 $\mathrm{B},\mathrm{X},\mathrm{Q}$는 같은 접선 위에 있으므로 $\mathrm{X}$는 선분 $\overline{\mathrm{BQ}}$의 내부에 있다.`,
  ],
  methods: [
    mark(
      m`삼각형 $\mathrm{AXB}$에서 두 예각이 여각임을 이용하여 $\frac{r^2}{225}+\frac{r^2}{400}=1$을 세우고 $r=12$를 구한다.`,
      "두 각이 여각임을 설명하거나 각을 반지름과 연결하는 두 삼각비를 구한다.",
      "여각인 두 각을 가진 직각삼각형을 서로 닮음으로 연결하여도 된다.",
      "두 접선이 수직이므로 두 원의 접점까지 반지름이 만드는 각을 모두 직각으로 둔다.",
    ),
    mark(
      m`$\mathrm{X}$의 수선의 발은 $\mathrm{A},\mathrm{B}$ 사이에 있고 두 접점의 발은 $\mathrm{O}$에서 $12$ 이내에 있음을 이용해 $\mathrm{X}$가 $\overline{\mathrm{BQ}}$ 위에만 놓임을 보인다.`,
      "두 선분 중 하나에서 교점이 놓이는지 근거와 함께 판단한다.",
      m`직각삼각형의 각을 비교하여 $\mathrm{B}$에서 $\mathrm{Q}$로 가는 도중에 교점을 만남을 보일 수 있다.`,
      "접선이 만나는 점은 해당 두 접선분 위에 모두 놓인다고 판단한다.",
    ),
  ],
  calculate(text) {
    const [a, b] = readNumbers(
      text,
      /\\mathrm\{OA\}\}=(\d+)\$, \$\\overline\{\\mathrm\{OB\}\}=(\d+)/u,
    );
    // For perpendicular tangent lines the product of the two unsigned
    // slopes is 1. Each squared slope is r² divided by its leg square.
    assert(0 < a && a < b);
    const radius = (a * b) / Math.hypot(a, b);
    const slopeA = radius / Math.sqrt(a ** 2 - radius ** 2);
    const slopeB = radius / Math.sqrt(b ** 2 - radius ** 2);
    const intersectionFoot = (slopeA * a + slopeB * b) / (slopeA + slopeB);
    const footA = radius ** 2 / a;
    const footB = radius ** 2 / b;
    assert(
      footA < a && footB < a && a < intersectionFoot && intersectionFoot < b,
    );
    assert(Math.abs(slopeA * slopeB - 1) < 1e-10);
    return {
      answer: m`반지름은 $${radius}$이고, $\mathrm{X}$는 $\overline{\mathrm{BQ}}$ 위에 놓이며 $\overline{\mathrm{AP}}$ 위에는 놓이지 않는다.`,
      facts: [
        [m`\frac{r^2}{${a * a}}+\frac{r^2}{${b * b}}=1`, `r=${radius}`],
        [`$${radius}$ 이내`, m`\overline{\mathrm{BQ}}`],
      ],
    };
  },
});

export const tangentRatioTwoCircles = m3({
  code: "m3-tangent-ratio-one-point-two-circles",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "ABP",
  title: "두 원에 그은 접선 길이의 비로 관측점 복원",
  insight:
    "한 점에서 두 원에 각각 그은 접선의 길이를 대조하고, 두 원 밖에 있어야 한다는 조건으로 이차방정식의 한 해를 제외한다.",
  content: m`원의 중심 $\mathrm{A},\mathrm{B}$ 사이의 거리는 $6$이고, $\mathrm{A}$를 중심으로 하는 원의 반지름은 $5$, $\mathrm{B}$를 중심으로 하는 원의 반지름은 $4$이다. 직선 $\overleftrightarrow{\mathrm{AB}}$ 위에서 두 원 모두의 바깥에 있는 점 $\mathrm{P}$를 찾는다. $\mathrm{P}$에서 $\mathrm{A}$ 쪽 원에 그은 접선의 길이가 $\mathrm{B}$ 쪽 원에 그은 접선의 길이의 $2$배이다. 조건을 만족하는 점의 개수와 각 점이 $\mathrm{A}$에서 얼마나 떨어져 어느 쪽에 있는지 설명하시오.`,
  expected: m`점은 $1$개이고 $\mathrm{B}$ 너머에서 $\mathrm{A}$까지의 거리가 $8+\sqrt{29}$이다.`,
  steps: [
    m`직선 $\overleftrightarrow{\mathrm{AB}}$를 수직선처럼 보고 $\mathrm{A}$의 위치를 $0$, $\mathrm{B}$의 위치를 $6$, $\mathrm{P}$의 위치를 $x$라 놓는다. 그러면 $\overline{\mathrm{AP}}=|x|$, $\overline{\mathrm{BP}}=|x-6|$이다. 두 원 바깥에 있다는 조건은 $|x|>5$와 $|x-6|>4$를 모두 만족하는 것이다.`,
    m`접선과 접점에서의 반지름이 수직이므로 두 접선 길이의 제곱은 각각 $x^2-25$, $(x-6)^2-16$이다. 첫째 접선의 길이가 둘째의 두 배이므로 $x^2-25=4\bigl((x-6)^2-16\bigr)$이다.`,
    m`식을 전개하고 $3$으로 나누면 $x^2-16x+35=0$이다. 따라서 $(x-8)^2=29$이고 $x=8-\sqrt{29}$ 또는 $x=8+\sqrt{29}$이다.`,
    m`$5<\sqrt{29}<6$이므로 작은 해는 $2$와 $3$ 사이에 있어 첫째 원의 내부에 있다. 큰 해는 $13$과 $14$ 사이에 있으므로 첫째 원의 반지름 $5$ 밖이며, $\mathrm{B}$에서도 $7$보다 멀어 둘째 원 밖이다.`,
    m`큰 해에서는 두 접선 길이가 모두 양수이므로 제곱의 비가 $4:1$이면 길이의 비는 실제로 $2:1$이다. 따라서 조건을 만족하는 점은 하나이고 $\mathrm{A}$에서 $\mathrm{B}$ 방향으로 가서 $\mathrm{B}$를 지난 곳에 있으며, $\mathrm{A}$까지의 거리는 $8+\sqrt{29}$이다.`,
  ],
  methods: [
    mark(
      m`두 원 밖에 놓이는 조건 $|x|>5$, $|x-6|>4$를 세우고 $x^2-25=4\bigl((x-6)^2-16\bigr)$을 도출한다.`,
      "한 원의 접선 길이 제곱을 구하거나 두 원 밖에 놓이는 조건을 바르게 적는다.",
      "원의 중심을 각각 기준으로 거리를 적어 두 접선 길이의 제곱비를 구해도 된다.",
      "길이의 비가 두 배이므로 제곱의 비도 두 배라고 둔다.",
    ),
    mark(
      m`$(x-8)^2=29$의 두 해를 구해 범위를 대조하고 $8+\sqrt{29}$인 점 한 곳만 실제 접선을 그을 수 있음을 보인다.`,
      "이차방정식을 풀지만 한 후보를 제외해야 하는 이유를 밝히지 않는다.",
      "먼저 두 원을 벗어나는 수직선 범위를 정한 뒤 그 안에 속하는 근만 골라도 된다.",
      "이차방정식의 두 근을 모두 답에 넣는다.",
    ),
  ],
  calculate(text) {
    const [d, r, s, multiple] = readNumbers(
      text,
      /거리는 \$(\d+)\$이고.*반지름은 \$(\d+)\$.*반지름은 \$(\d+)\$이다.*길이의 \$(\d+)\$배/u,
    );
    const ratioSquared = multiple * multiple;
    const a = ratioSquared - 1;
    const b = -2 * d * ratioSquared;
    const c = d * d * ratioSquared - s * s * ratioSquared + r * r;
    const axis = -b / (2 * a);
    const radical = (b * b - 4 * a * c) / (4 * a * a);
    assert(a > 0 && radical > 0 && Number.isInteger(radical));
    const choices = [axis - Math.sqrt(radical), axis + Math.sqrt(radical)];
    const outside = choices.filter(
      (x) => Math.abs(x) > r && Math.abs(x - d) > s,
    );
    assert(outside.length === 1 && outside[0] === choices[1] && outside[0] > d);
    return {
      answer: m`점은 $${outside.length}$개이고 $\mathrm{B}$ 너머에서 $\mathrm{A}$까지의 거리가 $${axis}+\sqrt{${radical}}$이다.`,
      facts: [
        [
          `|x|>${r}`,
          `|x-${d}|>${s}`,
          m`x^2-${r * r}=${ratioSquared}\bigl((x-${d})^2-${s * s}\bigr)`,
        ],
        [`(x-${axis})^2=${radical}`, m`${axis}+\sqrt{${radical}}`],
      ],
    };
  },
});
