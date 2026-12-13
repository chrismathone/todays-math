import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";
import { readNumbers } from "../shared";

type Depth = "심화중" | "심화상";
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

function comparison(code: string, capacity: boolean) {
  const object = capacity ? "물" : "추";
  const label = capacity ? "들이" : "무게";
  const containers = capacity ? "통" : "자루";
  return depths.map((difficulty) =>
    elementaryChoice("초3", code, {
      difficulty,
      title:
        difficulty === "심화중"
          ? `간접 비교로 두 ${containers}의 ${label} 차 찾기`
          : `기준을 맞추어 두 ${containers}의 ${label} 비교하기`,
      basis:
        difficulty === "심화중"
          ? "서로 다른 기준을 공통 단위로 바꾸고 차를 계산한다."
          : "한쪽 기준을 더 작은 공통 기준으로 바꾸고, 같아지는 경계와 직접 비교 조건을 적용한다.",
      make(rng): NumericTask {
        const x = intBetween(rng, 5, 8),
          n = intBetween(rng, 3, 7),
          k = intBetween(rng, 2, 5);
        const base = capacity
          ? "큰 계량컵 하나에 작은 계량컵의 물"
          : "큰 추 하나의 무게는 작은 추";
        const condition = capacity ? "작은 컵으로 잰 횟수" : "작은 추의 개수";
        const phrase = capacity
          ? "가 통을 가득 채우려면 큰 컵으로"
          : "가 자루와 균형을 이루려면 큰 추";
        const small = capacity ? "번 부어야 합니다" : "개가 필요합니다";
        if (difficulty === "심화중") {
          return {
            parameters: { x, n, k },
            stem: `${base} $${k}$${capacity ? "컵이 들어갑니다" : "개의 무게와 같습니다"}. ${phrase} $${x}$${small}. 나 ${containers}의 ${label}는 작은 기준으로 $${k * x - n}$개와 같습니다. 나 ${containers}가 가 ${containers}와 같아지려면 작은 기준으로 몇 개만큼 더 필요합니까?`,
            answer: n,
            distractors: [n + 1, n - 1, k * x, k * x + n],
            solution: `큰 기준 하나는 작은 기준 $${k}$개와 같으므로 가의 ${label}는 작은 기준 $${k * x}$개와 같습니다. 나의 ${label}는 $${k * x - n}$개와 같으므로 차이는 $${k * x}-${k * x - n}=${n}$개입니다.`,
          };
        }
        const lo = k * x - n,
          hi = k * x + n;
        return {
          parameters: { x, n, k },
          stem: `${base} $${k}$${capacity ? "컵이 들어갑니다" : "개의 무게와 같습니다"}. ${phrase} $${x}$${small}. 나 ${containers}의 ${label}를 작은 기준으로 재었더니 $${lo}$개 이상 $${hi}$개 이하였습니다. 나 ${containers}의 ${label}가 가보다 클 때 가능한 ${condition}는 몇 가지입니까?`,
          answer: n,
          distractors: [n - 1, n + 1, 2 * n, 2 * n + 1],
          solution: `가의 ${label}는 작은 기준 $${k}\\times${x}=${k * x}$개와 같습니다. 나의 ${label}가 더 크려면 $${k * x}$개와 같은 경우를 빼고 $${k * x + 1}$개부터 $${hi}$개까지만 셉니다. 따라서 $${n}$가지입니다.`,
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
}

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
    difficulty,
    title:
      difficulty === "심화중"
        ? "두 그림의 무게를 읽어 차 계산"
        : "두 종류의 기호에 숨은 단위 판독",
    basis:
      difficulty === "심화중"
        ? "두 크기의 그림을 각각 실제 개수로 바꾸고 항목의 차를 비교한다."
        : "한 항목의 전체로 그림 하나의 단위를 역으로 구해 여러 항목의 그림을 다시 해석한다.",
    make(rng): NumericTask {
      const c = intBetween(rng, 3, 6),
        a = c + intBetween(rng, 1, 3),
        b = intBetween(rng, 1, 3),
        d = intBetween(rng, 1, 3),
        k = intBetween(rng, 2, 6);
      const big = 5 * k,
        small = k;
      const A = a * big + b * small,
        B = c * big + d * small;
      const graph = `그림그래프에는 가 반 $${"■".repeat(a)}${"□".repeat(b)}$, 나 반 $${"■".repeat(c)}${"□".repeat(d)}$가 나타나 있습니다.`;
      if (difficulty === "심화중") {
        return {
          parameters: { a, b, c, d, k },
          stem: `${graph} ■ 하나는 $${big}$개를, □ 하나는 $${small}$개를 나타냅니다. 가 반과 나 반을 합치면 몇 개입니까?`,
          answer: A + B,
          distractors: [A, B, A + B - k, A + B + k],
          solution: `가 반은 ■ $${a}$개와 □ $${b}$개이므로 $${A}$개입니다. 나 반은 ■ $${c}$개와 □ $${d}$개이므로 $${B}$개입니다. 따라서 두 반을 합하면 $${A + B}$개입니다.`,
        };
      }
      return {
        parameters: { a, b, c, d, k },
        stem: `${graph} ■ 하나는 □ 다섯 개만큼을 나타냅니다. 가 반의 실제 개수는 $${A}$개입니다. 나 반의 실제 개수는 몇 개입니까?`,
        answer: B,
        distractors: [B + k, B - k, B + big, B + 2 * k],
        solution: `가 반의 ■ $${a}$개를 □만으로 나타내면 $${5 * a}$개입니다. 원래 □ $${b}$개를 더하면 전체 그림이 □ $${5 * a + b}$개와 같습니다. 실제 수가 $${A}$개이므로 □ 하나는 $${k}$개를 나타냅니다. 같은 방법으로 나 반의 그림은 □ $${5 * c + d}$개와 같아 $${B}$개입니다.`,
      };
    },
    solve(stem) {
      const labels = [...stem.matchAll(/\$([■□]+)\$/g)].map((x) => x[1]);
      const count = (label: string, value: number) =>
        [...label].reduce((s, g) => s + (g === "■" ? 5 : 1) * value, 0);
      if (!labels[0] || !labels[1]) return NaN;
      if (difficulty === "심화상")
        return count(labels[1], nums(stem)[0] / count(labels[0], 1));
      const [big, small] = nums(stem);
      return [...labels.join("")].reduce(
        (s, g) => s + (g === "■" ? big : small),
        0,
      );
    },
  }),
);

export const E3_MEASUREMENT_MCQ = [
  ...mixedUnits("1-5-1", "cm", "mm", 10, "종이띠의 길이"),
  ...mixedUnits("1-5-2", "km", "m", 1000, "이동 거리"),
  ...mixedUnits("1-5-4", "분", "초", 60, "녹음 시간"),
  ...mixedUnits("2-5-2", "L", "mL", 1000, "물의 들이"),
  ...mixedUnits("2-5-5", "kg", "g", 1000, "상자의 무게"),
  ...comparison("2-5-1", true),
  ...comparison("2-5-4", false),
  ...estimate,
  ...times(false),
  ...times(true),
  ...pictograph,
];
