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
  points,
  prior,
  range,
  segment,
} from "./shared";

const sum = (a: number, b: number) => m(`${a}+${b}=${a + b}`);
const diff = (a: number, b: number) => m(`${a}-${b}=${a - b}`);
const [ab, cd] = ["AB", "CD"].map(segment);
const dimensions = (w: number, h: number) => `가로 ${cm(w)}, 세로 ${cm(h)}`;

export const rectangles = [
  family({
    key: "hidden-width-between-bands",
    lesson: 4,
    difficulty: low,
    geometryPoints: "ABCD",
    title: "띠에 가려진 직사각형의 윗변",
    insight:
      "아랫변에서 윗변의 전체 길이를 복원하고, 떨어져 보이는 두 조각은 가려진 부분과 겹치지 않음을 이용한다.",
    prerequisites: [prior.segment, prior.right, prior.sum, prior.difference],
    prompt: `직사각형 모양의 이름판에 왼쪽 위부터 시계가 도는 방향으로 ${points("ABCD")}를 표시했다. 덮개에 가려 윗변 ${ab}의 끝부분만 양쪽에서 각각 $@\\,\\mathrm{cm}$와 $@\\,\\mathrm{cm}$씩 보인다. 아랫변 ${cd}는 모두 보이고 길이는 $@\\,\\mathrm{cm}$이다. 두 끝부분은 서로 닿지 않는다. 가려진 윗변 부분의 길이를 구하고 어느 성질을 이용했는지 설명하시오.`,
    editions: [
      [3, 2, 12],
      [4, 3, 13],
      [5, 2, 16],
      [5, 4, 17],
    ],
    explain([left, right, width]) {
      const visible = left + right,
        hidden = width - visible;
      const answer = cm(hidden);
      return explain(
        answer,
        "직사각형은 네 각이 직각이어서 두 가로변과 두 세로변을 서로 마주 보는 짝으로 구별할 수 있다.",
        mark(
          `윗변 ${ab}와 아랫변 ${cd}는 마주 보는 변이다. 아랫변이 ${cm(width)}이므로 윗변도 가린 곳을 포함하여 길이가 ${cm(width)}이다.`,
          "윗변과 아랫변이 마주 보는 짝임을 찾았다.",
          "덮개가 없을 때 위와 아래를 길이대로 포개어 본다.",
          "보이는 윗변 길이만 아랫변의 길이와 같다고 본다.",
        ),
        mark(
          `왼쪽에서 보이는 부분과 오른쪽에서 보이는 부분은 겹치지 않는다. 두 부분을 더하면 ${sum(left, right)}인 ${cm(visible)}이다.`,
          "보이는 두 부분을 모두 찾았다.",
          "윗변을 왼쪽의 보이는 부분, 가운데의 가려진 부분, 오른쪽의 보이는 부분으로 그린다.",
          "왼쪽 또는 오른쪽 한 부분만 보이는 길이로 센다.",
        ),
        mark(
          `윗변 전체 길이에서 보이는 길이를 빼면 ${diff(width, visible)}이다. 따라서 가려진 길이는 ${answer}이다.`,
          "윗변 전체에서 보이는 두 부분을 빼야 함을 밝혔다.",
          "왼쪽과 오른쪽에서 보이는 부분을 전체 길이에서 차례로 뺀다.",
          "아랫변 전체에서 보이는 부분 한 쪽만 뺀다.",
        ),
        `가려진 부분과 양쪽의 보이는 부분을 이어 놓으면 윗변 ${cm(width)}가 된다.`,
      );
    },
    check([left, right, width]) {
      const hidden = only(
        range(1, width).filter((x) => left + x + right === width),
      );
      return [cm(hidden), cm(width), cm(left + right), cm(hidden)];
    },
  }),
  family({
    key: "rotate-rectangle-for-sleeve",
    lesson: 4,
    difficulty: low,
    title: "돌려서 끼우는 직사각형 창판",
    insight:
      "직사각형을 직각만큼 돌리면 가로와 세로의 역할이 바뀌지만 마주 보는 변끼리의 길이는 유지됨을 이용한다.",
    prerequisites: [prior.right, prior.difference],
    prompt:
      "가로가 $@\\,\\mathrm{cm}$, 세로가 $@\\,\\mathrm{cm}$인 직사각형 창판을 가로가 $@\\,\\mathrm{cm}$, 세로가 $@\\,\\mathrm{cm}$인 직사각형 틀에 끼운다. 창판의 변과 틀의 변은 나란해야 하고, 창판을 처음 방향에 두거나 직각만큼 돌려 두는 것만 허용한다. 창판을 넘치지 않게 넣고 왼쪽 위에 꼭 맞추려면 어떻게 놓아야 하는지, 틀에 남는 오른쪽 폭과 아래쪽 높이는 각각 얼마인지 설명하시오.",
    editions: [
      [8, 4, 5, 10],
      [9, 5, 7, 10],
      [7, 4, 4, 9],
      [10, 6, 8, 13],
    ],
    explain([w, h, boxW, boxH]) {
      const answer = `직각만큼 돌린다. 오른쪽 ${cm(boxW - h)}, 아래쪽 ${cm(boxH - w)}.`;
      return explain(
        answer,
        "틀도 창판도 직사각형이므로 네 모서리가 모두 직각이고 각 도형의 마주 보는 변끼리는 길이가 같다.",
        mark(
          `처음 방향에서 창판 위쪽의 ${cm(w)}는 틀의 가로 ${cm(boxW)}보다 길어 넘친다. 아래쪽도 위쪽과 같은 길이이므로 그대로는 끼울 수 없다.`,
          "처음 방향에서 가로끼리 비교했다.",
          "왼쪽 위를 포개어 오른쪽 변이 밖에 놓이는지 확인한다.",
          "세로만 맞으면 그대로 끼울 수 있다고 본다.",
        ),
        mark(
          `직각만큼 돌리면 창판의 가로는 ${cm(h)}, 세로는 ${cm(w)}가 된다. 두 길이가 틀의 대응하는 길이보다 길지 않아 넣을 수 있다.`,
          "직각만큼 돌리면 가로와 세로가 서로 바뀜을 밝혔다.",
          "돌린 창판의 위쪽과 왼쪽을 틀에 포개어 두 끝을 확인한다.",
          "돌려도 가로와 세로가 각각 그대로라고 본다.",
        ),
        mark(
          `왼쪽 위에 맞추면 오른쪽에 남는 폭은 ${diff(boxW, h)}로 구하고, 아래쪽에 남는 높이는 ${diff(boxH, w)}로 구한다. 따라서 여유는 각각 ${cm(boxW - h)}와 ${cm(boxH - w)}이다.`,
          "오른쪽 또는 아래쪽에서 남는 길이를 하나 구했다.",
          "창판에 얼마나 보태면 가로와 세로가 각각 틀과 같아지는지 찾는다.",
          "틀의 길이에서 돌리기 전 창판의 같은 방향 길이를 뺀다.",
        ),
        answer,
      );
    },
    check([w, h, x, y]) {
      const [width, height] = only(
        [
          [w, h],
          [h, w],
        ].filter(([width, height]) => width <= x && height <= y),
      );
      return [
        `직각만큼 돌린다. 오른쪽 ${cm(x - width)}, 아래쪽 ${cm(y - height)}.`,
        cm(w),
        cm(width),
        [cm(x - width), cm(y - height)],
      ];
    },
  }),
  family({
    key: "rim-two-directions-changed",
    lesson: 4,
    difficulty: middle,
    title: "가로를 늘리고 세로를 줄인 틀",
    insight:
      "마주 보는 변 두 개가 함께 바뀌는 사실을 이용해 늘어난 테두리와 줄어든 테두리를 따로 합한다.",
    prerequisites: [prior.right, prior.sum, prior.difference],
    prompt:
      "직사각형 틀의 네 변 길이의 합은 $@\\,\\mathrm{cm}$이다. 모서리는 계속 모두 직각이 되도록 고치면서 위쪽 변은 $@\\,\\mathrm{cm}$ 늘이고 왼쪽 변은 $@\\,\\mathrm{cm}$ 줄인다. 고친 틀의 네 변 길이의 합과 처음에 비해 얼마나 늘거나 줄었는지 구하고 그 까닭을 설명하시오.",
    editions: [
      [36, 3, 1],
      [40, 1, 4],
      [46, 5, 2],
      [54, 2, 6],
    ],
    explain([original, grow, shrink]) {
      const gain = grow + grow,
        loss = shrink + shrink,
        next = original + gain - loss;
      const change = cm(Math.abs(gain - loss)),
        sense = gain > loss ? "늘었다" : "줄었다";
      const answer = `${cm(next)}, 처음보다 ${change} ${sense}.`;
      return explain(
        answer,
        "고친 틀에서도 네 각이 모두 직각인 직사각형이 유지되므로 마주 보는 변은 한 쌍씩 같은 길이이다.",
        mark(
          `위쪽이 ${cm(grow)} 늘면 아래쪽도 똑같이 늘어 가로 두 변에서 늘어난 길이는 ${sum(grow, grow)}인 ${cm(gain)}이다.`,
          "함께 늘어나는 두 변을 찾았다.",
          "가로로 놓인 두 변의 길이 변화를 옆에 적어 합한다.",
          "위쪽에서만 길이가 늘었다고 본다.",
        ),
        mark(
          `왼쪽이 ${cm(shrink)} 줄면 오른쪽도 줄어 세로 두 변에서 줄어든 길이는 ${sum(shrink, shrink)}인 ${cm(loss)}이다.`,
          "함께 줄어드는 두 변을 찾았다.",
          "세로로 놓인 두 변의 빠진 부분을 모아 잰다.",
          "줄어든 부분을 길이 증가로 계산한다.",
        ),
        mark(
          `처음 길이에 늘어난 부분을 더하면 ${sum(original, gain)}이다. 줄어든 부분을 빼면 ${diff(original + gain, loss)}이다. 늘고 줄어든 부분의 차가 ${change}이므로 처음보다 그만큼 ${sense}.`,
          "한 쌍의 변에서 생긴 변화만 계산했다.",
          "가로 한 변과 세로 한 변의 순변화를 구하고 반대쪽에도 같은 변화가 생겼음을 이용한다.",
          "늘어난 길이와 줄어든 길이를 모두 처음 길이에 더한다.",
        ),
        answer,
      );
    },
    check([total, grow, shrink]) {
      const candidates = range(1, total)
        .map((x) => [x, total / 2 - x])
        .filter(([, h]) => h > shrink);
      const outcomes = candidates.map(
        ([w, h]) => 2 * (w + grow) + 2 * (h - shrink),
      );
      const final = only([...new Set(outcomes)]);
      return [
        `${cm(final)}, 처음보다 ${cm(Math.abs(final - total))} ${final > total ? "늘었다" : "줄었다"}.`,
        cm(2 * grow),
        cm(2 * shrink),
        cm(Math.abs(final - total)),
      ];
    },
  }),
  family({
    key: "recover-rim-from-paired-lengths",
    lesson: 4,
    difficulty: middle,
    title: "가로와 세로의 차로 찾는 직사각형",
    insight:
      "네 변에서 이웃한 두 변의 합을 얻고, 더 긴 변의 추가분을 덜어 두 변을 같은 길이로 맞추어 복원한다.",
    prerequisites: [prior.right, prior.sum, prior.difference],
    prompt:
      "직사각형 진열대의 네 변 길이를 모두 더하니 $@\\,\\mathrm{cm}$이다. 위쪽 변은 왼쪽 변보다 $@\\,\\mathrm{cm}$ 더 길다. 진열대의 가로와 세로를 구하고, 왜 다른 길이의 직사각형이 될 수 없는지 설명하시오.",
    editions: [
      [30, 3],
      [36, 4],
      [40, 6],
      [44, 4],
    ],
    explain([total, more]) {
      const pair = total / 2,
        same = pair - more,
        h = same / 2,
        w = h + more;
      const answer = dimensions(w, h);
      return explain(
        answer,
        "위쪽과 아래쪽은 길이가 같고, 왼쪽과 오른쪽도 길이가 같다.",
        mark(
          `위쪽과 왼쪽을 한 묶음, 아래쪽과 오른쪽을 또 한 묶음으로 놓으면 두 묶음의 길이가 같다. 그러므로 가로와 세로를 한 번씩 더하면 네 변 합의 반인 ${cm(pair)}이다.`,
          "가로와 세로를 한 변씩 묶는 방법을 보였다.",
          "마주 보는 변을 서로 같은 색으로 칠하여 두 짝을 표시한다.",
          "네 변을 모두 같은 길이라 보고 똑같이 나눈다.",
        ),
        mark(
          `긴 가로에서 차 ${cm(more)}를 덜면 세로와 같은 길이 두 개가 남는다. 그 길이의 합은 ${diff(pair, more)}이므로 세로는 그 반인 ${cm(h)}이다.`,
          "두 변을 같은 길이로 맞추어야 함을 보였다.",
          "세로의 두 배에 차만큼 더해 가로와 세로의 합이 되는지 확인한다.",
          "길이 차를 두 변에서 모두 뺀다.",
        ),
        mark(
          `가로는 세로보다 ${cm(more)} 더 길어 ${sum(h, more)}인 ${cm(w)}이다. 정해진 합과 차로 세로가 한 가지로 정해지고 그에 따라 가로도 한 가지이다.`,
          "세로에서 가로를 구하는 방법을 맞게 세웠다.",
          "후보가 다른 길이면 같은 합과 차를 동시에 가질 수 없음을 확인한다.",
          "세로에서 차를 빼어 가로를 구한다.",
        ),
        `따라서 ${answer}이다.`,
      );
    },
    check([total, more]) {
      const [w, h] = only(
        range(1, total / 2).flatMap((w) =>
          range(1, w - 1)
            .filter((h) => w - h === more && w + h + w + h === total)
            .map((h) => [w, h]),
        ),
      );
      return [dimensions(w, h), cm(total / 2), cm(h), cm(w)];
    },
  }),
  family({
    key: "frames-with-shared-center-strip",
    lesson: 4,
    difficulty: high,
    title: "가운데 판을 공유하는 두 직사각형의 기록",
    insight:
      "서로 다른 두 기록에서 같은 세로 길이와 가운데 가로 길이의 중복을 구분하고, 세 판의 길이를 동시에 복원한다.",
    prerequisites: [prior.right, prior.sum, prior.difference],
    prompt:
      "세로가 모두 $@\\,\\mathrm{cm}$인 직사각형 판 세 장을 왼쪽, 가운데, 오른쪽 순서로 한 줄에 붙였다. 만나는 세로변을 끝과 끝까지 빈틈없이 맞댔다. 왼쪽과 가운데를 합친 직사각형의 네 변 길이 합은 $@\\,\\mathrm{cm}$이고, 가운데와 오른쪽을 합친 직사각형의 네 변 길이 합은 $@\\,\\mathrm{cm}$이다. 세 장을 모두 모은 모양의 가로 길이는 $@\\,\\mathrm{cm}$이다. 왼쪽, 가운데, 오른쪽 판의 가로 길이를 각각 구하고 그 까닭을 설명하시오.",
    editions: [
      [4, 26, 30, 15],
      [5, 34, 38, 17],
      [3, 28, 32, 18],
      [6, 38, 44, 18],
    ],
    explain([h, rimL, rimR, total]) {
      const leftGroup = rimL / 2 - h,
        rightGroup = rimR / 2 - h;
      const center = leftGroup + rightGroup - total,
        left = leftGroup - center,
        right = rightGroup - center;
      const print = (x: number, y: number, z: number) =>
        `왼쪽 ${cm(x)}, 가운데 ${cm(y)}, 오른쪽 ${cm(z)}`;
      const answer = print(left, center, right);
      return explain(
        answer,
        "세로변 전체를 맞대어 판을 붙이면 위아래는 곧게 이어지고 바깥의 네 각은 직각으로 남는다. 따라서 어느 두 이웃 판을 붙여도 세로가 그대로인 직사각형이다.",
        mark(
          `직사각형의 네 변 합은 가로와 세로의 합을 두 번 더한 길이이다. 왼쪽 두 장은 합의 반 ${cm(rimL / 2)}에서 세로 ${cm(h)}를 빼어 가로 ${cm(leftGroup)}이다. 오른쪽 두 장도 ${diff(rimR / 2, h)}로 가로 ${cm(rightGroup)}이다.`,
          "두 직사각형 중 하나의 가로를 구했다.",
          "네 변의 합에서 세로 두 변을 먼저 빼고 남은 가로 두 변을 반으로 나눈다.",
          "맞댄 안쪽 세로변을 바깥 네 변 합에 더한다.",
        ),
        mark(
          `두 가로를 더한 길이 ${sum(leftGroup, rightGroup)}에는 세 판이 한 번씩 들어가고 가운데 판만 한 번 더 들어간다. 전체 가로를 빼면 ${diff(leftGroup + rightGroup, total)}이므로 가운데는 ${cm(center)}이다.`,
          "가운데 가로가 두 번 들어갔음을 밝혔다.",
          "왼쪽과 오른쪽 기록의 공통 부분을 그려 한 번만 남기도록 지운다.",
          "두 기록을 더한 값이 전체 가로라고 본다.",
        ),
        mark(
          `왼쪽 두 장에서 가운데를 빼면 ${diff(leftGroup, center)}, 오른쪽 두 장에서도 가운데를 빼면 ${diff(rightGroup, center)}이다. 따라서 왼쪽은 ${cm(left)}, 오른쪽은 ${cm(right)}이다.`,
          "가운데를 이용해 양끝 길이 중 하나를 구했다.",
          "전체 가로에서 오른쪽의 두 장 또는 왼쪽의 두 장을 통째로 뺀다.",
          "가운데를 한쪽에서만 빼고 나머지를 두 장 길이로 둔다.",
        ),
        `따라서 ${answer}이며 두 기록과 전체 가로를 모두 만족한다.`,
      );
    },
    check([h, rimL, rimR, total]) {
      const [x, y, z] = only(
        range(1, total - 2)
          .flatMap((x) =>
            range(1, total - x - 1).map((y) => [x, y, total - x - y]),
          )
          .filter(
            ([x, y, z]) => 2 * (x + y + h) === rimL && 2 * (y + z + h) === rimR,
          ),
      );
      return [
        `왼쪽 ${cm(x)}, 가운데 ${cm(y)}, 오른쪽 ${cm(z)}`,
        [cm(x + y), cm(y + z)],
        cm(y),
        [cm(x), cm(z)],
      ];
    },
  }),
  family({
    key: "nested-rim-largest-inner-height",
    lesson: 4,
    difficulty: high,
    title: "두 가장자리 조건에 맞추는 안쪽 창틀",
    insight:
      "가장자리 폭을 두 곳씩 늘릴 때 줄어드는 세로 후보를 순서대로 세우고, 네 변 합과 가로·세로의 차를 동시에 맞춘다.",
    prerequisites: [prior.right, prior.sum, prior.difference],
    prompt:
      "가로 $@\\,\\mathrm{cm}$, 세로 $@\\,\\mathrm{cm}$인 직사각형 판에 변이 서로 나란한 직사각형 창 하나를 낸다. 좌우 가장자리의 폭은 서로 같고 적어도 $@\\,\\mathrm{cm}$씩이며, 위아래 가장자리의 폭도 서로 같고 적어도 $@\\,\\mathrm{cm}$씩이다. 가장자리 폭은 모두 센티미터로 나타내면 자연수이고, 창의 네 변 길이 합은 $@\\,\\mathrm{cm}$이며 가로는 세로보다 적어도 $@\\,\\mathrm{cm}$ 길어야 한다. 창의 세로를 가장 크게 할 때 창의 가로와 세로 및 왼쪽과 위의 폭을 각각 구하시오.",
    editions: [
      [12, 10, 1, 1, 28, 1],
      [15, 12, 2, 2, 26, 2],
      [16, 11, 2, 1, 38, 3],
      [17, 14, 3, 2, 34, 3],
    ],
    explain([plateW, plateH, minX, minY, rim, gap]) {
      const sumSides = rim / 2;
      const maxW = plateW - 2 * minX,
        maxH = plateH - 2 * minY;
      const candidates = range(minY, Math.floor((plateH - 1) / 2)).map((y) => {
        const h = plateH - 2 * y;
        return [sumSides - h, h];
      });
      const first = candidates.findIndex(
        ([w, h]) =>
          w <= maxW && w > 0 && w - h >= gap && (plateW - w) % 2 === 0,
      );
      const [w, h] = candidates[first];
      const inspected = candidates
        .slice(0, first + 1)
        .map(([width, height]) => `가로 ${cm(width)}, 세로 ${cm(height)}`)
        .join(", ");
      const x = (plateW - w) / 2,
        y = (plateH - h) / 2;
      const answer = `${dimensions(w, h)}, 왼쪽 ${cm(x)}, 위 ${cm(y)}`;
      return explain(
        answer,
        "안쪽 창은 직사각형이므로 가로와 세로가 각각 두 번씩 네 변 길이 합에 들어간다.",
        mark(
          `가로와 세로의 합은 네 변 길이 합 ${cm(rim)}의 반인 ${cm(sumSides)}이다. 양쪽 가장자리 중 가장 작은 폭을 두 번씩 빼면 창의 가로는 ${cm(maxW)}, 세로는 ${cm(maxH)}를 각각 넘지 못한다.`,
          "창의 가로 또는 세로의 최댓값을 두 가장자리에서 구했다.",
          "판의 길이에서 최소 가장자리 폭을 왼쪽과 오른쪽 또는 위와 아래로 하나씩 뺀다.",
          "가장자리 최소 폭을 한 번만 뺀다.",
        ),
        mark(
          `위아래 폭을 각각 ${cm(1)}씩 늘리면 창의 세로는 한 번에 ${cm(2)}씩 줄어든다. 세로가 큰 것부터 놓고 각각 가로와 세로의 합 ${cm(sumSides)}에서 세로를 빼어 가로를 구하면 ${inspected} 순서이다. 앞선 짝은 모두 가로가 세로보다 ${cm(gap)} 이상 길지 않다. 마지막 짝은 가로와 세로의 차가 ${cm(w - h)}여서 처음으로 길이 차를 만족한다.`,
          "세로를 한계에 놓고 그때의 가로를 구했다.",
          "세로 후보를 높이 순으로 확인하며 정해진 가로를 대조한다.",
          "가로와 세로를 모두 각자의 최대 길이로 정한다.",
        ),
        mark(
          `창의 가로는 ${cm(w)}, 세로는 ${cm(h)}이다. 판에서 창의 가로를 빼고 반으로 나누면 왼쪽 폭 ${cm(x)}이며, 세로에서 같은 방법을 쓰면 위쪽 폭 ${cm(y)}이다. 두 폭이 각각 최소 폭을 만족한다.`,
          "정해진 창에서 가장자리 폭 하나를 구했다.",
          "각 폭을 두 번 더하면 판에서 창을 뺀 길이인지 확인한다.",
          "좌우의 폭을 합한 길이를 왼쪽 한쪽 폭으로 답한다.",
        ),
        `더 긴 세로는 모두 길이 차 조건에서 제외되었으므로 ${answer}가 답이다.`,
      );
    },
    check([plateW, plateH, minX, minY, rim, gap]) {
      const options = range(minX, plateW)
        .flatMap((x) =>
          range(minY, plateH).map((y) => ({
            x,
            y,
            w: plateW - x - x,
            h: plateH - y - y,
          })),
        )
        .filter(
          ({ w, h }) => w > 0 && h > 0 && 2 * (w + h) === rim && w - h >= gap,
        );
      const top = Math.max(...options.map(({ h }) => h));
      const { w, h, x, y } = only(options.filter(({ h }) => h === top));
      return [
        `${dimensions(w, h)}, 왼쪽 ${cm(x)}, 위 ${cm(y)}`,
        cm(rim / 2),
        cm(w),
        [cm(x), cm(y)],
      ];
    },
  }),
];
