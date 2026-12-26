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

      // Use only the socket-verified, disposable cluster. No copies of live
      // questions. Each dummy below represents one existing family in the
      // three-lesson screen. The new methods use the real generator throughout.
      const { composeUnifiedBankProblems } =
        await import("@/lib/unifiedBankSelection");
      const { chooseReasoningSet } =
        await import("@/components/exam-practice/reasoningSelection");
      const { familyIdOf } = await import("@/lib/generator/familyKey");
      const labels = [
        "제곱근의 뜻과 성질",
        "무리수와 실수",
        "근호를 포함한 식의 계산",
      ];
      const wanted = [34, 33, 33],
        baseline = [18, 14, 18];
      const scopes = await db.unit.findMany({
        where: {
          grade: "중3",
          chapter: "1. 실수와 그 계산",
          section: { in: labels },
        },
        select: { id: true, section: true },
      });
      assert.equal(scopes.length, 3);
      const allocations = labels.map((name, i) => ({
        unitId: scopes.find((s) => s.section === name)!.id,
        count: wanted[i],
      }));
      const target = {
        allocations,
        distinctFamilies: true,
        difficulty: { 연산: 0 },
        identity: "question",
        recent: false,
      };
      const fixtures = allocations.flatMap(({ unitId }, i) =>
        Array.from({ length: baseline[i] }, (_, j) => ({
          unitId,
          familyKey: `qa-fixture-${i}-${j}`,
          source: "manual" as const,
          difficulty: "응용" as const,
          problemType: "개념",
          questionType: "단답형",
          content: `시험용 표본 ${i}번 범위의 ${j + 1}번째 수를 쓰시오.`,
          answer: String(j + 1),
          reviewStatus: "approved" as const,
          pool: "shared" as const,
          directUseAllowed: true,
        })),
      );
      // exam-wiring: 테스트 — 경합 재현을 위해 만든 단답형 표본이다.
      await db.problem.createMany({ data: fixtures });
      const trial = REASONING_STUDY_FAMILIES.filter(
        (f) =>
          f.course === "중3" && f.unitSections.some((s) => labels.includes(s)),
      );
      assert.ok(trial.length >= 51);
      const made = new Set<string>();
      const batches: number[] = [];
      while (made.size < trial.length) {
        const count = Math.min(30, trial.length - made.size);
        const chosen = chooseReasoningSet(
          trial,
          count,
          [],
          batches.length,
          made,
        );
        assert.equal(chosen.size, count);
        const recipe = {
          course: "중3" as const,
          familyIds: [...chosen],
          count,
          format: "서술형" as const,
          seed: 8431 + batches.length,
          maxPerFamily: 1,
        };
        const output = await generateExamStudy(recipe, {
          families: trial,
          profiles: [],
        });
        assert.equal(output.questions.length, count);
        const replay = await generateExamStudy(output.recipe, {
          families: trial,
          profiles: [],
        });
        const adoption = prepareReasoningAdoption(
          reasoningAdoptionRequestSchema.parse({
            recipe: output.recipe,
            itemIds: output.questions.map((q) => q.id),
            expectedDigest: output.digest,
          }),
          replay,
        );
        const added = await storeReasoningAdoption(names[0], adoption);
        assert.deepEqual(added, { created: count, existing: 0 });
        for (const q of output.questions) {
          assert.equal(made.has(q.familyId), false);
          made.add(q.familyId);
        }
        batches.push(count);
      }
      const unitWhere = { unitId: { in: scopes.map((s) => s.id) } };
      const pending = await db.problem.count({
        where: { ...unitWhere, reviewStatus: "pending" },
      });
      assert.equal(pending, trial.length);
      const before = await composeUnifiedBankProblems(target);
      assert.deepEqual(
        before.allocations.map((a) => a.actual),
        baseline,
      );
      // Mock the terminal state of teacher review strictly in this test DB.
      const reviewed = await db.problem.updateMany({
        where: { ...unitWhere, reviewStatus: "pending" },
        data: { reviewStatus: "approved" },
      });
      assert.equal(reviewed.count, trial.length);
      const after = await composeUnifiedBankProblems(target);
      assert.equal(after.status, "complete");
      assert.deepEqual(
        after.allocations.map((a) => a.actual),
        wanted,
      );
      assert.equal(after.problems.length, 100);
      const selected = await db.problem.findMany({
        where: { id: { in: after.problems.map((q) => q.id) } },
        select: {
          id: true,
          familyKey: true,
          unitId: true,
          reviewStatus: true,
          difficulty: true,
        },
      });
      assert.equal(new Set(selected.map(familyIdOf)).size, 100);
      assert.ok(
        selected.every(
          (s) => s.difficulty !== "연산" && s.reviewStatus === "approved",
        ),
      );
      const countNew = selected.filter((s) =>
        s.familyKey?.startsWith("reasoning:"),
      ).length;
      assert.ok(countNew >= 50);
      // Deliberately remove more families than the spare capacity. Even a
      // shortfall must not silently admit another variant or another unit.
      const excludeIds = (
        await db.problem.findMany({
          where: { unitId: allocations[1].unitId },
          select: { id: true },
        })
      )
        .slice(32)
        .map((p) => p.id);
      const limited = await composeUnifiedBankProblems({
        ...target,
        excludeIds,
      });
      assert.deepEqual(
        limited.allocations.map((a) => a.actual),
        [34, 32, 33],
      );
      assert.equal(limited.problems.length, 99);
      console.log({
        batches,
        pending,
        beforeReview: before.problems.length,
        afterReview: after.problems.length,
        fromEngine: countNew,
        afterExclusion: limited.problems.length,
      });
      const build = process.argv
        .find((a) => a.startsWith("--built-app="))
        ?.slice("--built-app=".length);
      if (build) {
        const { hash } = await import("bcryptjs");
        const { testBuiltPractice } = await import("./check-reasoning-build");
        const password = "Practice!9" + randomUUID();
        await db.user.update({
          where: { id: names[0] },
          data: { passwordHash: await hash(password, 10) },
        });
        await testBuiltPractice(
          build,
          url,
          names[0] + "@example.test",
          password,
        );
      }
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
