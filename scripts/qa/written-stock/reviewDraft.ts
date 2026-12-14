import { task } from "@/lib/examStudy/families/reasoning/stock/reviewedCase";
import type { CueGroups, TaskShape } from "./shape";

type Spec = Parameters<typeof task>[0] & {
  anchors: readonly string[];
  cues: CueGroups;
  shape: TaskShape;
  distinction: string;
};

export function reviewDraft({
  anchors,
  cues,
  shape,
  distinction,
  ...spec
}: Spec) {
  return { author: task(spec), anchors, cues, shape, distinction };
}
