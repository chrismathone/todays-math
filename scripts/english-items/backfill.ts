/**
 * 영어 문항 표(`english_item`) 채우기 — 연습 세트 · 듣기 자료 · 지문 세트를 다시 읽어 문항마다 한 줄로 맞춘다.
 *
 * 🔴 리드 · 사람만 실행한다. 기본은 **계획만** — 읽기 전용 거래로 원본과 표를 읽어 «새로 · 바뀜 · 그대로 · 거둠»을 센다.
 *    `--write` 일 때만 쓴다. 같은 것을 두 번 돌려도 문항마다 한 줄이고, 바뀐 것이 없으면 쓰지 않는다. 코드와 교사가 고친 칸은 남는다.
 * 계획 줄에는 글(대본 · 발문 · 보기)을 찍지 않는다. 키 값도 찍지 않는다.
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/english-items/backfill.ts \
 *     [--store practice_set|listening_set|question_set] [--set <원본 id>] [--write]
 */
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import {
  ENGLISH_ITEM_STORES,
  listEnglishItemSets,
  refreshEnglishItems,
  type EnglishItemStore,
} from "@/lib/english/items/sources";
import { practiceSqlOf } from "@/lib/english/listening/practice/setImport.server";
import type { PracticeDatabase } from "@/lib/english/listening/practice/store";

const LABEL: Record<EnglishItemStore, string> = {
  practice_set: "연습 세트",
  listening_set: "듣기 자료",
  question_set: "지문 세트",
};

/** 계획은 쓸 수 없는 거래에서 읽는다 — 셈이 틀려도 표가 바뀌지 않는다 */
const readOnly = (db: PracticeDatabase): PracticeDatabase => {
  const read: PracticeDatabase["transaction"] = (run) =>
    db.transaction(async (tx) => {
      await tx.query("SET TRANSACTION READ ONLY");
      return run(tx);
    });
  return {
    query: (sql, values) => read((tx) => tx.query(sql, values)),
    transaction: read,
  };
};

export async function backfillEnglishItems(
  database: PracticeDatabase,
  options: {
    stores: readonly EnglishItemStore[];
    setId?: string;
    write: boolean;
  },
  print: (line: string) => void,
): Promise<{ failed: number }> {
  const db = options.write ? database : readOnly(database);
  let failed = 0;
  for (const store of options.stores) {
    const total = { sets: 0, added: 0, changed: 0, same: 0, removed: 0 };
    const every = await listEnglishItemSets(db, store);
    for (const setId of every) {
      if (options.setId && options.setId !== setId) continue;
      total.sets++;
      try {
        const result = await refreshEnglishItems(
          db,
          { store, setId },
          { write: options.write },
        );
        total.removed += result.removed;
        if (result.state === "skipped")
          print(`  - ${setId} 뺌: ${result.reason}`);
        if (result.state !== "ready") continue;
        if (result.stale) print(`  - ${setId} 표에 더 새 판이 있어 그대로 둠`);
        for (const { number, reason } of result.dropped)
          print(`  - ${setId} ${number}번 뺌: ${reason}`);
        total.added += result.added;
        total.changed += result.changed;
        total.same += result.same;
      } catch (error) {
        failed++;
        print(
          `  ✗ ${setId} ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    print(
      `${LABEL[store]} ${total.sets}개 — 새로 ${total.added} · 바뀜 ${total.changed} · 그대로 ${total.same} · 거둠 ${total.removed}`,
    );
  }
  print(
    options.write
      ? "썼습니다."
      : "계획만 세웠습니다. 쓰려면 --write 를 붙입니다.",
  );
  if (failed) print(`맞추지 못한 자료 ${failed}개 — 위의 ✗ 줄을 봅니다.`);
  return { failed };
}

async function main() {
  const { values } = parseArgs({
    options: {
      store: { type: "string", multiple: true },
      set: { type: "string" },
      write: { type: "boolean", default: false },
    },
  });
  const stores = (values.store ?? ENGLISH_ITEM_STORES).map((name) => {
    const store = ENGLISH_ITEM_STORES.find((known) => known === name);
    if (!store) throw new Error(`모르는 원본입니다: ${name}`);
    return store;
  });
  if (values.write && (process.env.VITEST || process.env.CI))
    throw new Error("시험 · CI 에서는 쓰지 않습니다.");
  const prisma = new PrismaClient();
  try {
    const { failed } = await backfillEnglishItems(
      practiceSqlOf(prisma),
      { stores, setId: values.set?.toLowerCase(), write: values.write },
      console.log,
    );
    if (failed) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
if (process.argv[1]?.endsWith("backfill.ts")) void main();
