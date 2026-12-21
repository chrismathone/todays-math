import {
  eq,
  family,
  list,
  m,
  mark,
  only,
  prerequisites as p,
  range,
  times,
  verified,
} from "./shared";

const lesson = 7;
const code = (man: number, units: number) => man * 10000 + units;

export const comparing = [
  family({
    key: "three-mixed-count-labels",
    lesson,
    difficulty: "심화하",
    title: "표기 방법이 다른 세 자료의 순위",
    insight:
      "천만과 만을 같은 단위에 넣고 두 동률 후보의 낱개까지 비교해 혼합 표기의 순위를 정한다.",
    prerequisites: [p.million, p.zero],
    prompt:
      "가 지점의 재고는 $@$천만 $@$만 개, 나 지점은 $@$만 $@$개, 다 지점은 $@$개이다. 세 지점을 재고가 많은 순서로 쓰고, 두 지점의 만 묶음 수가 같을 때는 어느 부분을 비교했는지 설명하시오.",
    editions: [
      [2, 417, 2417, 6500, 24169900],
      [3, 28, 3028, 450, 30289900],
      [4, 275, 4275, 1300, 42750100],
      [5, 46, 5045, 7080, 50460440],
    ],
    answer: ([first, second, third]) =>
      `${[first, second, third].map((i) => ["가", "나", "다"][i]).join(", ")} 순이다.`,
    model([ten, a, b, units, c]) {
      const aMan = ten * 1000 + a,
        cMan = Math.floor(c / 10000),
        cUnits = c % 10000;
      const labels = ["가", "나", "다"];
      const boards = [
        [aMan, 0, 0],
        [b, units, 1],
        [cMan, cUnits, 2],
      ];
      const ranking = [...boards]
        .sort(([m1, l1], [m2, l2]) => m2 - m1 || l2 - l1)
        .map((r) => r[2]);
      return [
        ranking,
        mark(
          `천만은 만이 천 개이므로 가는 만 묶음 ${eq(`${ten}${times}1000+${a}`, aMan)}개이고 낱개는 없다. 나는 만 묶음 ${m(b)}개와 낱개 ${m(units)}개이다.`,
          "가의 천만 부분을 만 단위로 바꾼다.",
          "가와 나를 모두 낱개의 수로 써도 된다.",
          "천만과 만 앞의 숫자를 그대로 이어 붙인다.",
        ),
        mark(
          `다의 수에서 오른쪽 네 자리가 낱개 묶음이다. 다는 만 묶음 ${m(cMan)}개와 낱개 ${m(cUnits)}개이다.`,
          "다의 수를 어느 쪽에서 네 자리씩 끊는지 적는다.",
          "다의 수에 있는 만의 자리 이상과 그 아래를 분리한다.",
          "다의 수를 왼쪽부터 네 자리씩 끊는다.",
        ),
        mark(
          `만 묶음 수를 먼저 비교한다. 만 묶음 수가 같은 경우 낱개는 가 ${m(0)}개, 나 ${m(units)}개, 다 ${m(cUnits)}개 중 해당하는 값을 비교한다. 순서는 ${ranking.map((i) => labels[i]).join(", ")}이다.`,
          "만 묶음이 같으면 낱개를 비교한다는 기준을 설명한다.",
          "세 값을 숫자로 쓰고 왼쪽부터 처음으로 다른 자리를 찾는다.",
          "낱개의 숫자부터 비교해 전체 수의 순서를 정한다.",
        ),
      ];
    },
    check([ten, a, b, units, c]) {
      const first = ten * 1e7 + a * 1e4,
        second = b * 1e4 + units;
      const ranking = [first, second, c]
        .map((value, i) => ({ value, i }))
        .sort((x, y) => y.value - x.value)
        .map(({ i }) => i);
      return verified(ranking, [
        first / 10000,
        Math.floor(c / 10000),
        c % 10000,
      ]);
    },
  }),
  family({
    key: "which-stock-is-nearer-the-target",
    lesson,
    difficulty: "심화하",
    title: "같은 목표를 앞둔 두 창고 비교",
    insight:
      "현재량에 더해야 할 양을 같은 단위로 줄여 비교하고, 같은 목표로부터 간격이 작은 쪽이 현재 더 큼을 판단한다.",
    prerequisites: [p.hundredMillion, p.million, p.subtract],
    prompt:
      "가, 나 두 창고 모두 $@$억 개가 목표이다. 가는 목표까지 천만 개 상자 $@$개와 만 개 묶음 $@$개가 더 필요하고, 나는 만 개 묶음 $@$개가 더 필요하다. 어느 창고에 현재 더 많은 물건이 있는지 쓰고, 목표량으로부터의 차를 이용해 현재 물건 수의 차도 만 개 단위로 구하시오.",
    editions: [
      [3, 2, 45, 2090],
      [4, 3, 330, 3150],
      [5, 4, 236, 4520],
      [6, 1, 905, 1720],
    ],
    answer: ([label, gap]) =>
      `${label === 0 ? "가" : "나"} 창고에 ${m(gap)}만 개 더 많다.`,
    model([goal, ten, loose, b]) {
      const a = ten * 1000 + loose,
        diff = Math.abs(a - b),
        label = a < b ? 0 : 1;
      return [
        [label, diff],
        mark(
          `천만 개는 ${m(1000)}만 개이므로 가의 부족량은 ${eq(`${ten}${times}1000+${loose}`, a)}만 개, 나의 부족량은 ${m(b)}만 개이다.`,
          "천만 개 상자분을 만 개 단위로 맞춘다.",
          "두 부족량을 낱개의 수로 고쳐도 된다.",
          "두 종류의 포장 개수를 그대로 더한다.",
        ),
        mark(
          `두 곳의 목표는 같은 ${m(goal)}억 개이다. 부족량 ${m(Math.min(a, b))}만 개가 더 작으므로 목표에 더 가까운 ${label === 0 ? "가" : "나"} 창고에 현재 더 많다.`,
          "부족량이 더 적은 곳을 맞게 찾는다.",
          "각 곳의 목표에서 부족량을 빼어 현재량을 직접 비교한다.",
          "부족량이 큰 곳에 물건이 더 많다고 본다.",
        ),
        mark(
          `같은 목표에서 뺀 양의 차가 두 현재량의 차이므로 ${eq(`${Math.max(a, b)}-${Math.min(a, b)}`, diff)}만 개 더 많다.`,
          "같은 목표라는 점을 사용해 차를 찾는다.",
          "각 창고의 현재량을 만들어 큰 쪽에서 작은 쪽을 뺀다.",
          "두 부족량을 더해 현재량의 차라고 쓴다.",
        ),
      ];
    },
    check([goal, ten, loose, b]) {
      const aStock = goal * 10000 - ten * 1000 - loose,
        bStock = goal * 10000 - b;
      return verified(
        [aStock > bStock ? 0 : 1, Math.abs(aStock - bStock)],
        [
          goal * 10000 - aStock,
          Math.min(goal * 10000 - aStock, b),
          Math.abs(aStock - bStock),
        ],
      );
    },
  }),
  family({
    key: "above-cutoff-two-digit-tail",
    lesson,
    difficulty: "심화중",
    title: "기준보다 큰 두 자리 꼬리표 세기",
    insight:
      "두 낮은 자리의 순서 제한을 적용하면서 기준 십의 자리와 같은 때에만 일의 자리 비교가 필요한 것을 이용한다.",
    prerequisites: [p.places, p.remainder],
    prompt:
      "$@$ 뒤에 십의 자리와 일의 자리 숫자를 하나씩 이어 다섯 자리 번호를 만든다. 십의 자리 숫자는 $@$ 이하이고 일의 자리 숫자보다 항상 크다. $@$보다 큰 번호는 모두 몇 개인가. 기준과 십의 자리가 같은 경우와 다른 경우를 나누어 설명하시오.",
    editions: [
      [371, 8, 37153],
      [452, 7, 45242],
      [681, 9, 68162],
      [918, 6, 91831],
    ],
    answer: ([n]) => `번호는 ${m(n)}개이다.`,
    model([, cap, threshold]) {
      const t = Math.floor((threshold % 100) / 10),
        u = threshold % 10;
      const same = range(u + 1, t - 1);
      const higher = range(t + 1, cap);
      const n = same.length + higher.reduce((total, tens) => total + tens, 0);
      return [
        [n],
        mark(
          `왼쪽 세 숫자가 모두 같으므로 십의 자리부터 비교한다. 기준의 십의 자리는 ${m(t)}이다. 십의 자리가 이보다 작으면 일의 자리가 무엇이든 기준을 넘지 못한다.`,
          "처음 비교해야 할 자리를 찾는다.",
          "십의 자리 숫자별로 가능한 최소, 최대 번호를 써도 된다.",
          "일의 자리 먼저 비교하여 기준보다 큰지 판단한다.",
        ),
        mark(
          `십의 자리가 기준과 같으면 일의 자리 숫자는 ${m(u)}보다 크고 ${m(t)}보다 작아야 한다. 가능한 일의 자리 숫자는 ${list(same)}로 ${m(same.length)}개이다.`,
          "십의 자리가 같을 때만 일의 자리를 기준과 비교한다.",
          "기준 뒤에서부터 같은 십의 자리를 가진 번호를 모두 적는다.",
          "기준과 같은 번호까지 포함한다.",
        ),
        mark(
          `십의 자리가 더 크면 ${list(higher)}가 가능하다. 각각 십의 자리 숫자보다 작은 일의 자리 숫자를 영부터 세므로 경우 수는 차례로 ${list(higher)}개이다. 같은 십의 자리의 경우까지 합쳐 ${m(n)}개이다.`,
          "더 큰 십의 자리 하나에서 가능한 일의 자리 개수를 맞게 센다.",
          "조건에 맞는 십과 일의 자리 짝을 빠짐없이 적어 센다.",
          "일의 자리에서 영을 빼먹고 센다.",
        ),
      ];
    },
    check([lead, cap, threshold]) {
      const candidates = range(lead * 100, lead * 100 + 99).filter(
        (n) =>
          n > threshold &&
          Math.floor((n % 100) / 10) <= cap &&
          Math.floor((n % 100) / 10) > n % 10,
      );
      return verified(
        [candidates.length],
        [
          Math.floor((threshold % 100) / 10),
          candidates.filter(
            (n) => Math.floor(n / 10) === Math.floor(threshold / 10),
          ).length,
          candidates.length,
        ],
      );
    },
  }),
  family({
    key: "one-place-up-keep-the-rank",
    lesson,
    difficulty: "심화중",
    title: "한 자리만 높이고 순서를 유지하기",
    insight:
      "한 자리 숫자를 같은 크기만큼 높여도 자릿값마다 수의 증가가 다르므로 두 순위의 경계로 고칠 자리를 고른다.",
    prerequisites: [p.places, p.subtract],
    prompt:
      "전시표의 번호 $@$에서 일, 십, 백, 천의 자리 중 딱 한 자리 숫자를 $@$만큼 높인다. 그 자리에 한 자리 숫자만 올 수 있다. 새 번호는 $@$보다 크고 $@$보다 작아야 한다. 어느 자리를 고쳐야 하는지, 새 번호와 함께 설명하시오.",
    editions: [
      [36512, 2, 36645, 37100],
      [47302, 3, 47315, 47380],
      [55214, 4, 59000, 59900],
      [82435, 3, 82436, 82451],
    ],
    answer: ([value, place]) =>
      `${["일", "십", "백", "천"][String(place).length - 1]}의 자리를 고쳐 ${m(value)}를 만든다.`,
    model([start, inc, lo, hi]) {
      const places = [1, 10, 100, 1000];
      const values = places.map((place) => start + place * inc);
      const eligible = places.filter(
        (place) => (Math.floor(start / place) % 10) + inc <= 9,
      );
      const place = only(
        eligible.filter((v) => start + v * inc > lo && start + v * inc < hi),
      );
      return [
        [start + place * inc, place],
        mark(
          `번호가 기준보다 크고 윗수보다 작아야 하므로 늘어나는 양은 ${m(lo - start)}보다 크고 ${m(hi - start)}보다 작아야 한다.`,
          "두 경계에서 원래 번호를 빼어 하나 이상의 증가량 경계를 구한다.",
          "새 번호 후보를 바로 만들어 두 경계와 비교한다.",
          "기준과 같거나 위 수와 같은 새 번호를 포함한다.",
        ),
        mark(
          `일, 십, 백, 천의 자리의 단위가 다르므로 각 자리에서 같은 숫자만큼 높일 때의 증가량은 차례로 ${list(values.map((n) => n - start))}이다. 원래 숫자와 합쳐 십이 되는 자리에는 높인 값을 한 자리로 쓸 수 없다.`,
          "한 자리에서 생기는 실제 증가량을 구한다.",
          "일, 십, 백, 천의 자리를 실제로 하나씩 고쳐 본다.",
          "숫자만 같은 만큼 커지므로 어느 자리든 새 번호가 같다고 본다.",
        ),
        mark(
          `두 경계 사이에 있고 한 자리 숫자 제한도 맞는 증가량은 ${m(place * inc)}이다. 따라서 새 번호는 ${eq(`${start}+${place * inc}`, start + place * inc)}이다.`,
          "변화량 후보 중 한 가지를 올바르게 걸러 낸다.",
          "가능한 번호를 각각 경계와 대조하여 유일하게 맞는 번호를 찾는다.",
          "중간 값에 이르기 위해 두 자리를 동시에 고친다.",
        ),
      ];
    },
    check([start, inc, lo, hi]) {
      const original = String(start);
      const [value, place] = only(
        [...original].slice(1).flatMap((d, i) => {
          const next = Number(d) + inc;
          if (next > 9) return [];
          const result = Number(
            original.slice(0, i + 1) + next + original.slice(i + 2),
          );
          return result > lo && result < hi ? [[result, 10 ** (3 - i)]] : [];
        }),
      );
      return verified([value, place], [hi - start, inc * place, value]);
    },
  }),
  family({
    key: "middle-rank-linked-prefixes",
    lesson,
    difficulty: "심화상",
    title: "두 번호가 가운데 수를 사이에 두는 조건",
    insight:
      "합이 정해진 두 앞자리 중 어느 쪽이 큰지 두 방향을 따로 보며 앞자리가 같은 경계 후보에만 아래 네 자리를 비교한다.",
    prerequisites: [p.places, p.zero, p.subtract],
    prompt:
      "가의 다섯 자리 번호는 만의 자리를 비워 두고 나머지 네 자리를 $@$로 썼다. 나는 만의 자리 외에 $@$를 썼다. 가와 나의 만의 자리 숫자의 합은 $@$이다. 가의 만의 자리 숫자는 $@$ 이상 $@$ 이하이다. 세 번째 번호 $@$가 세 수 중 정확히 가운데이고 세 번호가 서로 다를 때, 가의 가능한 만의 자리 숫자를 모두 구하고 어느 쪽이 더 큰지도 나누어 설명하시오.",
    editions: [
      [1640, 8250, 9, 2, 7, 44870],
      [7850, 2930, 10, 2, 8, 54940],
      [3560, 5820, 11, 3, 8, 65530],
      [8110, 2090, 9, 3, 7, 46350],
    ],
    answer: ([cut, ...values]) =>
      `가의 만의 자리 숫자 중 가가 더 작을 때는 ${list(values.slice(0, cut))}, 가가 더 클 때는 ${list(values.slice(cut))}이다.`,
    model([a, b, sum, lo, hi, target]) {
      const lead = Math.floor(target / 10000),
        tail = target % 10000;
      const under: number[] = [],
        over: number[] = [];
      const rows: string[] = [];
      for (const x of range(lo, hi)) {
        const y = sum - x;
        const first = x < lead ? -1 : x > lead ? 1 : Math.sign(a - tail);
        const second = y < lead ? -1 : y > lead ? 1 : Math.sign(b - tail);
        if (first * second < 0) (first < 0 ? under : over).push(x);
        rows.push(
          `가가 ${m(x)}, 나가 ${m(y)}이면 ${first * second < 0 ? "가운데 조건에 맞는다" : "가운데 조건에 맞지 않는다"}.`,
        );
      }
      return [
        [under.length, ...under, ...over],
        mark(
          `가의 만의 자리 숫자를 정하면 합 ${m(sum)}에서 그 수를 빼 나의 만의 자리 숫자를 구한다. 기준의 만의 자리 숫자는 ${m(lead)}이므로 두 번호를 먼저 이 자리에서 비교한다.`,
          "가의 숫자에 따라 나의 숫자가 결정됨을 설명한다.",
          "가와 나의 숫자 짝을 범위 안에서 표로 적는다.",
          "가와 나의 만의 자리 숫자를 서로 독립으로 정한다.",
        ),
        mark(
          `만의 자리 숫자가 ${m(lead)}와 같은 경우에는 가의 낮은 부분 ${m(a)} 또는 나의 낮은 부분 ${m(b)}를 기준의 낮은 부분 ${m(tail)}와 비교한다. ${rows.join(" ")}`,
          "기준과 만의 자리가 같을 때 낮은 부분을 비교한다.",
          "가와 나의 다섯 자리 번호를 모두 적어 기준과 대조한다.",
          "기준과 만의 자리가 같으면 수 전체가 같다고 본다.",
        ),
        mark(
          `기준이 가운데가 되려면 하나는 기준보다 작고 하나는 커야 한다. 가가 작은 경우 가의 만의 자리 숫자는 ${list(under)}, 가가 큰 경우는 ${list(over)}이다.`,
          "하나가 작고 하나가 큰 경우만 남긴다.",
          "세 수를 직접 나열하여 가운데가 기준인 쌍을 골라낸다.",
          "두 번호가 기준보다 같은 방향에 있는 경우도 넣는다.",
        ),
      ];
    },
    check([a, b, sum, lo, hi, target]) {
      const rows = range(lo, hi).map((x) => ({
        x,
        first: code(x, a),
        second: code(sum - x, b),
      }));
      const under = rows
        .filter(({ first, second }) => first < target && target < second)
        .map(({ x }) => x);
      const over = rows
        .filter(({ first, second }) => second < target && target < first)
        .map(({ x }) => x);
      return verified(
        [under.length, ...under, ...over],
        [Math.floor(target / 10000), target % 10000, over[0]],
      );
    },
  }),
  family({
    key: "which-ledger-block-was-reversed",
    lesson,
    difficulty: "심화상",
    title: "정렬표에서 두 묶음을 뒤바꾼 기록 찾기",
    insight:
      "서로 다른 기록 하나씩을 되돌린 두 경우를 각각 큰 자리부터 비교하고, 한 경우에 더 좁은 양의 차 조건을 적용한다.",
    prerequisites: [p.trillion, p.places, p.subtract],
    prompt:
      "가의 수는 $@$만 $@$, 나의 수는 $@$만 $@$로 보인다. 둘 중 정확히 한 기록에서 만 묶음 수와 낱개 묶음 수가 서로 뒤바뀌었다. 원래 가의 수가 나의 수보다 컸으며 두 수의 차는 $@$ 미만이었다. 어느 기록이 뒤바뀌었는지 판단하고 두 원래 수를 숫자로 쓰시오.",
    editions: [
      [3000, 4800, 2900, 2800, 10000000],
      [5200, 3700, 3200, 3500, 8000000],
      [4620, 5800, 5390, 4020, 5000000],
      [6150, 7300, 5070, 5830, 7000000],
    ],
    answer: ([a, b, changed]) =>
      `${changed === 0 ? "가" : "나"}의 기록이 뒤바뀌었다. 가 ${m(a)}, 나 ${m(b)}`,
    model([a, b, c, d, cap]) {
      const alternatives = [
        [code(b, a), code(c, d), 0],
        [code(a, b), code(d, c), 1],
      ];
      const selected = only(
        alternatives.filter(([a, b]) => a > b && a - b < cap),
      );
      return [
        selected,
        mark(
          `낱개 묶음은 오른쪽 네 자리에 온다. 가만 되돌렸을 때는 가가 ${m(alternatives[0][0])}, 나가 ${m(alternatives[0][1])}이고 나만 되돌렸을 때는 가가 ${m(alternatives[1][0])}, 나가 ${m(alternatives[1][1])}이다.`,
          "어느 한쪽을 되돌렸을 때의 원래 수를 맞게 쓴다.",
          "숫자를 모두 쓰지 않고 만 묶음과 낮은 묶음을 구별해 두 경우를 표로 나타낸다.",
          "가와 나를 둘 다 또는 둘 다 그대로 둔다.",
        ),
        mark(
          `두 경우에서 먼저 만 묶음 수를 비교한다. 가를 되돌리면 ${m(b)}만과 ${m(c)}만, 나를 되돌리면 ${m(a)}만과 ${m(d)}만을 비교한다. 가가 큰 경우의 차는 ${list(alternatives.filter(([a, b]) => a > b).map(([a, b]) => a - b))}이다.`,
          "가가 더 큰 경우를 제대로 판단한다.",
          "가에서 나를 각각 빼어 양의 결과가 되는지 확인한다.",
          "만 묶음의 크기가 정해져도 낮은 부분부터 비교한다.",
        ),
        mark(
          `차가 ${m(cap)} 미만이어야 하므로 그 조건까지 맞는 원래 수는 가 ${m(selected[0])}, 나 ${m(selected[1])}이다. 한 기록만 고칠 수 있어 조사한 두 경우가 전부이다.`,
          "양의 차가 범위 안에 있는지 확인한다.",
          "두 경우에 순서와 차이 제한을 모두 표시하고 둘 다 맞는 후보를 고른다.",
          "가가 나보다 크다는 기준만으로 결정한다.",
        ),
      ];
    },
    check([a, b, c, d, cap]) {
      const before = [a, b, c, d].map((x) => String(x).padStart(4, "0"));
      const rows = [
        [before[1] + before[0], before[2] + before[3]],
        [before[0] + before[1], before[3] + before[2]],
      ].map(([x, y], i) => [Number(x), Number(y), i]);
      const match = only(rows.filter(([a, b]) => b < a && a < b + cap));
      return verified(match, [rows[0][0], match[0] - match[1], match[0]]);
    },
  }),
];
