import { cm } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";
import { readPrompt } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Fold = [diameter: number, offset: number, thirds: boolean];
// All sheet lengths other than the diameter are stored in hundredths of a cm.
const folds: Fold[] = [
  [6, 180, true],
  [9, 550, true],
  [12, 400, true],
  [15, 930, true],
  [18, 1130, true],
  [21, 740, true],
  [6, 300, false],
  [12, 160, false],
  [18, 620, false],
  [24, 1150, false],
  [30, 1090, false],
  [36, 1940, false],
];
const measure = (hundredths: number) => cm(hundredths / 100);
const lengths = (items: number[]) => items.map(measure).join(", ");
function widths(parts: number[], seam: number) {
  return `가로 길이는 ${lengths(parts.slice().sort((a, b) => a - b))}이고 처음 이은 선이 있는 조각은 ${measure(seam)}`;
}

function creaseCase([diameter, offset, thirds]: Fold): ReasoningCase {
  const circumference = diameter * 314;
  const panel = circumference / (thirds ? 3 : 4),
    tail = panel - offset;
  const first = thirds ? tail : offset,
    last = offset;
  const near = 2 * offset,
    far = 2 * tail;
  const seam = first + last;
  const parts = thirds ? [near, far, seam] : [far, near, far, seam];
  const answer = widths(parts, seam);
  const order = [...new Set(parts)].sort((a, b) => a - b).map(measure);
  const overlap = thirds
    ? "가로를 삼등분하여 양쪽을 가운데로 접어 포갰다"
    : "오른쪽 반을 왼쪽 반에 포개고 다시 오른쪽 반을 왼쪽 반에 포갰다";
  const marks = thirds
    ? [
        `왼쪽 부분을 펴면 좌우가 뒤바뀐다. 가운데 부분은 그대로이고 오른쪽 부분도 펴면 좌우가 뒤바뀐다. 따라서 각 부분의 왼쪽 끝에서 자국까지는 차례로 ${lengths([tail, offset, tail])}이다.`,
        `첫 자국과 둘째 자국 사이에는 첫 부분의 오른쪽 ${measure(offset)}와 가운데 부분의 왼쪽 ${measure(offset)}가 이어져 ${cm(`${offset / 100}+${offset / 100}=${near / 100}`)}가 된다. 둘째와 셋째 자국 사이는 가운데 부분의 오른쪽과 끝 부분의 왼쪽이 이어져 ${cm(`${tail / 100}+${tail / 100}=${far / 100}`)}이다.`,
      ]
    : [
        `나중에 접은 것을 먼저 펴면 두 자국은 그 두 부분이 맞닿은 선에서 같은 거리만큼 떨어져 있다. 처음 접은 것도 펴면 이 두 부분이 오른쪽에 좌우가 바뀌어 한 번 더 나타난다. 각 부분의 왼쪽 끝에서 자국까지는 차례로 ${lengths([offset, tail, offset, tail])}이다.`,
        `첫 자국과 둘째 자국 사이에는 접었을 때 오른쪽에 있던 길이가 두 번 들어가 ${cm(`${tail / 100}+${tail / 100}=${far / 100}`)}가 된다. 둘째와 셋째 자국 사이는 왼쪽 길이가 두 번 들어가 ${cm(`${offset / 100}+${offset / 100}=${near / 100}`)}이고 셋째와 넷째 자국 사이는 다시 ${cm(`${tail / 100}+${tail / 100}=${far / 100}`)}이다.`,
      ];
  const sum = thirds
    ? cm(
        `${near / 100}+${far / 100}+${seam / 100}=${(near + far) / 100}+${seam / 100}=${circumference / 100}`,
      )
    : cm(
        `${far / 100}+${near / 100}+${far / 100}+${seam / 100}=${(far + near) / 100}+${(far + seam) / 100}=${circumference / 100}`,
      );
  return printed({
    parameters: { diameter, offset: offset / 100, thirds },
    branch: thirds
      ? "양끝의 서로 다른 부분이 이어짐"
      : "양끝의 같은 길이가 이어짐",
    content: `밑면 지름이 ${cm(diameter)}인 원기둥의 옆면을 높이 방향으로 잘라 세로가 높이 방향이 되게 펼쳤다. ${overlap}. 접은 종이의 왼쪽 끝에서 ${measure(offset)} 떨어진 곳에 모든 겹을 지나는 세로 자국을 냈다.\n\n다시 펴서 처음 자른 두 변을 원래대로 잇고 자국만 따라 잘랐다. 조각을 펼친 가로 길이를 짧은 순서로 모두 쓰고 처음 이은 선이 있는 조각의 가로 길이를 설명하시오. 원주율은 $3.14$로 계산하시오.`,
    answer,
    steps: [
      `높이 방향이 세로이므로 옆면의 가로는 밑면을 한 바퀴 감싸는 길이이다. 펼친 가로 길이는 지름에 원주율을 곱한 ${cm(`${diameter}\\times3.14=${circumference / 100}`)}이다.`,
      thirds
        ? `가로를 똑같이 세 부분으로 나누었으므로 접은 종이의 가로는 ${cm(`${circumference / 100}\\div3=${panel / 100}`)}이다.`
        : `한 번 접으면 ${cm(`${circumference / 100}\\div2=${circumference / 200}`)}, 다시 접으면 ${cm(`${circumference / 200}\\div2=${panel / 100}`)}이다. 같은 너비의 네 부분이 포개져 있다.`,
      `접은 종이에서 자국 왼쪽은 ${measure(offset)}, 오른쪽은 ${cm(`${panel / 100}-${offset / 100}=${tail / 100}`)}이다. 양쪽 길이가 모두 남으므로 자국은 접은 선에 걸리지 않고 각 부분 안에 하나씩 생긴다.`,
      ...marks,
      `맨 왼쪽에 남은 ${measure(first)}와 맨 오른쪽에 남은 ${measure(last)}는 처음 자른 두 변을 이으면 한 조각이다. 이은 선에서는 자르지 않았으므로 이 조각의 가로 길이는 ${cm(`${first / 100}+${last / 100}=${seam / 100}`)}이다.`,
      thirds
        ? `세 길이를 비교하면 ${order[0]}가 가장 짧고 ${order[2]}가 가장 길다. 양 끝을 이은 ${order[1]}는 그 사이의 길이이다.`
        : `${measure(near)}인 조각은 이은 선이 있는 것까지 두 개이고 ${measure(far)}인 조각도 두 개이다. ${order[0]}가 ${order[1]}보다 짧으므로 같은 길이를 각각 두 번씩 쓴다.`,
      `이웃한 자국 사이와 양 끝을 이은 곳을 모두 세면 $${parts.length - 1}+1=${parts.length}$조각이다. 가로 길이의 합은 ${sum}로 원래 밑면의 둘레와 같다. 따라서 ${answer}이다.`,
    ],
    methods: [
      {
        full: `밑면 지름 ${cm(diameter)}에서 옆면의 가로 ${measure(circumference)}를 찾고 포개진 한 부분의 너비 ${measure(panel)}를 구한다.`,
        partial: `옆면에서 밑면과 만나는 변이 ${measure(circumference)}임을 구한다.`,
        alternative: `밑면의 둘레를 접힌 부분 수만큼 같은 길이로 나누어 ${measure(panel)}씩 표시하고 다시 이어 한 바퀴와 비교한다.`,
        error: `옆면의 가로를 밑면 지름 ${cm(diameter)}로 놓고 나눈다.`,
      },
      {
        full: `접은 상태의 왼쪽 ${measure(offset)}와 오른쪽 ${measure(tail)}가 펴면서 뒤바뀌는 부분을 찾아 자국 사이 길이를 구한다.`,
        partial: `접은 종이의 오른쪽 끝에서 자국까지 ${measure(tail)}가 남음을 구한다.`,
        alternative: `전체 띠를 ${measure(panel)}씩 나누어 접은 선 양옆의 자국까지 거리가 같도록 ${measure(offset)}와 ${measure(tail)}를 표시한 뒤 이어진 부분을 잰다.`,
        error: `모든 부분의 왼쪽에서 ${measure(offset)}에 같은 방향으로 자국을 표시한다.`,
      },
      {
        full: `양 끝의 ${measure(first)}와 ${measure(last)}를 이어 ${measure(seam)}가 됨을 보이고 $${parts.length}$조각의 길이를 짧은 순서로 정리한다.`,
        partial: `다시 이은 자리에 걸친 두 부분이 한 조각이 된다고 설명한다.`,
        alternative: `밑면의 둘레 ${measure(circumference)}에서 이웃한 자국 사이 ${lengths(parts.slice(0, -1))}를 차례로 빼서 이은 곳의 너비를 확인한다.`,
        error: `처음 이은 곳도 다시 잘라 ${measure(first)}와 ${measure(last)}를 별개로 센다.`,
      },
    ],
  });
}

export const crease: ReasoningFamily = {
  id: "reasoning-g6-spatial-crease",
  grade: "초6",
  difficulty: "심화중",
  section: "2-6-2 원기둥의 전개도 알아보기",
  title: "옆면에 낸 세로 자국",
  insight:
    "밑면의 둘레로 펼친 옆면의 너비를 정한 다음 펴면서 달라지는 좌우와 다시 말 때 한 조각이 되는 두 끝을 함께 추적해야 한다.",
  cases: folds.map(creaseCase),
  solve(content, figure) {
    const [diameter, fold, distance] = readPrompt(
      content,
      /^밑면 지름이 \$([1-9]\d?)\\,\\mathrm\{cm\}\$인 원기둥의 옆면을 높이 방향으로 잘라 세로가 높이 방향이 되게 펼쳤다\. (가로를 삼등분하여 양쪽을 가운데로 접어 포갰다|오른쪽 반을 왼쪽 반에 포개고 다시 오른쪽 반을 왼쪽 반에 포갰다)\. 접은 종이의 왼쪽 끝에서 \$((?:0|[1-9]\d?)(?:\.\d{1,2})?)\\,\\mathrm\{cm\}\$ 떨어진 곳에 모든 겹을 지나는 세로 자국을 냈다\.\n\n다시 펴서 처음 자른 두 변을 원래대로 잇고 자국만 따라 잘랐다\. 조각을 펼친 가로 길이를 짧은 순서로 모두 쓰고 처음 이은 선이 있는 조각의 가로 길이를 설명하시오\. 원주율은 \$3\.14\$로 계산하시오\.$/,
      figure,
    );
    // Mirror absolute mark positions across the folds in reverse order.
    const entire = +diameter * 314,
      t = Math.round(+distance * 100);
    const triple = fold.startsWith("가로");
    if (t === 0 || t * (triple ? 3 : 4) >= entire)
      throw Error("접은 종이 안에 자국을 내야 합니다.");
    let marks: number[];
    if (triple) {
      if (entire % 3 !== 0) throw Error("삼등분한 길이를 확인하세요.");
      const first = entire / 3,
        second = entire - first,
        original = first + t;
      marks = [2 * first - original, original, 2 * second - original];
    } else {
      marks = [t];
      for (const edge of [entire / 4, entire / 2])
        marks = marks.concat(marks.map((m) => 2 * edge - m).reverse());
    }
    const parts = marks.slice(1).map((x, i) => x - marks[i]);
    const seam = entire - marks[marks.length - 1] + marks[0];
    return widths([...parts, seam], seam);
  },
};
