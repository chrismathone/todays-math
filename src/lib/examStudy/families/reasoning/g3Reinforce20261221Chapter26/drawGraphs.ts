import {
  add,
  div,
  family,
  grouped,
  mul,
  n,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const drawGraphs = [
  family({
    key: "regroup-small-icons-in-a-new-total-row",
    lesson: 2,
    difficulty: "심화하",
    title: "합계 줄에서 작은 그림을 큰 그림으로 묶기",
    insight:
      "같은 범례로 그린 두 줄을 합칠 때 각 줄에서는 묶이지 않던 작은 그림이 합계 줄에서 큰 그림을 이루는지 판단한다.",
    prerequisites: [p.remainder, p.inverse],
    prompt:
      "염색한 천은 첫날 $@$장, 둘째 날 $@$장입니다. 그림그래프의 모든 줄은 큰 그림 하나에 천 $@$장, 작은 그림 하나에 한 장을 나타냅니다. 날마다 큰 그림을 그릴 수 있는 만큼 먼저 그리고 나머지는 작은 그림으로 나타냈습니다. 합계 줄도 같은 방식으로 그릴 때 큰 그림과 작은 그림은 각각 몇 개이고, 날별 두 줄의 그림을 모두 센 수보다 몇 개 줄어드는지 설명하시오.",
    editions: [
      [17, 26, 10],
      [13, 9, 5],
      [15, 17, 6],
      [23, 21, 8],
    ],
    marks: [
      [
        "한 날 이상에서 큰 그림을 다 그리고 남은 수를 구한다.",
        "천을 범례에 맞게 한 묶음씩 세어도 된다.",
        "두 날의 작은 그림을 모두 한 장의 천으로 센다.",
      ],
      [
        "작은 그림의 합에서 큰 그림이 될 한 묶음을 찾는다.",
        "합계부터 구하고 큰 그림과 작은 그림으로 다시 나누어도 된다.",
        "두 줄을 이어 붙인 그림을 그대로 합계 줄에 사용한다.",
      ],
      [
        "바꾸기 전후의 그림 수를 한 가지 이상 구한다.",
        "없어진 작은 그림에서 새로 생긴 큰 그림 수를 빼도 된다.",
        "묶은 작은 그림 수를 그대로 줄어든 그림 수로 본다.",
      ],
    ],
    explain([a, b, k]) {
      const big = Math.floor(a / k) + Math.floor(b / k);
      const small = (a % k) + (b % k);
      return [
        `큰 그림 ${n(big + 1)}개, 작은 그림 ${n(small - k)}개, ${n(k - 1)}개 줄어듦`,
        `첫날은 ${grouped(a, k)}이므로 큰 그림 ${n(Math.floor(a / k))}개, 작은 그림 ${n(a % k)}개이다. 둘째 날은 ${grouped(b, k)}이므로 큰 그림 ${n(Math.floor(b / k))}개, 작은 그림 ${n(b % k)}개이다.`,
        `두 줄의 작은 그림은 ${add(a % k, b % k)}개이다. 그중 ${n(k)}개가 천 ${n(k)}장이므로 큰 그림 하나로 바꾼다. 작은 그림은 ${sub(small, k)}개만 남고, 이는 ${n(k)}보다 적다. 큰 그림은 ${add(big, 1)}개가 된다.`,
        `바꾸기 전 두 줄의 그림을 합하면 ${add(big, small)}개이다. 합계 줄에는 ${add(big + 1, small - k)}개가 있다. 차는 ${sub(big + small, big + 1 + small - k)}개이다. 작은 그림 ${n(k)}개를 큰 그림 한 개로 바꾸면 ${sub(k, 1)}개가 줄어드는 것과도 맞는다.`,
      ];
    },
    solve([a, b, k]) {
      requireCondition(k > 1);
      const counts = range(0, a + b).filter((i) => a + b - i * k >= 0);
      const big = Math.max(...counts);
      const small = a + b - k * big;
      const rowCounts = [a, b].map((x) => {
        const large = Math.max(...range(0, x).filter((i) => i * k <= x));
        return large + x - large * k;
      });
      const decrease = rowCounts[0] + rowCounts[1] - big - small;
      return [
        `큰 그림 ${n(big)}개, 작은 그림 ${n(small)}개, ${n(decrease)}개 줄어듦`,
        [
          [grouped(a, k), grouped(b, k)],
          [add(big - 1, 1), sub((a % k) + (b % k), k)],
          [sub(k, 1), sub(rowCounts[0] + rowCounts[1], big + small)],
        ],
      ];
    },
  }),
  family({
    key: "sort-box-contents-and-loose-parts",
    lesson: 2,
    difficulty: "심화하",
    title: "상자 속 물건과 낱개를 종류별로 모아 그리기",
    insight:
      "상자별 기록을 종류별 자료로 다시 모은 뒤 두 줄을 같은 큰 그림과 작은 그림으로 나타낸다.",
    prerequisites: [p.multiplyParts, p.remainder],
    prompt:
      "공작실에 같은 꾸러미가 $@$개 있습니다. 꾸러미 하나에는 나무 고리 $@$개와 나무 구슬 $@$개가 들어 있습니다. 꾸러미 밖에는 나무 고리 $@$개와 나무 구슬 $@$개가 더 있습니다. 종류별 물건 수를 그림그래프로 나타냅니다. 큰 그림 하나는 물건 $@$개, 작은 그림 하나는 한 개를 뜻합니다. 큰 그림을 그릴 수 있는 만큼 먼저 그릴 때 고리와 구슬 줄에 큰 그림과 작은 그림을 각각 몇 개씩 그려야 하는지 설명하시오.",
    editions: [
      [3, 2, 3, 1, 3, 5],
      [4, 3, 2, 2, 1, 6],
      [5, 2, 4, 3, 2, 4],
      [6, 3, 2, 2, 5, 7],
    ],
    marks: [
      [
        "꾸러미 속 한 종류의 합을 바르게 구한다.",
        "꾸러미 수만큼 같은 수를 더해도 된다.",
        "두 종류를 합친 수만 꾸러미 수만큼 곱한다.",
      ],
      [
        "꾸러미 밖의 같은 종류를 한 줄 이상에서 더한다.",
        "종류별 표에 꾸러미 속 수와 밖 수를 따로 적어 합쳐도 된다.",
        "밖의 낱개 수에도 꾸러미 수를 곱한다.",
      ],
      [
        "같은 범례로 한 줄 이상의 큰 그림과 작은 그림 수를 구한다.",
        "큰 그림으로 묶은 수를 빼고 남은 수로 작은 그림을 정해도 된다.",
        "고리와 구슬의 범례를 다르게 정한다.",
      ],
    ],
    explain([packs, a, b, x, y, k]) {
      const rings = packs * a + x;
      const beads = packs * b + y;
      return [
        `고리 큰 그림 ${n(Math.floor(rings / k))}개와 작은 그림 ${n(rings % k)}개, 구슬 큰 그림 ${n(Math.floor(beads / k))}개와 작은 그림 ${n(beads % k)}개`,
        `고리와 구슬은 서로 다른 줄에 나타낸다. 꾸러미 속 고리는 ${mul(a, packs)}개이고 구슬은 ${mul(b, packs)}개이다.`,
        `꾸러미 밖의 물건도 같은 종류의 줄에 넣는다. 고리는 ${add(packs * a, x)}개이고 구슬은 ${add(packs * b, y)}개이다.`,
        `각 줄에서 ${n(k)}개씩 묶은 것은 큰 그림으로 나타내고 남은 수는 작은 그림으로 나타낸다. 고리는 ${grouped(rings, k)}이므로 큰 그림 ${n(Math.floor(rings / k))}개와 작은 그림 ${n(rings % k)}개이다. 구슬은 ${grouped(beads, k)}이므로 큰 그림 ${n(Math.floor(beads / k))}개와 작은 그림 ${n(beads % k)}개이다.`,
      ];
    },
    solve([packs, a, b, x, y, k]) {
      requireCondition(k > 1);
      const packedA = Array<number>(packs)
        .fill(a)
        .reduce((total, value) => total + value, 0);
      const packedB = Array<number>(packs)
        .fill(b)
        .reduce((total, value) => total + value, 0);
      const fit = (amount: number) =>
        only(
          range(0, amount).filter(
            (big) => k * big <= amount && k * (big + 1) > amount,
          ),
        );
      const rings = packedA + x;
      const beads = packedB + y;
      const largeA = fit(rings);
      const largeB = fit(beads);
      return [
        `고리 큰 그림 ${n(largeA)}개와 작은 그림 ${n(rings - largeA * k)}개, 구슬 큰 그림 ${n(largeB)}개와 작은 그림 ${n(beads - largeB * k)}개`,
        [
          [mul(a, packs), mul(b, packs)],
          [add(packedA, x), add(packedB, y)],
          [grouped(rings, k), grouped(beads, k)],
        ],
      ];
    },
  }),
  family({
    key: "recover-two-row-counts-from-shared-total",
    lesson: 2,
    difficulty: "심화중",
    title: "전체에서 그림의 차를 덜어 두 줄 완성하기",
    insight:
      "같은 범례로 전체와 이미 아는 줄을 그림 수로 바꾼 다음 두 빈 줄의 합에서 한쪽의 더 많은 그림을 떼어 같은 두 몫을 만든다.",
    prerequisites: [p.inverse, p.read, p.total],
    prompt:
      "독서 행사에서 가, 나, 다 반이 읽은 책은 합해서 $@$권이고 그중 다 반은 $@$권을 읽었습니다. 한 그림에 $@$권씩 반별로 남김없이 그렸더니 나 반의 그림이 가 반보다 $@$개 더 많았습니다. 가, 나, 다 반의 그림 수를 차례로 구하고 까닭을 설명하시오.",
    editions: [
      [36, 9, 3, 3],
      [56, 12, 4, 1],
      [32, 8, 2, 4],
      [75, 20, 5, 5],
    ],
    marks: [
      [
        "전체나 다 반의 책 수를 그림의 개수로 바꾼다.",
        "전체에서 다 반의 책 수를 먼저 빼고 그림으로 바꾸어도 된다.",
        "권수에서 그림의 개수를 바로 뺀다.",
      ],
      [
        "가, 나의 그림 합에서 나의 더 많은 부분을 빼서 같은 두 몫을 만든다.",
        "가의 그림 수를 하나씩 늘려 보며 두 줄의 합이 맞는지 확인해도 된다.",
        "그림 차이를 뺄 때 두 줄에서 각각 뺀다.",
      ],
      [
        "가와 나 그림 수의 차나 합을 한 가지 이상 확인한다.",
        "두 줄의 그림 수를 책 수로 되돌려 확인해도 된다.",
        "나에서 덜어 낸 그림을 다시 보태지 않는다.",
      ],
    ],
    explain([total, known, k, gap]) {
      const d = known / k;
      const left = total / k - d;
      const a = (left - gap) / 2;
      const b = a + gap;
      return [
        `가 ${n(a)}개, 나 ${n(b)}개, 다 ${n(d)}개`,
        `한 그림이 ${n(k)}권이므로 전체는 ${div(total, k)}로 ${n(total / k)}개의 그림이다. 다 반은 ${div(known, k)}로 ${n(d)}개이다. 두 수를 비교하면 가 반과 나 반에는 합쳐서 ${sub(total / k, d)}개의 그림이 필요하다.`,
        `나 반에서 더 많은 그림 ${n(gap)}개를 덜어 내면 가 반과 같아진다. 더 많은 부분을 뺀 뒤 ${sub(left, gap)}개가 두 반에 똑같이 있으므로 한 반 몫은 ${div(left - gap, 2)}로 ${n(a)}개이다. 이 값이 가 반의 그림 수이다.`,
        `나 반에는 덜어 냈던 그림을 다시 보태야 한다. ${add(a, gap)}이므로 나 반은 ${n(b)}개이다. 세 반의 그림 수를 합하면 ${add(a, b, d)}개이고 ${mul(total / k, k)}권을 나타내므로 전체와도 맞는다.`,
      ];
    },
    solve([total, known, k, gap]) {
      requireCondition(k > 0 && known % k === 0 && total % k === 0);
      const a = only(
        range(1, Math.floor(total / k)).filter(
          (i) => (i + i + gap) * k + known === total,
        ),
      );
      const b = a + gap;
      const d = known / k;
      return [
        `가 ${n(a)}개, 나 ${n(b)}개, 다 ${n(d)}개`,
        [
          [div(total, k), div(known, k)],
          [div(a * 2, 2)],
          [add(a, gap), add(a, b, d)],
        ],
      ];
    },
  }),
  family({
    key: "fit-a-known-number-of-pictures-by-exchange",
    lesson: 2,
    difficulty: "심화중",
    title: "정해진 그림 수에 맞춰 큰 그림과 작은 그림 정하기",
    insight:
      "모든 칸을 작은 그림으로 채운 상태에서 하나를 큰 그림으로 바꿀 때 늘어나는 양을 이용해 실제 자료의 수를 맞춘다.",
    prerequisites: [p.inverse, p.exact, p.read],
    prompt:
      "도서실에서 빌려 간 잡지 $@$권을 그림그래프의 한 줄에 나타냅니다. 큰 그림 하나는 $@$권, 작은 그림 하나는 한 권을 나타냅니다. 한 칸에는 그림 하나만 그리고 준비된 $@$칸을 빠짐없이 채웁니다. 큰 그림과 작은 그림을 각각 몇 개씩 그려야 하는지 이유와 함께 쓰시오.",
    editions: [
      [18, 5, 6],
      [24, 6, 9],
      [20, 4, 8],
      [29, 7, 11],
    ],
    marks: [
      [
        "전부 작은 그림일 때의 권수를 빈칸 수와 연결한다.",
        "작은 그림으로 시작한 한 줄을 그려도 된다.",
        "빈칸 수를 큰 그림 개수로 정한다.",
      ],
      [
        "큰 그림으로 한 개를 바꿀 때 늘어나는 양을 구한다.",
        "큰 그림을 하나씩 늘리고 작은 그림을 하나씩 줄인 표를 써도 된다.",
        "큰 그림 하나의 값만큼 그대로 늘어난다고 본다.",
      ],
      [
        "큰 그림 수를 정했거나 두 그림의 개수가 정해진 칸 수와 맞음을 확인한다.",
        "그림이 나타내는 권수를 다시 더해 확인해도 된다.",
        "큰 그림을 정한 뒤 작은 그림을 모든 칸 수만큼 더 그린다.",
      ],
    ],
    explain([total, k, slots]) {
      const deficit = total - slots;
      const gain = k - 1;
      const big = deficit / gain;
      const small = slots - big;
      return [
        `큰 그림 ${n(big)}개, 작은 그림 ${n(small)}개`,
        `모든 칸을 작은 그림으로 채우면 ${n(slots)}권을 나타낸다. 잡지 수에 맞추려면 ${sub(total, slots)}권만큼 더 나타내야 한다.`,
        `작은 그림 한 개를 큰 그림 한 개로 바꿔도 쓰는 칸 수는 같고 권수만 ${sub(k, 1)}권씩 늘어난다. 필요한 권수를 이 늘어나는 양으로 나누면 ${div(deficit, gain)}이므로 ${n(big)}번 바꾼다. 덜 바꾸면 부족하고 더 바꾸면 잡지 수를 넘는다.`,
        `따라서 큰 그림은 ${n(big)}개이고 작은 그림은 ${sub(slots, big)}개이다. 그림이 나타내는 수는 큰 그림이 ${mul(k, big)}권, 작은 그림이 ${n(small)}권이다. 합하면 ${add(k * big, small)}권이다.`,
      ];
    },
    solve([total, k, slots]) {
      const big = only(
        range(0, slots).filter((i) => i * k + (slots - i) === total),
      );
      const small = slots - big;
      return [
        `큰 그림 ${n(big)}개, 작은 그림 ${n(small)}개`,
        [
          [sub(total, slots)],
          [sub(k, 1), div(total - slots, k - 1)],
          [sub(slots, big), add(k * big, small)],
        ],
      ];
    },
  }),
];
