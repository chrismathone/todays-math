import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { assertMatches, assignEdition, buildDraft, readLesson } from "./extract-checks.mjs";

const read = (id) => JSON.parse(readFileSync(new URL("checks/" + id + ".json", import.meta.url), "utf8"));

test("공통 지시는 검수한 문항에만 한 자료로 연결한다", () => {
  const cases = [
    ["m2-1-5-exponent-laws", [1, 2, 3, 4], "다음 식을 간단히 하시오."],
    ["m2-1-6-monomial", [1, 2, 3], "다음 식을 계산하시오."],
    ["m2-1-7-poly-add-sub", [1, 2, 3], "다음 식을 계산하시오."],
    ["m2-1-8-poly-mul-div", [1, 2, 3], "다음 식을 계산하시오."],
    ["m2-4-5-equation", [1, 2, 3], "다음 직선의 방정식을 구하시오."],
  ];
  for (const [id, ordinals, markdown] of cases) {
    const file = read(id);
    const [material] = file.sharedMaterials;
    assert.equal(file.sharedMaterials.length, 1);
    assert.equal(material.kind, "instruction");
    assert.equal(material.markdown, markdown);
    assert.deepEqual(material.problemNumbers, ordinals);
    assert.deepEqual(file.problems.filter((q) => q.sharedMaterialIds.includes(material.id)).map((q) => q.ordinal), ordinals);
    assert(!file.problems.some((q) => q.prompt.includes(markdown)));
    assert.equal(file.textbookSupplements[0].evidence.cues.length, ordinals.length);
    assertMatches(file, readLesson(id));
  }
});

test("칠판의 수식 세 보기는 원 순서와 부호를 유지하고 발문에서 한 번만 분리한다", () => {
  const linear = read("m2-4-4-property").problems[1];
  assert.deepEqual(linear.choices.map(({ markdown }) => markdown),
    ["$y=2x+1$", "$y=-3x$", "$y=\\dfrac{1}{2}x-1$"]);
  const quadratic = read("m3-4-1-quad-func").problems[1];
  assert.deepEqual(quadratic.choices.map(({ markdown }) => markdown),
    ["$y=x^2$", "$y=-2x^2$", "$y=\\frac{1}{3}x^2$"]);
  for (const q of [linear, quadratic]) assert(!q.choices.some(({ markdown }) => q.prompt.includes(markdown)));
});

test("단독 문항이 공통 자료를 가리키고 학생용 위치어와 자료 줄을 보존한다", () => {
  const dice = read("m2-9-3-probability");
  const [condition] = dice.sharedMaterials;
  assert.equal(condition.markdown, "서로 다른 주사위 두 개를 동시에 던진다.");
  assert.deepEqual(condition.problemNumbers, [2, 3]);
  assert.deepEqual(dice.problems.slice(1).map((q) => q.sharedMaterialIds), [[condition.id], [condition.id]]);
  assert.doesNotMatch(dice.problems[2].prompt, /2번에서/u);
  const box = read("m3-7-3-box-plot");
  assert.deepEqual(box.sharedMaterials[0].problemNumbers, [1, 2]);
  assert.match(box.problems[1].prompt, /^공통 자료/u);
  assert.deepEqual(box.problems[1].sharedMaterialIds, [box.sharedMaterials[0].id]);
  const dispersion = read("m3-7-1-dispersion");
  assert.deepEqual(dispersion.sharedMaterials[0].markdown.split("\n"), ["A : 7, 8, 8, 8, 9", "B : 4, 6, 8, 10, 12"]);
  assert.match(dispersion.problems[0].prompt, /^⟦기록 위치⟧/u);
  assert.match(read("m2-2-3-condition").problems[3].prompt, /⟦수직선 위치⟧/u);
  const scatter = read("m3-7-2-scatter");
  assert.match(scatter.problems[1].prompt, /^⟦산점도 위치⟧/u);
  assert.match(scatter.problems[0].answer.shortMarkdown, /\(3\) 상관관계가 없다/u);
});

test("교재 보충과 수록 판은 정본 지문과 별도로 대조한다", () => {
  const id = "m3-5-2-trig-values";
  const file = read(id);
  const lesson = readLesson(id);
  // 보충 반영 전 원천에 기록했던 영상 대조 지문.
  const boardRevision = "68836f1b4de80277e2f3faa40d2395986a8135c50dc2b74ce6399bae9efa2882";
  assert.equal(file.sourceRevision, boardRevision);
  file.video.sourceRevision = boardRevision;
  assertMatches(file, lesson);
  assertMatches(buildDraft(lesson), lesson);
  assert.match(file.problems[1].prompt, /소수 넷째 자리까지 반올림한 값이다/u);
  assert.match(file.problems[1].solution.markdown, /^제시된 값/u);
});

test("보충을 핑계로 수·부호·답을 바꾸거나 자료 줄을 없애면 수록 판을 다시 찍어도 거절한다", () => {
  const trigId = "m3-5-2-trig-values";
  const trig = read(trigId);
  trig.problems[1].prompt = trig.problems[1].prompt.replace("1.2799", "1.2798");
  assignEdition(trig);
  assert.throws(() => assertMatches(trig, readLesson(trigId)), /발문·표시 번호·보기/u);

  const linearId = "m2-4-4-property";
  const linear = read(linearId);
  linear.problems[1].choices[1].markdown = "$y=+3x$";
  assignEdition(linear);
  assert.throws(() => assertMatches(linear, readLesson(linearId)), /발문·표시 번호·보기/u);

  const changedAnswer = read(trigId);
  changedAnswer.problems[1].answer.shortMarkdown = "$51^\\circ$";
  changedAnswer.textbookSupplements[0].answer = changedAnswer.problems[1].answer;
  assignEdition(changedAnswer);
  assert.throws(() => assertMatches(changedAnswer, readLesson(trigId)), /선언한 교재 보충/u);

  const invented = read(trigId);
  invented.textbookSupplements[0].to += "정답은 51도다.";
  assignEdition(invented);
  assert.throws(() => assertMatches(invented, readLesson(trigId)), /선언한 교재 보충/u);

  const dispersionId = "m3-7-1-dispersion";
  const dispersion = read(dispersionId);
  dispersion.sharedMaterials[0].markdown = dispersion.sharedMaterials[0].markdown.replace("\n", " ");
  assignEdition(dispersion);
  assert.throws(() => assertMatches(dispersion, readLesson(dispersionId)), /공유 자료 내용이나 줄/u);
});
