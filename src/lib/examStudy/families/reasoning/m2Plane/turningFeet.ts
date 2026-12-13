import type { ReasoningCase } from "../types";
import {
  angle,
  line,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  recover,
  right,
  segment,
  triangle,
  type Balance,
} from "./common";

const [A, B, C, D, E] = [..."ABCDE"].map(point);
const [ab, ac, ad, ae, bd, ce, de] = [
  "AB",
  "AC",
  "AD",
  "AE",
  "BD",
  "CE",
  "DE",
].map(segment);
const [abd, cae, bcd] = ["ABD", "CAE", "BCD"].map(triangle);
const clue = {
  수선: `$${bd}=#$`,
  비: `$${bd}:${ce}=#:#$`,
  짧은쪽: `$${bd}$와 $${ce}$ 중 짧은 쪽의 길이는 $#$`,
  긴쪽: `$${bd}$와 $${ce}$ 중 긴 쪽의 길이는 $#$`,
  합: `$${bd}+${ce}=#$`,
  차: `$${bd}$와 $${ce}$의 길이의 차는 $#$`,
};
const prompt = questions(
  ["수선", "비", "짧은쪽", "긴쪽", "합", "차"],
  ["간격", "왕복"],
  ["넓이"],
  (kind, path) =>
    `$${angle("BAC")}=90^{\\circ}$, $${ab}=${ac}$인 $${triangle("ABC")}$가 있다. ${A}를 지나는 직선에 ${B}, ${C}에서 내린 수선의 발을 각각 ${D}, ${E}라 한다. ${A}, ${D}, ${E}는 서로 다른 점이다. $${path === "간격" ? de : `${ad}+${de}+${ae}`}=#$이고 ${clue[kind]}이다. $${bcd}$의 넓이로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
);
const records = [
  [11, 4],
  [26, 8],
  [12, 5, 3],
  [60, 3, 2],
  [16, 5],
  [38, 7],
  [6, 14],
  [42, 13],
  [8, 22],
  [36, 25],
  [20, 6],
  [32, 4],
] as const;
type Relation = "sum" | "gap" | "long";

function make(data: (typeof records)[number], i: number): ReasoningCase {
  const { a: kind, b: path, print } = prompt.at(i);
  const [distance, n, last] = data,
    q = last ?? 0;
  const round = path === "왕복",
    h = round ? distance / 2 : distance;
  const steps: string[] = [];
  const areas = new Set<number>();
  const groups: string[] = [];
  const details: string[] = [];
  function check(x: number, y: number, group: Relation) {
    const gap = Math.abs(x - y),
      len = group === "sum" ? x + y : gap;
    const route = round
      ? `, $${y}+${len}+${x}=${y + len}+${x}=${distance}$`
      : "";
    const area = (x * len) / 2;
    const supplied = {
      수선: `$${bd}=${x}$`,
      비: `$${x}:${y}=${n}:${q}$`,
      짧은쪽: `$${Math.min(x, y)}<${Math.max(x, y)}$`,
      긴쪽: `$${Math.max(x, y)}>${Math.min(x, y)}$`,
      합: `$${x}+${y}=${n}$`,
      차: `$${Math.max(x, y)}-${Math.min(x, y)}=${n}$`,
    };
    const pair = `$(${x},${y})$`;
    const calc =
      group === "sum" ? `${x}+${y}` : `${Math.max(x, y)}-${Math.min(x, y)}`;
    steps.push(
      `$(x,y)=(${x},${y})$이면 ${supplied[kind]}이고 $${de}=${calc}=${len}$${route}이다. 넓이는 $${len}\\times ${x}\\div 2=${len * x}\\div 2=${area}$이다.`,
    );
    details.push(pair);
    groups.push(group);
    areas.add(area);
  }

  for (const relation of ["sum", round ? "long" : "gap"] as const) {
    const sum = relation === "sum",
      gap = relation === "gap";
    steps.push(
      sum
        ? `${A}가 ${D}와 ${E} 사이이면 $${de}=x+y$이다. ${round ? `세 길이의 합은 $y+(x+y)+x=2(x+y)$이므로 $x+y=${distance}\\div 2=${h}$이다.` : `따라서 $x+y=${h}$이다.`}`
        : `${D}와 ${E}가 ${A}에서 같은 방향에 있으면 $${de}$는 두 길이의 차이다. ${round ? `긴 쪽을 $s$, 짧은 쪽을 $t$라 하면 $s+(s-t)+t=2s$이므로 긴 쪽은 $${distance}\\div 2=${h}$이다.` : `따라서 긴 쪽에서 짧은 쪽을 빼면 $${h}$이다.`}`,
    );
    if (kind === "수선") {
      if (sum) {
        steps.push(`$x=${n}$이므로 $y=${h}-${n}=${h - n}>0$이다.`);
        check(n, h - n, relation);
      } else if (gap) {
        steps.push(
          `$x$가 더 길면 $y=${n}-${h}=${n - h}<0$이므로 불가능하다. $y$가 더 길면 $y=${n}+${h}=${n + h}$이다.`,
        );
        check(n, n + h, relation);
      } else {
        steps.push(`$x=${n}<${h}$이므로 긴 쪽은 $y=${h}$이다.`);
        check(n, h, relation);
      }
    } else if (kind === "비") {
      const k = sum ? n + q : gap ? n - q : n,
        unit = h / k;
      steps.push(
        `$x:y=${n}:${q}$이므로 $x$가 더 길다. ${sum ? `합은 $${n}+${q}=${k}$몫` : gap ? `차는 $${n}-${q}=${k}$몫` : `긴 쪽은 $${n}$몫`}이다. 한 몫이 $${h}\\div ${k}=${unit}$이므로 $x=${n}\\times ${unit}=${n * unit}$, $y=${q}\\times ${unit}=${q * unit}$이다.`,
      );
      check(n * unit, q * unit, relation);
    } else {
      let longer: number, shorter: number;
      if (kind === "짧은쪽") {
        shorter = n;
        longer = sum ? h - n : gap ? h + n : h;
        steps.push(
          `짧은 쪽이 $${n}$이므로 긴 쪽은 $${sum ? `${h}-${n}=` : gap ? `${h}+${n}=` : ""}${longer}>${n}$이다.`,
        );
      } else if (kind === "긴쪽") {
        if (sum && n >= h) {
          steps.push(
            `긴 쪽이 $${n}$이면 짧은 쪽이 $${h}-${n}=${h - n}<0$이므로 불가능하다.`,
          );
          continue;
        }
        if (!sum && !gap) {
          steps.push(
            `긴 쪽의 길이가 $${h}\\ne ${n}$이므로 조건에 맞지 않는다.`,
          );
          continue;
        }
        longer = n;
        shorter = sum ? h - n : n - h;
        steps.push(
          `긴 쪽이 $${n}$이므로 짧은 쪽은 $${sum ? `${h}-${n}` : `${n}-${h}`}=${shorter}$이다. $0<${shorter}<${n}$이다.`,
        );
      } else if ((kind === "합" && sum) || (kind === "차" && gap)) {
        steps.push(
          `두 길이의 ${sum ? "합이" : "차가"} $${h}\\ne ${n}$이므로 이 경우는 불가능하다.`,
        );
        continue;
      } else if (sum || gap) {
        const s = sum ? h : n,
          g = sum ? n : h;
        shorter = (s - g) / 2;
        longer = s - shorter;
        steps.push(
          `합에서 차를 빼면 짧은 쪽의 두 배이다. 짧은 쪽은 $(${s}-${g})\\div 2=${s - g}\\div 2=${shorter}$이고 긴 쪽은 $${s}-${shorter}=${longer}$이다. $0<${shorter}<${longer}$이다.`,
        );
      } else {
        longer = h;
        shorter = kind === "합" ? n - h : h - n;
        steps.push(
          `긴 쪽이 $${h}$이므로 짧은 쪽은 $${kind === "합" ? `${n}-${h}` : `${h}-${n}`}=${shorter}$이다. $0<${shorter}<${h}$이다.`,
        );
      }
      steps.push(`어느 수선이 더 긴지 모르므로 두 순서를 살핀다.`);
      check(shorter, longer, relation);
      check(longer, shorter, relation);
    }
  }

  const answer = [...areas]
    .sort((x, y) => x - y)
    .map((v) => `$${v}$`)
    .join(", ");
  const both = new Set(groups).size === 2;
  return {
    parameters: { path, distance, measurement: [kind, ...data.slice(1)] },
    branch: both
      ? round
        ? "세 길이의 합에서 두 배치를 복원"
        : "한 간격에서 두 배치를 복원"
      : groups.includes("sum")
        ? "두 발 사이에 꼭짓점이 있어야 함"
        : "두 발이 같은 방향에 있어야 함",
    content: print(...data),
    answer,
    steps: [
      `$${bd}$와 $${ce}$는 직선 $${line("AD")}$에 수직이므로 평행하다. $${bcd}$의 밑변을 $${bd}$로 잡으면 높이는 두 평행선 사이의 거리 $${de}$이다. 이를 구하려고 직각삼각형 $${abd}$와 $${cae}$를 비교한다.`,
      `$${ab}\\perp ${ac}$이고 $${ad}\\perp ${ce}$이다. 두 각의 변이 각각 수직이고 둘 다 예각이므로 $${angle("BAD")}=${angle("ACE")}$이다. 빗변도 $${ab}=${ac}$이므로 $\\mathrm{RHA}$ 합동이다.`,
      `$${bd}=x$, $${ce}=y$로 놓으면 대응변에 의해 $${ae}=x$, $${ad}=y$이다. 세 점의 순서에 따라 $${de}$를 구하면 넓이는 $${de}\\times x\\div 2$이다.`,
      ...steps,
      `거꾸로 직선 위에 $${ad}=y$가 되도록 두 점을 잡고 ${D}에서 수직으로 $${bd}=x$를 그린다. $${ab}$를 ${A}를 중심으로 직각만큼 돌린 끝을 ${C}라 하면 $${ab}=${ac}$이고 $${angle("BAC")}=90^{\\circ}$이다.`,
      `회전으로 직선 방향과 수직 방향이 바뀌므로 $${ae}=x$, $${ce}=y$이다. 양쪽으로 돌리면 ${E}는 ${A}의 양쪽에 하나씩 생기며 $${de}>0$인 위의 배치가 모두 가능하다.`,
      `세 점의 순서에서 생기는 합과 차를 모두 살폈으므로 가능한 넓이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 예각이 같음을 보이고 빗변을 대응시켜 $${ae}=${bd}$, $${ad}=${ce}$를 모두 얻었다.`,
        `$${angle("BAD")}=${angle("ACE")}$인 근거를 밝혔다.`,
        `$${ab}$를 직각만큼 돌려 $${ac}$에 포개고, 두 수선이 직선 위의 두 길이와 대응함을 보였다.`,
        `두 수선끼리 대응한다고 보아 $${bd}=${ce}$라고 판단했다.`,
      ),
      mark(
        `기록 $${distance}$을 두 순서에서 각각 해석하여 $(x,y)$로 ${details.join(", ")}를 얻었다.`,
        `${A}가 두 발 사이에 있을 때 $x+y=${h}$임을 밝혔다.`,
        `${round ? `$${ad}+${de}+${ae}=${distance}$인 세 점 중 가장 멀리 떨어진 두 점의 거리가 $${h}$임을 먼저 보이고 그 두 점을 바꾸어 조사했다.` : `한 직선에 간격 $${distance}$인 두 발을 먼저 표시한 뒤 그 안과 바깥에서 ${A}의 위치를 찾았다.`}`,
        `세 점이 일직선 위에 있다는 이유만으로 $x+y=${h}$만 조사하고 같은 방향의 발을 검토하지 않았다.`,
      ),
      mark(
        `각 배치를 실제로 구성하고 $${bd}$를 밑변으로 한 넓이를 빠짐없이 확인했다. 그 결과는 ${answer}이다.`,
        `${details[0]}의 배치에서 밑변 $${bd}$에 대한 높이 $${de}$를 구했다.`,
        `${C}를 밑변과 평행하게 ${E}로 옮겨 $${triangle("BDE")}$의 넓이를 구했다. 결과는 ${answer}이다.`,
        `${details[0]}에서 밑변 $${bd}$와 평행한 $${ce}$를 높이로 잘못 사용했다.`,
      ),
    ],
  };
}

export const turningFeet = plane({
  id: "reasoning-m2-plane-turning-feet",
  section: right,
  difficulty: "심화상",
  geometryPoints: "ABCDE",
  title: "한 직선에 내린 두 수선과 삼각형의 넓이",
  insight:
    "서로 수직인 두 빗변을 대응시켜 수선의 길이와 직선 위의 길이를 맞바꾼다. 두 발 사이에 꼭짓점이 있는지에 따라 같은 기록이 다른 넓이를 줄 수 있다.",
  cases: records.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [r, n, q],
    } = prompt.read(content, figure);
    // Track the two distances AD=v and AE=u. In either order of u,v
    // the three-point route doubles the largest of AD, AE, DE.
    const areas = new Map<number, string>();
    for (const sign of [1, -1]) {
      const max: Balance = sign > 0 ? [1, 0, n] : [0, 1, n];
      const min: Balance = sign > 0 ? [0, 1, n] : [1, 0, n];
      const clues: Record<typeof a, Balance> = {
        수선: [1, 0, n],
        비: [q, -n, 0],
        짧은쪽: min,
        긴쪽: max,
        합: [1, 1, n],
        차: [sign, -sign, n],
      };
      for (const opposite of [true, false]) {
        const path: Balance =
          b === "간격"
            ? opposite
              ? [1, 1, r]
              : [sign, -sign, r]
            : opposite
              ? [2, 2, r]
              : [2 * max[0], 2 * max[1], r];
        const hit = recover(path, clues[a]);
        if (!hit) continue;
        const { u, v, unit } = hit;
        if ((u - v) * sign < 0 || (u === v && (a === "짧은쪽" || a === "긴쪽")))
          continue;
        const length = opposite ? u + v : Math.abs(u - v);
        if (!length || (b === "간격" ? length : length + u + v) !== r * unit)
          continue;
        const twice = u * length;
        areas.set(
          twice / (unit * unit),
          `$${(2 * twice) % (unit * unit) === 0 ? twice / (2 * unit * unit) : ratio(twice, 2 * unit * unit)}$`,
        );
      }
    }
    possible(areas.size > 0);
    return [...areas]
      .sort(([a], [b]) => a - b)
      .map(([, label]) => label)
      .join(", ");
  },
});
