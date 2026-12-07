"use client";

import { useState, type ReactNode } from "react";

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
  type Paper,
  type Status,
} from "./fixtures";
import {
  BasicAnalysis,
  CommentaryBar,
  PaperFrame,
  PaperHead,
  SchoolStats,
} from "./BasicAnalysis";
import { AnalysisAdmin } from "./AnalysisAdmin";
import s from "./ExamAnalysisHifi.module.css";
import { SchoolTrends } from "./SchoolTrends";
import { UploadForm } from "./UploadForm";

/**
 * 기출분석 시안 — Wire B «목록 표 → 시험지 한 장» · Hi-fi H1 «mathlab 화면 그대로»(원장님 2026-12-07).
 * 옆 메뉴 · 단추 · 화면 머리 · 탭은 작업실의 실제 부품(Workroom · WorkspacePageHeader · 수업 관리 탭)이다.
 * ⚠️ 아무것도 저장 · 호출하지 않는다. 단추는 화면 넘김과 보기 바꾸기만 한다.
 */

/** 탭 셋(시험지 · 학교 경향 · 분석 관리) + 시험지 한 장 + 시험지 올리기 */
type Tab = "papers" | "trends" | "admin";
type Screen = Tab | "paper" | "upload";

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

function Shell({
  children,
  onExamAnalysis,
}: {
  children: ReactNode;
  onExamAnalysis: () => void;
}) {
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
                  onClick={item.icon === "exam" ? onExamAnalysis : undefined}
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

const PAGE_TABS: readonly (readonly [Tab, string])[] = [
  ["papers", "시험지"],
  ["trends", "학교 경향"],
  ["admin", "분석 관리"],
];

function PageTabs({
  value,
  onChange,
}: {
  value: Tab;
  onChange: (t: Tab) => void;
}) {
  return (
    <div role="tablist" aria-label="기출분석 메뉴" className={tv.tabs}>
      {PAGE_TABS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          tabIndex={value === id ? 0 : -1}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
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

function ListTop({
  tab,
  onTab,
  onUpload,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  onUpload: () => void;
}) {
  return (
    <>
      <WorkspacePageHeader
        title="기출분석"
        description="시험지를 올리면 문항마다 단원 · 난이도 · 유형을 나누고 시험 총평을 만듭니다."
      >
        <button type="button" className={w.primaryButton} onClick={onUpload}>
          <Icon name="upload" size={18} />
          시험지 올리기
        </button>
      </WorkspacePageHeader>
      <PageTabs value={tab} onChange={onTab} />
    </>
  );
}

/** 거르기 줄 — «내 시험지»의 거르기 줄(LibraryFilterBar)과 같은 부품 · 같은 차례(거르기 칸 → 찾기 → 결과 수).
 *  과목 칸은 없다 — 오늘의 수학은 수학만 다룬다. 칸은 표에서 눈으로 확인할 수 있는 것만(원장님 2026-12-07). */
type FilterKey = "grade" | "analysis" | "summary" | "owner";
type Filters = Record<FilterKey, string> & { q: string };
const NO_FILTER: Filters = {
  grade: "",
  analysis: "",
  summary: "",
  owner: "",
  q: "",
};
const gradeOf = (p: Paper) => p.grade.split(" ")[0];
const uniq = (xs: readonly string[]) => [...new Set(xs)];
const FILTERS: readonly (readonly [
  FilterKey,
  string,
  string,
  readonly string[],
])[] = [
  ["grade", "학년", "전체 학년", ["중1", "중2", "중3", "고1", "고2", "고3"]],
  ["analysis", "분석", "전체", uniq(PAPERS.map((p) => p.analysis[1]))],
  ["summary", "총평", "전체", uniq(PAPERS.map((p) => p.summary[1]))],
  ["owner", "만든 사람", "전체", uniq(PAPERS.map((p) => p.owner))],
];
const valueOf: Record<FilterKey, (p: Paper) => string> = {
  grade: gradeOf,
  analysis: (p) => p.analysis[1],
  summary: (p) => p.summary[1],
  owner: (p) => p.owner,
};
const isFiltered = (f: Filters) =>
  Object.values(f).some((v) => v.trim() !== "");
function filterPapers(f: Filters) {
  const q = f.q.trim();
  return PAPERS.filter(
    (p) =>
      FILTERS.every(([k]) => !f[k] || valueOf[k](p) === f[k]) &&
      (!q || p.title.includes(q)),
  );
}

function ListFilterBar({
  value,
  onChange,
  count,
}: {
  value: Filters;
  onChange: (next: Filters) => void;
  count: number;
}) {
  return (
    <div className={lib.filterBar} role="group" aria-label="시험지 거르기">
      <div className={lib.filterSelects}>
        {FILTERS.map(([key, name, all, options]) => (
          <span key={key} className={lib.filterField}>
            <span className={lib.filterName} aria-hidden="true">
              {name}
            </span>
            <select
              aria-label={name}
              value={value[key]}
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
            >
              <option value="">{all}</option>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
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
          value={value.q}
          onChange={(e) => onChange({ ...value, q: e.target.value })}
        />
        <span className={lib.filterEnd}>
          <p className={lib.filterCount} role="status">
            <strong>{count}</strong>개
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
  const [filters, setFilters] = useState<Filters>(NO_FILTER);
  const filtered = isFiltered(filters);
  // 시안 자료는 12장뿐이라, 거르지 않았을 때만 «26개 중 1–8»의 운영 모양을 보인다
  const matched = filtered ? filterPapers(filters) : PAPERS;
  const rows = matched.slice(0, 8);
  const count = filtered ? matched.length : TOTAL_PAPERS;
  return (
    <>
      {/* 거르기 줄 · 표 — «내 시험지»(PrivateLibrary)와 같은 부품. 바깥 여백은 작업실 것을 쓰므로 0 */}
      <div className={lib.library} style={{ padding: 0 }}>
        <ListFilterBar value={filters} onChange={setFilters} count={count} />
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
                  <td className={lib.numberCell}>{count - i}</td>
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
      {rows.length === 0 ? (
        <p className={s.empty}>맞는 시험지가 없습니다.</p>
      ) : (
        <Pager
          text={`${count}개 중 1–${rows.length} · 1 / ${Math.ceil(count / 8)}쪽`}
        />
      )}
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

/** 시험지 머리 — 목록으로 가는 단추는 두지 않는다. 옆 메뉴 «기출분석»을 누르면 목록이다(원장님 2026-12-07). */
function PaperTop({ qs }: { qs: readonly AQ[] }) {
  return (
    <>
      <PaperHead
        title="한빛중 2026 1학기 중간"
        grade="중1"
        qs={qs}
        actions={
          // A안(원장님 2026-12-07) — 공용 문제은행 대신 이 시험지 원본을 «문제 추출»로 연다.
          // 계정의 실제 메뉴에 «문제 추출»과 «기출분석»이 둘 다 켜져 있을 때만 선다(문구 확정 2026-12-07).
          <button type="button" className={w.outlineButton}>
            <Icon name="crop" size={18} />
            문제 추출로 열기
          </button>
        }
      />
    </>
  );
}

function PaperScreen() {
  const [qs, setQs] = useState<readonly AQ[]>(PAPER_QUESTIONS);
  const [sub, setSub] = useState<Sub>("basic");
  const onPatch = (no: string, patch: Partial<AQ>) =>
    setQs((prev) => prev.map((q) => (q.no === no ? { ...q, ...patch } : q)));
  const tabs: readonly (readonly [Sub, string, string?])[] = [
    ["basic", "기본 분석"],
    ["comments", "AI 코멘트", String(qs.length)],
    ["plan", "학습 대책"],
  ];
  return (
    <PaperFrame>
      <PaperTop qs={qs} />
      <SchoolStats />
      <CommentaryBar />
      <SubTabs<Sub> items={tabs} value={sub} onChange={setSub} />
      {sub === "basic" && <BasicAnalysis qs={qs} onPatch={onPatch} />}
      {sub === "comments" && <CommentList qs={qs} />}
      {sub === "plan" && <PlanPanel />}
    </PaperFrame>
  );
}

/* ───────────── 페이지 ───────────── */

export function ExamAnalysisHifi() {
  const [screen, setScreen] = useState<Screen>("papers");
  const tab: Tab =
    screen === "trends" || screen === "admin" ? screen : "papers";
  const top = (
    <ListTop tab={tab} onTab={setScreen} onUpload={() => setScreen("upload")} />
  );
  return (
    <Shell onExamAnalysis={() => setScreen("papers")}>
      <main className={w.viewContent}>
        {screen === "papers" && (
          <>
            {top}
            <ListScreen onOpen={() => setScreen("paper")} />
          </>
        )}
        {screen === "trends" && (
          <>
            {top}
            <SchoolTrends />
          </>
        )}
        {screen === "admin" && (
          <>
            {top}
            <AnalysisAdmin />
          </>
        )}
        {screen === "upload" && (
          <>
            {top}
            <UploadForm
              onDone={() => setScreen("papers")}
              onCancel={() => setScreen("papers")}
            />
          </>
        )}
        {screen === "paper" && <PaperScreen />}
      </main>
    </Shell>
  );
}
