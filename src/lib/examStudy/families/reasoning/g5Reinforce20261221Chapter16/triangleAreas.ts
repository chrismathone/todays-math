import {
  area,
  cm,
  commonMultiple,
  eq,
  family,
  inverse,
  list,
  m,
  only,
  pairs,
  parallel,
  pattern,
  product,
  range,
  rectangleArea,
} from "./shared";

export const triangleAreas = [
  family({
    key: "opposite-bank-triangles",
    lesson: 4,
    difficulty: "심화하",
    title: "두 둑 사이에서 밑변을 함께 쓰는 삼각형",
    insight:
      "같은 밑변의 양쪽에서 잰 높이를 더하면 두 평행한 둑 사이의 거리와 같다.",
    prerequisites: [parallel, inverse],
    prompt:
      "위아래로 서로 평행한 두 둑 사이의 거리는 $@$ m이다. 두 둑과 평행한 길 위에 길이 $@$ m인 선분을 잡았다. 이 선분을 공통 밑변으로 하고 위쪽 둑과 아래쪽 둑에서 꼭짓점을 하나씩 골라 삼각형 밭 두 곳을 만든다. 위쪽 삼각형의 넓이는 $@$ m²이다. 아래쪽 삼각형의 넓이를 구하시오. 꼭짓점의 좌우 위치가 주어지지 않아도 답이 하나로 정해지는 까닭을 설명하시오.",
    editions: [
      [13, 12, 30],
      [16, 14, 49],
      [19, 10, 40],
      [21, 16, 72],
    ],
    explain([gap, b, top]) {
      const h = (2 * top) / b,
        lower = gap - h,
        bottom = (b * lower) / 2;
      return [
        area(bottom, "m"),
        [
          `삼각형의 넓이를 두 배 하면 밑변과 높이의 곱이다. 위쪽의 높이는 ${eq(`${top}\\times2\\div${b}`, h)}이므로 ${m(h)} m이다.`,
          "위쪽 넓이를 두 배 했다.",
          "밑변 길이에 높이 후보를 곱해 넓이의 두 배와 맞춘다.",
          "주어진 넓이를 밑변으로만 나누어 높이를 정했다.",
        ],
        [
          `두 꼭짓점에서 공통 밑변이 있는 길까지 수직으로 잰 거리가 각 높이이다. 둑과 길이 평행하여 꼭짓점을 옆으로 옮겨도 각 높이는 같다. 위쪽과 아래쪽 높이의 합은 두 둑 사이 거리이므로 아래쪽 높이는 ${eq(`${gap}-${h}`, lower)}에 해당하는 ${m(lower)} m이다.`,
          "두 높이의 합이 두 둑 사이 거리임을 찾았다.",
          "한 직선을 수직으로 그어 위쪽과 아래쪽 높이를 이어 본다.",
          "두 삼각형의 높이가 반드시 같다고 보았다.",
        ],
        [
          `아래쪽 삼각형도 밑변이 ${m(b)} m이므로 ${eq(`${b}\\times${lower}\\div2`, bottom)}으로 ${area(bottom, "m")}이다.`,
          "아래쪽의 밑변과 높이를 식에 넣었다.",
          "밑변과 둑 사이 거리로 두 넓이의 합을 구하고 위쪽을 뺀다.",
          "밑변과 높이의 곱을 반으로 나누지 않았다.",
        ],
      ];
    },
    check([d, b, a]) {
      const h = only(range(1, d - 1).filter((h) => b * h === 2 * a));
      const q = (b * d) / 2 - a;
      return [area(q, "m"), [[h], [d - h], [area(q, "m")]]];
    },
  }),
  family({
    key: "sloping-offcut",
    lesson: 4,
    difficulty: "심화하",
    title: "비스듬히 잘라 낸 두 모서리",
    insight:
      "나란한 비스듬한 절단선으로 제거한 두 삼각형의 밑변을 따로 복원하고 원래 직사각형에서 뺀다.",
    prerequisites: [parallel, rectangleArea],
    prompt:
      "가로 $@$ cm, 세로 $@$ cm인 직사각형 종이가 있다. 아래쪽 변의 왼쪽 끝에서 $@$ cm 떨어진 점과 왼쪽 위 꼭짓점을 곧게 이었다. 오른쪽 아래 꼭짓점에서는 앞의 선과 평행하게 위쪽 변까지 곧은 선을 그었다. 두 선을 따라 잘라 양옆 모서리의 삼각형을 떼었다. 남은 도형의 넓이를 구하고, 잘라 낸 두 삼각형의 넓이가 왜 같은지 설명하시오.",
    editions: [
      [16, 9, 4],
      [19, 10, 6],
      [21, 12, 7],
      [23, 14, 5],
    ],
    explain([w, h, k]) {
      const base = w - k,
        cut = (k * h) / 2,
        remaining = base * h;
      return [
        area(remaining),
        [
          `두 절단선은 서로 평행하다. 위쪽 변과 아래쪽 변도 평행하므로 절단선 사이의 안쪽 도형은 평행사변형이다. 아래쪽 밑변은 ${eq(`${w}-${k}`, base)}에 해당하는 ${cm(base)}이며 위쪽 밑변도 ${cm(base)}이다.`,
          "남은 도형이 평행사변형임을 찾았다.",
          "두 쌍의 마주 보는 변이 평행한지 하나씩 확인한다.",
          "비스듬한 절단선 길이를 아래쪽 밑변으로 본다.",
        ],
        [
          `위쪽 변에서 남은 밑변을 빼면 잘린 삼각형의 위쪽 밑변은 ${eq(`${w}-${base}`, k)}에 해당하는 ${cm(k)}로 왼쪽 삼각형의 아래쪽 밑변과 같다. 두 높이도 모두 종이의 세로 ${cm(h)}이다. 따라서 잘린 삼각형은 각각 ${eq(`${k}\\times${h}\\div2`, cut)}로 ${area(cut)}이다.`,
          "두 삼각형은 높이가 같음을 설명했다.",
          "두 절단선 사이가 평행사변형인 점으로 삼각형 밑변의 길이를 맞춘다.",
          "삼각형의 밑변과 비스듬한 변을 곱한다.",
        ],
        [
          `원래 종이의 넓이는 ${product(w, h)}로 ${area(w * h)}이다. 삼각형 두 장을 빼면 ${eq(`${w * h}-2\\times${cut}`, remaining)}이므로 ${area(remaining)}가 남는다.`,
          "삼각형 한 장의 넓이만 바르게 뺐다.",
          "남은 평행사변형의 밑변과 높이를 곱한다.",
          "남은 평행사변형의 넓이를 반으로 나눈다.",
        ],
      ];
    },
    check([w, h, x]) {
      return [
        area((w - x) * h),
        [[cm(w - x)], [area((x * h) / 2)], [area((w - x) * h)]],
      ];
    },
  }),
  family({
    key: "diagonal-and-paint",
    lesson: 4,
    difficulty: "심화중",
    title: "대각선 한쪽에서 칠하지 않은 삼각형",
    insight:
      "대각선으로 절반을 정한 다음 그 절반 안에서 길이로 나뉜 밑변을 써서 색칠 넓이를 역추적한다.",
    prerequisites: [parallel, inverse, "e4-2-6-3-c1"],
    prompt:
      "평행사변형 $\\mathrm{ABCD}$의 넓이는 $@$ cm²이고 밑변 $\\overline{\\mathrm{AB}}$의 길이는 $@$ cm이다. 대각선 $\\overline{\\mathrm{AC}}$를 그었다. 변 $\\overline{\\mathrm{AB}}$ 위에 점 $\\mathrm{P}$를 잡고 $\\overline{\\mathrm{PC}}$를 그었더니 삼각형 $\\mathrm{PBC}$의 넓이가 $@$ cm²가 되었다. 평행사변형 안에서 삼각형 $\\mathrm{PBC}$만 칠하지 않는다면, 칠하는 넓이와 선분 $\\overline{\\mathrm{AP}}$의 길이를 구하시오.",
    editions: [
      [96, 12, 20],
      [126, 14, 27],
      [160, 16, 30],
      [198, 18, 44],
    ],
    explain([s, b, blank]) {
      const half = s / 2,
        h = s / b,
        ap = (2 * (half - blank)) / h;
      return [
        `칠하는 넓이 ${area(s - blank)}, ${cm(ap)}`,
        [
          `점 $\\mathrm{C}$는 밑변 $\\overline{\\mathrm{AB}}$와 평행한 맞은편 변 위에 있다. 평행사변형의 높이는 ${eq(`${s}\\div${b}`, h)}에 해당하는 ${cm(h)}이고, 삼각형 $\\mathrm{ABC}$도 같은 높이를 쓴다. 그래서 그 넓이는 평행사변형의 반인 ${eq(`${s}\\div2`, half)}에 해당하는 ${area(half)}이다.`,
          "공통 높이 또는 대각선 한쪽의 넓이를 확인했다.",
          "밑변과 높이를 곱한 뒤 반으로 나누어 두 넓이를 비교한다.",
          "삼각형과 평행사변형에 서로 다른 높이를 적용했다.",
        ],
        [
          `삼각형 $\\mathrm{ABC}$ 안에서 칠하지 않는 부분을 빼면 삼각형 $\\mathrm{APC}$의 넓이는 ${eq(`${half}-${blank}`, half - blank)}로 ${area(half - blank)}이다. 그 높이도 같으므로 $\\overline{\\mathrm{AP}}$의 길이는 ${eq(`${half - blank}\\times2\\div${h}`, ap)}로 ${cm(ap)}이다.`,
          "삼각형 $\\mathrm{APC}$의 넓이를 맞게 구했다.",
          "$\\overline{\\mathrm{PB}}$ 길이를 먼저 구해 전체 밑변에서 뺀다.",
          "칠하지 않은 삼각형의 넓이를 $\\overline{\\mathrm{AP}}$에 그대로 적용했다.",
        ],
        [
          `대각선 건너편 삼각형도 전부 칠한다. 전체에서 칠하지 않는 ${area(blank)}만 빼면 ${eq(`${s}-${blank}`, s - blank)}에 해당하는 ${area(s - blank)}를 칠한다.`,
          "칠하지 않은 넓이를 구별했다.",
          "칠해진 두 삼각형의 넓이를 더한다.",
          "대각선 반대쪽은 칠하지 않는다고 보았다.",
        ],
      ];
    },
    check([s, b, n]) {
      const h = only(range(1, s).filter((x) => x * b === s));
      const x = only(range(1, b - 1).filter((k) => (b - k) * h === 2 * n));
      return [
        `칠하는 넓이 ${area(s - n)}, ${cm(x)}`,
        [[cm(h), area(s / 2)], [cm(x)], [area(s - n)]],
      ];
    },
  }),
  family({
    key: "replace-display-pieces",
    lesson: 4,
    difficulty: "심화중",
    title: "삼각 깃발을 바꾸고 남은 칠 면적",
    insight:
      "두 종류의 도형을 실제 넓이로 바꾸고 여러 장 교환에서 보존되는 부분과 달라지는 부분을 분리한다.",
    prerequisites: [inverse, pattern],
    prompt:
      "작은 깃발은 밑변 $@$ cm, 높이 $@$ cm인 삼각형이고 큰 깃발은 밑변 $@$ cm, 높이 $@$ cm인 평행사변형이다. 두 종류 모두 한쪽 면 전체를 색칠한다. 작은 깃발과 큰 깃발이 걸린 전시대에서 작은 깃발 $@$장을 큰 깃발 한 장으로 바꾸는 일을 여러 번 했더니 칠한 전체 넓이가 $@$ cm² 늘었다. 바꾼 큰 깃발의 수와 없앤 작은 깃발의 수를 구하고, 원래 깃발 수를 몰라도 되는 까닭을 설명하시오.",
    editions: [
      [8, 4, 10, 7, 3, 88],
      [9, 6, 12, 8, 3, 75],
      [10, 6, 14, 10, 4, 120],
      [12, 7, 16, 9, 3, 126],
    ],
    explain([b, h, c, g, k, change]) {
      const small = (b * h) / 2,
        big = c * g,
        gain = big - k * small,
        n = change / gain;
      return [
        `더 건 큰 깃발 ${m(n)}장, 없앤 작은 깃발 ${m(n * k)}장`,
        [
          `작은 깃발은 삼각형이므로 ${eq(`${b}\\times${h}\\div2`, small)}으로 한 장은 ${area(small)}이다. 큰 깃발은 평행사변형이므로 ${product(c, g)}로 한 장은 ${area(big)}이다.`,
          "두 도형 중 하나의 넓이를 구했다.",
          "두 도형의 밑변과 높이의 곱을 구한 뒤 삼각형 쪽만 반으로 나눈다.",
          "두 도형을 모두 직사각형처럼 반으로 나누지 않았다.",
        ],
        [
          `그대로 걸어 둔 깃발의 넓이는 전후에 같다. 한 번 바꿀 때 삼각형 ${m(k)}장의 넓이가 빠지고 평행사변형 한 장의 넓이가 생긴다. 따라서 바꿀 때마다 ${eq(`${big}-${k}\\times${small}`, gain)}에 해당하는 ${area(gain)}만큼 늘어난다.`,
          "교환으로 빠지는 넓이를 구했다.",
          "교환 묶음 속 작은 깃발 수만큼 넓이를 더해 큰 한 장과 비교한다.",
          "큰 깃발의 넓이 전체가 증가했다고 보았다.",
        ],
        [
          `늘어난 전체 넓이는 ${area(change)}이므로 ${eq(`${change}\\div${gain}`, n)}번 바꾸었다. 큰 깃발 ${m(n)}장을 더 걸었고 작은 깃발은 ${product(n, k)}장 없앴다.`,
          "교환 횟수를 바르게 구했다.",
          "교환할 때 늘어나는 넓이를 더하며 전체 증가량에 이르는 횟수를 센다.",
          "두 종류를 똑같은 장수만큼 교환했다고 보았다.",
        ],
      ];
    },
    check([b, h, c, g, k, t]) {
      const n = only(
        range(1, t).filter((j) => j * (2 * c * g - k * b * h) === 2 * t),
      );
      return [
        `더 건 큰 깃발 ${m(n)}장, 없앤 작은 깃발 ${m(n * k)}장`,
        [[area((b * h) / 2), area(c * g)], [area(t / n)], [n, `=${n * k}$`]],
      ];
    },
  }),
  family({
    key: "matched-exhibition-panels",
    lesson: 4,
    difficulty: "심화상",
    title: "두 전시판을 같은 넓이로 채우는 조각",
    insight:
      "도형 조각의 넓이로 공배수 후보를 만든 후 두 종류 재고와 각 판의 최소 넓이를 함께 적용한다.",
    prerequisites: [commonMultiple, inverse],
    prompt:
      "가 전시판에는 밑변 $@$ cm, 높이 $@$ cm인 삼각형 조각만 붙이고, 나 전시판에는 밑변 $@$ cm, 높이 $@$ cm인 평행사변형 조각만 붙인다. 전시판은 조각을 붙이기에 충분히 크다. 조각끼리 겹치지 않으며 자르지 않는다. 두 판에서 조각이 차지하는 넓이가 같고 각각 $@$ cm²보다 커야 한다. 삼각형은 $@$장, 평행사변형은 $@$장까지 쓸 수 있을 때, 각 판에서 조각이 차지하는 넓이가 최대가 되도록 붙이려면 각각 몇 장을 쓰는지 구하시오.",
    editions: [
      [8, 6, 6, 5, 130, 17, 11],
      [10, 6, 8, 5, 140, 14, 8],
      [12, 6, 8, 6, 160, 13, 10],
      [12, 8, 10, 6, 200, 23, 15],
    ],
    explain([b, h, c, g, min, as, bs]) {
      const a = (b * h) / 2,
        e = c * g,
        amax = a * as,
        emax = e * bs,
        cap = Math.min(amax, emax);
      const draft = range(1, as)
        .map((k) => k * a)
        .filter((x) => x > min && x % e === 0);
      const usable = draft.filter((x) => x <= cap);
      const best = Math.max(...usable);
      return [
        `삼각형 ${m(best / a)}장, 평행사변형 ${m(best / e)}장`,
        [
          `삼각형 한 장의 넓이는 ${eq(`${b}\\times${h}\\div2`, a)}로 ${area(a)}이고 평행사변형 한 장은 ${product(c, g)}로 ${area(e)}이다. 조각을 자르지 않으므로 두 판에 공통으로 쓸 수 있는 넓이는 이 두 수의 공배수이다.`,
          "두 조각의 넓이를 각각 구했다.",
          "한 판에 한 장씩 늘려 갈 때의 넓이 목록을 각각 만든다.",
          "두 조각을 이어 붙인 한 묶음의 넓이만 사용했다.",
        ],
        [
          `삼각형을 다 붙여도 ${product(a, as)}에 해당하는 ${area(amax)}까지이다. 그 안에서 ${area(min)}보다 큰 ${m(a)}의 배수 중 ${m(e)}로도 나누어떨어지는 넓이는 ${list(draft)} cm²이다. 평행사변형은 많아도 ${product(e, bs)}에 해당하는 ${area(emax)}를 덮으므로 두 제한을 모두 통과한 값은 ${list(usable)} cm²이다.`,
          "공통 넓이 하나와 한쪽 재고를 대조했다.",
          "두 넓이의 작은 쪽 상한까지 공배수를 한 번에 찾는다.",
          "재고가 서로 다르지만 한쪽의 한계만 따졌다.",
        ],
        [
          `이 가운데 ${area(best)}가 가장 크다. 조각 수는 각각 ${eq(`${best}\\div${a}`, best / a)}와 ${eq(`${best}\\div${e}`, best / e)}이므로 삼각형 ${m(best / a)}장, 평행사변형 ${m(best / e)}장이다. 두 수가 각각 재고 안에 있어 실제로 붙일 수 있다.`,
          "최대 넓이에서 한 종류의 조각 수를 구했다.",
          "같은 넓이에서 장수의 두 짝을 적어 최댓값을 비교한다.",
          "공배수를 그대로 조각 수로 썼다.",
        ],
      ];
    },
    check([b, h, c, g, lo, a, bn]) {
      const x = (b * h) / 2,
        y = c * g;
      const candidates = range(1, bn).flatMap((j) =>
        range(1, a)
          .filter((i) => i * x === j * y && j * y > lo)
          .map((i) => [i, j]),
      );
      const [i, j] = candidates[candidates.length - 1];
      return [
        `삼각형 ${m(i)}장, 평행사변형 ${m(j)}장`,
        [[area(x), area(y)], [list(candidates.map(([k]) => k * x))], [i, j]],
      ];
    },
  }),
  family({
    key: "shared-base-production",
    lesson: 4,
    difficulty: "심화상",
    title: "높이 표 두 장으로 되찾는 공통 밑변",
    insight:
      "전체 넓이에서 공통 밑변의 약수 후보를 구하고, 이미 알려진 한 높이와 높이의 차를 함께 검사한다.",
    prerequisites: [inverse, "e5-1-2-1-c1"],
    prompt:
      "평행사변형과 삼각형을 각각 한 장 그렸다. 두 그림의 밑변은 같은 길이이고 $@$ cm부터 $@$ cm까지의 자연수이다. 평행사변형 높이는 $@$ cm이고 삼각형 높이도 cm 단위의 자연수이다. 두 그림 넓이의 합은 $@$ cm²이며, 삼각형 높이가 평행사변형 높이보다 길고 그 차는 $@$ cm를 넘지 않는다. 가능한 (공통 밑변, 삼각형 높이)를 모두 구하고 어떤 조건으로 다른 짝을 제외했는지 설명하시오.",
    editions: [
      [7, 13, 6, 120, 9],
      [7, 16, 8, 180, 10],
      [9, 18, 10, 240, 9],
      [10, 20, 12, 330, 12],
    ],
    explain([lo, hi, h, total, d]) {
      const doubled = 2 * total;
      const candidates = range(lo, hi)
        .filter((b) => doubled % b === 0)
        .map((b) => [b, doubled / b - 2 * h]);
      const valid = candidates.filter(([, t]) => t > h && t <= h + d);
      return [
        `${pairs(valid)} cm`,
        [
          `평행사변형의 넓이를 두 배 하면 공통 밑변에 높이 ${m(h)}의 두 배인 ${m(2 * h)}을 곱한 값이다. 삼각형의 넓이를 두 배 하면 같은 밑변에 삼각형 높이를 곱한 값이다. 따라서 평행사변형 높이의 두 배에 삼각형 높이를 더한 뒤 공통 밑변을 곱하면 두 넓이의 합을 두 배 한 ${eq(`${total}\\times2`, doubled)}가 된다.`,
          "삼각형 넓이를 두 배 하면 밑변과 높이의 곱임을 설명했다.",
          "평행사변형을 같은 밑변의 삼각형 두 장으로 바꿔 본다.",
          "한 도형만 두 배 한 뒤 그 합을 두 배 넓이로 썼다.",
        ],
        [
          `높이가 모두 cm 단위의 자연수여서 ${m(doubled)}가 밑변으로 나누어떨어져야 한다. 주어진 밑변 범위에서 그 약수는 ${list(candidates.map(([b]) => b))}이다. 그 수로 나눈 몫에서 ${m(2 * h)}을 빼면 짝은 차례로 ${pairs(candidates)}가 된다.`,
          "밑변 후보 중 약수 하나를 확인했다.",
          "각 밑변 후보에서 먼저 평행사변형의 넓이를 빼고 남은 넓이로 삼각형의 높이를 구한다.",
          `평행사변형 높이의 두 배인 ${m(2 * h)}을 빼지 않았다.`,
        ],
        [
          `삼각형 높이는 ${m(h)}보다 크고, 차가 ${m(d)} 이하여야 하므로 ${eq(`${h}+${d}`, h + d)}를 넘을 수 없다. 이 범위에 든 짝은 ${pairs(valid)}이다. 각각 원래 두 넓이의 합이 ${area(total)}이므로 모두 가능하다.`,
          "삼각형 높이가 더 길어야 하는 조건을 적용했다.",
          "각 짝에서 실제 높이의 차를 구해 양쪽 경계를 확인한다.",
          "높이 차가 작으면 삼각형 쪽이 짧아도 허용했다.",
        ],
      ];
    },
    check([lo, hi, h, s, d]) {
      const pairsWithInteger = range(lo, hi).flatMap((b) =>
        range(0, 2 * s)
          .filter((t) => 2 * b * h + b * t === 2 * s)
          .map((t) => [b, t]),
      );
      const valid = pairsWithInteger.filter(([, t]) => t > h && t - h <= d);
      return [
        `${pairs(valid)} cm`,
        [[`=${2 * s}$`], [pairs(pairsWithInteger)], [pairs(valid)]],
      ];
    },
  }),
];
