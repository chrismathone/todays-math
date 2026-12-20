import { addFrac, mulFrac, subFrac } from "@/lib/elementary/math";
import {
  credit,
  f,
  family,
  list,
  math,
  pairs,
  proof,
  range,
  raw,
  solution,
  tex,
} from "./shared";

const pooledShare = family({
  key: "pooled-share",
  lesson: 1,
  difficulty: "심화하",
  title: "두 모둠의 몫을 평균 낸 값과 실제 공동 몫",
  insight:
    "인원이 다른 두 모둠의 한 사람 몫을 같은 비중으로 평균 내면 합친 양과 합친 인원으로 구한 몫과 달라진다.",
  prerequisites: ["e5-1-5-1-c1", "e5-1-5-3-c1"],
  prompt:
    "가 모둠은 빵 $@$개를 $@$명이, 나 모둠은 빵 $@$개를 $@$명이 똑같이 나누려고 합니다. 두 모둠을 합쳐 빵을 모두에게 똑같이 나눌 때의 한 사람 몫을 구하려고, 민후는 처음 두 모둠의 한 사람 몫을 더해 둘로 나누었습니다. 실제 한 사람 몫이 민후가 구한 값보다 얼마나 많거나 적은지 풀이 과정과 답을 쓰시오.",
  editions: [
    [2, 5, 5, 7],
    [3, 7, 7, 9],
    [3, 8, 4, 6],
    [4, 9, 5, 8],
  ],
  explain([a, m, b, n]) {
    const first = f(a, m),
      second = f(b, n),
      estimate = f(a * n + b * m, 2 * m * n);
    const joined = f(a + b, m + n);
    const delta = 2 * m * n * (a + b) - (a * n + b * m) * (m + n);
    const gap = f(Math.abs(delta), 2 * m * n * (m + n));
    const word = delta > 0 ? "많다" : "적다";
    return solution(
      "빵 " + gap + "개만큼 " + word + ".",
      "모둠을 합치기 전 각 모둠에서는 그 모둠의 빵을 그 모둠의 인원으로 나눈다.",
      credit(
        "처음 한 사람의 몫은 가 모둠에서 " +
          first +
          "개, 나 모둠에서 " +
          second +
          "개이다. 이 두 몫의 합을 둘로 나누면 민후가 구한 " +
          estimate +
          "개가 된다.",
        "처음 두 모둠의 몫을 바르게 구했다.",
        "두 모둠 몫을 같은 크기의 조각 수로 고쳐 평균을 구해도 된다.",
        "모둠의 인원 대신 빵 개수로 나눔",
      ),
      credit(
        "실제로 합치면 빵 " +
          math(a + b) +
          "개를 " +
          math(m + n) +
          "명이 나누므로 한 사람의 몫은 " +
          joined +
          "개이다.",
        "합친 인원이나 합친 빵의 개수 중 한 가지를 구했다.",
        "빵 한 개를 전체 인원수만큼 등분한 작은 조각으로 계산해도 된다.",
        "두 몫을 같은 비중으로 평균 내어 실제 한 몫을 구했다고 생각함",
      ),
      "민후의 계산에는 처음 두 몫이 한 번씩만 들어가지만, 실제로 합칠 때에는 각 모둠의 학생이 모두 포함된다.",
      credit(
        "두 몫을 통분하여 비교하면 실제 한 사람 몫이 민후가 구한 값보다 빵 " +
          gap +
          "개만큼 " +
          word +
          ".",
        "두 결과 중 더 큰 값을 골랐다.",
        "두 몫의 차가 합친 뒤 어느 쪽으로 치우치는지 전체 인원 중 각 모둠이 차지하는 부분을 써서 설명해도 된다.",
        "합친 뒤의 몫 전체를 두 값의 차로 답함",
      ),
    );
  },
  check([a, m, b, n]) {
    const estimate = mulFrac(...addFrac(a, m, b, n), 1, 2);
    const [num, den] = subFrac(a + b, m + n, ...estimate);
    const word = num > 0 ? "많다" : "적다";
    const gap = f(Math.abs(num), den);
    return proof(
      "빵 " + gap + "개만큼 " + word + ".",
      [f(a, m), f(b, n), f(...estimate)],
      [m + n, f(a + b, m + n)],
      [gap, word],
    );
  },
});

const layeredStock = family({
  key: "layered-stock",
  lesson: 1,
  difficulty: "심화하",
  title: "전체 몫에 더해지는 대표의 몫",
  insight:
    "같은 학생이 전체 집단과 대표 집단에 모두 속할 때 서로 다른 분모의 몫을 더해야 한다.",
  prerequisites: ["e5-1-5-1-c1"],
  prompt:
    "미술 수업에서 종이 $@$장을 학생 $@$명에게 남김없이 똑같이 나누어 줍니다. 이 학생들 가운데 모둠 대표 $@$명에게는 별도로 준비한 종이 $@$장을 남김없이 똑같이 더 나누어 줍니다. 모둠 대표 한 명이 받은 종이의 양을 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [3, 8, 3, 2],
    [4, 9, 4, 3],
    [5, 12, 5, 2],
    [2, 7, 4, 3],
  ],
  explain([a, n, k, b]) {
    const base = f(a, n),
      extra = f(b, k),
      total = f(a * k + b * n, n * k);
    return solution(
      "종이 " + total + "장",
      "모둠 대표도 수업에 참여한 학생이므로 종이를 두 번 받는다.",
      credit(
        "모든 학생에게 주는 종이에서 한 사람이 받는 양은 " +
          math(tex`${a}\div${n}=${raw(a, n)}`) +
          "이므로 " +
          base +
          "장이다.",
        "첫 종이의 몫은 전체 학생 수로 나누어 구한다고 설명했다.",
        "종이 한 장을 전체 학생 수만큼 나눈 조각으로 세어도 된다.",
        "처음 종이를 대표끼리만 나눔",
      ),
      credit(
        "추가로 준비한 종이는 대표에게만 나누므로 대표 한 명이 " +
          extra +
          "장씩 더 받는다.",
        "추가 종이를 대표끼리 나누는 식을 세웠다.",
        "대표 한 명의 추가 몫에 대표 수를 곱해 준비한 양이 되는지 확인해도 된다.",
        "추가 종이도 전체 학생 수로 나눔",
      ),
      "두 번 받은 종이는 모두 같은 크기의 한 장을 기준으로 하므로 두 분수를 더한다.",
      credit(
        "대표가 받은 종이는 " +
          math(tex`${raw(a, n)}+${raw(b, k)}=${total.slice(1, -1)}`) +
          "이므로 " +
          total +
          "장이다.",
        "두 몫을 더해야 한다고 설명했다.",
        "두 몫을 같은 넓이의 종이 조각 수로 바꿔 합해도 된다.",
        "두 몫의 분자와 분모를 각각 더함",
      ),
    );
  },
  check([a, n, k, b]) {
    const sum = f(...addFrac(a, n, b, k));
    return proof("종이 " + sum + "장", f(a, n), f(b, k), sum);
  },
});

const doublePortion = family({
  key: "double-portions",
  lesson: 1,
  difficulty: "심화중",
  title: "한 몫과 두 몫을 받는 사람",
  insight:
    "실제 인원 대신 같은 크기로 환산한 몫의 개수를 나누는 수로 정해야 한다.",
  prerequisites: ["e5-2-2-1-c1"],
  prompt:
    "행사에서 천 $@$미터를 남김없이 나눕니다. 작은 장식을 만드는 사람은 $@$명, 큰 장식을 만드는 사람은 $@$명입니다. 사람마다 정해진 크기의 장식을 한 개 만들며 필요한 길이만 받습니다. 큰 장식에는 작은 장식 한 개에 필요한 천 길이의 두 배가 듭니다. 큰 장식을 만드는 사람들이 받는 천의 길이를 모두 합하면 몇 미터인지 풀이 과정과 답을 쓰시오.",
  editions: [
    [5, 4, 3],
    [7, 5, 4],
    [8, 3, 6],
    [11, 7, 5],
  ],
  explain([total, small, large]) {
    const doubles = 2 * large,
      count = small + doubles,
      unit = f(total, count),
      answer = f(total * doubles, count);
    return solution(
      answer + "미터",
      "작은 장식을 만드는 사람 한 명이 받는 길이를 한 몫으로 정한다.",
      credit(
        "큰 장식 한 개에는 두 몫이 필요하므로 큰 장식에 필요한 몫은 모두 " +
          math(doubles) +
          "개, 두 크기의 장식에 필요한 몫은 모두 " +
          math(count) +
          "개이다.",
        "큰 장식 한 개가 작은 장식 두 개와 같은 양의 천을 쓴다고 판단했다.",
        "큰 장식 몫을 한 길이의 두 조각으로 나눠 그려도 된다.",
        "작은 장식과 큰 장식을 한 몫씩으로 셈",
      ),
      credit(
        "전체 천을 같은 크기의 " +
          math(count) +
          "몫으로 나누어 한 몫은 " +
          unit +
          "미터이다.",
        "같은 크기로 바꿔 센 몫의 개수로 천의 길이를 나누는 식을 세웠다.",
        "천 한 미터마다 같은 수의 조각으로 잘라 한 몫에 해당하는 조각을 모아도 된다.",
        "천의 길이를 전체 사람 수로 나눔",
      ),
      "큰 장식을 만드는 사람에게 가는 천에 작은 장식의 몫은 포함하지 않는다.",
      credit(
        "한 몫의 길이에 큰 장식에 필요한 몫의 개수 " +
          math(doubles) +
          "를 곱하면 " +
          answer +
          "미터이다.",
        "한 몫과 큰 장식 몫의 개수를 곱했다.",
        "전체에서 작은 장식을 만드는 사람들의 몫을 빼도 된다.",
        "큰 장식을 만드는 사람 한 명의 몫만 구함",
      ),
    );
  },
  check([total, small, large]) {
    // Count the small portions by peeling one away from each doubled share.
    const count = small + large + large;
    const answer = f(...subFrac(total, 1, total * small, count));
    return proof(
      answer + "미터",
      [large + large, count],
      [count, f(total, count)],
      [large + large, answer],
    );
  },
});

function nearestAnswer(
  a: number,
  m: number,
  b: number,
  n: number,
  p: number,
  q: number,
) {
  const left = (p * m - a * q) * n,
    right = (b * q - p * n) * m;
  const name = left < right ? "가 모둠" : "나 모둠";
  return { name, gap: f(Math.min(left, right), m * n * q) };
}
const nearest = family({
  key: "nearest-share",
  lesson: 1,
  difficulty: "심화중",
  title: "목표량 양쪽에서 더 가까운 몫",
  insight:
    "목표를 넘는 양과 모자라는 양을 분수로 구해 방향과 차이의 크기를 구분한다.",
  prerequisites: ["e5-1-5-3-c1", "e5-1-4-4-c2"],
  prompt: String.raw`가 모둠은 밀가루 $@$킬로그램을 통 $@$개에, 나 모둠은 밀가루 $@$킬로그램을 통 $@$개에 각각 남김없이 똑같이 나누어 담습니다. 어느 모둠의 한 통이 목표량인 $\frac{@}{@}$킬로그램에 더 가까운지, 그 통과 목표량의 차는 몇 킬로그램인지 구하는 풀이 과정과 답을 쓰시오.`,
  editions: [
    [2, 5, 4, 7, 1, 2],
    [3, 8, 5, 8, 2, 5],
    [4, 9, 5, 7, 3, 5],
    [1, 4, 3, 7, 2, 5],
  ],
  explain([a, m, b, n, p, q]) {
    const first = f(a, m),
      second = f(b, n),
      target = f(p, q);
    const low = f(p * m - a * q, m * q),
      high = f(b * q - p * n, n * q);
    const { name, gap } = nearestAnswer(a, m, b, n, p, q);
    const comparison = math(
      tex`${raw((p * m - a * q) * n, m * n * q)}${name === "가 모둠" ? "<" : ">"}${raw((b * q - p * n) * m, m * n * q)}`,
    );
    return solution(
      name + ", " + gap + "킬로그램",
      "가까운 정도는 한 통에 든 양이 목표량에서 얼마나 떨어져 있는지로 판단한다.",
      credit(
        "한 통에 든 양은 두 모둠의 전체 양을 각각 통 수로 나눈 것이므로, 가 모둠은 " +
          first +
          "킬로그램, 나 모둠은 " +
          second +
          "킬로그램이다.",
        "두 모둠 중 한 모둠의 통 하나에 든 양을 구했다.",
        "통을 단위로 삼아 각 통에 들어가는 분수 조각의 수를 세어도 된다.",
        "한 통의 양 대신 전체 밀가루 양을 비교함",
      ),
      credit(
        "가 모둠은 " +
          target +
          "킬로그램에 " +
          low +
          "킬로그램이 모자라고, 나 모둠은 목표보다 " +
          high +
          "킬로그램 더 담는다.",
        "목표량과 한 모둠의 한 통 사이 차를 구했다.",
        "수직선에 두 몫과 목표를 놓고 같은 단위로 양쪽 거리를 재어도 된다.",
        "모자라는 양을 비교하지 않고 무조건 더 가깝다고 판단함",
      ),
      "모자라는 양과 넘는 양 가운데 작은 쪽이 목표에 더 가깝다.",
      credit(
        "두 차를 통분하면 " +
          comparison +
          "이므로 " +
          name +
          "의 통이 더 가깝고 목표량과의 차는 " +
          gap +
          "킬로그램이다.",
        "두 차 중 비교할 수를 바르게 골랐으나 결론이나 차가 빠졌다.",
        "목표량의 두 배와 두 몫의 합을 비교해 중점의 어느 쪽에 있는지 판단해도 된다.",
        "두 몫 사이의 차를 목표와의 차로 답함",
      ),
    );
  },
  check([a, m, b, n, p, q]) {
    const left = subFrac(p, q, a, m),
      right = subFrac(b, n, p, q);
    const leftNear = left[0] * right[1] < right[0] * left[1];
    const name = leftNear ? "가 모둠" : "나 모둠";
    const gap = f(...(leftNear ? left : right));
    return proof(
      name + ", " + gap + "킬로그램",
      [f(a, m), f(b, n)],
      [f(...left), f(...right)],
      [name, gap],
    );
  },
});

function allocations(
  a: number,
  d: number,
  b: number,
  e: number,
  people: number,
) {
  return range(1, Math.floor((people - 1) / d)).flatMap((k) => {
    const other = people - k * d;
    return other % e === 0
      ? [{ heads: [k * d, other], bread: k * a + (other / e) * b }]
      : [];
  });
}

const groupsFromReceipts = family({
  key: "groups-from-receipts",
  lesson: 1,
  difficulty: "심화상",
  title: "한 사람 몫 두 가지로 복원하는 모둠 인원",
  insight:
    "기약분수의 분모로 각 모둠의 인원 후보를 제한하고, 전체 인원과 완전한 빵 개수 제약을 차례로 연결한다.",
  prerequisites: ["e5-1-4-2-c2", "e5-1-2-1-c2"],
  prompt:
    "학생 $@$명은 모두 가 모둠과 나 모둠으로 나뉘며 두 모둠에 모두 학생이 있습니다. 각 모둠은 온전한 빵을 몇 개 받아 모둠 안에서만 남김없이 똑같이 나눕니다. 가 모둠 한 사람은 빵 $\\frac{@}{@}$개, 나 모둠 한 사람은 빵 $\\frac{@}{@}$개를 받습니다. 두 모둠에서 사용한 빵은 모두 $@$개 이하입니다. 가능한 가 모둠과 나 모둠의 인원을 순서쌍으로 모두 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [38, 2, 3, 3, 5, 24],
    [44, 1, 3, 3, 5, 20],
    [46, 3, 4, 2, 5, 29],
    [53, 2, 5, 3, 4, 35],
  ],
  explain([people, a, d, b, e, cap]) {
    const rows = allocations(a, d, b, e, people);
    const heads = pairs(rows.map((r) => r.heads));
    const totals = list(rows.map((r) => r.bread));
    const winners = pairs(
      rows.filter((r) => r.bread <= cap).map((r) => r.heads),
    );
    return solution(
      winners,
      "온전한 빵을 학생들에게 남김없이 나누므로 한 사람 몫에 모둠 인원을 곱한 값은 자연수이다.",
      credit(
        "두 몫은 기약분수이므로 가 모둠의 인원은 " +
          math(d) +
          "의 배수이고 나 모둠의 인원은 " +
          math(e) +
          "의 배수이다.",
        "두 모둠 중 한 모둠의 인원에 필요한 배수 조건을 찾았다.",
        "한 사람 몫이 정해져 있으므로 빵과 인원이 가장 작은 짝의 몇 배인지 생각해도 된다.",
        "기약분수의 분자를 모둠 인원의 배수 조건으로 사용함",
      ),
      credit(
        "가 모둠의 인원을 " +
          math(d) +
          "의 배수로 늘려 가며, 전체 " +
          math(people) +
          "명에서 뺀 값이 " +
          math(e) +
          "의 양의 배수인 경우만 적으면 " +
          heads +
          "이다.",
        "전체 인원과 배수 조건을 동시에 만족하는 순서쌍을 하나 이상 찾았다.",
        "나 모둠의 인원을 배수로 적은 뒤 가 모둠 인원을 빼어 확인해도 된다.",
        "빈 모둠을 허용하거나 인원 합을 확인하지 않음",
      ),
      "이 목록의 각 순서쌍에 대하여 모둠별 인원에 한 사람 몫을 곱해 빵 개수를 더한다.",
      credit(
        "적은 순서대로 두 모둠의 빵 개수 합은 " +
          totals +
          "이다. " +
          math(cap) +
          "개 이하인 경우만 남기면 " +
          winners +
          "이다.",
        "후보 하나 이상에서 빵 개수의 합을 확인했다.",
        "분모만큼 사람을 묶어 가 모둠 묶음마다 " +
          math(a) +
          "개, 나 모둠 묶음마다 " +
          math(b) +
          "개로 세어도 된다.",
        "모둠별 빵 수 하나만으로 전체 제한을 판단함",
      ),
    );
  },
  check([people, a, d, b, e, cap]) {
    // Try whole loaves and compute how many people their portions serve.
    const rows = range(1, Math.floor((people * a) / d)).flatMap((loaves) => {
      if ((loaves * d) % a) return [];
      const first = (loaves * d) / a,
        other = people - first;
      return other > 0 && (other * b) % e === 0
        ? [{ heads: [first, other], bread: loaves + (other * b) / e }]
        : [];
    });
    const answer = pairs(
      rows.filter((r) => r.bread <= cap).map((r) => r.heads),
    );
    return proof(answer, [d, e], pairs(rows.map((r) => r.heads)), [
      list(rows.map((r) => r.bread)),
      answer,
    ]);
  },
});

const narrowWindow = family({
  key: "smallest-crew-window",
  lesson: 1,
  difficulty: "심화상",
  title: "두 기준 사이의 몫을 만드는 가장 작은 모둠",
  insight:
    "모둠 인원을 작은 것부터 확인하면서 각 분모에 들어갈 자연수 분자의 범위가 비어 있는지 판단한다.",
  prerequisites: ["e5-1-4-4-c2"],
  prompt:
    "같은 크기의 빵을 온전한 개수만큼 준비하여 모둠 학생들에게 남김없이 똑같이 나눕니다. 한 사람의 몫은 빵 $\\frac{@}{@}$개보다 많고 $\\frac{@}{@}$개보다 적어야 합니다. 가능한 모둠 중 인원이 가장 적은 모둠의 인원과 그때 준비할 빵의 개수를 구하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [1, 3, 1, 2],
    [2, 5, 1, 2],
    [2, 3, 3, 4],
    [3, 7, 4, 9],
  ],
  explain([a, d, b, e]) {
    const count = d + e,
      bread = a + b;
    const candidates = range(1, count - 1)
      .map((n) => {
        const min = Math.floor((a * n) / d) + 1;
        const max = Math.ceil((b * n) / e) - 1;
        return math(tex`${n}:\ ${min}>${max}`);
      })
      .join(", ");
    return solution(
      math(count) + "명, 빵 " + math(bread) + "개",
      "빵 개수를 모둠 인원으로 나눈 몫이 한 사람이 받는 양이다.",
      credit(
        "따라서 모둠 인원을 하나 정할 때마다, 빵 개수는 그 인원에 " +
          f(a, d) +
          "를 곱한 수보다 크고 " +
          f(b, e) +
          "를 곱한 수보다 작은 자연수여야 한다.",
        "한 사람 몫의 범위에서 전체 빵 개수 범위의 한쪽 끝을 찾는 방법을 설명했다.",
        "몫의 분모를 모둠 인원으로 두고, 통분으로 분자의 범위를 찾아도 된다.",
        "빵 개수 대신 모둠 인원에 몫의 범위를 그대로 적용함",
      ),
      credit(
        "각 인원에서 가능한 최소 빵 개수와 최대 빵 개수를 비교한다. 인원과 두 개수의 비교를 적으면 " +
          candidates +
          "이다. 이 인원에서는 최솟값 후보가 최댓값 후보보다 커서 가능한 빵 개수가 없다.",
        "더 적은 인원 중 일부에서 가능한 자연수 빵 개수가 없음을 확인했다.",
        "각 인원에서 아래 기준을 넘는 가장 작은 자연수만 골라 위 기준에도 맞는지 검사해도 된다.",
        "경계와 몫이 같은 경우도 범위 안에 넣음",
      ),
      "낮은 인원부터 빠짐없이 확인했으므로 다음 인원에서 가능한 빵 개수가 나오면 그 인원이 가장 적다.",
      credit(
        math(count) +
          "명일 때 두 기준에 인원을 곱하면 각각 " +
          f(a * count, d) +
          "와 " +
          f(b * count, e) +
          "이고, 그 사이 자연수는 " +
          math(bread) +
          "뿐이다. 따라서 빵 " +
          math(bread) +
          "개를 " +
          math(count) +
          "명이 나눈다.",
        "조건을 만족하는 빵 개수와 인원을 찾았다.",
        "해당 인원에서 빵 하나를 덜 주거나 더 주면 각각 아래와 위 조건을 벗어남을 확인해도 된다.",
        "가능한 인원을 찾았지만 더 적은 인원을 제외하지 않음",
      ),
    );
  },
  check([a, d, b, e]) {
    const possible = range(1, d + e).flatMap((n) =>
      range(1, n - 1)
        .filter((p) => p * d > a * n && p * e < b * n)
        .map((p) => [n, p] as const),
    );
    const [count, bread] = possible[0];
    const candidates = range(1, count - 1)
      .map((n) => {
        const sequence = range(0, n);
        const lower = sequence.find((k) => k * d > a * n);
        const upper = sequence.findLast((k) => k * e < b * n);
        return math(tex`${n}:\ ${lower}>${upper}`);
      })
      .join(", ");
    return proof(
      math(count) + "명, 빵 " + math(bread) + "개",
      [f(a, d), f(b, e)],
      candidates,
      [count, bread],
    );
  },
});

export const naturalShares = [
  pooledShare,
  layeredStock,
  doublePortion,
  nearest,
  groupsFromReceipts,
  narrowWindow,
];
