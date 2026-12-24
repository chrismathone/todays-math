/**
 * 영어 문항 표(`english_item`) 채우기 — 연습 세트 · 은행 묶음 · 듣기 자료 · 지문 세트 · 은행 지문을 다시 읽어 문항마다 한 줄로 맞춘다.
 *
 * 🔴 리드 · 사람만 실행한다. 기본은 **계획만** — 읽기 전용 거래로 원본과 표를 읽어 «새로 · 바뀜 · 그대로 · 거둠»을 센다.
 *    `--write` 일 때만 쓴다. 같은 것을 두 번 돌려도 문항마다 한 줄이고, 바뀐 것이 없으면 쓰지 않는다. 코드와 교사가 고친 칸은 남는다.
 * 계획 줄에는 글(대본 · 발문 · 보기)을 찍지 않는다. 키 값도 찍지 않는다.
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/english-items/backfill.ts \
 *     [--store practice_set|bank_set|listening_set|question_set|reading_unit] [--set <원본 id>] [--write]
 *
 * `--classify` 는 이미 표에 있는 문항의 «읽어야 아는 칸»(소재 · 상황 · 문법 …)을 이 컴퓨터의 구독(claude · sonnet)으로 가른다.
 * 이것도 기본은 계획만 — 문항 수와 부를 횟수를 센다. `--write` 면 부르고 적는다. `--limit <문항 수>` 로 끊어 할 수 있고, 다시 돌리면
 * 남은 것만 한다. 잇달아 세 번 실패하면(로그인 · 한도) 멈춘다. 유료 API 는 부르지 않는다.
 */
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import { runSubscriptionCli } from "@/lib/dev-ai/cli";
import type { EnglishGenerationTransport } from "@/lib/english/generate";
import {
  classifyEnglishItemSet,
  ENGLISH_ITEM_CLASSIFY_BATCH,
  waitingEnglishItemSets,
} from "@/lib/english/items/classify";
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
  bank_set: "은행 묶음",
  listening_set: "듣기 자료",
  question_set: "지문 세트",
  reading_unit: "은행 지문",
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

const STOP_AFTER_FAILURES = 3;

export async function classifyEnglishItems(
  database: PracticeDatabase,
  options: {
    stores: readonly EnglishItemStore[];
    setId?: string;
    write: boolean;
    limit?: number;
  },
  call: EnglishGenerationTransport,
  print: (line: string) => void,
): Promise<{ failed: number }> {
  const db = options.write ? database : readOnly(database);
  let left = options.limit ?? Infinity;
  let failed = 0;
  let inARow = 0;
  for (const store of options.stores) {
    const total = { sets: 0, items: 0, calls: 0, classified: 0, missed: 0 };
    for (const { setId, waiting } of await waitingEnglishItemSets(db, store)) {
      if (options.setId && options.setId !== setId) continue;
      if (left <= 0 || inARow >= STOP_AFTER_FAILURES) break;
      const limit = Math.min(left, waiting);
      left -= limit;
      total.sets++;
      total.items += limit;
      if (!options.write) {
        total.calls += Math.ceil(limit / ENGLISH_ITEM_CLASSIFY_BATCH);
        continue;
      }
      try {
        const result = await classifyEnglishItemSet(
          db,
          { store, setId },
          call,
          { limit },
        );
        inARow = 0;
        total.calls += result.calls;
        total.classified += result.classified;
        total.missed += result.missed;
        print(
          `  - ${setId} 가름 ${result.classified} · 답 없음 ${result.missed}`,
        );
      } catch (error) {
        failed++;
        inARow++;
        print(
          `  ✗ ${setId} ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    print(
      options.write
        ? `${LABEL[store]} ${total.sets}개 — 가름 ${total.classified} · 답 없음 ${total.missed} · 부른 횟수 ${total.calls}`
        : `${LABEL[store]} ${total.sets}개 — 가를 문항 ${total.items} · 부를 횟수 ${total.calls}`,
    );
  }
  if (inARow >= STOP_AFTER_FAILURES)
    print("잇달아 실패해 멈췄습니다. 고친 뒤 다시 돌리면 남은 것부터 합니다.");
  if (!options.write) print("계획만 세웠습니다. 가르려면 --write 를 붙입니다.");
  return { failed };
}

async function main() {
  const { values } = parseArgs({
    options: {
      store: { type: "string", multiple: true },
      set: { type: "string" },
      write: { type: "boolean", default: false },
      classify: { type: "boolean", default: false },
      limit: { type: "string" },
    },
  });
  const stores = (values.store ?? ENGLISH_ITEM_STORES).map((name) => {
    const store = ENGLISH_ITEM_STORES.find((known) => known === name);
    if (!store) throw new Error(`모르는 원본입니다: ${name}`);
    return store;
  });
  const limit = values.limit === undefined ? undefined : Number(values.limit);
  if (limit !== undefined && !(Number.isInteger(limit) && limit > 0))
    throw new Error("--limit 은 1 이상의 정수입니다.");
  if (limit !== undefined && !values.classify)
    throw new Error("--limit 은 --classify 와 같이 씁니다.");
  if (values.write && (process.env.VITEST || process.env.CI))
    throw new Error("시험 · CI 에서는 쓰지 않습니다.");
  const prisma = new PrismaClient();
  try {
    const options = {
      stores,
      setId: values.set?.toLowerCase(),
      write: values.write,
    };
    const { failed } = values.classify
      ? await classifyEnglishItems(
          practiceSqlOf(prisma),
          { ...options, limit },
          ({ system, prompt }) =>
            runSubscriptionCli({
              provider: "claude",
              model: "sonnet",
              prompt: `${system}\n\n${prompt}`,
            }),
          console.log,
        )
      : await backfillEnglishItems(practiceSqlOf(prisma), options, console.log);
    if (failed) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
if (process.argv[1]?.endsWith("backfill.ts")) void main();
