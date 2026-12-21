import {
  angleType,
  degree,
  degrees,
  degreeUnit,
  family,
  num,
  numbers,
  only,
  proof,
  range,
  requireCondition,
  rightAngle,
  solution,
  sum,
  tex,
} from "./shared";

const eq = num;
const kind = (angle: number) =>
  angle === 180 ? "어느 쪽도 아님" : angleType(angle);
const kinds = (values: readonly number[]) =>
  [...new Set(values.map(kind))].join("·");
const pairList = (rows: readonly (readonly number[])[]) =>
  rows.map((row) => `(${degrees(row)})`).join(", ");
const integerSpan = (a: number, b: number) =>
  a === b ? degree(a) : `${degree(a)}부터 ${degree(b)}까지`;

export const classificationFamilies = [
  family(3, {
    key: "safe-category-labels",
    difficulty: "심화하",
    title: "정확한 각도를 공개하지 않는 안내표",
    insight:
      "숫자 한 개를 읽는 대신 가능한 범위 전체에서 직각과 반원 경계를 지나가는지 확인한다.",
    prerequisites: [degreeUnit, rightAngle],
    prompt: tex`비밀 각 가와 나의 크기는 각각 자연수 도이다. 가는 $@^\circ$부터 $@^\circ$ 사이, 나는 $@^\circ$부터 $@^\circ$ 사이이고 각 범위의 양 끝 각도도 가능하다. 각마다 가능한 이름을 모두 쓰시오. 이름은 예각, 직각, 둔각으로 쓰고 이 세 가지 중 어디에도 들어가지 않는 값이 있으면 그 값도 쓰시오.`,
    editions: [
      [84, 90, 92, 104],
      [52, 69, 176, 180],
      [87, 94, 179, 180],
      [78, 88, 90, 97],
    ],
    explain([a, b, c, d]) {
      const va = range(a, b),
        vb = range(c, d);
      const describe = (xs: readonly number[]) =>
        [...new Set(xs.map(kind))]
          .map((type) => {
            const matching = xs.filter((x) => kind(x) === type);
            return `${integerSpan(matching[0], matching[matching.length - 1])}는 ${type}`;
          })
          .join(", ");
      const outside = [
        va.includes(180) ? "가" : "",
        vb.includes(180) ? "나" : "",
      ].filter(Boolean);
      return solution(
        `가 ${kinds(va)}, 나 ${kinds(vb)}${outside.length ? `, 어디에도 들지 않는 값 ${outside.join("·")} ${degree(180)}` : ""}`,
        [
          "영 도보다 크고 $90^\\circ$보다 작으면 예각이다. $90^\\circ$는 직각이고, 그보다 크면서 $180^\\circ$보다 작은 각은 둔각이다.",
          "직각과 둔각의 경계를 구분했다.",
          "종이의 직각과 곧게 편 각을 기준으로 나누어도 된다.",
          "둔각에 곧게 편 각도 포함했다.",
        ],
        [
          `가의 양 끝을 포함하여 기준과 대조하면 ${describe(va)}에 해당한다. 이 범위 밖의 각도는 가가 될 수 없다.`,
          "가의 구간에 들어 있는 경계를 확인했다.",
          "가의 자연수 도를 차례대로 써도 된다.",
          "양 끝에 있는 값은 빼야 한다고 보았다.",
        ],
        [
          `나도 양 끝을 포함한다. ${describe(vb)}에 해당한다. 곧게 편 $180^\\circ$는 둔각의 기준에서 빠지므로 범위에 들어 있는 경우 따로 쓴다.`,
          "나에서 실제로 가능한 이름과 경계의 값을 구했다.",
          "영 도, 직각, 곧게 편 각 중 어떤 기준이 나의 구간에 있는지 보아도 된다.",
          "가능한 값 하나만 골라 나 전체에 적용했다.",
        ],
      );
    },
    check([a, b, c, d]) {
      requireCondition(
        0 < a && a <= b && b <= 180 && 0 < c && c <= d && d <= 180,
      );
      const types = [
        [1, 89, "예각"],
        [90, 90, "직각"],
        [91, 179, "둔각"],
        [180, 180, "어느 쪽도 아님"],
      ] as const;
      const labels = (lo: number, hi: number) =>
        types
          .filter(([x, y]) => lo <= y && x <= hi)
          .map(([, , label]) => label)
          .join("·");
      const outside = [b === 180 ? "가" : "", d === 180 ? "나" : ""].filter(
        Boolean,
      );
      return proof(
        `가 ${labels(a, b)}, 나 ${labels(c, d)}${outside.length ? `, 어디에도 들지 않는 값 ${outside.join("·")} ${degree(180)}` : ""}`,
        "90^\\circ",
        degree(a),
        degree(c),
      );
    },
  }),
  family(3, {
    key: "missing-category-tally",
    difficulty: "심화하",
    title: "분류표에서 빠진 한 각",
    insight:
      "이미 읽은 각을 종류별로 세고, 전체 분류 수에서 남는 종류와 가려진 각의 범위를 함께 적용한다.",
    prerequisites: [degreeUnit, rightAngle],
    prompt: tex`각도 카드는 네 장이다. 읽을 수 있는 세 장에는 $@^\circ$, $@^\circ$, $@^\circ$가 적혀 있다. 가려진 한 장은 $@^\circ$부터 $@^\circ$까지의 자연수 도 가운데 하나이다. 양 끝 값도 가능하다. 분류표에는 전체 카드가 예각 $@$장, 직각 $@$장, 둔각 $@$장이라고 적혀 있다. 가려진 카드의 종류와 가능한 각도의 범위를 구하시오.`,
    editions: [
      [25, 90, 123, 83, 96, 2, 1, 1],
      [16, 72, 153, 86, 101, 2, 1, 1],
      [17, 31, 90, 86, 97, 2, 1, 1],
      [109, 90, 172, 81, 95, 1, 1, 2],
    ],
    explain([a, b, c, lo, hi, acute, right, obtuse]) {
      const visible = [a, b, c],
        choices = ["예각", "직각", "둔각"];
      const remaining = [acute, right, obtuse].map(
        (n, i) => n - visible.filter((x) => kind(x) === choices[i]).length,
      );
      const label = choices[remaining.indexOf(1)];
      const values = range(lo, hi).filter((x) => kind(x) === label);
      return solution(
        `${label}, ${integerSpan(values[0], values[values.length - 1])}`,
        [
          `보이는 세 장을 $90^\\circ$와 비교하면 ${visible.map((x) => `${degree(x)}는 ${kind(x)}`).join(", ")}이다. $90^\\circ$인 카드는 예각이나 둔각에 넣지 않는다.`,
          "세 카드의 종류를 판정했다.",
          "분류의 기준에 맞춰 세 장을 나란히 놓아도 된다.",
          "직각을 예각으로 세었다.",
        ],
        [
          `전체 예각, 직각, 둔각 수에서 보이는 카드 수를 각각 빼면 차례로 ${numbers(remaining)}장이다. 빠진 카드는 한 장이고 ${label}에만 한 장이 남으므로 종류가 정해진다.`,
          "종류마다 전체 수에서 보이는 수를 뺐다.",
          "전체 분류표에서 읽은 카드마다 표시 한 개를 지워도 된다.",
          "보이는 카드가 가장 많은 종류를 답으로 골랐다.",
        ],
        [
          `주어진 범위 ${integerSpan(lo, hi)}에서 ${label}에 해당하는 값만 살피면 ${integerSpan(values[0], values[values.length - 1])}이다. 이 범위 안의 자연수 도는 모두 그 종류이고 범위 밖의 값은 두 조건 중 하나를 벗어난다.`,
          "남은 종류와 주어진 범위를 모두 적용했다.",
          "주어진 양 끝과 직각을 수직선 위에 표시해도 된다.",
          "종류만 밝혀 놓고 제시된 범위를 확인하지 않았다.",
        ],
      );
    },
    check([a, b, c, lo, hi, acute, right, obtuse]) {
      const values = range(lo, hi).filter((x) => {
        const angles = [a, b, c, x];
        return (
          angles.filter((y) => y > 0 && y < 90).length === acute &&
          angles.filter((y) => y === 90).length === right &&
          angles.filter((y) => y > 90 && y < 180).length === obtuse
        );
      });
      const label = only([...new Set(values.map(kind))]);
      const min = Math.min(...values),
        max = Math.max(...values);
      return proof(
        `${label}, ${integerSpan(min, max)}`,
        degree(a),
        label,
        integerSpan(min, max),
      );
    },
  }),
  family(3, {
    key: "three-envelope-choice",
    difficulty: "심화중",
    title: "한 종류씩 꺼내는 세 봉투",
    insight:
      "어느 봉투에서 직각을 꺼낼지를 먼저 나누고 나머지 봉투에서 예각과 둔각의 짝이 가능한지 모두 점검한다.",
    prerequisites: [degreeUnit, rightAngle],
    prompt: tex`가 봉투에는 $@^\circ$와 $@^\circ$, 나 봉투에는 $@^\circ$와 $@^\circ$, 다 봉투에는 $@^\circ$와 $@^\circ$인 카드가 한 장씩 있다. 각 봉투에서 한 장씩 뽑아 예각, 직각, 둔각이 하나씩 나오게 한다. 가능한 경우를 가, 나, 다에서 뽑은 각도 순서로 모두 쓰고 빠진 경우가 없음을 설명하시오.`,
    editions: [
      [90, 37, 90, 121, 56, 110],
      [132, 74, 90, 65, 90, 158],
      [61, 164, 124, 36, 90, 72],
      [90, 122, 81, 91, 90, 57],
    ],
    explain([a, b, c, d, e, f]) {
      const choices = [
        [a, b],
        [c, d],
        [e, f],
      ];
      const angles = choices.map((group) => group.map(kind));
      const central = choices.flatMap((g, i) => (g.includes(90) ? [i] : []));
      const matches = (i: number) =>
        choices.flatMap((_, j) => {
          if (j === i) return [];
          const k = 3 - i - j;
          return choices[j]
            .filter((x) => x < 90)
            .flatMap((x) =>
              choices[k]
                .filter((y) => y > 90)
                .map((y) =>
                  range(0, 2).map((t) => (t === i ? 90 : t === j ? x : y)),
                ),
            );
        });
      const rows = central
        .flatMap(matches)
        .sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
      return solution(
        pairList(rows),
        [
          `직각은 $90^\\circ$뿐이다. 봉투별 두 카드의 종류는 가가 ${angles[0].join("와 ")}, 나가 ${angles[1].join("와 ")}, 다가 ${angles[2].join("와 ")}이다. 직각이 들어간 봉투는 ${central.map((i) => "가나다"[i]).join(", ")}이다.`,
          "각 종류를 분별하여 직각이 있는 봉투를 찾아냈다.",
          "직각 카드만 먼저 따로 표시해도 된다.",
          "직각보다 큰 카드를 직각으로 표시했다.",
        ],
        [
          `직각을 한 봉투에서 꺼내면 남은 두 봉투에서는 서로 다른 종류를 꺼내야 한다. 예각을 꺼낼 봉투를 바꿔 보며 반대쪽 봉투에 둔각이 있는지 확인한다. ${central.map((i) => `${"가나다"[i]}에서 직각을 뽑으면 ${matches(i).length ? pairList(matches(i)) : "가능한 짝이 없음"}`).join(". ")}이다.`,
          "정한 직각 외에 예각과 둔각이 한 장씩 있는지를 점검했다.",
          "예각을 먼저 정하고 직각과 둔각을 짝지어도 된다.",
          "남은 두 봉투에서 모두 예각을 뽑는 경우를 넣었다.",
        ],
        [
          `직각이 나올 수 있는 봉투를 전부 확인했고 세 봉투에서 각각 한 장씩 뽑았다. 따라서 가, 나, 다 순서로 ${pairList(rows)}가 가능한 모든 경우이다.`,
          "각 봉투에서 뽑은 순서를 지켜 모든 짝을 모았다.",
          "가능한 여덟 가지를 먼저 늘어놓고 세 종류인 경우만 남겨도 된다.",
          "같은 각도 조합을 봉투 순서와 관계없이 한 번으로 합쳤다.",
        ],
      );
    },
    check([a, b, c, d, e, f]) {
      const rows = [a, b]
        .flatMap((x) =>
          [c, d].flatMap((y) =>
            [e, f].flatMap((z) =>
              new Set([x, y, z].map(kind)).size === 3 ? [[x, y, z]] : [],
            ),
          ),
        )
        .sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
      requireCondition(rows.length > 0);
      return proof(pairList(rows), "90^\\circ", "남은 두 봉투", pairList(rows));
    },
  }),
  family(3, {
    key: "double-opening-labels",
    difficulty: "심화중",
    title: "복제한 조각 두 장의 분류",
    insight:
      "원래 조각을 직각의 절반과 직각 자체에 비교하여 두 개를 붙인 뒤의 분류를 미리 판단한다.",
    prerequisites: [degreeUnit, rightAngle, "e3-1-6-1-c1"],
    prompt: tex`각 조각 다섯 종류의 크기가 $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$이다. 각 종류마다 같은 조각 두 장을 만들어 꼭짓점과 한 변을 맞댄다. 두 조각은 겹치지 않으며 둘을 합쳐 생기는 벌어진 정도가 $180^\circ$를 넘지는 않는다. 합친 각이 예각, 직각, 둔각이 되는 조각의 원래 크기를 종류별로 모두 쓰고, 어느 쪽에도 속하지 않는 조각도 쓰시오.`,
    editions: [
      [26, 45, 69, 71, 90],
      [32, 44, 46, 83, 90],
      [38, 45, 57, 62, 89],
      [30, 41, 45, 78, 90],
    ],
    explain(values) {
      const group = (label: string) =>
        values.filter((x) => kind(2 * x) === label);
      const format = (label: string) =>
        `${label} ${group(label).length ? degrees(group(label)) : "없음"}`;
      return solution(
        ["예각", "직각", "둔각", "어느 쪽도 아님"].map(format).join(" / "),
        [
          "직각을 똑같이 둘로 접으면 $45^\\circ$이다. 그보다 작은 각은 두 장을 붙여도 직각에 닿지 않고, 그와 같으면 꼭 직각이 된다.",
          "각이 두 장 붙었을 때 직각이 되는 경계를 밝혔다.",
          "같은 반쪽 조각 두 장으로 직각 모형을 채워도 된다.",
          "원래 각이 직각보다 작은지만 확인했다.",
        ],
        [
          "원래 각이 $45^\\circ$보다 크고 $90^\\circ$보다 작으면 붙인 각은 직각보다 크고 곧게 편 각보다 작다. 원래 각이 직각이면 두 직각이 곧은 각이 되므로 예각·직각·둔각 어디에도 속하지 않는다.",
          "둔각을 만드는 구간과 곧은 각을 만드는 경계를 구별했다.",
          "펼친 각을 둘로 접어 위쪽 기준을 확인해도 된다.",
          "원래 각이 직각인 경우도 합친 각을 둔각으로 분류했다.",
        ],
        [
          `이 기준에 맞추어 원래 각을 넣으면 ${["예각", "직각", "둔각", "어느 쪽도 아님"].map(format).join(", ")}이다. 이 값들은 모두 합치기 전 한 조각의 크기를 나타낸다.`,
          "경계와 같은 값을 포함해 원래 크기로 답을 정리했다.",
          "합친 각을 먼저 모두 계산하고 각각의 원래 값을 찾아도 된다.",
          "합친 뒤 각도의 크기만 답에 적었다.",
        ],
      );
    },
    check(values) {
      requireCondition(values.every((x) => x > 0 && x <= 90));
      const labels = ["예각", "직각", "둔각", "어느 쪽도 아님"];
      const groups = labels.map((label) =>
        values.filter((x) => kind(x + x) === label),
      );
      return proof(
        labels
          .map(
            (label, i) =>
              `${label} ${groups[i].length ? degrees(groups[i]) : "없음"}`,
          )
          .join(" / "),
        "45^\\circ",
        ["90^\\circ", "곧은 각"],
        labels.flatMap((label, i) =>
          groups[i].length ? [degrees(groups[i])] : [],
        ),
      );
    },
  }),
  family(3, {
    key: "cheapest-right-stops",
    difficulty: "심화상",
    title: "적은 움직임으로 맞추는 직각 잠금",
    insight:
      "원래 예각과 둔각을 모두 골라야 하므로 어느 종류에서 두 개를 고를지 나누어 각 경우의 최솟값을 비교한다.",
    prerequisites: [degreeUnit, rightAngle],
    prompt: tex`한 번 누를 때마다 각 하나를 $1^\circ$만큼 벌리거나 오므릴 수 있는 잠금 장치가 여섯 개 있다. 처음 각은 $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$이다. 정확히 세 장치를 골라 각각 직각으로 바꾸고 나머지 장치는 건드리지 않는다. 고른 세 장치 중 처음에 예각인 것과 둔각인 것이 적어도 하나씩 있어야 한다. 누르는 횟수의 합이 가장 작을 때의 횟수와 고른 장치의 처음 각을 쓰고 이유를 설명하시오.`,
    editions: [
      [81, 74, 62, 95, 105, 118],
      [88, 83, 70, 96, 112, 130],
      [83, 75, 54, 94, 101, 123],
      [89, 78, 67, 93, 103, 115],
    ],
    explain(values) {
      const acute = values.filter((x) => x < 90).sort((a, b) => b - a);
      const obtuse = values.filter((x) => x > 90).sort((a, b) => a - b);
      const rows = [
        [acute[0], acute[1], obtuse[0]],
        [acute[0], obtuse[0], obtuse[1]],
      ].map((row) => row.sort((a, b) => a - b));
      const costs = rows.map((row) => sum(row.map((x) => Math.abs(x - 90))));
      const min = Math.min(...costs),
        picked = rows[costs.indexOf(min)];
      const detail = (row: readonly number[]) =>
        row
          .map((x) => `${degree(x)}에서 ${num(Math.abs(x - 90))}번`)
          .join(", ");
      return solution(
        `${num(min)}번, 처음 각 ${degrees(picked)}`,
        [
          `예각인 장치는 벌리고 둔각인 장치는 오므려서 $90^\\circ$에 맞춘다. $1^\\circ$에 한 번이므로 그 장치의 최소 횟수는 처음 각과 직각의 차이다. 같은 종류에서는 직각에 더 가까운 것부터 골라야 합이 가장 작다.`,
          "각도를 바꾸는 최소 횟수를 직각과의 차로 정했다.",
          "각 장치 옆에 직각까지의 칸 수를 써도 된다.",
          "원래 각이 작은 장치부터 골랐다.",
        ],
        [
          `두 종류를 모두 쓰며 세 장치를 고르는 방법은 예각 둘과 둔각 하나, 또는 예각 하나와 둔각 둘이다. 각 종류에서 직각에 가장 가까운 것부터 고르면 앞의 경우는 ${detail(rows[0])}으로 총 ${num(costs[0])}번이고, 뒤의 경우는 ${detail(rows[1])}으로 총 ${num(costs[1])}번이다.`,
          "두 종류의 개수 배치를 나누어 각각 비교했다.",
          "세 장치의 조합을 표로 만들어 각 경우의 최소를 표시해도 된다.",
          "한 쪽 종류에서만 세 장치를 골랐다.",
        ],
        [
          `두 경우의 최소 중 더 작은 것은 ${num(min)}번이다. 처음 각이 ${degrees(picked)}인 세 장치를 그만큼 움직이면 실제로 세 각이 모두 직각이다. 같은 종류에서 더 먼 각을 고르면 횟수가 늘어나므로 더 적은 방법은 없다.`,
          "작은 횟수를 선택하고 그 횟수가 실제로 가능한지 확인했다.",
          "고른 각마다 직각으로 만드는 방향과 횟수를 적어도 된다.",
          "더 작은 합만 쓰고 어떤 장치의 조합인지 밝히지 않았다.",
        ],
      );
    },
    check(values) {
      const rows = values
        .flatMap((a, i) =>
          values
            .slice(i + 1)
            .flatMap((b, j) => values.slice(i + j + 2).map((c) => [a, b, c])),
        )
        .filter((row) => row.some((x) => x < 90) && row.some((x) => x > 90));
      const costs = rows.map((row) =>
        sum(row.map((x) => range(Math.min(90, x) + 1, Math.max(90, x)).length)),
      );
      const min = Math.min(...costs),
        row = only(rows.filter((_, i) => costs[i] === min)).sort(
          (a, b) => a - b,
        );
      return proof(
        `${num(min)}번, 처음 각 ${degrees(row)}`,
        "직각에 더 가까운",
        ["예각 둘", "둔각 둘"],
        [num(min), degrees(row)],
      );
    },
  }),
  family(3, {
    key: "class-profiles",
    difficulty: "심화상",
    title: "합계로 가려진 두 각의 이름",
    insight:
      "합계와 최소 차이로 가능한 작은 각의 양 끝을 구한 뒤 두 각이 각각 직각이 되는 경계에서 구간을 나눈다.",
    prerequisites: [degreeUnit, rightAngle, "e3-1-3-1-c1"],
    prompt: tex`서로 다른 두 각의 합이 $@^\circ$로 기록되어 있다. 각은 $1^\circ$ 단위이고 각각 영 도보다 크고 $180^\circ$보다 작다. 큰 각은 작은 각보다 적어도 $@^\circ$ 더 크다. 작은 각은 $@^\circ$부터 $@^\circ$까지의 범위에 있으며 양 끝도 가능하다. 작은 각과 큰 각의 종류를 이 순서로 짝지어 모든 경우를 쓰고, 각 경우에 작은 각이 될 수 있는 범위도 쓰시오.`,
    editions: [
      [145, 25, 15, 78],
      [157, 17, 67, 80],
      [215, 32, 78, 100],
      [204, 24, 86, 99],
    ],
    explain([total, gap, a, b]) {
      const least = Math.max(a, total - 179);
      const maxGap = Math.floor((total - gap) / 2);
      const most = Math.min(b, maxGap);
      const cuts = [
        ...new Set([least, most + 1, 90, 91, total - 90, total - 89]),
      ]
        .filter((x) => x >= least && x <= most + 1)
        .sort((x, y) => x - y);
      const groups = cuts.slice(0, -1).map((x, i) => [x, cuts[i + 1] - 1]);
      const summaries = groups
        .map(
          ([lo, hi]) =>
            `${kind(lo)}·${kind(total - lo)} ${integerSpan(lo, hi)}`,
        )
        .join(" / ");
      return solution(
        summaries,
        [
          `큰 각은 전체 ${degree(total)}에서 작은 각을 뺀 값이다. 큰 각은 많아도 $179^\\circ$이므로 작은 각은 적어도 ${degree(total - 179 > 0 ? total - 179 : 1)}이다. 주어진 아래 기준 ${degree(a)}도 적용하면 작은 각은 ${degree(least)}부터 가능하다.`,
          "반원에 이르지 않는 큰 각을 이용해 작은 각의 바닥 값을 찾았다.",
          "작은 각 후보를 아래에서부터 대입해 처음 가능한 값을 찾아도 된다.",
          "큰 각이 곧게 펴지는 경우를 허용했다.",
        ],
        [
          `전체에서 두 각의 최소 차이인 ${degree(gap)}를 떼면 같은 작은 각 두 개가 최대 ${degree(total - gap)}만큼 들어갈 수 있다. 작은 각을 ${degree(maxGap)}로 놓으면 두 배가 ${degree(maxGap * 2)}이고 한 도 높이면 두 배가 ${degree((maxGap + 1) * 2)}로 한도를 넘는다. 주어진 윗값 ${degree(b)}까지 고려하면 작은 각의 마지막 가능 값은 ${degree(most)}이다.`,
          "최소 차이를 떼어 낸 전체에 작은 각 두 개가 들어가야 함을 밝혔다.",
          "큰 각에서 작은 각을 빼고 그 차이가 처음 부족해지는 값을 찾아도 된다.",
          "작은 각이 주어진 범위 끝까지 모두 가능하다고 했다.",
        ],
        [
          `작은 각 자체의 직각 경계는 $90^\\circ$이다. 큰 각이 직각인 자리는 작은 각이 ${eq(tex`${total}^\circ-90^\circ=${total - 90}^\circ`)}인 곳이다. 작은 각이 커지면 큰 각은 그만큼 줄어든다. 두 경계와 양옆을 따로 보아 가능한 구간을 나누면 ${summaries}이다. 이 범위의 각에서 전체의 나머지를 큰 각으로 놓으면 차이와 범위가 모두 맞는다.`,
          "두 각의 직각 경계를 각각 적용하여 종류별 구간을 적었다.",
          "가능한 작은 각과 큰 각을 전부 한 칸씩 짝지어 같은 종류끼리 묶어도 된다.",
          "작은 각이 직각이 되는 곳만 확인했다.",
        ],
      );
    },
    check([total, gap, a, b]) {
      const groups = new Map<string, number[]>();
      for (const x of range(a, b))
        for (const y of range(1, 179))
          if (x + y === total && y - x >= gap && x > 0 && x < 180) {
            const label = `${kind(x)}·${kind(y)}`;
            const bucket = groups.get(label) ?? [];
            bucket.push(x);
            groups.set(label, bucket);
          }
      const result = [...groups]
        .map(
          ([label, values]) =>
            `${label} ${integerSpan(Math.min(...values), Math.max(...values))}`,
        )
        .join(" / ");
      requireCondition(groups.size >= 2);
      const all = [...groups.values()].flat();
      return proof(result, degree(Math.min(...all)), degree(Math.max(...all)), [
        "직각 경계",
        result,
      ]);
    },
  }),
];
