import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const meaning = "삼각비의 뜻";
const values = "삼각비의 값";

export const sameLegChange = m3({
  code: "m3-trig-shared-leg-extension",
  section: meaning,
  difficulty: "심화중",
  title: "두 직각변을 같은 양만큼 바꿀 때 목표 각 만들기",
  insight:
    "목표 사인에서 변의 비를 복원하고, 길이 차가 고정된 두 변의 비가 오직 한 번 맞는 이유를 구한다.",
  content: m`직각삼각형의 짧은 직각변은 $8$, 긴 직각변은 $15$이다. 두 직각변을 같은 양만큼 함께 늘리거나 같은 양만큼 함께 줄인 새 직각삼각형을 만든다. 새로 만든 삼각형에서 작은 예각은 사인 값이 $\frac{3}{5}$인 각이어야 한다. 어느 방향으로 얼마를 바꾸어야 하는지와 새 빗변의 길이를 구하시오.`,
  expected: "두 직각변을 각각 $13$만큼 늘려야 하고, 새 빗변은 $35$이다.",
  steps: [
    m`작은 예각의 맞은편은 짧은 직각변이다. 사인이 $\frac{3}{5}$이면 짧은 직각변과 빗변의 비가 $3:5$이다.`,
    "피타고라스 정리에 따라 나머지 직각변은 $4$에 대응하므로 세 변의 비는 $3:4:5$이다.",
    "두 직각변을 같은 양만큼 바꾸면 길이 차는 $15-8=7$ 그대로이다. 새 길이를 $3k$, $4k$라고 쓰면 길이 차가 $k$이므로 $k=7$이다.",
    "새 직각변은 $21$과 $28$이고 빗변은 $5\\times7=35$이다.",
    "짧은 변도 긴 변도 처음보다 $13$만큼 크다. 길이 차로 비례의 배율이 하나로 정해졌으므로 두 직각변을 줄여서는 같은 조건을 얻을 수 없다.",
  ],
  methods: [
    mark(
      "사인과 피타고라스 정리로 새 세 변의 비 $3:4:5$를 구한다.",
      "작은 예각의 상대편 직각변과 빗변의 비를 얻는다.",
      "코사인이나 탄젠트도 구해 두 직각변의 비를 정해도 된다.",
      "긴 직각변을 작은 예각의 맞은편에 둔다.",
    ),
    mark(
      "변의 차 $15-8=7$이 유지되므로 새 직각변 $21$과 $28$, 빗변 $35$, 증가량 $13$을 구한다.",
      "새 직각변과 빗변은 구했으나 어느 방향으로 얼마를 바꾸는지 빠뜨린다.",
      "같은 변화량을 양수 또는 음수의 미지수로 놓고 비례식을 푼다.",
      "두 변을 같은 배율로 늘리거나 줄인다.",
    ),
  ],
  calculate(text) {
    const [a, b, n, d] = readNumbers(
      text,
      /짧은 직각변은 \$(\d+)\$, 긴 직각변은 \$(\d+)\$.*사인 값이 \$\\frac\{(\d)\}\{(\d)\}\$/u,
    );
    const adjacent = Math.sqrt(d ** 2 - n ** 2);
    // Both legs use the same signed change, so cross-multiplication is linear.
    const change = (n * b - adjacent * a) / (adjacent - n);
    assert(change > 0 && n < adjacent);
    const hyp = Math.sqrt((a + change) ** 2 + (b + change) ** 2);
    return {
      answer:
        "두 직각변을 각각 $" +
        change +
        "$만큼 늘려야 하고, 새 빗변은 $" +
        hyp +
        "$이다.",
      facts: [
        [n + ":" + adjacent + ":" + d],
        [b + "-" + a + "=" + (b - a), String(change), String(hyp)],
      ],
    };
  },
});

export const bisectedAngle = m3({
  code: "m3-trig-bisector-sine-comparison",
  section: meaning,
  difficulty: "심화상",
  geometryPoints: "ABCD",
  title: "예각을 반으로 나누었을 때 사인 비교하기",
  insight:
    "각의 이등분선에서 생긴 같은 수선 거리를 넓이의 비로 옮기고, 사인의 값이 각과 같은 비로 줄지 않음을 정확히 보인다.",
  content: m`$\angle\mathrm{ACB}=90^{\circ}$인 삼각형 $\mathrm{ABC}$에서 $\overline{\mathrm{AC}}=12$, $\overline{\mathrm{AB}}=20$이다. $\angle\mathrm{BAC}$의 이등분선이 $\overline{\mathrm{BC}}$와 만나는 점을 $\mathrm{D}$라 한다. $\sin\angle\mathrm{CAD}$를 구하고, 이 값이 $\sin\angle\mathrm{BAC}$의 절반보다 큰지 작은지 설명하시오.`,
  expected: m`$\sin\angle\mathrm{CAD}=\frac{\sqrt5}{5}$이고, $\sin\angle\mathrm{BAC}$의 절반보다 크다.`,
  steps: [
    m`$\overline{\mathrm{BC}}=\sqrt{20^2-12^2}=16$이므로 $\sin\angle\mathrm{BAC}=\frac{4}{5}$이다.`,
    m`$\mathrm{D}$는 각의 이등분선 위에 있으므로 직선 $\overleftrightarrow{\mathrm{AC}}$, $\overleftrightarrow{\mathrm{AB}}$에서 같은 거리에 있다. 각 변을 밑변으로 보면 두 삼각형의 넓이 비는 $12:20=3:5$이다.`,
    m`같은 두 삼각형의 밑변을 각각 $\overline{\mathrm{CD}}$, $\overline{\mathrm{DB}}$로 잡으면 높이가 모두 $\overline{\mathrm{AC}}$이다. 따라서 $\overline{\mathrm{CD}}:\overline{\mathrm{DB}}=3:5$이고 $\overline{\mathrm{CD}}=6$이다.`,
    m`직각삼각형 $\mathrm{ACD}$에서 $\overline{\mathrm{AD}}=\sqrt{12^2+6^2}=6\sqrt5$이다. 그러므로 $\sin\angle\mathrm{CAD}=\frac{6}{6\sqrt5}=\frac{\sqrt5}{5}$이다.`,
    m`원래 사인의 절반은 $\frac{2}{5}$이다. 양수인 $\sqrt5$와 $2$를 제곱해 비교하면 $5>4$이므로 $\frac{\sqrt5}{5}>\frac{2}{5}$이다.`,
  ],
  methods: [
    mark(
      m`각의 이등분선 위의 점에서 수선 길이가 같음을 이용해 넓이 비 $3:5$를 얻어 $\overline{\mathrm{CD}}=6$을 구한다.`,
      "넓이 또는 밑변의 비를 한 가지 기준으로 바르게 정한다.",
      "각의 이등분선 정리로 밑변의 비를 바로 구한다.",
      "각을 반으로 나누므로 반대편 변도 이등분된다고 본다.",
    ),
    mark(
      m`$\sin\angle\mathrm{CAD}=\frac{\sqrt5}{5}$가 $\frac{2}{5}$보다 크다는 것을 $5>4$로 확인한다.`,
      "각을 반으로 했을 때의 사인을 바르게 구한다.",
      "두 양의 사인을 각각 제곱해서 비교한다.",
      "사인도 각처럼 절반이 된다고 놓는다.",
    ),
  ],
  calculate(text) {
    const [leg, hyp] = readNumbers(
      text,
      /\\overline\{\\mathrm\{AC\}\}=(\d+).*\\overline\{\\mathrm\{AB\}\}=(\d+)/u,
    );
    const opposite = Math.sqrt(hyp ** 2 - leg ** 2);
    // At the bisector, the perpendicular distance to AB equals CD.
    const cd = (leg * opposite) / (leg + hyp);
    const denom = 1 + (leg / cd) ** 2;
    assert((opposite / (2 * hyp)) ** 2 < 1 / denom);
    return {
      answer:
        m`$\sin\angle\mathrm{CAD}=\frac{\sqrt` +
        denom +
        "}{" +
        denom +
        m`}$이고, $\sin\angle\mathrm{BAC}$의 절반보다 크다.`,
      facts: [
        [m`\overline{\mathrm{CD}}=` + cd],
        [denom + ">" + ((opposite * denom) / (2 * hyp)) ** 2],
      ],
    };
  },
});

export const projectionPairs = m3({
  code: "m3-trig-projection-balance-pairs",
  section: values,
  difficulty: "심화중",
  title: "두 막대의 가로·세로 눈금으로 각도 조합 검증",
  insight:
    "가로와 세로의 차가 서로 반대인 특수각 또는 차가 영인 특수각을 짝지은 뒤 추가 측정값으로 구별한다.",
  content: m`길이가 각각 $1$인 두 막대가 바닥과 이루는 각은 각 막대마다 $30^{\circ}$, $45^{\circ}$, $60^{\circ}$ 중 하나이다. 두 막대의 가로 길이 합과 수직 높이 합이 같다. 막대를 서로 바꾼 경우는 하나로 센다. 합이 같아지는 각도 조합을 모두 찾고, 두 수직 높이의 곱을 다시 재어 $\frac{\sqrt3}{4}$가 나온 경우에 어느 조합인지 설명하시오.`,
  expected: m`합이 같은 조합은 $(30^{\circ},60^{\circ})$와 $(45^{\circ},45^{\circ})$이다. 높이의 곱을 확인하면 $(30^{\circ},60^{\circ})$이다.`,
  steps: [
    "한 막대가 이루는 각을 $t$라 하면 길이가 $1$이어서 가로 길이는 $\\cos t$, 수직 높이는 $\\sin t$이다.",
    m`$30^{\circ}$와 $60^{\circ}$에서 가로와 세로 길이 $\frac{\sqrt3}{2}$, $\frac{1}{2}$의 순서가 반대이다. 따라서 가로에서 세로를 뺀 두 값은 크기가 같고 부호가 다르다.`,
    m`$45^{\circ}$에서는 그 차가 $0$이다. 두 차를 더해 $0$이 되는 조합은 $(30^{\circ},60^{\circ})$와 $(45^{\circ},45^{\circ})$뿐이다.`,
    m`앞 조합의 수직 높이의 곱은 $\frac{1}{2}\times\frac{\sqrt3}{2}=\frac{\sqrt3}{4}$이다. 뒤 조합의 곱은 $(\frac{\sqrt2}{2})^2=\frac{1}{2}$이다.`,
    m`$\sqrt3<2$이므로 두 곱은 다르다. 따라서 다시 잰 값에 맞는 조합은 $(30^{\circ},60^{\circ})$이다.`,
  ],
  methods: [
    mark(
      m`가로와 세로의 차가 반대인 두 각과 차가 $0$인 각을 이용해 $(30^{\circ},60^{\circ})$, $(45^{\circ},45^{\circ})$만 가능함을 보인다.`,
      "두 각에서 가로와 수직 높이 중 하나를 바르게 정한다.",
      "순서를 무시한 여섯 조합의 두 합을 비교한다.",
      "전체 합이 같으므로 각 막대의 가로와 세로도 각각 같다고 본다.",
    ),
    mark(
      m`두 조합에서 높이의 곱 $\frac{\sqrt3}{4}$과 $\frac{1}{2}$를 비교해 $(30^{\circ},60^{\circ})$를 고른다.`,
      "한 조합의 높이의 곱만 정확히 계산한다.",
      "측정한 곱을 제곱하여 두 후보의 제곱과 비교한다.",
      "높이 대신 가로와 세로를 한 개씩 곱한다.",
    ),
  ],
  calculate(text) {
    const [len, a, b, c, rad, div] = readNumbers(
      text,
      /길이가 각각 \$(\d+)\$.*\$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$.*\\frac\{\\sqrt(\d)\}\{(\d+)\}/u,
    );
    assert(
      len === 1 && a === 30 && b === 45 && c === 60 && rad === 3 && div === 4,
    );
    // These are exact squared projections for the three printed angles.
    const heights = [1 / 4, 1 / 2, 3 / 4];
    const pairs = heights
      .flatMap((u, i) => heights.map((v, j) => ({ u, v, i, j })))
      .filter(({ u, v, i, j }) => i <= j && u + v === 1);
    const matching = pairs.filter(({ u, v }) => u * v === rad / div ** 2);
    assert(pairs.length === 2 && matching.length === 1);
    const anglePair = (i: number, j: number) =>
      "(" + [a, b, c][i] + m`^{\circ},` + [a, b, c][j] + m`^{\circ})`;
    const pairLabels = pairs.map(({ i, j }) => anglePair(i, j));
    return {
      answer:
        "합이 같은 조합은 $" +
        pairLabels.join("$와 $") +
        "$이다. 높이의 곱을 확인하면 $" +
        anglePair(matching[0].i, matching[0].j) +
        "$이다.",
      facts: [pairLabels, [m`\frac{\sqrt` + rad + "}{" + div + "}"]],
    };
  },
});

export const roundedPair = m3({
  code: "m3-trig-rounding-two-readings",
  section: values,
  difficulty: "심화상",
  title: "한 예각에서 함께 성립할 수 없는 두 반올림 기록",
  insight:
    "두 삼각비의 허용 구간을 동시에 제곱하여 모순을 확인하고, 서로 다른 한 자리 수정이 각각 가능함을 별도로 보인다.",
  content: m`같은 예각의 사인과 코사인을 소수 넷째 자리에서 각각 반올림한 기록이 $0.600$과 $0.801$이다. 두 기록이 모두 옳을 수 있는지 설명하시오. 둘 중 하나를 고치는 방법으로, 가는 사인만 $0.599$로 바꾸고 나는 코사인만 $0.800$으로 바꾼다. 각각 실제로 가능한지 근거를 쓰시오.`,
  expected:
    "두 원래 기록은 함께 성립할 수 없다. 가와 나의 수정은 모두 가능하다.",
  steps: [
    "직각삼각형의 빗변을 $1$이라 놓으면 두 직각변은 사인과 코사인이다. 따라서 두 수의 제곱합은 $1$이다.",
    "두 원래 기록에 대응하는 사인과 코사인의 최솟값은 각각 $0.5995$, $0.8005$이다. 하지만 $0.5995^2+0.8005^2=1.00020050>1$이다.",
    "가에서 사인이 정확히 $0.599$라면 코사인의 제곱은 $1-0.599^2=0.641199$이다.",
    "이 값은 $0.8005^2=0.64080025$보다 크고 $0.8015^2=0.64240225$보다 작다. 그러므로 코사인을 반올림하면 $0.801$이고 가가 가능하다.",
    "나에서는 사인 $0.600$, 코사인 $0.800$을 사용하면 제곱합이 $0.36+0.64=1$이다. 두 수정에서 모두 양의 길이로 빗변이 $1$인 직각삼각형을 만들 수 있다.",
  ],
  methods: [
    mark(
      "최소 허용값 $0.5995$, $0.8005$의 제곱합이 $1.00020050>1$이므로 두 기록이 동시에 가능하지 않음을 설명한다.",
      "두 값을 반올림하기 전의 하한을 바르게 구한다.",
      "하한을 정수 배하여 그 제곱합을 빗변 제곱과 비교한다.",
      "기록된 어림값 두 수만 제곱해서 제곱합이 정확히 $1$이어야 한다고 본다.",
    ),
    mark(
      "가에서는 $0.641199$를 코사인의 제곱 범위 안에서 찾고, 나에서는 $0.36+0.64=1$을 확인하여 두 수정이 모두 가능함을 보인다.",
      "두 수정 중 한 경우만 정확하게 판정한다.",
      "각 수정에서 사용할 수 있는 다른 사인·코사인 실례를 직접 제시한다.",
      "원래 기록이 성립하지 않으므로 수정 후에도 항상 한 값만 가능하다고 본다.",
    ),
  ],
  calculate(text) {
    const [sin, cos, altSin, altCos] = readNumbers(
      text,
      /기록이 \$0\.(\d{3})\$과 \$0\.(\d{3})\$.*사인만 \$0\.(\d{3})\$.*코사인만 \$0\.(\d{3})\$/u,
    );
    // Scale by 2000. Rounding boundaries and all squared tests stay integral.
    const scale = 2000;
    const low = (n: number) => 2 * n - 1;
    const high = (n: number) => 2 * n + 1;
    const minSum = low(sin) ** 2 + low(cos) ** 2;
    const need = scale ** 2 - (2 * altSin) ** 2;
    assert(
      minSum > scale ** 2 && low(cos) ** 2 <= need && need < high(cos) ** 2,
    );
    assert(sin ** 2 + altCos ** 2 === 1000 ** 2);
    return {
      answer:
        "두 원래 기록은 함께 성립할 수 없다. 가와 나의 수정은 모두 가능하다.",
      facts: [
        [(minSum / scale ** 2).toFixed(8) + ">1"],
        [
          String(need / scale ** 2),
          (sin / 1000) ** 2 + "+" + ((altCos / 1000) ** 2).toFixed(2) + "=1",
        ],
      ],
    };
  },
});
