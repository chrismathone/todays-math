import { only } from "../foundations/shared";
import {
  divides,
  divisor,
  divisors,
  exact,
  family,
  inverse,
  list,
  m,
  multiple,
  multiples,
  pair,
  quotient,
  range,
  times,
} from "./shared";

export const relations = [
  family({
    key: "nested-sets",
    lesson: 2,
    difficulty: "심화하",
    title: "보관함에 들어 있는 낱개 수의 관계",
    insight:
      "두 층의 묶음을 한 번에 펼쳐 안쪽 규격과 전체의 약수·배수 관계를 증명한다.",
    prerequisites: [multiple, inverse],
    prompt:
      "작은 갑 하나에는 굵은 심이 $@$개 들어 있다. 큰 갑 하나에는 작은 갑이 $@$개, 운반함 하나에는 큰 갑이 $@$개 들어 있다. 운반함 하나의 심 수가 작은 갑 하나의 심 수의 몇 배인지 구하시오. 두 수의 약수·배수 관계도 곱셈식과 함께 설명하시오.",
    editions: [
      [3, 4, 5],
      [5, 3, 6],
      [4, 5, 6],
      [6, 4, 7],
    ],
    explain([a, b, c]) {
      const n = b * c,
        full = a * n;
      return [
        `${m(n)}배`,
        [
          `운반함 하나를 열면 큰 갑 ${m(c)}개가 나온다. 큰 갑마다 작은 갑이 ${m(b)}개 있으므로 작은 갑은 ${times(b, c)}에서 ${m(n)}개이다.`,
          "큰 갑 하나에 든 작은 갑 수를 읽었다.",
          "큰 갑의 수만큼 같은 작은 갑 수를 더해도 된다.",
          "서로 다른 두 종류의 갑 수를 더했다.",
        ],
        [
          `작은 갑 하나에 심이 ${m(a)}개씩 있으므로 운반함에는 ${times(a, n)}에서 심이 ${m(full)}개 있다.`,
          "작은 갑 수와 그 안의 심 수를 곱할 것을 밝혔다.",
          "큰 갑 하나의 심 수를 곱해 전체를 구해도 된다.",
          "갑의 개수를 심의 개수로 바꾸지 않았다.",
        ],
        [
          `심 수 ${m(full)}은 ${m(a)}을 ${m(n)}배 한 수이다. 따라서 ${m(a)}은 ${m(full)}의 약수이고 ${m(full)}은 ${m(a)}의 배수이다.`,
          "약수와 배수의 방향 중 한쪽을 옳게 설명했다.",
          "전체를 갑의 심 수로 나누는 식에서 몫을 찾아도 된다.",
          "심이 더 많은 운반함의 수가 작은 갑의 약수라고 하였다.",
        ],
      ];
    },
    check([a, b, c]) {
      const total = range(1, c).flatMap(() => range(1, b)).length * a;
      return [
        `${m(total / a)}배`,
        [[b * c], [total], ["약수", "배수", total / a]],
      ];
    },
  }),
  family({
    key: "reserve-voucher",
    lesson: 2,
    difficulty: "심화하",
    title: "견본을 빼기 전과 뺀 뒤의 약수",
    insight:
      "같은 수로 나누어떨어지는 두 수의 차를 이용해 빠진 뒤에도 약수 관계가 유지되는지 판정한다.",
    prerequisites: [divisor, exact],
    prompt:
      "소책자를 $@$권씩 $@$묶음 준비했다. 검사용으로 소책자 $@$권을 빼고 남은 것을 다시 같은 규격으로 묶는다. 원래 한 묶음의 권수가 남은 소책자 수의 약수인지, 원래 전체와 빼는 권수 사이의 관계를 이용해 판단하고 남은 권수도 구하시오.",
    editions: [
      [4, 9, 12],
      [5, 8, 8],
      [6, 9, 18],
      [7, 9, 11],
    ],
    explain([a, k, r]) {
      const n = a * k,
        yes = divides(a, r),
        remain = n - r;
      return [
        `${m(remain)}권, ${yes ? "약수이다" : "약수가 아니다"}`,
        [
          `처음에는 ${times(a, k)}권이므로 전체 ${m(n)}은 한 묶음의 권수 ${m(a)}의 배수이다.`,
          "원래 전체 권수를 구했다.",
          "원래 묶음 수만큼 같은 수를 더해도 된다.",
          "묶음 수를 한 묶음의 권수로 읽었다.",
        ],
        [
          `${m(r)}권을 빼면 ${m(`${n}-${r}=${remain}`)}권이 남는다. 뺀 권수를 ${m(a)}권씩 묶으면 ${m(quotient(r, a))}묶음과 낱권 ${m(r % a)}권이다.`,
          "남은 권수 또는 뺀 권수의 나머지를 구했다.",
          "뺀 수의 앞뒤 배수를 써서 나머지를 읽어도 된다.",
          "뺀 권수를 묶음 수로 세었다.",
        ],
        [
          yes
            ? `뺀 권수도 ${m(a)}의 배수이므로 온 묶음만 줄었다. 따라서 ${m(a)}은 남은 권수의 약수이다.`
            : `온 묶음을 빼고 낱권을 더 뺐으므로 마지막 묶음에서 ${m(a - (r % a))}권이 남는다. 따라서 ${m(a)}은 남은 권수의 약수가 아니다.`,
          "뺀 권수의 배수 관계와 나머지를 연결했다.",
          "남은 권수를 직접 나누어 나머지가 영인지 확인해도 된다.",
          "빼기 전의 약수 관계를 그대로 적용했다.",
        ],
      ];
    },
    check([a, k, r]) {
      const remain = a * k - r;
      return [
        `${m(remain)}권, ${divides(a, remain) ? "약수이다" : "약수가 아니다"}`,
        [["배수", a], [`=${remain}`], ["약수", a]],
      ];
    },
  }),
  family({
    key: "gauge-correction",
    lesson: 2,
    difficulty: "심화중",
    title: "앞뒤 규격을 보존하는 눈금 정정",
    insight:
      "중간 눈금에 필요한 두 방향의 관계를 동시에 적용한 뒤 기록과의 차이를 비교한다.",
    prerequisites: [divisor, multiple],
    prompt:
      "세 묶음 규격을 작은 것부터 정했다. 가운데 규격은 가장 작은 규격 $@$의 배수이고 가장 큰 규격 $@$의 약수이다. 가운데 규격을 $@$이라고 잘못 적었다. 잘못 적은 값과 차가 가장 작아지도록 가운데 규격을 바로잡으시오. 찾은 값이 참된 가운데 규격인 까닭도 설명하시오.",
    editions: [
      [3, 36, 14],
      [4, 48, 22],
      [5, 60, 26],
      [6, 72, 31],
    ],
    explain([a, n, falseValue]) {
      const ds = divisors(n).filter((d) => d > a && d < n);
      const cs = ds.filter((d) => divides(a, d));
      const gaps = cs.map((d) => Math.abs(d - falseValue));
      const best = cs[gaps.indexOf(Math.min(...gaps))];
      return [
        m(best),
        [
          `가운데 규격은 ${m(n)}보다 작고 ${m(a)}보다 큰 ${m(n)}의 약수이다. 이 범위의 약수는 ${list(ds)}이다.`,
          "가운데 값이 큰 규격의 약수임을 밝혔다.",
          "큰 규격이 되는 두 수의 곱을 모아도 된다.",
          "두 끝 규격을 가운데 후보로 넣었다.",
        ],
        [
          `그 약수 중에서 ${m(a)}의 배수만 남기면 ${list(cs)}이다. 이 수들은 작은 묶음으로도 정확히 채워진다.`,
          "작은 규격의 배수 조건을 적용했다.",
          "작은 규격의 배수부터 적고 큰 규격을 나눌 수 있는지 확인해도 된다.",
          "가운데 규격이 작은 규격의 약수라고 보았다.",
        ],
        [
          `잘못 적은 ${m(falseValue)}와의 차는 후보 순서대로 ${list(gaps)}이다. 그중 가장 작은 차가 나는 규격은 ${m(best)}이다.`,
          "두 후보 이상에서 기록과의 차를 구했다.",
          "기록의 양쪽에서 가장 가까운 후보를 찾아 차를 비교해도 된다.",
          "차를 비교하지 않고 가장 작은 규격을 골랐다.",
        ],
      ];
    },
    check([a, n, falseValue]) {
      const cs = multiples(a, n - 1)
        .slice(1)
        .filter((d) => divides(d, n));
      const distance = (value: number) => Math.abs(value - falseValue);
      const min = Math.min(...cs.map(distance));
      const best = only(cs.filter((value) => distance(value) === min));
      return [m(best), [[n, "약수"], [list(cs)], [best, "가장 작은 차"]]];
    },
  }),
  family({
    key: "extend-shelves",
    lesson: 2,
    difficulty: "심화중",
    title: "모든 칸을 똑같이 늘린 진열대",
    insight:
      "전체를 만드는 약수 짝에서 칸 수를 찾고, 같은 칸 수가 늘어난 수량의 약수도 된다는 관계로 후보를 좁힌다.",
    prerequisites: [divisor, inverse],
    prompt:
      "같은 크기의 여러 칸에 모형 $@$개를 똑같이 진열한다. 어느 칸에나 모형을 $@$개씩 더 진열하니 늘어난 모형 수가 $@$개 이상 $@$개 이하이다. 처음부터 한 칸에 놓인 모형 수는 칸 수보다 많다. 가능한 (칸 수, 처음 한 칸의 모형 수)를 모두 구하시오.",
    editions: [
      [48, 3, 10, 25],
      [60, 4, 17, 35],
      [72, 5, 23, 35],
      [90, 6, 26, 55],
    ],
    explain([n, add, lo, hi]) {
      const ds = divisors(n).filter((d) => d < n / d && d > 1);
      const newCounts = ds.map((d) => d * add);
      const valid = ds.filter((d) => d * add >= lo && d * add <= hi);
      return [
        valid.map((d) => pair(d, n / d)).join(", "),
        [
          `칸 수와 처음 한 칸의 모형 수를 곱하면 ${m(n)}이다. 칸 수가 여러 개이고 두 약수 중 작은 쪽을 써야 하므로 칸 수 후보는 ${list(ds)}이다.`,
          "칸 수와 처음 한 칸의 수가 약수 짝임을 밝혔다.",
          "전체를 약수로 나누어 나오는 두 수를 짝지어도 된다.",
          "칸 수가 한 칸의 모형 수보다 큰 짝을 넣었다.",
        ],
        [
          `늘어난 모형 수는 칸 수에 ${m(add)}을 곱한 수이므로 후보 순서대로 ${list(newCounts)}이다. 이 중 주어진 범위에 드는 수의 칸 수는 ${list(valid)}이다.`,
          "칸 수 한 가지에서 늘어난 양을 정확히 구했다.",
          "늘어난 양의 범위를 먼저 칸 수의 범위로 바꾸어도 된다.",
          "전체에 한 칸분만 더했다.",
        ],
        [
          `남은 칸 수마다 ${m(n)}을 나누어 처음 한 칸의 모형 수를 구하면 ${valid.map((d) => pair(d, n / d)).join(", ")}이다.`,
          "남은 칸 수에서 한 칸의 모형 수를 한 가지 구했다.",
          "칸 수와 한 칸의 수를 곱해 처음의 전체를 확인해도 된다.",
          "처음 한 칸의 수 대신 늘어난 뒤의 수를 적었다.",
        ],
      ];
    },
    check([n, add, lo, hi]) {
      const cs = range(2, n).filter((d) => divides(d, n) && d < n / d);
      const ok = multiples(add, hi)
        .filter((v) => v >= lo)
        .map((v) => v / add)
        .filter((d) => cs.includes(d));
      return [
        ok.map((d) => pair(d, n / d)).join(", "),
        [[list(cs)], [list(ok)], ok.map((d) => pair(d, n / d))],
      ];
    },
  }),
  family({
    key: "digit-card-pairs",
    lesson: 2,
    difficulty: "심화상",
    title: "네 자리 카드를 두 쪽으로 나눈 계산",
    insight:
      "몇 배인지에 따라 작은 수의 상한을 먼저 만들고 남은 자리 카드만으로 그 배수를 만들 수 있는지 검사한다.",
    prerequisites: [multiple, "e3-1-3-2-c2"],
    prompt:
      "$@$, $@$, $@$, $@$가 한 장씩 적힌 자리 카드가 있다. 카드를 한 번씩 써서 두 자리 자연수 두 개를 만든다. 큰 수는 작은 수의 두 배 이상 네 배 이하인 자연수 배이다. 가능한 (작은 수, 큰 수)를 모두 구하시오.",
    editions: [
      [1, 2, 3, 6],
      [1, 2, 4, 8],
      [1, 2, 7, 8],
      [2, 3, 6, 9],
    ],
    explain(digits) {
      const upper = digits[3] * 10 + digits[2];
      const small = digits.flatMap((a) =>
        digits.filter((b) => b !== a).map((b) => 10 * a + b),
      );
      const rows = range(2, 4).map((k) =>
        small.filter((s) => k * s <= upper).map((s) => [s, k * s] as const),
      );
      const valid = rows
        .flat()
        .filter(
          ([a, b]) =>
            [...(String(a) + String(b))].sort().join("") === digits.join(""),
        );
      const sorted = valid
        .sort(([a, b], [c, d]) => a - c || b - d)
        .map(([a, b]) => pair(a, b));
      return [
        sorted.join(", "),
        [
          `카드로 만들 수 있는 가장 큰 두 자리 수는 ${m(upper)}이다. 큰 수가 작은 수의 두 배, 세 배, 네 배인 경우 작은 수는 차례로 ${list(range(2, 4).map((k) => quotient(upper, k)))}를 넘지 못한다.`,
          "어느 한 배수에서 작은 수의 상한을 구했다.",
          "곱이 가장 큰 두 자리 수를 넘으면 후보에서 제외해도 된다.",
          "모든 경우에 같은 상한을 사용했다.",
        ],
        [
          `이 상한 안에서 두 장으로 만든 작은 수를 차례대로 곱하면 두 배인 후보는 ${rows[0].map(([a, b]) => pair(a, b)).join(", ")}, 세 배인 후보는 ${rows[1].map(([a, b]) => pair(a, b)).join(", ")}, 네 배인 후보는 ${rows[2].map(([a, b]) => pair(a, b)).join(", ")}이다.`,
          "어느 한 배수의 후보를 빠짐없이 찾았다.",
          "작은 수에 쓰지 않은 두 장으로 큰 수를 먼저 만들어 비교해도 된다.",
          "작은 수에 같은 카드를 두 번 사용했다.",
        ],
        [
          `각 후보에서 작은 수에 쓰고 남은 두 장으로 큰 수를 만들 수 있어야 한다. 네 장을 모두 한 번씩 쓴 짝만 남기면 ${sorted.join(", ")}이다.`,
          "쓴 카드가 정확히 맞는 후보 하나를 확인했다.",
          "짝에서 사용한 숫자를 지워 네 장을 정확히 한 번씩 썼는지 검토해도 된다.",
          "배수이기만 하면 카드를 다시 써도 된다고 하였다.",
        ],
      ];
    },
    check(digits) {
      const ordered = digits.flatMap((a) =>
        digits.filter((b) => b !== a).map((b) => 10 * a + b),
      );
      const matches = ordered.flatMap((a) =>
        ordered
          .filter(
            (b) =>
              b >= 2 * a &&
              b <= 4 * a &&
              divides(a, b) &&
              new Set(String(a) + String(b)).size === 4,
          )
          .map((b) => pair(a, b)),
      );
      return [
        matches.join(", "),
        [
          [Math.max(...ordered)],
          ["두 배인 후보", "세 배인 후보", "네 배인 후보"],
          matches,
        ],
      ];
    },
  }),
  family({
    key: "whole-and-smaller",
    lesson: 2,
    difficulty: "심화상",
    title: "합이 정해진 배수 짝의 작은 수",
    insight:
      "큰 수를 이루는 작은 몫에 작은 수 하나를 보태 전체를 다시 묶고, 묶음 수와 작은 수의 두 경계를 함께 검토한다.",
    prerequisites: [divisor, multiple],
    prompt:
      "두 자연수의 합은 $@$이다. 작은 수는 $@$ 이상이고, 큰 수는 작은 수의 $@$배 이상 $@$배 이하인 자연수 배이다. 가능한 (작은 수, 큰 수)를 모두 구하시오.",
    editions: [
      [48, 7, 2, 6],
      [60, 8, 3, 7],
      [72, 11, 2, 7],
      [84, 11, 2, 8],
    ],
    explain([n, min, lo, hi]) {
      const ks = range(lo + 1, hi + 1).filter((k) => divides(k, n));
      const rows = ks.map((k) => n / k);
      const valid = rows.filter((a) => a >= min).sort((a, b) => a - b);
      return [
        valid.map((a) => pair(a, n - a)).join(", "),
        [
          `큰 수는 작은 수를 ${m(lo)}번 이상 ${m(hi)}번 이하 더한 수이다. 합을 구할 때 한 번 더 더하므로 전체 ${m(n)}을 작은 수씩 나눈 묶음 수는 ${m(lo + 1)} 이상 ${m(hi + 1)} 이하이다.`,
          "합에서는 작은 수를 한 번 더 세어야 함을 설명했다.",
          "큰 수를 여러 개의 작은 수로 표시하여 합을 세어도 된다.",
          "큰 수의 배수 범위를 합의 묶음 수 범위로 그대로 사용했다.",
        ],
        [
          `그 범위에서 ${m(n)}을 나누어떨어지게 하는 묶음 수는 ${list(ks)}이다. ${m(n)}을 각각으로 나누면 작은 수 후보는 같은 순서로 ${list(rows)}이다.`,
          "범위 안에서 전체를 나눌 수 있는 묶음 수를 찾았다.",
          "합의 약수를 작은 수 후보로 써도 된다.",
          "묶음 수를 작은 수로 그대로 적었다.",
        ],
        [
          `후보 중 ${m(min)} 이상인 수는 ${list(valid)}이다. 각 작은 수를 ${m(n)}에서 빼서 큰 수를 구하면 ${valid.map((a) => pair(a, n - a)).join(", ")}이다.`,
          "작은 수의 하한을 적용했다.",
          "각 후보의 큰 수가 작은 수의 몇 배인지 다시 확인해도 된다.",
          "배수 관계만 맞는 하한 미만의 짝도 답에 넣었다.",
        ],
      ];
    },
    check([n, min, lo, hi]) {
      const valid = range(min, quotient(n - 1, 2)).filter(
        (a) => divides(a, n - a) && (n - a) / a >= lo && (n - a) / a <= hi,
      );
      return [
        valid.map((a) => pair(a, n - a)).join(", "),
        [[lo + 1, hi + 1], ["작은 수 후보"], valid.map((a) => pair(a, n - a))],
      ];
    },
  }),
];
