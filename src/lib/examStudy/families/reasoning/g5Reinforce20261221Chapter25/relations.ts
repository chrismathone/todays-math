import {
  cm,
  earlier,
  lesson,
  m,
  mul,
  nums,
  only,
  range,
  solidConcept,
} from "./shared";

const family = lesson(3);
const prior = solidConcept(1, 5);
const opposite = (n: number) => (n % 2 ? n + 1 : n - 1);
const pairs = [
  [1, 2],
  [3, 4],
  [5, 6],
];

export const relations = [
  family({
    key: "missing-square-check",
    tier: "lower",
    title: "직각 검사에서 기록하지 않은 맞은편 면 찾기",
    insight:
      "기준 면과 직각으로 만나는 네 면을 기록에서 제외해 유일하게 닿지 않는 면을 복원한다.",
    prerequisites: [earlier.perpendicular, prior],
    prompt:
      "직육면체의 여섯 면을 $1$번부터 $6$번까지 이름 붙였다. $@$번 면의 테두리를 따라 직각자를 대 보니 $@$번, $@$번, $@$번, $@$번 면과 모서리에서 직각으로 만났다. 검사한 면과 밑면 한 쌍을 이룰 다른 면을 찾고, 같은 모형 $@$개에서 모든 옆면을 한 번씩 검사하면 몇 번 검사하는지 설명하시오.",
    editions: [
      [1, 2, 3, 5, 6, 3],
      [2, 1, 4, 5, 6, 5],
      [4, 1, 2, 3, 6, 6],
      [6, 1, 2, 4, 5, 8],
    ],
    rubric: [
      [
        "직각을 이룬 면을 옆면으로 판단했다.",
        "검사한 면의 네 변에서 각각 이웃한 면을 하나씩 표시한다.",
        "직각으로 만나는 두 면을 밑면 한 쌍으로 골랐다.",
      ],
      [
        "검사하지 않은 번호를 찾았다.",
        "여섯 면 번호 중 처음의 면과 옆면 넷을 지운다.",
        "검사한 면 자체를 다른 밑면으로 다시 골랐다.",
      ],
      [
        "모형 하나에 필요한 검사 수를 밝혔다.",
        "모형마다 같은 네 검사를 한 묶음으로 세어 더한다.",
        "한 모형의 검사를 전체 검사 수로 답했다.",
      ],
    ],
    explain([base, a, b, c, d, n]) {
      const mate = 21 - base - a - b - c - d;
      return [
        `다른 밑면 ${m(mate)}번, 검사 ${m(n * 4)}번`,
        `${nums([a, b, c, d])}번 면은 ${m(base)}번 면에 직각으로 닿는 네 옆면이다. 마주 보는 면은 기준 면과 만나지 않아 이 네 면에 들지 않는다.`,
        `여섯 번호 중 기준 면과 네 옆면을 빼면 ${m(mate)}번만 남는다. 따라서 ${m(base)}번과 ${m(mate)}번이 마주 보며 평행한 밑면이다.`,
        `모형 하나의 옆면은 네 개이므로 모형 ${m(n)}개에서 검사하는 횟수는 ${mul(n, 4)}번이다.`,
      ];
    },
    check([base, a, b, c, d, n]) {
      const mate = only(
        range(1, 6).filter(
          (v) => !([base, a, b, c, d] as readonly number[]).includes(v),
        ),
      );
      return [
        `다른 밑면 ${m(mate)}번, 검사 ${m(n * 4)}번`,
        nums([a, b, c, d]),
        m(mate) + "번만 남는다",
        mul(n, 4),
      ];
    },
  }),
  family({
    key: "front-face-turns",
    tier: "lower",
    title: "옆면이 밑면으로 바뀌는 상자 굴리기",
    insight:
      "같은 방향으로 굴릴 때 뒤·위·앞·아래가 순환하고 축에 놓인 좌우 면은 계속 옆면임을 추적한다.",
    prerequisites: [earlier.right, earlier.pattern],
    prompt:
      "직육면체 상자의 위·아래·앞·뒤·왼쪽·오른쪽 면에 각각 $@$번, $@$번, $@$번, $@$번, $5$번, $6$번을 적었다. 상자를 앞쪽으로 한 번 굴리면 굴리기 직전의 앞면이 바닥에 닿고 윗면은 앞면이 된다. 같은 방향으로 두 번 굴린 직후의 윗면과 바닥에 닿은 면을 순서대로 쓰고, $5$번과 $6$번이 계속 옆면인 까닭을 설명하시오.",
    editions: [
      [1, 2, 3, 4],
      [2, 3, 4, 1],
      [3, 4, 1, 2],
      [4, 1, 2, 3],
    ],
    rubric: [
      [
        "한 번 굴린 뒤 바닥에 닿은 면을 찾았다.",
        "처음 앞면과 마주 본 면을 한 번 뒤의 윗면으로 표시한다.",
        "앞면과 윗면의 자리 변화 방향을 바꾸었다.",
      ],
      [
        "두 번 뒤 위나 아래 면 중 하나를 확인했다.",
        "앞뒤와 위아래 네 면을 순서대로 돌아가는 표를 그린다.",
        "한 번 뒤의 위아래 면을 최종 답으로 썼다.",
      ],
      [
        "좌우 두 면의 위치가 그대로임을 밝혔다.",
        "굴리는 방향과 나란한 왼쪽·오른쪽 면을 직접 확인한다.",
        "좌우에 붙은 면도 바닥을 지난다고 생각했다.",
      ],
    ],
    explain([up, down, front, back]) {
      return [
        `윗면 ${m(down)}번, 바닥 ${m(up)}번`,
        `처음 앞면인 ${m(front)}번은 한 번 굴린 뒤 바닥에 닿는다. 마주 보던 뒷면 ${m(back)}번은 윗면이 되고 처음 윗면 ${m(up)}번은 앞면이 된다.`,
        `한 번 더 굴리면 그 앞면 ${m(up)}번이 바닥에 닿는다. 처음부터 그 면과 마주 보던 ${m(down)}번이 윗면이다.`,
        "앞으로 굴릴 때 왼쪽 면과 오른쪽 면은 각각 왼쪽과 오른쪽을 계속 향한다. 따라서 $5$번과 $6$번은 새로 정한 두 밑면에 직각으로 만나는 옆면이다.",
      ];
    },
    check([u, d, f, b]) {
      const turn = ([top, bottom, front, back]: number[]) => [
        back,
        front,
        top,
        bottom,
      ];
      const [top, bottom] = turn(turn([u, d, f, b]));
      return [
        `윗면 ${m(top)}번, 바닥 ${m(bottom)}번`,
        m(b) + "번은 윗면",
        m(top) + "번이 윗면",
        "$5$번과 $6$번",
      ];
    },
  }),
  family({
    key: "base-orientation-shelf",
    tier: "middle",
    title: "선반 바닥 조건과 층 높이를 함께 맞추는 놓는 법",
    insight:
      "마주 보는 면 세 쌍을 각각 밑면으로 놓고, 밑면 넓이와 수직 방향의 높이 조건이 서로 다른 짝을 제외함을 확인한다.",
    prerequisites: [earlier.rectangleArea, earlier.limits],
    prompt:
      "가로, 세로, 높이가 각각 $@$ cm, $@$ cm, $@$ cm인 직육면체 상자를 돌려 어느 면이든 선반 바닥에 바로 붙여 놓을 수 있다. 바닥에 닿는 면의 넓이는 $@$ 제곱센티미터 이상이고 선반 바닥에서 상자 윗면까지는 $@$ cm 이상이어야 한다. 가능한 밑면의 두 변 길이와 그때 선반 바닥에서 윗면까지의 거리를 쓰시오.",
    editions: [
      [3, 5, 8, 18, 5],
      [4, 6, 9, 30, 6],
      [5, 7, 10, 38, 7],
      [4, 7, 11, 35, 7],
    ],
    rubric: [
      [
        "세 방향에 각각 밑면 한 쌍이 있음을 밝혔다.",
        "크기가 같은 마주 보는 면을 한 종류로 묶는다.",
        "서로 이웃한 두 면을 밑면으로 잡았다.",
      ],
      [
        "후보 하나 이상에서 넓이와 높이를 맞게 구했다.",
        "밑면의 두 변 옆에 그 면과 직각인 방향의 길이를 기록한다.",
        "밑면에 들어간 변을 높이로 다시 썼다.",
      ],
      [
        "한 조건에 미달하는 후보를 찾아냈다.",
        "넓이 조건을 만족하는 후보만 따로 적고 높이를 대조한다.",
        "넓이나 높이 중 하나만 맞으면 된다고 보았다.",
      ],
    ],
    explain([a, b, c, area, height]) {
      return [
        `밑면 ${cm(a)}, ${cm(c)}, 거리 ${cm(b)}`,
        "마주 보는 두 면을 밑면으로 삼을 수 있다. 크기가 같은 두 면은 뒤집어 놓아도 넓이와 높이가 같으므로 밑면의 크기는 세 가지이다.",
        `밑면의 두 변이 ${nums([a, b])}일 때 넓이는 ${mul(a, b)} 제곱센티미터이고 그 면에 직각인 높이는 ${cm(c)}이다. 두 변이 ${nums([a, c])}이면 넓이는 ${mul(a, c)} 제곱센티미터, 높이는 ${cm(b)}이며 두 변이 ${nums([b, c])}이면 넓이는 ${mul(b, c)} 제곱센티미터, 높이는 ${cm(a)}이다.`,
        `밑면 넓이가 ${m(area)} 제곱센티미터 이상인 후보는 ${m(a * c)}와 ${m(b * c)}인 경우이다. 그중 높이가 ${cm(height)} 이상인 것은 ${cm(b)}인 경우뿐이므로 밑면의 두 변은 ${cm(a)}와 ${cm(c)}이다.`,
      ];
    },
    check([a, b, c, area, height]) {
      const [x, y, z] = only(
        [
          [a, b, c],
          [a, c, b],
          [b, c, a],
        ].filter(([x, y, z]) => x * y >= area && z >= height),
      );
      return [
        `밑면 ${cm(x)}, ${cm(y)}, 거리 ${cm(z)}`,
        "세 가지",
        mul(x, y),
        cm(height) + " 이상",
      ];
    },
  }),
  family({
    key: "rail-face-schedules",
    tier: "middle",
    title: "평행 조건과 수직 조건을 잇는 전시 순서",
    insight:
      "첫 면에서 둘째 면을 수직 조건으로 거르고, 셋째 면이 둘째 면의 맞은편이어야 한다는 조건을 역으로 적용한다.",
    prerequisites: [earlier.parallel, earlier.perpendicular],
    prompt:
      "직육면체의 평행한 면은 $1$번과 $2$번, $3$번과 $4$번, $5$번과 $6$번이다. 전시에서 서로 다른 면을 한 번씩 정면으로 세 번 보여 준다. 첫 면은 $@$번이고, 둘째 면은 첫 면과 수직으로 만난다. 셋째 면은 둘째 면과 평행하다. 둘째 면에는 $@$번을 쓸 수 없고 셋째 면에는 $@$번을 쓸 수 없을 때, 가능한 둘째와 셋째 면의 번호 짝을 모두 쓰시오.",
    editions: [
      [1, 3, 5],
      [2, 4, 6],
      [3, 1, 5],
      [6, 1, 3],
    ],
    rubric: [
      [
        "첫 면의 맞은편을 둘째 후보에서 뺐다.",
        "여섯 면에서 첫 면과 그 면에 평행한 면을 먼저 지운다.",
        "첫 면과 마주 보는 면을 둘째로 골랐다.",
      ],
      [
        "둘째 면이 정해지면 셋째 면이 하나로 정해짐을 밝혔다.",
        "셋째 후보의 맞은편을 찾아 둘째가 될 수 있는지 거꾸로 확인한다.",
        "셋째 면에 이웃한 면을 짝지었다.",
      ],
      [
        "한 가지 금지 조건을 적용했다.",
        "둘째와 셋째를 두 칸으로 적은 표에서 금지 번호가 든 줄을 각각 지운다.",
        "번호가 금지된 순서를 구별하지 않았다.",
      ],
    ],
    explain([first, stop2, stop3]) {
      const options = range(1, 6).filter(
        (n) => ![first, opposite(first)].includes(n),
      );
      const allowed = options.filter(
        (n) => n !== stop2 && opposite(n) !== stop3,
      );
      const answer = m(
        allowed.map((n) => "(" + n + "," + opposite(n) + ")").join(", "),
      );
      return [
        answer,
        `첫 면 ${m(first)}번과 맞은편 ${m(opposite(first))}번은 만나지 않는다. 나머지 ${nums(options)}번은 첫 면과 직각으로 만나므로 둘째 면이 될 수 있다.`,
        `셋째 면은 둘째 면과 마주 보는 하나의 면이다. 둘째·셋째 순서로 쓰면 후보는 ${m(options.map((n) => "(" + n + "," + opposite(n) + ")").join(", "))}이다.`,
        `둘째 자리에 ${m(stop2)}번이 있거나 셋째 자리에 ${m(stop3)}번이 있는 짝을 뺀다. 따라서 남는 짝은 ${answer}이다.`,
      ];
    },
    check([first, stop2, stop3]) {
      const candidates = range(1, 6).flatMap((a) =>
        pairs
          .filter((p) => p.includes(a) && !p.includes(first))
          .map((p) => [a, only(p.filter((b) => b !== a))]),
      );
      const format = (ps: number[][]) =>
        m(ps.map((p) => "(" + p.join(",") + ")").join(", "));
      return [
        format(candidates.filter(([a, b]) => a !== stop2 && b !== stop3)),
        nums(candidates.map(([a]) => a)),
        format(candidates),
        m(stop3) + "번이 있는 짝",
      ];
    },
  }),
  family({
    key: "opposite-label-matching",
    tier: "high",
    title: "짝 목록과 합의 조건으로 면 이름 복원하기",
    insight:
      "세 평행 쌍에 한 장씩 들어갈 두 색의 번호를 순서 없이 짝짓고, 합의 공통 조건과 금지 쌍을 함께 적용한다.",
    prerequisites: [earlier.parallel, earlier.multiples, earlier.pattern],
    prompt:
      "직육면체의 각 면에 번호 카드 한 장씩을 붙였다. 빨간 카드의 번호는 $1,2,3$이고 파란 카드의 번호는 $@$,$@$,$@$이다. 모든 마주 보는 두 면은 색이 다르고 번호의 합이 짝수이다. 빨간 $@$번과 파란 $@$번은 모서리에서 직각으로 만난다. 마주 보는 세 쌍을 빨간 번호 순서로 모두 쓰시오.",
    editions: [
      [5, 6, 9, 1, 5],
      [5, 8, 11, 3, 5],
      [7, 12, 13, 1, 13],
      [9, 14, 15, 3, 15],
    ],
    rubric: [
      [
        "두 색에서 한 장씩 짝지어야 함을 밝혔다.",
        "카드를 색에 따라 두 줄로 놓고 맞은편 짝을 잇는다.",
        "같은 색 번호끼리도 맞은편으로 놓았다.",
      ],
      [
        "짝수인 번호끼리 마주 보아야 함을 알아냈다.",
        "빨간 번호마다 합이 짝수인 파란 번호를 모두 적는다.",
        "홀수와 짝수를 더해 짝수가 될 수 있다고 보았다.",
      ],
      [
        "직각으로 만나는 두 면을 같은 짝에서 제외했다.",
        "두 홀수 쌍의 가능한 두 배치를 만들어 충돌하는 배치를 지운다.",
        "서로 직각인 두 면을 마주 보는 면으로 남겼다.",
      ],
    ],
    explain([a, b, c, red, blue]) {
      const left = red === 1 ? (c === blue ? a : c) : blue;
      const right = left === a ? c : a;
      const answer = m("(1," + left + "), (2," + b + "), (3," + right + ")");
      return [
        answer,
        "직육면체에서 마주 보는 면은 평행하고 세 쌍이다. 쌍마다 빨간 면 하나와 파란 면 하나를 써야 하므로 카드가 한 쌍에서 쓰이면 다른 쌍에서는 쓸 수 없다.",
        `합이 짝수이려면 두 수가 모두 짝수이거나 모두 홀수여야 한다. 짝수는 빨간 $2$번과 파란 ${m(b)}번뿐이라 이 둘을 짝짓는다. 빨간 $1$번과 $3$번은 파란 ${nums([a, c])}번 중 하나씩과 짝을 이룬다.`,
        `빨간 ${m(red)}번과 파란 ${m(blue)}번은 직각으로 만나므로 같은 쌍에서 제외한다. 다른 홀수 카드가 빨간 ${m(red)}번과 짝이 되고 남은 두 홀수 카드가 서로 짝이 된다. 따라서 세 쌍은 ${answer}이다.`,
      ];
    },
    check([a, b, c, red, blue]) {
      const ps = [a, b, c];
      const [x, y, z] = only(
        ps
          .flatMap((i) =>
            ps
              .filter((j) => j !== i)
              .map((j) => [i, j, only(ps.filter((k) => k !== i && k !== j))]),
          )
          .filter(
            (p) =>
              p.every((n, i) => (n + i + 1) % 2 === 0) && p[red - 1] !== blue,
          ),
      );
      return [
        m("(1," + x + "), (2," + y + "), (3," + z + ")"),
        "평행하고 세 쌍",
        m(y) + "번뿐",
        m(blue) + "번은 직각",
      ];
    },
  }),
  family({
    key: "cycling-base-displays",
    tier: "high",
    title: "다른 밑면을 이어 고르는 전시 방법의 수",
    insight:
      "직전과 다른 밑면 종류를 고르는 순서를 첫 선택으로 분해하고, 마지막 회차까지의 경우를 같은 종류와 다른 종류로 나누어 센다.",
    prerequisites: [earlier.pattern, earlier.inverse, earlier.multiples],
    prompt:
      "세 변의 길이가 서로 다른 직육면체 모형을 전시한다. 마주 보는 면 중 한 쌍을 밑면으로 삼아 한 회차마다 놓는 방향을 정한다. 밑면 한 쌍에서 위아래만 뒤집은 것은 같은 방향이다. 한 전시는 $@$회차이고, 바로 이웃한 회차에서 같은 방향을 쓰지 않으며 마지막 회차는 첫 회차와 같은 방향이다. 회차 순서대로 방향을 고르는 방법은 몇 가지인지 설명하시오.",
    editions: [[4], [5], [6], [7]],
    rubric: [
      [
        "한 회차에 밑면 방향이 세 가지임을 밝혔다.",
        "세 방향에 이름을 붙여 첫 방향을 하나로 고정한다.",
        "위아래만 바뀐 배치를 별개의 방향으로 셌다.",
      ],
      [
        "첫 방향과 같은 경우와 다른 경우로 나눴다.",
        "마지막 회차에서 첫 방향으로 끝나는 전시를 거꾸로 추적한다.",
        "첫 방향과 다른 모든 기록이 바로 첫 방향으로만 이어진다고 보았다.",
      ],
      [
        "한 회차의 경우의 수를 계산했다.",
        "투명한 세 칸 표에 앞 회차에서 올 수 있는 경우를 더해 표를 완성한다.",
        "첫 방향이 고정된 수를 전체 방법 수로 답했다.",
      ],
    ],
    explain([n]) {
      let same = 1,
        different = 0;
      const table = [[same, different]];
      for (let k = 2; k <= n; k++) {
        [same, different] = [different, 2 * same + different];
        table.push([same, different]);
      }
      return [
        `${m(3 * same)}가지`,
        "서로 평행한 두 면을 한 쌍으로 묶으면 밑면으로 삼을 수 있는 방향은 세 가지이다. 첫 방향 하나를 정하면 첫 회차에는 그와 같은 방향으로 끝나는 기록이 하나, 다른 방향으로 끝나는 기록은 없다.",
        `앞 회차가 첫 방향과 같으면 다른 두 방향 중 하나로만 이어진다. 앞 회차가 첫 방향과 다르면 첫 방향이나 남은 다른 방향으로 각각 하나씩 이어진다. 이에 따라 같은 방향, 다른 방향으로 끝나는 수를 회차 순서대로 쓰면 ${m(table.map((p) => "(" + p.join(",") + ")").join(", "))}이다.`,
        `첫 방향을 하나로 정했을 때 ${m(n)}회차가 첫 방향과 같은 기록은 ${m(same)}가지이다. 첫 방향마다 같은 수의 기록이 있고 첫 방향이 다른 기록은 서로 다르므로 전체는 ${mul(3, same)}가지이다.`,
      ];
    },
    check([n]) {
      let records = [[0]];
      for (let k = 1; k < n; k++)
        records = records.flatMap((r) =>
          [0, 1, 2].filter((d) => d !== r.at(-1)).map((d) => [...r, d]),
        );
      const same = records.filter((r) => r.at(-1) === 0).length;
      return [
        `${m(3 * same)}가지`,
        "방향은 세 가지",
        "(" + same + "," + (records.length - same) + ")",
        mul(3, same),
      ];
    },
  }),
];
