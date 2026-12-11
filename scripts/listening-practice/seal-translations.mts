/**
 * 듣기평가 연습(D-166) — 번역 파일(`{work}/ko/{학년-연도-회}.json`)의 칸마다 번역할 때의 영어 문장 sha256 을 붙인다.
 *
 * 번역은 사람 · 하위 에이전트가 번역 입력(`ko-input/` — `translation-input.mts`)을 보고 `{ "열쇠": "한국어" }` 로 쓴다.
 * 이 도구가 그 칸을 `{ "열쇠": { "ko": "…", "enSha256": "…" } }` 로 바꾼다(영어는 번역 입력의 것). 다리
 * (`originalSet.ts`)는 세트의 영어와 이 지문이 다르면 그 번역을 쓰지 않고 `translation_stale` 로 낸다 — 대본 읽기가 바뀌어
 * 열쇠가 한 칸 밀려도 소리 없이 다른 문장에 붙지 않는다(2026-12-11 검토 F3).
 *
 * 🔴 번역을 받은 **바로 뒤에** 돌린다 — 대본 읽기가 바뀐 뒤 번역 입력을 다시 만들고 돌리면 밀린 영어에 묶인다.
 * 이미 지문이 붙은 칸은 건드리지 않는다. 바꾸기 전 파일은 `ko/{…}.unsealed.json` 으로 남긴다. 유료 호출 없음.
 *
 *   npx tsx scripts/listening-practice/seal-translations.mts [--only 고1-2025-1] [--work …]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { args } from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

type SetModule = typeof import("@/lib/english/listening/originalSet");
const setModule =
  (await import("@/lib/english/listening/originalSet")) as SetModule & {
    default?: SetModule;
  };
const { textSha256 } = setModule.default ?? setModule;

const options = args();
const work = checkedOutPath(
  String(
    options.work ?? "/Users/bagsoseon/todays-math-data/listening-practice-work",
  ),
);
const only =
  typeof options.only === "string" ? new Set(options.only.split(",")) : null;

const rows: Array<Record<string, unknown>> = [];
for (const file of readdirSync(path.join(work, "ko"))
  .filter((name) => /^[중고][123]-20\d\d-[12]\.json$/.test(name))
  .sort()) {
  const stem = file.replace(/\.json$/, "");
  if (only && !only.has(stem)) continue;
  const inputPath = path.join(work, "ko-input", file);
  if (!existsSync(inputPath)) {
    rows.push({ stem, error: "번역 입력 없음" });
    continue;
  }
  const english = new Map(
    (
      JSON.parse(readFileSync(inputPath, "utf8")) as {
        questions: Array<{ sentences: Array<{ key: string; en: string }> }>;
      }
    ).questions.flatMap((q) => q.sentences.map((s) => [s.key, s.en] as const)),
  );
  const koPath = path.join(work, "ko", file);
  const ko = JSON.parse(readFileSync(koPath, "utf8")) as Record<
    string,
    string | { ko: string; enSha256: string }
  >;
  let sealed = 0;
  let already = 0;
  const noEnglish: string[] = [];
  const next = Object.fromEntries(
    Object.entries(ko).map(([key, value]) => {
      if (typeof value !== "string") {
        already += 1;
        return [key, value];
      }
      const en = english.get(key);
      if (en === undefined) {
        noEnglish.push(key);
        return [key, value];
      }
      sealed += 1;
      return [key, { ko: value, enSha256: textSha256(en) }];
    }),
  );
  if (sealed) {
    const backup = path.join(work, "ko", `${stem}.unsealed.json`);
    if (!existsSync(backup)) writeFileSync(backup, JSON.stringify(ko, null, 1));
    writeFileSync(koPath, JSON.stringify(next, null, 1));
  }
  rows.push({ stem, sealed, already, noEnglish: noEnglish.length });
}
console.table(rows);
