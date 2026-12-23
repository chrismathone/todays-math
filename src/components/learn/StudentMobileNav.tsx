"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import s from "./StudentMobileNav.module.css";
import { useStudentChrome } from "./StudentChromeContext";

const tabs = [
  { href: "/learn", label: "탐험", icon: "compass" },
  { href: "/learn?view=collection", label: "도감", icon: "book" },
  { href: "/learn/lectures", label: "강의", icon: "play" },
  { href: "/learn/english-listening", label: "영어 듣기", icon: "headphones" },
  // 내가 한 듣기의 기록(원장님 2026-12-23 «내 학습 란») — 영어 듣기가 열린 학생만
  { href: "/learn/english-listening/me", label: "내 학습", icon: "chart" },
] as const;

function TabIcon({ name }: { name: (typeof tabs)[number]["icon"] }) {
  if (name === "headphones")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 14v-3a8 8 0 0 1 16 0v3" />
        <rect x="3" y="12" width="4" height="8" rx="2" />
        <rect x="17" y="12" width="4" height="8" rx="2" />
      </svg>
    );
  if (name === "chart")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 20h16" />
        <rect x="5.5" y="11" width="3" height="6" rx="1" />
        <rect x="10.5" y="7" width="3" height="10" rx="1" />
        <rect x="15.5" y="4" width="3" height="13" rx="1" />
      </svg>
    );
  if (name === "compass")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z" />
      </svg>
    );
  if (name === "play")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
        <path d="m10 9 5 3-5 3V9Z" />
      </svg>
    );
  if (name === "book")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 6.5c-2.5-1.7-5.1-1.8-8-1v12c2.9-.8 5.5-.7 8 1 2.5-1.7 5.1-1.8 8-1v-12c-2.9-.8-5.5-.7-8 1Z" />
        <path d="M12 6.5v12" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M9 4v16M4 10h16M4 15h16" />
    </svg>
  );
}

export function StudentMobileNav({
  previewPath,
  desktop = false,
}: {
  previewPath?: string;
  desktop?: boolean;
  /** Kept for older preview callers; concept recall now lives inside exploration. */
  fading?: boolean;
}) {
  const chrome = useStudentChrome();
  const actualPathname = usePathname();
  const searchParams = useSearchParams();
  const pathname = previewPath ?? actualPathname;
  const collection = !previewPath && searchParams.get("view") === "collection";
  const lectures =
    pathname === "/learn/lectures" ||
    pathname.startsWith("/learn/watch/") ||
    pathname.startsWith("/learn/l/");
  const mine =
    pathname === "/learn/english-listening/me" ||
    pathname.startsWith("/learn/english-listening/me/");
  // 지문 과제(`/learn/english-reading`)도 영어 칸이다 — 학생 메뉴 값이 같다(2026-12-23)
  const english =
    !mine &&
    (pathname === "/learn/english-listening" ||
      pathname.startsWith("/learn/english-listening/") ||
      pathname === "/learn/english-reading" ||
      pathname.startsWith("/learn/english-reading/"));
  if (
    pathname === "/learn/login" ||
    pathname === "/learn/password" ||
    pathname === "/learn/fading" ||
    pathname.startsWith("/learn/fading/")
  )
    return null;

  return (
    <nav
      className={`${s.nav} ${desktop ? s.desktop : ""}`}
      aria-label="학생 학습 메뉴"
      data-student-global-nav="true"
      data-product={english || mine ? "english" : "math"}
    >
      {tabs
        .filter(
          (tab) =>
            (chrome.math !== false ||
              (tab.icon !== "compass" && tab.icon !== "book")) &&
            (tab.icon !== "play" || chrome.enabled.includes("lectures")) &&
            ((tab.icon !== "headphones" && tab.icon !== "chart") ||
              chrome.enabled.includes("english-listening")),
        )
        .map((tab) => {
          const current =
            tab.icon === "play"
              ? lectures
              : tab.icon === "book"
                ? collection
                : tab.icon === "headphones"
                  ? english
                  : tab.icon === "chart"
                    ? mine
                    : !lectures && !collection && !english && !mine;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={false}
              aria-disabled={chrome.preview || undefined}
              tabIndex={chrome.preview ? -1 : undefined}
              onClick={
                chrome.preview ? (event) => event.preventDefault() : undefined
              }
              className={s.tab}
              aria-current={current ? "page" : undefined}
            >
              <TabIcon name={tab.icon} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
    </nav>
  );
}
