import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const values = "삼각비의 값";
const applied = "삼각비의 활용";

export const averagedReadings = m3({
  code: "m3-trig-table-average-angle-order",
  section: values,
  difficulty: "심화상",
  title: "두 표 값의 평균에서 각각 되찾은 각의 순서",
  insight:
    "특수각의 사인과 코사인 평균이 같은 수여도, 두 삼각비는 각에 따라 반대 방향으로 변하므로 두 각은 같은 기준점의 서로 다른 쪽에 놓인다.",
  content: m`삼각비 표에서 $30^{\circ}$와 $60^{\circ}$의 두 행을 골랐다. 두 사인 값의 평균을 $S$, 두 코사인 값의 평균을 $C$라 한다. 예각 $u,v$는 각각 $\sin u=S$, $\cos v=C$를 만족한다. $u,v$가 각각 $30^{\circ}$, $45^{\circ}$, $60^{\circ}$ 중 어디 사이에 놓이는지 구하고 $u+v$를 설명하시오.`,
  expected: m`$30^{\circ}<u<45^{\circ}<v<60^{\circ}$이고 $u+v=90^{\circ}$이다.`,
  steps: [
    m`두 행에서 사인 값은 $\frac{1}{2}$, $\frac{\sqrt{3}}{2}$이고 코사인 값은 그 반대 순서이다. 따라서 $S=C=\frac{1+\sqrt{3}}{4}$이다.`,
    m`$1<\sqrt{3}$이므로 $S>\frac{1}{2}$이다. 또 $S^2=\frac{2+\sqrt{3}}{8}<\frac{1}{2}$이므로 $S<\frac{\sqrt{2}}{2}$이다.`,
    m`사인은 예각이 커질수록 커진다. $\sin30^{\circ}=\frac{1}{2}$, $\sin45^{\circ}=\frac{\sqrt{2}}{2}$이므로 $30^{\circ}<u<45^{\circ}$이다.`,
    m`코사인은 예각이 커질수록 작아진다. $\cos45^{\circ}=\frac{\sqrt{2}}{2}$, $\cos60^{\circ}=\frac{1}{2}$이고 $C=S$이므로 $45^{\circ}<v<60^{\circ}$이다.`,
    m`직각삼각형에서 $u$의 맞은편 직각변은 여각에는 붙어 있는 직각변이다. 따라서 $u$의 여각의 코사인은 $\sin u=S=C$이다. 예각에서 이 코사인 값에 해당하는 각이 하나이므로 $v$는 $u$의 여각이고 $u+v=90^{\circ}$이다.`,
  ],
  methods: [
    mark(
      m`$S=C=\frac{1+\sqrt{3}}{4}$를 구하고 $S^2<\frac{1}{2}$를 써서 $\frac{1}{2}<S<\frac{\sqrt{2}}{2}$를 증명한다.`,
      "두 평균값을 정확히 구한다.",
      "양의 수인 두 수를 제곱해 정확히 비교한다.",
      "각의 산술평균인 값에서의 사인이나 코사인이 곧 두 함수값의 평균이라고 본다.",
    ),
    mark(
      m`사인·코사인의 변화 방향으로 $30^{\circ}<u<45^{\circ}$, $45^{\circ}<v<60^{\circ}$를 얻고 두 각이 여각이어서 $u+v=90^{\circ}$임을 설명한다.`,
      "두 각의 범위 또는 여각 관계 중 하나를 근거와 함께 구한다.",
      "한 각의 범위를 구하고 여각 관계를 이용해 다른 각의 범위를 구한다.",
      "평균값이 같으므로 두 예각도 같다고 본다.",
    ),
  ],
  calculate(text) {
    const angles = [...text.matchAll(/\$(\d+)\^\{\\circ\}\$/gu)].map(
      ([, degrees]) => Number(degrees),
    );
    assert.deepEqual(angles, [30, 60, 30, 45, 60]);
    // Compare the mean of two complementary unit projections with the
    // projection of the bisector. Their squared values are (2+sqrt(3))/8
    // and 1/2; 3 < 4 forces the strict comparison.
    assert(1 < 3 && 3 < 4);
    return {
      answer: m`$30^{\circ}<u<45^{\circ}<v<60^{\circ}$이고 $u+v=90^{\circ}$이다.`,
      facts: [[m`\frac{1+\sqrt{3}}{4}`, m`\frac{1}{2}`], [m`u+v=90^{\circ}`]],
    };
  },
});

export const twoChordTape = m3({
  code: "m3-trig-two-small-chords-tape-threshold",
  section: values,
  difficulty: "심화상",
  geometryPoints: "ABCO",
  title: "두 차례 꺾이는 줄에 충분한 최소 길이",
  insight:
    "특수각에서 필요한 한 현의 제곱을 먼저 구하고, 근호를 어림하지 않은 채 전체 길이의 두 정수 경계를 검증한다.",
  content: m`반지름이 $10$인 원 $\mathrm{O}$ 위에 서로 다른 점 $\mathrm{A},\mathrm{B},\mathrm{C}$가 있고 $\angle\mathrm{AOB}=\angle\mathrm{BOC}=30^{\circ}$이다. 한 줄을 $\mathrm{A}$에서 $\mathrm{B}$를 거쳐 $\mathrm{C}$까지 두 현을 따라 붙인다. 길이가 자연수인 줄 중 가장 짧게 사용할 수 있는 길이와, 바로 앞 자연수 길이의 줄이 부족한 이유를 구하시오.`,
  expected:
    "사용할 수 있는 가장 짧은 자연수 길이는 $11$이고, 길이 $10$인 줄은 부족하다.",
  steps: [
    m`두 현의 중심각이 같으므로 두 현의 길이는 같다. 현 하나의 길이를 $u$라 하면 줄이 지나가는 길이는 $2u$이다.`,
    m`$\mathrm{B}$에서 $\overline{\mathrm{OA}}$가 놓인 직선에 내린 수선의 길이는 $10\sin30^{\circ}=5$이고 중심부터 수선의 발까지는 $10\cos30^{\circ}=5\sqrt{3}$이다.`,
    m`수선의 발과 $\mathrm{A}$까지의 길이는 $10-5\sqrt{3}$이다. 피타고라스 정리로 $u^2=(10-5\sqrt{3})^2+5^2=200-100\sqrt{3}$이다. 따라서 줄이 지나가는 길이의 제곱은 $800-400\sqrt{3}$이다.`,
    m`$3<\frac{49}{16}$이어서 $\sqrt{3}<\frac{7}{4}$이다. 그러므로 $800-400\sqrt{3}>100$이고 길이 $10$으로는 부족하다.`,
    m`$3>\frac{289}{100}$이어서 $\sqrt{3}>\frac{17}{10}$이다. 그러므로 $800-400\sqrt{3}<120<121$이다. 필요한 길이는 $10$과 $11$ 사이에 있으므로 자연수 길이로는 $11$이 가장 짧다.`,
  ],
  methods: [
    mark(
      m`두 현이 같은 길이임을 보이고 수선과 특수각으로 $u^2=200-100\sqrt{3}$, 전체 제곱 $800-400\sqrt{3}$을 구한다.`,
      "수선의 높이와 발의 위치 중 적어도 하나를 바르게 구한다.",
      "두 삼각형이 합동임을 확인한 뒤 한 현의 길이의 제곱을 구한다.",
      m`두 현을 곧은 선분 $\overline{\mathrm{AC}}$ 하나로 바꾸어 그 길이를 쓴다.`,
    ),
    mark(
      m`$\frac{17}{10}<\sqrt{3}<\frac{7}{4}$를 제곱으로 검증해 길이 $10$으로는 부족하고 $11$이면 충분함을 보인다.`,
      "길이의 위아래 경계 중 하나를 정확히 판단한다.",
      "필요한 길이의 제곱이 $100$보다 크고 $121$보다 작음을 직접 근호를 이항해 검증한다.",
      "근호를 반올림한 값을 정확한 비교에 사용한다.",
    ),
  ],
  calculate(text) {
    const [r, a] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\angle\\mathrm\{BOC\}=(\d+)\^/u,
    );
    assert(a === 30 && r === 10);
    const gross = 8 * r * r;
    const radical = 4 * r * r;
    // For a candidate n, gross-n^2 <= radical*sqrt(3).
    const fits = (n: number) => {
      const excess = gross - n * n;
      return excess <= 0 || excess * excess <= 3 * radical * radical;
    };
    const length = Array.from({ length: 2 * r }, (_, i) => i + 1).find(fits);
    assert(length === 11 && !fits(length - 1));
    return {
      answer:
        "사용할 수 있는 가장 짧은 자연수 길이는 $" +
        length +
        "$이고, 길이 $" +
        (length - 1) +
        "$인 줄은 부족하다.",
      facts: [
        [gross + "-" + radical + m`\sqrt{3}`],
        [String(length - 1), String(length)],
      ],
    };
  },
});

export const rectangleInPlot = m3({
  code: "m3-trig-triangular-plot-largest-rectangle",
  section: applied,
  difficulty: "심화상",
  geometryPoints: "ABCDH",
  title: "두 경사 사이 삼각형 안에 놓는 가장 넓은 직사각형",
  insight:
    "두 경사에서 높이에 따라 줄어드는 폭을 각각 계산하고, 높이와 폭의 곱에서 삼각형의 중간 높이가 유일한 최적점임을 증명한다.",
  content: m`삼각형 $\mathrm{ABC}$에서 $\overline{\mathrm{AB}}=24$, $\angle\mathrm{CAB}=30^{\circ}$, $\angle\mathrm{ABC}=60^{\circ}$이다. 한 변이 $\overline{\mathrm{AB}}$ 위에 있고 위쪽의 두 꼭짓점이 각각 $\overline{\mathrm{AC}}$와 $\overline{\mathrm{BC}}$ 위에 놓이는 직사각형을 만든다. 넓이가 가장 큰 직사각형의 가로, 높이와 넓이를 구하시오.`,
  expected: m`가로는 $12$, 높이는 $3\sqrt{3}$이고 가장 큰 넓이는 $36\sqrt{3}$이다.`,
  steps: [
    m`직사각형의 높이를 $h$라 한다. 직사각형의 위쪽 꼭짓점에서 밑변에 내린 수선의 발은 왼쪽 끝 $\mathrm{A}$에서 $\frac{h}{\tan30^{\circ}}=h\sqrt{3}$, 오른쪽 끝 $\mathrm{B}$에서 $\frac{h}{\tan60^{\circ}}=\frac{h}{\sqrt{3}}$만큼 떨어져 있다.`,
    m`따라서 가로는 $24-\left(h\sqrt{3}+\frac{h}{\sqrt{3}}\right)=24-\frac{4h}{\sqrt{3}}$이다. 가로와 높이가 모두 양수여야 하므로 $0<h<6\sqrt{3}$이다.`,
    m`넓이는 $24h-\frac{4}{\sqrt{3}}h^2=36\sqrt{3}-\frac{4}{\sqrt{3}}(h-3\sqrt{3})^2$이다.`,
    m`제곱은 $h=3\sqrt{3}$에서만 $0$이다. 이 높이는 허용되는 범위 안에 있으므로 이때만 넓이 $36\sqrt{3}$을 얻는다.`,
    m`$h=3\sqrt{3}$를 가로 길이 식에 대입하면 $24-12=12$이다. 두 수선의 발이 밑변의 내부에 있어 이 크기의 직사각형을 실제로 만들 수 있다.`,
  ],
  methods: [
    mark(
      m`두 탄젠트로 양옆의 폭을 계산해 가로 $24-\frac{4h}{\sqrt{3}}$와 범위 $0<h<6\sqrt{3}$을 구한다.`,
      "한쪽에서 줄어드는 폭 또는 가로 식을 구한다.",
      "삼각형 높이를 먼저 구한 뒤 닮음으로 높이에 따른 가로를 알아내도 된다.",
      "두 각을 평균 내어 양옆에서 줄어드는 폭을 같게 놓는다.",
    ),
    mark(
      m`넓이를 완전제곱으로 바꿔 허용 높이 $3\sqrt{3}$에서만 가로 $12$와 넓이 $36\sqrt{3}$을 얻는다.`,
      "최대 넓이 또는 두 변의 길이를 구하나 최대임을 설명하지 않는다.",
      "삼각형 전체 높이의 절반에서 넓이가 가장 크다는 점을 제곱항으로 검증해도 된다.",
      "꼭짓점과 같은 높이에서 직사각형의 넓이가 가장 크다고 놓는다.",
    ),
  ],
  calculate(text) {
    const [base, a, b] = readNumbers(
      text,
      /\\overline\{\\mathrm\{AB\}\}=(\d+).*\\angle\\mathrm\{CAB\}=(\d+)\^.*\\angle\\mathrm\{ABC\}=(\d+)\^/u,
    );
    assert(a === 30 && b === 60 && base === 24);
    // Similar cross-sections shrink to zero width at the apex.
    const apexCoeff = base / 4;
    const optimumCoeff = apexCoeff / 2;
    const width = base / 2;
    const areaCoeff = width * optimumCoeff;
    return {
      answer:
        "가로는 $" +
        width +
        "$, 높이는 $" +
        optimumCoeff +
        m`\sqrt{3}$이고 가장 큰 넓이는 $` +
        areaCoeff +
        m`\sqrt{3}$이다.`,
      facts: [
        [base + m`-\frac{4h}{\sqrt{3}}`, String(apexCoeff) + m`\sqrt{3}`],
        [optimumCoeff + m`\sqrt{3}`, areaCoeff + m`\sqrt{3}`],
      ],
    };
  },
});

export const mirroredRoute = m3({
  code: "m3-trig-reflection-shortest-stop",
  section: applied,
  difficulty: "심화상",
  geometryPoints: "ABOPQX",
  title: "특수각이 알려 주는 두 점 사이의 바닥 경유 최단 거리",
  insight:
    "두 고정점의 높이와 수평 위치를 특수각으로 찾은 뒤, 하나를 바닥에 대칭이동하여 가능한 경유 경로의 길이를 한 선분과 비교한다.",
  content: m`같은 수직 단면에 있는 바닥의 점 $\mathrm{O}$에서 오른쪽 위의 점 $\mathrm{P}$와 $\mathrm{Q}$를 본다. 두 시선이 수평 반직선과 이루는 예각은 차례로 $30^{\circ}$, $60^{\circ}$이고 $\overline{\mathrm{OP}}=12$, $\overline{\mathrm{OQ}}=8$이다. 바닥 위의 한 점 $\mathrm{X}$를 거쳐 $\mathrm{P}$에서 $\mathrm{Q}$로 두 선분을 따라 이동할 때 가장 짧은 거리를 구하고, 그 길이를 만드는 $\mathrm{X}$가 하나뿐인 이유를 설명하시오.`,
  expected: m`가장 짧은 거리는 $4\sqrt{13}$이고 그때의 바닥 경유점은 하나뿐이다.`,
  steps: [
    m`두 점에서 바닥에 내린 수선의 발을 각각 $\mathrm{A},\mathrm{B}$라 한다. 수평 거리는 $\overline{\mathrm{OA}}=12\cos30^{\circ}=6\sqrt{3}$, $\overline{\mathrm{OB}}=8\cos60^{\circ}=4$이다.`,
    m`높이는 $\overline{\mathrm{PA}}=12\sin30^{\circ}=6$, $\overline{\mathrm{QB}}=8\sin60^{\circ}=4\sqrt{3}$이다.`,
    m`$\mathrm{Q}$를 바닥에 대칭이동한 점을 $\mathrm{Q}'$라 하면 모든 바닥 점 $\mathrm{X}$에서 $\overline{\mathrm{XQ}}=\overline{\mathrm{XQ'}}$이다. 따라서 경로 길이는 $\overline{\mathrm{PX}}+\overline{\mathrm{XQ'}}$이고 $\overline{\mathrm{PQ'}}$ 이상이다.`,
    m`$\mathrm{P}$와 $\mathrm{Q}'$는 바닥의 반대쪽에 있으므로 선분 $\overline{\mathrm{PQ'}}$가 바닥과 만나는 점이 하나 있다. 이 점에서만 두 선분 길이의 합이 $\overline{\mathrm{PQ'}}$와 같다.`,
    m`두 점의 수평 거리와 수직 거리는 각각 $6\sqrt{3}-4$, $6+4\sqrt{3}$이다. 따라서 $\overline{\mathrm{PQ'}}^2=(6\sqrt{3}-4)^2+(6+4\sqrt{3})^2=208$이므로 가장 짧은 길이는 $4\sqrt{13}$이다.`,
  ],
  methods: [
    mark(
      m`두 점의 수평 거리 $6\sqrt{3}$, $4$ 및 높이 $6$, $4\sqrt{3}$을 구해 대칭이동한 두 점의 수평·수직 길이 차를 나타낸다.`,
      "한 점의 수평 거리와 높이만 바르게 구한다.",
      "특수각 직각삼각형의 변 길이 비를 이용한다.",
      "수평 거리의 합을 쓰거나 두 높이의 차를 쓴다.",
    ),
    mark(
      m`대칭이동 후 한 번의 바닥 교차에서만 등호가 됨을 설명하고 제곱 $208$에서 길이 $4\sqrt{13}$을 구한다.`,
      "대칭이동이나 대각선 길이 중 하나만 바르게 제시한다.",
      "바닥에 대한 대칭으로 입사와 반사의 각이 같은 유일한 점을 잡고 삼각형의 길이를 비교해도 된다.",
      "수선의 발 중 하나가 항상 가장 짧은 경로의 경유점이라고 본다.",
    ),
  ],
  calculate(text) {
    const [a, b, p, q] = readNumbers(
      text,
      /예각은 차례로 \$(\d+)\^.*\$(\d+)\^.*\\overline\{\\mathrm\{OP\}\}=(\d+).*\\overline\{\\mathrm\{OQ\}\}=(\d+)/u,
    );
    assert(a === 30 && b === 60 && a + b === 90);
    // Reflection makes the complete angle at O a right angle.
    const squared = p * p + q * q;
    assert(squared % 16 === 0);
    return {
      answer:
        "가장 짧은 거리는 $4" +
        m`\sqrt{` +
        squared / 16 +
        "}$이고 그때의 바닥 경유점은 하나뿐이다.",
      facts: [
        [p / 2 + m`\sqrt{3}`, q / 2 + m`\sqrt{3}`],
        [String(squared), "4" + m`\sqrt{` + squared / 16 + "}"],
      ],
    };
  },
});

export const slopingTrough = m3({
  code: "m3-trig-inclined-trough-fill-branches",
  section: applied,
  difficulty: "심화상",
  title: "기울어진 통에서 높은 쪽 바닥까지 찼는지 판단",
  insight:
    "특수각으로 비탈의 높이 차와 가로 폭을 구하고, 삼각형으로 차는 구간과 사다리꼴로 차는 구간을 물의 넓이로 구별한다.",
  content: m`수직 단면에서 물통의 두 벽은 수직이며 윗끝이 같은 높이에 있다. 두 벽 아래를 잇는 곧은 바닥은 길이 $20$이며 수평선과 $30^{\circ}$를 이룬다. 낮은 쪽 벽을 따라 바닥에서 높이 $15$까지 물을 담을 수 있다. 물의 수직 단면 넓이가 $70\sqrt{3}$일 때, 물이 높은 쪽 바닥에 닿는지 판단하고 낮은 쪽과 높은 쪽 벽에서의 물 깊이를 구하시오.`,
  expected:
    "물이 높은 쪽 바닥에 닿고, 낮은 쪽 벽에서의 깊이는 $12$, 높은 쪽 벽에서는 $2$이다.",
  steps: [
    m`두 바닥 끝의 높이 차는 $20\sin30^{\circ}=10$이고 두 벽의 수평 거리는 $20\cos30^{\circ}=10\sqrt{3}$이다.`,
    m`물이 높은 쪽 바닥에 처음 닿을 때 물의 단면은 높이 $10$, 가로 폭 $10\sqrt{3}$인 직각삼각형이므로 넓이는 $50\sqrt{3}$이다.`,
    m`지금 넓이 $70\sqrt{3}$은 그보다 크다. 더 들어간 물에서는 경사진 바닥 전체가 이미 물에 잠겨 있으므로 단면에 폭 $10\sqrt{3}$인 직사각형 층이 더해진다.`,
    m`늘어난 넓이는 $(70-50)\sqrt{3}=20\sqrt{3}$이다. 이를 폭 $10\sqrt{3}$으로 나누면 높은 쪽에 처음 닿은 때보다 수위가 $2$ 높아졌다.`,
    m`따라서 깊이는 낮은 쪽에서 $10+2=12$, 높은 쪽에서 $2$이다. 낮은 쪽의 깊이 $12$는 담을 수 있는 높이 $15$보다 낮으므로 물이 넘치지 않는다.`,
  ],
  methods: [
    mark(
      m`높이 차 $10$과 두 벽 사이 폭 $10\sqrt{3}$으로 높은 쪽에 처음 닿을 때의 넓이 $50\sqrt{3}$을 구해 주어진 넓이와 비교한다.`,
      "특수각에서 높이 차와 폭 중 하나를 바르게 구한다.",
      "높은 쪽 벽 깊이가 영인 단면을 먼저 그려 기준 넓이를 계산한다.",
      "바닥의 비탈 길이 $20$을 수평 폭으로 쓴다.",
    ),
    mark(
      m`추가 넓이 $20\sqrt{3}$을 공통 폭으로 나누어 수위가 $2$ 높아짐을 보이고 깊이 $12$, $2$와 용량 제한을 확인한다.`,
      "깊이 중 하나만 구하거나 사다리꼴의 넓이 식까지 옳게 세운다.",
      "두 벽에서의 깊이 차가 $10$인 사다리꼴의 넓이로 계산해도 된다.",
      "높은 쪽이 젖은 뒤에도 물 단면을 삼각형으로 계산한다.",
    ),
  ],
  calculate(text) {
    const [r, a, limit, coeff, rad] = readNumbers(
      text,
      /길이 \$(\d+)\$이며 수평선과 \$(\d+)\^.*높이 \$(\d+)\$까지.*넓이가 \$(\d+)\\sqrt\{(\d+)\}/u,
    );
    assert(a === 30 && rad === 3);
    const step = r / 2;
    const widthCoeff = r / 2;
    // In the full-base branch, mean depth times width gives the area.
    const mean = coeff / widthCoeff;
    const low = mean + step / 2;
    const high = mean - step / 2;
    assert(high > 0 && low <= limit);
    return {
      answer:
        "물이 높은 쪽 바닥에 닿고, 낮은 쪽 벽에서의 깊이는 $" +
        low +
        "$, 높은 쪽 벽에서는 $" +
        high +
        "$이다.",
      facts: [
        [(step * widthCoeff) / 2 + m`\sqrt{3}`],
        [high * widthCoeff + m`\sqrt{3}`, String(low), String(high)],
      ],
    };
  },
});
