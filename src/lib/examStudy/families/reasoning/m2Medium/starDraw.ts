import type { ReasoningCase } from "../types";
import { fraction, mark, medium, numbers, read } from "./common";

const conditions = [
  [5, 7, 5, "별", 1, "동전", "크게"],
  [6, 8, 6, "별", 2, "동전", "작게"],
  [7, 8, 6, "별", 2, [1, 2], "크게"],
  [8, 7, 7, "별", 2, [3, 2], "작게"],
  [8, 6, 9, "빈 공", 1, "동전", "크게"],
  [9, 7, 10, "빈 공", 2, "동전", "작게"],
  [8, 7, 9, "빈 공", 2, [3, 2], "크게"],
  [7, 9, 11, "빈 공", 1, [1, 2], "작게"],
  [7, 9, 7, "차", 4, "동전", "크게"],
  [8, 5, 6, "차", 2, "동전", "작게"],
  [6, 7, 7, "차", 3, [2, 3], "크게"],
  [8, 7, 8, "차", 3, [3, 2], "작게"],
] as const;

const toss = "공정한 동전을 던져 앞면이면 가, 뒷면이면 나에서 뽑은 공을 남긴다";
const draw = "두 통에서 각각 모든 공이 같은 가능성으로 뽑히도록 한 개씩 뽑는다";
const independent =
  "가에서 뽑은 공, 나에서 뽑은 공, 남길 통을 정하는 세 결과는 서로 영향을 주지 않는다";

function make([
  a,
  b,
  stars,
  rule,
  k,
  selector,
  goal,
]: (typeof conditions)[number]): ReasoningCase {
  const [u, v] = selector === "동전" ? [1, 1] : selector;
  const choose =
    selector === "동전"
      ? toss
      : `가 $${u}$칸과 나 $${v}$칸으로 된 돌림판을 돌려 나온 통의 공을 남기며, 각 칸이 나올 가능성은 같다`;
  const bound =
    rule === "별"
      ? `두 통에 각각 별이 붙은 공이 $${k}$개 이상이어야 한다`
      : rule === "빈 공"
        ? `두 통에 각각 별이 없는 공이 $${k}$개 이상이어야 한다`
        : `두 통에서 별이 붙은 공의 개수 차는 $${k}$개 이하여야 한다`;
  const low =
    rule === "별"
      ? k
      : rule === "빈 공"
        ? stars - (b - k)
        : Math.ceil((stars - k) / 2);
  const high =
    rule === "별"
      ? stars - k
      : rule === "빈 공"
        ? a - k
        : Math.floor((stars + k) / 2);
  const constraint =
    rule === "별"
      ? `가에 붙이는 수는 적어도 $${k}$이고 나에도 $${k}$개 이상 필요하므로 많아도 $${stars}-${k}=${high}$이다.`
      : rule === "빈 공"
        ? `별을 붙일 수 있는 공은 가에서 최대 $${a}-${k}=${high}$개, 나에서 최대 $${b}-${k}=${b - k}$개이다. 따라서 가에는 적어도 $${stars}-(${b}-${k})=${low}$개를 붙여야 한다.`
        : `가에 $x$개를 붙이면 나에는 $${stars}-x$개를 붙인다. 가에서 나를 뺀 값과 나에서 가를 뺀 값이 모두 $${k}$ 이하여야 하므로 $2x-${stars}\\le ${k}$이고 $${stars}-2x\\le ${k}$이다. 따라서 $${stars - k}\\le 2x\\le ${stars + k}$이고 $x$는 자연수이므로 $${low}\\le x\\le ${high}$이다.`;
  const candidates = Array.from(
    { length: high - low + 1 },
    (_, i) => `$(${low + i},${stars - low - i})$`,
  );
  const outcomes = a * b * (u + v),
    left = u * b,
    right = v * a;
  const favorA = goal === "크게" ? left > right : left < right;
  const x = favorA ? high : low,
    y = stars - x;
  const good = x * left + y * right;
  const answer = `가 $${x}$개, 나 $${y}$개, 확률 $${fraction(good, outcomes)}$`;
  const check =
    rule === "별"
      ? `각각 $${x}$개와 $${y}$개로 두 통 모두 별이 $${k}$개 이상이다`
      : rule === "빈 공"
        ? `별이 없는 공이 가에 $${a}-${x}=${a - x}$개, 나에 $${b}-${y}=${b - y}$개 남아 모두 $${k}$개 이상이다`
        : `두 수의 차가 $${Math.max(x, y)}-${Math.min(x, y)}=${Math.abs(x - y)}$이므로 $${k}$ 이하이다`;
  const reduction = fraction(good, outcomes);
  const raw = `\\frac{${good}}{${outcomes}}`;
  const how = selector === "동전" ? "동전의 면" : "돌림판의 칸";
  return {
    parameters: { a, b, stars, rule, k, selector, goal },
    branch:
      rule === "별"
        ? "각 통에 최소 개수만큼 별을 붙이는 경우"
        : rule === "빈 공"
          ? "별이 없는 공을 남기는 경우"
          : "별 개수의 차를 제한하는 경우",
    content: `가 통에는 공이 $${a}$개, 나 통에는 공이 $${b}$개 있다. 별 스티커 $${stars}$개를 서로 다른 공에 한 개씩 모두 붙인다. ${bound}. ${draw}. ${choose}. ${independent}. 남긴 공에 별이 있을 확률을 가장 ${goal} 하려면 각 통에 별을 몇 개씩 붙여야 하는지와 그때의 확률을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `어느 통의 공을 남기느냐에 따라 같은 별 한 개의 효과가 다를 수 있다. 그래서 별을 옮길 때마다 별이 붙은 공을 남기는 경우의 수가 어떻게 변하는지 비교한다.`,
      constraint,
      `별의 합은 $${stars}$개이고 한 통에 붙인 별은 그 통의 공보다 많을 수 없다. 이를 모두 만족하는 짝을 가, 나 순으로 적으면 ${candidates.join(", ")}이다.`,
      `두 통의 공에 서로 다른 번호를 붙이고 두 통에서 뽑은 공과 ${how}을 함께 구별한다. ${how}은 $${u}+${v}=${u + v}$가지이고 세 결과가 서로 영향을 주지 않으므로 $${a}\\times ${b}\\times ${u + v}=${outcomes}$가지가 모두 같은 가능성으로 일어난다.`,
      `가의 특정한 공 한 개가 남으려면 그 공을 뽑고 나에서는 어느 공을 뽑아도 된다. 가를 고르는 ${how}은 $${u}$가지이므로 $${b}\\times ${u}=${left}$가지이다. 나의 특정한 공 한 개가 남는 경우는 마찬가지로 $${a}\\times ${v}=${right}$가지이다.`,
      `나의 별 한 개를 가의 별 없는 공으로 옮기면 $${left}$가지가 늘고 $${right}$가지가 줄어든다. 한 번에 한 공만 남으므로 겹치는 경우는 없다. 결국 ${left > right ? `$${left}-${right}=${left - right}$가지씩 늘어난다` : `$${right}-${left}=${right - left}$가지씩 줄어든다`}. 전체 경우의 수는 같으므로 확률을 가장 ${goal} 하려면 가에 가능한 한 ${x === high ? "많이" : "적게"} 붙여야 한다.`,
      `이때 $${x}+${y}=${stars}$이고 ${check}. 별이 있는 공을 남기는 경우는 $${x}\\times ${left}+${y}\\times ${right}=${x * left}+${y * right}=${good}$가지이므로 확률은 $${raw}${raw === reduction ? "" : `=${reduction}`}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 통의 조건과 합을 함께 적용해 가에 붙일 수 있는 범위를 $${low}$개부터 $${high}$개까지로 정했다.`,
        `가에 붙인 수를 정하면 나에 붙일 수가 합 $${stars}$에서 정해짐을 밝혔다.`,
        `가에 붙이는 수를 하나씩 늘리며 허용되는 짝 ${candidates.join(", ")}를 찾았다.`,
        rule === "빈 공"
          ? `통마다 남겨야 하는 빈 공 $${k}$개를 별을 붙여야 하는 공의 최소 개수로 잘못 읽었다.`
          : rule === "차"
            ? "가 쪽이 더 많은 경우만 확인했다."
            : "한 통의 최소 개수만 확인했다.",
      ),
      mark(
        `가능성이 같은 $${outcomes}$가지 중 가와 나의 별 한 개가 각각 $${left}$가지와 $${right}$가지에 해당하는 이유를 설명했다.`,
        `두 공과 ${how}을 함께 구별하여 전체 경우의 수를 구했다.`,
        `가 통에서 특정한 공이 남을 확률 $\\frac{${u}}{${u + v}}\\times\\frac{1}{${a}}$과 나 통에서의 $\\frac{${v}}{${u + v}}\\times\\frac{1}{${b}}$을 비교했다.`,
        `두 통의 공 $${a + b}$개가 모두 같은 가능성으로 남는다고 가정했다.`,
      ),
      mark(
        `별 한 개를 옮길 때마다 유리한 경우가 $${Math.abs(left - right)}$가지씩 달라지는 것을 이용해 배치를 정하고 확률을 구했다.`,
        `가능한 짝 하나에서 별이 붙은 공이 남는 경우의 수를 바르게 계산했다.`,
        `가능한 각 짝에서 별이 없는 공을 남길 확률을 구해 그 값이 가장 ${goal === "크게" ? "작은" : "큰"} 짝을 택하고 $1$에서 그 확률을 뺐다.`,
        "두 통 중 별이 붙은 공이 더 많은 쪽만 세어 다른 통이 선택되는 경우를 놓쳤다.",
      ),
    ],
  };
}

export const starDraw = medium({
  id: "reasoning-m2-star-draw",
  section: "확률의 뜻과 성질",
  title: "두 통에서 남길 공과 별 하나의 효과",
  insight:
    "두 통에서 한 개씩 뽑은 뒤 하나만 남기므로 공마다 남을 가능성이 다르다. 가능성이 같은 결과로 나누어 별 하나를 옮길 때의 변화를 따져야 한다.",
  cases: conditions.map(make),
  solve(content, figure) {
    const [[left, right], [stamps], [rule], , [pick], , [goal]] = read(
      content,
      figure,
      /가 통에는 공이 \$(\d{1,2})\$개, 나 통에는 공이 \$(\d{1,2})\$개 있다/,
      /별 스티커 \$(\d{1,2})\$개를 서로 다른 공에 한 개씩 모두 붙인다/,
      /(두 통에 각각 별이 (?:붙은|없는) 공이 \$\d{1,2}\$개 이상이어야 한다|두 통에서 별이 붙은 공의 개수 차는 \$\d{1,2}\$개 이하여야 한다)/,
      draw,
      /(공정한 동전을 던져 앞면이면 가, 뒷면이면 나에서 뽑은 공을 남긴다|가 \$\d{1,2}\$칸과 나 \$\d{1,2}\$칸으로 된 돌림판을 돌려 나온 통의 공을 남기며, 각 칸이 나올 가능성은 같다)/,
      independent,
      /남긴 공에 별이 있을 확률을 가장 (크게|작게) 하려면 각 통에 별을 몇 개씩 붙여야 하는지와 그때의 확률을 구하고 그 이유를 설명하시오/,
    );
    const a = Number(left),
      b = Number(right);
    const [limit] = numbers(rule);
    const [heads, tails] = pick.startsWith("공정") ? [1, 1] : numbers(pick);
    if (Math.max(a, b, heads, tails) > 20)
      throw Error("공과 칸의 수를 확인하세요.");
    // Label the balls. For each admissible allocation simulate all triples,
    // including draws where both balls have stars or neither does.
    const scores: { x: number; y: number; wins: number; all: number }[] = [];
    for (let x = 0; x <= a; x++) {
      const y = Number(stamps) - x;
      if (y < 0 || y > b) continue;
      if (
        rule.includes("차는")
          ? Math.abs(x - y) > limit
          : rule.includes("없는")
            ? a - x < limit || b - y < limit
            : x < limit || y < limit
      )
        continue;
      let wins = 0,
        all = 0;
      for (let i = 1; i <= a; i++)
        for (let j = 1; j <= b; j++)
          for (let z = 1; z <= heads + tails; z++) {
            all++;
            if (z <= heads ? i <= x : j <= y) wins++;
          }
      scores.push({ x, y, wins, all });
    }
    if (!scores.length) throw Error("별을 붙일 수 없습니다.");
    scores.sort((p, q) =>
      goal === "크게" ? q.wins - p.wins : p.wins - q.wins,
    );
    const best = scores[0];
    return scores
      .filter((s) => s.wins === best.wins)
      .map(
        (s) =>
          `가 $${s.x}$개, 나 $${s.y}$개, 확률 $${fraction(s.wins, s.all)}$`,
      )
      .join(" 또는 ");
  },
});
