import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const midpointExtrema = m3({
  code: "m3-chords-distance-to-fixed-point",
  section: "원과 현",
  difficulty: "심화중",
  geometryPoints: "HMOP",
  title: "움직이는 같은 길이의 현 중점에서 최단 거리 찾기",
  insight:
    "한 현의 반쪽 길이로 모든 중점의 중심 거리를 고정하고, 삼각형의 길이 관계에서 최단과 최장을 달성하는 위치를 찾는다.",
  content: m`반지름이 $10$인 원 $\mathrm{O}$의 내부에 $\overline{\mathrm{OP}}=7$인 점 $\mathrm{P}$가 있다. 이 원 안에서 길이가 $16$인 현을 움직이고 그 중점을 $\mathrm{M}$이라 한다. $\overline{\mathrm{PM}}$의 최솟값과 최댓값을 구하고, 각각에서 $\mathrm{O},\mathrm{P},\mathrm{M}$이 어떤 순서로 놓이는지 설명하시오.`,
  expected: m`최솟값은 $1$이고 순서는 $\mathrm{O},\mathrm{M},\mathrm{P}$이다. 최댓값은 $13$이고 순서는 $\mathrm{M},\mathrm{O},\mathrm{P}$이다.`,
  steps: [
    m`원의 중심에서 현의 중점까지 이은 선분은 현에 수직이다. 현의 절반은 $8$이므로 $\overline{\mathrm{OM}}=\sqrt{10^2-8^2}=6$이다.`,
    m`거꾸로 중심에서 $6$만큼 떨어진 점에서 그 방향에 수직인 직선을 그으면, 현의 절반이 $8$이므로 이 점을 중점으로 하는 현을 만들 수 있다.`,
    m`$\mathrm{O},\mathrm{P},\mathrm{M}$이 삼각형을 이루면 $\overline{\mathrm{PM}}$은 $7-6=1$보다 크고 $7+6=13$보다 작다.`,
    m`세 점이 일직선에 있고 $\mathrm{M}$이 $\mathrm{O}$와 $\mathrm{P}$ 사이에 놓이면 $\overline{\mathrm{PM}}=1$이다. $\mathrm{O}$가 사이에 놓이면 $\overline{\mathrm{PM}}=13$이다.`,
    m`두 경우 모두 중심에서 중점까지 거리가 $6$이므로 실제로 가능한 현이다. $\overline{\mathrm{OM}}<\overline{\mathrm{OP}}$이므로 $\mathrm{P}$가 두 점 사이에 오는 경우는 없다.`,
  ],
  methods: [
    mark(
      m`현의 절반 $8$을 사용해 $\overline{\mathrm{OM}}=\sqrt{10^2-8^2}=6$을 구하고 거리 $6$인 점에 실제로 현을 만들 수 있음을 밝힌다.`,
      "중심에서 중점까지 거리를 올바르게 구한다.",
      "현에 내린 수선으로 거리가 $6$임을 찾고 그 수선을 회전시킨다.",
      "현의 길이 전부를 직각삼각형의 한 변으로 쓴다.",
    ),
    mark(
      m`길이의 합과 차 $7-6=1$, $7+6=13$을 구하고 두 극값의 점 순서를 설명한다.`,
      "합과 차를 얻었으나 그 값을 얻는 배치를 하나만 설명한다.",
      m`중점이 만드는 작은 원을 그리고 직선 $\overleftrightarrow{\mathrm{OP}}$와의 두 교점을 구별한다.`,
      "중심과 바깥 원 사이의 거리로 최댓값을 구한다.",
    ),
  ],
  calculate(text) {
    const [r, d, len] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\overline\{\\mathrm\{OP\}\}=(\d+).*길이가 \$(\d+)\$인 현/u,
    );
    const k = Math.sqrt(r * r - (len / 2) ** 2);
    assert(0 < k && k < d && d < r);
    return {
      answer:
        "최솟값은 $" +
        (d - k) +
        m`$이고 순서는 $\mathrm{O},\mathrm{M},\mathrm{P}$이다. 최댓값은 $` +
        (d + k) +
        m`$이고 순서는 $\mathrm{M},\mathrm{O},\mathrm{P}$이다.`,
      facts: [
        [m`\overline{\mathrm{OM}}`, "=" + k],
        [d + "-" + k + "=" + (d - k), d + "+" + k + "=" + (d + k)],
      ],
    };
  },
});

export const incircleArea = m3({
  code: "m3-tangents-shared-altitude-inradii",
  section: "원의 접선",
  difficulty: "심화중",
  geometryPoints: "ABCD",
  title: "밑변과 높이가 같은 삼각형의 내접원 비교",
  insight:
    "같은 넓이여도 반둘레가 다르면 내심에서 밑변에 내린 수선 길이가 달라지므로, 두 반둘레를 정확히 비교한다.",
  content: m`선분 $\overline{\mathrm{AB}}$의 길이는 $12$이다. 점 $\mathrm{C}$는 $\mathrm{A}$에서 $\overline{\mathrm{AB}}$에 수직인 방향으로 $5$ 떨어져 있고, 점 $\mathrm{D}$는 $\overline{\mathrm{AB}}$의 중점에서 같은 수직 방향으로 $5$ 떨어져 있다. 삼각형 $\mathrm{ABC}$와 $\mathrm{ABD}$ 각각에 내접원을 그릴 때 반지름이 어느 쪽에서 더 큰지 구하고, 어림값 없이 그 이유를 설명하시오.`,
  expected: m`삼각형 $\mathrm{ABD}$의 내접원 반지름이 더 크다.`,
  steps: [
    m`두 삼각형은 밑변과 높이가 각각 $12$, $5$로 같으므로 넓이는 모두 $12\times5\div2=30$이다.`,
    m`삼각형의 내심을 세 꼭짓점과 잇는다. 내접원의 반지름은 세 변에 수직으로 재는 거리이므로, 생긴 삼각형 세 개의 높이는 모두 반지름 $r$이다. 따라서 원래 넓이는 $r$에 둘레의 절반을 곱한 값이다.`,
    m`삼각형 $\mathrm{ABC}$의 세 변은 $5$, $12$, $13$이므로 반둘레는 $15$이고 반지름은 $30\div15=2$이다.`,
    m`삼각형 $\mathrm{ABD}$에서 같은 두 변은 각각 $\sqrt{6^2+5^2}=\sqrt{61}$이므로 반둘레는 $6+\sqrt{61}$이다.`,
    m`$61<81$이므로 $6+\sqrt{61}<15$이다. 같은 넓이 $30$을 더 작은 양의 반둘레로 나누면 반지름이 더 크므로 $\mathrm{ABD}$의 내접원 반지름이 더 크다.`,
  ],
  methods: [
    mark(
      "두 넓이가 $30$임을 보이고 내심을 이어 만든 세 삼각형으로 넓이가 반지름과 반둘레의 곱임을 설명한다.",
      "공통 넓이를 구하거나 내심에서 각 변까지의 거리가 같음을 설명한다.",
      "세 변에 수직인 공통 높이로 세 넓이의 합을 계산한다.",
      "내접원의 반지름을 원래 삼각형의 높이와 같다고 본다.",
    ),
    mark(
      m`두 반둘레 $15$, $6+\sqrt{61}$를 제곱 비교 $61<81$로 비교하고 $\mathrm{ABD}$의 반지름이 더 큼을 보인다.`,
      "피타고라스 정리로 두 삼각형 중 한 쪽 반둘레만 정확히 구한다.",
      "반지름을 각각 구하고 양의 분모를 비교한다.",
      "같은 넓이는 내접원 크기도 같다는 뜻이라고 본다.",
    ),
  ],
  calculate(text) {
    const [base, h1, h2] = readNumbers(
      text,
      /길이는 \$(\d+)\$.*수직인 방향으로 \$(\d+)\$.*같은 수직 방향으로 \$(\d+)\$/u,
    );
    const u = (base + h1 + Math.hypot(base, h1)) / 2;
    const vSquared = (base / 2) ** 2 + h2 * h2;
    const limit = u - base / 2;
    assert(h1 === h2 && limit > 0 && limit ** 2 > vSquared);
    return {
      answer: m`삼각형 $\mathrm{ABD}$의 내접원 반지름이 더 크다.`,
      facts: [
        [String((base * h1) / 2)],
        [vSquared + "<" + limit ** 2, String(u)],
      ],
    };
  },
});

export const twoBisectors = m3({
  code: "m3-inscribed-two-angle-bisector-arcs",
  section: "원주각",
  difficulty: "심화상",
  geometryPoints: "ABCPQ",
  title: "서로 다른 두 각의 이등분선이 자르는 호",
  insight:
    "이등분선이 각 꼭짓점의 맞은편 호를 이등분한다는 사실을 두 번 적용하고, 관찰점이 포함된 쪽을 빼어 각을 얻는다.",
  content: m`서로 다른 점 $\mathrm{A},\mathrm{B},\mathrm{C}$가 원 위에 이 순서로 있다. $\angle\mathrm{BAC}=48^{\circ}$, $\angle\mathrm{ABC}=64^{\circ}$이다. $\angle\mathrm{BAC}$와 $\angle\mathrm{ABC}$의 이등분선이 각각 원과 다시 만나는 점을 $\mathrm{P}$와 $\mathrm{Q}$라 한다. $\angle\mathrm{PAQ}$의 크기를 구하고, 왜 나머지 호를 사용하면 안 되는지 설명하시오.`,
  expected: m`$\angle\mathrm{PAQ}=56^{\circ}$이다.`,
  steps: [
    m`$\mathrm{A}$를 포함하지 않는 호 $\mathrm{BC}$의 중심각은 $96^{\circ}$이다. $\mathrm{P}$는 그 호 위에 있고 $\angle\mathrm{BAP}=\angle\mathrm{PAC}$이므로 $\mathrm{P}$가 나눈 두 호는 중심각이 각각 $48^{\circ}$이다.`,
    m`$\mathrm{B}$를 포함하지 않는 호 $\mathrm{CA}$의 중심각은 $128^{\circ}$이다. 같은 이유로 $\mathrm{Q}$는 그 호 위에 있고 두 조각의 중심각은 각각 $64^{\circ}$이다.`,
    m`$\mathrm{P}$에서 $\mathrm{C}$를 지나 $\mathrm{Q}$로 가는 호는 $\mathrm{A}$를 포함하지 않는다. 이 호의 중심각은 $48^{\circ}+64^{\circ}=112^{\circ}$이다.`,
    m`원주각은 자신의 꼭짓점이 들어 있지 않은 호의 중심각의 절반이므로 $\angle\mathrm{PAQ}=112^{\circ}\div2=56^{\circ}$이다.`,
    m`나머지 호는 $\mathrm{A}$를 지나므로 $\angle\mathrm{PAQ}$가 보는 호가 아니다. 각의 이등분으로 각 점이 속하는 호가 정해져 다른 경우는 없다.`,
  ],
  methods: [
    mark(
      m`두 이등분선이 자르는 맞은편 호의 전체 중심각 $96^{\circ}$와 $128^{\circ}$를 구하고 각각 반으로 나눈다.`,
      "두 호 중 한 호를 정하고 반으로 정확히 나눈다.",
      "같은 원주각으로 같은 길이의 호임을 먼저 설명한다.",
      "현이나 원둘레 전체를 각각 이등분한다고 본다.",
    ),
    mark(
      m`$\mathrm{A}$를 포함하지 않는 호를 골라 $48^{\circ}+64^{\circ}=112^{\circ}$로부터 각 $56^{\circ}$를 구한다.`,
      "해당 호의 경로를 바르게 고른다.",
      m`$\angle\mathrm{PAC}$와 $\angle\mathrm{CAQ}$의 합을 구해도 된다.`,
      m`꼭짓점 $\mathrm{A}$를 포함한 나머지 호를 절반으로 나눈다.`,
    ),
  ],
  calculate(text) {
    const [a, b] = readNumbers(
      text,
      /\\angle\\mathrm\{BAC\}=(\d+)\^.*\\angle\\mathrm\{ABC\}=(\d+)\^/u,
    );
    const c = 180 - a - b;
    assert(Math.min(a, b, c) > 0);
    const chosen = 360 - (2 * c + a + b);
    const angle = chosen / 2;
    return {
      answer: m`$\angle\mathrm{PAQ}=` + angle + m`^{\circ}$이다.`,
      facts: [
        [2 * a + m`^{\circ}`, 2 * b + m`^{\circ}`],
        [chosen + m`^{\circ}`, angle + m`^{\circ}`],
      ],
    };
  },
});
