import { only, requireCondition } from "../foundations/shared";
import {
  add,
  chapterFamily,
  eq,
  list,
  m,
  mul,
  quotient,
  range,
  step,
  sub,
  times,
  worked,
} from "./shared";

const family = chapterFamily.bind(null, 1);

export const numberRows = [
  family({
    key: "spread-backtrack",
    title: "떨어진 두 번호로 복원하는 처음 수",
    difficulty: "심화하",
    insight:
      "두 번호 사이 칸의 수가 아니라 이동한 횟수로 전체 차를 나누고, 첫 칸까지 거슬러 올라간다.",
    prerequisites: ["e4-1-1-6-c1", "e3-1-3-1-c7"],
    prompt:
      "보관함 번호를 왼쪽부터 한 칸에 하나씩 붙였다. 오른쪽으로 한 칸 갈 때마다 같은 자연수를 더한다. 왼쪽에서 $@$번째 번호는 $@$이고 $@$번째 번호는 $@$이다. 이웃한 번호의 차와 맨 왼쪽 번호를 구하고 설명하시오.",
    editions: [
      [4, 37, 8, 61],
      [5, 48, 8, 69],
      [3, 32, 9, 62],
      [6, 57, 10, 89],
    ],
    derive([left, a, right, b]) {
      const gaps = right - left;
      const jump = (b - a) / gaps;
      const back = (left - 1) * jump;
      const first = a - back;
      requireCondition(
        left > 1 && gaps > 1 && Number.isInteger(jump) && jump > 0 && first > 0,
      );
      return worked(
        `차 ${m(jump)}, 맨 왼쪽 ${m(first)}`,
        step(
          `번호가 보이는 두 칸 사이에는 ${sub(right, left)}번의 이동이 있고 번호는 ${sub(b, a)}만큼 커졌다.`,
          "번호의 차 또는 이동 횟수 한 가지를 구했다.",
          "칸 사이에 연결선을 그어 이동 횟수를 셀 수 있다.",
          "두 끝 칸을 모두 넣은 칸 수를 이동 횟수로 쓴다.",
          m(gaps),
          m(b - a),
        ),
        step(
          `이동할 때마다 같은 수만큼 커지므로 이웃한 번호의 차는 ${quotient(b - a, gaps)}이다.`,
          "번호의 차를 이동 횟수로 나눈다는 관계를 밝혔다.",
          "같은 수를 이동 횟수만큼 더해 전체 차가 되는 값을 찾을 수 있다.",
          "전체 차를 한 칸의 차로 쓰거나 자리에 적힌 번호끼리 나눈다.",
          m(jump),
        ),
        step(
          `맨 왼쪽까지는 ${sub(left, 1)}번 거꾸로 이동한다. 그동안 ${times(jump, left - 1)}만큼 줄므로 맨 왼쪽 번호는 ${sub(a, back)}이다. 앞 기록에서 오른쪽으로 ${m(gaps)}번 이동하면 ${add(a, gaps * jump)}로 뒤의 기록과도 맞는다.`,
          "왼쪽으로 갈 때 차를 뺀다고 설명했다.",
          "알려진 앞 번호부터 한 칸씩 실제로 되짚을 수 있다.",
          "앞 번호부터 그 번호의 자리 수만큼 되짚는다.",
          m(first),
          m(back),
        ),
      );
    },
  }),
  family({
    key: "digit-walk",
    title: "자릿수 변화가 멈추는 번호 배열",
    difficulty: "심화하",
    insight:
      "두 자리의 변화를 수 전체의 차로 바꾸고, 먼저 더 움직일 수 없게 되는 자리를 함께 확인한다.",
    prerequisites: ["e4-1-1-6-c2"],
    prompt:
      "처음 두 자리 수는 $@$이다. 다음 수를 만들 때마다 십의 자리 숫자는 $@$만큼 늘리고 일의 자리 숫자는 $@$만큼 줄인다. 어느 한 자리라도 숫자가 $0$부터 $9$까지의 범위를 벗어나면 그 수는 쓰지 않고 끝낸다. 이웃한 수의 차와 배열의 마지막 수를 구하고, 어디에서 멈추는지 설명하시오.",
    editions: [
      [28, 2, 1],
      [39, 1, 2],
      [47, 1, 3],
      [68, 2, 1],
    ],
    derive([first, up, down]) {
      const tens = Math.floor(first / 10);
      const ones = first % 10;
      const jump = 10 * up - down;
      const tensMoves = Math.floor((9 - tens) / up);
      const onesMoves = Math.floor(ones / down);
      const moves = Math.min(tensMoves, onesMoves);
      const end = first + jump * moves;
      requireCondition(
        tens > 0 &&
          up > 0 &&
          down > 0 &&
          moves > 0 &&
          tensMoves !== onesMoves &&
          jump > 0,
      );
      return worked(
        `차 ${m(jump)}, 마지막 수 ${m(end)}`,
        step(
          `십의 자리에서 늘어나는 값은 ${times(10, up)}이고 일의 자리에서 ${m(down)}만큼 줄어든다. 수 전체의 차는 ${sub(10 * up, down)}이다.`,
          "두 자리 중 한 자리의 값 변화를 바르게 구했다.",
          "처음 수와 그다음 수를 만든 뒤 차를 구하고 자리 규칙으로 이유를 댈 수 있다.",
          "십의 자리 숫자의 변화를 낱개 변화로 센다.",
          m(jump),
        ),
        step(
          `십의 자리 ${m(tens)}에는 ${sub(9, tens)}만큼의 여유가 있어 ${m(up)}씩 ${m(tensMoves)}번까지 늘릴 수 있다. 일의 자리 ${m(ones)}에서는 ${m(down)}을 ${m(onesMoves)}번까지 뺄 수 있다. 두 자리 모두 가능해야 하므로 ${m(moves)}번만 이동한다.`,
          "십의 자리 또는 일의 자리 한쪽의 이동 한도를 구했다.",
          "두 자리의 숫자를 나란히 쓰면서 어느 쪽이 먼저 범위를 벗어나는지 살필 수 있다.",
          "두 자리의 한도 중 큰 쪽을 택한다.",
          m(tensMoves),
          m(onesMoves),
        ),
        step(
          `그러면 십의 자리 숫자는 ${add(tens, up * moves)}, 일의 자리 숫자는 ${sub(ones, down * moves)}가 되어 ${m(end)}이다. 한 번 더 바꾸면 ${tensMoves < onesMoves ? `십의 자리 숫자가 ${m(tens + up * (moves + 1))}가 되어 ${m(9)}를 넘는다.` : `일의 자리 숫자 ${m(ones - down * moves)}에서 ${m(down)}을 빼면 숫자의 범위를 벗어난다.`} 따라서 ${m(end)}가 마지막 수이다.`,
          "바르게 찾은 이동 횟수로 마지막 수의 한 자리를 구했다.",
          "첫 수에 일정한 차를 필요한 횟수만큼 더해도 된다.",
          "멈추게 한 수까지 배열에 넣는다.",
          m(end),
        ),
      );
    },
  }),
  family({
    key: "reflected-index",
    title: "접지선을 기준으로 읽는 수 배열",
    difficulty: "심화중",
    insight:
      "가운데 경계를 넘은 위치를 접었을 때 겹치는 앞부분의 위치로 옮기고, 그곳에서 일정한 간격을 쓴다.",
    prerequisites: ["e4-1-1-6-c1", "e4-1-4-3-c3"],
    prompt:
      "길게 이어 붙인 종이는 왼쪽 절반에 $@$칸, 오른쪽 절반에도 같은 수의 칸이 있다. 왼쪽 끝에 $@$를 쓰고 가운데 쪽으로 갈 때마다 $@$씩 늘려 왼쪽 절반을 채웠다. 가운데 접지선에서 접었을 때 겹치는 두 칸에는 같은 수를 썼다. 왼쪽에서 $@$번째 칸과 $@$번째 칸에 적힌 수의 차를 구하고 이유를 쓰시오.",
    editions: [
      [9, 11, 4, 5, 15],
      [8, 16, 5, 2, 12],
      [10, 23, 3, 7, 17],
      [12, 30, 6, 3, 17],
    ],
    derive([half, first, jump, left, right]) {
      const all = 2 * half;
      const reflected = all - right + 1;
      const a = first + (left - 1) * jump;
      const b = first + (reflected - 1) * jump;
      const diff = Math.abs(a - b);
      requireCondition(
        left <= half &&
          right > half &&
          right <= all &&
          reflected !== left &&
          jump > 0,
      );
      return worked(
        `${m(diff)}`,
        step(
          `오른쪽 절반을 접으면 오른쪽 맨 끝과 왼쪽 맨 끝이 겹친다. 전체가 ${times(half, 2)}칸이므로 왼쪽에서 ${m(right)}번째는 오른쪽에서 ${eq(`${all}-${right}+1`, reflected)}번째이다. 접으면 왼쪽에서 ${m(reflected)}번째에 겹친다.`,
          "오른쪽 끝부터 세어야 함을 설명했다.",
          "종이를 접는 모습을 그려 양 끝에서 같은 순서의 칸을 짝지을 수 있다.",
          "오른쪽 칸을 왼쪽으로 옮길 때 끝 칸 하나를 빼먹는다.",
          m(reflected),
          m(all),
        ),
        step(
          `왼쪽의 ${m(left)}번째 수는 처음부터 ${m(left - 1)}번 늘어서 ${eq(`${first}+${mul(left - 1, jump)}`, a)}이다. 접어 찾은 ${m(reflected)}번째 수는 ${m(reflected - 1)}번 늘어서 ${eq(`${first}+${mul(reflected - 1, jump)}`, b)}이다.`,
          "두 위치 중 한 곳의 수를 바르게 찾았다.",
          "처음 수부터 일정한 간격으로 차례대로 써도 된다.",
          "첫 칸에도 이미 한 번 더했다고 센다.",
          m(a),
          m(b),
        ),
        step(
          `큰 수에서 작은 수를 빼면 ${sub(Math.max(a, b), Math.min(a, b))}이다. 접힌 두 칸은 수가 같으므로 원래 물은 두 칸의 차도 ${m(diff)}이다.`,
          "접힌 칸의 수가 원래 오른쪽 칸의 수라는 점을 썼다.",
          "겹치는 위치를 옮긴 뒤 두 위치 사이 간격 수에 한 번의 차를 곱해도 된다.",
          "접지선과의 거리만 빼고 한 칸의 수 변화는 무시한다.",
          m(diff),
        ),
      );
    },
  }),
  family({
    key: "overlap-window",
    title: "두 수 배열에서 같은 수가 들어오는 구간",
    difficulty: "심화중",
    insight:
      "짧은 구간을 먼저 적용하여 한 줄의 후보를 만든 뒤, 다른 줄의 시작 수를 기준으로 간격을 검증한다.",
    prerequisites: ["e4-1-1-6-c1", "e3-2-2-3-c3"],
    prompt:
      "가 줄은 $@$부터 $@$씩 커지고, 나 줄은 $@$부터 $@$씩 커진다. 두 줄 모두 $@$ 이하인 수까지 쓴다. $@$ 이상이면서 두 줄 모두에 들어 있는 수를 작은 수부터 모두 쓰고, 빠짐없이 찾아낸 까닭을 설명하시오.",
    editions: [
      [3, 4, 1, 6, 47, 14],
      [4, 5, 2, 3, 39, 10],
      [8, 3, 1, 5, 52, 25],
      [7, 6, 4, 5, 55, 17],
    ],
    derive([a, p, b, q, high, low]) {
      requireCondition(p > 0 && q > 0 && low >= b && low >= a && high >= low);
      const candidates = range(low, high).filter((n) => (n - a) % p === 0);
      const common = candidates.filter((n) => (n - b) % q === 0);
      requireCondition(common.length >= 2 && common.length < candidates.length);
      return worked(
        list(common),
        step(
          `가 줄은 처음 수 ${m(a)}에서 ${m(p)}씩 커진다. ${m(low)} 이상인 첫 수는 ${m(candidates[0])}이고, 거기부터 ${m(high)} 이하인 수는 ${list(candidates)}이다. 그 바로 전 수 ${m(candidates[0] - p)}와 다음 수 ${m(candidates.at(-1)! + p)}는 구간 밖이다.`,
          "가 줄의 간격이나 구간 안 첫 후보를 맞게 구했다.",
          "나 줄을 먼저 나열한 뒤 가 줄에 있는지 확인해도 된다.",
          "구간의 아래 끝을 가 줄의 첫 후보라고 바로 정한다.",
          m(candidates[0]),
          m(candidates.at(-1)!),
        ),
        step(
          `나 줄에서도 나오려면 후보에서 ${m(b)}를 뺀 수가 ${m(q)}씩 꼭 묶여야 한다. 후보 순서대로 뺀 값은 ${list(candidates.map((n) => n - b))}이고, 이를 ${m(q)}로 나눈 나머지는 ${list(candidates.map((n) => (n - b) % q))}이다.`,
          "다른 줄의 시작 수를 빼거나 나누어떨어짐을 확인하는 방법을 썼다.",
          "나 줄에서 구간 안 수를 전부 써서 각 후보와 대조할 수 있다.",
          "시작 수를 빼지 않고 후보 자체가 나누어떨어지는지 본다.",
          m(q),
          m(b),
        ),
        step(
          `나머지가 ${m(0)}인 후보만 고르면 ${list(common)}이다. 구간 안의 가 줄 수를 모두 대조했으므로 빠진 수가 없다.`,
          "공통 수의 일부를 맞게 골랐으며 빠짐없음의 근거가 부족하다.",
          "두 목록의 공통 부분에 표시한 뒤 작은 것부터 읽어도 된다.",
          "한 줄에만 들어 있는 수도 답에 넣는다.",
          ...common.map(m),
        ),
      );
    },
  }),
  family({
    key: "one-switch",
    title: "증가 간격을 바꾼 자리를 찾는 번호 띠",
    difficulty: "심화상",
    insight:
      "처음과 끝에서 작은 간격과 큰 간격의 횟수를 구하고, 중간 한 자리의 값으로 가능한 두 시간 순서를 가른다.",
    prerequisites: ["e4-1-1-6-c1", "e3-1-3-2-c1"],
    prompt:
      "번호 띠의 첫 칸은 $@$이다. 오른쪽으로 갈 때 $@$ 또는 $@$만큼 늘리는데, 같은 수만 더하다가 딱 한 번 다른 수로 바꾸고 나면 끝까지 그 수만 더한다. 왼쪽에서 $@$번째인 마지막 칸은 $@$이다. 왼쪽에서 $@$번째 칸의 수는 $@$이다. 처음에 더한 수와 바꾼 뒤 처음 도착한 칸의 번호를 구하고, 한 가지로 정해지는 이유를 쓰시오.",
    editions: [
      [12, 3, 6, 8, 45, 3, 24],
      [10, 2, 5, 9, 38, 4, 16],
      [16, 4, 9, 7, 55, 5, 47],
      [21, 3, 7, 10, 68, 6, 40],
    ],
    derive([start, small, large, length, end, marker, observed]) {
      const moves = length - 1;
      const base = moves * small;
      const excess = end - start - base;
      const largeCount = excess / (large - small);
      const smallCount = moves - largeCount;
      const k = marker - 1;
      const whenSmall =
        start +
        Math.min(k, smallCount) * small +
        Math.max(0, k - smallCount) * large;
      const whenLarge =
        start +
        Math.min(k, largeCount) * large +
        Math.max(0, k - largeCount) * small;
      requireCondition(
        Number.isInteger(largeCount) &&
          largeCount > 0 &&
          smallCount > 0 &&
          large > small &&
          marker > 1 &&
          marker < length &&
          whenSmall !== whenLarge,
      );
      const smallFirst =
        only(
          [whenSmall, whenLarge]
            .map((n, i) => ({ n, i }))
            .filter(({ n }) => n === observed),
        ).i === 0;
      const first = smallFirst ? small : large;
      const firstCount = smallFirst ? smallCount : largeCount;
      const changed = start + first * firstCount + (smallFirst ? large : small);
      return worked(
        `처음에 ${m(first)}씩, 바꾼 뒤 처음 도착한 칸의 번호 ${m(changed)}`,
        step(
          `전체 이동은 ${sub(length, 1)}번이고 번호는 ${sub(end, start)}만큼 늘었다. 모두 ${m(small)}씩 늘었다면 ${times(moves, small)}만큼만 늘므로 실제 증가량과는 ${sub(end - start, base)}만큼 차이 난다.`,
          "총 이동 횟수와 총 증가량 중 하나를 바르게 구했다.",
          "작은 간격만으로 쓴 마지막 번호를 실제 번호와 비교해도 된다.",
          "마지막 칸의 자리 수를 이동 횟수로 삼는다.",
          m(moves),
          m(excess),
        ),
        step(
          `한 번을 ${m(large)}로 바꿀 때마다 ${sub(large, small)}만큼 더 늘므로 큰 간격은 ${quotient(excess, large - small)}번, 작은 간격은 ${sub(moves, largeCount)}번이다. 바꾸는 일이 딱 한 번이므로 작은 간격을 먼저 쓰거나 큰 간격을 먼저 쓰는 두 순서뿐이다.`,
          "두 간격의 횟수 중 하나를 구했거나 두 묶음의 순서만 남는다는 점을 밝혔다.",
          "두 간격의 횟수의 합이 전체 이동 횟수가 되는 짝을 검사할 수 있다.",
          "큰 간격으로 늘어난 양을 큰 간격 자체로 나눈다.",
          m(largeCount),
          m(smallCount),
        ),
        step(
          `가운데 기록까지는 ${sub(marker, 1)}번 이동한다. 작은 간격이 먼저라면 그중 작은 간격은 ${m(Math.min(k, smallCount))}번, 큰 간격은 ${m(Math.max(0, k - smallCount))}번이어서 ${m(whenSmall)}이다. 큰 간격이 먼저라면 큰 간격이 ${m(Math.min(k, largeCount))}번이고 작은 간격이 ${m(Math.max(0, k - largeCount))}번이어서 ${m(whenLarge)}이다. 기록 ${m(observed)}에 맞는 쪽은 ${m(first)}을 먼저 ${m(firstCount)}번 더하는 경우뿐이다. 그 뒤 다른 간격 ${m(smallFirst ? large : small)}을 처음 더하면 ${eq(`${start}+${mul(first, firstCount)}+${smallFirst ? large : small}`, changed)}이다.`,
          "가운데 기록에 맞는 순서를 찾았으나 경계를 막 넘은 번호를 구하지 않았다.",
          "두 순서의 띠를 직접 써 가운데 기록과 처음 다른 간격을 쓴 칸을 표시할 수 있다.",
          "바꾸기 직전 번호를 바꾼 뒤 번호로 쓴다.",
          m(whenSmall),
          m(whenLarge),
          m(changed),
        ),
      );
    },
  }),
  family({
    key: "circle-hops",
    title: "한 바퀴를 넘는 순환 번호에서 이동 간격 찾기",
    difficulty: "심화상",
    insight:
      "첫 도착 기록으로 가능한 이동 간격을 묶고, 다른 이동 횟수의 기록을 이용해 한 바퀴 뒤 나머지가 맞는 후보만 남긴다.",
    prerequisites: ["e3-2-2-3-c1", "e4-1-1-6-c1"],
    prompt:
      "회전판에 $0$번부터 $@$번까지의 번호를 차례로 썼다. 마지막 번호 다음은 다시 $0$번이다. $0$번에서 출발해 한 번에 건너가는 칸 수를 일정하게 정한다. 그 수는 $@$ 이상 $@$ 이하이다. $@$번 이동한 뒤 $@$번 칸에, $@$번 이동한 뒤에는 $@$번 칸에 있었다. 출발부터 둔 두 기록을 이용해 한 번의 이동 칸 수와 $@$번 이동한 직후의 번호를 구하시오.",
    editions: [
      [11, 2, 11, 3, 6, 2, 0, 5],
      [9, 2, 9, 2, 6, 3, 4, 6],
      [13, 2, 13, 2, 6, 3, 2, 5],
      [14, 2, 14, 3, 6, 2, 14, 4],
    ],
    derive([last, low, high, movesA, seenA, movesB, seenB, final]) {
      const cycle = last + 1;
      const distances = range(low * movesA, high * movesA).filter(
        (n) => n % cycle === seenA,
      );
      const candidates = distances
        .filter((n) => n % movesA === 0)
        .map((n) => n / movesA);
      const hop = only(
        candidates.filter((n) => (n * movesB) % cycle === seenB),
      );
      const finish = (hop * final) % cycle;
      requireCondition(
        candidates.length >= 2 &&
          distances.length >= candidates.length &&
          final > movesA &&
          final > movesB,
      );
      return worked(
        `한 번에 ${m(hop)}칸, 마지막에 ${m(finish)}번 칸`,
        step(
          `한 바퀴는 ${add(last, 1)}칸이다. 첫 기록까지 이동한 전체 칸 수는 ${times(low, movesA)} 이상 ${times(high, movesA)} 이하이다. 그 안에서 ${m(cycle)}칸씩의 온전한 바퀴를 빼고 ${m(seenA)}칸이 남는 수는 ${list(distances)}이다.`,
          "한 바퀴 칸 수 또는 첫 기록까지 갈 수 있는 거리의 범위를 맞게 밝혔다.",
          "기록된 번호에 한 바퀴 칸 수를 거듭 더해 후보를 만들 수 있다.",
          "맨 끝 번호를 한 바퀴의 칸 수라고 본다.",
          m(cycle),
          ...distances.map(m),
        ),
        step(
          `첫 기록까지 ${m(movesA)}번 같은 칸 수만큼 이동했다. 전체 칸 수를 ${m(movesA)}으로 나누어떨어지는 경우만 남기면 한 번에 ${list(candidates)}칸이다. 이를 ${m(movesB)}번씩 이동했을 때의 전체 칸 수는 차례로 ${list(candidates.map((n) => n * movesB))}이다. 한 바퀴 칸 수로 나눈 나머지는 ${list(candidates.map((n) => (n * movesB) % cycle))}이므로 두 번째 기록 ${m(seenB)}에 맞는 간격은 ${m(hop)}칸뿐이다.`,
          "첫 기록으로 여러 이동 간격을 만들었지만 두 번째 기록으로 하나를 정하지 못했다.",
          "허용 간격을 한 개씩 두 기록에 모두 대입해도 된다.",
          "첫 기록만 맞는 간격을 답으로 정한다.",
          ...candidates.map(m),
          m(hop),
        ),
        step(
          `${m(final)}번 이동하면 전체 ${times(hop, final)}칸이다. ${m(cycle)}칸씩 ${m(Math.floor((hop * final) / cycle))}바퀴 돌아 ${m(finish)}칸이 남으므로 ${m(finish)}번 칸에 도착한다.`,
          "확정한 간격에 마지막 이동 횟수를 곱했다.",
          "한 번씩 이동하며 끝 번호 다음에 영 번으로 돌아가도 된다.",
          "전체 걸어간 칸 수를 회전판에 적힌 도착 번호와 같게 본다.",
          m(hop * final),
          m(finish),
        ),
      );
    },
  }),
];
