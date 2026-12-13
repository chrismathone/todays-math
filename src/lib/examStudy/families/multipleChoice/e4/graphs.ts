import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const numbers = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((match) => Number(match[1]));
const bars = [
  ["1-5-1", "심화상", "read"],
  ["1-5-2", "심화중", "draw"],
  ["1-5-2", "심화상", "draw"],
  ["1-5-3", "심화중", "use"],
  ["1-5-3", "심화상", "use"],
] as const;

const barGraphs = bars.map(([code, difficulty, kind]) =>
  elementaryChoice("초4", code, {
    difficulty,
    title:
      kind === "read"
        ? "막대그래프의 눈금 단위와 전체 자료 복원"
        : kind === "draw"
          ? "빈 막대 높이를 정하고 눈금 간격을 선택하기"
          : "막대그래프 자료에서 목표를 만족하는 최소 높이 구하기",
    basis: "눈금 한 칸의 실제 값과 여러 막대가 나타내는 수의 관계를 적용한다.",
    make(rng): NumericTask {
      const unit = intBetween(rng, 3, 8);
      const a = intBetween(rng, 3, 7);
      const b = a + intBetween(rng, 2, 4);
      const c = b + intBetween(rng, 2, 4);
      const high = difficulty === "심화상";
      const base = `독서 기록 세 종류만을 나타낸 막대그래프에서 막대의 밑은 $0$입니다.`;
      if (kind === "read") {
        const total = (a + b + c) * unit;
        return {
          parameters: { a, b, c, unit },
          stem: `${base} 첫째, 둘째, 셋째 막대의 높이는 각각 $${a}$칸, $${b}$칸, $${c}$칸입니다. 첫째 기록은 둘째보다 $${(b - a) * unit}$권 적습니다. 세 기록을 합하면 몇 권입니까?`,
          answer: total,
          distractors: [
            a + b + c,
            (b + c) * unit,
            total + unit,
            total + (c - a) * unit,
          ],
          solution: `막대 $${b - a}$칸의 차이가 $${(b - a) * unit}$권이므로 한 칸은 $${unit}$권입니다. 세 막대 높이를 더하면 $${a + b + c}$칸이므로 모두 $${total}$권입니다.`,
        };
      }
      if (kind === "draw") {
        const width = high ? unit * 2 : unit;
        const total = (a + b + 2 * c) * width;
        const answer = 2 * c;
        return {
          parameters: { a, b, c, width },
          stem: `${base} 첫째 기록은 $${a * width}$권, 둘째 기록은 $${b * width}$권이고 전체는 $${total}$권입니다. ${high ? `그래프에서 둘째 막대가 정확히 $${b}$칸이 되게 눈금을 정합니다.` : `세로 눈금 한 칸을 $${width}$권으로 정합니다.`} 셋째 막대는 몇 칸까지 그려야 합니까?`,
          answer,
          distractors: [a + b + 2 * c, 2 * c * width, 2 * c + b, c],
          solution: `셋째 기록은 전체에서 첫째와 둘째의 권수를 뺀 $${2 * c * width}$권입니다. ${high ? `둘째 기록 $${b * width}$권을 $${b}$칸에 표시하므로 ` : ""}한 칸은 $${width}$권입니다. 따라서 셋째 막대는 $${2 * c * width}\\div${width}=${answer}$칸으로 그립니다.`,
        };
      }
      const goal = (a + b + c) * unit + intBetween(rng, 1, unit - 1);
      const answer = high ? c + 1 : c;
      return {
        parameters: { a, b, c, unit, goal },
        stem: `${base} 한 칸은 $${unit}$권이고 첫째와 둘째 막대는 각각 $${a}$칸과 $${b}$칸입니다. 셋째 막대의 끝은 세로 눈금에 정확히 맞게 표시합니다. ${high ? `전체 기록이 적어도 $${goal}$권이 되게 할 때 셋째 막대는 최소` : `셋째 기록이 둘째 기록보다 $${(c - b) * unit}$권 많을 때 셋째 막대는`} 몇 칸입니까?`,
        answer,
        distractors: high
          ? [c, c + 2, c + a + b, c * unit]
          : [b, c - b, c + 1, c * unit],
        solution: high
          ? `첫째와 둘째 기록은 합해 $${(a + b) * unit}$권입니다. 셋째 막대가 $${c}$칸일 때 전체는 $${(a + b + c) * unit}$권으로 목표에 못 미칩니다. 눈금 한 칸을 더 그린 $${c + 1}$칸에서 처음 목표를 넘습니다.`
          : `둘째 막대에서의 차이 $${(c - b) * unit}$권은 눈금 $${c - b}$칸과 같습니다. 둘째 막대의 $${b}$칸에 더해 셋째는 $${c}$칸입니다.`,
      };
    },
    solve(stem) {
      const [, ...v] = numbers(stem);
      if (kind === "read") {
        const [a, b, c, d] = v;
        const unit = d / (b - a);
        return [a, b, c].reduce((s, height) => s + height * unit, 0);
      }
      if (kind === "draw") {
        const [a, b, total, scale] = v;
        const unit = difficulty === "심화상" ? b / scale : scale;
        let h = 0;
        while (a + b + h * unit < total) h++;
        return h;
      }
      const [u, a, b, t] = v;
      let h = 0;
      while ((difficulty === "심화상" ? (a + b + h) * u : (h - b) * u) < t) h++;
      return h;
    },
  }),
);

const lines = [
  ["1", "심화중"],
  ["1", "심화상"],
  ["2", "심화상"],
  ["3", "심화중"],
] as const;
const lineGraphs = lines.map(([unit, difficulty]) =>
  elementaryChoice("초4", `2-5-${unit}`, {
    difficulty,
    title:
      unit === "1"
        ? "꺾은선그래프의 올라가는 선분과 내려가는 선분 비교"
        : unit === "2"
          ? "가려진 날의 높이를 두 구간의 변화량으로 복원"
          : "꺾은선그래프 눈금 선택 후 표시할 차이 구하기",
    basis:
      "같은 길이의 가로 구간에서 각 점의 세로 높이나 변화를 비교하고, 세로 눈금 한 칸을 실제 자료 값으로 바꾼다.",
    make(rng): NumericTask {
      const start = intBetween(rng, 13, 25);
      const a = intBetween(rng, 3, 7);
      const b = a + intBetween(rng, 3, 6);
      const c = b + intBetween(rng, 2, 6);
      const scale = intBetween(rng, 2, 7);
      if (unit === "1") {
        const high = difficulty === "심화상";
        const ans = high ? (a + b + c) * scale : (c - a) * scale;
        return {
          parameters: { start, a, b, c, scale },
          stem: `동일한 간격의 나흘을 나타낸 꺾은선그래프에서 세로 한 칸은 $${scale}$권입니다. 첫날 점은 기준선보다 $${start}$칸 높습니다. 다음 점으로 갈 때 $${a}$칸 올라가고, 그다음 $${b}$칸 내려가고, 마지막에는 $${c}$칸 올라갑니다. ${high ? "방향을 구별하지 않고 날마다 변한 권수의 크기를 모두 더하면 몇 권입니까?" : "올라간 두 구간 중 더 많이 올라간 구간의 변화는 다른 구간의 변화보다 몇 권 큽니까?"}`,
          answer: ans,
          distractors: high
            ? [
                (a - b + c) * scale,
                (a + c) * scale,
                ans + start * scale,
                ans + 2 * start * scale,
              ]
            : [
                c * scale,
                (c - b) * scale,
                (a + c) * scale,
                (c - a + 1) * scale,
              ],
          solution: high
            ? `내려간 변화도 그 크기는 양으로 세므로 세 구간은 각각 $${a * scale}$권, $${b * scale}$권, $${c * scale}$권 변했습니다. 합하면 $${ans}$권입니다.`
            : `올라간 두 구간은 $${a}$칸과 $${c}$칸을 올라가므로 그 차이는 $${c - a}$칸입니다. 한 칸이 $${scale}$권이므로 차이는 $${ans}$권입니다.`,
        };
      }
      if (unit === "2") {
        return {
          parameters: { start, scale, a, b },
          stem: `세로 한 칸이 $${scale}$점인 꺾은선그래프에서 첫날 점은 가로축보다 $${start}$칸 높습니다. 둘째 날 점은 가려져 있습니다. 둘째 날 점에서 셋째 날 점까지 $${a}$칸 올라갑니다. 셋째 날 점은 첫날 점보다 $${b}$칸 높습니다. 둘째 날의 점수는 몇 점입니까? 가로축은 $0$점에 해당합니다.`,
          answer: (start + b - a) * scale,
          distractors: [
            start * scale,
            (start + b) * scale,
            (start + b + a) * scale,
            start + b - a,
          ],
          solution: `셋째 날 점은 $${start}+${b}=${start + b}$칸 높습니다. 이 점에서 아래로 $${a}$칸 가면 둘째 날 점 높이는 $${start + b - a}$칸입니다. 따라서 점수는 $${(start + b - a) * scale}$점입니다.`,
        };
      }
      return {
        parameters: { start, a, b, scale },
        stem: `자료를 꺾은선그래프로 그립니다. 세 수는 차례대로 $${start * scale}$, $${(start + a) * scale}$, $${(start + a - b) * scale}$입니다. 첫 점이 $0$부터 세로 방향으로 $${start}$칸 높이에 있도록 세로 눈금 간격을 정했습니다. 셋째 점은 둘째 점보다 세로로 몇 칸 낮습니까?`,
        answer: b,
        distractors: [b * scale, a, b + 1, b + a],
        solution: `첫 자료값 $${start * scale}$이 $${start}$칸에 해당하므로 한 칸은 $${scale}$입니다. 둘째와 셋째 값의 차이는 $${b * scale}$이므로 셋째 점은 둘째 점보다 $${b * scale}\\div${scale}=${b}$칸 낮습니다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e] = numbers(stem);
      if (unit === "1") {
        const ys = [b, b + c, b + c - d, b + c - d + e];
        const differences = ys.slice(1).map((n, i) => (n - ys[i]) * a);
        if (difficulty === "심화상")
          return differences.reduce((s, n) => s + Math.abs(n), 0);
        const rises = differences.filter((n) => n > 0);
        return Math.max(...rises) - Math.min(...rises);
      }
      if (unit === "2") return b * a + d * a - c * a;
      return (b - c) / (a / e);
    },
  }),
);

export const E4_GRAPH_MCQ = [...barGraphs, ...lineGraphs];
