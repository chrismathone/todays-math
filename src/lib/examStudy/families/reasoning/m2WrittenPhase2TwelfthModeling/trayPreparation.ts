import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { rates } from "../m2Systems/common";

function prompt(
  a: number,
  first: number,
  b: number,
  second: number,
  cap: number,
  budget: number,
) {
  return `작업대에서 부품 받침을 한 개씩 준비한 뒤 그 받침에 놓인 부품을 한 개씩 연마한다. 받침 하나의 준비 시간은 항상 같고, 부품 하나의 연마 시간도 항상 같다. 준비와 연마를 동시에 할 수 없으며 다른 데 걸리는 시간은 없다. 받침 한 개에 부품 $${a}$개를 놓고 작업을 마치기까지 $${first}$분 걸렸다. 다른 날에는 받침 두 개에 부품을 나누어 놓고 모두 $${b}$개를 작업하는 데 $${second}$분 걸렸다. 이제 한 받침에 부품을 $${cap}$개까지 놓을 수 있고, 비어 있는 받침은 준비하지 않는다. 시간이 $${budget}$분일 때 연마를 끝낼 수 있는 부품의 최대 개수와 그때 필요한 받침의 최소 개수를 구하시오.`;
}

const result = (parts: number, trays: number) =>
  `최대 $${parts}$개를 연마할 수 있고, 그때 받침은 최소 $${trays}$개 필요하다.`;

function make(
  a: number,
  b: number,
  setup: number,
  unit: number,
  cap: number,
  budget: number,
) {
  const first = setup + a * unit;
  const second = 2 * setup + b * unit;
  const time = (n: number) => setup * Math.ceil(n / cap) + n * unit;
  const parts = only(
    range(1, budget).filter((n) => time(n + 1) > budget && time(n) <= budget),
  );
  const trays = Math.ceil(parts / cap);
  const next = Math.ceil((parts + 1) / cap);
  const answer = result(parts, trays);
  return {
    parameters: { a, first, b, second, cap, budget },
    branch:
      next > trays
        ? "다음 부품에는 새 받침이 필요함"
        : "다음 부품에도 같은 받침을 씀",
    content: prompt(a, first, b, second, cap, budget),
    ...response(
      answer,
      "두 작업 기록을 비교하려면 받침을 준비한 횟수와 실제로 연마한 부품 수를 구분한다.",
      mark(
        `받침 하나의 준비 시간과 부품 하나의 연마 시간을 각각 $x$분과 $y$분이라 한다. 첫 작업에서는 받침을 한 번, 다른 날에는 두 번 준비했다. 두 기록은 $x+${a}y=${first}$, $2x+${b}y=${second}$이다.`,
        "받침 수와 부품 수를 구분해 한 기록의 식을 세웠다.",
        "연마 시간에 따라 두 기록의 준비 시간을 각각 표현해도 된다.",
        "전체 작업 시간을 부품 수로만 나누었다.",
      ),
      mark(
        `첫 식을 두 배 하여 둘째 식에서 빼면 $(${b}-2\\times${a})y=${second}-2\\times${first}$, 곧 $${b - 2 * a}y=${second - 2 * first}$이다. 따라서 $y=${unit}$, $x=${setup}$이다. 연마할 때는 분당 $\\frac{1}{${unit}}$개의 비율로 작업한다. 두 시간은 모두 양수이고 $${setup}+${a}\\times${unit}=${first}$, $2\\times${setup}+${b}\\times${unit}=${second}$이므로 두 기록에 맞는다.`,
        "준비 시간을 소거하여 부품 하나의 연마 시간을 구했다.",
        "첫 기록으로 준비 시간을 나타내고 둘째 식에 대입해도 된다.",
        "첫 기록을 두 배 한 뒤에도 받침의 준비 시간을 한 번만 계산했다.",
      ),
      "정해진 부품 수에 필요한 받침을 가장 적게 쓰면 그 부품 수를 끝내는 시간도 가장 짧다.",
      mark(
        `$${parts}$개를 담으려면 받침이 적어도 $${trays}$개 필요하다. 앞 받침부터 가득 채우면 마지막 받침에 $${parts - (trays - 1) * cap}$개를 놓을 수 있어 $${trays}$개면 충분하다. 이때 최소 시간은 $${trays}\\times${setup}+${parts}\\times${unit}=${time(parts)}$분이어서 $${budget}$분 안에 끝난다. 부품을 한 개 더 늘리면 받침이 적어도 $${next}$개 필요하고 최소 시간은 $${next}\\times${setup}+${parts + 1}\\times${unit}=${time(parts + 1)}$분으로 제한 시간을 넘는다. 부품이 늘어날수록 필요한 받침 수는 줄지 않고 연마 시간은 늘어나므로 더 많은 부품도 끝낼 수 없다. ${answer}`,
        "부품 수에 맞춰 필요한 받침 수를 구하고 한 경우의 시간을 계산했다.",
        "받침 개수마다 부품을 가득 놓을 때와 마지막 받침을 일부만 채울 때의 시간으로 비교해도 된다.",
        "가득 찬 받침에 다음 부품을 계속 놓을 수 있다고 보았다.",
      ),
    ),
  };
}

export const trayPreparation = written({
  id: "reasoning-m2-lower-tray-preparation",
  grade: "중2",
  section: rates,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "받침 준비 시간과 연마할 수 있는 최대 개수",
  insight:
    "받침과 부품은 작업 시간에 서로 다른 횟수로 기여한다. 준비 시간을 분리하고, 받침 용량 때문에 다음 부품의 최소 시간이 얼마나 늘어나는지 확인한다.",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(4, 11, 5, 2, 6, 36),
    make(5, 13, 7, 3, 7, 51),
    make(3, 9, 4, 3, 5, 38),
    make(4, 10, 6, 4, 6, 67),
    make(6, 15, 8, 2, 8, 58),
    make(5, 12, 5, 4, 7, 64),
    make(6, 14, 9, 3, 9, 78),
    make(7, 16, 6, 2, 10, 71),
  ],
  inspect(content) {
    const [a, first, b, second, cap, budget] = readGivens(content, prompt);
    requireCondition(
      a > 0 &&
        b > 1 &&
        a <= cap &&
        b <= 2 * cap &&
        b !== 2 * a &&
        first <= 100 &&
        budget <= 100 &&
        budget > 0,
    );
    const [setup, unit] = only(
      range(1, first).flatMap((x) =>
        range(1, first)
          .filter((y) => x + a * y === first && 2 * x + b * y === second)
          .map((y) => [x, y]),
      ),
    );
    const feasible = range(1, Math.floor(budget / setup))
      .map((trays) => ({
        trays,
        parts: Math.min(
          trays * cap,
          Math.floor((budget - trays * setup) / unit),
        ),
      }))
      .filter(({ trays, parts }) => parts >= trays);
    const parts = Math.max(...feasible.map((run) => run.parts));
    const trays = Math.min(
      ...feasible.filter((run) => run.parts === parts).map((run) => run.trays),
    );
    const next = Math.ceil((parts + 1) / cap);
    requireCondition(parts > 0 && Number.isFinite(trays));
    return proof(
      result(parts, trays),
      `$x+${a}y=${first}$`,
      `$y=${unit}$`,
      `$${next}\\times${setup}+${parts + 1}\\times${unit}=${next * setup + (parts + 1) * unit}$`,
    );
  },
});
