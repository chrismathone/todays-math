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
import { createHash } from "node:crypto";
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
import { dedupedCheck } from "./bank-dedupe";
import { blockText, dictateClips, hearClips } from "./bank-listen";
import { gradesFromArgs } from "./bank-plan";
import { assembleSource, checkBankItem } from "./lib/bankItem";
import { gradeSlots } from "./lib/bankPlan";
import {
  VOICE_LOG,
  loadIndexes,
  loadRecord,
  readJson,
  voiceLines,
  writeJson,
  type VoiceLine,
  heardLines,
  leftVerdicts,
} from "./lib/bankStore";
import { cutCandidates, type ClipCut } from "./lib/clipCuts";
import { dictationBlocks, slurredWords } from "./lib/dictation";
import { werTokens } from "./lib/textMetrics";
import { allBankCosts, bankCost } from "./lib/cost";
import { sourceFileSha256 } from "./lib/source";
import { hasSpeech, mapLimit, speechCachePath } from "./lib/openai";
import { SAMPLE_RATE } from "./lib/timeline";
import { estimateTtsUsd } from "./lib/voices";
import {
  BANK_BUNDLES,
  BANK_SHARED_DIR,
  FIRST_KEY_SWITCH,
  LEVELS,
  GRADES,
  argValue,
  clipCacheDir,
  hasYes,
  openAiKeyName,
  levelDir,
  type BankRef,
  type GradeKo,
  type VariantLevel,
} from "./lib/paths";
import {
  loadRetakes,
  placeCachedClips,
  speechRequests,
  trimmedSamples,
  type SpeechEntry,
} from "./synthesize";

/** 더 손댈 것이 없는 묶음 — 여기 적힌 것만 DB 에 싣는다. 바뀌면 새 지문으로 한 줄을 더 적는다. */
const READY = path.join(BANK_SHARED_DIR, "ready.jsonl");
const MAX_RETAKES = 2;
/** 검사가 바뀌면 올린다 — 앞 판으로 잰 묶음은 다시 잰다(받아 둔 소리는 그대로 쓴다). 2: 내용 낱말 하나의 뭉개짐 · 3: 되풀이한 말은 잘라 살린다 · 4: 남으면 가장 나은 녹음. */
const CHECK_VERSION = 4;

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

/** 쉼에서 자른 앞이나 뒤가 대본과 낱말까지 똑같이 들리고 길이도 멀쩡하면 그 자리를 적는다. 살린 조각의 이름을 돌려준다. */
async function cutRepeats(
  ref: BankRef,
  level: VariantLevel,
  requests: SpeechEntry[],
  why: Map<string, string[]>,
  pcmOf: (id: string) => Int16Array,
): Promise<string[]> {
  const tries = requests
    .filter(
      (r) =>
        !r.clip.narrator &&
        !r.cut &&
        why.get(r.clip.clipId)?.some((w) => /^(?:멈춤|너무 김|더함)/.test(w)),
    )
    .flatMap((r) =>
      cutCandidates(pcmOf(r.clip.clipId)).map((cut, i) => ({
        r,
        cut,
        id: `${r.clip.clipId}#${i}`,
        pcm: pcmOf(r.clip.clipId).subarray(...cut),
      })),
    );
  const heard = await hearClips(tries);
  const picks = new Map<string, (typeof tries)[number]>();
  for (const t of tries) {
    const { clipId } = t.r.clip;
    if (picks.has(clipId)) continue;
    if (
      werTokens(heard.get(t.id)!).join(" ") !==
      werTokens(t.r.request.input).join(" ")
    )
      continue;
    const row = soundRows(requests, (id) =>
      id === clipId ? t.pcm : pcmOf(id),
    ).find((x) => x.clip.clipId === clipId)!;
    if (!row.defects.length) picks.set(clipId, t);
  }
  if (!picks.size) return [];
  const retakes = loadRetakes(ref, level);
  for (const [clipId, { r, cut }] of picks)
    retakes[clipId] = { take: r.take, request: r.requestKey, cut };
  writeJson(path.join(levelDir(ref, level), "retakes.json"), retakes);
  return [...picks.keys()];
}

const HARD = /^(?:멈춤|너무|더함|빠짐|다름)/;

/**
 * 두 번 뒤에도 흠이 남은 조각은 받아 둔 녹음(0 ~ 2)을 모두 견주어 가장 나은 것을 쓴다 — 낱말 하나 때문에 다시 산 것이
 * 말을 되풀이해 더 나빠지는 일이 있다. 바꾼 것이 있으면 참.
 */
async function bestTakes(
  ref: BankRef,
  level: VariantLevel,
  flagged: Map<string, VoiceLine["flagged"][number]>,
): Promise<boolean> {
  const { steps, requests } = speechRequests(ref, level);
  const cache = clipCacheDir(ref);
  const { pcmById } = await placeCachedClips(steps, requests, cache);
  const retakes = loadRetakes(ref, level);
  let changed = false;
  for (const r of requests) {
    const row = flagged.get(r.clip.clipId);
    if (r.clip.narrator || !row?.left.some((w) => HARD.test(w))) continue;
    const { clipId } = r.clip;
    const options: { take: number; cut?: ClipCut; pcm: Int16Array }[] = [];
    for (let take = 0; take <= MAX_RETAKES; take++) {
      if (!hasSpeech(r.request, cache, take)) continue;
      const pcm = trimmedSamples(
        readFileSync(speechCachePath(r.request, cache, take)),
      );
      options.push({ take, pcm });
      for (const cut of cutCandidates(pcm))
        options.push({ take, cut, pcm: pcm.subarray(...cut) });
    }
    const heard = await hearClips(
      options.map(({ pcm }, i) => ({ id: String(i), pcm })),
    );
    const script = r.request.input;
    const scored = options.flatMap((o, i) => {
      const text = heard.get(String(i))!;
      // 자른 것은 대본과 똑같이 들릴 때만.
      if (o.cut && werTokens(text).join(" ") !== werTokens(script).join(" "))
        return [];
      const left = [
        ...soundRows(requests, (id) =>
          id === clipId ? o.pcm : pcmById.get(id)!,
        ).find((x) => x.clip.clipId === clipId)!.defects,
        ...dictationBlocks(script, text).map(blockText),
        ...slurredWords(script, text).map((w) => `낱말: «${w}»`),
      ];
      const score = left.reduce((n, w) => n + (HARD.test(w) ? 10 : 1), 0);
      return [{ ...o, left, score }];
    });
    const best = scored.reduce((a, b) => (b.score < a.score ? b : a));
    if (best.score >= row.left.reduce((n, w) => n + (HARD.test(w) ? 10 : 1), 0))
      continue;
    retakes[clipId] = {
      take: best.take,
      request: r.requestKey,
      ...(best.cut && { cut: best.cut }),
    };
    row.left = best.left;
    if (best.cut) row.cut = true;
    changed = true;
  }
  if (changed)
    writeJson(path.join(levelDir(ref, level), "retakes.json"), retakes);
  return changed;
}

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
  let changed = false;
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
    if (!why.size) break;
    // 되풀이한 조각은 다시 사기 전에 쉼에서 잘라 본다.
    const saved = await cutRepeats(ref, level, requests, why, pcmOf);
    for (const id of saved) {
      why.delete(id);
      flagged.get(id)!.cut = true;
      flagged.get(id)!.left = [];
    }
    if (saved.length) changed = true;
    if (!why.size) break;
    // 한 조각에 두 번까지 — 앞서 만든 묶음을 다시 잴 때도 그때의 회차부터 센다.
    const wanted = requests.filter(
      (r) =>
        why.has(r.clip.clipId) &&
        (r.clip.narrator ||
          // 낱말 하나만 다르게 들린 것은 한 번까지만.
          r.take <
            (why.get(r.clip.clipId)!.some((w) => HARD.test(w))
              ? MAX_RETAKES
              : 1)),
    );
    if (!wanted.length || round === MAX_RETAKES) break;
    changed = true;
    await buyRetakes(ref, level, wanted, { yes: true, maxTake: 9 });
    for (const r of wanted) flagged.get(r.clip.clipId)!.retakes++;
    look = new Set(wanted.map((r) => r.clip.clipId));
  }
  if (await bestTakes(ref, level, flagged)) changed = true;
  if (changed) await synthesize(ref, level);
  return {
    at: new Date().toISOString(),
    set: `${ref.grade} ${ref.bank} ${level}`,
    source: sourceFileSha256(path.join(levelDir(ref, level), "source.json")),
    check: CHECK_VERSION,
    seconds: Math.round((Date.now() - started) / 1000),
    usd: Number(usd.toFixed(4)),
    key: openAiKeyName(ref),
    clips,
    flagged: [...flagged.values()],
  };
}

/** 은행 열쇠로는 예상이 이만큼을 넘으면 알리기만 한다 — 실제로 멈추는 것은 예산 문($65)이다(2026-12-23). */
const TELL_USD = 64;
/** 첫 열쇠로 넘어간 뒤 예상 합계가 이만큼을 넘으면 멈춘다. */
const STOP_USD = 75;
export const projectionVerdict = (total: number, first: boolean) =>
  first ? (total > STOP_USD ? "stop" : "go") : total > TELL_USD ? "tell" : "go";

/** 지금까지 든 값 + 남은 묶음 × 같은 학년 · 난이도의 평균. 학년과 난이도마다 글 길이가 두 배까지 달라 따로 평균한다. */
export function projectUsd(spent: number, lines: VoiceLine[]) {
  const last = [...new Map(lines.map((l) => [l.set, l])).values()];
  const known = last.reduce((n, l) => n + l.usd, 0);
  // 다시 녹음 · 안내 목소리처럼 묶음 값에 안 잡히는 몫.
  const extra = known ? spent / known : 1;
  let left = 0;
  let count = 0;
  for (const grade of GRADES)
    for (const level of LEVELS) {
      const own = last.filter(
        (l) => l.set.startsWith(`${grade} `) && l.set.endsWith(` ${level}`),
      );
      const list = own.length ? own : last;
      const mean = list.reduce((n, l) => n + l.usd, 0) / (list.length || 1);
      const rest = BANK_BUNDLES.length - own.length;
      left += rest * mean * extra;
      count += rest;
    }
  return { left: count, total: spent + left };
}
function projectionGate() {
  const spent = allBankCosts();
  const { left, total } = projectUsd(spent, voiceLines());
  console.log(
    `예상: 든 값 $${spent.toFixed(2)} · 남은 묶음 ${left} · 전체 $${total.toFixed(2)}`,
  );
  const first = readJson<{ spentUsd: number }>(FIRST_KEY_SWITCH);
  if (first)
    console.log(`첫 열쇠로 든 값 $${(spent - first.spentUsd).toFixed(2)}`);
  const verdict = projectionVerdict(total, !!first);
  if (verdict === "tell") console.log(`알림: 예상이 $${TELL_USD} 를 넘습니다.`);
  if (verdict === "stop")
    throw new Error(`예상 값이 $${STOP_USD} 를 넘어 음성을 멈춥니다.`);
}

async function main() {
  const yes = hasYes();
  const wanted = (argValue("--levels") ?? LEVELS.join(",")).split(",");
  const bundles = (argValue("--bundles") ?? "1").split(",").map(Number);
  const again = process.argv.includes("--again");
  const done = new Map(
    voiceLines()
      .filter((l) => l.check === CHECK_VERSION)
      .map((l) => [l.set, l.source] as const),
  );
  const readyNow = new Map(
    (existsSync(READY) ? readFileSync(READY, "utf8").split("\n") : [])
      .filter(Boolean)
      .map(
        (l) => JSON.parse(l) as { set: string; source: string; audio: string },
      )
      .map((l) => [l.set, `${l.source} ${l.audio}`] as const),
  );
  const lastLine = new Map(voiceLines().map((l) => [l.set, l] as const));
  const deduped = dedupedCheck();
  // 글은 그대로인데 소리만 바뀌는 일이 있어 음원의 지문도 같이 적는다.
  const markReady = (ref: BankRef, level: VariantLevel, line: VoiceLine) => {
    const { source } = line;
    // 남은 흠을 고치거나 들어서 풀기 전에는 «끝»이 아니다.
    if (leftVerdicts(line, heardLines()).length) return;
    const set = `${ref.grade}/${ref.bank}/${level}`;
    const audio = createHash("sha256")
      .update(readFileSync(path.join(levelDir(ref, level), "audio.mp3")))
      .digest("hex");
    if (readyNow.get(set) === `${source} ${audio}`) return;
    appendFileSync(
      READY,
      `${JSON.stringify({ set, at: new Date().toISOString(), source, audio })}\n`,
    );
  };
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
        const unseen = ready.filter((r) => !deduped(r!.slot)).length;
        if (unseen) {
          console.log(`[${label}] 겹침을 아직 안 찾은 상황 ${unseen} — 건너뜀`);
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
        // `--again` — 조각 하나를 손으로 다시 녹음한 뒤 원고가 같은 세트를 다시 잇고 잰다.
        if (!again && done.get(label) === sourceFileSha256(file)) {
          markReady(ref, level, lastLine.get(label)!);
          continue;
        }
        jobs.push({ ref, level, label });
      }
  if (jobs.length) projectionGate();
  // 첫 묶음은 혼자 — 모두가 같이 쓰는 안내 목소리를 두 번 사지 않게.
  const run = async ({ ref, level, label }: (typeof jobs)[number]) => {
    const line = await voiceSet(ref, level);
    appendFileSync(VOICE_LOG, `${JSON.stringify(line)}\n`);
    markReady(ref, level, line);
    console.log(
      `[${label}] $${line.usd.toFixed(3)} · ${line.seconds}초 · 조각 ${line.clips} · 걸린 것 ${line.flagged.length} · 잘라 살린 것 ${line.flagged.filter((f) => f.cut).length} · 두 번 뒤에도 남은 것 ${line.flagged.filter((f) => f.left.length).length}`,
    );
  };
  for (const job of jobs.splice(0, 1)) await run(job);
  // 열 묶음마다 다시 어림한다 — 만들던 묶음이 없을 때 재야 반쯤 산 값이 섞이지 않는다.
  while (jobs.length) {
    await mapLimit(jobs.splice(0, 10), Number(argValue("--jobs") ?? 3), run);
    projectionGate();
  }
  console.log(`은행에 든 값(어림) $${allBankCosts().toFixed(3)}`);
}

if (process.argv[1]?.endsWith("bank-voice.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
