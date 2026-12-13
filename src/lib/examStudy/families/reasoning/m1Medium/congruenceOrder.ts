import type { ReasoningCase } from "../types";
import { point, segment, triangle } from "./geometry";
import { mark, medium, read } from "./shared";

// The same pair of triangles admits two assignments of the given lengths
// to the opposite rays. A constraint on the whole segments breaks the tie.
const givens = [
  [3, 7, "모두", 9, "이상"],
  [8, 5, "모두", 13, "이하"],
  [5, 9, "모두", 15, "미만"],
  [5, 7, "하나 이상", 10, "이하"],
  [9, 5, "하나 이상", 17, "이상"],
  [3, 6, "하나 이상", 10, "초과"],
  [7, 2, "AC", 11, "초과"],
  [4, 11, "AC", 15, "이상"],
  [7, 4, "AC", 11, "이하"],
  [7, 10, "BD", 20, "이상"],
  [11, 5, "BD", 13, "미만"],
  [4, 8, "BD", 14, "이하"],
] as const;

const direct = `$\\triangle \\mathrm{AOB}\\equiv\\triangle \\mathrm{COD}$`;
const crossed = `$\\triangle \\mathrm{AOB}\\equiv\\triangle \\mathrm{DOC}$`;
const ac = segment("AC"),
  bd = segment("BD");
const subjects = {
  모두: `${ac}와 ${bd}의 길이가 모두`,
  "하나 이상": `${ac}와 ${bd} 중 적어도 하나의 길이가`,
  AC: `${ac}의 길이가`,
  BD: `${bd}의 길이가`,
};

function make([
  oa,
  ob,
  subject,
  limit,
  bound,
]: (typeof givens)[number]): ReasoningCase {
  const test = (length: number) =>
    ({
      이상: length >= limit,
      이하: length <= limit,
      초과: length > limit,
      미만: length < limit,
    })[bound];
  function analyze(swapped: boolean) {
    const oc = swapped ? ob : oa,
      od = swapped ? oa : ob;
    const x = oa + oc,
      y = ob + od;
    const pass =
      subject === "모두"
        ? test(x) && test(y)
        : subject === "하나 이상"
          ? test(x) || test(y)
          : test(subject === "AC" ? x : y);
    const formula = swapped ? crossed : direct;
    const compare = (n: number) =>
      `$${n}${n === limit ? "=" : n > limit ? ">" : "<"}${limit}$`;
    const detail =
      subject === "AC"
        ? compare(x)
        : subject === "BD"
          ? compare(y)
          : x === y
            ? `두 길이가 같고 ${compare(x)}`
            : `${compare(x)}이고 ${compare(y)}`;
    const match = swapped
      ? `${point("A")}와 ${point("D")}, ${point("B")}와 ${point("C")}`
      : `${point("A")}와 ${point("C")}, ${point("B")}와 ${point("D")}`;
    return {
      oc,
      od,
      x,
      y,
      pass,
      formula,
      match,
      proof: `${formula}일 때 ${match}가 각각 대응한다. 따라서 ${segment("OC")}의 길이는 $${oc}$ cm, ${segment("OD")}의 길이는 $${od}$ cm이다. ${ac}와 ${bd}의 길이는 차례로 $${oa}+${oc}=${x}$ cm, $${ob}+${od}=${y}$ cm이다. ${detail}이므로 길이 조건에 ${pass ? "맞는다" : "맞지 않는다"}.`,
    };
  }
  const first = analyze(false),
    second = analyze(true);
  if (first.pass === second.pass)
    throw new Error("합동식이 하나로 정해지지 않습니다.");
  const good = first.pass ? first : second,
    bad = first.pass ? second : first;
  const answer = `${good.formula}, 선분 ${ac}의 길이 $${good.x}$ cm, ${bd}의 길이 $${good.y}$ cm`;
  return {
    parameters: { oa, ob, subject, limit, bound },
    branch: first.pass
      ? "같은 직선 위의 점끼리 대응"
      : "다른 직선 위의 점끼리 대응",
    content: `두 직선이 점 ${point("O")}에서 만난다. 한 직선에는 ${point("A")}, ${point("O")}, ${point("C")}가, 다른 직선에는 ${point("B")}, ${point("O")}, ${point("D")}가 이 순서로 놓인다. $\\overline{\\mathrm{OA}}=${oa}$ cm, $\\overline{\\mathrm{OB}}=${ob}$ cm이다.\n\n점 ${point("O")}끼리 대응하도록 ${triangle("AOB")}와 ${triangle("COD")}를 합동으로 만들되 ${subjects[subject]} $${limit}$ cm ${bound}이어야 한다. ${direct}와 ${crossed} 중 알맞은 식을 고르고 ${ac}와 ${bd}의 길이를 구한 뒤, 이 경우만 가능한 이유를 설명하시오.`,
    answer,
    steps: [
      `합동인 두 삼각형에서 대응변의 길이는 같다. 점 ${point("O")}끼리 대응하므로 점 ${point("A")}의 대응점을 ${point("C")} 또는 ${point("D")}로 정하면 점 ${point("B")}의 대응점도 정해진다.`,
      `점 ${point("O")}는 각각 두 끝점 사이에 있으므로 $\\overline{\\mathrm{AC}}=\\overline{\\mathrm{AO}}+\\overline{\\mathrm{OC}}$이고 $\\overline{\\mathrm{BD}}=\\overline{\\mathrm{BO}}+\\overline{\\mathrm{OD}}$이다.`,
      first.proof,
      second.proof,
      `남은 경우에서 전체 길이로부터 다시 구하면 $\\overline{\\mathrm{OC}}=${good.x}-${oa}=${good.oc}$ cm, $\\overline{\\mathrm{OD}}=${good.y}-${ob}=${good.od}$ cm이다. 점 ${point("O")}를 사이에 두고 ${point("A")}의 반대쪽에 ${point("C")}를, ${point("B")}의 반대쪽에 ${point("D")}를 이 거리만큼 떨어지게 잡을 수 있다.`,
      `이때 ${segment("OA")}와 ${segment(first.pass ? "OC" : "OD")}의 길이는 $${oa}$ cm로 같고 ${segment("OB")}와 ${segment(first.pass ? "OD" : "OC")}의 길이는 $${ob}$ cm로 같다. 두 변의 끼인각은 맞꼭지각이므로 $\\angle \\mathrm{AOB}=\\angle \\mathrm{${first.pass ? "COD" : "DOC"}}$이다. 따라서 두 쌍의 변과 그 끼인각이 각각 같아 두 삼각형은 실제로 합동이다.`,
      `두 가지 대응을 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `점 ${point("O")}를 고정한 두 대응을 빠짐없이 찾고 각 경우에 ${segment("OC")}와 ${segment("OD")}의 길이를 정했다.`,
        `${good.match}가 대응할 때 한 쌍의 대응변을 옳게 짚었다.`,
        `$${oa}$ cm인 변이 ${segment("OC")}인지 ${segment("OD")}인지에 따라 두 경우로 나누었다.`,
        `점 ${point("A")}의 대응점이 같은 직선 위의 점 ${point("C")}로만 정해진다고 보았다.`,
      ),
      mark(
        `두 직선에서 길이를 각각 더하여 $${limit}$ cm ${bound} 조건으로 ${bad.formula}를 제외했다.`,
        `${good.formula}일 때 두 전체 길이 중 하나를 구했다.`,
        `점 ${point("O")}에서 양쪽으로 같은 길이를 잡으면 $${2 * oa}$ cm와 $${2 * ob}$ cm, 바꿔 잡으면 둘 다 $${oa + ob}$ cm임을 그림에 표시해 비교했다.`,
        `점 ${point("O")}가 사이에 있는데도 $${bad.x}$ cm를 구할 때 두 길이의 차를 썼다.`,
      ),
      mark(
        `${good.match}가 대응할 때 두 쌍의 변과 끼인각이 같아 실제로 합동임을 보였다.`,
        `$\\angle \\mathrm{AOB}$와 $\\angle \\mathrm{COD}$가 맞꼭지각임을 밝혔다.`,
        `${triangle("AOB")}를 뒤집거나 돌려 대응하는 두 변을 정확히 포개면 나머지 한 변도 포개짐을 설명했다.`,
        "끼인각의 크기를 확인하지 않고 두 쌍의 변만으로 합동을 결론지었다.",
      ),
    ],
  };
}

export const congruenceOrder = medium({
  id: "reasoning-m1-congruence-order",
  section: "합동",
  geometryPoints: "ABCDO",
  title: "교점 양쪽에서 고르는 합동식",
  insight:
    "두 가지 대응에서 각각 전체 선분의 길이를 복원해 조건에 맞는 식을 고르고 맞꼭지각을 이용하여 합동을 확인한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, quantity, t, relation] = read(
      content,
      figure,
      /^두 직선이 점 \$\\mathrm\{O\}\$에서 만난다\. 한 직선에는 \$\\mathrm\{A\}\$, \$\\mathrm\{O\}\$, \$\\mathrm\{C\}\$가, 다른 직선에는 \$\\mathrm\{B\}\$, \$\\mathrm\{O\}\$, \$\\mathrm\{D\}\$가 이 순서로 놓인다\. \$\\overline\{\\mathrm\{OA\}\}=([1-9]\d?)\$ cm, \$\\overline\{\\mathrm\{OB\}\}=([1-9]\d?)\$ cm이다\.\n\n점 \$\\mathrm\{O\}\$끼리 대응하도록 \$\\triangle \\mathrm\{AOB\}\$와 \$\\triangle \\mathrm\{COD\}\$를 합동으로 만들되 (\$\\overline\{\\mathrm\{AC\}\}\$와 \$\\overline\{\\mathrm\{BD\}\}\$(?:의 길이가 모두| 중 적어도 하나의 길이가)|\$\\overline\{\\mathrm\{(?:AC|BD)\}\}\$의 길이가) \$([1-9]\d?)\$ cm (이상|이하|초과|미만)이어야 한다\. \$\\triangle \\mathrm\{AOB\}\\equiv\\triangle \\mathrm\{COD\}\$와 \$\\triangle \\mathrm\{AOB\}\\equiv\\triangle \\mathrm\{DOC\}\$ 중 알맞은 식을 고르고 \$\\overline\{\\mathrm\{AC\}\}\$와 \$\\overline\{\\mathrm\{BD\}\}\$의 길이를 구한 뒤, 이 경우만 가능한 이유를 설명하시오\.$/,
    );
    const oa = Number(a),
      ob = Number(b),
      limit = Number(t);
    if (oa === ob) throw new Error("두 대응을 구별할 수 없습니다.");
    const answers = [];
    // Every congruent copy uses the same two integer lengths at O. Scan
    // the whole segments and remove their known parts, without assuming
    // which free endpoint is paired with A.
    for (let x = oa + 1; x <= oa + Math.max(oa, ob); x++)
      for (let y = ob + 1; y <= ob + Math.max(oa, ob); y++) {
        const oc = x - oa,
          od = y - ob;
        if (
          Math.min(oc, od) !== Math.min(oa, ob) ||
          Math.max(oc, od) !== Math.max(oa, ob)
        )
          continue;
        const measured = [
          ...(quantity.includes("AC") ? [x] : []),
          ...(quantity.includes("BD") ? [y] : []),
        ];
        const count = measured.filter((v) =>
          relation === "초과"
            ? v > limit
            : relation === "미만"
              ? v < limit
              : relation === "이하"
                ? v <= limit
                : v >= limit,
        ).length;
        if (count < (quantity.includes("모두") ? 2 : 1)) continue;
        const order = oc === oa ? "COD" : "DOC";
        answers.push(
          `$\\triangle \\mathrm{AOB}\\equiv\\triangle \\mathrm{${order}}$, 선분 ${segment("AC")}의 길이 $${x}$ cm, ${segment("BD")}의 길이 $${y}$ cm`,
        );
      }
    if (answers.length !== 1) throw new Error("합동식이 없거나 둘입니다.");
    return answers[0];
  },
});
