import {
  requiresExactNativeChoice,
  type ChoiceStockRecipe,
} from "@/contracts/choiceStockAdoption.contract";
import { sha256 } from "@/lib/examStudy/identity";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { reviewedDemand, reviewedOverlapReason } from "./distinctDemands";
import { extendStockLegacy } from "./legacyChoices";
import { proveRegistration, type StockItem } from "./registration";
import { constructionsForStock } from "./stockConstructions";
import { selectionKey, verifyCandidate } from "./verifyCandidate";

export async function loadStockReplay() {
  const registered = new Map(
    (await loadStudyFamilies()).map((family) => [family.id, family]),
  );
  const authored = new Map(
    constructionsForStock.map((family) => [family.id, family]),
  );
  const replay = (recipe: ChoiceStockRecipe) => {
    if (
      requiresExactNativeChoice(recipe.unit.grade) &&
      recipe.origin !== "registered-replay"
    )
      throw Error(
        recipe.unit.grade === "초4"
          ? "G4_NATIVE_CHOICE_REQUIRED"
          : "G5_NATIVE_CHOICE_REQUIRED",
      );
    if (reviewedOverlapReason(recipe.familyKey))
      throw Error("MCQ_REVIEWED_OVERLAP");
    const native = registered.get(recipe.familyKey);
    const family =
      recipe.origin === "registered-replay"
        ? native
        : recipe.origin === "separately-authored"
          ? authored.get(recipe.familyKey)
          : native && extendStockLegacy(native);
    if (!family || family.version !== recipe.familyVersion)
      throw Error("MCQ_REPLAY_VERSION");
    const regenerated = verifyCandidate(
      family,
      family.generate(recipe.seed, recipe.variant),
      recipe.seed,
      recipe.variant,
      recipe.difficulty,
      recipe.origin !== "registered-replay",
      recipe.origin === "registered-replay",
    );
    if (!regenerated) throw Error("MCQ_REPLAY_INVALID");
    const { question, choices, item, correctChoice } = regenerated;
    const demand = reviewedDemand(family.id, question);
    const row: StockItem = {
      id: recipe.id,
      unitId: recipe.unit.id,
      grade: recipe.unit.grade,
      chapter: recipe.unit.chapter,
      lesson: recipe.unit.section,
      tier: recipe.difficulty,
      format: "객관식",
      status: "pending-review",
      familyKey: recipe.familyKey,
      familyVersion: recipe.familyVersion,
      selectionFamilyKey: selectionKey(family.id, demand),
      distinctDemand: demand,
      seed: recipe.seed,
      variant: recipe.variant,
      question,
      choices,
      answer: item.answer as StockItem["answer"],
      correctChoice,
      solution: item.solution,
      difficultyBasis: [...item.difficultyBasis],
    };
    const proof = proveRegistration(row, registered, authored, new Set());
    if (
      proof.candidateDigest !== recipe.candidateDigest ||
      sha256(proof.proof) !== recipe.proofDigest
    )
      throw Error("MCQ_REPLAY_DIGEST_MISMATCH");
    return proof;
  };
  return { replay, registered, authored };
}
