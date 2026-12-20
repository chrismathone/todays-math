import {
  cm,
  circumference,
  cylinderHeight,
  diameter,
  diskArea,
  factorPairs,
  forLesson,
  inverseCircumference,
  m,
  mark,
  numbers,
  proof,
  range,
  rectangleArea,
  rectanglePerimeter,
  requireCondition,
  response,
  square,
  tex,
} from "./shared";

const family = forLesson(2);
const sizes = (pairs: readonly (readonly number[])[]) =>
  pairs.map(([d, h]) => `(${cm(d)}, ${cm(h)})`).join(", ");
const pi = " 계산에서는 원주율을 $3$으로 사용하시오.";

export const nets = [
  family({
    key: "seam-and-rims",
    difficulty: "심화하",
    title: "이은 선과 두 테두리에 두를 띠",
    insight:
      "전개도의 두 세로변이 한 이음선으로 포개지고 원주 길이의 가로변은 서로 다른 테두리로 남는 것을 구별한다.",
    prerequisites: [diameter, circumference, cylinderHeight],
    prompt:
      "밑면 반지름이 $@$ cm, 높이가 $@$ cm인 원기둥의 전개도를 말아 접는다. 완성한 모형의 두 밑면 테두리와 옆면을 맞붙인 이음선에 폭이 아주 좁은 띠를 각각 한 줄씩 붙인다. 띠가 서로 만나는 점은 길이에 영향을 주지 않는다. 필요한 띠의 총길이를 전개도의 변을 근거로 설명하시오." +
      pi,
    editions: [
      [3, 8],
      [4, 9],
      [5, 11],
      [6, 13],
    ],
    explain([r, h]) {
      const d = 2 * r,
        c = d * 3,
        total = 2 * c + h;
      return response(
        cm(total),
        mark(
          `밑면의 지름은 ${cm(d)}이므로 원 한 바퀴의 길이는 ${cm(tex`${d}\times3=${c}`)}이다. 전개도의 옆면을 이루는 직사각형의 가로변이 이 길이와 같다.`,
          "밑면의 지름을 구한다.",
          "지름 대신 반지름 두 개에 해당하는 길이를 원주율에 곱한다.",
          "반지름에만 원주율을 곱한다.",
        ),
        mark(
          `두 가로변은 위와 아래에서 서로 다른 밑면과 맞닿는다. 따라서 두 테두리에 붙이는 띠의 길이를 합하면 ${cm(tex`${c}\times2=${2 * c}`)}이다.`,
          "위나 아래 한 테두리의 길이를 구한다.",
          "전개도로 돌아가 서로 반대인 가로변 두 개를 표시한다.",
          "위아래 테두리를 같은 테두리로 센다.",
        ),
        mark(
          `세로변 둘은 모형을 말면 같은 곳에서 만나므로 이음선이 하나 생긴다. 이 선의 길이는 원기둥의 높이 ${cm(h)}이므로 필요한 띠는 모두 ${cm(`${2 * c}+${h}=${total}`)}이다.`,
          "두 세로변이 이음선 하나가 됨을 설명한다.",
          "전개도 직사각형의 둘레에서 세로변 한 개의 길이를 뺀다.",
          "이음선 길이를 두 번 더한다.",
        ),
      );
    },
    check([r, h]) {
      return proof(cm(6 * r + 6 * r + h), `=${6 * r}`, `=${12 * r}`, [
        cm(h),
        `=${12 * r + h}`,
      ]);
    },
  }),
  family({
    key: "square-sleeve-offcut",
    difficulty: "심화하",
    title: "정사각형 종이에서 남는 직사각형",
    insight:
      "정사각형 종이의 둘레에서 한 변을 얻고, 한 변을 높이로 써서 남은 띠의 너비를 원주와 비교한다.",
    prerequisites: [circumference, rectanglePerimeter, cylinderHeight],
    prompt:
      "정사각형 종이의 둘레가 $@$ cm이다. 정사각형의 한 변 전체를 원기둥의 높이 방향으로 써서, 지름이 $@$ cm인 밑면에 꼭 맞는 옆면 직사각형을 종이의 한 모서리에 맞춰 잘라 낸다. 접착 여분은 두지 않는다. 만들 원기둥의 높이와 남은 직사각형 종이의 짧은 변의 길이를 풀이와 함께 쓰시오." +
      pi,
    editions: [
      [92, 6],
      [112, 7],
      [132, 8],
      [148, 9],
    ],
    explain([p, d]) {
      const s = p / 4,
        w = 3 * d;
      return response(
        `원기둥의 높이 ${cm(s)}, 남은 짧은 변 ${cm(s - w)}`,
        mark(
          `정사각형의 둘레는 같은 길이의 변 네 개의 합이다. 한 변은 ${cm(tex`${p}\div4=${s}`)}이므로 이 길이를 그대로 높이로 쓴다.`,
          "정사각형의 둘레가 같은 네 변의 합임을 사용한다.",
          "같은 길이를 네 번 더해 둘레가 되는 수를 찾는다.",
          "종이의 둘레를 그대로 높이로 쓴다.",
        ),
        mark(
          `옆면 직사각형의 다른 변은 밑면과 한 바퀴 맞닿아야 한다. 따라서 그 길이는 밑면의 원주 ${cm(tex`${d}\times3=${w}`)}이다.`,
          "직사각형의 다른 변과 원주가 같아야 함을 설명한다.",
          "밑면 둘레를 곧게 편 길이로 생각한다.",
          "다른 변을 밑면의 지름만큼 자른다.",
        ),
        mark(
          `한 변 전체를 높이 방향으로 썼으므로 남은 종이의 한 변도 ${cm(s)}이다. 이에 수직인 변은 종이의 한 변에서 원주만큼을 뺀 ${cm(`${s}-${w}=${s - w}`)}이다. 이 값이 ${cm(s)}보다 작아 남은 직사각형의 짧은 변이다.`,
          "남은 부분의 너비를 구한다.",
          "남은 직사각형의 두 변을 모두 구해 비교한다.",
          "남은 종이의 세로 길이만 짧은 변이라고 쓴다.",
        ),
      );
    },
    check([p, d]) {
      const s = p / 4;
      requireCondition(Number.isInteger(s) && p > 12 * d);
      return proof(
        `원기둥의 높이 ${cm(s)}, 남은 짧은 변 ${cm((p - 12 * d) / 4)}`,
        `=${s}`,
        `=${3 * d}`,
        `=${s - 3 * d}`,
      );
    },
  }),
  family({
    key: "paired-panel-areas",
    difficulty: "심화중",
    title: "두 인쇄 패널에서 찾는 뚜껑의 지름",
    insight:
      "같은 높이의 두 패널이 차지하는 넓이에서 각 가로를 되찾아 하나의 원주를 만들고, 이음 간격도 비교한다.",
    prerequisites: [cylinderHeight, rectangleArea, inverseCircumference],
    prompt:
      "높이가 $@$ cm인 원기둥 하나의 옆면을 두 색으로 만들었다. 가 부분의 넓이는 $@$ 제곱센티미터, 나 부분의 넓이는 $@$ 제곱센티미터이다. 옆면을 펼치면 가와 나는 세로가 원기둥의 높이인 직사각형 두 개이며, 세로변끼리 빈틈이나 겹침 없이 이어진다. 필요한 두 밑면의 지름과, 밑면 테두리에서 두 이음점 사이를 따라 생긴 두 길이 중 짧은 길이를 구하시오." +
      pi,
    editions: [
      [5, 45, 75],
      [6, 96, 48],
      [7, 105, 147],
      [8, 160, 80],
    ],
    explain([h, a, b]) {
      const x = a / h,
        y = b / h,
        w = x + y;
      return response(
        `밑면 지름 ${cm(w / 3)}, 짧은 길이 ${cm(Math.min(x, y))}`,
        mark(
          `두 패널 모두 세로는 원기둥의 높이 ${cm(h)}이다. 각 넓이를 세로로 나누면 가의 가로는 ${cm(tex`${a}\div${h}=${x}`)}, 나의 가로는 ${cm(tex`${b}\div${h}=${y}`)}이다.`,
          "한 패널의 가로를 넓이와 높이로 구한다.",
          "두 직사각형을 같은 높이의 단위 너비 줄로 바꾸어 셈한다.",
          "두 패널의 넓이를 가로 길이인 것처럼 사용한다.",
        ),
        mark(
          `펼친 옆면에서 두 가로 길이를 합한 ${cm(`${x}+${y}=${w}`)}가 밑면 한 바퀴의 길이이다. 지름은 ${cm(tex`${w}\div3=${w / 3}`)}이고 원기둥의 두 밑면에 같은 지름을 적용한다.`,
          "가로의 합이 밑면 원주임을 밝힌다.",
          "두 넓이의 합을 먼저 높이로 나누어 원주를 찾는다.",
          "패널 하나의 가로만으로 지름을 구한다.",
        ),
        mark(
          `두 세로 이음선은 각각 밑면 테두리와 한 점에서 만난다. 그 두 점 사이에서 가를 따르는 길이는 ${cm(x)}, 나를 따르는 길이는 ${cm(y)}이므로 짧은 쪽은 ${cm(Math.min(x, y))}이다.`,
          "이음점 사이의 한 길이를 패널의 가로와 연결한다.",
          "두 색의 테두리를 한 바퀴 따라가며 바뀌는 점을 잡는다.",
          "두 이음점 사이의 직선거리를 구하라고 읽는다.",
        ),
      );
    },
    check([h, a, b]) {
      const d = (a + b) / (3 * h),
        shorter = Math.min(a, b) / h;
      requireCondition(Number.isInteger(d) && Math.abs(a - b) > 0);
      return proof(
        `밑면 지름 ${cm(d)}, 짧은 길이 ${cm(shorter)}`,
        [`=${a / h}`, `=${b / h}`],
        `=${d}`,
        cm(shorter),
      );
    },
  }),
  family({
    key: "two-disk-offcuts",
    difficulty: "심화중",
    title: "전개도를 오리고 남는 종이의 넓이",
    insight:
      "전개도의 옆면 줄과 밑면용 정사각형 두 장을 구분해, 원을 오린 뒤 생기는 네 귀퉁이의 넓이도 나머지로 더한다.",
    prerequisites: [circumference, diskArea, rectangleArea, cylinderHeight],
    prompt:
      "밑면 지름이 $@$ cm, 높이가 $@$ cm인 원기둥의 전개도에 쓸 조각을 자른다. 큰 직사각형 종이의 가로는 펼친 옆면의 가로와 같고, 세로는 원기둥의 높이보다 $@$ cm 길다. 옆면을 먼저 잘라 낸 뒤 남은 가로 띠의 한쪽 끝부터 밑면을 내접시킬 정사각형을 두 장 나란히 잘라 각각 원으로 오린다. 접착 여분과 자르는 데 드는 폭은 무시한다. 전개도에 쓰지 않는 종이의 전체 넓이를 구하시오." +
      pi,
    editions: [
      [6, 7, 8],
      [8, 9, 11],
      [10, 8, 12],
      [12, 11, 15],
    ],
    explain([d, h, t]) {
      const w = 3 * d,
        r = d / 2,
        left = w * t - 2 * d * d,
        corners = d * d - 3 * r * r;
      return response(
        square(left + 2 * corners),
        mark(
          `옆면 직사각형의 가로는 밑면의 원주 ${cm(tex`${d}\times3=${w}`)}이고 세로는 원기둥의 높이 ${cm(h)}이다. 옆면을 잘라 내고 남은 띠는 가로 ${cm(w)}, 세로 ${cm(t)}이다.`,
          "옆면 직사각형의 한 변을 구한다.",
          "필요한 옆면을 종이에서 높이만큼 먼저 떼어 낸다.",
          "띠의 가로를 밑면 지름으로 잡는다.",
        ),
        mark(
          `두 정사각형은 원의 지름을 한 변으로 삼으므로 나란히 놓으면 가로 ${cm(2 * d)}를 차지한다. ${cm(w)} 안에 이 길이가 들어가고 띠의 세로 ${cm(t)}도 지름보다 길다. 정사각형 밖에 남는 넓이는 띠의 넓이에서 두 정사각형을 뺀 ${square(tex`${w}\times${t}-2\times${d}\times${d}=${left}`)}이다.`,
          "한 정사각형의 변이 지름이라는 것을 설명한다.",
          "두 장을 자른 빈 모양을 작은 직사각형들로 나누어 구한다.",
          "정사각형 두 장을 뜨면 띠 전체가 없어진다고 본다.",
        ),
        mark(
          `원 하나의 반지름은 ${cm(r)}이므로 넓이는 ${square(tex`${r}\times${r}\times3=${3 * r * r}`)}이다. 정사각형 한 장에서 원을 오린 뒤 ${square(corners)}가 남고 그것이 두 장에서 생긴다. 따라서 전체 나머지는 ${square(tex`${left}+2\times${corners}=${left + 2 * corners}`)}이다.`,
          "밑면 한 장의 넓이를 구한다.",
          "띠의 넓이에서 밑면 두 원의 넓이를 바로 뺀다.",
          "정사각형 안에서 원을 오린 자투리를 빼먹는다.",
        ),
      );
    },
    check([d, h, t]) {
      const c = 3 * d,
        disk = (3 * d * d) / 4,
        unused = c * (h + t) - c * h - 2 * disk;
      requireCondition(t > d && 2 * d < c);
      return proof(square(unused), [cm(c), cm(t)], `=${c * t - 2 * d * d}`, [
        `=${disk}`,
        `=${unused}`,
      ]);
    },
  }),
  family({
    key: "bounded-net-pairs",
    difficulty: "심화상",
    title: "같은 넓이의 옆면으로 만들 수 있는 모형",
    insight:
      "가로가 지름의 세 배인 조건으로 넓이를 약수 짝으로 바꾸고, 지름과 높이에 걸린 독립 범위를 적용한다.",
    prerequisites: [circumference, rectangleArea, factorPairs, cylinderHeight],
    prompt:
      "원기둥 모형의 펼친 옆면 넓이는 $@$ 제곱센티미터이다. 밑면 지름과 높이는 모두 자연수 센티미터이다. 보관함 때문에 지름은 $@$ cm 이상 $@$ cm 이하이고, 높이는 $@$ cm보다 커야 한다. 접착 여분을 두지 않고 옆면 전체를 사용한다. 가능한 (밑면 지름, 높이)의 짝을 지름이 작은 순서대로 모두 구하시오." +
      pi,
    editions: [
      [216, 4, 10, 8],
      [360, 5, 13, 10],
      [504, 6, 15, 13],
      [648, 7, 19, 14],
    ],
    explain([area, min, max, threshold]) {
      const product = area / 3;
      const candidates = range(min, max)
        .filter((d) => product % d === 0)
        .map((d) => [d, product / d]);
      const valid = candidates.filter(([, h]) => h > threshold);
      return response(
        sizes(valid),
        mark(
          `펼친 옆면에서 가로는 밑면 원주이므로 지름의 ${m(3)}배이고, 세로는 높이이다. 지름과 높이를 곱한 값의 ${m(3)}배가 옆면 넓이이므로 두 길이의 곱은 ${m(tex`${area}\div3=${product}`)}이다.`,
          "옆면이 직사각형이고 어느 변이 원주인지 밝힌다.",
          "가로를 지름의 세 배로 표시하고 세로와 곱한다.",
          "옆면 직사각형의 가로에 밑면 지름을 바로 넣는다.",
        ),
        mark(
          `지름은 ${cm(min)}부터 ${cm(max)}까지인 수 중 ${m(product)}를 나누어떨어지게 하는 약수여야 한다. 각 약수로 곱을 나눈 몫을 높이로 짝지으면 ${sizes(candidates)}이다.`,
          "범위 안에서 약수를 하나 찾고 그에 맞는 높이를 구한다.",
          "범위 안의 자연수 각각으로 곱을 나누어 나머지가 없는 것만 남긴다.",
          "곱이 같더라도 지름 범위 밖에 있는 짝을 포함한다.",
        ),
        mark(
          `높이가 ${cm(threshold)}와 같거나 그보다 작으면 제외한다. 따라서 주어진 넓이와 두 길이의 제한을 모두 만족하는 짝은 ${sizes(valid)}이다.`,
          "높이 조건으로 적어도 한 후보를 정확히 제외한다.",
          "높이 조건을 먼저 만족하는 약수를 적고 지름 범위와 비교한다.",
          "높이가 경계와 같은 모형도 받아들인다.",
        ),
      );
    },
    check([a, min, max, t]) {
      const candidates = range(min, max).flatMap((d) =>
        range(t + 1, a)
          .filter((h) => 3 * d * h === a)
          .map((h) => [d, h]),
      );
      requireCondition(candidates.length >= 2);
      return proof(
        sizes(candidates),
        `=${a / 3}$`,
        [cm(min), cm(max)],
        sizes(candidates),
      );
    },
  }),
  family({
    key: "sheet-layout-bound",
    difficulty: "심화상",
    title: "밑면 두 장의 배치에 따른 최소 종이",
    insight:
      "옆면 직사각형의 회전과 밑면 두 장의 배열을 함께 고려해 허용된 네 배치의 외곽 크기를 비교한다.",
    prerequisites: [circumference, rectangleArea, cylinderHeight],
    prompt:
      "밑면 지름이 $@$ cm이고 높이가 $@$ cm인 원기둥 전개도의 조각을 직사각형 종이 한 장에서 자른다. 옆면 직사각형을 종이의 왼쪽 아래에 놓되 종이의 변과 나란히 놓거나 $90$도 돌려 놓을 수 있다. 밑면 두 원은 각 원에 꼭 맞는 정사각형 칸에 하나씩 넣는다. 두 칸은 옆면 직사각형 바로 위에 왼쪽을 맞춰 나란히 놓거나, 바로 오른쪽에 아래를 맞춰 위아래로 놓는다. 이 네 배치만 허용하고 간격은 두지 않는다. 넓이가 가장 작은 종이의 (가로, 세로)를 모두 구하시오." +
      pi,
    editions: [
      [6, 7],
      [8, 15],
      [10, 13],
      [12, 20],
    ],
    explain([d, h]) {
      const c = 3 * d;
      const boxes = [
        [Math.max(c, 2 * d), h + d],
        [c + d, Math.max(h, 2 * d)],
        [Math.max(h, 2 * d), c + d],
        [h + d, Math.max(c, 2 * d)],
      ];
      const areas = boxes.map(([w, l]) => w * l),
        best = Math.min(...areas);
      const result = boxes
        .filter((_, i) => areas[i] === best)
        .sort(([w], [v]) => w - v);
      return response(
        sizes(result),
        mark(
          `옆면 직사각형의 두 변은 한 바퀴를 감싸는 길이 ${cm(c)}와 높이 ${cm(h)}이다. 밑면을 잘라 낼 칸은 한 변이 지름 ${cm(d)}인 정사각형이다. 두 칸을 한 줄로 놓은 방향에는 ${cm(2 * d)}가 필요하다.`,
          "옆면의 두 변 또는 정사각형 칸의 변을 구한다.",
          "전개도에 쓰는 직사각형과 밑면 두 장의 외곽을 구분해 그린다.",
          "정사각형 칸을 밑면 반지름 크기로 잡는다.",
        ),
        mark(
          `두 칸을 위에 놓으면 종이 가로는 옆면의 가로와 ${cm(2 * d)} 중 긴 값이고, 세로는 옆면의 세로에 ${cm(d)}를 더한 값이다. 오른쪽에 놓으면 가로에는 ${cm(d)}를 더하고 세로는 옆면의 세로와 ${cm(2 * d)} 중 긴 값으로 정한다. 두 방향의 옆면 모두에 적용하면 가능한 종이 크기는 ${sizes(boxes)}이다.`,
          "위쪽 배치와 오른쪽 배치 중 하나의 종이 크기를 구한다.",
          "칸이 옆면보다 넘치는 방향을 찾아 필요한 폭을 표시한다.",
          "두 칸이 옆면보다 더 넓은 경우에 넘치는 폭을 무시한다.",
        ),
        mark(
          `각 배치에 맞는 가장 작은 종이의 넓이는 같은 순서로 ${numbers(areas)} 제곱센티미터이다. 네 배치를 모두 비교하면 최소는 ${square(best)}이고 그 넓이가 되는 크기는 ${sizes(result)}이다.`,
          "두 배치 이상의 넓이를 비교한다.",
          "서로 돌려서 같아지는 배치를 짝지어 두 넓이만 비교한다.",
          "한 방향에서 잘 맞는 배치만 살핀다.",
        ),
      );
    },
    check([d, h]) {
      const layouts = range(0, 1)
        .flatMap((turn) => {
          const [w, t] = turn ? [h, 3 * d] : [3 * d, h];
          return [
            [
              [0, 0, w, t],
              [0, t, d, d],
              [d, t, d, d],
            ],
            [
              [0, 0, w, t],
              [w, 0, d, d],
              [w, d, d, d],
            ],
          ];
        })
        .map((pieces) => {
          const w = Math.max(...pieces.map(([x, , a]) => x + a)),
            h = Math.max(...pieces.map(([, y, , b]) => y + b));
          return { w, h, area: w * h };
        });
      const best = Math.min(...layouts.map((x) => x.area));
      const pairs = layouts
        .filter((x) => x.area === best)
        .map(({ w, h }) => [w, h])
        .sort(([a], [b]) => a - b);
      return proof(
        sizes(pairs),
        [cm(3 * d), cm(d)],
        sizes(layouts.map(({ w, h }) => [w, h])),
        [square(best), sizes(pairs)],
      );
    },
  }),
];
