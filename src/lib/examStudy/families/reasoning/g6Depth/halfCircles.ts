import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";
import { cm, reduced, square } from "./measures";
import { printed } from "./print";

type Pattern = [
  line: "all" | "pair" | "rim",
  outside: boolean,
  leftShorter: boolean,
  length: number,
  area: number,
  wholeRadii: boolean,
];

const patterns: Pattern[] = [
  ["all", false, true, 56.52, 197.82, false],
  ["all", false, false, 50.24, 153.86, true],
  ["all", true, true, 43.96, 131.88, true],
  ["all", true, false, 62.8, 251.2, true],
  ["pair", false, true, 34.54, 304.58, true],
  ["pair", false, false, 50.24, 150.72, false],
  ["pair", true, true, 31.4, 31.4, true],
  ["pair", true, false, 28.26, 197.82, false],
  ["rim", false, true, 56.54, 34.54, true],
  ["rim", false, false, 61.68, 75.36, true],
  ["rim", true, true, 71.96, 141.3, true],
  ["rim", true, false, 30.84, 87.92, true],
];

const ac = "\\overline{\\mathrm{AC}}",
  cb = "\\overline{\\mathrm{CB}}";
const direction = (up: boolean) => (up ? "위" : "아래");
function circleCase([
  line,
  outside,
  leftShorter,
  length,
  area,
  wholeRadii,
]: Pattern): ReasoningCase {
  const measure = {
    all: "세 곡선을 이어 잰 무늬의 둘레",
    pair: "두 작은 반원의 곡선 길이의 합",
    rim: "지름을 포함한 큰 반원의 둘레",
  }[line];
  const place = outside ? "큰 원에서 무늬를 뺀 나머지" : "무늬";
  const order = `$${ac}${leftShorter ? "<" : ">"}${cb}$`;
  const scaled = Math.round(length * 100);
  const r = scaled / (line === "all" ? 628 : line === "pair" ? 314 : 514);
  const whole = r * r;
  const large = (whole * 157) / 100;
  const known = Math.round(area * 100) / 157;
  const actual = outside ? 2 * whole - known : known;
  const more = actual > whole;
  const offset = Math.abs(actual - whole);
  const lengthWork =
    line === "rim"
      ? `큰 반원의 곡선 길이는 지름에 $3.14$를 곱한 원주의 절반이므로 반지름에 $3.14$를 곱한 값이다. 지름까지 더한 둘레는 반지름의 $3.14+2=5.14$배이므로 큰 원의 반지름은 ${cm(`${length}\\div5.14=${r}`)}이다.`
      : `두 작은 반원의 지름을 더하면 큰 원의 지름이 된다. 각 곡선의 길이는 지름에 $3.14$를 곱하고 $2$로 나눈 값이므로 작은 두 곡선의 길이를 더하면 큰 반원의 곡선 길이와 같다. ${
          line === "all"
            ? `따라서 큰 원의 원주가 ${cm(length)}이고, 지름은 ${cm(`${length}\\div3.14=${2 * r}`)}, 반지름은 ${cm(`${2 * r}\\div2=${r}`)}이다.`
            : `큰 원의 원주는 ${cm(`${length}\\times2=${2 * length}`)}이므로 지름은 ${cm(`${2 * length}\\div3.14=${2 * r}`)}, 반지름은 ${cm(`${2 * r}\\div2=${r}`)}이다.`
        }`;
  const checkLength =
    line === "rim"
      ? `${r}\\times3.14+${2 * r}=${length}`
      : line === "pair"
        ? `${r}\\times3.14=${length}`
        : `${2 * r}\\times3.14=${length}`;
  const rows = range(1, Math.floor((r - 1) / 2)).map((x) => {
    const y = r - x;
    const sum = x * x + y * y,
      diff = y * y - x * x;
    const work = `반지름이 ${cm(x)}, ${cm(y)}이면 합은 $${x}\\times${x}+${y}\\times${y}=${sum}$, 차는 $${y}\\times${y}-${x}\\times${x}=${diff}$이다.`;
    const smallUp = more ? sum !== offset : sum === offset;
    const bigUp = !more;
    const [left, right, leftUp, rightUp] = leftShorter
      ? ([x, y, smallUp, bigUp] as const)
      : ([y, x, bigUp, smallUp] as const);
    const answer = `왼쪽 ${cm(2 * left)} ${direction(leftUp)}, 오른쪽 ${cm(2 * right)} ${direction(rightUp)}`;
    const check = `${whole}${leftUp ? "-" : "+"}${left * left}${rightUp ? "-" : "+"}${right * right}`;
    return {
      x,
      y,
      sum,
      diff,
      work,
      left,
      right,
      leftUp,
      rightUp,
      check,
      answer,
    };
  });
  const valid = rows.filter((row) => row.sum === offset || row.diff === offset);
  const answer = valid.map((row) => row.answer).join(" 또는 ");
  const small = valid[0];
  const compare = wholeRadii
      ? `작은 쪽 반지름은 ${cm(1)}부터 ${cm(rows.length)}까지이다. 두 반지름은 자연수이고 합이 ${cm(r)}이며 작은 쪽을 두 배 하면 ${cm(r)}보다 작아야 하기 때문이다. 각 짝에서 반지름을 두 번씩 곱한 수의 합과 차를 구한다.`
      : `두 반지름의 합이 ${cm(r)}이므로 작은 쪽을 늘리면 큰 쪽은 같은 만큼 줄어든다. 이때 큰 쪽의 넓이는 줄고 작은 쪽의 넓이는 늘어 차는 계속 작아진다.`,
    proof = wholeRadii
      ? []
      : [
          `합도 줄어든다. 반지름을 한 변으로 하는 정사각형 두 개를 생각한다. 한 변을 늘려 붙이는 부분은 폭이 같은 두 띠로 자를 수 있고, 띠의 길이는 늘리기 전과 후의 변의 길이이다. 줄여서 잘라 내는 부분도 같은 폭의 두 띠이다.`,
          `작은 쪽이 큰 쪽보다 짧은 동안에는 잘라 내는 두 띠가 각각 붙이는 두 띠보다 길다. 따라서 두 정사각형의 넓이의 합도 계속 작아진다. 합과 차가 각각 $${offset}$이 되는 짝을 하나씩 찾으면 다른 짝은 있을 수 없다. 우선 작은 반지름을 ${cm(1)}부터 ${cm(1)}씩 늘리며 합이 ${cm(r)}가 되는 짝을 차례로 비교한다.`,
        ];
  return printed({
    parameters: { line, outside, leftShorter, length, area, wholeRadii },
    branch:
      valid.length === 2
        ? "either-side"
        : small.leftUp === small.rightUp
          ? "same-side"
          : "opposite-sides",
    content:
      `큰 원의 수평인 지름의 왼쪽 끝을 $\\mathrm{A}$, 오른쪽 끝을 $\\mathrm{B}$라 하고 그 사이에 점 $\\mathrm{C}$를 찍었습니다. ${order}입니다. ` +
      `지름을 점 $\\mathrm{C}$에서 나눈 왼쪽과 오른쪽 선분을 각각 지름으로 하여 작은 반원을 하나씩 그립니다. 각각 지름의 위쪽이나 아래쪽을 고를 수 있습니다. ` +
      `큰 원의 위쪽 반원의 곡선과 두 작은 반원의 곡선으로 둘러싸인 부분을 무늬라고 합니다. ${measure}${line === "pair" ? "은" : "는"} ${cm(length)}이고 ${place}의 넓이는 ${square(area)}입니다. ` +
      `${wholeRadii ? "두 작은 반원의 반지름은 $\\mathrm{cm}$ 단위로 자연수입니다. " : ""}원주율은 $3.14$로 계산합니다. 왼쪽과 오른쪽 작은 반원의 지름과 방향을 짝지어 가능한 배치를 모두 쓰고, 다른 배치가 없는 까닭을 설명하세요.`,
    answer,
    steps: [
      `무늬가 큰 반원보다 얼마나 넓거나 좁은지 알아야 작은 반원들의 방향을 가릴 수 있다. 큰 반원의 넓이를 구하기 위해 먼저 길이 기록에서 큰 원의 반지름을 찾는다.`,
      lengthWork,
      `작은 두 지름의 합은 ${cm(2 * r)}이므로 두 반지름의 합은 ${cm(`${2 * r}\\div2=${r}`)}이다. 반원의 넓이는 반지름을 두 번 곱한 값에 $3.14\\div2=1.57$을 곱해 구한다. 큰 반원의 넓이는 ${square(`${r}\\times${r}\\times1.57=${large}`)}이다.`,
      `${outside ? `작은 두 반원은 모두 큰 원 안에 있다. 큰 원의 넓이는 ${square(`${large}\\times2=${2 * large}`)}이므로 무늬는 ${square(`${2 * large}-${area}=${(actual * 157) / 100}`)}이다.` : `주어진 ${square(area)}가 바로 무늬의 넓이이다.`} 큰 반원과 무늬의 넓이 차는 ${square(`${Math.max(large, (actual * 157) / 100)}-${Math.min(large, (actual * 157) / 100)}=${(offset * 157) / 100}`)}이다.`,
      `위쪽으로 그린 작은 반원은 큰 반원에서 빼고, 아래쪽으로 그린 반원은 더한다. 무늬가 큰 반원보다 ${more ? "넓으므로" : "좁으므로"} 두 작은 반원 중 더 큰 것은 ${direction(!more)}쪽에 있어야 한다. 더 작은 것까지 같은 쪽이면 두 넓이의 합이, 반대쪽이면 차가 이 넓이 차와 같다.`,
      `반지름을 $\\mathrm{cm}$ 단위로 놓고 두 넓이에 공통으로 곱한 $1.57$로 나누어 비교한다. 반지름을 각각 두 번 곱한 수의 합이나 차가 $${(offset * 157) / 100}\\div1.57=${offset}$이어야 한다.`,
      compare,
      ...proof,
      ...(wholeRadii ? rows : rows.slice(0, valid[valid.length - 1].x)).map(
        (row) => row.work,
      ),
      ...valid.map(
        ({ x, y, sum, left, right, leftUp, rightUp, check }) =>
          `${cm(x)}, ${cm(y)}인 짝은 ${sum === offset ? "합이" : "차가"} $${offset}$이므로 ${sum === offset ? "같은 쪽" : "서로 반대쪽"}에 그린다. ${order}이므로 왼쪽은 ${direction(leftUp)}쪽, 오른쪽은 ${direction(rightUp)}쪽이며 지름은 각각 ${cm(`${left}\\times2=${2 * left}`)}, ${cm(`${right}\\times2=${2 * right}`)}이다. ` +
          `반지름의 합은 ${cm(`${left}+${right}=${r}`)}이고 무늬의 넓이는 ${square(`(${check})\\times1.57=${(actual * 157) / 100}`)}${outside ? `이므로 나머지 넓이도 ${square(`${2 * large}-${(actual * 157) / 100}=${area}`)}` : ""}로 조건과 맞는다.`,
      ),
      `이렇게 찾은 배치에서 두 작은 반지름의 합은 ${cm(r)}이므로 ${measure}${line === "pair" ? "은" : "는"} ${cm(checkLength)}로 처음 기록과도 같다.`,
      `따라서 지름과 방향을 왼쪽부터 쓰면 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${measure} ${cm(length)}에서 큰 원의 반지름 ${cm(r)}를 구하고 두 작은 반지름의 합도 이와 같은 이유를 설명한다.`,
        partial: `지름이 더해진다는 점을 찾지만 ${cm(length)}를 큰 원의 반지름과 연결하지 못한다.`,
        alternative: `큰 원 지름의 길이를 기준으로 ${measure}${line === "pair" ? "이" : "가"} 그 길이의 $${line === "all" ? 3.14 : line === "pair" ? 1.57 : 2.57}$배임을 구해 ${cm(2 * r)}를 복원한다.`,
        error:
          line === "rim"
            ? `지름을 포함한 ${cm(length)}를 반원 곡선만의 길이로 쓴다.`
            : `${cm(length)}에 지름 ${cm(2 * r)}가 들어 있다고 본다.`,
      },
      {
        full: `큰 반원의 넓이 ${square(large)}와 무늬의 넓이를 비교하고 두 작은 반원 중 넓은 쪽의 방향을 ${direction(!more)}쪽으로 고정한 뒤 같은 쪽과 반대쪽의 합과 차를 구분한다.`,
        partial: `넓이 차 ${square((offset * 157) / 100)}를 구하지만 두 작은 반원을 어디에 놓을지 연결하지 못한다.`,
        alternative: `큰 원의 아래쪽 반원을 기준으로 무늬 밖의 넓이를 먼저 계산해 위와 아래가 서로 바뀔 때 더하고 빼는 부분을 짚는다.`,
        error: `위에 그린 작은 반원의 넓이도 큰 반원 ${square(large)}에 더한다고 본다.`,
      },
      {
        full: `반지름의 합 ${cm(r)}에서 ${wholeRadii ? "자연수인 짝을 모두 조사하여" : "합과 차가 각각 계속 줄어드는 이유를 밝혀"} $${offset}$에 맞는 배치를 모두 찾고 ${order}와 원래 넓이를 확인한다.`,
        partial: `반지름 ${cm(small.x)}, ${cm(small.y)}인 짝의 넓이는 확인하나 방향을 정하지 못하거나 다른 배치를 검토하지 않는다.`,
        alternative: `${wholeRadii ? "각 지름의 짝에 대해" : "합과 차로 찾은 두 짝에 대해 네 방향을 직접 대조하고 각 경우의 유일성을 보인 뒤"} 작은 두 반원의 넓이를 각각 구해 실제로 더하거나 빼서 비교한다.`,
        error: `${order}를 놓쳐 왼쪽 지름을 ${cm(2 * small.right)}, 오른쪽 지름을 ${cm(2 * small.left)}로 뒤바꾼다.`,
      },
    ],
  });
}

export const halfCircles: ReasoningFamily = {
  id: "reasoning-g6-three-semicircles",
  grade: "초6",
  section: "2-5-4 원의 넓이 구하는 방법 알아보기",
  difficulty: "심화상",
  title: "세 반원이 둘러싼 무늬의 안과 밖",
  insight:
    "작은 반원의 방향을 바꾸어도 곡선 길이는 유지되지만 넓이는 더하거나 빼야 한다. 넓이의 합과 차를 모두 조사하고 같은 조건에 맞는 다른 배치까지 확인해야 한다.",
  cases: patterns.map(circleCase),
  solve(content, figure) {
    const [order, measure, len, scope, size, integer] = readPrompt(
      content,
      /^큰 원의 수평인 지름의 왼쪽 끝을 \$\\mathrm\{A\}\$, 오른쪽 끝을 \$\\mathrm\{B\}\$라 하고 그 사이에 점 \$\\mathrm\{C\}\$를 찍었습니다\. \$\\overline\{\\mathrm\{AC\}\}([<>])\\overline\{\\mathrm\{CB\}\}\$입니다\. 지름을 점 \$\\mathrm\{C\}\$에서 나눈 왼쪽과 오른쪽 선분을 각각 지름으로 하여 작은 반원을 하나씩 그립니다\. 각각 지름의 위쪽이나 아래쪽을 고를 수 있습니다\. 큰 원의 위쪽 반원의 곡선과 두 작은 반원의 곡선으로 둘러싸인 부분을 무늬라고 합니다\. (세 곡선을 이어 잰 무늬의 둘레는|두 작은 반원의 곡선 길이의 합은|지름을 포함한 큰 반원의 둘레는) \$([1-9]\d{0,2}(?:\.\d{1,2})?)\\,\\mathrm\{cm\}\$이고 (큰 원에서 무늬를 뺀 나머지|무늬)의 넓이는 \$([1-9]\d{0,2}(?:\.\d{1,2})?)\\,\\mathrm\{cm\}\^2\$입니다\. (두 작은 반원의 반지름은 \$\\mathrm\{cm\}\$ 단위로 자연수입니다\. )?원주율은 \$3\.14\$로 계산합니다\. 왼쪽과 오른쪽 작은 반원의 지름과 방향을 짝지어 가능한 배치를 모두 쓰고, 다른 배치가 없는 까닭을 설명하세요\.$/,
      figure,
    );
    // Independent inverse: recover the diameter difference from each area
    // interpretation. Values are in hundredths, with a common denominator
    // for R² and area / 1.57. No assumption that a radius is integral
    // unless it is explicitly in the question.
    const l = Math.round(+len * 100),
      factor = measure.startsWith("세")
        ? 628
        : measure.startsWith("두")
          ? 314
          : 514;
    const unit = factor * 157;
    const base = l * l * 157,
      record = Math.round(+size * 100) * factor * factor;
    const target = scope === "무늬" ? record : 2 * base - record;
    if (target <= 0 || target >= 2 * base || target === base)
      throw new Error("무늬의 넓이와 방향을 확인하세요.");
    const delta = Math.abs(target - base);
    const largerUp = target < base,
      leftSmall = order === "<";
    const results: { small: number; value: string }[] = [];
    function take(small: number, big: number, den: number, same: boolean) {
      if (
        small <= 0 ||
        small >= big ||
        (integer && (small % (2 * den) !== 0 || big % (2 * den) !== 0))
      )
        return;
      const side = same === largerUp ? "위" : "아래";
      const largeSide = largerUp ? "위" : "아래";
      const first = cm(reduced(leftSmall ? small : big, den));
      const last = cm(reduced(leftSmall ? big : small, den));
      results.push({
        small: small / den,
        value: `왼쪽 ${first} ${leftSmall ? side : largeSide}, 오른쪽 ${last} ${leftSmall ? largeSide : side}`,
      });
    }
    // Opposite sides: y²-x² = R(y-x). Same side: (y-x)² = 2(x²+y²)-R².
    take(base - delta, base + delta, l * unit, false);
    if (2 * delta > base) {
      const offset = Math.sqrt((2 * delta - base) * 157);
      if (Number.isInteger(offset))
        take(l * 157 - offset, l * 157 + offset, unit, true);
      else if (!integer)
        throw new Error("초등 과정에서 길이를 정확히 나타낼 수 없습니다.");
    }
    return requireResults(results)
      .sort((a, b) => a.small - b.small)
      .map((item) => item.value)
      .join(" 또는 ");
  },
};
