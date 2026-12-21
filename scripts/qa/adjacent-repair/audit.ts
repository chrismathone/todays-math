import { readFileSync, writeFileSync } from "node:fs";
import {
  reasoningAuthors,
  REASONING_STUDY_FAMILIES,
} from "../../../src/lib/examStudy/families/reasoning";
import {
  contentDigest,
  sha256,
  stableStringify,
} from "../../../src/lib/examStudy/identity";
import { validateStudyFamilies } from "../../../src/lib/examStudy/registry";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { verifyDraft } from "../../../src/lib/examStudy/evidence";
import * as m3 from "../../../src/lib/examStudy/families/reasoning/middle3";
import { m1m2ReviewedGeometryStock } from "../../../src/lib/examStudy/families/reasoning/stock/reviewed07";
import assert from "node:assert/strict";

const [, , output, baseline] = process.argv;
assert(output);
const affected = new Set<string>(
  baseline
    ? (
        JSON.parse(readFileSync(baseline, "utf8")) as {
          id: string;
          violations: { a: number[]; b: number[] };
        }[]
      )
        .filter(({ violations }) => violations.a.length || violations.b.length)
        .map(({ id }) => id)
    : [],
);
const single = new Set(
  [
    ...m1m2ReviewedGeometryStock,
    ...m3.m3DecemberStockFamilies,
    ...m3.m3DecemberSecondStockFamilies,
    ...m3.m3DecemberThirdStockFamilies,
    ...m3.m3DecemberFourthStockFamilies,
    ...m3.m3DecemberFifthStockFamilies,
    ...m3.m3DecemberSixthStockFamilies,
    ...m3.m3DecemberSeventhStockFamilies,
    ...m3.m3DecemberEighthStockFamilies,
    ...m3.m3DecemberNinthStockFamilies,
    ...m3.m3DecemberTenthStockFamilies,
    ...m3.m3DecemberEleventhStockFamilies,
    ...m3.m3DecemberTwelfthStockFamilies,
  ].map((x) => x.id),
);
const ids = new Map(REASONING_STUDY_FAMILIES.map((x) => [x.id, x]));
const seen = new Set();
const all = [];
const other = [];
validateStudyFamilies(REASONING_STUDY_FAMILIES);
for (const author of reasoningAuthors) {
  const family = ids.get(author.id)!;
  const prefix = author.grade.replace("초", "g").replace("중", "m");
  if (!new RegExp("^reasoning-" + prefix + "-[a-z0-9-]+$").test(author.id))
    other.push([author.id, "id"]);
  if (
    !CURRICULUM_UNITS.some(
      (u) => u.grade === author.grade && u.section === author.section,
    )
  )
    other.push([author.id, "section"]);
  const n = author.cases.length;
  const byParam = new Map(
    author.cases.map((c) => [stableStringify(c.parameters), c]),
  );
  for (const c of author.cases) {
    const normalized =
      c.content.replace(/[\s$]/g, "") +
      (c.figureSpec ? "\u0000" + JSON.stringify(c.figureSpec) : "");
    if (seen.has(normalized)) other.push([author.id, "prompt", c.content]);
    seen.add(normalized);
  }
  const exemption = single.has(author.id)
    ? "stock"
    : author.directSelectionOnly && n === 4
      ? "four"
      : "";
  if (exemption === "stock") assert.equal(n, 1);
  if (exemption === "four")
    assert(new Set(author.cases.map((c) => c.answer)).size >= 2);
  const shape = !exemption
    ? [
        n,
        new Set(author.cases.map((c) => c.branch)).size,
        new Set(author.cases.map((c) => c.answer)).size,
      ]
    : [];
  const verify = affected.has(author.id);
  const cycle = Array.from({ length: n }, (_, i) => {
    const draft = family.generate(0, i);
    const key = stableStringify(draft.parameters);
    const source = byParam.get(key)!;
    assert(source, key);
    if (verify) {
      for (const seed of [
        0,
        1,
        -1,
        20261213,
        20261221,
        -20261221,
        Number.MAX_SAFE_INTEGER,
      ]) {
        const testDraft = family.generate(seed, i);
        assert.equal(
          stableStringify(testDraft.parameters),
          stableStringify(
            family.generate(0, ((seed % n) + n + i) % n).parameters,
          ),
        );
        const proof = verifyDraft(family, testDraft);
        assert(
          proof.valid && proof.checks.includes("independent-solution"),
          `${author.id} ${stableStringify(testDraft.parameters)} ${proof.errors}`,
        );
      }
    }
    return {
      key,
      index: author.cases.indexOf(source),
      a: source.answer,
      b: source.branch,
      raw: sha256(source),
      draft: sha256(draft),
      digest: contentDigest(draft),
      stock: "reasoning:" + sha256([author.id, family.canonicalParams(draft)]),
    };
  });
  const violations = { a: [] as number[], b: [] as number[] };
  if (!exemption)
    cycle.forEach((c, i) => {
      const next = cycle[(i + 1) % n];
      if (c.a === next.a) violations.a.push(i);
      if (c.b === next.b) violations.b.push(i);
    });
  all.push({
    id: author.id,
    grade: author.grade,
    version: family.version,
    exemption,
    cycle,
    violations,
    shape,
  });
}
writeFileSync(output, JSON.stringify(all));
writeFileSync(output + ".other", JSON.stringify(other));
