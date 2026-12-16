import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원주각";

export const circlesOnTwoLegDiameters = m3({
  code: "m3-inscribed-two-leg-diameters-second-intersection",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCP",
  title: "직각삼각형의 두 직각변을 지름으로 하는 원의 교점",
  insight:
    "두 지름에 대한 원주각을 동시에 직각으로 만드는 점이 빗변 위의 수선의 발임을 보인다.",
  content: m`삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{BAC}=90^{\circ}$, $\overline{\mathrm{AB}}=6$, $\overline{\mathrm{AC}}=8$이다. $\overline{\mathrm{AB}}$를 지름으로 하는 원과 $\overline{\mathrm{AC}}$를 지름으로 하는 원을 그린다. 두 원이 $\mathrm{A}$를 제외하고 만나는 점이 있는지 판단하고, 있다면 그 점과 $\mathrm{A}$ 사이의 거리를 구하시오.`,
  expected: m`$\mathrm{A}$ 이외의 교점은 하나이고 $\mathrm{A}$까지의 거리는 $\frac{24}{5}$이다.`,
  steps: [
    m`$\mathrm{A}$와 다른 공통점이 있다면 그 점을 $\mathrm{P}$라 한다. $\mathrm{B}$는 둘째 원에, $\mathrm{C}$는 첫째 원에 속하지 않는다. 두 직각변의 지름에 대한 원주각으로 $\angle\mathrm{APB}=\angle\mathrm{APC}=90^{\circ}$이다.`,
    m`같은 점 $\mathrm{P}$에서 직선 $\overleftrightarrow{\mathrm{AP}}$에 수직인 두 직선은 같은 직선이다. 따라서 $\mathrm{B},\mathrm{P},\mathrm{C}$는 한 직선 위에 있고, $\mathrm{P}$는 $\mathrm{A}$에서 빗변에 내린 수선의 발이다. 이 수선의 발은 하나뿐이다.`,
    m`반대로 $\mathrm{A}$에서 빗변에 내린 수선의 발은 빗변의 내부에 있다. 이 수선의 발을 사용하면 $\angle\mathrm{APB}$와 $\angle\mathrm{APC}$가 모두 직각이다. 직각삼각형의 세 꼭짓점은 빗변을 지름으로 하는 원 위에 있으므로, 수선의 발은 두 원에 모두 속한다.`,
    m`피타고라스 정리로 $\overline{\mathrm{BC}}=\sqrt{6^2+8^2}=10$이다. 삼각형 넓이는 두 직각변을 사용하면 $\frac{6\cdot8}{2}=24$이고, 빗변을 밑변으로 사용하면 $\frac{10\overline{\mathrm{AP}}}{2}$이다.`,
    m`따라서 $10\overline{\mathrm{AP}}=48$이고 $\overline{\mathrm{AP}}=\frac{24}{5}$이다. 이 수선의 발이 유일한 추가 교점이다.`,
  ],
  methods: [
    mark(
      m`$\angle\mathrm{APB}=\angle\mathrm{APC}=90^{\circ}$에서 교점이 빗변에 내린 수선의 발이어야 함을 보이고, 그 발이 실제 두 원 위에 있음을 설명한다.`,
      "지름에 대한 원주각이 직각임을 두 원 중 하나에 바르게 적용한다.",
      "빗변 위의 수선의 발을 먼저 만들고 두 지름에 대한 직각 조건의 역을 적용한다.",
      "서로 다른 두 지름에 대한 각이 직각이면 두 각의 꼭짓점도 달라야 한다고 본다.",
    ),
    mark(
      m`빗변 길이 $10$과 넓이 관계 $10\overline{\mathrm{AP}}=48$을 이용해 $\overline{\mathrm{AP}}=\frac{24}{5}$를 얻는다.`,
      "빗변 길이나 빗변을 밑변으로 한 넓이식을 구한다.",
      "빗변 위에 생기는 작은 두 직각삼각형의 닮음을 이용해 높이를 구한다.",
      "원 둘의 반지름만 더하여 교점까지의 거리로 놓는다.",
    ),
  ],
  calculate(text) {
    const [a, b] = readNumbers(
      text,
      /\\mathrm\{AB\}\}=(\d+)\$.*\\mathrm\{AC\}\}=(\d+)/u,
    );
    // With the legs on coordinate axes, the two circle equations give
    // x²+y²=ax=by. Substitute one linear equation into the other.
    const sum = a * a + b * b;
    const x = (a * b * b) / sum;
    const y = (b * a * a) / sum;
    assert(a > 0 && b > 0 && a * x === b * y);
    assert(Math.abs(x * x + y * y - a * x) < 1e-10);
    const hypotenuse = Math.sqrt(sum);
    const numerator = (a * b) / 2;
    const denominator = hypotenuse / 2;
    return {
      answer: m`$\mathrm{A}$ 이외의 교점은 하나이고 $\mathrm{A}$까지의 거리는 $\frac{${numerator}}{${denominator}}$이다.`,
      facts: [
        [m`\angle\mathrm{APB}=\angle\mathrm{APC}=90^{\circ}`],
        [
          m`${hypotenuse}\overline{\mathrm{AP}}=${a * b}`,
          m`\frac{${numerator}}{${denominator}}`,
        ],
      ],
    };
  },
});

export const exteriorBisectorOnCircle = m3({
  code: "m3-inscribed-exterior-bisector-arc-endpoint",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCDE",
  title: "내각과 외각의 이등분선으로 다시 만나는 원 위의 점",
  insight:
    "외각 이등분선이 내각 이등분선과 수직임을 이용하여, 외각 이등분선의 교점을 지름 반대편에서 찾는다.",
  content: m`삼각형 $\mathrm{ABC}$의 세 꼭짓점은 한 원 위에 있고 $\angle\mathrm{ABC}=70^{\circ}$, $\angle\mathrm{ACB}=50^{\circ}$이다. $\mathrm{A}$에서의 내각의 이등분선이 원과 다시 만나는 점을 $\mathrm{D}$라 한다. $\mathrm{A}$에서의 외각의 이등분선이 놓인 직선이 원과 다시 만나는 점을 $\mathrm{E}$라 한다. 원둘레를 세 꼭짓점으로 나눈 호 중 $\mathrm{E}$가 호 $\mathrm{CA}$와 호 $\mathrm{AB}$ 중 어디에 있는지 설명하고, $\angle\mathrm{EBA}$를 구하시오.`,
  expected: m`$\mathrm{E}$는 세 꼭짓점이 나눈 호 $\overset{\frown}{\mathrm{CA}}$ 위에 있으며 $\angle\mathrm{EBA}=10^{\circ}$이다.`,
  steps: [
    m`삼각형의 내각의 합을 이용하면 $\angle\mathrm{BAC}=60^{\circ}$이다. 내각의 이등분선이 $\mathrm{A}$에서 각각 $30^{\circ}$인 두 각을 만들므로, $\mathrm{A}$를 포함하지 않는 호 $\mathrm{BC}$에서 $\mathrm{D}$가 나누는 두 호의 중심각은 각각 $60^{\circ}$이다.`,
    m`이웃한 내각과 외각의 합이 $180^{\circ}$이므로 그 이등분선이 놓인 두 직선은 서로 수직이다. 따라서 $\angle\mathrm{DAE}=90^{\circ}$이고 $\overline{\mathrm{DE}}$는 지름이다.`,
    m`$\mathrm{C}$에서 $\mathrm{A}$를 거쳐 $\mathrm{B}$ 방향으로 잇는 나머지 호에 포함된 호 $\mathrm{CA}$의 중심각은 $140^{\circ}$이다. $\mathrm{D}$에서 $\mathrm{C}$ 쪽으로 $180^{\circ}$를 가면 $\mathrm{C}$를 지나 $120^{\circ}$만큼 더 간 점이 $\mathrm{E}$이다. $120<140$이므로 $\mathrm{E}$는 $\mathrm{B}$를 포함하지 않는 호 $\mathrm{CA}$ 안에 있다.`,
    m`$\mathrm{E}$에서 $\mathrm{A}$까지 남은 호의 중심각은 $140^{\circ}-120^{\circ}=20^{\circ}$이다. 이 호에는 $\mathrm{B}$가 없으므로 $\angle\mathrm{EBA}=20^{\circ}\div2=10^{\circ}$이다.`,
    m`반대로 $\mathrm{D}$와 지름 양 끝에 있는 점을 택하면 그 점은 $\mathrm{A}$와 다르고, 지름에 대한 원주각에 의해 그 점을 향하는 직선은 내각 이등분선과 수직이다. 따라서 그 점이 실제 외각 이등분선 위의 유일한 다른 교점이다.`,
  ],
  methods: [
    mark(
      m`내각의 이등분선으로 두 호의 중심각 $60^{\circ}$를 구하고 $\angle\mathrm{DAE}=90^{\circ}$에서 $\overline{\mathrm{DE}}$가 지름임을 밝힌다.`,
      "내각 이등분선이 나누는 호 또는 두 이등분선의 수직 관계를 구한다.",
      "내각의 절반과 외각의 절반을 더해 직각임을 보인다.",
      "두 이등분선이 서로 평행하다고 보거나 외각을 내각의 크기와 같다고 둔다.",
    ),
    mark(
      m`$120<140$에서 $\mathrm{E}$가 호 $\mathrm{CA}$ 안에 있음을 설명하고, $140^{\circ}-120^{\circ}=20^{\circ}$에서 원주각 $10^{\circ}$를 구한다.`,
      "점의 위치나 원주각 중 하나를 근거와 함께 구한다.",
      "지름이 나누는 두 반원을 반대 방향으로 따라가도 된다.",
      m`중심각 $20^{\circ}$를 원주각과 같은 크기로 적는다.`,
    ),
  ],
  calculate(text) {
    const [b, c] = readNumbers(
      text,
      /\\angle\\mathrm\{ABC\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{ACB\}=(\d+)\^\{\\circ\}/u,
    );
    const a = 180 - b - c;
    const B = 2 * c;
    const C = B + 2 * a;
    const E = B + a + 180;
    assert(a > 0 && E > C && E < 360 && B > 0);
    const measure = (360 - E) / 2;
    return {
      answer: m`$\mathrm{E}$는 세 꼭짓점이 나눈 호 $\overset{\frown}{\mathrm{CA}}$ 위에 있으며 $\angle\mathrm{EBA}=${measure}^{\circ}$이다.`,
      facts: [
        [m`${a}^{\circ}`, m`\angle\mathrm{DAE}=90^{\circ}`],
        [
          `${E - C}<${2 * b}`,
          m`${2 * b}^{\circ}-${E - C}^{\circ}=${2 * measure}^{\circ}`,
        ],
      ],
    };
  },
});

export const reflectedViewpointsAcrossChord = m3({
  code: "m3-inscribed-reflect-viewpoints-across-chord",
  section,
  difficulty: "심화중",
  geometryPoints: "ABHOPQR",
  title: "현을 접는 선으로 삼을 때 두 관찰점의 안팎",
  insight:
    "원주각으로 중심이 놓인 쪽을 찾고, 현에 대한 대칭으로 옮긴 원의 중심과 원래 중심까지의 거리를 비교한다.",
  content: m`길이가 $12$인 현 $\overline{\mathrm{AB}}$가 한 원을 두 호로 나눈다. 긴 호 내부의 점 $\mathrm{P}$에서 $\angle\mathrm{APB}=30^{\circ}$이다. 짧은 호 내부의 점 $\mathrm{Q}$도 하나 고른다. 직선 $\overleftrightarrow{\mathrm{AB}}$에 대하여 $\mathrm{P}$와 $\mathrm{Q}$를 각각 대칭이동한 점이 원의 내부와 외부 중 어디에 놓이는지 설명하고, 원래 원과 대칭이동한 원의 중심 사이 거리도 구하시오.`,
  expected: m`$\mathrm{P}$의 대칭점은 원의 밖, $\mathrm{Q}$의 대칭점은 원의 안에 있고 중심 사이 거리는 $12\sqrt{3}$이다.`,
  steps: [
    m`원래 중심을 $\mathrm{O}$라 한다. $\angle\mathrm{APB}=30^{\circ}$이므로 이 원주각이 보는 짧은 호의 중심각은 $60^{\circ}$이다. 두 반지름과 현이 만드는 삼각형 $\mathrm{OAB}$는 정삼각형이므로 반지름은 $12$이다.`,
    m`그 삼각형의 높이는 현의 중점 $\mathrm{H}$에서 중심까지의 거리이다. $\overline{\mathrm{OH}}=\sqrt{12^2-6^2}=6\sqrt{3}$이다. 짧은 호는 반원보다 작아서 현이 나눈 두 부분 중 작은 쪽의 경계에 있다. 따라서 $\mathrm{O}$는 긴 호에 놓인 $\mathrm{P}$와 같은 쪽에 있다.`,
    m`대칭이동한 중심을 $\mathrm{R}$이라 하면 대칭이동한 원의 반지름도 $12$이고, 직선 $\overleftrightarrow{\mathrm{AB}}$는 $\overline{\mathrm{OR}}$의 수직이등분선이다. 따라서 중심 사이 거리는 $2\cdot6\sqrt{3}=12\sqrt{3}$이다.`,
    m`$\mathrm{P}$의 대칭점은 직선의 $\mathrm{R}$ 쪽에 있어서 $\mathrm{O}$보다 $\mathrm{R}$에 더 가깝다. 그 점은 대칭이동한 원 위에 있으므로 $\mathrm{R}$까지 거리가 $12$이다. $\mathrm{O}$까지는 $12$보다 멀어 원래 원 밖에 있다.`,
    m`$\mathrm{Q}$의 대칭점은 반대로 직선의 $\mathrm{O}$ 쪽에 있다. 그 점에서 $\mathrm{R}$까지는 $12$이고 $\mathrm{O}$까지는 $12$보다 짧아서 원래 원 안에 있다. 두 점은 호의 내부에서 골랐으므로 대칭축에 놓이는 끝점의 경우는 생기지 않는다.`,
  ],
  methods: [
    mark(
      m`짧은 호의 중심각 $60^{\circ}$와 삼각형 $\mathrm{OAB}$로 반지름을 구하고 $\overline{\mathrm{OH}}=\sqrt{12^2-6^2}=6\sqrt{3}$에서 두 중심 거리 $12\sqrt{3}$을 얻는다.`,
      "중심각과 반지름을 구하거나 중심에서 대칭축까지의 거리를 옳게 구한다.",
      "두 합동인 직각삼각형을 사용하여 두 중심 거리의 절반을 구한다.",
      "현이 지름이라고 보아 원래 중심과 대칭 중심이 겹친다고 판단한다.",
    ),
    mark(
      m`대칭점에서 $\mathrm{R}$까지 거리가 $12$임을 이용하여 $\mathrm{O}$까지 $12$보다 멀거나 $12$보다 짧은 경우를 모두 설명한다.`,
      "두 대칭점 중 하나가 원 안 또는 밖에 있는 이유를 옳게 설명한다.",
      "원의 두 중심까지의 제곱 거리의 차를 직선의 양쪽에서 비교한다.",
      "대칭점은 반드시 원래 원의 둘레에 남는다고 본다.",
    ),
  ],
  calculate(text) {
    const [chord, angle] = readNumbers(
      text,
      /길이가 \$(\d+)\$인 현.*\\angle\\mathrm\{APB\}=(\d+)\^\{\\circ\}/u,
    );
    assert(angle === 30 && chord > 0);
    const radius = chord;
    const centerHeightSquared = radius ** 2 - (chord / 2) ** 2;
    const coefficient = radius / 2;
    assert(centerHeightSquared === 3 * coefficient ** 2);
    // Put the chord at y=0 and the original center at +h. Reflecting
    // (x,y) changes its squared distance to that center by 4hy.
    const yLong = Math.sqrt(centerHeightSquared) + radius;
    const yShort = Math.sqrt(centerHeightSquared) - radius;
    assert(yLong > 0 && yShort < 0);
    return {
      answer: m`$\mathrm{P}$의 대칭점은 원의 밖, $\mathrm{Q}$의 대칭점은 원의 안에 있고 중심 사이 거리는 $${2 * coefficient}\sqrt{3}$이다.`,
      facts: [
        [
          m`${2 * angle}^{\circ}`,
          m`\sqrt{${radius}^2-${chord / 2}^2}=${coefficient}\sqrt{3}`,
          m`${2 * coefficient}\sqrt{3}`,
        ],
        [
          m`$\mathrm{R}$까지 거리가 $${radius}$`,
          `$${radius}$보다 멀`,
          `$${radius}$보다 짧`,
        ],
      ],
    };
  },
});

export const angleThresholdOnRay = m3({
  code: "m3-inscribed-right-angle-threshold-on-ray",
  section,
  difficulty: "심화중",
  geometryPoints: "ABHP",
  title: "원 둘레를 벗어나는 관찰점의 직각 경계",
  insight:
    "지름에 대한 원주각이 직각인 한 자리를 찾고, 빗변과 수선의 발 순서로 예각과 둔각이 나오는 전체 구간을 가른다.",
  content: m`두 점 $\mathrm{A},\mathrm{B}$ 사이 거리는 $12$이다. $\mathrm{A}$에서 출발하여 반직선 $\overrightarrow{\mathrm{AB}}$와 $30^{\circ}$를 이루는 반직선에서, $\mathrm{A}$와 다른 점 $\mathrm{P}$를 움직인다. $\angle\mathrm{APB}$가 둔각, 직각, 예각인 경우를 $\overline{\mathrm{AP}}$의 범위로 각각 구하고, 그런 구간이 빠짐없이 정해지는 이유를 설명하시오.`,
  expected: m`$0<\overline{\mathrm{AP}}<6\sqrt{3}$이면 둔각, $\overline{\mathrm{AP}}=6\sqrt{3}$이면 직각, $\overline{\mathrm{AP}}>6\sqrt{3}$이면 예각이다.`,
  steps: [
    m`$\angle\mathrm{APB}$가 $90^{\circ}$이면 $\mathrm{P}$는 $\overline{\mathrm{AB}}$를 지름으로 하는 원 위에 있다. 반대로 그 원 위에서 지름의 양 끝이 아닌 점을 잡으면 지름을 보는 원주각이 직각이다.`,
    m`$\mathrm{B}$에서 점 $\mathrm{P}$가 움직이는 직선에 내린 수선의 발을 $\mathrm{H}$라 한다. 반직선이 만드는 각이 $30^{\circ}$인 예각이므로 $\mathrm{H}$는 그 반직선 위에 있다. 직각삼각형 $\mathrm{AHB}$에서 $\overline{\mathrm{AH}}=12\cos30^{\circ}=6\sqrt{3}$이다.`,
    m`$\mathrm{P}$가 $\mathrm{A},\mathrm{H}$ 사이에 있으면 반직선 $\overrightarrow{\mathrm{PA}}$와 $\overrightarrow{\mathrm{PH}}$는 반대 방향이다. $\angle\mathrm{HPB}$는 직각삼각형 $\mathrm{HPB}$의 예각이므로 $\angle\mathrm{APB}=180^{\circ}-\angle\mathrm{HPB}$는 둔각이다.`,
    m`$\mathrm{P}$가 $\mathrm{H}$와 같으면 직각이고 $\mathrm{H}$를 지나면 $\overrightarrow{\mathrm{PA}}$가 $\overrightarrow{\mathrm{PH}}$와 같은 방향이라 $\angle\mathrm{APB}=\angle\mathrm{HPB}$는 예각이다.`,
    m`$\mathrm{P}$가 움직이는 반직선에서 $\mathrm{A}$는 제외되므로, 세 범위 $0<\overline{\mathrm{AP}}<6\sqrt{3}$, $\overline{\mathrm{AP}}=6\sqrt{3}$, $\overline{\mathrm{AP}}>6\sqrt{3}$가 가능한 위치를 빠짐없이 나눈다.`,
  ],
  methods: [
    mark(
      m`지름에 대한 직각의 조건을 이용해 수선의 발을 찾고 $\overline{\mathrm{AH}}=12\cos30^{\circ}=6\sqrt{3}$을 구한다.`,
      "직각이 되는 자리가 수선의 발이라는 이유를 제시한다.",
      m`직각삼각형에서 $30^{\circ}$의 세 변의 길이 비로 경계 거리를 구한다.`,
      "지름의 길이 $12$를 반직선 위의 직각 경계로 사용한다.",
    ),
    mark(
      m`$\mathrm{P}$가 수선의 발을 지나기 전과 지난 뒤의 두 반직선 방향을 비교해 둔각·직각·예각 범위를 빠짐없이 구한다.`,
      "둔각이나 예각 중 하나의 범위를 바른 근거와 함께 제시한다.",
      "지름인 원의 안과 밖에서 보는 각을 외각 관계로 비교한다.",
      "수선의 발을 지나기 전과 지난 뒤의 각을 서로 바꾸어 쓴다.",
    ),
  ],
  calculate(text) {
    const [length, angle] = readNumbers(
      text,
      /거리는 \$(\d+)\$.*\$(\d+)\^\{\\circ\}\$를 이루/u,
    );
    assert(length > 0 && angle === 30);
    const coefficient = length / 2;
    // Use the chord diameter circle: a point at ray coordinate t
    // yields signed power t² − 2·projection(O)·t. The second zero is H.
    const projection = (length / 2) * Math.cos((angle * Math.PI) / 180);
    assert(Math.abs(2 * projection - coefficient * Math.sqrt(3)) < 1e-10);
    return {
      answer: m`$0<\overline{\mathrm{AP}}<${coefficient}\sqrt{3}$이면 둔각, $\overline{\mathrm{AP}}=${coefficient}\sqrt{3}$이면 직각, $\overline{\mathrm{AP}}>${coefficient}\sqrt{3}$이면 예각이다.`,
      facts: [
        [
          m`\overline{\mathrm{AH}}=${length}\cos${angle}^{\circ}=${coefficient}\sqrt{3}`,
        ],
        ["둔각", "직각", "예각"],
      ],
    };
  },
});
