// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { buildExamReportPaperHtml } from "@/lib/examReport/paperHtml";
import { EXAM_REPORT_PAPER_CSS } from "@/components/exam-report/paperStyles";
import { REPORT_V2_CSS } from "@/components/exam-report/v2Css";
import { PdfPayloadSchema } from "@/lib/export/pdfServer";
import { studentExamReportSchema } from "@/contracts/examReport.contract";
import { examReportSnapshotSchema } from "@/contracts/eywaExamReport.contract";
import {
  V2_FIXTURE_INPUT,
  V2_FULL_NOTE,
  fillV2Note,
  v2FixtureReport,
  v2ManyUnitName,
  v2ManyUnitsInput,
} from "@/lib/examReport/v2/fixtures";
import {
  V2_UNIT_BARS_MAX,
  V2_UNIT_BUDGET_MM,
  V2_UNIT_DENSE_MM,
  V2_UNIT_GROUP_MAX,
  v2UnitBarsPlan,
} from "@/lib/examReport/v2/unitBars";
import {
  buildExamReportAnalysis,
  orderUnits,
} from "@/lib/examReport/v2/analysis";
import {
  V2_NOTE_MAX_LINES,
  V2_NOTE_LINE_EM,
  V2_NOTE_MIXED,
  V2_NOTE_PICTOGRAPH,
  V2_NOTE_TOO_LONG,
  V2_NOTE_UNSUPPORTED,
  noteCharEm,
  noteParagraphLines,
  normalizeExamReportNote,
  v2NoteFits,
  v2NoteCheck,
  v2NoteProblem,
  v2NoteLines,
  v2NotePolicyAllows,
} from "@/lib/examReport/v2Note";
import { noteGlyphFont } from "@/lib/examReport/v2NoteGlyphs";

vi.mock("puppeteer-core", () => ({
  default: {
    launch: vi.fn(() => {
      throw new Error("Chromium 실행 금지");
    }),
  },
}));

/** 1,000자 · 줄바꿈 섞인 긴 한마디(저장 한도 끝). */
const LONG_NOTE = (() => {
  const unit =
    "이번 달에는 꺾은선그래프의 눈금을 읽는 연습을 꾸준히 했습니다. 세로 눈금 한 칸의 크기를 먼저 적고 나서 읽으면 실수가 줄어듭니다.\n";
  let s = "";
  while (s.length < 1000) s += unit;
  return s.slice(0, 999) + "끝";
})();
const report1 = (note?: string) =>
  v2FixtureReport(V2_FIXTURE_INPUT, note ? { teacherNote: note } : {});
const pagesOf = (html: string) =>
  [...html.matchAll(/data-v2-page="([^"]+)"/g)].map((m) => m[1]);
const blocks = (html: string) =>
  [...html.matchAll(/data-v2-block="([^"]+)"/g)].map((m) => m[1]);

describe("성적표 v2 지면 (Hi-fi H1-a)", () => {
  const report = v2FixtureReport();

  it("보고서 계약 · 확정 보관본 계약을 지킨다", () => {
    expect(studentExamReportSchema.parse(report)).toEqual(report);
    const snapshot = {
      report,
      layoutVersion: "report-v2-h1a",
      options: {
        format: "V2",
        wrongQuestions: true,
        retries: true,
        teacherNote: true,
        classAverage: false,
      },
      classComparison: null,
    } as const;
    expect(examReportSnapshotSchema.safeParse(snapshot).success).toBe(true);
    // v2 인데 분석이 없거나, v2 가 아닌데 분석이 있으면 확정하지 않는다.
    const plain = { ...report, analysis: undefined };
    expect(
      examReportSnapshotSchema.safeParse({ ...snapshot, report: plain })
        .success,
    ).toBe(false);
    expect(
      examReportSnapshotSchema.safeParse({
        ...snapshot,
        options: { ...snapshot.options, format: "S1" },
      }).success,
    ).toBe(false);
  });

  it("1 요약 · 2 추세 · 3 문항별 결과 — 다시 보기는 기본 끔", async () => {
    const input = await buildExamReportPaperHtml(report, { format: "V2" });
    expect(PdfPayloadSchema.safeParse(input).success).toBe(true);
    expect(pagesOf(input.html)).toEqual(["요약", "추세", "문항별 결과"]);
    expect(input.html).toContain("1 / 3쪽");
    expect(input.html).toContain('data-exam-report-document="V2"');
    expect(input.cssText).toContain(REPORT_V2_CSS);
    expect(input.html).not.toMatch(/<(button|script|nav)/);
  });

  it("1쪽 블록 차례는 시안과 같다", async () => {
    const { html } = await buildExamReportPaperHtml(report, { format: "V2" });
    const first = html.split('data-v2-page="추세"')[0];
    expect(blocks(first)).toEqual([
      "summary",
      "numbers",
      "level",
      // (가) 오른쪽 긴 열 — 왼쪽 칸에 난이도 막대 · 띠, 오른쪽에 소단원 막대(원장님 2026-12-09).
      "난이도별 맞힌 수",
      "band",
      "소단원별 맞힌 수",
      "next",
      "note",
    ]);
    expect(first.replace(/<[^>]+>/g, "")).toContain(
      "기본 10문항 중 9문항, 응용 8문항 중 6문항, 심화 7문항 중 3문항을 맞혔습니다.",
    );
    expect(first).toContain("<b>9문항</b>");
    expect(first).toContain("지금 <b>3수준</b>");
    expect(first).toContain("심화 7문항 중 4문항");
    expect(first).toContain("반 학생 가운데 절반");
    expect(first).toContain("(61 ~ 76점)입니다. 이번에는 이 띠 안에 있습니다.");
    expect(first).toContain("먼저 복습: 25번 · 4번 · 8번");
    // 반 평균 칸은 기존 설정(기본 꺼짐)을 따른다.
    expect(first).not.toContain("반 평균 · 채점");
  });

  it("반 평균을 켜면 숫자 줄에 반 평균 칸이 선다", async () => {
    const { html } = await buildExamReportPaperHtml(report, {
      format: "V2",
      average: { averageScore: 17.1, gradedCount: 14 },
    });
    expect(html).toContain("반 평균 · 채점 14명");
    expect(html).toContain("68.4");
  });

  it("2쪽 추세 — 점수 추이 · 지난달 대비 · 난이도 추이 · 학기 기록 · 되풀이", async () => {
    const { html } = await buildExamReportPaperHtml(report, { format: "V2" });
    const second = html
      .split('data-v2-page="추세"')[1]
      .split('data-v2-page="문항별 결과"')[0];
    expect(blocks(second)).toEqual([
      "scoreTrend",
      "delta",
      "difficultyTrend",
      "semester",
      "repeats",
    ]);
    expect(second).toContain("11월 월말평가 대비");
    expect(second).toContain("▼");
    expect(second).toContain("아직 안 봄");
    // 재시험 원천이 없으면 «재시험 뒤» 열 · 재시험 날짜 줄을 숨긴다.
    expect(html).not.toContain("재시험 뒤");
    expect(html).not.toContain("재시험</b>");
  });

  it("3쪽 문항표 — 번호 · 단원 · 유형 · 난이도 · 정오 · 반 정답률", async () => {
    const { html } = await buildExamReportPaperHtml(report, { format: "V2" });
    expect(
      [...html.matchAll(/data-v2-item="(\d+)"/g)].map((m) => Number(m[1])),
    ).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    expect(html).toContain("○");
    expect(html).toContain("✕");
    expect(html).toContain("21%");
  });

  it("다시 보기를 켜면 4쪽이 붙고 반 정답률 높은 순이다", async () => {
    const { html } = await buildExamReportPaperHtml(report, {
      format: "V2",
      replay: true,
    });
    expect(pagesOf(html).slice(0, 3)).toEqual(["요약", "추세", "문항별 결과"]);
    expect(
      pagesOf(html)
        .slice(3)
        .every((p) => p === "틀린 문항 다시 보기"),
    ).toBe(true);
    expect(
      [...html.matchAll(/data-v2-replay="(\d+)"/g)].map((m) => Number(m[1])),
    ).toEqual([25, 4, 8, 16, 20, 19, 22]);
  });

  it("지난 기록이 2회 미만이면 추세 쪽이 없다", async () => {
    const input = structuredClone(V2_FIXTURE_INPUT);
    input.past = input.past.slice(-1);
    const { html } = await buildExamReportPaperHtml(v2FixtureReport(input), {
      format: "V2",
    });
    expect(pagesOf(html)).toEqual(["요약", "문항별 결과"]);
  });

  it("문항이 많으면 문항표가 이어지는 쪽으로 간다", async () => {
    const input = structuredClone(V2_FIXTURE_INPUT);
    input.current.items = Array.from({ length: 45 }, (_, i) => ({
      ...V2_FIXTURE_INPUT.current.items[i % 25],
      no: i + 1,
      problemId: `00000000-0000-4000-8000-${String(500 + i).padStart(12, "0")}`,
    }));
    const { html } = await buildExamReportPaperHtml(v2FixtureReport(input), {
      format: "V2",
    });
    expect(pagesOf(html)).toEqual([
      "요약",
      "추세",
      "문항별 결과",
      "문항별 결과",
    ]);
    expect(html).toContain("문항별 결과 (이어서)");
  });

  it("분석이 없거나 v2 를 고르지 않으면 기존 지면 그대로", async () => {
    const plain = { ...report, analysis: undefined };
    const a = await buildExamReportPaperHtml(plain, { format: "V2" });
    const b = await buildExamReportPaperHtml(report);
    for (const { html } of [a, b]) {
      expect(html).not.toContain("data-v2-page");
      expect(html).toContain('data-exam-report-page="H1"');
    }
  });

  it("화면과 서버가 같은 CSS 문자열을 쓴다 · 지면에 금지 낱말이 없다", async () => {
    expect(EXAM_REPORT_PAPER_CSS).toContain(REPORT_V2_CSS);
    const { html } = await buildExamReportPaperHtml(report, {
      format: "V2",
      replay: true,
      average: { averageScore: 17.1, gradedCount: 14 },
    });
    expect(html.replace(/<[^>]+>/g, "")).not.toMatch(
      /등수|백분위|등급|순위가|잘했|부족|우수|최상위|AI/,
    );
  });

  it("흑백에서도 뜻이 글자로 남는다 — 정오 기호 · 오르내림 기호 · 띠 문장", async () => {
    const { html } = await buildExamReportPaperHtml(report, { format: "V2" });
    const text = html.replace(/<[^>]+>/g, "");
    expect(text).toMatch(/✕/);
    expect(text).toMatch(/▲|▼/);
    expect(text).toContain("이번에는 이 띠 안에 있습니다.");
  });
});

describe("성적표 v2 — 검토 반영", () => {
  it("채점 5명 미만이면 다시 보기 안내가 «문항 번호 순»이다", async () => {
    const input = structuredClone(V2_FIXTURE_INPUT);
    input.classScores100 = [60, 70, 72, 80];
    input.current.items = input.current.items.map((q) => ({
      ...q,
      classAnswered: 4,
      classCorrect: 2,
    }));
    const { html } = await buildExamReportPaperHtml(v2FixtureReport(input), {
      format: "V2",
      replay: true,
    });
    const text = html.replace(/<[^>]+>/g, "");
    expect(text).toContain("문항 번호 순 · 낸 그대로의 문제와 풀이");
    expect(text).not.toContain("반 정답률이 높은 문항부터");
  });

  it("짧은 한마디는 1쪽 고정 칸에 둔다", async () => {
    const { html } = await buildExamReportPaperHtml(report1(), {
      format: "V2",
    });
    expect(pagesOf(html)).toEqual(["요약", "추세", "문항별 결과"]);
    expect(blocks(html.split('data-v2-page="추세"')[0])).toContain("note");
  });
});

describe("성적표 v2 — 한마디는 1쪽 고정 칸(원장님 2026-12-09)", () => {
  /** 띄어쓰기 섞인 보통 문장으로 판정이 허용하는 데까지 채운 4줄. */
  const FULL = V2_FULL_NOTE;
  const first = (html: string) => html.split('data-v2-page="추세"')[0];

  it("4줄 꽉 찬 한마디는 1쪽 칸에 그대로 든다 — 뒷장으로 옮기는 쪽이 없다", async () => {
    expect(v2NoteLines(FULL)).toBe(V2_NOTE_MAX_LINES);
    expect(v2NoteFits(FULL)).toBe(true);
    const { html } = await buildExamReportPaperHtml(report1(FULL), {
      format: "V2",
    });
    expect(pagesOf(html)).toEqual(["요약", "추세", "문항별 결과"]);
    const flat = (t: string) => t.replace(/<[^>]+>/g, "").replace(/\s+/g, "");
    expect(flat(first(html))).toContain(flat(FULL));
    expect(html).not.toContain("실었습니다");
    expect(html).not.toContain("note-moved");
  });

  it("5줄째는 칸을 넘는다 — 줄바꿈으로도, 긴 한 문단으로도", () => {
    expect(v2NoteFits(`${FULL}\n다섯째 줄`)).toBe(false);
    expect(v2NoteFits(`${FULL} ${"가".repeat(54)}`)).toBe(false);
    expect(v2NoteFits("가\n\n\n\n나")).toBe(false);
    // 끝의 빈 줄은 싣지 않으므로 세지 않는다 · 빈 글은 0줄.
    expect(v2NoteLines(`${FULL}\n\n  \n`)).toBe(V2_NOTE_MAX_LINES);
    expect(v2NoteLines("   ")).toBe(0);
    expect(v2NoteFits(LONG_NOTE)).toBe(false);
  });

  it("글자 폭으로 센다 — 보통 문장은 글자 수 46 일률보다 훨씬 많이 들고, 넓은 글자는 덜 든다", () => {
    // 한 줄 폭: 실측 48.81em 에서 4% 를 덜었다.
    expect(V2_NOTE_LINE_EM).toBeCloseTo(46.86, 2);
    expect(noteCharEm("가")).toBe(0.864);
    expect(noteCharEm(" ")).toBeCloseTo(0.25, 2);
    expect(noteCharEm("7")).toBe(0.6141);
    // 한 줄에: 한글만 54자 · 숫자만 76자 · «—» 만 48자까지.
    expect(noteParagraphLines("가".repeat(54))).toBe(1);
    expect(noteParagraphLines("가".repeat(55))).toBe(2);
    expect(noteParagraphLines("7".repeat(76))).toBe(1);
    expect(noteParagraphLines("7".repeat(77))).toBe(2);
    expect(noteParagraphLines("—".repeat(48))).toBe(1);
    expect(noteParagraphLines("—".repeat(49))).toBe(2);
    // 보통 문장 4줄은 46자 일률(184자)보다 길다.
    expect(FULL.length).toBeGreaterThan(230);
    // 띄어쓰기에서만 줄을 바꾼다 — 다음 낱말이 안 들면 낱말째 다음 줄로.
    expect(noteParagraphLines(`${"가".repeat(50)} ${"나".repeat(5)}`)).toBe(2);
    expect(fillV2Note(["가".repeat(10)])).toBe(
      Array.from({ length: 20 }, () => "가".repeat(10)).join(" "),
    );
  });

  it("한마디가 없거나 꺼져 있어도 1쪽 블록 차례 · 칸 자리는 같다 — 테두리 · 제목만 그리지 않는다", async () => {
    const withNote = first(
      (await buildExamReportPaperHtml(report1(FULL), { format: "V2" })).html,
    );
    const empty = first(
      (await buildExamReportPaperHtml(report1(" "), { format: "V2" })).html,
    );
    const off = first(
      (
        await buildExamReportPaperHtml(report1(FULL), {
          format: "V2",
          note: false,
        })
      ).html,
    );
    const order = (t: string) =>
      blocks(t).map((b) => (b === "note-space" ? "note" : b));
    expect(order(empty)).toEqual(order(withNote));
    expect(order(off)).toEqual(order(withNote));
    for (const t of [empty, off]) {
      expect(blocks(t)).toContain("note-space");
      expect(t).toContain('class="v2-note-space"');
      expect(t.replace(/<[^>]+>/g, "")).not.toContain("원장님 한마디");
    }
    // 칸 높이는 글과 상관없이 고정 — 최소 높이가 아니다.
    expect(REPORT_V2_CSS).toMatch(
      /\.v2-note \{[^}]*height: calc\(4 \* 1\.75 \* 10pt \+ 6mm \+ 2px\)/,
    );
    expect(REPORT_V2_CSS).not.toMatch(/\.v2-note \{[^}]*min-height/);
    expect(REPORT_V2_CSS).toMatch(/\.v2-note-space \{ visibility: hidden; \}/);
  });

  it("표 밖 글자는 2em · 컬러 이모지와 실은 글꼴에 없는 글자는 거절한다 — 까닭을 한 줄로", () => {
    expect(noteCharEm("漢")).toBe(2);
    expect(noteCharEm("‱")).toBe(2);
    expect(noteCharEm("㎯")).toBe(3);
    expect(noteCharEm("⸻")).toBe(3);
    // 컬러 이모지 — 그림 표시 · 보조 평면 · 국기 · 피부색 · 손과 사람 글자 · ZWJ 연쇄 · 키캡.
    for (const t of [
      "😀",
      "잘했어요 👍",
      "🇰🇷",
      "⭐\uFE0F",
      "✌\uFE0F",
      "❤\u200D🔥",
      "1\uFE0F\u20E3",
      "✌🏽",
      "✌",
      "✍",
      "☝",
      "⛹",
      "🌡",
      "⭐",
    ])
      expect(v2NoteCheck(t)?.kind, t).toBe("pictograph");
    // 실은 글꼴(Pretendard ∪ Report Symbols)에 글리프가 없는 글자 — 운영 PDF 에서 □ 로 찍힌다. 한자 · ㉠ 도 여기다.
    for (const t of [
      "﷽",
      "𒐫",
      "꧅",
      "a\u0301\u0301",
      "\u0007",
      "\uE000",
      "漢字",
      "㈠",
      "㊀",
      "ℹ",
      "\u200E",
      "\uFE0E",
      // 이모지 없이 홀로 선 VS16 · ZWJ 는 막는 것은 같고, 짚을 때는 «찍을 수 없는 글자»(U+ 부호)다.
      "\uFE0F",
      "잘했\u200D어요",
      "♥\u200D♥",
    ])
      expect(v2NoteCheck(t)?.kind, t).toBe("unsupported");
    // 흔한 글 기호 · 가나 · 그리스 · 키릴 · 수학 기호는 받는다.
    for (const t of [
      "© ® ™ ↔ → ※",
      "かな カナ αβγ абв",
      "∠ ∴ ∵ ⊥ ∥ ≡",
      // 동그라미 · 괄호 글자(원장님들이 흔히 쓴다 — 2026-12-09)
      "㉠㉡㉢ ①②③ ⑴⑵ ㈀ ⒜ ❶ ➊ ㉑ ㊱",
      "é",
      "e\u0301",
    ])
      expect(v2NoteProblem(t), t).toBeNull();
    // 글 기호는 받는다(원장님 2026-12-09) — 1.5em 으로 센다.
    for (const ch of "♥♡✔✓☺★☆♪♬☀☁☂☎✿❀♠♣♦✗✘⇒❤") {
      expect(v2NoteProblem(`잘했어요 ${ch}`), ch).toBeNull();
      expect(noteCharEm(ch), ch).toBe(1.5);
    }
    expect(v2NoteProblem(`${FULL} ${"가".repeat(54)}`)).toBe(V2_NOTE_TOO_LONG);
  });

  it("막힌 글자를 문구에 짚는다 — 겹친 것은 한 번 · 앞 3개 + «외 N자» · 보이지 않는 글자는 U+ 부호", () => {
    expect(v2NoteProblem("잘했어요 漢字")).toBe(
      `${V2_NOTE_UNSUPPORTED}: 漢 · 字`,
    );
    expect(v2NoteProblem("잘했어요 😀")).toBe(`${V2_NOTE_PICTOGRAPH}: 😀`);
    // 같은 글자 반복은 한 번만.
    expect(v2NoteCheck("漢 漢 漢 字 漢")?.unsupported).toEqual(["漢", "字"]);
    expect(v2NoteProblem("😀😀👍😀")).toBe(`${V2_NOTE_PICTOGRAPH}: 😀 · 👍`);
    // 많으면 앞 3개 + 외 N자.
    expect(v2NoteProblem("一二三四五 一")).toBe(
      `${V2_NOTE_UNSUPPORTED}: 一 · 二 · 三 외 2자`,
    );
    // ZWJ 홀로 · 방향 표지 · 제어 문자 · 결합 부호 · 짝 없는 대리는 부호로 — 이모지가 아니라 찍을 수 없는 글자다.
    expect(v2NoteProblem("잘했\u200D어요")).toBe(
      `${V2_NOTE_UNSUPPORTED}: U+200D`,
    );
    expect(v2NoteProblem("가\u200E나\u0007")).toBe(
      `${V2_NOTE_UNSUPPORTED}: U+200E · U+0007`,
    );
    expect(v2NoteCheck("a\u0301\u0301")?.unsupported).toEqual(["U+0301"]);
    expect(v2NoteCheck("가\uD800나\uDC00")?.unsupported).toEqual([
      "U+D800",
      "U+DC00",
    ]);
    // 이모지 ZWJ 연쇄 · 키캡 · 국기는 묶음째 보인다 — 키캡은 맞춤이 뗀 U+FE0F 를 되붙여 1️⃣ 로.
    expect(
      v2NoteCheck("👨\u200D👩\u200D👧 1\uFE0F\u20E3 #\uFE0F\u20E3 🇰🇷"),
    ).toMatchObject({
      kind: "pictograph",
      pictographs: [
        "👨\u200D👩\u200D👧",
        "1\uFE0F\u20E3",
        "#\uFE0F\u20E3",
        "🇰🇷",
      ],
      unsupported: [],
    });
    expect(v2NoteProblem("잘했어요 1\uFE0F\u20E3")).toBe(
      `${V2_NOTE_PICTOGRAPH}: 1\uFE0F\u20E3`,
    );
    // 이모지 묶음에 붙은 한자 · 결합 부호 · 대리는 제 까닭(찍을 수 없는 글자)으로 — 이모지는 그것을 뺀 꼴로 보인다.
    expect(v2NoteCheck("\u200D👨")).toMatchObject({
      kind: "mixed",
      pictographs: ["👨"],
      unsupported: ["U+200D"],
    });
    expect(v2NoteCheck("😀\u0308")).toMatchObject({
      kind: "mixed",
      pictographs: ["😀"],
      unsupported: ["U+0308"],
    });
    expect(v2NoteCheck("\uD800🏻")).toMatchObject({
      pictographs: ["🏻"],
      unsupported: ["U+D800"],
    });
    expect(v2NoteCheck("Ω\u0308\uFE0F")).toMatchObject({
      kind: "unsupported",
      unsupported: ["U+0308", "U+FE0F"],
    });
    // 두 까닭이 섞이면 한 번에 둘 다 — 먼저 나온 까닭부터.
    expect(v2NoteProblem("漢 😀 字")).toBe(
      `${V2_NOTE_MIXED} — 찍을 수 없는 글자: 漢 · 字 / 컬러 이모지: 😀`,
    );
    expect(v2NoteProblem("😀 漢 👍 字 🎉 一 🌈")).toBe(
      `${V2_NOTE_MIXED} — 컬러 이모지: 😀 · 👍 · 🎉 외 1자 / 찍을 수 없는 글자: 漢 · 字 · 一`,
    );
    // 4줄 넘김 문구는 그대로.
    expect(v2NoteCheck("하나\n둘\n셋\n넷\n다섯")).toEqual({
      kind: "tooLong",
      pictographs: [],
      unsupported: [],
      message: "한마디를 4줄 안으로 줄여 주세요.",
    });
  });

  it("짚는 꼴을 바꿔도 받을지 막을지는 옛 판정(글자 하나하나 · 처음 막힌 글자)과 같다 — 무작위 대조", () => {
    // 옛 판정: 글자마다 «컬러 이모지 · 찍을 수 없는 글자»를 보고, 다 받으면 4줄 판정.
    const oldBlocked = (note: string) => {
      const text = normalizeExamReportNote(note);
      for (const ch of text) {
        if (ch === "\n" || ch === "\t") continue;
        if (
          !v2NotePolicyAllows(ch) ||
          noteGlyphFont(ch.codePointAt(0)!) === null
        )
          return true;
      }
      return v2NoteLines(text) > 4;
    };
    const pool = [
      ..."가나漢字aΩé ",
      "\u1100",
      "\u1161",
      "😀",
      "👨",
      "🏻",
      "🇰",
      "🇷",
      "❤",
      "⭐",
      "♥",
      "1",
      "#",
      "\u20E3",
      "\u200D",
      "\uFE0F",
      "\uFE0E",
      "\u0301",
      "\u0308",
      "\u0007",
      "\u200E",
      "\uE000",
      "\uD800",
      "\uDC00",
      "\u3000",
      "\n",
      "㉠",
      "⚧",
    ];
    let seed = 20261209;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    for (let i = 0; i < 20000; i++) {
      const t = Array.from(
        { length: 1 + rand(6) },
        () => pool[rand(pool.length)],
      ).join("");
      const check = v2NoteCheck(t);
      expect(check !== null, JSON.stringify(t)).toBe(oldBlocked(t));
      if (check && check.kind !== "tooLong")
        expect(
          check.pictographs.length + check.unsupported.length,
          JSON.stringify(t),
        ).toBeGreaterThan(0);
    }
  });

  it("받는 기호 바로 뒤의 표시 표지(U+FE0F · U+FE0E)는 떼어 글 기호로 받는다 — 폰 · Mac 이모지 창의 ❤️ ✔️", () => {
    for (const [typed, saved] of [
      ["❤\uFE0F", "❤"],
      ["✔\uFE0F", "✔"],
      ["☺\uFE0F", "☺"],
      ["♥\uFE0F", "♥"],
      ["♥\uFE0E", "♥"],
      ["→\uFE0F", "→"],
      ["잘했어요 ❤\uFE0F ✔\uFE0F", "잘했어요 ❤ ✔"],
    ]) {
      expect(normalizeExamReportNote(typed), typed).toBe(saved);
      expect(v2NoteProblem(typed), typed).toBeNull();
    }
    // 컬러로만 찍히는 것 · 받지 않는 글자 뒤의 표지는 그대로 둔다(거절).
    for (const t of ["⭐\uFE0F", "✌\uFE0F", "漢\uFE0F", "\uFE0F"])
      expect(normalizeExamReportNote(t)).toBe(t);
  });

  it("줄바꿈은 \\n 하나로 · NFC 로 맞춘다 — \\r 홀로도 줄로 센다", () => {
    expect(normalizeExamReportNote("가\r\n나\r다")).toBe("가\n나\n다");
    expect(normalizeExamReportNote("e\u0301")).toBe("é");
    const eight = Array.from({ length: 8 }, () => "가나다").join("\r");
    expect(v2NoteLines(eight)).toBe(8);
    expect(v2NoteProblem(eight)).toBe(V2_NOTE_TOO_LONG);
  });

  it("지면도 저장 전 옛 글의 \\r 을 줄바꿈으로 그린다 — 서버 PDF(HTML 파싱)와 화면이 같은 글", async () => {
    const { html } = await buildExamReportPaperHtml(report1("가\r나\r\n다"), {
      format: "V2",
    });
    expect(html).toContain('<p class="v2-note">가\n나\n다</p>');
  });

  it("문단 첫머리의 띄어쓰기도 폭에 넣는다 — 넘치면 낱말은 둘째 줄", () => {
    expect(noteParagraphLines(`${" ".repeat(200)}가나다`)).toBe(2);
    expect(noteParagraphLines(`${" ".repeat(10)}가나다`)).toBe(1);
    const four = Array.from(
      { length: 4 },
      () => `${" ".repeat(200)}가나다`,
    ).join("\n");
    expect(v2NoteLines(four)).toBe(8);
    expect(v2NoteFits(four)).toBe(false);
  });
});

describe("성적표 v2 설정의 저장 모양", () => {
  it("다시 보기는 v2 에서 켰을 때만 남는다 — 기존 저장값의 지문은 그대로", async () => {
    const { examReportOptionsForStorage, examReportOptionsSchema } =
      await import("@/contracts/examReportWorkspace.contract");
    const base = examReportOptionsSchema.parse({});
    expect(examReportOptionsForStorage(base)).toEqual(base);
    expect(
      examReportOptionsForStorage({ ...base, wrongReplay: false }),
    ).not.toHaveProperty("wrongReplay");
    expect(
      examReportOptionsForStorage({ ...base, wrongReplay: true }),
    ).not.toHaveProperty("wrongReplay");
    expect(
      examReportOptionsForStorage({ ...base, format: "V2", wrongReplay: true }),
    ).toEqual({ ...base, format: "V2", wrongReplay: true });
  });
});

describe("성적표 v2 — 소단원이 많을 때(원장님 2026-12-09 (가) · (B))", () => {
  const names = (n: number, len: number) =>
    Array.from({ length: n }, (_, i) => v2ManyUnitName(i, len));

  it("판정 한 함수 — 19개 · 41자까지 묶지 않고, 줄 사이 단계는 7 · 11개부터", () => {
    expect(V2_UNIT_BARS_MAX).toBe(19);
    expect(v2ManyUnitName(0, 41)).toHaveLength(41);
    for (const [n, dense] of [
      [3, 0],
      [7, 1],
      [11, 2],
      [13, 2],
      [19, 2],
    ] as const) {
      const plan = v2UnitBarsPlan(names(n, 41));
      expect(plan, `${n}`).toMatchObject({ grouped: false, bars: n, dense });
    }
  });

  it("20개 넘으면 차례대로 묶는다 — 묶음마다 10개 이하 · 1쪽 몫 안 · 가장 많은 막대", () => {
    for (const n of [20, 25, 32, 40, 60])
      for (const len of [13, 22, 41]) {
        const plan = v2UnitBarsPlan(names(n, len));
        expect(plan.grouped, `${n}×${len}`).toBe(true);
        expect(plan.groupSize).toBeLessThanOrEqual(V2_UNIT_GROUP_MAX);
        expect(plan.bars).toBeLessThanOrEqual(V2_UNIT_BARS_MAX);
        expect(plan.heightMm).toBeLessThanOrEqual(V2_UNIT_BUDGET_MM);
        expect(plan.dense).toBe(2);
      }
    // 묶음 이름은 «첫» 한 줄 + «~ 끝» 한 줄 — 41자도 줄마다 한 줄로 센다.
    const g41 = v2UnitBarsPlan(names(32, 41));
    expect(g41.lines).toBe(g41.bars * 2);
    // 두 줄 고정 짜임이라 이름 길이(41자까지)와 상관없이 같은 크기로 묶는다.
    expect(v2UnitBarsPlan(names(32, 13)).groupSize).toBe(
      v2UnitBarsPlan(names(32, 41)).groupSize,
    );
  });

  it("꺾이는 이름이 있으면 촘촘 2단계 · 높이는 그 단계 치수로 센다(검토 F1)", () => {
    // 두 줄 이름 9개 + 한 줄 1개 — 막대 수로는 1단계(10개)지만 이름이 꺾이니 2단계.
    const wrap = [...names(9, 70), v2ManyUnitName(9, 30)];
    const p1 = v2UnitBarsPlan(wrap);
    expect(p1).toMatchObject({ grouped: false, bars: 10, dense: 2, lines: 19 });
    expect(p1.heightMm).toBeCloseTo(
      19 * V2_UNIT_DENSE_MM[2].line + 10 * V2_UNIT_DENSE_MM[2].gap,
      6,
    );
    expect(p1.heightMm).toBeLessThanOrEqual(V2_UNIT_BUDGET_MM);
    // 옛 판정(막대 수로 1단계 · 2단계 치수로 셈)이 놓쳤던 것 — 1단계 치수로는 1쪽 몫을 넘는다.
    expect(
      19 * V2_UNIT_DENSE_MM[1].line + 10 * V2_UNIT_DENSE_MM[1].gap,
    ).toBeGreaterThan(V2_UNIT_BUDGET_MM);
    // 6개 × 세 줄 이름 — 막대 수로는 기본(0단계)이지만 2단계.
    const p2 = v2UnitBarsPlan(names(6, 110));
    expect(p2).toMatchObject({ grouped: false, bars: 6, dense: 2, lines: 18 });
    expect(
      18 * V2_UNIT_DENSE_MM[0].line + 6 * V2_UNIT_DENSE_MM[0].gap,
    ).toBeGreaterThan(V2_UNIT_BUDGET_MM);
    // 꺾이는 이름이 많아 2단계로도 안 서면 묶는다(막대 수가 19 이하여도).
    expect(v2UnitBarsPlan(names(12, 70)).grouped).toBe(true);
  });

  it("대단원이 여럿이면 묶음 글 · 뒷장 표도 «단원»(1쪽 제목과 같은 갈래 · 검토 F2)", async () => {
    const input = v2ManyUnitsInput(24, 22);
    input.current.items = input.current.items.map((q) => ({
      ...q,
      chapter: q.section,
    }));
    const { html } = await buildExamReportPaperHtml(v2FixtureReport(input), {
      format: "V2",
    });
    expect(pagesOf(html)).toContain("단원별 결과");
    expect(pagesOf(html)).not.toContain("소단원별 결과");
    expect(html).toContain("단원 24개를 차례대로 묶음");
    expect(html).not.toContain("소단원 24개");
    expect(html).toContain("<th>단원</th>");
    expect(html).toContain("묶음을 단원 하나하나로");
  });

  it("1쪽은 «단원별 맞힌 수» · 묶음 이름은 양 끝 소단원 · 뒷장에 «소단원별 결과» 표", async () => {
    const report = v2FixtureReport(v2ManyUnitsInput(32, 22));
    const a = report.analysis!;
    expect(a.byUnit).toHaveLength(32);
    const groups = a.byUnitGroups!;
    expect(groups.reduce((s, g) => s + g.units, 0)).toBe(32);
    expect(groups.reduce((s, g) => s + g.total, 0)).toBe(
      a.byUnit.reduce((s, u) => s + u.total, 0),
    );
    expect(groups[0].first).toBe(v2ManyUnitName(0, 22));
    const { html } = await buildExamReportPaperHtml(report, { format: "V2" });
    expect(pagesOf(html)).toEqual([
      "요약",
      "추세",
      "소단원별 결과",
      "소단원별 결과",
      "문항별 결과",
      "문항별 결과",
    ]);
    const first = html.split('data-v2-page="추세"')[0];
    expect(blocks(first)).toContain("단원별 맞힌 수");
    // 묶음 이름은 두 줄 고정 짜임 — «첫 소단원» / «~ 끝 소단원».
    expect(first).toContain(
      `<span class="v2-rl">${groups[0].first}</span><span class="v2-rl">~ ${groups[0].last}</span>`,
    );
    expect(first).toContain("소단원 32개를 차례대로 묶음");
    expect(first).toContain('data-v2-dense="2"');
    expect([...html.matchAll(/data-v2-unit-row/g)]).toHaveLength(32);
    expect(html).toContain("소단원별 결과 (이어서)");
    // 19개는 묶지 않고 뒷장 표도 없다.
    const plain = await buildExamReportPaperHtml(
      v2FixtureReport(v2ManyUnitsInput(19, 41)),
      { format: "V2" },
    );
    expect(pagesOf(plain.html)).not.toContain("소단원별 결과");
    expect(plain.html).toContain("소단원별 맞힌 수");
  });

  it("옛 발행본(차례 칸 없음)의 byUnit 은 main 6b596e850 과 글자 그대로 같다 — 확정본 지문이 그대로 남는다", () => {
    // 교육과정 차례와 문항 번호 순이 어긋난 시험(뒤집음) — 차례 칸이 없으면 문항 번호 순 그대로.
    const input = v2ManyUnitsInput(8, 22, { withOrder: false });
    input.current.items = input.current.items.reverse().map((q, i) => {
      const old = { ...q, no: i + 1 };
      delete old.unitOrder;
      return old;
    });
    // main(6b596e850)의 buildExamReportAnalysis 가 같은 입력에 낸 값(2026-12-09 에 그 판으로 뽑음).
    const MAIN_BY_UNIT = [
      {
        name: "1-1-1 받아올림이 두 번, 세 번 있",
        right: 3,
        total: 4,
        classRate: 29,
      },
      {
        name: "1-1-8 받아올림이 두 번, 세 번 있",
        right: 2,
        total: 3,
        classRate: 64,
      },
      {
        name: "1-1-7 받아올림이 두 번, 세 번 있",
        right: 2,
        total: 3,
        classRate: 29,
      },
      {
        name: "1-1-6 받아올림이 두 번, 세 번 있",
        right: 2,
        total: 3,
        classRate: 64,
      },
      {
        name: "1-1-5 받아올림이 두 번, 세 번 있",
        right: 2,
        total: 3,
        classRate: 29,
      },
      {
        name: "1-1-4 받아올림이 두 번, 세 번 있",
        right: 2,
        total: 3,
        classRate: 64,
      },
      {
        name: "1-1-3 받아올림이 두 번, 세 번 있",
        right: 3,
        total: 3,
        classRate: 29,
      },
      {
        name: "1-1-2 받아올림이 두 번, 세 번 있",
        right: 1,
        total: 3,
        classRate: 64,
      },
    ];
    const a = buildExamReportAnalysis(input);
    expect(JSON.stringify(a.byUnit)).toBe(JSON.stringify(MAIN_BY_UNIT));
    expect(a.byUnitGroups).toBeUndefined();
  });

  it("차례는 교육과정 차례(unitOrder) — 하나라도 모르면 문항 번호 순으로 대신한다", () => {
    const g = (k: string, ...orders: (number | null)[]) =>
      [k, orders.map((unitOrder) => ({ unitOrder }))] as [
        string,
        { unitOrder: number | null }[],
      ];
    expect(
      orderUnits([g("c", 30), g("a", 10, 40), g("b", 20)]).map(([k]) => k),
    ).toEqual(["a", "b", "c"]);
    expect(
      orderUnits([g("c", 30), g("a", 10), g("b", null)]).map(([k]) => k),
    ).toEqual(["c", "a", "b"]);
    // 분석 — 차례를 거꾸로 주면 묶음도 거꾸로 · 차례가 없으면 문항 번호 순.
    const input = v2ManyUnitsInput(32, 22);
    input.current.items = input.current.items.map((q) => ({
      ...q,
      unitOrder: 1000 - (q.unitOrder ?? 0),
    }));
    const reversed = buildExamReportAnalysis(input);
    expect(reversed.byUnit[0].name).toBe(v2ManyUnitName(31, 22));
    expect(reversed.byUnitGroups![0].first).toBe(v2ManyUnitName(31, 22));
    const none = buildExamReportAnalysis(
      v2ManyUnitsInput(32, 22, { withOrder: false }),
    );
    expect(none.byUnit[0].name).toBe(v2ManyUnitName(0, 22));
    expect(none.byUnitGroups![0].first).toBe(v2ManyUnitName(0, 22));
  });
});
