import assert from "node:assert/strict";
import { test } from "node:test";
import { problemCreateRequestSchema } from "@/contracts/problem.contract";
import { sectionKeyOf } from "@/lib/concept-blank/sections";
import {
  type BankRow,
  type StockItem,
  collisionDecisions,
  proveRegistration,
} from "@/lib/examStudy/choiceStock/registration";
import { REGISTRATION_CONSTRUCTIONS } from "@/lib/examStudy/choiceStock/registrationConstructions";
import {
  candidateId,
  verifyCandidate,
} from "@/lib/examStudy/choiceStock/verifyCandidate";

const [family] = REGISTRATION_CONSTRUCTIONS;
const authored = new Map([[family.id, family]]);
const unit = {
  id: "10000000-0000-4000-8000-000000000001",
  grade: "중3",
  chapter: "4. 이차함수",
  section: "이차함수와 그래프",
} as const;
const seed = 20261214;
const variant = 0;
const generated = family.generate(seed, variant);
const tier = "심화하";
const verified = verifyCandidate(family, generated, seed, variant, tier)!;
const row: StockItem = {
  id: candidateId(
    sectionKeyOf(unit.grade, unit.chapter, unit.section) + "::" + tier,
    family,
    verified.question,
    verified.choices,
  ),
  unitId: unit.id,
  grade: unit.grade,
  chapter: unit.chapter,
  lesson: unit.section,
  tier,
  format: "객관식",
  status: "pending-review",
  familyKey: family.id,
  selectionFamilyKey: family.id,
  familyVersion: family.version,
  seed,
  variant,
  question: verified.question,
  choices: verified.choices,
  answer: generated.answer as StockItem["answer"],
  correctChoice: verified.correctChoice,
  solution: generated.solution,
  difficultyBasis: [...generated.difficultyBasis],
};
const build = (item: StockItem, excludes: string[] = []) =>
  proveRegistration(item, new Map(), authored, new Set(excludes));

test("a proof is deterministic, scope-checked, and keeps registration metadata outside the POST body", () => {
  const entry = build(row);
  assert.deepEqual(build({ ...row }), entry);
  assert.equal(entry.origin, "separately-authored");
  assert.equal(entry.pendingGate, "notApproved");
  assert.equal(entry.proof.rejectedChoiceMarks.length, 4);
  assert.equal(problemCreateRequestSchema.safeParse(entry.body).success, true);
  assert.equal(
    problemCreateRequestSchema.safeParse({
      ...entry.body,
      familyKey: entry.familyKey,
      candidateDigest: entry.candidateDigest,
    }).success,
    false,
  );
  assert.throws(() => build(row, [row.id]), /PREVIOUSLY_EXCLUDED/);
  assert.throws(
    () =>
      build({
        ...row,
        solution: "좌표평면의 두 축과 직선이 만드는 삼각형의 넓이는 3이다.",
      }),
    /D100_COORDINATE_GEOMETRY/,
  );
  assert.throws(
    () => build({ ...row, solution: "$\triangle ABC$" }),
    /MALFORMED_PRINTED_LATEX/,
  );
  assert.throws(
    () => build({ ...row, solution: row.solution + " 수정." }),
    /CANNOT_REPLAY_STOCK_ITEM/,
  );
  const otherUnit = build({
    ...row,
    unitId: "10000000-0000-4000-8000-000000000002",
  });
  assert.notEqual(otherUnit.candidateDigest, entry.candidateDigest);
});

test("preflight withholds duplicate units, nonidentical bank matches and unbound manual retries", () => {
  const entry = build(row);
  const stored: BankRow = {
    ...entry.body,
    id: "10000000-0000-4000-8000-000000000003",
    externalId: null,
    familyKey: "solo:test",
    solution: entry.body.solution!,
    figureSvg: null,
    figureUrls: [],
    choiceFigureIndex: [],
    questionType: "객관식",
    reviewStatus: "pending",
    directUseAllowed: true,
  };
  const decide = (bank: BankRow[]) =>
    collisionDecisions([entry], [unit], bank)[0];
  assert.equal(decide([]).state, "manual-pending-input");
  assert.equal(decide([stored]).state, "existing-pending-confirm-manually");
  assert.equal(
    decide([{ ...stored, solution: "다른 해설" }]).state,
    "bank-conflict",
  );
  assert.equal(
    decide([{ ...stored, reviewStatus: "approved" }]).state,
    "bank-conflict",
  );
  assert.equal(
    decide([{ ...stored, externalId: entry.id }]).state,
    "bank-external-id-conflict",
  );
  assert.equal(decide([stored, { ...stored, id: "another" }]).matches, 2);
  assert.equal(
    collisionDecisions([entry], [unit, { ...unit, id: "other" }], [])[0].state,
    "unit-mismatch",
  );
  assert.ok(
    collisionDecisions([entry, { ...entry, id: "another" }], [unit], []).every(
      ({ state }) => state === "batch-condition-conflict",
    ),
  );
});
