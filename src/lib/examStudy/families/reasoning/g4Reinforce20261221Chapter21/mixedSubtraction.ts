import {
  family,
  judged,
  line,
  list,
  mixed,
  mixedSlots,
  n,
  pieces,
  range,
  requireCondition,
  slots,
  subtractMixed,
} from "./shared";

const d = 10;
const amount = mixedSlots(d);
const toPieces = (units: number, rest: number) => units * d + rest;
const readMixed = "e3-2-4-5-c2";
const compareMixed = "e3-2-4-6-c2";

export const mixedSubtraction = [
  family({
    key: "sealed-roll-reserve",
    lesson: 4,
    difficulty: "심화하",
    title: "자투리를 먼저 써도 온전한 두루마리가 남는지",
    insight:
      "자투리 조각이 모자라는지를 먼저 살펴 풀어야 하는 온전한 두루마리의 최솟값을 정한다. 남은 양과 밀봉된 두루마리 수를 구분한다.",
    prerequisites: [readMixed, "e3-2-4-4-c4"],
    prompt: `새 끈이 밀봉된 두루마리와 자투리의 형태로 모두 ${amount}개 분량 있다. 자연수 부분만큼의 두루마리가 밀봉되어 있다. 주문에 필요한 끈은 ${amount}개 분량이다. 주문의 자연수 부분은 밀봉한 채 주고, 분수 부분에는 자투리를 먼저 쓰되 부족하면 두루마리를 새로 하나 푼다. 작업 뒤에도 밀봉된 두루마리가 $@$개 이상 남아야 한다. 주문을 처리한 뒤 남은 끈의 양과 밀봉 두루마리의 수를 각각 구하고 기준을 만족하는지 쓰시오. 풀이 과정도 쓰시오.`,
    editions: [
      [6, 3, 2, 7, 3],
      [7, 2, 3, 8, 4],
      [8, 4, 2, 9, 4],
      [5, 1, 3, 8, 2],
    ],
    work([a, b, c, e, goal]) {
      const initial = toPieces(a, b),
        need = toPieces(c, e);
      const left = initial - need;
      const sealed = a - c - 1;
      requireCondition(b < e && sealed > 0);
      const status = sealed >= goal ? "충족" : "미충족";
      return judged(
        `남은 끈 ${mixed(left, d)}개 분량, 밀봉 ${n(sealed)}개, 기준 ${status}`,
        line(
          `자투리의 ${n(b)}조각에서 주문의 ${n(e)}조각을 떼어야 한다. ${n(`${b}<${e}`)}이므로 자투리만으로 모자란다. 밀봉 두루마리 하나를 풀면 ${n(d)}조각이 더 생겨 분수 부분을 모두 줄 수 있다.`,
          "자투리가 부족한지는 판단하나 풀어야 하는 개수를 못 정한다.",
          "분수 부분에 필요한 조각 수에서 자투리 조각 수를 빼 모자람을 확인한다.",
          "밀봉 두루마리 하나를 풀어도 한 조각만 더 생긴다고 한다.",
        ),
        line(
          `${subtractMixed(initial, need, d)} 그러므로 주문을 처리한 뒤 끈은 ${mixed(left, d)}개 분량이다.`,
          "풀어서 생긴 조각으로 분수 부분의 차를 구한다.",
          "처음 끈과 주문을 같은 크기의 조각으로 바꿔 빼고 대분수로 나타낸다.",
          "두루마리를 풀면서 자연수 부분을 줄이지 않는다.",
        ),
        line(
          `처음 ${n(a)}개 중 주문의 자연수 부분 ${n(c)}개는 밀봉한 채 주고, 분수 부분을 위해 하나를 풀었으므로 밀봉된 것은 ${n(`${a}-${c}-1=${sealed}`)}개이다. ${n(goal)}개 이상이라는 기준을 ${sealed >= goal ? "만족한다" : "만족하지 못한다"}.`,
          "밀봉 수를 찾으나 기준을 잘못 판단한다.",
          "남은 끈을 밀봉 두루마리와 풀렸던 끈으로 분류해 센다.",
          "풀어서 남은 끈도 밀봉된 두루마리 하나로 센다.",
        ),
      );
    },
  }),
  family({
    key: "mirrored-measuring-marks",
    lesson: 4,
    difficulty: "심화하",
    title: "반대쪽 끝에서 잰 두 표시의 사이 거리",
    insight:
      "반대 끝에서 잰 위치를 전체 길이에서 받아내림하여 뺀다. 두 위치를 같은 끝 기준으로 바꾼 다음 가까운 표시와 거리를 결정한다.",
    prerequisites: ["e3-1-5-1-c3", compareMixed],
    prompt: `길이가 ${amount} m인 띠가 있다. 왼쪽 끝에서 오른쪽으로 ${amount} m 간 곳에 파랑 표시를 하고, 오른쪽 끝에서 왼쪽으로 ${amount} m 간 곳에 주황 표시를 했다. 왼쪽 끝에 더 가까운 표시와 두 표시 사이의 거리를 구하시오. 띠는 곧게 펴져 있다. 풀이 과정도 쓰시오.`,
    editions: [
      [6, 2, 2, 3, 2, 8],
      [7, 1, 4, 6, 3, 7],
      [5, 3, 1, 8, 2, 9],
      [8, 2, 5, 3, 3, 6],
    ],
    work([w, r, a, b, c, e]) {
      const all = toPieces(w, r),
        blue = toPieces(a, b),
        fromRight = toPieces(c, e);
      const orange = all - fromRight;
      const first = blue < orange ? "파랑" : "주황";
      const gap = Math.abs(blue - orange);
      requireCondition(blue !== orange && r < e);
      return judged(
        `${first} 표시, ${mixed(gap, d)} m`,
        line(
          `주황 표시에서 오른쪽 끝까지의 길이가 ${mixed(fromRight, d)} m이다. 띠 전체에서 이 길이를 뺀 만큼이 왼쪽 끝부터 주황 표시까지이다. ${subtractMixed(all, fromRight, d)}`,
          "주황 표시의 왼쪽 기준 길이를 뺄셈식으로 세운다.",
          "오른쪽 표시까지의 길이와 왼쪽에서 표시까지의 길이를 합하면 전체가 됨을 이용한다.",
          "오른쪽 끝에서 잰 길이를 왼쪽 끝에서 잰 길이로 그대로 쓴다.",
        ),
        line(
          `왼쪽부터 파랑은 ${mixed(blue, d)} m, 주황은 ${mixed(orange, d)} m이다. 두 길이를 같은 끝에서 재었으므로 작은 쪽인 ${first} 표시가 왼쪽 끝에 더 가깝다.`,
          "같은 끝을 기준으로 두 길이를 적는다.",
          "두 위치를 같은 크기의 조각 수로 바꾸고 작은 위치를 고른다.",
          "오른쪽에서 잰 길이와 왼쪽에서 잰 길이를 그대로 견준다.",
        ),
        line(
          `표시 사이의 길이는 같은 끝에서 잰 두 거리의 차이다. ${subtractMixed(Math.max(blue, orange), Math.min(blue, orange), d)} 따라서 두 표시의 사이는 ${mixed(gap, d)} m이다.`,
          "표시 사이의 길이로 쓸 뺄셈의 큰 수와 작은 수를 바르게 고른다.",
          "왼쪽에서 가까운 표시부터 먼 표시까지 작은 조각이 몇 개인지 센다.",
          "왼쪽에서 잰 두 거리를 더한다.",
        ),
      );
    },
  }),
  family({
    key: "two-roll-reserve-window",
    lesson: 4,
    difficulty: "심화상",
    title: "두 작업에서 남겨야 할 양으로 정하는 조각 길이",
    insight:
      "같은 길이의 조각을 서로 다른 횟수만큼 자른 뒤의 양을 살핀다. 한쪽의 최소 잔량과 다른 쪽의 최대 잔량이 후보를 서로 반대 방향에서 거른다.",
    prerequisites: [readMixed, compareMixed, "e3-2-4-4-c4"],
    prompt: `가 두루마리는 ${amount} m, 나 두루마리는 ${amount} m이다. 같은 길이로 가에서 세 조각, 나에서 두 조각을 자른다. 한 조각의 길이 후보는 $@$ m에 ${slots(d)} m부터 ${slots(d)} m까지 ${mixed(1, d)} m씩 늘려서 더한 양이다. 자른 뒤 가 두루마리는 ${amount} m 이상 남아야 하고, 나 두루마리는 ${amount} m 이하 남아야 한다. 조건을 모두 만족하는 조각 길이를 전부 쓰고, 가장 긴 후보를 썼을 때 두 두루마리에 각각 얼마가 남는지도 쓰시오. 풀이 과정도 쓰시오.`,
    editions: [
      [6, 1, 4, 3, 1, 2, 6, 1, 5, 1, 7],
      [9, 4, 6, 1, 2, 1, 5, 2, 3, 1, 8],
      [7, 1, 4, 7, 1, 3, 7, 2, 2, 1, 7],
      [9, 3, 6, 6, 2, 2, 6, 1, 7, 2, 1],
    ],
    work([a, b, c, e, w, from, to, p, q, u, v]) {
      const A = toPieces(a, b),
        B = toPieces(c, e);
      const min = toPieces(p, q),
        max = toPieces(u, v);
      const rows = range(from, to).map((r) => {
        const cut = toPieces(w, r),
          left = A - 3 * cut,
          right = B - 2 * cut;
        return {
          cut,
          left,
          right,
          okA: left >= min,
          okB: 0 <= right && right <= max,
        };
      });
      const valid = rows.filter(({ okA, okB }) => okA && okB);
      requireCondition(
        valid.length >= 2 &&
          rows.some(({ okA, okB }) => okA && !okB) &&
          rows.some(({ okA, okB }) => !okA && okB),
      );
      const best = valid[valid.length - 1];
      const fits = valid.map(({ cut }) => mixed(cut, d)).join(", ");
      return judged(
        `가능한 길이 ${fits} m, 가장 긴 후보일 때 가 ${mixed(best.left, d)} m, 나 ${mixed(best.right, d)} m 남음`,
        line(
          `한 조각 길이의 후보를 십분의 일 미터 조각 수로 세면 ${list(rows.map(({ cut }) => cut))}개이다. 가에서 세 번 잘라 내므로 ${rows.map(({ cut, left }) => n(String.raw`${A}-${cut}\times3=${left}`)).join(", ")}조각이 남는다. 따라서 가의 기준인 ${n(min)}조각 이상을 만족하는 후보는 ${rows
            .filter(({ okA }) => okA)
            .map(({ cut }) => mixed(cut, d))
            .join(", ")} m이다.`,
          "가에서 몇 조각을 자르는지 반영하여 한 후보의 남은 양을 구한다.",
          "세 번 같은 길이를 한 번씩 빼서 가의 남은 양을 후보마다 구한다.",
          "한 조각의 길이만 빼고 세 조각을 잘랐다고 한다.",
        ),
        line(
          `나에서는 두 번 잘라 내므로 ${rows.map(({ cut, right }) => n(String.raw`${B}-${cut}\times2=${right}`)).join(", ")}조각이 남는다. 나의 기준인 ${n(max)}조각 이하를 만족하는 후보는 ${rows
            .filter(({ okB }) => okB)
            .map(({ cut }) => mixed(cut, d))
            .join(", ")} m이다.`,
          "나의 잔량 기준을 또 적용하나 모든 후보를 비교하지 못한다.",
          "나에서 두 번 같은 길이를 빼고 남은 대분수를 직접 비교한다.",
          "나에서도 가와 같이 세 조각을 뺀다.",
        ),
        line(
          `가와 나의 조건에 공통으로 맞는 길이는 ${fits} m이고, 그중 ${mixed(best.cut, d)} m가 가장 길다. 이때 가에서는 ${mixed(A, d)} m에서 ${mixed(3 * best.cut, d)} m를 덜고 나에서는 ${mixed(B, d)} m에서 ${mixed(2 * best.cut, d)} m를 덜므로 각각 ${mixed(best.left, d)} m와 ${mixed(best.right, d)} m가 남는다.`,
          "가능한 길이를 찾으나 가장 긴 길이에서 두 잔량을 적지 못한다.",
          "가와 나의 조건을 함께 확인한 뒤 가능한 길이를 작은 순서로 적고 마지막 길이의 잔량을 옮긴다.",
          "가와 나 중 한 곳의 조건만 맞으면 되는 것으로 센다.",
        ),
      );
    },
  }),
  family({
    key: "two-days-both-borrow",
    lesson: 4,
    difficulty: "심화상",
    title: "이틀 모두 한 단위를 풀어야 하는 사용 기록",
    insight:
      "처음 양과 이틀의 전체 사용량을 고정하고 첫날 조각 수를 빠짐없이 훑는다. 두 날의 받아내림 여부와 첫날 잔량 범위가 각각 다른 후보를 배제한다.",
    prerequisites: [readMixed, compareMixed, "e3-2-4-4-c4"],
    prompt: `보관함에 끈이 ${amount} m 있었다. 이틀 연속으로 끈을 쓰고 채우지 않았으며, 이틀 사용량을 합하면 ${amount} m이다. 첫날 사용량의 자연수 부분은 $@$ m이고 분수 부분은 ${mixed(1, d)} m짜리 조각으로 한 조각 이상 아홉 조각 이하이다. 첫날 사용하고 남은 길이는 ${amount} m 이상 ${amount} m 이하였다. 두 날 모두 그날 아침의 양에서 그날 사용량을 뺄 때 분수 부분이 모자라 자연수 부분에서 ${n(1)} m를 가져와야 했다. 첫날과 둘째 날에 쓴 양의 가능한 짝을 (첫날, 둘째 날) 순서로 모두 쓰시오. 풀이 과정도 쓰시오.`,
    editions: [
      [6, 3, 3, 5, 1, 4, 5, 5, 1],
      [7, 4, 4, 6, 2, 4, 6, 5, 2],
      [8, 2, 4, 4, 2, 5, 4, 6, 1],
      [9, 3, 5, 4, 3, 5, 5, 6, 1],
    ],
    work([a, b, c, e, w, p, q, u, v]) {
      const start = toPieces(a, b),
        total = toPieces(c, e);
      const min = toPieces(p, q),
        max = toPieces(u, v);
      const rows = range(1, d - 1).map((r) => {
        const first = toPieces(w, r),
          second = total - first,
          left = start - first;
        return {
          r,
          first,
          second,
          left,
          firstBorrow: b < r,
          secondBorrow: left % d < second % d,
          inWindow: min <= left && left <= max,
        };
      });
      const window = rows.filter(({ inWindow }) => inWindow);
      const valid = window.filter(
        ({ firstBorrow, secondBorrow }) => firstBorrow && secondBorrow,
      );
      requireCondition(
        valid.length >= 2 &&
          window.some(
            ({ firstBorrow, secondBorrow }) => firstBorrow && !secondBorrow,
          ) &&
          window.some(
            ({ firstBorrow, secondBorrow }) => !firstBorrow && secondBorrow,
          ) &&
          rows.some(
            ({ firstBorrow, secondBorrow, inWindow }) =>
              firstBorrow && secondBorrow && !inWindow,
          ),
      );
      const answer = valid
        .map(({ first, second }) => `(${mixed(first, d)}, ${mixed(second, d)})`)
        .join(", ");
      return judged(
        `${answer} m`,
        line(
          `첫날에 떼는 작은 조각 수는 ${n(1)}개부터 ${n(d - 1)}개까지이다. 온전한 단위 ${n(w)}개는 어느 후보에서나 사용한다. 처음 ${pieces(a, b, d)}조각에서 첫날 사용량을 빼면 ${rows.map(({ first, left }) => n(`${start}-${first}=${left}`)).join(", ")}조각이 남는다. 이 중 잔량이 ${n(min)}조각 이상 ${n(max)}조각 이하인 것은 첫날 작은 조각이 ${list(window.map(({ r }) => r))}개인 경우이다.`,
          "첫날 사용량을 하나 골라 남은 길이가 범위에 맞는지 확인한다.",
          "첫날 사용량을 작은 조각 하나씩 늘리며 중간 잔량을 한 조각씩 줄인다.",
          "범위의 경계와 딱 같은 잔량은 제외한다.",
        ),
        line(
          `첫날 분수 부분에서 바로 뺄 수 있는 조각은 ${n(b)}개뿐이므로 그보다 많이 쓰는 후보만 첫날에 내림이 생긴다. 그 후보마다 이틀 사용량 ${n(total)}조각에서 첫날 사용량을 빼 둘째 날 사용량을 구한다. ${window
            .filter(({ firstBorrow }) => firstBorrow)
            .map(
              ({ r, first, second, left, secondBorrow }) =>
                `첫날 작은 조각이 ${n(r)}개이면 둘째 날 사용량은 ${n(`${total}-${first}=${second}`)}조각이다. 둘째 날 아침의 분수 부분은 ${n(left % d)}조각이고 빼는 양의 분수 부분은 ${n(second % d)}조각이므로 ${secondBorrow ? "다시 내림한다" : "바로 뺄 수 있다"}.`,
            )
            .join(
              " ",
            )} 두 날에 모두 내림하는 첫날 작은 조각 수는 ${list(valid.map(({ r }) => r))}개이다.`,
          "첫날에 내림하는 후보를 골라내나 둘째 날 내림은 모두 점검하지 못한다.",
          "각 후보의 이틀 사용량을 대분수로 쓴 뒤 두 뺄셈의 분자만 차례로 비교한다.",
          "첫날에 내림이 필요하면 둘째 날도 언제나 필요하다고 한다.",
        ),
        line(
          `이 후보들의 조각 수를 대분수로 읽으면 (첫날, 둘째 날)의 짝은 ${answer} m이다. 모두 처음 양에서 첫날 양을 뺀 길이가 허용 범위에 있고, 첫날과 둘째 날에는 각각 온전한 단위 하나를 풀어야 한다. 첫날 조각 수를 모두 살펴 다른 짝은 없다.`,
          "조건을 만족하는 짝을 하나 이상 적으나 빠뜨린 짝이 있다.",
          "가능한 첫날과 둘째 날의 양에 밑줄을 긋고 각각의 중간 잔량을 적어 답을 정리한다.",
          "조건에 맞는 둘째 날의 양을 다른 첫날 양과 짝짓는다.",
        ),
      );
    },
  }),
];
