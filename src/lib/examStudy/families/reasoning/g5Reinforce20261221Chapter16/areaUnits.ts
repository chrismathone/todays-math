import {
  area,
  cm,
  eq,
  exact,
  family,
  inverse,
  list,
  m,
  only,
  pairs,
  product,
  range,
  rectangleArea,
  remainder,
} from "./shared";

const metre = 10_000;
const kilometre = 1_000_000;
const toMetres = "e3-1-5-2-c2";
const large = "e4-1-1-3-c2";

export const areaUnits = [
  family({
    key: "ledger-carry",
    lesson: 3,
    difficulty: "심화하",
    title: "제곱미터 장부에서 받아내린 면적",
    insight:
      "큰 단위 하나를 작은 단위로 바꾼 뒤 두 기록을 빼고, 남은 양을 두 단위로 다시 정리한다.",
    prerequisites: ["e4-1-1-1-c1", "e4-1-1-2-c1"],
    prompt:
      "공방에 판재가 $@$ m² $@$ cm²만큼 있었다. 이 중 $@$ m² $@$ cm²를 전시에 썼다. 남은 넓이를 m²와 cm²를 함께 써서 나타내시오. 남은 cm² 수는 $10000$보다 작아야 한다. 장부에서 cm² 수만 바로 빼기 어려운 까닭과 넓이를 구한 과정을 설명하시오.",
    editions: [
      [8, 1200, 3, 5700],
      [11, 3000, 2, 8400],
      [14, 2500, 7, 9100],
      [9, 4500, 4, 7300],
    ],
    explain([a, b, c, d]) {
      const whole = a - 1 - c,
        rest = metre + b - d;
      return [
        `${area(whole, "m")} ${area(rest)}`,
        [
          `${area(1, "m")}는 가로와 세로가 각각 ${cm(100)}인 정사각형의 넓이이다. 따라서 ${product(100, 100)}으로 ${area(metre)}와 같다.`,
          "한 제곱미터를 이루는 가로와 세로를 찾았다.",
          "한 줄에 백 칸씩 백 줄임을 세어도 된다.",
          "센티미터로 길이를 바꿀 때처럼 백 배만 했다.",
        ],
        [
          `처음 cm² 부분인 ${area(b)}보다 빼야 할 ${area(d)}가 더 크다. 처음 양에서 ${area(1, "m")}를 cm²로 바꾸면 ${area(a - 1, "m")}와 ${eq(`${b}+${metre}`, b + metre)}에 해당하는 ${area(b + metre)}가 된다.`,
          "cm² 부분이 모자람을 확인했다.",
          "양쪽 원래 면적 전체를 cm²로 바꾸어 한 번에 뺀다.",
          "cm² 수를 큰 수에서 작은 수 순으로 바꾸어 뺐다.",
        ],
        [
          `같은 단위끼리 빼면 m² 부분은 ${eq(`${a - 1}-${c}`, whole)}, cm² 부분은 ${eq(`${b + metre}-${d}`, rest)}이다. cm² 부분이 ${m(metre)}보다 작으므로 ${area(whole, "m")} ${area(rest)}가 알맞다.`,
          "한 단위의 차를 바르게 구했다.",
          `차를 모두 cm²로 구한 뒤 ${m(metre)}씩 묶어 m² 수와 나머지를 쓴다.`,
          "빌려온 뒤에도 원래 m² 수에서 뺐다.",
        ],
      ];
    },
    check([a, b, c, d]) {
      const delta = (a - c) * 100 * 100 + b - d;
      return [
        `${area(Math.floor(delta / 10000), "m")} ${area(delta % 10000)}`,
        [[area(10000)], [area(b + 10000)], [area(delta % 10000)]],
      ];
    },
  }),
  family({
    key: "square-or-split-blocks",
    lesson: 3,
    difficulty: "심화하",
    title: "한 제곱킬로미터와 두 시험림",
    insight:
      "길이의 혼합 단위를 먼저 맞추어 직사각형 두 곳을 계산하고, 제곱킬로미터 기준과 비교한다.",
    prerequisites: [toMetres, rectangleArea],
    prompt:
      "가 시험림은 가로가 $1$ km $@$ m, 세로가 $@$ m인 직사각형이다. 나 시험림은 가로 $@$ m, 세로 $@$ m인 직사각형이다. 두 시험림은 서로 겹치지 않는다. 두 곳을 합한 넓이는 $1$ km²보다 넓은지 좁은지 판단하고, 두 넓이의 차를 m²로 구하시오.",
    editions: [
      [200, 500, 400, 800],
      [300, 600, 400, 700],
      [100, 700, 500, 600],
      [400, 400, 350, 900],
    ],
    explain([part, a, b, c]) {
      const first = (1000 + part) * a,
        second = b * c,
        sum = first + second,
        more = sum > kilometre;
      return [
        `${more ? "더 넓음" : "더 좁음"}, 차 ${area(Math.abs(sum - kilometre), "m")}`,
        [
          `가의 가로는 ${eq(`1000+${part}`, 1000 + part)}로 ${m(1000 + part)} m이다. 가로와 세로를 모두 m로 두고 곱하면 가의 넓이는 ${product(1000 + part, a)}로 ${area(first, "m")}이다.`,
          "가의 가로를 m로 나타냈다.",
          "가를 가로가 천 미터인 곳과 나머지 부분으로 나누어 각각 곱한다.",
          "길이가 천 미터인 부분을 빼고 곱했다.",
        ],
        [
          `나의 넓이는 ${product(b, c)}로 ${area(second, "m")}이다. 겹치지 않으므로 둘을 합한 넓이는 ${eq(`${first}+${second}`, sum)}에 해당하는 ${area(sum, "m")}이다.`,
          "나의 넓이를 구했다.",
          "두 넓이를 따로 구한 뒤 합의 크기를 비교한다.",
          "두 곳이 겹친다고 보고 한쪽 넓이를 뺐다.",
        ],
        [
          `${area(1, "km")}의 한 변은 ${m(1000)} m이므로 넓이는 ${product(1000, 1000)}에 해당하는 ${area(kilometre, "m")}이다. 두 곳의 합이 이보다 ${more ? "크다" : "작다"}. 큰 쪽에서 작은 쪽을 빼면 ${eq(`${Math.max(sum, kilometre)}-${Math.min(sum, kilometre)}`, Math.abs(sum - kilometre))}로 차는 ${area(Math.abs(sum - kilometre), "m")}이다.`,
          "비교 기준을 제곱미터로 바꾸었다.",
          "각 시험림의 넓이를 제곱킬로미터 기준과 차례로 비교한다.",
          "제곱킬로미터에 천만 곱해 제곱미터로 바꾸었다.",
        ],
      ];
    },
    check([x, a, b, c]) {
      const total = 1000 * a + x * a + b * c;
      const diff = total - 1000 * 1000;
      return [
        `${diff > 0 ? "더 넓음" : "더 좁음"}, 차 ${area(Math.abs(diff), "m")}`,
        [
          [area(1000 * a + x * a, "m")],
          [area(total, "m")],
          [area(Math.abs(diff), "m")],
        ],
      ];
    },
  }),
  family({
    key: "missing-area-digit",
    lesson: 3,
    difficulty: "심화중",
    title: "두 기록 사이에서 되찾은 면적 숫자",
    insight:
      "단위를 같게 맞춘 범위에 한 자리씩 뛰어 세는 끊긴 기록을 대조한다.",
    prerequisites: ["e4-1-1-2-c1", "e4-1-1-7-c2"],
    prompt:
      "가 판의 전체 넓이는 $@$ m²보다 크며 $@$ m² $@$ cm²보다 작다. 손상된 장부에는 가 판의 넓이가 제곱센티미터 단위로 □$@$이라고 적혀 있다. □는 왼쪽 맨 앞에서 지워진 숫자 한 자리이고, 그 오른쪽에 보이는 수는 네 자리이다. □에 들어갈 숫자와 넓이를 구하고 양쪽 기록을 모두 확인하시오.",
    editions: [
      [2, 3, 1000, 2600],
      [4, 5, 2200, 4500],
      [6, 7, 2000, 4700],
      [7, 8, 1500, 3250],
    ],
    explain([l, h, extra, end]) {
      const low = l * metre,
        high = h * metre + extra;
      const digits = range(1, 9);
      const above = digits.filter((d) => d * metre + end > low);
      const hit = only(above.filter((d) => d * metre + end < high));
      return [
        `□는 ${m(hit)}, 넓이 ${area(hit * metre + end)}`,
        [
          `${area(1, "m")} 안에는 ${m(100)}칸씩 ${m(100)}줄이 들어가 ${product(100, 100)}칸이다. 따라서 작은 쪽 기록은 ${product(l, metre)}에 해당하는 ${area(low)}이고 큰 쪽은 ${eq(`${h}\\times${metre}+${extra}`, high)}에 해당하는 ${area(high)}이다.`,
          "한쪽 경계를 cm²로 바꾸었다.",
          "큰 기록에서 m² 부분만 cm²로 묶어 합한다.",
          "오른쪽의 cm²를 m²처럼 만 배 했다.",
        ],
        [
          `□는 다섯 자리 수의 만의 자리이므로 ${m(1)}부터 ${m(9)}까지 들어갈 수 있다. □가 하나 늘 때 넓이는 ${area(metre)}만큼 늘어난다. ${area(low)}보다 커지는 자리는 ${list(above)}이다.`,
          "지워진 자리의 값이 만 단위임을 찾았다.",
          "작은 쪽 기록을 넘는 첫 후보를 찾고 이후 후보가 계속 커짐을 이용한다.",
          "만의 자리 숫자를 천의 자리처럼 계산했다.",
        ],
        [
          `이 후보에서 ${area(high)}보다 작은 것은 ${m(hit)}을 넣은 ${area(hit * metre + end)}이다. ${m(hit + 1)}을 넣으면 ${area((hit + 1) * metre + end)}가 되어 큰 기준을 넘고 더 큰 숫자도 모두 넘는다. 따라서 적합한 숫자는 하나이다.`,
          "찾은 값이 큰 기준을 넘지 않음을 확인했다.",
          "양쪽 기록 사이에 드는 각 후보를 하나씩 대조한다.",
          "작은 기준만 넘는 후보를 전부 답으로 보았다.",
        ],
      ];
    },
    check([l, h, e, s]) {
      const below = range(1, 9)
        .map((digit) => digit * 10000 + s)
        .filter((x) => x > 100 * 100 * l);
      const x = only(below.filter((x) => x < 100 * 100 * h + e));
      return [
        `□는 ${m(Math.floor(x / 10000))}, 넓이 ${area(x)}`,
        [
          [area(l * 10000), area(h * 10000 + e)],
          [list(below.map((x) => Math.floor(x / 10000)))],
          [area(x)],
        ],
      ];
    },
  }),
  family({
    key: "equal-forest-shares",
    lesson: 3,
    difficulty: "심화중",
    title: "같은 넓이로 나누기로 한 보호 구역",
    insight:
      "보호 구역에서 빠지는 공통 몫을 먼저 제외하고, 동서 구역의 기존 넓이 차를 이전할 넓이로 바꾼다.",
    prerequisites: [large, inverse],
    prompt:
      "서쪽과 동쪽을 합한 보호 구역의 넓이는 $@$ km²이다. 그중 두 구역의 경계에 있는 공동 길 $@$ m²는 나누지 않는다. 공동 길을 뺀 현재 서쪽의 넓이는 $@$ km² $@$ m²이고 나머지가 동쪽이다. 공동 길을 그대로 둔 채 동서 넓이를 같게 만들려면 어느 쪽에서 다른 쪽으로 몇 m²를 옮겨야 하는지 구하시오. 넓이만 고려한다.",
    editions: [
      [3, 400000, 1, 480000],
      [4, 200000, 1, 700000],
      [5, 600000, 2, 450000],
      [6, 400000, 2, 360000],
    ],
    explain([total, path, wkm, wm]) {
      const net = total * kilometre - path,
        w = wkm * kilometre + wm,
        e = net - w,
        mid = net / 2,
        amount = Math.abs(w - mid);
      return [
        `${w > e ? "서쪽에서 동쪽" : "동쪽에서 서쪽"}으로 ${area(amount, "m")}`,
        [
          `${area(1, "km")}의 가로와 세로는 각각 ${m(1000)} m이고 ${product(1000, 1000)}만큼의 제곱미터가 들어간다. 공동 길을 빼고 나눌 넓이는 ${eq(`${total}\\times${kilometre}-${path}`, net)}로 ${area(net, "m")}이다.`,
          "전체 넓이를 m²로 바꾸었다.",
          "공동 길이 차지하는 넓이를 먼저 전체에서 따로 표시한다.",
          "두 구역의 넓이 차에 공동 길을 더했다.",
        ],
        [
          `서쪽은 ${eq(`${wkm}\\times${kilometre}+${wm}`, w)}에 해당하는 ${area(w, "m")}이고 동쪽은 ${eq(`${net}-${w}`, e)}에 해당하는 ${area(e, "m")}이다. 둘의 넓이가 같아지면 각 구역은 ${eq(`${net}\\div2`, mid)}에 해당하는 ${area(mid, "m")}씩 갖는다.`,
          "구역의 원래 넓이나 같아졌을 때의 넓이를 구했다.",
          "서쪽 넓이의 두 배를 구해 나눌 전체와 비교한다.",
          "공동 길을 포함한 전체를 그대로 반으로 나누었다.",
        ],
        [
          `큰 구역은 ${w > e ? "서쪽" : "동쪽"}이다. 이 구역에서 목표 넓이보다 큰 부분만 옮기면 ${eq(`${Math.max(w, e)}-${mid}`, amount)}로 ${area(amount, "m")}를 옮긴다. 한쪽에서 준 넓이만큼 다른 쪽이 받으므로 두 구역이 모두 목표에 이른다.`,
          "옮기는 방향을 바르게 찾았다.",
          "넓이 차에서 옮긴 양이 양쪽에 한 번씩 반영되므로 차를 반으로 나눈다.",
          "큰 구역과 작은 구역의 차 전체를 옮겼다.",
        ],
      ];
    },
    check([n, p, a, b]) {
      const whole = n * 1000 * 1000 - p,
        west = a * 1000 * 1000 + b,
        east = whole - west;
      const x = Math.abs(west - east) / 2;
      return [
        `${west > east ? "서쪽에서 동쪽" : "동쪽에서 서쪽"}으로 ${area(x, "m")}`,
        [
          [area(whole, "m")],
          [area(east, "m"), area(whole / 2, "m")],
          [area(x, "m")],
        ],
      ];
    },
  }),
  family({
    key: "two-zone-ledgers",
    lesson: 3,
    difficulty: "심화상",
    title: "면적 합이 같은 두 종류 구역의 조합",
    insight:
      "제곱킬로미터를 일정한 작은 묶음으로 바꾼 뒤, 구역 수 제한으로 큰 구역 수와 작은 구역 수의 짝을 거른다.",
    prerequisites: [large, exact, remainder],
    prompt:
      "큰 구역 하나의 넓이는 $@$ km²이고 작은 구역 하나의 넓이는 $@$ m²이다. 두 종류 구역을 한 곳 이상씩 골라 서로 겹치지 않게 모으면 넓이가 정확히 $@$ m²이다. 고를 수 있는 구역은 모두 $@$곳을 넘지 않는다. (큰 구역 수, 작은 구역 수)의 가능한 짝을 모두 구하고 까닭을 설명하시오.",
    editions: [
      [1, 250000, 3500000, 9],
      [1, 400000, 5200000, 9],
      [2, 500000, 7500000, 10],
      [1, 300000, 7100000, 16],
    ],
    explain([big, small, total, limit]) {
      const largeArea = big * kilometre,
        max = Math.floor((total - 1) / largeArea);
      const largeCounts = range(1, max);
      const exactPairs = largeCounts
        .filter((x) => (total - largeArea * x) % small === 0)
        .map((x) => [x, (total - largeArea * x) / small]);
      const valid = exactPairs.filter(([x, y]) => x + y <= limit);
      return [
        `${pairs(valid)}`,
        [
          `${m(1000)} m를 가로와 세로에 써서 ${product(1000, 1000)}으로 ${area(1, "km")}를 ${area(kilometre, "m")}로 바꾼다. 따라서 큰 구역 하나는 ${product(big, kilometre)}로 ${area(largeArea, "m")}이다. 큰 구역이 ${m(max + 1)}곳이면 ${product(max + 1, largeArea)}가 되어 작은 구역을 둘 틈이 없다. 큰 구역은 ${list(largeCounts)}곳에서 찾는다.`,
          "큰 구역 하나의 넓이를 제곱미터로 바꾸었다.",
          "작은 구역을 한 곳 먼저 남긴 뒤 큰 구역을 몇 곳 둘 수 있는지 구한다.",
          "큰 구역만으로 가득 채우는 경우도 센다.",
        ],
        [
          `큰 구역 수마다 남겨야 할 넓이는 같은 순서로 ${list(largeCounts.map((x) => total - largeArea * x))} m²이다. 이를 작은 구역 넓이 ${area(small, "m")}로 나누어 나머지가 없는 것만 고른다. 그렇게 얻은 짝은 ${pairs(exactPairs)}이다.`,
          "한 후보의 남은 넓이가 나누어떨어지는지 확인했다.",
          "작은 구역 넓이의 배수 목록과 남는 넓이 목록을 비교한다.",
          "작은 구역 수를 어림해 맞춘 짝도 포함한다.",
        ],
        [
          `이제 각각의 총 구역 수는 ${list(exactPairs.map(([x, y]) => x + y))}곳이다. 제한인 ${m(limit)}곳을 넘지 않는 짝은 ${pairs(valid)}이며 이 짝들은 두 종류를 모두 포함한다.`,
          "한 짝의 구역 수가 너무 많은지 확인했다.",
          "큰 구역을 쓰고 남은 자리 수와 작은 구역 수를 비교한다.",
          "작은 구역 수만 제한과 비교한다.",
        ],
      ];
    },
    check([k, s, total, cap]) {
      const b = k * 1000 * 1000;
      const matches = range(1, Math.floor((total - 1) / b)).flatMap((x) =>
        range(1, Math.floor(total / s))
          .filter((y) => b * x + s * y === total)
          .map((y) => [x, y]),
      );
      const ok = matches.filter(([x, y]) => x + y <= cap);
      return [pairs(ok), [[area(b, "m")], [pairs(matches)], [pairs(ok)]]];
    },
  }),
  family({
    key: "largest-reserved-square",
    lesson: 3,
    difficulty: "심화상",
    title: "비워 둘 넓이를 지키는 가장 큰 정사각형",
    insight:
      "두 제곱 단위를 통일하여 넓이 창을 만들고, 자연수 눈금 정사각형의 넓이를 비교해 최댓값을 정한다.",
    prerequisites: [rectangleArea, "e5-1-6-2-c3", "e4-1-1-7-c2"],
    prompt:
      "정사각형 원단 한 장을 만드는 데 쓸 수 있는 재료의 전체 넓이가 $@$ m² $@$ cm²이다. 한 변은 $@$ cm의 자연수 배로 정하고, 버리는 부분 없이 잘라 이어 쓸 수 있다. 남은 원단은 수선용으로 적어도 $@$ cm²여야 하고 보관할 분량이 $@$ cm²를 넘으면 안 된다. 가장 큰 정사각형의 한 변과 실제 남기는 넓이를 구하고 바로 다음 눈금에서 안 되는 까닭을 설명하시오.",
    editions: [
      [2, 8000, 20, 2400, 12400],
      [3, 9000, 25, 2000, 18000],
      [4, 4400, 30, 3800, 17500],
      [5, 1000, 20, 3000, 14000],
    ],
    explain([metres, extra, tick, min, max]) {
      const total = metres * metre + extra,
        low = total - max,
        high = total - min;
      const choices = range(1, Math.floor(Math.sqrt(total) / tick))
        .map((k) => k * tick)
        .filter((x) => x * x >= low && x * x <= high);
      const side = choices[choices.length - 1],
        rest = total - side * side,
        next = side + tick;
      return [
        `한 변 ${cm(side)}, 남긴 넓이 ${area(rest)}`,
        [
          `${area(1, "m")}는 ${product(100, 100)}을 써서 ${area(metre)}이다. 따라서 전체 넓이는 ${eq(`${metres}\\times${metre}+${extra}`, total)}에 해당하는 ${area(total)}이다.`,
          "m² 부분을 cm²로 바꾸었다.",
          "천 칸이나 백 칸이 아니라 백 칸씩 백 줄을 센다.",
          "두 단위의 앞 수를 그대로 더했다.",
        ],
        [
          `남기는 넓이가 많을수록 잘라 가는 정사각형은 작아진다. 정사각형의 넓이는 ${eq(`${total}-${max}`, low)}에 해당하는 ${area(low)}부터 ${eq(`${total}-${min}`, high)}에 해당하는 ${area(high)}까지여야 한다. 한 변은 ${cm(tick)}씩 늘리며 그 수를 자기 자신과 곱한다. 이 범위에 들어오는 한 변은 ${list(choices)} cm이다.`,
          "정사각형이 가질 한쪽 넓이 제한을 구했다.",
          "눈금별로 자른 뒤 남는 넓이를 직접 대조한다.",
          "남겨야 할 넓이의 범위를 정사각형 자체에 그대로 적용했다.",
        ],
        [
          `그중 가장 긴 ${cm(side)}의 넓이는 ${product(side, side)}이고 남는 넓이는 ${eq(`${total}-${side * side}`, rest)}로 ${area(rest)}이다. 다음 ${cm(next)}의 정사각형은 ${product(next, next)}로 허용하는 최대 넓이 ${area(high)}보다 크다. 눈금이 더 커지면 넓이가 더 커져서 역시 만들 수 없다.`,
          "고른 눈금이 조건을 만족함을 확인했다.",
          "현재 눈금과 바로 다음 눈금에서 남는 넓이를 기준과 비교한다.",
          "더 큰 눈금의 정사각형을 검사하지 않았다.",
        ],
      ];
    },
    check([a, b, d, min, max]) {
      const total = a * 100 * 100 + b;
      const choices = range(1, Math.floor(total / d))
        .map((k) => k * d)
        .filter((s) => total - s * s >= min && total - s * s <= max);
      const side = Math.max(...choices),
        rest = total - side * side;
      return [
        `한 변 ${cm(side)}, 남긴 넓이 ${area(rest)}`,
        [
          [area(total)],
          [area(total - max), area(total - min), list(choices)],
          [area(rest), cm(side + d)],
        ],
      ];
    },
  }),
];
