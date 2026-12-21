import {
  add,
  area,
  areaRule,
  compare,
  decimal as d,
  divide,
  eq,
  family,
  interval,
  list,
  m,
  mul,
  only,
  openEnd,
  range,
  row,
  subtract,
} from "./shared";

export const largeProducts = [
  family({
    key: "combined-rectangles-common-height",
    lesson: 6,
    difficulty: "심화하",
    title: "폭이 같은 천에서 겹치지 않게 두 장 떼기",
    insight:
      "높이 하나가 공통인 세 천의 넓이를 길이 차로 먼저 정리해 남는 한 장의 넓이와 검산을 연결한다.",
    prerequisites: [areaRule, subtract],
    prompt:
      "직사각형 천의 가로는 $@t$ m, 세로는 $@t$ m이다. 세로 길이는 그대로 두고 왼쪽 끝에서 폭 $@t$ m, 오른쪽 끝에서 폭 $@t$ m의 천을 떼었다. 남은 천의 가로도 한 m보다 길다. 남은 넓이를 길이로 먼저 구하고, 두 끝에서 떼어 낸 넓이를 이용해 확인하시오.",
    editions: [
      [51, 17, 13, 16],
      [55, 24, 16, 18],
      [64, 31, 19, 21],
      [72, 22, 25, 13],
    ],
    answer: ([x, h, a, b]) => area(d(x * h - a * h - b * h, 2)),
    explain([x, h, a, b]) {
      const leftover = x - a - b;
      return [
        row(
          `두 끝에서 떼어 낸 폭을 더하면 ${eq(`${d(a)}+${d(b)}`, d(a + b))} m이다. 남은 천의 가로는 ${eq(`${d(x)}-${d(a + b)}`, d(leftover))} m이고 세로는 ${m(d(h))} m 그대로이다.`,
          "떼어 낸 폭의 합이나 남은 가로를 구한다.",
          "가로를 잘랐으므로 세로도 두 폭만큼 짧아진다고 본다.",
        ),
        row(
          `남은 직사각형의 넓이는 ${mul(d(leftover), d(h), d(leftover * h, 2))}의 계산으로 구하므로 ${area(d(leftover * h, 2))}이다. 두 길이를 각각 열 배 하여 곱하면 본래 넓이의 백 배가 되므로 다시 백으로 나누었다.`,
          "남은 천의 두 변을 올바르게 곱한다.",
          "곱을 자연수로 계산한 뒤 열로만 나눈다.",
        ),
        row(
          `처음 넓이는 ${area(d(x * h, 2))}이다. 양 끝 넓이는 ${area(d(a * h, 2))}와 ${area(d(b * h, 2))}이므로 처음에서 둘을 빼면 ${eq(`${d(x * h, 2)}-${d(a * h, 2)}-${d(b * h, 2)}`, d(leftover * h, 2))}로 같아진다.`,
          "두 끝 넓이 중 하나를 바르게 구해 검산에 사용한다.",
          "양 끝 넓이 중 하나를 두 번 빼어 확인한다.",
        ),
      ];
    },
  }),
  family({
    key: "surface-allowance-versus-order",
    lesson: 6,
    difficulty: "심화하",
    title: "여분 넓이와 실제로 칠해야 할 넓이",
    insight:
      "정수만으로 잡은 주문량의 여유가 두 소수로 구한 실제 넓이의 부족분을 덮는지 평가한다.",
    prerequisites: [areaRule, compare, subtract],
    prompt:
      "가로 $@t$ m, 세로 $@t$ m인 벽면을 칠한다. 담당자는 두 길이의 자연수 부분만 곱한 값을 바탕으로 $@h$ 제곱미터분의 페인트를 더 준비했다. 실제 필요한 넓이와 준비한 양을 비교해, 어느 쪽이 얼마만큼 큰지 구하시오.",
    editions: [
      [23, 17, 200],
      [32, 26, 190],
      [28, 35, 420],
      [19, 27, 240],
    ],
    answer: ([a, b, extra]) => {
      const gap =
        a * b - (Math.floor(a / 10) * Math.floor(b / 10) * 100 + extra);
      return `${gap > 0 ? "실제 필요량" : "준비한 양"}이 ${area(d(Math.abs(gap), 2))} 더 크다.`;
    },
    explain([a, b, extra]) {
      const x = Math.floor(a / 10),
        y = Math.floor(b / 10),
        base = x * y * 100,
        need = a * b,
        missing = need - base;
      return [
        row(
          `자연수 부분은 ${m(x)}와 ${m(y)}이다. 담당자는 넓이 ${area(x * y)}를 기준으로 여분을 더하므로 준비한 양은 ${eq(`${x * y}+${d(extra, 2)}`, d(base + extra, 2))} 제곱미터분이다.`,
          "자연수 부분만 사용한 기준 넓이를 구한다.",
          "각 길이에 여분 넓이를 더한다.",
        ),
        row(
          `벽면 전체의 넓이는 두 길이를 각각 열 배 한 수의 곱 ${mul(a, b)}를 백으로 나눈 ${area(d(need, 2))}이다. 자연수로만 잡은 넓이에서 빠진 부분은 ${area(d(missing, 2))}이다.`,
          "벽면의 실제 넓이를 바르게 구한다.",
          "실제 넓이도 두 길이의 자연수 부분만 곱해 구한다.",
        ),
        row(
          `빠진 부분 ${area(d(missing, 2))}와 여분 ${area(d(extra, 2))}를 비교하면 ${missing > extra ? "실제 필요량" : "준비한 양"}이 ${eq(`${d(Math.max(missing, extra), 2)}-${d(Math.min(missing, extra), 2)}`, d(Math.abs(missing - extra), 2))} 제곱미터만큼 더 크다.`,
          "준비한 여분과 빠진 넓이를 서로 비교한다.",
          "준비한 여분 전부를 실제 남은 양으로 판단한다.",
        ),
      ];
    },
  }),
  family({
    key: "extension-strips-and-corner",
    lesson: 6,
    difficulty: "심화중",
    title: "두 방향으로 넓힐 때 생기는 모퉁이 조각",
    insight:
      "가로와 세로를 동시에 늘린 새 영역을 띠 두 개와 모퉁이 하나로 분리하여 빠진 넓이를 복원한다.",
    prerequisites: [areaRule, add, subtract],
    prompt:
      "직사각형 작업판의 가로와 세로는 각각 $@t$ m, $@t$ m이다. 가로를 오른쪽으로 $@t$ m, 세로를 위쪽으로 $@t$ m 늘려 더 큰 직사각형을 만든다. 담당자는 각 방향에서 원래 변 전체에 붙이는 띠 두 개의 넓이만 새 넓이에 더했다. 빠뜨린 넓이와 새 작업판 전체의 넓이를 구하시오.",
    editions: [
      [24, 16, 12, 13],
      [31, 22, 14, 11],
      [45, 19, 16, 12],
      [27, 34, 13, 18],
    ],
    answer: ([x, y, a, b]) =>
      `빠뜨린 넓이 ${area(d(a * b, 2))}, 전체 ${area(d((x + a) * (y + b), 2))}`,
    explain([x, y, a, b]) {
      const base = x * y,
        right = a * y,
        top = x * b,
        corner = a * b;
      return [
        row(
          `오른쪽에 붙인 띠는 ${mul(d(a), d(y), d(right, 2))} 제곱미터이다. 위쪽에 붙인 띠는 ${mul(d(x), d(b), d(top, 2))} 제곱미터이다. 두 띠는 각각 원래 변까지만 놓였다.`,
          "둘 중 한 띠의 넓이를 올바르게 구한다.",
          "두 띠를 구할 때 모두 새로 늘어난 변 전체를 사용한다.",
        ),
        row(
          `오른쪽 위에 가로 ${m(d(a))} m와 세로 ${m(d(b))} m인 모퉁이가 남는다. 그 넓이는 ${mul(d(a), d(b), d(corner, 2))} 제곱미터이므로 이만큼 빠졌다.`,
          "모퉁이의 두 변을 찾아 빠진 조각을 설명한다.",
          "띠 두 개가 모퉁이를 이미 한 번 채웠다고 본다.",
        ),
        row(
          `처음 넓이는 ${area(d(base, 2))}이다. 두 띠와 모퉁이를 모두 더하면 ${eq([base, right, top, corner].map((v) => d(v, 2)).join("+"), d(base + right + top + corner, 2))} 제곱미터이다. 새 가로와 세로를 곱해도 ${mul(d(x + a), d(y + b), d(base + right + top + corner, 2))}로 같다.`,
          "원래 넓이에 늘어난 세 부분을 더하거나 새 직사각형을 곱으로 검산한다.",
          "빠뜨린 넓이를 더한 뒤 원래 작업판의 넓이를 다시 뺀다.",
        ),
      ];
    },
  }),
  family({
    key: "shared-depth-from-area-difference",
    lesson: 6,
    difficulty: "심화중",
    title: "두 넓이의 차로 복원하는 공통 세로",
    insight:
      "서로 다른 가로를 한쪽부터 맞춰 넓이 차를 하나의 띠로 바꾸고 그 띠의 세로를 역으로 구한다.",
    prerequisites: [areaRule, divide, subtract],
    prompt:
      "직사각형 밭 가와 나는 세로 길이가 같다. 가의 가로는 $@t$ m, 나의 가로는 $@t$ m이며 가가 더 넓다. 두 밭의 넓이 차는 $@h$ 제곱미터이다. 공통 세로는 한 m보다 길고 소수 첫째 자리까지 정확히 쓸 수 있다. 공통 세로와 나 밭의 넓이를 구하시오.",
    editions: [
      [38, 24, 252],
      [47, 28, 418],
      [52, 31, 483],
      [59, 36, 621],
    ],
    answer: ([a, b, gap]) => {
      const h = only(range(11, gap).filter((h) => a * h - b * h === gap));
      return `세로 ${m(d(h))} m, 나 ${area(d(b * h, 2))}`;
    },
    explain([a, b, gap]) {
      const width = a - b,
        h = gap / width;
      return [
        row(
          `두 직사각형을 한쪽에 맞추어 겹친다고 생각하면 넓이 차는 세로가 그대로이고 가로가 ${eq(`${d(a)}-${d(b)}`, d(width))} m인 직사각형 띠의 넓이다.`,
          "가로 길이의 차를 구한다.",
          "가로와 세로가 모두 다르다고 가정한다.",
        ),
        row(
          `십분의 일 m짜리 길이 단위로 보면 띠의 가로는 ${m(width)}단위이고 넓이는 백분의 일 제곱미터가 ${m(gap)}개이다. 세로의 단위 수는 ${eq(`${gap}\\div${width}`, h)}이므로 세로는 ${m(d(h))} m이다.`,
          "공통 세로를 찾기 위해 띠의 넓이를 가로의 단위 수로 나눈다.",
          "백분의 일 넓이 단위와 십분의 일 길이 단위를 같은 값으로 읽는다.",
        ),
        row(
          `나의 넓이는 ${mul(d(b), d(h), d(b * h, 2))} 제곱미터이다. 가의 넓이는 ${area(d(a * h, 2))}이므로 빼면 ${area(d(gap, 2))}로 주어진 차가 된다.`,
          "나의 가로에 복원한 세로를 곱하거나 두 넓이의 차를 확인한다.",
          "가의 가로로 나의 넓이를 계산한다.",
        ),
      ];
    },
  }),
  family({
    key: "rectangle-sheet-two-orientations",
    lesson: 6,
    difficulty: "심화상",
    title: "장마다 자르는 방향을 선택하는 판재",
    insight:
      "두 방향의 가로·세로 몫을 각각 확인하고 동일한 작업량을 달성하는 최소 판재 수와 남는 넓이를 찾는다.",
    prerequisites: [areaRule, "e5-2-1-5-c3", "e5-2-1-4-c3"],
    prompt:
      "판재 한 장의 가로는 $@t$ m, 세로는 $@t$ m이다. 가로 $@t$ m, 세로 $@t$ m인 직사각형 조각 $@$개가 필요하다. 판재 한 장에서는 조각을 같은 방향의 격자로만 자른다. 판재마다 방향을 바꿀 수 있고 자르는 폭은 무시한다. 가장 적은 판재 장수와, 그 장수에서 필요한 조각만 잘랐을 때 남는 전체 넓이를 구하시오.",
    editions: [
      [52, 38, 16, 12, 19],
      [61, 45, 18, 14, 25],
      [72, 43, 21, 13, 25],
      [63, 47, 17, 12, 34],
    ],
    answer: ([w, h, a, b, n]) => {
      const capacity = (x: number, y: number) =>
        range(1, w).filter((i) => i * x <= w).length *
        range(1, h).filter((j) => j * y <= h).length;
      const best = Math.max(capacity(a, b), capacity(b, a));
      const sheets = range(1, n).find((i) => i * best >= n)!;
      return `${m(sheets)}장, 남는 넓이 ${area(d(sheets * w * h - n * a * b, 2))}`;
    },
    explain([w, h, a, b, n]) {
      const rows = [Math.floor(w / a), Math.floor(w / b)],
        cols = [Math.floor(h / b), Math.floor(h / a)];
      const counts = rows.map((v, i) => v * cols[i]),
        best = Math.max(...counts),
        sheets = Math.ceil(n / best);
      const wholeArea = w * h * sheets,
        cutArea = a * b * n;
      return [
        row(
          `기본 방향에서 가로와 세로로 들어가는 온전한 수는 각각 ${list([rows[0], cols[0]])}개이다. 두 길이를 서로 바꾸면 각각 ${list([rows[1], cols[1]])}개이다. 각 수는 그 방향의 길이를 십분의 일 m로 바꾸어 나눈 몫이고 남은 길이에는 조각이 하나도 들어가지 않는다.`,
          "한 방향에서 들어가는 가로·세로 개수를 나눈 몫으로 구한다.",
          "남은 길이가 있으면 조각을 하나 더 센다.",
        ),
        row(
          `두 방향의 수용 개수는 ${mul(rows[0], cols[0])}개와 ${mul(rows[1], cols[1])}개이다. 한 장 최대 ${m(best)}개이므로 ${m(sheets - 1)}장에서는 최대 ${m((sheets - 1) * best)}개로 부족하고 ${m(sheets)}장에서는 최대 ${m(sheets * best)}개로 충분하다.`,
          "두 방향의 장당 개수를 비교하여 최대를 정한다.",
          "두 방향에서 나온 조각 개수를 한 장의 개수로 합한다.",
        ),
        row(
          `판재 ${m(sheets)}장의 넓이는 ${area(d(wholeArea, 2))}이다. 조각 하나는 ${mul(d(a), d(b), d(a * b, 2))} 제곱미터이므로 필요한 ${m(n)}개가 차지하는 넓이는 ${area(d(cutArea, 2))}이다. 남는 넓이는 ${eq(`${d(wholeArea, 2)}-${d(cutArea, 2)}`, d(wholeArea - cutArea, 2))} 제곱미터이다.`,
          "실제로 잘라 내는 조각의 전체 넓이를 구한다.",
          "마지막 판재도 안 들어가는 조각 없이 꽉 잘랐다고 계산한다.",
        ),
      ];
    },
  }),
  family({
    key: "catalog-fit-and-area",
    lesson: 6,
    difficulty: "심화상",
    title: "면적이 가장 작게 초과하는 두 길이 선택",
    insight:
      "직사각형의 길이 합과 넓이를 서로 다른 조건으로 적용하고 넉넉한 후보에서 낭비가 최소인 짝을 찾는다.",
    prerequisites: [areaRule, interval, openEnd],
    prompt:
      "전시판 가로는 $@t$ m, $@t$ m, $@t$ m 중 하나이고, 세로는 $@t$ m, $@t$ m, $@t$ m 중 하나이다. 가로와 세로의 합이 $@t$ m 이하이며 넓이는 $@h$ 제곱미터보다 커야 한다. 조건에 맞는 전시판 중 넓이가 가장 작은 것의 가로, 세로와 기준에서 초과하는 넓이를 구하시오.",
    editions: [
      [18, 24, 31, 16, 22, 27, 49, 400],
      [21, 28, 35, 17, 23, 29, 57, 555],
      [19, 27, 36, 18, 25, 32, 58, 570],
      [22, 29, 38, 19, 24, 31, 61, 615],
    ],
    answer: ([a, b, c, x, y, z, limit, min]) => {
      const candidates = [a, b, c].flatMap((w) =>
        [x, y, z]
          .filter((h) => w + h <= limit && w * h > min)
          .map((h) => ({ w, h, size: w * h })),
      );
      const best = only(
        candidates.filter((x) => candidates.every((y) => x.size <= y.size)),
      );
      return `가로 ${m(d(best.w))} m, 세로 ${m(d(best.h))} m, 초과 ${area(d(best.size - min, 2))}`;
    },
    explain([a, b, c, x, y, z, limit, min]) {
      const sizes = [a, b, c].map((w) =>
        [x, y, z]
          .filter((h) => w + h <= limit)
          .map((h) => ({ w, h, size: w * h })),
      );
      const valid = sizes.flat().filter((t) => t.size > min);
      const best = valid.reduce((x, y) => (x.size < y.size ? x : y));
      return [
        row(
          `가로별로 합이 ${m(d(limit))} m 이하인 세로만 남긴다. 가로 ${m(d(a))} m에서는 ${list(sizes[0].map((t) => d(t.h)))} m, 가로 ${m(d(b))} m에서는 ${list(sizes[1].map((t) => d(t.h)))} m, 가로 ${m(d(c))} m에서는 ${list(sizes[2].map((t) => d(t.h)))} m가 가능하다.`,
          "가로 하나에서 길이 합을 지키는 세로를 모두 고른다.",
          "가로·세로 각각이 길이 합의 한도보다 짧음만 확인한다.",
        ),
        row(
          `가로와 세로를 십분의 일 m 단위로 곱해 넓이를 백분의 일 제곱미터까지 구한다. 앞의 가로 순서대로 나온 넓이 목록은 ${sizes.map((group) => list(group.map((t) => d(t.size, 2)))).join(", ")} 제곱미터이다. 이 중 기준보다 큰 넓이는 ${list(valid.map((t) => d(t.size, 2)))} 제곱미터이다.`,
          "주어진 길이로 넓이를 구해 기준을 넘는 후보를 확인한다.",
          "넓이가 기준과 같아도 통과시킨다.",
        ),
        row(
          `통과한 넓이에서 가장 작은 것은 ${area(d(best.size, 2))}이다. 가로 ${m(d(best.w))} m와 세로 ${m(d(best.h))} m의 곱이며, 기준보다 ${eq(`${d(best.size, 2)}-${d(min, 2)}`, d(best.size - min, 2))} 제곱미터 더 넓다.`,
          "통과한 후보를 비교해 가장 작은 넓이를 찾는다.",
          "기준에 아래에서 가장 가까운 넓이를 고른다.",
        ),
      ];
    },
  }),
];
