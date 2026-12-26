import { readFileSync } from "node:fs";
import { HIGH_GAP_BOOK } from "../../../../src/lib/high/gap/shared";
import { openFaults, type OpenManifest } from "../open/manifest";

export const COMMON1_PATH =
  "scripts/qa/reports/high-gap-common1/manifest.json.gz";
const reports = "docs/planning/tracks/reports";
const ledgers = [
  "engine-load-gap4-high-20261225.json",
  ...[1, 2, 3, 4, 5].map((n) => `engine-load-six-c${n}-high-20261226.json`),
];

type Loaded = { externalId: string; problemId: string; unitKey: string };

export function loadedCommon1() {
  const ids = new Map<string, string>();
  const problems = new Set<string>();
  for (const file of ledgers) {
    const { rows } = JSON.parse(readFileSync(`${reports}/${file}`, "utf8")) as {
      rows: Loaded[];
    };
    if (!rows.length || (file === ledgers[0] && rows.length !== 92))
      throw new Error(`${file}: 적재 원장 ${rows.length}행`);
    for (const { externalId, problemId, unitKey } of rows) {
      if (
        !unitKey.startsWith("공통수학1 / ") ||
        !externalId.startsWith(`engine-high:${HIGH_GAP_BOOK}|`) ||
        !problemId ||
        ids.has(externalId) ||
        problems.has(problemId)
      )
        throw new Error(
          `${file}: 적재 원장의 과목 또는 문항 열쇠 오류 — ${externalId}`,
        );
      ids.set(externalId, problemId);
      problems.add(problemId);
    }
  }
  if (ids.size !== 260)
    throw new Error(`공통수학1 적재 원장 ${ids.size}행, 기대 260행`);
  return ids;
}

export function common1Faults(m: OpenManifest, ids = loadedCommon1()) {
  const faults = openFaults(m, ["공통수학1"]);
  if (m.rows.length !== ids.size)
    faults.push(`적재 원장 ${ids.size}행, 명부 ${m.rows.length}행`);
  for (const r of m.rows)
    if (!ids.has(r.externalId))
      faults.push(`${r.externalId}: 적재 원장에 없다`);
  return faults;
}
