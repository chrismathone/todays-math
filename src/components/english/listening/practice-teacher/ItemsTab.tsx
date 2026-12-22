"use client";

/**
 * «듣기 문항» — 만든 듣기와 기출을 문항으로 찾아 듣고 담아 과제로 낸다(원장님 2026-12-22 «이 회차로는 전 듣기문항을
 * 표현하기 어려울듯. 완전한 재구성이 필요함»). 옛 «회차» 표의 자리다.
 *
 * 왼쪽 거르기 | 가운데 목록(문항 · 묶음) | 오른쪽 고른 문항, 아래에 담은 문항 한 줄. 칸이 화면 높이를 채우고 칸마다 구른다.
 * 칸 폭이 좁으면 오른쪽 칸이 목록 위에 겹쳐 열리고(1366), 더 좁으면 거르기 · 문항이 창으로 열린다(태블릿 · 폰).
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  EnglishItemQuery,
  EnglishItemRow,
  EnglishItemSetRow,
} from "@/contracts/englishItem.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { useBoardTop } from "@/components/english/maker/useBoardTop";
import { useDebounced } from "@/hooks/useDebounced";
import { homeworkTarget } from "./CheckSheetTab";
import type { PickedPrefill, Prefill } from "./HomeworkForm";
import { ItemDetail } from "./ItemDetail";
import { ItemsFilters } from "./ItemsFilters";
import {
  FamilyLine,
  ItemColumns,
  ItemRowLine,
  MoreRows,
  moveRow,
  type RowActions,
  type SetActions,
} from "./ItemsList";
import {
  EMPTY_FILTERS,
  SORT_OPTIONS,
  addPicks,
  clearChip,
  familyRows,
  filterChips,
  itemKey,
  lengthText,
  pickedPrefill,
  sourceText,
  toItemQuery,
  type FamilyRow,
  type ItemFilters,
  type ItemSort,
  type ItemView,
} from "./itemsModel";
import { homeworkLive } from "./model";
import { Seg } from "./parts";
import { PickedBar, type BarNotice } from "./PickedBar";
import {
  practiceErrorText,
  type ClassOption,
  type HomeworkDetail,
  type HomeworkSummary,
  type PreviewSetSummary,
  type TeacherPracticeSource,
} from "./source";
import { useItemPages } from "./useItemPages";
import { useItemPlayer } from "./useItemPlayer";
import s from "./items.module.css";

type Band = "wide" | "mid" | "narrow";
/** 칸 폭 — 셋을 나란히 · 오른쪽 칸은 겹쳐서 · 하나씩 */
const bandOf = (width: number): Band =>
  width >= 1400 ? "wide" : width >= 860 ? "mid" : "narrow";
function useBand(ref: React.RefObject<HTMLElement | null>): Band {
  const [band, setBand] = useState<Band>("wide");
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      if (el.clientWidth) setBand(bandOf(el.clientWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return band;
}

const NO_USES: readonly string[] = [];

export function ItemsTab({
  source,
  active,
  refresh,
  sets,
  homeworks,
  details,
  classes,
  today,
  clearedPicks,
  onUseRound,
  onUsePicked,
  onEditMaterial,
}: {
  source: TeacherPracticeSource;
  /** 이 탭이 보이는가 — 다른 탭에 가도 떠 있어 담은 문항 · 조건 · 내려 둔 자리가 남는다 */
  active: boolean;
  /** 다시 읽기(창에 돌아옴 · 메뉴를 다시 엶) */
  refresh: number;
  /** 준비된 연습 세트 — 회차를 과제에 쓸 때의 학년 · 회차와 «준비 중» 칸 */
  sets: readonly PreviewSetSummary[];
  homeworks: readonly HomeworkSummary[];
  details: ReadonlyMap<string, HomeworkDetail>;
  classes: readonly ClassOption[];
  today: string;
  /** 담은 문항으로 과제를 낸 횟수 — 늘면 담은 것을 비운다 */
  clearedPicks: number;
  onUseRound: (prefill: Prefill) => void;
  onUsePicked: (prefill: PickedPrefill) => void;
  onEditMaterial?: (setId: string) => void;
}) {
  const board = useBoardTop();
  const band = useBand(board);
  const scroll = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLButtonElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  /** 창 · 겹친 칸을 연 단추 — 닫으면 초점이 돌아간다 */
  const opener = useRef<HTMLButtonElement | null>(null);

  const [filters, setFilters] = useState<ItemFilters>(EMPTY_FILTERS);
  const [view, setView] = useState<ItemView>("items");
  const [sort, setSort] = useState<ItemSort>("recent");
  const [openSet, setOpenSet] = useState<EnglishItemSetRow | null>(null);
  const [selected, setSelected] = useState<EnglishItemRow | null>(null);
  const [panel, setPanel] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [picks, setPicks] = useState<EnglishItemRow[]>([]);
  const [busySet, setBusySet] = useState<string | null>(null);
  const [notice, setNotice] = useState<BarNotice | null>(null);
  const [activeRow, setActiveRow] = useState("");
  /** 이 자리에서 고친 문항 — 목록 · 묶음 · 담은 것 · 고른 칸이 같은 값을 보인다 */
  const [fixed, setFixed] = useState<ReadonlyMap<string, EnglishItemRow>>(
    new Map(),
  );
  const fix = useCallback(
    (row: EnglishItemRow) => fixed.get(row.code) ?? row,
    [fixed],
  );
  const [cleared, setCleared] = useState(clearedPicks);
  if (cleared !== clearedPicks) {
    setCleared(clearedPicks);
    setPicks([]);
  }

  // 치는 동안에는 읽지 않고, 고르는 칸은 바로 읽는다
  const q = useDebounced(filters.q, 300);
  const applied = useMemo(() => ({ ...filters, q }), [filters, q]);
  const query = useMemo(
    () => toItemQuery(applied, view, sort),
    [applied, view, sort],
  );
  const pages = useItemPages(source, query, active, refresh);
  const inSet = useMemo<EnglishItemQuery>(
    () => ({
      ...toItemQuery(applied, "items", "source"),
      setId: openSet?.setId,
      limit: 100,
    }),
    [applied, openSet],
  );
  const setPages = useItemPages(
    source,
    inSet,
    active && view === "sets" && openSet !== null,
    refresh,
  );
  const player = useItemPlayer(source);
  const { pause } = player;
  useEffect(() => {
    if (!active) pause();
  }, [active, pause]);

  const rows = useMemo(() => pages.items.map(fix), [pages.items, fix]);
  const setRows = useMemo(
    () =>
      openSet
        ? setPages.items.map(fix).sort((a, b) => a.number - b.number)
        : [],
    [setPages.items, fix, openSet],
  );
  const shown = view === "items" ? rows : setRows;
  const pickedKeys = useMemo(() => new Set(picks.map(itemKey)), [picks]);
  const pickedIn = useMemo(() => {
    const out = new Map<string, number>();
    for (const { ref } of picks)
      out.set(ref.setId, (out.get(ref.setId) ?? 0) + 1);
    return out;
  }, [picks]);

  // 넓은 화면은 오른쪽 칸을 비워 두지 않는다 — 처음 읽은 목록의 첫 문항을 고른다
  const current = selected ? fix(selected) : null;
  if (!selected && band === "wide" && view === "items" && rows[0])
    setSelected(rows[0]);

  const summaryOf = useMemo(
    () => new Map(sets.map((x) => [x.setId, x])),
    [sets],
  );
  const families = useMemo(
    () => familyRows(pages.sets, (id) => summaryOf.get(id)?.kind ?? null),
    [pages.sets, summaryOf],
  );
  const uses = useMemo(() => {
    const out = new Map<string, string[]>();
    for (const h of homeworks) {
      if (!homeworkLive(h, today)) continue;
      const name = homeworkTarget(details.get(h.homeworkId), classes).name;
      for (const id of h.setIds) {
        const names = out.get(id) ?? [];
        if (!names.includes(name)) out.set(id, [...names, name]);
      }
    }
    return out;
  }, [homeworks, details, classes, today]);

  function pickRows(add: readonly EnglishItemRow[], name: string) {
    const next = addPicks(picks, add);
    setPicks(next.picks);
    const blocked = add.filter((r) => !r.assignable).length;
    const what = name ? `${name} ` : "";
    setNotice(
      next.over
        ? {
            tone: "warn",
            text: `한 과제에 100문항까지 담습니다. ${next.over}문항은 담지 못했습니다.`,
          }
        : add.length > 1
          ? {
              tone: "done",
              text: next.added
                ? `${what}${next.added}문항을 담았습니다.${blocked ? ` 과제로 낼 수 없는 ${blocked}문항은 뺐습니다.` : ""}`
                : "새로 담을 문항이 없습니다.",
            }
          : null,
    );
  }
  /** Shift 로 이어 담을 때의 시작 줄 */
  const anchor = useRef("");
  function pick(row: EnglishItemRow, range: boolean) {
    const key = itemKey(row);
    const from = shown.findIndex((r) => itemKey(r) === anchor.current);
    const to = shown.findIndex((r) => itemKey(r) === key);
    anchor.current = key;
    if (range && from >= 0 && to >= 0 && from !== to)
      return pickRows(
        shown.slice(Math.min(from, to), Math.max(from, to) + 1),
        "",
      );
    if (pickedKeys.has(key)) {
      setPicks(picks.filter((p) => itemKey(p) !== key));
      setNotice(null);
    } else pickRows([row], "");
  }

  function show(row: EnglishItemRow, open: boolean) {
    if (player.track && player.track.key !== itemKey(row)) pause();
    setSelected(row);
    if (!open || band === "wide") return;
    opener.current =
      document.activeElement instanceof HTMLButtonElement
        ? document.activeElement
        : null;
    setPanel(true);
  }
  /** 묶음의 문항을 다 읽는다(거르기와 상관없이) */
  async function readSet(setId: string) {
    const all: EnglishItemRow[] = [];
    let cursor: string | null = null;
    do {
      const page = await source.items({
        skill: "listening",
        setId,
        sort: "source",
        limit: 100,
        cursor,
      });
      all.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return all.map(fix).sort((a, b) => a.number - b.number);
  }
  async function pickSet(set: EnglishItemSetRow) {
    if ((pickedIn.get(set.setId) ?? 0) >= set.itemCount) {
      setPicks(picks.filter((p) => p.ref.setId !== set.setId));
      setNotice(null);
      return;
    }
    setBusySet(set.setId);
    try {
      pickRows(await readSet(set.setId), set.title);
    } catch (cause) {
      setNotice({ tone: "warn", text: practiceErrorText(cause) });
    } finally {
      setBusySet(null);
    }
  }
  // 줄은 `memo` 라 손잡이를 바꾸지 않는다 — 늘 지금 화면의 함수를 부른다
  const latest = useRef({ pick, show, player, openPicked: pickSet });
  useLayoutEffect(() => {
    latest.current = { pick, show, player, openPicked: pickSet };
  });
  const actions = useMemo<RowActions>(
    () => ({
      onPlay: (row) => {
        latest.current.show(row, false);
        latest.current.player.toggle(row);
      },
      onSelect: (row) => latest.current.show(row, true),
      onPick: (row, range) => latest.current.pick(row, range),
      onActive: setActiveRow,
    }),
    [],
  );
  const setActions = useMemo<SetActions>(
    () => ({
      onOpen: (set) =>
        setOpenSet((now) => (now?.setId === set.setId ? null : set)),
      onPickSet: (set) => void latest.current.openPicked(set),
      onActive: setActiveRow,
    }),
    [],
  );

  async function moveTo(itemId: string) {
    if (!current) return;
    const near = [...shown, ...picks].find(
      (r) => r.ref.setId === current.ref.setId && r.ref.itemId === itemId,
    );
    pause();
    if (near) return setSelected(near);
    try {
      const found = (await readSet(current.ref.setId)).find(
        (r) => r.ref.itemId === itemId,
      );
      if (found) setSelected(found);
    } catch (cause) {
      setNotice({ tone: "warn", text: practiceErrorText(cause) });
    }
  }
  const roundOf = (setId: string): Prefill | null => {
    const x = summaryOf.get(setId);
    return x
      ? {
          grade: x.grade,
          year: x.year as 2025 | 2026,
          round: x.round,
          kind: x.kind,
        }
      : null;
  };
  const missing = (family: FamilyRow, kind: string) => {
    const one = family.sets.map((x) => summaryOf.get(x.setId)).find(Boolean);
    const ready =
      one &&
      sets.some(
        (x) =>
          x.grade === one.grade &&
          x.year === one.year &&
          x.round === one.round &&
          x.kind === kind,
      );
    return ready ? "조건 밖" : "준비 중";
  };
  const closePanel = useCallback(() => {
    setPanel(false);
    opener.current?.focus();
  }, []);
  // 겹쳐 연 칸 — 초점을 안으로, Esc 로 닫는다
  const overlay = band === "mid" && panel;
  useEffect(() => {
    if (overlay) detailRef.current?.focus();
  }, [overlay]);

  // 다른 문항을 고르면 오른쪽 칸은 처음(발문 · 듣기)부터
  const currentKey = current ? itemKey(current) : "";
  useEffect(() => {
    detailRef.current?.scrollTo?.({ top: 0 });
  }, [currentKey]);

  const chips = filterChips(filters);
  /** 조건 · 보기를 바꾸면 앞서 담은 결과의 한 줄은 걷는다 */
  const changeFilters = (next: ItemFilters) => {
    setFilters(next);
    setNotice(null);
  };
  const clearAll = () => changeFilters(EMPTY_FILTERS);
  const filterPanel = (
    <ItemsFilters
      filters={filters}
      facets={pages.facets}
      onChange={changeFilters}
    />
  );
  const round = current ? roundOf(current.ref.setId) : null;
  const detail = current ? (
    <ItemDetail
      row={current}
      source={source}
      player={player}
      picked={pickedKeys.has(itemKey(current))}
      uses={uses.get(current.ref.setId) ?? NO_USES}
      onPick={() => pick(current, false)}
      onMoveTo={(itemId) => void moveTo(itemId)}
      onSaved={(row) => setFixed((all) => new Map(all).set(row.code, row))}
      onUseRound={
        round
          ? () => {
              pause();
              onUseRound(round);
            }
          : null
      }
      onEditMaterial={
        onEditMaterial && current.mine && current.ref.store === "listening_set"
          ? () => {
              pause();
              onEditMaterial(current.ref.setId);
            }
          : null
      }
    />
  ) : null;

  const line = (row: EnglishItemRow, i: number, showSource: boolean) => {
    const key = itemKey(row);
    return (
      <ItemRowLine
        key={key}
        row={row}
        selected={current !== null && itemKey(current) === key}
        picked={pickedKeys.has(key)}
        play={player.track?.key === key ? player.track.state : null}
        tabbable={activeKnown ? activeRow === key : i === 0 && showSource}
        showSource={showSource}
        actions={actions}
      />
    );
  };
  const activeKnown =
    view === "items"
      ? rows.some((r) => itemKey(r) === activeRow)
      : families.some((f) => f.key === activeRow) ||
        setRows.some((r) => itemKey(r) === activeRow);
  const count = view === "items" ? rows.length : families.length;
  const matching = openSet && openSet.matched < openSet.itemCount;

  return (
    <div
      ref={board}
      className={s.board}
      data-band={band}
      data-listening-items=""
    >
      {band === "narrow" ? null : (
        <aside className={s.side} aria-label="거르기">
          <button
            type="button"
            className={`${s.box} ${s.skip}`}
            onClick={() =>
              scroll.current
                ?.querySelector<HTMLElement>('[tabindex="0"]')
                ?.focus()
            }
          >
            목록으로
          </button>
          {filterPanel}
        </aside>
      )}
      <section className={s.main} aria-label="듣기 문항 목록">
        <div className={s.head}>
          <Seg
            label="보기"
            value={view}
            options={[
              ["items", "문항"],
              ["sets", "묶음"],
            ]}
            onChange={(next) => {
              setView(next);
              setNotice(null);
              scroll.current?.scrollTo?.({ top: 0 });
            }}
          />
          {band === "narrow" ? (
            <button
              ref={filterRef}
              type="button"
              className={s.button}
              onClick={() => setFiltering(true)}
            >
              거르기{chips.length ? ` · ${chips.length}` : ""}
            </button>
          ) : null}
          <p role="status" className={s.total}>
            {pages.first || pages.error
              ? ""
              : `${view === "items" ? "문항" : "묶음"} ${pages.total.toLocaleString("ko-KR")}개`}
          </p>
          <select
            aria-label="차례"
            className={s.sort}
            value={sort}
            onChange={(e) => setSort(e.target.value as ItemSort)}
          >
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {chips.length ? (
          <div className={s.chips} role="group" aria-label="고른 조건">
            {chips.map((chip) => (
              <button
                key={`${chip.key}:${chip.value}`}
                type="button"
                className={s.chip}
                aria-label={`${chip.label} 조건 지우기`}
                onClick={() => changeFilters(clearChip(filters, chip))}
              >
                {chip.label} <span aria-hidden="true">×</span>
              </button>
            ))}
            <button type="button" className={s.box} onClick={clearAll}>
              모두 지우기
            </button>
          </div>
        ) : null}
        {view === "items" && count ? <ItemColumns /> : null}
        <div
          ref={scroll}
          className={s.scroll}
          aria-busy={pages.loading}
          data-stale={(pages.loading && !pages.first) || undefined}
        >
          {pages.error ? (
            <Blank
              title={
                pages.error.waiting
                  ? "듣기 문항 목록을 아직 쓸 수 없습니다."
                  : "듣기 문항을 불러오지 못했습니다."
              }
              detail={
                pages.error.waiting
                  ? "그동안 «과제» 탭의 «과제 출제»에서 회차로 낼 수 있습니다."
                  : pages.error.message
              }
              action={["다시 불러오기", pages.reload]}
            />
          ) : pages.first || (count === 0 && pages.loading) ? (
            <p className={s.none} role="status">
              듣기 문항을 읽는 중입니다.
            </p>
          ) : count === 0 ? (
            chips.length ? (
              <Blank
                title="조건에 맞는 문항이 없습니다."
                detail="고른 조건을 하나씩 지워 보세요."
                action={["모두 지우기", clearAll]}
              />
            ) : (
              <Blank
                title="듣기 문항이 없습니다."
                detail="«문제 제작»에서 듣기를 만들면 여기에 나옵니다."
                action={["다시 불러오기", pages.reload]}
              />
            )
          ) : (
            <>
              <ul
                className={view === "items" ? s.rows : s.families}
                aria-label={view === "items" ? "듣기 문항" : "듣기 묶음"}
                onKeyDown={moveRow}
              >
                {view === "items"
                  ? rows.map((row, i) => line(row, i, true))
                  : families.map((family, i) => {
                      const open = family.sets.find(
                        (x) => x.setId === openSet?.setId,
                      );
                      const from = open ? roundOf(open.setId) : null;
                      return (
                        <FamilyLine
                          key={family.key}
                          family={family}
                          openSetId={open?.setId ?? null}
                          busySetId={busySet}
                          pickedIn={pickedIn}
                          uses={uses}
                          missing={missing}
                          tabbable={
                            activeKnown ? activeRow === family.key : i === 0
                          }
                          actions={setActions}
                        >
                          {open ? (
                            <section
                              className={s.opened}
                              aria-label={`${open.title} 문항`}
                              aria-busy={setPages.loading}
                            >
                              <div className={s.openedHead}>
                                <b>{open.title}</b>
                                <span>
                                  {open.itemCount}문항
                                  {open.durationMs === null
                                    ? ""
                                    : ` · ${lengthText(open.durationMs)}`}
                                  {matching
                                    ? ` · 조건에 맞는 ${open.matched}문항만 보입니다`
                                    : ""}
                                </span>
                                {matching && open.assignable ? (
                                  <button
                                    type="button"
                                    className={s.box}
                                    disabled={setPages.loading}
                                    onClick={() =>
                                      pickRows(setRows, open.title)
                                    }
                                  >
                                    맞는 {open.matched}문항 담기
                                  </button>
                                ) : null}
                                {from ? (
                                  <button
                                    type="button"
                                    className={s.box}
                                    onClick={() => {
                                      pause();
                                      onUseRound(from);
                                    }}
                                  >
                                    과제에 쓰기
                                  </button>
                                ) : null}
                              </div>
                              {setPages.error ? (
                                <p role="alert" className={s.none}>
                                  {setPages.error.message}
                                </p>
                              ) : setPages.loading ? (
                                <p role="status" className={s.none}>
                                  문항을 읽는 중입니다.
                                </p>
                              ) : (
                                <ul className={s.rows}>
                                  {setRows.map((row, k) => line(row, k, false))}
                                </ul>
                              )}
                              {setPages.nextCursor && !setPages.loading ? (
                                <MoreRows
                                  root={band === "narrow" ? null : scroll}
                                  loading={setPages.loadingMore}
                                  error={setPages.moreError}
                                  onMore={setPages.loadMore}
                                />
                              ) : null}
                            </section>
                          ) : null}
                        </FamilyLine>
                      );
                    })}
              </ul>
              {pages.nextCursor && !pages.loading ? (
                <MoreRows
                  root={band === "narrow" ? null : scroll}
                  loading={pages.loadingMore}
                  error={pages.moreError}
                  onMore={pages.loadMore}
                />
              ) : null}
            </>
          )}
        </div>
      </section>

      {band === "wide" || overlay ? (
        <section
          ref={detailRef}
          className={s.detail}
          aria-label="고른 문항"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (overlay && e.key === "Escape") {
              e.stopPropagation();
              closePanel();
            }
          }}
        >
          {overlay ? (
            <div className={s.close}>
              <button type="button" className={s.box} onClick={closePanel}>
                닫기
              </button>
            </div>
          ) : null}
          {detail ?? (
            <p className={s.none}>목록에서 문항을 고르면 여기에 나옵니다.</p>
          )}
        </section>
      ) : null}

      <PickedBar
        picks={picks.map(fix)}
        notice={
          player.error && band !== "wide" && !panel
            ? { tone: "warn", text: player.error.message }
            : notice
        }
        waiting={
          // 서버가 아직 거절한다(`practice/service.ts`) — 폼을 다 채운 뒤가 아니라 여기서 알린다
          picks.some((pick) => pick.ref.store === "listening_set")
            ? "직접 쓰거나 AI로 만든 문항은 아직 과제로 낼 수 없습니다. 빼면 출제할 수 있습니다."
            : null
        }
        onChange={(next) => {
          setPicks(next);
          setNotice(null);
        }}
        onAssign={() => {
          const fill = pickedPrefill(picks.map(fix));
          if (!fill) return;
          pause();
          onUsePicked(fill);
        }}
      />

      {band === "narrow" && filtering ? (
        <PickerDialog
          title="거르기"
          titleAside={
            <span className={s.aside}>
              {pages.first
                ? ""
                : `${view === "items" ? "문항" : "묶음"} ${pages.total.toLocaleString("ko-KR")}개`}
            </span>
          }
          doneLabel="보기"
          onClose={() => setFiltering(false)}
          returnFocus={filterRef}
        >
          <div className={s.inDialog}>{filterPanel}</div>
        </PickerDialog>
      ) : null}
      {band === "narrow" && panel && current ? (
        <PickerDialog
          title={sourceText(current)}
          onClose={() => setPanel(false)}
          returnFocus={opener}
        >
          <div className={s.inDialog}>{detail}</div>
        </PickerDialog>
      ) : null}
      <audio {...player.audioProps} />
    </div>
  );
}

function Blank({
  title,
  detail,
  action: [label, run],
}: {
  title: string;
  detail: string;
  action: [string, () => void];
}) {
  return (
    <div className={s.blank} role="status">
      <h3>{title}</h3>
      <p>{detail}</p>
      <button type="button" className={s.button} onClick={run}>
        {label}
      </button>
    </div>
  );
}
