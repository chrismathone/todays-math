/**
 * NODE_OPTIONS=--conditions=react-server node_modules/.bin/tsx scripts/qa/check-reasoning-bank-race.ts
 * No external database argument. Make a private temporary PostgreSQL cluster
 * listening on a Unix socket only. Stop our own instance before cleanup.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

async function main() {
  const base = realpathSync(mkdtempSync("/tmp/math-bank-"));
  const data = join(base, "cluster");
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: "test",
    PATH: process.env.PATH,
    LC_ALL: "C",
    PGCONNECT_TIMEOUT: "4",
    PGOPTIONS: "-c client_min_messages=warning",
  };
  const call = (program: string, args: string[]) =>
    execFileSync(program, args, {
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  const query = (...args: string[]) =>
    call("psql", [
      "-X",
      "-q",
      "-w",
      "-v",
      "ON_ERROR_STOP=1",
      "-h",
      base,
      "-p",
      "5432",
      "-U",
      "qa_local",
      "-d",
      "postgres",
      ...args,
    ]);
  let started = false;
  try {
    call("initdb", [
      "-D",
      data,
      "-U",
      "qa_local",
      "-A",
      "trust",
      "--encoding=UTF8",
      "--no-locale",
      "--no-sync",
    ]);
    call("pg_ctl", [
      "-D",
      data,
      "-o",
      `-h '' -k ${base} -p 5432 -F`,
      "-l",
      join(base, "run.log"),
      "-w",
      "start",
    ]);
    started = true;
    assert.equal(
      query(
        "-Atc",
        "SELECT current_setting('data_directory') WHERE inet_server_addr() IS NULL",
      ).trim(),
      data,
    );
    const chain = readdirSync("prisma/migrations", { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    query(
      "-c",
      "CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;",
      ...chain.flatMap((d) => [
        "-c",
        "BEGIN",
        "-f",
        join("prisma/migrations", d, "migration.sql"),
        "-c",
        "COMMIT",
      ]),
      "-c",
      "BEGIN",
      "-f",
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "-c",
      "COMMIT",
    );
    const url = `postgresql://qa_local@localhost:5432/postgres?host=${encodeURIComponent(base)}&connection_limit=12&pool_timeout=15`;
    process.env.DATABASE_URL = process.env.DIRECT_URL = url;
    process.env.STUDIO_ENGINE_URL = "";
    process.env.VERCEL = "";
    const { db } = await import("@/lib/db");
    try {
      const [instance] = await db.$queryRaw<
        { path: string }[]
      >`SELECT current_setting('data_directory') AS path WHERE inet_server_addr() IS NULL`;
      assert.equal(instance?.path, data, "전용 소켓을 확인하지 못했습니다.");
      const { CURRICULUM_UNITS } = await import("../../prisma/seed-data/units");
      const { buildUnitCodePrefixes } = await import("@/lib/problemCode");
      const { REASONING_STUDY_FAMILIES } =
        await import("@/lib/examStudy/families/reasoning");
      const { generateExamStudy } = await import("@/lib/examStudy/generate");
      const { storeReasoningAdoption, ReasoningAdoptionConflict } =
        await import("@/lib/examStudy/adoptReasoningStore");
      const { prepareReasoningAdoption } =
        await import("@/lib/examStudy/adoptReasoning");
      const { reasoningAdoptionRequestSchema } =
        await import("@/contracts/reasoningAdoption.contract");
      const names = Array.from({ length: 6 }, () => randomUUID());
      for (const id of names)
        await db.$executeRaw`INSERT INTO "user"(id,email,name,approval_status,updated_at) VALUES (${id}::uuid,${id + "@example.test"},'작성자','approved',now())`;
      const lessons = buildUnitCodePrefixes(CURRICULUM_UNITS);
      await db.$executeRaw`INSERT INTO unit(id,grade,chapter,section,order_index,problem_code_prefix)
       SELECT gen_random_uuid(),grade,chapter,section,"orderIndex",prefix FROM jsonb_to_recordset(${JSON.stringify(lessons)}::jsonb) AS u(grade text, chapter text,section text,"orderIndex" int,prefix text)`;
      const eligible = REASONING_STUDY_FAMILIES.filter(
        (f) => f.course === "초5" && f.representation === "text",
      );
      const unitIds = new Set<string>();
      const distinct = eligible
        .filter((f) => {
          const name = f.unitSections[0];
          if (unitIds.has(name)) return false;
          unitIds.add(name);
          return true;
        })
        .slice(0, 4);
      assert.equal(distinct.length, 4);
      const current = await generateExamStudy(
        {
          course: "초5",
          familyIds: distinct.map((f) => f.id),
          count: 4,
          seed: 9,
          format: "서술형",
          maxPerFamily: 1,
        },
        { families: eligible, profiles: [] },
      );
      const parsed = reasoningAdoptionRequestSchema.parse({
        recipe: current.recipe,
        expectedDigest: current.digest,
        itemIds: current.questions.map((q) => q.id),
      });
      const rows = prepareReasoningAdoption(parsed, current);
      assert.equal(rows.length, 4);
      const shared = rows.slice(0, 3);
      // Hold the lesson locks until pg_stat_activity observes separate backend
      // processes actually contending. Reverse caller order on alternate clients.
      let releases!: () => void, ready!: () => void;
      const unlocked = new Promise<void>((r) => {
        releases = r;
      });
      const taken = new Promise<void>((r) => {
        ready = r;
      });
      const blocker = db.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT id FROM public.unit ORDER BY id FOR UPDATE`;
          ready();
          await unlocked;
        },
        { timeout: 15000 },
      );
      await Promise.race([taken, blocker]);
      const jobs = names.map((id, i) =>
        storeReasoningAdoption(id, i % 2 ? [...shared].reverse() : shared),
      );
      const final = Promise.allSettled(jobs);
      let waiting = 0;
      try {
        const end = Date.now() + 6000;
        while (Date.now() < end && waiting < jobs.length) {
          const [stat] = await db.$queryRaw<
            { n: number }[]
          >`SELECT COUNT(DISTINCT pid)::int AS n FROM pg_stat_activity
             WHERE wait_event_type='Lock' AND query LIKE '%ORDER BY id FOR NO KEY UPDATE%'`;
          waiting = Math.max(waiting, stat.n);
        }
      } finally {
        releases();
      }
      await blocker;
      const results = await final;
      assert.equal(waiting, jobs.length);
      const counts = results.map((q) => {
        if (q.status === "rejected") throw q.reason;
        return q.value;
      });
      assert.equal(counts.filter((v) => v.created === shared.length).length, 1);
      assert.equal(
        counts.filter((v) => v.existing === shared.length).length,
        jobs.length - 1,
      );
      const [saved] = await db.$queryRaw<
        { n: number; groups: number }[]
      >`SELECT count(*)::int AS n,count(distinct external_id)::int AS groups FROM problem WHERE review_status='pending'`;
      assert.deepEqual(saved, { n: 3, groups: 3 });
      await db.$executeRaw`UPDATE problem SET review_status='approved' WHERE external_id=${shared[1].externalId}`;
      assert.deepEqual(await storeReasoningAdoption(names[0], shared), {
        created: 0,
        existing: 3,
      });
      await db.$executeRaw`UPDATE problem SET solution='교사 수정본' WHERE external_id=${shared[0].externalId}`;
      await assert.rejects(
        storeReasoningAdoption(names[0], [rows[3], shared[0]]),
        ReasoningAdoptionConflict,
      );
      const [remaining] = await db.$queryRaw<
        { n: number; edited: number; approved: number }[]
      >`SELECT count(*)::int AS n,
       count(*) FILTER(WHERE solution='교사 수정본')::int AS edited,
       count(*) FILTER(WHERE review_status='approved')::int AS approved FROM problem`;
      assert.deepEqual(remaining, { n: 3, edited: 1, approved: 1 });
      console.log({
        migrations: chain.length + 1,
        waiting,
        counts,
        saved,
        afterConflict: remaining,
      });
    } finally {
      await db.$disconnect();
    }
  } finally {
    if (started) call("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
    rmSync(base, { recursive: true, force: true });
  }
}
void main();
