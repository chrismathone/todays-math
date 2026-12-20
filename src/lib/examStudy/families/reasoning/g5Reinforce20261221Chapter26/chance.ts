import {
  add,
  eq,
  family,
  list,
  m,
  mark,
  proof,
  range,
  requireCondition,
  response,
  sub,
  sum,
  times,
  tuples,
} from "./shared";

const multiples = "e5-1-2-1-c2";
const rangeEnds = "e5-2-1-2-c3";
const halfText = (hits: number, total: number) =>
  2 * hits === total
    ? "반반"
    : 2 * hits > total
      ? "반반보다 높음"
      : "반반보다 낮음";
const halfSentence = (hits: number, total: number) =>
  2 * hits === total
    ? "반반이다"
    : 2 * hits > total
      ? "반반보다 높다"
      : "반반보다 낮다";
const equalChance = "\\frac{1}{2}";

const eligibleMultiples = family({
  key: "eligible-multiples",
  lesson: 3,
  difficulty: "심화하",
  title: "사용할 수 있는 번호표부터 골라 비교한 당첨 가능성",
  insight:
    "번호 제한으로 뽑을 수 있는 표를 바꾼 다음, 그 안에서만 당첨 표와 당첨이 아닌 표를 센다.",
  prerequisites: [multiples, "e5-2-1-1-c1"],
  prompt:
    "공방에서 $1$번부터 $@$번까지 번호가 적힌 표를 한 장씩 만들었다. 신청자에게는 $@$번 이상인 표만 모아 잘 섞고, 그중 한 장을 뽑게 한다. 남긴 표는 어느 것이나 뽑힐 가능성이 같고, 뽑은 번호가 $@$의 배수이면 당첨이다. 당첨표의 번호를 모두 쓰고, 당첨 가능성이 반반과 비교해 어떤지 설명하시오.",
  editions: [
    [8, 3, 2],
    [13, 5, 3],
    [12, 6, 2],
    [17, 10, 4],
  ],
  explain([last, first, d]) {
    const total = last - first + 1;
    const hits = range(first, last).filter((x) => x % d === 0);
    return response(
      `당첨 번호 ${list(hits)}, ${halfText(hits.length, total)}`,
      mark(
        `${m(first)}번 이상은 기준 번호도 포함하므로, 실제 뽑기는 ${m(first)}번부터 ${m(last)}번까지의 표로 한다. 따라서 남긴 표는 ${eq(last + "-" + first + "+1", total)}장이다.`,
        "뽑을 수 있는 표의 시작과 끝을 골랐다.",
        "남긴 번호를 모두 적어 그 개수를 세어도 된다.",
        "처음 만든 모든 표를 뽑을 수 있다고 보았다.",
      ),
      mark(
        `${m(d)}의 배수 중 남긴 번호에 속하는 것은 ${list(hits)}이므로 당첨표는 ${m(hits.length)}장이다.`,
        "남긴 구간에서 배수를 한 개 이상 정확히 찾았다.",
        "남긴 번호를 하나씩 나누어 나머지가 없는 경우만 골라도 된다.",
        "꺼내 둔 번호에 해당하는 배수를 당첨표에 넣었다.",
      ),
      mark(
        `당첨이 아닌 표는 ${sub(total, hits.length)}장이다. 남긴 표는 각각 뽑힐 가능성이 같으므로 두 종류의 장수를 비교한다. 당첨표 수와 당첨이 아닌 표 수를 견주면 ${2 * hits.length === total ? "같은 수이므로" : 2 * hits.length > total ? "당첨표가 더 많으므로" : "당첨표가 더 적으므로"} 당첨 가능성이 ${halfSentence(hits.length, total)}.`,
        "당첨이 아닌 장수를 구해 당첨표 수와 비교했다.",
        "당첨표 수를 두 배 하여 남은 전체 표 수와 비교해도 된다.",
        "당첨 번호가 둘 이상이면 가능성이 반반보다 높다고 판단했다.",
      ),
    );
  },
  check([last, first, d]) {
    requireCondition(first > 1 && last >= first && d > 1);
    const available = range(1, last).filter((i) => i >= first);
    const winning = range(1, last)
      .map((i) => i * d)
      .filter((i) => available.includes(i));
    const missing = available.filter((i) => !winning.includes(i)).length;
    requireCondition(winning.length > 0 && missing > 0);
    return proof(
      `당첨 번호 ${list(winning)}, ${halfText(winning.length, available.length)}`,
      [m(first), m(last), `=${available.length}$`],
      [list(winning), m(winning.length)],
      [`=${missing}$`, halfSentence(winning.length, available.length)],
    );
  },
});

const cutoffCertificates = family({
  key: "cutoff-certificates",
  lesson: 3,
  difficulty: "심화하",
  title: "한 번 뽑기에서 확실·반반·불가능을 가르는 기준 점수",
  insight:
    "각 장의 앞뒤 점수를 함께 읽어 네 결과를 정렬한 뒤, 경곗값을 포함하는 규칙으로 가능성의 세 구간을 구한다.",
  prerequisites: [rangeEnds, "e5-2-1-1-c1"],
  prompt:
    "네 개의 점수 패에 적힌 앞면과 뒷면 점수를 짝지어 나타내면 각각 $(@, @)$, $(@, @)$, $(@, @)$, $(@, @)$이다. 이 중 어느 패나 뽑힐 가능성이 같다. 패를 한 개 뽑아 그 패의 앞면과 뒷면 점수를 더한 값이 기준 점수 이상이면 성공이다. 기준 점수는 자연수이다. 성공이 확실한 가장 큰 기준, 성공이 불가능한 가장 작은 기준, 성공이 반반인 기준을 모두 구하고 까닭을 설명하시오.",
  editions: [
    [6, 8, 2, 5, 5, 7, 2, 7],
    [5, 11, 2, 6, 5, 6, 4, 15],
    [7, 6, 3, 3, 2, 15, 6, 5],
    [4, 11, 6, 15, 4, 8, 5, 13],
  ],
  explain(v) {
    const totals = [v[0] + v[1], v[2] + v[3], v[4] + v[5], v[6] + v[7]];
    const [a, b, c, d] = [...totals].sort((x, y) => x - y);
    const middle = range(b + 1, c);
    return response(
      `확실한 최대 기준 ${m(a)}점, 불가능한 최소 기준 ${m(d + 1)}점, 반반인 기준 ${list(middle)}점`,
      mark(
        `앞뒤 점수를 같은 패끼리 더하면 ${add(v[0], v[1])}점, ${add(v[2], v[3])}점, ${add(v[4], v[5])}점, ${add(v[6], v[7])}점이다. 작은 것부터 놓으면 ${list([a, b, c, d])}점이다.`,
        "두 개 이상의 패에서 짝에 맞게 앞뒤 점수를 더했다.",
        "패마다 한 줄에 합을 적은 후 크기 순으로 번호를 매겨도 된다.",
        "앞면 점수와 뒷면 점수를 서로 다른 결과로 셌다.",
      ),
      mark(
        `기준이 ${m(a)}점이면 가장 작은 합도 성공이므로 성공 가능성이 ${m(1)}이다. 이보다 높은 기준에서는 가장 작은 합이 성공하지 못한다. 가장 큰 합은 ${m(d)}점이라 기준이 ${add(d, 1)}점부터는 어느 패도 성공하지 못해 가능성이 ${m(0)}이다. 기준이 ${m(d)}점일 때는 가장 큰 합이 성공하므로 아직 불가능하지 않다.`,
        "확실하거나 불가능한 쪽의 경계 하나를 그 근거와 함께 구했다.",
        "최소 합과 최대 합 위에 기준을 표시하여 같은 값일 때 포함되는지 보여도 된다.",
        "기준과 합이 같을 때 실패로 판단했다.",
      ),
      mark(
        `성공과 실패가 반반이려면 네 패 중 두 패만 성공해야 한다. 작은 쪽 두 패는 실패하고 큰 쪽 두 패는 성공해야 하므로 기준은 ${m(b)}점 초과, ${m(c)}점 이하이다. 자연수 기준은 ${list(middle)}점이고 이때 성공 가능성은 ${m(equalChance)}이다.`,
        "두 패만 성공하도록 하는 두 경계를 모두 찾았다.",
        "기준을 한 점씩 올려 성공한 패가 두 개인 곳을 표시해도 된다.",
        "두 번째로 작은 합도 반반이 되는 기준에 포함했다.",
      ),
    );
  },
  check(v) {
    const values = range(0, 3).map((i) => sum(v.slice(i * 2, i * 2 + 2)));
    requireCondition(new Set(values).size === 4);
    const thresholds = range(1, Math.max(...values) + 1).map((x) => ({
      x,
      hits: values.filter((value) => value >= x).length,
    }));
    const certain = thresholds.filter((row) => row.hits === 4).at(-1)!.x;
    const impossible = thresholds.find((row) => row.hits === 0)!.x;
    const middle = thresholds
      .filter((row) => row.hits === 2)
      .map((row) => row.x);
    const ordered = [...values].sort((a, b) => a - b);
    return proof(
      `확실한 최대 기준 ${m(certain)}점, 불가능한 최소 기준 ${m(impossible)}점, 반반인 기준 ${list(middle)}점`,
      list(ordered),
      [m(certain), `=${impossible}$`, m(0), m(1)],
      [m(ordered[1]), m(ordered[2]), list(middle), m(equalChance)],
    );
  },
});

const twoSpinsThreshold = family({
  key: "two-spins-threshold",
  lesson: 3,
  difficulty: "심화중",
  title: "두 번의 순서를 구별하여 센 합의 가능성",
  insight:
    "두 번 돌릴 때 첫 숫자마다 둘째 숫자가 기준을 채울 경우를 세고, 같은 합이 나오는 서로 다른 순서를 따로 센다.",
  prerequisites: ["e3-1-3-2-c1", "e5-2-1-1-c1"],
  prompt:
    "돌림판에는 $@, @, @, @$가 적힌 네 칸이 있다. 각 칸에 멈출 가능성은 같고, 첫 결과에 관계없이 다음 번에도 네 칸에 멈출 가능성은 모두 같다. 두 번 돌려 나온 수의 합이 $@$ 이상이면 성공이다. 성공하는 경우의 수를 구하고, 첫 번째와 두 번째 결과의 순서를 고려하여 성공 가능성을 반반과 비교하시오.",
  editions: [
    [1, 3, 5, 8, 10],
    [2, 8, 12, 13, 20],
    [2, 5, 8, 11, 13],
    [3, 6, 9, 12, 12],
  ],
  explain(v) {
    const numbers = v.slice(0, 4),
      threshold = v[4];
    const minima = numbers.map((x) => threshold - x);
    const wins = minima.map((min) => numbers.filter((y) => y >= min));
    const counts = wins.map((row) => row.length),
      hits = sum(counts);
    return response(
      `성공 ${m(hits)}가지, ${halfText(hits, 16)}`,
      mark(
        `첫 번째 수마다 두 번째 수가 네 가지 가능하므로, 순서를 구별한 결과는 ${times(4, 4)}가지이다. 첫 번째가 달라져도 두 번째의 각 칸에 멈출 가능성이 같아, 이 결과들은 모두 같은 가능성을 갖는다.`,
        "첫 번째 수 하나에서 두 번째 수가 네 가지 가능함을 설명했다.",
        "두 번의 결과를 행과 열에 놓아 전체 칸을 세어도 된다.",
        "나온 수가 같은 두 번의 결과를 모두 빼고 셌다.",
      ),
      mark(
        `첫 번째 수가 ${list(numbers)}일 때 성공에 필요한 두 번째 수는 차례로 ${list(minima)} 이상이다. 가능한 두 번째 수는 ${wins.map((row, i) => `첫 수가 ${m(numbers[i])}이면 ${row.length ? list(row) : "없음"}`).join(", ")}이다. 따라서 첫 번째 수마다 성공하는 경우는 차례로 ${list(counts)}가지이다.`,
        "첫 번째 수 두 가지 이상에서 성공하는 두 번째 수를 정확히 골랐다.",
        "기준 이상인 두 수의 합만 표에서 찾아 표시해도 된다.",
        "합이 기준과 같은 경우를 성공에서 제외했다.",
      ),
      mark(
        `성공하는 경우는 ${eq(counts.join("+"), hits)}가지이고 전체 ${m(16)}가지의 절반은 ${m(8)}가지이다. 성공하는 경우가 절반과 ${hits === 8 ? "같으므로" : hits > 8 ? "견주어 많으므로" : "견주어 적으므로"} 성공 가능성은 ${halfSentence(hits, 16)}.`,
        "성공하는 경우의 전체 수를 구했다.",
        "실패 수를 세어 성공 수와 직접 비교해도 된다.",
        "첫 번째에 성공이 가능한 칸 수를 전체 네 칸의 절반과 비교했다.",
      ),
    );
  },
  check(v) {
    const n = v.slice(0, 4),
      t = v[4];
    requireCondition(new Set(n).size === 4);
    const pairs = n.flatMap((a) => n.map((b) => [a, b]));
    const hits = pairs.filter(([a, b]) => a + b >= t);
    const perFirst = n.map((a) => hits.filter(([b]) => a === b).length);
    return proof(
      `성공 ${m(hits.length)}가지, ${halfText(hits.length, pairs.length)}`,
      [`=${pairs.length}$`, "같은 가능성"],
      [list(n), list(perFirst)],
      [`=${hits.length}$`, halfSentence(hits.length, pairs.length)],
    );
  },
});

const twoBagExperiments = family({
  key: "two-bag-experiments",
  lesson: 3,
  difficulty: "심화중",
  title: "서로 따로 한 주머니 실험에서 처음의 빨간 공 수 찾기",
  insight:
    "서로 다른 변경 실험을 처음 상태로 되돌려 생각하고, 빨간 공이 파란 공보다 많거나 적을 때의 두 경계를 겹친다.",
  prerequisites: ["e5-2-1-1-c3", rangeEnds],
  prompt:
    "주머니에 빨간 공과 파란 공만 모두 $@$개 있다. 공들은 어느 것이나 뽑힐 가능성이 같다. 처음 상태에서 빨간 공을 $@$개 더 넣는 실험에서는 빨간 공을 뽑을 가능성이 반반보다 높았다. 그 실험과 별개로 처음 상태에서 파란 공을 $@$개 빼는 실험에서는 빨간 공을 뽑을 가능성이 반반보다 낮았다. 처음에 가능한 빨간 공의 수를 모두 쓰고 이유를 설명하시오.",
  editions: [
    [18, 8, 2],
    [23, 9, 3],
    [26, 11, 1],
    [21, 10, 4],
  ],
  explain([n, a, b]) {
    const low = Math.floor((n - a) / 2) + 1,
      high = Math.ceil((n - b) / 2) - 1;
    const candidates = range(low, high);
    return response(
      `처음 빨간 공 ${list(candidates)}개`,
      mark(
        `첫 실험의 전체는 ${add(n, a)}개이고, 그때 빨간 공 수의 두 배는 전체보다 커야 한다. 빨간 공의 두 배에서 새로 넣은 공을 두 번 빼면 처음 빨간 공 수의 두 배가 된다. 비교하는 쪽에서도 같은 수를 빼면 ${eq(n + a + "-" + a + "-" + a, n - a)}개가 된다. 따라서 처음 빨간 공 수의 두 배가 ${m(n - a)}개보다 커야 한다. 이를 처음 만족하는 수는 ${m(low)}개이다.`,
        "빨간 공을 더한 뒤에 빨간 공이 더 많아야 한다는 조건을 썼다.",
        "가능한 처음 공 개수마다 빨간 공을 더하여 두 색을 비교해도 된다.",
        "처음에도 빨간 공이 전체의 절반보다 많아야 한다고 보았다.",
      ),
      mark(
        `둘째 실험은 처음 상태에서 따로 한다. 빨간 공 수는 그대로이고 파란 공만 줄어 전체는 ${sub(n, b)}개이다. 빨간 공을 뽑을 가능성이 반반보다 낮으려면 빨간 공 수의 두 배가 이 전체보다 작아야 한다. 이를 만족하는 가장 큰 수는 ${m(high)}개이다.`,
        "둘째 실험을 별개로 보고 줄어든 전체와 빨간 공을 비교했다.",
        "파란 공을 뺀 뒤에도 파란 공이 더 많도록 하는 후보를 직접 찾아도 된다.",
        "빨간 공을 더한 주머니에서 바로 파란 공을 뺐다.",
      ),
      mark(
        `두 조건을 함께 지키면 빨간 공은 ${list(candidates)}개이다. 가장 많은 ${m(high)}개를 빨간 공으로 잡아도 파란 공이 ${sub(n, high)}개여서 ${m(b)}개를 뺄 수 있다. 따라서 이 범위의 수는 모두 가능하며, 어느 한쪽 경계를 벗어나면 그 실험 조건이 맞지 않는다.`,
        "두 범위의 공통 후보를 모두 찾았다.",
        "각 후보를 두 실험에 한 번씩 넣어서 확인해도 된다.",
        "두 실험 중 하나만 맞는 수까지 모두 적었다.",
      ),
    );
  },
  check([n, a, b]) {
    const first = range(1, n - 1).filter((r) => r + a > n - r);
    const second = range(1, n - 1).filter((r) => n - r >= b && r < n - r - b);
    const candidates = first.filter((r) => second.includes(r));
    requireCondition(
      candidates.length > 1 &&
        first.length > candidates.length &&
        second.length > candidates.length,
    );
    return proof(
      `처음 빨간 공 ${list(candidates)}개`,
      [`=${n - a}$`, m(first[0])],
      [`=${n - b}$`, m(second.at(-1)!)],
      [list(candidates), `=${n - candidates.at(-1)!}$`],
    );
  },
});

const fourTicketWindow = family({
  key: "four-ticket-window",
  lesson: 3,
  difficulty: "심화상",
  title: "두 심사 규칙이 각각 반반이 되는 연속 번호 네 장",
  insight:
    "배수 조건을 합치면서 겹친 표는 한 번만 세고, 두 규칙을 따로 적용해 정확히 절반인 시작 번호의 교집합을 찾는다.",
  prerequisites: [multiples, "e5-1-2-5-c1", "e5-2-1-1-c3"],
  prompt:
    "$@$번부터 $@$번까지 번호표가 한 장씩 있다. 붙어 있는 번호 넷을 한 묶음으로 골라 잘 섞고 한 장을 뽑는다. 고른 네 장 중 어느 표나 뽑힐 가능성은 같다. 가 규칙에서는 $@$의 배수이거나 $@$의 배수인 번호가 나오면 통과이고, 나 규칙에서는 $@$의 배수이거나 $@$의 배수인 번호가 나오면 통과이다. 한 번호가 한 규칙 안의 두 배수 조건을 모두 만족해도 한 장으로 센다. 가 규칙의 통과 가능성과 나 규칙의 통과 가능성이 각각 반반이 되는 묶음의 시작 번호를 모두 구하고, 빠뜨린 묶음이 없는 까닭을 쓰시오.",
  editions: [
    [22, 30, 3, 4, 2, 5],
    [21, 30, 3, 4, 3, 5],
    [10, 16, 3, 4, 3, 5],
    [21, 31, 3, 7, 4, 5],
  ],
  explain([first, last, a, b, c, d]) {
    const aMarked = range(first, last).filter(
      (x) => x % a === 0 || x % b === 0,
    );
    const bMarked = range(first, last).filter(
      (x) => x % c === 0 || x % d === 0,
    );
    const starts = range(first, last - 3);
    const rows = starts.map((s) => [
      s,
      aMarked.filter((x) => x >= s && x <= s + 3).length,
      bMarked.filter((x) => x >= s && x <= s + 3).length,
    ]);
    const aStarts = rows.filter(([, x]) => x === 2).map(([s]) => s);
    const bStarts = rows.filter(([, , y]) => y === 2).map(([s]) => s);
    const answer = aStarts.filter((s) => bStarts.includes(s));
    return response(
      `시작 번호 ${list(answer)}`,
      mark(
        `전체 번호 중 가 규칙의 통과표는 ${list(aMarked)}, 나 규칙의 통과표는 ${list(bMarked)}이다. 한 규칙에서 두 수의 배수인 표에도 같은 표시를 하나만 한다. 네 장이 뽑힐 가능성이 같아 각 규칙의 통과가 반반이려면 그 규칙의 표시가 네 장 중 정확히 두 장에 있어야 한다.`,
        "한 규칙의 통과표 목록을 작성했거나 반반이면 네 장 중 두 장이어야 함을 설명했다.",
        "각 규칙의 두 배수 목록을 먼저 따로 쓰고 겹치는 번호는 하나만 남겨도 된다.",
        "한 규칙에서 같은 표가 두 배수 조건을 만족하면 두 장으로 셌다.",
      ),
      mark(
        `넷째 번호가 ${m(last)}번을 넘을 수 없으므로 시작 번호는 ${m(first)}번부터 ${sub(last, 3)}번까지이다. 각 묶음에서 얻은 시작 번호, 가 규칙의 통과표 수, 나 규칙의 통과표 수를 이 순서로 적으면 ${tuples(rows)}이다.`,
        "시작 번호의 범위를 맞게 구했거나 후보 절반 이상에서 두 규칙의 통과 수를 정확히 셌다.",
        "시작 번호를 하나 옮길 때 빠지는 표와 새로 들어오는 표의 표시만 반영해도 된다.",
        "마지막 번호까지 전부 시작 번호가 될 수 있다고 보았다.",
      ),
      mark(
        `가 규칙에서 두 장인 시작 번호는 ${list(aStarts)}이고, 나 규칙에서 두 장인 시작 번호는 ${list(bStarts)}이다. 두 목록에 모두 든 ${list(answer)}에서만 각 규칙의 통과 가능성이 ${m(equalChance)}이다. 가능한 시작 번호를 처음부터 끝까지 모두 확인했으므로 다른 묶음은 없다.`,
        "각 규칙의 후보 중 두 목록에 모두 있는 시작 번호를 찾았다.",
        "세 수 중 뒤의 두 수가 모두 둘인 줄만 표시해도 된다.",
        "두 규칙 가운데 하나만 반반인 묶음도 포함했다.",
      ),
    );
  },
  check([first, last, a, b, c, d]) {
    const bounds = range(first, last);
    const flags = (n: number, p: number, q: number) =>
      new Set([
        ...range(1, last).map((x) => x * p),
        ...range(1, last).map((x) => x * q),
      ]).has(n);
    const aMarked = bounds.filter((n) => flags(n, a, b)),
      bMarked = bounds.filter((n) => flags(n, c, d));
    const rows = bounds
      .slice(0, -3)
      .map((s, i) => [
        s,
        bounds.slice(i, i + 4).filter((n) => aMarked.includes(n)).length,
        bounds.slice(i, i + 4).filter((n) => bMarked.includes(n)).length,
      ]);
    const firstWins = rows.filter((row) => row[1] === 2).map((row) => row[0]);
    const secondWins = rows.filter((row) => row[2] === 2).map((row) => row[0]);
    const answers = rows
      .filter((row) => row[1] === 2 && row[2] === 2)
      .map((row) => row[0]);
    requireCondition(
      answers.length > 0 &&
        firstWins.length > answers.length &&
        secondWins.length > answers.length,
    );
    return proof(
      `시작 번호 ${list(answers)}`,
      [list(aMarked), list(bMarked), "정확히 두 장"],
      [m(first), `=${last - 3}$`, tuples(rows)],
      [list(firstWins), list(secondWins), list(answers), m(equalChance)],
    );
  },
});

const threeColorReconstruction = family({
  key: "three-color-reconstruction",
  lesson: 3,
  difficulty: "심화상",
  title: "세 번의 주머니 실험에서 가능한 세 색 공의 수",
  insight:
    "한 색과 나머지 전체의 반반 조건으로 파란 공을 고정하고, 별개의 두 제거 실험의 비교를 함께 만족하는 빨강·초록의 짝을 모두 찾는다.",
  prerequisites: ["e5-2-1-1-c3", rangeEnds, "e3-1-3-1-c1"],
  prompt:
    "주머니에 빨간 공, 초록 공, 파란 공이 모두 $@$개 있다. 각 색은 한 개 이상이고, 어느 공이나 뽑힐 가능성이 같다. 아래 실험은 매번 같은 처음 상태에서 따로 시작한다. 빨간 공을 $@$개 더 넣으면 파란 공이 뽑힐 가능성이 반반이다. 파란 공을 $@$개 빼면 파란 공이 뽑힐 가능성이 초록 공이 뽑힐 가능성보다 여전히 높다. 초록 공을 $@$개 빼면 초록 공이 뽑힐 가능성이 빨간 공이 뽑힐 가능성보다 여전히 높다. 처음 빨간 공, 초록 공, 파란 공의 수를 순서대로 쓰는 방법을 모두 구하고 이유를 설명하시오.",
  editions: [
    [33, 1, 4, 4],
    [27, 1, 3, 1],
    [30, 4, 5, 2],
    [29, 3, 6, 2],
  ],
  explain([n, a, b, c]) {
    const blue = (n + a) / 2,
      rest = n - blue,
      ceiling = blue - b - 1;
    const greens = range(1, Math.min(ceiling, rest - 1));
    const candidates = greens.map((g) => [rest - g, g, g - c]);
    const answers = candidates
      .filter(([r, , after]) => after > r)
      .map(([r, g]) => [r, g, blue]);
    return response(
      `빨강, 초록, 파랑의 순서로 ${tuples(answers)}개`,
      mark(
        `빨간 공을 더 넣은 실험에서 전체 공은 ${add(n, a)}개이다. 파랑이 반반이라는 말은 파란 공의 수와 그 밖의 공의 수가 같다는 뜻이다. 파란 공은 더 넣지도 빼지도 않았으므로 처음부터 ${eq(n + a + "\\div2", blue)}개이고, 처음 빨강과 초록의 합은 ${sub(n, blue)}개이다.`,
        "파란 공과 나머지 공의 수가 같아야 함을 이용했다.",
        "파란 공 한 개와 파란색이 아닌 공 한 개를 짝지어도 된다.",
        "세 색의 수가 모두 같아야 반반이라고 보았다.",
      ),
      mark(
        `파란 공을 빼는 실험에서 파란 공은 ${sub(blue, b)}개가 남는다. 그때 초록 공은 그대로이고 이 수보다 적어야 하므로, 처음 초록 공은 ${m(ceiling)}개 이하이다. 빨강도 적어도 한 개이므로, 이 조건을 지키는 초록 공 후보는 ${list(greens)}개이다.`,
        "파란 공을 뺀 뒤에도 파랑이 더 많이 남는다는 조건을 범위로 나타냈다.",
        "파란 공의 남은 수와 초록 공을 직접 비교해 후보를 지워도 된다.",
        "파란 공을 뺀 뒤 파랑과 초록이 같은 경우까지 넣었다.",
      ),
      mark(
        `초록 공을 빼는 실험에서는 빨간 공을 건드리지 않는다. 초록 공 후보를 하나씩 쓰고 두 색의 합에서 초록 공 수를 빼 빨간 공 수를 구하면, 빨강, 처음 초록, 뺀 뒤 초록을 차례로 적은 결과는 ${tuples(candidates.filter(([, g]) => g >= c))}이다. ${m(c)}개보다 적은 초록 공 후보로는 이 실험을 할 수 없어 뺀다. 남은 후보에서 뺀 뒤 초록이 빨강보다 큰 경우만 남기고, 처음 파랑 ${m(blue)}개를 붙이면 ${tuples(answers)}이다. 이 경우들은 두 제거 실험을 모두 할 수 있으며, 앞에서 모든 초록 공 후보를 살폈다.`,
        "초록 공을 뺀 뒤 빨강보다 많은 경우를 골랐다.",
        "빨강부터 하나씩 정하고 나머지 공 수를 정해 두 제거 실험을 확인해도 된다.",
        "파란 공을 이미 뺀 주머니에서 초록 공을 이어서 뺐다.",
      ),
    );
  },
  check([n, a, b, c]) {
    const rows = range(1, n - 2).flatMap((g) =>
      range(1, n - g - 1).map((r) => [r, g, n - g - r]),
    );
    const half = rows.filter(([, , blue]) => 2 * blue === n + a);
    const blueRows = half.filter(([, g, blue]) => blue - b > g);
    const greenRows = half.filter(([r, g]) => g - c > r);
    const answers = blueRows.filter(([r, g]) => g - c > r);
    requireCondition(
      answers.length > 0 &&
        answers.length < blueRows.length &&
        answers.length < greenRows.length,
    );
    const blue = answers[0][2];
    return proof(
      `빨강, 초록, 파랑의 순서로 ${tuples(answers)}개`,
      [`=${n + a}$`, `=${blue}$`, `=${n - blue}$`],
      [`=${blue - b}$`, m(blue - b - 1), list(blueRows.map(([, g]) => g))],
      [
        tuples(
          blueRows.filter(([, g]) => g >= c).map(([r, g]) => [r, g, g - c]),
        ),
        tuples(answers),
      ],
    );
  },
});

export const chanceFamilies = [
  eligibleMultiples,
  cutoffCertificates,
  twoSpinsThreshold,
  twoBagExperiments,
  fourTicketWindow,
  threeColorReconstruction,
];
