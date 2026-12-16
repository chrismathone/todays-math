import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원의 접선";

export const twoCommonTangentIntersections = m3({
  code: "m3-tangent-common-tangent-intersections-distance",
  section,
  difficulty: "심화중",
  geometryPoints: "ABEI",
  title: "두 종류 공통접선의 교점으로 중심 거리 복원",
  insight:
    "공통접선 교점에서 두 중심까지의 거리가 반지름에 비례함을 보이고, 중심선 위의 순서로 두 비례식을 연결한다.",
  content: m`서로 만나지 않는 두 원의 중심은 $\mathrm{A},\mathrm{B}$이고 반지름은 각각 $3$, $6$이다. 두 원을 같은 쪽에 두는 두 공통접선의 교점은 $\mathrm{E}$이고, 두 원을 서로 반대쪽에 두는 두 공통접선의 교점은 $\mathrm{I}$이다. $\overline{\mathrm{EI}}=20$일 때 두 중심 사이의 거리와 직선 위에서 네 점이 놓이는 순서를 구하시오. 순서는 $\mathrm{E}$에서 시작하시오.`,
  expected: m`$\overline{\mathrm{AB}}=15$이고 순서는 $\mathrm{E},\mathrm{A},\mathrm{I},\mathrm{B}$이다.`,
  steps: [
    m`각 교점에서 두 접선까지의 거리가 같은 점은 접선의 각을 이등분하는 두 직선 위에 있다. 두 접선에 함께 접하는 원의 중심은 두 접선이 나누는 각의 내부에 있으며, 중심에서 접점까지 그은 수선 두 개가 모두 반지름이다.`,
    m`두 원을 같은 쪽에 두는 접선 쌍에서는 두 중심이 같은 각 안에 있으므로 $\mathrm{E}$에서 출발하는 같은 이등분선 위에 있다. 접점에서 생긴 두 직각삼각형을 비교하면 $\overline{\mathrm{EA}}:\overline{\mathrm{EB}}=3:6=1:2$이다. 따라서 $\mathrm{E}$에서 보면 $\mathrm{A}$가 앞에 있다.`,
    m`두 원을 서로 반대쪽에 두는 접선 쌍에서는 두 중심이 서로 맞꼭지인 각 안에 있으므로 $\mathrm{I}$에서 반대 방향으로 뻗는 두 이등분선 위에 있다. 따라서 $\mathrm{I}$는 두 중심 사이에 있고, 이번에도 직각삼각형의 닮음에서 $\overline{\mathrm{AI}}:\overline{\mathrm{IB}}=1:2$이다.`,
    m`$\overline{\mathrm{AB}}=d$라 하면 $\overline{\mathrm{EB}}-\overline{\mathrm{EA}}=d$이고 $\overline{\mathrm{EB}}=2\overline{\mathrm{EA}}$이므로 $\overline{\mathrm{EA}}=d$이다. 또 $\overline{\mathrm{AI}}=\frac{d}{3}$이므로 $20=d+\frac{d}{3}=\frac{4d}{3}$에서 $d=15$이다.`,
    m`두 반지름의 합 $9$보다 중심 거리 $15$가 크므로 두 원은 실제로 서로 만나지 않는다. 구한 위치에서는 $\overline{\mathrm{EA}}=15$, $\overline{\mathrm{AI}}=5$이고 합이 $20$이므로 교점 거리 조건도 맞는다. 네 점은 $\mathrm{E},\mathrm{A},\mathrm{I},\mathrm{B}$ 순서이다.`,
  ],
  methods: [
    mark(
      m`접선과 반지름이 만드는 직각삼각형의 닮음으로 $\overline{\mathrm{EA}}:\overline{\mathrm{EB}}=3:6=1:2$, $\overline{\mathrm{AI}}:\overline{\mathrm{IB}}=1:2$를 얻고 교점이 중심 사이에 있는 경우를 구별한다.`,
      "한 접선 쌍에서 꼭짓점과 두 중심이 놓이는 방향 또는 거리의 비를 바르게 설명한다.",
      "두 경우 모두 각의 이등분선 위에서 반지름 방향으로 내린 수선의 길이를 비교한다.",
      "두 교점이 모두 두 중심 사이에 있다고 본다.",
    ),
    mark(
      m`$\overline{\mathrm{EA}}=d$와 $\overline{\mathrm{AI}}=\frac{d}{3}$을 더하여 $20=d+\frac{d}{3}=\frac{4d}{3}$에서 거리 $15$와 네 점의 순서를 구한다.`,
      "거리 또는 올바른 순서를 근거와 함께 제시한다.",
      "작은 원의 중심부터 안쪽 접선 교점까지의 거리를 기본 단위로 두어도 된다.",
      "두 교점 사이 거리를 중심 사이 거리와 같다고 놓는다.",
    ),
  ],
  calculate(text) {
    const [r, s, span] = readNumbers(
      text,
      /반지름은 각각 \$(\d+)\$, \$(\d+)\$.*\\mathrm\{EI\}\}=(\d+)/u,
    );
    // Place E at 0 and I at span. The support-line distance condition
    // gives B = (s/r) A at E and B = span + (s/r)(span - A) at I.
    assert(0 < r && r < s && span > 0);
    const positionA = (span * (r + s)) / (2 * s);
    const positionB = (s / r) * positionA;
    const distance = positionB - positionA;
    assert(0 < positionA && positionA < span && span < positionB);
    assert(distance > r + s && span - positionA > r);
    return {
      answer: m`$\overline{\mathrm{AB}}=${distance}$이고 순서는 $\mathrm{E},\mathrm{A},\mathrm{I},\mathrm{B}$이다.`,
      facts: [
        [
          m`\overline{\mathrm{EA}}:\overline{\mathrm{EB}}=${r}:${s}=1:2`,
          m`\overline{\mathrm{AI}}:\overline{\mathrm{IB}}=1:2`,
        ],
        [m`\overline{\mathrm{EA}}=d`, m`${span}=d+\frac{d}{3}=\frac{4d}{3}`],
      ],
    };
  },
});

export const tangentReadingsBetweenRails = m3({
  code: "m3-tangent-reconstruct-disc-between-parallel-rails",
  section,
  difficulty: "심화중",
  geometryPoints: "ABO",
  title: "두 평행선 사이의 원이 들어갈 수 있는 측정 기록",
  insight:
    "두 접선 길이의 제곱에서 반지름에 관한 공통 부분을 없애고, 되찾은 반지름을 두 평행선 사이의 폭과 비교한다.",
  content: m`위아래 두 평행선 사이의 거리는 $10$이다. 아래쪽 직선에 접하고 원 전체가 두 직선 사이에 들어가도록 원을 그리려고 한다. 위쪽 직선 위의 두 점 $\mathrm{A},\mathrm{B}$ 사이 거리는 $12$이다. 두 점에서 같은 원에 각각 그은 접선 길이의 제곱을 $\mathrm{A},\mathrm{B}$ 순서로 적은 기록이 $(36,84)$와 $(6,54)$ 두 가지이다. 기록마다 조건에 맞는 원이 있는지 설명하고, 가능한 경우 그 원의 반지름과 접점의 위치를 구하시오. 접점의 위치는 $\mathrm{A}$에서 아래쪽 직선에 내린 수선의 발을 기준으로 쓰시오.`,
  expected: m`$(36,84)$만 가능하다. 반지름은 $4$이고 아래쪽 접점은 $\mathrm{A}$의 수선의 발에서 $\mathrm{B}$의 수선의 발 쪽으로 $4$만큼 떨어져 있다.`,
  steps: [
    m`원의 중심을 $\mathrm{O}$, 반지름을 $r$이라 한다. 위쪽 직선에서 $\mathrm{A}$의 위치를 $0$, $\mathrm{B}$의 위치를 $12$로 두고, $\mathrm{O}$에서 위쪽 직선에 내린 수선의 발 위치를 $x$라 한다. 원이 아래쪽 직선에 접하므로 위쪽 직선까지 중심에서 잰 수직거리는 $10-r$이다.`,
    m`원 밖의 점과 원의 중심, 접점을 이은 삼각형은 접점에서 직각이다. 따라서 기록의 첫째 수는 $x^2+(10-r)^2-r^2=x^2+100-20r$이고, 둘째 수는 $(12-x)^2+100-20r$이다. 이 두 식은 수선의 발이 두 점 사이의 바깥에 있어도 성립한다.`,
    "두 기록 모두 둘째 수에서 첫째 수를 빼면 $48$이다. 두 식을 빼면 $144-24x=48$이므로 두 경우 모두 $x=4$이다. 아래쪽 접점도 중심을 지나는 같은 수직선 위에 있으므로, 아래쪽 직선에서 잰 위치가 위쪽 수선의 발 위치와 같다.",
    "첫 기록에서는 $36=16+100-20r$이므로 $r=4$이고 지름 $8$은 평행선 사이 거리 $10$보다 작다. 이 위치에 원을 그리면 각각의 중심 거리와 접선 길이의 제곱이 기록에 맞으며, 두 점에서 접선을 실제로 그을 수 있다.",
    m`둘째 기록에서는 $6=16+100-20r$이므로 $r=\frac{11}{2}$이다. 지름이 $11>10$이라 원이 위쪽 직선을 넘어가므로 조건에 맞지 않는다. 따라서 첫째 기록만 가능하고 아래쪽 접점은 $\mathrm{A}$의 수선의 발에서 $\mathrm{B}$의 수선의 발 쪽으로 $4$ 떨어져 있다.`,
  ],
  methods: [
    mark(
      "$x^2+100-20r$과 $(12-x)^2+100-20r$을 구하고, 차가 $48$이므로 $144-24x=48$에서 공통 위치 $x=4$를 구한다.",
      "접점의 수직 조건과 피타고라스 정리를 이용하여 접선 길이의 제곱 중 하나를 바르게 적는다.",
      "두 중심 거리의 제곱에서 같은 수선 거리와 반지름의 제곱을 먼저 없애도 된다.",
      "중심이 어디에 놓여도 두 접선 길이의 제곱 차이가 두 관측점 거리의 제곱과 같다고 본다.",
    ),
    mark(
      m`반지름을 각각 $4$와 $\frac{11}{2}$로 구하고 $11>10$에서 둘째 기록을 제외하여 첫 기록의 반지름과 접점 위치를 설명한다.`,
      "한 기록을 올바르게 판정하거나 첫 기록의 접점 또는 반지름 한 가지만 구한다.",
      "원의 중심이 아래쪽 직선에서 떨어질 수 있는 거리를 $5$ 이하로 먼저 제한한다.",
      "반지름을 두 직선의 간격과 직접 비교하여 둘째 기록도 가능하다고 판단한다.",
    ),
  ],
  calculate(text) {
    const [width, length, a, b, c, d] = readNumbers(
      text,
      /거리는 \$(\d+)\$.*거리는 \$(\d+)\$.*\$\((\d+),(\d+)\)\$와 \$\((\d+),(\d+)\)\$/u,
    );
    assert(0 < width && 0 < length && Math.min(a, b, c, d) > 0);
    const places = [
      [a, b],
      [c, d],
    ].map(([first, second]) => {
      const foot = (length * length + first - second) / (2 * length);
      // At that foot, the difference between distances squared from A
      // to the upper and lower points on the vertical diameter is first.
      const diameter = (width * width + foot * foot - first) / width;
      return { foot, diameter };
    });
    assert(places[0].foot === places[1].foot && places[0].foot > 0);
    assert(
      0 < places[0].diameter &&
        places[0].diameter < width &&
        places[1].diameter > width,
    );
    return {
      answer: m`$(${a},${b})$만 가능하다. 반지름은 $${places[0].diameter / 2}$이고 아래쪽 접점은 $\mathrm{A}$의 수선의 발에서 $\mathrm{B}$의 수선의 발 쪽으로 $${places[0].foot}$만큼 떨어져 있다.`,
      facts: [
        [`${length ** 2}-${2 * length}x=${b - a}`, `x=${places[0].foot}`],
        [m`\frac{${places[1].diameter}}{2}`, `${places[1].diameter}>${width}`],
      ],
    };
  },
});

export const parallelSecondTangents = m3({
  code: "m3-tangent-parallel-second-lines-on-common-base",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCOPQ",
  title: "두 번째 접선의 평행 관계에서 공통접선 위의 점 찾기",
  insight:
    "평행한 두 접선의 접점이 지름 양 끝임을 이용한다. 각 이등분선과 여각으로 두 외부점이 놓이는 방향과 거리를 구한다.",
  content: m`중심이 $\mathrm{O}$이고 반지름이 $6$인 원 위의 점 $\mathrm{A}$에서 그은 접선 위에 $\mathrm{A}$와 다른 두 점 $\mathrm{P},\mathrm{Q}$가 있다. $\mathrm{P}$에서 그은 나머지 접선의 접점은 $\mathrm{B}$이고, $\mathrm{Q}$에서 그은 나머지 접선의 접점은 $\mathrm{C}$이다. 직선 $\overleftrightarrow{\mathrm{PB}}$와 직선 $\overleftrightarrow{\mathrm{QC}}$가 서로 평행하고 $\overline{\mathrm{AP}}=9$일 때, $\overline{\mathrm{AQ}}$의 길이와 $\mathrm{A}$를 기준으로 $\mathrm{P},\mathrm{Q}$가 같은 쪽인지 반대쪽인지 설명하시오.`,
  expected: m`$\overline{\mathrm{AQ}}=4$이고 $\mathrm{P},\mathrm{Q}$는 $\mathrm{A}$의 서로 반대쪽에 있다.`,
  steps: [
    m`서로 평행한 두 접선에 각각 수직인 반지름은 중심을 지나는 한 직선 위에 있다. 두 접선이 서로 다르므로 $\mathrm{B}$와 $\mathrm{C}$는 지름 양 끝이다.`,
    m`직각삼각형 $\mathrm{OAP},\mathrm{OBP}$는 빗변과 반지름 길이가 같아 합동이다. 따라서 $\overrightarrow{\mathrm{OP}}$는 중심각 $\angle\mathrm{AOB}$를 이등분한다. 같은 이유로 $\overrightarrow{\mathrm{OQ}}$는 $\angle\mathrm{AOC}$를 이등분한다.`,
    m`$\mathrm{B}$와 $\mathrm{C}$가 지름 양 끝이므로 두 중심각은 $180^{\circ}$를 채운다. 두 이등분선은 직선 $\overleftrightarrow{\mathrm{OA}}$의 서로 반대쪽에 있고, 그 결과 $\mathrm{P}$와 $\mathrm{Q}$는 공통접선 위에서 $\mathrm{A}$의 반대쪽에 놓인다. $\angle\mathrm{AOP}$와 $\angle\mathrm{AOQ}$의 합은 $90^{\circ}$이다.`,
    m`직각삼각형 $\mathrm{OAP}$와 $\mathrm{QAO}$는 각각 그 두 예각을 하나씩 포함한다. 여각인 관계를 적용하면 $\angle\mathrm{AOP}=\angle\mathrm{AQO}$이고 두 삼각형은 닮았다. 따라서 $\overline{\mathrm{AP}}:\overline{\mathrm{OA}}=\overline{\mathrm{OA}}:\overline{\mathrm{AQ}}$이다.`,
    m`$9\cdot\overline{\mathrm{AQ}}=6^2=36$이므로 $\overline{\mathrm{AQ}}=4$이다. 실제로 $\mathrm{B}$의 맞은편 지름 끝인 $\mathrm{C}$에서 접선을 그리면 $\mathrm{A}$의 접선과 만난다. $\mathrm{A}$와 $\mathrm{B}$는 서로 다른 접점이고 두 접선은 $\mathrm{P}$에서 만나므로 $\overline{\mathrm{AB}}$는 지름이 아니다. 따라서 $\mathrm{C}$에서의 접선은 $\mathrm{A}$에서의 접선과 일치하거나 평행하지 않고 하나의 점에서 만난다.`,
  ],
  methods: [
    mark(
      m`두 접점이 지름 양 끝임을 확인하고 중심각의 이등분선으로 $\angle\mathrm{AOP}$와 $\angle\mathrm{AOQ}$의 합이 $90^{\circ}$이며 두 점이 양쪽에 놓임을 설명한다.`,
      "두 접점이 지름 양 끝이라는 이유 또는 두 점이 다른 쪽에 있다는 이유를 설명한다.",
      "두 접점이 중심에 대하여 대칭이라는 사실을 이용한다.",
      "두 번째 접선이 평행하면 접점 두 개가 같은 곳에 있다고 본다.",
    ),
    mark(
      m`두 직각삼각형의 닮음으로 $9\cdot\overline{\mathrm{AQ}}=6^2=36$을 얻고 길이 $4$를 구한다.`,
      "닮은 두 삼각형을 찾거나 대응하는 변을 두 쌍 이상 올바르게 짝짓는다.",
      "두 각의 탄젠트가 서로 역수인 점을 이용해 두 접선분의 곱을 구한다.",
      "닮은 직각삼각형에서 지름을 접선분에 대응한다.",
    ),
  ],
  calculate(text) {
    const [radius, p] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\mathrm\{AP\}\}=(\d+)/u,
    );
    assert(radius > 0 && p > 0);
    // Fix A at (r, 0), P at (r, p), and intersect the other contact's
    // supporting line with the circle. Use the antipode for Q's line.
    const squaredHypotenuse = p ** 2 + radius ** 2;
    const contactX = (radius * (radius ** 2 - p ** 2)) / squaredHypotenuse;
    const contactY = (2 * radius ** 2 * p) / squaredHypotenuse;
    assert(contactY > 0);
    const signedQ = (-(radius ** 2) - radius * contactX) / contactY;
    assert(signedQ < 0 && Math.abs(-signedQ * p - radius ** 2) < 1e-10);
    return {
      answer: m`$\overline{\mathrm{AQ}}=${-signedQ}$이고 $\mathrm{P},\mathrm{Q}$는 $\mathrm{A}$의 서로 반대쪽에 있다.`,
      facts: [
        ["지름 양 끝", m`${90}^{\circ}`],
        [m`${p}\cdot\overline{\mathrm{AQ}}=${radius}^2=${radius ** 2}`],
      ],
    };
  },
});
