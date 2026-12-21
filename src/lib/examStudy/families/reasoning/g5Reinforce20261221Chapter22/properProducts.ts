import { lcm } from "@/lib/elementary/math";
import {
  adding,
  bounds,
  comparing,
  equalFractions,
  factorPairs,
  family,
  frac,
  fractionForm,
  m,
  mark,
  only,
  proof,
  range,
  raw,
  rectangularArea,
  requireCondition,
  response,
  subtracting,
  tex,
} from "./shared";

const product = (a: number, d: number, b: number, e: number) =>
  m(tex`${raw(a, d)}\times${raw(b, e)}=${raw(a * b, d * e)}`);
const widths = (x: number, d: number, y: number, e: number) =>
  `가로 ${frac(x, d)}미터, 세로 ${frac(y, e)}미터`;
const surplus = (delta: number, d: number) =>
  delta === 0
    ? "약속한 양과 같음"
    : `${frac(Math.abs(delta), d)}제곱미터 ${delta > 0 ? "넘음" : "모자람"}`;
const firstWins = (a: number, b: number, d: number) =>
  `${a > b ? "가" : "나"}가 전체의 ${frac(Math.abs(a - b), d)}만큼 더 많이 기록함`;
const maxArea = (x: number, y: number, d: number) =>
  `${widths(x, d, y, d)}, 넓이 ${frac(x * y, d * d)}제곱미터`;
const sides = (xs: readonly (readonly [number, number])[]) =>
  xs.map(([a, b]) => m(`(${a},${b})`)).join(", ");

export const properProducts = [
  family({
    key: "difference-within-common-sample",
    lesson: 3,
    difficulty: "심화하",
    title: "같은 표본에서 달라진 기록 분량",
    insight:
      "기준이 된 표본이 같을 때 표본 안에서의 차를 먼저 만들고, 그 차가 전체 자료의 얼마인지 곱으로 나타낸다.",
    prerequisites: [subtracting, comparing],
    prompt: tex`두 관찰자가 같은 상자의 표본을 살폈다. 이 표본은 상자 전체의 ${fractionForm}이다. 가는 표본의 ${fractionForm}만큼, 나는 같은 표본의 ${fractionForm}만큼을 각각 기록했다. 누가 더 많이 기록했으며, 두 기록 분량의 차가 상자 전체의 얼마인지 구하시오. 표본 안에서의 차를 먼저 구해 설명하시오.`,
    editions: [
      [3, 5, 2, 7, 4, 7],
      [4, 7, 5, 8, 3, 8],
      [2, 3, 1, 5, 4, 5],
      [5, 8, 3, 10, 2, 10],
    ],
    explain([a, d, b, e, c, f]) {
      const difference = Math.abs(b - c),
        win = b > c ? "가" : "나",
        hi = Math.max(b, c),
        lo = Math.min(b, c);
      return response(
        firstWins(a * b, a * c, d * e),
        mark(
          `두 관찰자가 살핀 표본은 같은 크기이다. 표본 안에서 ${m(raw(hi, e))}가 ${m(raw(lo, f))}보다 크므로 ${win}가 더 많이 기록했다. 표본 안에서 차지하는 분량의 차는 ${m(`${raw(hi, e)}-${raw(lo, f)}=${raw(difference, e)}`)}이다.`,
          "두 분수의 기준이 같은 표본임을 구별했다.",
          "표본을 같은 크기의 조각으로 표시해 차를 세어도 된다.",
          "두 분수의 차를 상자 전체에서 차지하는 차라고 바로 답했다.",
        ),
        mark(
          `표본 하나가 전체의 ${m(raw(a, d))}이므로 기록 분량의 차는 그 표본의 ${m(raw(difference, e))}이다. 전체에서 차지하는 차는 따라서 ${product(a, d, difference, e)}, 즉 ${frac(a * difference, d * e)}이다.`,
          "표본의 분수와 차를 곱하는 식을 세웠다.",
          "전체를 나타내는 조각에서 표본을 표시한 뒤 그 조각을 다시 등분해도 된다.",
          "표본의 분수와 표본 안의 차를 더했다.",
        ),
        mark(
          `각 관찰자의 기록량을 전체에 대한 분수로 직접 고치면 가는 ${product(a, d, b, e)}, 나는 ${product(a, d, c, f)}이다. 같은 분모 ${m(d * e)}에서 분자의 차는 ${m(a * difference)}이므로 앞에서 구한 전체 기준의 차가 맞다.`,
          "두 기록의 기준을 전체로 맞추어 확인했다.",
          "전체가 아니라 표본만을 기준으로 두 기록의 차가 맞는지 되짚어도 된다.",
          "전체 기준으로 바꾼 수와 표본 기준인 수를 서로 뺐다.",
        ),
      );
    },
    check([a, d, b, e, c, f]) {
      requireCondition(e === f && b !== c);
      const x = a * b,
        y = a * c;
      return proof(
        firstWins(x, y, d * e),
        raw(Math.abs(b - c), e),
        product(a, d, Math.abs(b - c), e),
        [raw(x, d * e), raw(y, d * e)],
      );
    },
  }),
  family({
    key: "painted-area-against-promise",
    lesson: 3,
    difficulty: "심화하",
    title: "약속한 색칠 넓이와 실제 띠의 넓이",
    insight:
      "가로와 세로를 나타낸 진분수를 곱해 넓이를 구하고, 약속한 넓이와의 차를 공통 넓이 단위로 읽는다.",
    prerequisites: [rectangularArea, comparing, subtracting],
    prompt: tex`한 변이 $1$미터인 정사각형 벽에서 가로가 ${fractionForm}미터, 세로가 ${fractionForm}미터인 직사각형 안을 모두 칠했다. 담당자는 벽 전체의 ${fractionForm}에 해당하는 넓이를 칠하기로 약속했다. 두 넓이가 같은지 판단하시오. 다르면 어느 쪽이 넓고 몇 제곱미터 차이 나는지 설명하시오.`,
    editions: [
      [3, 4, 2, 5, 1, 3],
      [3, 5, 4, 7, 2, 7],
      [5, 8, 2, 3, 5, 12],
      [4, 7, 3, 5, 2, 5],
    ],
    explain([a, d, b, e, c, f]) {
      const actual = a * b,
        den = d * e,
        x = actual * f,
        y = c * den,
        common = den * f,
        delta = x - y;
      const [u, v] = commonParts(actual, den, c, f);
      return response(
        surplus(delta, common),
        mark(
          `칠한 직사각형의 넓이는 가로와 세로의 길이를 곱한 ${product(a, d, b, e)}제곱미터이다. 벽 전체의 넓이는 ${m(tex`1\times1=1`)}제곱미터이므로 약속한 넓이는 ${m(raw(c, f))}제곱미터이다.`,
          "직사각형의 두 변을 곱하는 식을 세웠다.",
          "벽을 같은 크기의 사각형으로 나누어 칠한 칸을 세어도 된다.",
          "변의 길이 대신 벽의 둘레를 구했다.",
        ),
        mark(
          `칠한 넓이 ${m(raw(actual, den))}와 약속한 넓이 ${m(raw(c, f))}를 통분하면 차례로 ${m(raw(...u))}, ${m(raw(...v))}제곱미터이다. 이제 같은 크기의 넓이 조각을 비교할 수 있다.`,
          "두 넓이를 모두 제곱미터로 나타냈다.",
          "약분한 다음 두 분수의 공통 분모를 구해도 된다.",
          "같은 분모로 바꾸지 않고 분자만 비교했다.",
        ),
        mark(
          `${delta === 0 ? `두 분수가 ${m(raw(...u))}로 같으므로 약속한 넓이만큼 칠했다.` : `두 분자의 차는 ${m(`${Math.max(u[0], v[0])}-${Math.min(u[0], v[0])}=${Math.abs(u[0] - v[0])}`)}이다. 따라서 실제 칠한 넓이는 약속보다 ${frac(Math.abs(delta), common)}제곱미터 ${delta > 0 ? "더 넓다." : "더 좁다."}`}`,
          "실제로 칠한 넓이와 약속한 넓이의 대소를 밝혔다.",
          "두 양을 넓이 눈금으로 같은 기준에 표시해 차를 읽어도 된다.",
          "작은 넓이에서 큰 넓이를 빼고 크고 작음을 반대로 판단했다.",
        ),
      );
    },
    check([a, d, b, e, c, f]) {
      const cells = range(1, d).flatMap((i) =>
        range(1, e).filter((j) => i <= a && j <= b),
      );
      const n = cells.length,
        den = d * e,
        [u, v] = commonParts(n, den, c, f);
      return proof(
        surplus(u[0] - v[0], u[1]),
        product(a, d, b, e),
        [m(raw(...u)), m(raw(...v))],
        u[0] === v[0] ? m(raw(...u)) : frac(Math.abs(u[0] - v[0]), u[1]),
      );
    },
  }),
  family({
    key: "height-from-combined-paint-record",
    lesson: 3,
    difficulty: "심화중",
    title: "같은 폭의 두 띠 중 지워진 높이",
    insight:
      "두 띠의 합에서 높이가 알려진 띠의 곱을 빼고, 나머지 넓이를 한 줄의 넓이로 비교해 다른 띠의 줄 수를 복원한다.",
    prerequisites: [rectangularArea, subtracting, equalFractions],
    prompt: tex`칠판 두 장에 직사각형 색 띠를 하나씩 따로 붙였다. 두 띠의 가로 길이는 모두 ${fractionForm}미터이다. 가 띠의 세로 길이는 $\frac{@}{@}$미터이고 나 띠의 세로는 $\frac{1}{@}$미터 길이의 눈금이 몇 칸인지로 기록했는데 칸 수가 지워졌다. 나 띠의 세로는 $0$미터보다 길고 $1$미터보다 짧다. 두 띠의 넓이를 합하면 ${fractionForm}제곱미터이다. 나 띠의 세로 길이를 구하고 넓이에서 길이를 복원하는 과정을 설명하시오.`,
    editions: [
      [3, 5, 2, 7, 7, 15, 35],
      [4, 7, 3, 8, 8, 28, 56],
      [5, 8, 2, 9, 9, 35, 72],
      [7, 9, 4, 10, 10, 42, 90],
    ],
    explain([a, d, h, e, k, total, f]) {
      const area = total - a * h,
        newRows = area / a;
      return response(
        `${frac(newRows, k)}미터`,
        mark(
          `가 띠에서 가로와 세로를 곱하면 ${product(a, d, h, e)}제곱미터이다. 두 띠의 넓이 합에서 이를 빼면 나 띠의 넓이는 ${m(`${raw(total, f)}-${raw(a * h, d * e)}=${raw(area, f)}`)}제곱미터이다.`,
          "알려진 띠의 가로와 세로를 곱했다.",
          "전체 넓이를 작은 칸을 단위로 바꾸어 가 띠의 칸 수를 빼도 된다.",
          "두 띠의 넓이 합을 나 띠 하나의 넓이로 썼다.",
        ),
        mark(
          `나 띠의 세로 한 눈금만큼의 가로줄 넓이는 ${product(a, d, 1, k)}제곱미터이다. 이 넓이의 분자는 ${m(a)}이고 나 띠 전체 넓이의 분자는 ${m(area)}이므로, 같은 분모에서 가로줄의 수는 ${m(tex`${area}\div${a}=${newRows}`)}줄이다.`,
          "세로 한 눈금에 해당하는 가로줄의 넓이를 구했다.",
          "같은 크기의 작은 칸이 한 줄에 몇 개 놓이는지 세어도 된다.",
          "가로 한 눈금의 길이와 세로 한 눈금의 길이만 곱하고 띠 한 줄의 폭을 반영하지 않았다.",
        ),
        mark(
          `한 줄의 세로 길이가 ${m(raw(1, k))}미터이므로 나 띠의 세로는 ${frac(newRows, k)}미터이다. 이 길이로 계산하면 나 띠의 넓이는 ${product(a, d, newRows, k)}제곱미터가 되어 합과 맞는다. 가로줄을 더 넣으면 넓이가 늘고 빼면 줄므로 다른 칸 수는 맞지 않는다.`,
          "구한 줄 수를 세로 길이로 바꾸었다.",
          "처음의 두 띠 넓이 합을 곱셈으로 다시 계산해도 된다.",
          "줄 수를 그대로 미터 단위의 길이라고 답했다.",
        ),
      );
    },
    check([a, d, h, e, k, total, f]) {
      requireCondition(k === e && f === d * e);
      const rows = only(range(1, k - 1).filter((y) => a * (h + y) === total));
      return proof(
        `${frac(rows, k)}미터`,
        raw(rows * a, f),
        m(tex`${rows * a}\div${a}=${rows}`),
        product(a, d, rows, k),
      );
    },
  }),
  family({
    key: "one-color-only",
    lesson: 3,
    difficulty: "심화중",
    title: "두 투명 띠에서 한 색만 보이는 넓이",
    insight:
      "세로띠와 가로띠가 겹친 곳을 두 번 없애야 정확히 한 색인 곳만 남는다는 점을 이용한다.",
    prerequisites: [rectangularArea, adding, subtracting],
    prompt: tex`한 변이 $1$미터인 정사각형 유리에 가로 길이가 ${fractionForm}미터인 파란 세로띠를 붙였다. 이 띠는 아래 가장자리에서 위 가장자리까지 이어진다. 세로 길이가 ${fractionForm}미터인 노란 가로띠도 붙였다. 이 띠는 왼쪽 가장자리에서 오른쪽 가장자리까지 이어진다. 두 띠는 모두 직사각형이고 유리 밖으로 나가지 않는다. 파랑과 노랑 중 한 색의 띠만 붙어 있는 부분의 넓이를 구하고, 겹친 곳을 어떻게 처리했는지 설명하시오.`,
    editions: [
      [2, 5, 3, 7],
      [3, 8, 2, 5],
      [4, 9, 3, 8],
      [3, 7, 4, 9],
    ],
    explain([a, d, b, e]) {
      const overlap = a * b,
        total = a * e + b * d,
        onlyOne = total - 2 * overlap;
      return response(
        `${frac(onlyOne, d * e)}제곱미터`,
        mark(
          `파란 띠는 세로가 ${m(1)}미터이므로 넓이는 ${m(tex`${raw(a, d)}\times1=${raw(a, d)}`)}제곱미터이다. 노란 띠는 가로가 ${m(1)}미터이므로 넓이는 ${m(tex`1\times${raw(b, e)}=${raw(b, e)}`)}제곱미터이다.`,
          "한 띠의 넓이를 바르게 구했다.",
          "유리를 같은 크기의 칸으로 나누고 각 띠의 칸 수를 세어도 된다.",
          "띠의 너비를 그대로 두 띠의 겹친 넓이라고 보았다.",
        ),
        mark(
          `가로와 세로를 가로지르는 띠가 만나는 곳은 가로 ${m(raw(a, d))}미터, 세로 ${m(raw(b, e))}미터인 직사각형이다. 그 넓이는 ${product(a, d, b, e)}제곱미터이다.`,
          "겹친 부분의 가로와 세로를 밝혔다.",
          "같은 칸의 열 수와 행 수를 곱하여 겹침을 구해도 된다.",
          "두 띠의 넓이를 더해 겹친 넓이라고 했다.",
        ),
        mark(
          `띠의 넓이를 더하면 ${m(`${raw(a * e, d * e)}+${raw(b * d, d * e)}=${raw(total, d * e)}`)}제곱미터이다. 그 합에는 두 색인 곳이 파랑 쪽에 한 번, 노랑 쪽에 한 번 들어 있으므로 두 번 빼야 한다. ${m(`${raw(total, d * e)}-${raw(overlap, d * e)}-${raw(overlap, d * e)}=${raw(onlyOne, d * e)}`)}제곱미터, 즉 ${frac(onlyOne, d * e)}제곱미터이다.`,
          "한 색인 곳만 남기려면 겹침을 두 번 빼야 함을 밝혔다.",
          "파랑만인 넓이와 노랑만인 넓이를 각각 구해 더해도 된다.",
          "겹친 넓이를 한 번만 뺐다.",
        ),
      );
    },
    check([a, d, b, e]) {
      const onlyCells = range(1, d).flatMap((i) =>
        range(1, e).filter((j) => i <= a !== j <= b),
      ).length;
      return proof(
        `${frac(onlyCells, d * e)}제곱미터`,
        [raw(a, d), raw(b, e)],
        raw(a * b, d * e),
        raw(onlyCells, d * e),
      );
    },
  }),
  family({
    key: "largest-window-with-two-edge-limits",
    lesson: 3,
    difficulty: "심화상",
    title: "테두리 길이가 정해진 가장 넓은 창",
    insight:
      "가로 세로의 합을 고정한 뒤 두 방향의 제한으로 눈금 후보들을 빠짐없이 좁히고 넓이의 곱을 비교한다.",
    prerequisites: [rectangularArea, bounds, comparing],
    prompt: tex`전시 상자 앞에 가로와 세로가 각각 $1$미터보다 짧은 직사각형 창을 낸다. 가로와 세로는 모두 $\frac{1}{@}$미터짜리 눈금 몇 칸만큼으로 정하고, 두 길이를 더하면 $\frac{@}{@}$미터이다. 가로는 ${fractionForm}미터 이하, 세로는 ${fractionForm}미터 이하여야 한다. 가장 넓은 창의 가로와 세로, 넓이를 구하고 다른 가능한 눈금과 비교하여 설명하시오.`,
    editions: [
      [10, 12, 10, 7, 10, 8, 10],
      [12, 13, 12, 6, 12, 9, 12],
      [14, 16, 14, 10, 14, 11, 14],
      [16, 19, 16, 8, 16, 14, 16],
    ],
    explain([d, sum, den, wide, dw, tall, dh]) {
      const pairs = range(sum - tall, wide).map((x) => [x, sum - x] as const);
      const best = pairs.reduce((best, p) =>
        p[0] * p[1] > best[0] * best[1] ? p : best,
      );
      return response(
        maxArea(...best, d),
        mark(
          `가로와 세로를 더한 ${m(raw(sum, den))}미터는 ${m(sum)}칸이다. 세로가 ${m(raw(tall, dh))}미터, 즉 ${m(tall)}칸보다 길 수 없으므로 가로는 적어도 ${m(`${sum}-${tall}=${sum - tall}`)}칸이어야 한다. 가로 상한 ${m(raw(wide, dw))}미터는 ${m(wide)}칸이므로 그보다 넓은 가로는 제외한다.`,
          "가로 또는 세로의 제한을 눈금 칸 수로 바꾸었다.",
          "세로의 가능한 눈금부터 정한 뒤 가로의 상한을 적용해도 된다.",
          "두 길이의 합을 둘레 전체로 보았다.",
        ),
        mark(
          `가로 칸 수마다 세로는 전체 ${m(sum)}칸에서 가로를 뺀 만큼이다. 따라서 가로와 세로의 칸 수를 짝지으면 ${sides(pairs)}이고, 각각의 가로와 세로는 모두 ${m(d)}칸보다 짧다.`,
          "가로와 세로가 모두 조건을 만족하는 짝을 일부 구했다.",
          "가로 칸 수를 한 칸씩 늘릴 때 세로 칸 수를 한 칸씩 줄여도 된다.",
          "가로와 세로의 가능한 수를 각각 골라 합을 확인하지 않았다.",
        ),
        mark(
          `모든 넓이는 ${m(raw(1, d * d))}제곱미터짜리 칸으로 셀 수 있다. 가로와 세로 칸 수를 곱하면 ${pairs.map(([x, y]) => m(tex`${x}\times${y}=${x * y}`)).join(", ")}이다. 가장 큰 곱은 ${m(best[0] * best[1])}이므로 ${widths(best[0], d, best[1], d)}인 경우가 가장 넓고, 넓이는 ${frac(best[0] * best[1], d * d)}제곱미터이다.`,
          "후보마다 가로와 세로를 곱해 넓이를 비교했다.",
          "좁은 변을 한 칸 늘리고 긴 변을 한 칸 줄일 때 늘어나는 넓이로 비교해도 된다.",
          "둘레의 합이 같으면 넓이도 같다고 보았다.",
        ),
      );
    },
    check([d, sum, den, wide, dw, tall, dh]) {
      requireCondition(d === den && d === dw && d === dh);
      const trials = range(1, d - 1).flatMap((x) =>
        range(1, d - 1)
          .filter((y) => x + y === sum && x <= wide && y <= tall)
          .map((y) => [x, y] as const),
      );
      const top = Math.max(...trials.map(([x, y]) => x * y));
      const [x, y] = only(trials.filter(([x, y]) => x * y === top));
      requireCondition(trials.length >= 3);
      return proof(
        maxArea(x, y, d),
        [m(`${sum}-${tall}=${sum - tall}`), m(wide)],
        sides(trials),
        [top, frac(top, d * d)],
      );
    },
  }),
  family({
    key: "height-and-width-from-two-area-records",
    lesson: 3,
    difficulty: "심화상",
    title: "칠한 넓이와 오른쪽 빈 띠에서 찾은 길이",
    insight:
      "색칠 넓이의 칸 수를 약수 짝으로 분해한 뒤, 폭의 나머지와 같은 높이로 만드는 빈 직사각형의 두 경계를 적용한다.",
    prerequisites: [rectangularArea, factorPairs, bounds],
    prompt: tex`한 변이 $1$미터인 정사각형 판의 왼쪽 아래 모서리에서 시작하여, 판의 변과 나란하도록 직사각형 하나를 색칠했다. 색칠한 가로는 $\frac{1}{@}$미터의 자연수 배, 세로는 $\frac{1}{@}$미터의 자연수 배이고 두 길이는 모두 $1$미터보다 짧다. 색칠한 넓이는 ${fractionForm}제곱미터이다. 색칠한 부분의 바로 오른쪽부터 판의 오른쪽 변까지, 색칠한 부분과 같은 높이로 본 빈 직사각형의 넓이는 ${fractionForm}제곱미터 이상 ${fractionForm}제곱미터 이하이다. 색칠한 부분의 가로와 세로를 구하시오.`,
    editions: [
      [10, 9, 12, 90, 10, 90, 20, 90],
      [11, 10, 18, 110, 40, 110, 50, 110],
      [12, 11, 20, 132, 20, 132, 33, 132],
      [13, 12, 24, 156, 8, 156, 20, 156],
    ],
    explain([d, e, a, f, lo, g, hi, h]) {
      const candidates = range(1, d - 1)
        .filter((x) => a % x === 0 && a / x < e)
        .map((x) => [x, a / x] as const);
      const [x, y] = only(
        candidates.filter(([x, y]) => (d - x) * y >= lo && (d - x) * y <= hi),
      );
      return response(
        widths(x, d, y, e),
        mark(
          `가로 한 칸과 세로 한 칸을 곱하면 기준 칸의 넓이는 ${product(1, d, 1, e)}제곱미터이다. 색칠한 넓이 ${m(raw(a, f))}제곱미터는 같은 칸 ${m(a)}개와 같다. 따라서 색칠한 가로 칸 수와 세로 칸 수를 곱하면 ${m(a)}가 된다.`,
          "한 칸의 넓이 또는 색칠한 칸 수를 구했다.",
          "가로와 세로가 각각 몇 칸 들어가는지 기준 칸을 세어도 된다.",
          "가로 칸 수와 세로 칸 수를 더해 넓이를 구했다.",
        ),
        mark(
          `가로는 ${m(d)}칸 미만, 세로는 ${m(e)}칸 미만이다. 곱이 ${m(a)}이면서 이 조건도 맞는 가로와 세로의 칸 수는 차례로 ${sides(candidates)}이다. 빈 부분은 판 전체 가로 ${m(d)}칸에서 색칠한 가로를 뺀 만큼의 폭에 색칠한 세로 칸 수를 곱하여 구한다.`,
          "색칠 넓이를 이루는 알맞은 두 칸 수의 짝을 일부 찾았다.",
          "가로 칸 수를 하나씩 늘리며 색칠 넓이를 세로로 채울 수 있는지 보아도 된다.",
          "색칠하지 않은 위쪽 넓이도 오른쪽 빈 넓이에 넣었다.",
        ),
        mark(
          `각 짝의 빈 칸 수는 같은 순서로 ${candidates.map(([i, j]) => m(tex`(${d}-${i})\times${j}=${(d - i) * j}`)).join(", ")}이다. 빈 넓이 ${m(raw(lo, g))}제곱미터 이상 ${m(raw(hi, h))}제곱미터 이하의 조건을 칸 수로 바꾸면 ${m(lo)}칸 이상 ${m(hi)}칸 이하이다. 남은 짝은 ${sides([[x, y]])} 하나뿐이므로 ${widths(x, d, y, e)}이다.`,
          "오른쪽 빈 넓이의 범위를 후보 짝에 적용했다.",
          "빈 넓이와 색칠한 넓이를 합해 높이 전체의 넓이를 먼저 찾을 수도 있다.",
          "빈 넓이의 두 경계 가운데 하나만 확인했다.",
        ),
      );
    },
    check([d, e, a, f, lo, g, hi, h]) {
      requireCondition(d * e === f && f === g && g === h);
      const pairs = range(1, d - 1).flatMap((x) =>
        range(1, e - 1)
          .filter((y) => x * y === a)
          .map((y) => [x, y] as const),
      );
      const [x, y] = only(
        pairs.filter(([, y]) => d * y - a >= lo && d * y - a <= hi),
      );
      requireCondition(
        pairs.some(([, y]) => d * y - a < lo) &&
          pairs.some(([, y]) => d * y - a > hi),
      );
      return proof(widths(x, d, y, e), [raw(1, f), a], sides(pairs), [
        lo,
        hi,
        sides([[x, y]]),
      ]);
    },
  }),
];

function commonParts(a: number, d: number, b: number, e: number) {
  const den = lcm(d, e);
  return [
    [a * (den / d), den],
    [b * (den / e), den],
  ] as const;
}
