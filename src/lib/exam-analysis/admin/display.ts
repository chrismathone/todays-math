/**
 * «기출분석 관리» 화면의 표시 글 — mathlab `exam-analysis/admin` · `admin/evolution` 화면의 상수 · 계산.
 * 날짜는 서버 · 브라우저가 같은 글을 내도록 한국 시각으로 센다(원본은 브라우저 시각).
 * 색은 화면이 정한다 — 여기는 «뜻»(tone)만 낸다(05 §2.2 상태색).
 */

import { KST_OFFSET_MS } from "@/lib/kstDate";

export type Tone = "ok" | "info" | "warn" | "err";

/** 원본 constants QUESTION_TYPE_LABELS — 수학 4영역 + 옛 키 호환(레퍼런스 탭) */
export const QUESTION_TYPE_LABELS: Readonly<Record<string, string>> = {
  number: "수와 연산",
  change_relation: "변화와 관계",
  shape_measure: "도형과 측정",
  data_possibility: "자료와 가능성",
  algebra: "변화와 관계",
  function: "변화와 관계",
  geometry: "도형과 측정",
  statistics: "자료와 가능성",
};

export const FEEDBACK_TYPE_LABELS: Readonly<Record<string, string>> = {
  wrong_topic: "단원오류",
  wrong_difficulty: "난이도오류",
  wrong_recognition: "인식오류",
  other: "기타",
};

/**
 * 피드백 상태. 원본 화면은 대기 · 해결 · 무시 셋만 알았는데, «패턴 학습 실행»은 `processed` 를 넣는다
 * (원본 화면에는 영어 그대로 보였다) — 그 하나에 «처리됨»을 붙였다.
 */
export const STATUS_LABELS: Readonly<Record<string, string>> = {
  pending: "대기",
  resolved: "해결",
  dismissed: "무시",
  processed: "처리됨",
};
export const STATUS_TONES: Readonly<Record<string, Tone | undefined>> = {
  pending: "warn",
  resolved: "ok",
};

export const ACTIVITY_LABELS: Readonly<Record<string, string>> = {
  analyze: "분석",
  commentary: "총평",
  article: "글 작성",
  copy: "복사",
};

/** 난이도 보정 탭의 유형 이름(원본 그대로 — 위 4영역 이름과 다른 옛 갈래다) */
export const QTYPE_KO: Readonly<Record<string, string>> = {
  number: "수와 연산",
  algebra: "문자와 식",
  function: "함수",
  geometry: "기하",
  statistics: "확률과 통계",
  unknown: "미분류",
};

/** 품질 지표의 필드 · 피드백 · 패턴 이름 */
export const FIELD_KO: Readonly<Record<string, string>> = {
  difficulty: "난이도",
  points: "배점",
  topic: "단원",
  question_type: "유형",
  ability_domain: "능력",
};
export const PATTERN_KO: Readonly<Record<string, string>> = {
  difficulty_adjust: "난이도 보정",
  topic_review: "단원 재검토",
  type_correction: "유형 교정",
};

/** 난이도 보정 탭 — 전역 편향의 말 */
export function biasLabel(bias: number): { text: string; tone: Tone } {
  if (bias >= 0.5) return { text: "AI가 너무 낮게 평가", tone: "err" };
  if (bias >= 0.15) return { text: "AI가 다소 낮게 평가", tone: "warn" };
  if (bias <= -0.5) return { text: "AI가 너무 높게 평가", tone: "err" };
  if (bias <= -0.15) return { text: "AI가 다소 높게 평가", tone: "warn" };
  return { text: "체감과 거의 일치", tone: "ok" };
}

/** 품질 지표 — 필드 카드의 짧은 말 */
export function biasLabelShort(bias: number): { text: string; tone: Tone } {
  if (Math.abs(bias) >= 0.5)
    return { text: bias > 0 ? "AI 과소평가" : "AI 과대평가", tone: "err" };
  if (Math.abs(bias) >= 0.15)
    return { text: bias > 0 ? "다소 과소" : "다소 과대", tone: "warn" };
  return { text: "근접", tone: "ok" };
}

/** 신뢰도 — 원본 4단(85 · 70 · 50). 숫자가 늘 같이 보인다 */
export function confidenceTone(confidence: number): Tone {
  const pct = Math.round(confidence * 100);
  return pct >= 85 ? "ok" : pct >= 70 ? "info" : pct >= 50 ? "warn" : "err";
}

const pad2 = (n: number) => String(n).padStart(2, "0");
function kst(iso: string) {
  const d = new Date(new Date(iso).getTime() + KST_OFFSET_MS);
  return {
    y: d.getUTCFullYear(),
    m: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    hh: d.getUTCHours(),
    mm: d.getUTCMinutes(),
  };
}

/** 원본 `toLocaleDateString('ko-KR')` — «2026. 12. 7.» */
export function formatDate(iso: string): string {
  const t = kst(iso);
  return `${t.y}. ${t.m}. ${t.d}.`;
}

/** 원본 formatTimestamp — «26.12.07 08:57» */
export function formatTimestamp(iso: string): string {
  const t = kst(iso);
  return `${String(t.y).slice(2)}.${pad2(t.m)}.${pad2(t.d)} ${pad2(t.hh)}:${pad2(t.mm)}`;
}

/** 원본 formatRelative — 기준 시각을 밖에서 받는다 */
export function formatRelative(iso: string | null, now: number): string {
  if (!iso) return "활동 없음";
  const date = new Date(iso);
  const diffMin = Math.floor((now - date.getTime()) / 60000);
  if (diffMin < 1) return "방금";
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}시간 전`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 30) return `${diffD}일 전`;
  return date.toISOString().slice(0, 10);
}
