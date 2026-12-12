import type { ExamStudyCourse } from "@/contracts/examStudy.contract";
import { defaultStudyFamilies, studyCatalogFor } from "./registryCore";

// The synchronous CLI registry statically bundles the elementary, middle and
// high-school engines. Split that adapter from the written reasoning code on
// the server. Dynamic import caches the module across generation and replay.
export async function loadStudyFamilies() {
  const { legacyStudyFamilies } = await import("./adapters");
  return defaultStudyFamilies(legacyStudyFamilies);
}
export async function loadStudyCatalog(course?: ExamStudyCourse) {
  return studyCatalogFor(await loadStudyFamilies(), course);
}
