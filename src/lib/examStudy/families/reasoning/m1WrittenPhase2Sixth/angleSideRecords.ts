import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const angle = tex`$\angle\mathrm{BOC}$`;
const degree = (n: number) => tex`$${n}^\circ$`;
const kinds = ["예각", "직각", "둔각", "평각"] as const;
type Kind = (typeof kinds)[number];
const prompt =
  /한 점 \$\\mathrm\{O\}\$에서 시작하는 서로 다른 세 반직선 \$\\overrightarrow\{\\mathrm\{OA\}\}\$, \$\\overrightarrow\{\\mathrm\{OB\}\}\$, \$\\overrightarrow\{\\mathrm\{OC\}\}\$가 있다\. \$\\angle\\mathrm\{AOB\}=(\d+)\^\\circ\$, \$\\angle\\mathrm\{AOC\}=(\d+)\^\\circ\$이다\. 각의 크기는 평각 이하인 쪽으로 재며, \$\\angle\\mathrm\{BOC\}\$는 (예각|직각|둔각|평각)이다\. \$\\angle\\mathrm\{BOC\}\$의 가능한 크기를 모두 구하고, 다른 크기가 나올 수 없는 이유를 설명하시오\./u;

const kindOf = (n: number): Kind =>
  n < 90 ? "예각" : n === 90 ? "직각" : n < 180 ? "둔각" : "평각";
const conclusion = (values: readonly number[]) =>
  `${angle}의 가능한 크기는 ${values.map(degree).join(", ")}이다.`;

function make(a: number, b: number, kind: Kind): ReasoningCase {
  const same = b - a;
  const sweep = a + b;
  const opposite = sweep <= 180 ? sweep : 360 - sweep;
  const answers = [same, opposite].filter((n) => kindOf(n) === kind);
  const sameStep = tex`두 반직선이 직선 $\overleftrightarrow{\mathrm{OA}}$의 같은 쪽에 놓이면 $\overrightarrow{\mathrm{OB}}$가 $\angle\mathrm{AOC}$의 안쪽에 있으므로 ${angle}의 크기는 두 기록의 차인 ${degree(same)}이다.`;
  const oppositeStep = tex`두 반직선이 반대쪽에 놓이면 $\overrightarrow{\mathrm{OA}}$를 지나 돌아간 양은 ${degree(a)}와 ${degree(b)}의 합인 ${degree(sweep)}이다. ${sweep > 180 ? `이 값이 평각보다 크므로 한 바퀴에서 빼서 평각 이하인 쪽의 크기인 ${degree(opposite)}를 얻는다.` : `이 값이 평각 이하이므로 ${angle}의 크기는 ${degree(opposite)}이다.`}`;
  const filter = tex`${degree(same)}는 ${kindOf(same)}이고 ${degree(opposite)}는 ${kindOf(opposite)}이다. 기준 반직선 $\overrightarrow{\mathrm{OA}}$에서 각각 표시된 크기만큼 같은 방향 또는 반대 방향으로 돌면 두 배치를 실제로 만들 수 있다. 두 반직선은 이 두 배치 중 하나에 놓이므로 주어진 각의 종류에 맞는 크기만 남는다.`;
  return {
    parameters: { a, b, kind },
    branch: `${sweep > 180 ? "한 바퀴에서 빼는 경우" : "합을 그대로 쓰는 경우"}, ${answers.length}개 가능`,
    content: tex`한 점 $\mathrm{O}$에서 시작하는 서로 다른 세 반직선 $\overrightarrow{\mathrm{OA}}$, $\overrightarrow{\mathrm{OB}}$, $\overrightarrow{\mathrm{OC}}$가 있다. $\angle\mathrm{AOB}=${a}^\circ$, $\angle\mathrm{AOC}=${b}^\circ$이다. 각의 크기는 평각 이하인 쪽으로 재며, $\angle\mathrm{BOC}$는 ${kind}이다. $\angle\mathrm{BOC}$의 가능한 크기를 모두 구하고, 다른 크기가 나올 수 없는 이유를 설명하시오.`,
    answer: conclusion(answers),
    steps: [
      tex`두 기록은 모두 $\overrightarrow{\mathrm{OA}}$에서 잰 각이다. 나머지 두 반직선의 위치를 직선 $\overleftrightarrow{\mathrm{OA}}$의 같은 쪽과 반대쪽으로 나눈다.`,
      sameStep,
      oppositeStep,
      filter,
      conclusion(answers),
    ],
    methods: [
      mark(
        `${sameStep} ${oppositeStep}`,
        "같은 쪽 또는 반대쪽 배치 하나에서 평각 이하인 쪽의 크기를 근거와 함께 바르게 구했다.",
        "한 반직선에서 다른 반직선까지 두 방향으로 돌 때의 각을 각각 구한 뒤 작은 값을 골랐다.",
        "반대쪽 배치에서 두 기록의 합이 평각보다 커도 이를 그대로 각의 크기로 썼다.",
      ),
      mark(
        filter,
        "두 배치 중 하나의 각의 종류를 바르게 판단해 남길지 제외할지 밝혔다.",
        "각의 종류에 맞는 배치를 실제로 그려 확인하고, 가능한 배치를 모두 비교했다.",
        "서로 다른 배치라도 각의 종류가 같을 수 있음을 놓쳤다.",
      ),
    ],
  };
}

function verify(content: string, figure?: Record<string, unknown>) {
  const [first, second, requirement] = read(content, figure, prompt);
  const a = Number(first);
  const b = Number(second);
  if (!(0 < a && a < b && b < 180))
    throw new Error("두 기록의 각도를 확인해야 합니다.");
  // Fix the first ray and walk all the way around the vertex to locate the second ray.
  const shortTurn = (from: number, to: number) =>
    Math.min((from - to + 360) % 360, (to - from + 360) % 360);
  const sizes = Array.from({ length: 360 }, (_, bearing) => bearing)
    .filter((bearing) => shortTurn(0, bearing) === b)
    .map((bearing) => shortTurn(a, bearing));
  const kindChecks = [
    (n: number) => 0 < n && n < 90,
    (n: number) => n === 90,
    (n: number) => 90 < n && n < 180,
    (n: number) => n === 180,
  ];
  const classified = sizes.map(
    (size) => kinds[kindChecks.findIndex((test) => test(size))],
  );
  const answers = sizes
    .filter((_, i) => classified[i] === requirement)
    .sort((left, right) => left - right);
  if (!answers.length)
    throw new Error("각의 종류에 맞는 배치가 있어야 합니다.");
  return { sizes, classified, answers };
}

export const angleSideRecords: ReasoningFamily = {
  id: "reasoning-m1-phase2-angle-side-records",
  grade: "중1",
  section: "각",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-05-01-c4"],
  geometryPoints: "ABCO",
  title: "각의 종류를 단서로 두 반직선의 배치 가려내기",
  insight:
    "같은 기준 반직선에서 잰 두 각이 배치 하나를 정하지 않는다. 같은 쪽과 반대쪽의 가능한 크기를 따로 구하고 기록된 각의 종류로 판정한다.",
  cases: [20, 30, 35, 45].flatMap((a) =>
    [60, 70, 110, 135, 145, 160].flatMap((b) =>
      [...new Set([kindOf(b - a), kindOf(Math.min(a + b, 360 - a - b))])].map(
        (kind) => make(a, b, kind),
      ),
    ),
  ),
  solve(content, figure) {
    return conclusion(verify(content, figure).answers);
  },
  methodEvidence(content, figure) {
    const { sizes, classified } = verify(content, figure);
    return [
      sizes.map(degree),
      sizes.map((size, i) => `${degree(size)}는 ${classified[i]}`),
    ];
  },
};
