/**
 * 중1 ~ 중3 의 익힐 낱말을 만든다 → `src/lib/english/passage-engine/data/middleWords.json`. 손으로 고치지 않고 이것을 다시 돌린다.
 *
 *   npx tsx scripts/english-passage-engine/build-middle-words.ts [--write]
 *
 * 교육과정은 낱말을 학교급까지만 가른다(초등 800 · 중고 공통 1,200). 학년은 이렇게 정했다.
 *  - 중학교의 몫 = 중고 공통 낱말 가운데 CEFR-J A1 · A2. 676개로, 교육과정의 «중학교까지 1,500개»에서 초등 800개를 뺀 700개와 맞는다.
 *  - 그 안의 차례 = CEFR-J 등급, 같은 등급이면 NGSL 1.2 의 빈도. 셋으로 똑같이 나눈다.
 *  - 중1 에는 초등 낱말 가운데 A2 이상(초등 목록의 어려운 끝)을 더한다.
 *  - 초등 · 공통 목록에 그 꼴로 없는 쉬운 말도 있다(different · famous 는 «그 밖» 목록에, grandmother 는 어디에도 없다). 이런 말은 아는
 *    말로만 센다 — A1 은 중1 부터, A2 는 중2 부터. 익힐 낱말로는 주지 않는다.
 *
 * The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies.
 * New General Service List 1.2 (Browne, Culligan & Phillips) — CC BY-SA 4.0. 여기서는 차례를 매기는 데만 쓴다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  CURRICULUM_COMMON,
  CURRICULUM_ELEMENTARY,
} from "../../src/lib/english/text/basicWords";
import { NOT_IN_CLASS } from "../../src/lib/english/passage-engine/notInClass";

const LISTS = "/Users/bagsoseon/todays-math-data/wordlists";
const OUT = path.join(
  __dirname,
  "../../src/lib/english/passage-engine/data/middleWords.json",
);
const LEVELS = ["A1", "A2", "B1", "B2"];

const level = new Map<string, number>();
for (const line of readFileSync(
  path.join(LISTS, "source/cefrj-vocabulary-profile-1.5.csv"),
  "utf8",
)
  .split("\n")
  .slice(1)) {
  const [heads, , at] = line.split(",");
  const rank = LEVELS.indexOf(at);
  if (rank < 0) continue;
  for (const head of heads.toLowerCase().split("/"))
    level.set(head, Math.min(rank, level.get(head) ?? 9));
}
const frequency = new Map(
  readFileSync(path.join(LISTS, "ngsl-1.2-stats.csv"), "utf8")
    .split("\n")
    .slice(1)
    .map((line, i) => [line.split(",")[0].toLowerCase(), i] as const),
);
const inOrder = (words: string[]) =>
  [...new Set(words)].sort(
    (a, b) =>
      (level.get(a) ?? 9) - (level.get(b) ?? 9) ||
      (frequency.get(a) ?? 9999) - (frequency.get(b) ?? 9999) ||
      a.localeCompare(b),
  );
const usable = (word: string) => word.length > 2 && !NOT_IN_CLASS.has(word);

const shared = inOrder(
  CURRICULUM_COMMON.split(" ").filter((word) => (level.get(word) ?? 9) <= 1),
);
const third = Math.ceil(shared.length / 3);
const upperElementary = inOrder(
  CURRICULUM_ELEMENTARY.split(" ").filter(
    (word) => level.has(word) && level.get(word)! >= 1,
  ),
);
const listed = new Set(
  [CURRICULUM_ELEMENTARY, CURRICULUM_COMMON].join(" ").split(" "),
);
const easyBeside = (rank: number) =>
  [...level]
    .flatMap(([word, at]) =>
      at === rank && /^[a-z]{2,}$/.test(word) && !listed.has(word)
        ? [word]
        : [],
    )
    .sort();
const words = {
  /** 그 학년에서 새로 익히는 공통 낱말 — 아는 낱말을 셀 때도 쓴다 */
  중1: shared.slice(0, third),
  중2: shared.slice(third, third * 2),
  중3: shared.slice(third * 2),
  /** 중1 에 함께 주는 초등 낱말의 어려운 끝 */
  초등: upperElementary.filter(usable),
  /** 초등 · 공통 목록에 그 꼴로 없는 쉬운 말 — 아는 낱말을 셀 때만 쓴다 */
  아는A1: easyBeside(0),
  아는A2: easyBeside(1),
};
for (const [name, list] of Object.entries(words))
  console.log(
    name,
    list.length,
    list.slice(0, 40).join(" "),
    "…",
    list.slice(-25).join(" "),
  );
if (process.argv.includes("--write"))
  writeFileSync(OUT, `${JSON.stringify(words)}\n`);
