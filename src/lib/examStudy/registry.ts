// Keep the synchronous authoring and QA API. HTTP handlers use runtime.ts.
import type { ExamStudyCourse } from "@/contracts/examStudy.contract";
import { REASONING_STUDY_FAMILIES } from "./families/reasoning";
import { legacyStudyFamilies } from "./adapters";
import { defaultStudyFamilies, studyCatalogFor } from "./registryCore";
export {
  assertCanonicalParams,
  EXAM_STUDY_ENGINE_VERSION,
  studyManifestVersion,
  validateStudyFamilies,
} from "./registryCore";

export function examStudyFamilies() {
  return defaultStudyFamilies(legacyStudyFamilies, REASONING_STUDY_FAMILIES);
}
export function getExamStudyCatalog(course?: ExamStudyCourse) {
  return studyCatalogFor(examStudyFamilies(), course);
}
