import "server-only";
import type {
  ScanClassification,
  ScanSnapshot,
  ScanTarget,
} from "@/contracts/conceptBlankScan.contract";
import { getConceptBlankBankForSections } from "../bank/runtime";
import { deriveScanClassification } from "./classification";

export type ScanClassificationBasis = "frozen" | "legacy-bank" | "unconfirmed";

export function scanPublishedClassifications(snapshot: ScanSnapshot) {
  let legacy: ReturnType<typeof deriveScanClassification> | undefined;
  return (
    target: ScanTarget,
  ): {
    classification: ScanClassification | null;
    classificationBasis: ScanClassificationBasis;
  } => {
    if (target.classification)
      return {
        classification: target.classification,
        classificationBasis: "frozen",
      };
    legacy ??= deriveScanClassification(
      snapshot,
      getConceptBlankBankForSections(snapshot.selection.sections),
    );
    const classification = legacy.get(target.id) ?? null;
    return {
      classification,
      classificationBasis: classification ? "legacy-bank" : "unconfirmed",
    };
  };
}
