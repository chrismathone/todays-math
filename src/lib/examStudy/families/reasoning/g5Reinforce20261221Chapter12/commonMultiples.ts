import {
  common,
  commonMultiple,
  divides,
  divisors,
  family,
  inverse,
  lcm,
  least,
  list,
  m,
  multiple,
  multiples,
  pair,
  quotient,
  range,
  remainder,
  times,
} from "./shared";

function commonBatch(a: number, b: number) {
  const g = common(a, b).at(-1)!;
  return {
    value: (a / g) * b,
    record: `${pair(a, b)}는 최대공약수 ${m(g)}로 나누면 ${pair(a / g, b / g)}가 되므로 ${m(`${g}\\times${a / g}\\times${b / g}=${(a / g) * b}`)}`,
  };
}

export const commonMultiples = [
  family({
    key: "offset-testing",
    lesson: 5,
    difficulty: "심화하",
    title: "시작이 다른 두 점검기의 만남",
    insight:
      "서로 다른 기준 시각부터 작성한 목록에서 첫 만남을 찾은 뒤 그 만남을 기준으로 다음 간격을 해석한다.",
    prerequisites: [multiple, inverse],
    prompt:
      "가 점검기는 기준 시각에서 $@$분 지난 때 처음 점검하고 그 뒤에도 같은 간격으로 점검한다. 나 점검기는 기준 시각에서 $@$분 지난 때 처음 점검하고 그 뒤에는 $@$분 간격으로 점검한다. 기준 시각으로부터 처음으로 두 기기가 함께 점검할 때와 그다음 함께 점검할 때는 각각 몇 분 뒤인지 구하시오.",
    editions: [
      [4, 2, 6],
      [5, 3, 7],
      [6, 4, 8],
      [7, 3, 9],
    ],
    explain([a, offset, b]) {
      const as = multiples(a, a * b + offset);
      const bs = range(0, a).map((k) => offset + k * b);
      const first = as.find((n) => bs.includes(n))!;
      const period = multiples(a, a * b).find((n) => divides(b, n))!;
      return [
        list([first, first + period]),
        [
          `기준 시각부터 가의 점검 시간은 ${m(a)}의 배수이다. 나는 처음 ${m(offset)}분 뒤에 점검하고 그때부터 ${m(b)}분씩 지나야 다음 점검이 온다.`,
          "기준 시각과 두 점검의 첫 시각을 구별했다.",
          "두 기기를 같은 수직선 위에 표시해도 된다.",
          "나의 점검이 기준 시각부터 바로 시작한다고 보았다.",
        ],
        [
          `처음 함께 점검할 때까지 가의 시각은 ${list(as.filter((n) => n <= first))}, 나의 시각은 ${list(bs.filter((n) => n <= first))}이다. 처음 겹치는 때는 기준 시각에서 ${m(first)}분 뒤이다.`,
          "두 시간 목록 중 한쪽을 바르게 작성했다.",
          "한 기기의 점검 시간부터 적고 다른 기기도 그때 점검하는지 확인해도 된다.",
          "나의 시작이 늦어진 양을 첫 만남에 그대로 더했다.",
        ],
        [
          `첫 만남 이후에는 두 기기가 그 순간 함께 새로 시작한 것과 같다. 더 지나야 할 시간은 ${m(a)}와 ${m(b)}의 공배수이다. ${m(a)}의 배수 ${list(multiples(a, period))} 중 처음 ${m(b)}로 나누어떨어지는 것은 ${m(period)}이다. 그래서 다음 만남은 ${m(`${first}+${period}=${first + period}`)}분 뒤이다.`,
          "두 번째 만남까지의 간격이 공배수임을 설명했다.",
          "두 점검 목록을 한 번 더 겹칠 때까지 이어 적어도 된다.",
          "첫 만남까지 걸린 시간을 다음 간격으로 그대로 썼다.",
        ],
      ];
    },
    check([a, offset, b]) {
      const times = range(1, offset + 2 * a * b).filter(
        (n) => n >= offset && divides(a, n) && divides(b, n - offset),
      );
      return [
        list(times.slice(0, 2)),
        [[offset, "처음"], [times[0]], [times[1] - times[0], `=${times[1]}`]],
      ];
    },
  }),
  family({
    key: "maintenance-count",
    lesson: 5,
    difficulty: "심화하",
    title: "정비로 빠진 공동 가동 기록",
    insight:
      "일정한 공배수 격자는 그대로 두고 닫힌 정비 구간의 공배수만 전체 예정 횟수에서 뺀다.",
    prerequisites: [multiple, remainder],
    prompt:
      "오늘 두 설비를 동시에 가동했다. 내일부터 하루씩 지나며 가 설비는 $@$일마다, 나 설비는 $@$일마다 가동할 예정이다. 오늘부터 $@$일이 되는 날까지의 공동 가동 횟수를 기록한다. 다만 $@$일 뒤부터 $@$일 뒤까지는 두 끝 날을 포함해 모든 가동을 건너뛰고 이후에는 원래 일정대로 재개한다. 오늘을 빼고, 기록에 남는 공동 가동은 몇 번인지 설명하시오.",
    editions: [
      [4, 6, 76, 15, 36],
      [5, 10, 85, 21, 51],
      [6, 8, 210, 24, 48],
      [6, 9, 120, 19, 90],
    ],
    explain([a, b, end, lo, hi]) {
      const p = multiples(a, a * b).find((n) => divides(b, n))!;
      const all = multiples(p, end),
        lost = all.filter((n) => n >= lo && n <= hi);
      return [
        `${m(all.length - lost.length)}번`,
        [
          `공동 가동은 지난 날 수가 ${m(a)}와 ${m(b)}의 공배수인 날이다. ${m(a)}의 배수를 ${list(multiples(a, p))}까지 쓰면 ${m(b)}의 배수와 처음 겹치는 수는 ${m(p)}이다.`,
          "공동 가동이 공배수에 해당함을 설명했다.",
          "두 설비의 날짜를 나란히 적어 처음 겹치는 날을 찾아도 된다.",
          "두 설비의 가동 간격을 더해 공동 간격으로 삼았다.",
        ],
        [
          `정비를 고려하기 전에는 ${m(p)}의 배수인 ${list(all)}일 뒤에 공동으로 가동할 예정이므로 ${m(all.length)}번이다.`,
          "공동 가동일을 한 번 이상 맞게 더 이어 적었다.",
          "공동 간격을 넘기지 않고 몇 번 갈 수 있는지 나눗셈으로 세어도 된다.",
          "오늘도 기록에 넣었다.",
        ],
        [
          `정비 구간에 드는 ${list(lost)}일 뒤의 가동 ${m(lost.length)}번을 빼면 ${m(`${all.length}-${lost.length}=${all.length - lost.length}`)}번이 남는다. 정비가 끝나도 날짜의 간격을 다시 세지 않는다.`,
          "정비 때문에 빠지는 공동 날짜를 골랐다.",
          "정비 전과 후에 각각 남은 날짜를 세어서 더해도 된다.",
          "정비 기간 전체의 일수를 예정 횟수에서 뺐다.",
        ],
      ];
    },
    check([a, b, end, lo, hi]) {
      const all = range(1, end).filter((n) => divides(a, n) && divides(b, n));
      const remain = all.filter((n) => n < lo || n > hi);
      return [
        `${m(remain.length)}번`,
        [
          [all[0]],
          [list(all)],
          [list(all.filter((n) => !remain.includes(n))), `=${remain.length}`],
        ],
      ];
    },
  }),
  family({
    key: "overbought-stock",
    lesson: 6,
    difficulty: "심화하",
    title: "두 규격을 곱해서 들여온 재고의 차이",
    insight:
      "두 규격의 공통 부분을 한 번만 반영하여 가장 작은 주문을 복원하고, 두 규격을 곱한 주문과의 차이를 계산한다.",
    prerequisites: [least, "e5-1-2-4-c2"],
    prompt:
      "나사 주문 한 건은 $@$개들이 판으로 담아도 $@$개들이 판으로 담아도 남는 나사가 없어야 한다. 담당자가 두 판의 규격을 곱한 만큼 나사를 들여왔다. 이 주문은 최소 주문량보다 몇 개 많은지 구하고, 최소 주문량을 구할 때 규격의 곱을 어떻게 고쳐야 하는지 설명하시오.",
    editions: [
      [6, 8],
      [8, 12],
      [9, 15],
      [10, 14],
    ],
    explain([a, b]) {
      const g = common(a, b).at(-1)!,
        p = (a / g) * b;
      return [
        `${m(a * b - p)}개`,
        [
          `어느 규격으로 담아도 남지 않는 주문량은 ${m(a)}와 ${m(b)}의 공배수이다. 두 규격을 곱한 ${times(a, b)}개는 두 규격으로 모두 담을 수 있다.`,
          "담당자가 주문한 수를 계산했다.",
          "두 규격이 주문량의 약수인지 설명해도 된다.",
          "두 규격의 합을 담당자가 주문한 수로 보았다.",
        ],
        [
          `공통으로 나눌 수 있는 최대공약수는 ${m(g)}이고, 그 수로 나눈 두 몫은 ${pair(a / g, b / g)}이다. 두 몫은 더 함께 나눌 수 없으므로 ${m(g)}을 두 번 넣지 않고 한 번만 넣어 두 몫과 곱한 ${m(`${g}\\times${a / g}\\times${b / g}=${p}`)}가 최소 주문량이다.`,
          "두 규격을 함께 나눈 뒤 남은 두 몫을 모두 확인했다.",
          "큰 규격의 배수부터 적어 작은 규격도 나눌 수 있는 첫 양을 찾아도 된다.",
          "계산에서 공통으로 나눈 수를 두 번 곱했다.",
        ],
        [
          `담당자가 들여온 양에서 최소 주문량을 빼면 ${m(`${a * b}-${p}=${a * b - p}`)}개 많다.`,
          "두 주문량을 빼려는 방법을 밝혔다.",
          "최소 주문량이 실제 주문량에 몇 묶음 포함되는지로 비교해도 된다.",
          "일찍 줄일 수 있었던 나사 수 대신 최소 주문량을 적었다.",
        ],
      ];
    },
    check([a, b]) {
      const p = range(1, a * b).find((n) => divides(a, n) && divides(b, n))!;
      return [
        `${m(a * b - p)}개`,
        [[times(a, b)], [`=${p}`, "두 몫"], [`=${a * b - p}`]],
      ];
    },
  }),
  family({
    key: "dispatch-run-size",
    lesson: 6,
    difficulty: "심화하",
    title: "두 포장 규격을 모두 감당하는 출고 회차",
    insight:
      "한 회의 정확한 최소 출고량을 먼저 찾고, 보유량으로 몇 회까지 마칠 수 있는지 몫과 나머지로 판단한다.",
    prerequisites: [commonMultiple, remainder],
    prompt:
      "창고에 부품이 $@$개 있다. 출고를 한 회 진행할 때 $@$개씩 묶는 곳과 $@$개씩 묶는 곳 중 어디에 보내도 부품을 남김없이 포장할 수 있는 최소 수량을 보낸다. 이렇게 정해진 출고를 최대 몇 회 진행할 수 있으며 그 뒤 창고에 부품이 몇 개 남는지 구하시오.",
    editions: [
      [87, 6, 8],
      [125, 8, 12],
      [157, 9, 12],
      [224, 10, 14],
    ],
    explain([n, a, b]) {
      const p = multiples(Math.max(a, b), a * b).find((x) =>
        divides(Math.min(a, b), x),
      )!;
      const k = quotient(n, p),
        left = n - k * p;
      return [
        `${m(k)}회, ${m(left)}개`,
        [
          `한 회의 출고량은 두 묶음 크기의 공배수여야 한다. 큰 수의 배수 ${list(multiples(Math.max(a, b), p))} 중에서 작은 수인 ${m(Math.min(a, b))}로도 처음 나누어떨어지는 양이 ${m(p)}개이다.`,
          "두 묶음 크기의 공배수를 찾아야 함을 설명했다.",
          "공약수로 나눈 몫을 이용해 최소공배수를 구해도 된다.",
          "두 묶음 크기 중 더 큰 수를 바로 골랐다.",
        ],
        [
          `보유량 ${m(n)}개에서 한 회분 ${m(p)}개를 반복해서 빼면 ${times(p, k)}개까지 보낼 수 있다. ${m(k + 1)}회에는 ${m((k + 1) * p)}개가 필요해 보유량을 넘는다.`,
          "한 회분을 단위로 출고 횟수를 셌다.",
          "보유량을 한 회 출고량으로 나눈 몫을 써도 된다.",
          "다음 회차에 조금 모자라도 한 회로 셌다.",
        ],
        [
          `따라서 최대 ${m(k)}회 출고할 수 있고 창고에는 ${m(`${n}-${k * p}=${left}`)}개가 남는다.`,
          "출고한 수량을 뺀 뒤 나머지를 구했다.",
          "한 회분으로 나눈 나머지가 출고할 수 없는 양임을 설명해도 된다.",
          "남은 양을 한 회 출고량으로 바꾸어 적었다.",
        ],
      ];
    },
    check([n, a, b]) {
      const p = lcm(a, b),
        k = multiples(p, n).length;
      return [
        `${m(k)}회, ${m(n % p)}개`,
        [[p], [k + 1, (k + 1) * p], [`=${n % p}`]],
      ];
    },
  }),
  family({
    key: "supplier-quota",
    lesson: 6,
    difficulty: "심화중",
    title: "행사 최소 수량에서 덜 남기는 규격",
    insight:
      "세 공급안의 최소공배수를 찾은 뒤 서로 다른 배수 목록을 수요 경계까지 올려 비교한다.",
    prerequisites: [least, "e5-1-2-5-c3"],
    prompt:
      "한 작업장에서는 기념품을 $@$개씩 묶어야 한다. 다른 작업장은 $@$개씩, $@$개씩, $@$개씩 중 한 규격을 미리 골라 그대로 사용한다. 어느 작업장에 주문을 맡겨도 묶음에 남는 기념품이 없어야 하며 행사에 $@$개 이상이 필요하다. 주문량을 가장 적게 하는 선택 규격과 그 주문량을 구하시오.",
    editions: [
      [6, 4, 5, 7, 37],
      [8, 5, 6, 7, 33],
      [9, 4, 5, 6, 37],
      [10, 4, 6, 7, 61],
    ],
    explain([a, x, y, z, quota]) {
      const rules = [x, y, z],
        base = rules.map((b) => commonBatch(a, b));
      const next = base.map(({ value }) => value * Math.ceil(quota / value));
      const idx = next.indexOf(Math.min(...next));
      return [
        `${m(rules[idx])}개씩, ${m(next[idx])}개`,
        [
          `어느 작업장에서도 남지 않으려면 첫 규격 ${m(a)}와 선택한 규격의 공배수를 주문해야 한다. ${base.map(({ record }) => record).join(", ")}이다. 각 계산에서 두 몫의 공약수는 ${m(1)}뿐이므로 이 곱들이 각각의 최소공배수이다.`,
          "한 선택안의 최소공배수를 구했다.",
          "큰 규격의 배수에서 작은 규격도 나눌 수 있는 첫 수를 찾아도 된다.",
          "선택 규격 세 가지를 동시에 모두 만족시켰다.",
        ],
        [
          `최소공배수의 배수를 필요한 ${m(quota)}개에 처음 이르는 곳까지 쓰면 ${base.map(({ value }, i) => `${m(rules[i])}개씩일 때 ${list(multiples(value, next[i]))}`).join("이고, ")}이다.`,
          "한 규격에서 필요한 양에 처음 도달하는 주문량을 구했다.",
          "최소공배수의 몇 배가 처음으로 기준에 이르는지 확인해도 된다.",
          "최소공배수에서 행사 수량을 빼 주문량을 만들었다.",
        ],
        [
          `따라서 주문 후보 ${list(next)} 중 가장 적은 값은 ${m(next[idx])}개이며 ${m(rules[idx])}개씩 묶는 규격을 골라야 한다.`,
          "경계를 넘긴 주문량끼리 비교했다.",
          "선택 규격마다 행사에서 남을 양을 비교해도 된다.",
          "필요량을 확인하지 않고 최소공배수가 가장 작은 규격을 답했다.",
        ],
      ];
    },
    check([a, x, y, z, quota]) {
      const rules = [x, y, z];
      const choices = rules.map((b) =>
        range(quota, quota + a * b).find(
          (n) => divides(a, n) && divides(b, n),
        )!,
      );
      const best = Math.min(...choices),
        i = choices.indexOf(best);
      return [
        `${m(rules[i])}개씩, ${m(best)}개`,
        [rules.map((b) => `=${lcm(a, b)}`), choices, [list(choices), best]],
      ];
    },
  }),
  family({
    key: "two-first-coincidences",
    lesson: 6,
    difficulty: "심화상",
    title: "서로 다른 첫 만남으로 알아낸 검사 간격",
    insight:
      "첫 만남의 두 간격으로 검사 주기 후보를 양쪽에서 제한하고, 너무 이른 만남이 있는 후보를 걸러 낸다.",
    prerequisites: [least, "e5-1-2-5-c3", "e5-1-2-4-c2"],
    prompt:
      "가 장치는 $@$분마다, 나 장치는 $@$분마다 검사를 하고 다 장치도 자연수 분 간격으로 검사를 한다. 세 장치가 지금 함께 검사하고 나서, 가와 다만 비교하면 처음 함께 검사하는 때는 $@$분 뒤이다. 나와 다만 비교하면 처음 함께 검사하는 때는 $@$분 뒤이다. 다 장치의 검사 간격으로 가능한 값을 모두 구하시오.",
    editions: [
      [4, 6, 20, 30],
      [6, 9, 30, 45],
      [8, 12, 40, 60],
      [10, 15, 70, 105],
    ],
    explain([a, b, p, q]) {
      const left = divisors(p),
        right = divisors(q),
        cs = left.filter((n) => right.includes(n));
      const rows = cs.map(
        (n) => [commonBatch(a, n), commonBatch(b, n)] as const,
      );
      const valid = cs.filter(
        (_, i) => rows[i][0].value === p && rows[i][1].value === q,
      );
      return [
        list(valid),
        [
          `다의 검사 간격은 두 첫 만남 시간 ${m(p)}와 ${m(q)}를 모두 나누어야 한다. 약수는 차례로 ${list(left)}와 ${list(right)}이고, 두 목록에 함께 있는 후보는 ${list(cs)}이다.`,
          "다의 간격이 첫 만남 시간의 약수임을 설명했다.",
          "작은 첫 만남 시간의 약수 중 다른 첫 만남 시간도 나누는 수를 찾아도 된다.",
          "두 첫 만남의 공배수를 다의 간격으로 삼았다.",
        ],
        [
          `각 후보에서 실제 첫 만남까지의 시간은 각 쌍의 최소공배수이다. 공약수로 나눈 계산은 후보 순서대로 ${rows.map(([a, b]) => `${a.record}이고 ${b.record}`).join("이며, ")}이다. 각 계산에서 두 몫의 공약수는 ${m(1)}뿐이다.`,
          "후보 한 가지에서 두 첫 만남 중 하나를 제대로 계산했다.",
          "두 조합의 배수 목록을 따로 적어 처음 겹치는 시각을 확인해도 된다.",
          "기록한 시각에 두 장치가 만나기만 하면 처음이라고 보았다.",
        ],
        [
          `따라서 각 후보의 (가와의 첫 만남, 나와의 첫 만남)은 ${rows.map(([a, b]) => pair(a.value, b.value)).join(", ")}이다. 기록 ${pair(p, q)}와 일치하는 간격은 ${list(valid)}분이다.`,
          "기록 두 가지가 맞는 후보 하나를 찾았다.",
          "각 기록과 맞는 후보 목록을 각각 만든 다음 겹치는 것을 찾아도 된다.",
          "어느 한 장치와의 기록만 맞는 간격을 포함했다.",
        ],
      ];
    },
    check([a, b, p, q]) {
      const meet = (x: number, y: number) =>
        range(1, x * y).find((n) => divides(x, n) && divides(y, n))!;
      const cs = range(1, Math.min(p, q)).filter(
        (n) => divides(n, p) && divides(n, q),
      );
      const values = cs.filter((n) => meet(a, n) === p && meet(b, n) === q);
      return [
        list(values),
        [
          [list(cs)],
          cs.flatMap((n) => [`=${meet(a, n)}`, `=${meet(b, n)}`]),
          [pair(p, q), list(values)],
        ],
      ];
    },
  }),
];
