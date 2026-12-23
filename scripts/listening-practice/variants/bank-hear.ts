/**
 * 소리 검사의 거짓 경보와 놓침을 잰다 — 받아쓰기에 걸린 조각의 «첫 녹음»과 안 걸린 조각 표본을 섞어,
 * 대본을 주지 않고 Codex Astra 에게 들려준다(구독 · 값 0). 길이 · 멈춤으로 걸린 것은 표본에서 잰 수가 곧 사실이라 여기 넣지 않는다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-hear.ts --bundles 1 [--clean 20]
 *   npx tsx scripts/listening-practice/variants/bank-hear.ts --bundles 1,2,3 --left   # 두 번 뒤에도 남은 조각의 고른 녹음
 *
 * 결과는 `_shared/heard.jsonl` 에 조각마다 한 줄. 이미 들은 조각은 다시 듣지 않는다.
 */
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { LISTEN_SCHEMA } from "./bank-audio";
import {
  HEARD_LOG,
  heardLines,
  leftVerdicts,
  voiceLines,
  type HeardLine,
} from "./lib/bankStore";
import type { ClipCut } from "./lib/clipCuts";
import { wavBytes } from "./lib/chime";
import { CliPool } from "./lib/cliPool";
import { speechCachePath } from "./lib/openai";
import {
  argValue,
  clipCacheDir,
  parseBankRef,
  type VariantLevel,
} from "./lib/paths";
import { speechRequests, trimmedSamples } from "./synthesize";
import { werTokens } from "./lib/textMetrics";

const order = (s: string) => createHash("sha256").update(s).digest("hex");

/** «Ms.»와 «Miss»는 듣는 쪽의 표기 차이다. */
const words = (text: string) =>
  werTokens(text)
    .map((w) => (w === "miss" ? "ms" : w))
    .join(" ");

async function main() {
  const bundles = (argValue("--bundles") ?? "1").split(",");
  const seen = new Set(heardLines().map((h) => `${h.set}#${h.clip}#${h.kind}`));
  // 같은 묶음을 다시 만들었으면 마지막 줄.
  const sets = [
    ...new Map(voiceLines().map((v) => [v.set, v])).values(),
  ].filter((v) => bundles.includes(v.set.split(" ")[1]));
  // `--left` — 두 번 뒤에도 낱말이 다르게 들린 채인 조각의 «고른 녹음».
  const left = process.argv.includes("--left");
  const before = heardLines();
  type Pick = Omit<HeardLine, "heard" | "odd" | "same"> & {
    file: string;
    cut?: ClipCut;
  };
  const flagged: Pick[] = [];
  const clean: Pick[] = [];
  for (const v of sets) {
    const [grade, bank, level] = v.set.split(" ");
    const ref = parseBankRef(grade, bank);
    for (const r of speechRequests(ref, level as VariantLevel).requests) {
      if (r.clip.narrator) continue;
      if (left) {
        const todo = leftVerdicts(v, before).find(
          (x) => x.clip === r.clip.clipId && x.act === "듣기",
        );
        if (todo)
          flagged.push({
            set: v.set,
            clip: r.clip.clipId,
            kind: "남음",
            why: todo.left,
            script: r.clip.text,
            file: speechCachePath(r.request, clipCacheDir(ref), r.take),
            cut: r.cut,
          });
        continue;
      }
      // 다시 재면 기록에 앞의 걸림이 안 남는다 — 고친 조각은 표본에서 뺀다.
      const fixed = r.take > 0 || !!r.cut;
      const row = v.flagged.find((f) => f.clip === r.clip.clipId);
      const why = (row?.why ?? []).filter((w) =>
        /^(?:다름|더함|빠짐|낱말)/.test(w),
      );
      if (row ? !why.length : fixed) continue;
      (row ? flagged : clean).push({
        set: v.set,
        clip: r.clip.clipId,
        kind: row ? "걸림" : "안 걸림",
        why,
        script: r.clip.text,
        file: speechCachePath(r.request, clipCacheDir(ref), row ? 0 : r.take),
      });
    }
  }
  const picks = [
    ...flagged,
    ...clean
      .sort((a, b) => (order(a.file) < order(b.file) ? -1 : 1))
      .slice(0, Number(argValue("--clean") ?? 20)),
  ]
    .filter(
      (p) =>
        existsSync(p.file) &&
        (left || !seen.has(`${p.set}#${p.clip}#${p.kind}`)),
    )
    .sort((a, b) => (order(a.file) < order(b.file) ? -1 : 1));
  const pool = new CliPool(1);
  for (let i = 0; i < picks.length; i += 20) {
    const batch = picks.slice(i, i + 20);
    const dir = mkdtempSync(path.join(tmpdir(), "listening-bank-hear-"));
    const name = (n: number) => `c${String(n + 1).padStart(2, "0")}.wav`;
    try {
      batch.forEach((p, n) =>
        writeFileSync(
          path.join(dir, name(n)),
          wavBytes(
            trimmedSamples(readFileSync(p.file)).slice(
              ...(p.cut ?? [0, undefined]),
            ),
          ),
        ),
      );
      const answer = JSON.parse(
        await pool.codex(
          [
            `폴더 ${dir} 의 소리 파일 ${batch.map((_, n) => name(n)).join(", ")} 를 하나씩 직접 들으세요(도구가 돌려주는 소리를 귀로 듣는 것입니다. 받아쓰기 프로그램이나 외부 서비스는 쓰지 마세요).`,
            "소리를 듣지 못하면 짐작하지 말고 heardWith 에 «못 들음»과 까닭을 적고 files 를 비우세요.",
            "파일마다 english 에 들린 영어를 처음부터 끝까지 들린 그대로 적으세요. 되풀이된 말 · 잘린 말도 들린 대로 적습니다. oddSounds 에는 말이 되풀이되거나 끊기거나 목소리가 갑자기 바뀌거나 잡음이 나는 곳을 적고, 없으면 빈 글로 두세요.",
          ].join("\n"),
          LISTEN_SCHEMA,
          {
            model: "gpt-6.3-astra",
            extra: ["--enable", "file_backed_tool_audio"],
          },
        ),
      ) as {
        heardWith: string;
        files: { file: string; english: string; oddSounds: string }[];
      };
      console.log(`들은 길: ${answer.heardWith}`);
      batch.forEach((p, n) => {
        const got = answer.files.find((f) => f.file.includes(name(n)));
        if (!got) return console.log(`${p.set} ${p.clip}: 답 없음`);
        const heard: HeardLine = {
          set: p.set,
          clip: p.clip,
          kind: p.kind,
          why: p.why,
          script: p.script,
          heard: got.english,
          odd: got.oddSounds,
          same: words(p.script) === words(got.english),
        };
        appendFileSync(HEARD_LOG, `${JSON.stringify(heard)}\n`);
        if (p.kind !== "안 걸림" || !heard.same || heard.odd)
          console.log(
            `[${p.kind}] ${p.set} ${p.clip} · ${heard.same ? "같음" : "다름"}${heard.odd ? ` · ${heard.odd}` : ""}\n  대본: ${p.script}\n  들음: ${got.english}${p.why.length ? `\n  검사: ${p.why.join(" / ")}` : ""}`,
          );
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  console.log(`들은 조각 ${picks.length} · ${pool.summary()}`);
}

if (process.argv[1]?.endsWith("bank-hear.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
