import { diagram } from "./figures";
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
  requireCondition,
  solidConcept,
} from "./shared";

const family = lesson(6);
const rectangle = earlier.rectangle;
const congruent = earlier.congruent;
const cubeNet = solidConcept(5, 1);
const parallel = solidConcept(3, 1);

function strip(a: number, b: number, h: number, top: number, bottom: number) {
  const fig = diagram(),
    widths = [a, b, a, b];
  for (let i = 0, x = 0; i < 4; i++) {
    const w = widths[i],
      depth = w === a ? b : a;
    fig.rectangle(x * 14, 200, w * 14, h * 14, String(i + 1));
    if (i === top)
      fig.rectangle(x * 14, 200 - depth * 14, w * 14, depth * 14, "5");
    if (i === bottom)
      fig.rectangle(x * 14, 200 + h * 14, w * 14, depth * 14, "6");
    x += w;
  }
  return fig.spec;
}

export const boxNets = [
  family({
    key: "missing-strip-width",
    tier: "lower",
    title: "이어 놓은 옆면 띠와 남은 뚜껑의 두 변",
    insight:
      "마주 보는 옆면의 폭이 반복되는 이유를 접어 확인하고, 전체 띠의 가로 길이를 두 종류의 길이로 나눈다.",
    prerequisites: [rectangle, parallel, earlier.inverse],
    prompt:
      "직육면체 전개도에서 옆면 네 장을 순서대로 일렬로 잇는다. 첫째와 셋째 옆면의 폭은 $@$ cm이고 네 장을 이은 띠 전체의 폭은 $@$ cm이다. 띠의 높이는 $@$ cm이다. 첫째 옆면의 윗변에 새로 이을 윗면의 두 변 길이와, 같은 크기의 면 한 장을 더 준비해야 하는 까닭을 설명하시오.",
    editions: [
      [5, 16, 7],
      [7, 22, 8],
      [8, 28, 10],
      [9, 26, 12],
    ],
    rubric: [
      [
        "둘째와 넷째 면의 폭이 같음을 밝혔다.",
        "띠를 세워 앞뒤 및 좌우 면으로 짝지어 본다.",
        "띠의 첫째와 둘째 옆면의 폭이 언제나 같다고 보았다.",
      ],
      [
        "알려진 두 폭의 합을 뺐다.",
        "띠의 폭을 반으로 나누어 다른 폭 하나를 구한다.",
        "남은 두 폭을 한 옆면의 폭으로 답했다.",
      ],
      [
        "윗면의 두 변 중 하나를 옳게 찾았다.",
        "접힌 상자의 위쪽 테두리를 둘레 순서로 읽는다.",
        "띠의 높이를 윗면의 변 길이로 썼다.",
      ],
    ],
    explain([a, total]) {
      const b = total / 2 - a;
      return [
        `윗면 ${cm(a)}와 ${cm(b)}, 아랫면과 합동`,
        "옆면 네 장을 접어 감으면 첫째와 셋째가 마주 보고 둘째와 넷째가 마주 본다. 마주 보는 옆면은 합동이라 둘째와 넷째의 폭이 같다.",
        `첫째와 셋째의 폭을 합하면 ${mul(a, 2)} cm이다. 띠의 전체 폭에서 빼면 둘째와 넷째의 폭의 합은 ${eq(total + "-" + 2 * a, 2 * b)} cm이므로 둘째의 폭은 ${div(2 * b, 2)} cm이다.`,
        `접으면 네 옆면의 윗변이 윗면의 네 변을 이룬다. 따라서 윗면의 이웃한 두 변은 ${cm(a)}와 ${cm(b)}로 정해진다. 아랫면은 이 윗면과 마주 보고 합동이라 같은 면을 한 장 더 준비한다.`,
      ];
    },
    check([a, total]) {
      const b = only(range(1, total).filter((k) => 2 * a + 2 * k === total));
      return [
        `윗면 ${cm(a)}와 ${cm(b)}, 아랫면과 합동`,
        "둘째와 넷째의 폭이 같다",
        div(2 * b, 2),
        cm(a) + "와 " + cm(b),
      ];
    },
  }),
  family({
    key: "equal-area-wrong-panel",
    tier: "lower",
    title: "넓이는 같지만 윗면을 대신할 수 없는 종이",
    insight:
      "넓이 일치와 두 변의 대응 일치를 구별하고, 온전한 맞은편 면과 합동인 교체지를 골라 실제 탭 위치를 정한다.",
    prerequisites: [congruent, earlier.rectangleArea, rectangle],
    prompt:
      "직육면체 전개도에서 윗면이 찢어졌다. 온전한 아랫면의 두 변은 $@$ cm와 $@$ cm이다. 첫째 교체지는 $@$ cm와 $@$ cm, 둘째 교체지는 $@$ cm와 $@$ cm인 직사각형이다. 옆면의 윗변 중 긴 쪽에 교체지를 하나 붙여 윗면을 되살린다. 어느 교체지의 몇 cm인 변을 붙여야 하는지 설명하시오.",
    editions: [
      [3, 8, 4, 6, 8, 3],
      [4, 9, 9, 4, 6, 6],
      [4, 10, 5, 8, 10, 4],
      [5, 12, 12, 5, 6, 10],
    ],
    rubric: [
      [
        "윗면과 아랫면이 서로 마주 봄을 밝혔다.",
        "잃어버린 윗면 본을 아랫면에서 직접 뜬다.",
        "교체지 넓이만 같으면 된다고 했다.",
      ],
      [
        "두 교체지 중 하나의 두 변을 아랫면과 비교했다.",
        "직사각형을 돌려 아랫면 위에 포갤 수 있는지 확인한다.",
        "직사각형을 돌려 쓸 수 없다고 보았다.",
      ],
      [
        "맞는 교체지는 골랐으나 이을 변을 설명하지 않았다.",
        "긴 옆면을 닫을 두 모서리의 실제 길이를 나란히 확인한다.",
        "짧은 변을 긴 옆면에 붙인다고 썼다.",
      ],
    ],
    explain([a, b, p, q, r, s]) {
      const first = Math.min(p, q) === a && Math.max(p, q) === b;
      const choice = first ? "첫째" : "둘째";
      return [
        `${choice} 교체지의 ${cm(b)}인 변`,
        `윗면과 아랫면은 마주 보아 합동이다. 따라서 교체지의 두 변은 ${cm(a)}와 ${cm(b)}여야 한다.`,
        `첫째 넓이는 ${mul(p, q)}, 둘째 넓이는 ${mul(r, s)} 제곱센티미터로 같다. 그러나 두 변이 같은 교체지는 ${choice}뿐이다. 이 종이를 돌려 아랫면에 포개면 네 변이 모두 맞는다.`,
        `접었을 때 옆면들의 윗변이 윗면의 둘레를 이룬다. 긴 옆면의 윗변 길이는 ${cm(b)}이므로 ${choice} 교체지에서 그와 같은 ${cm(b)}인 변을 붙인다.`,
      ];
    },
    check([a, b, p, q, r, s]) {
      const which = only(
        [
          [p, q],
          [r, s],
        ]
          .map((pair, i) => [i, pair] as const)
          .filter(
            ([, pair]) => Math.min(...pair) === a && Math.max(...pair) === b,
          ),
      )[0];
      const choice = which === 0 ? "첫째" : "둘째";
      return [
        `${choice} 교체지의 ${cm(b)}인 변`,
        "마주 보아 합동",
        mul(r, s),
        choice + " 교체지에서",
      ];
    },
  }),
  family({
    key: "asymmetric-strip-clearance",
    tier: "middle",
    title: "위아래 여유가 다른 종이에서 뚜껑 두 장 붙이기",
    insight:
      "붙이는 변의 길이와 종이가 위아래로 더 필요한 길이가 서로 다른 변임을 알아내고, 여유가 다른 두 곳을 따로 판정한다.",
    prerequisites: [rectangle, earlier.limits, cubeNet],
    prompt:
      "직육면체 전개도의 옆면 네 장을 그림처럼 차례로 일렬로 붙였다. $1$번과 $3$번의 폭은 $@$ cm이고 $2$번과 $4$번의 폭은 $@$ cm이다. 옆면 띠의 위쪽 종이 여유는 $@$ cm, 아래쪽 여유는 $@$ cm이다. 윗면은 띠 위에, 아랫면은 띠 아래에 변 전체가 맞닿게 붙이며 두 면은 폭이 다른 옆면에 붙여야 한다. 접어 닫을 수 있는 윗면 이음과 아랫면 이음의 폭을 차례대로 쓰시오.",
    editions: [
      [4, 7, 5, 8],
      [5, 9, 10, 6],
      [6, 8, 7, 8],
      [4, 10, 11, 5],
    ],
    figure: ([a, b]) => strip(a, b, 6, -1, -1),
    rubric: [
      [
        "윗면과 아랫면의 두 변을 알아냈다.",
        "양쪽 뚜껑을 옆면의 위쪽과 아래쪽 테두리에 맞추어 본다.",
        "옆면 높이를 덮개의 두 변에 넣었다.",
      ],
      [
        "한 쪽 여유에서 가능한 붙이는 폭을 구했다.",
        "종이에 닿는 길이와 위아래로 뻗는 길이를 서로 다른 방향으로 표시한다.",
        "붙일 변이 짧으면 종이 여유도 더 적게 든다고 보았다.",
      ],
      [
        "윗면이나 아랫면의 이음 폭을 하나 구했다.",
        "위와 아래를 바꾸어 붙인 두 경우를 각각 종이 여유에 대조한다.",
        "두 이음을 같은 폭에 두었다.",
      ],
    ],
    explain([a, b, top, bottom]) {
      const up = top < b ? b : a,
        down = up === b ? a : b;
      return [
        `윗면 이음 ${cm(up)}, 아랫면 이음 ${cm(down)}`,
        `윗면과 아랫면은 서로 합동이고 나란한 네 옆면의 폭에 맞게 닫혀야 한다. 따라서 두 면의 이웃한 변이 각각 ${cm(a)}와 ${cm(b)}이다.`,
        `폭 ${cm(a)}인 변을 붙이면 붙인 변에 직각으로 ${cm(b)}가 필요하다. 폭 ${cm(b)}인 변을 붙이면 여유가 ${cm(a)}면 된다. 따라서 여유가 ${cm(Math.min(top, bottom))}인 쪽은 폭 ${cm(b)}인 변에 붙여야 한다.`,
        `반대쪽은 여유가 ${cm(Math.max(top, bottom))}로 ${cm(b)} 이상이다. 두 이음의 폭이 달라야 하므로 반대쪽의 폭은 ${cm(a)}이다. 따라서 윗면 이음은 ${cm(up)}, 아랫면 이음은 ${cm(down)}이다.`,
      ];
    },
    check([a, b, t, d]) {
      const [[w, h]] = [
        [a, b],
        [b, a],
      ].filter(([w, h]) => a + b - w <= t && a + b - h <= d);
      requireCondition(
        [a, b].filter((w) => a + b - w <= Math.min(t, d)).length === 1,
      );
      return [
        `윗면 이음 ${cm(w)}, 아랫면 이음 ${cm(h)}`,
        cm(a) + "와 " + cm(b),
        "여유가 " + cm(Math.min(t, d)),
        "아랫면 이음은 " + cm(h),
      ];
    },
  }),
  family({
    key: "cut-edge-tape-by-length",
    tier: "middle",
    title: "전개도에서 포개질 테두리에만 필요한 띠의 종류",
    insight:
      "모서리를 실제 방향으로 묶어 길이별로 접는 곳을 빼고, 남은 모서리가 펼친 테두리에서 두 줄씩 되는 것을 적용한다.",
    prerequisites: [solidConcept(1, 5), earlier.perimeter, cubeNet],
    prompt:
      "그림의 직육면체 전개도에서 $1$번과 $3$번 옆면의 폭은 $@$ cm, $2$번과 $4$번 옆면의 폭은 $@$ cm, 모든 옆면의 높이는 $@$ cm이다. $5$번과 $6$번은 윗면과 아랫면이다. 접어 맞닿을 바깥 테두리의 변마다 같은 길이의 띠를 한 줄씩 붙인다. 길이별로 띠 몇 줄이 필요한지 쓰고 띠의 전체 길이를 구하시오.",
    editions: [
      [3, 5, 8],
      [4, 6, 9],
      [5, 8, 7],
      [6, 9, 11],
    ],
    figure: ([a, b, h]) => strip(a, b, h, 0, 2),
    rubric: [
      [
        "모서리를 길이에 따라 네 개씩 나눌 수 있음을 밝혔다.",
        "직육면체에서 가로·세로·높이 방향의 모서리를 각각 짚는다.",
        "방향별 모서리 수가 면 개수와 같다고 보았다.",
      ],
      [
        "접는 선에 쓰이는 길이 한 종류의 수를 구했다.",
        "그림의 이어지는 다섯 곳을 길이별로 표시한다.",
        "바깥 테두리까지 펼치면서 자르지 않은 곳이라고 했다.",
      ],
      [
        "남은 모서리 한 종류를 변 두 개씩으로 바꾸었다.",
        "여섯 장의 모든 변에서 이어진 변의 양쪽을 길이별로 뺀다.",
        "접어 맞닿는 변 두 개 중 한쪽만 띠를 붙였다.",
      ],
    ],
    explain([a, b, h]) {
      const total = 4 * a + 8 * b + 2 * h;
      return [
        `${cm(a)} 띠 $4$줄, ${cm(b)} 띠 $8$줄, ${cm(h)} 띠 $2$줄, 전체 ${cm(total)}`,
        `직육면체의 완성된 모서리는 ${cm(a)}, ${cm(b)}, ${cm(h)}인 방향에서 각각 네 개씩이다.`,
        `옆면 사이의 접는 선 세 곳은 높이 ${cm(h)}인 모서리이다. 윗면과 아랫면은 각각 폭이 ${cm(a)}인 $1$번과 $3$번 옆면에 붙어 있어 그 이음 두 곳은 ${cm(a)}이다. 따라서 잘린 모서리는 각각 $4-2=2$개, $4-0=4$개, $4-3=1$개이다.`,
        `자른 한 모서리는 두 면에 같은 길이의 바깥변을 남긴다. 세 종류의 띠는 차례로 $2\\times2=4$줄, $4\\times2=8$줄, $1\\times2=2$줄이고 전체 길이는 ${eq("4\\times" + a + "+8\\times" + b + "+2\\times" + h, total)} cm이다.`,
      ];
    },
    check([a, b, h], figure) {
      const segments = figure?.segments as Record<string, [string, string]>;
      const points = figure?.points as Record<string, [number, number]>;
      const totals = new Map<number, number>([
        [a, 0],
        [b, 0],
        [h, 0],
      ]);
      for (const [x, y] of Object.values(segments)) {
        const [u, v] = points[x],
          [p, q] = points[y];
        const len = (Math.abs(u - p) + Math.abs(v - q)) / 14;
        totals.set(len, (totals.get(len) ?? 0) + 1);
      }
      const counts = [a, b, h].map((len) => 2 * totals.get(len)! - 8);
      const total = a * counts[0] + b * counts[1] + h * counts[2];
      return [
        `${cm(a)} 띠 ${m(counts[0])}줄, ${cm(b)} 띠 ${m(counts[1])}줄, ${cm(h)} 띠 ${m(counts[2])}줄, 전체 ${cm(total)}`,
        "각각 네 개씩",
        eq("4-3", counts[2] / 2),
        eq("4\\times" + a + "+8\\times" + b + "+2\\times" + h, total),
      ];
    },
  }),
  family({
    key: "unlabeled-face-area-records",
    tier: "high",
    title: "띠 너비와 넓이 장부에서 직육면체 치수와 면 복원",
    insight:
      "띠 길이와 윗면 넓이로 폭의 짝을 찾고, 기록된 옆면 넓이가 두 폭의 어느 쪽과 맞는지 높이 상한으로 가른다.",
    prerequisites: [
      earlier.rectangleArea,
      earlier.factors,
      earlier.limits,
      congruent,
    ],
    prompt:
      "직육면체 전개도에서 옆면 네 장을 일렬로 이은 띠의 폭은 $@$ cm이다. 윗면 넓이는 $@$ 제곱센티미터이고, 어떤 옆면 한 장의 넓이는 $@$ 제곱센티미터이다. 세 방향의 길이는 서로 다른 자연수 cm이며 모든 옆면의 높이는 $@$ cm 이하이다. 윗면의 두 변과 옆면 높이, 넓이가 기록된 옆면의 폭을 구하시오.",
    editions: [
      [18, 20, 60, 14],
      [22, 30, 90, 16],
      [24, 35, 105, 18],
      [26, 42, 126, 19],
    ],
    rubric: [
      [
        "띠의 반이 윗면의 두 변의 합임을 밝혔다.",
        "서로 마주 보는 옆면의 폭을 같은 색으로 묶는다.",
        "띠 전체의 폭을 윗면의 변 하나로 보았다.",
      ],
      [
        "윗면 넓이가 같은 약수 짝을 둘 이상 찾았다.",
        "변의 합을 고정한 짝마다 직사각형 넓이를 계산한다.",
        "넓이만 맞는 한 쌍을 고르고 폭 합은 확인하지 않았다.",
      ],
      [
        "넓이를 폭 하나로 나누어 높이 후보를 구했다.",
        "허용 높이를 곱해 어느 폭에서 기록된 넓이에 도달하는지 확인한다.",
        "옆면 두 종류에 같은 높이 후보를 그대로 썼다.",
      ],
    ],
    explain([w, area, side, cap]) {
      const a = only(
        range(1, Math.floor((w / 2 - 1) / 2)).filter(
          (k) => k * (w / 2 - k) === area,
        ),
      );
      const b = w / 2 - a,
        h = side / b;
      const pairs = range(1, Math.floor(Math.sqrt(area)))
        .filter((k) => area % k === 0)
        .map((k) => [k, area / k]);
      return [
        `윗면 ${cm(a)}와 ${cm(b)}, 높이 ${cm(h)}, 기록된 폭 ${cm(b)}`,
        `마주 보는 옆면은 합동이라 폭이 두 개씩 같다. 옆면 띠를 반으로 나누면 윗면의 이웃한 두 변 길이의 합이므로 두 변의 합은 ${div(w, 2)} cm이다.`,
        `윗면 넓이 ${m(area)}를 만드는 자연수 길이의 약수 짝을 작은 수부터 검사한다. ${m(pairs.map((p) => "(" + p.join(",") + ")").join(", "))} 중 ${eq(a + "+" + b, w / 2)}만 합이 맞는다. 약수 짝의 큰 수부터 시작하면 두 수의 순서만 달라지므로 더 확인할 짝은 없다.`,
        `옆면 넓이를 작은 폭과 큰 폭으로 각각 나누면 높이가 ${div(side, a)} cm와 ${div(side, b)} cm이다. 높이는 ${cm(cap)} 이하이므로 ${cm(h)}만 남는다. 따라서 기록한 옆면의 폭은 ${cm(b)}이다.`,
      ];
    },
    check([w, area, side, cap]) {
      const [a, b, h, x] = only(
        range(1, w).flatMap((a) =>
          range(a + 1, w)
            .filter((b) => a * b === area && 2 * a + 2 * b === w)
            .flatMap((b) =>
              [a, b].flatMap((x) =>
                range(1, cap)
                  .filter((h) => x * h === side && h !== a && h !== b)
                  .map((h) => [a, b, h, x]),
              ),
            ),
        ),
      );
      return [
        `윗면 ${cm(a)}와 ${cm(b)}, 높이 ${cm(h)}, 기록된 폭 ${cm(x)}`,
        div(w, 2),
        eq(a + "+" + b, w / 2),
        div(side, x),
      ];
    },
  }),
  family({
    key: "paper-fit-outline-minimum",
    tier: "high",
    title: "종이에 들어가는 띠 전개도 중 가장 짧은 테두리",
    insight:
      "밑면과 붙이는 변을 바꾼 여섯 배치의 필요 폭·높이를 대조하고, 맞는 배치에서 자르지 않는 길이를 최대화한다.",
    prerequisites: [earlier.perimeter, earlier.limits, cubeNet, congruent],
    prompt:
      "세 방향의 모서리 길이가 $@$ cm, $@$ cm, $@$ cm인 직육면체의 전개도를 가로 $@$ cm, 세로 $@$ cm인 종이에 그린다. 어느 두 면이든 윗면·아랫면으로 택할 수 있다. 두 면 외의 옆면 네 장을 종이의 가로 방향으로 일렬로 잇고, 윗면과 아랫면은 띠 위·아래에서 폭이 같은 옆면의 변에 각각 붙인다. 이런 배치 중 종이에 들어가면서 전개도의 바깥 둘레가 가장 짧아지는 옆면 높이와 붙이는 변의 길이, 둘레를 구하시오.",
    editions: [
      [3, 5, 8, 22, 14],
      [4, 6, 9, 30, 16],
      [4, 7, 11, 30, 19],
      [5, 8, 12, 40, 21],
    ],
    rubric: [
      [
        "옆면 높이를 정하면 다른 두 길이로 띠의 폭을 구할 수 있음을 밝혔다.",
        "세 가지 밑면 쌍을 적고 남은 길이가 띠의 높이가 됨을 확인한다.",
        "옆면 띠에 같은 폭의 면이 네 장 있다고 보았다.",
      ],
      [
        "서로 다른 두 배치에서 폭과 높이를 맞게 계산했다.",
        "한 후보마다 종이에서 차지하는 가장 작은 직사각형을 그린다.",
        "붙이는 변을 위아래로 늘어나는 길이로 보았다.",
      ],
      [
        "종이에 맞는 배치 하나의 바깥 둘레를 구했다.",
        "여섯 면의 둘레 합에서 이음의 양쪽을 빼고 맞는 배치끼리 비교한다.",
        "종이에 들어가지 않는 배치도 최솟값에 넣었다.",
      ],
    ],
    explain([a, b, c, w, d]) {
      const dimensions = [a, b, c];
      const rows = dimensions.flatMap((h) => {
        const [p, q] = dimensions.filter((x) => x !== h);
        return [
          [h, p, 2 * (p + q), h + 2 * q, 3 * h + 2 * p],
          [h, q, 2 * (p + q), h + 2 * p, 3 * h + 2 * q],
        ];
      });
      const fits = rows.filter(([, , x, y]) => x <= w && y <= d);
      const [h, j, , , hinge] = [...fits].sort((r, s) => s[4] - r[4])[0];
      const separate = 8 * (a + b + c),
        outline = separate - 2 * hinge;
      const data = m(
        rows
          .map(([t, k, x, y]) => "(" + [t, k, x, y].join(",") + ")")
          .join(", "),
      );
      return [
        `옆면 높이 ${cm(h)}, 붙이는 변 ${cm(j)}, 둘레 ${cm(outline)}`,
        "옆면 높이로 세 길이 중 하나를 고른다. 띠 너비에는 나머지 두 길이가 각각 두 번씩 들어간다. 덮개를 붙이는 길이도 그 두 길이 중 하나라서 옆면 높이마다 두 배치를 확인한다.",
        `두 덮개는 붙이는 변과 다른 길이만큼 위와 아래로 뻗는다. 따라서 옆면 높이, 붙이는 변, 필요한 가로, 필요한 세로의 순서로 쓰면 ${data}이다. 종이 가로 ${cm(w)}와 세로 ${cm(d)}를 넘지 않는 높이와 붙이는 변의 짝은 ${m(fits.map((r) => "(" + r.slice(0, 2).join(",") + ")").join(", "))}이다.`,
        `여섯 면의 변을 따로 합하면 세 길이가 각각 여덟 번씩 들어가 ${mul(a + b + c, 8)} cm이다. 옆면 사이 이음 세 곳과 덮개 이음 두 곳에서 이어진 변의 양쪽을 빼야 하므로 이음 합이 가장 큰 때의 둘레가 가장 짧다. 맞는 배치 순서대로 이음 합은 ${nums(fits.map((r) => r[4]))} cm이다. 따라서 높이 ${cm(h)}, 붙이는 변 ${cm(j)}에서 둘레가 ${eq(separate + "-2\\times" + hinge, outline)} cm로 가장 짧다.`,
      ];
    },
    check([a, b, c, w, d]) {
      const axes = [a, b, c];
      const choices = axes.flatMap((h) =>
        axes
          .filter((j) => j !== h)
          .flatMap((j) => {
            const k = only(axes.filter((x) => x !== h && x !== j));
            if (j + k + j + k > w || k + h + k > d) return [];
            const outer = 4 * j + 8 * k + 2 * h;
            return [[h, j, outer]];
          }),
      );
      requireCondition(choices.length >= 2);
      const [h, j, outline] = only(
        choices.filter((r) => r[2] === Math.min(...choices.map((r) => r[2]))),
      );
      return [
        `옆면 높이 ${cm(h)}, 붙이는 변 ${cm(j)}, 둘레 ${cm(outline)}`,
        "각각 두 번씩",
        "(" + h + "," + j + ")",
        eq(8 * (a + b + c) + "-2\\times" + (3 * h + 2 * j), outline),
      ];
    },
  }),
];
