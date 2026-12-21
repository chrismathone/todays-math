import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const prompt =
  /면 가, 나, 다는 서로 다른 평면이다\. 면 가와 면 나는 직선 \$\\overleftrightarrow\{\\mathrm\{AB\}\}\$에서, 면 가와 면 다는 이와 다른 직선 \$\\overleftrightarrow\{\\mathrm\{AC\}\}\$에서 만난다\. 서로 다른 두 점 \$\\mathrm\{P\}\$, \$\\mathrm\{Q\}\$는 모두 면 나와 면 다 위에 있다\. 세 점 \$\\mathrm\{A,P,Q\}\$는 서로 다르고, \$\\overline\{\\mathrm\{AP\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AQ\}\}=(\d+)\$, \$\\overline\{\\mathrm\{PQ\}\}=(\d+)\$이다\. 면 나와 면 다의 교선을 직선의 기호로 쓰고, 선분 \$\\overline\{\\mathrm\{PQ\}\}\$와 면 가가 만나는지 근거를 들어 설명하시오\./u;

const intersection = tex`교선은 직선 $\overleftrightarrow{\mathrm{PQ}}$이다.`;
const conclusion = (meets: boolean) =>
  `${intersection} ${meets ? tex`선분 $\overline{\mathrm{PQ}}$와 면 가는 점 $\mathrm{A}$에서 만난다.` : tex`선분 $\overline{\mathrm{PQ}}$와 면 가는 만나지 않는다.`}`;
const segmentQuestion = tex`면 나와 면 다의 교선을 직선의 기호로 쓰고, 선분 $\overline{\mathrm{PQ}}$와 면 가가 만나는지 근거를 들어 설명하시오.`;
const rayQuestion = tex`면 나와 면 다의 교선을 직선의 기호로 쓰고, 선분 $\overline{\mathrm{PQ}}$와 반직선 $\overrightarrow{\mathrm{PQ}}$ 중 면 가에 닿는 것을 모두 고르시오. 닿는 점과 시작점 사이의 거리도 구하고, 이유를 설명하시오.`;

function rayAnswer(ap: number) {
  return tex`${intersection} 반직선 $\overrightarrow{\mathrm{PQ}}$만 면 가에 닿는다. 닿는 점 $\mathrm{A}$와 시작점 $\mathrm{P}$ 사이의 거리는 $${ap}$이다.`;
}

type Middle = "A" | "P" | "Q";

function make(middle: Middle, near: number, gap: number): ReasoningCase {
  const [ap, aq, pq] =
    middle === "A"
      ? [near, gap, near + gap]
      : middle === "P"
        ? [near, near + gap, gap]
        : [near + gap, near, gap];
  const order = tex`$\mathrm{${middle}}$가 나머지 두 점 사이에 있다.`;
  const distance =
    middle === "A"
      ? `${ap}+${aq}=${pq}`
      : middle === "P"
        ? `${ap}+${pq}=${aq}`
        : `${aq}+${pq}=${ap}`;
  const shared = tex`두 점 $\mathrm{P}$, $\mathrm{Q}$가 면 나와 면 다에 모두 놓여 있으므로 두 면의 교선은 직선 $\overleftrightarrow{\mathrm{PQ}}$이다.`;
  const onlyA = tex`직선 $\overleftrightarrow{\mathrm{AB}}$와 $\overleftrightarrow{\mathrm{AC}}$가 모두 점 $\mathrm{A}$를 지나므로 $\mathrm{A}$는 세 면에 모두 속한다. 세 면에 공통인 점은 면 가에 놓인 이 두 직선의 공통점이어야 한다. 서로 다른 두 직선이므로 공통점은 $\mathrm{A}$뿐이다.`;
  const measure = `한 직선 위의 서로 다른 세 점 중 가운데 점을 끝점으로 하는 두 선분의 길이를 더하면 양 끝점 사이의 길이가 된다. 주어진 길이에서 $${distance}$이므로 ${order}`;
  return {
    parameters: { ap, aq, pq },
    branch: `${middle}가 가운데`,
    content: tex`면 가, 나, 다는 서로 다른 평면이다. 면 가와 면 나는 직선 $\overleftrightarrow{\mathrm{AB}}$에서, 면 가와 면 다는 이와 다른 직선 $\overleftrightarrow{\mathrm{AC}}$에서 만난다. 서로 다른 두 점 $\mathrm{P}$, $\mathrm{Q}$는 모두 면 나와 면 다 위에 있다. 세 점 $\mathrm{A,P,Q}$는 서로 다르고, $\overline{\mathrm{AP}}=${ap}$, $\overline{\mathrm{AQ}}=${aq}$, $\overline{\mathrm{PQ}}=${pq}$이다. 면 나와 면 다의 교선을 직선의 기호로 쓰고, 선분 $\overline{\mathrm{PQ}}$와 면 가가 만나는지 근거를 들어 설명하시오.`,
    answer: conclusion(middle === "A"),
    steps: [
      shared,
      onlyA,
      tex`따라서 직선 $\overleftrightarrow{\mathrm{PQ}}$와 면 가는 $\mathrm{A}$에서만 만난다. 선분이 이 점을 포함하는지는 세 점의 순서로 알 수 있다.`,
      measure,
      conclusion(middle === "A"),
    ],
    methods: [
      mark(
        `${shared} ${onlyA}`,
        "두 평면의 공통인 두 점으로 교선을 정하거나, 세 평면에 공통인 점이 하나뿐임을 설명했다.",
        tex`두 평면에 모두 속하는 점 $\mathrm{A}$와 $\mathrm{P}$로 직선 $\overleftrightarrow{\mathrm{AP}}$를 교선으로 정한 뒤, 이 직선의 점 중 면 가에도 속하는 점은 직선 $\overleftrightarrow{\mathrm{AB}}$와 $\overleftrightarrow{\mathrm{AC}}$에 함께 놓여야 함을 설명했다.`,
        "세 면 중 두 면에만 속하는 점을 세 면의 공통점으로 보았다.",
      ),
      mark(
        measure,
        "가운데 점 후보 하나를 골라 두 부분 길이의 합을 실제 전체 길이와 비교했다.",
        "가장 긴 선분의 양 끝을 먼저 찾고 남은 점이 그 사이에 있음을 설명했다.",
        "교선 위에 있는 점은 모두 주어진 선분에도 놓인다고 보았다.",
      ),
    ],
  };
}

function verify(content: string, figure?: Record<string, unknown>) {
  const [ap, aq, pq] = read(content, figure, prompt).map(Number);
  if (![ap, aq, pq].every((length) => length > 0))
    throw new Error("세 점은 서로 달라야 합니다.");
  const choices = [
    { middle: "A", parts: [ap, aq], whole: pq },
    { middle: "P", parts: [ap, pq], whole: aq },
    { middle: "Q", parts: [aq, pq], whole: ap },
  ].filter(({ parts: [left, right], whole }) => left + right === whole);
  if (choices.length !== 1)
    throw new Error("교선 위의 점 순서를 확인해야 합니다.");
  return choices[0];
}

function makeRay(near: number, extension: number): ReasoningCase {
  const segment = make("Q", near, extension);
  const ap = near + extension;
  const distance = tex`$\mathrm{Q}$가 $\mathrm{P}$와 $\mathrm{A}$ 사이에 있다. 그러므로 $\mathrm{P}$에서 $\mathrm{Q}$ 쪽으로 나아가면 $\mathrm{Q}$를 지나 $\mathrm{A}$에 닿는다. 반직선에는 이 연장 부분이 포함되지만 선분에는 포함되지 않는다. 시작점에서 닿는 점까지의 거리는 $\overline{\mathrm{PQ}}+\overline{\mathrm{QA}}=${extension}+${near}=${ap}$이다.`;
  return {
    parameters: { ...segment.parameters, ray: true },
    branch: "같은 방향으로 선분을 연장해 교점에 닿음",
    content: segment.content.replace(segmentQuestion, rayQuestion),
    answer: rayAnswer(ap),
    steps: [...segment.steps.slice(0, -1), distance, rayAnswer(ap)],
    methods: [
      segment.methods[0],
      mark(
        distance,
        "세 점의 순서를 바르게 정했거나, 반직선의 연장 부분에 교점이 놓인다고 설명했다.",
        "점의 순서를 표시한 직선에 선분과 반직선을 각각 표시하고 교점까지의 거리를 읽었다.",
        "반직선도 선분처럼 두 점 사이에서 끝난다고 판단했다.",
      ),
    ],
  };
}

function verifyRay(content: string, figure?: Record<string, unknown>) {
  const { middle, parts, whole } = verify(
    content.slice(0, -rayQuestion.length) + segmentQuestion,
    figure,
  );
  if (middle !== "Q") throw new Error("연장선에 닿는 점을 확인해야 합니다.");
  const [aq, pq] = parts;
  return { ap: whole, aq, pq };
}

export const planeSeam: ReasoningFamily = {
  id: "reasoning-m1-phase2-plane-seam",
  grade: "중1",
  section: "점, 선, 면",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCPQ",
  title: "세 면의 공통점이 교선의 선분 안에 드는지 판정하기",
  insight:
    "두 교선의 유일한 교점으로 세 면에 공통인 점을 찾고, 같은 직선 위 세 거리로 가운데 점을 판정한다.",
  cases: [
    ...(["A", "P", "Q"] as const).flatMap((middle) =>
      [3, 4, 5, 6].flatMap((near) =>
        [2, 7].map((gap) => make(middle, near, gap)),
      ),
    ),
    ...[2, 4, 5, 7].flatMap((near) =>
      [3, 6].map((extension) => makeRay(near, extension)),
    ),
  ],
  solve(content, figure) {
    if (content.endsWith(rayQuestion))
      return rayAnswer(verifyRay(content, figure).ap);
    return conclusion(verify(content, figure).middle === "A");
  },
  methodEvidence(content, figure) {
    const seam = [
      tex`직선 $\overleftrightarrow{\mathrm{PQ}}$`,
      tex`$\mathrm{A}$뿐이다`,
    ];
    if (content.endsWith(rayQuestion)) {
      const { ap, aq, pq } = verifyRay(content, figure);
      return [seam, [`${pq}+${aq}=${ap}`, "반직선에는 이 연장 부분이 포함"]];
    }
    const {
      middle,
      parts: [left, right],
      whole,
    } = verify(content, figure);
    return [
      seam,
      [
        `$${left}+${right}=${whole}$`,
        tex`$\mathrm{${middle}}$가 나머지 두 점 사이`,
      ],
    ];
  },
};
