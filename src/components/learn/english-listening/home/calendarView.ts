/**
 * 학생 영어듣기 홈의 달력 — 칸 짓기 · 낱말(원장님 2026-12-23 «학생에게 캘린더가 있어서 숙제가 출제된 날짜를 확인할 수 있게»).
 * 화면은 이 함수들만 부른다(시험이 같은 함수를 본다).
 */
import type {
  PracticeCalendarDay,
  PracticeCalendarEntry,
  PracticeCalendarState,
} from "@/contracts/listeningPracticeHttp.contract";
import type { ListeningPracticeSetKind } from "@/contracts/listeningPractice.contract";
import type { HomeworkPortion } from "../practice/homework";
import { KIND_LONG, roundTitle } from "../practice/labels";

/** 달력에 싣는 과제 한 줄 — 듣기 몫도 지문 과제도 이 꼴이다 */
export interface CalendarItem {
  key: string;
  kind: "listening" | "reading";
  state: PracticeCalendarState;
  /** 칸 안의 한 줄 — 무엇을 · 얼마나 */
  chip: string;
  /** 넓은 칸의 한 줄 — 과목 표지 뒤에 서므로 «듣기 · 지문»을 다시 말하지 않는다 */
  label: string;
  /** 날을 누르면 아래에 펴는 이름과 한 줄 */
  title: string;
  line: string;
  /** 지금 할 수 있을 때만 */
  link: { href: string; action: string } | null;
  /** 상태 낱말 대신 적는 말 — 마감이 남은 지문의 «31일까지» */
  word?: string;
  /** 마감 전이라 오늘 칸에 따라다니는 것 — 오늘 몫이 아니므로 «다 한 날» 셈에 넣지 않는다 */
  rolls?: boolean;
}
export interface CalendarDayView {
  date: string;
  homeworks: CalendarItem[];
}

/** 일요일부터 — 학교 달력과 같다 */
export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

const parse = (date: string) => {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
};
const format = (at: Date) => at.toISOString().slice(0, 10);

export const weekdayOf = (date: string) => WEEKDAYS[parse(date).getUTCDay()]!;
/** «12월 23일 (수)» */
export const dayLabel = (date: string) => {
  const at = parse(date);
  return `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일 (${weekdayOf(date)})`;
};
/** «2026년 12월» */
export const monthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return `${y}년 ${m}월`;
};
export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return format(new Date(Date.UTC(y, m - 1 + by, 1))).slice(0, 7);
};
export const addDays = (date: string, by: number) => {
  const at = parse(date);
  at.setUTCDate(at.getUTCDate() + by);
  return format(at);
};

/** 달력 칸 — 그 달의 날은 날짜, 앞뒤 빈 칸은 null. 주는 늘 일곱 칸 */
export function monthCells(month: string): (string | null)[][] {
  const first = parse(`${month}-01`);
  const days = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const cells: (string | null)[] = Array.from(
    { length: first.getUTCDay() },
    () => null,
  );
  for (let d = 1; d <= days; d++)
    cells.push(`${month}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * 상태 낱말 — 아직 끝나지 않은 날(오늘 · 마감이 남은 지문 과제)의 `partial` 은 «하는 중». 화면 말은 «과제»(원장님 2026-12-22).
 */
export function stateWord(
  state: PracticeCalendarState,
  date: string,
  today: string,
): string {
  if (state === "partial" && date >= today) return "하는 중";
  return {
    upcoming: "예정",
    open: "오늘",
    partial: "덜 함",
    missed: "안 함",
    late: "늦게 함",
    done: "완료",
  }[state];
}

export const itemWord = (item: CalendarItem, date: string, today: string) =>
  item.word ?? stateWord(item.state, date, today);

/** 칸의 대표 상태 — 한 날에 과제가 둘이면 손이 더 가야 하는 쪽 */
const WEIGHT: Record<PracticeCalendarState, number> = {
  missed: 5,
  partial: 4,
  open: 3,
  late: 2,
  done: 1,
  upcoming: 0,
};
interface StatedDay {
  date: string;
  homeworks: readonly { state: PracticeCalendarState; rolls?: boolean }[];
}
export const dayState = (day: StatedDay): PracticeCalendarState =>
  day.homeworks.reduce<PracticeCalendarState>(
    (worst, h) => (WEIGHT[h.state] > WEIGHT[worst] ? h.state : worst),
    day.homeworks[0]?.state ?? "upcoming",
  );

/** «2026 봄 · 변형 중» · 만든 자료는 그 이름 · 자료가 여럿이면 «… 외 1» */
export function entryTitle(entry: PracticeCalendarEntry): string {
  const name = [
    entry.title,
    entry.year && entry.round ? roundTitle(entry.year, entry.round) : null,
    entry.kind ? KIND_LONG[entry.kind as ListeningPracticeSetKind] : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return `${name || "듣기평가 과제"}${entry.moreSets ? ` 외 ${entry.moreSets}` : ""}`;
}

/**
 * 달력 칸의 한 줄(원장님 2026-12-23 «달력에도 어떤 학습이 예정 · 진행했는지 간단하게») — 자료 종류 + 양.
 * 예정 «변형 중 10문항» · 한 것 «변형 중 7/10» · 실전으로 낸 것은 점수 «기출 85점». 자세한 것은 날을 누르면 아래에.
 */
export function entryChip(entry: PracticeCalendarEntry): string {
  const kind = entry.kind
    ? KIND_LONG[entry.kind as ListeningPracticeSetKind]
    : entry.mode === "exam"
      ? "실전"
      : "듣기";
  return `${kind} ${entryAmount(entry)}`;
}
/** 넓은 칸 — 종류가 없는 자료(선생님이 만든 것)는 그 이름으로 */
export const entryLabel = (entry: PracticeCalendarEntry): string =>
  entry.kind ? entryChip(entry) : `${entryTitle(entry)} ${entryAmount(entry)}`;

function entryAmount(entry: PracticeCalendarEntry): string {
  if (entry.score !== null) return `${entry.score}점`;
  if (entry.state === "upcoming") return `${entry.planned}문항`;
  return `${entry.done}/${entry.planned}`;
}

/** «10문항 중 7문항 · 한 번에 맞힘 6» · 실전은 점수 */
export function entryLine(entry: PracticeCalendarEntry): string {
  if (entry.state === "upcoming") return `${entry.planned}문항`;
  const parts = [`${entry.planned}문항 중 ${entry.done}문항 끝냄`];
  if (entry.score !== null) parts.push(`${entry.score}점`);
  else if (entry.firstTryCorrect !== null)
    parts.push(`한 번에 맞힘 ${entry.firstTryCorrect}`);
  return parts.join(" · ");
}

/** 그 달에서 다 한 날 / 지난 과제 날(오늘 포함) */
export function monthTally(all: readonly StatedDay[], today: string) {
  const days = all.filter((d) => d.homeworks.some((h) => !h.rolls));
  const past = days.filter((d) => d.date <= today);
  return {
    due: past.length,
    done: past.filter((d) =>
      d.homeworks.every(
        (h) => h.rolls || h.state === "done" || h.state === "late",
      ),
    ).length,
    ahead: days.length - past.length,
  };
}

/**
 * 듣기 과제 날 → 달력 줄. 서버 달력은 끝낸 문항만 센다 — 오늘 몫을 하던 중이면(풀던 문항이 있으면) «하는 중»으로 오늘 과제와 맞춘다.
 */
export function listeningDays(
  days: readonly PracticeCalendarDay[],
  portions: readonly HomeworkPortion[],
  href: (homeworkId: string, date: string) => string,
): CalendarDayView[] {
  const going = new Set(
    portions
      .filter((p) => p.items.some((i) => i.status !== "todo"))
      .map((p) => `${p.homework.homeworkId}|${p.date}`),
  );
  return days.map(({ date, homeworks }) => ({
    date,
    homeworks: homeworks.map((h) => {
      const state =
        h.state === "open" && going.has(`${h.homeworkId}|${date}`)
          ? "partial"
          : h.state;
      return {
        key: h.homeworkId,
        kind: "listening" as const,
        state,
        chip: entryChip(h),
        label: entryLabel(h),
        title: entryTitle(h),
        line: entryLine(h),
        link: h.canDo
          ? {
              href: href(h.homeworkId, date),
              action: h.done || state === "partial" ? "이어 하기" : "시작",
            }
          : null,
      };
    }),
  }));
}
