import { chunkInOrder, v2UnitBarsPlan } from "./unitBars";
import type {
  DifficultyBand,
  ExamReportAnalysis,
} from "@/contracts/examReportAnalysis.contract";

/**
 * 월말평가 성적표 v2 의 계산 정본(§15.5 · 2026-12-09). 읽어 둔 값만 받는 순수 함수 — DB · 시계 · 난수를 쓰지 않는다.
 * 남과 견주는 숫자(등수 · 백분위)는 만들지 않는다. 반 이야기는 «가운데 절반 띠»와 반 정답률뿐이다.
 */

/** 성취 수준 문턱(원장님 확정 2026-12-09 — 고정값, 설정 화면 없음). 바꿀 일이 생기면 여기 한 곳만. */
export const ACHIEVEMENT_THRESHOLDS = {
  기본: 80,
  응용: 70,
  심화진입: 50,
  심화도달: 80,
} as const;
/** 반 정답률 · 반 평균 · 띠는 채점된 학생이 이만큼 있어야 싣는다. */
export const CLASS_MIN_GRADED = 5;
/** 추세 쪽은 지난 월말평가가 이만큼 있어야 만든다. */
export const TREND_MIN_PAST = 2;
export const TREND_MAX_POINTS = 6;

const BANDS: readonly DifficultyBand[] = ["기본", "응용", "심화"];

/** 은행 난이도 6값을 지면의 3칸으로 접는다. 모르는 값은 null(지어내지 않는다). */
export function foldDifficulty(value: string): DifficultyBand | null {
  switch (value) {
    case "연산":
    case "기본":
      return "기본";
    case "응용":
      return "응용";
    case "심화하":
    case "심화중":
    case "심화상":
      return "심화";
    default:
      return null;
  }
}

export interface AnalysisItem {
  no: number;
  problemId: string;
  /** 은행 난이도 원값(고정본). */
  difficulty: string;
  chapter: string;
  section: string;
  /** 소단원의 교육과정 차례(`unit.order_index`). 모르면 null · 없음 — 그때 단원 차례는 문항 번호 순. */
  unitOrder?: number | null;
  /** 이 학생의 정오. 결시 · 미채점이면 null. */
  correct: boolean | null;
  /** 반에서 이 문항을 맞힌 학생 수 / 채점된 학생 수. */
  classCorrect: number;
  classAnswered: number;
}
export interface AnalysisExam {
  date: string;
  title: string;
  grade: string;
  semester: number | null;
  absent: boolean;
  score100: number | null;
  classAverage100: number | null;
  items: AnalysisItem[];
}
export interface AnalysisInput {
  current: AnalysisExam;
  /** 이번 시험에서 채점된 반 학생 전원의 100점 환산 점수(본인 포함). */
  classScores100: number[];
  /** 이 학생의 지난 월말평가(이번 회 제외). 순서는 무관하다. */
  past: AnalysisExam[];
  /** 이번 학기 대단원 차례. 모르면 null — 학기 기록 칸을 숨긴다. */
  semester: { label: string; chapters: string[] } | null;
}

const percent = (right: number, total: number) =>
  Math.round((right / total) * 100);
const round1 = (n: number) => Math.round(n * 10) / 10;
/**
 * 수준 판정 옆에 쓰는 정답률은 **내림**이다 — 판정(정수 비교 `right×100 ≥ 문턱×total`)과 같은 기준이라
 * 문턱 바로 아래(39/49 = 79.6%)가 «80%» 로 보이며 1수준이 되는 어긋남이 없다.
 */
const floorPercent = (right: number, total: number) =>
  Math.floor((right * 100) / total);

function tally(items: readonly AnalysisItem[]) {
  let right = 0;
  let total = 0;
  let classCorrect = 0;
  let classAnswered = 0;
  for (const q of items) {
    if (q.correct === null) continue;
    total++;
    if (q.correct) right++;
    classCorrect += q.classCorrect;
    classAnswered += q.classAnswered;
  }
  return { right, total, classCorrect, classAnswered };
}
const classRateOf = (correct: number, answered: number, graded: number) =>
  graded >= CLASS_MIN_GRADED && answered > 0
    ? percent(correct, answered)
    : null;

/** 첫 등장 순서를 지키며 묶는다. */
function groupBy<T>(rows: readonly T[], key: (row: T) => string) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    const list = groups.get(k);
    if (list) list.push(row);
    else groups.set(k, [row]);
  }
  return groups;
}

/**
 * 단원 묶음(이름 → 문항들, 문항 번호 순으로 처음 나온 차례)을 교육과정 차례로 줄 세운다.
 * 한 묶음의 차례는 그 안 문항의 가장 작은 `unitOrder`. 차례를 모르는 문항이 하나라도 있으면 받은 차례(문항 번호 순) 그대로.
 */
export function orderUnits<T extends Pick<AnalysisItem, "unitOrder">>(
  groups: readonly [string, readonly T[]][],
): [string, T[]][] {
  const out = groups.map(([k, rows]) => [k, [...rows]] as [string, T[]]);
  const known = out.every(([, rows]) =>
    rows.every((q) => typeof q.unitOrder === "number"),
  );
  if (!known) return out;
  const key = (rows: readonly T[]) =>
    Math.min(...rows.map((q) => q.unitOrder as number));
  return out
    .map((g, i) => ({ g, i, k: key(g[1]) }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map(({ g }) => g);
}

function bandTally(items: readonly AnalysisItem[], band: DifficultyBand) {
  return tally(items.filter((q) => foldDifficulty(q.difficulty) === band));
}
function bandRate(exam: AnalysisExam, band: DifficultyBand) {
  if (exam.absent) return null;
  const t = bandTally(exam.items, band);
  return t.total ? percent(t.right, t.total) : null;
}

function achievementLevel(items: readonly AnalysisItem[]) {
  const t = Object.fromEntries(
    BANDS.map((band) => [band, bandTally(items, band)]),
  ) as Record<DifficultyBand, ReturnType<typeof tally>>;
  if (!t.기본.total) return null;
  // 정수로만 견준다 — 80% 경계에서 부동소수 오차로 수준이 갈리지 않게.
  const reach = (band: DifficultyBand, threshold: number) =>
    t[band].total > 0 && t[band].right * 100 >= threshold * t[band].total;
  const steps: [DifficultyBand, number][] = [
    ["기본", ACHIEVEMENT_THRESHOLDS.기본],
    ["응용", ACHIEVEMENT_THRESHOLDS.응용],
    ["심화", ACHIEVEMENT_THRESHOLDS.심화진입],
    ["심화", ACHIEVEMENT_THRESHOLDS.심화도달],
  ];
  let level = 1;
  for (const [band, threshold] of steps) {
    if (!reach(band, threshold)) break;
    level++;
  }
  const step = steps[level - 1];
  const next =
    step && t[step[0]].total > 0
      ? {
          band: step[0],
          threshold: step[1],
          rate: floorPercent(t[step[0]].right, t[step[0]].total),
          target: Math.ceil((step[1] * t[step[0]].total) / 100),
          total: t[step[0]].total,
        }
      : null;
  return { level, next };
}

/** 시안 H1-a 와 같은 자리 고르기: 아래 사분위 = ⌊n/4⌋번째, 위 = ⌈3n/4⌉번째(1부터 세면). */
function middleBand(scores: readonly number[], score: number | null) {
  if (scores.length < CLASS_MIN_GRADED || score === null) return null;
  const sorted = [...scores].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.25)];
  const high = sorted[Math.ceil(sorted.length * 0.75) - 1];
  return {
    low,
    high,
    score,
    position:
      score < low
        ? ("below" as const)
        : score > high
          ? ("above" as const)
          : ("inside" as const),
  };
}

function summaryLine(items: readonly AnalysisItem[]) {
  const parts: ExamReportAnalysis["summary"] = [];
  const counted = BANDS.map(
    (band) => [band, bandTally(items, band)] as const,
  ).filter(([, t]) => t.total > 0);
  counted.forEach(([band, t], i) => {
    parts.push({
      text: `${i ? ", " : ""}${band} ${t.total}문항 중 `,
      strong: false,
    });
    parts.push({ text: `${t.right}문항`, strong: true });
  });
  if (counted.length) parts.push({ text: "을 맞혔습니다. ", strong: false });
  const wrong = items.filter((q) => q.correct === false);
  if (!wrong.length) {
    parts.push({ text: "틀린 문항이 없습니다.", strong: false });
    return parts;
  }
  const [top, rows] = [...groupBy(wrong, (q) => q.section)].reduce((a, b) =>
    b[1].length > a[1].length ? b : a,
  );
  parts.push({
    text:
      wrong.length === 1
        ? `틀린 1문항은 «${top}»입니다.`
        : rows.length === 1
          ? `틀린 ${wrong.length}문항은 서로 다른 소단원입니다.`
          : `틀린 ${wrong.length}문항 가운데 ${rows.length}문항이 «${top}»입니다.`,
    strong: false,
  });
  return parts;
}

const monthOf = (date: string) => Number(date.slice(5, 7));
const dayOf = (date: string) => Number(date.slice(8, 10));

function trendOf(input: AnalysisInput, wrongNow: readonly AnalysisItem[]) {
  if (input.past.length < TREND_MIN_PAST) return null;
  const past = [...input.past].sort((a, b) => a.date.localeCompare(b.date));
  const current = input.current;
  const all = [...past, current];
  const recent = all.slice(-TREND_MAX_POINTS);
  const label = (exam: AnalysisExam) =>
    all.filter((e) => e.date.slice(0, 7) === exam.date.slice(0, 7)).length > 1
      ? `${monthOf(exam.date)}.${dayOf(exam.date)}`
      : `${monthOf(exam.date)}월`;
  const points = recent.map((exam) => ({
    date: exam.date,
    label: label(exam),
    score100: exam.absent ? null : exam.score100,
    classAverage100: exam.classAverage100,
    current: exam === current,
  }));
  const before = [...past]
    .reverse()
    .find((e) => !e.absent && e.score100 !== null);
  const vsClass = (e: AnalysisExam) =>
    e.score100 === null || e.classAverage100 === null
      ? null
      : round1(e.score100 - e.classAverage100);
  const delta =
    before && current.score100 !== null
      ? {
          beforeLabel: label(before),
          rows: [
            {
              key: "total" as const,
              now: current.score100,
              before: before.score100,
            },
            ...BANDS.map((band) => ({
              key: band,
              now: bandRate(current, band),
              before: bandRate(before, band),
            })),
            {
              key: "vsClass" as const,
              now: vsClass(current),
              before: vsClass(before),
            },
          ],
        }
      : null;
  const difficulty = BANDS.filter((band) =>
    recent.some((exam) => bandTally(exam.items, band).total > 0),
  ).map((band) => {
    const t = bandTally(current.items, band);
    return {
      key: band,
      values: recent.map((exam) => bandRate(exam, band)),
      classNow: classRateOf(
        t.classCorrect,
        t.classAnswered,
        input.classScores100.length,
      ),
    };
  });

  const semesterExams = all.filter(
    (e) =>
      !e.absent &&
      e.grade === current.grade &&
      e.semester !== null &&
      e.semester === current.semester,
  );
  const semester = input.semester
    ? {
        label: input.semester.label,
        retestAvailable: false,
        rows: input.semester.chapters.map((chapter) => {
          const first = semesterExams.find((e) =>
            e.items.some((q) => q.chapter === chapter),
          );
          const t = first
            ? tally(first.items.filter((q) => q.chapter === chapter))
            : null;
          return {
            chapter,
            month: first ? `${monthOf(first.date)}월` : null,
            first: t?.total ? percent(t.right, t.total) : null,
            // 재시험 원천(원기록 연결)이 생기면 여기서 채운다 — 지금은 늘 null.
            afterRetest: null,
          };
        }),
      }
    : null;

  const newestFirst = [...past].reverse();
  const repeats = [...groupBy(wrongNow, (q) => q.section)].flatMap(
    ([section, rows]) => {
      const earlier = newestFirst.flatMap((exam) => {
        const n = exam.items.filter(
          (q) => q.section === section && q.correct === false,
        ).length;
        return n ? [{ label: label(exam), count: n }] : [];
      });
      return earlier.length
        ? [{ section, now: rows.length, past: earlier }]
        : [];
    },
  );
  return { points, delta, difficulty, semester, repeats };
}

export function buildExamReportAnalysis(
  input: AnalysisInput,
): ExamReportAnalysis {
  const { current } = input;
  const items = [...current.items].sort((a, b) => a.no - b.no);
  const graded = input.classScores100.length;
  const rateOf = (q: AnalysisItem) =>
    classRateOf(q.classCorrect, q.classAnswered, graded);
  const byDifficulty = BANDS.flatMap((key) => {
    const t = bandTally(items, key);
    return t.total
      ? [
          {
            key,
            right: t.right,
            total: t.total,
            classRate: classRateOf(t.classCorrect, t.classAnswered, graded),
          },
        ]
      : [];
  });
  const chapters = new Set(items.map((q) => q.chapter));
  const unitKey = (q: AnalysisItem) =>
    chapters.size > 1 ? q.chapter : q.section;
  // 단원 차례: 교육과정 차례(`unitOrder`)가 모든 문항에 있으면 그 차례, 하나라도 없으면 문항 번호 순(처음 나온 차례).
  const unitGroups = orderUnits(
    [...groupBy(items, unitKey)].filter(([, rows]) => tally(rows).total),
  );
  const unitRow = (name: string, rows: readonly AnalysisItem[]) => {
    const t = tally(rows);
    return {
      name,
      right: t.right,
      total: t.total,
      classRate: classRateOf(t.classCorrect, t.classAnswered, graded),
    };
  };
  const byUnit = unitGroups.map(([name, rows]) => unitRow(name, rows));
  // 1쪽에 다 서지 않으면 그 차례대로 이어 묶는다(판정은 `v2UnitBarsPlan` 한 곳 · 원장님 2026-12-09 (B)).
  const unitPlan = v2UnitBarsPlan(byUnit.map((u) => u.name));
  const byUnitGroups = unitPlan.grouped
    ? chunkInOrder(unitGroups, unitPlan.groupSize).map((chunk) => {
        const { right, total, classRate } = unitRow(
          "",
          chunk.flatMap(([, rows]) => rows),
        );
        return {
          first: chunk[0][0],
          last: chunk[chunk.length - 1][0],
          units: chunk.length,
          right,
          total,
          classRate,
        };
      })
    : undefined;
  const wrong = items.filter((q) => q.correct === false);
  const byRate = graded >= CLASS_MIN_GRADED;
  const priority = [...wrong]
    .sort((a, b) =>
      byRate
        ? (rateOf(b) ?? -1) - (rateOf(a) ?? -1) || a.no - b.no
        : a.no - b.no,
    )
    .map((q) => q.no);
  const reviewSections = [...groupBy(wrong, (q) => q.section)]
    .map(([name, rows]) => ({ name, count: rows.length }))
    .sort((a, b) => b.count - a.count);
  const classAverage100 =
    graded >= CLASS_MIN_GRADED
      ? round1(input.classScores100.reduce((s, n) => s + n, 0) / graded)
      : null;
  const currentWithAverage = { ...current, classAverage100 };
  return {
    version: 1,
    summary: summaryLine(items),
    classGraded: graded,
    classAverage100,
    byDifficulty,
    byUnit,
    ...(byUnitGroups ? { byUnitGroups } : {}),
    level: achievementLevel(items),
    band: middleBand(
      input.classScores100,
      current.absent ? null : current.score100,
    ),
    items: items.map((q) => ({
      no: q.no,
      problemId: q.problemId,
      chapter: q.chapter,
      section: q.section,
      difficulty: foldDifficulty(q.difficulty),
      correct: q.correct,
      classRate: rateOf(q),
    })),
    priority,
    priorityByClassRate: byRate && wrong.length > 0,
    reviewSections,
    retestDate: null,
    trend: trendOf({ ...input, current: currentWithAverage }, wrong),
  };
}
