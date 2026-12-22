/**
 * 듣기 문항 은행의 배정표를 채운다 — 학년마다 300칸의 «장소와 상황 · 인물 관계 · 정답이 갈리는 점»(구독 CLI).
 *
 *   npx tsx scripts/listening-practice/variants/bank-plan.ts --grades 중2,중1 [--jobs 6]
 *
 * 칸의 유형 · 기능 · 소재 · 정답 자리는 `lib/bankPlan.ts` 가 정한다. 유형 하나씩 차례로 채우고, 같은 학년에서 이미 쓴 상황을
 * 모두 보여 준다. 닮은 상황(두 글자 조각 겹침)은 두 번까지 다시 받는다. 끊겨도 빈칸부터 이어서 한다. 값은 들지 않는다.
 */
import {
  nearScenarios,
  type BankScenario,
  type BankSlot,
} from "./lib/bankPlan";
import { SCENARIO_SYSTEM, scenarioPrompt } from "./lib/bankPrompt";
import { loadPlan, savePlan } from "./lib/bankStore";
import { CliPool, UsageLimitError, jsonFrom } from "./lib/cliPool";
import { GRADES, argValue, type GradeKo } from "./lib/paths";

const CHUNK = 20;

export function gradesFromArgs(argv = process.argv): GradeKo[] {
  const grades = (argValue("--grades", argv) ?? "")
    .normalize("NFC")
    .split(",")
    .filter(Boolean);
  if (!grades.length || grades.some((g) => !GRADES.includes(g as GradeKo)))
    throw new Error("--grades 중2,중1 처럼 학년을 주세요.");
  return grades as GradeKo[];
}

/** 칸 여럿의 상황 — 빠진 칸 · 닮은 칸은 다시 받는다. 그래도 닮으면 받은 것을 쓴다(문항의 겹침은 따로 잰다). */
export async function askScenarios(
  pool: CliPool,
  slots: BankSlot[],
  used: BankScenario[],
): Promise<BankScenario[]> {
  const done = new Map<string, BankScenario>();
  let avoid: string[] = [];
  for (let attempt = 0; attempt < 4; attempt++) {
    const left = slots.filter((s) => !done.has(s.id));
    if (!left.length) break;
    const known = [...used, ...done.values()];
    let answer: BankScenario[];
    try {
      answer = jsonFrom(
        await pool.claude(
          SCENARIO_SYSTEM,
          scenarioPrompt(
            left,
            known.map((s) => s.situation),
            avoid,
          ),
        ),
      ) as BankScenario[];
    } catch (error) {
      if (error instanceof UsageLimitError) throw error;
      console.warn(
        `  다시 함: ${error instanceof Error ? error.message : error}`,
      );
      continue;
    }
    const ids = new Set(left.map((s) => s.id));
    const fresh = answer.filter(
      (s) => ids.has(s?.id) && s.situation && s.relation && s.pivot,
    );
    const near = new Map(
      nearScenarios(fresh, known).map((n) => [n.id, n] as const),
    );
    avoid = [];
    for (const scenario of fresh) {
      const hit = attempt < 2 ? near.get(scenario.id) : undefined;
      if (hit) avoid.push(`- ${scenario.id}: ${scenario.situation}`);
      else
        done.set(scenario.id, {
          id: scenario.id,
          situation: scenario.situation.trim(),
          relation: scenario.relation.trim(),
          pivot: scenario.pivot.trim(),
        });
    }
  }
  const missing = slots.filter((s) => !done.has(s.id));
  if (missing.length)
    throw new Error(
      `상황을 못 받은 칸: ${missing.map((s) => s.id).join(", ")}`,
    );
  return slots.map((s) => done.get(s.id)!);
}

async function planGrade(pool: CliPool, grade: GradeKo) {
  const { slots, scenarios } = loadPlan(grade);
  const types = [...new Set(slots.map((s) => s.type))];
  for (const type of types) {
    const open = slots.filter((s) => s.type === type && !scenarios.has(s.id));
    for (let i = 0; i < open.length; i += CHUNK) {
      const chunk = open.slice(i, i + CHUNK);
      for (const scenario of await askScenarios(pool, chunk, [
        ...scenarios.values(),
      ]))
        scenarios.set(scenario.id, scenario);
      savePlan(grade, slots, scenarios);
      console.log(
        `[${grade}] ${type} · 상황 ${scenarios.size}/${slots.length}`,
      );
    }
  }
}

async function main() {
  const pool = new CliPool(Number(argValue("--jobs") ?? 6));
  const results = await Promise.allSettled(
    gradesFromArgs().map((grade) => planGrade(pool, grade)),
  );
  const failed = results.filter((r) => r.status === "rejected");
  for (const f of failed) console.error(String(f.reason?.message ?? f.reason));
  if (failed.length)
    process.exit(
      failed.some((f) => f.reason instanceof UsageLimitError) ? 3 : 1,
    );
}

if (process.argv[1]?.endsWith("bank-plan.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
