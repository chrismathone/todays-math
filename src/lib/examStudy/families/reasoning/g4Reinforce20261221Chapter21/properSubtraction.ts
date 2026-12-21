import {
  add,
  f,
  family,
  judged,
  line,
  list,
  n,
  range,
  requireCondition,
  slots,
  sub,
} from "./shared";

const d = 20;
const part = slots(d);
const compare = "e3-2-4-6-c1";
const unit = "e3-2-4-1-c2";

export const properSubtraction = [
  family({
    key: "equal-deductions-preserve-gap",
    lesson: 2,
    difficulty: "심화하",
    title: "양쪽에서 같은 길이를 잘라도 남는 차",
    insight:
      "두 원래 길이를 짝지으면 공통으로 덜어 낸 조각은 남은 차에서 사라지고 처음의 긴 쪽과 차가 보존된다.",
    prerequisites: [compare, unit],
    prompt: `은색 끈은 ${part} m, 금색 끈은 ${part} m이다. 두 끈 끝에서 각각 같은 길이인 ${part} m를 잘라 버렸다. 자른 뒤 두 끈의 길이를 각각 구하고, 어느 끈이 얼마나 더 긴지 처음 길이의 차와 관련지어 설명하시오.`,
    editions: [
      [17, 12, 7],
      [9, 18, 5],
      [15, 8, 6],
      [12, 16, 9],
    ],
    work([silver, gold, cut]) {
      const a = silver - cut,
        b = gold - cut;
      const greater = a > b ? "은색" : "금색";
      const high = Math.max(silver, gold),
        low = Math.min(silver, gold);
      return judged(
        `은색 ${f(a, d)} m, 금색 ${f(b, d)} m, ${greater} 끈이 ${f(high - low, d)} m 더 긺`,
        line(
          `은색 끈에서 ${n(cut)}조각을 덜면 ${sub(silver, cut, d)} m가 남는다. 잘라도 한 조각의 크기는 그대로이다.`,
          "은색 끈의 처음 조각 수와 덜어 낸 조각 수를 읽는다.",
          "은색 끈의 조각에서 잘린 조각 수만큼 지운다.",
          "빼면서 분모도 줄인다.",
        ),
        line(
          `금색 끈도 같은 수를 빼므로 ${sub(gold, cut, d)} m가 남는다. 두 남은 길이 중 ${greater} 끈의 조각 수가 더 크다.`,
          "금색 끈의 남은 조각 수를 구하나 더 긴 쪽을 밝히지 못한다.",
          "남은 금색과 은색의 조각을 하나씩 나란히 짝짓는다.",
          "처음 긴 쪽에서 더 많이 잘랐다고 본다.",
        ),
        line(
          `처음에 긴 끈과 짧은 끈의 차는 ${sub(high, low, d)} m이다. 양쪽에서 똑같이 ${n(cut)}조각씩 없애면 두 끈에서 서로 짝지을 수 있는 부분만 줄어든다. 남은 조각의 차도 ${sub(Math.max(a, b), Math.min(a, b), d)} m이므로 길이의 차는 그대로이다.`,
          "남은 두 길이의 차는 구하나 같은 차가 남는 이유를 밝히지 못한다.",
          "처음부터 남던 조각을 빼지 않는 자리에 몰아 놓아도 같은 수가 남음을 보인다.",
          "처음 길이의 차에서 자른 양을 또 뺀다.",
        ),
      );
    },
  }),
  family({
    key: "usable-space-after-margins",
    lesson: 2,
    difficulty: "심화하",
    title: "양 끝을 비워 두고 넣는 가장 긴 이름표",
    insight:
      "양 끝의 여백이 각각 사용할 수 있는 폭에서 빠진다는 점을 이용해 유효 길이를 정하고, 경계에 가장 가까운 이름표를 고른다.",
    prerequisites: [compare, unit],
    prompt: `폭이 ${part} m인 표지판의 왼쪽 ${part} m와 오른쪽 ${part} m는 비워 둔다. 가운데에 ${part} m, ${part} m, ${part} m인 이름표 중 하나를 가로로 붙인다. 이름표가 여백에 걸치지 않아야 한다. 붙일 수 있는 가장 긴 이름표와 붙인 뒤에도 가운데에서 남는 폭을 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [18, 3, 4, 8, 10, 12],
      [19, 5, 2, 9, 12, 14],
      [15, 2, 3, 6, 8, 13],
      [17, 6, 2, 9, 10, 12],
    ],
    work([width, left, right, a, b, c]) {
      const first = width - left;
      const usable = first - right;
      const candidates = [a, b, c];
      const best = Math.max(...candidates.filter((v) => v <= usable));
      const rest = usable - best;
      const amount = rest ? f(rest, d) : n(0);
      return judged(
        `${f(best, d)} m, ${amount} m`,
        line(
          `왼쪽 여백을 빼면 ${sub(width, left, d)} m이다. 오른쪽 여백도 가운데에 쓸 수 없으므로 한 번 더 빼서 ${sub(first, right, d)} m를 얻는다.`,
          "한쪽 여백을 빼고 남은 폭을 구한다.",
          "양쪽 여백의 조각 수를 더해 한 번에 뺀다.",
          "폭에서 한쪽 여백만 뺀다.",
        ),
        line(
          `가운데에는 ${n(usable)}조각까지 들어간다. 이름표를 조각 수로 견주면 ${list(candidates)}개이다. 이 중 ${n(usable)}개 이하인 것만 고르면 ${list(candidates.filter((v) => v <= usable))}개이고, 가장 긴 이름표가 ${f(best, d)} m이다.`,
          "가운데에 들어가는 이름표를 하나 이상 찾는다.",
          "가운데와 길이가 같은 이름표도 허용하여 긴 쪽부터 확인한다.",
          "가운데의 폭보다 커도 표지판 전체에 들어가면 된다고 한다.",
        ),
        line(
          `가운데의 ${n(usable)}조각 중 이름표가 ${n(best)}조각을 차지한다. 그 밖에 ${n(`${usable}-${best}=${rest}`)}조각, 곧 ${amount} m가 가운데에 남는다.`,
          "이름표가 덮은 조각 수를 바르게 읽는다.",
          "이름표와 두 여백의 길이를 모두 더해 표지판 전체 폭에서 뺀다.",
          "두 여백까지 가운데에 남는 폭에 포함한다.",
        ),
      );
    },
  }),
  family({
    key: "unlogged-refill",
    lesson: 2,
    difficulty: "심화중",
    title: "중간에 들어온 물을 반영해 실제 사용량 비교하기",
    insight:
      "처음과 끝의 차는 중간 보충이 없는 날에만 사용량이다. 보충한 날에는 총 들어온 양 또는 보충량을 따로 반영한 뒤 두 날을 비교한다.",
    prerequisites: ["e4-2-1-1-c2", "e3-2-5-3-c1"],
    prompt: `가 날에는 처음에 물이 ${part} L 있었고 중간에 ${part} L를 한 번 보충했다. 끝에 ${part} L가 남았다. 나 날에는 처음에 ${part} L 있었고 보충하지 않았으며 끝에 ${part} L가 남았다. 물은 사용하거나 보충한 만큼만 바뀌었다. 각 날 실제로 사용한 양을 구하고, 어느 날에 얼마나 더 많이 사용했는지 쓰시오. 풀이 과정도 쓰시오.`,
    editions: [
      [9, 6, 10, 12, 8],
      [13, 5, 7, 15, 2],
      [11, 7, 8, 16, 7],
      [6, 8, 9, 14, 5],
    ],
    work([start, inflow, end, other, last]) {
      const total = start + inflow;
      const a = total - end,
        b = other - last;
      const better = a > b ? "가" : "나";
      requireCondition(a !== b && total < d);
      return judged(
        `가 날 ${f(a, d)} L, 나 날 ${f(b, d)} L, ${better} 날에 ${f(Math.abs(a - b), d)} L 더 사용`,
        line(
          `가 날에 사용하거나 남길 수 있었던 물은 처음과 보충한 양을 합한 ${add(start, inflow, d)} L이다. 끝에 처음보다 많이 남았어도 중간에 보충했으므로 물을 사용했을 수 있다.`,
          "가 날에 보충한 양을 고려해야 함을 밝힌다.",
          "처음과 끝의 차를 보충량에서 덜었을 때의 사용량을 생각한다.",
          "끝의 양과 처음 양의 차만으로 사용량을 판단한다.",
        ),
        line(
          `가 날은 보충까지 포함한 양에서 남은 양을 빼 ${sub(total, end, d)} L를 사용했다. 나 날은 보충이 없으므로 ${sub(other, last, d)} L를 사용했다.`,
          "한 날에 실제 사용한 양을 바르게 구한다.",
          "날마다 사용할 수 있었던 조각을 그려 남은 조각을 지운다.",
          "남은 양을 그대로 사용한 양이라고 한다.",
        ),
        line(
          `${better} 날에 사용한 양의 분자가 더 크다. 두 양은 ${sub(Math.max(a, b), Math.min(a, b), d)} L만큼 차이 난다.`,
          "더 사용한 날은 맞지만 얼마나 더 사용했는지 구하지 못한다.",
          "두 사용량의 조각을 짝지어 남는 조각을 확인한다.",
          "처음에 물이 더 많았던 날에 반드시 더 많이 썼다고 한다.",
        ),
      );
    },
  }),
  family({
    key: "recorded-gauge-interval",
    lesson: 2,
    difficulty: "심화중",
    title: "두 기록으로 한 눈금의 간격 좁히기",
    insight:
      "영점까지의 양을 가정하지 않고 두 기록의 차를 같은 간격으로 나누고, 더 낮은 표식까지 내려가며 값을 복원한다.",
    prerequisites: [unit, "e3-1-3-4-c1"],
    prompt: `통에 같은 양씩 줄어드는 눈금이 있다. 위쪽 표식에서 ${part} L이고, 거기서 아래로 $@$칸 떨어진 아래쪽 표식에서 ${part} L이다. 아래쪽 표식에서 다시 아래로 $@$칸 떨어진 표식의 물의 양을 구하시오. 한 칸의 물의 양도 함께 쓰시오. 풀이 과정도 쓰시오.`,
    editions: [
      [18, 3, 12, 2],
      [19, 2, 11, 1],
      [16, 3, 13, 5],
      [19, 4, 7, 2],
    ],
    work([top, steps, bottom, more]) {
      const difference = top - bottom,
        gap = difference / steps;
      const final = bottom - more * gap;
      requireCondition(Number.isInteger(gap) && final > 0);
      return judged(
        `한 칸 ${f(gap, d)} L, 마지막 표식 ${f(final, d)} L`,
        line(
          `두 표식 사이의 물의 양은 ${sub(top, bottom, d)} L만큼 다르다. 위쪽 표식부터 아래쪽 표식까지의 변화만 보는 것이므로 아래쪽 표식의 양을 위쪽 표식에서 뺀다.`,
          "두 표식 중 어느 쪽 물의 양이 더 큰지 밝힌다.",
          "아래쪽 표식에서 위쪽까지 모자란 조각을 센다.",
          "위쪽 표식 전체 물을 두 표식 사이의 변화로 본다.",
        ),
        line(
          `두 표식의 차인 ${n(difference)}조각이 ${n(steps)}칸에 똑같이 나뉜다. 한 칸에 ${n(String.raw`${difference}\div${steps}=${gap}`)}조각씩, 곧 ${f(gap, d)} L이다.`,
          "같은 간격 수를 바르게 세지만 한 칸의 양을 구하지 못한다.",
          "같은 수를 몇 번 더하면 두 표식의 차가 되는지 찾는다.",
          "표식을 둘 다 포함해 간격보다 하나 큰 수로 나눈다.",
        ),
        line(
          `아래쪽 표식에서 다시 ${n(more)}칸 내려가면 ${n(String.raw`${gap}\times${more}=${gap * more}`)}조각만큼 줄어든다. 따라서 마지막 표식의 물은 ${sub(bottom, gap * more, d)} L이다.`,
          "마지막 표식까지 더 줄어든 양을 구한다.",
          "아래쪽 표식부터 한 칸마다 같은 양을 빼며 내려간다.",
          "아래로 갈 때 물의 양을 더한다.",
        ),
      );
    },
  }),
  family({
    key: "start-marks-around-defect",
    lesson: 2,
    difficulty: "심화상",
    title: "흠집을 피하는 자르기 시작 눈금의 수",
    insight:
      "상한을 각 구간의 길이에서 필요한 길이를 빼 찾아낸다. 흠집 양옆의 서로 다른 시작점 범위를 열린 흠집과 닫힌 경계에 맞춰 센다.",
    prerequisites: [compare, unit],
    prompt: `왼쪽 끝이 ${n(0)} m, 오른쪽 끝이 ${part} m인 띠에 ${f(1, d)} m 간격으로 눈금이 있다. 왼쪽 끝에서 ${part} m인 눈금과 ${part} m인 눈금 사이에 흠집이 있어, 그 사이의 부분은 조금도 사용할 수 없다. 흠집의 양 끝 눈금에 딱 맞게 자르는 것은 된다. ${part} m인 온전한 조각 하나를 자르려고 한다. 왼쪽 끝을 포함하여 눈금에서 자르기 시작한다면 가능한 시작 눈금과 그 가짓수를 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [19, 6, 10, 4],
      [18, 5, 12, 5],
      [17, 7, 12, 3],
      [16, 4, 9, 5],
    ],
    work([end, left, right, need]) {
      const lastLeft = left - need,
        lastRight = end - need;
      const before = range(0, lastLeft);
      const after = range(right, lastRight);
      const final = before.length + after.length;
      const leftText =
        lastLeft < 0
          ? "왼쪽에는 없음"
          : lastLeft === 0
            ? "왼쪽 끝"
            : `왼쪽 끝부터 ${f(lastLeft, d)} m까지`;
      const rightText =
        lastRight === right
          ? `${f(right, d)} m 눈금 하나`
          : `${f(right, d)} m부터 ${f(lastRight, d)} m까지`;
      return judged(
        `${leftText}, ${rightText}, 모두 ${n(final)}가지`,
        line(
          `흠집의 왼쪽에서는 조각의 오른쪽 끝이 ${f(left, d)} m 눈금에 닿을 수 있지만 그보다 오른쪽으로 갈 수 없다. ${lastLeft < 0 ? `왼쪽 구간 전체 길이 ${f(left, d)} m가 필요한 ${f(need, d)} m보다 짧다.` : `가장 오른쪽에 붙여 자르면 시작 눈금이 ${lastLeft === 0 ? n(`${left}-${need}=0`) : sub(left, need, d)}이고, 이 눈금이나 그보다 왼쪽에서 시작할 수 있다.`} 왼쪽의 시작 눈금은 ${n(before.length)}개이다.`,
          "흠집 왼쪽에서 끝낼 수 있는 마지막 눈금을 찾는다.",
          "왼쪽 끝부터 조각 길이를 눈금 하나씩 밀어 본다.",
          "흠집의 왼쪽 끝에 딱 맞게 끝나는 것도 제외한다.",
        ),
        line(
          `흠집의 오른쪽에서는 가장 이르면 ${f(right, d)} m에서 시작한다. 띠의 오른쪽 끝에 딱 맞게 자를 때 시작 눈금은 ${sub(end, need, d)} m이다. 이 두 눈금과 그 사이 눈금에서 시작할 수 있어 ${n(`${lastRight}-${right}+1=${after.length}`)}개이다.`,
          "오른쪽에서 가장 늦게 시작하는 눈금을 구한다.",
          "띠의 오른쪽 끝부터 끝 눈금을 왼쪽으로 한 칸씩 당겨 본다.",
          "두 눈금 사이 칸 수만 세어 시작 눈금 하나를 빠뜨린다.",
        ),
        line(
          `왼쪽과 오른쪽에서 가능한 시작 눈금은 서로 겹치지 않는다. 흠집을 건너뛴 조각은 사용할 수 없으므로 둘을 더한 ${n(`${before.length}+${after.length}=${final}`)}가지가 전부이다.`,
          "가능한 두 구간을 찾으나 전체 가짓수를 잘못 센다.",
          "끝에서 필요한 길이가 남는 각 눈금에 실제로 조각을 놓았을 때 흠집을 덮는지 확인한다.",
          "흠집 왼쪽에서 시작해 흠집 오른쪽에서 끝나는 조각도 센다.",
        ),
      );
    },
  }),
  family({
    key: "hidden-overlap-from-uncovered",
    lesson: 2,
    difficulty: "심화상",
    title: "나중에 가린 길이로 보이지 않는 띠의 끝 복원하기",
    insight:
      "두 번째 띠가 새로 가리는 길이와 이미 가려진 길이를 분리한다. 겹침 길이를 복원한 뒤 어느 쪽에서 겹친다는 위치 조건으로 두 끝을 정한다.",
    prerequisites: ["e4-2-1-1-c2", compare],
    prompt: `좌우로 곧은 자에 가 띠를 붙였다. 가 띠의 왼쪽 끝은 ${part} m 눈금이고 오른쪽 끝은 ${part} m 눈금이다. 길이가 ${part} m인 나 띠를 그 위에 붙이는데, 나 띠의 왼쪽 끝은 가 띠의 두 끝 사이에 있고 오른쪽 끝은 가 띠의 오른쪽 끝보다 오른쪽에 있다. 나 띠를 붙이니 가려진 눈금 구간의 전체 길이가 ${part} m였다. 나 띠의 왼쪽과 오른쪽 끝이 각각 어느 눈금인지 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [2, 10, 7, 11],
      [3, 11, 8, 13],
      [1, 12, 7, 15],
      [4, 13, 8, 14],
    ],
    work([start, end, length, total]) {
      const base = end - start,
        extension = total - base,
        overlap = length - extension;
      const left = end - overlap,
        right = end + extension;
      requireCondition(start < left && left < end && end < right && right < d);
      return judged(
        `왼쪽 ${f(left, d)} m, 오른쪽 ${f(right, d)} m`,
        line(
          `가 띠가 먼저 가린 길이는 ${sub(end, start, d)} m이다. 모두 가려진 길이에서 이를 빼면 새로 가려진 길이가 ${sub(total, base, d)} m이다. 새로 가린 부분은 조건에 따라 가 띠의 오른쪽에만 있다.`,
          "가 띠 길이와 전체로 가린 길이를 구분한다.",
          "전체에서 가 띠 위에 이미 가려진 조각을 표시하고 나머지를 센다.",
          "전체에서 나 띠 전체를 먼저 빼고 그것을 오른쪽으로 늘어난 부분이라 한다.",
        ),
        line(
          `나 띠 전체가 ${f(length, d)} m이고 그중 ${f(extension, d)} m만 새로 가렸으므로, 가 띠 위에 놓인 부분은 ${sub(length, extension, d)} m이다. 이 부분의 오른쪽 끝은 가 띠의 오른쪽 끝이다.`,
          "나 띠의 전체 길이와 새로 가린 길이의 차를 구한다.",
          "가 띠와 나 띠의 길이 합에서 실제로 가린 길이를 빼 중복 길이를 구한다.",
          "새로 가린 부분과 겹친 부분을 같은 길이로 본다.",
        ),
        line(
          `가 띠의 오른쪽 끝에 맞닿은 겹친 부분만큼 왼쪽으로 가면 ${sub(end, overlap, d)} m 눈금이다. 새로 덮인 길이만큼 오른쪽으로 가면 ${add(end, extension, d)} m 눈금이다. 각 부분을 놓는 방향이 정해져 있으므로 다른 끝 눈금은 나올 수 없다.`,
          "나 띠의 두 끝 중 한 끝만 바르게 찾는다.",
          "전체 가려진 길이를 가 띠의 왼쪽 끝부터 더해 오른쪽을 정한 뒤 나 띠 길이만큼 되돌아간다.",
          "겹친 길이만큼 오른쪽으로 가서 나 띠의 왼쪽 끝이라고 한다.",
        ),
      );
    },
  }),
];
