/**
 * 학생 A4 리포트 — Hi-fi H4 «먹 한 색»(final-5 · 6 · 7). 한 장(210 × 297mm)에 숫자 넷 · 숙제한 날 · 회차별 · 유형별 ·
 * 받아쓰기 점(세로 50 ~ 100 · 빈 점 = 미달) · 실전 모드 띠(합격선 없음) · 가장 많이 다시 들은 문장 · 선생님 한마디.
 * 옆 창 · 반 전체 A4 · 인쇄가 이 한 벌을 쓴다(숫자는 서버의 A4 응답 그대로 · «낮음»만 적힌 숫자끼리 다시 견준다).
 * 한마디는 서버에 저장한 글(옆 창에서 쓴다) — 비우면 줄 친 빈 칸 넷.
 * 점 그래프 · 받아쓰기 숫자는 셈에 든 날(`counted`)만 — 점의 수 = «받아쓰기 N번»의 N · 찬 점의 수 = «첫 번에 M번»의 M.
 */
import { kstDateOf } from "@/lib/kstDate";
import { noteCharEm, noteParagraphLines } from "@/lib/examReport/v2Note";
import { Fragment } from "react";
import { practiceExamPassLine } from "@/contracts/listeningPracticeSteps.contract";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import {
  GRADES,
  KIND_LONG,
  gradeLabel,
  homeworkLine,
  kindsFlow,
  md,
  monthNumber,
  periodLong,
  roundRowLabel,
  shortTitle,
  typeLabel,
  typeLines,
} from "./model";
import { GLYPH, glyphOf } from "./parts";
import type { StudentReport } from "./source";
import p from "./reportPaper.module.css";

/**
 * 회차 줄 — 학년 → 숙제의 차례(실제 → 하 → 중 → 상, 해 · 회차)대로 · 진행 중은 마지막 덜 푼 회차.
 * 두 학년 이상을 풀었으면(반 숙제 + 따로 받은 숙제) 회차 앞에 학년을 붙인다 — «2025 1회»가 둘이 되지 않게.
 */
export function reportRounds(
  report: Pick<StudentReport, "rounds">,
  sets: readonly CatalogSetSummary[],
) {
  const order = ["original", "low", "mid", "high"];
  const grade = (g: string | null) => (g ? GRADES.indexOf(g as never) : -1);
  const rows = [...report.rounds].sort(
    (a, b) =>
      grade(a.grade) - grade(b.grade) ||
      order.indexOf(a.kind ?? "") - order.indexOf(b.kind ?? "") ||
      (a.year ?? 0) - (b.year ?? 0) ||
      (a.round ?? 0) - (b.round ?? 0),
  );
  const many = new Set(rows.map((r) => r.grade)).size > 1;
  const size = (setId: string) =>
    sets.find((x) => x.setId === setId)?.items.length ?? 20;
  const last = rows.at(-1);
  return rows.map((r) => {
    const label = roundRowLabel(r);
    return {
      ...r,
      ...label,
      title:
        many && r.grade ? `${gradeLabel(r.grade)} ${label.title}` : label.title,
      // 만든 자료는 몇 문항짜리인지 모른다 — «진행 중»이라 하지 않는다
      open: r === last && !r.title && r.done < size(r.setId),
    };
  });
}

/** 지면의 회차 줄은 여섯까지 — 넘으면 앞 회차를 «그 앞 N회차» 한 줄로 묶는다(합계 줄은 그대로 전부) */
export function paperRounds<
  T extends {
    setId: string;
    title: string;
    kindLabel: string;
    open: boolean;
    done: number;
    firstTryCorrect: number;
    sentencePlays: number;
    averageScore: number | null;
  },
>(rows: readonly T[], max = 6): T[] {
  if (rows.length <= max) return [...rows];
  const head = rows.slice(0, rows.length - (max - 1));
  const folded = {
    ...head[0]!,
    setId: "earlier",
    title: `그 앞 ${head.length}회차`,
    kindLabel: "",
    open: false,
    done: head.reduce((n, r) => n + r.done, 0),
    firstTryCorrect: head.reduce((n, r) => n + r.firstTryCorrect, 0),
    sentencePlays: head.reduce((n, r) => n + r.sentencePlays, 0),
    averageScore: null,
  };
  return [folded, ...rows.slice(-(max - 1))];
}

/** 지면의 유형 줄은 열둘까지 — 넘으면 «낮음»과 많이 푼 유형을 남기고 나머지는 한 줄로 센다 */
export function paperTypes<T extends { weak: boolean; done: number }>(
  lines: readonly T[],
  max = 12,
): { shown: T[]; rest: number } {
  if (lines.length <= max) return { shown: [...lines], rest: 0 };
  const keep = new Set(
    [...lines]
      .sort((a, b) => Number(b.weak) - Number(a.weak) || b.done - a.done)
      .slice(0, max - 1),
  );
  return {
    shown: lines.filter((l) => keep.has(l)),
    rest: lines.length - (max - 1),
  };
}

/** 받아쓰기가 있는 숙제의 합격선(겹치지 않게 · 작은 차례) — 숙제 둘의 합격선이 다르면 둘 다 적는다(검토 S5) */
export function passMarks(report: Pick<StudentReport, "homeworks">): number[] {
  return [
    ...new Set(
      report.homeworks
        .filter((x) => x.dictationScope !== "none")
        .map((x) => x.passMark),
    ),
  ].sort((a, b) => a - b);
}

/**
 * 이 기간의 과제에 없는 것 — 다시 듣기 · 받아쓰기 칸이 없는 단계로 낸 과제뿐이면 0 이나 빈 그래프 대신 «없는 과제»라고 적는다
 * (원장님 2026-12-22 문제풀이 단계). 단계를 모르는(이 기능 전) 과제가 하나라도 있으면 지금처럼 센다.
 */
export function reportMissing(
  report: Pick<StudentReport, "homeworks" | "rounds" | "replayed">,
) {
  const all = (
    test: (homework: StudentReport["homeworks"][number]) => boolean,
  ) => report.homeworks.length > 0 && report.homeworks.every(test);
  return {
    relisten:
      // «실전처럼» 낸 과제에는 단계가 적혀 있어도 다시 듣기가 없다(끝난 뒤의 연습은 과제 기록이 아니다)
      all((h) => h.mode === "exam" || h.relisten === false) &&
      !report.replayed.length &&
      report.rounds.every((r) => !r.sentencePlays),
    dictation: all((h) => h.dictationScope === "none"),
  };
}
/** 실전 점수 하나 — 혼자 한 실전 모드 · «실전처럼» 낸 과제의 하루(오늘은 다른 셈처럼 내일부터) */
export interface ExamScore {
  key: string;
  date: string;
  score: number;
  title: string;
}
export function reportExams(
  report: Pick<StudentReport, "exams" | "homeworks" | "days">,
): ExamScore[] {
  const own = [...report.exams]
    .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    .map((e) => ({
      key: e.examId,
      date: kstDateOf(new Date(e.finishedAt)),
      score: e.score,
      title: `${examTitle(e)}${e.timeUp ? " · 시간 끝" : ""}`,
    }));
  const given = homeworkExamDays(report).map((d) => ({
    key: `${d.homeworkId}-${d.date}`,
    date: d.date,
    score: d.score!,
    title: `과제 · ${practiceExamPassLine(d.passed === true, d.passMark)}`,
  }));
  return [...own, ...given].sort((a, b) => a.date.localeCompare(b.date));
}
/** «실전처럼» 낸 과제의 끝낸 날들 — 셈에 든 날만 */
function homeworkExamDays(report: Pick<StudentReport, "homeworks" | "days">) {
  const counted = new Set(
    report.days
      .filter((d) => d.counted)
      .map((d) => `${d.homeworkId}|${d.date}`),
  );
  return report.homeworks.flatMap((h) =>
    (h.exam?.days ?? [])
      .filter((d) => d.finished && counted.has(`${h.homeworkId}|${d.date}`))
      .map((d) => ({
        ...d,
        homeworkId: h.homeworkId,
        passMark: h.passMark,
      })),
  );
}
/** 실전 칸의 작은 글 — «실전처럼» 낸 과제가 있으면 문항 수가 20 이 아니다 */
export const examNote = (
  report: Pick<StudentReport, "homeworks">,
  alone: string,
) =>
  report.homeworks.some((h) => h.mode === "exam")
    ? "이어 듣고 한꺼번에 채점 · 100점"
    : alone;

export const NO_RELISTEN = "다시 듣기 없는 과제입니다.";
export const NO_DICTATION = "받아쓰기 없는 과제입니다.";

export function reportNumbers(report: StudentReport) {
  const h = report.homework;
  const withDictation = report.homeworks.some(
    (x) => x.dictationScope !== "none",
  );
  const marks = passMarks(report);
  // 서버 셈(원장님 규칙 · feature.md §0 50): 분모 = 받아쓰기 한 날(처음에 다 맞힌 날 · 안 한 날은 빠진다)
  const none = withDictation && h.dictationDays === 0;
  // 받아쓰기 있는 과제 없이 «실전처럼» 낸 과제가 있으면 뒤의 두 칸은 그 점수
  const examMarks = [
    ...new Set(
      report.homeworks.flatMap((x) => (x.mode === "exam" ? x.passMark : [])),
    ),
  ].sort((a, b) => a - b);
  const taken = homeworkExamDays(report);
  const passed = taken.filter((d) => d.passed).length;
  const last =
    !withDictation && examMarks.length
      ? [
          {
            label: "합격선 이상",
            value: taken.length
              ? `${Math.round((100 * passed) / taken.length)}%`
              : "—",
            sub: `끝낸 과제 ${taken.length}번 중 ${passed}번`,
          },
          {
            label: "평균 점수",
            value: taken.length
              ? `${Math.round(taken.reduce((n, d) => n + d.score!, 0) / taken.length)}점`
              : "—",
            sub:
              examMarks.length > 2
                ? "날마다 100점 환산"
                : `날마다 100점 환산 · 합격선 ${examMarks.join(" · ")}`,
          },
        ]
      : null;
  const numbers = [
    {
      label: "한 번에 맞힘",
      value: h.firstTryRate === null ? "—" : `${h.firstTryRate}%`,
      sub: `푼 ${h.itemsDone}문항 중 ${h.firstTryCorrect}문항`,
    },
    {
      label: "수행률",
      value: h.performanceRate === null ? "—" : `${h.performanceRate}%`,
      sub: `과제 ${h.dueDays}번 중 ${h.doneDays}번${h.lateDays ? `(늦게 ${h.lateDays})` : ""}${
        h.partialDays ? ` · △ ${h.partialDays}` : ""
      }`,
    },
    {
      label: "받아쓰기 합격률",
      value: !withDictation || h.passRate === null ? "—" : `${h.passRate}%`,
      sub: !withDictation
        ? "받아쓰기 없는 과제"
        : none
          ? "받아쓰기 한 날 없음"
          : `받아쓰기 ${h.dictationDays}번 중 첫 번에 ${h.passFirstDays}번`,
    },
    {
      label: "받아쓰기 평균",
      value:
        !withDictation || h.averageScore === null ? "—" : `${h.averageScore}점`,
      sub: !withDictation
        ? "받아쓰기 없는 과제"
        : none
          ? "받아쓰기 한 날 없음"
          : // 합격선이 셋 이상이면 숫자를 늘어놓지 않는다 — 두 줄이 되어 숫자 칸이 높아진다(4S2 실측 6.9px).
            // 숙제마다의 합격선은 아래 받아쓰기 점선 머리(«점선 = 합격선 70 · 80 · 90»)에 있다
            marks.length > 2
            ? "날마다 첫 번 점수"
            : `날마다 첫 번 점수 · 합격선 ${marks.join(" · ")}`,
    },
  ];
  return last ? [...numbers.slice(0, 2), ...last] : numbers;
}

/**
 * «숙제한 날» 줄 — 숙제마다 · 달마다 한 줄. 한 줄이 24칸을 넘으면 두 줄로 접는다(월 ~ 토 · 매일 숙제의 한 달 — 검토 F3).
 * 숙제가 둘 이상이면 줄 앞에 숙제 이름(요일 · 하루 문항 수)을 단다(검토 S5).
 */
export function calendarRows(
  report: Pick<StudentReport, "days" | "homeworks">,
  max = 24,
) {
  const many =
    new Set(report.days.map((d) => d.homeworkId)).size > 1 &&
    report.homeworks.length > 1;
  const rows: {
    key: string;
    homeworkId: string;
    head: string;
    label: string | null;
    days: StudentReport["days"];
  }[] = [];
  report.homeworks.forEach((hw, n) => {
    const mine = report.days.filter((d) => d.homeworkId === hw.homeworkId);
    const months = [...new Set(mine.map((d) => d.date.slice(0, 7)))];
    months.forEach((m, mi) => {
      const days = mine.filter((d) => d.date.startsWith(m));
      const parts = days.length > max ? 2 : 1;
      const size = Math.ceil(days.length / parts);
      for (let k = 0; k < parts; k++)
        rows.push({
          key: `${hw.homeworkId}-${m}-${k}`,
          homeworkId: hw.homeworkId,
          head: k === 0 ? `${monthNumber(m)}월` : "",
          label:
            many && mi === 0 && k === 0
              ? `과제 ${"①②③④⑤"[n] ?? n + 1} ${homeworkLine(hw)}${
                  hw.mode === "exam" ? " · 실전처럼" : ""
                }${
                  hw.mode !== "exam" && hw.dictationScope === "none"
                    ? ""
                    : ` · 합격선 ${hw.passMark}`
                }`
              : null,
          days: days.slice(k * size, (k + 1) * size),
        });
    });
  });
  return rows;
}

/** 지면의 «숙제한 날» 줄 상한(3차 검토 3S1 — 날 줄 다섯이면 예산을 다 써도 55px 넘친다) */
export const PAPER_CAL_ROWS = 4;

/**
 * «숙제한 날» 줄을 넷까지 — 숙제 단위로 뒤(나중 숙제)부터 담고, 담지 못한 앞 숙제는 «외 N건» 한 줄로 접는다(3S1).
 * 숙제 하나가 넷을 넘는 일은 없다(한 달 기간 · 숙제마다 두 줄까지)지만, 그래도 마지막 숙제 하나는 늘 싣는다.
 */
export function paperCalRows<T extends { homeworkId: string }>(
  rows: readonly T[],
  max = PAPER_CAL_ROWS,
): { shown: T[]; more: number } {
  if (rows.length <= max) return { shown: [...rows], more: 0 };
  const order = [...new Set(rows.map((r) => r.homeworkId))];
  const kept = new Set<string>();
  let count = 0;
  for (const id of [...order].reverse()) {
    const n = rows.filter((r) => r.homeworkId === id).length;
    if (kept.size && count + n > max) break;
    kept.add(id);
    count += n;
  }
  return {
    shown: rows.filter((r) => kept.has(r.homeworkId)),
    more: order.length - kept.size,
  };
}

/** 머리 학생 · 반 · 기간 · 숙제 칸(`.meta` — 12px · 칸 사이 18px · 이름표 굵게 + 5px)의 폭 · 글자(2026-12-11 실측 · 4S2) */
export const PAPER_META = {
  widthPx: 680,
  fontPx: 12,
  gapPx: 18,
  labelGapPx: 5,
};

/**
 * 머리 줄 수 어림(4차 검토 4S2) — 네 칸을 `flex-wrap` 처럼 앞에서부터 한 줄에 담고, 한 줄보다 긴 칸(숙제 줄이 여럿)은 그 칸만으로
 * 줄을 센다(한마디와 같은 Pretendard 글자 폭 표 · 띄어쓰기에서 바꿈 · 한 줄에 4% 여유 · 굵은 이름표는 8% 넓게).
 * 실제보다 적게 세지 않는 쪽으로만 어림한다.
 */
export function paperMetaLines(items: { label: string; value: string }[]) {
  const M = PAPER_META;
  const lineEm = (M.widthPx / M.fontPx) * 0.96;
  const em = (t: string) => [...t].reduce((n, ch) => n + noteCharEm(ch), 0);
  let lines = 1;
  let used = 0;
  for (const it of items) {
    const label = em(it.label) * 1.08 + M.labelGapPx / M.fontPx;
    const width = label + em(it.value);
    if (width > lineEm) {
      // 칸 하나가 한 줄을 넘는다 — 새 줄에서 그 칸만으로 센다(이름표 폭은 띄어쓰기 없는 낱말로 앞에 붙인다)
      const own = noteParagraphLines(
        `${"가".repeat(Math.ceil(label / noteCharEm("가")))} ${it.value}`,
        lineEm,
      );
      lines += (used > 0 ? 1 : 0) + own - 1;
      used = lineEm; // 다음 칸은 새 줄
      continue;
    }
    const gap = used > 0 ? M.gapPx / M.fontPx : 0;
    if (used > 0 && used + gap + width > lineEm) {
      lines++;
      used = width;
    } else used += gap + width;
  }
  return lines;
}

/**
 * 한 장 맞춤(2F1 · 3S1) — «숙제한 날» 줄을 넷까지(앞 숙제는 «외 N건») 두고 예산을 잡는다. 예산을 다 써도 넘으면
 * (숙제 다섯이 저마다 머리 줄을 달 때) 날 줄을 하나씩 더 접는다 — 꼬리말이 말없이 잘리는 일은 없게.
 */
export function paperFit<
  T extends { homeworkId: string; label: string | null },
>(
  rows: readonly T[],
  counts: {
    rounds: number;
    types: number;
    exams: number;
    sentences: number;
    metaLines?: number;
  },
) {
  let result!: {
    calFold: { shown: T[]; more: number };
    caps: PaperCaps & { height: number };
  };
  for (let max = PAPER_CAL_ROWS; max >= 1; max--) {
    const calFold = paperCalRows(rows, max);
    const caps = paperBudget({
      calRows: calFold.shown.length,
      calLabels: calFold.shown.filter((r) => r.label).length,
      calMore: calFold.more > 0,
      ...counts,
    });
    result = { calFold, caps };
    if (caps.height <= PAPER_PX.inner || calFold.shown.length <= 1) break;
  }
  return result;
}

/**
 * A4 한 장 예산(검토 2F1) — 지면 안 높이(297mm − 위 14mm − 아래 10mm)에 칸 높이를 더해 넘으면 줄을 줄인다.
 * 높이는 크롬 인쇄 · 제품 글꼴로 잰 값(2026-12-11 · `shots.mjs`). 한마디 칸은 최소 높이(88px)만 셈에 넣는다 — 남는 높이는 한마디가 받는다.
 * 줄이는 차례(앞에서부터 하나씩, 들 때까지): 다시 들은 문장 3 → 실전 글 3줄(앞은 «그 앞 N번» 한 줄) → 회차 5 → 유형 10
 * → 문장 2 → 회차 4 → 유형 8 → 회차 3 → 유형 6 → 문장 1 → 실전 글 2줄. 그다음 거꾸로 되돌려 보아 들어가는 것은 다시 늘린다
 * (회차를 줄여도 유형 칸이 더 높으면 높이가 그대로라서). 날 줄 둘 · 숙제 하나(지금 대부분의 장)에는 줄이지 않는다.
 */
export const PAPER_PX = {
  /** 1122.5 − 52.9 − 37.8 */
  inner: 1031.8,
  /** 머리 105.8 + 숫자 넷 93 + 꼬리말 34.5 + 칸 사이 17 × 7 */
  fixed: 352.3,
  h3: 28.1,
  none: 17,
  calRow: 37.9,
  /** 숙제 머리 줄 — 첫 줄 18.3 · 다음부터 22.3(앞 날 줄과의 틈) */
  calLabelFirst: 18.3,
  calLabel: 22.3,
  /** 머리 학생 · 반 · 기간 · 숙제 줄이 하나 늘 때(12px × 1.55 + 줄 사이 4) — 4차 검토 4S2 */
  metaLine: 22.6,
  roundHead: 22,
  roundRow: 25.8,
  roundTotal: 25.3,
  typeRow: 19.5,
  dictation: 108.9,
  examBase: 74.4,
  examLine: 17.8,
  /** 문장 줄 위의 금 */
  sentenceTop: 1.1,
  sentence: 29.1,
  noteMin: 88,
} as const;

export interface PaperCaps {
  /** 회차 줄(«그 앞 N회차» 포함) */
  rounds: number;
  /** 유형 줄(«그 밖 N유형» 포함) */
  types: number;
  /** 실전 글 줄(«그 앞 N번» 포함) */
  exams: number;
  /** 다시 들은 문장 줄 */
  sentences: number;
}

export function paperBudget(c: {
  calRows: number;
  calLabels: number;
  /** «외 N건» 접힌 줄이 있나(3S1) */
  calMore?: boolean;
  /** 머리의 학생 · 반 · 기간 · 숙제 줄 수(`paperMetaLines` · 없으면 1 — `fixed` 는 한 줄 머리로 잰 값 · 4S2) */
  metaLines?: number;
  rounds: number;
  types: number;
  exams: number;
  sentences: number;
}): PaperCaps & { height: number } {
  const X = PAPER_PX;
  const caps: PaperCaps = {
    rounds: 6,
    types: 12,
    exams: Number.POSITIVE_INFINITY,
    sentences: 4,
  };
  const height = () => {
    const cal = c.calRows
      ? X.h3 +
        c.calRows * X.calRow +
        (c.calLabels ? X.calLabelFirst + (c.calLabels - 1) * X.calLabel : 0) +
        (c.calMore ? X.calLabel : 0)
      : X.h3 + X.none;
    const rounds =
      X.h3 +
      X.roundHead +
      Math.min(c.rounds, caps.rounds) * X.roundRow +
      X.roundTotal;
    const types =
      X.h3 + (c.types ? Math.min(c.types, caps.types) * X.typeRow : X.none);
    const exams = c.exams
      ? X.examBase + Math.min(c.exams, caps.exams) * X.examLine
      : 0;
    const sentences =
      X.h3 +
      (c.sentences
        ? X.sentenceTop + Math.min(c.sentences, caps.sentences) * X.sentence
        : X.none);
    return (
      X.fixed +
      Math.max(0, (c.metaLines ?? 1) - 1) * X.metaLine +
      cal +
      Math.max(rounds, types) +
      Math.max(X.dictation, exams) +
      sentences +
      X.noteMin
    );
  };
  const steps: [keyof PaperCaps, number][] = [
    ["sentences", 3],
    ["exams", 3],
    ["rounds", 5],
    ["types", 10],
    ["sentences", 2],
    ["rounds", 4],
    ["types", 8],
    ["rounds", 3],
    ["types", 6],
    ["sentences", 1],
    ["exams", 2],
  ];
  const cut: [keyof PaperCaps, number][] = [];
  for (const [what, cap] of steps) {
    if (height() <= X.inner) break;
    if (caps[what] <= cap) continue;
    cut.push([what, caps[what]]);
    caps[what] = cap;
  }
  // 되돌려 보기 — 줄였어도 높이가 그대로였던 것(다른 쪽 칸이 더 높았다)은 들어가는 한 다시 늘린다
  for (const [what, before] of cut.reverse()) {
    const now = caps[what];
    caps[what] = before;
    if (height() > X.inner) caps[what] = now;
  }
  return { ...caps, height: Math.round(height()) };
}

/** 실전 글 줄 — 넘으면 앞을 «그 앞 N번» 한 줄로(점은 띠에 다 있다) */
export function paperExams<T>(exams: readonly T[], max: number) {
  if (exams.length <= max) return { earlier: 0, shown: [...exams] };
  return {
    earlier: exams.length - (max - 1),
    shown: exams.slice(exams.length - (max - 1)),
  };
}

const examTitle = (e: StudentReport["exams"][number]) =>
  `${e.year && e.round ? `${e.year} ${e.round}회` : "회차"} ${e.kind ? KIND_LONG[e.kind] : ""}`.trim();

export function ReportPaper({
  report,
  sets,
  className,
  note,
  printedOn,
}: {
  report: StudentReport;
  sets: readonly CatalogSetSummary[];
  className: string;
  note: string;
  printedOn: string;
}) {
  const h = report.homework;
  const nums = reportNumbers(report);
  const rounds = reportRounds(report, sets);
  const { cut, lines } = typeLines(report);
  const exams = reportExams(report);
  const withExam = report.homeworks.some((x) => x.mode === "exam");
  // 한 장 예산 — 넘으면 회차 · 유형 · 실전 글 · 다시 들은 문장 줄을 줄이고, 그래도 넘으면 «숙제한 날» 줄을 접는다(2F1 · 3S1)
  // 머리의 «숙제» 줄 — A4 응답의 숙제 칸 그대로(숙제 목록에서 따로 찾지 않는다 · feature.md §10.8 4)
  const lineOf = [...new Set(report.homeworks.map((x) => homeworkLine(x)))];
  const homeworkMeta = `${h.dueDays}번${lineOf.length ? ` · ${lineOf.join(" / ")}` : ""}`;
  const metaLines = paperMetaLines([
    { label: "학생", value: report.student.name },
    { label: "반", value: className },
    { label: "기간", value: periodLong(report.period) },
    { label: "과제", value: homeworkMeta },
  ]);
  const { calFold, caps } = paperFit(calendarRows(report), {
    metaLines,
    rounds: Math.min(rounds.length, 6),
    types: Math.min(lines.length, 12),
    exams: exams.length,
    sentences: Math.min(report.replayed.length, 4),
  });
  const calRows = calFold.shown;
  const roundRows = paperRounds(rounds, caps.rounds);
  const types = paperTypes(lines, caps.types);
  const examText = paperExams(exams, caps.exams);
  const marks = passMarks(report);
  const missing = reportMissing(report);
  const days = report.days;
  const hasToday = days.some((d) => !d.counted);
  // 점 그래프는 셈에 든 날만(오늘은 내일부터 — feature.md §0 51)
  const dotDays = days.filter((d) => d.counted);
  const plays = rounds.reduce((n, r) => n + r.sentencePlays, 0);
  const dotH = 62;
  const y = (score: number) =>
    (Math.max(0, Math.min(100, score) - 50) * dotH) / 50;
  const trimmed = note.trim();

  return (
    <article
      className={p.a4}
      aria-label={`${report.student.name} A4 리포트`}
      data-meta-lines={metaLines}
      data-budget={`${caps.rounds}/${caps.types}/${Number.isFinite(caps.exams) ? caps.exams : "-"}/${caps.sentences}`}
    >
      <header className={p.ah}>
        <p className={p.k}>{report.branchName ?? "오늘의 영어"}</p>
        <h2>영어 듣기 과제 리포트</h2>
        <div className={p.meta}>
          <span>
            <b>학생</b>
            {report.student.name}
          </span>
          <span>
            <b>반</b>
            {className}
          </span>
          <span>
            <b>기간</b>
            {periodLong(report.period)}
          </span>
          <span>
            <b>과제</b>
            {homeworkMeta}
          </span>
        </div>
      </header>

      <div className={p.anums}>
        {nums.map((n) => (
          <div key={n.label}>
            <p>{n.label}</p>
            <strong>{n.value}</strong>
            <span>{n.sub}</span>
          </div>
        ))}
      </div>

      <section>
        <h3>
          과제한 날{" "}
          <small>
            ○ 다 함 · △ 일부 · 늦 기한 뒤 7일 안에 함 · X 안 함
            {hasToday ? " · 점선 칸 = 오늘(아직 셈 전)" : ""}
          </small>
        </h3>
        {days.length ? (
          <table className={p.cal}>
            <tbody>
              {calFold.more ? (
                <tr className={p.calHw} data-cal-more="">
                  <th colSpan={25}>
                    외 {calFold.more}건 — 앞 과제의 날은 검사표에서
                  </th>
                </tr>
              ) : null}
              {calRows.map((row) => (
                <Fragment key={row.key}>
                  {row.label ? (
                    <tr className={p.calHw}>
                      <th colSpan={25}>{row.label}</th>
                    </tr>
                  ) : null}
                  <tr data-cal-row="">
                    <th>{row.head}</th>
                    <DayCells days={row.days} />
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={p.none}>이 기간에 과제 날이 없습니다.</p>
        )}
      </section>

      <div className={p.two}>
        <section>
          <h3>
            회차별{" "}
            <small>
              {kindsFlow(rounds.flatMap((r) => (r.kind ? [r.kind] : [])))}
            </small>
          </h3>
          <table className={p.art}>
            <thead>
              <tr>
                <th>회차</th>
                <th>푼 문항</th>
                <th>한 번에</th>
                <th>다시 들음</th>
                <th>받아쓰기</th>
              </tr>
            </thead>
            <tbody>
              {roundRows.map((r) => (
                <tr key={r.setId}>
                  <td>
                    {r.title} <span>{r.kindLabel}</span>
                    {r.open ? <em>진행 중</em> : null}
                  </td>
                  <td>{r.done}</td>
                  <td>
                    <b>{r.firstTryCorrect}</b>
                  </td>
                  <td>{missing.relisten ? "—" : r.sentencePlays}</td>
                  <td>{r.averageScore ?? "—"}</td>
                </tr>
              ))}
              <tr className={p.tot}>
                <td>합계</td>
                <td>{h.itemsDone}</td>
                <td>
                  <b>{h.firstTryCorrect}</b>
                </td>
                <td>{missing.relisten ? "—" : plays}</td>
                <td>{h.averageScore ?? "—"}</td>
              </tr>
            </tbody>
          </table>
        </section>
        <section>
          <h3>
            유형별 한 번에 맞힘{" "}
            <small>{cut === null ? "" : `빈 막대 = 낮음 · ${cut}% 이하`}</small>
          </h3>
          <div className={p.aty}>
            {types.shown.map((l) => (
              <div key={l.type} data-weak={l.weak ? "" : undefined}>
                <span>{l.label}</span>
                <span className={p.b}>
                  <i style={{ width: `${l.rate}%` }} />
                </span>
                <b>
                  {l.correct}/{l.done}
                </b>
                <em>{l.rate}%</em>
                <u>{l.weak ? "낮음" : ""}</u>
              </div>
            ))}
            {types.rest ? (
              <p className={p.rest}>
                그 밖 {types.rest}유형 — 옆 창에서 봅니다
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <div className={p.two}>
        <section>
          <h3>
            받아쓰기 점수{" "}
            {missing.dictation ? null : (
              <small>
                과제 날마다 · 점선 = 합격선 {marks.join(" · ") || 70} · 세로 50
                ~ 100
              </small>
            )}
          </h3>
          {missing.dictation ? (
            <p className={p.none}>{NO_DICTATION}</p>
          ) : (
            <>
              <div className={p.adict} style={{ height: dotH }}>
                {(marks.length ? marks : [70]).map((m) => (
                  <span
                    key={m}
                    className={p.cut}
                    data-pass-mark={m}
                    style={{ bottom: y(m) }}
                  />
                ))}
                {dotDays.map((d) => (
                  <i key={`${d.homeworkId}-${d.date}`} data-dict-day={d.date}>
                    {d.dictationScore === null ? null : (
                      // 찬 점 = 서버가 «첫 번 합격»으로 센 날만(화면이 점수로 다시 판정하지 않는다 — 검토 F2)
                      <b
                        data-no={d.pass === "first" ? undefined : ""}
                        style={{ bottom: y(d.dictationScore) }}
                      />
                    )}
                  </i>
                ))}
              </div>
              <div className={p.adx}>
                <span>{dotDays[0] ? md(dotDays[0].date) : ""}</span>
                <span>
                  빈 자리 = 받아쓰기 없음(처음에 다 맞힌 날 · 안 한 날)
                </span>
                <span>{dotDays.at(-1) ? md(dotDays.at(-1)!.date) : ""}</span>
              </div>
            </>
          )}
        </section>
        <section>
          <h3>
            실전 모드{" "}
            <small>{examNote(report, "20문항을 한 번에 · 100점")}</small>
          </h3>
          {exams.length ? (
            <>
              <div className={p.aband}>
                {exams.map((e, i) => (
                  <span
                    key={e.key}
                    data-last={i === exams.length - 1 ? "" : undefined}
                    style={{ left: `${e.score}%` }}
                  />
                ))}
              </div>
              <div className={p.abl}>
                <span>0</span>
                <span>50</span>
                <span>100</span>
              </div>
              <p className={p.abt}>
                {examText.earlier ? (
                  <span data-exams-earlier="">
                    ○ 그 앞 {examText.earlier}번 — 띠의 점
                  </span>
                ) : null}
                {examText.shown.map((e, i) => (
                  <span key={e.key}>
                    {i === examText.shown.length - 1 ? "●" : "○"} {md(e.date)}{" "}
                    <b>{e.score}점</b> · {e.title}
                  </span>
                ))}
              </p>
            </>
          ) : (
            <p className={p.none}>이 기간에 실전 모드 기록이 없습니다.</p>
          )}
        </section>
      </div>

      <section>
        <h3>가장 많이 다시 들은 문장</h3>
        {report.replayed.length ? (
          <div className={p.asent}>
            {report.replayed.slice(0, caps.sentences).map((r) => {
              const set = sets.find((x) => x.setId === r.setId);
              return (
                <div key={`${r.itemId}-${r.sentence}-${r.date}`}>
                  <span className={p.en}>{r.en ?? "—"}</span>
                  <span className={p.ty}>
                    {typeLabel(r.type)}
                    {set
                      ? ` · ${set.year} ${set.round}회 ${set.kind === "original" ? "실제" : KIND_LONG[set.kind]} ${r.number ?? ""}번`
                      : r.title
                        ? ` · ${shortTitle(r.title)} ${r.number ?? ""}번`
                        : ""}
                  </span>
                  <b>{r.plays}회</b>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={p.none}>
            {missing.relisten
              ? NO_RELISTEN
              : "이 기간에 다시 들은 문장이 없습니다."}
          </p>
        )}
      </section>

      <section className={`${p.anote} ${trimmed ? "" : p.blank}`}>
        <h3>선생님 한마디</h3>
        {trimmed ? (
          <p>{trimmed}</p>
        ) : (
          <div className={p.rules}>
            {[0, 1, 2, 3].map((k) => (
              <i key={k} data-rule="" />
            ))}
          </div>
        )}
      </section>

      <footer className={p.afoot}>
        <span>
          한 번에 맞힘 = 처음 고른 답이 맞은 문항 ÷ 푼 문항 · 수행률은 늦게 한
          날을 넣어 셈 ·{" "}
          {withExam && missing.dictation
            ? "합격선 이상 = 점수가 합격선 이상인 날 ÷ 끝낸 날"
            : "받아쓰기 합격률 = 그날 첫 점수 평균이 합격선 이상인 날 ÷ 받아쓰기 한 날"}{" "}
          · 유형 «낮음» = 전체 한 번에 맞힘보다 10 이상 낮음
        </span>
        <span>{printedOn} · 1 / 1</span>
      </footer>
    </article>
  );
}

function DayCells({ days }: { days: StudentReport["days"] }) {
  return (
    <>
      {days.map((d) => {
        const glyph = d.mark ? glyphOf(d.mark, d.late) : null;
        return (
          <td
            key={`${d.homeworkId}-${d.date}`}
            data-cal-day={d.date}
            data-today={d.counted ? undefined : ""}
          >
            <span className={p.s} data-mark={glyph ?? undefined}>
              {glyph ? GLYPH[glyph] : ""}
            </span>
            <i>{Number(d.date.slice(8))}</i>
          </td>
        );
      })}
    </>
  );
}
