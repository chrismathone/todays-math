import type { ReasoningCase, ReasoningFamily } from "../types";
import { simplify } from "@/lib/elementary/math";
import { readPrompt, requireResults } from "../upper/shared";
import { reduced } from "./measures";
import { printed } from "./print";

type Rate = [number, number];
type Route = [
  ga: Rate,
  na: Rate,
  da: Rate,
  onArrival: boolean,
  delivered: boolean,
  books: number,
  goal: "min" | "max" | "range",
];

const routes: Route[] = [
  [[3, 5], [1, 4], [1, 6], true, true, 60, "range"],
  [[2, 7], [1, 4], [1, 5], true, false, 84, "range"],
  [[4, 3], [1, 3], [1, 2], false, true, 165, "range"],
  [[2, 3], [4, 1], [1, 2], false, false, 8, "range"],
  [[1, 4], [3, 7], [2, 9], true, true, 42, "min"],
  [[2, 5], [1, 3], [2, 7], true, false, 40, "min"],
  [[1, 3], [3, 4], [1, 5], false, true, 144, "min"],
  [[4, 1], [1, 4], [1, 5], false, false, 30, "min"],
  [[2, 5], [1, 6], [1, 3], true, true, 20, "max"],
  [[5, 7], [2, 7], [1, 4], true, false, 15, "max"],
  [[1, 2], [1, 3], [3, 4], false, true, 135, "max"],
  [[2, 3], [1, 5], [3, 2], false, false, 15, "max"],
];

function routeCase([
  ga,
  na,
  da,
  onArrival,
  delivered,
  books,
  goal,
]: Route): ReasoningCase {
  const rates = [ga, na, da];
  const names = ["가", "나", "다"];
  const tasks = {
    min: "가장 적게 받는 마을의 책 수를 최대한 늘리려고 합니다.",
    max: "가장 많이 받는 마을의 책 수를 최대한 줄이려고 합니다.",
    range:
      "가장 많이 받는 마을과 가장 적게 받는 마을의 책 수 차를 최대한 줄이려고 합니다.",
  };
  const label =
    goal === "min"
      ? "가장 적은 몫"
      : goal === "max"
        ? "가장 많은 몫"
        : "가장 많은 몫과 가장 적은 몫의 차";
  const object = label + (goal === "range" ? "를" : "을");
  const points = rates.map(([give, q], i) => {
    const total = onArrival ? q : give + q,
      keep = total - give;
    const calculation = onArrival
      ? `전체 $${total}$몫 중 $${total}-${give}=${keep}$몫`
      : `전체 $${give}+${keep}=${total}$몫 중 $${keep}$몫`;
    return {
      give,
      total,
      keep,
      share: `\\frac{${keep}}{${total}}`,
      work: `${names[i]} 마을에서는 ${calculation}`,
    };
  });
  const [a, b, c] = points;
  const numerator = a.keep * b.keep * c.keep,
    denominator = a.total * b.total * c.total;
  const left = reduced(numerator, denominator);
  const ref = delivered ? denominator - numerator : numerator;
  const [measureUnits, baseUnits] = simplify(ref, denominator);
  const start = (books / measureUnits) * baseUnits,
    remaining = (start * numerator) / denominator;
  const reference = delivered ? start - remaining : remaining;
  const orders = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const outcomes = orders.map((seq) => {
    const order = seq.map((i) => names[i]).join("→");
    const work: string[] = [];
    const parts: number[] = [];
    let available = start;
    for (const i of seq) {
      const { give, total } = points[i];
      const each = Math.floor(available / total);
      const rest = available % total;
      if (rest) {
        work.push(
          `${names[i]} 마을에서 $${available}=${total}\\times${each}+${rest}$이므로 $${total}$몫으로 똑같이 나눌 수 없다.`,
        );
        return {
          order,
          work: `${order} 순서에서는 ${work.join(" ")}`,
          score: null,
          available,
          total,
          rest,
        };
      }
      const sent = each * give;
      work.push(
        `${names[i]} 마을에서 $${available}\\div${total}\\times${give}=${sent}$권을 주고 $${available}-${sent}=${available - sent}$권이 남는다.`,
      );
      parts.push(sent);
      available -= sent;
    }
    const low = Math.min(...parts),
      high = Math.max(...parts);
    const score = goal === "min" ? low : goal === "max" ? high : high - low;
    const expression = goal === "range" ? `${high}-${low}=${score}` : score;
    return {
      order,
      work: `${order} 순서에서는 ${work.join(" ")} ${label}${goal === "range" ? "는" : "은"} $${expression}$권이다.`,
      score,
      parts,
    };
  });
  const allowed = outcomes.filter((row) => row.score !== null);
  const best = (goal === "min" ? Math.max : Math.min)(
    ...allowed.map((r) => r.score!),
  );
  const opt = allowed.filter((r) => r.score === best);
  const winner = opt[0],
    second = allowed.find((r) => r.score !== best)!;
  const impossible = outcomes.find((r) => r.score === null)!;
  const answer = `처음 $${start}$권, ${label} $${best}$권, ${opt.map((r) => r.order).join(", ")}`;
  const measurement = delivered
    ? "세 마을에 나누어 준 책은 모두"
    : "마지막에 차에 남은 책은";
  return printed({
    parameters: { rates, onArrival, delivered, books, goal },
    branch: goal,
    content:
      `이동 도서관 차량이 가, 나, 다 세 마을에 한 번씩 들릅니다. 마을에 도착할 때마다 차에 있는 책을 그 마을에 줄 몫과 차에 남길 몫으로 나눕니다. 책은 낱권으로만 줄 수 있습니다. ` +
      `줄 책 수와 ${onArrival ? "도착할 때 차에 있던" : "나누어 준 뒤 차에 남길"} 책 수의 비는 ${rates.map((ratio, i) => `${names[i]} 마을이 $${ratio.join(":")}$`).join(", ")}입니다. ` +
      `${measurement} $${books}$권입니다. ${tasks[goal]} 처음 실은 책 수와 이때의 ${object} 구하세요. 이 값을 얻는 방문 순서를 모두 쓰고 더 나은 순서가 없는 이유를 설명하세요.`,
    answer,
    steps: [
      `앞 마을에서 남긴 책이 다음 마을에서 나눌 전체가 된다. 따라서 처음 수를 찾으려면 각 마을을 지난 뒤 남는 몫부터 구하는 것이 좋다.`,
      `${points.map((p) => p.work).join(", ")}을 남긴다. 따라서 도착할 때의 책 수에 대한 남은 책 수의 비율은 차례로 ${points.map((p) => `$${p.share}$`).join(", ")}이다.`,
      `가 마을과 나 마을을 차례로 지나면 처음의 $${a.share}\\times${b.share}=\\frac{${a.keep * b.keep}}{${a.total * b.total}}$만큼이 남는다. 이어서 다 마을을 지나면 $\\frac{${a.keep * b.keep}}{${a.total * b.total}}\\times${c.share}=\\frac{${numerator}}{${denominator}}=${left}$만큼이 남는다. 방문 순서를 바꾸어도 같은 세 수의 곱이므로 이 비율은 변하지 않는다.`,
      `${delivered ? `나누어 준 책은 처음의 $1-${left}=${reduced(ref, denominator)}$만큼이다.` : `마지막에 남은 $${books}$권이 처음의 $${left}$만큼이다.`} 처음 책 수를 $${baseUnits}$등분하면 그중 $${measureUnits}$몫이 $${books}$권이다. 한 몫은 $${books}\\div${measureUnits}=${books / measureUnits}$권이고 처음 실은 책은 $${books / measureUnits}\\times${baseUnits}=${start}$권이다.`,
      `하지만 실제로는 매번 책을 낱권으로 나눌 수 있어야 한다. 각 비가 가장 간단한 자연수의 비이므로 정해진 몫 수로 나누어떨어지지 않는 순서는 제외한다. 처음에 갈 마을은 세 곳이고 각각 다음에 갈 곳이 두 곳이므로 $3\\times2=6$가지가 전부이다.`,
      ...outcomes.map((row) => row.work),
      `나눌 수 있는 순서만 비교하면 ${allowed.map((row) => `${row.order} 순서에서 $${row.score}$권`).join(", ")}이다. 이 중 ${goal === "min" ? "가장 큰" : "가장 작은"} 값은 $${best}$권이다.`,
      ...opt.map(
        (row) =>
          `${row.order} 순서에서 세 마을의 몫을 더하면 $${row.parts!.join("+")}=${start - remaining}$권이고, 차에 $${start}-${start - remaining}=${remaining}$권이 남는다. ${measurement} $${reference}$권으로 기록과 맞는다.`,
      ),
      `따라서 답은 ${answer}로 정해진다.`,
    ],
    methods: [
      {
        full: `각 마을에 도착할 때의 책 수에 대한 남은 책 수의 비율을 ${points.map((p) => `$${p.share}$`).join(", ")}로 구하고 방문 순서에 관계없이 그 곱이 $${left}$임을 설명한다.`,
        partial: `가 마을을 지난 뒤에는 도착할 때의 $${a.share}$만큼이 남는 등 한두 곳의 비율만 구한다.`,
        alternative: `처음에 책 $${denominator}$권을 실었다고 생각하고 각 순서에서 남은 수를 차례로 계산해 모두 $${numerator}$권임을 보인다.`,
        error: `가 마을에서 남은 책을 다음 마을에서의 기준으로 삼지 않고 모든 마을의 몫을 처음 수에서 구한다.`,
      },
      {
        full: `${delivered ? "나누어 준 양" : "남은 양"}이 처음의 $${reduced(ref, denominator)}$임을 이용해 $${books}$권에서 처음 $${start}$권을 복원한다.`,
        partial: `남은 비율과 나누어 준 비율을 구별하나 $${books}$권에서 처음 수를 되찾지 못한다.`,
        alternative: `처음 $${denominator}$권 중 ${delivered ? "나누어 준" : "남은"} $${ref}$권의 비를 이용하여 실제 $${books}$권에 맞는 처음 수를 비례식으로 구한다.`,
        error: `$${books}$권을 ${delivered ? "남은 양" : "나누어 준 양"}으로 보아 $${reduced(denominator - ref, denominator)}$와 연결한다.`,
      },
      {
        full: `여섯 순서 모두에서 마을에 도착할 때의 수를 기준으로 몫을 계산해 ${impossible.order}처럼 나눌 수 없는 경우를 제외한다.`,
        partial: `${winner.order} 순서에서 세 마을의 몫을 구했지만 다른 방문 순서를 모두 검토하지 않는다.`,
        alternative: `마지막 $${remaining}$권에서 시작해 방문 순서를 거꾸로 따라가며 그 마을이 받은 몫을 되찾고 낱권이 되는지 검사한다.`,
        error: `${impossible.order} 순서에서 $${impossible.available}$권을 $${impossible.total}$등분하면 $${impossible.rest}$권이 남는데도 허용한다.`,
      },
      {
        full: `각 순서의 ${object} 비교해 $${best}$권이 가장 좋은 값임을 보이고 그 값이 되는 순서를 빠짐없이 확인한다.`,
        partial: `$${best}$권인 경우는 찾지만 다른 순서가 더 좋거나 같은지 설명하지 않는다.`,
        alternative: `남긴 책 수의 기록에서 앞뒤 두 수를 빼어 각 마을의 몫을 구하고 ${object} 비교한다.`,
        error: `${second.order}의 $${second.score}$권을 골라 ${winner.order}의 $${best}$권보다 ${goal === "min" ? "더 적은" : "더 큰"} 값을 유리하다고 본다.`,
      },
    ],
  });
}

export const mobileLibrary: ReasoningFamily = {
  id: "reasoning-g6-library-route",
  grade: "초6",
  section: "2-4-5 비례배분",
  difficulty: "심화상",
  title: "세 마을에 책을 나누어 주는 순서",
  insight:
    "마지막에 남는 비율은 순서가 달라도 일정하지만 각 마을이 받는 몫과 낱권 배분의 가능성은 달라진다. 처음 수를 복원한 뒤 실제로 가능한 순서만 비교해야 한다.",
  cases: routes.map(routeCase),
  solve(content, figure) {
    const [basis, a, b, c, d, e, f, countKind, n, objective, label, particle] =
      readPrompt(
        content,
        /^이동 도서관 차량이 가, 나, 다 세 마을에 한 번씩 들릅니다\. 마을에 도착할 때마다 차에 있는 책을 그 마을에 줄 몫과 차에 남길 몫으로 나눕니다\. 책은 낱권으로만 줄 수 있습니다\. 줄 책 수와 (도착할 때 차에 있던|나누어 준 뒤 차에 남길) 책 수의 비는 가 마을이 \$([1-9]\d?):([1-9]\d?)\$, 나 마을이 \$([1-9]\d?):([1-9]\d?)\$, 다 마을이 \$([1-9]\d?):([1-9]\d?)\$입니다\. (세 마을에 나누어 준 책은 모두|마지막에 차에 남은 책은) \$([1-9]\d{0,2})\$권입니다\. (가장 적게 받는 마을의 책 수를 최대한 늘리려고 합니다|가장 많이 받는 마을의 책 수를 최대한 줄이려고 합니다|가장 많이 받는 마을과 가장 적게 받는 마을의 책 수 차를 최대한 줄이려고 합니다)\. 처음 실은 책 수와 이때의 (가장 적은 몫|가장 많은 몫|가장 많은 몫과 가장 적은 몫의 차)(을|를) 구하세요\. 이 값을 얻는 방문 순서를 모두 쓰고 더 나은 순서가 없는 이유를 설명하세요\.$/,
        figure,
      );
    const onArrival = basis.startsWith("도착");
    const shares = [
      [+a, +b],
      [+c, +d],
      [+e, +f],
    ].map(([p, q]) => [p, onArrival ? q - p : q]);
    if (shares.some(([, q]) => q <= 0))
      throw new Error("남은 몫이 양수여야 합니다.");
    const minimizeRange = objective.includes("차를");
    const maximize = objective.includes("늘리려고");
    if (
      particle !== (minimizeRange ? "를" : "을") ||
      label !==
        (minimizeRange
          ? "가장 많은 몫과 가장 적은 몫의 차"
          : maximize
            ? "가장 적은 몫"
            : "가장 많은 몫")
    )
      throw new Error("비교할 몫을 확인하세요.");
    const knownEnd = countKind.startsWith("마지막");
    let best = maximize ? -Infinity : Infinity;
    const solutions: string[] = [];
    // Rebuild from the end. When the given is the distributed total,
    // the last village cannot have received more than that whole total.
    let start = 0;
    for (let first = 0; first < 3; first++)
      for (let last = 2; last >= 0; last--) {
        if (first === last) continue;
        const reverse = [last, 3 - first - last, first];
        const bound = knownEnd
          ? +n
          : Math.floor((+n * shares[last][1]) / shares[last][0]);
        for (let end = knownEnd ? +n : 1; end <= bound; end++) {
          let available = end;
          const received: number[] = [];
          for (const index of reverse) {
            const [p, q] = shares[index];
            const gift = (available * p) / q;
            if (!Number.isInteger(gift)) break;
            available += gift;
            received.push(gift);
          }
          if (received.length !== 3 || (!knownEnd && available - end !== +n))
            continue;
          const ranks = received.sort((x, y) => x - y);
          const score = minimizeRange
            ? ranks[2] - ranks[0]
            : maximize
              ? ranks[0]
              : ranks[2];
          if (maximize ? score < best : score > best) continue;
          if (score !== best) solutions.length = 0;
          best = score;
          start = available;
          solutions.push(
            [...reverse]
              .reverse()
              .map((i) => "가나다"[i])
              .join("→"),
          );
        }
      }
    return `처음 $${start}$권, ${label} $${best}$권, ${requireResults(solutions).join(", ")}`;
  },
};
