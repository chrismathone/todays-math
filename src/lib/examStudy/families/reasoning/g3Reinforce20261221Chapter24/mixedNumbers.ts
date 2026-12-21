import {
  add,
  div,
  f,
  family,
  mixed,
  mul,
  n,
  only,
  p,
  range,
  split,
  sub,
} from "./shared";

export const mixedNumbers = [
  family({
    key: "borrow-one-whole-to-cut-off",
    lesson: 5,
    difficulty: "심화하",
    title: "낱조각이 모자라 온전한 장을 푼 뒤 기록",
    insight:
      "대분수의 낱부분만으로 꺼낼 수 없음을 확인해 온전한 부분 하나를 같은 작은 조각으로 바꾼다.",
    prerequisites: [p.remainder, p.unitParts, p.improper],
    prompt:
      "한 장을 $@$조각으로 똑같이 자른 크기로 종이를 셉니다. 온전한 종이 $@$장과 이런 조각 $@$개가 있습니다. 이 중 조각 $@$개를 꺼냅니다. 낱조각이 모자라면 온전한 장을 잘라 써서, 남은 양을 가분수와 대분수로 각각 쓰고 이유를 설명하시오.",
    editions: [
      [5, 3, 1, 3],
      [6, 4, 2, 4],
      [7, 3, 2, 3],
      [8, 4, 3, 7],
    ],
    marks: [
      [
        "처음 낱조각이 모자라는지 확인한다.",
        "꺼낼 조각을 낱개로 하나씩 표시해도 된다.",
        "낱조각 수에서 더 큰 수를 그대로 뺀다.",
      ],
      [
        "온전한 한 장을 분모와 같은 조각 수로 바꾼다.",
        "처음 전체를 가분수의 분자로 바꾸어 조각을 빼도 된다.",
        "분모를 바꾸어 낱조각을 늘린다.",
      ],
      [
        "남은 두 표현 중 하나를 맞게 쓴다.",
        "남은 모든 조각을 다시 한 장씩 묶어 확인해도 된다.",
        "낱조각을 빼면서 온전한 장 수가 그대로라고 한다.",
      ],
    ],
    explain([d, a, b, x]) {
      const r = b + d - x,
        v = d * (a - 1) + r;
      return [
        `${f(v, d)}, ${mixed(v, d)}`,
        `낱조각은 ${n(b)}개라 ${n(x)}개를 바로 꺼낼 수 없다. 온전한 한 장을 ${n(d)}조각으로 나누면 온전한 장은 ${sub(a, 1)}장이 된다.`,
        `낱조각은 ${add(b, d)}개가 된다. 이 중 ${n(x)}개를 꺼내면 ${sub(b + d, x)}개가 남고, ${n(r)}개로는 새로 한 장을 채울 수 없다.`,
        `온전한 ${n(a - 1)}장과 낱조각 ${n(r)}개를 합한 대분수는 ${mixed(v, d)}이다. 온전한 장을 모두 조각으로 세면 ${mul(a - 1, d)}개이고 남은 낱조각을 더하면 ${add(d * (a - 1), r)}개라 가분수는 ${f(v, d)}이다.`,
      ];
    },
    solve([d, a, b, x]) {
      const total = a * d + b - x;
      return [
        `${f(total, d)}, ${mixed(total, d)}`,
        [[sub(a, 1)], [total % d], [f(total, d), mixed(total, d)]],
      ];
    },
  }),
  family({
    key: "rebox-leftovers-into-whole-tile-sheets",
    lesson: 5,
    difficulty: "심화하",
    title: "낱조각끼리 모아 새로 채우는 한 장",
    insight:
      "처음 장 수와 낱조각을 따로 모으고, 낱조각이 온전한 장을 채우면 다시 묶어 적는다.",
    prerequisites: [p.remainder, p.unitParts, p.improper],
    prompt:
      "공예실에서 같은 크기의 타일 한 판을 $@$조각으로 나눕니다. 가 상자에는 온전한 판 $@$개와 낱조각 $@$개, 나 상자에는 온전한 판 $@$개와 낱조각 $@$개가 있습니다. 낱조각을 모아 온전한 판을 최대한 더 만들면 온전한 판이 처음 두 상자의 온전한 판 수를 합한 것보다 얼마나 늘어나는지와 전체 양을 대분수로 쓰고 이유를 설명하시오.",
    editions: [
      [5, 2, 4, 1, 3],
      [6, 1, 5, 3, 4],
      [7, 2, 6, 2, 5],
      [8, 3, 7, 2, 4],
    ],
    marks: [
      [
        "온전한 판과 낱조각을 따로 센다.",
        "분수 부분을 같은 종류의 조각 수로 나타내도 된다.",
        "온전한 판 수를 낱조각 수에 그대로 더한다.",
      ],
      [
        "낱조각을 한 판 크기로 다시 묶는다.",
        "모인 낱조각 중 한 판을 이루는 조각을 직접 지워도 된다.",
        "한 판을 채울 낱조각을 모두 분자로 남긴다.",
      ],
      [
        "온전한 판이나 나머지 분자를 맞게 쓴다.",
        "처음 두 상자를 조각 수로 바꾸어 전체를 다시 묶어도 된다.",
        "새로 만든 판을 온전한 판 수에 포함하지 않는다.",
      ],
    ],
    explain([d, a, b, c, e]) {
      const loose = b + e,
        newOnes = Math.floor(loose / d),
        total = (a + c) * d + loose;
      return [
        `${n(newOnes)}판 늘어남, 모두 ${mixed(total, d)}판`,
        `처음 온전한 판은 ${add(a, c)}개이고 낱조각은 ${add(b, e)}개이다. 크기가 같은 낱조각 ${n(d)}개가 한 판을 채운다.`,
        `${split(loose, d)}이므로 낱조각으로 새로 ${n(newOnes)}판을 채울 수 있고 ${n(loose % d)}조각이 남는다. 남은 조각은 ${n(d)}개보다 적어 새 판을 만들 수 없다.`,
        `온전한 판은 ${add(a + c, newOnes)}개가 되었고 남은 부분은 ${f(loose % d, d)}판이다. 따라서 온전한 판이 ${n(newOnes)}개 늘어 전체는 ${mixed(total, d)}판이다.`,
      ];
    },
    solve([d, a, b, c, e]) {
      const total = d * a + b + d * c + e,
        newer = Math.floor(total / d) - a - c;
      return [
        `${n(newer)}판 늘어남, 모두 ${mixed(total, d)}판`,
        [[add(a, c), add(b, e)], [newer, total % d], [mixed(total, d)]],
      ];
    },
  }),
  family({
    key: "restore-shelf-count-from-mixed-total-pair",
    lesson: 5,
    difficulty: "심화중",
    title: "남겨 둔 길이를 빼고 만든 표지 수 복원",
    insight:
      "재료 전체와 남은 길이를 같은 조각 수로 통일한 뒤 차를 하나에 든 조각 수로 나누어 개수를 역산한다.",
    prerequisites: [p.improper, p.remainder, p.reverse],
    prompt:
      "한 두루마리를 $@$부분으로 똑같이 나눈 크기로 리본을 셉니다. 처음 $@$부분 길이의 리본이 있었습니다. 같은 현수막을 하나 만들 때마다 $@\\frac{@}{@}$두루마리 길이를 쓰고, 모두 만든 뒤 $@\\frac{@}{@}$두루마리 길이가 남았습니다. 현수막을 몇 개 만들었으며 실제로 쓴 길이는 몇 두루마리인지 대분수 또는 자연수로 쓰고 이유를 설명하시오.",
    editions: [
      [5, 41, 1, 2, 5, 2, 3, 5],
      [6, 49, 1, 3, 6, 2, 1, 6],
      [7, 58, 1, 2, 7, 3, 1, 7],
      [8, 72, 1, 3, 8, 2, 1, 8],
    ],
    marks: [
      [
        "한 개에 쓰는 양이나 남은 양을 같은 조각 수로 고친다.",
        "온전한 두루마리마다 작은 칸을 그려 나머지 부분을 붙여도 된다.",
        "자연수 부분을 단위 조각 수에 그대로 더한다.",
      ],
      [
        "처음에서 사용하지 않은 수를 뺀다.",
        "쓴 조각 수에 남은 수를 더해 처음 수와 맞춰도 된다.",
        "남은 양을 한 개에 쓴 양으로 나눈다.",
      ],
      [
        "쓴 조각을 현수막 한 개에 쓰는 조각 수씩 묶는다.",
        "한 개씩 쓴 수를 더해 처음 쓴 조각 수에 닿는 횟수를 세어도 된다.",
        "현수막 수에 남겨 둔 양까지 포함한다.",
      ],
    ],
    explain([d, total, a, b, , c, e]) {
      const per = a * d + b,
        reserve = c * d + e,
        used = total - reserve;
      return [
        `${n(used / per)}개, 쓴 길이 ${mixed(used, d)}두루마리`,
        `온전한 두루마리 하나는 같은 조각 ${n(d)}개이다. 현수막 하나에는 ${mul(a, d)}에 ${n(b)}개를 더해 ${add(a * d, b)}개를 쓴다. 남은 양은 ${mul(c, d)}에 ${n(e)}개를 더해 ${add(c * d, e)}개이다.`,
        `처음 ${n(total)}조각에서 남은 ${n(reserve)}조각을 빼면 ${sub(total, reserve)}조각을 썼다.`,
        `현수막 하나에 ${n(per)}조각씩 썼으므로 ${div(used, per)}로 ${n(used / per)}개를 만들었다. 실제로 쓴 양은 ${split(used, d)}로 나타낼 수 있어 길이는 ${mixed(used, d)}두루마리이다.`,
      ];
    },
    solve([d, t, a, b, e, c, r, g]) {
      const per = d * a + b,
        reserve = d * c + r;
      const k = only(
        range(1, t).filter(
          (v) => e === d && g === d && v * per + reserve === t,
        ),
      );
      return [
        `${n(k)}개, 쓴 길이 ${mixed(k * per, d)}두루마리`,
        [
          [add(a * d, b), add(c * d, r)],
          [sub(t, reserve)],
          [k, mixed(k * per, d)],
        ],
      ];
    },
  }),
  family({
    key: "distinguish-two-cuts-by-remainders",
    lesson: 5,
    difficulty: "심화중",
    title: "온전한 수가 같은 두 재고 기록 가르기",
    insight:
      "두 작업을 끝낸 뒤 조각을 다시 묶은 몫은 같아도 나머지가 달라진다는 점으로 실제 일을 판정한다.",
    prerequisites: [p.remainder, p.improper, p.unitParts],
    prompt:
      "한 판을 똑같이 $@$조각으로 나눈 크기로 세면, 작업대에는 처음 $@$조각만큼의 천이 있습니다. 가 계획은 $@$조각을 한 차례 빼고, 나 계획은 $@$조각씩 두 차례 뺍니다. 한 계획을 실행한 뒤 온전한 판 수와 한 판에 못 미치는 낱조각 수를 기록했습니다. 온전한 것은 $@$판, 낱조각은 그 온전한 판 수보다 $@$개 많습니다. 실제로 고른 계획과 남은 양을 대분수로 구하고 이유를 설명하시오.",
    editions: [
      [7, 30, 4, 3, 3, 2],
      [8, 39, 2, 3, 4, 1],
      [9, 37, 4, 3, 3, 3],
      [10, 51, 5, 2, 4, 3],
    ],
    marks: [
      [
        "두 계획이 빼는 조각 수를 구별한다.",
        "각 계획에 따라 조각을 지우는 방식으로 구해도 된다.",
        "나 계획에서 한 차례만 뺀다.",
      ],
      [
        "각 계획에서 남은 양을 몫과 나머지로 읽는다.",
        "온전한 판 수만큼 조각을 놓아 낱조각 수를 직접 세어도 된다.",
        "온전한 판 수가 같다고 두 결과가 같다고 한다.",
      ],
      [
        "낱조각 기록으로 실제 계획을 고른다.",
        "기록한 대분수를 가분수로 바꾸어 남은 조각 수와 직접 비교해도 된다.",
        "온전한 판 수만 맞으면 실제 계획이라고 결론 낸다.",
      ],
    ],
    explain([d, t, a, b, w, e]) {
      const A = t - a,
        B = t - 2 * b,
        r = w + e,
        wanted = w * d + r;
      return [
        `${A === wanted ? "가" : "나"} 계획, ${mixed(wanted, d)}판`,
        `가 계획은 ${n(a)}조각을 빼므로 ${sub(t, a)}조각이 남는다. 나 계획은 ${mul(b, 2)}조각을 빼므로 ${sub(t, b * 2)}조각이 남는다.`,
        `${split(A, d)}이고 ${split(B, d)}이다. 두 계획 모두 온전한 판이 ${n(w)}개지만, 가는 ${n(A % d)}조각이 남고 나는 ${n(B % d)}조각이 남는다.`,
        `기록의 낱조각 수는 ${add(w, e)}개이다. 그 수에 맞는 것은 ${A === wanted ? "가" : "나"} 계획뿐이다. 온전한 ${n(w)}판과 ${f(r, d)}판이 남았으므로 전체는 ${mixed(wanted, d)}판이다.`,
      ];
    },
    solve([d, t, a, b, w, e]) {
      const want = w * d + w + e,
        plan = only(
          (
            [
              ["가", a],
              ["나", b * 2],
            ] as const
          ).filter(([, removed]) => t - removed === want),
        );
      return [
        `${plan[0]} 계획, ${mixed(want, d)}판`,
        [
          [sub(t, a), sub(t, b * 2)],
          [split(t - a, d), split(t - 2 * b, d)],
          [mixed(want, d)],
        ],
      ];
    },
  }),
  family({
    key: "restore-two-mixed-labels-from-linked-remainders",
    lesson: 5,
    difficulty: "심화상",
    title: "두 길이표에 가려진 분수 부분 복원",
    insight:
      "온전한 두 길이를 먼저 덜어 내고, 남은 조각의 합과 차를 함께 사용해 두 진분수 부분의 유일한 쌍을 찾는다.",
    prerequisites: [p.remainder, p.proper, p.unitParts, p.groups],
    prompt:
      "길이가 같은 띠 한 줄을 $@$부분으로 똑같이 나눈 크기의 조각이 모두 $@$개 있습니다. 조각을 남김없이 이어 가 띠와 나 띠를 만들고 각 길이를 대분수로 기록합니다. 가의 자연수 부분은 $@$이고 나의 자연수 부분은 그보다 하나 큽니다. 두 기록의 분모는 한 줄의 조각 수이고, 나의 분수 부분의 분자는 가보다 $@$ 큽니다. 가, 나 순서로 길이를 대분수로 쓰고 이유를 설명하시오.",
    editions: [
      [5, 20, 1, 1],
      [6, 38, 2, 2],
      [7, 26, 1, 3],
      [8, 52, 2, 2],
    ],
    marks: [
      [
        "각 띠의 자연수 부분과 그 조각 수를 정한다.",
        "온전한 줄을 먼저 이어 붙인 그림으로 나타내도 된다.",
        "온전한 줄 수를 조각 수로 그대로 쓴다.",
      ],
      [
        "남은 조각의 합과 분자의 차를 연결한다.",
        "한쪽 분자를 늘려 보아 두 부분의 조각 수 합이 맞는지 조사해도 된다.",
        "두 나머지 수를 다르게 하라는 조건을 무시한다.",
      ],
      [
        "두 진분수 부분이 각자 한 줄 미만임을 확인한다.",
        "완성한 두 대분수를 같은 조각 수로 바꾸어 총량을 대조해도 된다.",
        "분수 부분이 한 줄을 채우는데도 그대로 대분수에 쓴다.",
      ],
    ],
    explain([d, t, a, x]) {
      const whole = (2 * a + 1) * d,
        rest = t - whole,
        r = (rest - x) / 2,
        s = r + x;
      return [
        `가 ${mixed(a * d + r, d)}줄, 나 ${mixed((a + 1) * d + s, d)}줄`,
        `가의 온전한 줄은 ${n(a)}줄, 나는 ${add(a, 1)}줄이다. 합쳐 ${add(a, a + 1)}줄이고 이쪽에 ${mul(2 * a + 1, d)}조각이 든다. 두 대분수의 낱조각 부분을 합하면 ${sub(t, whole)}조각이다.`,
        `나는 낱조각이 ${n(x)}개 더 많다. 그만큼 덜어 두면 ${sub(rest, x)}조각이 남고 두 양이 똑같아진다. ${div(rest - x, 2)}로 가에는 낱조각 ${n(r)}개가 있고, 나는 더 많은 몫을 돌려 ${add(r, x)}개이다. 합과 차가 주어져 이 두 수는 하나로 정해진다.`,
        `두 낱조각의 수 ${n(r)}, ${n(s)}는 모두 한 개 이상이고 한 줄의 ${n(d)}조각보다 적다. 합쳐 한 줄을 채울 수 있어도 두 띠는 따로 기록하므로 각자 진분수 부분으로 남긴다. 따라서 가는 ${mixed(a * d + r, d)}줄, 나는 ${mixed((a + 1) * d + s, d)}줄이다.`,
      ];
    },
    solve([d, t, a, x]) {
      const ps = only(
        range(1, d - 1).flatMap((r) =>
          range(1, d - 1)
            .filter((s) => s - r === x && a * d + r + (a + 1) * d + s === t)
            .map((s) => [r, s]),
        ),
      );
      const [r, s] = ps;
      return [
        `가 ${mixed(a * d + r, d)}줄, 나 ${mixed((a + 1) * d + s, d)}줄`,
        [
          [sub(t, (2 * a + 1) * d)],
          [r, add(r, x)],
          [mixed(a * d + r, d), mixed((a + 1) * d + s, d)],
        ],
      ];
    },
  }),
  family({
    key: "maximize-long-packs-with-a-mixed-reserve",
    lesson: 5,
    difficulty: "심화상",
    title: "남길 재료를 지키며 긴 세트 최대화",
    insight:
      "모두 짧은 세트일 때를 기준으로 긴 세트 한 개당 필요한 추가 조각을 구한다. 봉투 수와 보관량 한도를 함께 적용하고 결과를 다시 대분수로 기록한다.",
    prerequisites: [p.remainder, p.improper, p.proper, p.groups],
    prompt:
      "한 줄을 똑같이 $@$조각으로 나눈 크기의 리본이 모두 $@$조각 있습니다. 짧은 세트에는 $1\\frac{@}{@}$줄, 긴 세트에는 $2\\frac{@}{@}$줄만큼을 넣습니다. 두 종류를 적어도 하나씩 만들어 합쳐 $@$세트를 만들어야 하고, 남는 리본은 적어도 $1\\frac{@}{@}$줄이어야 합니다. 긴 세트를 가장 많이 만들 때의 개수와 남는 길이를 대분수 또는 자연수 또는 진분수로 쓰고 이유를 설명하시오.",
    editions: [
      [5, 46, 2, 5, 1, 5, 4, 2, 5],
      [6, 90, 1, 6, 3, 6, 5, 2, 6],
      [7, 59, 2, 7, 1, 7, 4, 3, 7],
      [8, 93, 1, 8, 4, 8, 5, 2, 8],
    ],
    marks: [
      [
        "세트 두 종류와 남길 길이 중 둘을 조각 수로 바꾼다.",
        "온전한 줄과 낱조각을 칸으로 표시해도 된다.",
        "대분수의 자연수 부분을 조각 수로 그대로 읽는다.",
      ],
      [
        "세트 수와 남길 길이를 적용해 긴 세트 개수의 한계를 찾는다.",
        "긴 세트의 후보마다 들어가는 조각 수를 직접 계산해도 된다.",
        "짧은 세트를 하나 이상 만들어야 하는 조건을 빼먹는다.",
      ],
      [
        "최대 후보를 실제로 만들고 여분을 환산한다.",
        "한 개 더 만들 때 어기는 조건을 확인해도 된다.",
        "남기는 길이를 세트 수로 쓴다.",
      ],
    ],
    explain([d, t, a, , b, , k, c]) {
      const small = d + a,
        big = 2 * d + b,
        reserve = d + c,
        diff = big - small,
        base = k * small,
        budget = t - reserve - base;
      const count = Math.min(Math.floor(budget / diff), k - 1),
        used = base + count * diff,
        left = t - used;
      return [
        `긴 세트 ${n(count)}개, 남는 길이 ${mixed(left, d)}줄`,
        `온전한 줄 하나에는 ${n(d)}조각이 있다. 짧은 세트는 ${add(d, a)}조각이다. 긴 세트는 ${mul(2, d)}에 ${n(b)}개를 더한 ${add(2 * d, b)}조각이다. 남겨 둘 최소 길이는 ${add(d, c)}조각이다.`,
        `${n(k)}세트를 모두 짧게 만든다고 먼저 계산하면 ${mul(k, small)}조각이다. 긴 것으로 하나 바꾸려면 ${sub(big, small)}조각을 더 쓴다. 남길 양과 짧은 세트 몫을 빼고 나면 ${sub(t, reserve)}에서 다시 ${sub(t - reserve, base)}로 ${n(budget)}조각을 더 쓸 수 있다. ${split(budget, diff)}이므로 재료만 보면 많아야 ${n(Math.floor(budget / diff))}개를 바꿀 수 있고, 짧은 것을 적어도 하나 두려면 ${sub(k, 1)}개까지이다.`,
        `두 한계 중 작은 값인 ${n(count)}개를 긴 세트로 만들면, 늘어나는 양은 ${mul(count, diff)}조각이라 모두 ${add(base, count * diff)}조각을 쓴다. 남는 양은 ${sub(t, used)}조각으로 최소 ${n(reserve)}조각보다 적지 않다. ${split(left, d)}이므로 남는 길이는 ${mixed(left, d)}줄이다.`,
      ];
    },
    solve([d, t, a, e, b, g, k, c, h]) {
      const options = range(1, k - 1).filter(
        (j) =>
          e === d &&
          g === d &&
          h === d &&
          j * (2 * d + b) + (k - j) * (d + a) <= t - (d + c),
      );
      const j = options.at(-1)!,
        left = t - j * (2 * d + b) - (k - j) * (d + a);
      return [
        `긴 세트 ${n(j)}개, 남는 길이 ${mixed(left, d)}줄`,
        [
          [add(d, a), add(2 * d, b), add(d, c)],
          [sub(k, 1)],
          [j, mixed(left, d)],
        ],
      ];
    },
  }),
];
