import assert from "node:assert/strict";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { possibleRepeat, statementKeys } from "./shape";

const equation = "중1::3. 방정식::방정식과 그 해";
const graph = "중1::4. 그래프와 비례::정비례 관계 y=ax의 그래프";
const idPrefix = "reasoning-m1-phase2-";

function checkEqualPairs(content: string, answer: string) {
  const forms = [...content.matchAll(/\$(-?\d*)x([+-]\d+)\$/g)].map((match) => [
    Number(match[1] === "-" ? -1 : match[1]),
    Number(match[2]),
  ]);
  const inputs = /\$x=(-?\d+),\\ (-?\d+),\\ (-?\d+)\$/
    .exec(content)
    ?.slice(1)
    .map(Number);
  const counts = /\$(\d+),\\ (\d+),\\ (\d+)\$짝/
    .exec(content)
    ?.slice(1)
    .map(Number);
  assert(forms.length === 3 && inputs && counts);
  const table = inputs.map((x) => forms.map(([m, n]) => m * x + n));
  // The first two counts exceed what the known expressions produce by
  // themselves, so at each input the hidden value equals a known value.
  // Bound all coefficients using the largest difference in these readings.
  const span =
    Math.max(...table[0], ...table[1]) - Math.min(...table[0], ...table[1]);
  const limit =
    Math.max(...table[0].map(Math.abs)) + Math.abs(inputs[0]) * span;
  const found = [];
  let withoutLast = 0;
  let withIdentity = 0;
  let discardedIdentity = 0;
  for (let m = -span; m <= span; m++) {
    if (!m) continue;
    for (let n = -limit; n <= limit; n++) {
      const matches = table.map(([a, b, c], i) => {
        const d = m * inputs[i] + n;
        return (
          Number(a === b) +
          Number(a === c) +
          Number(a === d) +
          Number(b === c) +
          Number(b === d) +
          Number(c === d)
        );
      });
      const identity = forms.some(([a, b]) => a === m && b === n);
      if (matches[0] === counts[0] && matches[1] === counts[1]) {
        if (!identity) withoutLast++;
        if (matches[2] === counts[2]) {
          withIdentity++;
          if (identity) discardedIdentity++;
          else found.push(`$${m}x${n < 0 ? n : `+${n}`}$`);
        }
      }
    }
  }
  assert.deepEqual(found, [answer]);
  assert.equal(withoutLast, 2);
  assert.equal(discardedIdentity, counts[2]);
  assert.equal(withIdentity, 1 + counts[2]);
}

function checkDistances(content: string, answer: string) {
  const points = [...content.matchAll(/\|x([+-]\d+)\|/g)].map(
    (match) => -Number(match[1]),
  );
  const offsets = [...content.matchAll(/\|\+(\d+)\$/g)].map((match) =>
    Number(match[1]),
  );
  assert(points.length === 12 && offsets.length === 2);
  const [l, r, p, q] = points;
  const [middle, peak] = offsets;
  assert(l < p && p < q && q < r && 0 < middle && middle < peak);
  // Split at all sign changes. On each open interval the absolute-value
  // expressions are straight numerical expressions in x, so their signs
  // give the constant rate of change. Tests are in quarter units.
  const diff4 = (x: number) =>
    Math.abs(x - 4 * l) +
    Math.abs(x - 4 * r) -
    Math.abs(x - 4 * p) -
    Math.abs(x - 4 * q);
  const roots4 = [];
  const slope = (x: number) =>
    Math.sign(x - l) + Math.sign(x - r) - Math.sign(x - p) - Math.sign(x - q);
  assert.deepEqual(
    [l - 1, (l + p) / 2, (p + q) / 2, (q + r) / 2, r + 1].map(slope),
    [0, 2, 0, -2, 0],
  );
  for (let x = 4 * l - 12; x <= 4 * r + 12; x++) {
    const d = diff4(x);
    assert.equal(d === 0, x <= 4 * l || x >= 4 * r);
    assert.equal(d === 4 * peak, 4 * p <= x && x <= 4 * q);
    if (d === 4 * middle) roots4.push(x);
    assert(d >= 0 && d <= 4 * peak);
  }
  assert.equal(roots4.length, 2);
  const tex = (n: number) =>
    n % 4 === 0
      ? String(n / 4)
      : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n) / 2}}{2}`;
  assert.equal(
    answer,
    `가 $x\\le ${l}$ 또는 $x\\ge ${r}$, 나 $x=${tex(roots4[0])}$ 또는 $x=${tex(roots4[1])}$, 다 $${p}\\le x\\le ${q}$`,
  );
  // Replacing the middle offset by an endpoint value creates whole
  // intervals of solutions. An offset just above the peak has no solutions.
  assert.equal(diff4(4 * l - 1), diff4(4 * r + 1));
  assert.equal(diff4(4 * p + 1), diff4(4 * q - 1));
  assert(roots4.every((x) => x % 2 === 0));
}

function checkOverlaps(content: string, answer: string) {
  const printed = [...content.matchAll(/\$(?:0<x\\le |x=)?(\d+)\$/g)].map(
    (match) => Number(match[1]),
  );
  assert.equal(printed.length, 3);
  const [width, count, endpoint] = printed;
  assert.equal(endpoint, width);
  const sign = content.includes("$y$좌표가 음수") ? -1 : 1;
  const found = [];
  let additiveHits = 0;
  for (let h = 1; h <= count; h++) {
    // Store A and B as actual x locations in units of 1/h, then form
    // their set union. This does not use a divisor or overlap formula.
    const a = Array.from({ length: width }, (_, i) => (i + 1) * h);
    const b = Array.from({ length: h }, (_, i) => (i + 1) * width);
    if (a.length + b.length === count) additiveHits++;
    if (new Set([...a, ...b]).size === count) found.push(sign * h);
  }
  const fromAnswer = answer.split(", ").map((term) => {
    const match = /^\$y=(-?)(?:(\d+)|\\frac\{(\d+)\}\{(\d+)\})x\$$/.exec(term);
    assert(match);
    return (
      ((match[1] ? -1 : 1) * Number(match[2] ?? match[3]) * width) /
      Number(match[4] ?? 1)
    );
  });
  assert.deepEqual(fromAnswer, found);
  assert(found.length >= 2 && found.every((h) => h * sign > 0));
  assert.equal(additiveHits, 1);
  assert(found.every((h) => Math.abs(h) !== count - width));
  // If the endpoint need not be doubly marked, a noninteger height
  // adds the same number of marks without any common locations.
  const scale = 2 * width + 1;
  const fractionalHeight = (count - width) * scale + 1;
  const a = Array.from({ length: width }, (_, i) => (i + 1) * fractionalHeight);
  const b = Array.from(
    { length: count - width },
    (_, i) => (i + 1) * width * scale,
  );
  assert.equal(new Set([...a, ...b]).size, count);
}

function checkSwap(content: string, answer: string) {
  const coords = [...content.matchAll(/\$\((\d+),(-?\d+)\)\$/g)].map((match) =>
    match.slice(1).map(Number),
  );
  const b = Number(/\$y=(-?\d+)x\$/.exec(content)?.[1]);
  assert.equal(coords.length, 2);
  const hits = ([x, y]: number[]) => {
    const found = [];
    const bound = x * Math.abs(y);
    for (let t = -bound; t <= bound; t++) {
      if (!t) continue;
      const a = (b * t) / x;
      if (a * t === y && a * x === b * t) found.push([t, a]);
    }
    return found.sort(([t1], [t2]) => t2 - t1);
  };
  const rows = coords.map((point) => ({ point, found: hits(point) }));
  const working = rows.filter(({ found }) => found.length);
  assert.equal(working.length, 1);
  const [
    {
      point: [x, y],
      found,
    },
  ] = working;
  assert.equal(found.length, 2);
  assert.equal(
    answer,
    [`$(${x},${y})$`, ...found.map(([t, a]) => `$(${t},${a})$`)].join(", "),
  );
  // Moving the other reading to the next square adds both signs, while
  // skipping the swap gives either every nonzero integer or none.
  const next = found[0][0] + 1;
  assert.equal(hits([x, (b / x) * next * next]).length, 2);
  assert.deepEqual(
    coords
      .map(([u, z]) => [1, -1, 2].filter((t) => z / u === (b * t) / t).length)
      .every((n) => n === 0 || n === 3),
    true,
  );
}

const specs = [
  {
    name: "equal-pairs",
    code: "J10304",
    lessonKey: equation,
    check: checkEqualPairs,
    main: ["m1-03-04-c4", "m1-03-04-c7"],
    prereq: ["m1-03-01-c3", "m1-03-02-c3"],
  },
  {
    name: "nested-distances",
    code: "J10304",
    lessonKey: equation,
    check: checkDistances,
    main: ["m1-03-04-c4", "m1-03-04-c5"],
    prereq: ["m1-02-01-c7", "m1-02-02-c1"],
  },
  {
    name: "overlapping-marks",
    code: "J10404",
    lessonKey: graph,
    check: checkOverlaps,
    main: ["m1-04-04-c2", "m1-04-04-c3"],
    prereq: ["m1-04-01-c6", "m1-01-03-c2", "m1-01-03-c4"],
  },
  {
    name: "crossed-readings",
    code: "J10404",
    lessonKey: graph,
    check: checkSwap,
    main: ["m1-04-04-c3", "m1-04-04-c7"],
    prereq: ["m1-04-01-c6", "m1-02-04-c5"],
  },
];

async function main() {
  const families = await loadStudyFamilies();
  const { prepareReasoningAdoption } = await loadReasoningChecks();
  const { reasoningAuthors } = await loadReasoningCollections();
  const requests = [];
  const proofs = [];
  for (const { name, code, lessonKey, check, main, prereq } of specs) {
    const familyId = idPrefix + name;
    const family = families.find(({ id }) => id === familyId);
    assert(family?.paramDomain.kind === "finite");
    const stock = reasoningAuthors
      .filter(
        ({ grade, section, id }) =>
          grade === "중1" &&
          lessonKey.endsWith(`::${section}`) &&
          !id.startsWith(idPrefix),
      )
      .flatMap(({ cases }) => cases.map(statementKeys));
    const domains = family.paramDomain.enumerate();
    for (const [i, parameters] of domains.entries()) {
      const draft = family.generate(0, i);
      assert.deepEqual(draft.parameters, parameters);
      check(draft.content, draft.answer);
      const keys = statementKeys(draft);
      assert(
        !stock.some((peer) => possibleRepeat(keys, peer) === "numeric-stem"),
      );
      assert.equal(family.verify(draft).valid, true);
      assert.equal(family.verify({ ...draft, answer: "$0$" }).valid, false);
      assert.equal(
        family.verify({ ...draft, content: `${draft.content} ` }).valid,
        false,
      );
      assert.equal(
        family.verify({ ...draft, solution: "1. 계산한다." }).valid,
        false,
      );
      assert.equal(family.verify({ ...draft, rubric: undefined }).valid, false);
      const rubric = draft.rubric;
      assert(rubric?.revision === 2);
      assert.equal(rubric.totalPoints, name === "crossed-readings" ? 7 : 9);
      for (const criterion of rubric.criteria.filter(
        ({ role }) => role === "method",
      )) {
        assert.equal(criterion.points, 2);
        assert.equal(criterion.scoring.partial[0].points, 1);
      }
    }
    const query = {
      course: "중1",
      difficulty: "심화상",
      format: "서술형",
      familyIds: [familyId],
      count: 1,
      maxPerFamily: 1,
      seed: 20261216,
    } as const;
    const result = await generate(
      new Request("http://localhost/api/exam/practice"),
      { ...query, familyIds: [...query.familyIds] },
    );
    assert.equal(result.status, "complete");
    const [item] = result.questions;
    const request = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: [item.id],
    });
    const [candidate] = prepareReasoningAdoption(request, result);
    const { grade, chapter, section } = candidate.unit;
    assert.equal([grade, chapter, section].join("::"), lessonKey);
    assert.equal(candidate.actualFormat, "descriptive");
    assert.equal(candidate.difficulty, "심화상");
    const conceptLinks = [
      ...main.map((id) => ({ id, role: "target" })),
      ...prereq.map((id) => ({ id, role: "prerequisite" })),
    ];
    assert.deepEqual(candidate.metadata.details.conceptLinks, conceptLinks);
    requests.push({
      grade,
      request,
      expected: [
        {
          stockId: candidate.externalId,
          contentDigest: item.contentDigest,
          difficulty: candidate.difficulty,
          lessonKey,
        },
      ],
    });
    proofs.push({
      code,
      familyId,
      size: domains.length,
      stockComparedPerVariant: stock.length,
      conceptLinks,
      item,
    });
  }
  const compositions = [];
  for (const [code, incumbent] of [
    ["J10304", "reasoning-m1-reach-exchanged-equation"],
    ["J10404", "reasoning-m1-lesson-high-missing-ratio"],
  ]) {
    const familyIds: string[] = [
      incumbent,
      ...proofs
        .filter((proof) => proof.code === code)
        .map((proof) => proof.familyId),
    ];
    for (const seed of [1, 18, 79]) {
      const result = await generate(
        new Request("http://localhost/api/exam/practice"),
        {
          course: "중1",
          difficulty: "심화상",
          format: "서술형",
          familyIds,
          count: 3,
          maxPerFamily: 1,
          preferDistinctFamilies: true,
          seed,
        },
      );
      assert.equal(result.status, "complete");
      assert.equal(result.questions.length, 3);
      assert.deepEqual(
        new Set(result.questions.map((item) => item.familyId)),
        new Set(familyIds),
      );
      compositions.push({
        code,
        seed,
        families: result.questions.map((item) => item.familyId),
      });
    }
  }
  const endpoint = {
    method: "POST",
    path: "/api/problems/reasoning/adopt",
    contentType: "application/json",
  };
  console.log(
    JSON.stringify(
      { version: 1, endpoint, requests, proofs, compositions },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
