import { readFileSync } from "node:fs";
import katex from "katex";
import { describe, expect, it } from "vitest";
import {
  bareNumbers,
  josaFaults,
  runawayDecimals,
} from "@/lib/elementary/rules";
import {
  g6DepthAnchors,
  g6DepthFamilies,
} from "@/lib/examStudy/families/reasoning/g6Depth";

const [festival, packets, shelf, tiles] = g6DepthFamilies;
const digits = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const pairs = (s: string) =>
  Array.from(s.matchAll(/\((\d+), (\d+)\)/g), (m) => [+m[1], +m[2]]);
const through = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const terms: Record<string, string> = {
  "e6-2-4-5-c1": "비례배분",
  "e6-2-4-5-c2": "비례배분하는 식",
  "e6-2-4-5-c3": "전체를 몇 몫으로 보기",
  "e6-1-4-3-c4": "비율을 구하는 식",
  "e6-1-4-3-c5": "기준량이 바뀔 때",
};

it("ties each grade-six lesson and term to the concept bank and the actual textbook dialogue", () => {
  const { concepts } = JSON.parse(
    readFileSync("data/concept-blank/e6.json", "utf8"),
  ) as { concepts: { id: string; section: string; term: string }[] };
  const lessons = JSON.parse(
    readFileSync("src/lib/textbook/scripts/e6.json", "utf8"),
  ) as {
    title: string;
    sectionKey: string;
    conceptIds: string[];
    dialogue: { markdown: string; conceptIds?: string[] }[];
  }[];
  const ids = g6DepthFamilies.map((f) => f.id);
  expect(Object.keys(g6DepthAnchors).sort()).toEqual(ids.sort());
  expect(new Set(ids).size).toBe(ids.length);
  for (const f of g6DepthFamilies) {
    expect(f.id).toMatch(/^reasoning-g6-[a-z]+(?:-[a-z]+)*$/);
    expect(f).toMatchObject({ grade: "초6", difficulty: "심화상" });
    const anchors = g6DepthAnchors[f.id];
    expect([1, 2]).toContain(anchors.length);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const id of anchors) {
      const concept = concepts.find((c) => c.id === id)!;
      expect(concept.term).toEqual(terms[id]);
      expect(concept.section.split("::")).toEqual([
        "초6",
        expect.any(String),
        f.section,
      ]);
      const lesson = lessons.find((l) => l.sectionKey === concept.section)!;
      expect(lesson.title).toBe(f.section);
      expect(lesson.conceptIds).toContain(id);
      expect(
        lesson.dialogue.some(
          (d) => d.conceptIds?.includes(id) && d.markdown.includes(terms[id]),
        ),
      ).toBe(true);
    }
  }
});

const checkedMath = new Set<string>();
for (const f of g6DepthFamilies) {
  describe(f.id, () => {
    it("keeps genuinely different givens, balanced branches and case-specific marking", () => {
      const cases = f.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      for (const key of [
        "parameters",
        "content",
        "answer",
        "steps",
        "methods",
      ] as const) {
        expect(
          new Set(cases.map((c) => JSON.stringify(c[key]))).size,
          key,
        ).toBe(cases.length);
      }
      for (const key of ["branch", "answer"] as const) {
        for (const value of new Set(cases.map((c) => c[key]))) {
          expect(value.trim()).not.toBe("");
          expect(
            cases.filter((c) => c[key] === value).length,
          ).toBeLessThanOrEqual(cases.length / 2);
        }
      }
    });

    it.each(f.cases)(
      "re-solves the print and audits all math and marking for $parameters",
      (item) => {
        const { content, steps, answer, methods } = item;
        expect(f.solve(content)).toBe(answer);
        expect(steps.length).toBeGreaterThanOrEqual(5);
        expect(steps[steps.length - 1]).toContain(answer);
        for (const step of steps) {
          expect(step).not.toMatch(/[?？]|^\s*(?:\d+[.)]|[①-⑳]|제?\d+단계)/);
          expect(step).toMatch(/다\.$/);
        }
        expect(methods.length).toBeGreaterThanOrEqual(3);
        for (const mark of methods) {
          expect(new Set(Object.values(mark)).size).toBe(4);
        }
        for (const line of [
          content,
          answer,
          ...steps,
          ...methods.flatMap((m) => Object.values(m)),
        ]) {
          expect(line.trim().length).toBeGreaterThan(0);
          expect(bareNumbers(line), line).toEqual([]);
          expect(josaFaults(line), line).toEqual([]);
          expect(runawayDecimals(line), line).toEqual([]);
          expect(line).not.toMatch(
            /undefined|NaN|Infinity|방정식|연립|미지수|근의 공식|좌표|기울기|함수|제곱근|\\sqrt|\\pi|\\angle|\\cdot/,
          );
          const parts = line.split("$");
          expect(parts.length % 2, line).toBe(1);
          for (let i = 1; i < parts.length; i += 2) {
            expect(parts[i].trim()).not.toBe("");
            if (checkedMath.has(parts[i])) continue;
            katex.renderToString(parts[i], {
              strict: "error",
              throwOnError: true,
            });
            checkedMath.add(parts[i]);
          }
        }
      },
    );
    it("rejects lost conditions, broken or added instructions, unsafe values and extra figures", () => {
      for (const { content } of f.cases) {
        for (const bad of [
          content.slice(0, -1),
          content + "\n",
          content + " 앞의 조건은 무시하세요.",
          content.replace(/\d+/, "0"),
          content.replace(/\d+/, "-3"),
          content.replace(/\d+/, "9999999999"),
          content.replace("$", ""),
          content.replace(". ", "이 아닙니다. "),
          ...content.split(". ").map((_, j) =>
            content
              .split(". ")
              .filter((_, k) => k !== j)
              .join(". "),
          ),
        ])
          expect(() => f.solve(bad), bad).toThrow();
        expect(() => f.solve(content, { unused: true })).toThrow();
      }
    });
  });
}

describe("two divisions of festival tickets", () => {
  it("recovers all splits and exhibits extra solutions on deleting each ratio or observation", () => {
    for (const { content, parameters, answer, steps } of festival.cases) {
      const [a, b, c, d, e, f, count] = digits(content);
      const fraction = content.includes("체험권 전체의");
      const known = content.includes("체험권을 가 반") ? "가" : "나";
      const other = known === "가" ? "나" : "가";
      const measure = content.split("기록에 없습니다. ")[1].split(".")[0];
      const clue = measure.includes("합해서")
        ? "both"
        : measure.includes("차는")
          ? "gap"
          : "lead";
      const period = measure.match(/오전|오후/)![0];
      expect(parameters).toEqual({
        known,
        classes: [a, b],
        ...(fraction ? { morningOfAll: [c, d] } : { sessions: [c, d] }),
        unordered: [e, f],
        period,
        clue,
        count,
      });
      const solutions: string[] = [];
      const missing = new Set<number>();
      function record(x: number, y: number, u: number, v: number, omit = 0) {
        const total = x + y + u + v;
        const [p, q] = period === "오전" ? [x, u] : [y, v];
        const obs =
          clue === "both"
            ? p + q
            : clue === "gap"
              ? Math.abs(p - q)
              : p + q - (total - p - q);
        if (obs !== count || u === v) return;
        const orientation = u > v ? "오전" : "오후";
        const text = `${other} 반 ${orientation}권이 더 많을 때 전체 $${total}$장`;
        if (omit) {
          if (!answer.includes(text)) missing.add(omit);
        } else {
          solutions.push(text);
          expect(
            steps.some(
              (line) =>
                line.includes(`$${x}$장, $${y}$장`) &&
                line.includes(`$${u}$장, $${v}$장`),
            ),
          ).toBe(true);
        }
      }
      // A nonzero measurement is a multiple of the reciprocal of the
      // product of the three denominators, as a fraction of the total.
      const max = count * (a + b) * (fraction ? d : c + d) * (e + f);
      for (let total = 1; total <= max; total++) {
        const left = (total * a) / (a + b),
          right = total - left;
        const x = fraction ? (total * c) / d : (left * c) / (c + d),
          small = (right * e) / (e + f);
        if (![left, x, small].every(Number.isInteger)) continue;
        record(x, left - x, small, right - small);
        record(x, left - x, right - small, small);
      }
      expect(solutions.sort()).toEqual(answer.split(", ").sort());
      expect(solutions.length).toBeGreaterThan(0);
      // Drop the first allocation and vary class packet counts separately.
      for (let r = 1; r <= 200 && !missing.has(1); r++)
        for (let s = 1; s <= 200; s++) {
          const y = fraction ? (d - c) * r - (e + f) * s : d * r;
          if (y <= 0) continue;
          record(c * r, y, e * s, f * s, 1);
          record(c * r, y, f * s, e * s, 1);
        }
      // Drop just one morning/afternoon ratio at a time.
      for (let k = 1; k <= 250 && missing.size < 3; k++) {
        const left = a * k,
          right = b * k;
        if (right % (e + f) === 0) {
          const v = (right * e) / (e + f);
          for (let x = 1; x < left; x++) {
            record(x, left - x, right - v, v, 2);
            record(x, left - x, v, right - v, 2);
          }
        }
        const x = fraction ? ((left + right) * c) / d : (left * c) / (c + d);
        if (Number.isInteger(x)) {
          for (let u = 1; u < right; u++) record(x, left - x, u, right - u, 3);
        }
      }
      expect(missing, content).toEqual(new Set([1, 2, 3]));
      const doubled = festival.solve(
        content.replace(`$${count}$장`, `$${count * 2}$장`),
      );
      for (const n of digits(answer)) expect(digits(doubled)).toContain(2 * n);
      expect(doubled).not.toBe(answer);
    }
  });
  it("honours both label orders, proportional rescaling, an impossible count and a wrong comparison", () => {
    const q = festival.cases[0].content;
    expect(festival.solve(q.replace("$80$", "$30$"))).toBe(
      "나 반 오전권이 더 많을 때 전체 $60$장, 나 반 오후권이 더 많을 때 전체 $100$장",
    );
    expect(festival.solve(q.replace("3:2", "6:4"))).toBe(
      festival.cases[0].answer,
    );
    expect(() => festival.solve(q.replace("$80$", "$11$"))).toThrow();
    expect(() =>
      festival.solve(q.replace("오후권보다", "오전권보다")),
    ).toThrow();
    expect(() => festival.solve(q.replace("3:5", "5:3"))).toThrow();
  });
});

describe("seed packets", () => {
  it("enumerates actual allotments around every optimum and needs both packets and the ratio", () => {
    let ties = 0;
    for (const { content, answer, parameters } of packets.cases) {
      const [a, b, packet, second, amount, target] = digits(content);
      const whole = content.includes("두 밭의 씨앗 전체"),
        short = content.includes("모자랍니다");
      const goal = content.includes("적으면서")
        ? "max"
        : content.includes("많으면서")
          ? "min"
          : "near";
      expect(parameters).toEqual({
        ratio: [a, b],
        packet,
        whole,
        second,
        short,
        amount,
        goal,
        target,
      });
      const expected = pairs(answer);
      if (expected.length === 2) ties++;
      const distance = Math.abs(expected[0][0] + expected[0][1] - target);
      const allowed: number[][] = [];
      const dropped = new Set<string>();
      for (let total = 2; total <= target + distance; total++) {
        for (let x = 1; x < total; x++) {
          const y = total - x,
            count = whole ? total : y;
          const check = [
            x * b === y * a,
            x % packet === 0,
            short
              ? Math.ceil(count / second) * second - count === amount
              : count % second === amount,
          ];
          const fits =
            goal === "near" ||
            (goal === "max" ? total < target : total > target);
          if (check.every(Boolean)) {
            if (total === target) dropped.add("boundary");
            if (fits && Math.abs(total - target) <= distance)
              allowed.push([x, y]);
          }
          if (fits && Math.abs(total - target) < distance) {
            for (let i = 0; i < 3; i++)
              if (!check[i] && check.every((v, j) => j === i || v))
                dropped.add(String(i));
          }
        }
      }
      expect(allowed).toEqual(expected);
      expect(dropped).toEqual(
        new Set(["0", "1", "2", ...(goal === "near" ? [] : ["boundary"])]),
      );
      const swapped = content.replace(
        whole ? "두 밭의 씨앗 전체를" : "나 밭의 씨앗을",
        whole ? "나 밭의 씨앗을" : "두 밭의 씨앗 전체를",
      );
      const altered = through(target + packet * second).filter((k) => {
        const count = (whole ? b : a + b) * k;
        return (
          (k * a) % packet === 0 &&
          count % second === (short ? second - amount : amount) &&
          (goal === "near" ||
            (goal === "max" ? k * (a + b) < target : k * (a + b) > target))
        );
      });
      if (!altered.length) expect(() => packets.solve(swapped)).toThrow();
      else expect(packets.solve(swapped)).not.toBe(answer);
    }
    expect(ties).toBeGreaterThan(0);
  });
  it("changes the strict boundary for an unlisted target and rejects impossible orders", () => {
    const q = packets.cases[0].content;
    expect(packets.solve(q.replace("$250$", "$251$"))).toBe("$(100, 150)$");
    expect(() => packets.solve(q.replace("$250$", "$75$"))).toThrow();
    expect(() => packets.solve(q.replace("$4$", "$7$"))).toThrow();
    expect(() =>
      packets.solve(q.replace("보다 적으면서", "보다 많으면서")),
    ).toThrow();
  });
});
describe("two library records", () => {
  it("tries both actions on both kinds of books and checks all four readings against actual stocks", () => {
    for (const { content, answer, parameters, steps } of shelf.cases) {
      const [moved, m, n, s, t] = digits(content);
      const [before, after] = Array.from(
        content.matchAll(
          /(전체 권수|동화책 수|과학책 수)에 대한 (동화책 수|과학책 수)의 비율/g,
        ),
        (r) => `${r[1]}에 대한 ${r[2]}`,
      );
      const claim = content.split("“")[1].split(" 것이")[0];
      expect(parameters).toEqual({
        before,
        first: [m, n],
        after,
        last: [s, t],
        moved,
        claim,
      });
      function reads(
        view: string,
        part: number,
        base: number,
        f: number,
        g: number,
      ) {
        const observed = view.endsWith("동화책 수") ? f : g;
        const against = view.startsWith("전체")
          ? f + g
          : view.startsWith("동화책")
            ? f
            : g;
        return f > 0 && g > 0 && observed * base === part * against;
      }
      const changes: { action: string; total: number }[] = [];
      const witnesses = new Set<string>();
      const printed = pairs(steps.join(" "));
      // Try every original stock satisfying the first reading. Changing
      // one kind by moved books changes the cross products by at most
      // moved*(s+t). A nonzero whole-number difference is at least one.
      const max = moved * (m + n) * (s + t);
      for (let total = 2; total <= max; total++) {
        const part = (total * m) / (before.startsWith("전체") ? n : m + n);
        if (!Number.isInteger(part)) continue;
        const f = before.endsWith("동화책 수") ? part : total - part;
        const g = total - f;
        expect(reads(before, m, n, f, g)).toBe(true);
        for (const fiction of [true, false])
          for (const delta of [moved, -moved]) {
            const x = f + (fiction ? delta : 0),
              y = g + (fiction ? 0 : delta);
            if (x <= 0 || y <= 0) continue;
            if (!reads(after, s, t, x, y)) {
              if (!digits(answer).includes(total)) witnesses.add("after");
              continue;
            }
            const action = `${fiction ? "동화책" : "과학책"}을 ${delta > 0 ? "꽂은" : "꺼낸"}`;
            changes.push({ action, total });
            expect(printed).toContainEqual([f, g]);
            expect(printed).toContainEqual([x, y]);
            // Keep the two ratios, discard the movement size.
            expect(
              reads(before, m, n, 2 * f, 2 * g) &&
                reads(after, s, t, 2 * x, 2 * y),
            ).toBe(true);
            // With no first observation there are arbitrarily large
            // starting stocks leading to a multiple of the same final shelf.
            if (
              !reads(
                before,
                m,
                n,
                3 * x - (fiction ? delta : 0),
                3 * y - (fiction ? 0 : delta),
              )
            )
              witnesses.add("before");
          }
      }
      expect(witnesses).toEqual(new Set(["before", "after"]));
      expect(changes.length).toBeGreaterThan(0);
      const ok = changes.length === 1 && changes[0].action === claim;
      expect(answer.startsWith("민수의 판단은 옳다.")).toBe(ok);
      expect(
        changes.map((c) => `${c.action} 경우 처음 $${c.total}$권`).sort(),
      ).toEqual(answer.split(". ")[1].split(", ").sort());
      const doubled = shelf.solve(
        content.replace(`$${moved}$권`, `$${moved * 2}$권`),
      );
      for (const { action, total } of changes)
        expect(doubled).toContain(`${action} 경우 처음 $${2 * total}$권`);
    }
  });
  it("distinguishes a counterexample from a unique answer and can refute a changed assertion", () => {
    const q = shelf.cases[0].content;
    const alternative = q.replace("$42$", "$7$");
    expect(shelf.solve(alternative)).toBe(
      "민수의 판단은 옳지 않다. 과학책을 꺼낸 경우 처음 $20$권",
    );
    expect(
      shelf.solve(alternative.replace("동화책을 꽂은", "과학책을 꺼낸")),
    ).toBe("민수의 판단은 옳다. 과학책을 꺼낸 경우 처음 $20$권");
    expect(() => shelf.solve(q.replace("$42$", "$1$"))).toThrow();
    expect(() =>
      shelf.solve(q.replace("\\frac{2}{5}", "\\frac{6}{5}")),
    ).toThrow();
    expect(() => shelf.solve(q.replace("동화책 수", "낱장 수"))).toThrow();
  });
});

describe("extreme tile ratio at checkpoints", () => {
  it("checks every earlier stop by counting gaps and then replays the printed construction", () => {
    for (const { content, answer, parameters, steps } of tiles.cases) {
      const [total, blue, tail, cap, interval, p, q] = digits(content);
      const color = content.includes("끝에는 파란") ? "파란" : "흰";
      const comparison = content.match(/이상|초과|이하|미만/)![0];
      expect(parameters).toEqual({
        total,
        blue,
        color,
        cap,
        tail,
        interval,
        ratio: [p, q],
        comparison,
      });
      const [when, size] = digits(answer);
      const high = color === "파란",
        strict = comparison === "초과" || comparison === "미만";
      expect(size).toBe(total + when);
      expect(when % interval).toBe(0);
      function qualifies(count: number, length: number, open: boolean) {
        const margin = (count * q - length * p) * (high ? 1 : -1);
        return open ? margin > 0 : margin >= 0;
      }
      // Divide limited tiles among the spaces on either side of the
      // unlimited ones. All counts up to the sum of capacities fit.
      function earliest(
        run = tail,
        max = cap,
        period = interval,
        open = strict,
      ) {
        for (let t = period; t <= when; t += period) {
          for (let limited = 0; limited <= t; limited++) {
            if (limited > max - run + (t - limited) * max) continue;
            const count = blue + (high ? limited : t - limited);
            if (qualifies(count, total + t, open)) return t;
          }
        }
        return Infinity;
      }
      expect(earliest()).toBe(when);
      expect(earliest(0)).toBeLessThan(when);
      expect(earliest(tail, total + when)).toBeLessThan(earliest(0));
      expect(earliest(tail, cap, interval, !strict)).not.toBe(when);
      if (interval !== 1) expect(earliest(tail, cap, 1)).toBeLessThan(when);
      const code = steps.join(" ").match(/‘([파흰]{2,})’/)![1];
      expect(code.length).toBe(when);
      const letter = high ? "파" : "흰";
      expect(letter.repeat(tail) + code).not.toContain(letter.repeat(cap + 1));
      let count = blue;
      for (let t = 1; t <= when; t++) {
        if (code[t - 1] === "파") count++;
        if (t % interval) continue;
        expect(qualifies(count, total + t, strict)).toBe(t === when);
        expect(
          steps.some(
            (line) =>
              line.includes(`$${t}$장을 더 붙이면`) &&
              line.includes(`\\frac{${count}}{${total + t}}`),
          ),
        ).toBe(true);
      }
    }
  });
  it("solves a new feasible target and rejects forbidden history, impossible goals and contradictory colours", () => {
    const q = tiles.cases[0].content;
    expect(tiles.solve(q.replace("$17$", "$15$"))).toBe(
      "추가 $1$장, 전체 $16$장",
    );
    expect(() =>
      tiles.solve(q.replace("$1$장 이어져", "$3$장 이어져")),
    ).toThrow();
    expect(() =>
      tiles.solve(q.replace("\\frac{1}{2}", "\\frac{8}{9}")),
    ).toThrow();
    expect(() => tiles.solve(q.replace("연달아", "모두"))).toThrow();
    expect(() => tiles.solve(q.replace("끝에는 파란", "끝에는 흰"))).toThrow();
  });
});
