/**
 * «오늘의 개념» 화면의 글자 모양 — 날짜 · 영상 길이 · 강의 상태 표지(H3).
 * 계산(게시 판정·n/m)은 여기 없다 — 서버가 낸 값을 **글자로** 바꾸기만 한다.
 */
import type {
  ConceptLectureCounts,
  ConceptUnit,
} from "@/contracts/conceptAdmin.contract";
import type { ConceptLectureStatus } from "@/contracts/conceptLecture.contract";
import { KST_OFFSET_MS } from "@/lib/kstDate";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 날짜만(YYYY-MM-DD, 학원 날짜) — 시간대를 타지 않게 UTC 로 읽는다 */
function dayParts(day: string) {
  const d = new Date(`${day}T00:00:00.000Z`);
  return {
    m: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    w: WEEKDAYS[d.getUTCDay()],
  };
}

/** `2026-09-15` → «9월 15일 (월)» */
export function formatDayWithWeekday(day: string): string {
  const p = dayParts(day);
  return `${p.m}월 ${p.d}일 (${p.w})`;
}

/** 반 표의 날짜 — 월.일 */
export function formatDay(day: string): string {
  const p = dayParts(day);
  return `${p.m}.${String(p.d).padStart(2, "0")}`;
}

/** 시각(ISO) → 학원 날짜(KST) «9월 12일» */
export function formatInstantDay(iso: string, includeYear = false): string {
  const kst = new Date(new Date(iso).getTime() + KST_OFFSET_MS);
  const year = includeYear ? `${kst.getUTCFullYear()}년 ` : "";
  return `${year}${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
}

/** 초 → «2:19» */
export function mmss(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export type LectureStateKey = "pub" | "draft" | "none";

/** H3의 초3~6 녹음 계획. 제작 완료·등록 자료가 있으면 그 기록을 우선한다. */
export function recordingPlanned(u: ConceptUnit) {
  return (
    /^초[3-6]$/.test(u.grade) &&
    !u.production?.produced &&
    !u.lectures.published &&
    !u.lectures.draft &&
    !u.lectures.archived
  );
}
/** 차시의 상태는 게시, 초안, 내림 순서로 대표한다. */
export function unitStateLabel(c: ConceptLectureCounts): {
  key: LectureStateKey;
  label: string;
} {
  if (c.published) return lectureStateLabel("published");
  if (c.draft) return lectureStateLabel("draft");
  if (c.archived) return lectureStateLabel("archived");
  return { key: "none", label: "미등록" };
}

/** 강의 한 편의 상태 알약 */
export function lectureStateLabel(status: ConceptLectureStatus): {
  key: LectureStateKey;
  label: string;
} {
  if (status === "published") return { key: "pub", label: "게시" };
  if (status === "draft") return { key: "draft", label: "초안" };
  return { key: "none", label: "내림" };
}
