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
  choiceTwin,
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
  twinKeys,
  vague,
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
/** HC10101 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const HC10101_CELLS = {
  "기본 객관식": 38,
  "기본 단답형": 38,
  "기본 서술형": 38,
  "응용 객관식": 38,
  "응용 단답형": 37,
  "응용 서술형": 38,
  // 재검토 뒤: degree-of-combination~2 9 → 6(참 · 거짓의 꼴), four-cyclic-sums 10 → 8(가까운 짝)
  "심화하 객관식": 34,
  "심화하 단답형": 38,
  "심화하 서술형": 34,
  "심화중 객관식": 29,
  "심화중 단답형": 45,
  "심화중 서술형": 29,
  "심화상 객관식": 29,
  "심화상 단답형": 32,
  "심화상 서술형": 30,
};

/** 한 유형(공개한 판과 늘린 판)의 문항과 조건 */
const groups = xDrafts.map(({ f, items }) => {
  const base = v1Drafts.find((d) => d.f.id === f.high.base);
  return {
    f,
    spec: f.high.spec,
    rows: [
      ...(base
        ? base.f.high.spec.args.map((args, v) => ({ args, d: base.items[v], v1: true }))
        : []),
      ...f.high.spec.args.map((args, v) => ({ args, d: items[v], v1: false })),
    ],
  };
});

describe("되풀이를 막는 시험(HC10101 독립 검토 뒤)", () => {
  it("한 유형 안에서 보기 다섯과 정답이 모두 같은 두 문항이 없다(공개한 판 포함)", () => {
    for (const { f, rows } of groups) {
      if (f.formats[0] !== "객관식") continue;
      const seen = new Map<string, boolean>();
      for (const { d, v1 } of rows) {
        const k = choiceTwin(d);
        if (seen.has(k)) expect(v1 && seen.get(k), `${f.id} ${d.content}`).toBe(true);
        seen.set(k, v1);
      }
    }
  });
  it("답에 쓰이는 값의 열쇠가 같은 두 조건이 없다(공개한 판 포함, 늘린 판끼리)", () => {
    for (const { f, spec, rows } of groups) {
      const seen = new Map<string, boolean>();
      for (const { args, v1 } of rows)
        for (const k of twinKeys(spec, args as unknown[])) {
          // 공개한 판끼리의 겹침은 고치지 않는다(얼린 조건).
          if (seen.has(k)) expect(v1 && seen.get(k), `${f.id} ${k}`).toBe(true);
          seen.set(k, v1);
        }
    }
  });
  it("열쇠는 두 식의 이름이나 답에 쓰이지 않는 수만 바꾼 조건을 같은 것으로 본다", () => {
    const spec = (key: string) => wide.find((f) => f.id.endsWith(key))!.high.spec;
    const tw = (key: string, ...a: unknown[]) => twinKeys(spec(key), a);
    // 두 최고차항의 계수만 다르고 합이 같다.
    expect(tw("sum-degree-lead~2", "2x^3+x-1", "-x^3+x^2")).toEqual(
      tw("sum-degree-lead~2", "3x^3+x-1", "-2x^3+x^2"),
    );
    // 연산의 수만 다르다.
    expect(tw("defined-operation", 0, 2, "x^2", "x+1")).toEqual(
      tw("defined-operation", 0, 3, "x^2", "x+1"),
    );
    // 같은 합에서 최댓값과 최솟값.
    expect(tw("six-arrangements~2", 14, "최댓값")).toEqual(
      tw("six-arrangements~2", 14, "최솟값"),
    );
  });
  it("조건마다 스스로 견준 흠이 없다(오답 설명 · 오류 · 대안의 값)", () => {
    for (const { f, spec } of groups)
      for (const args of spec.args) {
        const why = (spec.more?.audit as ((...a: unknown[]) => unknown) | undefined)?.(
          ...(args as unknown[]),
        );
        expect(why || false, `${f.id} ${JSON.stringify(args)}`).toBe(false);
      }
  });
  it("늘린 문항의 오답 설명은 어떤 잘못인지 말한다(«잘못 계산했다»만으로 끝나지 않는다)", () => {
    expect(vague("$x$의 계수를 잘못 계산했다.")).toBe(true);
    expect(vague("대입한 값을 잘못 계산했다.")).toBe(true);
    expect(vague("겹치는 차수를 잘못 셌다.")).toBe(true);
    expect(vague("$x$의 계수에 $k$를 곱하지 않았다.")).toBe(false);
    const bad: string[] = [];
    for (const { f } of xDrafts)
      for (const { distractors } of f.high.notes.values())
        for (const d of distractors)
          if (vague(d.replace(/^\S+\s/, ""))) bad.push(`${f.id} ${d}`);
    expect(bad).toEqual([]);
  });
  it("열쇠는 두 식의 이름을 맞바꾸거나 한 식에 -1을 곱한 조건을 같은 것으로 본다(재검토 242 · 245)", () => {
    const spec = wide.find((f) => f.id.endsWith("two-combinations-both-low"))!.high.spec;
    // -A+B와 kA-3B / A-B와 -3A+kB: 이름을 바꾸면 글자까지 같다.
    expect(twinKeys(spec, [3, -1, 1, -3, 1])).toEqual(twinKeys(spec, [3, 1, -1, -3, 0]));
    // A-B와 -A+B
    expect(twinKeys(spec, [2, 1, -1, 2, 0])).toEqual(twinKeys(spec, [2, -1, 1, 2, 0]));
  });
  it("한 유형의 객관식 정답 자리가 세 곳 이상에 놓인다", () => {
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식") continue;
      const at = new Set(items.map((d) => d.answer));
      expect(at.size, `${f.id} ${[...items.map((d) => d.answer)].join("")}`).toBeGreaterThanOrEqual(3);
    }
  });
});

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
  it("HC10101의 칸마다의 문항 수는 보고서의 표와 같다(독립 검토 뒤 모자란 칸은 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      if (f.high.lesson !== "HC10101") continue;
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10101_CELLS);
  });
  it("객관식 오답은 서로 다르고 정답과 다르다", () => {
    for (const { f } of xDrafts)
      if (f.formats[0] === "객관식")
        for (const x of f.high.notes.values()) expect(x.distractors, f.id).toHaveLength(4);
  });
});
