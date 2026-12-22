/**
 * 은행 음성을 묶음째로 만든다 — 원고 확인 → 합성 → 길이 · 받아쓰기 검사 → 걸린 조각 다시 녹음(한 조각에 두 번까지) → 다시 잇기.
 * 값이 든다(은행 전용 열쇠 · 상한은 `_shared/budget.json`).
 *
 *   npx tsx scripts/listening-practice/variants/bank-voice.ts --grades 중1,중2 --bundles 1,2,3 [--levels mid] [--jobs 3] [--yes]
 *
 * · 스무 문항이 모두 풀이를 지났고 지금의 글로 다시 잰 기계 검사(겹침 포함)에도 걸리지 않는 묶음만 산다. 나머지는 건너뛴다고 적는다.
 * · 원고 파일은 여기서 상태 파일로부터 새로 짓는다 — 배정을 바꾸기 전의 `source.json` 을 쓰지 않게.
 * · 마친 묶음은 `_shared/voice.jsonl` 에 한 줄(든 값 · 시간 · 걸린 조각). 원고와 음성이 그대로면 다시 하지 않는다.
 * · 한도 오류(429)나 예산 문에 걸리면 되풀이하지 않고 그 자리에서 끝난다.
 */
import { execFile } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
} from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { buyRetakes, soundRows } from "./bank-audio";
import { blockText, dictateClips } from "./bank-listen";
import { gradesFromArgs } from "./bank-plan";
import { assembleSource, checkBankItem } from "./lib/bankItem";
import { gradeSlots } from "./lib/bankPlan";
import { loadIndexes, loadRecord, readJson, writeJson } from "./lib/bankStore";
import { allBankCosts, bankCost } from "./lib/cost";
import { sourceFileSha256 } from "./lib/source";
import { hasSpeech, mapLimit, speechCachePath } from "./lib/openai";
import { SAMPLE_RATE } from "./lib/timeline";
import { estimateTtsUsd } from "./lib/voices";
import {
  BANK_BUNDLES,
  BANK_SHARED_DIR,
  LEVELS,
  argValue,
  clipCacheDir,
  hasYes,
  levelDir,
  type BankRef,
  type GradeKo,
  type VariantLevel,
} from "./lib/paths";
import {
  loadRetakes,
  placeCachedClips,
  speechRequests,
  type SpeechEntry,
} from "./synthesize";

const LOG = path.join(BANK_SHARED_DIR, "voice.jsonl");
const MAX_RETAKES = 2;
/** 검사가 바뀌면 올린다 — 앞 판으로 잰 묶음은 다시 잰다(받아 둔 소리는 그대로 쓴다). 2: 내용 낱말 하나의 뭉개짐. */
const CHECK_VERSION = 2;

export interface VoiceLine {
  at: string;
  set: string;
  source: string;
  check?: number;
  seconds: number;
  usd: number;
  clips: number;
  /** 걸린 조각 — 처음 녹음에서 걸린 까닭과 다시 녹음한 횟수. */
  flagged: { clip: string; why: string[]; retakes: number; left: string[] }[];
}

/** 배정을 바꾸며 다른 묶음으로 간 문항의 조각을 가져온다 — 이미 산 소리를 다시 사지 않게(값은 한 번만 세게 옮긴다). */
function bringClips(ref: BankRef, level: VariantLevel) {
  const own = clipCacheDir(ref);
  const pilot =
    readJson<Record<string, number>>(
      path.join(BANK_SHARED_DIR, "pilot-takes.json"),
    ) ?? {};
  const others = BANK_BUNDLES.filter((b) => b !== ref.bank)
    .map((bank) => clipCacheDir({ grade: ref.grade, bank }))
    .filter(existsSync);
  const retakes = loadRetakes(ref, level);
  let changed = false;
  for (const r of speechRequests(ref, level).requests) {
    if (r.cacheDir) continue;
    const take = pilot[r.requestKey];
    if (take && !retakes[r.clip.clipId]) {
      retakes[r.clip.clipId] = { take, request: r.requestKey };
      changed = true;
    }
    const pick = take ?? r.take;
    if (hasSpeech(r.request, own, pick)) continue;
    const from = others.find((dir) => hasSpeech(r.request, dir, pick));
    if (!from) continue;
    mkdirSync(own, { recursive: true });
    const file = speechCachePath(r.request, from, pick);
    for (const name of readdirSync(from).filter((n) =>
      n.startsWith(path.basename(file, ".pcm")),
    ))
      renameSync(path.join(from, name), path.join(own, name));
  }
  if (changed)
    writeJson(path.join(levelDir(ref, level), "retakes.json"), retakes);
}

const clipUsd = ({ request }: SpeechEntry, pcm?: Int16Array) =>
  estimateTtsUsd(
    (pcm?.length ?? 0) / SAMPLE_RATE,
    request.input.length + (request.instructions?.length ?? 0),
  );

const synthesize = (ref: BankRef, level: VariantLevel) =>
  promisify(execFile)(
    process.execPath,
    [
      ...process.execArgv,
      path.join(__dirname, "synthesize.ts"),
      "--grade",
      ref.grade,
      "--bank",
      String(ref.bank),
      "--level",
      level,
      "--yes",
    ],
    { maxBuffer: 1 << 26 },
  );

async function voiceSet(ref: BankRef, level: VariantLevel): Promise<VoiceLine> {
  const started = Date.now();
  bringClips(ref, level);
  await synthesize(ref, level);
  const flagged = new Map<string, VoiceLine["flagged"][number]>();
  /** 조각마다 지금까지 다르게 들린 내용 낱말. */
  const slurs = new Map<string, Set<string>>();
  let clips = 0;
  let usd = 0;
  let look: Set<string> | null = null;
  for (let round = 0; ; round++) {
    const { steps, requests } = speechRequests(ref, level);
    clips = requests.length;
    const placed = await placeCachedClips(steps, requests, clipCacheDir(ref));
    // 이 묶음의 글과 소리로 잰 값(공용 안내 목소리는 처음 산 묶음에만 들지만 여기서는 빼고 따로 센다).
    usd += requests
      .filter((r) => !r.cacheDir && (!look || look.has(r.clip.clipId)))
      .reduce((n, r) => n + clipUsd(r, placed.pcmById.get(r.clip.clipId)), 0);
    if (placed.missing.length)
      throw new Error(`없는 조각: ${placed.missing.join(", ")}`);
    const pcmOf = (id: string) => placed.pcmById.get(id)!;
    const again = (r: SpeechEntry) => !look || look.has(r.clip.clipId);
    const why = new Map<string, string[]>();
    for (const row of soundRows(requests, pcmOf))
      if (row.defects.length && (!look || look.has(row.clip.clipId)))
        why.set(row.clip.clipId, row.defects);
    for (const { clipId, blocks, slurred } of await dictateClips(
      requests.filter(again),
      pcmOf,
    )) {
      // 다시 녹음해도 같은 낱말이 다르게 들리면 받아쓰기의 버릇이다 — 새로 걸린 낱말만 본다.
      const before = slurs.get(clipId) ?? new Set<string>();
      const fresh = slurred.filter((w) => !before.has(w));
      slurs.set(clipId, new Set([...before, ...slurred]));
      const reasons = [
        ...blocks.map(blockText),
        ...fresh.map((w) => `낱말: «${w}»`),
      ];
      if (reasons.length)
        why.set(clipId, [...(why.get(clipId) ?? []), ...reasons]);
    }
    for (const [clip, reasons] of why) {
      const seen = flagged.get(clip);
      if (!seen)
        flagged.set(clip, { clip, why: reasons, retakes: 0, left: reasons });
    }
    for (const row of flagged.values())
      if (!look || look.has(row.clip)) row.left = why.get(row.clip) ?? [];
    if (!why.size || round === MAX_RETAKES) break;
    // 한 조각에 두 번까지 — 앞서 만든 묶음을 다시 잴 때도 그때의 회차부터 센다.
    const wanted = requests.filter(
      (r) =>
        why.has(r.clip.clipId) && (r.clip.narrator || r.take < MAX_RETAKES),
    );
    if (!wanted.length) break;
    await buyRetakes(ref, level, wanted, { yes: true, maxTake: 9 });
    for (const r of wanted) flagged.get(r.clip.clipId)!.retakes++;
    look = new Set(wanted.map((r) => r.clip.clipId));
  }
  if (look) await synthesize(ref, level);
  return {
    at: new Date().toISOString(),
    set: `${ref.grade} ${ref.bank} ${level}`,
    source: sourceFileSha256(path.join(levelDir(ref, level), "source.json")),
    check: CHECK_VERSION,
    seconds: Math.round((Date.now() - started) / 1000),
    usd: Number(usd.toFixed(4)),
    clips,
    flagged: [...flagged.values()],
  };
}

async function main() {
  const yes = hasYes();
  const wanted = (argValue("--levels") ?? LEVELS.join(",")).split(",");
  const bundles = (argValue("--bundles") ?? "1").split(",").map(Number);
  const done = new Map(
    (existsSync(LOG) ? readFileSync(LOG, "utf8").trim().split("\n") : [])
      .filter(Boolean)
      .map((l) => JSON.parse(l) as VoiceLine)
      .filter((l) => l.check === CHECK_VERSION)
      .map((l) => [l.set, l.source] as const),
  );
  const jobs: { ref: BankRef; level: VariantLevel; label: string }[] = [];
  const indexes = loadIndexes();
  const slotsOf = new Map<GradeKo, ReturnType<typeof gradeSlots>>(
    gradesFromArgs().map((g) => [g, gradeSlots(g)]),
  );
  for (const bank of BANK_BUNDLES.filter((b) => bundles.includes(b)))
    for (const [grade, all] of slotsOf)
      for (const level of LEVELS.filter((l) => wanted.includes(l))) {
        const ref: BankRef = { grade, bank };
        const label = `${grade} ${bank} ${level}`;
        const records = all
          .filter((s) => s.bundle === bank && s.level === level)
          .map(loadRecord);
        const ready = records.filter((r) => r?.state === "passed" && r.draft);
        if (ready.length < records.length) {
          console.log(`[${label}] 원고 ${ready.length}/20 — 건너뜀`);
          continue;
        }
        const items = ready.map((r) => r!.draft!);
        const issues = items.flatMap((item) =>
          checkBankItem(item, indexes).map((i) => `${item.slot.id}: ${i}`),
        );
        if (issues.length) {
          console.log(
            `[${label}] 검사에 걸려 건너뜀\n  ${issues.join("\n  ")}`,
          );
          continue;
        }
        if (!yes) {
          console.log(
            `[${label}] 살 수 있음 · 이 묶음에 든 값 $${bankCost(ref).toFixed(3)}`,
          );
          continue;
        }
        const file = path.join(levelDir(ref, level), "source.json");
        writeJson(file, assembleSource(items));
        if (done.get(label) === sourceFileSha256(file)) continue;
        jobs.push({ ref, level, label });
      }
  // 첫 묶음은 혼자 — 모두가 같이 쓰는 안내 목소리를 두 번 사지 않게.
  const run = async ({ ref, level, label }: (typeof jobs)[number]) => {
    const line = await voiceSet(ref, level);
    appendFileSync(LOG, `${JSON.stringify(line)}\n`);
    console.log(
      `[${label}] $${line.usd.toFixed(3)} · ${line.seconds}초 · 조각 ${line.clips} · 걸린 것 ${line.flagged.length} · 두 번 뒤에도 남은 것 ${line.flagged.filter((f) => f.left.length).length}`,
    );
  };
  for (const job of jobs.splice(0, 1)) await run(job);
  await mapLimit(jobs, Number(argValue("--jobs") ?? 3), run);
  console.log(`은행에 든 값(어림) $${allBankCosts().toFixed(3)}`);
}

if (process.argv[1]?.endsWith("bank-voice.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
