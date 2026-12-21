import {
  angleSides,
  angleVertex,
  sideLength,
  division,
  family,
  num,
  only,
  proof,
  range,
  requireCondition,
  solution,
} from "./shared";

const board = (id: number) => num(id) + "번";
const boards = (ids: readonly number[]) => ids.map(board).join(", ");
const compareRemainders = (a: number, b: number) => (a < b ? "가" : "나");
const restAnswer = (a: number, b: number, difference: number) =>
  "남은 각이 큰 것은 " +
  compareRemainders(a, b) +
  " 틀, 차이는 작은 조각 " +
  num(difference) +
  "개";

function orders(cards: readonly number[]): number[][] {
  return cards.length === 0
    ? [[]]
    : cards.flatMap((card) =>
        orders(cards.filter((item) => item !== card)).map((tail) => [
          card,
          ...tail,
        ]),
      );
}

const logAnswer = (wrong: number, order: readonly number[]) =>
  `잘못된 기록 ${board(wrong)}, 작은 각부터 ${boards(order)}`;

export const comparisonFamilies = [
  family(1, {
    key: "corner-remainders",
    difficulty: "심화하",
    title: "같은 모서리에서 가려진 부분",
    insight:
      "전체 각이 같을 때 가린 부분이 더 크면 남은 부분이 더 작다는 관계를 각을 포개어 확인한다.",
    prerequisites: [angleVertex, angleSides],
    prompt:
      "가 틀과 나 틀의 모서리는 꼭짓점과 두 변을 포개면 꼭 맞는다. 각 모서리의 한 변부터 같은 각 조각을 빈틈없이 붙여 안쪽 일부를 가렸다. 가 틀에 $@$개, 나 틀에 $@$개를 붙였고 두 틀 모두 가리지 않은 부분이 남았다. 가리지 않은 각이 더 큰 틀을 쓰고, 두 남은 각을 포개었을 때 큰 쪽에 작은 조각 몇 개만큼 더 남는지 설명하시오.",
    editions: [
      [2, 5],
      [6, 2],
      [3, 8],
      [9, 3],
    ],
    explain([a, b]) {
      const d = Math.abs(a - b);
      return solution(
        restAnswer(a, b, d),
        [
          "두 틀의 꼭짓점과 같은 쪽 변을 포개면 반대쪽 변까지 겹친다. 따라서 전체 모서리의 벌어진 정도가 같다.",
          "같은 크기의 모서리임을 확인했다.",
          "한 틀의 모서리를 종이에 옮겨 겹쳐도 된다.",
          "틀의 변 길이로 전체 각을 판단했다.",
        ],
        [
          `붙인 조각은 모두 같은 각이다. ${num(a)}개를 붙인 가 틀과 ${num(b)}개를 붙인 나 틀 중 ${a > b ? "가" : "나"} 틀에서 더 많이 가렸다. 전체가 같으므로 ${compareRemainders(a, b)} 틀의 남은 각이 더 크다.`,
          "붙인 개수로 가린 각을 비교했다.",
          "가린 부분 끝의 두 변 중 어느 것이 전체의 끝에 가까운지 확인해도 된다.",
          "더 많이 가린 쪽의 남은 각이 더 크다고 했다.",
        ],
        [
          `두 남은 각은 전체의 끝 변을 기준으로 포갤 수 있다. 더 남는 부분은 두 틀이 덮은 양의 차와 같으므로 조각 ${num(`${Math.max(a, b)}-${Math.min(a, b)}=${d}`)}개만큼이다.`,
          "가린 조각 수의 차를 구했다.",
          "적게 붙인 쪽에 조각을 더 붙여 두 틀의 가린 양을 같게 만들어도 된다.",
          "두 개수를 더했다.",
        ],
      );
    },
    check([a, b]) {
      const visible = range(1, Math.max(a, b) + 1).map((slot) => [
        slot > a,
        slot > b,
      ]);
      const d = visible.filter(([x, y]) => x !== y).length;
      requireCondition(d > 0 && Math.min(a, b) > 0);
      return proof(
        restAnswer(a, b, d),
        ["꼭짓점", "전체"],
        ["더 많이 가렸다", "남은 각"],
        `=${d}`,
      );
    },
  }),
  family(1, {
    key: "folded-gauges",
    difficulty: "심화하",
    title: "접는 횟수가 다른 각 본",
    insight:
      "크기가 서로 다른 조각 수를 그대로 비교하면 안 되므로 반 접은 본과 두 번 접은 본을 같은 각 조각으로 바꾼다.",
    prerequisites: [angleVertex, division],
    prompt:
      "한 각 본을 두 변이 포개지게 반으로 접어 큰 조각을 만들고, 그 큰 조각을 같은 방법으로 다시 반 접어 작은 조각을 만들었다. 가의 각에는 큰 조각 $@$개가, 나의 각에는 작은 조각 $@$개가 꼭 맞는다. 각각 각의 꼭짓점에서 시작해 빈틈이나 겹침 없이 이어 붙였다. 더 큰 각의 이름과, 두 각의 차가 작은 조각 몇 개의 크기인지 풀이를 쓰시오.",
    editions: [
      [2, 5],
      [4, 6],
      [5, 7],
      [3, 10],
    ],
    explain([large, small]) {
      const a = 2 * large,
        d = Math.abs(a - small),
        who = a > small ? "가" : "나";
      return solution(
        `${who}의 각, 작은 조각 ${num(d)}개`,
        [
          "큰 조각을 꼭짓점에서 반으로 포갰으므로 작은 조각 둘의 벌어진 정도를 이어 붙이면 큰 조각과 같다.",
          "큰 조각 하나와 작은 조각 둘을 대응시켰다.",
          "큰 조각 안에 작은 조각을 두 장 옮겨 보아도 된다.",
          "큰 조각과 작은 조각의 벌어진 정도를 같게 보았다.",
        ],
        [
          `가의 각에 들어간 큰 조각 ${num(large)}개를 모두 작은 조각으로 바꾸면 ${num(`${large}\\times2=${a}`)}개이다. 나의 각은 이미 작은 조각 ${num(small)}개로 되어 있다.`,
          "가의 각을 작은 조각 수로 바꿨다.",
          "가와 나를 모두 큰 조각과 남은 작은 조각으로 나타내도 된다.",
          "나의 조각 수를 두 배로 했다.",
        ],
        [
          `같은 조각을 기준으로 ${num(Math.max(a, small))}개가 ${num(Math.min(a, small))}개보다 크므로 ${who}의 각이 더 많이 벌어졌다. 포갤 때 ${num(`${Math.max(a, small)}-${Math.min(a, small)}=${d}`)}개만큼 더 남는다.`,
          "같은 단위로 바꾼 결과를 비교했다.",
          "서로 맞는 조각을 짝짓고 나머지만 세어도 된다.",
          "서로 다른 크기의 조각 개수를 그대로 뺐다.",
        ],
      );
    },
    check([large, small]) {
      const a = Array.from({ length: large }, () => [1, 1]).flat();
      requireCondition(large > 0 && small > 0 && a.length !== small);
      const d = range(
        Math.min(a.length, small) + 1,
        Math.max(a.length, small),
      ).length;
      return proof(
        `${a.length > small ? "가" : "나"}의 각, 작은 조각 ${num(d)}개`,
        "작은 조각 둘",
        `=${a.length}`,
        `=${d}`,
      );
    },
  }),
  family(1, {
    key: "smaller-tallies",
    difficulty: "심화중",
    title: "각 본마다 붙인 비교 개수표",
    insight:
      "같은 각끼리는 더 작은 본의 집합이 같고 다른 크기는 비교 개수가 달라진다는 사실을 이용해 동률을 복원한다.",
    prerequisites: [angleSides, sideLength],
    prompt:
      "번호가 차례로 붙은 각 본 다섯 장을 꼭짓점과 한 변을 맞추어 서로 포갰다. 각 본에 대해 나머지 중 그 본보다 각이 엄격히 작은 것의 수를 세었다. 처음부터 다섯째 본까지 차례로 $@$개, $@$개, $@$개, $@$개, $@$개이다. 크기가 같은 본을 모두 묶어 쓰고 그 묶음보다 큰 각은 몇 장인지 묶음별로 설명하시오.",
    editions: [
      [0, 2, 0, 3, 3],
      [3, 0, 1, 1, 3],
      [1, 4, 1, 0, 1],
      [2, 0, 4, 2, 0],
    ],
    explain(v) {
      const repeated = [...new Set(v)]
        .filter((n) => v.filter((x) => x === n).length > 1)
        .sort((a, b) => a - b);
      const group = (n: number) => range(1, 5).filter((i) => v[i - 1] === n);
      return solution(
        repeated
          .map(
            (n) =>
              `${boards(group(n))} 묶음보다 큰 각 ${num(v.filter((x) => x > n).length)}장`,
          )
          .join(" / "),
        [
          "두 본의 벌어진 정도가 같으면, 두 본보다 작은 각의 목록도 같으므로 개수표가 같다.",
          "같은 크기의 본은 같은 수를 갖는다고 설명했다.",
          "한 본에 꼭 맞는 다른 본에서 작은 각을 다시 찾아도 된다.",
          "변의 길이로 같은 크기를 판단했다.",
        ],
        [
          `크기가 서로 다르면 큰 본의 개수표에는 작은 본도 들어간다. 작은 본보다 더 작은 각들은 그대로 들어가므로 두 개수표는 다르다. 따라서 개수가 같은 본을 모으면 ${repeated.map((n) => `${num(n)}개인 ${boards(group(n))}`).join(", ")}이다.`,
          "개수표가 같은 본을 찾아 묶었다.",
          "같은 번호끼리가 아니라 같은 기록값끼리 줄을 연결해도 된다.",
          "개수표가 같은 이유를 확인하지 않고 번호가 이웃한 본을 묶었다.",
        ],
        [
          `더 큰 각은 그 묶음의 수보다 큰 수가 적힌 본이다. ${repeated.map((n) => `${num(n)}개인 묶음보다 큰 본은 ${v.some((x) => x > n) ? boards(range(1, 5).filter((i) => v[i - 1] > n)) : "없음"}이므로 ${num(v.filter((x) => x > n).length)}장이다`).join(". ")}.`,
          "비교 개수가 더 큰 본을 셌다.",
          "다섯 장에서 같은 묶음의 장수와 더 작은 장수를 빼도 된다.",
          "같은 크기의 본을 더 큰 쪽에 포함했다.",
        ],
      );
    },
    check(v) {
      const levels = range(1, 5)
        .map((i) => ({ i, count: v[i - 1] }))
        .sort((a, b) => a.count - b.count);
      const groups = range(0, 4).map((count) =>
        levels.filter((x) => x.count === count),
      );
      for (const [n, g] of groups.entries())
        if (g.length)
          requireCondition(levels.filter((x) => x.count < n).length === n);
      const ties = groups.filter((g) => g.length > 1);
      requireCondition(ties.length > 0);
      return proof(
        ties
          .map(
            (g) =>
              `${boards(g.map((x) => x.i))} 묶음보다 큰 각 ${num(5 - g[0].count - g.length)}장`,
          )
          .join(" / "),
        "목록",
        ties.map((g) => boards(g.map((x) => x.i))),
        ties.map((g) => num(5 - g[0].count - g.length)),
      );
    },
  }),
  family(1, {
    key: "shared-cover-boundary",
    difficulty: "심화중",
    title: "교대로 필요한 모서리 덮개",
    insight:
      "같아도 되는 아래 기준과 꼭 넘어가면 안 되는 위 기준을 서로 다른 전시 틀에서 가져와 교집합을 찾는다.",
    prerequisites: [angleVertex, angleSides],
    prompt:
      "각 본에 $1$번부터 $@$번까지 번호를 붙였다. 번호가 클수록 각이 크다. 같은 번호의 본은 여러 장 있어서 여러 번 쓸 수 있다. 모두 꼭짓점과 한 변을 맞추어 각을 비교한다. 낮 전시에서는 $@$번 본을 안에 빈틈없이 담거나 그보다 더 큰 덮개를 써야 하고, 덮개는 $@$번 본보다는 작아야 한다. 밤 전시에서는 $@$번 본을 담거나 그보다 더 큰 덮개를 쓰되, 덮개는 $@$번 본보다 작아야 한다. 같은 번호의 덮개를 두 전시에 쓰려 한다. 낮에만 쓸 수 있는 번호와 두 전시에 다 쓸 수 있는 번호를 모두 쓰시오.",
    editions: [
      [9, 2, 7, 4, 8],
      [10, 3, 9, 1, 7],
      [11, 1, 10, 3, 8],
      [12, 2, 8, 5, 10],
    ],
    explain([, a, b, c, d]) {
      const day = range(a, b - 1),
        night = range(c, d - 1);
      const shared = range(Math.max(a, c), Math.min(b, d) - 1);
      const dayOnly = day.filter((x) => !night.includes(x));
      return solution(
        `낮에만 ${boards(dayOnly)} / 두 전시 ${boards(shared)}`,
        [
          `낮에는 ${board(a)}와 꼭 맞아도 덮을 수 있으므로 그 번호부터 된다. ${board(b)}와 같으면 위 조건에 맞지 않으므로 낮에 되는 번호는 ${boards(day)}이다.`,
          "낮의 아랫번호를 포함하고 윗번호를 뺐다.",
          "번호를 차례로 쓰고 낮에 가능한 부분을 표시해도 된다.",
          "낮에 같은 크기로 담는 경우를 제외했다.",
        ],
        [
          `밤에는 ${board(c)}부터 ${board(d - 1)}까지 된다. 작은 쪽은 같아도 괜찮지만 큰 쪽은 같으면 안 되므로 밤에 되는 번호는 ${boards(night)}이다.`,
          "밤의 두 끝에서 같은 크기 처리를 구별했다.",
          "앞 조건과 뒤 조건을 각 본마다 확인해도 된다.",
          "밤의 위 기준 번호도 포함했다.",
        ],
        [
          `두 목록에 공통으로 들어 있는 번호는 ${boards(shared)}이다. 낮 목록에서 이 번호들을 빼면 ${boards(dayOnly)}만 남는다. 낮 목록을 모두 확인했으므로 다른 번호는 없다.`,
          "두 목록의 공통 부분을 먼저 찾았다.",
          "같은 번호 두 줄을 나란히 두고 둘 다 표시된 칸을 찾아도 된다.",
          "밤에만 나오는 번호도 낮 전시 답에 넣었다.",
        ],
      );
    },
    check([n, a, b, c, d]) {
      requireCondition(n >= b && n >= d && a > 0 && c > 0);
      const day = range(1, n).filter((x) => x >= a && x < b),
        night = range(1, n).filter((x) => x >= c && x < d);
      const shared = day.filter((x) => night.includes(x)),
        dayOnly = day.filter((x) => !night.includes(x));
      requireCondition(shared.length > 0 && dayOnly.length > 0);
      return proof(
        `낮에만 ${boards(dayOnly)} / 두 전시 ${boards(shared)}`,
        boards(day),
        boards(night),
        [boards(shared), boards(dayOnly)],
      );
    },
  }),
  family(1, {
    key: "comparison-budget",
    difficulty: "심화상",
    title: "두 번만 포갤 수 있는 각 본",
    insight:
      "한 번 비교한 뒤 양쪽에 남는 후보 수를 각각 따져 두 번 안에 성공을 보장하는 첫 선택을 모두 찾는다.",
    prerequisites: [angleVertex, angleSides],
    prompt:
      "각이 서로 다른 본 $@$장이 있다. 벌어진 정도가 작은 것부터 $1$번, $2$번, 그다음 번호 순으로 붙였다. 표의 각은 본 중 하나와 크기가 같다. 표의 각과 본 하나를 꼭짓점과 한 변에 맞추어 포개면 표의 각이 본보다 작은지, 같은지, 큰지 알 수 있다. 두 번째에 포갤 본은 첫 결과를 알고 고를 수 있다. 표의 각이 무엇이든 두 번 안에 번호를 알아내려면 처음 포갤 수 있는 번호를 모두 쓰고 까닭을 설명하시오.",
    editions: [[4], [5], [6], [7]],
    explain([n]) {
      const valid = range(Math.max(1, n - 3), Math.min(n, 4));
      return solution(
        boards(valid),
        [
          "처음 고른 본에 딱 맞으면 그 번호가 답이다. 표가 더 작으면 그 앞의 본만, 표가 더 크면 그 뒤의 본만 후보가 된다.",
          "첫 결과가 같음인지 작거나 큼인지 나누었다.",
          "작은 쪽과 큰 쪽에 번호를 따로 적어도 된다.",
          "첫 비교에서 맞지 않는 모든 본을 다시 후보로 두었다.",
        ],
        [
          `한 번만 더 포갤 수 있을 때 남은 후보가 ${num(3)}장이면 가운데 본을 골라 작음, 같음, 큼의 세 결과로 나눌 수 있다. ${num(2)}장이면 어느 한 장을 골라 같음과 다름으로 가리고, 한 장이면 이미 정해진다. ${num(4)}장 이상이면 세 결과 중 어느 하나에 두 장 이상이 남으므로 번호를 보장할 수 없다.`,
          "한 번에 남은 세 후보까지 가릴 수 있음을 보였다.",
          "후보 넷에서 어느 하나를 골라도 한쪽에 둘 이상 남는지 확인해도 된다.",
          "마지막 한 번에 후보 네 장을 항상 가릴 수 있다고 했다.",
        ],
        [
          `따라서 처음 번호의 앞과 뒤에 각각 많아야 ${num(3)}장이 있어야 한다. 앞이 세 장 이하면 처음 번호는 ${board(Math.min(n, 4))}까지, 뒤가 세 장 이하면 ${board(Math.max(1, n - 3))}부터이다. 두 조건을 다 만족하는 번호는 ${boards(valid)}이다. 이 범위 안에서는 어느 쪽으로 후보가 남아도 두 번째 비교로 결정된다.`,
          "한쪽만이 아니라 앞뒤 모두 세 장 이하인 조건을 적용했다.",
          "처음 번호별로 앞 장수와 뒤 장수를 두 줄에 적어도 된다.",
          "앞쪽 조건만 적용했다.",
        ],
      );
    },
    check([n]) {
      requireCondition(n >= 4 && n <= 7);
      const candidates = range(1, n);
      const resolvable = (remaining: number[]) =>
        remaining.length <= 1 ||
        remaining.some(
          (mid) =>
            remaining.filter((x) => x < mid).length <= 1 &&
            remaining.filter((x) => x > mid).length <= 1,
        );
      const valid = candidates.filter(
        (first) =>
          resolvable(candidates.filter((x) => x < first)) &&
          resolvable(candidates.filter((x) => x > first)),
      );
      return proof(
        boards(valid),
        ["더 작으면", "더 크면"],
        ["가운데", "4"],
        boards(valid),
      );
    },
  }),
  family(1, {
    key: "faulty-comparison-log",
    difficulty: "심화상",
    title: "수리 전에 남긴 각 비교 일지",
    insight:
      "믿을 수 있는 비교로 틀린 기록을 드러낸 뒤, 남은 기록을 함께 적용해 끼워 넣을 위치를 확정한다.",
    prerequisites: [angleVertex, sideLength],
    prompt:
      "각이 서로 다른 본 네 장에 $1$번부터 $4$번까지 번호를 붙였다. 꼭짓점과 한 변을 맞추어 포갠 결과, $@$번은 $@$번보다 작고 $@$번은 $@$번보다 작다는 사실은 정확하다. 오래된 일지에는 다음 네 기록 중 딱 하나가 틀리다. 첫째는 $@$번이 $@$번보다 작다, 둘째는 $@$번이 $@$번보다 작다, 셋째는 $@$번이 $@$번보다 작다, 넷째는 $@$번이 $@$번보다 작다는 기록이다. 틀린 기록의 번호와 각이 작은 본부터의 순서를 모두 쓰시오.",
    editions: [
      [1, 2, 2, 3, 3, 1, 4, 2, 1, 4, 4, 3],
      [2, 1, 1, 4, 3, 1, 4, 2, 2, 3, 3, 4],
      [3, 1, 1, 4, 2, 1, 3, 2, 4, 3, 2, 4],
      [4, 2, 2, 1, 3, 2, 4, 3, 3, 1, 1, 4],
    ],
    explain([a, b, , c, ...entries]) {
      const d = only(range(1, 4).filter((x) => ![a, b, c].includes(x)));
      const comparisons = range(0, 3).map((i) => [
        entries[2 * i],
        entries[2 * i + 1],
      ]);
      const wrong = comparisons.findIndex(([x, y]) => x === c && y === a) + 1;
      const order = [a, d, b, c];
      return solution(
        logAnswer(wrong, order),
        [
          `정확한 기록을 이어 놓으면 ${board(a)}이 ${board(b)}보다 작고 ${board(b)}이 ${board(c)}보다 작다. 그래서 ${board(a)}은 ${board(c)}보다 작다.`,
          "두 정확한 비교를 같은 방향으로 이어 썼다.",
          "작은 각부터 세 본을 한 줄에 두어도 된다.",
          "이어지는 비교 중 하나의 방향을 거꾸로 읽었다.",
        ],
        [
          `일지의 ${num(wrong)}번째 기록은 ${board(c)}이 ${board(a)}보다 작다고 했으므로 정확한 비교와 반대이다. 틀린 것은 딱 하나여서 이 기록을 제외한 나머지 세 기록은 모두 맞다.`,
          "이미 확실한 두 끝의 순서와 어긋나는 기록을 찾았다.",
          "일지의 네 줄을 정확한 순서에 하나씩 대조해도 된다.",
          "정확하다고 주어진 기록도 고치려고 했다.",
        ],
        [
          `나머지 기록에서 ${board(d)}은 ${board(a)}보다 크고 ${board(b)}보다 작다. 따라서 사이에 끼워 넣으면 ${boards(order)} 순서만 가능하다. ${board(d)}은 ${board(b)}보다 작아 ${board(c)}보다도 작으므로 남은 기록과도 맞는다.`,
          "남은 본의 앞과 뒤를 모두 밝혔다.",
          "끼워 넣을 수 있는 네 위치를 하나씩 확인해도 된다.",
          "앞뒤 제한 중 한 쪽만 확인했다.",
        ],
      );
    },
    check(v) {
      const relations = range(0, 5).map((i) => [v[2 * i], v[2 * i + 1]]);
      const [order] = only(
        orders([1, 2, 3, 4]).flatMap((order) => {
          const wrong = relations.flatMap(([a, b], i) =>
            order.indexOf(a) > order.indexOf(b) ? [i] : [],
          );
          return wrong.length === 1 && wrong[0] >= 2
            ? [[order, wrong[0]] as const]
            : [];
        }),
      );
      const wrong =
        relations
          .slice(2)
          .findIndex(([a, b]) => order.indexOf(a) > order.indexOf(b)) + 1;
      return proof(
        logAnswer(wrong, order),
        "정확한 기록",
        `${num(wrong)}번째`,
        boards(order),
      );
    },
  }),
];
