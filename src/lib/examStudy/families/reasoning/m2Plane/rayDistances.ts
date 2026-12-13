import type { ReasoningCase } from "../types";
import {
  angle,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  ray,
  recover,
  right,
  segment,
  triangle,
  type Balance,
} from "./common";

const [A, B, C, D, E, P] = [..."ABCDEP"].map(point);
const [ab, ac, ad, ae, bd, ce, pd, pe, pb, pc, ap] = [
  "AB",
  "AC",
  "AD",
  "AE",
  "BD",
  "CE",
  "PD",
  "PE",
  "PB",
  "PC",
  "AP",
].map(segment);
const data = {
  위치: `$${ab}=#$, $${ae}=#$`,
  합: `$${ad}+${ae}=#$, $${bd}=#$`,
  거리: `$${ab}=#$, $${bd}=#$`,
  나뉜비: `$${ab}=#$, $${ad}:${bd}=#:#$`,
  합차: `$${ab}+${ae}=#$, $${bd}=#$`,
  두변비: `$${bd}=#$, $${ab}:${ae}=#:#$`,
};
const prompt = questions(
  ["위치", "합", "거리", "나뉜비", "합차", "두변비"],
  ["빗변", "예각"],
  ["거리"],
  (measure, rule) =>
    `$${angle("BAC")}$의 내부에서 그 이등분선 위에 점 ${P}를 잡는다. ${P}에서 반직선 $${ray("AB")}$, $${ray("AC")}$에 내린 수선의 발을 각각 ${D}, ${E}라 한다. $${rule === "빗변" ? `${pb}=${pc}` : `${angle("PBD")}=${angle("PCE")}`}$이고 ${data[measure]}이다. 가능한 $${ac}$의 길이를 모두 구하고 그 이유를 설명하시오.`,
);
const facts = [
  [17, 6],
  [7, 13],
  [18, 9],
  [24, 5],
  [13, 4],
  [12, 7],
  [16, 3, 1],
  [30, 4, 1],
  [22, 8],
  [34, 6],
  [7, 3, 2],
  [8, 5, 7],
] as const;
const list = (values: readonly number[]) =>
  [...new Set(values)]
    .sort((a, b) => a - b)
    .map((v) => `$${v}$`)
    .join(", ");

function make(record: (typeof facts)[number], i: number): ReasoningCase {
  const { a: measure, b: rule, print } = prompt.at(i);
  const [m, n, last] = record,
    q = last ?? 0;
  const hyp = rule === "빗변";
  const steps: string[] = [];
  const locations: { foot: number; gap: number }[] = [];
  if (measure === "위치") {
    const gap = Math.abs(m - n);
    steps.push(
      `$${ad}=${ae}=${n}$이다. ${B}와 ${D}는 한 반직선 위에 있으므로 $${bd}=${Math.max(m, n)}-${Math.min(m, n)}=${gap}$이다.`,
    );
    locations.push({ foot: n, gap });
  } else if (measure === "합") {
    steps.push(
      `두 길이가 같으므로 $2${ad}=${m}$이고 $${ad}=${m}\\div 2=${m / 2}$이다. 실제로 $${m / 2}+${m / 2}=${m}$이다. $${bd}=${n}$은 이미 주어졌다.`,
    );
    locations.push({ foot: m / 2, gap: n });
  } else if (measure === "거리") {
    steps.push(
      `${D}는 ${B}에서 거리 $${n}$만큼 떨어진 점이다. ${A} 쪽으로 가면 $${ad}=${m}-${n}=${m - n}$이고 반대쪽으로 가면 $${ad}=${m}+${n}=${m + n}$이다. $${m - n}>0$이므로 두 곳 모두 반직선에 있다.`,
    );
    locations.push({ foot: m - n, gap: n }, { foot: m + n, gap: n });
  } else if (measure === "나뉜비") {
    steps.push(
      `주어진 비에 따라 $${ad}=${n}u$, $${bd}=${q === 1 ? "" : q}u$로 놓는다. 두 점 ${B}, ${D} 중 어느 점이 ${A}에 더 가까운지에 따라 합과 차를 나눈다.`,
    );
    for (const between of [true, false]) {
      const count = between ? n + q : n - q,
        share = m / count;
      steps.push(
        `${between ? `${D}가 ${A}와 ${B} 사이에 있으면 $${ad}+${bd}=${ab}$` : `${B}가 ${A}와 ${D} 사이에 있으면 $${ad}-${bd}=${ab}$`}이므로 $(${n}${between ? "+" : "-"}${q})u=${m}$이다. $${count}u=${m}$에서 $u=${m}\\div ${count}=${share}$이다. 따라서 $${ad}=${n}\\times ${share}=${n * share}$, $${bd}=${q}\\times ${share}=${q * share}$이다.`,
      );
      locations.push({ foot: n * share, gap: q * share });
    }
  } else if (measure === "합차") {
    const l = (m - n) / 2,
      h = (m + n) / 2;
    steps.push(
      `$${ae}=${ad}$이므로 $${ab}$와 $${ad}$의 합은 $${m}$이고 두 길이의 차는 $${bd}=${n}$이다. 합에서 차를 빼면 짧은 쪽의 두 배이므로 짧은 쪽은 $(${m}-${n})\\div 2=${m - n}\\div 2=${l}$이고 긴 쪽은 $${m}-${l}=${h}$이다. $${l}>0$이므로 어느 쪽도 $${ad}$가 될 수 있다.`,
    );
    locations.push({ foot: l, gap: n }, { foot: h, gap: n });
  } else {
    const gap = Math.abs(n - q),
      share = m / gap;
    steps.push(
      `$${ab}:${ad}=${n}:${q}$에서 두 길이의 차 $${bd}=${m}$은 $${Math.max(n, q)}-${Math.min(q, n)}=${gap}$몫이다. 한 몫은 $${m}\\div ${gap}=${share}$이므로 $${ab}=${n}\\times ${share}=${n * share}$, $${ad}=${q}\\times ${share}=${q * share}$이다.`,
    );
    locations.push({ foot: q * share, gap: m });
  }

  const values: number[] = [];
  for (const { foot: f, gap: r } of locations) {
    const b =
      measure === "합"
        ? f + r
        : measure === "합차"
          ? m - f
          : measure === "두변비"
            ? (n * m) / Math.abs(n - q)
            : m;
    const witness =
      measure === "합"
        ? `$${ab}=${f}+${r}=${b}$가 되도록 ${D} 너머에 ${B}를 잡는다`
        : `$${ab}=${b}$이면 $${bd}=${Math.max(b, f)}-${Math.min(b, f)}=${r}$이다`;
    values.push(f + r);
    if (f > r) values.push(f - r);
    steps.push(
      `$${ae}=${f}$일 때 ${witness}. ${E}에서 ${A}와 멀어지는 쪽으로 $${r}$만큼 가면 $${ac}=${f}+${r}=${f + r}$이고 반대로 가면 $${f}-${r}=${f - r}$이다. ${f > r ? `$${f - r}>0$이므로 두 위치가 모두 가능하다.` : f === r ? `$${f - r}=0$이면 ${C}가 ${A}와 겹치므로 제외한다.` : `$${f - r}<0$이므로 이쪽 점은 주어진 반직선 밖에 있어 제외한다.`}`,
    );
  }
  const answer = list(values);
  const { foot: f, gap: r } = locations[0];
  const match = hyp
    ? `${measure === "위치" ? `$${ab}=${m}\\ne ${n}=${ad}$이므로 ${B}와 ${D}는 다르다. ` : ""}$${pc}=${pb}>${pd}=${pe}$이므로 ${C}는 ${E}와 다르다. 두 직각삼각형은 빗변 $${pb}$, $${pc}$가 같고 한 변 $${pd}$, $${pe}$도 같으므로 $\\mathrm{RHS}$ 합동이다.`
    : `주어진 두 예각이 같고 직각도 같으므로 나머지 각 $${angle("BPD")}$와 $${angle("CPE")}$도 같다. 따라서 $${pd}$와 $${pe}$의 길이 및 양 끝 각이 각각 같으므로 두 삼각형은 합동이다.`;

  return {
    parameters: { comparison: rule, measurement: [measure, ...record] },
    branch: hyp
      ? "빗변과 한 변을 짝지음"
      : "남은 예각을 찾아 두 끝 각을 짝지음",
    content: print(...record),
    answer,
    steps: [
      `두 수선의 발을 기준으로 길이를 옮기려면 먼저 ${A}에서 두 발까지의 거리를 비교해야 한다. 직각삼각형 $${triangle("APD")}$와 $${triangle("APE")}$에서 빗변 $${ap}$가 공통이고 각의 이등분선에 의해 $${angle("DAP")}=${angle("EAP")}$이다.`,
      `따라서 두 삼각형은 $\\mathrm{RHA}$ 합동이므로 $${ad}=${ae}$이고 $${pd}=${pe}$이다. 이제 $${triangle("PBD")}$와 $${triangle("PCE")}$를 비교한다. ${match} 그러므로 $${bd}=${ce}$이다.`,
      `${C}는 ${E}에서 $${bd}$만큼 떨어진 점이다. ${E}가 ${A}와 ${C} 사이에 있으면 $${ac}=${ae}+${bd}$이고, ${C}가 ${A}와 ${E} 사이에 있으면 $${ac}=${ae}-${bd}$이다. 두 번째 값은 양수일 때만 가능하다.`,
      ...steps,
      `각 경우를 실제로 만들 때에는 직각을 그리고 두 변 위에 ${A}로부터 구한 거리만큼 떨어진 ${D}, ${E}를 잡는다. 두 점에서 그은 수선은 한 정사각형을 이루며 맞은편 꼭짓점 ${P}는 각의 이등분선 위에 있다. 예를 들어 $${ad}=${ae}=${f}$이면 $${pd}=${pe}=${f}$이다.`,
      `계산한 위치에 ${B}, ${C}를 잡으면 $${bd}=${ce}$이다. 두 변과 그 끼인 직각이 같으므로 $${triangle("PBD")}\\equiv ${triangle("PCE")}$이고 $${hyp ? `${pb}=${pc}` : `${angle("PBD")}=${angle("PCE")}`}$가 성립한다. 같은 길이는 한 번만 세면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫 합동에서 두 수선과 두 발까지의 길이가 같음을 보이고 ${hyp ? "빗변과 한 변" : "나머지 한 예각과 수선"}을 이용해 $${bd}=${ce}$를 얻었다.`,
        `빗변과 예각을 이용해 $${ad}=${ae}$를 보였다.`,
        `이등분선으로 접어 두 수선의 발을 포갠 뒤 ${hyp ? "빗변의 길이가" : "주어진 예각이"} 같은 두 직각삼각형을 ${E}의 양쪽에 맞추어 보았다.`,
        `${hyp ? `빗변이 같다는 사실만으로 수선의 길이를 비교하지 않고 합동이라고 판단했다.` : `예각이 같다는 사실만으로 변의 길이를 확인하지 않고 합동이라고 판단했다.`}`,
      ),
      mark(
        `주어진 기록으로 $(${ad},${bd})$의 후보 ${locations.map((o) => `$(${o.foot},${o.gap})$`).join(", ")}를 빠짐없이 구했다.`,
        `$${ae}=${f}$인 경우를 구했다.`,
        `$${ad}$ 대신 $${ab}$를 먼저 정하고 $${bd}=${r}$일 때 두 점의 순서를 선분에 표시해 $${ad}=${f}$를 확인했다.`,
        `수선의 발과 끝점이 다름을 무시하여 $${ae}$를 $${bd}$만큼 옮겨야 할 곳에서도 $${ac}=${f}$로 썼다.`,
      ),
      mark(
        `반직선의 시작점을 제외하고 ${answer}의 각 길이에 맞는 합동인 삼각형을 구성했다.`,
        `${E} 너머의 후보 $${f + r}$를 구했다.`,
        `각 경우에 ${E}를 중심으로 반지름이 $${bd}$인 원을 그리고 반직선 위에서 ${answer}을 얻었다.`,
        f > r
          ? `두 발의 바깥쪽만 살펴 $${f - r}$가 되는 안쪽 점을 놓쳤다.`
          : `$${f}-${r}=${f - r}$도 반직선 위의 길이로 허용했다.`,
      ),
    ],
  };
}

export const rayDistances = plane({
  id: "reasoning-m2-plane-ray-distances",
  section: right,
  difficulty: "심화중",
  geometryPoints: "ABCDEP",
  title: "각의 두 변에 놓인 점과 수선의 발",
  insight:
    "이등분선의 양쪽에서 얻은 합동을 다른 두 직각삼각형에 이어 적용해야 한다. 두 발을 중심으로 길이를 옮길 때 반직선 밖으로 나가는 후보도 따져야 한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const {
      a,
      b: rule,
      values: [m, n, q],
    } = prompt.read(content, figure);
    // With equal lengths both feet are the endpoints. The distances
    // are still meaningful, but neither of the named acute angles is.
    if (a === "위치" && m === n) {
      possible(rule === "빗변");
      return `$${m}$`;
    }
    // u = AB, v = AD. Check both orientations of DB with the printed
    // measurements. Reflecting B in the bisector gives AC=u. Reflect
    // that image about E for the only other possible endpoint.
    const candidates = new Map<number, string>();
    for (const sign of [-1, 1]) {
      const gap: Balance = [sign, -sign, n];
      const equations: Record<typeof a, [Balance, Balance]> = {
        위치: [
          [1, 0, m],
          [0, 1, n],
        ],
        합: [[0, 2, m], gap],
        거리: [[1, 0, m], gap],
        나뉜비: [
          [1, 0, m],
          [sign * n, -sign * n - q, 0],
        ],
        합차: [[1, 1, m], gap],
        두변비: [
          [q, -n, 0],
          [sign, -sign, m],
        ],
      };
      const hit = recover(...equations[a]);
      if (!hit || sign * (hit.u - hit.v) <= 0) continue;
      const { u, v, unit } = hit;
      for (const c of [u, 2 * v - u])
        if (c > 0) candidates.set(c / unit, `$${ratio(c, unit)}$`);
    }
    possible(candidates.size > 0);
    return [...candidates]
      .sort(([a], [b]) => a - b)
      .map(([, s]) => s)
      .join(", ");
  },
});
