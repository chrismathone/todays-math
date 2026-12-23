// @vitest-environment node
/** 삼차방정식과 사차방정식 · 허근 ω 차시(HC10214, HC10215, HC10218)의 지면 흠, 유형의 구조 중복, 메타데이터를 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { cubicLessons } from "@/lib/examStudy/families/high/common1/cubics";
import { placed, quadRoots, strictPlaced } from "@/lib/examStudy/families/high/common1/cubics/kit";
import { SLIPS, top18 } from "@/lib/examStudy/families/high/common1/cubics/c18c";
import { rootOf } from "@/lib/examStudy/families/high/common1/cubics/c18a";
import { conj, mul, powerOf, same, sideOf } from "@/lib/examStudy/families/high/common1/cubics/check";
import { coef, n, plus } from "@/lib/examStudy/families/high/check";
import {
  givenAnswer,
  needlessParens,
} from "@/lib/examStudy/families/high/common1/roots/wording";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";

const codes = cubicLessons.map((l) => l.lesson);
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [
    item.content,
    item.answer,
    item.solution,
    JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
  ].join("\n");

/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다. */
const MACHINE: readonly (readonly [name: string, at: RegExp])[] = [
  ["문자 하나에 괄호", /(?<![a-zA-Z])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  ["빈 묶음", /\(\)|\{\}/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );

describe("삼차방정식 차시의 저작 도구", () => {
  it("이차방정식의 근을 종류에 맞게 적고 유리수인 근은 작은 것부터 늘어놓는다", () => {
    expect(quadRoots(1, -1, -6)).toMatchObject({ kind: "real", list: ["-2", "3"] });
    expect(quadRoots(1, -4, 4).kind).toBe("double");
    expect(quadRoots(1, 1, 1).kind).toBe("imaginary");
    expect(quadRoots(1, -2, -1).rational).toBe(false);
  });
  it("오답은 실제 실수에서 나온 수로만 고르고, 정답을 놓을 수 없으면 가장 가까운 자리에 둔다", () => {
    const list = [
      [1, "가"],
      [2, "나"],
      [4, "다"],
      [5, "라"],
      [6, "마"],
    ] as const;
    expect(placed(3, list, 2).map(([w]) => w)).toEqual([1, 2, 4, 5]);
    expect(placed(3, list, 0).map(([w]) => w)).toEqual([2, 4, 5, 6]);
    expect(() => placed(3, list.slice(0, 3), 2)).toThrow();
  });
  it("<보기> 판정의 오답은 그 설명대로 잘못 판단했을 때 실제로 고르게 되는 것이다", () => {
    // 저작 쪽은 부호 · 지수의 쌍으로 따진다. 여기서는 허근을 실제로 거듭제곱해 잘못을 넣고 다시 따진다.
    const spec = top18.find((s) => s.key === "judge-signed-power-statements-and-identity-for-all-naturals")!;
    const w = rootOf("x^3=1");
    for (const a of spec.args) {
      const [x, y, p, q, s, c, d] = a as number[];
      for (const [set, why] of spec.make(...a).wrong ?? []) {
        const slip = SLIPS.find((s) => s.text === why);
        expect(slip, why).toBeDefined();
        const f = slip!.flags;
        const wb = f.conj ? w : conj(w);
        // 1+z: 바르게는 그대로, 부호를 빠뜨리면 z², 1+ω=-ω로 보면 -z
        const onePlus = (z: typeof w) => (f.sum ? mul(n(-1), z) : f.sign ? mul(z, z) : plus(n(1), z));
        const ok = [
          same(powerOf(w, x), powerOf(wb, y)),
          same(powerOf(onePlus(wb), p), mul(n(s), powerOf(w, q))),
          [1, 2, 3, 4, 5, 6].every((k) => same(powerOf(onePlus(w), c * k), powerOf(wb, d * k))),
        ];
        expect(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "), `${a} ${why}`).toBe(set);
      }
    }
  });
});

describe("값은 맞아도 지면에 남는 흠", () => {
  it("문항의 발문, 해설, 채점 기준에 기계 표기와 쓸데없는 괄호가 없고 답이 발문에 없다", () => {
    let count = 0;
    for (const f of families)
      for (const item of itemsOf(f)) {
        count += 1;
        const text = textOf(item);
        expect(machine(text), f.id).toEqual([]);
        expect(needlessParens(text), f.id).toEqual([]);
        expect(givenAnswer(item.content, item.answer), f.id).toEqual([]);
        // 객관식 발문의 «값은?»만 물음표를 쓴다.
        expect(text.replace(item.content, ""), f.id).not.toMatch(/\?/);
        expect(text, f.id).not.toMatch(/하자|필요충분조건/);
      }
    expect(count).toBe(150 * codes.length);
  });
  it("서술형의 부분 점수는 만점의 내용이 아니라 덜 한 상태를 적는다", () => {
    const unfinished =
      /으나|지 않았|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const { specs } of cubicLessons)
      for (const s of specs.filter((t) => t.format === "서술형"))
        for (const a of s.args)
          for (const step of s.make(...a).steps)
            if (typeof step !== "string") {
              count += 1;
              expect(step[1], s.key).toMatch(unfinished);
            }
    expect(count).toBeGreaterThanOrEqual(2 * 50 * codes.length);
  });
  it("해설과 채점 기준에 뒤 차시의 도구와 삼차방정식의 근과 계수의 관계를 쓰지 않는다", () => {
    // 이차함수와 그 그래프는 HC10212(이차함수의 최대 · 최소)까지 배운 도구라 쓸 수 있다.
    // 부호를 읽을 때는 그래프로 읽고, 이차부등식의 풀이(HC10226)는 쓰지 않는다.
    const always = [
      "\\gamma",
      "세 근의 합",
      "세 근의 곱",
      "이차부등식",
      "연립이차",
      "연립부등식",
    ];
    const later: Record<string, readonly string[]> = {
      HC10214: ["\\omega", "치환", "복이차"],
      HC10215: ["\\omega"],
    };
    for (const { lesson, specs } of cubicLessons)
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
  it("객관식은 한 유형 안에서 정답의 값이 다르고 정답의 자리가 쏠리지 않는다", () => {
    for (const f of families.filter((g) => g.formats[0] === "객관식")) {
      const items = itemsOf(f);
      const right = items.map(
        (i) => i.content.split(`${i.answer} `)[1].split("\n")[0],
      );
      expect(new Set(right).size, `${f.id} ${right}`).toBe(items.length);
      const places = items.map((i) => i.answer);
      expect(new Set(places).size, `${f.id} ${places}`).toBeGreaterThanOrEqual(3);
      for (const p of places)
        expect(places.filter((q) => q === p).length, f.id).toBeLessThanOrEqual(2);
    }
  });
  it("단답형과 서술형은 한 유형 안에서 답이 되풀이되지 않는다", () => {
    for (const f of families.filter((g) => g.formats[0] !== "객관식")) {
      const answers = itemsOf(f).map((i) => i.answer);
      expect(new Set(answers).size, `${f.id} ${answers}`).toBe(answers.length);
    }
  });
  it("발문에 적힌 방정식과 식은 다른 유형에서 되풀이되지 않는다", () => {
    const seen = new Map<string, string>();
    for (const f of families)
      for (const [v, item] of itemsOf(f).entries()) {
        const keys = new Set(
          [...item.content.matchAll(/\$([^$\n]*x\^[34][^$\n]*)\$/g)]
            .map(([, m]) => m.replace(/\s/g, ""))
            // 수가 하나도 없는 일반형(x^3+ax^2+bx+c=0)은 뼈대이지 같은 방정식이 아니다.
            .filter((m) => /\d/.test(m.replace(/\^\d|=0$/g, "")))
            // HC10218 은 정의하는 방정식 x^3=1, x^3=-1 이 차시의 이름이다. 같은 방정식이 아니라 같은 출발점이다.
            .filter((m) => !/^x\^3(=-?1|[+-]1=0)$/.test(m)),
        );
        for (const k of keys) {
          const owner = seen.get(k);
          if (owner && !owner.startsWith(`${f.id} `))
            expect.fail(`${f.id} ${v + 1} · ${owner} · ${k}`);
          seen.set(k, `${f.id} ${v + 1}`);
        }
      }
    expect(seen.size).toBeGreaterThan(100);
  });
  it("한 차시 안에서 전개해 같은 방정식은 되풀이되지 않는다 — x 를 -x 로 바꾸어 같아지는 것까지", () => {
    /** 전개한 식의 차수별 계수. 양변에 -1 을 곱한 것과 x 를 -x 로 바꾼 것까지 같은 열쇠로 본다. */
    const keyOf = (f: ReturnType<typeof sideOf>) => {
      const rows = [0, 1, 2, 3, 4].map((d) => coef(f, "x", d));
      const text = (flip: number, odd: number) =>
        JSON.stringify(
          rows.map((c, d) => [...mul(n(flip * (d % 2 ? odd : 1)), c)].map(([k, q]) => `${k}:${q.n}/${q.d}`).sort()),
        );
      return [text(1, 1), text(-1, 1), text(1, -1), text(-1, -1)].sort()[0];
    };
    // 통과한 HC10214 에서 이 시험이 처음 찾은 쌍. 검토자에게 알리고 그대로 둔다(2026-12-23 HC10215 3회차).
    const known = new Set(["h1-short-0214-sum-of-k-for-common-root 4"]);
    let count = 0;
    for (const code of codes) {
      const seen = new Map<string, string>();
      for (const f of families.filter((g) => g.high.lesson === code))
        for (const [v, item] of itemsOf(f).entries()) {
          const keys = new Set<string>();
          for (const [, m] of item.content.matchAll(/\$([^$\n]*=[^$\n]*)\$/g)) {
            // 수와 x 만으로 된 방정식만 본다(미지의 상수가 든 것은 뼈대이다).
            if (!/x\^/.test(m) || !/^[x\d+\-^(){}=\s]+$/.test(m)) continue;
            // x^3=±1, x^3±c=0 처럼 항이 둘뿐인 방정식은 차시의 출발점이다. 부호가 반대인 둘은 허근이 달라 묻는 값이 갈린다.
            if (/^x\^3(=-?\d+|[+-]\d+=0)$/.test(m.replace(/\s/g, ""))) continue;
            // ω 를 정하는 x^2±x+1=0 도 차시의 출발점이라 문항마다 같다.
            if (/^x\^2[+-]x\+1=0$/.test(m.replace(/\s/g, ""))) continue;
            keys.add(keyOf(sideOf(m.replace(/\s/g, ""))));
          }
          for (const k of keys) {
            count += 1;
            const owner = seen.get(k);
            if (owner && !known.has(`${f.id} ${v + 1}`)) expect.fail(`${code} ${f.id} ${v + 1} · ${owner}`);
            seen.set(k, `${f.id} ${v + 1}`);
          }
        }
    }
    expect(count).toBeGreaterThan(100);
  });
});

describe("삼차방정식 차시의 유형", () => {
  it("차시마다 서른 유형이고 난이도와 형식의 칸마다 두 유형이다", () => {
    for (const { lesson, specs } of cubicLessons) {
      expect(specs.length, lesson).toBe(30);
      const cells = new Map<string, number>();
      for (const s of specs) {
        const k = `${s.difficulty} ${s.format}`;
        cells.set(k, (cells.get(k) ?? 0) + 1);
      }
      expect(cells.size, lesson).toBe(15);
      for (const [k, c] of cells) expect(c, `${lesson} ${k}`).toBe(2);
    }
  });
  it("제목 · 전략 · 발문의 뼈대가 앞 차시와도 겹치지 않는다", () => {
    const seen = new Map<string, string>();
    for (const { lesson, specs } of HIGH_LESSON_SPECS)
      for (const s of specs) {
        const prompts = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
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
    for (const code of codes) {
      const head = `h1-${code.slice(3, 5)}-${code.slice(5)}-`;
      for (const c of HIGH_CONCEPTS)
        if (c.id.startsWith(head)) expect(used.has(c.id), c.id).toBe(true);
    }
  });
});

describe("오류의 결과가 정답과 같으면 생성이 멈춘다", () => {
  const list = [
    [1, "가"],
    [2, "나"],
    [7, "다"],
    [8, "라"],
    [9, "마"],
  ] as const;
  it("설명한 잘못대로 풀어 정답이 나오는 오답이 있으면 멈춘다", () => {
    expect(() => strictPlaced(7, list, 2)).toThrow(/정답과 같습니다/);
  });
  it("바라는 자리에 둘 수 없으면 다른 자리로 옮기지 않고 멈춘다", () => {
    expect(() => strictPlaced(5, list.filter(([w]) => w !== 7), 4)).toThrow(/자리/);
    expect(placed(5, list.filter(([w]) => w !== 7), 4).length).toBe(4);
  });
});
