/**
 * 듣기 문항 은행 싣기(원장님 2026-12-22) — 묶음 폴더 하나씩: 음원 → 비공개 음원 자산 · 그림 → 비공개 보관함(내용 지문마다 하나) ·
 * 묶음 → `english_listening_bank_set`. 끝에 문항 표(`english_item`)를 맞춘다. 속은 `src/lib/english/listening/practice/bankImport.ts`.
 *
 * 🔴 리드 · 사람만 실행한다. 기본은 **계획만**이다(쓰지 않고 DB 도 읽지 않는다). `--against-db` 면 DB 를 읽기만 해서 판이 바뀌는지 적고,
 *    `--apply --owner <사용자 id>` 일 때만 쓴다. 같은 폴더를 두 번 돌려도 하나다.
 * 🔴 마이그레이션 `20261222180000_listening_bank` · `20261222180100_english_item_bank` 를 적용한 뒤에 쓴다. 코드를 배포하기 전에 실어도
 *    된다 — 그 전의 판은 은행 표를 읽지 않는다. 🔴 은행 문항으로 과제를 낸 뒤에는 이 코드보다 오래된 판으로 되돌리지 않는다.
 * 🔴 보관함의 버킷이 WebP 를 받아야 한다. 받지 않으면 멈추고, `--allow-webp` 를 붙이면 버킷 설정에 형식 하나를 더한다(그 밖은 그대로).
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/listening-practice/shrink-bank-pictures.mts <이름 …>   # 눈으로 본 그림을 먼저 줄인다
 *   npx tsx --conditions=react-server --env-file=.env scripts/listening-practice/load-bank-sets.mts \
 *     --set /Users/bagsoseon/todays-math-data/listening-bank/중2/1/mid [--set …] [--pictures <webp 폴더>] \
 *     [--against-db] [--apply --owner <사용자 id> [--allow-webp]]
 *   … load-bank-sets.mts --retire 중2/1/mid [--apply]    # 거둔다 — 새로 담지 못하고, 이미 낸 과제는 그대로 푼다
 */
import path from "node:path";
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";

// tsx 는 .ts 를 cjs 로 옮겨 이름 내보내기가 default 아래에 있을 수 있다(load-practice-sets.mts 와 같은 처리).
async function load<T>(module: Promise<T>): Promise<T> {
  const loaded = (await module) as T & { default?: T };
  return loaded.default && typeof loaded.default === "object"
    ? { ...loaded.default, ...loaded }
    : loaded;
}
const { createListeningStorageApi, readListeningStorageConfig } = await load(
  import("@/lib/english/listening/media/storageApi"),
);
const { checkPracticeItemIdCollisions } = await load(
  import("@/lib/english/listening/practice/setImport"),
);
const {
  applyBankImportPlan,
  bankFolderName,
  describeBankImportPlan,
  planBankSetFolder,
} = await load(import("@/lib/english/listening/practice/bankImport"));
const { BANK_IMAGE_MIME, createBankImageStore } = await load(
  import("@/lib/english/listening/practice/bankImages"),
);
const { practiceSqlOf, prismaPracticeAudioStore } = await load(
  import("@/lib/english/listening/practice/setImport.server"),
);
const { readBankSetState, retireBankSet } = await load(
  import("@/lib/english/listening/practice/setStore"),
);
const { refreshEnglishItems } = await load(
  import("@/lib/english/items/sources"),
);

const { values } = parseArgs({
  options: {
    set: { type: "string", multiple: true },
    retire: { type: "string", multiple: true },
    pictures: { type: "string" },
    owner: { type: "string" },
    "against-db": { type: "boolean" },
    "allow-webp": { type: "boolean" },
    apply: { type: "boolean" },
  },
});
const folders = values.set ?? [];
const retired = values.retire ?? [];
if (!folders.length && !retired.length) {
  console.log(
    "쓰는 법: --set <묶음 폴더> [--set …] [--pictures <webp 폴더>] [--against-db] [--apply --owner <사용자 id> [--allow-webp]] | --retire <학년/묶음/난이도> [--apply]",
  );
  process.exit(1);
}
const { apply = false } = values;
const owner = values.owner?.toLowerCase();
if (apply && (process.env.VITEST || process.env.CI))
  throw new Error("시험 · CI 에서는 싣지 않습니다.");
if (apply && folders.length && !/^[0-9a-f-]{36}$/.test(owner ?? ""))
  throw new Error("--apply 에는 --owner <들이는 사용자 id> 가 있어야 합니다.");

const prisma = apply || values["against-db"] ? new PrismaClient() : null;
const db = prisma && practiceSqlOf(prisma);
let refused = 0;

/** 문항 표를 맞춘다 — 못 맞춰도 실은 묶음은 그대로고, `scripts/english-items/backfill.ts` 가 메운다 */
async function refresh(setId: string) {
  const items = await refreshEnglishItems(
    db!,
    { store: "bank_set", setId },
    { write: true },
  ).catch((error: unknown) => ({
    state: "skipped" as const,
    reason: error instanceof Error ? error.message : String(error),
  }));
  console.log(
    items.state === "ready"
      ? `  → 문항 표 새로 ${items.added} · 바뀜 ${items.changed} · 그대로 ${items.same} · 거둠 ${items.removed}`
      : items.state === "skipped"
        ? `  ! 문항 표에 넣지 못했습니다 — ${items.reason}`
        : `  → 문항 표에서 거뒀습니다`,
  );
}

try {
  const config = apply && folders.length ? readListeningStorageConfig() : null;
  if (apply && folders.length && !config)
    throw new Error("비공개 듣기 보관함의 설정이 없습니다(환경 변수).");
  const storage = config && createListeningStorageApi(config);
  if (storage) {
    if (values["allow-webp"]) await storage.allowMime(BANK_IMAGE_MIME);
    const mimes = await storage.allowedMimes();
    if (mimes && !mimes.includes(BANK_IMAGE_MIME))
      throw new Error(
        `보관함의 버킷이 ${BANK_IMAGE_MIME} 를 받지 않습니다(지금 받는 것: ${mimes.join(", ")}). --allow-webp 를 붙이면 더합니다.`,
      );
  }

  const planned = new Map<string, string>();
  for (const folder of folders) {
    const plan = await planBankSetFolder({
      folder,
      pictures:
        values.pictures ?? path.resolve(folder, "../../../_shared/images"),
    });
    await checkPracticeItemIdCollisions(plan, { planned, db });
    const state =
      db && plan.set ? await readBankSetState(db, plan.set.setId) : undefined;
    for (const line of describeBankImportPlan(plan, state)) console.log(line);
    if (plan.refusals.length) {
      refused += 1;
      continue;
    }
    if (!storage) continue;
    const result = await applyBankImportPlan(
      plan,
      { ownerId: owner! },
      {
        db: db!,
        audio: prismaPracticeAudioStore(prisma!, storage),
        images: createBankImageStore(db!, storage),
      },
    );
    console.log(
      `  → ${{ created: "새 묶음", new_version: "새 판", unchanged: "그대로" }[result.outcome]} · 판 ${result.version} · 그림 새로 ${result.images.inserted} · 있던 것 ${result.images.existing}`,
    );
    await refresh(plan.set!.setId);
  }

  for (const label of retired) {
    const name = bankFolderName(label);
    if (!name) throw new Error(`«중2/1/mid» 꼴로 적습니다: --retire ${label}`);
    if (!apply) {
      console.log(`■ ${label} — 거둘 묶음(계획만)`);
      continue;
    }
    const setId = await retireBankSet(db!, name, new Date().toISOString());
    console.log(
      `■ ${label} — ${setId ? "거뒀습니다" : "실린 묶음이 없거나 이미 거뒀습니다"}`,
    );
    if (setId) await refresh(setId);
  }
} finally {
  await prisma?.$disconnect();
}
if (!apply)
  console.log("계획만 세웠습니다 — 쓰려면 --apply --owner <사용자 id>.");
if (refused) {
  console.log(`거절된 묶음 ${refused}개 — 위의 ✗ 줄을 보세요.`);
  process.exit(1);
}
