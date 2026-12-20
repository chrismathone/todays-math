import {
  addition,
  commonMultiples,
  correspondence,
  division,
  family,
  list,
  m,
  multiples,
  pairs,
  place,
  range,
  requireCondition,
  worked,
} from "./shared";

const tickAnswer = (last: number, count: number) =>
  `마지막 ${m(last)}번, ${m(count)}번 작동`;
const calibrationStamps = family({
  key: "calibration-stamps",
  lesson: 1,
  difficulty: "심화하",
  title: "검사기가 멈추기 전의 마지막 표식",
  insight: "건너뛰는 번호를 만들고 양 끝을 포함한 허용 범위에서 세어야 한다.",
  prerequisites: [multiples, correspondence],
  prompt:
    "기계가 번호 $@$에서 처음 표식을 찍고, 그 뒤에는 번호가 $@$씩 커질 때마다 찍는다. 기계는 $@$번 이상 $@$번 이하에 찍을 때만 소리를 낸다. 소리가 나는 표식 중 마지막 번호와 소리가 나는 횟수를 구하고 이유를 설명하시오.",
  editions: [
    [2, 4, 10, 23],
    [3, 5, 12, 28],
    [4, 3, 11, 25],
    [5, 6, 17, 47],
  ],
  explain([start, step, low, high]) {
    const first = start + Math.ceil((low - start) / step) * step;
    const last = start + Math.floor((high - start) / step) * step;
    const hits = range(0, (last - first) / step).map((i) => first + i * step);
    return worked(
      tickAnswer(last, hits.length),
      [
        `첫 표식 ${m(start)}번에서 ${m(step)}씩 늘려 찍는다. ${m(first - step)}번은 ${m(low)}번보다 작고 다음 표식 ${m(first)}번은 ${m(low)}번 이상이므로 처음 소리가 나는 번호이다.`,
        "표식 사이의 간격을 찾았다.",
        "작은 표식부터 순서대로 쓸 수 있다.",
        "모든 연속 번호에 표식이 생긴다고 했다.",
      ],
      [
        `위쪽 기준은 ${m(high)}번 이하이므로 같은 번호에도 소리가 난다. ${m(last)}번은 범위 안에 있고 다음 표식 ${m(last + step)}번은 기준보다 크다.`,
        "마지막 표식 후보를 확인했다.",
        "큰 표식부터 범위 안에 처음 들어오는 번호를 찾을 수 있다.",
        "위쪽 기준과 같은 번호를 뺐다.",
      ],
      [
        `소리가 나는 표식은 ${list(hits)}번이다. 이 목록을 세면 ${m(hits.length)}번이고 마지막은 ${m(last)}번이다.`,
        "목록 또는 횟수를 구했다.",
        "맨 처음과 마지막 사이의 간격 수에 하나를 더해도 된다.",
        "표식이 없는 번호도 셌다.",
      ],
    );
  },
  check([start, step, low, high]) {
    const hits = range(low, high).filter(
      (n) => n >= start && (n - start) % step === 0,
    );
    return [
      tickAnswer(hits.at(-1)!, hits.length),
      hits[0],
      hits.at(-1)!,
      hits.length,
    ];
  },
});

const exitAnswer = (miss: number, hit: number) =>
  `두 곳 모두 이용 불가 ${m(miss)}장, 이용 가능 ${m(hit)}장`;
const twoExits = family({
  key: "two-exits",
  lesson: 1,
  difficulty: "심화하",
  title: "어느 출구에도 쓸 수 없는 표",
  insight:
    "둘 중 한 곳만 이용하면 되므로 어느 쪽에도 들지 않는 가운데 부분을 먼저 찾는다.",
  prerequisites: [addition, place],
  prompt:
    "출구 확인표가 $1$번부터 $@$번까지 한 장씩 있다. 서쪽 출구에서는 $@$번 이하의 표를 받고 동쪽 출구에서는 $@$번 이상의 표를 받는다. 두 곳 중 한 곳이라도 나갈 수 있으면 쓸 수 있는 표이다. 어느 곳에도 쓸 수 없는 표와 쓸 수 있는 표는 각각 몇 장인지 설명하시오.",
  editions: [
    [36, 11, 17],
    [42, 14, 22],
    [39, 16, 20],
    [52, 18, 29],
  ],
  explain([total, west, east]) {
    const miss = east - west - 1;
    return worked(
      exitAnswer(miss, total - miss),
      [
        `이하에는 기준인 ${m(west)}번이 들어가므로 서쪽에서 받지 않는 첫 표는 ${m(west + 1)}번이다. 이상에는 기준인 ${m(east)}번이 들어가므로 동쪽에서도 받지 않는 마지막 표는 ${m(east - 1)}번이다.`,
        "한 출구 기준의 포함 여부를 설명했다.",
        "두 출구가 받는 번호의 끝을 먼저 적을 수 있다.",
        "기준 번호를 어느 출구에서도 받지 않는다고 했다.",
      ],
      [
        `가운데 ${m(west + 1)}번부터 ${m(east - 1)}번까지가 어느 곳에도 쓸 수 없는 표이다. 양 끝을 함께 세면 ${m(`${east - 1}-${west + 1}+1=${miss}`)}장이다.`,
        "쓸 수 없는 표의 두 끝을 찾았다.",
        "가운데 남은 번호를 한 장씩 세어도 된다.",
        "두 끝의 차를 표의 장수로 썼다.",
      ],
      [
        `전체 ${m(total)}장에서 쓸 수 없는 ${m(miss)}장을 빼면 한 곳 이상에서 쓸 수 있는 표는 ${m(`${total}-${miss}=${total - miss}`)}장이다.`,
        "전체에서 쓸 수 없는 장수를 뺐다.",
        "서쪽에서 받는 장수와 동쪽에서 받는 장수를 더해도 된다.",
        "두 곳에서 모두 받는 표만 셌다.",
      ],
    );
  },
  check([total, west, east]) {
    const flags = range(1, total).map((n) => n <= west || n >= east);
    const hit = flags.filter(Boolean).length;
    return [
      exitAnswer(total - hit, hit),
      [west, east],
      [west + 1, east - 1],
      total,
    ];
  },
});

const boundsAnswer = (low: number, high: number, count: number) =>
  `아래 기준 ${m(low)}, 위 기준 ${m(high)}, ${m(count)}가지`;
const hiddenInclusiveLimits = family({
  key: "hidden-inclusive-limits",
  lesson: 1,
  difficulty: "심화중",
  title: "접수표로 되살린 두 기준의 가짓수",
  insight:
    "허용된 양 끝과 가장 가까운 거절 표 사이에서 두 기준을 따로 복원한 뒤 조합을 센다.",
  prerequisites: [place, correspondence],
  prompt:
    "자연수로 된 무게를 아래 기준 이상, 위 기준 이하일 때만 접수한다. 무게가 작은 순서대로 $@$, $@$, $@$, $@$인 표가 왔다. 가운데 두 표만 접수했다. 아래 기준의 가장 작은 값, 위 기준의 가장 큰 값, 가능한 두 자연수 기준의 짝은 몇 가지인지 설명하시오.",
  editions: [
    [12, 15, 21, 25],
    [17, 21, 24, 29],
    [22, 24, 30, 35],
    [25, 30, 32, 38],
  ],
  explain([a, b, c, d]) {
    return worked(
      boundsAnswer(a + 1, d - 1, (b - a) * (d - c)),
      [
        `작은 두 표 중 ${m(a)}는 거절하고 ${m(b)}는 접수했다. 위 기준이 ${m(b)} 이상이므로 ${m(a)}를 거절한 것은 아래 기준 때문이다. 따라서 아래 기준은 ${m(a + 1)}부터 ${m(b)}까지 ${m(b - a)}가지이다.`,
        "아래 기준의 한계 하나를 구했다.",
        "작은 두 표에 대해 아래 기준을 움직여 확인할 수 있다.",
        "거절된 작은 무게도 아래 기준으로 삼았다.",
      ],
      [
        `큰 두 표에서는 ${m(c)}를 접수하고 ${m(d)}를 거절했다. 아래 기준은 이미 ${m(c)} 이하이므로 ${m(d)}가 거절된 것은 위 기준 때문이다. 위 기준은 ${m(c)}부터 ${m(d - 1)}까지 ${m(d - c)}가지이다.`,
        "위 기준의 한계 하나를 구했다.",
        "큰 두 표에 대해 위 기준의 후보를 직접 적을 수 있다.",
        "거절된 큰 무게를 위 기준에 넣었다.",
      ],
      [
        `아래 기준을 무엇으로 고르든 ${m(b)} 이하이고 위 기준은 항상 ${m(c)} 이상이어서 서로 막지 않는다. 가장 작은 아래 기준은 ${m(a + 1)}, 가장 큰 위 기준은 ${m(d - 1)}이며 짝은 ${m(`${b - a}\\\\times${d - c}=${(b - a) * (d - c)}`)}가지이다.`,
        "아래와 위 기준의 조합을 모두 세었다.",
        "아래 기준마다 가능한 위 기준을 모두 적어 셀 수 있다.",
        "아래와 위의 가짓수를 더했다.",
      ],
    );
  },
  check([a, b, c, d]) {
    const hits = range(1, d).flatMap((lo) =>
      range(lo, d)
        .filter(
          (hi) =>
            [a, b, c, d].map((n) => lo <= n && n <= hi).join() ===
            "false,true,true,false",
        )
        .map((hi) => [lo, hi]),
    );
    return [
      boundsAnswer(hits[0][0], Math.max(...hits.map((p) => p[1])), hits.length),
      b,
      c,
      [a + 1, d - 1],
    ];
  },
});

const commonCrates = family({
  key: "common-crates",
  lesson: 1,
  difficulty: "심화중",
  title: "두 좌석 배치를 모두 채우는 참석 인원",
  insight:
    "등호를 포함해 전체 허용 범위를 정한 뒤 두 가지 배치에서 남김이 없는 공배수를 고른다.",
  prerequisites: [commonMultiples, division],
  prompt:
    "낭독회에 올 사람은 신청자와 예비 신청자를 합쳐 $@$명 이상 $@$명 이하이다. 예비 신청자 $@$명도 빠짐없이 참석하며, 나머지는 모두 신청자이다. 신청자들만 연습할 때 한 줄에 $@$명씩 서는 방법과 한 줄에 $@$명씩 서는 방법에서 모두 빈자리가 없어야 한다. 실제 참석 인원으로 가능한 수를 모두 쓰고 설명하시오.",
  editions: [
    [22, 44, 4, 3, 4],
    [33, 54, 3, 2, 5],
    [37, 62, 7, 4, 6],
    [27, 53, 5, 3, 5],
  ],
  explain([a, b, guests, x, y]) {
    const lo = a - guests,
      hi = b - guests;
    const allowed = range(lo, hi).filter((n) => n % x === 0 && n % y === 0);
    const hit = allowed.map((n) => n + guests);
    return worked(
      `${list(hit)}명`,
      [
        `전체에 예비 신청자 ${m(guests)}명이 들어 있으므로 전체의 두 끝에서 그 수를 뺀다. 두 기준에 꼭 맞아도 되므로 신청자는 ${m(lo)}명 이상 ${m(hi)}명 이하이다.`,
        "한쪽 끝에서 예비 신청자 수를 뺐다.",
        "가능한 전체 인원 옆에 신청자 수를 짝지어도 된다.",
        "예비 신청자도 연습할 때 줄에 선다고 보았다.",
      ],
      [
        `신청자 수는 ${m(x)}의 배수이면서 ${m(y)}의 배수여야 한다. ${m(lo)}에서 ${m(hi)}까지 ${m(x)}의 배수를 쓰면 ${list(range(lo, hi).filter((n) => n % x === 0))}이고 이 중 ${m(y)}의 배수는 ${list(allowed)}이다.`,
        "두 배수 조건 중 한 가지를 적용했다.",
        "범위 안의 공배수를 작은 것부터 써도 된다.",
        "어느 한 수의 배수면 된다고 보았다.",
      ],
      [
        `빠짐없이 참석하는 예비 신청자 ${m(guests)}명을 각각 다시 더하면 전체 참석 인원은 ${list(hit)}명이다. 각 값은 모두 ${m(a)}명 이상 ${m(b)}명 이하이다.`,
        "신청자 수에 예비 신청자 수를 더했다.",
        "전체 후보에서 신청자 수를 빼고 두 종류로 줄을 세워 검산할 수 있다.",
        "신청자 수를 전체 참석 인원으로 적었다.",
      ],
    );
  },
  check([a, b, guests, x, y]) {
    const hit = range(a, b).filter(
      (n) => (n - guests) % x === 0 && (n - guests) % y === 0,
    );
    return [`${list(hit)}명`, [a - guests, b - guests], [x, y], guests];
  },
});

const transferAnswer = (lo: number, hi: number) =>
  `${m(lo)}개 이상 ${m(hi)}개 이하`;
const guaranteedTransfer = family({
  key: "guaranteed-transfer",
  lesson: 1,
  difficulty: "심화상",
  title: "실제 수를 모르고도 안전하게 옮기는 구슬",
  insight:
    "각 통의 가능한 가장 적은 양과 가장 많은 양을 써서 네 가지 보장 한계를 만든 뒤 교집합을 구한다.",
  prerequisites: [addition, correspondence],
  prompt:
    "빨간 통의 구슬이 $@$개 이상 $@$개 이하이고 파란 통은 $@$개 이상 $@$개 이하이다. 실제 개수를 확인할 수 없다. 빨간 통에서 파란 통으로 정한 수만큼 한 번 옮긴 뒤, 어느 경우든 빨간 통에는 $@$개 이상 $@$개 이하, 파란 통에는 $@$개 이상 $@$개 이하가 있게 하려고 한다. 옮길 수 있는 자연수 개수의 범위를 구하고 모든 경우에 안전한 이유를 설명하시오.",
  editions: [
    [25, 30, 8, 12, 18, 25, 14, 19],
    [34, 39, 10, 15, 25, 35, 16, 23],
    [30, 37, 6, 10, 21, 32, 13, 18],
    [38, 44, 11, 17, 28, 37, 15, 26],
  ],
  explain([a, b, c, d, p, q, r, s]) {
    const lo = Math.max(b - q, r - c),
      hi = Math.min(a - p, s - d);
    return worked(
      transferAnswer(lo, hi),
      [
        `빨간 통에서 똑같은 수를 빼므로 처음 가장 적은 ${m(a)}개가 옮긴 뒤에도 가장 적다. ${m(p)}개 이상 남기려면 ${m(a - p)}개 이하여야 한다. 처음 가장 많은 ${m(b)}개에서도 ${m(q)}개 이하로 줄이려면 ${m(b - q)}개 이상 옮겨야 한다.`,
        "빨간 통의 보장 한계 중 하나를 구했다.",
        "빨간 통의 양쪽 끝에서 직접 옮겨 확인할 수 있다.",
        "처음 중간값만 검사했다.",
      ],
      [
        `파란 통이 ${m(c)}개일 때도 ${m(r)}개 이상이 되려면 ${m(r - c)}개 이상 옮긴다. 파란 통이 ${m(d)}개일 때도 ${m(s)}개 이하라야 하므로 ${m(s - d)}개 이하여야 한다.`,
        "파란 통의 보장 한계 중 하나를 구했다.",
        "파란 통의 양쪽 끝에 옮긴 수를 더할 수 있다.",
        "파란 통에서도 옮긴 만큼 뺐다.",
      ],
      [
        `두 아래 기준 중 큰 값은 ${m(lo)}이고 두 위 기준 중 작은 값은 ${m(hi)}이다. ${m(lo)}개 이상 ${m(hi)}개 이하로 옮기면 두 통 모두 가장 적을 때와 가장 많을 때가 허용 범위에 들어 중간값도 모두 안전하다. 이 범위 밖에서는 적어도 한 통의 끝값에서 조건을 어긴다.`,
        "네 한계를 결합해 허용 범위의 한쪽 끝을 구했다.",
        "옮길 양마다 두 통의 네 끝값을 검사해도 된다.",
        "두 통 중 한 통만 안전하면 된다고 했다.",
      ],
    );
  },
  check([a, b, c, d, p, q, r, s]) {
    const hit = range(1, a).filter(
      (x) =>
        range(a, b).every((n) => p <= n - x && n - x <= q) &&
        range(c, d).every((n) => r <= n + x && n + x <= s),
    );
    requireCondition(hit.length > 1);
    return [
      transferAnswer(hit[0], hit.at(-1)!),
      [a, b],
      [c, d],
      [hit[0], hit.at(-1)!],
    ];
  },
});

const tripletReadings = family({
  key: "triplet-readings",
  lesson: 1,
  difficulty: "심화상",
  title: "가운데 기록으로 정리한 세 날의 관측",
  insight:
    "가운데 기록을 범위로 제한하고 양 끝 기록을 합과 거리 조건으로 짝지어 가능한 세 수를 모두 찾는다.",
  prerequisites: [addition, correspondence],
  prompt:
    "사흘 연속 관측한 온도는 자연수이며 첫날부터 날마다 높아졌다. 세 온도는 모두 $@$도 이상 $@$도 이하이고, 합은 $@$이다. 둘째 날의 온도는 첫날보다 적어도 $@$도 높고, 셋째 날보다는 적어도 $@$도 낮다. 가능한 세 온도를 첫날부터 순서대로 짝지어 모두 쓰고 설명하시오.",
  editions: [
    [11, 18, 42, 2, 3],
    [15, 22, 57, 3, 2],
    [21, 29, 74, 2, 4],
    [26, 35, 91, 3, 4],
  ],
  explain([a, b, total, leftGap, rightGap]) {
    const middle = range(a + leftGap, b - rightGap);
    const rows = middle.map((t) => {
      const sum = total - t;
      const low = Math.max(a, sum - b),
        high = Math.min(t - leftGap, sum - t - rightGap);
      return {
        t,
        sum,
        low,
        high,
        triples: range(low, high).map((x) => [x, t, sum - x]),
      };
    });
    const hits = rows.flatMap((r) => r.triples);
    return worked(
      pairs(hits),
      [
        `첫날이 아무리 낮아도 ${m(a)}도이므로 둘째 날은 ${m(`${a}+${leftGap}=${a + leftGap}`)}도 이상이다. 셋째 날이 아무리 높아도 ${m(b)}도이므로 둘째 날은 ${m(`${b}-${rightGap}=${b - rightGap}`)}도 이하이다. 따라서 둘째 날의 후보는 ${list(middle)}도이다.`,
        "둘째 날의 한쪽 경계를 찾았다.",
        "둘째 날이 두 끝과 떨어져야 하는 거리를 각각 표시할 수 있다.",
        "둘째 날이 전체 범위의 양 끝도 될 수 있다고 했다.",
      ],
      [
        `둘째 날의 값을 합에서 빼면 첫날과 셋째 날의 합이 남는다. 첫날은 ${m(a)}도 이상이고 둘째 날보다 ${m(leftGap)}도 이상 낮아야 한다. 셋째 날의 온도도 ${m(b)}도 이하이고 둘째 날보다 ${m(rightGap)}도 이상 높아야 한다. 셋째 날이 가질 수 있는 가장 높은 온도를 양 끝의 합에서 빼면 첫날의 또 다른 아래 기준을 얻는다. 가장 낮은 셋째 날 온도를 빼면 첫날의 또 다른 위 기준을 얻는다. ${rows.map(({ t, sum, low, high }) => `둘째 날이 ${m(t)}도이면 양 끝의 합은 ${m(sum)}이고, 두 날의 기준을 함께 적용한 첫날의 아래 기준은 ${m(low)}, 위 기준은 ${m(high)}이다${low > high ? ", 따라서 이 경우는 불가능하다" : ""}.`).join(" ")}`,
        "한 가운데 값에서 양 끝의 합과 온도 차를 적용했다.",
        "각 가운데 값마다 첫날과 셋째 날의 온도 짝을 모두 적어도 된다.",
        "양 끝의 합만 맞으면 된다고 했다.",
      ],
      [
        `가능한 첫날 온도를 빠짐없이 쓰고 양 끝의 합에서 첫날을 빼면 셋째 날이 정해진다. 둘째 날이 작은 경우부터 정리한 결과는 ${pairs(hits)}이다.`,
        "맞는 온도 짝 일부를 구했다.",
        "각 짝의 합과 두 온도 차를 검사해도 된다.",
        "날짜 순서를 바꾼 경우를 더 셌다.",
      ],
    );
  },
  check([a, b, total, l, r]) {
    const hits = range(a, b).flatMap((t) =>
      range(a, b).flatMap((x) =>
        range(a, b)
          .filter((y) => t - x >= l && y - t >= r && x + t + y === total)
          .map((y) => [x, t, y]),
      ),
    );
    requireCondition(hits.length > 0);
    return [pairs(hits), [a, b], [a, l, b, r], pairs(hits)];
  },
});
export const inclusiveFamilies = [
  calibrationStamps,
  twoExits,
  hiddenInclusiveLimits,
  commonCrates,
  guaranteedTransfer,
  tripletReadings,
];
