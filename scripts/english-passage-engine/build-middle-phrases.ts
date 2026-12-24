/**
 * 중1 ~ 중3 의 익힐 숙어 → `src/lib/english/passage-engine/data/middlePhrases.json`. 손으로 고치지 않고 아래 후보를 고친 뒤 다시 돌린다.
 *
 *   npx tsx scripts/english-passage-engine/build-middle-phrases.ts [--ged <검정고시 PDF 폴더>] [--write]
 *
 * 숙어는 공식 목록이 없다. 아래 후보는 리드가 적은 것이고(시중 숙어장의 목록을 옮기지 않았다), 공개된 중학교 시험에 실제로 나온
 * 횟수를 세어 함께 싣는다 — 전국 영어듣기능력평가 중1 ~ 중3 열두 회차의 대본과 중졸 검정고시 영어 문제지. 횟수 0 은 «시험에서 못
 * 봤다»이지 틀렸다는 뜻이 아니다. 시험의 글은 세기만 하고 옮기지 않는다.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { hasPhrase } from "../../src/lib/english/passage-engine/check";

const OUT = path.join(
  __dirname,
  "../../src/lib/english/passage-engine/data/middlePhrases.json",
);
const LISTENING = "/Users/bagsoseon/todays-math-data/listening-original-sets";

const CANDIDATES = {
  중1: "get up/wake up/go to bed/take a picture/take a walk/listen to/look at/look for/wait for/come from/be good at/be interested in/be late for/be proud of/be famous for/be afraid of/be full of/be ready for/be different from/in front of/next to/from A to B/between A and B/both A and B/a lot of/lots of/each other/for example/of course/at home/at first/at last/after school/on foot/on time/have fun/have a good time/clean up/turn on/turn off/put on/take off/try on/pick up/sit down/stand up/come back/get to/get on/get off/talk about/think about/think of/thank A for/one day/these days/for a long time/all day/right now/right away/because of/such as/make friends/catch a cold/get well/worry about/say hello to/write to/take care of/grow up/look like/sound like/fall asleep/for free/all over the world/around the world/have to/need to/a pair of/a piece of/every day/go on a trip/do the dishes/help A with/get together/move to/arrive at/learn about/on weekends/in the future/on the way/a kind of",
  중2: "look forward to/give up/find out/instead of/as soon as/so + 형용사 + that/too + 형용사 + to/enough to/used to/be able to/be made of/be covered with/be filled with/be surprised at/be worried about/be tired of/be good for/be bad for/be known for/depend on/pay for/ask for/belong to/agree with/believe in/care about/laugh at/take part in/take place/throw away/run away/put off/cut down/set up/show up/hurry up/cheer up/calm down/slow down/hand in/fill out/do one's best/change one's mind/keep in mind/make sure/make a mistake/make money/in fact/by the way/for instance/as well/at least/at the same time/at the end of/in the middle of/by oneself/in danger/not only A but (also) B/either A or B/more and more/thanks to/according to/in addition/first of all/get along with/spend 시간 -ing/stay up/stop by/come true/work out/pass by/turn into/turn down/help A (to)/no longer/so far/from time to time/as well as/a number of/get rid of/tell A to/ask A to/want A to/decide to/plan to/hope to/share A with/look after/sign up/check out/try to/get used to/in case of/be busy -ing/be crowded with/fall down/give back/go through/hang out/hear from/in need/lose weight/on sale/out of order/take turns/think over/write down",
  중3: "as a result/in order to/as long as/even though/even if/due to/lead to/result in/based on/deal with/focus on/be aware of/be responsible for/be likely to/be supposed to/be about to/be willing to/prevent / keep A from/provide A with/come up with/make up one's mind/make a difference/make an effort/pay attention to/play a role in/run out of/keep up with/look up to/end up/turn out/carry out/point out/break down/make fun of/in other words/on the other hand/in general/in particular/at risk/on purpose/by chance/in advance/as if/rather than/in spite of/along with/a variety of/the number of/the 비교급, the 비교급/It ~ that 강조 · 가주어/compared to/allow / enable A to/at a time/be concerned about/be related to/be similar to/catch up with/give A a hand/go well with/have trouble -ing/in charge of/in the long run/keep one's promise/look into/make use of/on average/once in a while/protect A from/put up with/remind A of/sooner or later/suffer from/take A for granted/take advantage of/turn A into/up to/with the help of/would rather",
} as const;

const value = (flag: string) => {
  const at = process.argv.indexOf(flag);
  return at < 0 ? null : process.argv[at + 1];
};
const texts: string[] = [];
for (const dir of readdirSync(LISTENING)) {
  if (!/^중[123]$/.test(dir.normalize("NFC"))) continue;
  for (const round of readdirSync(path.join(LISTENING, dir))) {
    const file = path.join(LISTENING, dir, round, "set.json");
    if (!existsSync(file)) continue;
    const { items } = JSON.parse(readFileSync(file, "utf8")) as {
      items: { sentences?: { en: string }[] }[];
    };
    for (const { sentences } of items)
      texts.push((sentences ?? []).map(({ en }) => en ?? "").join(" "));
  }
}
const listening = texts.length;
const ged = value("--ged");
if (ged)
  for (const name of readdirSync(ged)) {
    if (!/중등|중졸/.test(name.normalize("NFC"))) continue;
    const { status, stdout } = spawnSync(
      "pdftotext",
      [path.join(ged, name), "-"],
      {
        encoding: "utf8",
        maxBuffer: 1 << 26,
      },
    );
    if (status === 0) texts.push(...stdout.split(/\n\s*\d+\s*\.\s/));
  }
console.log(
  `대본 ${listening}개 · 검정고시 문항 ${texts.length - listening}개`,
);

const taken = new Set<string>();
const rows = Object.entries(CANDIDATES).flatMap(([grade, list]) =>
  list
    .split("/")
    .reduce<string[]>((all, part) => {
      // «prevent / keep A from» 은 이름 하나다 — 앞뒤에 빈칸이 있는 빗금은 가르지 않는다
      if (all.length && (part.startsWith(" ") || all.at(-1)!.endsWith(" ")))
        all[all.length - 1] += `/${part}`;
      else all.push(part);
      return all;
    }, [])
    .map((phrase) => {
      if (taken.has(phrase)) throw new Error(`두 번 적은 숙어: ${phrase}`);
      taken.add(phrase);
      return [
        phrase,
        grade,
        texts.filter((t) => hasPhrase(t, phrase)).length,
      ] as const;
    }),
);
for (const grade of ["중1", "중2", "중3"]) {
  const own = rows.filter((row) => row[1] === grade);
  console.log(
    `${grade} ${own.length}개 · 시험에서 본 것 ${own.filter((r) => r[2]).length}\n  본 것: ${own
      .filter((r) => r[2])
      .map(([p, , n]) => `${p} ${n}`)
      .join(" · ")}\n  못 본 것: ${own
      .filter((r) => !r[2])
      .map(([p]) => p)
      .join(" · ")}`,
  );
}
if (process.argv.includes("--write"))
  writeFileSync(
    OUT,
    `[\n${rows.map((row) => `  ${JSON.stringify(row)}`).join(",\n")}\n]\n`,
  );
