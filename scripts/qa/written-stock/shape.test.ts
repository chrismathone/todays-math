import assert from "node:assert/strict";
import test from "node:test";
import { matchesTaskShape, possibleRepeat, statementKeys } from "./shape";

const keys = (content: string, figureUrls?: string[]) =>
  statementKeys({ content, figureUrls });

test("numeric substitutes and answer choices collapse across formats", () => {
  const written = keys("변의 길이가 $5$일 때 넓이를 구하시오.");
  const choice = keys(
    "변의 길이가 $7$일 때 넓이를 구하시오.\n① $35$\n② $42$\n③ $49$\n④ $56$\n⑤ $63$",
  );
  assert.equal(possibleRepeat(written, choice), "numeric-stem");
});

test("conceptual selections remain part of the mathematical statement", () => {
  const stem = "다음 중 항상 옳은 것을 고르시오.";
  const first = keys(
    stem + "\n① 대각선의 길이가 같다.\n② 마주 보는 변이 평행하다.",
  );
  const reordered = keys(
    stem + "\n① 마주 보는 변이 평행하다.\n② 대각선의 길이가 같다.",
  );
  const different = keys(
    stem + "\n① 대각선의 길이가 같다.\n② 마주 보는 변이 같다.",
  );
  assert.equal(first.stem, reordered.stem);
  assert.notEqual(first.stem, different.stem);
});

test("shared wording with different diagrams requires review", () => {
  const question = "그림에서 색칠한 부분의 넓이를 구하시오.";
  const a = keys(question, ["/figure-a.svg"]);
  const b = keys(question, ["/figure-b.svg"]);
  assert.notEqual(a.representation, b.representation);
  assert.equal(possibleRepeat(a, b), "diagram-review");
});

test("a distractor or shared formula alone cannot classify a task shape", () => {
  const cues = [[/현/, /수선/], [/길이/], [/두 가지|모두/]] as const;
  assert.equal(
    matchesTaskShape(
      [...cues],
      "원의 중심에서 현에 내린 수선 길이로 두 가지 경우를 구하시오.",
    ),
    true,
  );
  assert.equal(
    matchesTaskShape(
      [...cues],
      "원의 중심에서 현에 내린 수선의 길이를 구하시오.",
    ),
    false,
  );
});

test("a change of surface wording still raises a mathematical role for review", () => {
  const a = keys(
    "정다각형의 외각을 더하다 한 곳에서 내각을 대신 적었다. 변의 수를 구하시오.",
  );
  const b = keys(
    "정다각형에서 외각 합을 재는 실험에 내각 하나를 잘못 포함시켰다. 이 도형이 몇 각형인지 고르시오.",
  );
  assert.equal(possibleRepeat(a, b), "task-shape-review");
});
