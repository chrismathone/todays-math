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
  prior,
  range,
} from "./shared";

const plus = (a: number, b: number) => m(`${a}+${b}=${a + b}`);
const diff = (a: number, b: number) => m(`${a}-${b}=${a - b}`);

export const squares = [
  family({
    key: "square-seam-and-exposed-edge",
    lesson: 5,
    difficulty: low,
    title: "크기가 다른 정사각형의 이음선",
    insight:
      "작은 정사각형의 한 변 전체가 큰 변의 일부와 포개질 때 이음선과 남는 바깥 부분을 구별한다.",
    prerequisites: [prior.opposite, prior.segment, prior.sum, prior.difference],
    prompt:
      "한 변이 $@\\,\\mathrm{cm}$인 큰 정사각형과 한 변이 $@\\,\\mathrm{cm}$인 작은 정사각형이 있다. 작은 정사각형의 왼쪽 변 전체를 큰 정사각형의 오른쪽 변 아래쪽 끝부터 빈틈없이 맞대어 붙인다. 붙인 뒤에 큰 정사각형에서 맞닿지 않고 남은 오른쪽 변의 길이와 작은 정사각형에서 바깥으로 드러난 변들의 길이 합을 구하고 이유를 설명하시오.",
    editions: [
      [9, 3],
      [10, 4],
      [12, 5],
      [15, 6],
    ],
    explain([big, small]) {
      const exposed = small + small + small;
      const answer = `큰 쪽 오른쪽의 남은 길이 ${cm(big - small)}, 작은 쪽의 바깥 변 길이 합 ${cm(exposed)}`;
      return explain(
        answer,
        "정사각형의 네 변은 길이가 모두 같으므로 각 정사각형에서 어느 변을 쓰든 지정된 한 변의 길이와 같다.",
        mark(
          `작은 정사각형의 왼쪽 변 전체인 ${cm(small)}가 맞닿는다. 이 길이만큼 큰 정사각형의 오른쪽 변도 아래에서부터 가려진다.`,
          "맞닿는 선의 길이가 작은 쪽의 한 변 길이임을 밝혔다.",
          "아래쪽 끝이 일치하도록 두 길이를 같은 시작점에서 표시한다.",
          "큰 쪽의 오른쪽 변 전체가 가려진다고 본다.",
        ),
        mark(
          `큰 정사각형의 오른쪽 변은 원래 ${cm(big)}이다. 거기서 맞닿은 길이를 빼면 ${diff(big, small)}이므로 남은 쪽은 ${cm(big - small)}이다.`,
          "큰 변 길이에서 맞닿은 부분을 빼는 방법을 나타냈다.",
          "맞닿은 부분에 얼마나 보태야 큰 변 길이가 되는지 구한다.",
          "큰 변과 작은 변의 길이를 더한다.",
        ),
        mark(
          `작은 정사각형은 위, 오른쪽, 아래의 세 변이 모두 드러난다. 세 변이 같은 길이이므로 합은 ${m(`${small}+${small}+${small}=${exposed}`)}인 ${cm(exposed)}이다.`,
          "바깥에 드러난 작은 쪽의 변을 세었다.",
          "작은 정사각형의 네 변에서 붙인 한 변을 빼고 나머지 길이를 센다.",
          "드러난 세 변에 접합선 길이도 더한다.",
        ),
        `따라서 ${answer}이다.`,
      );
    },
    check([big, small]) {
      const positions = range(0, big - 1),
        outside = positions.filter((i) => i >= small);
      const edges = [small, small, small, small].slice(1);
      const exposed = edges.reduce((n, x) => n + x, 0);
      return [
        `큰 쪽 오른쪽의 남은 길이 ${cm(outside.length)}, 작은 쪽의 바깥 변 길이 합 ${cm(exposed)}`,
        cm(small),
        cm(outside.length),
        cm(exposed),
      ];
    },
  }),
  family({
    key: "square-border-bell",
    lesson: 5,
    difficulty: low,
    title: "정사각형 테두리의 종소리 위치",
    insight:
      "반대쪽에서 잰 한 변 길이를 전체 경로에 반복 적용해, 어느 모서리를 지난 다음 종이 울렸는지 찾는다.",
    prerequisites: [prior.opposite, prior.segment, prior.sum, prior.difference],
    prompt:
      "정사각형 모양 장식판의 아래쪽 변은 $@\\,\\mathrm{cm}$이다. 왼쪽 위 모서리에서 출발해 윗변을 따라 오른쪽으로, 오른쪽 위에 닿으면 오른쪽 변을 따라 아래로 이동한다. 출발한 뒤 테두리를 따라 $@\\,\\mathrm{cm}$ 이동했을 때 종이 울렸다. 종이 울릴 때 어느 변 위에 있었는지와 다음 모서리까지 남은 길이를 구하고 이유를 설명하시오.",
    editions: [
      [7, 11],
      [8, 11],
      [9, 12],
      [10, 16],
    ],
    explain([edge, walk]) {
      const onRight = walk - edge,
        remaining = edge - onRight;
      const answer = `오른쪽 변, 오른쪽 아래 모서리까지 ${cm(remaining)}`;
      return explain(
        answer,
        "정사각형의 네 변은 길이가 모두 같다. 아래쪽 변의 길이를 알면 윗변과 오른쪽 변의 길이도 정해진다.",
        mark(
          `윗변과 오른쪽 변은 각각 ${cm(edge)}이다. 오른쪽 위에 닿으려면 한 변, 오른쪽 아래에 닿으려면 두 변의 합인 ${plus(edge, edge)}만큼 이동해야 한다.`,
          "정사각형 한 변 길이가 다른 변에도 같음을 보였다.",
          "아래쪽 변과 윗변, 오른쪽 변을 각각 같은 길이로 표시한다.",
          "아래쪽 변과 윗변만 같고 오른쪽 변은 모른다고 본다.",
        ),
        mark(
          `종이 울렸을 때 이동한 ${cm(walk)}는 한 변보다 길고 두 변의 합보다 짧다. 따라서 오른쪽 변 위이며, 그 변을 따라 이동한 길이는 ${diff(walk, edge)}인 ${cm(onRight)}이다.`,
          "종이 울린 변을 맞게 찾았다.",
          "처음 모서리까지 이동한 길이를 먼저 덜어 낸다.",
          "출발 뒤의 길이 전체를 오른쪽 변을 따라 이동한 길이로 센다.",
        ),
        mark(
          `오른쪽 변의 전체 길이에서 그 변을 따라 이동한 부분을 뺀 ${diff(edge, onRight)}만큼 남았다. 다음 모서리는 오른쪽 아래이므로 남은 길이는 ${cm(remaining)}이다.`,
          "다음 모서리가 어디인지 올바르게 찾았다.",
          "두 변의 길이 합에서 종이 울릴 때까지 이동한 전체 길이를 뺀다.",
          "다음 모서리를 오른쪽 위로 되돌아가야 한다고 본다.",
        ),
        `따라서 ${answer}이다.`,
      );
    },
    check([edge, walk]) {
      const corners = [0, edge, edge + edge];
      const [start, stop] = only(
        corners
          .slice(0, -1)
          .map((n, i) => [n, corners[i + 1]])
          .filter(([a, b]) => a < walk && walk < b),
      );
      return [
        `오른쪽 변, 오른쪽 아래 모서리까지 ${cm(stop - walk)}`,
        plus(edge, edge),
        cm(walk - start),
        cm(stop - walk),
      ];
    },
  }),
  family({
    key: "move-units-between-sides",
    lesson: 5,
    difficulty: middle,
    title: "옮긴 막대로 만드는 같은 네 변",
    insight:
      "긴 변에서 짧은 변으로 옮기면 차가 양쪽에서 함께 줄어드는 점을 이용해 일치하는 이전량을 찾고 같은 방식으로 다른 두 변을 맞춘다.",
    prerequisites: [
      prior.rectangle,
      prior.opposite,
      prior.sum,
      prior.difference,
    ],
    prompt:
      "길이가 모두 $1\\,\\mathrm{cm}$인 조각으로 가로 $@\\,\\mathrm{cm}$, 세로 $@\\,\\mathrm{cm}$인 직사각형 틀을 만들었다. 위쪽 변의 조각을 왼쪽 변으로 옮기고, 아래쪽 변의 조각을 오른쪽 변으로 그와 같은 수만큼 옮긴다. 조각을 더 넣거나 버리지 않고 네 모서리를 직각으로 유지한다. 정사각형이 되려면 한쪽에서 몇 조각씩 옮겨야 하는지, 완성된 한 변의 길이는 얼마인지 설명하시오.",
    editions: [
      [9, 3],
      [10, 6],
      [11, 3],
      [14, 4],
    ],
    explain([w, h]) {
      const gap = w - h,
        count = gap / 2,
        side = h + count;
      const answer = `한쪽에서 ${m(count)}조각씩, 한 변 ${cm(side)}`;
      return explain(
        answer,
        "한 쌍씩 똑같이 바꾸면 위아래와 좌우는 각각 같은 길이를 유지하고, 네 각도 문제의 조건에 의해 직각이다.",
        mark(
          `위쪽과 왼쪽의 길이 차는 ${diff(w, h)}인 ${cm(gap)}이다. 위에서 왼쪽으로 한 조각을 옮기면 위는 ${cm(1)} 줄고 왼쪽은 ${cm(1)} 늘어난다.`,
          "처음의 길이 차를 구하고 두 변 중 한 곳의 변화를 나타냈다.",
          "첫 조각을 옮기기 전후의 두 길이를 적어 비교한다.",
          "긴 쪽 길이만 줄어든다고 본다.",
        ),
        mark(
          `한 조각을 옮길 때마다 두 길이의 차가 ${plus(1, 1)}만큼 줄어든다. 따라서 차 ${m(gap)}를 없애는 조각의 수는 그 반인 ${m(count)}이다. 아래쪽과 오른쪽에도 똑같이 옮긴다.`,
          "차가 옮기는 양의 두 배만큼 줄어듦을 밝혔다.",
          "두 길이를 한 칸씩 바꿔 처음 같아지는 때를 찾는다.",
          "처음 길이 차만큼 전부 옮긴다.",
        ),
        mark(
          `가로는 ${diff(w, count)}, 세로는 ${plus(h, count)}이다. 둘 다 ${cm(side)}로 같고 네 각이 직각이므로 정사각형이다.`,
          "옮긴 뒤 한 방향의 길이를 구했다.",
          "처음 틀에 사용한 모든 조각을 네 변에 고르게 나누어 한 변 길이를 확인한다.",
          "길이만 같아졌음을 적고 정사각형의 각 조건을 확인하지 않는다.",
        ),
        `따라서 ${answer}이다.`,
      );
    },
    check([w, h]) {
      const n = only(range(0, w - 1).filter((x) => w - x === h + x));
      return [
        `한쪽에서 ${m(n)}조각씩, 한 변 ${cm(h + n)}`,
        cm(w - h),
        n,
        cm(w - n),
      ];
    },
  }),
  family({
    key: "two-square-frames-with-trims",
    lesson: 5,
    difficulty: high,
    title: "두 정사각형 틀에 나누는 표준 막대",
    insight:
      "같은 길이 네 변을 한 묶음으로 보고, 각 막대를 어디까지 줄일 수 있는지로 큰 틀의 한계를 찾은 뒤 작은 틀과 동시에 달성할 수 있는지 검토한다.",
    prerequisites: [prior.rectangle, prior.opposite, prior.difference],
    prompt:
      "각각 길이가 $@\\,\\mathrm{cm}$인 막대 두 개, $@\\,\\mathrm{cm}$인 막대 세 개, $@\\,\\mathrm{cm}$인 막대 세 개가 있다. 막대마다 한 변만 맡고, 필요하면 잘라 짧게 할 수 있지만 자른 조각은 다시 쓰지 않는다. 막대 여덟 개를 모두 하나씩 써서 네 모서리가 직각이고 서로 한 변 길이가 다른 정사각형 틀 두 개를 만든다. 큰 틀의 한 변을 가장 크게 하고, 그때 작은 틀의 한 변도 가장 크게 하려면 각 틀의 한 변은 몇 센티미터인지 그 까닭과 함께 설명하시오.",
    editions: [
      [4, 7, 10],
      [5, 8, 12],
      [6, 9, 13],
      [7, 11, 14],
    ],
    explain([short, mid, long]) {
      const answer = `큰 틀 ${cm(mid)}, 작은 틀 ${cm(short)}`;
      return explain(
        answer,
        "정사각형은 네 변의 길이가 같으므로 한 변 길이 이상의 막대가 각 틀에 네 개씩 있어야 한다.",
        mark(
          `${cm(mid)}보다 긴 막대는 ${cm(long)}인 것 ${m(3)}개뿐이다. 네 변을 모두 그보다 길게 만들 수 없으므로 큰 틀의 한 변은 ${cm(mid)}가 한계이다.`,
          "큰 틀의 긴 변을 만들 수 있는 막대 수를 세었다.",
          "막대를 길이 순으로 놓아 긴 쪽에서 네 번째인 막대를 찾는다.",
          "가장 긴 막대 하나의 길이를 큰 틀 한 변의 최댓값으로 정한다.",
        ),
        mark(
          `${cm(mid)}인 막대 ${m(3)}개에 ${cm(long)}인 막대 하나를 ${cm(mid)}로 잘라 붙이면 네 변을 맞출 수 있다. ${cm(short)} 막대는 이 틀에 쓰면 늘여야 하므로 두 개 다 작은 틀용으로 남는다.`,
          "큰 틀에 실제로 쓸 수 있는 막대 네 개를 찾았다.",
          "긴 막대를 두 개 이상 줄이고 같은 길이의 가운데 막대를 보태어 네 개를 맞출 수도 있다.",
          "작은 막대 하나를 중간 길이까지 늘릴 수 있다고 본다.",
        ),
        mark(
          `작은 틀에는 길이 ${cm(short)}의 막대가 반드시 들어가므로 한 변이 그보다 길 수 없다. 남은 긴 막대 두 개를 각각 ${cm(short)}로 줄이면 네 변을 같게 하고 네 곳을 직각으로 이을 수 있다.`,
          "작은 틀도 길이의 한계가 있음을 밝혔다.",
          "남은 전체 막대를 길이 순으로 놓아 그중 가장 짧은 막대를 기준으로 맞춘다.",
          "작은 틀의 한 변을 남은 막대 중 가장 긴 것으로 정한다.",
        ),
        `두 한계를 함께 달성하고 두 길이도 서로 다르다. 따라서 ${answer}이다.`,
      );
    },
    check([short, mid, long]) {
      const rods = [short, short, mid, mid, mid, long, long, long];
      const options = range(0, 255)
        .flatMap((mask) => {
          const first = rods.filter((_, i) => mask & (1 << i));
          const second = rods.filter((_, i) => !(mask & (1 << i)));
          if (first.length !== 4 || second.length !== 4) return [];
          return [
            range(1, Math.min(...first)).flatMap((x) =>
              range(1, Math.min(...second))
                .filter((y) => x !== y)
                .map((y) => [Math.max(x, y), Math.min(x, y)]),
            ),
          ];
        })
        .flat();
      const big = Math.max(...options.map(([x]) => x));
      const small = Math.max(
        ...options.filter(([x]) => x === big).map(([, y]) => y),
      );
      return [
        `큰 틀 ${cm(big)}, 작은 틀 ${cm(small)}`,
        [cm(big), 3],
        [cm(big), cm(small)],
        cm(small),
      ];
    },
  }),
];
