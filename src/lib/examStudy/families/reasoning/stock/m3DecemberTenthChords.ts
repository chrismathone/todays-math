import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원과 현";

export const circumcentersAtThreeHeights = m3({
  code: "m3-chords-circumcenters-three-apex-heights",
  section,
  difficulty: "심화중",
  geometryPoints: "ABHOP",
  title: "같은 밑변에서 꼭짓점 높이에 따라 달라지는 원의 중심",
  insight:
    "꼭짓점의 높이와 반현의 길이를 비교하는 기준을 만들고, 원의 중심과 가장 짧은 반지름을 결정한다.",
  content: m`선분 $\overline{\mathrm{AB}}$의 길이는 $12$이고 중점은 $\mathrm{H}$이다. $\mathrm{H}$에서 시작하여 $\overline{\mathrm{AB}}$에 수직인 한 반직선 위에 점 $\mathrm{P}$를 잡는다. 세 점 $\mathrm{A},\mathrm{B},\mathrm{P}$를 지나는 원을 그릴 때, $\overline{\mathrm{HP}}$가 $4$, $6$, $9$인 경우 각각 원의 중심이 삼각형 $\mathrm{ABP}$의 안, 변 위, 밖 중 어디에 있는지 설명하시오. 또 세 경우 중 반지름이 가장 작은 경우의 반지름을 구하시오.`,
  expected: m`$\overline{\mathrm{HP}}$가 $4$이면 중심은 삼각형 밖, $6$이면 밑변 위, $9$이면 삼각형 안에 있다. 가장 작은 반지름은 높이가 $6$일 때의 $6$이다.`,
  steps: [
    m`원의 중심 $\mathrm{O}$는 현 $\overline{\mathrm{AB}}$의 수직이등분선 위에 있다. 그 직선에서 $\mathrm{H}$를 $0$, $\mathrm{P}$ 쪽을 양의 방향으로 두고 $\mathrm{O}$의 위치를 $x$, $\overline{\mathrm{HP}}$를 $h$라 한다.`,
    m`중심에서 $\mathrm{A}$와 $\mathrm{P}$까지의 거리는 같은 반지름이다. $\overline{\mathrm{AH}}=6$이므로 피타고라스 정리로 $x^2+36=(h-x)^2$이다. 이 식은 $x$가 음수이거나 $0$이어도 성립한다. 전개하면 $2hx=h^2-36$이다.`,
    m`$h=4$이면 $x=-\frac{5}{2}$이다. 중심이 밑변의 $\mathrm{P}$ 반대쪽에 있으므로 삼각형 밖에 있다. $h=6$이면 $x=0$이므로 중심은 밑변의 중점이다.`,
    m`$h=9$이면 $x=\frac{5}{2}$이다. $0<\frac{5}{2}<9$이므로 중심은 삼각형 안에 있는 선분 $\overline{\mathrm{HP}}$의 내부에 있다. 각 높이가 양수라 중심 위치를 정하는 식에는 하나의 해만 있다. 그 위치에서 $\mathrm{A}$와 $\mathrm{B}$까지의 거리가 같고, 방정식에 따라 $\mathrm{P}$까지의 거리도 같으므로 해당 원을 그릴 수 있다.`,
    m`반지름의 제곱이 $x^2+36$이므로 $x=0$인 경우가 가장 작다. 따라서 $\overline{\mathrm{HP}}=6$일 때 현이 지름이고 반지름은 $6$이다.`,
  ],
  methods: [
    mark(
      m`원의 중심을 현의 수직이등분선 위에 놓고 $x^2+36=(h-x)^2$에서 $2hx=h^2-36$을 얻는다.`,
      "원의 중심이 놓이는 직선을 찾거나 두 반지름의 제곱을 연결한다.",
      "반지름을 별도로 두고 두 식에서 반지름의 제곱을 없애도 된다.",
      "중심이 항상 삼각형과 같은 쪽에 있다고 가정한다.",
    ),
    mark(
      m`세 높이에서 $-\frac{5}{2},0,\frac{5}{2}$로 위치를 구분하고, $x=0$에서 반지름 $6$이 가장 작음을 보인다.`,
      "세 위치 중 두 곳을 근거로 분류하거나 최소 반지름을 바르게 구한다.",
      "중심이 밑변 위에 있을 때만 그 현이 지름임을 이용해도 된다.",
      "삼각형이 높아질수록 반지름이 언제나 커진다고 판단한다.",
    ),
  ],
  calculate(text) {
    const [base, low, equal, high] = readNumbers(
      text,
      /길이는 \$(\d+)\$.*\\mathrm\{HP\}\}\$가 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$/u,
    );
    const half = base / 2;
    // Evaluate the radii independently using the apex angle's sine.
    const results = [low, equal, high].map((h) => {
      const sideSquared = h * h + half * half;
      const radius = sideSquared / (2 * h);
      return { h, radius, center: h - radius };
    });
    const [first, second, third] = results;
    assert(
      first.center < 0 &&
        second.center === 0 &&
        0 < third.center &&
        third.center < high,
    );
    const smallest = Math.min(...results.map(({ radius }) => radius));
    assert(smallest === second.radius && first.center === -third.center);
    const magnitude = 2 * third.center;
    return {
      answer: m`$\overline{\mathrm{HP}}$가 $${low}$이면 중심은 삼각형 밖, $${equal}$이면 밑변 위, $${high}$이면 삼각형 안에 있다. 가장 작은 반지름은 높이가 $${equal}$일 때의 $${smallest}$이다.`,
      facts: [
        [`2hx=h^2-${half ** 2}`],
        [m`-\frac{${magnitude}}{2}`, m`\frac{${magnitude}}{2}`, "x=0"],
      ],
    };
  },
});

export const disjointRegularPolygons = m3({
  code: "m3-chords-disjoint-regular-polygons-marked-circle",
  section,
  difficulty: "심화중",
  title: "꼭짓점을 공유하지 않는 두 정다각형의 표시점 수",
  insight:
    "같은 길이의 현에서 일정한 간격을 찾아, 정삼각형과 정오각형이 한 점도 공유하지 않는 최소 배치를 구한다.",
  content:
    "원둘레에 같은 간격으로 표시점을 찍고, 표시점만 꼭짓점으로 쓰는 정삼각형과 정오각형을 하나씩 그린다. 두 도형의 꼭짓점이 서로 겹쳐서는 안 되지만 변은 교차해도 된다. 필요한 표시점의 최소 개수를 구하고, 그 최소 개수의 표시점에서 정삼각형 하나를 먼저 고정했을 때 그릴 수 있는 정오각형의 개수를 구하시오.",
  expected:
    "표시점은 최소 $30$개가 필요하고, 정삼각형을 고정하면 정오각형은 $3$가지이다.",
  steps: [
    "한 원에서 같은 길이의 현은 같은 길이의 짧은 호에 대응한다. 원둘레의 순서대로 정다각형의 꼭짓점을 이으면 이웃 꼭짓점 사이의 호 간격이 모두 같다. 한 간격만 반원보다 길다면 나머지 간격을 더한 것이 그 호의 짧은 쪽 길이인데, 나머지 간격 하나만으로 이미 그 길이와 같아져 불가능하기 때문이다.",
    "따라서 두 정다각형을 모두 그리려면 표시점의 개수가 $3$과 $5$의 공배수여야 한다. 처음 후보는 $15$개이다. 정삼각형의 한 꼭짓점을 $0$번으로 놓으면 나머지 두 꼭짓점은 $5$, $10$번이다.",
    "표시점이 $15$개일 때 정오각형 하나의 다섯 꼭짓점 번호는 모두 $3$으로 나눈 나머지가 같다. 그런데 $0,5,10$을 $3$으로 나눈 나머지는 $0,2,1$이라 세 나머지가 전부 나온다. 어느 정오각형을 그려도 이 세 점 중 하나와 겹친다.",
    "다음 공배수인 $30$개에서는 고정한 정삼각형의 꼭짓점이 $0,10,20$번이다. 이 번호들의 $6$으로 나눈 나머지는 $0,4,2$이다. 정오각형은 $6$칸마다 한 꼭짓점이 오므로 나머지가 $1,3,5$인 것만 정삼각형과 꼭짓점을 공유하지 않는다.",
    "따라서 표시점 $30$개에서 실제로 두 정다각형을 그릴 수 있으며 이것이 최소 개수이다. 서로 다른 나머지에서는 다섯 꼭짓점의 집합이 달라지므로 정오각형은 $3$가지이다.",
  ],
  methods: [
    mark(
      "$3$과 $5$의 공배수가 필요한 이유를 호 간격으로 설명하고, $15$개일 때 $0,2,1$의 세 나머지가 모두 나와 어떤 정오각형도 정삼각형과 겹침을 보인다.",
      "필요한 표시점의 개수가 공배수임을 밝힌다.",
      "표시점 $15$개에서 가능한 정오각형 세 가지를 모두 적어 점의 겹침을 직접 검사한다.",
      "최소공배수 $15$가 실제로 꼭짓점을 나누어 쓸 수 있는지 검사하지 않는다.",
    ),
    mark(
      "$30$개일 때 $0,10,20$번을 피하는 정오각형의 나머지 $1,3,5$를 구해 최소 $30$개와 $3$가지를 확정한다.",
      "$30$개로 가능한 정오각형 한 가지를 제시하지만 전체 개수를 설명하지 않는다.",
      "가능한 정오각형의 다섯 꼭짓점을 세 집합으로 직접 나열한다.",
      "같은 정오각형의 시작 꼭짓점을 바꾸어 여러 방법으로 센다.",
    ),
  ],
  calculate(text) {
    assert(
      text.includes("정삼각형") &&
        text.includes("정오각형") &&
        text.includes("겹쳐서는 안"),
    );
    const layouts = [15, 30].map((count) => {
      const triangle = [0, count / 3, (count / 3) * 2];
      const pentagons = Array.from({ length: count / 5 }, (_, first) =>
        Array.from({ length: 5 }, (_, i) => first + i * (count / 5)),
      );
      const disjoint = pentagons.filter((vertices) =>
        vertices.every((vertex) => !triangle.includes(vertex)),
      );
      return { count, triangle, disjoint };
    });
    assert(layouts[0].disjoint.length === 0 && layouts[1].disjoint.length > 0);
    const { count, triangle, disjoint } = layouts[1];
    const remainders = disjoint.map((vertices) => vertices[0]);
    return {
      answer: `표시점은 최소 $${count}$개가 필요하고, 정삼각형을 고정하면 정오각형은 $${disjoint.length}$가지이다.`,
      facts: [
        [layouts[0].triangle.map((vertex) => vertex % 3).join(",")],
        [triangle.join(","), remainders.join(",")],
      ],
    };
  },
});

export const archRiseRatio = m3({
  code: "m3-chords-two-arch-rises-common-radius",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCDMNO",
  title: "두 원호 높이의 비로 원의 반지름 복원",
  insight:
    "두 현의 반길이와 짧은 호까지의 높이를 이용해 공통 반지름을 다른 두 식으로 나타낸다.",
  content: m`한 원에서 길이가 각각 $12$, $16$인 두 현 $\overline{\mathrm{AB}},\overline{\mathrm{CD}}$가 있다. 각 현의 중점에서 그 현에 수직으로 짧은 호까지 잰 길이를 그 호의 높이라 한다. 짧은 호 $\mathrm{CD}$의 높이가 짧은 호 $\mathrm{AB}$의 높이의 $2$배일 때, 두 호의 높이와 원의 반지름을 구하시오.`,
  expected: m`짧은 호 $\mathrm{AB},\mathrm{CD}$의 높이는 각각 $2$, $4$이고 반지름은 $10$이다.`,
  steps: [
    "원의 반지름을 $r$, 짧은 호의 첫째 높이를 $h$라 하면 둘째 높이는 $2h$이다. 현의 수직이등분선은 원의 중심을 지나며, 현의 중점에서 짧은 호 쪽으로 가면 중심에서 멀어지는 방향이다. 따라서 중심에서 두 현까지의 거리는 각각 $r-h$, $r-2h$이다.",
    m`두 반현은 $6$과 $8$이다. 중심에서 현의 중점에 이은 수선, 반현과 반지름을 연결하여 피타고라스 정리를 쓰면 $r^2=(r-h)^2+36$, $r^2=(r-2h)^2+64$이다.`,
    "첫 식을 정리하면 $2rh=h^2+36$이고, 둘째 식을 정리해 두 항을 같은 양으로 맞추면 $2rh=2h^2+32$이다. 따라서 $h^2=4$이고 높이가 양수이므로 $h=2$이다.",
    m`둘째 높이는 $2h=4$이다. 첫 식에 $h=2$를 대입하면 $4r=40$이므로 $r=10$이다.`,
    m`이 원에서 중심 거리가 각각 $8$과 $6$인 현을 그으면 반현이 각각 $\sqrt{100-64}=6$, $\sqrt{100-36}=8$이다. 두 짧은 호의 높이도 $10-8=2$, $10-6=4$이므로 두 현이 실제로 조건을 만족한다.`,
  ],
  methods: [
    mark(
      "짧은 호의 높이를 $h,2h$로 두고 중심 거리 $r-h,r-2h$에서 $r^2=(r-h)^2+36$, $r^2=(r-2h)^2+64$를 세운다.",
      "짧은 호까지 잰 높이와 중심 거리의 관계를 한 현에서 올바르게 설명한다.",
      "호의 높이와 중심 거리를 원의 수직 단면에 표시하고 두 반현을 각각 구한다.",
      "현의 중점부터 짧은 호까지의 높이를 중점부터 중심까지의 거리로 사용한다.",
    ),
    mark(
      "$h^2=4$를 얻어 양의 높이 $2,4$와 $4r=40$에서 반지름 $10$을 구한다.",
      "두 높이나 반지름 중 하나를 바르게 구한다.",
      "첫째 호의 높이 대신 둘째 호의 높이를 미지수로 놓고 구한다.",
      "높이의 양수 조건을 무시하여 음수 해까지 포함한다.",
    ),
  ],
  calculate(text) {
    const [short, long, ratio] = readNumbers(
      text,
      /길이가 각각 \$(\d+)\$, \$(\d+)\$.*높이의 \$(\d+)\$배/u,
    );
    // Enumerate trial radii to reproduce the rises by direct square roots.
    assert(ratio > 1 && long > short && short > 0);
    const low = Math.floor(long / 2) + 1;
    const hits = Array.from({ length: long - low + 1 }, (_, i) => i + low)
      .map((radius) => ({
        radius,
        first: radius - Math.sqrt(radius * radius - (short * short) / 4),
        second: radius - Math.sqrt(radius * radius - (long * long) / 4),
      }))
      .filter(({ first, second }) => Math.abs(second - ratio * first) < 1e-10);
    assert(hits.length === 1);
    const [{ radius, first, second }] = hits;
    return {
      answer: m`짧은 호 $\mathrm{AB},\mathrm{CD}$의 높이는 각각 $${first}$, $${second}$이고 반지름은 $${radius}$이다.`,
      facts: [
        [
          `r^2=(r-h)^2+${short ** 2 / 4}`,
          `r^2=(r-${ratio}h)^2+${long ** 2 / 4}`,
        ],
        [`h^2=${first ** 2}`, `${2 * first}r=${2 * first * radius}`],
      ],
    };
  },
});
