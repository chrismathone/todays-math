import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bareNumbers, josaFaults } from "@/lib/elementary/rules";
import { displayWidth } from "@/lib/math/displayWidth";
import {
  assessSeat,
  estimateSolutionPx,
  OVERFLOW_WIDTH_LIMIT,
} from "@/lib/printOverflow";
import { JASEUP_MEASURED_PX } from "@/lib/printGeometry";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { REASONING_REQUIREMENT_ID } from "@/lib/examStudy/families/reasoning/types";
import { stableStringify } from "@/lib/examStudy/identity";
import { reasoningAuthors } from "@/lib/examStudy/families/reasoning";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import {
  m2PlaneFamilies as families,
  m2PlaneAnchors as anchors,
} from "@/lib/examStudy/families/reasoning/m2Plane";
import { proofreadReasoningCase } from "@/lib/examStudy/families/reasoning/proofread";

const terms: Record<string, string> = {
  "m2-05-09-c4": "높이가 같은 두 삼각형의 넓이의 비",
  "m2-05-09-c7": "사각형과 넓이가 같은 삼각형",
  "m2-05-08-c3": "등변사다리꼴의 성질 — 변",
  "m2-05-08-c4": "등변사다리꼴의 성질 — 대각선",
  "m2-05-07-c4": "직사각형의 성질",
  "m2-05-07-c5": "마름모의 성질",
  "m2-05-06-c5": "평행사변형 조건 — 대각선",
  "m2-05-06-c8": "평행사변형과 넓이",
  "m2-05-05-c5": "평행사변형의 성질 — 대변",
  "m2-05-05-c7": "평행사변형의 성질 — 대각선",
  "m2-05-04-c7": "원의 접선과 반지름",
  "m2-05-04-c12": "삼각형의 내접원과 접선의 길이",
  "m2-05-03-c4": "삼각형의 외심의 성질 — 수직이등분선",
  "m2-05-03-c5": "삼각형의 외심의 성질 — 거리",
  "m2-05-03-c9": "외심과 이등변삼각형",
  "m2-05-02-c4": "$\\mathrm{RHA}$ 합동",
  "m2-05-02-c7": "각의 이등분선의 성질",
  "m2-05-01-c7": "이등변삼각형의 성질 — 밑각",
  "m2-05-01-c8": "이등변삼각형의 성질 — 꼭지각의 이등분선",
  "m2-05-01-c9": "이등변삼각형이 되는 조건",
};
const shape = (s: string) =>
  s.replace(/[\s$]/g, "").replace(/\d+(\.\d+)?/g, "#");

describe("중2 도형의 성질 · 출제 범위와 지면 검증", () => {
  it("차시마다 두 전략이 실제 교재 개념을 공유하며 수를 지워도 같은 발문이 없다", () => {
    const { concepts } = JSON.parse(
      readFileSync("data/concept-blank/m2.json", "utf8"),
    ) as { concepts: { id: string; term: string; section: string }[] };
    const lessons = JSON.parse(
      readFileSync("src/lib/textbook/scripts/m2.json", "utf8"),
    ) as { sectionKey: string; title: string; conceptIds: string[] }[];
    const old = reasoningAuthors.filter((f) => !(f.id in anchors));
    const seen = new Set(
      old.flatMap((f) => f.cases.map((c) => shape(c.content))),
    );
    expect(Object.keys(anchors).sort()).toEqual(
      families.map((f) => f.id).sort(),
    );
    expect(new Set(Object.values(anchors).flat())).toEqual(
      new Set(Object.keys(terms)),
    );
    for (const f of families) {
      expect(f.id).toMatch(/^reasoning-m2-plane-[a-z-]+$/);
      expect(f.grade).toBe("중2");
      expect(f.insight.length).toBeGreaterThan(35);
      expect(f.geometryPoints).toMatch(/^[A-Z]+$/);
      expect([1, 2]).toContain(anchors[f.id].length);
      for (const id of anchors[f.id]) {
        const c = concepts.find((c) => c.id === id)!;
        expect(c.term).toBe(terms[id]);
        expect(c.section.split("::").at(-1)).toBe(f.section);
        expect(
          lessons.find(
            (s) => s.sectionKey === c.section && s.title === f.section,
          )?.conceptIds,
        ).toContain(id);
      }
      for (const c of f.cases) {
        const pattern = shape(c.content);
        expect(seen.has(pattern), c.content).toBe(false);
        seen.add(pattern);
      }
    }
    for (let lesson = 1; lesson <= 9; lesson++) {
      const pair = families.filter((f) =>
        anchors[f.id].every((id) => id.startsWith(`m2-05-0${lesson}-c`)),
      );
      expect(pair.map((f) => f.difficulty).sort()).toEqual(
        ["심화중", "심화상"].sort(),
      );
      expect(
        anchors[pair[0].id].some((id) => anchors[pair[1].id].includes(id)),
      ).toBe(true);
    }
  });
  for (const f of families) {
    it(`${f.title} · 전수 교정, 수치식, 원문 및 교정본 독립 풀이`, () => {
      const n = f.cases.length;
      expect(n).toBeGreaterThanOrEqual(12);
      expect(
        new Set(f.cases.map((c) => stableStringify(c.parameters))).size,
      ).toBe(n);
      for (const key of ["full", "partial", "alternative", "error"] as const) {
        expect(
          new Set(
            f.cases.map((c) => JSON.stringify(c.methods.map((m) => m[key]))),
          ).size,
          key,
        ).toBe(n);
      }
      for (const c of f.cases) {
        const { corrected, changes, numericLinks } = proofreadReasoningCase(
          f,
          c,
        );
        expect(changes, c.content).toEqual([]);
        expect(numericLinks, c.content).toBeGreaterThanOrEqual(3);
        expect(f.solve(c.content), c.content).toBe(c.answer);
        expect(f.solve(corrected.content), corrected.content).toBe(
          corrected.answer,
        );
        expect(c.branch).toMatch(/^[가-힣 ]+$/);
        for (const key of ["answer", "branch"] as const)
          expect(
            f.cases.filter((v) => v[key] === c[key]).length,
            c[key],
          ).toBeLessThanOrEqual(n / 2);
        expect(Object.keys(c.parameters).join(",")).not.toMatch(
          /answer|seed|branch|solution|steps|index|found|best|hint|variant/i,
        );
        expect(c.content).toMatch(/설명하시오\.$/);
        expect(c.steps.length).toBeGreaterThanOrEqual(5);
        expect(c.steps.at(-1)).toContain(c.answer);
        for (const step of c.steps) {
          expect(step).toMatch(/다\.$/);
          expect(step).not.toMatch(
            /[?？]|단계|해\s*보자|하자|하시오|까요|랍니다|입니다/,
          );
        }
        for (const mark of c.methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
          for (const s of Object.values(mark))
            expect(s.length).toBeGreaterThan(10);
        }
        const text = [
          f.insight,
          c.content,
          c.answer,
          ...c.steps,
          ...c.methods.flatMap((m) => Object.values(m)),
        ].join("\n");
        expect(bareNumbers(text)).toEqual([]);
        expect(josaFaults(text)).toEqual([]);
        expect(text).not.toMatch(
          /좌표|삼각비|원주각|제곱근|이차방정식|\\(?:sqrt|sin|cos|tan)\b|undefined|NaN|Infinity|\^circ/,
        );
      }
    });
    it(`${f.title} · 한 바퀴의 답과 갈래, 발문·점·수·채점 기준 훼손`, () => {
      const family = createReasoningFamily(f);
      const rows = Array.from({ length: f.cases.length }, (_, i) =>
        family.generate(0, i),
      );
      expect(new Set(rows.map((row) => row.content))).toEqual(
        new Set(f.cases.map((entry) => entry.content)),
      );
      const branch = (content: string) =>
        f.cases.find((c) => c.content === content)!.branch;
      for (const [i, row] of rows.entries()) {
        const next = rows[(i + 1) % rows.length];
        expect(verifyDraft(family, row).errors, row.content).toEqual([]);
        expect(branch(row.content)).not.toBe(branch(next.content));
        expect(row.answer).not.toBe(next.answer);
        const { content } = row;
        for (const damage of [
          content.slice(0, -1),
          content + " 단, 다른 값도 허용한다.",
          content.replace(/\d+/, "0"),
          content.replace(/\\mathrm\{[A-Z]+\}/, "Z"),
        ]) {
          expect(() => f.solve(damage), damage).toThrow();
        }
        expect(() => f.solve(content, { version: 2 })).toThrow();
        for (const mutation of [
          { answer: "생략" },
          { solution: row.solution + " 추가" },
          { parameters: { seed: i } },
          { content: content.replace(/\d+/, (s) => String(Number(s) + 1)) },
          { difficultyBasis: ["임의"] },
          { figureSpec: { version: 2 } },
        ])
          expect(family.verify({ ...row, ...mutation }).valid).toBe(false);
        expect(
          family.verify({ ...row, rubric: null } as unknown as typeof row)
            .valid,
        ).toBe(false);
      }
      const c = f.cases[0];
      expect(() =>
        proofreadReasoningCase(f, {
          ...c,
          steps: [...c.steps, "검산하면 $2+3=6$이다."],
        }),
      ).toThrow(/수식 불일치/);
    });
  }
});

const family = (id: string) => {
  const f = families.find((f) => f.id === "reasoning-m2-plane-" + id);
  if (!f) throw Error("유형 누락 " + id);
  return f;
};
const numbers = (s: string) =>
  Array.from(s.matchAll(/\d+(?:\.\d+)?/g), (m) => Number(m[0]));
function replaceNumber(s: string, index: number, n: number) {
  let i = 0;
  return s.replace(/\d+/g, (v) => (i++ === index ? String(n) : v));
}
const sorted = (values: Iterable<number>) =>
  [...new Set(values)].sort((a, b) => a - b);
type Pair = [number, number];

describe("이등변삼각형과 직각삼각형의 합동", () => {
  it("평행선을 따라 잘린 네 길이를 모두 재구성한다. 길이 조건을 풀면 다른 분할이 생긴다", () => {
    const f = family("two-parallels");
    for (const { content, answer, parameters } of f.cases) {
      const [, , outer, clue] = content.split(". ");
      const [a, b] = numbers(outer),
        [k, l] = numbers(clue);
      const sum = b ? (a - b) / 2 : outer.includes("사각형") ? a / 2 : a;
      const rows: Pair[] = [];
      const other: Pair[] = [];
      for (let x = 1; x < sum; x++) {
        const y = sum - x;
        const pass = l
          ? y * l === x * k
          : clue.includes("차는")
            ? Math.abs(x - y) === k
            : clue.includes("짧은")
              ? Math.min(x, y) === k
              : 2 * x === k;
        (pass ? rows : other).push([x, y]);
      }
      expect(rows.flat(), content).toEqual(numbers(answer));
      expect(other.length).toBeGreaterThan(0);
      for (const [bd, ce] of [...rows, other[0]]) {
        const pd = bd,
          pe = ce,
          ad = pe,
          ae = pd;
        expect(ad + bd).toBe(ae + ce);
        expect(
          b
            ? ad + bd + ae + ce + b
            : outer.includes("사각형")
              ? ad + pd + pe + ae
              : ad + bd,
        ).toBe(a);
        if (b) expect(b).toBeLessThan(2 * sum);
      }
      expect(
        Object.values(parameters)
          .flat()
          .filter((n) => typeof n === "number"),
      ).toEqual(numbers(content));
      expect(() => f.solve(content.replace(clue + ". ", ""))).toThrow();
      expect(f.solve(replaceNumber(content, 0, a + 4))).not.toEqual(answer);
    }
    const page = f.cases[0].content;
    expect(() => f.solve(replaceNumber(page, 1, 13))).toThrow();
    expect(f.solve(replaceNumber(page, 1, 2))).toBe(
      "$(\\frac{11}{2},\\frac{15}{2})$, $(\\frac{15}{2},\\frac{11}{2})$",
    );
  });

  it("축에서 본 각으로부터 각 꼭짓점의 값을 거꾸로 합성한다. 위치를 풀면 새 삼각형이 생긴다", () => {
    const f = family("axis-point");
    const seen = new Set<number>();
    for (const { content, answer } of f.cases) {
      const [v] = numbers(content),
        side = content.includes("같은 쪽")
          ? 1
          : content.includes("반대쪽")
            ? -1
            : 0;
      const t = content.includes("BPC") ? (180 - v) / 2 : v;
      const first = content.includes("(\\angle \\mathrm{BAC}");
      // Rebuild the three angles of ABP directly from the apex angle of
      // ABC and the order on the axis. Distinguish P beyond A separately.
      const matches = new Map<string, Pair>();
      const unrestricted = new Set<string>();
      for (let apex = 1; apex < 180; apex++) {
        for (const where of [-1, 1, 2]) {
          const atA = where === 2 ? 180 - apex / 2 : apex / 2;
          const atP = where === 1 ? 90 + t : 90 - t;
          const atB = 180 - atA - atP;
          if (atB <= 0 || new Set([atA, atB, atP]).size > 2) continue;
          const pair: Pair = first ? [apex, atB] : [(180 - apex) / 2, atP];
          unrestricted.add(pair.join());
          if (side === 0 || Math.sign(where) === side)
            matches.set(pair.join(), pair);
        }
      }
      expect(
        [...matches.values()].sort(([a, b], [c, d]) => a - c || b - d).flat(),
        content,
      ).toEqual(numbers(answer));
      seen.add(matches.size);
      if (side) {
        expect(unrestricted.size).toBeGreaterThan(matches.size);
        const without = content.replace(/\. 직선 .*?쪽에 있다\. /, ". ");
        expect(f.solve(without)).not.toBe(answer);
      }
      expect(f.solve(replaceNumber(content, 0, v + 1))).not.toBe(answer);
      expect(() => f.solve(replaceNumber(content, 0, 180))).toThrow();
    }
    expect([...seen].some((n) => n >= 4)).toBe(true);
    expect(seen.has(1)).toBe(true);
  });

  it("두 수선의 길이가 같은 실제 직각을 만들고 양쪽 반직선의 길이를 훑는다", () => {
    const f = family("ray-distances");
    const counts = new Set<number>();
    for (const { content, answer } of f.cases) {
      const [m, n, q] = numbers(content),
        hits = new Set<number>();
      const clue = content.split("이고 ")[1].split("이다.")[0];
      let counter = false;
      for (let ab = 1; ab <= 80; ab++)
        for (let foot = 1; foot <= 64; foot++) {
          const bd = Math.abs(foot - ab);
          if (bd === 0) continue;
          const fits = q
            ? clue.startsWith("$\\overline{\\mathrm{AB}}")
              ? ab === m && foot * q === bd * n
              : bd === m && ab * q === foot * n
            : clue.includes("+")
              ? (clue.includes("AB") ? ab + foot === m : 2 * foot === m) &&
                bd === n
              : clue.includes("AE")
                ? ab === m && foot === n
                : ab === m && bd === n;
          if (!fits) continue;
          // Taking AD=PD=PE=AE gives a square. Test equality of the
          // hypotenuses by squared lengths, not by reflecting endpoints.
          for (let ac = 1; ac <= 110; ac++) {
            if (ac === foot) continue;
            if (foot ** 2 + bd ** 2 === foot ** 2 + (ac - foot) ** 2)
              hits.add(ac);
            else if (!numbers(answer).includes(ac)) counter = true;
          }
        }
      expect(sorted(hits), content).toEqual(numbers(answer));
      counts.add(hits.size);
      expect(counter).toBe(true);
      expect(() => f.solve(content.replace(/\$[^$]+\$이고 /, ""))).toThrow();
    }
    expect(sorted(counts)).toEqual([1, 2, 3, 4]);
    // Move the foot to the midpoint: one apparent position is A itself.
    expect(f.solve(replaceNumber(f.cases[0].content, 0, 12))).toBe("$12$");
    expect(f.solve(replaceNumber(f.cases[0].content, 0, 6))).toBe("$6$");
    expect(() => f.solve(replaceNumber(f.cases[1].content, 0, 13))).toThrow();
  });

  it("두 회전 방향에 대해 수선의 길이와 두 발 사이의 거리로 넓이를 다시 계산한다", () => {
    const f = family("turning-feet");
    const counts = new Set<number>();
    for (const { content, answer } of f.cases) {
      const [, path, n, q] = numbers(content);
      const round = content.includes("AD}}+");
      const onPaper = numbers(answer),
        hits = new Set<number>();
      let counter = false;
      // Distances in half-length units, allowing fractional lengths even
      // when every recorded length is an integer.
      for (let a = 1; a <= 140; a++)
        for (let b = 1; b <= 140; b++) {
          const ok = q
            ? a * q === b * n
            : content.includes("짧은")
              ? Math.min(a, b) === 2 * n
              : content.includes("긴 쪽")
                ? Math.max(a, b) === 2 * n
                : content.includes("차는")
                  ? Math.abs(a - b) === 2 * n
                  : content.includes("BD}}+\\overline")
                    ? a + b === 2 * n
                    : a === 2 * n;
          for (const separation of [a + b, Math.abs(a - b)]) {
            if (
              !separation ||
              (round ? separation + a + b : separation) !== 2 * path
            )
              continue;
            const area = (separation * a) / 8;
            if (ok) hits.add(area);
            else if (!onPaper.includes(area)) counter = true;
          }
        }
      counts.add(hits.size);
      expect(sorted(hits), content).toEqual(onPaper);
      expect(counter).toBe(true);
      expect(() =>
        f.solve(content.replace(/이고 .*?이다\. /, "이다. ")),
      ).toThrow();
    }
    expect(counts.has(4)).toBe(true);
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 2, 6))).toBe("$33$");
    expect(f.solve(replaceNumber(page, 1, 4))).toBe("$8$");
  });
});

describe("외심과 내심 · 위치 및 접점의 독립 검산", () => {
  it("밑변이 실제로 잘리는 원만 남기고, 같은 높이 자료에서 반지름을 바꾼 배치를 찾는다", () => {
    const f = family("center-heights");
    let tangent = false;
    for (const { content, answer } of f.cases) {
      const [m, p, q] = numbers(content);
      const rows: { position: string; h: number; d: number }[] = [];
      const other = new Set<string>();
      // The two endpoints of a diameter are at distances r-d and r+d
      // from the line of the base. A positive half-chord is essential.
      for (let r = 1; r <= 160; r++)
        for (let d = 1; d <= r; d++)
          for (const h of [r - d, r + d]) {
            if (!(h > 0)) continue;
            const measure = content.includes("-")
              ? r - d
              : content.includes("+")
                ? r + (content.includes("AM}}=" + m) ? h : d)
                : r;
            if (measure !== m) continue;
            const first = content.includes("ABM") ? h : 2 * h;
            const second = content.includes("OBM") ? d : 2 * d;
            if (first * q !== p * second) {
              if (d < r) other.add([h, d].join());
              continue;
            }
            if (d === r) {
              tangent = true;
              continue;
            }
            rows.push({ position: h > r ? "내부" : "외부", h, d });
          }
      expect(rows.map((x) => x.position).sort(), content).toEqual(
        answer.match(/내부|외부/g)?.sort(),
      );
      expect(
        rows
          .sort(
            (a, b) =>
              Number(a.position === "외부") - Number(b.position === "외부"),
          )
          .flatMap(({ h, d }) => [h, d]),
        content,
      ).toEqual(numbers(answer));
      expect(other.size).toBeGreaterThan(1);
      expect(f.solve(replaceNumber(content, 0, 2 * m))).not.toBe(answer);
      expect(() =>
        f.solve(content.replace(/이고 .*?이다\. /, "이다. ")),
      ).toThrow();
    }
    expect(tangent).toBe(true);
  });

  it("반지름으로 생긴 밑각을 두 기록과 대조하고 같은 쪽의 일치 및 반대쪽의 지름을 구별한다", () => {
    const f = family("center-directions");
    const positions = new Set<string>();
    for (const { content, answer } of f.cases) {
      const [eq1, eq2] = content.split(". ")[1].split("이고 ");
      const [m, n, q] = numbers(content);
      const both: Pair[] = [];
      let withoutSecond = 0;
      for (let u = 1; u < 90; u++)
        for (let v = 1; v < 90; v++) {
          const left = eq1.includes("+")
            ? u + v
            : eq1.includes("-")
              ? v - u
              : eq1.includes("AOB")
                ? 180 - u - u
                : u;
          if (left !== m) continue;
          withoutSecond++;
          if (
            q ? u * q === v * n : (eq2.includes("AOC") ? 180 - v - v : v) === n
          )
            both.push([u, v]);
        }
      expect(both).toHaveLength(1);
      expect(withoutSecond).toBeGreaterThan(1);
      const [u, v] = both[0];
      // Same side (u<v): the base angle of BOC is 90-(v-u);
      // subtract u from that and add v to it. Opposite sides give
      // two complements, even when O lies on BC.
      const expected: Pair[] = [];
      if (u < v) expected.push([90 - v, 90 + u]);
      if (v < u) expected.push([90 + v, 90 - u]);
      expected.push([90 - v, 90 - u]);
      expect(expected.flat(), content).toEqual(numbers(answer));
      const location = expected.map(([b, c]) => {
        const max = Math.max(180 - b - c, b, c);
        return max === 90 ? "빗변의 중점" : max > 90 ? "외부" : "내부";
      });
      expect(answer.match(/내부|외부|빗변의 중점/g)).toEqual(location);
      for (const place of location) positions.add(place);
      expect(() => f.solve(content.replace("이고 " + eq2, "이다"))).toThrow();
    }
    expect(positions.size).toBe(3);
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 1, 24))).not.toBe(f.cases[0].answer);
    expect(() => f.solve(replaceNumber(page, 1, 90))).toThrow();
  });

  it("두 내접원의 접선 조각을 양 끝에서 더해 보고, 세 변이 일직선이 되면 거부한다", () => {
    const f = family("shared-contact");
    for (const { content, answer } of f.cases) {
      const [legs, split] = content.split(". ")[2].split("이고 ");
      const [m, n] = numbers(legs),
        [k, p, q] = numbers(split);
      const a = n
        ? m
        : 50 + (legs.startsWith("$\\overline{\\mathrm{AB}}") ? m : -m);
      const b = n ? n : 50;
      const base = !k ? 20 : split.includes("BC") ? k : k + p;
      const l = !k
        ? base / 2
        : q
          ? (k * p) / (p + q)
          : split.includes("BC")
            ? p
            : k;
      const r = base - l;
      expect(Math.abs(a - b)).toBeLessThan(base);
      expect(base).toBeLessThan(a + b);
      // The true cevian lies strictly inside the simultaneous triangle
      // inequalities. The claimed gap must hold throughout that interval.
      const low = Math.max(Math.abs(a - l), Math.abs(b - r)),
        high = Math.min(a + l, b + r);
      expect(low).toBeLessThan(high);
      for (const t of [1, 2, 3]) {
        const ad = low + (t * (high - low)) / 4;
        const ae = (a + ad + l) / 2 - l,
          af = (b + ad + r) / 2 - r;
        const bg = a - ae,
          ch = b - af;
        expect(Math.min(ae, af, bg, ch, l - bg, r - ch)).toBeGreaterThan(0);
        expect(ae + l - bg).toBe(ad);
        expect(af + r - ch).toBe(ad);
        expect(Math.abs(ae - af)).toBe(numbers(answer)[0]);
        expect(answer, content).toContain(
          ae === af ? "겹치고" : ae > af ? "{E}$," : "{F}$,",
        );
        // The same base and the other side allow a different separation.
        expect(Math.abs(a + 1 - b)).toBeLessThan(base);
        expect(Math.abs(ae + 0.5 - af)).not.toBe(Math.abs(ae - af));
      }
      expect(() => f.solve(content.replace(legs + "이고 ", ""))).toThrow();
    }
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 0, 16))).toContain("\\frac{1}{2}");
    expect(() => f.solve(replaceNumber(page, 0, 27))).toThrow();
  });

  it("접선의 길이를 여섯 등분한 눈금으로 나눠 양수인 모든 조합과 잘린 둘레를 검사한다", () => {
    const f = family("cut-corner");
    const sizes = new Set<number>();
    for (const { content, answer } of f.cases) {
      const [perimeter, m, n] = numbers(content);
      const last = content.split("이고 ").at(-1)!;
      const total = last.includes("둘레")
        ? (m - perimeter) / 2
        : n
          ? (perimeter * n) / (m - n)
          : last.includes("+")
            ? m - perimeter
            : m;
      const x = perimeter / 2;
      const hits: Pair[] = [];
      let contrary = false;
      for (let i = 1; i < 6 * total; i++) {
        const y = i / 6,
          z = total - y;
        const a = x + y,
          b = x + z;
        const [s, t, u] = [6 * total, 6 * x + i, 6 * (x + total) - i].sort(
          (a, b) => a - b,
        );
        const pass = content.includes("평균")
          ? s < t && t < u && s + u === 2 * t
          : content.includes("두 배")
            ? 2 * s === u
            : s === t || t === u;
        if (pass) {
          expect(s + t).toBeGreaterThan(u);
          expect(a + b - total).toBeCloseTo(perimeter);
          hits.push([a, b]);
        } else contrary = true;
      }
      expect(hits.flat(), content).toEqual(numbers(answer));
      sizes.add(hits.length);
      expect(contrary).toBe(true);
      expect(() =>
        f.solve(content.replace(/에서 .*?\. 변/, "에서 변")),
      ).toThrow();
    }
    expect(sorted(sizes)).toEqual([1, 2, 3]);
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 1, 44))).toBe(
      "$(12,20)$, $(16,16)$, $(20,12)$",
    );
    expect(() => f.solve(replaceNumber(page, 1, 20))).toThrow();
  });
});

describe("평행사변형의 성질과 그 역", () => {
  it("두 조각의 기록을 모두 직사각형에서 재현한다. 비교 조건을 지우면 둘레나 절단선이 달라진다", () => {
    const f = family("central-cut");
    for (const { content, answer } of f.cases) {
      const [m, p, q] = numbers(content);
      const text = content.split(". ")[2];
      const candidates: number[][] = [];
      let more = 0;
      for (let width = 1; width <= 100; width++)
        for (let height = 1; height <= 100; height++) {
          const full = 2 * (width + height);
          const half = 2 * (width / 2 + height);
          const record = text.includes("세 사각형")
            ? full + 2 * half
            : text.includes("합은")
              ? full + half
              : text.includes("APQD")
                ? half
                : full;
          if (record !== m) continue;
          more++;
          const ok = q
            ? (text.includes("{PQ}") ? height : full) * q === half * p
            : full - half === p;
          if (ok) candidates.push([full, half, half, height / 2]);
        }
      expect(candidates, content).toEqual([numbers(answer)]);
      expect(more).toBeGreaterThan(1);
      expect(() =>
        f.solve(
          content.replace(/이고 \$[^$]*\$이다\. 세 둘레/, "이다. 세 둘레"),
        ),
      ).toThrow();
    }
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 1, 4))).toContain("{OP}}=\\frac{9}{2}");
    expect(() => f.solve(replaceNumber(page, 1, 13))).toThrow();
  });

  it("직사각형에서 양 끝으로부터 잰 두 선분의 교집합과 간격을 직접 대조한다", () => {
    const f = family("opposite-bisectors");
    const positions = new Set<string>();
    for (const { content, answer } of f.cases) {
      const [n, m] = numbers(content);
      const [, size, clue] = content.split(". ");
      const hits: Pair[] = [];
      let extra = false;
      // A fixed side, a half-perimeter, or the unsigned remainder
      // intersects a sum/difference equation in sixth-length units.
      for (let a = 1; a <= 600; a++)
        for (let b = 1; b <= 600; b++) {
          const measured = size.includes("AB")
            ? a
            : size.includes("AD")
              ? b
              : size.includes("CE")
                ? Math.abs(a - b)
                : 2 * (a + b);
          if (measured !== 6 * n) continue;
          const e = b,
            t = a - b;
          const overlap = a >= 2 * b ? 0 : b > a ? a : b - t;
          const reading = clue.includes("겹치는")
            ? overlap
            : clue.includes("중점")
              ? Math.abs(e - a / 2)
              : Math.abs(e - t);
          if (reading === 6 * m) {
            hits.push([a / 6, b / 6]);
            positions.add(
              e >= a
                ? e === a
                  ? "끝점"
                  : "바깥"
                : e > t
                  ? "역순"
                  : "순서대로",
            );
          } else extra = true;
        }
      expect(hits.flat(), content).toEqual(numbers(answer));
      expect(extra).toBe(true);
      expect(() => f.solve(content.replace(clue + ". ", ""))).toThrow();
    }
    expect(positions.size).toBe(4);
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 1, 8))).toBe("$(18,5)$, $(18,13)$");
    // Specifying the entire base as the overlap leaves infinitely many
    // choices for the longer sides.
    expect(() => f.solve(replaceNumber(f.cases[2].content, 1, 19))).toThrow();
  });

  it("세 쌍의 이웃한 변으로 실제 둘레의 중복 횟수를 세고, 일직선이 되는 세 변을 제외한다", () => {
    const f = family("three-completions");
    for (const { content, answer } of f.cases) {
      const [m, n, q] = numbers(content);
      const hits: number[][] = [];
      let other = false;
      for (let a = 1; a <= 40; a++)
        for (let b = a; b <= 40; b++)
          for (let c = b; c <= 40; c++) {
            if (c >= a + b) continue;
            const values = [2 * (a + b), 2 * (a + c), 2 * (b + c)];
            const [u, k, v] = values;
            if (u === v || (u !== k && k !== v)) continue;
            const sameMeasure = q
              ? u * n === v * m &&
                (content.includes("차는") ? v - u : u + v) === q
              : content.includes("차는")
                ? u + v === m && v - u === n
                : u === m && v === n;
            if (!sameMeasure) continue;
            if (
              (content.includes("작은 둘레를") && u !== k) ||
              (content.includes("큰 둘레를") && k !== v)
            )
              other = true;
            else hits.push([a, b, c]);
          }
      expect(hits.flat(), content).toEqual(numbers(answer));
      if (content.includes("점이 두 개이다")) expect(other).toBe(true);
      const record = content.split(". ")[2];
      expect(() => f.solve(content.replace(record + ". ", ""))).toThrow();
    }
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 1, 42))).toBe(
      "$(\\frac{7}{2},\\frac{21}{2},\\frac{21}{2})$",
    );
    expect(() => f.solve(replaceNumber(page, 1, 56))).toThrow();
  });

  it("세 넓이의 모든 배치에서 두 대각선의 네 조각을 만들고 고정된 꼭짓점으로 새 넓이를 검산한다", () => {
    const f = family("new-vertices");
    for (const { content, answer } of f.cases) {
      const [m, n, r, t] = numbers(content);
      if (content.includes("하나만")) {
        // Reconstruct all three ordered triangle areas; the label of
        // the repeated value is wholly absent from the two extremes.
        const hits = new Set<number>();
        let extra = false;
        for (let y = 1; y <= 60; y++)
          for (let z = 1; z <= 60; z++)
            for (let w = 1; w <= 60; w++) {
              const lo = Math.min(y, z, w),
                hi = Math.max(y, z, w),
                sum = y + z + w;
              if (
                r
                  ? lo * n !== hi * m || sum !== r
                  : content.includes("골라")
                    ? sum - hi !== m || sum - lo !== n
                    : lo !== m || hi !== n
              )
                continue;
              if ((y === z) === (w === z)) {
                extra = true;
                continue;
              }
              hits.add((4 * y * w) / z);
            }
        expect(sorted(hits), content).toEqual(numbers(answer));
        expect(extra).toBe(true);
        expect(() =>
          f.solve(content.replace(content.split(". ")[2] + ". ", "")),
        ).toThrow();
        continue;
      }
      const total = (m + n + r) / 2;
      const parts = t
        ? [m, n, r].map((v) => (v * t) / (m + n + r))
        : content.includes("골라")
          ? [total - m, total - n, total - r]
          : [m, n, r];
      const hits = new Set<number>();
      const relaxed = new Set<number>();
      for (const [i, j, k] of [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ]) {
        const [y, z, w] = [parts[i], parts[j], parts[k]];
        // Choose a right angle between diagonals; independent positive
        // half-diagonal lengths determine a strictly convex quadrilateral.
        const od = 2,
          oc = z,
          ao = w,
          bo = (2 * y) / z;
        expect((bo * oc) / 2).toBeCloseTo(y);
        expect((oc * od) / 2).toBe(z);
        expect((ao * od) / 2).toBe(w);
        const repaired = (2 * ao * (2 * bo)) / 2;
        relaxed.add(repaired);
        if (content.includes("AO}}>") && ao <= oc) continue;
        if (content.includes("BO}}>") && bo <= od) continue;
        if (content.includes("BO}}<") && bo >= od) continue;
        hits.add(repaired);
      }
      expect(sorted(hits), content).toEqual(numbers(answer));
      if (content.includes("AO}}>"))
        expect(relaxed.size).toBeGreaterThan(hits.size);
      expect(() =>
        f.solve(content.replace(content.split(". ")[2] + ". ", "")),
      ).toThrow();
    }
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 0, 3))).toBe("$6$, $24$, $216$");
    const strict = f.cases[3].content;
    expect(() => f.solve(replaceNumber(strict, 0, 8))).toThrow();
  });
});

describe("여러 가지 사각형의 성질과 성립 조건", () => {
  it("네 반직선에서 같은 길이를 재어 두 거리를 대조한다. 끝점과 반직선 바깥쪽도 빠뜨리지 않는다", () => {
    const f = family("diagonal-distances");
    let bounded = 0,
      unbounded = 0;
    for (const { content, answer } of f.cases) {
      const given = content.split(". ")[1];
      const [u, v, w] = numbers(given),
        m = numbers(content).at(-1)!;
      const a = w ? (w * u) / (u + v) : given.includes("+") ? (u + v) / 2 : u;
      const b = w ? (w * v) / (u + v) : given.includes("+") ? (u - v) / 2 : v;
      const listed = numbers(answer);
      const two = answer.includes("\\ge"),
        range = answer.includes("\\le");
      if (two) unbounded++;
      else if (range) bounded++;
      let extra = false;
      for (let length = 0; length <= 3 * (a + b + 2 * m); length += 0.25) {
        const r = Math.abs(a - length) / 2,
          s = Math.abs(b - length) / 2;
        const actual = content.includes("최댓값")
          ? Math.max(r, s)
          : content.includes("최솟값")
            ? Math.min(r, s)
            : content.includes("차는")
              ? Math.abs(r - s)
              : r + s;
        const shown = two
          ? (length > 0 && length <= listed[1]) || length >= listed[2]
          : range
            ? listed[0] <= length && length <= listed[1]
            : listed.includes(length);
        if (length && actual !== m) extra = true;
        if (shown !== (length > 0 && actual === m))
          throw Error(content + " / " + length);
      }
      expect(extra).toBe(true);
      expect(() => f.solve(content.replace(given + ". ", ""))).toThrow();
    }
    expect([bounded, unbounded]).toEqual([1, 1]);
    expect(f.solve(replaceNumber(f.cases[0].content, 2, 10))).toContain("=26$");
    // A square is also a rhombus. Equal reference diagonals collapse
    // all three interior breakpoints to the same length.
    expect(numbers(f.solve(replaceNumber(f.cases[0].content, 1, 22)))).toEqual([
      6, 38,
    ]);
    // Both distances cannot be at most 2 when their reference points are 5 apart.
    expect(() => f.solve(replaceNumber(f.cases[2].content, 2, 2))).toThrow();
  });

  it("회전 전후의 점을 두 개씩 고른 모든 조합을 원 위에서 확인하고 한 개 조건과 꼭짓점 겹침을 따로 검증한다", () => {
    const f = family("rotated-rectangle");
    const pairs = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ];
    let coincident = 0,
      multiple = 0,
      impossible = 0;
    for (const { content, answer } of f.cases) {
      const angle = content.split(". ")[0];
      const [m, n] = numbers(angle);
      const alpha = n
        ? (180 * m) / (m + n)
        : angle.includes("BAC}")
          ? 180 - 2 * m
          : angle.includes("차는")
            ? (180 - m) / 2
            : m;
      const cap = content.includes("예각")
        ? 90
        : content.includes("360")
          ? 360
          : 180;
      const source = [0, alpha, 180, 180 + alpha],
        hits: number[] = [];
      for (let x = 1; x < cap; x++) {
        const next = source.map((v) => (v + x) % 360);
        const separate = new Set([...source, ...next]).size === 8;
        let count = 0;
        for (const [i, j] of pairs)
          for (const [k, l] of pairs) {
            const [a, b, c, d] = [source[i], source[j], next[k], next[l]].sort(
              (r, s) => r - s,
            );
            // Equal consecutive angles at the centre give equal sides.
            if (b - a === 90 && c - b === 90 && d - c === 90) count++;
          }
        if (!count) continue;
        if (!separate) {
          coincident++;
          continue;
        }
        if (cap === 360 && count > 1) {
          multiple++;
          continue;
        }
        hits.push(x);
      }
      expect(hits, content).toEqual(numbers(answer));
      if (!hits.length) {
        impossible++;
        expect(answer).toContain("없다");
      }
      expect(() =>
        f.solve(
          content.replace("돌리기 전후의 여덟 꼭짓점이 모두 달라야 한다. ", ""),
        ),
      ).toThrow();
    }
    expect(Math.min(coincident, multiple, impossible)).toBeGreaterThan(0);
    expect(f.solve(replaceNumber(f.cases[0].content, 0, 30))).toBe("$30$");
    expect(() => f.solve(replaceNumber(f.cases[0].content, 0, 90))).toThrow();
  });

  it("양옆의 직각삼각형과 가운데 직사각형을 따로 합쳐 넓이와 둘레를 대조하고 넓이의 비가 없을 때의 반례를 찾는다", () => {
    const f = family("split-trapezoid");
    for (const { content, answer } of f.cases) {
      const [base, , record] = content.split(". ");
      const [m, n] = numbers(base),
        [d, p, q] = numbers(record);
      const rows: Pair[] = [];
      let extra = false;
      for (let x = 1; x <= 20; x++)
        for (let b = 1; b <= 50; b++) {
          const a = b + 2 * x;
          const baseMatches = n
            ? a * n === b * m
            : base.includes("-")
              ? a - b === m
              : base.includes("AB}}=")
                ? a === m
                : b === m;
          if (!baseMatches) continue;
          for (let t = 1; t < b; t++) {
            const h = 4 * x,
              leg = 5 * x;
            const v = b - t;
            const left = leg + x + t + h + t,
              right = leg + x + v + h + v;
            if (Math.abs(left - right) !== d) continue;
            const first = (x * h) / 2 + t * h,
              second = (x * h) / 2 + v * h;
            const ratioOK = record.includes("큰 넓이")
              ? Math.max(first, second) * q === Math.min(first, second) * p
              : record.includes("ABCD")
                ? first * q === (first + second) * p
                : first * q === second * p;
            if (!ratioOK) extra = true;
            else rows.push([x + t, t]);
          }
        }
      expect(rows.flat(), content).toEqual(numbers(answer));
      expect(extra).toBe(true);
      expect(() => f.solve(content.replace(record + ". ", ""))).toThrow();
    }
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 0, 15))).toBe("$(6,5)$");
    expect(() => f.solve(replaceNumber(page, 1, 12))).toThrow();
    expect(() => f.solve(replaceNumber(page, 2, 17))).toThrow();
  });
  it("두 밑변과 대각선을 따로 골라 수선 높이가 실제로 양수인지와 세 길이의 대소 관계를 전수 대조한다", () => {
    const f = family("shifted-diagonal");
    let flat = 0;
    for (const { content, answer } of f.cases) {
      const [, record, order] = content.split(". ");
      const [gap, t] = numbers(record);
      const rows: Pair[] = [];
      let extra = false;
      for (let a = 2; a < 2 * t; a++)
        for (let b = 1; b < a; b++) {
          if (a - b !== gap) continue;
          for (let d = 1; d <= t; d++) {
            const observed =
              d +
              (record.includes("AB}}") ? a : 0) +
              (record.includes("CD}}") ? b : 0);
            if (observed !== t) continue;
            const heightSquared = d * d - ((a + b) / 2) ** 2;
            if (heightSquared === 0) flat++;
            if (heightSquared <= 0) continue;
            if (
              (order.includes("\\ne") && a === d) ||
              (order.includes(">") && a <= d)
            )
              extra = true;
            else rows.push([a, b]);
          }
        }
      expect(rows.flat(), content).toEqual(numbers(answer));
      if (!order.startsWith("가능한")) {
        expect(extra).toBe(true);
        const relaxed = f.solve(content.replace(order + ". ", ""));
        expect(numbers(relaxed).length).toBeGreaterThan(rows.length * 2);
      }
      expect(() => f.solve(content.replace(record + ". ", ""))).toThrow();
    }
    expect(flat).toBeGreaterThan(0);
    const page = f.cases[0].content;
    expect(f.solve(replaceNumber(page, 1, 5))).toBe("$(5,1)$, $(6,2)$");
    expect(() => f.solve(replaceNumber(page, 1, 3))).toThrow();
  });
});

describe("평행선과 삼각형의 넓이", () => {
  it("대각선과 두 밑변을 수직으로 두고 선분 안팎을 훑어 삼각형 넓이를 직접 비교한다", () => {
    const f = family("line-areas");
    let before = 0,
      after = 0,
      midpoint = 0;
    for (const { content, answer } of f.cases) {
      const [base, clue] = content.split(". ");
      const [span, p, q] = numbers(base),
        [k, l] = numbers(clue);
      const a = base.includes("+") ? p + q : p;
      const b = base.includes("+")
        ? p - q
        : base.includes("ABCD}$의 넓이")
          ? q - p
          : q;
      const values: number[] = [];
      let counterexample = false;
      for (let x = -20 * span; x <= 20 * span; x += 1 / 8) {
        if (x === 0 || x === span) continue;
        const first = (Math.abs(x - span) * a) / 2;
        const second = (Math.abs(x) * b) / 2;
        const ok = l
          ? Math.max(first, second) * l === Math.min(first, second) * k
          : k
            ? first === second * k
            : first === second;
        if (!ok) {
          counterexample = true;
          continue;
        }
        values.push(Math.abs(x));
        if (x < 0) before++;
        if (x > span) after++;
        if (x === span / 2) midpoint++;
      }
      expect(sorted(values), content).toEqual(numbers(answer));
      expect(counterexample).toBe(true);
      expect(() => f.solve(content.replace(clue + ". ", ""))).toThrow();
    }
    expect(Math.min(before, after, midpoint)).toBeGreaterThan(0);
    expect(f.solve(replaceNumber(f.cases[0].content, 0, 8))).toBe("$6$, $12$");
    expect(() => f.solve(replaceNumber(f.cases[2].content, 3, 1))).toThrow();
    expect(() => f.solve(replaceNumber(f.cases[6].content, 1, 8))).toThrow();
  });

  it("넓이가 같은 삼각형에서 양 끝의 넓이를 먼저 빼고, 양 끝점을 허용해 버린 경우와 분할 비를 잃은 경우도 검출한다", () => {
    const f = family("marked-cuts");
    let edge = 0,
      equal = 0;
    for (const { content, answer } of f.cases) {
      const [, ratioLine, marks, , clue] = content.split(". ");
      const [p, q] = numbers(ratioLine),
        [n, m] = numbers(marks),
        [h, k] = numbers(clue);
      const total = ratioLine.includes("BE}}=") ? q : p + q;
      const bc = ratioLine.includes("CE}}:") ? q - p : p;
      const rows: Pair[] = [];
      let afterChange = 0;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const interior = i > 0 && i < n && j > 0 && j < m;
          const compare = (b: number, c: number) => {
            const L = b * i * m,
              R = c * j * n,
              M = (b + c) * n * m - L - R;
            return k
              ? M * k === (b + c) * n * m * h
              : h
                ? M === h * Math.abs(R - L)
                : clue.includes("크지")
                  ? (M === L && M <= R) || (M === R && M <= L)
                  : (M === L && M >= R) || (M === R && M >= L);
          };
          const present = compare(bc, total - bc);
          if (!interior) {
            if (present) edge++;
            continue;
          }
          if (compare(bc * 10 + 1, (total - bc) * 10) !== present)
            afterChange++;
          if (!present) continue;
          if (bc * i * m === (total - bc) * j * n) equal++;
          rows.push([i, j]);
        }
      expect(rows.flat(), content).toEqual(numbers(answer));
      expect(afterChange, content).toBeGreaterThan(0);
      expect(() => f.solve(content.replace(ratioLine + ". ", ""))).toThrow();
      expect(() => f.solve(replaceNumber(content, 2, 1))).toThrow();
      expect(() =>
        f.solve(content.replace("양 끝점은 세지 않는다. ", "")),
      ).toThrow();
    }
    expect(Math.min(edge, equal)).toBeGreaterThan(0);
    expect(f.solve(replaceNumber(f.cases[0].content, 4, 13))).toBe(
      "$(2,4)$, $(4,1)$",
    );
    expect(() => f.solve(replaceNumber(f.cases[0].content, 4, 27))).toThrow();
  });
});

it("숫자로 나타낸 각 조건을 바꾸면 다른 정답을 갖는 지면이 실제로 존재한다", () => {
  const failures: string[] = [];
  for (const f of families)
    for (const [idx, c] of f.cases.entries()) {
      let total = 0;
      // Vary a ratio as one observation, since the same ratio can be
      // written in arbitrarily many scales. Literal angle and rule bounds
      // belong to the grammar and are tested separately as tampering.
      const matches = [...c.content.matchAll(/\d+(?::\d+)*/g)];
      for (const [index, match] of matches.entries()) {
        const token = match[0],
          pos = match.index!;
        const fixed =
          (f.id.endsWith("turning-feet") && index === 0) ||
          (f.id.endsWith("rotated-rectangle") && index > 0) ||
          (f.id.endsWith("marked-cuts") &&
            c.content.includes("차의") &&
            index === 3);
        const edit = (change: string) =>
          c.content.slice(0, pos) +
          change +
          c.content.slice(pos + token.length);
        if (fixed) {
          expect(() => f.solve(edit("91"))).toThrow();
          continue;
        }
        const parts = token.split(":").map(Number);
        const alternatives = new Set<string>();
        for (const [i, v] of parts.entries()) {
          for (const x of [
            v + 1,
            v - 1,
            v + 2,
            v - 2,
            2 * v,
            3 * v,
            Math.floor(v / 2),
            ...Array.from({ length: 65 }, (_, i) => i + 1),
          ]) {
            if (x < 1 || x === v || x > 999) continue;
            alternatives.add(parts.map((u, j) => (i === j ? x : u)).join(":"));
          }
        }
        if (parts.length === 2)
          for (let p = 1; p <= 24; p++)
            for (let q = 1; q <= 24; q++) alternatives.add(p + ":" + q);
        let changed = false;
        for (const candidate of alternatives) {
          try {
            const other = f.solve(edit(candidate));
            if (other !== c.answer) {
              changed = true;
              total++;
              break;
            }
          } catch {
            continue;
          }
        }
        if (!changed) failures.push(f.id + "#" + idx + " at " + token);
      }
      expect(total, c.content).toBeGreaterThan(0);
    }
  expect(failures).toEqual([]);
});

it("서술형 답란을 포함한 첫 페이지와 교사용 해설의 폭과 높이를 점검한다", () => {
  for (const f of families) {
    const adapter = createReasoningFamily(f);
    for (let i = 0; i < f.cases.length; i++) {
      const { content, solution, answer, rubric } = adapter.generate(0, i);
      if (rubric?.revision !== 2) throw Error(f.id);
      const assessment = assessSeat(
        {
          content,
          nativeDescriptive: {
            rubric,
            requirements: [
              {
                requirementId: REASONING_REQUIREMENT_ID,
                text: content,
                criterionIds: rubric.criteria.map((c) => c.criterionId),
              },
            ],
            modelAnswer: solution,
          },
        },
        JASEUP_MEASURED_PX.firstPageSlot,
      );
      const width = displayWidth(content);
      const height = estimateSolutionPx(solution);
      expect(assessment.risky, content).toBe(false);
      expect(width, content).toBeLessThan(OVERFLOW_WIDTH_LIMIT);
      expect(height, content).toBeLessThan(
        JASEUP_MEASURED_PX.answerSolutionsFull,
      );
      const original = f.cases.find((c) => c.content === content)!;
      const methods = original.methods.flatMap((m) => Object.values(m));
      for (const mark of methods)
        expect(displayWidth(mark), mark).toBeLessThanOrEqual(110);
      const text = [content, solution, answer, ...methods].join("\n");
      expect(text.replace(/\$[^$\n]+\$/g, "")).not.toMatch(/[a-zA-Z$\\]/);
      for (const [formula] of text.matchAll(/\$[^$\n]+\$/g)) {
        expect(displayWidth(formula), formula).toBeLessThanOrEqual(52);
        if (
          /(?<!\\(?:overline|overrightarrow|overleftrightarrow)\{)\\mathrm\{[A-Z]{2}\}/.test(
            formula,
          )
        )
          throw Error(formula);
        if (/[A-Z]/.test(formula.replace(/\\mathrm\{[A-Z]+\}/g, "")))
          throw Error(formula);
      }
    }
  }
});
