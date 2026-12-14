import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { STOCK_CONSTRUCTIONS } from "./constructions";
import { stockKeys } from "./keys";

const row = (question: string, choices: string[], familyKey = "one") =>
  stockKeys({
    unitId: "unit",
    id: familyKey,
    familyKey,
    content:
      question +
      "\n\n" +
      choices.map((choice, i) => CHOICE_MARKS[i] + " " + choice).join("\n"),
  });

test("repackaging a scalar answer, changing numbers or shuffling options cannot add a condition", () => {
  const first = row("$x+3=5$일 때, $x$의 값은?", [
    "$1$",
    "$2$",
    "$3$",
    "$4$",
    "$5$",
  ]);
  const second = row(
    "$x+18=31$일 때, $x$의 값은?",
    ["$16$", "$15$", "$13$", "$12$", "$11$"],
    "two",
  );
  assert.equal(first.role, "numeric-packaging");
  assert.notEqual(first.family, second.family);
  assert.equal(first.conditions, second.conditions);
  assert.equal(
    first.conditions,
    row("$x+3=5$일 때, $x$의 값은?", []).conditions,
  );
  const countTask = (power: number) =>
    row(
      "$2^{" + power + "}<2^n$인 $n$ 중에서 조건을 만족하는 수는 몇 개인가?",
      ["$1$", "$2$", "$3$", "$4$", "$5$"],
    );
  assert.equal(countTask(54).role, "numeric-packaging");
  assert.equal(countTask(82).conditions, countTask(54).conditions);
});

test("choices carrying equations or comparisons change the task, independent of display order", () => {
  const question = "다음 중 옳은 것은?";
  const options = ["$x+3=7$", "$x-2=4$", "$x>2$", "$x<6$", "$x=4$"];
  const first = row(question, options);
  const shuffled = row(question, [...options].reverse(), "two");
  const newCondition = row(
    question,
    [...options.slice(0, 4), "$x^2=4$"],
    "three",
  );
  assert.equal(first.role, "material-conditions");
  assert.equal(first.conditions, shuffled.conditions);
  assert.notEqual(first.conditions, newCondition.conditions);
  assert.equal(
    row("다음 중 유리수에 속하는 수는?", ["$1$", "$2$", "$3$", "$4$", "$5$"])
      .role,
    "material-conditions",
  );
});

test("a different requested unknown and different powers survive normalization", () => {
  const keys = [
    row("$x^2+y=5$일 때, $x$의 값은?", []),
    row("$x^2+y=5$일 때, $y$의 값은?", []),
    row("$x^3+y=5$일 때, $x$의 값은?", []),
  ];
  assert.equal(new Set(keys.map(({ conditions }) => conditions)).size, 3);
});

for (const family of STOCK_CONSTRUCTIONS) {
  test(
    family.id + " solves the printed prompt and rejects all four distractors",
    () => {
      for (let variant = 0; variant < 12; variant++) {
        const draft = family.generate(20261214, variant);
        const checked = verifyDraft(family, draft);
        assert.deepEqual(checked.errors, []);
        assert.ok(
          checked.valid && checked.checks.includes("independent-solution"),
        );
        for (const answer of CHOICE_MARKS.filter(
          (mark) => mark !== draft.answer,
        ))
          assert.equal(verifyDraft(family, { ...draft, answer }).valid, false);
      }
    },
  );
}
