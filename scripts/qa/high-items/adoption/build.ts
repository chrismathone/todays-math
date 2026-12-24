/**
 * 채택 명부를 만든다. 운영에서는 등록 차시의 단원 ID와 형식 판만 **읽기 전용 거래**로 읽는다.
 *   npx tsx --conditions=react-server --env-file=<env> scripts/qa/high-items/adoption/build.ts [--write]
 *
 * --write 가 없으면 저장된 명부와 같은지만 본다. `--edition x1`은 확장 판의 명부(`EXPANSION.path`)를 다룬다.
 * `--offline`이면 단원 ID를 DB 대신 저장된 명부에서 읽는다(차시는 그대로이고 글만 고쳤을 때).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import {
  X1_PINS,
  x1Families,
  type FrozenBatch,
} from "@/lib/examStudy/families/high/expansion";
import type { HighItemFamily } from "@/lib/examStudy/families/high/family";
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
  MANIFEST_PATH,
  manifestFaults,
  manifestPath,
  replay,
  rowOf,
  type Batch,
  type Edition,
  type Format,
  type ItemManifest,
} from "./manifest";

/**
 * 차시 · 형식 하나의 묶음들. 늘린 판은 올린 묶음(`frozen`)을 그 유형 그대로 다시 만들고, 올린 뒤 더한 유형은
 * 새 묶음에 모은다(열쇠 `HC10104-2/서술형` …). 묶음의 명부 판은 든 유형으로 정해져, 올린 묶음에 유형을 더하면
 * 그 묶음의 모든 행 지문이 바뀌기 때문이다. 공개한 판은 묶음이 늘 하나다.
 */
export function batchesOf(
  lesson: string,
  format: Format,
  mine: readonly HighItemFamily[],
  frozen: Readonly<Record<string, FrozenBatch>>,
): { key: string; families: HighItemFamily[] }[] {
  const byId = new Map(mine.map((f) => [f.id, f]));
  const out: { key: string; families: HighItemFamily[] }[] = [];
  const kept = Object.entries(frozen).filter(
    ([, b]) => b.lesson === lesson && b.format === format,
  );
  for (const [key, b] of kept)
    out.push({
      key,
      families: b.familyIds.map((id) => {
        const f = byId.get(id);
        if (!f) throw new Error(`${key}: 올린 묶음의 유형이 코드에 없다 — ${id}`);
        byId.delete(id);
        return f;
      }),
    });
  const rest = mine.filter((f) => byId.has(f.id));
  if (rest.length) {
    const taken = new Set(out.map((b) => b.key));
    let n = 1;
    const keyOf = () => (n === 1 ? `${lesson}/${format}` : `${lesson}-${n}/${format}`);
    while (taken.has(keyOf())) n++;
    out.push({ key: keyOf(), families: rest });
  }
  return out;
}

export async function buildManifest(
  units: readonly { id: string; chapter: string; section: string }[],
  /** 확장 판이면 `EXPANSION.edition`. 없으면 공개한 판이고, 그 결과는 이 칸이 생기기 전과 같다. */
  edition?: Edition,
  /** 이 차시만 만든다(`--offline` — 공개한 차시의 글만 고칠 때). 없으면 코드의 모든 차시다. */
  only?: ReadonlySet<string>,
  /** 시험이 작은 등록부 · 얼린 묶음을 줄 때. 없으면 그 판의 등록부와 `publishedX1.json` 의 묶음. */
  given: {
    families?: readonly HighItemFamily[];
    frozen?: Readonly<Record<string, FrozenBatch>>;
  } = {},
): Promise<ItemManifest> {
  const families =
    given.families ?? (edition ? x1Families() : highItemFamilies());
  const frozen = given.frozen ?? (edition ? X1_PINS.batches : {});
  const version = edition ? EXPANSION.version : ITEMS_VERSION;
  const batches: Batch[] = [];
  for (const lesson of new Set(families.map((f) => f.high.lesson)))
    if (!only || only.has(lesson))
    for (const format of Object.keys(FORMATS) as Format[]) {
      const { chapter, section } = highLesson(lesson);
      const unit = units.filter(
        (u) => u.chapter === chapter && u.section === section,
      );
      if (unit.length !== 1)
        throw new Error(`단원을 하나로 정할 수 없다: ${section}`);
      const all = families.filter(
        (f) => f.high.lesson === lesson && f.formats[0] === format,
      );
      if (!all.length) continue;
      for (const part of batchesOf(lesson, format, all, frozen)) {
      const mine = part.families;
      const familyIds = mine.map((f) => f.id);
      const sizeOf = (f: (typeof mine)[number]) =>
        f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
      const size = Math.max(...mine.map(sizeOf));
      const batch: Batch = {
        key: part.key,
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

/**
 * 저장된 명부에 적힌 단원 ID. 차시를 더하지 않고 글만 고쳐 다시 만들 때 DB 를 부르지 않는다(`--offline`).
 * 명부에 없는 차시가 있으면 `buildManifest`가 «단원을 하나로 정할 수 없다»로 멈춘다.
 */
export function unitsOf(m: ItemManifest) {
  const seen = new Map<string, { id: string; chapter: string; section: string }>();
  for (const b of m.batches)
    seen.set(b.unitId, { id: b.unitId, chapter: b.chapter, section: b.section });
  return [...seen.values()];
}

async function main() {
  const at = process.argv.indexOf("--edition");
  const edition = at < 0 ? undefined : process.argv[at + 1];
  const file = manifestPath(edition);
  if (process.argv.includes("--offline")) {
    if (formatRuleVersion() !== ACTUAL_FORMAT_VERSION)
      throw new Error("형식 판이 다르다");
    // 늘린 판은 차시가 모두 공개한 판에 있다. 늘린 판의 명부가 아직 없으면 공개한 판의 단원 ID 로 모든 차시를 만든다.
    const fresh = edition && !existsSync(file);
    const saved = JSON.parse(
      gunzipSync(readFileSync(fresh ? MANIFEST_PATH : file)).toString("utf8"),
    ) as ItemManifest;
    return finish(
      file,
      edition,
      unitsOf(saved),
      edition ? undefined : new Set(saved.batches.map((b) => b.lesson)),
    );
  }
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
  return finish(file, edition, units);
}

async function finish(
  file: string,
  edition: string | undefined,
  units: readonly { id: string; chapter: string; section: string }[],
  only?: ReadonlySet<string>,
) {
  const text =
    JSON.stringify(
      await buildManifest(units, edition as Edition | undefined, only),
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
    // Prisma 오류의 문장에는 접속 정보가 섞일 수 있다. 우리 오류는 문장을 그대로 낸다.
    const own = e instanceof Error && !("clientVersion" in e);
    console.error(own ? (e as Error).message : safeCode(e));
    process.exitCode = 1;
  });
