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
      version: "2",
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
            stem: `${label} 하나를 길이가 같은 $${d}$부분으로 나누었습니다. 그중 $${p}$부분의 길이를 더하니 $${p * k}$ cm입니다. 잘라 낸 $${p}$부분을 제외하고 남은 부분의 길이를 모두 더하면 몇 cm입니까?`,
            answer: (d - p) * k,
            distractors: [
              d * k,
              (d - p - 1) * k,
              (d - p + 1) * k,
              (d - p) * k + 1,
            ],
            solution: `각 부분이 같은 길이이므로 한 부분은 $${p * k}\\div${p}=${k}$ cm입니다. 남은 부분은 $${d}-${p}=${d - p}$부분이므로 남은 길이의 합은 $${k}\\times${d - p}=${(d - p) * k}$ cm입니다.`,
          };
        }
        const scale = intBetween(rng, 2, 3),
          more = intBetween(rng, 1, scale - 1);
        const total = d * k * scale;
        return {
          parameters: { d, p, k, scale, more },
          stem: `길이가 각각 $${total}$ cm인 ${label} 두 개를 준비했습니다. 첫째를 길이가 같게 $${d}$부분으로 나누어 $${p}$부분을 골랐습니다. 둘째는 길이가 같게 $${d * scale}$부분으로 나누어 $${p * scale + more}$부분을 골랐습니다. 두 종이띠에서 고른 부분의 길이를 각각 더하면 그 차는 몇 cm입니까?`,
          answer: k * more,
          distractors: [k * scale * more, k * more + 1, k * more - 1, total],
          solution: `둘째의 $${scale}$부분은 첫째의 한 부분과 길이가 같습니다. 따라서 첫째에서 고른 $${p}$부분은 둘째의 $${p * scale}$부분과 길이가 같습니다. 둘째가 이보다 $${more}$부분 더 많고, 둘째의 한 부분은 $${total}\\div${d * scale}=${k}$ cm이므로 길이의 차는 $${k * more}$ cm입니다.`,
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

const intro = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-6-2", {
    ...(difficulty === "심화상" && { version: "2" }),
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
      const context = "직사각형 종이";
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
        q = scale * p + intBetween(rng, 2, 6);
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

const sameDen = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-6-4", {
    difficulty,
    title:
      difficulty === "심화중"
        ? `하나의 분모로 두 색종이의 범위 비교`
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
          stem: `한 색종이의 양은 ${fmt(lo, d)}보다 많고 ${fmt(hi, d)}를 넘지 않습니다. 같은 분모 $${d}$로 썼을 때 이 양의 분자는 $${lo}$보다 큰 수 중 $2$씩 뛰어 세어 나오는 수입니다. 가능한 분자는 몇 개입니까?`,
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
        stem: `두 색종이의 양은 분모가 $${d}$인 분수로 나타냅니다. 큰 쪽의 분자는 작은 쪽의 분자보다 $${shift}$ 큽니다. 작은 양은 ${fmt(lo, d)}보다 크고 큰 양은 ${fmt(hi, d)} 이하입니다. 두 양의 짝은 몇 가지입니까?`,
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
    ...(difficulty === "심화상" && { version: "2" }),
    difficulty,
    title:
      difficulty === "심화중"
        ? "같은 길이에서 한 조각의 크기 순서"
        : "단위분수가 두 기준 사이에 놓이는 경우",
    basis:
      "같은 전체에서 나눈 조각 수와 한 조각 크기의 순서가 반대임을 두 경계에서 적용한다.",
    make(rng): NumericTask {
      const lo = intBetween(rng, 3, 8),
        span = intBetween(rng, 4, difficulty === "심화상" ? 12 : 8),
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
      ...(compare && difficulty === "심화상" && { version: "2" }),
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
          b =
            10 *
              (whole +
                (compare && difficulty === "심화상"
                  ? intBetween(rng, 1, 2)
                  : 1)) +
            right;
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

const ofGroup = elementaryChoice("초3", "2-4-2", {
  version: "2",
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
    const unit = "cm";
    return {
      parameters: { d, p, x, y },
      stem: `가 리본은 $${d * x}$ ${unit}, 나 리본은 $${d * y}$ ${unit}입니다. 각 리본의 전체 길이에서 ${fmt(p, d)}만큼을 잘랐습니다. 나 리본에서 자른 부분은 가 리본에서 자른 부분보다 몇 cm 더 깁니까?`,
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
    ...(difficulty === "심화중" && { version: "2" }),
    difficulty,
    title: "조각을 옮기면 진분수와 가분수가 바뀌는 경우",
    basis:
      difficulty === "심화중"
        ? "분모와 분자를 비교하고 조각 하나가 바뀔 때 분자만 바뀜을 적용한다."
        : "두 묶음 사이의 이동이 양쪽 분자에 반대 방향으로 영향을 주므로 두 경계를 함께 본다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 5, 9),
        k = intBetween(rng, 2, difficulty === "심화중" ? 6 : 4),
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

const fractionCount = tiers.map((difficulty) =>
  elementaryChoice("초3", "1-6-3", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "구슬의 전체가 바뀌면 달라지는 분자"
        : "분수가 같은 두 묶음의 구슬과 빠진 수",
    basis:
      difficulty === "심화중"
        ? "전체를 새로 정해 분모를 바꾸고, 꺼낸 색의 구슬만 분자에서 뺀다."
        : "서로 크기가 다른 두 묶음에 대해 같은 분수가 뜻하는 구슬 수를 구한 뒤, 주어진 총수에서 역으로 빠진 수를 찾는다.",
    make(rng): NumericTask {
      const total = intBetween(rng, 11, 16);
      const blue = intBetween(rng, 5, 8);
      const removed = intBetween(rng, 1, 3);
      if (difficulty === "심화중")
        return {
          parameters: { total, blue, removed },
          stem: `상자에 구슬이 $${total}$개 있고 그중 파란 구슬은 $${blue}$개입니다. 파란 구슬을 $${removed}$개 꺼냈습니다. 남은 구슬 전체에서 파란 구슬이 차지하는 부분을 분수로 적으려고 합니다. 분모를 남은 구슬의 전체 개수로 적을 때 분자는 얼마입니까?`,
          answer: blue - removed,
          distractors: [blue, blue + 1, total, total + removed],
          solution: `전체에서 $${removed}$개가 줄고 파란 구슬에서도 같은 수가 줄었습니다. 남은 전체는 $${total - removed}$개, 파란 구슬은 $${blue - removed}$개이므로 분수는 ${fmt(blue - removed, total - removed)}입니다.`,
        };
      const groups = intBetween(rng, 3, 6);
      const a = intBetween(rng, 2, 4);
      const b = a + intBetween(rng, 1, 3);
      const before = a + b;
      const lost = intBetween(rng, 2, Math.min(6, before - 1));
      return {
        parameters: { groups, a, b, lost },
        stem: `가 상자에 구슬이 $${groups * a}$개, 나 상자에 $${groups * b}$개 있습니다. 각 상자 구슬의 ${fmt(1, groups)}은 파란색입니다. 파란 구슬만 모아 둔 뒤 일부를 다른 모둠에 주었더니 $${before - lost + 1}$개가 남았습니다. 몇 개를 주었습니까?`,
        answer: lost - 1,
        distractors: [lost, lost + 1, before + 1, groups * before],
        solution: `가에서는 파란 구슬이 $${groups * a}\\div${groups}=${a}$개, 나에서는 $${groups * b}\\div${groups}=${b}$개입니다. 처음 모은 $${before}$개에서 남은 $${before - lost + 1}$개를 빼면 준 구슬은 $${lost - 1}$개입니다.`,
      };
    },
    solve(stem) {
      const [first, second, third] = read(stem);
      if (difficulty === "심화중")
        return Array.from({ length: second }, (_, i) => i).filter(
          (i) => i >= third,
        ).length;
      const groups = Number(stem.match(/\\dfrac\{1\}\{(\d+)\}/)?.[1]);
      return (
        [first, second].reduce(
          (n, total) =>
            n + ints(1, total).filter((v) => v % groups === 0).length,
          0,
        ) - third
      );
    },
  }),
);

const portionOfCollection = elementaryChoice("초3", "2-4-3", {
  version: "2",
  difficulty: "심화상",
  title: "남은 물건에서 처음 전체와 더 가져간 수 찾기",
  basis:
    "남은 묶음 수에서 전체를 복원한 뒤, 처음의 한 부분과 같은 크기의 새 묶음을 찾아 몇 개가 남는지 확인한다.",
  make(rng): NumericTask {
    const groups = intBetween(rng, 6, 9);
    const taken = intBetween(rng, 2, 4);
    const portion = intBetween(rng, 4, 8);
    const extra = intBetween(rng, 1, portion - 1);
    const left = (groups - taken) * portion;
    return {
      parameters: { groups, taken, portion, extra },
      stem: `배지 전체의 ${fmt(taken, groups)}를 전시하고 $${left}$개가 남았습니다. 남은 배지에서 처음 전체의 ${fmt(1, groups)}만큼과 배지 $${extra}$개를 더 꺼냅니다. 이제 몇 개가 남습니까?`,
      answer: left - portion - extra,
      distractors: [left - portion, left - extra, left, left + portion + extra],
      solution: `전체를 $${groups}$묶음으로 보면 남은 것은 $${groups - taken}$묶음입니다. 한 묶음은 $${left}\\div${groups - taken}=${portion}$개입니다. 여기서 한 묶음과 $${extra}$개를 더 꺼내므로 $${left}-${portion}-${extra}=${left - portion - extra}$개가 남습니다.`,
    };
  },
  solve(stem) {
    const [left, extra] = read(stem);
    const [, p, d] = stem.match(/\\dfrac\{(\d+)\}\{(\d+)\}/) ?? [];
    const start = ints(left, left * Number(d)).find(
      (n) => n - (n * Number(p)) / Number(d) === left,
    );
    return start === undefined ? NaN : left - start / Number(d) - extra;
  },
});

const fractionsOnScale = tiers.map((difficulty) =>
  elementaryChoice("초3", "2-4-6", {
    version: "2",
    difficulty,
    title:
      difficulty === "심화중"
        ? "가분수 눈금의 작은 기록을 다음 표시에 맞추기"
        : "가분수의 눈금 사이에 들어가는 묶음 찾기",
    basis:
      difficulty === "심화중"
        ? "한 전체를 넘는 같은 분모의 세 기록을 비교하고, 목표 눈금과의 차를 구한다."
        : "같은 분모의 가분수를 정수 단위와 비교해 두 번 쌓은 눈금의 경계를 동시에 만족시킨다.",
    make(rng): NumericTask {
      const d = intBetween(rng, 4, 8);
      const a = d + intBetween(rng, 1, 3);
      const b = a + intBetween(rng, 2, 7);
      const c = b + intBetween(rng, 1, 4);
      if (difficulty === "심화중")
        return {
          parameters: { d, a, b, c },
          stem: `통에 남은 물의 양이 각각 ${fmt(b, d)}, ${fmt(c, d)}, ${fmt(a, d)}입니다. 각 통을 따로 보았을 때 물이 두 번째로 많은 통을 가장 많은 통과 같은 양으로 만들려면, 전체 단위의 ${fmt(1, d)}만큼을 몇 번 더 부어야 합니까?`,
          answer: c - b,
          distractors: [c - a, c - b + 1, c, c + 1],
          solution: `분모가 같아 분자가 큰 쪽의 물이 더 많습니다. $${a}<${b}<${c}$이므로 두 번째는 ${fmt(b, d)}입니다. ${fmt(1, d)}씩 $${c - b}$번 부으면 ${fmt(c, d)}가 됩니다.`,
        };
      const limit = 3 * d + intBetween(rng, 1, d - 1);
      return {
        parameters: { d, limit },
        stem: `같은 양의 밀가루가 든 봉지 두 개를 합하면 ${fmt(limit, d)}보다 많고 $5$보다 적습니다. 봉지 하나의 양을 분모가 $${d}$인 가분수로 나타낼 때 가능한 분자는 몇 개입니까?`,
        answer: Math.ceil((5 * d) / 2) - Math.floor(limit / 2) - 1,
        distractors: [
          Math.ceil((5 * d) / 2) - Math.floor(limit / 2),
          Math.ceil((5 * d) / 2) - Math.floor(limit / 2) + 1,
          5 * d - limit,
          5 * d,
        ],
        solution: `봉지 하나의 분자를 두 배 한 수가 $${limit}$보다 크고 $${5 * d}$보다 작아야 합니다. 가능한 가장 작은 분자는 $${Math.floor(limit / 2) + 1}$이고 가장 큰 분자는 $${Math.ceil((5 * d) / 2) - 1}$이므로 모두 $${Math.ceil((5 * d) / 2) - Math.floor(limit / 2) - 1}$개입니다.`,
      };
    },
    solve(stem) {
      const fractions = [...stem.matchAll(/\\dfrac\{(\d+)\}\{(\d+)\}/g)].map(
        (m) => Number(m[1]),
      );
      if (difficulty === "심화중") {
        const [, b, c] = fractions.slice(0, 3).sort((x, y) => x - y);
        return c - b;
      }
      const [whole, denominator] = read(stem);
      return ints(denominator, whole * denominator).filter(
        (n) => 2 * n > fractions[0] && 2 * n < whole * denominator,
      ).length;
    },
  }),
);

export const E3_FRACTIONS_MCQ = [
  ...partition("1-6-1", "종이띠", "조각"),
  ...intro,
  ...fractionCount,
  ...sameDen,
  ...fractionsOnScale,
  ...unitFractions,
  ...decimal("1-6-6", false),
  ...decimal("1-6-7", true),
  ofGroup,
  portionOfCollection,
  ...proper,
];
