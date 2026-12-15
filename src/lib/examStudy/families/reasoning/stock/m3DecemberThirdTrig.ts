import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const linkedRatios = m3({
  code: "m3-trig-two-ratios-one-length",
  section: "삼각비의 뜻",
  difficulty: "심화상",
  title: "사인과 코사인이 같은 두 각에서 길이의 합 구하기",
  insight:
    "같은 빗변에서 사인과 코사인이 뜻하는 변을 맞춰 한 각을 다른 삼각형에 옮기고, 공통인 한 길이를 기준으로 두 빗변을 복원한다.",
  content: m`직각삼각형 두 개에 각각 예각 $u,v$가 있다. 첫째 삼각형에서 $u$의 맞은편 직각변은 $15$, 다른 직각변은 $8$이다. 둘째 삼각형에서 $v$의 맞은편 직각변도 $15$이다. $\sin u=\cos v$일 때 두 빗변 길이의 합을 구하시오. 맞은편 직각변의 길이가 같아도 빗변이 다른 이유를 설명하시오.`,
  expected: m`두 빗변의 길이의 합은 $\frac{391}{8}$이다.`,
  steps: [
    "첫째 삼각형의 빗변은 $\\sqrt{15^2+8^2}=17$이다. 따라서 $\\sin u=\\frac{15}{17}$이다.",
    m`$\cos v=\frac{15}{17}$이므로 둘째 삼각형에서 $v$에 붙은 직각변과 빗변의 비는 $15:17$이다.`,
    "피타고라스 정리에서 그 비의 나머지 변은 $\\sqrt{17^2-15^2}=8$이다. 따라서 $v$의 맞은편 직각변과 빗변의 비는 $8:17$이다.",
    m`둘째 삼각형의 맞은편 직각변은 실제로 $15$이므로 빗변은 $17\times\frac{15}{8}=\frac{255}{8}$이다.`,
    m`두 길이를 더하면 $17+\frac{255}{8}=\frac{391}{8}$이다. 같은 길이 $15$가 첫째 삼각형에서는 비의 $15$에, 둘째에서는 비의 $8$에 대응하므로 실제 빗변의 길이가 서로 다르다.`,
  ],
  methods: [
    mark(
      m`$\sin u=\frac{15}{17}$에서 $\cos v$가 뜻하는 직각변을 찾아 둘째의 맞은편 변과 빗변의 비 $8:17$을 구한다.`,
      "첫째 삼각형의 빗변과 사인을 바르게 구한다.",
      "두 예각이 서로 여각임을 보인 뒤 같은 모양에서 두 변의 역할을 바꾸어도 된다.",
      "같은 두 비의 분자가 모두 각의 맞은편 변이라고 해석한다.",
    ),
    mark(
      m`둘째 빗변 $\frac{255}{8}$과 합 $\frac{391}{8}$을 구하고 같은 길이가 서로 다른 비의 항에 대응함을 설명한다.`,
      "둘째 빗변을 구했으나 합 또는 이유가 빠진다.",
      "둘째 삼각형을 첫째의 변 역할을 교환한 뒤 닮음비로 확대한다.",
      "맞은편 변의 길이가 같다는 이유로 빗변도 같다고 한다.",
    ),
  ],
  calculate(text) {
    const [opp, adjacent, otherOpp] = readNumbers(
      text,
      /맞은편 직각변은 \$(\d+)\$, 다른 직각변은 \$(\d+)\$.*직각변도 \$(\d+)\$/u,
    );
    const first = Math.hypot(opp, adjacent);
    const num2 = first * otherOpp;
    const sumNum = first * adjacent + num2;
    assert(opp === otherOpp && opp !== adjacent && Number.isInteger(first));
    const fraction = (n: number) => m`\frac{` + n + "}{" + adjacent + "}";
    return {
      answer: "두 빗변의 길이의 합은 $" + fraction(sumNum) + "$이다.",
      facts: [[adjacent + ":" + first], [fraction(num2), fraction(sumNum)]],
    };
  },
});

export const quarterInequality = m3({
  code: "m3-trig-quarter-product-bound",
  section: "삼각비의 값",
  difficulty: "심화상",
  title: "높이와 가로 길이의 곱이 가장 큰 사분원 위치",
  insight:
    "사분원에서 사인과 코사인의 제곱합이 고정된 점으로부터 곱의 상한과 등호가 되는 각을 얻는다.",
  content: m`반지름이 $1$인 사분원에서 가로 반지름과 예각 $t$를 이루는 반직선을 중심에서 그었다. 반직선과 호가 만나는 점에서 가로 반지름에 수선을 내린다. 수선 길이와 중심에서 수선의 발까지 길이의 곱이 가장 클 때 그 곱과 $t$를 구하고, 다른 각에서는 같은 최댓값이 나올 수 없는 이유를 설명하시오.`,
  expected: m`곱의 최댓값은 $\frac{1}{2}$이고 $t=45^{\circ}$에서만 얻는다.`,
  steps: [
    m`가로 길이를 $a=\cos t$, 수선 길이를 $b=\sin t$라 두면 빗변이 $1$인 직각삼각형이 생겨 $a^2+b^2=1$이다.`,
    "두 변의 차를 제곱하면 $(a-b)^2=a^2+b^2-2ab=1-2ab$이다.",
    m`제곱은 음이 아니므로 $ab\le\frac{1}{2}$이다. 등호는 $a=b$일 때에만 가능하다.`,
    m`$a=b$인 직각삼각형은 두 예각이 같아 각각 $45^{\circ}$이다.`,
    m`$45^{\circ}$에서는 $a=b=\frac{\sqrt{2}}{2}$여서 곱이 $\frac{1}{2}$이다. 다른 예각에서는 두 변이 같을 수 없어 곱이 더 작다.`,
  ],
  methods: [
    mark(
      m`$a^2+b^2=1$에서 $(a-b)^2=1-2ab$를 얻어 $ab\le\frac{1}{2}$임을 보인다.`,
      "사분원의 두 직각변을 사인과 코사인으로 나타낸다.",
      "두 양의 변의 제곱합이 두 배의 곱보다 작을 수 없음을 넓이의 차로 설명한다.",
      "각의 크기를 정하는 것과 두 변을 따로 최대로 만드는 것을 혼동한다.",
    ),
    mark(
      m`$a=b$가 등호의 조건이어야 함을 밝히고 $t=45^{\circ}$에서 곱 $\frac{1}{2}$를 확인한다.`,
      "가장 큰 곱 또는 그때의 각 하나만 맞힌다.",
      "같은 길이의 직각변 두 개로 실제 사분원 위 위치를 만든다.",
      "사인과 코사인이 같은 각이 여러 개라고 본다.",
    ),
  ],
  calculate(text) {
    const [r] = readNumbers(text, /반지름이 \$(\d+)\$/u);
    assert(r === 1);
    // Rotate to the sum and difference of the two legs.
    // (a+b)^2 <= 2r^2 with equality only in the symmetric position.
    const maxSumSquared = 2 * r ** 2;
    const maxProductTwice = maxSumSquared - r ** 2;
    return {
      answer:
        m`곱의 최댓값은 $\frac{` +
        maxProductTwice +
        m`}{2}$이고 $t=45^{\circ}$에서만 얻는다.`,
      facts: [
        [m`ab\le\frac{` + maxProductTwice + "}{2}"],
        ["a=b", m`45^{\circ}`],
      ],
    };
  },
});

export const brokenSupports = m3({
  code: "m3-trig-reconstruct-synchronized-legs",
  section: "삼각비의 활용",
  difficulty: "심화중",
  title: "같은 기둥 두 지지대의 교차 높이 복원",
  insight:
    "대각선으로 놓인 두 지지대가 만들어 내는 기울기를 거리와 높이로 표현해 동시에 성립하는 한 높이를 구한다.",
  content: m`수직인 두 벽이 수평 바닥 위에서 평행하게 마주 보고 있다. 두 벽에 수직인 같은 수직 단면에서 첫 지지대는 왼쪽 벽의 밑점에서 오른쪽 벽 높이 $12$인 곳에, 둘째 지지대는 오른쪽 벽의 밑점에서 왼쪽 벽 높이 $8$인 곳에 닿는다. 두 지지대와 바닥이 이루는 예각 중 첫째의 탄젠트가 $\frac{3}{4}$이다. 두 벽 사이 거리와 교차점의 높이를 구하시오.`,
  expected: m`두 벽 사이 거리는 $16$이고, 교차점의 높이는 $\frac{24}{5}$이다.`,
  steps: [
    m`벽 사이 거리를 $d$라 두면 첫 지지대에서 높이와 수평 거리의 비는 $\frac{12}{d}=\frac{3}{4}$이다. 따라서 $d=16$이다.`,
    m`둘째 지지대에서 같은 비는 $\frac{8}{16}=\frac{1}{2}$이다.`,
    m`교차점의 바로 아래까지 왼쪽 벽에서 잰 거리를 $x$라 놓으면, 오른쪽 벽에서 잰 거리는 $16-x$이다.`,
    m`두 지지대에서 같은 높이를 구한 것이므로 $\frac{3}{4}x=\frac{1}{2}(16-x)$이다. 양쪽에 $4$를 곱하면 $3x=32-2x$이고 $5x=32$이다.`,
    m`따라서 $x=\frac{32}{5}$이고 높이는 $\frac{3}{4}\times\frac{32}{5}=\frac{24}{5}$이다. 이 $x$는 $0$과 $16$ 사이에 있어 두 지지대 위의 교점이고, 일차식의 해가 하나이므로 다른 교점은 없다.`,
  ],
  methods: [
    mark(
      m`첫째의 기울기와 높이로 $d=16$을 구하고, 둘째 지지대의 높이와 수평 거리의 비가 $\frac{1}{2}$임을 구한다.`,
      "두 벽 사이 거리나 둘째의 기울기 한 가지만 얻는다.",
      "직각삼각형의 닮음으로 벽과 지지대가 이루는 비를 읽어도 된다.",
      "둘째 지지대도 탄젠트가 첫째와 같다고 놓는다.",
    ),
    mark(
      m`두 높이를 같게 두어 $5x=32$를 얻고, 실제 교차 높이 $\frac{24}{5}$를 구한다.`,
      "왼쪽과 오른쪽에서 잰 수평 거리의 합이 $16$임을 정확히 쓴다.",
      "교점의 높이를 먼저 미지수로 놓고 양쪽 수평 거리의 합으로 풀어도 된다.",
      "교점까지의 두 수평 거리를 모두 $x$라고 둔다.",
    ),
  ],
  calculate(text) {
    const [a, b, n, d] = readNumbers(
      text,
      /벽 높이 \$(\d+)\$.*벽 높이 \$(\d+)\$.*탄젠트가 \$\\frac\{(\d+)\}\{(\d+)\}/u,
    );
    const width = (a * d) / n;
    // The two horizontal runs add to width, so h/a+h/b=1.
    const num = a * b;
    const den = a + b;
    assert(
      width > 0 && num / den < Math.min(a, b) && num % 4 === 0 && den % 4 === 0,
    );
    const h = m`\frac{` + num / 4 + "}{" + den / 4 + "}";
    return {
      answer:
        "두 벽 사이 거리는 $" +
        width +
        "$이고, 교차점의 높이는 $" +
        h +
        "$이다.",
      facts: [[String(width)], [h]],
    };
  },
});
