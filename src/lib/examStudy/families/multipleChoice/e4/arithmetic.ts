import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const values = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((match) => Number(match[1]));
const tiers = ["심화중", "심화상"] as const;

const estimate = elementaryChoice("초4", "1-3-7", {
  difficulty: "심화하",
  title: "나누기 전 양쪽 수를 어림해서 몫 비교",
  basis:
    "서로 나누어떨어지는 가까운 수를 고른 뒤 어림한 몫이 필요한 상황인지 판단한다.",
  make(rng): NumericTask {
    const d = intBetween(rng, 2, 9) * 10;
    const q = intBetween(rng, 4, 18);
    const count = d * q + intBetween(rng, 1, 4);
    const size = d + intBetween(rng, 1, 4);
    return {
      parameters: { count, size },
      stem: `연필 $${count}$자루를 상자 하나에 약 $${size}$자루씩 담습니다. 연필 수와 상자 하나에 담는 수를 그러한 수에서 가장 가까운 십 단위 수로 각각 어림하여 나눌 때, 필요한 상자는 약 몇 개입니까?`,
      answer: q,
      distractors: [q - 1, q + 1, q * 10, d * q],
      solution: `두 수를 각각 가까운 십 단위에 맞추면 $${count}$는 $${d * q}$, $${size}$는 $${d}$가 됩니다. 어림한 몫은 $${d * q}\\div${d}=${q}$이므로 약 $${q}$상자입니다.`,
    };
  },
  solve(stem) {
    const [n, s] = values(stem);
    const d = (v: number) => v - (v % 10) + (v % 10 >= 5 ? 10 : 0);
    let used = 0;
    for (let remaining = d(n); remaining > 0; remaining -= d(s)) used++;
    return used;
  },
});

const shapePatterns = (["심화하", ...tiers] as const).map((difficulty) =>
  elementaryChoice("초4", "1-6-2", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "dotGrid",
    title:
      difficulty === "심화하"
        ? "똑같은 줄을 하나 더 붙인 바둑돌 배열"
        : difficulty === "심화중"
          ? "가로와 세로를 늘려 새로 놓을 바둑돌"
          : "빈 가운데를 남긴 바둑돌 테두리에 필요한 단계",
    basis:
      difficulty === "심화하"
        ? "그림을 비교해 늘어나는 줄과 한 줄의 돌 수를 읽는다."
        : "한 단계씩 커질 때 늘어나는 변과 겹치는 귀퉁이를 따로 센다.",
    make(rng): NumericTask {
      const w = intBetween(rng, 4, 8);
      const h = intBetween(rng, 2, 5);
      const first = { cols: w, rows: h, caption: "첫째" };
      const low = difficulty === "심화하";
      if (difficulty !== "심화상") {
        const second = {
          cols: w + (low ? 0 : 1),
          rows: h + 1,
          caption: "둘째",
        };
        const answer = low ? w * (h + 2) : w + h + 3;
        return {
          parameters: { w, h },
          figureSpec: {
            version: "elem-1",
            kind: "dotGrid",
            ...first,
            beside: second,
          },
          stem: low
            ? "그림처럼 한 단계마다 같은 수의 돌로 맨 아래에 한 줄을 늘립니다. 셋째 배열에는 바둑돌이 모두 몇 개 있습니까?"
            : "그림처럼 한 단계마다 바로 앞 배열의 오른쪽과 아래쪽에 바둑돌 줄을 하나씩 붙여 직사각형 모양을 유지합니다. 둘째 배열에서 셋째 배열을 만들 때 새로 놓을 바둑돌은 몇 개입니까?",
          answer,
          distractors: low
            ? [w * (h + 1), answer - 1, answer + 1, w * (h + 3)]
            : [answer - 2, answer - 1, answer + 1, (w + 2) * (h + 2)],
          solution: low
            ? `각 줄에 돌이 $${w}$개이고, 셋째 배열은 첫째보다 두 줄 많은 $${h + 2}$줄입니다. 따라서 $${w}\\times${h + 2}=${answer}$개입니다.`
            : `둘째 배열의 오른쪽에 $${h + 1}$개를 먼저 붙입니다. 이제 가로줄의 길이는 $${w + 2}$개이므로 아래쪽에 $${w + 2}$개가 더 필요합니다. 새로 놓는 돌은 모두 $${answer}$개입니다.`,
        };
      }
      const rows = h + 1;
      const border = (cols: number, rows: number) =>
        Array.from({ length: cols * rows }, (_, i) => [
          i % cols,
          Math.floor(i / cols),
        ]).filter(
          ([x, y]) => x === 0 || y === 0 || x + 1 === cols || y + 1 === rows,
        );
      const stage = intBetween(rng, 4, 10);
      const requirement =
        2 * (w + rows - 2) + 6 * (stage - 1) - intBetween(rng, 1, 5);
      return {
        parameters: { w, rows, requirement },
        figureSpec: {
          version: "elem-1",
          kind: "dotGrid",
          ...first,
          rows,
          stones: border(w, rows),
          beside: {
            cols: w + 2,
            rows: rows + 1,
            stones: border(w + 2, rows + 1),
            caption: "둘째",
          },
        },
        stem: `직사각형의 가장 바깥 줄과 열에만 돌을 놓습니다. 그림처럼 다음 단계마다 가로는 같은 칸 수만큼, 세로도 같은 칸 수만큼 늘립니다. 둘째부터 이어지는 이 규칙대로 놓을 때 바깥 돌이 처음으로 $${requirement}$개 이상이 되는 것은 몇째 단계입니까?`,
        answer: stage,
        distractors: [stage - 2, stage - 1, stage + 1, stage + 2],
        solution: `그림에서 다음 단계로 갈 때 가로가 두 칸, 세로가 한 칸 늘어납니다. 위아래에 두 칸씩, 양옆에 한 칸씩 늘므로 전체 돌은 항상 $6$개씩 늘어납니다. 바로 앞 단계는 $${2 * (w + rows - 2) + 6 * (stage - 2)}$개이고, $${stage}$째는 $${2 * (w + rows - 2) + 6 * (stage - 1)}$개여서 그때 처음 기준을 만족합니다.`,
      };
    },
    solve(stem, _, figure) {
      const second = figure?.beside as {
        cols: number;
        rows: number;
        stones?: number[][];
      };
      const w = Number(figure?.cols);
      const h = Number(figure?.rows);
      const dw = second.cols - w;
      const dh = second.rows - h;
      if (![w, h, dw, dh].every(Number.isInteger) || dh <= 0 || dw < 0)
        return NaN;
      if (difficulty === "심화하") return (h + 2 * dh) * w;
      if (difficulty === "심화중")
        return (w + 2 * dw) * (h + 2 * dh) - second.cols * second.rows;
      const [target] = values(stem);
      const first = figure?.stones;
      if (!Array.isArray(first) || !second.stones) return NaN;
      const addition = second.stones.length - first.length;
      if (addition <= 0) return NaN;
      let i = 1;
      for (let count = first.length; count < target; count += addition) i++;
      return i;
    },
  }),
);

const equationPatterns = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-6-4", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "곱의 규칙에서 자리가 맞는 계산식 찾기"
        : "두 식의 계산 규칙에서 동시에 성립하는 항 찾기",
    basis:
      difficulty === "심화중"
        ? "한 식에서 늘어난 두 자리 값을 다음 계산식에 맞춘다."
        : "각기 다른 규칙으로 움직이는 두 식의 값이 처음 같아질 때를 찾는다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 4, 8);
      const p = intBetween(rng, 2, 5);
      const n = intBetween(rng, 5, 11);
      if (difficulty === "심화중") {
        const b = intBetween(rng, 14, 22);
        const value = b + (n - 1) * p;
        const factor = a + n - 1;
        return {
          parameters: { a, b, p, n },
          stem: `곱셈식이 $${a}\\times${b}$, $${a + 1}\\times${b + p}$, $${a + 2}\\times${b + 2 * p}$의 순서로 놓여 있습니다. 같은 규칙대로 계속될 때 앞의 수가 $${factor}$인 곱셈식의 뒤 수는 얼마입니까?`,
          answer: value,
          distractors: [value - p, value + p, value + 1, factor * value],
          solution: `앞 수는 한 번에 $1$씩, 뒤 수는 $${p}$씩 커집니다. 앞 수가 $${factor}$가 되기까지 처음부터 $${n - 1}$번 커졌으므로 뒤 수는 $${b}+${n - 1}\\times${p}=${value}$입니다.`,
        };
      }
      const gap = intBetween(rng, 2, 7);
      const start = a * p;
      const otherStart = start + gap * n;
      return {
        parameters: { a, p, gap, n },
        stem: `두 줄로 계산식을 적습니다. 윗줄 첫 식은 $${a}\\times${p}$, 아랫줄 첫 식의 값은 $${otherStart}$입니다. 다음 칸으로 갈 때 윗줄 값은 매번 $${p + gap}$씩 커지고 아랫줄 값은 $${p}$씩 커집니다. 위아래 식의 값이 처음 같아지는 것은 왼쪽에서 몇째 칸입니까?`,
        answer: n + 1,
        distractors: [n - 1, n, n + 2, n + 3],
        solution: `처음 값은 윗줄 $${start}$, 아랫줄 $${otherStart}$입니다. 다음 칸으로 갈 때마다 차가 $${gap}$씩 줄어들므로 처음 차 $${gap * n}$를 모두 줄이려면 $${n}$칸을 이동해야 합니다. 첫째 칸에서 시작하므로 $${n + 1}$째에서 처음 같습니다.`,
      };
    },
    solve(stem) {
      const ns = values(stem);
      const products = [...stem.matchAll(/\$(\d+)\\times(\d+)\$/g)].map(
        (match) => [Number(match[1]), Number(match[2])],
      );
      if (difficulty === "심화중") {
        const [[left, right], [, next]] = products;
        return right + (ns[0] - left) * (next - right);
      }
      const [[a, p]] = products;
      let top = a * p;
      let bottom = ns[0];
      let i = 1;
      while (top < bottom) {
        top += ns[1];
        bottom += ns[2];
        i++;
      }
      return top === bottom ? i : NaN;
    },
  }),
);

const patterns = [
  ["1-6-1", "수 배열", ["심화상"]],
  ["1-6-3", "계산 결과", ["심화하", ...tiers]],
  ["1-6-5", "등식 배열", tiers],
] as const;

const patternFamilies = patterns.flatMap(([code, name, levels]) =>
  levels.map((difficulty) =>
    elementaryChoice("초4", code, {
      difficulty,
      title: `${name}에서 단계의 규칙과 기준 구하기`,
      basis:
        "연속한 단계 또는 연속한 식끼리 비교해 늘어난 양과 묶음의 경계를 찾는다.",
      make(rng): NumericTask {
        const a = intBetween(rng, 3, 9);
        const k = intBetween(rng, 2, 6);
        const step = intBetween(rng, 8, 15);
        const level = intBetween(rng, 5, 10);
        const lower = difficulty === "심화하";
        const high = difficulty === "심화상";
        if (code === "1-6-1") {
          const base = `단계가 하나씩 늘어날 때마다 더해지는 수도 일정하게 늘어납니다. 처음 $${a}$, 다음 $${a + step}$, 그다음 $${a + 2 * step + k}$입니다.`;
          const nth = (i: number) =>
            a + (i - 1) * step + (k * (i - 1) * (i - 2)) / 2;
          const target = nth(level) - intBetween(rng, 1, 5);
          return {
            parameters: { a, k, step, target },
            stem: `수의 배열을 살펴봅니다. ${base} 처음으로 $${target}$을 넘는 수가 나오는 것은 몇째 단계입니까?`,
            answer: level,
            distractors: [level - 2, level - 1, level + 1, level + 2],
            solution: `두 번의 증가량을 비교하면 $${step}$과 $${step + k}$이므로 다음 증가량부터도 $${k}$씩 커집니다. 계속 그만큼 더하면 $${level - 1}$단계 값은 $${nth(level - 1)}$로 기준 이하이고 $${level}$단계 값은 $${nth(level)}$로 기준을 넘습니다. 모든 단계에서 값이 커지므로 처음 넘는 단계는 $${level}$입니다.`,
          };
        }
        if (code === "1-6-5") {
          const m = high ? level + 3 : 1;
          const right = a + k * m;
          const left = step + k * m;
          return {
            parameters: { a, k, step, level },
            stem: high
              ? `두 상자에 돌을 각각 $${a}$개와 $${step + a}$개 넣어 둡니다. 이후 매번 왼쪽 상자에는 $${2 * k}$개, 오른쪽 상자에는 $${k}$개씩 넣습니다. $${m}$번 뒤 두 상자의 개수를 등호로 나타내기 위해 더 적은 상자에 돌 몇 개를 더 넣어야 합니까?`
              : `두 상자에 돌을 각각 $${a}$개와 $${2 * a + step}$개 넣어 둡니다. 첫째 상자에 $${k}$개를 더 넣고, 둘째 상자에서 $${a}$개를 뺐습니다. 식으로 쓰면 첫째 상자의 돌 수에 얼마를 더해야 둘째 상자의 돌 수와 같아집니까?`,
            answer: high ? Math.abs(step - k * m) : step - k,
            distractors: high
              ? [
                  step + k * m,
                  step + 2 * k * m,
                  step + 3 * k * m,
                  2 * right + left + a,
                ]
              : [step, step + k, a + 2 * step + k, 2 * step + k],
            solution: high
              ? `왼쪽은 $${a}+${m}\\times${2 * k}=${a + 2 * k * m}$개, 오른쪽은 $${step + a}+${m}\\times${k}=${step + a + k * m}$개입니다. 등호 양쪽에 같은 개수를 쓰려면 적은 상자에 차이인 $${Math.abs(step - k * m)}$개를 넣습니다.`
              : `개수를 식으로 쓰면 첫째는 $${a}+${k}$, 둘째는 $${2 * a + step}-${a}$입니다. 첫째에 $${step - k}$를 더하면 두 식의 값이 모두 $${a + step}$로 같아집니다.`,
          };
        }
        const bound = (a + level * k) * (step + level);
        return {
          parameters: { a, k, step, level },
          stem: `어떤 계산식의 배열에서는 첫 번째 곱셈식의 두 수가 $${a}$와 $${step}$입니다. 다음 식마다 앞의 수는 $${k}$씩, 뒤의 수는 $1$씩 커집니다. ${high ? `계산 결과가 처음으로 $${bound - 1}$을 넘는 것은 몇째 식입니까?` : lower ? `$${level}$째 식을 계산하면 얼마입니까?` : `$${level}$째 식의 계산 결과는 바로 앞 식의 결과보다 얼마만큼 큽니까?`}`,
          answer: high
            ? level + 1
            : lower
              ? (a + (level - 1) * k) * (step + level - 1)
              : (a + (level - 1) * k) * (step + level - 1) -
                (a + (level - 2) * k) * (step + level - 2),
          distractors: high
            ? [level - 1, level, level + 2, level + 3]
            : lower
              ? [
                  bound,
                  (a + (level - 2) * k) * (step + level - 2),
                  (a + (level - 1) * k) * (step + level),
                  a * (step + level - 1),
                ]
              : [
                  k,
                  step + level - 1,
                  (a + (level - 1) * k) * (step + level - 1),
                  k * (step + level - 1),
                ],
          solution: high
            ? `식마다 두 수가 모두 커지므로 곱도 커집니다. $${level}$째 식의 값 $${(a + (level - 1) * k) * (step + level - 1)}$은 기준 이하이지만 다음 식의 값 $${bound}$는 기준을 넘습니다. 따라서 $${level + 1}$째 식이 처음입니다.`
            : `첫째 식에서 $${level}$째 식까지는 $${level - 1}$번 바뀌므로 곱하는 두 수는 각각 $${a + (level - 1) * k}$와 $${step + level - 1}$입니다. 곱하면 $${(a + (level - 1) * k) * (step + level - 1)}$입니다.${lower ? "" : ` 한 번 앞선 식의 결과는 $${(a + (level - 2) * k) * (step + level - 2)}$이므로 두 결과의 차는 $${(a + (level - 1) * k) * (step + level - 1) - (a + (level - 2) * k) * (step + level - 2)}$입니다.`}`,
        };
      },
      solve(stem) {
        const [a, b, c, d, e] = values(stem);
        if (code === "1-6-1") {
          const delta = c - 2 * b + a;
          let i = 3,
            n = c,
            diff = c - b;
          while (n <= d) {
            diff += delta;
            n += diff;
            i++;
          }
          return i;
        }
        if (code === "1-6-5")
          return difficulty === "심화상"
            ? Math.abs(a + c * e - b - d * e)
            : b - d - a - c;
        const at = (i: number) => (a + (i - 1) * c) * (b + i - 1);
        if (difficulty === "심화상") {
          let i = 1;
          while (at(i) <= e) i++;
          return i;
        }
        return difficulty === "심화하" ? at(e) : at(e) - at(e - 1);
      },
    }),
  ),
);

export const E4_ARITHMETIC_MCQ = [
  estimate,
  ...patternFamilies,
  ...shapePatterns,
  ...equationPatterns,
];
