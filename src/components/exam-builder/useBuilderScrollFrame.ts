"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { ExamBuilderStep } from "./types";

/**
 * 두 열이 한 열로 쌓이는 폭인가 — `ExamBuilder.module.css` 의 `@container exam-builder (min-width: 901px)` 과 같은 문턱.
 * 1단계의 단추 줄은 넓은 화면에서 «구성 조건» 카드 바닥에, 좁은 화면에서 화면 아래 고정 줄에 선다. 단추를 두 벌
 * 그려 하나를 숨기지 않고 자리만 옮긴다. 폭을 못 재면(시험 · 서버) 넓은 화면으로 본다.
 */
export function useNarrowBuilder(
  rootRef: RefObject<HTMLElement | null>,
  step: ExamBuilderStep,
) {
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const { width } = root.getBoundingClientRect();
      if (width > 0) setNarrow(width < 901);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef, step]);
  return narrow;
}

/** Keep the independent columns below the actual, wrapping step band. */
export function useBuilderScrollFrame(step: ExamBuilderStep, enabled = true) {
  const rootRef = useRef<HTMLElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const band = bandRef.current;
    if (!enabled || !root || !band) return;
    const measure = () => {
      root.style.setProperty(
        "--builder-band-height",
        `${Math.ceil(band.getBoundingClientRect().height)}px`,
      );
      root
        .querySelectorAll<HTMLElement>(
          "[data-scope-layout], [data-review-layout], [data-output-layout]",
        )
        .forEach((frame) => {
          // The scope cards precede a document-scrolling allocation table.
          // Measure from its unscrolled position so scrolling to the table
          // does not enlarge the cards and push the table down again.
          const top = frame.getBoundingClientRect().top;
          const scroll = frame.hasAttribute("data-scope-layout")
            ? window.scrollY
            : 0;
          frame.style.setProperty(
            "--builder-viewport-top",
            `${Math.ceil(top + scroll)}px`,
          );
          // The builder and its shell own bottom padding below every frame.
          // Reserve that space too, so the viewport frame cannot create page
          // scrolling (원장님 2026-10-21 «외부 스크롤이 필요없어보임»).
          let bottom = 0;
          for (
            let parent = frame.parentElement;
            parent;
            parent = parent.parentElement
          ) {
            const style = getComputedStyle(parent);
            bottom += parseFloat(style.paddingBottom) || 0;
            bottom += parseFloat(style.marginBottom) || 0;
          }
          frame.style.setProperty(
            "--builder-viewport-bottom",
            `${Math.ceil(bottom)}px`,
          );
        });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(band);
    observer.observe(root);
    // A shell notice above the builder (a failed save) moves the frames when
    // it appears, folds or goes away, without resizing the builder. An
    // ancestor resizes instead.
    for (let node = root.parentElement; node; node = node.parentElement)
      observer.observe(node);
    let pending = 0;
    const onScroll = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(pending);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [step, enabled]);
  return { rootRef, bandRef };
}
