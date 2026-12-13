import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import sharp from "sharp";
import { assertMatches, assignEdition, boardLatex, buildDraft, readLesson } from "./extract-checks.mjs";

const ids = new Map([
  ["m1-8-3-frequency-table", [3, "J10803"]],
  ["m2-6-2-similar-triangles", [3, "J20602"]],
  ["m3-6-4-inscribed-angle-use", [4, "J30604"]],
  ["m1-4-1-coordinate", [3, "J10401"]],
]);
const stored = (id) => JSON.parse(readFileSync(new URL(`checks/${id}.json`, import.meta.url), "utf8"));
const face = (lesson) => lesson.pages.find((page) => page.badge === "Q");

test("시범 네 편의 원천이 정본과 같고 독립 검수 전으로 남는다", () => {
  const externalIds = new Set();
  for (const [id, [count, unitCode]] of ids) {
    const file = stored(id);
    assertMatches(file, readLesson(id));
    assert.equal(file.lecture.unitCode, unitCode);
    assert.equal(file.problems.length, count);
    assert.equal(file.review.status, "needs-independent-review");
    assert.equal(file.video.conceptLectureId, null);
    for (const question of file.problems) {
      assert(question.source.blocks.length);
      assert(question.source.readMarkers.length);
      assert.equal(question.verification.length, 2);
      assert(!externalIds.has(question.externalId));
      externalIds.add(question.externalId);
    }
  }
  assert.equal(externalIds.size, 13);
});

test("표시 태그·줄바꿈·공백과 발문 밑줄 길이의 차이를 정규화한다", () => {
  const id = "m1-8-3-frequency-table";
  const lesson = readLesson(id);
  face(lesson).blocks[2].html = face(lesson).blocks[2].html
    .replace("20분 미만인", "<em>20분</em>\n   미만인").replace("<br>", " \r\n ");
  lesson.segments[11].actions.m0[0].until = "다른끝";
  const file = stored(id);
  file.problems[1].prompt = file.problems[1].prompt.replace("통학 시간", "통학\n   시간");
  assertMatches(file, lesson);
});

test("원천 파일과 정본에서 발문 숫자 하나가 바뀌면 각각 실패한다", () => {
  const id = "m2-6-2-similar-triangles";
  const lesson = readLesson(id);
  const file = stored(id);
  file.problems[2].prompt = file.problems[2].prompt.replace("=6", "=7");
  assert.throws(() => assertMatches(file, lesson), /발문·표시 번호·보기/u);
  face(lesson).blocks[2].html = face(lesson).blocks[2].html.replace("=6", "=7");
  assert.throws(() => assertMatches(stored(id), lesson), /발문·표시 번호·보기/u);
});

test("수식 부호와 단위의 차이를 잡는다", () => {
  const id = "m1-4-1-coordinate";
  const file = stored(id);
  file.problems[2].prompt = file.problems[2].prompt.replace("b-2", "b+2");
  assert.throws(() => assertMatches(file, readLesson(id)), /발문·표시 번호·보기/u);
  const similar = "m2-6-2-similar-triangles";
  const unit = stored(similar);
  unit.problems[2].prompt = unit.problems[2].prompt.replace("cm", "m");
  assert.throws(() => assertMatches(unit, readLesson(similar)), /발문·표시 번호·보기/u);
});

test("보기 표지와 순서를 지키고 발문 식의 번호를 분리하지 않는다", () => {
  const lesson = readLesson("m1-8-3-frequency-table");
  face(lesson).blocks[3].html = String.raw`<span id="q3">3. 하나를 고르시오.<br>① $\f{1}{2}$<br>② $\o{AB}$</span>`;
  const draft = buildDraft(lesson);
  assert.deepEqual(draft.problems[2].choices, [
    { label: "①", markdown: String.raw`$\frac{1}{2}$` },
    { label: "②", markdown: String.raw`$\overline{AB}$` },
  ]);
  assertMatches(draft, lesson);
  draft.problems[2].choices.reverse();
  assert.throws(() => assertMatches(draft, lesson), /보기/u);
  face(lesson).blocks[3].html = '<span id="q3">3. 식 ① $x+1=2$, ② $x-1=0$을 비교하시오.</span>';
  const ambiguous = buildDraft(lesson).problems[2];
  assert.deepEqual(ambiguous.choices, []);
  assert.equal(ambiguous.unresolvedChoiceLayout, true);
  assert.match(ambiguous.prompt, /①.*②/u);
  assert.equal(boardLatex(String.raw`\f{\o{AB}}{\r{2}} · \d{3} · \h{AB}`),
    String.raw`\frac{\overline{AB}}{\sqrt{2}} · \dot{3} · \overgroup{AB}`);
});

test("공유 표의 칸·범위 표시·읽는 문항의 차이를 잡는다", () => {
  const id = "m1-8-3-frequency-table";
  const table = stored(id);
  assert.deepEqual(table.sharedMaterials[0].problemNumbers, [1, 2, 3]);
  assert.deepEqual(table.problems.map((q) => q.sharedMaterialIds), [["table-1"], ["table-1"], ["table-1"]]);
  table.sharedMaterials[0].rows[1][1].markdown = "5";
  assert.throws(() => assertMatches(table, readLesson(id)), /공유 표/u);
  const lesson = readLesson(id);
  face(lesson).blocks[0].html = face(lesson).blocks[0].html.replace("<sup>미만</sup>", "<sup>이하</sup>");
  assert.throws(() => assertMatches(stored(id), lesson), /공유 표/u);
  const broken = stored(id);
  broken.sharedMaterials[0].problemNumbers.pop();
  assert.throws(() => assertMatches(broken, readLesson(id)), /공유 표/u);
});

test("정답 판서는 후보로 남기고, 수록본 대조는 풀이 판서의 변경도 잡는다", () => {
  const id = "m3-6-4-inscribed-angle-use";
  const lesson = readLesson(id);
  const draft = buildDraft(lesson);
  assert.deepEqual(draft.problems[0].answerCandidates.map(({ kind, latex }) => [kind, latex]),
    [["ring", "70°"], ["ring", "105°"]]);
  assert.deepEqual(draft.problems[3].answerCandidates.map(({ kind, latex }) => [kind, latex]),
    [["ring", "30°"], ["therefore", "∴ 150°"], ["ring", "150°"]]);
  assert(draft.problems.every((q) => !q.answer && !q.solution && !q.externalId));
  lesson.segments[11].actions.n1[0].text = lesson.segments[11].actions.n1[0].text.replace("70°", "71°");
  assert.throws(() => assertMatches(stored(id), lesson), /풀이 판서의 내용/u);
});

test("한 마디에서 앞 문항의 답을 쓴 뒤 다음 발문과 공통 보기를 읽으면 답 근거가 섞이지 않는다", () => {
  const id = "m1-2-1-integer-rational";
  const draft = buildDraft(readLesson(id));
  const [first, second] = draft.problems;
  assert.deepEqual(first.answerCandidates.map(({ latex, source }) => [latex, source.marker]),
    [[String.raw`∴ −3, +\frac{6}{2}, 0, 7`, "q1"]]);
  assert.deepEqual(second.answerCandidates.map(({ latex, source }) => [latex, source.marker]),
    [[String.raw`∴ −\frac{2}{5}, +1.7`, "q3"], [String.raw`−\frac{2}{5}, +1.7`, "q3"]]);
  assert.deepEqual(first.writingEvidence.map(({ source }) => source.ref), ["w1", "w1z", "a1"]);
  assert.deepEqual(second.writingEvidence.map(({ source }) => source.ref), ["a2"]);
  const file = stored(id);
  for (const q of [first, second]) {
    assert.deepEqual(file.problems[q.ordinal - 1].answerCandidates, q.answerCandidates);
  }
});

test("두 줄에 나눠 쓴 수직인 면 네 개의 답은 양쪽 판서를 가리킨다", () => {
  const draft = buildDraft(readLesson("m1-5-4-plane-position"));
  const [answer] = draft.problems[2].answerCandidates;
  assert.equal(answer.latex, "∴ 면 ABCD, 면 BCGF, 면 EFGH, 면 ADHE");
  assert.deepEqual([answer.source, ...answer.continuationSources].map(({ marker, ref }) => [marker, ref]),
    [["o2", "a3"], ["o3", "a3b"]]);
});

test("좌표 그림은 학생용을 비우고 답 그림과 정본 점을 대조한다", () => {
  const id = "m1-4-1-coordinate";
  const lesson = readLesson(id);
  const file = stored(id);
  const [q] = file.problems;
  assert.equal(q.figures[0].spec.points, undefined);
  assert.deepEqual(q.answerFigures[0].spec.points.map((point) => point.at), [[-3, 2], [0, -2]]);
  assert.deepEqual(q.answerFigures[0].spec.xRange, q.figures[0].spec.xRange);
  assert.deepEqual(q.answerFigures[0].spec.yRange, q.figures[0].spec.yRange);
  assert(!q.figures[0].altText.includes("점 A"));
  assert.equal(q.answerFigures[0].teacherOverlay.svg.match(/<circle\b/gu).length, 2);
  assert.equal(q.answerFigures[0].teacherOverlay.svg.match(/#8A3B12/gu).length, 4);
  assert(!q.answerFigures[0].teacherOverlay.svg.includes("<line"));
  lesson.segments[16].actions.r1.find((action) => action.type === "dot").x = -2;
  assert.throws(() => assertMatches(file, lesson), /그림 판서의 조건/u);
  q.answerFigures[0].spec.points[0].at[0] = -2;
  assignEdition(file);
  assert.throws(() => assertMatches(file, readLesson(id)), /축·눈금·점/u);
});

test("좌표 그림의 가로축 눈금 글자는 아래, 세로축 눈금 글자는 왼쪽에 둔다", () => {
  const [question] = stored("m1-4-1-coordinate").problems;
  for (const [name, { spec }] of [["학생용", question.figures[0]], ["별책", question.answerFigures[0]]]) {
    const ticks = spec.labels.filter(({ text }) => /^−?\d+$/u.test(text));
    const horizontal = ticks.filter(({ at: [x, y] }) => x !== 0 && y === 0);
    const vertical = ticks.filter(({ at: [x, y] }) => x === 0 && y !== 0);
    assert(horizontal.length && vertical.length, "두 축의 눈금 글자가 있어야 합니다.");
    for (const label of horizontal) {
      assert(label.dy > 0, `${name} 그림의 가로축 눈금 ${label.text}가 축 아래에 없습니다.`);
    }
    for (const label of vertical) {
      assert(label.dx < 0, `${name} 그림의 세로축 눈금 ${label.text}가 축 왼쪽에 없습니다.`);
    }
  }
});

test("좌표 그림의 원점 O는 두 축과 눈금 글자에 닿지 않는다", async () => {
  const [question] = stored("m1-4-1-coordinate").problems;
  const svg = JSDOM.fragment(question.figures[0].svg).firstElementChild;
  const labels = [...svg.querySelectorAll("text")];
  const origin = labels.find((label) => label.textContent === "O");
  assert(origin, "원점 기호 O가 없습니다.");

  async function labelBounds(label) {
    const layer = svg.cloneNode(false);
    layer.append(label.cloneNode(true));
    const { info } = await sharp(Buffer.from(layer.outerHTML))
      .trim({ background: "#00000000", threshold: 1 })
      .png().toBuffer({ resolveWithObject: true });
    const left = -info.trimOffsetLeft;
    const top = -info.trimOffsetTop;
    return { left, top, right: left + info.width, bottom: top + info.height };
  }

  const o = await labelBounds(origin);
  for (const label of labels.filter((node) => /^−?\d+$/u.test(node.textContent))) {
    const tick = await labelBounds(label);
    assert(o.right < tick.left || tick.right < o.left || o.bottom < tick.top || tick.bottom < o.top,
      `원점 O와 눈금 ${label.textContent}의 글자 상자가 겹칩니다.`);
  }
  const [horizontal, vertical] = svg.querySelectorAll("line");
  const xAxisBottom = Number(horizontal.getAttribute("y1")) + Number(horizontal.getAttribute("stroke-width")) / 2;
  const yAxisLeft = Number(vertical.getAttribute("x1")) - Number(vertical.getAttribute("stroke-width")) / 2;
  assert(o.left < o.right && o.right < yAxisLeft, "원점 O가 세로축 왼쪽에 떨어져 있지 않습니다.");
  assert(o.top < o.bottom && o.top > xAxisBottom, "원점 O가 가로축 아래쪽에 떨어져 있지 않습니다.");
});

test("삼각형 보조 그림의 길이 비와 두 직각을 유지한다", () => {
  const { figures } = stored("m2-6-2-similar-triangles").problems[2];
  const { A, B, C, D } = figures[0].spec.points;
  const [ab, bc, bd, dc] = [[A, B], [B, C], [B, D], [D, C]]
    .map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]));
  assert.deepEqual([ab, bc, bd, dc].map((length) => Math.round(length / (bc / 9))), [6, 9, 4, 5]);
  assert.equal(A[0], D[0]);
  assert.equal(D[1], B[1]);
  assert(Math.abs((B[0] - A[0]) * (C[0] - A[0]) + (B[1] - A[1]) * (C[1] - A[1])) < 1e-8);
  assert(!figures[0].altText.includes("4센티미터"));
  assert(!Object.values(figures[0].spec.labels).some((label) => /^4|^5/u.test(label.text)));
});

test("수록 판을 바꾸면 은행 ID가 달라지고 독립 검수를 다시 받아야 한다", () => {
  const id = "m1-8-3-frequency-table";
  const lesson = readLesson(id);
  const file = stored(id);
  const originalId = file.problems[0].externalId;
  file.review = { status: "approved", reviewedBy: "시험 검수자", reviewedEditionRevision: file.editionRevision };
  assertMatches(file, lesson);
  file.problems[0].solution.markdown += " 값을 표에 적는다.";
  assert.throws(() => assertMatches(file, lesson), /수록 판 지문/u);
  assignEdition(file);
  assert.notEqual(file.problems[0].externalId, originalId);
  assert.throws(() => assertMatches(file, lesson), /독립 검수한 수록 판/u);
});
