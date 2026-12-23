/**
 * 듣기평가 연습 교사 화면의 낱말 · 날짜 · 작은 셈(D-166 · 교사 Hi-fi H1). 화면과 A4 가 같은 함수를 쓴다.
 *
 * 숙제의 차례 · 날짜는 서버와 같은 순수 함수(`homework.ts`)로 짠다 — «이렇게 나갑니다»의 첫 주가 서버가 걸 숙제와 같다.
 * 🔴 숫자는 서버가 센 것을 보인다. 여기서 다시 세는 것은 «낮음»(유형 한 번에 맞힘이 전체보다 10 이상 낮음 — **적힌(반올림한)
 *    숫자끼리**, 고른 것 절)뿐이다.
 */
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  LISTENING_PRACTICE_GRADES,
  LISTENING_PRACTICE_SET_KINDS,
  type ListeningPracticeGrade,
  type ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import { defaultRelistenAdvance } from "@/lib/english/listening/practice/playback";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";
import {
  addDays,
  homeworkDates,
  homeworkSequence,
  homeworkStartTypes,
  isoWeekday,
  monthRange,
  planForDate,
  type CatalogSetSummary,
  type PlannedItem,
} from "@/lib/english/listening/practice/homework";
import type {
  HomeworkSettings,
  RelistenAdvance,
  StudentReport,
} from "./source";

export const GRADES = LISTENING_PRACTICE_GRADES;
export const KINDS = LISTENING_PRACTICE_SET_KINDS;
export const gradeLabel = (g: ListeningPracticeGrade) =>
  LISTENING_PRACTICE_GRADE_LABELS[g];
/** 회차 표 머리 · 숙제 폼의 난이도 이름 */
export const KIND_LONG: Record<ListeningPracticeSetKind, string> = {
  original: "실제 기출",
  low: "변형 하",
  mid: "변형 중",
  high: "변형 상",
};
/** 숙제 폼 «난이도» 칸 */
export const KIND_SEG: Record<ListeningPracticeSetKind, string> = {
  original: "실제 기출",
  low: "하",
  mid: "중",
  high: "상",
};
/** 리포트 · A4 의 회차 줄(«2025 1회 실제») */
export const KIND_REPORT: Record<ListeningPracticeSetKind, string> = {
  original: "실제",
  low: "변형 하",
  mid: "변형 중",
  high: "변형 상",
};
/** 첫 주 일정의 회차 이름(«2025 1회 중») */
export const KIND_PLAN: Record<ListeningPracticeSetKind, string> = {
  original: "실제",
  low: "하",
  mid: "중",
  high: "상",
};

export const typeLabel = (type: string | null | undefined) =>
  type
    ? ((LISTENING_QUESTION_TYPE_LABELS as Record<string, string>)[type] ?? type)
    : "—";
/** 유형 과제가 고른 유형 — 둘까지는 이름을 다, 셋부터는 «목적 외 3개 유형» */
export const typesLabel = (start: Parameters<typeof homeworkStartTypes>[0]) => {
  const types = homeworkStartTypes(start);
  return types.length > 2
    ? `${typeLabel(types[0])} 외 ${types.length - 1}개 유형`
    : types.map(typeLabel).join(" · ");
};

export const roundLabel = (year: number, round: number) => `${year} ${round}회`;
/** 1회 = 봄(4월 시행) · 2회 = 가을(9월 시행) */
export const roundWhen = (year: number, round: number) =>
  `${year}-${round === 1 ? "04" : "09"} 시행`;

export const ROUNDS: readonly { year: 2025 | 2026; round: 1 | 2 }[] = [
  { year: 2025, round: 1 },
  { year: 2025, round: 2 },
  { year: 2026, round: 1 },
  { year: 2026, round: 2 },
];

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;
/** ISO 요일(1 = 월) → 글자 */
export const weekdayChar = (iso: number) => WEEKDAYS[iso - 1] ?? "";
export const weekdayOf = (date: string) => weekdayChar(isoWeekday(date));
/** 11-24 */
export const md = (date: string) => date.slice(5);
/** 11-24(화) */
export const mdw = (date: string) => `${md(date)}(${weekdayOf(date)})`;
/** 2026-12-14 (월) */
export const ymdw = (date: string) => `${date} (${weekdayOf(date)})`;

/** 요일 묶음 — 이어진 셋 이상은 «월 ~ 금», 아니면 «월 · 수 · 금» */
export function weekdaysLabel(weekdays: readonly number[]): string {
  const days = [...new Set(weekdays)].sort((a, b) => a - b);
  if (!days.length) return "";
  const run = days.every((d, i) => i === 0 || d === days[i - 1]! + 1);
  if (run && days.length >= 3)
    return `${weekdayChar(days[0]!)} ~ ${weekdayChar(days.at(-1)!)}`;
  return days.map(weekdayChar).join(" · ");
}
/** «월 ~ 금 하루 5문항» */
export const homeworkLine = (
  s: Pick<HomeworkSettings, "weekdays" | "itemsPerDay">,
) => `${weekdaysLabel(s.weekdays)} 하루 ${s.itemsPerDay}문항`;

export const monthOf = (date: string) => date.slice(0, 7);
export function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}
export function nextMonth(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}
export const monthNumber = (month: string) => Number(month.slice(5));

/** 리포트 기간 고르기 — 이번 달 · 지난달(기본) · 그 앞 달들. 숙제 시작 달보다 앞은 없다 */
export interface PeriodOption {
  month: string;
  from: string;
  to: string;
  label: string;
}
export function periodOptions(
  today: string,
  earliest: string | null,
  count = 6,
): PeriodOption[] {
  const out: PeriodOption[] = [];
  let month = monthOf(today);
  for (let i = 0; i < count; i++) {
    if (earliest && month < monthOf(earliest) && out.length >= 2) break;
    const { from, to } = monthRange(month);
    const n = monthNumber(month);
    out.push({
      month,
      from,
      to,
      label:
        i === 0 ? `${n}월 · 이번 달` : i === 1 ? `${n}월 · 지난달` : `${n}월`,
    });
    month = previousMonth(month);
  }
  return out;
}
/** 기본 기간 — 지난달(원장님 2026-12-11) */
export const defaultPeriod = (options: readonly PeriodOption[]) =>
  options[1] ?? options[0]!;
/** A4 머리의 기간 — «2026년 11월» */
export const periodLong = (p: { from: string; to: string }) => {
  const a = monthRange(monthOf(p.from));
  if (a.from === p.from && a.to === p.to)
    return `${p.from.slice(0, 4)}년 ${monthNumber(monthOf(p.from))}월`;
  return `${p.from} ~ ${p.to}`;
};

/** 다음 월요일(오늘이 월요일이면 다음 주) — 과제 출제의 시작일 */
export function nextMonday(today: string): string {
  const w = isoWeekday(today);
  return addDays(today, 8 - w);
}

/** «한 번에 맞힘» 유형별 — «낮음»은 전체보다 10 이상 낮은 유형(적힌 숫자끼리) */
export interface TypeLine {
  type: string;
  label: string;
  done: number;
  correct: number;
  rate: number;
  weak: boolean;
}
export function typeLines(report: Pick<StudentReport, "byType" | "homework">) {
  const overall = report.homework.firstTryRate;
  const cut = overall === null ? null : overall - 10;
  const order = Object.keys(LISTENING_QUESTION_TYPE_LABELS);
  const lines: TypeLine[] = Object.entries(report.byType)
    .filter(([, v]) => v.done > 0)
    .map(([type, v]) => {
      const rate = Math.round((100 * v.firstTryCorrect) / v.done);
      return {
        type,
        label: typeLabel(type),
        done: v.done,
        correct: v.firstTryCorrect,
        rate,
        weak: cut !== null && rate <= cut,
      };
    })
    .sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  return { cut, lines };
}

/** 표의 한 칸에 드는 자료 이름 — 회차 이름만 한 자리라 긴 이름은 자른다(A4 는 한 장이다) */
export const shortTitle = (title: string) =>
  title.length > 18 ? `${title.slice(0, 17).trimEnd()}…` : title;
/** 회차 줄의 이름(«2025 1회» + «실제») — 만든 자료는 자료 이름 */
export const roundRowLabel = (r: {
  title?: string;
  year: number | null;
  round: number | null;
  kind: ListeningPracticeSetKind | null;
}) => ({
  title:
    r.year && r.round
      ? roundLabel(r.year, r.round)
      : r.title
        ? shortTitle(r.title)
        : "알 수 없는 회차",
  kindLabel: r.kind ? KIND_REPORT[r.kind] : "",
});

/** 난이도 흐름 — «실제 기출 → 변형 하» */
export const kindsFlow = (kinds: readonly ListeningPracticeSetKind[]) =>
  [...new Set(kinds)].map((k) => KIND_LONG[k]).join(" → ");

/**
 * 숙제가 실제로 지나는 난이도들 — 서버가 준 «쓰는 세트»(`setIds` · 처음 나온 차례)의 난이도 차례.
 * 화면이 숙제 차례를 다시 짜지 않는다(feature.md §10.8 4).
 */
export function homeworkKinds(
  homework: {
    settings: Pick<HomeworkSettings, "kind">;
    setIds: readonly string[];
  },
  sets: readonly Pick<CatalogSetSummary, "setId" | "kind">[],
): ListeningPracticeSetKind[] {
  const byId = new Map(sets.map((s) => [s.setId, s]));
  const kinds: ListeningPracticeSetKind[] = [];
  for (const id of homework.setIds) {
    const k = byId.get(id)?.kind;
    if (k && !kinds.includes(k)) kinds.push(k);
  }
  return kinds.length ? kinds : [homework.settings.kind];
}

/** «2025 1회부터 실제 기출 → 변형 하 · 월 ~ 금 5문항» — 검사표 도구 줄 */
export function homeworkHeadline(
  homework: {
    settings: HomeworkSettings;
    setIds: readonly string[];
    /** 직접 고른 문항 수 — 범위 칸은 옛 판을 위한 값이라 읽지 않는다 */
    picked?: number | null;
  },
  sets: readonly Pick<CatalogSetSummary, "setId" | "kind">[],
): string {
  const settings = homework.settings;
  if (homework.picked)
    return `담은 문항 ${homework.picked}개 · ${weekdaysLabel(
      settings.weekdays,
    )} ${settings.itemsPerDay}문항`;
  const start =
    settings.start.mode === "round"
      ? `${roundLabel(settings.start.year, settings.start.round)}부터`
      : `${typesLabel(settings.start)}만`;
  return `${start} ${kindsFlow(homeworkKinds(homework, sets))} · ${weekdaysLabel(
    settings.weekdays,
  )} ${settings.itemsPerDay}문항`;
}

/** «이렇게 나갑니다» — 첫 주 일정 · 숙제 수 · 문항 구성 */
export interface PlanPreview {
  dates: string[];
  totalItems: number;
  weeks: number;
  firstWeek: { date: string; sets: string; numbers: string }[];
  composition: string;
}
function setName(s: CatalogSetSummary) {
  return `${roundLabel(s.year, s.round)} ${KIND_PLAN[s.kind]}`;
}
export function planPreview(
  settings: HomeworkSettings,
  sets: readonly CatalogSetSummary[],
  /** 직접 고른 문항이면 그 차례(범위로 짜지 않는다). 만든 자료는 `sets` 에 없다 — 이름과 번호를 같이 준다 */
  picked?: readonly (PlannedItem & { title: string; number: number })[],
): PlanPreview {
  const sequence = picked ? [...picked] : homeworkSequence(settings, sets);
  const byId = new Map(sets.map((s) => [s.setId, s]));
  const made = new Map(
    picked?.flatMap((p) => (byId.has(p.setId) ? [] : [[p.setId, p.title]])),
  );
  const nameOf = (setId: string) => {
    const set = byId.get(setId);
    return set ? setName(set) : made.get(setId);
  };
  const numberOf = new Map([
    ...(picked ?? []).map((p) => [p.itemId, p.number] as const),
    ...sets.flatMap((s) => s.items.map((i) => [i.itemId, i.number] as const)),
  ]);
  const dates = settings.weekdays.length
    ? homeworkDates(settings, sequence, settings.startDate, settings.endDate)
    : [];
  const planned: PlannedItem[] = dates.flatMap((d) =>
    planForDate(settings, sequence, d),
  );
  const span = Math.max(
    1,
    Math.ceil(
      (Date.parse(`${settings.endDate}T00:00:00Z`) -
        Date.parse(`${settings.startDate}T00:00:00Z`) +
        86_400_000) /
        (7 * 86_400_000),
    ),
  );
  const firstWeek = dates.slice(0, 5).map((date) => {
    const groups: { setId: string; name: string; numbers: number[] }[] = [];
    for (const { setId, itemId } of planForDate(settings, sequence, date)) {
      const name = nameOf(setId);
      if (name === undefined) continue;
      const last = groups.at(-1);
      const n = numberOf.get(itemId) ?? 0;
      if (last && last.setId === setId) last.numbers.push(n);
      else groups.push({ setId, name, numbers: [n] });
    }
    const range = (ns: number[]) =>
      ns.length === 1
        ? `${ns[0]}번`
        : `${Math.min(...ns)} ~ ${Math.max(...ns)}번`;
    return {
      date,
      sets: groups.map((g) => g.name).join(" · "),
      numbers: groups.map((g) => range(g.numbers)).join(" · "),
    };
  });
  // 구성 — 같은 학년 · 난이도가 이어진 묶음마다. 만든 자료는 자료마다
  const runs: { key: string; setIds: string[]; count: number }[] = [];
  for (const { setId } of planned) {
    const set = byId.get(setId);
    if (!set && !made.has(setId)) continue;
    const key = set ? `${set.grade} ${set.kind}` : setId;
    const last = runs.at(-1);
    if (last?.key === key) {
      last.count++;
      if (!last.setIds.includes(setId)) last.setIds.push(setId);
    } else runs.push({ key, setIds: [setId], count: 1 });
  }
  const composition = runs
    .map((r) => {
      const title = made.get(r.setIds[0]!);
      if (title !== undefined) return `${title} ${r.count}문항`;
      const first = byId.get(r.setIds[0]!)!;
      const lastSet = byId.get(r.setIds.at(-1)!)!;
      const where =
        r.setIds.length >= 4
          ? `${gradeLabel(first.grade)} 네 회차`
          : r.setIds.length === 1
            ? roundLabel(first.year, first.round)
            : `${roundLabel(first.year, first.round)} ~ ${roundLabel(lastSet.year, lastSet.round)}`;
      return `${where} ${KIND_LONG[first.kind]} ${r.count}문항`;
    })
    .join(", 이어서 ");
  return {
    dates,
    totalItems: planned.length,
    weeks: span,
    firstWeek,
    composition,
  };
}

/** 늦게 낼 수 있는 마지막 날 — 숙제 날 + 7일. 그날까지(그날 포함) 열려 있다(작은 창 · 띠가 같이 쓴다) */
export function lateWindow(date: string, today: string) {
  const until = addDays(date, 7);
  return { until, open: until >= today };
}

/** 그 숙제가 지금(오늘) 걸려 있나 — 끝나지 않았고 취소하지 않았다 */
export const homeworkLive = (
  h: { settings: HomeworkSettings; cancelledAt: string | null },
  today: string,
) => !h.cancelledAt && h.settings.endDate >= today;

export const percentText = (v: number | null) => (v === null ? "—" : `${v}%`);
export const scoreText = (v: number | null | undefined) =>
  v == null ? "—" : `${v}점`;

/** 시험 종류의 기본값 — 서버의 종류 기본값 표 그대로(지금 숙제는 모두 전국 영어듣기능력평가 = «누를 때만») */
export const DEFAULT_RELISTEN: RelistenAdvance = defaultRelistenAdvance();
