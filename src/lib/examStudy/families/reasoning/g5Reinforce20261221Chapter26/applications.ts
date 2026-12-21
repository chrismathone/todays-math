import {
  add,
  divide,
  eq,
  family,
  list,
  m,
  mark,
  only,
  proof,
  range,
  requireCondition,
  response,
  sub,
  sum,
  times,
} from "./shared";

const meanToTotal = "e5-2-6-1-c2";
const inverse = "e3-1-3-2-c1";

const sharedVolunteers = family({
  key: "shared-volunteers",
  lesson: 2,
  difficulty: "심화하",
  title: "두 명단에 올린 안내원을 한 번만 센 평균",
  insight:
    "인력 명단이 겹칠 때 평균에서 되찾은 합과 사람 수 모두에서 공통 기록을 한 번씩 뺀다.",
  prerequisites: [meanToTotal, "e4-1-5-1-c1"],
  prompt:
    "과학관에서 안내원마다 하루에 안내한 손님 수를 하나씩 기록했다. 전시실 명단에 있는 $@$명의 기록은 평균 $@$명, 체험실 명단에 있는 $@$명의 기록은 평균 $@$명이다. 두 명단에 모두 있는 안내원은 $@$명으로, 그들의 기록을 합하면 손님 $@$명이다. 같은 안내원의 기록은 두 명단에 똑같이 적혀 있다. 두 명단에 이름이 있는 서로 다른 안내원 전체의 수와 이들의 기록 평균을 구하고 풀이를 쓰시오.",
  editions: [
    [5, 10, 4, 6, 2, 18],
    [4, 10, 3, 9, 1, 7],
    [3, 13, 5, 10, 1, 12],
    [6, 13, 3, 8, 2, 18],
  ],
  explain([n, a, k, b, over, repeated]) {
    const total = n * a + k * b - repeated,
      people = n + k - over;
    return response(
      `안내원 ${m(people)}명, 한 사람의 평균 안내 손님 수 ${m(total / people)}명`,
      mark(
        `각 명단의 평균에 그 명단의 안내원 수를 곱하면 기록의 합이 나온다. 전시실 명단은 손님 ${times(a, n)}명, 체험실 명단은 손님 ${times(b, k)}명이다.`,
        "한 명단에서라도 평균을 기록의 합으로 바꾸었다.",
        "평균만큼 안내한 것으로 고르게 바꾸어 사람 수만큼 더해도 된다.",
        "두 명단의 평균을 그대로 더했다.",
      ),
      mark(
        `두 명단을 더하면 공통 안내원 ${m(over)}명의 이름이 두 번씩 세어진다. 한 번씩만 세면 안내원은 ${eq(n + "+" + k + "-" + over, people)}명이다.`,
        "이름이 두 명단에 모두 있는 사람을 찾고 중복임을 밝혔다.",
        "공통 안내원을 한쪽 명단에서 지운 뒤 남은 사람을 세어도 된다.",
        "공통 안내원을 두 명단에서 모두 지웠다.",
      ),
      mark(
        `그 안내원들이 기록한 손님 ${m(repeated)}명도 두 번씩 세어진다. 그 양을 한 번 빼면 손님 수의 합은 ${eq(n * a + "+" + k * b + "-" + repeated, total)}명이다. 이 합을 서로 다른 안내원 수로 나누면 한 사람의 평균 안내 손님 수는 ${divide(total, people)}명이다.`,
        "중복된 손님 수만 한 번 빼 전체 합을 구했다.",
        "공통 안내원 부분과 각 명단에만 있는 부분의 합을 따로 더해도 된다.",
        "사람 수의 중복만 고치고 기록의 합에서는 빼지 않았다.",
      ),
    );
  },
  check([n, a, k, b, over, repeated]) {
    requireCondition(
      over > 0 && over < Math.min(n, k) && repeated < Math.min(n * a, k * b),
    );
    const onlyA = n * a - repeated,
      onlyB = k * b - repeated;
    const total = sum([onlyA, onlyB, repeated]),
      people = sum([n - over, k - over, over]);
    return proof(
      `안내원 ${m(people)}명, 한 사람의 평균 안내 손님 수 ${m(total / people)}명`,
      [`=${onlyA + repeated}$`, `=${onlyB + repeated}$`],
      [m(over), `=${people}$`],
      [m(repeated), `=${total}$`, `=${total / people}$`],
    );
  },
});

const oneWayTransfer = family({
  key: "one-way-transfer",
  lesson: 2,
  difficulty: "심화하",
  title: "사람을 한쪽으로 옮긴 뒤 같아진 두 모둠 평균",
  insight:
    "한 명이 이동해도 공동 총점과 인원은 그대로이므로 공동 평균을 구한 다음 커진 모둠의 총점에서 옮긴 사람의 점수를 찾는다.",
  prerequisites: [meanToTotal, inverse, "e4-1-6-4-c2"],
  prompt:
    "점수 활동을 한 가 모둠 $@$명의 평균은 $@$점이고 나 모둠 $@$명의 평균은 $@$점이다. 가 모둠에서 옮길 수 있는 사람은 점수가 각각 $@, @, @$점인 세 사람뿐이다. 세 사람 중 한 명이 자기 점수 기록을 그대로 갖고 나 모둠으로 옮겼더니 두 모둠의 평균이 같아졌다. 옮긴 사람의 점수와 두 모둠의 새 평균을 구하고, 그 사람을 고르는 까닭을 설명하시오.",
  editions: [
    [5, 12, 3, 4, 24, 11, 15],
    [6, 9, 3, 12, 6, 8, 4],
    [4, 14, 6, 9, 12, 23, 16],
    [4, 17, 8, 11, 11, 17, 29],
  ],
  explain([n, a, k, b, ...choices]) {
    const total = n * a + k * b,
      average = total / (n + k);
    const next = (k + 1) * average,
      score = next - k * b;
    return response(
      `옮긴 사람 ${m(score)}점, 새 평균 ${m(average)}점`,
      mark(
        `옮기기 전 가 모둠의 총점은 ${times(a, n)}점, 나 모둠의 총점은 ${times(b, k)}점이다. 한 사람이 자기 기록을 갖고 옮겨도 전체 사람 수 ${m(n + k)}명과 총점 ${add(n * a, k * b)}점은 변하지 않는다.`,
        "한 모둠의 총점을 되찾았거나 전체 인원과 총점이 그대로임을 설명했다.",
        "옮기는 기록을 한 모둠에서 뺀 만큼 다른 모둠에 더한다고 설명해도 된다.",
        "가 모둠에서 빠지는 점수를 두 모둠의 전체 총점에서도 뺐다.",
      ),
      mark(
        `옮긴 뒤 두 모둠의 평균이 같으므로 두 모둠 전체의 평균도 그 값이어야 한다. 따라서 두 모둠의 새 평균은 ${divide(total, n + k)}점이다. 나 모둠은 이제 ${m(k + 1)}명이므로 총점이 ${times(average, k + 1)}점이어야 한다.`,
        "새 공통 평균을 전체 인원과 총점으로 구했다.",
        "옮긴 뒤 가 모둠의 필요 총점을 구해도 된다.",
        "처음 두 모둠의 평균을 더하여 둘로 나누었다.",
      ),
      mark(
        `나 모둠의 총점이 늘어난 양은 ${sub(next, k * b)}점이다. 옮길 수 있는 ${list(choices)}점 중 이 점수만 가능하다. 이 점수를 가 모둠에서 빼면 총점이 ${sub(n * a, score)}점이고, 남은 ${m(n - 1)}명의 평균도 ${divide(n * a - score, n - 1)}점이 된다.`,
        "나 모둠의 총점 변화로 옮긴 사람의 점수를 찾았다.",
        "세 사람을 한 명씩 옮겨 두 모둠의 새 평균이 일치하는지 비교해도 된다.",
        "한 사람의 이동인데 두 모둠의 인원수를 그대로 두었다.",
      ),
    );
  },
  check([n, a, k, b, ...choices]) {
    requireCondition(
      n > 1 &&
        k > 0 &&
        choices.length === 3 &&
        new Set(choices).size === 3 &&
        n * a >= sum(choices),
    );
    const score = only(
      choices.filter((v) => (n * a - v) * (k + 1) === (k * b + v) * (n - 1)),
    );
    const average = (n * a - score) / (n - 1);
    return proof(
      `옮긴 사람 ${m(score)}점, 새 평균 ${m(average)}점`,
      [`=${n * a}$`, `=${k * b}$`, m(n + k)],
      [`=${average}$`, `=${k * b + score}$`],
      [`=${score}$`, list(choices), `=${n * a - score}$`],
    );
  },
});

const overlapMinimax = family({
  key: "overlap-minimax",
  lesson: 2,
  difficulty: "심화상",
  title: "겹친 두 평균에서 하루 최고량을 가장 낮추기",
  insight:
    "두 기록에서 빠진 각각의 합을 되찾고, 포장 단위로 제한한 후보에서 월요일이 늘 때 화요일이 줄어드는 것을 이용해 최고량을 낮춘다.",
  prerequisites: [meanToTotal, "e5-1-2-1-c2", "e5-2-1-2-c3"],
  prompt:
    "작업실에서 월요일, 화요일, 수요일마다 배지를 한 개 이상 만들었다. 첫 보고서에는 월요일, 화요일과 지난 금요일의 기록이 들어 있다. 지난 금요일에는 $@$개를 만들었고 첫 보고서의 하루 평균은 $@$개이다. 둘째 보고서에는 화요일, 수요일과 지난 목요일의 기록이 들어 있다. 지난 목요일에는 $@$개를 만들었고 둘째 보고서의 하루 평균은 $@$개이다. 월요일의 배지는 봉지마다 $@$개씩 담았고 남은 배지는 없었다. 월요일부터 수요일까지 세 날 중 가장 많이 만든 날의 개수가 가능한 한 작아지도록 하려 한다. 이때 세 날의 기록을 요일 순서대로 쓰고, 그보다 작은 최고량은 가능하지 않은 까닭을 설명하시오.",
  editions: [
    [9, 16, 3, 12, 7],
    [5, 16, 6, 15, 3],
    [8, 17, 10, 15, 6],
    [3, 13, 12, 14, 3],
  ],
  explain([p, a, q, b, k]) {
    const left = 3 * a - p,
      right = 3 * b - q,
      gap = left - right;
    const monday = range(1, left - 1).filter((x) => x % k === 0 && x > gap);
    const before = monday.filter((x) => 2 * x <= left).at(-1)!;
    const after = monday.find((x) => 2 * x > left)!;
    const best = left - before < after ? before : after;
    const tuesday = left - best,
      wednesday = right - tuesday;
    const highest = Math.max(best, tuesday);
    return response(
      `월요일부터 ${list([best, tuesday, wednesday])}개, 가장 작은 최고량 ${m(highest)}개`,
      mark(
        `첫 보고서의 총량은 ${times(a, 3)}개이므로 월요일과 화요일의 합은 ${sub(3 * a, p)}개이다. 둘째 보고서의 총량은 ${times(b, 3)}개이므로 화요일과 수요일의 합은 ${sub(3 * b, q)}개이다. 두 합에 화요일이 모두 들어 있어 월요일은 수요일보다 ${sub(left, right)}개 많다.`,
        "보고서 하나에서 이미 아는 날의 양을 빼 두 날의 합을 구했다.",
        "각 보고서에서 평균만큼 세 번 더해 전체를 되찾아도 된다.",
        "지난 목요일과 지난 금요일의 기록을 같은 양으로 보았다.",
      ),
      mark(
        `수요일이 한 개 이상이려면 월요일이 ${m(gap)}개보다 많아야 하고, 화요일이 한 개 이상이려면 월요일이 ${m(left)}개보다 적어야 한다. 봉지 조건을 만족하는 월요일 양은 ${list(monday)}개이다. 수요일은 월요일보다 작으므로 최고량은 월요일과 화요일만 비교하면 된다.`,
        "두 다른 날이 한 개 이상임을 이용해 월요일의 범위나 배수 후보를 맞게 구했다.",
        "월요일의 각 배수에 맞춰 화요일과 수요일을 직접 써도 된다.",
        "월요일이 수요일보다 많다는 조건을 빼고 화요일과 수요일만 비교했다.",
      ),
      mark(
        `월요일 개수의 두 배가 두 날의 합인 ${m(left)}개 이하이면 화요일이 월요일과 같거나 더 많다. 이쪽 후보에서는 월요일이 커질수록 화요일이 작아져, 월요일 ${m(before)}개에서의 화요일 ${sub(left, before)}개가 그쪽의 가장 작은 최고량이다. 두 배가 ${m(left)}개보다 큰 쪽에서는 월요일 자체가 더 많으므로 그쪽의 가장 작은 월요일 후보 ${m(after)}개가 최고량을 가장 낮춘다. 두 값을 비교하면 최고량 ${m(highest)}개가 가장 작고, 그때 월요일은 ${m(best)}개이다. 화요일은 ${sub(left, best)}개, 수요일은 ${sub(right, tuesday)}개이다.`,
        "두 후보 구간을 비교해 최솟값을 설명했거나 모든 후보의 최고량을 맞게 비교했다.",
        "모든 월요일 후보에서 세 날의 최고량을 직접 비교해도 된다.",
        "배수 조건을 지키지 않고 두 날의 합을 그대로 반으로 나눴다.",
      ),
    );
  },
  check([p, a, q, b, k]) {
    const rows = range(1, Math.min(3 * a - p, 3 * b - q) - 1).flatMap((y) => {
      const x = 3 * a - p - y,
        z = 3 * b - q - y;
      return x % k === 0 ? [[x, y, z]] : [];
    });
    const best = only(
      rows.filter((row) =>
        rows.every((other) => Math.max(...row) <= Math.max(...other)),
      ),
    );
    const high = Math.max(...best),
      left = best[0] + best[1],
      right = best[1] + best[2];
    requireCondition(left > right);
    return proof(
      `월요일부터 ${list(best)}개, 가장 작은 최고량 ${m(high)}개`,
      [`=${left}$`, `=${right}$`, `=${left - right}$`],
      [
        m(left - right),
        m(left),
        list(rows.map((row) => row[0]).sort((x, y) => x - y)),
      ],
      [m(high), m(best[0]), `=${best[1]}$`, `=${best[2]}$`],
    );
  },
});

export const applicationFamilies = [
  sharedVolunteers,
  oneWayTransfer,
  overlapMinimax,
];
