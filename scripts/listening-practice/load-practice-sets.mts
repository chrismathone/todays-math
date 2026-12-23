/**
 * 듣기평가 연습 세트 싣기(D-166) — 폴더 하나(회차 · 판)를 계약으로 거르고, 음원 → 기존 듣기 음원 자산(비공개 Storage) ·
 * 그림 → 비공개 그림 표 · 세트(자리표를 실제 자산 ID 로 바꾼 것) → 세트 판 표에 넣는다. 속은 `src/lib/english/listening/practice/setImport.ts`.
 *
 * 🔴 리드 · 사람만 실행한다. 기본은 **계획만**(무엇을 · 몇 개 · 크기 · 판이 바뀌는지) — 아무것도 쓰지 않고 DB 도 읽지 않는다.
 *    `--against-db` 면 DB 를 읽기만 해서 «판: 새 세트 / 그대로 / 판 n → n+1» 을 적는다.
 *    `--apply --owner <사용자 id>` 일 때만 쓴다(표 초안 `prisma/drafts/listening-practice-set-tables.sql` 을 적용한 **뒤에**).
 * 🔴 원본(전국 영어듣기능력평가)은 서버 스위치 `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 일 때만 싣는다 — 꺼져 있으면 계획부터 거절.
 * 🔴 사람 확인을 마친 회차만 싣는다 — `set.json` 만 읽고, `set.pending.json` 뿐인 폴더는 «확인 대기 N건»으로 거절(넘기는 손잡이 없음).
 *    review.json 이 없거나 확인 목록이 배열이 아니면 거절(원본 · 변형 모두 — 닫힌 쪽으로).
 * 🔴 변형 음원이 원본 음원(`listening-originals`)과 같으면 거절 — 원본 폴더가 변형 폴더 옆에 없으면 `--originals <폴더>`.
 * 🔴 문항 id 가 다른 세트와 겹치면 거절(`ITEM_ID_COLLISION`) — 같은 실행의 앞 폴더와는 늘, DB 의 실린 판(옛 판까지)과는 DB 를 읽을 때.
 * 같은 폴더를 두 번 돌려도 하나다(내용 지문이 같으면 쓰지 않음 · 음원 자산 ID 가 정해져 있어 끊긴 뒤 다시 돌려도 다시 올리지 않음).
 * 계획 줄에는 글(대본 · 발문 · 보기)을 찍지 않는다. 키 값을 찍지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/listening-practice/load-practice-sets.mts \
 *     --set /Users/bagsoseon/todays-math-data/listening-variants/중2/2026-2/low [--set …] \
 *     [--audio <mp3>] [--originals <listening-originals 폴더>] [--against-db] [--apply --owner <사용자 id>]
 */
import { PrismaClient } from "@prisma/client";

// tsx 는 .ts 를 cjs 로 옮겨 이름 내보내기가 default 아래에 있을 수 있다(align-round.mts 와 같은 처리).
async function load<T>(module: Promise<T>): Promise<T> {
  const loaded = (await module) as T & { default?: T };
  return loaded.default && typeof loaded.default === "object"
    ? { ...loaded.default, ...loaded }
    : loaded;
}
const { listeningNationalImportEnabled } = await load(
  import("@/lib/english/listening/nationalImport"),
);
const { createListeningStorageApi, readListeningStorageConfig } = await load(
  import("@/lib/english/listening/media/storageApi"),
);
const {
  applyPracticeImportPlan,
  describePracticeImportPlan,
  planPracticeSetFolder,
  checkPracticeItemIdCollisions,
} = await load(import("@/lib/english/listening/practice/setImport"));
const { practiceSqlOf, prismaPracticeAudioStore } = await load(
  import("@/lib/english/listening/practice/setImport.server"),
);
const { readPracticeSetState } = await load(
  import("@/lib/english/listening/practice/setStore"),
);
const { refreshEnglishItems } = await load(
  import("@/lib/english/items/sources"),
);

const BOOLEAN = new Set(["apply", "against-db", "help"]);
const VALUED = new Set(["set", "audio", "owner", "originals"]);
function parse(argv: readonly string[]) {
  const flags = new Set<string>();
  const values: Record<string, string[]> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i]!;
    const name = raw.replace(/^--/, "");
    if (!raw.startsWith("--") || (!BOOLEAN.has(name) && !VALUED.has(name)))
      throw new Error(`모르는 인자입니다: ${raw}`);
    if (BOOLEAN.has(name)) flags.add(name);
    else {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--"))
        throw new Error(`--${name} 에 값이 없습니다.`);
      (values[name] ??= []).push(value);
      i += 1;
    }
  }
  return { flags, values };
}

const { flags, values } = parse(process.argv.slice(2));
const folders = values.set ?? [];
if (flags.has("help") || !folders.length) {
  console.log(
    "쓰는 법: --set <세트 폴더> [--set …] [--audio <mp3>] [--originals <폴더>] [--against-db] [--apply --owner <사용자 id>]",
  );
  process.exit(folders.length ? 0 : 1);
}
if ((values.audio?.length ?? 0) > 1 || (values.audio && folders.length > 1))
  throw new Error("--audio 는 폴더 하나와만 씁니다.");
const apply = flags.has("apply");
// 사용자 id 는 소문자 한 꼴로(2차 2S2 — 운반 세트 ID 가 이 글자에서 정해진다. 싣기 속도 한 번 더 소문자로 만든다)
const owner = values.owner?.[0]?.toLowerCase();
if (apply) {
  if (process.env.VITEST || process.env.CI)
    throw new Error("시험 · CI 에서는 싣지 않습니다.");
  if (!owner || !/^[0-9a-f-]{36}$/i.test(owner))
    throw new Error(
      "--apply 에는 --owner <들이는 사용자 id> 가 있어야 합니다.",
    );
}
const nationalImport = listeningNationalImportEnabled(process.env);
console.log(
  `원본 스위치 ENGLISH_LISTENING_NATIONAL_IMPORT: ${nationalImport ? "켜짐" : "꺼짐 — 원본은 거절"}`,
);

const needsDb = apply || flags.has("against-db");
const prisma = needsDb ? new PrismaClient() : null;
const database = prisma ? practiceSqlOf(prisma) : null;
let audioStore: ReturnType<typeof prismaPracticeAudioStore> | null = null;
if (apply) {
  const config = readListeningStorageConfig();
  if (!config)
    throw new Error(
      "비공개 듣기 Storage 설정이 없습니다(기존 듣기 음원과 같은 환경 변수).",
    );
  audioStore = prismaPracticeAudioStore(
    prisma!,
    createListeningStorageApi(config),
  );
}

let refused = 0;
/** 같은 실행에서 앞서 계획한 폴더의 문항 id → 세트 id(거절된 폴더도 — 고쳐 실을 때 어차피 겹친다) */
const planned = new Map<string, string>();
try {
  for (const folder of folders) {
    const plan = await planPracticeSetFolder({
      folder,
      audioPath: values.audio?.[0],
      nationalImport,
      originalsRoot: values.originals?.[0],
    });
    // 문항 id 가 다른 세트와 겹치면 거절(연습 서버 6차 S22) — 같은 실행의 앞 폴더 · DB 를 읽을 때는 실린 판(옛 판까지)
    await checkPracticeItemIdCollisions(plan, { planned, db: database });
    const state =
      database && plan.set
        ? await readPracticeSetState(database, plan.set.setId)
        : undefined;
    for (const line of describePracticeImportPlan(plan, state))
      console.log(line);
    if (plan.refusals.length) {
      refused += 1;
      continue;
    }
    if (!apply) continue;
    const result = await applyPracticeImportPlan(
      plan,
      { ownerId: owner! },
      { db: database!, audio: audioStore! },
    );
    console.log(
      `  → ${result.outcome === "unchanged" ? "그대로" : result.outcome === "created" ? "새 세트" : "새 판"} · 판 ${result.version} · 음원 ${result.audio}${result.assetId ? `(${result.assetId})` : ""} · 그림 새로 ${result.images.inserted} · 있던 것 ${result.images.existing}`,
    );
    // 문항 목록(`english_item`)에도 맞춘다 — 못 맞춰도 실은 세트는 그대로고, `scripts/english-items/backfill.ts` 가 메운다
    try {
      const items = await refreshEnglishItems(
        database!,
        { store: "practice_set", setId: plan.set!.setId },
        { write: true },
      );
      console.log(
        items.state === "ready"
          ? `  → 문항 목록 새로 ${items.added} · 바뀜 ${items.changed} · 그대로 ${items.same} · 거둠 ${items.removed}`
          : `  ! 문항 목록에 넣지 못했습니다 — ${items.state === "skipped" ? items.reason : "세트가 없습니다."}`,
      );
    } catch (error) {
      console.log(
        `  ! 문항 목록에 넣지 못했습니다 — ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
} finally {
  await prisma?.$disconnect();
}
if (!apply)
  console.log("계획만 세웠습니다 — 쓰려면 --apply --owner <사용자 id>.");
if (refused) {
  console.log(`거절된 폴더 ${refused}개 — 위의 ✗ 줄을 보세요.`);
  process.exit(1);
}
