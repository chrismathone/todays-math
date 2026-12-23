"use client";

/**
 * 검사표(final-2) — 반 · 달 · 칸 ○ △ 늦 X · 한 번에 맞힘 · 수행률 · 합격률 · 반 합계 줄 · 안 한 학생 띠.
 * 칸을 누르면 그날 기록 작은 창(final-3), 이름을 누르면 학생 리포트 옆 창(final-4), [반 전체 A4](final-8).
 * 숫자는 서버(`GET homeworks/{id}/check`)가 센 것 그대로다. 화면이 세는 것은 «반 · 한 학생» 줄의 날마다 다 한 수뿐이다.
 */
import { practiceRelistens } from "@/contracts/listeningPracticeSteps.contract";
import { useRef, useState } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  isoWeekday,
  monthRange,
  type CatalogSetSummary,
} from "@/lib/english/listening/practice/homework";
import {
  homeworkHeadline,
  lateWindow,
  md,
  monthNumber,
  monthOf,
  mdw,
  percentText,
  scoreText,
  nextMonth,
  previousMonth,
  weekdayOf,
} from "./model";
import { DayPopover } from "./DayPopover";
import {
  GLYPH,
  Icon,
  MARK_TEXT,
  glyphOf,
  useLoaded,
  type GlyphMark,
} from "./parts";
import {
  type CheckRow,
  type CheckSheet,
  type ClassOption,
  type HomeworkDetail,
  type HomeworkSummary,
  type PreviewSetSummary,
  type TeacherPracticeSource,
} from "./source";
import s from "./practiceTeacher.module.css";

/** 숙제의 대상 이름 — «중2 화목반» · 반 밖 학생은 이름 */
export function homeworkTarget(
  detail: HomeworkDetail | undefined,
  classes: readonly ClassOption[],
) {
  if (!detail) return { name: "과제", count: 0 };
  const classIds = [
    ...new Set(detail.students.map((st) => st.classId).filter(Boolean)),
  ] as string[];
  const names = classIds.map(
    (id) => classes.find((c) => c.id === id)?.name ?? "반",
  );
  const loose = detail.students
    .filter((st) => !st.classId)
    .map((st) => st.name);
  return {
    name: [...names, ...loose].join(" · ") || "학생",
    count: detail.students.length,
  };
}

export function CheckSheetTab({
  source,
  homeworks,
  details,
  classes,
  sets,
  catalog,
  today,
  homeworkId,
  onSelectHomework,
  onOpenStudent,
  onClassA4,
  onPrintSheet,
  a4Ref,
  refresh = 0,
}: {
  a4Ref?: React.RefObject<HTMLButtonElement | null>;
  /** 바뀌면 열린 검사표를 다시 읽는다(창에 돌아옴 · 탭 다시 열기 — 지금 표는 새 표가 올 때까지 그대로) */
  refresh?: number;
  source: TeacherPracticeSource;
  homeworks: readonly HomeworkSummary[];
  details: ReadonlyMap<string, HomeworkDetail>;
  classes: readonly ClassOption[];
  sets: readonly PreviewSetSummary[];
  catalog: readonly CatalogSetSummary[];
  today: string;
  homeworkId: string | null;
  onSelectHomework: (id: string) => void;
  onOpenStudent: (
    student: { id: string; name: string },
    homeworkId: string,
  ) => void;
  onClassA4: (
    homeworkId: string,
    students: { id: string; name: string }[],
  ) => void;
  onPrintSheet: (
    sheet: CheckSheet,
    title: string,
    headline: string,
    /** 배정일 — 그 앞 날은 검사표에 날짜도 적지 않는다(원장님 2026-12-23) */
    startDate: string,
  ) => void;
}) {
  const current = monthOf(today);
  const [month, setMonth] = useState(current);
  const [picking, setPicking] = useState(false);
  const pickRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [pop, setPop] = useState<{
    /** 연 검사표의 열쇠 — 숙제 · 달이 바뀌면 칸 창은 저절로 닫힌다 */
    sheetKey: string;
    studentId: string;
    name: string;
    date: string;
    position: { left: number; top: number };
    opener: HTMLButtonElement;
  } | null>(null);

  const homework = homeworks.find((h) => h.homeworkId === homeworkId) ?? null;
  const detail = homework ? details.get(homework.homeworkId) : undefined;
  const target = homeworkTarget(detail, classes);

  const sheetKey = homeworkId ? `${homeworkId}|${month}` : null;
  const sheetQ = useLoaded(
    sheetKey,
    (signal) => source.check(homeworkId!, month, signal),
    refresh,
  );
  // 띠(지난 숙제를 안 한 학생)는 늘 이번 달 것으로
  const nowQ = useLoaded(
    homeworkId && month !== current ? `${homeworkId}|${current}` : null,
    (signal) => source.check(homeworkId!, current, signal),
    refresh,
  );
  const sheet = sheetQ.value;
  const now = nowQ.value;
  const error = sheetQ.error;
  // 이번 달에 지난 숙제 날이 아직 없으면(달 첫날들) 띠는 지난달의 마지막 숙제 날로 — 늦게 낼 기한이 달을 넘는다(검토 F5)
  const thisMonth = month === current ? sheet : now;
  const lastMonth = previousMonth(current);
  const needLast = !!thisMonth && thisMonth.lastDue === null;
  const lastQ = useLoaded(
    homeworkId && needLast && month !== lastMonth
      ? `${homeworkId}|${lastMonth}`
      : null,
    (signal) => source.check(homeworkId!, lastMonth, signal),
    refresh,
  );
  const open = pop && pop.sheetKey === sheetKey ? pop : null;
  const dayQ = useLoaded(
    open && homeworkId ? `${homeworkId}|${open.studentId}|${open.date}` : null,
    (signal) => source.day(homeworkId!, open!.studentId, open!.date, signal),
  );
  const day = { record: dayQ.value, loading: dayQ.loading, error: dayQ.error };

  if (!homeworks.length)
    return (
      <p className={s.loading}>
        출제한 과제가 없습니다. «과제» 탭에서 출제하세요.
      </p>
    );
  if (!homework) return null;

  const latest = needLast
    ? month === lastMonth
      ? sheet
      : lastQ.value
    : thisMonth;
  const lastDue = latest?.lastDue ?? null;
  const missed = (lastDue?.missedStudentIds ?? [])
    .map((id) => latest?.rows.find((r) => r.studentId === id))
    .filter((r): r is CheckRow => !!r);
  const notYet = thisMonth?.dates.includes(today)
    ? thisMonth.rows.filter(
        (r) => r.marks[today] === "open" || r.marks[today] === "partial",
      ).length
    : null;
  const lateRows = new Set(missed.map((r) => r.studentId));
  const withPass = homework.settings.dictationScope !== "none";
  const examMode = homework.mode === "exam";
  const headline = homeworkHeadline(homework, catalog);

  function openCell(row: CheckRow, date: string, el: HTMLButtonElement) {
    if (open && open.studentId === row.studentId && open.date === date) {
      setPop(null);
      return;
    }
    const area = areaRef.current?.getBoundingClientRect();
    const cell = el.getBoundingClientRect();
    // 시안의 자리(placePops) — 칸 오른쪽 10px, 넘치면 칸 왼쪽 · 위는 칸 위 56px(머리 줄이 칸과 나란하게)
    const width = Math.min(470, (area?.width ?? 470) - 16);
    let left = area ? cell.right - area.left + 10 : 0;
    if (area && left + width > area.width - 16)
      left = Math.max(8, cell.left - area.left - width - 10);
    const top = area ? Math.max(16, cell.top - area.top - 56) : 0;
    if (!sheetKey) return;
    setPop({
      sheetKey,
      studentId: row.studentId,
      name: row.name,
      date,
      position: { left, top },
      opener: el,
    });
  }
  function closePop() {
    const opener = open?.opener;
    setPop(null);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }

  return (
    <>
      <div className={s.tools}>
        <div className={s.classPick}>
          <b>{target.name}</b>
          <em>{target.count}명</em>
          <button
            ref={pickRef}
            type="button"
            className={`${s.btn} ${s.sm}`}
            onClick={() => setPicking(true)}
          >
            반 바꾸기
          </button>
        </div>
        {/* 달 이동 — 에이와 출석부와 같은 꼴: 앞뒤 화살표, 가운데를 누르면 이번 달(원장님 2026-12-23) */}
        <div role="group" aria-label="달" className={`${s.seg} ${s.monthNav}`}>
          <button
            type="button"
            className={s.segItem}
            aria-label="이전 달"
            onClick={() => setMonth(previousMonth(month))}
          >
            ‹
          </button>
          <button
            type="button"
            className={s.segItem}
            aria-pressed={month === current}
            title="이번 달로"
            onClick={() => setMonth(current)}
          >
            {Number(month.slice(0, 4))}년 {monthNumber(month)}월
          </button>
          <button
            type="button"
            className={s.segItem}
            aria-label="다음 달"
            onClick={() => setMonth(nextMonth(month))}
          >
            ›
          </button>
        </div>
        <span className={s.summary}>{headline}</span>
        <div className={s.toolsEnd}>
          <button
            type="button"
            className={s.btn}
            disabled={!sheet}
            onClick={() =>
              sheet &&
              onPrintSheet(
                sheet,
                `${target.name} · ${monthNumber(month)}월 과제 검사표`,
                headline,
                homework.settings.startDate,
              )
            }
          >
            <Icon name="print" />
            인쇄하기
          </button>
          <button
            ref={a4Ref}
            type="button"
            className={s.btn}
            disabled={!sheet}
            onClick={() =>
              sheet &&
              onClassA4(
                homework.homeworkId,
                sheet.rows.map((r) => ({ id: r.studentId, name: r.name })),
              )
            }
          >
            반별 리포트
          </button>
        </div>
      </div>

      {lastDue && missed.length ? (
        <section className={s.banner} aria-label="지난 과제">
          <b>
            지난 과제({md(lastDue.date)} {weekdayOf(lastDue.date)})를 안 한 학생{" "}
            {missed.length}명
          </b>
          {missed.map((r) => (
            <button
              key={r.studentId}
              type="button"
              className={s.chip}
              onClick={() =>
                onOpenStudent(
                  { id: r.studentId, name: r.name },
                  homework.homeworkId,
                )
              }
            >
              {r.name}
            </button>
          ))}
          <span className={s.bannerEnd}>
            {lateWindow(lastDue.date, today).open
              ? `${md(lateWindow(lastDue.date, today).until)} 까지 늦게 낼 수 있음`
              : "늦게 낼 기한이 지났음"}
            {notYet !== null ? ` · 오늘(${md(today)}) 아직 ${notYet}명` : ""}
          </span>
        </section>
      ) : null}

      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      {!sheet && !error ? (
        <p className={s.loading}>검사표를 읽는 중입니다.</p>
      ) : null}
      {sheet ? (
        <div ref={areaRef} style={{ position: "relative" }}>
          <CheckGrid
            sheet={sheet}
            startDate={homework.settings.startDate}
            withPass={withPass}
            lateRows={lateRows}
            picked={
              open ? { studentId: open.studentId, date: open.date } : null
            }
            onCell={openCell}
            onName={(row) =>
              onOpenStudent(
                { id: row.studentId, name: row.name },
                homework.homeworkId,
              )
            }
          />
          {open ? (
            <DayPopover
              name={open.name}
              date={open.date}
              record={day.record}
              loading={day.loading}
              error={day.error}
              sets={sets}
              cellGlyph={(() => {
                const row = sheet.rows.find(
                  (r) => r.studentId === open.studentId,
                );
                const mark = row?.marks[open.date] ?? null;
                return mark
                  ? glyphOf(
                      mark,
                      !!row?.late[open.date],
                      examDayOf(row, open.date),
                    )
                  : null;
              })()}
              passMark={homework.settings.passMark}
              dictationScope={homework.settings.dictationScope}
              relisten={
                !examMode && practiceRelistens(homework.steps) !== false
              }
              today={today}
              position={open.position}
              onClose={closePop}
            />
          ) : null}
          <div className={s.sheetFoot}>
            <div className={s.legend}>
              {(examMode
                ? (["done", "doing", "late", "missed"] as const)
                : (["done", "partial", "late", "missed"] as const)
              ).map((m) => (
                <span key={m}>
                  <span className={s.s} data-mark={m} aria-hidden="true">
                    {GLYPH[m]}
                  </span>
                  {m === "late" ? "늦게 함(기한 뒤 7일 안)" : MARK_TEXT[m]}
                </span>
              ))}
              <span>칸을 누르면 그날 기록 · 이름을 누르면 학생 리포트</span>
            </div>
            <p className={s.formula}>
              {sheetFormula(sheet)}
              {withPass || examMode
                ? ""
                : " · 받아쓰기가 없는 과제라 합격률 칸이 없습니다"}
            </p>
          </div>
        </div>
      ) : null}

      {picking ? (
        <PickerDialog
          title="반 고르기"
          size="fit"
          onClose={() => setPicking(false)}
          returnFocus={pickRef}
        >
          <div className={`${s.root} ${s.pickerList}`} style={{ border: 0 }}>
            {homeworks.map((h) => {
              const t = homeworkTarget(details.get(h.homeworkId), classes);
              return (
                <button
                  key={h.homeworkId}
                  type="button"
                  className={s.cls}
                  aria-pressed={h.homeworkId === homeworkId}
                  onClick={() => {
                    onSelectHomework(h.homeworkId);
                    setPicking(false);
                  }}
                >
                  {t.name} · {t.count}명
                  <span>
                    {homeworkHeadline(h, catalog)} · {md(h.settings.startDate)}{" "}
                    ~ {md(h.settings.endDate)}
                    {h.cancelledAt
                      ? " · 취소함"
                      : h.settings.endDate < today
                        ? " · 끝남"
                        : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </PickerDialog>
      ) : null}
    </>
  );
}

export const FORMULA =
  "한 번에 맞힘 = 처음 고른 답이 맞은 문항 ÷ 푼 문항 · 수행률 = 한 날(늦게 포함) ÷ 과제 날 · 합격률 = 그날 첫 점수 평균이 합격선 이상인 날 ÷ 받아쓰기 한 날";

/** 검사표 아래(인쇄는 위)의 셈 설명 — «실전처럼» 낸 과제는 받아쓰기 합격률 대신 점수 */
export const sheetFormula = (sheet: CheckSheet) =>
  sheet.mode === "exam"
    ? `${FORMULA.split(" · ").slice(0, 2).join(" · ")} · 평균 점수 = 끝낸 판의 점수(100점) 평균 · 칸 아래 숫자 = 그날 점수(붉은 것 = 합격선 ${sheet.passMark} 미달)`
    : FORMULA;
const examDayOf = (row: CheckRow | undefined, date: string) =>
  row?.exam?.days.find((d) => d.date === date);

/** 검사표 표 — 화면(칸 · 이름이 단추)과 인쇄(글자만)가 같이 쓴다 */
export function CheckGrid({
  sheet,
  startDate,
  withPass,
  lateRows,
  picked = null,
  onCell,
  onName,
}: {
  sheet: CheckSheet;
  /** 배정일 — 그 앞 날은 날짜도 적지 않고 막힌 칸으로(원장님 2026-12-23 «배정일 이전은 완전한 비활성화 · 날짜 자체를 표시하지 않는다») */
  startDate?: string;
  withPass: boolean;
  lateRows: ReadonlySet<string>;
  picked?: { studentId: string; date: string } | null;
  onCell?: (row: CheckRow, date: string, el: HTMLButtonElement) => void;
  onName?: (row: CheckRow) => void;
}) {
  const interactive = !!onCell;
  /** 달의 날 수와 상관없이 늘 31칸(에이와 출석부처럼 — 원장님 2026-12-23) — 없는 날은 null 로 빈 칸 */
  const homeworkDays = new Set(sheet.dates);
  const last = Number(monthRange(sheet.month).to.slice(8));
  const allDays = Array.from({ length: 31 }, (_, i) =>
    i < last ? `${sheet.month}-${String(i + 1).padStart(2, "0")}` : null,
  );
  /** 배정일 앞 날 수 — 그 날들은 없는 것처럼 한 덩어리로 합쳐 가운데 «배정 전»만(날짜도 적지 않는다) */
  const preCount = startDate
    ? allDays.filter((d) => d !== null && d < startDate).length
    : 0;
  const days = allDays;
  const shown = allDays.map((date, i) => ({ date, i })).slice(preCount);
  const preBlock = (first: boolean) =>
    preCount && first ? (
      <td
        colSpan={preCount}
        rowSpan={sheet.rows.length + 1}
        className={s.preBlock}
      >
        배정 전
      </td>
    ) : null;
  const dayClass = (date: string | null) =>
    `${s.dc} ${
      date === null
        ? s.noDay
        : homeworkDays.has(date)
          ? s.hwDay
          : isoWeekday(date) > 5
            ? s.we
            : ""
    }`;
  const doneOn = (date: string) =>
    sheet.rows.filter((r) => r.marks[date] === "done").length;
  const past = (date: string) => sheet.rows.some((r) => r.marks[date]);
  const examMode = sheet.mode === "exam";
  return (
    <div className={s.gridWrap}>
      <table className={s.grid} aria-label="검사표">
        {/* 칸 너비는 여기서만 정한다(표가 fixed) — 달을 넘겨도 같은 자리에 선다 */}
        <colgroup>
          <col className={s.colName} />
          {days.map((_, i) => (
            <col key={i} />
          ))}
          <col className={s.colRate1} />
          <col className={s.colRate} />
          {withPass || examMode ? <col className={s.colRate} /> : null}
        </colgroup>
        <thead>
          <tr>
            <th className={s.nmH} scope="col">
              학생 · {sheet.rows.length}
            </th>
            {preCount ? (
              <td colSpan={preCount} className={s.preHead} aria-hidden="true" />
            ) : null}
            {shown.map(({ date, i }) =>
              date ? (
                <th
                  key={i}
                  className={dayClass(date)}
                  scope="col"
                  data-homework={homeworkDays.has(date) ? "" : undefined}
                >
                  <b>{i + 1}</b>
                  {weekdayOf(date)}
                </th>
              ) : (
                <td key={i} className={dayClass(date)} aria-hidden="true" />
              ),
            )}
            <th className={`${s.m} ${s.m1}`} scope="col">
              한 번에 맞힘
            </th>
            <th className={s.m} scope="col">
              수행률
            </th>
            {withPass || examMode ? (
              <th className={s.m} scope="col">
                {examMode ? "평균 점수" : "합격률"}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {sheet.rows.map((row, rowIndex) => (
            <tr
              key={row.studentId}
              className={lateRows.has(row.studentId) ? s.late : undefined}
            >
              <th scope="row" className={s.nm}>
                {onName ? (
                  <button
                    type="button"
                    className={s.nmBtn}
                    onClick={() => onName(row)}
                  >
                    {row.name}
                  </button>
                ) : (
                  row.name
                )}
              </th>
              {preBlock(rowIndex === 0)}
              {shown.map(({ date, i }) => {
                if (!date || !homeworkDays.has(date))
                  return <td key={i} className={dayClass(date)} />;
                const mark = row.marks[date] ?? null;
                const exam = examDayOf(row, date);
                const glyph: GlyphMark | null = mark
                  ? glyphOf(mark, !!row.late[date], exam)
                  : null;
                const score = exam?.finished ? exam.score : null;
                return (
                  <td key={i} className={dayClass(date)}>
                    {glyph ? (
                      interactive ? (
                        <button
                          type="button"
                          className={s.s}
                          data-mark={glyph}
                          aria-label={`${row.name} ${mdw(date)} ${MARK_TEXT[glyph]}${score === null ? "" : ` ${score}점`}`}
                          aria-expanded={
                            picked?.studentId === row.studentId &&
                            picked.date === date
                          }
                          onClick={(e) => onCell!(row, date, e.currentTarget)}
                        >
                          {GLYPH[glyph]}
                        </button>
                      ) : (
                        <span className={s.s} data-mark={glyph}>
                          {GLYPH[glyph]}
                        </span>
                      )
                    ) : null}
                    {score === null ? null : (
                      <small
                        className={s.dayScore}
                        data-below={exam?.passed ? undefined : ""}
                      >
                        {score}
                      </small>
                    )}
                  </td>
                );
              })}
              <td className={`${s.m} ${s.m1}`}>
                <b>{percentText(row.firstTryRate)}</b>
                <small>
                  {row.firstTryCorrect}/{row.itemsDone}
                </small>
              </td>
              <td className={s.m}>{percentText(row.performanceRate)}</td>
              {examMode ? (
                <td className={s.m}>{scoreText(row.exam?.average)}</td>
              ) : withPass ? (
                <td className={s.m}>{percentText(row.passRate)}</td>
              ) : null}
            </tr>
          ))}
          <tr className={s.sum}>
            <th scope="row" className={s.nm}>
              반 · 한 학생
            </th>
            {preBlock(sheet.rows.length === 0)}
            {shown.map(({ date, i }) => (
              <td key={i} className={dayClass(date)}>
                {date && past(date) ? doneOn(date) : ""}
              </td>
            ))}
            <td className={`${s.m} ${s.m1}`}>
              평균 {percentText(sheet.totals.firstTryRate)}
            </td>
            <td className={s.m}>{percentText(sheet.totals.performanceRate)}</td>
            {examMode ? (
              <td className={s.m}>{scoreText(sheet.totals.examAverage)}</td>
            ) : withPass ? (
              <td className={s.m}>{percentText(sheet.totals.passRate)}</td>
            ) : null}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
