import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { lengthSection, mark, medium, ratio, read, signed } from "./common";

const spans = [
  [3, 64, 6, 124, "두 배", 104, "이상"],
  [4, 94, 6, 138, "두 배", 144, "이하"],
  [2, 68, 7, 218, "두 배", 247, "근접"],
  [5, 126, 9, 222, "절반", 205, "이상"],
  [3, 70, 9, 202, "절반", 218, "이하"],
  [4, 118, 7, 202, "절반", 382, "근접"],
  [2, 67, 4, 129, "판의 삼분의 일", 165, "이상"],
  [5, 182, 10, 357, "판의 삼분의 일", 306, "이하"],
  [3, 87, 7, 195, "판의 삼분의 일", 268, "근접"],
  [4, 113, 10, 275, "간격", 318, "이상"],
  [2, 74, 5, 176, "간격", 316, "이하"],
  [5, 119, 7, 165, "간격", 354, "근접"],
] as const;

const intro = "폭이 같은 전시판을 일렬로 세워 이웃한 판끼리 같은 폭만큼 겹쳤다";
const measure =
  "전체 폭은 맨 왼쪽 끝부터 맨 오른쪽 끝까지의 거리이고 길이의 단위는 $\\mathrm{cm}$이다";
const assembly = {
  "두 배": "다시 세울 때는 겹치는 폭을 처음의 두 배로 한다",
  절반: "다시 세울 때는 겹치는 폭을 처음의 절반으로 한다",
  "판의 삼분의 일":
    "다시 세울 때는 판 한 장의 폭의 $\\frac{1}{3}$만큼씩 겹친다",
  간격: "다시 세울 때는 겹치지 않고 처음에 겹친 폭만큼 이웃한 판 사이를 띄운다",
};
const goals = {
  이상: "이상이 되도록 가장 적은 장수를 쓴다",
  이하: "이하가 되도록 가장 많은 장수를 쓴다",
  근접: "에 가장 가까워지도록 한다",
};
const ask =
  "판 한 장의 폭과 처음에 겹친 폭을 구하고, 다시 세울 때 가능한 장수와 그때의 전체 폭을 모두 찾아 그 이유를 설명하시오";
const cm = (v: number | string) => unitNum(v, "cm");

function make([
  a,
  u,
  b,
  v,
  mode,
  target,
  goal,
]: (typeof spans)[number]): ReasoningCase {
  const rate = (v - u) / (b - a);
  const old = u - rate * a;
  const width = old + rate;
  const joint =
    mode === "두 배"
      ? old * 2
      : mode === "절반"
        ? old / 2
        : mode === "간격"
          ? -old
          : width / 3;
  const next = width - joint;
  const change =
    mode === "간격"
      ? `한 장을 더 세울 때마다 판 사이의 빈 곳도 하나 늘어나므로 전체 폭은 $${width}+${old}=${next}$씩 늘어난다.`
      : `이제 이웃한 판이 겹치는 폭은 $${mode === "두 배" ? `${old}\\times2` : mode === "절반" ? `${old}\\div2` : `${width}\\div3`}=${joint}$이다. 한 장마다 늘어나는 폭은 $${width}-${joint}=${next}$이다.`;
  const span = (n: number) => width + next * (n - 1);
  const lower = Math.floor((target - joint) / next);
  const exact = span(lower) === target;
  const candidates = exact ? [lower - 1, lower, lower + 1] : [lower, lower + 1];
  const lowGap = target - span(lower),
    highGap = span(lower + 1) - target;
  const chosen = exact
    ? [lower]
    : goal === "이상"
      ? [lower + 1]
      : goal === "이하"
        ? [lower]
        : lowGap === highGap
          ? [lower, lower + 1]
          : [lowGap < highGap ? lower : lower + 1];
  const criterion = exact
    ? `$${lower}$장에서 목표와 일치한다. ${goal === "이상" ? "이보다 적으면 목표에 못 미친다." : goal === "이하" ? "이보다 많으면 목표를 넘는다." : "다른 장수에서는 차가 양수이므로 이때만 차가 가장 작다."}`
    : goal === "이상"
      ? `$${span(lower)}<${target}<${span(lower + 1)}$이므로 $${lower}$장까지는 부족하고 $${lower + 1}$장에서 처음으로 목표 이상이 된다.`
      : goal === "이하"
        ? `$${span(lower)}<${target}<${span(lower + 1)}$이므로 $${lower}$장까지는 가능하지만 $${lower + 1}$장부터는 목표를 넘는다.`
        : `목표와의 차는 $${target}-${span(lower)}=${lowGap}$, $${span(lower + 1)}-${target}=${highGap}$이다. ${lowGap === highGap ? "차가 같으므로 두 장수를 모두 택한다." : `차가 더 작은 $${chosen[0]}$장을 택한다.`} 이 두 장수의 바깥으로 가면 차가 더 커진다.`;
  const answer =
    `한 장의 폭 ${cm(width)}, 처음 겹친 폭 ${cm(old)}, ` +
    chosen.map((n) => `$${n}$장일 때 전체 폭 ${cm(span(n))}`).join(", ");
  return {
    parameters: { a, u, b, v, mode, target, goal },
    branch:
      goal === "이상"
        ? "처음 목표에 이르는 장수"
        : goal === "이하"
          ? "목표를 넘기 직전의 장수"
          : "양쪽 장수에서 차 비교",
    content: `${intro}. ${measure}. $${a}$장일 때 전체 폭은 $${u}$이고 $${b}$장일 때는 $${v}$이다. ${assembly[mode]}. 새 전체 폭이 $${target}$${goal === "근접" ? "" : " "}${goals[goal]}. ${ask}.`,
    answer,
    steps: [
      `판을 한 장 더 세우면 겹친 부분을 뺀 폭만큼만 길어진다. 따라서 두 기록의 전체 폭의 차를 장수의 차로 나누면 처음에 한 장마다 늘어난 폭을 알 수 있다.`,
      `그 값은 $\\frac{${v}-${u}}{${b}-${a}}=\\frac{${v - u}}{${b - a}}=${rate}$이다. 처음에 $n$장을 세운 전체 폭을 $${rate}n+b$로 놓으면 $${rate}\\times${a}+b=${u}$에서 $b=${u}-${rate * a}=${old}$이다.`,
      `한 장만 세우면 겹치는 곳이 없으므로 한 장의 폭은 $${rate}+${old}=${width}$이다. 따라서 처음에 겹친 폭은 $${width}-${rate}=${old}$이다. 실제로 $${a}$장과 $${b}$장에서는 겹친 곳이 각각 $${a - 1}$곳, $${b - 1}$곳이므로 $${width}\\times${a}-${old}\\times${a - 1}=${u}$, $${width}\\times${b}-${old}\\times${b - 1}=${v}$이다.`,
      `${change} 첫 장의 폭은 그대로이므로 새 전체 폭은 $${width}+${next}(n-1)=${next}n${signed(joint)}$이다.`,
      `한 장마다 $${next}$씩 늘어나므로 목표와 같아지는 장수의 양쪽을 살핀다. $${next}n${signed(joint)}=${target}$에서 $${next}n=${target}${signed(-joint)}=${target - joint}$이다. $${target - joint}=${next}\\times${lower}${signed(lowGap)}$${exact ? "이므로 나머지는 $0$이다." : `이고 $0<${lowGap}<${next}$이므로 목표는 $${lower}$장과 $${lower + 1}$장 사이에 있다.`}`,
      `실제로 다시 세웠을 때 전체 폭은 ${candidates.map((n) => `$${n}$장에서 $${width}+${next}\\times${n - 1}=${span(n)}$`).join(", ")}이다. ${criterion}`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 기록에서 한 장당 증가량 $${rate}$를 구하고 첫 장에서 겹치지 않는 폭까지 고려하여 $${width}$와 $${old}$를 복원했다.`,
        `판 $${b - a}$장을 추가했을 때 전체 폭이 $${v - u}$만큼 늘어남을 이용해 한 장당 증가량을 구했다.`,
        `한 장의 폭을 $x$, 겹친 폭을 $y$로 놓고 $${a}x-${a - 1}y=${u}$, $${b}x-${b - 1}y=${v}$를 연립해 풀었다.`,
        `한 장마다 더 보이는 폭 $${rate}$를 판 한 장의 폭으로 보았다.`,
      ),
      mark(
        `다시 세울 때 ${mode === "간격" ? "빈 곳의 폭을 더하여" : "겹친 폭을 빼서"} 전체 폭이 $${next}n${signed(joint)}$임을 구하고 목표 $${target}$ 양쪽의 장수를 검산했다.`,
        `새로 한 장을 더 세울 때 증가하는 폭 $${next}$를 구했다.`,
        `목표에서 첫 판의 폭 $${width}$를 뺀 $${target - width}$와 $${next}$의 배수를 비교하여 더 세울 장수를 정했다.`,
        goal === "근접" && lowGap === highGap
          ? `차가 $${lowGap}$로 같은 $${lower}$장과 $${lower + 1}$장 가운데 하나만 답으로 썼다.`
          : `판이 $${chosen[0]}$장일 때 이웃한 판 사이도 $${chosen[0]}$곳이라고 세었다.`,
      ),
    ],
  };
}

export const panelSpan = medium({
  id: "reasoning-m2-bridge-panel-span",
  title: "전시판을 다시 세울 때 목표 폭에 맞는 장수",
  section: lengthSection,
  insight:
    "두 기록의 기울기는 판 하나의 폭에서 겹친 부분을 뺀 값이다. 첫 장의 폭을 복원한 뒤 이웃한 곳의 수가 장수보다 하나 적다는 사실을 새 설치 조건에 적용해야 한다.",
  cases: spans.map(make),
  solve(content, figure) {
    const [, , record, [rule], [target, need]] = read(
      content,
      figure,
      intro,
      measure,
      /\$([1-9]\d?)\$장일 때 전체 폭은 \$([1-9]\d{0,2})\$이고 \$([1-9]\d?)\$장일 때는 \$([1-9]\d{0,2})\$이다/,
      /(다시 세울 때는 겹치는 폭을 처음의 (?:두 배로|절반으로) 한다|다시 세울 때는 판 한 장의 폭의 \$\\frac\{1\}\{3\}\$만큼씩 겹친다|다시 세울 때는 겹치지 않고 처음에 겹친 폭만큼 이웃한 판 사이를 띄운다)/,
      /새 전체 폭이 \$([1-9]\d{0,2})\$( 이상이 되도록 가장 적은 장수를 쓴다| 이하가 되도록 가장 많은 장수를 쓴다|에 가장 가까워지도록 한다)/,
      ask,
    );
    const [a, u, b, v] = record.map(Number);
    // Eliminate the joint in a*width - (a-1)*joint = u and the analogous
    // equation for b. In units of 1/(6*(b-a)), all lengths are integral.
    const d = 6 * (b - a),
      w = 6 * ((b - 1) * u - (a - 1) * v),
      overlap = 6 * (b * u - a * v);
    const seam = rule.includes("띄운다")
      ? -overlap
      : rule.includes("판 한 장")
        ? w / 3
        : rule.includes("절반")
          ? overlap / 2
          : overlap * 2;
    if (d <= 0 || overlap <= 0 || w <= overlap || w <= seam)
      throw Error("전시판의 폭과 겹침 조건을 확인하세요.");
    const limit = Number(target) * d;
    let error = Infinity;
    const winners: string[] = [];
    for (let n = 1; ; n++) {
      const measured = n * w - (n - 1) * seam;
      if (
        (!need.includes("이상") || measured >= limit) &&
        (!need.includes("이하") || measured <= limit)
      ) {
        const difference = Math.abs(measured - limit);
        if (difference < error) {
          winners.length = 0;
          error = difference;
        }
        if (difference === error)
          winners.push(`$${n}$장일 때 전체 폭 ${cm(ratio(measured, d))}`);
      }
      if (measured >= limit) break;
    }
    if (!winners.length) throw Error("조건에 맞는 장수가 없습니다.");
    return (
      `한 장의 폭 ${cm(ratio(w, d))}, 처음 겹친 폭 ${cm(ratio(overlap, d))}, ` +
      winners.join(", ")
    );
  },
});
