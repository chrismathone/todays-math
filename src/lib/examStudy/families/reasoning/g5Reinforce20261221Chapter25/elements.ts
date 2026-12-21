import {
  cm,
  div,
  earlier,
  eq,
  lesson,
  line,
  m,
  mul,
  name,
  nums,
  range,
  requireCondition,
} from "./shared";

const family = lesson(1);
const edgePairs = [
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 1],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 5],
  [1, 5],
  [2, 6],
  [3, 7],
  [4, 8],
] as const;

export const elements = [
  family({
    key: "open-panel-rim",
    tier: "lower",
    title: "면 하나를 빼고 남은 테두리의 두 종류",
    insight:
      "열린 자리의 네 변에 각각 다른 면이 남음을 알아내고, 한 면만 닿는 모서리와 두 면이 함께 쓰는 모서리를 나눈다.",
    prerequisites: [earlier.rectangle],
    prompt:
      "직육면체 모형 $@$개의 면 하나씩을 떼어 냈다. 남은 면은 자르지 않았다. 한 면에만 딸린 모서리에는 흰 마개를, 두 면이 함께 쓰는 모서리에는 검은 마개를 하나씩 붙인다. 필요한 흰 마개와 검은 마개의 수를 각각 구하고 까닭을 설명하시오.",
    editions: [[3], [5], [8], [11]],
    rubric: [
      [
        "떼어 낸 면이 직사각형임을 밝혔다.",
        "열린 자리의 사방에 남은 면을 하나씩 짚는다.",
        "면을 떼면 네 모서리도 없어진다고 생각했다.",
      ],
      [
        "원래 모서리가 열두 개임을 밝혔다.",
        "남은 면들의 변을 세어 한 번과 두 번 들어가는 변을 구별한다.",
        "열린 곳에서 만나지 않는 다른 모서리도 한 면에만 딸린다고 보았다.",
      ],
      [
        "한 종류의 마개 수를 맞게 계산했다.",
        "두 색 전체에서 흰 마개 수를 빼서 검은 마개 수를 구한다.",
        "한 모형의 마개 수로 답했다.",
      ],
    ],
    explain([n]) {
      return [
        `흰 마개 ${m(n * 4)}개, 검은 마개 ${m(n * 8)}개`,
        "떼어 낸 면은 직사각형이다. 그 네 변에 닿던 이웃한 면은 남아 있으므로 열린 자리의 네 모서리마다 이제 한 면만 닿는다.",
        "직육면체의 모서리 열두 개가 모두 남는다. 열린 자리의 네 모서리 외에는 두 면이 그대로 만나므로 한 모형에 검은 마개가 $12-4=8$개 필요하다.",
        `같은 작업을 ${m(n)}개에 하므로 흰 마개는 ${mul(n, 4)}개, 검은 마개는 ${mul(n, 8)}개 필요하다.`,
      ];
    },
    check([n]) {
      const one = 4,
        two = (5 * 4 - one) / 2;
      return [
        `흰 마개 ${m(n * one)}개, 검은 마개 ${m(n * two)}개`,
        "이웃한 면은 남아",
        eq("12-4", two),
        mul(n, two),
      ];
    },
  }),
  family({
    key: "three-corner-clips",
    tier: "lower",
    title: "꼭짓점의 집게가 한쪽과 양쪽에 달린 모서리",
    insight:
      "윗면의 연속된 세 꼭짓점을 잇는 모서리와 집게가 한쪽 끝에만 있는 모서리를 구별한다.",
    prerequisites: [earlier.segment, earlier.rectangle],
    prompt:
      "직육면체 상자 $@$개마다 윗면의 네 꼭짓점 중 연달아 놓인 세 꼭짓점에 집게를 하나씩 단다. 각 모서리의 두 끝을 살펴서 한쪽에만 집게가 있으면 노란 끈을, 양쪽에 있으면 파란 끈을 한 줄씩 단다. 전체 상자에 필요한 두 색의 끈 수를 설명하시오.",
    editions: [[2], [4], [7], [9]],
    rubric: [
      [
        "윗면의 둘레를 따라 집게를 표시했다.",
        "한 꼭짓점을 비워 둔 직사각형을 그려 이웃한 집게를 짝짓는다.",
        "집게 두 개를 아무렇게나 짝지어 모서리로 세었다.",
      ],
      [
        "윗면에서 한쪽만 집게가 있는 변을 찾았다.",
        "집게 아홉 끝 중 양끝 집게인 모서리에 쓰인 네 끝을 뺀다.",
        "윗면 밖으로 내려가는 모서리를 누락했다.",
      ],
      [
        "한 색의 전체 끈 수만 구했다.",
        "상자마다 두 종류를 표의 서로 다른 칸에 기록해 더한다.",
        "두 색의 수를 구별하지 않고 합만 냈다.",
      ],
    ],
    explain([n]) {
      return [
        `노란 끈 ${m(n * 5)}줄, 파란 끈 ${m(n * 2)}줄`,
        "윗면의 둘레에서 집게가 달린 세 꼭짓점을 차례로 이으면 그사이의 두 모서리는 양쪽 끝에 집게가 있다. 한 상자에 파란 끈은 두 줄 필요하다.",
        "윗면에서 집게가 없는 꼭짓점의 양옆 두 모서리는 한쪽 끝에만 집게가 있다. 집게가 있는 세 꼭짓점에서 아랫면으로 내려가는 세 모서리도 그러므로 노란 끈은 $2+3=5$줄 필요하다.",
        `아랫면의 모서리에는 집게가 없다. 따라서 모든 상자에 필요한 노란 끈은 ${mul(n, 5)}줄이고 파란 끈은 ${mul(n, 2)}줄이다.`,
      ];
    },
    check([n]) {
      const counts = edgePairs.map((pair) => pair.filter((i) => i <= 3).length);
      const one = counts.filter((c) => c === 1).length,
        two = counts.filter((c) => c === 2).length;
      return [
        `노란 끈 ${m(n * one)}줄, 파란 끈 ${m(n * two)}줄`,
        "파란 끈은 두 줄",
        eq("2+3", one),
        mul(n, one),
      ];
    },
  }),
  family({
    key: "missing-corner-tally",
    tier: "middle",
    title: "빠진 꼭짓점의 색칠 기록 복원",
    insight:
      "모서리에서 센 수를 양 끝에서 센 수로 바꾸고 알려진 일곱 꼭짓점의 합과 비교해 빠진 곳을 복원한다.",
    prerequisites: [earlier.segment, earlier.inverse],
    prompt:
      "직육면체 모형의 모서리 중 $@$개를 빨간색으로 칠했다. 각 꼭짓점에 모인 빨간 모서리 수를 그 꼭짓점의 카드에 적었는데, 카드 한 장이 없어졌다. 남은 카드에 적힌 일곱 수의 합은 $@$이다. 사라진 카드의 수와 그 꼭짓점에서 빨갛지 않은 모서리 수를 구하시오.",
    editions: [
      [4, 8],
      [5, 9],
      [7, 12],
      [8, 13],
    ],
    rubric: [
      [
        "한 모서리가 양 끝에 닿음을 짚었다.",
        "각 빨간 모서리의 끝에 점을 찍어 전체 기록 수를 센다.",
        "빨간 모서리 하나를 꼭짓점 한 곳의 기록에만 넣었다.",
      ],
      [
        "전체 카드의 합을 구했다.",
        "남은 카드의 합에 빠진 수를 더하여 원래 합이 되는지 확인한다.",
        "전체 모서리 수에서 카드의 합을 바로 뺐다.",
      ],
      [
        "한 꼭짓점에 모서리가 세 개 모임을 밝혔다.",
        "꼭짓점에서 나가는 세 방향에 빨간 것과 나머지를 나누어 표시한다.",
        "빠진 카드의 수를 칠하지 않은 수로 읽었다.",
      ],
    ],
    explain([k, kept]) {
      const missing = 2 * k - kept;
      return [
        `사라진 수 ${m(missing)}, 빨갛지 않은 모서리 ${m(3 - missing)}개`,
        `빨간 모서리 하나는 두 꼭짓점에서 각각 한 번씩 기록된다. 따라서 카드 여덟 장의 수를 모두 더하면 ${mul(k, 2)}이다.`,
        `그중 일곱 장의 합을 빼면 사라진 카드의 수는 ${eq(2 * k + "-" + kept, missing)}이다.`,
        `한 꼭짓점에는 모서리가 세 개 모인다. 그곳에서 빨갛지 않은 모서리는 ${eq("3-" + missing, 3 - missing)}개이다.`,
      ];
    },
    check([k, kept]) {
      const solutions = new Set<number>();
      for (let mask = 0; mask < 1 << edgePairs.length; mask++) {
        const red = edgePairs.filter((_, i) => mask & (1 << i));
        if (red.length !== k) continue;
        const board = range(1, 8).map(
          (vertex) =>
            red.filter(([a, b]) => a === vertex || b === vertex).length,
        );
        if (board.slice(1).reduce((a, b) => a + b, 0) === kept)
          solutions.add(board[0]);
      }
      requireCondition(solutions.size === 1);
      const [missing] = solutions;
      return [
        `사라진 수 ${m(missing)}, 빨갛지 않은 모서리 ${m(3 - missing)}개`,
        mul(k, 2),
        eq(2 * k + "-" + kept, missing),
        eq("3-" + missing, 3 - missing),
      ];
    },
  }),
  family({
    key: "three-open-panels",
    tier: "middle",
    title: "사라진 모서리로 열린 면의 배치 알아내기",
    insight:
      "세 면을 떼는 선택을 마주 보는 쌍의 유무로 분류하고, 동시에 사라진 모서리 수로 두 부류의 개수를 복원한다.",
    prerequisites: [earlier.rectangle, earlier.inverse],
    prompt:
      "직육면체 종이 상자 $@$개마다 서로 다른 면 세 장을 떼어 냈다. 모서리의 양쪽 면을 모두 떼었을 때에만 그 모서리가 사라진 것으로 센다. 모든 상자에서 사라진 모서리는 $@$개이다. 떼어 낸 세 면이 한 꼭짓점에서 만났던 상자는 몇 개인지 설명하시오.",
    editions: [
      [5, 12],
      [7, 17],
      [8, 21],
      [9, 25],
    ],
    rubric: [
      [
        "세 면 중 서로 마주 보는 두 면이 있을 수 있음을 밝혔다.",
        "각 방향의 마주 보는 면을 짝지어 세 면의 선택을 나눈다.",
        "세 면은 언제나 같은 모서리 수를 없앤다고 보았다.",
      ],
      [
        "한 경우에서 사라지는 모서리 수를 옳게 찾았다.",
        "세 면에서 둘씩 골라 만나는 쌍마다 모서리를 하나 표시한다.",
        "서로 마주 보는 두 면에도 공통 모서리가 있다고 세었다.",
      ],
      [
        "모두 두 개씩 사라진 경우의 합을 구했다.",
        "두 경우의 상자 수를 표로 바꿔 가며 합이 맞는 줄을 찾는다.",
        "모든 상자의 사라진 모서리 수를 세 개씩 묶었다.",
      ],
    ],
    explain([n, edges]) {
      const count = edges - 2 * n;
      return [
        `${m(count)}개`,
        "세 면에 마주 보는 두 면이 없다면 위아래, 앞뒤, 좌우에서 한 면씩 뽑은 셈이다. 세 면은 한 꼭짓점에서 만나고 둘씩 짝지으면 세 모서리가 사라진다.",
        "마주 보는 두 면을 함께 떼면 두 면 사이에는 공통 모서리가 없다. 나머지 한 면이 두 면 각각과 모서리를 하나씩 나누어 쓰므로 사라지는 모서리는 두 개이다.",
        `모두 두 개씩 사라졌다면 ${mul(n, 2)}개이다. 한 꼭짓점에서 만난 상자마다 한 개씩 더 사라지므로 그런 상자는 ${eq(edges + "-" + 2 * n, count)}개이다.`,
      ];
    },
    check([n, edges]) {
      const count = range(0, n).find((k) => 3 * k + 2 * (n - k) === edges);
      requireCondition(count !== undefined);
      return [
        `${m(count)}개`,
        "세 모서리가 사라진다",
        "모서리는 두 개",
        eq(edges + "-" + 2 * n, count),
      ];
    },
  }),
  family({
    key: "minimum-corner-lighting",
    tier: "high",
    title: "모든 모서리 끝을 비추는 최소 등 개수와 위치",
    insight:
      "등 하나가 맡을 수 있는 모서리 수로 하한을 만들고, 하한을 달성할 때 이웃한 등을 둘 수 없다는 조건으로 배치를 복원한다.",
    prerequisites: [earlier.segment, earlier.exact, earlier.pattern],
    prompt:
      "같은 직육면체 모형 $@$개가 있다. 각 모형의 윗면 꼭짓점을 둘레 순서대로 $1,2,3,4$라고 하고, 각각에서 바로 아래인 꼭짓점을 $5,6,7,8$이라고 한다. 꼭짓점에 등 하나를 달면 거기서 뻗는 세 모서리가 표시된다. 각 모형에서 $@$번 꼭짓점에 반드시 등을 달고 모든 모서리가 표시되게 한다. 전체 등 수를 최소로 할 때 각 모형에서 등을 다는 번호를 모두 쓰고, 전체 등 수를 구하시오.",
    editions: [
      [2, 1],
      [3, 2],
      [5, 7],
      [8, 8],
    ],
    rubric: [
      [
        "등 하나에 모서리가 세 개 대응함을 밝혔다.",
        "모서리를 중복 없이 맡는다고 가정해 열두 모서리를 세 개씩 묶는다.",
        "모든 등에서 나온 모서리가 언제나 서로 다르다고 보았다.",
      ],
      [
        "지정 꼭짓점과 이웃한 곳을 한 곳 이상 제외했다.",
        "윗면과 아랫면의 둘레를 번갈아 표시한 두 배치를 비교한다.",
        "이웃한 두 꼭짓점에 등을 달아도 최소 등으로 충분하다고 보았다.",
      ],
      [
        "배치 또는 전체 최소 등 수 한 가지를 확인했다.",
        "열두 모서리마다 정확히 한쪽 끝에 등이 있음을 하나씩 확인한다.",
        "세 방향을 모두 확인하지 않고 윗면의 둘레만 확인했다.",
      ],
    ],
    explain([n, fixed]) {
      const first = [1, 3, 6, 8],
        second = [2, 4, 5, 7];
      const lit = first.includes(fixed) ? first : second;
      const top = lit.slice(0, 2),
        bottom = lit.slice(2);
      return [
        `번호 ${nums(lit)}, 전체 ${m(4 * n)}개`,
        "등 하나가 표시하는 모서리는 세 개이다. 한 모형의 모서리는 열두 개이므로 적어도 $12\\div3=4$개가 필요하다.",
        `등을 네 개만 달면 같은 모서리를 두 번 표시할 수 없어 이웃한 꼭짓점에는 번갈아 등을 달아야 한다. ${m(fixed)}번에 등을 달면 위아래로 바로 이어진 꼭짓점 중 그 한 곳만 등을 단다. 윗면의 둘레를 차례로 따라가면 등을 다는 번호는 ${nums(top)}이고, 아랫면에서는 그 바로 아래를 빼고 ${nums(bottom)}에 달아야 한다.`,
        `이 배치에서 윗면과 아랫면의 둘레마다 번갈아 등이 있고 위아래를 잇는 모서리도 한쪽에만 등이 있다. 따라서 모든 모서리가 표시되며 가장 적은 등은 ${mul(n, 4)}개이다.`,
      ];
    },
    check([n, fixed]) {
      const feasible = range(0, 255)
        .map((mask) => range(1, 8).filter((i) => mask & (1 << (i - 1))))
        .filter(
          (lit) =>
            lit.includes(fixed) &&
            edgePairs.every(([a, b]) => lit.includes(a) || lit.includes(b)),
        );
      const size = Math.min(...feasible.map((lit) => lit.length));
      const winners = feasible.filter((lit) => lit.length === size);
      requireCondition(winners.length === 1);
      return [
        `번호 ${nums(winners[0])}, 전체 ${m(n * size)}개`,
        div(12, 3),
        nums(winners[0].slice(2)),
        mul(n, size),
      ];
    },
  }),
  family({
    key: "four-edge-connectors",
    tier: "high",
    title: "서로 다른 방향의 막대를 남겨 모든 꼭짓점 짝짓기",
    insight:
      "지정된 막대의 양 끝을 먼저 제외하고, 남은 꼭짓점 중 이어질 곳이 하나밖에 없는 곳부터 짝을 강제한다.",
    prerequisites: [earlier.rectangle, earlier.segment, earlier.multiples],
    prompt: `직육면체 윗면의 꼭짓점 ${name("A")}, ${name("B")}, ${name("C")}, ${name("D")}가 이 순서로 둘레에 있다. 바로 아래 꼭짓점은 각각 ${name("E")}, ${name("F")}, ${name("G")}, ${name("H")}이다. 모서리 ${line("AB")}, ${line("BC")}, ${line("AE")}의 길이는 각각 $@$ cm, $@$ cm, $@$ cm이다. 모서리 넷에 막대를 달아 여덟 꼭짓점에 막대 끝이 정확히 하나씩 오게 한다. ${line("AB")}와 ${line("DH")}에는 반드시 막대를 달 때, 네 막대의 길이의 합을 구하고 실제 배치도 설명하시오.`,
    editions: [
      [5, 6, 8],
      [4, 9, 7],
      [7, 3, 9],
      [9, 8, 11],
    ],
    rubric: [
      [
        "네 막대가 꼭짓점을 중복해서 쓰지 않음을 밝혔다.",
        "지정 막대 두 개의 끝을 먼저 지우고 남는 네 꼭짓점을 찾는다.",
        "지정된 두 막대가 만난다고 생각했다.",
      ],
      [
        "남는 꼭짓점 중 한 곳에서 이을 수 있는 곳을 찾았다.",
        "남은 네 꼭짓점에서 가능한 두 모서리를 직접 하나씩 이으며 확인한다.",
        "두 꼭짓점을 건너뛰어 대각선으로 이었다.",
      ],
      [
        "한 방향 막대의 길이 합을 구했다.",
        "각 막대의 길이를 하나씩 써서 더한다.",
        "네 막대가 모두 같은 길이라고 두었다.",
      ],
    ],
    explain([a, , c]) {
      return [
        cm(2 * a + 2 * c),
        `${line("AB")}와 ${line("DH")}를 고르면 꼭짓점 ${name("A")}, ${name("B")}, ${name("D")}, ${name("H")}가 이미 쓰인다. 남는 꼭짓점은 ${name("C")}, ${name("E")}, ${name("F")}, ${name("G")}이다.`,
        `${name("C")}에서 ${name("B")}나 ${name("D")}로는 이을 수 없으므로 ${line("CG")}를 골라야 한다. 그러면 남은 두 꼭짓점 ${name("E")}와 ${name("F")}는 ${line("EF")}로 이어져 네 막대가 여덟 꼭짓점을 한 번씩 쓴다.`,
        `${line("AB")}와 ${line("EF")}가 ${cm(a)}씩이고 ${line("DH")}와 ${line("CG")}가 ${cm(c)}씩이므로 길이의 합은 ${eq(a + "+" + a + "+" + c + "+" + c, 2 * a + 2 * c)} cm이다.`,
      ];
    },
    check([a, b, c]) {
      const lengths = [a, b, a, b, a, b, a, b, c, c, c, c];
      const possible = edgePairs.flatMap(([u, v], i) =>
        edgePairs.flatMap(([x, y], j) =>
          i < j && new Set([1, 2, 4, 8, u, v, x, y]).size === 8 ? [[i, j]] : [],
        ),
      );
      requireCondition(possible.length === 1);
      const [i, j] = possible[0];
      return [
        cm(a + c + lengths[i] + lengths[j]),
        name("G"),
        line("CG"),
        eq(a + "+" + a + "+" + c + "+" + c, a + c + lengths[i] + lengths[j]),
      ];
    },
  }),
];
