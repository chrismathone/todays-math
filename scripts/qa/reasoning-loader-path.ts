import path from "node:path";

export function pathInside(
  root: string,
  file: string,
  paths: Pick<
    typeof path,
    "resolve" | "relative" | "isAbsolute" | "sep"
  > = path,
) {
  // TypeScript returns slash-separated paths even on Windows. Rebuild the
  // absolute path from the same root used for the registry and its map keys.
  const child = paths.relative(root, paths.resolve(file));
  return child &&
    child !== ".." &&
    !child.startsWith(`..${paths.sep}`) &&
    !paths.isAbsolute(child)
    ? paths.resolve(root, child)
    : undefined;
}
