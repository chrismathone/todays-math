/**
 * 운영이 «엔진 문항»으로 인정하는 공통수학1 목록을 회복 명부에서 만든다. DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/adoption/live-entries.ts [--write]
 *
 * 손으로 고치지 않는다. 명부가 바뀌면 다시 만들고, `highEngineEntries.test.ts` 가 저장된 목록과 명부가
 * 같은지 본다. 이 목록은 «엔진이 만든 검수 대상»이라는 출처만 말한다. 출제에 나가는지는 행의 승인 ·
 * 잠금(`review_status` · `direct_use_allowed`)이 따로 정한다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import {
  HIGH_LESSONS,
  highLessonKey,
} from "../../../../src/lib/examStudy/families/reasoning/high/curriculum";
import type { HighEngineEntry } from "../../../../src/lib/problem/engineProvenance";
import { sha256 } from "../../../db/problem-actual-format";
import {
  allowlistEntry,
  relationFaults,
  RECOVERY_VERSION,
  type Manifest,
} from "./manifest";

export const MANIFEST_PATH =
  "scripts/qa/reports/high-common1-recovery/manifest.json.gz";
export const ENTRIES_PATH = "src/lib/problem/highEngineEntries.json";
const COURSE = "공통수학1";
const FORMATS = {
  객관식: "multiple_choice",
  단답형: "short_answer",
} as const;

type Group = Omit<HighEngineEntry, "externalId"> & { externalIds: string[] };
export type LiveEntries = {
  course: typeof COURSE;
  source: { version: string; sha256: string; rows: number };
  groups: Group[];
};

/** 하나라도 어긋나면 목록을 만들지 않는다. 일부만 담긴 목록은 조용히 재고를 줄인다. */
export function buildLiveEntries(json: string): LiveEntries {
  const manifest = JSON.parse(json) as Manifest;
  const faults = relationFaults(manifest);
  if (manifest.version !== RECOVERY_VERSION) faults.push("명부의 판이 다르다");
  const lessons = new Map(
    HIGH_LESSONS.filter((l) => l.course === COURSE).map((l) => [l.section, l]),
  );
  const groups = new Map<string, Group>();
  for (const row of manifest.rows) {
    const lesson = lessons.get(row.section);
    if (!lesson || lesson.scope !== "linked")
      faults.push(`${row.externalId}: 공개할 수 있는 ${COURSE} 차시가 아니다`);
    if (row.actualFormat !== FORMATS[row.questionType])
      faults.push(`${row.externalId}: 적힌 형식과 실제 형식이 다르다`);
    if (
      row.metadata.provenance !== "engine" ||
      !row.metadata.details.approvalKey
    )
      faults.push(`${row.externalId}: 엔진 근거가 없다`);
    const { externalId, ...tuple } = allowlistEntry(row);
    const key = JSON.stringify([
      lesson ? highLessonKey(lesson) : "",
      tuple.familyKey,
      tuple.unitId,
      tuple.difficulty,
      tuple.questionType,
    ]);
    const group = groups.get(key) ?? { ...tuple, externalIds: [] };
    group.externalIds.push(externalId);
    groups.set(key, group);
  }
  if (faults.length) throw new Error(faults.slice(0, 20).join("\n"));
  return {
    course: COURSE,
    source: {
      version: manifest.version,
      sha256: sha256(json),
      rows: manifest.rows.length,
    },
    groups: [...groups.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([, group]) => ({
        ...group,
        externalIds: group.externalIds.sort(),
      })),
  };
}

export const readManifestJson = () =>
  gunzipSync(readFileSync(MANIFEST_PATH)).toString("utf8");
export const renderLiveEntries = (entries: LiveEntries) =>
  JSON.stringify(entries, null, 2) + "\n";

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const made = buildLiveEntries(readManifestJson());
  const text = renderLiveEntries(made);
  if (process.argv.includes("--write")) writeFileSync(ENTRIES_PATH, text);
  const same = readFileSync(ENTRIES_PATH, "utf8") === text;
  console.log(
    JSON.stringify({ ...made.source, groups: made.groups.length, same }),
  );
  if (!same) process.exitCode = 1;
}
