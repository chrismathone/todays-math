import {
  add,
  family,
  l,
  list,
  mark,
  ml,
  only,
  p,
  range,
  sub,
  volume,
} from "./shared";

export const capacityArithmeticFamilies = [
  family({
    key: "refill-ticket",
    lesson: 3,
    difficulty: "심화하",
    title: "보충한 물의 양이 빠진 작업표",
    insight:
      "마지막 물의 양을 처음 물에서 바로 빼지 않고, 중간에 덜어 낸 양을 되살려 실제로 보충한 양을 복원한다.",
    prerequisites: [p.capacityUnits, p.subtract],
    prompt: String.raw`작업대 물통에 처음 $@\,\mathrm{L}\ @\,\mathrm{mL}$가 있었습니다. 물을 $@\,\mathrm{mL}$ 덜어 내고 다시 얼마를 부었더니 $@\,\mathrm{L}\ @\,\mathrm{mL}$가 되었습니다. 작업표에 빠진, 다시 부은 물의 양을 리터와 밀리리터로 구하세요.`,
    editions: [
      [2, 120, 760, 2, 560],
      [2, 340, 870, 2, 820],
      [3, 110, 950, 3, 570],
      [3, 205, 835, 3, 630],
    ] as const,
    answer: volume,
    explain([w, r, out, z, s]) {
      const start = 1000 * w + r,
        end = 1000 * z + s,
        midway = start - out,
        refill = end - midway;
      return [
        refill,
        mark(
          `${l(1)}는 ${ml(1000)}이다. 밀리리터로 단위를 맞추면 처음 양은 ${add(1000 * w, r)}, 마지막 양은 ${add(1000 * z, s)}밀리리터이다.`,
          "처음과 마지막 양 중 하나를 밀리리터로 바꾼다.",
          "덜어 낸 양을 리터와 밀리리터로 써서 같은 단위끼리 맞춘다.",
          "처음이나 마지막의 리터 부분을 그대로 밀리리터 부분과 합친다.",
        ),
        mark(
          `아직 물을 붓기 전에는 처음 양에서 덜어 낸 양만큼 줄어 ${sub(start, out)}밀리리터가 남아 있다.`,
          "처음 양에서 덜어 낸 양을 빼야 한다고 쓴다.",
          "처음의 리터 부분을 풀어 작은 단위끼리 뺀다.",
          "처음 물의 양에 덜어 낸 양을 더한다.",
        ),
        mark(
          `남았던 물에 부은 양이 마지막 물의 양이 된다. 따라서 다시 부은 양은 ${sub(end, midway)}밀리리터이다. 이 양을 리터와 밀리리터로 적으면 ${volume(refill)}이다.`,
          "마지막 양을 만드는 데 더 필요한 양을 밀리리터로 구한다.",
          "마지막 양에서 처음 양을 빼어 늘어난 양을 찾고, 덜었던 양을 다시 더한다.",
          "처음과 마지막의 차만을 보충한 양으로 쓴다.",
        ),
      ];
    },
    solve([w, r, out, z, s]) {
      const first = w * 1000 + r,
        last = z * 1000 + s;
      const refill = only(
        range(0, last).filter((x) => first + x === last + out),
      );
      return [
        refill,
        [
          [add(w * 1000, r), add(z * 1000, s)],
          [sub(first, out)],
          [sub(last, first - out)],
        ],
      ];
    },
  }),
  family({
    key: "equal-after-pouring",
    lesson: 3,
    difficulty: "심화하",
    title: "물을 옮기기 전 두 통의 차",
    insight:
      "같은 물을 옮긴 뒤 두 양이 같아졌다면 한 통의 감소와 다른 통의 증가가 원래 차를 함께 만들었다고 거꾸로 생각한다.",
    prerequisites: [p.capacityUnits, p.carry],
    prompt: String.raw`가 통에 있던 물 $@\,\mathrm{mL}$를 나 통으로 옮겼더니 두 통에 든 물이 각각 $@\,\mathrm{L}\ @\,\mathrm{mL}$가 되었습니다. 물을 흘리지 않았습니다. 옮기기 전 가와 나에 들어 있던 물의 양과, 처음에는 가가 나보다 얼마나 더 많았는지 구하세요.`,
    editions: [
      [570, 1, 340],
      [640, 1, 570],
      [740, 2, 190],
      [865, 2, 240],
    ] as const,
    answer: ([a, b, gap]: [number, number, number]) =>
      `가 ${volume(a)}, 나 ${volume(b)}, 차 ${volume(gap)}`,
    explain([transfer, w, r]) {
      const end = w * 1000 + r,
        a = end + transfer,
        b = end - transfer;
      return [
        [a, b, a - b],
        mark(
          `${l(1)}가 ${ml(1000)}이므로 두 통의 마지막 양은 각각 ${add(w * 1000, r)}밀리리터이다. 가는 물을 내준 쪽이므로 처음에는 ${add(end, transfer)}밀리리터였다.`,
          "가의 처음 양은 마지막 양보다 많았음을 판단한다.",
          "나에 간 물을 가로 되돌려 부은 양을 구한다.",
          "가에서 옮긴 물의 양을 또 뺀다.",
        ),
        mark(
          `나는 물을 받은 쪽이므로 처음에는 ${sub(end, transfer)}밀리리터였다. 옮긴 뒤에만 두 통의 양이 같다.`,
          "나의 처음 양은 마지막 양보다 적었음을 판단한다.",
          "나가 받은 부분을 표시하여 그 부분을 빼고 남는 양을 읽는다.",
          "나도 가처럼 옮긴 양을 더한다.",
        ),
        mark(
          `두 통의 처음 양의 차는 ${sub(a, b)}밀리리터이다. 같은 양을 기준으로 가는 ${ml(transfer)}만큼 많았고 나는 그만큼 적었으므로 차는 옮긴 양의 두 배이다. 리터와 밀리리터로는 ${volume(a - b)}이다.`,
          "옮긴 양이 처음 차에 두 번 반영됐다고 쓴다.",
          "처음 두 양을 복원한 뒤 같은 단위끼리 뺀다.",
          "한쪽만 변했다고 보고 옮긴 양을 차로 쓴다.",
        ),
      ];
    },
    solve([transfer, w, r]) {
      const final = w * 1000 + r;
      const a = only(
        range(final + 1, final + transfer).filter(
          (x) => x - transfer === final,
        ),
      );
      const b = only(range(0, final).filter((x) => x + transfer === final));
      return [
        [a, b, transfer + transfer],
        [[add(final, transfer)], [sub(final, transfer)], [sub(a, b)]],
      ];
    },
  }),
  family({
    key: "swapped-slip-and-spill",
    lesson: 3,
    difficulty: "심화중",
    title: "물이 줄어든 통의 뒤바뀐 기록",
    insight:
      "줄어든 고정 분량과 최종 차이를 함께 사용하여, 큰 쪽에서 덜었는지 작은 쪽에서 덜었는지 구별한다.",
    prerequisites: [p.capacityUnits, p.capacityCompare, p.subtract],
    prompt: String.raw`가와 나 통에 들어 있던 처음 양을 종이 두 장에 적었더니 값은 $@\,\mathrm{L}\ @\,\mathrm{mL}$와 $@\,\mathrm{L}\ @\,\mathrm{mL}$였습니다. 어느 쪽 종이인지 표시가 없습니다. 가 통에서만 $@\,\mathrm{mL}$를 덜어 내니 가에 든 양이 나보다 $@\,\mathrm{mL}$ 적어졌습니다. 처음 가와 나의 물의 양을 차례로 구하세요.`,
    editions: [
      [1, 740, 2, 160, 580, 160],
      [1, 690, 2, 250, 730, 170],
      [2, 380, 1, 930, 680, 230],
      [2, 460, 2, 850, 640, 250],
    ] as const,
    answer: ([a, b]: [number, number]) => `가 ${volume(a)}, 나 ${volume(b)}`,
    explain([wa, ra, wb, rb, out, reported]) {
      const first = wa * 1000 + ra,
        second = wb * 1000 + rb;
      const low = Math.min(first, second),
        high = Math.max(first, second),
        difference = high - low;
      return [
        [high, low],
        mark(
          `${l(1)}는 ${ml(1000)}이다. 두 기록을 밀리리터로 맞추면 각각 ${add(wa * 1000, ra)}, ${add(wb * 1000, rb)}이다. 처음 두 양의 차는 ${sub(high, low)}밀리리터이다.`,
          "두 처음 양 또는 그 차를 바르게 구한다.",
          "두 양을 같은 단위로 맞춰 작은 쪽에 차만큼을 보태 확인한다.",
          "서로 다른 단위끼리 빼어 처음 차를 낸다.",
        ),
        mark(
          `가가 처음 더 적었다면 가에서 물을 덜었을 때 차는 더 커져 ${add(difference, out)}밀리리터이다. 이는 기록의 ${ml(reported)}보다 커서 이 배치는 맞지 않는다.`,
          "가가 처음 작았다면 물을 덜면 차가 더 커짐을 설명한다.",
          "작은 값을 가에 넣고 가에서 물을 뺀 뒤 나와 비교한다.",
          "처음 어느 통이 더 크든 차에서 덜어 낸 양을 뺀다.",
        ),
        mark(
          `가가 처음 더 많았다면 가에서 덜고 남는 양은 ${sub(high, out)}밀리리터이다. 나의 ${ml(low)}보다 ${sub(low, high - out)}밀리리터 적어 기록과 맞는다. 따라서 큰 처음 양이 가에, 작은 처음 양이 나에 해당한다.`,
          "처음 더 큰 값이 가에 붙는다고 바르게 판단한다.",
          "가가 더 컸던 양을 덜어 낸 양에서 빼어 역전된 차와 비교한다.",
          "마지막에 가가 더 작으므로 처음에도 더 작았다고 단정한다.",
        ),
      ];
    },
    solve([wa, ra, wb, rb, out, reported]) {
      const a = wa * 1000 + ra,
        b = wb * 1000 + rb;
      const [first, second] = only(
        [
          [a, b],
          [b, a],
        ].filter(([x, y]) => x >= out && y + out === x + reported),
      );
      return [
        [first, second],
        [
          [sub(first, second)],
          [add(first - second, out)],
          [sub(second, first - out)],
        ],
      ];
    },
  }),
  family({
    key: "two-taps-protect-both-reserves",
    lesson: 3,
    difficulty: "심화상",
    title: "두 갈래로 물을 나눠 남겨야 하는 양",
    insight:
      "먼저 양쪽에 꼭 남아야 하는 물을 확보한다. 두 급수조에서 보낼 수 있는 양의 한계를 함께 맞추고 정해진 간격에서 가능한 모든 배분을 고른다.",
    prerequisites: [p.capacityUnits, p.capacityCompare, p.remainder],
    prompt: String.raw`가 물통에는 $@\,\mathrm{L}\ @\,\mathrm{mL}$, 나 물통에는 $@\,\mathrm{L}\ @\,\mathrm{mL}$의 물이 있습니다. 두 통에서 합하여 $@\,\mathrm{L}\ @\,\mathrm{mL}$를 빈 통에 모읍니다. 가 통에는 적어도 $@\,\mathrm{mL}$, 나 통에는 적어도 $@\,\mathrm{mL}$가 남아야 합니다. 가에서 꺼내는 양은 $100\,\mathrm{mL}$씩 덜어 낸 양입니다. 나에서는 필요한 만큼 정확히 덜 수 있습니다. 가에서 꺼낼 수 있는 양을 밀리리터로 모두 구하세요.`,
    editions: [
      [1, 430, 1, 570, 1, 820, 420, 630],
      [1, 590, 1, 840, 2, 130, 440, 720],
      [2, 210, 1, 550, 2, 310, 780, 610],
      [2, 110, 1, 870, 2, 440, 750, 720],
    ] as const,
    answer: (choices: number[]) => choices.map(ml).join(", "),
    explain([wa, ra, wb, rb, w, r, keepA, keepB]) {
      const a = wa * 1000 + ra,
        b = wb * 1000 + rb,
        total = w * 1000 + r;
      const mostA = a - keepA,
        mostB = b - keepB,
        leastA = total - mostB;
      const choices = range(
        Math.ceil(leastA / 100),
        Math.floor(mostA / 100),
      ).map((x) => x * 100);
      return [
        choices,
        mark(
          `${l(1)}는 ${ml(1000)}이다. 가와 나의 처음 양은 ${ml(a)}와 ${ml(b)}이고 모을 양은 ${ml(total)}이다. 꼭 남길 양을 빼면 가에서는 많아야 ${sub(a, keepA)}, 나에서는 많아야 ${sub(b, keepB)}밀리리터를 꺼낼 수 있다.`,
          "두 통 중 하나에서 꺼낼 수 있는 최대량을 구한다.",
          "꼭 남겨야 하는 양을 통마다 먼저 표시하고 나머지만 꺼낼 수 있다고 본다.",
          "두 통의 물을 모두 꺼낼 수 있다고 본다.",
        ),
        mark(
          `나에서 최대한 꺼내도 모을 양이 부족하므로 가에서 적어도 ${sub(total, mostB)}밀리리터를 꺼내야 한다. 또한 가에서 ${ml(mostA)}를 넘겨 꺼내면 가에 남겨야 할 양이 모자란다.`,
          "가에서 꺼낼 수 있는 가장 큰 양이나 가장 작은 양을 올바르게 설명한다.",
          "가가 덜어 줄 양을 조금씩 늘려 필요한 나의 몫이 줄어드는 것을 보인다.",
          "나에서 꺼낼 수 있는 최대량을 가에서 꺼낼 최대량으로 착각한다.",
        ),
        mark(
          `가에서 ${ml(100)}씩 꺼낼 수 있으므로 두 한계 사이의 가능한 양은 ${list(choices)}밀리리터이다. 이때 나에서 꺼낼 양은 각각 ${list(choices.map((x) => total - x))}밀리리터라 모두 나의 한계 안이다. 그 밖의 백 밀리리터 단위 양은 둘 중 한 통의 남길 양을 지킬 수 없다.`,
          "두 한계 사이의 백 밀리리터 단위 양을 하나 이상 찾는다.",
          "백 밀리리터씩 덜어 낸 경우마다 두 통에 남을 양을 직접 계산한다.",
          "가의 한계만 확인하고 나에서 실제로 꺼낼 수 있는지 확인하지 않는다.",
        ),
      ];
    },
    solve([wa, ra, wb, rb, w, r, keepA, keepB]) {
      const a = wa * 1000 + ra,
        b = wb * 1000 + rb,
        total = w * 1000 + r;
      const choices = range(0, Math.floor(total / 100))
        .map((i) => i * 100)
        .filter((x) => a - x >= keepA && b - (total - x) >= keepB);
      return [
        choices,
        [
          [sub(a, keepA), sub(b, keepB)],
          [sub(total, b - keepB)],
          [list(choices), list(choices.map((x) => total - x))],
        ],
      ];
    },
  }),
];
