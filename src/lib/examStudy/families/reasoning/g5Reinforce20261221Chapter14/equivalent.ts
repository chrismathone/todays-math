import {
  divides,
  f,
  family,
  gcd,
  list,
  math,
  only,
  pair,
  range,
  requireCondition,
  result,
  simplify,
  tex,
} from "./shared";

const blankStock = family({
  key: "blank-stock",
  lesson: 1,
  level: 0,
  title: "빈 단추로 되찾는 배지 꾸러미",
  insight:
    "표시가 없는 수를 먼저 묶음의 기준으로 삼아 같은 부분의 분자와 전체를 함께 복원한다.",
  prerequisites: ["e3-1-6-1-c2", "e3-2-4-2-c2"],
  prompt: tex`배지 공방에서 작은 꾸러미는 배지 전체의 $\frac{@}{@}$에 이름을 새겼다. 큰 꾸러미도 전체에서 이름을 새긴 부분이 같은 크기의 분수로 나타난다. 큰 꾸러미에서 이름을 새기지 않은 배지는 $@$개이다. 큰 꾸러미의 배지 전체와 이름을 새긴 배지는 각각 몇 개인지, 작은 꾸러미의 분수에서 어떤 수를 이용했는지 설명하시오.`,
  editions: [
    [2, 5, 21],
    [3, 7, 24],
    [4, 9, 40],
    [5, 8, 27],
  ],
  solve([a, b, blank]) {
    const rest = b - a;
    const k = blank / rest;
    requireCondition(Number.isInteger(k));
    const all = b * k;
    const engraved = a * k;
    return result(
      `전체 ${math(all)}개, 이름을 새긴 배지 ${math(engraved)}개`,
      [
        f(rest, b),
        `작은 꾸러미에서 이름을 새기지 않은 부분은 ${math(b)}칸 중 ${math(b)}에서 ${math(a)}를 뺀 ${math(rest)}칸이므로 ${f(rest, b)}이다.`,
        "이름을 새기지 않은 칸을 전체에서 빼려 한다.",
        "빈 칸과 이름을 새긴 칸을 함께 그려 빈 칸의 분수를 읽는다.",
        "새기지 않은 부분에도 처음과 같은 분자를 쓴다.",
      ],
      [
        math(k),
        `큰 꾸러미의 빈 배지 ${math(blank)}개는 이 ${math(rest)}칸에 해당한다. 빈 칸 하나의 배지 수는 ${math(tex`${blank}\div ${rest}=${k}`)}로 ${math(k)}개이다.`,
        "빈 배지를 처음의 빈 칸 수로 나누려 한다.",
        "빈 배지 수가 처음 빈 칸 수의 몇 배인지 구한다.",
        "빈 배지 수를 이름을 새긴 칸 수로 나눈다.",
      ],
      [
        pair(all, engraved),
        `전체 칸 수와 이름을 새긴 칸 수에도 같은 배수를 적용한다. 전체는 ${math(b)}의 ${math(k)}배, 새긴 수는 ${math(a)}의 ${math(k)}배이므로 (전체, 새긴 수)는 ${pair(all, engraved)}이다.`,
        "전체나 이름을 새긴 수 중 하나만 맞게 복원한다.",
        "전체 배지 수를 먼저 구해 빈 배지 수를 뺀다.",
        "빈 배지 수를 전체 배지 수로 적는다.",
      ],
    );
  },
});

const pooledBatches = family({
  key: "pooled-batches",
  lesson: 1,
  level: 0,
  title: "두 수삽의 모종을 한 상자에 담으면",
  insight:
    "같은 크기의 부분이 들어 있는 두 묶음에서 배수만 모아 합친 뒤 합친 기록을 해석한다.",
  prerequisites: ["e3-1-6-1-c2", "e5-1-2-1-c2"],
  prompt: tex`모종 상자마다 전체의 $\frac{@}{@}$에 표시가 붙도록 준비한다. 새봄 상자는 전체가 $@$개, 들봄 상자는 전체가 $@$개이고 두 상자 모두 계획대로 준비했다. 모종을 하나도 빼지 않고 한 상자에 합친다. 표시가 붙은 모종 수와 전체 모종 수로 새 분수를 만들고 약분하지 않은 채 쓰시오. 처음 정한 분수와 같은 크기인지 설명하시오.`,
  editions: [
    [2, 5, 15, 35],
    [3, 8, 48, 24],
    [4, 7, 35, 42],
    [3, 11, 33, 88],
  ],
  solve([a, b, left, right]) {
    requireCondition(divides(left, b) && divides(right, b));
    const first = left / b;
    const second = right / b;
    const sum = first + second;
    const merged = f(a * sum, left + right);
    return result(
      merged,
      [
        pair(first, second),
        `두 상자의 전체 수 ${list([left, right])}에서 ${math(b)}개씩 묶은 수를 차례로 쓰면 ${pair(first, second)}이다.`,
        "두 상자 중 한 상자의 묶음 수만 구한다.",
        "처음의 분모에 몇을 곱하면 각 전체 수가 되는지 찾는다.",
        "두 상자의 묶음 수가 같다고 여긴다.",
      ],
      [
        math(a * sum),
        `묶음마다 표시가 ${math(a)}개씩 있으므로 각 상자에는 ${list([a * first, a * second])}개가 있다. 둘을 합하면 표시가 붙은 모종은 ${math(a * sum)}개이다.`,
        "각 상자의 표시 수를 얻고 합을 구하지 않는다.",
        "두 상자의 묶음 수를 먼저 더한 뒤 묶음당 표시 수를 곱한다.",
        "표시가 붙은 모종 대신 빈 모종 수를 더한다.",
      ],
      [
        merged,
        `전체는 ${math(left + right)}개이므로 합친 기록은 ${merged}이다. 처음 분모와 분자에 모두 묶음 수의 합인 ${math(sum)}을 곱한 꼴이므로 크기가 같다.`,
        "합친 전체 수를 구하지만 크기가 같은 이유를 말하지 않는다.",
        "합친 기록의 두 수를 전체 묶음 수로 나누어 처음 분수로 돌아간다.",
        "두 상자의 분수를 보통의 분수 덧셈으로 합친다.",
      ],
    );
  },
});

const inventoryDifference = family({
  key: "inventory-difference",
  lesson: 1,
  level: 1,
  title: "전체의 합과 새싹 수 차로 재배 상자 복원",
  insight:
    "같은 크기의 분수를 만드는 배수들의 합과 차를 따로 추론하고 같은 크기의 묶음을 대응시킨다.",
  prerequisites: ["e5-1-2-1-c2", "e3-1-6-1-c2"],
  prompt: tex`가와 나 두 재배 상자에서 전체 칸 중 새싹이 난 칸은 각각 $\frac{@}{@}$만큼이다. 두 상자의 전체 칸 수를 더하면 $@$칸이다. 나에는 가보다 새싹이 난 칸이 $@$칸 더 많다. 두 상자에서 (새싹이 난 칸 수, 전체 칸 수)를 가, 나 순서대로 쓰고 풀이를 설명하시오.`,
  editions: [
    [2, 5, 65, 6],
    [3, 7, 84, 12],
    [4, 9, 117, 20],
    [5, 8, 120, 25],
  ],
  solve([a, b, total, diff]) {
    const sum = total / b;
    const more = diff / a;
    const small = (sum - more) / 2;
    const large = small + more;
    requireCondition(
      Number.isInteger(small) && small > 0 && simplify(a, b)[1] === b,
    );
    const answer = `가 ${pair(a * small, b * small)}, 나 ${pair(a * large, b * large)}`;
    return result(
      answer,
      [
        math(tex`${total}\div ${b}=${sum}`),
        `크기가 같은 분수이므로 각 상자는 ${math(b)}칸 중 ${math(a)}칸에서 새싹이 나는 묶음 몇 개로 볼 수 있다. 두 상자를 합친 묶음 수는 ${math(tex`${total}\div ${b}=${sum}`)}이다.`,
        "각 상자를 같은 묶음 단위로 세려고 한다.",
        "두 분모를 각각 처음 분모의 배수로 나타낸다.",
        "합한 칸 수를 분자로 나눈다.",
      ],
      [
        math(tex`${diff}\div ${a}=${more}`),
        `묶음마다 새싹이 난 칸이 ${math(a)}개 늘어나므로 나의 추가 묶음 수는 ${math(tex`${diff}\div ${a}=${more}`)}이다. 이만큼을 나에서 잠시 빼면 두 상자의 묶음 수가 같다.`,
        "새싹이 난 칸의 차에서 묶음 수의 차를 찾으려 한다.",
        "두 상자의 공통된 묶음을 하나씩 짝지어 나에만 있는 묶음을 센다.",
        "새싹의 수 차를 전체 칸 수의 차로 쓴다.",
      ],
      [
        answer,
        `남은 ${math(sum - more)}묶음을 둘로 똑같이 나누면 가는 ${math(small)}묶음이다. 나는 여기에 ${math(more)}묶음을 더한 ${math(large)}묶음이다. 각 묶음의 새싹 수와 전체 칸을 곱해 ${answer}를 얻는다.`,
        "가 상자의 묶음 수만 구한다.",
        "합이 주어진 수가 되는 묶음 수 짝을 적고 차를 확인한다.",
        "묶음 수의 차를 빼지 않고 합을 바로 반으로 나눈다.",
      ],
    );
  },
});

const slideBlanks = family({
  key: "slide-blanks",
  lesson: 1,
  level: 1,
  title: "흰 타일만 옮겨 맞추는 두 상자의 분수",
  insight:
    "옮기기 전후에 보존되는 전체의 분수를 기준으로 두 상자에 필요한 전체 개수를 거꾸로 계산한다.",
  prerequisites: ["e3-1-6-1-c2", "e5-1-2-2-c1"],
  prompt: tex`가 상자에는 타일 $@$개 중 파란 타일이 $@$개, 나 상자에는 타일 $@$개 중 파란 타일이 $@$개 있다. 두 상자에는 파란 타일과 흰 타일만 있다. 가에서 나로 흰 타일만 옮겨, 각 상자에서 파란 타일이 차지하는 분수의 크기가 같게 한다. 몇 개를 옮겨야 하는지 구하고 풀이를 설명하시오.`,
  editions: [
    [18, 4, 12, 6],
    [28, 6, 17, 9],
    [31, 8, 19, 12],
    [34, 9, 16, 6],
  ],
  solve([ta, a, tb, b]) {
    const [n, d] = simplify(a + b, ta + tb);
    const finalA = (a / n) * d;
    const move = ta - finalA;
    const finalB = tb + move;
    requireCondition(
      Number.isInteger(finalA) && move > 0 && finalA > a && finalB > b,
    );
    return result(
      `${math(move)}개`,
      [
        f(n, d),
        `두 상자를 합쳐 보면 파란 타일이 ${math(a + b)}개, 전체가 ${math(ta + tb)}개이다. 옮겨도 이 수들은 변하지 않으므로 합친 분수는 ${f(a + b, ta + tb)}이고 분모와 분자를 ${math((a + b) / n)}로 나누면 ${f(n, d)}이다.`,
        "합친 파란 수와 전체 수 중 하나를 구한다.",
        "흰 타일을 옮겨도 두 상자를 합친 구성은 그대로임을 보인다.",
        "흰 타일이 상자 사이를 오가므로 전체 개수까지 바뀐다고 본다.",
      ],
      [
        math(finalA),
        `두 상자의 파란 부분이 같은 크기의 분수가 되면 합쳐도 같은 크기의 분수이므로 가에서도 ${f(n, d)}이어야 한다. 파란 타일 ${math(a)}개가 ${math(n)}개의 ${math(a / n)}배이므로 가의 전체는 ${math(d)}의 ${math(a / n)}배인 ${math(finalA)}개이다.`,
        "각 상자가 합친 분수와 같은 크기여야 함을 말한다.",
        "같은 묶음이 몇 개씩 들어갈지 파란 타일 수로 센다.",
        "각 상자의 전체 타일 수를 똑같이 맞춘다.",
      ],
      [
        math(move),
        `가의 처음 전체 ${math(ta)}개에서 ${math(finalA)}개를 남기면 흰 타일 ${math(move)}개를 옮긴다. 나의 전체는 ${math(finalB)}개가 되어 ${f(b, finalB)}이고, 가의 ${f(a, finalA)}와 같은 크기이다.`,
        "옮긴 개수를 구하지만 나의 마지막 분수를 확인하지 않는다.",
        "나의 목표 전체를 먼저 구해 나에 늘어난 개수를 구한다.",
        "가에서 줄어든 만큼 나에서 전체가 늘어난다는 사실을 놓친다.",
      ],
    );
  },
});

const threePrintRuns = family({
  key: "three-print-runs",
  lesson: 1,
  level: 2,
  title: "서로 다른 세 인쇄 묶음의 수량 조합",
  insight:
    "같은 분수의 배수 단위로 범위를 환산하고, 증가하는 세 수의 합을 첫 후보별로 빠짐없이 나눈다.",
  prerequisites: ["e5-1-2-1-c2", "e5-1-2-2-c1"],
  prompt: tex`인쇄실은 가, 나, 다 세 주문에 각각 전체의 $\frac{@}{@}$만큼 야간 표지를 넣는다. 세 주문의 전체 부수는 서로 다르고 가, 나, 다 순으로 많아진다. 세 주문을 합하면 $@$부이다. 주문 하나는 적어도 $@$부, 많아도 $@$부이다. (가의 야간 표지 수, 나의 야간 표지 수, 다의 야간 표지 수)의 짝을 모두 쓰고 빠뜨린 짝이 없는 까닭을 설명하시오.`,
  editions: [
    [2, 5, 60, 10, 30],
    [3, 7, 105, 14, 49],
    [4, 9, 144, 27, 72],
    [5, 11, 198, 44, 99],
  ],
  solve([a, b, total, low, high]) {
    const min = Math.ceil(low / b);
    const max = Math.floor(high / b);
    const sum = total / b;
    requireCondition(Number.isInteger(sum) && simplify(a, b)[1] === b);
    const smalls = range(min, max).filter(
      (x) => x + (x + 1) + (x + 2) <= sum && x + (max - 1) + max >= sum,
    );
    const groups = smalls.map((x) => ({
      x,
      rows: range(x + 1, max - 1)
        .filter((y) => sum - x - y > y && sum - x - y <= max)
        .map((y) => [x, y, sum - x - y]),
    }));
    const ties = groups.flatMap(({ rows }) => rows);
    requireCondition(ties.length >= 2);
    const asPairs = (rows: readonly number[][]) =>
      rows.map((row) => pair(...row)).join(", ");
    const answer = asPairs(ties.map((row) => row.map((k) => k * a)));
    return result(
      answer,
      [
        list([min, max, sum]),
        `야간 표지 ${math(a)}부가 들어 있는 ${math(b)}부를 한 묶음으로 센다. 주문 하나의 최소 묶음 수, 최대 묶음 수, 세 주문의 묶음 수 합은 차례로 ${list([min, max, sum])}이다.`,
        "부수를 묶음 수로 바꾸지만 범위 또는 합 중 하나를 놓친다.",
        "주문 전체 부수가 되는 분모의 배수를 범위에서 골라 놓는다.",
        "야간 표지 부수와 전체 부수의 범위를 혼동한다.",
      ],
      [
        asPairs(ties),
        `가가 ${math(min)}묶음보다 작을 수 없고, 가의 뒤에는 각각 더 큰 두 수가 와야 한다. 가에서 시작하는 가장 작은 세 수의 합과, 나와 다를 최대로 잡은 합 사이에 ${math(sum)}이 들어가는 가의 후보는 ${list(smalls)}이다. 각 가에 대해 나를 그보다 하나 큰 수부터 ${math(max - 1)}까지 늘리고, 합에서 가와 나를 뺀 수가 나보다 크고 ${math(max)} 이하인 경우만 남긴다. ${groups.map(({ x, rows }) => (rows.length ? `가가 ${math(x)}일 때는 ${asPairs(rows)}가 된다.` : `가가 ${math(x)}일 때는 해당하는 짝이 없다.`)).join(" ")} 가능한 묶음 수의 짝은 ${asPairs(ties)}이다.`,
        "묶음 수 짝을 일부 얻지만 첫 후보별로 전부 확인하지 않는다.",
        "다를 가장 큰 묶음부터 거꾸로 고정하고 가, 나의 합과 순서를 검사한다.",
        "가와 나의 묶음 수가 같은 경우까지 센다.",
      ],
      [
        answer,
        `묶음마다 야간 표지가 ${math(a)}부이므로 각 짝의 세 수에 ${math(a)}를 곱한다. 따라서 가능한 야간 표지 수의 짝은 ${answer}이다.`,
        "가능한 묶음 수에서 표지 수로 일부만 바꾼다.",
        "얻은 전체 부수마다 주어진 분수만큼의 표지 부수를 구한다.",
        "전체 부수의 짝을 그대로 답한다.",
      ],
    );
  },
});

const doubleTrays = family({
  key: "double-trays",
  lesson: 1,
  level: 2,
  title: "색 타일 부분을 같게 만드는 첫 주문",
  insight:
    "고정된 두 분자를 같은 분자로 바꾸어 전체 수의 비례 묶음을 얻고, 합계 구간과 포장 단위의 교집합에서 최솟값을 찾는다.",
  prerequisites: ["e5-1-2-3-c2", "e5-1-2-5-c3"],
  prompt: tex`가와 나 두 진열판의 같은 크기 칸에 색 타일과 흰 타일을 한 칸에 하나씩 놓는다. 가의 색 타일은 $@$개, 나의 색 타일은 $@$개이고 두 판 모두 흰 타일을 놓는다. 각 판에서 색 타일이 차지하는 분수가 같은 크기여야 한다. 두 판의 전체 칸 수의 합은 $@$개 이상 $@$개 이하이고, 나의 전체 칸 수는 $@$의 배수여야 한다. 이 조건에서 두 판의 전체 칸 수의 합을 가장 작게 할 때 가와 나의 전체 칸 수를 구하고 풀이를 설명하시오.`,
  editions: [
    [4, 6, 21, 53, 9],
    [6, 9, 26, 62, 12],
    [6, 10, 33, 74, 15],
    [8, 12, 31, 69, 15],
  ],
  solve([a, b, low, high, batch]) {
    const divisor = gcd(a, b);
    const left = a / divisor;
    const right = b / divisor;
    const block = left + right;
    const from = Math.max(divisor + 1, Math.ceil(low / block));
    const to = Math.floor(high / block);
    const candidates = range(from, to);
    const valid = candidates.filter((k) => divides(k * right, batch));
    requireCondition(
      candidates.length >= 3 && valid.length > 0 && valid[0] > from,
    );
    const best = valid[0];
    const answer = `가 ${math(left * best)}개, 나 ${math(right * best)}개`;
    return result(
      answer,
      [
        pair(left, right),
        `두 판의 분자는 ${math(divisor)}을 공통으로 갖고 각각 ${math(left)}배, ${math(right)}배이다. 가의 분모와 분자에는 ${math(right)}를, 나에는 ${math(left)}를 곱하면 분자가 같아진다. 두 분수의 크기도 같으므로 곱해서 얻은 두 분모는 같다. 이 새 분모는 공약수가 일뿐인 ${math(left)}와 ${math(right)}의 공배수이다. 따라서 새 분모는 두 수의 곱인 ${math(left * right)}의 배수이다. 가에서는 ${math(right)}로, 나에서는 ${math(left)}로 되돌려 나누므로 처음 분모는 같은 묶음에 대한 배수 짝 ${pair(left, right)}로 정해진다.`,
        "두 분자가 공통으로 가진 수를 구한다.",
        "두 분수에 각각 반대쪽의 줄인 배수를 곱해 분자를 맞춘 뒤 분모를 비교한다.",
        "같은 분수라는 조건을 두 전체 칸 수가 같다는 뜻으로 읽는다.",
      ],
      [
        list(candidates),
        `묶음 하나를 ${math(block)}번 써서 두 판을 만들므로 합계 범위에서 묶음의 칸 수 후보는 ${list(candidates)}이다. 이 수들은 색 타일의 공통 수 ${math(divisor)}보다 커서 흰 타일도 놓을 수 있다.`,
        "합계 범위를 묶음 크기로 바꾸려고 한다.",
        `합계 범위에 있는 ${math(block)}의 배수만 차례로 쓴다.`,
        "끝의 두 수와 같은 경우를 범위에서 빼 버린다.",
      ],
      [
        answer,
        `나의 전체 칸 수 후보는 각각 ${list(candidates.map((k) => k * right))}이다. 그중 ${math(batch)}의 배수인 값은 ${list(valid.map((k) => k * right))}이다. 묶음의 칸 수가 작을수록 두 전체의 합도 작으므로 가장 작은 ${math(best)}칸 묶음을 써서 ${answer}가 된다.`,
        "나의 칸 수가 정해진 배수인 경우를 구하나 최소 조건을 적용하지 않는다.",
        "나의 허용 배수를 작은 것부터 쓰고 가의 칸 수와 합계가 맞는 첫 짝을 고른다.",
        "가의 칸 수에 포장 배수 조건을 적용한다.",
      ],
    );
  },
});

export const equivalentFamilies = [
  blankStock,
  pooledBatches,
  inventoryDifference,
  slideBlanks,
  threePrintRuns,
  doubleTrays,
];
