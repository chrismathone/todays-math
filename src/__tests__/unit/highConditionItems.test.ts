// @vitest-environment node
/** 이차부등식의 해의 조건 · 제한된 범위 · 실근의 부호 · 실근의 위치(HC10228~)의 유형 구조, 지면의 흠, 메타데이터를 지킨다.
 * 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import {
  givenAnswer,
  looseDiscriminant,
  needlessParens,
} from "@/lib/examStudy/families/high/common1/roots/wording";
import { E, put, rat, val, type Q } from "@/lib/examStudy/families/high/check";
import { conditionLessons } from "@/lib/examStudy/families/high/common1/conditions";
import { Qn, readIneq, tri } from "@/lib/examStudy/families/high/common1/conditions/check";
import { after } from "@/lib/examStudy/families/high/common1/conditions/kit";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";

const codes = conditionLessons.map((l) => l.lesson);
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다. */
const MACHINE: readonly (readonly [name: string, at: RegExp])[] = [
  ["문자 하나에 괄호", /(?<![a-zA-Z])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0의 제곱", /(?<![\d.])0\^2/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  ["괄호 없는 음수를 더함", /\+-/],
  ["빈 묶음", /\(\)|\{\}/],
  // 단항식끼리의 곱을 이어 붙인 것: k·4k 가 k4k 로 찍힌다
  ["문자 사이에 끼인 수", /(?<![\\a-zA-Z])[a-z]\d+[a-z]/],
];
/** 한 수식 안에서 등호로 이은 두 변이 글자까지 같은 것: k^2-1=k^2-1=0 */
const repeated = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) => {
    const sides = math.split("=").map((s) => s.replace(/\s/g, ""));
    return sides.some((s, i) => i > 0 && s && s === sides[i - 1]) ? [math] : [];
  });
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [
    item.content,
    item.answer,
    item.solution,
    JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
  ].join("\n");
/**
 * 발문의 이차식마다의 같은 문항 열쇠: 이차항의 계수 A 가 문자에 따르지 않으면 D/A^2 을 문자의 이차식으로 보아 그 최고차 계수와 판별식,
 * A=αk+β 이면 k 를 옮겨 A=αk 로 놓은 D/α^2 의 세 계수(일차항은 부호를 뗀다 — k→-k 와 양변에 -1).
 */
function quadKeys() {
  const four = val(E("4"));
  const out: { f: (typeof families)[number]; v: number; math: string; key: string }[] = [];
  for (const f of families)
    for (const [v, item] of itemsOf(f).entries()) {
      const body = item.content.split("①")[0];
      for (const [, whole] of body.matchAll(/\$([^$\n]*x\^2[^$\n]*)\$/g)) {
        const math = whole.replace(/^(?:y|[fg]\(x\))=/, "");
        const vars = new Set(math.replace(/\\[a-zA-Z]+/g, "").match(/[a-z]/g) ?? []);
        const letter = [...vars].find((c) => c !== "x");
        if (!letter || [...vars].some((c) => c !== "x" && c !== letter)) continue;
        try {
          const poly = /[<>]|\\le|\\ge/.test(math) ? readIneq(math).f : E(math.replace(/^.*=/, ""));
          const [A, B, C] = tri(poly);
          const at = (s: typeof A, k: Q) => val(put(s, letter, rat(k)));
          const fit = (d: (t: Q) => Q) => {
            const [d0, d1, d2] = [d(Qn(0)), d(Qn(1)), d(Qn(2))];
            const c2 = d2.sub(d1.mul(Qn(2))).add(d0).div(Qn(2));
            return [c2, d1.sub(d0).sub(c2), d0] as const;
          };
          const a0 = at(A, Qn(0));
          const alpha = at(A, Qn(1)).sub(a0);
          if (!at(A, Qn(2)).sub(at(A, Qn(1))).eq(alpha)) continue;
          let key: string;
          if (alpha.eq(Qn(0))) {
            const D = (k: Q) => at(B, k).mul(at(B, k)).sub(four.mul(a0).mul(at(C, k))).div(a0.mul(a0));
            const [c2, c1, c0] = fit(D);
            key = !c2.eq(Qn(0)) ? `q ${c2} ${c1.mul(c1).sub(four.mul(c2).mul(c0)).div(c2.mul(c2))}` : `l ${c1}`;
          } else {
            // s=αk+β 일 때 A=s. D(s)/α^2 의 계수
            const kOf = (s: Q) => s.sub(a0).div(alpha);
            const D = (s: Q) =>
              at(B, kOf(s)).mul(at(B, kOf(s))).sub(four.mul(s).mul(at(C, kOf(s)))).div(alpha.mul(alpha));
            const [d2, d1, d0] = fit((u: Q) => D(u.mul(alpha)));
            const abs1 = d1.cmp(Qn(0)) < 0 ? d1.neg() : d1;
            key = `t ${d2} ${abs1} ${d0}`;
          }
          out.push({ f, v, math, key });
        } catch {
          continue;
        }
      }
    }
  return out;
}
const specOf = (key: string) =>
  conditionLessons.flatMap((l) => l.specs).find((s) => s.key === key)!;

describe("값은 맞아도 지면에 남는 흠", () => {
  it("서술형의 부분 점수는 만점의 내용이 아니라 덜 한 상태를 적는다", () => {
    const unfinished =
      /으나|지 않았|지 않고|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const { specs } of conditionLessons)
      for (const s of specs.filter((t) => t.format === "서술형"))
        for (const a of s.args)
          for (const step of s.make(...a).steps)
            if (typeof step !== "string") {
              count += 1;
              expect(step[1], s.key).toMatch(unfinished);
              expect(step[3], s.key).not.toBe(step[0]);
              expect(step[2], s.key).not.toBe(step[0]);
            }
    expect(count).toBeGreaterThanOrEqual(2 * 5 * 6 * codes.length);
  });
  it("해설과 채점 기준에 쓰지 않는 말과 뒤 차시의 도구가 없다", () => {
    const words = [
      "필요충분조건",
      "필요조건",
      "충분조건",
      "대우",
      "가우스",
      "산술평균",
      "기하평균",
      "\\sqrt{\\sqrt",
    ];
    // 해의 조건과 제한된 범위 차시는 연립이차부등식을 쓰지 않는다.
    const early = ["연립부등식", "연립이차부등식"];
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = textOf(item);
        for (const word of words)
          expect(text, `${f.id} ${word}`).not.toContain(word);
        if (f.high.lesson <= "HC10229")
          for (const word of early)
            expect(text, `${f.id} ${word}`).not.toContain(word);
        // 물음표와 번호 매김은 발문에만 있다.
        expect(text.replace(item.content, ""), f.id).not.toContain("?");
      }
  });
  it("발문 · 보기 · 해설 · 채점 기준에 기계 표기와 군더더기 괄호가 없다", () => {
    for (const [bad, n] of [
      ["$\\dfrac{D}{4}=1k^2-3k$", 1],
      ["$x^2+-2x$", 2],
      ["$4\\times -3$", 1],
      ["$2(k)$", 1],
      ["$\\dfrac{D}{4}=(k+3)^2-k4k$", 1],
      ["$(k+3)^2-4k^2$, $2k(k+1)$, $\\dfrac{1}{2}x$", 0],
      ["$f(1)=4$, $x^2-(a+1)x$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    let count = 0;
    for (const f of families)
      for (const item of itemsOf(f)) {
        count += 1;
        const text = textOf(item);
        expect(machine(text), f.id).toEqual([]);
        // 조사 고침은 «이라는»을 다루지 않는다. 받침 없이 읽히는 수 뒤에는 «라는»이다.
        expect(text, f.id).not.toMatch(/\$-?\d*[2459]\$이라는/);
        expect(needlessParens(text), f.id).toEqual([]);
        expect(looseDiscriminant(item.content), f.id).toEqual([]);
        expect(givenAnswer(item.content, item.answer), f.id).toEqual([]);
      }
    expect(count).toBe(150 * codes.length);
  });
  it("해설에 같은 식을 «곧»이나 등호로 되풀이하지 않는다", () => {
    expect(repeated("$\\dfrac{D}{4}=k^2-1=k^2-1=0$, $k^2-1=0$")).toHaveLength(1);
    for (const f of families)
      for (const item of itemsOf(f)) {
        expect(
          textOf(item).match(/\$([^$\n]+)\$, 곧 \$\1\$/)?.[0],
          f.id,
        ).toBeUndefined();
        expect(repeated(textOf(item)), f.id).toEqual([]);
      }
  });
  it("수 뒤의 조사는 분수면 분자를 끝에 읽는다", () => {
    expect([2, 3, -4, 10, 1.5, 0.75, 1.25, 4 / 3].map((v) => after(v))).toEqual(
      ["가", "이", "가", "이", "이", "이", "가", "가"],
    );
  });
});

describe("이차부등식의 조건의 유형", () => {
  it("차시마다 서른 유형이고 제목 · 전략 · 발문의 뼈대가 다른 차시와도 겹치지 않는다", () => {
    for (const { specs } of conditionLessons) expect(specs.length).toBe(30);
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
  it("난도와 문항 형식의 열다섯 조합에 두 유형씩 있다", () => {
    for (const { lesson, specs } of conditionLessons) {
      const cells = new Map<string, number>();
      for (const s of specs)
        cells.set(
          `${s.difficulty} ${s.format}`,
          (cells.get(`${s.difficulty} ${s.format}`) ?? 0) + 1,
        );
      expect(cells.size, lesson).toBe(15);
      for (const [cell, n] of cells) expect(n, `${lesson} ${cell}`).toBe(2);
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
      expect(concepts.length, f.id).toBeGreaterThan(0);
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
  it("객관식은 한 유형 안에서 정답의 자리와 값이 겹치지 않고, 차시의 정답 번호가 고르다", () => {
    const marks = new Map<string, Map<string, number>>();
    for (const f of families.filter((g) => g.formats[0] === "객관식")) {
      const items = itemsOf(f);
      const values = items.map((i) => {
        const options = [...i.content.matchAll(/([①②③④⑤]) (.+)/g)];
        expect(options, f.id).toHaveLength(5);
        expect(new Set(options.map((o) => o[2])).size, f.id).toBe(5);
        return options.find((o) => o[1] === i.answer.trim())?.[2];
      });
      const own = items.map((i) => i.answer);
      expect(new Set(own).size, `${f.id} ${own}`).toBe(5);
      expect(new Set(values).size, `${f.id} ${values}`).toBe(5);
      const tally = marks.get(f.high.lesson) ?? new Map<string, number>();
      for (const m of own) tally.set(m, (tally.get(m) ?? 0) + 1);
      marks.set(f.high.lesson, tally);
    }
    for (const [lesson, tally] of marks)
      for (const [m, n] of tally) {
        expect(n, `${lesson} ${m}`).toBeGreaterThanOrEqual(7);
        expect(n, `${lesson} ${m}`).toBeLessThanOrEqual(13);
      }
  });
  it("<보기>형은 한 유형 안에서 다섯 문항이 서로 다른 조합을 답으로 한다", () => {
    for (const f of families.filter((g) => g.formats[0] === "객관식"))
      for (const item of itemsOf(f)) {
        if (!item.content.includes("<보기>")) continue;
        const chosen = itemsOf(f).map((i) => {
          const line = [...i.content.matchAll(/([①②③④⑤]) (.+)/g)].find(
            (o) => o[1] === i.answer.trim(),
          );
          return line?.[2];
        });
        expect(new Set(chosen).size, f.id).toBe(5);
        break;
      }
  });
  it("x와 문자를 평행이동하고 양변에 배수를 곱해 같아지는 이차식을 두 문항이 쓰지 않는다", () => {
    // 열쇠: 이차항의 계수 A 가 문자에 따르지 않으면 D/A^2 을 문자의 이차식으로 보아 그 최고차 계수와 판별식,
    // A=αk+β 이면 k 를 옮겨 A=αk 로 놓은 D/α^2 의 세 계수(일차항은 부호를 뗀다 — k→-k 와 양변에 -1).
    // 둘 다 x · 문자의 평행이동, x→-x, 문자의 부호, 양변의 배수에 변하지 않는다.
    // 같은 물음을 하는 유형끼리 견준다. «해가 없다»와 «모든 실수에서 성립한다»는 같은 물음이다. 나머지는 유형마다.
    const ASKS: Record<string, string> = {
      "letter-leading-single-solution-value": "one",
      "single-solution-three-cases-written": "one",
      "single-solution-with-sign-of-k": "one",
      "all-real-range-end-sum": "all",
      "all-real-strict-range-written": "all",
      "no-solution-integer-count": "all",
      "letter-leading-excluded-integer-count": "all",
      "letter-leading-all-real-range-written": "all",
      "no-solution-letter-leading-range-written": "all",
      "no-solution-letter-leading-extreme-value": "all",
    };
    const owner = new Map<string, string>();
    const clash: string[] = [];
    for (const { f, v, math, key: k } of quadKeys()) {
      const who = `${f.high.spec.key}#${v + 1} ${math}`;
      const key = `${f.high.lesson} ${ASKS[f.high.spec.key] ?? f.high.spec.key} ${k}`;
      const seen = owner.get(key);
      if (seen && !seen.startsWith(`${f.high.spec.key}#${v + 1} `)) clash.push(`${seen} = ${who}`);
      else owner.set(key, who);
    }
    expect(clash).toEqual([]);
  });
  it("묻는 것이 다른 유형 사이에서도 같은 열쇠의 이차식은 검토에서 받아들인 짝만 쓴다", () => {
    // 리드 검토(4a4d5dc4d)가 «묻는 것이 다르다»로 받아들인 짝. 이 밖의 짝(해가 하나 ↔ 해가 없음, 해가 없음 ↔ 해를 가짐)은 같은 문항으로 본다.
    const accepted = new Set([
      "all-real-range-end-sum#4 judge-discriminant-range-statements#3",
      "no-solution-integer-count#2 judge-discriminant-range-statements#4",
      "all-real-range-end-sum#1 judge-discriminant-range-statements#5",
      "all-real-range-end-sum#2 judge-discriminant-range-statements#1",
      "single-solution-with-sign-of-k#1 judge-discriminant-range-statements#2",
      "letter-leading-single-solution-value#1 no-solution-letter-leading-range-written#1",
      "letter-leading-single-solution-value#2 no-solution-letter-leading-range-written#2",
    ].map((p) => p.split(" ").sort().join(" ")));
    const owner = new Map<string, string>();
    const clash: string[] = [];
    const used = new Set<string>();
    for (const { f, v, key: k } of quadKeys()) {
      const who = `${f.high.spec.key}#${v + 1}`;
      const key = `${f.high.lesson} ${k}`;
      const seen = owner.get(key);
      if (!seen) owner.set(key, who);
      else if (seen.split("#")[0] !== f.high.spec.key) {
        const pair = [seen, who].sort().join(" ");
        if (accepted.has(pair)) used.add(pair);
        else clash.push(pair);
      }
    }
    expect(clash).toEqual([]);
    // 받아들인 짝이 실제로 있는지도 본다 — 문항을 바꾸어 짝이 사라지면 목록에서 지운다.
    expect([...accepted].filter((p) => !used.has(p))).toEqual([]);
  });
  it("다른 유형과 같은 이차식을 발문에 쓰지 않는다", () => {
    const owner = new Map<string, string>();
    for (const f of families)
      for (const item of itemsOf(f))
        for (const [, math] of item.content.matchAll(/\$([^$\n]*x\^2[^$\n]*)\$/g)) {
          // 미정계수만 적은 식(x^2+ax+b 등)은 같은 식이 아니다.
          if (/[a-jl-wyz]/.test(math.replace(/\\[a-zA-Z]+/g, ""))) continue;
          const key = math.replace(/\s/g, "");
          const seen = owner.get(key);
          if (seen) expect(seen, key).toBe(f.id);
          owner.set(key, f.id);
        }
  });
});

describe("채점 기준의 대안대로 하면 정답이 나오고 오류대로 하면 정답이 나오지 않는다", () => {
  it("HC10228 서술형: 오류로 적은 풀이를 따라 계산하면 답이 달라진다", () => {
    // 두 이차항 계수 경우: «D>0»으로 거꾸로 세우면 판별식의 범위가 정답과 겹치지 않는다.
    const two = specOf("two-zero-leading-cases-range-written");
    for (const [m, n] of two.args as [number, number][]) {
      // 1/4 D = (k-m)^2-(k-m)(k-n) = (k-m)(n-m), 정답은 k=m 쪽 끝을 포함한 반직선
      const sign = n - m;
      const wrong = (k: number) => (k - m) * sign > 0 && (k - m) * (k - n) > 0;
      const right = (k: number) => k === m || ((k - m) * sign < 0 && (k - m) * (k - n) > 0);
      const probes = [m - 3, m - 1, m, m + 1, m + 3];
      expect(probes.some((k) => wrong(k) !== right(k) && k !== m), `${m} ${n}`).toBe(true);
    }
    // 계수를 거꾸로 찾는 유형: 두 근의 부호를 바꾸어 읽으면 a+b가 달라진다.
    const coef = specOf("coefficients-from-k-range-written");
    for (const [, h, p, q] of coef.args as [number, number, number, number][]) {
      const right = 2 * h - p - q + (p * q + h * h);
      const wrong = 2 * h + p + q + (p * q + h * h);
      expect(wrong, `${h} ${p} ${q}`).not.toBe(right);
    }
    // 두 계수의 곱: 꼭짓점이 늘 범위 밖이다(안이면 «모든 실수에서 0 이상»이 놀게 된다). 꼭짓점의 값은 정답과 다르다.
    const prod = specOf("product-of-coefficients-maximum-written");
    for (const [s, t] of prod.args as [number, number][]) {
      // b = t - s^2 - s a, ab = -s a^2 + (t - s^2) a, D = a^2 + 4 s a - 4 (t - s^2) <= 0
      const lo = -2 * s - 2 * Math.sqrt(t);
      const hi = -2 * s + 2 * Math.sqrt(t);
      const ab = (a: number) => -s * a * a + (t - s * s) * a;
      const top = (t - s * s) / (2 * s);
      const inside = top > lo && top < hi;
      expect(inside, `꼭짓점이 범위 안: ${s} ${t}`).toBe(false);
      const best = inside ? ab(top) : Math.max(ab(lo), ab(hi));
      expect(prod.make(s, t).answer, `${s} ${t}`).toContain(
        Number.isInteger(best) ? String(best) : "dfrac",
      );
      const error = inside ? Math.max(ab(lo), ab(hi)) : ab(top);
      expect(Math.abs(error - best), `${s} ${t}`).toBeGreaterThan(1e-9);
    }
  });
  it("HC10228 역수 계수 유형: 오답의 해설대로 다시 풀면 그 오답이 나온다", () => {
    // 해가 p ≤ x ≤ q 인 ax^2+bx+c ≥ 0 에서 a=-1 로 두면 b=p+q, c=-pq. 정수 x 마다 부호만 정확히 본다(p=pn/pd, pd>0).
    const s = specOf("reciprocal-coefficients-integer-sum");
    const xs = Array.from({ length: 121 }, (_, i) => i - 60);
    const sign = (v: number) => Math.sign(v);
    for (const a of s.args as number[][]) {
      const [form, pn, pd, qn, qd] = a;
      const strict = form === 0;
      // 바른 식 cx^2-bx+a = -(px+1)(qx+1)
      const right = (x: number) => -sign((pn * x + pd) * (qn * x + qd));
      const holds = (g: (x: number) => number, rel: "<" | "<=" | ">=" | ">") => (x: number) =>
        rel === "<" ? g(x) < 0 : rel === "<=" ? g(x) <= 0 : rel === ">=" ? g(x) >= 0 : g(x) > 0;
      const relOf = (flip: boolean) => (strict !== flip ? "<" : ">=") as "<" | ">=";
      const flipped = (flip: boolean) => (strict ? (flip ? "<=" : "<") : flip ? ">" : ">=") as "<" | "<=" | ">=" | ">";
      const sumBy = (ok: (x: number) => boolean) => xs.filter(ok).reduce((t, x) => t + x, 0);
      const mirror = (x: number) => right(-x);
      const cases: readonly (readonly [RegExp, () => number])[] = [
        [/대신 \$bx\$로 계산하여/, () => sumBy(holds(mirror, relOf(false)))],
        [/대신 \$bx\$로 계산하고/, () => sumBy(holds(mirror, flipped(true)))],
        [/^등호가/, () => sumBy(holds(right, flipped(true)))],
        [/처음 해/, () => sumBy((x) => (pd * x - pn) * (qd * x - qn) <= 0)],
        [/역수를 구하면서/, () => sumBy(holds(mirror, relOf(false)))],
        [/역수를 취하지 않고/, () => sumBy((x) => (pd * x + pn) * (qd * x + qn) <= 0)],
        [/개수를/, () => xs.filter(holds(right, relOf(false))).length],
      ];
      const made = s.make(...a);
      expect(made.answer, `${a}`).toBe(`$${sumBy(holds(right, relOf(false)))}$`);
      for (const [shown, why] of made.wrong as [string, string][]) {
        const hit = cases.find(([re]) => re.test(why));
        expect(hit, `${a} ${why}`).toBeTruthy();
        expect(String(hit![1]()), `${a} ${why}`).toBe(String(shown));
        const empty = /합을 \$0\$으로/.test(why);
        if (empty) expect(String(shown), `${a} ${why}`).toBe("0");
      }
    }
  });
  it("HC10228 응용: 꼭짓점이 범위의 끝보다 위이면 오류는 거꾸로 푼 범위로 적는다", () => {
    const s = specOf("letter-leading-all-real-range-written");
    for (const a of s.args) {
      const c = s.make(...a);
      const rows = c.steps.filter((st) => typeof st !== "string") as unknown as string[][];
      const err = rows.at(-1)![3];
      expect(err.includes(c.answer.replaceAll("$", "")), `${a} ${err}`).toBe(false);
    }
  });
});
