import { only } from "../foundations/shared";
import {
  area,
  circ,
  cm,
  disk,
  family,
  m,
  mark,
  proof,
  range,
  response,
  round,
  sq,
} from "./shared";

const pi = `원주율은 ${m(3.14)}로 계산한다.`;
const percent = (value: number | string) => m(`${value}\\%`);
const cmResult = (value: number) => `=${value}\\,\\mathrm{cm}$`;
const areaResult = (value: number) => `=${value}\\,\\mathrm{cm}^2$`;
const smallDiskAnswer = (r: number, left: number) =>
  `새 원의 반지름 ${cm(r)}, 남은 넓이 ${area(left)}`;
const stampAnswer = (d: number, excess: number) =>
  `지름 ${cm(d)}인 도장, 필요한 넓이와의 차 ${area(excess)}`;
const ratioAnswer = (a: number, b: number) =>
  `가의 지름 ${cm(a)}, 나의 지름 ${cm(b)}`;
const overlapAnswer = (over: number, once: number) =>
  `두 번 칠한 곳 ${area(over)}, 한 번만 칠한 곳 ${area(once)}`;
const maxAnswer = (small: number, large: number, total: number) =>
  `지름 ${cm(small)}와 ${cm(large)}, 가장 큰 넓이 합 ${area(total)}`;
const panelAnswer = (r: number, n: number, coverage: number) =>
  `반지름 ${cm(r)}, 원 ${m(n)}개, 인쇄한 넓이 ${area(coverage)}`;

export const circleAreas = [
  family({
    key: "fraction-of-sheet",
    lesson: 4,
    difficulty: "심화하",
    title: "원형 종이의 일부 넓이로 새 원 오리기",
    insight:
      "원주에서 복원한 반지름을 일정한 배로 줄일 때 넓이는 그 배를 두 번 곱한 만큼 줄어든다.",
    prerequisites: ["e6-2-5-2-c3"],
    prompt: `원주가 ${cm("@")}인 원형 종이에서 넓이가 처음 종이의 ${m("\\frac{1}{@}")}인 원 하나를 오린다. 새 원의 반지름과 오리고 남은 종이의 넓이를 구하시오. ${pi}`,
    editions: [
      [50.24, 4],
      [94.2, 9],
      [150.72, 16],
      [87.92, 4],
    ],
    explain([c, divisor]) {
      const d = round(c / 3.14),
        r = d / 2;
      const k = Math.sqrt(divisor),
        next = r / k,
        before = disk(r),
        cut = disk(next);
      const left = round(before - cut);
      return response(
        smallDiskAnswer(next, left),
        mark(
          `원주를 원주율로 나누어 처음 지름 ${cm(`${c}\\div3.14=${d}`)}를 구한다. 처음 반지름은 이 길이의 절반인 ${cm(r)}이다.`,
          "처음 지름을 구했다.",
          "원주를 원주율의 두 배로 나누어 반지름을 바로 구해도 된다.",
          "원주를 원주율로 나눈 값을 반지름으로 보았다.",
        ),
        mark(
          `원의 넓이에는 반지름이 두 번 곱해진다. ${m(`${k}\\times${k}=${divisor}`)}이므로 반지름을 ${m(k)}로 나누어 ${cm(`${r}\\div${k}=${next}`)}로 만들면 넓이가 처음의 ${m(`\\frac{1}{${divisor}}`)}이 된다.`,
          "반지름을 같은 수로 두 번 나눌 때 넓이가 어떻게 바뀌는지 설명했다.",
          "처음 넓이를 분수만큼 줄인 뒤 그 넓이가 되는 반지름을 곱셈으로 찾아도 된다.",
          "반지름을 넓이와 같은 분수만큼으로 줄였다.",
        ),
        mark(
          `처음 넓이는 ${area(`${r}\\times${r}\\times3.14=${before}`)}이고 오린 원의 넓이는 ${area(`${next}\\times${next}\\times3.14=${cut}`)}이다. 따라서 남은 넓이는 ${area(`${before}-${cut}=${left}`)}이다.`,
          "처음 넓이에서 새 원의 넓이를 뺐다.",
          "처음 넓이에서 남는 분수만큼을 직접 곱해도 된다.",
          "원의 넓이 대신 원주의 차를 구했다.",
        ),
      );
    },
    check([c, divisor]) {
      const original = round((100 * c) / 628),
        before = disk(original);
      const r = only(
        range(1, original - 1).filter(
          (r) => divisor * r * r === original * original,
        ),
      );
      return proof(
        smallDiskAnswer(r, round((before * (divisor - 1)) / divisor)),
        [cmResult(2 * original), cm(original)],
        [cmResult(r), m(`\\frac{1}{${divisor}}`)],
        areaResult(round(before - disk(r))),
      );
    },
  }),
  family({
    key: "stamp-coverage-threshold",
    lesson: 4,
    difficulty: "심화하",
    title: "안내판에서 기준 넓이를 채우는 작은 도장",
    insight:
      "직사각형 넓이에서 최소 색칠량을 먼저 구하고, 지름으로 주어진 두 원의 실제 넓이를 그 기준과 비교한다.",
    prerequisites: ["e5-1-6-2-c2", "e6-1-4-4-c3", "e6-2-5-2-c1"],
    prompt: `가로 ${cm("@")}, 세로 ${cm("@")}인 직사각형 안내판 안에 원형 도장을 한 번 찍는다. 두 도장의 지름은 ${cm("@")}와 ${cm("@")}이다. 안내판 전체 넓이의 ${percent("@")} 이상이 칠해지도록, 조건에 맞는 도장 중 지름이 가장 작은 것을 골라야 한다. 어떤 도장을 써야 하는지 정하고 필요한 넓이와 실제 칠해지는 넓이의 차를 구하시오. ${pi}`,
    editions: [
      [20, 16, 10, 14, 40],
      [28, 22, 18, 12, 16],
      [30, 24, 16, 20, 38],
      [24, 157, 24, 20, 12],
    ],
    explain([w, h, a, b, p]) {
      const paper = w * h,
        limit = round((paper * p) / 100);
      const x = disk(a / 2),
        y = disk(b / 2);
      const d = Math.min(...[a, b].filter((n) => disk(n / 2) >= limit));
      const excess = round(disk(d / 2) - limit);
      return response(
        stampAnswer(d, excess),
        mark(
          `안내판의 넓이는 ${area(`${w}\\times${h}=${paper}`)}이다. 이 넓이의 ${percent(p)}인 ${area(`${paper}\\times\\frac{${p}}{100}=${limit}`)} 이상이 칠해져야 한다.`,
          "안내판의 전체 넓이를 구했다.",
          "전체 넓이의 백분의 일에 백분율의 수를 곱해도 된다.",
          "안내판 둘레의 일정한 비율을 기준으로 삼았다.",
        ),
        mark(
          `지름을 각각 반으로 나누면 반지름은 ${cm(a / 2)}와 ${cm(b / 2)}이다. 두 도장으로 칠하는 넓이는 각각 ${area(`${a / 2}\\times${a / 2}\\times3.14=${x}`)}와 ${area(`${b / 2}\\times${b / 2}\\times3.14=${y}`)}이다.`,
          "두 도장의 반지름을 구했거나 한 도장의 넓이를 구했다.",
          "먼저 작은 도장만 계산하고 기준을 넘는지 따져도 된다.",
          "지름을 반으로 나누지 않고 넓이 공식에 넣었다.",
        ),
        mark(
          `기준인 ${area(limit)}와 같거나 큰 값을 고르면 된다. 조건을 만족하는 것 중 가장 작은 도장은 지름 ${cm(d)}이고, 실제로 칠해진 넓이와 기준의 차는 ${area(`${disk(d / 2)}-${limit}=${excess}`)}이다.`,
          "기준과 같아도 됨을 반영해 도장을 바르게 골랐다.",
          "칠해지는 넓이를 전체 넓이로 나누어 백분율로 비교해도 된다.",
          "기준과 같은 도장을 제외했다.",
        ),
      );
    },
    check([w, h, a, b, p]) {
      const inkUnits = (d: number) => (d * d * 314) / 4;
      const target = w * h * p;
      const chosen = [a, b]
        .sort((u, v) => u - v)
        .find((d) => inkUnits(d) >= target)!;
      const diff = (inkUnits(chosen) - target) / 100;
      return proof(
        stampAnswer(chosen, diff),
        [percent(p), areaResult(target / 100)],
        [areaResult(inkUnits(a) / 100), areaResult(inkUnits(b) / 100)],
        [cm(chosen), areaResult(diff)],
      );
    },
  }),
  family({
    key: "area-sum-ratio",
    lesson: 4,
    difficulty: "심화중",
    title: "두 원판의 지름 비와 넓이 합으로 크기 복원",
    insight:
      "지름 비를 반지름 비로 옮겨 각 넓이가 공통으로 쓰는 정사각형 몇 개분인지 구한다.",
    prerequisites: ["e6-2-4-1-c5", "e6-2-5-2-c1"],
    prompt: `가 원판과 나 원판의 지름의 비는 ${m("@:@")}이고, 두 원판의 넓이 합은 ${area("@")}이다. 두 반지름은 센티미터 단위로 자연수이다. 두 원판의 지름을 각각 구하고, 지름의 비와 넓이의 비가 어떻게 다른지 설명하시오. ${pi}`,
    editions: [
      [1, 2, 141.3],
      [2, 3, 653.12],
      [1, 3, 785],
      [3, 4, 314],
    ],
    explain([a, b, total]) {
      const parts = sq(a) + sq(b),
        unitArea = round(total / parts);
      const u = Math.sqrt(round(unitArea / 3.14));
      return response(
        ratioAnswer(2 * a * u, 2 * b * u),
        mark(
          `두 지름을 각각 반으로 나누어도 비는 ${m(`${a}:${b}`)}로 그대로이다. 넓이를 구할 때는 반지름을 두 번 곱하므로, 공통 길이를 한 변으로 한 정사각형이 가에는 ${m(`${a}\\times${a}=${sq(a)}`)}개분, 나에는 ${m(`${b}\\times${b}=${sq(b)}`)}개분 들어간다. 둘에 같은 원주율을 곱하므로 넓이의 비는 ${m(`${sq(a)}:${sq(b)}`)}이다.`,
          "반지름의 비 또는 넓이의 비를 바르게 구했다.",
          "반지름 정사각형을 모눈으로 나누어 넓이 비를 설명해도 된다.",
          "지름 비를 그대로 넓이 비로 사용했다.",
        ),
        mark(
          `넓이 합을 공통 넓이 ${m(parts)}개분으로 보면 한 개분은 ${area(`${total}\\div${parts}=${unitArea}`)}이다. 원주율을 나누면 공통 길이로 만든 정사각형의 넓이는 ${area(`${unitArea}\\div3.14=${sq(u)}`)}이다.`,
          "전체 넓이를 넓이 비의 합으로 나누었다.",
          "두 원판의 넓이를 비례배분하고 각각 넓이 공식으로 되돌려도 된다.",
          "넓이를 지름 비의 합으로 나누었다.",
        ),
        mark(
          `공통 길이는 ${m(`${u}\\times${u}=${sq(u)}`)}를 만족하는 ${cm(u)}이다. 반지름은 각각 ${cm(a * u)}와 ${cm(b * u)}이고 그 두 배인 지름은 ${cm(2 * a * u)}와 ${cm(2 * b * u)}이다.`,
          "공통 길이 또는 두 반지름을 구했다.",
          "각 지름을 구해 처음 비와 두 넓이가 맞는지 확인해도 된다.",
          "구한 반지름을 지름으로 적었다.",
        ),
      );
    },
    check([a, b, total]) {
      const solutions = range(1, 60).flatMap((r) => {
        const t = (r * b) / a;
        return Number.isInteger(t) &&
          314 * (r * r + t * t) === Math.round(total * 100)
          ? [[r, t]]
          : [];
      });
      const [u, v] = only(solutions),
        factor = u / a;
      return proof(
        ratioAnswer(2 * u, 2 * v),
        m(`${a * a}:${b * b}`),
        [areaResult(disk(factor)), areaResult(sq(factor))],
        [cm(2 * u), cm(2 * v)],
      );
    },
  }),
  family({
    key: "shared-ink",
    lesson: 4,
    difficulty: "심화중",
    title: "두 번 찍힌 곳과 한 번만 찍힌 곳의 넓이",
    insight:
      "원판별 넓이의 합과 종이에서 실제 칠해진 넓이를 구별하여 중복해서 센 부분을 찾아낸다.",
    prerequisites: ["e6-2-5-2-c1", "e6-2-5-2-c3"],
    prompt: `원형 스펀지 두 개를 종이에 한 번씩 찍어 두 원의 일부가 겹쳤다. 가 원의 지름은 ${cm("@")}이고 나 원의 원주는 ${cm("@")}이다. 종이에서 색이 묻은 부분을 겹친 곳도 한 번만 세어 재었더니 ${area("@")}였다. 두 번 칠해진 부분과 한 번만 칠해진 부분의 넓이를 각각 구하시오. 재어 얻은 넓이와 계산한 길이는 이 문제에 주어진 값으로 사용한다. ${pi}`,
    editions: [
      [16, 37.68, 270],
      [20, 50.24, 420],
      [12, 62.8, 380],
      [18, 43.96, 340],
    ],
    explain([d, c, visible]) {
      const a = d / 2,
        b = round(c / 3.14) / 2;
      const x = disk(a),
        y = disk(b),
        sum = round(x + y);
      const over = round(sum - visible),
        once = round(visible - over);
      return response(
        overlapAnswer(over, once),
        mark(
          `가의 반지름은 ${cm(`${d}\\div2=${a}`)}이다. 나는 원주를 원주율로 나눈 ${cm(`${c}\\div3.14=${2 * b}`)}가 지름이므로 반지름은 ${cm(b)}이다. 각 반지름을 두 번 곱하고 ${m(3.14)}를 곱하면 가는 ${area(x)}, 나는 ${area(y)}이다.`,
          "두 반지름을 구했거나 한 원의 넓이를 구했다.",
          "지름을 이용해 먼저 지름으로 만든 정사각형 넓이의 사분의 일을 구해도 된다.",
          "나의 원주를 그대로 반지름으로 놓았다.",
        ),
        mark(
          `원의 넓이를 따로 더하면 겹친 곳만 두 번 센다. 따라서 넓이 합 ${area(sum)}에서 종이에 실제 칠해진 넓이 ${area(visible)}를 빼면, 한 번 더 센 부분인 ${area(`${sum}-${visible}=${over}`)}가 나온다.`,
          "두 원의 넓이 합을 구하고 중복이 생김을 설명했다.",
          "종이에 칠해진 넓이에 겹치는 부분 한 개를 더하면 두 원 넓이의 합임을 이용해도 된다.",
          "두 원의 넓이 차를 겹친 부분으로 보았다.",
        ),
        mark(
          `종이에 칠해진 전체에서 두 번 칠해진 부분을 빼면, 한 번만 칠해진 곳은 ${area(`${visible}-${over}=${once}`)}이다.`,
          "칠해진 전체에서 중복 부분을 제외해야 한다고 밝혔다.",
          "두 원 각각에서 겹친 곳을 뺀 후 더해도 된다.",
          "이미 한 번만 센 전체에서 겹친 넓이를 두 번 뺐다.",
        ),
      );
    },
    check([d, c, visible]) {
      const u = disk(d / 2),
        v = disk(round((c * 100) / 628));
      const once = round(2 * visible - u - v);
      const over = round(visible - once);
      return proof(
        overlapAnswer(over, once),
        [area(u), area(v)],
        [areaResult(over), "두 번 센다"],
        areaResult(once),
      );
    },
  }),
  family({
    key: "largest-total-from-diameter-span",
    lesson: 4,
    difficulty: "심화상",
    title: "가로 폭과 테두리 차를 함께 지키는 두 원판",
    insight:
      "지름 합을 반지름 합으로 바꾸고, 원주의 차가 허락하는 정수 반지름 쌍 안에서 넓이 합을 최대로 만든다.",
    prerequisites: ["e6-2-5-2-c4", "e6-2-5-2-c1", "e5-2-1-1-c2"],
    prompt: `크기가 서로 다른 원판 두 장을, 각 중심이 같은 가로선 위에 있게 하여 서로 한 점에서 닿도록 나란히 놓는다. 왼쪽 원판의 맨 왼쪽에서 오른쪽 원판의 맨 오른쪽까지의 가로 길이는 ${cm("@")}이다. 두 원판의 원주 차는 ${cm("@")} 이하이고 두 반지름은 센티미터 단위로 자연수이다. 넓이 합이 가장 큰 두 원판의 지름과 그 넓이 합을 구하시오. ${pi}`,
    editions: [
      [32, 25.12],
      [38, 31.4],
      [44, 44],
      [50, 56.52],
    ],
    explain([span, limit]) {
      const sum = span / 2;
      const trials = range(1, Math.floor((sum - 1) / 2))
        .filter((r) => circ(2 * (sum - 2 * r)) <= limit)
        .map((r) => ({ r, t: sum - r, score: sq(r) + sq(sum - r) }));
      const { r, t, score } = trials.reduce((a, b) =>
        a.score > b.score ? a : b,
      );
      const total = round(score * 3.14);
      return response(
        maxAnswer(2 * r, 2 * t, total),
        mark(
          `두 중심이 가로선 위에 있고 원판이 닿기만 하므로 가로 길이는 두 지름의 합이다. 따라서 반지름 합은 ${cm(`${span}\\div2=${sum}`)}이다.`,
          "가로 길이가 두 지름의 합이라고 설명했다.",
          "접점을 기준으로 양쪽 길이가 각각 한 원판의 지름임을 설명해도 된다.",
          "가로 길이를 두 반지름의 합 그대로 보았다.",
        ),
        mark(
          `지름 차에 같은 원주율을 곱하면 원주 차가 된다. 작은 반지름부터 반지름 합이 ${cm(sum)}인 짝을 조사하면 조건에 맞는 반지름은 ${trials.map(({ r, t }) => `${cm(r)}와 ${cm(t)}`).join(", ")}이다. 더 작은 반지름을 택하면 큰 반지름이 더 커져 원주 차가 ${cm(limit)}를 넘고, 두 반지름이 같으면 크기가 달라야 한다는 조건을 어긴다.`,
          "반지름 합이나 원주 차를 만족하는 짝을 하나 이상 찾았다.",
          "원주 차를 원주율로 나누어 지름 차의 상한을 먼저 구해도 된다.",
          "원주 차의 한계를 반지름 차의 한계로 바로 사용했다.",
        ),
        mark(
          `각 짝의 넓이 합은 두 반지름을 각각 두 번 곱한 값의 합에 ${m(3.14)}를 곱하면 된다. 앞에서 구한 차례로 곱하기 전의 합은 ${trials.map(({ r, t, score }) => m(`${r}\\times${r}+${t}\\times${t}=${score}`)).join(", ")}이다. 가장 큰 값은 ${m(score)}이므로 넓이 합은 ${area(`${score}\\times3.14=${total}`)}이고 두 지름은 ${cm(2 * r)}와 ${cm(2 * t)}이다.`,
          "조건을 만족하는 한 짝 이상의 넓이 합을 구했다.",
          "작은 제곱에서 한 줄을 떼어 큰 제곱으로 옮길수록 넓이 합이 커지는 점을 설명해도 된다.",
          "반지름의 합에만 원주율을 곱해 넓이 합이라고 썼다.",
        ),
      );
    },
    check([span, limit]) {
      const diameters = range(2, span - 2).filter(
        (d) =>
          d % 2 === 0 &&
          2 * d < span &&
          (span - 2 * d) * 314 <= Math.round(limit * 100),
      );
      // With fixed sum, moving one unit from the smaller radius to the larger
      // increases the squared sum, so the smallest feasible diameter wins.
      const small = Math.min(...diameters),
        large = span - small;
      const total = round(disk(small / 2) + disk(large / 2));
      return proof(
        maxAnswer(small, large, total),
        cmResult(span / 2),
        [cm(small / 2), cm(large / 2), cm(limit)],
        [cm(small), cm(large), areaResult(total)],
      );
    },
  }),
  family({
    key: "print-grid-capacity",
    lesson: 4,
    difficulty: "심화상",
    title: "원 개수와 인쇄 넓이를 함께 만족시키는 판",
    insight:
      "지름이 커질수록 배치 수는 줄 수 있으므로 배열의 몫과 원 넓이의 곱을 후보마다 비교한다.",
    prerequisites: ["e6-2-5-2-c1", "e6-2-2-5-c2", "e5-1-6-2-c2"],
    prompt: `가로 ${cm("@")}, 세로 ${cm("@")}인 판에 모두 같은 크기의 원을 찍는다. 원 하나가 들어가는 자리는 한 변이 그 원의 지름인 정사각형 한 칸이다. 판의 가장자리부터 칸을 맞대어 가로줄과 세로줄을 만들고, 들어갈 수 있는 온전한 칸마다 원을 한 개씩 찍는다. 기울이거나 줄을 엇갈려 놓지 않는다. 원의 반지름은 센티미터 단위로 자연수이며 ${cm("@")} 이상 ${cm("@")} 이하이다. 원을 적어도 ${m("@")}개 찍으면서 인쇄한 넓이 합을 가장 크게 하는 반지름, 원의 개수, 넓이 합을 구하시오. ${pi}`,
    editions: [
      [30, 20, 2, 7, 8],
      [35, 28, 3, 7, 8],
      [31, 25, 2, 6, 6],
      [41, 31, 3, 8, 9],
    ],
    explain([w, h, first, last, min]) {
      const layouts = range(first, last).map((r) => {
        const x = Math.floor(w / (r * 2)),
          y = Math.floor(h / (r * 2)),
          n = x * y;
        return { r, x, y, n, score: n * sq(r) };
      });
      const allowed = layouts.filter(({ n }) => n >= min);
      const { r, n, score } = allowed.reduce((a, b) =>
        a.score > b.score ? a : b,
      );
      const coverage = round(score * 3.14);
      return response(
        panelAnswer(r, n, coverage),
        mark(
          `한 칸의 한 변은 지름이므로 반지름의 두 배이다. 가로와 세로를 각각 지름으로 나누어 온전한 몫만 남기고 곱한다. 반지름 순서대로 가능한 칸 수는 ${layouts.map(({ r, x, y, n }) => `${cm(r)}에서 ${m(`${x}\\times${y}=${n}`)}개`).join(", ")}이다.`,
          "한 반지름에서 가로와 세로에 들어가는 칸 수를 구했다.",
          "한 줄씩 지름을 거듭 더해 온전히 들어가는 칸을 세어도 된다.",
          "남는 폭에 원 한 개가 더 들어간다고 했다.",
        ),
        mark(
          `원 ${m(min)}개 이상인 반지름만 남기면 ${allowed.map(({ r }) => cm(r)).join(", ")}이다. 넓이 합에서 공통으로 곱하는 ${m(3.14)}를 빼고 비교하면 ${allowed.map(({ r, n, score }) => m(`${n}\\times${r}\\times${r}=${score}`)).join(", ")}이다.`,
          "조건에 맞는 반지름을 골랐거나 넓이 합을 하나 구했다.",
          "각 원의 넓이부터 구하고 개수를 곱하여 비교해도 된다.",
          "원의 개수가 많을수록 넓이의 합도 반드시 크다고 했다.",
        ),
        mark(
          `곱하기 전의 가장 큰 값은 ${m(score)}이므로 반지름 ${cm(r)}로 ${m(n)}개 찍는다. 원주율을 곱해 인쇄한 전체 넓이를 구하면 ${area(`${score}\\times3.14=${coverage}`)}이다.`,
          "반지름 또는 개수를 바르게 골랐다.",
          "최대인 경우를 골라 원 한 개의 넓이에 개수를 곱해도 된다.",
          "가장 큰 원을 사용하면 넓이 합도 가장 크다고 했다.",
        ),
      );
    },
    check([w, h, first, last, min]) {
      const candidates = range(first, last).map((r) => {
        const columns = range(1, w).filter((n) => n * 2 * r <= w).length;
        const rows = range(1, h).filter((n) => n * 2 * r <= h).length;
        return { r, n: columns * rows, score: columns * rows * r * r };
      });
      const allowed = candidates.filter(({ n }) => n >= min);
      const best = Math.max(...allowed.map(({ score }) => score));
      const { r, n } = only(allowed.filter(({ score }) => score === best));
      return proof(
        panelAnswer(r, n, round(best * 3.14)),
        [cm(r), `=${n}$`],
        allowed.map(({ r }) => cm(r)),
        [cm(r), areaResult(round(best * 3.14))],
      );
    },
  }),
];
