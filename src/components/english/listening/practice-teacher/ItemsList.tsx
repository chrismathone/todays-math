"use client";

/**
 * «듣기 문항»의 가운데 목록 — 문항마다 한 줄, 묶음(회차 하나 · 자료 하나)마다 한 줄(2026-12-22).
 *
 * 줄이 수백 개라 Tab 은 목록에 한 번만 멈춘다(지금 줄의 단추만). ↑ ↓ 로 같은 단추의 다음 줄로 간다 —
 * [담기]에서 ↓ · Enter 를 되풀이하면 이어서 담긴다. Shift 를 누르고 담으면 앞에 담은 줄부터 여기까지 담긴다.
 */
import {
  memo,
  useEffect,
  useRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import {
  ENGLISH_ITEM_DIFFICULTY_LABELS,
  type EnglishItemRow,
  type EnglishItemSetRow,
} from "@/contracts/englishItem.contract";
import {
  itemKey,
  lengthText,
  listeningOf,
  originLabel,
  sourceText,
  type FamilyRow,
} from "./itemsModel";
import { typeLabel } from "./model";
import s from "./items.module.css";

export type RowPlay = "loading" | "playing" | "paused" | null;
export interface RowActions {
  onPlay: (row: EnglishItemRow) => void;
  onSelect: (row: EnglishItemRow) => void;
  /** `range` = Shift 를 누른 채 담았다 */
  onPick: (row: EnglishItemRow, range: boolean) => void;
  onActive: (key: string) => void;
}

/** ↑ ↓ · Home · End 로 줄을 옮긴다 — 같은 칸의 단추로, 꺼져 있으면 그 줄의 첫 단추로 */
export function moveRow(event: KeyboardEvent<HTMLElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[
    event.key
  ];
  const from = (event.target as Element).closest<HTMLElement>("[data-row]");
  const control = (event.target as Element).closest<HTMLElement>("[data-col]");
  if (step === undefined || !from || !control) return;
  const rows = [
    ...event.currentTarget.querySelectorAll<HTMLElement>("[data-row]"),
  ];
  const to =
    rows[Math.max(0, Math.min(rows.length - 1, rows.indexOf(from) + step))];
  if (!to || to === from) return;
  const enabled = "[data-col]:not(:disabled)";
  const next =
    to.querySelector<HTMLElement>(
      `[data-col="${control.dataset.col}"]:not(:disabled)`,
    ) ?? to.querySelector<HTMLElement>(enabled);
  if (!next) return;
  event.preventDefault();
  next.focus();
  next.scrollIntoView?.({ block: "nearest" });
}

export const ItemRowLine = memo(function ItemRowLine({
  row,
  selected,
  picked,
  play,
  tabbable,
  showSource,
  actions,
}: {
  row: EnglishItemRow;
  selected: boolean;
  picked: boolean;
  play: RowPlay;
  tabbable: boolean;
  /** 묶음 안에서는 이름이 다 같아 번호만 적는다 */
  showSource: boolean;
  actions: RowActions;
}) {
  const key = itemKey(row);
  const m = listeningOf(row);
  const name = sourceText(row);
  const sounding = play === "playing" || play === "loading";
  const tab = tabbable ? 0 : -1;
  return (
    <li
      className={s.row}
      data-row={key}
      data-selected={selected || undefined}
      onFocus={() => actions.onActive(key)}
    >
      <button
        type="button"
        data-col="play"
        tabIndex={tab}
        className={s.box}
        disabled={!m || m.audio.durationMs === null}
        aria-label={`${name} ${sounding ? "멈춤" : "재생"}`}
        data-on={sounding || undefined}
        onClick={() => actions.onPlay(row)}
      >
        {play === "loading" ? "여는 중" : sounding ? "멈춤" : "재생"}
      </button>
      <button
        type="button"
        data-col="open"
        tabIndex={tab}
        className={s.prompt}
        aria-current={selected || undefined}
        title={row.prompt}
        onClick={() => actions.onSelect(row)}
      >
        <b>{row.prompt}</b>
        <span>{showSource ? name : `${row.number}번 · ${row.code}`}</span>
      </button>
      <span className={s.facts}>
        <span className={s.type}>{typeLabel(row.type)}</span>
        <span className={s.grade}>{row.grade}</span>
        <span className={s.level}>
          {row.difficulty ? ENGLISH_ITEM_DIFFICULTY_LABELS[row.difficulty] : ""}
        </span>
        <span className={s.length}>
          {m && m.audio.durationMs !== null ? (
            <>
              <b>{lengthText(m.audio.durationMs)}</b>
              {m.audio.wordsPerMinute === null ? null : (
                <small>분당 {Math.round(m.audio.wordsPerMinute)}낱말</small>
              )}
            </>
          ) : null}
        </span>
        {row.assignable ? (
          <span className={s.used}>
            {row.use.assignments ? (
              <>
                <i>과제 </i>
                {row.use.assignments}번
              </>
            ) : (
              ""
            )}
          </span>
        ) : null}
      </span>
      {row.assignable ? (
        <button
          type="button"
          data-col="pick"
          tabIndex={tab}
          className={s.box}
          aria-pressed={picked}
          aria-label={`${name} 담기`}
          onClick={(e) => actions.onPick(row, e.shiftKey)}
        >
          {picked ? "담음" : "담기"}
        </button>
      ) : (
        <span className={s.blocked}>
          {row.blockedReason ?? "과제로 낼 수 없습니다"}
        </span>
      )}
    </li>
  );
});

/** 목록 머리의 칸 이름 — 눈으로 보는 것(읽어 주는 글은 줄마다 다 있다) */
export function ItemColumns() {
  return (
    <div className={s.columns} aria-hidden="true">
      <span>듣기</span>
      <span>발문 · 출처</span>
      <span>유형</span>
      <span>학년</span>
      <span>난이도</span>
      <span>길이</span>
      <span>과제</span>
      <span>담기</span>
    </div>
  );
}

/** 아래로 내리면 저절로 이어 읽는다. 누르는 단추이기도 하다(키보드 · 관찰자가 없는 브라우저) */
export function MoreRows({
  root,
  loading,
  error,
  onMore,
}: {
  /** 스스로 구르는 칸 — 없으면(폰) 화면 */
  root: RefObject<HTMLElement | null> | null;
  loading: boolean;
  error: string;
  onMore: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(onMore);
  useEffect(() => {
    latest.current = onMore;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || loading || error || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) latest.current();
      },
      { root: root?.current ?? null, rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [root, loading, error]);
  return (
    <div ref={ref} className={s.moreRows}>
      {error ? <p role="alert">{error}</p> : null}
      <button
        type="button"
        className={s.box}
        disabled={loading}
        onClick={onMore}
      >
        {loading ? "읽는 중" : error ? "다시 불러오기" : "이어서 보기"}
      </button>
    </div>
  );
}

export interface SetActions {
  onOpen: (set: EnglishItemSetRow) => void;
  onPickSet: (set: EnglishItemSetRow) => void;
  onActive: (key: string) => void;
}
const setSize = (set: EnglishItemSetRow) =>
  set.matched < set.itemCount
    ? `${set.matched}/${set.itemCount}문항`
    : `${set.itemCount}문항`;

function SetCell({
  set,
  label,
  col,
  open,
  picked,
  busy,
  tab,
  actions,
}: {
  set: EnglishItemSetRow;
  label: string;
  col: string;
  open: boolean;
  /** 이 묶음에서 담은 문항 수 */
  picked: number;
  busy: boolean;
  tab: 0 | -1;
  actions: SetActions;
}) {
  const all = picked >= set.itemCount;
  return (
    <span className={s.cell} data-open={open || undefined}>
      <button
        type="button"
        data-col={`${col}-open`}
        tabIndex={tab}
        className={s.cellName}
        aria-expanded={open}
        aria-label={`${set.title} 문항 보기 · ${setSize(set)}`}
        onClick={() => actions.onOpen(set)}
      >
        <b>{label}</b>
        <span>
          {setSize(set)}
          {set.durationMs === null ? "" : ` · ${lengthText(set.durationMs)}`}
        </span>
      </button>
      {set.assignable ? (
        <button
          type="button"
          data-col={`${col}-pick`}
          tabIndex={tab}
          className={s.box}
          aria-pressed={all}
          disabled={busy}
          aria-label={`${set.title} ${set.itemCount}문항 모두 담기`}
          onClick={() => actions.onPickSet(set)}
        >
          {busy ? "담는 중" : all ? "담음" : "담기"}
        </button>
      ) : (
        <span className={s.blocked}>
          {set.blockedReason ?? "과제로 낼 수 없습니다"}
        </span>
      )}
    </span>
  );
}

/** 회차 하나 · 만든 자료 하나 — 한 줄. 칸을 누르면 바로 아래에 그 문항들이 열린다 */
export function FamilyLine({
  family,
  openSetId,
  busySetId,
  pickedIn,
  uses,
  missing,
  tabbable,
  actions,
  children,
}: {
  family: FamilyRow;
  openSetId: string | null;
  busySetId: string | null;
  pickedIn: ReadonlyMap<string, number>;
  /** 묶음마다 지금 쓰는 과제의 대상 이름 */
  uses: ReadonlyMap<string, readonly string[]>;
  /** 빈 칸의 까닭 — «준비 중» 이거나 고른 조건 밖 */
  missing: (family: FamilyRow, kind: string) => string;
  tabbable: boolean;
  actions: SetActions;
  children?: ReactNode;
}) {
  const tab = tabbable ? 0 : -1;
  const used = [
    ...new Set(family.sets.flatMap((x) => uses.get(x.setId) ?? [])),
  ];
  const own = family.cells.length ? null : family.sets[0]!;
  const cell = (set: EnglishItemSetRow, label: string, col: string) => (
    <SetCell
      set={set}
      label={label}
      col={col}
      open={openSetId === set.setId}
      picked={pickedIn.get(set.setId) ?? 0}
      busy={busySetId === set.setId}
      tab={tab}
      actions={actions}
    />
  );
  return (
    <li className={s.family}>
      <div
        className={s.familyRow}
        data-row={family.key}
        data-own={own ? "" : undefined}
        onFocus={() => actions.onActive(family.key)}
      >
        <p className={s.familyName}>
          <b title={family.title}>{family.title}</b>
          <span>
            {own
              ? `${originLabel(own.origin)} · ${family.grade}${own.mine ? " · 내 자료" : ""}`
              : null}
            {used.length
              ? `${own ? " · " : ""}쓰는 과제 ${used.join(" · ")}`
              : null}
          </span>
        </p>
        {own ? (
          <div className={s.cells}>{cell(own, "문항 보기", "original")}</div>
        ) : (
          <div className={s.cells}>
            {family.cells.map(({ kind, label, set }) =>
              set ? (
                <span key={kind} className={s.cellWrap}>
                  {cell(set, label, kind)}
                </span>
              ) : (
                <span key={kind} className={s.cellEmpty}>
                  <b>{label}</b>
                  <span>{missing(family, kind)}</span>
                </span>
              ),
            )}
          </div>
        )}
      </div>
      {children}
    </li>
  );
}
