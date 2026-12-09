/**
 * 영어 시험지에서 학습용 단어·구문만 뽑는다(mathlab `english-study-extract.ts` 그대로 옮김, 2026-12-08 · 3단계).
 * 문항 번호·독해 유형명은 넣지 않는다.
 *
 * 원본과 다른 것:
 *   - Gemini `callExamVision` 대신 **기출분석 공용 Claude 전송**(Sonnet 5.5 · effort low)을 부른다. 부르는 쪽이 넘긴다
 *     (`call`) — 시험은 가짜를 꽂는다(유료 API 호출 금지). 파일은 저장소에서 읽은 base64 를 받는다(로컬 `fs` 읽기 없음).
 *   - 응답 칸 둘을 더했다: `questions`(그 표현이 나온 문항 번호) · `original`(시험지 안에서 바꿔 쓴 원래 표현).
 *     번호는 분석에 있는 번호만 남긴다(`parseEnglishStudyResult` 의 `known`).
 *   - 든 토큰은 실패한 호출까지 `calls` 로 돌려준다 — 라우트가 분석 행 `summary.usage` 에 더한다.
 */
import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";

import type { ExamClaudeFile } from "../../claudeTransport";
import type { ExamCallUsage } from "../../commentary-usage";
import { parseJsonResponse } from "../../engine";
import {
  EXAM_ANALYSIS_EFFORT,
  THINKING_HEADROOM_TOKENS,
} from "../../shared/commentary-llm";
import { simplifyExamKorean } from "../../simple-korean";
import type { AnalyzedQuestion } from "../../types";
import { ENGLISH_QUESTION_TYPE_LABELS } from "../constants";
import {
  parseEnglishStudyResult,
  stampEnglishStudyPack,
  type EnglishStudyExtracted,
} from "./pack";

/** 본문 상한(단어 40 · 구문 25 개의 JSON) — 생각 여유는 따로 더한다 */
export const ENGLISH_STUDY_MAX_TOKENS = 8_000;
/** 호출 하나의 시간 제한 — 라우트 `maxDuration`(300초) 안 */
export const ENGLISH_STUDY_TIMEOUT_MS = 150_000;

/** 공용 Claude 전송(`callClaude`)과 같은 모양의 좁은 문 — 라우트가 꽂는다 */
export type EnglishStudyCall = (request: {
  prompt: string;
  files: readonly ExamClaudeFile[];
  model: string;
  maxTokens: number;
  effort: typeof EXAM_ANALYSIS_EFFORT;
  timeoutMs: number;
}) => Promise<{
  text: string;
  usage: ExamCallUsage["usage"];
  costNanoUsd: number | null;
}>;

/** 사용자에게 그대로 보여도 되는 실패 문구 */
export const ENGLISH_STUDY_NOT_FOUND = "시험지에서 단어·구문을 찾지 못했습니다";

function questionHint(questions: AnalyzedQuestion[]): string {
  const lines = questions.slice(0, 40).map((q) => {
    const type =
      ENGLISH_QUESTION_TYPE_LABELS[q.question_type || ""] ||
      q.question_type ||
      "";
    const topic = (q.topic || "").split(" > ").pop() || "";
    const comment = simplifyExamKorean(q.ai_comment || "").slice(0, 40);
    return `${q.question_number} ${type} 난이도${q.difficulty} ${topic} ${comment}`.trim();
  });
  return lines.join("\n").slice(0, 2800);
}

/** 지시문 — mathlab 원문에 «문항 번호 · 바꿔 쓴 원래 표현» 두 칸만 더했다 */
export function buildEnglishStudyPrompt(
  questions: AnalyzedQuestion[],
  grade?: string | null,
): string {
  const gradeLabel = (grade || "").trim() || "중고등";
  const hint = questionHint(questions);
  return `당신은 한국 ${gradeLabel} 영어 내신 시험지에서 학생이 외워야 할 단어와 구문만 고르는 선생님입니다.

시험지 이미지를 보고, 지문·선지·빈칸·영작에 **실제로 적혀 있는** 영어만 뽑으세요.

출력은 JSON 객체 하나만. 설명 문장, 코드펜스 금지.

형식:
{"vocab":[{"word":"nevertheless","meaning":"그럼에도","count":2,"trap":false,"questions":["3","5"],"original":null}],"structures":[{"pattern":"too ~ to","meaning":"너무 ~해서 못 함","count":1,"trap":true,"questions":["12"],"original":null}]}

단어(vocab):
- word는 시험지에 인쇄된 영어 단어 또는 숙어
- a, the, is, and 같은 기초 단어는 빼기
- 중고등 내신에서 외울 가치가 있는 것만. 최대 40개
- meaning은 쉬운 한국어, 10자 안
- count는 시험지에서 보인 횟수. 한 번이면 1
- 혼동하기 쉽거나 고난도 문항에 쓰였으면 trap true

구문(structures):
- pattern은 영어 형태가 있는 문법 구문만. 예: too ~ to, If I were, have + p.p., who/which/that, so ~ that, not only ~ but also
- 한국어 독해 유형명은 구문이 아님. 절대 넣지 말 것: 빈칸 추론, 글의 구조, 주제·요지, 세부 정보 파악, 함축적 의미, 필자 의도, 시제, 조동사
- 문항 번호를 구문으로 넣지 말 것
- pattern/word 에 한글이 영어보다 많으면 안 됨
- meaning은 쉬운 한국어, 12자 안
- 최대 25개

문항 번호(questions) — 단어·구문 모두:
- 그 표현이 실제로 나온 문항의 번호. 시험지에 인쇄된 번호 그대로(예: "3", "서술형1")
- 모르면 빈 배열. 아래 힌트에 없는 번호를 만들지 말 것

바꿔 쓴 말(original) — 단어·구문 모두:
- 이 표현이 시험지 안에서 다른 표현을 바꿔 쓴 것일 때만(예: 지문의 "decline" 을 선지에서 "decrease" 로), 원래 표현(지문 쪽)을 적는다
- 두 표현이 **둘 다 시험지에 보일 때만**. 아니면 null. 짐작으로 채우지 말 것

금지:
- 시험지에 없는 단어 만들기
- 문항 번호
- 영문 enum
- 어려운 한자어(호혜적, 함축, 환언)

문항 힌트(유형·난이도, 참고만. 단어는 반드시 시험지에서):
${hint}`;
}

export async function extractEnglishStudyFromExam(opts: {
  files: readonly ExamClaudeFile[];
  questions: AnalyzedQuestion[];
  grade?: string | null;
  call: EnglishStudyCall;
  /** 든 토큰을 모으는 곳(실패한 호출은 전송 오류가 싣고 온 것을 라우트가 더한다) */
  calls: ExamCallUsage[];
}): Promise<EnglishStudyExtracted> {
  const out = await opts.call({
    prompt: buildEnglishStudyPrompt(opts.questions, opts.grade),
    files: opts.files,
    model: CLAUDE_DEFAULT_MODEL,
    maxTokens: ENGLISH_STUDY_MAX_TOKENS + THINKING_HEADROOM_TOKENS,
    effort: EXAM_ANALYSIS_EFFORT,
    timeoutMs: ENGLISH_STUDY_TIMEOUT_MS,
  });
  opts.calls.push({ usage: out.usage, costNanoUsd: out.costNanoUsd });

  let truncated = false;
  let raw: unknown = null;
  try {
    // 응답이 잘려 자동 복구된 경우를 붙잡는다 — 앞쪽 몇 건만 남은 결과를 완결본으로 캐시에 굳히지 않는다.
    raw = parseJsonResponse<unknown>(out.text, (kind) => {
      if (kind === "truncated") truncated = true;
    });
  } catch {
    raw = null;
  }
  const known = new Set(opts.questions.map((q) => String(q.question_number)));
  // AI가 센 count 는 **시험지 본문 등장 횟수** → source: 'exam'
  const parsed = stampEnglishStudyPack(
    parseEnglishStudyResult(raw, "exam", known),
    "exam",
  );
  if (!parsed) {
    // 파싱 0건은 원인이 갈린다 — 서버 로그로만 구분한다(문구는 그대로)
    const rec = (raw && typeof raw === "object" ? raw : {}) as Record<
      string,
      unknown
    >;
    console.warn(
      `[영어 학습대책] 추출 0건 — 응답 vocab=${Array.isArray(rec.vocab) ? rec.vocab.length : -1} structures=${Array.isArray(rec.structures) ? rec.structures.length : -1}`,
    );
    throw new Error(ENGLISH_STUDY_NOT_FOUND);
  }
  if (truncated)
    console.warn(
      `[영어 학습대책] 응답이 잘려 자동 복구됨 — 단어 ${parsed.vocab.length} / 구문 ${parsed.structures.length}건만 확보. 캐시하지 않는다.`,
    );
  return truncated ? { ...parsed, truncated: true } : parsed;
}
