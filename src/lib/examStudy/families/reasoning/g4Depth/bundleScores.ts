import type { ReasoningCase, ReasoningFamily } from "../types";
import { multiplication, nonempty, read, times } from "./shared";

type Goal = "gap" | "low" | "high" | "A" | "B";
type Game = readonly [
  packs: number,
  singles: number,
  scoreA: number,
  scoreB: number,
  headStart: number,
  goal: Goal,
  onlyDifference?: boolean,
];
const games: readonly Game[] = [
  [4, 3, 174, 261, 0, "gap"],
  [7, 2, 267, 168, 870, "gap"],
  [5, 7, 129, 232, -826, "gap"],
  [4, 7, 292, 187, 0, "low"],
  [6, 7, 215, 342, 1319, "low"],
  [6, 6, 105, 216, -1187, "low"],
  [4, 2, 142, 215, 0, "high"],
  [7, 3, 326, 122, 822, "high"],
  [7, 2, 115, 345, -749, "high"],
  [6, 2, 281, 179, 0, "A"],
  [3, 7, 177, 248, 1332, "A"],
  [7, 4, 306, 241, -1273, "A"],
  [6, 2, 109, 332, 0, "B"],
  [5, 4, 267, 184, 1191, "B"],
  [5, 7, 139, 236, -1112, "B"],
  [6, 6, 253, 195, 326, "gap", true],
  [5, 4, 225, 130, 1270, "low", true],
  [4, 7, 135, 274, 1430, "high", true],
];

const goalText: Record<Goal, string> = {
  gap: "두 모둠의 점수 차를 가장 작게",
  low: "두 모둠 중 낮은 점수를 가장 높게",
  high: "두 모둠 중 높은 점수를 가장 낮게",
  A: "가 모둠이 앞서면서 점수 차를 가장 작게",
  B: "나 모둠이 앞서면서 점수 차를 가장 작게",
};

function make([
  packs,
  singles,
  scoreA,
  scoreB,
  headStart,
  goal,
  onlyDifference = false,
]: Game): ReasoningCase {
  const bonusA = Math.max(0, headStart),
    bonusB = Math.max(0, -headStart);
  const total = packs * 10 + singles;
  const startA = bonusA + singles * scoreA,
    startB = bonusB + packs * 10 * scoreB;
  const initialGap = startB - startA,
    step = 10 * scoreA + 10 * scoreB;
  const t = Math.floor(initialGap / step);
  const left = t * 10 + singles;
  const right = (t + 1) * 10;
  const detail = (a: number) => {
    const b = total - a,
      A = a * scoreA + bonusA,
      B = b * scoreB + bonusB;
    const trial = `$(${a}, ${b})$`;
    const parts = (score: number, count: number, bonus: number) => {
      const u = count % 10,
        ten = count - u;
      const products = u
        ? `${times(score, ten)}, ${times(score, u)}이므로 $${score * ten}+${score * u}=${score * count}$`
        : times(score, ten);
      return bonus
        ? `${products}이고 처음 점수를 합하면 $${score * count}+${bonus}=${score * count + bonus}$`
        : products;
    };
    const low = Math.min(A, B),
      high = Math.max(A, B),
      diff = high - low;
    const check = `${trial}에서 가 모둠은 ${parts(scoreA, a, bonusA)}점이다. 나 모둠은 ${parts(scoreB, b, bonusB)}점이다. ${A > B ? "가" : "나"} 모둠이 $${high}-${low}=${diff}$점 앞선다.`;
    return { A, B, trial, check, low, high, diff };
  };
  const before = detail(left),
    after = detail(right);
  if (before.A >= before.B || after.A <= after.B || t < 1 || t + 1 >= packs)
    throw new Error("묶음 사이에서 앞선 쪽이 바뀌지 않습니다.");
  const both = [before, after];
  const criterion = goal === "high" ? "high" : goal === "low" ? "low" : "diff";
  const x = before[criterion],
    y = after[criterion];
  const optimum = goal === "low" ? Math.max(x, y) : Math.min(x, y);
  const winners =
    goal === "A"
      ? [after]
      : goal === "B"
        ? [before]
        : both.filter((row) => row[criterion] === optimum);
  const answer = winners.map((row) => row.trial).join(", ");
  const meaning =
    goal === "low"
      ? "낮은 쪽의 점수"
      : goal === "high"
        ? "높은 쪽의 점수"
        : "점수 차";
  const compare =
    goal === "A" || goal === "B"
      ? `두 경우 가운데 ${goal === "A" ? "가" : "나"} 모둠이 앞서는 것은 ${answer}뿐이고 그때 점수 차는 ${winners[0].diff}점이다.`
      : `두 경우의 ${meaning}는 차례로 ${x}점, ${y}점이다. ${x === y ? "두 경우가 똑같이 조건에 가장 잘 맞는다." : `이 중 더 ${goal === "low" ? "큰" : "작은"} 값은 ${optimum}점이다.`}`;
  return {
    parameters: {
      packs,
      singles,
      scoreA,
      scoreB,
      headStart,
      goal,
      onlyDifference,
    },
    branch:
      goal === "A" || goal === "B"
        ? "required-leader"
        : x === y
          ? "tie"
          : goal === "gap"
            ? "closest"
            : "compare-extremes",
    content: `10장씩 묶은 표 ${packs}묶음과 낱장 ${singles}장을 가, 나 두 모둠에 남김없이 나눕니다. 묶음은 풀 수 없습니다. 표 한 장마다 가 모둠은 ${scoreA}점, 나 모둠은 ${scoreB}점을 얻습니다. ${onlyDifference ? `처음에는 가 모둠의 점수가 나 모둠보다 ${headStart}점 높다는 것만 압니다.` : headStart ? `처음에 ${headStart > 0 ? "가" : "나"} 모둠만 ${Math.abs(headStart)}점이 있습니다.` : "처음에는 두 모둠 모두 점수가 없습니다."} ${goalText[goal]} 하려면 몇 장씩 주어야 합니까? (가 모둠의 장수, 나 모둠의 장수)로 가능한 답을 모두 쓰고 까닭을 설명하세요.`,
    answer,
    steps: [
      ...(onlyDifference
        ? [
            `두 모둠이 처음부터 공통으로 가진 점수를 똑같이 빼도 두 점수의 차는 그대로이다. 낮은 쪽과 높은 쪽의 점수도 매번 똑같이 줄어 배분끼리 비교한 결과는 같다. 따라서 나 모둠은 0점, 가 모둠은 ${headStart}점으로 놓아도 된다.`,
          ]
        : []),
      `가 모둠이 표를 더 받으면 가 모둠의 점수는 올라가고 나 모둠의 점수는 내려간다. 따라서 어느 쪽이 앞서는지가 바뀌기 바로 전과 후를 찾는다.`,
      `먼저 가 모둠이 낱장을 모두 받고 나 모둠이 묶음을 모두 받으면 가 모둠은 ${times(scoreA, singles)}${bonusA ? `에 처음 점수를 더해 $${scoreA * singles}+${bonusA}=${startA}$` : ""}점이다. 나 모둠은 ${times(scoreB, packs * 10)}${bonusB ? `에 처음 점수를 더해 $${scoreB * packs * 10}+${bonusB}=${startB}$` : ""}점으로 $${startB}-${startA}=${initialGap}$점 앞선다.`,
      `나 모둠의 한 묶음을 가 모둠으로 옮길 때 가 모둠은 ${times(scoreA, 10)}점 늘고 나 모둠은 ${times(scoreB, 10)}점 줄어든다. 그러므로 나 모둠이 앞선 점수는 한 묶음마다 $${scoreA * 10}+${scoreB * 10}=${step}$점씩 줄어든다.`,
      `${t}묶음이면 ${times(step, t)}으로 처음 차보다 작고 ${t + 1}묶음이면 ${times(step, t + 1)}으로 처음 차보다 크다. 따라서 가 모둠이 ${t}묶음과 낱장 전부를 받는 경우까지는 나 모둠이 앞선다.`,
      `그때 가 모둠은 $${10 * t}+${singles}=${left}$장, 나 모둠은 $${packs}-${t}=${packs - t}$묶음으로 ${total - left}장이다. 가 모둠이 이보다 많이 받으려면 적어도 ${t + 1}묶음인 ${right}장을 받아야 한다. 이때 나 모둠에는 ${packs - t - 1}묶음과 낱장 ${singles}장, 곧 $${total - right - singles}+${singles}=${total - right}$장이 남는다.`,
      before.check,
      after.check,
      `가 모둠이 ${left}장보다 적게 받으면 더 낮은 가 모둠의 점수는 더 내려가고 더 높은 나 모둠의 점수는 더 올라간다. ${right}장보다 많이 받으면 반대로 더 높은 가 모둠의 점수는 더 올라가고 더 낮은 나 모둠의 점수는 더 내려간다. 두 경우 모두 점수 차가 더 벌어진다.`,
      compare,
      `두 경우 모두 표 ${packs}묶음과 낱장 ${singles}장을 다 쓰고 중간 장수는 만들 수 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `묶음 하나를 옮기면 점수 차가 좁혀지는 양 ${step}을 구하고 처음 차 ${initialGap}과 비교해 ${t}묶음까지 나 모둠이 앞섬을 보인다.`,
        partial: `한 묶음에 해당하는 점수 ${scoreA * 10}과 ${scoreB * 10}을 구한다.`,
        alternative: `가 모둠이 낱장 ${singles}장을 다 가진 채 묶음을 하나씩 더 받을 때 두 점수를 각각 구해 앞서는 쪽이 바뀌는 곳을 찾는다.`,
        error: `가 모둠이 얻는 점수 ${scoreA * 10}만큼만 차이가 줄고 나 모둠의 점수는 그대로라고 본다.`,
      },
      {
        full: `${before.trial}, ${after.trial}의 두 점수를 각각 구하고 그 사이의 장수는 묶음을 풀어야만 가능함을 설명한다.`,
        partial: `${before.trial}에서 ${before.A}점과 ${before.B}점을 구한다.`,
        alternative: `나 모둠이 받는 묶음 수를 기준으로 거꾸로 조사해 나 모둠이 ${total - right}장 다음에 받을 수 있는 최소 장수가 ${total - left}장임을 보인다.`,
        error: `가 모둠에 ${left + 1}장을 주는 경우도 허용하여 한 묶음을 풀어 버린다.`,
      },
      {
        full: `두 모둠의 점수 변화를 근거로 다른 배분을 제외하고 ${goalText[goal]} 하는 배분 ${answer}을 빠짐없이 고른다.`,
        partial: `${before.trial}과 ${after.trial}을 비교하지만 다른 배분을 제외하는 이유를 쓰지 않는다.`,
        alternative: `묶음을 0부터 ${packs}까지, 낱장을 0부터 ${singles}까지 나누는 모든 경우를 표로 만들어 주어진 기준을 비교한다.`,
        error:
          goal === "A" || goal === "B"
            ? `${goal === "A" ? "가" : "나"} 모둠이 앞서야 한다는 조건을 빼고 두 점수의 차만 비교한다.`
            : x === y
              ? `두 경우의 ${meaning}가 ${x}점으로 같은데 한 가지 배분만 답으로 쓴다.`
              : goal === "gap"
                ? `두 모둠의 점수 대신 받은 표의 장수 차가 작은 쪽을 고른다.`
                : `${meaning}를 비교해야 할 때 점수 차 ${before.diff}과 ${after.diff}만 비교한다.`,
      },
    ],
  };
}

export const bundleScores: ReasoningFamily = {
  id: "reasoning-g4-bundle-scores",
  grade: "초4",
  section: multiplication,
  title: "십 장 묶음을 풀지 않는 점수 배분",
  difficulty: "심화상",
  insight:
    "묶음과 낱장이 두 부분 곱에 따로 기여한다. 묶음 사이에 만들 수 없는 장수가 있으므로 앞서는 쪽이 바뀌는 양쪽 끝을 찾아 주어진 기준으로 비교한다.",
  cases: games.map(make),
  solve(content, figure) {
    const [packs, singles, rateA, rateB, leader, given, difference, condition] =
      read(
        content,
        figure,
        /^\$10\$장씩 묶은 표 \$([1-9])\$묶음과 낱장 \$([1-9])\$장을 가, 나 두 모둠에 남김없이 나눕니다\. 묶음은 풀 수 없습니다\. 표 한 장마다 가 모둠은 \$([1-9]\d\d)\$점, 나 모둠은 \$([1-9]\d\d)\$점을 얻습니다\. (?:처음에 (가|나) 모둠만 \$([1-9]\d{0,3})\$점이 있습니다|처음에는 가 모둠의 점수가 나 모둠보다 \$([1-9]\d{0,3})\$점 높다는 것만 압니다|처음에는 두 모둠 모두 점수가 없습니다)\. (두 모둠의 점수 차를 가장 작게|두 모둠 중 낮은 점수를 가장 높게|두 모둠 중 높은 점수를 가장 낮게|가 모둠이 앞서면서 점수 차를 가장 작게|나 모둠이 앞서면서 점수 차를 가장 작게) 하려면 몇 장씩 주어야 합니까\? \(가 모둠의 장수, 나 모둠의 장수\)로 가능한 답을 모두 쓰고 까닭을 설명하세요\.$/,
      );
    // Score every legal physical allocation. Do not assume an optimum at a
    // bundle boundary, or a unique winner, even for newly supplied givens.
    let record = Infinity;
    const answers: string[] = [];
    for (let groups = 0; groups <= Number(packs); groups++)
      for (let loose = 0; loose <= Number(singles); loose++) {
        const a = 10 * groups + loose,
          b = 10 * (Number(packs) - groups) + Number(singles) - loose;
        const pointsA =
          Number(rateA) * a +
          (leader === "가" ? Number(given) : Number(difference ?? 0));
        const pointsB =
          Number(rateB) * b + (leader === "나" ? Number(given) : 0);
        if (
          (condition.startsWith("가 ") && pointsA <= pointsB) ||
          (condition.startsWith("나 ") && pointsA >= pointsB)
        )
          continue;
        const value = condition.includes("낮은 점수")
          ? -Math.min(pointsA, pointsB)
          : condition.includes("높은 점수")
            ? Math.max(pointsA, pointsB)
            : Math.abs(pointsA - pointsB);
        if (value < record) {
          answers.length = 0;
          record = value;
        }
        if (value === record) answers.push(`$(${a}, ${b})$`);
      }
    return nonempty(answers).join(", ");
  },
};
