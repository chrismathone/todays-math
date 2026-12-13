import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { assertMatches, assignEdition, buildDraft, middleLessonIds, readLesson } from "./extract-checks.mjs";

const root = new URL("checks/", import.meta.url);
const read = (id) => JSON.parse(readFileSync(new URL(`${id}.json`, root), "utf8"));

test("중등 정규 130편에서 구조 초안과 수록 판 400문항을 빠짐없이 대조한다", () => {
  const ids = middleLessonIds();
  assert.equal(ids.length, 130);
  assert.deepEqual(readdirSync(root).filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -5)).sort(), ids);
  const totals = { 중1: 0, 중2: 0, 중3: 0 };
  const pilotIds = new Set(["m1-4-1-coordinate", "m1-8-3-frequency-table",
    "m2-6-2-similar-triangles", "m3-6-4-inscribed-angle-use"]);
  for (const id of ids) {
    const file = read(id);
    assertMatches(file, readLesson(id));
    totals[file.lecture.grade] += file.problems.length;
    if (pilotIds.has(id)) assert(file.editionRevision, `${id} 시범의 수록 판이 없습니다.`);
  }
  assert.deepEqual(totals, { 중1: 152, 중2: 177, 중3: 71 });
});

test("번호 없는 단일 문항은 내부 순번만 두고 화면의 풀이 지시는 분리한다", () => {
  const ids = ["m1-1-2-factorization", "m2-3-6-number-avg-age", "m2-3-7-price-rate-shape",
    "m2-3-8-work-speed", "m2-3-9-salt-ratio-alloy"];
  for (const id of ids) {
    const [q] = read(id).problems;
    assert.equal(q.ordinal, 1);
    assert.equal(q.displayNumber, null);
    assert(q.source.readMarkers.length);
  }
  const q = read(ids[0]).problems[0];
  assert.equal(q.prompt, "90 을 소인수분해하고, 약수의 개수를 구하시오.");
  assert.doesNotMatch(q.prompt, /곱한다/u);
});

test("같은 면에서 공통 지시와 공통 자료의 범위를 한 문항씩 확인한다", () => {
  const factor = read("m3-2-3-factoring-use");
  assert.deepEqual(factor.sharedMaterials.map((material) => material.problemNumbers), [[1, 2], [3, 4]]);
  const stems = read("m1-8-2-stem-leaf");
  assert.equal(stems.sharedMaterials[0].caption.markdown, "어느 반 학생들의 수학 점수 (6|3은 63점)");
  assert.deepEqual(stems.sharedMaterials[0].problemNumbers, [1, 2, 3]);
  assert.equal(stems.problems[3].sharedMaterialIds.length, 0);
  const box = read("m3-7-3-box-plot");
  assert.deepEqual(box.sharedMaterials[0].problemNumbers, [1, 2]);
  assert(!box.problems.some((q) => q.figures.length));
});

test("공백 없이 이어지는 보기와 연립방정식 번호, 보기의 쉼표를 구분한다", () => {
  const q = read("m1-1-3-gcd").problems[3];
  assert.deepEqual(q.choices.map((choice) => [choice.label, choice.markdown]),
    [["①", "12, 27"], ["②", "14, 25"], ["③", "16, 30"]]);
  const system = read("m2-3-1-system").problems[1];
  assert.match(system.prompt, /①.*②/u);
  assert.deepEqual(system.choices.map((choice) => choice.markdown), ["$(1, 3)$", "$(2, 2)$", "$(3, 1)$"]);
  const rational = read("m1-2-1-integer-rational");
  assert.equal(rational.problems[1].choiceSourceOrdinal, 1);
  assert.equal(rational.problems[0].choices.length, 6);
  const merged = read("m1-3-2-polynomial");
  assert.deepEqual(merged.problems[1].choices.map((choice) => choice.label), ["①", "②", "③", "④", "⑤"]);
});

test("그림 보기는 원래 순서와 문제별 귀속을 지키고 학생 그림에 풀이 동작을 섞지 않는다", () => {
  const id = "m1-4-3-graph";
  const file = read(id);
  const [, ...questions] = file.problems;
  for (const q of questions) {
    assert.deepEqual(q.choices.map((choice) => choice.label), ["ㄱ", "ㄴ", "ㄷ"]);
    assert(q.choices.every((choice, index) =>
      q.figures.some((figure) => figure.id === choice.figureId && figure.choiceIndex === index + 1)));
    assert(q.figures.every((figure) => figure.spec.actions.every((action) =>
      !["hatch", "circle", "underline"].includes(action.type))));
  }
  questions[0].choices[1].figureId = questions[1].choices[1].figureId;
  assert.throws(() => assertMatches(file, readLesson(id)), /발문·표시 번호·보기/u);
  const scatter = read("m3-7-2-scatter");
  assert(!scatter.problems[0].figures.length);
  assert.equal(scatter.problems[1].figures[0].source.actions[0].segment, 15);
  assert.equal(scatter.problems[1].figures[0].spec.actions.filter((a) => a.type === "pt").length, 11);
});

test("구조 초안에서 그림 동작 변이·자산 변이·수록 데이터 삽입을 거절한다", () => {
  const id = "m1-5-7-congruence";
  const lesson = readLesson(id);
  const file = read(id);
  file.problems[0].figures[0].spec.actions[8].text = "9cm";
  assert.throws(() => assertMatches(file, lesson), /학생 그림의 정본 동작/u);
  const svg = read(id);
  svg.problems[0].figures[0].svg += " ";
  if (svg.editionRevision !== null) assignEdition(svg);
  assert.throws(() => assertMatches(svg, lesson), /그림 SVG 지문/u);
  const content = buildDraft(lesson);
  content.problems[0].answer = { kind: "text", shortMarkdown: "시험" };
  assert.throws(() => assertMatches(content, lesson), /구조 초안/u);
});

test("수록한 공유 그림과 수직선 답 그림을 정본에 대조한다", () => {
  const histogram = read("m1-8-4-histogram");
  histogram.sharedMaterials.find((material) => material.kind === "figure").figure.svg += " ";
  assert.throws(() => assertMatches(histogram, readLesson(histogram.lecture.id)), /그림 SVG 지문/u);

  const inequality = read("m2-2-2-solve");
  const [question] = inequality.problems;
  const [figure] = question.answerFigures;
  assert.equal(question.answer.kind, "figure");
  assert.equal(question.solution.layout, "full-width");
  assert.equal(question.figures.length, 0);
  assert(figure.spec.actions.some((action) => action.type === "line" && action.arrow));
  const boundary = figure.spec.actions.find((action) => action.type === "arc");
  assert(boundary);
  boundary.cx += 1;
  assignEdition(inequality);
  assert.throws(() => assertMatches(inequality, readLesson(inequality.lecture.id)), /판서 동작이 정본과/u);
});
