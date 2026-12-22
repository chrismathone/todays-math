/**
 * 쓴 모델과 같은 쪽(Claude)이 푼 문항의 표본을 Codex 로 한 번 더 푼다(구독, 값 0) — 묶음마다 두 문항.
 * 견준 결과는 `_shared/recheck.jsonl` 에 한 줄씩. 원고는 고치지 않는다. 이미 견준 문항은 건너뛴다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-recheck.ts --grades 중1,중2 [--per-set 2] [--jobs 6]
 */
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { gradesFromArgs } from "./bank-plan";
import { SOLVER_SCHEMA, solverPrompt } from "./lib/bankPrompt";
import { gradeRecords, type BankRecord } from "./lib/bankStore";
import { seeded } from "./lib/bankPlan";
import { CliPool } from "./lib/cliPool";
import { BANK_SHARED_DIR, argValue } from "./lib/paths";
import { solverFlags, type SolverItem } from "./bank-run";

const LOG = path.join(BANK_SHARED_DIR, "recheck.jsonl");

/** 마지막 풀이가 Claude 인 문항에서 묶음마다 `perSet` 개(늘 같은 것). */
export function recheckSample(records: BankRecord[], perSet: number) {
  const sets = new Map<string, BankRecord[]>();
  for (const r of records)
    if (r.state === "passed" && r.rounds.at(-1)?.by === "claude") {
      const set = `${r.slot.grade} ${r.slot.bundle} ${r.slot.level}`;
      sets.set(set, [...(sets.get(set) ?? []), r]);
    }
  return [...sets].flatMap(([set, own]) => {
    const random = seeded(
      [...set].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 2 ** 31,
    );
    return own
      .map((r) => ({ r, key: random() }))
      .sort((a, b) => a.key - b.key)
      .slice(0, perSet)
      .map(({ r }) => r);
  });
}

async function main() {
  const seen = new Set(
    (existsSync(LOG) ? readFileSync(LOG, "utf8").trim().split("\n") : [])
      .filter(Boolean)
      .map((l) => (JSON.parse(l) as { id: string }).id),
  );
  const sample = recheckSample(
    gradesFromArgs().flatMap(gradeRecords),
    Number(argValue("--per-set") ?? 2),
  ).filter((r) => !seen.has(r.slot.id));
  const pool = new CliPool(Number(argValue("--jobs") ?? 6));
  // 한 번에 묻는 것은 같은 학년 · 난이도끼리(기준이 같다) 여덟까지.
  const groups = new Map<string, BankRecord[]>();
  for (const r of sample) {
    const key = `${r.slot.grade} ${r.slot.level}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const batches = [...groups.values()].flatMap((g) =>
    Array.from({ length: Math.ceil(g.length / 8) }, (_, i) =>
      g.slice(i * 8, i * 8 + 8),
    ),
  );
  let wrong = 0;
  let flagged = 0;
  await Promise.all(
    batches.map(async (batch) => {
      const { items } = JSON.parse(
        await pool.codex(
          solverPrompt(batch.map((r) => r.draft!)),
          SOLVER_SCHEMA,
        ),
      ) as { items: SolverItem[] };
      for (const r of batch) {
        const solved = items.find((i) => i.id === r.slot.id);
        if (!solved) continue;
        const flags = solverFlags(solved, r.slot.answer);
        const right = solved.answer === r.slot.answer;
        if (!right) wrong++;
        if (flags.length) flagged++;
        appendFileSync(
          LOG,
          `${JSON.stringify({ at: new Date().toISOString(), id: r.slot.id, right, flags })}\n`,
        );
        if (flags.length) console.log(`${r.slot.id}: ${flags.join(" | ")}`);
      }
    }),
  );
  console.log(
    `다시 푼 문항 ${sample.length} · 답이 다름 ${wrong} · 표시 ${flagged}`,
  );
}

if (process.argv[1]?.endsWith("bank-recheck.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
