/**
 * 채택 명부에서 «엔진 문항» 목록을 만든다. DB를 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/entries.ts [--with x1] [--write | --clear]
 *
 * 회복한 849행의 목록(`highEngineEntries.json`)은 건드리지 않고 `highItemEntries.json`만 다룬다.
 * 🔴 --write 한 파일을 배포하면 교재와 시험지가 이 문항을 엔진 문항으로 센다. 검수 대기로 저장하고
 *    공개하기로 정한 뒤에 쓴다. --clear 는 빈 목록으로 돌린다.
 * 고쳐 바꾼 문항의 옛 행(`published.ts`)도 --write 한 목록에 함께 든다(`withRetired`).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { X1_PINS } from "@/lib/examStudy/families/high/expansion";
import { sha256 } from "../../../db/problem-actual-format";
import {
  COURSE,
  COURSE_EDITIONS,
  entriesOf,
  manifestFaults,
  manifestPath,
  MANIFEST_PATH,
  type Batch,
  type ItemManifest,
} from "./manifest";
import { retiredBatches } from "./published";

export const ITEM_ENTRIES_PATH = "src/lib/problem/highItemEntries.json";
export const EMPTY_ENTRIES = { course: COURSE, source: null, groups: [] };
export const render = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
export const readItemManifest = () =>
  gunzipSync(readFileSync(MANIFEST_PATH)).toString("utf8");

/** 확장 판의 명부와, 그 가운데 운영에 올린 묶음(없으면 전부). */
export type MoreEntries = string | { json: string; batches: readonly string[] };
/**
 * 공개한 판의 명부(`json`)로 목록을 만든다. 확장 판을 함께 공개할 때는 그 명부를 `more`로 준다. 늘린 판은 차시를
 * 몇 개씩 올리므로 올린 묶음(`publishedX1.json` 의 `batches`)만 준다 — 명부의 나머지 묶음은 목록에 들지 않는다.
 * 묶음 열쇠는 원래 유형과 같으므로, 같은 열쇠 · 단원 · 난이도의 무리가 두 판에서 하나씩 생긴다(`groupHigh`가 다시 묶는다).
 */
export function buildItemEntries(json: string, ...more: MoreEntries[]) {
  const made = entriesFrom(json);
  if (!more.length) return made;
  const rest = more.map((x) =>
    typeof x === "string" ? entriesFrom(x) : entriesFrom(x.json, x.batches),
  );
  const groups = [made, ...rest].flatMap((e) => e.groups);
  const ids = groups.flatMap((g) => g.externalIds);
  if (new Set(ids).size !== ids.length)
    throw new Error("두 판에 같은 외부 ID가 있다");
  return {
    course: COURSE,
    source: { ...made.source, editions: rest.map((e) => e.source) },
    groups,
  };
}
const groupsOf = (batches: readonly Batch[]) =>
  batches.flatMap((b) =>
    [
      ...Map.groupBy(
        entriesOf(b),
        (e) => `${e.familyKey}\n${e.difficulty}`,
      ).values(),
    ].map((list) => {
      const { externalId: _id, ...rest } = list[0]!;
      return { ...rest, externalIds: list.map((e) => e.externalId).sort() };
    }),
  );

/**
 * 고쳐 바꾼 문항의 옛 행(`published.ts`)도 목록에 둔다. 옛 행은 검수 대기로 돌려 출제에서 빠지지만, 되돌릴 때
 * 다시 엔진 문항으로 열려야 한다. 출제에 나가는지는 검수 상태가 정한다. `published`는 시험용이다.
 */
export function withRetired(
  made: ReturnType<typeof buildItemEntries>,
  json: string,
  published?: readonly string[],
) {
  const old = retiredBatches(json, published);
  if (!old.length) return made;
  const groups = groupsOf(old);
  const ids = [...made.groups, ...groups].flatMap((g) => g.externalIds);
  if (new Set(ids).size !== ids.length)
    throw new Error("옛 행과 지금 행에 같은 외부 ID가 있다");
  return {
    ...made,
    source: {
      ...made.source,
      retired: groups.reduce((n, g) => n + g.externalIds.length, 0),
    },
    groups: [...made.groups, ...groups],
  };
}

function entriesFrom(json: string, keys?: readonly string[]) {
  const m = JSON.parse(json) as ItemManifest;
  const faults = manifestFaults(m);
  if (faults.length) throw new Error(faults.join("\n"));
  const unknown = (keys ?? []).filter((k) => !m.batches.some((b) => b.key === k));
  if (unknown.length) throw new Error(`명부에 없는 묶음: ${unknown.join(", ")}`);
  const groups = groupsOf(keys ? m.batches.filter((b) => keys.includes(b.key)) : m.batches);
  return {
    course: m.course as typeof COURSE,
    source: {
      version: m.version,
      sha256: sha256(json),
      rows: groups.reduce((n, g) => n + g.externalIds.length, 0),
    },
    groups,
  };
}

/**
 * 한 판으로 만드는 과목(`--edition common2`)의 목록. 과목마다 파일이 따로다(`COURSE_EDITIONS[판].entries`) —
 * 공통수학1 의 `highItemEntries.json`은 건드리지 않는다. 공개한 뒤 고쳐 바꾼 옛 행은 아직 없다.
 */
function courseEntries(edition: string) {
  const c = COURSE_EDITIONS[edition];
  if (!c) throw new Error(`모르는 판: ${edition}`);
  const empty = { course: c.course, source: null, groups: [] };
  const made = existsSync(c.path)
    ? entriesFrom(gunzipSync(readFileSync(c.path)).toString("utf8"))
    : empty;
  if (process.argv.includes("--write")) writeFileSync(c.entries, render(made));
  if (process.argv.includes("--clear")) writeFileSync(c.entries, render(empty));
  const saved = readFileSync(c.entries, "utf8");
  console.log(
    JSON.stringify({
      ...made.source,
      groups: made.groups.length,
      saved: saved === render(made) ? "열림" : saved === render(empty) ? "비어 있음" : "다름",
    }),
  );
}
const courseAt = process.argv.indexOf("--edition");
if (process.argv[1]?.endsWith("adoption/entries.ts") && courseAt >= 0)
  courseEntries(process.argv[courseAt + 1]!);
else if (process.argv[1]?.endsWith("adoption/entries.ts")) {
  // `--with x1`: 확장 판의 명부 가운데 운영에 올린(얼린) 묶음까지 함께 목록에 올린다.
  const at = process.argv.indexOf("--with");
  const json = readItemManifest();
  const pinned = Object.keys(X1_PINS.batches);
  if (at >= 0 && !pinned.length) throw new Error("얼린 묶음이 없다 — pin-x1.ts --write 를 먼저");
  const made = withRetired(
    buildItemEntries(
      json,
      ...(at < 0
        ? []
        : [
            {
              json: gunzipSync(
                readFileSync(manifestPath(process.argv[at + 1])),
              ).toString("utf8"),
              batches: pinned,
            },
          ]),
    ),
    json,
  );
  if (process.argv.includes("--write"))
    writeFileSync(ITEM_ENTRIES_PATH, render(made));
  if (process.argv.includes("--clear"))
    writeFileSync(ITEM_ENTRIES_PATH, render(EMPTY_ENTRIES));
  const saved = readFileSync(ITEM_ENTRIES_PATH, "utf8");
  console.log(
    JSON.stringify({
      ...made.source,
      groups: made.groups.length,
      saved:
        saved === render(made)
          ? "열림"
          : saved === render(EMPTY_ENTRIES)
            ? "비어 있음"
            : "다름",
    }),
  );
}
