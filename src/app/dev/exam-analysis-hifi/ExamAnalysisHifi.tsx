"use client";

import { useState, type ReactNode } from "react";

import { TodayMathMark } from "@/components/brand/TodayMathMark";
import Icon, {
  type WorkspaceIconName,
} from "@/components/unified/WorkspaceIcon";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import tv from "@/components/unified/TeachingView.module.css";
import w from "@/components/unified/Workroom.module.css";

import {
  CHIPS,
  LOOKS,
  PAPER_QUESTIONS,
  PAPERS,
  PLAN,
  TOTAL,
  TOTAL_NOTE,
  TOTAL_PAPERS,
  type AQ,
  type FlowStep,
  type Look,
  type Paper,
  type Status,
} from "./fixtures";
import {
  avgConfidence,
  BasicAnalysis,
  CommentaryBar,
  PaperFrame,
  PaperHead,
  SchoolStats,
  weightedAverage,
} from "./BasicAnalysis";
import s from "./ExamAnalysisHifi.module.css";

/**
 * 기출분석 Hi-fi 4가지 — 원장님이 고르신 Wire B «목록 표 → 시험지 한 장» 위에서.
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

function Field({ name, value }: { name: string; value: string }) {
  return (
    <label className={s.field}>
      <span className={s.fieldName} aria-hidden="true">
        {name}
      </span>
      <select aria-label={name} defaultValue={value}>
        <option>{value}</option>
      </select>
      <span className={s.fieldIcon}>
        <Icon name="down" size={14} />
      </span>
    </label>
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

function Toolbar() {
  return (
    <div className={s.toolbar}>
      <label className={s.search}>
        <Icon name="search" size={18} />
        <input aria-label="제목 · 학교 검색" placeholder="제목 · 학교 검색" />
      </label>
      <div className={s.band}>
        <Field name="과목" value="전체" />
        <Field name="학년" value="전체" />
        <Field name="상태" value="전체" />
      </div>
      <p className={s.count}>
        시험지<span>{TOTAL_PAPERS}개</span>
      </p>
    </div>
  );
}

const SR = ({ children }: { children: string }) => (
  <span className={s.sr}>{children}</span>
);

function Flow({ steps }: { steps: readonly FlowStep[] }) {
  return (
    <span className={s.flow}>
      {steps.map(([k, label], i) => (
        <span key={label} className={s.flowItem}>
          {i > 0 ? (
            <span className={s.flowArrow} aria-hidden="true">
              <Icon name="chevron" size={12} />
            </span>
          ) : null}
          <span className={s.flowStep} data-k={k}>
            {k === "done" ? <Icon name="check" size={13} /> : null}
            {label}
            {k === "now"
              ? " 차례"
              : k === "run"
                ? " 중"
                : k === "err"
                  ? " 실패"
                  : k === "wait"
                    ? " 대기"
                    : ""}
          </span>
        </span>
      ))}
    </span>
  );
}

function ListScreen({ look, onOpen }: { look: Look; onOpen: () => void }) {
  const [chip, setChip] = useState("전체");
  const rows = look === "H4" ? PAPERS : PAPERS.slice(0, 8);
  const titleCell = (p: Paper) => (
    <td>
      <button
        type="button"
        className={look === "H4" ? s.titleDense : s.titleButton}
        onClick={onOpen}
      >
        {p.title}
      </button>
      {look !== "H4" && (
        <small className={s.meta}>
          {p.grade} · {p.questions}문항{look === "H3" ? "" : " · 100점 만점"}
        </small>
      )}
      {look === "H2" && (
        <span className={s.preview} data-muted={p.preview[0] || undefined}>
          {p.preview[1]}
        </span>
      )}
    </td>
  );
  const open = (label = "열기", primary = false) => (
    <td className={s.right}>
      <button
        type="button"
        className={`${s.rowButton} ${primary ? s.rowPrimary : ""}`}
        onClick={onOpen}
      >
        {label}
      </button>
    </td>
  );
  return (
    <>
      <ListTop />
      {look === "H3" && (
        <div className={s.chips} role="group" aria-label="진행으로 거르기">
          {CHIPS.map(([label, n]) => (
            <button
              key={label}
              type="button"
              className={s.chip}
              aria-pressed={chip === label}
              onClick={() => setChip(label)}
            >
              {label}
              <b>{n}</b>
            </button>
          ))}
        </div>
      )}
      <Toolbar />
      <div className={`${s.board} ${look === "H4" ? s.dense : ""}`}>
        <div className={s.scroll}>
          <table className={s.table} aria-label="시험지 목록">
            <thead>
              <tr>
                <th className={s.numCell}>번호</th>
                <th>{look === "H2" ? "시험지 · 총평 첫 줄" : "시험지"}</th>
                {look === "H4" && <th style={{ width: 132 }}>학년 · 과목</th>}
                {look === "H4" && <th style={{ width: 64 }}>문항</th>}
                {look === "H3" ? (
                  <th style={{ width: 300 }}>진행</th>
                ) : (
                  <th style={{ width: 100 }}>분석</th>
                )}
                {(look === "H1" || look === "H4") && (
                  <th style={{ width: 100 }}>총평</th>
                )}
                {look !== "H4" && <th style={{ width: 96 }}>만든 사람</th>}
                <th style={{ width: 112 }}>올린 날</th>
                <th style={{ width: look === "H3" ? 120 : 88 }}>
                  <SR>{look === "H3" ? "다음 할 일" : "열기"}</SR>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.title}>
                  <td className={s.numCell}>{TOTAL_PAPERS - i}</td>
                  {titleCell(p)}
                  {look === "H4" && <td>{p.grade}</td>}
                  {look === "H4" && <td className={s.num}>{p.questions}</td>}
                  {look === "H3" ? (
                    <td>
                      <Flow steps={p.flow} />
                    </td>
                  ) : (
                    <td>
                      <Badge status={p.analysis} />
                    </td>
                  )}
                  {(look === "H1" || look === "H4") && (
                    <td>
                      <Badge status={p.summary} />
                    </td>
                  )}
                  {look !== "H4" && <td>{p.owner}</td>}
                  <td className={`${s.num} ${s.mutedText}`}>{p.uploaded}</td>
                  {look === "H3" ? open(p.next, p.next !== "열기") : open()}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Pager
        text={
          look === "H4" ? "26개 중 1–12 · 1 / 3쪽" : "26개 중 1–8 · 1 / 4쪽"
        }
      />
    </>
  );
}

/* ───────────── 시험지 한 장 — mathlab 시험지 화면 그대로(BasicAnalysis.tsx) ───────────── */

function SummaryControls() {
  return (
    <div className={s.totalControls}>
      <button type="button" className={w.primaryButton}>
        블로그용 총평지
      </button>
      <button type="button" className={w.outlineButton}>
        재분석
      </button>
      <label className={s.check}>
        <input type="checkbox" defaultChecked />
        주변 (3교)
      </label>
      <label className={s.check}>
        <input type="checkbox" defaultChecked />
        연도 (2건)
      </label>
    </div>
  );
}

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

function PlanPanel({ title = true }: { title?: boolean }) {
  return (
    <section className={`${s.panel} ${s.section}`} aria-label="학습 대책">
      {title && <h2>학습 대책</h2>}
      <ol className={s.plan}>
        {PLAN.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
    </section>
  );
}

function Steps() {
  return (
    <ol className={s.steps} aria-label="진행">
      <li data-k="done">
        <span className={s.stepKey}>
          <Icon name="check" size={15} />
        </span>
        <span>
          분석<small>끝 · 2026.05.02</small>
        </span>
      </li>
      <li data-k="done">
        <span className={s.stepKey}>
          <Icon name="check" size={15} />
        </span>
        <span>
          총평<small>끝 · 2026.05.03</small>
        </span>
      </li>
      <li data-k="now" aria-current="step">
        <span className={s.stepKey}>3</span>
        <span>
          블로그 글<small>지금 할 일</small>
        </span>
      </li>
      <li className={s.stepAction}>
        <button type="button" className={w.primaryButton}>
          블로그용 총평지
          <Icon name="arrow" size={18} />
        </button>
      </li>
    </ol>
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

function ReadGrid({ qs }: { qs: readonly AQ[] }) {
  const total = qs.reduce((a, q) => a + q.points, 0);
  return (
    <div className={s.readGrid}>
      <div className={s.stack}>
        <section className={`${s.panel} ${s.read}`} aria-labelledby="read-h">
          <h2 id="read-h">AI 시험 총평</h2>
          <p className={s.readBody}>{TOTAL}</p>
          <p className={s.caption}>시험 전체에 대한 종합 평가 · {TOTAL_NOTE}</p>
          <div className={s.readOptions}>
            <SummaryControls />
          </div>
        </section>
        <PlanPanel />
      </div>
      <aside className={`${s.panel} ${s.glance}`} aria-labelledby="glance-h">
        <h2 id="glance-h">시험 한눈</h2>
        <dl>
          <div>
            <dt>시험 난이도</dt>
            <dd>{weightedAverage(qs).toFixed(1)}단계</dd>
          </div>
          <div>
            <dt>분석 신뢰도</dt>
            <dd>{avgConfidence(qs)}%</dd>
          </div>
          <div>
            <dt>배점 합</dt>
            <dd>
              {Math.round(total * 10) / 10} / 100{" "}
              <Badge
                status={total === 100 ? ["ok", "맞음"] : ["warn", "확인"]}
              />
            </dd>
          </div>
          <div>
            <dt>문항</dt>
            <dd>
              객관식 {qs.filter((q) => q.format === "objective").length} ·
              서술형 {qs.filter((q) => q.format === "essay").length}
            </dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}

function PaperScreen({ look, onBack }: { look: Look; onBack: () => void }) {
  const [qs, setQs] = useState<readonly AQ[]>(PAPER_QUESTIONS);
  const [sub, setSub] = useState<Sub>("basic");
  const onPatch = (no: string, patch: Partial<AQ>) =>
    setQs((prev) => prev.map((q) => (q.no === no ? { ...q, ...patch } : q)));
  const tabs: (readonly [Sub, string, string?])[] = [
    ["basic", "기본 분석"],
    ["comments", "AI 코멘트", String(qs.length)],
  ];
  if (look !== "H2") tabs.push(["plan", "학습 대책"]);
  return (
    <PaperFrame>
      <PaperTop onBack={onBack} qs={qs} />
      {look === "H3" && <Steps />}
      <SchoolStats />
      {look === "H2" ? <ReadGrid qs={qs} /> : <CommentaryBar />}
      <SubTabs<Sub> items={tabs} value={sub} onChange={setSub} />
      {sub === "basic" && (
        <BasicAnalysis qs={qs} onPatch={onPatch} tableFirst={look === "H4"} />
      )}
      {sub === "comments" && <CommentList qs={qs} />}
      {sub === "plan" && <PlanPanel title={false} />}
    </PaperFrame>
  );
}

/* ───────────── 페이지 ───────────── */

export function ExamAnalysisHifi() {
  const [look, setLook] = useState<Look>("H1");
  const [screen, setScreen] = useState<Screen>("list");
  const current = LOOKS.find((l) => l.id === look) ?? LOOKS[0];
  return (
    <Shell>
      <main className={w.viewContent}>
        <section className={s.devbar} aria-label="시안 고르기">
          <div className={s.devHead}>
            <strong>기출분석 Hi-fi</strong>
            <span>Wire B 위 4가지 · 예시 자료 · 저장하지 않음</span>
          </div>
          <div className={s.devGroup} role="group" aria-label="안">
            {LOOKS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={look === l.id}
                onClick={() => setLook(l.id)}
              >
                {l.id} {l.name}
              </button>
            ))}
          </div>
          <div className={s.devGroup} role="group" aria-label="화면">
            <button
              type="button"
              aria-pressed={screen === "list"}
              onClick={() => setScreen("list")}
            >
              ① 목록
            </button>
            <button
              type="button"
              aria-pressed={screen === "paper"}
              onClick={() => setScreen("paper")}
            >
              ② 시험지
            </button>
          </div>
          <p className={s.devNote}>{current.note}</p>
        </section>
        {screen === "list" ? (
          <ListScreen
            key={look}
            look={look}
            onOpen={() => setScreen("paper")}
          />
        ) : (
          <PaperScreen
            key={look}
            look={look}
            onBack={() => setScreen("list")}
          />
        )}
      </main>
    </Shell>
  );
}
