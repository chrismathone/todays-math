/**
 * 채택 명부를 만든다. 운영에서는 등록 차시의 단원 ID와 형식 판만 **읽기 전용 거래**로 읽는다.
 *   npx tsx --conditions=react-server --env-file=<env> scripts/qa/high-items/adoption/build.ts [--write]
 *
 * --write 가 없으면 저장된 명부와 같은지만 본다. `--edition x1`은 확장 판의 명부(`EXPANSION.path`)를 다룬다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import {
  formatRuleVersion,
  readOnly,
  safeCode,
  sha256,
} from "../../../db/problem-actual-format";
import {
  COURSE,
  EXPANSION,
  FORMATS,
  ITEMS_VERSION,
  manifestFaults,
  manifestPath,
  replay,
  rowOf,
  type Batch,
  type Edition,
  type Format,
  type ItemManifest,
} from "./manifest";

export async function buildManifest(
  units: readonly { id: string; chapter: string; section: string }[],
  /** 확장 판이면 `EXPANSION.edition`. 없으면 공개한 판이고, 그 결과는 이 칸이 생기기 전과 같다. */
  edition?: Edition,
): Promise<ItemManifest> {
  const families = edition ? highExpansionFamilies() : highItemFamilies();
  const version = edition ? EXPANSION.version : ITEMS_VERSION;
  const batches: Batch[] = [];
  for (const lesson of new Set(families.map((f) => f.high.lesson)))
    for (const format of Object.keys(FORMATS) as Format[]) {
      const { chapter, section } = highLesson(lesson);
      const unit = units.filter(
        (u) => u.chapter === chapter && u.section === section,
      );
      if (unit.length !== 1)
        throw new Error(`단원을 하나로 정할 수 없다: ${section}`);
      const mine = families.filter(
        (f) => f.high.lesson === lesson && f.formats[0] === format,
      );
      if (!mine.length) continue;
      const familyIds = mine.map((f) => f.id);
      const sizeOf = (f: (typeof mine)[number]) =>
        f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
      const size = Math.max(...mine.map(sizeOf));
      const batch: Batch = {
        key: `${lesson}/${format}`,
        lesson,
        chapter,
        section,
        unitId: unit[0]!.id,
        format,
        familyIds,
        recipes: [],
        rows: [],
        ...(edition && { edition }),
      };
      for (let seed = 0; seed < size; seed++) {
        // 문항 수가 다른 유형이 섞이면 이 씨앗에서 아직 남은 유형만 부른다.
        const ids = mine.filter((f) => sizeOf(f) > seed).map((f) => f.id);
        const { digest, items } = await replay(ids, format, seed, families);
        batch.recipes.push({
          seed,
          digest,
          externalIds: items.map((i) => i.externalId),
          ...(ids.length < familyIds.length && { familyIds: ids }),
        });
        batch.rows.push(...items.map((i) => rowOf(i, version)));
      }
      batches.push(batch);
    }
  const manifest: ItemManifest = {
    version,
    course: COURSE,
    formatVersion: ACTUAL_FORMAT_VERSION,
    batches,
  };
  const faults = manifestFaults(manifest);
  if (faults.length) throw new Error(faults.join("\n"));
  return manifest;
}

async function main() {
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  let units: { id: string; chapter: string; section: string }[];
  try {
    units = await readOnly(client, async (tx) => {
      const [live] = await tx.$queryRaw<{ v: string }[]>`
        SELECT format_version AS v FROM public.bank_read_revision WHERE id = 1`;
      if (
        live?.v !== ACTUAL_FORMAT_VERSION ||
        formatRuleVersion() !== ACTUAL_FORMAT_VERSION
      )
        throw new Error("형식 판이 다르다");
      return tx.$queryRaw<{ id: string; chapter: string; section: string }[]>`
        SELECT id::text AS id, chapter, section FROM public.unit WHERE grade = ${COURSE}`;
    });
  } finally {
    await client.$disconnect();
  }
  const at = process.argv.indexOf("--edition");
  const edition = at < 0 ? undefined : process.argv[at + 1];
  const file = manifestPath(edition);
  const text =
    JSON.stringify(
      await buildManifest(units, edition as Edition | undefined),
      null,
      1,
    ) + "\n";
  if (process.argv.includes("--write")) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, gzipSync(text, { level: 9 }));
  }
  const saved = existsSync(file)
    ? gunzipSync(readFileSync(file)).toString("utf8")
    : "";
  const m = JSON.parse(text) as ItemManifest;
  console.log(
    JSON.stringify({
      sha256: sha256(text),
      batches: m.batches.length,
      rows: m.batches.reduce((n, b) => n + b.rows.length, 0),
      same: saved === text,
    }),
  );
  if (saved !== text) process.exitCode = 1;
}
if (process.argv[1]?.endsWith("adoption/build.ts"))
  main().catch((e: unknown) => {
    console.error(safeCode(e), e instanceof Error ? e.name : "");
    process.exitCode = 1;
  });
