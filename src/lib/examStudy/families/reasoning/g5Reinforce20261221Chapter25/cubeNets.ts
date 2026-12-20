import { cellPitch, diagram, grid, type Cell } from "./figures";
import {
  cornerKey,
  meetingSides,
  oppositeFace,
  sides,
  snake,
  validNet,
} from "./folding";
import {
  cm,
  earlier,
  eq,
  lesson,
  m,
  nums,
  mul,
  range,
  requireCondition,
  solidConcept,
} from "./shared";

const family = lesson(5);
const cube = solidConcept(2, 1);
const cubeEdges = solidConcept(2, 3);
const labels = ["1", "2", "3", "4", "5", "6"];
const cornerNames = ["왼쪽 위", "오른쪽 위", "오른쪽 아래", "왼쪽 아래"];
const faceNames = ["앞면", "오른쪽 면", "아랫면", "뒷면", "왼쪽 면", "윗면"];

function candidatesFigure(base: readonly Cell[], spots: readonly Cell[]) {
  const fig = diagram();
  base.forEach(([x, y], i) =>
    fig.rectangle(
      x * cellPitch,
      y * cellPitch,
      cellPitch,
      cellPitch,
      labels[i],
    ),
  );
  spots.forEach(([x, y], i) => {
    const id = "Spot" + (i + 1);
    fig.points[id] = [
      x * cellPitch + cellPitch / 2,
      y * cellPitch + cellPitch / 2,
    ];
    fig.labels[id] = { text: "(" + String(i + 1) + ")" };
  });
  return fig.spec;
}
const seenAs =
  "가운데가 꺾인 띠에서 $1$번을 앞면으로 놓고 $2$번을 오른쪽 면으로 세운다. 거기서 아래로 이어진 $3$번은 아랫면이고 $4$번은 뒷면, $5$번은 왼쪽 면, $6$번은 윗면으로 이어진다.";

export const cubeNets = [
  family({
    key: "snake-seam-pair",
    tier: "lower",
    title: "계단 전개도에서 맞닿는 두 테두리",
    insight:
      "한 줄로 꺾여 이어진 정사각형의 방향을 따라 접고, 평면에서 떨어진 두 바깥변을 하나의 모서리로 대응시킨다.",
    prerequisites: [cube, earlier.right, solidConcept(1, 2)],
    prompt:
      "그림의 정육면체 전개도를 접는다. 각 면에서 위·오른쪽·아래·왼쪽 변을 펼친 그림을 기준으로 차례로 $1$번 변부터 $4$번 변까지라고 부른다. $@$번 면의 $@$번 변과 포개지는 다른 면의 번호와 그 변의 번호를 구하시오.",
    editions: [
      [1, 1],
      [2, 1],
      [3, 3],
      [4, 2],
    ],
    figure: () => grid(snake, labels),
    rubric: [
      [
        "연결된 면에서 접는 순서를 찾았다.",
        "한 장을 앞면으로 두고 이어진 선을 따라 실제로 접어 본다.",
        "번호가 나란한 면이 항상 마주 본다고 했다.",
      ],
      [
        "주어진 변이 접힌 모형의 어느 부분에 오는지 밝혔다.",
        "접은 모형에서 주어진 변이 닿는 면 쪽에 색을 칠한다.",
        "펼친 종이에서 바로 옆으로 보이는 변을 골랐다.",
      ],
      [
        "맞닿는 면 번호를 찾았다.",
        "두 후보 변의 양 끝이 각각 같은 꼭짓점에 놓이는지 확인한다.",
        "펼친 그림과 접은 뒤의 위아래 방향을 그대로 같다고 두었다.",
      ],
    ],
    explain([face, side]) {
      const partners = [
        [6, 3],
        [6, 2],
        [5, 4],
        [6, 1],
      ];
      const [other, edge] = partners[face - 1];
      const location = [
        "앞면과 윗면이 만나는 앞쪽 위 모서리",
        "오른쪽 면과 윗면이 만나는 오른쪽 위 모서리",
        "아랫면과 왼쪽 면이 만나는 왼쪽 아래 모서리",
        "뒷면과 윗면이 만나는 뒤쪽 위 모서리",
      ][face - 1];
      const turn = [
        "아랫면에서 뒷면과 왼쪽 면을 지나 윗면을 덮으면 윗면의 아랫변이 앞을 향한다.",
        "왼쪽 면에서 윗면을 덮으면 윗면의 오른쪽 변이 오른쪽을 향한다.",
        "왼쪽 면의 윗변은 뒷면에 이어지고 그 왼쪽 변은 아랫면 쪽을 향한다.",
        "왼쪽 면에서 윗면을 덮고 나면 윗면의 윗변이 뒤를 향한다.",
      ][face - 1];
      return [
        `면 ${m(other)}번, 변 ${m(edge)}번`,
        seenAs,
        `${m(face)}번 면의 ${sides[side - 1]}은 접은 뒤 ${location}에 놓인다.`,
        `${turn} 그 자리를 함께 덮는 다른 변은 ${m(other)}번 면의 ${m(edge)}번 변이다.`,
      ];
    },
    check([face, side]) {
      const [other, edge] = meetingSides(snake, face - 1, side - 1);
      return [
        `면 ${m(other + 1)}번, 변 ${m(edge + 1)}번`,
        "$4$번은 뒷면",
        sides[side - 1],
        m(edge + 1) + "번 변이다",
      ];
    },
  }),
  family({
    key: "paint-both-sides-of-cuts",
    tier: "lower",
    title: "잘라 펼친 테두리만 두 번 나타나는 색칠 기록",
    insight:
      "접는 선은 칠하지 않고 잘린 모서리마다 두 테두리가 생기는 것을 사용해 완성된 모서리와 펼친 선을 구별한다.",
    prerequisites: [cubeEdges, earlier.perimeter],
    prompt:
      "그림과 같은 정육면체 전개도의 한 정사각형 변은 $@$ cm이다. 종이의 바깥 테두리를 모두 칠하고 안쪽 접는 선은 칠하지 않는다. 접은 뒤 색칠한 선이 포개지는 모서리가 몇 개이며, 접기 전에 칠한 선 길이의 합은 얼마인지 설명하시오.",
    editions: [[3], [4], [6], [9]],
    figure: () => grid(snake, labels),
    rubric: [
      [
        "이어지는 선 하나를 접는 선으로 구별했다.",
        "이어지는 정사각형 사이의 변을 각각 짚는다.",
        "정사각형이 이어지는 안쪽 선도 바깥 테두리라고 보았다.",
      ],
      [
        "모서리 하나에서 바깥변 두 개가 포개짐을 밝혔다.",
        "평면의 스물네 변에서 이어진 변의 양쪽을 먼저 지운다.",
        "포개지는 바깥변 두 개를 모서리 두 개로 보았다.",
      ],
      [
        "길이를 구할 때 바깥변 한 개의 길이를 사용했다.",
        "정육면체에서 칠해질 모서리 길이를 구한 뒤 양쪽의 두 선을 합한다.",
        "접은 뒤 모서리 개수에만 변 길이를 곱하였다.",
      ],
    ],
    explain([edge]) {
      return [
        `모서리 $7$개, 길이 ${cm(14 * edge)}`,
        "그림에서 정사각형 여섯 개가 차례로 이어진 선은 다섯 개이다. 이들은 펼 때 자르지 않은 모서리이므로 바깥에 나오지 않는다.",
        "정육면체의 모서리는 열두 개이므로 잘라서 바깥에 나온 것은 $12-5=7$개이다. 자른 모서리 하나는 양쪽 면에 남아서 바깥변 두 개가 되고 접으면 서로 포개진다.",
        `바깥에 있는 변은 $7\\times2=14$개이며 모두 한 변이 ${cm(edge)}이다. 따라서 칠한 길이는 ${mul(14, edge)} cm이다.`,
      ];
    },
    check([edge], figure) {
      const lines = Object.keys(figure?.segments ?? {}).length;
      const boundary = 2 * lines - 24;
      return [
        `모서리 ${m(boundary / 2)}개, 길이 ${cm(boundary * edge)}`,
        "다섯 개",
        eq("12-5", boundary / 2),
        mul(boundary, edge),
      ];
    },
  }),
  family({
    key: "corner-stamp-reunion",
    tier: "middle",
    title: "떨어진 도장 모서리가 같은 꼭짓점이 되는 곳",
    insight:
      "지정한 정사각형의 모퉁이를 기준으로 접어서 만나는 세 면을 찾고, 평면에서 떨어졌던 모퉁이들을 짝짓는다.",
    prerequisites: [cube, solidConcept(1, 3), earlier.right],
    prompt:
      "그림의 정육면체 전개도에서 각 정사각형의 모퉁이에 왼쪽 위부터 시계 방향으로 $1,2,3,4$번을 붙인다. $1$번 면의 $@$번 모퉁이에 도장을 찍었다. 접었을 때 도장과 만나는 나머지 두 모퉁이를 각각 면 번호와 모퉁이 번호의 짝으로 쓰시오.",
    editions: [[1], [2], [3], [4]],
    figure: () => grid(snake, labels),
    rubric: [
      [
        "$1$번 면을 기준으로 둘레의 면 방향을 일부 알아냈다.",
        "실제 종이 모형을 접으며 각 면이 향하는 방향을 써 붙인다.",
        "펼친 그림에서 맞닿는 모퉁이만 찾았다.",
      ],
      [
        "도장에 맞닿을 면을 하나 찾았다.",
        "도장에서 뻗는 두 변에 각각 접혀 오는 면을 찾는다.",
        "기준 면과 마주 보는 면을 도장에 닿는다고 보았다.",
      ],
      [
        "만나는 모퉁이 하나의 번호를 구했다.",
        "모퉁이와 만나는 두 변을 함께 대조해 번호를 확인한다.",
        "접은 모양에서 보이는 방향만으로 모퉁이 번호를 읽었다.",
      ],
    ],
    explain([corner]) {
      const table = [
        [
          [5, 3],
          [6, 4],
        ],
        [
          [2, 1],
          [6, 3],
        ],
        [
          [2, 4],
          [3, 1],
        ],
        [
          [3, 4],
          [5, 4],
        ],
      ];
      const [p, q] = table[corner - 1];
      const orientation = [
        "윗면이 덮일 때 윗면의 아랫변이 앞을 향하고 왼쪽 끝이 도장에 닿는다. 왼쪽 면의 아랫변도 앞을 향하며 펼친 그림에서 그 변의 오른쪽 끝이 도장에 닿는다.",
        "오른쪽 면과 붙은 선의 위쪽 끝은 오른쪽 면의 왼쪽 위에 있다. 윗면의 아랫변은 앞을 향하므로 그 오른쪽 끝도 도장에 닿는다.",
        "오른쪽 면과 붙은 선의 아래쪽 끝은 오른쪽 면의 왼쪽 아래에 있다. 아랫면은 오른쪽 면 아래에 이어지므로 아랫면의 왼쪽 위도 같은 곳에 닿는다.",
        "아랫면의 왼쪽 변이 앞을 향하고 그 아래쪽 끝이 도장에 닿는다. 왼쪽 면에서는 아랫변의 왼쪽 끝이 아랫면 쪽이라 그 모퉁이도 만난다.",
      ][corner - 1];
      return [
        m("(" + p.join(",") + "), (" + q.join(",") + ")"),
        seenAs,
        `$1$번 면의 ${cornerNames[corner - 1]} 모퉁이는 접으면 앞면의 모퉁이다. 앞면에 더하여 ${faceNames[p[0] - 1]}과 ${faceNames[q[0] - 1]}이 도장에 모인다.`,
        `${orientation} 따라서 펼친 그림에서 ${m(p[0])}번 면의 ${m(p[1])}번과 ${m(q[0])}번 면의 ${m(q[1])}번이 도장과 같은 꼭짓점에 온다.`,
      ];
    },
    check([corner]) {
      const key = cornerKey(snake, 0, corner - 1);
      const marks = range(1, 5).flatMap((f) =>
        range(0, 3)
          .filter((c) => cornerKey(snake, f, c) === key)
          .map((c) => [f + 1, c + 1]),
      );
      requireCondition(marks.length === 2);
      return [
        m(marks.map((p) => "(" + p.join(",") + ")").join(", ")),
        "$6$번은 윗면",
        cornerNames[corner - 1],
        m(marks[1][1]) + "번이 도장",
      ];
    },
  }),
  family({
    key: "hinge-and-seam-route",
    tier: "middle",
    title: "펼쳤을 때와 접었을 때의 가장 짧은 면 사이 길",
    insight:
      "평면에서는 이어진 사슬만 따라갈 수 있지만 접으면 마주 보지 않는 면 사이의 새 이음이 생김을 이용한다.",
    prerequisites: [cube, solidConcept(1, 2), earlier.pattern],
    prompt:
      "그림에서 $@$번 면에서 시작해 $@$번 면에 도착하도록 이웃한 면으로 한 번씩 옮긴다. 펼친 상태에서는 그림에서 변을 함께 쓰는 면으로만 옮길 수 있고, 접은 상태에서는 실제 모서리를 함께 쓰는 면으로 옮길 수 있다. 두 상태에서 최소 몇 번씩 옮겨야 하는지 설명하시오.",
    editions: [
      [1, 6],
      [1, 5],
      [3, 5],
      [2, 5],
    ],
    figure: () => grid(snake, labels),
    rubric: [
      [
        "펼친 그림에서 한 면 이상 옳게 이어 갔다.",
        "두 면 사이의 접는 선에 하나씩 점을 찍어 센다.",
        "모퉁이만 닿는 두 면도 변을 함께 쓴다고 세었다.",
      ],
      [
        "두 면을 접었을 때 바뀌는 관계를 한 가지 설명했다.",
        "접은 모형에서 마주 보는 면 쌍을 적고 비교한다.",
        "평면에서 서로 떨어져 있으면 접어도 이웃하지 않는다고 보았다.",
      ],
      [
        "접은 뒤 최소 이동 횟수를 찾았다.",
        "같은 면으로의 이동을 세지 않고 실제로 지날 수 있는 면을 제시한다.",
        "마주 보는 두 면 사이를 한 번에 옮길 수 있다고 보았다.",
      ],
    ],
    explain([a, b]) {
      const count = b - a,
        isOpp = b - a === 3 && a === 2;
      return [
        `펼침 ${m(count)}번, 접음 ${m(isOpp ? 2 : 1)}번`,
        `펼친 면은 그림에서 번호 순서대로만 변을 함께 쓴다. 두 번호 사이의 면을 건너뛸 수 없으므로 ${m(a)}번에서 ${m(b)}번까지 ${eq(b + "-" + a, count)}번 옮긴다.`,
        `${seenAs} 그래서 ${m(a)}번은 ${faceNames[a - 1]}, ${m(b)}번은 ${faceNames[b - 1]}이다.`,
        isOpp
          ? "이 두 면은 마주 보므로 함께 쓰는 모서리가 없다. 앞면인 $1$번은 두 면 모두와 만나므로 그 면을 거치면 두 번에 가고 한 번에는 갈 수 없다."
          : "두 면은 같은 면도 마주 보는 면도 아니므로 실제로 모서리를 함께 쓴다. 다른 면으로 옮겨야 하므로 한 번이 가장 적다.",
      ];
    },
    check([a, b]) {
      const n = oppositeFace(snake, a - 1) === b - 1 ? 2 : 1;
      return [
        `펼침 ${m(b - a)}번, 접음 ${m(n)}번`,
        eq(b + "-" + a, b - a),
        faceNames[b - 1],
        n === 1 ? "한 번이 가장 적다" : "그 면을 거치면 두 번",
      ];
    },
  }),
  family({
    key: "opposite-face-fold-schedule",
    tier: "high",
    title: "마주 볼 면을 정해진 차례에 고정하는 방법 수",
    insight:
      "전개도를 접어 지정 면의 맞은편을 찾고, 그 면에 닿는 접는 선의 사슬과 반대편 사슬의 작업을 순서를 유지하며 섞는다.",
    prerequisites: [cube, solidConcept(3, 1), earlier.pattern],
    prompt:
      "그림의 정육면체 전개도를 접으면서 $@$번 면을 맨 먼저 받침에 고정한다. 그다음부터 한 차례에 한 면씩 고정하며, 새로 고정할 면은 이미 고정한 면 중 하나와 펼친 그림에서 접는 선을 함께 써야 한다. 받침에 고정하는 차례는 따로 세지 않는다. 접었을 때 받침 면과 마주 보는 면을 그 뒤 제$@$차례에 고정하는 방법은 몇 가지인지 설명하시오.",
    editions: [
      [1, 3],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
    figure: () => grid(snake, labels),
    rubric: [
      [
        "받침 면에서 이어지는 방향을 하나 이상 찾았다.",
        "모형을 접어 받침과 마주 보는 면을 직접 확인한다.",
        "평면에서 받침 옆에 놓인 면을 맞은편이라고 했다.",
      ],
      [
        "맞은편 면까지 앞서 고정할 면을 하나 이상 찾았다.",
        "받침 양쪽을 따로 줄 세우고 각 줄에서 앞선 면부터 고른다.",
        "안쪽 면을 건너뛰어 더 멀리 이어진 면을 먼저 고정했다.",
      ],
      [
        "한 가지 적합한 고정 순서를 만들었다.",
        "맞은편 면의 차례를 고정하고 다른 쪽에서 들어올 면들의 차례를 정해 표로 센다.",
        "이미 고정한 면과 접는 선을 공유하지 않는 선택을 포함했다.",
      ],
    ],
    explain([base]) {
      const opposite = base <= 3 ? base + 3 : base - 3;
      const toward =
        base <= 3 ? range(base + 1, 6) : range(1, base - 1).reverse();
      const away =
        base <= 3 ? range(1, base - 1).reverse() : range(base + 1, 6);
      const methods = [
        "한쪽 줄만 있으므로 그 줄을 순서대로 고정하는 한 가지뿐이다. 맞은편은 그 줄의 세 번째라 요구한 차례와 맞는다.",
        "셋째 차례까지 맞은편에 이르는 세 면을 그대로 고정한다. 넷째와 다섯째는 그 줄에서 남은 면 하나와 다른 쪽 면 하나를 어느 순서로 고정해도 되므로 두 가지이다.",
        "넷째 차례에 맞은편을 고정하려면 그 전에 맞은편 쪽 두 면과 다른 쪽 첫 면을 고정해야 한다. 다른 쪽 첫 면을 첫째, 둘째, 셋째 차례에 넣는 세 방법이 있다. 넷째에는 맞은편, 다섯째에는 다른 쪽의 남은 면이 정해져 세 가지이다.",
        "다섯째에 맞은편을 고정하려면 앞 네 차례에 두 줄에서 두 면씩 고정해야 한다. 다른 쪽 두 면이 들어가는 차례는 $(1,2), (1,3), (1,4), (2,3), (2,4), (3,4)$이다. 다른 두 차례와 다섯째의 순서는 저절로 정해지므로 여섯 가지이다.",
      ];
      const counts = [1, 2, 3, 6];
      return [
        `${m(counts[base - 1])}가지`,
        `${seenAs} 받침 ${m(base)}번의 맞은편은 ${m(opposite)}번 면이다.`,
        `그림의 접는 선을 따라 받침에서 맞은편 쪽으로 ${nums(toward)}번 순으로 이어진다. ${away.length ? "다른 쪽으로는 " + nums(away) + "번 순으로 이어진다" : "받침의 다른 쪽에는 이어지는 면이 없다"}. 각 쪽에서 받침에 더 가까운 면을 건너뛰어 고정할 수 없다.`,
        methods[base - 1],
      ];
    },
    check([base, round], figure) {
      const target = oppositeFace(snake, base - 1) + 1;
      const points = figure?.points as Record<string, Cell>;
      const centers = snake.map(
        ([x, y]) => points[`L_${x * cellPitch}_${y * cellPitch}`],
      );
      const neighbors = (a: number, b: number) =>
        Math.abs(centers[a - 1][0] - centers[b - 1][0]) +
          Math.abs(centers[a - 1][1] - centers[b - 1][1]) ===
        cellPitch;
      let records: number[][] = [[base]];
      for (let i = 0; i < 5; i++) {
        records = records.flatMap((placed) =>
          range(1, 6)
            .filter(
              (n) => !placed.includes(n) && placed.some((p) => neighbors(n, p)),
            )
            .map((n) => [...placed, n]),
        );
      }
      const count = records.filter((r) => r[round] === target).length;
      const suffix = ["한 가지뿐", "두 가지", "세 가지", "여섯 가지"][base - 1];
      return [`${m(count)}가지`, m(target) + "번 면이다", "건너뛰어", suffix];
    },
  }),
  family({
    key: "two-cube-flaps",
    tier: "high",
    title: "두 면을 보태 전개도를 만들고 표시의 방향 지키기",
    insight:
      "빈 면을 위아래로 분리해 두 칸 조합을 분류하고, 금지 자리·맞은편·번호 순서 조건을 차례로 적용한다.",
    prerequisites: [cube, earlier.right, solidConcept(1, 3), earlier.pattern],
    prompt:
      "그림에서 번호가 적힌 네 정사각형에 같은 정사각형 두 장을 더 붙인다. 괄호 번호는 더 붙일 수 있는 자리의 가운데이다. 자리 $@$번에는 붙일 수 없고, 두 장 중 하나는 빨간색이고 하나는 흰색이다. 빨간 것은 흰 것보다 번호가 큰 자리에 붙이며, 접었을 때 기존 $@$번 면과 마주 보아야 한다. 가능한 모든 배치를 흰색·빨간색 자리 번호의 짝으로 쓰시오.",
    editions: [
      [1, 2],
      [5, 2],
      [6, 2],
      [2, 3],
    ],
    figure: () =>
      candidatesFigure(snake.slice(0, 4), [
        [-1, 0],
        [0, 1],
        [2, 0],
        [3, 1],
        [1, 2],
        [2, 2],
      ]),
    rubric: [
      [
        "네 면을 접어 빈 두 면을 알아냈다.",
        "면을 앞면, 오른쪽 면, 아랫면, 뒷면으로 세워 본다.",
        "두 곳이 같은 면을 덮어도 되는 것으로 보았다.",
      ],
      [
        "한 빈 면을 덮는 위치를 모두 확인했다.",
        "자리별로 정말 새 빈 면에 닿는지 그쪽 모서리를 따라 접어 본다.",
        "네 면이 모퉁이 하나에 모이는 자리에도 종이를 붙였다.",
      ],
      [
        "금지 자리와 빨간 면의 맞은편 중 한 조건을 확인했다.",
        "가능한 조합을 적고 큰 번호 위치에 빨강으로 표시한 뒤 조건을 대조한다.",
        "빨강과 흰색이 있는 자리의 순서를 바꾸어 중복해서 셌다.",
      ],
    ],
    explain([blocked, target]) {
      const options =
        target === 2
          ? [
              [4, 5],
              [4, 6],
            ]
          : [[1, 4]];
      const answer = m(
        options
          .filter((p) => !p.includes(blocked))
          .map((p) => "(" + p.join(",") + ")")
          .join(", "),
      );
      return [
        answer,
        "기존 네 면을 앞면, 오른쪽 면, 아랫면, 뒷면으로 접으면 비는 곳은 왼쪽 면과 윗면이다. $2$번과 $3$번 자리는 각각 기존 세 장과 모여 네 칸이 한 모퉁이에 붙으므로 뺀다.",
        "윗면을 덮는 곳은 뒷면에서 바로 이어지는 $4$번 자리이다. 왼쪽 면은 앞면의 왼쪽에 놓인 $1$번, 아랫면에서 뻗은 $5$번, 뒷면 아래의 $6$번 자리 중 하나가 덮는다. 따라서 $4$번과 이 셋 중 한 곳을 골라야 한다.",
        `왼쪽 면은 기존 $2$번 면과 마주 보고 윗면은 기존 $3$번 면과 마주 본다. 빨간 정사각형은 번호가 큰 자리에 놓이므로 ${m(target)}번 면과 마주 보려면 후보가 ${m(options.map((p) => "(" + p.join(",") + ")").join(", "))}이다. 붙일 수 없는 ${m(blocked)}번을 포함한 짝을 빼면 ${answer}이 남는다.`,
      ];
    },
    check([blocked, target]) {
      const f = snake.slice(0, 4);
      const spots = [
        [-1, 0],
        [0, 1],
        [2, 0],
        [3, 1],
        [1, 2],
        [2, 2],
      ] as const;
      const ps = spots.flatMap((x, i) =>
        spots.slice(i + 1).flatMap((y, k) => {
          const j = i + k + 1,
            cells = [...f, x, y];
          return i + 1 !== blocked &&
            j + 1 !== blocked &&
            validNet(cells) &&
            oppositeFace(cells, 5) === target - 1
            ? [[i + 1, j + 1]]
            : [];
        }),
      );
      requireCondition(ps.length > 0);
      return [
        m(ps.map((p) => "(" + p.join(",") + ")").join(", ")),
        "왼쪽 면과 윗면",
        "$4$번과 이 셋",
        m(blocked) + "번을 포함",
      ];
    },
  }),
];
