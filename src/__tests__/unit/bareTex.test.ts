// @vitest-environment node
/**
 * 수식 밖 TeX 명령(«$l$\parallel $m$») — 판정 하나 · 합치기 하나 · DB CHECK 와 같은 뜻.
 *
 * 무는 것:
 *  ① `bareTexCommands` — 수식(`$…$` · `$$…$$`) 밖에 남은 `\cmd` 만 센다. 수식 안 · `\$` 같은 비문자 역슬래시는 아니다.
 *  ② `joinBareTexRelations` — 수식 둘 사이에 낀 명령 하나(사이는 빈칸만)를 한 수식으로 합친다 · 사슬도 · 못 합치는 꼴은 그대로.
 *  ③ JS 판정과 Postgres 정규식이 같은 표본에서 같은 답(PGlite) · null 은 통과.
 */
import { PGlite } from "@electric-sql/pglite";
import { afterAll, describe, expect, it } from "vitest";

import {
  BARE_TEX_CONSTRAINT,
  BareTexError,
  assertNoBareTex,
  joinBareTexFields,
  bareTexCommands,
  bareTexSql,
  hasBareTex,
  joinBareTexRelations,
} from "@/lib/problem/bareTex";

/** [글, 수식 밖 명령] — 판정의 표본 */
const SAMPLES: Array<[string, string[]]> = [
  // 운영에서 찾은 세 꼴(2026-12-18)
  ["두 직선 $l$\\parallel $m$ 일 때", ["\\parallel"]],
  [
    "$\\overline{AD}$\\parallel $\\overline{EF}$\\parallel $\\overline{BC}$ 이다.",
    ["\\parallel"],
  ],
  ["$\\triangle FAE$\\backsim $\\triangle FCB$ 이므로", ["\\backsim"]],
  // 사이에 빈칸이 없거나 많아도
  ["$a$\\perp$b$", ["\\perp"]],
  // 수식 밖 글줄에 홀로 선 명령
  ["답은 \\frac 이다", ["\\frac"]],
  ["\\text{cm} 와 \\times", ["\\text", "\\times"]],
  // 수식 안의 명령은 걸리지 않는다
  ["$l \\parallel m$", []],
  ["$\\triangle FAE \\backsim \\triangle FCB$ 이다", []],
  ["$$\\frac{1}{2}$$ 와 $\\sqrt{2}$", []],
  ["$$x \\parallel y$$", []],
  // $$ 밖
  ["$$x$$\\parallel $$y$$", ["\\parallel"]],
  // 비문자 역슬래시 — 걸리지 않는다
  ["값은 \\$5 이다", []],
  ["줄 끝 \\\\ 표시", []],
  ["\\, 와 \\; 와 \\{", []],
  // 빈 글
  ["", []],
  ["그냥 글", []],
  // 여러 줄 — 수식 안 줄바꿈도 수식이다
  ["$a\n\\le b$ 이고\n$c$", []],
];

describe("① bareTexCommands", () => {
  it.each(SAMPLES)("%j → %j", (text, want) => {
    expect(bareTexCommands(text)).toEqual(want);
    expect(hasBareTex(text)).toBe(want.length > 0);
  });

  it("null · undefined 는 빈 배열", () => {
    expect(bareTexCommands(null)).toEqual([]);
    expect(bareTexCommands(undefined)).toEqual([]);
    expect(hasBareTex(null)).toBe(false);
  });
});

describe("② joinBareTexRelations", () => {
  const CASES: Array<[string, string]> = [
    ["두 직선 $l$\\parallel $m$ 일 때", "두 직선 $l \\parallel m$ 일 때"],
    [
      "$\\overline{AD}$\\parallel $\\overline{EF}$\\parallel $\\overline{BC}$ 이다.",
      "$\\overline{AD} \\parallel \\overline{EF} \\parallel \\overline{BC}$ 이다.",
    ],
    [
      "$\\triangle FAE$\\backsim $\\triangle FCB$ 이므로",
      "$\\triangle FAE \\backsim \\triangle FCB$ 이므로",
    ],
    ["$a$\\perp$b$", "$a \\perp b$"],
    ["$a$ \\perp  $b$", "$a \\perp b$"],
    // 앞에 다른 수식이 있어도 짝을 잘못 짓지 않는다
    [
      "$x$ 와 $y$ 에서 $l$\\parallel $m$ 이다",
      "$x$ 와 $y$ 에서 $l \\parallel m$ 이다",
    ],
    // 한 글에 따로 둘
    [
      "$a$\\parallel $b$ 이고 $c$\\perp $d$",
      "$a \\parallel b$ 이고 $c \\perp d$",
    ],
  ];
  it.each(CASES)("%j → %j", (text, want) => {
    const joined = joinBareTexRelations(text);
    expect(joined).toBe(want);
    expect(bareTexCommands(joined)).toEqual([]);
  });

  const KEEP = [
    // 수식 둘 사이가 아니다
    "답은 \\frac 이다",
    "$a$\\parallel 이다",
    "\\parallel $b$",
    // 사이에 글이 있다
    "$a$ 와 \\parallel $b$",
    // 명령이 둘
    "$a$\\parallel\\perp $b$",
    // 줄바꿈을 넘지 않는다
    "$a$\n\\parallel $b$",
    // $$ 는 합치지 않는다
    "$$x$$\\parallel $$y$$",
    "$x$\\parallel $$y$$",
    // 이미 깨끗한 글
    "$l \\parallel m$",
    "",
    "값은 \\$5 이다",
  ];
  it.each(KEEP)("그대로 둔다 %j", (text) => {
    expect(joinBareTexRelations(text)).toBe(text);
  });

  it("두 번 걸어도 같다", () => {
    for (const [text] of CASES) {
      const once = joinBareTexRelations(text);
      expect(joinBareTexRelations(once)).toBe(once);
    }
  });
});

describe("③ JS 와 Postgres 가 같은 판정", () => {
  const pg = new PGlite();
  afterAll(() => pg.close());

  it("제약 이름", () => {
    expect(BARE_TEX_CONSTRAINT).toBe("problem_no_bare_tex");
  });

  it.each(SAMPLES)("%j", async (text, want) => {
    const { rows } = await pg.query<{ hit: boolean }>(
      `SELECT ${bareTexSql("$1::text")} AS hit`,
      [text],
    );
    expect(rows[0]!.hit).toBe(want.length > 0);
  });

  it("합친 글은 Postgres 에서도 깨끗하다", async () => {
    for (const text of [
      "두 직선 $l$\\parallel $m$ 일 때",
      "$\\overline{AD}$\\parallel $\\overline{EF}$\\parallel $\\overline{BC}$",
    ]) {
      const { rows } = await pg.query<{ hit: boolean }>(
        `SELECT ${bareTexSql("$1::text")} AS hit`,
        [joinBareTexRelations(text)],
      );
      expect(rows[0]!.hit).toBe(false);
    }
  });

  it("null 은 null(CHECK 는 통과)", async () => {
    const { rows } = await pg.query<{ hit: boolean | null; ok: boolean }>(
      `SELECT ${bareTexSql("$1::text")} AS hit,
              (NOT ${bareTexSql("$1::text")}) IS NOT FALSE AS ok`,
      [null],
    );
    expect(rows[0]).toEqual({ hit: null, ok: true });
  });
});

describe("저장 도우미", () => {
  it("joinBareTexFields — 칸마다 합치고, undefined 칸은 뺀다(부분 수정에 펼쳐 넣어도 안전)", () => {
    expect(
      joinBareTexFields({
        content: "$l$\\parallel $m$",
        answer: undefined,
        solution: null,
      }),
    ).toEqual({ content: "$l \\parallel m$", solution: null });
  });

  it("assertNoBareTex — 남은 칸 이름과 명령을 사유에 싣는다", () => {
    expect(() =>
      assertNoBareTex({ content: "$a$", solution: "답은 \\frac 이다" }),
    ).toThrow(BareTexError);
    expect(() => assertNoBareTex({ solution: "답은 \\frac 이다" })).toThrow(
      /solution.*\\frac.*problem_no_bare_tex/,
    );
    expect(() =>
      assertNoBareTex({ content: "$\\frac{1}{2}$", answer: null }),
    ).not.toThrow();
  });
});
