import { addFrac, gcd, mulFrac, subFrac } from "@/lib/elementary/math";
import {
  credit,
  f,
  family,
  list,
  math,
  pairs,
  proof,
  range,
  solution,
} from "./shared";

const wholePiecesFirst = family({
  key: "whole-pieces-first",
  lesson: 2,
  difficulty: "심화하",
  title: "그대로 나눈 조각과 다시 자를 조각",
  insight:
    "분자가 나누어떨어지지 않을 때 단위분수 조각의 몫과 나머지를 구분하고 나머지만 더 작게 나눈다.",
  prerequisites: ["e4-2-1-1-c1", "e5-1-5-1-c1"],
  prompt:
    "길이가 똑같은 색 띠 조각을 이어 놓은 전체 길이는 $\\frac{@}{@}$미터입니다. 원래 조각 하나는 $1$미터를 위 분수의 분모만큼 똑같이 나눈 길이입니다. 학생 $@$명에게 길이가 같은 양을 주려고 합니다. 먼저 원래 조각을 자르지 않고 한 사람에게 가능한 한 많이 똑같이 나누어 준 다음, 남는 조각도 똑같이 나누어 줍니다. 다시 자르는 원래 조각은 몇 개이며, 한 사람이 받는 전체 길이는 몇 미터인지 풀이 과정과 답을 쓰시오.",
  editions: [
    [11, 13, 4],
    [10, 11, 3],
    [14, 17, 5],
    [13, 15, 6],
  ],
  explain([p, d, n]) {
    const whole = Math.floor(p / n),
      rest = p % n,
      tail = f(rest, d * n),
      share = f(p, d * n);
    return solution(
      math(rest) + "개, " + share + "미터",
      "색 띠는 길이가 모두 같은 조각으로 되어 있으므로 먼저 조각 수를 센다.",
      credit(
        "한 조각은 " +
          f(1, d) +
          "미터이고 전체에 이런 조각이 " +
          math(p) +
          "개 있다.",
        "한 조각의 길이를 분모에서 읽었다.",
        "전체 길이를 같은 단위분수의 합으로 나타내도 된다.",
        "분모를 현재 조각의 개수로 해석함",
      ),
      credit(
        "조각을 " +
          math(n) +
          "명에게 가능한 한 많이 나누면 한 사람이 " +
          math(whole) +
          "개씩 받고 " +
          math(rest) +
          "개가 남는다.",
        "한 사람이 온전한 조각을 몇 개 받는지 계산했다.",
        "한 번에 인원수만큼 조각을 덜어 더 덜 수 없을 때 몇 개 남는지 확인해도 된다.",
        "나누어떨어지지 않는 조각까지 그대로 주어 받는 양이 달라짐",
      ),
      "온전한 조각으로 받은 몫에 남은 조각을 다시 나눈 몫을 보탠다.",
      credit(
        "온전한 조각의 길이는 " +
          f(whole, d) +
          "미터이고, 남은 조각을 나눈 한 사람 몫은 " +
          tail +
          "미터이다. 두 길이를 더한 값은 " +
          share +
          "미터이다.",
        "남은 조각의 길이를 다시 인원수로 나누는 식을 세웠다.",
        "전체 길이를 인원수로 한 번에 나누어 한 사람 몫을 검산해도 된다.",
        "남은 조각을 나눈 길이만 답함",
      ),
    );
  },
  check([p, d, n]) {
    const cuts = range(0, p)
      .filter((w) => w * n <= p)
      .at(-1)!;
    const rest = p - cuts * n;
    const share = f(...mulFrac(p, d, 1, n));
    return proof(
      math(rest) + "개, " + share + "미터",
      [f(1, d), p],
      [cuts, rest],
      [f(...subFrac(p, d * n, cuts, d)), share],
    );
  },
});

const offsetMarks = family({
  key: "offset-marks",
  lesson: 2,
  difficulty: "심화하",
  title: "영점에서 떨어진 두 표시 사이의 칸",
  insight:
    "끝점의 눈금과 실제 구간의 길이를 구분하고, 나눈 길이를 시작 눈금에 더해 안쪽 위치를 찾는다.",
  prerequisites: ["e5-1-5-3-c1", "e5-1-5-1-c1"],
  prompt:
    "줄자의 처음부터 $\\frac{@}{@}$미터 떨어진 곳과 $\\frac{@}{@}$미터 떨어진 곳에 양 끝 표시가 있습니다. 두 표시 사이만 똑같이 $@$칸으로 나눕니다. 작은 눈금 쪽 표시에서 세었을 때 $@$번째 칸이 끝나는 곳은 줄자의 처음부터 몇 미터 떨어져 있는지 풀이 과정과 답을 쓰시오.",
  editions: [
    [1, 8, 7, 8, 3, 2],
    [1, 5, 3, 4, 4, 3],
    [1, 6, 5, 6, 5, 3],
    [2, 9, 7, 8, 4, 2],
  ],
  explain([a, d, b, e, n, k]) {
    const span = f(b * d - a * e, d * e),
      cell = f(b * d - a * e, d * e * n);
    const advance = f(k * (b * d - a * e), d * e * n),
      at = f(a * e * n + k * (b * d - a * e), d * e * n);
    return solution(
      at + "미터",
      "칸을 만드는 구간은 줄자의 처음부터가 아니라 양 끝 표시 사이이다.",
      credit(
        "큰 눈금에서 작은 눈금을 빼면 두 표시 사이의 길이는 " +
          span +
          "미터이다.",
        "큰 눈금에서 작은 눈금을 빼는 식을 세웠다.",
        "눈금 두 개가 나타내는 길이를 같은 단위 조각 수로 바꾼 뒤 그 차를 세어도 된다.",
        "큰 눈금 전체를 칸을 만드는 구간의 길이로 사용함",
      ),
      credit(
        "구간을 " +
          math(n) +
          "칸으로 나누면 한 칸은 " +
          cell +
          "미터이고, " +
          math(k) +
          "칸의 길이는 " +
          advance +
          "미터이다.",
        "한 칸의 길이를 바르게 구했다.",
        "두 표시 사이 길이의 " + f(k, n) + "를 구해도 된다.",
        "작은 눈금만 칸 수로 나눔",
      ),
      "구한 칸 길이의 합은 작은 눈금에서 출발하여 잰 거리이다.",
      credit(
        "줄자의 처음부터 잰 위치는 작은 눈금 " +
          f(a, d) +
          "미터에 " +
          advance +
          "미터를 더한 " +
          at +
          "미터이다.",
        "작은 눈금에서 이동한 길이를 더해야 한다고 설명했다.",
        "큰 눈금에서 나머지 칸의 길이를 빼도 된다.",
        "칸 길이의 합을 줄자의 처음부터 잰 위치로 답함",
      ),
    );
  },
  check([a, d, b, e, n, k]) {
    const span = subFrac(b, e, a, d),
      one = mulFrac(...span, 1, n);
    const position = subFrac(b, e, ...mulFrac(...one, n - k, 1));
    return proof(
      f(...position) + "미터",
      f(...span),
      [f(...one), f(...mulFrac(...one, k, 1))],
      f(...position),
    );
  },
});

const guestTaste = family({
  key: "shared-tasting-cup",
  lesson: 2,
  difficulty: "심화중",
  title: "컵 하나를 다시 나눈 뒤의 몫",
  insight:
    "전체에서 한 몫을 분리하고, 그 한 몫을 나누는 인원과 첫 분배 인원을 구별해 최종 몫을 다시 합성한다.",
  prerequisites: ["e5-1-5-1-c1", "e5-2-2-1-c1"],
  prompt:
    "음료 $\\frac{@}{@}$리터를 컵 $@$개에 남김없이 똑같이 나누어 담았습니다. 학생 한 명씩이 마실 수 있게 컵마다 이름을 붙였는데, 한 학생이 자신의 컵에 담긴 음료를 전부, 원래 컵을 받은 다른 학생 중 $@$명에게 똑같이 나누어 주었습니다. 더 받은 학생 전체가 가진 양과 더 받지 않은 다른 학생 한 명이 가진 양을 각각 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [3, 4, 6, 2],
    [5, 6, 8, 3],
    [7, 9, 9, 4],
    [4, 5, 7, 3],
  ],
  explain([p, d, n, k]) {
    const base = f(p, d * n),
      extra = f(p, d * n * k),
      each = f(p * (k + 1), d * n * k),
      total = f(p * (k + 1), d * n);
    return solution(
      "더 받은 학생 전체 " +
        total +
        "리터, 더 받지 않은 다른 학생 한 명 " +
        base +
        "리터",
      "컵을 받은 학생들은 처음에는 모두 같은 양의 음료를 가지고 있었다.",
      credit(
        "처음에 한 사람이 가진 양은 " +
          f(p, d) +
          "리터를 " +
          math(n) +
          "으로 나눈 " +
          base +
          "리터이다.",
        "처음 한 컵의 양을 구하는 나눗셈을 세웠다.",
        "처음 양의 " + f(1, n) + "을 구해도 된다.",
        "처음부터 음료를 더 받는 학생 수로만 나눔",
      ),
      credit(
        "한 컵을 " +
          math(k) +
          "명에게 다시 나누므로 더 받은 학생은 " +
          extra +
          "리터씩 받아 한 사람당 " +
          each +
          "리터가 된다.",
        "더 받은 한 사람의 추가량을 구했다.",
        "받은 학생의 처음 컵과 한 조각의 추가량을 같은 크기의 조각으로 바꾸어 합해도 된다.",
        "전체 음료를 다시 나누어 추가량을 구함",
      ),
      "더 받지 않은 다른 학생은 처음의 한 컵을 그대로 갖고 있다.",
      credit(
        "더 받은 학생 " +
          math(k) +
          "명의 양을 합하면 " +
          total +
          "리터이며, 더 받지 않은 다른 학생 한 명의 양은 " +
          base +
          "리터이다.",
        "더 받은 학생 전체와 한 사람의 몫을 구분했다.",
        "기존의 " +
          math(k) +
          "컵에 옮겨 받은 한 컵을 더하여 전체를 구해도 된다.",
        "더 받은 학생 한 사람의 양을 받은 학생 전체의 양으로 답함",
      ),
    );
  },
  check([p, d, n, k]) {
    const base = mulFrac(p, d, 1, n),
      extra = mulFrac(p, d, 1, n * k);
    const combined = subFrac(p, d, ...mulFrac(...base, n - k - 1, 1));
    const total = f(...combined);
    return proof(
      "더 받은 학생 전체 " +
        total +
        "리터, 더 받지 않은 다른 학생 한 명 " +
        f(...base) +
        "리터",
      f(...base),
      [f(...extra), f(...addFrac(...base, ...extra))],
      [total, f(...base)],
    );
  },
});

const twoBatches = family({
  key: "two-batches-recovered",
  lesson: 2,
  difficulty: "심화중",
  title: "한 통의 차이와 두 재료의 합으로 복원하는 양",
  insight:
    "한 통의 차를 같은 개수만큼 모아 전체 차로 바꾸고, 전체 합과 차에서 두 양을 복원한다.",
  prerequisites: ["e5-1-5-3-c1", "e5-2-2-1-c1"],
  prompt:
    "가 통에 만든 주스와 나 통에 만든 주스의 양을 합하면 $\\frac{@}{@}$리터입니다. 가 통에 든 주스와 나 통에 든 주스를 각각 병 $@$개에 남김없이 똑같이 나누어 담았더니, 가 통에서 나온 병 하나가 나 통에서 나온 병 하나보다 $\\frac{@}{@}$리터 더 많았습니다. 처음 가 통과 나 통에 든 주스의 양을 각각 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [7, 8, 3, 1, 16],
    [5, 6, 4, 1, 24],
    [9, 10, 5, 1, 30],
    [11, 12, 4, 1, 18],
  ],
  explain([s, d, n, p, e]) {
    const diff = f(p * n, e),
      doubled = f(s * e - p * n * d, d * e);
    const small = f(s * e - p * n * d, 2 * d * e),
      large = f(s * e + p * n * d, 2 * d * e);
    return solution(
      "가 통 " + large + "리터, 나 통 " + small + "리터",
      "두 통에서 나누어 담은 병 수가 같으므로 가 통에서 나온 병과 나 통에서 나온 병을 하나씩 짝지을 수 있다.",
      credit(
        "짝이 " +
          math(n) +
          "개이므로 한 짝의 차에 " +
          math(n) +
          "을 곱하면 두 통 전체의 차는 " +
          diff +
          "리터이다.",
        "전체 차를 구하려면 한 병의 차를 병 수만큼 모은다고 설명했다.",
        "한 병 차를 같은 수만큼 반복해 더해도 된다.",
        "한 병의 차를 그대로 두 통 전체의 차로 사용함",
      ),
      credit(
        "두 통의 합에서 차 " +
          diff +
          "리터를 빼면 나 통의 양을 두 번 더한 " +
          doubled +
          "리터가 된다.",
        "합에서 차를 빼면 작은 양이 두 번 남는다고 설명했다.",
        "두 양을 그린 막대에서 긴 쪽의 더 긴 부분만 지워도 된다.",
        "두 통의 합을 그대로 둘로 나눔",
      ),
      "나 통의 양을 구한 뒤 두 통의 차를 더하면 가 통의 양도 알 수 있다.",
      credit(
        "남은 양을 둘로 나눈 나 통은 " +
          small +
          "리터이고, 여기에 전체 차를 더한 가 통은 " +
          large +
          "리터이다.",
        "남은 양을 반으로 나누어 나 통의 양을 구했다.",
        "합에 차를 더해 가 통의 두 배를 먼저 구해도 된다.",
        "전체 차 대신 병 한 개의 차를 나 통에 더함",
      ),
    );
  },
  check([s, d, n, p, e]) {
    const per = mulFrac(s, d, 1, n);
    const bigPer = mulFrac(...addFrac(...per, p, e), 1, 2);
    const littlePer = subFrac(...per, ...bigPer);
    const large = f(...mulFrac(...bigPer, n, 1)),
      small = f(...mulFrac(...littlePer, n, 1));
    return proof(
      "가 통 " + large + "리터, 나 통 " + small + "리터",
      f(...mulFrac(p, e, n, 1)),
      f(...mulFrac(...littlePer, 2 * n, 1)),
      [small, large],
    );
  },
});

const markedCups = family({
  key: "two-marked-scales",
  lesson: 2,
  difficulty: "심화상",
  title: "서로 다른 눈금에 모두 맞는 컵 수",
  insight:
    "각 전체량을 고유한 눈금 간격의 개수로 바꾼 뒤, 두 나눗셈이 모두 온전한 눈금 칸으로 나오는 분할 수를 찾는다.",
  prerequisites: ["e5-1-2-3-c1", "e4-1-5-2-c1"],
  prompt:
    "가 주스 $\\frac{@}{@}$리터는 가 컵에, 나 주스 $\\frac{@}{@}$리터는 나 컵에 남김없이 똑같이 나누어 담습니다. 두 종류의 컵을 같은 개수로 준비하고 종류별로 적어도 두 컵을 사용합니다. 가 컵의 눈금 한 칸은 $\\frac{1}{@}$리터, 나 컵의 눈금 한 칸은 $\\frac{1}{@}$리터입니다. 두 종류 모두 주스의 높이가 눈금에 정확히 맞도록 담을 때, 한 종류에서 사용할 수 있는 컵의 개수를 모두 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [3, 4, 5, 6, 16, 36],
    [4, 7, 3, 5, 28, 40],
    [5, 8, 6, 7, 32, 35],
    [3, 5, 7, 9, 50, 36],
  ],
  explain([a, d, b, e, u, v]) {
    const red = (a * u) / d,
      blue = (b * v) / e;
    const first = range(2, red).filter((k) => red % k === 0);
    const valid = list(first.filter((k) => blue % k === 0));
    return solution(
      valid + "개",
      "컵마다 액면을 눈금에 맞추려면 각 컵이 온전한 눈금 칸 수만큼 받아야 한다.",
      credit(
        "가 주스 전체는 가 컵 눈금으로 " +
          math(red) +
          "칸이고, 나 주스 전체는 나 컵 눈금으로 " +
          math(blue) +
          "칸이다.",
        "두 주스 중 하나의 전체 양을 해당 눈금의 칸 수로 바꾸었다.",
        "분수를 눈금 간격과 같은 단위분수들의 합으로 나타내어 칸 수를 세어도 된다.",
        "두 종류의 컵에 한 가지 눈금 간격만 적용함",
      ),
      credit(
        "가 컵에 남김없이 담을 수 있는 컵 수는 " +
          math(red) +
          "의 약수 중 둘 이상인 " +
          list(first) +
          "이다.",
        "눈금 칸 수가 컵 수로 나누어떨어져야 함을 밝혔다.",
        "눈금 칸을 같은 줄 길이로 배열할 수 있는 줄 수를 찾아도 된다.",
        "눈금 칸 수의 배수를 컵 수 후보로 삼음",
      ),
      "나 컵도 같은 개수를 써야 하므로 위 후보에서 나 주스의 눈금 칸 수를 나누어떨어지게 하는 것만 남긴다.",
      credit(
        math(blue) +
          "도 나누어떨어지게 하는 후보는 " +
          valid +
          "이다. 따라서 가능한 컵 수를 모두 찾았다.",
        "후보 하나 이상을 나 컵의 눈금 칸 수로도 확인했다.",
        "두 칸 수의 최대공약수를 찾고 그 약수 중 둘 이상인 것을 모두 써도 된다.",
        "두 종류 중 어느 한쪽에서만 가능한 컵 수까지 포함함",
      ),
    );
  },
  check([a, d, b, e, u, v]) {
    const red = (a * u) / d,
      blue = (b * v) / e;
    const max = gcd(red, blue);
    const valid = list(range(2, max).filter((k) => max % k === 0));
    const first = list(
      range(2, red).filter((k) => Number.isInteger((a * u) / (d * k))),
    );
    return proof(valid + "개", [red, blue], first, [blue, valid]);
  },
});

const tableDispatch = family({
  key: "table-size-factor-pairs",
  lesson: 2,
  difficulty: "심화상",
  title: "같은 몫을 만드는 모둠 수와 모둠 인원",
  insight:
    "분수 단위로 전체 인원을 거꾸로 복원하고, 약수 짝을 모둠 인원 제한과 함께 확인해야 한다.",
  prerequisites: ["e5-1-4-3-c1", "e5-1-2-1-c1"],
  prompt:
    "시음용 음료 $\\frac{@}{@}$리터를 같은 인원으로 이루어진 여러 모둠에 남김없이 똑같이 나누어 주었습니다. 모둠마다 받은 음료를 다시 모둠원끼리 남김없이 똑같이 나누었더니 한 사람이 $\\frac{@}{@}$리터씩 받았습니다. 모둠은 $@$개 이상이고, 한 모둠의 인원은 전체 모둠 수보다 적어도 두 명 더 많습니다. 가능한 모둠 수와 한 모둠의 인원을 순서쌍으로 모두 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [3, 4, 1, 32, 3],
    [5, 6, 2, 72, 3],
    [3, 5, 3, 180, 3],
    [4, 7, 1, 70, 3],
  ],
  explain([a, d, p, e, min]) {
    const students = (a * e) / (d * p);
    const candidates = range(min, students).filter((k) => students % k === 0);
    const first = candidates.map((k) => [k, students / k]);
    const valid = pairs(first.filter(([k, size]) => size >= k + 2));
    return solution(
      valid,
      "모둠 인원이 같아 처음에 받은 양이 모둠마다 같으면, 끝에 받은 양도 학생마다 같다.",
      credit(
        "전체 음료를 한 사람 몫과 같은 분모로 나타내면 " +
          f(1, e) +
          "리터짜리 " +
          math((a * e) / d) +
          "개이다. 한 사람이 이런 조각을 " +
          math(p) +
          "개씩 받으므로 전체 학생은 " +
          math(students) +
          "명이다.",
        "전체 양과 한 사람 몫을 같은 분수 단위로 나타냈다.",
        "한 사람 몫을 여러 번 더해 전체 양이 되는 횟수를 세어도 된다.",
        "모둠 수와 무관하게 처음 몫을 한 사람 몫으로 사용함",
      ),
      credit(
        "모둠 인원이 모두 같으므로 모둠 수는 " +
          math(students) +
          "의 약수이다. 모둠 수가 " +
          math(min) +
          "개 이상인 경우를 모둠 수와 한 모둠 인원의 순서로 적으면 " +
          pairs(first) +
          "이다.",
        "전체 인원이 되는 약수 짝을 하나 이상 찾았다.",
        "모둠 수를 하나씩 늘리며 학생을 똑같이 몇 명씩 넣을 수 있는지 확인해도 된다.",
        "모둠 수와 한 모둠의 인원을 더하여 전체 인원과 같게 함",
      ),
      "각 짝에서 한 모둠의 인원과 전체 모둠 수의 차를 확인한다.",
      credit(
        "한 모둠 인원이 모둠 수보다 두 명 이상 많은 짝만 골라 보면 " +
          valid +
          "이다. 약수인 모둠 수를 모두 확인했으므로 이 밖에는 없다.",
        "모둠 수와 한 모둠 인원의 차 조건을 후보 하나 이상에서 확인했다.",
        "작은 약수부터 짝을 적다가 한 모둠의 인원이 모둠 수보다 두 명 이상 크지 않게 되는 곳에서 멈춰도 된다.",
        "모둠 수와 한 모둠 인원의 순서를 바꾸어 답에 넣음",
      ),
    );
  },
  check([a, d, p, e, min]) {
    const students = range(1, e).find((k) => k * p * d === a * e)!;
    const first = range(1, students)
      .flatMap((size) => {
        const count = students / size;
        return Number.isInteger(count) && count >= min ? [[count, size]] : [];
      })
      .reverse();
    const valid = pairs(first.filter(([count, size]) => size - count >= 2));
    return proof(valid, [p, students], pairs(first), valid);
  },
});

export const fractionUnits = [
  wholePiecesFirst,
  offsetMarks,
  guestTaste,
  twoBatches,
  markedCups,
  tableDispatch,
];
