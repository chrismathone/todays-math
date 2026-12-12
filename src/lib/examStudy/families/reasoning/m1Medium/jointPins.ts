import type { ReasoningCase } from "../types";
import { gcd } from "../middle/shared";
import { list, mark, medium, read } from "./shared";

// Four ways of fastening the joints, each with a fixed count, a budget
// or a minimum. A row never consists of whole copies of the other rod.
const givens = [
  [6, 10, "한 줄만", "정확히", 18],
  [12, 8, "한 곳에 하나", "정확히", 7],
  [8, 14, "윗줄만", "정확히", 24],
  [8, 6, "줄마다", "정확히", 19],
  [15, 9, "한 줄만", "이하", 19],
  [14, 10, "한 곳에 하나", "이하", 44],
  [10, 8, "윗줄만", "이하", 10],
  [8, 18, "줄마다", "이하", 64],
  [12, 14, "한 줄만", "이상", 54],
  [12, 21, "한 곳에 하나", "이상", 28],
  [8, 10, "윗줄만", "이상", 7],
  [15, 6, "줄마다", "이상", 25],
] as const;

const pinRules = {
  "한 줄만":
    "어느 한 줄에만 이음매가 있는 곳에 핀을 하나씩 꽂고, 두 줄의 이음매가 겹친 곳은 비워 둔다.",
  "한 곳에 하나":
    "이음매가 있는 곳마다 핀을 하나씩 꽂되, 두 줄의 이음매가 겹쳐도 하나만 꽂는다.",
  윗줄만:
    "윗줄에 이음매가 있고 아랫줄에는 이음매가 없는 곳에만 핀을 하나씩 꽂는다.",
  줄마다:
    "각 줄의 이음매마다 핀을 하나씩 꽂아 두 줄의 이음매가 겹친 곳에는 두 개를 꽂는다.",
};

function make([
  top,
  bottom,
  rule,
  bound,
  pins,
]: (typeof givens)[number]): ReasoningCase {
  const span = (top * bottom) / gcd(top, bottom);
  const long = Math.max(top, bottom),
    short = Math.min(top, bottom);
  const multiples = Array.from(
    { length: span / long },
    (_, i) => (i + 1) * long,
  );
  const upper = span / top - 1,
    lower = span / bottom - 1;
  const inside = rule === "윗줄만" ? upper : upper + lower;
  const seam = rule === "줄마다" ? 2 : rule === "한 곳에 하나" ? 1 : 0;
  const increase = inside + seam;
  // One more span adds its interior and a new shared joint at the old end.
  const extra = (pins - inside) / increase;
  const more = bound === "이상" ? Math.ceil(extra) : Math.floor(extra);
  const copies = 1 + more;
  const length = span * copies;
  const used = inside + more * increase;
  if (more < 1 || (bound === "정확히") !== (pins === used))
    throw new Error("핀 수의 제한이 구간 수를 가려야 합니다.");
  const condition =
    bound === "정확히"
      ? `핀을 정확히 $${pins}$개 사용했다.`
      : bound === "이하"
        ? `핀을 $${pins}$개 이하로 사용하여 줄을 가장 길게 만든다.`
        : `핀을 $${pins}$개 이상 사용하여 줄을 가장 짧게 만든다.`;
  const division = `$${pins}-${inside}=${pins - inside}$`;
  const quotient = Math.floor(extra),
    remainder = (pins - inside) % increase;
  const choose =
    bound === "정확히"
      ? `첫 구간에 쓴 핀 수를 빼면 ${division}이다. 따라서 더 이은 구간은 $(${pins}-${inside})\\div ${increase}=${more}$개이다. 구간을 늘릴 때마다 핀 수가 늘어나므로 다른 경우는 없다.`
      : `첫 구간에 쓴 핀 수를 빼면 ${division}이고 $${pins - inside}=${increase}\\times ${quotient}+${remainder}$이다. ` +
        (bound === "이하"
          ? `구간을 $${quotient}$개 더 이으면 핀이 $${remainder}$개 남는다. 한 구간을 더 이으려면 $${increase}$개가 필요하므로 여기까지가 가장 길다.`
          : `구간을 $${quotient}$개 더 이어도 핀 수가 기준보다 $${remainder}$개 적다. 따라서 첫 구간에 적어도 $${quotient}+1=${more}$개를 더 이어야 한다.`);
  const check =
    bound === "정확히"
      ? "주어진 핀 수와 일치한다."
      : bound === "이하"
        ? `이 값은 $${pins}$ 이하이고 한 구간을 더 이으면 $${used}+${increase}=${used + increase}>${pins}$이다.`
        : `이 값은 $${pins}$ 이상이고 한 구간을 줄이면 $${used}-${increase}=${used - increase}<${pins}$이다.`;
  const u = length / top - 1,
    v = length / bottom - 1;
  const recount =
    rule === "윗줄만"
      ? `윗줄 이음매 $${u}$곳에서 겹친 곳을 빼면 $${u}-${more}=${used}$개`
      : `두 줄의 이음매를 줄마다 세면 각각 $${u}$곳과 $${v}$곳이다. ` +
        (seam === 2
          ? `겹친 곳에도 두 개를 꽂으므로 핀은 $${u}+${v}=${used}$개`
          : seam === 1
            ? `겹친 곳을 한 번씩 빼면 핀은 $${u}+${v}-${more}=${used}$개`
            : `겹친 곳은 두 줄 모두에서 빼므로 핀은 $${u}+${v}-2\\times ${more}=${used}$개`);
  const answer = `한 줄의 길이 $${length}$ cm, 겹친 이음매 $${more}$곳`;
  return {
    parameters: { top, bottom, rule, bound, pins },
    branch: {
      "한 줄만": "겹친 두 이음매를 모두 제외",
      "한 곳에 하나": "겹친 이음매를 한 번만 셈",
      윗줄만: "겹치지 않은 윗줄만 셈",
      줄마다: "겹친 이음매도 따로 셈",
    }[rule],
    content: `길이가 $${top}$ cm인 막대만으로 윗줄을, $${bottom}$ cm인 막대만으로 아랫줄을 만든다. 막대를 자르지 않고 빈틈없이 이어 두 줄을 나란히 놓고 양 끝을 맞춘다. 양 끝을 제외하고 막대끼리 맞닿은 곳을 이음매라 한다.\n\n${pinRules[rule]} ${condition} 한 줄의 길이와 두 줄의 이음매가 겹친 곳의 수를 구하고, 실제로 쓰는 핀 수를 확인하여 그 이유를 설명하시오.`,
    answer,
    steps: [
      `양 끝이 맞으려면 한 줄의 길이는 $${top}$과 $${bottom}$의 공배수여야 한다. 중간에 두 줄의 이음매가 겹치는 곳도 시작점에서 잰 거리가 두 길이의 공배수인 곳이다.`,
      `$${long}$의 배수를 작은 것부터 쓰면 ${list(multiples)}이다. 이 중 처음으로 $${short}$의 배수가 되는 수는 $${short}\\times ${span / short}=${span}$이다. 따라서 길이가 $${span}$ cm인 구간을 이어 붙이면 가능한 길이가 빠짐없이 나온다.`,
      `한 구간 안에서는 두 줄의 이음매가 겹치지 않는다. 윗줄에는 막대가 $${span}\\div ${top}=${upper + 1}$개이므로 이음매는 $${upper + 1}-1=${upper}$곳이다. 아랫줄의 이음매는 $${span}\\div ${bottom}-1=${lower}$곳이다.`,
      (rule === "윗줄만"
        ? `윗줄에만 있는 이음매에 꽂으므로 첫 구간에는 핀이 $${inside}$개 필요하다.`
        : `첫 구간에는 핀이 $${upper}+${lower}=${inside}$개 필요하다.`) +
        ` 한 구간을 더 이으면 원래의 끝에서 두 줄의 이음매가 새로 겹친다. ` +
        (seam
          ? `여기에 핀을 $${seam}$개 꽂으므로 한 구간을 이을 때마다 $${inside}+${seam}=${increase}$개씩 더 쓴다.`
          : `여기에는 핀을 꽂지 않으므로 한 구간을 이을 때마다 안쪽에만 $${inside}$개씩 더 쓴다.`),
      choose,
      `전체 구간 수는 $1+${more}=${copies}$이므로 길이는 $${span}\\times ${copies}=${length}$ cm이고 겹친 곳은 구간과 구간 사이의 $${copies}-1=${more}$곳이다.`,
      `실제로 윗줄과 아랫줄에는 막대가 각각 $${length}\\div ${top}=${u + 1}$개, $${length}\\div ${bottom}=${v + 1}$개 들어간다. ${recount}이다. ${check}`,
      `따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 줄의 끝과 겹친 이음매가 공배수 위치에 생김을 밝히고 최소공배수 $${span}$을 구했다.`,
        `$${top}$과 $${bottom}$의 공배수 하나를 찾아 양 끝이 맞는다는 것을 보였다.`,
        `두 줄의 이음매를 짧은 쪽부터 차례로 표시하여 처음 겹치는 지점이 $${span}$ cm임을 확인했다.`,
        `두 줄이 처음으로 함께 끝나는 길이를 최대공약수 $${gcd(top, bottom)}$ cm로 정했다.`,
      ),
      mark(
        `첫 구간의 핀 $${inside}$개와 겹친 한 곳의 핀 $${seam}$개를 구분해 한 구간마다 $${increase}$개씩 늘어남을 보였다.`,
        `구간 안에서 윗줄의 이음매가 $${upper}$곳, 아랫줄의 이음매가 $${lower}$곳임을 구했다.`,
        `전체 길이에서 줄마다 막대 수보다 하나 적은 이음매 수를 구하고 겹친 $${more}$곳에 핀을 각각 $${seam}$개로 계산했다.`,
        rule === "윗줄만"
          ? `윗줄 핀 수에 아랫줄에만 있는 $${lower}$곳까지 구간마다 더했다.`
          : seam === 0
            ? "두 줄의 이음매가 겹친 곳에도 핀을 하나씩 꽂는 것으로 셌다."
            : `마지막 끝에도 핀을 $${seam}$개 더 썼다고 보았다.`,
      ),
      mark(
        `구간이 $${copies}$개일 때 핀 $${used}$개를 쓰며 ${bound === "정확히" ? "이때만 핀 수가 일치함을" : bound === "이하" ? "더 길게 할 수 없음을" : "더 짧게 할 수 없음을"} 보였다.`,
        `한 줄이 $${length}$ cm일 때 두 줄의 막대 개수를 각각 구했다.`,
        `길이를 $${span}$ cm씩 늘리며 핀 수를 직접 기록하고, $${pins}$개라는 조건과 대조했다.`,
        bound === "정확히"
          ? `구간이 $${copies}$개이므로 두 줄이 겹치는 안쪽 이음매도 $${copies}$곳이라고 하였다.`
          : bound === "이하"
            ? `핀을 전부 써야 한다고 보고 남는 $${remainder}$개 때문에 불가능하다고 하였다.`
            : `필요한 핀 수가 $${remainder}$개 부족한데도 구간을 $${copies - 1}$개만 사용했다.`,
      ),
    ],
  };
}

export const jointPins = medium({
  id: "reasoning-m1-joint-pins",
  section: "최대공약수와 최소공배수의 활용",
  title: "두 줄의 이음매와 고정핀",
  insight:
    "같은 길이가 되는 최소 구간을 찾고, 구간을 이을 때 안쪽으로 바뀌는 끝의 이음매를 구별해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, rule, exact, budget, minimum] = read(
      content,
      figure,
      /^길이가 \$([1-9]\d?)\$ cm인 막대만으로 윗줄을, \$([1-9]\d?)\$ cm인 막대만으로 아랫줄을 만든다\. 막대를 자르지 않고 빈틈없이 이어 두 줄을 나란히 놓고 양 끝을 맞춘다\. 양 끝을 제외하고 막대끼리 맞닿은 곳을 이음매라 한다\.\n\n(어느 한 줄에만 이음매가 있는 곳에 핀을 하나씩 꽂고, 두 줄의 이음매가 겹친 곳은 비워 둔다|이음매가 있는 곳마다 핀을 하나씩 꽂되, 두 줄의 이음매가 겹쳐도 하나만 꽂는다|윗줄에 이음매가 있고 아랫줄에는 이음매가 없는 곳에만 핀을 하나씩 꽂는다|각 줄의 이음매마다 핀을 하나씩 꽂아 두 줄의 이음매가 겹친 곳에는 두 개를 꽂는다)\. 핀을 (?:정확히 \$([1-9]\d?)\$개 사용했다|\$([1-9]\d?)\$개 이하로 사용하여 줄을 가장 길게 만든다|\$([1-9]\d?)\$개 이상 사용하여 줄을 가장 짧게 만든다)\. 한 줄의 길이와 두 줄의 이음매가 겹친 곳의 수를 구하고, 실제로 쓰는 핀 수를 확인하여 그 이유를 설명하시오\.$/,
    );
    const top = Number(a),
      bottom = Number(b),
      limit = Number(exact || budget || minimum);
    if (
      (top % bottom === 0 && rule.startsWith("윗줄에")) ||
      (top === bottom && rule.startsWith("어느"))
    )
      throw new Error("핀을 꽂을 수 있는 이음매가 없습니다.");
    // Walk the actual rods. At a possible right endpoint the joint at the
    // endpoint itself has not yet been fastened. Every top*bottom cm adds
    // at least one pin at a joint, so this bound includes every optimum.
    let used = 0,
      shared = 0,
      answer = "";
    for (let pos = 1; pos <= top * bottom * (limit + 1); pos++) {
      const upper = pos % top === 0,
        lower = pos % bottom === 0;
      if (upper && lower) {
        if (minimum ? used >= limit : budget ? used <= limit : used === limit) {
          answer = `한 줄의 길이 $${pos}$ cm, 겹친 이음매 $${shared}$곳`;
          if (!budget) break;
        } else if (!minimum && used > limit) break;
        shared++;
        if (rule.startsWith("각 줄")) used += 2;
        if (rule.startsWith("이음매가")) used++;
      } else if (upper || (lower && !rule.startsWith("윗줄에"))) used++;
    }
    if (!answer) throw new Error("핀 수를 만족하는 길이가 없습니다.");
    return answer;
  },
});
