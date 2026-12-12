import { fracLatex } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";
import { addition, borrowing, pieces, readLengths } from "./fractionLengths";

type Order = readonly [
  denominator: number,
  blue: number,
  cordClue: "길이" | "합",
  cordMeasure: number,
  long: number,
  pieceClue: "길이" | "합" | "차",
  pieceMeasure: number,
  goal: "긴 쪽" | "차",
];

const orders: readonly Order[] = [
  [7, 17, "길이", 50, 30, "길이", 8, "긴 쪽"],
  [6, 20, "길이", 43, 26, "차", 19, "긴 쪽"],
  [9, 23, "길이", 57, 25, "합", 35, "긴 쪽"],
  [8, 28, "합", 85, 30, "길이", 9, "긴 쪽"],
  [5, 17, "합", 58, 22, "차", 16, "긴 쪽"],
  [7, 18, "합", 54, 25, "합", 33, "긴 쪽"],
  [6, 20, "길이", 50, 27, "길이", 7, "차"],
  [8, 22, "길이", 49, 34, "차", 25, "차"],
  [9, 22, "길이", 58, 32, "합", 44, "차"],
  [7, 24, "합", 68, 26, "길이", 8, "차"],
  [8, 21, "합", 78, 28, "차", 18, "차"],
  [5, 13, "합", 39, 17, "합", 23, "차"],
];

function cut([
  denominator,
  blue,
  cordClue,
  cordMeasure,
  long,
  pieceClue,
  pieceMeasure,
  goal,
]: Order): ReasoningCase {
  const d = denominator;
  const f = (n: number) => fracLatex(n, d);
  const m = (n: number) => `$${f(n)}$ m`;
  const red = cordClue === "합" ? cordMeasure - blue : cordMeasure;
  const short =
    pieceClue === "합"
      ? pieceMeasure - long
      : pieceClue === "차"
        ? long - pieceMeasure
        : pieceMeasure;
  const left = red - long;
  const longest = goal === "긴 쪽";
  check(blue < long && left !== blue && Math.min(blue, left) > short);
  const cord = cordClue === "합" ? "두 끈의 길이를 합하면" : "빨간 끈은";
  const detail =
    pieceClue === "합"
      ? "두 조각의 길이를 합하면"
      : pieceClue === "차"
        ? "두 조각의 길이 차는"
        : "짧은 조각은";
  const target = longest
    ? "한 가닥을 될 수 있는 대로 길게 남기려면"
    : "남은 두 끈의 길이 차를 가장 작게 하려면";
  const givenRed =
    cordClue === "합" ? `$${f(cordMeasure)}-${f(blue)}=${f(red)}$ m` : m(red);
  const givenShort =
    pieceClue === "합"
      ? `$${f(pieceMeasure)}-${f(long)}=${f(short)}$ m`
      : pieceClue === "차"
        ? `$${f(long)}-${f(pieceMeasure)}=${f(short)}$ m`
        : m(short);
  function choice(fromBlue: boolean) {
    const a = fromBlue ? blue - short : blue;
    const b = fromBlue ? left : left - short;
    const high = Math.max(a, b),
      low = Math.min(a, b),
      diff = high - low;
    const score = longest ? high : diff;
    const color = fromBlue ? "파란" : "빨간";
    const comparison = longest
      ? `더 긴 쪽은 ${a > b ? "파란" : "빨간"} 끈으로 ${m(high)}이다.`
      : `길이 차는 $${f(high)}-${f(low)}=${pieces(high, d)}-${pieces(low, d)}=${pieces(diff, d)}${diff >= d ? `=${f(diff)}` : ""}$ m이다.`;
    return {
      a,
      b,
      score,
      color,
      step: `짧은 조각을 ${color} 끈에서 자르면 그 끈은 $${f(fromBlue ? blue : left)}-${f(short)}=${f(fromBlue ? a : b)}$ m 남고, ${fromBlue ? "빨간" : "파란"} 끈은 ${m(fromBlue ? b : a)} 남는다. ${comparison}`,
    };
  }
  const fromBlue = choice(true),
    fromRed = choice(false);
  const useBlue = longest
    ? fromBlue.score > fromRed.score
    : fromBlue.score < fromRed.score;
  const best = useBlue ? fromBlue : fromRed;
  const other = useBlue ? fromRed : fromBlue;
  check(best.score !== other.score);
  const assignment = useBlue
    ? "긴 조각은 빨간 끈에서, 짧은 조각은 파란 끈에서 자른다."
    : "두 조각 모두 빨간 끈에서 자른다.";
  const answer = `${assignment} 파란 끈은 ${m(best.a)}, 빨간 끈은 ${m(best.b)} 남는다.`;
  return {
    parameters: {
      denominator,
      blue,
      cordClue,
      cordMeasure,
      long,
      pieceClue,
      pieceMeasure,
      goal,
    },
    branch: `${longest ? "긴 쪽을 남기기" : "길이 차 줄이기"} 위해 짧은 조각을 ${best.color} 끈에서 자름`,
    content: `파란 끈은 ${m(blue)}이고 ${cord} ${m(cordMeasure)}이다. 만들려는 긴 조각은 ${m(long)}이고 ${detail} ${m(pieceMeasure)}이다.\n\n두 끈의 끝에서 긴 조각과 짧은 조각을 하나씩만 자른다. 같은 끈에서 두 조각을 모두 잘라도 되지만 이어 붙일 수는 없다. ${target} 어느 끈에서 어떤 조각을 잘라야 하는지와 두 끈이 각각 얼마나 남는지 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `한 조각을 이어 만들 수 없으므로 긴 조각부터 어느 끈에서 자를 수 있는지 살핀다. 빨간 끈의 길이는 ${givenRed}이고 짧은 조각의 길이는 ${givenShort}이다.`,
      `파란 끈은 ${m(blue)}로 긴 조각 ${m(long)}보다 짧다. 따라서 긴 조각은 빨간 끈에서 잘라야 한다. 남을 길이는 $${f(red)}-${f(long)}$으로 구한다.`,
      ...borrowing(red, long, d),
      `빨간 끈은 $${f(red)}-${f(long)}=${f(left)}$ m 남는다. 남은 빨간 끈과 파란 끈 ${m(blue)}는 모두 ${m(short)}보다 길어 짧은 조각은 어느 쪽에서도 자를 수 있다.${longest ? "" : " 두 길이의 차는 " + m(1) + "씩 몇 조각인지 세어 구한다."}`,
      fromBlue.step,
      fromRed.step,
      `두 방법을 비교하면 $${f(best.score)}${longest ? ">" : "<"}${f(other.score)}$이므로 짧은 조각을 ${best.color} 끈에서 자를 때 ${longest ? "긴 쪽이 더 길다" : "차가 더 작다"}.`,
      `짧은 조각을 자르기 전의 길이를 확인하면 $${f(useBlue ? best.a : best.b)}+${f(short)}=${f(useBlue ? blue : left)}$ m이다. 빨간 끈에서 자른 긴 조각까지 더해 본다. ${addition(left, long, d)} m로 두 끈이 모두 처음 길이가 된다.`,
      `따라서 ${answer}`,
    ],
    methods: [
      mark(
        `긴 조각을 파란 끈에서 자를 수 없음을 보이고, $1$을 $${pieces(d, d)}$로 바꾸어 빨간 끈에서 긴 조각을 잘라 낸 나머지 ${m(left)}를 구한다.`,
        `긴 조각은 빨간 끈에서만 자를 수 있음을 비교해 밝히지만 남은 길이는 구하지 못한다.`,
        `$${pieces(1, d)}$ m씩 센 빨간 끈 $${red}$칸에서 긴 조각 $${long}$칸을 지워 $${left}$칸을 남긴다.`,
        `자연수에서 $1$을 가져오지 않고 분수 부분끼리만 큰 쪽에서 작은 쪽을 뺀다.`,
      ),
      mark(
        `짧은 조각을 자를 두 곳을 모두 조사하고 ${longest ? "긴 쪽의 길이" : "두 길이의 차"} ${m(fromBlue.score)}와 ${m(fromRed.score)}를 비교한다.`,
        `짧은 조각을 ${best.color} 끈에서 잘랐을 때의 길이 두 개를 구하지만 다른 방법은 살피지 않는다.`,
        longest
          ? `짧은 조각을 자르기 전 더 긴 ${useBlue ? "빨간" : "파란"} 끈을 그대로 남길 수 있고 어느 끈도 지금보다 길어질 수 없음을 설명한다.`
          : `남은 길이의 합은 같으므로 두 방법에서 짧게 남는 끈끼리 비교해 그 길이가 길수록 두 길이의 차가 작음을 설명한다.`,
        `두 끈이 남는 길이의 합만 비교하여 짧은 조각을 ${other.color} 끈에서 잘라도 결과가 같다고 본다.`,
      ),
    ],
  };
}

export const cordsFamily = medium({
  id: "reasoning-g4-cord-cuts",
  section: "2-1-4 대분수의 뺄셈",
  title: "두 끈을 자르고 남은 길이 비교하기",
  insight:
    "이어 붙일 수 없다는 조건으로 긴 조각을 자를 끈이 정해진다. 자연수 부분에서 하나를 가져와 남은 길이를 구한 뒤, 짧은 조각의 두 배치를 비교해야 한다.",
  cases: orders.map(cut),
  solve(content, figure) {
    const [b, info, r, p, relation, q, goal] = read(
      content,
      /^파란 끈은 \$([^$]{1,20})\$ m이고 (두 끈의 길이를 합하면|빨간 끈은) \$([^$]{1,20})\$ m이다\. 만들려는 긴 조각은 \$([^$]{1,20})\$ m이고 (두 조각의 길이를 합하면|두 조각의 길이 차는|짧은 조각은) \$([^$]{1,20})\$ m이다\.\n\n두 끈의 끝에서 긴 조각과 짧은 조각을 하나씩만 자른다\. 같은 끈에서 두 조각을 모두 잘라도 되지만 이어 붙일 수는 없다\. (한 가닥을 될 수 있는 대로 길게 남기려면|남은 두 끈의 길이 차를 가장 작게 하려면) 어느 끈에서 어떤 조각을 잘라야 하는지와 두 끈이 각각 얼마나 남는지 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    const {
      denominator: d,
      counts: [blue, totalOrRed, long, totalOrShort],
    } = readLengths(b, r, p, q);
    const red = info === "빨간 끈은" ? totalOrRed : totalOrRed - blue;
    check(red > 0);
    // Search both piece assignments without assuming which cord can
    // supply the longer piece. With fixed total left, the longest single
    // remnant is obtained at the greatest separation of the two lengths.
    const possible = [];
    for (let short = 1; short < long; short++) {
      const observed =
        relation === "짧은 조각은"
          ? short
          : relation.endsWith("차는")
            ? long - short
            : long + short;
      if (observed !== totalOrShort) continue;
      for (const big of ["파란", "빨간"] as const)
        for (const small of ["파란", "빨간"] as const) {
          const remains = { 파란: blue, 빨간: red };
          remains[big] -= long;
          remains[small] -= short;
          if (remains.파란 < 0 || remains.빨간 < 0) continue;
          possible.push({
            big,
            small,
            remains,
            delta: Math.abs(remains.파란 - remains.빨간),
          });
        }
    }
    check(possible.length > 0);
    possible.sort(
      (a, b) => (goal.startsWith("한 가닥") ? -1 : 1) * (a.delta - b.delta),
    );
    const { big, small, remains, delta } = possible[0];
    check(possible[1]?.delta !== delta);
    const order =
      big === small
        ? `두 조각 모두 ${small} 끈에서 자른다.`
        : `긴 조각은 ${big} 끈에서, 짧은 조각은 ${small} 끈에서 자른다.`;
    return `${order} 파란 끈은 $${fracLatex(remains.파란, d)}$ m, 빨간 끈은 $${fracLatex(remains.빨간, d)}$ m 남는다.`;
  },
});
