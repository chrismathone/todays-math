"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import {
  useReorder,
  type ReorderItemBox,
} from "@/components/reorder/useReorder";
import s from "./PreviewReorder.module.css";

/*
 * 미리보기에서 바로 끌어 옮기기 — 원장님 2026-12-08 «미리보기에서 이동시키는 것도 아주 시안성이 좋은 것».
 * 끄는 장치 · 놓기의 셈 · 놓을 자리 막대 · 끄는 문항의 흐림은 순서 바꾸기 공용 끌기(`useReorder`)다 — 왼쪽 «문제 순서»
 * 목록 · ① «쪽 순서» · 시험지 만들기와 한 벌(원장님 2026-12-08 «끌어 옮기기 방식이 두 가지 남았다 — 하나로 합쳐»).
 *
 * 지면 띠(`PaperStrip`)의 쪽은 진짜 DOM 이고(템플릿을 CSS `zoom` 으로 줄여 그린다), 모든 템플릿이 문항 하나를
 * `[data-measure-idx]`(그 쪽 안의 차례)로 감싼다 — 쪽 차례(`question-k`)와 합치면 시험지의 몇 번째 문항인지 안다.
 * «문제 이어 싣기»로 단 · 쪽을 넘어 쪼개진 문항은 조각 창(`[data-flow-piece]`)마다 한 덩어리다.
 *
 * - 쪽을 덮은 «크게 보기» 단추가 판이다 — 문항 위에서 누른 것만 끈다(잡는 손도 문항 위에서만, D-30).
 *   마우스는 움직이면 끌리고, 손가락은 길게 눌러야 끌린다(쓸어서 옆 쪽으로 넘기기는 그대로). 끌지 않고 누르면 크게 본다.
 * - 놓을 자리는 문항 덩어리의 상자로 셈한다 — 덩어리 위면 반으로 앞 · 뒤, 단 안의 틈 · 여백이면 같은 단의 가장 가까운 덩어리.
 *   쪼개진 문항은 첫 조각이 «앞», 뒷 조각이 «뒤»다. 띠 밖(안내 줄 등)에는 놓지 않는다. 띠 끝에 닿으면 옆 쪽으로 넘긴다.
 * - 놓으면 왼쪽 목록과 **같은** `move(index, offset)` 를 부른다.
 *
 * 끄는 동안 지면(`children`)은 다시 그리지 않는다.
 */

/** 쪽(들) 안의 문항 덩어리 — 바깥 `[data-measure-idx]`(쪼개졌으면 그 조각 창), 쪽 차례로. */
function previewBlocks(
  figures: Iterable<HTMLElement>,
  indexAt: (pageKey: string, local: number) => number | null,
): ReorderItemBox[] {
  const blocks: (ReorderItemBox & { first: boolean; last: boolean })[] = [];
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
  const seen = new Map<number, (typeof blocks)[number]>();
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

const contains = (rect: DOMRect | ReorderItemBox["rect"], x: number, y: number) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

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
  const enabled = Boolean(onMove);
  const desk = () =>
    rootRef.current?.querySelector<HTMLElement>("[data-paper-desk]") ?? null;
  const reorder = useReorder({
    axis: "y",
    root: desk,
    // 띠의 모든 쪽 — 놓을 자리(가까운 덩어리 · 쪼개진 문항의 첫 · 끝 조각)는 쪽을 넘어 셈한다
    boxes: () => {
      const strip = desk();
      return strip
        ? previewBlocks(
            strip.querySelectorAll<HTMLElement>("[data-strip-key]"),
            indexAt,
          )
        : [];
    },
    disabled: !enabled,
    label: (index) => `${index + 1}번 문제`,
    onMove: ({ from, offset }) => onMove?.(from, offset),
  });

  // 탭을 닫으면(또는 이 칸이 사라지면) 달아 두었던 «끌 수 있음» 표지를 걷는다.
  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    return () => {
      root
        ?.querySelectorAll("[data-paper-enlarge][data-reorder-handle]")
        .forEach((button) => button.removeAttribute("data-reorder-handle"));
    };
  }, [enabled]);

  /** 누른 · 올린 그 쪽의 문항 위인가 — 포인터가 움직일 때마다 묻는 것이라 그 쪽만 잰다. */
  const blockUnder = (button: HTMLElement, x: number, y: number) => {
    const figure = button.closest<HTMLElement>("[data-strip-key]");
    return figure
      ? previewBlocks([figure], indexAt).find((block) =>
          contains(block.rect, x, y),
        )
      : undefined;
  };
  const enlargeOf = (target: EventTarget | null) =>
    target instanceof Element
      ? target.closest<HTMLButtonElement>("[data-paper-enlarge]")
      : null;
  /** 문항 위에서만 «크게 보기» 단추에 끌 수 있음 표지를 단다 — 잡는 손 커서도 그 자리에만 선다. */
  const armAt = (event: PointerEvent<HTMLElement>) => {
    const button = enlargeOf(event.target);
    if (!enabled || !button || reorder.isDragging()) return;
    const over = Boolean(blockUnder(button, event.clientX, event.clientY));
    if (button.hasAttribute("data-reorder-handle") !== over)
      button.toggleAttribute("data-reorder-handle", over);
  };

  return (
    <div
      ref={rootRef}
      className={`${className ?? ""} ${s.root} ${enabled ? s.armed : ""}`}
      onPointerMove={armAt}
      onPointerDown={(event) => {
        const button = enlargeOf(event.target);
        if (!enabled || !button) return;
        armAt(event);
        const hit = blockUnder(button, event.clientX, event.clientY);
        if (hit) reorder.begin(event, hit.index, button, true);
      }}
      onClickCapture={(event) => {
        if (enlargeOf(event.target)) reorder.suppressClick(event);
      }}
    >
      {children}
      {reorder.overlay}
    </div>
  );
}
