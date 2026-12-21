import {
  add,
  cm,
  div,
  family,
  mark,
  mul,
  n,
  only,
  p,
  point,
  range,
  requireCondition,
  segment,
  sub,
} from "./shared";

export const partFamilies = [
  family({
    key: "three-lengths-in-one-trace",
    lesson: 1,
    difficulty: "심화하",
    title: "지름에 이어 그은 반지름의 길이",
    insight:
      "지름 한 개와 반지름 한 개의 길이 합을 같은 세 몫으로 나누어 각 선분을 찾는다.",
    prerequisites: [p.segment, p.equalShare],
    prompt: `원의 중심은 ${point("O")}이고 점 ${point("A")}, ${point("B")}, ${point("C")}는 원 위에 있다. 선분 ${segment("AB")}는 중심을 지나고 ${point("C")}는 그 선분 위에 있지 않다. 길이를 재어 보니 ${segment("OB")}와 ${segment("OC")}의 길이가 같다. ${segment("AB")}와 ${segment("OC")}를 그리는 데 쓴 선의 길이를 더하면 $@\\,\\mathrm{cm}$이다. 어느 선분이 지름이고 어느 선분이 반지름인지 그 까닭을 쓰고, 각각의 길이를 구하시오.`,
    editions: [[12], [18], [21], [27]],
    answer: ([r, d]: readonly number[]) =>
      `${segment("AB")}는 길이가 ${cm(d)}인 지름이고, ${segment("OC")}는 길이가 ${cm(r)}인 반지름이다.`,
    explain([total]) {
      const r = total / 3;
      return [
        [r, 2 * r],
        mark(
          `${segment("AB")}는 원 위의 두 점을 잇고 중심 ${point("O")}를 지나므로 지름이다. ${segment("OC")}는 중심과 원 위의 점을 이으므로 반지름이다.`,
          "두 선분 중 하나를 근거와 함께 구별했다.",
          "두 선분의 양 끝과 중심이 놓인 위치를 표시해도 된다.",
          "원 위의 점 한 개만 닿아도 지름이라고 했다.",
        ),
        mark(
          `중심에서 ${segment("AB")}를 나누면 같은 길이인 ${segment("AO")}와 ${segment("OB")}가 된다. ${segment("OC")}의 길이는 ${segment("OB")}와 같다고 주어졌다. 따라서 ${segment("AB")}와 ${segment("OC")}의 길이 합은 반지름 ${n(3)}개를 더한 ${cm(total)}이다.`,
          "지름을 같은 두 반지름으로 나누었다.",
          "반지름을 길이가 같은 막대 세 개로 나타내도 된다.",
          "지름과 반지름이 한 개씩이어서 반으로 나눈다고 했다.",
        ),
        mark(
          `따라서 반지름은 ${div(total, 3)}으로 ${cm(r)}이다. 지름은 그 두 몫을 이어 ${mul(r, 2)}이므로 ${cm(r * 2)}이다.`,
          "한 선분의 길이를 바르게 구했다.",
          "세 반지름 길이를 더해 전체로 되돌아가는지 확인해도 된다.",
          "나눈 몫을 지름의 길이로 바로 썼다.",
        ),
      ];
    },
    solve([total]) {
      const r = only(
        range(1, total).filter((length) => length + length + length === total),
      );
      return [
        [r, r + r],
        [
          [segment("AB"), segment("OC")],
          [segment("AO"), segment("OB"), n(3)],
          [div(total, 3), mul(r, 2)],
        ],
      ];
    },
  }),
  family({
    key: "longer-line-past-the-rim",
    lesson: 1,
    difficulty: "심화하",
    title: "테두리 밖까지 이어진 선분",
    insight:
      "중심을 지나기만 하는 선분과 두 끝도 원 위에 있는 선분을 구별한다.",
    prerequisites: [p.line, p.ruler],
    prompt: `한 원의 중심은 ${point("O")}이다. 자와 원이 만나는 점은 ${point("A")}와 ${point("B")}뿐이다. 자 위에는 왼쪽부터 ${point("A")}, ${point("O")}, ${point("B")}, ${point("C")}가 이 순서로 놓여 있다. ${point("A")}와 ${point("B")}는 각각 $@$와 $@$ 눈금, ${point("C")}는 $@$ 눈금에 있다. 눈금 한 칸은 ${cm(1)}이다. ${segment("AB")}와 ${segment("AC")} 중 지름을 고르고 두 선분의 길이와 더 긴 선분이 지름인지 판단한 까닭을 쓰시오.`,
    editions: [
      [2, 10, 13],
      [4, 14, 18],
      [3, 15, 20],
      [5, 19, 25],
    ],
    answer: ([d, longer]: readonly number[]) =>
      `지름은 길이가 ${cm(d)}인 ${segment("AB")}이다. 더 긴 ${segment("AC")}의 길이는 ${cm(longer)}이며 지름이 아니다.`,
    explain([a, b, c]) {
      return [
        [b - a, c - a],
        mark(
          `${point("A")}와 ${point("B")}는 원과 자가 만나는 두 점이고 그 사이에 중심 ${point("O")}가 있다. 따라서 ${segment("AB")}는 지름이다.`,
          "지름의 두 끝이 원 위에 있음을 밝혔다.",
          "왼쪽 끝에서 오른쪽 끝까지 가는 길에 중심이 있음을 표시해도 된다.",
          "한쪽 끝이 원 위에 있는 것만 확인했다.",
        ),
        mark(
          `두 선분은 모두 ${point("A")}에서 시작한다. 끝 눈금에서 시작 눈금을 빼면 ${segment("AB")}는 ${sub(b, a)}으로 ${cm(b - a)}, ${segment("AC")}는 ${sub(c, a)}으로 ${cm(c - a)}이다.`,
          "한 선분의 길이를 바르게 구했다.",
          "시작 눈금부터 끝 눈금까지 한 칸씩 세어도 된다.",
          "끝 눈금을 바로 길이로 읽었다.",
        ),
        mark(
          `${point("C")}는 ${point("B")}보다 오른쪽이라 ${segment("AC")}가 더 길다. 이 선분도 중심을 지나지만 ${point("C")}는 원 위의 점이 아니므로 지름이 될 수 없다.`,
          "긴 쪽의 끝점이 원 위에 있는지 확인했다.",
          `${point("C")}가 원 밖이므로 지름이 될 수 없다고 설명해도 된다.`,
          "중심을 지난다는 조건만 보고 지름이라고 했다.",
        ),
      ];
    },
    solve([a, b, c]) {
      requireCondition(a < b && b < c && (b - a) % 2 === 0);
      return [
        [b - a, b - a + (c - b)],
        [
          [segment("AB"), point("O")],
          [sub(b, a), sub(c, a)],
          [point("C"), "원 위의 점이 아니므로"],
        ],
      ];
    },
  }),
  family({
    key: "midpoint-on-shifted-ruler",
    lesson: 1,
    difficulty: "심화중",
    title: "영 눈금에서 시작하지 않는 지름",
    insight:
      "끝 눈금과 길이를 구별하고, 같은 길이의 두 반지름으로 중심 눈금을 복원해 잘못 붙인 표시를 옮긴다.",
    prerequisites: [p.ruler, p.equalShare],
    prompt: `원의 지름인 선분 ${segment("AB")}를 자에 맞췄더니 왼쪽 끝 ${point("A")}는 $@$ 눈금이고 오른쪽 끝 ${point("B")}는 $@$ 눈금이었다. 눈금 한 칸은 ${cm(1)}이다. 중심을 표시하는 딱지는 $@$ 눈금에 잘못 붙어 있다. 딱지를 어느 방향으로 몇 칸 옮겨야 하는지와 반지름의 길이를 구하시오.`,
    editions: [
      [4, 18, 9],
      [6, 22, 17],
      [3, 21, 8],
      [7, 27, 20],
    ],
    answer: ([r, center, old]: readonly number[]) =>
      `딱지를 ${old < center ? "오른쪽" : "왼쪽"}으로 ${n(Math.abs(center - old))}칸 옮겨 ${n(center)} 눈금에 놓는다. 반지름은 ${cm(r)}이다.`,
    explain([a, b, old]) {
      const d = b - a;
      const r = d / 2;
      const center = a + r;
      return [
        [r, center, old],
        mark(
          `눈금은 ${n(a)}에서 시작한다. 그러므로 지름의 길이는 마지막 눈금에서 처음 눈금을 뺀 ${sub(b, a)}으로 ${cm(d)}이다.`,
          "두 눈금의 차를 지름으로 읽었다.",
          "두 끝 사이의 칸 수를 세어도 된다.",
          "오른쪽 끝의 눈금을 지름으로 읽었다.",
        ),
        mark(
          `지름은 중심에서 같은 길이의 두 반지름으로 나뉜다. 한 쪽의 길이는 ${div(d, 2)}으로 ${cm(r)}이다. 왼쪽 끝에서 ${n(r)}칸 오른쪽으로 가면 ${add(a, r)} 눈금이고 양 끝에서 거리가 같다.`,
          "지름의 절반을 구했다.",
          "오른쪽 끝의 눈금에서 반지름만큼 빼도 된다.",
          "반지름의 길이를 그대로 중심 눈금으로 썼다.",
        ),
        mark(
          `딱지는 ${n(old)} 눈금에 있고 중심은 ${n(center)} 눈금에 있다. 큰 눈금에서 작은 눈금을 빼면 ${sub(Math.max(center, old), Math.min(center, old))}이다. 중심이 있는 ${old < center ? "오른쪽" : "왼쪽"}으로 그 칸 수만큼 옮긴다.`,
          "옮기는 방향이나 칸 수 중 하나를 구했다.",
          "딱지에서 중심까지 칸을 짚어가며 세어도 된다.",
          "중심에서 딱지 쪽으로 가는 방향을 썼다.",
        ),
      ];
    },
    solve([a, b, old]) {
      const center = only(range(a + 1, b - 1).filter((x) => x - a === b - x));
      requireCondition(old !== center);
      return [
        [b - center, center, old],
        [
          [sub(b, a)],
          [div(b - a, 2), add(a, center - a)],
          [sub(Math.max(center, old), Math.min(center, old))],
        ],
      ];
    },
  }),
  family({
    key: "cancel-the-common-ink",
    lesson: 1,
    difficulty: "심화중",
    title: "두 색의 선을 같은 반지름으로 비교하기",
    insight:
      "두 색에 공통인 반지름과 남은 부분을 각각 지워 보아 색 사이의 사용량 차를 복원한다.",
    prerequisites: [p.segment, p.line, p.ruler],
    prompt: `원 위의 세 점 ${point("A")}, ${point("B")}, ${point("C")} 중 ${segment("AB")}는 지름이고 ${point("C")}는 그 지름 위에 있지 않다. 중심 ${point("O")}와 점 ${point("B")} 사이에 점 ${point("P")}가 있고 ${segment("PB")}의 길이는 $@\\,\\mathrm{cm}$이다. 빨간 선은 ${segment("AO")}와 ${segment("AB")}, 파란 선은 ${segment("OC")}와 ${segment("OP")}이다. 두 색에서 ${segment("AO")}와 ${segment("OC")}의 길이는 같다. 같은 곳에 그은 선도 선분마다 길이를 따로 잰다. 빨간 선 두 길이의 합이 파란 선 두 길이의 합보다 $@\\,\\mathrm{cm}$ 길다. 이 원의 반지름과 ${segment("OP")}의 길이를 구하시오.`,
    editions: [
      [2, 7],
      [3, 10],
      [1, 9],
      [4, 13],
    ],
    answer: ([r, op]: readonly number[]) =>
      `반지름은 ${cm(r)}이고 ${segment("OP")}의 길이는 ${cm(op)}이다.`,
    explain([tail, diff]) {
      const r = diff - tail;
      return [
        [r, r - tail],
        mark(
          `빨간 ${segment("AO")}와 파란 ${segment("OC")}는 각각 중심과 원 위의 점을 이은 반지름이다. 두 길이가 같다고 주어졌으므로 두 색에서 이 길이를 하나씩 빼어 비교해도 차는 ${cm(diff)} 그대로이다.`,
          "두 색에 같은 길이의 반지름이 하나씩 있음을 밝혔다.",
          "같은 길이의 띠 두 개로 나타내어 한 개씩 내려도 된다.",
          "두 반지름의 길이가 다르다고 했다.",
        ),
        mark(
          `남은 빨간 ${segment("AB")}는 ${segment("AO")}, ${segment("OP")}, ${segment("PB")}를 이어 놓은 길이다. 남은 파란 ${segment("OP")}를 빼면 차에는 반지름 ${segment("AO")}와 ${segment("PB")}만 남으므로 반지름은 ${sub(diff, tail)}으로 ${cm(r)}이다.`,
          "지름과 남은 파란 선 사이의 차를 두 조각으로 표현했다.",
          "빨간 선 합을 반지름 세 개로 먼저 나타내도 된다.",
          "색 사이의 차 전체를 반지름으로 삼았다.",
        ),
        mark(
          `${segment("OB")}도 반지름이다. 그 길이 중 ${segment("PB")} 길이를 빼면 ${segment("OP")}는 ${sub(r, tail)}으로 ${cm(r - tail)}이다. 차로 남은 두 조각을 다시 더하면 ${add(r, tail)}으로 처음 조건과 맞는다.`,
          `${segment("OB")} 길이에서 끝 조각을 빼야 한다고 판단했다.`,
          `${segment("OP")}와 ${segment("PB")}의 합을 반지름과 비교해도 된다.`,
          "끝 조각을 한 번 더 더했다.",
        ),
      ];
    },
    solve([tail, diff]) {
      const r = only(
        range(tail + 1, diff).filter((x) => 3 * x - (x + (x - tail)) === diff),
      );
      return [
        [r, r - tail],
        [
          [segment("AO"), segment("OC"), cm(diff)],
          [segment("PB"), sub(diff, tail)],
          [sub(r, tail), add(r, tail)],
        ],
      ];
    },
  }),
  family({
    key: "two-diameters-share-an-end",
    lesson: 1,
    difficulty: "심화상",
    title: "한 끝점을 공유하는 왼쪽 원과 오른쪽 원",
    insight:
      "한 직선에서 두 지름을 이어 전체로 보고, 지름의 차를 덜어 같은 몫으로 나눈 뒤 중심 사이를 구한다.",
    prerequisites: [p.line, p.equalShare, p.ruler],
    prompt: `직선 위에서 왼쪽부터 ${point("A")}, ${point("O")}, ${point("B")}, ${point("P")}, ${point("C")}가 차례로 놓여 있다. 왼쪽 원의 중심이 ${point("O")}이고 지름은 ${segment("AB")}이다. 오른쪽 원의 중심이 ${point("P")}이고 지름은 ${segment("BC")}이다. ${segment("AC")}의 길이는 $@\\,\\mathrm{cm}$이고, 오른쪽 지름은 왼쪽 지름보다 $@\\,\\mathrm{cm}$ 더 길다. 두 원의 반지름을 왼쪽부터 구하고 두 중심 사이의 거리도 구하시오.`,
    editions: [
      [24, 4],
      [32, 8],
      [36, 12],
      [44, 16],
    ],
    answer: ([left, right]: readonly number[]) =>
      `왼쪽 원의 반지름은 ${cm(left)}, 오른쪽 원의 반지름은 ${cm(right)}이고 두 중심 사이는 ${cm(left + right)}이다.`,
    explain([span, gap]) {
      const d = (span - gap) / 2;
      const left = d / 2;
      const right = (d + gap) / 2;
      return [
        [left, right],
        mark(
          `${point("B")}에서 두 지름이 만나므로 ${segment("AC")}는 두 지름의 합이다. 오른쪽에서 더 긴 부분 ${cm(gap)}를 덜면 ${sub(span, gap)}으로 왼쪽 지름과 같은 길이 두 개가 남는다.`,
          "두 지름의 합이 양쪽 끝까지의 길이임을 밝혔다.",
          "길이 막대 두 개에서 큰 막대의 초과분을 가려도 된다.",
          "전체에서 지름의 차를 빼지 않고 바로 반으로 나눴다.",
        ),
        mark(
          `왼쪽 지름은 ${div(span - gap, 2)}이고 오른쪽 지름은 ${add(d, gap)}이다. 각 지름을 중심에서 두 같은 부분으로 나누면 왼쪽 반지름은 ${div(d, 2)}, 오른쪽 반지름은 ${div(d + gap, 2)}이다. 길이의 단위는 센티미터이다.`,
          "한 원의 지름과 반지름을 바르게 구했다.",
          "두 지름의 차가 반지름 차의 두 배라는 관계로 먼저 반지름을 구해도 된다.",
          "지름의 차를 반지름의 차와 같다고 보았다.",
        ),
        mark(
          `${point("B")}는 두 중심 사이에 있다. ${segment("OB")}와 ${segment("BP")}는 각 원에서 반지름이므로 두 중심 사이의 거리는 ${add(left, right)}으로 ${cm(left + right)}이다.`,
          "두 중심 사이를 두 선분으로 나누어 보았다.",
          `${segment("AC")}에서 양쪽 바깥 반지름을 하나씩 빼도 된다.`,
          "한쪽 지름에 다른 쪽 반지름을 더했다.",
        ),
      ];
    },
    solve([span, gap]) {
      const [left, right] = only(
        range(1, span).flatMap((left) =>
          range(left + 1, span)
            .filter(
              (right) =>
                2 * left + 2 * right === span && 2 * right - 2 * left === gap,
            )
            .map((right) => [left, right] as const),
        ),
      );
      return [
        [left, right],
        [
          [sub(span, gap)],
          [div(2 * left, 2), div(2 * right, 2)],
          [segment("OB"), segment("BP"), add(left, right)],
        ],
      ];
    },
  }),
  family({
    key: "cutting-roles-for-two-tapes",
    lesson: 1,
    difficulty: "심화상",
    title: "두 종이띠에 지름과 반지름 나누어 담기",
    insight:
      "한 띠에는 지름 하나, 다른 띠에는 반지름 세 개가 들어갈 때 두 역할 배치별로 가장 큰 길이를 찾는다.",
    prerequisites: [p.inverse, p.remainder],
    prompt:
      "종이띠 가의 길이는 $@\\,\\mathrm{cm}$, 나의 길이는 $@\\,\\mathrm{cm}$이다. 한 원에 붙일 지름 모형 한 조각과 길이가 같은 반지름 모형 세 조각을 자른다. 띠의 너비는 그대로 두고 길이 방향으로 조각을 잇달아 자른다. 같은 띠에서 두 종류를 섞어 자르거나 남은 띠를 이어 붙이지 않는다. 반지름은 센티미터로 나타냈을 때 자연수이다. 만들 수 있는 가장 긴 반지름과 지름의 길이, 각 모형에 쓸 띠, 두 띠에 남는 길이를 구하시오.",
    editions: [
      [18, 22],
      [27, 21],
      [23, 38],
      [39, 29],
    ],
    answer: ([r, role, leftA, leftB]: readonly number[]) =>
      `반지름은 ${cm(r)}, 지름은 ${cm(2 * r)}이다. ${role === 0 ? "가" : "나"}에서 지름을, ${role === 0 ? "나" : "가"}에서 반지름을 자르면 가에 ${cm(leftA)}, 나에 ${cm(leftB)}가 남는다.`,
    explain([a, b]) {
      const limitA = Math.min(Math.floor(a / 2), Math.floor(b / 3));
      const limitB = Math.min(Math.floor(b / 2), Math.floor(a / 3));
      const [r, role, useA, useB] =
        limitA > limitB
          ? [limitA, 0, 2 * limitA, 3 * limitA]
          : [limitB, 1, 3 * limitB, 2 * limitB];
      const bound = (
        diameterTape: number,
        radiusTape: number,
        label: "가" | "나",
      ) => {
        const half = Math.floor(diameterTape / 2);
        const third = Math.floor(radiusTape / 3);
        return `${label}에서 지름을 자를 때 지름 쪽에는 ${mul(half, 2)}까지 들어가고 그다음인 ${mul(half + 1, 2)}는 띠보다 길다. 반지름 쪽에는 ${mul(third, 3)}까지 들어가고 그다음인 ${mul(third + 1, 3)}은 띠보다 길다. 각각이 허락하는 반지름의 끝값 ${n(half)}, ${n(third)} 중 작은 값 ${cm(Math.min(half, third))}까지 두 조건을 함께 만족한다.`;
      };
      return [
        [r, role, a - useA, b - useB],
        mark(
          "지름은 같은 반지름 두 개를 이은 길이이다. 따라서 지름용 띠에는 반지름 두 개분, 다른 띠에는 반지름 세 개분이 맞아야 한다. 가능한 역할 배치는 가에서 지름을 자르는 경우와 나에서 지름을 자르는 경우뿐이다.",
          "띠 하나에 필요한 반지름 수를 구했다.",
          "지름을 반지름 길이의 조각 두 개를 붙인 모양으로 나타내도 된다.",
          "지름용 띠에도 반지름 한 조각분만 넣었다.",
        ),
        mark(
          `${bound(a, b, "가")} ${bound(b, a, "나")} ${cm(r)}가 두 경우 중 더 큰 끝값이다.`,
          "한 가지 배치에서 가능한 가장 긴 반지름을 구했다.",
          "두 배치에서 들어가는 반지름 길이를 큰 것부터 시험해도 된다.",
          "두 띠 중 한쪽에만 들어가는 반지름을 골랐다.",
        ),
        mark(
          `결정한 배치에서 가는 ${cm(useA)}, 나는 ${cm(useB)}를 쓴다. 가의 남는 길이는 ${sub(a, useA)}이고 나의 남는 길이는 ${sub(b, useB)}이다. 두 띠에 각 조각이 실제로 들어가므로 이 길이로 만들 수 있다.`,
          "정한 역할에 맞춰 한 띠의 남는 길이를 구했다.",
          "띠에 조각을 차례로 표시하여 마지막 조각 뒤 길이를 재어도 된다.",
          "남는 길이에 다른 띠에서 자른 조각을 적용했다.",
        ),
      ];
    },
    solve([a, b]) {
      const plans = range(1, Math.max(a, b)).flatMap((r) =>
        [
          [r, 0, a - 2 * r, b - 3 * r],
          [r, 1, a - 3 * r, b - 2 * r],
        ].filter(([, , x, y]) => x >= 0 && y >= 0),
      );
      const r = Math.max(...plans.map(([value]) => value));
      const chosen = only(plans.filter(([value]) => value === r));
      return [
        chosen,
        [
          ["두 개분", "세 개분"],
          [cm(r), mul(Math.floor(a / 2) + 1, 2), mul(Math.floor(b / 2) + 1, 2)],
          [sub(a, a - chosen[2]), sub(b, b - chosen[3])],
        ],
      ];
    },
  }),
];
