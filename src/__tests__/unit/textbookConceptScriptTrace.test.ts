import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, it } from "vitest";
import config from "../../../next.config";
import { CONCEPT_SCRIPT_FILES } from "@/lib/textbook/conceptScripts";

const require = createRequire(import.meta.url);
const picomatch = require("next/dist/compiled/picomatch") as (
  pattern: string[],
  options?: { contains: boolean },
) => (path: string) => boolean;

const dir = "src/lib/textbook/scripts";
// Production reads these files from disk. Local tests read them too, so only the
// trace list stands between a new grade file and a production-only ENOENT.
const routes = [
  "/api/textbook/quick-create",
  "/api/textbook/quick-create/preview",
];

it("traces every grade manuscript the runtime reads for both quick-create routes", () => {
  for (const route of routes) {
    const includes = config.outputFileTracingIncludes?.[route];
    expect(includes, route).toBeDefined();
    const match = picomatch(
      includes!.map((p) => p.replace(/^\.\//, "")),
      { contains: true },
    );
    for (const [, file] of CONCEPT_SCRIPT_FILES)
      expect(match(`${dir}/${file}`), `${route} ${file}`).toBe(true);
  }
});

it("keeps the runtime file list, the index generator and the files on disk in step", () => {
  const generator = readFileSync(
    "scripts/qa/textbook/recovery/build-concept-script-index.mjs",
    "utf8",
  );
  const generated = [...generator.matchAll(/\["(.+?)", "(\w+)"\]/g)].map(
    ([, grade, file]) => [grade, `${file}.json`],
  );
  expect(generated).toEqual(CONCEPT_SCRIPT_FILES.map((row) => [...row]));
  const manuscripts = readdirSync(dir).filter((f) => /^[em]\d\.json$/.test(f));
  expect(manuscripts.sort()).toEqual(
    CONCEPT_SCRIPT_FILES.map(([, file]) => file).sort(),
  );
});
