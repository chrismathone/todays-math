import {
  addition,
  ceiling,
  closedBounds,
  correspondence,
  family,
  floor,
  list,
  m,
  multiples,
  openBounds,
  range,
  requireCondition,
  worked,
} from "./shared";

const round = (n: number, unit: number) => Math.round(n / unit) * unit;
const largestRoundingError = family({
  key: "largest-rounding-error",
  lesson: 6,
  difficulty: "심화하",
  title: "백 단위 기록에서 가장 크게 벌어진 실제 수",
  insight:
    "반올림 방향과 어림 오차의 크기는 다르므로 각 기록을 어림값에 짝지어 차를 직접 비교한다.",
  prerequisites: [ceiling, floor, addition],
  prompt:
    "책갈피를 센 네 반의 실제 수는 가 $@$개, 나 $@$개, 다 $@$개, 라 $@$개이다. 반올림하여 각각 백의 자리까지 적는다. 어림값과 실제 수의 차가 가장 큰 반과, 그 반의 기록이 실제보다 얼마나 크거나 작은지 설명하시오.",
  editions: [
    [146, 232, 395, 418],
    [327, 451, 582, 619],
    [518, 644, 721, 853],
    [633, 718, 840, 925],
  ],
  explain([...values]) {
    const names = ["가", "나", "다", "라"];
    const rows = values.map((n, i) => ({
      name: names[i],
      n,
      estimate: round(n, 100),
      diff: round(n, 100) - n,
    }));
    const best = rows.reduce((l, r) =>
      Math.abs(l.diff) > Math.abs(r.diff) ? l : r,
    );
    const direction = best.diff > 0 ? "큼" : "작음";
    return worked(
      `${best.name} 반, 실제보다 ${m(Math.abs(best.diff))}개 ${direction}`,
      [
        `백의 자리까지 반올림할 때는 십의 자리 숫자가 ${m(5)} 이상이면 올리고 ${m(5)} 미만이면 버린다. 가, 나, 다, 라의 어림값은 차례로 ${list(rows.map(({ estimate }) => estimate))}개이다.`,
        "한 반 이상을 바르게 반올림했다.",
        "각 실제 수가 가까운 백 단위를 비교해도 된다.",
        "일의 자리 숫자를 보아 백 단위까지 반올림했다.",
      ],
      [
        `각 실제 수와 어림값에서 큰 수에서 작은 수를 빼면 차는 가, 나, 다, 라 순서로 ${list(rows.map(({ diff }) => Math.abs(diff)))}개이다. 올림된 경우와 버려진 경우에도 차의 크기는 같은 방법으로 비교한다.`,
        "각 반의 차를 일부 구했다.",
        "각 반의 실제 수에서 백 단위 눈금까지의 거리를 재어도 된다.",
        "어림값 자체의 대소를 차의 대소로 보았다.",
      ],
      [
        `가장 큰 차는 ${m(Math.abs(best.diff))}개이다. ${best.name} 반의 어림값 ${m(best.estimate)}개가 실제 수 ${m(best.n)}개보다 ${best.diff > 0 ? "크므로" : "작으므로"} 그만큼 ${best.diff > 0 ? "많게" : "적게"} 기록되었다.`,
        "반 또는 방향을 올바르게 정했다.",
        "그 반의 두 값을 다시 비교해 방향을 확인할 수 있다.",
        "차의 값은 맞지만 어느 값이 큰지 거꾸로 말했다.",
      ],
    );
  },
  check([...values]) {
    const names = ["가", "나", "다", "라"];
    const estimates = values.map(
      (n) =>
        range(0, 10)
          .map((i) => 100 * i)
          .sort((a, b) => Math.abs(a - n) - Math.abs(b - n) || b - a)[0],
    );
    const distances = values.map((n, i) => Math.abs(estimates[i] - n));
    const max = Math.max(...distances),
      i = distances.indexOf(max);
    requireCondition(distances.filter((n) => n === max).length === 1);
    return [
      `${names[i]} 반, 실제보다 ${m(max)}개 ${estimates[i] > values[i] ? "큼" : "작음"}`,
      estimates[0],
      max,
      [estimates[i], values[i]],
    ];
  },
});

const accurateTags = family({
  key: "accurate-tags",
  lesson: 6,
  difficulty: "심화하",
  title: "실제보다 작지 않으면서 차가 작은 운반 표찰",
  insight: "어림 방향과 허용 오차를 따로 적용하여 표찰 후보를 거른다.",
  prerequisites: [ceiling, floor, closedBounds],
  prompt:
    "네 자루의 실제 무게가 가 $@$그램, 나 $@$그램, 다 $@$그램, 라 $@$그램이다. 무게를 십의 자리까지 반올림한 수를 표찰에 쓴다. 표찰의 수가 실제보다 작지 않고 차가 $@$그램 이하인 자루만 고른다. 어떤 자루를 고르는지 쓰고 설명하시오.",
  editions: [
    [27, 35, 40, 52, 3],
    [58, 64, 75, 89, 2],
    [105, 117, 129, 132, 3],
    [147, 158, 165, 176, 4],
  ],
  explain([a, b, c, d, tol]) {
    const names = ["가", "나", "다", "라"],
      values = [a, b, c, d];
    const diffs = values.map((n) => round(n, 10) - n);
    const hits = names.filter((_, i) => 0 <= diffs[i] && diffs[i] <= tol);
    const answer = `${hits.join(", ")}, ${list(values.filter((_, i) => hits.includes(names[i])))}그램`;
    return worked(
      answer,
      [
        `십의 자리까지 반올림할 때 일의 자리가 ${m(5)} 이상이면 올리고 ${m(5)} 미만이면 버린다. 표찰의 수는 가, 나, 다, 라 순서로 ${list(values.map((n) => round(n, 10)))}그램이다.`,
        "한 표찰 이상을 바르게 적었다.",
        "각 무게를 가까운 십 단위에 대응시켜도 된다.",
        "일의 자리를 모두 올렸다.",
      ],
      [
        `${names.map((name, i) => `${name}의 표찰은 실제와 ${diffs[i] === 0 ? "같다" : `${m(Math.abs(diffs[i]))}그램 ${diffs[i] > 0 ? "차이로 크다" : "차이로 작다"}`}.`).join(" ")} 실제보다 작은 수를 쓴 자루는 차가 작아도 제외한다.`,
        "한 자루의 어림 방향이나 차를 확인했다.",
        "표찰과 실제 수를 각각 짝지어 대소를 먼저 가릴 수 있다.",
        "실제보다 작아도 차만 작으면 된다고 했다.",
      ],
      [
        `남은 자루에서 실제와의 차가 ${m(tol)}그램보다 크면 뺀다. 차가 ${m(tol)}그램과 같거나 영이면 이하 조건에 들어간다. 따라서 ${answer}인 자루가 남는다.`,
        "남은 자루에 차의 한도를 적용했다.",
        "두 조건을 자루마다 함께 점검한 표를 만들어도 된다.",
        "기준과 정확히 같은 차를 제외했다.",
      ],
    );
  },
  check([a, b, c, d, tol]) {
    const values = [a, b, c, d],
      names = ["가", "나", "다", "라"];
    const hits = values
      .map((n, i) => ({
        n,
        i,
        label: n + (n % 10 < 5 ? -(n % 10) : 10 - (n % 10)),
      }))
      .filter(({ n, label }) => n <= label && label <= n + tol);
    requireCondition(hits.length > 0 && hits.length < 4);
    return [
      `${hits.map(({ i }) => names[i]).join(", ")}, ${list(hits.map(({ n }) => n))}그램`,
      round(a, 10),
      Math.abs(round(a, 10) - a) || Math.abs(round(b, 10) - b),
      tol,
    ];
  },
});

const hundredsDigits = family({
  key: "hundreds-digits",
  lesson: 6,
  difficulty: "심화중",
  title: "숫자 카드로 복원한 백 단위 기록",
  insight:
    "반올림의 경계에서 백의 자리 후보를 찾고 숫자 카드의 배열을 실제 값의 범위로 걸러낸다.",
  prerequisites: [closedBounds, openBounds, "e4-1-1-7-c2"],
  prompt:
    "숫자 카드 $@$, $@$, $@$를 한 번씩 써서 세 자리 자연수를 만든다. 이 수를 반올림해 백의 자리까지 나타내면 $@$이고, 만든 수는 $@$ 초과 $@$ 미만이다. 가능한 수를 모두 쓰고 왜 다른 배열은 안 되는지 설명하시오.",
  editions: [
    [3, 5, 4, 400, 354, 540],
    [4, 6, 7, 500, 455, 476],
    [5, 6, 8, 600, 568, 690],
    [6, 8, 7, 700, 678, 790],
  ],
  explain([a, b, c, report, l, h]) {
    const cards = [a, b, c].sort((x, y) => x - y);
    const all = cards.flatMap((x) =>
      cards
        .filter((y) => x !== y)
        .map((y) => 100 * x + 10 * y + cards.find((z) => z !== x && z !== y)!),
    );
    const rounded = all.filter((n) => report - 50 <= n && n <= report + 49);
    const hits = rounded.filter((n) => l < n && n < h);
    return worked(
      list(hits),
      [
        `백의 자리까지 반올림할 때 십의 자리 숫자가 ${m(5)}이면 위쪽으로 올라간다. 어림값이 ${m(report)}가 되는 수는 ${m(report - 50)}부터 ${m(report + 49)}까지이다.`,
        "반올림 범위의 한 경계를 구했다.",
        "백 단위 양쪽의 중간 수를 찾아 확인해도 된다.",
        "위에서 오십 더한 수까지 같은 백 단위가 된다고 했다.",
      ],
      [
        `백의 자리 카드를 먼저 정하고 남은 두 카드를 십과 일의 자리에 놓으면 ${list(all)}을 만들 수 있다. 이 중 반올림 범위에 들어가는 수는 ${list(rounded)}이다.`,
        "카드 중복 없이 반올림 조건에 맞는 수를 일부 찾았다.",
        "반올림 범위에 올 수 있는 백의 자리부터 좁혀도 된다.",
        "같은 카드를 두 자리에서 사용했다.",
      ],
      [
        `마지막으로 ${m(l)} 초과 ${m(h)} 미만을 적용하므로 두 기준 자체를 뺀다. 두 범위에 모두 드는 수는 ${list(hits)}이다.`,
        "열린 범위를 적용했다.",
        "각 후보의 반올림 결과와 두 기준의 대소를 확인할 수 있다.",
        "반올림 결과가 맞다는 조건만 확인했다.",
      ],
    );
  },
  check([a, b, c, report, l, h]) {
    const digits = [a, b, c].sort().join("");
    const hits = range(l + 1, h - 1).filter(
      (n) =>
        String(n).split("").sort().join("") === digits &&
        round(n, 100) === report,
    );
    requireCondition(hits.length > 0);
    return [list(hits), [report - 50, report + 49], hits[0], [l, h]];
  },
});

const oppositeEstimates = family({
  key: "opposite-estimates",
  lesson: 6,
  difficulty: "심화중",
  title: "실제로는 가까운데 기록은 달라진 두 진열대",
  insight:
    "반올림 기록을 원래 범위로 돌린 다음 알려진 차를 다른 쪽 범위로 옮겨 공통 부분을 구한다.",
  prerequisites: [closedBounds, openBounds, addition],
  prompt:
    "가 진열대의 장수에 $@$장을 더하면 나 진열대의 장수이다. 각각 십의 자리까지 반올림한 기록은 가 $@$장, 나 $@$장이다. 가의 실제 장수는 어림값보다 작고, 나의 실제 장수는 어림값보다 크다. 가의 실제 장수로 가능한 수를 모두 쓰고 설명하시오.",
  editions: [
    [16, 40, 50],
    [17, 60, 70],
    [18, 80, 90],
    [19, 100, 110],
  ],
  explain([delta, a, b]) {
    const lo = Math.max(a - 5, b + 1 - delta),
      hi = Math.min(a - 1, b + 4 - delta);
    const hits = range(lo, hi);
    return worked(
      `${list(hits)}장`,
      [
        `가를 반올림하여 ${m(a)}가 되려면 ${m(a - 5)}장 이상 ${m(a + 4)}장 이하이고, 실제는 어림값보다 작다. 따라서 가는 ${m(a - 5)}장부터 ${m(a - 1)}장까지이다.`,
        "가의 반올림 범위나 방향 중 하나를 확인했다.",
        "가에서 가능한 일의 자리를 직접 적어도 된다.",
        "가의 실제 수에 어림값과 같은 경우를 넣었다.",
      ],
      [
        `나를 반올림하면 ${m(b)}이고 실제가 그보다 크므로 ${m(b + 1)}장부터 ${m(b + 4)}장까지이다. 여기에서 차인 ${m(delta)}장을 빼면 가는 ${m(b + 1 - delta)}장 이상 ${m(b + 4 - delta)}장 이하여야 한다.`,
        "나의 실제 장수 범위 또는 가로 옮긴 범위를 구했다.",
        "가의 각 후보에 정해진 차를 더해 나를 구해도 된다.",
        "나의 범위에서 차를 더했다.",
      ],
      [
        `두 범위를 동시에 만족하는 가의 실제 장수는 ${list(hits)}장이다. 여기에 차를 더하면 나의 장수는 차례로 ${list(hits.map((n) => n + delta))}장이며, 원래 어림값보다 크면서 모두 ${m(b)}로 반올림된다.`,
        "공통 범위 또는 일부 실제 장수를 맞게 구했다.",
        "가능한 각 수를 십의 자리까지 반올림해 검산할 수 있다.",
        "두 범위에 한 번이라도 들어가는 수를 골랐다.",
      ],
    );
  },
  check([delta, a, b]) {
    const hits = range(1, a - 1).filter(
      (n) => round(n, 10) === a && n + delta > b && round(n + delta, 10) === b,
    );
    requireCondition(hits.length > 0);
    return [`${list(hits)}장`, [a - 5, a - 1], [b + 1, b + 4], b];
  },
});

const saferSign = family({
  key: "safer-sign",
  lesson: 6,
  difficulty: "심화상",
  title: "어떤 실제 인원에서도 가장 안전한 안내 숫자",
  insight:
    "반올림 기록과 추가 구두 단서가 정하는 범위를 복원하고 후보별 가장 큰 오차를 비교한다.",
  prerequisites: [closedBounds, openBounds, addition, multiples],
  prompt:
    "축제의 실제 참석 인원을 반올림해 백의 자리까지 나타내니 $@$명이었다. 실제 인원은 $@$명 초과 $@$명 미만이다. 안내판에는 십 단위 자연수만 쓸 수 있다. 실제 인원이 무엇이든 생길 수 있는 가장 큰 차를 되도록 줄이려면 안내판에 몇 명이라고 써야 하는지, 그때의 가장 큰 차와 함께 설명하시오.",
  editions: [
    [300, 291, 327],
    [400, 351, 398],
    [500, 480, 545],
    [600, 600, 643],
  ],
  explain([report, a, b]) {
    const lo = Math.max(report - 50, a + 1),
      hi = Math.min(report + 49, b - 1);
    const middle = (lo + hi) / 2;
    const candidates = [
      10 * Math.floor(middle / 10),
      10 * Math.ceil(middle / 10),
    ].filter((n, i, all) => all.indexOf(n) === i);
    const rows = candidates.map((n) => ({
      n,
      l: Math.abs(n - lo),
      h: Math.abs(n - hi),
    }));
    const best = rows.reduce((l, r) =>
      Math.max(l.l, l.h) < Math.max(r.l, r.h) ? l : r,
    );
    const error = Math.max(best.l, best.h);
    return worked(
      `안내 ${m(best.n)}명, 가장 큰 차 ${m(error)}명`,
      [
        `백의 자리까지 반올림해 ${m(report)}가 되는 인원은 ${m(report - 50)}명부터 ${m(report + 49)}명까지이다. 열린 구두 기준에는 ${m(a + 1)}명부터 ${m(b - 1)}명까지가 들어간다. 공통 범위는 ${m(lo)}명부터 ${m(hi)}명까지이다.`,
        "한 범위 또는 공통 범위의 한끝을 구했다.",
        "반올림 경계와 구두 기준을 각각 직접 확인할 수 있다.",
        "어림값과 실제 인원이 항상 같다고 했다.",
      ],
      [
        `가장 큰 차는 실제 수가 범위의 두 끝 중 안내 숫자에서 더 먼 끝에 있을 때 생긴다. 두 끝의 가운데는 ${m(middle)}이므로 그 양쪽에서 가장 가까운 십 단위인 ${list(candidates)}를 비교한다. 이 후보들보다 바깥으로 가면 이미 더 멀리 있는 끝과의 차가 늘어난다.`,
        "두 끝과의 차 중 큰 것을 써야 함을 밝혔다.",
        "가능한 십 단위 안내 수의 양끝 오차를 표로 만들 수 있다.",
        "추정 숫자와 반올림 기록의 차만 비교했다.",
      ],
      [
        `${rows.map(({ n, l, h }) => `${m(n)}명이라고 쓸 때 두 끝과의 차는 ${m(l)}명과 ${m(h)}명이므로 큰 차가 ${m(Math.max(l, h))}명이다.`).join(" ")} 가장 큰 차가 가장 적어지는 안내 수는 ${m(best.n)}명이고, 그때의 차는 최대 ${m(error)}명이다.`,
        "후보 하나에서 가장 큰 차를 맞게 구했다.",
        "고른 후보의 양옆 십 단위에서도 가장 큰 차를 검산할 수 있다.",
        "두 끝 중 작은 차로 안내 수를 결정했다.",
      ],
    );
  },
  check([report, a, b]) {
    const actual = range(a + 1, b - 1).filter((n) => round(n, 100) === report);
    const rows = range(1, Math.ceil(b / 10) + 1)
      .map((n) => [
        n * 10,
        Math.max(...actual.map((c) => Math.abs(c - n * 10))),
      ])
      .sort((l, r) => l[1] - r[1]);
    requireCondition(actual.length > 1 && rows[0][1] < rows[1][1]);
    return [
      `안내 ${m(rows[0][0])}명, 가장 큰 차 ${m(rows[0][1])}명`,
      [actual[0], actual.at(-1)!],
      (actual[0] + actual.at(-1)!) / 2,
      rows[0][1],
    ];
  },
});

const matchedRounds = family({
  key: "matched-rounds",
  lesson: 6,
  difficulty: "심화상",
  title: "두 측정값의 반올림 표기가 같아지는 짝의 수",
  insight:
    "공통 어림값마다 실제 구간을 나누고 가의 측정값에 따라 나 후보의 하한을 달리하여 빠짐없이 센다.",
  prerequisites: [closedBounds, openBounds, addition, correspondence],
  prompt:
    "가 저울의 값은 $@$그램부터 $@$그램까지, 나 저울의 값은 $@$그램부터 $@$그램까지인 자연수이다. 각각 십의 자리까지 반올림한 표기는 서로 같지만, 실제로는 나가 가보다 적어도 $@$그램 더 무겁다. 가능한 (가, 나)의 짝이 모두 몇 가지인지 설명하시오.",
  editions: [
    [33, 47, 36, 51, 3],
    [48, 65, 51, 69, 4],
    [62, 79, 65, 82, 5],
    [83, 96, 84, 101, 2],
  ],
  explain([a, b, c, d, gap]) {
    const first = range(
      Math.max(round(a, 10), round(c, 10)) / 10,
      Math.min(round(b, 10), round(d, 10)) / 10,
    ).map((n) => n * 10);
    const tables = first.map((r) => {
      const lo = Math.max(a, r - 5),
        hi = Math.min(b, r + 4);
      const lowY = Math.max(c, r - 5),
        highY = Math.min(d, r + 4);
      const rows = range(lo, hi).map((x) => {
        const from = Math.max(lowY, x + gap);
        return { x, from, count: Math.max(0, highY - from + 1) };
      });
      return {
        r,
        lo,
        hi,
        lowY,
        highY,
        rows,
        subtotal: rows.reduce((sum, row) => sum + row.count, 0),
      };
    });
    const total = tables.reduce((sum, row) => sum + row.subtotal, 0);
    return worked(
      `${m(total)}가지`,
      [
        `각 값을 십의 자리까지 반올림하면 두 저울에 공통으로 나올 수 있는 기록은 ${list(first)}이다. 한 십 단위가 되려면 그 수에서 ${m(5)}를 뺀 값부터 ${m(4)}를 더한 값까지여야 한다. ${tables.map(({ r, lo, hi, lowY, highY }) => `표기가 ${m(r)}이면 실제 범위를 반영한 가는 ${m(lo)}부터 ${m(hi)}까지, 나는 ${m(lowY)}부터 ${m(highY)}까지이다.`).join(" ")}`,
        "공통 표기 또는 실제 범위를 일부 맞게 구했다.",
        "가능한 실제 수 옆에 반올림한 결과를 써서 분류할 수 있다.",
        "가와 나의 실제 범위가 모두 같다고 보았다.",
      ],
      [
        `나의 값은 가에 ${m(gap)}를 더한 수 이상이어야 한다. 따라서 나의 원래 아래 기준과 그 값을 비교하여 큰 수부터 위 기준까지 센다. ${tables.map(({ r, hi, lo, rows, highY, subtotal }) => `표기가 ${m(r)}일 때 가는 ${m(lo)}부터 ${m(hi)}까지이다. 나의 위 기준 ${m(highY)}를 이용해 가의 값이 작은 순서로 짝의 수를 세면 ${list(rows.map((v) => v.count))}가지여서 합이 ${m(subtotal)}가지이다.`).join(" ")}`,
        "한 공통 표기나 가의 값에서 가능한 짝을 세었다.",
        "각 가의 값마다 나를 하나씩 적고 기준보다 가벼운 것은 지울 수 있다.",
        "가와 나의 차의 크기만 확인하고 더 무거운 쪽을 바꾸었다.",
      ],
      [
        `공통 표기가 다른 경우에는 같은 짝이 두 번 세어지지 않는다. 각 경우의 짝 수 ${list(tables.map((v) => v.subtotal))}를 더하면 전체는 ${m(total)}가지이다.`,
        "표기별 가짓수를 더해야 함을 밝혔다.",
        "완성한 짝 목록을 통틀어 세어도 된다.",
        "서로 다른 표기의 가짓수를 곱했다.",
      ],
    );
  },
  check([a, b, c, d, gap]) {
    const hits = range(a, b).flatMap((x) =>
      range(c, d)
        .filter((y) => y - x >= gap && round(x, 10) === round(y, 10))
        .map((y) => [x, y]),
    );
    const reported = [...new Set(hits.map(([x]) => round(x, 10)))];
    requireCondition(hits.length > 0 && reported.length > 1);
    return [`${m(hits.length)}가지`, reported[0], gap, hits.length];
  },
});

export const roundingFamilies = [
  largestRoundingError,
  accurateTags,
  hundredsDigits,
  oppositeEstimates,
  saferSign,
  matchedRounds,
];
