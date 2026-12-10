/**
 * 학원 날짜(KST, UTC+9) — **이 셈은 여기 한 곳에만 둔다** (learn-screens 보고서 §7-6 · D-128 ⑷ 리드).
 *
 * 🔴 「오늘」은 학원 시간이다 — 서버 시계의 UTC 자정이 아니다(KST 00:00~09:00 에는 UTC 날짜가 아직 어제다).
 * 한국은 서머타임이 없어 +9시간 고정이다(`metrics.ts` 가 SQL 경계에 `+09:00` 을 쓰는 것과 같은 전제).
 *
 * 부르는 곳: 원장님 «오늘의 개념» 판(`concept/adminService`) · 확인테스트(`api/tests/daily-review`) ·
 * 학생 목록(`components/learn/LectureList`) · 날짜 글자(`components/unified/conceptFormat`).
 * 네 곳이 같은 «+9시간»을 각자 적고 있었다 — 한쪽만 고쳐지면 원장님 판과 학생 목록의 «오늘»이 갈린다.
 * 다른 파일이 다시 적으면 `kstDate.test.ts` 가 운다.
 */
export const KST_OFFSET_MS = 9 * 3_600_000;

/** 그 시각의 학원 날짜(YYYY-MM-DD) */
export function kstDateOf(at: Date): string {
  return new Date(at.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 학원 날짜(YYYY-MM-DD)의 00:00 KST — 그 순간의 UTC ISO 시각(기간을 시각 칸에 견줄 때의 경계 · 듣기평가 연습 리포트) */
export function kstMidnight(date: string): string {
  return new Date(
    Date.parse(`${date}T00:00:00Z`) - KST_OFFSET_MS,
  ).toISOString();
}

/** Readable KST clock. The date half is kstDateOf so the offset is not calculated again. */
export function kstDateTimeLabel(at: Date | string): string {
  const date = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(date.getTime())) return "시각 확인 필요";
  const clock = new Date(date.getTime() + KST_OFFSET_MS)
    .toISOString()
    .slice(11, 16);
  return `${kstDateOf(date)} ${clock} KST`;
}

/**
 * 화면의 학원 시각 «2026. 9. 22. 오후 12:00» — `Intl.DateTimeFormat("ko-KR", { 연 · 월 · 일 numeric, 시 · 분 2-digit })`
 * 이 내던 글자를 그대로 손으로 짠다. Intl 에 맡기면 ICU 판마다 글자가 갈린다(Node 24.22 · ICU 79.1 은
 * «2026/9/22 오후 12:00»를 낸다 — 기계마다 시험이 갈렸다). 시는 12시간 두 자리(«오후 01:05» · «오전 12:30»).
 */
export function kstKoreanDateTime(at: Date | string): string {
  const date = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(date.getTime())) return "시각 확인 필요";
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const hour = kst.getUTCHours();
  const two = (value: number) => String(value).padStart(2, "0");
  return `${kst.getUTCFullYear()}. ${kst.getUTCMonth() + 1}. ${kst.getUTCDate()}. ${hour < 12 ? "오전" : "오후"} ${two(hour % 12 || 12)}:${two(kst.getUTCMinutes())}`;
}
