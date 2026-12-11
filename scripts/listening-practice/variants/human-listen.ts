/**
 * 사람 청취 목록 — 판마다 `review.json` 의 `humanListen` 과 남은 조각 흠을 모아 «들어 볼 조각»으로 묶는다(D-166).
 * 같은 이름 · 호칭 · 감탄사는 여러 판에 되풀이돼도 한 줄 · 대표 조각 하나(규칙은 `lib/humanListen.ts`).
 * 값이 들지 않는다(파일만 읽는다 · 조각 자르기는 로컬 ffmpeg).
 *
 *   npx tsx scripts/listening-practice/variants/human-listen.ts                    # 묶은 수만 찍는다
 *   npx tsx scripts/listening-practice/variants/human-listen.ts --write            # _shared/human-listen.{json,md}
 *   npx tsx scripts/listening-practice/variants/human-listen.ts --write --clips    # + 대표 조각 mp3 (_shared/human-listen/)
 *
 * 🔴 원고 글(문장)은 데이터 폴더의 이 파일들에만 적는다 — 저장소 · 보고서에는 수만 옮긴다.
 * `review-set.ts --write` 뒤에 돌린다(표지가 옛것이면 목록도 옛것).
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  clipForName,
  groupHumanListen,
  type HumanListenEntry,
  type HumanListenSource,
  type ListenCategory,
  type ListenRow,
} from "./lib/humanListen";
import {
  DATA_ROOT,
  GRADES,
  LEVELS,
  LEVEL_LABELS,
  SHARED_DIR,
  parseRoundRef,
} from "./lib/paths";

const VARIANTS = path.join(DATA_ROOT, "listening-variants");
const PAD_MS = 300;

interface SourceItem {
  number: number;
  lines: { en: string }[];
}
interface TimelineFile {
  clips: { clipId: string; startMs: number; endMs: number }[];
  spans: { number: number; dialogueStartMs: number; dialogueEndMs: number }[];
}

const readJson = <T>(file: string): T =>
  JSON.parse(readFileSync(file, "utf8")) as T;

/** 판 폴더 전부의 사람 청취 줄 · 남은 조각 흠. */
function collect(): HumanListenSource[] {
  const out: HumanListenSource[] = [];
  for (const grade of GRADES) {
    const gradeDir = path.join(VARIANTS, grade);
    if (!existsSync(gradeDir)) continue;
    for (const round of readdirSync(gradeDir).sort()) {
      try {
        parseRoundRef(grade, round);
      } catch {
        continue;
      }
      for (const level of LEVELS) {
        const file = path.join(gradeDir, round, level, "review.json");
        if (!existsSync(file)) continue;
        const review = readJson<{
          review: HumanListenEntry[];
          humanListen: HumanListenEntry[];
        }>(file);
        const set = `${grade}/${round}/${level}`;
        const label = `${grade} ${round} ${LEVEL_LABELS[level]}`;
        for (const entry of review.review)
          if (entry.reason === "clip_defect") out.push({ set, label, entry });
        for (const entry of review.humanListen) out.push({ set, label, entry });
      }
    }
  }
  return out;
}

/** 대표 조각이 `audio.mp3` 의 어디인가 · 그 문장. */
function locate(row: ListenRow) {
  const dir = path.join(VARIANTS, row.pick.set);
  const items = readJson<{ items: SourceItem[] }>(
    path.join(dir, "source.json"),
  ).items;
  const timeline = readJson<TimelineFile>(path.join(dir, "timeline.json"));
  let clipId = row.pick.clipId;
  const number =
    row.pick.number ?? Number(/^q(\d+)-/.exec(clipId ?? "")?.[1] ?? NaN);
  const item = items.find((i) => i.number === number);
  if (!clipId && item && row.word) clipId = clipForName(item, row.word);
  const clip = clipId
    ? timeline.clips.find((c) => c.clipId === clipId)
    : undefined;
  const span = timeline.spans.find((s) => s.number === number);
  const startMs = clip?.startMs ?? span?.dialogueStartMs ?? null;
  const endMs = clip?.endMs ?? span?.dialogueEndMs ?? null;
  const lineIndex = Number(/-l(\d+)$/.exec(clipId ?? "")?.[1] ?? NaN);
  return {
    audio: `${row.pick.set}/audio.mp3`,
    clipId,
    number: Number.isFinite(number) ? number : null,
    startMs,
    endMs,
    line: item?.lines[lineIndex]?.en ?? null,
  };
}

const clock = (ms: number | null) => {
  if (ms === null) return "—";
  const s = ms / 1000;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
};

function cutClip(
  audio: string,
  startMs: number,
  endMs: number,
  out: string,
): boolean {
  const run = spawnSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-ss",
      (Math.max(0, startMs - PAD_MS) / 1000).toFixed(3),
      "-to",
      ((endMs + PAD_MS) / 1000).toFixed(3),
      "-i",
      audio,
      "-c:a",
      "libmp3lame",
      "-q:a",
      "4",
      out,
    ],
    { encoding: "utf8" },
  );
  if (run.status !== 0) console.error(`자르기 실패 ${out}: ${run.stderr}`);
  return run.status === 0;
}

function main() {
  const write = process.argv.includes("--write");
  const clips = process.argv.includes("--clips");
  if (clips && !write) throw new Error("--clips 는 --write 와 같이 씁니다.");
  const sources = collect();
  const rows = groupHumanListen(sources);
  const located = rows.map((row, index) => ({
    no: index + 1,
    row,
    listen: locate(row),
  }));
  /** 갈래마다 묶은 줄 수 · 사람 청취 줄 수(줄은 갈래 차례로 놓여 있다). */
  const byCategory: Partial<
    Record<ListenCategory, { rows: number; lines: number }>
  > = {};
  for (const row of rows) {
    const tally = (byCategory[row.category] ??= { rows: 0, lines: 0 });
    tally.rows += 1;
    tally.lines += row.lines;
  }
  console.log(
    `사람 청취 줄 ${sources.length}개(조각 흠 포함) → 들어 볼 조각 ${rows.length}개`,
  );
  for (const [c, v] of Object.entries(byCategory))
    console.log(`  ${c}: ${v.rows}개(줄 ${v.lines})`);
  const missing = located.filter((l) => l.listen.startMs === null);
  if (missing.length) console.log(`  들을 곳을 못 찾은 줄 ${missing.length}개`);
  if (!write) {
    console.log("묶은 수만 찍었습니다. 쓰려면 --write.");
    return;
  }

  const clipDir = path.join(SHARED_DIR, "human-listen");
  const files = new Map<number, string>();
  if (clips) {
    mkdirSync(clipDir, { recursive: true });
    for (const name of readdirSync(clipDir))
      if (name.endsWith(".mp3")) rmSync(path.join(clipDir, name));
    for (const { no, row, listen } of located) {
      if (listen.startMs === null || listen.endMs === null) continue;
      const name = `${String(no).padStart(2, "0")}-${row.word ?? listen.clipId}-${row.pick.set.replaceAll("/", "-")}-${listen.clipId ?? `${listen.number}번`}.mp3`;
      if (
        cutClip(
          path.join(VARIANTS, listen.audio),
          listen.startMs,
          listen.endMs,
          path.join(clipDir, name),
        )
      )
        files.set(no, `human-listen/${name}`);
    }
  }

  const builtAt = new Date().toISOString();
  writeFileSync(
    path.join(SHARED_DIR, "human-listen.json"),
    `${JSON.stringify(
      {
        builtAt,
        sourceLines: sources.length,
        byCategory,
        rows: located.map(({ no, row, listen }) => ({
          no,
          ...row,
          listen: { ...listen, file: files.get(no) ?? null },
        })),
      },
      null,
      2,
    )}\n`,
  );
  const md = [
    "# 사람 청취 — 들어 볼 조각",
    "",
    `만든 시각 ${builtAt} · 사람 청취 줄 ${sources.length}개 → 들어 볼 조각 ${rows.length}개. ` +
      "같은 이름 · 호칭 · 감탄사는 여러 판에 되풀이돼도 한 줄이고, 대표 조각 하나만 듣는다. " +
      "«들을 곳»은 그 판 `audio.mp3` 의 시각이고, «파일»은 그 자리를 잘라 둔 것이다.",
    "",
    "| 번호 | 갈래 | 원고 낱말 | 들린 낱말(줄 수) | 판 수 | 대표 조각 | 들을 곳 | 문장 | 파일 |",
    "|---:|---|---|---|---:|---|---|---|---|",
    ...located.map(
      ({ no, row, listen }) =>
        `| ${no} | ${row.category} | ${row.word ?? "—"} | ${row.heard.map((h) => `${h.word}(${h.count})`).join(" · ") || "—"} | ${row.sets} | ${row.pick.label} ${listen.clipId ?? `${listen.number}번`}${row.pick.from === "문항 전사" ? "(문항 전사)" : ""} | ${clock(listen.startMs)} ~ ${clock(listen.endMs)} | ${(listen.line ?? "—").replaceAll("|", "\\|")} | ${files.get(no) ?? "—"} |`,
    ),
    "",
  ].join("\n");
  writeFileSync(path.join(SHARED_DIR, "human-listen.md"), md);
  console.log(
    `${path.join(SHARED_DIR, "human-listen.json")} · human-listen.md 를 썼습니다${clips ? ` · 조각 ${files.size}개` : ""}.`,
  );
}

if (process.argv[1]?.endsWith("human-listen.ts"))
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
