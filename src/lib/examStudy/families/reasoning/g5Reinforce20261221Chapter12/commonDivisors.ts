import {
  common,
  divides,
  divisor,
  divisors,
  family,
  gcd,
  inverse,
  list,
  m,
  multiples,
  pair,
  range,
} from "./shared";

function sharedRows(a: number, b: number) {
  return `${pair(a, b)}에서 ${list(common(a, b))}`;
}

export const commonDivisors = [
  family({
    key: "sealed-group-labels",
    lesson: 3,
    difficulty: "심화하",
    title: "인쇄된 묶음 수 표 중 쓸 수 있는 표",
    insight:
      "가능한 공약수 목록에 실제 사용 가능한 표를 대조한 뒤 제한이 없을 때와 비교한다.",
    prerequisites: [divisor, inverse],
    prompt:
      "연필 $@$자루와 지우개 $@$개를 종류별로 똑같이, 남김없이 나누어 준다. 배부할 때 인쇄된 인원수 표를 써야 하며 표에 적힌 수는 $@$, $@$, $@$이다. 표를 쓸 때와 아무 인원수나 정할 수 있을 때, 배부할 수 있는 가장 많은 인원을 각각 구하시오.",
    editions: [
      [24, 36, 4, 8, 9],
      [30, 45, 3, 5, 9],
      [36, 60, 6, 9, 10],
      [54, 72, 9, 12, 27],
    ],
    explain([a, b, ...labels]) {
      const candidates = common(a, b),
        usable = labels.filter((d) => candidates.includes(d));
      return [
        `표 사용 ${m(Math.max(...usable))}명, 제한 없음 ${m(candidates.at(-1)!)}명`,
        [
          `종류마다 한 사람에게 같은 수씩 남김없이 주려면 인원수는 ${m(a)}와 ${m(b)}의 공약수여야 한다. 두 수의 약수 중 겹치는 수는 ${list(candidates)}이다.`,
          "인원수가 두 물건 수의 공약수여야 함을 밝혔다.",
          "연필 수의 약수에서 지우개도 나누어떨어지는 수를 골라도 된다.",
          "두 물건을 합한 수의 약수만 찾았다.",
        ],
        [
          `인원수 표의 세 수를 공약수와 대조하면 ${list(usable)}만 쓸 수 있다. 따라서 표를 써야 하면 ${m(Math.max(...usable))}명까지 배부할 수 있다.`,
          "쓸 수 있는 표를 하나 이상 정확히 판정했다.",
          "표마다 두 물건 수를 나누어 나머지를 보아도 된다.",
          "한 종류만 나눌 수 있는 표도 쓸 수 있다고 보았다.",
        ],
        [
          `표를 쓰지 않아도 되면 모든 공약수 중 가장 큰 ${m(candidates.at(-1)!)}명을 고를 수 있다. 인쇄된 표 중의 최댓값이 두 물건 수의 최대공약수를 바꾸지는 않는다.`,
          "제한 없는 경우의 최대 인원을 구했다.",
          "공약수 목록의 마지막 수를 표시하여 비교해도 된다.",
          "표에서 고른 수를 제한 없는 경우에도 그대로 썼다.",
        ],
      ];
    },
    check([a, b, ...labels]) {
      const g = gcd(a, b),
        allowed = labels.filter((d) => divides(d, g));
      return [
        `표 사용 ${m(Math.max(...allowed))}명, 제한 없음 ${m(g)}명`,
        [[list(divisors(g))], [Math.max(...allowed)], [g, "최대공약수"]],
      ];
    },
  }),
  family({
    key: "varied-team-plans",
    lesson: 3,
    difficulty: "심화하",
    title: "인원수 선택지가 더 많은 재료함",
    insight:
      "최대공약수의 크기와 실제 공약수 개수를 구별하여 두 배부 방법을 비교한다.",
    prerequisites: [divisor, inverse],
    prompt:
      "가 재료함에는 종이 $@$장과 사진 $@$장이 있고, 나 재료함에는 종이 $@$장과 사진 $@$장이 있다. 한 함을 골라 그 안의 종이와 사진을 정한 인원에게 각각 남김없이 같은 수씩 나누어 준다. 가능한 인원수에 한 명을 포함하여 셀 때 선택지가 더 많은 함과, 그 함에서 가능한 인원수를 모두 구하시오.",
    editions: [
      [24, 36, 28, 42],
      [40, 60, 48, 72],
      [36, 54, 32, 48],
      [32, 48, 54, 81],
    ],
    explain([a, b, c, d]) {
      const first = common(a, b),
        second = common(c, d),
        isFirst = first.length > second.length;
      return [
        `${isFirst ? "가" : "나"} 재료함, ${list(isFirst ? first : second)}명`,
        [
          `가 재료함에서는 인원수가 ${m(a)}와 ${m(b)}를 모두 나누어야 한다. 약수 목록에서 겹치는 수를 찾으면 ${list(first)}로 ${m(first.length)}가지이다.`,
          "가 함에서 어느 한 공약수를 찾았다.",
          "한 수의 약수마다 다른 수가 나누어떨어지는지 확인해도 된다.",
          "한 명에게 모두 주는 경우를 제외했다.",
        ],
        [
          `나 재료함도 두 물건 수를 모두 나누어야 하므로 가능한 인원수는 ${list(second)}로 ${m(second.length)}가지이다.`,
          "나 함에서 어느 한 공약수를 찾았다.",
          "각 인원수에서 두 재료가 실제로 나누어떨어지는지 적어도 된다.",
          "가 함과 나 함의 물건을 서로 섞어 셌다.",
        ],
        [
          `${m(first.length)}가지와 ${m(second.length)}가지를 비교하면 ${isFirst ? "가" : "나"} 재료함의 선택지가 더 많다. 그 함에서는 ${list(isFirst ? first : second)}명이 가능하다.`,
          "가능한 인원수의 개수를 비교했다.",
          "가짓수가 더 많은 목록에 표시해도 된다.",
          "가장 큰 인원수만 비교했다.",
        ],
      ];
    },
    check([a, b, c, d]) {
      const first = divisors(gcd(a, b)),
        second = divisors(gcd(c, d));
      return [
        `${first.length > second.length ? "가" : "나"} 재료함, ${list(first.length > second.length ? first : second)}명`,
        [[list(first)], [list(second)], [first.length, second.length]],
      ];
    },
  }),
  family({
    key: "transfer-to-target",
    lesson: 3,
    difficulty: "심화중",
    title: "옮긴 뒤 목표 인원이 되는 배부 준비",
    insight:
      "옮겨도 총수가 일정함을 이용해 작은 이동을 찾고, 정확히 그 인원이 최대인지까지 구별한다.",
    prerequisites: [divisor, inverse],
    prompt:
      "가 상자에 같은 모형 $@$개, 나 상자에 모형 $@$개가 있다. 가에서 나로 모형을 몇 개 옮긴 뒤, 각 상자의 모형을 따로 남김없이 같은 수의 사람에게 똑같이 나누어 준다. 옮긴 뒤 가능한 최대 인원이 정확히 $@$명이 되게 하려면 가장 적게 몇 개를 옮겨야 하는지 구하시오. 옮긴 뒤에도 두 상자에 모형이 모두 남는다.",
    editions: [
      [28, 20, 6],
      [31, 29, 5],
      [38, 34, 6],
      [47, 37, 7],
    ],
    explain([a, b, g]) {
      const options = multiples(g, a - 1).reverse();
      const pointer = options.findIndex(
        (d) => common(d, a + b - d).at(-1) === g,
      );
      const tried = options.slice(0, pointer + 1);
      const after = tried.at(-1)!;
      return [
        `${m(a - after)}개`,
        [
          `두 상자의 합 ${m(a + b)}은 옮겨도 그대로이다. 최대 인원이 ${m(g)}명이려면 옮긴 뒤 가와 나의 수가 모두 ${m(g)}의 배수여야 한다.`,
          "옮기면 두 상자의 양이 반대 방향으로 바뀜을 밝혔다.",
          "목표 인원에게 한 모형씩 더 주는 단위로 생각해도 된다.",
          "나 상자의 개수를 고정한 채 가에서만 뺐다.",
        ],
        [
          `조금만 옮기려면 가에 많이 남겨야 한다. 가에 남길 ${m(g)}의 배수를 큰 것부터 살피고, 나의 수는 ${m(a + b)}에서 가의 수를 빼서 얻는다. 필요한 후보까지 쓰면 ${tried.map((d) => sharedRows(d, a + b - d)).join("이고, ")}이다.`,
          "가에 남길 수를 큰 것부터 조사했다.",
          "옮길 수를 작은 것부터 조사하여 두 새 수량을 나누어도 된다.",
          "목표 인원에게 배부할 수만 있으면 충분하다고 보았다.",
        ],
        [
          `처음으로 가장 큰 공약수가 ${m(g)}인 짝은 ${pair(after, a + b - after)}이다. 따라서 가장 적게 옮기는 양은 ${m(`${a}-${after}=${a - after}`)}개이다.`,
          "맞는 짝 또는 필요한 이동 수를 구했다.",
          "더 적게 옮기면 두 수가 나누어떨어지지 않거나 더 큰 공약수가 남는다고 설명해도 된다.",
          "옮긴 뒤 가에 남은 양을 옮긴 양으로 적었다.",
        ],
      ];
    },
    check([a, b, target]) {
      const k = range(1, a - 1).find((d) => gcd(a - d, b + d) === target)!;
      return [`${m(k)}개`, [[a + b, target], [pair(a - k, b + k)], [`=${k}`]]];
    },
  }),
  family({
    key: "lost-and-gained-plans",
    lesson: 3,
    difficulty: "심화중",
    title: "재료를 보충하기 전후의 인원수 표",
    insight:
      "한 물건 수의 약수 목록을 고정하고 다른 물건 수의 변화를 전후로 비교하여 사라지고 생긴 공약수를 분리한다.",
    prerequisites: [divisor, inverse],
    prompt:
      "종이 $@$장과 끈 $@$개를 종류별로 똑같이, 남김없이 나누어 주는 인원수를 정한다. 고르기 전에 끈을 $@$개 보충했다. 보충 전후의 인원수에 한 명도 포함한다. 보충한 뒤 새로 가능해진 인원수와, 더는 가능하지 않은 인원수를 각각 모두 구하시오.",
    editions: [
      [36, 24, 3],
      [60, 28, 2],
      [48, 18, 2],
      [72, 40, 14],
    ],
    explain([a, b, add]) {
      const ds = divisors(a),
        before = ds.filter((d) => divides(d, b)),
        after = ds.filter((d) => divides(d, b + add));
      const gained = after.filter((d) => !before.includes(d)),
        lost = before.filter((d) => !after.includes(d));
      return [
        `새로 ${list(gained)}명 / 제외 ${list(lost)}명`,
        [
          `종이는 전후 모두 ${m(a)}장이므로 인원수 후보는 전후 모두 종이 수의 약수 ${list(ds)}이다.`,
          "보충 전후에 그대로인 재료를 알아보았다.",
          "전후 두 공약수 목록을 따로 계산해도 된다.",
          "종이 수에도 끈의 보충량을 더했다.",
        ],
        [
          `보충 전에는 ${m(b)}개를, 보충 뒤에는 ${m(`${b}+${add}=${b + add}`)}개를 나누어야 한다. 종이의 약수 중에서 전에는 ${list(before)}가 되고, 후에는 ${list(after)}가 된다.`,
          "보충 전후 중 한쪽의 공약수 목록을 옳게 찾았다.",
          "두 최대공약수를 구해 각 약수 목록으로 바꾸어도 된다.",
          "보충한 끈의 수만으로 공약수를 찾았다.",
        ],
        [
          `보충 뒤 목록에만 있는 수는 ${list(gained)}이고, 보충 전 목록에만 있는 수는 ${list(lost)}이다. 두 목록에 모두 있는 인원수는 새로 생기거나 사라진 수에 넣지 않는다.`,
          "생긴 수 또는 사라진 수의 목록을 제대로 만들었다.",
          "이전 목록과 이후 목록에서 공통 항목을 둘 다 지워도 된다.",
          "전후 모두 가능했던 수까지 새로 생겼다고 하였다.",
        ],
      ];
    },
    check([a, b, add]) {
      const before = divisors(gcd(a, b)),
        after = divisors(gcd(a, b + add));
      const gained = after.filter((d) => !divides(d, b)),
        lost = before.filter((d) => !divides(d, b + add));
      return [
        `새로 ${list(gained)}명 / 제외 ${list(lost)}명`,
        [
          [a, "약수"],
          [list(before), list(after)],
          [list(gained), list(lost)],
        ],
      ];
    },
  }),
  family({
    key: "hub-selection",
    lesson: 3,
    difficulty: "심화상",
    title: "두 연결의 작은 쪽까지 챙기는 중심 창고",
    insight:
      "쌍별 공약수에서 창고마다 연결 점수의 두 번째 큰 값을 찾고 그 값이 가장 큰 중심을 고른다.",
    prerequisites: [divisor, inverse],
    prompt:
      "창고 네 곳에 상자가 각각 $@$개, $@$개, $@$개, $@$개 있다. 한 곳을 중심 창고로 정하고 나머지에서 두 곳을 골라 연결한다. 연결 하나의 점수는 그 두 창고의 상자 수를 모두 나누어떨어지게 하는 가장 큰 자연수이다. 두 연결 점수 중 작은 값이 최대가 되도록 중심 창고와 연결할 두 창고를 고르시오. 창고는 상자 수로 나타내고, 이때 작은 점수도 구하시오.",
    editions: [
      [12, 15, 16, 18],
      [12, 15, 16, 24],
      [12, 15, 16, 30],
      [12, 15, 16, 40],
    ],
    explain(stocks) {
      const rows = stocks.map((a) =>
        stocks
          .filter((b) => a !== b)
          .map((b) => ({ b, score: common(a, b).at(-1)! }))
          .sort((x, y) => y.score - x.score),
      );
      const caps = rows.map((row) => row[1].score),
        best = Math.max(...caps),
        i = caps.indexOf(best);
      const links = rows[i]
        .slice(0, 2)
        .map((x) => x.b)
        .sort((a, b) => a - b);
      const shared = stocks.flatMap((a) =>
        stocks.filter((b) => a < b).map((b) => sharedRows(a, b)),
      );
      return [
        `중심 ${m(stocks[i])}, 연결 ${list(links)}, 점수 ${m(best)}`,
        [
          `두 창고 사이의 점수는 공약수 중 가장 큰 수이다. 쌍별 공약수 목록은 ${shared.join("이고, ")}이다.`,
          "쌍 하나의 공약수와 그중 가장 큰 수를 구했다.",
          "쌍마다 큰 약수부터 확인하여 처음 겹치는 수를 골라도 된다.",
          "한 창고의 가장 큰 약수를 연결 점수로 삼았다.",
        ],
        [
          `중심을 하나 정했을 때에는 점수가 높은 연결 두 개를 고르면 된다. 두 번째로 큰 점수보다 높은 연결은 두 개가 없으므로 작은 점수는 두 번째로 큰 점수를 넘을 수 없다. 처음 제시된 창고 순서대로 이 값은 ${list(caps)}이다.`,
          "중심별로 작은 점수를 최대화해야 함을 설명했다.",
          "중심마다 연결할 두 곳의 세 짝을 모두 만들어 비교해도 된다.",
          "각 중심에서 가장 큰 연결 점수 하나만 남겼다.",
        ],
        [
          `이 값들 중 가장 큰 점수는 ${m(best)}이다. 중심을 ${m(stocks[i])}개 창고로 하고 ${list(links)}개 창고를 연결하면 연결 점수는 ${list(rows[i].slice(0, 2).map((x) => x.score))}이다. 이 중심의 다른 연결 점수는 ${m(rows[i][2].score)}이므로 그 연결을 넣으면 작은 점수가 낮아진다.`,
          "중심에 맞는 연결 두 곳 또는 작은 점수를 구했다.",
          "최대 점수 이상인 연결이 두 개 있는 중심을 찾아도 된다.",
          "중심이 다른 두 연결을 한 선택으로 합쳤다.",
        ],
      ];
    },
    check(stocks) {
      const choices = stocks.flatMap((a) =>
        stocks
          .filter((b) => a !== b)
          .flatMap((b) =>
            stocks
              .filter((c) => c !== a && c > b)
              .map((c) => ({ a, b, c, score: Math.min(gcd(a, b), gcd(a, c)) })),
          ),
      );
      const winner = choices.sort((x, y) => y.score - x.score)[0];
      const caps = stocks.map((a) =>
        Math.max(...choices.filter((r) => r.a === a).map((r) => r.score)),
      );
      return [
        `중심 ${m(winner.a)}, 연결 ${list([winner.b, winner.c])}, 점수 ${m(winner.score)}`,
        [
          ["공약수", pair(stocks[0], stocks[1])],
          [list(caps)],
          [winner.a, list([winner.b, winner.c]), winner.score],
        ],
      ];
    },
  }),
  family({
    key: "two-audit-sizes",
    lesson: 3,
    difficulty: "심화상",
    title: "두 공동 점검 기록에 맞는 부품 수",
    insight:
      "두 기록에서 반드시 나누는 단위를 먼저 적용하고, 공약수는 맞더라도 최대공약수가 달라지는 경우를 양쪽에서 지운다.",
    prerequisites: [divisor, "e5-1-2-1-c2"],
    prompt:
      "가 작업실에는 부품이 $@$개, 나 작업실에는 $@$개 있다. 다 작업실의 부품 수는 $@$개 이상 $@$개 이하이다. 작업실마다 자기 부품을 따로 담아 남김없이 묶는다. 다와 가에 공통으로 쓸 수 있는 가장 큰 묶음 크기는 $@$개이고, 다와 나에서는 $@$개이다. 다 작업실의 부품 수로 가능한 값을 모두 구하시오. 다의 부품 수가 가나 나와 같아도 된다.",
    editions: [
      [40, 63, 9, 78, 2, 7],
      [45, 60, 23, 95, 15, 30],
      [36, 40, 13, 105, 4, 20],
      [28, 50, 15, 105, 14, 2],
    ],
    explain([a, b, lo, hi, p, q]) {
      const source = multiples(Math.max(p, q), hi).filter((n) => n >= lo);
      const possible = source.filter((n) => divides(Math.min(p, q), n));
      const valid = possible.filter(
        (n) => common(a, n).at(-1) === p && common(b, n).at(-1) === q,
      );
      return [
        list(valid),
        [
          `다의 부품 수는 먼저 ${m(p)}와 ${m(q)}로 나누어떨어져야 한다. 범위 안에서 큰 묶음 크기의 배수 ${list(source)} 중 작은 묶음 크기로도 나누어떨어지는 것은 ${list(possible)}이다.`,
          "규격 하나의 배수 목록을 범위 안에서 찾았다.",
          "범위의 모든 수에 두 나눗셈을 적용해도 된다.",
          "두 크기 중 한 가지로만 나누어도 된다고 보았다.",
        ],
        [
          `남은 후보마다 가와의 공약수 중 최댓값과 나와의 공약수 중 최댓값을 찾는다. 기준 두 수의 약수는 ${m(a)}에서 ${list(divisors(a))}, ${m(b)}에서 ${list(divisors(b))}이다. 후보 순서대로 그 약수들 중 후보를 나누는 가장 큰 수의 짝은 ${possible.map((n) => pair(common(a, n).at(-1)!, common(b, n).at(-1)!)).join(", ")}이다.`,
          "어느 한 후보에서 두 최대공약수를 바르게 구했다.",
          "후보의 약수 목록과 두 기준 목록을 각각 대조해도 된다.",
          "공약수 하나만 찾으면 더 큰 약수를 확인하지 않아도 된다고 보았다.",
        ],
        [
          `두 최댓값이 차례로 ${pair(p, q)}인 경우만 가져오면 다의 부품 수는 ${list(valid)}이다. 나머지는 두 규격을 따로 채울 수 있어도 둘 중 한 쪽의 최대 묶음 크기가 맞지 않는다.`,
          "기록 둘 모두가 맞는 후보를 하나 이상 찾았다.",
          "일치하지 않는 최대공약수 짝을 지워도 된다.",
          "최댓값 짝 대신 두 작업실과 맞는 부품의 합을 적었다.",
        ],
      ];
    },
    check([a, b, lo, hi, p, q]) {
      const ns = range(lo, hi).filter((n) => divides(p, n) && divides(q, n));
      const ok = ns.filter((n) => gcd(a, n) === p && gcd(b, n) === q);
      return [
        list(ok),
        [
          [list(ns)],
          ns.map((n) => pair(gcd(a, n), gcd(b, n))),
          [pair(p, q), list(ok)],
        ],
      ];
    },
  }),
];
