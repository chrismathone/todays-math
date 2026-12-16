import { point, roman, segment } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { line } from "../m3Cyclic/shared";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";
import { withPointMarkers } from "./pointMarkers";

const [A, B, E, P, Q, R, S] = "ABEPQRS".split("").map(point);
const [AD, BC] = ["AD", "BC"].map(segment);
const [AE, PR, QS] = ["AE", "PR", "QS"].map(line);
const [U, V] = ["U", "V"].map(point);

function print(p: number, q: number, r: number, s: number) {
  return `직육면체의 앞면 $${roman("ABCD")}$를 똑바로 본 그림이다. ${A}와 ${B}는 아래쪽 꼭짓점이고, ${E}는 ${A}에서 직육면체의 뒤쪽으로 난 모서리의 반대쪽 꼭짓점이다. 왼쪽 변 $${AD}$ 위의 점 ${P}, ${Q}의 높이는 차례로 $${p}$, $${q}$ 센티미터이고, 오른쪽 변 $${BC}$ 위의 점 ${R}, ${S}의 높이는 차례로 $${r}$, $${s}$ 센티미터이다. 평면 ${U}는 직선 $${PR}$의 각 점에서 직선 $${AE}$와 평행하게 그은 직선 전체가 이루는 평면이다. 평면 ${V}는 직선 $${QS}$에서 같은 방법으로 만든 평면이다. 두 평면의 위치 관계를 구하고, 만난다면 그 교선이 직육면체의 내부를 지나는지도 설명하시오.`;
}

function figure(p: number, q: number, r: number, s: number) {
  const spec = diagram(
    {
      A: [0, 20],
      B: [26, 20],
      C: [26, 0],
      D: [0, 0],
      P: [0, 20 - p],
      Q: [0, 20 - q],
      R: [26, 20 - r],
      S: [26, 20 - s],
    },
    { AB: ["A", "B"], BC: ["B", "C"], CD: ["C", "D"], DA: ["D", "A"] },
    { A: "SW", B: "SE", C: "NE", D: "NW", P: "W", Q: "W", R: "E", S: "E" },
    {},
  );
  return withPointMarkers(spec, "P", "Q", "R", "S");
}

type Seam = "parallel" | "inside" | "outside";
const result = (seam: Seam) =>
  ({
    parallel: "두 평면은 서로 평행하다.",
    inside: "두 평면은 한 직선에서 만나고, 그 교선은 직육면체의 내부를 지난다.",
    outside:
      "두 평면은 한 직선에서 만나고, 그 교선은 직육면체의 내부를 지나지 않는다.",
  })[seam];

const comparison = (seam: Seam, p: number, q: number, r: number, s: number) => {
  const left = p > q ? "위" : "아래";
  const right = r > s ? "위" : "아래";
  const change = `가로로 같은 폭을 지날 때 높이의 변화량은 직선 $${PR}$에서 $${r}-${p}=${r - p}$ 센티미터, 직선 $${QS}$에서 $${s}-${q}=${s - q}$ 센티미터이다.`;
  if (seam === "parallel")
    return `${change} 변화량이 같고 왼쪽 끝 높이가 달라 두 직선은 앞면의 평면에서 서로 평행하다.`;
  return `${change} 변화량이 달라 두 직선은 앞면의 평면에서 한 점에서 만난다. 직선 $${PR}$는 직선 $${QS}$보다 왼쪽에서 ${left}에 있고 오른쪽에서 ${right}에 있다. ${seam === "inside" ? "높이 순서가 양 끝에서 뒤바뀌므로 교점은 앞면의 직사각형 안에 있다." : "높이 순서가 양 끝에서 같으므로 두 선분은 앞면 안에서 만나지 않고 연장한 직선만 앞면의 직사각형 밖에서 만난다."}`;
};

function make(p: number, q: number, r: number, s: number) {
  const seam: Seam =
    r - p === s - q ? "parallel" : (p - q) * (r - s) < 0 ? "inside" : "outside";
  return {
    parameters: { p, q, r, s },
    branch: seam,
    content: print(p, q, r, s),
    figureSpec: figure(p, q, r, s),
    ...response(
      result(seam),
      "앞면을 끝없이 펼친 평면에서 각 절단 평면이 어디를 지나는지 먼저 살핀다.",
      mark(
        `평면 ${U}와 ${V} 위의 뒤쪽 방향 직선은 각각 앞면의 평면을 직선 $${PR}$와 $${QS}$ 위에서 한 번만 만난다. 따라서 공간에서의 공통점은 앞면의 평면에서 두 직선이 만나는 자리를 뒤쪽과 앞쪽 방향으로 이은 직선 위에 있다.`,
        "평면 하나가 앞면의 평면과 만나는 직선을 밝혔다.",
        "각 평면을 도면의 선을 깊이 방향으로 밀어 만든 것으로 설명해도 된다.",
        "두 평면의 교선이 꼭 앞면 위에 놓인다고 보았다.",
      ),
      mark(
        comparison(seam, p, q, r, s),
        "양 끝 높이의 변화량이나 양쪽 끝의 높이 순서를 올바르게 비교했다.",
        "두 선분을 앞면의 평면에서 연장해 방향과 교점 위치를 구별해도 된다.",
        "앞면 안에서 두 선분이 만나지 않는 것만 보고 두 평면이 평행하다고 판단했다.",
      ),
      "교선의 깊이 방향은 직육면체의 앞뒤 방향이므로, 교선이 내부를 지나려면 앞면 쪽 교점이 직사각형의 내부에 있어야 한다.",
      mark(
        seam === "parallel"
          ? `앞면의 평면에서 공통점이 없으므로 뒤쪽과 앞쪽으로 연장한 평면에도 공통점이 생기지 않는다. ${result(seam)}`
          : `교선은 앞면 쪽의 교점을 지나며 직선 $${AE}$와 평행하다. 그 교점은 앞면의 직사각형 ${seam === "inside" ? "안" : "밖"}에 있다. ${result(seam)}`,
        "앞면 쪽 교점의 위치로 직육면체의 안을 지나는지 판단했다.",
        "앞면과 평행한 모든 단면에서 같은 앞면 높이와 가로 위치가 유지됨을 이용해도 된다.",
        "앞면을 연장한 평면에서 만나는 모든 교점이 직육면체 안으로 들어온다고 보았다.",
      ),
    ),
  };
}

export const extrudedSections = illustrated({
  id: "reasoning-m1-lower-extruded-sections",
  grade: "중1",
  section: "공간에서 평면의 위치 관계",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "앞면의 자취로 두 절단 평면의 교선 판정",
  insight:
    "앞면에서 두 직선의 방향과 교점 위치를 따로 살펴 평행과 바깥 교차를 구별하고 교선의 깊이 방향을 결정한다.",
  geometryPoints: "ABCDEPQRSUV",
  prerequisites: ["m1-05-03-c2", "m1-05-03-c3"],
  cases: [
    make(3, 13, 15, 5),
    make(3, 10, 8, 16),
    make(4, 11, 9, 16),
    make(14, 5, 5, 14),
    make(15, 7, 16, 4),
    make(15, 8, 12, 5),
    make(5, 14, 16, 9),
    make(12, 3, 15, 8),
  ],
  inspect(content) {
    const [p, q, r, s] = readGivens(content, print);
    const run = r - p - (s - q);
    const t = (q - p) / run;
    const seam = run === 0 ? "parallel" : t > 0 && t < 1 ? "inside" : "outside";
    return {
      figure: figure(p, q, r, s),
      ...proof(
        result(seam),
        [`$${PR}$`, `$${QS}$`],
        [`$${r}-${p}=${r - p}$`, `$${s}-${q}=${s - q}$`],
        seam === "parallel" ? "공통점이 없으므로" : `직선 $${AE}$와 평행하다`,
      ),
    };
  },
});
