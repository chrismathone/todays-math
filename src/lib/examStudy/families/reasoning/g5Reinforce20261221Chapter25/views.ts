import { coordinates, directions, edges, vertices, wire } from "./figures";
import {
  cm,
  earlier,
  eq,
  lesson,
  line,
  m,
  mul,
  name,
  nums,
  only,
  range,
  requireCondition,
  solidConcept,
  sum,
} from "./shared";

const family = lesson(4);
const earlierEdges = solidConcept(1, 2);
const box = solidConcept(3, 4);
const missing = ["EH", "DH", "GH", "CG"];
const omittedDirection = [1, 2, 0, 2];
const between = (a: number, b: number) =>
  coordinates[a - 1].map((v, i) => Math.abs(v - coordinates[b - 1][i]));
const gap = (a: number, b: number) => sum(between(a, b));
const fullyVisible = (hidden: number) =>
  range(1, 8).filter((p) => gap(hidden, p) >= 2);

export const views = [
  family({
    key: "restore-missing-line",
    tier: "lower",
    title: "지운 모서리의 실선·점선과 실제 길이",
    insight:
      "겨냥도의 끊긴 꼭짓점들을 각 방향의 연결로 복원하고, 보이는 면에 닿는지와 실제 길이를 따로 판단한다.",
    prerequisites: [earlierEdges, earlier.parallel],
    prompt: `그림은 앞면과 윗면과 오른쪽 면이 보이는 직육면체의 겨냥도에서 모서리 하나만 지운 것이다. ${line("AB")}, ${line("BC")}, ${line("AE")}의 실제 길이는 이 순서로 $@$ cm, $@$ cm, $@$ cm이다. 지운 모서리를 찾아 실선과 점선 중 무엇으로 그리는지 쓰고, 그 실제 길이를 구하시오.`,
    editions: [
      [9, 4, 6],
      [10, 5, 9],
      [11, 6, 5],
      [12, 6, 7],
    ],
    figure: ([a]) => wire(missing[a - 9]),
    rubric: [
      [
        "모서리가 두 개만 남은 꼭짓점 하나를 찾았다.",
        "여덟 꼭짓점에 모이는 모서리 수를 하나씩 확인한다.",
        "겉에 더 튀어나온 부분을 새 꼭짓점으로 보았다.",
      ],
      [
        "지운 모서리가 보이는 면이나 가려진 면에 놓이는지 확인했다.",
        "모서리의 양쪽에 있는 두 면을 각각 확인한다.",
        "뒤쪽에 있는 모서리는 모두 점선이라고 보았다.",
      ],
      [
        "지운 모서리와 같은 방향인 모서리를 찾았다.",
        "모서리가 들어 있는 직사각형에서 마주 보는 변 길이를 비교한다.",
        "그림에서 잰 길이를 실제 길이로 썼다.",
      ],
    ],
    explain([a, b, c]) {
      const selected = a - 9;
      const edge = missing[selected],
        index = omittedDirection[selected];
      const len = [a, b, c][index],
        other = ["AB", "BC", "AE"][index];
      const dashed = selected !== 3,
        kind = dashed ? "점선" : "실선";
      return [
        `${line(edge)}, ${kind}, ${cm(len)}`,
        `직육면체의 한 꼭짓점에는 세 방향의 모서리가 모인다. 그림에서 ${name(edge[0])}와 ${name(edge[1])}에만 두 모서리가 남아 있으므로 그 둘을 잇는 ${line(edge)}가 지워졌다.`,
        `${dashed ? "그 모서리와 만나는 두 면은 모두 가려져 있다" : "그 모서리는 보이는 오른쪽 면의 테두리에 있다"}. 따라서 ${kind}으로 그린다.`,
        `${line(edge)}는 ${line(other)}와 같은 방향인 모서리이므로 실제 길이가 ${cm(len)}로 같다. 종이에서 잰 선의 길이를 쓰지 않는다.`,
      ];
    },
    check([a, b, c], figure) {
      const segments = figure?.segments as Record<string, unknown>;
      const edge = only(edges.filter((e) => !segments[e[0] + "_" + e[1]]));
      const index = directions.findIndex((group) => group.includes(edge));
      const kind = edge.includes("H") ? "점선" : "실선";
      return [
        `${line(edge)}, ${kind}, ${cm([a, b, c][index])}`,
        name(edge[1]),
        kind + "으로 그린다",
        line(["AB", "BC", "AE"][index]),
      ];
    },
  }),
  family({
    key: "hidden-route-detour",
    tier: "lower",
    title: "점선 한 개 대신 같은 면의 세 모서리로 돌아가기",
    insight:
      "가려진 모서리를 실제 길이로 읽고, 같은 직사각형의 둘레를 돌아갈 때 늘어나는 두 모서리를 분리한다.",
    prerequisites: [earlier.perimeter, earlierEdges],
    prompt: `그림의 직육면체 겨냥도에서 ${line("AB")}, ${line("BC")}, ${line("AE")}의 실제 길이는 차례로 $@$ cm, $@$ cm, $@$ cm이다. 왼쪽 면의 ${line("EH")}에 놓았던 띠를, 같은 면에서 ${name("E")}, ${name("A")}, ${name("D")}, ${name("H")}를 차례로 지나는 띠로 바꾼다. 원래 길이와 새로 늘어난 길이를 구하시오.`,
    editions: [
      [7, 5, 8],
      [8, 8, 6],
      [9, 6, 10],
      [11, 9, 7],
    ],
    figure: () => wire(),
    rubric: [
      [
        "원래 모서리가 왼쪽 면의 아래쪽에 놓임을 밝혔다.",
        "같은 깊이 방향으로 뻗는 모서리를 앞뒤 면 사이에서 찾는다.",
        "원래 띠가 점선이어서 길이가 없다고 보았다.",
      ],
      [
        "새 띠가 세 모서리를 따라감을 확인했다.",
        "세 모서리의 길이를 하나씩 구해 직접 합한다.",
        "가려진 세로 모서리를 빼고 더했다.",
      ],
      [
        "새 길이에서 원래 길이를 빼야 함을 밝혔다.",
        "새 길이와 원래 길이에서 같은 방향 길이를 지운다.",
        "새 길이 전체를 증가량으로 답했다.",
      ],
    ],
    explain([, b, c]) {
      return [
        `원래 ${cm(b)}, 증가 ${cm(2 * c)}`,
        `왼쪽 면의 아래 모서리 ${line("EH")}는 점선으로 보이지만 실제로 있는 모서리이다. 앞뒤 방향으로 ${line("BC")}와 길이가 같아 ${cm(b)}이다.`,
        `돌아가는 길의 ${line("EA")}와 ${line("DH")}는 높이 방향으로 ${cm(c)}씩이고 ${line("AD")}는 앞뒤 방향으로 ${cm(b)}이다. 새 띠는 ${eq(c + "+" + b + "+" + c, b + 2 * c)} cm이다.`,
        `새 띠에서 원래 띠와 같은 앞뒤 길이 ${cm(b)}를 빼면 높이 두 개가 남는다. 늘어난 길이는 ${mul(c, 2)} cm이다.`,
      ];
    },
    check([a, b, c]) {
      const len = (edge: string) =>
        [a, b, c][directions.findIndex((d) => d.includes(edge))];
      const route = ["AE", "AD", "DH"].map(len);
      return [
        `원래 ${cm(len("EH"))}, 증가 ${cm(sum(route) - len("EH"))}`,
        line("BC"),
        eq(route.join("+"), sum(route)),
        mul(c, 2),
      ];
    },
  }),
  family({
    key: "false-crossing-points",
    tier: "middle",
    title: "겨냥도의 교차점과 실제 매듭 수 구별",
    insight:
      "종이 안의 실선·점선 교차를 공간의 만남과 구별하고, 한 교차를 잘못 꼭짓점으로 세면 생기는 개수 차이를 계산한다.",
    prerequisites: [earlierEdges, earlier.segment, solidConcept(1, 3)],
    prompt:
      "그림처럼 그린 직육면체 겨냥도가 $@$장 있다. 모서리끼리 실제로 만나는 꼭짓점마다 매듭을 하나씩 그려야 한다. 그런데 학생은 종이에서 선 두 개가 각각의 중간에서 교차하는 곳에도 매듭을 그렸다. 한 그림에서 그 잘못된 두 곳의 선분 이름을 각각 쓰고, 전체 그림에서 지워야 할 매듭과 남겨야 할 매듭이 몇 개인지 설명하시오.",
    editions: [[2], [3], [5], [8]],
    figure: () => wire(),
    rubric: [
      [
        "잘못된 교차 한 곳의 두 선분을 찾았다.",
        "점선 끝이 아닌 실선과 점선의 교차를 그림에서 각각 표시한다.",
        "점선 끝에 모인 실제 꼭짓점도 잘못된 교차로 세었다.",
      ],
      [
        "실제 상자에서 두 선이 만나지 않는 교차 하나를 설명했다.",
        "선분이 놓인 면을 확인하거나 두 선의 양 끝이 모두 다름을 밝힌다.",
        "종이에서 교차하면 입체에서도 만난다고 보았다.",
      ],
      [
        "지우거나 남기는 매듭 수 중 하나를 맞게 구했다.",
        "먼저 열 개의 매듭을 세고 잘못된 두 개를 뺀 후 그림 수만큼 묶는다.",
        "한 그림에서의 개수를 전체 개수로 답했다.",
      ],
    ],
    explain([n]) {
      return [
        `${line("AB")}와 ${line("DH")}, ${line("BF")}와 ${line("GH")}, 지움 ${m(2 * n)}개, 남김 ${m(8 * n)}개`,
        `겨냥도에서는 ${line("AB")}와 ${line("DH")}, ${line("BF")}와 ${line("GH")}가 각각 선의 중간에서 교차한다.`,
        `${line("AB")}와 ${line("BF")}는 앞면 테두리에 있다. 두 점선 ${line("DH")}와 ${line("GH")}는 뒤쪽에 있고 앞면에 닿지 않으므로 그림 속 두 교차는 실제 꼭짓점이 아니다.`,
        `그림마다 매듭 두 개를 지우고 윗면과 아랫면의 네 꼭짓점씩 여덟 곳을 남긴다. 따라서 지울 매듭은 ${mul(n, 2)}개, 남길 매듭은 ${mul(n, 8)}개이다.`,
      ];
    },
    check([n], figure) {
      const points = figure?.points as Record<string, [number, number]>;
      const cross = (a: string, b: string, c: string) => {
        const [x, y] = points[a],
          [u, v] = points[b],
          [s, t] = points[c];
        return (u - x) * (t - y) - (v - y) * (s - x);
      };
      const pairs = edges
        .filter((e) => !e.includes("H"))
        .flatMap((a) =>
          edges
            .filter(
              (b) =>
                b.includes("H") &&
                cross(a[0], a[1], b[0]) * cross(a[0], a[1], b[1]) < 0 &&
                cross(b[0], b[1], a[0]) * cross(b[0], b[1], a[1]) < 0,
            )
            .map((b) => line(a) + "와 " + line(b)),
        );
      requireCondition(pairs.length === 2);
      return [
        `${pairs.join(", ")}, 지움 ${m(n * pairs.length)}개, 남김 ${m(n * vertices.length)}개`,
        pairs[0],
        "앞면에 닿지 않으므로",
        mul(n, vertices.length),
      ];
    },
  }),
  family({
    key: "hidden-edge-inventory",
    tier: "middle",
    title: "실선·점선 양쪽의 부족분으로 방향별 실제 길이 복원",
    insight:
      "특정 방향의 모서리 하나를 다른 방향 길이로 기록한 두 반대 오류를 공통 증가·감소량으로 비교한다.",
    prerequisites: [earlierEdges, earlier.inverse, box],
    prompt: `그림은 직육면체의 겨냥도이다. ${line("AB")}의 실제 길이는 $@$ cm, ${line("AE")}의 실제 길이는 $@$ cm이다. 실선과 점선에 해당하는 실제 모서리 길이의 합을 따로 기록했다. 이때 실선 ${line("BC")}와 점선 ${line("EH")}를 둘 다 실선 쪽으로 세었더니 틀린 실선 쪽의 합은 틀린 점선 쪽의 합보다 $@$ cm 길었다. 앞뒤 방향 모서리 하나의 실제 길이와 바르게 셌을 때의 점선 길이 합을 구하시오.`,
    editions: [
      [6, 7, 42],
      [7, 8, 54],
      [8, 5, 58],
      [9, 8, 66],
    ],
    figure: () => wire(),
    rubric: [
      [
        "정상일 때 한 방향씩 점선에 들어감을 밝혔다.",
        "겨냥도에서 점선과 같은 방향인 실선을 각각 세어 묶는다.",
        "점선에 해당하는 실제 길이를 전체에서 뺐다.",
      ],
      [
        "옮겨 센 앞뒤 모서리가 실선에 더해짐을 밝혔다.",
        "틀리게 센 결과를 그림의 양쪽 표에 각각 적는다.",
        "실선 쪽만 늘었고 점선 쪽은 그대로라고 했다.",
      ],
      [
        "차이에서 알려진 길이의 몫을 뺐다.",
        "앞뒤 길이 후보를 대입해 두 합의 차를 직접 확인한다.",
        "실제 전체 길이를 종이 그림에서 재었다.",
      ],
    ],
    explain([a, c, diff]) {
      const b = (diff - 2 * (a + c)) / 4;
      return [
        `앞뒤 모서리 ${cm(b)}, 점선 합 ${cm(a + b + c)}`,
        "바르게 세면 점선에는 세 방향에서 하나씩, 실선에는 세 방향에서 세 개씩 들어간다. 점선인 앞뒤 모서리를 실선으로 옮겨 세면 가로와 높이는 양쪽의 개수가 그대로이다.",
        `앞뒤 모서리는 틀린 실선 쪽에 네 개, 점선 쪽에는 없으므로 차에 네 번 들어간다. 가로와 높이는 차에 두 번씩 들어가므로 그 몫은 ${mul(a + c, 2)} cm이다.`,
        `차에서 이 몫을 빼면 ${eq(diff + "-" + 2 * (a + c), 4 * b)} cm이고 이를 네 등분하면 한 앞뒤 모서리가 ${cm(b)}이다. 바른 점선 합은 세 방향 하나씩을 더한 ${eq(a + "+" + b + "+" + c, a + b + c)} cm이다.`,
      ];
    },
    check([a, c, diff]) {
      const b = only(
        range(1, diff).filter((n) => 3 * a + 4 * n + 3 * c - (a + c) === diff),
      );
      return [
        `앞뒤 모서리 ${cm(b)}, 점선 합 ${cm(a + b + c)}`,
        "세 방향에서 하나씩",
        mul(a + c, 2),
        eq(a + "+" + b + "+" + c, a + b + c),
      ];
    },
  }),
  family({
    key: "shortest-solid-check-route",
    tier: "high",
    title: "두 점검 지점을 모두 들르는 최단 실선 길",
    insight:
      "두 점검 순서를 나누고 방향별 필요한 이동 횟수로 각 순서의 하한을 만든 뒤 실선만 쓰는 실제 길을 확인한다.",
    prerequisites: [earlierEdges, earlier.inverse, earlier.parallel],
    prompt: `그림의 직육면체에서 ${line("AB")}, ${line("BC")}, ${line("AE")}의 실제 길이는 각각 $@$ cm, $@$ cm, $@$ cm이다. 겨냥도의 실선인 모서리만 따라 ${name("A")}에서 ${name("G")}로 가며 ${name("B")}와 ${name("D")}를 둘 다 들른다. 꼭짓점과 모서리를 여러 번 지나도 된다. 실제 이동 길이의 최솟값과 그때 두 점검 지점을 들르는 순서를 쓰시오.`,
    editions: [
      [3, 7, 5],
      [8, 4, 6],
      [5, 9, 7],
      [9, 6, 8],
    ],
    figure: () => wire(),
    rubric: [
      [
        "점검 지점을 지나는 순서 두 가지를 적었다.",
        "구간을 처음 지점 전, 두 지점 사이, 마지막 지점 뒤로 나눈다.",
        "점검 지점을 지나지 않는 길도 최솟값에 넣었다.",
      ],
      [
        "한 순서에서 필요한 방향 이동 횟수를 최소로 찾았다.",
        "시작점과 끝점이 다른 각 방향에서 모서리 하나는 반드시 건넌다고 설명한다.",
        "종이 위에서 지름길처럼 보이는 선을 모서리 대신 썼다.",
      ],
      [
        "한 순서에서 실선만 쓰는 경로를 제시했다.",
        "윗면의 둘레와 오른쪽 아래의 모서리를 써 계산한 하한을 달성한다.",
        "길이 후보만 비교하고 점선 경로를 제외하지 않았다.",
      ],
    ],
    explain([a, b, c]) {
      const first = a < b ? "BD" : "DB";
      const bd = 3 * a + b + c,
        db = a + 3 * b + c;
      return [
        `${cm(Math.min(bd, db))}, ${name(first[0])} 다음 ${name(first[1])}`,
        `${name("B")}를 먼저 들르면 ${name("A")}에서 ${name("B")}까지 가로 한 번, ${name("B")}에서 ${name("D")}까지 가로와 앞뒤 방향 한 번씩, ${name("D")}에서 ${name("G")}까지 가로와 높이 방향 한 번씩이 적어도 필요하다. 실제로 ${name("ABCDCG")} 순서로 움직이면 모두 실선이고 ${eq(a + "+" + a + "+" + b + "+" + a + "+" + c, bd)} cm이다.`,
        `${name("D")}를 먼저 들르면 ${name("A")}에서 ${name("D")}까지 앞뒤 한 번, ${name("D")}에서 ${name("B")}까지 가로와 앞뒤 한 번씩, ${name("B")}에서 ${name("G")}까지 앞뒤와 높이 한 번씩이 적어도 필요하다. 실제로 ${name("ADCBFG")} 순서로 움직이면 모두 실선이고 ${eq(b + "+" + a + "+" + b + "+" + c + "+" + b, db)} cm이다.`,
        `두 순서에서 더 짧은 길이는 ${cm(Math.min(bd, db))}이다. ${name(first[0])} 다음 ${name(first[1])}를 들르는 순서에서 실제로 그 길이만큼 움직일 수 있다.`,
      ];
    },
    check([a, b, c]) {
      const lengths = [a, b, c];
      const distance = Array.from({ length: 8 }, (_, i) =>
        Array.from({ length: 8 }, (_, j) => {
          if (i === j) return 0;
          const edge = vertices[i] + vertices[j],
            reversed = vertices[j] + vertices[i];
          const dir = directions.findIndex(
            (d) => d.includes(edge) || d.includes(reversed),
          );
          return dir < 0 || edge.includes("H") ? Infinity : lengths[dir];
        }),
      );
      for (let k = 0; k < 8; k++)
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++)
            distance[i][j] = Math.min(
              distance[i][j],
              distance[i][k] + distance[k][j],
            );
      const bd = distance[0][1] + distance[1][3] + distance[3][6];
      const db = distance[0][3] + distance[3][1] + distance[1][6];
      requireCondition(bd !== db);
      const first = bd < db ? "BD" : "DB";
      return [
        `${cm(Math.min(bd, db))}, ${name(first[0])} 다음 ${name(first[1])}`,
        eq(a + "+" + a + "+" + b + "+" + a + "+" + c, bd),
        eq(b + "+" + a + "+" + b + "+" + c + "+" + b, db),
        cm(Math.min(bd, db)),
      ];
    },
  }),
  family({
    key: "fewest-camera-settings",
    tier: "high",
    title: "꼭짓점마다 세 실선을 확보할 최소 겨냥도",
    insight:
      "가려진 꼭짓점에 닿지 않는 모서리를 기준으로 겨냥도별 온전한 꼭짓점 집합을 만들고, 덮을 수 없는 곳을 찾아 최소 선택을 검증한다.",
    prerequisites: [solidConcept(1, 3), earlierEdges, earlier.pattern],
    prompt:
      "직육면체의 윗면 꼭짓점을 둘레 순서로 $1,2,3,4$번, 그 바로 아래 꼭짓점을 차례로 $5,6,7,8$번이라고 한다. 겨냥도 네 종류에서 세 점선이 만나는 가려진 꼭짓점은 각각 $@$번, $@$번, $@$번, $@$번이다. 네 종류 중 몇 장을 골라 어떤 꼭짓점이든 적어도 한 장에서 그곳에 모이는 세 모서리가 모두 실선으로 그려져 있게 한다. 최소 몇 장을 골라야 하는지와 고를 겨냥도를 가려진 꼭짓점 번호로 모두 쓰시오.",
    editions: [
      [1, 2, 3, 5],
      [1, 2, 3, 7],
      [1, 2, 3, 4],
      [1, 3, 6, 8],
    ],
    rubric: [
      [
        "가려진 꼭짓점과 이웃 꼭짓점에서 세 모서리가 모두 실선일 수 없음을 밝혔다.",
        "한 그림에서 점선의 양 끝을 목록에서 지운다.",
        "가려진 꼭짓점 한 곳만 제외했다.",
      ],
      [
        "한 그림에서 세 실선이 모이는 꼭짓점 네 개를 찾았다.",
        "각 그림 아래에 빠지는 꼭짓점 번호를 적어 비교한다.",
        "각 그림의 온전한 꼭짓점 목록에 점선 끝을 넣었다.",
      ],
      [
        "모든 꼭짓점을 덮는 조합을 하나 찾았다.",
        "가능한 두 장과 세 장 조합을 각각 적고 빠진 꼭짓점을 확인한다.",
        "한 조합이 가능하다는 것만 보이고 최소인지 확인하지 않았다.",
      ],
    ],
    explain(hiddens) {
      const sets = hiddens.map(fullyVisible);
      const pair = hiddens.flatMap((a, i) =>
        hiddens
          .slice(i + 1)
          .filter((b) => gap(a, b) === 3)
          .map((b) => [a, b]),
      )[0];
      const result = pair ?? [...hiddens];
      const witness = pair
        ? []
        : hiddens.map((_, i) =>
            only(
              range(1, 8).filter(
                (p) =>
                  sets[i].includes(p) &&
                  sets.every((s, j) => j === i || !s.includes(p)),
              ),
            ),
          );
      return [
        `${m(result.length)}장, 가려진 꼭짓점 ${nums(result)}번`,
        "점선 세 개는 가려진 꼭짓점에서 하나씩 뻗는다. 따라서 가려진 꼭짓점과 거기에서 모서리 하나로 가는 세 꼭짓점에서는 모두 실선일 수 없다.",
        `그 네 곳을 빼면 세 모서리가 모두 실선인 꼭짓점은 겨냥도 순서대로 ${m(sets.map((v) => "(" + v.join(",") + ")").join(", "))}이다.`,
        pair
          ? `한 장에 네 곳밖에 없어 한 장으로는 부족하다. 두 장으로 모두 표시하려면 목록에 겹치는 번호가 없어야 한다. 네 목록을 두 개씩 비교하면 ${nums(pair)}번이 가려진 두 겨냥도만 번호가 겹치지 않는다. 따라서 이 두 장을 고른다.`
          : `${nums(witness)}번은 각각 그 순서의 겨냥도 한 장에서만 모서리 세 개가 모두 실선이다. 이 네 꼭짓점을 모두 표시하려면 네 장 모두 필요하고, 위 네 목록을 합치면 실제로 여덟 곳이 모두 들어간다.`,
      ];
    },
    check(hiddens) {
      const covered = range(1, 15)
        .map((mask) => hiddens.filter((_, i) => mask & (1 << i)))
        .filter((views) =>
          range(1, 8).every((p) =>
            views.some(
              (h) =>
                p !== h &&
                !edges.some(
                  (e) =>
                    e.includes(vertices[p - 1]) && e.includes(vertices[h - 1]),
                ),
            ),
          ),
        );
      const winner = only(
        covered.filter(
          (views) => views.length === Math.min(...covered.map((v) => v.length)),
        ),
      );
      return [
        `${m(winner.length)}장, 가려진 꼭짓점 ${nums(winner)}번`,
        "모서리 하나",
        "(" + fullyVisible(hiddens[0]).join(",") + ")",
        winner.length === 2 ? nums(winner) : "네 장 모두",
      ];
    },
  }),
];
