import { intBetween } from "@/lib/elementary/rng";
import { elementaryChoice, type NumericTask } from "../elementary";

const ints = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
const tiers = ["심화중", "심화상"] as const;
const mixes = [
  ["1-1-1", "심화중"],
  ["1-1-1", "심화상"],
  ["1-1-2", "심화상"],
] as const;
const arithmetic = mixes.map(([code, difficulty]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    title: "가려진 연산과 괄호 위치가 일치하는 값",
    basis:
      "적용해야 할 연산 순서와 괄호가 바꾸는 결과를 대비하여 빈칸을 역산하거나 수의 범위를 정한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 33, 54);
      const b = intBetween(rng, 8, 14);
      const c = intBetween(rng, 3, 7);
      const x = intBetween(rng, 9, 17);
      if (code === "1-1-2") {
        const total = a + c * (x + b);
        const second = a - c + (x + b) * (c + 1);
        return {
          parameters: { a, b, c, x },
          stem: `첫째 식 $${a}+${c}\\times(\\square+${b})$의 값은 $${total}$이고, 둘째 식 $${a - c}+(\\square+${b})\\times${c + 1}$의 값은 $${second}$입니다. 두 빈칸에 같은 수가 들어갑니다. 빈칸에 들어갈 수는 얼마입니까?`,
          answer: x,
          distractors: [x - 1, x + 1, x + b, x + b + c],
          solution: `두 식의 값 차이는 $${second}-${total}=${second - total}$입니다. 둘째 식은 앞에서 더하는 수가 $${c}$만큼 줄었지만 괄호를 한 번 더 더합니다. 따라서 괄호 안 합은 $${second - total}+${c}=${x + b}$이고, 빈칸은 $${x + b}-${b}=${x}$입니다. 첫째 식에 넣어 확인하면 $${a}+${c}\\times(${x}+${b})=${total}$입니다.`,
        };
      }
      if (difficulty === "심화중") {
        const total = a - b + x;
        return {
          parameters: { a, b, x },
          stem: `한 식은 $${a}$에서 $${b}$를 뺀 뒤 어떤 수를 더하여 $${total}$이 됩니다. 두 번째 식은 $${a}$에서 어떤 수와 $${b}$의 합을 뺍니다. 같은 어떤 수를 두 식에 넣을 때 둘째 식의 값은 얼마입니까?`,
          answer: a - b - x,
          distractors: [a - b, a + b + x, a - b - x - 1, total],
          solution: `첫째 식을 풀면 어떤 수는 $${total}-(${a}-${b})=${x}$입니다. 둘째 식에서는 뺄 부분을 먼저 더하므로 $${a}-(${x}+${b})=${a - b - x}$입니다.`,
        };
      }
      const lo = intBetween(rng, 3, 6);
      const hi = lo + intBetween(rng, 4, 9);
      return {
        parameters: { a, b, lo, hi },
        stem: `자연수 하나를 정합니다. $${a}$에 그 수를 더한 뒤 $${b}$를 뺀 결과는 $${a - b + hi}$ 미만입니다. $${a}$에서 그 수와 $${b}$의 합을 뺀 결과는 $${a - b - lo}$ 이하입니다. 자연수로 정할 수 있는 수는 몇 개입니까?`,
        answer: hi - lo,
        distractors: [hi - lo - 1, hi - lo + 1, hi, hi + 1],
        solution: `첫째 결과는 $${a - b}$에 어떤 수를 더한 값이므로 어떤 수는 $${hi}$보다 작아야 합니다. 둘째 결과는 $${a - b}$에서 어떤 수를 뺀 값이므로 어떤 수는 $${lo}$ 이상이어야 합니다. $${lo}$부터 $${hi - 1}$까지 $${hi - lo}$개입니다.`,
      };
    },
    solve(stem) {
      const v = ints(stem);
      if (code === "1-1-2") {
        const values = stem
          .match(
            /\$(\d+)\+(\d+)\\times\(\\square\+(\d+)\)\$의 값은 \$(\d+)\$이고, 둘째 식 \$(\d+)\+\(\\square\+(\d+)\)\\times(\d+)\$의 값은 \$(\d+)\$/,
          )
          ?.slice(1)
          .map(Number);
        if (!values) return NaN;
        const [a, p, b, total, c, d, q, second] = values;
        for (let x = 1; x < total; x++)
          if (a + p * (x + b) === total && c + (x + d) * q === second) return x;
        return NaN;
      }
      if (difficulty === "심화중") {
        const [a, b, total] = v;
        const x = total + b - a;
        return a - (x + b);
      }
      const [a, b, high, , , low] = v;
      let count = 0;
      for (let x = 1; x <= high + b; x++)
        if (a + x - b < high && a - (x + b) <= low) count++;
      return count;
    },
  }),
);

const multiples = (["1-2-2", "1-2-3", "1-2-5"] as const).flatMap((code) =>
  tiers.map((difficulty) =>
    elementaryChoice("초5", code, {
      difficulty,
      title:
        code === "1-2-2"
          ? "나누어떨어짐의 두 조건에서 가능한 배수 찾기"
          : code === "1-2-3"
            ? "공약수 중 사용 가능한 묶음 수 찾기"
            : "두 일정이 다시 일치하는 때와 발생 횟수",
      basis:
        "두 수의 나누어떨어짐 조건을 동시에 적용한 뒤, 주어진 범위와 처음 또는 마지막 시점을 판단한다.",
      make(rng): NumericTask {
        const k = intBetween(rng, 5, 12);
        const l = intBetween(rng, 3, 6);
        const repeats = intBetween(rng, 3, 8);
        const high = difficulty === "심화상";
        if (code === "1-2-3") {
          const g = (high ? 6 : 2) * k;
          return {
            parameters: { g, l },
            stem: `연필 $${g * l}$자루와 지우개 $${g * (l + 1)}$개를 각각 남김없이 나누어 받습니다. 한 종류에서 모든 학생이 받는 개수는 서로 같습니다. ${high ? `학생 수가 $${g / 2}$명 미만이어야 한다면` : `학생 수가 $${g - 2}$명 이하여야 한다면`} 최대 몇 명까지 나누어 받을 수 있습니까?`,
            answer: g / (high ? 3 : 2),
            distractors: high
              ? [g, g / 2, g / 6, g / 3 + 1]
              : [g, g / 2 - 1, g / 2 + 1, g - 2],
            solution: `학생 수는 $${g * l}$과 $${g * (l + 1)}$의 공약수여야 합니다. 두 수의 차인 $${g}$를 나눌 수 있어야 하고 두 수는 각각 $${g}$의 배수이므로 공약수는 $${g}$의 약수와 같습니다. ${high ? `$${g / 2}$는 경계라서 뺍니다. $${g}$를 $3$으로 나눈 $${g / 3}$부터 조건에 맞습니다.` : `$${g}$는 제한을 넘고 그다음으로 큰 약수는 $${g / 2}$입니다.`} 따라서 최대 $${g / (high ? 3 : 2)}$명입니다.`,
          };
        }
        if (code === "1-2-2") {
          const low = k * l + 1;
          const highEnd = low + k * repeats;
          const special = l + 2;
          const excluded =
            Math.floor((l + repeats) / special) - Math.floor(l / special);
          return {
            parameters: { k, l, repeats },
            stem: `표시 번호는 $${low}$ 이상 $${highEnd}$ 미만의 자연수입니다. $${k}$의 배수인 표시에만 스티커를 붙입니다. ${high ? `단, 번호가 $${special * k}$의 배수인 표시는 제외합니다. ` : ""}스티커가 붙는 표시는 몇 개입니까?`,
            answer: repeats - (high ? excluded : 0),
            distractors: high
              ? [repeats, repeats + 1, repeats + excluded + 1, highEnd - low]
              : [repeats - 1, repeats + 1, highEnd - low, low],
            solution: `$${k}$의 배수는 $${k * (l + 1)}$에서 시작해 $${k * (l + repeats)}$까지 $${repeats}$개 있습니다.${high ? ` 이 중 $${special * k}$의 배수는 $${excluded}$개이므로 빼면 $${repeats - excluded}$개입니다.` : ""}`,
          };
        }
        const step = k * l * (l + 1);
        const day = repeats * step - intBetween(rng, 1, 9);
        return {
          parameters: { k, l, repeats, day },
          stem: `어느 날 갑과 을이 같은 날 활동을 시작했습니다. 갑은 $${k * l}$일마다, 을은 $${k * (l + 1)}$일마다 다시 활동합니다. ${high ? `처음 시작한 날은 빼고 앞으로 $${day}$일 동안 두 사람이 함께 활동하는 날은 며칠입니까?` : `오늘 이후 두 사람의 세 번째 공통 활동일은 오늘부터 며칠 뒤입니까?`}`,
          answer: high ? repeats - 1 : 3 * step,
          distractors: high
            ? [repeats - 2, repeats, repeats + 1, day]
            : [step, 2 * step, k * l * 3, 4 * step],
          solution: `두 간격에서 공통인 $${k}$를 빼고 남은 $${l}$과 $${l + 1}$은 연속한 수라서 공약수가 $1$뿐입니다. 따라서 두 일정은 $${step}$일마다 함께 돌아옵니다. ${high ? `$${day}$일 동안 $${repeats - 1}$번째까지만 들어 있으므로 함께 활동하는 날은 $${repeats - 1}$일입니다.` : `세 번째 공통 활동일은 $${step}\\times3=${step * 3}$일 뒤입니다.`}`,
        };
      },
      solve(stem) {
        const [a, b, c, d] = ints(stem);
        if (code === "1-2-3") {
          for (let n = c - Number(difficulty === "심화상"); n >= 1; n--)
            if (a % n === 0 && b % n === 0) return n;
        }
        if (code === "1-2-2") {
          let count = 0;
          for (let n = a; n < b; n++)
            if (n % c === 0 && (d === undefined || n % d !== 0)) count++;
          return count;
        }
        let count = 0;
        for (let n = a; n <= (c ?? 3 * a * b); n += a)
          if (n % b === 0 && ++count === 3 && c === undefined) return n;
        return count;
      },
    }),
  ),
);

const relations = [
  ["1-3-1", "심화상"],
  ["1-3-3", "심화중"],
  ["1-3-3", "심화상"],
] as const;
const correspondence = relations.map(([code, difficulty]) =>
  elementaryChoice("초5", code, {
    difficulty,
    version: "2",
    title:
      code === "1-3-1"
        ? "한 항이 빠진 대응표를 복원하고 합이 같은 줄 찾기"
        : difficulty === "심화중"
          ? "준비비가 다른 두 곳의 비용 차이에서 개수 구하기"
          : "묶음과 낱개를 따로 세는 두 대응 관계에서 비용 비교",
    basis:
      "처음 값과 한 단위가 늘 때의 변화량을 구별하여 두 실생활 식의 값을 비교한다.",
    make(rng): NumericTask {
      const a = intBetween(rng, 2, 6);
      const d = intBetween(rng, 2, 5);
      const x = intBetween(rng, 6, 13);
      const first = intBetween(rng, 1, 7);
      const second = first + d * x;
      const high = difficulty === "심화상";
      if (code === "1-3-1") {
        const total = 2 * first + (2 * a + d) * x;
        return {
          parameters: { first, a, d, x },
          stem: `같은 번호의 두 상자에 든 구슬 수를 비교합니다. $1$번 상자에 갑은 $${first + a}$개, 을은 $${first + a + d}$개를 넣었습니다. $3$번 상자에 갑은 $${first + 3 * a}$개, 을은 $${first + 3 * (a + d)}$개를 넣었습니다. 번호가 하나 커질 때마다 각 사람이 넣는 구슬 수는 일정하게 늘어납니다. 갑과 을이 넣은 구슬의 합이 $${total}$개인 상자의 번호는 무엇입니까?`,
          answer: x,
          distractors: [x - 1, x + 1, 2 * x, 3 * x],
          solution: `$1$번에서 $3$번까지 번호가 두 번 바뀝니다. 한 번호마다 갑은 $${a}$개, 을은 $${a + d}$개를 늘리므로 두 사람의 합은 $${2 * a + d}$개씩 늘어납니다. $1$번의 합 $${2 * first + 2 * a + d}$개에서 목표까지 늘어나는 횟수는 $${x - 1}$번이므로 번호는 $${x}$입니다.`,
        };
      }
      if (high) {
        const size = a;
        const pack = 2 * size - 1;
        const fee = d;
        const whole = size + x - fee;
        const answer = whole * size + (size - 1);
        return {
          parameters: { size, pack, fee, x },
          stem: `갑 가게는 스티커를 $${size}$개 묶음으로 가능한 만큼 먼저 포장합니다. 묶음 하나는 $${pack}$백 원, 남은 낱개는 하나에 $3$백 원입니다. 을 가게는 준비비 $${fee}$백 원에 스티커 하나에 $2$백 원을 받습니다. 갑의 비용이 을보다 $${x + 1}$백 원 싼 경우 중 가장 많은 스티커 수는 몇 개입니까?`,
          answer,
          distractors: [
            answer - size - 1,
            answer + 1,
            answer + size,
            whole * size,
          ],
          solution: `스티커를 한 묶음 늘리면 갑의 비용은 $${pack}$백 원, 을의 비용은 $${2 * size}$백 원 늘므로 차는 $1$백 원 줄어듭니다. 낱개를 하나 늘리면 차는 $1$백 원 늘어납니다. 차가 같게 유지되려면 낱개를 하나 늘릴 때 묶음도 하나 늘어야 합니다. 가장 많이 사려면 낱개가 $${size - 1}$개여야 합니다. 준비비까지 빼고 차를 맞추려면 묶음은 $${whole}$개이므로 모두 $${whole}\\times${size}+${size - 1}=${answer}$개입니다.`,
        };
      }
      const ans = x + 3;
      return {
        parameters: { a, d, x, first, second },
        stem: `갑 상점은 준비비 $${first}$백 원에 물건 한 개당 $${a + d}$백 원을, 을 상점은 준비비 $${second}$백 원에 한 개당 $${a}$백 원을 받습니다. 어떤 개수에서 갑의 전체 비용이 을보다 $${3 * d}$백 원 더 나왔습니다. 이때 구입한 물건은 몇 개입니까?`,
        answer: ans,
        distractors: [
          ans - 1,
          ans + 1,
          second - first,
          Math.floor((second - first) / (a + d)),
        ],
        solution: `구입하지 않을 때에는 을이 $${second - first}$백 원 더 비쌉니다. 한 개를 더 살 때마다 갑이 개당 $${d}$백 원 더 받으므로 차이는 그만큼 줄어들어 $${x}$개에서 두 비용이 같아집니다. 같아지는 개수보다 $3$개 더 사면 갑이 $${3 * d}$백 원 더 비싸지므로 구입 개수는 $${ans}$개입니다.`,
      };
    },
    solve(stem) {
      if (code === "1-3-1") {
        const [, a, b, , c, d, total] = ints(stem);
        let sum = a + b;
        for (let n = 1; sum <= total; n++, sum += (c + d - a - b) / 2)
          if (sum === total) return n;
        return NaN;
      }
      if (difficulty === "심화상") {
        const [size, pack, loose, fee, each, target] = ints(stem);
        let last = NaN;
        const bound = size * (size + fee + Math.abs(target));
        for (let n = 0; n <= bound; n++)
          if (
            fee +
              each * n -
              Math.floor(n / size) * pack -
              (n % size) * loose ===
            target
          )
            last = n;
        return last;
      }
      const [a, p, b, q, extra = 0] = ints(stem);
      for (let n = 0; n < b + extra + 1; n++) {
        const diff = a + p * n - (b + q * n);
        if (diff === extra) return n;
      }
      return NaN;
    },
  }),
);

export const E5_OPERATION_MCQ = [
  ...arithmetic,
  ...multiples,
  ...correspondence,
];
