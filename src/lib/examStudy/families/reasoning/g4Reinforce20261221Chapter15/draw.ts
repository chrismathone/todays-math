import {
  ends,
  explain,
  family,
  list,
  m,
  mark,
  only,
  prior,
  proof,
  range,
  requireCondition,
  sum,
} from "./shared";

const lengths = (values: readonly number[]) => `차례로 ${list(values, "칸")}`;

const mixedIcons = family({
  key: "mixed-icons",
  lesson: 2,
  difficulty: "심화하",
  title: "크기가 다른 그림 기호를 막대 길이로 바꾸기",
  insight:
    "큰 그림과 작은 그림의 개수를 따로 수량으로 환산한 뒤 새 눈금으로 묶어 두 표현을 맞춘다.",
  prerequisites: [prior.mixedIcons, prior.grouping],
  prompt:
    "그림그래프에서 큰 화분 그림 하나는 모종 $@$개, 작은 화분 그림 하나는 $@$개를 나타낸다. 솔은 큰 그림 $@$개와 작은 그림 $@$개, 별은 큰 그림 $@$개와 작은 그림 $@$개로 나타냈다. 한 칸에 모종 $@$개인 막대그래프로 바꿀 때 솔과 별의 막대를 차례로 몇 칸씩 그려야 하는지 설명하시오.",
  editions: [
    [6, 2, 2, 3, 3, 1, 2],
    [8, 2, 2, 1, 1, 3, 2],
    [9, 3, 2, 1, 1, 4, 3],
    [10, 5, 1, 4, 2, 1, 5],
  ],
  explain([large, small, a, b, c, d, step]) {
    const x = large * a + small * b,
      y = large * c + small * d;
    const h = x / step,
      j = y / step;
    const equal = h === j;
    return explain(
      lengths([h, j]),
      "두 종류의 그림은 하나가 뜻하는 개수가 서로 다르다.",
      [
        mark(
          `솔의 큰 그림은 ${m(`${large}\\times${a}=${large * a}`)}개, 작은 그림은 ${m(`${small}\\times${b}=${small * b}`)}개를 나타낸다. 모종은 ${m(`${large * a}+${small * b}=${x}`)}개이다.`,
          "솔의 한 종류의 그림을 모종 수로 바꾸었다.",
          "그림마다 뜻하는 모종 수를 적어 더해도 된다.",
          "솔의 큰 그림과 작은 그림의 개수만 더했다.",
        ),
        mark(
          `별의 큰 그림은 ${m(`${large}\\times${c}=${large * c}`)}개, 작은 그림은 ${m(`${small}\\times${d}=${small * d}`)}개를 나타낸다. 모종은 ${m(`${large * c}+${small * d}=${y}`)}개이다.`,
          "별의 한 종류의 그림을 모종 수로 바꾸었다.",
          "작은 그림 여러 개를 큰 그림 하나로 먼저 바꾸어 세어도 된다.",
          "솔의 작은 그림 개수를 별에도 적용했다.",
        ),
        mark(
          `한 칸에 ${m(step)}개씩 넣으면 솔은 ${m(`${x}\\div${step}=${h}`)}칸, 별은 ${m(`${y}\\div${step}=${j}`)}칸이다. 두 막대 모두 영에서 시작하여 그 길이만큼 그린다.`,
          "한 막대의 칸 수를 바르게 구했다.",
          "한 칸에 들어가는 수를 더해 모종 수가 되는 칸까지 세어도 된다.",
          "그림 한 개를 막대 한 칸으로 그대로 옮겼다.",
        ),
      ],
      equal
        ? "두 모둠의 모종 수가 같아서 막대의 끝은 같은 높이에 온다."
        : "두 막대는 같은 눈금으로 그려 실제 모종 수의 크기를 길이로 비교할 수 있다.",
    );
  },
  check([large, small, a, b, c, d, step]) {
    const actual = [
      [a, b],
      [c, d],
    ].map(([p, q]) => sum([...Array(p).fill(large), ...Array(q).fill(small)]));
    const heights = actual.map((value) =>
      only(range(1, 30).filter((cells) => cells * step === value)),
    );
    return proof(
      lengths(heights),
      ends(actual.slice(0, 1)),
      ends(actual.slice(1)),
      ends(heights),
    );
  },
});

const crookedAxis = family({
  key: "crooked-axis",
  lesson: 2,
  difficulty: "심화하",
  title: "한 곳만 잘못 적은 세로 눈금 고치기",
  insight:
    "같은 간격의 눈금에서 어느 한 곳의 숫자만 잘못되었을 때 두 올바른 눈금의 공통 크기로 판별한다.",
  prerequisites: [prior.sameUnit, prior.grouping],
  prompt:
    "종이꽃 수를 나타낼 막대그래프의 세로축을 긋고, 영에서 한 칸, 두 칸, 세 칸 위에 차례로 $@$, $@$, $@$을 적었다. 영과 세 수 중 두 수는 맞고 나머지 한 수만 잘못 썼다. 잘못 적은 수를 바르게 고친 뒤 가 모둠 $@$송이와 나 모둠 $@$송이의 막대를 각각 몇 칸 그려야 하는지 설명하시오.",
  editions: [
    [3, 8, 9, 6, 12],
    [5, 10, 18, 15, 25],
    [6, 8, 12, 8, 20],
    [7, 14, 18, 7, 28],
  ],
  explain([a, b, c, x, y]) {
    const guesses = [a, b / 2, c / 3];
    const step =
      guesses[0] === guesses[1] || guesses[0] === guesses[2] ? a : b / 2;
    const index = guesses.findIndex((v) => v !== step);
    const fixed = (index + 1) * step;
    const h = x / step,
      j = y / step;
    return explain(
      `잘못 적은 ${m([a, b, c][index])}을 ${m(fixed)}로 고치고 ${lengths([h, j])}`,
      "영에서 출발한 눈금의 값은 한 칸씩 갈 때마다 같은 수만큼 늘어야 한다.",
      [
        mark(
          `첫 눈금이 맞으면 한 칸에 ${m(a)}송이이다. 둘째 눈금이 맞으면 ${m(`${b}\\div2=${b / 2}`)}송이, 셋째 눈금이 맞으면 ${m(`${c}\\div3=${c / 3}`)}송이이다.`,
          "한 칸 위의 수와 두 칸 또는 세 칸 위의 수를 한 칸의 값으로 바꾸어 보았다.",
          "각 눈금 후보로 한 칸씩 더해 보아도 된다.",
          "세 숫자 사이의 차가 모두 한 칸의 값이라고 생각했다.",
        ),
        mark(
          `${m(step)}송이가 두 눈금에서 나왔으므로 한 칸의 값이다. 올바른 숫자는 아래에서부터 ${list([step, 2 * step, 3 * step])}이므로 ${m(index + 1)}번째 눈금은 ${m(fixed)}이어야 한다.`,
          "두 눈금에서 같은 한 칸의 값이 나옴을 확인했다.",
          "원래 세 수 중 두 수를 그대로 유지하는 눈금 배열을 찾아도 된다.",
          "서로 다른 후보를 모두 더해 눈금을 정했다.",
        ),
        mark(
          `가는 ${m(`${x}\\div${step}=${h}`)}칸, 나는 ${m(`${y}\\div${step}=${j}`)}칸으로 그린다.`,
          "한 모둠의 길이를 올바르게 구했다.",
          "같은 칸 값을 더해 각 모둠의 수가 되는 자리까지 그려도 된다.",
          "잘못 적은 숫자 자체를 한 칸의 값으로 사용했다.",
        ),
      ],
      "두 막대의 시작은 영에 맞추고 필요한 눈금선까지 같은 간격으로 이어 그린다.",
    );
  },
  check([a, b, c, x, y]) {
    const step = only(
      range(1, Math.max(a, b, c)).filter(
        (k) => [a, b, c].filter((n, i) => n === k * (i + 1)).length === 2,
      ),
    );
    const i = [a, b, c].findIndex((n, i) => n !== step * (i + 1));
    const h = [x, y].map((n) =>
      only(range(1, 20).filter((l) => step * l === n)),
    );
    return proof(
      `잘못 적은 ${m([a, b, c][i])}을 ${m(step * (i + 1))}로 고치고 ${lengths(h)}`,
      [a, ...ends([b / 2, c / 3])],
      step * (i + 1),
      ends(h),
    );
  },
});

function halfHeight(whole: number, half: boolean) {
  return `${m(whole)}칸${half ? " 반" : ""}`;
}

const halfCell = family({
  key: "half-cell",
  lesson: 2,
  difficulty: "심화중",
  title: "온눈금으로 같은 길이가 된 두 막대 되살리기",
  insight:
    "두 수를 같은 온칸 길이로 둥글려 쓰면 차이가 사라진다. 같은 반 칸 단위에서 그 차가 실제 몇 칸인지 복원한다.",
  prerequisites: [prior.remainder, prior.grouping],
  prompt:
    "한 칸에 $@$개인 모빌 재료 막대그래프를 그린다. 가와 나의 재료는 차례로 $@$개와 $@$개이다. 영에서 시작해 온칸까지만 모두 채운 초안에서는 두 막대의 길이가 같았다. 자료가 정확히 나타나도록 반 칸까지 써서 각각의 길이를 정하고, 끝 높이의 차와 초안에서 차이가 보이지 않은 까닭을 설명하시오.",
  editions: [
    [4, 12, 14],
    [6, 21, 18],
    [8, 32, 36],
    [10, 55, 50],
  ],
  explain([step, a, b]) {
    const whole = Math.floor(a / step),
      half = step / 2;
    const A = halfHeight(whole, a > b),
      B = halfHeight(whole, b > a);
    const answer = `가 ${A}, 나 ${B}, 끝 높이의 차는 반 칸`;
    return explain(
      answer,
      "두 막대를 모두 영에서 시작하고, 같은 간격으로 그린다.",
      [
        mark(
          `온칸 ${m(whole)}개를 채우면 ${m(`${whole}\\times${step}=${whole * step}`)}개를 나타내고 다음 온칸까지 채우면 ${m(`${whole * step}+${step}=${(whole + 1) * step}`)}개를 나타낸다. 두 재료 수 모두 앞의 온칸들만 가득 채울 수 있다.`,
          "초안에서 같은 온칸 수로 그린 이유를 밝혔다.",
          "각 수를 나누어 몫이 같음을 확인해도 된다.",
          "두 자료의 실제 수가 같으므로 초안이 같다고 말했다.",
        ),
        mark(
          `큰 쪽은 온칸을 채운 뒤 ${m(`${Math.max(a, b)}-${whole * step}=${half}`)}개가 남는다. 한 칸 ${m(step)}개의 절반은 ${m(`${step}\\div2=${half}`)}개이므로 남은 양은 반 칸이다.`,
          "온칸을 다 채우고 남은 개수를 구했다.",
          "반 칸에 해당하는 개수를 두 번 더해 한 칸을 확인해도 된다.",
          "남은 재료를 온칸 하나로 나타냈다.",
        ),
        mark(
          `가의 끝은 ${A} 높이에, 나의 끝은 ${B} 높이에 맞춘다. 긴 막대의 끝은 짧은 막대의 끝에서 반 칸 위에 놓인다.`,
          "둘 중 더 긴 막대에 반 칸을 더 그렸다.",
          "반 칸을 한 단위로 하여 두 막대를 세어 비교해도 된다.",
          "두 막대에 반 칸을 모두 더했다.",
        ),
      ],
      "초안에서는 온칸 다음의 반 칸을 그리지 않았으므로 재료 수의 차가 보이지 않았다.",
    );
  },
  check([step, a, b]) {
    const half = step / 2;
    requireCondition(Number.isInteger(half));
    const [u, v] = [a, b].map((n) =>
      only(range(1, 30).filter((i) => half * i === n)),
    );
    requireCondition(
      Math.abs(u - v) === 1 && Math.floor(u / 2) === Math.floor(v / 2),
    );
    const w = Math.floor(u / 2);
    return proof(
      `가 ${halfHeight(w, u % 2 === 1)}, 나 ${halfHeight(w, v % 2 === 1)}, 끝 높이의 차는 반 칸`,
      ends([step * w, step * (w + 1)]),
      ends([half]),
      "반 칸 위",
    );
  },
});

const labelStride = family({
  key: "label-stride",
  lesson: 2,
  difficulty: "심화중",
  title: "필수 눈금 두 곳이 들어가는 숫자 간격 정하기",
  insight:
    "막대를 바꾸지 않고 숫자를 쓰는 간격만 바꾼다. 표시 수 제한과 필요한 숫자 두 개를 함께 확인한다.",
  prerequisites: [prior.unitSize, prior.grouping],
  prompt:
    "높이 $@$칸인 빈 막대그래프에 한 칸을 $@$개로 정했다. 영에 숫자를 쓰고 나서 두 칸, 세 칸, 네 칸 중 한 간격을 골라 그 간격마다 숫자를 쓴다. 맨 위 눈금까지 숫자는 영을 포함해 $@$개 이하로 써야 하고, $@$개와 $@$개 눈금에도 숫자를 써야 한다. 조건에 맞는 간격 중 가장 작은 간격을 고르고, 실제로 쓸 숫자를 모두 쓰시오.",
  editions: [
    [16, 2, 5, 16, 24],
    [12, 3, 5, 18, 36],
    [12, 4, 7, 16, 32],
    [15, 5, 7, 15, 45],
  ],
  explain([height, step, cap, a, b]) {
    const ticks = (gap: number) =>
      range(0, Math.floor(height / gap)).map((count) => count * step * gap);
    const candidates = [2, 3, 4];
    const tested = candidates.map((gap) => ({ gap, values: ticks(gap) }));
    const fit = tested.filter(
      ({ values }) =>
        values.length <= cap && values.includes(a) && values.includes(b),
    );
    requireCondition(fit.length > 0);
    const { gap, values } = fit[0];
    return explain(
      `${m(gap)}칸 간격, ${list(values)}`,
      "숫자를 적는 곳이 달라져도 그래프 한 칸이 나타내는 양은 그대로이다.",
      [
        mark(
          `꼭 써야 하는 ${m(a)}와 ${m(b)}는 각각 영에서 ${m(`${a}\\div${step}=${a / step}`)}칸과 ${m(`${b}\\div${step}=${b / step}`)}칸 위에 있다.`,
          "꼭 숫자를 써야 할 두 곳 중 한 곳의 칸 수를 구했다.",
          "한 칸의 값만큼 뛰어 세어 두 곳을 찾아도 된다.",
          "눈금에 적을 수를 칸 수로 읽었다.",
        ),
        mark(
          tested
            .map(
              ({ gap, values }) =>
                `${m(gap)}칸마다 ${m(gap * step)}개씩 수가 커진다. 영부터 ${list(values)}를 쓰게 되어 숫자는 ${m(values.length)}개이고, ${values.includes(a) && values.includes(b) ? "필요한 두 수가 모두 들어간다" : "필요한 두 수가 모두 들어가지는 않는다"}.`,
            )
            .join(" "),
          "간격 두 가지에서 쓸 수나 표시 개수를 확인했다.",
          "격자에 후보별 표시를 직접 해 보아도 된다.",
          "영에 적는 숫자를 표시 개수에서 빼었다.",
        ),
        mark(
          `숫자가 ${m(cap)}개 이하이면서 필요한 두 수를 모두 쓰는 간격은 ${list(
            fit.map((row) => row.gap),
            "칸",
          )}이다. 그대로 그릴 때 가장 작은 간격은 ${m(gap)}칸이다.`,
          "선택한 간격에서 두 조건을 확인했다.",
          "작은 간격부터 조건을 검사하여 처음 맞는 곳에서 멈추어도 된다.",
          "숫자 개수만 확인하고 필요한 눈금 하나가 빠진 간격을 골랐다.",
        ),
      ],
      `따라서 영부터 차례로 ${list(values)}를 쓴다.`,
    );
  },
  check([height, step, cap, a, b]) {
    const all = range(2, 4).map((gap) => ({
      gap,
      values: range(0, height)
        .filter((i) => i % gap === 0)
        .map((i) => i * step),
    }));
    const legal = all.filter(
      ({ values }) =>
        values.includes(a) && values.includes(b) && values.length <= cap,
    );
    requireCondition(legal.length > 0 && a % step === 0 && b % step === 0);
    const { gap, values } = legal[0];
    return proof(
      `${m(gap)}칸 간격, ${list(values)}`,
      ends([a / step, b / step]),
      all.map(({ values }) => m(values.length) + "개이고"),
      gap,
    );
  },
});

const pairTotals = family({
  key: "pair-totals",
  lesson: 2,
  difficulty: "심화상",
  title: "두 항목씩 합친 표에서 막대 세 개 복원하기",
  insight:
    "세 쌍의 합을 더하면 각 항목이 두 번 세어진다. 전체를 복원한 뒤 쌍의 합을 덜어 개별 막대를 그린다.",
  prerequisites: [prior.total, prior.grouping],
  prompt:
    "전시 작품 수를 가, 나, 다 세 동아리의 막대그래프로 그리려고 한다. 남은 기록에는 가와 나의 합이 $@$점, 가와 다의 합이 $@$점, 나와 다의 합이 $@$점이라고 적혀 있다. 영에서 시작하고 한 칸에 $@$점을 나타낼 때 세 막대의 길이를 차례로 구하고, 기록에 맞는 까닭을 설명하시오.",
  editions: [
    [18, 24, 26, 2],
    [24, 30, 36, 3],
    [36, 44, 56, 4],
    [45, 55, 60, 5],
  ],
  explain([p, q, r, step]) {
    const double = p + q + r,
      total = double / 2;
    const a = total - r,
      b = total - q,
      c = total - p;
    const heights = [a / step, b / step, c / step];
    return explain(
      lengths(heights),
      "세 기록을 섞지 않고 각각 어느 두 동아리의 합인지 살핀다.",
      [
        mark(
          `세 합을 더하면 가, 나, 다의 작품이 각각 두 번 들어간다. 그 합은 ${m(`${p}+${q}+${r}=${double}`)}점이므로 실제 전체는 ${m(`${double}\\div2=${total}`)}점이다.`,
          "동아리별 작품이 두 번씩 세어짐을 밝혔다.",
          "가와 나, 가와 다를 더한 뒤 나와 다의 합을 덜어 가가 두 번 남는 것을 이용해도 된다.",
          "세 합을 더한 값을 실제 전체로 보았다.",
        ),
        mark(
          `전체에서 나와 다의 합을 빼면 가의 ${m(`${total}-${r}=${a}`)}점이 남는다. 같은 방법으로 나는 ${m(`${total}-${q}=${b}`)}점, 다는 ${m(`${total}-${p}=${c}`)}점이다.`,
          "전체에서 알맞은 쌍을 빼서 동아리 한 곳의 수를 되찾았다.",
          "한 동아리의 작품 수를 정한 뒤 두 쌍의 합에서 빼어 나머지를 찾아도 된다.",
          "가를 찾으면서 전체에서 가와 나의 합을 뺐다.",
        ),
        mark(
          `작품을 ${m(step)}점씩 같은 칸에 넣어 생각하면 가는 ${m(`${a}\\div${step}=${heights[0]}`)}칸, 나는 ${m(`${b}\\div${step}=${heights[1]}`)}칸, 다는 ${m(`${c}\\div${step}=${heights[2]}`)}칸이다.`,
          "막대 하나 이상의 길이를 정확히 정했다.",
          "가능한 칸 수를 곱하여 각 동아리의 작품 수를 찾아도 된다.",
          "작품 수를 그대로 칸 수로 사용했다.",
        ),
      ],
      `가와 나는 ${m(`${a}+${b}=${p}`)}점, 가와 다는 ${m(`${a}+${c}=${q}`)}점, 나와 다는 ${m(`${b}+${c}=${r}`)}점으로 원래 기록과 모두 맞는다.`,
    );
  },
  check([p, q, r, step]) {
    const a = only(
      range(1, Math.min(p, q) - 1).filter((x) => p - x + (q - x) === r),
    );
    const amounts = [a, p - a, q - a];
    const cells = amounts.map((n) =>
      only(range(1, 30).filter((x) => x * step === n)),
    );
    return proof(
      lengths(cells),
      ends([sum(amounts)]),
      ends(amounts),
      ends(cells),
    );
  },
});

const coarsenedGrid = family({
  key: "coarsened-grid",
  lesson: 2,
  difficulty: "심화상",
  title: "온칸까지만 그린 막대의 나머지 배치",
  insight:
    "온칸 몫으로 표현된 양을 제거하고, 남은 양을 세 항목에 배치할 후보를 나머지 범위와 대소로 걸러 정확한 끝을 지정한다.",
  prerequisites: [prior.total, prior.remainderRange],
  chart: { labels: ["가", "나", "다"], unit: "(개)", labelEvery: 2 },
  prompt:
    "세 화단의 팻말 개수를 그릴 때 한 칸에 $@$개씩, 가득 채울 수 있는 온칸까지만 그렸다. 팻말은 모두 $@$개이다. 막대에 아직 나타내지 못한 팻말은 나가 가보다 한 개 더 많고, 다가 나보다 더 많다. 정확한 막대를 그리도록 세 화단 막대의 끝에 더 나타낼 개수와 실제 팻말 수를 차례로 구하고 설명하시오.",
  editions: [
    [4, 12, 16, 20, 4, 52],
    [5, 10, 20, 25, 5, 60],
    [5, 15, 25, 20, 5, 67],
    [6, 24, 18, 30, 6, 82],
  ],
  explain([step, total], { values }) {
    const plotted = sum(values);
    const extra = total - plotted;
    const candidates = range(0, step - 2).map((a) => [
      a,
      a + 1,
      extra - a - (a + 1),
    ]);
    const legal = only(candidates.filter(([, b, c]) => c > b && c < step));
    const actual = values.map((n, i) => n + legal[i]);
    const answer = `더 나타낼 수 ${list(legal, "개")}, 실제 ${list(actual, "개")}`;
    return explain(
      answer,
      "막대의 끝은 이미 그린 양을 나타내므로 원래 개수를 알려면 아직 그리지 못한 양도 찾아야 한다.",
      [
        mark(
          `그림에서 세 막대의 끝은 ${list(values, "개")}이고 합은 ${m(`${values.join("+")}=${plotted}`)}개이다. 아직 표시하지 못한 팻말은 ${m(`${total}-${plotted}=${extra}`)}개이다.`,
          "세 막대 끝의 개수를 읽거나 그 합을 구했다.",
          "채운 온칸 합에 한 칸의 개수를 곱해도 된다.",
          "세 막대 끝의 합을 원래 합으로 보았다.",
        ),
        mark(
          `온칸을 모두 채운 뒤 남은 수는 화단마다 ${m(step)}개보다 작다. 가를 ${m(0)}개부터 ${m(step - 2)}개까지 놓아 보면 나는 그보다 한 개 더 많고, 다에는 나머지를 배정한다. ${candidates
            .map(([a, b, c]) =>
              c < 0
                ? `가 ${m(a)}개와 나 ${m(b)}개만으로 ${m(extra)}개를 넘으므로 맞지 않는다.`
                : `가 ${m(a)}개와 나 ${m(b)}개이면 다는 ${m(`${extra}-${a}-${b}=${c}`)}개여서 ${c >= step ? "다에서 온칸을 더 채울 수 있다" : c <= b ? "다가 나보다 많지 않다" : "모든 조건에 맞는다"}.`,
            )
            .join(" ")}`,
          "남는 수가 한 칸의 값보다 작아야 함을 밝히고 후보를 하나 이상 확인했다.",
          "다의 가능한 나머지를 먼저 쓰고 가와 나를 하나 차로 나누어도 된다.",
          "한 칸을 더 채울 수 있는 후보도 포함했다.",
        ),
        mark(
          `남는 수는 ${list(legal, "개")}이다. 앞서 읽은 막대 끝에 더하면 ${actual.map((n, i) => m(`${values[i]}+${legal[i]}=${n}`) + "개").join(", ")}이다.`,
          "남는 수를 알맞은 화단의 막대에 더한 경우가 하나 이상 있다.",
          "막대 끝을 한 개씩 올려 실제 수량을 확인해도 된다.",
          "원래 막대의 값 대신 남은 개수만 써서 끝 높이를 정했다.",
        ),
      ],
      "이 실제 개수에 맞추어 각 막대의 끝을 이어 그린다.",
    );
  },
  check([step, total], { values, step: gridStep }) {
    requireCondition(step === gridStep);
    const legal = only(
      range(0, step - 1).flatMap((c) =>
        range(0, c - 1).flatMap((b) =>
          range(0, b - 1)
            .filter((a) => a + 1 === b && sum(values) + a + b + c === total)
            .map((a) => [a, b, c]),
        ),
      ),
    );
    const actual = values.map((n, i) => n + legal[i]);
    return proof(
      `더 나타낼 수 ${list(legal, "개")}, 실제 ${list(actual, "개")}`,
      ends([total - sum(values)]),
      "모든 조건에 맞는다",
      ends(actual),
    );
  },
});

export const drawFamilies = [
  mixedIcons,
  crookedAxis,
  halfCell,
  labelStride,
  pairTotals,
  coarsenedGrid,
];
