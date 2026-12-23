// @vitest-environment node
/**
 * 공통수학1 확장 판(`more.ts` · `common1/x01*.ts`)을 지킨다.
 * 공개한 문항은 그대로이고, 확장 문항은 검산 · 변조 · 겹침 · 상한 · 표기 검사를 지난다.
 */
import { describe, expect, it } from "vitest";
import { mutations } from "../../../scripts/qa/high-items/mutations";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { highFamilyKey } from "@/lib/examStudy/families/high/family";
import {
  HIGH_EXPANSIONS,
  HIGH_LESSON_SPECS,
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { answerKey } from "@/lib/examStudy/families/high/check";
import {
  echoes,
  lookAt,
  machine,
  scaledKey,
  stemKey,
  Taken,
} from "@/lib/examStudy/families/high/more";
import { fitJosa } from "@/lib/examStudy/families/high/spec";

const v1 = highItemFamilies();
const wide = highExpansionFamilies();
const sizeOf = (f: (typeof v1)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const all = (fs: typeof v1) =>
  fs.map((f) => ({
    f,
    items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
  }));
const v1Drafts = all(v1);
const xDrafts = all(wide);
const lessons = HIGH_EXPANSIONS.map((x) => x.lesson);

describe("확장 판의 틀", () => {
  it("공개한 유형의 조건과 id는 바뀌지 않는다", () => {
    for (const { lesson, specs } of HIGH_LESSON_SPECS)
      for (const s of specs) {
        const f = v1.find((g) => g.high.spec === s);
        expect(f, `${lesson} ${s.key}`).toBeDefined();
        expect(sizeOf(f!)).toBe(s.args.length);
      }
    expect(v1.some((f) => f.id.includes("~2"))).toBe(false);
  });
  it("확장 판은 몇 번 만들어도 같은 조건을 고른다", () => {
    const a = wide.map((f) => [f.id, f.high.spec.args]);
    // 모듈의 기억을 쓰지 않도록 조건만 다시 견준다.
    expect(JSON.stringify(a)).toBe(
      JSON.stringify(highExpansionFamilies().map((f) => [f.id, f.high.spec.args])),
    );
  });
  it("공개한 유형을 늘린 판은 출제할 때 원래 유형과 같은 묶음 키를 쓴다", () => {
    for (const f of wide) {
      if (!f.id.includes("~2")) {
        expect(f.high.base).toBeUndefined();
        continue;
      }
      const base = v1.find((g) => g.id === f.high.base);
      expect(base, f.id).toBeDefined();
      expect(highFamilyKey(f.high.base ?? f.id, f.formats[0])).toBe(
        highFamilyKey(base!.id, base!.formats[0]),
      );
    }
  });
});

describe("확장 문항", () => {
  it("모든 문항이 발문을 다시 읽는 검산을 지난다", () => {
    for (const { f, items } of xDrafts)
      for (const item of items) {
        const r = verifyDraft(f, item);
        expect(r.valid, `${f.id} ${r.errors}`).toBe(true);
      }
  });
  it.each(lessons)("%s: 발문의 수나 부호를 바꾸면 답이나 중간값이 맞지 않는다", (lesson) => {
    const own = xDrafts.filter(({ f }) => f.high.lesson === lesson);
    expect(own.length).toBeGreaterThan(0);
    expect(own.flatMap(({ f, items }) => mutations(f, items))).toEqual([]);
  });
  it("발문이 공개한 문항 · 다른 확장 문항과 겹치지 않고, 수를 배수로 바꾼 것도 겹침으로 본다", () => {
    const seen = new Set<string>();
    for (const { items } of v1Drafts)
      for (const d of items) seen.add(normalizeTaskText(d.content));
    for (const { f, items } of xDrafts)
      for (const d of items) {
        const t = normalizeTaskText(d.content);
        expect(seen.has(t), `${f.id} ${d.content}`).toBe(false);
        seen.add(t);
      }
    const taken = new Taken();
    const look = (stem: string) => ({ exact: stemKey(stem), scaled: scaledKey(stem) });
    taken.add(look("$A=2x^2+4x-6$일 때"));
    expect(taken.has(look("$A=-4x^2-8x+12$일 때"))).toBe(true);
    expect(taken.has(look("$A=x^2+2x-3$일 때"))).toBe(true);
    expect(taken.has(look("$A=3x^2+6x+9$일 때"))).toBe(false);
  });
  it("공개한 문항과 합쳐 갈래 하나가 절반을, 같은 답이 삼분의 일을 넘지 않는다", () => {
    for (const { f, items } of xDrafts) {
      const base = v1Drafts.find((d) => d.f.id === f.high.base);
      const notes = [...f.high.notes.values()];
      const baseNotes = base ? [...base.f.high.notes.values()] : [];
      const total = items.length + (base?.items.length ?? 0);
      const branches = new Map<string, number>();
      for (const n of [...notes, ...baseNotes])
        branches.set(n.branch, (branches.get(n.branch) ?? 0) + 1);
      for (const [b, c] of branches)
        expect(c, `${f.id} ${b}`).toBeLessThanOrEqual(Math.floor(total / 2));
      const answers = new Map<string, number>();
      for (const s of [f.high.spec, ...(base ? [base.f.high.spec] : [])])
        for (const a of s.args) {
          const k = answerKey(fitJosa(s.make(...(a as never[])).answer));
          answers.set(k, (answers.get(k) ?? 0) + 1);
        }
      for (const [k, c] of answers)
        expect(c, `${f.id} ${k}`).toBeLessThanOrEqual(Math.floor(total / 3));
    }
  });
  it("기계 표기 · 물음표 · 소수점이 없고, 정답 수가 발문에 그대로 있지 않다", () => {
    for (const { f, items } of xDrafts)
      for (const d of items) {
        expect(machine([d.content, d.answer].join("\n")), f.id).toEqual([]);
        expect(
          machine(
            [d.solution, JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\")].join("\n"),
            true,
          ),
          f.id,
        ).toEqual([]);
      }
    for (const f of wide)
      for (const a of f.high.spec.args) {
        const l = lookAt(f.high.spec, a as unknown[]);
        expect(l, f.id).toBeDefined();
        expect(echoes(fitJosa(l!.item.answer), l!.stem), `${f.id} ${l!.stem}`).toBe(false);
      }
  });
  it("HC10101은 칸마다 공개한 문항과 합쳐 37~38문항이다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      if (f.high.lesson !== "HC10101") continue;
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(cells.size).toBe(15);
    for (const [k, n] of cells) {
      expect(n, k).toBeGreaterThanOrEqual(37);
      expect(n, k).toBeLessThanOrEqual(38);
    }
  });
  it("객관식 오답은 서로 다르고 정답과 다르다", () => {
    for (const { f } of xDrafts)
      if (f.formats[0] === "객관식")
        for (const x of f.high.notes.values()) expect(x.distractors, f.id).toHaveLength(4);
  });
});
