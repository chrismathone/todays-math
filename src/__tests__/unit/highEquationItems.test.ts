// @vitest-environment node
/** 방정식과 부등식 앞부분(HC10201~)의 검산 도구, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, same } from "@/lib/examStudy/families/high/check";
import { equationLessons } from "@/lib/examStudy/families/high/common1/equations";
import {
  C,
  R,
  bothRoots,
  close,
  conj,
  div,
  gadd,
  gap,
  gi,
  gmul,
  gpow,
  gsame,
  im,
  mul,
  ndiv,
  quadRoots,
  re,
  rn,
  show,
  whole,
  write,
} from "@/lib/examStudy/families/high/common1/equations/check";
import {
  cnum,
  elim,
  formula,
  product,
  quotient,
  ratio,
  rootText,
} from "@/lib/examStudy/families/high/common1/equations/kit";
import { p } from "@/lib/examStudy/families/high/mp";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";

const codes = equationLessons.map((l) => l.lesson);
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);

describe("복소수의 표기와 검산 도구", () => {
  it("허수단위의 거듭제곱을 낮추고 두 부분을 가른다", () => {
    expect(same(C("i^2"), E("-1"))).toBe(true);
    expect(same(C("(2+3i)(1-i)"), E("5+i"))).toBe(true);
    expect(same(C("i^7"), E("-i"))).toBe(true);
    expect(same(re(E("x+yi+i^2")), E("x-1"))).toBe(true);
    expect(same(im(E("(x+i)^2")), E("2x"))).toBe(true);
  });
  it("복소수를 지면의 꼴로 쓴다", () => {
    expect([
      cnum(3, -1),
      cnum(0, 1),
      cnum(-2, 0),
      cnum(0, 0),
      cnum(1, 4),
    ]).toEqual(["3-i", "i", "-2", "0", "1+4i"]);
  });
  it("나눗셈의 과정과 검산이 같은 몫을 낸다", () => {
    expect(show(div(C("8-i"), C("2+i")))).toBe("3-2i");
    expect(quotient([8, -1], [2, 1])).toBe(
      "\\dfrac{8-i}{2+i}=\\dfrac{(8-i)(2-i)}{(2+i)(2-i)}=\\dfrac{15-10i}{5}=3-2i",
    );
    expect(quotient([6, -4], [0, 2])).toMatch(/=-2-3i$/);
    expect(quotient([1, 1], [2, -1])).toMatch(/=\\dfrac\{1\+3i\}\{5\}$/);
    expect(product([2, 1], [3, -2])).toBe("(2+i)(3-2i)=6-4i+3i-2i^2=8-i");
    expect(() => div(C("1"), C("i^2+1"))).toThrow();
  });
  it("켤레복소수와 거듭제곱을 실제로 곱하여 구한다", () => {
    expect(show(conj(C("3-2i")))).toBe("3+2i");
    expect(same(conj(E("x+yi")), E("x-yi"))).toBe(true);
    expect(gpow([0, 1], 50)).toEqual([-1, 0]);
    expect(gpow(gi("1+i"), 9)).toEqual([16, 16]);
    expect(gsame(gadd([1, 2], [-1, 1]), [0, 3])).toBe(true);
    expect(() => gpow([0, 1], -1)).toThrow();
    expect([ratio(6, 4), ratio(-10, 13), ratio(8, -4)]).toEqual([
      "\\dfrac{3}{2}",
      "-\\dfrac{10}{13}",
      "-2",
    ]);
  });
  it("음수의 제곱근을 뜻대로 읽고 곱과 몫의 부호를 규칙 없이 정한다", () => {
    expect(same(R("\\sqrt{-12}"), C("2\\sqrt{3}i"))).toBe(true);
    expect(same(mul(R("\\sqrt{-2}"), R("\\sqrt{-8}")), E("-4"))).toBe(true);
    expect(same(div(R("\\sqrt{18}"), R("\\sqrt{-2}")), C("-3i"))).toBe(true);
    expect(close(gmul(rn(-2), rn(-8)), [-4, 0])).toBe(true);
    expect(close(ndiv(rn(18), rn(-2)), [0, -3])).toBe(true);
    expect(close(ndiv([1, 0], [0, 0]), [0, 0])).toBe(false);
    expect(whole(2.0000000001)).toBe(2);
    expect(() => whole(NaN)).toThrow();
    expect(() => whole(0.5)).toThrow();
  });
  it("이차방정식의 두 근을 구해 대입하여 확인하고 저작 쪽 근의 공식과 맞춘다", () => {
    const [z, w] = quadRoots(E("2x^2-2x+1"));
    expect(same(z, C("\\dfrac{1+i}{2}"))).toBe(true);
    expect(same(w, C("\\dfrac{1-i}{2}"))).toBe(true);
    expect(same(quadRoots(E("x^2-2"))[0], E("\\sqrt{2}"))).toBe(true);
    expect(() => quadRoots(E("3x-1"))).toThrow();
    expect(same(C(write(z)), z)).toBe(true);
    expect(gap("$x^2=3x$").size).toBe(2);
    for (const [a, b, c] of [
      [1, -1, 3],
      [2, 3, -1],
      [3, 2, 1],
      [1, -7, 10],
      [1, 0, 8],
    ]) {
      const r = formula(a, b, c);
      const two = quadRoots(E(`${a}x^2+(${b})x+(${c})`));
      expect(same(C(rootText(r)), two[0])).toBe(true);
      expect(same(C(rootText(r, -1)), two[1])).toBe(true);
    }
  });
  it("정수가 아닌 근이 있으면 근을 빠뜨리지 않고 거절한다", () => {
    expect(bothRoots(E("x^2+x-6"))).toEqual([-3, 2]);
    expect(bothRoots(E("x^2-4x+4"))).toEqual([2]);
    expect(() => bothRoots(E("x^2-2"))).toThrow();
  });
  it("소거하는 과정이 실제 해로 끝난다", () => {
    expect(elim(p("x+y-6"), p("x-2y-3"))).toContain("$3y=3$이므로 $y=1$");
    expect(elim(p("x-2"), p("x+y-5"))).toContain("$x=2$");
  });
});

describe("방정식과 부등식 앞부분의 유형", () => {
  it("차시마다 서른 유형 이상이고 제목 · 전략 · 발문의 뼈대가 겹치지 않는다", () => {
    for (const { specs } of equationLessons)
      expect(specs.length).toBeGreaterThanOrEqual(30);
    // 다른 차시의 유형과도 견준다. 발문은 수와 조사만 바꾼 것을 같은 뼈대로 본다.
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
    for (const f of families) {
      const { lesson, concepts, standards, spec } = f.high;
      expect(concepts.length, f.id).toBeGreaterThan(0);
      expect(spec.pre.length, f.id).toBeGreaterThan(0);
      for (const id of [...concepts, ...spec.pre])
        expect(known.has(id), `${f.id} ${id}`).toBe(true);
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
  });
});
