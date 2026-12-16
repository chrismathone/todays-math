import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const equalOppositeAreas = m3({
  code: "m3-chords-equal-opposite-areas",
  section: "원과 현",
  difficulty: "심화상",
  geometryPoints: "ABCDHOP",
  title: "마주 보는 삼각형의 넓이에서 현과 평행한 변 복원",
  insight:
    "원의 중심에서 내린 수선과 두 삼각형의 넓이가 서로 다른 선분 곱을 같게 만든다.",
  content: m`한 원의 둘레에 네 점 $\mathrm{A},\mathrm{C},\mathrm{B},\mathrm{D}$가 이 순서로 놓여 있다. 두 현 $\overline{\mathrm{AB}},\overline{\mathrm{CD}}$의 교점은 $\mathrm{P}$이고 $\overline{\mathrm{AP}}=3$, $\overline{\mathrm{PB}}=8$이다. 두 삼각형 $\mathrm{APC},\mathrm{BPD}$의 넓이가 같을 때, $\overline{\mathrm{CD}}$의 길이를 구하고 사각형 $\mathrm{ACBD}$에서 평행한 두 변을 근거와 함께 찾으시오.`,
  expected: m`$\overline{\mathrm{CD}}=11$이고 두 변 $\overline{\mathrm{AD}},\overline{\mathrm{BC}}$가 평행하다.`,
  steps: [
    m`중심을 $\mathrm{O}$, 반지름을 $r$라 한다. 중심에서 어느 현에 내린 수선의 발을 $\mathrm{H}$라 하면 그 점은 현의 중점이다. $\mathrm{P}$에서 같은 현의 두 끝까지의 거리는 각각 반현 길이보다 $\overline{\mathrm{PH}}$만큼 작고 크다. $\mathrm{P}$가 중점이거나 현이 지름일 때도 이 관계가 성립한다.`,
    m`두 거리의 곱은 반현 길이의 제곱에서 $\overline{\mathrm{PH}}^2$를 뺀 값이다. 피타고라스 정리로 반현 길이의 제곱은 $r^2-\overline{\mathrm{OH}}^2$이고, $\overline{\mathrm{OH}}^2+\overline{\mathrm{PH}}^2=\overline{\mathrm{OP}}^2$이다. 두 현에서 같은 $r^2-\overline{\mathrm{OP}}^2$가 나오므로 $\overline{\mathrm{PC}}\cdot\overline{\mathrm{PD}}=3\cdot8=24$이다.`,
    m`밑변을 각각 $\overline{\mathrm{AP}},\overline{\mathrm{BP}}$로 잡는다. $\mathrm{C},\mathrm{D}$에서 직선 $\mathrm{AB}$까지의 높이는 $\overline{\mathrm{PC}},\overline{\mathrm{PD}}$에 비례한다. 수선으로 생기는 두 직각삼각형의 $\mathrm{P}$에서의 예각이 같기 때문이다. 두 현이 수직이면 높이가 각각 $\overline{\mathrm{PC}},\overline{\mathrm{PD}}$이다. 따라서 넓이의 조건은 $3\overline{\mathrm{PC}}=8\overline{\mathrm{PD}}$이다.`,
    m`넓이의 식에서 $\overline{\mathrm{PC}}=\frac{8}{3}\overline{\mathrm{PD}}$이다. 곱이 $24$이므로 $\frac{8}{3}\overline{\mathrm{PD}}^2=24$이다. 길이는 양수여서 $\overline{\mathrm{PD}}=3$, $\overline{\mathrm{PC}}=8$이다. 이 길이는 넓이의 조건에도 맞으며 $\overline{\mathrm{CD}}=8+3=11$이다.`,
    m`삼각형 $\mathrm{APD}$와 $\mathrm{BPC}$는 각각 $\mathrm{P}$를 꼭짓점으로 하는 이등변삼각형이다. 꼭지각이 맞꼭지각이어서 두 이등분선은 한 직선에 놓인다. 두 밑변 $\overline{\mathrm{AD}},\overline{\mathrm{BC}}$는 모두 그 직선에 수직이므로 서로 평행하다. 나머지 두 변까지 평행하면 두 대각선이 서로를 이등분해야 하지만 $3\ne8$이므로 그 경우는 성립하지 않는다.`,
  ],
  methods: [
    mark(
      m`중심의 수선에서 $r^2-\overline{\mathrm{OP}}^2$가 일정함을 보이고 $3\cdot8=24$를 구한다. 높이의 비를 이용해 $3\overline{\mathrm{PC}}=8\overline{\mathrm{PD}}$를 세운다.`,
      "같은 곱 또는 넓이에서 나온 비 중 하나를 근거와 함께 구한다.",
      "현의 교점에서 생기는 닮은 삼각형으로 두 곱이 같음을 증명해도 된다.",
      "넓이가 같은 두 삼각형의 밑변 또는 높이가 각각 같다고 본다.",
    ),
    mark(
      m`$\overline{\mathrm{PC}}=8$, $\overline{\mathrm{PD}}=3$에서 $8+3=11$을 구한다. 두 이등변삼각형의 꼭지각 이등분선에 수직인 두 밑변이 평행함을 설명한다.`,
      "현의 길이 또는 평행한 두 변 중 하나를 근거와 함께 구한다.",
      "길이를 구한 뒤 닮음이나 대칭으로 평행을 보여도 된다.",
      "서로 맞꼭지각이라는 사실만으로 대변이 모두 평행하다고 판단한다.",
    ),
  ],
  calculate(text) {
    const [first, second] = readNumbers(
      text,
      /\\overline\{\\mathrm\{AP\}\}=(\d+)\$, \$\\overline\{\\mathrm\{PB\}\}=(\d+)/u,
    );
    // The positive roots of the product and ratio are unique. Verify
    // feasibility separately using perpendicular chord axes through P.
    assert(first > 0 && second > first);
    const product = first * second;
    const fromC = Math.sqrt((product * second) / first);
    const fromD = Math.sqrt((product * first) / second);
    const centerX = (first - second) / 2;
    const centerY = (fromC - fromD) / 2;
    const squaredRadius = (first - centerX) ** 2 + centerY ** 2;
    assert(centerX ** 2 + (fromC - centerY) ** 2 === squaredRadius);
    assert(centerX ** 2 + (fromD + centerY) ** 2 === squaredRadius);
    assert(first * fromC === second * fromD);
    assert(first === fromD && second === fromC);
    return {
      answer: m`$\overline{\mathrm{CD}}=${fromC + fromD}$이고 두 변 $\overline{\mathrm{AD}},\overline{\mathrm{BC}}$가 평행하다.`,
      facts: [
        [
          m`${first}\cdot${second}=${product}`,
          m`${first}\overline{\mathrm{PC}}=${second}\overline{\mathrm{PD}}`,
        ],
        [
          m`\overline{\mathrm{PC}}=${fromC}`,
          `${fromC}+${fromD}=${fromC + fromD}`,
        ],
      ],
    };
  },
});

export const midpointOfThreeChords = m3({
  code: "m3-chords-three-midpoints-recover-endpoint",
  section: "원과 현",
  difficulty: "심화상",
  geometryPoints: "ABCDHMNOP",
  title: "한 끝을 공유하는 세 현의 중점에서 반지름과 한 현 복원",
  insight:
    "중점들의 원을 찾고 이미 알려진 중점과 현의 공통 끝을 지름에 대한 대칭으로 복원한다.",
  content: m`중심이 $\mathrm{O}$인 원 위에 서로 다른 네 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 있다. $\overline{\mathrm{AB}},\overline{\mathrm{AC}},\overline{\mathrm{AD}}$의 중점은 각각 $\mathrm{M},\mathrm{N},\mathrm{P}$이다. $\overline{\mathrm{MN}}=6$, $\overline{\mathrm{NP}}=8$, $\overline{\mathrm{MP}}=10$, $\overline{\mathrm{AM}}=6$일 때 이 원의 반지름과 $\overline{\mathrm{AC}}$의 길이를 구하시오.`,
  expected: m`반지름은 $10$이고 $\overline{\mathrm{AC}}=\frac{96}{5}$이다.`,
  steps: [
    m`현의 중점과 원의 중심을 이은 선분은 그 현에 수직이다. 따라서 세 중점은 모두 $\overline{\mathrm{AO}}$를 지름으로 하는 원 위에 있다. 어느 현이 지름인 경우에는 그 중점이 $\mathrm{O}$ 자체이므로 이 결론은 그대로 성립한다.`,
    m`$6^2+8^2=10^2$이므로 삼각형 $\mathrm{MNP}$에서 $\mathrm{N}$의 각은 직각이다. 직각삼각형은 빗변의 중점을 중심으로 하는 원 위에 세 꼭짓점이 놓이므로 $\overline{\mathrm{MP}}$도 같은 원의 지름이다. 따라서 $\overline{\mathrm{AO}}=10$이다.`,
    m`이 작은 원에서 $\mathrm{A},\mathrm{N}$은 모두 $\mathrm{M}$에서 거리 $6$인 점이다. 그 점들은 서로 다르다. $\mathrm{N}$은 원래 원의 현 $\overline{\mathrm{AC}}$의 중점이므로 그 끝점 $\mathrm{A}$와 일치할 수 없기 때문이다. 두 점은 작은 원과 중심이 $\mathrm{M}$이고 반지름이 $6$인 원의 두 교점이므로, 두 원의 중심을 잇는 직선 $\mathrm{MP}$에 대하여 대칭이다.`,
    m`$\mathrm{N}$에서 지름 $\overline{\mathrm{MP}}$에 내린 수선의 발을 $\mathrm{H}$라 한다. 삼각형 $\mathrm{MNP}$의 넓이를 두 방법으로 나타내면 $6\cdot8=10\overline{\mathrm{NH}}$이므로 $\overline{\mathrm{NH}}=\frac{24}{5}$이다. 대칭인 두 점 사이의 길이는 이 높이의 두 배이므로 $\overline{\mathrm{AN}}=\frac{48}{5}$이다.`,
    m`$\mathrm{N}$이 현 $\overline{\mathrm{AC}}$의 중점이므로 $\overline{\mathrm{AC}}=2\overline{\mathrm{AN}}=\frac{96}{5}$이다. 작은 원에서 찾은 $\mathrm{A}$의 맞은편 지름 끝을 $\mathrm{O}$로 정하고, $\mathrm{A}$에서 세 중점까지의 길이를 각각 두 배로 연장하면 원래 세 현을 만들 수 있다.`,
  ],
  methods: [
    mark(
      m`세 중점이 $\overline{\mathrm{AO}}$를 지름으로 하는 원에 놓이고, $6^2+8^2=10^2$이므로 $\overline{\mathrm{MP}}$도 지름이어서 $\overline{\mathrm{AO}}=10$임을 보인다.`,
      "세 중점의 공통 원 또는 삼각형의 직각을 바르게 밝힌다.",
      "두 직각삼각형에서 빗변의 중점과 세 꼭짓점 사이의 거리가 같음을 직접 보여도 된다.",
      "작은 원의 반지름을 원래 원의 반지름으로 적는다.",
    ),
    mark(
      m`$\mathrm{A},\mathrm{N}$의 대칭과 $6\cdot8=10\overline{\mathrm{NH}}$를 근거로 $\overline{\mathrm{AN}}=\frac{48}{5}$와 $\overline{\mathrm{AC}}=\frac{96}{5}$를 구한다.`,
      "두 점의 대칭을 설명하거나 직각삼각형의 높이를 바르게 구한다.",
      "피타고라스 정리로 수선의 발 위치를 먼저 구한 뒤 높이를 구해도 된다.",
      "현의 중점까지의 거리를 현 전체의 길이로 사용한다.",
    ),
  ],
  calculate(text) {
    const [a, b, d, end] = readNumbers(
      text,
      /\\mathrm\{MN\}\}=(\d+).*\\mathrm\{NP\}\}=(\d+).*\\mathrm\{MP\}\}=(\d+).*\\mathrm\{AM\}\}=(\d+)/u,
    );
    // Subtract the two squared distance equations on the diameter axis.
    const scaledFoot = d * d + a * a - b * b;
    const scaledAltitude = Math.sqrt(4 * d * d * a * a - scaledFoot ** 2);
    assert(a === end && a * a + b * b === d * d);
    assert(scaledFoot > 0 && scaledFoot < 2 * d * d);
    assert(scaledAltitude > 0 && Number.isInteger(scaledAltitude));
    assert(scaledAltitude / (2 * d) === 24 / 5);
    assert((2 * scaledAltitude) / d === 96 / 5);
    return {
      answer: m`반지름은 $${d}$이고 $\overline{\mathrm{AC}}=\frac{96}{5}$이다.`,
      facts: [
        [`${a}^2+${b}^2=${d}^2`, m`\overline{\mathrm{AO}}=${d}`],
        [
          m`${a}\cdot${b}=${d}\overline{\mathrm{NH}}`,
          m`\frac{48}{5}`,
          m`\frac{96}{5}`,
        ],
      ],
    };
  },
});

export const foldedDiscChords = m3({
  code: "m3-chords-folds-from-reflected-centers",
  section: "원과 현",
  difficulty: "심화상",
  geometryPoints: "HMOPQX",
  title: "접어 옮긴 중심 사이의 거리로 두 접힌 자국 판정",
  insight:
    "접힌 자국을 수직이등분선으로 복원하고, 그 교점이 원의 내부와 경계 중 어디에 놓이는지 비교한다.",
  content: m`중심이 $\mathrm{O}$이고 반지름이 $6$인 원 모양 종이에 두 개의 곧은 접힌 자국을 남겼다. 첫째 자국을 따라 접으면 $\mathrm{O}$가 원 둘레의 점 $\mathrm{P}$로 옮겨지고, 종이를 편 뒤 둘째 자국을 따라 접으면 $\mathrm{O}$가 원 둘레의 다른 점 $\mathrm{Q}$로 옮겨진다. 원 안에서 두 자국이 교차하는지, 원 둘레에서만 만나는지, 종이에서 만나지 않는지 판정하시오. $\overline{\mathrm{PQ}}$가 $6$, $6\sqrt{3}$, $12$인 세 경우 각각에 근거를 쓰시오.`,
  expected: m`$6$이면 원 내부에서 교차하고, $6\sqrt{3}$이면 원 둘레에서만 만나고, $12$이면 종이에서 만나지 않는다.`,
  steps: [
    m`첫째 자국은 $\overline{\mathrm{OP}}$의 수직이등분선 중 원 위와 내부에 들어 있는 부분이다. 둘째 자국도 $\overline{\mathrm{OQ}}$의 수직이등분선의 일부이다. $\overline{\mathrm{PQ}}=12$이면 두 점이 지름 양 끝에 있으므로 두 직선은 서로 평행하고 서로 다른 곳을 지나 만날 수 없다.`,
    m`나머지 두 경우에 $\mathrm{O},\mathrm{P},\mathrm{Q}$는 한 직선 위에 없다. 두 수직이등분선의 교점을 $\mathrm{X}$라 하고, 현 $\overline{\mathrm{PQ}}$의 중점을 $\mathrm{H}$라 한다. $\mathrm{X}$는 세 점에서 같은 거리에 있으므로 직선 $\overleftrightarrow{\mathrm{OH}}$ 위에 놓인다. 또한 $\mathrm{X}$는 $\mathrm{O}$에서 $\mathrm{H}$ 쪽으로 가는 반직선 위에 있다. 반대쪽에서는 $\overline{\mathrm{XH}}>\overline{\mathrm{XO}}$여서 $\overline{\mathrm{XP}}=\overline{\mathrm{XO}}$일 수 없기 때문이다.`,
    m`$\overline{\mathrm{OP}}$의 중점을 $\mathrm{M}$이라 한다. $\mathrm{X},\mathrm{H}$는 $\mathrm{O}$에서 같은 방향에 있으므로 두 직각삼각형 $\mathrm{OMX},\mathrm{OHP}$는 $\mathrm{O}$에서의 각이 같다. 닮음에서 $\overline{\mathrm{OX}}\cdot\overline{\mathrm{OH}}=\overline{\mathrm{OP}}\cdot\overline{\mathrm{OM}}=6\cdot3=18$을 얻는다.`,
    m`$\overline{\mathrm{PQ}}=6$이면 $\overline{\mathrm{PH}}=3$이어서 $\overline{\mathrm{OH}}=3\sqrt{3}$이다. 따라서 $\overline{\mathrm{OX}}=2\sqrt{3}<6$이고 두 자국이 원 내부에서 교차한다.`,
    m`$\overline{\mathrm{PQ}}=6\sqrt{3}$이면 $\overline{\mathrm{PH}}=3\sqrt{3}$이어서 $\overline{\mathrm{OH}}=3$이다. 이때 $\overline{\mathrm{OX}}=6$으로 교점이 정확히 원 둘레에 있으므로 두 자국은 끝에서만 만난다.`,
  ],
  methods: [
    mark(
      m`두 자국을 수직이등분선으로 해석한다. 지름이면 두 자국이 평행함을 설명하고, 나머지에서는 닮음으로 $\overline{\mathrm{OX}}\cdot\overline{\mathrm{OH}}=\overline{\mathrm{OP}}\cdot\overline{\mathrm{OM}}=6\cdot3=18$을 얻는다.`,
      "수직이등분선을 찾고 평행한 경우나 교점의 위치 중 하나를 설명한다.",
      "교점에서 세 점까지의 거리가 같음을 피타고라스 정리로 연결해도 된다.",
      "접힌 자국을 중심을 통과하는 직선이라고 본다.",
    ),
    mark(
      m`$\overline{\mathrm{OX}}=2\sqrt{3}<6$인 경우와 $\overline{\mathrm{OX}}=6$인 경우를 구별하고, 지름인 경우까지 세 판정을 모두 제시한다.`,
      "두 비평행 경우 중 하나의 위치를 수치와 근거로 판정한다.",
      "교점 거리를 모두 정리하는 대신 그 제곱과 반지름의 제곱을 비교해도 된다.",
      "연장한 직선의 교점이 언제나 종이 안에 있다고 판단한다.",
    ),
  ],
  calculate(text) {
    const [radius, short, coefficient, radicand, long] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*가 \$(\d+)\$, \$(\d+)\\sqrt\{(\d+)\}\$, \$(\d+)\$/u,
    );
    // With the chord horizontal, its midpoint is h above the center.
    // Equate squared distances from the intersection on the vertical axis.
    const altitudeSquared = (squaredLength: number) =>
      radius * radius - squaredLength / 4;
    const shortX2 = radius ** 4 / (4 * altitudeSquared(short ** 2));
    const middleX2 =
      radius ** 4 / (4 * altitudeSquared(coefficient ** 2 * radicand));
    assert(shortX2 === 4 * radicand && shortX2 < radius ** 2);
    assert(middleX2 === radius ** 2 && altitudeSquared(long ** 2) === 0);
    return {
      answer: m`$${short}$이면 원 내부에서 교차하고, $${coefficient}\sqrt{${radicand}}$이면 원 둘레에서만 만나고, $${long}$이면 종이에서 만나지 않는다.`,
      facts: [
        [m`${radius}\cdot${radius / 2}=${radius ** 2 / 2}`],
        [
          m`\overline{\mathrm{OX}}=2\sqrt{${radicand}}<${radius}`,
          m`\overline{\mathrm{OX}}=${radius}`,
        ],
      ],
    };
  },
});
