/**
 * 승인 넣기와 문항 수정이 겹칠 때의 잠금을 실제 PostgreSQL 에서 본다. PGlite 는 연결이 하나라 볼 수 없다.
 * **버려도 되는 로컬 DB 에서만** 돈다. 주소가 127.0.0.1 이 아니거나 문항이 이미 있으면 멈춘다.
 *   LOCAL_PG_URL=postgresql://postgres@127.0.0.1:55439/postgres npx tsx --conditions=react-server scripts/qa/engine-approval/concurrency.ts
 *
 * 먼저 그 DB 에 `prisma migrate deploy` 로 저장소의 마이그레이션을 모두 올리고
 * `supabase/migrations/20261018063016_question_group_identity.sql` 을 올린다.
 */
import { Prisma, PrismaClient } from "@prisma/client";
import { approve, plan, type Host, type Wanted } from "./rows";

const url = process.env.LOCAL_PG_URL ?? "";
if (!url || new URL(url).hostname !== "127.0.0.1")
  throw new Error("LOCAL_PG_URL 은 127.0.0.1 이어야 한다");
const connect = () =>
  new PrismaClient({ log: [], datasources: { db: { url } } });
const TOTAL = 2_000;
const SHA = "a".repeat(64);
const codeOf = (e: unknown) =>
  /\b(40P01|55P03)\b/.exec(String((e as Error).message))?.[1] ??
  (e as Error).message.split("\n").at(-1)!.slice(0, 120);

async function main() {
  const [a, b] = [connect(), connect()];
  try {
    if (await a.problem.count()) throw new Error("빈 DB 가 아니다");
    await a.$executeRawUnsafe(`INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
      SELECT gen_random_uuid(), '공통수학1', '단원', '차시 ' || i, i, 'J2' || (1000 + i) FROM generate_series(1, 20) i`);
    await a.$executeRawUnsafe(`INSERT INTO problem (id, unit_id, source, difficulty, problem_type, question_type,
        content, answer, solution, family_key, external_id, actual_format, actual_format_version,
        actual_format_digest, updated_at)
      SELECT gen_random_uuid(), u.id, 'manual', '기본', '활용', '단답형', '본문 ' || i, '1', '풀이',
        'high:lock-' || i / 5, 'L' || lpad(i::text, 6, '0'), 'short_answer', 'v1', repeat('a', 64), now()
      FROM generate_series(1, ${TOTAL}) i JOIN unit u ON u.section = '차시 ' || (i % 20 + 1)`);
    await a.$executeRawUnsafe(
      "INSERT INTO problem_metadata (problem_id, provenance, details) SELECT id, 'engine', '{}' FROM problem",
    );
    const all = await a.$queryRaw<
      (Omit<Wanted, "manifestSha" | "rowDigest" | "faults"> & { id: string })[]
    >(Prisma.sql`SELECT id::text, external_id AS "externalId", family_key AS "familyKey", unit_id::text AS "unitId",
      difficulty::text AS difficulty, question_type AS "questionType" FROM problem ORDER BY external_id`);
    const wanted: Wanted[] = all.map(({ id: _, ...r }) => ({
      ...r,
      manifestSha: SHA,
      rowDigest: SHA,
      faults: (r) => (r.answer === "1" ? [] : ["정답"]),
    }));
    const host = a as unknown as Host;
    const approvals = () => a.problemEngineApproval.count();
    const id = all[0]!.id;
    const short = (tx: Prisma.TransactionClient) =>
      tx.$queryRaw`SELECT set_config('lock_timeout', '500ms', true)`;

    // 1. 승인을 넣는 거래가 열려 있을 때
    await a.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO problem_engine_approval (problem_id, manifest_sha, row_digest, external_id, family_key, unit_id, difficulty, question_type)
        SELECT id, ${SHA}, ${SHA}, external_id, family_key, unit_id, difficulty::text, question_type
        FROM problem WHERE id = ${id}::uuid`;
      const refer = await b
        .$transaction(async (other) => {
          await short(other);
          // 시험지에 이 문항을 담을 때 외래 키 확인이 잡는 잠금
          await other.$queryRaw`SELECT 1 FROM problem WHERE id = ${id}::uuid FOR KEY SHARE`;
          return "기다리지 않음";
        })
        .catch(codeOf);
      const edit = await b
        .$transaction(async (other) => {
          await short(other);
          await other.$executeRaw`UPDATE problem SET answer = '2' WHERE id = ${id}::uuid`;
          return "기다리지 않음";
        })
        .catch(codeOf);
      console.log(JSON.stringify({ step: "승인 중", refer, edit }));
    });
    await b.$executeRaw`UPDATE problem SET answer = '2' WHERE id = ${id}::uuid`;
    console.log(
      JSON.stringify({
        step: "승인 뒤 정답 수정",
        approvals: await approvals(),
      }),
    );

    // 2. 정답을 고치는 거래가 열려 있을 때 채우면, 기다렸다가 바뀐 문항을 보고 멈춘다
    const { ready } = await plan(host, wanted.slice(1, 101));
    let release = () => {};
    const opened = new Promise<void>((go) => {
      release = go;
    });
    let locked = () => {};
    const holding = new Promise<void>((go) => {
      locked = go;
    });
    const editing = b.$transaction(
      async (tx) => {
        await tx.$executeRaw`UPDATE problem SET answer = '2' WHERE id = ${all[50]!.id}::uuid`;
        locked();
        await opened;
      },
      { timeout: 20_000 },
    );
    await holding;
    const filling = approve(host, ready).catch(codeOf);
    await new Promise((go) => setTimeout(go, 500));
    release();
    await editing;
    console.log(
      JSON.stringify({
        step: "수정 중 채우기",
        result: await filling,
        approvals: await approvals(),
      }),
    );

    // 3. 채우는 동안 여러 연결이 한 행씩 고친다
    const errors: string[] = [];
    let edits = 0;
    let running = true;
    const editors = Array.from({ length: 4 }, async (_, k) => {
      const c = connect();
      while (running) {
        const target = all[200 + Math.floor(Math.random() * (TOTAL - 200))]!.id;
        // 승인을 거두는 수정이다. 트리거가 비운 형식 칸과 메타데이터를 같은 거래에서 채워 다시 승인될 수 있게 한다.
        await c
          .$transaction([
            c.$executeRaw`UPDATE problem SET problem_type = ${`활용 ${k} ${edits}`} WHERE id = ${target}::uuid`,
            c.$executeRaw`UPDATE problem SET actual_format = 'short_answer', actual_format_version = 'v1',
              actual_format_digest = ${SHA} WHERE id = ${target}::uuid`,
            c.$executeRaw`INSERT INTO problem_metadata (problem_id, provenance, details)
              VALUES (${target}::uuid, 'engine', '{}') ON CONFLICT DO NOTHING`,
          ])
          .catch((e) => errors.push(codeOf(e)));
        edits++;
      }
      await c.$disconnect();
    });
    let rounds = 0;
    let inserted = 0;
    for (const end = Date.now() + 15_000; Date.now() < end; rounds++) {
      const now = await plan(host, wanted.slice(200));
      inserted += await approve(host, now.ready).catch((e) => {
        errors.push(codeOf(e));
        return 0;
      });
    }
    running = false;
    await Promise.all(editors);
    console.log(
      JSON.stringify({
        step: "15초 동안 채우기와 수정 겹치기",
        rounds,
        inserted,
        edits,
        left: await approvals(),
        errors: Object.fromEntries(
          [...new Set(errors)].map((e) => [
            e,
            errors.filter((x) => x === e).length,
          ]),
        ),
      }),
    );
  } finally {
    await a.$disconnect();
    await b.$disconnect();
  }
}
main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
