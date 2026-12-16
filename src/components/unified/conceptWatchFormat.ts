import type {
  TeacherWatchEvidence,
  TeacherWatchLecture,
  TeacherWatchLesson,
  TeacherWatchStudent,
} from "@/contracts/teacherWatchEvidence.contract";
import { kstDateTimeLabel } from "@/lib/kstDate";
import { csvCell } from "@/lib/textbook/archive/mappingCsv";

export const LARGE_UNVERIFIED_MS = 120_000;

export const watchStatusLabel: Record<TeacherWatchStudent["status"], string> = {
  "no-record": "시청 기록 없음",
  "legacy-only": "옛 기록만",
  "previous-complete": "교체 전 완료",
  "previous-only": "이전 판본 기록만",
  partial: "일부 시청",
  late: "기한 뒤 완료",
  "on-time": "기한 내 완료",
  "complete-undetermined": "완료 · 기한 미정",
};

export const deadlineLabels: Record<
  TeacherWatchStudent["deadlineStatus"],
  string
> = {
  before: "기한 전",
  overdue: "기한 지남 · 미완료",
  late: "기한 뒤 완료",
  "on-time": "기한 내 완료",
  undetermined: "기한 미정",
};

export const deadlineBasis = {
  plan: "수업 계획",
  "next-progress": "다음 실제 진도",
};

export const shortDate = (date: string) => date.slice(5).replace("-", "/");

export function shortWatchTime(value: string) {
  const label = kstDateTimeLabel(value);
  return shortDate(label.slice(0, 10)) + label.slice(10, 16);
}

export function watchDuration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}분 ${seconds % 60}초`;
}

export function watchPosition(ms: number, precise = false) {
  const seconds = Math.floor(ms / 1000);
  const point = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const remainder = ms % 1000;
  return precise && remainder
    ? point + "." + String(remainder).padStart(3, "0").replace(/0+$/, "")
    : point;
}

export function watchEvidenceCsv(
  data: TeacherWatchEvidence,
  lesson: TeacherWatchLesson,
  lecture: TeacherWatchLecture,
) {
  const date = (value: string | null | undefined) =>
    value ? kstDateTimeLabel(value) : null;
  const heading = [
    "반",
    "진도 기록일",
    "차시",
    "강의",
    "기한 (KST, 이 시각 전)",
    "기한 근거",
    "현재 판본",
    "영상 길이(ms)",
    "학생",
    "시청 상태",
    "확인 진도율(%)",
    "확인량(ms)",
    "미확인량(ms)",
    "서버 재생(ms)",
    "시작 (KST)",
    "마지막 시청 (KST)",
    "완료 (KST)",
    "기한 판정",
  ];
  const rows = lecture.students.map(
    ({ name, status, deadlineStatus, current }) => [
      data.className,
      lesson.recordedDate,
      lesson.title,
      lecture.title,
      lesson.deadline && `${lesson.deadline.date} 00:00`,
      lesson.deadline && deadlineBasis[lesson.deadline.source],
      lecture.revision?.number,
      lecture.revision?.durationMs,
      name,
      watchStatusLabel[status],
      current?.percent,
      current?.coveredMs,
      current?.unverifiedMs,
      current?.playMs,
      date(current?.startedAt),
      date(current?.lastWatchedAt),
      date(current?.completedAt),
      deadlineLabels[deadlineStatus],
    ],
  );
  return (
    "\uFEFF" +
    [heading, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}
