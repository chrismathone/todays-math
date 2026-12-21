import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

type Chart = "barChart" | "lineChart";
const bars = ["가", "나", "다", "라"];
const days = ["월", "화", "수", "목", "금"];
const nums = (text: string) =>
  [...text.matchAll(/\$(\d+)\$/g)].map((match) => Number(match[1]));

function chart(
  kind: Chart,
  values: readonly (number | null)[],
  step: number,
  unit: string,
  axisAtLeast = 1,
) {
  const labels = kind === "barChart" ? bars : days;
  const max = Math.max(axisAtLeast, ...values.map((value) => value ?? 0));
  const intervals = Math.ceil(max / step);
  const tickStride = Math.max(1, Math.ceil(intervals / 10));
  return {
    version: "elem-1",
    kind,
    values: values.map((value, i) => ({
      label: labels[i],
      ...(value === null ? { unknown: true } : { value }),
    })),
    yMax: intervals * step,
    yStep: step,
    yLabel: unit,
    ...(kind === "barChart" && {
      gridStep: step,
      tickLabels: Array.from(
        { length: Math.floor(intervals / tickStride) + 1 },
        (_, i) => i * step * tickStride,
      ),
    }),
  };
}

function readChart(
  figure: NumericTask["figureSpec"] | null,
  labels: readonly string[],
  missing: readonly string[] = [],
) {
  const values = figure?.values;
  if (!Array.isArray(values) || values.length !== labels.length)
    throw Error("그래프의 항목을 모두 읽을 수 없습니다.");
  return values.map((item, i) => {
    if (
      item?.label !== labels[i] ||
      (missing.includes(labels[i])
        ? item.unknown !== true || item.value !== undefined
        : !Number.isSafeInteger(item.value) || item.value < 0)
    )
      throw Error("그래프의 항목과 값이 올바르지 않습니다.");
    return item.value as number;
  });
}

const barRead = elementaryChoice("초4", "1-5-1", {
  version: "2",
  difficulty: "심화상",
  figure: "elem-1",
  figureKind: "barChart",
  title: "막대 전체의 합과 숨은 두 항목의 차로 각각의 값 찾기",
  basis: "그래프에서 알려진 두 값을 읽고 전체 합과 차를 동시에 이용한다.",
  make(rng) {
    const a = intBetween(rng, 4, 9);
    const b = intBetween(rng, 10, 16);
    const c = intBetween(rng, 6, 15);
    const gap = intBetween(rng, 3, 8);
    const d = c + gap;
    const total = a + b + c + d;
    return {
      parameters: { a, b, c, d },
      figureSpec: chart("barChart", [a, b, null, null], 2, "권", 26),
      stem: `네 모둠의 독서 기록을 나타낸 막대그래프입니다. 전체는 $${total}$권이고, 라 모둠은 다 모둠보다 $${gap}$권 많습니다. 다 모둠은 몇 권을 읽었습니까?`,
      answer: c,
      distractors: [d, c + d, c - 1, c + d + gap],
      solution: `그래프에서 가와 나를 읽으면 각각 $${a}$권, $${b}$권입니다. 전체에서 이들을 빼면 다와 라의 합이 $${c + d}$권입니다. 여기서 차이인 $${gap}$권을 빼면 다 모둠 두 개의 양과 같으므로 $${2 * c}\\div2=${c}$권입니다.`,
    };
  },
  solve(stem, choices, figure) {
    const [a, b] = readChart(figure, bars, ["다", "라"]);
    const [total, gap] = nums(stem);
    return choices.find((c) => a + b + c + (c + gap) === total) ?? NaN;
  },
});

const barDraw = (["심화중", "심화상"] as const).map((difficulty) =>
  elementaryChoice("초4", "1-5-2", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "barChart",
    title:
      difficulty === "심화중"
        ? "빠진 막대를 눈금에 맞춰 완성"
        : "두 막대 끝의 가운데 높이에 그리기",
    basis:
      difficulty === "심화중"
        ? "그려진 막대의 자료를 읽어 빠진 항목을 구하고 눈금 칸 수로 표현한다."
        : "그래프에서 두 자료의 차를 읽고 그 절반에 놓일 막대 위치를 복원한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 2, 5);
      const b = a + intBetween(rng, 2, 5);
      const step = intBetween(rng, 3, 6);
      if (difficulty === "심화중") {
        const h = b + intBetween(rng, 1, 4);
        const total = (a + b + h) * step;
        return {
          parameters: { a, b, h, step },
          figureSpec: chart(
            "barChart",
            [a * step, b * step, null],
            step,
            "개",
            (b + 5) * step,
          ),
          stem: `세 모둠이 만든 종이배는 모두 $${total}$개입니다. 막대그래프의 다 모둠 막대를 완성할 때, 영에서부터 위로 몇 칸을 그려야 합니까?`,
          answer: h,
          distractors: [a, b, a + b + h, h * step],
          solution: `가와 나의 막대가 나타내는 수를 더하면 $${(a + b) * step}$개입니다. 다 모둠은 $${total}-${(a + b) * step}=${h * step}$개입니다. 눈금 한 칸이 $${step}$개이므로 영에서부터 $${h}$칸을 그립니다.`,
        };
      }
      const quarter = step * 2;
      const values = [4 * a * quarter, (4 * b + 2) * quarter, null];
      const answer = 2 * (a + b) + 1;
      return {
        parameters: { a, b, quarter },
        figureSpec: chart("barChart", values, quarter, "장"),
        stem: "색종이를 모은 수를 막대그래프로 나타냈습니다. 다 모둠의 막대 끝은 가와 나의 막대 끝 높이의 한가운데에 옵니다. 다 모둠 막대는 영에서부터 몇 칸을 그려야 합니까?",
        answer,
        distractors: [4 * a, 4 * b + 2, answer + 1, answer - 1],
        solution: `가의 끝은 영에서 $${4 * a}$칸, 나의 끝은 $${4 * b + 2}$칸입니다. 두 끝 사이 $${4 * (b - a) + 2}$칸을 반으로 나눈 뒤 가의 높이에 더하면 $${answer}$칸입니다.`,
      };
    },
    solve(stem, choices, figure) {
      const [a, b] = readChart(figure, bars.slice(0, 3), ["다"]);
      const step = Number(figure?.yStep);
      return (
        choices.find((h) =>
          difficulty === "심화중"
            ? a + b + h * step === nums(stem)[0]
            : h * step - a === b - h * step,
        ) ?? NaN
      );
    },
  }),
);

const barUse = (["심화중", "심화상"] as const).map((difficulty) =>
  elementaryChoice("초4", "1-5-3", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "barChart",
    title:
      difficulty === "심화중"
        ? "두 막대 사이에 옮겨 수 맞추기"
        : "더 모은 뒤 두 모둠의 순위를 바꾸는 최소량",
    basis:
      difficulty === "심화중"
        ? "큰 수를 줄이는 동시에 작은 수를 늘리면 차가 두 배씩 줄어든다."
        : "두 막대의 변화를 적용한 뒤 같은 값과 넘어서는 값을 구별한다.",
    make(rng) {
      const a = intBetween(rng, 3, 11);
      const gap = intBetween(rng, 3, 10);
      const b = a + 2 * gap;
      const c = a + gap - 1;
      const bonus = intBetween(rng, 2, 6);
      const high = difficulty === "심화상";
      const answer = high ? 2 * gap + bonus + 1 : gap;
      return {
        parameters: { a, b, c, bonus },
        figureSpec: chart("barChart", [a, b, c], 2, "개"),
        stem: high
          ? `수거한 빈 병의 수를 나타낸 막대그래프입니다. 나 모둠이 $${bonus}$개를 더 수거했습니다. 가 모둠이 나 모둠보다 많이 수거하려면 최소 몇 개를 더 모아야 합니까?`
          : "모둠별 빈 병의 수를 나타낸 막대그래프입니다. 나 모둠의 병을 가 모둠으로 옮겨 두 모둠의 병 수를 같게 하려면 몇 개를 옮겨야 합니까?",
        answer,
        distractors: high
          ? [answer - 1, answer + 1, 2 * gap, gap]
          : [gap - 1, gap + 1, 2 * gap, 2 * gap + 1],
        solution: high
          ? `그래프에서 가는 $${a}$개, 나는 $${b}$개입니다. 나의 병이 $${b + bonus}$개가 되었으므로 가가 이를 넘으려면 적어도 $${b + bonus + 1}$개가 필요합니다. 지금보다 $${answer}$개를 더 모아야 합니다.`
          : `가에는 $${a}$개, 나에는 $${b}$개가 있어 처음에는 $${2 * gap}$개 차이입니다. 하나를 옮길 때마다 두 병 수의 차가 두 개씩 줄어드므로 $${gap}$개를 옮기면 같습니다.`,
      };
    },
    solve(stem, choices, figure) {
      const [a, b] = readChart(figure, bars.slice(0, 3));
      if (difficulty === "심화중")
        return choices.find((moved) => a + moved === b - moved) ?? NaN;
      const [extra] = nums(stem);
      for (let i = 0; i <= b + extra; i++) if (a + i > b + extra) return i;
      return NaN;
    },
  }),
);

const lineRecipes = [
  ["2-5-1", "심화중", "두 상승 구간의 변화량 차"],
  ["2-5-1", "심화상", "겉으로 남은 변화와 실제 왕복 변화 비교"],
  ["2-5-2", "심화상", "그래프와 전체 자료를 비교해 잘못 표시된 점 고치기"],
  ["2-5-3", "심화중", "새 자료를 점으로 표시할 눈금과 위치 결정"],
] as const;

const lineGraphs = lineRecipes.map(([code, difficulty, title]) =>
  elementaryChoice("초4", code, {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "lineChart",
    title,
    basis:
      code === "2-5-1"
        ? "꺾은선에서 방향과 변화량을 읽고 서로 다른 구간의 변화를 비교한다."
        : "꺾은선의 눈금과 자료의 조건을 맞추어 한 점의 높이를 결정한다.",
    make(rng) {
      const scale = intBetween(rng, 2, 5);
      const a = intBetween(rng, 2, 3);
      const rise = intBetween(rng, 1, 2);
      const fall = intBetween(rng, 1, 2);
      const finalRise = rise + intBetween(rng, 1, 2);
      const values = [
        a,
        a + rise,
        a + rise - fall,
        a + rise - fall + finalRise,
      ].map((height) => height * scale);
      const figureSpec = chart("lineChart", values, scale, "건");
      const parameters = { values, scale };
      if (code === "2-5-2") {
        const offset = intBetween(rng, 1, 3);
        const target = (a + rise - fall + offset) * scale;
        const total = values[0] + values[1] + values[3] + target;
        return {
          parameters: { ...parameters, total },
          figureSpec,
          stem: `나흘 동안 접수한 문의 건수를 나타낸 꺾은선그래프입니다. 수요일 점만 잘못 찍혔고 실제 나흘 접수 건수의 합은 $${total}$건입니다. 수요일의 바른 건수는 몇 건입니까?`,
          answer: target,
          distractors: [
            values[2],
            target + scale,
            target + 2 * scale,
            target + 3 * scale,
          ],
          solution: `월요일, 화요일, 목요일의 그래프 값은 $${values[0]}$건, $${values[1]}$건, $${values[3]}$건입니다. 전체 $${total}$건에서 이 셋을 빼면 수요일은 $${target}$건입니다.`,
        };
      }
      if (code === "2-5-3") {
        const delta = intBetween(rng, 2, 7);
        const target = values[3] + scale * delta;
        return {
          parameters: { ...parameters, target },
          figureSpec,
          stem: `나흘 동안 접수한 문의 건수를 나타낸 꺾은선그래프를 더 큰 모눈으로 옮겨 금요일 자료 $${target}$건을 보탭니다. 같은 세로 눈금 간격을 유지할 때 금요일 점은 목요일 점보다 몇 칸 높게 찍어야 합니까?`,
          answer: delta,
          distractors: [delta - 1, delta + 1, delta * scale, delta * scale + 1],
          solution: `그래프에서 목요일은 $${values[3]}$건이고 세로 눈금 한 칸은 $${scale}$건입니다. 금요일 자료와 목요일 자료의 차가 $${delta * scale}$건이므로 세로로 $${delta}$칸 높게 점을 찍습니다.`,
        };
      }
      const high = difficulty === "심화상";
      const small = rise * scale;
      const large = finalRise * scale;
      const net = values[3] - values[0];
      const traveled = (rise + fall + finalRise) * scale;
      const answer = high ? traveled - net : large - small;
      return {
        parameters,
        figureSpec,
        stem: high
          ? "나흘 동안 접수한 문의 건수를 나타낸 꺾은선그래프입니다. 날마다 변한 건수의 크기를 모두 더한 값은 월요일과 목요일 두 날의 건수 차보다 몇 건 더 큽니까?"
          : "나흘 동안 접수한 문의 건수를 나타낸 꺾은선그래프입니다. 올라간 두 구간 중 큰 증가량은 작은 증가량보다 몇 건 더 큽니까?",
        answer,
        distractors: high
          ? [fall * scale, traveled + 1, answer + scale, answer + 1]
          : [large, large + small, answer + 1, large + 1],
        solution: high
          ? `세 구간의 변화 크기를 모두 더하면 $${traveled}$건입니다. 월요일과 목요일의 건수 차는 $${net}$건이므로 두 값의 차는 $${answer}$건입니다.`
          : `그래프에서 올라가는 두 구간은 월요일에서 화요일, 수요일에서 목요일입니다. 각각 $${small}$건과 $${large}$건 증가했으므로 차는 $${answer}$건입니다.`,
      };
    },
    solve(stem, choices, figure) {
      const [a, b, c, d] = readChart(figure, days.slice(0, 4));
      if (code === "2-5-2")
        return choices.find((w) => a + b + w + d === nums(stem)[0]) ?? NaN;
      if (code === "2-5-3")
        return (
          choices.find(
            (h) => d + h * Number(figure?.yStep) === nums(stem)[0],
          ) ?? NaN
        );
      if (difficulty === "심화상")
        return (
          [b - a, c - b, d - c].reduce(
            (sum, change) => sum + Math.abs(change),
            0,
          ) - Math.abs(d - a)
        );
      return Math.abs(b - a - (d - c));
    },
  }),
);

export const E4_GRAPH_MCQ = [barRead, ...barDraw, ...barUse, ...lineGraphs];
