import {
  cm,
  divide,
  family,
  mm,
  ns,
  proof,
  range,
  requireCondition,
  response,
  scored,
  subtractLengths,
  unit,
} from "./shared";

export const sideFamilies = [
  family({
    key: "unit-ledger",
    lesson: 1,
    difficulty: "심화하",
    title: "밀리미터로 적힌 틀의 검사표",
    insight:
      "한 변의 기록을 둘레에서 복원하고 다른 두 변과 같은 단위로 비교한다.",
    prerequisites: [unit],
    prompt:
      "삼각형 모양 틀의 첫째 변은 $@\\,\\mathrm{cm}$, 둘째 변은 $@\\,\\mathrm{mm}$이고 세 변의 길이의 합은 $@\\,\\mathrm{mm}$이다. 셋째 변의 길이를 밀리미터로 구하고, 이 틀에 이등변삼각형과 정삼각형 이름표 중 맞는 것을 모두 붙이는 과정을 쓰시오.",
    editions: [
      [4, 40, 120],
      [5, 46, 146],
      [6, 63, 185],
      [7, 67, 204],
    ],
    explain([a, b, total]) {
      const first = 10 * a;
      const third = total - first - b;
      const names =
        first === b && b === third
          ? "이등변삼각형, 정삼각형"
          : new Set([first, b, third]).size === 2
            ? "이등변삼각형"
            : "붙일 이름표 없음";
      return response(
        `${mm(third)}, ${names}`,
        scored(
          `첫째 변 ${cm(a)}를 ${mm(first)}로 고쳐야 둘레와 같은 단위로 길이를 비교할 수 있다. ${cm(1)}와 ${mm(10)}가 같은 길이이므로 센티미터 수에 열을 곱한다.`,
          "센티미터와 밀리미터의 관계를 썼다.",
          "모든 길이를 센티미터로 바꾸어 비교해도 된다.",
          "다른 단위의 눈금 숫자를 그대로 비교했다.",
        ),
        scored(
          `합 ${mm(total)}에서 첫째와 둘째 변인 ${mm(first)}와 ${mm(b)}를 빼면 셋째 변은 ${mm(third)}이다.`,
          "알고 있는 두 변의 길이를 더했다.",
          "셋째 변에 두 변을 다시 더하여 둘레를 확인해도 된다.",
          "둘레에서 두 변 중 하나만 뺐다.",
        ),
        scored(
          `세 변은 차례로 ${ns([first, b, third])} 밀리미터이다. ${names === "붙일 이름표 없음" ? "서로 같은 길이가 하나도 없어 붙일 이름표가 없다." : names.includes(",") ? "세 변이 모두 같으므로 정삼각형이고, 같은 두 변을 고를 수 있어 이등변삼각형에도 속한다." : "두 변의 길이만 같으므로 이등변삼각형 이름표만 붙인다."}`,
          "같은 변이 있는지 비교했다.",
          "세 변의 길이 기록을 나란히 표시하고 같은 변끼리 묶어도 된다.",
          "정삼각형은 이등변삼각형에 포함되지 않는다고 판단했다.",
        ),
      );
    },
    check([a, b, total]) {
      const lengths = [a * 10, b, total - a * 10 - b];
      const [first, , third] = lengths;
      const distinct = new Set(lengths).size;
      const labels = [
        "이등변삼각형, 정삼각형",
        "이등변삼각형",
        "붙일 이름표 없음",
      ];
      return proof(
        `${mm(third)}, ${labels[distinct - 1]}`,
        mm(first),
        mm(third),
        ns(lengths),
      );
    },
  }),
  family({
    key: "least-trimming",
    lesson: 1,
    difficulty: "심화하",
    title: "한 번 자를 때와 두 번 자를 때",
    insight:
      "한 번 자르는 경우의 최소 간격을 찾고, 세 변을 같게 하는 경우에는 가장 짧은 변이 기준이 됨을 설명한다.",
    prerequisites: [subtractLengths],
    prompt:
      "길이가 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$인 곧은 막대를 이으면 삼각형이 된다. 막대의 길이는 끝을 잘라 줄일 수만 있다. 두 변만 같게 할 때와 세 변을 모두 같게 할 때, 잘라 버리는 전체 길이의 최솟값을 각각 구하시오. 두 변만 같게 할 때는 막대 한 개만 한 번 자르고, 세 변을 같게 할 때는 필요한 만큼 자를 수 있다.",
    editions: [
      [7, 9, 12],
      [8, 12, 15],
      [10, 14, 19],
      [11, 17, 21],
    ],
    explain([a, b, c]) {
      const gaps = [b - a, c - b, c - a];
      const least = Math.min(...gaps);
      const both = gaps[0] + gaps[2];
      return response(
        `두 변만 ${cm(least)}, 세 변 모두 ${cm(both)}`,
        scored(
          `한 개만 자를 때에는 긴 막대를 짧은 막대에 맞춘다. 가운데 것을 가장 짧은 것에 맞추면 ${cm(gaps[0])}, 가장 긴 것을 가운데 것에 맞추면 ${cm(gaps[1])}, 가장 긴 것을 가장 짧은 것에 맞추면 ${cm(gaps[2])}를 자른다.`,
          "한 번 자르는 방법을 한 가지 찾았다.",
          "막대의 길이를 수직선에 표시하고 두 표시의 간격을 비교해도 된다.",
          "짧은 막대를 잘라 긴 막대에 맞출 수 있다고 생각했다.",
        ),
        scored(
          `세 경우 중 가장 적게 자르는 길이는 ${cm(least)}이고, 이 경우 같은 길이의 막대가 정확히 두 개이다.`,
          "두 자르는 길이를 비교했다.",
          "가장 긴 막대와 가장 짧은 막대의 차는 두 이웃한 길이 차의 합이므로 최솟값 후보에서 먼저 제외해도 된다.",
          "길이 차가 가장 큰 두 막대를 먼저 맞췄다.",
        ),
        scored(
          `세 변을 모두 같게 할 때에는 가장 짧은 막대인 ${cm(a)}보다 길 수 없다. 두 막대를 그 길이에 맞추면 ${cm(gaps[0])}와 ${cm(gaps[2])}를 잘라 ${cm(both)}가 되고, 더 짧게 맞추면 버리는 길이가 늘어난다.`,
          "세 막대가 가질 수 있는 가장 긴 공통 길이를 찾았다.",
          "원래 세 막대의 전체 길이에서 정삼각형의 세 변 길이를 빼도 된다.",
          "가운데 막대 길이를 세 변의 기준으로 잡았다.",
        ),
      );
    },
    check([a, b, c]) {
      const cuts = [b - a, c - b, c - a];
      const minimum = [...cuts].sort((x, y) => x - y)[0];
      const all = a + b + c - 3 * a;
      return proof(
        `두 변만 ${cm(minimum)}, 세 변 모두 ${cm(all)}`,
        cuts.map(cm),
        cm(minimum),
        [cm(a), cm(all)],
      );
    },
  }),
  family({
    key: "paired-edge-sums",
    lesson: 1,
    difficulty: "심화중",
    title: "두 변씩 잰 세 기록으로 틀 복원하기",
    insight:
      "세 번의 측정에서 각 변이 두 번씩 포함됨을 찾아 전체 길이를 복원하고 각 변을 따로 되찾는다.",
    prerequisites: [divide],
    prompt:
      "삼각형 틀의 변에 가, 나, 다를 하나씩 적었다. 가와 나의 길이의 합은 $@\\,\\mathrm{cm}$, 나와 다의 합은 $@\\,\\mathrm{cm}$, 다와 가의 합은 $@\\,\\mathrm{cm}$이다. 가, 나, 다의 길이를 차례로 구하고, 같은 길이의 두 변이 있는지와 세 변이 모두 같은지를 각각 설명하시오.",
    editions: [
      [18, 18, 16],
      [16, 18, 18],
      [21, 19, 20],
      [22, 22, 22],
    ],
    explain([ab, bc, ca]) {
      const doubled = ab + bc + ca;
      const total = doubled / 2;
      const lengths = [total - bc, total - ca, total - ab];
      const same = new Set(lengths).size;
      const label =
        same === 1
          ? "세 변이 같음"
          : same === 2
            ? "두 변만 같음"
            : "세 변이 모두 다름";
      return response(
        `${ns(lengths)} 센티미터, ${label}`,
        scored(
          `세 기록을 모두 더하면 ${cm(doubled)}이고 가, 나, 다가 각각 두 번씩 들어 있으므로 실제 세 변의 합은 ${cm(total)}이다. 가, 나, 다를 한 번씩만 세는 길이이다.`,
          "두 번 센 변이 있음을 알아냈다.",
          "각 변을 두 번씩 적어서 짝을 지은 뒤 반으로 나누어도 된다.",
          "세 기록의 합을 그대로 둘레라고 했다.",
        ),
        scored(
          `전체에서 나와 다의 합 ${cm(bc)}를 빼면 가는 ${cm(lengths[0])}이다. 다와 가의 합 ${cm(ca)}를 빼면 나는 ${cm(lengths[1])}이고, 가와 나의 합 ${cm(ab)}를 빼면 다는 ${cm(lengths[2])}이다.`,
          "빠진 한 변을 전체에서 빼서 찾았다.",
          "같은 변을 포함한 두 기록을 서로 빼고 남은 두 변의 차를 이용해도 된다.",
          "가를 찾으면서 가가 포함된 기록을 뺐다.",
        ),
        scored(
          `가, 나, 다가 ${ns(lengths)} 센티미터이므로 ${same === 1 ? "같은 두 변을 고를 수 있고 세 변이 모두 같다." : same === 2 ? "같은 두 변을 고를 수 있으며 세 변까지 같지는 않다." : "어느 두 변을 골라도 길이가 다르다."}`,
          "같은 변이 있는지만 확인했다.",
          "가·나, 나·다, 다·가의 길이를 각각 비교해도 된다.",
          "두 기록이 같다는 사실을 세 변이 모두 같다는 뜻으로 받아들였다.",
        ),
      );
    },
    check([ab, bc, ca]) {
      const a = (ab - bc + ca) / 2;
      const lengths = [a, ab - a, ca - a];
      const labels = ["세 변이 같음", "두 변만 같음", "세 변이 모두 다름"];
      return proof(
        `${ns(lengths)} 센티미터, ${labels[new Set(lengths).size - 1]}`,
        cm(lengths.reduce((sum, v) => sum + v, 0)),
        lengths.map(cm),
        ns(lengths),
      );
    },
  }),
  family({
    key: "one-entry-repair",
    lesson: 1,
    difficulty: "심화중",
    title: "둘레에는 맞았지만 변 한 곳이 틀린 기록",
    insight:
      "원래 둘레가 정하는 보정량을 세 자리 각각에 적용하고 길이 종류가 정확히 두 개인 기록만 고른다.",
    prerequisites: [subtractLengths],
    prompt:
      "삼각형 표지판의 가, 나, 다 변 길이를 차례로 $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$, $@\\,\\mathrm{cm}$라고 옮겨 적었다. 이 중 정확히 한 곳을 잘못 적었으며 실제 세 변의 길이의 합은 $@\\,\\mathrm{cm}$이다. 실제로 길이가 같은 변은 정확히 두 개이다. 어느 변을 얼마로 고칠 수 있는지 가능한 방법을 모두 쓰시오.",
    editions: [
      [8, 10, 12, 32],
      [9, 12, 14, 32],
      [12, 9, 15, 33],
      [14, 10, 12, 34],
    ],
    explain([a, b, c, total]) {
      const old = a + b + c;
      const change = total - old;
      const labels = ["가", "나", "다"];
      const newRows = [a, b, c].map((_, at) =>
        [a, b, c].map((v, i) => v + (i === at ? change : 0)),
      );
      const found = newRows.flatMap((row, i) =>
        new Set(row).size === 2 ? [`${labels[i]} ${cm(row[i])}`] : [],
      );
      return response(
        found.join(", "),
        scored(
          `기록에 적힌 세 수의 합은 ${cm(old)}이다. 실제 합 ${cm(total)}에 맞추려면 틀린 변 하나의 수만 ${cm(Math.abs(change))} ${change > 0 ? "늘려야" : "줄여야"} 한다.`,
          "기록의 세 수를 더했다.",
          "실제 합에서 기록의 합을 빼서 한 곳에 적용할 차를 구해도 된다.",
          "차를 여러 변에 나누어 적용했다.",
        ),
        scored(
          `가만 고치면 ${ns(newRows[0])}, 나만 고치면 ${ns(newRows[1])}, 다만 고치면 ${ns(newRows[2])} 센티미터가 된다. 한 곳만 틀렸으므로 이 세 경우를 확인하면 된다.`,
          "한 곳만 고친 기록을 한 가지 썼다.",
          "세 변을 표의 열로 놓고 열 하나씩만 고쳐도 된다.",
          "둘레를 유지한 채 두 값을 서로 바꿨다.",
        ),
        scored(
          `각 기록에서 같은 길이를 찾으면 가능한 고침은 ${found.join(", ")}이다. 나머지 기록은 세 길이가 서로 달라 조건에 맞지 않는다.`,
          "세 기록 중 한 기록의 같은 두 변을 찾았다.",
          "원래 남는 두 수 중 어느 것과 고친 수가 같은지 직접 비교해도 된다.",
          "세 길이가 다른 기록도 답에 포함했다.",
        ),
      );
    },
    check([a, b, c, total]) {
      const names = ["가", "나", "다"];
      const rows = [
        [total - b - c, b, c],
        [a, total - a - c, c],
        [a, b, total - a - b],
      ];
      const hits = rows.flatMap((row, i) =>
        new Set(row).size === 2 ? [`${names[i]} ${cm(row[i])}`] : [],
      );
      requireCondition(hits.length > 0 && hits.length < 3);
      return proof(
        hits.join(", "),
        cm(Math.abs(total - a - b - c)),
        rows.map(ns),
        hits,
      );
    },
  }),
  family({
    key: "three-slot-kit",
    lesson: 1,
    difficulty: "심화상",
    title: "삼각형 틀 부품의 같은 변을 가장 길게 고르기",
    insight:
      "상자 세 곳에서 하나씩 고르는 선택을 둘레로 줄인 뒤 정확히 두 변이 같은 조합 안에서 공통 길이를 최대로 한다.",
    prerequisites: [subtractLengths],
    prompt:
      "가 상자에는 $@\\,\\mathrm{cm}$와 $@\\,\\mathrm{cm}$ 막대가, 나 상자에는 $@\\,\\mathrm{cm}$와 $@\\,\\mathrm{cm}$ 막대가, 다 상자에는 $@\\,\\mathrm{cm}$와 $@\\,\\mathrm{cm}$ 막대가 있다. 각 상자에서 하나씩 골라 둘레가 $@\\,\\mathrm{cm}$이고 길이가 같은 변이 정확히 두 개인 삼각형을 만든다. 어느 세 막대를 골라도 삼각형은 만들 수 있다. 같은 길이인 두 변을 가능한 한 길게 만들려면 가, 나, 다에서 어떤 막대를 골라야 하는지 근거와 함께 쓰시오.",
    editions: [
      [6, 7, 7, 8, 8, 9, 22],
      [7, 8, 8, 9, 9, 10, 25],
      [8, 9, 9, 10, 10, 11, 29],
      [9, 10, 10, 11, 11, 12, 31],
    ],
    explain([a, b, c, e, f, g, total]) {
      const bySum = [a, b].flatMap((x) =>
        [c, e].flatMap((y) =>
          [f, g].filter((z) => x + y + z === total).map((z) => [x, y, z]),
        ),
      );
      const eligible = bySum.filter((row) => new Set(row).size === 2);
      const common = (row: number[]) =>
        row.find((x, i) => row.indexOf(x) !== i)!;
      const best = [...eligible].sort((x, y) => common(y) - common(x))[0];
      const triple = (row: number[]) => "(" + ns(row) + ")";
      return response(
        `${ns(best)} 센티미터`,
        scored(
          `가와 나의 막대 길이 짝은 ${triple([a, c])}, ${triple([a, e])}, ${triple([b, c])}, ${triple([b, e])} 센티미터이다. 목표 둘레에서 각 짝의 두 길이를 빼면 다에서 필요한 길이가 차례로 ${ns([total - a - c, total - a - e, total - b - c, total - b - e])} 센티미터이다. 다 상자에 그 길이가 있는 조합만 남기면 ${bySum.map(triple).join(", ")} 센티미터이다.`,
          "가와 나의 모든 짝을 만들었다.",
          "여덟 조합의 둘레를 전부 계산한 뒤 맞는 것만 남겨도 된다.",
          "어떤 한 상자에서 두 막대를 골랐다.",
        ),
        scored(
          `같은 길이가 정확히 두 개인 조합은 ${eligible.map(triple).join(", ")} 센티미터이다. 이 조합에서 같은 두 변의 길이는 차례로 ${ns(eligible.map(common))} 센티미터이다.`,
          "둘레가 맞는 조합에서 같은 변이 있는 한 조합을 골랐다.",
          "반복되는 길이에 동그라미를 쳐 두 길이 후보를 비교해도 된다.",
          "세 변이 모두 다른 조합을 남겼다.",
        ),
        scored(
          `두 길이 중 ${cm(common(best))}가 더 길므로 가, 나, 다 순으로 ${ns(best)} 센티미터 막대를 고른다. 둘레 조건과 같은 두 변 조건을 모두 만족하면서 공통 길이가 더 큰 다른 조합은 없다.`,
          "가장 긴 공통 길이를 찾았다.",
          "큰 공통 길이부터 두 막대를 먼저 골라 세 번째 길이의 재고를 확인해도 된다.",
          "같은 두 변의 길이 대신 가장 긴 막대 하나를 비교했다.",
        ),
      );
    },
    check([a, b, c, e, f, g, total]) {
      const matches = [a, b]
        .flatMap((x) => [c, e].map((y) => [x, y, total - x - y]))
        .filter((row) => row[2] === f || row[2] === g);
      const pairs = matches.filter((row) => new Set(row).size === 2);
      const pairValue = ([x, y, z]: number[]) => (x === y || x === z ? x : y);
      const max = Math.max(...pairs.map(pairValue));
      const results = pairs.filter((row) => pairValue(row) === max);
      requireCondition(
        results.length === 1 && pairs.length === 2 && matches.length === 3,
      );
      const [best] = results;
      return proof(`${ns(best)} 센티미터`, matches.map(ns), pairs.map(ns), [
        cm(max),
        ns(best),
      ]);
    },
  }),
  family({
    key: "matched-frame-perimeters",
    lesson: 1,
    difficulty: "심화상",
    title: "정삼각형이 되는 둘레를 피하며 두 틀 맞추기",
    insight:
      "두 틀의 공통 둘레에 상한을 세우고 각 틀이 정삼각형이 되는 값을 따로 제외한 뒤 실제 절단으로 최댓값을 확인한다.",
    prerequisites: [subtractLengths],
    prompt:
      "가 삼각형 틀은 같은 길이의 막대 두 개가 각각 $@\\,\\mathrm{cm}$이고 남은 한 변은 $@\\,\\mathrm{cm}$이다. 나 삼각형 틀은 같은 길이의 막대 두 개가 각각 $@\\,\\mathrm{cm}$이고 남은 한 변은 $@\\,\\mathrm{cm}$이다. 각 틀에서 길이가 다른 한 변만 자연수 센티미터만큼 반드시 잘라 두 둘레를 같게 만든다. 두 틀 모두 같은 길이의 변이 정확히 두 개여야 한다. 같아진 둘레의 최댓값과 두 틀에서 각각 잘라 낼 길이를 구하시오.",
    editions: [
      [8, 12, 9, 10],
      [10, 15, 8, 15],
      [10, 15, 11, 14],
      [12, 17, 13, 15],
    ],
    explain([a, b, c, e]) {
      const p = 2 * a + b;
      const q = 2 * c + e;
      const top = Math.min(p, q) - 1;
      const barred = [3 * a, 3 * c];
      const best = range(Math.max(2 * a, 2 * c) + 1, top)
        .reverse()
        .find((x) => !barred.includes(x))!;
      return response(
        `둘레 ${cm(best)}, 가 ${cm(p - best)}, 나 ${cm(q - best)}`,
        scored(
          `자르기 전 둘레는 가가 ${cm(p)}, 나가 ${cm(q)}이다. 각각 적어도 한 센티미터를 잘라야 하므로 공통 둘레는 ${cm(top)}까지 살펴보면 된다.`,
          "자르기 전 둘레를 구했다.",
          "가와 나의 가장 큰 절단 후 둘레를 먼저 구해 작은 쪽을 상한으로 삼아도 된다.",
          "짧은 틀에서 아무것도 자르지 않아도 된다고 생각했다.",
        ),
        scored(
          `같은 두 변의 길이가 바뀌지 않으므로 가의 둘레가 ${cm(barred[0])}, 나의 둘레가 ${cm(barred[1])}이면 해당 틀은 정삼각형이 된다. 상한인 ${cm(top)}부터 차례로 살피면 ${top === best ? "상한에서 두 제외 값에 모두 해당하지 않는다." : cm(top) + "는 제외 값이고, 그보다 한 센티미터 작은 " + cm(best) + "는 두 제외 값에 모두 해당하지 않는다."}`,
          "두 틀 중 하나에서 정삼각형이 되는 둘레를 찾았다.",
          "세 번째 변이 고정된 두 변과 같아지는 절단 길이를 각 틀에서 제외해도 된다.",
          "공통 둘레가 되면 언제나 두 변만 같다고 판단했다.",
        ),
        scored(
          `가에서 ${cm(p - best)}, 나에서 ${cm(q - best)}를 자르면 남은 한 변은 각각 ${cm(best - 2 * a)}, ${cm(best - 2 * c)}이다. 두 막대 모두 길이가 남고 원래 삼각형의 짧아진 한 변을 두 고정 변의 끝 사이에 이을 수 있으므로 실제 공통 둘레 ${cm(best)}를 만들 수 있다.`,
          "한 틀에서 자르는 길이를 구했다.",
          "두 새 변의 길이를 먼저 구한 다음 원래 막대 길이와의 차이를 기록해도 된다.",
          "한 틀에서만 필요한 절단량을 구했다.",
        ),
      );
    },
    check([a, b, c, e]) {
      const original = [a + a + b, c + c + e];
      const candidates = range(1, b - 1)
        .filter((x) => x !== a && x < 2 * a)
        .flatMap((x) =>
          range(1, e - 1)
            .filter((y) => y !== c && y < 2 * c && 2 * a + x === 2 * c + y)
            .map(() => 2 * a + x),
        );
      const max = Math.max(...candidates);
      const top = Math.min(...original) - 1;
      return proof(
        `둘레 ${cm(max)}, 가 ${cm(original[0] - max)}, 나 ${cm(original[1] - max)}`,
        [...original.map(cm), cm(top)],
        [cm(3 * a), cm(3 * c)],
        [cm(max), ...original.map((p) => cm(p - max))],
      );
    },
  }),
];
