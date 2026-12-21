import {
  cm,
  div,
  earlier,
  eq,
  lesson,
  m,
  mul,
  nums,
  only,
  range,
  solidConcept,
} from "./shared";

const family = lesson(2);
const square = earlier.square;
const area = earlier.squareArea;

export const cubes = [
  family({
    key: "uncovered-cube-face",
    tier: "lower",
    title: "빈 두 면을 앞서 붙인 정사각형 조각으로 채우기",
    insight:
      "이미 덮은 네 면의 단위 조각 수에서 한 면의 조각 수를 얻고, 같은 정사각형 두 면에 이를 옮긴다.",
    prerequisites: [area, earlier.exact],
    prompt:
      "한 변이 $1$ cm인 정사각형 조각을 자르지 않고 정육면체 상자의 서로 다른 네 면에 빈틈없이 붙이는 데 $@$장이 들었다. 아직 덮지 않은 면에도 같은 방식으로 붙인다. 더 필요한 조각 수와 상자의 한 모서리 길이를 구하시오.",
    editions: [[36], [64], [100], [144]],
    rubric: [
      [
        "정육면체의 면 넓이가 모두 같음을 밝혔다.",
        "완성한 네 면을 겹쳐 한 면 분량의 묶음을 확인한다.",
        "이미 붙인 조각 수가 상자 한 면의 조각 수라고 보았다.",
      ],
      [
        "남은 면의 개수를 구했다.",
        "여섯 면에 필요한 수에서 이미 붙인 수를 뺀다.",
        "남은 조각 수가 전체 면의 수와 같다고 보았다.",
      ],
      [
        "모서리 길이를 찾았으나 같은 줄과 칸 수를 설명하지 않았다.",
        "정사각형 조각을 같은 수의 줄과 칸으로 직접 배열한다.",
        "한 면의 조각 수를 그대로 모서리 길이로 삼았다.",
      ],
    ],
    explain([n]) {
      const one = n / 4,
        edge = Math.sqrt(one);
      return [
        `조각 ${m(2 * one)}장, 모서리 ${cm(edge)}`,
        `정육면체의 여섯 면은 크기가 같은 정사각형이다. 이미 덮은 네 면에는 각각 ${div(n, 4)}장씩 붙였다.`,
        `덮지 않은 면은 $6-4=2$개이므로 조각이 ${mul(one, 2)}장 더 필요하다.`,
        `한 면의 줄 수와 한 줄에 있는 조각 수는 같다. ${mul(edge, edge)}이므로 ${m(edge)}줄에 ${m(edge)}장씩 놓인다. 조각 한 장의 한 변이 $1$ cm이므로 상자의 한 모서리는 ${cm(edge)}이다.`,
      ];
    },
    check([n]) {
      const edge = only(range(1, n).filter((k) => k * k * 4 === n));
      return [
        `조각 ${m(2 * edge * edge)}장, 모서리 ${cm(edge)}`,
        div(n, 4),
        mul(edge * edge, 2),
        mul(edge, edge),
      ];
    },
  }),
  family({
    key: "square-shell-expansion",
    tier: "lower",
    title: "정육면체의 한 면에서 늘어난 테두리와 전체 모서리",
    insight:
      "각 모서리가 같은 만큼 늘어날 때 한 면의 둘레 증가를 네 변에 나누고, 전체의 실제 증가량으로 연결한다.",
    prerequisites: [earlier.perimeter, square],
    prompt:
      "기존 정육면체와 그보다 큰 새 정육면체가 있다. 두 정육면체에서 정사각형 한 면씩을 골라 둘레를 비교했더니 새것의 한 면 둘레가 $@$ cm 더 길었다. 기존 정육면체의 모서리는 $@$ cm이다. 새 정육면체의 한 모서리 길이와 두 정육면체의 전체 모서리 길이 합의 차를 구하시오.",
    editions: [
      [8, 5],
      [12, 8],
      [20, 6],
      [28, 9],
    ],
    rubric: [
      [
        "한 면에 변이 네 개 있음을 밝혔다.",
        "두 정사각형의 대응하는 변을 한 변씩 나란히 비교한다.",
        "둘레 차가 한 모서리에서만 생긴다고 보았다.",
      ],
      [
        "한 모서리의 증가량을 구했다.",
        "기존 면의 둘레에 차를 더한 뒤 네 등분한다.",
        "기존 모서리 길이에 둘레 차를 더했다.",
      ],
      [
        "모서리 열두 개에 같은 증가가 있음을 밝혔다.",
        "두 정육면체의 전체 모서리 길이 합을 각각 계산한 뒤 뺀다.",
        "여섯 면마다 둘레 차를 더해 공유 모서리를 두 번 셌다.",
      ],
    ],
    explain([gap, old]) {
      const diff = gap / 4;
      return [
        `새 모서리 ${cm(old + diff)}, 전체 길이 차 ${cm(diff * 12)}`,
        `두 면은 모두 정사각형이다. 네 변의 길이가 같은 양만큼 늘었으므로 한 변의 증가량은 ${div(gap, 4)} cm이다.`,
        `정육면체는 모서리 길이가 모두 같으므로 새 정육면체의 모서리 하나는 ${eq(old + "+" + diff, old + diff)} cm이다.`,
        `실제 모서리는 한 정육면체에 열두 개이다. 각각 ${cm(diff)}씩 늘었으므로 전체 길이 차는 ${mul(diff, 12)} cm이다.`,
      ];
    },
    check([gap, old]) {
      const edge = only(
        range(old + 1, old + gap).filter((k) => 4 * k === 4 * old + gap),
      );
      return [
        `새 모서리 ${cm(edge)}, 전체 길이 차 ${cm(12 * edge - 12 * old)}`,
        div(gap, 4),
        eq(old + "+" + (edge - old), edge),
        mul(edge - old, 12),
      ];
    },
  }),
  family({
    key: "mixed-cube-shipment",
    tier: "middle",
    title: "모서리띠 기록으로 두 크기 정육면체의 수 구하기",
    insight:
      "작은 정육면체만 있다고 가정한 뒤, 큰 상자 하나로 바꿀 때 띠 길이가 얼마나 늘어나는지 찾아 개수를 복원한다.",
    prerequisites: [solidConcept(1, 5), earlier.inverse],
    prompt:
      "작은 정육면체의 모서리는 $@$ cm, 큰 정육면체의 모서리는 $@$ cm이다. 두 크기의 상자 $@$개에서 모든 모서리에 띠를 한 줄씩 붙였더니 총 $@$ cm가 들었다. 크기마다 몇 개 있었는지 설명하시오.",
    editions: [
      [3, 5, 6, 264],
      [4, 7, 7, 480],
      [5, 9, 8, 624],
      [3, 8, 9, 684],
    ],
    rubric: [
      [
        "두 크기 중 한 상자의 전체 띠 길이를 계산했다.",
        "한 방향의 띠에 대해 세 방향에서 각각 네 줄씩 듦을 설명한다.",
        "면 여섯 개의 둘레를 그대로 합했다.",
      ],
      [
        "작은 상자만 쓸 때의 기준 길이를 구했다.",
        "큰 상자만 쓸 때의 기준에서 작은 것으로 바꿀 때 줄어드는 길이를 구한다.",
        "상자 하나를 바꿀 때의 차를 모서리 한 개의 차와 같다고 보았다.",
      ],
      [
        "큰 상자 수를 구했다.",
        "가능한 작은 상자 수별 전체 길이를 표로 비교한다.",
        "띠 길이의 차를 전체 상자 수로 나누었다.",
      ],
    ],
    explain([a, b, n, total]) {
      const base = 12 * a * n,
        extra = 12 * (b - a),
        large = (total - base) / extra;
      return [
        `작은 상자 ${m(n - large)}개, 큰 상자 ${m(large)}개`,
        `정육면체마다 모서리가 열두 개이고 각각 길이가 같다. 한 상자에 붙인 띠는 작은 것이 ${mul(a, 12)} cm, 큰 것이 ${mul(b, 12)} cm이다.`,
        `모두 작은 상자라면 ${mul(12 * a, n)} cm가 든다. 한 상자를 큰 것으로 바꾸면 ${eq(12 * b + "-" + 12 * a, extra)} cm씩 늘어난다. 실제로는 기준보다 ${eq(total + "-" + base, total - base)} cm 더 들었다.`,
        `따라서 큰 상자는 ${div(total - base, extra)}개이고 작은 상자는 ${eq(n + "-" + large, n - large)}개이다. 큰 상자 하나마다 늘어나는 길이가 같으므로 이 수가 하나로 정해진다.`,
      ];
    },
    check([a, b, n, total]) {
      const small = only(
        range(0, n).filter((k) => 12 * (a * k + b * (n - k)) === total),
      );
      return [
        `작은 상자 ${m(small)}개, 큰 상자 ${m(n - small)}개`,
        mul(b, 12),
        eq(12 * b + "-" + 12 * a, 12 * (b - a)),
        eq(n + "-" + (n - small), small),
      ];
    },
  }),
  family({
    key: "two-cube-mosaics",
    tier: "middle",
    title: "서로 다른 크기의 면을 덮은 조각 수 차이",
    insight:
      "큰 정사각형에서 작은 정사각형을 한 모서리에 맞춰 빼고 남는 한 줄과 한 칸에서 원래 길이를 복원한다.",
    prerequisites: [area, earlier.inverse],
    prompt:
      "작은 정육면체와 큰 정육면체의 한 면씩을 $1$ cm 정사각형 조각으로 빈틈없이 덮었다. 큰 정육면체의 모서리는 작은 것보다 $1$ cm 길고 큰 쪽의 한 면에 조각이 $@$장 더 들었다. 두 정육면체의 한 모서리 길이를 각각 구하시오.",
    editions: [[9], [13], [17], [23]],
    rubric: [
      [
        "두 면을 정사각형 모눈으로 보고 한 줄 차이임을 밝혔다.",
        "작은 면을 큰 면의 한 귀퉁이에 겹쳐 놓은 모눈을 그린다.",
        "큰 면에서 한 줄만 생긴다고 보았다.",
      ],
      [
        "두 띠의 끝에서 조각 하나가 겹침을 파악했다.",
        "작은 정사각형 양옆의 같은 길이 띠 둘과 모퉁이 한 장으로 나눈다.",
        "두 띠에서 같은 모퉁이를 두 번 셌다.",
      ],
      [
        "작은 모서리 길이를 맞게 구했다.",
        "두 변의 길이를 차례로 시험해 제곱들의 차가 맞는지 확인한다.",
        "조각 수의 차를 그대로 모서리 길이의 차로 보았다.",
      ],
    ],
    explain([gap]) {
      const small = (gap - 1) / 2;
      return [
        `작은 모서리 ${cm(small)}, 큰 모서리 ${cm(small + 1)}`,
        "정육면체의 면은 정사각형이다. 작은 쪽 한 면을 큰 쪽의 한 꼭짓점과 그 양쪽 변에 맞추면 큰 쪽의 오른쪽에 한 칸, 위쪽에 한 줄이 더 있다.",
        `늘어난 조각에서 오른쪽 위 모퉁이 한 장을 빼면 작은 변과 같은 길이의 띠가 두 개 남는다. 그 두 띠는 모두 ${eq(gap + "-1", gap - 1)}장이다.`,
        `한 띠에는 ${div(gap - 1, 2)}장이 있으므로 작은 모서리는 ${cm(small)}이다. 큰 모서리는 ${eq(small + "+1", small + 1)} cm이다.`,
      ];
    },
    check([gap]) {
      const small = only(
        range(1, gap).filter((k) => (k + 1) * (k + 1) - k * k === gap),
      );
      return [
        `작은 모서리 ${cm(small)}, 큰 모서리 ${cm(small + 1)}`,
        "한 칸, 위쪽에 한 줄",
        eq(gap + "-1", 2 * small),
        div(2 * small, 2),
      ];
    },
  }),
  family({
    key: "mosaic-and-wire-ledgers",
    tier: "high",
    title: "제작 장부 두 줄을 함께 맞추는 정육면체 한 쌍",
    insight:
      "전체 모서리띠에서 두 변의 합을 복원하고, 서로 다른 자연수 짝을 빠짐없이 만들어 모자이크 장수로 거른다.",
    prerequisites: [area, earlier.perimeter, earlier.exact],
    prompt:
      "모서리가 자연수 cm이며 크기가 서로 다른 두 정육면체를 만들었다. 두 상자의 모서리를 모두 한 번씩 두르는 데 띠 $@$ cm를 썼다. 각 상자에서 한 면씩을 $1$ cm 정사각형 조각으로 빈틈없이 덮는 데 조각을 합하여 $@$장 썼다. 두 모서리 길이를 짧은 순서로 쓰시오.",
    editions: [
      [120, 58],
      [132, 65],
      [144, 90],
      [156, 97],
    ],
    rubric: [
      [
        "두 상자에 각각 모서리가 열두 개 있음을 밝혔다.",
        "한 상자의 한 모서리씩 묶은 같은 길이의 열두 묶음을 생각한다.",
        "띠를 두 상자에 똑같이 나누었다.",
      ],
      [
        "두 변의 합이 맞는 짝을 두 가지 이상 찾았다.",
        "작은 변을 정하고 큰 변이 작은 변보다 큰 범위에서 하나씩 늘린다.",
        "두 변의 순서만 바뀐 짝을 또 세었다.",
      ],
      [
        "한 후보에서 두 정사각형의 조각 수를 계산했다.",
        "장수에서 작은 정사각형의 조각 수를 빼 큰 정사각형에서 필요한 수와 비교한다.",
        "두 변을 합한 길이의 정사각형 하나만 계산했다.",
      ],
    ],
    explain([total, tiles]) {
      const sides = total / 12;
      const pairs = range(1, Math.floor((sides - 1) / 2)).map((a) => [
        a,
        sides - a,
      ]);
      const sums = pairs.map(([a, b]) => a * a + b * b);
      const [x, y] = pairs[sums.indexOf(tiles)];
      return [
        `${cm(x)}, ${cm(y)}`,
        `각 정육면체의 모서리는 열두 개씩이고 한 정육면체 안에서는 길이가 같다. 두 상자에서 한 모서리씩 고른 길이의 합은 ${div(total, 12)} cm이다.`,
        `짧은 모서리를 $1$ cm부터 하나씩 늘리고 긴 모서리를 그만큼 줄이면 가능한 길이 짝은 ${m(pairs.map((p) => "(" + p.join(",") + ")").join(", "))}이다. 이 다음부터는 길이가 같아지거나 이미 쓴 짝의 순서만 바뀐다.`,
        `두 정사각형에서 가로 칸 수에 세로 칸 수를 곱해 더하면 짝 순서대로 ${nums(sums)}장이다. ${eq(x + "\\times" + x + "+" + y + "\\times" + y, tiles)}인 경우만 맞으므로 두 길이는 ${cm(x)}와 ${cm(y)}이다.`,
      ];
    },
    check([total, tiles]) {
      const [x, y] = only(
        range(1, tiles).flatMap((a) =>
          range(a + 1, Math.floor(Math.sqrt(tiles)))
            .filter((b) => a * a + b * b === tiles && 12 * a + 12 * b === total)
            .map((b) => [a, b]),
        ),
      );
      return [
        `${cm(x)}, ${cm(y)}`,
        div(total, 12),
        "(" + x + "," + y + ")",
        eq(x + "\\times" + x + "+" + y + "\\times" + y, tiles),
      ];
    },
  }),
  family({
    key: "least-frame-replacement",
    tier: "high",
    title: "정육면체가 되도록 바꿀 막대의 최소 비용",
    insight:
      "세 방향 중 한 길이를 유지하는 세 후보와 모두 바꾸는 후보를 나누고, 길이에 따라 다른 막대 비용을 비교한다.",
    prerequisites: [solidConcept(1, 5), earlier.multiples, earlier.inverse],
    prompt:
      "세 방향의 모서리가 각각 $1$ cm, $@$ cm, $@$ cm인 직육면체 뼈대가 있다. 새 막대로 모서리 일부를 바꾸어 한 모서리가 $2$ cm 이상인 자연수 cm의 정육면체를 만든다. 기존 길이가 맞는 막대는 그대로 쓰며, 새 막대는 한 개마다 기본 $@$원과 길이 $1$ cm당 $1$원이 든다. 비용을 가장 적게 들이려면 한 모서리가 몇 cm여야 하며 비용은 얼마인지 설명하시오.",
    editions: [
      [3, 7, 1],
      [4, 8, 1],
      [5, 11, 3],
      [6, 10, 5],
    ],
    rubric: [
      [
        "같은 방향의 기존 막대 네 개는 길이가 같음을 밝혔다.",
        "후보 모서리 길이마다 기존 막대를 길이별로 분류한다.",
        "두 방향의 길이가 서로 다른데 같은 정육면체에 남겼다.",
      ],
      [
        "기존 막대를 살리는 비용과 모두 바꾸는 비용 중 하나를 구했다.",
        "허용되는 작은 길이부터 막대 수와 한 개의 비용을 표에 적는다.",
        "새 막대 개수만 비교했다.",
      ],
      [
        "비용을 비교했으나 길이 후보를 모두 따지지 않았다.",
        "새 막대 열두 개를 쓰는 경우는 가장 짧은 허용 길이 따로 보아 하한을 만든다.",
        "제외된 $1$ cm를 답으로 썼다.",
      ],
    ],
    explain([short, long, fee]) {
      const cost2 = (2 + fee) * 12,
        costShort = (short + fee) * 8,
        costLong = (long + fee) * 8;
      const choose = cost2 < costShort ? 2 : short;
      const cost = Math.min(cost2, costShort);
      return [
        `모서리 ${cm(choose)}, ${m(cost)}원`,
        "정육면체의 열두 막대는 길이가 같아야 한다. 주어진 직육면체의 같은 방향 막대는 네 개씩이다. $1$ cm는 허용하지 않으므로 기존 막대를 남길 수 있는 길이는 주어진 두 긴 길이뿐이다.",
        `${cm(short)}와 ${cm(long)}를 택하면 각각 해당 방향의 네 막대를 남겨 여덟 개만 산다. 비용은 각각 ${mul(short + fee, 8)}원, ${mul(long + fee, 8)}원이다.`,
        `그 밖의 길이에서는 열두 개를 모두 사야 하며 길이가 짧을수록 한 개의 값이 싸다. 그중 가장 짧은 $2$ cm의 비용은 ${mul(2 + fee, 12)}원이다. 세 비용 ${nums([costShort, costLong, cost2])}원 중 ${m(cost)}원이 가장 작으므로 ${cm(choose)}를 택한다.`,
      ];
    },
    check([short, long, fee]) {
      const price = (len: number) =>
        (len + fee) * (len === short || len === long ? 8 : 12);
      const candidates = range(2, long + 1);
      const min = Math.min(...candidates.map(price));
      const choice = only(candidates.filter((len) => price(len) === min));
      return [
        `모서리 ${cm(choice)}, ${m(min)}원`,
        "네 개씩",
        mul(short + fee, 8),
        mul(2 + fee, 12),
      ];
    },
  }),
];
