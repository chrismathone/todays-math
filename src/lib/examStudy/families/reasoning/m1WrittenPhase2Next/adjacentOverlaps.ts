import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

const point = (name: string) => `\\mathrm{${name}}`;
const angle = (name: string) => `\\angle ${point(name)}`;
const deg = (n: number) => `${n}^\\circ`;
const signed = (n: number) => (n < 0 ? `(${n})` : String(n));
const middleAngles = (b: number, c: number) => `$(${deg(b)},${deg(c)})$`;
const overlap = (b: boolean, c: boolean) =>
  b && c
    ? "두 쌍 모두 내부가 겹친다"
    : b
      ? "왼쪽과 가운데만 내부가 겹친다"
      : c
        ? "가운데와 오른쪽만 내부가 겹친다"
        : "두 쌍 모두 내부가 겹치지 않는다";
const result = (b: number, c: number, lb: number, rc: number) =>
  `${middleAngles(b, c)}. ${overlap(lb + b > 180, rc + c > 180)}.`;

function make(
  lb: number,
  rc: number,
  p: number,
  r: number,
  g: number,
  h: number,
): ReasoningCase {
  const a = 180 - lb - p;
  const d = 180 - rc - r;
  const b = 180 - lb - g;
  const c = 180 - rc - h;
  const q = 180 - b - c;
  const u = Math.abs(g);
  const v = Math.abs(h);
  const total = a + p + q + r + d - 180;
  const pairs = [
    [u, v],
    [u, -v],
    [-u, v],
    [-u, -v],
  ];
  const sums = pairs.map(([x, y]) => `$${x}+${signed(y)}=${x + y}$`).join(", ");
  const answer = result(b, c, lb, rc);
  return {
    parameters: { a, d, p, q, r, u, v },
    branch: overlap(g < 0, h < 0),
    content: `한 직선 위에 네 점 $${point("A")},${point("B")},${point("C")},${point("D")}$가 이 순서로 놓여 있다. 이 직선의 같은 쪽에 세 점 $${point("P")},${point("Q")},${point("R")}$를 잡아 왼쪽 삼각형 $${point("ABP")}$, 가운데 삼각형 $${point("BCQ")}$, 오른쪽 삼각형 $${point("CDR")}$를 만들었다. 세 꼭짓점의 각은 $${angle("APB")}=${deg(p)}$, $${angle("BQC")}=${deg(q)}$, $${angle("CRD")}=${deg(r)}$이다. 양 끝에서 $${angle("BAP")}=${deg(a)}$, $${angle("CDR")}=${deg(d)}$이고, 안쪽에서 $${angle("PBQ")}=${deg(u)}$, $${angle("QCR")}=${deg(v)}$이다.\n\n가운데 삼각형에서 $${angle("CBQ")}$와 $${angle("BCQ")}$의 크기를 이 순서로 구하시오. 왼쪽과 가운데, 가운데와 오른쪽의 두 쌍 중 내부가 겹치는 쌍이 있는지도 밝히고 이유를 설명하시오.`,
    answer,
    steps: [
      `각의 크기를 도 단위로 쓴다. 왼쪽 삼각형의 $${angle("ABP")}$는 $180-${p}-${a}=${lb}$이고, 오른쪽 삼각형의 $${angle("DCR")}$는 $180-${r}-${d}=${rc}$이다. 가운데 삼각형의 두 밑각을 차례로 $x,y$라 하면 $x+y=180-${q}=${b + c}$이다.`,
      `점 $${point("B")}$와 점 $${point("C")}$에서 두 삼각형이 차지하는 각을 각각 평각과 비교한다. 두 밑각을 더하고 평각에서 뺀 수를 차례로 $g=180-(${lb}+x)$, $h=180-(${rc}+y)$라 한다. 두 반직선 사이에 틈이 있으면 이 수는 양수이고, 반직선의 방향이 뒤바뀌어 두 각이 겹치면 음수이다. 따라서 $g$는 $${u}$ 또는 $-${u}$이고, $h$는 $${v}$ 또는 $-${v}$이다.`,
      `두 수의 합은 $g+h=360-(${lb}+${rc})-(x+y)=360-(${lb}+${rc})-${b + c}=${total}$이다. 가능한 네 합은 ${sums}이다. 이 중 $${total}$이 되는 짝은 $${tuples([[g, h]]).slice(1, -1)}$뿐이다. 따라서 $x=180-${lb}-${signed(g)}=${b}$, $y=180-${rc}-${signed(h)}=${c}$이다.`,
      `세 삼각형에서 각 밑변 양 끝의 두 각은 모두 양수이고 그 합은 각각 $${a + lb}$, $${b + c}$, $${rc + d}$이다. 이 합은 각각 $180$보다 작으므로 양 끝에서 각만큼 같은 쪽으로 반직선을 그으면 두 반직선이 만나 꼭짓점이 생긴다. 두 각 $${angle("PBQ")}$와 $${angle("QCR")}$도 각각 $|g|$, $|h|$이므로 주어진 크기와 일치한다.`,
      `두 삼각형이 공유하는 밑변 위의 점에서 보면, 각 삼각형의 내부는 자기 밑변 방향과 꼭짓점 방향 사이에 놓인다. 두 방향 사이에 양의 틈이 있으면 두 삼각형의 내부는 만나지 않는다. 밑각이 겹치는 방향이 있으면 그 방향으로 공유점에서 조금만 나아간 점은 두 삼각형의 내부에 있다. 여기서는 두 차가 각각 $${g}$, $${h}$이므로 ${overlap(g < 0, h < 0)}. 가운데 삼각형의 두 각은 ${middleAngles(b, c)}이다.`,
    ],
    methods: [
      mark(
        `세 삼각형의 내각의 합에서 바깥 두 밑각 $${lb},${rc}$와 가운데 두 밑각의 합 $${b + c}$를 구했다.`,
        "바깥쪽 두 삼각형의 밑각 가운데 하나를 바르게 구했다.",
        "바깥쪽 밑점에서 이웃하지 않는 두 내각을 더해 외각을 구한 다음 평각에서 뺐다.",
        "가운데 삼각형의 두 밑각을 각각 꼭짓점의 각과 같다고 보았다.",
      ),
      mark(
        `평각과 밑각의 합의 차를 두 곳에서 나타내어 가능한 차가 각각 $\\pm ${u}$, $\\pm ${v}$임을 보였다.`,
        "한 곳에서 틈과 겹침의 두 경우를 모두 고려했다.",
        "밑변 위에서 같은 방향을 기준으로 두 반직선의 방향각을 적고 그 차의 절댓값을 썼다.",
        "두 삼각형의 각 사이에는 반드시 틈이 있다고 보았다.",
      ),
      mark(
        `두 차의 합이 $${total}$임을 얻은 뒤 네 부호 조합을 비교하여 $g=${g}$, $h=${h}$를 찾고 밑각을 계산했다.`,
        "두 차의 합을 바르게 구했거나 부호 조합 하나에서 두 밑각을 바르게 구했다.",
        "두 교점에서 가능한 가운데 밑각을 각각 두 가지로 구한 후 두 각의 합이 맞는 짝을 골랐다.",
        "방향의 부호를 두 곳에 똑같이 붙여 한 곳만 겹치는 경우를 빼었다.",
      ),
      mark(
        `두 밑각이 만드는 방향의 범위에서 ${overlap(g < 0, h < 0)}는 결론을 얻고 내부가 겹치는 조건을 설명했다.`,
        "어느 한 쌍의 겹침 여부를 두 각의 관계로 바르게 설명했다.",
        "각 꼭짓점 방향의 순서를 밑변을 기준으로 그려 공유점 가까이에서 두 삼각형이 같은 방향을 포함하는지 확인했다.",
        "두 삼각형이 한 꼭짓점을 공유하므로 언제나 내부가 겹친다고 보았다.",
      ),
    ],
  };
}

export const adjacentOverlaps = advanced({
  id: "reasoning-m1-phase2-adjacent-overlaps",
  section: "삼각형의 내각과 외각",
  geometryPoints: "ABCDPQR",
  directSelectionOnly: true,
  prerequisites: ["e4-1-2-4-c2", "m1-05-02-c2"],
  title: "나란한 밑변 위 세 삼각형의 겹침",
  insight:
    "각각의 접점에서 기록한 각은 두 밑각이 평각을 넘거나 모자라는 양이다. 세 삼각형의 내각을 이용해 그 두 차의 부호를 결정하고 내부가 겹치는지 판별한다.",
  cases: [110, 114].flatMap((lb) =>
    [102, 107].flatMap((rc) =>
      [
        [8, 13],
        [12, 17],
      ].flatMap(([u, v]) =>
        [
          [31, 37],
          [34, 32],
        ].flatMap(([p, r]) =>
          [u, -u].flatMap((g) => [v, -v].map((h) => make(lb, rc, p, r, g, h))),
        ),
      ),
    ),
  ),
  solve(content, figure) {
    const [p, q, r, a, d, u, v] = read(
      content,
      figure,
      /^한 직선 위에 [^\n]+? \$\\angle \\mathrm\{APB\}=(\d+)\^\\circ\$, \$\\angle \\mathrm\{BQC\}=(\d+)\^\\circ\$, \$\\angle \\mathrm\{CRD\}=(\d+)\^\\circ\$이다\. 양 끝에서 \$\\angle \\mathrm\{BAP\}=(\d+)\^\\circ\$, \$\\angle \\mathrm\{CDR\}=(\d+)\^\\circ\$이고, 안쪽에서 \$\\angle \\mathrm\{PBQ\}=(\d+)\^\\circ\$, \$\\angle \\mathrm\{QCR\}=(\d+)\^\\circ\$이다\.\n\n[^\n]+$/,
    ).map(Number);
    // Enumerate the middle triangle and compare the two bearings at each base point.
    const hits: number[] = [];
    for (let b = 1; b < 180 - q; b++) {
      const c = 180 - q - b;
      if (Math.abs(a + p - b) === u && Math.abs(d + r - c) === v) hits.push(b);
    }
    if (hits.length !== 1)
      throw Error("가운데 삼각형의 두 각을 하나로 정할 수 없습니다.");
    const [b] = hits;
    return result(b, 180 - q - b, 180 - a - p, 180 - d - r);
  },
});
