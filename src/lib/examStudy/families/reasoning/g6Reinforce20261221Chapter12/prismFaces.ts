import {
  chapter12Family,
  mark,
  markMethods,
  proof,
  cm,
  square,
  integer as num,
  equalityResult as result,
  lengths,
  range,
  solid,
  cuboid,
  sum,
} from "./shared";

const protectedFace = chapter12Family({
  key: "protected-panel",
  lesson: 1,
  difficulty: "심화하",
  title: "덮개를 씌우지 않은 옆면의 넓이",
  prerequisites: ["e4-2-6-2-c1", "e5-1-6-2-c2"],
  insight:
    "밑면과 옆면을 구별하고, 정다각형의 둘레를 이루는 변에 같은 직사각형이 하나씩 대응함을 이용한다.",
  prompt:
    "그림과 같이 밑면이 정$@$각형인 각기둥이 있다. 그림의 점 $\\mathrm{A}$가 있는 밑면에서 한 변의 길이는 $@\\,\\mathrm{cm}$이다. 두 밑면과 옆면 한 장만 남기고 나머지 옆면을 종이로 덮는 데 $@\\,\\mathrm{cm}^2$가 들었다. 겹치거나 남은 종이는 없다. 덮지 않은 옆면의 넓이와 그 옆면에서 밑면의 변과 수직인 변의 길이를 구하고 풀이를 쓰시오. 그림은 모서리 길이의 비를 나타내지 않는다.",
  editions: [
    [5, 4, 112],
    [6, 5, 150],
    [7, 3, 144],
    [8, 6, 210],
  ],
  figure: ([n]) => solid("prism", n),
  explain([n, w, area]) {
    const panels = n - 1;
    const one = area / panels;
    const h = one / w;
    const answer = `${square(one)}, ${cm(h)}`;
    return {
      answer,
      ...markMethods(
        "각기둥의 두 밑면은 서로 평행한 정다각형이고, 두 밑면을 잇는 면은 직사각형이다.",
        [
          mark(
            `밑면의 한 변마다 직사각형 옆면이 한 장씩 있으므로 옆면은 ${num(n)}장이다. 그중 한 장만 남겼으므로 종이로 덮은 옆면은 ${num(panels)}장이다.`,
            "밑면의 변 수에서 옆면의 수를 구했다.",
            "정다각형의 변마다 옆면을 한 장씩 대응시켜도 된다.",
            "두 밑면도 종이로 덮은 면에 넣었다.",
          ),
          mark(
            `모든 옆면은 두 밑면 사이를 같은 길이만큼 잇고 밑면을 따라 잰 변도 모두 ${cm(w)}이므로 넓이가 같다. 한 장의 넓이는 ${square(`${area}\\div${panels}=${one}`)}이다.`,
            "덮은 면에 넓이를 똑같이 나누어야 함을 설명했다.",
            "종이로 덮은 옆면을 이어 붙인 직사각형을 같은 너비로 나누어도 된다.",
            "덮지 않은 옆면까지 포함하여 나누었다.",
          ),
          mark(
            `덮지 않은 옆면도 넓이가 ${square(one)}이다. 이 직사각형에서 밑면의 변과 수직인 변의 길이는 ${cm(`${one}\\div${w}=${h}`)}이다.`,
            "직사각형의 넓이를 밑면의 변의 길이로 나누었다.",
            `한 변의 길이가 ${cm(w)}인 직사각형에서 넓이를 만드는 곱을 찾아도 된다.`,
            "넓이에서 밑면의 변 길이를 빼서 다른 변을 구했다.",
          ),
        ],
        `따라서 덮지 않은 옆면의 넓이는 ${square(one)}이고, 묻는 변의 길이는 ${cm(h)}이다.`,
      ),
    };
  },
  check([n, w, area]) {
    const heights = range(1, area).filter(
      (h) =>
        Array.from({ length: n - 1 }, () => w * h).reduce(
          (a, b) => a + b,
          0,
        ) === area,
    );
    const [h] = heights;
    return proof(
      `${square(w * h)}, ${cm(h)}`,
      n - 1,
      result(square(w * h)),
      result(cm(h)),
    );
  },
});

const paintedEnds = chapter12Family({
  key: "painted-ends",
  lesson: 1,
  difficulty: "심화하",
  title: "삼각형 두 밑면에 쓴 색종이",
  prerequisites: ["e5-1-6-2-c2", "e5-1-6-4-c4"],
  insight:
    "옆면 세 장의 넓이를 제거하고 두 합동인 삼각형에 배분해 밑면 삼각형의 높이를 찾는다.",
  prompt:
    "삼각기둥의 두 밑면은 밑변이 $@\\,\\mathrm{cm}$인 합동인 삼각형이다. 직사각형 옆면 세 장의 넓이는 각각 $@\\,\\mathrm{cm}^2$, $@\\,\\mathrm{cm}^2$, $@\\,\\mathrm{cm}^2$이다. 모든 면에 색종이를 빈틈없이 한 겹씩 붙이는 데 $@\\,\\mathrm{cm}^2$가 들었다. 삼각형 밑면 한 장에 쓴 색종이의 넓이와 그 삼각형에서 주어진 밑변에 대한 높이를 구하시오.",
  editions: [
    [6, 24, 32, 40, 144],
    [5, 25, 60, 65, 210],
    [8, 24, 18, 30, 120],
    [12, 48, 36, 60, 252],
  ],
  explain([b, a, c, d, total]) {
    const sides = a + c + d;
    const base = (total - sides) / 2;
    const h = (base * 2) / b;
    const answer = `${square(base)}, ${cm(h)}`;
    return {
      answer,
      ...markMethods(
        "두 삼각형이 밑면이고 나머지 세 직사각형이 옆면이다.",
        [
          mark(
            `직사각형 옆면을 덮은 색종이의 넓이를 합하면 ${square(`${a}+${c}+${d}=${sides}`)}이다.`,
            "세 직사각형이 모두 옆면임을 구별했다.",
            "전체에서 각 직사각형의 넓이를 차례로 빼도 된다.",
            "삼각형을 덮은 색종이를 옆면 넓이의 합에 넣었다.",
          ),
          mark(
            `두 밑면에 쓴 넓이의 합은 ${square(`${total}-${sides}=${2 * base}`)}이다. 두 밑면이 합동이므로 한 밑면의 넓이는 ${square(`${2 * base}\\div2=${base}`)}이다.`,
            "전체에서 옆면 넓이의 합을 뺐다.",
            "합동인 두 삼각형에 같은 넓이의 색종이를 붙인다는 것을 그림으로 나타내도 된다.",
            "두 밑면 넓이의 합을 한 밑면의 넓이로 보았다.",
          ),
          mark(
            `같은 밑변과 높이를 가진 평행사변형의 넓이는 삼각형 넓이의 두 배이다. 따라서 밑변으로 나누면 삼각형의 높이는 ${cm(`${base}\\times2\\div${b}=${h}`)}이다.`,
            "삼각형 넓이의 두 배를 구했다.",
            "삼각형 넓이 공식에 알맞은 높이를 넣어 확인해도 된다.",
            "삼각형 넓이를 두 배 하지 않고 밑변으로 나누었다.",
          ),
        ],
        `따라서 한 밑면에는 ${square(base)}를 썼고, 그 밑변에 대한 삼각형의 높이는 ${cm(h)}이다.`,
      ),
    };
  },
  check([b, ...record]) {
    const [a, c, d, total] = record;
    const [h] = range(1, total).filter(
      (trial) => (b * trial) / 2 + (b * trial) / 2 + a + c + d === total,
    );
    return proof(
      `${square((b * h) / 2)}, ${cm(h)}`,
      result(square(a + c + d)),
      result(square((b * h) / 2)),
      result(cm(h)),
    );
  },
});

const sideJoin = chapter12Family({
  key: "coplanar-panels",
  lesson: 1,
  difficulty: "심화중",
  title: "옆면을 맞댄 두 각기둥의 새 밑면",
  prerequisites: ["e5-1-6-2-c2", "e5-2-5-3-c4"],
  insight:
    "접합면이 없어지는 것과 같은 평면에 붙은 바깥 면들이 한 면을 이루는 것을 구별한다.",
  prompt:
    "가로 $@\\,\\mathrm{cm}$, 세로 $@\\,\\mathrm{cm}$인 직사각형이 두 밑면이고 높이가 $@\\,\\mathrm{cm}$인 각기둥 두 개가 있다. 두 각기둥을 모두 밑면이 바닥에 닿게 놓고, 밑면의 가로 변을 포함하는 옆면끼리 빈틈없이 완전히 맞댄다. 같은 평면에서 만나는 바깥쪽 부분은 한 면으로 센다. 합친 입체가 각기둥인지 판단하고, 새 밑면의 두 변의 길이와 옆면 넓이의 합을 구하시오.",
  editions: [
    [5, 3, 8],
    [7, 4, 6],
    [8, 3, 5],
    [9, 5, 7],
  ],
  explain([w, d, h]) {
    const a = 2 * w * h;
    const b = 4 * d * h;
    const answer = `각기둥, 밑면 ${cm(w)}와 ${cm(2 * d)}, 옆면 넓이의 합 ${square(a + b)}`;
    return {
      answer,
      ...markMethods(
        "두 모형의 밑면은 각각 바닥과 윗쪽에 놓이고, 붙이는 면은 그 사이의 옆면이다.",
        [
          mark(
            `두 밑면 조각은 길이 ${cm(w)}인 변끼리 만나므로 새 밑면의 가로는 ${cm(w)}, 세로는 ${cm(`${d}\\times2=${2 * d}`)}이다.`,
            "붙이는 면이 어느 밑면 변에 닿는지 찾아냈다.",
            "바닥에서 두 직사각형을 그려 공통 가로 변으로 이어 보아도 된다.",
            "붙이는 변의 길이인 가로를 두 배 했다.",
          ),
          mark(
            `위아래의 새 밑면은 서로 평행하고 합동이다. 서로 맞댄 두 옆면은 안쪽에 들어가고, 양끝에서 나란히 붙은 직사각형은 한 장씩이 되므로 새 옆면은 직사각형 ${num(4)}장이다.`,
            "맞댄 두 옆면이 겉에 남지 않음을 설명했다.",
            "합친 입체의 두 평행한 단면을 보고 그 변을 따라 바깥쪽을 한 바퀴 돌아도 된다.",
            "같은 평면에서 이어진 부분을 각각 독립된 면으로 보았다.",
          ),
          mark(
            `마주 보는 두 옆면의 넓이를 각각 짝지으면 ${square(`2\\times${w}\\times${h}=${a}`)}와 ${square(`2\\times${2 * d}\\times${h}=${b}`)}이다. 따라서 옆면 넓이의 합은 ${square(a + b)}이다.`,
            "서로 마주 보는 옆면 한 쌍의 합을 계산했다.",
            "새 밑면의 둘레와 두 밑면 사이의 높이를 곱해도 된다.",
            "보이지 않는 접합면까지 겉의 넓이에 넣었다.",
          ),
        ],
        "합친 입체는 두 새 밑면이 직사각형인 각기둥이다.",
      ),
    };
  },
  check([w, d, h]) {
    const oldSides = sum([w, d, w, d].map((s) => s * h));
    const exposed = oldSides * 2 - 2 * w * h;
    return proof(
      `각기둥, 밑면 ${cm(w)}와 ${cm(2 * d)}, 옆면 넓이의 합 ${square(exposed)}`,
      result(cm(2 * d)),
      4,
      square(exposed),
    );
  },
});

const panelRecords = chapter12Family({
  key: "two-panel-pairs",
  lesson: 1,
  difficulty: "심화중",
  title: "서로 다른 두 옆면 기록의 공통 면",
  prerequisites: ["e5-1-6-2-c2", "e5-1-6-1-c1"],
  insight:
    "한 옆면을 공통으로 포함한 두 합을 분리하고, 옆면을 직사각형으로 보아 밑면 둘레 기록으로 공통 부분을 복원한다.",
  prompt:
    "볼록한 사각형을 밑면으로 하는 각기둥을 눕혀 놓았다. 옆면을 밑면 둘레를 따라 차례로 가, 나, 다, 라라고 한다. 두 밑면의 거리는 $@\\,\\mathrm{cm}$이고, 한 밑면의 둘레는 $@\\,\\mathrm{cm}$이다. 가와 나의 넓이의 합은 $@\\,\\mathrm{cm}^2$, 나와 다의 넓이의 합은 $@\\,\\mathrm{cm}^2$, 라의 넓이는 $@\\,\\mathrm{cm}^2$이다. 나의 넓이와, 가, 나, 다, 라에 차례로 닿는 한 밑면의 네 변의 길이를 구하시오.",
  editions: [
    [4, 20, 36, 44, 20],
    [5, 22, 55, 60, 20],
    [6, 24, 66, 84, 30],
    [7, 27, 84, 105, 42],
  ],
  explain([h, p, ab, bc, d]) {
    const all = p * h,
      abc = all - d,
      b = ab + bc - abc;
    const widths = [ab - b, b, bc - b, d].map((a) => a / h);
    const answer = `${square(b)}, ${lengths(widths)}`;
    return {
      answer,
      ...markMethods(
        "눕혀도 서로 평행하고 합동인 두 사각형이 밑면이고, 직사각형 네 장이 옆면이다.",
        [
          mark(
            `직사각형의 한 변은 두 밑면의 거리와 같다. 다른 변들은 밑면의 네 변이므로 옆면 전체의 넓이는 ${square(`${p}\\times${h}=${all}`)}이다.`,
            "네 직사각형에서 동일한 길이를 찾았다.",
            "옆면을 가로로 한 줄 펴서 큰 직사각형의 넓이를 구해도 된다.",
            "두 밑면의 둘레를 모두 곱셈에 넣었다.",
          ),
          mark(
            `라를 빼면 가, 나, 다의 넓이의 합은 ${square(`${all}-${d}=${abc}`)}이다. 가와 나의 합, 나와 다의 합을 더하면 나만 두 번 셌으므로 나의 넓이는 ${square(`${ab}+${bc}-${abc}=${b}`)}이다.`,
            "가, 나, 다의 넓이의 합을 구했다.",
            "가를 먼저 가, 나, 다의 합에서 나와 다의 합을 빼서 구해도 된다.",
            "두 기록을 더한 값을 가, 나, 다의 넓이의 합으로 보았다.",
          ),
          mark(
            `나를 빼 가와 다를 각각 구한다. 각 옆면의 넓이를 ${cm(h)}로 나누면 가, 나, 다, 라에 닿는 밑면의 변은 차례로 ${lengths(widths)}이다.`,
            "한 옆면에서 밑면 쪽 변의 길이를 바르게 구했다.",
            "넓이 기록을 모두 두 밑면의 거리로 나누어 두 변씩의 길이의 합을 비교해도 된다.",
            "옆면의 넓이를 밑면의 변의 길이로 그대로 썼다.",
          ),
        ],
        `네 변의 합은 ${cm(`${widths.join("+")}=${p}`)}로 주어진 밑면 둘레와 같다.`,
      ),
    };
  },
  check([h, p, ab, bc, d]) {
    const solutions = range(1, p - 3).flatMap((b) => {
      const a = ab / h - b,
        c = bc / h - b,
        last = d / h;
      return a > 0 && c > 0 && sum([a, b, c, last]) === p
        ? [[a, b, c, last]]
        : [];
    });
    const [widths] = solutions;
    return proof(
      `${square(widths[1] * h)}, ${lengths(widths)}`,
      result(square(p * h)),
      result(square(widths[1] * h)),
      lengths(widths),
    );
  },
});

const stripBudget = chapter12Family({
  key: "bounded-side-paper",
  lesson: 1,
  difficulty: "심화상",
  title: "밑면을 넓게 만드는 각기둥의 옆면 띠",
  prerequisites: ["e5-1-6-1-c3", "e5-1-6-2-c2"],
  insight:
    "직사각형 네 옆면의 띠에 들어가는 길이로 밑면의 가로·세로 합을 제한하고, 길이 조건을 만족하는 밑면 중 넓이 최대를 찾는다.",
  prompt:
    "높이가 $@\\,\\mathrm{cm}$인 각기둥을 만든다. 모양이 같은 두 밑면은 가로가 세로보다 긴 직사각형이고 두 길이는 모두 자연수인 cm이다. 옆면 네 장은 직사각형 종이에서 이어진 띠 한 장으로 잘라 낸다. 띠의 높이는 각기둥의 높이와 같고, 띠를 만드는 데 쓸 수 있는 종이의 넓이는 $@\\,\\mathrm{cm}^2$ 이하이다. 풀칠에 필요한 부분은 고려하지 않는다. 밑면의 가로는 $@\\,\\mathrm{cm}$ 이상이어야 한다. 한 밑면의 넓이를 가장 크게 하는 가로와 세로, 그때의 넓이를 구하고 더 큰 넓이가 될 수 없는 이유를 쓰시오.",
  editions: [
    [4, 96, 8],
    [5, 130, 8],
    [6, 168, 9],
    [7, 224, 10],
  ],
  explain([h, paper, min]) {
    const half = paper / h / 2;
    const d = half - min;
    const area = min * d;
    const answer = `${cm(min)}, ${cm(d)}, ${square(area)}`;
    const products = range(min, half - 1).map((w) =>
      num(`${w}\\times${half - w}=${w * (half - w)}`),
    );
    return {
      answer,
      ...markMethods(
        "각기둥의 네 직사각형 옆면을 잇는 띠는 한 밑면의 둘레를 한 바퀴 감는다.",
        [
          mark(
            `띠의 너비는 높이 ${cm(h)}이므로 띠의 길이는 ${cm(`${paper}\\div${h}=${2 * half}`)} 이하이다. 따라서 가로와 세로의 합은 ${cm(half)} 이하이다.`,
            "띠의 길이가 밑면의 둘레와 같음을 설명했다.",
            "띠를 가로가 긴 두 장과 짧은 두 장으로 나누어 넓이 조건을 써도 된다.",
            "밑면 두 장의 넓이까지 종이 띠의 넓이에 더했다.",
          ),
          mark(
            `가로가 ${cm(min)} 이상이다. 가로를 하나 정하면 세로를 ${cm(half)}에서 가로를 뺀 길이까지 늘릴 때 가장 넓다. 그 세로는 처음부터 ${cm(d)} 이하로 가로보다 짧다.`,
            "가로 하나를 정했을 때 가능한 가장 긴 세로를 찾았다.",
            "가로마다 가능한 세로를 표에 모두 적고 가장 큰 세로만 남겨도 된다.",
            "같은 가로에서 가장 작은 세로를 비교했다.",
          ),
          mark(
            `가로를 ${cm(min)}부터 ${cm(half - 1)}까지 바꾸며 가장 긴 세로를 곱하면 ${products.join(", ")}이다. 따라서 가장 큰 넓이는 ${square(area)}이다.`,
            "조건을 만족하는 한 가지의 넓이를 구했다.",
            "가로를 늘리면 이미 짧은 세로에서 같은 길이를 빼게 되어 넓이가 줄어듦을 직사각형 조각으로 보아도 된다.",
            "세로가 한 단위 이상이어야 한다는 조건을 빼거나 가로를 두 가지 이상 비교하지 않았다.",
          ),
        ],
        `따라서 가로는 ${cm(min)}, 세로는 ${cm(d)}이고 옆면 띠를 만드는 데 ${square(paper)}를 써 조건을 만족한다.`,
      ),
    };
  },
  check([h, paper, min]) {
    const possible = range(min, paper / h)
      .flatMap((w) =>
        range(1, w - 1)
          .filter((d) => h * (w + d + w + d) <= paper)
          .map((d) => ({ w, d, area: w * d })),
      )
      .sort((a, b) => b.area - a.area);
    const [{ w, d, area }] = possible;
    return proof(
      `${cm(w)}, ${cm(d)}, ${square(area)}`,
      cm(paper / h / 2),
      cm(d),
      square(area),
    );
  },
});

const turnedBlock = chapter12Family({
  key: "turned-end-faces",
  lesson: 1,
  difficulty: "심화상",
  title: "두 각기둥을 돌려 포갤 때 드러나는 밑면",
  prerequisites: ["e5-2-3-1-c1", "e5-1-6-2-c2"],
  insight:
    "합동인 밑면을 맞대어도 놓인 방향에 따라 접합 부분이 달라짐을 구별하고, 넓이 기록으로 돌린 배치를 복원한다.",
  prompt:
    "그림과 같은 각기둥 두 개가 있다. 점 $\\mathrm{A}$가 있는 면과 그 맞은편 면은 직사각형 밑면이고, 한 밑면의 긴 변은 $@\\,\\mathrm{cm}$이다. 두 모형을 각각 밑면이 수평이 되게 세우고, 아래 모형의 윗밑면 중심과 위 모형의 아랫밑면 중심을 맞추어 포갰다. 밑면의 변 방향은 서로 나란하거나 서로 직각이 되는 두 경우만 생각한다. 포갠 자리에서 두 밑면의 맞닿지 않은 부분의 넓이를 합하니 $@\\,\\mathrm{cm}^2$이다. 한 밑면의 짧은 변이 될 수 있는 자연수 길이를 모두 구하시오. 두 모형을 합친 입체가 이 수평한 두 끝면을 밑면으로 하는 각기둥인지도 설명하시오. 그림의 가로와 세로의 길이 비는 실제와 다를 수 있다.",
  editions: [
    [10, 32],
    [12, 54],
    [14, 80],
    [15, 100],
  ],
  figure: ([w]) => cuboid(w, w / 2, 8),
  explain([w, total]) {
    const half = total / 2;
    const candidates = range(1, Math.floor(w / 2));
    const found = candidates
      .filter((d) => d * (w - d) === half)
      .flatMap((d) => [d, w - d])
      .filter((d, i, a) => a.indexOf(d) === i)
      .sort((a, b) => a - b);
    const answer = `${lengths(found)}, 주어진 두 끝면을 밑면으로 하는 각기둥이 아님`;
    return {
      answer,
      ...markMethods(
        "맞닿는 자리를 위에서 보면 중심이 같은 두 직사각형이 포개진 모양이다.",
        [
          mark(
            `긴 변끼리 평행하게 놓으면 합동인 두 밑면이 완전히 포개져 드러나는 부분의 넓이가 ${square(0)}이다. 주어진 넓이는 ${square(total)}이므로 한 모형을 직각으로 돌린 경우이다.`,
            "긴 변끼리 평행할 때 두 밑면이 완전히 포개짐을 설명했다.",
            "드러난 부분이 있다는 사실에서 두 밑면의 변 방향을 직접 정해도 된다.",
            "밑면이 합동이라는 이유만으로 어느 방향에서나 완전히 포개진다고 보았다.",
          ),
          mark(
            `긴 변의 방향이 서로 직각이면 공통 부분은 한 변이 짧은 변인 정사각형이다. 두 밑면에서 같은 넓이가 드러나므로, 한 밑면에서 드러난 넓이는 ${square(half)}이다. 이 넓이는 짧은 변과, ${cm(w)}에서 짧은 변을 뺀 길이를 곱한 값이다.`,
            "공통 부분이 정사각형임을 설명했다.",
            "한 밑면의 양끝에 남은 두 직사각형을 짧은 변을 따라 합쳐 보아도 된다.",
            "두 밑면에서 드러난 넓이의 합을 한 밑면의 넓이로 썼다.",
          ),
          mark(
            `서로 더해 ${cm(w)}가 되는 두 자연수 길이의 곱을 작은 쪽부터 확인하면 ${candidates.map((d) => num(`${d}\\times${w - d}=${d * (w - d)}`)).join(", ")}이다. 같은 두 길이는 순서를 바꾸어도 곱이 같으므로 짧은 변은 ${lengths(found)}가 가능하다. 어느 경우에도 위아래에 계단 모양의 턱이 생겨 수평한 밑면 둘레를 한 직사각형씩 이어 주는 옆면이 만들어지지 않는다.`,
            "드러나는 넓이가 맞는 짧은 변을 한 가지 찾았다.",
            "짧은 변을 한 가지씩 골라 두 밑면에서 드러나는 넓이를 합해도 된다.",
            "두 자연수의 곱에서 두 길이의 자리를 바꾼 경우를 빠뜨렸다.",
          ),
        ],
        `드러나는 턱은 수평한 겉면이다. 이 수평한 두 끝면을 밑면으로 하는 각기둥이라면 나머지 면은 모두 두 끝면의 둘레를 이어야 하므로 턱이 있을 수 없다.`,
      ),
    };
  },
  check([w, total]) {
    const found = range(1, w - 1).filter((d) => 2 * (w * d - d * d) === total);
    return proof(
      `${lengths(found)}, 주어진 두 끝면을 밑면으로 하는 각기둥이 아님`,
      square(0),
      square(total / 2),
      lengths(found),
    );
  },
});

export const chapter12PrismFaceFamilies = [
  protectedFace,
  paintedEnds,
  sideJoin,
  panelRecords,
  stripBudget,
  turnedBlock,
];
