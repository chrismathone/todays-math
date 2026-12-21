import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt } from "../upper/shared";
import { cm, cubic, reduced, square } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";

type Change = [
  wider: boolean,
  width: number,
  sideVolume: number,
  deeper: boolean,
  depth: number,
  frontVolume: number,
  comparison: "처음" | "가로" | "세로",
  difference: number,
  increased?: boolean,
];

const changes: Change[] = [
  [true, 2, 72, true, 3, 84, "처음", 180],
  [false, 2, 60, true, 3, 72, "처음", 6, false],
  [true, 3, 150, false, 2, 90, "처음", 30, true],
  [false, 3, 84, false, 2, 88, "처음", 148],
  [true, 3, 126, true, 2, 120, "가로", 156],
  [false, 2, 96, true, 4, 144, "가로", 112],
  [true, 4, 108, false, 3, 108, "가로", 144],
  [false, 2, 110, false, 3, 120, "가로", 90],
  [true, 2, 66, true, 4, 84, "세로", 90],
  [false, 3, 105, true, 2, 120, "세로", 135],
  [true, 2, 104, false, 3, 108, "세로", 80],
  [false, 2, 144, false, 3, 180, "세로", 108],
];

function resizeCase([
  wider,
  x,
  a,
  deeper,
  y,
  b,
  comparison,
  difference,
  increased,
]: Change): ReasoningCase {
  // Make one change first. The slice for the second change now has
  // a different width, revealing just the common corner.
  const widthFirst = comparison !== "세로";
  const first = widthFirst ? "가로" : "세로",
    second = widthFirst ? "세로" : "가로";
  const initial = comparison === "처음";
  const firstChange = widthFirst ? a : b;
  const secondChange = widthFirst ? b : a;
  const firstGrows = widthFirst ? wider : deeper;
  const secondGrows = widthFirst ? deeper : wider;
  const netGrows = increased ?? firstGrows;
  const add = firstGrows !== netGrows;
  const adjusted = initial
    ? add
      ? difference + firstChange
      : Math.abs(difference - firstChange)
    : difference;
  const adjustedWork = add
    ? `${difference}+${firstChange}`
    : `${Math.max(difference, firstChange)}-${Math.min(difference, firstChange)}`;
  const corner = Math.abs(adjusted - secondChange);
  const h = corner / (x * y),
    w = b / (y * h),
    d = a / (x * h);
  const newW = w + (wider ? x : -x),
    newD = d + (deeper ? y : -y);
  const volume = w * d * h,
    A = newW * d * h,
    B = w * newD * h,
    both = newW * newD * h;
  const reference = initial ? volume : widthFirst ? A : B;
  const basis = initial ? "처음 모형" : `${comparison}만 바꾼 모형`;
  const third =
    increased === undefined
      ? `위와 같이 가로와 세로를 모두 바꾼 모형과 ${basis}의 부피 차는 ${cubic(difference)}이다.`
      : `위와 같이 가로와 세로를 모두 바꾼 모형은 처음 모형보다 부피가 ${cubic(difference)} ${increased ? "크다" : "작다"}.`;
  const answer = `가로 ${cm(w)}, 세로 ${cm(d)}, 높이 ${cm(h)}, 부피 ${cubic(volume)}`;
  const subtract = (big: number, small: number) =>
    cubic(
      `${Math.max(big, small)}-${Math.min(big, small)}=${Math.abs(big - small)}`,
    );
  return printed({
    parameters: {
      wider,
      width: x,
      sideVolume: a,
      deeper,
      depth: y,
      frontVolume: b,
      comparison,
      difference,
      ...(increased === undefined ? {} : { increased }),
    },
    branch: initial
      ? "처음과 비교한 변화 분리"
      : firstGrows
        ? "늘어난 쪽의 끝부분"
        : "줄어든 쪽의 끝부분",
    content: `직육면체 모형의 높이는 그대로 두고 크기를 바꾸려고 한다. 처음 모형에서 가로만 ${cm(x)} ${wider ? "늘리" : "줄이"}면 부피가 ${cubic(a)} ${wider ? "늘" : "줄"}고, 처음 모형에서 세로만 ${cm(y)} ${deeper ? "늘리" : "줄이"}면 부피가 ${cubic(b)} ${deeper ? "늘어난다" : "줄어든다"}. ${third}\n\n처음 모형의 가로, 세로, 높이와 부피를 구하고 세 가지 변화가 모두 맞는 까닭을 설명하시오.`,
    answer,
    steps: [
      `${first}를 먼저 바꾸고 나서 ${second}를 바꾸면, ${second}를 바꿀 때 ${secondGrows ? "붙는" : "떼는"} 부분의 ${first}도 달라진다. 이 부분을 처음 모형에서 ${second}만 바꿀 때와 비교하면 높이를 알 수 있다.`,
      initial
        ? `${first}만 바꾸면 처음보다 부피가 ${cubic(firstChange)} ${firstGrows ? "크다" : "작다"}. 두 길이를 모두 바꾸면 처음보다 ${cubic(difference)} ${netGrows ? "크다" : "작다"}. 처음 부피를 기준으로 두 부피가 ${add ? "서로 반대쪽에 있으므로 두 차를 더하면" : "같은 쪽에 있으므로 큰 차에서 작은 차를 빼면"} 두 번째로 ${second}를 바꿀 때 ${secondGrows ? "늘어나는" : "줄어드는"} 부피는 ${cubic(`${adjustedWork}=${adjusted}`)}이다.`
        : `두 길이를 모두 바꾼 모형은 ${basis}에서 ${second}만 더 바꾼 것이다. 따라서 이 순서로 ${second}를 바꿀 때 ${secondGrows ? "늘어나는" : "줄어드는"} 부피는 기록된 차인 ${cubic(adjusted)}이다.`,
      `처음 모형에서 ${second}만 바꿀 때는 ${cubic(secondChange)}만큼 변한다. ${first}를 먼저 ${firstGrows ? "늘려" : "줄여"} 두었으므로 두 번째로 바꿀 때에는 그보다 ${subtract(adjusted, secondChange)}만큼 더 ${firstGrows ? "큰" : "작은"} 부분이 ${secondGrows ? "붙는다" : "떨어져 나간다"}.`,
      `두 부분의 차는 ${first}가 달라진 끝에 있는 직육면체 한 개이다. 이 직육면체의 가로와 세로는 각각 바꾼 길이인 ${cm(x)}, ${cm(y)}이고, 높이는 처음 모형과 같다. 밑넓이는 ${square(`${x}\\times${y}=${x * y}`)}이므로 높이는 ${cm(`${corner}\\div${x * y}=${h}`)}이다.`,
      `가로만 바꾼 부분에서 가로와 높이로 만든 면의 넓이는 ${square(`${x}\\times${h}=${x * h}`)}이다. 이 면에 수직인 길이는 처음 세로이므로 세로는 ${cm(`${a}\\div${x * h}=${d}`)}이다.`,
      `세로만 바꾼 부분에서 세로와 높이로 만든 면의 넓이는 ${square(`${y}\\times${h}=${y * h}`)}이다. 따라서 처음 가로는 ${cm(`${b}\\div${y * h}=${w}`)}이다. 세 길이가 하나씩 정해지므로 처음 부피도 ${cubic(`${w}\\times${d}\\times${h}=${w * d}\\times${h}=${volume}`)}로 정해진다.`,
      `바뀐 가로는 ${cm(`${w}${wider ? "+" : "-"}${x}=${newW}`)}, 바뀐 세로는 ${cm(`${d}${deeper ? "+" : "-"}${y}=${newD}`)}로 모두 길이가 남는다. 가로만 바꾸면 부피가 ${cubic(`${newW}\\times${d}\\times${h}=${A}`)}, 세로만 바꾸면 ${cubic(`${w}\\times${newD}\\times${h}=${B}`)}이다. 처음과의 차는 각각 ${subtract(A, volume)}, ${subtract(B, volume)}이다.`,
      `두 길이를 모두 바꾸면 ${cubic(`${newW}\\times${newD}\\times${h}=${both}`)}로 ${basis}보다 ${subtract(both, reference)} ${both > reference ? "크다" : "작다"}. 세 기록에 모두 맞으므로 처음 모형은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${first}를 먼저 바꾼 다음 ${second}를 바꿀 때의 부피 변화 ${cubic(adjusted)}와 처음부터 ${second}만 바꿀 때의 변화 ${cubic(secondChange)}를 구별한다.`,
        partial: `${first}를 먼저 바꾼 모형에 이어 ${second}를 바꾸는 순서를 나타낸다.`,
        alternative: `처음 부피를 기준으로 세 모형의 크기 순서를 표시하고 ${basis}와의 차 ${cubic(difference)}를 이용해 서로 이웃한 두 부피의 차를 구한다.`,
        error: `${first}를 바꾸어도 ${second}를 바꿀 때의 부피 변화는 항상 ${cubic(secondChange)}라고 본다.`,
      },
      {
        full: `두 변화의 차 ${cubic(corner)}를 가로 ${cm(x)}, 세로 ${cm(y)}인 끝부분으로 해석하여 높이 ${cm(h)}를 구한다.`,
        partial: `두 변화의 차 ${cubic(corner)}를 구하나 그 부분의 밑넓이를 찾지 못한다.`,
        alternative: `각각 ${cm(widthFirst ? y : x)} 두께인 두 부분의 부피를 두께로 나누어 면적 차 ${square((widthFirst ? x : y) * h)}를 구하고 다시 바뀐 ${first}의 길이로 나눈다.`,
        error: `끝부분의 밑넓이를 두 길이의 곱 대신 합 $${x}+${y}=${x + y}$로 구한다.`,
      },
      {
        full: `두 옆면의 넓이를 이용하여 가로 ${cm(w)}와 세로 ${cm(d)}를 복원하고 처음 부피 ${cubic(volume)}와 세 모형의 차를 검산한다.`,
        partial: `높이 ${cm(h)}를 이용해 세로 ${cm(d)}를 복원하나 가로는 구하지 못한다.`,
        alternative: `가로만 바꾼 부피 차 ${cubic(a)}를 높이로 먼저 나누어 밑넓이 변화에서 세로를 구하고, 같은 방법으로 가로도 구해 네 부피를 대조한다.`,
        error: `가로만 바꿀 때의 ${cubic(a)}를 ${square(x * h)}로 나눈 결과를 처음 세로가 아닌 가로로 본다.`,
      },
    ],
  });
}

export const resize: ReasoningFamily = {
  id: "reasoning-g6-bridge-resize",
  grade: "초6",
  difficulty: "심화중",
  section: "1-6-2 직육면체의 부피 비교와 직육면체의 부피 구하는 방법",
  title: "두 길이를 함께 바꾼 모형의 끝부분",
  insight:
    "한 길이를 바꾼 뒤에는 다른 길이를 바꿀 때 생기는 부분의 부피도 달라진다. 그 차가 차지하는 작은 직육면체로 처음 모형을 거꾸로 복원해야 한다.",
  cases: changes.map(resizeCase),
  solve(content, figure) {
    const [
      width,
      xAction,
      xVolume,
      xDir,
      depth,
      yAction,
      yVolume,
      yDir,
      comp,
      absolute,
      amount,
      dir,
    ] = readPrompt(
      content,
      /^직육면체 모형의 높이는 그대로 두고 크기를 바꾸려고 한다\. 처음 모형에서 가로만 \$([1-9]\d?)\\,\\mathrm\{cm\}\$ (늘리|줄이)면 부피가 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^3\$ (늘|줄)고, 처음 모형에서 세로만 \$([1-9]\d?)\\,\\mathrm\{cm\}\$ (늘리|줄이)면 부피가 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^3\$ (늘어난다|줄어든다)\. 위와 같이 가로와 세로를 모두 바꾼 모형(?:과 (처음 모형|가로만 바꾼 모형|세로만 바꾼 모형)의 부피 차는 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^3\$이다|은 처음 모형보다 부피가 \$([1-9]\d{0,2})\\,\\mathrm\{cm\}\^3\$ (크다|작다))\.\n\n처음 모형의 가로, 세로, 높이와 부피를 구하고 세 가지 변화가 모두 맞는 까닭을 설명하시오\.$/,
      figure,
    );
    if (xAction[0] !== xDir || yAction[0] !== yDir[0])
      throw Error("길이와 부피가 서로 맞지 않습니다.");
    const a = xDir === "늘" ? +xVolume : -xVolume;
    const b = yDir[0] === "늘" ? +yVolume : -yVolume;
    const relative = comp?.startsWith("가로")
      ? a
      : comp?.startsWith("세로")
        ? b
        : 0;
    const candidates = comp
      ? [relative + +absolute, relative - +absolute]
      : [dir === "크다" ? +amount : -amount];
    // Volumes in the four configurations form a proportional table:
    // unchanged times both equals width-only times depth-only. No
    // assumption of whole-centimetre lengths or a guessed search limit.
    const results: string[] = [];
    for (const c of candidates) {
      const denominator = Math.abs(c - a - b),
        numerator = Math.abs(a * b);
      if (!denominator || Math.sign(c - a - b) !== Math.sign(a * b)) continue;
      if ([a, b, c].some((delta) => numerator + delta * denominator <= 0))
        continue;
      const w = reduced(numerator * +width, denominator * +xVolume);
      const d = reduced(numerator * +depth, denominator * +yVolume);
      const h = reduced(denominator, +width * +depth);
      results.push(
        `가로 ${cm(w)}, 세로 ${cm(d)}, 높이 ${cm(h)}, 부피 ${cubic(reduced(numerator, denominator))}`,
      );
    }
    if (results.length !== 1)
      throw Error("세 길이가 하나로 정해지지 않습니다.");
    return results[0];
  },
};
