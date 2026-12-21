import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import type {
  CanonicalParams,
  ExamStudyFamily,
  ExamStudyGenerateRequest,
} from "../../../src/contracts/examStudy.contract";
import {
  reasoningAdoptionRequestSchema,
  type ReasoningAdoptionRequest,
} from "../../../src/contracts/reasoningAdoption.contract";
import { serializeNativeSolution } from "../../../src/contracts/nativeDescriptive.contract";
import { loadReasoningChecks } from "../../../src/lib/examStudy/adoptReasoningCore";
import { loadReasoningCollections } from "../../../src/lib/examStudy/families/reasoning/collections";
import { generateExamStudy } from "../../../src/lib/examStudy/generate";
import { seedFrom, stableStringify } from "../../../src/lib/examStudy/identity";
import { loadStudyFamilies } from "../../../src/lib/examStudy/runtime";
import { generate } from "../../../src/lib/examStudy/serve";

type Case = { key: string; digest: string; stock: string };
type Family = { id: string; version: string; cycle: Case[] };

function restoreCycle(
  family: ExamStudyFamily,
  previous: Family,
  updated: Family,
): ExamStudyFamily {
  assert.equal(family.representation, "text", family.id);
  const positions = new Map(updated.cycle.map(({ key }, i) => [key, i]));
  const older = previous.cycle.map(({ key }) => {
    const index = positions.get(key);
    assert(index !== undefined, key);
    return index;
  });
  const size = older.length;
  return {
    ...family,
    version: previous.version,
    paramDomain: {
      kind: "finite",
      size,
      enumerate: () =>
        previous.cycle.map(({ key }) => JSON.parse(key) as CanonicalParams),
    },
    generate: (seed, variant) =>
      family.generate(
        0,
        older[((seed % size) + size + (variant % size)) % size],
      ),
  };
}

async function main() {
  const [, , baselineFile, currentFile, outputFile, mode] = process.argv;
  assert(baselineFile && currentFile && outputFile);
  assert(!process.env.STUDIO_ENGINE_URL && process.env.VERCEL !== "1");
  const previous = JSON.parse(readFileSync(baselineFile, "utf8")) as Family[];
  const current = JSON.parse(readFileSync(currentFile, "utf8")) as Family[];
  const baseline = new Map(previous.map((family) => [family.id, family]));
  const changed = current.filter(
    (family) => family.version !== baseline.get(family.id)?.version,
  );
  const { REASONING_STUDY_FAMILIES } = await loadReasoningCollections();
  const { isReasoningRecipe, prepareReasoningAdoption } =
    await loadReasoningChecks();
  const registry = new Map(
    REASONING_STUDY_FAMILIES.map((family) => [family.id, family]),
  );
  const checked =
    mode === "--recheck-archive"
      ? (JSON.parse(readFileSync(outputFile, "utf8")).checked as object[])
      : [];
  const historical = JSON.parse(
    readFileSync(
      "docs/reports/middle-written-phase2-m2-third-20261216/adoption-manifest.json",
      "utf8",
    ),
  ) as {
    requests: {
      request: {
        recipe: ExamStudyGenerateRequest;
        expectedDigest: string;
        itemIds: string[];
      };
      expected: { familyId: string; stockId: string; contentDigest: string }[];
    }[];
  };
  const matchingHistory = [];
  for (const entry of historical.requests) {
    for (const row of entry.expected) {
      if (!changed.some(({ id }) => row.familyId === id)) continue;
      const currentEdition = current
        .find(({ id }) => row.familyId === id)!
        .cycle.find(({ stock }) => row.stockId === stock);
      const baselineEdition = baseline
        .get(row.familyId)!
        .cycle.find(({ stock }) => row.stockId === stock);
      assert.equal(baselineEdition?.digest, row.contentDigest);
      assert.equal(currentEdition?.digest, row.contentDigest);
      matchingHistory.push({
        ...row,
        recipe: entry.request,
        currentEdition,
      });
    }
  }
  assert.equal(matchingHistory.length, 1);
  for (const updated of mode === "--recheck-archive" ? [] : changed) {
    const old = baseline.get(updated.id)!;
    const registered = registry.get(updated.id)!;
    assert.equal(registered.version, updated.version, updated.id);
    assert(
      registered.directSelectionOnly && registered.recipeScopedVersion,
      updated.id,
    );
    const oldStocks = new Set(old.cycle.map(({ stock }) => stock));
    const choices: Case[] = [
      updated.cycle.find(({ stock }) => oldStocks.has(stock))!,
      updated.cycle.find(({ stock }) => !oldStocks.has(stock))!,
      ...matchingHistory
        .filter(({ familyId }) => familyId === updated.id)
        .map(({ currentEdition }) => currentEdition!),
    ];
    for (const edition of choices) {
      assert(edition, updated.id);
      const index = updated.cycle.indexOf(edition);
      const size = updated.cycle.length;
      const seed =
        (((index - seedFrom(`${updated.id}@${updated.version}`)) % size) +
          size) %
        size;
      const course = registered.course;
      assert(
        course === "중1" || course === "중2" || course === "중3",
        updated.id,
      );
      const recipe: ReasoningAdoptionRequest["recipe"] = {
        course,
        count: 1,
        familyIds: [updated.id],
        format: "서술형" as const,
        maxPerFamily: 1,
        seed,
      };
      assert(isReasoningRecipe(recipe), updated.id);
      const generation = await generate(
        new Request("http://localhost/api/problems/reasoning/adopt"),
        recipe,
      );
      assert.equal(
        generation.status,
        "complete",
        JSON.stringify({ id: updated.id, index, generation }),
      );
      const [item] = generation.questions;
      assert(item, updated.id);
      assert.equal(stableStringify(item.parameters), edition.key, updated.id);
      assert.equal(item.contentDigest, edition.digest, updated.id);
      const request = reasoningAdoptionRequestSchema.parse({
        recipe,
        expectedDigest: generation.digest,
        itemIds: [item.id],
      });
      const [prepared] = prepareReasoningAdoption(request, generation);
      assert.equal(prepared.externalId, edition.stock, updated.id);
      assert.equal(prepared.content, item.content, updated.id);
      assert.equal(prepared.answer, item.answer, updated.id);
      assert.equal(
        prepared.solution,
        serializeNativeSolution(item.solution, item.rubric!),
        updated.id,
      );
      assert.equal(prepared.figureSvg, item.figureSvg, updated.id);
      checked.push({
        familyId: updated.id,
        edition: oldStocks.has(edition.stock) ? "existing" : "new",
        stockId: edition.stock,
        contentDigest: edition.digest,
        unit: prepared.unit,
        seed,
        itemId: item.id,
        manifestVersion: generation.manifestVersion,
      });
      console.log(
        updated.id,
        seed,
        edition.stock,
        oldStocks.has(edition.stock) ? "existing" : "new",
        "OK",
      );
    }
  }
  const historicalResults = [];
  const studyFamilies = await loadStudyFamilies();
  for (const entry of historical.requests) {
    const standardRequest = reasoningAdoptionRequestSchema.parse(entry.request);
    const generation = await generate(
      new Request("http://localhost/api/problems/reasoning/adopt"),
      standardRequest.recipe,
    );
    const prior = await generateExamStudy(standardRequest.recipe, {
      families: studyFamilies.map((family) => {
        const previous = baseline.get(family.id);
        const updated = changed.find(({ id }) => id === family.id);
        return standardRequest.recipe.familyIds.includes(family.id) &&
          previous &&
          updated
          ? restoreCycle(family, previous, updated)
          : family;
      }),
    });
    assert.equal(prior.status, "complete");
    assert(prior.questions.every(({ figureSpec }) => figureSpec === null));
    let accepted = true;
    try {
      prepareReasoningAdoption(standardRequest, generation);
    } catch (error) {
      accepted = false;
      assert.match(String(error), /생성 결과가 달라졌습니다/);
    }
    historicalResults.push({
      families: entry.request.recipe.familyIds,
      expectedDigest: entry.request.expectedDigest,
      baselineDigest: prior.digest,
      currentDigest: generation.digest,
      accepted,
    });
  }
  writeFileSync(
    outputFile,
    JSON.stringify({ checked, matchingHistory, historicalResults }, null, 2),
  );
  console.log(checked.length, "adoption preparations");
}

void main();
