"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  PaperStrip,
  type PaperStripPage,
} from "@/components/paper-strip/PaperStrip";
import { reorderKeyStep } from "@/components/reorder/reorderMath";
import { useReorder } from "@/components/reorder/useReorder";
import {
  activePageOrder,
  pageNumber,
  studioPageKey,
  type StudioPageMove,
  type StudioOrderedPage,
} from "./studioPageOrder";
import s from "./StudioPageOrder.module.css";

type PagePreview = {
  url: string;
  error?: string;
  /** Thumbnail generation or an explicit retry is in progress. */
  loading?: boolean;
  /** Blank-page confirmation continues after the image becomes usable. */
  checking?: boolean;
};

export type StudioPageOrderProps = {
  sources: readonly {
    id: string;
    name: string;
    pages: number;
    kind?: "pdf" | "image" | "sample";
  }[];
  order: readonly StudioOrderedPage[];
  previews: Readonly<Record<string, PagePreview>>;
  busy?: boolean;
  onMove: (key: string, direction: StudioPageMove) => void;
  onToggle: (key: string) => void;
  onRetryPreview?: (key: string) => void;
};

const FILE_COLORS = [
  "var(--learn-accent)",
  "var(--learn-done)",
  "var(--learn-warning)",
];

/** Browser-local page images must bypass the Next image optimizer. */
function Preview({
  preview,
  identity,
  onRetry,
}: {
  preview?: PagePreview;
  identity: string;
  onRetry?: () => void;
}) {
  // A fresh result may have the same URL. Track the failed result, not its bytes.
  const [failedPreview, setFailedPreview] = useState<PagePreview | null>(null);
  const { url, error, loading, checking } = preview ?? {};
  const imageFailed = !!preview && failedPreview === preview;
  const hasImage = !!url && !imageFailed;
  const pending = !!(loading || checking);
  return (
    <div
      className={hasImage ? s.preview : s.placeholder}
      aria-busy={pending || undefined}
    >
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- Browser-local blob URLs bypass the image optimizer.
        <img
          className={s.image}
          src={url}
          alt={identity}
          draggable={false}
          onError={() => setFailedPreview(preview!)}
        />
      ) : (
        (!pending || imageFailed || error) && (
          <span role={imageFailed && !error ? "alert" : undefined}>
            {imageFailed || error
              ? "미리보기를 불러오지 못했습니다."
              : "미리보기 준비 중"}
          </span>
        )
      )}
      {(error || pending || imageFailed) && (
        <div className={s.previewFeedback}>
          {error && <span role="alert">{error}</span>}
          {pending && (
            <span role="status">
              {loading ? "미리보기 준비 중" : "빈 쪽 확인 중"}
            </span>
          )}
          {onRetry && (error || imageFailed || url) && (
            <button
              type="button"
              className={s.button}
              aria-label={`${identity} 미리보기 다시 시도`}
              disabled={pending}
              onClick={onRetry}
            >
              다시 시도
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** H3-B owns only selection and gestures. The parent/model own order and history. */
export default function StudioPageOrder({
  sources,
  order,
  previews,
  busy = false,
  onMove,
  onToggle,
  onRetryPreview,
}: StudioPageOrderProps) {
  const active = activePageOrder(order);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected =
    order.find((page) => studioPageKey(page) === selectedKey) ??
    active[0] ??
    order[0];
  const selectedId = selected ? studioPageKey(selected) : null;
  const selectedNumber = selectedId ? pageNumber(order, selectedId) : null;
  const selectedActiveIndex = active.findIndex(
    (page) => studioPageKey(page) === selectedId,
  );
  const sectionRef = useRef<HTMLElement>(null);
  const sourceMap = new Map(
    sources.map((source, index) => [
      source.id,
      {
        ...source,
        number: index + 1,
        color: FILE_COLORS[index % FILE_COLORS.length],
      },
    ]),
  );
  const orderedPages = new Map(
    order.map((page) => [studioPageKey(page), page]),
  );
  const orderIndex = new Map(
    order.map((page, index) => [studioPageKey(page), index]),
  );
  // Background confirmation must not lock pages whose thumbnails are ready.
  const isReady = (key: string) => !!previews[key]?.url;
  const selectedReady = !!selectedId && isReady(selectedId);
  const sourceOf = (page: StudioOrderedPage) => sourceMap.get(page.sourceId);
  const originalLabel = (page: StudioOrderedPage) =>
    sourceOf(page)?.kind === "image" ? "원본 이미지" : `원본 ${page.page}쪽`;
  const identity = (page: StudioOrderedPage) => {
    const source = sourceOf(page);
    const duplicate =
      sources.filter((item) => item.name === source?.name).length > 1;
    return `${source?.name ?? "원본 파일"}${duplicate ? ` (파일 ${source?.number})` : ""} ${originalLabel(page)}`;
  };
  const accent = (page: StudioOrderedPage) =>
    sourceOf(page)?.color ?? FILE_COLORS[0];
  const canMoveBack =
    selectedReady && !!selected && !selected.out && selectedActiveIndex > 0;
  const canMoveForward =
    selectedReady &&
    !!selected &&
    !selected.out &&
    selectedActiveIndex < active.length - 1;

  const move = (
    direction: Extract<StudioPageMove, string>,
    key = selectedId,
  ) => {
    if (busy || !key || !isReady(key)) return;
    const moving = order.find((page) => studioPageKey(page) === key);
    if (!moving || moving.out) return;
    const index = active.findIndex((page) => studioPageKey(page) === key);
    if (
      direction === "first" || direction === "previous"
        ? index <= 0
        : index >= active.length - 1
    )
      return;
    setSelectedKey(key);
    onMove(key, direction);
    const to =
      direction === "first"
        ? 0
        : direction === "last"
          ? active.length - 1
          : index + (direction === "previous" ? -1 : 1);
    reorder.announce(`${identity(moving)}, 새 ${to + 1}쪽으로 옮겼습니다.`);
  };

  // Excluded pages remain selectable, but navigation goes to a live neighbor.
  const neighbor = (direction: -1 | 1) => {
    if (!selected) return undefined;
    if (!selected.out) return active[selectedActiveIndex + direction];
    const index = order.findIndex((page) => studioPageKey(page) === selectedId);
    return direction === 1
      ? order.slice(index + 1).find((page) => !page.out)
      : order.slice(0, index).findLast((page) => !page.out);
  };
  const navigate = (direction: -1 | 1) => {
    const page = neighbor(direction);
    if (page) setSelectedKey(studioPageKey(page));
  };
  const handleKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (
      !selected ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.closest(
          'input, select, textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]',
        ))
    )
      return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    // 순서 바꾸기는 한 꼴 — Alt+← → 한 칸(공용 `reorderKeyStep`). Alt 없는 ← → 는 쪽 넘기기.
    const step = reorderKeyStep(event, "x");
    if (step !== null) {
      const handle =
        target instanceof HTMLElement
          ? target.closest<HTMLElement>("button[data-studio-page-key]")
          : null;
      move(
        step === -1 ? "previous" : "next",
        handle?.dataset.studioPageKey ?? selectedId,
      );
    } else if (!event.altKey) navigate(event.key === "ArrowLeft" ? -1 : 1);
  };
  const toggle = (key: string) => {
    if (busy || !isReady(key)) return;
    setSelectedKey(key);
    onToggle(key);
  };
  /*
   * 끌어 옮기기 — 순서 바꾸기 공용 끌기(`useReorder` — ④ «문제 순서» · 미리보기 · 시험지 만들기와 한 벌).
   * 카드 전체(선택 단추)가 판이다 — 마우스는 움직이면 끌리고, 손가락은 길게 눌러야 끌린다(쓸어 넘기기는 그대로).
   * 끌지 않고 누르면 선택. 뺀 쪽 · 미리보기가 없는 쪽은 끌지도 놓지도 않는다. 키보드는 칸의 Alt+← →(`handleKeys`).
   */
  const keyAt = (index: number) => studioPageKey(order[index]);
  const reorder = useReorder({
    axis: "x",
    count: order.length,
    root: () =>
      sectionRef.current?.querySelector<HTMLElement>("[data-paper-grid]") ??
      null,
    canDrag: (index) =>
      !busy && !order[index].out && isReady(keyAt(index)),
    canDrop: ({ from, target }) =>
      !busy &&
      !order[from].out &&
      isReady(keyAt(from)) &&
      isReady(keyAt(target)),
    label: (index) => identity(order[index]),
    // 끄는 카드를 고른다 — 옆 미리보기가 그 쪽을 보여 준다
    onStart: (index) => setSelectedKey(keyAt(index)),
    announce: ({ from, gap }) =>
      `${identity(order[from])}, 새 ${
        order
          .slice(0, gap)
          .filter((page, index) => !page.out && index !== from).length + 1
      }쪽으로 옮겼습니다.`,
    onMove: ({ from, gap }) => {
      const moving = keyAt(from);
      setSelectedKey(moving);
      onMove(moving, { before: gap < order.length ? keyAt(gap) : null });
    },
  });

  const cards: PaperStripPage[] = order.map((page) => {
    const key = studioPageKey(page);
    const number = pageNumber(order, key);
    return {
      key,
      node: (
        <Preview
          key={key}
          preview={previews[key]}
          identity={identity(page)}
          onRetry={onRetryPreview ? () => onRetryPreview(key) : undefined}
        />
      ),
      enlargeLabel: `${identity(page)} 선택`,
      caption: (
        <div key={key} className={s.caption}>
          <div className={s.captionIdentity} title={identity(page)}>
            <strong className={s.number}>{originalLabel(page)}</strong>
            <span className={s.original}>
              {sources.length > 1 && `파일 ${sourceOf(page)?.number} · `}
              {page.out ? "뺀 쪽" : `새 ${number}쪽`}
            </span>
          </div>
          <button
            type="button"
            className={page.out ? s.restore : s.exclude}
            disabled={busy || !isReady(key)}
            aria-label={`${identity(page)} ${page.out ? "되살리기" : "빼기"}`}
            onClick={() => toggle(key)}
          >
            {page.out ? "되살리기" : <span aria-hidden="true">−</span>}
          </button>
        </div>
      ),
    };
  });
  const byKey = (key: string) => orderedPages.get(key)!;
  const autoExcluded = order.filter((page) => page.out && page.autoOut);

  return (
    <section
      ref={sectionRef}
      className={s.root}
      role="region"
      aria-label="쪽 순서 편집"
      tabIndex={0}
      onKeyDown={handleKeys}
    >
      <div className={s.fileRow}>
        <div className={s.files} aria-label="원본 파일">
          {sources.map((source, index) => (
            <span className={s.fileChip} key={source.id}>
              <span
                className={s.swatch}
                style={{ background: FILE_COLORS[index % FILE_COLORS.length] }}
                aria-hidden="true"
              />
              <b>
                {sources.length > 1 && `파일 ${index + 1} · `}
                {source.name}
              </b>
              <span className={s.filePages}>{source.pages}쪽</span>
            </span>
          ))}
        </div>
        <span className={s.summary}>
          시작할 쪽 {active.length} · 뺀 쪽 {order.length - active.length}
        </span>
      </div>
      <PaperStrip
        pages={cards}
        hint={null}
        label="쪽 카드"
        busy={busy}
        editable={{
          selectedKey: selectedId,
          onSelect: setSelectedKey,
          before: (
            <>
              {autoExcluded.map((page) => (
                <div className={s.notice} key={studioPageKey(page)}>
                  <span>
                    {identity(page)}은{" "}
                    {page.autoOut === "빈 쪽"
                      ? "빈 쪽으로 보여 미리 뺐습니다 — 인쇄된 내용이 거의 없습니다."
                      : "이전 작업에서 뺀 쪽입니다."}
                  </span>
                  <button
                    type="button"
                    className={s.button}
                    disabled={busy || !isReady(studioPageKey(page))}
                    aria-label={`${identity(page)} ${page.autoOut === "빈 쪽" ? "미리 뺀 쪽" : "이전 작업에서 뺀 쪽"} 되살리기`}
                    onClick={() => toggle(studioPageKey(page))}
                  >
                    되살리기
                  </button>
                </div>
              ))}
              {active.length === 0 && (
                <p className={s.empty} role="status">
                  {order.length
                    ? "시작할 쪽이 없습니다. 쪽을 되살려 주세요."
                    : "원본 파일을 올려 주세요."}
                </p>
              )}
            </>
          ),
          selectionProps: (card) => {
            const page = byKey(card.key);
            return {
              // 끈 뒤 따라오는 누르기는 공용 끌기가 버린다 — 키보드 누르기는 그대로 선택한다.
              ...reorder.handleProps(orderIndex.get(card.key)!, {
                surface: true,
                keys: false,
              }),
              "data-studio-page-key": card.key,
              title: `${identity(page)} · 눌러서 보기${page.out ? "" : " · 끌어서 옮기기"}`,
            };
          },
          overlay: (card) =>
            byKey(card.key).out ? <span className={s.badge}>뺌</span> : null,
          itemProps: (card) => ({
            style: {
              "--paper-strip-accent": accent(byKey(card.key)),
            } as CSSProperties,
            "data-excluded": byKey(card.key).out,
            ...reorder.itemProps(orderIndex.get(card.key)!),
          }),
          aside: selected ? (
            <>
              <div className={s.sideHeading}>
                <h2>{selected.out ? "뺀 쪽" : `새 ${selectedNumber}쪽`}</h2>
                <div className={s.sideNavigation}>
                  <button
                    type="button"
                    className={s.iconButton}
                    aria-label="앞 쪽 보기"
                    disabled={!neighbor(-1)}
                    onClick={() => navigate(-1)}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className={s.iconButton}
                    aria-label="다음 쪽 보기"
                    disabled={!neighbor(1)}
                    onClick={() => navigate(1)}
                  >
                    →
                  </button>
                </div>
              </div>
              <div className={s.big}>
                <Preview
                  key={selectedId}
                  preview={previews[selectedId!]}
                  identity={identity(selected)}
                  onRetry={
                    onRetryPreview
                      ? () => onRetryPreview(selectedId!)
                      : undefined
                  }
                />
              </div>
              <p className={s.where}>
                {selected.out ? "뺀 쪽" : `새 ${selectedNumber}쪽`} ←{" "}
                <span
                  className={s.swatch}
                  style={{ background: accent(selected) }}
                  aria-hidden="true"
                />
                {identity(selected)}
              </p>
              {!selected.out && (
                <div className={s.moveButtons}>
                  <button
                    type="button"
                    className={s.button}
                    disabled={busy || !canMoveBack}
                    onClick={() => move("first")}
                  >
                    맨 앞
                  </button>
                  <button
                    type="button"
                    className={s.button}
                    disabled={busy || !canMoveBack}
                    onClick={() => move("previous")}
                  >
                    앞으로
                  </button>
                  <button
                    type="button"
                    className={s.button}
                    disabled={busy || !canMoveForward}
                    onClick={() => move("next")}
                  >
                    뒤로
                  </button>
                  <button
                    type="button"
                    className={s.button}
                    disabled={busy || !canMoveForward}
                    onClick={() => move("last")}
                  >
                    맨 뒤
                  </button>
                </div>
              )}
              <button
                type="button"
                className={s.button}
                disabled={busy || !selectedReady}
                onClick={() => toggle(selectedId!)}
              >
                {selected.out ? "되살리기" : "이 쪽 빼기"}
              </button>
              <p className={s.keyboardHint}>
                <kbd>←</kbd> <kbd>→</kbd> 쪽 넘기기 · <kbd>Alt</kbd>+
                <kbd>←</kbd> <kbd>→</kbd> 옮기기
              </p>
            </>
          ) : (
            <h2 className={s.sideEmpty}>쪽을 고르세요</h2>
          ),
        }}
      />
      {reorder.overlay}
    </section>
  );
}
