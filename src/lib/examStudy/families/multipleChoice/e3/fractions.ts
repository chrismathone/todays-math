import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
const read = (s: string) =>
  [...s.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const ints = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
const fmt = (n: number, d: number) => "$\\dfrac{" + n + "}{" + d + "}$";

const partition = (code: string, label: string, pieces: string) =>
  tiers.map((difficulty) =>
    elementaryChoice("초3", code, {
      difficulty,
      title:
        difficulty === "심화중"
          ? `똑같은 ${pieces}에서 처음 전체 복원`
          : `같은 전체를 두 방법으로 나누어 비교`,
      basis:
        difficulty === "심화중"
          ? "똑같이 나눈 일부의 양에서 한 부분과 전체를 차례로 찾는다."
          : "같은 전체를 서로 다르게 나누고, 두 묶음이 실제로 나타내는 양을 비교한다.",
      make(rng): NumericTask {
        const d = intBetween(rng, 5, 9),
          p = intBetween(rng, 2, d - 2),
          k = intBetween(rng, 3, 9);
        if (difficulty === "심화중") {
          return {
            parameters: { d, p, k },
            stem: `${label} 하나를 크기가 같은 $${d}$부분으로 나누었습니다. 그중 $${p}$부분의 크기를 더하니 $${p * k}$입니다. 잘라 낸 $${p}$부분을 제외하고 남은 부분의 크기를 모두 더하면?`,
            answer: (d - p) * k,
            distractors: [
              d * k,
              (d - p - 1) * k,
              (d - p + 1) * k,
              (d - p) * k + 1,
            ],
            solution: `각 부분이 같은 크기이므로 한 부분은 $${p * k}\\div${p}=${k}$입니다. 남은 부분은 $${d}-${p}=${d - p}$부분이므로 전체 크기는 $${k}\\times${d - p}=${(d - p) * k}$입니다.`,
          };
        }
        const scale = intBetween(rng, 2, 3),
          more = intBetween(rng, 1, scale - 1);
        const total = d * k * scale;
        return {
          parameters: { d, p, k, scale, more },
          stem: `크기가 각각 $${total}$인 ${label} 두 개를 준비했습니다. 첫째를 똑같이 $${d}$부분으로 나누어 $${p}$부분을 골랐습니다. 둘째는 똑같이 $${d * scale}$부분으로 나누어 $${p * scale + more}$부분을 골랐습니다. 고른 부분의 크기가 더 큰 쪽은 작은 쪽보다 얼마만큼 큽니까?`,
          answer: k * more,
          distractors: [k * scale * more, k * more + 1, k * more - 1, total],
          solution: `둘째의 $${scale}$부분은 첫째의 한 부분과 크기가 같습니다. 따라서 첫째에서 고른 $${p}$부분은 둘째의 $${p * scale}$부분과 같습니다. 둘째가 이보다 $${more}$부분 더 많고, 둘째의 한 부분은 $${total}\\div${d * scale}=${k}$이므로 크기의 차는 $${k * more}$입니다.`,
        };
      },
      solve(stem) {
        const options = read(stem);
        if (difficulty === "심화중") {
          const [d, p, size] = options;
          return ((d - p) * size) / p;
        }
        const [size, d, p, e, q] = options;
        return Math.abs((size * p) / d - (size * q) / e);
      },
    }),
  );

const intro = (code: string, second: boolean) =>
  tiers.map((difficulty) =>
    elementaryChoice("초3", code, {
      difficulty,
      title:
        difficulty === "심화중"
          ? "겹치는 부분을 빼고 분수의 분자 찾기"
          : "일부를 바꾼 뒤 같은 분모에서 분자 비교",
      basis:
        difficulty === "심화중"
          ? "전체 부분 수는 그대로 두고 두 번 센 조각을 한 번만 세어 분수를 표현한다."
          : "서로 다른 나누기 수로 표현된 조각을 같은 크기의 작은 조각으로 다시 세어 비교한다.",
      make(rng): NumericTask {
        const d = intBetween(rng, 7, 13),
          a = intBetween(rng, 3, d - 4),
          b = intBetween(rng, 2, 4),
          over = intBetween(rng, 1, Math.min(a, b) - 1);
        const context = second ? "모눈판" : "직사각형 종이";
        if (difficulty === "심화중") {
          return {
            parameters: { d, a, b, over },
            stem: `${context}를 크기가 같은 $${d}$칸으로 나누었습니다. 파란 표시가 있는 칸은 $${a}$개, 빨간 표시가 있는 칸은 $${b}$개이고, 두 표시가 모두 있는 칸은 $${over}$개입니다. 표시가 하나라도 있는 부분을 전체에 대한 분수로 나타낼 때 분자는? (단, 분모는 $${d}$입니다.)`,
            answer: a + b - over,
            distractors: [a + b, a + b - 2 * over, a + b + over, d + over + 1],
            solution: `같은 칸을 두 번 세지 않아야 합니다. 파란 칸과 빨간 칸을 합한 $${a + b}$칸에 두 표시가 있는 $${over}$칸이 두 번 들어 있으므로 한 번 빼면 $${a + b - over}$칸입니다. 분모를 $${d}$로 정했으므로 분자는 $${a + b - over}$입니다.`,
          };
        }
        const p = intBetween(rng, 2, 4),
          scale = 2,
          q = scale * p + intBetween(rng, 2, 4);
        return {
          parameters: { d, p, q, context },
          stem: `크기가 같은 ${context} 두 장 중 한 장을 $${d}$개의 같은 크기 칸으로 나누어 $${p}$칸을 칠했습니다. 다른 장은 $${d * scale}$개의 같은 크기 칸으로 나누어 $${q}$칸을 칠했습니다. 더 많이 칠한 쪽과 적게 칠한 쪽의 차는 작게 나눈 칸을 기준으로 몇 칸입니까?`,
          answer: q - 2 * p,
          distractors: [q - p, q + p, 2 * q - p, q],
          solution: `작게 나눈 두 칸이 크게 나눈 한 칸과 같은 크기입니다. 첫째 종이에서 칠한 $${p}$칸은 작은 칸 $${2 * p}$개와 같습니다. 둘째 종이는 작은 칸을 $${q}$개 칠했으므로 차는 $${q}-${2 * p}=${q - 2 * p}$칸입니다.`,
        };
      },
      solve(stem) {
        const [d, a, b, c] = read(stem);
        return difficulty === "심화중" ? a + b - c : Math.abs(c - (a * b) / d);
      },
    }),
  );

const sameDen = (code: string, object: string) =>
  tiers.map((difficulty) =>
    elementaryChoice("초3", code, {
      difficulty,
      title:
        difficulty === "심화중"
          ? `하나의 분모로 두 ${object}의 범위 비교`
          : "분자가 다른 두 기록의 조건을 함께 만족하는 수",
      basis:
        difficulty === "심화중"
          ? "분모가 같다는 것을 이용하여 분자의 경계와 일부를 고르는 조건을 함께 확인한다."
          : "같은 분모의 두 분수 차와 크기 조건을 분자로 옮겨 가능한 경우를 모두 센다.",
      make(rng): NumericTask {
        const lo = intBetween(rng, 2, 6),
          k = intBetween(rng, 3, 7),
          shift = intBetween(rng, 3, 5),
          d = lo + 2 * k + shift + 2;
        const hi = lo + 2 * k;
        if (difficulty === "심화중") {
          const wants = ints(lo + 1, hi).filter((v) => (v - lo) % 2 === 0);
          return {
            parameters: { lo, hi, d },
            stem: `한 ${object}의 양은 ${fmt(lo, d)}보다 많고 ${fmt(hi, d)}를 넘지 않습니다. 같은 분모 $${d}$로 썼을 때 이 양의 분자는 $${lo}$보다 큰 수 중 $2$씩 뛰어 세어 나오는 수입니다. 가능한 분자는 몇 개입니까?`,
            answer: wants.length,
            distractors: [
              wants.length - 1,
              wants.length + 1,
              2 * wants.length,
              2 * wants.length + 1,
            ],
            solution: `분모가 모두 같으므로 분자가 $${lo}$보다 크고 $${hi}$ 이하여야 합니다. $${lo}$에서 $2$씩 뛰어 세면 $${wants.join(", ")}$가 맞습니다. 따라서 모두 $${wants.length}$개입니다.`,
          };
        }
        return {
          parameters: { lo, hi, shift, d },
          stem: `두 ${object}의 양은 분모가 $${d}$인 분수로 나타냅니다. 큰 쪽의 분자는 작은 쪽의 분자보다 $${shift}$ 큽니다. 작은 양은 ${fmt(lo, d)}보다 크고 큰 양은 ${fmt(hi, d)} 이하입니다. 두 양의 짝은 몇 가지입니까?`,
          answer: 2 * k - shift,
          distractors: [
            2 * k - shift + 1,
            2 * k - shift - 1,
            2 * k,
            2 * k + shift,
          ],
          solution: `작은 쪽의 분자는 $${lo + 1}$ 이상입니다. 큰 쪽의 분자가 $${hi}$ 이하이므로 작은 쪽의 분자는 $${hi}-${shift}=${hi - shift}$를 넘지 않습니다. 작은 쪽의 분자마다 큰 쪽이 한 가지로 정해지므로 가능한 짝은 $${hi - shift - lo}$가지입니다.`,
        };
      },
      solve(stem) {
        const [dOrLo, shiftOrStep] = read(stem);
        const values = [...stem.matchAll(/\\dfrac\{(\d+)\}\{(\d+)\}/g)].map(
          (m) => [Number(m[1]), Number(m[2])],
        );
        if (values.length !== 2 || values[0][1] !== values[1][1]) return NaN;
        const [[lo], [hi]] = values;
        if (difficulty === "심화중")
          return ints(lo + 1, hi).filter((v) => (v - lo) % 2 === 0).length;
        return ints(lo + 1, hi).filter(
          (v) => v + shiftOrStep <= hi && dOrLo === values[0][1],
        ).length;
      },
    }),
  );

const unitFractions = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-6-5", {
    difficulty,
    title:
      difficulty === "심화중"
        ? "같은 길이에서 한 조각의 크기 순서"
        : "단위분수가 두 기준 사이에 놓이는 경우",
    basis:
      "같은 전체에서 나눈 조각 수와 한 조각 크기의 순서가 반대임을 두 경계에서 적용한다.",
    make(rng): NumericTask {
      const lo = intBetween(rng, 3, 8),
        span = intBetween(rng, 4, 8),
        hi = lo + span;
      const steps = difficulty === "심화상" ? 2 : 1;
      const ans = ints(lo + 1, hi).filter((n) => (n - lo) % steps === 0).length;
      const desc =
        steps === 2
          ? `또, 분모는 $${lo}$에서 $2$씩 뛰어 세어 나오는 수입니다.`
          : "";
      return {
        parameters: { lo, hi, steps },
        stem: `단위분수 ${fmt(1, lo)}보다 작고 ${fmt(1, hi)} 이상인 단위분수를 찾습니다. ${desc} 조건에 맞는 단위분수는 모두 몇 개입니까?`,
        answer: ans,
        distractors: [ans - 1, ans + 1, ans + 2, ans + 3],
        solution: `같은 전체를 더 많은 조각으로 나누면 한 조각은 더 작습니다. 그러므로 구하려는 분모는 $${lo}$보다 크고 $${hi}$ 이하입니다. ${steps === 2 ? "여기서 2씩 뛰어 세어 나오는 분모만 남기면 " : ""}가능한 분모는 $${ints(
          lo + 1,
          hi,
        )
          .filter((n) => (n - lo) % steps === 0)
          .join(", ")}$입니다. 따라서 $${ans}$개입니다.`,
      };
    },
    solve(stem) {
      const vals = [...stem.matchAll(/\\dfrac\{1\}\{(\d+)\}/g)].map((m) =>
        Number(m[1]),
      );
      if (vals.length !== 2) return NaN;
      const [lo, hi] = vals,
        step = stem.includes("뛰어 세어") ? 2 : 1;
      return ints(2, hi + 1).filter(
        (d) => 1 / d < 1 / lo && 1 / d >= 1 / hi && (d - lo) % step === 0,
      ).length;
    },
  }),
);

const decimal = (code: string, compare: boolean) =>
  tiers.map((difficulty) =>
    elementaryChoice("초3", code, {
      difficulty,
      title: compare
        ? "두 소수 사이에서 허용되는 소수의 개수"
        : "소수 한 자리 수의 단위를 바꿔 수 찾기",
      basis: compare
        ? "자연수 부분과 소수 첫째 자리를 이어서 비교하고 끝값의 포함 여부를 적용한다."
        : "0.1이 몇 개인지로 바꾸어 자연수 경계를 지나가는 수를 구성한다.",
      make(rng): NumericTask {
        const whole = intBetween(rng, 2, 12),
          left = intBetween(rng, 4, 7),
          right = intBetween(rng, 2, 5);
        const a = 10 * whole + left,
          b = 10 * (whole + 1) + right;
        const text = (v: number) => `$${Math.floor(v / 10)}.${v % 10}$`;
        if (compare) {
          const even = difficulty === "심화상";
          const pool = ints(a + 1, b).filter((v) => !even || v % 2 === 0);
          return {
            parameters: { a, b, even },
            stem: `${text(a)}보다 크고 ${text(b)} 이하인 소수 한 자리 수를 찾습니다. ${even ? "소수 첫째 자리 숫자가 짝수인 수만 셉니다. " : ""}가능한 수는 몇 개입니까?`,
            answer: pool.length,
            distractors: [
              pool.length - 1,
              pool.length + 1,
              pool.length + 2,
              pool.length + 3,
            ],
            solution: `$0.1$이 $${a}$개인 수는 포함하지 않고 $${b}$개인 수까지 셉니다. ${even ? "짝수인 소수 첫째 자리도 확인하면 " : ""}가능한 수는 ${pool.map(text).join(", ")}이므로 $${pool.length}$개입니다.`,
          };
        }
        const offset =
          difficulty === "심화상"
            ? intBetween(rng, 12, 22)
            : intBetween(rng, 4, 8);
        return {
          parameters: { a, offset, b },
          stem:
            difficulty === "심화상"
              ? `같은 크기의 자에서 처음 표시한 눈금은 ${text(a)}입니다. 오른쪽으로 $0.1$씩 $${offset}$번 움직인 뒤 왼쪽으로 $0.1$씩 $${right}$번 되돌아왔습니다. 마지막 눈금의 수는 $0.1$이 몇 개인 수입니까?`
              : `눈금 ${text(a)}에서 오른쪽으로 $0.1$씩 $${offset}$번 이동했습니다. 도착한 눈금은 $0.1$이 몇 개인 수입니까?`,
          answer: a + offset - (difficulty === "심화상" ? right : 0),
          distractors:
            difficulty === "심화상"
              ? [a + offset, a + offset + right, a, a + offset - 2 * right]
              : [a, a + 10 * offset, a + offset + 1, a - offset],
          solution: `처음 수 ${text(a)}는 $0.1$이 $${a}$개인 수입니다. 오른쪽으로 한 눈금씩 가면 이 개수가 한 개씩 늘${difficulty === "심화상" ? `고 왼쪽으로 되돌아온 횟수만큼은 다시 줄어듭니다. 따라서 $${a}+${offset}-${right}=${a + offset - right}$개입니다.` : `어납니다. 따라서 $${a}+${offset}=${a + offset}$개입니다.`}`,
        };
      },
      solve(stem) {
        const dec = [...stem.matchAll(/\$(\d+)\.(\d)\$/g)].map(
          (m) => 10 * Number(m[1]) + Number(m[2]),
        );
        if (compare)
          return ints(dec[0] + 1, dec[1]).filter(
            (v) => !stem.includes("짝수") || v % 2 === 0,
          ).length;
        const moves = read(stem);
        return dec[0] + moves[0] - (moves[1] ?? 0);
      },
    }),
  );

const ofGroup = (code: string, continuous: boolean) =>
  elementaryChoice("초3", code, {
    difficulty: "심화상",
    title: "전체가 다른 두 분수만큼의 양 비교",
    basis:
      "두 전체를 각각 같은 크기로 나누어 한 부분의 양을 먼저 구하고, 필요한 부분을 계산해 비교한다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 4, 9),
        p = intBetween(rng, 2, d - 1);
      const x = intBetween(rng, 3, 7),
        y = x + intBetween(rng, 2, 5);
      const top = y * p,
        bottom = x * p;
      const unit = continuous ? "cm" : "개";
      return {
        parameters: { d, p, x, y },
        stem: `가의 전체는 $${d * x}$ ${unit}, 나의 전체는 $${d * y}$ ${unit}입니다. 두 전체에서 각각 ${fmt(p, d)}만큼을 떼었습니다. 나에서 뗀 양은 가에서 뗀 양보다 얼마나 많습니까?`,
        answer: top - bottom,
        distractors: [top, bottom + top, d * (y + x), (y - x) * p + 1],
        solution: `각각을 $${d}$등분하면 한 부분이 가에서는 $${x}$ ${unit}, 나에서는 $${y}$ ${unit}입니다. 양쪽에서 $${p}$부분씩 떼었으므로 각각 $${bottom}$ ${unit}와 $${top}$ ${unit}입니다. 차는 $${top - bottom}$ ${unit}입니다.`,
      };
    },
    solve(stem) {
      const [a, b] = read(stem);
      const m = stem.match(/\\dfrac\{(\d+)\}\{(\d+)\}/);
      return m ? ((b - a) * Number(m[1])) / Number(m[2]) : NaN;
    },
  });

const proper = tiers.map((difficulty) =>
  elementaryChoice("초3", "2-4-4", {
    difficulty,
    title: "조각을 옮기면 진분수와 가분수가 바뀌는 경우",
    basis:
      difficulty === "심화중"
        ? "분모와 분자를 비교하고 조각 하나가 바뀔 때 분자만 바뀜을 적용한다."
        : "두 묶음 사이의 이동이 양쪽 분자에 반대 방향으로 영향을 주므로 두 경계를 함께 본다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 5, 9),
        k = intBetween(rng, 2, 4),
        hi = 2 * d + k;
      if (difficulty === "심화중") {
        return {
          parameters: { d, k },
          stem: `과자 한 개를 $${d}$개의 똑같은 조각으로 나누어 셉니다. 한 묶음에는 조각이 $${d + k}$개 있습니다. 한 개보다 작은 양이 되도록 가장 적은 조각을 덜어 낼 때 몇 조각을 덜어 내야 합니까?`,
          answer: k + 1,
          distractors: [k, k - 1, k + 2, k + 3],
          solution: `원래 양을 분수로 쓰면 ${fmt(d + k, d)}입니다. $1$보다 작으려면 분자가 $${d}$보다 작아야 합니다. $${k}$조각을 덜어 낸 뒤에는 정확히 $1$이므로 한 조각 더 덜어 내어 $${k + 1}$조각이어야 합니다.`,
        };
      }
      return {
        parameters: { d, k, hi },
        stem: `같은 크기의 원형 종이 한 장은 같은 크기 조각 $${d}$개와 같습니다. 가 상자에는 그 조각이 $${hi}$개, 나 상자에는 $${d - k}$개 있습니다. 가에서 나로 일부 옮긴 뒤 가는 한 장 이상이고 나는 한 장 초과가 되게 하려 합니다. 옮기는 조각 수는 몇 가지입니까?`,
        answer: d,
        distractors: [d - 1, d + 1, d + 2, d + k + 2],
        solution: `나는 $${d - k}$조각이므로 한 장을 넘기려면 적어도 $${k + 1}$조각이 필요합니다. 가에는 한 장분인 $${d}$조각 이상이 남아야 하므로 $${hi}-${d}=${d + k}$조각까지 옮길 수 있습니다. 따라서 $${k + 1}$조각부터 $${d + k}$조각까지 $${d}$가지입니다.`,
      };
    },
    solve(stem) {
      const [d, a, b] = read(stem);
      if (difficulty === "심화중")
        return ints(0, a).find((x) => a - x < d) ?? NaN;
      return ints(1, a).filter((x) => a - x >= d && b + x > d).length;
    },
  }),
);

export const E3_FRACTIONS_MCQ = [
  ...partition("1-6-1", "종이띠", "조각"),
  ...intro("1-6-2", false),
  ...intro("1-6-3", true),
  ...sameDen("1-6-4", "색종이"),
  ...sameDen("2-4-6", "리본"),
  ...unitFractions,
  ...decimal("1-6-6", false),
  ...decimal("1-6-7", true),
  ofGroup("2-4-2", true),
  ofGroup("2-4-3", false),
  ...proper,
];
