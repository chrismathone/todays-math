import {
  add,
  div,
  family,
  g,
  kg,
  list,
  mark,
  mul,
  n,
  only,
  p,
  range,
  sub,
  ton,
  weight,
} from "./shared";

export const weightUnitFamilies = [
  family({
    key: "scale-hides-the-grams",
    lesson: 5,
    difficulty: "심화하",
    title: "저울 화면은 같은데 무게가 다른 둘",
    insight:
      "킬로그램 부분이 같아 보이는 두 물건을 가려내고 실제 무게를 비교할 때는 화면에서 빠진 그램까지 사용한다.",
    prerequisites: [p.subtract],
    prompt: String.raw`저울은 물건의 무게에서 꽉 찬 킬로그램 수만 표시하고 남은 그램은 화면에 표시하지 않습니다. 가 물건은 $@\,\mathrm{g}$, 나 물건은 $@\,\mathrm{kg}\ @\,\mathrm{g}$, 다 물건은 $@\,\mathrm{g}$입니다. 같은 숫자가 표시되는 두 물건을 찾아 그중 어느 것이 얼마나 더 무거운지 구하세요.`,
    editions: [
      [1410, 1, 720, 2100],
      [1900, 2, 420, 2590],
      [2870, 2, 780, 3110],
      [3220, 4, 150, 3710],
    ] as const,
    answer: ([pair, heavy, gap]: [string, string, number]) =>
      `같은 표시 ${pair}, ${heavy}가 ${g(gap)} 더 무거움`,
    explain([a, b, c, d]) {
      const names = ["가", "나", "다"],
        totals = [a, b * 1000 + c, d];
      const kilos = totals.map((v) => Math.floor(v / 1000));
      const [i, j] = only(
        [
          [0, 1],
          [0, 2],
          [1, 2],
        ].filter(([x, y]) => kilos[x] === kilos[y]),
      );
      const heavy = totals[i] > totals[j] ? i : j;
      const gap = Math.abs(totals[i] - totals[j]);
      return [
        [`${names[i]}와 ${names[j]}`, names[heavy], gap],
        mark(
          `${kg(1)}은 ${g(1000)}이다. 가, 나, 다를 같은 단위로 바꾸면 차례로 ${list(totals)}그램이다.`,
          "세 무게 중 단위가 다른 나의 무게를 그램으로 바꾼다.",
          "세 무게를 모두 킬로그램과 그램으로 나타낸다.",
          "나의 킬로그램 부분을 그램 부분에 그대로 더한다.",
        ),
        mark(
          `천 그램씩 묶었을 때 꽉 찬 묶음의 수만 쓰면 화면에는 차례로 ${list(kilos)}가 뜬다. ${names[i]}와 ${names[j]}의 화면만 같다.`,
          "한 물건의 화면에 뜨는 수를 바르게 찾는다.",
          "세 무게에서 천 그램씩 몇 번을 뺄 수 있는지 정리한다.",
          "남은 그램을 반올림하여 화면을 고친다.",
        ),
        mark(
          `화면이 같은 두 물건을 실제 그램으로 비교한다. ${names[heavy]}가 더 무겁고 차는 ${sub(Math.max(totals[i], totals[j]), Math.min(totals[i], totals[j]))}그램이다.`,
          "같은 표시의 두 물건 중 더 무거운 쪽을 바르게 고른다.",
          "같은 킬로그램 부분은 빼고 남은 그램끼리 비교한다.",
          "표시가 같아 두 물건의 무게도 같다고 생각한다.",
        ),
      ];
    },
    solve([a, b, c, d]) {
      const vals = [a, 1000 * b + c, d],
        names = ["가", "나", "다"];
      const groups = range(0, Math.max(...vals))
        .filter((x) => x % 1000 === 0)
        .map((x) =>
          vals
            .map((v, i) => (v >= x && v < x + 1000 ? i : -1))
            .filter((i) => i >= 0),
        );
      const [i, j] = only(groups.filter((group) => group.length === 2));
      const heavy = vals[i] > vals[j] ? i : j,
        light = heavy === i ? j : i;
      return [
        [`${names[i]}와 ${names[j]}`, names[heavy], vals[heavy] - vals[light]],
        [
          [list(vals)],
          [list(vals.map((v) => Math.floor(v / 1000)))],
          [sub(vals[heavy], vals[light])],
        ],
      ];
    },
  }),
  family({
    key: "complete-the-tonne",
    lesson: 5,
    difficulty: "심화하",
    title: "톤으로 적는 첫 목표에 닿는 묶음 수",
    insight:
      "목표인 톤을 킬로그램 기준으로 바꾸고, 묶음 하나를 덜 실었을 때에는 아직 목표에 닿지 않음을 확인한다.",
    prerequisites: [p.multiply, p.inverse],
    prompt: String.raw`창고에서 짐을 $@\,\mathrm{t}$ 이상 보내면 한 대를 출발시킵니다. 처음에 출발할 차에는 $@\,\mathrm{kg}$이 실려 있습니다. 나머지는 $@\,\mathrm{kg}$짜리 묶음으로만 실을 수 있습니다. 묶음을 한 개씩 더 실을 때 차를 출발시키려면 최소 몇 개가 필요한지와 그때 실린 짐의 무게를 킬로그램으로 구하세요.`,
    editions: [
      [1, 430, 200],
      [2, 1140, 240],
      [2, 1240, 160],
      [3, 1710, 230],
    ] as const,
    answer: ([count, total]: [number, number]) => `${n(count)}개, ${kg(total)}`,
    explain([threshold, start, parcel]) {
      const target = 1000 * threshold,
        short = target - start,
        count = Math.ceil(short / parcel);
      return [
        [count, start + parcel * count],
        mark(
          `${ton(1)}은 ${kg(1000)}이다. 목표인 ${ton(threshold)}을 바꾸면 ${mul(threshold, 1000)}킬로그램이다.`,
          "한 톤을 천 킬로그램으로 바꾼다.",
          "목표 톤 수만큼 천 킬로그램 묶음을 더한다.",
          "톤과 킬로그램을 같다고 보고 수만 비교한다.",
        ),
        mark(
          `처음 실린 양을 빼면 적어도 ${sub(target, start)}킬로그램을 더 실어야 한다. ${n(count - 1)}개는 ${mul(count - 1, parcel)}킬로그램이므로 아직 부족하다.`,
          "목표까지 부족한 양을 구한다.",
          "처음 값에서 묶음 한 개의 무게씩 늘려 목표 직전까지 센다.",
          "이미 실린 양을 무시하고 묶음 수를 센다.",
        ),
        mark(
          `묶음을 한 개 더 써서 ${n(count)}개로 만들면 추가량은 ${mul(count, parcel)}킬로그램이다. 처음 무게에 더한 ${add(start, count * parcel)}킬로그램이 목표에 처음 닿거나 넘는다.`,
          "목표에 닿는 가장 작은 묶음 수를 구한다.",
          "목표 이상의 처음 합계를 찾고 바로 앞의 합계가 부족함을 확인한다.",
          "정확히 목표와 같아야만 출발할 수 있다고 해석한다.",
        ),
      ];
    },
    solve([threshold, start, parcel]) {
      const target = 1000 * threshold;
      const count = only(
        range(1, target).filter(
          (x) =>
            start + x * parcel >= target && start + (x - 1) * parcel < target,
        ),
      );
      return [
        [count, start + count * parcel],
        [
          [mul(threshold, 1000)],
          [sub(target, start), mul(count - 1, parcel)],
          [add(start, count * parcel)],
        ],
      ];
    },
  }),
  family({
    key: "unit-card-for-two-powders",
    lesson: 5,
    difficulty: "심화중",
    title: "무게 기호가 떨어진 두 재료 통",
    insight:
      "그램 기호와 킬로그램 기호를 한 번씩 쓰는 두 배치를 만들고, 혼합 단위로 주어진 실제 계량 결과에 맞는 배치를 고른다.",
    prerequisites: [p.add, p.subtract],
    prompt: String.raw`가와 나 재료의 무게표에 수 $@$와 $@$만 각각 남았습니다. 두 무게표 중 하나에는 $\mathrm{kg}$, 다른 하나에는 $\mathrm{g}$가 적혀 있었습니다. 두 재료를 합해서 달아 보니 $@\,\mathrm{kg}\ @\,\mathrm{g}$보다 무겁고 $@\,\mathrm{kg}$보다 가벼웠습니다. 가와 나의 무게를 단위 기호를 붙여 차례로 쓰세요.`,
    editions: [
      [2, 6, 1, 900, 3],
      [3, 5, 4, 900, 6],
      [4, 7, 4, 4, 5],
      [6, 8, 8, 5, 9],
    ] as const,
    answer: ([a, b]: [number, number]) => `가 ${weight(a)}, 나 ${weight(b)}`,
    explain([a, b, w, r, u]) {
      const low = w * 1000 + r,
        high = u * 1000,
        first = 1000 * a + b,
        second = a + 1000 * b;
      const useFirst = first > low && first < high;
      return [
        [useFirst ? a * 1000 : a, useFirst ? b : b * 1000],
        mark(
          `${kg(1)}은 ${g(1000)}이므로 전체는 ${add(w * 1000, r)}그램보다 무겁고 ${mul(u, 1000)}그램보다 가볍다. 두 경계의 값은 해당하지 않는다.`,
          "아래 또는 위의 경계를 그램으로 바꾼다.",
          "두 경계와 두 배치의 무게를 모두 킬로그램과 그램으로 비교한다.",
          "범위의 두 끝도 허용된다고 본다.",
        ),
        mark(
          `가에 킬로그램을 붙이면 전체는 ${add(a * 1000, b)}그램이고, 나에 킬로그램을 붙이면 전체는 ${add(a, b * 1000)}그램이다. 킬로그램 기호는 한 장에만 붙으므로 이 두 배치뿐이다.`,
          "단위 기호를 한 번씩 써 합을 한 가지 구한다.",
          "두 기호를 자리를 바꾸어 써서 각각 킬로그램과 그램의 합으로 읽는다.",
          "두 무게표에 같은 단위 기호를 붙인다.",
        ),
        mark(
          `두 합 중 ${g(useFirst ? first : second)}만 정해진 두 경계 사이에 있다. 따라서 ${useFirst ? "가" : "나"}에는 킬로그램 기호를 붙이고 다른 표에는 그램 기호를 붙인다.`,
          "조건을 만족하는 합을 찾는다.",
          "범위를 벗어나는 배치를 버리고 나머지 배치를 원래 단위 기호로 적는다.",
          "적힌 수가 더 큰 재료에 반드시 킬로그램을 붙인다.",
        ),
      ];
    },
    solve([a, b, w, r, u]) {
      const low = w * 1000 + r,
        high = u * 1000;
      const [x, y] = only(
        [
          [a * 1000, b],
          [a, b * 1000],
        ].filter(([x, y]) => x + y > low && x + y < high),
      );
      return [
        [x, y],
        [
          [add(w * 1000, r), mul(u, 1000)],
          [add(1000 * a, b), add(a, 1000 * b)],
          [g(x + y)],
        ],
      ];
    },
  }),
  family({
    key: "shared-tray-two-loads",
    lesson: 5,
    difficulty: "심화중",
    title: "받침 위 봉지의 무게와 받침의 무게",
    insight:
      "받침이 공통인 두 무게를 한 단위로 맞춰 받침을 지우고, 봉지 수가 늘어난 만큼을 나눈 후 받침을 복원한다.",
    prerequisites: [p.sameWeight, p.share, p.subtract],
    prompt: String.raw`무게가 같은 재료 봉지 $@$개를 받침에 놓고 달았더니 $@\,\mathrm{g}$이었습니다. 같은 받침에 봉지를 모두 $@$개 놓고 달았더니 $@\,\mathrm{kg}\ @\,\mathrm{g}$이었습니다. 봉지 하나의 무게와 빈 받침의 무게를 각각 그램으로 구하세요.`,
    editions: [
      [2, 860, 4, 1, 260],
      [3, 1040, 6, 1, 760],
      [2, 910, 5, 1, 735],
      [4, 1880, 6, 2, 520],
    ] as const,
    answer: ([bag, stand]: [number, number]) =>
      `봉지 하나 ${g(bag)}, 빈 받침 ${g(stand)}`,
    explain([first, earlier, second, w, r]) {
      const later = w * 1000 + r,
        added = second - first,
        difference = later - earlier;
      const perBag = difference / added,
        stand = earlier - first * perBag;
      return [
        [perBag, stand],
        mark(
          `${kg(1)}이 ${g(1000)}이므로 나중 무게는 ${add(w * 1000, r)}그램이다. 두 기록 모두 같은 받침이 들어 있으므로 무게 차 ${sub(later, earlier)}그램은 늘어난 봉지들만의 무게이다.`,
          "두 무게를 그램 단위로 맞춘다.",
          "두 기록에서 같은 받침과 앞서 있던 봉지를 각각 짝지어 뺀다.",
          "증가한 무게에 받침이 한 번 더 들어 있다고 본다.",
        ),
        mark(
          `새로 늘어난 봉지는 ${sub(second, first)}개이다. 같은 무게가 ${n(added)}개 모인 것이므로 봉지 하나는 ${div(difference, added)}그램이다.`,
          "나중 봉지 수에서 처음 봉지 수를 뺀다.",
          "봉지를 늘어난 개수만큼 그려 무게 차를 똑같이 나눈다.",
          "무게 차를 나중 봉지 수 전체로 나눈다.",
        ),
        mark(
          `처음 받침 위에 놓인 봉지만의 무게는 ${mul(first, perBag)}그램이다. 처음 잰 무게에서 그만큼을 빼면 빈 받침은 ${sub(earlier, first * perBag)}그램이다.`,
          "처음 봉지들의 합을 계산한다.",
          "나중 잰 무게에서 나중에 올린 봉지 전부의 무게를 뺀다.",
          "처음 기록에서 봉지 하나 무게만 뺀다.",
        ),
      ];
    },
    solve([first, earlier, second, w, r]) {
      const later = w * 1000 + r;
      const bag = only(
        range(1, earlier - 1).filter(
          (g) =>
            earlier - first * g > 0 &&
            earlier - first * g + second * g === later,
        ),
      );
      return [
        [bag, earlier - first * bag],
        [
          [sub(later, earlier)],
          [div(later - earlier, second - first)],
          [sub(earlier, first * bag)],
        ],
      ];
    },
  }),
  family({
    key: "two-freight-cars",
    lesson: 5,
    difficulty: "심화상",
    title: "화물차 두 대에 나누어 실을 수 있는 짝",
    insight:
      "가 차에 두 짐을 고를 때 나 차의 한도도 보완 조건으로 적용하여 두 배정이 각각 가능한지 전수 확인한다.",
    prerequisites: [p.add, p.subtract],
    prompt: String.raw`짐 네 개의 무게가 차례로 $@\,\mathrm{kg}$, $@\,\mathrm{kg}$, $@\,\mathrm{kg}$, $@\,\mathrm{kg}$입니다. 각 짐은 나눌 수 없습니다. 가 차에는 무게 합이 $@\,\mathrm{t}\ @\,\mathrm{kg}$을 넘지 않게 두 개를 싣고, 나 차에는 나머지 두 개를 $@\,\mathrm{kg}$을 넘지 않게 싣습니다. 가 차에 실을 두 짐의 무게를 작은 것부터 짝지어 모두 구하세요.`,
    editions: [
      [300, 420, 650, 720, 1, 50, 1150],
      [280, 510, 680, 760, 1, 0, 1350],
      [440, 550, 700, 800, 1, 210, 1360],
      [380, 460, 660, 780, 1, 180, 1180],
    ] as const,
    answer: (pairs: number[][]) =>
      pairs.map(([a, b]) => `(${kg(a)}, ${kg(b)})`).join(", "),
    explain([a, b, c, d, w, r, capB]) {
      const items = [a, b, c, d],
        capA = w * 1000 + r,
        total = a + b + c + d,
        low = total - capB;
      const pairs = items.flatMap((x, i) =>
        items.slice(i + 1).map((y) => [x, y]),
      );
      const valid = pairs.filter(([x, y]) => x + y >= low && x + y <= capA);
      return [
        valid,
        mark(
          `${ton(1)}은 ${kg(1000)}이므로 가 차의 한도는 ${add(w * 1000, r)}킬로그램이다. 네 짐의 전체 무게는 ${add(a, b, c, d)}킬로그램이다.`,
          "가 차의 한도를 킬로그램으로 바꾼다.",
          "나 차의 한도와 네 짐을 톤과 킬로그램으로 맞춘다.",
          "톤을 그램으로 바꾸거나 킬로그램 부분을 빠뜨린다.",
        ),
        mark(
          `나 차에 남은 두 짐을 실을 수 있으려면 가 차에 적어도 ${sub(total, capB)}킬로그램을 실어야 한다. 따라서 가 차의 두 짐 합은 ${kg(low)}부터 ${kg(capA)}까지여야 한다.`,
          "가 차에 실어야 하는 가장 적은 무게 또는 가장 많은 무게를 찾는다.",
          "가 차의 짐을 빼고 남은 무게가 나 차의 한도를 넘지 않는지 짝마다 확인한다.",
          "가 차에 너무 가볍게 실어 나 차 한도를 넘는 경우까지 허용한다.",
        ),
        mark(
          `가 차에 가능한 두 짐의 조합을 빠짐없이 대조한다. 무게가 작은 짐부터 짝을 만들 때 두 짐의 합은 차례로 ${pairs.map(([x, y]) => add(x, y)).join(", ")}킬로그램이다. 두 경계 안인 합만 남기면 ${valid.map(([x, y]) => `(${kg(x)}, ${kg(y)})`).join(", ")}이다. 각 경우 나 차에 남는 무게도 한도 안이다.`,
          "두 차의 한도를 모두 지키는 짝을 하나 이상 찾는다.",
          "네 짐을 둘씩 나누는 방법마다 가와 나를 바꾸어 실을 수 있는지도 확인한다.",
          "가와 나의 한도를 서로 바꾸어 검사한다.",
        ),
      ];
    },
    solve([a, b, c, d, w, r, capB]) {
      const items = [a, b, c, d],
        capA = w * 1000 + r,
        total = items.reduce((x, y) => x + y, 0);
      const valid = items.flatMap((x, i) =>
        items
          .slice(i + 1)
          .filter(
            (y) =>
              x + y <= capA &&
              items
                .filter((k) => k !== x && k !== y)
                .reduce((s, k) => s + k, 0) <= capB,
          )
          .map((y) => [x, y]),
      );
      return [
        valid,
        [
          [add(w * 1000, r), add(a, b, c, d)],
          [sub(total, capB)],
          valid.map(([x, y]) => add(x, y)),
        ],
      ];
    },
  }),
  family({
    key: "kilogram-change-on-two-shelves",
    lesson: 5,
    difficulty: "심화상",
    title: "옮기기 전 두 선반의 실제 짐 무게",
    insight:
      "온전한 킬로그램과 남은 그램을 분리해 처음 무게 후보를 만든다. 받는 선반의 표시가 그대로라는 위 한계와 내주는 선반의 표시가 줄어야 한다는 아래 한계를 모두 적용한다.",
    prerequisites: [p.remainder, p.subtract, p.add],
    prompt: String.raw`선반 가와 나에는 짐을 $100\,\mathrm{g}$씩 묶어 올렸습니다. 저울 화면에는 선반을 뺀 짐의 무게 중 온전한 킬로그램 수만 나타납니다. 처음에는 두 화면이 모두 $@$였고, 두 선반 짐의 실제 무게 합은 $@\,\mathrm{kg}\ @\,\mathrm{g}$이었습니다. 나에서 가로 $@\,\mathrm{g}$을 옮기고 보니 가의 화면은 그대로이고 나의 화면은 처음보다 하나 작아졌습니다. 처음 가 선반 짐 무게로 가능한 양을 그램으로 모두 구하세요.`,
    editions: [
      [1, 2, 700, 300],
      [2, 4, 800, 400],
      [3, 6, 600, 500],
      [2, 4, 700, 600],
    ] as const,
    answer: (values: number[]) => values.map(g).join(", "),
    explain([shown, w, r, transfer]) {
      const base = shown * 1000,
        next = base + 1000,
        total = w * 1000 + r;
      const initial = range(0, 9)
        .map((k) => base + k * 100)
        .filter((x) => total - x >= base && total - x < next);
      const left = initial.filter((x) => x + transfer < next),
        right = initial.filter((x) => total - x - transfer < base);
      const valid = left.filter((x) => right.includes(x));
      return [
        valid,
        mark(
          `${kg(1)}은 ${g(1000)}이다. 처음에는 각 선반에 ${g(base)} 이상 ${g(next)} 미만이 있었다. 두 선반을 합하면 ${add(w * 1000, r)}그램이다. 백 그램씩 묶였으므로 합이 맞는 가의 처음 양은 ${list(initial)}그램이다.`,
          "처음 화면에 맞는 한 선반의 양의 범위를 구한다.",
          "가의 양을 백 그램씩 늘려 나의 양도 처음 범위에 있는지 대조한다.",
          "화면 숫자에 남은 그램은 없다고 생각한다.",
        ),
        mark(
          `옮긴 뒤 가의 화면이 그대로이려면 가가 ${g(next)}에 닿지 않아야 한다. 처음 가의 양은 ${sub(next, transfer)}그램보다 작아야 하므로 이 조건을 지키는 후보는 ${list(left)}그램이다.`,
          "가의 화면이 그대로일 수 있는 무게의 끝을 구한다.",
          "처음 후보마다 가에 옮긴 양을 더해 천 그램 묶음 수를 센다.",
          "가에 옮긴 양을 빼거나 경계에 딱 닿는 경우까지 포함한다.",
        ),
        mark(
          `나의 화면이 하나 작아지려면 옮긴 뒤 나에는 ${g(base)}보다 적게 남아야 한다. 따라서 처음 나의 양은 ${add(base, transfer)}그램보다 작고, 가는 전체에서 그 끝의 값을 뺀 ${sub(total, base + transfer)}그램보다 커야 한다. 이를 지키는 가의 후보는 ${list(right)}그램이고, 가의 화면 조건까지 맞는 값은 ${list(valid)}그램이다.`,
          "나의 조건에서 범위 안에 남는 가의 후보를 하나 이상 찾는다.",
          "가의 후보마다 두 선반의 처음 양을 짝지어 놓고 이동 뒤 화면을 모두 대조한다.",
          "옮긴 뒤 나가 처음과 같은 값을 표시하는 경우까지 포함한다.",
        ),
      ];
    },
    solve([shown, w, r, transfer]) {
      const total = w * 1000 + r;
      const display = (grams: number) => Math.floor(grams / 1000);
      const initial = range(1, total / 100 - 1)
        .map((i) => i * 100)
        .filter((x) => display(x) === shown && display(total - x) === shown);
      const right = initial.filter(
        (x) => display(total - x - transfer) === shown - 1,
      );
      const valid = right.filter((x) => display(x + transfer) === shown);
      return [
        valid,
        [
          [add(w * 1000, r), list(initial)],
          [sub((shown + 1) * 1000, transfer)],
          [list(right), list(valid)],
        ],
      ];
    },
  }),
];
