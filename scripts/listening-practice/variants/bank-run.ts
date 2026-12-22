/**
 * 듣기 문항 은행의 원고를 쓴다 — 쓰기(claude) → 기계 검사 → 정답 없는 풀이(codex) → 고쳐 쓰기. 모두 구독 CLI 라 값이 들지 않는다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-run.ts --grades 중2 --bundles 1 [--levels mid] [--types old] [--only 칸,칸] [--jobs 6]
 *
 * · 문항마다 `listening-bank/_shared/items/{학년}/{칸}.json` 에 지금까지를 적는다 — 끊기면 같은 명령으로 이어서 돈다.
 * · 기계 검사에 걸리면 까닭을 붙여 다시 쓴다. 풀이가 원고의 정답과 다르거나 표시가 서면 고쳐 쓰고 그 문항만 다시 푼다.
 *   두 번 고쳐도 안 되면 그 칸을 새 상황으로 다시 쓴다. 상황을 두 번 바꿔도 안 되면 `stuck` 으로 남긴다(사람이 본다).
 * · 스무 문항이 다 지나면 `listening-bank/{학년}/{묶음}/{난이도}/source.json`(이미 음성이 있으면 `source.next.json`)을 쓴다 — 꼴은 변형 원고와 같다.
 * · 종료 코드 3 = 구독 사용 한도(다른 요금제나 API 로 바꾸지 않는다).
 */
import path from "node:path";
import { z } from "zod";
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import {
  assembleSource,
  bankDraftSchema,
  checkBankItem,
  toSourceItem,
  type OverlapIndexes,
} from "./lib/bankItem";
import {
  BANK_PROMPT_VERSION,
  SOLVER_SCHEMA,
  WRITER_SYSTEM,
  draftText,
  fixPrompt,
  solverPrompt,
  writerPrompt,
} from "./lib/bankPrompt";
import { NEW_TYPES, type BankScenario, type BankSlot } from "./lib/bankPlan";
import {
  gradeRecords,
  loadIndexes,
  loadPlan,
  loadRecord,
  saveRecord,
  mergeScenarios,
  spokenLines,
  writeJson,
  type BankRecord,
} from "./lib/bankStore";
import { CliPool, UsageLimitError, jsonFrom } from "./lib/cliPool";
import {
  BANK_BUNDLES,
  BANK_SHARED_DIR,
  LEVELS,
  argValue,
  levelDir,
  type GradeKo,
  type VariantLevel,
} from "./lib/paths";
import {
  askScenarios,
  assetsFor,
  gradesFromArgs,
  loadPlans,
} from "./bank-plan";

const WRITE_BATCH = 5;
const SOLVE_BATCH = 10;
export const MAX_FIXES = 2;
export const MAX_REPLACED = 2;
/** 한 상황에서 기계 검사에 이만큼 걸리면 상황을 바꾼다. */
export const MAX_MACHINE_TRIES = 5;

/** 이미 음성을 만든 원고는 덮지 않는다 — 새 원고는 옆에 두고, 음성을 다시 열 때 바꾼다. */
export const sourceName = (dir: string) =>
  existsSync(path.join(dir, "audio.mp3")) ? "source.next.json" : "source.json";
type BankNumber = (typeof BANK_BUNDLES)[number];

export interface SolverItem {
  id: string;
  answer: number;
  reason: string;
  alsoRight: string;
  noListening: string;
  awkward: string;
  translation: string;
  level: string;
}

/** 풀이 → 쓰는 이에게 돌려줄 문제. 비면 통과. */
/** 뜻을 물은 표현 — 발문의 “ ” 안. */
export const askedPhrase = (stem: string): string | null =>
  /말한 “([^”]+)”의 의미/.exec(stem)?.[1] ?? null;
const LIGHT =
  /^(?:the|an?|to|of|in|on|for|at|it|its|it's|i|i'm|you|you're|you'll|we|we're|he|she|they|is|are|was|were|be|have|has|had|got|get|my|your|our|this|that|that's|not|don't|should|will|can|now|up|with|and)$/;
/** 꼴만 조금 다른 같은 표현인가(«It was a piece of cake» ~ «That's a piece of cake»). */
export function samePhrase(a: string, b: string): boolean {
  const words = (s: string) =>
    new Set(
      (
        s
          .toLowerCase()
          .replaceAll("’", "'")
          .match(/[a-z']+/g) ?? []
      ).filter((w) => !LIGHT.test(w)),
    );
  const [x, y] = [words(a), words(b)];
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared > 0 && shared / Math.min(x.size, y.size) > 0.6;
}

const solvedSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      answer: z.number().int().min(0).max(5),
      reason: z.string(),
      alsoRight: z.string(),
      noListening: z.string(),
      awkward: z.string(),
      translation: z.string(),
      level: z.string(),
    }),
  ),
});

export function solverFlags(solved: SolverItem, answer: number): string[] {
  const flags: string[] = [];
  if (solved.answer !== answer)
    flags.push(
      `정답을 모르고 푼 사람이 ${solved.answer || "답 없음"}${solved.answer ? "번" : ""}을 골랐습니다(정답 자리는 ${answer}번). 그 근거: ${solved.reason}`,
    );
  const say = (label: string, value: string) => {
    if (value.trim()) flags.push(`${label}: ${value.trim()}`);
  };
  say("다른 보기도 답이 될 수 있습니다", solved.alsoRight);
  say("듣지 않고도 답을 짐작할 수 있습니다", solved.noListening);
  say("영어가 어색합니다", solved.awkward);
  say("해석이 틀렸습니다", solved.translation);
  say("그 학년 · 난이도에 맞지 않습니다", solved.level);
  return flags;
}

/** 풀이 뒤의 자리 옮김 — 순수(시험이 지킨다). */
export function afterSolve(
  record: BankRecord,
  solved: SolverItem & { by?: "codex" | "claude" },
  at: string,
): BankRecord {
  const flags = solverFlags(solved, record.slot.answer);
  const rounds = [
    ...record.rounds,
    {
      at,
      answer: solved.answer,
      right: solved.answer === record.slot.answer,
      reason: solved.reason,
      flags,
      by: solved.by ?? "codex",
    },
  ];
  return flags.length
    ? { ...record, rounds, issues: flags, fixes: record.fixes + 1 }
    : { ...record, rounds, issues: [], state: "passed" };
}
export const needsNewScene = (record: BankRecord) =>
  record.fixes > MAX_FIXES || record.machineTries >= MAX_MACHINE_TRIES;

const chunks = <T>(values: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(values.length / size) }, (_, i) =>
    values.slice(i * size, (i + 1) * size),
  );

/** 같은 부름을 세 번까지. 한도면 바로 멈춘다. */
async function patiently<T>(label: string, run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++)
    try {
      return await run();
    } catch (error) {
      if (error instanceof UsageLimitError || attempt === 3) throw error;
      console.warn(
        `  다시 함 ${label}: ${error instanceof Error ? error.message.slice(0, 200) : error}`,
      );
    }
}

class GradeRun {
  readonly slots: BankSlot[];
  readonly scenarios: Map<string, BankScenario>;
  /** 유형마다 이 학년에서 이미 쓴 문항의 한 줄. */
  readonly written: Record<string, string[]> = {};

  constructor(
    readonly grade: GradeKo,
    readonly pool: CliPool,
    readonly indexes: OverlapIndexes,
  ) {
    const plan = loadPlan(grade);
    this.slots = plan.slots;
    this.scenarios = plan.scenarios;
    for (const record of gradeRecords(grade))
      if (record.state === "passed") this.remember(record);
  }

  /** 이 학년에서 뜻을 물은 표현 — 칸마다 하나. 한 학년에 같은 표현을 두 번 묻지 않는다. */
  private readonly phrases = new Map<string, string>();
  private phraseTaken(id: string, phrase: string): string | null {
    for (const [other, used] of this.phrases)
      if (other !== id && samePhrase(used, phrase)) return used;
    return null;
  }

  private remember(record: BankRecord) {
    const phrase = askedPhrase(record.draft!.item.stemKo);
    if (phrase) this.phrases.set(record.slot.id, phrase);
    (this.written[record.slot.type] ??= []).push(
      `${record.scenario.situation}${phrase ? ` — 물은 표현 «${phrase}»` : ""} — 첫 줄 «${record.draft!.item.lines.find((l) => !l.who.endsWith("_n"))?.en ?? ""}»`,
    );
  }

  private fresh(slot: BankSlot): BankRecord {
    const scenario = this.scenarios.get(slot.id);
    if (!scenario)
      throw new Error(`${slot.id} 의 상황이 없습니다 — bank-plan.ts 를 먼저.`);
    return {
      slot,
      scenario,
      draft: null,
      issues: [],
      state: "open",
      machineTries: 0,
      fixes: 0,
      replaced: 0,
      rounds: [],
      promptVersion: BANK_PROMPT_VERSION,
    };
  }

  /** 쓰기 · 고쳐 쓰기 한 번 — 받은 답을 바로 기계로 잰다. */
  private async write(batch: BankRecord[]): Promise<BankRecord[]> {
    const redo = batch.some((r) => r.draft);
    const assets = assetsFor(batch.map((r) => r.slot));
    const tasks = batch.map((r) => ({
      slot: r.slot,
      scenario: r.scenario,
      asset: assets.get(r.slot.id),
    }));
    const answer = await patiently(batch[0].slot.id, async () => {
      const value = jsonFrom(
        await this.pool.claude(
          WRITER_SYSTEM,
          redo
            ? fixPrompt(
                batch.map((r, i) => ({
                  task: tasks[i],
                  previous: r.draft ? draftText(r.draft) : "(없음)",
                  issues: r.issues,
                })),
                this.written,
              )
            : writerPrompt(tasks, this.written),
        ),
      );
      if (!Array.isArray(value)) throw new Error("답이 배열이 아닙니다.");
      return value as unknown[];
    });
    return batch.map((record) => {
      const raw = answer.find(
        (a) => (a as { id?: string } | null)?.id === record.slot.id,
      );
      let draft = record.draft;
      let issues: string[];
      try {
        // 고쳐 쓰기에서 빠졌으면 앞의 문제를 그대로 들고 다시 간다.
        if (!raw && record.issues.length) return record;
        if (!raw) throw new Error("답에 이 칸이 빠졌습니다.");
        draft = toSourceItem(
          record.slot,
          bankDraftSchema.parse(raw),
          assets.get(record.slot.id),
        );
        issues = checkBankItem(draft, this.indexes);
        const phrase = askedPhrase(draft.item.stemKo);
        const taken = phrase && this.phraseTaken(record.slot.id, phrase);
        if (taken)
          issues.push(
            `이 학년에서 이미 물은 표현입니다(«${taken}») — 같은 상황에 맞는 다른 표현으로 바꾸고 보기도 새로 쓰세요.`,
          );
        if (phrase) this.phrases.set(record.slot.id, phrase);
      } catch (error) {
        issues = [
          `꼴이 맞지 않습니다: ${error instanceof Error ? error.message.replace(/\s+/g, " ").slice(0, 500) : error}`,
        ];
      }
      const next: BankRecord = {
        ...record,
        draft,
        issues,
        machineTries: record.machineTries + (issues.length ? 1 : 0),
        promptVersion: BANK_PROMPT_VERSION,
      };
      if (draft && !issues.length)
        this.indexes.bank.add(record.slot.id, spokenLines(draft));
      saveRecord(next);
      return next;
    });
  }

  private async solve(batch: BankRecord[]): Promise<BankRecord[]> {
    const solved = await patiently(batch[0].slot.id, async () => {
      const { text, by } = await this.pool.judge(
        solverPrompt(batch.map((r) => r.draft!)),
        SOLVER_SCHEMA,
      );
      const { items } = solvedSchema.parse(JSON.parse(text));
      const byId = new Map(items.map((i) => [i.id, { ...i, by }]));
      const missing = batch.filter((r) => !byId.has(r.slot.id));
      if (missing.length)
        throw new Error(`풀이에 빠진 칸 ${missing.map((r) => r.slot.id)}`);
      return byId;
    });
    return batch.map((record) => {
      const next = afterSolve(
        record,
        solved.get(record.slot.id)!,
        new Date().toISOString(),
      );
      if (next.state === "passed") this.remember(next);
      saveRecord(next);
      return next;
    });
  }

  /** 두 번 고쳐도 안 된 칸 — 새 상황으로 처음부터. */
  private async newScene(record: BankRecord): Promise<BankRecord> {
    if (record.replaced >= MAX_REPLACED) {
      const stuck: BankRecord = { ...record, state: "stuck" };
      saveRecord(stuck);
      console.warn(`  막힘 ${record.slot.id}: ${record.issues.join(" | ")}`);
      return stuck;
    }
    const [scenario] = await askScenarios(
      this.pool,
      [record.slot],
      new Map(loadPlans()).set(this.grade, {
        slots: this.slots,
        scenarios: this.scenarios,
      }),
      [`- ${record.slot.id}: ${record.scenario.situation}`],
    );
    this.scenarios.set(scenario.id, scenario);
    mergeScenarios([scenario]);
    const next: BankRecord = {
      ...this.fresh(record.slot),
      replaced: record.replaced + 1,
      rounds: record.rounds,
    };
    saveRecord(next);
    return next;
  }

  /** `wanted` 로 유형을 거르면 그것만 쓴다 — 스무 문항이 다 지난 뒤에야 `source.json` 이 생긴다. */
  async set(
    bundle: number,
    level: VariantLevel,
    wanted: (slot: BankSlot) => boolean,
  ) {
    const started = Date.now();
    const label = `${this.grade} ${bundle} ${level}`;
    const all = this.slots.filter(
      (s) => s.bundle === bundle && s.level === level,
    );
    const slots = all.filter(wanted);
    if (!slots.length) return;
    let records = slots.map((slot) => {
      const kept = loadRecord(slot);
      // 쓰는 사이에 겹침 찾기가 상황을 갈았으면 옛 상황의 원고는 버리고 새로 쓴다.
      const saved =
        kept?.scenario.situation === this.scenarios.get(slot.id)?.situation
          ? kept
          : null;
      // 배정표가 바뀐 칸은 처음부터.
      return saved && JSON.stringify(saved.slot) === JSON.stringify(slot)
        ? saved
        : this.fresh(slot);
    });
    for (;;) {
      const open = records.filter((r) => r.state === "open");
      if (!open.length) break;
      const update = new Map<string, BankRecord>();
      const keep = (list: BankRecord[]) =>
        list.forEach((r) => update.set(r.slot.id, r));
      const replace = open.filter(needsNewScene);
      const rest = open.filter((r) => !needsNewScene(r));
      const write = rest.filter((r) => !r.draft || r.issues.length);
      const solve = rest.filter((r) => r.draft && !r.issues.length);
      await Promise.all([
        ...replace.map(async (r) => keep([await this.newScene(r)])),
        ...chunks(
          write.filter((r) => !r.draft),
          WRITE_BATCH,
        ).map(async (b) => keep(await this.write(b))),
        ...chunks(
          write.filter((r) => r.draft),
          WRITE_BATCH,
        ).map(async (b) => keep(await this.write(b))),
        // 쓰는 중인 문항이 있으면 함께 풀 때까지 미룬다 — 한 번에 묶어 푼다.
        ...(write.length + replace.length > 0 && solve.length < SOLVE_BATCH
          ? []
          : chunks(solve, SOLVE_BATCH).map(async (b) =>
              keep(await this.solve(b)),
            )),
      ]);
      records = records.map((r) => update.get(r.slot.id) ?? r);
    }
    const stuck = records.filter((r) => r.state === "stuck");
    const complete = all
      .map(loadRecord)
      .flatMap((r) => (r?.state === "passed" ? [r.draft!] : []));
    if (complete.length === all.length) {
      const dir = levelDir(
        { grade: this.grade, bank: bundle as BankNumber },
        level,
      );
      writeJson(path.join(dir, sourceName(dir)), assembleSource(complete));
    }
    const first = records.map((r) => r.rounds[0]).filter(Boolean);
    const line = {
      at: new Date().toISOString(),
      set: label,
      seconds: Math.round((Date.now() - started) / 1000),
      firstWrong: first.filter((r) => !r.right).length,
      firstFlagged: first.filter((r) => r.right && r.flags.length).length,
      rewritten: records.filter((r) => r.rounds.length > 1).length,
      replaced: records.filter((r) => r.replaced).length,
      stuck: stuck.map((r) => r.slot.id),
      // 마지막 풀이를 한 쪽 — 쓴 모델과 같은 쪽(claude)이 푼 문항은 나중에 표본을 Codex 로 다시 푼다.
      solvedBy: {
        codex: records.filter(
          (r) => (r.rounds.at(-1)?.by ?? "codex") === "codex",
        ).length,
        claude: records.filter((r) => r.rounds.at(-1)?.by === "claude").length,
      },
    };
    mkdirSync(BANK_SHARED_DIR, { recursive: true });
    appendFileSync(
      path.join(BANK_SHARED_DIR, "runs.jsonl"),
      `${JSON.stringify(line)}\n`,
    );
    console.log(
      `[${label}] ${stuck.length ? "막힌 칸 있음" : "끝"} · ${line.seconds}초 · 첫 풀이 틀림 ${line.firstWrong} · 표시 ${line.firstFlagged} · 다시 푼 것 ${line.rewritten} · 상황 바꿈 ${line.replaced}`,
    );
  }
}

async function main() {
  const pool = new CliPool(Number(argValue("--jobs") ?? 6));
  const pick = <T>(flag: string, all: readonly T[]): T[] => {
    const value = argValue(flag);
    if (value === null) return [...all];
    const wanted = value.split(",");
    const picked = all.filter((v) => wanted.includes(String(v)));
    if (picked.length !== wanted.length)
      throw new Error(`${flag} 의 값을 읽을 수 없습니다: «${value}»`);
    return picked;
  };
  const kind = argValue("--types") ?? "all";
  if (!["all", "old", "new"].includes(kind))
    throw new Error("--types 는 all · old(시험에 있는 유형) · new(없는 유형)");
  const only = argValue("--only")?.normalize("NFC").split(",");
  const wanted = (slot: BankSlot) =>
    only
      ? only.includes(slot.id)
      : kind === "all" ||
        NEW_TYPES[slot.grade].includes(slot.type) === (kind === "new");
  const bundles = pick("--bundles", BANK_BUNDLES);
  const levels = pick("--levels", LEVELS);
  const indexes = loadIndexes();
  const runs = gradesFromArgs().map(
    (grade) => new GradeRun(grade, pool, indexes),
  );
  // 묶음은 차례로 — 뒤 묶음은 앞 묶음의 «이미 쓴 문항»을 본다. 다만 앞 묶음의 몇 문항을 고치느라 자리가 놀면 다음을 시작한다.
  const failed: PromiseRejectedResult[] = [];
  const started: Promise<void>[] = [];
  for (const bundle of bundles) {
    let settled = false;
    started.push(
      Promise.allSettled(
        runs.flatMap((run) =>
          levels.map((level) => run.set(bundle, level, wanted)),
        ),
      ).then((sets) => {
        failed.push(...sets.filter((s) => s.status === "rejected"));
        settled = true;
      }),
    );
    for (let quiet = 0; !settled && quiet < 3;) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      quiet = pool.busy < pool.limit ? quiet + 1 : 0;
    }
    if (failed.length) break;
  }
  await Promise.all(started);
  console.log(pool.summary());
  for (const f of failed) console.error(String(f.reason?.message ?? f.reason));
  if (failed.length)
    process.exit(
      failed.some((f) => f.reason instanceof UsageLimitError) ? 3 : 1,
    );
}

if (process.argv[1]?.endsWith("bank-run.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
