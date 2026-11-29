/** Local-only T2 registration, recorded sample identity and provenance audit. */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import {
  generateMiddleProblem,
  registeredTypes,
} from "../../../src/lib/middle/generate";
import { createRng } from "../../../src/lib/elementary/rng";

const dir = "docs/planning/tracks/reports/textbook-engine-t2";
const entries = registeredTypes().filter(
  (e) => e.rpmMinor === "교과서 문자와 식",
);
if (process.argv.includes("--approval")) {
  const types = entries.map((e) => ({
    key: e.key,
    grade: e.grade,
    unitSection: e.unitSection,
    rpmBook: e.rpmBook,
    rpmMinor: e.rpmMinor,
    rpmType: e.rpmType,
    rpmTitle: e.rpmTitle,
    declaredDifficulty: e.handler(createRng(1)).difficulty,
    publicDifficulty: generateMiddleProblem(e.key, 20261129).difficulty,
  }));
  writeFileSync(
    `${dir}/approved-types.json`,
    JSON.stringify(
      {
        schemaVersion: 1,
        rpmBook: "textbook-20261125",
        scope:
          "T2 registration approval list; not DB/load approval; not RPM provenance",
        types,
      },
      null,
      2,
    ) + "\n",
  );
} else {
  const ledger = readFileSync(`${dir}/replacement-ledger.jsonl`, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map(
      (line) =>
        JSON.parse(line) as {
          id: string;
          problemCode: string;
          typeKey: string;
          sampleSeed: number;
          sampleVariant: number;
          sampleContentAnswerSha256?: string;
        },
    );
  const failures: string[] = [];
  const samples = ledger.map((row) => {
    const p = generateMiddleProblem(
      row.typeKey,
      row.sampleSeed,
      row.sampleVariant,
    );
    const sha256 = createHash("sha256")
      .update(p.content + "\n" + p.answer)
      .digest("hex");
    if (
      row.sampleContentAnswerSha256 &&
      sha256 !== row.sampleContentAnswerSha256
    )
      failures.push(row.problemCode);
    return {
      id: row.id,
      problemCode: row.problemCode,
      typeKey: row.typeKey,
      sampleSeed: row.sampleSeed,
      sampleVariant: row.sampleVariant,
      contentAnswerSha256: sha256,
      reviewedHashMatched: row.sampleContentAnswerSha256
        ? sha256 === row.sampleContentAnswerSha256
        : null,
    };
  });
  const summary = {
    newTypes: entries.length,
    rows: ledger.length,
    sourceKeys: new Set(ledger.map((r) => r.typeKey)).size,
    hashCheckedRows: samples.filter((s) => s.reviewedHashMatched !== null)
      .length,
    sampleHashMismatches: failures,
  };
  writeFileSync(
    `${dir}/sample-audit.json`,
    JSON.stringify({ summary, samples }, null, 2) + "\n",
  );
  console.log(JSON.stringify(summary));
  if (failures.length) process.exitCode = 1;
}
