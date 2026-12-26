/** 보강 묶음에서 사람이 고친 해설과 답이 갈려 뺀 자리. */
import { describe, expect, it } from "vitest";
import { linksOf } from "@/lib/english/item-engine/cohesion";
import { grammarHits } from "@/lib/english/item-engine/grammar";
import { preparePassage } from "@/lib/english/item-engine/passage";

const links = (before: string, after: string) =>
  linksOf(preparePassage({ id: "fill", text: before + " " + after }));
const hit = (text: string, right: string) =>
  grammarHits(text).find((one) => one.right === right);

describe("이음의 해설", () => {
  it("means of의 means는 this가 꾸미는 명사다", () => {
    expect(
      links(
        "Many people take the train to work.",
        "This means of transport is reliable.",
      ).map((x) => x.says),
    ).not.toContain("This");
  });
  it("복수 꼴의 말이 꾸며도 단수인 팀을 It으로 받는다", () => {
    const found = links(
      "We found that the sales team worked well.",
      "It was our best team.",
    );
    expect(found.find((x) => x.says === "It")?.about).toBe("the sales team");
  });
  it.each([
    ["They would have worn it without a second thought.", "a second"],
    ["The question also shows that we value the other person.", "the other"],
  ])(
    "차례를 말하지 않는 표현은 앞의 one과 잇지 않는다 — %s",
    (text, phrase) => {
      expect(
        links("One of them has a secret about a plate.", text)
          .filter(({ kind }) => kind === "series")
          .map(({ says }) => says),
      ).not.toContain(phrase);
    },
  );
  it.each([
    "This turns out to be wrong.",
    "This takes place many times, and a wide gap develops.",
    "This makes the job easier.",
    "This takes time.",
  ])("This가 홀로 앞 내용을 받는다 — %s", (text) => {
    expect(
      links("Ice takes up more space than water.", text)
        .filter(({ says }) => says.startsWith("This"))
        .map(({ says }) => says),
    ).toEqual(["This"]);
  });
  it("앞 문장에 나란히 나온 두 사람 중 하나만 가리킨다고 하지 않는다", () => {
    const found = links(
      "Prosecutors and judges both work in court.",
      "They both follow the law, too.",
    );
    expect(found.find(({ says }) => says === "They")?.about).toBe("");
  });
  it("this가 전치사의 목적어인 곳과 진짜 명사구는 그대로 읽는다", () => {
    const before = "Ice takes up more space than water.";
    expect(
      links(before, "None of this makes the warning ineffective.").map(
        ({ says }) => says,
      ),
    ).not.toContain("this");
    expect(
      links(before, "This rule is easy to explain.").map(({ says }) => says),
    ).toContain("This rule");
  });
  it("They가 받는 이름에서 수량만 떼어 말하지 않는다", () => {
    const found = links(
      "Dozens of cicadas sat in a row.",
      "They were so loud.",
    );
    expect(found.find(({ says }) => says === "They")?.about).toBe("");
  });
  it("목적격 관계대명사가 생략된 절의 주어를 앞 명사에 붙이지 않는다", () => {
    const found = links(
      "Workers had to depend on memory.",
      "It recorded the minutes workers owed.",
    );
    expect(found.map(({ says }) => says)).not.toContain("the minutes workers");
  });
});

describe("어법과 어형의 다른 풀이", () => {
  it.each([
    [
      "This evening she brought a coin, telling herself that she would scratch the line off.",
      "telling",
    ],
    [
      "Hugo ran a few steps after it, forgetting that he had wanted to leave.",
      "forgetting",
    ],
  ])(
    "쉼표 뒤에 과거 동사를 나열해도 읽히면 틀린 꼴로 묻지 않는다 — %s",
    (text, right) => {
      expect(hit(text, right)).toBeUndefined();
    },
  );
  it("쉼표 뒤에서 부연하는 that is to도 성립한다", () => {
    expect(
      hit(
        "Companies have discovered another way to profit from the past, which is to manufacture it again.",
        "which",
      ),
    ).toBeUndefined();
  });
  it("앞 동사와 수가 다른 꼴과 부연이 되지 않는 관계사는 그대로 묻는다", () => {
    expect(
      hit("The waters rise, carrying debris downstream.", "carrying")?.wrong,
    ).toBe("carries");
    expect(
      hit("The wind slows down, which allows the plant to grow.", "which")
        ?.wrong,
    ).toBe("that");
  });
  it.each([
    [
      "The true advantage of printing lies in the absence of a mold.",
      "printing",
    ],
    ["The paper was still perfectly white.", "perfectly"],
  ])("다른 꼴이 명사로도 읽히면 묻지 않는다 — %s", (text, right) => {
    expect(hit(text, right)).toBeUndefined();
  });
  it.each([
    ["The spot may be occupied by feeding lions.", "feeding"],
    ["Its return brings the hardship of breaking waves.", "breaking"],
  ])("뒤의 명사를 꾸미는 분사를 동명사로 묻지 않는다 — %s", (text, right) => {
    expect(hit(text, right)).toBeUndefined();
  });
  it("뒤에 주절 동사가 따로 있으면 동명사의 두 낱말 목적어를 다 읽는다", () => {
    expect(
      hit("The risk of losing school books remains high.", "losing")?.why,
    ).toContain("(school books)");
  });
  it("동명사의 목적어에 주절의 동사를 붙이지 않는다", () => {
    expect(
      hit("The work of choosing remains, although it moves.", "choosing")?.why,
    ).toBe("전치사 of의 목적어 자리이므로 동명사를 써야 한다.");
    expect(
      hit(
        "The effort of maintaining agreement increases with time.",
        "maintaining",
      )?.why,
    ).toContain("(agreement)");
    expect(
      hit(
        "We agree, and the effort of maintaining agreement increases with the number of people involved.",
        "maintaining",
      )?.why,
    ).toContain("(agreement)");
  });
});
