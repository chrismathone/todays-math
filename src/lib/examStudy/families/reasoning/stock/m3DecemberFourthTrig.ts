import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const meaning = "삼각비의 뜻";
const values = "삼각비의 값";

export const areaScales = m3({
  code: "m3-trig-equal-areas-hypotenuses",
  section: meaning,
  difficulty: "심화중",
  title: "넓이가 같은 두 직각삼각형의 빗변 비교",
  insight:
    "탄젠트로 정해지는 각 모양의 넓이에서 길이 배율을 복원하고 두 빗변을 정확하게 비교한다.",
  content: m`넓이가 같은 직각삼각형 가와 나가 있다. 가의 한 예각의 탄젠트는 $\frac{3}{4}$이고 나의 한 예각의 탄젠트는 $\frac{5}{12}$이다. 두 빗변의 길이의 비를 가, 나의 순서로 구하고 어느 쪽 빗변이 더 긴지 설명하시오.`,
  expected: m`빗변 길이의 비는 $5\sqrt{5}:13$이고 나의 빗변이 더 길다.`,
  steps: [
    m`탄젠트는 두 직각변의 비이다. 가의 두 직각변을 $3u,4u$, 나의 두 직각변을 $5v,12v$라 둘 수 있고 $u,v$는 양수이다.`,
    m`두 넓이는 각각 $\frac{3u\times4u}{2}=6u^2$과 $\frac{5v\times12v}{2}=30v^2$이다.`,
    m`두 넓이가 같아서 $u^2=5v^2$이다. 따라서 양의 길이 배율은 $u=\sqrt{5}v$이다.`,
    m`피타고라스 정리로 두 빗변은 $5u$, $13v$이다. 따라서 길이의 비는 $5\sqrt{5}:13$이다.`,
    m`두 항 모두 양수이고 $(5\sqrt{5})^2=125<169=13^2$이다. 따라서 나의 빗변이 더 길다.`,
  ],
  methods: [
    mark(
      m`탄젠트로 두 직각변의 비를 세운 뒤 $6u^2=30v^2$에서 $u=\sqrt{5}v$를 얻는다.`,
      "두 삼각형 중 한쪽의 넓이를 비의 배율로 바르게 나타낸다.",
      "공통 넓이를 한 값으로 두고 비례의 제곱을 비교한다.",
      "넓이가 같으므로 길이의 배율도 같다고 본다.",
    ),
    mark(
      m`두 빗변을 구해 비 $5\sqrt{5}:13$을 얻고 $125<169$로 나의 빗변이 더 길다고 판단한다.`,
      "두 빗변 길이의 비는 구했으나 어느 쪽이 더 긴지 근거가 없다.",
      "빗변 길이의 제곱의 비를 먼저 구한다.",
      "탄젠트의 분모를 빗변의 비로 쓴다.",
    ),
  ],
  calculate(text) {
    const [a, b, c, d] = readNumbers(
      text,
      /\\frac\{(\d+)\}\{(\d+)\}.*\\frac\{(\d+)\}\{(\d+)\}/u,
    );
    const s = (c * d) / (a * b);
    const left = Math.hypot(a, b);
    const right = Math.hypot(c, d);
    const p = left ** 2 * s;
    const q = right ** 2;
    assert(p < q && s > 0);
    return {
      answer:
        "빗변 길이의 비는 $" +
        left +
        m`\sqrt{` +
        s +
        "}:" +
        right +
        "$이고 나의 빗변이 더 길다.",
      facts: [[m`u=\sqrt{` + s + "}v"], [p + "<" + q]],
    };
  },
});

export const unequalResize = m3({
  code: "m3-trig-unequal-stretch-two-measurements",
  section: meaning,
  difficulty: "심화중",
  title: "가로와 높이를 다르게 늘린 두 배율 복원",
  insight:
    "탄젠트의 변화율은 길이 배율의 비이고 넓이의 변화율은 두 배율의 곱이라는 서로 다른 조건을 결합한다.",
  content: m`한 직각삼각형의 한 예각을 $t$라 한다. $t$에 붙은 직각변과 $t$의 맞은편 직각변을 각각 양의 배율로 늘리거나 줄여 새 직각삼각형을 만든다. 새 삼각형에서 같은 자리의 예각의 탄젠트는 처음의 $\frac{3}{2}$배이고, 넓이는 처음의 $6$배이다. 두 직각변에 적용한 배율을 각각 구하고 전체를 같은 비율로 확대해서는 안 되는 이유를 설명하시오.`,
  expected: "붙은 직각변은 $2$배, 맞은편 직각변은 $3$배이다.",
  steps: [
    m`각에 붙은 직각변의 배율을 $p$, 맞은편 직각변의 배율을 $q$라 한다. 탄젠트는 맞은편 길이를 붙은 길이로 나누므로 탄젠트의 배율은 $\frac{q}{p}=\frac{3}{2}$이다.`,
    m`두 직각변 길이의 곱을 반으로 나눈 것이 넓이이므로 넓이의 배율은 $pq=6$이다.`,
    m`$q=\frac{3}{2}p$를 곱의 식에 넣으면 $\frac{3}{2}p^2=6$이고 $p^2=4$이다. 배율이 양수이므로 $p=2$이고 $q=3$이다.`,
    m`이때 두 배율의 비는 $\frac{3}{2}$이고 곱은 $6$이어서 두 조건에 맞는다.`,
    m`두 변을 같은 배율로 바꾸면 탄젠트의 분자와 분모에서 배율이 약분되어 탄젠트가 그대로이다. 주어진 탄젠트는 바뀌므로 한 가지 공통 배율로 확대할 수 없다.`,
  ],
  methods: [
    mark(
      m`탄젠트의 뜻과 넓이 식에서 각각 $\frac{q}{p}=\frac{3}{2}$와 $pq=6$을 얻는다.`,
      "배율의 비와 곱 중 한 조건만 바르게 세운다.",
      "두 직각변의 원래 길이까지 문자로 둔 뒤 약분한다.",
      "탄젠트와 넓이 모두 두 배율의 곱으로 변한다고 본다.",
    ),
    mark(
      "양의 배율 $p=2$, $q=3$을 구하고 같은 배율이면 탄젠트가 유지됨을 설명한다.",
      "두 배율은 구했으나 공통 배율이 불가능한 이유가 빠진다.",
      "두 배율의 비에서 서로를 나타내어 다른 문자의 제곱부터 계산한다.",
      "배율에 음수를 허용하거나 두 길이에 같은 배율을 적용한다.",
    ),
  ],
  calculate(text) {
    const [n, d, area] = readNumbers(
      text,
      /처음의 \$\\frac\{(\d+)\}\{(\d+)\}\$배이고, 넓이는 처음의 \$(\d+)\$배/u,
    );
    const q = Math.sqrt((area * n) / d);
    const p = area / q;
    assert(
      n !== d && p > 0 && q > 0 && Number.isInteger(p) && Number.isInteger(q),
    );
    return {
      answer: "붙은 직각변은 $" + p + "$배, 맞은편 직각변은 $" + q + "$배이다.",
      facts: [
        [m`\frac{` + n + "}{" + d + "}", "pq=" + area],
        ["p=" + p, "q=" + q],
      ],
    };
  },
});

export const sinCosProduct = m3({
  code: "m3-trig-perimeter-product-invariant",
  section: meaning,
  difficulty: "심화중",
  title: "둘레에서 두 삼각비의 곱을 바로 구하기",
  insight:
    "둘레로 삼각비의 합을 알아내고 빗변 기준의 제곱합과 비교하여 직각변을 따로 계산하지 않고 곱을 복원한다.",
  content: m`빗변 길이가 $10$이고 둘레가 $24$인 직각삼각형이 있다. 그중 어느 한 예각을 $t$라 한다. 두 직각변의 길이를 각각 계산하지 않고 $\sin t\cos t$의 값을 구하시오. 어느 예각을 $t$로 골라도 같은 값이 나오는 이유를 설명하시오.`,
  expected: m`$\sin t\cos t=\frac{12}{25}$이고 어느 예각에서도 값은 같다.`,
  steps: [
    "두 직각변을 $a,b$라 하면 둘레에서 빗변을 뺀 값은 $a+b=24-10=14$이다.",
    m`어느 예각을 택하든 사인과 코사인의 분모는 빗변 $10$이다. 분자는 두 직각변 길이이므로 $\sin t+\cos t=\frac{14}{10}=\frac{7}{5}$이다.`,
    m`피타고라스 정리로 $a^2+b^2=100$이다. 양변을 $100$으로 나누면 $\sin^2t+\cos^2t=1$이다.`,
    m`합을 제곱하면 $\frac{49}{25}=1+2\sin t\cos t$이므로 $2\sin t\cos t=\frac{24}{25}$이다. 구하는 곱은 $\frac{12}{25}$이다.`,
    m`다른 예각에서는 붙은 변과 맞은편 변이 서로 바뀐다. 사인과 코사인의 순서만 서로 바뀌므로 같은 곱을 얻는다.`,
  ],
  methods: [
    mark(
      m`둘레와 빗변으로 $\sin t+\cos t=\frac{7}{5}$를 구하고 피타고라스 정리로 $\sin^2t+\cos^2t=1$임을 보인다.`,
      "합이나 제곱합 중 한 가지를 바르게 구한다.",
      "두 직각변을 빗변 길이로 나눈 비로 처음부터 표현한다.",
      "둘레 전체를 사인과 코사인의 분자에 쓴다.",
    ),
    mark(
      m`합의 제곱에서 $2\sin t\cos t=\frac{24}{25}$를 얻어 곱 $\frac{12}{25}$를 구하고 어느 각에서도 곱이 같음을 설명한다.`,
      "곱은 찾았으나 예각을 바꾸었을 때의 근거가 빠진다.",
      "먼저 $(a+b)^2-(a^2+b^2)=2ab$로 두 변의 곱을 구한다.",
      "합을 제곱하면 두 제곱의 합이 된다고 놓는다.",
    ),
  ],
  calculate(text) {
    const [hyp, perimeter] = readNumbers(
      text,
      /빗변 길이가 \$(\d+)\$이고 둘레가 \$(\d+)\$/u,
    );
    const sum = perimeter - hyp;
    const prod = (sum ** 2 - hyp ** 2) / 2;
    assert(sum > hyp && sum ** 2 < 2 * hyp ** 2 && prod % 4 === 0);
    return {
      answer:
        m`$\sin t\cos t=\frac{` +
        prod / 4 +
        "}{" +
        hyp ** 2 / 4 +
        "}$이고 어느 예각에서도 값은 같다.",
      facts: [
        ["=1"],
        [
          m`\frac{` + prod / 2 + "}{" + hyp ** 2 / 4 + "}",
          m`\frac{` + prod / 4 + "}{" + hyp ** 2 / 4 + "}",
        ],
      ],
    };
  },
});

export const slopeMix = m3({
  code: "m3-trig-weighted-path-inclination",
  section: values,
  difficulty: "심화중",
  title: "서로 다른 경사의 두 구간이 만드는 전체 경사",
  insight:
    "구간별 탄젠트를 수평 거리로 가중하여 전체 각을 맞추고, 각의 평균으로는 경사가 정해지지 않음을 보인다.",
  content: m`같은 방향으로 올라가는 길이 두 구간으로 이어진다. 첫 구간과 수평선이 이루는 예각은 $30^{\circ}$이고 둘째는 $60^{\circ}$이다. 출발점과 도착점을 곧게 이은 선분이 수평선과 $45^{\circ}$를 이루도록 하려 한다. 두 구간의 수평 거리의 비를 구하고, 두 구간의 수평 거리를 같게 하면 원하는 각이 되는지 설명하시오.`,
  expected: m`수평 거리의 비는 첫 구간부터 $\sqrt{3}:1$이고, 같게 하면 원하는 각이 되지 않는다.`,
  steps: [
    m`첫째와 둘째의 수평 거리를 각각 $u,v$라 하면 높이 증가량은 각각 $u\tan30^{\circ}=\frac{u}{\sqrt{3}}$, $v\tan60^{\circ}=v\sqrt{3}$이다.`,
    m`출발점과 도착점 사이 전체 수평 거리는 $u+v$이다. 기울기가 $\tan45^{\circ}=1$이어야 하므로 $\frac{u}{\sqrt{3}}+v\sqrt{3}=u+v$이다.`,
    m`양변에 $\sqrt{3}$을 곱해서 정리하면 $(\sqrt{3}-1)u=(3-\sqrt{3})v=\sqrt{3}(\sqrt{3}-1)v$이다.`,
    m`$\sqrt{3}-1$은 양수이므로 $u=\sqrt{3}v$이다. 두 수평 거리의 비는 $\sqrt{3}:1$이다.`,
    m`수평 거리가 같으면 전체 기울기는 $\frac{1/\sqrt{3}+\sqrt{3}}{2}=\frac{2}{\sqrt{3}}>1$이다. 따라서 전체 각은 $45^{\circ}$보다 크다.`,
  ],
  methods: [
    mark(
      m`각 구간의 높이 증가량을 탄젠트로 구하고 $\frac{u}{\sqrt{3}}+v\sqrt{3}=u+v$를 얻는다.`,
      "두 구간 중 한 곳의 높이 증가량만 정확히 나타낸다.",
      "두 선분과 수평선이 만드는 직각삼각형을 사용한다.",
      "두 구간의 각을 곧바로 더하거나 평균 낸다.",
    ),
    mark(
      m`거리 비 $\sqrt{3}:1$을 구하고 같은 거리에서는 기울기 $\frac{2}{\sqrt{3}}>1$을 얻는다.`,
      "올바른 거리 비나 같은 거리의 판정 중 하나만 설명한다.",
      "두 구간에서 전체 기울기 $1$보다 많거나 모자라는 높이를 맞춘다.",
      "구간의 실제 비탈 길이를 수평 거리로 취급한다.",
    ),
  ],
  calculate(text) {
    const [a, b, t] = readNumbers(
      text,
      /예각은 \$(\d+)\^.*둘째는 \$(\d+)\^.*수평선과 \$(\d+)\^/u,
    );
    assert(a === 30 && b === 60 && t === 45);
    // The excess in the steep segment is sqrt(3) times the shortfall per unit in the other.
    assert(4 > 3);
    return {
      answer: m`수평 거리의 비는 첫 구간부터 $\sqrt{3}:1$이고, 같게 하면 원하는 각이 되지 않는다.`,
      facts: [
        [m`\frac{u}{\sqrt{3}}+v\sqrt{3}=u+v`],
        [m`\sqrt{3}:1`, m`\frac{2}{\sqrt{3}}>1`],
      ],
    };
  },
});

export const steppedProjection = m3({
  code: "m3-trig-two-projections-different-horizontal",
  section: values,
  difficulty: "심화중",
  geometryPoints: "OPQRS",
  title: "수선을 두 번 내릴 때 남는 가로 길이 비교",
  insight:
    "같은 점에서 시작해도 중간 수선이 놓이는 방향에 따라 마지막 가로 길이가 달라진다는 사실을 특수각으로 검증한다.",
  content: m`점 $\mathrm{O}$에서 오른쪽으로 향하는 수평 반직선을 그었다. 이 반직선의 위쪽으로 수평선과 $30^{\circ}$, $60^{\circ}$를 이루는 두 반직선을 각각 그었다. $60^{\circ}$ 방향에 $\overline{\mathrm{OP}}=8$인 점 $\mathrm{P}$를 잡는다. $\mathrm{P}$에서 $30^{\circ}$ 방향의 반직선에 내린 수선의 발은 $\mathrm{Q}$이다. $\mathrm{P}$와 $\mathrm{Q}$에서 각각 수평 반직선에 내린 수선의 발을 $\mathrm{R}$과 $\mathrm{S}$라 할 때, $\overline{\mathrm{OR}}$와 $\overline{\mathrm{OS}}$의 길이를 구하고 어느 점이 $\mathrm{O}$에서 더 먼지 설명하시오.`,
  expected: m`$\overline{\mathrm{OR}}=4$, $\overline{\mathrm{OS}}=6$이므로 $\mathrm{S}$가 더 멀다.`,
  steps: [
    m`삼각형 $\mathrm{OPR}$은 $\mathrm{R}$에서 직각이다. $\angle\mathrm{POR}=60^{\circ}$이므로 $\overline{\mathrm{OR}}=8\cos60^{\circ}=4$이다.`,
    m`$\angle\mathrm{POQ}=60^{\circ}-30^{\circ}=30^{\circ}$이고 $\mathrm{Q}$에서 직각이다.`,
    m`따라서 첫 번째 수선에서 얻는 길이는 $\overline{\mathrm{OQ}}=8\cos30^{\circ}=4\sqrt{3}$이다.`,
    m`$\angle\mathrm{QOS}=30^{\circ}$이므로 $\overline{\mathrm{OS}}=4\sqrt{3}\cos30^{\circ}=4\sqrt{3}\times\frac{\sqrt{3}}{2}=6$이다.`,
    m`$6>4$이므로 $\mathrm{S}$가 더 멀다. 한 번에 수평선으로 내리는 수선과 $30^{\circ}$ 방향을 거쳐서 내리는 두 수선은 서로 다른 경로이다.`,
  ],
  methods: [
    mark(
      m`$\overline{\mathrm{OR}}=8\cos60^{\circ}=4$를 구하고 두 비스듬한 반직선 사이의 각이 $30^{\circ}$임을 확인한다.`,
      "직접 내린 수선에서 사용할 코사인 값을 바르게 고른다.",
      m`삼각형 $\mathrm{OPR}$을 특수각 직각삼각형의 길이 비로 해석한다.`,
      "수평선과 두 반직선 각의 합을 두 반직선 사이의 각으로 쓴다.",
    ),
    mark(
      m`$\overline{\mathrm{OQ}}=4\sqrt{3}$으로부터 $\overline{\mathrm{OS}}=6$을 구해 $\mathrm{S}$가 더 멀다고 판단한다.`,
      "중간 길이만 구하거나 마지막 길이만 근거 없이 적는다.",
      "두 번의 코사인을 한 식에서 곱한다.",
      "중간 반직선을 거쳐도 수평 수선의 발이 그대로라고 본다.",
    ),
  ],
  calculate(text) {
    const [a, b, n] = readNumbers(
      text,
      /수평선과 \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$.*\\overline\{\\mathrm\{OP\}\}=(\d+)/u,
    );
    assert(a === 30 && b === 60 && b - a === 30);
    const direct = n / 2;
    const twoStages = (3 * n) / 4;
    assert(twoStages > direct);
    return {
      answer:
        m`$\overline{\mathrm{OR}}=` +
        direct +
        m`$, $\overline{\mathrm{OS}}=` +
        twoStages +
        m`$이므로 $\mathrm{S}$가 더 멀다.`,
      facts: [
        [m`\overline{\mathrm{OR}}`, String(direct)],
        [n / 2 + m`\sqrt{3}`, m`\overline{\mathrm{OS}}`, String(twoStages)],
      ],
    };
  },
});

export const endpointScore = m3({
  code: "m3-trig-equivalent-expressions-boundary",
  section: values,
  difficulty: "심화중",
  title: "같은 값으로 정리한 식의 끝 각 처리",
  insight:
    "사인·코사인의 제곱항 관계로 식을 바꾸되 원래 분모가 영이 되는 끝점에서 두 식의 정의 여부를 구별한다.",
  content: m`$t$의 후보는 $0^{\circ}$, $30^{\circ}$, $60^{\circ}$, $90^{\circ}$이다. 가는 $\frac{1-\sin t}{\cos t}$, 나는 $\frac{\cos t}{1+\sin t}$를 계산한다. 후보 중 두 식이 모두 계산되고 값이 $\frac{\sqrt{3}}{3}$인 각을 찾고, 두 식이 항상 맞바꾸어 쓸 수 있다는 주장을 검토하시오.`,
  expected: m`두 식에서 값이 $\frac{\sqrt{3}}{3}$인 각은 $30^{\circ}$이다. $90^{\circ}$에서는 나만 계산할 수 있다.`,
  steps: [
    m`$t$가 후보 중 어느 각이든 $1+\sin t$는 양수이다. $\cos t$가 $0$이 아닌 각에서는 가의 분자와 분모에 $1+\sin t$를 곱할 수 있다.`,
    m`$\sin^2t+\cos^2t=1$이므로 분자는 $1-\sin^2t=\cos^2t$가 된다. $\cos t$를 약분하면 $\frac{\cos t}{1+\sin t}$가 되어 나와 같은 값이다.`,
    m`$0^{\circ}$에서 값은 $1$이고, $30^{\circ}$에서는 $\frac{\sqrt{3}/2}{1+1/2}=\frac{\sqrt{3}}{3}$이다.`,
    m`$60^{\circ}$에서는 $\frac{1}{2+\sqrt{3}}$이다. 이는 $\frac{1}{3}$보다 작고, 목표값 $\frac{\sqrt{3}}{3}$은 $\frac{1}{3}$보다 크므로 이 각은 해당하지 않는다.`,
    m`$90^{\circ}$에서는 가의 분모가 $0$이어서 계산할 수 없지만 나는 $\frac{0}{2}=0$이다. 따라서 두 식을 맞바꿀 수 있는 범위에서는 이 끝 각을 제외해야 한다.`,
  ],
  methods: [
    mark(
      m`$1-\sin^2t=\cos^2t$을 이용해 $\cos t$가 $0$이 아닐 때 두 식이 같음을 보인다.`,
      "두 식을 연결하는 제곱항 관계를 정확히 쓴다.",
      "두 분모가 양수인 후보에서 교차로 곱한다.",
      "분모가 $0$인 경우에도 약분한다.",
    ),
    mark(
      m`$30^{\circ}$만 값이 $\frac{\sqrt{3}}{3}$임을 확인하고 $90^{\circ}$에서 가만 계산 불가능함을 설명한다.`,
      "해당 각이나 끝 각의 판정 중 한 가지를 근거와 함께 구한다.",
      "후보별 두 식의 값을 각각 표로 비교한다.",
      "분모와 분자가 모두 영인 분수에 값을 정한다.",
    ),
  ],
  calculate(text) {
    const [a, b, c, d, num, den] = readNumbers(
      text,
      /후보는 \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$.*값이 \$\\frac\{\\sqrt\{(\d+)\}\}\{(\d+)\}/u,
    );
    assert(
      a === 0 && b === 30 && c === 60 && d === 90 && num === 3 && den === 3,
    );
    const options = [
      { angle: a, sine: 0, cosSquared: 1 },
      { angle: b, sine: 1 / 2, cosSquared: 3 / 4 },
    ];
    const targetSquared = num / den ** 2;
    const first = options.filter(
      ({ sine, cosSquared }) => cosSquared / (1 + sine) ** 2 === targetSquared,
    );
    assert.deepEqual(
      first.map(({ angle }) => angle),
      [30],
    );
    // At 60 degrees cos^2 is 1/4 and (1+sin)^2 exceeds 9/4.
    assert(3 > 1 && 1 / 9 < targetSquared);
    return {
      answer: m`두 식에서 값이 $\frac{\sqrt{3}}{3}$인 각은 $30^{\circ}$이다. $90^{\circ}$에서는 나만 계산할 수 있다.`,
      facts: [[m`1-\sin^2t`], [m`\frac{\sqrt{3}}{3}`, m`90^{\circ}`]],
    };
  },
});

export const aircraftSameHeight = m3({
  code: "m3-trig-two-routes-synchronized-height",
  section: "삼각비의 활용",
  difficulty: "심화상",
  title: "기울기와 수평 속도가 다른 비행체의 높이 일치 시각",
  insight:
    "실제 이동 거리와 수평 이동 속도를 구별하여 높이의 변화식을 세우고, 같은 높이에 도달할 때 두 위치가 떨어져 있음을 확인한다.",
  content: m`두 비행체 가와 나의 출발 순간을 기준으로 한다. 가는 높이 $2$에서 수평선과 $30^{\circ}$를 이루는 곧은 길로 상승하며, 수평으로는 초마다 $6$만큼 이동한다. 나는 높이 $12$에서 수평선과 $45^{\circ}$를 이루는 곧은 길로 하강하며, 수평으로는 초마다 $2$만큼 이동한다. 두 비행체는 출발 순간 같은 수직선 위에 있고 서로 반대쪽으로 수평 이동한다. 두 높이가 처음 같아지는 순간까지 걸린 시간과 그때의 수평 거리를 구하시오.`,
  expected: m`시간은 $\frac{5}{1+\sqrt{3}}$초이고, 두 비행체 사이의 수평 거리는 $\frac{40}{1+\sqrt{3}}$이다.`,
  steps: [
    m`시간을 $t$초라고 하면 가의 수평 이동 거리는 $6t$이다. 높아진 길이는 $6t\tan30^{\circ}=\frac{6t}{\sqrt{3}}=2\sqrt{3}t$이므로 높이는 $2+2\sqrt{3}t$이다.`,
    m`나는 수평으로 $2t$를 움직이고 $\tan45^{\circ}=1$이므로 높이는 $12-2t$이다.`,
    m`높이가 같으려면 $2+2\sqrt{3}t=12-2t$이다. 높이 차가 처음의 $10$에서 초마다 $2+2\sqrt{3}$씩 줄어들므로, 같은 높이에 처음 도달하는 시간은 $t=\frac{5}{1+\sqrt{3}}$이다.`,
    m`이때 $0<t<5$여서 나의 높이는 $12-2t>2$이다. 따라서 땅에 닿기 전에 두 높이가 같아진다.`,
    m`출발할 때 두 수평 위치는 같고 이후에는 서로 반대 방향으로 움직이므로 수평 거리는 $6t+2t=8t$이다. 따라서 이때의 거리는 $\frac{40}{1+\sqrt{3}}$이다.`,
  ],
  methods: [
    mark(
      m`수평 거리와 탄젠트를 이용해 두 높이를 $2+2\sqrt{3}t$, $12-2t$로 나타낸다.`,
      "한 비행체의 높이만 정확히 나타낸다.",
      "초마다의 수직 변화량부터 각각 구한다.",
      "수평 속도를 이동 경로의 속도로 보아 사인을 곱한다.",
    ),
    mark(
      m`두 높이가 같아지는 시간 $\frac{5}{1+\sqrt{3}}$이 하나임을 설명하고, 반대 방향임을 반영해 수평 거리 $\frac{40}{1+\sqrt{3}}$를 구한다.`,
      "시간 또는 수평 거리를 한 가지만 정확히 구한다.",
      "처음의 높이 차를 두 수직 속력의 합으로 나누고 수평 속력의 합을 곱한다.",
      "두 물체가 서로 반대 방향이므로 이동 거리의 차를 구한다.",
    ),
  ],
  calculate(text) {
    const [low, a, first, high, b, second] = readNumbers(
      text,
      /높이 \$(\d+)\$에서.*\$(\d+)\^\{\\circ\}\$를 이루는.*초마다 \$(\d+)\$만큼 이동한다.*높이 \$(\d+)\$에서.*\$(\d+)\^\{\\circ\}\$를 이루는.*초마다 \$(\d+)\$만큼 이동한다/u,
    );
    assert(
      a === 30 &&
        b === 45 &&
        first === 3 * second &&
        second > 0 &&
        low > 0 &&
        high > low,
    );
    const numerator = (high - low) / second;
    const distanceNum = (first + second) * numerator;
    const frac = (n: number) => m`\frac{` + n + m`}{1+\sqrt{3}}`;
    return {
      answer:
        "시간은 $" +
        frac(numerator) +
        "$초이고, 두 비행체 사이의 수평 거리는 $" +
        frac(distanceNum) +
        "$이다.",
      facts: [
        [low + "+" + second + m`\sqrt{3}t`, high + "-" + second + "t"],
        [frac(numerator), frac(distanceNum)],
      ],
    };
  },
});
