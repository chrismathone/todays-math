import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
type Sign = 1 | -1;
type Pair = readonly [Sign, Sign];
type Triple = readonly [Sign, Sign, Sign];
const signs: Record<number, Pair> = {
  1: [1, 1],
  2: [-1, 1],
  3: [-1, -1],
  4: [1, -1],
};
const numbers = [1, 2, 3, 4];
const quadrant = (x: number, y: number) =>
  y > 0 ? (x > 0 ? 1 : 2) : x > 0 ? 4 : 3;
const name = (n: number) => `제$${n}$사분면`;
const signPair = ([x, y]: Pair) =>
  `$(${x > 0 ? "+" : "-"},${y > 0 ? "+" : "-"})$`;
const example = (triple: readonly number[]) =>
  `$(a,b,c)=(${triple.join(",")})$`;
const opening = tex`영이 아닌 세 수 $a$, $b$, $c$로 세 점 $\mathrm{P}(a,b)$, $\mathrm{Q}(b,c)$, $\mathrm{R}(c,a)$를 만들었다.`;
const prompt =
  /^영이 아닌 세 수 \$a\$, \$b\$, \$c\$로 세 점 \$\\mathrm\{P\}\(a,b\)\$, \$\\mathrm\{Q\}\(b,c\)\$, \$\\mathrm\{R\}\(c,a\)\$를 만들었다\. 점 \$\\mathrm\{P\}\$는 제\$([1-4])\$사분면 또는 제\$([1-4])\$사분면에 있고, 점 \$\\mathrm\{Q\}\$는 제\$([1-4])\$사분면 또는 제\$([1-4])\$사분면에 있다\. 점 \$\\mathrm\{R\}\$이 놓일 수 있는 사분면을 모두 구하시오\. 빠짐없이 구한 이유를 설명하고, 가능한 사분면마다 \$a\$, \$b\$, \$c\$의 예를 하나씩 쓰시오\.$/;
const question = tex`점 $\mathrm{R}$이 놓일 수 있는 사분면을 모두 구하시오. 빠짐없이 구한 이유를 설명하고, 가능한 사분면마다 $a$, $b$, $c$의 예를 하나씩 쓰시오.`;

function verifyPossible(content: string, figure?: Record<string, unknown>) {
  const [p, q, r, s] = read(content, figure, prompt).map(Number);
  const witnesses = new Map<number, number[]>();
  // The signs of actual coordinates suffice to test every quadrant. Distinct
  // magnitudes make it explicit that coordinate equality is not assumed.
  for (const b of [-3, 3]) {
    for (const a of [-2, 2]) {
      for (const c of [-4, 4]) {
        const target = quadrant(c, a);
        if (
          !witnesses.has(target) &&
          [p, q].includes(quadrant(a, b)) &&
          [r, s].includes(quadrant(b, c))
        )
          witnesses.set(target, [a, b, c]);
      }
    }
  }
  return [...witnesses].sort(([a], [b]) => a - b);
}

function twoQuadrantBranch([first, second]: number[]) {
  const key = `${first},${second}`;
  if (key === "1,4" || key === "2,3") return "두 사분면 · 가로 좌표의 부호가 같음";
  if (key === "1,2" || key === "3,4") return "두 사분면 · 세로 좌표의 부호가 같음";
  return "두 사분면 · 두 좌표의 부호가 함께 바뀜";
}

const conclusion = (labels: number[]) =>
  `가능한 사분면은 ${labels.map(name).join(", ")}이다.`;

function make(pChoices: number[], qChoices: number[]): ReasoningCase | null {
  const compatible = pChoices.flatMap((p) =>
    qChoices.flatMap((q) => {
      const [a, pB] = signs[p];
      const [qB, c] = signs[q];
      return pB === qB
        ? [{ p, q, triple: [a, pB, c] as Triple, result: quadrant(c, a) }]
        : [];
    }),
  );
  if (!compatible.length || compatible.length > 3) return null;
  const witnesses = new Map<number, Triple>();
  for (const { result, triple } of compatible) {
    if (!witnesses.has(result) || triple[1] < witnesses.get(result)![1])
      witnesses.set(result, triple);
  }
  const labels = [...witnesses.keys()].sort((a, b) => a - b);
  const answer = conclusion(labels);
  const from = (n: number) => signPair(signs[n]);
  const match = compatible
    .map(
      ({ p, q, result }) =>
        tex`점 $\mathrm{P}$가 ${name(p)}이고 점 $\mathrm{Q}$가 ${name(q)}이면 점 $\mathrm{R}$은 ${name(result)}에 놓인다.`,
    )
    .join(" ");
  const signatures = tex`점 $\mathrm{P}$의 부호는 ${pChoices.map(from).join(" 또는 ")}이고 점 $\mathrm{Q}$의 부호는 ${qChoices.map(from).join(" 또는 ")}이다.`;
  const examples = labels
    .map((result) => {
      const [a, b, c] = witnesses.get(result)!;
      return `${name(result)}의 예는 ${example([2 * a, 3 * b, 4 * c])}이다.`;
    })
    .join(" ");
  return {
    parameters: { pChoices: pChoices.join(","), qChoices: qChoices.join(",") },
    // Two-quadrant answers are told apart by which sign of R stays fixed, so
    // no branch holds more than half of the cases (the cyclic branch order
    // in reasoningFamilies.test needs that). Labels only: content, answer
    // and steps are unchanged.
    branch: labels.length === 1 ? "한 사분면" : twoQuadrantBranch(labels),
    content: tex`${opening} 점 $\mathrm{P}$는 ${pChoices.map(name).join(" 또는 ")}에 있고, 점 $\mathrm{Q}$는 ${qChoices.map(name).join(" 또는 ")}에 있다. ${question}`,
    answer: `${answer} ${examples}`,
    steps: [
      signatures,
      tex`$b$는 점 $\mathrm{P}$의 세로 좌표이자 점 $\mathrm{Q}$의 가로 좌표이므로 그 부호가 같은 짝만 가능하다. 그 외의 짝은 하나의 $b$에 서로 다른 부호를 요구하므로 제외된다.`,
      tex`가능한 짝에서 점 $\mathrm{R}$의 가로 좌표의 부호는 $c$의 부호이고 세로 좌표의 부호는 $a$의 부호이다. ${match}`,
      `각 수의 부호만 맞추면 되므로 절댓값을 차례로 $2$, $3$, $4$로 골라 실제 예를 만들 수 있다. ${examples}`,
      answer,
    ],
    methods: [
      mark(
        `${signatures} 두 점에서 공유하는 $b$의 부호가 같은 짝만 남겼다.`,
        "한 점의 두 후보를 각각 가로와 세로의 부호로 바꾸거나, 공유하는 좌표가 무엇인지 밝혔다.",
        "가운데 수의 부호가 양수인 경우와 음수인 경우로 나누어 두 점의 조건을 확인했다.",
        "두 점에서 모두 첫째 좌표의 부호를 비교했다.",
      ),
      mark(
        `가능한 짝을 모두 찾고 세 번째 점의 사분면을 바르게 판단했다. ${match} ${examples}`,
        "가능한 짝 하나로부터 세 번째 점의 사분면을 바르게 판단하거나 그 사분면의 실제 예를 하나 들었다.",
        "세 수의 부호 조합을 모두 적고 처음 두 점의 조건을 충족하는 줄마다 세 번째 점의 사분면을 확인했다.",
        "세 번째 점에서 두 좌표가 들어가는 순서를 바꾸었다.",
      ),
    ],
  };
}

const choices = numbers.flatMap((first, i) =>
  numbers.slice(i + 1).map((second) => [first, second]),
);

export const sharedQuadrantSign: ReasoningFamily = {
  id: "reasoning-m1-phase2-shared-quadrant-sign",
  grade: "중1",
  section: "순서쌍과 좌표평면(응용)",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "PQR",
  prerequisites: ["m1-04-01-c7"],
  title: "공유 좌표의 부호로 맞춰 보는 세 점의 사분면",
  insight:
    "각 점의 사분면 후보를 따로 고르면 공유 좌표의 부호가 달라질 수 있다. 공통 부호를 먼저 확인한 뒤 남은 두 부호를 세 번째 점의 순서로 읽는다.",
  cases: choices.flatMap((p) =>
    choices.flatMap((q) => {
      const task = make(p, q);
      return task ? [task] : [];
    }),
  ),
  solve(content, figure) {
    const found = verifyPossible(content, figure);
    const labels = found.map(([target]) => target);
    const examples = found.map(
      ([target, values]) => `${name(target)}의 예는 ${example(values)}이다.`,
    );
    return `${conclusion(labels)} ${examples.join(" ")}`;
  },
  methodEvidence(content, figure) {
    const options = read(content, figure, prompt).map(Number);
    return [
      [...new Set(options.map((n) => signPair(signs[n])))],
      verifyPossible(content, figure).map(([target]) => name(target)),
    ];
  },
};
