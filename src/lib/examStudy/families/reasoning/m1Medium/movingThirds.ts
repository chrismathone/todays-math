import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { point, segment } from "./geometry";
import { mark, medium, read } from "./shared";

// Which of the two trisection points was marked on either side of P,
// and which mark's motion was observed. No initial lengths are needed.
const givens = [
  ["A", "B", "M", "A", 4],
  ["A", "B", "N", "B", 7],
  ["P", "P", "N", "A", 10],
  ["P", "P", "M", "B", 6],
  ["A", "P", "M", "A", 5],
  ["A", "P", "N", "A", 8],
  ["A", "P", "M", "B", 3],
  ["A", "P", "N", "B", 12],
  ["P", "B", "M", "A", 14],
  ["P", "B", "N", "A", 6],
  ["P", "B", "M", "B", 4],
  ["P", "B", "N", "B", 9],
] as const;

function make([
  mNear,
  nNear,
  observed,
  toward,
  distance,
]: (typeof givens)[number]): ReasoningCase {
  const nearM = mNear === "A" ? 1 : 2,
    nearN = nNear === "B" ? 1 : 2;
  const left = toward === "A",
    seenM = observed === "M";
  const seen = seenM ? nearM : nearN,
    other = seenM ? nearN : nearM;
  const piece = distance / seen,
    travel = piece * 3;
  const m = piece * nearM,
    n = piece * nearN;
  const otherName = seenM ? "N" : "M";
  const shrunk = left ? m : n,
    grown = left ? n : m;
  const delta = shrunk - grown;
  const motion = `두 점 모두 ${point(toward)} 쪽으로 이동하고, 이동 거리는 점 ${point("P")}가 $${travel}$ cm, 점 ${point(otherName)}이 $${other * piece}$ cm이다`;
  const result =
    delta === 0
      ? "변하지 않는다"
      : `$${Math.abs(delta)}$ cm ${delta > 0 ? "늘어난다" : "줄어든다"}`;
  const answer = `${motion}. ${segment("MN")}의 길이는 ${result}`;
  const seenWhole = segment(seenM ? "AP" : "PB"),
    otherWhole = segment(seenM ? "PB" : "AP");
  const fromSeen = segment(seenM ? "AM" : "BN"),
    fromOther = segment(seenM ? "BN" : "AM");
  const ending = point(seenM ? "A" : "B");
  const partOfWhole = (k: number) => (k === 1 ? "한 부분" : "두 부분");
  const sign = left ? "-" : "+";
  const otherSign = left ? "+" : "-";
  // A forward check from a concrete starting point, separate from the
  // reasoning above: use the pieces next to P rather than the outer ones.
  const base = 2 * travel;
  const oldM = (base / 3) * (3 - nearM),
    oldN = (base / 3) * (3 - nearN);
  const nextAP = left ? base - travel : base + travel,
    nextPB = 2 * base - nextAP;
  const nextM = (nextAP / 3) * (3 - nearM),
    nextN = (nextPB / 3) * (3 - nearN);
  return {
    parameters: { mNear, nNear, observed, toward, distance },
    branch:
      delta === 0
        ? "두 점 사이의 거리 유지"
        : delta > 0
          ? "두 점 사이의 거리 증가"
          : "두 점 사이의 거리 감소",
    content: `한 직선 위에 세 점 ${point("A")}, ${point("P")}, ${point("B")}가 이 순서로 있다. ${segment("AP")}의 두 삼등분점 중 ${point(mNear)}에 가까운 점을 ${point("M")}이라 하고, ${segment("PB")}의 두 삼등분점 중 ${point(nNear)}에 가까운 점을 ${point("N")}이라 한다.\n\n양 끝점은 고정하고 ${point("P")}를 두 끝점 사이에서 옮긴 뒤 같은 방법으로 ${point("M")}과 ${point("N")}을 다시 잡았다. 점 ${point(observed)}이 ${point(toward)} 쪽으로 $${distance}$ cm 이동했다. 점 ${point("P")}와 점 ${point(otherName)}의 이동 방향과 거리를 구하시오. ${segment("MN")}의 길이가 얼마나 늘거나 줄었는지 또는 그대로인지 밝히고 처음 위치와 관계없이 그 결과가 나오는 이유를 설명하시오.`,
    answer,
    steps: [
      `고정된 양 끝점에서 잰 길이를 비교하면 처음 위치를 알지 못해도 이동 거리를 구할 수 있다. ${segment("AM")}은 ${segment("AP")}를 삼등분한 ${partOfWhole(nearM)}에, ${segment("BN")}은 ${segment("PB")}를 삼등분한 ${partOfWhole(nearN)}에 해당한다.`,
      `점 ${point(observed)}이 ${point(toward)} 쪽으로 움직이면 고정된 ${ending}에서 잰 ${fromSeen}의 길이는 ${left === seenM ? "줄어든다" : "늘어난다"}. 이동 전후에 같은 비율로 나누므로 ${seenWhole}의 길이도 ${left === seenM ? "줄어든다" : "늘어난다"}. 따라서 점 ${point("P")}도 ${point(toward)} 쪽으로 움직인다.`,
      `${fromSeen}의 길이가 $${distance}$ cm 변했으므로 ${seen === 1 ? "삼등분한 한 부분의 변화량을 바로 알 수 있다" : "삼등분한 두 부분의 길이의 합이 그만큼 변했다"}. 삼등분한 한 부분의 길이는 ${seen === 1 ? `$${distance}$` : `$${distance}\\div 2=${piece}$`} cm 변했으므로 점 ${point("P")}의 이동 거리는 $${piece}\\times 3=${travel}$ cm이다.`,
      `점 ${point("P")}가 움직인 만큼 ${otherWhole}의 길이는 ${left === seenM ? "늘어나고" : "줄어들고"} 삼등분한 한 부분은 $${travel}\\div 3=${piece}$ cm만큼 변한다. 따라서 ${fromOther}의 길이는 $${piece}\\times ${other}=${other * piece}$ cm만큼 ${left === seenM ? "늘어난다" : "줄어든다"}. 점 ${point(otherName)}도 ${point(toward)} 쪽으로 이동한다.`,
      `${segment("AB")}의 길이는 일정하다. 양 끝에서 ${segment("AM")}과 ${segment("BN")}을 빼면 ${segment("MN")}이 남는다. 이때 ${segment(left ? "AM" : "BN")}이 $${shrunk}$ cm 줄고 ${segment(left ? "BN" : "AM")}이 $${grown}$ cm 늘므로 ${segment("MN")}의 길이는 ${delta === 0 ? `줄고 늘어난 길이가 같아 변하지 않는다` : `$${Math.max(shrunk, grown)}-${Math.min(shrunk, grown)}=${Math.abs(delta)}$ cm ${delta > 0 ? "늘어난다" : "줄어든다"}`}.`,
      `예를 들어 처음 ${segment("AP")}와 ${segment("PB")}의 길이가 각각 $${base}$ cm이면 옮긴 뒤에는 차례로 $${base}${sign}${travel}=${nextAP}$ cm, $${base}${otherSign}${travel}=${nextPB}$ cm이다. 이번에는 ${segment("MP")}와 ${segment("PN")}의 길이를 더해 확인한다.`,
      `처음에는 $${base}\\div 3\\times ${3 - nearM}+${base}\\div 3\\times ${3 - nearN}=${oldM}+${oldN}=${oldM + oldN}$ cm, 옮긴 뒤에는 $${nextAP}\\div 3\\times ${3 - nearM}+${nextPB}\\div 3\\times ${3 - nearN}=${nextM}+${nextN}=${nextM + nextN}$ cm로 앞의 결과와 같다.`,
      `삼등분한 한 부분의 변화량은 점 ${point("P")}의 이동 거리만으로 정해진다. 따라서 ${answer}.`,
    ],
    methods: [
      mark(
        `${fromSeen}이 ${seenWhole}를 삼등분한 ${partOfWhole(seen)}에 해당함을 밝히고 점 ${point("P")}가 ${point(toward)} 쪽으로 $${travel}$ cm 이동했음을 구했다.`,
        `점 ${point(observed)}의 이동 거리에서 삼등분한 한 부분의 변화량 $${piece}$ cm를 구했다.`,
        `세 부분의 길이가 모두 같은 만큼 변한다는 사실을 이용해 $${distance}$ cm에 나머지 ${partOfWhole(3 - seen)}의 변화량을 더했다.`,
        `${fromSeen}이 ${seenWhole}를 삼등분한 ${partOfWhole(3 - seen)}에 해당한다고 잘못 보았다.`,
      ),
      mark(
        `${otherWhole}의 변화와 ${fromOther}의 변화를 연결하여 점 ${point(otherName)}의 방향과 이동 거리 $${other * piece}$ cm를 구했다.`,
        `${otherWhole}의 길이가 $${travel}$ cm만큼 ${left === seenM ? "늘어남" : "줄어듦"}을 보였다.`,
        `점 ${point("P")}의 이동 거리에서 ${segment(seenM ? "PN" : "MP")}의 길이 변화 $${(3 - other) * piece}$ cm를 빼고 고정된 끝점을 기준으로 방향을 설명했다.`,
        `두 구간의 길이가 반대로 변하므로 점 ${point("M")}과 점 ${point("N")}도 반대쪽으로 움직인다고 보았다.`,
      ),
      mark(
        `같은 방향으로 움직이는 두 점의 이동 거리 $${m}$ cm와 $${n}$ cm를 비교하고 처음 위치에 관계없이 ${segment("MN")}의 길이가 어떻게 변하는지 설명했다.`,
        `점 ${point("M")}과 점 ${point("N")}의 이동 거리 차가 $${Math.abs(delta)}$ cm임을 계산했다.`,
        `${segment("MP")}의 길이와 ${segment("PN")}의 길이가 변하는 양을 방향에 맞게 더했다.`,
        `이동 거리를 더해 두 점 사이의 거리가 $${m + n}$ cm 변한다고 하였다.`,
      ),
    ],
  };
}

export const movingThirds = medium({
  id: "reasoning-m1-moving-thirds",
  section: "점, 선, 면",
  geometryPoints: "ABPMN",
  title: "두 삼등분점이 움직일 때의 간격",
  insight:
    "관찰한 한 삼등분점의 이동을 거꾸로 따라가 전체 길이의 변화를 찾고 두 움직임의 차로 간격을 판단한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [left, right, seen, direction, value, other] = read(
      content,
      figure,
      /^한 직선 위에 세 점 \$\\mathrm\{A\}\$, \$\\mathrm\{P\}\$, \$\\mathrm\{B\}\$가 이 순서로 있다\. \$\\overline\{\\mathrm\{AP\}\}\$의 두 삼등분점 중 \$\\mathrm\{([AP])\}\$에 가까운 점을 \$\\mathrm\{M\}\$이라 하고, \$\\overline\{\\mathrm\{PB\}\}\$의 두 삼등분점 중 \$\\mathrm\{([PB])\}\$에 가까운 점을 \$\\mathrm\{N\}\$이라 한다\.\n\n양 끝점은 고정하고 \$\\mathrm\{P\}\$를 두 끝점 사이에서 옮긴 뒤 같은 방법으로 \$\\mathrm\{M\}\$과 \$\\mathrm\{N\}\$을 다시 잡았다\. 점 \$\\mathrm\{([MN])\}\$이 \$\\mathrm\{([AB])\}\$ 쪽으로 \$([1-9]\d?)\$ cm 이동했다\. 점 \$\\mathrm\{P\}\$와 점 \$\\mathrm\{([MN])\}\$의 이동 방향과 거리를 구하시오\. \$\\overline\{\\mathrm\{MN\}\}\$의 길이가 얼마나 늘거나 줄었는지 또는 그대로인지 밝히고 처음 위치와 관계없이 그 결과가 나오는 이유를 설명하시오\.$/,
    );
    if (other === seen) throw new Error("나머지 점을 물어야 합니다.");
    // Model both actual trisections in sixths of a centimetre. A whole-cm
    // measurement implies that P travelled a multiple of half a cm.
    const observed = Number(value) * 6;
    const half = observed * 6;
    function split(ap: number, pb: number) {
      const mp = left === "P" ? ap / 3 : (2 * ap) / 3;
      const pn = right === "P" ? pb / 3 : (2 * pb) / 3;
      return { am: ap - mp, bn: pb - pn, gap: mp + pn };
    }
    const before = split(half, half);
    for (let move = 3; move < half; move += 3) {
      const change = direction === "A" ? -move : move;
      const after = split(half + change, half - change);
      const m = Math.abs(after.am - before.am),
        n = Math.abs(after.bn - before.bn);
      if ((seen === "M" ? m : n) !== observed) continue;
      const diff = after.gap - before.gap;
      const result = diff
        ? `$${fraction(Math.abs(diff), 6)}$ cm ${diff > 0 ? "늘어난다" : "줄어든다"}`
        : "변하지 않는다";
      return `두 점 모두 ${point(direction)} 쪽으로 이동하고, 이동 거리는 점 ${point("P")}가 $${fraction(move, 6)}$ cm, 점 ${point(other)}이 $${fraction(other === "M" ? m : n, 6)}$ cm이다. ${segment("MN")}의 길이는 ${result}`;
    }
    throw new Error("삼등분점의 이동 거리를 확인해야 합니다.");
  },
});
