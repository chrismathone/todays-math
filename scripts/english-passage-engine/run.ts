/**
 * 지문 엔진을 돌린다 — 글감 → 쓰기 → 기계 검사(도표는 그려 본다) → 답을 안 보고 풀기(다른 모델) · 답을 보고 검수 · 해설만 보기 → 고쳐 쓰기.
 * 모두 구독 CLI 라 값이 들지 않는다. 한도에 닿으면 멈추고 다른 길로 가지 않는다(종료 코드 3).
 *
 *   npx tsx scripts/english-passage-engine/run.ts --grade 고1 --batch 1 [--writer claude|codex] [--jobs 4] [--only 고1-1-07,…] [--notes 파일]
 *
 * · 글마다 `reading-bank/{학년}/{묶음}/{칸}.json` 에 지금까지를 적는다 — 끊기면 같은 명령으로 이어서 돈다.
 * · 사람이 읽고 남긴 말은 `--notes` 로 준다 — {"고1-1-37": ["문항 5: 조건이 길다. …"]}. 그 글만 다시 열어 고치고 다시 검수한다.
 * · 세 번 고쳐도 안 되면 `stuck` 으로 남긴다(사람이 본다). `--retry` 를 붙이면 막힌 글을 다시 연다.
 * · 검사를 고쳤으면 `--recheck` — 이미 지난 글도 지금의 검사로 보고 걸린 것만 다시 연다.
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  carriedIssues,
  checkUnit,
  newWritingIssues,
  fromJudge,
  tidyDraft,
  drawIssues,
  GRAM,
  GUESS_ISSUE,
  guessedBefore,
  guessedIn,
  overGuessed,
  onlyGuess,
  withoutWeakGuess,
  type WeakPicks,
  type CheckContext,
} from "../../src/lib/english/passage-engine/check";
import {
  answerOf,
  mergeDraft,
  openMatches,
  originalsOf,
  unitDraftSchema,
  unitPatchSchema,
  type UnitDraft,
} from "../../src/lib/english/passage-engine/item";
import {
  planBatch,
  type UnitSlot,
} from "../../src/lib/english/passage-engine/plan";
import {
  BLIND_SCHEMA,
  blindPrompt,
  EXPLAIN_SCHEMA,
  explainIssues,
  explainPrompt,
  fixPrompt,
  PASSAGE_PROMPT_VERSION,
  REVIEW_KINDS,
  REVIEW_SCHEMA,
  reviewPrompt,
  scenarioPrompt,
  scenarioSystem,
  SOLVER_SCHEMA,
  solverPrompt,
  writerPrompt,
  writerSystem,
  type Scenario,
} from "../../src/lib/english/passage-engine/prompt";
import {
  guessable,
  isOpen,
  PASSAGE_GRADES,
  typeSpec,
  type PassageGrade,
} from "../../src/lib/english/passage-engine/types";
import { renderFigureSpec } from "../../src/lib/figure/renderFigureSpec";
import {
  CliPool,
  jsonFrom,
  UsageLimitError,
} from "../listening-practice/variants/lib/cliPool";

export const READING_BANK_ROOT =
  "/Users/bagsoseon/todays-math-data/reading-bank";
const JUDGE_BATCH = 4;
const MAX_FIXES = 3;
const MAX_MACHINE_TRIES = 6;
/**
 * «짐작» 지적은 재서 정한다 — 약한 풀이자가 글 없이 여덟 번 찍어 반을 넘게 맞힌 문항만 되돌린다. 풀이 검사의 지적 29건 가운데 11건은
 * 약한 풀이자가 반을 넘기지 못했다. 같은 풀이자가 평가원 문항(최근 여섯 번, 84문항)은 글 없이 51% 맞혔다(2026-12-25).
 */
const WEAK_TURNS = 8;
const CODEX_WRITER = "gpt-6.2-sol";
const CODEX_SOLVER = "gpt-6.1-sol";

export type Writer = "claude" | "codex";
export const writerOption = (value: string | null): Writer => {
  if (value === null || value === "claude" || value === "codex")
    return value ?? "claude";
  throw new Error("--writer 는 claude 또는 codex 입니다.");
};

export class PassageModels {
  readonly writerModel: string;
  readonly solverModel: string;

  constructor(
    private readonly pool: Pick<CliPool, "codex" | "claude" | "judge">,
    readonly writer: Writer,
  ) {
    this.writerModel = writer === "codex" ? CODEX_WRITER : "opus";
    this.solverModel = writer === "codex" ? CODEX_SOLVER : CODEX_WRITER;
  }

  async topics(system: string, prompt: string) {
    if (this.writer === "claude")
      return jsonFrom(await this.pool.claude(system, prompt));
    const schema = z.toJSONSchema(z.strictObject({ items: scenarioSchema }));
    const text = await this.pool.codex(
      [system, prompt, "배열은 맨 바깥 객체의 items에 담으세요."].join("\n\n"),
      schema,
      { model: this.writerModel },
    );
    return JSON.parse(text).items;
  }

  async write(system: string, prompt: string, patch: boolean, chart: boolean) {
    if (this.writer === "claude")
      return jsonFrom(await this.pool.claude(system, prompt));
    // Codex CLI의 엄격한 출력 형식에는 선택 칸과 임의의 키를 담을 수 없다.
    const schema = unitDraftSchema.extend({
      chart: chart ? z.string() : z.null(),
    });
    const text = await this.pool.codex(
      [
        system,
        prompt,
        ...(patch
          ? [
              "고치는 자리는 지적받은 곳뿐입니다. 다만 제출 형식은 앞의 부분 수정 형식보다 이 지시를 우선해, 안 바뀐 칸도 그대로 복사한 원고 전체를 냅니다.",
            ]
          : []),
        ...(chart ? ["chart 객체만 JSON 문자열로 바꾸어 냅니다."] : []),
      ].join("\n\n"),
      z.toJSONSchema(schema),
      { model: this.writerModel },
    );
    const value = JSON.parse(text);
    if (chart && typeof value.chart === "string")
      value.chart = JSON.parse(value.chart);
    return value;
  }

  /** judge는 한도에 닿으면 같은 opus로 넘어갈 수 있어 풀이에는 대체 경로를 두지 않는다. */
  solve(prompt: string) {
    return this.pool.codex(prompt, SOLVER_SCHEMA, { model: this.solverModel });
  }

  /** 코덱스로 쓰는 동안 검수와 해설도 같은 구독 풀을 쓴다. 풀이와 답이 보이는 검수는 별개 호출이다. */
  async review(prompt: string) {
    if (this.writer === "codex")
      return JSON.parse(
        await this.pool.codex(prompt, REVIEW_SCHEMA, {
          model: this.solverModel,
        }),
      );
    return jsonFrom(
      await this.pool.claude(
        "당신은 시험 문항을 검수하는 사람입니다. 글만 읽고 판단하고, 요청받은 꼴의 JSON 하나만 답합니다.",
        `${prompt}\n\n답은 아래 JSON 스키마를 따르는 JSON 하나만(설명 · 울타리 없이):\n${JSON.stringify(REVIEW_SCHEMA)}`,
      ),
    );
  }

  async explain(prompt: string) {
    if (this.writer === "codex")
      return this.pool.codex(prompt, EXPLAIN_SCHEMA, {
        model: this.solverModel,
      });
    return (await this.pool.judge(prompt, EXPLAIN_SCHEMA)).text;
  }

  async guess(prompt: string) {
    if (this.writer === "codex")
      return JSON.parse(
        await this.pool.codex(prompt, BLIND_SCHEMA, {
          model: "gpt-6-luna",
          effort: "low",
        }),
      );
    return jsonFrom(
      await this.pool.claude(
        "보기만 보고 답을 찍는 학생입니다. 요청받은 꼴의 JSON 하나만 답합니다.",
        `${prompt}\n\n답은 아래 JSON 스키마를 따르는 JSON 하나만(설명 · 울타리 없이):\n${JSON.stringify(BLIND_SCHEMA)}`,
        "haiku",
      ),
    );
  }
}

export interface Round {
  at: string;
  /** `person` — 사람이 읽고 남긴 말 */
  by: "codex" | "claude" | "person";
  writerModel?: string;
  solverModel?: string;
  /** 첫 풀이가 맞았는가 — 문항마다 */
  right: { q: number; answer: number; written: string[]; ok: boolean }[];
  issues: string[];
  /** 글을 가리고 찍어 맞힌 수 — «짐작» 지적을 받은 문항만 잰다 */
  weak?: WeakPicks[];
  /** 되돌린 원고 — 고친 것이 정말 나아졌는지 나중에 견준다 */
  returned?: UnitDraft;
}
export interface UnitRecord {
  writerModel?: string;
  slot: UnitSlot;
  scenario: Scenario;
  draft: UnitDraft | null;
  issues: string[];
  state: "open" | "passed" | "stuck";
  machineTries: number;
  fixes: number;
  rounds: Round[];
  promptVersion: string;
}

const writeJson = (file: string, value: unknown) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, `${JSON.stringify(value, null, 1)}\n`);
  renameSync(`${file}.tmp`, file);
};
const readJson = <T>(file: string): T | null =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null;
const dirOf = (grade: PassageGrade, batch: number, root = READING_BANK_ROOT) =>
  path.join(root, grade, String(batch));
const fileOf = ({ grade, batch, id }: UnitSlot, root: string) =>
  path.join(dirOf(grade, batch, root), `${id}.json`);
/** 묶음 폴더 전부 — 이름이 번호인 것만 */
const batchDirs = (root: string) =>
  PASSAGE_GRADES.map((grade) => path.join(root, grade))
    .filter((dir) => existsSync(dir))
    .flatMap((dir) =>
      readdirSync(dir)
        .filter((name) => /^\d+$/.test(name))
        .map((name) => path.join(dir, name)),
    );
/**
 * 정해 둔 글감 전부 — 아직 짓지 않은 칸의 것도 든다. 지은 글의 글감만 피하게 했더니 띄엄띄엄 지은 고1 묶음끼리 같은 글감을 잡았다
 * (회전 교차로 · 띄어쓰기 · 마을마다 다른 정오 — 스물여섯 짝, 2026-12-25).
 */
export const plannedScenarios = (root = READING_BANK_ROOT): Scenario[] =>
  batchDirs(root).flatMap(
    (dir) => readJson<Scenario[]>(path.join(dir, "scenarios.json")) ?? [],
  );
/** 이름 칸이 생기기 전에 지은 글은 배정표의 이름을 받는다 — 없으면 고치는 요청문을 만들다 멈춘다(고1-1-35). */
export const named = (slot: UnitSlot, planned: UnitSlot): UnitSlot =>
  slot.names ? slot : { ...slot, names: planned.names };
/** 은행에 있는 모든 글 — 겹침을 보는 데 쓴다. 다른 세션이 쓰는 중인 임시 파일(`.json.tmp`)은 보지 않는다. */
export function allRecords(root = READING_BANK_ROOT): UnitRecord[] {
  return batchDirs(root).flatMap((dir) => {
    const grade = path.basename(path.dirname(dir)).normalize("NFC");
    return readdirSync(dir)
      .filter((name) => {
        const plain = name.normalize("NFC");
        return plain.startsWith(`${grade}-`) && plain.endsWith(".json");
      })
      .map((name) => readJson<UnitRecord>(path.join(dir, name))!);
  });
}
const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
/**
 * 한 번에 하나만 — 학년마다 세션을 따로 돌리면(12-25) 같은 때에 짠 글감이 서로를 못 봐 겹친다. 잠근 프로세스가 죽었으면 치우고 잇는다.
 */
export async function oneAtATime<T>(
  file: string,
  run: () => Promise<T>,
  wait = 5000,
): Promise<T> {
  for (;;)
    try {
      writeFileSync(file, String(process.pid), { flag: "wx" });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const holder = existsSync(file) ? Number(readFileSync(file, "utf8")) : 0;
      if (holder && !alive(holder)) rmSync(file, { force: true });
      else await new Promise((resolve) => setTimeout(resolve, wait));
    }
  try {
    return await run();
  } finally {
    rmSync(file, { force: true });
  }
}

const examIndex = () => {
  const file = path.join(READING_BANK_ROOT, "_shared/exam-grams.json");
  const saved = readJson<{ n: number; hashes: string[] }>(file);
  if (!saved || saved.n !== GRAM)
    throw new Error(`기출 겹침 표가 없습니다: ${file}`);
  const hashes = new Set(saved.hashes);
  return (words: string[]) =>
    hashes.has(
      createHash("sha256").update(words.join(" ")).digest("hex").slice(0, 12),
    );
};

const scenarioSchema = z.array(
  z.object({
    id: z.string(),
    situation: z.string().min(5),
    point: z.string().min(5),
    arc: z.string().min(5),
  }),
);
const solvedSchema = z.object({
  items: z.array(
    z.object({
      unit: z.string(),
      q: z.number(),
      answer: z.number(),
      written: z.array(z.string()),
      reason: z.string(),
      alsoRight: z.string(),
      withoutText: z.string(),
      awkward: z.string(),
    }),
  ),
});
const explainedSchema = z.object({
  items: z.array(
    z.object({
      unit: z.string(),
      q: z.number(),
      says: z.number(),
      whyWrong: z.boolean(),
      factWrong: z.boolean(),
      note: z.string(),
    }),
  ),
});
const pickedSchema = z.object({
  items: z.array(z.object({ q: z.number(), answer: z.number() })),
});
const reviewedSchema = z.object({
  items: z.array(
    z.object({
      unit: z.string(),
      q: z.number(),
      kind: z.enum(
        Object.keys(REVIEW_KINDS) as [
          keyof typeof REVIEW_KINDS,
          ...(keyof typeof REVIEW_KINDS)[],
        ],
      ),
      problem: z.string(),
      fix: z.string(),
    }),
  ),
});

async function patiently<T>(label: string, run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++)
    try {
      return await run();
    } catch (error) {
      if (error instanceof UsageLimitError || attempt === 3) throw error;
      console.warn(
        `  다시 함 ${label}: ${error instanceof Error ? error.message.slice(0, 160) : error}`,
      );
    }
}
const BAD_SHAPE = "꼴이 맞지 않습니다";

export class BatchRun {
  private readonly inExam = examIndex();
  readonly models: PassageModels;
  readonly records = new Map<string, UnitRecord>();
  constructor(
    readonly grade: PassageGrade,
    readonly batch: number,
    readonly pool: CliPool,
    writer: Writer = "claude",
    private readonly output = READING_BANK_ROOT,
  ) {
    this.models = new PassageModels(pool, writer);
  }

  private save(record: UnitRecord) {
    this.records.set(record.slot.id, record);
    writeJson(fileOf(record.slot, this.output), record);
  }

  /** 글감 — 한 묶음을 한 번에 짠다. 서로를 봐야 겹치지 않는다. */
  async scenarios(slots: UnitSlot[]): Promise<Map<string, Scenario>> {
    const file = path.join(
      dirOf(this.grade, this.batch, this.output),
      "scenarios.json",
    );
    const saved = new Map(
      (readJson<Scenario[]>(file) ?? []).map((s) => [s.id, s]),
    );
    const open = slots.filter(({ id }) => !saved.has(id));
    if (!open.length) return saved;
    const lock = path.join(this.output, "_shared/scenarios.lock");
    mkdirSync(path.dirname(lock), { recursive: true });
    return oneAtATime(lock, () => this.makeScenarios(file, saved, open));
  }
  private async makeScenarios(
    file: string,
    saved: Map<string, Scenario>,
    open: UnitSlot[],
  ) {
    const used = [
      ...plannedScenarios().filter(({ id }) => !saved.has(id)),
      ...(this.output === READING_BANK_ROOT
        ? []
        : plannedScenarios(this.output).filter(({ id }) => !saved.has(id))),
      ...saved.values(),
    ];
    const made = await patiently("글감", async () => {
      const list = scenarioSchema.parse(
        await this.models.topics(
          scenarioSystem(open[0].grade),
          scenarioPrompt(open, used),
        ),
      );
      const lack = open.filter(({ id }) => !list.some((s) => s.id === id));
      if (lack.length)
        throw new Error(`글감이 빠진 칸: ${lack.map(({ id }) => id).join()}`);
      return list;
    });
    for (const { id, situation, point, arc } of made)
      saved.set(id, { id, situation, point, arc });
    writeJson(file, [...saved.values()]);
    return saved;
  }

  private context(own: string): CheckContext {
    const mine = [...this.records.values()];
    const others = [
      ...allRecords().filter(({ slot }) => !this.records.has(slot.id)),
      ...(this.output === READING_BANK_ROOT
        ? []
        : allRecords(this.output).filter(
            ({ slot }) => !this.records.has(slot.id),
          )),
      ...mine,
    ].flatMap(({ slot, draft }) =>
      draft && slot.id !== own
        ? [[slot.id, originalsOf(draft).join("\n")] as const]
        : [],
    );
    return { inExam: this.inExam, others };
  }

  private async machineIssues(slot: UnitSlot, draft: UnitDraft) {
    return [
      ...checkUnit(slot, draft, this.context(slot.id)),
      ...(await drawIssues(draft, renderFigureSpec)),
    ];
  }

  /**
   * 기계가 돌려보낸 글을 지금의 검사로 다시 본다 — 검사를 고친 뒤 이어서 돌리면 옛 지적을 들고 고치지 않게. `everyone`(`--recheck`)
   * 이면 검수를 다 지난 글도 보고, 새 검사에 걸리면 다시 연다.
   */
  private async recheck(
    saved: UnitRecord,
    everyone: boolean,
  ): Promise<UnitRecord> {
    const tidied = saved.draft && tidyDraft(saved.slot, saved.draft);
    const record = { ...saved, draft: tidied };
    if (JSON.stringify(tidied) !== JSON.stringify(saved.draft))
      this.save(record);
    const { slot, draft, issues, rounds, state } = record;
    if (everyone && state === "passed" && draft) {
      const now = await this.machineIssues(slot, draft);
      if (!now.length) return record;
      console.log(`${slot.id} 다시 봄 — ${now.join(" | ").slice(0, 300)}`);
      return {
        ...record,
        issues: now,
        machineTries: 0,
        fixes: 0,
        state: "open",
      };
    }
    if (
      state === "passed" ||
      !draft ||
      !issues.length ||
      fromJudge(issues, rounds.at(-1)?.issues ?? []) ||
      issues.some((issue) => issue.startsWith(BAD_SHAPE))
    )
      return record;
    const now = await this.machineIssues(slot, draft);
    return JSON.stringify(now) === JSON.stringify(issues)
      ? record
      : { ...record, issues: now, machineTries: 0, state: "open" };
  }

  private async write(record: UnitRecord): Promise<UnitRecord> {
    const { slot, scenario, draft } = record;
    const prompt =
      draft || record.issues.length
        ? fixPrompt(
            slot,
            scenario,
            draft ? JSON.stringify(draft) : "(읽을 수 없는 답)",
            record.issues,
          )
        : writerPrompt(slot, scenario);
    const answer = await patiently(slot.id, async () =>
      this.models.write(
        writerSystem(slot.grade),
        prompt,
        !!draft,
        slot.textType === "chart",
      ),
    );
    const patch = draft ? unitPatchSchema.safeParse(answer) : null;
    const read = !draft
      ? unitDraftSchema.safeParse(answer)
      : patch!.success
        ? { success: true as const, data: mergeDraft(draft, patch!.data) }
        : { success: false as const, error: patch!.error };
    const parsed = read.success
      ? { ...read, data: tidyDraft(slot, read.data) }
      : read;
    const next = parsed.success ? parsed.data : draft;
    const issues = parsed.success
      ? [
          ...(await this.machineIssues(slot, parsed.data)),
          ...newWritingIssues(slot, parsed.data),
        ]
      : [
          ...record.issues,
          `${BAD_SHAPE}: ${parsed.error.issues
            .slice(0, 6)
            .map((i) => `${i.path.join(".")} ${i.message}`)
            .join(" / ")}`,
        ];
    const machineTries = record.machineTries + (issues.length ? 1 : 0);
    const done: UnitRecord = {
      ...record,
      draft: next,
      writerModel: parsed.success
        ? this.models.writerModel
        : record.writerModel,
      issues,
      machineTries,
      state: machineTries >= MAX_MACHINE_TRIES ? "stuck" : "open",
      promptVersion: PASSAGE_PROMPT_VERSION,
    };
    this.save(done);
    return done;
  }

  /** 약한 풀이자가 글 없이 찍어 맞힌 수 */
  private async weakPicks(
    slot: UnitSlot,
    draft: UnitDraft,
    asked: number[],
  ): Promise<WeakPicks[]> {
    const only = {
      ...slot,
      questions: slot.questions.filter(({ q }) => asked.includes(q)),
    };
    const turns = await Promise.all(
      Array.from({ length: WEAK_TURNS }, () =>
        patiently("짐작 재기", async () => {
          const { items } = pickedSchema.parse(
            await this.models.guess(blindPrompt([{ slot: only, draft }])),
          );
          if (!asked.every((q) => items.some((i) => i.q === q)))
            throw new Error("찍지 않은 문항이 있습니다");
          return items;
        }),
      ),
    );
    return asked.map((q) => ({
      q,
      hits: turns.filter(
        (items) =>
          items.find((i) => i.q === q)!.answer === answerOf(slot, draft, q),
      ).length,
      of: WEAK_TURNS,
    }));
  }

  /** 답을 안 보고 풀기 · 답을 보고 검수하기 · 해설만 보기 — 서로 모르게 따로 부른다. */
  private async judge(batch: UnitRecord[]): Promise<void> {
    const units = batch.map(({ slot, draft }) => ({ slot, draft: draft! }));
    const complete = (label: string, items: { unit: string; q: number }[]) => {
      for (const { slot } of units)
        for (const { q } of slot.questions)
          if (!items.some((i) => i.unit === slot.id && i.q === q))
            throw new Error(`${label}에 빠진 문항 ${slot.id} ${q}`);
    };
    const [solved, reviewed, explained] = await Promise.all([
      patiently("풀이", async () => {
        const text = await this.models.solve(solverPrompt(units));
        const { items } = solvedSchema.parse(JSON.parse(text));
        complete("풀이", items);
        return { items, by: "codex" as const };
      }),
      patiently("검수", async () =>
        reviewedSchema.parse(await this.models.review(reviewPrompt(units))),
      ),
      patiently("해설", async () => {
        const text = await this.models.explain(explainPrompt(units));
        const { items } = explainedSchema.parse(JSON.parse(text));
        complete("해설", items);
        return items;
      }),
    ]);
    for (const record of batch) {
      const { slot } = record;
      const draft = record.draft!;
      const issues: string[] = [];
      const right: Round["right"] = [];
      for (const { q, type } of slot.questions) {
        const item = solved.items.find((i) => i.unit === slot.id && i.q === q)!;
        const written = draft.questions.find((one) => one.q === q)!;
        const answer = answerOf(slot, draft, q);
        const name = `문항 ${q}(${typeSpec(type).ko})`;
        const ok = isOpen(type)
          ? openMatches(written, item.written)
          : item.answer === answer;
        right.push({ q, answer: item.answer, written: item.written, ok });
        if (!ok)
          issues.push(
            isOpen(type)
              ? `${name}: 답을 모르고 푼 사람은 «${item.written.join(" / ")}» 라고 썼습니다. 조건을 지킨 맞는 답이면 accepted 에 더하고, 맞지 않으면 조건을 또렷이 하세요. 그 근거: ${item.reason}`
              : `${name}: 답을 모르고 푼 사람이 ${item.answer || "답 없음"}${item.answer ? "번" : ""}을 골랐습니다(정답은 ${answer}번). 그 근거: ${item.reason}`,
          );
        const say = (label: string, value: string) => {
          if (value.trim()) issues.push(`${name}: ${label} — ${value.trim()}`);
        };
        say("다른 보기도 답이 될 수 있습니다", item.alsoRight);
        if (guessable(type)) say(GUESS_ISSUE, item.withoutText);
        say("영어가 어색합니다", item.awkward);
        const read = explained.find((i) => i.unit === slot.id && i.q === q)!;
        for (const issue of explainIssues(answer, read))
          issues.push(`${name}: ${issue}`);
      }
      for (const item of reviewed.items)
        if (item.unit === slot.id)
          issues.push(
            `${item.q ? `문항 ${item.q}` : "글"}: [${REVIEW_KINDS[item.kind]}] ${item.problem} → ${item.fix}`,
          );
      const flagged = guessedIn(issues);
      const guessed = [
        ...new Set([...flagged, ...guessedBefore(record.rounds, draft)]),
      ].filter((q) => slot.questions.some((one) => one.q === q));
      const weak = guessed.length
        ? await this.weakPicks(slot, draft, guessed)
        : undefined;
      for (const picks of weak ?? [])
        if (overGuessed(picks) && !flagged.includes(picks.q)) {
          const { type } = slot.questions.find(({ q }) => q === picks.q)!;
          issues.push(
            `문항 ${picks.q}(${typeSpec(type).ko}): ${GUESS_ISSUE} — 글 없이 ${picks.of}번 가운데 ${picks.hits}번 답을 맞혔다. 보기의 넓이 · 꼴 · 상식으로 드러나는 것이 없게 보기를 다시 쓴다.`,
          );
        }
      const left = withoutWeakGuess(issues, weak ?? []);
      const fine = !left.length;
      const fixes = record.fixes + (fine ? 0 : 1);
      this.save({
        ...record,
        issues: left,
        fixes,
        rounds: [
          ...record.rounds,
          {
            at: new Date().toISOString(),
            by: solved.by,
            writerModel: record.writerModel,
            solverModel: this.models.solverModel,
            right,
            issues,
            ...(weak ? { weak } : {}),
            ...(fine ? {} : { returned: draft }),
          },
        ],
        state: fine ? "passed" : fixes > MAX_FIXES ? "stuck" : "open",
      });
    }
  }

  /** `retry` 면 막힌 글을 다시 연다 — 판정이 짚은 것이 남았으면 그것부터 고치고, 아니면 지금 원고를 처음 판정하듯 본다. */
  async run(
    only: string[] | null,
    {
      retry,
      everyone,
      plan = planBatch(this.grade, this.batch),
    }: { retry: boolean; everyone: boolean; plan?: UnitSlot[] },
    notes: Record<string, string[]>,
  ) {
    const slots = plan.filter(({ id }) => !only || only.includes(id));
    if (!slots.length) throw new Error("고른 칸이 없습니다.");
    const scenarios = await this.scenarios(plan);
    for (const slot of slots) {
      const saved = readJson<UnitRecord>(fileOf(slot, this.output));
      // 배정이 바뀐 칸은 처음부터. 검수를 다 지난 글은 배정이 바뀌어도 지은 때의 것으로 둔다.
      const carried = carriedIssues(
        saved?.issues ?? [],
        saved?.rounds.at(-1)?.issues ?? [],
      );
      const kept =
        saved &&
        (saved.state === "passed" ||
          JSON.stringify(saved.slot) === JSON.stringify(slot))
          ? retry && saved.state === "stuck"
            ? {
                ...saved,
                state: "open" as const,
                issues:
                  saved.draft && !carried.length
                    ? checkUnit(slot, saved.draft, this.context(slot.id))
                    : carried,
                // «짐작» 하나로 막힌 글은 더 고치지 않고 한 번 판정한 뒤 잰다
                fixes: onlyGuess(saved.issues) ? MAX_FIXES : 0,
                machineTries: 0,
              }
            : saved
          : null;
      this.records.set(
        slot.id,
        kept ?? {
          slot,
          scenario: scenarios.get(slot.id)!,
          draft: null,
          issues: [],
          state: "open",
          machineTries: 0,
          fixes: 0,
          rounds: [],
          promptVersion: PASSAGE_PROMPT_VERSION,
        },
      );
      const seen = await this.recheck(this.records.get(slot.id)!, everyone);
      const now = { ...seen, slot: named(seen.slot, slot) };
      this.records.set(slot.id, now);
      const told = new Set(now.rounds.flatMap(({ issues }) => issues));
      const fresh = (notes[slot.id] ?? []).filter((note) => !told.has(note));
      if (now.draft && fresh.length)
        this.save({
          ...now,
          state: "open",
          fixes: 0,
          machineTries: 0,
          issues: fresh,
          rounds: [
            ...now.rounds,
            {
              at: new Date().toISOString(),
              by: "person",
              right: [],
              issues: fresh,
            },
          ],
        });
    }
    // 글마다 따로 이어 간다. 다 쓴 글은 넷씩 모아 판정하고, 쓰는 것이 없으면 모자라도 보낸다.
    const ready: {
      record: UnitRecord;
      done: () => void;
      fail: (error: unknown) => void;
    }[] = [];
    let writing = 0;
    const flush = () => {
      while (ready.length >= (writing ? JUDGE_BATCH : 1)) {
        const group = ready.splice(0, JUDGE_BATCH);
        this.judge(group.map(({ record }) => record)).then(
          () => group.forEach(({ done }) => done()),
          (error: unknown) => group.forEach(({ fail }) => fail(error)),
        );
      }
    };
    const follow = async (id: string) => {
      for (;;) {
        const now = this.records.get(id)!;
        if (now.state !== "open") return;
        if (!now.draft || now.issues.length) {
          writing++;
          try {
            const { issues } = await this.write(now);
            if (issues.length)
              console.log(
                `${id} 기계 검사 — ${issues.join(" | ").slice(0, 300)}`,
              );
          } finally {
            writing--;
            // 이 글이 판정 줄에 서거나 다시 쓰기 시작한 뒤에 본다.
            setImmediate(flush);
          }
          continue;
        }
        await new Promise<void>((done, fail) => {
          ready.push({ record: now, done, fail });
          setImmediate(flush);
        });
        const { state, issues } = this.records.get(id)!;
        console.log(
          `${id} ${state === "passed" ? "지남" : state === "stuck" ? "막힘" : `고칠 것 ${issues.length}`}`,
        );
      }
    };
    const results = await Promise.allSettled(slots.map(({ id }) => follow(id)));
    const failed = results.find((r) => r.status === "rejected");
    if (failed) throw failed.reason;
  }

  report() {
    const records = [...this.records.values()];
    const first = records.flatMap((r) => r.rounds[0]?.right ?? []);
    console.log(
      `글 ${records.length} · 지남 ${records.filter((r) => r.state === "passed").length} · 막힘 ${
        records
          .filter((r) => r.state === "stuck")
          .map((r) => r.slot.id)
          .join(", ") || 0
      } · 첫 풀이 맞음 ${first.filter((r) => r.ok).length}/${first.length} · 한 번에 지난 글 ${records.filter(({ rounds }) => rounds[0] && !rounds[0].issues.length).length}`,
    );
  }
}

const argValue = (flag: string) => {
  const at = process.argv.indexOf(flag);
  return at < 0 ? null : (process.argv[at + 1]?.normalize("NFC") ?? null);
};
async function main() {
  const grade = PASSAGE_GRADES.find((g) => g === argValue("--grade"));
  const batch = Number(argValue("--batch"));
  if (!grade || !batch)
    throw new Error("--grade 중1 ~ 고3 과 --batch 번호를 주세요.");
  const writer = writerOption(
    process.argv.includes("--writer") ? (argValue("--writer") ?? "") : null,
  );
  const pool = new CliPool(
    Number(argValue("--jobs") ?? (writer === "codex" ? 2 : 4)),
  );
  const run = new BatchRun(grade, batch, pool, writer);
  console.log(
    `쓰기 ${run.models.writerModel} · 풀이 ${run.models.solverModel}`,
  );
  try {
    await run.run(
      argValue("--only")?.split(",") ?? null,
      {
        retry: process.argv.includes("--retry"),
        everyone: process.argv.includes("--recheck"),
      },
      argValue("--notes")
        ? (readJson<Record<string, string[]>>(argValue("--notes")!) ?? {})
        : {},
    );
  } finally {
    run.report();
    console.log(pool.summary());
    const file = path.join(dirOf(grade, batch), "usage.json");
    writeJson(file, [
      ...(readJson<unknown[]>(file) ?? []),
      { at: new Date().toISOString(), calls: pool.calls },
    ]);
  }
}
if (process.argv[1]?.endsWith("english-passage-engine/run.ts"))
  main().catch((error) => {
    // 한도는 까닭 한 줄이면 되고, 그 밖의 오류는 어디서 났는지가 있어야 고친다
    console.error(
      error instanceof UsageLimitError || !(error instanceof Error)
        ? String(error)
        : error.stack,
    );
    process.exit(error instanceof UsageLimitError ? 3 : 1);
  });
