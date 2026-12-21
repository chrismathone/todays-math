import {
  add,
  cm,
  div,
  family,
  list,
  mark,
  mm,
  mul,
  n,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

const gap = (a: number, b: number) => sub(Math.max(a, b), Math.min(a, b));

export const drawingFamilies = [
  family({
    key: "fit-circle-across-a-strip",
    lesson: 3,
    difficulty: "심화하",
    title: "한쪽 변에 먼저 닿는 컴퍼스 원",
    insight:
      "컴퍼스 침을 옮길 수 없을 때 지름 방향의 양쪽 거리 중 가까운 쪽으로 최대 폭을 정한다.",
    prerequisites: [p.radius, p.sameRadius, p.ruler],
    prompt:
      "긴 직사각형 종이띠를 가로지르는 곧은 줄에 자를 댔다. 줄은 띠의 두 긴 변과 직각으로 만나고, 두 변의 위치는 자의 왼쪽 $@$ 눈금과 오른쪽 $@$ 눈금이다. 자의 한 칸은 $1\\,\\mathrm{cm}$이다. 이 줄의 $@$ 눈금에 컴퍼스 침을 고정한다. 짧은 두 변은 원에 닿지 않을 만큼 멀다. 원이 띠 밖으로 나가면 안 되지만 변에 닿아도 된다. 그릴 수 있는 가장 큰 원의 컴퍼스 폭과 원에 닿는 변을 구하고, 닿지 않는 변에는 이 줄을 따라 얼마가 남는지 구하시오.",
    editions: [
      [3, 17, 9],
      [4, 20, 13],
      [5, 24, 13],
      [7, 29, 19],
    ],
    answer: ([left, right]: readonly number[]) =>
      `컴퍼스 폭은 ${cm(Math.min(left, right))}이다. 원은 ${left < right ? "왼쪽" : "오른쪽"} 변에 닿고, 다른 변까지는 ${cm(Math.abs(left - right))}가 남는다.`,
    explain([a, b, needle]) {
      const left = needle - a;
      const right = b - needle;
      const r = Math.min(left, right);
      return [
        [left, right],
        mark(
          `컴퍼스 침을 고정한 ${n(needle)} 눈금이 원의 중심이다. 왼쪽 변까지는 ${sub(needle, a)}, 오른쪽 변까지는 ${sub(b, needle)}이다. 길이는 센티미터이다.`,
          "침 위치를 중심으로 보고 한쪽 변까지의 거리를 구했다.",
          "눈금 차를 구하는 대신 중심부터 두 방향으로 칸을 세어도 된다.",
          "띠의 양쪽 끝 눈금을 중심에서부터의 거리로 읽었다.",
        ),
        mark(
          `두 긴 변에 직각인 줄에서 원의 왼쪽 끝과 오른쪽 끝은 중심에서 반지름만큼 떨어진다. 컴퍼스를 더 짧은 거리인 ${cm(r)}까지 벌리면 한쪽 끝이 가까운 변에 닿고 다른 쪽 끝은 띠 안에 있다. 더 벌리면 가까운 변을 지나므로 더 큰 원을 그릴 수 없다.`,
          "더 가까운 변까지의 거리를 폭으로 골랐다.",
          "폭이 양쪽 거리 모두를 넘으면 안 된다고 두 조건으로 써도 된다.",
          "더 먼 변까지의 길이를 폭으로 정했다.",
        ),
        mark(
          `원은 ${left < right ? "왼쪽" : "오른쪽"} 변에 닿는다. 다른 쪽에서는 중심에서 변까지의 거리에서 반지름을 빼면 ${sub(Math.max(left, right), r)}으로 ${cm(Math.abs(left - right))}가 남는다.`,
          "닿는 변이나 다른 쪽의 남는 길이를 바르게 구했다.",
          "자에서 원이 만나는 눈금을 구해 나머지 칸을 세어도 된다.",
          "다른 변까지의 거리에서 지름 전체를 뺐다.",
        ),
      ];
    },
    solve([a, b, needle]) {
      const left = needle - a;
      const right = b - needle;
      requireCondition(left > 0 && right > 0 && left !== right);
      const r = Math.max(
        ...range(1, b - a).filter((w) => needle - w >= a && needle + w <= b),
      );
      return [
        [left, right],
        [
          [n(needle), sub(needle, a), sub(b, needle)],
          [cm(r), "반지름"],
          [sub(Math.max(left, right), r)],
        ],
      ];
    },
  }),
  family({
    key: "compass-gauge-with-offsets",
    lesson: 3,
    difficulty: "심화하",
    title: "영에서 시작하지 않는 폭 맞추기 눈금",
    insight:
      "그릴 원의 지름을 반으로 나누어 밀리미터로 바꾼 후 출발 눈금이 다른 폭 후보를 가른다.",
    prerequisites: [p.double, p.ruler, p.convert],
    prompt:
      "지름이 $@\\,\\mathrm{cm}$인 원을 그리려 한다. 컴퍼스 두 끝을 댈 수 있는 자 눈금의 짝은 모두 밀리미터로 읽는다. 가는 $@$와 $@$, 나는 $@$와 $@$, 다는 $@$와 $@$이다. 줄여 읽거나 어림하지 않고 필요한 폭을 만들 수 있는 짝을 찾고 폭이 몇 밀리미터인지 구하시오.",
    editions: [
      [4, 3, 24, 8, 28, 5, 23],
      [6, 11, 41, 5, 34, 9, 41],
      [8, 4, 43, 8, 50, 3, 43],
      [10, 9, 59, 4, 55, 6, 54],
    ],
    answer: ([width, index]: readonly number[]) =>
      `${["가", "나", "다"][index]}의 두 눈금에 컴퍼스 끝을 대면 폭을 ${mm(width)}로 맞출 수 있다.`,
    explain([d, a, b, c, e, f, g]) {
      const lengths = [b - a, e - c, g - f];
      const width = (d / 2) * 10;
      return [
        [width, lengths.indexOf(width)],
        mark(
          `컴퍼스 폭은 반지름에 맞춘다. 지름의 절반인 ${div(d, 2)}센티미터가 필요하다. ${cm(1)}는 ${mm(10)}이므로 폭은 ${mul(d / 2, 10)}으로 ${mm(width)}이다.`,
          "지름을 반으로 나누거나 센티미터를 밀리미터로 바꾸었다.",
          "지름을 먼저 밀리미터로 바꾼 뒤 절반을 구해도 된다.",
          "지름을 그대로 폭으로 정했다.",
        ),
        mark(
          `두 끝 사이의 간격은 뒤 눈금에서 앞 눈금을 빼야 한다. 가의 간격은 ${sub(b, a)}, 나의 간격은 ${sub(e, c)}, 다의 간격은 ${sub(g, f)}이며 단위는 밀리미터이다.`,
          "한 짝의 실제 간격을 바르게 구했다.",
          "각 첫 눈금에서 끝 눈금까지 칸 수를 세어도 된다.",
          "큰 눈금을 그대로 두 끝 사이의 간격으로 읽었다.",
        ),
        mark(
          `세 간격 가운데 ${mm(width)}에 딱 맞는 것은 ${["가", "나", "다"][lengths.indexOf(width)]}뿐이다. 그 짝의 두 눈금에 두 끝을 대고 간격을 유지한 채 침을 원의 중심에 고정하여 돌린다.`,
          "필요한 간격을 가진 짝을 골랐다.",
          "각 짝의 앞 눈금에 필요한 간격을 더해 실제 뒤 눈금과 비교해도 된다.",
          "가장 큰 간격을 골라 폭으로 정했다.",
        ),
      ];
    },
    solve([d, a, b, c, e, f, g]) {
      const width = d * 5;
      const index = only(
        [
          [a, b],
          [c, e],
          [f, g],
        ].flatMap(([left, right], i) => (left + width === right ? [i] : [])),
      );
      return [
        [width, index],
        [
          [mm(width), mul(d / 2, 10)],
          [sub(b, a), sub(e, c), sub(g, f)],
          [mm(width), ["가", "나", "다"][index]],
        ],
      ];
    },
  }),
  family({
    key: "one-opening-at-two-boards",
    lesson: 3,
    difficulty: "심화중",
    title: "같은 폭으로 두 판의 표식 하나씩 지나기",
    insight:
      "각 판에서 중심과 두 표식 사이의 거리 후보를 찾고 공통 간격을 골라 실제 닿는 표식까지 복원한다.",
    prerequisites: [p.radius, p.sameSize, p.ruler],
    prompt:
      "가 판의 한 직선 위에 자를 대고 컴퍼스 침을 꽂을 곳을 $@$ 눈금, 두 표식을 $@$와 $@$ 눈금에 두었다. 나 판에서도 침을 꽂을 곳은 $@$ 눈금, 두 표식은 $@$와 $@$ 눈금이다. 눈금 한 칸은 두 판에서 모두 $1\\,\\mathrm{cm}$이다. 처음 정한 컴퍼스 폭을 바꾸지 않고 판마다 표식 한 개를 지나는 원을 그리려 한다. 컴퍼스 폭과 원이 지나는 표식의 눈금을 판마다 구하시오.",
    editions: [
      [10, 6, 17, 14, 7, 20],
      [12, 7, 20, 15, 11, 20],
      [13, 11, 19, 14, 8, 17],
      [16, 7, 23, 18, 9, 26],
    ],
    answer: ([width, a, b]: readonly number[]) =>
      `폭은 ${cm(width)}이고 가 판에서는 ${n(a)} 눈금, 나 판에서는 ${n(b)} 눈금의 표식을 지난다.`,
    explain([a, x, y, b, u, v]) {
      const aWidths = [Math.abs(a - x), Math.abs(a - y)];
      const bWidths = [Math.abs(b - u), Math.abs(b - v)];
      const w = only(aWidths.filter((n) => bWidths.includes(n)));
      return [
        [w, [x, y][aWidths.indexOf(w)], [u, v][bWidths.indexOf(w)]],
        mark(
          `침 자리가 원의 중심이고 표식까지의 거리가 필요 폭이다. 가 판에서 두 표식까지의 거리는 ${gap(a, x)}, ${gap(a, y)}이다. 따라서 가 판에서 원이 표식을 지나게 하는 폭은 ${cm(aWidths[0])}와 ${cm(aWidths[1])}이다.`,
          "가 판의 거리 후보 중 하나 이상을 구했다.",
          "중심에서 두 표식으로 가는 칸을 각각 세어도 된다.",
          "두 표식 사이의 간격만을 쟀다.",
        ),
        mark(
          `나 판도 침 자리에서 재면 두 거리는 ${gap(b, u)}, ${gap(b, v)}이다. 폭을 바꾸지 않으므로 가 판에서도 쓸 수 있는 값은 ${cm(w)} 하나이다.`,
          "나 판의 한 후보를 구하거나 두 후보 목록의 공통값을 찾았다.",
          "가 판의 두 폭으로 나 판을 각각 시험해도 된다.",
          "판마다 서로 다른 폭을 선택했다.",
        ),
        mark(
          `${cm(w)}에 해당하는 표식을 거꾸로 찾으면 가 판에서는 ${n([x, y][aWidths.indexOf(w)])} 눈금, 나 판에서는 ${n([u, v][bWidths.indexOf(w)])} 눈금이다. 다른 표식은 같은 폭만큼 떨어져 있지 않아 각 원은 표식 하나만 지난다.`,
          "한 판에서 맞는 표식을 거꾸로 찾아냈다.",
          "각 침 자리에서 폭만큼 왼쪽과 오른쪽으로 세어 표식과 맞춰도 된다.",
          "폭의 숫자를 바로 표식의 눈금으로 썼다.",
        ),
      ];
    },
    solve([a, x, y, b, u, v]) {
      const [i, j] = only(
        [x, y].flatMap((i) =>
          [u, v]
            .filter((j) => Math.abs(a - i) === Math.abs(b - j))
            .map((j) => [i, j]),
        ),
      );
      const w = Math.abs(a - i);
      requireCondition(w > 0);
      return [
        [w, i, j],
        [
          [gap(a, x), gap(a, y)],
          [gap(b, u), gap(b, v), cm(w)],
          [n(i), n(j)],
        ],
      ];
    },
  }),
  family({
    key: "rewind-the-compass-setting",
    lesson: 3,
    difficulty: "심화중",
    title: "두 번 바꾼 컴퍼스의 처음 폭",
    insight:
      "마지막 원의 지름에서 마감 폭을 얻고, 일정량 감소와 두 배 벌리기를 거꾸로 되돌린다.",
    prerequisites: [p.double, p.sameSize, p.inverse],
    prompt:
      "컴퍼스의 처음 폭으로 첫 원을 그렸다. 다음에는 폭을 $@\\,\\mathrm{cm}$ 줄여 두 번째 원을 그렸다. 마지막에는 두 번째 폭을 두 배로 벌려 지름이 $@\\,\\mathrm{cm}$인 원을 그렸다. 처음 폭과 두 번째 폭을 구하고, 첫 원과 마지막 원 중 더 큰 쪽과 두 원의 지름 차를 구하시오.",
    editions: [
      [2, 16],
      [5, 12],
      [4, 16],
      [3, 24],
    ],
    answer: ([first, middle, initialD, finalD]: readonly number[]) =>
      `처음 폭은 ${cm(first)}, 두 번째 폭은 ${cm(middle)}이다. ${initialD === finalD ? "두 원의 크기는 같다" : (initialD > finalD ? "첫" : "마지막") + " 원이 더 크다"}. 지름 차는 ${cm(Math.abs(initialD - finalD))}이다.`,
    explain([reduced, last]) {
      const width = last / 2;
      const middle = width / 2;
      const first = middle + reduced;
      const initialD = 2 * first;
      return [
        [first, middle, initialD, last],
        mark(
          `마지막 원에서 두 끝 사이의 폭은 반지름이다. 지름 ${cm(last)}의 반이므로 마지막 폭은 ${div(last, 2)}으로 ${cm(width)}이다.`,
          "마지막 원의 지름을 반으로 나누었다.",
          "지름의 두 조각을 한 조각 길이로 바꾸어도 된다.",
          "마지막 지름이 바로 컴퍼스 폭이라고 했다.",
        ),
        mark(
          `마지막에는 두 번째 폭을 두 배로 벌렸으므로 거꾸로 나누면 두 번째 폭은 ${div(width, 2)}이다. 그보다 앞에서는 폭을 ${cm(reduced)} 줄였으므로 처음 폭은 다시 그 양을 더한 ${add(middle, reduced)}이다.`,
          "마지막 폭을 반으로 줄이거나 처음 폭을 더해 복원했다.",
          "어떤 길이를 두 배 하면 마지막 폭이 되는지 곱셈으로 찾아도 된다.",
          "줄이기나 두 배 벌리기를 되돌릴 때도 처음과 같은 방향으로 계산했다.",
        ),
        mark(
          `첫 원의 지름은 처음 폭의 두 배인 ${mul(first, 2)}이다. 마지막 지름 ${cm(last)}와 비교하여 ${initialD === last ? "두 원은 같은 크기이다" : (initialD > last ? "첫" : "마지막") + " 원이 더 크다"}. 지름 차는 ${gap(initialD, last)}으로 ${cm(Math.abs(initialD - last))}이다.`,
          "첫 원의 지름이나 두 원의 지름 차를 구했다.",
          "처음 폭과 마지막 폭의 차를 두 배로 해도 된다.",
          "첫 원의 폭과 마지막 원의 지름을 비교했다.",
        ),
      ];
    },
    solve([reduced, last]) {
      const first = only(
        range(reduced + 1, last).filter((w) => (w - reduced) * 2 * 2 === last),
      );
      return [
        [first, first - reduced, 2 * first, last],
        [
          [div(last, 2)],
          [div(last / 2, 2), add(first - reduced, reduced)],
          [mul(first, 2), gap(2 * first, last)],
        ],
      ];
    },
  }),
  family({
    key: "opening-window-at-two-centers",
    lesson: 3,
    difficulty: "심화상",
    title: "두 판에서 모두 안전한 컴퍼스 폭",
    insight:
      "포함할 표식과 피할 표식이 만드는 열린 범위를 판마다 얻고, 두 범위에 속하는 자연수 폭을 빠짐없이 고른다.",
    prerequisites: [p.radius, p.sameRadius, p.ruler],
    prompt:
      "두 판에 자를 한 번씩 댔다. 가 판에서 침을 꽂는 자리는 $@$ 눈금, 안에 넣을 표식은 $@$ 눈금, 피할 표식은 $@$ 눈금이다. 나 판에서는 각각 $@$ 눈금, $@$ 눈금, $@$ 눈금이다. 자의 한 칸은 $1\\,\\mathrm{cm}$이다. 폭을 바꾸지 않고 두 원을 그린다. 안에 넣을 표식은 테두리에 닿지 않게 원 안에, 피할 표식은 테두리에 닿지 않게 원 밖에 있어야 한다. 센티미터로 나타냈을 때 자연수인 폭을 모두 구하시오.",
    editions: [
      [12, 9, 19, 21, 17, 29],
      [11, 16, 22, 18, 15, 27],
      [15, 12, 26, 25, 19, 35],
      [13, 22, 27, 31, 25, 43],
    ],
    answer: (widths: readonly number[]) =>
      `가능한 컴퍼스 폭은 ${widths.map(cm).join(", ")}이다.`,
    explain([a, x, y, b, u, v]) {
      const aIn = Math.abs(a - x),
        aOut = Math.abs(a - y);
      const bIn = Math.abs(b - u),
        bOut = Math.abs(b - v);
      const low = Math.max(aIn, bIn),
        high = Math.min(aOut, bOut);
      const widths = range(low + 1, high - 1);
      return [
        widths,
        mark(
          `침이 있는 곳이 중심이다. 가 판에서 안에 넣을 표식까지는 ${gap(a, x)}, 피할 표식까지는 ${gap(a, y)}이다. 표식이 테두리에 닿으면 안 되므로 폭은 ${cm(aIn)}보다 크고 ${cm(aOut)}보다 작아야 한다.`,
          "가 판의 한 쪽 거리 또는 조건을 구했다.",
          "폭이 한 표식은 지나쳐야 하고 다른 표식은 닿기 전에 멈추어야 한다고 써도 된다.",
          "테두리에 닿는 폭을 허용했다.",
        ),
        mark(
          `나 판에서 두 표식까지의 거리는 ${gap(b, u)}, ${gap(b, v)}이다. 따라서 폭은 ${cm(bIn)}보다 크고 ${cm(bOut)}보다 작아야 한다. 둘 다 안에 넣으려면 ${cm(low)}보다 커야 하고 둘 다 피하려면 ${cm(high)}보다 작아야 한다.`,
          "나 판의 조건이나 두 판에서 더 엄격한 한쪽 경계를 찾았다.",
          "두 판의 가능한 폭을 자연수 목록으로 써서 겹치는 값을 찾아도 된다.",
          "둘 중 한 판에서만 되는 폭을 포함했다.",
        ),
        mark(
          `두 경계의 값은 테두리에 표식이 닿으므로 빼고, 그 사이의 자연수 ${list(widths)}를 모두 센다. 이 값들은 두 판의 포함 거리보다 길고 두 판의 피할 거리보다 짧으므로 각각 실제로 그릴 수 있다.`,
          "경계를 빼고 자연수 폭 하나 이상을 바르게 골랐다.",
          "양 끝을 지우고 들어갈 수 있는 칸을 하나씩 짚어도 된다.",
          "경계에 해당하는 폭까지 답에 넣었다.",
        ),
      ];
    },
    solve([a, x, y, b, u, v]) {
      const pts = [a, x, y, b, u, v];
      const widths = range(1, Math.max(...pts) - Math.min(...pts)).filter((w) =>
        [
          [a, x, y],
          [b, u, v],
        ].every(
          ([center, inside, outside]) =>
            Math.abs(center - inside) < w && w < Math.abs(center - outside),
        ),
      );
      requireCondition(widths.length > 1);
      return [
        widths,
        [[gap(a, x), gap(a, y)], [gap(b, u), gap(b, v)], [list(widths)]],
      ];
    },
  }),
  family({
    key: "two-centers-one-border-mark",
    lesson: 3,
    difficulty: "심화상",
    title: "같은 테두리 표식을 지나는 두 원의 침 자리",
    insight:
      "모든 침 후보에서 필요한 폭을 구하고, 지름 합으로 정한 폭의 합과 폭 제한을 차례로 적용한다.",
    prerequisites: [p.double, p.sameRadius, p.ruler],
    prompt:
      "한 직선 위에 침을 놓을 후보 가, 나, 다, 라를 차례로 $@$, $@$, $@$, $@$ 눈금에 표시했다. 같은 직선의 $@$ 눈금에는 다른 표식을 했다. 자의 한 칸은 $1\\,\\mathrm{cm}$이다. 서로 다른 두 후보에 침을 한 번씩 꽂아 두 원을 그리고 두 원 모두 이 표식을 테두리 위에 두려고 한다. 두 원의 지름 합은 $@\\,\\mathrm{cm}$이어야 하고 각 컴퍼스 폭은 $@\\,\\mathrm{cm}$를 넘을 수 없다. 고를 두 후보와 각각에서 쓸 폭을 구하시오.",
    editions: [
      [12, 17, 25, 26, 20, 22, 6],
      [18, 23, 29, 34, 25, 22, 7],
      [19, 21, 26, 36, 30, 30, 9],
      [24, 27, 42, 45, 32, 36, 11],
    ],
    answer: ([i, j, x, y]: readonly number[]) =>
      `${["가", "나", "다", "라"][i]}에서는 폭 ${cm(x)}, ${["가", "나", "다", "라"][j]}에서는 폭 ${cm(y)}로 그린다.`,
    explain([a, b, c, d, target, total, limit]) {
      const settings = [a, b, c, d].map((x) => Math.abs(x - target));
      const sum = total / 2;
      const ordered = [...settings].sort((x, y) => x - y);
      const pairs = ordered.flatMap((x) => {
        const y = sum - x;
        return y > x && ordered.includes(y) ? [[x, y]] : [];
      });
      const [x, y] = only(pairs.filter(([, y]) => y <= limit));
      const [i, j] = [settings.indexOf(x), settings.indexOf(y)].sort(
        (a, b) => a - b,
      );
      return [
        [i, j, settings[i], settings[j]],
        mark(
          `각 후보에 침을 꽂으면 원이 지나야 할 표식까지의 거리가 바로 필요한 폭이다. 해당 간격은 가에서 ${gap(a, target)}, 나에서 ${gap(b, target)}, 다에서 ${gap(c, target)}, 라에서 ${gap(d, target)}이다. 폭의 단위는 센티미터이다.`,
          "한 후보부터 표식까지의 거리를 올바르게 구했다.",
          "표식을 중심으로 보고 각 후보까지 몇 칸인지 재어도 된다.",
          "후보의 눈금을 폭으로 그대로 썼다.",
        ),
        mark(
          `각 지름은 폭의 두 배이므로 두 폭의 합은 ${div(total, 2)}이다. 폭 후보 ${list(ordered)}를 작은 값부터 하나씩 쓰면 함께 써야 할 다른 폭은 차례로 ${ordered.map((w) => sub(sum, w)).join(", ")}이다. 이 가운데 실제 후보끼리 짝이 되고 순서만 바꾼 중복을 빼면 ${pairs.map(([x, y]) => add(x, y)).join(", ")}의 두 짝이다.`,
          "목표 폭의 합을 구했거나 실제 후보를 한 짝 찾아냈다.",
          "후보 네 개의 두 개짜리 짝을 전부 만들고 합을 비교해도 된다.",
          "지름 합 조건을 그대로 폭의 합에 적용했다.",
        ),
        mark(
          `${cm(limit)}를 넘지 않아야 하므로 두 폭이 모두 허용되는 ${cm(x)}와 ${cm(y)}를 고른다. 다른 짝은 큰 폭 ${cm(only(pairs.filter(([, y]) => y > limit))[1])}가 한도를 넘는다. 정한 두 폭으로 그리면 두 원 모두 표식을 지나고 지름 합은 ${mul(x + y, 2)}이다.`,
          "두 후보의 폭을 모두 한도와 비교했다.",
          "잘못된 짝에서 한도를 넘긴 후보를 이름으로 밝혀도 된다.",
          "두 폭의 합에만 한도를 적용했다.",
        ),
      ];
    },
    solve([a, b, c, d, target, total, limit]) {
      const locations = [a, b, c, d];
      const widths = locations.map((x) => Math.abs(x - target));
      requireCondition(
        widths.every((n) => n > 0) && new Set(widths).size === 4,
      );
      const pairs = widths.flatMap((x, i) =>
        widths.flatMap((y, j) =>
          i < j && 2 * x + 2 * y === total ? [[i, j, x, y]] : [],
        ),
      );
      requireCondition(pairs.length === 2);
      const chosen = only(
        pairs.filter(([, , x, y]) => x <= limit && y <= limit),
      );
      return [
        chosen,
        [
          [gap(a, target), gap(b, target), gap(c, target), gap(d, target)],
          [
            div(total, 2),
            ...pairs.map(([, , x, y]) => add(Math.min(x, y), Math.max(x, y))),
          ],
          [cm(limit), cm(chosen[2]), cm(chosen[3]), mul(total / 2, 2)],
        ],
      ];
    },
  }),
];
