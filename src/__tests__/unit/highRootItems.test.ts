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
  rootsOf,
  size,
} from "@/lib/examStudy/families/high/common1/roots/absolute";
import {
  givenAnswer,
  looseDiscriminant,
  needlessParens,
} from "@/lib/examStudy/families/high/common1/roots/wording";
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

describe("절댓값 기호를 포함한 방정식의 검산 도구", () => {
  const read = (equation: string) => {
    const { kept, cast, many } = rootsOf(equation);
    return { kept: kept.map(size), cast: cast.map(size), many };
  };
  it("범위에 맞는 근만 남기고 버린 값을 따로 준다", () => {
    expect(read("|x-1|=2x")).toEqual({
      kept: [1 / 3],
      cast: [-1],
      many: false,
    });
    expect(read("|x|^2-2|x|-3=0")).toMatchObject({ kept: [-3, 3] });
    expect(read("|x-1|=-2").kept).toEqual([]);
  });
  it("절댓값이 둘이면 함께 나올 수 있는 부호만 풀고 해가 끝없이 많은 경우를 알린다", () => {
    expect(read("|x-1|+|x+2|=5").kept).toEqual([-3, 2]);
    expect(read("|x-1|+|x+2|=3").many).toBe(true);
    expect(read("|x-1|+|x+2|=2")).toMatchObject({ kept: [], many: false });
  });
});

describe("값은 맞아도 지면에 남는 흠", () => {
  it("규칙이 흠을 잡고 까닭이 있는 괄호는 지나친다", () => {
    for (const bad of [
      "$4-4(k)$",
      "$3+\\left(\\dfrac{1}{2}\\right)$",
      "$2\\times (3)$",
    ])
      expect(needlessParens(bad), bad).toHaveLength(1);
    for (const good of [
      "$f(2)+P(x)$",
      "$\\left(\\dfrac{1}{2}\\right)^2$",
      "$2\\times (-3)$",
      "$(k+1)x$",
    ])
      expect(needlessParens(good), good).toEqual([]);
    expect(
      looseDiscriminant("방정식 $2(x-a)(x-b)=2$의 판별식의 최솟값"),
    ).toHaveLength(1);
    expect(
      looseDiscriminant("방정식 $(x-a)(x-b)-1=0$의 판별식의 최솟값"),
    ).toEqual([]);
    const prompt = "이차방정식 $x^2-3x+1=0$의 두 근의 역수를 두 근으로";
    for (const same of ["$x^2-3x+1=0$", "$2x^2-6x+2=0$"])
      expect(givenAnswer(prompt, same), same).toHaveLength(1);
    for (const other of ["$x^2+3x+1=0$", "$x=3$", "$3$", "$1+\\sqrt{2}$"])
      expect(givenAnswer(prompt, other), other).toEqual([]);
  });
  it("서술형의 부분 점수는 만점의 내용이 아니라 덜 한 상태를 적는다", () => {
    // 마침꼴로 끝나는 «…을 구했다»는 만점의 내용과 같아진다.
    const unfinished =
      /으나|지 않았|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const { specs } of rootLessons)
      for (const s of specs.filter((t) => t.format === "서술형"))
        for (const a of s.args)
          for (const step of s.make(...a).steps)
            if (typeof step !== "string") {
              count += 1;
              expect(step[1], s.key).toMatch(unfinished);
            }
    // 문항마다 채점 줄이 둘 이상이다.
    expect(count).toBeGreaterThanOrEqual(2 * 50 * codes.length);
  });
  it("해설과 채점 기준의 다른 풀이에 뒤 차시의 도구를 쓰지 않는다", () => {
    const always = ["이차함수", "그래프", "꼭짓점", "이차부등식", "연립부등식"];
    const later: Record<string, readonly string[]> = {
      HC10207: ["판별식", "근과 계수의 관계"],
      HC10208: ["근과 계수의 관계"],
    };
    for (const { lesson, specs } of rootLessons)
      for (const s of specs)
        for (const a of s.args) {
          const text = s
            .make(...a)
            .steps.flat()
            .join("\n");
          for (const word of [...always, ...(later[lesson] ?? [])])
            expect(text, `${s.key} ${word}`).not.toContain(word);
        }
  });
  it("절댓값 차시의 유형 사이에서 같은 방정식을 수만 옮겨 되풀이하지 않는다", () => {
    const seen = new Map<string, string>();
    const once = (key: string, id: string) => {
      expect(seen.get(key), `${id} ${key}`).toBeUndefined();
      seen.set(key, id);
    };
    for (const f of families.filter((g) => g.high.lesson === "HC10207"))
      for (const [v] of f.high.spec.args.entries()) {
        const { content } = f.generate(0, v);
        const id = `${f.id} ${v + 1}`;
        for (const m of content.matchAll(/x\^2([+-]\d*)\|x\|([+-]\d+)/g))
          once(`|x| ${m[1]} ${m[2]}`, id);
        // x^2=|bx+c|와 x|x|+bx+c=0은 푸는 두 이차방정식이 같다.
        for (const m of content.matchAll(
          /\$(?:x\^2=\||x\|x\|)[+-]?(\d*)x[+-](\d+)(?:\||=0)\$/g,
        ))
          once(`쌍 ${m[1]} ${m[2]}`, id);
        for (const m of content.matchAll(/\|(x\^2[^|$]+)\|=k\$/g))
          once(`상수 k ${m[1]}`, id);
      }
    // 세 규칙이 실제로 문항을 보고 있어야 한다.
    for (const head of ["|x| ", "쌍 ", "상수 k "])
      expect(
        [...seen.keys()].filter((k) => k.startsWith(head)).length,
        head,
      ).toBeGreaterThanOrEqual(10);
  });
  it("네 차시의 발문 · 보기 · 해설에 그런 흠이 없다", () => {
    let count = 0;
    for (const f of families)
      for (const [v] of f.high.spec.args.entries()) {
        const item = f.generate(0, v);
        // JSON이 두 겹으로 적은 역슬래시를 되돌려야 \left와 \dfrac을 본다.
        const text = JSON.stringify(item).replaceAll("\\\\", "\\");
        count += 1;
        expect(needlessParens(text), f.id).toEqual([]);
        expect(looseDiscriminant(item.content), f.id).toEqual([]);
        expect(givenAnswer(item.content, item.answer), f.id).toEqual([]);
      }
    expect(count).toBe(150 * codes.length);
  });
});

describe("판별식 뒤 차시의 유형", () => {
  it("절댓값 차시만 성취기준의 확장으로 열고 근거를 남긴다", () => {
    expect(highLesson("HC10207").extension).toMatch(/\S/);
    for (const code of codes.filter((c) => c !== "HC10207"))
      expect(highLesson(code).extension, code).toBeUndefined();
  });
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
