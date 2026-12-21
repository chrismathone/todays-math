import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createReasoningFamily } from "../../../src/lib/examStudy/families/reasoning/adapter";
import { reasoningAuthors } from "../../../src/lib/examStudy/families/reasoning";
import { stableStringify } from "../../../src/lib/examStudy/identity";
import { checkStudyGrid } from "../../../src/lib/examStudy/studyGrid";
import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";

type Inventory = { id: string; cycle: { key: string }[] }[];

async function main() {
  const [, , baseline, output] = process.argv;
  assert(baseline && output);
  assert(!process.env.STUDIO_ENGINE_URL && process.env.VERCEL !== "1");
  const inventory = JSON.parse(readFileSync(baseline, "utf8")) as Inventory;
  const originalKeys = new Map(
    inventory.map(({ id, cycle }) => [
      id,
      new Set(cycle.map(({ key }) => key)),
    ]),
  );
  const shown = [];
  for (const author of reasoningAuthors) {
    const keys = originalKeys.get(author.id);
    assert(keys, author.id);
    if (author.cases.length === keys.size) continue;
    const family = createReasoningFamily(author);
    for (let i = 0; i < author.cases.length; i++) {
      const item = family.generate(0, i);
      const key = stableStringify(item.parameters);
      const spec = item.figureSpec;
      if (!spec || keys.has(key)) continue;
      const result = await renderFigureSpec(spec, { strict: true });
      const error = !result.ok
        ? result.error
        : result.droppedDimensions?.length
          ? "figure dimensions missing"
          : checkStudyGrid(spec, result.svg) === false
            ? "figure changes printed givens"
            : undefined;
      shown.push({ id: author.id, key, ...(error && { error }) });
      if (error) console.error(author.id, key, error);
    }
  }
  writeFileSync(output, JSON.stringify(shown, null, 2) + "\n");
  console.log(`${shown.length} strict figure renders`);
  assert.equal(shown.filter(({ error }) => error).length, 0);
}

void main();
