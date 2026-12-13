import type { ConceptBlankSelection } from "@/contracts/conceptBlank.contract";
import { encodeSelection } from "./selectionCodec";
export type PrintPart = "student" | "key" | "both";
export function printBatchHref(
  id: string,
  view: PrintPart,
  print = true,
  copy?: number,
) {
  const query = new URLSearchParams({ batch: id, view });
  if (print) query.set("print", "1");
  if (copy) query.set("copy", String(copy));
  return "/concept-blank/print?" + query.toString();
}
/** 채점표만 인쇄할 때는 배정·미제출을 만들지 않는다. 학생이나 반 정보도 싣지 않는다. */
export function printKeysHref(
  selection: ConceptBlankSelection,
  versions: number,
  variants: boolean,
  check: string,
) {
  const query = new URLSearchParams({
    s: encodeSelection(selection),
    view: "key",
    keys: String(versions),
    variants: variants ? "1" : "0",
    check,
    print: "1",
  });
  return "/concept-blank/print?" + query.toString();
}
export const printRecordsHref = (id?: string) =>
  "/concept-blank/records?batch=" + (id ?? "recent");
