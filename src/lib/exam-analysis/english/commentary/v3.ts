/**
 * 영어 총평지(V3) — 수학 총평지와 같은 길(메타 → V3 · 같은 블록 · 같은 템플릿)에 얹는 **영어 판**(원장님 2026-12-09
 * «영어 총평도 수학급으로»). 공용 자리(`commentary-profile.ts`)는 이 파일을 모른다 — 영어 라우트가 이 판을 넘긴다.
 *
 * 영어 판이 하는 것
 * - 지시문: 영어 다섯 능력 · 영어 유형 이름, 문항마다 세부 유형 · 고르는 꼴 · 선지 언어 · 작성 조건 · 확인된 출처만 ·
 *   난이도 근거(교사 판단 / AI 추정)를 싣고, 영어 총평 규칙(출처 · 채점 · 비교 · 등급컷 · 원문 인용)을 앞의 수학 기준보다 우선한다고 적는다.
 * - 거르기(`finalize`): 영어 **주장 규칙**(`validate.ts` 의 `englishClaimErrors` — 근거 없는 출처 · 변형 · 채점 기준 · 성취기준 ·
 *   응답 · 비교 · 예측 · 등급컷 · 학생 단정 · 원문 인용 · 내부 키)을 문장마다 걸어, 걸린 문장을 뺀다. AI 를 다시 부르지 않는다
 *   (호출 수를 수학과 같게 — 메타 한 번 + V3 한 번). 숫자 · 길이 규칙은 걸지 않는다(총평지는 숫자를 글이 말한다).
 * - 지우는 칸: 등급컷 · 단원 정답률(응답 기록이 없으면 지어낸 값) · 주변 · 이전 시험 비교(영어 총평은 비교하지 않는다).
 * - 난이도 표의 행마다 근거(교사 판단 · AI 추정)를 단다.
 * - 표지(`_subject`)에 판 · 입력 서명 · 뺀 문장을 남긴다 — 화면은 이 표지가 있어야 영어 총평지로 읽는다.
 *
 * 클라이언트 안전(순수 함수).
 */
import type { CommentarySubjectProfile } from "../../commentary-profile";
import {
  ENGLISH_ABILITY_DOMAIN_LABELS,
  ENGLISH_ABILITY_KEYS,
} from "../constants";
import {
  CHOICE_FORM_LABELS,
  OPTION_LANGUAGE_LABELS,
} from "../question-evidence";
import type {
  EnglishCommentaryContext,
  EnglishCommentaryContextQuestion,
} from "./schema";
import { buildEnglishClaimIndex, englishClaimErrors } from "./validate";

/** 영어 총평지 판 — 지시문 · 거르기 규칙이 바뀌면 올린다 */
export const ENGLISH_V3_VERSION = "en-v3-1.0.0";
/** 총평지의 저자 줄 · 바닥글 · 서명에 들어가는 이름(수학은 «오늘수학») */
export const ENGLISH_V3_BRAND = "오늘 영어";
/** 저장 표지 칸 */
export const ENGLISH_V3_STAMP_KEY = "_subject";

export interface EnglishV3Removal {
  path: string;
  /** 걸린 규칙(첫 하나) — 서버 기록 · 시험용 */
  reason: string;
}

export interface EnglishV3Stamp {
  subject: "ENGLISH";
  version: string;
  /** 만들 때의 입력 서명 — 화면이 지금 서명과 견줘 «이전 근거» 알림을 띄운다 */
  inputSignature: string;
  /** 규칙에 걸려 뺀 문장 수 */
  removed: number;
  removedPaths: EnglishV3Removal[];
}

/** 이 시험에서 영어 총평지가 만들지 않는 칸 */
const DROPPED_FIELDS = [
  "grade_cuts",
  "topic_performance",
  "nearby_comparison",
  "v4_previous_comparison",
] as const;

/** 거르지 않는 칸 — 번호 · 난이도 단계 · 종류 표지, 그리고 기록에서 온 단원 이름(수 · 참거짓은 거르지 않아도 그대로 지난다) */
const SKIP_KEYS = new Set([
  "question_number",
  "kind",
  "difficulty",
  "difficulty_basis",
  "topic",
  "big_number",
  "big_number_unit",
  "_meta",
  ENGLISH_V3_STAMP_KEY,
]);

/** 총평지의 고정 표지로 쓰는 영어 낱말 — 인용으로 세지 않는다 */
const LATIN_ALLOW: ReadonlySet<string> = new Set([
  "lv",
  "level",
  "data",
  "conclusion",
  "qa",
]);

/** AI 가 남긴 영어 능력 키 — 한글 이름으로 바꾼다(수학 지시문의 enum 차단표에는 영어 다섯이 없다) */
const ABILITY_TOKENS: Array<[RegExp, string]> = [
  [/\bMAIN_IDEA\b/g, ENGLISH_ABILITY_DOMAIN_LABELS.main_idea!],
  [/\bINFERENCE\b/g, ENGLISH_ABILITY_DOMAIN_LABELS.inference!],
  [/\bPRODUCTION\b/g, ENGLISH_ABILITY_DOMAIN_LABELS.production!],
  [/\bDETAIL\b/g, ENGLISH_ABILITY_DOMAIN_LABELS.detail!],
  [/\bFORM\b/g, ENGLISH_ABILITY_DOMAIN_LABELS.form!],
];

function koreanAbilities(text: string): string {
  return ABILITY_TOKENS.reduce((t, [re, label]) => t.replace(re, label), text);
}

const basisLabel = (q: EnglishCommentaryContextQuestion) =>
  q.difficulty === null || q.difficultyBasis === "unknown"
    ? "난이도 미확인"
    : q.difficultyBasis === "teacher"
      ? "교사 판단"
      : "AI 추정";

function difficultyText(q: EnglishCommentaryContextQuestion): string {
  if (q.difficulty === null) return "미판독";
  return `${q.difficulty}단계(${q.difficultyBasis === "teacher" ? "교사 판단" : "AI 추정"})`;
}

/** 문항 하나 → 지시문의 기록. 없는 값은 키를 빼서 모델이 채우려 들지 않게 한다 */
function v3QuestionRecord(
  q: EnglishCommentaryContextQuestion,
): Record<string, unknown> {
  const e = q.evidence;
  const rec: Record<string, unknown> = {
    번호: q.ref,
    형식: q.formatLabel,
    유형: q.typeLabel,
    능력: q.abilityLabel,
    배점: q.points ?? "미확인",
    난도: difficultyText(q),
  };
  if (q.topic) rec["단원 기록"] = q.topic;
  if (q.subtypeLabel) rec["세부 유형"] = q.subtypeLabel;
  if (q.thinkingLabel) rec["요구 사고"] = q.thinkingLabel;
  if (e.skills.length) rec["확인하는 기술"] = e.skills;
  if (e.distractors) rec["기록된 함정"] = e.distractors;
  if (e.writing_conditions.length) rec["작성 조건"] = e.writing_conditions;
  if (e.subquestions.length) rec["소문항"] = e.subquestions.map((p) => p.label);
  if (e.scoring_source)
    rec["채점 근거"] = { 기준: e.scoring_criteria, 출처: e.scoring_source };
  rec["출처"] =
    q.sourceStatus === "confirmed"
      ? `${q.sourceLabel} (출처 확인됨: ${q.verificationLabel})`
      : "미확인";
  if (q.difficultyReason) rec["난도 까닭"] = q.difficultyReason;
  if (q.transformationLabel)
    rec["원문 대조 근거"] =
      `${q.transformationLabel} — ${e.transformation_evidence}`;
  if (e.achievement_standards.length) rec["성취기준"] = e.achievement_standards;
  if (e.passage_id) rec["같은 지문 묶음"] = e.passage_id;
  if (e.next_practice) rec["기록된 연습 제안"] = e.next_practice;
  if (e.observation)
    rec["응답 기록"] = `있음 (${e.observation.group}, ${e.observation.source})`;
  if (q.aiComment) rec["문항 소견"] = q.aiComment;
  // '문항에 나온' 표현임을 키 이름에 박아 답안 필수 제시어로 오해하지 않게 한다
  if (q.keyVocab.length)
    rec["문항에 나온 핵심 어휘"] = q.keyVocab.map((v) =>
      v.meaning ? `${v.word}(${v.meaning})` : v.word,
    );
  if (q.keyStructures.length)
    rec["문항에 나온 핵심 구문"] = q.keyStructures.map((s) =>
      s.meaning ? `${s.pattern}(${s.meaning})` : s.pattern,
    );
  const choice = e.choice_form;
  const language = e.option_language;
  if (choice) rec["고르는 꼴"] = CHOICE_FORM_LABELS[choice];
  if (language) rec["선지 언어"] = OPTION_LANGUAGE_LABELS[language];
  rec["난이도 근거"] = basisLabel(q);
  return rec;
}

const ABILITY_NAMES = ENGLISH_ABILITY_KEYS.map(
  (k) => ENGLISH_ABILITY_DOMAIN_LABELS[k],
).join(" · ");

/** 메타 · V3 사용자 지시문 끝에 붙는 영어 근거와 규칙 */
export function buildEnglishV3PromptBlock(
  ctx: EnglishCommentaryContext,
): string {
  const { flags, exam, difficulty, evidence } = ctx;
  const rules = [
    `능력 이름은 영어 다섯 축(${ABILITY_NAMES})만 쓴다. 수학 능력 이름(계산력 · 문제해결력 등)을 쓰지 않는다.`,
    `유형 이름은 어법 · 어휘 · 독해 · 서술·영작 · 의사소통${flags.hasListening ? " · 듣기" : ""}만 쓴다. «단원»은 위 «단원 기록»(레슨 · 범위)의 이름 그대로 쓴다.`,
    "출처(교과서 · 부교재 · 프린트 · 모의고사 지문 · 외부 지문)는 문항 기록의 «출처»가 «출처 확인됨»인 문항에서만, 기록된 종류 그대로 말한다. «미확인» 문항의 출처는 말하거나 추측하지 않는다. AI 가 추정한 출처는 말하지 않는다.",
    "«변형 · 재구성 · 그대로 출제 · 원문»은 «원문 대조 근거»가 있는 문항에서만 쓴다.",
    "부분 점수 · 감점 · 채점 기준은 «채점 근거»가 있는 문항에서만 쓴다. 시험지에 없는 채점 기준을 지어내지 않는다. 성취기준도 기록에 있을 때만.",
    "난이도를 말할 때는 그 문항의 «난이도 근거»(교사 판단 · AI 추정)를 함께 쓴다(예: «AI 추정 4단계»). 교사 판단이 아닌 난이도를 확정된 사실처럼 쓰지 않는다.",
    evidence.observed > 0
      ? "정답률 · 오답 경향은 «응답 기록»이 있는 문항에서만 쓴다."
      : "학생 응답 기록이 없다 — 정답률 · 오답률 · 많이 틀린 문항 · 등급컷을 쓰지 않는다. grade_cuts · topic_performance 는 빈 배열.",
    "작년 · 이전 시험 · 다른 학교 · 전국과 비교하지 않는다. v4_previous_comparison · nearby_comparison 은 null. 다음 시험 출제 예측 · 적중 표현도 쓰지 않는다.",
    "«킬러» · «변별»을 쓰지 않는다 — «요구가 높은 문항»으로 쓴다. 등급컷 · 예상 등급을 쓰지 않는다.",
    "너는 시험지 원문을 보지 못했다. 영어 문장 · 구절을 인용하거나 지어내지 않는다. 영어 낱말은 문항 기록(핵심 어휘 · 구문 · 기술)에 있는 것만 한 번에 세 낱말 이하로 쓴다.",
    "함정 · 작성 조건 · 문법 항목 · 쓰기 목적은 기록에 적힌 것만 쓴다. 핵심 어휘를 답안 필수 낱말로 바꿔 말하지 않는다.",
    flags.hasListening
      ? "듣기 문항이 있다."
      : "이 시험에는 듣기 문항이 없다 — 듣기를 말하지 않는다.",
    flags.hasWrittenResponse
      ? "서술 · 단답형 문항이 있다."
      : "이 시험에는 서술 · 단답형 문항이 없다 — 서술형 · 영작을 말하지 않는다.",
    ...(exam.isMock
      ? [
          "학력평가 · 모의고사다 — 내신 · 교과서 본문 암기 · 학교 채점 표현을 쓰지 않는다.",
        ]
      : []),
    "학생이 «틀렸다 · 부족하다 · 어려워한다»고 단정하지 않는다. 학원 홍보 문구(저희 학원 · 완벽 대비 · 보장 · 성적 향상)를 쓰지 않는다.",
    "수식 기호($) · LaTeX · HTML 을 쓰지 않는다. 강조는 **굵게** 만.",
    `pull_quote.cite 는 «${ENGLISH_V3_BRAND} AI 분석».`,
  ];
  const levels = difficulty.counts
    .map((n, i) => `${i + 1}단계 ${n}`)
    .join(" · ");
  return `## 영어 시험지 근거 (🔴 이 절은 앞의 수학 기준보다 우선한다)
- 시험: ${[exam.schoolName, exam.grade, exam.year ? `${exam.year}년` : null, exam.semester ? `${exam.semester}학기` : null, exam.categoryKo].filter(Boolean).join(" ") || "(시험 정보 미상)"}${exam.isMock ? " — 학력평가·모의고사" : " — 학교 시험"}
- 출제 범위 기록: ${exam.scopeTopics.length ? exam.scopeTopics.join(" / ") : "없음"}
- 난이도 분포: ${levels} · 미판독 ${difficulty.unknown} (근거: 교사 판단 ${difficulty.teacher} · AI 추정 ${difficulty.ai})
- 출처가 확인된 문항: ${evidence.verifiedSources}문항(그 밖은 미확인 — 출처를 말하지 않는다)

### 영어 총평 규칙
${rules.map((r, i) => `${i + 1}. ${r}`).join("\n")}

### 문항 기록 (영어 근거)
${JSON.stringify(ctx.questions.map(v3QuestionRecord), null, 1)}`;
}

/** V3 시스템 지시문 끝에 붙는 영어 규칙(짧게 — 자세한 근거는 사용자 지시문에) */
export const ENGLISH_V3_SYSTEM_BLOCK = `## 🔴 영어 시험지 — 위 규칙보다 우선한다
- 이 시험은 영어다. 위 예시의 수학 단원 · 능력 이름 · «킬러» · «변별» · 등급컷 · 작년/인근 비교를 쓰지 않는다.
- 사용자 지시문의 «영어 총평 규칙»을 모두 지킨다. 규칙에 걸리는 문장은 지면에서 빠진다.
- 능력 축(세부 정보 파악 등)과 유형(독해 · 어법 등)을 «단원»이라 부르지 않는다 — «영역» 또는 «유형»이라 쓴다. «단원»은 레슨 · 범위 이름에만 쓴다.
- «이 시험만의 발견»은 영어 근거(세부 유형 · 고르는 꼴 · 선지 언어 · 작성 조건 · 범위)에서 찾는다.`;

export const ENGLISH_V3_ENUM_RULE = `**영문 enum 금지** — 능력영역은 "${ENGLISH_ABILITY_KEYS.map((k) => ENGLISH_ABILITY_DOMAIN_LABELS[k]).join("/")}", 유형은 "어법/어휘/독해/듣기/서술·영작/의사소통". GRAMMAR, READING, MAIN_IDEA, INFERENCE 같은 영문 토큰 한 글자도 출력 금지(지문의 영어 낱말을 인용하는 것과는 다르다 — 그것도 기록에 있는 세 낱말 이하만).`;

/** 문장 나누기 — 줄은 그대로 두고, 줄 안에서 마침표 · 물음표 · 느낌표 뒤로 */
function sentencesOfLine(line: string): string[] {
  return line
    .split(/(?<=[.?!。])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * 만든 총평을 영어 규칙으로 거른다 — 걸린 문장을 빼고, 영어가 만들지 않는 칸을 지우고, 표지를 단다.
 * 문장이 다 빠진 칸은 빈 글자가 된다(블록이 그 칸을 «없음»으로 보고 숨긴다).
 */
export function finalizeEnglishV3(
  ctx: EnglishCommentaryContext,
  inputSignature: string,
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const index = buildEnglishClaimIndex(ctx);
  const byRef = new Map(ctx.questions.map((q) => [q.ref, q]));
  const looseRef = new Map(
    ctx.questions.map((q) => [
      q.ref.replace(/\s+/g, "").replace(/번$/, ""),
      q.ref,
    ]),
  );
  // 기록에서 온 범위 · 단원 이름은 인용이 아니다 — 검사 전에 지운다(긴 것부터)
  const recordedNames = [
    ...new Set(
      [...ctx.exam.scopeTopics, ...ctx.questions.map((q) => q.topic ?? "")]
        .flatMap((t) => [t, ...t.split(">")])
        .map((t) => t.trim())
        .filter((t) => t.length >= 2),
    ),
  ].sort((a, b) => b.length - a.length);
  const namesRe = recordedNames.length
    ? new RegExp(recordedNames.map(escapeRe).join("|"), "g")
    : null;

  const removed: EnglishV3Removal[] = [];
  let removedCount = 0;

  const refOf = (qn: unknown): string[] | null => {
    if (qn === null || qn === undefined || qn === "") return null;
    const s = String(qn).trim();
    if (byRef.has(s)) return [s];
    const loose = looseRef.get(s.replace(/\s+/g, "").replace(/번$/, ""));
    return loose ? [loose] : null;
  };

  const cleanString = (
    text: string,
    path: string,
    refs: string[] | null,
  ): string => {
    const lines = koreanAbilities(text).split("\n");
    return lines
      .map((line) =>
        sentencesOfLine(line)
          .filter((sentence) => {
            const probe = sentence
              .replace(/\*\*/g, "")
              .replace(namesRe ?? /$^/, " ")
              .replace(/\s+/g, " ")
              .trim();
            if (!probe) return true;
            const errors = englishClaimErrors(
              index,
              { path, text: probe, refs },
              { latinAllow: LATIN_ALLOW },
            );
            if (!errors.length) return true;
            removedCount += 1;
            if (removed.length < 40) removed.push({ path, reason: errors[0]! });
            return false;
          })
          .join(" "),
      )
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  };

  const walk = (
    value: unknown,
    path: string,
    refs: string[] | null,
  ): unknown => {
    if (typeof value === "string") return cleanString(value, path, refs);
    if (Array.isArray(value)) {
      const out = value.map((v, i) => walk(v, `${path}[${i}]`, refs));
      // 문단 배열에서 다 빠진 문단은 지운다(객체 배열은 그대로)
      return value.every((v) => typeof v === "string")
        ? out.filter((v) => typeof v === "string" && v.length > 0)
        : out;
    }
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      const own = "question_number" in obj ? refOf(obj.question_number) : null;
      const scope = own ?? refs;
      const out: Record<string, unknown> = {};
      for (const [key, v] of Object.entries(obj)) {
        out[key] = SKIP_KEYS.has(key)
          ? v
          : walk(v, path ? `${path}.${key}` : key, scope);
      }
      return out;
    }
    return value;
  };

  const base: Record<string, unknown> = { ...raw };
  for (const key of DROPPED_FIELDS) delete base[key];
  const cleaned = walk(base, "", null) as Record<string, unknown>;

  // 난이도 표 — 행마다 근거(교사 판단 · AI 추정)
  if (Array.isArray(cleaned.v4_difficulty_rows)) {
    cleaned.v4_difficulty_rows = cleaned.v4_difficulty_rows.map((row) => {
      if (!row || typeof row !== "object") return row;
      const r = row as Record<string, unknown>;
      const ref = refOf(r.question_number)?.[0];
      const q = ref ? byRef.get(ref) : undefined;
      return q ? { ...r, difficulty_basis: basisLabel(q) } : r;
    });
  }
  // 아무 것도 안 남은 묶음 칸은 지운다(블록이 빈 상자를 그리지 않게)
  const dropEmpty = <T>(key: string, keep: (item: T) => boolean): void => {
    const v = cleaned[key];
    if (Array.isArray(v)) {
      const kept = (v as T[]).filter(keep);
      if (kept.length) cleaned[key] = kept;
      else delete cleaned[key];
    }
  };
  type Rec = Record<string, unknown>;
  const has = (v: unknown) =>
    typeof v === "string"
      ? v.length > 0
      : Array.isArray(v)
        ? v.length > 0
        : !!v;
  dropEmpty<Rec>("blog_qa", (qa) => has(qa.question) && has(qa.answer));
  dropEmpty<Rec>("v4_key_questions", (k) => has(k.body));
  dropEmpty<Rec>("v4_main_analysis", (m) => has(m.body));
  dropEmpty<Rec>("v4_final_strategy", (s) => has(s.action));
  dropEmpty<Rec>("notable_questions", (n) => has(n.comment));
  dropEmpty<Rec>("teaching_recommendations", (t) => has(t.reason));
  for (const key of ["feature_callout", "conclusion", "pull_quote"] as const) {
    const v = cleaned[key] as Rec | undefined;
    if (!v) continue;
    const main =
      key === "feature_callout"
        ? v.title
        : key === "conclusion"
          ? v.body
          : v.text;
    if (!has(main)) delete cleaned[key];
  }

  const stamp: EnglishV3Stamp = {
    subject: "ENGLISH",
    version: ENGLISH_V3_VERSION,
    inputSignature,
    removed: removedCount,
    removedPaths: removed,
  };
  if (removedCount)
    console.warn(
      `[en-v3] 영어 규칙에 걸린 문장 ${removedCount}개를 뺐다:`,
      removed.slice(0, 10),
    );
  return { ...cleaned, [ENGLISH_V3_STAMP_KEY]: stamp };
}

/** 영어 라우트가 넘기는 판 */
export function buildEnglishV3Profile(
  ctx: EnglishCommentaryContext,
  inputSignature: string,
): CommentarySubjectProfile {
  return {
    subject: "ENGLISH",
    promptBlock: buildEnglishV3PromptBlock(ctx),
    systemBlock: ENGLISH_V3_SYSTEM_BLOCK,
    enumRule: ENGLISH_V3_ENUM_RULE,
    finalize: (result) => finalizeEnglishV3(ctx, inputSignature, result),
  };
}

/** 저장된 행이 영어 총평지(V3)인가 — 표지가 있고 총평 본문이 있을 때만. 수학 꼴 · 손상된 행은 null */
export function readEnglishV3Commentary(
  result: unknown,
): Record<string, unknown> | null {
  if (!result || typeof result !== "object" || Array.isArray(result))
    return null;
  const r = result as Record<string, unknown>;
  const stamp = r[ENGLISH_V3_STAMP_KEY] as Partial<EnglishV3Stamp> | undefined;
  if (!stamp || typeof stamp !== "object" || stamp.subject !== "ENGLISH")
    return null;
  return typeof r.overall_comment === "string" && r.overall_comment.trim()
    ? r
    : null;
}

/** 영어 총평지의 입력 서명(없으면 null) */
export function englishV3Signature(result: unknown): string | null {
  const r = readEnglishV3Commentary(result);
  const stamp = r?.[ENGLISH_V3_STAMP_KEY] as
    Partial<EnglishV3Stamp> | undefined;
  return typeof stamp?.inputSignature === "string"
    ? stamp.inputSignature
    : null;
}
