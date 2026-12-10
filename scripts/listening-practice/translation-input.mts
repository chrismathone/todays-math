/**
 * 듣기평가 연습(D-166) — 번역할 대본 문장을 회차마다 한 파일로 낸다(저장소 밖).
 *
 * 열쇠는 `{문항 번호}:{문장 번호}` 다 — 맞춤(`align-round.mts`)과 다리(`build-original-sets.mts`)가 같은 열쇠를 쓴다.
 * 묶음 지문(19 – 20)은 앞 문항 번호로 한 번만 싣는다. 번역은 사람 · 하위 에이전트가 `{work}/ko/{학년}-{연도}-{회}.json`
 * (`{ "열쇠": "한국어" }`)으로 쓴다.
 * 🔴 결과에는 원본 대본이 들어 있다 — `--work` 는 저장소 밖이어야 한다(`outPath.mts`).
 *
 *   npx tsx scripts/listening-practice/translation-input.mts \
 *     [--originals /Users/bagsoseon/todays-math-data/listening-originals] \
 *     [--work /Users/bagsoseon/todays-math-data/listening-practice-work]
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { args, pdfText } from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

type ScriptModule = typeof import("@/lib/english/listening/nationalScript");
const scriptModule =
  (await import("@/lib/english/listening/nationalScript")) as ScriptModule & {
    default?: ScriptModule;
  };
const parseNationalListeningScript =
  scriptModule.parseNationalListeningScript ??
  scriptModule.default!.parseNationalListeningScript;

const options = args();
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const work = checkedOutPath(
  String(
    options.work ?? "/Users/bagsoseon/todays-math-data/listening-practice-work",
  ),
);
const out = path.join(work, "ko-input");
mkdirSync(out, { recursive: true });

for (const grade of ["중1", "중2", "중3", "고1", "고2", "고3"]) {
  const gradeDir = path.join(originals, grade);
  if (!existsSync(gradeDir)) continue;
  for (const name of readdirSync(gradeDir)
    .filter((n) => /^20\d\d-[12]$/.test(n))
    .sort()) {
    const questions = parseNationalListeningScript(
      pdfText(path.join(gradeDir, name, "script.pdf")),
    );
    const rows = questions
      .filter((q) => !q.shared || q.shared.from === q.number)
      .map((q) => ({
        number: q.number,
        ...(q.shared ? { shared: q.shared } : {}),
        sentences: q.sentences.map((s, index) => ({
          key: `${q.number}:${index}`,
          speaker: s.speaker,
          en: s.en,
        })),
      }));
    const file = path.join(out, `${grade}-${name}.json`);
    writeFileSync(
      file,
      JSON.stringify({ grade, round: name, questions: rows }, null, 1),
    );
    console.log(
      `${grade}/${name}: 문항 ${rows.length} · 문장 ${rows.reduce((n, q) => n + q.sentences.length, 0)}`,
    );
  }
}
