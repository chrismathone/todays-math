/**
 * `/dev/listening-home` 의 지어낸 자료 — 서버 없이 학생 홈을 본다(원장님 2026-12-23 «dev서버에서»).
 * 과제 둘: 한 문항씩(월 · 수 · 금 10문항)과 실전처럼(화 · 목 20문항). 지난 날 몇은 일부러 «안 함 · 덜 함 · 늦게 함»으로 둔다.
 * 달력 응답의 꼴은 서버 `GET calendar` 와 같다(`PracticeStudentCalendar`).
 */
import type { ListeningStudentListItem } from "@/contracts/englishListeningStudentHttp.contract";
import type {
  PracticeCalendarDay,
  PracticeCalendarEntry,
  PracticeCalendarState,
  PracticeStudentCalendar,
  PracticeStudentAnalysis,
  PracticeStudentRecords,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  buildAnalysis,
  type AnalysisItem,
} from "@/lib/english/listening/practice/analysis";
import type {
  PracticeToday,
  PracticeTodayItem,
} from "@/components/learn/english-listening/practice/types";
import {
  addDays,
  monthCells,
} from "@/components/learn/english-listening/home/calendarView";

export type HomeScene = "busy" | "quiet" | "clear" | "me";

interface FixtureHomework {
  id: string;
  mode: "steps" | "exam";
  weekdays: number[]; // 0 = 일
  from: string;
  to: string;
  planned: number;
  label: Pick<PracticeCalendarEntry, "grade" | "year" | "round" | "kind">;
  /** 지난 날의 상태 · 끝낸 수 — 없으면 제날 다 함 */
  past: Record<string, { state: PracticeCalendarState; done: number }>;
  scores?: Record<string, number>;
}

const HOMEWORKS: FixtureHomework[] = [
  {
    id: "hw-steps",
    mode: "steps",
    weekdays: [1, 3, 5],
    from: "2026-12-01",
    to: "2027-01-29",
    planned: 10,
    label: { grade: "middle2", year: 2025, round: 1, kind: "mid" },
    past: {
      "2026-12-02": { state: "missed", done: 0 },
      "2026-12-09": { state: "late", done: 10 },
      "2026-12-18": { state: "partial", done: 6 },
      "2026-12-21": { state: "missed", done: 0 },
    },
  },
  {
    id: "hw-exam",
    mode: "exam",
    weekdays: [2, 4],
    from: "2026-12-15",
    to: "2027-01-15",
    planned: 20,
    label: { grade: "middle2", year: 2026, round: 2, kind: "original" },
    past: {},
    scores: { "2026-12-15": 75, "2026-12-17": 85, "2026-12-22": 90 },
  },
];

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

function entryOn(
  hw: FixtureHomework,
  date: string,
  today: string,
  scene: HomeScene,
): PracticeCalendarEntry | null {
  if (date < hw.from || date > hw.to || !hw.weekdays.includes(weekday(date)))
    return null;
  const base = {
    homeworkId: hw.id,
    mode: hw.mode,
    ...hw.label,
    moreSets: 0,
    planned: hw.planned,
  };
  if (date > today)
    return {
      ...base,
      done: 0,
      firstTryCorrect: null,
      score: null,
      state: "upcoming",
      canDo: false,
    };
  const todayDone = scene === "clear" ? hw.planned : 3;
  const fact =
    date === today
      ? {
          state: (todayDone >= hw.planned
            ? "done"
            : "partial") as PracticeCalendarState,
          done: todayDone,
        }
      : scene === "busy"
        ? (hw.past[date] ?? { state: "done" as const, done: hw.planned })
        : { state: "done" as const, done: hw.planned };
  const finished = fact.state === "done" || fact.state === "late";
  return {
    ...base,
    done: fact.done,
    firstTryCorrect:
      hw.mode === "exam" || !fact.done
        ? null
        : Math.max(1, fact.done - (Number(date.slice(8)) % 3)),
    score: hw.mode === "exam" && finished ? (hw.scores?.[date] ?? 80) : null,
    state: fact.state,
    canDo: !finished && date >= addDays(today, -7),
  };
}

function daysBetween(
  dates: readonly string[],
  today: string,
  scene: HomeScene,
): PracticeCalendarDay[] {
  return dates.flatMap((date) => {
    const homeworks = HOMEWORKS.flatMap((hw) => {
      const e = entryOn(hw, date, today, scene);
      return e ? [e] : [];
    });
    return homeworks.length ? [{ date, homeworks }] : [];
  });
}

export function fixtureCalendar(
  month: string,
  today: string,
  scene: HomeScene,
): PracticeStudentCalendar {
  const dates = monthCells(month)
    .flat()
    .filter((d): d is string => d !== null);
  const ahead: string[] = [];
  for (let k = 1; k <= 60; k++) ahead.push(addDays(today, k));
  return {
    month,
    today,
    days: daysBetween(dates, today, scene),
    upcoming: daysBetween(ahead, today, scene).slice(0, 3),
  };
}

const item = (
  hw: FixtureHomework,
  n: number,
  status: PracticeTodayItem["status"],
): PracticeTodayItem => ({
  setId: `${hw.id}-set`,
  itemId: `${hw.id}-${n}`,
  grade: "middle2",
  year: hw.label.year,
  round: hw.label.round,
  kind: "mid",
  number: n,
  type: null,
  runId: status === "todo" ? null : `run-${n}`,
  status,
});

export function fixtureToday(today: string, scene: HomeScene): PracticeToday {
  const steps = HOMEWORKS[0]!;
  const todays = steps.weekdays.includes(weekday(today));
  const doneToday = scene === "clear" ? 10 : 3;
  const late =
    scene === "busy"
      ? Object.entries(steps.past)
          .filter(
            ([date, f]) =>
              date < today &&
              date >= addDays(today, -7) &&
              f.state !== "done" &&
              f.state !== "late",
          )
          .sort(([a], [b]) => b.localeCompare(a))
          .map(([date, f]) => ({
            date,
            items: Array.from({ length: steps.planned }, (_, i) =>
              item(steps, i + 1 + 10, i < f.done ? "done" : "todo"),
            ),
          }))
      : [];
  return {
    date: today,
    homeworks: [
      {
        homeworkId: steps.id,
        policy: {
          dictationScope: "wrongOnly",
          dictationForm: "basic",
          passMark: 70,
          retryBelowPass: true,
        },
        items: todays
          ? Array.from({ length: steps.planned }, (_, i) =>
              item(
                steps,
                i + 1,
                i < doneToday ? "done" : i === doneToday ? "doing" : "todo",
              ),
            )
          : [],
        late,
      },
    ],
  };
}

export function fixtureAssignments(
  scene: HomeScene,
): ListeningStudentListItem[] {
  if (scene !== "busy") return [];
  return [
    {
      id: "assign-1",
      title: "1단원 대화 듣기 — 교과서 지문",
      mode: "practice",
      status: "ready",
      opensAt: "2026-12-22T00:00:00.000Z",
      closesAt: "2026-12-26T14:59:00.000Z",
      audioSource: "student_device",
    } as ListeningStudentListItem,
  ];
}

/** «내 학습» 장면의 회차 기록(`GET records` 꼴) — 지어낸 학생의 한 달 */
export function fixtureRecords(): PracticeStudentRecords {
  const types = [
    "purpose",
    "detail",
    "inference",
    "number",
    "relationship",
    "location",
    "emotion",
    "reply",
    "visual",
    "gist",
  ];
  const round = (
    setId: string,
    year: number,
    r: number,
    kind: string,
    total: number,
    marks: string,
  ): PracticeStudentRecords["rounds"][number] => {
    const items = Array.from({ length: total }, (_, i) => {
      const m = marks[i] ?? "-";
      const done = m !== "-";
      return {
        itemId: `${setId}-${i + 1}`,
        number: i + 1,
        type: types[i % types.length]!,
        done,
        firstTryCorrect: done ? m === "o" : null,
        dictationFirstScore: done
          ? m === "o"
            ? 92 - (i % 3) * 6
            : 64 + (i % 4) * 5
          : null,
        dictationFirstPassed: done ? m === "o" : null,
        sentencePlays: done ? (m === "o" ? 1 : 4) : 0,
        elapsedMs: done ? 95_000 + (i % 5) * 21_000 : null,
      };
    });
    const doneItems = items.filter((i) => i.done);
    const byType: Record<
      string,
      { total: number; done: number; firstTryCorrect: number }
    > = {};
    for (const i of items) {
      const t = (byType[i.type] ??= { total: 0, done: 0, firstTryCorrect: 0 });
      t.total += 1;
      if (i.done) t.done += 1;
      if (i.firstTryCorrect) t.firstTryCorrect += 1;
    }
    const scores = doneItems.map((i) => i.dictationFirstScore!);
    return {
      setId,
      grade: "middle1",
      year,
      round: r,
      kind,
      total,
      done: doneItems.length,
      firstTryCorrect: doneItems.filter((i) => i.firstTryCorrect).length,
      dictationAverage: scores.length
        ? scores.reduce((a, b) => a + b, 0) / scores.length
        : null,
      sentencePlays: items.reduce((n, i) => n + i.sentencePlays, 0),
      resumeNumber: doneItems.length < total ? doneItems.length + 1 : null,
      byType,
      items,
    } as PracticeStudentRecords["rounds"][number];
  };
  return {
    rounds: [
      round("s-2025-1-mid", 2025, 1, "mid", 10, "oooxooxooo"),
      round("s-2026-1-mid", 2026, 1, "mid", 10, "ooxoxo----"),
      round("s-2026-2-orig", 2026, 2, "original", 20, "ooooxoooxoooooxooooo"),
    ],
  };
}

/** «내 학습» 장면의 분석 — 회차 기록 지어낸 것에 지어낸 메타데이터를 붙여 서버와 같은 함수(`buildAnalysis`)로 센다 */
export function fixtureAnalysis(): PracticeStudentAnalysis {
  const records = fixtureRecords();
  const abilities = [
    "detail",
    "main_idea",
    "inference",
    "production",
    "detail",
  ];
  const formats = [
    "dialogue",
    "dialogue",
    "phone",
    "announcement",
    "monologue",
    "broadcast",
  ];
  const themes = [
    "school",
    "leisure",
    "food_shopping",
    "daily",
    "health",
    "nature",
  ];
  const funcs = [
    "제안하기",
    "부탁하기",
    "정보 묻기",
    "설명하기",
    "감사하기",
    "권유하기",
  ];
  const items: AnalysisItem[] = records.rounds.flatMap((round, r) =>
    round.items.map((i, n) => {
      const k = r * 7 + n;
      return {
        done: i.done,
        firstTryCorrect: i.firstTryCorrect,
        dictationFirstScore: i.dictationFirstScore,
        elapsedMs: i.elapsedMs,
        meta: {
          type: i.type,
          ability: abilities[k % abilities.length]!,
          theme: themes[k % themes.length]!,
          difficulty: ["low", "mid", "mid", "high"][k % 4]!,
          wordsPerMinute: 110 + ((k * 13) % 70),
          format: formats[k % formats.length]!,
          explicitness: k % 3 === 0 ? "implied" : "explicit",
          numbers: k % 2,
          changesMind: k % 5 === 0,
          image: i.type === "visual" ? "picture" : null,
          negativeStem: k % 7 === 0,
          functions: [funcs[k % funcs.length]!],
        },
      };
    }),
  );
  const lastAt = [
    "2026-12-22T09:00:00Z",
    "2026-12-23T08:00:00Z",
    "2026-12-18T10:00:00Z",
  ];
  return buildAnalysis(
    items,
    records.rounds
      .map((r, i) => ({
        setId: r.setId,
        grade: r.grade,
        year: r.year,
        round: r.round,
        kind: r.kind,
        total: r.total,
        done: r.done,
        firstTry: r.firstTryCorrect,
        dictation:
          r.dictationAverage === null ? null : Math.round(r.dictationAverage),
        lastAt: lastAt[i]!,
      }))
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
  );
}
