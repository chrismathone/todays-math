import {
  common,
  commonDivisor,
  divisors,
  family,
  gcd,
  greatest,
  inverse,
  list,
  m,
  multiples,
  pair,
  range,
  times,
} from "./shared";

export const greatestDivisorMethods = [
  family({
    key: "scaled-supplies",
    lesson: 4,
    difficulty: "심화하",
    title: "같은 꾸러미를 받아 달라진 최대 인원",
    insight:
      "두 재료의 공통 확대를 먼저 거꾸로 나눈 뒤 아직 남은 공약수를 이어 계산한다.",
    prerequisites: [greatest, inverse],
    prompt:
      "교실마다 펼침 그림이 $@$장, 글 카드가 $@$장씩 들어 있는 같은 재료 상자가 한 개씩 있다. 교실 한 곳의 재료를 나눌 때와 $@$곳의 재료를 모두 모아 나눌 때, 두 재료를 각각 남김없이 똑같이 줄 수 있는 최대 인원수를 구하고 그 최대 인원수가 어떻게 달라지는지 설명하시오.",
    editions: [
      [8, 12, 3],
      [10, 15, 4],
      [12, 18, 5],
      [14, 21, 6],
    ],
    explain([a, b, k]) {
      const ds = common(a, b),
        g = ds.at(-1)!;
      return [
        `한 곳 ${m(g)}명, 모두 ${m(g * k)}명`,
        [
          `한 상자의 두 재료를 나눌 수 있는 인원수는 ${m(a)}와 ${m(b)}의 공약수인 ${list(ds)}이다. 따라서 한 곳에서는 ${m(g)}명이 최대이다.`,
          "한 곳의 공약수를 하나 이상 확인했다.",
          "한 상자의 두 수를 공약수로 나누어 최대공약수를 구해도 된다.",
          "교실 수까지 합쳐 한 상자의 최대 인원을 셌다.",
        ],
        [
          `재료를 ${m(k)}곳에서 모으면 두 재료가 각각 ${times(a, k)}장과 ${times(b, k)}장이 된다. 두 수를 공약수 ${m(k)}로 함께 나누면 ${pair(a, b)}가 남는다.`,
          "모아 놓은 재료 수 두 가지를 구했다.",
          "같은 상자를 더하는 횟수로 새 전체를 구해도 된다.",
          "두 재료 중 한쪽만 교실 수만큼 늘렸다.",
        ],
        [
          `남은 ${m(a)}와 ${m(b)}를 ${m(g)}로 나누면 ${pair(a / g, b / g)}이고 더 나눌 공약수는 없다. 거쳐 간 두 공약수의 곱 ${times(k, g)}에서 모두 모아 나눌 때는 ${m(g * k)}명이 최대이고 한 곳에서의 ${m(k)}배이다.`,
          "두 공약수를 곱해 전체의 최대 인원을 구했다.",
          "늘어난 수들의 약수를 나열하여 같은 최댓값을 확인해도 된다.",
          "처음 나눈 교실 수만 최대 인원으로 답했다.",
        ],
      ];
    },
    check([a, b, k]) {
      const g = gcd(a, b),
        next = gcd(a * k, b * k);
      return [
        `한 곳 ${m(g)}명, 모두 ${m(next)}명`,
        [[g], [times(a, k), times(b, k)], [next, "더 나눌 공약수"]],
      ];
    },
  }),
  family({
    key: "subtract-stock",
    lesson: 4,
    difficulty: "심화하",
    title: "한 상자 수만큼 덜고 다시 확인한 약수",
    insight:
      "두 수를 모두 나누는 경우와 그중 하나 및 차를 나누는 경우가 같음을 양쪽으로 확인한다.",
    prerequisites: [commonDivisor, greatest],
    prompt:
      "두 통에 구슬이 각각 $@$개와 $@$개 들어 있다. 구슬이 많은 통에서 적은 통에 든 개수만큼을 빼내어 치운다. 빼기 전과 후에 두 통의 구슬을 각각 남김없이 똑같이 나눌 수 있는 최대 인원수를 구하시오. 차를 이용하여 두 최대 인원수의 관계를 설명하시오.",
    editions: [
      [18, 48],
      [20, 55],
      [24, 56],
      [30, 75],
    ],
    explain([a, b]) {
      const diff = b - a,
        ds = common(a, diff),
        g = ds.at(-1)!;
      return [
        `빼기 전 ${m(g)}명, 뺀 뒤 ${m(g)}명`,
        [
          `많이 든 통에 ${m(`${b}-${a}=${diff}`)}개가 남는다. 빼기 전에 두 통을 나누어떨어지게 하는 수로는 두 통의 차도 나눌 수 있다. 같은 수로 된 온 묶음만큼 빼기 때문이다.`,
          "빼고 남은 구슬 수를 구했다.",
          "두 수가 같은 크기의 묶음으로 되어 있다고 설명해도 된다.",
          "적은 통의 구슬까지 빼서 줄였다.",
        ],
        [
          `거꾸로 ${m(a)}와 ${m(diff)}를 나누어떨어지게 하는 수로는 두 수의 합 ${m(b)}도 나눌 수 있다. 따라서 빼기 전후에 가능한 인원수의 목록은 같다.`,
          "나눌 수 있는 두 전체를 더해 되돌리는 과정을 설명했다.",
          "앞뒤 공약수 목록을 직접 대조하고 합으로 확인해도 된다.",
          "한 방향 성립만으로 목록이 같다고 하였다.",
        ],
        [
          `${m(a)}와 ${m(diff)}의 약수 중 겹치는 수는 ${list(ds)}이다. 따라서 빼기 전에도 뺀 뒤에도 최대 인원수는 ${m(g)}명이다.`,
          "뺀 뒤 두 수의 공약수 중 가장 큰 수를 구했다.",
          "두 경우의 최대공약수를 각각 계산해도 된다.",
          "두 통의 구슬 수의 차 자체가 최대 인원이라고 답했다.",
        ],
      ];
    },
    check([a, b]) {
      const first = gcd(a, b),
        after = gcd(a, b - a);
      return [
        `빼기 전 ${m(first)}명, 뺀 뒤 ${m(after)}명`,
        [
          [`${b}-${a}=${b - a}`, "차도 나눌"],
          ["합", b],
          [list(divisors(after)), after],
        ],
      ];
    },
  }),
  family({
    key: "buy-one-bundle",
    lesson: 4,
    difficulty: "심화중",
    title: "배부 인원을 늘리는 가장 적은 추가 주문",
    insight:
      "보충 여부를 두 종류마다 나누어 최대공약수를 구하고 목표를 통과한 주문만 추가량으로 비교한다.",
    prerequisites: [commonDivisor, greatest],
    prompt:
      "연필 $@$자루와 공책 $@$권을 남김없이 사람마다 종류별로 같은 수씩 나누어 준다. 주문을 보충할 때는 연필 $@$자루짜리 한 묶음과 공책 $@$권짜리 한 묶음을 각각 사거나 사지 않을 수 있다. 두 재료를 합쳐 추가로 사는 물건 수를 가장 적게 하면서, 배부 가능한 최대 인원이 $@$명 이상이 되게 하려면 무엇을 몇 개 사야 하는가. 그때 최대 인원수도 구하시오.",
    editions: [
      [12, 18, 6, 8, 12],
      [12, 20, 6, 4, 8],
      [18, 30, 6, 10, 8],
      [12, 30, 8, 10, 10],
    ],
    explain([a, b, p, q, limit]) {
      const choices = [pair(0, 0), pair(p, 0), pair(0, q), pair(p, q)];
      const totals = [
        [a, b],
        [a + p, b],
        [a, b + q],
        [a + p, b + q],
      ] as const;
      const g = totals.map(([x, y]) => common(x, y).at(-1)!);
      const add = [0, p, q, p + q];
      const ok = range(0, 3).filter((i) => g[i] >= limit);
      const lowest = Math.min(...ok.map((i) => add[i])),
        index = ok.find((i) => add[i] === lowest)!;
      return [
        `추가 (연필, 공책) ${choices[index]}, 최대 ${m(g[index])}명`,
        [
          `보충하는 (연필, 공책) 수는 ${choices.join(", ")} 네 가지이다. 그에 따라 배부에 쓰는 총수의 짝은 ${totals.map(([x, y]) => pair(x, y)).join(", ")}이다.`,
          "두 가지 보충을 하나 이상 정확히 구분했다.",
          "경우를 보충 없음, 한 종류, 두 종류로 나누어 써도 된다.",
          "한 재료의 묶음을 두 번 사는 경우를 적었다.",
        ],
        [
          `각 짝의 최대 인원은 두 수의 최대공약수이다. 공약수를 차례로 쓰면 ${totals.map(([x, y]) => `${pair(x, y)}에서 ${list(common(x, y))}`).join("이고, ")}이다. 가장 큰 공약수를 각각 고르면 ${list(g)}이다.`,
          "보충 한 경우에서 두 수의 최대공약수를 구했다.",
          "두 수를 공약수로 계속 나누거나 한 수가 다른 수를 나누는지 확인해도 된다.",
          "재료를 합한 수의 약수를 최대 인원으로 삼았다.",
        ],
        [
          `목표 인원 ${m(limit)}명 이상에 맞는 보충량은 ${ok.map((i) => choices[i]).join(", ")}이다. 여기에 든 물건 수의 합은 같은 순서로 ${list(ok.map((i) => add[i]))}이다. 가장 적게 사는 선택은 ${choices[index]}이고 최대 인원은 ${m(g[index])}명이다.`,
          "인원 목표를 만족하는 주문을 골랐다.",
          "보충량을 작은 순서로 살펴 조건에 맞는 첫 주문을 골라도 된다.",
          "인원이 가장 큰 안을 최소 주문이라고 답했다.",
        ],
      ];
    },
    check([a, b, p, q, goal]) {
      const options = [0, p].flatMap((x) =>
        [0, q].map((y) => ({ x, y, people: gcd(a + x, b + y) })),
      );
      const { x, y, people } = options
        .filter((r) => r.people >= goal)
        .sort((s, t) => s.x + s.y - t.x - t.y)[0];
      return [
        `추가 (연필, 공책) ${pair(x, y)}, 최대 ${m(people)}명`,
        [[pair(a + x, b + y)], [people, "공약수"], [pair(x, y), people]],
      ];
    },
  }),
  family({
    key: "third-shipment-gcd",
    lesson: 4,
    difficulty: "심화상",
    title: "세 번째 재료함이 들어오는 배부 작업",
    insight:
      "기존 두 수의 최대공약수로 공약수 조건을 압축하고, 후보를 목표 공약수로 나눈 뒤 남은 공약수에 따라 거른다.",
    prerequisites: ["e5-1-2-3-c3", commonDivisor],
    prompt:
      "두 종류의 띠가 $@$개와 $@$개 있다. 세 번째 종류를 $@$개 이상 $@$개 이하로 준비한다. 세 종류를 각각 남김없이 같은 수씩 나누어 줄 수 있는 최대 인원이 정확히 $@$명이 되게 하려 한다. 세 번째 종류를 몇 개 준비할 수 있는지 모두 구하시오.",
    editions: [
      [48, 72, 14, 55, 6],
      [60, 90, 21, 75, 10],
      [42, 70, 15, 62, 7],
      [54, 90, 12, 85, 9],
    ],
    explain([a, b, lo, hi, target]) {
      const initial = common(a, b),
        old = initial.at(-1)!;
      const ns = multiples(target, hi).filter((n) => n >= lo),
        reduced = old / target;
      const quotients = ns.map((n) => n / target);
      const valid = ns.filter((n) => common(reduced, n / target).at(-1) === 1);
      return [
        list(valid),
        [
          `처음 두 종류의 공약수는 ${list(initial)}이고 그중 가장 큰 수는 ${m(old)}이다. 그 공약수는 모두 ${m(old)}의 약수이므로, 이제 ${m(old)}와 세 번째 수의 공약수만 보면 된다.`,
          "기존 두 종류에서 공약수 또는 최대공약수를 찾았다.",
          "두 수를 공약수로 끝까지 나눈 뒤 곱으로 구해도 된다.",
          "세 번째 수를 더한 합의 약수를 따졌다.",
        ],
        [
          `세 번째 수는 주어진 구간에서 ${m(target)}의 배수인 ${list(ns)} 중 하나이다. 둘을 ${m(target)}으로 나누어 ${m(old)}의 몫 ${m(reduced)}와 후보들의 몫 ${list(quotients)}를 비교한다.`,
          "세 번째 수를 목표 인원의 배수로 좁혔다.",
          "해당 구간의 수마다 목표 인원으로 나누어떨어지는지 확인해도 된다.",
          "목표 인원의 약수를 세 번째 수의 후보로 놓았다.",
        ],
        [
          `${m(reduced)}의 약수 ${list(divisors(reduced))} 중 ${m(1)}보다 큰 수로도 나누어지는 몫은 제외한다. 그런 수가 있으면 ${m(target)}과 그 수를 곱한 인원도 가능하기 때문이다. 더 나눌 수 없는 몫만 본래 수로 되돌리면 ${list(valid)}이다.`,
          "몫에서 남은 공약수가 있으면 제외해야 함을 밝혔다.",
          "각 후보와 첫 두 수의 최대공약수에서 직접 정확한 최대 인원을 확인해도 된다.",
          "조건에 맞는 몫을 원래 세 번째 수로 되돌리지 않았다.",
        ],
      ];
    },
    check([a, b, lo, hi, target]) {
      const initial = gcd(a, b),
        ok = range(lo, hi).filter((n) => gcd(initial, n) === target);
      return [
        list(ok),
        [
          [initial, "공약수"],
          [list(multiples(target, hi).filter((n) => n >= lo))],
          [list(ok)],
        ],
      ];
    },
  }),
];
