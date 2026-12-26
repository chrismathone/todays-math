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

/**
 * HC10232 만은 칸마다의 문항 수를 실제 수로 고정한다(독립 검토 2026-12-24 · 조정자 결정 «(다)» — 0939538c3 의 시험을 옮겨 왔다).
 * 까닭: 겹침 열쇠 · 조건 빼기 · 판단 둘 이상의 기준을 지키는 짜임이 없는 유형은 빼고 빈자리를 채우지 않았다 —
 * 방정식과 부등식 단원은 더 늘리지 않고, 공개 도구도 차시당 150 을 요구하지 않는다. 정답 · 겹침 · 채점의 기준은 그대로다.
 * 문항은 유형마다 다섯이라 전략의 수는 문항 수 / 5 이다. 심화상 단답형은 비어 있다.
 * 두 번째 독립 검토(2026-12-25 · 총괄 결정 10): f(p)<0 하나만 쓰는 묶음과 세 조건 묶음을 열 문항씩으로 줄여 기본 단답형 · 서술형은
 * 다섯 문항(유형 둘)이다 — 남긴 문항은 글자까지 그대로이고 새 문항으로 채우지 않았다.
 */
const HC10232_CELLS: Record<string, number> = {
  "기본 객관식": 10,
  "기본 단답형": 5,
  "기본 서술형": 5,
  "응용 객관식": 10,
  "응용 단답형": 5,
  "응용 서술형": 10,
  "심화하 객관식": 10,
  "심화하 단답형": 5,
  "심화하 서술형": 5,
  "심화중 객관식": 10,
  "심화중 단답형": 10,
  "심화중 서술형": 10,
  "심화상 객관식": 10,
  "심화상 서술형": 5,
};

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
    const others = new Set(
      families.map((f) => f.high.lesson).filter((l) => l !== "HC10232"),
    ).size;
    const has32 = lessons.includes("HC10232");
    expect(cells.size).toBe(
      others * 15 + (has32 ? Object.keys(HC10232_CELLS).length : 0),
    );
    for (const [k, c] of cells) {
      if (k.startsWith("HC10232 ")) {
        const want = HC10232_CELLS[k.slice("HC10232 ".length)];
        expect(c.items, k).toBe(want);
        expect(c.plans.size, k).toBe(
          k.startsWith("HC10232 기본 단답형") ||
            k.startsWith("HC10232 기본 서술형")
            ? 2
            : want / 5,
        );
        continue;
      }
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
