import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const splitTriangle = m3({
  code: "m3-altitude-sine-area-share",
  section: "삼각비의 뜻",
  difficulty: "심화상",
  geometryPoints: "ABCD",
  title: "높이로 나눈 직각삼각형의 넓이 비",
  insight:
    "같은 예각을 다른 직각삼각형에서 읽어 빗변의 두 조각을 복원한 뒤 공통 높이가 만드는 넓이 비를 구한다.",
  content: m`직각삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{ACB}=90^{\circ}$이다. $\mathrm{C}$에서 빗변에 내린 수선의 발은 $\mathrm{D}$이고, $\overline{\mathrm{CD}}=12$, $\sin\angle\mathrm{CAD}=\frac{3}{5}$이다. 두 삼각형 $\mathrm{ACD}$와 $\mathrm{BCD}$의 넓이의 비와 전체 빗변의 길이를 구하시오.`,
  expected: m`넓이의 비는 $16:9$이고, $\overline{\mathrm{AB}}=25$이다.`,
  steps: [
    m`삼각형 $\mathrm{ACD}$에서 $\angle\mathrm{CAD}$의 맞은편 변은 $\overline{\mathrm{CD}}$이므로 $\frac{12}{\overline{\mathrm{AC}}}=\frac{3}{5}$이다.`,
    m`따라서 $\overline{\mathrm{AC}}=20$이고 피타고라스 정리에 따라 $\overline{\mathrm{AD}}=\sqrt{400-144}=16$이다.`,
    m`두 직각삼각형 $\mathrm{ACD}$와 $\mathrm{CBD}$의 예각 $\angle\mathrm{CAD}$와 $\angle\mathrm{BCD}$는 각각 $\angle\mathrm{ABC}$의 여각이어서 같다.`,
    m`따라서 닮음에서 $\frac{\overline{\mathrm{AD}}}{\overline{\mathrm{CD}}}=\frac{\overline{\mathrm{CD}}}{\overline{\mathrm{BD}}}$이다. 이 식으로 $\overline{\mathrm{BD}}=144\div16=9$이고 $\overline{\mathrm{AB}}=25$이다.`,
    m`두 삼각형의 높이는 모두 $\overline{\mathrm{CD}}$이다. 따라서 넓이의 비는 밑변의 비인 $16:9$이다.`,
  ],
  methods: [
    mark(
      m`사인의 뜻으로 $\overline{\mathrm{AC}}=20$을 구하고 $\overline{\mathrm{AD}}=16$을 찾는다.`,
      m`$12$를 빗변 길이로 나눈 값이 사인임을 쓴다.`,
      "주어진 사인으로 직각삼각형의 세 변의 비를 완성한다.",
      "맞은편 변 대신 각에 붙은 직각변을 분자에 넣는다.",
    ),
    mark(
      m`닮음에서 $\overline{\mathrm{BD}}=144\div16=9$을 얻고 빗변 $25$와 넓이 비 $16:9$를 모두 구한다.`,
      "닮음으로 밑변 조각은 찾았지만 넓이 비와 전체 길이 중 하나를 놓친다.",
      "큰 삼각형에도 같은 사인을 적용해 빗변을 먼저 구한다.",
      "넓이의 비가 여기서는 공통 높이와 무관하게 밑변 비의 제곱이라고 본다.",
    ),
  ],
  calculate(text) {
    const [h, s, d] = readNumbers(
      text,
      /\\overline\{\\mathrm\{CD\}\}=(\d+).*\\sin\\angle\\mathrm\{CAD\}=\\frac\{(\d+)\}\{(\d+)\}/u,
    );
    const ac = (h * d) / s;
    const ad = Math.sqrt(ac * ac - h * h);
    const ab = (ac * ac) / ad;
    assert.equal((ab - ad) * ad, h * h);
    const bd = ab - ad;
    return {
      answer:
        "넓이의 비는 $" +
        ad +
        ":" +
        bd +
        m`$이고, $\overline{\mathrm{AB}}=` +
        ab +
        "$이다.",
      facts: [
        [m`\overline{\mathrm{AC}}=` + ac, String(ad)],
        [ad + ":" + bd, String(ab)],
      ],
    };
  },
});

export const smallAcute = m3({
  code: "m3-trig-smaller-angle-records",
  section: "삼각비의 뜻",
  difficulty: "심화중",
  title: "더 작은 예각에 남을 수 있는 삼각비 기록",
  insight:
    "두 삼각비 기록을 각각 변의 비로 되돌린 뒤, 더 작은 예각이 마주 보는 변의 순서로 가능한 기록을 판정한다.",
  content: m`한 직각삼각형의 두 예각 중 작은 각을 $x$라 한다. 가는 $\sin x=\frac{12}{13}$이라고 기록했고, 나는 $\tan x=\frac{5}{12}$라고 기록했다. 두 기록 중 하나는 실제 측정과 일치한다. 어느 기록인지 판정하고 빗변이 $39$일 때 삼각형의 둘레를 구하시오.`,
  expected: "나의 기록이 맞고, 둘레는 $90$이다.",
  steps: [
    m`작은 예각 $x$의 맞은편 직각변은 다른 직각변보다 짧아야 한다.`,
    m`가의 기록에서는 맞은편 직각변과 빗변의 비가 $12:13$이다. 다른 직각변은 $\sqrt{169-144}=5$에 해당한다.`,
    m`따라서 가의 기록으로는 맞은편 직각변이 더 길어 조건에 맞지 않는다.`,
    m`나의 기록에서는 맞은편 직각변과 다른 직각변이 $5:12$여서 순서가 맞고, 빗변까지의 길이의 비는 $5:12:13$이다.`,
    m`실제 빗변은 $39=3\times13$이므로 두 직각변은 $15$와 $36$이다. 따라서 둘레는 $15+36+39=90$이다.`,
  ],
  methods: [
    mark(
      m`가의 사인으로 $12:13$과 나머지 직각변에 대응하는 $5$를 구해 맞은편 직각변이 더 길다고 설명한다.`,
      "반대편 직각변이 더 짧아야 함을 정확히 설명한다.",
      "맞은편 직각변 제곱의 두 배가 빗변의 제곱보다 큰지 비교한다.",
      "사인의 분모가 각 옆 직각변이라고 본다.",
    ),
    mark(
      m`나에서 변의 비 $5:12:13$을 구해 작은 각 조건을 확인하고 실제 둘레 $90$을 구한다.`,
      "나의 기록을 고르고 두 직각변의 비를 구한다.",
      "빗변으로 닮음비를 바로 구한다.",
      "기록에 적힌 비를 실제 길이로 사용한다.",
    ),
  ],
  calculate(text) {
    const [a, h, b, c, actual] = readNumbers(
      text,
      /\\sin x=\\frac\{(\d+)\}\{(\d+)\}.*\\tan x=\\frac\{(\d+)\}\{(\d+)\}.*빗변이 \$(\d+)\$/u,
    );
    assert(2 * a ** 2 > h ** 2 && b < c);
    const base = Math.sqrt(b ** 2 + c ** 2);
    const sum = (actual * (base + b + c)) / base;
    return {
      answer: "나의 기록이 맞고, 둘레는 $" + sum + "$이다.",
      facts: [[a + ":" + h], [b + ":" + c + ":" + base, String(sum)]],
    };
  },
});

export const roundedRamp = m3({
  code: "m3-trig-rounded-limit-reversal",
  section: "삼각비의 값",
  difficulty: "심화중",
  title: "반올림한 탄젠트와 경사 제한 판정",
  insight:
    "각이 정해져 있어도 어림한 삼각비로는 경계 판정이 달라질 수 있음을 정확한 제곱 비교로 검증한다.",
  content: m`어떤 경사로의 각은 정확히 $30^{\circ}$이고 수평 길이는 $1000$이다. 높이가 $577$ 이하여야 쓰는 받침대에 설치하려 한다. 표에 $\tan30^{\circ}$의 어림값이 $0.577$로 적혀 있어 설치할 수 있다고 했다. 실제로 설치할 수 있는지 판정하고, 수평 길이를 자연수로 줄일 수 있을 때 설치할 수 있는 가장 큰 수평 길이를 구하시오.`,
  expected:
    "수평 길이가 $1000$이면 설치할 수 없고, 설치할 수 있는 가장 큰 수평 길이는 $999$이다.",
  steps: [
    m`높이는 수평 길이에 $\tan30^{\circ}=\frac{1}{\sqrt{3}}$을 곱한 값이다.`,
    m`높이가 $577$ 이하여야 하므로 수평 길이는 $577\sqrt{3}$ 이하여야 한다.`,
    m`경계의 제곱은 $577^2\times3=998787$이다. 반면 $1000^2=1000000$이다.`,
    m`$999^2=998001<998787<1000000$이다. 모두 양수이므로 $999<577\sqrt{3}<1000$이다.`,
    m`따라서 $1000$은 제한을 넘고 자연수 중 가능한 가장 큰 수평 길이는 $999$이다. 표의 어림값을 사용하면 높이가 경계와 같아 보이지만 실제 높이는 경계보다 크다.`,
  ],
  methods: [
    mark(
      m`정확한 탄젠트로 수평 길이의 경계 $577\sqrt{3}$을 구하고 제곱값 $998787$을 확인한다.`,
      "정확한 탄젠트로 높이를 나타낸다.",
      "높이 제한에 해당하는 기울기를 먼저 구한다.",
      "표에 적힌 소수를 정확한 값으로 쓴다.",
    ),
    mark(
      m`$999^2=998001$과 $1000^2=1000000$으로 두 경계를 확인해 최대 길이 $999$를 제시한다.`,
      "$1000$이 불가능함만 정확히 밝힌다.",
      "두 수평 길이의 높이를 각각 제곱해 높이 제한과 비교한다.",
      "높이 제한에 들어오도록 수평 길이를 더 길게 잡는다.",
    ),
  ],
  calculate(text) {
    const [a, run, ceiling, readingAngle, display] = readNumbers(
      text,
      /\$(\d+)\^\{\\circ\}\$이고 수평 길이는 \$(\d+)\$.*높이가 \$(\d+)\$ 이하.*\\tan(\d+)\^\{\\circ\}.*\$(0\.\d+)\$/u,
    );
    assert(
      a === 30 &&
        readingAngle === a &&
        Math.round(1000 / Math.sqrt(3)) / 1000 === display &&
        display * run === ceiling,
    );
    const allowed = (distance: number) => distance ** 2 <= 3 * ceiling ** 2;
    let max = run;
    while (!allowed(max)) max--;
    assert(max < run && !allowed(max + 1));
    return {
      answer:
        "수평 길이가 $" +
        run +
        "$이면 설치할 수 없고, 설치할 수 있는 가장 큰 수평 길이는 $" +
        max +
        "$이다.",
      facts: [
        [String(3 * ceiling ** 2)],
        [max + "^2=" + max ** 2, run + "^2=" + run ** 2],
      ],
    };
  },
});

export const angleComparison = m3({
  code: "m3-trig-cancel-compare-special",
  section: "삼각비의 값",
  difficulty: "심화상",
  title: "서로 다른 삼각비 등식이 정하는 두 예각의 순서",
  insight:
    "직각삼각형의 같은 변을 나타내는 두 비를 연결해 각 하나를 정확히 찾고, 나머지 각은 특수각과의 끼인 범위로 판정한다.",
  content: m`두 예각 $\alpha,\beta$가 $\tan\alpha=2\sin\alpha$, $\sin\beta=2\cos\beta$를 만족한다. $\alpha$의 크기를 구하고, $\alpha$와 $\beta$ 중 어느 각이 더 큰지 어림값을 사용하지 않고 설명하시오.`,
  expected: m`$\alpha=60^{\circ}$이고, $\beta$가 $\alpha$보다 크다.`,
  steps: [
    m`예각의 삼각비는 직각삼각형의 양수인 변의 길이의 비이므로, 사인과 코사인은 $0$이 아니다.`,
    m`$\tan\alpha=\frac{\sin\alpha}{\cos\alpha}$이고 $\tan\alpha=2\sin\alpha$이다. $\sin\alpha$로 나누면 $\cos\alpha=\frac{1}{2}$이다.`,
    m`예각에서 코사인의 값은 각이 커질수록 작아진다. $\cos60^{\circ}=\frac{1}{2}$이므로 $\alpha=60^{\circ}$이다.`,
    m`둘째 식을 $\cos\beta$로 나누면 $\tan\beta=2$이다. $4>3$이므로 $2>\sqrt{3}$이고 $\tan60^{\circ}=\sqrt{3}$이다.`,
    m`같은 수평 길이에서 각이 커질수록 맞은편 변이 길어지므로 예각의 탄젠트는 각과 함께 커진다. 따라서 $\beta>60^{\circ}$이고 $\beta$가 더 크다.`,
  ],
  methods: [
    mark(
      m`사인으로 나누어 $\cos\alpha=\frac{1}{2}$를 얻고 $\alpha=60^{\circ}$임을 설명한다.`,
      "탄젠트를 사인과 코사인의 비로 바꾼다.",
      "같은 맞은편 직각변을 소거해 빗변이 밑변의 두 배임을 보인다.",
      "사인으로 나누는 과정에서 코사인의 분모를 잊는다.",
    ),
    mark(
      m`$\tan\beta=2$와 $2>\sqrt{3}$을 얻고 탄젠트가 각과 함께 커지므로 $\beta$가 더 크다고 설명한다.`,
      m`$\tan\beta=2$까지 얻는다.`,
      "두 삼각형의 각에 붙은 직각변 길이를 같게 만든 뒤 맞은편 변을 비교한다.",
      "탄젠트의 대소와 각의 대소의 방향을 반대로 본다.",
    ),
  ],
  calculate(text) {
    const [p, q] = readNumbers(
      text,
      /\\tan\\alpha=(\d+)\\sin\\alpha.*\\sin\\beta=(\d+)\\cos\\beta/u,
    );
    // Normalize each adjacent leg to one; use squared opposite legs.
    assert(p === 2 && q ** 2 > p ** 2 - 1);
    return {
      answer: m`$\alpha=60^{\circ}$이고, $\beta$가 $\alpha$보다 크다.`,
      facts: [
        [m`\cos\alpha=\frac{1}{` + p + "}"],
        [m`\tan\beta=` + q, q + m`>\sqrt{` + (p ** 2 - 1) + "}"],
      ],
    };
  },
});

export const shadows = m3({
  code: "m3-trig-shadow-union-topology",
  section: "삼각비의 활용",
  difficulty: "심화중",
  title: "해의 높이에 따라 떨어지거나 겹치는 두 그림자",
  insight:
    "각 그림자의 길이뿐 아니라 같은 직선 위의 시작과 끝을 비교해 겹치는 부분을 한 번만 센다.",
  content: m`평평한 땅에 왼쪽 기둥과 오른쪽 기둥이 세워져 있다. 두 밑동 사이 거리는 $10$, 기둥의 높이는 왼쪽부터 $8$, $4$이다. 햇빛은 두 밑동이 놓인 직선을 따라 오른쪽으로 그림자를 만들고, 햇빛과 땅이 이루는 예각은 처음에 $45^{\circ}$, 나중에 $30^{\circ}$이다. 각 때에 그림자로 덮인 전체 길이를 구하고 그림자가 겹치는 때를 설명하시오.`,
  expected: m`$45^{\circ}$에서는 그림자가 겹치지 않고 전체 길이가 $12$이다. $30^{\circ}$에서는 그림자가 겹치고 전체 길이가 $10+4\sqrt{3}$이다.`,
  steps: [
    m`기둥과 땅은 수직이므로 높이를 탄젠트로 나눈 값이 그림자의 수평 길이이다. 왼쪽 밑동에서 오른쪽을 따라 간 길이로 그림자의 끝을 비교한다.`,
    m`$45^{\circ}$에서는 탄젠트가 $1$이므로 두 그림자의 길이는 $8$과 $4$이다. 첫 그림자의 끝 $8$은 오른쪽 밑동 $10$보다 앞에 있다.`,
    m`따라서 이때는 겹치지 않고 전체 길이는 $8+4=12$이다.`,
    m`$30^{\circ}$에서는 두 그림자의 오른쪽 끝이 각각 $8\sqrt{3}$과 $10+4\sqrt{3}$에 놓인다. $192>100$이고 $48<100$이므로 $10<8\sqrt{3}<10+4\sqrt{3}$이다.`,
    m`따라서 그림자가 오른쪽 밑동부터 첫 그림자의 끝까지 겹친다. 그림자가 왼쪽 밑동에서 더 먼 끝까지 끊기지 않으므로 전체 길이는 $10+4\sqrt{3}$이다.`,
  ],
  methods: [
    mark(
      m`탄젠트를 써서 $45^{\circ}$일 때 첫 그림자가 다음 기둥에 닿지 않음을 보여 전체 길이 $8+4=12$를 구한다.`,
      "두 그림자의 길이는 구했지만 서로 떨어져 있음을 설명하지 않는다.",
      "두 그림자가 놓인 구간을 따로 적어 길이를 합한다.",
      "두 밑동 사이 거리까지 그림자의 전체 길이에 포함한다.",
    ),
    mark(
      m`$10<8\sqrt{3}<10+4\sqrt{3}$을 확인해 겹침과 전체 길이 $10+4\sqrt{3}$을 모두 구한다.`,
      "그림자의 길이를 구하고 겹치는 것까지는 설명한다.",
      "두 그림자 길이의 합에서 겹친 길이를 한 번 뺀다.",
      "두 그림자가 겹치는데 길이를 그대로 합한다.",
    ),
  ],
  calculate(text) {
    const [gap, l, r, first, later] = readNumbers(
      text,
      /거리는 \$(\d+)\$.*왼쪽부터 \$(\d+)\$, \$(\d+)\$.*처음에 \$(\d+)\^.*나중에 \$(\d+)\^/u,
    );
    assert(
      first === 45 &&
        later === 30 &&
        gap > l &&
        gap ** 2 < 3 * l ** 2 &&
        gap ** 2 > 3 * (l - r) ** 2,
    );
    return {
      answer:
        "$" +
        first +
        m`^{\circ}$에서는 그림자가 겹치지 않고 전체 길이가 $` +
        (l + r) +
        "$이다. $" +
        later +
        m`^{\circ}$에서는 그림자가 겹치고 전체 길이가 $` +
        gap +
        "+" +
        r +
        m`\sqrt{3}$이다.`,
      facts: [
        [l + "+" + r + "=" + (l + r)],
        [gap + "<" + l + m`\sqrt{3}<` + gap + "+" + r + m`\sqrt{3}`],
      ],
    };
  },
});

export const equalChords = m3({
  code: "m3-chords-shared-endpoint-projection",
  section: "원과 현",
  difficulty: "심화중",
  geometryPoints: "ABCHO",
  title: "한 끝을 공유하는 두 현에서 맞은편 현 복원",
  insight:
    "같은 길이의 두 현이 지름에 대하여 대칭임을 보이고, 한 현의 정사영을 다른 현의 반쪽 길이로 사용한다.",
  content: m`반지름이 $10$인 원 $\mathrm{O}$ 위에 서로 다른 세 점 $\mathrm{A},\mathrm{B},\mathrm{C}$가 있다. 두 현의 길이는 $\overline{\mathrm{AB}}=\overline{\mathrm{AC}}=12$이다. 현 $\overline{\mathrm{BC}}$의 길이를 구하고, $\mathrm{A}$에서 $\mathrm{O}$로 갈 때 현 $\overline{\mathrm{BC}}$를 지나는지 설명하시오.`,
  expected: m`$\overline{\mathrm{BC}}=\frac{96}{5}$이고 $\mathrm{A}$에서 $\mathrm{O}$로 가는 중에 현을 지난다.`,
  steps: [
    m`$\mathrm{A}$와 $\mathrm{O}$는 모두 $\mathrm{B}$와 $\mathrm{C}$에서 같은 거리에 있다. 따라서 직선 $\overleftrightarrow{\mathrm{AO}}$는 $\overline{\mathrm{BC}}$의 수직이등분선이다.`,
    m`현 $\overline{\mathrm{BC}}$의 중점을 $\mathrm{H}$라 하면 $\mathrm{B}$에서 $\overline{\mathrm{AO}}$가 놓인 직선에 내린 수선의 발이 $\mathrm{H}$임을 알 수 있다.`,
    m`$\overline{\mathrm{AB}}$의 중점에서 $\mathrm{O}$까지의 거리는 $\sqrt{10^2-6^2}=8$이다. 이 중점, $\mathrm{A}$, $\mathrm{O}$가 이루는 직각삼각형에서 $\mathrm{A}$를 끼는 직각변과 빗변의 비는 $6:10$이다.`,
    m`같은 예각을 가진 직각삼각형 $\mathrm{AHB}$에서 $\overline{\mathrm{AH}}=12\times\frac{6}{10}=\frac{36}{5}$이다. 높이는 $\overline{\mathrm{BH}}=12\times\frac{8}{10}=\frac{48}{5}$이다.`,
    m`$0<\frac{36}{5}<10$이므로 $\mathrm{H}$는 $\mathrm{A}$와 $\mathrm{O}$ 사이에 있고, $\overline{\mathrm{BC}}=2\overline{\mathrm{BH}}=\frac{96}{5}$이다.`,
  ],
  methods: [
    mark(
      m`$\overleftrightarrow{\mathrm{AO}}$가 $\overline{\mathrm{BC}}$의 수직이등분선임을 보이고 반현 $6$과 수직거리 $8$을 구한다.`,
      "수직이등분선을 올바르게 찾는다.",
      "두 삼각형의 합동으로 직선에 대한 대칭을 보여도 된다.",
      m`두 현이 같은 길이이므로 $\overline{\mathrm{BC}}$도 그 길이라고 본다.`,
    ),
    mark(
      m`닮음으로 $\overline{\mathrm{AH}}=\frac{36}{5}$와 $\overline{\mathrm{BH}}=\frac{48}{5}$를 구해 지나는 순서와 $\overline{\mathrm{BC}}=\frac{96}{5}$를 확인한다.`,
      "교차 위치 또는 현 길이 중 한 가지만 옳게 확인한다.",
      "두 직각삼각형에서 피타고라스 정리와 제곱의 차를 사용한다.",
      "한쪽 길이만 전체 현 길이로 적는다.",
    ),
  ],
  calculate(text) {
    const [r, chord] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\overline\{\\mathrm\{AC\}\}=(\d+)/u,
    );
    // Subtract the squared distances from B to A and O to find the projection.
    const projection = chord ** 2 / (2 * r);
    const halfOpposite = Math.sqrt(chord ** 2 - projection ** 2);
    assert(projection > 0 && projection < r);
    const n = Math.round(2 * halfOpposite * 5);
    assert.equal((n / 10) ** 2 + projection ** 2, chord ** 2);
    return {
      answer:
        m`$\overline{\mathrm{BC}}=\frac{` +
        n +
        m`}{5}$이고 $\mathrm{A}$에서 $\mathrm{O}$로 가는 중에 현을 지난다.`,
      facts: [
        [String(chord / 2), String(Math.sqrt(r ** 2 - (chord / 2) ** 2))],
        [m`\frac{` + projection * 5 + "}{5}", m`\frac{` + n + "}{5}"],
      ],
    };
  },
});

export const evenlySpaced = m3({
  code: "m3-chords-even-spacing-centre-side",
  section: "원과 현",
  difficulty: "심화상",
  title: "세 평행한 현의 등간격과 중심의 위치",
  insight:
    "세 현의 중심까지 거리와 공통 수직선 위의 부호를 비교해 등간격이 가능한 배치를 빠짐없이 찾는다.",
  content: m`반지름이 $13$인 한 원의 평행한 세 현의 길이는 $2\sqrt{165}$, $2\sqrt{153}$, $2\sqrt{69}$이다. 세 현이 놓인 직선을 가로지르는 공통 수직선에서 이웃한 두 간격이 서로 같다. 두 간격의 길이와 중심을 기준으로 나뉘는 세 현의 위치를 구하시오.`,
  expected:
    "두 간격은 각각 $6$이다. 가장 긴 현만 다른 두 현과 중심의 반대쪽에 놓인다.",
  steps: [
    m`중심에서 현에 내린 수선이 현을 이등분한다. 따라서 세 현까지의 거리는 $\sqrt{169-165}=2$, $\sqrt{169-153}=4$, $\sqrt{169-69}=10$이다.`,
    m`중심을 공통 수직선에서 $0$이라 두고 가장 짧은 현의 위치를 $10$으로 정한다. 나머지 현들의 위치는 각각 $\pm2$, $\pm4$이므로 $10$은 항상 맨 오른쪽이다.`,
    m`앞의 두 위치를 작은 것부터 쓰면 $(-4,-2)$, $(-4,2)$, $(-2,4)$, $(2,4)$이다. 여기에 $10$을 붙인 이웃 간격은 각각 $(2,12)$, $(6,8)$, $(6,6)$, $(2,6)$이다.`,
    m`따라서 가능한 배치는 $-2,4,10$이고 간격이 모두 $6$이다.`,
    m`$-2$는 가장 긴 현이고 다른 두 현은 양수 위치에 있다. 수직선의 방향을 바꾸면 모든 부호가 함께 바뀌므로 중심을 기준으로 한 관계는 같다.`,
  ],
  methods: [
    mark(
      m`반현과 반지름을 사용해 $\sqrt{169-165}=2$, $\sqrt{169-153}=4$, $\sqrt{169-69}=10$을 구한다.`,
      "세 중심 거리 중 둘을 정확하게 구한다.",
      "세 현의 중점과 중심을 지나는 하나의 수직선에 거리를 표시한다.",
      "현의 길이 전부를 직각삼각형의 한 변으로 쓴다.",
    ),
    mark(
      m`$-2,4,10$만 등간격으로 가능함을 확인해 간격이 $6$이고 가장 긴 현만 반대쪽임을 설명한다.`,
      "서로 다른 부호 중 한 배치를 찾아 간격을 맞혔지만 다른 경우를 배제하지 않는다.",
      "중간 위치가 두 바깥 위치의 평균이라는 방정식으로 비교한다.",
      "현 사이 거리를 중심 거리의 차로만 계산한다.",
    ),
  ],
  calculate(text) {
    const [r, a, b, c] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\$2\\sqrt\{(\d+)\}\$, \$2\\sqrt\{(\d+)\}\$, \$2\\sqrt\{(\d+)\}\$/u,
    );
    const [u, v, w] = [a, b, c].map((s) => Math.sqrt(r * r - s));
    const choices = [-u, u].flatMap((x) =>
      [-v, v].map((y) => [Math.min(x, y), Math.max(x, y), w]),
    );
    const valid = choices.filter(([a1, a2, a3]) => 2 * a2 === a1 + a3);
    assert.equal(valid.length, 1);
    const [x, y, z] = valid[0];
    assert(x === -u && y === v);
    return {
      answer:
        "두 간격은 각각 $" +
        (y - x) +
        "$이다. 가장 긴 현만 다른 두 현과 중심의 반대쪽에 놓인다.",
      facts: [
        [a + "}=" + u, b + "}=" + v, c + "}=" + w],
        [[x, y, z].join(",")],
      ],
    };
  },
});

export const twoRadii = m3({
  code: "m3-tangents-two-circles-label-recovery",
  section: "원의 접선",
  difficulty: "심화상",
  title: "두 종류 공통접선의 기록으로 반지름 복원",
  insight:
    "두 중심이 접선에 대해 같은 쪽인지 다른 쪽인지에 따라 수직 길이가 반지름 차 또는 합임을 판단한다.",
  content: m`서로 떨어진 두 원의 중심 사이 거리는 $25$이다. 두 원에 모두 접하는 직선 중 하나는 두 중심을 같은 쪽에 두고, 다른 하나는 두 중심을 반대쪽에 둔다. 두 직선에서 각각 두 접점 사이 길이를 쟀더니 순서를 섞어 적어서 $20$, $24$만 남았다. 두 반지름과 어느 직선의 접점 사이 길이가 $20$인지 설명하시오.`,
  expected:
    "반지름은 $4$와 $11$이다. 두 중심이 반대쪽에 있는 직선의 접점 사이 길이가 $20$이다.",
  steps: [
    m`두 반지름을 $r,s$라 하고 $r\le s$로 둔다. 각 반지름은 해당 접선에 수직이므로 두 중심을 잇는 선분을 빗변으로, 접점 사이의 길이를 가로 직각변으로 하는 직각삼각형을 만들 수 있다.`,
    m`중심이 같은 쪽이면 세로 길이는 $s-r$이고 반대쪽이면 $s+r$이다. 두 반지름이 양수라 합이 차보다 크고, 같은 빗변에서는 세로 길이가 클수록 가로가 짧다.`,
    m`따라서 $20$은 중심이 반대쪽인 직선의 기록이다. 이때 $s+r=\sqrt{625-400}=15$이다.`,
    m`다른 직선에서는 $s-r=\sqrt{625-576}=7$이다.`,
    m`합과 차를 풀면 $r=4$, $s=11$이다. 둘의 합 $15$는 중심 거리 $25$보다 작으므로 서로 떨어져 있고, 두 길이의 제곱을 계산해도 두 기록과 맞는다.`,
  ],
  methods: [
    mark(
      m`수직 길이 $s-r$, $s+r$를 구별하고 합이 더 커서 접점 사이가 $20$인 직선에 대응함을 설명한다.`,
      "중심이 같은 쪽과 반대쪽인 경우 중 하나의 수직 길이만 정확히 설명한다.",
      "하나의 중심에서 접선에 평행한 선을 그어 수직 길이를 비교한다.",
      "반대쪽인 경우에도 반지름의 차를 수직 길이로 쓴다.",
    ),
    mark(
      m`$s+r=\sqrt{625-400}=15$, $s-r=\sqrt{625-576}=7$로부터 두 반지름 $4$, $11$을 얻는다.`,
      "합이나 차 중 하나만 구한다.",
      "두 식을 더해 큰 반지름을 먼저 구한다.",
      "합과 차를 각각 반지름으로 쓴다.",
    ),
  ],
  calculate(text) {
    const [distance, a, b] = readNumbers(
      text,
      /거리는 \$(\d+)\$.*\$(\d+)\$, \$(\d+)\$만 남았다/u,
    );
    const short = Math.min(a, b);
    const long = Math.max(a, b);
    const sum = Math.sqrt(distance ** 2 - short ** 2);
    const product = (long ** 2 - short ** 2) / 4;
    // The radii are the two positive roots for this sum and product.
    const half = sum / 2;
    const offset = Math.sqrt(half ** 2 - product);
    const u = half - offset;
    const v = half + offset;
    assert(0 < u && u + v < distance && u < v);
    assert.equal(distance ** 2 - (v - u) ** 2, long ** 2);
    return {
      answer:
        "반지름은 $" +
        u +
        "$와 $" +
        v +
        "$이다. 두 중심이 반대쪽에 있는 직선의 접점 사이 길이가 $" +
        short +
        "$이다.",
      facts: [
        [String(short), "s+r", "s-r"],
        ["}=" + (u + v), "}=" + (v - u)],
      ],
    };
  },
});

export const finiteCorner = m3({
  code: "m3-tangent-finite-corner-contacts",
  section: "원의 접선",
  difficulty: "심화중",
  title: "직각의 두 변에 닿는 원과 접점의 길이 제한",
  insight:
    "접선에 수직인 반지름으로 중심의 두 거리를 정하고, 직선에 닿는 후보 중 주어진 선분에도 닿는 원을 가린다.",
  content: m`점 $\mathrm{P}$는 직각을 이루는 두 반직선 사이의 내부에 있고, $\mathrm{P}$에서 두 반직선에 내린 수선 길이는 차례로 $2$, $9$이다. $\mathrm{P}$를 지나며 두 반직선에 모두 접하는 원의 반지름을 모두 구하시오. 첫째 반직선은 꼭짓점부터 길이 $10$인 선분으로, 둘째 반직선은 꼭짓점부터 길이 $20$인 선분으로 줄이면 어느 원만 두 선분에 모두 접하는지도 설명하시오.`,
  expected:
    "반지름은 $5$ 또는 $17$이고, 두 선분에 모두 접하는 원의 반지름은 $5$이다.",
  steps: [
    m`반지름을 $r$라 하면 중심은 두 반직선이 놓인 직선에서 각각 $r$만큼 떨어져 있다. 두 접점이 반직선 위에 있으므로 중심은 직각 내부에 놓인다.`,
    m`직각의 두 변에 평행하게 중심과 $\mathrm{P}$의 위치 차를 나누면 그 크기는 $|r-2|$, $|r-9|$이다.`,
    m`$\mathrm{P}$가 원 위에 있으므로 $(r-2)^2+(r-9)^2=r^2$이다. 정리하면 $r^2-22r+85=0$이고 $(r-5)(r-17)=0$이다.`,
    m`두 값은 양수이고 중심을 각의 안쪽에서 두 직선까지 거리가 $r$인 점에 두면 식을 만족하므로 실제로 각각의 원을 만들 수 있다.`,
    m`각의 꼭짓점과 두 접점은 중심과 함께 한 변이 $r$인 정사각형을 이룬다. 접점까지는 각각 $r$이므로 $r=17$이면 길이 $10$인 선분을 벗어나고, $r=5$이면 두 선분에 모두 닿는다.`,
  ],
  methods: [
    mark(
      m`접선에 수직인 반지름으로 $(r-2)^2+(r-9)^2=r^2$를 얻고 $(r-5)(r-17)=0$으로 풀어 두 양의 반지름을 찾는다.`,
      "중심과 점 사이의 두 방향 길이 차를 바르게 나타낸다.",
      "두 방향의 차를 먼저 제곱한 식을 전개해도 된다.",
      "점까지의 수선 길이를 중심이 있는 방향과 상관없이 반지름에 더한다.",
    ),
    mark(
      m`꼭짓점부터 접점까지가 $r$임을 근거로 길이 $10$인 선분에서 $r=17$이 탈락하고 $r=5$가 남음을 확인한다.`,
      "짧은 선분과 두 반지름은 비교했으나 비교하는 길이의 근거가 없다.",
      "두 접점과 중심을 직각 꼭짓점에 평행한 선으로 연결해 길이를 확인한다.",
      "두 선분 길이의 합과 반지름을 비교한다.",
    ),
  ],
  calculate(text) {
    const [a, b, short, long] = readNumbers(
      text,
      /수선 길이는 차례로 \$(\d+)\$, \$(\d+)\$.*꼭짓점부터 길이 \$(\d+)\$.*꼭짓점부터 길이 \$(\d+)\$/u,
    );
    const centre = a + b;
    const delta = Math.sqrt(2 * a * b);
    const radii = [centre - delta, centre + delta];
    assert(
      radii[0] > 0 &&
        radii.every((r) => (r - a) ** 2 + (r - b) ** 2 === r ** 2),
    );
    const fit = radii.filter((r) => r <= Math.min(short, long));
    assert.equal(fit.length, 1);
    return {
      answer:
        "반지름은 $" +
        radii[0] +
        "$ 또는 $" +
        radii[1] +
        "$이고, 두 선분에 모두 접하는 원의 반지름은 $" +
        fit[0] +
        "$이다.",
      facts: [
        [
          "(r-" + a + ")^2+(r-" + b + ")^2=r^2",
          "(r-" + radii[0] + ")(r-" + radii[1] + ")=0",
        ],
        ["r=" + radii[0], "r=" + radii[1]],
      ],
    };
  },
});

export const arcJoint = m3({
  code: "m3-inscribed-angle-joint-observer",
  section: "원주각",
  difficulty: "심화중",
  geometryPoints: "ABCDP",
  title: "한 관찰점에서 얻을 수 있는 원주각 두 개",
  insight:
    "각각의 각이 두 값 중 하나라는 사실에 더해 두 각을 보는 점이 하나라는 제약으로 불가능한 조합을 찾는다.",
  content: m`점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 원 위에 이 순서로 놓여 있다. 이웃한 두 호 중 다른 표시점을 포함하지 않는 호 $\mathrm{AB}$와 호 $\mathrm{CD}$의 중심각은 각각 $80^{\circ}$, $70^{\circ}$이다. 같은 원 위에서 네 점과 다른 점 $\mathrm{P}$를 움직일 때 $(\angle\mathrm{APB},\angle\mathrm{CPD})$의 가능한 순서쌍을 모두 구하고 두 각이 동시에 둔각일 수 있는지 설명하시오.`,
  expected: m`가능한 순서쌍은 $(140^{\circ},35^{\circ})$, $(40^{\circ},145^{\circ})$, $(40^{\circ},35^{\circ})$이다. 두 각은 동시에 둔각일 수 없다.`,
  steps: [
    m`원주각은 꼭짓점이 들어 있지 않은 호에 대한 중심각의 절반이다. 첫째 각이 보는 호의 중심각은 $80^{\circ}$ 또는 $280^{\circ}$이고, 둘째 각은 $70^{\circ}$ 또는 $290^{\circ}$에 대응한다.`,
    m`$\mathrm{P}$가 짧은 호 $\mathrm{AB}$에 있으면 첫째 각은 $140^{\circ}$이다. 이때 $\mathrm{P}$는 짧은 호 $\mathrm{CD}$ 밖에 있으므로 둘째 각은 $35^{\circ}$이다. 즉 $(140^{\circ},35^{\circ})$이다.`,
    m`$\mathrm{P}$가 짧은 호 $\mathrm{CD}$에 있으면 첫째 각은 $40^{\circ}$, 둘째 각은 $145^{\circ}$이다. 즉 $(40^{\circ},145^{\circ})$이다.`,
    m`나머지 호에서는 두 짧은 호를 모두 바라보므로 $(40^{\circ},35^{\circ})$이다. 원 위의 네 점이 다르므로 각 경우의 호에는 $\mathrm{P}$를 놓을 수 있다.`,
    m`각이 둔각이 되려면 $\mathrm{P}$가 해당 짧은 호 위에 있어야 한다. 짧은 호 두 개는 겹치지 않으므로 두 각이 동시에 둔각인 경우는 없다.`,
  ],
  methods: [
    mark(
      m`각각의 반대편 호를 찾아 긴 호의 중심각 $280^{\circ}$, $290^{\circ}$를 구하고 가능한 원주각의 크기를 모두 구한다.`,
      "두 각 중 한 각의 가능한 크기만 모두 구한다.",
      m`짧은 호에서 본 각이 그 밖에서 본 각과 합해서 $180^{\circ}$임을 사용한다.`,
      "꼭짓점이 놓인 호의 절반을 원주각으로 쓴다.",
    ),
    mark(
      m`$(140^{\circ},35^{\circ})$, $(40^{\circ},145^{\circ})$, $(40^{\circ},35^{\circ})$를 점의 위치별로 구하고 두 짧은 호가 겹치지 않음을 근거로 동시 둔각을 배제한다.`,
      "올바른 순서쌍 두 개까지 근거와 함께 제시한다.",
      "원둘레를 네 구간으로 적고 같은 순서쌍이 나오는 경우를 한 번만 센다.",
      "첫째 각과 둘째 각을 만드는 점을 서로 따로 고른다.",
    ),
  ],
  calculate(text) {
    const [a, b] = readNumbers(
      text,
      /중심각은 각각 \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$/u,
    );
    assert(a > 0 && a < 180 && b > 0 && b < 180 && a + b < 360);
    const values = [
      [180 - a / 2, b / 2],
      [a / 2, 180 - b / 2],
      [a / 2, b / 2],
    ];
    assert(values.every(([x, y]) => x < 90 || y < 90));
    const pairs = values.map(
      (xy) => "(" + xy.map((v) => v + m`^{\circ}`).join(",") + ")",
    );
    return {
      answer:
        "가능한 순서쌍은 $" +
        pairs.join("$, $") +
        "$이다. 두 각은 동시에 둔각일 수 없다.",
      facts: [[360 - a + m`^{\circ}`, 360 - b + m`^{\circ}`], pairs],
    };
  },
});

export const acutePolygons = m3({
  code: "m3-inscribed-acute-triangles-gaps",
  section: "원주각",
  difficulty: "심화상",
  geometryPoints: "A",
  title: "등간격인 원 위에서 예각삼각형의 세 호 간격 세기",
  insight:
    "지름을 마주 보는 경우만 찾는 대신 세 호 모두가 반원보다 짧아야 한다는 조건으로 원 위 선택을 센다.",
  content: m`원둘레를 같은 간격으로 나누는 서로 다른 점 $10$개가 있다. 그중 정해진 한 점 $\mathrm{A}$를 포함해 서로 다른 점 세 개로 삼각형을 만든다. 세 내각이 모두 예각인 점의 조합은 몇 가지인지 구하고, 경우를 빠짐없이 셌음을 설명하시오.`,
  expected: "조건을 만족하는 조합은 $6$가지이다.",
  steps: [
    m`$\mathrm{A}$에서 시계 방향으로 선택한 세 점 사이의 호를 세어 그 간격 수를 차례로 $u,v,w$라 하면 세 수는 양의 정수이고 합은 $10$이다.`,
    m`삼각형의 각은 마주 보는 호에 대한 중심각의 절반이다. 반원은 $5$칸이므로 각이 모두 예각이려면 세 간격 모두 $4$ 이하여야 한다. $5$칸은 직각이어서 제외한다.`,
    m`세 수를 작은 것부터 배열하면 가장 작은 수는 $2$ 이상이다. 만약 $1$이면 나머지를 각각 $4$로 채워도 합이 $9$여서 모자란다.`,
    m`가장 작은 수가 $2$이면 나머지는 모두 $4$이다. 가장 작은 수가 $3$이면 나머지는 $3,4$이고, 세 수가 모두 $4$ 이상이면 합이 너무 크다. 따라서 종류는 $(2,4,4)$, $(3,3,4)$ 두 가지이다.`,
    m`두 종류 모두 다른 수를 셋 중 한 자리에 넣는 $3$가지 순서가 가능하다. 간격의 순서가 주어지면 $\mathrm{A}$에서 시계 방향으로 두 점이 하나로 정해지므로, 같은 조합을 두 번 세지 않아 모두 $3+3=6$가지이다.`,
  ],
  methods: [
    mark(
      m`원주각의 성질로 각 간격은 $4$ 이하임을 보이고 $5$칸은 직각이므로 제외한다.`,
      "예각이 되려면 그 각의 맞은편 호가 반원보다 짧아야 함을 설명한다.",
      "한 간격에 대한 중심각 크기를 구해 예각의 조건으로 써도 된다.",
      "자신이 있는 호를 이 각이 바라보는 호로 센다.",
    ),
    mark(
      m`$(2,4,4)$, $(3,3,4)$만 가능함을 보이고 시계 방향의 순서마다 다른 점 조합이므로 $3+3=6$을 얻는다.`,
      "세 간격의 종류는 모두 구했으나 배열에 따른 개수를 제대로 세지 못한다.",
      "첫 번째와 둘째 점의 위치를 직접 순서대로 고르며 세 호 조건을 모두 검사한다.",
      "순서를 무시하여 종류가 두 개라는 답만 쓴다.",
    ),
  ],
  calculate(text) {
    const [n] = readNumbers(text, /점 \$(\d+)\$개/u);
    const gaps: number[][] = [];
    for (let a = 1; a < n; a++)
      for (let b = a + 1; b < n; b++)
        if ([a, b - a, n - b].every((gap) => 2 * gap < n))
          gaps.push([a, b - a, n - b].sort((a, b) => a - b));
    const types = [
      ...new Set(gaps.map((row) => "(" + row.join(",") + ")")),
    ].sort();
    return {
      answer: "조건을 만족하는 조합은 $" + gaps.length + "$가지이다.",
      facts: [
        [Math.floor((n - 1) / 2) + "$ 이하", String(n / 2)],
        [...types, "=" + gaps.length],
      ],
    };
  },
});

export const clearSight = m3({
  code: "m3-trig-two-screen-line-of-sight",
  section: "삼각비의 활용",
  difficulty: "심화상",
  title: "두 가림판을 넘는 시선이 허용하는 관측 높이",
  insight:
    "두 가림판을 기준으로 시선의 기울기에 독립적인 하한을 세우고, 더 낮은 가림판이 높이를 결정하는 이유를 설명한다.",
  content: m`평지에 세운 관측대에서 수평으로 $18$ 떨어진 땅의 표적을 본다. 관측대와 표적을 잇는 방향으로 관측대에서 수평으로 $6$, $12$ 떨어진 곳에 각각 높이 $5$, $3$인 수직 가림판이 있다. 눈의 높이는 자연수로 조절할 수 있다. 시선이 두 가림판의 윗끝보다 각각 엄격히 위를 지나도록 하는 눈의 최소 높이와 이때 내려다보는 예각의 탄젠트를 구하시오.`,
  expected: m`눈의 최소 높이는 $10$이고 탄젠트는 $\frac{5}{9}$이다.`,
  steps: [
    m`내려다보는 각을 $\theta$라 하면 표적에서 시선을 올려다본 각도 $\theta$이다. 두 수평선이 평행하기 때문이다.`,
    m`표적부터 가림판까지의 수평 거리는 각각 $18-6=12$, $18-12=6$이다. 표적에서 이만큼 갈 때 시선의 높이는 각각 $12\tan\theta$, $6\tan\theta$이다.`,
    m`윗끝보다 높으려면 $\tan\theta>\frac{5}{12}$이고 동시에 $\tan\theta>\frac{3}{6}=\frac12$이어야 한다. 따라서 더 낮은 두 번째 판의 조건이 더 엄격하다.`,
    m`눈의 높이는 $18\tan\theta$이므로 $18\tan\theta>9$이다. 높이 $9$에서는 두 번째 판에 딱 닿고, 더 낮은 높이도 불가능하다.`,
    m`최소 자연수 높이 $10$에서 $\tan\theta=\frac{10}{18}=\frac{5}{9}$이다. 이 값은 $\frac12$보다 크므로 시선은 두 판의 윗끝보다 각각 높게 지나간다.`,
  ],
  methods: [
    mark(
      m`표적에서 각 가림판까지 거리가 $12$와 $6$이며 탄젠트가 $\frac{5}{12}$와 $\frac{3}{6}$보다 각각 커야 함을 설명한다.`,
      "두 가림판 중 하나에서 정확한 조건을 세운다.",
      "관측대에서 시선이 내려간 높이를 눈높이에서 빼어 두 조건을 세운다.",
      "가림판이 높으면 표적까지의 거리와 무관하게 더 강한 제한이라고 본다.",
    ),
    mark(
      m`$18\tan\theta>9$에서 높이 $9$가 접촉 경계임을 근거로 높이 $10$과 탄젠트 $\frac{5}{9}$를 구한다.`,
      "최소 눈높이와 탄젠트 중 하나만 정확히 구한다.",
      "처음부터 눈높이를 미지수로 두고 최종 높이를 높이식 두 개에 대입한다.",
      "윗끝과 같은 높이도 허용해 높이 $9$를 고른다.",
    ),
  ],
  calculate(text) {
    const [total, p, q, u, v] = readNumbers(
      text,
      /수평으로 \$(\d+)\$ 떨어진 땅.*수평으로 \$(\d+)\$, \$(\d+)\$ 떨어진 곳에 각각 높이 \$(\d+)\$, \$(\d+)\$/u,
    );
    const clears = (h: number) =>
      h * (total - p) > total * u && h * (total - q) > total * v;
    let height = Math.max(u, v);
    while (!clears(height)) height++;
    assert(!clears(height - 1) && (height - 1) * (total - q) === total * v);
    assert(height % 2 === 0 && total % 2 === 0);
    return {
      answer:
        "눈의 최소 높이는 $" +
        height +
        m`$이고 탄젠트는 $\frac{` +
        height / 2 +
        "}{" +
        total / 2 +
        "}$이다.",
      facts: [
        [
          m`\frac{` + u + "}{" + (total - p) + "}",
          m`\frac{` + v + "}{" + (total - q) + "}",
        ],
        [
          total + m`\tan\theta>` + (height - 1),
          m`\frac{` + height / 2 + "}{" + total / 2 + "}",
        ],
      ],
    };
  },
});
