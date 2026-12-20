// @vitest-environment node
/**
 * 묶음 흐름의 순수한 셋 — 갈래 가르기(`triage.ts`) · 묶음 만들기(`make-batch.ts`) · 판정 적기(`verdict.ts`).
 *
 *  · 갈래 줄은 모집단과 맞대 센다 — 안 가른 것 · 모집단 밖 · 틀린 값을 따로 세고, «지금»만 갈래끼리 이어 50 씩 나눈다.
 *  · 묶음 · 모집단에는 **리드의 잠금 목록**(스캔 그림 때문에 잠근 것) 안의 잠긴 스캔 그림 문항만 · 그리는 쪽의 문항 한 장에 정답이 없다.
 *  · «통과»는 기계 문이 그 바이트에 걸림 없을 때만 적힌다(사람이 기계 문을 덮지 않는다) · 해시는 지금 파일에서.
 *  · 풀이는 정답을 보기 전에 첫 답 줄로 남고, --match 는 그 첫 답에만 붙는다(«정답을 보고 다시 부르면 일치»가 안 된다).
 *  · 기계 문을 일부 코드만 다시 돌리면 그 코드의 줄만 바뀐다.
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  type SolveLine,
  type VerdictLine,
  figureMetaOf,
  resolveSolve,
  sha256Of,
} from "../../../scripts/qa/scan-redraw/batchFormat";
import {
  FIGURE_LABEL_CAP_MM,
  figureSvgLabelWidthMm,
} from "../../../src/lib/figurePrintSize";
import {
  type GateResult,
  mergeGateLines,
} from "../../../scripts/qa/scan-redraw/gate";
import { parseLockList } from "../../../scripts/qa/scan-redraw/lockList";
import {
  batchRefusal,
  itemSheet,
  toBatchItem,
  type ProblemRow,
} from "../../../scripts/qa/scan-redraw/make-batch";
import {
  layerOf,
  populationOf,
  splitBatches,
  summarizeTriage,
  type TriageLine,
} from "../../../scripts/qa/scan-redraw/triage";
import {
  answerForm,
  composeSolve,
  composeVerdict,
  reviewTodo,
} from "../../../scripts/qa/scan-redraw/verdict";

const LOCKED_ID = "00000000-0000-4000-8000-000000000001";
const OTHER_ID = "00000000-0000-4000-8000-000000000002";
const LOCKED = new Set([LOCKED_ID]);

const row = (
  code: string,
  urls: string[],
  over: Partial<ProblemRow> = {},
): ProblemRow => ({
  id: "00000000-0000-4000-8000-000000000001",
  problemCode: code,
  source: "school_textbook",
  directUseAllowed: false,
  figureUrls: urls,
  figureDims: urls.flatMap(() => [400, 200]),
  figureSourceMm: urls.map(() => 40),
  choiceFigureIndex: urls.map(() => 0),
  content: "그림에서 $x$ 의 값은?\n[그림]",
  answer: "$40^\\circ$",
  ...over,
});

describe("갈래 가르기", () => {
  const population = populationOf([
    row("J10101-A01-001", ["/figures/tb/a/1.png"]),
    row("J20101-A01-001", ["/figures/tb/a/2.png", "/figures/tb/a/3.png"], {
      choiceFigureIndex: [1, 2],
    }),
    row("HC10101-A01-001", ["/figures/tb/a/4.jpg"]),
    row("J30101-A01-001", ["/figures-svg/1/q1.svg"]), // SVG 만 — 모집단 밖
  ]);
  const line = (code: string, kind: string, now: string): TriageLine =>
    ({ code, kind, now, by: "t", at: "2026-12-17" }) as TriageLine;

  it("잠금 목록을 주면 그 안의 행만 모집단이다 — 다른 까닭으로 잠긴 래스터 문항 · id 없는 행은 뺀다", () => {
    const rows = [
      row("J10101-A01-001", ["/figures/tb/a/1.png"]),
      row("J10101-A02-001", ["/figures/tb/a/2.png"], { id: OTHER_ID }),
    ];
    expect(populationOf(rows, LOCKED).map((p) => p.code)).toEqual([
      "J10101-A01-001",
    ]);
    expect(populationOf(rows).map((p) => p.code)).toHaveLength(2);
    const noId: Partial<ProblemRow> = { ...rows[0]! };
    delete noId.id;
    expect(populationOf([noId as ProblemRow], LOCKED)).toEqual([]);
  });

  it("모집단은 스캔 그림이 있는 문항 — 층 · 보기 여부", () => {
    expect(population.map((p) => [p.code, p.layer, p.choiceFigure])).toEqual([
      ["HC10101-A01-001", "고등", false],
      ["J10101-A01-001", "중1", false],
      ["J20101-A01-001", "중2", true],
    ]);
    expect(layerOf("E30202-A08-001")).toBe("초등");
  });

  it("맞대 센다 — 마지막 줄이 이긴다 · 안 가른 것 · 모집단 밖 · 틀린 값", () => {
    const s = summarizeTriage(population, [
      line("J10101-A01-001", "표", "지금"),
      line("J10101-A01-001", "표", "넓힌 뒤"),
      line("J20101-A01-001", "좌표 그래프", "지금"),
      line("J30101-A01-001", "좌표 그래프", "지금"),
      line("HC10101-A01-001", "그림책", "지금"),
    ]);
    expect(s.judged).toBe(2);
    expect(s.missing).toEqual(["HC10101-A01-001"]);
    expect(s.unknownCodes).toEqual(["J30101-A01-001"]);
    expect(s.badLines).toEqual(["HC10101-A01-001"]);
    expect(s.table["표"]).toEqual({
      지금: 0,
      "넓힌 뒤": 1,
      "글로 옮김": 0,
      "못 그림": 0,
    });
    expect(s.now).toEqual(["J20101-A01-001"]);
  });

  it("«지금»은 갈래끼리 이어 나눈다", () => {
    const pop = populationOf(
      ["J1", "J2", "J3", "J4", "J5"].map((p, i) =>
        row(`${p}0101-A0${i}-001`, [`/figures/tb/${i}.png`]),
      ),
    );
    const s = summarizeTriage(pop, [
      line("J10101-A00-001", "좌표 그래프", "지금"),
      line("J20101-A01-001", "삼각형 · 다각형 · 각", "지금"),
      line("J30101-A02-001", "좌표 그래프", "지금"),
      line("J40101-A03-001", "삼각형 · 다각형 · 각", "지금"),
      line("J50101-A04-001", "수직선", "넓힌 뒤"),
    ]);
    expect(s.now).toEqual([
      "J20101-A01-001",
      "J40101-A03-001",
      "J10101-A00-001",
      "J30101-A02-001",
    ]);
    expect(splitBatches(s.now, 3)).toEqual([s.now.slice(0, 3), s.now.slice(3)]);
  });
});

describe("묶음 만들기", () => {
  it("잠긴 스캔 그림 문항만 넣는다 — 리드의 잠금 목록 안 · 기출 아님", () => {
    expect(batchRefusal(row("J1", ["/figures/tb/1.png"]), LOCKED)).toBeNull();
    expect(
      batchRefusal(
        row("J1", ["/figures/tb/1.png"], { directUseAllowed: true }),
        LOCKED,
      ),
    ).toBe("이미 열려 있다");
    // 잠겨 있고 래스터가 있어도 목록 밖이면(해설 없음 · 지면 검토 안 받음 … 으로 잠긴 것) 넣지 않는다
    expect(
      batchRefusal(row("J1", ["/figures/tb/1.png"], { id: OTHER_ID }), LOCKED),
    ).toMatch("잠금 목록 밖");
    expect(
      batchRefusal(
        row("J1", ["/figures/tb/1.png"], { source: "past_exam" }),
        LOCKED,
      ),
    ).toBe("기출은 출제 금지");
    expect(batchRefusal(row("J1", ["/figures-svg/1.svg"]), LOCKED)).toBe(
      "스캔 그림이 없다",
    );
    expect(
      batchRefusal(
        row("J1", ["/figures/tb/1.png", "/figures-svg/1.svg"]),
        LOCKED,
      ),
    ).toMatch("섞였다");
    expect(
      batchRefusal(
        row("J1", ["/figures/tb/1.png"], { figureSourceMm: [] }),
        LOCKED,
      ),
    ).toMatch("짝");
  });

  it("잠금 목록 — 한 줄에 id 하나 · 빈 목록 · 겹친 id · id 아닌 줄은 거절", () => {
    expect(parseLockList(`${LOCKED_ID}\n\n${OTHER_ID}\n`)).toEqual(
      new Set([LOCKED_ID, OTHER_ID]),
    );
    expect(() => parseLockList("\n")).toThrow("비었다");
    expect(() => parseLockList(`${LOCKED_ID}\n${LOCKED_ID}`)).toThrow("두 번");
    expect(() => parseLockList("J20101-A01-001")).toThrow("id 가 아니다");
  });

  it("만들 때의 DB 값을 담고 · 그리는 쪽의 문항 한 장에는 정답이 없다", () => {
    const item = toBatchItem(row("J20505-A19-001", ["/figures/tb/a/1.png"]));
    expect(item.contentSha256).toBe(sha256Of("그림에서 $x$ 의 값은?\n[그림]"));
    expect(item.answer).toBe("$40^\\circ$");
    const sheet = itemSheet(item);
    expect(sheet).toContain("public/figures/tb/a/1.png");
    expect(sheet).not.toContain("40^\\circ");
  });
});

describe("판정 적기", () => {
  const svgSha = sha256Of("<svg/>");
  const gate = (flags: string[], sha = svgSha): GateResult => ({
    code: "J1",
    n: 0,
    sha256: sha,
    flags,
    touching: [],
    near: [],
    bold: [],
    untypeset: [],
    missing: [],
  });
  const base = {
    code: "J1",
    n: 0,
    why: "원본과 같다",
    by: "codex",
    svgSha,
    textSha: null,
    at: "2026-12-17",
  };

  it("통과는 기계 문이 그 바이트에 걸림 없을 때만 — 해시를 묶는다", () => {
    const ok = composeVerdict({ ...base, verdict: "통과", gate: gate([]) });
    expect(ok).toMatchObject({ verdict: "통과", sha256: svgSha });
    expect(
      composeVerdict({ ...base, verdict: "통과", gate: gate(["굵은 글씨"]) }),
    ).toMatch("기계 문에 걸렸다");
    expect(
      composeVerdict({
        ...base,
        verdict: "통과",
        gate: gate([], sha256Of("다른 판")),
      }),
    ).toMatch("다시 돌린다");
    expect(
      composeVerdict({ ...base, verdict: "통과", gate: undefined }),
    ).toMatch("다시 돌린다");
  });

  it("글로 옮김은 글의 해시 · 고침 필요는 걸려도 적힌다 · 까닭이 없으면 거절", () => {
    const textSha = sha256Of("<보기>\nㄱ. …");
    // 글로 옮김도 기계 문(제품 렌더 경로)이 그 글 바이트에 걸림 없을 때만 적힌다
    expect(
      composeVerdict({
        ...base,
        verdict: "글로 옮김",
        textSha,
        gate: gate([], textSha),
      }),
    ).toMatchObject({ sha256: textSha });
    expect(
      composeVerdict({
        ...base,
        verdict: "글로 옮김",
        textSha,
        gate: undefined,
      }),
    ).toMatch("다시 돌린다");
    expect(
      composeVerdict({
        ...base,
        verdict: "글로 옮김",
        textSha,
        gate: gate([], svgSha),
      }),
    ).toMatch("다시 돌린다");
    expect(
      composeVerdict({
        ...base,
        verdict: "글로 옮김",
        textSha,
        gate: gate(["글로 옮김: 날 표기가 글자로"], textSha),
      }),
    ).toMatch("기계 문에 걸렸다");
    expect(
      composeVerdict({ ...base, verdict: "글로 옮김", gate: undefined }),
    ).toMatch("text.md");
    expect(
      composeVerdict({
        ...base,
        verdict: "고침 필요",
        gate: gate(["굵은 글씨"]),
        gap: "D 표",
      }),
    ).toMatchObject({ verdict: "고침 필요", gap: "D 표" });
    expect(
      composeVerdict({
        ...base,
        why: " ",
        verdict: "고침 필요",
        gate: undefined,
      }),
    ).toMatch("까닭");
  });
});

describe("다시 검수할 것 — 같은 묶음에서 고친 그림만 다시 오른다", () => {
  const old = sha256Of("<svg>옛</svg>");
  const fixed = sha256Of("<svg>고친</svg>");
  const other = sha256Of("<svg>그대로</svg>");
  const content = sha256Of("발문");
  const line = (n: number, sha: string | null): VerdictLine => ({
    code: "J1",
    n,
    verdict: sha ? "통과" : "못 그림",
    sha256: sha,
    why: "본 것",
    by: "opus",
    at: "2026-12-17",
  });
  const review = new Map([
    ["J1#0", line(0, old)],
    ["J1#1", line(1, other)],
    ["J1#2", line(2, null)],
  ]);
  const solve: SolveLine[] = [
    {
      kind: "answer",
      code: "J1",
      figureSha: { "0": old, "1": other },
      contentSha256: content,
      solvedAnswer: "3",
      publisherAnswer: "3",
      match: true,
      why: "",
      by: "opus",
      at: "2026-12-17",
    },
  ];

  it("판정 줄이 지금 바이트에 맞으면 빠지고, 고친 그림과 그 문항의 풀이만 남는다", () => {
    const item = { code: "J1", figureCount: 3, contentSha256: content };
    expect(
      reviewTodo(
        { ...item, figureSha: { "0": old, "1": other } },
        review,
        solve,
      ),
    ).toEqual([]);
    expect(
      reviewTodo(
        { ...item, figureSha: { "0": fixed, "1": other } },
        review,
        solve,
      ),
    ).toEqual(["f0 판정", "풀이"]);
    // 글로 옮김을 넣은 본문이 바뀌면(넣는 꼴이 바뀌어도) 풀이가 다시 오른다
    expect(
      reviewTodo(
        {
          ...item,
          contentSha256: sha256Of("다른 발문"),
          figureSha: { "0": old, "1": other },
        },
        review,
        solve,
      ),
    ).toEqual(["풀이"]);
    expect(
      reviewTodo(
        { ...item, figureCount: 4, figureSha: { "0": old, "1": other } },
        review,
        solve,
      ),
    ).toEqual(["f3 판정"]);
    // 첫 답이 미정이면 판정만 남는다
    const pending: SolveLine[] = [
      { ...solve[0]!, solvedAnswer: "⑶", match: null },
    ];
    expect(
      reviewTodo(
        { ...item, figureSha: { "0": old, "1": other } },
        review,
        pending,
      ),
    ).toEqual(["풀이 판정(--match)"]);
  });
});

describe("풀이 — 정답을 보기 전의 첫 답이 남고, --match 는 그 첫 답에만 붙는다", () => {
  const view = {
    contentSha256: sha256Of("발문"),
    figureSha: { "0": sha256Of("<svg/>") },
  };
  const call = (
    lines: SolveLine[],
    over: Partial<Parameters<typeof composeSolve>[0]>,
  ) =>
    composeSolve({
      lines,
      code: "J1",
      view,
      publisherAnswer: "$40^\\circ$",
      solved: undefined,
      match: undefined,
      why: "",
      by: "opus",
      at: "t1",
      ...over,
    });

  it("꼴이 같으면 첫 답 줄 하나로 «일치» · 다르면 «미정»으로 먼저 적힌다(정답은 그 뒤에 보인다)", () => {
    expect(call([], { solved: "40^{\\circ}" })).toMatchObject({
      kind: "answer",
      match: true,
      solvedAnswer: "40^{\\circ}",
    });
    expect(call([], { solved: "50°" })).toMatchObject({
      kind: "answer",
      match: null,
      solvedAnswer: "50°",
    });
  });

  it("정답을 본 뒤 다른 답으로 다시 풀 수 없다 · --match 는 첫 답 그대로에만 · 한 번만", () => {
    const first = call([], { solved: "50°", at: "t1" }) as SolveLine;
    // 정답을 보고 고쳐 푼 답으로 다시 부른다 — 거절(같은 그림 · 본문의 첫 답이 있다)
    expect(call([first], { solved: "40^{\\circ}", at: "t2" })).toMatch(
      "이미 있다",
    );
    // --match 에 다른 답을 주면 거절 · 첫 답 그대로면 붙는다
    expect(
      call([first], {
        solved: "40^{\\circ}",
        match: "yes",
        why: "같은 값",
        at: "t2",
      }),
    ).toMatch("다른 답");
    const decided = call([first], {
      match: "no",
      why: "50° 는 다르다",
      at: "t2",
    }) as SolveLine;
    expect(decided).toMatchObject({
      kind: "match",
      matchOf: "t1",
      solvedAnswer: "50°",
      match: false,
    });
    expect(
      call([first, decided], { match: "yes", why: "다시", at: "t3" }),
    ).toMatch("이미 있다");
    // 첫 답 없이 --match 만 — 거절
    expect(call([], { match: "yes", why: "x" })).toMatch("첫 답이 없다");
  });

  it("싣는 쪽의 상태 — 첫 답 줄로만 정한다 · 다른 답으로 다시 푼 줄 · 예전 꼴의 «정답 보고 일치»는 안 받는다", () => {
    const first = call([], { solved: "50°", at: "t1" }) as SolveLine;
    expect(resolveSolve([first], "J1", view).status).toBe("pending");
    const yes = call([first], {
      match: "yes",
      why: "같은 값",
      at: "t2",
    }) as SolveLine;
    expect(resolveSolve([first, yes], "J1", view).status).toBe("match");
    // 다른 답의 첫 답 줄이 같은 view 에 또 있으면(손으로 붙였다) — redone
    expect(
      resolveSolve(
        [first, { ...first, solvedAnswer: "40^{\\circ}", at: "t3" }, yes],
        "J1",
        view,
      ).status,
    ).toBe("redone");
    // 그림이 바뀌면 낡는다
    expect(
      resolveSolve([first, yes], "J1", {
        ...view,
        figureSha: { "0": sha256Of("<svg>새</svg>") },
      }).status,
    ).toBe("stale");
    expect(resolveSolve([], "J1", view).status).toBe("none");
    // 예전 도구의 줄(kind 없음): 꼴이 같은 일치만 믿는다 · 꼴이 다른데 «일치»면 정답을 보고 정한 것일 수 있다
    const legacy = { ...first, kind: undefined, match: true } as SolveLine;
    expect(
      resolveSolve([{ ...legacy, solvedAnswer: "40^\\circ" }], "J1", view)
        .status,
    ).toBe("match");
    expect(
      resolveSolve([{ ...legacy, solvedAnswer: "50°" }], "J1", view).status,
    ).toBe("unproven");
    expect(
      resolveSolve(
        [{ ...legacy, solvedAnswer: "50°", match: false }],
        "J1",
        view,
      ).status,
    ).toBe("mismatch");
  });

  const retry = {
    retry: true,
    solved: "40^{\\circ}",
    by: "다른 손 하나",
    why: "각도를 구했다",
    at: "t3",
  };
  const failedFirst = () => {
    const first = call([], { solved: "50°" }) as SolveLine;
    const no = call([first], {
      match: "no",
      why: "각도가 다르다",
      at: "t2",
    }) as SolveLine;
    return [first, no];
  };

  it("불일치 뒤 서로 다른 두 손이 일치해야 열리고, 같은 값의 다른 꼴은 그 손이 판정한다", () => {
    const initial = failedFirst();
    const a = call(initial, { ...retry, solved: "40°" }) as SolveLine;
    expect(a).toMatchObject({ kind: "retry", match: null, by: retry.by });
    expect(resolveSolve([...initial, a], "J1", view).status).toBe("retrying");
    const b = call([...initial, a], {
      ...retry,
      by: "다른 손 둘",
      at: "t4",
    }) as SolveLine;
    expect(b).toMatchObject({ kind: "retry", match: true });
    const both = [...initial, a, b];
    expect(resolveSolve(both, "J1", view).status).toBe("retrying");
    expect(
      reviewTodo({ ...view, code: "J1", figureCount: 0 }, new Map(), both),
    ).toEqual(["재풀이 판정(--retry --match)"]);
    const grading = {
      retry: true,
      match: "yes" as const,
      why: "각도가 같다",
      at: "t5",
    };
    expect(call(both, { ...grading, by: b.by })).toMatch("이미");
    expect(
      call(both, { ...grading, by: a.by, solved: b.solvedAnswer }),
    ).toMatch("다른 답");
    const yes = call(both, { ...grading, by: a.by }) as SolveLine;
    expect(yes).toMatchObject({
      kind: "match",
      matchOf: a.at,
      solvedAnswer: a.solvedAnswer,
      by: a.by,
    });
    expect(
      resolveSolve([...both, { ...yes, by: b.by }], "J1", view).status,
    ).toBe("retrying");
    expect(resolveSolve([...both, yes], "J1", view).status).toBe("match");
    expect(
      call([...both, yes], { ...retry, by: "다른 손 셋", at: "t6" }),
    ).toEqual(expect.any(String));
  });

  it("현재 보기의 첫 풀이가 정해지기 전과 이름이 겹치는 재풀이를 거절한다", () => {
    const initial = failedFirst();
    const older = {
      ...initial[0]!,
      by: "옛 손",
      contentSha256: sha256Of("옛 발문"),
    };
    expect(call([], retry)).toEqual(expect.any(String));
    expect(call(initial.slice(0, 1), retry)).toEqual(expect.any(String));
    expect(
      call(initial, {
        ...retry,
        view: { ...view, contentSha256: older.contentSha256 },
      }),
    ).toEqual(expect.any(String));
    for (const by of ["", " ? ", "opus", " 옛 손 ", "그린 손"])
      expect(
        call([...initial, older], {
          ...retry,
          by,
          drawHands: new Set(["그린 손"]),
        }),
      ).toEqual(expect.any(String));
    const a = call(initial, retry) as SolveLine;
    expect(
      call([...initial, a], { ...retry, by: ` ${a.by} `, at: "t4" }),
    ).toEqual(expect.any(String));
    expect(
      resolveSolve([older, ...initial, { ...a, by: older.by }], "J1", view)
        .status,
    ).toBe("mismatch");
    expect(
      reviewTodo({ ...view, code: "J1", figureCount: 0 }, new Map(), initial),
    ).toEqual(["재풀이(다른 손 두 명 · --retry)"]);
    expect(
      reviewTodo({ ...view, code: "J1", figureCount: 0 }, new Map(), [
        ...initial,
        a,
      ]),
    ).toEqual(["재풀이(다른 손 한 명 · --retry)"]);
  });

  it("다시 푼 첫 답도 독립 재풀이 두 번을 받지만, 불일치한 재풀이는 세 번째 답으로 덮지 못한다", () => {
    const [first] = failedFirst();
    const redone = [first!, { ...first!, solvedAnswer: "60°", at: "t2" }];
    const a = call(redone, retry) as SolveLine;
    const b = call([...redone, a], {
      ...retry,
      solved: "70°",
      by: "다른 손 둘",
      at: "t4",
    }) as SolveLine;
    const both = [...redone, a, b];
    const no = call(both, {
      retry: true,
      match: "no",
      why: "각도가 다르다",
      by: b.by,
      at: "t5",
    }) as SolveLine;
    const failed = [...both, no];
    const third = { ...a, by: "다른 손 셋", at: "t6" };
    expect(resolveSolve(failed, "J1", view).status).toBe("mismatch");
    expect(resolveSolve([...failed, third], "J1", view).status).toBe(
      "mismatch",
    );
    expect(call(failed, { ...retry, by: third.by, at: third.at })).toEqual(
      expect.any(String),
    );
    expect(
      resolveSolve([...redone, a, { ...third, by: a.by }], "J1", view).status,
    ).toBe("mismatch");
    expect(resolveSolve([...redone, a, third], "J1", view).status).toBe(
      "match",
    );
    const incomplete = { ...third } as Partial<SolveLine>;
    delete incomplete.match;
    expect(
      resolveSolve([...redone, a, incomplete as SolveLine], "J1", view).status,
    ).toBe("mismatch");
  });
});

describe("기계 문 — 일부 코드만 다시 돌리면 그 코드의 줄만 바뀐다", () => {
  const g = (code: string, n: number, flags: string[] = []): GateResult => ({
    code,
    n,
    sha256: sha256Of(`${code}#${n}#${flags.join()}`),
    flags,
    touching: [],
    near: [],
    bold: [],
    untypeset: [],
    missing: [],
  });
  it("남의 줄은 그대로 · 다시 돈 코드의 옛 줄은 모두 새 줄로", () => {
    const existing = [
      g("J1", 0),
      g("J1", 1, ["굵은 글씨"]),
      g("J2", 0),
      g("J3", 0),
    ];
    const fresh = [g("J1", 0, ["라벨이 선 · 라벨에 닿음"]), g("J1", 1)];
    expect(mergeGateLines(existing, fresh, ["J1"])).toEqual([
      g("J2", 0),
      g("J3", 0),
      ...fresh,
    ]);
    // 전부 다시 돌리면 전부 새 줄
    expect(mergeGateLines(existing, [g("J2", 0)], ["J1", "J2", "J3"])).toEqual([
      g("J2", 0),
    ]);
  });
});

describe("풀이 맞대기의 글자 꼴", () => {
  it("빈칸 · $ · \\, 만 걷는다 — 꼴이 다른 같은 값은 사람이 정한다", () => {
    expect(answerForm("$40^\\circ$")).toBe(answerForm("40^{\\circ}"));
    expect(answerForm("$x=3,\\,y=-1$")).toBe(answerForm("x=3, y=-1"));
    expect(answerForm("⑤")).not.toBe(answerForm("5"));
  });
});

describe("인쇄 폭 — 지면의 함수 한 벌(figureSvgLabelWidthMm)", () => {
  // 라벨 없는 그림: 다시 그린 시범 J10701-A56-001 f0 과 같은 꼴(면 하나 · 글자 없음)
  const bare =
    '<svg viewBox="0 0 153.232 124.159" xmlns="http://www.w3.org/2000/svg"><rect width="153.232" height="124.159" fill="#ffffff" />' +
    '<path d="M 31.554 16.95 L 140.282 16.95 L 87.365 111.209 Z" fill="#e3e3e3" /></svg>';
  const labeled =
    '<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg"><text x="1" y="12" font-size="16.8">A</text></svg>';

  it.each([
    ["라벨 없는 그림(기본 글꼴 단위 · 예전 셈은 16.8 로 22% 작게)", bare],
    ["라벨 있는 그림", labeled],
  ])("%s — meta 의 인쇄 폭은 지면 함수 값 그대로", (_name, svg) => {
    const meta = figureMetaOf(svg)!;
    const main = figureSvgLabelWidthMm(svg)!;
    expect(meta.newMm).toBe(Math.round(main.widthMm * 100) / 100);
    expect(meta.labelUnits).toBe(main.emUnits);
    expect(meta.basis).toBe(main.basis);
  });

  it("라벨 없는 시범 그림은 42.45 mm(예전 셈 32.85 mm 가 아니다)", () => {
    expect(figureMetaOf(bare)!.newMm).toBe(42.45);
  });

  it("render.ts 는 인쇄 폭을 따로 셈하지 않는다(대문자 상수 사본 · 16.8 대체값 없음)", () => {
    const src = readFileSync("scripts/qa/scan-redraw/render.ts", "utf8");
    expect(src).toContain("figureMetaOf(");
    expect(src).not.toMatch(/REF_CAP_MM|REF_FONT_MM|\?\?\s*16\.8|=\s*2\.46\b/);
    expect(FIGURE_LABEL_CAP_MM).toBe(2.46);
  });
});
