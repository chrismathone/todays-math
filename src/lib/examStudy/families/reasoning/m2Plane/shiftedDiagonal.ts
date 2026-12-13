import type { ReasoningCase } from "../types";
import {
  mark,
  pairs,
  plane,
  point,
  possible,
  questions,
  roman,
  segment,
  trapezoids,
  triangle,
  tuples,
} from "./common";

const [B, C, D, E, H, M] = [..."BCDEHM"].map(point);
const [ab, bc, cd, ad, ac, bd, be, ce, ae, ah, am, mh] = [
  "AB",
  "BC",
  "CD",
  "AD",
  "AC",
  "BD",
  "BE",
  "CE",
  "AE",
  "AH",
  "AM",
  "MH",
].map(segment);
const [abc, acd, ace] = ["ABC", "ACD", "ACE"].map(triangle);
const obs = {
  대각선: ac,
  긴변: `${ac}+${ab}`,
  짧은변: `${ac}+${cd}`,
  양쪽: `${ac}+${ab}+${cd}`,
};
const limits = {
  없음: "",
  더김: ` $${ab}>${ac}$이다.`,
  다름: ` $${ab}\\ne ${ac}$이다.`,
};
const prompt = questions(
  ["대각선", "긴변", "짧은변", "양쪽"],
  ["없음", "더김", "다름"],
  ["밑변"],
  (what, limit) =>
    `$${ab}\\parallel ${cd}$인 등변사다리꼴 $${roman("ABCD")}$에서 두 밑변의 길이는 자연수이다. $${abc}$의 둘레가 $${acd}$의 둘레보다 $#$만큼 길고 $${obs[what]}=#$이다.${limits[limit]} 가능한 $(${ab},${cd})$를 모두 구하고 실제로 만들 수 있는 이유를 설명하시오.`,
);
// Base difference, and the shorter length at equality of the longer
// base and the diagonal. The boundary need not itself be admissible.
const designs = [
  [4, 2],
  [6, 2],
  [5, 3],
  [7, 2],
  [13, 1],
  [8, 3],
  [9, 1],
  [12, 4],
  [10, 2],
  [13, 2],
  [18, 3],
  [12, 2],
] as const;
function make([g, j]: (typeof designs)[number], i: number): ReasoningCase {
  const { a: what, b: limit, print } = prompt.at(i);
  const left = what === "긴변" || what === "양쪽",
    right = what === "짧은변" || what === "양쪽";
  const k = Number(left) + Number(right),
    v = g + (k + 1) * j,
    t = v + (left ? g : 0);
  const mod = 2 + 2 * k,
    r = 2 * v - g,
    last = Math.floor((r - 1) / mod);
  const dx = k === 0 ? String(v) : k === 1 ? `${v}-x` : `${v}-2x`;
  const express = {
    대각선: `대각선의 길이는 $${ac}=${v}$로 주어졌다.`,
    긴변: `$${ac}=${t}-(x+${g})=(${t}-${g})-x=${dx}$이다.`,
    짧은변: `$${ac}=${dx}$이다.`,
    양쪽: `$${ac}=${t}-(x+${g})-x$이므로 $${ac}=(${t}-${g})-2x=${dx}$이다.`,
  };
  const choices = Array.from({ length: last }, (_, n) => n + 1);
  const valid = choices.filter(
    (x) => limit === "없음" || (limit === "다름" ? x !== j : x > j),
  );
  const answer = tuples(valid.map((x) => [g + x, x]));
  const compare =
    limit === "없음"
      ? ""
      : `긴 밑변에서 대각선을 빼면 $${ab}-${ac}=(x+${g})-(${dx})$이다. 정리하면 $${k ? k + 1 : ""}x-(${v}-${g})=${k ? k + 1 : ""}x-${v - g}$이다. 두 길이가 같아지는 값은 $x=${v - g}\\div ${k + 1}=${j}$이다. ${limit === "더김" ? `이 차가 양수여야 하므로 $x\\le ${j}$를 제외한다.` : `길이가 달라야 하므로 $x=${j}$만 제외한다.`}`;
  const reconstruction = valid.map((x) => {
    const a = g + x,
      d = v - k * x;
    const measurement =
      [d, ...(left ? [a] : []), ...(right ? [x] : [])].join("+") +
      (k === 2 ? `=${d + a}+${x}` : "");
    return `$x=${x}$이면 $${ab}=${x}+${g}=${a}$, $${ac}=${k ? `${v}-${k === 2 ? `2\\times ${x}=${v}-${2 * x}` : x}=` : ""}${d}$이다. $${a}+${x}=${a + x}<${2 * d}=2\\times ${d}$이다. $${a}-${x}=${g}$${k ? `, $${measurement}=${t}$` : ""}이다.`;
  });
  return {
    parameters: { perimeterGap: g, measurement: [what, t], comparison: limit },
    branch:
      limit === "없음"
        ? "삼각형이 납작해지는 경계만으로 제한"
        : limit === "더김"
          ? "긴 밑변이 대각선을 넘는 경우"
          : "길이가 일치하는 한 경우를 제외",
    content: print(g, t),
    answer,
    steps: [
      `두 삼각형의 둘레에는 모두 $${ac}$가 들어 있다. 또 등변사다리꼴이므로 $${bc}=${ad}$이다. 따라서 둘레의 차는 $${ab}-${cd}=${g}$이다. $${cd}=x$로 놓으면 $${ab}=x+${g}$이고 $x$는 자연수이다.`,
      `두 대각선을 한 삼각형의 변으로 모은다. $${ab}$를 ${B} 쪽으로 연장하여 $${be}=${cd}$인 점 ${E}를 잡는다. $${be}\\parallel ${cd}$이므로 한 쌍의 대변이 평행하고 길이도 같은 사각형 $${roman("BECD")}$는 평행사변형이다.`,
      `따라서 $${ce}=${bd}$이고 등변사다리꼴의 두 대각선은 길이가 같으므로 $${bd}=${ac}$이다. $${ace}$의 두 변의 길이의 합이 나머지 한 변보다 커야 하므로 $${ae}=${ab}+${cd}<2${ac}$이다. 같아지면 세 점이 일직선이어서 높이가 없다.`,
      `$${ab}+${cd}=(x+${g})+x=2x+${g}$이다. ${express[what]} 따라서 $2x+${g}<2\\times (${dx})=${2 * v}${k ? `-${2 * k}x` : ""}$이다. ${k ? `$${2 * k}x$를 더하고 $${g}$를 빼면` : `양변에서 $${g}$를 빼면`} $${mod}x<${2 * v}-${g}=${r}$이다.`,
      `$${mod}\\times ${last}=${mod * last}<${r}$이고 $${mod}\\times ${last + 1}=${mod * (last + 1)}\\ge ${r}$이다. 따라서 $1\\le x\\le ${last}$이다.${compare ? ` ${compare}` : ""}`,
      `거꾸로 $${ae}=2x+${g}<2${ac}$이면 $${ac}=${ce}$인 $${ace}$를 만들 수 있다. $${be}=x$인 ${B}를 밑변 위에 놓고 $${ab}$, $${ae}$의 중점을 각각 ${M}, ${H}라 한다.`,
      `$${ab}$의 수직이등분선에 대하여 ${C}와 대칭인 점을 ${D}라 한다. 이등변삼각형에서 ${C}로부터 밑변에 내린 수선의 발은 ${H}이다. 따라서 $${cd}\\parallel ${ab}$이고 $${cd}=2${mh}$이다. $2${mh}=2${ah}-2${am}=${ae}-${ab}=${be}=x$이다.`,
      `대칭으로 $${ad}=${bc}$인 등변사다리꼴이 된다. 각 경우에 삼각형의 성립과 두 기록을 검산한다.`,
      ...reconstruction,
      `가능한 짝은 모두 ${answer}이다.`,
    ],

    methods: [
      mark(
        `둘레를 각각 풀어 $${ab}-${cd}=${g}$를 얻고 대각선의 길이를 $${ac}=${dx}$로 나타냈다.`,
        `주어진 $${obs[what]}=${t}$에서 공통인 대각선의 길이를 확인했다.`,
        `양쪽 밑변에 수선을 내려 생기는 두 직각삼각형을 비교하여 양 끝에서 길이 $${g / 2}$씩 차이가 남음을 밝혔다.`,
        `두 삼각형에 공통인 대각선의 길이 $${dx}$를 한쪽에서만 빼서 밑변의 차가 $${g}$임을 놓쳤다.`,
      ),
      mark(
        `평행사변형으로 대각선을 옮겨 $${mod}x<${r}$를 얻고 자연수의 최댓값 $${last}$를 정했다.`,
        `이등변삼각형 $${ace}$의 밑변이 $2x+${g}$임을 나타냈다.`,
        `${C}에서 내린 수선으로 나누어 대각선이 $(${ab}+${cd})\\div 2$보다 긴 빗변임을 이용해 $${mod}x<${r}$를 얻었다.`,
        `$${ab}+${cd}=2${ac}$일 때에도 높이가 양수인 사다리꼴이 생긴다고 보았다.`,
      ),
      mark(
        `대칭을 이용해 $${cd}=${be}$인 등변사다리꼴을 구성하고 둘레의 차 $${g}$를 검산했다.`,
        `$1\\le x\\le ${last}$에서 주어진 조건을 만족하는 두 밑변의 길이를 한 쌍 제시했다.`,
        `아랫변 양 끝에서 $${g / 2}$씩 들어가 세운 수선에 맞은편 꼭짓점에서 대각선 길이를 옮겼다.`,
        `$x\\le ${last}$만 확인하고 $${ad}=${bc}$인 도형을 만들 수 있는지를 확인하지 않았다.`,
      ),
    ],
  };
}

export const shiftedDiagonal = plane({
  id: "reasoning-m2-plane-shifted-diagonal",
  section: trapezoids,
  difficulty: "심화상",
  geometryPoints: "ABCDEHM",
  title: "두 삼각형의 둘레와 등변사다리꼴의 밑변",
  insight:
    "둘레에서 밑변의 차를 분리한 뒤 두 대각선과 두 밑변을 하나의 삼각형에 모은다. 높이가 사라지는 경계를 제외하고 남은 길이로 등변사다리꼴을 다시 구성해야 한다.",
  cases: designs.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [delta, total],
    } = prompt.read(content, figure);
    const rows: [number, number][] = [];
    // A perpendicular from C leaves a horizontal leg (AB+CD)/2
    // strictly shorter than AC, so CD < AC <= total. Test original
    // sum measurements directly, without the author's x-bound.
    for (let top = 1; top < total; top++) {
      const base = top + delta;
      let diagonal = total;
      if (a === "긴변" || a === "양쪽") diagonal -= base;
      if (a === "짧은변" || a === "양쪽") diagonal -= top;
      if (diagonal <= top + delta / 2) continue;
      if (b === "더김" && base <= diagonal) continue;
      if (b === "다름" && base === diagonal) continue;
      rows.push([base, top]);
    }
    possible(rows.length > 0);
    return pairs(rows);
  },
});
