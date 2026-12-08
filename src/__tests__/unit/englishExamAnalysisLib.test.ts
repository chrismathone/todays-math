/**
 * 오늘 영어 «기출분석»(2026-12-08) — 영어 지시문 · 단원표 · 교과서 · 핵심 단어 거르기, 그리고 공용 파일이 영어 파일을 모른다는 것.
 * 지시문 글자는 mathlab 그대로다(`en-v1.5.0` — en-v1.6.0 에서 근거 기록 한 줄 · 능력 줄만 바꿨다) — 여기서는 «영어 판이 들어갔나»만 본다(글자 비교는 하지 않는다).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// DB 템플릿 · 오류 패턴 조회는 실패해도 기본 지시문으로 간다(mathlab 그대로) — 시험에서는 늘 실패하게 둔다
vi.mock("@/lib/db", () => ({
  get db() {
    throw new Error("no db in unit test");
  },
}));

import {
  isEnglishStudyJunk,
  parseEnglishKeyFields,
} from "@/lib/exam-analysis/english/keyTerms";
import { EnglishExamPromptBuilder } from "@/lib/exam-analysis/english/prompt-builder";
import {
  describeEnglishExamScope,
  getEnglishCoursesForGrade,
  getEnglishLessonScopeOptions,
  getEnglishTextbooks,
} from "@/lib/exam-analysis/english/textbooks";
import {
  formatEnglishAllowedTopicsPrompt,
  getEnglishTopicOptionsGrouped,
} from "@/lib/exam-analysis/english/topics";
import type { ExamContext } from "@/lib/exam-analysis/types";

const context = (over: Partial<ExamContext> = {}): ExamContext => ({
  subject: "ENGLISH",
  grade_level: "고1",
  unit: null,
  category: null,
  exam_scope: null,
  paper_type: "blank",
  has_essay: true,
  exam_year: 2026,
  exam_semester: 1,
  exam_category: "MIDTERM",
  ...over,
});

describe("영어 지시문", () => {
  it("영어 역할 · 영어 유형 6 · 능력 5 · 근거 기록 · 허용 단원 목록이 들어간다 — 수학 지시문은 없다", () => {
    const { combined_prompt, used_templates } =
      EnglishExamPromptBuilder.build(context());
    expect(combined_prompt).toContain("영어 시험지 분석 전문가");
    expect(combined_prompt).toContain(
      "grammar | vocabulary | reading | listening | writing | communication",
    );
    expect(combined_prompt).toContain(
      "detail | main_idea | inference | form | production",
    );
    expect(combined_prompt).toContain("영어 문항별 근거 기록");
    expect(combined_prompt).toContain("소단원 분류 목록");
    expect(combined_prompt).not.toContain("수학 시험지 분석 전문가");
    expect(used_templates).toContain("ENGLISH_DIFFICULTY_SYSTEM_4LEVEL");
  });

  it("모의고사는 근거 기록 지시가 바뀐다(학교 채점 방식을 전제하지 않는다)", () => {
    const mock = EnglishExamPromptBuilder.build(
      context({ exam_category: "MOCK" }),
    ).combined_prompt;
    expect(mock).toContain("학력평가·모의고사");
    expect(EnglishExamPromptBuilder.build(context()).combined_prompt).toContain(
      "학교 내신",
    );
  });

  it("고른 레슨이 있으면 본문 · 문법을 같이 적는다", () => {
    const book = getEnglishTextbooks("고1")[0]!;
    const lesson = getEnglishLessonScopeOptions(book.id)[0]!;
    const prompt = EnglishExamPromptBuilder.build(
      context({ exam_scope: [lesson.value] }),
    ).combined_prompt;
    expect(prompt).toContain("이 시험의 교과서 출제 레슨");
    expect(prompt).toContain(lesson.value);
    expect(describeEnglishExamScope([lesson.value])).toContain(lesson.value);
  });

  it("DB 를 못 읽어도 기본 지시문으로 간다", async () => {
    const built = await EnglishExamPromptBuilder.buildWithDbContext(context());
    expect(built.combined_prompt).toBe(
      EnglishExamPromptBuilder.build(context()).combined_prompt,
    );
  });
});

describe("단원표 · 교과서", () => {
  it("단원 고르기 목록은 «학년 영어 > 영역 > 항목» · 듣기는 기본에서 뺀다", () => {
    const groups = getEnglishTopicOptionsGrouped("중2");
    expect(groups.length).toBeGreaterThan(0);
    expect(groups.map((g) => g.label)).not.toContain("듣기");
    expect(groups[0]!.options[0]!.value).toMatch(/^중2 영어 > /);
    expect(formatEnglishAllowedTopicsPrompt("중2")).toContain("중2 영어 > ");
    expect(getEnglishTopicOptionsGrouped(null)).toEqual([]);
  });

  it("고1 은 세부 과목이 있고, 레슨 값은 «과목 > 교과서 > 레슨»", () => {
    expect(getEnglishCoursesForGrade("고1").length).toBeGreaterThan(0);
    const book = getEnglishTextbooks("고1")[0]!;
    const [first] = getEnglishLessonScopeOptions(book.id);
    expect(first!.value).toBe(
      `${book.course} > ${book.displayName} > ${first!.label}`,
    );
  });
});

describe("핵심 단어 · 구문 거르기(mathlab 그대로)", () => {
  it("영어가 없는 것 · 독해 유형 이름 · 문항 번호 · 한글이 더 많은 것은 버린다", () => {
    expect(isEnglishStudyJunk("however")).toBe(false);
    expect(isEnglishStudyJunk("too ~ to")).toBe(false);
    for (const junk of ["빈칸 추론", "3번 문항", "그러나", "주제 찾기 main"])
      expect(isEnglishStudyJunk(junk), junk).toBe(true);
  });

  it("각 6개까지 · 뜻은 40자 · 빈 칸은 싣지 않는다", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({
      word: `word${i}`,
      meaning: "뜻".repeat(50),
    }));
    const out = parseEnglishKeyFields({ key_vocab: many, key_structures: [] });
    expect(out.key_vocab).toHaveLength(6);
    expect(out.key_vocab![0]!.meaning).toHaveLength(40);
    expect(out).not.toHaveProperty("key_structures");
  });
});

describe("🔴 공용 파일은 영어 파일을 import 하지 않는다(영어 판은 영어 라우트가 넘긴다)", () => {
  it.each([
    "src/lib/exam-analysis/engine.ts",
    "src/lib/exam-analysis/analyzeRun.server.ts",
    "src/lib/exam-analysis/papers.server.ts",
    "src/lib/exam-analysis/paperRoutes.server.ts",
    "src/app/api/exam-analysis/[id]/analyze/route.ts",
  ])("%s", (file) => {
    const source = readFileSync(path.join(process.cwd(), file), "utf8");
    expect(source).not.toMatch(/from\s+["'][^"']*english\//);
  });
});
