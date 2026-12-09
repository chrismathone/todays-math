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
  v2FixtureReport,
} from "@/lib/examReport/v2/fixtures";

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
      "band",
      "난이도별 맞힌 수",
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

  it("짧은 한마디는 1쪽에 그대로 둔다", async () => {
    const { html } = await buildExamReportPaperHtml(report1(), {
      format: "V2",
    });
    expect(pagesOf(html)).toEqual(["요약", "추세", "문항별 결과"]);
    expect(blocks(html.split('data-v2-page="추세"')[0])).toContain("note");
  });

  it("1쪽에 안 들어가는 한마디(1,000자)는 문항별 결과 앞 쪽으로 흘려 보낸다 — 줄이지 않는다", async () => {
    const long = LONG_NOTE;
    expect(long.length).toBe(1000);
    const { html } = await buildExamReportPaperHtml(report1(long), {
      format: "V2",
    });
    expect(pagesOf(html)).toEqual([
      "요약",
      "추세",
      "원장님 한마디",
      "문항별 결과",
    ]);
    const [first, rest] = html.split('data-v2-page="추세"');
    expect(blocks(first)).not.toContain("note");
    expect(blocks(first)).toContain("note-moved");
    expect(first.replace(/<[^>]+>/g, "")).toContain("3쪽에 실었습니다");
    const notePage = rest
      .split('data-v2-page="원장님 한마디"')[1]
      .split('data-v2-page="문항별 결과"')[0];
    const flat = (t: string) => t.replace(/<[^>]+>/g, "").replace(/\s+/g, "");
    expect(flat(notePage)).toContain(flat(long));
  });

  it("줄바꿈이 많은 한마디는 여러 쪽으로 나눠도 글자를 버리지 않는다", async () => {
    const lines = Array.from({ length: 80 }, (_, i) => `${i + 1}번째 줄`);
    const { html } = await buildExamReportPaperHtml(report1(lines.join("\n")), {
      format: "V2",
    });
    const notePages = pagesOf(html).filter((p) => p === "원장님 한마디");
    expect(notePages.length).toBeGreaterThan(1);
    const text = html.replace(/<[^>]+>/g, "");
    for (const line of lines) expect(text).toContain(line);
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
