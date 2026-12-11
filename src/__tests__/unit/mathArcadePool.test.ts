// @vitest-environment node
// 수학 오락실의 재료 뽑기(`pool.ts`) — 개념 백지 은행의 ○× · 빈칸 문장을 «대단원 하나치의 재료»로 바꾼다.
// 실물 은행(`data/concept-blank`)으로는 «지금 은행에서 규칙이 지켜지는가»를, 손으로 만든 작은 은행으로는
// «규칙의 갈래 하나하나»를 잰다. 실물의 문항 수를 숫자로 박지 않는다 — 은행은 고쳐지고, 지킬 것은 규칙이다.
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type {
  ConceptBlankBank,
  ConceptEntry,
  OxItem,
} from "@/contracts/conceptBlank.contract";
import { joinBanks } from "@/lib/concept-blank/bank/plus";
import { BLANK_TREE, CONCEPT_BLANK_GRADES } from "@/lib/concept-blank/sections";
import {
  DEFAULT_ARCADE_CHAPTER,
  arcadeChapters,
  buildArcadePool,
  isArcadeChapter,
  stripNumbering,
} from "@/lib/math-arcade/pool";
import type { ArcadePool } from "@/lib/math-arcade/types";

/* ───────── 실물 은행 읽기 ───────── */

const PART_BY_GRADE: Readonly<Record<string, string>> = {
  초3: "e3",
  초4: "e4",
  초5: "e5",
  초6: "e6",
  중1: "m1",
  중2: "m2",
  중3: "m3",
};
const readPart = (part: string) =>
  JSON.parse(
    readFileSync(
      path.join(process.cwd(), "data/concept-blank", `${part}.json`),
      "utf8",
    ),
  ) as ConceptBlankBank;
const gradeBanks = new Map<string, ConceptBlankBank>();
/** 그 학년의 은행 — 기본 + 보강(서버의 `getConceptBlankGradeBank` 와 같은 이음). */
function gradeBank(grade: string): ConceptBlankBank {
  let bank = gradeBanks.get(grade);
  if (!bank) {
    const part = PART_BY_GRADE[grade];
    // 대단원 목록에 새 학년이 끼면 «undefined.json 이 없다» 가 아니라 이 말로 운다 — 위 표에 그 학년의 파일을 더한다.
    if (!part)
      throw new Error(`이 시험이 은행 파일을 모르는 학년이다: ${grade}`);
    bank = joinBanks([readPart(part), readPart(`${part}plus`)]);
    gradeBanks.set(grade, bank);
  }
  return bank;
}

const NO_LIMIT = { truth: Infinity, cloze: Infinity };
const tight = (text: string) => text.replace(/\s+/g, "");
const HANGUL_WORD = /^[가-힣]{2,7}$/;
const HANGUL_PHRASE = /^[가-힣]+(?:\s+[가-힣]+)*$/;
const countBy = (keys: readonly string[]) => {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
};

/** 빈칸 재료가 지켜야 하는 것 — 어긴 줄을 글로 돌려준다(전수에서 무엇이 어겼는지 보이게). */
function clozeViolations(pool: ArcadePool): string[] {
  const out: string[] = [];
  for (const item of pool.cloze) {
    const outside = tight(item.before + item.after);
    const say = (what: string) =>
      out.push(`${pool.chapterKey} ${item.id}: ${what}`);
    if (!HANGUL_WORD.test(item.answer))
      say(`답이 한글 2~7자가 아니다 «${item.answer}»`);
    if (outside.includes(item.answer)) say(`답이 문장에 보인다`);
    if (item.accepted[0] !== item.answer) say(`대표 답이 맨 앞이 아니다`);
    if (item.accepted.some((answer) => !HANGUL_PHRASE.test(answer)))
      say(`인정 답에 한글 · 공백이 아닌 것이 있다`);
    if (new Set(item.accepted.map(tight)).size !== item.accepted.length)
      say(`인정 답이 겹친다`);
    if (
      item.accepted.some((answer) => tight(item.label).includes(tight(answer)))
    )
      say(`딱지 «${item.label}» 가 답을 품는다`);
    for (const side of [item.before, item.after]) {
      if (side.includes("$$")) say(`수식이 맞닿아 $$ 가 생겼다`);
      if ((side.match(/\$/g) ?? []).length % 2 !== 0)
        say(`수식이 안 닫힌 채 잘렸다`);
    }
  }
  return out;
}

/* ───────── 실물 — 기본 대단원 ───────── */

describe("실물 은행 — 초5 «약수와 배수»", () => {
  const bank = gradeBank("초5");
  const prefix = `${DEFAULT_ARCADE_CHAPTER}::`;
  const pool = buildArcadePool(bank, DEFAULT_ARCADE_CHAPTER);
  const whole = buildArcadePool(bank, DEFAULT_ARCADE_CHAPTER, NO_LIMIT);
  const oxInChapter = bank.ox.filter((row) => row.section.startsWith(prefix));
  const conceptsInChapter = bank.concepts.filter((row) =>
    row.section.startsWith(prefix),
  );
  const oxById = new Map(bank.ox.map((row) => [row.id, row]));
  const conceptById = new Map(bank.concepts.map((row) => [row.id, row]));

  it("머리 — 열쇠 · 학년 · 번호 뗀 대단원 이름", () => {
    expect(pool.chapterKey).toBe("초5::1-2 약수와 배수");
    expect(pool.grade).toBe("초5");
    expect(pool.chapterTitle).toBe("약수와 배수");
  });

  it("한 판(10개)을 채울 재료가 있다", () => {
    expect(pool.truth.length).toBeGreaterThanOrEqual(10);
    expect(pool.cloze.length).toBeGreaterThanOrEqual(10);
  });

  it("○× 는 은행의 줄 그대로다 — 딱지는 번호 뗀 소단원 이름", () => {
    // 한도를 풀면 그 대단원의 ○× 가 하나도 빠지지 않는다.
    expect(whole.truth.map((item) => item.id).sort()).toEqual(
      oxInChapter.map((row) => row.id).sort(),
    );
    for (const item of whole.truth) {
      const row = oxById.get(item.id)!;
      expect(item).toEqual({
        id: row.id,
        label: stripNumbering(row.section.slice(prefix.length)),
        statement: row.statement,
        answer: row.answer,
        why: row.why,
      });
    }
    expect(new Set(whole.truth.map((item) => item.label))).toEqual(
      new Set([
        "약수와 배수",
        "약수와 배수의 관계",
        "공약수와 최대공약수",
        "최대공약수 구하는 방법",
        "공배수와 최소공배수",
        "최소공배수 구하는 방법",
      ]),
    );
  });

  it("다른 대단원의 것이 섞이지 않는다", () => {
    for (const item of whole.truth)
      expect(oxById.get(item.id)!.section.startsWith(prefix)).toBe(true);
    for (const item of whole.cloze)
      expect(conceptById.get(item.id)!.section.startsWith(prefix)).toBe(true);
    // 은행(학년 전체)에는 다른 대단원이 실제로 있다 — 거르는 일이 헛돌지 않았다.
    expect(bank.ox.length).toBeGreaterThan(oxInChapter.length);
    expect(bank.concepts.length).toBeGreaterThan(conceptsInChapter.length);
  });

  it("빈칸은 빈칸 문항이 있는 개념에서만, 개념마다 하나만 나온다", () => {
    const ids = whole.cloze.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids)
      expect(conceptById.get(id)!.clozeQuestion).toBeTruthy();
  });

  it("빈칸의 답은 한글 2 ~ 7자이고 문장에 보이지 않으며, 딱지도 답을 품지 않는다", () => {
    expect(clozeViolations(whole)).toEqual([]);
  });

  it("앞 글 + 답 + 뒤 글은 은행의 빈칸 문장과 같은 글이다 — 빈칸 표시만 걷혔다", () => {
    // 맞닿은 수식은 한 수식으로 붙여 내므로 공백 · `$` · 괄호를 지우고 글자만 맞대 본다.
    const letters = (text: string) => text.replace(/[\s${}]/g, "");
    for (const item of whole.cloze) {
      const question = conceptById.get(item.id)!.clozeQuestion!;
      expect(letters(item.before + item.answer + item.after)).toBe(
        letters(question.sentence),
      );
    }
  });

  it("기본 한도(○× 80 · 빈칸 60)를 넘지 않는다", () => {
    expect(pool.truth.length).toBe(Math.min(80, whole.truth.length));
    expect(pool.cloze.length).toBe(Math.min(60, whole.cloze.length));
    // 이 대단원은 두 한도에 모두 걸린다 — 아래 «고르게» 시험이 빈 시험이 아니다.
    expect(whole.truth.length).toBeGreaterThan(80);
    expect(whole.cloze.length).toBeGreaterThan(60);
  });

  /** 한도에 걸린 재료가 소단원에 고르게 퍼졌는가 — `sectionOf` 는 재료 id 의 소단원. */
  function expectEven(
    limited: readonly { id: string }[],
    full: readonly { id: string }[],
    sectionOf: (id: string) => string,
  ) {
    const got = countBy(limited.map((item) => sectionOf(item.id)));
    const all = countBy(full.map((item) => sectionOf(item.id)));
    // 모든 소단원이 들어간다.
    expect([...got.keys()].sort()).toEqual([...all.keys()].sort());
    // 재료가 남은 소단원끼리는 1개 넘게 벌어지지 않는다. 다 쓴 소단원은 가장 많은 쪽보다 많을 수 없다.
    const most = Math.max(...got.values());
    for (const [section, available] of all) {
      const mine = got.get(section)!;
      if (mine < available) expect(most - mine).toBeLessThanOrEqual(1);
      expect(mine).toBeLessThanOrEqual(most);
    }
    // 소단원 안에서는 은행 차례 — 앞에서부터 뽑는다.
    for (const section of all.keys()) {
      const mine = limited.filter((item) => sectionOf(item.id) === section);
      const theirs = full.filter((item) => sectionOf(item.id) === section);
      expect(mine.map((item) => item.id)).toEqual(
        theirs.slice(0, mine.length).map((item) => item.id),
      );
    }
  }

  it("한도에 걸려도 모든 소단원이 고르게 들어간다", () => {
    const oxSection = (id: string) => oxById.get(id)!.section;
    const conceptSection = (id: string) => conceptById.get(id)!.section;
    expectEven(pool.truth, whole.truth, oxSection);
    expectEven(pool.cloze, whole.cloze, conceptSection);
    // 더 좁은 한도에서도 같다.
    const narrow = buildArcadePool(bank, DEFAULT_ARCADE_CHAPTER, {
      truth: 12,
      cloze: 7,
    });
    expect(narrow.truth).toHaveLength(12);
    expect(narrow.cloze).toHaveLength(7);
    expectEven(narrow.truth, whole.truth, oxSection);
    expectEven(narrow.cloze, whole.cloze, conceptSection);
    expect([
      ...countBy(narrow.truth.map((i) => oxSection(i.id))).values(),
    ]).toEqual([2, 2, 2, 2, 2, 2]);
  });

  it("한도를 푼 재료의 소단원 안 차례는 은행 차례다", () => {
    for (const section of new Set(oxInChapter.map((row) => row.section))) {
      expect(
        whole.truth
          .filter((item) => oxById.get(item.id)!.section === section)
          .map((item) => item.id),
      ).toEqual(
        oxInChapter
          .filter((row) => row.section === section)
          .map((row) => row.id),
      );
    }
  });
});

/* ───────── 실물 — 전수 ───────── */

describe("실물 은행 — 일곱 학년의 모든 대단원", () => {
  const chapters = arcadeChapters().flatMap((grade) => grade.chapters);
  // 재료는 시험이 돌 때 뽑는다 — 시험을 모으는 중에 던지면 이 파일의 시험이 하나도 서지 않아, 무엇이 어겼는지가 가려진다.
  let pools: ArcadePool[] = [];
  beforeAll(() => {
    pools = chapters.map((chapter) =>
      buildArcadePool(gradeBank(chapter.grade), chapter.key, NO_LIMIT),
    );
  });

  it("어느 대단원에서나 한 판을 열 수 있다 — ○× 10개 · 한글 빈칸 9개 이상", () => {
    // 대단원 목록이 비면 아래 전수 시험이 모두 빈 시험이 된다.
    expect(pools).toHaveLength(72);
    const short = pools
      .filter((pool) => pool.truth.length < 10 || pool.cloze.length < 9)
      .map(
        (pool) =>
          `${pool.chapterKey}: ○× ${pool.truth.length} · 빈칸 ${pool.cloze.length}`,
      );
    expect(short).toEqual([]);
  });

  it("빈칸 규칙이 전수에서 지켜진다 — 답의 꼴 · 문장과 딱지에 답 없음 · 수식 이음매", () => {
    expect(pools.flatMap(clozeViolations)).toEqual([]);
  });

  it("머리가 열쇠와 맞고 id 가 겹치지 않는다", () => {
    pools.forEach((pool, index) => {
      const chapter = chapters[index]!;
      expect(pool.chapterKey).toBe(chapter.key);
      expect(pool.grade).toBe(chapter.grade);
      expect(pool.chapterTitle).toBe(chapter.title);
      for (const list of [pool.truth, pool.cloze]) {
        const ids = list.map((item) => item.id);
        expect(new Set(ids).size).toBe(ids.length);
      }
    });
  });

  it("○× 는 그 학년 은행의 것이 하나도 빠지거나 겹치지 않고 대단원으로 갈린다", () => {
    for (const grade of CONCEPT_BLANK_GRADES) {
      const mine = pools
        .filter((pool) => pool.grade === grade)
        .flatMap((pool) => pool.truth.map((item) => item.id));
      expect(mine.sort()).toEqual(
        gradeBank(grade)
          .ox.map((row) => row.id)
          .sort(),
      );
    }
  });
});

/* ───────── 이름 · 대단원 목록 ───────── */

describe("stripNumbering — 이름 앞의 번호를 뗀다", () => {
  it.each([
    ["1-2-1 약수와 배수", "약수와 배수"],
    ["1-2 약수와 배수", "약수와 배수"],
    ["1. 소인수분해", "소인수분해"],
    ["10. 확률", "확률"],
    ["소수와 거듭제곱", "소수와 거듭제곱"],
    // 번호 뒤 이름이 수로 시작해도 번호만 뗀다.
    ["1-5-1 1cm보다 작은 단위", "1cm보다 작은 단위"],
    ["1-1-1 1000이 10개인 수 알아보기", "1000이 10개인 수 알아보기"],
    ["2-1-1 (세 자리 수)×(한 자리 수) (1)", "(세 자리 수)×(한 자리 수) (1)"],
    // 번호 꼴이 아닌 수는 이름의 일부다.
    ["1000이 10개인 수 알아보기", "1000이 10개인 수 알아보기"],
    ["3 더하기", "3 더하기"],
    ["1.5배 알아보기", "1.5배 알아보기"],
    ["", ""],
  ])("%s → %s", (title, expected) => {
    expect(stripNumbering(title)).toBe(expected);
  });
});

describe("arcadeChapters — 고를 수 있는 대단원", () => {
  const grades = arcadeChapters();
  const all = grades.flatMap((grade) => grade.chapters);

  it("개념 백지 은행이 채우는 일곱 학년을 교육과정 차례로 낸다", () => {
    expect(grades.map((grade) => grade.grade)).toEqual([
      ...CONCEPT_BLANK_GRADES,
    ]);
    expect(grades.map((grade) => grade.grade)).toEqual([
      "초3",
      "초4",
      "초5",
      "초6",
      "중1",
      "중2",
      "중3",
    ]);
  });

  it("대단원은 소단원 나무의 것 그대로, 같은 차례다", () => {
    for (const grade of grades) {
      const tree = BLANK_TREE.find((node) => node.grade === grade.grade)!;
      expect(grade.chapters.map((chapter) => chapter.key)).toEqual(
        tree.chapters.map((chapter) => chapter.key),
      );
      for (const chapter of grade.chapters) {
        expect(chapter.grade).toBe(grade.grade);
        expect(chapter.key).toBe(`${grade.grade}::${chapter.raw}`);
        expect(chapter.title).toBe(stripNumbering(chapter.raw));
      }
    }
    expect(all).toHaveLength(72);
  });

  it("초5 에는 대단원이 12개이고 기본 대단원이 그 안에 있다", () => {
    const e5 = grades.find((grade) => grade.grade === "초5")!;
    expect(e5.chapters).toHaveLength(12);
    expect(e5.chapters).toContainEqual({
      key: DEFAULT_ARCADE_CHAPTER,
      grade: "초5",
      title: "약수와 배수",
      raw: "1-2 약수와 배수",
    });
    expect(DEFAULT_ARCADE_CHAPTER).toBe("초5::1-2 약수와 배수");
  });

  it("중등 대단원은 «1. » 꼴 번호를 뗀다", () => {
    expect(all).toContainEqual({
      key: "중1::1. 소인수분해",
      grade: "중1",
      title: "소인수분해",
      raw: "1. 소인수분해",
    });
  });

  it("부를 때마다 새 목록이다 — 받은 쪽이 고쳐도 다음 부름이 달라지지 않는다", () => {
    const first = arcadeChapters();
    first[0]!.chapters.length = 0;
    first.length = 0;
    expect(arcadeChapters().flatMap((grade) => grade.chapters)).toHaveLength(
      72,
    );
  });

  it("isArcadeChapter — 목록에 있는 열쇠만 참", () => {
    expect(isArcadeChapter(DEFAULT_ARCADE_CHAPTER)).toBe(true);
    for (const chapter of all) expect(isArcadeChapter(chapter.key)).toBe(true);
    // 은행이 안 채우는 학년 · 없는 단원 · 소단원 열쇠 · 빈 글.
    expect(isArcadeChapter("초1::1-1 9까지의 수")).toBe(false);
    expect(isArcadeChapter("초5::9-9 없는 단원")).toBe(false);
    expect(
      isArcadeChapter(`${DEFAULT_ARCADE_CHAPTER}::1-2-1 약수와 배수`),
    ).toBe(false);
    expect(isArcadeChapter("")).toBe(false);
  });
});

/* ───────── 손으로 만든 작은 은행 ───────── */

const CHAPTER = "초5::1-2 약수와 배수";
const S1 = `${CHAPTER}::1-2-1 약수와 배수`;
const S2 = `${CHAPTER}::1-2-2 약수와 배수의 관계`;
const S3 = `${CHAPTER}::1-2-3 공약수와 최대공약수`;
const S4 = `${CHAPTER}::1-2-4 최대공약수 구하는 방법`;
const S5 = `${CHAPTER}::1-2-5 공배수와 최소공배수`;

const bankOf = (parts: Partial<ConceptBlankBank>): ConceptBlankBank => ({
  concepts: [],
  ox: [],
  apply: [],
  figures: [],
  ...parts,
});
const concept = (
  id: string,
  section: string,
  sentence: string | null,
  acceptedAnswers: string[][] = [],
): ConceptEntry => ({
  id,
  section,
  term: "시험 용어",
  kind: "정의",
  level: "하",
  definition: "시험이 읽지 않는 {뜻 문장}이다.",
  clozeQuestion: sentence === null ? null : { sentence, acceptedAnswers },
});
const ox = (id: string, section: string, answer = true): OxItem => ({
  id,
  section,
  level: "하",
  statement: `${id} 의 문장`,
  answer,
  why: `${id} 의 까닭`,
});
/** 개념 하나짜리 은행의 빈칸 재료. */
const clozeOf = (entry: ConceptEntry) =>
  buildArcadePool(bankOf({ concepts: [entry] }), CHAPTER).cloze;

describe("과녁 빈칸 고르기", () => {
  it("대표 답이 한글 2 ~ 7자인 첫 빈칸이 과녁이다 — 앞의 수식 빈칸은 답으로 채운다", () => {
    const [item] = clozeOf(
      concept(
        "c1",
        S4,
        "{$12$}와 $18$을 모두 나누어떨어지게 하는 수를 두 수의 {공약수}라고 하고, 그중 가장 큰 수는 {$6$}이다.",
        [["$12$"], ["공약수", "공통인 약수"], ["$6$"]],
      ),
    );
    expect(item).toEqual({
      id: "c1",
      // 소단원 이름 «최대공약수 구하는 방법» 이 답 «공약수» 를 품어 대단원 이름으로 내려앉았다.
      label: "약수와 배수",
      before: "$12$와 $18$을 모두 나누어떨어지게 하는 수를 두 수의 ",
      after: "라고 하고, 그중 가장 큰 수는 $6$이다.",
      answer: "공약수",
      accepted: ["공약수", "공통인 약수"],
    });
  });

  it("한 글자 · 여덟 글자 · 띄어 쓴 말 · 수가 섞인 말은 과녁이 아니다", () => {
    const [item] = clozeOf(
      concept(
        "c1",
        S4,
        "{곱}은 {괄호 안}부터 {가나다라마바사아} 차례로, {$2$배}로 {두배} 늘린 뒤 {곱한다}.",
        [
          ["곱"],
          ["괄호 안"],
          ["가나다라마바사아"],
          ["$2$배"],
          ["두배", "2배"],
          ["곱한다"],
        ],
      ),
    );
    // «두배» 가 첫 한글 2 ~ 7자 빈칸이다. 인정 답 가운데 수가 섞인 «2배» 는 이 게임에서 받지 않는다.
    expect(item!.answer).toBe("두배");
    expect(item!.accepted).toEqual(["두배"]);
    expect(item!.before).toBe(
      "곱은 괄호 안부터 가나다라마바사아 차례로, $2$배로 ",
    );
    expect(item!.after).toBe(" 늘린 뒤 곱한다.");
  });

  it("일곱 글자까지는 과녁이다", () => {
    const [item] = clozeOf(
      concept("c1", S4, "나머지가 $0$이면 {나누어떨어진다}고 한다.", [
        ["나누어떨어진다"],
      ]),
    );
    expect(item!.answer).toBe("나누어떨어진다");
  });

  it("답이 빈칸 밖의 글에 보이면 그 빈칸을 건너뛰고 다음 한글 빈칸을 본다", () => {
    const [item] = clozeOf(
      concept("c1", S4, "$12$의 약수 가운데 가장 큰 {약수}는 {자신}이다.", [
        ["약수"],
        ["자신"],
      ]),
    );
    expect(item!.answer).toBe("자신");
    // 건너뛴 빈칸은 다른 빈칸처럼 답으로 채워진다.
    expect(item!.before).toBe("$12$의 약수 가운데 가장 큰 약수는 ");
    expect(item!.after).toBe("이다.");
  });

  it("띄어쓰기만 다르게 보여도 보이는 것이다 — 공백을 지우고 견준다", () => {
    const withSentence = (sentence: string) =>
      clozeOf(concept("c1", S4, sentence, [["자연수"]]));
    expect(withSentence("어떤 자연 수를 나누는 {자연수}가 있다.")).toEqual([]);
    // 대조 — 앞의 «자연 수» 만 걷으면 과녁이 된다.
    expect(withSentence("어떤 수를 나누는 {자연수}가 있다.")).toHaveLength(1);
  });

  it("다른 빈칸에 채운 답 때문에 보이는 것도 보이는 것이다", () => {
    const withSecond = (second: string) =>
      clozeOf(
        concept(
          "c1",
          S4,
          `$6$의 {배수}는 끝없이 많고, $12$는 $6$의 {${second}}이다.`,
          [["배수"], [second]],
        ),
      );
    // 두 빈칸의 답이 같다 — 어느 쪽을 과녁으로 삼아도 다른 쪽에 답이 적힌다.
    expect(withSecond("배수")).toEqual([]);
    // 대조 — 둘째 빈칸의 답이 다르면 첫 빈칸이 과녁이다.
    expect(withSecond("두 배").map((item) => item.answer)).toEqual(["배수"]);
  });

  it("맞는 빈칸이 없는 개념 · 빈칸 문항이 없는 개념은 뺀다", () => {
    const pool = buildArcadePool(
      bankOf({
        concepts: [
          concept("only-math", S4, "$3\\times4=$ {$12$}이다.", [["$12$"]]),
          concept("excluded", S4, null),
          { ...concept("old", S4, null), clozeQuestion: undefined },
          concept("kept", S4, "$3$은 $12$의 {약수}이다.", [["약수"]]),
        ],
      }),
      CHAPTER,
    );
    expect(pool.cloze.map((item) => item.id)).toEqual(["kept"]);
  });

  it("대표 답은 인정 답의 첫째다 — 문장에 적힌 낱말과 달라도 그것으로 묻고 채운다", () => {
    const pool = buildArcadePool(
      bankOf({
        concepts: [
          concept("target", S4, "공약수를 모두 {곱해서 얻은} 수이다.", [
            ["곱한", "곱해서 얻은"],
          ]),
          concept(
            "filled",
            S4,
            "반지름이 $r$인 구의 부피는 {$\\frac{4}{3}\\pi$}에 $r$을 세 번 {곱한} 값이다.",
            [["$\\frac43\\pi$", "$\\frac{4}{3}\\pi$"], ["곱한"]],
          ),
        ],
      }),
      CHAPTER,
    );
    expect(pool.cloze[0]).toMatchObject({
      answer: "곱한",
      accepted: ["곱한", "곱해서 얻은"],
      before: "공약수를 모두 ",
      after: " 수이다.",
    });
    expect(pool.cloze[1]!.before).toBe(
      "반지름이 $r$인 구의 부피는 $\\frac43\\pi$에 $r$을 세 번 ",
    );
  });
});

describe("답을 채운 문장", () => {
  it("채운 수식이 앞뒤 수식과 맞닿으면 한 수식으로 붙인다 — `$$` 를 남기지 않는다", () => {
    const [item] = clozeOf(
      concept(
        "c1",
        S4,
        "$35=7\\times${$5$}이므로 $35$는 $7$의 {배수}이고, 끈의 길이는 {$6$}$\\,\\mathrm{cm}$이다.",
        [["$5$"], ["배수"], ["$6$"]],
      ),
    );
    expect(item!.before).toBe("$35=7\\times 5$이므로 $35$는 $7$의 ");
    expect(item!.after).toBe("이고, 끈의 길이는 $6 \\,\\mathrm{cm}$이다.");
  });

  it("띄어 쓴 수식은 그대로 둔다", () => {
    const [item] = clozeOf(
      concept("c1", S4, "$27=3\\times$ {$9$}에서 $3$은 $27$의 {약수}이다.", [
        ["$9$"],
        ["약수"],
      ]),
    );
    expect(item!.before).toBe("$27=3\\times$ $9$에서 $3$은 $27$의 ");
  });

  it("과녁 앞뒤의 띄어쓰기를 다듬지 않는다 — 화면이 빈칸을 그 자리에 끼운다", () => {
    const [item] = clozeOf(
      concept("c1", S4, "두 수의 공통인 배수 가운데 가장 {작은} 수", [
        ["작은"],
      ]),
    );
    expect(item!.before).toBe("두 수의 공통인 배수 가운데 가장 ");
    expect(item!.after).toBe(" 수");
  });
});

describe("인정 답", () => {
  it("한글 · 공백만으로 된 것만, 띄어쓰기만 다른 것은 하나로", () => {
    const [item] = clozeOf(
      concept("c1", S4, "나머지가 $0$이면 {나누어떨어진다}고 한다.", [
        [
          "나누어떨어진다",
          "나누어 떨어진다",
          "나머지가 $0$이다",
          "나머지가 없다",
          "나누어떨어진다",
          "0이 남는다",
        ],
      ]),
    );
    expect(item!.accepted).toEqual(["나누어떨어진다", "나머지가 없다"]);
  });

  it("앞뒤 공백은 걷고 본다 — 은행이 문장의 핵심어(`{ 약수 }`)를 그렇게 읽는다", () => {
    const [item] = clozeOf(
      concept("c1", S4, "$3$은 $12$의 { 약수 }이고 $12$는 $3$의 {배수}이다.", [
        [" 약수", "나누는 수 ", "약수 "],
        ["배수 "],
      ]),
    );
    expect(item).toMatchObject({
      answer: "약수",
      accepted: ["약수", "나누는 수"],
      before: "$3$은 $12$의 ",
      after: "이고 $12$는 $3$의 배수이다.",
    });
  });

  it("인정 답이 비어 있어도 대표 답은 들어 있다 — 문장의 핵심어로 묻고, 그것을 받고, 딱지에서도 가린다", () => {
    // 소단원 «최대공약수 구하는 방법» 도 대단원 «약수와 배수» 도 «약수» 를 품는다.
    const expected = { answer: "약수", accepted: ["약수"], label: "" };
    const withAnswers = (acceptedAnswers: string[][]) =>
      clozeOf(concept("c1", S4, "$3$은 $12$의 {약수}이다.", acceptedAnswers));
    expect(withAnswers([])[0]).toMatchObject(expected);
    // 공백뿐인 인정 답은 없는 것과 같다.
    expect(withAnswers([[" "]])[0]).toMatchObject(expected);
  });
});

describe("딱지 — 답을 품지 않는 이름까지 내려앉는다", () => {
  const labelOf = (section: string, accepted: string[]) =>
    clozeOf(
      concept("c1", section, `이 문장의 빈칸은 {${accepted[0]}}이다.`, [
        accepted,
      ]),
    )[0]!.label;

  it("소단원 이름이 답을 품지 않으면 번호 뗀 소단원 이름", () => {
    expect(labelOf(S4, ["배수"])).toBe("최대공약수 구하는 방법");
  });

  it("소단원 이름이 답을 품으면 번호 뗀 대단원 이름", () => {
    expect(labelOf(S3, ["공약수"])).toBe("약수와 배수");
    expect(labelOf(S5, ["최소공배수"])).toBe("약수와 배수");
  });

  it("대단원 이름도 답을 품으면 빈 글", () => {
    expect(labelOf(S1, ["약수"])).toBe("");
    expect(labelOf(S3, ["약수"])).toBe("");
    expect(labelOf(S2, ["배수"])).toBe("");
  });

  it("대표 답이 아닌 인정 답을 품어도, 띄어쓰기가 달라도 품은 것이다", () => {
    // «공 배수» 는 공백을 지우면 소단원 이름 «공배수와 최소공배수» 안에 있다.
    expect(labelOf(S5, ["겹치는", "공 배수"])).toBe("약수와 배수");
  });

  it("이 게임이 받지 않는 인정 답(한글이 아닌 것)을 품어도 내려앉는다 — 딱지가 답을 귀띔하면 안 된다", () => {
    const chapter = "초3::1-5 길이와 시간";
    const [item] = buildArcadePool(
      bankOf({
        concepts: [
          concept(
            "c1",
            `${chapter}::1-5-1 1cm보다 작은 단위`,
            "$1\\,\\mathrm{m}$를 $100$칸으로 똑같이 나눈 한 칸의 길이를 $1$ {센티미터}라고 한다.",
            [["센티미터", "cm"]],
          ),
        ],
      }),
      chapter,
    ).cloze;
    // 소단원 이름 «1cm보다 작은 단위» 가 «cm» 를 품는다 → 대단원 이름.
    expect(item!.label).toBe("길이와 시간");
    expect(item!.accepted).toEqual(["센티미터"]);
  });
});

describe("대단원으로 거르기", () => {
  it("열쇠 + «::» 로 시작하는 소단원만 쓴다 — 이름이 앞부분만 같은 대단원은 남이다", () => {
    const pool = buildArcadePool(
      bankOf({
        ox: [
          ox("mine", S1),
          ox("longer-name", `${CHAPTER}의 활용::1-9-1 약수와 배수`),
          ox(
            "other-chapter",
            "초5::1-3 대응 관계::1-3-1 두 양 사이의 대응 관계",
          ),
          ox("other-grade", "초4::1-2 약수와 배수::1-2-1 약수와 배수"),
        ],
        concepts: [
          concept("mine", S4, "$3$은 $12$의 {약수}이다.", [["약수"]]),
          concept(
            "other",
            "초5::1-3 대응 관계::1-3-1 두 양 사이의 대응 관계",
            "$3$은 $12$의 {약수}이다.",
            [["약수"]],
          ),
        ],
      }),
      CHAPTER,
    );
    expect(pool.truth.map((item) => item.id)).toEqual(["mine"]);
    expect(pool.cloze.map((item) => item.id)).toEqual(["mine"]);
  });

  it("재료가 없는 열쇠는 빈 재료 — 머리는 열쇠에서 읽는다(던지지 않는다)", () => {
    expect(buildArcadePool(bankOf({}), "중1::1. 소인수분해")).toEqual({
      chapterKey: "중1::1. 소인수분해",
      grade: "중1",
      chapterTitle: "소인수분해",
      truth: [],
      cloze: [],
    });
    expect(buildArcadePool(bankOf({}), "열쇠가 아닌 글")).toEqual({
      chapterKey: "열쇠가 아닌 글",
      grade: "",
      chapterTitle: "",
      truth: [],
      cloze: [],
    });
  });
});

describe("한도 — 소단원마다 돌아가며", () => {
  // 은행에 적힌 차례는 S3 → S1 → S2 다. 돌아가는 차례는 교육과정 차례(S1 → S2 → S3)다.
  const rows = [
    ...["c1", "c2", "c3", "c4"].map((id) => ox(`s3-${id}`, S3)),
    ...["a1", "a2", "a3", "a4", "a5"].map((id) => ox(`s1-${id}`, S1)),
    ...["b1", "b2"].map((id) => ox(`s2-${id}`, S2)),
  ];
  const truthIds = (limit?: number) =>
    buildArcadePool(
      bankOf({ ox: rows }),
      CHAPTER,
      limit === undefined ? undefined : { truth: limit },
    ).truth.map((item) => item.id);

  it("한 바퀴에 소단원마다 하나씩, 소단원 안에서는 은행 차례대로", () => {
    expect(truthIds(6)).toEqual([
      "s1-a1",
      "s2-b1",
      "s3-c1",
      "s1-a2",
      "s2-b2",
      "s3-c2",
    ]);
  });

  it("다 쓴 소단원은 건너뛰고 남은 소단원에서 채운다", () => {
    expect(truthIds(9)).toEqual([
      "s1-a1",
      "s2-b1",
      "s3-c1",
      "s1-a2",
      "s2-b2",
      "s3-c2",
      "s1-a3",
      "s3-c3",
      "s1-a4",
    ]);
  });

  it("한도가 재료보다 크면 전부 — 차례는 같은 «돌아가며» 다", () => {
    expect(truthIds()).toHaveLength(11);
    expect(truthIds().slice(0, 9)).toEqual(truthIds(9));
    expect(truthIds(Infinity)).toEqual(truthIds());
  });

  it("한도가 소단원 수보다 작으면 앞 소단원부터", () => {
    expect(truthIds(2)).toEqual(["s1-a1", "s2-b1"]);
  });

  it("0 이하의 한도는 빈 재료, 소수 한도는 내림", () => {
    expect(truthIds(0)).toEqual([]);
    expect(truthIds(-3)).toEqual([]);
    expect(truthIds(2.9)).toEqual(["s1-a1", "s2-b1"]);
  });

  it("한도는 ○× 와 빈칸에 따로 걸린다", () => {
    const pool = buildArcadePool(
      bankOf({
        ox: rows,
        concepts: [
          concept("k1", S4, "$3$은 $12$의 {약수}이다.", [["약수"]]),
          concept("k2", S4, "$12$는 $3$의 {배수}이다.", [["배수"]]),
          concept("k3", S5, "$12$는 $3$과 $4$의 {공배수}이다.", [["공배수"]]),
        ],
      }),
      CHAPTER,
      { cloze: 2 },
    );
    expect(pool.truth).toHaveLength(11);
    // 빈칸도 소단원마다 돌아가며 — S4 의 둘째(k2)가 아니라 S5 의 첫째(k3)가 들어온다.
    expect(pool.cloze.map((item) => item.id)).toEqual(["k1", "k3"]);
  });

  it("나무에 없는 소단원은 아는 소단원 뒤에, 은행에 처음 나온 차례로 돈다", () => {
    const pool = buildArcadePool(
      bankOf({
        ox: [
          ox("x1", `${CHAPTER}::9-9-9 나무에 없는 소단원`),
          ox("y1", `${CHAPTER}::9-9-8 또 없는 소단원`),
          ox("a1", S1),
        ],
      }),
      CHAPTER,
    );
    expect(pool.truth.map((item) => item.id)).toEqual(["a1", "x1", "y1"]);
    expect(pool.truth.map((item) => item.label)).toEqual([
      "약수와 배수",
      "나무에 없는 소단원",
      "또 없는 소단원",
    ]);
  });
});

describe("순수 함수", () => {
  it("받은 은행을 고치지 않는다", () => {
    const deepFreeze = <T>(value: T): T => {
      if (value && typeof value === "object") {
        Object.values(value).forEach(deepFreeze);
        Object.freeze(value);
      }
      return value;
    };
    const bank = deepFreeze(
      bankOf({
        ox: [ox("o1", S1), ox("o2", S3)],
        concepts: [
          concept("c1", S4, "{$12$}는 $3$의 {배수}이다.", [["$12$"], ["배수"]]),
        ],
      }),
    );
    const first = buildArcadePool(bank, CHAPTER);
    expect(buildArcadePool(bank, CHAPTER)).toEqual(first);
    expect(first.truth).toHaveLength(2);
    expect(first.cloze).toHaveLength(1);
  });
});
