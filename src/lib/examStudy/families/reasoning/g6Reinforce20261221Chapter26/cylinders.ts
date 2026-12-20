import {
  cm,
  diameter,
  firstCommonMultiple,
  forLesson,
  inverseCircumference,
  m,
  mark,
  numbers,
  only,
  perpendicularGap,
  proof,
  range,
  rectangleArea,
  rectanglePerimeter,
  requireCondition,
  response,
  square,
  tex,
} from "./shared";

const family = forLesson(1);
const lidAnswer = (count: number, left: number) =>
  `완성 ${m(count)}개, 남은 뚜껑 ${m(left)}장`;
const gaugeAnswer = (height: number, gap: number) =>
  `원기둥의 높이 ${cm(height)}, 두 표시 사이 ${cm(gap)}`;
const stackAnswer = (height: number, a: number, b: number) =>
  `공통 높이 ${cm(height)}, 가 ${m(a)}개, 나 ${m(b)}개`;
const uncovered = (a: number, b: number) =>
  `가만 ${square(a)}, 나만 ${square(b)}`;
const sizeList = (pairs: readonly (readonly number[])[]) =>
  pairs.map(([d, h]) => `(${cm(d)}, ${cm(h)})`).join(", ");

export const cylinders = [
  family({
    key: "lid-inventory",
    difficulty: "심화하",
    title: "두 크기의 뚜껑을 짝지어 닫기",
    insight:
      "밑면 둘은 지름이 같으므로 반지름으로 표시한 뚜껑을 크기별로 구분하고, 통 하나에 한 크기의 뚜껑 두 장을 배정한다.",
    prerequisites: [diameter],
    prompt:
      "양 끝이 열린 원기둥 모양 통이 있다. 밑면 지름이 $@$ cm인 통은 $@$개, 지름이 더 큰 통은 $@$개이다. 반지름이 $@$ cm인 원판은 $@$장이고, 나머지 $@$장은 모두 큰 통의 밑면에 꼭 맞는다. 각 통은 양쪽 끝을 꼭 맞는 원판으로 닫아야 완성된다. 최대 몇 개까지 완성할 수 있고 그때 원판이 몇 장 남는지 풀이를 쓰시오.",
    editions: [
      [8, 4, 3, 4, 5, 8],
      [10, 2, 5, 5, 7, 7],
      [12, 5, 4, 6, 9, 11],
      [14, 6, 3, 7, 11, 10],
    ],
    explain([d, a, b, r, small, large]) {
      const smallPairs = Math.floor(small / 2);
      const largePairs = Math.floor(large / 2);
      const x = Math.min(a, smallPairs);
      const y = Math.min(b, largePairs);
      return response(
        lidAnswer(x + y, small + large - 2 * (x + y)),
        mark(
          `반지름이 ${cm(r)}인 원판의 지름은 ${cm(tex`${r}\times2=${d}`)}이다. 같은 크기의 원이 원기둥의 두 밑면을 이루므로 이 원판은 작은 통 하나에 두 장씩 써야 한다.`,
          "원판의 반지름을 지름으로 바꾼다.",
          "통의 밑면 지름을 반으로 나누어 원판 반지름과 비교한다.",
          "한 통의 양 끝에 크기가 다른 원판을 붙인다.",
        ),
        mark(
          `작은 원판 ${m(small)}장을 두 장씩 묶으면 ${m(smallPairs)}쌍이다. 작은 통은 ${m(a)}개 있으므로 두 수 중 작은 값인 ${m(x)}개까지 완성한다. 큰 원판 ${m(large)}장에서는 ${m(largePairs)}쌍이 나오고 큰 통은 ${m(b)}개이므로 ${m(y)}개까지 완성한다.`,
          "한 크기에서 완성 가능한 통 수를 구한다.",
          "두 크기에서 원판을 둘씩 묶어 실제 통에 놓아 본다.",
          "원판의 총장수만 반으로 나눈다.",
        ),
        mark(
          `두 크기는 서로의 뚜껑으로 쓸 수 없으므로 최대 ${m(`${x}+${y}=${x + y}`)}개를 완성한다. 원판은 ${m(`${small}+${large}-${2 * (x + y)}=${small + large - 2 * (x + y)}`)}장 남는다.`,
          "두 크기에서 완성한 통 수를 더한다.",
          "각 크기의 남은 원판을 따로 구해 합한다.",
          "남은 통 수를 원판의 장수로 쓴다.",
        ),
      );
    },
    check([d, a, b, r, small, large]) {
      requireCondition(d / 2 === r);
      const builds = range(0, a).flatMap((x) =>
        range(0, b)
          .filter((y) => x * 2 <= small && y * 2 <= large)
          .map((y) => x + y),
      );
      const best = Math.max(...builds);
      return proof(
        lidAnswer(best, small + large - best * 2),
        `=${d}`,
        [Math.min(a, small >> 1), Math.min(b, large >> 1)],
        `=${best}$`,
      );
    },
  }),
  family({
    key: "facing-depth-marks",
    difficulty: "심화하",
    title: "양쪽 밑면에서 읽은 검사 표시 간격",
    insight:
      "밑면과 평행한 표시까지 수직으로 잰 두 수의 기준이 서로 달라, 높이에서 양끝의 거리만 빼야 한다.",
    prerequisites: [perpendicularGap],
    prompt:
      "원기둥 모형을 세웠더니 바닥과 평행한 두 밑면이 바닥에서 각각 $@$ cm, $@$ cm 위에 있다. 같은 수직선 위의 아래 표시까지는 아래 밑면에서 $@$ cm, 위 표시까지는 위 밑면에서 $@$ cm이다. 두 표시는 두 밑면 사이에 있다. 원기둥의 높이와 표시 사이의 거리를 각각 구하고, 두 거리의 기준을 설명하시오.",
    editions: [
      [3, 24, 4, 6],
      [5, 30, 5, 7],
      [7, 35, 8, 5],
      [9, 43, 6, 9],
    ],
    explain([floor, roof, low, high]) {
      const h = roof - floor,
        g = h - low - high;
      return response(
        gaugeAnswer(h, g),
        mark(
          `두 밑면은 평행하다. 평행한 밑면 사이의 수직 거리는 바닥에서 두 밑면까지 잰 거리의 차인 ${cm(`${roof}-${floor}=${h}`)}이고 이것이 원기둥의 높이이다.`,
          "두 밑면의 바닥 기준 높이를 빼야 함을 설명한다.",
          "두 밑면의 수직 거리를 수직 눈금에서 읽는다.",
          "바닥에서 위 밑면까지의 거리를 원기둥 높이로 쓴다.",
        ),
        mark(
          `아래 표시 바로 아래에는 아래 밑면까지 ${cm(low)}가 남고, 위 표시 바로 위에는 위 밑면까지 ${cm(high)}가 남는다. 두 거리를 잰 기준이 서로 반대쪽이다.`,
          "두 표시 중 하나의 기준이 되는 밑면을 밝힌다.",
          "두 표시의 바닥 기준 높이를 각각 구한다.",
          "두 표시가 같은 밑면에서 출발한 것으로 읽는다.",
        ),
        mark(
          `원기둥의 높이를 아래쪽 끝 부분, 표시 사이, 위쪽 끝 부분으로 나눌 수 있으므로 표시 사이는 ${cm(`${h}-${low}-${high}=${g}`)}이다.`,
          "높이에서 빼야 할 두 부분을 고른다.",
          "바닥 기준으로 바꾼 두 표시의 높이를 뺀다.",
          "표시까지 잰 두 거리의 차를 표시 사이의 거리로 쓴다.",
        ),
      );
    },
    check([floor, roof, low, high]) {
      const x = floor + low,
        y = roof - high;
      requireCondition(x < y);
      return proof(
        gaugeAnswer(roof - floor, y - x),
        `=${roof - floor}\\,`,
        [cm(low), cm(high)],
        `=${y - x}\\,`,
      );
    },
  }),
  family({
    key: "axial-trim",
    difficulty: "심화중",
    title: "잘라 낸 끝에서 원래 높이 복원하기",
    insight:
      "원주에서 단면의 폭인 지름을 복원하고, 높이를 줄이는 평행 절단 뒤 단면의 넓이로 처음 높이를 찾는다.",
    prerequisites: [inverseCircumference, rectangleArea],
    prompt:
      "원기둥 모형의 밑면 원주는 계산에서 $@$ cm이다. 윗부분을 밑면과 평행하게 $@$ cm 두께만큼 떼어 냈다. 남은 원기둥을 두 밑면의 중심을 모두 지나는 평면으로 잘랐더니 단면의 넓이가 $@$ 제곱센티미터였다. 계산에는 원주율을 $3$으로 사용한다. 처음 모형의 높이와 처음과 나중 단면의 넓이 차를 구하시오.",
    editions: [
      [18, 2, 48],
      [24, 3, 72],
      [30, 4, 70],
      [36, 5, 132],
    ],
    explain([c, cut, area]) {
      const d = c / 3,
        h = area / d;
      return response(
        `처음 높이 ${cm(h + cut)}, 사라진 넓이 ${square(d * cut)}`,
        mark(
          `밑면의 지름은 ${cm(tex`${c}\div3=${d}`)}이다. 두 중심을 지나는 절단면은 두 밑면을 각각 지름에서 자르므로 단면의 가로가 ${cm(d)}인 직사각형이 된다.`,
          "원주를 원주율로 나누어 지름을 구한다.",
          "중심을 지나는 단면의 밑변을 원에 표시한다.",
          "밑면의 원주가 단면의 가로라고 놓는다.",
        ),
        mark(
          `단면의 세로는 밑면 사이의 수직 거리이다. 남은 단면의 넓이를 가로로 나누면 남은 원기둥의 높이는 ${cm(tex`${area}\div${d}=${h}`)}이다.`,
          "직사각형의 세로가 남은 원기둥의 높이임을 설명한다.",
          "가로가 지름인 단위 넓이 줄의 수를 구한다.",
          "단면의 넓이를 두 밑면의 넓이와 혼동한다.",
        ),
        mark(
          `잘라 낸 윗부분은 같은 지름과 ${cm(cut)}의 높이를 가진다. 처음 높이는 ${cm(`${h}+${cut}=${h + cut}`)}, 없어진 직사각형의 넓이는 ${square(tex`${d}\times${cut}=${d * cut}`)}이다.`,
          "남은 높이에 떼어 낸 두께를 더한다.",
          "처음 단면을 복원해 남은 넓이를 빼도 된다.",
          "떼어 낸 두께를 지름에서 뺀다.",
        ),
      );
    },
    check([c, cut, area]) {
      const [d, h] = only(
        range(1, area).flatMap((w) =>
          3 * w === c && area % w === 0 ? [[w, area / w]] : [],
        ),
      );
      return proof(
        `처음 높이 ${cm(h + cut)}, 사라진 넓이 ${square((h + cut) * d - area)}`,
        `=${d}\\,`,
        `=${h}\\,`,
        `=${d * cut}\\,`,
      );
    },
  }),
  family({
    key: "overlaid-cylinder-sections",
    difficulty: "심화중",
    title: "포갠 원기둥 단면에서 겹치지 않는 넓이",
    insight:
      "서로 다른 방향에서 큰 두 단면을 같은 모서리에 맞추면 겹치는 폭과 높이가 각각 다른 단면에서 결정된다.",
    prerequisites: [diameter, rectangleArea],
    prompt:
      "가 원기둥의 밑면 반지름은 $@$ cm이고 높이는 $@$ cm이다. 나 원기둥의 밑면 반지름은 $@$ cm이고 높이는 $@$ cm이다. 각각 두 밑면의 중심을 지나는 단면 모양을 투명 필름에 그렸다. 밑면의 지름이 가로가 되게 놓고 왼쪽 아래 꼭짓점을 맞춰 포갰을 때, 가에만 속하는 넓이와 나에만 속하는 넓이를 각각 구하시오.",
    editions: [
      [5, 12, 8, 9],
      [9, 8, 6, 14],
      [8, 15, 11, 11],
      [12, 10, 7, 16],
    ],
    explain([a, h, b, k]) {
      const d = 2 * a,
        e = 2 * b;
      const w = Math.min(d, e),
        t = Math.min(h, k),
        overlap = w * t;
      return response(
        uncovered(d * h - overlap, e * k - overlap),
        mark(
          `두 밑면의 중심을 함께 지나게 자르면 두 지름과 높이 방향의 두 선분이 직사각형의 네 변을 이룬다. 가는 가로가 ${cm(d)}, 세로가 ${cm(h)}이고 나는 가로가 ${cm(e)}, 세로가 ${cm(k)}이다.`,
          "한 단면의 가로를 밑면 지름으로 나타낸다.",
          "두 반지름을 가로의 절반에 표시한다.",
          "단면의 가로에 반지름을 그대로 사용한다.",
        ),
        mark(
          `왼쪽 아래를 맞추므로 겹친 부분은 가로가 더 짧은 ${cm(w)}이고 세로가 더 낮은 ${cm(t)}인 직사각형이다. 넓이는 ${square(tex`${w}\times${t}=${overlap}`)}이다.`,
          "겹친 부분의 가로 또는 세로를 정확히 정한다.",
          "겹침이 끝나는 오른쪽 변과 위쪽 변을 각각 찾는다.",
          "넓이가 더 작은 단면 전체가 겹친다고 생각한다.",
        ),
        mark(
          `각 필름에서 전체 넓이의 겹친 부분을 빼면 된다. 가에만 속하는 넓이는 ${square(`${d * h}-${overlap}=${d * h - overlap}`)}, 나에만 속하는 넓이는 ${square(`${e * k}-${overlap}=${e * k - overlap}`)}이다.`,
          "한 필름에만 속하는 넓이를 구한다.",
          "겹치지 않은 두 직사각형 띠의 폭과 높이를 재어 각각 곱한다.",
          "두 직사각형 넓이의 차를 두 답에 모두 쓴다.",
        ),
      );
    },
    check([a, h, b, k]) {
      requireCondition((a - b) * (h - k) < 0);
      let x = 0,
        y = 0;
      for (const i of range(1, 2 * Math.max(a, b)))
        for (const j of range(1, Math.max(h, k))) {
          const inA = i <= 2 * a && j <= h,
            inB = i <= 2 * b && j <= k;
          if (inA && !inB) x++;
          if (inB && !inA) y++;
        }
      return proof(
        uncovered(x, y),
        [cm(2 * a), cm(2 * b)],
        `=${2 * a * h - x}\\,`,
        [`=${x}\\,`, `=${y}\\,`],
      );
    },
  }),
  family({
    key: "flush-stacks-after-line",
    difficulty: "심화상",
    title: "기준선을 넘어서 처음 나란해지는 기둥",
    insight:
      "서로 다른 높이의 원기둥을 두 줄에 쌓을 때 공배수의 간격과 열린 하한을 함께 사용한다.",
    prerequisites: [firstCommonMultiple],
    prompt:
      "지름이 모두 같은 두 종류의 원기둥이 충분히 있다. 가는 높이가 $@$ cm, 나는 $@$ cm이다. 바닥에서 시작해 한 탑에는 가만, 다른 탑에는 나만 쓰고, 밑면끼리 빈틈없이 포개어 쌓는다. 두 탑의 높이가 같고 바닥에서 $@$ cm 위에 그은 선보다 높아야 한다. 가능한 가장 낮은 공통 높이와 탑마다 필요한 원기둥 수를 풀이와 함께 쓰시오.",
    editions: [
      [6, 8, 24],
      [8, 12, 53],
      [9, 15, 83],
      [10, 14, 140],
    ],
    explain([a, b, line]) {
      const lcm = range(1, a * b).find((h) => h % a === 0 && h % b === 0)!;
      const n = Math.floor(line / lcm) + 1,
        h = n * lcm;
      const candidates = range(1, lcm / b).map((i) => i * b);
      return response(
        stackAnswer(h, h / a, h / b),
        mark(
          `같은 원 모양 밑면을 꼭 맞춰 포개면 접하는 곳에 빈틈이 생기지 않는다. 각 탑의 높이는 밑면에 수직으로 잰 높이의 합이므로 가 탑은 ${m(a)}의 배수, 나 탑은 ${m(b)}의 배수이다.`,
          "한 탑에 같은 높이가 되풀이된다는 점을 설명한다.",
          "각 탑을 한 칸씩 쌓은 높이의 표를 만든다.",
          "쌓을 때마다 밑면 지름도 더한다.",
        ),
        mark(
          `${m(b)}의 배수를 작은 것부터 적으면 ${numbers(candidates)}이고 이 중 ${m(a)}로 처음 나누어떨어지는 수는 ${m(lcm)}이다. 따라서 두 탑이 나란해지는 높이는 최소공배수 ${cm(lcm)}씩 늘어난다.`,
          "같은 높이는 두 높이의 공배수여야 함을 설명한다.",
          "두 탑 높이의 배수를 각각 적어 처음 겹치는 곳을 찾는다.",
          "두 높이의 작은 공약수를 사용한다.",
        ),
        mark(
          `${cm(lcm)}의 ${m(n - 1)}배인 ${cm(h - lcm)}까지는 ${cm(line)} 선보다 높지 않다. 다음 배수 ${cm(h)}가 처음 조건을 만족하므로 가는 ${m(tex`${h}\div${a}=${h / a}`)}개, 나는 ${m(tex`${h}\div${b}=${h / b}`)}개를 쓴다.`,
          "기준선 위의 처음 공배수를 고른다.",
          "기준선 다음부터 가 탑을 한 개씩 더 쌓아 나 탑과 맞는지 확인한다.",
          "기준선과 같은 높이도 고른다.",
        ),
      );
    },
    check([a, b, line]) {
      const [h, x, y] = range(line + 1, line + a * b)
        .filter((v) => v % a === 0 && v % b === 0)
        .map((v) => [v, v / a, v / b])[0];
      return proof(stackAnswer(h, x, y), [a, b], "최소공배수", [
        cm(h),
        `=${x}$`,
        `=${y}$`,
      ]);
    },
  }),
  family({
    key: "profile-perimeter-area",
    difficulty: "심화상",
    title: "둘레가 같은 원기둥 단면의 넓이 제한",
    insight:
      "단면의 둘레로 지름과 높이의 합을 고정하고, 긴 방향 제한으로 대칭인 경우를 없앤 뒤 넓이 하한과 상한을 모두 판별한다.",
    prerequisites: [rectangleArea, rectanglePerimeter],
    prompt:
      "두 밑면의 중심을 지나는 원기둥의 단면 둘레가 $@$ cm이다. 밑면의 지름과 원기둥의 높이는 모두 자연수 센티미터이고 지름이 높이보다 길다. 단면의 넓이가 $@$ 제곱센티미터 이상 $@$ 제곱센티미터 이하가 되게 만들려고 한다. 가능한 밑면 지름과 높이를 (지름, 높이) 순서의 짝으로 모두 쓰고, 빠진 짝이 없는 까닭을 설명하시오.",
    editions: [
      [26, 30, 41],
      [30, 43, 54],
      [34, 56, 68],
      [38, 70, 87],
    ],
    explain([p, lo, hi]) {
      const s = p / 2;
      const options = range(1, Math.floor((s - 1) / 2)).map(
        (h) => [s - h, h] as const,
      );
      const valid = options.filter(([d, h]) => lo <= d * h && d * h <= hi);
      return response(
        sizeList(valid),
        mark(
          `단면에서 밑면 두 곳에 놓인 변은 각각 지름이고 두 옆변의 길이는 각각 높이이다. 직사각형의 둘레 ${cm(p)}를 반으로 나누면 지름과 높이의 합은 ${cm(s)}이다.`,
          "단면의 둘레를 지름과 높이로 나타낸다.",
          "둘레 안에서 같은 길이의 두 변씩을 한 쌍으로 묶는다.",
          "단면의 가로 길이를 원주로 본다.",
        ),
        mark(
          `지름이 높이보다 길어야 하므로 가능한 높이는 ${cm(1)}부터 ${cm(options.length)}까지이다. 높이를 작은 것부터 놓으면 지름은 합 ${cm(s)}에서 높이를 뺀 값으로 하나씩만 정해진다.`,
          "지름과 높이의 합에서 한 길이를 구한다.",
          "합을 만드는 자연수 짝을 적고 지름이 더 긴 것만 둔다.",
          "높이가 지름과 같거나 더 긴 짝도 적는다.",
        ),
        mark(
          `높이를 작은 것부터 놓았을 때, 지름과 높이의 곱은 차례로 ${numbers(options.map(([d, h]) => d * h))} 제곱센티미터이다. ${square(lo)} 이상이고 ${square(hi)} 이하인 경우만 고르면 ${sizeList(valid)}이다.`,
          "한 후보에서 단면 넓이를 구해 범위와 비교한다.",
          "같은 합을 가진 짝별로 가로와 세로를 곱한 표에서 범위에 든 것만 표시한다.",
          "넓이의 상한이나 하한 중 하나만 적용한다.",
        ),
      );
    },
    check([p, lo, hi]) {
      const pairs = range(1, p).flatMap((h) =>
        range(h + 1, p)
          .filter((d) => 2 * d + 2 * h === p && lo <= d * h && d * h <= hi)
          .map((d) => [d, h]),
      );
      requireCondition(pairs.length >= 2);
      return proof(
        sizeList(pairs),
        cm(p / 2),
        cm(Math.floor((p / 2 - 1) / 2)),
        [square(lo), square(hi), sizeList(pairs)],
      );
    },
  }),
];
