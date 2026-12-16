import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원주각";

export const observerCensus = m3({
  code: "m3-inscribed-observer-count-identifies-chord",
  section,
  difficulty: "심화중",
  geometryPoints: "AB",
  title: "둔각으로 보이는 표시점의 수로 현을 찾기",
  insight:
    "짧은 호 내부의 표시점 수가 둔각 관찰자의 수라는 사실로 호의 칸 수를 되찾고, 같은 현을 중복해서 세지 않는다.",
  content: m`원둘레를 같은 간격으로 나눈 표시점이 $12$개 있다. 이 중 두 점 $\mathrm{A},\mathrm{B}$를 골라 현을 그린다. 양 끝점을 제외한 표시점마다 $\overline{\mathrm{AB}}$가 만드는 원주각을 재니 그중 정확히 $4$개가 둔각이다. 가능한 원주각의 크기를 모두 구하고, $\overline{\mathrm{AB}}$로 고를 수 있는 서로 다른 현이 몇 개인지 설명하시오.`,
  expected: m`원주각은 $75^{\circ}$ 또는 $105^{\circ}$이고, 서로 다른 현은 $12$개이다.`,
  steps: [
    m`$\overline{\mathrm{AB}}$가 지름이면 두 호가 모두 반원이어서 모든 원주각이 직각이다. 주어진 조건에서는 짧은 호와 긴 호를 구별할 수 있다.`,
    m`짧은 호 위에서 바라보면 길이가 반원보다 긴 호에 대한 각이어서 둔각이고, 긴 호 위에서는 짧은 호를 바라보므로 예각이다.`,
    m`짧은 호 안에 표시점이 $4$개이고 끝점 둘은 관찰자가 아니다. 따라서 짧은 호는 $5$칸이다. 한 칸의 중심각이 $360^{\circ}\div12=30^{\circ}$이므로 짧은 호에 대한 중심각은 $150^{\circ}$, 긴 호에 대한 중심각은 $210^{\circ}$이다.`,
    m`이에 대응하는 원주각은 $75^{\circ}$와 $105^{\circ}$이다. 두 호의 내부에 각각 표시점이 있으므로 두 각이 모두 실제로 나온다.`,
    m`시계 방향으로 짧은 호가 시작되는 점을 정하면 그 점에서 $5$칸 뒤의 끝점이 하나로 정해진다. 반대쪽에서 시계 방향으로 세면 $7$칸이므로 그 현을 두 번 세지 않는다. 시작점 $12$개에서 서로 다른 현 $12$개를 얻는다.`,
  ],
  methods: [
    mark(
      m`짧은 호의 표시점 $4$개가 둔각을 만든다는 근거를 밝혀 호가 $5$칸이고 두 원주각이 $75^{\circ}$, $105^{\circ}$임을 얻는다.`,
      "둔각을 만드는 표시점이 어느 호에 놓이는지 찾는다.",
      "긴 호 쪽 관찰점 수에서 긴 호의 칸 수를 먼저 구한다.",
      "짧은 호의 꼭짓점이 짧은 호 자체를 바라본다고 놓는다.",
    ),
    mark(
      "짧은 호 시작점을 하나씩 골라 현이 중복되지 않음을 설명하고 $12$개를 구한다.",
      "현의 쌍을 세지만 같은 현이 반복되는지 설명하지 않는다.",
      "각 끝점에서 가능한 두 방향의 짝을 세고 각 현을 두 번씩 센 값을 반으로 나눈다.",
      "현 전체의 두 배나 절반을 이유 없이 계산한다.",
    ),
  ],
  calculate(text) {
    const [n, count] = readNumbers(
      text,
      /표시점이 \$(\d+)\$개.*정확히 \$(\d+)\$개/u,
    );
    const hits = Array.from({ length: n - 1 }, (_, i) => i + 1).filter(
      (end) =>
        Array.from({ length: n - 1 }, (_, i) => i + 1).filter(
          (point) => point !== end && (point < end ? n - end : end) > n / 2,
        ).length === count,
    );
    assert.equal(hits.length, 2);
    const cuts = new Set(
      Array.from({ length: n }, (_, start) =>
        hits.map((shift) => {
          const end = (start + shift) % n;
          return start < end ? start + ":" + end : end + ":" + start;
        }),
      ).flat(),
    );
    const [lo, hi] = hits.map((gap) => (180 * gap) / n);
    return {
      answer:
        "원주각은 $" +
        lo +
        m`^{\circ}$ 또는 $` +
        hi +
        m`^{\circ}$이고, 서로 다른 현은 $` +
        cuts.size +
        "$개이다.",
      facts: [[lo + m`^{\circ}`, hi + m`^{\circ}`], [String(cuts.size)]],
    };
  },
});

export const rayOrder = m3({
  code: "m3-inscribed-ray-order-from-three-readings",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCP",
  title: "한 자리에서 잰 세 각으로 세 점의 순서 복원",
  insight:
    "원 위 한 점의 세 반직선이 만드는 각의 합으로 가운데 점을 찾고, 서로 겹치지 않는 두 호의 길이를 구한다.",
  content: m`한 원 위에 서로 다른 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{P}$가 있다. $\angle\mathrm{APB}=35^{\circ}$, $\angle\mathrm{BPC}=55^{\circ}$, $\angle\mathrm{CPA}=20^{\circ}$이다. 원둘레는 $72$이다. $\mathrm{P}$가 들어 있지 않은 호 $\mathrm{BC}$의 내부에 $\mathrm{A}$가 있는지 판정하고, 그 호가 $\mathrm{A}$에서 나뉜다면 두 조각의 길이를 구하시오.`,
  expected: m`$\mathrm{A}$는 $\mathrm{P}$를 포함하지 않는 호 $\mathrm{BC}$의 내부에 있다. $\mathrm{B}$부터 $\mathrm{A}$까지는 $14$, $\mathrm{A}$부터 $\mathrm{C}$까지는 $8$이다.`,
  steps: [
    m`$\mathrm{P}$에서 원의 다른 점을 향하는 세 반직선은 접점 $\mathrm{P}$에서 원에 그은 접선의 같은 쪽에 놓인다. 따라서 각의 크기로 세 반직선의 순서를 비교할 수 있다.`,
    m`세 각 중 가장 큰 각은 $\angle\mathrm{BPC}$이다. $55^{\circ}=35^{\circ}+20^{\circ}$이므로 반직선 $\overrightarrow{\mathrm{PA}}$가 $\overrightarrow{\mathrm{PB}}$와 $\overrightarrow{\mathrm{PC}}$ 사이에 있다.`,
    m`이 방향으로 원과 만나는 점 $\mathrm{A}$는 $\mathrm{P}$가 들어 있지 않은 호 $\mathrm{BC}$의 내부에 있다. $\mathrm{P}$가 들어 있는 쪽의 호는 두 반직선 사이의 원 내부에서 만나지 않는다.`,
    m`$\angle\mathrm{APB}$가 바라보는 호 $\mathrm{BA}$의 중심각은 $70^{\circ}$, $\angle\mathrm{CPA}$가 바라보는 호 $\mathrm{AC}$의 중심각은 $40^{\circ}$이다.`,
    m`원둘레가 $72$이므로 두 길이는 각각 $72\times\frac{70}{360}=14$, $72\times\frac{40}{360}=8$이다. 두 각 크기가 주어져 있어 두 조각의 길이는 하나씩 정해진다.`,
  ],
  methods: [
    mark(
      m`$55^{\circ}=35^{\circ}+20^{\circ}$에서 $\overrightarrow{\mathrm{PA}}$가 가운데임을 보여 $\mathrm{A}$의 호 위치를 판정한다.`,
      m`가장 큰 각이 $\angle\mathrm{BPC}$임을 찾는다.`,
      "각의 절반 관계로 세 호가 이루는 포함 관계를 먼저 계산한다.",
      "원에서의 점 순서가 발문에 적힌 순서라고 가정한다.",
    ),
    mark(
      m`두 중심각 $70^{\circ}$, $40^{\circ}$에서 $72\times\frac{70}{360}=14$와 $72\times\frac{40}{360}=8$을 얻는다.`,
      "한 조각의 길이 또는 두 중심각만 구한다.",
      m`전체 중심각 $110^{\circ}$에서 전체 길이를 얻고 $35:20$으로 나눈다.`,
      "원주각을 그대로 중심각으로 써서 호의 길이를 구한다.",
    ),
  ],
  calculate(text) {
    const [ba, bc, ca, perimeter] = readNumbers(
      text,
      /\\angle\\mathrm\{APB\}=(\d+)\^.*\\angle\\mathrm\{BPC\}=(\d+)\^.*\\angle\\mathrm\{CPA\}=(\d+)\^.*원둘레는 \$(\d+)\$/u,
    );
    assert(ba > 0 && ca > 0 && ba + ca === bc && bc < 180);
    const unit = perimeter / 180;
    const lenBA = unit * ba;
    const lenAC = unit * ca;
    return {
      answer:
        m`$\mathrm{A}$는 $\mathrm{P}$를 포함하지 않는 호 $\mathrm{BC}$의 내부에 있다. $\mathrm{B}$부터 $\mathrm{A}$까지는 $` +
        lenBA +
        m`$, $\mathrm{A}$부터 $\mathrm{C}$까지는 $` +
        lenAC +
        "$이다.",
      facts: [
        [bc + m`^{\circ}=` + ba + m`^{\circ}+` + ca + m`^{\circ}`],
        ["=" + lenBA, "=" + lenAC],
      ],
    };
  },
});

export const passesObserver = m3({
  code: "m3-inscribed-arc-sweeps-past-observer",
  section,
  difficulty: "심화중",
  geometryPoints: "ABP",
  title: "움직이는 현의 끝이 관찰점을 지날 때 각의 범위",
  insight:
    "현의 끝이 관찰점 앞과 뒤에 있을 때 바라보는 호가 바뀌므로 같은 거리 변수를 두 식으로 해석한다.",
  content: m`원둘레 길이가 $360$인 원에서 점 $\mathrm{A}$부터 시계 방향으로 원둘레를 따라 길이 $110$을 가면 점 $\mathrm{P}$이다. 점 $\mathrm{B}$는 $\mathrm{A}$부터 시계 방향으로 원둘레를 따라 길이 $s$인 곳에 있고, $0<s\le240$, $s\ne110$이다. $\angle\mathrm{APB}$가 $100^{\circ}$ 이상이 되는 $s$의 범위를 구하고 두 끝의 포함 여부를 설명하시오.`,
  expected: m`$110<s\le160$이다.`,
  steps: [
    m`원둘레의 길이가 $360$이므로 호의 길이와 그 호에 대한 중심각의 도 단위 수는 같다.`,
    m`$0<s<110$이면 $\mathrm{P}$가 $\mathrm{A}$에서 $\mathrm{B}$로 가는 시계 방향 호 위에 없다. 원주각은 그 호를 보므로 $\angle\mathrm{APB}=\frac{s}{2}$도이며, $55^{\circ}$보다 작다.`,
    m`$110<s\le240$이면 $\mathrm{P}$가 그 시계 방향 호 위에 있다. 원주각은 반대쪽 호를 보므로 $\angle\mathrm{APB}=\frac{360-s}{2}$도이다.`,
    m`이 값이 $100^{\circ}$ 이상이려면 $360-s\ge200$이어서 $s\le160$이다. 이 범위를 두 번째 경우와 겹치면 $110<s\le160$이다.`,
    m`$s=110$이면 점 $\mathrm{B}$가 관찰점 $\mathrm{P}$와 겹치므로 각이 정해지지 않는다. $s=160$에서는 원주각이 정확히 $100^{\circ}$라 조건에 포함된다.`,
  ],
  methods: [
    mark(
      m`$s=110$ 앞뒤에서 원주각이 보는 호를 구별하여 각의 수를 $\frac{s}{2}$, $\frac{360-s}{2}$로 각각 나타낸다.`,
      "두 경우 중 하나에서만 관찰점이 들어 있지 않은 호를 올바르게 고른다.",
      "관찰점이 호의 어느 쪽에 있는지를 그림 없이 원둘레 순서로 설명한다.",
      m`점 $\mathrm{P}$가 포함된 호를 언제나 바라본다고 놓는다.`,
    ),
    mark(
      m`$s\le160$을 얻고 $110<s\le160$의 두 끝 중 $160$만 포함하는 근거를 설명한다.`,
      "상한은 구했으나 관찰점과의 겹침 조건을 빠뜨린다.",
      "원주각의 조건을 먼저 바라보는 호의 길이 $200$ 이상으로 바꾼다.",
      "각이 정의되지 않는 $s=110$을 포함한다.",
    ),
  ],
  calculate(text) {
    const [perimeter, p, end, target] = readNumbers(
      text,
      /원둘레 길이가 \$(\d+)\$.*길이 \$(\d+)\$을 가면.*0<s\\le(\d+).*\\angle\\mathrm\{APB\}\$가 \$(\d+)\^/u,
    );
    const minArc = (2 * target * perimeter) / 360;
    assert(p < minArc && end > perimeter - minArc && perimeter - minArc > p);
    const cutoff = perimeter - minArc;
    return {
      answer: "$" + p + m`<s\le` + cutoff + "$이다.",
      facts: [
        [m`\frac{s}{2}`, m`\frac{` + perimeter + "-s}{2}"],
        [p + m`<s\le` + cutoff],
      ],
    };
  },
});
