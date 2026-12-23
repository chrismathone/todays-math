import { useLayoutEffect, useRef } from "react";

/** 본문 칸이 화면 바닥까지 차게, 칸이 시작하는 자리를 CSS 에 알린다(위에 알림 줄이 서면 그만큼 준다). */
export function useBoardTop() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const board = ref.current;
    if (!board) return;
    const measure = () => {
      if (!board.getClientRects().length) return;
      const top = Math.round(
        board.getBoundingClientRect().top + window.scrollY,
      );
      board.style.setProperty("--maker-top", `${top}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(document.body);
    if (board.parentElement) observer?.observe(board.parentElement);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, []);
  return ref;
}
