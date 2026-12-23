// @vitest-environment node
/** 행렬(HC10401~)의 유형 구조, 메타데이터, 표기, 채점 줄, 같은 문항 판정을 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { matrixLessons } from "@/lib/examStudy/families/high/common1/matrices";
import { readM } from "@/lib/examStudy/families/high/common1/matrices/check";
import { stableStringify } from "@/lib/examStudy/identity";
import {
  ROWS,
  boxed,
  row,
} from "@/lib/examStudy/families/high/common1/matrices/kit";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";
import { changedFigures } from "../../../scripts/qa/high-items/mutations";

const codes = matrixLessons.map((l) => l.lesson);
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
  ["빈 묶음", /\(\)|\{\}/],
];
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
/** 수만 있는 TeX 식의 값. 문자가 섞였거나 읽지 못하면 null 이다. */
const numeric = (tex: string): number | null => {
  let s = tex
    .replace(/\\left|\\right/g, "")
    .replace(/\\times|\\cdot/g, "*")
    .replace(/\\div/g, "/")
    .replace(/\s/g, "");
  for (let i = 0; i < 5; i++)
    s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))");
  s = s.replace(/\^\{([^{}]*)\}/g, "**($1)").replace(/\^(\d)/g, "**$1");
  if (!/^[-+*/().\d]+$/.test(s) || !/\d/.test(s)) return null;
  s = s.replace(/(^|[(*/+-])-(\d+(\.\d+)?)\*\*/g, "$1(-$2)**");
  try {
    const v = Function(`return (${s});`)() as unknown;
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
};
/**
 * 해설 · 오답 풀이 · 채점 기준에 적힌 수 계산이 적힌 대로 나오는지 본다.
 * 수만 있는 등식은 계산해 견주고, 같은 식을 «=» 로 되풀이한 것과 한 점뿐인 범위를 잡는다.
 */
const arithmetic = (text: string) => {
  const faults: string[] = [];
  let checked = 0;
  for (const [same] of text.matchAll(/\$([^$\n]+)\$에서 \$\1\$/g))
    faults.push(`같은 식: ${same}`);
  for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g)) {
    const parts = math.split("=");
    for (let k = 0; k + 1 < parts.length; k++) {
      const a = parts[k].trim();
      const b = parts[k + 1].trim();
      if (a && a === b && !/^[a-z]$/.test(a)) faults.push(`같은 식: ${math}`);
      const va = numeric(a.replace(/^.*(?:\\leq|\\geq|<|>|,)/, ""));
      const vb = numeric(b.replace(/(?:\\leq|\\geq|<|>|,).*$/, ""));
      if (va === null || vb === null) continue;
      checked++;
      if (Math.abs(va - vb) > 1e-9) faults.push(`계산: ${math}`);
    }
    const one = /(-?\d+)\\leq [a-z]\\leq (-?\d+)/.exec(math);
    if (one && one[1] === one[2]) faults.push(`한 점의 범위: ${math}`);
  }
  return { faults, checked };
};
/** 글에 쓰면 안 되는 낱말 */
const BANNED = /\?|필요충분조건|역행렬|행렬식|케일리|해밀턴|수학적 귀납법|수열/;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/**
 * 규칙 15의 «같은 문항»을 가르는 열쇠. 이름(문자)을 지우고, 수의 부호를 떼고(x를 -x로 바꾼 것),
 * 모든 수를 그 최대공약수로 나눈다(같은 수를 곱한 것). 답과 상관없는 수만 바꾼 것은 변조 검산이 막는다.
 */
const sameKey = (content: string) => {
  const nums = [...content.matchAll(/\d+/g)].map((m) => Number(m[0]));
  const g = nums.reduce((s, v) => gcd(s, v), 0) || 1;
  return [
    content
      .replace(/\\mathrm\{[A-Z]\}/g, "@")
      .replace(/\\\\/g, "#")
      .replace(/(?<![\\a-zA-Z])[a-zA-Z](?![a-zA-Z])/g, "@")
      .replace(/[가-힣]/g, "")
      .replace(/[+-]|\d+/g, "")
      .replace(/\s/g, ""),
    nums.map((v) => v / g).sort((a, b) => a - b),
  ].join("|");
};

/**
 * 발문의 숫자 행렬 묶음으로 «같은 문항»을 가르는 열쇠. 모든 행렬을 함께 전치하거나 행과 열의 번호를 함께
 * 맞바꾼 것(대각 성분끼리 자리를 바꾼 것도 이 둘을 함께 한 것이다), 행렬마다 부호를 바꾸거나 같은 수를 곱한 것,
 * 이름을 맞바꾼 것(순서를 지운다)을 같은 것으로 본다. 문자가 든 행렬은 성분의 글을 그대로 두고 전치와 번호 맞바꿈만
 * 지우며, 이때는 행렬 밖의 글(지수를 지운 것)을 열쇠에 붙인다 — 같은 꼴의 행렬에 «$A^3=E$» 와 «$A^3=-E$» 처럼
 * 조건이 다른 문항은 다른 문항이다. 행렬이 없으면 빈 열쇠다.
 */
const matrixKey = (content: string) => {
  type Cells = (number | string)[][];
  const ms = [
    ...content.matchAll(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g),
  ].map(([raw, body]): Cells | string => {
    const m = body.split("\\\\").map((r) => r.split("&").map((x) => x.trim()));
    if (m.flat().length < 4 || m.some((r) => r.length !== m[0].length))
      return raw;
    return m.flat().every((x) => /^-?\d+$/.test(x))
      ? m.map((r) => r.map(Number))
      : m;
  });
  if (ms.every((m) => typeof m === "string")) return "";
  const lettered = ms.some(
    (m) => typeof m !== "string" && m.flat().some((x) => typeof x === "string"),
  );
  const T = (m: Cells) => m[0].map((_, j) => m.map((r) => r[j]));
  const P = (m: Cells) =>
    m
      .slice()
      .reverse()
      .map((r) => r.slice().reverse());
  const norm = (m: Cells) => {
    if (m.flat().some((x) => typeof x === "string")) return JSON.stringify(m);
    const n = m as number[][];
    const g = n.flat().reduce((s, v) => gcd(s, v), 0) || 1;
    const s = (n.flat().find((x) => x !== 0) ?? 1) < 0 ? -1 : 1;
    return JSON.stringify(n.map((r) => r.map((x) => (s * x) / g)));
  };
  const key = [(m: Cells) => m, T, P, (m: Cells) => T(P(m))]
    .map((g) =>
      ms
        .map((m) => (typeof m === "string" ? m : norm(g(m))))
        .sort()
        .join(";"),
    )
    .sort()[0];
  if (!lettered) return key;
  // 보기는 답의 꼴이라 빼고 발문만 본다.
  const rest = content
    .split("①")[0]
    .replace(/\\begin\{pmatrix\}[\s\S]*?\\end\{pmatrix\}/g, "M")
    .replace(/\^\{[^{}]*\}|\^\d/g, "^");
  return `${key}|${rest}`;
};
/** 행렬을 지운 발문. 식의 계수를 바꾸어 만드는 유형에서 계수가 같은 두 문항을 잡는다. */
const exprKey = (content: string) =>
  content
    .split("①")[0]
    .replace(/\\begin\{pmatrix\}[\s\S]*?\\end\{pmatrix\}/g, "M");
/** 문항마다 식의 계수나 묻는 식을 바꾸는 유형. 행렬만 다르고 식이 같으면 같은 문항으로 본다. */
const EXPR_VARIES = ["unit-square-difference", "distribute-given-products"];
const specOf = (key: string) => {
  const s = matrixLessons.flatMap((l) => l.specs).find((x) => x.key === key);
  if (!s) throw new Error(key);
  return s as unknown as {
    args: unknown[][];
    make: (...a: unknown[]) => unknown;
  };
};

describe("행렬의 채점 줄과 <보기>", () => {
  it("다른 풀이의 값이 다르거나 흔한 오류대로 해도 답이 나오면 생성이 멈춘다", () => {
    expect(ROWS.has(row("a", "b", ["c", 1], ["d", 2], 1))).toBe(true);
    expect(() => row("a", "b", ["c", 2], ["d", 3], 1)).toThrow("다른 풀이");
    expect(() => row("a", "b", ["c", 1], ["d", 1], 1)).toThrow("흔한 오류");
    expect(() => row("a", "a", ["c", 1], ["d", 2], 1)).toThrow("부분 점수");
  });
  it("<보기>의 오답은 그 묶음에서 잘못 판단한 보기의 까닭을 모두 적는다", () => {
    const claims = [
      ["", true, "ㄱ은 옳다.", "ㄱ을 틀렸다."],
      ["", false, "ㄴ은 틀리다.", "ㄴ을 옳다고 보았다."],
      ["", true, "ㄷ은 옳다.", "ㄷ을 틀렸다."],
    ] as const;
    const { wrong } = boxed(claims, 4);
    const because = new Map(wrong.map(([v, b]) => [String(v), b]));
    expect(because.get("ㄱ, ㄴ, ㄷ")).toBe("ㄴ을 옳다고 보았다.");
    expect(because.get("ㄱ")).toBe("ㄷ을 틀렸다.");
    for (const b of because.values()) expect(b.length).toBeGreaterThan(0);
  });
});

describe("행렬의 유형", () => {
  it("차시마다 서른 유형 이상이고 제목 · 전략 · 발문의 뼈대가 겹치지 않는다", () => {
    for (const { specs } of matrixLessons)
      expect(specs.length).toBeGreaterThanOrEqual(30);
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
  it("난이도 다섯 · 형식 셋의 칸마다 두 유형이다", () => {
    for (const { lesson, specs } of matrixLessons) {
      const cells = new Map<string, number>();
      for (const s of specs) {
        const k = `${s.difficulty} ${s.format}`;
        cells.set(k, (cells.get(k) ?? 0) + 1);
      }
      expect(cells.size, lesson).toBe(15);
      for (const [k, n] of cells) expect(n, `${lesson} ${k}`).toBe(2);
    }
  });
  it("개념 · 선수 개념 · 성취기준이 등록부에 있다", () => {
    const known = new Set([
      ...HIGH_CONCEPTS.map((c) => c.id),
      ...(["중1", "중2", "중3"] as const).flatMap((g) =>
        getConceptBlankCoreGradeBank(g).concepts.map((c) => c.id),
      ),
    ]);
    for (const f of families) {
      const { lesson, concepts, standards, spec } = f.high;
      expect(concepts.length, f.id).toBeGreaterThan(0);
      expect(spec.pre.length, f.id).toBeGreaterThan(0);
      for (const id of [...concepts, ...spec.pre])
        expect(known.has(id), `${f.id} ${id}`).toBe(true);
      for (const id of spec.pre) {
        expect(concepts, f.id).not.toContain(id);
        const m = /^h1-(\d\d)-(\d\d)-/.exec(id);
        if (m) expect(`HC1${m[1]}${m[2]}` < lesson, `${f.id} ${id}`).toBe(true);
      }
      expect(standards).toEqual(
        expect.arrayContaining([...highLesson(lesson).standards]),
      );
    }
  });
  it("발문, 해설, 채점 기준에 기계 표기와 쓰지 않는 낱말이 없다", () => {
    for (const [bad, n] of [
      ["$(y-1)+(y)=13$", 1],
      ["$(0-m)x$", 1],
      ["$x^2+0x--3$", 2],
      ["$2\\times -3$", 1],
      ["$a_{12}=1$, $f(k)=10$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = [
          item.content,
          item.answer,
          item.solution,
          JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n");
        expect(machine(text), f.id).toEqual([]);
        // 객관식 발문은 «…은?»으로 묻는다. 물음표는 해설과 채점 기준에서만 막는다.
        expect(text.replace(item.content, ""), f.id).not.toMatch(BANNED);
        expect(item.content.replace(/\?/g, ""), f.id).not.toMatch(BANNED);
      }
  });
  it("해설 · 오답 풀이 · 채점 기준의 수 계산은 적힌 대로 나온다", () => {
    for (const [bad, n] of [
      ["$a_{11}=-1=-1$", 1],
      ["$a=5$에서 $a=5$", 1],
      ["$3+4=8$", 1],
      ["$4\\leq k\\leq 4$", 1],
      ["$(-2)^2+1=6$", 1],
      ["$\\frac{9}{2}+\\frac{1}{2}\\times (-6)=\\frac{3}{2}$", 0],
      ["$2\\times 3-1=5$, $f(3)=27$", 0],
    ] as const)
      expect(arithmetic(bad).faults, bad).toHaveLength(n);
    let checked = 0;
    for (const f of families)
      for (const item of itemsOf(f)) {
        const note = f.high.notes.get(stableStringify(item.parameters));
        const text = [
          item.solution,
          ...(note?.distractors ?? []),
          JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n");
        const r = arithmetic(text);
        checked += r.checked;
        expect(r.faults, f.id).toEqual([]);
      }
    expect(checked).toBeGreaterThan(300);
  });
  it("서술형의 채점 줄은 모두 다른 풀이와 흔한 오류를 실제로 계산해 본 줄이다", () => {
    let rows = 0;
    for (const { specs } of matrixLessons)
      for (const s of specs.filter((s) => s.format === "서술형"))
        for (const args of s.args) {
          const marked = s
            .make(...args)
            .steps.filter((x) => typeof x !== "string");
          expect(marked.length, s.key).toBeGreaterThanOrEqual(2);
          for (const r of marked) {
            expect(ROWS.has(r as object), `${s.key} ${r[0]}`).toBe(true);
            rows += 1;
          }
        }
    expect(rows).toBeGreaterThanOrEqual(10 * 5 * 2 * codes.length);
  });
  it("객관식 오십 문항의 정답 번호는 번호마다 7개 이상 13개 이하이다", () => {
    for (const lesson of codes) {
      const count = new Map<string, number>();
      for (const f of families.filter(
        (f) => f.high.lesson === lesson && f.formats[0] === "객관식",
      ))
        for (const i of itemsOf(f))
          count.set(i.answer, (count.get(i.answer) ?? 0) + 1);
      expect(
        [...count.values()].reduce((s, v) => s + v, 0),
        lesson,
      ).toBe(50);
      for (const [k, n] of count) {
        expect(n, `${lesson} ${k}`).toBeGreaterThanOrEqual(7);
        expect(n, `${lesson} ${k}`).toBeLessThanOrEqual(13);
      }
    }
  });
  it("한 유형의 다섯 문항은 답과 정답의 자리가 서로 다르다", () => {
    for (const f of families) {
      const items = itemsOf(f);
      expect(items, f.id).toHaveLength(5);
      if (f.formats[0] === "객관식") {
        expect(new Set(items.map((i) => i.answer)).size, f.id).toBe(5);
        const right = items.map(
          (i) => i.content.split(`${i.answer} `)[1].split("\n")[0],
        );
        expect(new Set(right).size, `${f.id} ${right}`).toBe(5);
      } else expect(new Set(items.map((i) => i.answer)).size, f.id).toBe(5);
    }
  });
  it("이름 · 부호 · 배수만 바꾼 문항은 같은 문항으로 잡고, 실제 문항끼리는 같지 않다", () => {
    const base =
      "두 실수 $x$, $y$에 대하여 행렬 $A=\\begin{pmatrix}x+2&4\\\\y&6\\end{pmatrix}$의 $(1, 2)$ 성분이 $8$일 때";
    for (const other of [
      base.replace(/A=/, "B="),
      base.replace("x+2", "x-2"),
      base.replace(/\d+/g, (d) => `${Number(d) * 3}`),
      base.replace("(1, 2)", "(2, 1)"),
      base
        .replace(/\$x|x\+/g, (w) => w.replace("x", "p"))
        .replace(/\$y|\\\\y/g, (w) => w.replace("y", "q")),
    ])
      expect(sameKey(other), other).toBe(sameKey(base));
    expect(sameKey(base.replace("x+2", "x+3"))).not.toBe(sameKey(base));
    const seen = new Map<string, string>();
    for (const f of families)
      for (const [v, item] of itemsOf(f).entries()) {
        // 그림에 조건이 실린 유형은 그림까지 발문으로 본다.
        const k = `${f.high.lesson} ${sameKey(`${item.content} ${JSON.stringify(item.figureSpec ?? "")}`)}`;
        expect(seen.get(k), `${f.id} #${v}`).toBeUndefined();
        seen.set(k, `${f.id} #${v}`);
      }
  });
  it("한 유형 안에서 발문의 행렬을 전치 · 번호 맞바꿈 · 부호 · 배수 · 이름 맞바꿈으로만 바꾼 문항은 없다", () => {
    const tex = (m: number[][]) =>
      `\\begin{pmatrix}${m.map((r) => r.join("&")).join("\\\\")}\\end{pmatrix}`;
    const at = (a: number[][], b: number[][]) =>
      `두 행렬 $A=${tex(a)}$, $B=${tex(b)}$에 대하여 $(AB)^{5}$`;
    const [a, b] = [
      [
        [1, 2],
        [-1, 3],
      ],
      [
        [0, 4],
        [1, -2],
      ],
    ];
    const T = (m: number[][]) => m[0].map((_, j) => m.map((r) => r[j]));
    const P = (m: number[][]) =>
      m
        .slice()
        .reverse()
        .map((r) => r.slice().reverse());
    const neg = (m: number[][]) => m.map((r) => r.map((x) => -x));
    const base = matrixKey(at(a, b));
    for (const [name, other] of [
      ["전치", at(T(a), T(b))],
      ["번호 맞바꿈", at(P(a), P(b))],
      ["부호", at(neg(a), b)],
      [
        "배수",
        at(
          a.map((r) => r.map((x) => 3 * x)),
          b,
        ),
      ],
      ["이름 맞바꿈", at(b, a)],
    ] as const)
      expect(matrixKey(other), name).toBe(base);
    expect(matrixKey(at(T(a), b))).not.toBe(base);
    expect(
      matrixKey(
        at(
          [
            [1, 2],
            [-1, 4],
          ],
          b,
        ),
      ),
    ).not.toBe(base);
    // 문자가 든 행렬: 전치 · 번호 맞바꿈 · 대각 성분의 자리 맞바꿈은 같고, 조건이 다르면 다르다.
    const cube = (m: string, s: string, n: number) =>
      `행렬 $A=\\begin{pmatrix}${m}\\end{pmatrix}$가 $A^3=${s}$를 만족시킬 때, 행렬 $A^{${n}}$은?`;
    const letterBase = matrixKey(cube("0&-1\\\\1&a", "-E", 29));
    for (const [name, other] of [
      ["전치", cube("0&1\\\\-1&a", "-E", 34)],
      ["번호 맞바꿈", cube("a&1\\\\-1&0", "-E", 40)],
      ["대각 성분의 자리 맞바꿈", cube("a&-1\\\\1&0", "-E", 50)],
    ] as const)
      expect(matrixKey(other), name).toBe(letterBase);
    expect(matrixKey(cube("a&-1\\\\1&0", "E", 45))).not.toBe(letterBase);
    expect(matrixKey(cube("0&-1\\\\3&a", "-E", 29))).not.toBe(letterBase);
    for (const f of families) {
      const seen = new Map<string, number>();
      for (const [v, item] of itemsOf(f).entries()) {
        const k = matrixKey(item.content);
        if (!k) continue;
        expect(seen.get(k), `${f.id} #${v}`).toBeUndefined();
        seen.set(k, v);
      }
    }
  });
  it("식의 계수를 바꾸어 만드는 유형에서 식은 같고 행렬의 수만 다른 문항은 없다", () => {
    const keyed = families.filter((f) =>
      EXPR_VARIES.some((k) => f.id.endsWith(k)),
    );
    expect(keyed.length).toBe(EXPR_VARIES.length);
    expect(
      exprKey(
        "행렬 $A=\\begin{pmatrix}2&-1\\\\5&3\\end{pmatrix}$와 단위행렬 $E$에 대하여 행렬 $(A+3E)^2-(A-3E)^2$의 $(2, 2)$ 성분은?",
      ),
    ).toBe(
      exprKey(
        "행렬 $A=\\begin{pmatrix}4&-2\\\\-3&1\\end{pmatrix}$와 단위행렬 $E$에 대하여 행렬 $(A+3E)^2-(A-3E)^2$의 $(2, 2)$ 성분은?",
      ),
    );
    for (const f of keyed) {
      const seen = new Map<string, number>();
      for (const [v, item] of itemsOf(f).entries()) {
        const k = exprKey(item.content);
        expect(seen.get(k), `${f.id} #${v}`).toBeUndefined();
        seen.set(k, v);
      }
    }
  });
  it("조건이 일하지 않거나 주어진 것이 답이 되는 수는 생성이 멈춘다", () => {
    const absorbing = specOf("absorbing-pair");
    const [S, form, , ks] = absorbing.args[0];
    expect(() => absorbing.make(S, form, 2, ks)).toThrow();
    const given = specOf("distribute-given-products");
    const [P0, Q0, p] = given.args[0];
    expect(() => given.make(P0, Q0, p, p)).toThrow("실수배");
    const idem = specOf("complementary-idempotent");
    const [A0, , ...rest] = idem.args[0];
    expect(() => idem.make(A0, [2, 2], ...rest)).toThrow("정해지지");
    const power = specOf("involution-power-count");
    const [IA] = power.args[0];
    expect(() => power.make(IA, IA, 30)).toThrow();
    // (AB)^2=kE 에서 지수가 짝수이면 (AB)^n=(kE)^{n/2} 이어서 A, B, x 없이 답이 나온다.
    const involution = specOf("involution-product-power");
    for (const [PA, f, g, x0, n, by] of involution.args)
      expect(() => involution.make(PA, f, g, x0, Number(n) + 1, by)).toThrow(
        "짝수",
      );
    // A=(N-wE)/k 이므로 x를 감춘 자리가 아닌 성분은 x 없이 나온다.
    for (const [CA, uw, p, q, n] of idem.args)
      for (const at of [
        [0, 0],
        [1, 1],
      ])
        expect(() => idem.make(CA, uw, p, q, n, at)).toThrow("무관");
  });
  it("검산도 짝수 지수와 x와 무관한 성분을 묻는 발문을 거절한다", () => {
    const family = (key: string) => {
      const f = families.find((x) => x.id.endsWith(key));
      if (!f) throw new Error(key);
      return f;
    };
    const involution = family("involution-product-power");
    for (const item of itemsOf(involution)) {
      expect(involution.verify(item).valid).toBe(true);
      const n = Number(/\(AB\)\^\{(\d+)\}/.exec(item.content)![1]);
      const even = item.content.replaceAll(`(AB)^{${n}}`, `(AB)^{${n + 1}}`);
      expect(involution.verify({ ...item, content: even }).errors).toEqual([
        "지수가 짝수입니다.",
      ]);
    }
    // 서술형은 발문을 출제 조건과 먼저 견주므로, 검산에 인쇄된 자리를 바꾸어 넣는다.
    const idem = family("complementary-idempotent");
    const check = (
      specOf("complementary-idempotent") as unknown as {
        check: (slots: readonly string[]) => unknown;
      }
    ).check;
    for (const item of itemsOf(idem)) {
      expect(idem.verify(item).valid).toBe(true);
      const slots = (item.parameters as { slots: string[] }).slots;
      expect(() => check(slots)).not.toThrow();
      for (const at of ["(1, 1)", "(2, 2)"])
        expect(() => check([...slots.slice(0, 4), at])).toThrow("무관");
    }
  });
  it("발문의 행렬은 유형 사이에서 같은 것을 쓰지 않는다", () => {
    const owner = new Map<string, string>();
    for (const f of families)
      for (const item of itemsOf(f))
        for (const [m] of item.content.matchAll(
          /\\begin\{pmatrix\}[\s\S]*?\\end\{pmatrix\}/g,
        )) {
          // 숫자만 든 2×2 이상의 행렬만 본다(문자 성분은 유형의 꼴이다).
          if (/[a-zA-Z]/.test(m.replace(/\\[a-zA-Z]+/g, ""))) continue;
          const cells = readM(m).flat().length;
          if (cells < 4) continue;
          const before = owner.get(m);
          if (before) expect(before, `${f.id} ${m}`).toBe(f.id);
          owner.set(m, f.id);
        }
  });
  it("그림이 있는 문항은 그림을 빼거나 바꾸면 검산과 저장에서 거절된다", () => {
    const drawn = families.filter((f) => f.representation !== "text");
    expect(drawn.length).toBeGreaterThan(0);
    for (const f of drawn)
      for (const item of itemsOf(f)) {
        expect(f.verify(item).valid, f.id).toBe(true);
        for (const [name, figureSpec] of changedFigures(item.figureSpec))
          expect(
            f.verify({ ...item, figureSpec } as typeof item).valid,
            `${f.id} ${name}`,
          ).toBe(false);
        expect(
          highFigureFault({ ...item, figureSpec: null, figureSvg: null }, f),
        ).toBe("필수 그림이 없습니다.");
      }
  });
  it("그림이 없는 문항은 그림을 가리키지 않는다", () => {
    for (const f of families.filter((f) => f.representation === "text")) {
      const item = f.generate(0, 0);
      expect(item.figureSpec ?? null, f.id).toBeNull();
      expect(
        highFigureFault({ ...item, figureSpec: null, figureSvg: "<svg/>" }, f),
      ).toBe("그림이 없는 유형입니다.");
    }
  });
});
