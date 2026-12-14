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

const patterns = [
  ["1-6-1", "수 배열", ["심화상"]],
  ["1-6-2", "도형 배열", ["심화하", ...tiers]],
  ["1-6-3", "계산 결과", ["심화하", ...tiers]],
  ["1-6-4", "계산식 배열", tiers],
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
        if (code === "1-6-1" || code === "1-6-2") {
          const base = `단계가 하나씩 늘어날 때마다 더해지는 ${code === "1-6-1" ? "수" : "동그라미 수"}도 일정하게 늘어납니다. 처음 $${a}$, 다음 $${a + step}$, 그다음 $${a + 2 * step + k}$입니다.`;
          const nth = (i: number) =>
            a + (i - 1) * step + (k * (i - 1) * (i - 2)) / 2;
          if (lower)
            return {
              parameters: { a, k, step },
              stem: `동그라미를 단계별로 늘어놓습니다. ${base} 넷째 단계의 동그라미는 몇 개입니까?`,
              answer: nth(4),
              distractors: [nth(3), nth(3) + step, nth(4) + k, nth(5)],
              solution: `처음 두 단계 사이에 $${step}$개, 다음에는 $${step + k}$개가 늘었습니다. 늘어나는 수가 $${k}$개씩 커지므로 넷째 단계에서는 $${step + 2 * k}$개를 더해 모두 $${nth(4)}$개입니다.`,
            };
          const target = nth(level) - intBetween(rng, 1, 5);
          if (high)
            return {
              parameters: { a, k, step, target },
              stem: `${code === "1-6-2" ? "동그라미를 단계별로 늘어놓습니다." : "수의 배열을 살펴봅니다."} ${base} 처음으로 $${target}$을 넘는 수가 나오는 것은 몇째 단계입니까?`,
              answer: level,
              distractors: [level - 2, level - 1, level + 1, level + 2],
              solution: `두 번의 증가량을 비교하면 $${step}$과 $${step + k}$이므로 다음 증가량부터도 $${k}$씩 커집니다. 계속 그만큼 더하면 $${level - 1}$단계 값은 $${nth(level - 1)}$로 기준 이하이고 $${level}$단계 값은 $${nth(level)}$로 기준을 넘습니다. 모든 단계에서 값이 커지므로 처음 넘는 단계는 $${level}$입니다.`,
            };
          return {
            parameters: { a, step, k, level },
            stem: `동그라미를 단계별로 늘어놓습니다. ${base} $${level}$째 단계에서 바로 앞 단계보다 늘어난 동그라미는 몇 개입니까?`,
            answer: step + (level - 2) * k,
            distractors: [
              step + (level - 3) * k,
              step + (level - 1) * k,
              step + level * k,
              nth(level),
            ],
            solution: `첫 번째 증가는 $${step}$개이며 그 뒤로 증가량은 $${k}$개씩 커집니다. 둘째 단계에 첫 번째 증가가 있으므로 $${level}$째 단계의 증가는 첫 증가보다 $${level - 2}$번 더 커져 $${step + (level - 2) * k}$개입니다.`,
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
        if (code === "1-6-4") {
          const left = a + (level - 1) * k;
          const right = step + level - 1;
          const next = (left + k) * (right + 1);
          return {
            parameters: { a, k, step, level },
            stem: high
              ? `계산식의 배열에서 첫째 곱셈의 두 수는 $${a}$와 $${step}$입니다. 식이 하나씩 뒤로 갈 때 왼쪽 수는 $${k}$씩, 오른쪽 수는 $1$씩 커집니다. 어떤 식 바로 다음 식의 곱이 $${next}$입니다. 그 어떤 식의 왼쪽 수는 얼마입니까?`
              : `계산식의 배열에서 첫째 곱셈의 두 수는 $${a}$와 $${step}$입니다. 둘째 곱셈의 두 수는 $${a + k}$와 $${step + 1}$, 셋째는 $${a + 2 * k}$와 $${step + 2}$입니다. 같은 규칙으로 이어질 때 오른쪽 수가 $${right}$인 곱셈식의 왼쪽 수는 얼마입니까?`,
            answer: left,
            distractors: [left - k, left + 1, left + k, left + 2 * k],
            solution: high
              ? `식마다 두 수가 모두 커져 곱도 커집니다. 차례로 큰 수를 넣으면 $${left + k}$와 $${right + 1}$을 곱할 때 $${next}$입니다. 구하는 식은 바로 앞 식이므로 왼쪽 수에서 $${k}$를 빼어 $${left}$입니다.`
              : `오른쪽 수가 $${step}$에서 $${right}$가 될 때까지 $${level - 1}$번 바뀝니다. 왼쪽 수는 바뀔 때마다 $${k}$씩 커지므로 $${a}+${(level - 1) * k}=${left}$입니다.`,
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
        if (code === "1-6-1" || code === "1-6-2") {
          const delta = c - 2 * b + a;
          let i = 3,
            n = c,
            diff = c - b;
          if (difficulty === "심화상") {
            while (n <= d) {
              diff += delta;
              n += diff;
              i++;
            }
            return i;
          }
          while (i < (d ?? 4)) {
            diff += delta;
            n += diff;
            i++;
          }
          return difficulty === "심화하" ? n : diff;
        }
        if (code === "1-6-5")
          return difficulty === "심화상"
            ? Math.abs(a + c * e - b - d * e)
            : b - d - a - c;
        if (code === "1-6-4") {
          if (difficulty === "심화중") {
            const last = values(stem).at(-1)!;
            return a + (last - b) * (c - a);
          }
          for (let left = a, right = b; left * right <= e; left += c, right++)
            if (left * right === e) return left - c;
          return NaN;
        }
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

export const E4_ARITHMETIC_MCQ = [estimate, ...patternFamilies];
