/**
 * 지문 문항 은행 싣기(원장님 2026-12-25) — 저장소 밖의 엔진 결과를 읽어 `english_reading_bank_unit` 에 싣고, 지문마다 문항 표
 * (`english_item`)를 맞춘다. 무엇을 싣고 무엇을 빼는지는 `units.ts`(지금 기계 검사에 다시 댄다), 표에 쓰는 것은 `reading-bank/store.ts`.
 *
 * 🔴 리드 · 사람만 실행한다. 기본은 **계획만**이다(쓰지 않고 DB 도 읽지 않는다). `--against-db` 면 DB 를 읽기만 해서 새 지문인지 새 판인지
 *    적고, `--apply --owner <사용자 id>` 일 때만 쓴다. 두 번 돌려도 지문마다 하나고, 내용이 같으면 쓰지 않는다.
 * 🔴 마이그레이션 `20261225120000_english_reading_bank` 를 적용한 뒤에 쓴다. 코드를 배포하기 전에 실어도 된다 — 그 전의 판은 문항 표의
 *    은행 지문 줄을 볼 수 있는 원본으로 치지 않아 보이지 않는다(`items/search.ts` 의 `open_set`).
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/english-reading-bank/load.mts \
 *     --batch 고1/5 [--batch …] [--items <items.json>] [--only <이름> …] [--root <은행 뿌리>] \
 *     [--against-db] [--apply --owner <사용자 id>]
 *   … load.mts --retire 고1-5-07 [--retire …] [--apply]   # 거둔다 — 새로 담지 못하고, 이미 낸 과제는 그대로 푼다
 */
import { homedir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";

// tsx 는 .ts 를 cjs 로 옮겨 이름 내보내기가 default 아래에 있을 수 있다(load-bank-sets.mts 와 같은 처리).
async function load<T>(module: Promise<T>): Promise<T> {
  const loaded = (await module) as T & { default?: T };
  return loaded.default && typeof loaded.default === "object"
    ? { ...loaded.default, ...loaded }
    : loaded;
}
const { itemUnits, passageUnits } = await load(import("./units"));
const { practiceSqlOf } = await load(
  import("@/lib/english/listening/practice/setImport.server"),
);
const { refreshEnglishItems } = await load(
  import("@/lib/english/items/sources"),
);
const { typeSpec } = await load(import("@/lib/english/passage-engine/types"));
const { readingUnitId } = await load(import("@/lib/english/reading-bank/ids"));
const {
  putReadingUnit,
  readingUnitOutcome,
  readReadingUnitState,
  retireReadingUnit,
} = await load(import("@/lib/english/reading-bank/store"));

const { values } = parseArgs({
  options: {
    batch: { type: "string", multiple: true, default: [] },
    items: { type: "string" },
    only: { type: "string", multiple: true, default: [] },
    retire: { type: "string", multiple: true, default: [] },
    root: {
      type: "string",
      default: path.join(homedir(), "todays-math-data/reading-bank"),
    },
    owner: { type: "string" },
    "against-db": { type: "boolean", default: false },
    apply: { type: "boolean", default: false },
  },
});
const { apply, root } = values;
const only = values.only.map((name) => name.normalize("NFC"));
const loading = values.batch.length > 0 || values.items !== undefined;
if (!loading && !values.retire.length) {
  console.log(
    "쓰는 법: --batch 고1/5 [--batch …] [--items <items.json>] [--only <이름> …] [--against-db] [--apply --owner <사용자 id>] | --retire <이름> [--apply]",
  );
  process.exit(1);
}
const owner = values.owner?.toLowerCase() ?? "";
if (apply && (process.env.VITEST || process.env.CI))
  throw new Error("시험 · CI 에서는 싣지 않습니다.");
if (apply && loading && !/^[0-9a-f-]{36}$/.test(owner))
  throw new Error("--apply 에는 --owner <들이는 사용자 id> 가 있어야 합니다.");

const OUTCOME = {
  created: "새 지문",
  new_version: "새 판",
  unchanged: "그대로",
  reopened: "도로 엶",
} as const;

const prisma = apply || values["against-db"] ? new PrismaClient() : null;
const db = prisma && practiceSqlOf(prisma);

/** 문항 표를 맞춘다 — 못 맞춰도 실은 지문은 그대로고, `scripts/english-items/backfill.ts --store reading_unit` 이 메운다 */
async function refresh(setId: string): Promise<string> {
  const items = await refreshEnglishItems(
    db!,
    { store: "reading_unit", setId },
    { write: true },
  ).catch((error: unknown) => ({
    state: "skipped" as const,
    reason: error instanceof Error ? error.message : String(error),
  }));
  if (items.state === "skipped") {
    process.exitCode = 1;
    return `! 문항 표에 넣지 못했습니다 — ${items.reason}`;
  }
  return items.state === "ready"
    ? `문항 새로 ${items.added} · 바뀜 ${items.changed} · 그대로 ${items.same} · 거둠 ${items.removed}`
    : "문항 표에서 거뒀습니다";
}

try {
  const found = [];
  for (const entry of values.batch) {
    const [, grade, batch] =
      /^([중고][123])\/(\d+)$/.exec(entry.normalize("NFC")) ?? [];
    if (!grade) throw new Error(`«고1/5» 꼴로 적습니다: --batch ${entry}`);
    found.push(await passageUnits(root, grade, Number(batch)));
  }
  if (values.items) found.push(await itemUnits(values.items, root));
  const wanted = (name: string) => !only.length || only.includes(name);
  const units = found
    .flatMap((part) => part.units)
    .filter(({ slot }) => wanted(slot.id));
  const refused = found
    .flatMap((part) => part.refused)
    .filter(({ name }) => wanted(name));

  const names = units.map(({ slot }) => slot.id);
  const twice = names.find((name, at) => names.indexOf(name) !== at);
  if (twice) throw new Error(`같은 이름이 두 번 나옵니다: ${twice}`);
  const missing = only.find(
    (name) =>
      !names.includes(name) && !refused.some((one) => one.name === name),
  );
  if (missing) throw new Error(`찾을 수 없는 이름입니다: --only ${missing}`);

  const tally = new Map<string, number>();
  for (const unit of units) {
    const { slot } = unit;
    const types = slot.questions.map(({ type }) => typeSpec(type).ko);
    let line = `■ ${slot.id} — ${types.join(" · ")}`;
    if (db) {
      const id = readingUnitId(slot.id);
      const planned = readingUnitOutcome(
        unit,
        await readReadingUnitState(db, id),
      );
      const { outcome, version } = apply
        ? await db.transaction((tx) =>
            putReadingUnit(tx, unit, {
              importedAt: new Date().toISOString(),
              importedBy: owner,
            }),
          )
        : { outcome: planned, version: null };
      tally.set(OUTCOME[outcome], (tally.get(OUTCOME[outcome]) ?? 0) + 1);
      line += ` → ${OUTCOME[outcome]}${version ? ` · 판 ${version}` : ""}`;
      if (apply) line += ` · ${await refresh(id)}`;
    }
    console.log(line);
  }
  for (const { name, why } of refused) console.log(`✗ ${name} — ${why}`);
  if (loading)
    console.log(
      `지문 ${units.length}편 · 문항 ${units.reduce((sum, { slot }) => sum + slot.questions.length, 0)}개 · 뺀 것 ${refused.length}편${[...tally].map(([what, n]) => ` · ${what} ${n}`).join("")}`,
    );

  for (const raw of values.retire) {
    const name = raw.normalize("NFC");
    if (!apply) {
      console.log(`■ ${name} — 거둘 지문(계획만)`);
      continue;
    }
    const id = await retireReadingUnit(db!, name, new Date().toISOString());
    console.log(
      id
        ? `■ ${name} — 거뒀습니다 · ${await refresh(id)}`
        : `■ ${name} — 실린 지문이 없거나 이미 거뒀습니다`,
    );
  }
} finally {
  await prisma?.$disconnect();
}
if (!apply)
  console.log("계획만 세웠습니다 — 쓰려면 --apply --owner <사용자 id>.");
