import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../../../../src/lib/textbook/scripts/", import.meta.url);
const sources = [
  ["초3", "e3"],
  ["초4", "e4"],
  ["초5", "e5"],
  ["초6", "e6"],
  ["중1", "m1"],
  ["중2", "m2"],
  ["중3", "m3"],
];
const rows = [];
const keys = new Set();
for (const [expectedGrade, file] of sources) {
  const scripts = JSON.parse(
    await readFile(new URL(`${file}.json`, root), "utf8"),
  );
  for (const { sectionKey, grade, semester, conceptIds } of scripts) {
    if (grade !== expectedGrade || !sectionKey.startsWith(`${grade}::`))
      throw new Error(`개념 수업 대본의 학년이 다릅니다: ${sectionKey}`);
    if (keys.has(sectionKey))
      throw new Error(
        `개념 수업 대본의 소단원 열쇠가 중복되었습니다: ${sectionKey}`,
      );
    keys.add(sectionKey);
    rows.push(JSON.stringify({ sectionKey, grade, semester, conceptIds }));
  }
}
await writeFile(
  new URL("index.generated.json", root),
  `[\n  ${rows.join(",\n  ")}\n]\n`,
);
