import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;

export const sameSideTangentCircles = m3({
  code: "m3-tangent-circles-common-floor-product",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "ABHPQT",
  title: "한 직선과 서로에게 닿는 두 원에서 접점의 위치 복원",
  insight:
    "접선 방향과 수직 방향으로 중심 사이 거리를 나누어 반지름의 곱을 얻고, 두 원 사이 접점의 위치를 닮음으로 복원한다.",
  content: m`두 원이 한 직선의 같은 쪽에 있으며 그 직선과 각각 $\mathrm{P},\mathrm{Q}$에서 접한다. 두 원은 바깥쪽에서 서로 $\mathrm{T}$에서 접하고, $\mathrm{P}$ 쪽 원의 반지름이 $\mathrm{Q}$ 쪽 원의 반지름보다 $5$ 작다. $\overline{\mathrm{PQ}}=12$이다. 두 반지름을 구하고, $\mathrm{T}$에서 직선 $\mathrm{PQ}$에 내린 수선의 발이 선분 $\overline{\mathrm{PQ}}$를 어느 비로 나누는지 $\mathrm{P}$ 쪽부터 쓰시오.`,
  expected:
    "$\\mathrm{P}$ 쪽과 $\\mathrm{Q}$ 쪽의 반지름은 각각 $4$, $9$이고, 나누는 비는 $4:9$이다.",
  steps: [
    m`$\mathrm{P}$ 쪽 원의 중심을 $\mathrm{A}$, $\mathrm{Q}$ 쪽 원의 중심을 $\mathrm{B}$라고 하고 반지름을 각각 $r,s$라 한다. 접점으로 향하는 두 반지름은 공통으로 접하는 직선에 수직이다. 두 중심 사이의 접선과 평행한 쪽 거리는 $12$, 수직인 쪽 거리는 $s-r$이다.`,
    m`바깥쪽에서 서로 접하므로 $\overline{\mathrm{AB}}=r+s$이다. 피타고라스 정리로 $(r+s)^2=12^2+(s-r)^2$이므로 $4rs=144$, 즉 $rs=36$이다.`,
    m`$s=r+5$이므로 $r(r+5)=36$이다. 정리하면 $(r-4)(r+9)=0$이고 양수인 근은 $r=4$뿐이다. 이때 $s=9$이며, 두 접점을 $12$만큼 떨어뜨려 두 중심을 세우면 중심 거리가 $\sqrt{12^2+5^2}=13$으로 두 반지름의 합과 같아 실제로 접한다.`,
    m`$\mathrm{T}$는 두 중심을 잇는 선분 위에서 $\overline{\mathrm{AT}}=4$, $\overline{\mathrm{TB}}=9$를 만족한다. $\mathrm{T}$에서 직선 $\mathrm{PQ}$에 내린 발을 $\mathrm{H}$라 하면, $\mathrm{T}$가 선분 $\overline{\mathrm{AB}}$의 내부에 있으므로 $\mathrm{H}$는 선분 $\overline{\mathrm{PQ}}$의 내부에 있다.`,
    m`$\mathrm{P},\mathrm{H},\mathrm{Q}$를 지나는 세 수직선은 서로 평행하다. 이들이 두 할선에서 자르는 선분 길이는 비례하므로 $\overline{\mathrm{PH}}:\overline{\mathrm{HQ}}=\overline{\mathrm{AT}}:\overline{\mathrm{TB}}=4:9$이다.`,
  ],
  methods: [
    mark(
      m`중심 거리와 두 방향의 거리를 구별하여 $(r+s)^2=12^2+(s-r)^2$를 세우고 $rs=36$을 얻는다.`,
      "중심 거리 또는 두 중심의 수직 방향 거리를 바르게 구한다.",
      "접선에 평행한 보조선으로 빗변이 중심 거리인 직각삼각형을 그려도 된다.",
      "공통으로 접하는 직선의 접점 거리를 두 중심 사이의 거리로 사용한다.",
    ),
    mark(
      m`반지름 $4$, $9$를 얻고, $\overline{\mathrm{AT}}=4$, $\overline{\mathrm{TB}}=9$를 평행선 사이 선분비에 적용하여 분할 비 $4:9$를 구한다.`,
      "두 반지름이나 분할 비 중 하나를 근거와 함께 구한다.",
      "중심 사이의 선분과 그 수평 투영을 닮은 삼각형으로 직접 비교한다.",
      m`큰 원 반지름부터 써서 $\mathrm{P}$ 쪽과 $\mathrm{Q}$ 쪽의 비를 뒤집는다.`,
    ),
  ],
  calculate(text) {
    const [difference, separation] = readNumbers(
      text,
      /반지름보다 \$(\d+)\$ 작다.*\\mathrm\{PQ\}\}=(\d+)/u,
    );
    // First reconstruct the hypotenuse between the centers, then split it
    // by its sum and difference rather than solving the product equation.
    const sum = Math.hypot(separation, difference);
    const small = (sum - difference) / 2;
    const large = (sum + difference) / 2;
    const offset = (separation * small) / sum;
    assert(sum > difference && offset > 0 && offset < separation);
    assert(Number.isInteger(small) && Number.isInteger(large));
    return {
      answer: m`$\mathrm{P}$ 쪽과 $\mathrm{Q}$ 쪽의 반지름은 각각 $${small}$, $${large}$이고, 나누는 비는 $${small}:${large}$이다.`,
      facts: [
        [`rs=${small * large}`],
        [
          m`\overline{\mathrm{AT}}=${small}`,
          m`\overline{\mathrm{TB}}=${large}`,
          `${small}:${large}`,
        ],
      ],
    };
  },
});

export const twoDiscsInCap = m3({
  code: "m3-tangent-two-inner-discs-cap-packing",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "HO",
  title: "잘린 원 안에서 서로 겹치지 않는 두 원의 반지름 한계",
  insight:
    "내접과 직선에 대한 접선 조건으로 중심 두 곳을 확정한 뒤, 겹침 없는 최대 정수 반지름을 판정한다.",
  content: m`중심이 $\mathrm{O}$이고 반지름이 $25$인 큰 원에 중심에서의 거리가 $5$인 직선을 긋는다. 큰 원과 그 직선으로 둘러싸인 두 부분 중 $\mathrm{O}$가 들어 있지 않은 부분을 이용한다. 이 부분 안에 같은 크기의 서로 다른 두 원을 그리는데, 두 원은 모두 그 직선에 접하고 큰 원에도 안쪽에서 접해야 한다. 두 원의 내부가 겹치지 않도록 하는 가장 큰 정수 반지름을 구하시오. 두 원이 서로 접하는 것은 허용한다.`,
  expected: "조건을 만족하는 가장 큰 정수 반지름은 $8$이다.",
  steps: [
    m`작은 원의 반지름을 $r$이라 한다. 작은 원의 중심 두 곳은 처음 직선에서 $r$만큼 떨어진 평행선 위에 놓인다. 큰 원에 안쪽으로 접하므로 두 중심에서 $\mathrm{O}$까지의 거리는 각각 $25-r$이다.`,
    m`$\mathrm{O}$에서 중심들이 놓이는 평행선에 내린 수선의 발을 $\mathrm{H}$라 하면 $\overline{\mathrm{OH}}=5+r$이다. 두 중심이 서로 다른 곳에 있으려면 $5+r<25-r$이어야 하므로 $0<r<10$이다.`,
    m`중심이 놓이는 직선 위에서 중심과 $\mathrm{H}$ 사이의 길이를 $x$라 한다. 피타고라스 정리로 $x^2=(25-r)^2-(5+r)^2=600-60r$이다. 두 중심이 존재하면 $\mathrm{H}$의 서로 반대쪽에서 거리 $x$인 두 자리뿐이다.`,
    m`두 원의 내부가 겹치지 않으려면 두 중심 사이 거리 $2x$가 두 반지름의 합 $2r$ 이상이어야 한다. 따라서 $x^2\ge r^2$, 즉 $r^2+60r\le600$이다. 이 조건을 만족하는 양의 $r$에서는 $x\ge r>0$이므로 중심이 서로 다르다는 조건도 충족한다.`,
    m`$r=8$이면 $8^2+60\cdot8=544\le600$이다. $r=9$에서는 떨어진 두 중심을 그릴 수 있지만 $9^2+60\cdot9=621>600$이어서 두 원의 내부가 겹친다. 양의 정수 $r$가 클수록 왼쪽 값이 커지므로 가능한 가장 큰 정수 반지름은 $8$이다. $r=8$에서 대칭인 두 중심을 잡으면 실제로 두 원이 모두 필요한 경계에 접하고 내부가 겹치지 않는다.`,
  ],
  methods: [
    mark(
      m`두 중심의 위치를 평행선과 중심 거리로 설명하고 $x^2=(25-r)^2-(5+r)^2=600-60r$를 얻는다.`,
      "중심이 놓인 평행선이나 큰 원의 중심까지의 거리를 바르게 정한다.",
      "큰 원과 중심이 같고 반지름이 $25-r$인 보조 원을 이용한다.",
      "큰 원과 작은 원이 안쪽에서 접하는데 두 반지름의 합을 중심 거리로 쓴다.",
    ),
    mark(
      m`$r^2+60r\le600$를 얻고 $544\le600$와 $621>600$인 양쪽 경계를 확인하여 최댓값 $8$과 실제 배치를 설명한다.`,
      "겹치지 않는 조건이나 정수 경계 두 값 중 하나를 바르게 확인한다.",
      "각 정수에서 중심 간격을 직접 비교하되 더 큰 정수가 가능한지도 설명한다.",
      "반지름이 양수인 것만 확인하고 두 원이 서로 겹치는지 확인하지 않는다.",
    ),
  ],
  calculate(text) {
    const [radius, offset] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*거리가 \$(\d+)\$/u,
    );
    // Test the minimum circle-center spacing using the square of the
    // distance from the parent center to each minimally spaced center.
    const valid = Array.from(
      { length: radius - offset },
      (_, i) => i + 1,
    ).filter((r) => (offset + r) ** 2 + r * r <= (radius - r) ** 2);
    const last = valid.at(-1);
    assert(
      last === 8 &&
        valid.length === last &&
        offset + last + 1 < radius - (last + 1),
    );
    const limit = radius * radius - offset * offset;
    const linear = 2 * (radius + offset);
    return {
      answer: `조건을 만족하는 가장 큰 정수 반지름은 $${last}$이다.`,
      facts: [
        [`${limit}-${linear}r`],
        [
          m`r^2+${linear}r\le${limit}`,
          m`${last ** 2 + linear * last}\le${limit}`,
          `${(last + 1) ** 2 + linear * (last + 1)}>${limit}`,
        ],
      ],
    };
  },
});

export const sharedTangentReports = m3({
  code: "m3-tangent-two-observers-shared-line",
  section: "원의 접선",
  difficulty: "심화상",
  geometryPoints: "ABOT",
  title: "두 관측점의 접선 길이로 같은 직선 접선인지 판정",
  insight:
    "한 접점이 두 관측점 사이에 있는 경우와 밖에 있는 경우를 나누고, 같은 접선이 없어도 기록이 가능한지 설명한다.",
  content: m`반지름이 $5$인 원 밖의 두 점은 $\mathrm{A},\mathrm{B}$이다. $\mathrm{A}$에서 원에 그은 접선의 길이는 각각 $5$이고, $\mathrm{B}$에서 그은 접선의 길이는 각각 $8$이다. 두 관측점 사이의 거리 기록이 $3$, $8$, $13$일 때, 각각 직선 $\mathrm{AB}$가 그 원에 접할 수 있는지 판단하고 접하는 경우 접점이 두 점 사이에 있는지 밝히시오. 접하지 않는 경우에는 그 거리 기록 자체가 가능한지도 설명하시오.`,
  expected:
    "$3$이면 접점은 두 점 사이의 바깥쪽에 있고, $13$이면 두 점 사이에 있으며, $8$이면 배치는 가능하지만 직선은 접하지 않는다.",
  steps: [
    m`직선 $\mathrm{AB}$가 원에 접한다고 가정하고 접점을 $\mathrm{T}$라 하면 $\overline{\mathrm{AT}}=5$, $\overline{\mathrm{BT}}=8$이다. 두 점이 접점의 같은 쪽에 있으면 $\overline{\mathrm{AB}}=8-5=3$이고, 반대쪽에 있으면 $\overline{\mathrm{AB}}=5+8=13$이다. 이 두 경우 외에는 직선 $\mathrm{AB}$가 원에 접할 수 없다.`,
    m`임의의 접선에서 접점을 기준으로 두 쪽을 선택해 각각 $5$와 $8$만큼 떨어진 점을 실제로 잡을 수 있다. 따라서 $3$에서는 접점이 두 점 사이의 바깥쪽에 있고 더 가까운 점은 $\mathrm{A}$이다. $13$에서는 접점이 두 점 사이에 있다.`,
    m`$8$이 거리 기록 자체로 가능한지 확인한다. 원의 중심을 $\mathrm{O}$라 하면 반지름과 접선이 접점에서 수직이므로 $\overline{\mathrm{OA}}^2=5^2+5^2=50$, $\overline{\mathrm{OB}}^2=5^2+8^2=89$이다.`,
    m`$7<\sqrt{50}<8$, $9<\sqrt{89}<10$이므로 두 길이의 차는 $3$보다 작고 합은 $16$보다 크다. 따라서 $\sqrt{89}-\sqrt{50}<8<\sqrt{89}+\sqrt{50}$이어서 변의 길이가 $\sqrt{50},\sqrt{89},8$인 삼각형을 만들 수 있다.`,
    m`이 삼각형의 두 점은 모두 중심에서 반지름 $5$보다 멀다. 두 점에서 각 접점까지의 거리는 피타고라스 정리로 각각 $5$, $8$이다. 그러므로 거리 기록 $8$은 가능하며, 그때 직선 $\mathrm{AB}$는 앞에서 찾은 접선의 거리 조건을 만족하지 않는다.`,
  ],
  methods: [
    mark(
      m`한 접점에 대한 두 점의 위치에 따라 $8-5=3$, $5+8=13$을 구한다. 두 거리에서 접점의 위치와 실제 가능한 배치를 설명한다.`,
      "합이나 차 중 한 경우에서 접점 위치를 올바르게 설명한다.",
      "한 접선을 수직선처럼 놓고 기준 접점 양쪽에 두 점을 표시해도 된다.",
      "접점이 항상 두 관측점 사이에 있다고 가정한다.",
    ),
    mark(
      m`중심까지의 거리를 이용해 $\sqrt{89}-\sqrt{50}<8<\sqrt{89}+\sqrt{50}$임을 보이고 배치는 가능하나 직선이 접하지 않음을 설명한다.`,
      "두 중심 거리를 구하거나 거리 $8$에서는 접선이 될 수 없음을 밝힌다.",
      "중심 거리 두 개를 반지름으로 하는 두 보조 원이 적절한 위치에서 교차함을 보여도 된다.",
      m`직선 $\mathrm{AB}$가 접하지 않으면 거리 $8$인 배치 자체가 불가능하다고 본다.`,
    ),
  ],
  calculate(text) {
    const [r, a, b, first, middle, last] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*각각 \$(\d+)\$이고.*각각 \$(\d+)\$이다.*기록이 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$/u,
    );
    const squaredA = r ** 2 + a ** 2;
    const squaredB = r ** 2 + b ** 2;
    for (const [d, shared] of [
      [first, true],
      [middle, false],
      [last, true],
    ] as const) {
      // Place A and B on a line distance d apart. Subtract the two radius
      // equations to find the projection of the circle center on that line.
      const foot = (squaredA - squaredB + d * d) / (2 * d);
      const heightSquared = squaredA - foot * foot;
      assert(heightSquared > 0 && (heightSquared === r * r) === shared);
      if (d === first) assert(foot < 0);
      if (d === last) assert(0 < foot && foot < d);
    }
    return {
      answer: `$${first}$이면 접점은 두 점 사이의 바깥쪽에 있고, $${last}$이면 두 점 사이에 있으며, $${middle}$이면 배치는 가능하지만 직선은 접하지 않는다.`,
      facts: [
        [`${b}-${a}=${first}`, `${a}+${b}=${last}`],
        [
          m`\sqrt{${squaredB}}-\sqrt{${squaredA}}<${middle}<\sqrt{${squaredB}}+\sqrt{${squaredA}}`,
        ],
      ],
    };
  },
});
