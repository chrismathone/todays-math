import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import {
  registeredTypes,
  generateMiddleProblem,
} from "../../../src/lib/middle/generate";

const file =
  "docs/planning/tracks/reports/textbook-engine-t2/legacy-baseline.json";
const seeds = [20261129, 173, 9049];
const hash = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const snapshot = () =>
  registeredTypes().map(({ key }) => ({
    key,
    sha256: hash(seeds.map((seed) => generateMiddleProblem(key, seed))),
  }));
if (process.argv.includes("--capture")) {
  writeFileSync(
    file,
    JSON.stringify({ seeds, entries: snapshot() }, null, 2) + "\n",
  );
} else {
  const baseline = JSON.parse(readFileSync(file, "utf8")) as {
    entries: { key: string; sha256: string }[];
  };
  const now = new Map(snapshot().map((row) => [row.key, row.sha256]));
  const changes = baseline.entries.filter(
    (row) => now.get(row.key) !== row.sha256,
  );
  console.log(
    JSON.stringify({
      keys: baseline.entries.length,
      samples: baseline.entries.length * seeds.length,
      changes,
    }),
  );
  if (changes.length) process.exitCode = 1;
}
