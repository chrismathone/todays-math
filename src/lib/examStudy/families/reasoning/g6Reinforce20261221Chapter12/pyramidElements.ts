import {
  chapter12Family,
  mark,
  markMethods,
  proof,
  integer as num,
  equalityResult as resultValue,
  range,
  solid,
  solidBaseSides,
  cm,
  pyramidName,
  pairs,
  requireCondition,
} from "./shared";

const hangingApex = chapter12Family({
  key: "two-vertical-apices",
  lesson: 5,
  difficulty: "심화하",
  title: "마주 보는 각뿔 꼭짓점 사이의 틈",
  prerequisites: ["e6-1-2-4-c2", "e5-2-5-3-c1"],
  insight:
    "위아래 두 밑면 사이의 수직 거리를 두 각뿔의 높이와 꼭짓점 사이 틈으로 나누고 높이의 차를 적용한다.",
  prompt:
    "아래 칸막이에는 꼭대기가 위를 보도록 각뿔의 밑면을 붙이고, 위 칸막이에는 꼭대기가 아래를 보도록 다른 각뿔의 밑면을 붙였다. 두 칸막이는 수평이고 서로의 수직 거리는 $@\\,\\mathrm{cm}$이다. 두 꼭대기는 같은 수직선 위에 있고 그 사이에 $@\\,\\mathrm{cm}$의 틈이 있다. 아래 각뿔이 위 각뿔보다 $@\\,\\mathrm{cm}$ 더 높다. 아래와 위 각뿔의 높이를 차례로 구하시오.",
  editions: [
    [23, 5, 4],
    [29, 6, 7],
    [34, 8, 6],
    [41, 10, 9],
  ],
  explain([total, gap, delta]) {
    const available = total - gap,
      shorter = (available - delta) / 2,
      taller = shorter + delta;
    const answer = `${cm(taller)}, ${cm(shorter)}`;
    return {
      answer,
      ...markMethods(
        "각뿔의 높이는 꼭대기에서 밑면까지의 수직 거리이다. 밑면이 위쪽에 있어도 이 높이의 뜻은 같다.",
        [
          mark(
            `한 수직선 위에 아래 각뿔 높이, 꼭대기 사이의 틈, 위 각뿔 높이가 차례로 놓인다. 두 높이의 합은 ${cm(`${total}-${gap}=${available}`)}이다.`,
            "수직선에서 꼭대기 사이의 틈을 두 높이와 구별했다.",
            "두 칸막이 사이의 길이를 세 구간으로 나누어 선분으로 그려도 된다.",
            "칸막이 사이의 거리에서 틈을 빼지 않았다.",
          ),
          mark(
            `아래쪽 높이에서 더 긴 ${cm(delta)}를 덜어 내면 위와 같은 높이 두 개가 된다. 한 높이는 ${cm(`(${available}-${delta})\\div2=${shorter}`)}이다.`,
            "두 높이의 차를 덜어 내면 같은 높이가 둘이 됨을 설명했다.",
            "두 높이의 평균을 구하고 차의 반을 덜어 위 각뿔의 높이를 얻어도 된다.",
            "높이의 차 전체를 두 높이에서 각각 빼었다.",
          ),
          mark(
            `위 각뿔은 ${cm(shorter)}이고, 아래 각뿔은 거기에 ${cm(delta)}를 더한 ${cm(taller)}이다. 틈과 두 높이를 더하면 ${cm(`${taller}+${gap}+${shorter}=${total}`)}이다.`,
            "두 높이를 구했으나 위와 아래의 순서를 확인하지 않았다.",
            "두 높이의 차도 주어진 차와 일치하는지 확인해도 된다.",
            "아래 높이와 위 높이를 서로 바꾸어 썼다.",
          ),
        ],
        `따라서 아래와 위의 높이는 차례로 ${answer}이다.`,
      ),
    };
  },
  check([total, gap, difference]) {
    const [a] = range(1, total - 1).filter(
      (h) => h + gap + (h - difference) === total,
    );
    return proof(
      `${cm(a)}, ${cm(a - difference)}`,
      resultValue(cm(total - gap)),
      resultValue(cm(a - difference)),
      cm(a),
    );
  },
});

const loosePlugs = chapter12Family({
  key: "loose-joints",
  lesson: 5,
  difficulty: "심화하",
  title: "꼭짓점 연결 부품을 빼고 남은 막대 끝",
  prerequisites: ["e6-1-2-4-c3", "e5-2-5-1-c3"],
  insight:
    "한 밑면 꼭짓점에 모이는 세 막대와 꼭대기에 모이는 막대 수를 구별하고, 같은 막대의 양 끝이 모두 풀리는 경우를 따로 센다.",
  prompt:
    "그림에서 점 $\\mathrm{P}$는 각뿔의 꼭대기이다. 각뿔 뼈대에서 모든 모서리를 막대로, 모든 꼭짓점을 연결 마개로 만들었다. 막대와 마개는 원래 자리에 놓고 마개 한 개를 빼었더니 연결이 풀린 막대 끝이 $@$개이다. 다른 마개를 한 개 더 빼었을 때, 두 끝이 모두 풀린 막대는 몇 개이고 한쪽 끝만 풀린 막대는 몇 개인지 구하시오. 처음 각뿔의 이름과 이유를 함께 쓰시오.",
  editions: [[5], [6], [7], [8]],
  figure: ([n]) => solid("pyramid", n),
  explain([n]) {
    const one = n + 1;
    const answer = `${pyramidName(n)}, 두 끝 ${num(1)}개, 한쪽 끝 ${num(one)}개`;
    return {
      answer,
      ...markMethods(
        "마개는 꼭짓점에 있고 막대 끝은 그 꼭짓점에 만나는 모서리마다 하나씩 있다.",
        [
          mark(
            `밑면 꼭짓점에는 밑면의 모서리 두 개와 꼭대기로 가는 모서리 한 개만 닿는다. ${num(n)}은 ${num(3)}보다 크므로 처음 뺀 마개는 꼭대기에 있다. 꼭대기에서 나온 모서리 수가 밑면 꼭짓점 수이므로 ${pyramidName(n)}이다.`,
            "처음 뺀 마개가 꼭대기에 있다는 점을 밝혔다.",
            "각 종류의 꼭짓점에서 모서리가 몇 개씩 뻗는지 그림에서 확인해도 된다.",
            "각 꼭짓점의 마개에 모서리 세 개가 모인다고 생각했다.",
          ),
          mark(
            "두 번째 마개는 밑면 꼭짓점 중 하나이다. 그 꼭짓점과 꼭대기를 잇는 막대만 두 끝이 모두 풀린다.",
            "두 번째 마개가 밑면에 있음을 밝혔다.",
            "두 마개를 잇는 모서리를 표시하고 양쪽 끝을 확인해도 된다.",
            "두 번째 마개에 닿은 막대 세 개가 모두 양쪽 끝에서 풀린다고 보았다.",
          ),
          mark(
            `꼭대기에서 나온 나머지 ${num(n - 1)}개와 두 번째 마개에 닿은 밑면 막대 ${num(2)}개는 끝이 하나만 풀렸다. 따라서 한쪽 끝만 풀린 막대는 ${num(`${n - 1}+2=${one}`)}개이다.`,
            "한쪽 끝만 풀린 막대의 두 종류 중 하나를 바르게 셌다.",
            `새로 풀린 막대 끝 ${num(3)}개를 더한 뒤 양끝이 모두 풀린 막대에 해당하는 끝 둘을 빼도 된다.`,
            "두 끝이 모두 풀린 막대를 한쪽 끝만 풀린 막대에 넣었다.",
          ),
        ],
        `따라서 모형은 ${pyramidName(n)}이고, 두 끝이 모두 풀린 막대는 한 개, 한쪽 끝만 풀린 막대는 ${num(one)}개이다.`,
      ),
    };
  },
  check([n], figure) {
    const m = solidBaseSides(figure),
      rim = range(1, m);
    const rods = rim.flatMap((i) => [
      [i, (i % m) + 1],
      [0, i],
    ]);
    requireCondition(rods.filter((r) => r.includes(0)).length === n);
    const degrees = rods.map((r) => r.filter((i) => i === 0 || i === 1).length);
    const two = degrees.filter((d) => d === 2).length,
      one = degrees.filter((d) => d === 1).length;
    return proof(
      `${pyramidName(n)}, 두 끝 ${num(two)}개, 한쪽 끝 ${num(one)}개`,
      pyramidName(n),
      "막대만 두 끝",
      resultValue(one),
    );
  },
});

const shortcuts = chapter12Family({
  key: "rim-or-apex",
  lesson: 5,
  difficulty: "심화중",
  title: "각뿔 꼭대기를 지나가는 지름길",
  prerequisites: ["e6-1-2-4-c3", "e4-2-6-1-c6"],
  insight:
    "밑면 둘레의 두 방향과 꼭대기를 거치는 경로를 나누고, 각 부류에서 가장 짧은 경로를 먼저 골라 비교한다.",
  prompt:
    "그림과 같이 밑면이 정$@$각형인 각뿔이 있다. 한 밑면 모서리의 길이는 $@\\,\\mathrm{cm}$이고, 꼭대기 점 $\\mathrm{P}$에서 밑면으로 내려가는 각 모서리의 길이는 $@\\,\\mathrm{cm}$이다. 밑면 꼭짓점 두 곳을 잡았더니, 밑면 둘레에서 한쪽 방향으로 모서리 $@$개를 지나면 한 곳에서 다른 곳에 닿는다. 모서리만 따라갈 때 최단 거리를 구하고, 최단 거리로 가는 길 가운데 꼭대기를 거치는 길이 있는지도 설명하시오. 그림은 길이의 비를 나타내지 않는다.",
  editions: [
    [5, 6, 7, 2],
    [6, 5, 6, 3],
    [7, 6, 8, 4],
    [8, 7, 14, 4],
  ],
  figure: ([n]) => solid("pyramid", n),
  explain([n, side, rise, k]) {
    const alt = n - k,
      around = Math.min(k, alt) * side,
      through = 2 * rise;
    const shortest = Math.min(around, through),
      has = through <= around;
    const answer = `${cm(shortest)}, 꼭대기를 거치는 최단 길 ${has ? "있음" : "없음"}`;
    return {
      answer,
      ...markMethods(
        "가장 짧게 가려면 이미 지난 모서리를 돌아오거나 같은 꼭짓점을 여러 번 지날 필요가 없다.",
        [
          mark(
            `꼭대기를 지나지 않으면 밑면 둘레에서 한 방향만 택한다. 양쪽 방향에서 모서리 수가 각각 ${num(k)}개와 ${num(alt)}개이므로 둘레로 가는 최단 길이는 ${cm(around)}이다.`,
            "둘레의 한쪽 길을 바르게 구했다.",
            "밑면의 전체 둘레에서 한쪽 길을 빼어 다른 한쪽을 구해도 된다.",
            "주어진 방향의 길이가 언제나 더 짧다고 보았다.",
          ),
          mark(
            `꼭대기를 거치려면 올라가는 모서리와 내려오는 모서리가 적어도 하나씩 필요하다. 출발과 도착의 꼭짓점에서 바로 잇는 모서리를 쓰면 밑면 둘레를 더 걷지 않으므로 이때 최단 길이는 ${cm(`${rise}\\times2=${through}`)}이다.`,
            "꼭대기로 올라가는 모서리와 내려가는 모서리를 하나씩 셌다.",
            "꼭대기를 포함하는 모든 길은 이 두 모서리 길이 이상이라는 점으로 비교해도 된다.",
            "꼭대기까지의 한 모서리 길이를 전체 길이로 보았다.",
          ),
          mark(
            `둘레의 최단 길이 ${cm(around)}와 꼭대기를 거치는 최단 길이 ${cm(through)} 중 가장 짧은 길이는 ${cm(shortest)}이다. ${has ? "꼭대기를 거치는 길도 이 길이와 같으므로 최단 길이 된다." : "꼭대기를 거치는 길은 그보다 길어서 최단 길이 되지 않는다."}`,
            "두 길이를 계산했으나 같을 때 가능한 길을 함께 확인하지 않았다.",
            "세 경로의 길이를 한 표에 쓰고 최솟값과 그에 해당하는 경로를 모두 표시해도 된다.",
            "두 길이가 같을 때 둘레 길만 답으로 보았다.",
          ),
        ],
        `따라서 최단 거리는 ${cm(shortest)}이고 꼭대기를 거치는 최단 경로는 ${has ? "있다" : "없다"}.`,
      ),
    };
  },
  check([n, a, b, k]) {
    const rim = range(0, n - 1);
    const edges = rim.flatMap((i) => [
      [i, (i + 1) % n, a],
      [i, n, b],
    ]);
    function explore(
      at: number,
      seen: number[],
      length: number,
    ): { length: number; apex: boolean }[] {
      if (at === k) return [{ length, apex: seen.includes(n) }];
      return edges.flatMap(([x, y, w]) => {
        const next = at === x ? y : at === y ? x : -1;
        return next < 0 || seen.includes(next)
          ? []
          : explore(next, [...seen, next], length + w);
      });
    }
    const routes = explore(0, [0], 0),
      shortest = Math.min(...routes.map((r) => r.length));
    const around = Math.min(
      ...routes.filter((r) => !r.apex).map((r) => r.length),
    );
    const through = Math.min(
      ...routes.filter((r) => r.apex).map((r) => r.length),
    );
    return proof(
      `${cm(shortest)}, 꼭대기를 거치는 최단 길 ${routes.some((r) => r.length === shortest && r.apex) ? "있음" : "없음"}`,
      cm(around),
      resultValue(cm(through)),
      cm(shortest),
    );
  },
});

const inventoryMix = chapter12Family({
  key: "mixed-edge-bundles",
  lesson: 5,
  difficulty: "심화중",
  title: "두 각뿔의 옆모서리 묶음과 꼭짓점 마개 복원",
  prerequisites: ["e6-1-2-4-c3", "e4-2-6-1-c6"],
  insight:
    "밑면의 변이 하나 늘 때 각뿔의 두 모서리 묶음과 꼭짓점 수가 어떻게 달라지는지 이용해 잘못 합산한 자료를 해석한다.",
  prompt:
    "밑면의 변의 수가 서로 다른 두 각뿔 모형이 있다. 첫 각뿔의 밑면은 둘째 각뿔의 밑면보다 변이 $@$개 적다. 두 모형용 부품 상자에는 꼭대기에서 밑면으로 뻗는 막대가 두 모형 몫 다 있고, 밑면용 막대는 첫 각뿔 몫만 들어 있다. 이 상자에 막대가 모두 $@$개 들어 있다. 두 모형의 이름과 상자에 더 넣어야 할 밑면용 막대 수, 두 모형에 필요한 꼭짓점 마개 수의 합을 구하시오.",
  editions: [
    [1, 13],
    [2, 17],
    [3, 21],
    [4, 22],
  ],
  explain([gap, total]) {
    const a = (total - gap) / 3,
      b = a + gap,
      v = a + b + 2;
    const answer = `${pyramidName(a)}, ${pyramidName(b)}, 막대 ${num(b)}개, 마개 ${num(v)}개`;
    return {
      answer,
      ...markMethods(
        "각뿔 하나에서 밑면에 들어가는 막대 수와 꼭대기에서 내려가는 막대 수는 모두 밑면의 변 수와 같다.",
        [
          mark(
            `첫 각뿔 몫은 밑면 막대와 꼭대기에서 내려가는 막대가 한 묶음씩 있다. 둘째 몫은 꼭대기에서 내려가는 막대만 있고, 그 묶음은 첫 각뿔의 한 묶음보다 ${num(gap)}개 많다.`,
            "둘째 각뿔에 들어갈 막대 중 빠진 종류를 구별했다.",
            "막대를 밑면 모서리와 옆모서리 두 칸으로 나누어 표를 그려도 된다.",
            "둘째 각뿔의 밑면용 막대도 상자에 들어 있다고 보았다.",
          ),
          mark(
            `둘째 각뿔 몫에서 ${num(gap)}개를 덜면 같은 크기의 막대 묶음이 세 개 된다. 첫 밑면의 변은 ${num(`(${total}-${gap})\\div3=${a}`)}개이고 둘째는 ${num(b)}개이다.`,
            "두 모형의 변 수를 같게 맞추는 계산을 하였다.",
            "첫 밑면의 변 수를 한 가지씩 넣어 상자에 들어 있는 수를 비교해도 된다.",
            "막대 묶음을 두 개로 세어 둘로 나누었다.",
          ),
          mark(
            `둘째 밑면의 막대가 없으므로 ${num(b)}개를 더 넣어야 한다. 꼭짓점 마개는 각 모형의 밑면 꼭짓점뿐 아니라 각 모형의 꼭대기에도 필요하므로 ${num(`${a}+${b}+2=${v}`)}개이다.`,
            "두 모형에 필요한 마개를 밑면 꼭짓점부터 바르게 셌다.",
            "두 각뿔에서 꼭짓점을 각각 센 뒤 합해도 된다.",
            "두 각뿔의 꼭대기를 합쳐 한 마개만 더했다.",
          ),
        ],
        `따라서 두 모형은 각각 ${pyramidName(a)}, ${pyramidName(b)}이다.`,
      ),
    };
  },
  check([gap, total]) {
    const [result] = pairs(range(3, 10)).filter(
      ([a, b]) => a + a + b === total && b - a === gap,
    );
    const [a, b] = result;
    return proof(
      `${pyramidName(a)}, ${pyramidName(b)}, 막대 ${num(b)}개, 마개 ${num(a + b + 2)}개`,
      gap,
      resultValue(a),
      [num(b), resultValue(a + b + 2)],
    );
  },
});

const twoAtEachPoint = chapter12Family({
  key: "two-edge-marks-per-corner",
  lesson: 5,
  difficulty: "심화상",
  title: "꼭짓점마다 색칠한 모서리가 두 개씩 되게 하기",
  prerequisites: ["e6-1-2-4-c3", "e4-2-6-1-c6"],
  insight:
    "꼭대기의 조건으로 색칠할 옆모서리가 정확히 두 개임을 얻고, 아랫점의 남는 차수에서 빼야 할 밑면 모서리를 역으로 정한다.",
  prompt:
    "그림과 같이 밑면의 꼭짓점이 $@$개인 각뿔에서 밑면의 꼭짓점에 둘레를 따라 $1$번부터 번호를 붙였다. 몇몇 모서리를 끝까지 칠하여 모든 꼭짓점에서 칠한 모서리가 꼭 두 개씩 만나게 하려고 한다. 단, 꼭대기 점 $\\mathrm{P}$에서 밑면의 $@$번 꼭짓점으로 내려가는 모서리는 칠하지 않는다. 칠할 수 있는 두 꼭대기 쪽 모서리가 각각 어느 꼭짓점으로 내려가는지 가능한 번호 짝을 모두 쓰시오. 경우마다 칠하지 않는 밑면 모서리도 어떻게 정해지는지 설명하시오.",
  editions: [
    [5, 2],
    [6, 3],
    [7, 4],
    [8, 1],
  ],
  figure: ([n]) => solid("pyramid", n),
  explain([n, excluded]) {
    const order = range(1, n),
      matches = order
        .flatMap((a) => {
          const b = (a % n) + 1;
          return a !== excluded && b !== excluded
            ? [[a, b].sort((x, y) => x - y)]
            : [];
        })
        .sort(([a, b], [c, d]) => a - c || b - d);
    const answer = matches.map((r) => num(`(${r.join(",")})`)).join(", ");
    return {
      answer,
      ...markMethods(
        "각뿔의 모서리는 밑면의 둘레를 이루는 모서리와 꼭대기에서 밑면으로 내려가는 모서리로 나뉜다.",
        [
          mark(
            `꼭대기에서도 칠한 모서리가 두 개여야 하므로 꼭대기 쪽 모서리 두 개만 칠한다. 선택하지 않은 밑면 꼭짓점은 둘레의 이웃한 두 모서리를 모두 칠해야 한다.`,
            "꼭대기 쪽에서 두 모서리만 고름을 설명했다.",
            "각 밑면 꼭짓점으로 내려오는 모서리를 칠했는지에 따라 둘레에서 필요한 수를 표로 정리해도 된다.",
            "꼭대기에서 내려오는 모서리를 모두 칠한다.",
          ),
          mark(
            "선택한 밑면 꼭짓점 둘에서는 둘레의 이웃한 두 모서리 중 하나씩을 칠하지 않아야 한다. 안 칠한 밑면 모서리의 양 끝은 모두 선택한 꼭짓점이어야 하므로, 두 선택 꼭짓점은 이웃한다. 둘을 잇는 모서리만 안 칠하면 각 점에서 정확히 두 개씩 만난다.",
            "선택한 밑면 꼭짓점마다 안 칠한 둘레 모서리가 하나 필요함을 보였다.",
            "안 칠한 밑면 모서리를 먼저 골라 양 끝으로 내려오는 모서리 두 개를 칠해도 된다.",
            "이웃하지 않은 두 점을 골라 각각 다른 둘레 모서리를 안 칠하면서 그 모서리의 반대쪽 끝을 확인하지 않았다.",
          ),
          mark(
            `따라서 이웃 번호 중 ${num(excluded)}번이 포함된 두 쌍만 제외하면 된다. 남는 번호 짝은 ${answer}이며 다른 가능성은 없다.`,
            "금지한 번호를 쓰지 않는 이웃 짝 하나를 제시했다.",
            "밑면의 모서리를 원을 따라 하나씩 확인해 금지된 꼭짓점에 닿는 두 개만 지워도 된다.",
            "마지막 번호와 처음 번호가 이웃한다는 점을 빠뜨렸다.",
          ),
        ],
        `따라서 번호 짝은 ${answer}이고, 각 경우 그 두 번호의 꼭짓점을 잇는 밑면의 모서리만 칠하지 않는다.`,
      ),
    };
  },
  check([n, excluded]) {
    const rim = range(1, n);
    const matches = pairs(rim).filter(([a, b]) => {
      if (a === excluded || b === excluded) return false;
      return rim.some((skip) =>
        rim.every((i) => {
          const previous = ((i + n - 2) % n) + 1;
          return (
            Number(i === a || i === b) +
              Number(i !== skip) +
              Number(previous !== skip) ===
            2
          );
        }),
      );
    });
    const answer = matches.map((r) => num(`(${r.join(",")})`)).join(", ");
    return proof(answer, "두 개만 칠한다", "두 선택 꼭짓점은 이웃한다", answer);
  },
});

const minimumFrame = chapter12Family({
  key: "least-connected-wire",
  lesson: 5,
  difficulty: "심화상",
  title: "각뿔 뼈대의 모든 꼭짓점을 잇는 가장 짧은 철사",
  prerequisites: ["e6-1-2-4-c3", "e5-2-5-1-c2"],
  insight:
    "연결에 필요한 모서리 수의 하한을 세우고, 값싼 둘레 모서리를 모두 쓰되 분리된 밑면 묶음을 꼭대기에서 연결해 하한을 달성한다.",
  prompt:
    "밑면의 꼭짓점이 $@$개인 각뿔 뼈대에서 꼭짓점은 모두 그대로 두고 모서리 막대는 일부만 남긴다. 남긴 막대를 따라 아무 두 꼭짓점 사이도 갈 수 있어야 한다. 밑면의 모서리 중 $@$개는 길이가 $@\\,\\mathrm{cm}$이고 나머지는 길이가 $@\\,\\mathrm{cm}$이다. 꼭대기에서 밑면으로 내려가는 각 막대는 $@\\,\\mathrm{cm}$이다. 남길 막대 길이의 합으로 가능한 최솟값과, 그때 꼭대기에서 밑면으로 내려가는 막대를 몇 개 남기는지 구하시오. 더 짧을 수 없는 까닭과 실제 연결 방법을 설명하시오.",
  editions: [
    [5, 3, 5, 8, 6],
    [6, 3, 4, 9, 7],
    [7, 4, 5, 10, 9],
    [8, 5, 6, 12, 11],
  ],
  explain([n, shortCount, short, long, rise]) {
    const breaks = n - shortCount;
    const total = shortCount * short + breaks * rise;
    const answer = `${cm(total)}, ${num(breaks)}개`;
    return {
      answer,
      ...markMethods(
        "막대를 모두 빼면 각 꼭짓점은 다른 꼭짓점과 이어져 있지 않다. 따라서 막대를 하나씩 놓아 보며 필요한 수를 생각한다.",
        [
          mark(
            `처음에 따로인 꼭짓점은 꼭대기를 포함해 ${num(n + 1)}개이다. 한 막대는 따로 떨어져 있던 두 묶음을 많아야 한 번 합치므로 한 묶음으로 만들려면 적어도 ${num(n)}개가 필요하다.`,
            "각뿔에서 밑면 꼭짓점과 꼭대기의 수를 합했다.",
            "한 꼭짓점에서 출발하여 새 꼭짓점에 닿을 때 적어도 새 막대 하나가 필요하다고 보아도 된다.",
            "밑면 꼭짓점만 연결된 상태를 전체가 연결됐다고 보았다.",
          ),
          mark(
            `${num(n)}개 중 ${cm(short)}인 짧은 막대는 많아야 ${num(shortCount)}개 쓴다. 나머지는 꼭대기로 가는 ${cm(rise)}인 막대 또는 그보다 긴 ${cm(long)}인 막대이므로 합은 적어도 ${cm(`${shortCount}\\times${short}+${breaks}\\times${rise}=${total}`)}이다.`,
            "짧은 막대의 수에 한계가 있음을 밝혔다.",
            `가장 짧은 막대부터 ${num(n)}개를 고른다고 보고 길이의 합을 구해도 된다.`,
            "밑면의 막대가 모두 더 짧다고 보고 전부 고른다.",
          ),
          mark(
            `밑면에서 긴 막대 ${num(breaks)}개를 빼고 짧은 막대를 모두 남기면, 끊긴 자리마다 둘레가 갈라져 ${num(breaks)}묶음이 된다. 한 꼭짓점만 남은 묶음도 센다. 각 묶음의 한 꼭짓점에서 꼭대기로 막대를 하나씩 남기면 전체가 이어진다. 이 배치는 짧은 막대와 ${cm(rise)} 막대만 써서 최솟값을 이룬다.`,
            "긴 막대를 빼고 남은 밑면을 몇 묶음으로 나눌 수 있는지 설명했다.",
            "끊긴 모서리 바로 다음에 오는 꼭짓점을 각각 꼭대기와 이어도 된다.",
            "떨어진 꼭짓점 하나를 연결해야 할 묶음에서 빠뜨렸다.",
          ),
        ],
        `따라서 최솟값은 ${cm(total)}이고, 꼭대기에서 내려가는 막대를 ${num(breaks)}개 남긴다.`,
      ),
    };
  },
  check([n, s, a, b, c]) {
    const r = n - s;
    const order = range(0, n - 1);
    function least(longEdges: readonly number[]) {
      const costs = order
        .flatMap((i) => [
          {
            i,
            j: (i + 1) % n,
            cost: longEdges.includes(i) ? b : a,
            spoke: false,
          },
          { i, j: n, cost: c, spoke: true },
        ])
        .sort((p, q) => p.cost - q.cost);
      const components = range(0, n);
      let length = 0,
        spokes = 0;
      for (const e of costs) {
        const x = components[e.i],
          y = components[e.j];
        if (x === y) continue;
        length += e.cost;
        spokes += Number(e.spoke);
        for (const p of range(0, n)) if (components[p] === y) components[p] = x;
      }
      return { length, spokes };
    }
    const patterns = range(1, (1 << n) - 2)
      .map((mask) => order.filter((i) => (mask & (1 << i)) !== 0))
      .filter((xs) => xs.length === r && n - xs.length === s);
    const [result, ...others] = patterns.map(least);
    requireCondition(
      others.every(
        (x) => x.length === result.length && x.spokes === result.spokes,
      ),
    );
    return proof(
      `${cm(result.length)}, ${num(result.spokes)}개`,
      n,
      resultValue(cm(result.length)),
      result.spokes,
    );
  },
});

export const chapter12PyramidElementFamilies = [
  hangingApex,
  loosePlugs,
  shortcuts,
  inventoryMix,
  twoAtEachPoint,
  minimumFrame,
];
