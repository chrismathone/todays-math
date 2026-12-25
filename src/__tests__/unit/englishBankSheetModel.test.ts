// @vitest-environment node
/** 은행 시험지의 화면 쪽 셈 — 같은 지문은 한자리에, 늘 같이 내는 지문은 통째로, 그리고 지면 칸(문제 추출 ④ 의 것)으로. */
import { describe, expect, it } from "vitest";

import { pickDevUnit } from "@/app/dev/english-reading/bankUnits";
import {
  bankPreviewProblems,
  bankSheetProblems,
  bankSheetSiblings,
  settleBankSheet,
  type EnglishBankSheetQuestion,
} from "@/components/english/englishBankSheet";
import { englishExtractSheetProblems } from "@/components/english/englishExtractSheet";

const question = (
  name: string,
  q: number,
  over: Partial<EnglishBankSheetQuestion> = {},
): EnglishBankSheetQuestion => {
  const { id, unit, version } = pickDevUnit(name);
  return {
    unitId: id,
    version,
    q,
    scopeId: `고1:어법`,
    source: {
      id,
      version,
      state: "current",
      codes: { [q]: `ER21-A${q}` },
      unit,
    },
    ...over,
  };
};
const keys = (items: readonly EnglishBankSheetQuestion[]) =>
  items.map(({ source, q }) => `${source.unit.slot.id}#${q}`);
const gist = question("고1-5-07", 1);
const chart = question("고1-5-15", 1);

describe("시험지의 차례", () => {
  it("같은 지문의 문항은 첫 자리에 모이고 지문의 번호 차례로 선다", () => {
    const pool = (q: number) => question("고1-5-37", q);
    expect(
      keys(settleBankSheet([], [gist, pool(4), chart, pool(2), pool(6)])),
    ).toEqual([
      "고1-5-07#1",
      "고1-5-37#2",
      "고1-5-37#4",
      "고1-5-37#6",
      "고1-5-15#1",
    ]);
  });

  it("늘 같이 내는 지문은 하나를 담으면 전부, 하나를 빼면 전부다", () => {
    const one = question("고1-5-36", 2, { scopeId: "고1:장문" });
    const added = settleBankSheet([gist], [gist, one, chart]);
    expect(keys(added)).toEqual([
      "고1-5-07#1",
      "고1-5-36#1",
      "고1-5-36#2",
      "고1-5-36#3",
      "고1-5-15#1",
    ]);
    expect(added.every(({ scopeId }) => scopeId)).toBe(true);
    expect(
      keys(
        settleBankSheet(
          added,
          added.filter(({ q, unitId }) => unitId !== one.unitId || q !== 3),
        ),
      ),
    ).toEqual(["고1-5-07#1", "고1-5-15#1"]);
  });

  it("한 문항을 바꿔 넣으면 같이 낸 지문이 통째로 바뀐다", () => {
    const set = settleBankSheet(
      [],
      [question("고1-5-36", 1, { scopeId: "고1:장문" })],
    );
    const other = question("고1-5-38", 1, { scopeId: "고1:장문", whole: true });
    const next = settleBankSheet(set, [set[0]!, other, set[2]!]);
    expect(keys(next)).toEqual([1, 2, 3, 4, 5, 6].map((q) => `고1-5-38#${q}`));
    // 담은 뒤에는 보통 문항이다 — 하나씩 뺄 수 있다
    expect(next.some(({ whole }) => whole)).toBe(false);
    expect(keys(settleBankSheet(next, next.slice(1)))).toHaveLength(5);
  });

  it("같은 지문의 문항 하나를 옮기면 지문이 통째로 옮겨 간다", () => {
    const [a, b] = [question("고1-5-37", 2), question("고1-5-37", 3)];
    const sheet = settleBankSheet([], [gist, a, b, chart]);
    const move = (
      items: EnglishBankSheetQuestion[],
      from: number,
      to: number,
    ) => {
      const next = [...items];
      next.splice(to, 0, ...next.splice(from, 1));
      return keys(settleBankSheet(items, next));
    };
    // 첫 문항을 위로 · 마지막 문항을 아래로 · 아래 문항을 위로(지문 앞에 선다)
    expect(move(sheet, 1, 0)).toEqual([
      "고1-5-37#2",
      "고1-5-37#3",
      "고1-5-07#1",
      "고1-5-15#1",
    ]);
    expect(move(sheet, 2, 3)).toEqual([
      "고1-5-07#1",
      "고1-5-15#1",
      "고1-5-37#2",
      "고1-5-37#3",
    ]);
    expect(move(sheet, 3, 2)).toEqual([
      "고1-5-07#1",
      "고1-5-15#1",
      "고1-5-37#2",
      "고1-5-37#3",
    ]);
    expect(move(sheet, 0, 1)).toEqual([
      "고1-5-37#2",
      "고1-5-37#3",
      "고1-5-07#1",
      "고1-5-15#1",
    ]);
    // 끌어서 두 칸 넘게
    expect(move(sheet, 2, 0)[0]).toBe("고1-5-37#2");
    // 한 지문 안의 차례는 바뀌지 않는다
    expect(settleBankSheet(sheet, [gist, b, a, chart])).toBe(sheet);
  });

  it("한 지문의 문항은 한 범위에 묶인다 — 검토 화면에서 지문이 갈리지 않게", () => {
    const items = settleBankSheet(
      [],
      [
        question("고1-5-37", 3, { scopeId: "고1:어휘" }),
        question("고1-5-37", 2, { scopeId: "고1:지칭 추론" }),
      ],
    );
    expect(items.map(({ q, scopeId }) => [q, scopeId])).toEqual([
      [2, "고1:어휘"],
      [3, "고1:어휘"],
    ]);
  });

  it("골라 담는 지문만 다른 문항을 더 권한다", () => {
    const one = question("고1-5-37", 2, { scopeId: "고1:어휘" });
    const more = bankSheetSiblings([gist, one, question("고1-5-37", 4)], one);
    expect(more.map(({ q }) => q)).toEqual([1, 3, 5, 6]);
    expect(more.every(({ scopeId }) => scopeId === "고1:어휘")).toBe(true);
    expect(bankSheetSiblings([gist], gist)).toEqual([]);
    expect(bankSheetSiblings([], question("고1-5-36", 1))).toEqual([]);
  });

  it("고칠 것이 없으면 받은 목록 그대로다 — 저장이 헛돌지 않게", () => {
    const items = [gist, chart];
    expect(settleBankSheet(items, items)).toBe(items);
    const moved = [chart, gist];
    expect(settleBankSheet(items, moved)).toBe(moved);
  });

  it("판이 다른 같은 지문은 따로 선다", () => {
    const old = question("고1-5-37", 1);
    const now = question("고1-5-37", 2, { version: 2 });
    expect(settleBankSheet([], [old, gist, now])).toHaveLength(3);
    expect(keys(settleBankSheet([], [old, gist, now]))[1]).toBe("고1-5-07#1");
  });
});

describe("지면 칸", () => {
  it("한 문항이면 지문이 문항에, 여럿이면 머리에 — 머리는 묶음의 첫 문항 앞에 한 번", () => {
    const items = settleBankSheet(
      [],
      [gist, question("고1-5-37", 2), question("고1-5-37", 3)],
    );
    const problems = englishExtractSheetProblems(bankSheetProblems(items));
    expect(
      problems.map(({ englishExtract }) => ({
        heads: englishExtract!.heads.length,
        draw: englishExtract!.drawHeads!.map(
          ({ fields }) => fields!.instruction,
        ),
        passage: englishExtract!.question!.passage !== "",
      })),
    ).toEqual([
      { heads: 0, draw: [], passage: true },
      {
        heads: 1,
        draw: ["[2~3] 다음 글을 읽고, 물음에 답하시오."],
        passage: false,
      },
      { heads: 1, draw: [], passage: false },
    ]);
  });

  it("지면과 목록이 읽는 칸 — 코드 · 난이도 · 형식 · 정답", () => {
    const [problem] = bankSheetProblems([question("고1-5-37", 6)]);
    expect(problem).toMatchObject({
      content: "",
      grade: "고1",
      questionType: "short-answer",
      problemCode: "ER21-A6",
      difficulty: expect.stringMatching(/^[하중상]$/),
    });
    expect(problem!.answer).toMatch(/^\(A\) /);
    expect(problem!.englishExtract!.solution!.answer).toBe(problem!.answer);
    expect(bankSheetProblems([chart])[0]!.englishExtract!.figures).toEqual([
      expect.stringMatching(/^data:image\/svg\+xml/),
    ]);
    expect(
      bankSheetProblems([gist])[0]!.englishExtract!.figures,
    ).toBeUndefined();
  });

  it("같은 목록이면 같은 문항 객체다 — 지면이 다시 재지 않게", () => {
    const items = [gist, chart];
    const [a] = bankSheetProblems(items);
    const [b] = bankSheetProblems([gist]);
    expect(b).toBe(a);
  });

  it("후보는 담았을 때의 모습으로 미리 보인다 — 장문은 문항 전부", () => {
    expect(bankPreviewProblems(gist)).toHaveLength(1);
    const whole = question("고1-5-38", 1, { scopeId: "고1:장문", whole: true });
    const preview = bankPreviewProblems(whole);
    expect(preview).toHaveLength(6);
    expect(preview[0]!.englishExtract!.drawHeads![0]!.fields!.instruction).toBe(
      "[1~6] 다음 두 글을 읽고, 물음에 답하시오.",
    );
    // 늘 같이 내는 지문은 하나만 집어도 전부 보인다
    expect(bankPreviewProblems(question("고1-5-36", 2))).toHaveLength(3);
  });
});
