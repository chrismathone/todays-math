import assert from "node:assert/strict";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";

const id = "reasoning-m2-application-special-system-box-weighing";
const lessonKey = "중2::3. 방정식::해가 특수한 연립방정식";
const endpoint = {
  method: "POST",
  path: "/api/problems/reasoning/adopt",
  contentType: "application/json",
};

/** Check both intercepts of the first line, then two strictly positive points.
 * Given the A count, the B count that ties the intercept readings is unique.
 * Any other B count makes the reading a nonconstant affine function along the
 * first line, so some real point reaches the uncorrected scale reading. */
function verifyWeighing(content: string, answer: string) {
  const visible = Array.from(content.matchAll(/\$(\d+)\$/g), (match) =>
    Number(match[1]),
  );
  assert.equal(visible.length, 5);
  const [aCount, bCount, total, secondA, gross] = visible;
  const response =
    /^B 부품은 \$(\d+)\$개이고 빈 상자의 무게는 \$(\d+)\$ g이다\.$/.exec(
      answer,
    );
  assert(response);
  const [, bPiecesText, boxText] = response;
  const bPieces = Number(bPiecesText);
  const box = Number(boxText);
  assert(aCount > 0 && bCount > 0 && total > 0 && secondA > 0);
  assert(bPieces > 0 && box > 0);

  // Use the common denominator 3*aCount*bCount so checks stay integral.
  const denominator = 3 * aCount * bCount;
  const xInterceptReading = secondA * 3 * total * bCount;
  const yIntercept = 3 * total * aCount;
  assert.equal(bPieces, xInterceptReading / yIntercept);
  assert.equal(box, (gross * denominator - xInterceptReading) / denominator);
  const readings = [0, 1, 2, 3].map((part) => {
    const x = (3 - part) * total * bCount;
    const y = part * total * aCount;
    assert.equal(aCount * x + bCount * y, total * denominator);
    return secondA * x + bPieces * y;
  });
  for (const value of readings) {
    assert.notEqual(value, gross * denominator);
    assert.equal(value + box * denominator, gross * denominator);
  }
  return { visible, bPieces, box };
}

async function main() {
  const family = (await loadStudyFamilies()).find((family) => family.id === id);
  assert(family?.paramDomain.kind === "finite");
  assert.equal(family.paramDomain.size, 24);
  const domain = family.paramDomain.enumerate().map((parameters, index) => {
    const draft = family.generate(0, index);
    assert.deepEqual(draft.parameters, parameters);
    assert.deepEqual(family.verify(draft), {
      valid: true,
      checks: ["independent-solution", "native-rubric"],
      errors: [],
    });
    assert.equal(draft.rubric?.totalPoints, 9);
    const facts = verifyWeighing(draft.content, draft.answer);
    return { ...facts, parameters, answer: draft.answer };
  });
  assert.equal(
    new Set(domain.map((row) => JSON.stringify(row.visible))).size,
    domain.length,
  );
  assert.equal(new Set(domain.map((row) => row.answer)).size, domain.length);

  const result = await generate(
    new Request("http://localhost/api/exam/practice"),
    {
      course: "중2",
      difficulty: "응용",
      format: "서술형",
      familyIds: [id],
      count: 1,
      maxPerFamily: 1,
      seed: 20261216,
    },
  );
  assert.equal(result.status, "complete");
  assert.equal(result.questions.length, 1);
  const [preview] = result.questions;
  const request = reasoningAdoptionRequestSchema.parse({
    recipe: result.recipe,
    expectedDigest: result.digest,
    itemIds: [preview.id],
  });
  const { prepareReasoningAdoption } = await loadReasoningChecks();
  const [candidate] = prepareReasoningAdoption(request, result);
  const { grade, chapter, section } = candidate.unit;
  assert.equal([grade, chapter, section].join("::"), lessonKey);
  assert.equal(candidate.difficulty, "응용");
  assert.equal(candidate.familyKey, `reasoning:${id}`);
  assert.deepEqual(
    candidate.metadata.details.conceptLinks?.map((link) => link.id),
    ["m2-03-05-c2", "m2-03-05-c3"],
  );
  const expected = [
    {
      stockId: candidate.externalId,
      contentDigest: preview.contentDigest,
      difficulty: candidate.difficulty,
      lessonKey,
    },
  ];
  console.log(
    JSON.stringify(
      {
        lessonCode: "J20305",
        manifestVersion: result.manifestVersion,
        endpoint,
        requests: [{ grade: "중2", request, expected }],
        preview,
        domain,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
