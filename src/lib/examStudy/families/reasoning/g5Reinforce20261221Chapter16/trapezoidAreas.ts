import {
  area,
  cm,
  eq,
  factors,
  family,
  inverse,
  list,
  m,
  only,
  pairs,
  parallel,
  product,
  range,
  rectangleArea,
  triangleArea,
} from "./shared";

const diagonals = "e4-2-6-3-c2";

export const trapezoidAreas = [
  family({
    key: "half-rods-diamond",
    lesson: 5,
    difficulty: "심화하",
    title: "중심 표시에 맞춘 마름모의 막대",
    insight:
      "중심 표시까지의 반쪽과 두 막대가 쓰는 총길이에서 대각선 전체 길이를 복원한다.",
    prerequisites: [diagonals, inverse],
    prompt:
      "마름모의 두 대각선 자리에 각각 막대를 하나씩 놓았다. 두 막대는 양쪽 꼭짓점 사이를 남거나 모자라지 않게 잇는다. 두 막대 길이의 합은 $@$ cm이고, 막대가 만나는 점에서 가로 막대의 오른쪽 끝까지는 $@$ cm이다. 세로 막대의 길이와 마름모의 넓이를 구하시오. 오른쪽으로 잰 길이를 넓이 공식에 바로 넣으면 되는지도 설명하시오.",
    editions: [
      [28, 5],
      [34, 7],
      [39, 8],
      [46, 10],
    ],
    explain([sum, half]) {
      const x = 2 * half,
        y = sum - x,
        s = (x * y) / 2;
      return [
        `세로 막대 ${cm(y)}, 넓이 ${area(s)}`,
        [
          `마름모의 대각선은 서로를 반씩 나눈다. 따라서 오른쪽 끝까지의 ${cm(half)}는 반쪽이고 가로 막대는 ${product(half, 2)}로 ${cm(x)}이다. 넓이 공식에는 반쪽이 아니라 대각선 전체 길이가 들어간다.`,
          "가로로 잰 길이가 반쪽임을 설명했다.",
          "왼쪽 끝까지도 같은 길이라 보고 두 부분을 더한다.",
          "오른쪽 끝까지의 길이를 가로 대각선 전체로 썼다.",
        ],
        [
          `두 막대 길이의 합에서 가로 막대 길이를 빼면 ${eq(`${sum}-${x}`, y)}로 세로 막대는 ${cm(y)}이다.`,
          "두 막대 길이의 합을 사용했다.",
          "두 길이가 더해서 주어진 수가 되는지 확인한다.",
          "합에서 가로 막대의 반쪽만 뺐다.",
        ],
        [
          `두 막대가 각각 대각선 전체이므로 그 길이의 곱을 둘로 나눈다. ${eq(`${x}\\times${y}\\div2`, s)}이므로 넓이는 ${area(s)}이다.`,
          "두 대각선을 곱하는 식을 만들었다.",
          "두 대각선으로 나뉜 삼각형 네 개를 따로 구해 더한다.",
          "대각선 길이의 합을 넓이 공식에 넣었다.",
        ],
      ];
    },
    check([sum, part]) {
      const y = only(range(1, sum - 1).filter((k) => sum - k === part + part));
      return [
        `세로 막대 ${cm(y)}, 넓이 ${area(part * y)}`,
        [[cm(sum - y)], [cm(y)], [area(part * y)]],
      ];
    },
  }),
  family({
    key: "straight-edge-inset",
    lesson: 5,
    difficulty: "심화하",
    title: "같은 높이의 직사각형을 떼어 낸 간판",
    insight:
      "윗변을 한 변으로 한 직사각형을 빼면 남는 삼각형의 밑변이 두 밑변 길이의 차이다.",
    prerequisites: [rectangleArea, triangleArea],
    prompt:
      "사다리꼴 간판의 위아래 밑변은 가로이고 왼쪽 옆변은 두 밑변에 수직이다. 윗변은 $@$ cm이고 높이는 $@$ cm이다. 윗변의 오른쪽 끝에서 아랫변에 수직으로 선을 그어 왼쪽의 직사각형을 떼어 냈더니 오른쪽의 삼각형 넓이가 $@$ cm²였다. 원래 간판의 아랫변과 넓이를 구하시오.",
    editions: [
      [8, 6, 21],
      [10, 8, 36],
      [12, 10, 30],
      [13, 12, 48],
    ],
    explain([top, h, wedge]) {
      const gap = (2 * wedge) / h,
        bottom = top + gap,
        box = top * h,
        total = box + wedge;
      return [
        `아랫변 ${cm(bottom)}, 넓이 ${area(total)}`,
        [
          `자른 선은 위아래 밑변에 수직이고 오른쪽에 남은 삼각형의 높이이다. 삼각형의 높이는 간판과 같은 ${cm(h)}이므로 밑변은 ${eq(`${wedge}\\times2\\div${h}`, gap)}에 해당하는 ${cm(gap)}이다.`,
          "자른 선의 길이를 삼각형 높이로 보았다.",
          "삼각형을 같은 모양 두 장으로 늘려 밑변의 길이를 찾는다.",
          "비스듬한 오른쪽 옆변을 삼각형 높이로 보았다.",
        ],
        [
          `왼쪽 직사각형의 아래쪽 변은 위쪽 변과 길이가 같아 ${cm(top)}이다. 오른쪽 삼각형 밑변이 이어지므로 원래 아랫변은 ${eq(`${top}+${gap}`, bottom)}에 해당하는 ${cm(bottom)}이다.`,
          "직사각형 아래쪽 변의 길이를 찾아냈다.",
          "오른쪽 삼각형의 밑변을 두 밑변의 길이 차로 보아 윗변에 더한다.",
          "삼각형의 밑변만 아랫변 전체로 보았다.",
        ],
        [
          `왼쪽 직사각형의 넓이는 ${product(top, h)}에 해당하는 ${area(box)}이다. 여기에 오른쪽 삼각형을 더하면 ${eq(`${box}+${wedge}`, total)}로 ${area(total)}가 원래 간판의 넓이이다.`,
          "직사각형의 넓이를 구했다.",
          "복원한 아랫변과 주어진 윗변을 더해 사다리꼴 넓이 공식을 적용한다.",
          "원래 넓이에서 떼어 낸 직사각형을 또 빼었다.",
        ],
      ];
    },
    check([a, h, s]) {
      const b = only(
        range(a + 1, a + 2 * s).filter((b) => b * h - a * h === s * 2),
      );
      return [
        `아랫변 ${cm(b)}, 넓이 ${area(((a + b) * h) / 2)}`,
        [[cm(b - a)], [cm(b)], [area(((a + b) * h) / 2)]],
      ];
    },
  }),
  family({
    key: "scaled-diamond-diagonal",
    lesson: 5,
    difficulty: "심화중",
    title: "더 긴 막대로 넓이를 그대로 둔 마름모",
    insight:
      "가로를 일정 배로 늘릴 때 두 대각선의 곱이 보존되어야 하므로 다른 대각선을 그 수로 나눈다.",
    prerequisites: [diagonals, inverse],
    prompt:
      "처음 마름모의 대각선 길이의 합은 $@$ cm이다. 가로 대각선을 처음보다 $@$ cm 더 길게 만들면 처음 가로 대각선의 $@$배가 된다. 이렇게 늘린 가로 대각선을 사용하여 처음과 넓이가 같은 새 마름모를 그리려 한다. 새 마름모의 세로 대각선 길이와 넓이를 구하고, 새 세로 대각선은 처음 세로 대각선과 어떤 관계인지 설명하시오.",
    editions: [
      [30, 6, 2],
      [32, 10, 3],
      [38, 18, 4],
      [45, 18, 3],
    ],
    explain([sum, delta, k]) {
      const a = delta / (k - 1),
        old = sum - a,
        newV = old / k,
        s = (a * old) / 2;
      return [
        `새 세로 ${cm(newV)}, 넓이 ${area(s)}`,
        [
          `처음 가로를 한 몫으로 보면 새 가로는 ${m(k)}몫이고 더 늘어난 ${cm(delta)}는 ${eq(`${k}-1`, k - 1)}몫이다. 처음 가로는 ${eq(`${delta}\\div${k - 1}`, a)}로 ${cm(a)}이며 처음 세로는 ${eq(`${sum}-${a}`, old)}로 ${cm(old)}이다.`,
          "늘어난 길이가 처음 가로 몇 몫인지 찾았다.",
          "처음 가로와 그 자연수 배 사이의 차로 처음 가로를 확인한다.",
          "늘어난 부분 전체를 새 가로로 보았다.",
        ],
        [
          `마름모의 넓이는 두 대각선 길이의 곱의 절반이다. 넓이가 같으려면 곱이 그대로여야 한다. 가로를 ${m(k)}배 하면 세로는 ${m(k)}로 나누어야 하므로 ${eq(`${old}\\div${k}`, newV)}인 ${cm(newV)}가 새 세로이다.`,
          "가로가 늘면 같은 넓이를 위해 세로가 줄어야 함을 설명했다.",
          "처음 넓이의 두 배를 새 가로로 나누어 새 세로를 구한다.",
          "가로가 늘어난 길이만큼 세로도 빼는 것으로 보았다.",
        ],
        [
          `새 가로는 ${product(a, k)}에 해당하는 ${cm(a * k)}이다. 두 새 대각선을 적용하면 ${eq(`${a * k}\\times${newV}\\div2`, s)}로 넓이는 ${area(s)}이다. 처음 두 대각선으로도 ${eq(`${a}\\times${old}\\div2`, s)}가 되어 넓이가 같다.`,
          "한 마름모의 넓이를 구했다.",
          "두 곱이 같음을 확인한 뒤 한 번만 반으로 나눈다.",
          "두 대각선의 길이가 다르면 넓이도 다르다고 판단했다.",
        ],
      ];
    },
    check([s, d, k]) {
      const a = only(range(1, s - 1).filter((n) => n * k === n + d));
      const t = a * (s - a);
      return [
        `새 세로 ${cm(t / (a + d))}, 넓이 ${area(t / 2)}`,
        [[cm(a), cm(s - a)], [cm(t / (a + d))], [area(t / 2)]],
      ];
    },
  }),
  family({
    key: "trapezoid-diagonal-gap",
    lesson: 5,
    difficulty: "심화중",
    title: "대각선으로 나뉜 사다리꼴의 넓이 차",
    insight:
      "대각선으로 나뉜 두 삼각형의 높이가 같아 넓이 차가 밑변 차에서 생긴다는 점으로 높이를 찾는다.",
    prerequisites: [parallel, triangleArea],
    prompt:
      "가로로 놓인 윗변이 $@$ cm, 아랫변이 $@$ cm인 사다리꼴이 있다. 왼쪽 위 꼭짓점과 오른쪽 아래 꼭짓점을 대각선으로 이으니 삼각형 두 개가 생겼다. 두 삼각형의 넓이 차가 $@$ cm²일 때, 사다리꼴의 높이와 전체 넓이를 구하시오. 대각선이 어느 쪽으로 기울어져 있어도 구할 수 있는 까닭을 설명하시오.",
    editions: [
      [6, 14, 28],
      [9, 15, 27],
      [11, 19, 44],
      [13, 23, 65],
    ],
    explain([a, b, gap]) {
      const d = b - a,
        h = (2 * gap) / d,
        s = ((a + b) * h) / 2;
      return [
        `높이 ${cm(h)}, 넓이 ${area(s)}`,
        [
          `대각선 한쪽 삼각형의 밑변은 윗변 ${cm(a)}, 다른 쪽은 아랫변 ${cm(b)}이다. 각각의 반대 꼭짓점은 다른 밑변이 놓인 평행선 위에 있다. 수직으로 잰 두 높이는 같으므로 대각선의 기울기는 넓이 계산에 들어가지 않는다.`,
          "두 삼각형의 밑변이나 공통 높이를 찾았다.",
          "두 삼각형의 높이를 같은 평행선 사이의 두 수선으로 나타낸다.",
          "대각선의 길이를 두 높이로 사용했다.",
        ],
        [
          `아랫변은 ${eq(`${b}-${a}`, d)}로 ${cm(d)}만큼 더 길다. 높이가 같은 두 삼각형의 넓이 차를 두 배 하면 이 길이 차에 공통 높이를 곱한 값이 된다. 따라서 높이는 ${eq(`${gap}\\times2\\div${d}`, h)}에 해당하는 ${cm(h)}이다.`,
          "두 밑변의 길이 차를 구했다.",
          "같은 높이의 삼각형 두 개를 겹쳐 남는 밑변 부분의 넓이를 생각한다.",
          "넓이 차를 두 밑변 길이의 합으로 나누었다.",
        ],
        [
          `사다리꼴의 넓이는 두 밑변의 합에 높이를 곱하고 반으로 나눈 값이다. ${eq(`(${a}+${b})\\times${h}\\div2`, s)}이므로 ${area(s)}이다.`,
          "찾은 높이로 한 삼각형의 넓이를 구했다.",
          "두 삼각형의 넓이를 따로 구하고 더한다.",
          "사다리꼴의 넓이를 큰 삼각형의 넓이로 보았다.",
        ],
      ];
    },
    check([a, b, d]) {
      const h = only(range(1, 2 * d).filter((x) => b * x - a * x === 2 * d));
      return [
        `높이 ${cm(h)}, 넓이 ${area((b * h) / 2 + (a * h) / 2)}`,
        [[cm(a), cm(b)], [cm(h)], [area((b * h) / 2 + (a * h) / 2)]],
      ];
    },
  }),
  family({
    key: "least-diamond-stock",
    lesson: 5,
    difficulty: "심화상",
    title: "막대 길이 합이 가장 짧은 마름모",
    insight:
      "중심 양쪽의 같은 길이 조각을 짝지어 세로 후보를 만들고, 넓이와 두 대각선 길이 차를 통과한 후보들의 총길이를 비교한다.",
    prerequisites: [diagonals, "e5-1-2-1-c2"],
    prompt:
      "두 곧은 막대를 마름모의 대각선으로 놓아 표지를 만든다. 가로 막대의 길이는 $@$ cm와 $@$ cm 중 하나이다. 세로 막대는 중심 위아래를 같은 길이의 조각으로 이으므로 전체가 $4$ cm부터 $14$ cm까지의 짝수 길이이다. 가로 대각선은 세로 대각선보다 적어도 $@$ cm 길어야 한다. 넓이가 $@$ cm²부터 $@$ cm²까지일 때, 두 막대 길이의 합이 가장 짧은 (가로, 세로) 길이를 모두 구하고 그 합을 쓰시오.",
    editions: [
      [12, 15, 4, 30, 60],
      [14, 16, 4, 45, 85],
      [16, 17, 5, 51, 100],
      [16, 18, 7, 33, 80],
    ],
    explain([a, b, gap, lo, hi]) {
      const heights = range(2, 7).map((n) => n * 2);
      const byArea = [a, b].map((w) =>
        heights.filter((h) => (w * h) / 2 >= lo && (w * h) / 2 <= hi),
      );
      const valid = [a, b].flatMap((w, i) =>
        byArea[i].filter((h) => w - h >= gap).map((h) => [w, h]),
      );
      const sums = valid.map(([w, h]) => w + h),
        best = Math.min(...sums);
      const chosen = valid.filter((_, i) => sums[i] === best);
      return [
        `${pairs(chosen)} cm, 합 ${cm(best)}`,
        [
          `세로 후보는 ${list(heights)}이다. 마름모의 넓이는 두 대각선의 곱의 절반이다. 가로가 ${cm(a)}일 때 넓이가 조건에 드는 세로는 ${list(byArea[0])} cm이고 가로가 ${cm(b)}이면 ${list(byArea[1])} cm이다. 가로별로 세로가 ${cm(2)} 늘 때 넓이는 각각 ${area(a)}와 ${area(b)}만큼 늘기 때문에 양쪽 경계를 모두 확인할 수 있다.`,
          "한 가로 길이에서 넓이 조건을 적용했다.",
          "넓이의 양끝 값을 두 배 하여 두 길이의 곱을 비교한다.",
          "가로와 세로의 길이 범위를 넓이 범위와 바로 비교했다.",
        ],
        [
          `가로와 세로의 길이 차가 적어도 ${cm(gap)}여야 한다. 따라서 가로가 ${cm(a)}이면 세로가 ${cm(a - gap)} 이하, 가로가 ${cm(b)}이면 ${cm(b - gap)} 이하인 것을 남긴다. 두 조건을 모두 통과한 짝은 ${pairs(valid)}이다.`,
          "한 가로 길이에서 세로 상한을 적용했다.",
          "각 짝의 가로에서 세로를 빼어 차를 비교한다.",
          "세로가 가로보다 길어져도 차의 크기만 맞으면 남겼다.",
        ],
        [
          `각 짝의 두 길이의 합은 같은 순서로 ${list(sums)} cm이다. 이 가운데 가장 짧은 합은 ${cm(best)}이고 이 합을 만드는 짝은 ${pairs(chosen)}이다.`,
          "가능한 한 짝의 합을 구했다.",
          "가로 길이마다 가능한 가장 짧은 세로를 고른 후 그 두 합을 비교한다.",
          "가로가 짧은 쪽이 항상 두 막대 합도 작다고 보았다.",
        ],
      ];
    },
    check([a, b, d, lo, hi]) {
      const rows = [a, b].flatMap((x) =>
        range(2, 7)
          .filter((half) => x * half >= lo && x * half <= hi)
          .map((half) => [x, 2 * half]),
      );
      const fit = rows.filter(([x, y]) => x >= y + d);
      const shortest = Math.min(...fit.map(([x, y]) => x + y));
      return [
        `${pairs(fit.filter(([x, y]) => x + y === shortest))} cm, 합 ${cm(shortest)}`,
        [
          [
            list(rows.filter(([x]) => x === a).map(([, y]) => y)),
            list(rows.filter(([x]) => x === b).map(([, y]) => y)),
          ],
          [pairs(fit)],
          [cm(shortest)],
        ],
      ];
    },
  }),
  family({
    key: "two-trapezoid-catalogues",
    lesson: 5,
    difficulty: "심화상",
    title: "윗변 길이를 공유하는 사다리꼴 두 장",
    insight:
      "두 사다리꼴에서 넓이의 두 배를 각각 약수의 곱으로 보고 가능한 윗변 목록의 공통값을 찾는다.",
    prerequisites: [factors, parallel],
    prompt:
      "가와 나 사다리꼴의 넓이는 각각 $@$ cm²이다. 가의 아랫변은 $@$ cm, 나의 아랫변은 $@$ cm이고 두 윗변 길이는 같다. 윗변 길이는 cm 단위의 자연수이고 각 아랫변보다 짧다. 두 높이는 $3$ cm부터 $11$ cm까지의 자연수이다. 공통 윗변 길이와 가, 나의 높이를 각각 구하시오. 두 넓이 조건을 함께 살펴야 하는 까닭을 설명하시오.",
    editions: [
      [30, 11, 8],
      [40, 13, 9],
      [42, 12, 10],
      [48, 11, 15],
    ],
    explain([s, a, b]) {
      const doubled = 2 * s;
      const catalog = (base: number) =>
        range(3, 11)
          .filter((h) => doubled % h === 0)
          .map((h) => [doubled / h - base, h])
          .filter(([w]) => w > 0 && w < Math.min(a, b));
      const left = catalog(a),
        right = catalog(b);
      const [w, h] = only(left.filter(([x]) => right.some(([y]) => x === y)));
      const [, k] = only(right.filter(([x]) => x === w));
      return [
        `윗변 ${cm(w)}, 가 높이 ${cm(h)}, 나 높이 ${cm(k)}`,
        [
          `사다리꼴 넓이를 두 배 하면 두 밑변 길이의 합에 높이를 곱한 값이다. 가와 나에서 이 값은 모두 ${product(s, 2)}이다. 윗변은 두 아랫변보다 짧아야 하므로 양의 길이이면서 ${cm(Math.min(a, b))}보다 짧아야 한다.`,
          "넓이의 두 배를 구했다.",
          "윗변과 아랫변을 밑변으로 하는 두 삼각형으로 나누어 넓이를 더한다.",
          "높이에 아랫변만 곱한 값을 넓이의 두 배라 했다.",
        ],
        [
          `아랫변이 자연수이고 높이가 자연수이므로, 우선 높이 ${m(3)}부터 ${m(11)}까지에서 ${m(doubled)}를 나누어 밑변 합을 구한다. 여기서 각 아랫변을 빼고 위 조건을 적용하면 (윗변, 높이)는 가에서 ${pairs(left)}, 나에서 ${pairs(right)}이다. 몫이 자연수가 아니면 윗변도 자연수가 될 수 없다.`,
          "한 사다리꼴의 높이 후보에 맞는 윗변을 구했다.",
          "윗변 후보를 하나씩 정해 두 밑변의 합이 넓이의 두 배를 나누는지 확인한다.",
          "넓이를 높이로 나눈 몫을 그대로 윗변으로 썼다.",
        ],
        [
          `두 윗변이 같아야 하므로 한 목록에만 있는 길이는 제외한다. 함께 나타나는 ${cm(w)}에 대응하는 높이는 가가 ${cm(h)}, 나가 ${cm(k)}이다. ${eq(`(${w}+${a})\\times${h}\\div2`, s)}와 ${eq(`(${w}+${b})\\times${k}\\div2`, s)}로 두 넓이도 맞는다.`,
          "두 목록에서 공통 길이를 하나 찾았다.",
          "각 후보를 두 번째 사다리꼴의 넓이에 넣어 가능한 높이인지 확인한다.",
          "윗변이 다르더라도 넓이만 맞으면 되는 것으로 보았다.",
        ],
      ];
    },
    check([s, a, b]) {
      const catalog = (base: number) =>
        range(3, 11)
          .map((h) => [(2 * s) / h - base, h])
          .filter(([w]) => Number.isInteger(w) && w > 0 && w < Math.min(a, b));
      const left = catalog(a),
        right = catalog(b);
      const matches = left.flatMap(([x, y]) =>
        right.filter(([w]) => w === x).map(([, z]) => [x, y, z]),
      );
      const [w, h, k] = only(matches);
      return [
        `윗변 ${cm(w)}, 가 높이 ${cm(h)}, 나 높이 ${cm(k)}`,
        [[`=${2 * s}$`], [pairs(left), pairs(right)], [cm(w), cm(h), cm(k)]],
      ];
    },
  }),
];
