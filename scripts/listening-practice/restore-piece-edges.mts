/**
 * 듣기평가 연습(D-166) — 받아 둔 다시 전사(`asr/{stem}.whisper-1.repaired.json`)의 **조각 머리 낱말**을 처음 전사
 * (`asr/{stem}.whisper-1.json`) 시각으로 되돌리고 맞춤을 다시 만든다(`restorePieceEdges` · 3차 검토 3F1).
 *
 * 왜: 다시 전사할 구간은 앞 «맞은 문장» 안 1.5초에서 잘려 말 한가운데서 시작한다. whisper 가 그 조각의 머리 낱말 몇 개를
 * 10초 남짓 뒤에 찍어, 맞은 문장의 끝 낱말이 쉼 너머로 가 문장 구간과 문항 음원이 9 ~ 13초 늘었다(`set.json` 6회차 10문항).
 * 꼬리는 되돌리지 않는다 — 꼬리까지 되돌린 판은 처음 전사가 조각 끝에 낱말을 몰아 찍은 두 회차(고2 2025-2 · 고3 2026-2)의
 * 맞춤을 망쳤다. `repair-asr.mts` 는 이제 끼울 때 이것을 지킨다(`mergeRepairedWords`) — 이 도구는 그 전에 받아 둔 전사를 고친다.
 *
 * 🔴 유료 호출 없음 — 받아 둔 두 전사만 읽는다. 🔴 `--work` 는 저장소 밖이어야 한다(`outPath.mts`).
 * `--write` 가 없으면 회차마다 되돌릴 낱말 수만 찍는다. 있으면 바꾼 회차의 고치기 전 전사를
 * `asr/{stem}.whisper-1.repaired.before-edges.json` 에 한 번 떠 두고(이미 있으면 그대로) 전사를 고쳐 쓴 뒤
 * `align-round.mts` 로 `align/{stem}.repaired/` 를 다시 만든다. 다시 돌려도 같다(되돌린 낱말은 이미 옛 시각이다).
 *
 *   npx tsx scripts/listening-practice/restore-piece-edges.mts [--only 중2/2026-1] [--write]
 */
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { args } from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

type RepairModule = typeof import("@/lib/english/listening/asrRepair");
const repairModule =
  (await import("@/lib/english/listening/asrRepair")) as RepairModule & {
    default?: RepairModule;
  };
const { restorePieceEdges } = repairModule.default ?? repairModule;

interface Word {
  text: string;
  startMs: number;
  endMs: number;
}
interface AsrFile {
  words: Word[];
  repairs?: Array<{ startMs: number; endMs: number }>;
  [key: string]: unknown;
}

const options = args();
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const work = checkedOutPath(
  String(
    options.work ?? "/Users/bagsoseon/todays-math-data/listening-practice-work",
  ),
);
const only =
  typeof options.only === "string" ? new Set(options.only.split(",")) : null;
const write = options.write === true;
const here = path.dirname(fileURLToPath(import.meta.url));
const key = (w: Word) => `${w.text}\u0000${w.startMs}\u0000${w.endMs}`;

const rows: Array<Record<string, unknown>> = [];
const failed: string[] = [];
for (const grade of ["중1", "중2", "중3", "고1", "고2", "고3"])
  for (const name of ["2025-1", "2025-2", "2026-1", "2026-2"]) {
    const id = `${grade}/${name}`;
    if (only && !only.has(id)) continue;
    const stem = `${grade}-${name}`;
    const repairedPath = path.join(
      work,
      "asr",
      `${stem}.whisper-1.repaired.json`,
    );
    const basePath = path.join(work, "asr", `${stem}.whisper-1.json`);
    if (!existsSync(repairedPath) || !existsSync(basePath)) continue;
    const repaired = JSON.parse(readFileSync(repairedPath, "utf8")) as AsrFile;
    const base = JSON.parse(readFileSync(basePath, "utf8")) as AsrFile;
    const restored = restorePieceEdges(
      repaired.words,
      base.words,
      repaired.repairs ?? [],
    );
    const before = new Set(repaired.words.map(key));
    const after = new Set(restored.map(key));
    const back = restored.filter((w) => !before.has(key(w))).length;
    const gone = repaired.words.filter((w) => !after.has(key(w))).length;
    rows.push({ id, pieces: repaired.repairs?.length ?? 0, back, gone });
    if (!write || (!back && !gone)) continue;
    const kept = path.join(
      work,
      "asr",
      `${stem}.whisper-1.repaired.before-edges.json`,
    );
    if (!existsSync(kept)) copyFileSync(repairedPath, kept);
    writeFileSync(
      repairedPath,
      JSON.stringify(
        {
          ...repaired,
          edgesRestoredAt: new Date().toISOString(),
          edgesRestored: { back, gone },
          words: restored,
        },
        null,
        1,
      ),
    );
    const code = await new Promise<number>((resolve) => {
      const child = spawn(
        "npx",
        [
          "tsx",
          path.join(here, "align-round.mts"),
          "--round",
          path.join(originals, grade, name),
          "--asr",
          repairedPath,
          "--out",
          path.join(work, "align", `${stem}.repaired`),
        ],
        { stdio: ["ignore", "ignore", "inherit"] },
      );
      child.on("close", (c) => resolve(c ?? 1));
    });
    if (code !== 0) failed.push(`${id} 맞춤`);
  }
console.table(rows);
console.log(
  JSON.stringify({
    rounds: rows.length,
    changed: rows.filter((r) => r.back || r.gone).length,
    back: rows.reduce((n, r) => n + Number(r.back), 0),
    gone: rows.reduce((n, r) => n + Number(r.gone), 0),
    write,
    failed,
  }),
);
if (!write) console.log("--write 가 없어 쓰지 않았습니다(계획만).");
if (failed.length) process.exit(1);
