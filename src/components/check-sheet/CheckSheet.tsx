"use client";

/**
 * 검사표 — 반 학생 × 한 달 31칸의 표 · 달 이동 · 칸을 누르면 뜨는 작은 창. 영어 듣기 과제(`CheckSheetTab`)에서 떼어 낸
 * 교사 화면의 공용 부품이다(원장님 2026-12-23 «관련해서는 모두 같은 함수를 사용해서 비슷하게 체크»).
 * 지금 쓰는 곳: 영어 듣기 «검사표» · 수학 «학습실». 무엇을 세는지는 쓰는 쪽이 정하고, 여기는 그리기만 한다.
 * 스타일(`checkSheet.module.css`)은 화면의 뿌리에 `s.root` 가 있어야 걸린다. 색은 작업실 토큰을 물려받는다.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import WorkspaceIcon from "@/components/unified/WorkspaceIcon";
import {
  isoWeekday,
  mdw,
  monthNumber,
  monthRange,
  nextMonth,
  previousMonth,
  weekdayOf,
} from "@/lib/calendarMonth";
import s from "./checkSheet.module.css";

export type CheckMark =
  "done" | "partial" | "missed" | "late" | "doing" | "open";
export const GLYPH: Record<CheckMark, string> = {
  done: "○",
  partial: "△",
  missed: "X",
  late: "늦",
  doing: "중",
  open: "·",
};

export function Icon({
  name,
  size = 16,
  flip = false,
}: {
  name: "print" | "close" | "chevron" | "search";
  size?: number;
  flip?: boolean;
}) {
  return (
    <span
      className={s.icon}
      style={{
        display: "inline-flex",
        transform: flip ? "rotate(180deg)" : undefined,
      }}
    >
      <WorkspaceIcon name={name} size={size} />
    </span>
  );
}

/**
 * 열쇠로 읽는 값 — 열쇠가 바뀌면 옛 값은 바로 «읽는 중»이 되고(효과 안에서 비우지 않는다), 다 읽으면 그 열쇠의 값만 보인다.
 * 열쇠는 읽을 것을 다 담는다(`null` 이면 읽지 않는다). 늦게 온 옛 응답은 버린다.
 */
export function useLoaded<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  /** 같은 열쇠를 다시 읽는다(창에 돌아옴 · 탭 다시 열기) — 새 값이 올 때까지 지금 값을 둔다 */
  refresh = 0,
  errorText: (error: unknown) => string = () =>
    "기록을 읽지 못했습니다. 다시 시도해 주세요.",
): { value: T | null; error: string; loading: boolean } {
  const [state, setState] = useState<{
    key: string;
    value: T | null;
    error: string;
  } | null>(null);
  useEffect(() => {
    if (key === null) return;
    const abort = new AbortController();
    load(abort.signal).then(
      (value) => {
        if (!abort.signal.aborted) setState({ key, value, error: "" });
      },
      (e: unknown) => {
        if (!abort.signal.aborted)
          setState({ key, value: null, error: errorText(e) });
      },
    );
    return () => abort.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열쇠가 읽을 것을 다 담는다
  }, [key, refresh]);
  const mine = key !== null && state?.key === key;
  return {
    value: mine ? state.value : null,
    error: mine ? state.error : "",
    loading: key !== null && !mine,
  };
}

/** 달 이동 — 에이와 출석부와 같은 꼴: 앞뒤 화살표, 가운데를 누르면 이번 달(원장님 2026-12-23) */
export function MonthNav({
  month,
  current,
  onChange,
}: {
  month: string;
  current: string;
  onChange: (month: string) => void;
}) {
  return (
    <div role="group" aria-label="달" className={`${s.seg} ${s.monthNav}`}>
      <button
        type="button"
        className={s.segItem}
        aria-label="이전 달"
        onClick={() => onChange(previousMonth(month))}
      >
        ‹
      </button>
      <button
        type="button"
        className={s.segItem}
        aria-pressed={month === current}
        title="이번 달로"
        onClick={() => onChange(current)}
      >
        {Number(month.slice(0, 4))}년 {monthNumber(month)}월
      </button>
      <button
        type="button"
        className={s.segItem}
        aria-label="다음 달"
        onClick={() => onChange(nextMonth(month))}
      >
        ›
      </button>
    </div>
  );
}

type OpenCell = {
  /** 연 검사표의 열쇠 — 반 · 달이 바뀌면 칸 창은 저절로 닫힌다 */
  scope: string;
  rowId: string;
  /** null 이면 이름을 누른 것 */
  date: string | null;
  position: { left: number; top: number };
  opener: HTMLButtonElement;
};

/** 칸 창 여닫기 — `areaRef` 는 표와 창을 함께 감싼 상자. 같은 칸을 다시 누르면 닫히고, 닫으면 초점이 칸으로 돌아간다. */
export function useCellPopover(scope: string | null) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<OpenCell | null>(null);
  const open = state && state.scope === scope ? state : null;
  function toggle(
    rowId: string,
    date: string | null,
    opener: HTMLButtonElement,
  ) {
    if (open && open.rowId === rowId && open.date === date) {
      setState(null);
      return;
    }
    if (!scope) return;
    const area = areaRef.current?.getBoundingClientRect();
    const cell = opener.getBoundingClientRect();
    // 시안의 자리(placePops) — 칸 오른쪽 10px, 넘치면 칸 왼쪽 · 위는 칸 위 56px(머리 줄이 칸과 나란하게)
    const width = Math.min(470, (area?.width ?? 470) - 16);
    let left = area ? cell.right - area.left + 10 : 0;
    if (area && left + width > area.width - 16)
      left = Math.max(8, cell.left - area.left - width - 10);
    const top = area ? Math.max(16, cell.top - area.top - 56) : 0;
    setState({ scope, rowId, date, position: { left, top }, opener });
  }
  function close() {
    setState(null);
    if (open?.opener.isConnected) open.opener.focus({ preventScroll: true });
  }
  return { areaRef, open, toggle, close };
}

/** 칸 창의 틀(470px) — 머리 · 닫기 · Esc · 읽는 중 · 못 읽음. 내용은 쓰는 쪽이 넣는다. */
export function CheckPopover({
  title,
  position,
  loading,
  error,
  onClose,
  children,
}: {
  title: string;
  position: { left: number; top: number };
  loading: boolean;
  error: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section
      role="dialog"
      aria-label={title}
      className={s.pop}
      style={{ left: position.left, top: position.top }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <header>
        <h3>{title}</h3>
        <button
          ref={closeRef}
          type="button"
          className={`${s.btn} ${s.xs}`}
          aria-label="닫기"
          onClick={onClose}
        >
          <Icon name="close" size={14} />
        </button>
      </header>
      <div className={s.popBody}>
        {loading ? (
          <p className={s.popLine}>그날 기록을 읽는 중입니다.</p>
        ) : error ? (
          <p className={s.popLine} role="alert">
            {error}
          </p>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export type CheckCell = {
  mark: CheckMark;
  /** 읽어 주는 말 — «서연 12-16(수) 다 함 80점»의 뒤쪽 */
  text: string;
  /** 기호 아래 작은 숫자 */
  score?: ReactNode;
  /** 붉은 숫자(합격선 미달) */
  below?: boolean;
};
export type CheckMetric<Row> = {
  label: string;
  value: (row: Row) => ReactNode;
  total: ReactNode;
};

/** 검사표 표 — 화면(칸 · 이름이 단추)과 인쇄(글자만)가 같이 쓴다. 요약 칸은 첫 칸만 넓다. */
export function CheckGrid<Row extends { id: string; name: string }>({
  month,
  rows,
  markedDays,
  startDate,
  cell,
  metrics,
  sumLabel,
  dayTotal,
  lateRows,
  picked = null,
  onCell,
  onName,
}: {
  month: string;
  rows: readonly Row[];
  /** 머리를 진하게 칠하고 칸을 채우는 날(과제 날 · 한 학생이 있는 날) */
  markedDays: ReadonlySet<string>;
  /** 배정일 — 그 앞 날은 날짜도 적지 않고 막힌 칸으로(원장님 2026-12-23 «배정일 이전은 완전한 비활성화 · 날짜 자체를 표시하지 않는다») */
  startDate?: string;
  cell: (row: Row, date: string) => CheckCell | null;
  metrics: readonly CheckMetric<Row>[];
  sumLabel: string;
  /** 반 합계 줄의 그날 수 */
  dayTotal: (date: string) => ReactNode;
  lateRows?: ReadonlySet<string>;
  picked?: { rowId: string; date: string | null } | null;
  onCell?: (row: Row, date: string, el: HTMLButtonElement) => void;
  onName?: (row: Row, el: HTMLButtonElement) => void;
}) {
  /** 달의 날 수와 상관없이 늘 31칸(에이와 출석부처럼 — 원장님 2026-12-23) — 없는 날은 null 로 빈 칸 */
  const last = Number(monthRange(month).to.slice(8));
  const days = Array.from({ length: 31 }, (_, i) =>
    i < last ? `${month}-${String(i + 1).padStart(2, "0")}` : null,
  );
  /** 배정일 앞 날 수 — 그 날들은 없는 것처럼 한 덩어리로 합쳐 가운데 «배정 전»만(날짜도 적지 않는다) */
  const preCount = startDate
    ? days.filter((d) => d !== null && d < startDate).length
    : 0;
  const shown = days.map((date, i) => ({ date, i })).slice(preCount);
  const preBlock = (first: boolean) =>
    preCount && first ? (
      <td colSpan={preCount} rowSpan={rows.length + 1} className={s.preBlock}>
        배정 전
      </td>
    ) : null;
  const dayClass = (date: string | null) =>
    `${s.dc} ${
      date === null
        ? s.noDay
        : markedDays.has(date)
          ? s.hwDay
          : isoWeekday(date) > 5
            ? s.we
            : ""
    }`;
  const metricClass = (i: number) => (i ? s.m : `${s.m} ${s.m1}`);
  return (
    <div className={s.gridWrap}>
      <table className={s.grid} aria-label="검사표">
        {/* 칸 너비는 여기서만 정한다(표가 fixed) — 달을 넘겨도 같은 자리에 선다 */}
        <colgroup>
          <col className={s.colName} />
          {days.map((_, i) => (
            <col key={i} />
          ))}
          {metrics.map((metric, i) => (
            <col key={metric.label} className={i ? s.colRate : s.colRate1} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className={s.nmH} scope="col">
              학생 · {rows.length}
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
                  data-homework={markedDays.has(date) ? "" : undefined}
                >
                  <b>{i + 1}</b>
                  {weekdayOf(date)}
                </th>
              ) : (
                <td key={i} className={dayClass(date)} aria-hidden="true" />
              ),
            )}
            {metrics.map((metric, i) => (
              <th key={metric.label} className={metricClass(i)} scope="col">
                {metric.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.id} className={lateRows?.has(row.id) ? s.late : ""}>
              <th scope="row" className={s.nm}>
                {onName ? (
                  <button
                    type="button"
                    className={s.nmBtn}
                    onClick={(e) => onName(row, e.currentTarget)}
                  >
                    {row.name}
                  </button>
                ) : (
                  row.name
                )}
              </th>
              {preBlock(rowIndex === 0)}
              {shown.map(({ date, i }) => {
                const at =
                  date && markedDays.has(date) ? cell(row, date) : null;
                return (
                  <td key={i} className={dayClass(date)}>
                    {!at || !date ? null : onCell ? (
                      <button
                        type="button"
                        className={s.s}
                        data-mark={at.mark}
                        aria-label={`${row.name} ${mdw(date)} ${at.text}`}
                        aria-expanded={
                          picked?.rowId === row.id && picked.date === date
                        }
                        onClick={(e) => onCell(row, date, e.currentTarget)}
                      >
                        {GLYPH[at.mark]}
                      </button>
                    ) : (
                      <span className={s.s} data-mark={at.mark}>
                        {GLYPH[at.mark]}
                      </span>
                    )}
                    {at?.score == null ? null : (
                      <small
                        className={s.dayScore}
                        data-below={at.below ? "" : undefined}
                      >
                        {at.score}
                      </small>
                    )}
                  </td>
                );
              })}
              {metrics.map((metric, i) => (
                <td key={metric.label} className={metricClass(i)}>
                  {metric.value(row)}
                </td>
              ))}
            </tr>
          ))}
          <tr className={s.sum}>
            <th scope="row" className={s.nm}>
              {sumLabel}
            </th>
            {preBlock(rows.length === 0)}
            {shown.map(({ date, i }) => (
              <td key={i} className={dayClass(date)}>
                {date ? dayTotal(date) : ""}
              </td>
            ))}
            {metrics.map((metric, i) => (
              <td key={metric.label} className={metricClass(i)}>
                {metric.total}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
