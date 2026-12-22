/**
 * 기본 어휘 목록을 저장소에 들인다 → `src/lib/english/text/basicWords.ts`. 목록이 바뀔 때만 사람이 돌린다.
 *
 *   npx tsx scripts/english-items/build-basic-words.ts
 *
 * 원본은 저장소 밖 `todays-math-data/wordlists/`(README 에 받은 곳과 이용 조건).
 *  - 2022 개정 영어과 교육과정 [별표 3] — 정부 고시의 본문이라 저작권의 보호를 받지 않는다(저작권법 제7조).
 *  - NGSL 1.2 — CC BY-SA 4.0. 교육과정 목록에 없는 표제어만 옮기고, 그 칸에 만든이와 조건을 적는다. «연구용»이라 적힌 굴절형 목록은
 *    옮기지 않는다.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { krBand, type KrLevel } from "../../src/lib/english/text/vocabulary";
import { parseKrVocabList } from "../listening-practice/variants/lib/krVocab";
import {
  KR_VOCAB_PDF,
  NGSL_STATS_CSV,
} from "../listening-practice/variants/lib/paths";

const curriculum = parseKrVocabList(
  execFileSync("pdftotext", ["-layout", KR_VOCAB_PDF, "-"], {
    stdio: ["ignore", "pipe", "ignore"],
  }).toString("utf8"),
);
const level = (wanted: KrLevel) =>
  [...curriculum].flatMap(([word, at]) => (at === wanted ? [word] : [])).sort();
const ngsl = readFileSync(NGSL_STATS_CSV, "utf8")
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(",")[0].trim().toLowerCase())
  .filter((word) => /^[a-z]{2,}$/.test(word))
  .filter((word) => krBand(word, curriculum) === "off")
  .sort();

const block = (name: string, note: string, words: string[]) =>
  `/** ${note} */\nexport const ${name} =\n  ${JSON.stringify(words.join(" "))};\n`;
writeFileSync(
  path.resolve("src/lib/english/text/basicWords.ts"),
  [
    `/**
 * 기본 어휘 — 이 목록 밖의 낱말을 «어려운 낱말»로 센다(\`items/measure.ts\`). 손으로 고치지 않는다: \`scripts/english-items/build-basic-words.ts\`.
 */`,
    block(
      "CURRICULUM_ELEMENTARY",
      "교육부(2022). 영어과 교육과정 [별표 3] 기본 어휘 — 초등학교 권장",
      level("E"),
    ),
    block(
      "CURRICULUM_COMMON",
      "같은 목록 — 중학교 · 고등학교 공통 과목 권장",
      level("M"),
    ),
    block("CURRICULUM_OTHER", "같은 목록 — 그 밖의 과목", level("H")),
    block(
      "NGSL_BEYOND_CURRICULUM",
      "New General Service List 1.2 (Browne, Culligan & Phillips · newgeneralservicelist.com)에서 교육과정 목록에 없는 표제어만 추렸다. 이 칸은 CC BY-SA 4.0",
      ngsl,
    ),
  ].join("\n"),
);
console.log(
  `교육과정 ${level("E").length} · ${level("M").length} · ${level("H").length} — NGSL 에서 더한 것 ${ngsl.length}`,
);
console.log(ngsl.join(" "));
