import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const meaning = "삼각비의 뜻";
const values = "삼각비의 값";

export const perpendicularBeams = m3({
  code: "m3-trig-opposite-rays-perpendicular",
  section: meaning,
  difficulty: "심화상",
  geometryPoints: "ABCHKL",
  title: "같은 끝을 가진 두 기울어진 선분의 수직 여부",
  insight:
    "삼각비로 한 예각이 다른 각의 여각임을 복원한 뒤, 수평 방향이 반대여야 두 선분이 직각을 이룸을 설명한다.",
  content: m`수평인 바닥의 점 $\mathrm{A}$에서 같은 수직 단면에서 두 선분 $\overline{\mathrm{AB}}$, $\overline{\mathrm{AC}}$를 바닥 위로 뻗는다. $\mathrm{B}$와 $\mathrm{C}$의 수선의 발을 각각 $\mathrm{H}$, $\mathrm{K}$라 한다. 두 점 $\mathrm{H},\mathrm{K}$는 $\mathrm{A}$의 반대쪽에 있다. $\overline{\mathrm{AB}}$와 바닥이 이루는 예각의 탄젠트는 $\frac{3}{4}$, $\overline{\mathrm{AC}}$와 바닥이 이루는 예각의 사인은 $\frac{4}{5}$이다. 두 선분은 수직인지 설명하고, $\overline{\mathrm{AB}}=\overline{\mathrm{AC}}=20$일 때 $\overline{\mathrm{HK}}$를 구하시오.`,
  expected: m`두 선분은 수직이고 $\overline{\mathrm{HK}}=28$이다.`,
  steps: [
    m`$\overline{\mathrm{AB}}$의 바닥 쪽 예각을 $u$라 하면, 직각삼각형 $\mathrm{AHB}$의 높이와 밑변의 비는 $3:4$이다. 피타고라스 정리에 따라 빗변은 그 비에서 $5$에 대응한다.`,
    m`$u$의 여각이 바라보는 직각변은 $\overline{\mathrm{AH}}$이므로 그 사인은 $\frac{4}{5}$이다.`,
    m`$\overline{\mathrm{AC}}$의 바닥 쪽 예각을 $v$라 하면 $\sin v=\frac{4}{5}$이다. 예각에서 사인이 같으면 예각이 같으므로 $u+v=90^{\circ}$이다.`,
    m`두 수선의 발은 $\mathrm{A}$를 사이에 두고 있다. 바닥 위쪽 반평면에서 $u$, $\angle\mathrm{BAC}$, $v$의 합이 $180^{\circ}$이므로 $\angle\mathrm{BAC}=90^{\circ}$이다.`,
    m`두 빗변이 $20$이면 $\overline{\mathrm{AH}}=20\times\frac{4}{5}=16$이고 $\overline{\mathrm{AK}}=20\times\frac{3}{5}=12$이다. $\mathrm{A}$가 두 발 사이에 있으므로 $\overline{\mathrm{HK}}=16+12=28$이다.`,
  ],
  methods: [
    mark(
      m`첫 예각의 여각의 사인이 $\frac{4}{5}$임을 보여 $u+v=90^{\circ}$를 얻고, 두 발이 반대쪽인 배치에서 두 선분이 수직임을 설명한다.`,
      "두 예각이 서로 여각임을 확인했으나 수평 방향과 연결하지 못한다.",
      "두 직각삼각형의 높이와 밑변의 역할을 바꾼 닮음으로 설명한다.",
      "두 선분이 놓인 방향을 무시하고 예각을 빼서 사이각을 구한다.",
    ),
    mark(
      m`$\overline{\mathrm{AH}}=16$, $\overline{\mathrm{AK}}=12$를 구하고 $\overline{\mathrm{HK}}=16+12=28$임을 설명한다.`,
      "수선의 발까지 거리 중 하나를 바르게 구한다.",
      "두 직각삼각형의 세 변의 비에서 밑변 두 개를 골라 배율을 곱한다.",
      "두 수선의 발까지 거리를 서로 뺀다.",
    ),
  ],
  calculate(text) {
    const [a, b, c, d, h] = readNumbers(
      text,
      /탄젠트는 \$\\frac\{(\d+)\}\{(\d+)\}\$.*사인은 \$\\frac\{(\d+)\}\{(\d+)\}\$.*\\overline\{\\mathrm\{AC\}\}=(\d+)\$/u,
    );
    const first = Math.hypot(a, b);
    const secondBase = Math.sqrt(d * d - c * c);
    assert(b * d === c * first && a * d === secondBase * first);
    const left = (h * b) / first;
    const right = (h * secondBase) / d;
    return {
      answer:
        m`두 선분은 수직이고 $\overline{\mathrm{HK}}=` +
        (left + right) +
        "$이다.",
      facts: [[m`u+v=90^{\circ}`], [left + "+" + right + "=" + (left + right)]],
    };
  },
});

export const missingProjection = m3({
  code: "m3-trig-projection-shortfall-equation",
  section: meaning,
  difficulty: "심화상",
  title: "빗변과 밑변의 차가 정하는 유일한 탄젠트",
  insight:
    "직각삼각형의 세 변을 한 가지 길이 차로 정리하고, 제곱의 차를 이용해 양의 길이 해와 무너진 모양을 구별한다.",
  content: m`직각삼각형 $\mathrm{ABC}$의 직각은 $\mathrm{C}$에 있다. 빗변 $\overline{\mathrm{AB}}$와 직각변 $\overline{\mathrm{AC}}$의 길이 차의 두 배가 다른 직각변 $\overline{\mathrm{BC}}$의 길이이다. 예각 $\angle\mathrm{BAC}$의 탄젠트와 사인을 구하시오. 길이 차가 영이어도 식이 맞는다는 주장이 왜 성립하지 않는지 설명하시오.`,
  expected: m`$\tan\angle\mathrm{BAC}=\frac{4}{3}$이고 $\sin\angle\mathrm{BAC}=\frac{4}{5}$이다.`,
  steps: [
    m`$\overline{\mathrm{AC}}=x$이고 빗변과 이 변의 길이 차가 $d$라고 하면 $\overline{\mathrm{AB}}=x+d$, $\overline{\mathrm{BC}}=2d$이다.`,
    m`피타고라스 정리로 $(x+d)^2-x^2=(2d)^2$이다. 왼쪽을 제곱의 차로 정리하면 $d(2x+d)=4d^2$이다.`,
    m`직각삼각형의 세 변은 모두 양수이다. 만약 $d=0$이면 $\overline{\mathrm{BC}}=2d=0$이어서 직각삼각형을 만들 수 없다.`,
    m`따라서 양수 $d$로 나누어 $2x+d=4d$를 얻는다. 즉 $2x=3d$이고 세 변의 비는 $\overline{\mathrm{AC}}:\overline{\mathrm{BC}}:\overline{\mathrm{AB}}=3:4:5$이다. 이 비의 세 변으로 직각삼각형을 실제로 만들 수 있다.`,
    m`$\angle\mathrm{BAC}$에서 맞은편 직각변이 $\overline{\mathrm{BC}}$이므로 탄젠트는 $\frac{4}{3}$이고 사인은 $\frac{4}{5}$이다.`,
  ],
  methods: [
    mark(
      "길이 차를 $d$로 두고 $d(2x+d)=4d^2$를 얻는다. $d=0$이면 한 변의 길이가 영이어서 허용되지 않음을 설명한다.",
      "세 변을 $x,d$로 나타내거나 $d=0$을 배제한다.",
      "빗변으로 세 길이를 나누어 사인·코사인의 식을 세운 뒤 제곱합을 이용한다.",
      "영으로 나누어도 된다고 본다.",
    ),
    mark(
      m`$2x=3d$에서 세 변의 비 $3:4:5$를 구해 $\frac{4}{3}$과 $\frac{4}{5}$를 옳은 대응 변으로 나타낸다.`,
      "세 변의 비는 바르게 구했으나 삼각비 하나를 계산하지 못한다.",
      "길이 차를 한 단위로 두고 세 변을 실제 길이처럼 구해도 된다.",
      "사인의 분모를 각에 붙은 직각변으로 쓴다.",
    ),
  ],
  calculate(text) {
    assert.match(text, /길이 차의 두 배가 다른 직각변/);
    // Normalize the shortfall to one. The square difference grows by two
    // per unit of adjacent length, and the opposite length is fixed at two.
    const difference = 1;
    const opposite = 2 * difference;
    const adjacent = (opposite ** 2 - difference ** 2) / (2 * difference);
    const hyp = adjacent + difference;
    assert(hyp ** 2 - adjacent ** 2 === opposite ** 2 && adjacent > 0);
    return {
      answer:
        m`$\tan\angle\mathrm{BAC}=\frac{` +
        opposite * 2 +
        "}{" +
        adjacent * 2 +
        m`}$이고 $\sin\angle\mathrm{BAC}=\frac{` +
        opposite * 2 +
        "}{" +
        hyp * 2 +
        "}$이다.",
      facts: [["d=0"], [adjacent * 2 + ":" + opposite * 2 + ":" + hyp * 2]],
    };
  },
});

export const fifteenFromArea = m3({
  code: "m3-trig-fifteen-from-triangle-area",
  section: values,
  difficulty: "심화상",
  geometryPoints: "ABCDO",
  title: "삼각형의 넓이를 두 방법으로 계산해 특수각 사이의 사인 구하기",
  insight:
    "각의 덧셈 공식을 쓰지 않고 길이가 이미 정해진 높이로 삼각형의 넓이를 구한 다음, 다른 변을 밑변으로 고르며 새로운 각의 사인을 복원한다.",
  content: m`점 $\mathrm{O}$에서 오른쪽으로 향하는 수평 반직선을 그리고 그 위에 $\mathrm{A}$를 잡는다. $\mathrm{A}$에서 위로 세운 수직선이 수평 반직선과 각각 $30^{\circ}$, $45^{\circ}$를 이루는 $\mathrm{O}$에서 나온 두 반직선과 만나는 점을 차례로 $\mathrm{B},\mathrm{C}$라 한다. $\overline{\mathrm{OB}}=4$일 때 $\sin\angle\mathrm{BOC}$의 값을 구하시오. 삼각형 $\mathrm{OBC}$의 넓이를 두 가지 밑변으로 표현하시오.`,
  expected: m`$\sin\angle\mathrm{BOC}=\frac{\sqrt{6}-\sqrt{2}}{4}$이다.`,
  steps: [
    m`직각삼각형 $\mathrm{OAB}$에서 $\angle\mathrm{AOB}=30^{\circ}$이므로 $\overline{\mathrm{AB}}=4\sin30^{\circ}=2$이고 $\overline{\mathrm{OA}}=4\cos30^{\circ}=2\sqrt{3}$이다.`,
    m`삼각형 $\mathrm{OAC}$에서는 $\angle\mathrm{AOC}=45^{\circ}$이므로 $\overline{\mathrm{AC}}=\overline{\mathrm{OA}}=2\sqrt{3}$이고 $\overline{\mathrm{OC}}=2\sqrt{6}$이다.`,
    m`$\mathrm{A},\mathrm{B},\mathrm{C}$의 순서로 놓여 있으므로 $\overline{\mathrm{BC}}=2\sqrt{3}-2$이다. 이를 밑변으로 보면 $\mathrm{O}$에서 직선 $\overleftrightarrow{\mathrm{BC}}$까지의 높이는 $\overline{\mathrm{OA}}=2\sqrt{3}$이다.`,
    m`이번에는 $\overline{\mathrm{OC}}$를 밑변으로 두고 $\mathrm{B}$에서 내린 수선 길이를 $h$라 한다. 같은 넓이의 두 배를 비교하면 $(2\sqrt{3}-2)2\sqrt{3}=2\sqrt{6}h$이다. 따라서 $h=\frac{2\sqrt{3}-2}{\sqrt{2}}=\sqrt{6}-\sqrt{2}$이다.`,
    m`$\angle\mathrm{BOC}=45^{\circ}-30^{\circ}=15^{\circ}$이고, 이 각을 끼는 직각삼각형에서 빗변은 $\overline{\mathrm{OB}}=4$, 맞은편 직각변은 $h$이다. 따라서 $\sin\angle\mathrm{BOC}=\frac{\sqrt{6}-\sqrt{2}}{4}$이다.`,
  ],
  methods: [
    mark(
      m`두 특수각의 직각삼각형에서 $\overline{\mathrm{OA}}=2\sqrt{3}$, $\overline{\mathrm{BC}}=2\sqrt{3}-2$, $\overline{\mathrm{OC}}=2\sqrt{6}$을 구한다.`,
      "특수각을 이용해 바른 선분 길이를 한 종류 구한다.",
      "두 삼각형의 직각변과 빗변의 길이 비를 이용한다.",
      m`삼각형 $\mathrm{OAB}$와 $\mathrm{OAC}$의 빗변이 같다고 본다.`,
    ),
    mark(
      m`넓이의 두 배를 비교해 $h=\sqrt{6}-\sqrt{2}$를 구하고 이를 빗변으로 나눈 $\frac{\sqrt{6}-\sqrt{2}}{4}$를 구한다.`,
      "다른 밑변을 골라 넓이의 식을 세운다.",
      m`삼각형 $\mathrm{OAC}$와 $\mathrm{OAB}$ 넓이의 차를 먼저 구해도 된다.`,
      m`가로 길이를 $\angle\mathrm{BOC}$의 맞은편 직각변으로 사용한다.`,
    ),
  ],
  calculate(text) {
    const [a, b, n] = readNumbers(
      text,
      /각각 \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$.*\\overline\{\\mathrm\{OB\}\}=(\d+)/u,
    );
    assert(a === 30 && b === 45 && n > 0 && n % 4 === 0);
    const scale = n / 4;
    assert.equal(scale, 1);
    const altitude = m`\sqrt{6}-\sqrt{2}`;
    const result = m`\frac{` + altitude + "}{" + n / scale + "}";
    // In an isosceles right triangle, the altitude to the diagonal is
    // the vertical gap divided by sqrt(2). Rationalization gives h.
    return {
      answer: m`$\sin\angle\mathrm{BOC}=` + result + "$이다.",
      facts: [
        [
          m`\overline{\mathrm{OA}}=` + n / 2 + m`\sqrt{3}`,
          m`\overline{\mathrm{BC}}=` + n / 2 + m`\sqrt{3}-` + n / 2,
        ],
        [altitude, result],
      ],
    };
  },
});

export const obtuseAreaDiagonal = m3({
  code: "m3-trig-supplementary-parallelogram-diagonal",
  section: "삼각비의 활용",
  difficulty: "심화상",
  geometryPoints: "ABCDH",
  title: "넓이가 같은 두 평행사변형의 한 대각선 비교",
  insight:
    "끼인각이 예각일 때는 밑변 위로, 둔각일 때는 밑변의 연장선으로 수선이 내려감을 구별하여 높이와 대각선의 변화를 따로 계산한다.",
  content: m`평행사변형 가와 나에서 이름을 각각 $\mathrm{ABCD}$라 하고 $\overline{\mathrm{AB}}=12$, $\overline{\mathrm{AD}}=8$이다. $\angle\mathrm{DAB}$는 가에서 $30^{\circ}$, 나에서 $150^{\circ}$이다. 두 평행사변형의 넓이가 같은지 설명하고, 두 대각선 $\overline{\mathrm{AC}}$ 중 어느 쪽이 긴지와 두 길이의 제곱의 차를 구하시오.`,
  expected: m`두 넓이는 모두 $48$이고, 대각선 $\overline{\mathrm{AC}}$는 가가 더 길며 제곱의 차는 $192\sqrt{3}$이다.`,
  steps: [
    m`가에서는 $\mathrm{D}$에서 밑변을 놓은 직선에 수선을 내리면 발이 $\mathrm{A}$에서 $\mathrm{B}$ 쪽에 있다. 나에서는 $\angle\mathrm{DAB}$가 둔각이라 발이 $\mathrm{A}$에서 $\mathrm{B}$의 반대쪽에 있다.`,
    m`두 경우 모두 $\overline{\mathrm{AD}}$가 수평 방향과 이루는 작은 각은 $30^{\circ}$이므로 높이는 $8\sin30^{\circ}=4$이고, 수선의 발과 $\mathrm{A}$ 사이의 거리는 $8\cos30^{\circ}=4\sqrt{3}$이다.`,
    m`따라서 두 넓이는 밑변과 높이의 곱인 $12\times4=48$이다.`,
    m`$\mathrm{C}$는 $\mathrm{D}$에서 밑변과 평행하게 $\overline{\mathrm{AB}}$만큼 간 곳에 있다. $\mathrm{C}$에서 밑변에 내린 수선의 발을 $\mathrm{H}$라 하면 $\overline{\mathrm{AH}}$는 가에서 $12+4\sqrt{3}$, 나에서 $12-4\sqrt{3}$이다. 두 길이는 모두 양수이다.`,
    m`두 대각선의 제곱에서 공통 높이의 제곱을 빼면 $\overline{\mathrm{AH}}$의 제곱만 남는다. 차는 $(12+4\sqrt{3})^2-(12-4\sqrt{3})^2=192\sqrt{3}$이므로 가의 대각선이 더 길다.`,
  ],
  methods: [
    mark(
      m`두 수선의 발의 방향이 반대임을 밝히고 높이 $4$와 공통 넓이 $48$을 구한다.`,
      "두 경우의 높이가 $4$임을 얻는다.",
      "끼인각의 사인 값이 같은 이유를 각의 보각 관계와 수선의 길이로 설명한다.",
      "둔각에서는 수선의 높이가 음수가 된다고 본다.",
    ),
    mark(
      m`두 가로 거리 $12+4\sqrt{3}$과 $12-4\sqrt{3}$의 제곱 차에서 $192\sqrt{3}$을 얻어 가의 대각선이 길다고 설명한다.`,
      "두 가로 거리나 대각선의 대소까지만 올바르게 구한다.",
      "두 직각삼각형에서 공통 높이를 지운 후 제곱의 차를 곱으로 바꾼다.",
      "넓이가 같기 때문에 해당 대각선의 길이도 같다고 본다.",
    ),
  ],
  calculate(text) {
    const [base, side, a, b] = readNumbers(
      text,
      /\\overline\{\\mathrm\{AB\}\}=(\d+).*\\overline\{\\mathrm\{AD\}\}=(\d+).*가에서 \$(\d+)\^.*나에서 \$(\d+)\^/u,
    );
    assert(a === 30 && b === 150 && base ** 2 > 3 * (side / 2) ** 2);
    const height = side / 2;
    const diffCoeff = (4 * base * side) / 2;
    return {
      answer:
        "두 넓이는 모두 $" +
        base * height +
        m`$이고, 대각선 $\overline{\mathrm{AC}}$는 가가 더 길며 제곱의 차는 $` +
        diffCoeff +
        m`\sqrt{3}$이다.`,
      facts: [
        [String(height), String(base * height)],
        [
          base + "+" + side / 2 + m`\sqrt{3}`,
          base + "-" + side / 2 + m`\sqrt{3}`,
          diffCoeff + m`\sqrt{3}`,
        ],
      ],
    };
  },
});
