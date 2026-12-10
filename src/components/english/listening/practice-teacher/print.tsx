"use client";

/**
 * 화면 안에서 바로 찍는 인쇄 — 지면을 몸(body) 바로 아래에 그려 두고 `window.print()` 를 부른다. 인쇄 CSS 가 그 뿌리만 남긴다
 * (`reportPaper.module.css` · A4 세로는 여백 0 의 이름 붙은 쪽 `practice-a4`). 끝나면(`afterprint`) 걷는다.
 * 따로 인쇄 페이지를 두지 않는 까닭: 선생님 한마디는 저장하지 않는 값이라(feature.md §8) 화면 밖으로 넘길 길이 없다.
 * 🔴 지면의 글꼴(명조 · Pretendard)을 먼저 싣고 찍는다 — 화면에 없는 지면은 글꼴을 부르지 않는다(2026-10-03 교훈).
 */
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import p from "./reportPaper.module.css";

async function loadPaperFonts() {
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fonts) return;
  const css = getComputedStyle(document.body);
  const serif = css.getPropertyValue("--font-noto-serif-kr").trim();
  const sans = css.getPropertyValue("--font-pretendard").trim();
  await Promise.all([
    serif
      ? fonts.load(`600 24px ${serif}`, "영어 듣기 숙제 리포트 Let's")
      : null,
    serif ? fonts.load(`400 13px ${serif}`, "The") : null,
    sans ? fonts.load(`700 13px ${sans}`, "한 번에 맞힘 0123") : null,
  ]).catch(() => undefined);
  await fonts.ready;
}

export function usePrinter() {
  const [job, setJob] = useState<{ pages: ReactNode[]; land: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (!job) return;
    let cancelled = false;
    const done = () => setJob(null);
    window.addEventListener("afterprint", done);
    void (async () => {
      await loadPaperFonts();
      await new Promise((resolve) =>
        requestAnimationFrame(() => resolve(null)),
      );
      if (!cancelled) window.print();
    })();
    return () => {
      cancelled = true;
      window.removeEventListener("afterprint", done);
    };
  }, [job]);
  const print = useCallback(
    (pages: ReactNode[], land = false) => setJob({ pages, land }),
    [],
  );
  const portal =
    job && typeof document !== "undefined"
      ? createPortal(
          <div className={p.printRoot} data-print-root="">
            {job.pages.map((page, i) => (
              <div key={i} className={`${p.sheet} ${job.land ? p.land : ""}`}>
                {page}
              </div>
            ))}
          </div>,
          document.body,
        )
      : null;
  return { print, portal, printing: !!job };
}
