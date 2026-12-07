"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

import { TodayMathMark } from "@/components/brand/TodayMathMark";
import Icon, {
  type WorkspaceIconName,
} from "@/components/unified/WorkspaceIcon";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import tv from "@/components/unified/TeachingView.module.css";
import lib from "@/components/unified/PrivateLibrary.module.css";
import w from "@/components/unified/Workroom.module.css";

import {
  PAPER_QUESTIONS,
  PAPERS,
  PLAN,
  TOTAL_PAPERS,
  type AQ,
  type Status,
} from "./fixtures";
import {
  BasicAnalysis,
  CommentaryBar,
  PaperFrame,
  PaperHead,
  SchoolStats,
} from "./BasicAnalysis";
import s from "./ExamAnalysisHifi.module.css";

/**
 * 기출분석 시안 — Wire B «목록 표 → 시험지 한 장» · Hi-fi H1 «mathlab 화면 그대로»(원장님 2026-12-07).
 * 옆 메뉴 · 단추 · 화면 머리 · 탭은 작업실의 실제 부품(Workroom · WorkspacePageHeader · 수업 관리 탭)이다.
 * ⚠️ 아무것도 저장 · 호출하지 않는다. 단추는 화면 넘김과 보기 바꾸기만 한다.
 */

type Screen = "list" | "paper";

/* ───────────── 작업실 껍데기 — 실제 옆 메뉴와 같은 클래스 ───────────── */

const NAV: readonly ({
  icon: WorkspaceIconName | "exam";
  label: string;
  groupStart?: boolean;
} | null)[] = [
  { icon: "home", label: "오늘의 작업" },
  { icon: "bank", label: "시험지 만들기" },
  { icon: "calculator", label: "연산대장" },
  { icon: "crop", label: "문제 추출" },
  { icon: "paper", label: "시험지 · 내보내기" },
  { icon: "folder", label: "내 시험지" },
  { icon: "paper", label: "교재 제작", groupStart: true },
  { icon: "class", label: "수업 · 학생 관리" },
  { icon: "play", label: "오늘의 개념" },
  { icon: "pen", label: "개념 백지" },
  { icon: "clock", label: "오늘의 기억 · SRS" },
  { icon: "exam", label: "기출분석" },
];

/** 새 메뉴 아이콘 시안 — workspace-icons.svg 와 같은 24px · 1.8px 둥근 선(시험지 위 막대) */
function ExamIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3h8l4 4v14H6ZM14 3v5h4" />
      <path d="M9 17v-3m3 3v-6m3 6v-4" />
    </svg>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div
      className={w.workspace}
      data-product="math"
      data-authenticated="true"
      data-sidebar-collapsed="false"
    >
      <aside className={w.sidebar}>
        <div className={w.productMenu}>
          <div className={w.sideHeader}>
            <button
              type="button"
              className={w.brand}
              aria-label="제품 고르기 — 오늘 수학"
            >
              <span className={w.brandMark}>
                <TodayMathMark size={36} inverse />
              </span>
              <span className={w.brandName}>
                오늘 수학
                <span className={w.brandChevron}>
                  <Icon name="down" size={16} />
                </span>
              </span>
            </button>
            <button
              type="button"
              className={w.sidebarToggle}
              aria-label="왼쪽 메뉴 접기"
            >
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m19 6-6 6 6 6m-7-12-6 6 6 6" />
              </svg>
            </button>
          </div>
        </div>
        <nav className={w.navigation} aria-label="작업실 메뉴">
          {NAV.map((item) =>
            item ? (
              <div
                key={item.label}
                className={item.groupStart ? w.navGroupStart : ""}
              >
                <button
                  type="button"
                  aria-label={item.label}
                  aria-current={item.icon === "exam" ? "page" : undefined}
                  className={item.icon === "exam" ? w.navActive : ""}
                >
                  {item.icon === "exam" ? (
                    <ExamIcon />
                  ) : (
                    <Icon name={item.icon} />
                  )}
                  <span className={w.navLabel}>{item.label}</span>
                </button>
              </div>
            ) : null,
          )}
        </nav>
        <div className={w.sidebarFooter}>
          <button type="button">
            <Icon name="help" size={19} />
            작업실 사용 안내
            <Icon name="chevron" size={15} />
          </button>
          <div className={w.profileMenu}>
            <button
              type="button"
              className={w.accountButton}
              aria-label="내정보 메뉴"
            >
              <span aria-hidden="true">원</span>
              <span>
                <strong>내정보</strong>
                <small>프로필 · 비밀번호 설정</small>
              </span>
              <Icon name="chevron" size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className={w.main}>
        <div id="workspace-content" className={w.content} tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ───────────── 작은 부품 ───────────── */

function Badge({ status }: { status: Status }) {
  return (
    <span className={s.badge} data-tone={status[0]}>
      {status[1]}
    </span>
  );
}

function Pager({ text }: { text: string }) {
  return (
    <div className={s.pager}>
      <span>{text}</span>
      <span>
        <button
          type="button"
          className={`${w.outlineButton} ${s.pageButton}`}
          aria-label="앞 쪽"
          disabled
        >
          <span className={s.backIcon}>
            <Icon name="chevron" size={18} />
          </span>
        </button>
        <button
          type="button"
          className={`${w.outlineButton} ${s.pageButton}`}
          aria-label="다음 쪽"
        >
          <Icon name="chevron" size={18} />
        </button>
      </span>
    </div>
  );
}

function PageTabs() {
  return (
    <div role="tablist" aria-label="기출분석 메뉴" className={tv.tabs}>
      <button type="button" role="tab" aria-selected="true">
        시험지
      </button>
      <button type="button" role="tab" aria-selected="false" tabIndex={-1}>
        학교 경향
      </button>
      <button type="button" role="tab" aria-selected="false" tabIndex={-1}>
        분석 관리
      </button>
    </div>
  );
}

function SubTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly (readonly [T, string, string?])[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="분석 보기"
      className={`${tv.tabs} ${s.subtabs}`}
    >
      {items.map(([id, label, count]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          tabIndex={value === id ? 0 : -1}
          onClick={() => onChange(id)}
        >
          {label}
          {count ? <span className={s.tabCount}>{count}</span> : null}
        </button>
      ))}
    </div>
  );
}

/* ───────────── 목록 ───────────── */

function ListTop() {
  return (
    <>
      <WorkspacePageHeader
        title="기출분석"
        description="시험지를 올리면 문항마다 단원 · 난이도 · 유형을 나누고 시험 총평을 만듭니다."
      >
        <button type="button" className={w.primaryButton}>
          <Icon name="upload" size={18} />
          시험지 올리기
        </button>
      </WorkspacePageHeader>
      <PageTabs />
    </>
  );
}

/** 거르기 줄 — «내 시험지»의 거르기 줄(LibraryFilterBar)과 같은 부품 · 같은 차례(거르기 칸 → 찾기 → 결과 수) */
const FILTERS: readonly (readonly [string, string, readonly string[]])[] = [
  ["과목", "과목", ["전체 과목", "수학", "영어"]],
  ["학년", "학년", ["전체 학년", "중1", "중2", "중3", "고1", "고2", "고3"]],
  ["상태", "분석 상태", ["전체 상태", "완료", "분석 중", "대기", "실패"]],
];

function ListFilterBar() {
  return (
    <div className={lib.filterBar} role="group" aria-label="시험지 거르기">
      <div className={lib.filterSelects}>
        {FILTERS.map(([name, label, options]) => (
          <span key={name} className={lib.filterField}>
            <span className={lib.filterName} aria-hidden="true">
              {name}
            </span>
            <select aria-label={label} defaultValue={options[0]}>
              {options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </span>
        ))}
      </div>
      <div className={lib.filterFind}>
        <input
          type="search"
          className={lib.filterSearch}
          aria-label="시험지 검색"
          placeholder="제목 · 학교로 찾기"
        />
        <span className={lib.filterEnd}>
          <p className={lib.filterCount} role="status">
            <strong>{TOTAL_PAPERS}</strong>개
          </p>
        </span>
      </div>
    </div>
  );
}

const SR = ({ children }: { children: string }) => (
  <span className={s.sr}>{children}</span>
);

function ListScreen({ onOpen }: { onOpen: () => void }) {
  const rows = PAPERS.slice(0, 8);
  return (
    <>
      <ListTop />
      {/* 거르기 줄 · 표 — «내 시험지»(PrivateLibrary)와 같은 부품. 바깥 여백은 작업실 것을 쓰므로 0 */}
      <div className={lib.library} style={{ padding: 0 }}>
        <ListFilterBar />
        <div className={lib.board}>
          <table className={lib.table} aria-label="시험지 목록">
            <thead>
              <tr>
                <th scope="col" className={lib.numberCell}>
                  번호
                </th>
                <th scope="col" className={lib.titleCell}>
                  시험지
                </th>
                <th scope="col" className={s.statusCell}>
                  분석
                </th>
                <th scope="col" className={s.statusCell}>
                  총평
                </th>
                <th scope="col" className={s.ownerCell}>
                  만든 사람
                </th>
                <th scope="col" className={lib.updatedCell}>
                  올린 날
                </th>
                <th scope="col" className={s.openCell}>
                  <SR>열기</SR>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.title}>
                  <td className={lib.numberCell}>{TOTAL_PAPERS - i}</td>
                  <td className={lib.titleCell}>
                    <button
                      type="button"
                      className={lib.titleButton}
                      onClick={onOpen}
                    >
                      {p.title}
                    </button>
                    <small>
                      {p.grade} · {p.questions}문항 · 100점 만점
                    </small>
                  </td>
                  <td className={s.statusCell}>
                    <Badge status={p.analysis} />
                  </td>
                  <td className={s.statusCell}>
                    <Badge status={p.summary} />
                  </td>
                  <td className={s.ownerCell}>{p.owner}</td>
                  <td className={lib.updatedCell}>{p.uploaded}</td>
                  <td className={s.openCell}>
                    <button
                      type="button"
                      className={w.outlineButton}
                      onClick={onOpen}
                    >
                      열기
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Pager text="26개 중 1–8 · 1 / 4쪽" />
    </>
  );
}

/* ───────────── 시험지 한 장 — mathlab 시험지 화면 그대로(BasicAnalysis.tsx) ───────────── */

function CommentList({ qs }: { qs: readonly AQ[] }) {
  return (
    <ul className={`${s.panel} ${s.comments}`}>
      {qs
        .filter((q) => q.comment)
        .slice(0, 5)
        .map((q) => (
          <li key={q.no}>
            <span>
              <b>{q.no}번</b>
              <small>
                {q.points}점 · {q.diff}단계
              </small>
            </span>
            <span>
              {q.comment}
              <small>{q.topic.split(" > ").slice(1).join(" › ")}</small>
            </span>
          </li>
        ))}
    </ul>
  );
}

function PlanPanel() {
  return (
    <section className={`${s.panel} ${s.section}`} aria-label="학습 대책">
      <ol className={s.plan}>
        {PLAN.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
    </section>
  );
}

type Sub = "basic" | "comments" | "plan";

function PaperTop({ onBack, qs }: { onBack: () => void; qs: readonly AQ[] }) {
  return (
    <>
      <div className={s.backRow}>
        <button type="button" className={s.back} onClick={onBack}>
          <span className={s.backIcon}>
            <Icon name="chevron" size={18} />
          </span>
          시험지 목록
        </button>
        <span className={s.backRowSide}>
          <button type="button" className={w.outlineButton}>
            <span className={s.backIcon}>
              <Icon name="chevron" size={18} />
            </span>
            앞 시험지
          </button>
          <button type="button" className={w.outlineButton}>
            다음 시험지
            <Icon name="chevron" size={18} />
          </button>
        </span>
      </div>
      <PaperHead
        title="한빛중 2026 1학기 중간"
        grade="중1"
        qs={qs}
        actions={
          <button type="button" className={w.outlineButton}>
            <Icon name="plus" size={18} />
            문제은행에 추가
          </button>
        }
      />
    </>
  );
}

/* ───────────── 폭 — 넓은 화면에서 오른쪽이 비는 문제(원장님 2026-12-07) ───────────── */

type Width = "W1" | "W2" | "W3" | "W4";
const WIDTHS: readonly { id: Width; name: string; note: string }[] = [
  {
    id: "W1",
    name: "지금",
    note: "본문 1,040px · 왼쪽에 붙임. 넓은 화면에서 오른쪽이 빈다.",
  },
  {
    id: "W2",
    name: "가운데",
    note: "mathlab 본문 폭 960px 를 가운데에 둔다. 빈 곳이 양쪽으로 나뉜다.",
  },
  {
    id: "W3",
    name: "넓게",
    note: "오늘의 작업 · 내 시험지처럼 1,500px 까지 채운다. 차트 두 칸과 문항 표가 넓어진다.",
  },
  {
    id: "W4",
    name: "목록 칸",
    note: "mathlab 처럼 왼쪽에 시험지 목록 칸(280px)을 두고 본문 960px. 화면이 1,400px 보다 좁으면 목록 칸을 숨긴다.",
  },
];

const FRAME_STYLE: Record<Width, CSSProperties | undefined> = {
  W1: undefined,
  W2: { maxWidth: 960, marginInline: "auto", width: "100%" },
  W3: { maxWidth: 1500 },
  W4: { maxWidth: 960, marginInline: "auto", width: "100%" },
};

function PaperRail() {
  const [query, setQuery] = useState("");
  const rows = PAPERS.filter((p) => p.title.includes(query.trim()));
  return (
    <aside className={s.rail} aria-label="시험지 목록">
      <div className={s.railHead}>
        <strong>시험지</strong>
        <span>{PAPERS.length}</span>
      </div>
      <label className={s.railSearch}>
        <span className={s.sr}>시험지 찾기</span>
        <input
          type="search"
          placeholder="학교 · 시험 이름"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <ul className={s.railList}>
        {rows.map((p) => (
          <li key={p.title}>
            <button
              type="button"
              aria-current={p.title === PAPERS[0].title ? "page" : undefined}
            >
              <span>{p.title}</span>
              <small>
                {p.grade} · {p.questions}문항
              </small>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function PaperScreen({ width, onBack }: { width: Width; onBack: () => void }) {
  const [qs, setQs] = useState<readonly AQ[]>(PAPER_QUESTIONS);
  const [sub, setSub] = useState<Sub>("basic");
  const onPatch = (no: string, patch: Partial<AQ>) =>
    setQs((prev) => prev.map((q) => (q.no === no ? { ...q, ...patch } : q)));
  const tabs: readonly (readonly [Sub, string, string?])[] = [
    ["basic", "기본 분석"],
    ["comments", "AI 코멘트", String(qs.length)],
    ["plan", "학습 대책"],
  ];
  const paper = (
    <PaperFrame style={FRAME_STYLE[width]}>
      <PaperTop onBack={onBack} qs={qs} />
      <SchoolStats />
      <CommentaryBar />
      <SubTabs<Sub> items={tabs} value={sub} onChange={setSub} />
      {sub === "basic" && <BasicAnalysis qs={qs} onPatch={onPatch} />}
      {sub === "comments" && <CommentList qs={qs} />}
      {sub === "plan" && <PlanPanel />}
    </PaperFrame>
  );
  if (width !== "W4") return paper;
  return (
    <div className={s.withRail}>
      <PaperRail />
      {paper}
    </div>
  );
}

/* ───────────── 페이지 ───────────── */

export function ExamAnalysisHifi() {
  const [screen, setScreen] = useState<Screen>("list");
  const [width, setWidth] = useState<Width>("W1");
  const currentWidth = WIDTHS.find((x) => x.id === width) ?? WIDTHS[0];
  return (
    <Shell>
      <main className={w.viewContent}>
        {/* 폭을 고르시면 이 줄째 걷는다 */}
        <section className={s.devbar} aria-label="폭 고르기">
          <div className={s.devHead}>
            <strong>시험지 화면의 폭</strong>
            <span>예시 자료 · 저장하지 않음</span>
          </div>
          <div className={s.devGroup} role="group" aria-label="폭">
            {WIDTHS.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={width === x.id}
                onClick={() => {
                  setWidth(x.id);
                  setScreen("paper");
                }}
              >
                {x.id} {x.name}
              </button>
            ))}
          </div>
          <p className={s.devNote}>
            {currentWidth.id} — {currentWidth.note}
          </p>
        </section>
        {screen === "list" ? (
          <ListScreen onOpen={() => setScreen("paper")} />
        ) : (
          <PaperScreen width={width} onBack={() => setScreen("list")} />
        )}
      </main>
    </Shell>
  );
}
