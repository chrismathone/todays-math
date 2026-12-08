"use client";

import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { dropOffset } from "../worksheetOrder";
import s from "./PreviewReorder.module.css";

/*
 * 미리보기에서 바로 끌어 옮기기 — 원장님 2026-12-08 «미리보기에서 이동시키는 것도 아주 시안성이 좋은 것».
 *
 * 지면 띠(`PaperStrip`)의 쪽은 진짜 DOM 이고(템플릿을 CSS `zoom` 으로 줄여 그린다), 모든 템플릿이 문항 하나를
 * `[data-measure-idx]`(그 쪽 안의 차례)로 감싼다 — 쪽 차례(`question-k`)와 합치면 시험지의 몇 번째 문항인지 안다.
 * «문제 이어 싣기»로 단 · 쪽을 넘어 쪼개진 문항은 조각 창(`[data-flow-piece]`)마다 한 덩어리다.
 *
 * - 쪽을 덮은 «크게 보기» 단추가 끄는 것을 맡는다 — 문항 위에서만 `draggable` 을 켠다(그래서 잡는 손도 문항 위에서만, D-30).
 *   끌지 않고 누르면 지금처럼 크게 본다.
 * - 놓을 자리는 문항 덩어리의 상자로 셈한다 — 덩어리 위면 반으로 앞 · 뒤, 단 안의 틈 · 여백이면 같은 단의 가장 가까운 덩어리.
 *   쪼개진 문항은 첫 조각이 «앞», 뒷 조각이 «뒤»다(뒷 조각의 «앞»은 첫 조각의 앞이라 화면과 어긋난다).
 * - 놓을 자리 표시는 왼쪽 목록 · ① «쪽 순서»와 같은 꼴(4px 강조색 막대 · 옅은 테두리), 끄는 문항은 흐리게 덮는다.
 * - 놓으면 왼쪽 목록과 **같은** `move(index, offset)` 를 부른다.
 *
 * 이 칸의 상태(끄는 중 · 표시)는 이 부품 안에만 둔다 — 지면(`children`)은 다시 그리지 않는다.
 */

type Box = { left: number; top: number; width: number; height: number };
type Block = {
  index: number;
  element: HTMLElement;
  rect: DOMRect;
  first: boolean;
  last: boolean;
};
type Marks = {
  drop: (Box & { edge: "before" | "after" }) | null;
  dragging: Box[];
};

const EDGE_SCROLL = 56;

/** 쪽(들) 안의 문항 덩어리 — 바깥 `[data-measure-idx]`(쪼개졌으면 그 조각 창), 쪽 차례로. */
function previewBlocks(
  figures: Iterable<HTMLElement>,
  indexAt: (pageKey: string, local: number) => number | null,
): Block[] {
  const blocks: Block[] = [];
  for (const figure of figures) {
    const key = figure.dataset.stripKey ?? "";
    for (const item of figure.querySelectorAll<HTMLElement>(
      "[data-measure-idx]",
    )) {
      const outer = item.parentElement?.closest("[data-measure-idx]");
      if (outer && figure.contains(outer)) continue;
      const index = indexAt(key, Number(item.dataset.measureIdx));
      if (index === null || !Number.isInteger(index)) continue;
      const piece =
        item.parentElement?.closest<HTMLElement>("[data-flow-piece]");
      const element = piece && figure.contains(piece) ? piece : item;
      blocks.push({
        index,
        element,
        rect: element.getBoundingClientRect(),
        first: true,
        last: true,
      });
    }
  }
  const seen = new Map<number, Block>();
  for (const block of blocks) {
    const previous = seen.get(block.index);
    if (previous) {
      previous.last = false;
      block.first = false;
    }
    seen.set(block.index, block);
  }
  return blocks;
}

const contains = (rect: DOMRect, x: number, y: number) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

/** 이 점에 놓으면 — 어느 문항의 앞 · 뒤인가. 같은 단(가로 폭이 겹치는 덩어리)이 없으면 `null`. */
function blockNear(blocks: Block[], x: number, y: number) {
  const hit = blocks.find((block) => contains(block.rect, x, y));
  if (hit) {
    const edge =
      hit.first && hit.last
        ? y < hit.rect.top + hit.rect.height / 2
          ? "before"
          : "after"
        : hit.first
          ? "before"
          : "after";
    return { block: hit, edge } as const;
  }
  let near: { block: Block; distance: number } | null = null;
  for (const block of blocks) {
    if (x < block.rect.left || x > block.rect.right) continue;
    const distance =
      y < block.rect.top ? block.rect.top - y : y - block.rect.bottom;
    if (!near || distance < near.distance) near = { block, distance };
  }
  if (!near) return null;
  const { block } = near;
  const edge =
    block.first && block.last
      ? y < block.rect.top
        ? "before"
        : "after"
      : block.first
        ? "before"
        : "after";
  return { block, edge } as const;
}

export function PreviewReorder({
  className,
  onMove,
  indexAt,
  children,
}: {
  className?: string;
  /** 있으면 끌 수 있다(«문제 순서» 탭) — 왼쪽 목록과 같은 `move(index, offset)`. */
  onMove?: (index: number, offset: number) => void;
  /** 쪽 키(`question-k`)와 그 쪽 안의 차례 → 시험지의 몇 번째 문항인가. 문제 쪽이 아니면 `null`. */
  indexAt: (pageKey: string, local: number) => number | null;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const fromRef = useRef<number | null>(null);
  const dragged = useRef(false);
  /** 누른 자리 — 끌기가 시작될 때(몇 px 움직인 뒤)가 아니라 잡은 그 문항을 옮긴다. */
  const downAt = useRef<{ x: number; y: number } | null>(null);
  const [marks, setMarks] = useState<Marks | null>(null);
  const enabled = Boolean(onMove);

  // 탭을 닫으면(또는 이 칸이 사라지면) 켜 두었던 «끌 수 있음»을 걷는다.
  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    return () => {
      root
        ?.querySelectorAll("[data-paper-enlarge][draggable]")
        .forEach((button) => button.removeAttribute("draggable"));
      fromRef.current = null;
      setMarks(null);
    };
  }, [enabled]);

  const desk = () =>
    rootRef.current?.querySelector<HTMLElement>("[data-paper-desk]") ?? null;
  /** 띠의 모든 쪽 — 놓을 자리(가까운 덩어리 · 쪼개진 문항의 첫 · 끝 조각)는 쪽을 넘어 셈한다. */
  const blocks = () => {
    const strip = desk();
    return strip
      ? previewBlocks(
          strip.querySelectorAll<HTMLElement>("[data-strip-key]"),
          indexAt,
        )
      : [];
  };
  /** 누른 · 올린 그 쪽의 문항 위인가 — 포인터가 움직일 때마다 묻는 것이라 그 쪽만 잰다. */
  const blockUnder = (button: HTMLElement, x: number, y: number) => {
    const figure = button.closest<HTMLElement>("[data-strip-key]");
    return figure
      ? previewBlocks([figure], indexAt).find((block) =>
          contains(block.rect, x, y),
        )
      : undefined;
  };
  /** 화면 좌표의 상자 → 이 칸 안의 자리. 띠 밖으로 나간 부분은 자른다. */
  const toBox = (rect: DOMRect): Box | null => {
    const root = rootRef.current;
    const strip = desk();
    if (!root || !strip) return null;
    const origin = root.getBoundingClientRect();
    const clip = strip.getBoundingClientRect();
    const left = Math.max(rect.left, clip.left);
    const right = Math.min(rect.right, clip.right);
    const top = Math.max(rect.top, clip.top);
    const bottom = Math.min(rect.bottom, clip.bottom);
    if (right <= left || bottom <= top) return null;
    return {
      left: left - origin.left - root.clientLeft,
      top: top - origin.top - root.clientTop,
      width: right - left,
      height: bottom - top,
    };
  };
  const draggingBoxes = (all: Block[], from: number) =>
    all
      .filter((block) => block.index === from)
      .flatMap((block) => toBox(block.rect) ?? []);
  /** 놓을 자리 — 제자리 틈이면 `null`. 막대는 그 문항의 첫 조각 위 · 마지막 조각 아래에 선다. */
  const destination = (all: Block[], x: number, y: number) => {
    const from = fromRef.current;
    const strip = desk();
    // 띠 밖(위의 안내 줄 등)에서는 놓지 않는다
    if (
      from === null ||
      !strip ||
      !contains(strip.getBoundingClientRect(), x, y)
    )
      return null;
    const near = blockNear(all, x, y);
    if (!near) return null;
    const after = near.edge === "after";
    const offset = dropOffset(from, near.block.index, after);
    if (offset === null) return null;
    const pieces = all.filter((block) => block.index === near.block.index);
    const edgeBlock = after ? pieces[pieces.length - 1] : pieces[0];
    const edgeY = after ? edgeBlock.rect.bottom : edgeBlock.rect.top;
    const bar = toBox({
      left: edgeBlock.rect.left,
      right: edgeBlock.rect.right,
      top: edgeY - 2,
      bottom: edgeY + 2,
    } as DOMRect);
    return { from, offset, bar: bar && { ...bar, edge: near.edge } };
  };
  const enlargeOf = (target: EventTarget | null) =>
    target instanceof Element
      ? target.closest<HTMLButtonElement>("[data-paper-enlarge]")
      : null;
  /** 문항 위에서만 «크게 보기» 단추를 끌 수 있게 한다 — 잡는 손 커서도 그 자리에만 선다. */
  const armAt = (event: PointerEvent<HTMLElement>) => {
    const button = enlargeOf(event.target);
    if (!enabled || !button || fromRef.current !== null) return;
    const over = Boolean(blockUnder(button, event.clientX, event.clientY));
    if (button.draggable !== over) button.draggable = over;
  };
  const clear = () => {
    fromRef.current = null;
    setMarks(null);
  };

  return (
    <div
      ref={rootRef}
      className={`${className ?? ""} ${s.root}`}
      onPointerMove={armAt}
      onPointerDown={(event) => {
        dragged.current = false;
        downAt.current = { x: event.clientX, y: event.clientY };
        armAt(event);
      }}
      onDragStart={(event: DragEvent<HTMLDivElement>) => {
        const button = enlargeOf(event.target);
        if (!enabled || !button) return;
        const x = downAt.current?.x ?? event.clientX;
        const y = downAt.current?.y ?? event.clientY;
        downAt.current = null;
        const hit = blockUnder(button, x, y);
        if (!hit) {
          event.preventDefault();
          return;
        }
        fromRef.current = hit.index;
        dragged.current = true;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", `preview:${hit.index}`);
        event.dataTransfer.setDragImage(
          hit.element,
          Math.max(0, x - hit.rect.left),
          Math.max(0, y - hit.rect.top),
        );
        setMarks({ drop: null, dragging: draggingBoxes(blocks(), hit.index) });
      }}
      onDragOver={(event: DragEvent<HTMLDivElement>) => {
        const from = fromRef.current;
        if (!enabled || from === null) return;
        // 띠 끝에 닿으면 옆 쪽으로 넘긴다 — 끄는 동안에는 바퀴로 넘기기 어렵다.
        const strip = desk();
        if (strip) {
          const clip = strip.getBoundingClientRect();
          if (event.clientX < clip.left + EDGE_SCROLL) strip.scrollLeft -= 24;
          else if (event.clientX > clip.right - EDGE_SCROLL)
            strip.scrollLeft += 24;
        }
        const all = blocks();
        const next = destination(all, event.clientX, event.clientY);
        setMarks({
          drop: next?.bar ?? null,
          dragging: draggingBoxes(all, from),
        });
        if (!next) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      }}
      onDragLeave={(event: DragEvent<HTMLDivElement>) => {
        if (
          fromRef.current !== null &&
          (!(event.relatedTarget instanceof Node) ||
            !event.currentTarget.contains(event.relatedTarget))
        )
          setMarks((current) => current && { ...current, drop: null });
      }}
      onDrop={(event: DragEvent<HTMLDivElement>) => {
        if (!enabled || fromRef.current === null) return;
        const next = destination(blocks(), event.clientX, event.clientY);
        if (next) {
          event.preventDefault();
          onMove?.(next.from, next.offset);
        }
        clear();
      }}
      onDragEnd={clear}
      onClickCapture={(event: MouseEvent<HTMLDivElement>) => {
        // 끈 뒤에 브라우저가 누르기를 한 번 더 보낼 수 있다 — 키보드 누르기(detail 0)는 그대로 둔다.
        if (dragged.current && event.detail !== 0 && enlargeOf(event.target)) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {children}
      {marks?.dragging.map((rect, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={s.dragging}
          data-preview-dragging=""
          style={{ ...rect }}
        />
      ))}
      {marks?.drop && (
        <span
          aria-hidden="true"
          className={s.drop}
          data-preview-drop={marks.drop.edge}
          style={{
            left: marks.drop.left,
            top: marks.drop.top,
            width: marks.drop.width,
          }}
        />
      )}
    </div>
  );
}
