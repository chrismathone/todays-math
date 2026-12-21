import {
  add,
  family,
  g,
  kg,
  list,
  mark,
  n,
  only,
  p,
  range,
  sub,
  weight,
} from "./shared";

export const weightArithmeticFamilies = [
  family({
    key: "spare-space-for-a-third-parcel",
    lesson: 6,
    difficulty: "심화하",
    title: "한 소포를 내린 자리에 새 소포를 싣기",
    insight:
      "두 소포의 합에서 실제로 내린 소포만 빼고, 바뀐 짐을 기준으로 저울의 한도까지 남은 양을 판단한다.",
    prerequisites: [p.weightUnits, p.subtract],
    prompt: String.raw`수레에는 소포 두 개가 실려 있고, 두 소포의 무게를 합하면 $@\,\mathrm{kg}\ @\,\mathrm{g}$입니다. 그중 $@\,\mathrm{g}$인 소포를 내리고 $@\,\mathrm{g}$인 새 소포를 싣습니다. 수레에는 짐을 $@\,\mathrm{kg}$까지 실을 수 있습니다. 새 소포까지 실은 뒤 짐을 최대 얼마만큼 더 실을 수 있는지 구하세요.`,
    editions: [
      [2, 460, 600, 730, 3],
      [2, 570, 840, 650, 3],
      [3, 180, 790, 510, 4],
      [3, 700, 930, 470, 4],
    ] as const,
    answer: weight,
    explain([w, r, out, put, cap]) {
      const initial = w * 1000 + r,
        limit = cap * 1000,
        remains = initial - out,
        final = remains + put;
      return [
        limit - final,
        mark(
          `${kg(1)}이 ${g(1000)}이므로 처음 소포의 합은 ${add(w * 1000, r)}그램이다. 한 소포를 내리고 나면 ${sub(initial, out)}그램이 남는다.`,
          "처음 무게를 그램으로 바꾼다.",
          "킬로그램을 필요한 만큼 그램으로 풀어 내린 소포의 무게를 뺀다.",
          "내린 소포까지 계속 수레에 남아 있다고 생각한다.",
        ),
        mark(
          `남은 소포에 새 소포만 더해야 한다. 바꿔 실은 뒤 무게는 ${add(remains, put)}그램이다.`,
          "새 소포를 남은 소포에 보태야 한다고 쓴다.",
          "처음 무게에 두 소포의 교체로 달라진 무게만 반영한다.",
          "새 소포의 무게를 처음 두 소포의 합에 그대로 더한다.",
        ),
        mark(
          `한도는 ${g(limit)}이므로 거기에서 바꾼 뒤의 무게를 빼면 ${sub(limit, final)}그램을 더 실을 수 있다. 그보다 더 싣는다면 한도를 넘는다.`,
          "한도와 새 무게의 차를 비교한다.",
          "현재 무게에 더 실을 양을 보태 한도와 정확히 같음을 확인한다.",
          "내린 직후의 무게로 한도까지의 차를 계산한다.",
        ),
      ];
    },
    solve([w, r, out, put, cap]) {
      const initial = w * 1000 + r,
        limit = cap * 1000;
      const free = limit - initial + out - put;
      return [
        free,
        [
          [sub(initial, out)],
          [add(initial - out, put)],
          [sub(limit, limit - free)],
        ],
      ];
    },
  }),
  family({
    key: "wrap-on-and-tag-off",
    lesson: 6,
    difficulty: "심화하",
    title: "포장재를 더하고 빼면서 바뀐 무게표",
    insight:
      "한 물건에는 새 포장이 더해지고 다른 물건에서는 묶음재가 빠진다. 두 방향을 반영하고 바뀐 순서를 다시 판단한다.",
    prerequisites: [p.weightUnits, p.carry, p.borrow],
    prompt: String.raw`가 짐의 무게는 $@\,\mathrm{kg}\ @\,\mathrm{g}$, 나 짐의 무게는 $@\,\mathrm{kg}\ @\,\mathrm{g}$입니다. 가 짐에는 새 포장 $@\,\mathrm{g}$을 더하고 나 짐에서는 묶음재 $@\,\mathrm{g}$을 뺐습니다. 물건 자체는 바꾸지 않았습니다. 포장을 바꾼 뒤 어느 짐이 얼마나 더 무거운지 구하세요.`,
    editions: [
      [1, 840, 2, 230, 180, 120],
      [1, 680, 2, 130, 290, 230],
      [2, 760, 3, 115, 260, 170],
      [2, 690, 3, 240, 280, 190],
    ] as const,
    answer: ([name, gap]: [string, number]) =>
      `${name} 짐이 ${weight(gap)} 더 무거움`,
    explain([wa, ra, wb, rb, put, out]) {
      const a = wa * 1000 + ra,
        b = wb * 1000 + rb,
        finalA = a + put,
        finalB = b - out;
      const heavy = finalA > finalB ? "가" : "나",
        gap = Math.abs(finalA - finalB);
      return [
        [heavy, gap],
        mark(
          `${kg(1)}은 ${g(1000)}이므로 가 짐의 처음 무게는 ${g(a)}이다. 새 포장을 더한 뒤에는 ${add(a, put)}그램이다.`,
          "가 짐의 처음 양을 그램으로 바꾼다.",
          "포장 무게를 그램 부분에 더하고 필요한 만큼 킬로그램으로 올린다.",
          "새 포장 무게를 가 짐에서 뺀다.",
        ),
        mark(
          `나 짐의 처음 무게는 ${g(b)}이다. 묶음재를 뺀 뒤에는 ${sub(b, out)}그램이다.`,
          "나 짐에서 묶음재 무게를 빼야 함을 쓴다.",
          "킬로그램에서 필요한 만큼 그램을 내려 묶음재의 무게를 뺀다.",
          "나 짐에도 묶음재의 무게를 더한다.",
        ),
        mark(
          `포장을 바꾼 무게끼리 비교하면 ${heavy} 짐이 더 무겁다. 큰 값에서 작은 값을 빼면 ${sub(Math.max(finalA, finalB), Math.min(finalA, finalB))}그램 차이이다.`,
          "바뀐 무게를 바탕으로 더 무거운 쪽을 고른다.",
          "처음 차가 포장을 더한 양과 덜어 낸 양의 합만큼 줄다가 어느 쪽으로 바뀌는지 확인한다.",
          "처음부터 무거웠던 짐이 계속 더 무겁다고 판단한다.",
        ),
      ];
    },
    solve([wa, ra, wb, rb, put, out]) {
      const a = wa * 1000 + ra,
        b = wb * 1000 + rb;
      const startingGap = b - a,
        net = put + out;
      return [
        [net > startingGap ? "가" : "나", Math.abs(startingGap - net)],
        [
          [add(a, put)],
          [sub(b, out)],
          [sub(Math.max(a + put, b - out), Math.min(a + put, b - out))],
        ],
      ];
    },
  }),
  family({
    key: "sets-with-one-shared-box",
    lesson: 6,
    difficulty: "심화중",
    title: "함께 잰 세 기록으로 상자 하나씩 복원하기",
    insight:
      "전체에서 짝의 합을 빼면 빠진 상자의 무게가 직접 드러난다. 두 짝에 함께 들어간 상자는 남은 무게로 복원한다.",
    prerequisites: [p.weightUnits, p.borrow, p.subtract],
    prompt: String.raw`내용물을 바꾸지 않고 가, 나, 다 세 상자를 달았습니다. 가와 나를 합하면 $@\,\mathrm{kg}\ @\,\mathrm{g}$, 나와 다를 합하면 $@\,\mathrm{kg}\ @\,\mathrm{g}$, 세 상자를 합하면 $@\,\mathrm{kg}\ @\,\mathrm{g}$입니다. 가, 나, 다 상자 각각의 무게를 차례로 구하세요.`,
    editions: [
      [1, 250, 1, 560, 2, 230],
      [1, 460, 1, 320, 2, 225],
      [2, 150, 1, 705, 2, 640],
      [2, 470, 2, 310, 3, 125],
    ] as const,
    answer: (values: number[]) =>
      `가, 나, 다 차례로 ${values.map(weight).join(", ")}`,
    explain([wx, rx, wy, ry, w, r]) {
      const ab = 1000 * wx + rx,
        bc = 1000 * wy + ry,
        total = 1000 * w + r;
      const a = total - bc,
        c = total - ab,
        b = ab - a;
      return [
        [a, b, c],
        mark(
          `${kg(1)}은 ${g(1000)}이다. 같은 단위로 놓고 전체 ${g(total)}에서 나와 다의 ${g(bc)}를 빼면 그 짝에 없는 가의 무게 ${sub(total, bc)}그램이 남는다.`,
          "나와 다를 뺀 나머지가 가임을 확인한다.",
          "전체를 나타낸 막대에서 나와 다의 묶음을 지운다.",
          "나와 다의 합을 가와 나의 합에서 빼서 가라고 한다.",
        ),
        mark(
          `전체에서 가와 나의 합을 빼면 그 짝에 없는 다의 무게이다. ${sub(total, ab)}그램이다.`,
          "다를 구할 때 전체에서 가와 나를 뺀다.",
          "전체에서 가를 먼저 빼고, 이어 나를 빼어 다의 무게를 구한다.",
          "다를 구할 때에도 나와 다의 합을 전체에서 뺀다.",
        ),
        mark(
          `가와 나를 합하면 ${g(ab)}이다. 여기서 가의 무게를 빼면 나는 ${sub(ab, a)}그램이다. 두 번째 기록도 ${add(b, c)}그램으로 맞고 전체도 ${add(a, b, c)}그램으로 맞는다. 상자 하나씩 정해져 다른 답은 없다.`,
          "나의 무게를 구하거나 하나의 기록으로 검산한다.",
          "가와 다의 무게를 더하여 전체에서 빼면 나의 무게가 된다.",
          "두 짝에 포함된 나의 무게를 두 번 더하여 검산한다.",
        ),
      ];
    },
    solve([wx, rx, wy, ry, w, r]) {
      const ab = 1000 * wx + rx,
        bc = 1000 * wy + ry,
        total = 1000 * w + r;
      const [a, b, c] = only(
        range(1, Math.min(ab, bc) - 1)
          .map((y) => [ab - y, y, bc - y])
          .filter((xs) => xs.reduce((x, y) => x + y, 0) === total),
      );
      return [
        [a, b, c],
        [
          [sub(total, bc)],
          [sub(total, ab)],
          [sub(ab, a), add(b, c), add(a, b, c)],
        ],
      ];
    },
  }),
  family({
    key: "heavier-must-stay-heavier",
    lesson: 6,
    difficulty: "심화상",
    title: "가가 더 무거운 채로 가장 많이 옮기기",
    insight:
      "옮긴 양이 두 상자의 차를 두 번 줄이는 점과 받는 상자의 한도를 함께 고려하고 백 그램 단위에서 최댓값을 고른다.",
    prerequisites: [p.weightUnits, p.sameWeight, p.remainder],
    prompt: String.raw`가 상자의 짐은 $@\,\mathrm{kg}\ @\,\mathrm{g}$, 나 상자의 짐은 $@\,\mathrm{kg}\ @\,\mathrm{g}$입니다. 가에서 나로 $100\,\mathrm{g}$짜리 묶음들을 옮깁니다. 옮긴 뒤에도 가가 나보다 무거워야 하고, 나의 짐은 $@\,\mathrm{kg}\ @\,\mathrm{g}$까지 실을 수 있습니다. 가에서 옮길 수 있는 가장 큰 무게와 옮긴 뒤 가와 나의 무게를 구하세요.`,
    editions: [
      [2, 730, 1, 550, 2, 0],
      [2, 840, 1, 620, 2, 450],
      [3, 140, 1, 940, 2, 700],
      [3, 570, 2, 70, 2, 750],
    ] as const,
    answer: ([x, a, b]: [number, number, number]) =>
      `옮길 무게 ${g(x)}, 가 ${weight(a)}, 나 ${weight(b)}`,
    explain([wa, ra, wb, rb, wh, rh]) {
      const a = 1000 * wa + ra,
        b = 1000 * wb + rb,
        cap = 1000 * wh + rh;
      const gap = a - b,
        space = cap - b;
      const testing = range(0, Math.floor(a / 100))
        .map((i) => i * 100)
        .filter((x) => 2 * x < gap && x <= space);
      const x = testing.at(-1)!;
      return [
        [x, a - x, b + x],
        mark(
          `${kg(1)}은 ${g(1000)}이다. 처음 두 무게는 ${g(a)}과 ${g(b)}이고, 차는 ${sub(a, b)}그램이다. 한 묶음을 옮길 때 가에서는 ${g(100)}이 줄고 나에서는 그만큼 늘므로 차는 한 번에 ${add(100, 100)}그램 줄어든다.`,
          "처음 무게 차를 그램으로 구한다.",
          "가와 나에서 동시에 바뀌는 양을 두 줄로 나란히 표시한다.",
          "한 묶음이 만드는 차의 변화를 백 그램으로만 생각한다.",
        ),
        mark(
          `나 상자의 한도까지 남는 무게는 ${sub(cap, b)}그램이다. 옮기는 양은 이 값 이하여야 한다. 동시에 차에서 줄어든 양이 처음 차와 같아지면 가가 더 무겁지 않으므로 그보다 작아야 한다.`,
          "받는 쪽의 한도 또는 처음 차와 같아지면 안 된다는 조건을 설명한다.",
          "나의 한도에서 한 묶음씩 거꾸로 줄이며 가가 더 무거운지 확인한다.",
          "가와 나의 무게가 같아지는 경우도 가능하다고 본다.",
        ),
        mark(
          `${g(x)}을 옮기면 가는 ${sub(a, x)}그램, 나는 ${add(b, x)}그램이다. 이때 가가 더 무겁고 나의 한도를 지킨다. 그다음 묶음까지 옮기면 ${n(`${x}+100=${x + 100}`)}그램을 옮긴 셈이므로 ${x + 100 > space ? "나의 한도를 넘는다" : "가와 나의 무게가 같아지거나 나가 더 무거워진다"}. 더 옮기면 가는 더 가벼워지고 나는 더 무거워져 조건을 되찾을 수 없다.`,
          "두 조건에 맞는 가장 큰 옮길 양이나 옮긴 뒤 무게를 구한다.",
          "옮기는 양을 백 그램씩 늘리며 두 조건을 동시에 맞추는 마지막 줄을 찾는다.",
          "바로 다음 묶음으로 더 옮길 수 있는지 살피지 않는다.",
        ),
      ];
    },
    solve([wa, ra, wb, rb, wh, rh]) {
      const a = 1000 * wa + ra,
        b = 1000 * wb + rb,
        cap = 1000 * wh + rh;
      const permitted = range(0, Math.floor(a / 100))
        .map((i) => 100 * i)
        .filter((x) => a - x > b + x && b + x <= cap);
      const x = permitted[permitted.length - 1];
      return [
        [x, a - x, b + x],
        [
          [sub(a, b), add(100, 100)],
          [sub(cap, b)],
          [sub(a, x), add(b, x), add(x, 100)],
        ],
      ];
    },
  }),
  family({
    key: "one-parcel-on-each-crew",
    lesson: 6,
    difficulty: "심화상",
    title: "두 작업대에서 하나씩 내려 목표에 맞추기",
    insight:
      "어느 작업대의 소포를 내리든 전체에서 빠질 무게의 합은 같다. 합을 맞춘 짝에 대해서는 두 작업대에 남는 분량을 다시 비교한다.",
    prerequisites: [p.weightUnits, p.subtract, p.add],
    prompt: String.raw`가 작업대에는 $@\,\mathrm{g}$, $@\,\mathrm{g}$, $@\,\mathrm{g}$ 소포가 하나씩 있고, 나 작업대에는 $@\,\mathrm{g}$, $@\,\mathrm{g}$, $@\,\mathrm{g}$ 소포가 하나씩 있습니다. 각 작업대에서 소포를 하나씩 내렸더니 남은 네 소포의 무게 합이 $@\,\mathrm{kg}\ @\,\mathrm{g}$이 되었고, 가에 남은 소포의 무게 합이 나에 남은 소포의 무게 합보다 큽니다. 내린 소포의 무게를 가, 나 순서로 짝지어 모두 구하세요.`,
    editions: [
      [460, 570, 740, 390, 560, 670, 2, 260],
      [380, 510, 730, 260, 480, 610, 1, 980],
      [490, 610, 740, 490, 620, 740, 2, 460],
      [550, 660, 790, 530, 660, 770, 2, 640],
    ] as const,
    answer: (pairs: number[][]) =>
      pairs.map(([a, b]) => `(가 ${g(a)}, 나 ${g(b)})`).join(", "),
    explain([a, b, c, d, e, f, w, r]) {
      const left = a + b + c,
        right = d + e + f,
        target = 1000 * w + r,
        removed = left + right - target;
      const search = [a, b, c].map((x) => [x, removed - x]);
      const possible = search.filter(([, y]) =>
        [d, e, f].some((value) => value === y),
      );
      const valid = possible.filter(([x, y]) => left - x > right - y);
      return [
        valid,
        mark(
          `가의 처음 합은 ${add(a, b, c)}그램, 나의 처음 합은 ${add(d, e, f)}그램이다. ${kg(1)}은 ${g(1000)}이므로 남은 무게는 ${g(target)}이다. 두 곳에서 내린 합은 ${sub(left + right, target)}그램이다.`,
          "두 작업대의 처음 합을 각각 구한다.",
          "남은 네 개의 무게에 내린 두 개의 무게가 보태지면 처음 무게가 됨을 설명한다.",
          "남은 네 소포의 합을 내린 두 소포의 합이라고 생각한다.",
        ),
        mark(
          `가에서 ${list([a, b, c])}그램 소포를 각각 내렸다고 생각하면 나에서는 차례로 ${list(search.map(([, y]) => y))}그램을 내려야 한다. 실제 나에 있는 소포로 가능한 짝은 ${possible.map(([x, y]) => `(${n(x)}, ${n(y)})`).join(", ")}이다.`,
          "필요한 합을 만드는 짝을 하나 이상 찾는다.",
          "나에서 내리는 소포를 하나씩 골라 가에서 필요한 짝을 대조한다.",
          "가에서만 두 소포를 내려 합을 맞춘다.",
        ),
        mark(
          `각 짝에서 처음 무게에서 내린 무게를 빼면 가와 나에 남는 무게가 나온다. 가, 나 순서로 계산하면 ${possible.map(([x, y]) => `${sub(left, x)}그램과 ${sub(right, y)}그램`).join(", ")}이다. 이 중 가에 남은 무게가 나보다 더 큰 짝은 ${valid.map(([x, y]) => `(${g(x)}, ${g(y)})`).join(", ")}이다.`,
          "합이 맞는 짝 하나를 골라 양쪽에 남는 무게를 각각 계산한다.",
          "내린 쪽의 무게 대신 남은 소포 두 개씩을 직접 더해 가와 나의 무게를 비교한다.",
          "남은 무게도 비교하지 않고 합만 맞는 짝을 모두 답에 적는다.",
        ),
      ];
    },
    solve([a, b, c, d, e, f, w, r]) {
      const left = [a, b, c],
        right = [d, e, f],
        target = 1000 * w + r;
      const sum = (xs: number[]) => xs.reduce((x, y) => x + y, 0);
      const outcomes = left.flatMap((x) =>
        right.map((y) => ({
          x,
          y,
          left: sum(left.filter((v) => v !== x)),
          right: sum(right.filter((v) => v !== y)),
        })),
      );
      const matched = outcomes.filter((x) => x.left + x.right === target);
      const valid = matched
        .filter((x) => x.left > x.right)
        .map(({ x, y }) => [x, y]);
      return [
        valid,
        [
          [sub(sum(left) + sum(right), target)],
          [list(left.map((x) => sum(left) + sum(right) - target - x))],
          matched.flatMap(({ x, y }) => [
            sub(sum(left), x),
            sub(sum(right), y),
          ]),
        ],
      ];
    },
  }),
];
