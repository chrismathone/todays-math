import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const chords = "원과 현";
const tangents = "원의 접선";
const inscribed = "원주각";

export const nestedBands = m3({
  code: "m3-chords-concentric-bands",
  section: chords,
  difficulty: "심화중",
  title: "겹쳐 놓은 원에서 두 띠 넓이와 건너뛴 현",
  insight:
    "접점이 현의 중점인 직각삼각형에서 반지름 제곱의 차를 얻고, 이 차를 더해 두 겹을 한꺼번에 건너는 현을 구한다.",
  content: m`중심이 같은 작은 원, 중간 원, 큰 원이 있다. 작은 원에 접하는 직선이 중간 원에 만드는 현의 길이는 $10$이다. 중간 원에 접하는 직선이 큰 원에 만드는 현의 길이는 $24$이다. 작은 원과 중간 원 사이 띠의 넓이와 중간 원과 큰 원 사이 띠의 넓이의 비를 구하시오. 작은 원에 접하는 직선이 큰 원에 만드는 현의 길이도 설명하시오.`,
  expected:
    "안쪽 띠와 바깥쪽 띠의 넓이의 비는 $25:144$이고, 묻는 현의 길이는 $26$이다.",
  steps: [
    "접점에 그은 반지름은 직선에 수직이다. 세 원의 중심이 같으므로 그 접점은 더 큰 원에 생기는 현의 중점이다.",
    m`세 반지름을 작은 것부터 $r,s,t$라 하면 피타고라스 정리로 $s^2-r^2=5^2=25$, $t^2-s^2=12^2=144$이다.`,
    m`두 띠의 넓이는 각각 $\pi(s^2-r^2)$과 $\pi(t^2-s^2)$이므로 비는 $25:144$이다.`,
    "작은 원의 접선과 큰 원이 만드는 현의 절반을 $h$라 하면 $h^2=t^2-r^2$이다. 두 제곱의 차를 더하면 $t^2-r^2=25+144=169$이다.",
    "따라서 $h=13$이고 현 전체의 길이는 $26$이다. 반지름을 각각 몰라도 두 차만으로 길이를 구할 수 있다.",
  ],
  methods: [
    mark(
      "$s^2-r^2=5^2=25$, $t^2-s^2=12^2=144$를 구해 띠 넓이의 비가 $25:144$임을 설명한다.",
      "두 현의 중점에서 반쪽 길이를 바르게 구한다.",
      "각 띠의 넓이를 반현 길이 제곱의 원의 넓이로 해석해도 된다.",
      "현 길이의 비 자체가 넓이의 비라고 본다.",
    ),
    mark(
      "$t^2-r^2=25+144=169$로부터 반현 $13$과 전체 길이 $26$을 구한다.",
      "두 차를 더해 반현의 제곱을 구한다.",
      "반현 $5$와 $12$를 직각변으로 하는 삼각형의 빗변을 사용한다.",
      "두 반현 또는 두 현의 길이를 그대로 더한다.",
    ),
  ],
  calculate(text) {
    const [inner, outer] = readNumbers(
      text,
      /현의 길이는 \$(\d+)\$.*현의 길이는 \$(\d+)\$/u,
    );
    const u = (inner / 2) ** 2;
    const v = (outer / 2) ** 2;
    const diameterOfCut = Math.sqrt(inner ** 2 + outer ** 2);
    assert(Number.isInteger(diameterOfCut));
    return {
      answer:
        "안쪽 띠와 바깥쪽 띠의 넓이의 비는 $" +
        u +
        ":" +
        v +
        "$이고, 묻는 현의 길이는 $" +
        diameterOfCut +
        "$이다.",
      facts: [
        [u + ":" + v],
        [u + "+" + v + "=" + (u + v), String(diameterOfCut)],
      ],
    };
  },
});

export const chordMidpoints = m3({
  code: "m3-chords-midpoint-network-parallel",
  section: chords,
  difficulty: "심화상",
  geometryPoints: "OPQR",
  title: "세 현의 중점 거리로 평행한 두 현 판별",
  insight:
    "같은 길이인 세 현의 중점이 중심에서 같은 거리에 있음을 이용하여, 중점이 그 작은 원의 지름 양끝인 경우를 분리한다.",
  content: m`반지름이 $13$인 원 $\mathrm{O}$에 길이가 모두 $24$인 서로 다른 현 세 개가 있다. 세 현의 중점은 각각 $\mathrm{P},\mathrm{Q},\mathrm{R}$이고 $\overline{\mathrm{PQ}}=6$, $\overline{\mathrm{QR}}=8$, $\overline{\mathrm{PR}}=10$이다. 어느 두 현이 평행인지 모두 밝히고, 중심이 그 두 현 사이에 있는지 설명하시오.`,
  expected: m`$\mathrm{P}$와 $\mathrm{R}$을 중점으로 하는 두 현만 평행하고, 중심은 그 두 현 사이에 있다.`,
  steps: [
    m`중심에서 각 현의 중점에 이은 선분은 현에 수직이다. 반현의 길이가 $12$이므로 중심에서 중점까지의 거리는 $\sqrt{13^2-12^2}=5$이다.`,
    m`따라서 $\mathrm{P},\mathrm{Q},\mathrm{R}$은 중심이 $\mathrm{O}$이고 반지름이 $5$인 한 원 위에 있다.`,
    m`$\overline{\mathrm{PR}}=10$은 이 원의 지름이다. 지름의 양 끝에 수직인 두 현은 같은 직선 $\overleftrightarrow{\mathrm{PR}}$에 수직이므로 평행하고, 그 사이에 $\mathrm{O}$가 있다.`,
    m`서로 다른 두 현이 평행이면, 중심에서 각 현에 내린 수선은 한 직선 위에 놓인다. 두 중점의 중심 거리가 같으므로 그 두 중점은 서로 반대편에 놓여 $10$만큼 떨어져야 한다.`,
    m`$\overline{\mathrm{PQ}}=6$, $\overline{\mathrm{QR}}=8$은 $10$보다 작다. 따라서 $\mathrm{P},\mathrm{R}$의 두 현 외에는 평행한 짝이 없다.`,
  ],
  methods: [
    mark(
      m`각 현의 반쪽과 원의 반지름을 써서 세 중점이 모두 중심에서 $\sqrt{13^2-12^2}=5$만큼 떨어져 있음을 구한다.`,
      "원의 중심에서 중점으로 이은 선분이 현에 수직임을 확인한다.",
      "세 현이 같은 길이이므로 중심 거리도 같다는 성질과 한 현의 계산을 함께 쓴다.",
      "현 전체의 길이를 직각삼각형의 한 직각변으로 사용한다.",
    ),
    mark(
      m`$\overline{\mathrm{PR}}=10$만 지름이어서 두 현만 평행하고 중심이 그 사이에 있음을 논증한다.`,
      "평행인 한 쌍은 구했으나 다른 두 쌍을 배제하지 못한다.",
      "두 수직선이 일치하려면 중점 사이 거리가 반지름 두 배여야 함을 먼저 설명한다.",
      "중점 사이의 거리가 모두 다르면 현은 모두 평행이 아니라고 단정한다.",
    ),
  ],
  calculate(text) {
    const [r, length, pq, qr, pr] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*길이가 모두 \$(\d+)\$.*\\overline\{\\mathrm\{PQ\}\}=(\d+).*\\overline\{\\mathrm\{QR\}\}=(\d+).*\\overline\{\\mathrm\{PR\}\}=(\d+)/u,
    );
    const radiusSquared = r ** 2 - (length / 2) ** 2;
    assert(radiusSquared > 0 && pq ** 2 + qr ** 2 === pr ** 2);
    const diameters = [pq, qr, pr].map((d) => d ** 2 === 4 * radiusSquared);
    assert.deepEqual(diameters, [false, false, true]);
    return {
      answer: m`$\mathrm{P}$와 $\mathrm{R}$을 중점으로 하는 두 현만 평행하고, 중심은 그 두 현 사이에 있다.`,
      facts: [
        [
          m`\sqrt{` +
            r +
            "^2-" +
            length / 2 +
            "^2}=" +
            Math.sqrt(radiusSquared),
        ],
        [m`\overline{\mathrm{PR}}=` + pr],
      ],
    };
  },
});

export const tangentArc = m3({
  code: "m3-tangent-triangle-shortest-arc",
  section: tangents,
  difficulty: "심화중",
  geometryPoints: "ABCPQR",
  title: "외접삼각형의 꼭짓점 각으로 가장 짧은 접점 호 찾기",
  insight:
    "접선과 반지름이 이루는 두 직각으로 외접삼각형의 각을 중심각으로 옮기고, 꼭짓점에서의 순서와 호의 순서가 뒤바뀌는 이유를 밝힌다.",
  content: m`삼각형 $\mathrm{PQR}$의 내접원이 변 $\overline{\mathrm{PQ}},\overline{\mathrm{QR}},\overline{\mathrm{RP}}$에 닿는 점을 차례로 $\mathrm{A},\mathrm{B},\mathrm{C}$라 한다. 원둘레는 $120$이고 $\angle\mathrm{QPR}=48^{\circ}$, $\angle\mathrm{PQR}=72^{\circ}$이다. 세 접점으로 원둘레를 나눈 세 호 중 가장 짧은 호의 양 끝점과 그 길이를 구하고, 왜 그 호가 가장 짧은지 설명하시오.`,
  expected: m`가장 짧은 호는 $\mathrm{A}$와 $\mathrm{B}$ 사이에 있고 길이는 $36$이다.`,
  steps: [
    m`삼각형의 나머지 각은 $180^{\circ}-48^{\circ}-72^{\circ}=60^{\circ}$이다.`,
    "내심에서 이웃한 두 접점에 그은 반지름은 서로 다른 두 변에 수직이다. 내심, 두 접점, 두 변이 만나는 꼭짓점이 만드는 사각형에는 두 직각이 있다.",
    m`따라서 두 접점 사이의 중심각은 대응하는 삼각형의 꼭짓점 각을 $180^{\circ}$에서 뺀 값이다. 꼭짓점 각이 클수록 대응하는 중심각은 작다.`,
    m`삼각형에서 가장 큰 각은 $\mathrm{Q}$의 $72^{\circ}$이므로 가장 짧은 호의 양 끝은 $\mathrm{A},\mathrm{B}$이다. 이 호의 중심각은 $108^{\circ}$이다.`,
    m`이 원에서 호 길이의 비는 중심각의 비와 같으므로 가장 짧은 호의 길이는 $120\times\frac{108}{360}=36$이다.`,
  ],
  methods: [
    mark(
      m`두 접점의 직각으로 중심각과 꼭짓점 각의 합이 $180^{\circ}$임을 설명한다.`,
      "접점에서 반지름과 접선이 수직임을 확인한다.",
      "내심에서 꼭짓점에 이은 선으로 두 직각삼각형의 내각을 더해도 된다.",
      "접선 두 개의 각이 그 사이 호의 중심각과 같다고 본다.",
    ),
    mark(
      m`$\mathrm{Q}$ 각에 대응하는 $\mathrm{A},\mathrm{B}$ 사이 호의 중심각 $108^{\circ}$로 길이 $120\times\frac{108}{360}=36$을 구한다.`,
      "가장 짧은 호의 양 끝을 올바르게 고른다.",
      "세 호의 중심각과 길이를 각각 계산해 비교한다.",
      "삼각형의 가장 작은 각에 대응하는 호를 고른다.",
    ),
  ],
  calculate(text) {
    const [perimeter, p, q] = readNumbers(
      text,
      /원둘레는 \$(\d+)\$.*\\angle\\mathrm\{QPR\}=(\d+)\^.*\\angle\\mathrm\{PQR\}=(\d+)\^/u,
    );
    const z = 180 - p - q;
    const arcs = [180 - p, 180 - q, 180 - z];
    assert(
      arcs.every((a) => a < 180 && a > 0) &&
        arcs.reduce((a, b) => a + b, 0) === 360,
    );
    const small = Math.min(...arcs);
    assert(arcs.indexOf(small) === 1 && arcs.lastIndexOf(small) === 1);
    return {
      answer:
        m`가장 짧은 호는 $\mathrm{A}$와 $\mathrm{B}$ 사이에 있고 길이는 $` +
        (perimeter * small) / 360 +
        "$이다.",
      facts: [
        [m`180^{\circ}`],
        [small + m`^{\circ}`, "=" + (perimeter * small) / 360],
      ],
    };
  },
});

export const cutCorner = m3({
  code: "m3-tangent-cut-corner-excircle",
  section: tangents,
  difficulty: "심화상",
  geometryPoints: "ABCPQS",
  title: "두 접선 사이의 모서리를 잘라 만든 삼각형",
  insight:
    "세 직선의 접점이 주어진 순서에 놓인다는 사실로 붙은 접선 조각의 합을 정하고, 직각삼각형의 넓이를 복원한다.",
  content: m`두 반직선은 점 $\mathrm{A}$에서 직각을 이룬다. 그 내부에 있는 반지름 $12$인 원이 두 반직선에 각각 $\mathrm{P},\mathrm{Q}$에서 접한다. 원의 다른 접선이 선분 $\overline{\mathrm{AP}}$, $\overline{\mathrm{AQ}}$의 내부를 각각 $\mathrm{B},\mathrm{C}$에서 지나며, 이 접선의 접점은 $\overline{\mathrm{BC}}$ 안에 있다. $\overline{\mathrm{AB}}+\overline{\mathrm{AC}}=14$이면 $\overline{\mathrm{BC}}$와 삼각형 $\mathrm{ABC}$의 넓이를 구하시오.`,
  expected: m`$\overline{\mathrm{BC}}=10$이고 삼각형 $\mathrm{ABC}$의 넓이는 $24$이다.`,
  steps: [
    m`직각의 꼭짓점, 두 접점, 원의 중심은 한 변이 반지름인 정사각형을 이룬다. 따라서 $\overline{\mathrm{AP}}=\overline{\mathrm{AQ}}=12$이다.`,
    m`셋째 접선의 접점을 $\mathrm{S}$라 하면 같은 외부 점에서 그은 접선의 길이가 같아 $\overline{\mathrm{BS}}=\overline{\mathrm{BP}}$, $\overline{\mathrm{CS}}=\overline{\mathrm{CQ}}$이다.`,
    m`$\mathrm{S}$가 $\mathrm{B}$와 $\mathrm{C}$ 사이이므로 $\overline{\mathrm{BC}}=24-(\overline{\mathrm{AB}}+\overline{\mathrm{AC}})=24-14=10$이다.`,
    m`$\overline{\mathrm{AB}}=u$, $\overline{\mathrm{AC}}=v$라 하면 $u^2+v^2=100$이고 $(u+v)^2=196$이다. 따라서 $2uv=96$이다.`,
    m`삼각형의 넓이는 $uv\div2=24$이다. 두 직각변 $6$과 $8$의 순서를 바꾸어도 두 길이와 합은 성립하고 넓이는 같다.`,
  ],
  methods: [
    mark(
      m`같은 점에서 그은 접선의 길이와 접점의 순서로 $\overline{\mathrm{BC}}=24-(\overline{\mathrm{AB}}+\overline{\mathrm{AC}})=24-14=10$을 구한다.`,
      "꼭짓점에서 두 접점까지의 길이나 같은 접선 길이를 바르게 얻는다.",
      "세 쌍의 접선 조각을 한 번씩 모아 둘레를 먼저 구한다.",
      "접점이 변 가운데임을 무시하고 두 접선 조각의 차를 구한다.",
    ),
    mark(
      "$u^2+v^2=100$, $(u+v)^2=196$으로부터 $2uv=96$을 얻고 넓이 $24$를 구한다.",
      "두 직각변에 관한 식을 둘 다 구하거나 넓이 식을 세운다.",
      "$u,v$를 각각 구해 두 순서에서 넓이가 같음을 보인다.",
      "직각변의 합과 빗변을 곱하여 넓이를 구한다.",
    ),
  ],
  calculate(text) {
    const [radius, sum] = readNumbers(
      text,
      /반지름 \$(\d+)\$.*\\overline\{\\mathrm\{AB\}\}\+\\overline\{\\mathrm\{AC\}\}=(\d+)/u,
    );
    const hyp = 2 * radius - sum;
    const diff = Math.sqrt(2 * hyp ** 2 - sum ** 2);
    const u = (sum - diff) / 2;
    const v = (sum + diff) / 2;
    assert(u > 0 && v < radius && u ** 2 + v ** 2 === hyp ** 2);
    assert(radius * (u + v) - u * v === radius * hyp);
    const area = (u * v) / 2;
    return {
      answer:
        m`$\overline{\mathrm{BC}}=` +
        hyp +
        m`$이고 삼각형 $\mathrm{ABC}$의 넓이는 $` +
        area +
        "$이다.",
      facts: [
        [2 * radius + "-" + sum + "=" + hyp],
        ["2uv=" + 4 * area, String(area)],
      ],
    };
  },
});

export const parallelByAngles = m3({
  code: "m3-inscribed-angles-parallel-counterexample",
  section: inscribed,
  difficulty: "심화중",
  geometryPoints: "ABCD",
  title: "원주각으로 평행한 변을 찾을 때 현도 같은지 판정",
  insight:
    "엇각의 일치로 평행을 증명하고, 비교하는 두 현에 대응하는 별개의 호를 계산해 혼동을 바로잡는다.",
  content: m`원 위에 서로 다른 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서로 있다. $\angle\mathrm{BAC}=\angle\mathrm{ACD}=36^{\circ}$이고 $\angle\mathrm{ADB}=22^{\circ}$이다. $\overline{\mathrm{AB}}$와 $\overline{\mathrm{CD}}$가 평행인지 밝히시오. 두 현의 길이도 같은지, 각 현에 대응하는 다른 표시점을 포함하지 않는 호의 중심각을 근거로 설명하시오.`,
  expected: m`$\overline{\mathrm{AB}}$와 $\overline{\mathrm{CD}}$는 평행하고, $\overline{\mathrm{CD}}$가 더 길다.`,
  steps: [
    m`점들의 원 위 순서에 따라 두 변은 대각선 $\overline{\mathrm{AC}}$의 서로 반대쪽에 있다. $\angle\mathrm{BAC}$와 $\angle\mathrm{ACD}$는 크기가 같은 엇각이므로 두 변이 놓인 직선은 평행하다.`,
    m`원주각 $\angle\mathrm{BAC}$와 $\angle\mathrm{ACD}$가 각각 보는 호 $\mathrm{BC}$, $\mathrm{DA}$의 중심각은 모두 $72^{\circ}$이다.`,
    m`$\angle\mathrm{ADB}$가 보는 호 $\mathrm{AB}$의 중심각은 $44^{\circ}$이다.`,
    m`원 한 바퀴에서 세 각을 빼면 호 $\mathrm{CD}$의 중심각은 $360^{\circ}-72^{\circ}-72^{\circ}-44^{\circ}=172^{\circ}$이다.`,
    m`두 각은 모두 $180^{\circ}$보다 작다. 같은 원에서는 반원까지 중심각이 클수록 현이 길고 $172^{\circ}>44^{\circ}$이므로 $\overline{\mathrm{CD}}$가 더 길다.`,
  ],
  methods: [
    mark(
      m`$\angle\mathrm{BAC}$와 $\angle\mathrm{ACD}$가 엇각이므로 두 직선이 평행임을 증명한다.`,
      m`공통으로 두 직선을 가로지르는 $\overline{\mathrm{AC}}$를 찾는다.`,
      m`호 $\mathrm{AD}$와 $\mathrm{BC}$가 같아 맞은편 엇각이 같다는 순서로 설명한다.`,
      "평행과 선분 길이가 같다는 결론을 한 성질로 다룬다.",
    ),
    mark(
      m`두 해당 호의 중심각 $44^{\circ}$, $172^{\circ}$를 구하고 둘 다 반원보다 작아 $172^{\circ}>44^{\circ}$에서 더 긴 현을 고른다.`,
      "한 현에 대한 중심각은 바르게 구한다.",
      "두 중심각의 절반에 대응하는 직각삼각형의 반현을 비교한다.",
      m`$36^{\circ}$ 두 개를 호 $\mathrm{AB}$와 $\mathrm{CD}$에 직접 대응시킨다.`,
    ),
  ],
  calculate(text) {
    const [equal, separate] = readNumbers(
      text,
      /\\angle\\mathrm\{ACD\}=(\d+)\^.*\\angle\\mathrm\{ADB\}=(\d+)\^/u,
    );
    const ab = separate * 2;
    const cd = 360 - ab - 4 * equal;
    assert(cd > ab && cd < 180);
    return {
      answer: m`$\overline{\mathrm{AB}}$와 $\overline{\mathrm{CD}}$는 평행하고, $\overline{\mathrm{CD}}$가 더 길다.`,
      facts: [["엇각"], [cd + m`^{\circ}>` + ab + m`^{\circ}`]],
    };
  },
});

export const crossingArcs = m3({
  code: "m3-inscribed-crossing-exterior-arcs",
  section: inscribed,
  difficulty: "심화상",
  geometryPoints: "ABCDP",
  title: "교차한 두 현의 외각으로 보이지 않는 호 구하기",
  insight:
    "원 안의 교차각을 삼각형의 외각으로 나누어, 서로 떨어진 두 호의 합을 복원한다.",
  content: m`원 위에 서로 다른 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서로 있고, 두 현 $\overline{\mathrm{AC}}$와 $\overline{\mathrm{BD}}$의 교점은 $\mathrm{P}$이다. $\angle\mathrm{APB}=70^{\circ}$, $\angle\mathrm{BAC}=40^{\circ}$이다. 다른 표시점을 포함하지 않는 호 $\mathrm{AB}$와 호 $\mathrm{CD}$의 길이 비가 $3:2$일 때, 두 호의 중심각과 $\angle\mathrm{BCD}$의 크기를 구하시오.`,
  expected: m`호 $\mathrm{AB}$, $\mathrm{CD}$의 중심각은 차례로 $84^{\circ}$, $56^{\circ}$이고, $\angle\mathrm{BCD}=112^{\circ}$이다.`,
  steps: [
    m`$\angle\mathrm{APB}$는 삼각형 $\mathrm{PBC}$의 $\mathrm{P}$에서의 외각이므로 $\angle\mathrm{APB}=\angle\mathrm{PBC}+\angle\mathrm{BCP}$이다.`,
    m`$\angle\mathrm{PBC}=\angle\mathrm{DBC}$는 호 $\mathrm{CD}$를 보고 $\angle\mathrm{BCP}=\angle\mathrm{BCA}$는 호 $\mathrm{AB}$를 본다. 따라서 호 $\mathrm{AB}$와 $\mathrm{CD}$의 중심각의 합은 $2\times70^{\circ}=140^{\circ}$이다.`,
    m`같은 원에서 호의 길이 비가 중심각의 비와 같으므로 합 $140^{\circ}$를 $3:2$로 나누면 각각 $84^{\circ}$, $56^{\circ}$이다.`,
    m`$\angle\mathrm{BAC}=40^{\circ}$에서 호 $\mathrm{BC}$의 중심각은 $80^{\circ}$이다. 나머지 호 $\mathrm{DA}$의 중심각은 $360^{\circ}-140^{\circ}-80^{\circ}=140^{\circ}$이다.`,
    m`$\angle\mathrm{BCD}$가 보는 호는 $\mathrm{B}$에서 $\mathrm{A}$를 거쳐 $\mathrm{D}$로 가는 호이다. 그 중심각은 $84^{\circ}+140^{\circ}=224^{\circ}$이므로 $\angle\mathrm{BCD}=112^{\circ}$이다.`,
  ],
  methods: [
    mark(
      m`$\angle\mathrm{APB}$를 삼각형의 외각으로 나누고 $\mathrm{AB}$와 $\mathrm{CD}$의 중심각 합이 $140^{\circ}$임을 보인다.`,
      "외각의 구성 또는 두 원주각이 바라보는 호를 한 가지 정확히 밝힌다.",
      m`삼각형 $\mathrm{PDA}$의 외각에서 같은 두 호를 찾아도 된다.`,
      m`점 $\mathrm{P}$도 원 위라고 보고 호 한 개만 두 배 한다.`,
    ),
    mark(
      m`$84^{\circ}$와 $56^{\circ}$를 구하고 $\angle\mathrm{BCD}$가 보는 호의 중심각 $224^{\circ}$에서 $\angle\mathrm{BCD}=112^{\circ}$를 얻는다.`,
      "비를 이용해 두 호의 중심각만 바르게 구한다.",
      m`전체 호에서 $\mathrm{C}$가 포함된 호를 빼어 같은 각을 구한다.`,
      m`꼭짓점 $\mathrm{C}$를 포함하는 호의 절반으로 답을 구한다.`,
    ),
  ],
  calculate(text) {
    const [cross, a, first, second] = readNumbers(
      text,
      /\\angle\\mathrm\{APB\}=(\d+)\^.*\\angle\\mathrm\{BAC\}=(\d+)\^.*길이 비가 \$(\d+):(\d+)\$/u,
    );
    const sum = 2 * cross;
    const ab = (sum * first) / (first + second);
    const cd = sum - ab;
    const bc = 2 * a;
    const last = 360 - sum - bc;
    assert([ab, cd, bc, last].every((angle) => angle > 0));
    const intercept = 360 - bc - cd;
    return {
      answer:
        m`호 $\mathrm{AB}$, $\mathrm{CD}$의 중심각은 차례로 $` +
        ab +
        m`^{\circ}$, $` +
        cd +
        m`^{\circ}$이고, $\angle\mathrm{BCD}=` +
        intercept / 2 +
        m`^{\circ}$이다.`,
      facts: [
        [sum + m`^{\circ}`],
        [
          intercept + m`^{\circ}`,
          m`\angle\mathrm{BCD}=` + intercept / 2 + m`^{\circ}`,
        ],
      ],
    };
  },
});
