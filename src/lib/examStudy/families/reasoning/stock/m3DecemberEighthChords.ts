import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const chordsFromDiameterEnds = m3({
  code: "m3-chords-from-opposite-diameter-ends",
  section: "원과 현",
  difficulty: "심화상",
  geometryPoints: "ABCDHJMNO",
  title: "지름의 양 끝에서 그은 두 현의 교차와 중점 거리",
  insight:
    "같은 길이의 두 현을 지름에 대한 위치로 나누고, 가운데를 기준으로 끝과 중점의 순서가 어떻게 달라지는지 비교한다.",
  content: m`반지름이 $5$인 원에서 $\overline{\mathrm{AC}}$는 지름이다. 원 위의 점 $\mathrm{B},\mathrm{D}$를 골라 $\overline{\mathrm{AB}}=\overline{\mathrm{CD}}=8$인 두 현을 긋고, 그 중점을 각각 $\mathrm{M},\mathrm{N}$이라 한다. $\overline{\mathrm{MN}}$의 가능한 길이를 모두 구하고, 각 경우에 두 현 자체가 교차하는지 설명하시오.`,
  expected: m`$\overline{\mathrm{MN}}=\frac{18}{5}$이면 두 현이 교차하고, $\overline{\mathrm{MN}}=6$이면 교차하지 않는다.`,
  steps: [
    m`중심을 $\mathrm{O}$라 하면 $\overline{\mathrm{OM}}$은 첫째 현에 수직이다. $\overline{\mathrm{AM}}=4$, $\overline{\mathrm{AO}}=5$이므로 $\overline{\mathrm{OM}}=3$이다. 다른 쪽 끝점은 지름의 끝을 중심으로 하는 반지름 $8$인 원과 주어진 원의 교점이다. 두 반지름의 차와 합 사이에 중심 거리 $5$가 있으므로 교점은 두 개이며, 지름이 놓인 직선에 대해 서로 대칭이다.`,
    m`$\mathrm{B},\mathrm{D}$가 지름의 서로 반대쪽이면 중심을 기준으로 $180^{\circ}$ 돌려 첫째 현을 둘째 현과 겹칠 수 있다. 중점 $\mathrm{M},\mathrm{N}$도 중심에 대해 대칭이므로 $\overline{\mathrm{MN}}=2\cdot3=6$이다. 두 현은 지름의 서로 다른 쪽에 놓이고 지름 위의 끝도 서로 달라 교차하지 않는다.`,
    m`같은 쪽이면 두 현은 $\overline{\mathrm{AC}}$의 수직이등분선에 대해 대칭이다. $\mathrm{M}$에서 지름에 내린 수선의 발을 $\mathrm{H}$라 한다. 직각삼각형 $\mathrm{AHM}$과 $\mathrm{AMO}$는 $\mathrm{A}$의 각이 같으므로 $\overline{\mathrm{AH}}=4\cdot\frac{4}{5}=\frac{16}{5}$이다.`,
    m`따라서 $\mathrm{H}$는 $\mathrm{A}$와 $\mathrm{O}$ 사이에 있다. 두 중점은 지름에 평행한 한 직선 위에서 대칭이므로 $\overline{\mathrm{MN}}=2\left(5-\frac{16}{5}\right)=\frac{18}{5}$이다.`,
    m`$\mathrm{B}$의 수선의 발을 $\mathrm{J}$라 하면 $\overline{\mathrm{AJ}}=2\overline{\mathrm{AH}}=\frac{32}{5}>5$이다. 따라서 $\mathrm{A}$와 $\mathrm{B}$는 지름의 수직이등분선 양쪽에 있고 첫째 현의 내부가 이 직선을 지난다. 반사하면 그 교점은 그대로이고 둘째 현에도 놓이므로 두 현이 교차한다.`,
  ],
  methods: [
    mark(
      m`반현과 반지름으로 $\overline{\mathrm{OM}}=3$을 구하고, 두 현이 지름의 반대쪽일 때 점대칭에서 $\overline{\mathrm{MN}}=2\cdot3=6$과 교차하지 않음을 보인다.`,
      "중심에서 중점까지의 거리나 반대쪽의 교차 여부를 근거와 함께 구한다.",
      "두 현을 방향이 반대인 평행한 현으로 보고 중심 거리를 두 배로 해도 된다.",
      "지름의 반대쪽에 놓인 두 현이 지름에서 서로 만난다고 본다.",
    ),
    mark(
      m`$\overline{\mathrm{AH}}=\frac{16}{5}$에서 $\overline{\mathrm{MN}}=\frac{18}{5}$를 구하고, $\frac{32}{5}>5$로 대칭축을 지나는 실제 현의 교차를 설명한다.`,
      "같은 쪽의 중점 거리나 교차 중 하나를 근거와 함께 구한다.",
      "대칭축을 기준으로 두 끝점이 놓이는 위치를 비교한다.",
      "두 현을 연장한 직선의 교점만 확인하고 현 자체의 교차를 확인하지 않는다.",
    ),
  ],
  calculate(text) {
    const [radius, chord] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\mathrm\{CD\}\}=(\d+)/u,
    );
    // Subtract the squared distances of B from A and the center to
    // reconstruct its projection onto the diameter.
    const projectionTimesRadius = chord ** 2 / 2;
    const endpointOffset = projectionTimesRadius - radius ** 2;
    const heightSquaredTimesRadiusSquared =
      chord ** 2 * radius ** 2 - projectionTimesRadius ** 2;
    const centerDistance = Math.sqrt(radius ** 2 - (chord / 2) ** 2);
    const midpointGapNumerator = 2 * radius ** 2 - projectionTimesRadius;
    assert(heightSquaredTimesRadiusSquared > 0 && midpointGapNumerator > 0);
    assert(endpointOffset > 0 && centerDistance > 0);
    assert(Number.isInteger(projectionTimesRadius / 2));
    return {
      answer: m`$\overline{\mathrm{MN}}=\frac{${midpointGapNumerator}}{${radius}}$이면 두 현이 교차하고, $\overline{\mathrm{MN}}=${2 * centerDistance}$이면 교차하지 않는다.`,
      facts: [
        [
          m`\overline{\mathrm{OM}}=${centerDistance}`,
          m`2\cdot${centerDistance}=${2 * centerDistance}`,
        ],
        [
          m`\frac{${projectionTimesRadius / 2}}{${radius}}`,
          m`\frac{${midpointGapNumerator}}{${radius}}`,
          m`\frac{${projectionTimesRadius}}{${radius}}>${radius}`,
        ],
      ],
    };
  },
});

export const integerInscribedRectangles = m3({
  code: "m3-chords-integer-inscribed-rectangle-sides",
  section: "원과 현",
  difficulty: "심화상",
  title: "한 원에 내접하는 정수 변 직사각형의 넓이 비교",
  insight:
    "서로 평행한 맞은편 현에서 원의 중심이 직사각형의 중심임을 보이고, 가능한 정수 변의 길이를 빠짐없이 찾는다.",
  content: m`반지름이 $\frac{\sqrt{65}}{2}$인 원 안에 네 꼭짓점이 모두 원 위에 놓이는 직사각형을 그린다. 가로와 세로가 모두 양의 정수인 직사각형의 변 길이 조합을 모두 구하고, 그중 넓이가 가장 큰 경우의 넓이와 둘레를 구하시오. 가로와 세로만 바꾼 조합은 같은 것으로 본다.`,
  expected:
    "$(1,8)$과 $(4,7)$이 가능하다. 가장 큰 넓이는 $28$이고 그때의 둘레는 $22$이다.",
  steps: [
    m`직사각형에서 서로 마주 보는 두 변은 길이가 같은 평행한 현이다. 원의 중심은 두 현의 수직이등분선 위에 있고 두 현까지의 거리도 같다. 그러므로 원의 중심은 마주 보는 두 변의 중점을 잇는 선분의 중점, 곧 직사각형의 중심이다.`,
    m`따라서 직사각형의 대각선은 원의 지름이고 길이는 $\sqrt{65}$이다. 짧은 변을 $a$, 긴 변을 $b$라 하면 피타고라스 정리로 $a^2+b^2=65$이며 $1\le a\le b$이다. $2a^2\le65$이므로 $a$는 $1$부터 $5$까지이다.`,
    m`$a$가 $1,2,3,4,5$일 때 $b^2$는 각각 $64,61,56,49,40$이다. 이 중 정수의 제곱인 것은 $64$와 $49$이므로 $(a,b)=(1,8)$ 또는 $(4,7)$이다. 둘 다 $a\le b$를 만족한다.`,
    m`두 조합 각각으로 직사각형을 그려 대각선의 교점을 원의 중심에 맞추면 네 꼭짓점은 그 중심에서 거리 $\frac{\sqrt{65}}{2}$만큼 떨어진다. 따라서 둘 다 실제로 같은 원에 내접할 수 있다.`,
    m`두 넓이는 $1\cdot8=8$, $4\cdot7=28$이므로 가장 큰 넓이는 $28$이다. 그때 변의 길이는 $4$와 $7$이므로 둘레는 $2(4+7)=22$이다.`,
  ],
  methods: [
    mark(
      m`두 현의 중점과 중심까지의 같은 거리를 이용해 대각선이 지름임을 설명하고 $a^2+b^2=65$, $2a^2\le65$를 얻는다.`,
      "지름과 대각선의 관계 또는 짧은 변의 범위를 근거와 함께 구한다.",
      "직사각형의 대각선 교점이 네 꼭짓점에서 같은 거리에 있음을 먼저 보여도 된다.",
      "직사각형의 한 변을 원의 지름이라고 놓는다.",
    ),
    mark(
      m`$64,61,56,49,40$을 확인해 두 조합을 모두 얻고 $4\cdot7=28$, $2(4+7)=22$를 구한다.`,
      "두 조합을 찾되 빠짐없음을 보이지 않거나 넓이와 둘레 중 하나만 맞힌다.",
      "긴 변의 제곱부터 비교해도 되며 두 조합이 모두 그려짐을 설명한다.",
      "변 길이가 정수여야 한다는 조건을 빼고 정사각형을 고른다.",
    ),
  ],
  calculate(text) {
    const [diameterSquared, divisor] = readNumbers(
      text,
      /반지름이 \$\\frac\{\\sqrt\{(\d+)\}\}\{(\d+)\}\$/u,
    );
    assert(divisor === 2);
    // Test all positive unequal or equal integer side pairs using the
    // four distances from the rectangle's diagonal intersection.
    const upper = Math.floor(Math.sqrt(diameterSquared));
    const pairs = Array.from({ length: upper }, (_, i) => i + 1).flatMap((a) =>
      Array.from({ length: upper - a + 1 }, (_, i) => a + i)
        .filter((b) => a * a + b * b === diameterSquared)
        .map((b) => ({ a, b, area: a * b })),
    );
    assert.deepEqual(
      pairs.map(({ a, b }) => [a, b]),
      [
        [1, 8],
        [4, 7],
      ],
    );
    const largest = pairs.reduce((x, y) => (x.area >= y.area ? x : y));
    const perimeter = 2 * (largest.a + largest.b);
    const limit = Math.floor(Math.sqrt(diameterSquared / 2));
    return {
      answer: `$${pairs.map(({ a, b }) => `(${a},${b})`).join("$과 $")}$이 가능하다. 가장 큰 넓이는 $${largest.area}$이고 그때의 둘레는 $${perimeter}$이다.`,
      facts: [
        [`a^2+b^2=${diameterSquared}`, m`2a^2\le${diameterSquared}`],
        [
          Array.from(
            { length: limit },
            (_, i) => diameterSquared - (i + 1) ** 2,
          ).join(","),
          m`${largest.a}\cdot${largest.b}=${largest.area}`,
          `2(${largest.a}+${largest.b})=${perimeter}`,
        ],
      ],
    };
  },
});

export const crossingLinesCenterCount = m3({
  code: "m3-chords-crossing-lines-center-count",
  section: "원과 현",
  difficulty: "심화상",
  geometryPoints: "EF",
  title: "교차하는 두 직선과 정해진 현에서 원의 개수 세기",
  insight:
    "두 현의 길이를 중심의 거리 조건으로 바꾸고, 평행한 보조선을 써서 직선의 교점이 실제 두 현에 속하는 경우를 고른다.",
  content: m`두 직선이 점 $\mathrm{E}$에서 만나고 두 직선이 이루는 예각은 $60^{\circ}$이다. 반지름이 $9$인 원을 그려 첫째 직선에는 길이가 $12\sqrt{2}$인 현이, 둘째 직선에는 길이가 $6\sqrt{5}$인 현이 생기게 하려고 한다. 조건을 만족하는 서로 다른 원은 모두 몇 개이며, 그중 두 현 자체가 서로 교차하는 원은 몇 개인지 구하시오.`,
  expected:
    "조건을 만족하는 원은 $4$개이고, 그중 두 현 자체가 교차하는 원은 $2$개이다.",
  steps: [
    m`반지름과 두 반현을 이용해 중심에서 첫째 직선까지의 거리는 $\sqrt{81-72}=3$, 둘째 직선까지의 거리는 $\sqrt{81-45}=6$임을 알 수 있다. 중심은 둘째 직선에서 거리 $6$인 두 평행선 중 하나 위에 놓인다.`,
    m`그 평행선 하나가 첫째 직선과 만나는 점을 $\mathrm{F}$라 한다. $\mathrm{F}$에서 둘째 직선에 내린 수선 길이가 $6$이고 두 직선이 이루는 예각이 $60^{\circ}$이므로 $\overline{\mathrm{EF}}=\frac{6}{\sin60^{\circ}}=4\sqrt{3}$이다.`,
    m`그 평행선 위에서 첫째 직선까지의 거리가 $3$이 되려면 $\mathrm{F}$에서 양쪽으로 각각 $\frac{3}{\sin60^{\circ}}=2\sqrt{3}$만큼 가야 한다. 각 자리에서 첫째 직선에 내린 수선의 발은 $\mathrm{F}$에서 서로 반대 방향으로 $2\sqrt{3}\cdot\cos60^{\circ}=\sqrt{3}$씩 떨어져 있다. $\overline{\mathrm{EF}}>\sqrt{3}$이므로 두 발은 모두 $\mathrm{E}$를 기준으로 $\mathrm{F}$ 쪽에 있다.`,
    m`그러므로 $\mathrm{E}$에서 두 수선의 발까지의 거리는 $3\sqrt{3}$, $5\sqrt{3}$이다. 여기에 수선 길이 $3$을 사용하면 $\mathrm{E}$에서 두 중심까지의 거리의 제곱은 각각 $27+9=36$, $75+9=84$이다. $36<9^2<84$이므로 이 평행선 위의 두 원 중 하나에서만 $\mathrm{E}$가 원의 내부에 있다.`,
    m`다른 평행선의 두 중심은 $\mathrm{E}$를 기준으로 앞의 두 점에 대한 점대칭이므로 같은 결과를 얻는다. 각 중심에서 반지름이 $9$인 원을 그리면 두 직선까지의 거리가 주어진 두 현을 만들기에 충분하다. 두 현이 교차하려면 직선의 유일한 교점 $\mathrm{E}$가 원 안에 있어야 하며, 그 조건은 네 원 중 두 원에서 성립한다.`,
  ],
  methods: [
    mark(
      m`$\sqrt{81-72}=3$, $\sqrt{81-45}=6$으로 바꾸고 보조 평행선마다 중심 후보가 두 개임을 $2\sqrt{3}$의 이동으로 설명한다.`,
      "두 중심 거리를 구하거나 한 평행선에 중심 후보가 두 개임을 보인다.",
      "두 직선에 각각 평행한 두 쌍의 직선을 그리고 쌍마다 교점이 생김을 설명해도 된다.",
      "주어진 현 길이를 중심에서 직선까지의 거리로 써서 평행선을 긋는다.",
    ),
    mark(
      m`$27+9=36$, $75+9=84$에서 $36<9^2<84$를 확인하고, 점대칭까지 포함해 원 $4$개 중 현이 교차하는 것이 $2$개임을 구한다.`,
      "가능한 원의 수나 두 현이 교차하는 원의 수 중 하나를 근거와 함께 구한다.",
      "교점이 각 현의 중점에서 어느 정도 떨어져 있는지 반현과 직접 비교한다.",
      "두 직선이 교차하므로 언제나 두 현도 교차한다고 본다.",
    ),
  ],
  calculate(text) {
    const [angle, radius, c1, s1, c2, s2] = readNumbers(
      text,
      /예각은 \$(\d+)\^\{\\circ\}\$.*반지름이 \$(\d+)\$.*길이가 \$(\d+)\\sqrt\{(\d+)\}\$.*길이가 \$(\d+)\\sqrt\{(\d+)\}\$/u,
    );
    assert(angle === 60);
    const radiusSquared = radius ** 2;
    const halfSquared = [(c1 ** 2 * s1) / 4, (c2 ** 2 * s2) / 4];
    const [d1, d2] = halfSquared.map((half) => Math.sqrt(radiusSquared - half));
    assert(d1 > 0 && d2 > 0);
    // Put the first line on the horizontal axis. The second line has
    // normal (-sqrt(3)/2, 1/2); solve the signed distances independently.
    const squaredDistances = [-d1, d1].flatMap((y) =>
      [-d2, d2].map((delta) => (y - 2 * delta) ** 2 / 3 + y ** 2),
    );
    const cross = squaredDistances.filter((squared) => squared < radiusSquared);
    assert(squaredDistances.every((squared) => squared !== radiusSquared));
    const [near, far] = [...new Set(squaredDistances)].sort((a, b) => a - b);
    assert(near !== undefined && far !== undefined && cross.length > 0);
    return {
      answer: `조건을 만족하는 원은 $${squaredDistances.length}$개이고, 그중 두 현 자체가 교차하는 원은 $${cross.length}$개이다.`,
      facts: [
        [
          m`\sqrt{${radiusSquared}-${halfSquared[0]}}=${d1}`,
          m`\sqrt{${radiusSquared}-${halfSquared[1]}}=${d2}`,
        ],
        [`${near}<${radius}^2<${far}`],
      ],
    };
  },
});
