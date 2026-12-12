import type { ReasoningCase, ReasoningFamily } from "../types";
import { length, nonempty, point, quadrilaterals, read } from "./shared";

type Edge = "왼쪽" | "위쪽";
type Cutting = readonly [
  width: number,
  height: number,
  cuts: 3 | 4,
  guide: "가로" | "세로" | "긴 변" | "짧은 변",
  rule: "left" | "equal" | "balanced" | "other" | "one-pair" | "two-sizes",
  specified?: number,
];
const papers: readonly Cutting[] = [
  [5, 8, 3, "가로", "left", 2],
  [9, 4, 3, "가로", "equal", 1],
  [6, 11, 3, "짧은 변", "left", 1],
  [7, 5, 3, "긴 변", "equal", 1],
  [8, 3, 4, "가로", "balanced"],
  [4, 11, 4, "가로", "other"],
  [6, 7, 4, "가로", "one-pair"],
  [12, 5, 4, "가로", "two-sizes"],
  [8, 9, 4, "짧은 변", "other"],
  [10, 3, 4, "긴 변", "balanced"],
  [7, 4, 4, "긴 변", "one-pair"],
  [6, 13, 4, "짧은 변", "two-sizes"],
];

const pair = (w: number, h: number) => `$(${w}, ${h})$`;
const cm = (n: number) => `$${n}\\,\\mathrm{cm}$`;

function make([
  width,
  height,
  cuts,
  guide,
  rule,
  specified,
]: Cutting): ReasoningCase {
  const fromLast = guide === "긴 변" || guide === "짧은 변";
  const horizontal = fromLast
    ? guide === "긴 변"
      ? height > width
      : height < width
    : guide === "가로";
  const fixed: Edge = horizontal ? "왼쪽" : "위쪽";
  const position = fromLast ? "마지막" : "첫 번째";
  const lead = fromLast
    ? `마지막에 잘라 낸 정사각형의 한 변은 남은 직사각형의 ${guide}과 길이가 같습니다.`
    : `처음에는 ${horizontal ? "가로가 세로" : "세로가 가로"}보다 깁니다.`;
  const infer = fromLast
    ? `남은 직사각형의 가로는 ${cm(width)}, 세로는 ${cm(height)}이다. ${guide}은 ${horizontal ? "세로" : "가로"}이므로 마지막 정사각형의 한 변은 ${cm(horizontal ? height : width)}이다. 이 변을 맞대려면 ${fixed}에 붙여야 한다. 따라서 마지막에는 ${fixed}에서 잘랐다.`
    : `처음에는 ${horizontal ? "가로" : "세로"}가 더 길어 반드시 ${fixed}에서 자른다.`;
  const leftOnly = rule === "left" || rule === "balanced" || rule === "other";
  const times =
    specified ??
    (rule === "balanced"
      ? cuts / 2
      : rule === "other"
        ? horizontal
          ? cuts - 1
          : 1
        : rule === "two-sizes"
          ? cuts - 2
          : 1);
  const constraint = {
    left: `왼쪽에서 자른 것은 모두 ${times}번입니다.`,
    equal: `바로 앞에서 잘라 낸 정사각형과 한 변의 길이가 같은 때가 모두 ${times}번입니다.`,
    balanced: "왼쪽과 위쪽에서 자른 횟수가 같습니다.",
    other: `${fromLast ? "마지막" : "처음"}과 다른 쪽에서 자른 것은 딱 한 번입니다.`,
    "one-pair":
      "잘라 낸 정사각형 중 한 변의 길이가 같은 두 개를 고르는 방법은 딱 한 가지입니다.",
    "two-sizes": "잘라 낸 정사각형의 한 변의 길이는 서로 다른 두 가지입니다.",
  }[rule];
  // In every selected problem one of the two decisions occurs just once in
  // the remaining cuts. Its position generates all orders without repetitions.
  const yes = leftOnly ? times - Number(horizontal) : times;
  const no = cuts - 1 - yes;
  if (Math.min(yes, no) !== 1)
    throw new Error("자르는 순서를 다시 확인하세요.");
  const single = yes === 1;
  const rare = leftOnly
    ? single
      ? "왼쪽에서 자르는"
      : "위쪽에서 자르는"
    : single
      ? `바로 ${fromLast ? "다음" : "앞"} 차례와 같은 쪽에서 자르는`
      : `바로 ${fromLast ? "다음" : "앞"} 차례와 다른 쪽에서 자르는`;
  const trials = Array.from({ length: cuts - 1 }, (_, i) => {
    const order: Edge[] = [fixed];
    for (let n = 1; n < cuts; n++) {
      const choose = (n === i + 1) === single;
      const left = leftOnly ? choose : choose === (order[n - 1] === "왼쪽");
      order.push(left ? "왼쪽" : "위쪽");
    }
    if (fromLast) order.reverse();
    let w = width,
      h = height;
    const backwards: string[] = [],
      forwards: string[] = [];
    const sides: number[] = [];
    for (const edge of [...order].reverse()) {
      const left = edge === "왼쪽";
      const short = left ? h : w,
        long = left ? w : h;
      if (left) w += h;
      else h += w;
      backwards.push(
        `${edge}에 붙이면 ${left ? "가로" : "세로"}가 $${long}+${short}=${long + short}$이 되어 ${pair(w, h)}`,
      );
      forwards.unshift(`$${long + short}-${short}=${long}$`);
      sides.unshift(short);
    }
    const label = order.join(", ");
    const result = pair(w, h);
    const reason = leftOnly
      ? `왼쪽에서 ${times}번, 위쪽에서 ${cuts - times}번 잘랐다.`
      : rule === "two-sizes"
        ? `서로 다른 길이는 ${[...new Set(sides)].join(", ")} 두 가지이다.`
        : rule === "one-pair"
          ? `길이가 ${sides.find((s, i) => i > 0 && s === sides[i - 1])}인 두 개만 짝이 된다.`
          : `연달아 같은 길이가 나온 때가 ${times}번이다.`;
    return {
      w,
      h,
      result,
      label,
      reconstruct: `자른 순서가 ${label}일 때 거꾸로 붙인다. ${backwards.join("이다. ")}이다.`,
      check: `${result}에서 잘라 낸 정사각형의 한 변은 차례로 ${sides.map((n) => `$${n}$`).join(", ")}이다. ${reason} 긴 변에서 뺀 결과는 차례로 ${forwards.join(", ")}이므로 ${pair(width, height)}만 남는다.`,
    };
  });
  const answer = trials
    .map((t) => t.result)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .join(", ");
  const explanation = leftOnly
    ? (rule === "balanced"
        ? `두 쪽에서 같은 횟수로 잘랐으므로 각각 $${cuts}\\div2=2$번이다. `
        : rule === "other"
          ? `${fromLast ? "마지막" : "처음"}과 다른 쪽은 한 번이므로 ${fixed}에서 자른 횟수는 $${cuts}-1=${cuts - 1}$번이다. `
          : "") +
      `${position}에 ${fixed}에서 잘랐으므로 남은 $${cuts}-1=${cuts - 1}$번은 왼쪽 ${yes}번과 위쪽 ${no}번이다.`
    : "같은 쪽에서 또 자르면 정사각형 한 변으로 쓰는 길이는 그대로이다. 자르는 쪽이 바뀌면 방금 줄어든 변이 더 짧아져 그 변을 쓰므로 정사각형의 한 변도 짧아진다. " +
      (rule === "two-sizes"
        ? "한 변이 짧아진 다음에는 그전의 긴 길이로 돌아갈 수 없다. 서로 다른 길이가 두 가지이려면 자르는 쪽이 정확히 한 번 바뀌어야 한다. "
        : rule === "one-pair"
          ? "같은 길이는 연달아 나올 수밖에 없다. 세 개가 같거나 같은 짝이 두 쌍이면 고르는 방법이 한 가지를 넘으므로 같은 쪽에서 연달아 자르는 때가 한 번뿐이다. "
          : "") +
      `따라서 이웃한 두 차례를 비교하는 $${cuts}-1=${cuts - 1}$번 중 같은 쪽에서 자르는 때는 ${yes}번이고 쪽이 바뀌는 때는 $${cuts - 1}-${yes}=${no}$번이다.`;
  const sample = trials[0];
  return {
    parameters: {
      width,
      height,
      cuts,
      guide,
      rule,
      ...(specified ? { times: specified } : {}),
    },
    branch: leftOnly ? "number-on-left" : "successive-equal-sides",
    content: `직사각형 ${point("ABCD")}의 꼭짓점을 왼쪽 위부터 시계 방향으로 적었습니다. ${lead} 종이를 돌리지 않고, 매번 짧은 변 전체를 한 변으로 하는 정사각형 하나를 잘라 냅니다. 가로가 더 길면 왼쪽에서, 세로가 더 길면 위쪽에서 자릅니다. ${cuts}번 잘랐습니다. ${constraint} 남은 직사각형에서 점 ${point("C")}의 바로 왼쪽 꼭짓점은 ${point("Q")}, 바로 위 꼭짓점은 ${point("P")}이고 ${length("QC")}는 ${cm(width)}, ${length("PC")}는 ${cm(height)}입니다. 처음의 ${length("AB")}와 ${length("BC")}를 이 순서로 짝지어 $\\mathrm{cm}$ 단위로 가능한 경우를 모두 쓰고 까닭을 설명하세요.`,
    answer,
    steps: [
      `남은 종이는 직사각형이다. 직사각형은 마주 보는 두 변의 길이가 같고 정사각형은 네 변의 길이가 같다. 잘라 낸 정사각형을 왼쪽에 다시 붙일 때에는 남은 세로만큼 가로가 늘고, 위쪽에 붙일 때에는 남은 가로만큼 세로가 는다.`,
      `${infer} ${explanation}`,
      `${fromLast && !leftOnly ? "마지막부터 거꾸로 보아도 이웃한 두 차례가 같은 쪽인지 다른 쪽인지는 바뀌지 않는다. " : ""}남은 차례 중 ${rare} 때가 한 번뿐이다. 이 한 번을 ${fromLast ? `${cuts === 3 ? "둘째" : "셋째"}부터 첫째` : `둘째부터 ${cuts === 3 ? "셋째" : "넷째"}`}까지 차례로 놓으면 나머지도 모두 정해지므로 자르는 순서는 ${cuts - 1}가지이다.`,
      `길이는 모두 $\\mathrm{cm}$ 단위로 쓰고 가로, 세로 순으로 나타낸다. 마지막 가로와 세로는 ${length("QC")}, ${length("PC")}이므로 ${pair(width, height)}에서 시작한다. 붙이는 순서는 자른 순서와 거꾸로이다.`,
      ...trials.map((t) => t.reconstruct),
      `붙인 쪽은 원래의 길이에 다른 변의 길이까지 더해졌으므로 반드시 더 길다. 따라서 거꾸로 붙인 순서를 되짚어 자를 때마다 실제로 긴 쪽에서 짧은 변만큼 뺄 수 있다.`,
      ...trials.map((t) => t.check),
      `처음 가로는 ${length("AB")}, 세로는 ${length("BC")}이므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${position}에 ${fixed}에서 자른 까닭을 밝히고 남은 차례 중 ${rare} 때를 한 번 정하면 ${cuts - 1}가지 순서가 빠짐없음을 설명한다.`,
        partial: `${sample.label} 순서가 조건에 맞음을 확인한다.`,
        alternative: `${position}에 자른 쪽을 ${fixed}으로 고정하고 남은 ${cuts - 1}번을 왼쪽과 위쪽으로 나누어 하나씩 적어 ${leftOnly ? "왼쪽에서 자른 횟수" : "같은 쪽이 연달아 나온 횟수"}가 ${times}번인 줄을 남긴다.`,
        error: leftOnly
          ? `${position}에 ${fixed}에서 잘라야 하는데도 방향을 마음대로 골라 왼쪽이 ${times}번인 경우를 모두 센다.`
          : `같은 길이의 정사각형이 두 개 이어질 때 바로 앞과 같은 때를 두 번으로 센다.`,
      },
      {
        full: `마지막 ${pair(width, height)}에서 직사각형의 마주 보는 변과 정사각형의 같은 변을 이용해 각 순서를 거꾸로 복원한다.`,
        partial: `한 번 되붙이면 늘어난 변의 길이가 ${cm(width + height)}임을 구한다.`,
        alternative: `${cm(width)}, ${cm(height)} 길이의 종이띠를 가로와 세로에 놓고 정사각형이 붙는 쪽에 맞는 띠를 이어 붙여 전체 길이를 구한다.`,
        error: `${pair(width, height)}에서 왼쪽에 정사각형을 붙이면 가로가 ${cm(2 * width)}가 된다고 본다.`,
      },
      {
        full: `${answer}에서 각각 원래 순서대로 잘라 보아 ${pair(width, height)}가 남고 자른 횟수와 방향이 맞음을 확인한다.`,
        partial: `처음이 ${sample.result}일 때만 여러 번 잘라 확인한다.`,
        alternative: `각 순서에서 잘라 낸 정사각형의 한 변을 왼쪽과 위쪽으로 나누어 더하고 남은 가로 ${width}, 세로 ${height}와 합해 원래 길이를 대조한다.`,
        error: `조건에 맞는 순서가 ${cuts - 1}가지인데 ${sample.result} 한 가지만 제시한다.`,
      },
    ],
  };
}

export const restoreRectangle: ReasoningFamily = {
  id: "reasoning-g4-restore-rectangle",
  grade: "초4",
  section: quadrilaterals,
  title: "잘라 낸 정사각형을 거꾸로 붙이기",
  difficulty: "심화상",
  insight:
    "남은 직사각형의 변이 떼어 낸 정사각형의 한 변이 된다. 어느 길이가 그대로였는지 따져 자르는 순서를 모두 구하고 각 순서를 거꾸로 따라간다.",
  cases: papers.map(make),
  solve(content, figure) {
    const [long, finalSide, count, rule, repeats, lastW, lastH] = read(
      content,
      figure,
      /^직사각형 \$\\mathrm\{ABCD\}\$의 꼭짓점을 왼쪽 위부터 시계 방향으로 적었습니다\. (?:처음에는 (가로가 세로|세로가 가로)보다 깁니다|마지막에 잘라 낸 정사각형의 한 변은 남은 직사각형의 (긴 변|짧은 변)과 길이가 같습니다)\. 종이를 돌리지 않고, 매번 짧은 변 전체를 한 변으로 하는 정사각형 하나를 잘라 냅니다\. 가로가 더 길면 왼쪽에서, 세로가 더 길면 위쪽에서 자릅니다\. \$([34])\$번 잘랐습니다\. ((?:왼쪽에서 자른 것은|바로 앞에서 잘라 낸 정사각형과 한 변의 길이가 같은 때가) 모두 \$([1-4])\$번입니다|왼쪽과 위쪽에서 자른 횟수가 같습니다|(?:처음|마지막)과 다른 쪽에서 자른 것은 딱 한 번입니다|잘라 낸 정사각형 중 한 변의 길이가 같은 두 개를 고르는 방법은 딱 한 가지입니다|잘라 낸 정사각형의 한 변의 길이는 서로 다른 두 가지입니다)\. 남은 직사각형에서 점 \$\\mathrm\{C\}\$의 바로 왼쪽 꼭짓점은 \$\\mathrm\{Q\}\$, 바로 위 꼭짓점은 \$\\mathrm\{P\}\$이고 \$\\overline\{\\mathrm\{QC\}\}\$는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, \$\\overline\{\\mathrm\{PC\}\}\$는 \$([1-9]\d?)\\,\\mathrm\{cm\}\$입니다\. 처음의 \$\\overline\{\\mathrm\{AB\}\}\$와 \$\\overline\{\\mathrm\{BC\}\}\$를 이 순서로 짝지어 \$\\mathrm\{cm\}\$ 단위로 가능한 경우를 모두 쓰고 까닭을 설명하세요\.$/,
    );
    // Every cut leaves one side unchanged and shortens the other by that
    // integer length. The longest possible previous side is at most twice
    // the current maximum. Try all originals in that bound, cutting forwards.
    const cuts = Number(count),
      width = Number(lastW),
      height = Number(lastH);
    const bound = Math.max(width, height) * 2 ** cuts;
    if (finalSide && width === height)
      throw new Error("마지막에 남은 두 변을 구별할 수 없습니다.");
    const horizontal = long?.startsWith("가로");
    const answers: string[] = [];
    for (let x = 1; x <= bound; x++)
      for (let y = 1; y <= bound; y++) {
        if (x === y || (long && x > y !== horizontal)) continue;
        let w = x,
          h = y,
          previous = 0,
          equal = 0,
          run = 0,
          pairs = 0,
          left = 0,
          lastLeft = false;
        for (let step = 0; step < cuts; step++) {
          if (w === h) {
            w = 0;
            break;
          }
          const size = Math.min(w, h);
          lastLeft = w > h;
          if (lastLeft) {
            w -= size;
            left++;
          } else h -= size;
          if (previous === size) {
            equal++;
            run++;
            pairs += run;
          } else run = 0;
          previous = size;
        }
        if (w !== width || h !== height) continue;
        if (
          finalSide &&
          previous !== (finalSide === "긴 변" ? Math.max(w, h) : Math.min(w, h))
        )
          continue;
        const correct = rule.startsWith("왼쪽과")
          ? left === cuts - left
          : rule.startsWith("처음과")
            ? (x > y ? cuts - left : left) === 1
            : rule.startsWith("마지막과")
              ? (lastLeft ? cuts - left : left) === 1
              : rule.includes("고르는")
                ? pairs === 1
                : rule.includes("두 가지")
                  ? cuts - equal === 2
                  : (rule.startsWith("왼쪽") ? left : equal) ===
                    Number(repeats);
        if (correct) answers.push(pair(x, y));
      }
    return nonempty(answers).join(", ");
  },
};
