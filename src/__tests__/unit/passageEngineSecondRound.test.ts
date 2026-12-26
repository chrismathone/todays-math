/** 지문 엔진의 둘째 바퀴(7묶음부터) — 얇은 유형을 더 내고, 아직 안 나온 낱말을 먼저 건네고, 정답 자리를 유형마다 고르게 한다. */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { planBatch, type UnitSlot } from "@/lib/english/passage-engine/plan";
import {
  scenarioPrompt,
  writerPrompt,
} from "@/lib/english/passage-engine/prompt";
import {
  FIRST_ROUND,
  freshIn,
  UNMET,
} from "@/lib/english/passage-engine/rounds";
import {
  HIGH_GRADES,
  isOpen,
  MIDDLE_GRADES,
  PASSAGE_GRADES,
  topicOf,
  type PassageGrade,
  type PassageType,
} from "@/lib/english/passage-engine/types";

const round = (grade: PassageGrade, from = 7, to = 12) =>
  Array.from({ length: to - from + 1 }, (_, i) => planBatch(grade, from + i));
const questionsOf = (units: UnitSlot[]) => units.flatMap((u) => u.questions);
const countOf = (units: UnitSlot[], type: PassageType) =>
  ["low", "mid", "high"].map(
    (level) =>
      questionsOf(units).filter((q) => q.type === type && q.level === level)
        .length,
  );
const scenario = { id: "", situation: "글감", point: "생각", arc: "전개" };

describe("셋째 바퀴", () => {
  it.each([
    ["중1", "a129b125bd4f97f1"],
    ["중2", "d6f9dc280fb38d54"],
    ["중3", "50f97c46da9a275f"],
    ["고1", "1c75fb88b01414df"],
    ["고2", "14450f4b62e0eced"],
    ["고3", "038733926aa89b52"],
  ] as const)("%s 의 1 ~ 12묶음 배정을 보존한다", (grade, digest) => {
    expect(
      createHash("sha256")
        .update(JSON.stringify(round(grade, 1, 12)))
        .digest("hex")
        .slice(0, 16),
    ).toBe(digest);
  });

  it.each(HIGH_GRADES)(
    "%s 는 13묶음부터 장문을 지키면서 골라 낼 자리를 채운다",
    (grade) => {
      for (const units of round(grade, 13, 18)) {
        const picked = units.filter(({ grouping }) => grouping !== "together");
        for (const type of [
          "vocabulary",
          "title",
          "detail",
          "reference",
        ] as const)
          expect(countOf(picked, type), type).toEqual([1, 1, 1]);
        expect(countOf(picked, "order")[0]).toBe(1);
        expect(
          units.filter(({ grouping }) => grouping === "together"),
        ).toHaveLength(4);
        for (const unit of units)
          for (const { type } of unit.questions)
            expect(() => topicOf(grade, type, unit.grammarTopic)).not.toThrow();
      }
    },
  );
});

describe("둘째 바퀴", () => {
  it("고등 함축 의미는 난이도마다 다섯 묶음에 정답 길이 다섯 자리를 한 번씩 준다", () => {
    for (const grade of HIGH_GRADES) {
      const lengths = new Map<string, number[]>();
      for (const slot of round(grade, 13, 17).flat()) {
        const question = slot.questions.find(
          ({ type }) => type === "implication",
        );
        const line = /함축 의미의 정답은 짧은 쪽부터 (\d)번째/.exec(
          writerPrompt(slot, scenario),
        );
        expect(!!line).toBe(!!question);
        if (question) {
          const ranks = lengths.get(question.level) ?? [];
          ranks.push(Number(line![1]));
          lengths.set(question.level, ranks);
        }
      }
      expect(lengths.size).toBe(3);
      for (const ranks of lengths.values())
        expect(ranks.sort()).toEqual([1, 2, 3, 4, 5]);
    }
  });
  it.each([
    ["중1", "50e5d700736ce728"],
    ["중2", "64aefa0265a83859"],
    ["중3", "c3257fbe916ba79c"],
    ["고1", "e5a61fb60b907d87"],
    ["고2", "94dc554c7748105a"],
    ["고3", "01e55e9a6e8752ae"],
  ] as const)(
    "%s 의 이미 지은 여섯 묶음은 배정이 한 글자도 안 바뀐다",
    (grade, digest) => {
      expect(FIRST_ROUND).toBe(6);
      const plans = round(grade, 1, 6);
      const topics = plans
        .flat()
        .flatMap((u) =>
          u.questions.map(({ type }) => topicOf(grade, type, u.grammarTopic)),
        );
      expect(
        createHash("sha256")
          .update(JSON.stringify([plans, topics]))
          .digest("hex")
          .slice(0, 16),
      ).toBe(digest);
    },
  );

  it("고등은 묶음마다 조건 영작 · 요약문 완성이 하 · 중 · 상으로 하나씩이고 나머지는 앞 바퀴와 같다", () => {
    for (const grade of HIGH_GRADES)
      for (const units of round(grade)) {
        expect(units).toHaveLength(40);
        expect(questionsOf(units)).toHaveLength(58);
        expect(countOf(units, "write_condition")).toEqual([1, 1, 1]);
        expect(countOf(units, "summary_writing")).toEqual([1, 1, 1]);
        for (const type of ["gist", "chart", "blank", "order"] as const)
          expect(countOf(units, type), type).toEqual([1, 1, 1]);
        // 앞의 서른여덟 칸은 자리마다 유형이 그대로다 — 고1 의 7 ~ 10묶음은 몇 편을 먼저 지어 두었다
        expect(
          units.slice(0, 38).map((u) => u.questions.map(({ type }) => type)),
        ).toEqual(
          planBatch(grade, 1).map((u) => u.questions.map(({ type }) => type)),
        );
        // 요약문 완성은 발문이 «두 글»이라 글 두 편에만 온다
        for (const unit of units)
          if (unit.questions.some(({ type }) => type === "summary_writing"))
            expect(unit.textCount).toBe(2);
      }
  });

  it("중등은 묶음마다 도표가 하 · 중 · 상으로 있고 요지 둘 · 요약문 완성 하나가 늘며, 중3 은 함축 의미도 셋이다", () => {
    for (const grade of MIDDLE_GRADES) {
      const batches = round(grade);
      for (const units of batches) {
        expect(countOf(units, "chart")).toEqual([1, 1, 1]);
        const gist = countOf(units, "gist");
        expect(gist.reduce((a, b) => a + b)).toBe(3);
        expect(Math.max(...gist)).toBe(1);
        expect(countOf(units, "summary_writing").reduce((a, b) => a + b)).toBe(
          2,
        );
        expect(countOf(units, "implication")).toEqual(
          grade === "중3" ? [1, 1, 1] : [0, 0, 0],
        );
      }
      expect(countOf(batches.flat(), "summary_writing")).toEqual([4, 4, 4]);
    }
  });

  it("정답 자리는 유형마다 고르다 — 한 바퀴를 모으면 다섯 자리의 차이가 하나를 넘지 않는다", () => {
    for (const grade of PASSAGE_GRADES) {
      const all = questionsOf(round(grade).flat());
      for (const type of new Set(all.map((q) => q.type))) {
        const own = all.filter((q) => q.type === type);
        if (isOpen(type)) {
          expect(own.every(({ answer }) => answer === 0)).toBe(true);
          continue;
        }
        const seats = [1, 2, 3, 4, 5].map(
          (n) => own.filter(({ answer }) => answer === n).length,
        );
        expect(
          Math.max(...seats) - Math.min(...seats),
          `${grade} ${type} ${seats}`,
        ).toBeLessThanOrEqual(1);
      }
    }
  });

  it("아직 안 나온 낱말 · 숙어를 글마다 섞어 건네고, 한 바퀴면 모두 세 번은 간다", () => {
    for (const grade of PASSAGE_GRADES) {
      const units = round(grade).flat();
      const given = new Map<string, number>();
      for (const { targetWords, targetPhrases } of units) {
        expect(new Set(targetWords).size).toBe(targetWords.length);
        expect(targetWords.length).toBeGreaterThanOrEqual(13);
        expect(new Set(targetPhrases).size).toBe(targetPhrases.length);
        for (const word of [...targetWords, ...targetPhrases])
          given.set(word, (given.get(word) ?? 0) + 1);
      }
      for (const word of [...UNMET[grade].words, ...UNMET[grade].phrases])
        expect(given.get(word) ?? 0, `${grade} ${word}`).toBeGreaterThanOrEqual(
          3,
        );
    }
  });
  it("안 나온 말이 몇 개뿐이어도 한 말을 되풀이해 건네지 않는다 — 중3 은 열 개라 한 묶음에 골프 글이 일곱 편이었다", () => {
    for (const grade of PASSAGE_GRADES) {
      const units = round(grade).flat();
      for (const kind of ["words", "phrases"] as const) {
        const times = new Map<string, number>();
        for (const unit of units)
          for (const one of freshIn(unit)[kind])
            times.set(one, (times.get(one) ?? 0) + 1);
        expect(
          Math.max(...times.values()),
          `${grade} ${kind}`,
        ).toBeLessThanOrEqual(6);
      }
      // 다 건넨 뒤에도 후보의 수는 줄지 않는다
      for (const { targetWords, targetPhrases } of units) {
        expect(targetWords.length).toBeGreaterThanOrEqual(13);
        expect(targetPhrases.length).toBeGreaterThanOrEqual(5);
      }
    }
    expect(
      round("중3", 9, 12)
        .flat()
        .flatMap((u) => freshIn(u).words),
    ).toEqual([]);
  });
  it("영국식 철자와 잘못 잘린 꼴 · 교실에 심을 까닭이 없는 말은 건네지 않는다", () => {
    const given = new Set(
      PASSAGE_GRADES.flatMap((grade) =>
        round(grade)
          .flat()
          .flatMap((u) => u.targetWords),
      ),
    );
    for (const word of "favour labour honour humour defence catalogue licence enrol technic advertize livingroom breast suck blonde behaviour theatre".split(
      " ",
    ))
      expect(given.has(word), word).toBe(false);
  });

  it("글감을 짤 때와 쓸 때 안 나온 말을 알려 준다 — 앞 바퀴의 지시문은 그대로다", () => {
    const [slot] = planBatch("고2", 7);
    const fresh = freshIn(slot);
    expect(fresh.words.length).toBeGreaterThanOrEqual(5);
    expect(scenarioPrompt([slot], [])).toContain(
      `되도록 살릴 말: ${fresh.words.join(", ")}`,
    );
    expect(writerPrompt(slot, scenario)).toContain(
      `이 가운데 아직 어느 글에도 안 나온 말: ${fresh.words.join(", ")}`,
    );
    const [first] = planBatch("고2", 6);
    expect(freshIn(first)).toEqual({ words: [], phrases: [] });
    expect(scenarioPrompt([first], [])).not.toContain("되도록 살릴 말");
    expect(writerPrompt(first, scenario)).not.toContain("안 나온 말");
  });
  it("이미 쓴 글감은 같은 학교급이면 생각까지, 다른 학교급이면 화제만 보인다", () => {
    const [slot] = planBatch("중1", 7);
    const said = scenarioPrompt(
      [slot],
      [
        { id: "중3-1-01", situation: "가 글감", point: "가 생각", arc: "" },
        { id: "고2-1-01", situation: "나 글감", point: "나 생각", arc: "" },
      ],
    );
    expect(said).toContain("- 가 글감 / 가 생각");
    expect(said).toContain("- 나 글감");
    expect(said).not.toContain("나 생각");
  });

  it("고등의 심경도 마음이 바뀌는 방향을 배정한다 — 맡겨 두면 넷에 하나가 «→ relieved» 다", () => {
    for (const grade of HIGH_GRADES)
      for (const units of round(grade)) {
        const moods = units
          .filter(({ questions }) => questions[0].type === "mood")
          .map(({ manner }) =>
            manner.find((line) => line.startsWith("마음: ")),
          );
        expect(moods.every(Boolean)).toBe(true);
        expect(new Set(moods).size).toBe(3);
      }
  });
  it("칸의 이름은 겹치지 않고 소재 · 단원이 이어진다", () => {
    for (const grade of PASSAGE_GRADES) {
      const units = round(grade).flat();
      expect(new Set(units.map(({ id }) => id)).size).toBe(units.length);
      for (const unit of units)
        for (const { type } of unit.questions)
          expect(() => topicOf(grade, type, unit.grammarTopic)).not.toThrow();
    }
  });
});
