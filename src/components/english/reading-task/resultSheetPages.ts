/**
 * 지문 과제 반별 결과 지면(세로 A4)의 셈 — 과제 상세 하나를 장의 목록으로 나눈다. 순수 함수다.
 * 시안: docs/design/mockups/english-reading-result-sheet-wire-20261223.html «가. 학생 줄».
 *
 * 점수 · 평균 · 상태는 여기서 다시 세지 않는다. 화면과 같은 함수(`model.ts`)의 답을 쓰고, 화면에 없는 것(목표 도달 수 · 1차와
 * 최고의 반 평균 · 1차에서 최근까지의 점)만 더한다.
 *
 * 한 장에 몇 명이 드는지는 어림한 높이로 정한다. 지면이 `overflow: hidden` 이라 넘친 몫은 말없이 잘린다 — `SHEET_PX` 는
 * Chromium 에서 제품 글꼴로 잰 값이고, 글이 길어 줄이 늘면 그만큼 덜 싣는다. `resultSheet.module.css` 의 크기를 바꾸면 다시 잰다.
 *
 * 🔴 파일 이름을 `resultSheet.ts` 로 두지 않는다 — 대소문자를 안 가리는 디스크(이 맥)에서 `./ResultSheet` 가 이 파일로 풀린다.
 */
import { noteCharEm, noteParagraphLines } from "@/lib/examReport/v2Note";

import {
  groupCountText,
  NO_NAME,
  resultGroups,
  resultSummaryText,
  targetResult,
  type ReadingTargetResult,
} from "./model";
import type { ReadingTarget, ReadingTaskDetail } from "./source";

/** 지면의 높이(px) — 안쪽 273mm 와 덩이마다의 높이 */
export const SHEET_PX = {
  inner: 1031,
  /** 덩이 사이 */
  gap: 15,
  /** 머리 — 반 이름과 과제 제목의 줄을 뺀 몫 */
  head: 69,
  classLine: 32.4,
  titleLine: 19.3,
  numbers: 74,
  /** 표 머리와 아래의 점 풀이 한 줄 */
  table: 52,
  row: 30,
  average: 28,
  memo: 70,
  foot: 22,
} as const;
/** 긴 이름 — 작은 글자 두 줄까지는 줄 높이 안에 든다 */
const NAME = { px: 68, font: 14, smallFont: 11, smallLine: 13.75 };
/** 마지막 장에 이보다 적게 남기지 않는다 */
const LAST_ROWS = 3;
/** 메모 칸 — 글과 테두리의 몫, 손으로 쓸 줄의 간격, 줄의 수(시안) */
const MEMO = { chrome: 46, line: 22, lines: 4 };

export interface ResultSheetRow {
  key: string;
  name: string;
  /** 이름이 한 줄에 안 들면 작은 글자로 접는다 — 1 이면 제 크기 */
  nameLines: number;
  removed: boolean;
  result: ReadingTargetResult;
  /** 1차와 최근 점수 — 낸 차수가 없으면 null */
  dots: { first: number; last: number } | null;
}
export interface ResultSheetNumbers {
  submitted: number;
  /** 받는 학생 — 대상에서 뺀 학생은 들지 않는다 */
  live: number;
  untouched: number;
  solving: number;
  average: number | null;
  provisional: boolean;
  /** 목표 점수가 없는 과제면 null */
  reached: number | null;
  pending: number;
  pendingStudents: number;
}
export interface ResultSheetPage {
  key: string;
  title: string;
  people: string;
  /** 이 반의 몇째 장 */
  part: number;
  /** 전체에서 몇째 장 */
  no: number;
  of: number;
  /** 머리 수치 — 그 반의 첫 장에만 */
  numbers: ResultSheetNumbers | null;
  rows: ResultSheetRow[];
  /** 반 평균 줄과 메모 칸 — 그 반의 마지막 장에만 */
  closing: {
    first: number | null;
    best: number | null;
    last: number | null;
    memoLines: number;
  } | null;
  /** 어림한 높이(메모 칸은 가장 낮을 때) */
  heightPx: number;
}

const widthEm = (text: string) =>
  [...text].reduce((sum, ch) => sum + noteCharEm(ch), 0);
/** 폭 표는 보통 굵기의 것이다 — 굵은 글은 넓게 본다 */
const linesIn = (text: string, px: number, font: number, wider: number) =>
  noteParagraphLines(text, px / font / wider);

const average = (scores: readonly number[]) =>
  scores.length
    ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
    : null;

const SUMMARY =
  /^제출 (\d+) \/ (\d+)명 · 평균 (?:—|(\d+)점(\(잠정 포함\))?) · 판정 대기 (\d+)$/;

/** 화면의 요약 한 줄을 그대로 읽는다 — 같은 셈을 두 벌로 두지 않으려고. 꼴이 바뀌면 던진다(틀린 수를 찍지 않는다) */
function summaryOf(targets: readonly ReadingTarget[]) {
  const text = resultSummaryText(targets);
  const read = SUMMARY.exec(text);
  if (!read) throw new Error(`반별 결과의 요약을 읽을 수 없습니다: ${text}`);
  return {
    submitted: Number(read[1]),
    live: Number(read[2]),
    average: read[3] === undefined ? null : Number(read[3]),
    provisional: read[4] !== undefined,
    pending: Number(read[5]),
  };
}

function rowOf(target: ReadingTarget, passMark: number | null): ResultSheetRow {
  const result = targetResult(target, passMark);
  const name = target.name ?? NO_NAME;
  return {
    key: target.studentId,
    name,
    nameLines:
      widthEm(name) * NAME.font * 1.06 <= NAME.px
        ? 1
        : Math.max(2, linesIn(name, NAME.px, NAME.smallFont, 1.06)),
    removed: target.revokedAt !== null,
    result,
    dots: result.last && {
      first: (result.first ?? result.last).score,
      last: result.last.score,
    },
  };
}
const rowPx = ({ nameLines }: ResultSheetRow) =>
  Math.max(SHEET_PX.row, nameLines * NAME.smallLine + 2);

export function resultSheets(
  task: Pick<ReadingTaskDetail, "title" | "rules" | "targets">,
): ResultSheetPage[] {
  const { passMark } = task.rules;
  const titlePx = linesIn(task.title, 680, 13.3, 1.08) * SHEET_PX.titleLine;

  const pages = resultGroups(task.targets).flatMap((group) => {
    const rows = group.targets.map((target) => rowOf(target, passMark));
    const live = rows.filter((row) => !row.removed);
    const done = live.filter((row) => row.result.last);
    const summary = summaryOf(group.targets);
    const numbers: ResultSheetNumbers = {
      ...summary,
      untouched: live.filter((row) => !row.result.tries).length,
      solving: live.filter((row) => row.result.tries && !row.result.last)
        .length,
      reached:
        passMark === null
          ? null
          : done.filter((row) => row.result.last!.score >= passMark).length,
      pendingStudents: live.filter((row) => row.result.pending).length,
    };
    const scores = (pick: "first" | "best") =>
      average(
        done.flatMap(({ result }) =>
          result[pick] ? [result[pick].score] : [],
        ),
      );
    // 옆에 «(이어서)»가 설 자리를 남기고, 명조라 폭 표보다 넓게 본다 — 적게 어림하면 꼬리말이 잘린다
    const headPx =
      SHEET_PX.head +
      titlePx +
      linesIn(group.title, 680 - 56, 24, 1.14) * SHEET_PX.classLine;

    const out: Omit<ResultSheetPage, "no" | "of">[] = [];
    let rest = rows;
    for (let part = 1; ; part++) {
      const page = {
        key: `${group.key}-${part}`,
        title: group.title,
        people: groupCountText(group.targets),
        part,
        numbers: part === 1 ? numbers : null,
      };
      const basePx =
        headPx +
        (part === 1 ? SHEET_PX.gap + SHEET_PX.numbers : 0) +
        SHEET_PX.gap +
        SHEET_PX.table +
        SHEET_PX.gap +
        SHEET_PX.foot;
      const closingPx =
        basePx +
        rest.reduce((sum, row) => sum + rowPx(row), 0) +
        SHEET_PX.average +
        SHEET_PX.gap +
        SHEET_PX.memo;
      if (!rest.length || closingPx <= SHEET_PX.inner) {
        const memoPx = SHEET_PX.memo + Math.max(0, SHEET_PX.inner - closingPx);
        out.push({
          ...page,
          rows: rest,
          closing: {
            first: scores("first"),
            best: scores("best"),
            last: summary.average,
            memoLines: Math.min(
              MEMO.lines,
              Math.max(1, Math.floor((memoPx - MEMO.chrome) / MEMO.line)),
            ),
          },
          heightPx: closingPx,
        });
        return out;
      }
      let take = 0;
      let heightPx = basePx;
      while (
        take < rest.length - LAST_ROWS &&
        heightPx + rowPx(rest[take]!) <= SHEET_PX.inner
      )
        heightPx += rowPx(rest[take++]!);
      // 셋도 안 남았는데 못 담는 때(이름이 아주 길다) — 한 명씩이라도 나아간다
      if (!take) heightPx += rowPx(rest[take++]!);
      out.push({ ...page, rows: rest.slice(0, take), closing: null, heightPx });
      rest = rest.slice(take);
    }
  });
  return pages.map((page, index) => ({
    ...page,
    no: index + 1,
    of: pages.length,
  }));
}

/** 표 머리의 눈금 글(0 · 목표 · 100) — 폭 170px 에서 목표 글과 겹치는 끝은 뺀다 */
export const goalAxis = (goal: number | null) => ({
  zero: goal === null || goal >= 15,
  goal,
  hundred: goal === null || goal <= 82,
});
