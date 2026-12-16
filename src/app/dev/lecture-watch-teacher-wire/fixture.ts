// 검토 시점을 고정한 가상 반. 판정 결과는 기존 서버 계약을 표현하기 위한 표본이다.
export const CLASS_NAME = "해솔 초5 A반";
export const AS_OF = "2026-12-16 19:00";
export const STUDENTS = [
  "김서윤",
  "박지호",
  "최유나",
  "이도현",
  "한지민",
  "정윤서",
  "조현우",
  "강민재",
  "오하린",
  "신지안",
  "임서준",
  "윤다은",
] as const;
export type Student = (typeof STUDENTS)[number];

type Lesson = {
  id: number;
  title: string;
  day: string;
  weekday: string;
  deadline: string | null;
  basis: "수업 계획" | "다음 실제 진도" | "근거 없음";
  seconds: number;
  revision: number;
};

export const LESSONS: readonly Lesson[] = [
  {
    id: 1,
    title: "평균의 의미",
    day: "12.07",
    weekday: "월",
    deadline: "12.09 00:00",
    basis: "다음 실제 진도",
    seconds: 420,
    revision: 1,
  },
  {
    id: 2,
    title: "평균을 구하는 방법",
    day: "12.09",
    weekday: "수",
    deadline: "12.11 00:00",
    basis: "수업 계획",
    seconds: 502,
    revision: 1,
  },
  {
    id: 3,
    title: "평균을 이용해 문제 풀기",
    day: "12.11",
    weekday: "금",
    deadline: "12.14 00:00",
    basis: "수업 계획",
    seconds: 565,
    revision: 1,
  },
  {
    id: 4,
    title: "가능성을 말로 표현하기",
    day: "12.14",
    weekday: "월",
    deadline: "12.15 00:00",
    basis: "수업 계획",
    seconds: 387,
    revision: 1,
  },
  {
    id: 5,
    title: "가능성을 수로 표현하기",
    day: "12.15",
    weekday: "화",
    deadline: "12.16 00:00",
    basis: "수업 계획",
    seconds: 522,
    revision: 2,
  },
  {
    id: 6,
    title: "가능성을 비교하기",
    day: "12.16",
    weekday: "수",
    deadline: null,
    basis: "근거 없음",
    seconds: 468,
    revision: 1,
  },
];
export type { Lesson };
export const YESTERDAY = LESSONS[4]!;

type Watch = {
  start: string;
  last: string;
  covered: number;
  unverified: number;
  played: number;
  completed: string | null;
};
type LegacyWatch = {
  position: number;
  percent: number;
  displayedComplete: boolean;
  saved: string;
};
export type Evidence = {
  student: Student;
  lesson: Lesson;
  current: Watch | null;
  previous: Watch | null;
  legacy: LegacyWatch | null;
};

// 학생 순서를 고정해 같은 사례가 모든 안에서 같은 값으로 보인다.
const cases = [
  "ccclccpcnncc",
  "pcccunsccclc",
  "clpcucpncncc",
  "ccupcnclpccn",
  "cpulnovccpnc",
  "cpnnuncpcnnn",
];

function sampleWatch(
  lesson: Lesson,
  kind: string,
  studentIndex: number,
): Watch {
  const complete = kind === "c" || kind === "l";
  const covered = Math.round(
    lesson.seconds * (complete ? 0.97 : kind === "u" ? 0.46 : 0.63),
  );
  const played = Math.ceil(covered * (complete ? 0.69 : 0.82));
  const minute = 6 + studentIndex;
  const lateDay = lesson.deadline?.slice(0, 5) ?? lesson.day;
  const startsAtMidnight = kind === "l" && lesson.id === 5;
  const start = startsAtMidnight
    ? lesson.day + " 23:54"
    : (kind === "l" ? lateDay : lesson.day) + " 17:" + ("0" + minute).slice(-2);
  const last = startsAtMidnight
    ? lesson.deadline!
    : (kind === "l" ? lateDay : lesson.day) +
      " 17:" +
      (minute + Math.ceil(played / 60));
  return {
    start,
    last,
    covered,
    played,
    unverified:
      kind === "u" ? Math.round(lesson.seconds * 0.33) : kind === "p" ? 14 : 0,
    completed: complete ? last : null,
  };
}

export function evidenceFor(student: Student, lesson: Lesson): Evidence {
  const index = STUDENTS.indexOf(student);
  const kind = cases[lesson.id - 1]?.[index] ?? "n";
  return {
    student,
    lesson,
    current: "cpul".includes(kind) ? sampleWatch(lesson, kind, index) : null,
    previous:
      kind === "v"
        ? {
            start: "12.15 16:14",
            last: "12.15 16:21",
            covered: 489,
            played: 348,
            unverified: 0,
            completed: "12.15 16:21",
          }
        : null,
    legacy:
      kind === "o" || kind === "s"
        ? {
            position: lesson.seconds - 3,
            percent: 99,
            displayedComplete: true,
            saved: lesson.day + " 18:22",
          }
        : null,
  };
}

export function watchStatus({ current, previous, legacy, lesson }: Evidence) {
  if (current?.completed) {
    if (!lesson.deadline) return "완료 · 기한 미정";
    return current.completed < lesson.deadline
      ? "기한 내 완료"
      : "기한 밖 완료";
  }
  if (previous?.completed) return "교체 후 다시 보기";
  if (legacy) return "옛 기록만";
  if (!current) return "시청 기록 없음";
  if (current.unverified >= 120) return "미확인 많음";
  return "일부 시청";
}

export function deadlineStatus({ lesson, current }: Evidence) {
  if (!lesson.deadline) return "기한 미정";
  if (current?.completed)
    return current.completed < lesson.deadline
      ? "기한 내 완료"
      : "기한 밖 완료";
  const deadlineAt = AS_OF.slice(0, 5) + lesson.deadline.replace(".", "-");
  return deadlineAt <= AS_OF ? "기한 지남 · 미완료" : "기한 전 · 미완료";
}

export function lessonEvidence(lesson: Lesson) {
  return STUDENTS.map((student) => evidenceFor(student, lesson));
}

export function lessonCount(lesson: Lesson) {
  const rows = lessonEvidence(lesson);
  return {
    complete: rows.filter((row) => row.current?.completed).length,
    onTime: rows.filter((row) => watchStatus(row) === "기한 내 완료").length,
    missing: rows.filter((row) => !row.current).length,
    unverified: rows.filter((row) => watchStatus(row) === "미확인 많음").length,
  };
}

export function duration(seconds: number) {
  return Math.floor(seconds / 60) + "분 " + (seconds % 60) + "초";
}

export function percent(covered: number, total: number) {
  return Math.floor((covered / total) * 100) + "%";
}
