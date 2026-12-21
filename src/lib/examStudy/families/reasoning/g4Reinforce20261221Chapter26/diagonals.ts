import {
  family,
  list,
  m,
  only,
  point,
  range,
  requireCondition,
  result,
  segment,
  write,
} from "./shared";

const alphabet = "ABCDEFGHIJKL";
const vertices = (n: number) => [...alphabet.slice(0, n)];
const names = (points: readonly string[]) => points.map(point).join(", ");
const segments = (edges: readonly string[]) => edges.map(segment).join(", ");
const pair = (a: string, b: string) => [a, b].sort().join("");

function convexFigure(labels: string[], extra: string[] = []) {
  const coordinates = labels.map((label, i) => {
    const angle = (2 * Math.PI * i) / labels.length - Math.PI / 2;
    return {
      key: label || "Unmarked" + i,
      label,
      x: Math.cos(angle),
      y: Math.sin(angle),
    };
  });
  return {
    version: 2,
    points: Object.fromEntries(
      coordinates.map(({ key, x, y }) => [
        key,
        { x: Math.round(89 * x), y: Math.round(89 * y), dot: true },
      ]),
    ),
    labels: Object.fromEntries(
      coordinates
        .filter(({ label }) => label)
        .map(({ key, label, x, y }) => [
          key,
          { text: label, dx: Math.round(15 * x), dy: Math.round(15 * y) },
        ]),
    ),
    segments: Object.fromEntries([
      ...coordinates.map(({ key }, i) => [
        "Side" + i,
        { points: [key, coordinates[(i + 1) % coordinates.length].key] },
      ]),
      ...extra.map((edge) => ["Guide" + edge, { points: [...edge] }]),
    ]),
    style: { padding: 25, font_size: 16 },
  };
}

function edgeSet(order: string[]) {
  return new Set(
    order.map((name, i) => pair(name, order[(i + 1) % order.length])),
  );
}

const twoEnds = family({
  key: "one-diagonal-two-records",
  lesson: 3,
  difficulty: "심화하",
  title: "두 꼭짓점 검사표에 함께 적힌 대각선",
  insight:
    "각 꼭짓점에서 그을 수 있는 대각선을 따로 센 뒤, 두 기록에 들어간 바로 한 선분을 찾는다.",
  prerequisites: ["e4-2-6-1-c6", "e3-1-2-1-c6"],
  geometryPoints: alphabet,
  prompt:
    "그림의 다각형에는 꼭짓점이 $@$개 있다. 한 학생은 점 $\\mathrm{A}$를 한 끝으로 하는 대각선을, 다른 학생은 점 $\\mathrm{C}$를 한 끝으로 하는 대각선을 빠짐없이 그렸다. 두 학생이 모두 그린 대각선을 쓰고, 같은 선분을 한 번씩만 셀 때 대각선을 모두 몇 개 그렸는지 구하시오.",
  editions: [[5], [6], [7], [8]],
  figure: ([n]) => convexFigure(vertices(n)),
  explain([n]) {
    const order = vertices(n);
    const neighbors = edgeSet(order);
    const from = (a: string) =>
      order.filter((b) => a !== b && !neighbors.has(pair(a, b)));
    const count = n - 3;
    const total = 2 * count - 1;
    const answer = `공통은 ${segment("AC")}, 모두 ${m(total)}개`;
    return write(
      answer,
      "대각선은 한 다각형에서 이웃하지 않는 두 꼭짓점을 잇는 선분이다. 어느 끝에서 그어도 같은 두 점을 이으면 하나의 선분이다.",
      [
        `점 ${point("A")}에서는 자기 자신과 양옆 두 점 ${names(["B", order[n - 1]])}을 뺀다. 점 ${point("C")}에서도 자기 자신과 양옆 두 점 ${names(["B", "D"])}를 뺀다. 따라서 대각선은 각각 ${m(`${n}-3=${count}`)}개이고 그 끝점은 각각 ${names(from("A"))}와 ${names(from("C"))}이다.`,
        "각 점의 양옆에 있는 점을 찾아 제외했다.",
        "두 색으로 대각선을 그어서 따로 세어도 된다.",
        "자기 자신이나 둘레의 변을 포함했다.",
      ],
      [
        `두 학생의 그림에 모두 들어가려면 선분의 끝점이 점 ${point("A")}와 점 ${point("C")}여야 한다. 이 두 점 사이에는 점 ${point("B")}가 있어 이웃하지 않으므로 ${segment("AC")}가 공통인 대각선이다.`,
        "공통으로 그린 대각선을 찾았다.",
        "겹쳐 그린 두 선에 같은 색 표시를 해도 된다.",
        "같은 꼭짓점을 지나기만 하는 다른 선분을 중복으로 보았다.",
      ],
      [
        `두 기록을 그대로 더하면 ${m(`${count}+${count}=${2 * count}`)}개이다. ${segment("AC")}가 두 번 들어 있으므로 한 번을 빼어 ${m(`${2 * count}-1=${total}`)}개를 얻는다.`,
        "각 기록에서 그린 수를 더했다.",
        "첫 학생이 그린 것을 모두 세고 둘째가 새로 그린 것만 더해도 된다.",
        "공통 선분을 두 번 뺐다.",
      ],
      `따라서 ${answer}이다.`,
    );
  },
  check([n]) {
    const order = vertices(n);
    const boundary = edgeSet(order);
    const available = order
      .flatMap((a, i) => order.slice(i + 1).map((b) => pair(a, b)))
      .filter(
        (edge) =>
          !boundary.has(edge) && (edge.includes("A") || edge.includes("C")),
      );
    requireCondition(available.includes("AC"));
    const count = available.filter((edge) => edge.includes("A")).length;
    return [
      `공통은 ${segment("AC")}, 모두 ${m(available.length)}개`,
      result(count),
      segment("AC"),
      result(available.length),
    ];
  },
});

const crossing = family({
  key: "cord-across-a-divider",
  lesson: 3,
  difficulty: "심화하",
  title: "가른 끈을 안쪽에서 가로지르는 대각선",
  insight:
    "두 조각의 둘레 위 점을 갈라 보고, 공통 끝점에서 닿는 선분을 가로지르는 선분과 구별한다.",
  prerequisites: ["e3-1-2-1-c6", "e4-2-6-1-c6"],
  geometryPoints: alphabet,
  prompt:
    "그림의 다각형에는 꼭짓점이 $@$개 있다. 대각선 $\\overline{\\mathrm{AD}}$에 끈을 팽팽하게 놓았다. 점 $\\mathrm{B}$에서 시작해 다른 꼭짓점에 닿는 대각선 중, 그 끈을 끝에서 만나지 않고 다각형의 안쪽에서 가로지르는 대각선을 모두 쓰시오.",
  editions: [[5], [6], [7], [8]],
  figure: ([n]) => convexFigure(vertices(n), ["AD"]),
  explain([n]) {
    const otherSide = vertices(n).slice(4);
    const good = otherSide.map((v) => pair("B", v));
    const answer = segments(good);
    return write(
      answer,
      `${segment("AD")}는 그림의 다각형을 두 조각으로 가른다. ${segment("AD")} 위에는 그 양 끝인 점 ${names(["A", "D"])}만 꼭짓점으로 놓인다.`,
      [
        `점 ${point("B")}와 점 ${point("C")}는 끈으로 나뉜 같은 쪽에 있고, 점 ${names(otherSide)}는 다른 쪽에 있다.`,
        "점이 어느 쪽 조각에 있는지 찾았다.",
        "끈의 양쪽을 서로 다른 색으로 표시해도 된다.",
        "끈의 양 끝점을 다른 쪽 조각에만 넣었다.",
      ],
      [
        `점 ${point("B")}에서 같은 쪽의 점까지 그은 선분은 그쪽 조각 안에 있고, 끈의 양 끝까지 간 선분은 끈 끝에서만 만난다. 다른 쪽 꼭짓점까지는 끈을 건너야 하므로 그 선분들은 끈 안쪽을 지난다.`,
        "끈 끝에서 닿는 경우를 제외했다.",
        "양쪽 조각으로 가는 선분을 직접 그어 보아도 된다.",
        "끝에서 닿기만 해도 가로지른다고 보았다.",
      ],
      [
        `다른 쪽의 ${names(otherSide)}는 어느 것도 점 ${point("B")}의 이웃인 점 ${names(["A", "C"])}가 아니므로 이 선분은 모두 대각선이다. 따라서 ${answer}를 쓸 수 있다.`,
        "다른 쪽 꼭짓점까지의 선분을 찾았다.",
        "점에서 그은 대각선을 먼저 전부 그어 끈을 건너는 것만 골라도 된다.",
        "점이 다른 쪽이라는 것만 확인하고 둘레의 변을 포함했다.",
      ],
      `따라서 조건에 맞는 것은 ${answer}이다.`,
    );
  },
  check([n]) {
    const order = vertices(n);
    const sides = edgeSet(order);
    const results = order.flatMap((v, i) => {
      const edge = pair("B", v);
      return i > 3 && !sides.has(edge) ? [edge] : [];
    });
    requireCondition(results.length > 0);
    return [
      segments(results),
      names(results.map((e) => e[1])),
      "끈 끝에서만",
      segments(results),
    ];
  },
});

const inserted = family({
  key: "new-diagonals-after-edge-split",
  lesson: 3,
  difficulty: "심화중",
  title: "두 꼭짓점을 덧붙이고 새로 그리는 대각선",
  insight:
    "새 점을 끝으로 하는 대각선과, 이전 변이 이웃 관계가 바뀌어 대각선이 된 경우를 따로 센다.",
  prerequisites: ["e4-2-6-1-c6", "e4-1-6-1-c2"],
  geometryPoints: alphabet + "PQ",
  prompt:
    "꼭짓점이 $@$개인 다각형에서 모든 대각선을 그려 두었다. 변 $\\overline{\\mathrm{AB}}$만 떼어 내고, 바깥쪽에서 점 $\\mathrm{A}$, 새 점 $\\mathrm{P}$, 새 점 $\\mathrm{Q}$, 점 $\\mathrm{B}$를 차례로 이어 다시 다각형을 만들었다. 처음 모양과 새 모양 모두 어느 두 꼭짓점을 잇더라도 선분이 모양 밖으로 나가지 않는다. 처음 대각선은 지우지 않았다. 새 모양의 모든 대각선을 갖추려면 전에 대각선으로 그리지 않았던 선분을 몇 개 그려야 하는지 설명하시오.",
  editions: [[5], [6], [7], [8]],
  explain([n]) {
    const per = n - 1;
    const add = 2 * per + 1;
    return write(
      `${m(add)}개`,
      "새 모양에서도 기존 꼭짓점은 모두 그대로 있고, 새로 이웃 관계가 달라진 기존 두 점은 떼어 낸 변의 양 끝뿐이다.",
      [
        `새 점 ${names(["P", "Q"])}가 들어왔으므로 새 다각형의 꼭짓점은 ${m(`${n}+2=${n + 2}`)}개이다. 한 꼭짓점에서 자기 자신과 이웃한 두 꼭짓점을 빼면 대각선은 ${m(`${n + 2}-3=${per}`)}개이다.`,
        "꼭짓점이 두 개 늘어남을 확인했다.",
        "새 점별로 연결 가능한 기존 점을 직접 세어도 된다.",
        "새 점에서도 처음 다각형의 꼭짓점 수로 계산했다.",
      ],
      [
        `점 ${point("P")}에서 점 ${point("Q")}까지는 이웃이라 ${segment("PQ")}가 변이다. 두 새 점에 공통으로 속한 대각선은 없으므로 새 점을 끝으로 하는 대각선은 ${m(`${per}+${per}=${2 * per}`)}개이다.`,
        "두 새 점 사이의 선분이 변임을 확인했다.",
        "새 점에서 나오는 대각선을 각각 다른 색으로 표시해도 된다.",
        "두 새 점 사이의 선분을 대각선으로 셌다.",
      ],
      [
        `이전의 변 ${segment("AB")}는 두 새 꼭짓점 때문에 양 끝점이 이웃하지 않게 되어 대각선이 된다. 다른 기존 꼭짓점끼리의 이웃 관계는 그대로이므로 이 한 개만 추가하여 ${m(`${2 * per}+1=${add}`)}개를 그린다.`,
        "기존 변에서 새 대각선이 된 선분을 찾았다.",
        "새 모양과 옛 모양의 대각선을 각각 세어 차를 구해도 된다.",
        "두 새 점을 이은 대각선만 세었다.",
      ],
      `따라서 전에 대각선으로 그리지 않았던 선분은 ${m(add)}개이다.`,
    );
  },
  check([n]) {
    const old = vertices(n);
    const getDiagonals = (order: string[]) => {
      const boundary = edgeSet(order);
      return order
        .flatMap((x, i) => order.slice(i + 1).map((y) => pair(x, y)))
        .filter((edge) => !boundary.has(edge));
    };
    const before = new Set(getDiagonals(old));
    const extra = getDiagonals(["A", "P", "Q", ...old.slice(1)]).filter(
      (edge) => !before.has(edge),
    );
    return [
      `${m(extra.length)}개`,
      result(extra.filter((edge) => edge.includes("P")).length),
      segment("PQ"),
      [segment("AB"), result(extra.length)],
    ];
  },
});

const colors = family({
  key: "red-blue-diagonals",
  lesson: 3,
  difficulty: "심화중",
  title: "서로 다른 색의 꼭짓점만 잇는 대각선",
  insight: "두 색을 잇는 꼭짓점 짝을 세고 둘레에서 이웃하는 짝만 걸러 낸다.",
  prerequisites: ["e4-2-6-1-c6", "e3-1-3-2-c1"],
  prompt:
    "다각형의 꼭짓점에 시계 방향으로 빨강 $@$곳, 파랑 $@$곳, 빨강 $@$곳, 회색 한 곳을 차례로 칠했다. 마지막 회색 꼭짓점의 다음은 첫 빨강 꼭짓점이다. 빨강과 파랑 꼭짓점을 하나씩 잇는 대각선은 모두 몇 개인지 풀이와 함께 쓰시오.",
  editions: [
    [2, 2, 1],
    [2, 3, 1],
    [1, 3, 3],
    [3, 4, 2],
  ],
  explain([red, blue, more]) {
    const redTotal = red + more;
    const candidates = redTotal * blue;
    const answer = `${m(candidates - 2)}개`;
    return write(
      answer,
      "한 선분을 빨강 꼭짓점과 파랑 꼭짓점의 짝으로 정한다. 둘레에서 바로 이웃하는 두 꼭짓점 사이의 선분은 변이므로 대각선에 포함하지 않는다.",
      [
        `빨강 꼭짓점은 두 무리를 합해 ${m(`${red}+${more}=${redTotal}`)}곳이다. 파랑 꼭짓점 ${m(blue)}곳 각각과 이으면 빨강과 파랑 사이의 선분은 ${m(`${redTotal}\\times${blue}=${candidates}`)}개이다.`,
        "빨강 꼭짓점의 두 무리를 합했다.",
        "파랑 한 곳마다 가능한 빨강을 한 줄씩 적어도 된다.",
        "회색 꼭짓점도 짝에 넣었다.",
      ],
      [
        "둘레에서 빨강과 파랑이 이웃하는 곳은 파랑 무리의 시작과 끝 두 곳이다. 회색은 빨강 사이에 놓여 있으므로 한 바퀴를 닫는 데서 빨강과 파랑 사이의 변이 새로 생기지 않는다.",
        "파랑 무리 양쪽의 변을 찾았다.",
        "같은 색끼리 이어진 곳과 색이 바뀌는 곳을 구별해도 된다.",
        "색이 바뀌는 모든 변을 뺐다.",
      ],
      [
        `선분 ${m(candidates)}개 가운데 이웃한 두 꼭짓점끼리 이은 변 두 개를 뺀다. 따라서 대각선은 ${m(`${candidates}-2=${candidates - 2}`)}개이다.`,
        "변과 대각선을 구별했다.",
        "빨강 점에서 그을 수 있는 파랑 대각선을 모두 세어 더해도 된다.",
        "같은 선분을 두 방향에서 세어 두 배로 만들었다.",
      ],
      `따라서 빨강과 파랑을 잇는 대각선은 모두 ${answer}이다.`,
    );
  },
  check([red, blue, more]) {
    const ring = [
      ...("R".repeat(red) + "B".repeat(blue) + "R".repeat(more) + "G"),
    ];
    let sides = 0;
    let correct = 0;
    for (const i of range(0, ring.length - 1))
      for (const j of range(i + 1, ring.length - 1)) {
        if (pair(ring[i], ring[j]) !== "BR") continue;
        if (j - i === 1 || j - i === ring.length - 1) sides++;
        else correct++;
      }
    requireCondition(sides === 2);
    return [
      `${m(correct)}개`,
      result(correct + sides),
      "시작과 끝 두 곳",
      result(correct),
    ];
  },
});

const matchings = [
  ["AB", "CD", "EF"],
  ["AB", "CF", "DE"],
  ["AD", "BC", "EF"],
  ["AF", "BC", "DE"],
  ["AF", "BE", "CD"],
];
const matchingList = (groups: string[][]) =>
  groups.map((edges) => segments(edges)).join(" / ");

function markedRing(gaps: readonly number[]) {
  return gaps.flatMap((gap, i) => [
    alphabet[i],
    ...Array<string>(gap - 1).fill(""),
  ]);
}

const noncross = family({
  key: "three-noncrossing-diagonal-pairs",
  lesson: 3,
  difficulty: "심화상",
  title: "서로 가로지르지 않는 세 대각선 짝",
  insight:
    "한 끝점의 짝을 먼저 정해 양쪽에 남는 점을 짝지은 다음, 둘레의 변에 해당하는 짝을 제외한다.",
  prerequisites: ["e4-2-6-1-c6", "e3-1-3-1-c7"],
  geometryPoints: "ABCDEF",
  prompt:
    "그림의 다각형에서 표시한 여섯 꼭짓점은 시계 방향으로 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$, $\\mathrm{D}$, $\\mathrm{E}$, $\\mathrm{F}$ 순서이다. 이웃한 표시점 사이를 그 방향으로 따라가면 둘레의 변을 각각 $@$개, $@$개, $@$개, $@$개, $@$개, $@$개 지난다. 마지막 수는 점 $\\mathrm{F}$에서 점 $\\mathrm{A}$까지이다. 표시한 점을 각각 한 번씩 써서 서로 만나지 않는 대각선 세 개를 그리는 방법을 모두 쓰시오.",
  editions: [
    [1, 2, 2, 2, 2, 2],
    [2, 1, 2, 2, 2, 1],
    [2, 2, 1, 2, 2, 2],
    [2, 2, 2, 1, 2, 2],
  ],
  figure: (gaps) => convexFigure(markedRing(gaps)),
  explain(gaps) {
    const order = vertices(6);
    const forbidden = gaps.flatMap((g, i) =>
      g === 1 ? [pair(order[i], order[(i + 1) % 6])] : [],
    );
    const results = matchings.filter((edges) =>
      edges.every((edge) => !forbidden.includes(edge)),
    );
    const answer = matchingList(results);
    return write(
      answer,
      "먼저 표시점 두 곳을 선분으로 이어 서로 만나지 않는 짝을 찾고, 마지막에 그 선분이 다각형의 변인지 검사한다.",
      [
        `점 ${point("A")}에서 ${point("C")} 또는 ${point("E")}로 이으면 선분으로 갈린 한쪽에 짝이 없는 표시점 하나가 남는다. 그 점은 선분을 가로지르지 않고는 다른 점과 짝을 지을 수 없다. 따라서 점 ${point("A")}의 짝은 점 ${names(["B", "D", "F"])} 중 하나이다.`,
        "한쪽에 짝이 없는 점이 남는 경우를 지웠다.",
        "각 후보 선분의 양쪽 점 수를 모두 세어 확인해도 된다.",
        "한쪽에 홀수 개가 남는 경우를 허용했다.",
      ],
      [
        `점 ${point("B")}와 짝지으면 남은 네 점은 ${segments(["CD", "EF"])} 또는 ${segments(["CF", "DE"])}로 이어야 한다. ${segments(["CE", "DF"])}는 서로 가로지른다. 점 ${point("D")}와 짝지으면 양쪽에 두 점씩 남아 ${segments(["BC", "EF"])}만 된다. 점 ${point("F")}와 짝지으면 ${segments(["BC", "DE"])} 또는 ${segments(["BE", "CD"])}가 남으며 ${segments(["BD", "CE"])}는 서로 가로지른다.`,
        "첫 짝에 따라 남는 점들을 나누었다.",
        "두 선분의 양 끝이 둘레에 번갈아 나오는 조합을 제외해도 된다.",
        "남은 네 점에서 한 가지 짝만 생각했다.",
      ],
      [
        `표시점 사이의 둘레를 따라갈 때 변 한 개만 지나는 짝은 ${segments(forbidden)}이다. 이 선분은 둘레의 변이므로 이를 포함한 방법은 빼야 한다. 모두 대각선으로 남는 방법은 ${answer}이다.`,
        "둘레에서 이웃한 표시점의 짝을 모두 지웠다.",
        "다섯 가지에서 각 선분이 대각선인지 하나씩 확인해도 된다.",
        "가로지르지 않는 변을 대각선으로 포함했다.",
      ],
      `따라서 가능한 방법은 ${answer}이다.`,
    );
  },
  check(gaps) {
    const ring = markedRing(gaps);
    const order = ring.filter(Boolean);
    const indices = new Map(order.map((v) => [v, ring.indexOf(v)]));
    const sides = edgeSet(ring.map((v, i) => v || String(i)));
    const match = (left: string[]): string[][] =>
      left.length === 0
        ? [[]]
        : left
            .slice(1)
            .flatMap((v) =>
              match(left.filter((p) => p !== left[0] && p !== v)).map(
                (rest) => [pair(left[0], v), ...rest],
              ),
            );
    function crosses(a: string, b: string) {
      const [u, v] = [...a].map((p) => indices.get(p)!);
      const inside = [...b].filter((point) => {
        const i = indices.get(point)!;
        return u < i && i < v;
      });
      return inside.length === 1;
    }
    const results = match(order).filter((edges) =>
      edges.every(
        (a, i) =>
          !sides.has(a) && edges.slice(i + 1).every((b) => !crosses(a, b)),
      ),
    );
    requireCondition(results.length >= 1);
    return [
      matchingList(results),
      "짝이 없는 표시점",
      point("D"),
      matchingList(results),
    ];
  },
});

const covered = family({
  key: "hidden-diagonals-from-two-vertices",
  lesson: 3,
  difficulty: "심화상",
  title: "대각선 기록으로 가려진 두 꼭짓점 복원하기",
  insight:
    "두 꼭짓점을 뺀 나머지 점의 짝에서 원래 변을 제외해 표를 만들고, 남은 대각선 수로 꼭짓점 수와 이웃 여부를 함께 복원한다.",
  prerequisites: ["e4-2-6-1-c6", "e4-1-6-1-c2"],
  prompt:
    "꼭짓점이 $6$개 이상 $9$개 이하인 다각형이 있다. 꼭짓점 두 곳을 가린 뒤, 가리지 않은 두 꼭짓점을 잇는 대각선만 그렸더니 $@$개였다. 가려진 꼭짓점은 다각형에서 없어진 것이 아니며, 변과 대각선은 처음 다각형을 기준으로 구별한다. 처음 꼭짓점은 몇 개이며 가려진 두 꼭짓점이 서로 이웃하는지 구하시오.",
  editions: [[3], [7], [10], [16]],
  explain([observed]) {
    const candidates = range(6, 9).map((n) => {
      const remaining = n - 2;
      const addends = range(1, remaining - 1);
      const anyPair = addends.reduce((sum, a) => sum + a);
      return {
        n,
        addends,
        anyPair,
        near: anyPair - (n - 3),
        far: anyPair - (n - 4),
      };
    });
    const hit = only(
      candidates.filter(
        ({ near, far }) => near === observed || far === observed,
      ),
    );
    const verdict = hit.near === observed ? "이웃한다" : "이웃하지 않는다";
    const answer = `꼭짓점 ${m(hit.n)}개, 가려진 두 점은 ${verdict}`;
    return write(
      answer,
      "가리지 않은 점끼리 이은 선분을 모두 센 뒤, 그중 처음 다각형에서 이웃한 점끼리 이어진 변을 빼면 남은 대각선의 수를 구할 수 있다.",
      [
        `가리지 않은 점에 차례를 붙이고 먼저 나온 점에서 나중 점으로만 잇는다. 처음 꼭짓점이 $6$, $7$, $8$, $9$개라면 남은 점은 각각 $4$, $5$, $6$, $7$개이고, ${candidates.map(({ addends, anyPair }) => m(`${[...addends].reverse().join("+")}=${anyPair}`)).join(", ")}이므로 이은 선분 수는 차례로 ${list(candidates.map(({ anyPair }) => anyPair))}이다.`,
        "가리지 않은 점 수를 구했다.",
        "남은 점의 짝을 표에 적어 중복 없이 세어도 된다.",
        "반대 방향에서 그은 같은 선분을 다시 세었다.",
      ],
      [
        "가려진 한 점에 닿는 변은 두 개이다. 두 점이 이웃하면 닿는 변 중 한 개가 공통이므로 원래 변이 세 개 빠진다. 이웃하지 않으면 공통인 변이 없어 네 개가 빠진다.",
        "가려진 점에 닿는 변이 빠짐을 설명했다.",
        "각 경우를 그려 남아 있는 변을 세어도 된다.",
        "두 점이 이웃할 때 공통 변을 두 번 뺐다.",
      ],
      [
        `처음 꼭짓점 수와 변 수는 같다. ${candidates.map(({ n, anyPair, near, far }) => `처음 ${m(n)}개일 때 이웃하면 ${m(`${anyPair}-${n - 3}=${near}`)}개, 이웃하지 않으면 ${m(`${anyPair}-${n - 4}=${far}`)}개의 대각선이 남는다.`).join(" ")} ${m(observed)}개에 해당하는 것은 ${m(hit.n)}개일 때 두 점이 ${verdict === "이웃한다" ? "이웃하는" : "이웃하지 않는"} 경우뿐이다.`,
        "남은 변을 빼서 대각선을 구했다.",
        "처음 꼭짓점 수별로 이웃하는 경우와 아닌 경우를 표로 비교해도 된다.",
        "가린 점을 없애 다시 만든 다각형의 변을 뺐다.",
      ],
      `따라서 ${answer}.`,
    );
  },
  check([observed]) {
    const results = new Set<string>();
    for (const n of range(6, 9)) {
      const order = vertices(n);
      const boundary = edgeSet(order);
      for (const i of range(1, n - 1)) {
        const left = order.filter((_, j) => j !== 0 && j !== i);
        const count = left
          .flatMap((u, j) => left.slice(j + 1).map((v) => pair(u, v)))
          .filter((edge) => !boundary.has(edge)).length;
        if (count === observed) {
          const verdict = boundary.has(pair(order[0], order[i]))
            ? "이웃한다"
            : "이웃하지 않는다";
          results.add(`꼭짓점 ${m(n)}개, 가려진 두 점은 ${verdict}`);
        }
      }
    }
    return [only([...results]), m(6), "세 개", m(observed)];
  },
});

export const diagonalFamilies = [
  twoEnds,
  crossing,
  inserted,
  colors,
  noncross,
  covered,
];
