import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";
import { E3_UNIT_MEASURES } from "./unitMeasures";

const depths = ["심화중", "심화상"] as const;
const among = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const nums = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));

const mixedUnits = (
  code: string,
  big: string,
  small: string,
  scale: number,
  thing: string,
) =>
  depths.map((difficulty) =>
    elementaryChoice("초3", code, {
      difficulty,
      title:
        difficulty === "심화중"
          ? `두 가지 단위로 기록된 ${thing}의 남은 양`
          : `한 번씩 더할 때 ${thing}의 허용 범위`,
      basis:
        difficulty === "심화중"
          ? "서로 다른 단위의 양을 한 단위로 통일하고 뺄 부분을 구별한다."
          : "처음 양과 두 경계를 작은 단위로 바꾼 뒤 초과와 이하를 구별하며 가능한 횟수를 센다.",
      make(rng): NumericTask {
        const f = intBetween(rng, 2, 6),
          g = intBetween(rng, 2, 6);
        const x = intBetween(rng, Math.ceil(scale / 2), scale - 2);
        const y = intBetween(rng, scale - x, scale - 1);
        if (difficulty === "심화중") {
          const lost = scale + intBetween(rng, 1, Math.floor(scale / 2));
          const total = (f + g) * scale + x + y,
            answer = total - lost;
          return {
            parameters: { f, x, g, y, lost },
            stem: `${thing}의 첫 기록은 $${f}$ ${big} $${x}$ ${small}, 둘째 기록은 $${g}$ ${big} $${y}$ ${small}입니다. 두 양을 합치고 그중 $${lost}$ ${small}만큼 빼면 몇 ${small}가 남습니까?`,
            answer,
            distractors: [
              total,
              total + lost,
              answer - scale,
              answer + scale / 2,
            ],
            solution: `$1$ ${big}를 $${scale}$ ${small}로 바꾸면 두 기록은 $${f * scale + x}$ ${small}와 $${g * scale + y}$ ${small}입니다. 두 양의 합 $${total}$ ${small}에서 빼는 양 $${lost}$ ${small}를 빼면 $${answer}$ ${small}가 남습니다.`,
          };
        }
        const base = f * scale + x;
        const step = scale + intBetween(rng, 2, scale - 2);
        const min = intBetween(rng, 2, 5),
          n = intBetween(rng, 3, 6);
        const low = base + step * min,
          high = base + step * (min + n);
        return {
          parameters: { base, step, low, high },
          stem: `처음 ${thing}은 $${f}$ ${big} $${x}$ ${small}입니다. 한 번에 $${step}$ ${small}씩 더합니다. 모두 $${Math.floor(low / scale)}$ ${big} $${low % scale}$ ${small}를 넘고 $${Math.floor(high / scale)}$ ${big} $${high % scale}$ ${small}를 넘지 않게 더하는 횟수는 몇 가지입니까?`,
          answer: n,
          distractors: [n - 1, n + 1, n + 2, min + n + 2],
          solution: `작은 단위로 바꾸면 처음은 $${base}$ ${small}이고, 맞춰야 할 전체는 $${low}$ ${small} 초과 $${high}$ ${small} 이하입니다. 처음 양을 빼면 더할 양이 $${step * min}$ ${small}보다 많고 $${step * (min + n)}$ ${small} 이하여야 합니다. 한 번에 $${step}$ ${small}씩 더하므로 $${min + 1}$회부터 $${min + n}$회까지 $${n}$가지입니다.`,
        };
      },
      solve(stem) {
        const a = nums(stem);
        if (difficulty === "심화중") {
          const [f, x, g, y, lost] = a;
          return f * scale + x + g * scale + y - lost;
        }
        const [f, x, step, l, ls, u, us] = a;
        const base = f * scale + x,
          lo = l * scale + ls,
          hi = u * scale + us;
        let n = 0;
        for (let value = base + step; value <= hi; value += step)
          if (value > lo) n++;
        return n;
      },
    }),
  );

const capacityComparison = depths.map((difficulty) =>
  elementaryChoice("초3", "2-5-1", {
    difficulty,
    title:
      difficulty === "심화중"
        ? `간접 비교로 두 통의 들이 차 찾기`
        : `기준을 맞추어 두 통의 들이 비교하기`,
    basis:
      difficulty === "심화중"
        ? "서로 다른 기준을 공통 단위로 바꾸고 차를 계산한다."
        : "한쪽 기준을 더 작은 공통 기준으로 바꾸고, 같아지는 경계와 직접 비교 조건을 적용한다.",
    make(rng): NumericTask {
      const x = intBetween(rng, 5, 8),
        n = intBetween(rng, 3, 7),
        k = intBetween(rng, 2, 5);
      if (difficulty === "심화중") {
        return {
          parameters: { x, n, k },
          stem: `큰 계량컵 하나에 작은 계량컵의 물 $${k}$컵이 들어갑니다. 가 통을 가득 채우려면 큰 컵으로 $${x}$번 부어야 합니다. 나 통의 들이는 작은 기준으로 $${k * x - n}$개와 같습니다. 나 통가 가 통와 같아지려면 작은 기준으로 몇 개만큼 더 필요합니까?`,
          answer: n,
          distractors: [n + 1, n - 1, k * x, k * x + n],
          solution: `큰 기준 하나는 작은 기준 $${k}$개와 같으므로 가의 들이는 작은 기준 $${k * x}$개와 같습니다. 나의 들이는 $${k * x - n}$개와 같으므로 차이는 $${k * x}-${k * x - n}=${n}$개입니다.`,
        };
      }
      const lo = k * x - n,
        hi = k * x + n;
      return {
        parameters: { x, n, k },
        stem: `큰 계량컵 하나에 작은 계량컵의 물 $${k}$컵이 들어갑니다. 가 통을 가득 채우려면 큰 컵으로 $${x}$번 부어야 합니다. 나 통의 들이를 작은 기준으로 재었더니 $${lo}$개 이상 $${hi}$개 이하였습니다. 나 통의 들이가 가보다 클 때 가능한 작은 컵으로 잰 횟수는 몇 가지입니까?`,
        answer: n,
        distractors: [n - 1, n + 1, 2 * n, 2 * n + 1],
        solution: `가의 들이는 작은 기준 $${k}\\times${x}=${k * x}$개와 같습니다. 나의 들이가 더 크려면 $${k * x}$개와 같은 경우를 빼고 $${k * x + 1}$개부터 $${hi}$개까지만 셉니다. 따라서 $${n}$가지입니다.`,
      };
    },
    solve(stem) {
      const [k, x, a, b] = nums(stem);
      return difficulty === "심화중"
        ? k * x - a
        : among(a, b).filter((v) => v > k * x).length;
    },
  }),
);

const estimate = depths.map((difficulty) =>
  elementaryChoice("초3", "1-5-3", {
    difficulty,
    title:
      difficulty === "심화중"
        ? "어림한 길이와 실제로 잰 길이 차 비교"
        : "어림 오차 범위에 동시에 드는 실제 길이",
    basis:
      difficulty === "심화중"
        ? "두 어림을 같은 단위에서 실제 길이와 비교하여 어느 어림이 더 가까운지 확인한다."
        : "각각의 어림에서 허용하는 오차를 실제로 가능한 길이의 공통 범위로 바꾼다.",
    make(rng): NumericTask {
      const actual = intBetween(rng, 24, 68),
        a = intBetween(rng, 4, 7),
        b = a + intBetween(rng, 2, 6);
      if (difficulty === "심화중") {
        return {
          parameters: { actual, a, b },
          stem: `민지는 책상의 길이를 $${actual - a}$ cm, 준이는 $${actual + b}$ cm로 어림했습니다. 실제로 재어 보니 $${actual}$ cm입니다. 실제 길이와의 차가 더 큰 어림은 더 작은 어림보다 몇 cm만큼 실제 길이에서 더 벗어났습니까?`,
          answer: b - a,
          distractors: [a + b, b, b - a + 1, b - a - 1],
          solution: `민지의 어림은 실제보다 $${a}$ cm 짧고, 준이의 어림은 실제보다 $${b}$ cm 깁니다. 실제와의 차는 각각 $${a}$ cm와 $${b}$ cm이므로 준이의 어림이 $${b - a}$ cm만큼 더 벗어났습니다.`,
        };
      }
      const x = actual,
        y = actual + 2 * a,
        bound = b + a;
      return {
        parameters: { x, y, bound },
        stem: `민지는 널빤지 길이를 $${x}$ cm, 준이는 $${y}$ cm로 어림했습니다. 실제 길이는 정수 cm이고, 두 사람의 어림과 각각 $${bound}$ cm 이하로 차이가 납니다. 실제 길이로 가능한 것은 몇 가지입니까?`,
        answer: 2 * b + 1,
        distractors: [2 * b, 2 * b + 2, 2 * bound + 1, b + 1],
        solution: `민지의 어림에서 양쪽으로 $${bound}$ cm까지 허용하면 $${x - bound}$부터 $${x + bound}$까지입니다. 준이의 어림을 기준으로 하면 $${y - bound}$부터 $${y + bound}$까지입니다. 두 범위의 공통 부분은 $${y - bound}$ cm부터 $${x + bound}$ cm까지이므로 $${2 * b + 1}$가지입니다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = nums(stem);
      if (difficulty === "심화중")
        return Math.abs(Math.abs(a - c) - Math.abs(b - c));
      return among(Math.min(a, b) - c, Math.max(a, b) + c).filter(
        (x) => Math.abs(x - a) <= c && Math.abs(x - b) <= c,
      ).length;
    },
  }),
);

const times = (subtract: boolean) =>
  depths.map((difficulty) =>
    elementaryChoice("초3", subtract ? "1-5-6" : "1-5-5", {
      difficulty,
      title: `${subtract ? "빼는" : "더하는"} 시간과 실제 시각의 분 경계`,
      basis:
        difficulty === "심화중"
          ? "한 시각을 기준으로 시간과 분 단위를 정리하여 나중 시각이나 처음 시각을 복원한다."
          : "가능한 시각의 범위를 분으로 바꾸고 서로 다른 두 시간 변화 조건의 공통 부분을 읽는다.",
      make(rng): NumericTask {
        const h = intBetween(rng, 9, 14),
          m = intBetween(rng, 26, 49),
          d = intBetween(rng, 49, 55),
          e = intBetween(rng, 12, 24);
        const base = 60 * h + m;
        const clock = (t: number) => `$${Math.floor(t / 60)}$시 $${t % 60}$분`;
        if (difficulty === "심화중") {
          const answer =
            (base + (subtract ? -d : e) + (subtract ? -e : d)) % 60;
          const raw1 = base + (subtract ? -d : e),
            raw2 = base + (subtract ? -e : d);
          return {
            parameters: { h, m, d, e },
            stem: subtract
              ? `표시된 시각은 ${clock(base)}입니다. 이때부터 $${d}$분 전 시각을 찾고, 거기서 다시 $${e}$분 전 시각을 계산했습니다. 계산한 시각에서 분을 나타내는 수는?`
              : `표시된 시각은 ${clock(base)}입니다. $${e}$분이 지난 뒤 다시 $${d}$분이 더 지났습니다. 마지막 시각에서 분을 나타내는 수는?`,
            answer,
            distractors: [m, raw1 % 60, raw2 % 60, (answer + 30) % 60],
            solution: `두 시간의 합은 $${d + e}$분입니다. 처음 시각에서 그 시간을 ${subtract ? "빼려면 시간이 모자랄 때 1시간을 60분으로 바꾸어 뺍니다" : "더할 때 60분은 1시간으로 바꾸어 더합니다"}. 그 결과 ${clock(base + (subtract ? -1 : 1) * (d + e))}이므로 분을 나타내는 수는 $${answer}$입니다.`,
          };
        }
        const sign = subtract ? -1 : 1,
          offset = intBetween(rng, 3, 7),
          n = intBetween(rng, offset + 3, offset + 10);
        const a = base + sign * d,
          b = a + n;
        const c = base + sign * e + offset,
          f = c + n;
        const note = subtract ? "전" : "후";
        return {
          parameters: { h, m, d, e, n, offset, subtract },
          stem: `어떤 약속 시각은 정각부터 지난 분이 정수입니다. 그 시각에서 $${d}$분 ${note}의 시각은 ${clock(a)} 이상 ${clock(b)} 미만입니다. 또 그 시각에서 $${e}$분 ${note}의 시각은 ${clock(c)} 이상 ${clock(f)} 미만입니다. 가능한 약속 시각은 몇 가지입니까?`,
          answer: n - offset,
          distractors: [n, n - offset + 1, n - offset - 1, 2 * n - offset],
          solution: `첫 조건을 약속 시각으로 되돌리면 ${clock(base)} 이상 ${clock(base + n)} 미만입니다. 둘째 조건을 되돌리면 ${clock(base + offset)} 이상 ${clock(base + offset + n)} 미만입니다. 공통 범위는 ${clock(base + offset)} 이상 ${clock(base + n)} 미만이므로 가능한 분 단위 시각은 $${n - offset}$가지입니다.`,
        };
      },
      solve(stem) {
        const a = nums(stem),
          s = subtract ? -1 : 1;
        if (difficulty === "심화중")
          return (60 * a[0] + a[1] + s * (a[2] + a[3])) % 60;
        const [d, h1, m1, h2, m2, e, h3, m3, h4, m4] = a;
        return Math.max(
          0,
          Math.min(60 * h2 + m2 - s * d, 60 * h4 + m4 - s * e) -
            Math.max(60 * h1 + m1 - s * d, 60 * h3 + m3 - s * e),
        );
      },
    }),
  );

const pictograph = depths.map((difficulty) =>
  elementaryChoice("초3", "2-6-1", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "pictograph",
    title:
      difficulty === "심화중"
        ? "그림그래프에서 모둠별 부족분 비교하기"
        : "두 줄의 합으로 그림 한 칸의 양을 역산하기",
    basis:
      difficulty === "심화중"
        ? "기준 모둠과 나머지 두 모둠의 차를 그림 칸으로 구하고 실제 수량으로 바꾼다."
        : "합계로 범례를 복원하고 그림 칸을 옮긴 뒤 모둠 간 수의 차를 구한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 2, 3);
      const b = a + 1;
      const c = intBetween(rng, a + 3, 7);
      const unit = intBetween(rng, 2, 6);
      const isHigh = difficulty === "심화상";
      const figureSpec = {
        version: "elem-1",
        kind: "pictograph",
        unit,
        ...(isHigh && { hideUnit: true }),
        items: [a, b, c].map((count, i) => ({
          label: ["가", "나", "다"][i],
          count,
        })),
      };
      if (!isHigh) {
        const deficit = 2 * c - a - b;
        return {
          parameters: { a, b, c, unit },
          figureSpec,
          stem: "그림그래프에 세 모둠이 모은 솔방울 수가 나와 있습니다. 가와 나 모둠이 각각 다 모둠과 같은 수가 되려면 솔방울을 두 모둠에 모두 몇 개 더 주어야 합니까?",
          answer: deficit * unit,
          distractors: [
            (c - a) * unit,
            (c - b) * unit,
            (a + b) * unit + 1,
            (deficit + 1) * unit,
          ],
          solution: `그림에서 가는 $${a}$칸, 나는 $${b}$칸, 다는 $${c}$칸입니다. 가와 나는 각각 $${c - a}$칸과 $${c - b}$칸만큼 부족합니다. 한 칸이 $${unit}$개이므로 모두 $${deficit}\\times${unit}=${deficit * unit}$개가 필요합니다.`,
        };
      }
      const after = c - a - 2;
      return {
        parameters: { a, b, c, unit },
        figureSpec,
        stem: `그림그래프는 세 모둠이 모은 솔방울 수입니다. 가와 나 모둠이 모은 솔방울은 합하여 $${(a + b) * unit}$개입니다. 다 모둠이 그림 한 칸만큼 가 모둠에 나누어 주면, 다 모둠에 남는 솔방울은 가 모둠보다 몇 개 더 많습니까?`,
        answer: after * unit,
        distractors: [
          (c - a) * unit,
          (after + 1) * unit,
          (c - 1) * unit,
          (after + 1) * unit + 1,
        ],
        solution: `가와 나의 그림은 합하여 $${a + b}$칸이므로 한 칸에 $${unit}$개입니다. 다에서 가로 한 칸을 옮기면 가는 $${a + 1}$칸, 다는 $${c - 1}$칸입니다. 차이는 $${after}$칸이므로 솔방울 $${after}\\times${unit}=${after * unit}$개입니다.`,
      };
    },
    solve(stem, choices, figure) {
      if (!figure) return NaN;
      const items = figure.items;
      if (
        !Array.isArray(items) ||
        items.length !== 3 ||
        items.some(
          (item, i) =>
            item.label !== ["가", "나", "다"][i] ||
            !Number.isSafeInteger(item.count) ||
            item.count < 1,
        )
      )
        return NaN;
      const [a, b, c] = items.map(({ count }) => count as number);
      const copy = (count: number, unit: number) =>
        Array.from({ length: count }, () => unit).reduce((x, y) => x + y, 0);
      if (difficulty === "심화중") {
        if (figure.hideUnit || !Number.isSafeInteger(figure.unit)) return NaN;
        return (
          copy(c - a, Number(figure.unit)) + copy(c - b, Number(figure.unit))
        );
      }
      if (figure.hideUnit !== true) return NaN;
      const [total] = nums(stem);
      const unit = total / (a + b);
      return Number.isSafeInteger(unit)
        ? copy(c - 1, unit) - copy(a + 1, unit)
        : NaN;
    },
  }),
);

export const E3_MEASUREMENT_MCQ = [
  ...mixedUnits("1-5-1", "cm", "mm", 10, "종이띠의 길이"),
  ...E3_UNIT_MEASURES,
  ...capacityComparison,
  ...estimate,
  ...times(false),
  ...times(true),
  ...pictograph,
];
