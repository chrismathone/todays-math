"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
} from "react";
import Image from "next/image";
import {
  PaperStrip,
  type PaperStripPage,
} from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { TextbookPaperStyle } from "@/components/textbook/paper/TextbookPaper";
import type {
  QuickCreateComponents,
  QuickCreateInput,
} from "@/contracts/textbookQuickCreate.contract";
import {
  componentOrderIssue,
  DEFAULT_TEXTBOOK_THEME,
  groupOfComponent,
  moveComponent,
  TEXTBOOK_THEME_PRESETS,
  TEXTBOOK_THEME_SLOTS,
  themeAccentFamily,
  themeBubbleEdge,
  themeSlotIssue,
  type ComponentMove,
  type QuickCreateComponentOrder,
  type QuickCreateMovableComponent,
  type TextbookTheme,
  type TextbookThemeSlot,
} from "@/contracts/textbookQuickCreateLayout.contract";
import { TEXTBOOK_CHARACTERS } from "@/lib/textbook/characters";
import { newRequestId } from "@/lib/textbook/client";
import { A4 } from "@/lib/textbook/layout/paginate";
import {
  estimateQuickCreatePages,
  pageCountLabel,
} from "@/lib/textbook/quickCreateEstimate";
import type {
  QuickCreateApi,
  QuickCreatePreview,
} from "@/lib/textbook/quickCreateClient";
import { quickCreatePreviewHtml } from "@/lib/textbook/quickCreatePreviewHtml";
import { QuickCreateMiniPage } from "./QuickCreateMiniPage";
import {
  QUICK_CREATE_CONCEPT_FORMATS,
  reviewComponentName,
  TEXTBOOK_CONCEPT_FORMATS_OPEN,
  type QuickCreateConceptFormat,
} from "./quickCreateComponentList";
import styles from "./QuickCreateReview.module.css";

type Component = keyof QuickCreateComponents;
export type QuickCreateCastChoice = {
  teacherId: string;
  student1Id: string;
  student2Id: string;
};
export type QuickCreateReviewPlan = Omit<
  QuickCreateInput,
  "requestId" | "cast" | "componentOrder" | "theme"
>;

const MORE_LESSONS = "@more-lessons";
const MORE_UNITS = "@more-units";
const FILLERS: ReadonlySet<string> = new Set([MORE_LESSONS, MORE_UNITS]);
const FIT = { minWidth: 96, maxWidth: 150 };
/** The page's text column: the widest block the large view draws (A4 less both margins). */
const COLUMN_MM = A4.widthMm - 18 - 13;
const MM = 96 / 25.4;

const chapterLabel = (chapter: string) => {
  const numbered = /^(\d+)\.\s*(.+)$/.exec(chapter);
  return numbered ? `${numbered[1]}단원 · ${numbered[2]}` : chapter;
};
const sameTheme = (a: TextbookTheme, b: TextbookTheme) =>
  TEXTBOOK_THEME_SLOTS.every(({ key }) => a[key] === b[key]);
/** The first slot that no longer reads once `slot` takes `colour` (an accent also darkens the concept box ink). */
function themeIssue(theme: TextbookTheme): string | null {
  for (const { key } of TEXTBOOK_THEME_SLOTS) {
    const issue = themeSlotIssue(theme, key);
    if (issue) return issue;
  }
  return null;
}

/**
 * 교재 만들기 «2 구성 확인»(원장님 확정 2026-12-08 E안 — «카드 크기만 스마트하게 여백 안 생기게»).
 *
 * 왼쪽 구성 미리보기: 책 앞 / 첫 단원(첫 소단원만 · «소단원 N개 더») / … / 책 뒤. 카드를 바로 끌어 옮긴다(손잡이 표시 없음) —
 * 묶음 안에서만, 옮긴 차례는 모든 소단원에 같이 든다. 표지 · 목차 · 단원 도입은 고정이라 누를 수 없다(D-30).
 * 오른쪽 크게 보기: 고른 구성을 첫 소단원의 실제 원고 · 실제 색으로, 발행과 같은 렌더러로 그린다(마른 실행 — 저장하지 않는다).
 * 아래 색: 모음 넷과 칸마다 고르기 — 글자와의 대비가 4.5:1 미만인 색은 고를 수 없다.
 */
export function QuickCreateReview({
  api,
  plan,
  components,
  onComponentsChange,
  lessons,
  rangeLabel,
  detailLabel,
  gradeLabel,
  problemCount,
  cast,
  onCastChange,
  format,
  onFormatChange,
  order,
  onOrderChange,
  theme,
  onThemeChange,
  busy,
  canStart,
  error,
  onBack,
  onStart,
}: {
  api: QuickCreateApi;
  plan: QuickCreateReviewPlan;
  components: QuickCreateComponents;
  onComponentsChange: (next: QuickCreateComponents) => void;
  lessons: readonly { id: string; chapter: string; section: string }[];
  rangeLabel: string;
  detailLabel: string;
  gradeLabel: string;
  problemCount: number;
  cast: QuickCreateCastChoice;
  onCastChange: (next: QuickCreateCastChoice) => void;
  format: QuickCreateConceptFormat;
  onFormatChange: (next: QuickCreateConceptFormat) => void;
  order: QuickCreateComponentOrder;
  onOrderChange: (next: QuickCreateComponentOrder) => void;
  theme: TextbookTheme;
  onThemeChange: (next: TextbookTheme) => void;
  busy: boolean;
  /** 1단계의 조건(범위 · 구성 · 문항 수)이 지금도 맞는가 — «이 구성 빼기» 뒤에도 다시 잰다. */
  canStart: boolean;
  error: string | null;
  onBack: () => void;
  onStart: () => void;
}) {
  const chapters = [...new Set(lessons.map((lesson) => lesson.chapter))];
  const firstChapterLessons = lessons.filter(
    (lesson) => lesson.chapter === chapters[0],
  ).length;
  const estimate = estimateQuickCreatePages({
    components,
    lessons: lessons.length,
    units: chapters.length,
    problemCount,
  });
  const shown = (keys: readonly string[]) =>
    keys.filter((key) => components[key as Component]) as Component[];

  /* ── cards ── */
  type Card = { key: string; group: { key: string; label: string } };
  const front = { key: "front", label: "책 앞" };
  const unit = { key: "unit", label: chapterLabel(chapters[0] ?? "") };
  const others = { key: "others", label: "…" };
  const back = { key: "back", label: "책 뒤" };
  const cards: Card[] = [
    ...shown(["cover", "tableOfContents", ...order.front]).map((key) => ({
      key,
      group: front,
    })),
    ...shown(["unitIntro", ...order.section]).map((key) => ({
      key,
      group: unit,
    })),
    ...(firstChapterLessons > 1 ? [{ key: MORE_LESSONS, group: unit }] : []),
    ...shown(order.unitEnd).map((key) => ({ key, group: unit })),
    ...(chapters.length > 1 ? [{ key: MORE_UNITS, group: others }] : []),
    ...shown(order.back).map((key) => ({ key, group: back })),
  ];
  const movable = (key: string): key is QuickCreateMovableComponent =>
    groupOfComponent(key) !== null;
  const groupSizes = new Map<string, number>();
  for (const card of cards)
    groupSizes.set(card.group.key, (groupSizes.get(card.group.key) ?? 0) + 1);
  const longest = Math.max(1, ...groupSizes.values());

  /* ── selection ── */
  const firstMovable = cards.find((card) => movable(card.key))?.key ?? null;
  const [picked, setPicked] = useState<string | null>(
    components.dialogue ? "dialogue" : firstMovable,
  );
  const selected =
    picked && cards.some((card) => card.key === picked && movable(card.key))
      ? (picked as QuickCreateMovableComponent)
      : (firstMovable as QuickCreateMovableComponent | null);
  const [notice, setNotice] = useState<string | null>(null);

  /* ── moving ── */
  const dragKey = useRef<QuickCreateMovableComponent | null>(null);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<{
    target: string;
    edge: "before" | "after";
  } | null>(null);
  /** The order a move gives, or why it cannot be made (null: not a move at all). */
  const attempt = (
    key: QuickCreateMovableComponent,
    move: ComponentMove,
  ): { next: QuickCreateComponentOrder } | { reason: string } | null => {
    const next = moveComponent(order, components, key, move);
    if (next)
      return JSON.stringify(next) === JSON.stringify(order) ? null : { next };
    const target =
      typeof move === "number"
        ? null
        : "before" in move
          ? move.before
          : move.after;
    const group = groupOfComponent(key);
    if (!group || (target && groupOfComponent(target) !== group)) return null;
    // Same group: the only other refusal is a pair rule. Make the move unchecked to name it.
    const keys = [...(order[group] as string[])];
    const shownKeys = keys.filter(
      (entry) => entry === key || components[entry as Component],
    );
    const anchor =
      target ?? shownKeys[shownKeys.indexOf(key) + (move as number)];
    if (!anchor) return null;
    keys.splice(keys.indexOf(key), 1);
    const after = typeof move === "number" ? move === 1 : !("before" in move);
    keys.splice(keys.indexOf(anchor) + (after ? 1 : 0), 0, key);
    const reason = componentOrderIssue(
      { ...order, [group]: keys } as QuickCreateComponentOrder,
      components,
    );
    return reason ? { reason } : null;
  };
  const apply = (key: QuickCreateMovableComponent, move: ComponentMove) => {
    const result = attempt(key, move);
    if (!result) return;
    if ("reason" in result) {
      setNotice(result.reason);
      return;
    }
    onOrderChange(result.next);
    setNotice(
      groupOfComponent(key) === "section"
        ? "차례를 바꿨습니다. 모든 소단원에 같은 차례로 들어갑니다."
        : "차례를 바꿨습니다.",
    );
  };
  const clearDrag = () => {
    dragKey.current = null;
    setDragging(null);
    setDrop(null);
  };
  const destination = (event: DragEvent<HTMLElement>, target: string) => {
    const moving = dragKey.current;
    if (!moving || target === moving || !movable(target)) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const edge =
      event.clientX > rect.left + rect.width / 2 ? "after" : "before";
    const result = attempt(
      moving,
      edge === "after" ? { after: target } : { before: target },
    );
    return result ? { target, edge: edge as "before" | "after", result } : null;
  };

  /* ── large view ── */
  const [preview, setPreview] = useState<QuickCreatePreview | null>(null);
  const [loadError, setPreviewError] = useState<string | null>(null);
  // A client without the preview call draws nothing on the right and says so.
  const previewError = api.preview
    ? loadError
    : "크게 보기를 불러올 수 없습니다.";
  const previewKey = JSON.stringify({ plan, components, cast, format, order });
  useEffect(() => {
    if (!api.preview) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      api.preview!({
        ...plan,
        components,
        requestId: newRequestId(),
        ...(format === "book" ? {} : { cast }),
        componentOrder: order,
        ...(TEXTBOOK_CONCEPT_FORMATS_OPEN && format !== "dialogue"
          ? ({ conceptFormat: format } as object)
          : {}),
      })
        .then((next) => {
          if (cancelled) return;
          setPreview(next);
          setPreviewError(null);
        })
        .catch((reason: unknown) => {
          if (!cancelled)
            setPreviewError(
              reason instanceof Error
                ? reason.message
                : "구성 미리보기를 불러오지 못했습니다.",
            );
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // `previewKey` stands for the request body; the objects are fresh each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, previewKey]);
  const largeHtml = useMemo(() => {
    if (!preview || !selected) return "";
    try {
      return quickCreatePreviewHtml(preview, selected, theme);
    } catch {
      return "";
    }
  }, [preview, selected, theme]);
  const largeRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  useLayoutEffect(() => {
    const host = largeRef.current;
    if (!host) return;
    const measure = () => {
      const width = host.clientWidth - 24;
      if (width > 0) setZoom(Math.min(1, width / (COLUMN_MM * MM)));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // In the next frame: the new zoom changes the view's height inside the observer otherwise.
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(host);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  /* ── colours ── */
  const presetKey = (
    Object.keys(
      TEXTBOOK_THEME_PRESETS,
    ) as (keyof typeof TEXTBOOK_THEME_PRESETS)[]
  ).find((key) => sameTheme(TEXTBOOK_THEME_PRESETS[key].theme, theme));
  const [slotsOpen, setSlotsOpen] = useState(false);
  const [slotIssue, setSlotIssue] = useState<{
    slot: TextbookThemeSlot;
    message: string;
  } | null>(null);
  const chooseSlot = (slot: TextbookThemeSlot, value: string) => {
    const next = { ...theme, [slot]: value.toLowerCase() };
    const issue = themeIssue(next);
    if (issue) {
      setSlotIssue({ slot, message: issue });
      return;
    }
    setSlotIssue(null);
    onThemeChange(next);
  };
  const colourVars = {
    "--qc-accent": theme.accent,
    "--qc-accent-soft": themeAccentFamily(theme.accent).soft,
    "--qc-student1": theme.student1,
    "--qc-student1-line": themeBubbleEdge("student1", theme.student1),
    "--qc-student2": theme.student2,
    "--qc-student2-line": themeBubbleEdge("student2", theme.student2),
    "--qc-teacher": theme.teacher,
    "--qc-teacher-line": themeBubbleEdge("teacher", theme.teacher),
    "--qc-board": theme.board,
    "--qc-concept": theme.conceptBox,
  } as CSSProperties;

  /* ── cast ── */
  const castButton = useRef<HTMLButtonElement>(null);
  const [castOpen, setCastOpen] = useState(false);
  const castNames = [cast.teacherId, cast.student1Id, cast.student2Id]
    .map(
      (id) =>
        TEXTBOOK_CHARACTERS.find((character) => character.id === id)?.name,
    )
    .filter(Boolean)
    .join(" · ");

  const formatLabel =
    QUICK_CREATE_CONCEPT_FORMATS.find((entry) => entry.key === format)?.label ??
    "대화형";
  const nameOf = (key: string) =>
    key === MORE_LESSONS || key === MORE_UNITS
      ? ""
      : reviewComponentName(key as Component);
  const pages: PaperStripPage[] = cards.map(({ key }) => {
    if (key === MORE_LESSONS || key === MORE_UNITS) {
      const text =
        key === MORE_LESSONS
          ? `소단원 ${firstChapterLessons - 1}개 더 — 같은 차례로`
          : `${chapters.slice(1).map(chapterLabel).join(" · ")} — 소단원 ${lessons.length - firstChapterLessons}개, 같은 차례로`;
      return {
        key,
        node: <QuickCreateMiniPage component="more" title={text} />,
        caption: <span className={styles.caption}>&nbsp;</span>,
      };
    }
    const fixed = !movable(key);
    return {
      key,
      node: (
        <QuickCreateMiniPage
          component={key as Component}
          title={`${gradeLabel} ${plan.semester}학기`}
          format={format}
        />
      ),
      caption: (
        <span className={styles.caption}>
          <span>
            {nameOf(key)}
            {key === "dialogue" ? ` · ${formatLabel}` : ""}{" "}
            <span className={styles.pages}>
              {pageCountLabel(estimate.pagesOf[key as Component])}
            </span>
          </span>
          {fixed ? (
            <span className={styles.tag}>
              {key === "unitIntro" ? "단원 처음 · 고정" : "고정"}
            </span>
          ) : null}
        </span>
      ),
      ...(fixed ? {} : { enlargeLabel: `${nameOf(key)} 크게 보기` }),
    };
  });

  /** Whether «앞으로 · 뒤로» has a card to step over (a pair rule still answers with its reason). */
  const canStep = (delta: 1 | -1) =>
    selected !== null && attempt(selected, delta) !== null;
  const contentLeft = Object.entries(components).some(
    ([key, value]) => value && key !== "cover" && key !== selected,
  );

  return (
    <div className={styles.review} style={colourVars}>
      <div className={styles.topline}>
        <strong>{rangeLabel}</strong>
        <span className={styles.muted}>{detailLabel}</span>
        <span className={styles.muted}>형태</span>
        <div className={styles.segments} role="radiogroup" aria-label="형태">
          {QUICK_CREATE_CONCEPT_FORMATS.map((entry) => {
            const open =
              entry.key === "dialogue" || TEXTBOOK_CONCEPT_FORMATS_OPEN;
            return (
              <button
                key={entry.key}
                type="button"
                role="radio"
                aria-checked={format === entry.key}
                disabled={!open || busy}
                title={open ? undefined : "준비 중입니다."}
                onClick={() => onFormatChange(entry.key)}
              >
                {entry.label}
              </button>
            );
          })}
        </div>
        {format !== "book" ? (
          <span className={styles.cast}>
            <span>{castNames}</span>
            <button
              type="button"
              ref={castButton}
              className={styles.button}
              disabled={busy}
              onClick={() => setCastOpen(true)}
            >
              등장인물 바꾸기
            </button>
          </span>
        ) : null}
        <button
          type="button"
          className={`${styles.button} ${styles.end}`}
          disabled={busy}
          onClick={onBack}
        >
          범위 바꾸기
        </button>
      </div>
      {!TEXTBOOK_CONCEPT_FORMATS_OPEN ? (
        <p className={styles.note}>강의형 · 개념서형은 준비 중입니다.</p>
      ) : null}

      <PaperStrip
        pages={pages}
        hint={null}
        label="구성 미리보기"
        busy={busy}
        editable={{
          layout: "flow",
          fit: { longest, ...FIT },
          fillers: FILLERS,
          groupOf: (page) => cards.find((card) => card.key === page.key)?.group,
          selectedKey: selected,
          onSelect: (key) => {
            setPicked(key);
            setNotice(null);
          },
          before: (
            <div className={styles.previewHead}>
              <div className={styles.headLine}>
                <h3>구성 미리보기</h3>
                <span className={styles.muted}>대략 {estimate.total}쪽</span>
              </div>
              <p className={styles.muted}>
                카드를 끌어 옮기면 모든 소단원에 같은 차례로 들어갑니다. 누르면
                오른쪽에 크게 보입니다.
              </p>
              {notice ? (
                <p className={styles.notice} role="status">
                  {notice}
                </p>
              ) : null}
            </div>
          ),
          selectionProps: (page) =>
            movable(page.key)
              ? {
                  draggable: !busy,
                  onPointerDown: () => {
                    dragged.current = false;
                  },
                  onClick: (event) => {
                    // A browser may emit a pointer click after dragend. Keyboard clicks still work.
                    if (dragged.current && event.detail !== 0)
                      event.preventDefault();
                  },
                  onDragStart: (event) => {
                    if (busy || !movable(page.key)) {
                      event.preventDefault();
                      return;
                    }
                    dragged.current = true;
                    dragKey.current = page.key;
                    setDragging(page.key);
                    setPicked(page.key);
                    setNotice(null);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", page.key);
                    const card = event.currentTarget.closest("figure");
                    if (card) event.dataTransfer.setDragImage(card, 24, 24);
                  },
                  onDragEnd: clearDrag,
                }
              : {},
          itemProps: (page) => ({
            "data-dragging": dragging === page.key,
            "data-drop": drop?.target === page.key ? drop.edge : undefined,
            onDragOver: (event) => {
              const next = destination(event, page.key);
              if (!next || "reason" in next.result) {
                // A pair rule names itself while the card hovers; the spot takes no drop.
                if (next && "reason" in next.result)
                  setNotice(next.result.reason);
                setDrop(null);
                return;
              }
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setNotice(null);
              setDrop({ target: page.key, edge: next.edge });
            },
            onDrop: (event) => {
              const next = destination(event, page.key);
              const moving = dragKey.current;
              if (next && moving) {
                event.preventDefault();
                apply(
                  moving,
                  next.edge === "after"
                    ? { after: page.key as QuickCreateMovableComponent }
                    : { before: page.key as QuickCreateMovableComponent },
                );
              }
              clearDrag();
            },
            onDragLeave: (event) => {
              if (
                !(event.relatedTarget instanceof Node) ||
                !event.currentTarget.contains(event.relatedTarget)
              )
                setDrop(null);
            },
          }),
          after: (
            <section className={styles.colors} aria-label="색">
              <h3>색</h3>
              <div className={styles.presets}>
                {(
                  Object.keys(
                    TEXTBOOK_THEME_PRESETS,
                  ) as (keyof typeof TEXTBOOK_THEME_PRESETS)[]
                ).map((key) => {
                  const preset = TEXTBOOK_THEME_PRESETS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className={styles.button}
                      aria-pressed={presetKey === key}
                      disabled={busy}
                      onClick={() => {
                        setSlotIssue(null);
                        onThemeChange({ ...preset.theme });
                      }}
                    >
                      <span
                        className={styles.swatch}
                        style={{ background: preset.theme.accent }}
                      />
                      <span
                        className={styles.swatch}
                        style={{ background: preset.theme.student1 }}
                      />
                      <span
                        className={styles.swatch}
                        style={{ background: preset.theme.board }}
                      />
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={styles.button}
                  aria-expanded={slotsOpen}
                  aria-pressed={!presetKey}
                  disabled={busy}
                  onClick={() => setSlotsOpen((open) => !open)}
                >
                  칸마다 고르기
                </button>
              </div>
              {slotsOpen ? (
                <div className={styles.slots}>
                  {TEXTBOOK_THEME_SLOTS.map(({ key, label }) => (
                    <div className={styles.slot} key={key}>
                      <label>
                        <input
                          type="color"
                          aria-label={label}
                          value={theme[key]}
                          disabled={busy}
                          onChange={(event) =>
                            chooseSlot(key, event.target.value)
                          }
                        />
                        <span>{label}</span>
                        <code>{theme[key]}</code>
                      </label>
                      {slotIssue?.slot === key ? (
                        <p className={styles.issue} role="alert">
                          {slotIssue.message}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
              <p className={styles.muted}>
                카드와 오른쪽 크게 보기가 바로 따라 바뀝니다. 글자와의 대비가
                4.5:1 미만인 색은 고를 수 없습니다.
              </p>
            </section>
          ),
          aside: (
            <>
              <div className={styles.asideHead}>
                <strong>
                  {selected ? nameOf(selected) : "구성"}
                  {selected === "dialogue" ? ` · ${formatLabel}` : ""}
                </strong>
                <span className={styles.muted}>실제 원고 · 실제 색</span>
              </div>
              {preview ? (
                <p className={styles.muted}>
                  {gradeLabel} · {chapterLabel(preview.lesson.unitTitle)} ·{" "}
                  {preview.lesson.sectionTitle} — 첫 소단원. 쪽 나눔은 조판할 때
                  정해집니다.
                </p>
              ) : null}
              {selected === "dialogue" &&
              format !== "dialogue" &&
              preview &&
              !preview.conceptFormatReady ? (
                <p className={styles.notice}>
                  새 원고 준비 중 — 지금 원고로 보여 드립니다.
                </p>
              ) : null}
              <div className={styles.large} ref={largeRef}>
                <TextbookPaperStyle />
                {largeHtml ? (
                  <div
                    className={styles.paper}
                    style={{ zoom } as CSSProperties}
                    data-textbook-paper-host
                    dangerouslySetInnerHTML={{ __html: largeHtml }}
                  />
                ) : (
                  <p className={styles.placeholder} role="status">
                    {previewError ??
                      (preview
                        ? "이 소단원에는 이 구성의 원고가 없습니다."
                        : "첫 소단원을 그리는 중입니다.")}
                  </p>
                )}
              </div>
              {selected ? (
                <div className={styles.moves}>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy || !canStep(-1)}
                    onClick={() => apply(selected, -1)}
                  >
                    앞으로
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy || !canStep(1)}
                    onClick={() => apply(selected, 1)}
                  >
                    뒤로
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    disabled={busy || !contentLeft}
                    onClick={() => {
                      onComponentsChange({ ...components, [selected]: false });
                      setNotice(`${nameOf(selected)} 구성을 뺐습니다.`);
                    }}
                  >
                    이 구성 빼기
                  </button>
                </div>
              ) : null}
            </>
          ),
        }}
      />

      <div className={styles.bottom}>
        <button
          type="button"
          className={styles.button}
          disabled={busy}
          onClick={onBack}
        >
          범위로 돌아가기
        </button>
        <p className={styles.muted}>
          조판을 시작하면 형태와 순서를 되돌릴 수 없습니다.
        </p>
        <button
          type="button"
          className={styles.startButton}
          disabled={busy || !canStart}
          onClick={onStart}
        >
          {busy ? "문제와 개념을 담고 있습니다…" : "이 구성으로 조판 시작"}
        </button>
      </div>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      {castOpen ? (
        <PickerDialog
          title="등장인물 고르기"
          onClose={() => setCastOpen(false)}
          returnFocus={castButton}
          size="fit"
          width="wide"
        >
          <p className={styles.muted}>
            선생님 10종·학생 10종 중 고르세요. 각 인물에는 4가지 표정이 준비되어
            있습니다.
          </p>
          {(
            [
              ["teacherId", "선생님", "teacher"],
              ["student1Id", "첫 번째 학생", "student"],
              ["student2Id", "두 번째 학생", "student"],
            ] as const
          ).map(([key, label, role]) => (
            <fieldset className={styles.castGroup} key={key}>
              <legend>{label}</legend>
              <div className={styles.characters}>
                {TEXTBOOK_CHARACTERS.filter(
                  (character) => character.role === role,
                ).map((character) => (
                  <button
                    type="button"
                    className={styles.characterButton}
                    key={character.id}
                    aria-label={`${label} ${character.name}`}
                    aria-pressed={cast[key] === character.id}
                    onClick={() =>
                      onCastChange({ ...cast, [key]: character.id })
                    }
                  >
                    <span className={styles.face}>
                      <Image
                        src={character.src}
                        width={128}
                        height={128}
                        alt=""
                        unoptimized
                      />
                    </span>
                    <span>{character.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </PickerDialog>
      ) : null}
    </div>
  );
}

/** Whether a theme is today's page colours (then the request carries none). */
export const isDefaultTheme = (theme: TextbookTheme) =>
  sameTheme(theme, DEFAULT_TEXTBOOK_THEME);
