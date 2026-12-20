import { addFrac, mulFrac, subFrac } from "@/lib/elementary/math";
import { requireCondition } from "../foundations/shared";
import {
  credit,
  f,
  family,
  list,
  math,
  proof,
  range,
  raw,
  solution,
} from "./shared";

const reserveFirst = family({
  key: "reserve-before-sharing",
  lesson: 3,
  difficulty: "심화하",
  title: "미리 덜어 둔 양을 빼고 나누는 반죽",
  insight:
    "나누기 전 공용으로 덜어 둔 양을 빼려면 자연수 부분에서 받아내림한 뒤 남은 대분수를 나누어야 한다.",
  prerequisites: ["e4-2-1-4-c2", "e3-2-4-5-c2"],
  prompt:
    "반죽 $@\\frac{@}{@}$킬로그램 중 $@\\frac{@}{@}$킬로그램을 시범 수업용으로 따로 덜어 둡니다. 나머지 반죽을 모둠 $@$개에 남김없이 똑같이 나누어 줄 때, 한 모둠이 받는 반죽의 양을 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [7, 2, 5, 2, 4, 5, 3],
    [9, 1, 4, 3, 3, 4, 4],
    [6, 1, 6, 2, 5, 6, 5],
    [8, 2, 7, 3, 5, 7, 3],
  ],
  explain([w, p, d, v, q, e, n]) {
    const rest = (w - v) * d + p - q;
    const remaining = f(rest, d),
      units = f(rest, d * n);
    return solution(
      units + "킬로그램",
      "시범 수업용 반죽은 모둠에 나누어 주는 양에 들어가지 않는다.",
      credit(
        "두 대분수의 분수 부분은 " +
          f(p, d) +
          "가 " +
          f(q, e) +
          "보다 작다. 처음 반죽의 자연수 부분에서 " +
          math(1) +
          "킬로그램을 가져와 " +
          f(1, d) +
          "킬로그램짜리 " +
          math(d) +
          "개로 바꾼다.",
        "분수 부분을 바로 뺄 수 없어 받아내림이 필요하다고 판단했다.",
        "두 대분수를 같은 분모의 가분수로 고쳐도 된다.",
        "분수 부분의 큰 수에서 작은 수를 빼어 나머지를 구함",
      ),
      credit(
        "받아내림한 자연수 부분과 분수 부분에서 시범 수업용을 각각 빼면 " +
          remaining +
          "킬로그램이 남는다.",
        "자연수 부분이나 분수 부분 중 하나를 정확히 뺐다.",
        "같은 단위분수 조각으로 센 두 반죽의 조각 수를 빼도 된다.",
        "받아내림을 하고서도 자연수 부분의 양을 줄이지 않음",
      ),
      "남은 대분수를 같은 크기의 조각 수로 보면 모둠별로 같은 양을 나누기 쉽다.",
      credit(
        "남은 양은 " +
          f(1, d) +
          "킬로그램짜리 " +
          math(rest) +
          "개이다. 이를 " +
          math(n) +
          "모둠에 똑같이 나누면 한 모둠에 " +
          units +
          "킬로그램씩 돌아간다.",
        "남은 반죽을 모둠 수로 나누는 식을 세웠다.",
        "한 모둠의 몫을 모둠 수만큼 더한 뒤 시범 수업용을 합해 처음 양을 확인해도 된다.",
        "시범 수업용을 빼기 전의 양을 나눔",
      ),
    );
  },
  check([w, p, d, v, q, e, n]) {
    const remaining = subFrac(w * d + p, d, v * e + q, e);
    const units = f(...mulFrac(...remaining, 1, n));
    return proof(
      units + "킬로그램",
      [f(p, d), f(q, e), f(1, d)],
      f(...remaining),
      [n, units],
    );
  },
});

const pairedPieces = family({
  key: "one-piece-or-two",
  lesson: 3,
  difficulty: "심화하",
  title: "한 조각 끈과 두 조각을 이은 끈의 길이",
  insight:
    "서로 다른 대분수 전체를 나눈 뒤 완성품 하나에 들어가는 조각 수를 반영해 비교한다.",
  prerequisites: ["e3-2-4-5-c2", "e5-1-5-3-c1"],
  prompt:
    "가 끈 $@\\frac{@}{@}$미터를 $@$조각으로, 나 끈 $@\\frac{@}{@}$미터를 $@$조각으로 각각 남김없이 똑같이 자릅니다. 가 조각 한 개로 만든 끈과 나 조각 두 개를 겹치지 않게 이어 만든 끈 중 어느 쪽이 더 긴지, 두 길이의 차는 얼마인지 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [7, 2, 3, 4, 5, 1, 2, 6],
    [8, 1, 2, 5, 7, 1, 4, 8],
    [9, 3, 5, 4, 8, 1, 3, 7],
    [7, 1, 4, 6, 6, 2, 5, 9],
  ],
  explain([w, p, d, n, v, q, e, m]) {
    const first = w * d + p,
      second = v * e + q;
    const a = f(first, d * n),
      b = f(second, e * m),
      joined = f(2 * second, e * m);
    const difference = first * e * m - 2 * second * d * n;
    requireCondition(difference !== 0);
    const gap = f(Math.abs(difference), d * n * e * m);
    const name =
      difference > 0 ? "가 조각 한 개로 만든 끈" : "나 조각 두 개를 이은 끈";
    return solution(
      name + ", " + gap + "미터",
      "두 완성품에 들어가는 조각의 개수가 다르므로 한 조각의 길이를 각각 구한 뒤 이어 붙인 길이를 계산한다.",
      credit(
        "가 끈은 " +
          math(raw(first, d)) +
          "미터이므로 " +
          math(n) +
          "등분하면 한 조각이 " +
          a +
          "미터이다.",
        "가 끈의 대분수를 가분수로 나타냈다.",
        "가 끈의 자연수 부분과 분수 부분을 따로 나누어 더해도 된다.",
        "가 끈의 분수 부분에만 나눗셈을 했다.",
      ),
      credit(
        "나 끈의 한 조각은 " +
          math(raw(second, e)) +
          "미터를 " +
          math(m) +
          "등분한 " +
          b +
          "미터이다. 두 조각을 겹치지 않게 이으면 " +
          joined +
          "미터이다.",
        "나 끈의 한 조각 길이를 구했다.",
        "나 끈 전체에서 두 조각의 몫에 해당하는 양을 직접 구해도 된다.",
        "나 조각 한 개의 길이만 완성품 길이로 사용함",
      ),
      "두 완성품의 길이를 같은 분모로 나타내면 분자로 크기를 비교할 수 있다.",
      credit(
        "긴 쪽은 " +
          name +
          "이다. 긴 길이에서 짧은 길이를 빼면 " +
          gap +
          "미터이다.",
        "어느 완성품이 더 긴지 바르게 판단했다.",
        "두 길이를 같은 작은 단위의 조각 수로 나타내고 조각 수의 차를 구해도 된다.",
        "처음 끈 두 가닥의 길이 차를 답함",
      ),
    );
  },
  check([w, p, d, n, v, q, e, m]) {
    const first = addFrac(w, 1, p, d),
      second = addFrac(v, 1, q, e);
    const one = mulFrac(...first, 1, n),
      two = mulFrac(...second, 2, m);
    const [difference, denominator] = subFrac(...one, ...two);
    requireCondition(difference !== 0);
    const gap = f(Math.abs(difference), denominator);
    const name =
      difference > 0 ? "가 조각 한 개로 만든 끈" : "나 조각 두 개를 이은 끈";
    return proof(
      name + ", " + gap + "미터",
      [math(raw(w * d + p, d)), f(...one)],
      [f(...mulFrac(...second, 1, m)), f(...two)],
      [name, gap],
    );
  },
});

const lineMark = family({
  key: "marked-maximum-share",
  lesson: 3,
  difficulty: "심화중",
  title: "선택할 수 있는 눈금 중 가장 큰 공평한 몫",
  insight:
    "정확한 대분수 나눗셈의 몫을 기준으로 눈금 후보를 끼워 비교하고, 선택한 눈금의 실제 총량으로 남은 양을 구한다.",
  prerequisites: ["e3-2-4-5-c2", "e5-1-4-4-c2"],
  prompt:
    "꿀 $@\\frac{@}{@}$리터를 병 $@$개에 같은 양씩 담습니다. 병의 첫 눈금은 $0$이고, 눈금은 $\\frac{1}{@}$리터마다 표시되어 있어 눈금에 정확히 맞는 양만 담을 수 있습니다. 각 병에 담을 수 있는 가장 많은 양과 다 담고 남는 꿀의 양을 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [5, 1, 3, 4, 5],
    [7, 1, 4, 5, 3],
    [8, 2, 5, 5, 4],
    [10, 1, 6, 6, 5],
  ],
  explain([w, p, d, n, e]) {
    const top = w * d + p,
      exact = f(top, d * n),
      marks = Math.floor((top * e) / (d * n));
    const per = f(marks, e),
      next = f(marks + 1, e),
      used = f(n * marks, e),
      rest = f(top * e - n * marks * d, d * e);
    return solution(
      "한 병 " + per + "리터, 남은 꿀 " + rest + "리터",
      "꿀을 모두 같은 양으로 나눌 수 있다고 생각하고, 먼저 눈금과 관계없는 최대 몫을 구한다.",
      credit(
        "대분수를 " +
          f(1, d) +
          "리터짜리 " +
          math(top) +
          "개의 양으로 바꾸어 병 " +
          math(n) +
          "개에 나누면 최대 몫은 " +
          exact +
          "리터이다.",
        "원래 양을 가분수로 올바르게 바꾸었다.",
        "자연수 부분과 분수 부분의 몫을 각각 구하여 더해도 된다.",
        "병의 수로 분수 부분만 나눔",
      ),
      credit(
        "최대 몫은 눈금 " +
          per +
          "리터보다 크고 바로 다음 눈금 " +
          next +
          "리터보다 작다. 따라서 한 병에는 " +
          per +
          "리터까지 담을 수 있다.",
        "최대 몫 이하인 눈금을 찾았다.",
        "각 눈금까지 모든 병을 채우는 데 필요한 양을 전체와 비교해도 된다.",
        "더 가까운 눈금이면 최대 몫을 넘더라도 사용할 수 있다고 판단함",
      ),
      "실제로 사용한 꿀은 눈금에 맞춘 양을 병 수만큼 모은 양이다.",
      credit(
        "사용한 양은 " +
          used +
          "리터이므로 처음 양에서 빼면 " +
          rest +
          "리터가 남는다.",
        "선택한 한 병의 양에 병 수를 곱했다.",
        "한 병의 최대 몫과 선택한 눈금의 차를 모든 병에 대하여 더해도 된다.",
        "눈금 때문인 한 병의 남는 양을 전체의 남는 양으로 답함",
      ),
    );
  },
  check([w, p, d, n, e]) {
    const top = w * d + p;
    const marks = range(1, (w + 1) * e)
      .filter((k) => k * n * d <= top * e)
      .at(-1)!;
    const per = f(marks, e),
      rest = f(...subFrac(top, d, marks * n, e));
    return proof(
      "한 병 " + per + "리터, 남은 꿀 " + rest + "리터",
      [top, f(top, d * n)],
      [per, f(marks + 1, e)],
      [f(marks * n, e), rest],
    );
  },
});

const lostAndFewer = family({
  key: "loss-and-fewer-recipients",
  lesson: 3,
  difficulty: "심화중",
  title: "줄어든 재료와 줄어든 모둠 수를 함께 비교하기",
  insight:
    "빠진 모둠이 처음에 받을 양과 실제 손실을 비교해 남은 모둠의 몫이 늘지 줄지 판단한다.",
  prerequisites: ["e3-2-4-5-c2", "e5-1-5-4-c1"],
  prompt:
    "점토 $@\\frac{@}{@}$킬로그램을 모둠 $@$개에 남김없이 똑같이 나누어 줄 계획이었습니다. 그런데 점토 $@\\frac{@}{@}$킬로그램을 쓰지 못하게 되었고, 모둠 $@$개가 수업을 취소했습니다. 남은 점토를 남은 모둠에게 남김없이 똑같이 나누어 주면, 한 모둠의 몫은 처음 계획보다 얼마나 늘거나 줄어드는지 풀이 과정과 답을 쓰시오.",
  editions: [
    [11, 2, 3, 6, 2, 1, 2, 2],
    [10, 3, 4, 5, 3, 1, 2, 1],
    [13, 1, 2, 8, 3, 3, 4, 3],
    [14, 3, 5, 7, 3, 1, 4, 1],
  ],
  explain([w, p, d, n, v, q, e, k]) {
    const top = w * d + p,
      lost = v * e + q,
      base = f(top, d * n);
    const released = f(top * k, d * n),
      delta = top * k * e - lost * d * n;
    const gain = delta > 0,
      amount = f(Math.abs(delta), d * n * e);
    const change = f(Math.abs(delta), d * n * e * (n - k)),
      word = gain ? "늘어난다" : "줄어든다";
    return solution(
      change + "킬로그램 " + word + ".",
      "빠진 모둠에게 갈 몫과 실제로 없어지는 양을 비교하면, 남은 모둠 전체의 몫이 어느 쪽으로 달라지는지 알 수 있다.",
      credit(
        "처음의 전체 양을 " +
          math(n) +
          "모둠에 나누면 한 모둠의 몫은 " +
          base +
          "킬로그램이다.",
        "대분수를 단위분수의 개수로 바꾸었다.",
        "자연수 부분의 몫과 분수 부분의 몫을 구하여 더해도 된다.",
        "처음 양을 줄어든 모둠 수로 나눔",
      ),
      credit(
        "수업을 취소한 모둠에 갈 예정이던 점토는 " +
          released +
          "킬로그램인데, 실제로 잃은 점토는 " +
          f(lost, e) +
          "킬로그램이다. 그러므로 남은 모둠 전체의 몫은 " +
          amount +
          "킬로그램 " +
          word +
          ".",
        "취소한 모둠이 받을 예정이던 점토를 모두 구했다.",
        "남은 모둠이 받을 예정이던 총량과 실제 남은 양을 직접 비교해도 된다.",
        "모둠 수나 점토 양 중 한 가지만 줄었다고 보고 증가 또는 감소를 판단함",
      ),
      "전체에서 달라진 반죽의 양은 수업을 계속하는 모둠이 똑같이 나누어 부담하거나 받는다.",
      credit(
        "달라진 양을 남은 " +
          math(n - k) +
          "모둠으로 나누면 한 모둠의 몫은 " +
          change +
          "킬로그램 " +
          word +
          ".",
        "변화량을 남은 모둠 수로 나누는 식을 세웠다.",
        "두 경우의 한 모둠 몫을 따로 구해 차를 비교해도 된다.",
        "남은 모둠 대신 처음 모둠 수로 변화량을 나눔",
      ),
    );
  },
  check([w, p, d, n, v, q, e, k]) {
    const top = w * d + p,
      lost = v * e + q;
    const base = mulFrac(top, d, 1, n);
    const newShare = mulFrac(...subFrac(top, d, lost, e), 1, n - k);
    const [diff, de] = subFrac(...newShare, ...base);
    const word = diff > 0 ? "늘어난다" : "줄어든다";
    const change = f(Math.abs(diff), de);
    return proof(
      change + "킬로그램 " + word + ".",
      f(...base),
      [
        f(...mulFrac(...base, k, 1)),
        f(lost, e),
        f(Math.abs(diff) * (n - k), de),
      ],
      [n - k, change],
    );
  },
});

const lengthReadings = family({
  key: "two-quotient-readings",
  lesson: 3,
  difficulty: "심화상",
  title: "두 몫의 범위로 좁혀 가는 원래 길이",
  insight:
    "조각 수가 다른 두 나눗셈의 결과 범위를 전체량으로 각각 되돌려 공통 범위 안의 눈금만 남긴다.",
  prerequisites: ["e5-2-2-1-c1", "e5-1-4-4-c2"],
  prompt:
    "끈의 길이는 $\\frac{1}{@}$미터의 자연수 배입니다. 이 끈을 $@$등분한다고 생각하면 한 조각의 길이는 $\\frac{@}{4}$미터 이상 $\\frac{@}{4}$미터 미만입니다. 같은 끈을 $@$등분한다고 생각하면 한 조각의 길이는 $\\frac{@}{4}$미터 이상 $\\frac{@}{4}$미터 미만입니다. 이 조건에 맞는 끈의 길이를 모두 구하고, 자연수가 아닌 길이는 대분수로 나타내시오. 풀이 과정을 함께 쓰시오.",
  editions: [
    [6, 5, 3, 4, 6, 2, 3],
    [4, 7, 3, 4, 9, 2, 3],
    [4, 6, 5, 6, 7, 4, 5],
    [3, 8, 5, 6, 9, 4, 5],
  ],
  explain([d, n, a, b, m, c, e]) {
    const low = Math.max(n * a, m * c),
      high = Math.min(n * b, m * e);
    const first = Math.ceil((low * d) / 4),
      last = Math.ceil((high * d) / 4) - 1;
    const answer = range(first, last)
      .map((k) => f(k, d))
      .join(", ");
    return solution(
      answer + "미터",
      "한 조각의 길이를 조각 수만큼 모으면 끈의 전체 길이가 된다.",
      credit(
        math(n) +
          "등분할 때의 기록을 전체 길이로 바꾸면 " +
          f(n * a, 4) +
          "미터 이상 " +
          f(n * b, 4) +
          "미터 미만이다.",
        "첫 기록의 한쪽 끝에 조각 수를 곱하여 전체 길이의 경계를 구했다.",
        "첫 기록의 양쪽 끝을 각각 같은 횟수만큼 더해도 된다.",
        "한 조각 길이 범위를 전체 길이의 범위로 그대로 사용함",
      ),
      credit(
        math(m) +
          "등분할 때 같은 방법을 적용하면 " +
          f(m * c, 4) +
          "미터 이상 " +
          f(m * e, 4) +
          "미터 미만이다. 두 기록을 모두 만족하는 전체 길이는 " +
          f(low, 4) +
          "미터 이상 " +
          f(high, 4) +
          "미터 미만이다.",
        "두 번째 기록의 전체 길이 범위를 구했다.",
        "두 범위를 수직선에 그린 뒤 겹치는 부분을 표시해도 된다.",
        "두 범위 중 어느 하나에만 들어도 된다고 생각함",
      ),
      "끈의 길이는 이 범위 안에서도 자의 눈금 간격에 해당하는 값만 가능하다.",
      credit(
        f(1, d) +
          "미터짜리 조각 수로 세면 " +
          math(first) +
          "개부터 " +
          math(last) +
          "개까지이다. 차례대로 길이로 적으면 " +
          answer +
          "미터이다.",
        "공통 범위에서 눈금 간격에 맞는 길이를 하나 이상 구했다.",
        "눈금 간격의 배수를 차례대로 쓰면서 위 경계에 닿기 전에 멈춰도 된다.",
        "미만인 경계에 해당하는 길이를 답에 포함함",
      ),
    );
  },
  check([d, n, a, b, m, c, e]) {
    const allowed = range(1, Math.ceil((n * b * d) / 4)).filter(
      (k) =>
        4 * k >= n * d * a &&
        4 * k < n * d * b &&
        4 * k >= m * d * c &&
        4 * k < m * d * e,
    );
    const answer = allowed.map((k) => f(k, d)).join(", ");
    return proof(
      answer + "미터",
      [f(n * a, 4), f(n * b, 4)],
      [
        f(m * c, 4),
        f(m * e, 4),
        f(Math.max(n * a, m * c), 4),
        f(Math.min(n * b, m * e), 4),
      ],
      [allowed[0], allowed.at(-1)!, answer],
    );
  },
});

function cutCounts(
  total: number,
  den: number,
  max: number,
  a: number,
  b: number,
) {
  return range(3, max).filter((count) => {
    const first = Math.ceil((a * den * count) / (4 * total));
    return first < count && 4 * first * total <= b * den * count;
  });
}

const mountingWindows = family({
  key: "two-cut-windows",
  lesson: 3,
  difficulty: "심화상",
  title: "두 지정 구간을 모두 지나는 등분의 절단선",
  insight:
    "대분수를 나눈 몫의 몇 배가 각 지정 구간에 들어오는지 후보별로 확인하고 두 구간의 공통 후보 중 최댓값을 정한다.",
  prerequisites: ["e3-2-4-5-c2", "e5-1-4-4-c2"],
  prompt:
    "길이 $@\\frac{@}{@}$미터인 장식 띠를 똑같은 길이의 조각으로 자릅니다. 만들 수 있는 조각은 최대 $@$개입니다. 띠의 왼쪽 끝에서 잰 거리가 $\\frac{@}{4}$미터 이상 $\\frac{@}{4}$미터 이하인 첫 구간과 $\\frac{@}{4}$미터 이상 $\\frac{@}{4}$미터 이하인 둘째 구간에 자르는 자리가 각각 적어도 한 곳 있어야 합니다. 두 구간의 조건을 모두 만족하는 최대 조각 수와 그때 한 조각의 길이를 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [5, 1, 2, 9, 4, 5, 13, 14],
    [5, 2, 3, 9, 4, 6, 11, 12],
    [5, 3, 4, 9, 5, 7, 13, 15],
    [5, 1, 5, 9, 4, 5, 12, 13],
  ],
  explain([w, p, d, max, a, b, c, e]) {
    const total = w * d + p;
    const first = cutCounts(total, d, max, a, b);
    const second = cutCounts(total, d, max, c, e);
    const matches = first.filter((count) => second.includes(count));
    const best = matches.at(-1)!;
    const length = f(total, d * best);
    // For each partition count, test only the first internal cut on or past
    // the near end of each interval. Later cuts cannot restore eligibility.
    const windowTest = (count: number, low: number, high: number) => {
      const at = Math.ceil((low * d * count) / (4 * total));
      const place = f(at * total, d * count);
      return (
        place +
        (at < count && 4 * at * total <= high * d * count ? " (안)" : " (밖)")
      );
    };
    const table = range(3, max)
      .map(
        (count) =>
          math(count) +
          "개에 " +
          windowTest(count, a, b) +
          ", " +
          windowTest(count, c, e),
      )
      .join(" / ");
    return solution(
      math(best) + "개, " + length + "미터",
      "두 구간이 겹치지 않으므로 적어도 두 곳을 잘라 세 조각 이상을 만들어야 한다. 왼쪽에서 첫 절단선까지의 거리는 한 조각 길이이고, 다음 절단선부터는 그 길이를 한 번씩 더한 거리이다.",
      credit(
        "띠 길이를 가분수 " +
          math(raw(total, d)) +
          "미터로 고친다. 조각 수를 정할 때마다 이 가분수를 조각 수로 나누면 절단선 사이의 간격이 된다.",
        "띠의 대분수 길이를 가분수로 바꾸었다.",
        "띠를 단위분수 조각으로 나타낸 뒤 정해진 조각 수로 나누어도 된다.",
        "조각 수에서 하나를 뺀 값으로 전체 길이를 나눔",
      ),
      credit(
        "각 구간의 왼쪽 경계에 처음 닿거나 처음 넘는 절단선까지의 거리를 미터로 적는다. 조각 수마다 첫째와 둘째 구간의 순서로 확인하면 다음과 같다. " +
          table +
          ". 첫 구간에 맞는 조각 수는 " +
          list(first) +
          ", 둘째 구간에 맞는 조각 수는 " +
          list(second) +
          "이다.",
        "한 구간의 조건을 만족하는 조각 수를 모두 구했다.",
        "각 조각 수에서 모든 절단선의 위치를 차례로 써서 두 구간에 들어가는 것을 표시해도 된다.",
        "첫 절단선만 확인하거나 구간 밖의 절단선을 포함함",
      ),
      "처음 만나는 절단선이 구간 오른쪽 끝을 지나면, 뒤의 절단선들도 이미 그 구간 밖이다.",
      credit(
        "두 구간 모두에 맞는 조각 수는 " +
          list(matches) +
          "이며 그중 가장 큰 수는 " +
          math(best) +
          "이다. 이때 한 조각은 " +
          length +
          "미터이다.",
        "두 구간에 공통으로 들어가는 조각 수 중 가장 큰 수를 골랐다.",
        "조각 수를 큰 것부터 검사하여 두 구간에 절단선이 모두 있는 첫 후보를 써도 된다.",
        "두 구간 중 어느 한쪽만 만족한 가장 큰 조각 수를 답함",
      ),
    );
  },
  check([w, p, d, max, a, b, c, e]) {
    const total = w * d + p;
    const fits = (low: number, high: number) =>
      range(3, max).filter((n) =>
        range(1, n - 1).some(
          (k) => 4 * k * total >= low * d * n && 4 * k * total <= high * d * n,
        ),
      );
    const first = fits(a, b),
      second = fits(c, e);
    const matches = first.filter((n) => second.includes(n));
    const best = matches.at(-1)!;
    const length = f(...mulFrac(total, d, 1, best));
    return proof(
      math(best) + "개, " + length + "미터",
      math(raw(total, d)),
      [list(first), list(second)],
      [list(matches), best, length],
    );
  },
});

export const mixedShares = [
  reserveFirst,
  pairedPieces,
  lineMark,
  lostAndFewer,
  lengthReadings,
  mountingWindows,
];
