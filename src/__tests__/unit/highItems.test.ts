import { describe, expect, it } from "vitest";
import { mutations } from "../../../scripts/qa/high-items/mutations";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { stemWithFigure } from "@/lib/examStudy/families/high/figureKey";
import {
  answerKey,
  E,
  eq,
  matches,
  pieceOf,
} from "@/lib/examStudy/families/high/check";
import { fitJosa, template } from "@/lib/examStudy/families/high/spec";

const families = highItemFamilies();
const lessons = [...new Set(families.map((f) => f.high.lesson))];
const drafts = families.map((f) => ({
  f,
  items: Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  ),
}));

describe("고등 원작의 발문 틀과 표기", () => {
  it("수식 끝을 읽는 대로 조사를 고르고 계수 1을 지운다", () => {
    expect(fitJosa("$x^2$를 $3$로 $7$로 $1A+1x$과")).toBe(
      "$x^2$을 $3$으로 $7$로 $A+x$와",
    );
    expect(fitJosa("$11x$, $x^{1}$, $\\dfrac{1}{2}x$")).toBe(
      "$11x$, $x^{1}$, $\\dfrac{1}{2}x$",
    );
    expect(
      fitJosa("$\\varnothing$를 $A\\cap B=\\varnothing$와 $\\emptyset$로"),
    ).toBe("$\\varnothing$을 $A\\cap B=\\varnothing$과 $\\emptyset$으로");
  });
  it("지운 계수 1을 발문에서 다시 읽는다", () => {
    const t = template("$@A@B=@$을 만족한다.");
    const text = t.print([1, "-1", 3]);
    expect(text).toBe("$A-B=3$을 만족한다.");
    expect(t.read(text)).toEqual(["1", "-1", "3"]);
  });
  it("값이 같으면 표기와 차례가 달라도 같은 답이고, 값이 다르면 아니다", () => {
    expect(answerKey("$x=1$, $y=\\dfrac{2}{4}$")).toBe(
      answerKey("$y=\\dfrac{1}{2}$, $x=1$"),
    );
    expect(matches("$(x+1)^2$", E("x^2+2x+1"))).toBe(true);
    expect(matches("$(x+1)^2$", E("x^2+1"))).toBe(false);
  });
  it("이름이 있는 중간값은 다른 자리의 같은 수와 맞지 않는다", () => {
    expect(pieceOf("$x=2$이고 $a=3$이다.", eq("a", 3))).toBe("3");
    expect(pieceOf("$x=2$이고 $a=3$이다.", eq("a", 2))).toBeUndefined();
  });
});

describe("공통수학1 원작", () => {
  it("차시, 난이도, 형식마다 열 문항과 서로 다른 전략 둘 이상이 있다", () => {
    const cells = new Map<string, { items: number; plans: Set<string> }>();
    for (const { f, items } of drafts) {
      const k = `${f.high.lesson} ${f.difficulties[0]} ${f.formats[0]}`;
      const cell = cells.get(k) ?? { items: 0, plans: new Set<string>() };
      cell.items += items.length;
      cell.plans.add(f.high.spec.plan);
      cells.set(k, cell);
    }
    expect(cells.size).toBe(
      new Set(families.map((f) => f.high.lesson)).size * 15,
    );
    for (const [k, c] of cells) {
      expect(c.items, k).toBeGreaterThanOrEqual(10);
      expect(c.plans.size, k).toBeGreaterThanOrEqual(2);
    }
  });
  // 차시가 늘어도 시험 하나의 제한 시간에 걸리지 않게 차시마다 나누어 본다.
  it.each(lessons)(
    "%s: 모든 문항이 발문을 다시 읽는 검산을 지난다",
    (lesson) => {
      const own = drafts.filter(({ f }) => f.high.lesson === lesson);
      expect(own.length).toBeGreaterThan(0);
      for (const { f, items } of own)
        for (const item of items) {
          const r = verifyDraft(f, item);
          expect(r.valid, `${f.id} ${r.errors}`).toBe(true);
        }
    },
    120_000,
  );
  it("차시가 달라도 발문이 겹치지 않는다", () => {
    const seen = new Set<string>();
    for (const { items } of drafts)
      for (const item of items) {
        const text = stemWithFigure(
          normalizeTaskText(item.content),
          item.figureSpec,
          item.choiceFigureSpecs,
        );
        expect(seen.has(text), item.content).toBe(false);
        seen.add(text);
      }
  }, 120_000);
  it.each(lessons)(
    "%s: 발문의 수나 부호를 바꾸면 답이나 중간값이 맞지 않는다",
    (lesson) => {
      const own = drafts.filter(({ f }) => f.high.lesson === lesson);
      expect(own.length).toBeGreaterThan(0);
      expect(own.flatMap(({ f, items }) => mutations(f, items))).toEqual([]);
    },
    300_000,
  );
  it("유형마다 풀이 갈래가 둘 이상이고 객관식에는 오답의 까닭 넷이 있다", () => {
    for (const { f } of drafts) {
      const notes = [...f.high.notes.values()];
      expect(
        new Set(notes.map((x) => x.branch)).size,
        f.id,
      ).toBeGreaterThanOrEqual(2);
      if (f.formats[0] === "객관식")
        for (const x of notes) expect(x.distractors, f.id).toHaveLength(4);
    }
  });
});
