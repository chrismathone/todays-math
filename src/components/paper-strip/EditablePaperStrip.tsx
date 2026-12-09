"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import type { PaperStripPage, PaperStripProps } from "./PaperStrip";
import { stripColumns, stripSpans, type StripFit } from "./stripLayout";
import s from "./editable-paper-strip.module.css";

export type PaperStripItemProps = HTMLAttributes<HTMLElement> & {
  "data-excluded"?: boolean;
  /** 순서 바꾸기 공용 끌기(`useReorder`)의 항목 표지 */
  "data-reorder-index"?: number;
};

/** Presentation slots keep page-order and other document rules in the caller. */
export type PaperStripEditable = {
  selectedKey: string | null;
  onSelect: (key: string) => void;
  aside: ReactNode;
  before?: ReactNode;
  toolbar?: (page: PaperStripPage) => ReactNode;
  /** Native card selection button; independent retry/remove buttons stay above it. */
  selectionProps?: (
    page: PaperStripPage,
  ) => ButtonHTMLAttributes<HTMLButtonElement>;
  overlay?: (page: PaperStripPage) => ReactNode;
  itemProps?: (page: PaperStripPage) => PaperStripItemProps;
  /** 격자 아래 — 같은 왼쪽 칸에 이어진다(구성 확인의 «색»). */
  after?: ReactNode;
  /**
   * 묶음 — 이어진 카드들이 같은 묶음이면 한 무리(`role="group"`)로 묶고 첫 카드 위에 작은 머리를 단다.
   * 카드는 묶음을 넘어 한 격자에 흐른다: 짧은 묶음 뒤에 다음 묶음이 같은 줄로 이어진다.
   */
  groupOf?: (page: PaperStripPage) => PaperStripGroup | undefined;
  /**
   * `split`(기본): 화면 높이에 맞춘 두 칸, 칸마다 스크롤. `flow`: 왼쪽은 내용만큼 자라고 오른쪽은 왼쪽 높이에 맞춰
   * 그 안에서 따라 내려온다(sticky) — 오른쪽 아래가 비지 않는다.
   */
  layout?: "split" | "flow";
  /** 카드 폭을 패널 폭에서 정한다(`stripLayout.ts`). 없으면 지금처럼 180px 이상으로 채운다. */
  fit?: StripFit;
  /** 마지막 줄을 채우려 넓혀도 되는 카드 — 쪽이 아닌 안내 카드만. */
  fillers?: ReadonlySet<string>;
};
export type PaperStripGroup = { key: string; label: string };
const NO_FILLERS: ReadonlySet<string> = new Set();

/** A widened notice card keeps the height of the page cards beside it. */
function thumbHeight(grid: HTMLElement) {
  const page = grid.querySelector<HTMLElement>(
    "figure:not([data-wide]) [data-strip-thumb]",
  );
  if (!page) return;
  const height = `${page.getBoundingClientRect().height}px`;
  if (grid.style.getPropertyValue("--strip-thumb-height") !== height)
    grid.style.setProperty("--strip-thumb-height", height);
}

export function EditablePaperStrip({
  pages,
  hint,
  id,
  busy = false,
  label = "지면 미리보기",
  editable,
}: PaperStripProps & { editable: PaperStripEditable }) {
  const shellRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const { fit, groupOf } = editable;
  const layout = editable.layout ?? "split";
  const [columns, setColumns] = useState(Math.max(1, fit?.longest ?? 1));
  const fitKey = fit ? `${fit.longest}:${fit.minWidth}:${fit.maxWidth}` : "";
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || !fit) return;
    const measure = () => {
      const width = grid.clientWidth;
      if (width <= 0) return;
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
      setColumns(stripColumns(width, gap, fit));
      thumbHeight(grid);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // Measured in the next frame, not inside the observer: the height it sets resizes the grid,
    // which inside the callback would end in «ResizeObserver loop completed».
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(grid);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
    // The bounds are read through `fitKey`; `fit` is a fresh object each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, pages.length]);
  // New columns change the card size: the widened notice cards follow after the render.
  useLayoutEffect(() => {
    if (fit && gridRef.current) thumbHeight(gridRef.current);
  }, [columns, fit]);
  const placed = fit
    ? stripSpans(
        pages.map((page) => page.key),
        columns,
        editable.fillers ?? NO_FILLERS,
      )
    : null;
  const runs: {
    group: PaperStripGroup | undefined;
    pages: PaperStripPage[];
  }[] = [];
  for (const page of pages) {
    const group = groupOf?.(page);
    const last = runs.at(-1);
    if (last && group && last.group?.key === group.key) last.pages.push(page);
    else runs.push({ group, pages: [page] });
  }
  const spanOf = (key: string) => placed?.spans.get(key) ?? 1;
  /** The head's width in first cards: it runs over the group's cards on the first card's row. */
  const headSpan = (run: (typeof runs)[number]) => {
    // A widened first card is already as wide as its head needs (`100%` is its own width).
    if (!placed || spanOf(run.pages[0]!.key) > 1) return 1;
    const cells = run.pages.reduce((sum, page) => sum + spanOf(page.key), 0);
    const column = placed.columnOf.get(run.pages[0]!.key) ?? 0;
    return Math.min(cells, columns - column);
  };
  const card = (
    page: PaperStripPage,
    head: { label: string; span: number } | null,
  ) => {
    const itemProps = editable.itemProps?.(page);
    const selectionProps = editable.selectionProps?.(page);
    const span = spanOf(page.key);
    const style: CSSProperties | undefined =
      span > 1 || head
        ? ({
            ...itemProps?.style,
            ...(span > 1 ? { gridColumn: `span ${span}` } : {}),
            ...(head ? { "--strip-head-span": head.span } : {}),
          } as CSSProperties)
        : itemProps?.style;
    return (
      <figure
        key={page.key}
        {...itemProps}
        style={style}
        className={`${s.card} ${itemProps?.className ?? ""}`}
        data-strip-key={page.key}
        data-selected={page.key === editable.selectedKey}
        data-wide={span > 1 ? true : undefined}
      >
        {head && (
          <span className={s.head} data-strip-head>
            {head.label}
          </span>
        )}
        <div className={s.thumbnail} data-strip-thumb>
          <div className={s.visual}>
            {page.node}
            <span className={s.ribbon} aria-hidden="true" />
          </div>
          <div className={s.overlay}>{editable.overlay?.(page)}</div>
        </div>
        {page.enlargeLabel !== undefined && (
          <button
            {...selectionProps}
            type="button"
            // 부르는 쪽의 클래스(순서 바꾸기 공용 끌기의 판 — 잡는 손 · 길게 누르기)를 더한다
            className={`${s.select} ${selectionProps?.className ?? ""}`}
            aria-label={selectionProps?.["aria-label"] ?? page.enlargeLabel}
            aria-pressed={page.key === editable.selectedKey}
            disabled={busy}
            onClick={(event) => {
              selectionProps?.onClick?.(event);
              if (!event.defaultPrevented) editable.onSelect(page.key);
            }}
          />
        )}
        <div className={s.toolbar}>{editable.toolbar?.(page)}</div>
        <figcaption className={s.caption}>{page.caption}</figcaption>
      </figure>
    );
  };
  useLayoutEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const measure = () => {
      if (!shell.getClientRects().length) return;
      shell.style.setProperty(
        "--paper-editor-top",
        `${Math.ceil(shell.getBoundingClientRect().top)}px`,
      );
      let bottom = 0;
      for (let node = shell.parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        bottom +=
          (parseFloat(style.paddingBottom) || 0) +
          (parseFloat(style.marginBottom) || 0);
      }
      shell.style.setProperty(
        "--paper-editor-bottom",
        `${Math.ceil(bottom)}px`,
      );
    };
    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    for (let node: HTMLElement | null = shell; node; node = node.parentElement)
      observer?.observe(node);
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, []);
  return (
    <div className={s.shell} ref={shellRef}>
      <div className={s.split} data-layout={layout}>
        <div className={s.work}>
          {editable.before}
          {hint && <p className={s.hint}>{hint}</p>}
          <div
            id={id}
            ref={gridRef}
            className={s.grid}
            role="region"
            aria-label={label}
            aria-busy={busy}
            tabIndex={0}
            data-paper-grid=""
            data-grouped={groupOf ? true : undefined}
            style={
              fit
                ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
                : undefined
            }
          >
            {/* Flat: an ungrouped card keeps its key at this level, so a moved card is the same
                element and keeps the keyboard focus (Alt+화살표). */}
            {runs.flatMap((run, index) =>
              run.group ? (
                <div
                  key={`${run.group.key}:${index}`}
                  role="group"
                  aria-label={run.group.label}
                  className={s.group}
                >
                  {run.pages.map((page, at) =>
                    card(
                      page,
                      at === 0
                        ? { label: run.group!.label, span: headSpan(run) }
                        : null,
                    ),
                  )}
                </div>
              ) : (
                run.pages.map((page) => card(page, null))
              ),
            )}
          </div>
          {editable.after}
        </div>
        <aside className={s.aside} aria-label="선택한 쪽">
          {layout === "flow" ? (
            <div className={s.asideInner}>{editable.aside}</div>
          ) : (
            editable.aside
          )}
        </aside>
      </div>
    </div>
  );
}
