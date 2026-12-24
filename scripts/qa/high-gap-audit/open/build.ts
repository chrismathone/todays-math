/**
 * «그대로 열 것»의 명부를 만든다. DB 에 붙지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/open/build.ts <열 외부 ID json> <과목별 추출 json…> [--write]
 *
 * 추출은 `../extract.ts`(읽기 전용)의 출력이다. 지문은 추출한 글이 아니라 **엔진이 다시 만든 글**로 센다.
 * 저장된 행이 엔진과 한 글자라도 다르면 여기서 멈춘다. 추출에서 쓰는 것은 차시 ID 와 묶음 열쇠뿐이다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import type { Difficulty } from "../../../../src/contracts/difficulty";
import { stableJson } from "../../../import/protected-question-maintenance";
import {
  classifyFact,
  formatRuleVersion,
  sha256,
} from "../../../db/problem-actual-format";
import { replayStored } from "../adoption/stored";
import { notation } from "../replay";
import {
  digestOf,
  openFaults,
  OPEN_PATH,
  OPEN_VERSION,
  type OpenManifest,
  type OpenRow,
} from "./manifest";

type Extract = {
  grade: string;
  units: { id: string; chapter: string; section: string }[];
  rows: (Record<string, unknown> & {
    id: string;
    externalId: string;
    questionGroupKey: string | null;
    metadata: Record<string, unknown> | null;
  })[];
};

async function main() {
  const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const [idsFile, ...extracts] = files;
  if (!idsFile || !extracts.length)
    throw new Error("열 외부 ID 와 추출 파일이 필요하다");
  const ids = new Set(JSON.parse(readFileSync(idsFile, "utf8")) as string[]);
  const formatVersion = formatRuleVersion();
  const rows: OpenRow[] = [];
  const faults: string[] = [];
  for (const file of extracts) {
    const x = JSON.parse(readFileSync(file, "utf8")) as Extract;
    const picked = x.rows.filter((r) => ids.has(r.externalId));
    // 적재기는 변형의 «개수»를 받는다. 고른 것만 넘기면 앞쪽 변형만 나오므로 유형 전체를 다시 만든다.
    const made = await replayStored(
      x.rows.map((r) => r.externalId),
      x.units,
    );
    for (const r of picked) {
      ids.delete(r.externalId);
      const m = made.get(r.externalId)!;
      const why: string[] = [];
      for (const key of [
        "familyKey",
        "unitId",
        "grade",
        "chapter",
        "section",
        "difficulty",
        "problemType",
        "questionType",
        "content",
        "answer",
        "solution",
        "figureSvg",
      ] as const)
        if (m[key] !== r[key]) why.push(key);
      const meta = m.metadata;
      const stored = r.metadata;
      if (
        stableJson(
          JSON.parse(
            JSON.stringify([
              meta.schemaVersion,
              meta.contentDomain,
              meta.abilityDomain,
              meta.typeKey,
              meta.provenance,
              meta.details,
            ]),
          ),
        ) !==
        stableJson([
          stored?.schema_version ?? null,
          stored?.content_domain ?? null,
          stored?.ability_domain ?? null,
          stored?.type_key ?? null,
          stored?.provenance ?? null,
          stored?.details ?? null,
        ])
      )
        why.push("메타데이터");
      // 보기를 하나씩 짚는 풀이(① … ⑤)는 순서 번호가 아니다.
      why.push(
        ...notation(m as never).filter(
          (f) => !/^해설: 번호 매김 \s*[①②③④⑤]/.test(f),
        ),
      );
      const fact = classifyFact(
        {
          ...m,
          id: r.id,
          questionGroupKey: r.questionGroupKey,
          actualFormat: null,
          actualFormatVersion: null,
          actualFormatDigest: null,
        } as never,
        formatVersion,
      );
      if (why.length) faults.push(`${r.externalId}: ${why.join(" · ")}`);
      rows.push({
        externalId: r.externalId,
        familyKey: m.familyKey,
        unitId: m.unitId,
        grade: m.grade,
        difficulty: m.difficulty as Difficulty,
        questionType: m.questionType as OpenRow["questionType"],
        actualFormat: fact.actualFormat,
        rowDigest: digestOf({
          ...m,
          actualFormat: fact.actualFormat,
          actualFormatDigest: fact.actualFormatDigest,
        }),
      });
    }
  }
  if (ids.size) faults.push(`추출에 없는 외부 ID ${ids.size}개`);
  const manifest: OpenManifest = {
    version: OPEN_VERSION,
    formatVersion,
    rows: rows.sort((a, b) => (a.externalId < b.externalId ? -1 : 1)),
  };
  faults.push(...openFaults(manifest));
  const json = JSON.stringify(manifest) + "\n";
  const write = process.argv.includes("--write");
  console.log(
    JSON.stringify(
      {
        rows: rows.length,
        faults: faults.length,
        examples: faults.slice(0, 20),
        sha256: sha256(json),
        written: write && !faults.length,
      },
      null,
      1,
    ),
  );
  if (faults.length) {
    process.exitCode = 1;
    return;
  }
  if (write) {
    mkdirSync(path.dirname(OPEN_PATH), { recursive: true });
    writeFileSync(OPEN_PATH, gzipSync(json, { level: 9 }));
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
