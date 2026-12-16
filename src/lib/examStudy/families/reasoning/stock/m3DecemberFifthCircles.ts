import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원주각";

export const chordCircles = m3({
  code: "m3-inscribed-common-chord-centers",
  section,
  difficulty: "심화상",
  geometryPoints: "ABMOPQ",
  title: "공통인 현을 다른 각으로 바라보는 두 원의 중심 거리",
  insight:
    "두 원주각을 중심각으로 바꾼 뒤 관찰점과 중심이 각각 현의 어느 쪽에 놓이는지 판정하여 중심 사이 거리를 결정한다.",
  content: m`길이가 $12$인 선분 $\overline{\mathrm{AB}}$를 공통인 현으로 갖는 두 원이 있다. 첫 원 위의 점 $\mathrm{P}$와 둘째 원 위의 점 $\mathrm{Q}$는 직선 $\overleftrightarrow{\mathrm{AB}}$의 서로 반대쪽에 있다. $\angle\mathrm{APB}=30^{\circ}$, $\angle\mathrm{AQB}=45^{\circ}$일 때 두 반지름과 중심 사이 거리를 구하시오.`,
  expected: m`첫 반지름은 $12$, 둘째 반지름은 $6\sqrt{2}$이고 중심 사이 거리는 $6\sqrt{3}+6$이다.`,
  steps: [
    m`두 관찰점에서 바라보는 호의 중심각은 각각 $2\times30^{\circ}=60^{\circ}$, $2\times45^{\circ}=90^{\circ}$이다. 두 호가 모두 반원보다 짧으므로 두 관찰점은 각자의 긴 호에 있다.`,
    m`작은 중심각을 이등분하는 반지름은 현의 중점을 지나 짧은 호까지 이어진다. 따라서 중심은 관찰점과 같이 현의 긴 호 쪽에 있고, 두 중심은 직선 $\overleftrightarrow{\mathrm{AB}}$의 서로 반대쪽에 있다.`,
    m`공통 현의 중점까지 중심에서 이은 선분은 현과 수직이며 작은 중심각을 이등분한다. 첫 원에서 그 각의 절반은 $30^{\circ}$이고, 반현 $6$은 이 각의 맞은편 직각변이므로 첫 반지름은 $6\div\sin30^{\circ}=12$이다.`,
    m`둘째 원에서 그 각의 절반은 $45^{\circ}$이다. 직각삼각형의 두 직각변은 모두 $6$이므로 둘째 반지름은 $6\sqrt{2}$이다.`,
    m`중점부터 각 중심까지의 거리는 각각 $\sqrt{12^2-6^2}=6\sqrt{3}$과 $6$이다. 두 중심은 같은 수직이등분선 위에서 중점의 양쪽에 있으므로 중심 사이 거리는 $6\sqrt{3}+6$이다.`,
  ],
  methods: [
    mark(
      m`바라보는 호의 중심각 $60^{\circ}$, $90^{\circ}$을 구하고 중심이 관찰점과 같은 쪽이어서 두 중심이 현의 반대쪽에 있음을 판단한다.`,
      "두 중심각은 구했으나 중심의 위치를 밝히지 못한다.",
      "작은 중심각을 끼는 두 반지름 사이에 현의 중점이 놓인다는 점으로 중심의 위치를 판정한다.",
      "관찰점이 놓인 긴 호의 중심각을 원주각의 두 배로 본다.",
    ),
    mark(
      m`공통 반현 $6$과 특수각을 사용해 반지름 $12$, $6\sqrt{2}$를 구하고 두 중심 거리를 더해 $6\sqrt{3}+6$을 얻는다.`,
      "두 반지름을 구했으나 중심 사이 거리의 근거가 없다.",
      m`중심각이 $60^{\circ}$인 이등변삼각형을 정삼각형으로 읽어도 된다.`,
      "두 중심에서 현까지의 거리를 서로 뺀다.",
    ),
  ],
  calculate(text) {
    const [chord, a, b] = readNumbers(
      text,
      /길이가 \$(\d+)\$.*\\angle\\mathrm\{APB\}=(\d+)\^.*\\angle\\mathrm\{AQB\}=(\d+)\^/u,
    );
    assert(a === 30 && b === 45 && chord > 0);
    const half = chord / 2;
    return {
      answer:
        "첫 반지름은 $" +
        chord +
        "$, 둘째 반지름은 $" +
        half +
        m`\sqrt{2}$이고 중심 사이 거리는 $` +
        half +
        m`\sqrt{3}+` +
        half +
        "$이다.",
      facts: [
        [2 * a + m`^{\circ}`, 2 * b + m`^{\circ}`],
        [half + m`\sqrt{2}`, half + m`\sqrt{3}+` + half],
      ],
    };
  },
});

export const equalAreaObservers = m3({
  code: "m3-inscribed-area-observers-tangent-limit",
  section,
  difficulty: "심화상",
  geometryPoints: "ABOP",
  title: "넓이가 같은 원 위의 관찰점들을 찾기",
  insight:
    "같은 밑변의 넓이 조건을 현 양쪽의 두 평행한 직선으로 바꾸고, 한쪽이 정확히 접선이 되는 경우를 원주각에 연결한다.",
  content: m`반지름이 $10$인 원 $\mathrm{O}$의 두 점 $\mathrm{A},\mathrm{B}$에서 $\angle\mathrm{AOB}=120^{\circ}$이다. 원 위의 점 $\mathrm{P}$로 만든 삼각형 $\mathrm{ABP}$의 넓이가 $25\sqrt{3}$일 때, 가능한 $\mathrm{P}$의 개수와 각 점에서의 $\angle\mathrm{APB}$를 구하시오.`,
  expected: m`가능한 점은 $3$개이다. 두 점에서 $60^{\circ}$이고 한 점에서 $120^{\circ}$이다.`,
  steps: [
    m`중심에서 현에 내린 수선은 현과 중심각을 각각 이등분한다. 생긴 직각삼각형에서 빗변은 $10$, 중심 쪽 각은 $60^{\circ}$이다. 따라서 중심에서 현까지의 거리는 $10\cos60^{\circ}=5$이고 현의 길이는 $2\times10\sin60^{\circ}=10\sqrt{3}$이다.`,
    m`$\overline{\mathrm{AB}}$를 밑변으로 둔 높이는 $2\times25\sqrt{3}\div(10\sqrt{3})=5$이다. 그러므로 $\mathrm{P}$는 현에서 거리가 $5$인 두 평행선 중 하나에 놓여야 한다.`,
    m`중심 쪽에 있는 평행선은 중심을 지나 원과 두 점에서 만난다. 두 점은 짧은 호 $\mathrm{AB}$와 반대쪽에 있어 원주각이 각각 $120^{\circ}\div2=60^{\circ}$이다.`,
    m`반대쪽 평행선은 중심에서 $5+5=10$만큼 떨어져 있다. 반지름과 거리가 같아 이 직선은 접선이며, 짧은 호 위의 한 점에서만 원을 만난다.`,
    m`그 한 점에서 바라보는 호는 중심각이 $360^{\circ}-120^{\circ}=240^{\circ}$인 긴 호이므로 원주각은 $120^{\circ}$이다. 가능한 점은 $2+1=3$개이다.`,
  ],
  methods: [
    mark(
      m`현 길이 $10\sqrt{3}$과 중심 거리 $5$를 구하고, 넓이에서 $\mathrm{P}$의 높이가 $5$여야 함을 보인다.`,
      "현의 길이 또는 중심 거리 한 가지만 구한다.",
      "반지름과 두 현 끝이 만드는 이등변삼각형을 둘로 나누어 길이를 구한다.",
      "넓이에서 높이를 찾을 때 밑변의 절반을 사용하고 다시 두 배 한다.",
    ),
    mark(
      m`중심을 지나는 직선의 두 점과 접선의 한 점을 구별해 $2+1=3$개를 세고, 각각 $60^{\circ}$와 $120^{\circ}$를 구한다.`,
      "가능한 점의 개수 또는 각의 크기 중 한 가지를 근거로 설명한다.",
      "현의 양쪽에서 높이 조건을 만족하는 평행선과 원의 교점 개수를 비교한다.",
      "접선에서도 서로 다른 두 점으로 센다.",
    ),
  ],
  calculate(text) {
    const [r, c, coef, rad] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\angle\\mathrm\{AOB\}=(\d+)\^.*넓이가 \$(\d+)\\sqrt\{(\d+)\}/u,
    );
    assert(c === 120 && rad === 3 && r > 0);
    const height = (2 * coef) / r;
    const centerToChord = r / 2;
    const gaps = [Math.abs(centerToChord - height), centerToChord + height];
    assert(gaps[0] === 0 && gaps[1] === r);
    const count = gaps.reduce(
      (sum, x) => sum + (x === r ? 1 : x < r ? 2 : 0),
      0,
    );
    return {
      answer:
        "가능한 점은 $" +
        count +
        "$개이다. 두 점에서 $" +
        c / 2 +
        m`^{\circ}$이고 한 점에서 $` +
        (360 - c) / 2 +
        m`^{\circ}$이다.`,
      facts: [
        [r + m`\sqrt{3}`, String(height)],
        [String(count), c / 2 + m`^{\circ}`, (360 - c) / 2 + m`^{\circ}`],
      ],
    };
  },
});
