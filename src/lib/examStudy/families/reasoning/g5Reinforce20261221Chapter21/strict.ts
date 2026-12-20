import {
  addition,
  closedBounds,
  correspondence,
  division,
  family,
  list,
  m,
  pairs,
  place,
  range,
  requireCondition,
  worked,
} from "./shared";

const decimalEdge = family({
  key: "decimal-edge",
  lesson: 2,
  difficulty: "심화하",
  title: "소수 경계 사이에 있는 정수 눈금",
  insight: "소수 경계 바로 안쪽의 자연수를 찾고 기준과 같은 자연수는 제외한다.",
  prerequisites: ["e4-2-3-2-c1", closedBounds],
  prompt:
    "온도계에 자연수 눈금만 표시한다. $@.@$도 초과 $@.@$도 미만에 드는 눈금을 초록색으로 칠한다. 초록색 눈금을 모두 쓰고 양 끝의 바로 바깥 자연수가 칠해지지 않는 이유를 설명하시오.",
  editions: [
    [8, 0, 14, 3],
    [11, 4, 17, 0],
    [14, 1, 20, 6],
    [19, 0, 24, 0],
  ],
  explain([a, t, b, u]) {
    const hits = range(a + 1, u === 0 ? b - 1 : b);
    const end = hits.at(-1)!;
    return worked(
      `${list(hits)}도`,
      [
        `초과는 기준과 같아도 안 된다. ${m(a)}도는 ${m(`${a}.${t}`)}도보다 크지 않고 그 다음 자연수 ${m(a + 1)}도부터 기준을 넘는다.`,
        "작은 자연수 경계를 찾았다.",
        "정수 온도를 낮은 것부터 소수 기준과 비교해도 된다.",
        "작은 쪽에서 기준과 같은 수를 칠했다.",
      ],
      [
        `미만은 기준과 같은 값을 넣지 않는다. ${m(end)}도는 ${m(`${b}.${u}`)}도보다 작지만 ${m(end + 1)}도부터는 기준보다 작지 않다.`,
        "큰 자연수 경계를 찾았다.",
        "큰 정수 눈금부터 위쪽 기준과 비교해도 된다.",
        "위쪽 기준을 넘는 눈금을 넣었다.",
      ],
      [
        `따라서 양쪽 기준 사이의 자연수 눈금인 ${list(hits)}도만 칠한다. 중간에는 같은 범위에 속하는 모든 정수 눈금이 들어간다.`,
        "범위에 들어가는 눈금을 일부 적었다.",
        "첫 눈금부터 끝 눈금까지 하나씩 나열할 수 있다.",
        "눈금에 없는 소수도 적었다.",
      ],
    );
  },
  check([a, t, b, u]) {
    const hits = range(a, b + 1).filter(
      (n) => n * 10 > a * 10 + t && n * 10 < b * 10 + u,
    );
    return [`${list(hits)}도`, a + 1, hits.at(-1)!, hits[0]];
  },
});

const adjustmentAnswer = (out: number, inc: number) =>
  `꺼낼 때 ${m(out)}개, 넣을 때 ${m(inc)}개`;
const escapeAdjustments = family({
  key: "escape-adjustments",
  lesson: 2,
  difficulty: "심화하",
  title: "경보가 처음 울리는 두 방향의 변화",
  insight:
    "먼저 초과와 미만이 실제로 시작되는 자연수를 구한 뒤 현재 수에서 각각 이동한 거리를 잰다.",
  prerequisites: [addition, closedBounds],
  prompt:
    "받침대에 나무토막이 $@$개 있다. $@$개 미만이면 가벼움 경보가 울리고, $@$개 초과이면 무거움 경보가 울린다. 처음 상태에서 한 방향으로만 바꾸어 경보를 울리려면, 가벼움 경보에는 적어도 몇 개를 꺼내고 무거움 경보에는 적어도 몇 개를 넣어야 하는지 설명하시오.",
  editions: [
    [19, 15, 23],
    [24, 18, 28],
    [30, 25, 37],
    [36, 28, 42],
  ],
  explain([n, a, b]) {
    return worked(
      adjustmentAnswer(n - a + 1, b - n + 1),
      [
        `가벼움 경보는 ${m(a)}개에서 아직 울리지 않는다. 미만이므로 처음 울리는 수는 바로 아래인 ${m(a - 1)}개이다.`,
        "미만에서 기준을 제외했다.",
        "현재 수부터 하나씩 꺼내며 경계에 닿는 때를 적을 수 있다.",
        "기준과 같은 수에서 경보가 울린다고 했다.",
      ],
      [
        `무거움 경보도 ${m(b)}개에서는 울리지 않는다. 초과이므로 하나 더 많은 ${m(b + 1)}개에서 처음 울린다.`,
        "초과에서 기준을 제외했다.",
        "현재 수부터 하나씩 넣으며 확인할 수 있다.",
        "초과를 이상으로 해석했다.",
      ],
      [
        `처음은 ${m(n)}개이다. ${m(a - 1)}개로 줄이려면 ${m(`${n}-${a - 1}=${n - a + 1}`)}개를 꺼내고, ${m(b + 1)}개로 늘리려면 ${m(`${b + 1}-${n}=${b - n + 1}`)}개를 넣어야 한다. 그보다 하나 덜 바꾸면 경계에만 닿으므로 경보가 울리지 않는다.`,
        "한 방향에서 필요한 변화량을 계산했다.",
        "뺀 뒤나 더한 뒤의 실제 개수와 바로 앞 개수를 비교할 수 있다.",
        "현재 값과 기준 값의 차만 썼다.",
      ],
    );
  },
  check([n, a, b]) {
    const out = range(0, n).find((x) => n - x < a)!;
    const inc = range(0, b + 1).find((x) => n + x > b)!;
    return [adjustmentAnswer(out, inc), a - 1, b + 1, n];
  },
});

const openFactorPairs = family({
  key: "open-factor-pairs",
  lesson: 2,
  difficulty: "심화중",
  title: "둘레 기준을 지나야 놓을 수 있는 화분 줄",
  insight:
    "전체의 약수로 줄 수를 제한하고 두 열린 경계 안에 드는 약수와 그 몫을 찾는다.",
  prerequisites: [closedBounds, "e5-1-2-1-c1", division],
  prompt:
    "화분 $@$개를 같은 개수씩 여러 줄에 놓되 남기지 않는다. 줄 수는 $@$줄 초과 $@$줄 미만이어야 한다. 가능한 (줄 수, 한 줄의 화분 수)의 짝을 줄 수가 작은 것부터 모두 쓰고, 양 끝 수가 어떻게 처리되는지 설명하시오.",
  editions: [
    [48, 3, 10],
    [60, 4, 12],
    [72, 6, 13],
    [84, 4, 14],
  ],
  explain([total, a, b]) {
    const candidates = range(a + 1, b - 1);
    const hits = candidates
      .filter((n) => total % n === 0)
      .map((n) => [n, total / n]);
    return worked(
      pairs(hits),
      [
        `줄 수 ${m(a)}와 ${m(b)}는 초과와 미만의 기준이므로 들어가지 않는다. 따라서 줄 수의 후보는 ${list(candidates)}이다.`,
        "기준을 한쪽이라도 바르게 제외했다.",
        "수직선 없이 양쪽 기준 바로 안의 자연수를 적을 수 있다.",
        "나누어떨어지면 경계도 된다고 했다.",
      ],
      [
        `화분을 남기지 않으려면 줄 수는 ${m(total)}의 약수여야 한다. 후보 순서대로 나누었을 때 나머지는 ${list(candidates.map((n) => total % n))}이다.`,
        "남김없음이 나머지 영이라는 점을 밝혔다.",
        "곱이 전체 화분 수가 되는 자연수 쌍을 찾아도 된다.",
        "나머지가 있는 경우도 골랐다.",
      ],
      [
        `나머지가 영인 줄 수에서만 몫이 한 줄의 화분 수가 된다. ${hits.map(([x, y]) => `${m(`${x}\\\\times${y}=${total}`)}`).join(", ")}이므로 가능한 짝은 ${pairs(hits)}이다.`,
        "가능한 짝을 일부 구했다.",
        "각 짝의 곱을 전체 수와 비교해 검산할 수 있다.",
        "줄 수와 한 줄의 화분 수를 서로 바꾸었다.",
      ],
    );
  },
  check([total, a, b]) {
    const hits = range(1, total).flatMap((x) =>
      range(1, total)
        .filter((y) => x * y === total && a < x && x < b)
        .map((y) => [x, y]),
    );
    return [pairs(hits), [a, b], total, pairs(hits)];
  },
});

const equalPassCounts = family({
  key: "equal-pass-counts",
  lesson: 2,
  difficulty: "심화중",
  title: "서로 다른 두 명단이 같은 수로 접수되는 기준",
  insight:
    "한 명단에서 정해진 장수를 세고 다른 명단에서 경계에 맞는 짝을 찾아 기준의 범위를 복원한다.",
  prerequisites: [closedBounds, place],
  prompt:
    "가 작업의 신청량은 $@$, $@$, $@$, $@$이고 기준 $@$ 초과인 신청만 받는다. 나 작업의 신청량은 $@$, $@$, $@$, $@$이고 새 자연수 기준 미만인 신청만 받는다. 두 작업에서 받는 신청 장수가 같게 하는 나의 기준을 모두 쓰고 설명하시오.",
  editions: [
    [9, 12, 15, 18, 12, 5, 8, 11, 16],
    [11, 14, 17, 20, 11, 7, 9, 14, 19],
    [18, 20, 25, 27, 25, 12, 16, 21, 26],
    [21, 23, 29, 32, 23, 17, 22, 28, 29],
  ],
  explain([a, b, c, d, gate, e, f, g, h]) {
    const left = [a, b, c, d].filter((n) => n > gate);
    const right = [e, f, g, h];
    const lower = right[left.length - 1] + 1,
      upper = right[left.length];
    return worked(
      list(range(lower, upper)),
      [
        `가에서는 기준 ${m(gate)}과 같은 신청량을 받지 않는다. 이 값을 초과하는 신청량은 ${list(left)}이므로 ${m(left.length)}장을 받는다.`,
        "가의 기준과 같은 값을 제외했다.",
        "가의 네 신청을 하나씩 분류해도 된다.",
        "가에서 이상으로 해석했다.",
      ],
      [
        `나에서도 ${m(left.length)}장을 받으려면 작은 것부터 그 장수만큼 받아야 한다. 그중 마지막인 ${m(lower - 1)}는 기준 미만이어야 하므로 기준은 ${m(lower)} 이상이다.`,
        "나의 접수된 마지막 신청량을 결정했다.",
        "작은 신청부터 가와 같은 장수만큼 표시해도 된다.",
        "접수할 마지막 신청량과 기준을 같게 했다.",
      ],
      [
        `그 다음 신청량 ${m(upper)}는 받으면 안 된다. 미만으로 받으므로 기준이 ${m(upper)}와 같을 때까지 그 신청을 받지 않는다. 그래서 가능한 기준은 ${list(range(lower, upper))}이다.`,
        "나의 위쪽 기준 또는 최종 목록을 구했다.",
        "기준마다 실제로 받는 장수를 세어 확인할 수 있다.",
        "다음 신청을 추가로 받는 기준도 포함했다.",
      ],
    );
  },
  check([a, b, c, d, gate, e, f, g, h]) {
    const count = [a, b, c, d].filter((n) => n > gate).length;
    const hit = range(1, h + 1).filter(
      (x) => [e, f, g, h].filter((n) => n < x).length === count,
    );
    return [list(hit), count, hit[0], hit.at(-1)!];
  },
});

const spacingAnswer = (gap: number, hits: number[][]) =>
  `최대 ${m(gap)}칸, ${pairs(hits)}`;
const largestDrillSpacing = family({
  key: "largest-drill-spacing",
  lesson: 2,
  difficulty: "심화상",
  title: "세 번의 검사를 가장 멀리 띄우는 간격",
  insight:
    "첫째와 셋째의 열린 끝으로 간격 후보를 줄이고, 가운데 검사가 들어갈 별도 범위로 최대 간격을 찾는다.",
  prerequisites: [closedBounds, division, correspondence],
  prompt:
    "일렬로 늘어선 자연수 번호 칸에서 같은 간격으로 칸을 세 번 검사한다. 첫 검사 번호는 $@$ 초과 $@$ 미만, 둘째는 $@$ 초과 $@$ 미만, 셋째는 $@$ 초과 $@$ 미만이다. 번호가 커지는 쪽으로 검사할 때 가능한 가장 큰 간격과 그때의 (첫째, 둘째, 셋째) 번호를 모두 쓰고 설명하시오.",
  editions: [
    [10, 16, 18, 22, 24, 32],
    [20, 26, 24, 29, 31, 39],
    [30, 35, 36, 40, 43, 55],
    [40, 48, 46, 50, 52, 61],
  ],
  explain([a, b, c, d, e, f]) {
    const max = Math.floor((f - a - 2) / 2);
    const trials = range(1, max)
      .reverse()
      .map((g) => {
        const lo = Math.max(a + 1, c + 1 - g, e + 1 - 2 * g);
        const hi = Math.min(b - 1, d - 1 - g, f - 1 - 2 * g);
        return {
          g,
          lo,
          hi,
          hits: range(lo, hi).map((x) => [x, x + g, x + 2 * g]),
        };
      });
    const best = trials.find((p) => p.hits.length)!;
    return worked(
      spacingAnswer(best.g, best.hits),
      [
        `열린 경계를 빼면 첫 번호는 적어도 ${m(a + 1)}, 셋째 번호는 많아도 ${m(f - 1)}이다. 두 간격의 합은 최대 ${m(f - a - 2)}칸이므로 한 간격은 ${m(max)}칸을 넘을 수 없다.`,
        "가능한 끝 번호 중 하나를 구했다.",
        "첫째와 셋째 사이의 칸 수를 세어 반으로 나눌 수 있다.",
        "열린 경계까지 간격에 포함했다.",
      ],
      [
        `둘째 번호에서 간격을 한 번, 셋째 번호에서 두 번 빼면 첫째 번호가 된다. 이 두 범위와 첫째 번호의 범위를 함께 적용한다. ${trials
          .slice(0, max - best.g + 1)
          .map(
            ({ g, lo, hi }) =>
              `간격 ${m(g)}칸에서는 첫 번호가 ${m(lo)} 이상 ${m(hi)} 이하여야 한다`,
          )
          .join(
            ". ",
          )}. 아래 기준이 위 기준보다 큰 경우에는 가능한 첫 번호가 없다.`,
        "후보 간격 하나에서 세 범위를 첫 번호에 맞추었다.",
        "간격마다 가능한 첫 번호에 한 칸 간격과 두 칸 간격을 더해 비교해도 된다.",
        "처음과 끝만 맞으면 된다고 생각했다.",
      ],
      [
        `이 조건을 처음 만족하는 가장 큰 간격은 ${m(best.g)}칸이다. 가능한 첫 번호마다 그 간격을 한 번씩 더하면 ${pairs(best.hits)}을 얻으며, 앞에서 제외한 더 큰 간격은 어떤 첫 번호에서도 맞지 않는다.`,
        "최대 간격 또는 그때의 번호를 구했다.",
        "각 짝의 연속 두 차와 세 범위를 직접 확인할 수 있다.",
        "가능한 더 큰 간격을 검사하지 않았다.",
      ],
    );
  },
  check([a, b, c, d, e, f]) {
    const hits = range(a + 1, b - 1).flatMap((x) =>
      range(c + 1, d - 1).flatMap((y) =>
        range(e + 1, f - 1)
          .filter((z) => y > x && z - y === y - x)
          .map((z) => [x, y, z]),
      ),
    );
    const best = Math.max(...hits.map(([x, y]) => y - x));
    requireCondition(hits.length > 0);
    return [
      spacingAnswer(
        best,
        hits.filter(([x, y]) => y - x === best),
      ),
      [a + 1, f - 1],
      best,
      best,
    ];
  },
});

const strictRouteOrder = family({
  key: "strict-route-order",
  lesson: 2,
  difficulty: "심화상",
  title: "눈금 경보를 피하는 작업 순서",
  insight:
    "전체 변화는 같아도 처음과 둘째 기록이 달라지므로 단계별로 가지를 줄인다.",
  prerequisites: [closedBounds, addition, correspondence],
  prompt:
    "실험 상자의 처음 표시가 $@$이다. 가 작업은 표시를 $@$만큼 높이고, 나 작업은 $@$만큼 낮추고, 다 작업은 $@$만큼 높인다. 세 작업을 한 번씩 한다. 매 작업 직후 표시가 항상 $@$ 초과 $@$ 미만이어야 한다. 가능한 작업 순서를 모두 쓰고 이유를 설명하시오.",
  editions: [
    [20, 5, 7, 3, 13, 26],
    [25, 6, 8, 5, 16, 32],
    [30, 8, 9, 6, 23, 46],
    [34, 9, 12, 7, 29, 44],
  ],
  explain([start, up, down, again, a, b]) {
    const jobs = [
      { name: "가", delta: up },
      { name: "나", delta: -down },
      { name: "다", delta: again },
    ];
    const finish = start + up - down + again;
    const visited = jobs.map((j) => ({ j, at: start + j.delta }));
    const rows = visited
      .filter(({ at }) => a < at && at < b)
      .flatMap(({ j, at }) =>
        jobs
          .filter((k) => k !== j)
          .map((k) => ({
            first: j.name,
            second: k.name,
            third: jobs.find((l) => l !== j && l !== k)!.name,
            at: at + k.delta,
          })),
      );
    const hits = rows
      .filter(({ at }) => a < at && at < b)
      .map(({ first, second, third }) => [first, second, third].join(" → "));
    return worked(
      hits.join(", "),
      [
        `모두 마친 표시 ${m(`${start}+${up}-${down}+${again}=${finish}`)}은 순서와 관계없고 범위 안이다. ${visited.map(({ j, at }) => `${j.name}로 시작하면 표시는 ${m(at)}이므로 범위 ${a < at && at < b ? "안" : "밖"}이다.`).join(" ")}`,
        "처음에 가능한 작업을 일부 가려냈다.",
        "각 작업의 변화량을 처음 표시에 하나씩 적용해도 된다.",
        "마지막 표시만 맞으면 된다고 했다.",
      ],
      [
        `첫 작업에서 범위를 지킨 경우에 남은 두 작업을 각각 이어서 검사한다. ${rows.map(({ first, second, at }) => `${first} 다음 ${second}에서는 ${m(at)}이므로 범위 ${a < at && at < b ? "안이다" : "밖이다"}.`).join(" ")}`,
        "둘째 작업 직후 표시를 일부 확인했다.",
        "모든 순서에 대해 중간 표시를 표로 적어도 된다.",
        "기준과 같은 표시를 통과시켰다.",
      ],
      [
        `첫 두 작업의 표시가 모두 범위에 들면 남은 작업은 하나로 정해진다. 끝의 표시도 ${m(finish)}로 조건을 만족하므로 가능한 순서는 ${hits.join(", ")}이다.`,
        "가능한 순서를 일부 찾았다.",
        "가능한 순서마다 세 차례의 표시를 검산할 수 있다.",
        "같은 작업을 두 번 넣었다.",
      ],
    );
  },
  check([start, up, down, again, a, b]) {
    const ds = [up, -down, again],
      names = ["가", "나", "다"];
    const perms = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ];
    const trails = perms.map((p) =>
      p.map(
        (_, i) => start + p.slice(0, i + 1).reduce((sum, j) => sum + ds[j], 0),
      ),
    );
    const hits = perms
      .filter((_, i) => trails[i].every((n) => a < n && n < b))
      .map((p) => p.map((i) => names[i]).join(" → "));
    requireCondition(hits.length > 0);
    return [hits.join(", "), `=${trails[0][2]}$`, trails[0][1], trails[0][2]];
  },
});

export const strictFamilies = [
  decimalEdge,
  escapeAdjustments,
  openFactorPairs,
  equalPassCounts,
  largestDrillSpacing,
  strictRouteOrder,
];
