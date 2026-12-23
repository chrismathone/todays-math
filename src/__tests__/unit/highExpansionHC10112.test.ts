// @vitest-environment node
/**
 * HC10112(여러 가지 인수분해 1) 확장 판(`common1/x12.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 정답 자리 · 답을 다시 계산한 것 · 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { twinKeys } from "@/lib/examStudy/families/high/more";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10112";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof wide)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const drafts = (fs: typeof wide) =>
  fs.map((f) => ({
    f,
    items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
  }));
const xDrafts = drafts(wide);
const v1Drafts = drafts(v1);
const spec = (key: string): HighSpec =>
  wide.find((f) => f.id.endsWith(`-${key}`))!.high.spec;
const made = (key: string) =>
  spec(key).args.map((a) => ({
    a: a as number[],
    m: spec(key).make(...(a as never[])),
  }));
const num = (v: unknown) => Number(String(v).replaceAll("$", ""));

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-e-20261224.md)의 표도 고친다. */
const HC10112_CELLS = {
  "기본 객관식": 20,
  "기본 단답형": 20,
  "기본 서술형": 15,
  "응용 객관식": 15,
  "응용 단답형": 20,
  "응용 서술형": 15,
  "심화하 객관식": 15,
  "심화하 단답형": 20,
  "심화하 서술형": 13,
  // 심화중 · 심화상은 늘리지 못했다(보고서에 까닭).
  "심화중 객관식": 10,
  "심화중 단답형": 10,
  "심화중 서술형": 10,
  "심화상 객관식": 10,
  "심화상 단답형": 10,
  "심화상 서술형": 10,
};

describe("HC10112 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10112_CELLS);
  });

  it("객관식 한 유형에서 한 정답 번호가 삼분의 일을 넘지 않는다(공개한 판과 합쳐)", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식") continue;
      const base = v1Drafts.find((d) => d.f.id === f.high.base);
      const all = [...items, ...(base?.items ?? [])];
      const seats = new Map<string, number>();
      for (const d of all) seats.set(d.answer, (seats.get(d.answer) ?? 0) + 1);
      for (const [s, c] of seats)
        if (c > Math.ceil(all.length / 3))
          bad.push(`${f.id} ${s} ${c}/${all.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("깨진 조사 · 어미 · 지면 흔적이 없다", () => {
    const broken = [
      /이다이므로/,
      /없다로/,
      /있다로/,
      /(을|를)(을|를)\s/,
      /가가\s/,
      /\$(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
      /(?<![a-z\\])xx\(/,
      /\+-|-\+|\(\)/,
      /(?<![\d.])1x/,
    ];
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.solution,
          JSON.stringify(d.rubric ?? ""),
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const re of broken)
          if (re.test(text)) bad.push(`${f.id} ${v + 1} ${re}`);
      }
    expect(bad).toEqual([]);
  });

  it("답을 발문만으로 다시 계산한다(네 수의 곱 · 직각삼각형의 넓이)", () => {
    for (const { a, m } of made("square-root-of-four-number-product~2")) {
      const [v, d] = a;
      const P = v * (v + d) * (v + 2 * d) * (v + 3 * d) + d ** 4;
      expect(num(m.answer) ** 2, String(a)).toBe(P);
    }
    for (const { a, m } of made("triangle-from-fourth-powers~2")) {
      const [x, y, z] = a;
      expect(x * x + y * y).toBe(z * z);
      expect(m.answer, String(a)).toContain(`넓이 $${(x * y) / 2}$`);
    }
  });

  it("겹침 열쇠: 옮김 · 뒤집음 · 배수 · 이름 바꿈을 같은 것으로 본다", () => {
    const tw = (key: string, ...a: number[]) => twinKeys(spec(key), a);
    // 네 상수를 함께 옮긴 것과 x를 -x로 바꾼 것(더하는 상수가 같으면)
    expect(tw("pair-four-linear-factors~2", -4, -3, -2, -1, -24)).toEqual(
      // 옮긴 식에서 더하는 상수가 같도록 m을 다시 고른다: m(2-m)=-840
      tw("pair-four-linear-factors~2", 0, 1, 2, 3, 30),
    );
    expect(tw("constant-making-a-perfect-square~2", -5, -3, 1, 3, 0)).toEqual(
      tw("constant-making-a-perfect-square~2", -3, -1, 3, 5, 0),
    );
    // 세 변을 같은 배로 늘인 것
    expect(tw("triangle-from-fourth-powers~2", 6, 8, 10)).toEqual(
      tw("triangle-from-fourth-powers~2", 3, 4, 5),
    );
    // 네 수를 같은 배로 늘인 것
    expect(tw("square-root-of-four-number-product~2", 20, 2)).toEqual(
      tw("square-root-of-four-number-product~2", 10, 1),
    );
    // x와 y를 함께 -x, -y로 바꾼 것 · y를 -y로 바꾼 것
    expect(tw("two-letter-common-part~2", 2, 7, 2)).toEqual(
      tw("two-letter-common-part~2", -7, -2, -2),
    );
    // 같은 식에서 다른 근을 정답으로 고른 것 · 두 짝을 맞바꾼 것
    expect(tw("linear-factor-after-substitution~2", -2, 5, 4, -1)).toEqual(
      tw("linear-factor-after-substitution~2", 4, -1, 5, -2),
    );
  });

  it("공개 문항과 겹침: 늘린 문항의 열쇠는 같은 유형의 공개 문항 열쇠와 겹치지 않는다", () => {
    const bad: string[] = [];
    for (const { f } of xDrafts) {
      const base = v1.find((b) => b.id === f.high.base);
      if (!base) continue;
      const pub = new Set(
        base.high.spec.args.flatMap((a) => twinKeys(f.high.spec, a as never[])),
      );
      for (const a of f.high.spec.args)
        for (const k of twinKeys(f.high.spec, a as never[]))
          if (pub.has(k)) bad.push(`${f.id} ${JSON.stringify(a)}`);
    }
    expect(bad).toEqual([]);
  });
});
