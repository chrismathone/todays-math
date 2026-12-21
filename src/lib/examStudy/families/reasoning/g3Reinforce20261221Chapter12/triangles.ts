import {
  cm,
  explain,
  family,
  high,
  low,
  m,
  mark,
  middle,
  only,
  point,
  points,
  prior,
  range,
  segment,
} from "./shared";

const [a, b, c, d] = ["A", "B", "C", "D"].map(point);
const rightAt = (name: string) => `직각인 꼭짓점 ${point(name)}`;
const plus = (x: number, y: number) => m(`${x}+${y}=${x + y}`);
const triangle = (names: string) => m("\\triangle\\mathrm{" + names + "}");

export const triangles = [
  family({
    key: "extend-arm-close-triangle",
    lesson: 3,
    difficulty: low,
    geometryPoints: "ABCD",
    title: "두 팔을 닫아 만드는 직각삼각형",
    insight:
      "곧은 팔 위의 여러 끝점을 구별하고 닫힌 세 변에서 직각이 어느 꼭짓점에 유지되는지 확인한다.",
    prerequisites: [prior.segment, prior.right, prior.difference],
    prompt: `${a}에서 오른쪽으로 ${b}와 ${c}가 차례로 놓이고 ${a}에서 위로 ${d}가 놓여 있다. ${segment("AC")}와 ${segment("AD")}는 ${a}에서 직각을 이룬다. ${segment("AC")}는 $@\\,\\mathrm{cm}$이고 ${segment("BC")}는 $@\\,\\mathrm{cm}$이다. ${c}를 지나지 않고 ${a}, ${d}와 오른쪽에 있는 점 하나를 꼭짓점으로 하는 삼각형을 그린다. 어떤 점을 골라야 하는지, 직각인 꼭짓점과 그 꼭짓점에서 오른쪽으로 그은 변의 길이를 구하시오.`,
    editions: [
      [9, 3],
      [11, 4],
      [12, 4],
      [14, 5],
    ],
    explain([length, end]) {
      const leg = length - end;
      const answer = `${b}, ${rightAt("A")}, 선분 ${segment("AB")}의 길이 ${cm(leg)}`;
      return explain(
        answer,
        "삼각형은 서로 곧은 한 줄에 있지 않은 세 점을 선분으로 이어 닫은 도형이다.",
        mark(
          `오른쪽 점 중 ${c}는 지나지 않아야 하므로 후보는 ${b}뿐이다. ${a}, ${b}, ${d}를 세 선분으로 잇는다.`,
          "오른쪽 점에서 제외할 곳을 찾았다.",
          "필요한 두 점을 먼저 두고 남은 점을 고른다.",
          `${c}를 꼭짓점으로 쓰거나 세 점을 잇는 선분 가운데 하나를 빼 놓는다.`,
        ),
        mark(
          `${segment("AB")}는 ${segment("AC")}와 ${a}에서 같은 방향으로 뻗는다. 따라서 ${segment("AD")}와 이루는 각도 직각이어서 ${a}가 직각인 꼭짓점이다.`,
          "직각인 꼭짓점을 찾았다.",
          "직각자의 한 변을 원래 오른쪽 방향에 두고 같은 방향에 있는 새 변을 확인한다.",
          "오른쪽 변이 짧아져 직각이 작아졌다고 본다.",
        ),
        mark(
          `오른쪽 변 ${segment("AB")}의 길이는 ${segment("AC")}에서 끝의 ${segment("BC")}를 뺀 ${m(`${length}-${end}=${leg}`)}이므로 ${cm(leg)}이다.`,
          "긴 선분에서 제외할 부분을 찾아냈다.",
          `${segment("BC")}에 더해 ${segment("AC")}가 되는 길이를 구한다.`,
          "쓰지 않는 끝부분의 길이를 새 변의 길이로 삼는다.",
        ),
        `따라서 ${triangle("ABD")}는 직각삼각형이고, 직각인 ${a}에서 오른쪽으로 그은 변은 ${cm(leg)}이다.`,
      );
    },
    check([length, end]) {
      const leg = only(range(1, length - 1).filter((n) => n + end === length));
      return [
        `${b}, ${rightAt("A")}, 선분 ${segment("AB")}의 길이 ${cm(leg)}`,
        b,
        [a, segment("AD")],
        cm(leg),
      ];
    },
  }),
  family({
    key: "corner-kept-by-paper-cut",
    lesson: 3,
    difficulty: low,
    geometryPoints: "ABCD",
    title: "간판 모서리를 남기는 자르기",
    insight:
      "서로 마주한 꼭짓점을 잇는 두 가지 자르기 중 특정 모서리의 직각과 높이를 함께 남기는 쪽을 골라 낸다.",
    prerequisites: [prior.segment, prior.right],
    prompt: `그림과 같이 직각인 네 꼭짓점 ${points("ABCD")}가 왼쪽 위에서 시작하여 시계가 도는 방향으로 차례로 있는 종이가 있다. 위아래의 변은 각각 $@\\,\\mathrm{cm}$이고 양옆의 변은 각각 $@\\,\\mathrm{cm}$이다. 마주 보는 꼭짓점 두 곳을 한 번 곧게 잘라 두 삼각형을 만든다. ${b}의 직각을 온전히 가진 삼각형을 얻으려면 어느 선분을 따라 자르는지, 그 삼각형에서 직각을 이루는 두 변의 길이 합은 얼마인지 설명하시오.`,
    editions: [
      [7, 3],
      [8, 4],
      [9, 4],
      [10, 5],
    ],
    figure([w, h]) {
      return {
        version: 2,
        style: { font_size: 14, padding: 18 },
        points: {
          A: [0, 0],
          B: [w * 18, 0],
          C: [w * 18, h * 18],
          D: [0, h * 18],
        },
        labels: {
          A: { text: "A", dx: -10, dy: -10 },
          B: { text: "B", dx: 10, dy: -10 },
          C: { text: "C", dx: 10, dy: 10 },
          D: { text: "D", dx: -10, dy: 10 },
        },
        segments: {
          AB: ["A", "B"],
          BC: ["B", "C"],
          CD: ["C", "D"],
          DA: ["D", "A"],
        },
        angles: {
          atB: { vertex: "B", points: ["A", "C"], right: true, radius: 9 },
        },
      };
    },

    explain([width, height]) {
      const answer = `${segment("AC")}를 따라 자른다. 두 변의 길이 합은 ${cm(width + height)}이다.`;
      return explain(
        answer,
        "직각이 있는 삼각형을 만들려면 종이의 직각 하나가 두 변 사이에 온전히 남도록 하면 된다.",
        mark(
          `마주 보는 꼭짓점을 잇는 선분은 ${segment("AC")}와 ${segment("BD")}이다. ${segment("BD")}는 ${b}에서 시작하여 종이 안으로 들어가므로 그 직각을 둘로 나눈다.`,
          "두 자르기 중 하나를 찾아 판단했다.",
          `${b}의 모서리를 가르는 자르기를 먼저 제외한다.`,
          `${b}에서 자르면 그 각을 통째로 남길 수 있다고 본다.`,
        ),
        mark(
          `${segment("AC")}를 따라 자르면 ${triangle("ABC")}에서 ${segment("AB")}와 ${segment("BC")}가 그대로 만난다. 따라서 ${b}에 직각이 있는 삼각형을 얻는다.`,
          "남는 삼각형의 직각인 꼭짓점을 찾았다.",
          `자르는 선의 양쪽 중 ${b}가 있는 조각의 변을 확인한다.`,
          `자르는 선분을 ${b}에서 만나는 두 변 중 하나로 쓴다.`,
        ),
        mark(
          `두 변의 길이는 ${cm(width)}와 ${cm(height)}이므로 합은 ${plus(width, height)}인 ${cm(width + height)}이다.`,
          "합에 사용하는 곧은 변 두 개를 찾았다.",
          `${b}에서 위아래 방향의 변과 왼쪽으로 향하는 변을 따로 잰 뒤 더한다.`,
          "세 변의 길이 합을 구하려 한다.",
        ),
        answer,
      );
    },
    check([width, height]) {
      const cut = only(["AC", "BD"].filter((edge) => !edge.includes("B")));
      return [
        `${segment(cut)}를 따라 자른다. 두 변의 길이 합은 ${cm(height + width)}이다.`,
        segment("BD"),
        triangle("ABC"),
        cm(width + height),
      ];
    },
  }),
  family({
    key: "corner-fan-excluding-marked-pair",
    lesson: 3,
    difficulty: middle,
    geometryPoints: "O",
    title: "같은 직각 꼭짓점을 쓰는 삼각형",
    insight:
      "두 직각 변에서 점을 하나씩 고르는 규칙으로 선택을 세고, 금지된 점이 둘 다 들어간 선택만 제외한다.",
    prerequisites: [prior.segment, prior.right, prior.sum],
    prompt: `${point("O")}에서 오른쪽과 위쪽으로 반직선이 뻗어 직각을 이룬다. 오른쪽 반직선에는 시작점을 빼고 $@$개, 위쪽 반직선에는 시작점을 빼고 $@$개의 점을 표시했다. ${point("O")}에서 가장 먼 표시점에 반직선마다 별을 하나씩 붙였다. ${point("O")}를 직각인 꼭짓점으로 하여 표시한 점으로 삼각형을 만들되, 별이 붙은 점 두 개를 동시에 쓰지 않는다. 몇 개의 직각삼각형을 만들 수 있는지 설명하시오.`,
    editions: [
      [3, 2],
      [3, 3],
      [4, 3],
      [4, 4],
    ],
    explain([across, up]) {
      const all = across * up,
        answer = `${m(all - 1)}개`;
      return explain(
        answer,
        `${point("O")}에서 오른쪽과 위쪽으로 뻗은 선분 두 개가 직각삼각형의 직각을 만든다.`,
        mark(
          `두 점을 같은 반직선에서 고르면 세 꼭짓점이 한 곧은 줄에 있어 삼각형이 되지 않는다. 각 반직선에서 한 점씩 골라 이으면 ${point("O")}가 직각인 서로 다른 삼각형을 얻는다.`,
          "각각의 반직선에서 점을 한 개씩 골랐다.",
          "점과 꼭짓점의 위치가 겹치는 짝을 지워 분류한다.",
          "한 반직선 위의 점 두 개를 골라 삼각형으로 센다.",
        ),
        mark(
          `오른쪽 점 한 개를 정할 때 위쪽은 ${m(up)}개 중에서 고를 수 있다. 이를 오른쪽의 ${m(across)}개만큼 합한 식은 ${m(`${range(1, across).fill(up).join("+")}=${all}`)}이므로 ${m(all)}개가 된다.`,
          "오른쪽 한 점에 대한 선택 수를 찾았다.",
          "위쪽 점을 먼저 정해 오른쪽의 선택 수를 모아도 된다.",
          "두 반직선에 표시한 점의 수만 더한다.",
        ),
        mark(
          `두 별을 함께 쓰는 것은 오른쪽 별과 위쪽 별을 짝지은 ${m(1)}개뿐이다. 이 삼각형을 빼면 ${m(`${all}-1=${all - 1}`)}개이다.`,
          "제외되는 짝을 찾았다.",
          "가능한 삼각형을 모두 그린 뒤 두 별을 잇는 것 하나만 지운다.",
          "별이 붙은 점을 하나라도 쓰는 삼각형을 모두 뺀다.",
        ),
        `따라서 조건을 만족하는 직각삼각형은 ${answer}이다.`,
      );
    },
    check([across, up]) {
      const pairs = range(1, across).flatMap((x) =>
        range(1, up).map((y) => [x, y]),
      );
      const possible = pairs.filter(([x, y]) => x !== across || y !== up);
      return [
        `${m(possible.length)}개`,
        point("O"),
        pairs.length,
        m(`${pairs.length}-1=${possible.length}`),
      ];
    },
  }),
  family({
    key: "match-leg-and-corner",
    lesson: 3,
    difficulty: middle,
    geometryPoints: "PQ",
    title: "두 조각을 맞붙여 얻는 하나의 직각삼각형",
    insight:
      "두 조각이 같은 길이의 변을 맞댈 수 있는지 먼저 확인한 뒤, 맞댄 변의 다른 끝에서 각이 합쳐져 직각이 되는 짝을 고른다.",
    prerequisites: [prior.segment, prior.right, prior.sum],
    prompt: `직각삼각형 조각 두 장을 한데 붙이려 한다. 각 조각에서 직각인 꼭짓점을 ${point("P")}, 붙이는 변의 다른 끝을 ${point("Q")}라 한다. ${segment("PQ")}를 가운데 두고 서로 다른 쪽에 놓아, ${point("P")}와 ${point("Q")} 및 그 사이를 빈틈없이 꼭 맞춘다. 왼쪽 조각의 ${segment("PQ")}는 $@\\,\\mathrm{cm}$이고 ${point("Q")}의 각은 같은 작은 각 $@$개만큼 벌어졌다. 오른쪽 후보 가, 나, 다의 ${segment("PQ")}는 각각 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$이며, ${point("Q")}의 각은 차례로 작은 각 $@$개, $@$개, $@$개만큼 벌어졌다. 작은 각 $@$개를 빈틈없이 이으면 직각이다. 큰 조각을 직각삼각형으로 만드는 후보의 이름과 붙이는 변의 길이를 구하시오.`,
    editions: [
      [4, 2, 4, 4, 6, 2, 3, 3, 5],
      [5, 3, 7, 5, 5, 2, 1, 2, 5],
      [6, 2, 6, 8, 6, 4, 4, 3, 6],
      [7, 3, 7, 9, 7, 1, 1, 2, 5],
    ],
    explain([length, left, a, b, c, x, y, z, full]) {
      const names = ["가", "나", "다"];
      const compatible = [a, b, c]
        .map((n, i) => ({ n, i, angle: [x, y, z][i] }))
        .filter(({ n }) => n === length);
      const choice = only(
        compatible.filter(({ angle }) => angle + left === full),
      );
      const answer = `후보 ${names[choice.i]}, 붙이는 변 ${cm(length)}`;
      return explain(
        answer,
        `붙이는 변의 ${point("P")}에 각 조각의 직각이 있다. 두 직각이 그 변의 서로 다른 쪽에 놓이므로 ${point("P")}에서 바깥쪽 두 변이 한 곧은 줄로 이어져 큰 모양은 삼각형이다.`,
        mark(
          `${segment("PQ")}끼리 끝까지 포개려면 길이가 모두 ${cm(length)}여야 한다. 맞닿을 수 있는 것은 ${compatible.map(({ i }) => names[i]).join("와 ")}이다.`,
          "붙이는 변의 길이가 같아야 함을 밝혔다.",
          "후보의 붙이는 변을 왼쪽 조각과 하나씩 겹쳐 본다.",
          "각만 같으면 다른 길이의 변도 꼭 맞는다고 본다.",
        ),
        mark(
          `${point("Q")}의 각에는 왼쪽과 오른쪽의 작은 각이 모두 들어간다. ${compatible.map(({ i, angle }) => `${names[i]}를 붙이면 ${plus(left, angle)}개`).join(", ")}이다.`,
          "큰 삼각형의 각이 조각의 어느 두 각으로 이루어지는지 찾았다.",
          "작은 각을 왼쪽부터 차례로 붙여 한 직각과 대조한다.",
          "작은 각 개수를 더하지 않고 붙이는 변의 길이를 더한다.",
        ),
        mark(
          `두 바깥쪽 꼭짓점에는 원래 조각의 직각이 아닌 각이 그대로 남는다. 따라서 ${point("Q")}의 각만 더 살핀다. 작은 각 ${m(full)}개가 되는 후보는 ${names[choice.i]}뿐이어서 붙인 모양이 직각삼각형이 된다.`,
          "직각이 되는 작은 각의 수를 확인했다.",
          "직각을 만드는 데 왼쪽 조각에서 모자란 수를 오른쪽 후보에서 찾는다.",
          "양쪽 조각이 각각 직각삼각형이므로 어느 짝을 붙여도 큰 삼각형이 직각이라고 본다.",
        ),
        `따라서 후보 ${names[choice.i]}를 길이 ${cm(length)}인 변에 맞붙인다.`,
      );
    },
    check([length, left, ...spec]) {
      const full = spec[6];
      const i = only(
        range(0, 2).filter(
          (i) => spec[i] === length && spec[i + 3] === full - left,
        ),
      );
      return [
        `후보 ${["가", "나", "다"][i]}, 붙이는 변 ${cm(length)}`,
        cm(length),
        plus(left, spec[i + 3]),
        full,
      ];
    },
  }),
  family({
    key: "diagonal-triangle-strip",
    lesson: 3,
    difficulty: high,
    title: "한 줄의 칸을 자른 뒤 남는 직각 위치",
    insight:
      "두 절단 방향이 남기는 직각 위치를 먼저 대응시킨 뒤, 이웃한 칸과 위쪽 직각 수 조건으로 배치를 고른다.",
    prerequisites: [prior.segment, prior.right, prior.sum],
    prompt:
      "한 줄에 칸 $@$개를 붙여 놓았다. 각 칸의 네 모서리는 직각이다. 칸마다 왼쪽 위와 오른쪽 아래를 잇거나, 왼쪽 아래와 오른쪽 위를 이어 두 삼각형으로 자른다. 그중 위쪽 변 전체를 포함하는 삼각형만 남긴다. 남은 삼각형의 직각이 왼쪽 위에 있는 것은 $@$개이며 서로 이웃하지 않는다. 왼쪽에서 $@$번째 칸과 $@$번째 칸에서 남은 삼각형은 둘 다 오른쪽 위가 직각이다. 왼쪽 위에 직각이 있는 칸의 번호를 모두 구하고 각 칸에서 어느 방향으로 잘랐는지 설명하시오.",
    editions: [
      [5, 2, 4, 5],
      [5, 2, 1, 5],
      [6, 3, 4, 6],
      [6, 3, 1, 3],
    ],
    explain([slots, quota, no1, no2]) {
      const options = range(1, slots).filter((n) => n !== no1 && n !== no2);
      const attempts =
        options.length === 3
          ? [
              [options[0], options[1]],
              [options[0], options[2]],
              [options[1], options[2]],
            ]
          : options.map((skip) => options.filter((n) => n !== skip));
      const result = only(
        attempts.filter(
          (row) =>
            row.length === quota &&
            row.every((n, i) => i === 0 || n - row[i - 1] > 1),
        ),
      );
      const answer = `왼쪽 위에 직각이 있는 칸 ${result.map(m).join(", ")}. 이 칸은 왼쪽 아래와 오른쪽 위를 잇고, 나머지는 왼쪽 위와 오른쪽 아래를 잇는다.`;
      return explain(
        answer,
        "위쪽 변 전체를 가진 조각은 위쪽의 두 꼭짓점을 함께 가진다. 자르는 선이 지나지 않은 위쪽 꼭짓점에는 원래 직각이 그대로 남는다.",
        mark(
          "왼쪽 아래와 오른쪽 위를 이으면 왼쪽 위가 직각이다. 왼쪽 위와 오른쪽 아래를 이으면 오른쪽 위가 직각이다.",
          "한 자르기 방향에 맞는 직각 위치를 밝혔다.",
          "각 칸의 위쪽 변과 남는 세 번째 꼭짓점을 그려 확인한다.",
          "자르는 선이 지나는 위쪽 끝에 직각이 남는다고 본다.",
        ),
        mark(
          `번호 ${m(no1)}와 ${m(no2)}를 제외하면 왼쪽 위에 직각이 있을 수 있는 칸은 ${options.map(m).join(", ")}이다. 그중 ${m(quota)}개를 고르는 경우는 ${attempts.map((row) => `(${row.map(m).join(", ")})`).join(", ")}이다.`,
          "오른쪽 위에 직각이 있다고 주어진 칸을 후보에서 제외했다.",
          "먼저 선택하는 칸을 작은 번호부터 정하여 가능한 묶음을 쓴다.",
          "이미 오른쪽 위에 직각이 있는 칸도 후보에 넣는다.",
        ),
        mark(
          `번호가 하나 차이 나는 칸이 함께 있는 묶음은 모두 지운다. 남는 묶음은 ${result.map(m).join(", ")}뿐이며 이 칸은 왼쪽 아래와 오른쪽 위를 잇는다. 나머지 칸은 반대 방향으로 잇는다.`,
          "이웃하는 번호가 들어 있는 경우를 하나 제외했다.",
          "맨 왼쪽 후보부터 고르거나 건너뛰며 필요한 수를 채울 수 있는지 새로 확인한다.",
          "후보 칸 모두에 같은 방향으로 선을 긋는다.",
        ),
        answer,
      );
    },
    check([slots, quota, no1, no2]) {
      const solutions = range(0, 2 ** slots - 1)
        .map((mask) => range(1, slots).filter((i) => mask & (1 << (i - 1))))
        .filter(
          (row) =>
            row.length === quota &&
            !row.includes(no1) &&
            !row.includes(no2) &&
            row.every((n) => !row.includes(n + 1)),
        );
      const row = only(solutions);
      return [
        `왼쪽 위에 직각이 있는 칸 ${row.map(m).join(", ")}. 이 칸은 왼쪽 아래와 오른쪽 위를 잇고, 나머지는 왼쪽 위와 오른쪽 아래를 잇는다.`,
        "오른쪽 위",
        [no1, no2],
        row,
      ];
    },
  }),
  family({
    key: "triangle-legs-with-limits",
    lesson: 3,
    difficulty: high,
    geometryPoints: "O",
    title: "두 직각 변의 조건을 따로 거르는 삼각형",
    insight:
      "직각을 이루는 두 변을 방향별로 고정하여 후보를 조직하고 합의 범위와 두 길이의 차를 차례로 적용한다.",
    prerequisites: [prior.segment, prior.right, prior.sum, prior.difference],
    prompt: `${point("O")}에서 오른쪽과 위쪽으로 출발한 두 반직선이 직각을 이룬다. 오른쪽에는 ${point("O")}에서 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$ 떨어진 곳에 표시가 있고, 위쪽에는 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$ 떨어진 곳에 표시가 있다. ${point("O")}를 직각인 꼭짓점으로 하여 표시한 점을 골라 삼각형을 그린다. 직각을 이루는 두 변의 길이 합이 $@\\,\\mathrm{cm}$ 이상 $@\\,\\mathrm{cm}$ 이하이고 위쪽 변이 오른쪽 변보다 $@\\,\\mathrm{cm}$ 이상 길어야 한다. 가능한 모든 삼각형의 오른쪽 변과 위쪽 변의 길이를 오른쪽 변이 짧은 것부터 짝지어 쓰시오. 오른쪽 변이 같으면 위쪽 변이 짧은 것부터 쓰고 빠짐없는 까닭을 설명하시오.`,
    editions: [
      [2, 4, 6, 3, 6, 8, 8, 13, 2],
      [3, 5, 6, 4, 7, 9, 9, 14, 3],
      [2, 5, 7, 4, 6, 9, 8, 15, 2],
      [3, 4, 7, 5, 8, 10, 10, 15, 2],
    ],
    explain([a, b, c, d, e, f, min, max, gap]) {
      const up = [d, e, f];
      const rows = [a, b, c].map((x) => ({
        x,
        available: up.filter((y) => x + y >= min && x + y <= max),
      }));
      const valid = rows.flatMap(({ x, available }) =>
        available.filter((y) => y >= x + gap).map((y) => [x, y]),
      );
      const print = (pairs: number[][]) =>
        pairs.map(([x, y]) => `(${cm(x)}, ${cm(y)})`).join(", ");
      const answer = `${print(valid)}`;
      return explain(
        answer,
        `${point("O")}의 두 반직선은 직각이다. 각 반직선에서 한 점씩 골라 이으면 삼각형의 두 변이 그 직각을 이룬다. 한 반직선에서 두 점을 고르면 세 점이 한 줄에 놓여 삼각형이 되지 않는다.`,
        mark(
          `오른쪽 변을 ${cm(a)}, ${cm(b)}, ${cm(c)} 중 하나로 정한다. 각 길이를 ${cm(min)}와 ${cm(max)}에서 빼면 그것과 짝지을 위쪽 변 길이의 범위를 알 수 있다.`,
          "오른쪽 변의 길이 하나를 고정해 위쪽을 살폈다.",
          "오른쪽 변 한 가지마다 위쪽의 세 길이를 각각 더한다.",
          "두 변이 같은 반직선에 있게 고른다.",
        ),
        mark(
          `합의 범위에 드는 위쪽 변은 ${rows.map(({ x, available }) => `오른쪽 ${cm(x)}일 때 ${available.length ? available.map(cm).join(", ") : "없음"}`).join(", ")}이다.`,
          "오른쪽 변 한 길이에 맞는 위쪽 후보를 빠짐없이 썼다.",
          "합을 모두 적은 표에서 범위에 드는 칸만 표시한다.",
          "합이 하한이나 상한과 같은 경우를 제외한다.",
        ),
        mark(
          `각 줄에서 위쪽 변은 오른쪽 변에 ${cm(gap)}를 더한 길이와 같거나 더 길어야 한다. 오른쪽 변마다 위쪽 길이의 하한은 ${[a, b, c].map((x) => cm(x + gap)).join(", ")}이다. 둘째 조건까지 남는 짝은 ${answer}이다.`,
          "길이 차 조건으로 후보 한 가지를 올바르게 걸렀다.",
          "각 후보에서 위쪽과 오른쪽 길이의 차를 직접 구해 비교한다.",
          "합만 맞으면 위쪽이 짧은 짝도 남긴다.",
        ),
        `가능한 두 변의 짝은 ${answer}이며 오른쪽 변이 같은 경우 위쪽 변이 짧은 것부터 적었다.`,
      );
    },
    check([a, b, c, d, e, f, min, max, gap]) {
      const tuples = [a, b, c].flatMap((x) =>
        [d, e, f]
          .filter((y) => y - x >= gap && x >= min - y && x <= max - y)
          .map((y) => [x, y]),
      );
      const answer = tuples.map(([x, y]) => `(${cm(x)}, ${cm(y)})`).join(", ");
      const allowed = [a, b, c].flatMap((x) =>
        [d, e, f].filter((y) => x + y >= min && x + y <= max),
      );
      return [answer, [cm(a), cm(b), cm(c)], cm(allowed[0]), answer];
    },
  }),
];
