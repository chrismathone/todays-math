import { range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Pair = "화수" | "화금" | "목수" | "목금";
type Diary = readonly [
  tueWed: number,
  wedThu: number,
  thuFri: number,
  more: Pair,
  less: Pair,
  allowMoreTie: boolean,
  allowLessTie: boolean,
];

// All twelve ordered pairs of comparisons. In every record both equality
// points exist, whether the printed comparison includes them or not.
const diaries: readonly Diary[] = [
  [14, 10, 18, "화수", "화금", false, false],
  [14, 10, 12, "화수", "목수", true, false],
  [12, 14, 22, "화수", "목금", false, true],
  [10, 18, 16, "화금", "화수", true, true],
  [16, 20, 12, "화금", "목수", false, true],
  [18, 12, 10, "화금", "목금", false, false],
  [10, 12, 18, "목수", "화수", true, true],
  [12, 14, 20, "목수", "화금", false, false],
  [14, 8, 12, "목수", "목금", true, false],
  [12, 16, 14, "목금", "화수", true, false],
  [14, 16, 10, "목금", "화금", true, true],
  [18, 16, 10, "목금", "목수", false, true],
];

const label = (pair: Pair) => `${pair[0]}요일과 ${pair[1]}요일`;

function twoDays([
  tueWed,
  wedThu,
  thuFri,
  more,
  less,
  allowMoreTie,
  allowLessTie,
]: Diary): ReasoningCase {
  const outside = tueWed + thuFri - wedThu;
  const totals = { 화수: tueWed, 화금: outside, 목수: wedThu, 목금: thuFri };
  const atTie = (pair: Pair) => {
    const each = totals[pair] / 2;
    const tue =
      pair[0] === "화"
        ? each
        : pair[1] === "수"
          ? tueWed - each
          : tueWed - (wedThu - each);
    const reason =
      pair[0] === "화"
        ? `화요일에 $${tue}$개가 들어온 경우이다.`
        : pair[1] === "수"
          ? `수요일에 $${each}$개가 들어오므로 화요일에는 $${tueWed}-${each}=${tue}$개가 들어온 경우이다.`
          : `목요일에 $${each}$개가 들어오므로 수요일에는 $${wedThu}-${each}=${wedThu - each}$개, 화요일에는 $${tueWed}-${wedThu - each}=${tue}$개가 들어온 경우이다.`;
    check(Number.isInteger(tue));
    return {
      tue,
      text: `${label(pair)}에 같은 수가 들어오면 하루에 $${totals[pair]}\\div2=${each}$개씩이다. ${reason}`,
    };
  };
  const lower = atTie(more),
    upper = atTie(less);
  const lo = lower.tue + Number(!allowMoreTie),
    hi = upper.tue - Number(!allowLessTie);
  const rows = range(lo, hi).map((t) => {
    const w = tueWed - t,
      h = wedThu - w,
      f = thuFri - h;
    check(Math.min(t, w, h, f) > 0);
    const value: Record<string, number> = { 화: t, 수: w, 목: h, 금: f };
    const compare = (pair: Pair, sign: string) => {
      const a = value[pair[0]],
        b = value[pair[1]];
      check(
        a === b
          ? sign === ">"
            ? allowMoreTie
            : allowLessTie
          : sign === ">"
            ? a > b
            : a < b,
      );
      return `${label(pair)}은 $${a}${a === b ? "=" : sign}${b}$`;
    };
    return {
      tuple: `$(${t}, ${w}, ${h}, ${f})$`,
      text: `화요일에 $${t}$개이면 수요일은 $${tueWed}-${t}=${w}$개, 목요일은 $${wedThu}-${w}=${h}$개, 금요일은 $${thuFri}-${h}=${f}$개이다. ${compare(more, ">")}이고 ${compare(less, "<")}이므로 두 조건에 맞는다.`,
    };
  });
  check(rows.length >= 2);
  const answer = rows.map((v) => v.tuple).join(", ");
  const first = `${more[0]}요일은 ${more[1]}요일보다 ${allowMoreTie ? "적지 않고" : "많고"}`;
  const second = `${less[0]}요일은 ${less[1]}요일보다 ${allowLessTie ? "많지 않다" : "적다"}`;
  return {
    parameters: {
      tueWed,
      wedThu,
      thuFri,
      more,
      less,
      allowMoreTie,
      allowLessTie,
    },
    branch: allowMoreTie
      ? allowLessTie
        ? "양끝에서 같은 수 허용"
        : "작은 쪽에서만 같은 수 허용"
      : allowLessTie
        ? "큰 쪽에서만 같은 수 허용"
        : "양끝에서 같은 수 제외",
    content: `동전을 꺼내지 않고 모으며 매일 저녁 저금통 속 동전 수를 꺾은선그래프로 나타냈다. 월요일부터 수요일까지 $${tueWed}$개, 화요일부터 목요일까지 $${wedThu}$개, 수요일부터 금요일까지 $${thuFri}$개 늘었다.\n\n전날 저녁보다 늘어난 수를 비교하니 ${first}, ${second}. 화요일부터 금요일까지 하루씩 늘어난 수를 순서대로 묶어 가능한 경우를 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `이틀 사이에 늘어난 수는 그 사이에 하루씩 늘어난 두 수를 더한 값이다. 월요일 저녁은 시작점이므로 처음 $${tueWed}$개는 화요일과 수요일에 늘어난 수의 합이다. 같은 방법으로 수요일과 목요일의 합은 $${wedThu}$개, 목요일과 금요일의 합은 $${thuFri}$개이다.`,
      `화요일에 들어온 수가 정해지면 $${tueWed}$개에서 그 수를 빼서 수요일의 수를 구한다. 이어서 $${wedThu}$개에서 수요일의 수를 빼면 목요일, $${thuFri}$개에서 목요일의 수를 빼면 금요일의 수가 정해진다.`,
      "화요일의 수를 하나 늘릴 때 두 날의 합을 그대로 두려면 수요일의 수는 하나 줄어야 한다. 그러면 목요일의 수는 하나 늘고 금요일의 수는 하나 줄어든다. 따라서 두 날의 수가 같아지는 때를 찾으면 어느 쪽이 더 많은지도 정할 수 있다.",
      ...([more, less].includes("화금")
        ? [
            `첫 이틀과 끝 이틀을 합하면 나흘 동안 $${tueWed}+${thuFri}=${tueWed + thuFri}$개가 들어왔다. 가운데 이틀을 빼면 화요일과 금요일에 들어온 수의 합은 $${tueWed + thuFri}-${wedThu}=${outside}$개이다.`,
          ]
        : []),
      `${lower.text} 화요일의 수가 이보다 작으면 ${more[0]}요일이 ${more[1]}요일보다 적어진다. ${allowMoreTie ? `같아도 되므로 화요일은 $${lo}$개부터 가능하다.` : `같으면 안 되므로 화요일은 $${lower.tue}+1=${lo}$개부터 가능하다.`}`,
      `${upper.text} 화요일의 수가 이보다 크면 ${less[0]}요일이 ${less[1]}요일보다 많아진다. ${allowLessTie ? `같아도 되므로 화요일은 $${hi}$개까지 가능하다.` : `같으면 안 되므로 화요일은 $${upper.tue}-1=${hi}$개까지 가능하다.`}`,
      ...rows.map((v) => v.text),
      `각 경우에 이웃한 두 수를 더하면 빼기 전의 수로 돌아가므로 차례로 $${tueWed}$개, $${wedThu}$개, $${thuFri}$개가 된다. 월요일에 빈 저금통으로 시작하여 이 순서대로 동전을 넣으면 모두 실제로 가능하다.`,
      `화요일에 $${lo}$개부터 $${hi}$개까지 들어온 경우를 각각 한 번씩 확인했으므로 가능한 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 번의 이틀 사이 변화를 두 날씩의 합으로 바꾸고, 화요일의 수가 정해지면 나머지 세 수도 정해짐을 보인다.`,
        `월요일에서 수요일까지의 변화 $${tueWed}$개가 화요일과 수요일에 늘어난 두 수의 합임을 읽는다.`,
        `수요일의 수를 먼저 정하고 $${tueWed}$개와 $${wedThu}$개에서 각각 빼서 화요일과 목요일의 수를 구한다.`,
        `월요일 저녁까지 들어온 동전까지 $${tueWed}$개에 포함한다.`,
      ),
      mark(
        `화요일과 목요일은 함께 늘고 다른 두 날은 줄어듦을 이용해 두 비교에서 $${lo}$개와 $${hi}$개를 양 끝으로 정한다.`,
        `${label(more)}에 같은 수가 들어올 때 화요일의 수 $${lower.tue}$개를 알아낸다.`,
        `화요일에 한 개씩 늘려 가며 나머지 세 날의 수를 구한 표에서 두 비교의 결과가 바뀌는 곳을 각각 표시한다.`,
        `${label(less)}에 들어온 수가 같을 때 화요일의 수 $${upper.tue}$개를 ${allowLessTie ? "제외한다" : "포함한다"}.`,
      ),
      mark(
        `화요일의 수에 맞춰 ${rows.length}가지 기록을 완성하고 이틀 사이의 세 변화와 두 비교를 모두 확인한다.`,
        `${rows[0].tuple}에서 두 날씩 더해 보고 두 비교를 확인했지만 다른 기록을 찾지 못한다.`,
        `월요일에 빈 저금통으로 시작하여 저녁마다의 동전 수를 점으로 그려 이틀 간격의 점 사이 차와 하루씩 늘어난 수를 다시 읽는다.`,
        `${rows[0].tuple}에서 마지막 수를 이틀 동안 늘어난 $${thuFri}$개로 적는다.`,
      ),
    ],
  };
}

export const twoDaysFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-two-days",
  grade: "초4",
  section: "2-5-2 꺾은선그래프 내용 알아보기",
  title: "겹치는 이틀의 변화로 하루씩 늘어난 수 찾기",
  difficulty: "심화상",
  insight:
    "하루의 수를 바꾸면 이틀씩의 합 때문에 다른 세 날의 수가 번갈아 줄고 늘어난다. 두 비교에서 같아지는 때를 찾아 두 끝을 포함하는지 각각 판단한다.",
  cases: diaries.map(twoDays),
  solve(content, figure) {
    const [a, b, c, x, y, first, u, v, last] = read(
      content,
      /^동전을 꺼내지 않고 모으며 매일 저녁 저금통 속 동전 수를 꺾은선그래프로 나타냈다\. 월요일부터 수요일까지 \$([1-9]\d?)\$개, 화요일부터 목요일까지 \$([1-9]\d?)\$개, 수요일부터 금요일까지 \$([1-9]\d?)\$개 늘었다\.\n\n전날 저녁보다 늘어난 수를 비교하니 ([화목])요일은 ([수금])요일보다 (적지 않고|많고), ([화목])요일은 ([수금])요일보다 (많지 않다|적다)\. 화요일부터 금요일까지 하루씩 늘어난 수를 순서대로 묶어 가능한 경우를 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    check(x !== u || y !== v);
    // Rebuild cumulative readings, taking Monday as zero. Wednesday and
    // Friday are fixed, Thursday is measured directly from Tuesday.
    const found: string[] = [];
    for (let t = 0; t <= +a; t++) {
      const heights = [0, t, +a, t + Number(b), Number(a) + Number(c)];
      const gains = heights.slice(1).map((h, i) => h - heights[i]);
      if (gains.some((n) => n < 0)) continue;
      const amount = (day: string) => gains["화수목금".indexOf(day)];
      if (first === "많고" ? amount(x) <= amount(y) : amount(x) < amount(y))
        continue;
      if (last === "적다" ? amount(u) >= amount(v) : amount(u) > amount(v))
        continue;
      found.push(`$(${gains.join(", ")})$`);
    }
    check(found.length);
    return found.join(", ");
  },
};
