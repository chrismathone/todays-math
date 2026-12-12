import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction } from "../middle/shared";
import { readText } from "./printed";

// Start, gain, loss, goal, time limit, student's proposed counting rule.
const problems = [
  [1, 2, 1, 4, 4, "기록"],
  [3, 2, 1, 5, 6, "끝점수"],
  [6, 2, 3, 7, 6, "기록"],
  [2, 3, 1, 5, 5, "끝점수"],
  [1, 3, 1, 6, 5, "기록"],
  [1, 1, 2, 4, 6, "끝점수"],
  [2, 2, 1, 5, 5, "기록"],
  [1, 4, 1, 7, 6, "끝점수"],
  [2, 1, 2, 4, 5, "기록"],
  [1, 1, 1, 4, 6, "끝점수"],
  [3, 4, 1, 7, 6, "기록"],
  [2, 4, 1, 6, 6, "끝점수"],
  [1, 2, 3, 6, 5, "기록"],
  [1, 3, 2, 8, 5, "끝점수"],
  [2, 3, 2, 8, 5, "기록"],
  [2, 2, 1, 5, 6, "끝점수"],
] as const;

const recordClaim =
  "실제로 던진 순서만 적고 서로 다른 기록을 하나씩 세자. 통과한 기록 수를 전체 기록 수로 나누면 돼.";
const scoreClaim =
  "중간에 멈추지 않고 정해진 횟수만큼 다 던졌을 때, 마지막 점수가 통과 기준 이상일 확률을 구하면 돼.";

const ratio = (a: number, b: number) => `\\frac{${a}}{${b}}`;
function simplify(a: number, b: number) {
  const value = fraction(a, b),
    raw = ratio(a, b);
  return value === raw ? raw : `${raw}=${value}`;
}
function turnName(turn: number) {
  return ["첫", "두", "세", "네", "다섯", "여섯"][turn - 1] + " 번째";
}
function total(counts: number[]) {
  return counts.reduce((a, b) => a + b, 0);
}

function make([
  start,
  gain,
  loss,
  goal,
  limit,
  rule,
]: (typeof problems)[number]): ReasoningCase {
  const records = rule === "기록";
  const content = `$${start}$점에서 시작해 동전을 최대 $${limit}$번 던져. 앞서 무엇이 나왔든 매번 앞면과 뒷면이 나올 가능성은 같아. 앞면이면 $${gain}$점을 얻고 뒷면이면 $${loss}$점을 잃어.\n\n점수가 $${goal}$점 이상이면 통과, $0$점 이하면 탈락이야. 어느 쪽이든 그 즉시 게임이 끝나. 마지막까지 통과하지 못해도 탈락이야.\n\n수아는 통과할 확률을 이렇게 구하자고 했어. “${records ? recordClaim : scoreClaim}”\n\n수아의 방법으로 구한 값과 실제 통과 확률을 각각 구하고, 두 값이 같은지 다른지 그 이유를 설명해 봐.`;
  const steps = [
    `점수가 $${goal}$점 이상이나 $0$점 이하가 됐다면 그 순간에 결과가 정해진다. 그래서 아직 끝나지 않은 기록만 다음 차례로 넘긴다. 점수가 같아져도 앞면과 뒷면이 나온 순서가 다르면 따로 센다.`,
  ];
  // Advance only the still-playing records. Preserve multiplicities when
  // histories coalesce, and keep an independent tally for each stopping time.
  let alive = new Map<number, number>([[start, 1]]);
  const wins: number[] = [],
    stops: number[] = [];
  for (let turn = 1; turn <= limit; turn++) {
    const next = new Map<number, number>();
    const work: string[] = [];
    let passed = 0,
      finished = 0;
    for (const [score, count] of alive) {
      const outcomes = [gain, -loss].map((change, i) => {
        const result = score + change;
        const win = result >= goal;
        const stop = win || result <= 0 || turn === limit;
        if (win) passed += count;
        if (stop) finished += count;
        else next.set(result, (next.get(result) ?? 0) + count);
        const status = win
          ? "통과"
          : result <= 0
            ? "탈락"
            : stop
              ? "마지막에도 통과 기준에 못 미쳐 탈락"
              : "계속";
        return `${i === 0 ? "앞면" : "뒷면"}이면 $${score}${change > 0 ? "+" : ""}${change}=${result}$점이 되어 ${status}${i === 0 ? "하고" : "한다."}`;
      });
      const before =
        turn === 1
          ? `시작 점수는 $${score}$점이다.`
          : `$${score}$점인 기록이 $${count}$개 있다.`;
      work.push(
        `${before} ${count > 1 ? "각 기록에 대해 " : ""}${outcomes.join(", ")}`,
      );
    }
    const when = turn === 1 ? "" : `동전을 ${turnName(turn)}로 던지기 전에는 `;
    steps.push(
      `${when}${work.join(" ")} 이 차례에 통과한 기록은 $${passed}$개, 탈락한 기록은 $${finished - passed}$개, 이어지는 기록은 $${total([...next.values()])}$개다.`,
    );
    wins.push(passed);
    stops.push(finished);
    alive = next;
  }
  const all = 2 ** limit;
  const expanded = wins.map((n, i) => n * 2 ** (limit - 1 - i));
  const trueCount = total(expanded);
  const first = stops.findIndex((n) => n > 0) + 1;
  const firstWin = wins.findIndex((n) => n > 0) + 1;
  const firstLoss = Math.ceil(start / loss);
  const continuations = 2 ** (limit - first);
  const winTurns = wins.flatMap((count, i) => (count ? [i + 1] : []));
  steps.push(
    `일찍 끝난 게임도 동전을 더 던져 모두 $${limit}$번의 결과를 적었다고 생각한다. 덧붙인 결과로 이미 정해진 통과나 탈락을 바꾸지는 않는다. 이제 길이가 같은 $2^{${limit}}=${all}$가지 순서가 모두 같은 가능성으로 나온다.`,
    `${turnName(first)}에 끝난 기록 하나는 뒤에 $${limit}-${first}=${limit - first}$번을 자유롭게 붙여 $2^{${limit - first}}=${continuations}$가지가 된다. 같은 방식으로 통과한 기록을 늘리면 다음과 같다. ${winTurns.map((t) => (t === limit ? `마지막에 통과한 $${wins[t - 1]}$가지는 그대로 센다.` : `${turnName(t)}에 통과하면 $${wins[t - 1]}\\times 2^{${limit - t}}=${expanded[t - 1]}$가지다.`)).join(" ")}`,
    `어떤 순서든 처음 멈추는 순간은 하나뿐이므로 중복이나 누락이 없다. 통과하는 순서는 $${expanded.filter(Boolean).join("+")}=${trueCount}$가지이고 실제 통과 확률은 $${simplify(trueCount, all)}$이다.`,
  );
  let studentCount: number,
    denominator: number,
    reason: string,
    detail: string,
    alternative: string,
    trap: string;
  if (records) {
    studentCount = total(wins);
    denominator = total(stops);
    detail = `수아가 세는 기록은 실제로 끝난 차례별로 $${stops.join("+")}=${denominator}$개다. 그중 통과한 기록은 $${wins.join("+")}=${studentCount}$개이므로 수아의 값은 $${simplify(studentCount, denominator)}$이다.`;
    reason = `수아는 ${turnName(first)}에 끝난 기록과 ${turnName(limit)}에 끝난 기록을 똑같이 하나씩 셌다. 앞의 기록은 길이를 맞추면 $${continuations}$가지이고 뒤의 기록은 한 가지뿐이므로 실제로 나올 가능성이 다르다.`;
    alternative = `순서가 갈라지는 그림에서 끝점 $${denominator}$개 중 통과한 끝점 $${studentCount}$개를 세고, 끝점까지 거친 횟수에 따라 확률이 달라짐을 설명했다.`;
    trap = `길이가 다른 기록 $${denominator}$개에 모두 똑같이 $${ratio(1, denominator)}$의 확률을 주었다.`;
    steps.push(detail, reason);
  } else {
    // The student's unrestricted game can be counted by number of heads.
    let counts = [1];
    const rows: string[] = [];
    for (let i = 1; i <= limit; i++) {
      counts = Array.from(
        { length: i + 1 },
        (_, j) => (counts[j] ?? 0) + (counts[j - 1] ?? 0),
      );
      rows.push(`$${i}$번은 $(${counts.join(",")})$`);
    }
    const required = Math.ceil((goal + loss * limit - start) / (gain + loss));
    const satisfying = counts.slice(required);
    studentCount = total(satisfying);
    denominator = all;
    const constant = start - limit * loss;
    const finalScore = `${gain + loss}k${constant >= 0 ? "+" : ""}${constant}`;
    steps.push(
      `수아처럼 끝까지 던져 앞면이 $k$번 나오면 뒷면은 $${limit}-k$번이다. 마지막 점수는 $${start}+${gain === 1 ? "" : gain}k-${loss === 1 ? "" : loss}(${limit}-k)=${finalScore}$이다. $${finalScore}\\ge ${goal}$에서 $${gain + loss}k\\ge ${goal - constant}$이므로 앞면이 적어도 $${required}$번 필요하다.`,
      `앞면이 나온 횟수가 $0$번인 순서부터 차례로 그 수를 센다. 앞면이 $k$번인 순서는 지금까지 앞면이 $k$번인 순서에 뒷면을 붙이거나, $k-1$번인 순서에 앞면을 붙여 만든다. 그래서 양 끝은 한 가지씩이고 그 사이는 앞줄의 이웃한 두 수를 더한다. ${rows.join(", ")}이다.`,
    );
    detail = `따라서 앞면이 $${required}$번 이상인 경우는 $${satisfying.join("+")}=${studentCount}$가지여서 수아의 값은 $${simplify(studentCount, denominator)}$이다.`;
    const high = start + firstWin * gain,
      low = start - firstLoss * loss;
    reason = `${firstWin === 1 ? "첫 결과가 앞면이면" : `처음부터 앞면이 $${firstWin}$번 연달아 나오면`} $${high}$점으로 이미 통과다. 남은 결과를 모두 뒷면으로 붙이면 마지막은 $${high}-${loss}\\times ${limit - firstWin}=${high - loss * (limit - firstWin)}$점이어서 수아는 이를 놓친다. 반대로 ${firstLoss === 1 ? "첫 결과가 뒷면이면" : `처음부터 뒷면이 $${firstLoss}$번 연달아 나오면`} $${low}$점으로 탈락인데, 뒤가 모두 앞면이면 마지막은 $${low}+${gain}\\times ${limit - firstLoss}=${low + gain * (limit - firstLoss)}$점이어서 수아는 통과로 센다.`;
    alternative = `끝까지 던진 $${all}$가지 순서를 마지막 점수로 나눠 $${studentCount}$가지를 세고 중간에 끝났어야 하는 순서를 구별했다.`;
    trap = `처음 $${firstWin}$번이 앞면이면 이미 통과인데 남은 결과로 이를 탈락으로 바꾸었다.`;
    steps.push(detail, reason);
  }
  const answer = `수아의 값 $${fraction(studentCount, denominator)}$, 실제 확률 $${fraction(trueCount, all)}$`;
  const left = studentCount * all,
    right = trueCount * denominator;
  if (left === right) throw new Error("잘못된 계산이 우연히 맞는 경우입니다.");
  const comparison =
    denominator === all
      ? `약분하기 전 분모가 모두 $${all}$일 때 두 분자는 각각 $${studentCount}$, $${trueCount}$이다.`
      : `약분 전의 두 분수를 공통분모 $${denominator}\\times ${all}=${denominator * all}$에 맞추면 분자는 차례로 $${studentCount}\\times ${all}=${left}$, $${trueCount}\\times ${denominator}=${right}$이다.`;
  steps.push(
    `${comparison} 따라서 ${answer}이다. 수아의 값이 실제보다 더 ${left > right ? "크다" : "작다"}.`,
  );
  return {
    parameters: {
      start,
      limit,
      gain,
      loss,
      goal,
      rule: records ? recordClaim : scoreClaim,
    },
    branch: records ? "stopped-records" : "last-score",
    content,
    answer,
    steps,
    methods: [
      {
        full: `$${goal}$점 이상과 $0$점 이하에서 바로 멈추고, ${turnName(limit)}까지 차례별로 새로 통과하는 기록 수가 $(${wins.join(",")})$임을 보였다.`,
        partial: `앞면만 나와서 ${turnName(firstWin)}에 통과하는 기록을 찾았다.`,
        alternative: `각 차례에 도달한 점수와 그 점수에 이르는 기록 수를 표로 만들고 이미 끝난 기록을 빼며 통과 기록 $${total(wins)}$개를 얻었다.`,
        error: `뒷면만 나와서 ${turnName(firstLoss)}에 이미 탈락한 기록을 다음 차례로 넘겼다.`,
      },
      {
        full: `기록을 $${limit}$번까지 늘리고 처음 통과한 차례별로 $${expanded.filter(Boolean).join("+")}=${trueCount}$가지를 중복 없이 센 이유를 보였다.`,
        partial: `${turnName(first)}에 멈춘 기록 한 개에 $${continuations}$가지 뒷부분을 붙일 수 있음을 보였다.`,
        alternative: `한 차례마다 확률을 반씩 나누어 통과한 가지에서 멈추고 그 확률들을 합하여 실제 확률이 $${fraction(trueCount, all)}$임을 보였다.`,
        error: `${turnName(first)}에 끝난 기록을 ${turnName(limit)}에 끝난 기록과 같은 비중으로 셌다.`,
      },
      {
        full: `${detail} ${reason}`,
        partial: records
          ? `게임이 끝날 때까지의 서로 다른 기록이 $${denominator}$개임을 구했다.`
          : `수아의 방법에서 $${limit}$번 던진 뒤의 점수를 앞면 횟수로 나타냈다.`,
        alternative,
        error: trap,
      },
      {
        full: `${comparison} 수아의 값이 더 ${left > right ? "큼" : "작음"}을 계산과 함께 설명했다.`,
        partial: `수아의 값 $${fraction(studentCount, denominator)}$, 실제 확률 $${fraction(trueCount, all)}$의 대소를 옳게 판단했다.`,
        alternative: `두 확률의 차를 구해 수아의 값에서 실제 확률을 빼면 $${left < right ? "-" : ""}${fraction(Math.abs(left - right), denominator * all)}$임을 보였다.`,
        error: `수아의 값이 더 ${left > right ? "작다" : "크다"}고 하여 분수의 대소를 거꾸로 판단했다.`,
      },
    ],
  };
}

// Enumerate complete, equally likely toss sequences. The student's first
// method instead gives each distinct stopped prefix one vote.
function solve(text: string, figure?: Record<string, unknown>) {
  const [rawStart, rawLimit, rawGain, rawLoss, rawGoal, claim] = readText(
    text,
    figure,
    /^\$([1-9]\d?)\$점에서 시작해 동전을 최대 \$([1-9])\$번 던져\. 앞서 무엇이 나왔든 매번 앞면과 뒷면이 나올 가능성은 같아\. 앞면이면 \$([1-9]\d?)\$점을 얻고 뒷면이면 \$([1-9]\d?)\$점을 잃어\.\n\n점수가 \$([1-9]\d?)\$점 이상이면 통과, \$0\$점 이하면 탈락이야\. 어느 쪽이든 그 즉시 게임이 끝나\. 마지막까지 통과하지 못해도 탈락이야\.\n\n수아는 통과할 확률을 이렇게 구하자고 했어\. “(실제로 던진 순서만 적고 서로 다른 기록을 하나씩 세자\. 통과한 기록 수를 전체 기록 수로 나누면 돼\.|중간에 멈추지 않고 정해진 횟수만큼 다 던졌을 때, 마지막 점수가 통과 기준 이상일 확률을 구하면 돼\.)”\n\n수아의 방법으로 구한 값과 실제 통과 확률을 각각 구하고, 두 값이 같은지 다른지 그 이유를 설명해 봐\.$/,
  );
  const start = Number(rawStart),
    limit = Number(rawLimit),
    goal = Number(rawGoal);
  if (start >= goal) throw new Error("출발점에서 이미 통과했습니다.");
  const count = 2 ** limit;
  const records = new Map<string, boolean>();
  let passed = 0,
    final = 0;
  for (let mask = 0; mask < count; mask++) {
    const sequence = mask.toString(2).padStart(limit, "0");
    let score = start,
      stopped = false;
    for (let i = 0; i < limit; i++) {
      score += sequence[i] === "1" ? Number(rawGain) : -Number(rawLoss);
      if (!stopped && (score >= goal || score <= 0 || i === limit - 1)) {
        stopped = true;
        if (score >= goal) passed++;
        records.set(sequence.slice(0, i + 1), score >= goal);
      }
    }
    if (score >= goal) final++;
  }
  const student =
    claim === recordClaim
      ? fraction([...records.values()].filter(Boolean).length, records.size)
      : fraction(final, count);
  return `수아의 값 $${student}$, 실제 확률 $${fraction(passed, count)}$`;
}

export const stoppedGame: ReasoningFamily = {
  id: "reasoning-m2-stopped-game",
  grade: "중2",
  section: "확률의 계산",
  difficulty: "심화중",
  title: "먼저 끝난 게임의 통과 확률",
  insight:
    "기록을 어느 시점에서 끊었는지에 따라 각 기록의 가능성이 달라진다. 최초의 통과와 탈락을 구별하고 같은 가능성을 가진 결과끼리 비교해야 친구 풀이를 판단할 수 있다.",
  cases: problems.map(make),
  solve,
};
