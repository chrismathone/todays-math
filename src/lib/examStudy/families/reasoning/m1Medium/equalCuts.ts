import type { ReasoningCase } from "../types";
import { fraction } from "../middle/shared";
import { mark, medium, read } from "./shared";

// Height, dimensions of the inner hole, then the width on the outer
// edge and the depth of the notch. Null is the single printed blank.
const givens = [
  [6, 4, 6, 3, null],
  [5, 3, null, 4, 6],
  [4, 5, 6, null, 6],
  [7, null, 6, 4, 9],
  [4, 4, 6, 2, null],
  [7, 4, null, 2, 16],
  [3, 5, 9, null, 15],
  [6, null, 5, 2, 15],
  [5, 4, 4, 2, null],
  [4, 3, null, 2, 9],
  [7, 4, 12, null, 16],
  [6, null, 20, 4, 25],
] as const;

const dim = (v: number | null) => `$${v ?? "\\square"}$ cm`;
const area = (v: string | number) => `$${v}\\,\\mathrm{cm}^2$`;
const volume = (v: string | number) => `$${v}\\,\\mathrm{cm}^3$`;

function make([height, a, b, c, d]: (typeof givens)[number]): ReasoningCase {
  const insideGiven = a !== null && b !== null;
  const [knownWidth, knownDepth, knownSide] = insideGiven
    ? [a, b, c ?? d]
    : [c, d, a ?? b];
  if (knownWidth === null || knownDepth === null || knownSide === null)
    throw new Error("세 길이가 필요합니다.");
  const surface = knownWidth * knownDepth;
  const missing = surface / knownSide;
  const x = a ?? missing,
    y = b ?? missing,
    w = c ?? missing,
    z = d ?? missing;
  const removed = height * surface;
  const innerGain = 2 * (x + y) * height;
  const edgeGain = 2 * z * height;
  const diff = innerGain - edgeGain;
  const hole = "(가)의 구멍",
    notch = "(나)의 홈";
  const compare =
    diff === 0
      ? "두 입체의 겉넓이는 같다"
      : `겉넓이는 ${diff > 0 ? "(가)" : "(나)"}가 ${area(Math.abs(diff))} 더 크다`;
  const answer = `빈칸 $${missing}$ cm, 각각 도려낸 부피 ${volume(removed)}, ${compare}`;
  return {
    parameters: { height, inside: [a, b], edge: [c, d] },
    branch:
      diff > 0
        ? "안쪽에 구멍을 낸 입체의 겉넓이가 더 큼"
        : diff < 0
          ? "가장자리에 홈을 낸 입체의 겉넓이가 더 큼"
          : "겉넓이가 같음",
    content: `서로 합동인 두 직육면체의 높이는 $${height}$ cm이다. 각각 윗면부터 아랫면까지 밑면에 수직으로 직육면체 하나를 도려낸다. 도려낼 부분을 위에서 보면 다음과 같은 직사각형이다. 각 변은 밑면의 변과 나란하다.\n(가) 가로 ${dim(a)}, 세로 ${dim(b)}이고 밑면의 테두리에 닿지 않는다.\n(나) 가로 ${dim(c)}, 세로 ${dim(d)}이고 밑면의 테두리와 만나는 부분은 가로 한 변 전체뿐이다.\n\n남은 두 입체의 부피는 같다. 빈칸의 길이와 각각 도려낸 부피를 구하시오. 두 입체의 겉넓이가 같으면 그 이유를, 다르면 어느 쪽이 얼마나 더 큰지 그 이유와 함께 설명하시오.`,
    answer,
    steps: [
      `처음 두 직육면체는 합동이고 남은 부피도 같으므로 도려낸 부피가 같다. 도려낸 직육면체의 높이가 모두 $${height}$ cm이므로 밑넓이도 같다.`,
      `위에서 본 ${insideGiven ? hole : notch}의 넓이는 ${area(`${knownWidth}\\times ${knownDepth}=${surface}`)}이다. ${insideGiven ? notch : hole}의 넓이도 같아야 하므로 빈칸의 길이는 $${surface}\\div ${knownSide}=${missing}$ cm이다.`,
      `실제로 (가)에서 도려낸 부피는 ${volume(`${x}\\times ${y}\\times ${height}=${removed}`)}이고 (나)에서 도려낸 부피도 ${volume(`${w}\\times ${z}\\times ${height}=${removed}`)}이다.`,
      `겉넓이를 비교할 때는 없어진 면과 새로 드러난 면을 구별한다. 두 입체 모두 윗면과 아랫면에서 합하여 ${area(`${surface}\\times 2=${2 * surface}`)}만큼 줄어드므로 옆면의 변화만 비교하면 된다.`,
      `(가)에서는 바깥 옆면이 그대로 있고 구멍 안에 네 면이 생긴다. 그 네 면의 넓이의 합은 구멍의 둘레에 높이를 곱한 ${area(`2\\times(${x}+${y})\\times ${height}=${innerGain}`)}이다.`,
      `(나)에서는 바깥 옆면에서 ${area(`${w}\\times ${height}=${w * height}`)}만큼 없어지지만 홈 안쪽 끝에 넓이가 같은 면이 생긴다. 따라서 양옆 두 면의 넓이인 ${area(`2\\times ${z}\\times ${height}=${edgeGain}`)}만큼만 옆넓이가 늘어난다.`,
      diff === 0
        ? `두 옆넓이가 모두 ${area(innerGain)}만큼 늘어나고 윗면과 아랫면에서 줄어든 넓이도 같으므로 남은 겉넓이는 같다.`
        : `옆넓이가 더 많이 늘어난 쪽은 ${diff > 0 ? "(가)" : "(나)"}이다. 처음 겉넓이가 같았으므로 남은 겉넓이의 차는 ${area(`${Math.max(innerGain, edgeGain)}-${Math.min(innerGain, edgeGain)}=${Math.abs(diff)}`)}이다.`,
      `따라서 답은 다음과 같다. ${answer}.`,
    ],
    methods: [
      mark(
        `높이는 $${height}$ cm로 같으므로 도려낸 밑넓이가 각각 ${area(surface)}임을 밝히고 빈칸과 부피를 구했다.`,
        `남은 부피가 같아 도려낸 부피도 같음을 이용했다.`,
        `${insideGiven ? hole : notch}의 부피 ${volume(removed)}를 먼저 구한 뒤 ${area(`${height}\\times ${knownSide}=${height * knownSide}`)}로 나누었다.`,
        `부피가 같다는 이유로 두 직사각형의 가로와 세로가 각각 같아야 한다고 보았다.`,
      ),
      mark(
        `윗면과 아랫면의 감소분이 ${area(2 * surface)}로 같고 (가)의 옆넓이가 ${area(innerGain)}만큼 늘어남을 설명했다.`,
        `구멍 안의 옆면 네 개의 가로와 세로를 표시했다.`,
        `(가)의 단면에서 새로 생긴 테두리 길이 $${2 * (x + y)}$ cm에 높이를 곱했다.`,
        `구멍 안에 생긴 넓이 ${area(innerGain)}를 빼거나 누락했다.`,
      ),
      mark(
        `(나)의 홈에서 새로 드러난 면과 사라진 면을 따져 옆넓이가 ${area(edgeGain)}만큼 늘어남을 밝힌 뒤 두 겉넓이를 비교했다.`,
        `홈 안의 세 면 중 바깥에서 없어진 부분과 같은 넓이의 면을 찾았다.`,
        `홈의 옆면 세 개를 합한 ${area((w + 2 * z) * height)}에서 없어진 옆면 ${area(w * height)}를 빼고 (가)와 비교했다.`,
        `(나)에서도 안쪽 구멍처럼 네 면이 더 생긴다고 계산하여 ${area(2 * (w + z) * height)}를 더했다.`,
      ),
    ],
  };
}

export const equalCuts = medium({
  id: "reasoning-m1-equal-cuts",
  section: "기둥의 겉넓이와 부피",
  title: "같은 부피를 도려낸 구멍과 홈의 겉넓이",
  insight:
    "같은 부피에서 빠진 길이를 복원하고, 홈을 내면 옆면 하나가 사라지는 점을 반영하여 실제로 더해지는 넓이를 비교한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [h, ...raw] = read(
      content,
      figure,
      /^서로 합동인 두 직육면체의 높이는 \$([1-9]\d?)\$ cm이다\. 각각 윗면부터 아랫면까지 밑면에 수직으로 직육면체 하나를 도려낸다\. 도려낼 부분을 위에서 보면 다음과 같은 직사각형이다\. 각 변은 밑면의 변과 나란하다\.\n\(가\) 가로 \$([1-9]\d?|\\square)\$ cm, 세로 \$([1-9]\d?|\\square)\$ cm이고 밑면의 테두리에 닿지 않는다\.\n\(나\) 가로 \$([1-9]\d?|\\square)\$ cm, 세로 \$([1-9]\d?|\\square)\$ cm이고 밑면의 테두리와 만나는 부분은 가로 한 변 전체뿐이다\.\n\n남은 두 입체의 부피는 같다\. 빈칸의 길이와 각각 도려낸 부피를 구하시오\. 두 입체의 겉넓이가 같으면 그 이유를, 다르면 어느 쪽이 얼마나 더 큰지 그 이유와 함께 설명하시오\.$/,
    );
    const index = raw.indexOf("\\square"),
      height = Number(h);
    if (index < 0 || raw.lastIndexOf("\\square") !== index)
      throw new Error("구할 길이는 하나여야 합니다.");
    const values = raw.map(Number);
    const known = index < 2 ? 2 : 0;
    const removed = values[known] * values[known + 1] * height;
    // Clear fractions in both horizontal dimensions. Build the two solids
    // from rectangular blocks, omitting one, and count exposed faces only.
    const scale = values[index % 2 === 0 ? index + 1 : index - 1];
    const [x, y, w, z] = values.map((v, i) =>
      i === index ? removed / height : v * scale,
    );
    const width = Math.max(x, w) + 2 * scale,
      depth = Math.max(y, z) + 2 * scale;
    function faces(across: number, along: number, notch: boolean) {
      const columns = [scale, across, width - scale - across];
      const rows = notch
        ? [along, depth - along]
        : [scale, along, depth - scale - along];
      const filled = (i: number, j: number) =>
        i >= 0 &&
        i < columns.length &&
        j >= 0 &&
        j < rows.length &&
        !(i === 1 && j === (notch ? 0 : 1));
      let total = 0;
      for (let i = 0; i < columns.length; i++)
        for (let j = 0; j < rows.length; j++) {
          if (!filled(i, j)) continue;
          total += 2 * columns[i] * rows[j];
          for (const step of [-1, 1]) {
            if (!filled(i + step, j)) total += height * scale * rows[j];
            if (!filled(i, j + step)) total += height * scale * columns[i];
          }
        }
      return total;
    }
    const aTotal = faces(x, y, false),
      bTotal = faces(w, z, true);
    const difference = fraction(Math.abs(aTotal - bTotal), scale * scale);
    const result =
      aTotal === bTotal
        ? "두 입체의 겉넓이는 같다"
        : `겉넓이는 ${aTotal > bTotal ? "(가)" : "(나)"}가 ${area(difference)} 더 크다`;
    return `빈칸 $${fraction(removed, height * scale)}$ cm, 각각 도려낸 부피 ${volume(removed)}, ${result}`;
  },
});
