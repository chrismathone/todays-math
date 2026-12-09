/**
 * 기출분석 기본 분석 엔진(`src/lib/exam-analysis/engine.ts`) — mathlab `ai-engine.ts` 의 이식.
 *
 * 지키는 것(원본의 안전장치 그대로): 유형 2022 키 정규화 · 배점 합 신뢰도 벌점 · 번호 구멍 채우기 ·
 * AI 신고 만점/문항 수와 대조한 누락 검사 → 재분석 1회 → 남은 누락은 빈 문항으로 드러내기 · 분포는 문항에서 다시 센다.
 * 새로 더한 것: Claude 전송(모킹) · 표기 규칙 문단 · 단원 정본화 · 사용량 합계(`summary.usage`).
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  analyzeExam,
  assessCompleteness,
  parseJsonResponse,
  EXAM_ANALYSIS_MODEL_VERSION,
  type ExamVisionCall,
} from "@/lib/exam-analysis/engine";
import { EXAM_NOTATION_RULES } from "@/lib/exam-analysis/unitName";
import type { BasicAnalysisResult } from "@/lib/exam-analysis/types";

type Q = Record<string, unknown>;
const q = (n: number | string, points: number | null, extra: Q = {}): Q => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  question_type: "algebra",
  ability_domain: "CALCULATION",
  points,
  topic: "중1 수학 > 문자와 식 > 일차식의 계산",
  ai_comment: "식을 정리한다.",
  confidence: 0.9,
  ...extra,
});
const answer = (questions: Q[], info: Q = {}) =>
  JSON.stringify({
    exam_info: {
      total_questions: questions.length,
      total_points: 100,
      ...info,
    },
    summary: {},
    questions,
  });
const usage = {
  inputTokens: 10_000,
  outputTokens: 4_000,
  cacheReadInputTokens: 0,
  cacheCreationInputTokens: 0,
};
const reply = (text: string) => ({
  text,
  usage,
  costNanoUsd: 60_000_000,
  model: "claude-sonnet-5-5",
});
const files = [{ mime: "application/pdf" as const, data: "JVBERi0=" }];
const fullPaper = () => [
  ...Array.from({ length: 20 }, (_, i) => q(i + 1, 4)),
  q("서술형1", 10, { question_format: "essay" }),
  q("서술형2", 10, { question_format: "essay" }),
];

describe("analyzeExam", () => {
  it("지시문 끝에 표기 규칙 문단을 붙여 파일과 함께 부른다", async () => {
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValue(reply(answer(fullPaper())));
    await analyzeExam({ files, prompt: "PROMPT", grade: "중1", call });
    expect(call).toHaveBeenCalledTimes(1);
    expect(call.mock.calls[0]![0].prompt).toBe(`PROMPT${EXAM_NOTATION_RULES}`);
    expect(call.mock.calls[0]![0].files).toBe(files);
  });

  it("유형은 2022 네 영역 키로, 능력은 소문자로, 단원은 정본으로", async () => {
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValue(reply(answer(fullPaper())));
    const { result } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
    });
    const first = result.questions[0]!;
    expect(first.question_type).toBe("change_relation");
    expect(first.ability_domain).toBe("calculation");
    expect(first.topic).toBe("중1 수학 > 문자의 사용과 식 > 일차식의 계산");
    expect(result.summary.type_distribution).toMatchObject({
      change_relation: 22,
    });
  });

  it("🔴 판독 못 한 난이도(null)를 쉬운 난이도로 채우지 않는다", async () => {
    const qs = fullPaper();
    qs[0] = q(1, 4, { difficulty: null });
    const call = vi.fn<ExamVisionCall>().mockResolvedValue(reply(answer(qs)));
    const { result } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
    });
    expect(result.questions[0]!.difficulty).toBeNull();
    const dist = result.summary.difficulty_distribution;
    expect(
      Number(dist["1"]) +
        Number(dist["2"]) +
        Number(dist["3"]) +
        Number(dist["4"]) +
        Number(dist["5"]),
    ).toBe(21);
  });

  it("누락이 없으면 한 번만 부르고 completeness ok · 사용량 한 번", async () => {
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValue(reply(answer(fullPaper())));
    const { result, usage: u } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
    });
    expect(result.summary.completeness?.status).toBe("ok");
    expect(result.summary.completeness?.retried).toBe(false);
    expect(u).toMatchObject({
      calls: 1,
      inputTokens: 10_000,
      outputTokens: 4_000,
      costNanoUsd: 60_000_000,
      costUsd: 0.06,
    });
  });

  it("🔴 마지막 서술형이 빠지면 재분석 1회 — 나은 판을 쓴다", async () => {
    const short = fullPaper().slice(0, 21); // 서술형2(10점) 누락, 신고는 22문항
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValueOnce(reply(answer(short, { total_questions: 22 })))
      .mockResolvedValueOnce(reply(answer(fullPaper())));
    const { result, usage: u } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
    });
    expect(call).toHaveBeenCalledTimes(2);
    expect(result.questions).toHaveLength(22);
    expect(result.summary.completeness).toMatchObject({
      status: "ok",
      retried: true,
    });
    // 두 번 부른 값이 모두 센다
    expect(u).toMatchObject({
      calls: 2,
      inputTokens: 20_000,
      costNanoUsd: 120_000_000,
    });
  });

  it("🔴 재분석 뒤에도 남은 누락은 빈 문항으로 드러낸다(조용히 짧은 분석을 만들지 않는다)", async () => {
    const short = fullPaper().slice(0, 21);
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValue(reply(answer(short, { total_questions: 22 })));
    const { result } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
    });
    expect(call).toHaveBeenCalledTimes(2);
    expect(result.questions).toHaveLength(22);
    const tail = result.questions[21]!;
    expect(tail.confidence).toBe(0);
    expect(tail.points).toBe(10);
    expect(tail.difficulty).toBeNull();
    expect(result.summary.completeness).toMatchObject({
      status: "incomplete",
      filledQuestions: 1,
      retried: true,
    });
    // 분포는 빈 문항까지 넣은 문항에서 다시 센다
    expect(result.exam_info.total_questions).toBe(22);
  });

  it("재분석 호출이 실패해도 1차 결과 + 누락 표시로 끝낸다", async () => {
    const short = fullPaper().slice(0, 21);
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValueOnce(reply(answer(short, { total_questions: 22 })))
      .mockRejectedValueOnce(new Error("claude-timeout"));
    const { result } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
    });
    expect(result.questions).toHaveLength(22);
    expect(result.summary.completeness?.retried).toBe(true);
  });

  it("가운데 번호 구멍은 빈 문항으로 채운다(서술형 문자열 번호는 구멍 탐색 밖)", async () => {
    const qs = fullPaper().filter((x) => x.question_number !== 7);
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValue(reply(answer(qs, { total_questions: 22 })));
    const { result } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
    });
    const numbers = result.questions.map((x) => String(x.question_number));
    expect(numbers.slice(0, 8)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
    ]);
    expect(numbers.slice(-2)).toEqual(["서술형1", "서술형2"]);
  });

  it("구조가 아니면(exam_info · questions 없음) 실패로 알린다", async () => {
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValue(reply('{"hello":1}'));
    await expect(
      analyzeExam({ files, prompt: "P", grade: "중1", call }),
    ).rejects.toThrow(/올바른 구조가 아닙니다/);
  });

  it("파일 · 지시문이 없으면 부르지 않는다", async () => {
    const call = vi.fn<ExamVisionCall>();
    await expect(
      analyzeExam({ files: [], prompt: "P", grade: null, call }),
    ).rejects.toThrow();
    await expect(
      analyzeExam({ files, prompt: " ", grade: null, call }),
    ).rejects.toThrow();
    expect(call).not.toHaveBeenCalled();
  });

  it("보정 이음매: 주면 분포를 세기 전에 적용하고, 안 주면 AI 값 그대로", async () => {
    const call = vi
      .fn<ExamVisionCall>()
      .mockResolvedValue(reply(answer(fullPaper())));
    const plain = await analyzeExam({ files, prompt: "P", grade: "중1", call });
    expect(plain.result.questions[0]!.difficulty).toBe("2");
    const calibrate = vi.fn((qs: BasicAnalysisResult["questions"]) =>
      qs.map((x) => ({ ...x, ai_difficulty: x.difficulty, difficulty: "4" })),
    );
    const { result } = await analyzeExam({
      files,
      prompt: "P",
      grade: "중1",
      call,
      calibrate,
    });
    expect(calibrate).toHaveBeenCalledTimes(1);
    expect(result.questions[0]).toMatchObject({
      difficulty: "4",
      ai_difficulty: "2",
    });
    expect(Number(result.summary.difficulty_distribution["4"])).toBe(22);
  });

  it("modelVersion 은 Claude 모델과 프롬프트 판 — 옛 판 검사(`prompt v…`)가 그대로 읽힌다", () => {
    expect(EXAM_ANALYSIS_MODEL_VERSION).toMatch(
      /^claude-sonnet-5-5 \/ prompt v\d+\.\d+\.\d+/,
    );
    expect(EXAM_ANALYSIS_MODEL_VERSION.length).toBeLessThanOrEqual(50);
  });
});

describe("assessCompleteness", () => {
  const base = (
    questions: Partial<BasicAnalysisResult["questions"][number]>[],
    info: Partial<BasicAnalysisResult["exam_info"]>,
  ) =>
    ({
      exam_info: {
        total_questions: questions.length,
        total_points: 100,
        ...info,
      },
      summary: {},
      questions,
    }) as unknown as BasicAnalysisResult;

  it("AI 가 만점 · 문항 수를 신고하지 않으면 판정하지 않는다(unverifiable)", () => {
    expect(assessCompleteness(base([{ points: 50 }], {})).status).toBe(
      "unverifiable",
    );
  });
  it("배점 합이 신고 만점보다 모자라면 incomplete", () => {
    const c = assessCompleteness(
      base([{ points: 40 }, { points: 50 }], {
        declared_total_points: 100,
        declared_total_questions: 2,
      }),
    );
    expect(c).toMatchObject({ status: "incomplete", pointsShortfall: 10 });
  });
});

describe("parseJsonResponse", () => {
  it("코드펜스 · 앞뒤 설명을 걷고 JSON 만 읽는다", () => {
    expect(parseJsonResponse('읽겠습니다.\n```json\n{"a":1}\n```')).toEqual({
      a: 1,
    });
  });
  it("LaTeX 백슬래시가 이스케이프 없이 와도 살린다", () => {
    expect(parseJsonResponse('{"c":"\\sqrt{2}"}')).toEqual({ c: "\\sqrt{2}" });
  });
});
