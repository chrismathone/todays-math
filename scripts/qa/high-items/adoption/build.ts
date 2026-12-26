/**
 * 채택 명부를 만든다. 운영에서는 등록 차시의 단원 ID와 형식 판만 **읽기 전용 거래**로 읽는다.
 *   npx tsx --conditions=react-server --env-file=<env> scripts/qa/high-items/adoption/build.ts [--write]
 *
 * --write 가 없으면 저장된 명부와 같은지만 본다. `--edition x1`은 확장 판의 명부(`EXPANSION.path`)를 다룬다.
 * `--edition common2`처럼 과목의 폴더 이름을 주면 그 과목의 명부(`COURSE_EDITIONS`)를 다룬다.
 * `--offline`이면 단원 ID를 DB 대신 저장된 명부에서 읽는다(차시는 그대로이고 글만 고쳤을 때).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import {
  X1_PINS,
  type FrozenBatch,
} from "@/lib/examStudy/families/high/expansion";
import type { HighItemFamily } from "@/lib/examStudy/families/high/family";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";
import WITHHELD_JSON from "./withheld.json";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import {
  formatRuleVersion,
  readOnly,
  safeCode,
  sha256,
} from "../../../db/problem-actual-format";
import {
  courseOf,
  FORMATS,
  MANIFEST_PATH,
  manifestFaults,
  poolOf,
  versionOf,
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
        if (!f)
          throw new Error(`${key}: 올린 묶음의 유형이 코드에 없다 — ${id}`);
        byId.delete(id);
        return f;
      }),
    });
  const rest = mine.filter((f) => byId.has(f.id));
  if (rest.length) {
    const taken = new Set(out.map((b) => b.key));
    let n = 1;
    const keyOf = () =>
      n === 1 ? `${lesson}/${format}` : `${lesson}-${n}/${format}`;
    while (taken.has(keyOf())) n++;
    out.push({ key: keyOf(), families: rest });
  }
  return out;
}

/**
 * 이번 공개에서 뺀 문항(`withheld.json`) — 정답과 해설 별책에서 풀이 한 항목이 한 쪽을 넘어 교재 조판이 멈춘다
 * (`solution-heights.ts` 로 잰 값 · 2026-12-25 총괄 msg_afaad724dde2). 글을 줄이지 않고 행만 뺀다.
 */
export const WITHHELD: ReadonlySet<string> = new Set(
  (WITHHELD_JSON as { items: readonly { externalId: string }[] }).items.map(
    (i) => i.externalId,
  ),
);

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
    given.families ?? poolOf({ edition });
  const frozen = given.frozen ?? (edition === "x1" ? X1_PINS.batches : {});
  const version = versionOf({ edition });
  const course = courseOf({ edition });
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
            const { digest, items: made } = await replay(
              ids,
              format,
              seed,
              families,
              course,
            );
            // 별책 풀이가 한 쪽을 넘어 이번 공개에서 뺀 문항(`withheld.json`)은 행을 두지 않는다. 씨앗의 지문은 그대로다.
            const items = made.filter((i) => !WITHHELD.has(i.externalId));
            const withheld = made
              .filter((i) => WITHHELD.has(i.externalId))
              .map((i) => i.externalId);
            batch.recipes.push({
              seed,
              digest,
              externalIds: items.map((i) => i.externalId),
              ...(ids.length < familyIds.length && { familyIds: ids }),
              ...(withheld.length && { withheld }),
            });
            batch.rows.push(...items.map((i) => rowOf(i, version)));
          }
          batches.push(batch);
        }
      }
  const manifest: ItemManifest = {
    version,
    course,
    formatVersion: ACTUAL_FORMAT_VERSION,
    batches,
  };
  const faults = manifestFaults(manifest);
  if (faults.length) throw new Error(faults.join("\n"));
  return manifest;
}

/**
 * 공개한 명부에 아직 없는 단원(2026-12-24 밤 첫 공개 HC10216 · HC10222). 운영 `unit` 표의 ID — 총괄이 운영에서
 * 읽기 전용으로 확인했다(HC10216 order 519 · HC10222 order 525, msg_b742f28f498f).
 * `--offline` 은 이 단원을 더해 그 차시까지 만든다.
 */
export const FIRST_UNITS: readonly {
  id: string;
  chapter: string;
  section: string;
  lesson: string;
}[] = [
  {
    id: "06c98940-7b9f-4cbb-b2dd-62041baf1812",
    chapter: "2. 방정식과 부등식",
    section: "삼차방정식의 근의 조건",
    lesson: "HC10216",
  },
  {
    id: "13db45a2-8475-4d39-b13a-e6a6b726a188",
    chapter: "2. 방정식과 부등식",
    section: "부정방정식",
    lesson: "HC10222",
  },
  // 2026-12-25 마지막 공개 묶음. ID 는 docs/reports/math-type-audit-20261018/unit-inventory.json(위 둘의 ID 와 같은 원천)
  {
    id: "749ab9c2-6981-4890-a8d7-0166e736e29d",
    chapter: "2. 방정식과 부등식",
    section: "삼차방정식의 근과 계수의 관계",
    lesson: "HC10217",
  },
  {
    id: "aaa0ecd9-de48-4fac-af41-eb1ee48fd3cb",
    chapter: "2. 방정식과 부등식",
    section: "절댓값(가우스) 기호를 포함한 이차부등식",
    lesson: "HC10227",
  },
  {
    id: "605a0248-9f37-43ee-991f-23ba7844e78e",
    chapter: "2. 방정식과 부등식",
    section: "이차방정식의 실근의 위치",
    lesson: "HC10232",
  },
];

/**
 * 저장된 명부에 적힌 단원 ID. 차시를 더하지 않고 글만 고쳐 다시 만들 때 DB 를 부르지 않는다(`--offline`).
 * 명부에 없는 차시가 있으면 `buildManifest`가 «단원을 하나로 정할 수 없다»로 멈춘다.
 */
export function unitsOf(m: ItemManifest) {
  const seen = new Map<
    string,
    { id: string; chapter: string; section: string }
  >();
  for (const b of m.batches)
    seen.set(b.unitId, {
      id: b.unitId,
      chapter: b.chapter,
      section: b.section,
    });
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
    // 공개한 판은 저장된 차시에 첫 공개 차시(`FIRST_UNITS`)를 더한다. 앞 차시의 묶음은 그대로다.
    const first = edition
      ? []
      : FIRST_UNITS.filter(
          (u) => !saved.batches.some((b) => b.lesson === u.lesson),
        );
    // 늘린 판에 새 차시를 더할 때(마지막 공개 묶음 2026-12-25)는 그 차시의 단원이 늘린 판 명부에 없다 — 공개한 판의
    // 단원을 함께 쓴다(같은 단원 ID 는 한 번만).
    const units = new Map(unitsOf(saved).map((u) => [u.id, u]));
    if (edition && !fresh)
      for (const u of unitsOf(
        JSON.parse(
          gunzipSync(readFileSync(MANIFEST_PATH)).toString("utf8"),
        ) as ItemManifest,
      ))
        if (!units.has(u.id)) units.set(u.id, u);
    return finish(
      file,
      edition,
      [...units.values(), ...first],
      edition
        ? undefined
        : new Set([
            ...saved.batches.map((b) => b.lesson),
            ...first.map((u) => u.lesson),
          ]),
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
        SELECT id::text AS id, chapter, section FROM public.unit WHERE grade = ${courseOf({ edition: edition as Edition | undefined })}`;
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
