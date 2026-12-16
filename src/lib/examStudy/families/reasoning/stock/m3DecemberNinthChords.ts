import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원과 현";

export const matchingFixedLengthChords = m3({
  code: "m3-chords-matching-fixed-length-marked-ends",
  section,
  difficulty: "심화중",
  geometryPoints: "AB",
  title: "같은 길이의 철사로 원둘레의 표시점 짝짓기",
  insight:
    "같은 현 길이가 허용하는 연결을 하나의 닫힌 순서로 나열하고, 남긴 표시점으로 전체 선택을 복원한다.",
  content: m`원둘레를 같은 간격으로 $15$칸으로 나누어 표시점을 찍었다. 표시점 $\mathrm{A}$에서 시계 방향으로 $4$칸 떨어진 표시점은 $\mathrm{B}$이다. 현 $\overline{\mathrm{AB}}$와 같은 길이의 곧은 철사로 표시점들을 연결한다. 한 표시점에는 철사 하나의 끝만 놓을 수 있고, 철사끼리 원 안에서 교차해도 된다. 가장 많이 놓을 수 있는 철사의 개수와 그만큼 놓는 서로 다른 방법의 수를 구하시오. 철사의 놓는 순서와 각 철사의 양 끝을 쓰는 순서만 다르면 같은 방법이다.`,
  expected: "철사는 최대 $7$개를 놓을 수 있고 그런 방법은 $15$가지이다.",
  steps: [
    m`같은 원에서 같은 길이의 현에 대응하는 짧은 호의 길이는 같다. 따라서 각 표시점에서 연결할 수 있는 점은 시계 방향 또는 반시계 방향으로 $4$칸 떨어진 두 표시점뿐이다.`,
    m`$\mathrm{A}$를 $0$번으로 하고 시계 방향으로 표시점에 $0$부터 $14$까지 번호를 붙인다. 시계 방향으로 $4$칸씩 옮기면 $0,4,8,12,1,5,9,13,2,6,10,14,3,7,11$을 지나 다시 $0$에 도착한다. 허용되는 철사는 이 닫힌 순서에서 이웃한 두 점을 잇는 것뿐이다.`,
    m`철사 하나에 서로 다른 표시점 두 개가 필요하므로 $15$개 점으로는 철사를 최대 $7$개까지 놓을 수 있다. 한 표시점을 제외한 뒤, 남은 닫힌 순서를 그 점에서 끊어 한 줄로 쓰면 $14$개 표시점이 이어진다. 앞부터 이웃한 두 점씩 묶으면 철사 $7$개를 놓을 수 있다.`,
    m`철사 $7$개를 놓는 모든 방법은 표시점 하나를 남긴다. 그 표시점을 정하면 남은 순서의 첫 점은 자기 다음 점에만 연결할 수 있다. 그 짝을 빼면 또 맨 앞에 놓인 점과 다음 점을 연결해야 하므로, 남은 점이 없을 때까지 짝이 하나씩 정해진다.`,
    m`남기는 점이 다르면 사용하는 점의 집합이 달라 다른 배치가 된다. 어느 표시점을 남겨도 철사 $7$개를 놓는 방법은 한 가지씩이므로 모두 $15$가지이다.`,
  ],
  methods: [
    mark(
      m`연결할 수 있는 표시점 간격이 $4$칸임을 설명하고, $0,4,8,12,1,5,9,13,2,6,10,14,3,7,11$이 한 바퀴의 허용 연결 순서임을 보인다.`,
      "같은 길이의 현이 만드는 짧은 호로부터 허용 간격을 찾는다.",
      "모든 점이 다시 처음으로 돌아오기 전에 한 번씩 나타남을 나머지나 배수를 이용해 설명한다.",
      "원둘레를 따라 원래 번호에서 바로 이웃한 두 점을 연결한다.",
    ),
    mark(
      "한 점을 남기면 나머지 짝이 하나씩 정해짐을 설명하고 최대 $7$개와 $15$가지를 구한다.",
      "최대 $7$개가 가능함을 보이거나 방법의 수를 센 근거를 부분적으로 제시한다.",
      "선택한 철사를 한 개씩 지우면서 남은 각 끝점의 유일한 짝을 찾아도 된다.",
      "같은 철사 배치를 놓는 순서를 바꾸어 여러 번 센다.",
    ),
  ],
  calculate(text) {
    const [count, step] = readNumbers(
      text,
      /\$(\d+)\$칸으로 나누어.*\$(\d+)\$칸 떨어진/u,
    );
    assert(count > 2 * step && step > 0);
    const next = Array.from(
      { length: count },
      (_, index) => (index + step) % count,
    );
    const order = [0];
    for (let i = next[0]; i !== 0; i = next[i]) order.push(i);
    assert(order.length === count);
    // Independently enumerate vertex-disjoint selections from the chords.
    const occupied = new Set<number>();
    let best = 0;
    let total = 0;
    function visit(index: number, selected: number) {
      if (index === next.length) {
        if (selected > best) {
          best = selected;
          total = 0;
        }
        if (selected === best) total++;
        return;
      }
      visit(index + 1, selected);
      const other = next[index];
      if (occupied.has(index) || occupied.has(other)) return;
      occupied.add(index);
      occupied.add(other);
      visit(index + 1, selected + 1);
      occupied.delete(index);
      occupied.delete(other);
    }
    visit(0, 0);
    return {
      answer: `철사는 최대 $${best}$개를 놓을 수 있고 그런 방법은 $${total}$가지이다.`,
      facts: [[order.join(",")], [`$${best}$개`, `$${total}$가지`]],
    };
  },
});

export const crossedDiagonalsParallelChords = m3({
  code: "m3-chords-parallel-crossed-diagonals-position",
  section,
  difficulty: "심화중",
  geometryPoints: "ABCDMNOX",
  title: "두 평행 현의 끝을 엇갈려 이은 교점의 위치",
  insight:
    "현의 수직이등분선과 엇갈려 그은 선분의 닮음을 이용해 새 교점이 중심에서 떨어진 쪽을 찾는다.",
  content: m`중심이 $\mathrm{O}$이고 반지름이 $13$인 원 위에 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서로 있다. 평행한 두 현 $\overline{\mathrm{AB}},\overline{\mathrm{CD}}$는 $\mathrm{O}$의 서로 반대쪽에 있고, $\overline{\mathrm{AB}}=10$, $\overline{\mathrm{CD}}=24$이다. $\overline{\mathrm{AC}}$와 $\overline{\mathrm{BD}}$의 교점을 $\mathrm{X}$라 할 때, $\mathrm{X}$는 중심에서 어느 현 쪽으로 얼마나 떨어져 있는지 설명하시오.`,
  expected: m`$\mathrm{X}$는 $\mathrm{O}$에서 현 $\overline{\mathrm{AB}}$ 쪽으로 $7$만큼 떨어져 있다.`,
  steps: [
    m`현 $\overline{\mathrm{AB}}$와 $\overline{\mathrm{CD}}$의 중점을 각각 $\mathrm{M},\mathrm{N}$이라 한다. 중심에서 내린 수선이 각각의 현을 이등분하므로 두 중점과 중심은 한 직선 위에 있다. 두 현이 이 직선에 대해 각각 대칭이어서 두 대각선은 서로의 대칭이고, 교점 $\mathrm{X}$도 직선 $\overleftrightarrow{\mathrm{MN}}$ 위에 있다.`,
    m`반지름과 반현을 이용하면 $\overline{\mathrm{OM}}=\sqrt{13^2-5^2}=12$, $\overline{\mathrm{ON}}=\sqrt{13^2-12^2}=5$이다. 두 현이 중심의 반대쪽에 있으므로 $\overline{\mathrm{MN}}=12+5=17$이다.`,
    m`삼각형 $\mathrm{AXB}$와 $\mathrm{CXD}$는 $\mathrm{X}$에서의 맞꼭지각이 같고 두 현의 평행 관계로 엇각이 같다. 따라서 두 삼각형은 닮았으며 닮음비는 두 밑변의 비인 $10:24=5:12$이다.`,
    m`각 삼각형에서 밑변에 내린 수선 길이는 $\overline{\mathrm{MX}},\overline{\mathrm{XN}}$이므로 $\overline{\mathrm{MX}}:\overline{\mathrm{XN}}=5:12$이다. 두 대각선의 교점은 사각형 내부에 있어 두 수선 길이의 합이 $17$이다. 따라서 $\overline{\mathrm{MX}}=5$, $\overline{\mathrm{XN}}=12$이다.`,
    m`$\overline{\mathrm{MX}}=5<\overline{\mathrm{MO}}=12$이므로 $\mathrm{X}$는 $\mathrm{M}$과 $\mathrm{O}$ 사이에 있으며 $\overline{\mathrm{OX}}=12-5=7$이다. 따라서 중심을 기준으로 짧은 현 $\overline{\mathrm{AB}}$ 쪽에 있다.`,
  ],
  methods: [
    mark(
      m`두 현의 중점과 중심 및 교점이 한 직선 위에 있음을 보이고 $\overline{\mathrm{OM}}=\sqrt{13^2-5^2}=12$, $\overline{\mathrm{ON}}=\sqrt{13^2-12^2}=5$를 구한다.`,
      "중심 거리 두 값을 구하거나 교점이 대칭축 위에 있는 이유를 밝힌다.",
      "평행한 현에 대한 대칭을 반쪽 자리의 직각삼각형 합동으로 설명한다.",
      "현의 길이 전체를 직각삼각형의 한 변으로 사용한다.",
    ),
    mark(
      m`$10:24=5:12$의 닮음비로 $\overline{\mathrm{MX}}=5$를 얻고 $12-5=7$ 및 현 $\overline{\mathrm{AB}}$ 쪽임을 설명한다.`,
      "닮음비를 구하거나 교점의 위치와 거리 중 하나만 올바르게 구한다.",
      "대각선 한쪽을 따라 찾은 닮음비를 두 현에 수직으로 옮겨도 된다.",
      "두 현이 평행하므로 두 대각선이 서로를 이등분한다고 본다.",
    ),
  ],
  calculate(text) {
    const [radius, short, long] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{CD\}\}=(\d+)/u,
    );
    // In coordinates perpendicular to the symmetry axis, each diagonal
    // traverses one short and one long half-chord before and after X.
    assert(0 < short && short < long && long < 2 * radius);
    const [a, b] = [short, long].map((length) =>
      Math.sqrt(radius ** 2 - (length / 2) ** 2),
    );
    const intersection = (long * a - short * b) / (short + long);
    const distanceFromShort = a - intersection;
    assert(
      intersection > 0 && distanceFromShort > 0 && distanceFromShort < a + b,
    );
    return {
      answer: m`$\mathrm{X}$는 $\mathrm{O}$에서 현 $\overline{\mathrm{AB}}$ 쪽으로 $${intersection}$만큼 떨어져 있다.`,
      facts: [
        [
          m`\overline{\mathrm{OM}}=\sqrt{${radius}^2-${short / 2}^2}=${a}`,
          m`\overline{\mathrm{ON}}=\sqrt{${radius}^2-${long / 2}^2}=${b}`,
        ],
        [
          m`\overline{\mathrm{MX}}=${distanceFromShort}`,
          `${a}-${distanceFromShort}=${intersection}`,
        ],
      ],
    };
  },
});

export const rectangleFrameChordLengths = m3({
  code: "m3-chords-rectangle-frame-corners-count",
  section,
  difficulty: "심화중",
  title: "직사각형 틀의 넓이에서 넷째 현과 원 위 꼭짓점 복원",
  insight:
    "같은 길이의 마주 보는 현으로 틀의 높이를 구하고, 나머지 현을 복원한 뒤 네 꼭짓점의 위치를 검사한다.",
  content: m`반지름이 $13$인 원에 네 직선을 그어 원의 중심을 내부에 포함하는 직사각형 모양의 틀을 만들었다. 틀의 위아래 변을 포함하는 두 직선은 원에서 각각 길이가 $24$인 현을 만들고, 왼쪽 변을 포함하는 직선이 만드는 현의 길이는 $10$이다. 직사각형 틀의 넓이가 $180$일 때 오른쪽 변을 포함하는 직선이 만드는 현의 길이와 원 위에 놓이는 직사각형 꼭짓점의 개수를 구하시오.`,
  expected: m`오른쪽 변의 직선이 만드는 현의 길이는 $2\sqrt{133}$이고, 원 위에 놓이는 꼭짓점은 $2$개이다.`,
  steps: [
    m`중심에서 위아래 두 직선에 내린 수선은 두 현을 이등분한다. 반현은 $12$이므로 각 수선의 길이는 $\sqrt{13^2-12^2}=5$이다. 중심이 직사각형 내부에 있으므로 위아래 두 직선의 거리는 $5+5=10$이다.`,
    m`직사각형의 넓이가 $180$이므로 좌우 두 직선의 거리는 $180\div10=18$이다. 왼쪽 직선이 만드는 반현은 $5$이므로 그 직선에서 중심까지의 거리는 $\sqrt{13^2-5^2}=12$이다.`,
    m`중심이 좌우 직선 사이에 있으므로 오른쪽 직선에서 중심까지의 거리는 $18-12=6$이다. 따라서 그 직선의 반현은 $\sqrt{13^2-6^2}=\sqrt{133}$이고 현 전체의 길이는 $2\sqrt{133}$이다.`,
    m`중심에서 왼쪽 두 꼭짓점까지의 거리의 제곱은 각각 $12^2+5^2=169$이다. 가로로 떨어진 거리와 세로로 떨어진 거리가 직각을 이루므로 피타고라스 정리를 적용할 수 있다. 거리가 반지름 $13$과 같아 왼쪽 두 꼭짓점은 원 위에 있다.`,
    m`오른쪽 두 꼭짓점까지의 거리의 제곱은 각각 $6^2+5^2=61<169$이므로 원 안에 있다. 따라서 주어진 네 직선을 이 위치에 그리면 조건을 만족하고, 원 위의 꼭짓점은 $2$개이다.`,
  ],
  methods: [
    mark(
      m`중심이 마주 보는 직선 사이에 있음을 이용해 높이 $5+5=10$, 너비 $180\div10=18$, 오른쪽 직선까지의 거리 $18-12=6$을 얻는다.`,
      "틀의 높이 또는 왼쪽 직선에서 중심까지의 거리를 올바르게 구한다.",
      "중심을 지나는 수직선 두 개에 네 직선까지의 거리를 표시하여도 된다.",
      "두 평행 현의 길이가 같아 직사각형의 높이도 현의 길이와 같다고 본다.",
    ),
    mark(
      m`오른쪽 현의 길이 $2\sqrt{133}$을 구하고, $12^2+5^2=169$ 및 $6^2+5^2=61$을 비교해 원 위 꼭짓점 두 개를 판정한다.`,
      "현 길이 또는 원 위 꼭짓점의 개수 중 하나를 근거와 함께 구한다.",
      "위아래 현의 끝을 좌우 직선까지의 거리와 비교하여 꼭짓점의 위치를 판단한다.",
      "틀의 모든 변이 현 위에 있으므로 네 꼭짓점도 모두 원 위라고 본다.",
    ),
  ],
  calculate(text) {
    const [radius, horizontal, left, area] = readNumbers(
      text,
      /반지름이 \$(\d+)\$.*각각 길이가 \$(\d+)\$.*길이는 \$(\d+)\$.*넓이가 \$(\d+)\$/u,
    );
    const altitude = Math.sqrt(radius ** 2 - horizontal ** 2 / 4);
    const far = Math.sqrt(radius ** 2 - left ** 2 / 4);
    const near = area / (2 * altitude) - far;
    assert(0 < near && near < radius);
    const sides = [-far, near];
    const radicand = radius ** 2 - near ** 2;
    // Independently test each corner against the two endpoints of its
    // vertical chord; a corner is on the circle iff its height matches.
    const vertices = sides.reduce(
      (sum, x) => sum + (radius ** 2 - x ** 2 === altitude ** 2 ? 2 : 0),
      0,
    );
    assert(vertices === 2);
    return {
      answer: m`오른쪽 변의 직선이 만드는 현의 길이는 $2\sqrt{${radicand}}$이고, 원 위에 놓이는 꼭짓점은 $${vertices}$개이다.`,
      facts: [
        [
          `${altitude}+${altitude}=${2 * altitude}`,
          m`${area}\div${2 * altitude}=${far + near}`,
          `${far + near}-${far}=${near}`,
        ],
        [
          m`2\sqrt{${radicand}}`,
          `${far}^2+${altitude}^2=${radius ** 2}`,
          `${near}^2+${altitude}^2=${near ** 2 + altitude ** 2}`,
        ],
      ],
    };
  },
});
