"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import type { StudentOptionalMenu } from "@/contracts/studentLearningMenus.contract";
import { LearnTopBar } from "./LearnTopBar";
import { StudentMobileNav } from "./StudentMobileNav";
import {
  StudentChromeContext,
  studentProductFor,
} from "./StudentChromeContext";
import s from "./StudentAppShell.module.css";

export function StudentAppShell({
  student,
  enabled = [],
  math = true,
  preview = false,
  previewPath = "/learn",
  hideNav = false,
  children,
}: {
  student: Pick<StudentSession, "name">;
  enabled?: readonly StudentOptionalMenu[];
  /** 수학 메뉴(탐험 · 도감)를 보이나 — 영어만 하는 학생은 `false` */
  math?: boolean;
  preview?: boolean;
  previewPath?: string;
  /** 미리보기 전용 — 메뉴 단추(탐험 · 도감 · 영어 듣기)를 숨긴다(듣기 시연 계정 · 2026-12-14) */
  hideNav?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (preview) return;
    let lastRefresh = -Infinity;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      const now = performance.now();
      if (now - lastRefresh < 1000) return;
      lastRefresh = now;
      router.refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [preview, router]);
  const product = studentProductFor(preview ? previewPath : pathname);
  const chrome = useMemo(
    () => ({ managed: true, preview, enabled, math, product }),
    [preview, enabled, math, product],
  );
  const headerChrome = useMemo(() => ({ ...chrome, managed: false }), [chrome]);
  if (!preview && ["/learn/login", "/learn/password"].includes(pathname))
    return children;
  return (
    <div className={s.shell} data-student-shell="true">
      <StudentChromeContext.Provider value={headerChrome}>
        <LearnTopBar
          student={student}
          menu={
            preview && hideNav ? null : (
              <StudentMobileNav
                previewPath={preview ? previewPath : undefined}
                desktop
              />
            )
          }
        />
      </StudentChromeContext.Provider>
      <StudentChromeContext.Provider value={chrome}>
        <div className={s.content}>{children}</div>
        {preview && hideNav ? null : (
          <StudentMobileNav previewPath={preview ? previewPath : undefined} />
        )}
      </StudentChromeContext.Provider>
    </div>
  );
}
