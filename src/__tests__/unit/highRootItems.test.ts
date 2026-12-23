// @vitest-environment node
/** 이차방정식의 판별식 뒤 차시(HC10208~)의 검산 도구, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, rat, same } from "@/lib/examStudy/families/high/check";
import { rootLessons } from "@/lib/examStudy/families/high/common1/roots";
import {
  discOf,
  having,
  intRoots,
  kindName,
  kindOf,
  mapped,
  powerSum,
  sumProduct,
  zeroOf,
} from "@/lib/examStudy/families/high/common1/roots/check";
import {
  disc,
  kindText,
} from "@/lib/examStudy/families/high/common1/roots/kit";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";

const codes = rootLessons.map((l) => l.lesson);
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);

describe("판별식과 근의 검산 도구", () => {
  it("판별식을 계수의 공식 없이 구하고 저작 쪽 값과 맞춘다", () => {
    for (const [a, b, c] of [
      [1, -3, 1],
      [2, 4, 5],
      [-1, 2, 3],
      [4, -12, 9],
    ]) {
      const f = E(`${a}x^2+(${b})x+(${c})`);
      expect(same(discOf(f), E(`${disc(a, b, c)}`))).toBe(true);
      expect(kindName(kindOf(f))).toBe(kindText(disc(a, b, c)));
    }
    expect(same(discOf(E("x^2+2kx+k-1")), E("4k^2-4k+4"))).toBe(true);
    expect(() => discOf(E("3x+1"))).toThrow();
  });
  it("조건에 맞는 정수와 경계를 찾는다", () => {
    expect(having(E("x^2-4x+k"), (s) => s > 0, 1)).toEqual([1, 2, 3]);
    expect(having(E("kx^2+2x+1"), (s) => s >= 0, -2)).toEqual([-2, -1, 1]);
    expect(same(rat(zeroOf(E("4k-6"))), E("\\dfrac{3}{2}"))).toBe(true);
    expect(intRoots(E("2x^2-2x-12"))).toEqual([-2, 3]);
    expect(() => zeroOf(E("k^2-1"))).toThrow();
  });
  it("허근이어도 두 근을 실제로 구해 합과 곱, 새 방정식을 만든다", () => {
    const f = E("x^2-2x+3");
    const [s, p] = sumProduct(f);
    expect([same(s, E("2")), same(p, E("3"))]).toEqual([true, true]);
    expect(same(powerSum(f, 2), E("-2"))).toBe(true);
    expect(
      same(
        mapped(f, (z) => z),
        f,
      ),
    ).toBe(true);
  });
});

describe("판별식 뒤 차시의 유형", () => {
  it("차시마다 서른 유형 이상이고 제목 · 전략 · 발문의 뼈대가 앞 차시와도 겹치지 않는다", () => {
    for (const { specs } of rootLessons)
      expect(specs.length).toBeGreaterThanOrEqual(30);
    const seen = new Map<string, string>();
    for (const { lesson, specs } of HIGH_LESSON_SPECS)
      for (const s of specs) {
        const prompts = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
        // 한 유형 안에서 부호만 다른 발문은 같은 유형의 변형이므로 한 번만 센다.
        for (const k of new Set([
          `제목 ${s.title}`,
          `전략 ${s.plan}`,
          ...prompts.map((t) => `발문 ${t.replace(/\d+|\s|[+-]/g, "")}`),
        ])) {
          if (codes.includes(lesson))
            expect(seen.get(k), `${lesson} ${s.key} · ${k}`).toBeUndefined();
          seen.set(k, `${lesson} ${s.key}`);
        }
      }
  });
  it("개념 · 선수 개념 · 성취기준 · 능력 영역이 등록부에 있다", () => {
    const known = new Set([
      ...HIGH_CONCEPTS.map((c) => c.id),
      ...(["중1", "중2", "중3"] as const).flatMap((g) =>
        getConceptBlankCoreGradeBank(g).concepts.map((c) => c.id),
      ),
    ]);
    const abilities = new Map<string, Set<string>>();
    const used = new Set<string>();
    for (const f of families) {
      const { lesson, concepts, standards, spec } = f.high;
      expect(spec.pre.length, f.id).toBeGreaterThan(0);
      for (const id of [...concepts, ...spec.pre])
        expect(known.has(id), `${f.id} ${id}`).toBe(true);
      for (const id of concepts) used.add(id);
      for (const id of spec.pre) {
        expect(concepts, f.id).not.toContain(id);
        // 고등의 선수 개념은 이 차시보다 앞에서 배운 것만 쓴다.
        const m = /^h1-(\d\d)-(\d\d)-/.exec(id);
        if (m) expect(`HC1${m[1]}${m[2]}` < lesson, `${f.id} ${id}`).toBe(true);
      }
      expect(standards).toEqual(
        expect.arrayContaining([...highLesson(lesson).standards]),
      );
      abilities.set(
        lesson,
        (abilities.get(lesson) ?? new Set()).add(spec.ability),
      );
    }
    for (const [lesson, set] of abilities) expect(set.size, lesson).toBe(4);
    // 이 차시에 등록한 개념은 모두 문항이 있다.
    for (const code of codes) {
      const head = `h1-${code.slice(3, 5)}-${code.slice(5)}-`;
      for (const c of HIGH_CONCEPTS)
        if (c.id.startsWith(head)) expect(used.has(c.id), c.id).toBe(true);
    }
  });
});
