import type { ReasoningCase } from "../types";
import { fraction, mark, medium, read } from "./common";

const records = [
  [7, "합", "이상", 8, false, 2, 5],
  [6, "합", "이하", 5, false, 1, 5],
  [7, "합", "배수", 4, false, 4, 15],
  [4, "합", "이상", 5, true, 8, 9],
  [6, "곱", "이하", 8, false, 2, 5],
  [6, "곱", "이상", 16, false, 2, 5],
  [7, "곱", "배수", 10, false, 2, 15],
  [6, "곱", "아님", 6, false, 3, 5],
  [8, "차", "이상", 5, false, 2, 7],
  [7, "차", "이하", 3, false, 4, 5],
  [5, "합", "배수", 6, true, 3, 16],
  [4, "곱", "아님", 2, true, 4, 9],
] as const;

const repeat =
  "남은 카드에서 한 장을 뽑은 뒤 다시 넣고 섞어서 한 장을 더 뽑는다";
const uniform =
  "두 번째 뽑기는 첫 번째 결과에 영향을 받지 않으며 매번 각 카드가 뽑힐 가능성은 같다";
const together =
  "남은 카드에서 동시에 두 장을 뽑으며 어느 두 장이든 뽑힐 가능성은 같다";
const ask =
  "처음에 빼 둔 카드에 적힌 수로 가능한 값을 모두 구하고 그 이유를 설명하시오";

function make([
  n,
  operation,
  kind,
  t,
  replace,
  num,
  den,
]: (typeof records)[number]): ReasoningCase {
  const count = n - 1;
  const total = replace ? count * count : (count * (count - 1)) / 2;
  const event = (total * num) / den;
  const probability = fraction(num, den);
  const subject =
    operation === "차" ? "두 수의 차가" : `두 수의 ${operation}이`;
  const predicate =
    kind === "아님"
      ? `$${t}$의 배수가 아닐`
      : kind === "배수"
        ? `$${t}$의 배수일`
        : `$${t}$ ${kind}일`;
  // Count incident pairs once on the original deck. In the repeat model
  // removing i also deletes (i,i), but that pair must only be deleted once.
  const yes: number[][] = [],
    no: number[][] = [];
  for (let x = 1; x <= n; x++) {
    for (let y = replace ? 1 : x + 1; y <= n; y++) {
      const result =
        operation === "합"
          ? x + y
          : operation === "차"
            ? Math.abs(y - x)
            : x * y;
      const hit =
        kind === "배수"
          ? result % t === 0
          : kind === "아님"
            ? result % t !== 0
            : kind === "이상"
              ? result >= t
              : result <= t;
      (hit ? yes : no).push([x, y]);
    }
  }
  const complement = yes.length > no.length;
  const tracked = complement ? no : yes;
  const target = complement ? total - event : event;
  const drop = tracked.length - target;
  const cards = Array.from({ length: n }, (_, i) => i + 1);
  const degree = cards.map(
    (x) => tracked.filter((pair) => pair.includes(x)).length,
  );
  const possible = cards.filter((card) => degree[card - 1] === drop);
  const answer = possible.map((k) => `$${k}$`).join(", ");
  const example = tracked.find(([x, y]) => x === y) ?? tracked[0];
  const order = replace
    ? `카드를 다시 넣으므로 한 장을 뽑을 때마다 $${count}$가지가 가능하다. 순서를 구별한 $${count}\\times ${count}=${total}$가지가 모두 같은 가능성으로 일어난다.`
    : `순서를 정해 뽑는다면 첫 장은 $${count}$가지, 다음 장은 $${count - 1}$가지이다. 두 장을 동시에 뽑으므로 순서만 바뀐 두 경우를 하나로 세면 $${count}\\times ${count - 1}\\div 2=${total}$가지이다. 이 짝들은 모두 같은 가능성으로 뽑힌다.`;
  const opposite =
    kind === "이상"
      ? `$${t}$ 미만인`
      : kind === "이하"
        ? `$${t}$ 초과인`
        : kind === "배수"
          ? `$${t}$의 배수가 아닌`
          : `$${t}$의 배수인`;
  const relation = complement
    ? opposite
    : predicate.replace(/일$/, "인").replace(/아닐$/, "아닌");
  const showPairs = (rows: number[][]) =>
    rows.map(([x, y]) => `$(${x},${y})$`).join(", ");
  const pairs = showPairs(tracked);
  const sample = possible[0];
  const exampleRemoval = drop
    ? `예를 들어 $${sample}$을 빼면 ${showPairs(tracked.filter((pair) => pair.includes(sample)))}이 사라져 $${drop}$개가 줄어든다.`
    : `예를 들어 $${sample}$은 위 목록에 없으므로 이 카드를 빼도 목록의 짝이 모두 남는다.`;
  const check = complement
    ? `이 짝은 $${tracked.length}-${drop}=${target}$개 남으므로 문제의 조건에 맞는 짝은 $${total}-${target}=${event}$개이다.`
    : `조건을 만족하는 짝은 $${tracked.length}-${drop}=${event}$개 남는다.`;
  return {
    parameters: { n, operation, kind, t, replace, num, den },
    branch: replace
      ? "다시 뽑은 같은 수도 세기"
      : complement
        ? "반대 조건의 짝에서 거꾸로 찾기"
        : "동시에 뽑는 두 장의 짝 지우기",
    content: `$${n}$ 이하의 각 자연수가 적힌 카드가 한 장씩 있다. 이 중 한 장을 빼 두었다. ${replace ? repeat : together}. ${replace ? `${uniform}. ` : ""}뽑은 ${subject} ${predicate} 확률은 $${probability}$이다. ${ask}.`,
    answer,
    steps: [
      "한 장을 빼면 그 카드를 쓰는 짝만 사라진다. 남아야 할 짝의 수를 확률로 구한 뒤 처음에 어떤 카드를 빼야 그만큼 남는지 따져 본다.",
      `남은 카드는 $${n}-1=${count}$장이다. ${order}`,
      `주어진 확률에 해당하는 짝은 $${total}\\times ${probability}=${event}$개이다. ${complement ? `나열할 짝을 줄이기 위해 반대 조건을 세면 $${total}-${event}=${target}$개가 남아야 한다.` : "이 짝들이 어떤 두 수로 이루어졌는지 살펴본다."}`,
      `카드를 빼기 전의 모든 수를 이용한다. ${replace ? `첫째 수마다 둘째 수를 $1$부터 $${n}$까지 모두 대입한다.` : `작은 수부터 고정하고 그보다 큰 수를 $${n}$까지 차례로 짝지으면 순서만 다른 짝을 거듭 세지 않는다.`} ${subject} ${relation} 짝은 ${pairs}이다.`,
      `이 짝이 처음에 $${tracked.length}$개였고 $${target}$개가 남아야 하므로 $${tracked.length}-${target}=${drop}$개가 사라져야 한다. ${replace ? `이때 $${example[0]}$을 빼면 $(${example.join(",")})$처럼 두 자리에 같은 수가 있는 짝도 한 번만 지운다.` : `한 장을 빼면 그 수가 앞이나 뒤에 있는 짝을 모두 지운다.`}`,
      `${exampleRemoval} $1$부터 $${n}$까지 각 수가 들어간 짝을 세면 차례로 ${degree.map((v) => `$${v}$`).join(", ")}개이다. 따라서 ${drop ? `정확히 $${drop}$개를 지우는 수는` : "위 목록에 한 번도 나오지 않는 수는"} ${answer}뿐이다.`,
      `실제로 해당 카드를 빼면 ${check} $${event}\\div ${total}=${probability}$이므로 주어진 확률이 된다. 가능한 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `카드를 뺀 뒤 똑같은 가능성으로 나오는 $${total}$가지 중 $${event}$가지가 조건을 만족해야 함을 구했다.`,
        `남은 카드 $${count}$장에 맞게 전체 경우의 수를 구했다.`,
        replace
          ? `가로와 세로가 각각 $${count}$칸인 표에서 필요한 칸 수를 비례식으로 구했다.`
          : `두 장의 순서를 구별해 $${2 * total}$가지를 세고 조건에 맞는 순서쌍도 두 배인 $${2 * event}$개로 세었다.`,
        replace
          ? "같은 카드를 다시 뽑을 수 없다고 보았다."
          : `처음 $${n}$장으로 뽑을 때의 경우의 수를 분모로 두었다.`,
      ),
      mark(
        `${subject} ${relation} 짝 $${tracked.length}$개를 빠짐없이 찾고 사라져야 할 $${drop}$개를 구했다.`,
        `처음의 짝 중 $(${example.join(",")})$처럼 세어야 하는 짝을 찾아 조건에 대조했다.`,
        `처음부터 한 장씩 제외하고 남은 카드로 ${subject} ${relation} 짝을 각각 세어 $${target}$개인지 살폈다.`,
        replace
          ? `$(${example.join(",")})$가 사라질 때 두 번 지웠다.`
          : `앞뒤를 바꾼 짝도 따로 넣고 분모는 $${total}$로 그대로 두었다.`,
      ),
      mark(
        `빠질 수 있는 $${n}$장을 모두 따져 ${answer}만 남기고 실제 확률을 확인했다.`,
        `한 카드가 빠질 때 사라지는 짝의 수를 바르게 구했다.`,
        `가능한 카드마다 ${complement ? "조건에 맞는" : "조건에 맞지 않는"} 쪽을 직접 세어 $${complement ? event : total - event}$개인 경우를 골랐다.`,
        possible.length > 1
          ? "같은 수의 짝을 없애는 다른 카드가 있는데 처음 찾은 카드에서 멈추었다."
          : "한 후보의 확률만 맞추고 다른 카드가 불가능한 이유를 보이지 않았다.",
      ),
    ],
  };
}

export const missingCard = medium({
  id: "reasoning-m2-missing-card",
  section: "확률의 뜻과 성질",
  title: "뽑을 확률로 빠진 카드의 번호 되찾기",
  insight:
    "확률에서 남아야 할 짝의 수를 알아낸 뒤 한 장을 빼면 어떤 짝들이 함께 사라지는지 따져야 한다. 서로 다른 카드를 빼도 같은 확률이 나올 수 있다.",
  cases: records.map(make),
  solve(content, figure) {
    const twice = content.includes(repeat);
    const lines = read(
      content,
      figure,
      /\$(\d{1,2})\$ 이하의 각 자연수가 적힌 카드가 한 장씩 있다/,
      "이 중 한 장을 빼 두었다",
      ...(twice ? [repeat, uniform] : [together]),
      /뽑은 두 수의 (합이|차가|곱이) \$(\d{1,2})\$( 이상일| 이하일|의 배수일|의 배수가 아닐) 확률은 \$\\frac\{(\d+)\}\{(\d+)\}\$이다/,
      ask,
    );
    const [[size]] = lines;
    const [op, limit, test, num, den] = lines[lines.length - 2];
    const n = Number(size),
      t = Number(limit);
    if (n < 3 || n > 25 || Number(num) >= Number(den))
      throw Error("카드와 확률의 범위를 확인하세요.");
    const found: number[] = [];
    for (let omitted = 1; omitted <= n; omitted++) {
      // Ordered draws are equiprobable in either experiment. For simultaneous
      // draws each unordered pair occurs twice, preserving the probability.
      let all = 0,
        hits = 0;
      for (let i = 1; i <= n; i++)
        for (let j = 1; j <= n; j++) {
          if (i === omitted || j === omitted || (!twice && i === j)) continue;
          all++;
          const value =
            op === "차가" ? Math.abs(i - j) : op === "곱이" ? i * j : i + j;
          if (
            test.includes("이상")
              ? value >= t
              : test.includes("이하")
                ? value <= t
                : test.includes("아닐")
                  ? value % t !== 0
                  : value % t === 0
          )
            hits++;
        }
      if (hits * Number(den) === all * Number(num)) found.push(omitted);
    }
    if (!found.length)
      throw Error("이 확률이 나오도록 뺄 수 있는 카드가 없습니다.");
    return found.map((i) => `$${i}$`).join(", ");
  },
});
