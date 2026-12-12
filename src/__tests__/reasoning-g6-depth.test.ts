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

const [
  festival,
  packets,
  shelf,
  tiles,
  water,
  cutBlock,
  halfCircles,
  ribbon,
  awards,
  library,
] = g6DepthFamilies;
const digits = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const pairs = (s: string) =>
  Array.from(s.matchAll(/\((\d+), (\d+)\)/g), (m) => [+m[1], +m[2]]);
const through = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const terms: Record<string, string> = {
  "e6-2-1-2-c2": "분모가 다른 (분수)$\\div$(분수)",
  "e6-2-1-2-c3": "통분하는 까닭",
  "e6-1-6-2-c4": "직육면체의 부피",
  "e6-2-5-4-c2": "원의 넓이",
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
  expect(ids.length).toBeGreaterThanOrEqual(10);
  expect(
    g6DepthFamilies.filter((f) => f.section === "2-4-5 비례배분").length,
  ).toBeGreaterThanOrEqual(4);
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

// Re-read numeric equalities independently of the authors' helpers. Keep
// fractions as integer pairs so a rounded decimal cannot pass as an equality.
type Exact = [number, number];
function readExpression(input: string): Exact {
  const source = input
    .replace(/(\d)(?=\\frac)/g, "$1+")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "(($1)/($2))")
    .replace(/\\times/g, "*")
    .replace(/\\div|:/g, "/");
  const tokens = source.match(/\d+(?:\.\d+)?|[-+/()*]/g) ?? [];
  if (tokens.join("") !== source) throw new Error(input);
  let cursor = 0;
  function atom(): Exact {
    const t = tokens[cursor++];
    if (t === "(") {
      const n = sum();
      if (tokens[cursor++] !== ")") throw new Error(input);
      return n;
    }
    if (!t || !/^\d/.test(t)) throw new Error(input);
    return [Number(t.replace(".", "")), 10 ** (t.split(".")[1]?.length ?? 0)];
  }
  function product(): Exact {
    let [a, b] = atom();
    while (tokens[cursor] === "*" || tokens[cursor] === "/") {
      const times = tokens[cursor++] === "*";
      const [x, y] = atom();
      a *= times ? x : y;
      b *= times ? y : x;
      if (!b) throw new Error(input);
    }
    return [a, b];
  }
  function sum(): Exact {
    let [a, b] = product();
    while (tokens[cursor] === "+" || tokens[cursor] === "-") {
      const sign = tokens[cursor++] === "+" ? 1 : -1;
      const [x, y] = product();
      a = a * y + sign * x * b;
      b *= y;
    }
    return [a, b];
  }
  const value = sum();
  if (cursor !== tokens.length) throw new Error(input);
  return value;
}
function checkArithmetic(math: string) {
  const parts = math
    .replace(/\\,\\mathrm\{(?:cm|m)\}(?:\^[23])?$/, "")
    .split(/([=<>])/);
  let [a, b] = readExpression(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const [x, y] = readExpression(parts[i + 1]);
    const left = a * y,
      right = b * x;
    if (!Number.isSafeInteger(left) || !Number.isSafeInteger(right))
      throw new Error(math);
    const relation = left === right ? "=" : left > right ? ">" : "<";
    if (relation !== parts[i]) throw new Error(math);
    [a, b] = [x, y];
  }
}
it("detects a false intermediate value, a reversed comparison and an incorrect mixed number", () => {
  expect(() => checkArithmetic("8\\div2=3=4")).toThrow();
  expect(() => checkArithmetic("\\frac{1}{3}>\\frac{1}{2}")).toThrow();
  expect(() => checkArithmetic("7\\div2=3\\frac{1}{4}")).toThrow();
  expect(() => checkArithmetic("3.14\\times5=15.71\\,\\mathrm{cm}")).toThrow();
});

const checkedMath = new Set<string>();
for (const f of g6DepthFamilies) {
  describe(f.id, () => {
    it("keeps genuinely different givens, balanced branches and case-specific marking", () => {
      const cases = f.cases;
      expect(cases.length).toBeGreaterThanOrEqual(12);
      const wording = cases.map((c) =>
        c.content.replace(/\d+(?:\.\d+)?/g, "#"),
      );
      expect(new Set(wording).size, "questions differing only in numbers").toBe(
        cases.length,
      );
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
            if (/[=<>]/.test(parts[i]) && !parts[i].includes("\\overline"))
              checkArithmetic(parts[i]);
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
          ...content.split(". ").flatMap((sentence, j) =>
            // For circles, omitting the optional integer restriction gives another
            // valid question. Its extra answers are checked separately below.
            sentence.startsWith("두 작은 반원의 반지름은")
              ? []
              : content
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
                line.includes(`$${x}+${y}=${x + y}$장`) &&
                line.includes(`$${u}+${v}=${u + v}$장`) &&
                line.includes(`$${x + y}:${u + v}=${a}:${b}$`) &&
                line.includes(
                  `$${Math.min(u, v)}:${Math.max(u, v)}=${e}:${f}$`,
                ),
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
    expect(
      shelf.cases.filter((item) =>
        item.answer.startsWith("민수의 판단은 옳다."),
      ).length,
    ).toBe(shelf.cases.length / 2);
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
      const [total, blue, tail, cap, ...conditions] = digits(content);
      const reference = content.includes("줄의 전체 길이")
        ? "length"
        : content.includes("흰 타일 수에 대한")
          ? "white"
          : "all";
      const width = reference === "length" ? conditions.shift()! : 1;
      const [interval, p, q] = conditions;
      const color = content.includes("끝에는 파란") ? "파란" : "흰";
      const comparison = content.match(/이상|초과|이하|미만/)![0];
      expect(parameters).toEqual({
        total,
        blue,
        color,
        cap,
        tail,
        interval,
        reference,
        ...(reference === "length" ? { width } : {}),
        ratio: [p, q],
        comparison,
      });
      const [when, size] = digits(answer);
      const high = color === "파란",
        strict = comparison === "초과" || comparison === "미만";
      expect(size).toBe(total + when);
      expect(when % interval).toBe(0);
      function qualifies(
        count: number,
        length: number,
        open: boolean,
        scale = width,
      ) {
        const white = length - count;
        const current =
          reference === "white"
            ? count / white
            : (count * scale) / (white + count * scale);
        const margin = (current - p / q) * (high ? 1 : -1);
        return open ? margin > 0 : margin >= 0;
      }
      // Divide limited tiles among the spaces on either side of the
      // unlimited ones. All counts up to the sum of capacities fit.
      function earliest(
        run = tail,
        max = cap,
        period = interval,
        open = strict,
        scale = width,
      ) {
        for (let t = period; t <= when; t += period) {
          for (let limited = 0; limited <= t; limited++) {
            if (limited > max - run + (t - limited) * max) continue;
            const count = blue + (high ? limited : t - limited);
            if (qualifies(count, total + t, open, scale)) return t;
          }
        }
        return Infinity;
      }
      expect(earliest()).toBe(when);
      expect(earliest(0)).toBeLessThan(when);
      expect(earliest(tail, total + when)).toBeLessThan(earliest(0));
      expect(earliest(tail, cap, interval, !strict)).not.toBe(when);
      if (reference === "length") {
        expect(earliest(tail, cap, interval, strict, 1)).not.toBe(when);
      }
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
  it("uses the stated reference quantity and the different lengths in unlisted questions", () => {
    const relative = tiles.cases[1].content;
    const measured = tiles.cases[3].content;
    expect(tiles.solve(relative.replace("{5}{2}", "{2}{1}"))).toBe(
      "추가 $2$장, 전체 $25$장",
    );
    expect(tiles.solve(measured.replace("$5$배", "$4$배"))).toBe(
      "추가 $11$장, 전체 $30$장",
    );
    expect(() =>
      tiles.solve(
        measured.replace(
          "줄의 전체 길이에 대한 파란 부분 길이",
          "전체 타일 수에 대한 파란 타일 수",
        ),
      ),
    ).toThrow();
    expect(() =>
      tiles.solve(
        relative.replace(
          "흰 타일 수에 대한 파란 타일 수",
          "줄의 전체 길이에 대한 파란 부분 길이",
        ),
      ),
    ).toThrow();
    expect(() =>
      tiles.solve(relative.replace("흰 타일 수에 대한", "전체 타일 수에 대한")),
    ).toThrow();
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
function measurements(text: string) {
  return Array.from(
    text.matchAll(/\$(\d+(?:\.\d+)?)\\,\\mathrm\{cm\}(?:\^[23])?\$/g),
    (m) => Number(m[1]),
  );
}
const volumeText = (n: number) => `$${n}\\,\\mathrm{cm}^3$`;

describe("the volume of water with the same block in two positions", () => {
  it("checks every interval of water volumes, immersion boundaries and changes to each dimension and direction", () => {
    const names = ["가장 짧은", "중간 길이의", "가장 긴"];
    let touching = 0,
      two = 0;
    for (const { content, parameters, answer, steps } of water.cases) {
      const values = measurements(content);
      const depth = values.pop()!;
      const sides = values.splice(-3);
      const base = values.length === 1 ? values[0] : values;
      const heights = Array.from(
        content.matchAll(/(가장 짧은|중간 길이의|가장 긴) 모서리/g),
        (m) => m[1],
      );
      const orientation = heights.map((h) => names.indexOf(h));
      const gap = content.includes("차는");
      expect(parameters).toEqual({
        sides,
        base,
        heights,
        reading: gap ? "gap" : "sum",
        depth,
      });
      const expected = measurements(answer);
      // The water depths are linear between consecutive integer volumes:
      // all changes of slope are at integer volumes. Look for exact zeros
      // and sign changes, so noninteger solutions cannot slip past this scan.
      function survey(dims: number[], floor: number[], axis: number[]) {
        if (!(dims[0] < dims[1] && dims[1] < dims[2])) return [];
        const area = floor.reduce((a, b) => a * b);
        const block = dims.reduce((a, b) => a * b);
        const thresholds = axis.map((i) => area * dims[i] - block);
        if (thresholds.some((t) => t <= 0)) return [];
        if (
          floor.length === 2 &&
          axis.some((i) => {
            const face = dims.filter((_, j) => i !== j);
            return face[0] > Math.min(...floor) || face[1] > Math.max(...floor);
          })
        )
          return [];
        const free = axis.map((i) => area - block / dims[i]);
        const heights = [0, 0],
          den = [0, 0];
        const hits: number[] = [];
        let previous = 0;
        for (
          let amount = 0;
          amount <= (Math.max(...dims) + depth) * area;
          amount++
        ) {
          for (let j = 0; j < 2; j++) {
            const immersed = amount >= thresholds[j];
            heights[j] = immersed ? amount + block : amount;
            den[j] = immersed ? area : free[j];
          }
          const x = heights[0] * den[1],
            y = heights[1] * den[0];
          const value =
            (gap ? Math.abs(x - y) : x + y) - depth * den[0] * den[1];
          if (previous * value < 0) hits.push(amount - 0.5); // witness in this open interval
          if (value === 0) hits.push(amount);
          previous = value;
        }
        return hits;
      }
      expect(survey(sides, values, orientation)).toEqual(expected);
      if (expected.length === 2) two++;
      if (gap && expected.length === 1) {
        const block = sides.reduce((a, b) => a * b);
        expect(expected[0]).toBe(
          values.reduce((a, b) => a * b) * sides[orientation[0]] - block,
        );
        expect(steps.join(" ")).toContain("한 번만 센다");
        touching++;
      }
      for (const amount of expected) {
        expect(
          steps.some(
            (line) =>
              line.includes(`=${amount}\\,\\mathrm{cm}^3$`) &&
              line.includes(`=${depth}\\,\\mathrm{cm}$`),
          ),
        ).toBe(true);
      }
      const other = [0, 1, 2].find((i) => !orientation.includes(i))!;
      for (const which of [0, 1]) {
        expect(
          survey(
            sides,
            values,
            orientation.map((v, j) => (j === which ? other : v)),
          ).some((n) => !expected.includes(n)),
          content,
        ).toBe(true);
      }
      const inputs = [...sides, ...values];
      for (let i = 0; i < inputs.length; i++) {
        const limit = i === 3 && values.length === 1 ? 250 : 25;
        expect(
          through(limit).some((v) => {
            if (v === inputs[i]) return false;
            const changed = inputs.with(i, v);
            return survey(
              changed.slice(0, 3),
              changed.slice(3),
              orientation,
            ).some((n) => !expected.includes(n));
          }),
          `${i} in ${content}`,
        ).toBe(true);
      }
    }
    expect(touching).toBeGreaterThan(0);
    expect(two).toBeGreaterThan(0);
  });
  it("keeps both heights, collapses an exact touch and admits a completely submerged sum", () => {
    const q = water.cases[0].content;
    const change = (n: number) => q.replace("차는 $1", "차는 $" + n);
    expect(water.solve(change(2))).toBe(volumeText(576));
    expect(() => water.solve(change(3))).toThrow();
    expect(() => water.solve(change(4))).toThrow();
    expect(water.solve(q.replace("차는 $1", "합은 $30"))).toBe(
      volumeText(2304),
    );
    expect(() => water.solve(q.replace("가장 짧은", "가장 긴"))).toThrow();
    expect(() => water.solve(q.replace("192", "80"))).toThrow();
    expect(() =>
      water.solve(water.cases[3].content.replace("$8\\,", "$5\\,")),
    ).toThrow();
  });
});

describe("cut surfaces, edges and actual thickness partitions", () => {
  function canSlice(length: number, count: number, rule: string) {
    // Generate nondecreasing partitions of the total thickness. No closed
    // form for the minimum or for the parity test is used here.
    function visit(left: number, parts: number[]): boolean {
      if (parts.length === count) {
        return (
          left === 0 &&
          (rule !== "half" ||
            parts.at(-1) === parts.slice(0, -1).reduce((a, b) => a + b))
        );
      }
      const slots = count - parts.length;
      const first = parts.length
        ? parts.at(-1)! + Number(rule === "different")
        : 1;
      if (first * slots > left) return false;
      for (let x = slots === 1 ? left : first; x * slots <= left; x++) {
        if (rule === "odd" && x % 2 === 0) continue;
        if (visit(left - x, [...parts, x])) return true;
      }
      return false;
    }
    return visit(length, []);
  }
  it("reconstructs complete solids and checks the evidence for every kept and omitted cut constraint", () => {
    for (const { content, answer, parameters, steps } of cutBlock.cases) {
      const [edges, increase] = measurements(content);
      const pieces = digits(content)[0];
      const after = content.includes("모든 조각의 모서리");
      const thickness = content.includes("홀수")
        ? "odd"
        : content.includes("가장 두꺼운")
          ? "half"
          : "different";
      const minimum = content.includes("가장 작은 값");
      expect(parameters).toEqual({
        pieces,
        after,
        edges,
        increase,
        thickness,
        minimum,
      });
      const winners = measurements(answer);
      const extra = new Set<string>(),
        all: number[] = [];
      function changes(v: number) {
        return minimum ? v < winners[0] : !winners.includes(v);
      }
      const faces = 2 * (pieces - 1),
        area = increase / faces;
      for (let x = 1; x * x <= area; x++)
        for (let y = x; x * y <= area; y++) {
          if (x * y !== area) continue;
          const length = edges / 4 - (x + y) * (after ? pieces : 1);
          if (length < pieces) continue;
          const volume = x * y * length;
          if (!canSlice(length, pieces, thickness)) {
            if (changes(volume)) extra.add("thickness");
            continue;
          }
          all.push(volume);
          expect(steps.join(" ")).toContain(`=${volume}\\,\\mathrm{cm}^3$`);
          const examples = steps.filter(
            (line) =>
              line.includes("두께를 ") &&
              line.includes(`=${volume}\\,\\mathrm{cm}^3$`),
          );
          expect(examples).toHaveLength(1);
          const widths = measurements(examples[0].split("두께를 ")[1]);
          expect(widths).toHaveLength(pieces);
          expect(widths.reduce((a, b) => a + b)).toBe(length);
          if (thickness === "half")
            expect(Math.max(...widths) * 2).toBe(length);
          if (thickness === "odd")
            expect(widths.every((n) => n % 2 === 1)).toBe(true);
          if (thickness === "different")
            expect(new Set(widths).size).toBe(pieces);
          const edgeSum = widths.reduce((sum, z) => sum + 4 * (x + y + z), 0);
          expect(after ? edgeSum : 4 * (x + y + length)).toBe(edges);
          const surface = (z: number) => 2 * (x * y + x * z + y * z);
          expect(
            widths.map(surface).reduce((a, b) => a + b) - surface(length),
          ).toBe(increase);
          if (
            through(length + 2 * pieces).some(
              (t) => changes(area * t) && canSlice(t, pieces, thickness),
            )
          )
            extra.add("edges");
        }
      expect(all.length).toBeGreaterThanOrEqual(2);
      expect(minimum ? [Math.min(...all)] : all).toEqual(winners);
      // A different face with the same edge sum, and a different number
      // of cuts producing the same increase and edge sum.
      for (let n = 3; n <= 12; n++)
        for (let x = 1; x <= edges / 4; x++) {
          for (let y = x; y <= edges / 4; y++) {
            const length = edges / 4 - (after ? n : 1) * (x + y);
            if (length < n) break;
            if (!changes(length * x * y)) continue;
            const increased = 2 * (n - 1) * x * y;
            const missing = n === pieces ? "increase" : "pieces";
            if (extra.has(missing) || (n !== pieces && increased !== increase))
              continue;
            if (canSlice(length, n, thickness)) extra.add(missing);
          }
        }
      expect(extra, content).toEqual(
        new Set(["thickness", "edges", "increase", "pieces"]),
      );
    }
  });
  it("resolves a changed thickness rule, and rejects nonrectangular or insufficient measurements", () => {
    const q = cutBlock.cases[0].content;
    expect(cutBlock.solve(q.replace("가장 작은 값", "가능한 모든 값"))).toBe(
      [864, 1152].map(volumeText).join(", "),
    );
    expect(
      cutBlock.solve(
        q.replace(
          "가장 두꺼운 조각의 두께는 나머지 조각의 두께를 모두 더한 값과 같습니다",
          "각 조각의 두께는 모두 홀수입니다",
        ),
      ),
    ).toBe(volumeText(432));
    expect(() => cutBlock.solve(q.replace("264", "265"))).toThrow();
    expect(() => cutBlock.solve(q.replace("192", "194"))).toThrow();
    expect(() =>
      cutBlock.solve(q.replace("한 면과 나란하게만", "서로 다른 방향으로")),
    ).toThrow();
  });
});
describe("an outline made of three semicircles", () => {
  it("enumerates both directions independently, including complementary areas and a missing integer condition", () => {
    const cm = (x: number) => `$${x}\\,\\mathrm{cm}$`;
    for (const { content, parameters, steps, answer } of halfCircles.cases) {
      const [length, area] = measurements(content);
      const line = content.includes("세 곡선을 이어")
        ? "all"
        : content.includes("지름을 포함한")
          ? "rim"
          : "pair";
      const outside = content.includes("무늬를 뺀"),
        leftShorter = content.includes("<");
      const wholeRadii = content.includes("자연수입니다");
      expect(parameters).toEqual({
        line,
        outside,
        leftShorter,
        length,
        area,
        wholeRadii,
      });
      expect(content).toMatch(
        /\\overline\{\\mathrm\{AC\}\}[<>]\\overline\{\\mathrm\{CB\}\}/,
      );
      expect(content.replace(/\\mathrm\{[ABC]+\}/g, "")).not.toMatch(/[ABC]/);
      const sum =
        Math.round(length * 100) /
        (line === "all" ? 628 : line === "rim" ? 514 : 314);
      const observation = Math.round(area * 100);
      const results: string[] = [];
      expect(
        steps.some(
          (s) =>
            s.includes(`=${length}\\,\\mathrm{cm}$`) && s.includes("처음 기록"),
        ),
      ).toBe(true);
      let reversed = 0,
        otherArea = 0;
      for (const x of through(sum - 1)) {
        const y = sum - x;
        if (x === y) continue;
        for (const first of ["위", "아래"])
          for (const second of ["위", "아래"]) {
            // Split the full disk into the little semicircles and what
            // remains on each side of the horizontal diameter.
            const upper =
              157 *
              (sum * sum -
                (first === "위" ? x * x : 0) -
                (second === "위" ? y * y : 0));
            const lower =
              157 *
              ((first === "아래" ? x * x : 0) +
                (second === "아래" ? y * y : 0));
            const paint = upper + lower;
            const matches =
              (outside ? 314 * sum * sum - paint : paint) === observation;
            if (x < y !== leftShorter) {
              if (matches) reversed++;
            } else if (matches) {
              const row = `왼쪽 ${cm(2 * x)} ${first}, 오른쪽 ${cm(2 * y)} ${second}`;
              expect(steps.join(" ")).toContain(row);
              results.push(row);
            } else otherArea++;
          }
      }
      expect(results.sort()).toEqual(answer.split(" 또는 ").sort());
      expect(reversed).toBe(results.length);
      expect(otherArea).toBeGreaterThan(0);
      expect(
        halfCircles.solve(
          content.replace(leftShorter ? "<" : ">", leftShorter ? ">" : "<"),
        ),
      ).not.toBe(answer);
      // Remove the given circumference. Two small semicircles of radii
      // 1 and observation/314 on the same side give this exact area
      // (of the design or of its complement) with a different diameter.
      const longer = observation / 314;
      expect(Number.isInteger(longer) && longer > 1 && longer + 1 !== sum).toBe(
        true,
      );
      expect(157 * ((longer + 1) ** 2 - longer ** 2 - 1)).toBe(observation);
      // Both area functions decrease strictly for the shorter radius
      // between 0 and half the sum. Above the halfway mark both have
      // a real solution, so omitting integrality really adds a layout.
      const delta = Math.abs(sum * sum - observation / 157);
      expect(delta).toBeGreaterThan((sum * sum) / 2);
      expect(delta).toBeLessThan(sum * sum);
      const testValue = (x: number, same: boolean) =>
        (sum - x) ** 2 + (same ? 1 : -1) * x ** 2;
      for (const same of [true, false]) {
        const vals = Array.from({ length: 2 * sum + 1 }, (_, i) =>
          testValue(i / 4, same),
        );
        expect(vals.every((v, i) => i === 0 || v < vals[i - 1])).toBe(true);
      }
      if (wholeRadii) {
        expect(results.length).toBe(1);
        const real = content.replace(
          "두 작은 반원의 반지름은 $\\mathrm{cm}$ 단위로 자연수입니다. ",
          "",
        );
        if (Number.isInteger(Math.sqrt(2 * delta - sum * sum))) {
          expect(halfCircles.solve(real).split(" 또는 ")).toHaveLength(2);
        } else expect(() => halfCircles.solve(real)).toThrow();
      } else {
        expect(results.length).toBe(2);
        expect(steps.join(" ")).toContain("두 띠");
      }
    }
  });
  it("reads an unlisted area and refuses the wrong unit, missing segment bar, and unattainable area", () => {
    const q = halfCircles.cases[1].content;
    expect(halfCircles.solve(q.replace("153.86", "150.72"))).toBe(
      "왼쪽 $12\\,\\mathrm{cm}$ 아래, 오른쪽 $4\\,\\mathrm{cm}$ 위",
    );
    expect(() => halfCircles.solve(q.replace("153.86", "1.57"))).toThrow();
    expect(() => halfCircles.solve(q.replace("\\overline", ""))).toThrow();
    expect(() => halfCircles.solve(q.replace("cm}^2", "cm}^3"))).toThrow();
    expect(() => halfCircles.solve(q.replace("3.14", "3.1"))).toThrow();
  });
});

describe("fractional strips and seams", () => {
  it("cuts grids into flags, including seams at a cut or on the scrap, and tests all six orders", () => {
    let edge = 0,
      waste = 0;
    for (const { content, answer, parameters, steps } of ribbon.cases) {
      const data = Array.from(
        content.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g),
        (m) => [+m[1], +m[2]],
      );
      const lengths = data.slice(0, 3),
        cut = data[3],
        margin = data[4];
      const rule = content.includes("맨 처음")
        ? "first"
        : content.includes("마지막으로")
          ? "last"
          : "single";
      const left = content.includes("깃발의 왼쪽"),
        strict = content.includes("초과");
      expect(parameters).toEqual({ lengths, cut, margin, rule, left, strict });
      const denominator = through(120).find((d) =>
        data.every(([, v]) => d % v === 0),
      )!;
      expect(denominator).toBeDefined();
      const sizes = data.map(([n, d]) => (denominator / d) * n);
      const orders = [
        "가나다",
        "가다나",
        "나가다",
        "나다가",
        "다가나",
        "다나가",
      ];
      const expected = answer.split(", ");
      const [count] = digits(expected[0]);
      function cutFlags(blocks: number[], mode = "all") {
        const [a, b, c, width, gap] = blocks;
        const n = Math.floor((a + b + c) / width);
        const feasible: string[] = [];
        for (const word of orders) {
          const strip = word
            .split("")
            .map((ch) => ch.repeat(blocks["가나다".indexOf(ch)]))
            .join("");
          let fits = true;
          for (let j = 0; j < n; j++) {
            const flag = strip.slice(j * width, (j + 1) * width);
            const seams = through(width - 1).filter(
              (i) => flag[i] !== flag[i - 1],
            );
            if (mode !== "ignore-rule") {
              if (rule === "single" && seams.length > 1) fits = false;
              if (rule === "first" && j === 0 && seams.length) fits = false;
              if (rule === "last" && j === n - 1 && seams.length) fits = false;
            }
            for (const seam of seams) {
              const distance = (mode === "other-end" ? !left : left)
                ? seam
                : width - seam;
              if (
                mode !== "ignore-distance" &&
                (distance < gap ||
                  (distance === gap &&
                    (mode === "boundary" ? !strict : strict)))
              )
                fits = false;
            }
          }
          const name = word.split("").join("→");
          if (fits) feasible.push(name);
          if (mode === "all") {
            const line = steps.find((s) => s.startsWith(name + " 순서면"))!;
            const marks = through(strip.length - 1).filter(
              (i) => strip[i] !== strip[i - 1],
            );
            const [first, , , second] = digits(line);
            expect([first, second]).toEqual(marks);
            expect(line.includes("모두 맞는다")).toBe(fits);
            if (fits && marks.some((x) => x % width === 0)) edge++;
            if (fits && marks.some((x) => x > n * width)) waste++;
          }
        }
        return [`$${n}$장`, ...feasible];
      }
      expect(cutFlags(sizes)).toEqual(expected);
      expect(expected.length).toBeGreaterThanOrEqual(3);
      expect(count).toBeGreaterThan(1);
      for (const omission of ["ignore-rule", "ignore-distance"]) {
        expect(cutFlags(sizes, omission).length).toBeGreaterThan(
          expected.length,
        );
      }
      for (const change of ["other-end", "boundary"])
        expect(cutFlags(sizes, change)).not.toEqual(expected);
      for (const i of [0, 1, 2, 3]) {
        expect(
          through(denominator - 1).some((v) => {
            if (i === 3 && v <= sizes[4]) return false;
            const changed = cutFlags(sizes.with(i, v), "changed");
            return changed.length > 1 && changed.join() !== expected.join();
          }),
        ).toBe(true);
      }
    }
    expect(edge).toBeGreaterThan(0);
    expect(waste).toBeGreaterThan(0);
  });
  it("distinguishes an exact margin from a strict one and honours equivalent fractional units", () => {
    const q = ribbon.cases[0].content;
    expect(
      ribbon.solve(q.replace("끝에서 $\\frac{1}{8}", "끝에서 $\\frac{1}{12}")),
    ).toBe("$3$장, 가→나→다, 나→가→다, 나→다→가");
    expect(ribbon.solve(q.replace("1}{12", "2}{24"))).toBe(
      ribbon.cases[0].answer,
    );
    expect(() => ribbon.solve(q.replace("이상", "초과"))).toThrow();
    expect(() => ribbon.solve(q.replace("자투리", "앞부분"))).toThrow();
    expect(() => ribbon.solve(q.replace("1}{12", "1}{0"))).toThrow();
  });
});
function replaceGiven(content: string, index: number, value: number) {
  let current = 0;
  return content.replace(/\d+/g, (n) =>
    current++ === index ? String(value) : n,
  );
}

describe("awarding each day or all at once", () => {
  it("pairs individual allotments, including both possible winners, and needs every given", () => {
    let reversed = 0,
      twoWays = 0;
    const formats = new Set<string>();
    for (const { content, parameters, answer, steps } of awards.cases) {
      const source = content.includes("첫날 각각")
        ? "raw"
        : content.includes("두 반을 합쳐")
          ? "days"
          : "first";
      const comparison = content.includes("방법에 따라")
        ? "team"
        : content.includes("더 작습니다")
          ? "smaller"
          : content.includes("더 큽니다")
            ? "larger"
            : "equal";
      formats.add(`${source}-${comparison}`);
      const digitsInPrint = digits(content);
      const size = source === "raw" ? 4 : 6;
      const record = digitsInPrint.slice(0, size);
      const [total, change] = digitsInPrint.slice(size);
      expect(parameters).toEqual({
        source,
        record,
        total,
        comparison,
        ...(change ? { change } : {}),
      });
      function allocations(data: number[]) {
        const [p, q, r, s, u, v] = data;
        const [budget, change = 0] = data.slice(size);
        // Match two physical batches of bookmarks, without using either the
        // weighted share formula or the step size in the printed solution.
        const x = source === "raw" ? 1 : u * (source === "days" ? r + s : r);
        const y = source === "raw" ? 1 : v * (source === "days" ? p + q : p);
        const pooledA = p * x + r * y,
          pooledB = q * x + s * y;
        const once = (budget * pooledA) / (pooledA + pooledB);
        const matches: string[] = [];
        if (!Number.isInteger(once)) return { once, matches };
        const next = new Map<number, number>();
        for (let a = 1; a < budget; a++) {
          const b = (a * s) / r;
          if (Number.isInteger(b)) next.set(a + b, a);
        }
        for (let a = 1; a < budget; a++) {
          const b = (a * q) / p;
          if (!Number.isInteger(b)) continue;
          const first = a + b,
            last = budget - first;
          const secondA = next.get(last);
          if (!secondA) continue;
          const got = a + secondA;
          const actual = Math.abs(got - (budget - got));
          const before = Math.abs(once - (budget - once));
          if (
            comparison === "team"
              ? Math.abs(got - once) !== change
              : comparison === "larger"
                ? actual !== before + change
                : comparison === "smaller"
                  ? actual + change !== before
                  : actual !== before
          )
            continue;
          if (!actual) return { once, matches: [] };
          matches.push(
            `($${first}$장, $${last}$장, ${got > budget - got ? "가" : "나"} 반)`,
          );
        }
        return { once, matches };
      }
      const { once, matches } = allocations(digitsInPrint);
      expect(matches.join(", ")).toBe(answer);
      expect(
        steps.some((s) => s.includes(`=${once}$장`) && s.includes("한꺼번에")),
      ).toBe(true);
      expect(steps.filter((s) => s.endsWith("기록에 맞는다."))).toHaveLength(
        matches.length,
      );
      if (matches.length === 2) twoWays++;
      if (
        comparison === "equal" &&
        answer.includes(once > total - once ? "나 반" : "가 반")
      )
        reversed++;
      // An omitted number must admit a new split even if every other
      // number (including the day weights and direction) is kept fixed.
      for (const index of digitsInPrint.keys()) {
        const witness = through(index === size ? 250 : 99).find((value) => {
          if (value === digitsInPrint[index]) return false;
          return allocations(digitsInPrint.with(index, value)).matches.some(
            (m) => !matches.includes(m),
          );
        });
        expect(witness, `${content} at ${index}`).toBeDefined();
        const changed = replaceGiven(content, index, witness!);
        expect(awards.solve(changed)).toBe(
          allocations(digits(changed)).matches.join(", "),
        );
      }
      if (comparison === "equal") {
        const [p, q, r, s] = record;
        const extra = through(total - 1).some((n) => {
          const a = (n * p) / (p + q),
            b = ((total - n) * r) / (r + s);
          return (
            Number.isInteger(a) &&
            Number.isInteger(b) &&
            a + b !== total / 2 &&
            ![once, total - once].includes(a + b)
          );
        });
        expect(extra).toBe(true);
      }
    }
    expect(formats.size).toBe(12);
    expect(twoWays).toBeGreaterThanOrEqual(4);
    expect(reversed).toBeGreaterThan(0);
  });
  it("can reconstruct unlisted budgets and rejects inexact or ambiguous records", () => {
    const q = awards.cases[0].content;
    expect(awards.solve(q.replace("$120$", "$240$"))).toBe(
      "($48$장, $192$장, 나 반)",
    );
    expect(() => awards.solve(q.replace("$120$", "$121$"))).toThrow();
    expect(() => awards.solve(q.replace("두 반이", "나 반만"))).toThrow();
    expect(() =>
      awards.solve(q.replace("때와 같습니다", "때보다 $90$장 더 작습니다")),
    ).toThrow();
    expect(() =>
      awards.solve(
        awards.cases[2].content.replace("가 반만 보면", "나 반만 보면"),
      ),
    ).toThrow();
  });
});
describe("a mobile library's indivisible books", () => {
  it("tests all routes with and without indivisibility and varies every single printed value", () => {
    const variations = new Set<string>(),
      ties = new Set<string>();
    for (const { content, answer, parameters, steps } of library.cases) {
      const printed = digits(content);
      const onArrival = content.includes("도착할 때 차에 있던");
      const delivered = content.includes("세 마을에 나누어 준 책은 모두");
      const goal = content.includes("늘리려고")
        ? "min"
        : content.includes("차를 최대한")
          ? "range"
          : "max";
      const label =
        goal === "range"
          ? "가장 많은 몫과 가장 적은 몫의 차"
          : goal === "min"
            ? "가장 적은 몫"
            : "가장 많은 몫";
      variations.add(`${goal}-${onArrival}-${delivered}`);
      expect(parameters).toEqual({
        rates: [printed.slice(0, 2), printed.slice(2, 4), printed.slice(4, 6)],
        onArrival,
        delivered,
        books: printed[6],
        goal,
      });
      function simulate(numbers: number[]) {
        const shares = [0, 2, 4].map((i) => ({
          give: numbers[i],
          total: numbers[i + 1] + (onArrival ? 0 : numbers[i]),
        }));
        if (shares.some((r) => r.give >= r.total)) return;
        // Run a trial load for each order. Scale that actual record to the
        // observed count, allowing fractional books for the counterexample.
        const load = shares.reduce((n, r) => n * r.total, 1);
        const routes = [
          "가나다",
          "가다나",
          "나가다",
          "나다가",
          "다가나",
          "다나가",
        ].map((word) => {
          const gifts: number[] = [];
          let stock = load;
          for (const village of word) {
            const { give, total } = shares["가나다".indexOf(village)];
            const gift = (stock * give) / total;
            gifts.push(gift);
            stock -= gift;
          }
          const reference = delivered ? load - stock : stock;
          const actual = gifts.map((g) => (g * numbers[6]) / reference);
          const low = Math.min(...actual),
            high = Math.max(...actual);
          const result =
            goal === "min" ? -low : goal === "max" ? high : high - low;
          return {
            order: word.split("").join("→"),
            start: (load * numbers[6]) / reference,
            actual,
            result,
          };
        });
        const legal = routes.filter(
          (r) => r.actual.every(Number.isInteger) && Number.isInteger(r.start),
        );
        if (!legal.length) return;
        const best = Math.min(...legal.map((r) => r.result));
        const winners = legal
          .filter((r) => r.result === best)
          .map((r) => r.order);
        const text = `처음 $${legal[0].start}$권, ${label} $${Math.abs(best)}$권, ${winners.join(", ")}`;
        return { text, winners, routes, legal, best };
      }
      const { text, winners, routes, legal, best } = simulate(printed)!;
      expect(text).toBe(answer);
      expect(legal.length).toBeGreaterThan(winners.length);
      expect(new Set(routes.map((row) => row.start)).size).toBe(1);
      expect(Math.min(...routes.map((row) => row.result))).toBeLessThan(best);
      for (const row of routes) {
        const step = steps.find((line) =>
          line.startsWith(`${row.order} 순서에서는`),
        )!;
        expect(step.includes("나눌 수 없다")).toEqual(!legal.includes(row));
        if (legal.includes(row)) {
          for (const value of row.actual)
            expect(step).toContain(`=${value}$권을 주고`);
          expect(step).toContain(`${Math.abs(row.result)}$권이다.`);
        }
      }
      if (winners.length > 1) ties.add(goal);
      for (const i of printed.keys()) {
        const witness = through(i === 6 ? 360 : 80).find((x) => {
          if (x === printed[i]) return false;
          const changed = simulate(printed.with(i, x));
          return changed && changed.legal[0].start !== legal[0].start;
        });
        expect(witness, `${content} at ${i}`).toBeDefined();
        const other = replaceGiven(content, i, witness!);
        expect(library.solve(other)).toBe(simulate(digits(other))!.text);
      }
    }
    expect(variations.size).toBe(12);
    expect(ties.size).toBe(3);
  });
  it("recomputes optima when new orders become possible and rejects inconsistent objectives", () => {
    const q = library.cases[0].content;
    expect(library.solve(q.replace("$60$", "$45$"))).toBe(
      "처음 $60$권, 가장 많은 몫과 가장 적은 몫의 차 $24$권, 나→가→다",
    );
    expect(library.solve(q.replace("$60$", "$90$"))).toBe(
      "처음 $120$권, 가장 많은 몫과 가장 적은 몫의 차 $25$권, 다→나→가",
    );
    expect(library.solve(q.replace("$3:5$", "$6:10$"))).toBe(
      library.cases[0].answer,
    );
    expect(() => library.solve(q.replace("$3:5$", "$5:5$"))).toThrow();
    expect(() => library.solve(q.replace("$60$", "$61$"))).toThrow();
    expect(() =>
      library.solve(
        q.replace("가장 많은 몫과 가장 적은 몫의 차를", "가장 적은 몫을"),
      ),
    ).toThrow();
  });
});
