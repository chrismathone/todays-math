import { z } from "zod";

export type ScanDestination = (
  { p: string; a?: never } | { p?: never; a: string }
) & {
  page: number;
  part: "student" | "key";
  submission?: string;
  nameCapture?: string;
};
export function parseScanDestination(
  params: URLSearchParams,
): ScanDestination | null {
  const keys = [...params.keys()];
  if (
    keys.some(
      (key) =>
        !["p", "a", "page", "part", "submission", "nameCapture"].includes(key),
    ) ||
    new Set(keys).size !== keys.length
  )
    return null;
  const assignment = params.has("a");
  if (assignment === params.has("p")) return null;
  if (
    assignment &&
    (params.get("part") !== "student" ||
      !/^[1-9]\d{0,3}$/.test(params.get("page") ?? ""))
  )
    return null;
  const id = assignment
      ? z.uuidv4().safeParse(params.get("a"))
      : z.uuid().safeParse(params.get("p")),
    page = params.get("page") ?? "1",
    part = params.get("part") ?? "student",
    submission = params.get("submission"),
    nameCapture = params.get("nameCapture");
  if (
    !id.success ||
    !/^\d{1,4}$/.test(page) ||
    Number(page) < 1 ||
    Number(page) > 2000 ||
    (part !== "student" && part !== "key") ||
    (submission !== null && !z.uuid().safeParse(submission).success) ||
    (nameCapture !== null &&
      (submission !== null ||
        part !== "student" ||
        !z.uuid().safeParse(nameCapture).success))
  )
    return null;
  return {
    ...(assignment ? { a: id.data } : { p: id.data }),
    page: Number(page),
    part,
    ...(submission ? { submission } : {}),
    ...(nameCapture ? { nameCapture } : {}),
  };
}
export function scanDestination(value: ScanDestination) {
  const params = new URLSearchParams({
    ...(value.a !== undefined ? { a: value.a } : { p: value.p }),
    page: String(value.page),
    part: value.part,
  });
  if (value.submission) params.set("submission", value.submission);
  else if (value.nameCapture) params.set("nameCapture", value.nameCapture);
  return `/concept-blank/scan?${params}`;
}
