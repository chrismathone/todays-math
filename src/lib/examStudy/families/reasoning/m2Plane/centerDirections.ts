import type { ReasoningCase } from "../types";
import {
  angle,
  circumcenter,
  deg,
  gcd,
  line,
  mark,
  plane,
  point,
  possible,
  questions,
  ratio,
  ray,
  recover,
  segment,
  triangle,
  type Balance,
} from "./common";

const [A, B, C, O] = [..."ABCO"].map(point);
const [a, b, c, x, y, s, t, w] = [
  "BAC",
  "ABC",
  "ACB",
  "ABO",
  "ACO",
  "AOB",
  "AOC",
  "BOC",
].map(angle);
const [oa, ob, oc, bc] = ["OA", "OB", "OC", "BC"].map(segment);
const [abc, aob, boc] = ["ABC", "AOB", "BOC"].map(triangle);
const left = { 밑각: x, 가운데: s, 합: `${x}+${y}`, 차: `${y}-${x}` };
const prompt = questions(
  ["밑각", "가운데", "합", "차"],
  ["밑각", "가운데", "비"],
  ["두각"],
  (first, second) =>
    `$${abc}$의 외심은 ${O}이다. $${left[first]}=${deg("#")}$이고 $${second === "비" ? `${x}:${y}=#:#` : `${second === "밑각" ? y : t}=${deg("#")}`}$이다. 가능한 $(${b},${c})$를 모두 구하고, 각 경우에 ${O}가 삼각형의 어디에 있는지 설명하시오.`,
);

const angles = [
  [24, 41],
  [34, 56],
  [47, 64],
  [36, 36],
  [27, 55],
  [41, 53],
  [22, 68],
  [50, 64],
  [16, 39],
  [28, 47],
  [43, 47],
  [48, 66],
] as const;
const pair = (u: string | number, v: string | number) =>
  `$(${deg(u)},${deg(v)})$`;

function make([u, v]: (typeof angles)[number], i: number): ReasoningCase {
  const { a: first, b: second, print } = prompt.at(i);
  const alpha = 180 - 2 * u,
    beta = 180 - 2 * v;
  const m = { 밑각: u, 가운데: alpha, 합: u + v, 차: v - u }[first];
  const g = gcd(u, v),
    p = u / g,
    q = v / g;
  const supplied = second === "비" ? [p, q] : [second === "밑각" ? v : beta];
  const work: string[] = [];
  if (first === "밑각") work.push(`주어진 밑각에서 $x=${u}$이다.`);
  if (first === "가운데")
    work.push(
      `$2x+${alpha}=180$이므로 $2x=180-${alpha}=${2 * u}$, $x=${2 * u}\\div 2=${u}$이다.`,
    );
  if (second === "비") {
    const shares = first === "합" ? p + q : first === "차" ? q - p : p;
    const reason =
      first === "합"
        ? `$x+y=${m}$은 $${p}+${q}=${shares}$몫`
        : first === "차"
          ? `$y-x=${m}$은 $${q}-${p}=${shares}$몫`
          : `$x=${u}$는 $${p}$몫`;
    work.push(
      `$x:y=${p}:${q}$이므로 ${reason}이다. 한 몫은 $${shares * g}\\div ${shares}=${g}$이다. 따라서 $x=${g}\\times ${p}=${u}$, $y=${g}\\times ${q}=${v}$이다.`,
    );
  } else {
    work.push(
      second === "밑각"
        ? `다른 밑각은 $y=${v}$이다.`
        : `$2y+${beta}=180$이므로 $2y=180-${beta}=${2 * v}$, $y=${2 * v}\\div 2=${v}$이다.`,
    );
    if (first === "합") work.push(`$x+${v}=${m}$에서 $x=${m}-${v}=${u}$이다.`);
    if (first === "차") work.push(`$${v}-x=${m}$에서 $x=${v}-${m}=${u}$이다.`);
  }
  const steps: string[] = [],
    answers: string[] = [];
  const lead = `직선 $${line("AO")}$에 대하여`;
  function branch(same: boolean) {
    const apex = same ? v - u : u + v,
      sweep = same ? alpha - beta : alpha + beta,
      central = Math.min(sweep, 360 - sweep);
    const half = (180 - central) / 2;
    if (same && u === v) {
      steps.push(
        `${lead} ${B}와 ${C}가 같은 쪽이면 두 각이 모두 $${deg(alpha)}$이므로 반직선 $${ray("OB")}$와 $${ray("OC")}$가 겹친다. $${ob}=${oc}$이므로 ${B}와 ${C}가 같은 점이 되어 제외한다.`,
      );
      return;
    }
    const how = same
      ? `${B}와 ${C}가 같은 쪽이면 두 각의 차를 쓴다`
      : `${B}와 ${C}가 반대쪽이면 ${A}, ${O}에서 두 각을 각각 더한다`;
    steps.push(
      `${lead} ${how}. $${a}=(${same ? `${v}-${u}` : `${u}+${v}`})^{\\circ}=${deg(apex)}$이다. ${sweep > 180 ? `${A}를 거친 각은 $(${alpha}+${beta})^{\\circ}=${deg(sweep)}$이므로 $${w}=(360-${sweep})^{\\circ}=${deg(central)}$이다.` : `$${w}=(${alpha}${same ? "-" : "+"}${beta})^{\\circ}=${deg(central)}$이다.`}`,
    );
    let atB: number, atC: number;
    if (central === 180) {
      atB = u;
      atC = v;
      steps.push(
        `$${w}=180^{\\circ}$이므로 ${O}는 선분 $${bc}$의 중점이다. $${b}=${x}=${deg(u)}$, $${c}=${y}=${deg(v)}$이고 $${apex}+${u}+${v}=${apex + u}+${v}=180$이다.`,
      );
    } else {
      steps.push(
        `$${ob}=${oc}$이므로 $${boc}$의 한 밑각은 $(180-${central})^{\\circ}\\div 2=${deg(180 - central)}\\div 2=${deg(half)}$이다.`,
      );
      const sums = (m: number) =>
        `$(${m}+${half})^{\\circ}=${deg(m + half)}$ 또는 $(${Math.max(m, half)}-${Math.min(m, half)})^{\\circ}=${deg(Math.abs(m - half))}$`;
      steps.push(
        `따라서 $${b}$는 ${sums(u)}이고 $${c}$는 ${sums(v)}이다. 두 내각의 합은 $(180-${apex})^{\\circ}=${deg(180 - apex)}$여야 한다.`,
      );
      const checks: string[] = [];
      const valid: [number, number][] = [];
      for (const r of [u + half, Math.abs(u - half)])
        for (const z of [v + half, Math.abs(v - half)]) {
          const sum = r + z;
          checks.push(`$${r}+${z}=${sum}$`);
          if (r > 0 && z > 0 && sum === 180 - apex) valid.push([r, z]);
        }
      if (valid.length !== 1) throw Error("두 내각의 짝이 정해지지 않습니다.");
      [atB, atC] = valid[0];
      steps.push(
        `네 합은 ${checks.join(", ")}이다. $${apex}+${180 - apex}=180$이 되는 짝은 ${pair(atB, atC)}뿐이다.`,
      );
    }
    const largest = Math.max(apex, atB, atC);
    const place = largest > 90 ? "외부" : largest < 90 ? "내부" : "빗변의 중점";
    steps.push(
      `가장 큰 각이 $${deg(largest)}${largest > 90 ? ">" : largest < 90 ? "<" : "="}90^{\\circ}$이므로 외심은 ${place}에 있다.`,
    );
    answers.push(`${pair(atB, atC)} ${place}`);
  }
  branch(true);
  branch(false);
  const answer = answers.join(", ");
  const checkFirst = {
    밑각: `${x}=${deg(u)}`,
    가운데: `${s}=${deg(alpha)}`,
    합: `${u}+${v}=${m}`,
    차: `${v}-${u}=${m}`,
  }[first];
  const checkSecond =
    second === "비"
      ? `${u}:${v}=${p}:${q}`
      : `${second === "밑각" ? y : t}=${deg(supplied[0])}`;

  return {
    parameters: { first: [first, m], second: [second, ...supplied] },
    branch:
      u === v
        ? "같은 방향에서 두 점이 겹침"
        : u + v === 90
          ? "한 배치에서 두 반지름이 일직선"
          : u + v < 90
            ? "한 배치에서 외심이 내부"
            : "두 배치 모두 외심이 외부",
    content: print(m, ...supplied),
    answer,
    steps: [
      `외심에서 $${oa}=${ob}=${oc}$이다. 이등변삼각형의 밑각은 같으므로 $${x}=${angle("OAB")}=x^{\\circ}$, $${y}=${angle("OAC")}=y^{\\circ}$이다. 두 반지름이 일직선이면 양 끝의 각을 모두 $0^{\\circ}$로 본다.`,
      work.join(" "),
      `내각의 합에서 $${s}=(180-2\\times ${u})^{\\circ}=(180-${2 * u})^{\\circ}=${deg(alpha)}$이고 $${t}=(180-2\\times ${v})^{\\circ}=(180-${2 * v})^{\\circ}=${deg(beta)}$이다.`,
      `${B}, ${C}에서 내각을 구할 때 외심으로 향하는 반직선이 내각 안이면 두 각의 합을, 밖이면 차를 택한다.`,
      ...steps,
      `중심이 ${O}인 원에 ${A}를 잡고 위의 방향대로 $${deg(alpha)}$, $${deg(beta)}$만큼 돌려 ${B}, ${C}를 얻는다. 세 점이 달라 삼각형이 생기며 반지름이 같아 $${checkFirst}$, $${checkSecond}$를 만족한다.`,
      `두 배치를 모두 조사했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 쌍의 반지름을 이용해 밑각 $${deg(u)}$, $${deg(v)}$와 외심에서의 두 각을 얻었다.`,
        `$${aob}$에서 $${angle("OAB")}=${x}=${deg(u)}$를 찾았다.`,
        `두 변의 수직이등분선으로 반지름 사이의 각을 반으로 나누어 직각삼각형의 두 예각에서 $${deg(alpha)}$, $${deg(beta)}$를 구했다.`,
        `밑각을 한 번만 빼서 $${s}$를 $${deg(180 - u)}$로 계산했다.`,
      ),
      mark(
        `밑각 $${deg(u)}$, $${deg(v)}$에서 두 배치를 따지고 내각의 합으로 가능한 짝을 모두 판정했다.`,
        `반대쪽일 때 $${a}=${deg(u + v)}$를 구했다.`,
        `$${s}=${deg(alpha)}$일 때 직선 $${line("BO")}$ 양쪽에 ${A}, ${C}의 위치를 표시해 합과 차를 골랐다.`,
        `$${s}=${deg(alpha)}$라는 기록만으로 ${B}와 ${C}가 반대쪽에 있다고 단정했다.`,
      ),
      mark(
        `두 각 $${deg(alpha)}$, $${deg(beta)}$로 원 위에 세 점을 구성하고 가장 큰 내각으로 외심의 위치를 판정했다.`,
        `$${a}=${deg(u + v)}$인 경우의 외심 위치를 설명했다.`,
        `반지름 사이의 각 $${deg(alpha)}$, $${deg(beta)}$를 한 바퀴에 놓고 세 반지름이 모두 한쪽에 있는지 비교했다.`,
        `외심에서 모든 꼭짓점까지 거리가 같다는 사실만으로 $${a}=${deg(u + v)}$일 때의 위치를 결정했다.`,
      ),
    ],
  };
}

export const centerDirections = plane({
  id: "reasoning-m2-plane-center-directions",
  section: circumcenter,
  difficulty: "심화상",
  geometryPoints: "ABCO",
  title: "두 꼭짓점에서 본 외심과 나머지 각",
  insight:
    "반지름의 양쪽으로 점을 배치할 때 외심을 향한 선이 내각 밖으로 나갈 수 있다. 내각의 합으로 잘못된 합과 차를 걸러 내고 두 점이 겹치는 경우도 제외해야 한다.",
  cases: angles.map(make),
  solve(content, figure) {
    const {
      a: first,
      b: second,
      values: [m, n, q],
    } = prompt.read(content, figure);
    const rules: Record<typeof first, Balance> = {
      밑각: [1, 0, m],
      가운데: [2, 0, 180 - m],
      합: [1, 1, m],
      차: [-1, 1, m],
    };
    const secondEq: Balance =
      second === "비"
        ? [q, -n, 0]
        : second === "밑각"
          ? [0, 1, n]
          : [0, 2, 180 - n];
    const result = recover(rules[first], secondEq);
    possible(!!result);
    // Place each ray around O, then determine directly on which side of
    // OB (respectively OC) the other two vertices lie. No candidate table.
    const { u, v, unit } = result;
    const straight = 180 * unit,
      full = 2 * straight;
    const directionB = straight - 2 * u,
      turn = straight - 2 * v;
    possible(directionB > 0 && turn > 0);
    const rows: string[] = [];
    for (const directionC of [turn, full - turn]) {
      if (directionB === directionC) continue;
      const gap = Math.abs(directionB - directionC);
      const base = Math.abs(straight - gap) / 2;
      function offset(from: number, to: number) {
        const a = full - from,
          c = (to - from + full) % full;
        return (a - straight) * (c - straight) < 0;
      }
      const atB = offset(directionB, directionC)
        ? u + base
        : Math.abs(u - base);
      const atC = offset(directionC, directionB)
        ? v + base
        : Math.abs(v - base);
      const max = 2 * Math.max(atB, atC, straight - atB - atC);
      const place =
        max < straight ? "내부" : max === straight ? "빗변의 중점" : "외부";
      rows.push(`${pair(ratio(atB, unit), ratio(atC, unit))} ${place}`);
    }
    return rows.join(", ");
  },
});
