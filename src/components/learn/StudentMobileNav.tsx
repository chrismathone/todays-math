"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  ENGLISH_STUDENT_HOME,
  ENGLISH_STUDENT_LISTENING,
} from "@/lib/englishStudentHome";
import { READING_STUDENT_PAGE } from "@/lib/readingTaskRoutes";

import s from "./StudentMobileNav.module.css";
import {
  isStudentLecturePath,
  studentProductFor,
  studentSubjectHome,
  useStudentChrome,
  type StudentChrome,
  type StudentProduct,
} from "./StudentChromeContext";

type TabId = "study" | "play" | "home" | "headphones" | "passage" | "chart";

/**
 * 학생 메뉴. 🔴 과목을 섞지 않는다(원장님 2026-12-24 «오늘영어/오늘수학 철저히 구분») — 수학 화면에는 수학 칸만, 영어 화면에는
 * 영어 칸만 서고, 두 과목이 다 있는 학생에게만 끝에 다른 과목으로 가는 칸 하나가 선다.
 *
 * 수학은 «수학 학습실» 하나와 강의다 — 탐험 · 도감은 학생 화면에서 걷었다(원장님 2026-12-23 «탐험/도감은 개발 화면으로
 * 이동하고 연결시키지마» — 기록과 코드는 그대로 · 개발 화면 «수학 탐험 · 도감»).
 */
const TABS: Record<
  StudentProduct,
  readonly {
    id: TabId;
    href: string;
    label: string;
    shown: (chrome: StudentChrome) => boolean;
  }[]
> = {
  math: [
    {
      id: "study",
      href: "/learn",
      label: "수학 학습실",
      shown: (chrome) => chrome.math !== false,
    },
    {
      id: "play",
      href: "/learn/lectures",
      label: "강의",
      shown: (chrome) => chrome.enabled.includes("lectures"),
    },
  ],
  // 영어 칸은 모두 학생 메뉴 값 `english-listening` 하나를 본다
  english: [
    // 받은 듣기 · 지문 과제를 한눈에(원장님 2026-12-24 «홈을 만들어 전체 과제를 살필 수 있게 … 메뉴화»)
    {
      id: "home",
      href: ENGLISH_STUDENT_HOME,
      label: "홈",
      shown: (chrome) => hasEnglish(chrome) && chrome.reading === true,
    },
    {
      id: "headphones",
      href: ENGLISH_STUDENT_LISTENING,
      label: "영어 듣기",
      shown: hasEnglish,
    },
    // 받은 지문 · 문법 과제(원장님 2026-12-24 «영어듣기처럼 헤더로 올려. 보기 통일하도록») — 홈과 같은 조건
    {
      id: "passage",
      href: READING_STUDENT_PAGE,
      label: "지문 풀이",
      shown: (chrome) => hasEnglish(chrome) && chrome.reading === true,
    },
    // 내가 한 듣기와 지문의 기록(원장님 2026-12-23 «내 학습 란» · 2026-12-24 «영어 듣기와 지문 풀이»)
    {
      id: "chart",
      href: `${ENGLISH_STUDENT_LISTENING}/me`,
      label: "내 학습",
      shown: hasEnglish,
    },
  ],
};
const PRODUCT_NAME: Record<StudentProduct, string> = {
  math: "오늘 수학",
  english: "오늘 영어",
};

function hasEnglish(chrome: StudentChrome) {
  return chrome.enabled.includes("english-listening");
}

/** 지금 화면이 어느 칸인가 */
function currentTab(pathname: string, product: StudentProduct): TabId {
  const under = (root: string) =>
    pathname === root || pathname.startsWith(`${root}/`);
  if (product === "math")
    return isStudentLecturePath(pathname) ? "play" : "study";
  if (under(`${ENGLISH_STUDENT_LISTENING}/me`)) return "chart";
  if (under(ENGLISH_STUDENT_LISTENING)) return "headphones";
  if (under(READING_STUDENT_PAGE)) return "passage";
  return "home";
}

export function TabIcon({ name }: { name: TabId | "switch" }) {
  if (name === "switch")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 8.5h14.5M15 5l3.5 3.5L15 12" />
        <path d="M20 15.5H5.5M9 12l-3.5 3.5L9 19" />
      </svg>
    );
  if (name === "home")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 11.5 12 4.5l8 7" />
        <path d="M6.5 10v9.5h11V10" />
        <path d="M10 19.5v-5h4v5" />
      </svg>
    );
  if (name === "passage")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M7 3.5h7l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z" />
        <path d="M14 3.5V8h4.5" />
        <path d="M9 12.5h6M9 16h6" />
      </svg>
    );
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
  if (name === "play")
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
        <path d="m10 9 5 3-5 3V9Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 6.5c-2.5-1.7-5.1-1.8-8-1v12c2.9-.8 5.5-.7 8 1 2.5-1.7 5.1-1.8 8-1v-12c-2.9-.8-5.5-.7-8 1Z" />
      <path d="M12 6.5v12" />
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
  const pathname = previewPath ?? actualPathname;
  if (
    pathname === "/learn/login" ||
    pathname === "/learn/password" ||
    pathname === "/learn/fading" ||
    pathname.startsWith("/learn/fading/")
  )
    return null;

  const product = studentProductFor(pathname, chrome);
  const current = currentTab(pathname, product);
  const other: StudentProduct = product === "math" ? "english" : "math";
  const otherHome = studentSubjectHome(other, chrome);
  const link = (
    id: TabId | "switch",
    href: string,
    label: string,
    isCurrent: boolean,
  ) => (
    <Link
      key={id}
      href={href}
      prefetch={false}
      aria-disabled={chrome.preview || undefined}
      tabIndex={chrome.preview ? -1 : undefined}
      onClick={chrome.preview ? (event) => event.preventDefault() : undefined}
      className={s.tab}
      aria-current={isCurrent ? "page" : undefined}
    >
      <TabIcon name={id} />
      <span>{label}</span>
    </Link>
  );

  return (
    <nav
      className={`${s.nav} ${desktop ? s.desktop : ""}`}
      aria-label="학생 학습 메뉴"
      data-student-global-nav="true"
      data-product={product}
    >
      {TABS[product]
        .filter((tab) => tab.shown(chrome))
        .map((tab) => link(tab.id, tab.href, tab.label, tab.id === current))}
      {otherHome ? link("switch", otherHome, PRODUCT_NAME[other], false) : null}
    </nav>
  );
}
