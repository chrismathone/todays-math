import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { ADDITIONAL_CONSTRUCTIONS } from "@/lib/examStudy/choiceStock/additionalConstructions";
import { STOCK_CONSTRUCTIONS } from "@/lib/examStudy/choiceStock/constructions";
import { reviewedDemand } from "@/lib/examStudy/choiceStock/distinctDemands";
import { FOLLOW_UP_CONSTRUCTIONS } from "@/lib/examStudy/choiceStock/followUpConstructions";
import { numericOnlyKey, stockKeys } from "@/lib/examStudy/choiceStock/keys";
import {
  BOUNDED_SOLUTIONS_FAMILY,
  extendStockLegacy,
  NEGATIVE_ROOT_FAMILY,
} from "@/lib/examStudy/choiceStock/legacyChoices";
import { coordinateGeometryViolation } from "@/lib/examStudy/choiceStock/scope";
import { LESSON_BATCH_A } from "@/lib/examStudy/choiceStock/lessonBatchA";
import { LESSON_BATCH_B } from "@/lib/examStudy/choiceStock/lessonBatchB";
import { LESSON_BATCH_C } from "@/lib/examStudy/choiceStock/lessonBatchC";
import { EXTENSION_LOWER } from "@/lib/examStudy/choiceStock/extensionLower";
import { EXTENSION_MIDDLE } from "@/lib/examStudy/choiceStock/extensionMiddle";
import { EXTENSION_UPPER } from "@/lib/examStudy/choiceStock/extensionUpper";
import { REGISTRATION_CONSTRUCTIONS } from "@/lib/examStudy/choiceStock/registrationConstructions";
import {
  december15Constructions,
  december15SecondConstructions,
  december15ThirdConstructions,
  december15FourthConstructions,
  december15FifthConstructions,
  december15SixthConstructions,
  december15SeventhConstructions,
  december15EighthConstructions,
  december15NinthConstructions,
  december15TenthConstructions,
  december15EleventhConstructions,
} from "@/lib/examStudy/choiceStock/stockConstructions";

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

test("D-100(3) checks both the stem and the method used in its solution", () => {
  const disallowed = [
    ["좌표축과 평행한 직사각형의 넓이의 차는?", "가로와 세로를 곱한다."],
    ["축과 직선이 만드는 삼각형의 넓이가 10이다. x절편은?", "밑변을 복원한다."],
    ["두 점 $A(1,3)$, $B(5,6)$ 사이의 거리는?", "피타고라스 정리를 이용한다."],
    ["원점에서 점 $P(3,4)$까지의 거리는?", "$5$이다."],
    ["점 $P(1,3)$과 직선 $y=2x$ 사이의 거리는?", "수선을 내려 구한다."],
    [
      "도수분포다각형과 가로축 사이의 넓이로 빈 도수를 정한다.",
      "사다리꼴 넓이를 더한다.",
    ],
    [
      "그래프에서 점의 값을 구한다.",
      "축과 직선 사이 삼각형의 넓이를 먼저 구한다.",
    ],
    [
      "두 평행한 일정 간격의 표지가 있다.",
      "해결하려고 좌표평면에 직사각형을 그리고 둘레를 구한다.",
    ],
  ];
  for (const [question, solution] of disallowed)
    assert.ok(
      coordinateGeometryViolation({ question, choices: [], solution }),
      question,
    );
  assert.deepEqual(
    coordinateGeometryViolation({
      question: "두 교점의 좌표가 주어진다. 오른쪽 교점의 가로좌표는?",
      choices: [],
      solution:
        "교점 A(1,2)와 B(5,2)를 잇는 선분 길이를 먼저 구한다. 선분 AB=4이다.",
    }),
    ["풀이"],
  );
  assert.deepEqual(
    coordinateGeometryViolation({
      question: "$(1,3)$과 $(6,3)$을 양 끝으로 하는 $\\overline{AB}$의 길이는?",
      choices: [],
      solution: "$6-1=5$이다.",
    }),
    ["발문·보기"],
  );
});

test("data and function readings, number-line distance, and nonmetric coordinate tasks stay available", () => {
  const allowed = [
    [
      "자료를 나타낸 산점도에서 가로좌표가 더 큰 짝은?",
      "두 세로좌표를 비교한다.",
    ],
    [
      "거리-시간 그래프에서 더 멀리 있었던 시간은 몇 분인가?",
      "두 그래프의 교점 사이의 시간 차를 읽는다.",
    ],
    [
      "거리-시간 그래프에서 5분일 때 두 사람이 이동한 거리의 차는?",
      "5분에서 각 그래프의 세로좌표를 읽어 뺀다.",
    ],
    ["수직선 위의 두 점 사이의 거리는?", "두 수의 차에 절댓값을 취한다."],
    [
      "가로의 길이가 주어진 직사각형에서 정수인 내부 좌표는 몇 개인가?",
      "좌표 범위에서 가로와 세로에 들어갈 정수 개수를 각각 센다.",
    ],
    [
      "평행사변형의 네 번째 점의 좌표를 구하시오.",
      "두 대각선의 중점이 같음을 사용한다.",
    ],
    [
      "원뿔 두 개의 부피의 차와 높이가 주어졌다. 밑면 반지름의 합은?",
      "부피 식을 비교하면 자연수 반지름의 짝은 $(5,13)$과 $(9,15)$이다.",
    ],
    ["두 절편의 합은?", "축에 놓인 점을 읽는다."],
    [
      "그래프가 x축과 만나는 두 점 사이의 거리는?",
      "x축 위의 두 점 사이의 거리는 가로좌표의 차의 절댓값이다.",
    ],
  ];
  for (const [question, solution] of allowed)
    assert.equal(
      coordinateGeometryViolation({ question, choices: [], solution }),
      undefined,
      question,
    );
});

test("numeric constants, their signs, and choice order cannot confer a second demand", () => {
  const key = (q: string, options: string[]) =>
    numericOnlyKey("unit", q, options);
  assert.equal(
    key("$x+2=5$일 때, $x$의 값은?", ["$3$", "$4$", "$6$"]),
    key("$x-4=7$일 때, $x$의 값은?", ["$7$", "$11$", "$8$"]),
  );
  assert.notEqual(
    key("$x^2+y=7$일 때, $x$의 값은?", []),
    key("$x^2+y=7$일 때, $y$의 값은?", []),
  );
});

test("two independently solved demands may share a family ID", () => {
  const family = FOLLOW_UP_CONSTRUCTIONS[0];
  const drafts = [family.generate(20261214, 0), family.generate(20261214, 1)];
  const evidence = drafts.map(
    (draft) => reviewedDemand(family.id, draft.content)?.key,
  );
  assert.deepEqual(evidence, ["recover-start", "recover-omitted-move"]);
  assert.ok(drafts.every((draft) => verifyDraft(family, draft).valid));
  assert.notEqual(
    numericOnlyKey("unit", drafts[0].content, []),
    numericOnlyKey("unit", drafts[1].content, []),
  );
});

test("legacy equation and inequality branches read the new condition and reject their four distractors", async () => {
  const all = await loadStudyFamilies();
  for (const id of [NEGATIVE_ROOT_FAMILY, BOUNDED_SOLUTIONS_FAMILY]) {
    const source = all.find((candidate) => candidate.id === id);
    assert.ok(source);
    const extended = extendStockLegacy(source);
    let witnessed = 0;
    for (let variant = 1; variant < 60; variant += 2) {
      const item = extended.generate(20261214, variant);
      if (!item.distractors) continue;
      assert.ok(reviewedDemand(id, item.content));
      assert.ok(verifyDraft(extended, item).valid);
      assert.equal(new Set([item.answer, ...item.distractors]).size, 5);
      for (const answer of item.distractors)
        assert.equal(verifyDraft(extended, { ...item, answer }).valid, false);
      witnessed++;
    }
    assert.ok(witnessed > 0);
  }
});

for (const family of [
  ...STOCK_CONSTRUCTIONS,
  ...FOLLOW_UP_CONSTRUCTIONS,
  ...ADDITIONAL_CONSTRUCTIONS,
  ...REGISTRATION_CONSTRUCTIONS,
  ...LESSON_BATCH_A,
  ...LESSON_BATCH_B,
  ...LESSON_BATCH_C,
  ...EXTENSION_LOWER,
  ...EXTENSION_MIDDLE,
  ...EXTENSION_UPPER,
  ...december15Constructions,
  ...december15SecondConstructions,
  ...december15ThirdConstructions,
  ...december15FourthConstructions,
  ...december15FifthConstructions,
  ...december15SixthConstructions,
  ...december15SeventhConstructions,
  ...december15EighthConstructions,
  ...december15NinthConstructions,
  ...december15TenthConstructions,
  ...december15EleventhConstructions,
]) {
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
