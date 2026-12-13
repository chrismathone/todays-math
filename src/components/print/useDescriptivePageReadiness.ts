import { useEffect, useRef, useState } from "react";
import type { DescriptivePrintItem } from "@/lib/print/descriptive";
import { measureReasoning } from "./measureReasoning";
import {
  isReasoningItem,
  type RubricLayout,
  type RubricPageItem,
} from "./reasoningLayout";

const unifiedPage =
  '[data-unified-paper][data-page-kind^="descriptive-"] [data-print-page]';

/** KaTeX draws radicals and each half of a two-headed arrow from a 400em
 * path. Intersect only that path's horizontal ink with its actual clip.
 * The viewport, wrapper, formula and vertical bounds are still checked. */
function inkBounds(node: Element) {
  const rect = node.getBoundingClientRect();
  if (
    !node.matches(
      ".katex :is(.hide-tail,.halfarrow-left,.halfarrow-right) > svg[width='400em'] > path",
    )
  )
    return rect;
  const clip = node.parentElement!.parentElement!;
  if (!/^(hidden|clip)$/.test(getComputedStyle(clip).overflowX)) return rect;
  const bounds = clip.getBoundingClientRect();
  return {
    top: rect.top,
    bottom: rect.bottom,
    left: Math.max(rect.left, bounds.left),
    right: Math.min(rect.right, bounds.right),
    width: rect.width,
    height: rect.height,
  };
}

export function descriptivePageOverflows(page: HTMLElement) {
  const bounds = page.getBoundingClientRect();
  const footer = page.querySelector("footer")?.getBoundingClientRect();
  return Array.from(page.querySelectorAll<HTMLElement>("*")).some((node) => {
    // KaTeX's clipped accessibility text and SVG definitions do not occupy
    // printed space. The visible formula is checked separately.
    if (node.closest(".katex-mathml, defs, symbol, clipPath")) return false;
    const rect = inkBounds(node);
    if (!rect.width && !rect.height) return false;
    const clipsContent = /hidden|clip|auto|scroll/.test(
      getComputedStyle(node).overflowY,
    );
    return (
      rect.top < bounds.top - 1 ||
      rect.bottom > bounds.bottom + 1 ||
      rect.right > bounds.right + 1 ||
      rect.left < bounds.left - 1 ||
      (clipsContent && node.scrollHeight > node.clientHeight + 1) ||
      (!!footer && !node.closest("footer") && rect.bottom > footer.top + 1)
    );
  });
}

/** The unscaled document is also the ruler. No hidden copies of solutions or
 * clipped duplicate tables. Always preflight the *result* before export. */
export function useDescriptivePageReadiness(
  key: string,
  enabled: boolean,
  fontsReady: boolean,
  items: DescriptivePrintItem[],
  standalone = false,
) {
  const documentRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{
    key: string;
    layout?: RubricLayout;
    overflow?: boolean;
  } | null>(null);
  const current = enabled && measured?.key === key ? measured : null;
  const layout = current?.layout;
  const rubricPages: RubricPageItem[][] = layout
    ? layout.map((page) =>
        page.map(({ index, slice }) => ({ ...items[index], slice })),
      )
    : items.map((item) => [item]);

  useEffect(() => {
    if (!enabled || !fontsReady) return;
    let frame = 0;
    let cancelled = false;
    const check = () => {
      const root = documentRef.current;
      if (cancelled || !root) return;
      const pages = standalone
        ? Array.from(
            root.querySelectorAll<HTMLElement>("[data-print-page]"),
          ).filter((page) => page.querySelector("[data-descriptive-rubrics]"))
        : Array.from(root.querySelectorAll<HTMLElement>(unifiedPage));
      // Layout-less clients must not claim that these sheets are printable.
      if (
        !pages.length ||
        pages.some((page) => !page.getBoundingClientRect().height)
      )
        return;
      const next = items.some(isReasoningItem)
        ? measureReasoning(root, items)
        : undefined;
      if (next && JSON.stringify(next) !== JSON.stringify(layout)) {
        setMeasured({ key, layout: next });
        return;
      }
      const overflow = next === null || pages.some(descriptivePageOverflows);
      setMeasured((previous) =>
        previous?.key === key &&
        previous.layout === layout &&
        previous.overflow === overflow
          ? previous
          : { key, layout, overflow },
      );
    };
    const schedule = () => {
      if (cancelled) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(check);
    };
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(schedule);
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      schedule();
      documentRef.current
        ?.querySelectorAll(
          unifiedPage +
            ", [data-writing-area], [data-descriptive-rubrics], " +
            "[data-reasoning-rubric], [data-reasoning-paragraph], [data-criterion]",
        )
        .forEach((node) => observer?.observe(node));
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [key, enabled, fontsReady, items, layout, standalone]);

  return {
    documentRef,
    rubricPages,
    ready: !enabled || (fontsReady && current?.overflow !== undefined),
    overflow: current?.overflow === true,
  };
}
