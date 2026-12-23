/**
 * 상황표에서 «같은 문제»인 줄을 다른 모델(codex)이 찾고, 찾은 줄을 새 문제로 갈아 끼운다 — 원고를 쓰기 전에(구독, 값 0).
 *
 *   npx tsx scripts/listening-practice/variants/bank-dedupe.ts [--types location] [--rounds 2] [--jobs 6]   # 찾고 갈아 끼우기
 *   npx tsx scripts/listening-practice/variants/bank-dedupe.ts --count                                      # 같은 정답 · 그림 수 세기
 *
 *   npx tsx scripts/listening-practice/variants/bank-dedupe.ts --replace 칸,칸                                # 읽어 보고 고른 칸을 새 문제로
 *
 * · 견주는 것: 같은 유형의 은행 줄 전부(학년 · 난이도를 가리지 않는다)와 변형 72세트의 같은 유형. 변형의 줄은 원고의 근거 글로 짓는다.
 * · 이미 본 줄은 다시 새 줄로 넣지 않는다(`_shared/dedupe/{유형}.json` 에 줄의 글을 적어 둔다 — 줄이 바뀌면 다시 본다).
 * · 짝 가운데 원고를 아직 안 쓴 쪽을 간다. 둘 다 썼으면 뒤의 것을 가는데, 원고는 지우지 않고 `replaced/` 로 옮긴다.
 */
import { existsSync, mkdirSync, renameSync } from "node:fs";
import path from "node:path";
import {
  BANK_TYPES,
  type BankScenario,
  type BankSlot,
  type ListeningQuestionType,
} from "./lib/bankPlan";
import { DEDUPE_SCHEMA, dedupePrompt, tableLine } from "./lib/bankPrompt";
import {
  loadAssets,
  loadRecord,
  readJson,
  recordFile,
  mergeScenarios,
  writeJson,
  voiceLines,
} from "./lib/bankStore";
import { pictureCount } from "./lib/bankAssets";
import { CliPool, UsageLimitError } from "./lib/cliPool";
import {
  BANK_SHARED_DIR,
  GRADES,
  LEVELS,
  argValue,
  levelDir,
  parseRoundRef,
  type GradeKo,
} from "./lib/paths";
import { variantSourceSchema } from "./lib/source";
import {
  askScenarios,
  loadPlans,
  typeScenarios,
  type Plans,
} from "./bank-plan";

const FRESH = 45;
interface Pair {
  a: string;
  b: string;
  why: string;
}
type Line = { id: string; line: string };

/** 변형 72세트의 한 줄 — 이름은 «v중2 2025-1 mid 3». */
export function variantLines(): Map<ListeningQuestionType, Line[]> {
  const lines = new Map<ListeningQuestionType, Line[]>();
  for (const grade of GRADES)
    for (const round of ["2025-1", "2025-2", "2026-1", "2026-2"])
      for (const level of LEVELS) {
        const raw = readJson(
          path.join(
            levelDir(parseRoundRef(grade, round), level),
            "source.json",
          ),
        );
        if (!raw) continue;
        for (const item of variantSourceSchema.parse(raw).items) {
          const list = lines.get(item.type) ?? [];
          list.push({
            id: `v${grade} ${round} ${level} ${item.number}`,
            line: `${item.stemKo.replace(/^(?:대화를|다음을) 듣고, /, "").slice(0, 50)} | ${item.evidence.replace(/\s+/g, " ").slice(0, 160)}`,
          });
          lines.set(item.type, list);
        }
      }
  return lines;
}

/** 갈 줄 — 짝마다 하나. 변형과 겹치면 은행 쪽, 둘 다 은행이면 덜 나아간 쪽(0 상황만 · 1 원고 · 2 음성까지 · 같으면 뒤의 것). */
export function linesToReplace(
  pairs: Pair[],
  known: Set<string>,
  progress: (id: string) => number,
  order: (id: string) => number,
): Map<string, Pair> {
  const out = new Map<string, Pair>();
  for (const pair of pairs) {
    const own = [pair.a, pair.b].filter((id) => known.has(id));
    if (!own.length || pair.a === pair.b) continue;
    if (own.some((id) => out.has(id))) continue;
    const [pick] = own.sort(
      (x, y) => progress(x) - progress(y) || order(y) - order(x),
    );
    out.set(pick, pair);
  }
  return out;
}

/** 칸들의 상황을 새 문제로 갈고 저장한다. 쓴 원고가 있으면 지우지 않고 `replaced/` 로 옮긴다. */
async function replaceLines(
  pool: CliPool,
  plans: Plans,
  targets: BankSlot[],
  avoid: string[],
) {
  const byId = new Map(targets.map((s) => [s.id, s]));
  for (let i = 0; i < targets.length; i += 30) {
    const chunk = targets.slice(i, i + 30);
    const made = await askScenarios(pool, chunk, plans, avoid);
    mergeScenarios(made);
    for (const s of made) {
      plans.get(s.id.split("-")[0] as GradeKo)!.scenarios.set(s.id, s);
      const file = recordFile(byId.get(s.id)!);
      if (existsSync(file)) {
        const kept = path.join(BANK_SHARED_DIR, "replaced");
        mkdirSync(kept, { recursive: true });
        renameSync(
          file,
          path.join(kept, `${path.basename(file, ".json")}-${Date.now()}.json`),
        );
      }
    }
  }
}

const seenFileOf = (type: ListeningQuestionType) =>
  path.join(BANK_SHARED_DIR, "dedupe", `${type}.json`);

/** 겹침 찾기를 지난 상황인가 — 그 뒤에 줄이 바뀌었으면 아니다. 음성은 이것이 참인 묶음만 산다. */
export function dedupedCheck(): (slot: BankSlot) => boolean {
  const plans = loadPlans();
  const seen = new Map(
    BANK_TYPES.map((type) => [
      type,
      readJson<{ seen: Record<string, string> }>(seenFileOf(type))?.seen ?? {},
    ]),
  );
  return (slot) => {
    const now = plans.get(slot.grade)!.scenarios.get(slot.id);
    // 원고가 옛 상황으로 쓰였으면(쓰는 사이에 줄이 갈림) 지난 것이 아니다 — `bank-run` 이 다시 쓴다.
    const record = loadRecord(slot);
    if (now && record && record.scenario.situation !== now.situation)
      return false;
    return !!now && seen.get(slot.type)?.[slot.id] === tableLine(now);
  };
}

async function dedupeType(
  pool: CliPool,
  plans: Plans,
  type: ListeningQuestionType,
  variants: Line[],
  rounds: number,
) {
  const seenFile = seenFileOf(type);
  const saved = readJson<{ seen: Record<string, string>; pairs: Pair[] }>(
    seenFile,
  ) ?? { seen: {}, pairs: [] };
  const slots = new Map(
    [...plans.values()].flatMap((p) => p.slots.map((s) => [s.id, s] as const)),
  );
  const order = [...slots.keys()];
  const voiced = new Set(voiceLines().map((l) => l.set));
  for (let round = 1; round <= rounds; round++) {
    const rows = typeScenarios(plans, type);
    const line = (s: BankScenario): Line => ({ id: s.id, line: tableLine(s) });
    const fresh = rows.filter((s) => saved.seen[s.id] !== tableLine(s));
    if (!fresh.length) break;
    const found: Pair[] = [];
    const parts = Array.from(
      { length: Math.ceil(fresh.length / FRESH) },
      (_, i) => fresh.slice(i * FRESH, (i + 1) * FRESH),
    );
    await Promise.all(
      parts.map(async (part) => {
        const own = new Set(part.map((s) => s.id));
        const answer = JSON.parse(
          (
            await pool.judge(
              dedupePrompt(part.map(line), [
                ...rows.filter((s) => !own.has(s.id)).map(line),
                ...variants,
              ]),
              DEDUPE_SCHEMA,
            )
          ).text,
        ) as { pairs: Pair[] };
        found.push(...answer.pairs);
      }),
    );
    for (const s of fresh) saved.seen[s.id] = tableLine(s);
    const written = (id: string) => {
      const slot = slots.get(id)!;
      if (!existsSync(recordFile(slot))) return 0;
      return voiced.has(`${slot.grade} ${slot.bundle} ${slot.level}`) ? 2 : 1;
    };
    const replace = linesToReplace(
      found,
      new Set(rows.map((s) => s.id)),
      written,
      (id) => order.indexOf(id),
    );
    saved.pairs.push(...found);
    writeJson(seenFile, saved);
    console.log(
      `[${type}] ${round}회 · 새 줄 ${fresh.length} · 겹친 짝 ${found.length} · 갈 줄 ${replace.size}`,
    );
    if (!replace.size) break;
    const targets = [...replace.keys()].map((id) => slots.get(id)!);
    const avoid = [...replace].map(([id, pair]) => {
      const now = plans.get(id.split("-")[0] as GradeKo)!.scenarios.get(id)!;
      return `- ${id}: ${now.situation} (겹친 까닭: ${pair.why})`;
    });
    await replaceLines(pool, plans, targets, avoid);
  }
}

async function main() {
  const plans = loadPlans();
  if (process.argv.includes("--count")) {
    const slots = [...plans.values()].flatMap((p) => p.slots);
    const scenarios = new Map(
      [...plans.values()].flatMap((p) => [...p.scenarios]),
    );
    for (const type of BANK_TYPES) {
      const keys = new Map<string, number>();
      for (const slot of slots) {
        const key = scenarios.get(slot.id)?.key.replace(/\s/g, "");
        if (slot.type === type && key) keys.set(key, (keys.get(key) ?? 0) + 1);
      }
      const top = [...keys].sort((a, b) => b[1] - a[1]);
      console.log(
        `${type}: 줄 ${top.reduce((n, [, c]) => n + c, 0)} · 서로 다른 정답 ${top.length} · 많은 것 ${top
          .slice(0, 4)
          .map(([k, c]) => `${k} ${c}`)
          .join(", ")}`,
      );
    }
    console.log(`그림 장수 ${JSON.stringify(pictureCount(loadAssets()))}`);
    const written = slots.filter((s) => loadRecord(s)?.state === "passed");
    console.log(`원고를 마친 칸 ${written.length}/${slots.length}`);
    return;
  }
  const pool = new CliPool(Number(argValue("--jobs") ?? 6));
  const manual = argValue("--replace")?.split(",");
  if (manual) {
    // 사람이 읽고 «같은 문제»라 본 칸 — 까닭은 적지 않는다(기출과 닮은 것이면 기출의 내용이 쓰는 이에게 가지 않게).
    const targets = [...plans.values()]
      .flatMap((p) => p.slots)
      .filter((s) => manual.includes(s.id));
    if (targets.length !== manual.length)
      throw new Error("모르는 칸이 있습니다.");
    for (const type of BANK_TYPES) {
      const own = targets.filter((s) => s.type === type);
      if (!own.length) continue;
      const avoid = own.flatMap((s) => {
        const now = plans.get(s.grade)!.scenarios.get(s.id);
        return now ? [`- ${s.id}: ${now.situation}`] : [];
      });
      await replaceLines(pool, plans, own, avoid);
    }
    console.log(`갈아 끼운 칸 ${targets.length}`);
    return;
  }
  const variants = variantLines();
  const only = argValue("--types")?.split(",");
  const results = await Promise.allSettled(
    BANK_TYPES.filter((t) => !only || only.includes(t)).map((type) =>
      dedupeType(
        pool,
        plans,
        type,
        variants.get(type) ?? [],
        Number(argValue("--rounds") ?? 3),
      ),
    ),
  );
  console.log(pool.summary());
  const failed = results.filter((r) => r.status === "rejected");
  for (const f of failed) console.error(String(f.reason?.message ?? f.reason));
  if (failed.length)
    process.exit(
      failed.some((f) => f.reason instanceof UsageLimitError) ? 3 : 1,
    );
}

if (process.argv[1]?.endsWith("bank-dedupe.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
