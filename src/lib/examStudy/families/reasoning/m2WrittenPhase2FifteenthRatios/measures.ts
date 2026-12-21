import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  checkFigure,
  frac,
  givens,
  m,
  mark,
  middleTwo,
  point,
  tex,
} from "../m2WrittenPhase2ThirteenthSimilarity/common";

const section = "닮은 도형의 넓이의 비와 부피의 비";
const [P, Q, R, S, T] = [..."PQRST"].map(point);

const spreadPrompt = (perimeter: number, gap: number, area: number) =>
  tex`서로 닮은 종이 도형 ${P}, ${Q}, ${R}이 있다. ${Q}의 둘레는 ${m(perimeter)}이고 넓이는 ${m(area)}이다. ${P}의 둘레는 ${Q}보다 ${m(gap)}만큼 짧고, ${R}의 둘레는 ${Q}보다 같은 길이만큼 길다. ${Q} 두 장의 넓이 합과 ${P}, ${R} 한 장씩의 넓이 합 중 어느 쪽이 얼마나 큰가? 둘레를 같은 길이만큼 줄이거나 늘려도 줄어든 넓이와 늘어난 넓이가 같지 않은 이유를 설명하시오.`;

const spreadAnswer = (difference: string) =>
  tex`${P}, ${R} 한 장씩의 넓이 합이 ${Q} 두 장의 넓이 합보다 ${m(difference)}만큼 크다.`;

function areaSpread(unit: number, step: number): ReasoningCase {
  const perimeter = 8 * unit;
  const gap = 8 * step;
  const area = 3 * unit ** 2;
  const low = unit - step;
  const high = unit + step;
  const shrink = area - 3 * low ** 2;
  const growth = 3 * high ** 2 - area;
  const difference = growth - shrink;
  const lengths = tex`${P}, ${Q}, ${R}의 둘레의 비는 ${m(tex`${perimeter - gap}:${perimeter}:${perimeter + gap}=${low}:${unit}:${high}`)}이다. 닮은 평면도형의 둘레는 대응변과 같은 비로 변하므로 이 비가 세 도형의 닮음비이다.`;
  const squares = tex`넓이는 밑변과 높이처럼 두 방향의 길이가 모두 같은 비로 변하므로 닮음비의 제곱에 비례한다. 길이의 비에서 ${Q}가 ${m(unit)}에 해당하고 그 넓이가 ${m(area)}이므로 넓이에서 제곱수에 곱하는 공통 수는 ${m(3)}이다. 따라서 ${Q}에서 ${P}로 줄면 넓이는 ${m(tex`3\times(${unit}^2-${low}^2)=${shrink}`)}만큼 줄고, ${Q}에서 ${R}로 늘면 넓이는 ${m(tex`3\times(${high}^2-${unit}^2)=${growth}`)}만큼 늘어난다.`;
  const balance = tex`일반적으로 길이의 비에서 가운데 값을 ${m("x")}, 그 양쪽의 같은 간격을 ${m("d")}라 하면 늘어난 제곱의 양 ${m(tex`(x+d)^2-x^2=2xd+d^2`)}은 줄어든 제곱의 양 ${m(tex`x^2-(x-d)^2=2xd-d^2`)}보다 ${m("2d^2")}만큼 크다. 넓이에도 이 차가 같은 비로 반영되므로 이번에는 ${m(tex`${growth}-${shrink}=${difference}`)}만큼 차이가 난다.`;
  const answer = spreadAnswer(String(difference));
  return {
    parameters: { perimeter, gap, area },
    branch: "가운데 둘레에서 같은 간격",
    content: spreadPrompt(perimeter, gap, area),
    answer,
    steps: [
      lengths,
      squares,
      balance,
      tex`가운데 도형의 넓이 하나씩을 ${P}, ${R}의 넓이와 비교했으므로 이 차는 두 묶음 전체의 넓이 차와 같다.`,
      answer,
    ],
    methods: [
      mark(
        lengths,
        "작은 도형 또는 큰 도형의 둘레를 구했다.",
        "가운데 도형의 둘레를 기준 단위로 두고 두 방향의 배율을 구했다.",
        "둘레 차가 같다는 조건을 둘레의 배율이 같다고 해석했다.",
      ),
      mark(
        squares,
        "닮음비의 제곱을 이용하여 늘거나 줄어든 넓이 중 한 값을 구했다.",
        "세 도형의 넓이를 각각 구한 뒤 가운데 도형을 빼서 양쪽 변화를 비교했다.",
        "넓이도 둘레와 같은 배율로 변한다고 보았다.",
      ),
      mark(
        balance,
        "늘어난 양과 줄어든 양의 차를 계산했다.",
        "작은, 큰 도형의 넓이 총합에서 가운데 도형 두 장의 넓이를 빼 전개하거나, 정사각형의 띠와 모서리 조각으로 제곱의 차를 설명했다.",
        "둘레의 변화량이 같아서 넓이 변화도 상쇄된다고 말했다.",
      ),
    ],
  };
}

function spreadGivens(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [perimeter, area, gap] = givens(
    content,
    (length, total, spacing) => spreadPrompt(length, spacing, total),
    3,
  );
  if (gap >= perimeter) throw Error("작은 도형의 둘레가 양수여야 합니다.");
  return { perimeter, gap, area };
}

const unevenEnd =
  "둘레의 증가량이 감소량보다 작을 때 두 넓이의 변화량을 각각 비교하여, 어느 묶음의 넓이 합이 얼마나 큰지 설명하시오.";
const unevenPrompt = (
  perimeter: number,
  area: number,
  below: number,
  above: number,
) =>
  tex`서로 닮은 종이 도형 ${P}, ${Q}, ${R}이 있다. ${Q}의 둘레는 ${m(perimeter)}이고 넓이는 ${m(area)}이다. ${P}의 둘레는 ${Q}보다 ${m(below)}만큼 짧고, ${R}의 둘레는 ${Q}보다 ${m(above)}만큼 길다. ${Q} 두 장과 ${P}, ${R} 한 장씩을 두 묶음으로 비교한다. ${unevenEnd}`;

function unevenAnswer(difference: number, divisor: number) {
  if (difference > 0) return spreadAnswer(frac(difference, divisor));
  if (!difference) return "두 묶음의 넓이 합은 같다.";
  return tex`${Q} 두 장의 넓이 합이 ${P}, ${R} 한 장씩의 넓이 합보다 ${m(frac(-difference, divisor))}만큼 크다.`;
}

function unevenCase(unit: number, step: number): ReasoningCase {
  const perimeter = 8 * unit;
  const area = 5 * unit ** 2;
  const small = unit - step;
  const large = unit + step - 1;
  const shrink = area - 5 * small ** 2;
  const growth = 5 * large ** 2 - area;
  const lengths = tex`세 둘레는 ${m(perimeter - 8 * step)}, ${m(perimeter)}, ${m(perimeter + 8 * (step - 1))}이고, 대응변의 길이 비도 이 둘레의 비와 같다. 비를 정리하면 ${m(tex`${small}:${unit}:${large}`)}이다.`;
  const areas = tex`넓이의 비는 길이 비의 제곱이고 가운데 도형의 넓이는 ${m(tex`5\times${unit}^2`)}이다. 작은 도형의 넓이는 ${m(tex`5\times${small}^2=${area - shrink}`)}, 큰 도형의 넓이는 ${m(tex`5\times${large}^2=${area + growth}`)}이다.`;
  const compare = tex`가운데 도형에 비해 작은 도형에서 ${m(shrink)}만큼 줄고 큰 도형에서 ${m(growth)}만큼 늘어난다. 따라서 두 묶음의 넓이 차는 ${m(tex`${growth}-${shrink}=${growth - shrink}`)}이고 그 부호로 어느 쪽이 큰지 알 수 있다.`;
  const answer = unevenAnswer(growth - shrink, 1);
  return {
    parameters: { perimeter, area, below: 8 * step, above: 8 * (step - 1) },
    branch: "비대칭 둘레 변화에서 감소한 넓이와 증가한 넓이를 따로 계산",
    content: unevenPrompt(perimeter, area, 8 * step, 8 * (step - 1)),
    answer,
    steps: [
      lengths,
      areas,
      compare,
      "둘레 증가량만으로 판단하면 늘어나기 전의 길이가 더 길다는 사실을 놓칠 수 있다.",
      answer,
    ],
    methods: [
      mark(
        lengths,
        "작은 도형 또는 큰 도형의 둘레를 바르게 구했다.",
        "가운데 도형의 둘레를 기준으로 두 도형의 닮음비를 각각 구했다.",
        "비대칭인 두 둘레 차를 같다고 놓았다.",
      ),
      mark(
        areas,
        "닮음비를 제곱해 한 도형의 넓이를 바르게 구했다.",
        "가운데 도형의 넓이에 대응하는 닮음비의 제곱을 나누어 넓이의 기준값을 구했다.",
        "둘레의 변화 비율을 넓이에 그대로 곱했다.",
      ),
      mark(
        compare,
        "늘어나거나 줄어든 넓이 중 하나를 바르게 구했다.",
        "두 묶음의 전체 넓이를 각각 계산해 비교했다.",
        "늘어난 둘레가 더 짧다는 이유만으로 넓이 증가량도 반드시 작다고 판단했다.",
      ),
    ],
  };
}

function unevenGivens(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [perimeter, area, below, above] = givens(content, unevenPrompt, 4);
  if (!(above < below && below < perimeter))
    throw Error("서로 다른 둘레의 증감을 확인해야 합니다.");
  const divisor = perimeter ** 2;
  const shrinkNumerator = area * (divisor - (perimeter - below) ** 2);
  const growNumerator = area * ((perimeter + above) ** 2 - divisor);
  return {
    perimeter,
    area,
    below,
    above,
    divisor,
    shrinkNumerator,
    growNumerator,
  };
}

export const equalPerimeterSpread: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-area-symmetric-perimeter-changes",
  geometryPoints: "PQR",
  title: "둘레가 같은 양만큼 변할 때 넓이 변화 비교하기",
  insight:
    "둘레 차가 대칭인 세 닮은 도형에서 제곱을 전개하면 일차항은 상쇄되고 두 간격의 제곱만 남는다. 늘어난 넓이와 줄어든 넓이가 다른 이유를 설명한다.",
  prerequisites: ["m2-01-07-c3"],
  cases: [
    ...[
      [4, 1],
      [5, 2],
      [5, 3],
      [6, 1],
      [6, 2],
      [7, 3],
      [7, 4],
      [8, 2],
      [8, 5],
      [9, 4],
      [9, 5],
      [10, 6],
    ].map(([unit, step]) => areaSpread(unit, step)),
    ...[5, 6, 7, 8].flatMap((unit) =>
      [2, 3, 4].map((step) => unevenCase(unit, step)),
    ),
  ],
  solve(content, figure) {
    if (content.endsWith(unevenEnd)) {
      const { divisor, shrinkNumerator, growNumerator } = unevenGivens(
        content,
        figure,
      );
      return unevenAnswer(growNumerator - shrinkNumerator, divisor);
    }
    const { perimeter, gap, area } = spreadGivens(content, figure);
    const smaller = (perimeter - gap) ** 2;
    const larger = (perimeter + gap) ** 2;
    return spreadAnswer(
      frac(area * (smaller + larger - 2 * perimeter ** 2), perimeter ** 2),
    );
  },
  methodEvidence(content, figure) {
    if (content.endsWith(unevenEnd)) {
      const {
        perimeter,
        area,
        below,
        above,
        divisor,
        shrinkNumerator,
        growNumerator,
      } = unevenGivens(content, figure);
      const shrink = shrinkNumerator / divisor;
      const grow = growNumerator / divisor;
      return [
        [m(perimeter - below), m(perimeter + above)],
        [`=${area - shrink}$`, `=${area + grow}$`],
        [m(`${grow}-${shrink}=${grow - shrink}`)],
      ];
    }
    const { perimeter, gap, area } = spreadGivens(content, figure);
    const denominator = perimeter ** 2;
    return [
      [tex`${perimeter - gap}:${perimeter}:${perimeter + gap}`],
      [
        tex`=${frac(area * (denominator - (perimeter - gap) ** 2), denominator)}$`,
        tex`=${frac(area * ((perimeter + gap) ** 2 - denominator), denominator)}$`,
      ],
      ["2xd+d^2", "2xd-d^2", tex`=${frac(2 * area * gap ** 2, denominator)}$`],
    ];
  },
};

const countPrompt = (
  smallSurface: number,
  largeSurface: number,
  volume: number,
  total: number,
  limit: number,
) =>
  tex`두 종류의 닮은 입체 모형 ${S}, ${T}가 있다. ${S} 한 개와 ${T} 한 개의 겉넓이의 비는 ${m(smallSurface)} 대 ${m(largeSurface)}이고, ${S} 한 개의 부피는 ${m(volume)}이다. 두 종류를 각각 적어도 한 개씩 골라 부피의 합이 목표 부피와 같게 한다. 목표 부피는 ${m(total)}이다. 두 종류를 합쳐 ${m(limit)}개 이하만 고를 수 있을 때 가능한 개수의 쌍을 모두 구하고, 다른 쌍이 없는 이유를 설명하시오.`;

type Counts = [small: number, large: number];
const countAnswer = (values: Counts[]) =>
  tex`${S}와 ${T}의 개수의 순서쌍은 ${values.map(([small, large]) => m(tex`(${small},${large})`)).join(", ")}이다.`;

function bundleCase(
  side: number,
  volumeUnit: number,
  remainder: number,
  baseCount: number,
  keepBoth: boolean,
): ReasoningCase {
  const cube = side ** 3;
  const smallVolume = 8 * volumeUnit;
  const largeVolume = cube * volumeUnit;
  const firstSmall = cube + remainder;
  const limit = firstSmall + baseCount - (keepBoth ? 0 : 1);
  const normalized = firstSmall * 8 + baseCount * cube;
  const total = volumeUnit * normalized;
  const secondLarge = baseCount + 8;
  const candidates: Counts[] = [
    [firstSmall, baseCount],
    [remainder, secondLarge],
  ];
  const values = candidates.filter(([small, large]) => small + large <= limit);
  const scale = tex`겉넓이의 비 ${m(tex`4:${side ** 2}`)}에서 대응하는 길이의 비는 ${m(tex`2:${side}`)}이다. 부피의 비는 닮음비의 세제곱 ${m(tex`8:${cube}`)}이므로 ${T} 한 개의 부피는 ${m(largeVolume)}이다. ${S}, ${T}의 개수를 각각 ${m("x")}, ${m("y")}라고 하면 부피의 합을 ${m(volumeUnit)}로 나누어 ${m(tex`8x+${cube}y=${normalized}`)}를 얻는다.`;
  const exhaust = tex`${m(tex`y=${baseCount}`)}일 때 ${m(tex`x=${firstSmall}`)}이므로 부피 조건에 맞는다. 이 쌍과 부피가 같은 다른 쌍에서는 ${m("y")}의 차에 ${m(cube)}를 곱한 값이 ${m(8)}의 배수여야 한다. ${m(cube)}는 홀수이므로 ${m("y")}의 차 자체가 ${m(8)}의 배수이다. 따라서 ${m("y")}는 ${m(baseCount)}에서 ${m(8)}씩 늘리거나 줄여야 한다. ${m(tex`y=${baseCount - 8}`)}부터는 양수가 아니고, ${m(tex`y=${baseCount + 16}`)}부터는 ${T}만 골라도 부피의 합을 초과한다. ${m(tex`y=${secondLarge}`)}일 때는 ${m(tex`x=${remainder}`)}이므로 양수인 부피 후보는 두 쌍이다.`;
  const capacity = tex`두 후보의 전체 개수는 각각 ${m(firstSmall + baseCount)}개와 ${m(remainder + secondLarge)}개이다. 제한이 ${m(limit)}개이므로 ${keepBoth ? "두 쌍 모두 조건에 맞는다." : "둘째 쌍만 조건에 맞는다."}`;
  const answer = countAnswer(values);
  return {
    parameters: { largeSurface: side ** 2, volume: smallVolume, total, limit },
    branch: keepBoth ? "두 쌍 허용" : "한 쌍 허용",
    content: countPrompt(4, side ** 2, smallVolume, total, limit),
    answer,
    steps: [
      scale,
      exhaust,
      capacity,
      tex`남은 후보는 각각 두 종류의 개수가 양의 정수이고, 두 모형의 부피를 해당 개수만큼 더하면 요구한 부피가 된다.`,
      answer,
    ],
    methods: [
      mark(
        scale,
        "겉넓이의 비에서 대응하는 길이의 비를 찾았거나 부피의 비까지 구했다.",
        "부피비로 각 부피를 구하고 단위로 나누지 않은 식을 세웠다.",
        "겉넓이의 비를 부피에 그대로 적용했다.",
      ),
      mark(
        exhaust,
        "부피에 맞는 한 쌍을 찾았거나 큰 모형 개수의 범위를 정했다.",
        "큰 모형의 가능한 개수를 범위 내에서 전부 대입하여 작은 모형이 양의 정수 개 나오는 쌍을 확인했다.",
        "한 쌍을 찾은 뒤 다른 해를 확인하지 않았다.",
      ),
      mark(
        capacity,
        "부피 후보 한 쌍에 대해 전체 개수 제한을 바르게 판단했다.",
        "부피 조건을 검사할 때부터 전체 개수 제한을 함께 반영했다.",
        "전체 개수 제한을 두 종류 각각의 개수에 따로 적용했다.",
      ),
    ],
  };
}

function countGivens(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [smallSurface, largeSurface, volume, total, limit] = givens(
    content,
    countPrompt,
    5,
  );
  const smallSide = Math.sqrt(smallSurface);
  const largeSide = Math.sqrt(largeSurface);
  if (
    smallSide !== 2 ||
    largeSide <= smallSide ||
    !Number.isInteger(largeSide) ||
    largeSide % 2 === 0 ||
    volume % 8 !== 0
  )
    throw Error("모형의 닮음비와 부피 조건을 확인하세요.");
  const common = volume / 8;
  const cube = largeSide ** 3;
  const largeVolume = common * cube;
  const candidates: Counts[] = [];
  for (let large = 1; large * largeVolume < total; large++) {
    const small = (total - large * largeVolume) / volume;
    if (Number.isInteger(small)) candidates.push([small, large]);
  }
  const values = candidates.filter(([small, large]) => small + large <= limit);
  if (candidates.length !== 2 || !values.length)
    throw Error("두 부피 후보와 전체 개수 조건이 필요합니다.");
  return {
    candidates,
    values,
    largeSide,
    largeVolume,
    normalized: total / common,
  };
}

export const volumeBundleCandidates: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-volume-count-under-cap",
  geometryPoints: "ST",
  title: "닮은 입체 모형으로 같은 부피를 만드는 모든 개수 찾기",
  insight:
    "겉넓이의 비에서 부피를 복원한 뒤 같은 부피를 유지하는 두 모형의 교환 단위를 찾는다. 그 교환으로 생기는 정수 후보를 전체 개수 제한으로 가른다.",
  prerequisites: ["m2-06-01-c8"],
  cases: (
    [
      [3, 2, 2, 1, true],
      [3, 3, 3, 2, false],
      [3, 2, 5, 3, true],
      [3, 4, 8, 4, false],
      [3, 5, 4, 5, true],
      [3, 3, 6, 6, false],
      [5, 2, 2, 1, false],
      [5, 3, 5, 2, true],
      [5, 2, 6, 3, false],
      [5, 4, 7, 4, true],
      [5, 3, 9, 5, false],
      [5, 2, 4, 6, true],
    ] as const
  ).map(([side, unit, remainder, count, both]) =>
    bundleCase(side, unit, remainder, count, both),
  ),
  solve(content, figure) {
    return countAnswer(countGivens(content, figure).values);
  },
  methodEvidence(content, figure) {
    const {
      candidates: [[a, b], [c, d]],
      largeSide,
      largeVolume,
      normalized,
    } = countGivens(content, figure);
    return [
      [
        tex`2:${largeSide}`,
        m(largeVolume),
        tex`8x+${largeSide ** 3}y=${normalized}`,
      ],
      [tex`y=${b}`, tex`x=${a}`, tex`y=${d}`, tex`x=${c}`],
      [m(a + b), m(c + d)],
    ];
  },
};
