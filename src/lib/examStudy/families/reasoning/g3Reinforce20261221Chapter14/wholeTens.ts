import {
  add,
  family,
  list,
  m,
  mark,
  mul,
  prerequisite as p,
  range,
  requireCondition,
  sub,
  tens,
} from "./shared";

export const wholeTensFamilies = [
  family({
    key: "transfer-changes-both-sides",
    lesson: 1,
    difficulty: "심화하",
    title: "양쪽 전시대의 차를 바꾸는 이동",
    insight:
      "십 묶음의 처음 차에서 한쪽은 줄고 다른 쪽은 늘어나는 두 변화를 함께 반영한다.",
    prerequisites: [p.subtract],
    prompt:
      "가 전시대에는 $@$장씩 $@$꽂이, 나 전시대에는 $@$장씩 $@$꽂이의 안내지가 있다. 가에서 나로 안내지 $@$장을 옮겼다. 옮기기 전과 뒤에 각각 어느 쪽이 더 많은지, 두 전시대의 차는 각각 몇 장인지 십 장 묶음으로 설명하시오.",
    editions: [
      [30, 4, 20, 4, 30],
      [40, 4, 30, 4, 40],
      [50, 5, 40, 5, 60],
      [30, 7, 20, 6, 50],
    ],
    answer: ([before, after]) =>
      `옮기기 전 가가 ${m(before)}장, 옮긴 뒤 나가 ${m(after)}장 더 많다.`,
    explain([a, x, b, y, move]) {
      const aa = tens(a) * x,
        bb = tens(b) * y,
        gap = aa - bb,
        moved = tens(move),
        change = moved * 2;
      return [
        [gap * 10, (change - gap) * 10],
        mark(
          `십 장 묶음으로 가는 ${mul(tens(a), x)}묶음, 나는 ${mul(tens(b), y)}묶음이다. 따라서 가가 ${sub(aa, bb)}묶음, 곧 ${m(gap * 10)}장 더 많다.`,
          "두 전시대 중 한쪽의 처음 묶음 수를 구했다.",
          "처음 장수를 각각 계산하고 그 차를 구해도 된다.",
          "꽂이 하나에 든 장수만 비교했다.",
        ),
        mark(
          `가에서는 ${m(moved)}묶음이 줄고 나에서는 그만큼 늘어난다. 두 변화가 모두 나 쪽에 유리하므로 차가 나 쪽으로 ${mul(moved, 2)}묶음, 곧 ${m(change * 10)}장 움직인다.`,
          "한 전시대에서 생기는 변화만 밝혔다.",
          "옮긴 뒤의 두 수를 따로 구하여 변화의 방향을 설명해도 된다.",
          "양쪽에서 모두 같은 방향으로 수를 바꾸었다.",
        ),
        mark(
          `차가 움직인 양이 처음 차보다 크다. 처음 차를 메우고도 ${sub(change, gap)}묶음이 남아, 옮긴 뒤에는 나가 ${m((change - gap) * 10)}장 더 많다.`,
          "옮긴 뒤 더 많은 쪽을 바르게 찾았다.",
          "두 최종 장수를 직접 비교하여도 된다.",
          "차가 바뀌었는데도 가가 여전히 더 많다고 했다.",
        ),
      ];
    },
    solve([a, x, b, y, move]) {
      const before = a * x - b * y,
        after = b * y + move - (a * x - move);
      requireCondition(before > 0 && after > 0);
      return [
        [before, after],
        [before, after + before, after],
      ];
    },
  }),
  family({
    key: "recovered-short-crate",
    lesson: 1,
    difficulty: "심화하",
    title: "봉인이 풀린 상자의 실제 부족량",
    insight:
      "온전한 상자와 덜 찬 상자를 분리하고 잃어버린 묶음만 빼서 납품 수를 복원한다.",
    prerequisites: [p.subtract, p.add],
    prompt:
      "한 상자에 종이띠를 $@$장씩 넣어 $@$상자를 만들었다. 옮기다가 한 상자가 열렸다. 열린 상자에서 남은 $@$장은 다시 챙겼고, 다른 상자는 모두 그대로이다. 잃어버린 종이띠 수와 도착한 전체 장수를 십 장 묶음으로 설명하시오.",
    editions: [
      [50, 5, 30],
      [60, 4, 20],
      [70, 6, 40],
      [80, 3, 10],
    ],
    answer: ([lost, arrived]) =>
      `잃어버린 종이띠 ${m(lost)}장, 도착한 종이띠 ${m(arrived)}장`,
    explain([size, count, recovered]) {
      const cap = tens(size),
        back = tens(recovered),
        intact = cap * (count - 1),
        lost = cap - back;
      return [
        [lost * 10, (intact + back) * 10],
        mark(
          `열린 상자에는 처음에 십 장 묶음 ${m(cap)}개가 있었다. 되찾은 것은 ${m(back)}묶음이므로 ${sub(cap, back)}묶음, 곧 ${m(lost * 10)}장을 잃었다.`,
          "처음 장수와 되찾은 장수를 비교해야 함을 밝혔다.",
          "상자 하나의 장수에서 되찾은 장수를 바로 빼도 된다.",
          "열린 상자의 처음 내용물을 전부 잃었다고 했다.",
        ),
        mark(
          `열리지 않은 것은 ${sub(count, 1)}상자이다. 온전한 상자에서 도착한 양은 ${mul(cap, count - 1)}묶음, 곧 ${m(intact * 10)}장이다.`,
          "온전한 상자 수를 찾았다.",
          "온전한 상자의 장수를 곱셈식 하나로 구해도 된다.",
          "열린 상자도 온전한 상자로 셌다.",
        ),
        mark(
          `되찾은 묶음을 합하면 ${add(intact, back)}묶음이다. 도착한 전체는 십 장씩 ${m(intact + back)}묶음이므로 ${m((intact + back) * 10)}장이다.`,
          "온전한 양과 되찾은 양을 더하는 식을 썼다.",
          "처음 전체에서 잃어버린 양을 빼도 된다.",
          "이미 되찾은 종이띠를 한 번 더 뺐다.",
        ),
      ];
    },
    solve([size, count, recovered]) {
      const lost = size - recovered,
        arrived = size * count - lost;
      return [
        [lost, arrived],
        [lost, arrived - recovered, arrived],
      ];
    },
  }),
  family({
    key: "shared-pair-per-class",
    lesson: 1,
    difficulty: "심화중",
    title: "한 모둠 몫으로 합쳐 읽는 납품표",
    insight:
      "공용분을 제외하고 모둠마다 같은 두 종류를 한 짝으로 묶어 모둠 수를 거꾸로 구한다.",
    prerequisites: [p.inverse, p.subtract],
    prompt:
      "모든 모둠에 흰 기록지 $@$장과 연두 기록지 $@$장을 한 봉투씩 준다. 이 봉투들과 별도로 공용 기록지 $@$장이 왔다. 들어온 기록지가 모두 $@$장일 때 모둠은 몇 개인가? 모둠에 줄 흰 기록지와 연두 기록지의 전체 장수도 각각 구하고, 십 장 묶음으로 설명하시오.",
    editions: [
      [20, 30, 40, 240],
      [40, 30, 20, 370],
      [30, 50, 60, 540],
      [20, 60, 30, 590],
    ],
    answer: ([groups, a, b]) =>
      `${m(groups)}모둠, 흰 기록지 ${m(a)}장, 연두 기록지 ${m(b)}장`,
    explain([a, b, shared, total]) {
      const actual = total - shared,
        pair = tens(a) + tens(b),
        groups = tens(actual) / pair;
      return [
        [groups, a * groups, b * groups],
        mark(
          `공용 기록지는 모둠 몫에 들지 않으므로 ${sub(total, shared)}장을 남긴다. 이 양은 십 장 묶음 ${m(tens(actual))}개이다.`,
          "전체에서 공용 기록지를 분리해야 함을 밝혔다.",
          "처음부터 모두 십 장 묶음 단위로 고쳐 빼도 된다.",
          "공용 기록지를 모둠마다 받는 양으로 세었다.",
        ),
        mark(
          `흰 기록지와 연두 기록지를 모둠마다 한 봉투씩 받으므로 한 모둠은 ${add(tens(a), tens(b))}묶음을 받는다. ${mul(pair, groups)}이므로 모둠 수는 ${m(groups)}개이다. 모둠이 하나씩 늘면 같은 양이 더해지므로 이 수만 맞는다.`,
          "한 모둠 몫을 합쳐 구했다.",
          "모둠이 하나씩 늘 때의 묶음 합을 늘어놓아도 된다.",
          "두 봉투 중 한 봉투만으로 모둠 수를 구했다.",
        ),
        mark(
          `각 색 기록지는 모둠 수만큼 같은 봉투를 준다. 흰 기록지는 ${mul(tens(a), groups)}묶음으로 ${m(a * groups)}장, 연두 기록지는 ${mul(tens(b), groups)}묶음으로 ${m(b * groups)}장이다. 두 색의 합에 공용분을 더하면 ${m(total)}장이 된다.`,
          "두 색 중 한 색의 총 장수를 구했다.",
          "한 색을 곱한 뒤 모둠 몫에서 빼 다른 색을 얻어도 된다.",
          "한 모둠 기준의 장수를 그대로 답했다.",
        ),
      ];
    },
    solve([a, b, shared, total]) {
      const possibilities = range(1, 9).filter(
        (n) => a * n + b * n + shared === total,
      );
      requireCondition(possibilities.length === 1);
      const [n] = possibilities;
      return [
        [n, a * n, b * n],
        [tens(total - shared), n, b * n],
      ];
    },
  }),
  family({
    key: "shared-audit-marks",
    lesson: 1,
    difficulty: "심화중",
    title: "두 인쇄기의 공동 점검 눈금",
    insight:
      "두 묶음 크기로 생기는 누적 눈금을 따로 만들고 점검 범위에서 겹치는 눈금만 찾는다.",
    prerequisites: [p.equalGroups, p.tables],
    prompt:
      "가 인쇄기는 $@$장씩 한 번 인쇄할 때마다, 나 인쇄기는 $@$장씩 한 번 인쇄할 때마다 각자 누적 장수에 표시를 한다. 두 인쇄기는 모두 영 장에서 시작한다. 각각 최대 $@$번 인쇄하며, 누적 장수가 $@$장 이상인 표시만 점검한다. 두 기계가 모두 표시한 장수를 작은 것부터 모두 쓰고 각 기계의 인쇄 횟수를 함께 설명하시오.",
    editions: [
      [20, 30, 8, 70],
      [30, 40, 9, 100],
      [30, 50, 9, 90],
      [20, 40, 9, 70],
    ],
    answer: (values) =>
      values
        .filter((_, i) => i % 3 === 0)
        .map(
          (n, i) =>
            `${m(n)}장에 가 ${m(values[i * 3 + 1])}번, 나 ${m(values[i * 3 + 2])}번`,
        )
        .join(" / "),
    explain([a, b, cap, start]) {
      const aMarks = range(1, cap).map((k) => a * k);
      const bMarks = range(1, cap).map((k) => b * k);
      const common = aMarks.filter((n) => n >= start && bMarks.includes(n));
      return [
        common.flatMap((n) => [n, n / a, n / b]),
        mark(
          `가는 한 번에 십 장 묶음 ${m(tens(a))}개이다. 예를 들어 ${mul(tens(a), cap)}묶음까지 인쇄한다. 가의 전체 표시는 ${list(aMarks)}장이다.`,
          "가의 표시를 일부만 바르게 구했다.",
          "가의 묶음 수로 먼저 목록을 만들어도 된다.",
          "가의 누적 장수를 매번 한 장씩 늘렸다.",
        ),
        mark(
          `나는 한 번에 십 장 묶음 ${m(tens(b))}개이다. 가장 많이 인쇄하면 ${mul(tens(b), cap)}묶음이 된다. 나의 전체 표시는 ${list(bMarks)}장이다.`,
          "나의 표시를 일부만 바르게 구했다.",
          "나의 묶음 수 목록을 장수로 바꾸어도 된다.",
          "가의 인쇄 간격을 나에도 사용했다.",
        ),
        mark(
          `양쪽 목록에서 ${m(start)}장 이상이면서 공통인 장수는 ${list(common)}뿐이다. ${common.map((n) => `${m(n)}장은 가의 ${m(a)}장씩 ${m(n / a)}번과 나의 ${m(b)}장씩 ${m(n / b)}번에 해당한다.`).join(" ")}`,
          "공통인 장수를 찾았으나 인쇄 횟수를 일부 빠뜨렸다.",
          "인쇄 횟수를 한쪽에 고정하고 다른 쪽의 같은 누적량을 찾아도 된다.",
          "한 기계에만 표시된 장수를 포함했다.",
        ),
      ];
    },
    solve([a, b, cap, start]) {
      const result: number[] = [];
      for (const k of range(1, cap))
        for (const j of range(1, cap))
          if (a * k === b * j && a * k >= start) result.push(a * k, k, j);
      requireCondition(result.length > 0);
      return [result, [a * cap, b * cap, result[0]]];
    },
  }),
  family({
    key: "equal-load-under-shared-limit",
    lesson: 1,
    difficulty: "심화상",
    title: "두 차량에 같은 양을 싣는 최대 운반",
    insight:
      "공통 적재량 후보를 만든 뒤 두 차량의 포장 개수 합을 제한해 최대를 결정한다.",
    prerequisites: [p.tables, p.add],
    prompt:
      "가 차량에는 $@$개짜리 봉투만, 나 차량에는 $@$개짜리 봉투만 싣는다. 두 차량에 각각 적어도 한 봉투를 싣고 두 차량의 물건 수를 같게 해야 한다. 두 차량을 합쳐 봉투를 $@$개까지 쓸 수 있다. 각 차량에 가장 많이 실을 수 있는 물건 수와 각각의 봉투 수를 구하고 다른 공통 적재량 후보도 설명하시오.",
    editions: [
      [20, 30, 8],
      [30, 40, 9],
      [20, 40, 8],
      [30, 60, 9],
    ],
    answer: ([load, x, y]) =>
      `차량마다 ${m(load)}개, 가 ${m(x)}봉투, 나 ${m(y)}봉투`,
    explain([a, b, cap]) {
      const possible = range(1, cap - 1)
        .map((x) => ({ x, y: (a * x) / b, load: a * x }))
        .filter(({ y }) => Number.isInteger(y) && y < cap);
      const best = possible.filter(({ x, y }) => x + y <= cap).at(-1)!;
      return [
        [best.load, best.x, best.y],
        mark(
          `한쪽에 적어도 한 봉투가 가므로 가에는 많아야 ${m(cap - 1)}봉투를 싣는다. 가의 십 묶음 수는 ${list(range(1, cap - 1).map((k) => tens(a) * k))}이다. 나의 십 묶음 수는 ${list(range(1, cap - 1).map((k) => tens(b) * k))}이다. 양쪽에 공통으로 나오는 적재량은 ${list(possible.map(({ load }) => load))}개이다.`,
          "한 차량의 가능한 묶음 수를 빠짐없이 구했다.",
          "나의 봉투 수를 하나씩 늘려 가가 같은 수를 만들 수 있는지 확인해도 된다.",
          "한 차량에만 실을 수 있는 수까지 공통으로 보았다.",
        ),
        mark(
          `공통 적재량마다 필요한 두 봉투 수를 합한다. ${possible.map(({ x, y, load }) => `${m(load)}개씩 실을 때는 ${add(x, y)}봉투가 필요하다.`).join(" ")} 합계가 ${m(cap)} 이하인 경우만 쓸 수 있다.`,
          "한 공통 적재량의 봉투 수를 모두 구했다.",
          "공통 적재량 옆에 두 봉투 수와 그 합을 표로 써도 된다.",
          "각 차량이 제한을 넘지 않으면 된다고 판단했다.",
        ),
        mark(
          `조건을 만족하는 경우 중 가장 큰 공통 적재량은 ${m(best.load)}개이다. 가의 ${mul(a, best.x)}개와 나의 ${mul(b, best.y)}개가 같고 두 차량에 봉투를 모두 ${m(best.x + best.y)}개 쓴다.`,
          "가장 큰 공통 적재량을 찾았으나 봉투 수를 빠뜨렸다.",
          "봉투 합이 작고 큰 후보를 실제로 비교하여도 된다.",
          "두 차량 합계 장수를 각 차량의 장수로 답했다.",
        ),
      ];
    },
    solve([a, b, cap]) {
      const candidates = [];
      const common = [];
      for (const x of range(1, cap - 1))
        for (const y of range(1, cap - 1)) {
          if (a * x !== b * y) continue;
          common.push(a * x);
          if (x + y <= cap) candidates.push([a * x, x, y]);
        }
      const best = candidates.pop();
      requireCondition(best !== undefined);
      return [best, [common[0], cap, best[0]]];
    },
  }),
  family({
    key: "three-crate-receipt",
    lesson: 1,
    difficulty: "심화상",
    title: "세 종류 상자의 가능한 주문서",
    insight:
      "큰 상자 수를 하나씩 정하고 남은 상자를 모두 중간으로 볼 때의 증가량을 이용해 조건을 교차 적용한다.",
    prerequisites: [p.subtract, p.tables],
    prompt:
      "작은 상자에는 $@$개, 중간 상자에는 $@$개, 큰 상자에는 $@$개의 고리가 들어 있다. 각 종류를 적어도 한 상자씩 써서 모두 $@$상자, 고리 $@$개를 보냈다. 작은 상자 수는 중간 상자 수보다 적지 않다. 가능한 세 종류의 상자 수를 작은 상자, 중간 상자, 큰 상자 순서로 모두 쓰고, 다른 주문서가 생길 수 없는 이유를 설명하시오.",
    editions: [
      [20, 30, 50, 8, 230],
      [20, 40, 60, 9, 340],
      [30, 40, 60, 9, 370],
      [10, 30, 50, 8, 220],
    ],
    answer: (values) =>
      values
        .filter((_, i) => i % 3 === 0)
        .map((_, i) => `${list(values.slice(i * 3, i * 3 + 3))}상자`)
        .join(" / "),
    explain([a, b, c, boxes, total]) {
      const small = tens(a),
        mid = tens(b),
        large = tens(c),
        need = tens(total);
      const extra = mid - small;
      const rows = range(1, boxes - 2).map((z) => {
        const base = large * z + small * (boxes - z);
        const remaining = boxes - z;
        const upper = Math.floor(remaining / 2);
        return { z, base, remaining, upper, y: (need - base) / extra };
      });
      const picks = rows.filter(
        ({ y, upper }) => Number.isInteger(y) && y >= 1 && y <= upper,
      );
      const result = picks.flatMap(({ z, y, remaining }) => [
        remaining - y,
        y,
        z,
      ]);
      return [
        result,
        mark(
          `세 종류를 모두 쓰므로 큰 상자는 ${list(rows.map(({ z }) => z))}상자 중 하나이다. 큰 상자 수를 정한 뒤 나머지를 모두 작은 상자로 잡으면 십 묶음 수의 출발값은 ${list(rows.map(({ base }) => base))}이다. 여기에서 작은 상자 하나를 중간으로 바꾸면 ${sub(mid, small)}묶음이 늘어 ${m(extra)}묶음씩 올라간다.`,
          "큰 상자 수 범위나 한 상자를 바꿀 때의 증가량을 바르게 밝혔다.",
          "각 큰 상자 수에서 작은 상자부터 하나씩 중간 상자로 바꾸어도 된다.",
          "바꿀 때 중간 상자에 든 양 전부를 더하였다.",
        ),
        mark(
          `목표는 ${m(need)}묶음이다. ${rows.map(({ z, base, upper }) => `큰 상자 ${m(z)}개이면 중간은 ${m(1)}개부터 ${m(upper)}개까지이다. 작은 상자도 적어도 중간 상자만큼 있어야 하기 때문이다. 출발값 ${m(base)}에서 만든 십 묶음 수는 ${list(range(1, upper).map((k) => base + extra * k))}이다.`).join(" ")}`,
          "큰 상자 수에 따라 중간 상자의 제한을 일부 적용했다.",
          "작은 상자 수가 중간보다 적지 않은 조합을 먼저 전부 써도 된다.",
          "작은 상자가 중간보다 적은 경우까지 세었다.",
        ),
        mark(
          `목표에 맞는 조합은 ${picks.map(({ z, y, remaining }) => `작은 상자 ${m(remaining - y)}개, 중간 상자 ${m(y)}개, 큰 상자 ${m(z)}개`).join(" 또는 ")}이다. 각각 바꾼 뒤 남은 상자 수가 작은 상자 수이다. 각 큰 상자 수에서 허용되는 중간 상자 수를 모두 살폈으므로 빠진 조합이 없다.`,
          "조건에 맞는 조합을 일부 찾았다.",
          "가능한 모든 조합의 총량을 곱셈으로 직접 확인해도 된다.",
          "큰 상자 수만 맞추고 다른 두 상자의 수를 쓰지 않았다.",
        ),
      ];
    },
    solve([a, b, c, boxes, total]) {
      const result: number[] = [];
      for (const z of range(1, boxes - 2))
        for (const y of range(1, boxes - z - 1)) {
          const x = boxes - z - y;
          if (x >= y && a * x + b * y + c * z === total) result.push(x, y, z);
        }
      requireCondition(result.length > 0);
      return [result, [tens(b - a), tens(total), result[0]]];
    },
  }),
];
