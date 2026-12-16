import { point, segment } from "../challenge/notation";
import { written } from "../foundations/shared";
import { mark, only, proof, range, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";

const [A, B, C, D] = ["A", "B", "C", "D"].map(point);
const [AB, AC, AD, BC, BD, CD] = ["AB", "AC", "AD", "BC", "BD", "CD"].map(
  segment,
);

function print(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
) {
  return `한 직선 위에 점 ${A}, ${B}, ${C}, ${D}가 왼쪽부터 이 순서로 놓여 있고, 선분 $${AB}$는 선분 $${CD}$보다 짧다. 두 점을 골라 잰 여섯 거리의 기록을 작은 값부터 놓으면 $${a}$, $${b}$, $${c}$, $${d}$, $${e}$, $${f}$ 센티미터이다. 어떤 두 점을 재었는지는 기록하지 않았고, 같은 값도 잰 횟수만큼 적었다. 이 기록으로 선분 $${AB}$, $${BC}$, $${CD}$의 길이를 각각 구하시오.`;
}

const distances = (x: number, y: number, z: number) =>
  [x, y, z, x + y, y + z, x + y + z].sort((a, b) => a - b);
const result = (x: number, y: number, z: number) =>
  `$${AB}=${x}$ 센티미터, $${BC}=${y}$ 센티미터, $${CD}=${z}$ 센티미터이다.`;

function make(x: number, y: number, z: number) {
  const values = distances(x, y, z);
  const total = x + y + z;
  const next = y + z;
  const [u, v] = [x + y, z].sort((a, b) => a - b);
  const answer = result(x, y, z);
  const sum = `$${u}+${v}=${total}$`;
  return {
    parameters: { values },
    branch:
      x + y < z
        ? "작은 후보가 왼쪽 끝까지의 거리"
        : "큰 후보가 왼쪽 끝까지의 거리",
    content: print(
      values[0],
      values[1],
      values[2],
      values[3],
      values[4],
      values[5],
    ),
    ...response(
      answer,
      `양 끝점 ${A}와 ${D} 사이의 거리가 가장 길어 $${AD}=${total}$이다.`,
      mark(
        `두 번째로 긴 거리는 $${AC}$와 $${BD}$ 중 큰 값이다. $${AD}$에서 $${AB}$를 빼면 $${BD}$이고 $${CD}$를 빼면 $${AC}$이다. $${AB}$가 더 짧으므로 $${BD}=${next}$이고 $${AB}=${total}-${next}=${x}$이다.`,
        "가장 긴 거리가 양 끝점 사이의 거리임을 밝혔다.",
        "두 번째로 긴 거리에서 빠진 양 끝 조각 중 어느 것이 짧은지 비교해도 된다.",
        "두 번째로 긴 거리를 짧은 끝 조각으로 보았다.",
      ),
      mark(
        `이미 쓴 세 기록을 한 번씩 지운다. 남은 $${AC}$, $${BC}$, $${CD}$ 중에서 $${AC}$와 $${CD}$의 합은 $${AD}$이다. 남은 세 기록에서 이 합을 만드는 값의 짝은 ${sum}뿐이어서 $${BC}=${y}$이다.`,
        `남은 두 거리를 더해 $${AD}$가 되어야 함을 밝혔다.`,
        `남은 값에서 $${AD}$까지 모자라는 거리가 있는 값을 찾는다.`,
        "이미 사용한 기록을 남은 값으로 다시 사용했다.",
      ),
      `점 ${B}가 ${A}와 ${C} 사이에 있어 $${AC}=${AB}+${BC}$이다. 이 식으로 합을 이루는 두 거리 중 어느 것이 $${AC}$인지 구별할 수 있다.`,
      mark(
        `$${AC}=${x}+${y}=${x + y}$이므로 남은 값 $${z}$가 $${CD}$이다. 세 조각으로 되짚은 거리를 정렬하면 ${values.map((n) => `$${n}$`).join(", ")}으로 주어진 기록과 일치한다. ${answer}`,
        `$${AB}$와 $${BC}$를 더해 $${AC}$를 찾았다.`,
        "모든 인접 거리 후보를 놓고 여섯 거리와 대조해도 된다.",
        "합을 이루는 두 값 중 큰 값을 항상 왼쪽 거리로 정했다.",
      ),
    ),
  };
}

export const distanceBag = written({
  id: "reasoning-m1-lower-distance-bag",
  grade: "중1",
  section: "점, 선, 면",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "이름을 잃은 여섯 거리 기록 복원",
  insight:
    "가장 긴 두 기록으로 한쪽 조각을 알아낸 뒤, 남은 기록 중 전체 길이를 이루는 짝을 찾고 가운데 거리를 복원한다.",
  geometryPoints: "ABCD",
  prerequisites: ["m1-05-01-c5"],
  cases: [
    make(2, 3, 8),
    make(2, 6, 3),
    make(3, 2, 9),
    make(4, 7, 6),
    make(2, 5, 9),
    make(3, 8, 4),
    make(3, 4, 10),
    make(4, 5, 5),
  ],
  inspect(content) {
    const values = readGivens(content, print);
    const total = values[5];
    const [x, y, z] = only(
      range(1, total - 2).flatMap((x) =>
        range(1, total - x - 1).flatMap((y) => {
          const z = total - x - y;
          return x < z && distances(x, y, z).every((n, i) => n === values[i])
            ? [[x, y, z]]
            : [];
        }),
      ),
    );
    const [u, v] = [x + y, z].sort((a, b) => a - b);
    return proof(
      result(x, y, z),
      [`$${BD}=${y + z}$`, `$${AB}=${total}-${y + z}=${x}$`],
      [`$${u}+${v}=${total}$`, `$${BC}=${y}$`],
      [`$${AC}=${x}+${y}=${x + y}$`, `$${z}$`],
    );
  },
});
