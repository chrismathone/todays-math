import { cm, square } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";
import { readPrompt } from "../upper/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Reading = [side: number, inside: number, edge: number];
type Paper = [big: Reading, hole: Reading, unit: number];
const papers: Paper[] = [
  [[2, 119, 54], [3, 9, 16], 8],
  [[3, 36, 34], [1, 44, 36], 12],
  [[3, 48, 38], [2, 13, 22], 15],
  [[3, 26, 26], [1, 20, 28], 20],
  [[2, 68, 42], [1, 6, 18], 5],
  [[2, 88, 44], [1, 10, 18], 10],
  [[3, 43, 32], [2, 16, 22], 50],
  [[2, 110, 52], [3, 6, 18], 50],
  [[3, 30, 30], [1, 26, 28], 10],
  [[2, 112, 52], [1, 16, 24], 8],
  [[2, 92, 48], [1, 6, 16], 12],
  [[3, 38, 32], [2, 14, 20], 20],
];
const reply = (values: number[], error: number) =>
  `적을 수 있는 넓이 ${values.map(square).join(" 또는 ")}, 가장 큰 차이 ${square(error)}`;

function estimate([big, hole, unit]: Paper): ReasoningCase {
  function read(label: string, [side, inside, edge]: Reading) {
    const area = side * side,
      lower = inside * area,
      upper = (inside + edge) * area;
    return {
      lower,
      upper,
      given: `${label} 원은 한 변이 ${cm(side)}인 모눈에서 안쪽 $${inside}$칸, 걸친 곳 $${edge}$칸이다.`,
      text: `${label} 원의 모눈 한 칸은 ${square(`${side}\\times${side}=${area}`)}이다. 안쪽만 세면 ${square(`${inside}\\times${area}=${lower}`)}이고 걸친 칸까지 세면 $${inside}+${edge}=${inside + edge}$칸이므로 ${square(`${inside + edge}\\times${area}=${upper}`)}이다.`,
    };
  }
  const outer = read("큰", big),
    inner = read("작은", hole);
  const low = outer.lower - inner.upper,
    high = outer.upper - inner.lower;
  const middle = (low + high) / 2,
    k = Math.floor(middle / unit);
  const left = k * unit,
    right = left + unit;
  const fromLeft = high - left,
    fromRight = right - low;
  const best = Math.min(fromLeft, fromRight);
  const winners = [left, right].filter(
    (x) => Math.max(x - low, high - x) === best,
  );
  const answer = reply(winners, best);
  const verdict =
    fromLeft === fromRight
      ? `두 경우 모두 가장 큰 차이가 ${square(best)}로 같다.`
      : `$${best}<${Math.max(fromLeft, fromRight)}$이므로 ${square(winners[0])}를 적을 때 가장 큰 차이가 더 작다.`;
  return printed({
    parameters: { big, hole, unit },
    branch:
      fromLeft === fromRight
        ? "두 수가 똑같이 가까움"
        : fromLeft < fromRight
          ? "작은 수가 더 가까움"
          : "큰 수가 더 가까움",
    content: `큰 원 모양 종이 안에서 작은 원 하나를 오려 냈다. 두 원을 따로 정사각형 모눈에 옮겨 원 안에 온전히 든 칸과 테두리가 칸 안을 지나는 칸을 세었다. ${outer.given} ${inner.given}\n\n각 원에서 안쪽 칸만 센 넓이부터 걸친 칸까지 모두 센 넓이까지 양 끝을 포함한 어떤 값이든 어림값으로 쓸 수 있다. 남은 종이의 넓이는 큰 원의 어림값에서 작은 원의 어림값을 빼서 구한다. 안내판에는 ${square(unit)}의 자연수 배를 하나 적는다. 남은 넓이의 모든 어림값과 비교했을 때 가장 큰 차이를 최대한 줄이려면 무엇을 적어야 하는지 모두 구하시오. 그때의 가장 큰 차이와 그렇게 되는 까닭도 쓰시오.`,
    answer,
    steps: [
      `안쪽 칸은 원 안에 모두 들어가고 걸친 칸까지 모으면 원을 완전히 덮는다. 두 원에 쓴 모눈의 크기가 다르므로 칸 수를 바로 빼지 않고 각각 넓이로 바꾼다.`,
      outer.text,
      inner.text,
      `남은 넓이를 가장 작게 어림하려면 큰 원은 가장 작게, 빼는 작은 원은 가장 크게 어림한다. 따라서 ${square(`${outer.lower}-${inner.upper}=${low}`)}이다. 반대로 고르면 가장 크게 어림한 ${square(`${outer.upper}-${inner.lower}=${high}`)}가 된다. 둘 다 규칙에서 허용하는 선택이다.`,
      `남은 넓이의 어림값이 안내판의 수보다 작으면 ${square(low)}까지 작아질 때 차이가 가장 크다. 안내판의 수보다 크면 ${square(high)}까지 커질 때 차이가 가장 크다. 두 끝을 모두 고를 수 있으므로 양 끝과의 차이 중 더 큰 쪽을 살피면 된다.`,
      `양 끝에서 똑같이 떨어진 넓이는 ${square(`(${low}+${high})\\div2=${middle}`)}이다. 이보다 작게 적으면 ${square(high)}까지가 더 멀고, 크게 적으면 ${square(low)}까지가 더 멀다. 가운데에 가까워질수록 더 먼 쪽까지의 차이가 줄어든다.`,
      `$${middle}=${unit}\\times${k}+${middle - left}$이므로 가운데를 사이에 둔 두 수는 ${square(`${unit}\\times${k}=${left}`)}와 ${square(`${unit}\\times${k + 1}=${right}`)}이다.`,
      `${square(left)}를 적으면 양 끝과의 차이는 ${square(`${left}-${low}=${left - low}`)}, ${square(`${high}-${left}=${fromLeft}`)}이다. 더 큰 차이는 ${square(fromLeft)}이다.`,
      `${square(right)}를 적으면 양 끝과의 차이는 ${square(`${right}-${low}=${fromRight}`)}, ${square(`${high}-${right}=${high - right}`)}이다. 더 큰 차이는 ${square(fromRight)}이다. ${verdict}`,
      `${square(`${left}-${unit}=${left - unit}`)}를 적으면 ${square(high)}와의 차이가 ${square(`${fromLeft}+${unit}=${fromLeft + unit}`)}이고 ${square(`${right}+${unit}=${right + unit}`)}를 적으면 ${square(low)}와의 차이가 ${square(`${fromRight}+${unit}=${fromRight + unit}`)}이다. 더 멀어지면 이 차이가 더 커지므로 다른 답은 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `한 칸의 넓이 ${square(big[0] * big[0])}와 ${square(hole[0] * hole[0])}를 구분하고 두 원의 안쪽과 걸친 칸을 세어 각 범위를 구한다.`,
        partial: `큰 원의 안쪽 칸만 센 넓이 ${square(outer.lower)}를 구한다.`,
        alternative: `큰 원에서 걸친 칸 전체 넓이 ${square(outer.upper - outer.lower)}와 작은 원에서 걸친 칸 전체 넓이 ${square(inner.upper - inner.lower)}를 구해 각각 안쪽 넓이에 더한다.`,
        error: `작은 원에서도 큰 원의 모눈 한 칸 넓이 ${square(big[0] * big[0])}를 곱한다.`,
      },
      {
        full: `빼는 넓이를 반대로 골라 남은 종이에서 ${square(low)}와 ${square(high)}가 양 끝이고 두 값이 모두 가능함을 밝힌다.`,
        partial: `두 값 가운데 ${square(low)}를 만드는 선택을 설명한다.`,
        alternative: `두 안쪽 넓이의 차 ${square(outer.lower - inner.lower)}에서 작은 원의 걸친 칸 넓이만큼 빼거나 큰 원의 걸친 칸 넓이만큼 더한다.`,
        error: `큰 원과 작은 원을 모두 가장 크게 어림한 차 ${square(outer.upper - inner.upper)}를 가장 큰 값이라고 본다.`,
      },
      {
        full: `먼 쪽 끝에서 가장 큰 차이가 생기는 까닭을 밝히고 가운데인 ${square(middle)}를 사이에 둔 ${square(left)}와 ${square(right)}로 좁힌다.`,
        partial: `두 끝과의 차이가 같은 ${square(middle)}를 구한다.`,
        alternative: `가장 큰 차이가 ${square(best)} 이하라면 적을 수 있는 수가 ${square(high - best)} 이상 ${square(low + best)} 이하임을 확인하고 이 사이의 ${square(unit)} 단위 후보를 모두 고른다.`,
        error: `가운데인 ${square(middle)}가 ${square(unit)}의 배수인지 확인하지 않고 그대로 적는다.`,
      },
      {
        full: `두 후보의 더 큰 차이 ${square(fromLeft)}와 ${square(fromRight)}를 비교하고 다른 배수의 차이는 더 커짐을 확인해 ${answer}를 얻는다.`,
        partial: `${square(left)}에서 양 끝과의 차이를 모두 구한다.`,
        alternative: `차이를 ${square(best)}보다 더 줄이려면 ${square(high - best)}보다 크고 ${square(low + best)}보다 작은 수를 적어야 하지만 그 사이에 허용된 배수가 없음을 보인다.`,
        error: `두 후보에서 가까운 끝까지의 차이만 골라 ${square(Math.min(left - low, high - right))}라고 쓴다.`,
      },
    ],
  });
}
export const cutout: ReasoningFamily = {
  id: "reasoning-g6-reach-cutout",
  grade: "초6",
  difficulty: "심화상",
  section: "2-5-3 원의 넓이 어림하기",
  title: "작은 원을 오려 낸 종이의 안내판",
  insight:
    "두 원에서 안쪽 칸만 센 넓이와 걸친 칸까지 모두 센 넓이를 반대로 골라 남는 넓이의 양 끝을 찾는다. 두 끝에서 모두 가까운 수를 주어진 단위에 맞게 골라야 한다.",
  cases: papers.map(estimate),
  solve(content, figure) {
    const [s, a, b, t, c, d, step] = readPrompt(
      content,
      /^큰 원 모양 종이 안에서 작은 원 하나를 오려 냈다\. 두 원을 따로 정사각형 모눈에 옮겨 원 안에 온전히 든 칸과 테두리가 칸 안을 지나는 칸을 세었다\. 큰 원은 한 변이 \$([1-9])\\,\\mathrm\{cm\}\$인 모눈에서 안쪽 \$([1-9]\d{0,2})\$칸, 걸친 곳 \$([1-9]\d?)\$칸이다\. 작은 원은 한 변이 \$([1-9])\\,\\mathrm\{cm\}\$인 모눈에서 안쪽 \$([1-9]\d{0,2})\$칸, 걸친 곳 \$([1-9]\d?)\$칸이다\.\n\n각 원에서 안쪽 칸만 센 넓이부터 걸친 칸까지 모두 센 넓이까지 양 끝을 포함한 어떤 값이든 어림값으로 쓸 수 있다\. 남은 종이의 넓이는 큰 원의 어림값에서 작은 원의 어림값을 빼서 구한다\. 안내판에는 \$([1-9]\d?)\\,\\mathrm\{cm\}\^2\$의 자연수 배를 하나 적는다\. 남은 넓이의 모든 어림값과 비교했을 때 가장 큰 차이를 최대한 줄이려면 무엇을 적어야 하는지 모두 구하시오\. 그때의 가장 큰 차이와 그렇게 되는 까닭도 쓰시오\.$/,
      figure,
    ).map(Number);
    const candidates = [a, a + b].flatMap((outer) =>
      [c, c + d].map((inner) => outer * s * s - inner * t * t),
    );
    if (Math.min(...candidates) <= 0)
      throw Error("두 원에서 어림한 넓이를 확인하세요.");
    const hits: number[] = [];
    let best = Infinity;
    // Try all display values up to the first one at or above all four differences.
    // A larger display value is farther away for every possible reading.
    const last = Math.ceil(Math.max(...candidates) / step) * step;
    for (let shown = step; shown <= last; shown += step) {
      const cost = Math.max(
        ...candidates.map((area) => Math.abs(area - shown)),
      );
      if (cost < best) {
        hits.length = 0;
        best = cost;
      }
      if (cost === best) hits.push(shown);
    }
    return reply(hits, best);
  },
};
