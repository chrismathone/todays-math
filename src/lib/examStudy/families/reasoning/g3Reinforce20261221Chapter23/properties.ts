import {
  add,
  cm,
  div,
  family,
  mark,
  mul,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const propertyFamilies = [
  family({
    key: "equal-badges-with-tabs",
    lesson: 2,
    difficulty: "심화하",
    title: "크기가 같은 원에 붙인 두 손잡이",
    insight:
      "같은 크기의 원이 공유하는 반지름을 한 손잡이의 기록에서 얻어 다른 손잡이의 길이를 분리한다.",
    prerequisites: [p.radius, p.ruler],
    prompt:
      "크기가 같은 둥근 배지 두 개에 종이 손잡이를 하나씩 달았다. 각 손잡이는 배지의 중심과 테두리를 지나는 곧은 선을 따라 테두리에서 바깥으로 뻗는다. 첫째 배지의 중심에서 손잡이 끝까지는 $@\\,\\mathrm{cm}$이고 첫째 손잡이 자체의 길이는 $@\\,\\mathrm{cm}$이다. 둘째 배지의 중심에서 손잡이 끝까지는 $@\\,\\mathrm{cm}$이다. 둘째 손잡이의 길이와 두 손잡이의 길이 차를 구하시오.",
    editions: [
      [8, 3, 10],
      [11, 4, 8],
      [12, 5, 15],
      [16, 6, 14],
    ],
    answer: ([second, gap]: readonly number[]) =>
      `둘째 손잡이의 길이는 ${cm(second)}이고 두 손잡이의 길이 차는 ${cm(gap)}이다.`,
    explain([first, tab, second]) {
      const r = first - tab;
      const tab2 = second - r;
      return [
        [tab2, Math.abs(tab2 - tab)],
        mark(
          `중심에서 손잡이 끝까지는 원 안의 반지름과 원 밖의 손잡이를 이어 놓은 길이이다. 첫째에서 손잡이를 빼면 원의 반지름은 ${sub(first, tab)}으로 ${cm(r)}이다.`,
          "중심에서 끝까지의 길이를 두 부분으로 나누었다.",
          "테두리가 반지름의 끝이라고 설명해도 된다.",
          "손잡이 자체를 배지의 반지름이라고 했다.",
        ),
        mark(
          `두 배지의 크기가 같으므로 둘째의 반지름도 ${cm(r)}이다. 손잡이가 향한 방향이 달라도 반지름의 길이는 같다. 둘째 손잡이는 ${sub(second, r)}으로 ${cm(tab2)}이다.`,
          "첫째에서 구한 반지름을 둘째에 적용했다.",
          "두 거리에서 같은 반지름 부분을 나란히 표시해도 된다.",
          "첫째 배지의 전체 거리를 둘째의 반지름으로 사용했다.",
        ),
        mark(
          `두 손잡이 중 긴 것에서 짧은 것을 빼면 ${sub(Math.max(tab, tab2), Math.min(tab, tab2))}으로 차가 ${cm(Math.abs(tab2 - tab))}이다. 두 전체 거리의 차도 같은 값이다. 두 전체에서 공통인 반지름을 하나씩 빼었기 때문이다.`,
          "비교할 두 손잡이 길이 또는 두 전체 거리를 밝혔다.",
          "두 배지의 중심에서 끝까지 잰 거리의 차로 구해도 된다.",
          "반지름과 둘째 손잡이 길이의 차를 구했다.",
        ),
      ];
    },
    solve([first, tab, second]) {
      const r = only(range(1, first).filter((x) => x + tab === first));
      const tab2 = only(range(1, second).filter((x) => r + x === second));
      return [
        [tab2, Math.abs(first - second)],
        [
          [sub(first, tab)],
          [cm(r), sub(second, r)],
          [cm(Math.abs(first - second))],
        ],
      ];
    },
  }),
  family({
    key: "different-growth-records",
    lesson: 2,
    difficulty: "심화하",
    title: "자란 길이를 서로 다르게 기록한 원",
    insight:
      "반지름 증가량과 지름 증가량을 같은 기준으로 고쳐 실제 크기의 순서 변화를 판단한다.",
    prerequisites: [p.halves, p.equalShare],
    prompt:
      "처음에 가 원의 지름은 $@\\,\\mathrm{cm}$, 나 원의 반지름은 $@\\,\\mathrm{cm}$이다. 새로 만든 가 원은 처음 가보다 반지름이 $@\\,\\mathrm{cm}$ 길고, 새로 만든 나 원은 처음 나보다 지름이 $@\\,\\mathrm{cm}$ 길다. 처음과 새로 만들었을 때 각각 어느 원이 더 큰지 쓰고 새 두 원의 지름 차를 구하시오. 크기가 같으면 같다고 쓰시오.",
    editions: [
      [12, 5, 1, 8],
      [10, 6, 4, 2],
      [14, 7, 2, 4],
      [16, 6, 1, 4],
    ],
    answer: ([initialA, initialB, newA, newB]: readonly number[]) => {
      const comparison = (a: number, b: number) =>
        a === b
          ? "두 원의 크기가 같다"
          : (a > b ? "가" : "나") + " 원이 더 크다";
      return `처음에는 ${comparison(initialA, initialB)}. 새로 만들었을 때에는 ${comparison(newA, newB)}. 새 두 원의 지름 차는 ${cm(Math.abs(newA - newB))}이다.`;
    },
    explain([a, b, gainA, gainB]) {
      const dB = 2 * b;
      const nextA = a + 2 * gainA;
      const nextB = dB + gainB;
      return [
        [a, dB, nextA, nextB],
        mark(
          `지름은 반지름의 두 배이다. 처음 나의 지름은 ${mul(b, 2)}으로 ${cm(dB)}이므로 처음의 크기는 가의 ${cm(a)}와 나의 ${cm(dB)}를 같은 기준에서 비교한다.`,
          "처음 두 원을 지름 또는 반지름 중 한 가지로 맞췄다.",
          "가의 지름을 반으로 나누어 처음 반지름끼리 비교해도 된다.",
          "처음 가의 지름과 나의 반지름을 바로 비교했다.",
        ),
        mark(
          `가의 반지름이 ${cm(gainA)} 늘면 지름 양쪽에서 그만큼씩 늘어 지름 증가는 ${mul(gainA, 2)}이다. 새 지름은 가가 ${add(a, gainA * 2)}, 나가 ${add(dB, gainB)}이다. 나의 증가량은 이미 지름의 변화이다.`,
          "가의 지름 증가량 또는 한 새 지름을 바르게 구했다.",
          "각각 새 반지름을 구한 뒤에 두 배로 바꾸어도 된다.",
          "나의 지름 증가량에도 두 배를 했다.",
        ),
        mark(
          `새 지름 두 값을 비교하면 ${nextA === nextB ? "두 원의 크기가 같다" : (nextA > nextB ? "가" : "나") + " 원이 더 크다"}. 큰 값과 작은 값의 차는 ${sub(Math.max(nextA, nextB), Math.min(nextA, nextB))}으로 ${cm(Math.abs(nextA - nextB))}이다.`,
          "새 원의 크기 순서나 지름 차를 바르게 구했다.",
          "새 반지름의 차를 두 배 해도 된다.",
          "처음 크기의 순서를 새 원에도 그대로 썼다.",
        ),
      ];
    },
    solve([a, b, gainA, gainB]) {
      requireCondition(a % 2 === 0 && gainB % 2 === 0);
      const rA = a / 2 + gainA;
      const rB = b + gainB / 2;
      return [
        [a, b + b, rA + rA, rB + rB],
        [
          [mul(b, 2)],
          [mul(gainA, 2), add(a, 2 * gainA), add(2 * b, gainB)],
          [sub(2 * Math.max(rA, rB), 2 * Math.min(rA, rB))],
        ],
      ];
    },
  }),
  family({
    key: "equal-radius-after-a-transfer",
    lesson: 2,
    difficulty: "심화중",
    title: "한쪽에서 줄인 만큼 다른 쪽을 늘리기",
    insight:
      "한 번 조정할 때 두 반지름의 차가 조정량의 두 배 줄어드는 까닭으로 같은 크기가 되는 값과 지름을 구한다.",
    prerequisites: [p.halves, p.equalShare, p.inverse],
    prompt:
      "작은 원의 지름은 $@\\,\\mathrm{cm}$이고 큰 원의 반지름은 $@\\,\\mathrm{cm}$이다. 작은 원의 반지름을 늘리는 길이와 큰 원의 반지름을 줄이는 길이를 같게 하여 새 원 두 개가 같은 크기가 되게 한다. 각 반지름을 얼마씩 바꾸는지와 새 원 한 개의 지름을 구하고, 그렇게 바꾸면 두 크기가 같아지는 이유를 설명하시오.",
    editions: [
      [8, 10],
      [12, 14],
      [10, 15],
      [16, 20],
    ],
    answer: ([shift, d]: readonly number[]) =>
      `반지름을 각각 ${cm(shift)}씩 바꾸면 새 원 한 개의 지름이 ${cm(d)}이다.`,
    explain([d, big]) {
      const small = d / 2;
      const gap = big - small;
      const shift = gap / 2;
      const equal = small + shift;
      return [
        [shift, equal * 2],
        mark(
          `작은 원은 지름을 반으로 나누면 반지름이 ${div(d, 2)}이다. 큰 원과 작은 원의 처음 반지름 차는 ${sub(big, small)}으로 ${cm(gap)}이다.`,
          "비교할 두 길이를 반지름으로 통일했다.",
          "지름과 반지름 두 종류의 막대를 따로 표시해도 된다.",
          "큰 원의 반지름에서 작은 원의 지름을 바로 뺐다.",
        ),
        mark(
          `작은 원에 보탠 길이만큼 큰 원의 반지름에서 덜어내므로 두 원의 반지름 차는 같은 길이 두 개만큼 줄어든다. 차를 모두 없애려면 ${div(gap, 2)}으로 각각 ${cm(shift)}씩 바꾸어야 한다.`,
          "두 쪽을 바꾸면 차가 조정 길이의 두 배 줄어듦을 밝혔다.",
          "두 막대의 끝이 서로 같은 거리만큼 움직인다고 설명해도 된다.",
          "반지름 차 전체만큼 두 쪽을 바꾸었다.",
        ),
        mark(
          `작은 쪽은 ${add(small, shift)}, 큰 쪽은 ${sub(big, shift)}이므로 반지름이 모두 ${cm(equal)}로 같아진다. 지름은 두 반지름을 이은 길이여서 ${mul(equal, 2)}으로 ${cm(equal * 2)}이다.`,
          "같아진 반지름이나 그에 맞는 지름을 구했다.",
          "처음 반지름의 합이 그대로임을 이용해 공통 반지름을 구해도 된다.",
          "같아진 반지름을 지름이라고 썼다.",
        ),
      ];
    },
    solve([d, big]) {
      requireCondition(d % 2 === 0);
      const small = d / 2;
      const shift = only(
        range(1, big - 1).filter((x) => small + x === big - x),
      );
      return [
        [shift, small + big],
        [
          [div(d, 2), sub(big, small)],
          [div(big - small, 2)],
          [add(small, shift), sub(big, shift), mul(big - shift, 2)],
        ],
      ];
    },
  }),
  family({
    key: "largest-possible-smallest-circle",
    lesson: 2,
    difficulty: "심화상",
    title: "세 원 중 가장 작은 원도 크게 만들기",
    insight:
      "큰 원과 가운데 원의 최소 몫을 뺀 뒤 가장 작은 반지름의 상한을 세우고, 그 끝값에서 세 조건을 함께 확인한다.",
    prerequisites: [p.halves, p.inverse, p.remainder],
    prompt:
      "크기가 서로 다른 원 세 개의 지름을 더하면 $@\\,\\mathrm{cm}$이다. 가장 큰 원의 반지름은 가장 작은 원의 반지름보다 $@\\,\\mathrm{cm}$ 더 길고 가운데 크기 원의 반지름은 가장 작은 원의 반지름보다 적어도 $2\\,\\mathrm{cm}$ 더 길어야 한다. 모든 반지름은 센티미터로 나타냈을 때 자연수이다. 가장 작은 원을 가능한 한 크게 만들 때 세 원의 지름을 작은 것부터 구하시오.",
    editions: [
      [46, 8],
      [52, 9],
      [60, 9],
      [68, 11],
    ],
    answer: ([small, middle, large]: readonly number[]) =>
      `세 원의 지름은 작은 것부터 ${cm(2 * small)}, ${cm(2 * middle)}, ${cm(2 * large)}이다.`,
    explain([total, gap]) {
      const sum = total / 2;
      const minExtras = gap + 2;
      const shared = sum - minExtras;
      const small = Math.floor(shared / 3);
      const large = small + gap;
      const middle = sum - small - large;
      return [
        [small, middle, large],
        mark(
          `각 지름이 반지름의 두 배이므로 세 반지름의 합은 ${div(total, 2)}이다. 가장 작은 반지름만큼을 세 원에서 하나씩 잡으면 큰 원에는 ${cm(gap)}, 가운데 원에는 적어도 ${cm(2)}가 더 필요하다.`,
          "지름 합을 반지름 합으로 바꾸거나 세 개의 공통 길이를 잡았다.",
          "가운데 원과 큰 원에서 공통 길이를 지운 길이 막대로 나타내도 된다.",
          "가운데 원에 더할 최소 길이를 빼먹었다.",
        ),
        mark(
          `덧붙일 길이의 합은 적어도 ${add(gap, 2)}이다. 세 공통 길이에 쓸 수 있는 합은 ${sub(sum, minExtras)}까지이다. 길이 ${cm(small)}를 세 번 쓰면 ${mul(small, 3)}이고, ${cm(small + 1)}를 세 번 쓰면 ${mul(small + 1, 3)}으로 이 한도를 넘는다. 따라서 작은 원의 반지름은 ${cm(small)}보다 클 수 없다.`,
          "덧붙일 길이를 제외해 공통 길이의 상한을 구했다.",
          "한 단계 큰 반지름에서 세 원의 최소 길이를 모두 더해도 된다.",
          "반지름 합 전부를 세 개의 공통 길이에 썼다.",
        ),
        mark(
          `작은 원의 반지름이 ${cm(small)}이면 큰 원은 ${add(small, gap)}, 가운데 원은 ${sub(sum, small + large)}이다. 가운데 원은 작은 원보다 ${sub(middle, small)}만큼 길고 큰 원보다 짧아 조건에 맞는다. 반지름을 각각 두 배 하면 지름은 ${mul(small, 2)}, ${mul(middle, 2)}, ${mul(large, 2)}이다.`,
          "상한으로 세 반지름을 복원하고 크기 조건 하나를 확인했다.",
          "복원한 세 지름을 더해 처음 수와 비교해도 된다.",
          "상한만 구하고 가운데 원을 실제로 만들 수 있는지 확인하지 않았다.",
        ),
      ];
    },
    solve([total, gap]) {
      const rows = range(1, total).flatMap((small) =>
        range(small + 2, small + gap - 1)
          .filter((middle) => 2 * (small + middle + small + gap) === total)
          .map((middle) => [small, middle, small + gap]),
      );
      const max = Math.max(...rows.map(([small]) => small));
      const row = only(rows.filter(([small]) => small === max));
      requireCondition(rows.length > 1);
      return [
        row,
        [
          [div(total, 2), cm(gap)],
          [mul(max, 3), mul(max + 1, 3)],
          [sub(row[1], max), mul(row[1], 2), mul(row[2], 2)],
        ],
      ];
    },
  }),
  family({
    key: "pairwise-circle-measurements",
    lesson: 2,
    difficulty: "심화상",
    title: "두 원씩 묶어 잰 기록 세 장",
    insight:
      "측정 단위를 반지름으로 통일하고 각 원이 두 번 세어진 사실로 전체를 구한 뒤 짝에 빠진 원을 차로 복원한다.",
    prerequisites: [p.halves, p.equalShare, p.ruler],
    prompt:
      "원 가, 나, 다를 두 개씩 묶어 재었다. 가와 나의 지름 합은 $@\\,\\mathrm{cm}$, 나와 다의 반지름 합은 $@\\,\\mathrm{cm}$, 다와 가의 반지름 합은 $@\\,\\mathrm{cm}$이다. 세 원의 반지름을 각각 구하고 큰 원부터 이름을 순서대로 쓰시오.",
    editions: [
      [22, 14, 15],
      [28, 16, 12],
      [20, 13, 19],
      [34, 18, 23],
    ],
    answer: ([a, b, c]: readonly number[]) => {
      const order = [
        [a, "가"],
        [b, "나"],
        [c, "다"],
      ] as const;
      const sorted = [...order]
        .sort(([x], [y]) => y - x)
        .map(([, name]) => name)
        .join(", ");
      return `반지름은 가 ${cm(a)}, 나 ${cm(b)}, 다 ${cm(c)}이다. 큰 원부터 ${sorted} 순서이다.`;
    },
    explain([dAB, bc, ca]) {
      const ab = dAB / 2;
      const sum = (ab + bc + ca) / 2;
      const a = sum - bc;
      const b = sum - ca;
      const c = sum - ab;
      return [
        [a, b, c],
        mark(
          `각 지름은 각 반지름의 두 배이므로 가와 나의 지름 합도 가와 나의 반지름 합의 두 배이다. 따라서 가와 나의 반지름 합은 ${div(dAB, 2)}이다. 이제 세 기록을 모두 반지름의 합으로 비교할 수 있다.`,
          "가와 나의 지름 합을 반지름 합으로 바꾸었다.",
          "두 원의 지름을 하나씩 반으로 줄이는 그림으로 설명해도 된다.",
          "나머지 반지름 기록까지 모두 반으로 줄였다.",
        ),
        mark(
          `세 기록을 더하면 ${add(ab, bc, ca)}이고 각 원의 반지름이 두 번씩 들어 있다. 가, 나, 다를 한 번씩 더한 길이는 ${div(ab + bc + ca, 2)}이다.`,
          "각 원이 기록에 두 번씩 들어 있음을 확인했다.",
          "원마다 기록에 쓰인 횟수를 표에 표시해도 된다.",
          "세 기록의 합이 세 원의 반지름 합이라고 생각했다.",
        ),
        mark(
          `세 반지름의 합에서 나와 다를 빼면 가는 ${sub(sum, bc)}이다. 같은 방법으로 나는 ${sub(sum, ca)}, 다는 ${sub(sum, ab)}이다. 두 원씩 더하면 처음의 세 반지름 기록이 모두 맞고, 반지름이 긴 원부터 크기가 크다.`,
          "한 원의 반지름을 대응하는 짝의 합을 사용해 구했다.",
          "한 원을 구한 뒤 그 원이 들어 있는 짝의 합에서 빼도 된다.",
          "가를 구할 때 가를 포함한 짝의 합을 뺐다.",
        ),
      ];
    },
    solve([dAB, bc, ca]) {
      const max = Math.max(dAB, bc, ca);
      const [a, b, c] = only(
        range(1, max).flatMap((a) =>
          range(1, max).flatMap((b) => {
            const c = bc - b;
            return c > 0 && 2 * (a + b) === dAB && c + a === ca
              ? [[a, b, c]]
              : [];
          }),
        ),
      );
      requireCondition(new Set([a, b, c]).size === 3);
      const sum = a + b + c;
      return [
        [a, b, c],
        [
          [div(dAB, 2)],
          [add(a + b, bc, ca), div(2 * sum, 2)],
          [sub(sum, bc), sub(sum, ca), sub(sum, a + b)],
        ],
      ];
    },
  }),
];
