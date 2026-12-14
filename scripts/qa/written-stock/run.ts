/** Run with node --conditions=react-server --import tsx. See README.md. */
import assert from "node:assert/strict";
import { readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { contentDigest, sha256 } from "@/lib/examStudy/identity";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { classifyFormat } from "@/lib/problem/provenance";
import type { readBank } from "./bank";
import { matchesTaskShape, possibleRepeat, statementKeys } from "./shape";

const grades = ["중1", "중2", "중3"] as const;
const goal = 10;
const version = 1;
const text = z.string().trim().min(1);
const cues = z.array(text).min(1);
const planSchema = z.strictObject({
  tag: text,
  entries: z
    .array(
      z.strictObject({
        ref: text,
        familyId: text,
        index: z.number().int().nonnegative(),
        shape: z.strictObject({ givens: text, unknown: text, reasoning: text }),
        bankCues: z.tuple([cues, cues, cues]),
        independentCheck: text,
        distinguish: z.record(text, text).optional(),
      }),
    )
    .min(1),
});

const toJson = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
async function writeJson(path: string, value: unknown) {
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, toJson(value), { mode: 0o600, flag: "wx" });
  await rename(temp, path);
}

async function main() {
  const [mode, path] = process.argv.slice(2);
  if (!path || !["cases", "bank", "review"].includes(mode))
    throw Error(
      "Use cases with a family ID, or bank|review with a tagged plan directory",
    );
  const families = new Map(
    REASONING_STUDY_FAMILIES.map((family) => [family.id, family]),
  );
  if (mode === "cases") {
    const family = families.get(path);
    assert(
      family && grades.some((grade) => grade === family.course),
      "Unknown middle-school family",
    );
    assert(family.paramDomain.kind === "finite");
    const { size } = family.paramDomain;
    console.log(
      toJson(
        Array.from({ length: size }, (_, index) => ({
          index,
          ...family.generate(0, index),
        })),
      ),
    );
    return;
  }
  const folder = resolve(path);
  const output = (name: string) => resolve(folder, name);
  const plan = planSchema.parse(
    JSON.parse(await readFile(output("plan.json"), "utf8")),
  );
  const core = new Map(
    grades.flatMap((grade) =>
      getConceptBlankCoreGradeBank(grade).concepts.map(
        (term) => [term.id, term.section] as const,
      ),
    ),
  );
  const lessonKeys = [...new Set(core.values())];
  const candidates = plan.entries.map((entry) => {
    const family = families.get(entry.familyId);
    const conceptIds = conceptsOfStrategy(entry.familyId);
    const keys = new Set(conceptIds.map((id) => core.get(id)));
    const [lessonKey] = keys;
    assert(
      family &&
        keys.size === 1 &&
        lessonKey &&
        lessonKey.startsWith(family.course + "::"),
    );
    assert(family.unitSections.includes(lessonKey.split("::")[2]));
    assert(
      family.paramDomain.kind === "finite" &&
        entry.index < family.paramDomain.size,
    );
    const draft = family.generate(0, entry.index);
    const difficulty = REASONING_DIFFICULTIES.find(
      (tier) => tier === draft.difficulty,
    );
    assert(difficulty && family.difficulties.includes(difficulty), entry.ref);
    assert(
      draft.rubric?.revision === 2 && draft.questionType === "서술형",
      entry.ref,
    );
    const proof = verifyDraft(family, draft);
    assert(
      proof.valid &&
        ["independent-solution", "native-rubric"].every((check) =>
          proof.checks.some((actual) => actual === check),
        ),
      `${entry.ref} ${proof.errors.join(", ")}`,
    );
    const familyKey = `reasoning:${family.id}`;
    assert.equal(
      classifyFormat({ ...draft, familyKey, problemType: "서술형" }),
      "descriptive",
    );
    const id = `reasoning:${sha256([family.id, family.canonicalParams(draft)])}`;
    const compileCues = (axis: string[]) =>
      axis.map((cue) => new RegExp(cue, "u"));
    const [givenCues, unknownCues, reasoningCues] =
      entry.bankCues.map(compileCues);
    const bankCues = [givenCues, unknownCues, reasoningCues] as const;
    return {
      entry,
      draft,
      family,
      conceptIds,
      id,
      difficulty,
      lessonKey,
      proof,
      bankCues,
      digest: contentDigest(draft),
      keys: statementKeys({
        content: draft.content,
        figureSvg: draft.figureSpec ? "spec" : null,
      }),
    };
  });
  const missedCues = candidates.filter(
    ({ bankCues, draft }) => !matchesTaskShape(bankCues, draft.content),
  );
  assert.equal(
    missedCues.length,
    0,
    `Bank cue misses its own prompt: ${missedCues.map(({ entry }) => entry.ref).join(", ")}`,
  );
  assert.equal(
    new Set(candidates.map(({ id }) => id)).size,
    candidates.length,
    "Candidate repeated",
  );
  assert.equal(
    new Set(plan.entries.map(({ ref }) => ref)).size,
    candidates.length,
    "Ref repeated",
  );
  const fingerprint = sha256([
    version,
    lessonKeys,
    candidates.map(({ id, digest, keys, lessonKey, entry }) => [
      id,
      digest,
      lessonKey,
      entry.bankCues,
      keys.stem,
      keys.comparable,
    ]),
  ]);
  if (mode === "bank") {
    // The offline mode never constructs a DB client. Private rows stay inside
    // the transaction and never reach the artifact or exception message.
    const { readBank } = await import("./bank");
    const { safeCode } = await import("../../db/problem-actual-format");
    try {
      const evidence = await readBank(
        lessonKeys,
        candidates.map((candidate) => ({
          id: candidate.id,
          lessonKey: candidate.lessonKey,
          keys: candidate.keys,
          cues: candidate.bankCues,
        })),
      );
      await writeJson(output("bank-evidence.json"), {
        fingerprint,
        ...evidence,
      });
    } catch (error) {
      throw Error(safeCode(error));
    }
    return;
  }

  const bank: Awaited<ReturnType<typeof readBank>> & { fingerprint: string } =
    JSON.parse(await readFile(output("bank-evidence.json"), "utf8"));
  assert.equal(
    bank.fingerprint,
    fingerprint,
    "The statements, scope or bank cues changed. Refresh bank evidence.",
  );
  assert.equal(
    bank.cells.length,
    lessonKeys.length * REASONING_DIFFICULTIES.length,
  );
  assert.equal(bank.comparisons.length, candidates.length);
  const comparison = new Map(
    bank.comparisons.map((result) => [result.id, result]),
  );
  const kept: typeof candidates = [];
  const decisions = [];
  const stock = [];
  const cells = bank.cells.map((cell) => ({ ...cell, kept: 0 }));
  for (const [index, candidate] of candidates.entries()) {
    const {
      entry,
      draft,
      family,
      id,
      difficulty,
      lessonKey,
      proof,
      digest,
      conceptIds,
      keys,
    } = candidate;
    const seen = comparison.get(id);
    assert(seen, `Missing bank comparison for ${entry.ref}`);
    const cell = cells.find(
      (c) => c.lessonKey === lessonKey && c.difficulty === difficulty,
    )!;
    const prior = candidates
      .slice(0, index)
      .filter((other) => other.lessonKey === lessonKey);
    const pairNotes = prior.flatMap((other) => {
      const sameShape = sha256(entry.shape) === sha256(other.entry.shape);
      const sharedCues =
        matchesTaskShape(candidate.bankCues, other.draft.content) &&
        matchesTaskShape(other.bankCues, draft.content);
      const signal = sameShape
        ? "same-task-shape"
        : (possibleRepeat(keys, other.keys) ??
          (sharedCues ? "similar-task-shape" : null));
      if (!signal) return [];
      const distinct =
        signal !== "numeric-stem" && signal !== "same-task-shape"
          ? entry.distinguish?.[other.entry.ref]
          : undefined;
      return [
        {
          against: other.entry.ref,
          signal,
          distinct,
          otherKept: kept.includes(other),
        },
      ];
    });
    const status = seen.numericStem
      ? "bank-numeric-repeat"
      : seen.taskShape || seen.diagram || seen.wording
        ? "bank-borderline"
        : pairNotes.some((note) => note.otherKept && !note.distinct)
          ? "batch-repeat-or-review"
          : cell.distinctBank + cell.kept >= goal
            ? "cell-filled"
            : "kept-for-review";
    decisions.push({
      ref: entry.ref,
      id,
      familyId: family.id,
      lessonKey,
      difficulty,
      status,
      bank: seen,
      pairNotes,
    });
    if (status !== "kept-for-review") continue;
    let figureSvg = null;
    if (draft.figureSpec) {
      const result = await renderFigureSpec(draft.figureSpec, { strict: true });
      assert(result.ok && !result.droppedDimensions?.length, entry.ref);
      assert.notEqual(
        checkStudyGrid(draft.figureSpec, result.svg),
        false,
        entry.ref,
      );
      figureSvg = result.svg;
    }
    kept.push(candidate);
    cell.kept++;
    stock.push({
      id,
      ref: entry.ref,
      familyId: family.id,
      familyVersion: family.version,
      caseIndex: entry.index,
      digest,
      lessonKey,
      grade: family.course,
      format: "descriptive",
      reviewStatus: "pending",
      conceptIds,
      ...draft,
      figureSvg,
      taskShape: entry.shape,
      verification: { ...proof, independentCheck: entry.independentCheck },
    });
  }
  const deficits = cells.map((cell) => ({
    ...cell,
    before: Math.max(0, goal - cell.distinctBank),
    remaining: Math.max(0, goal - cell.distinctBank - cell.kept),
  }));
  const summary = grades.flatMap((grade) =>
    REASONING_DIFFICULTIES.map((difficulty) => {
      const group = deficits.filter(
        (c) =>
          c.lessonKey.startsWith(grade + "::") && c.difficulty === difficulty,
      );
      return {
        grade,
        difficulty,
        cells: group.length,
        bankRows: group.reduce((n, cell) => n + cell.bankRows, 0),
        distinctBank: group.reduce((n, cell) => n + cell.distinctBank, 0),
        before: group.reduce((n, cell) => n + cell.before, 0),
        kept: group.reduce((n, cell) => n + cell.kept, 0),
        remaining: group.reduce((n, cell) => n + cell.remaining, 0),
      };
    }),
  );
  await writeJson(output("batch.json"), {
    version,
    tag: plan.tag,
    fingerprint,
    goal,
    bankObservedAt: bank.observedAt,
    eligibleStatements: bank.eligibleStatements,
    unclassified: bank.unclassified,
    summary,
    totals: {
      cells: cells.length,
      proposed: candidates.length,
      kept: kept.length,
      before: summary.reduce((n, row) => n + row.before, 0),
      remaining: summary.reduce((n, row) => n + row.remaining, 0),
    },
    deficits,
    decisions,
    candidates: stock,
  });
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "WRITTEN_STOCK_FAILED",
  );
  process.exitCode = 1;
});
