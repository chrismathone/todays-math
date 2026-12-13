import assert from "node:assert/strict";

const narration = (...marks) => ({
  kind: "narration",
  cues: marks.map(([segment, marker]) => ({ segment, marker })),
});
const layout = { kind: "page-layout", reason: "지면 배치" };

const instruction = (problems, markdown, evidence) => ({
  kind: "material", id: "textbook-instruction-1", materialKind: "instruction",
  problems, markdown, evidence,
});

// 검수에서 확인한 보충을 정본에서 다시 만든다. 저장된 원천의 보충을 실행하지 않는다.
const rules = new Map(Object.entries({
  "m2-1-5-exponent-laws": [
    instruction([1, 2, 3, 4], "다음 식을 간단히 하시오.", narration([13, "n0"], [13, "n2"], [14, "o0"], [15, "p0"])),
  ],
  "m2-1-6-monomial": [
    instruction([1, 2, 3], "다음 식을 계산하시오.", narration([14, "o0"], [15, "p0"], [16, "q0"])),
  ],
  "m2-1-7-poly-add-sub": [
    instruction([1, 2, 3], "다음 식을 계산하시오.", narration([14, "n0"], [15, "o0"], [16, "p0"])),
  ],
  "m2-1-8-poly-mul-div": [
    instruction([1, 2, 3], "다음 식을 계산하시오.", narration([13, "n0"], [14, "o0"], [15, "p0"])),
  ],
  "m2-2-3-condition": [{
    kind: "position", ordinal: 4, token: "⟦수직선 위치⟧", target: "figure",
    word: "오른쪽", alternatives: { right: "오른쪽", next: "다음 수직선" }, evidence: layout,
  }],
  "m2-4-4-property": [{
    kind: "choices", ordinal: 2, evidence: narration([13, "read14_1"], [13, "read14_2"]),
    before: "그래프의 방향이 $y$축 방향에 가장 가까운 것 ", after: "",
    prompt: "그래프의 방향이 $y$축 방향에 가장 가까운 것을 고르시오.",
  }],
  "m2-4-5-equation": [
    instruction([1, 2, 3], "다음 직선의 방정식을 구하시오.", narration([12, "read13_1"], [13, "read14_1"], [14, "read15_1"])),
  ],
  "m2-7-1-triangle-parallel": [{
    kind: "prompt", ordinal: 3,
    from: "점 $D$, $E$가 두 변 $AB$, $AC$의 연장선 위에 있고",
    to: "점 $D$, $E$는 각각 변 $BA$, $CA$를 $A$ 쪽으로 연장한 부분 위에 있고",
    evidence: {
      ...narration([13, "q6"], [13, "q7"]),
      reason: "AD가 AB보다 짧고 D가 선분 밖에 있으므로 A 쪽이다. BC와 DE가 평행이어서 E도 A 쪽이다.",
    },
  }],
  "m2-7-3-parallel-lines": [{
    kind: "prompt", ordinal: 1, from: "일 때 $x$의 값은?",
    to: "이다. 나열한 선분이 두 직선에서 같은 순서로 대응할 때 $x$의 값은?",
    evidence: {
      ...narration([9, "q0"], [9, "q1"]),
      reason: "낭독과 판서에서 8 대 x를 12 대 9와 같은 순서로 대응시킨다.",
    },
  }],
  "m2-9-3-probability": [{
    kind: "material", id: "textbook-data-1", materialKind: "data", problems: [2, 3],
    markdown: "서로 다른 주사위 두 개를 동시에 던진다.",
    edits: [
      { ordinal: 2, from: "서로 다른 주사위 두 개를 동시에 던질 때, ", to: "" },
      { ordinal: 3, from: "2번에서 ", to: "" },
    ],
    evidence: narration([15, "p0"], [16, "read17_1"]),
  }],
  "m3-4-1-quad-func": [{
    kind: "choices", ordinal: 2, evidence: narration([15, "p0"]),
    before: "", after: " 중 폭이 가장 좁은 것",
    prompt: "다음 중 폭이 가장 좁은 것을 고르시오.",
  }],
  "m3-5-2-trig-values": [{
    kind: "prompt", ordinal: 2,
    from: "다음을 보고 $\\tan x=1.2799$인 $x$의 크기를 구하시오.",
    to: "아래 값은 소수 넷째 자리까지 반올림한 값이다. 제시된 세 각 중 반올림하여 $\\tan x=1.2799$로 나타나는 각 $x$의 크기를 구하시오.",
    evidence: {
      ...narration([18, "s-values"], [18, "s0"]),
      reason: "칠판과 낭독에서 탄젠트 값을 소수 넷째 자리까지 제시한다.",
    },
  }],
  "m3-7-1-dispersion": [
    {
      kind: "material", id: "textbook-data-1", materialKind: "data", problems: [1],
      markdown: "A : 7, 8, 8, 8, 9\nB : 4, 6, 8, 10, 12",
      edits: [{ ordinal: 1, from: " A : 7, 8, 8, 8, 9 B : 4, 6, 8, 10, 12", to: "" }],
      evidence: narration([17, "r-data"]),
    },
    {
      kind: "position", ordinal: 1, token: "⟦기록 위치⟧", target: "textbook-data-1",
      word: "앞의", alternatives: { before: "앞의", next: "다음" }, evidence: layout,
    },
  ],
  "m3-7-2-scatter": [{
    kind: "position", ordinal: 2, token: "⟦산점도 위치⟧", target: "figure",
    word: "오른쪽", alternatives: { right: "오른쪽", next: "다음" }, evidence: layout,
  }],
  "m3-7-3-box-plot": [{
    kind: "material-reference", ordinal: 2, materialId: "data-1",
    from: "첫 번째 문제의 자료", to: "공통 자료",
    evidence: narration([17, "r-data"], [18, "s0"]),
  }],
}));

function replacePrompt(draft, { ordinal, from, to }) {
  const problem = draft.problems[ordinal - 1];
  const parts = problem.prompt.split(from);
  assert.equal(parts.length, 2, `${draft.lecture.id} ${ordinal}번 교재 보충 위치가 달라졌습니다.`);
  problem.prompt = parts.join(to);
}

function splitMathChoices(problem, rule) {
  const { before, after, prompt } = rule;
  const text = problem.prompt;
  assert(text.startsWith(before) && text.endsWith(after) && !problem.choices.length,
    "발문 속 보기의 경계가 달라졌습니다.");
  const list = text.slice(before.length, text.length - after.length);
  assert.match(list, /^\$[^$]+\$(?:, \$[^$]+\$){2}$/u, "발문 속 세 보기의 구분이 달라졌습니다.");
  problem.prompt = prompt;
  problem.choices = [...list.matchAll(/\$[^$]+\$/gu)].map(([markdown]) => ({ label: null, markdown }));
}

export function applyTextbookSupplements(draft, lesson, linkMaterial) {
  const authored = rules.get(lesson.id);
  if (!authored) return;
  const supplements = structuredClone(authored);
  for (const rule of supplements) {
    for (const { segment, marker } of rule.evidence.cues ?? []) {
      assert(lesson.segments[segment]?.say?.includes(`[[${marker}]]`), "교재 보충의 낭독 표지를 찾지 못했습니다.");
    }
    const problem = draft.problems[rule.ordinal - 1];
    switch (rule.kind) {
      case "material": {
        const material = { id: rule.id, kind: rule.materialKind, markdown: rule.markdown,
          problemNumbers: rule.problems, source: { kind: "textbook-supplement" } };
        assert(!draft.sharedMaterials.some(({ id }) => id === material.id), "교재 보충의 공유 자료 ID가 겹칩니다.");
        for (const edit of rule.edits ?? []) replacePrompt(draft, edit);
        draft.sharedMaterials.push(material);
        linkMaterial(draft.problems, material);
        break;
      }
      case "material-reference":
        assert(problem.sharedMaterialIds.includes(rule.materialId), "교재 보충에서 가리키는 공통 자료가 없습니다.");
        replacePrompt(draft, rule);
        break;
      case "prompt":
        replacePrompt(draft, rule);
        break;
      case "choices":
        splitMathChoices(problem, rule);
        break;
      case "position":
        assert(rule.target === "figure" ? problem.figures.length : problem.sharedMaterialIds.includes(rule.target),
          "위치어가 가리키는 학생 그림이나 자료가 없습니다.");
        replacePrompt(draft, { ordinal: rule.ordinal, from: rule.word, to: rule.token });
        break;
    }
  }
  draft.textbookSupplements = supplements;
}
