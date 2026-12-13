"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import ConfirmDialog from "@/components/unified/ConfirmDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import tv from "@/components/unified/TeachingView.module.css";
import lib from "@/components/unified/PrivateLibrary.module.css";
import w from "@/components/unified/Workroom.module.css";
import type {
  ExamCommentaryState,
  ExamPaperDetail,
  ExamPaperListResponse,
  ExamPaperStatus,
} from "@/contracts/examAnalysis.contract";
import { ANALYZING_STEP_LOGS } from "@/lib/exam-analysis/analyzing-progress-copy";
import { EXAM_ANALYSIS_UPLOAD_NOTE } from "@/lib/exam-analysis/gate";
import {
  extractPromptVersion,
  isStalePromptVersion,
  CURRENT_PROMPT_VERSION,
} from "@/lib/exam-analysis/shared/constants";
import type { ExamStats } from "@/lib/exam-analysis/shared/exam-stats";
import type { AnalysisCompleteness } from "@/lib/exam-analysis/types";

import { toAQ, toQuestionPatch, topicGroupsOf, type AQ } from "./analysisView";
import {
  BasicAnalysis,
  PaperFrame,
  PaperHead,
  SchoolStats,
  SchoolStatsIcon,
} from "./BasicAnalysis";
import { CommentarySection } from "./commentary/CommentarySection";
import { prepareCommentaryAfterAnalysis } from "./commentary/commentaryRuns";
import {
  analyzeExamPaper,
  deleteExamPaper,
  generateCommentary,
  generateCommentaryMetadata,
  listExamPapers,
  patchExamQuestion,
  readExamPaper,
  saveExamStats,
  type ExamListParams,
} from "./examAnalysisClient";
import s from "./ExamAnalysisView.module.css";
import { PickField, PickList, PickOption } from "./PickField";
import { StudyStrategyTab } from "./StudyStrategyTab";
import { UploadForm } from "./UploadForm";
import { SchoolTrendsPanel } from "./trends/SchoolTrendsPanel";

/**
 * 기출분석(옆 메뉴 «기출분석») — 시안 `/dev/exam-analysis-hifi` 의 Wire B «목록 표 → 시험지 한 장» · Hi-fi H1.
 * 머리 · 탭 · 거르기 줄 · 표는 작업실의 실제 부품(WorkspacePageHeader · 수업 관리 탭 · «내 시험지» 거르기 줄 · 표)이다.
 * 시험지에서 목록으로 가는 단추는 두지 않는다 — 옆 메뉴 «기출분석»을 다시 누르면 목록이다(원장님 2026-12-07).
 * 작업실은 그때 이 화면을 새로 그린다(`key`).
 */

type Tab = "papers" | "trends";
type Screen =
  | { kind: "papers" }
  | { kind: "trends" }
  | { kind: "upload" }
  /** autoStart — 방금 올린 시험지(원장님 2026-12-08 «업로드하면 바로 분석시작되게») */
  | { kind: "paper"; id: string; autoStart?: boolean };

export default function ExamAnalysisView({
  initialUpload,
  onOpenInStudio,
}: {
  /**
   * 문제 추출의 [기출분석 하기]가 넘긴 파일(검토서 §6 A안 · 원장님 2026-12-07) — 이 파일을 붙인 «시험지 업로드»로 연다.
   * 처음 그릴 때만 읽는다(작업실은 그때 이 화면을 새로 그린다 — `key`). 취소하거나 올리면 다시 붙이지 않는다.
   */
  initialUpload?: readonly File[];
  /**
   * 시험지 원본을 «문제 추출»로 연다(같은 A안). 🔴 «문제 추출»과 «기출분석»이 둘 다 켜진 계정에만 작업실이 넘긴다 —
   * 없으면 [문제 추출로 열기]를 그리지 않는다.
   */
  onOpenInStudio?: (paperId: string) => void;
} = {}) {
  const [screen, setScreen] = useState<Screen>(
    initialUpload?.length ? { kind: "upload" } : { kind: "papers" },
  );
  const [carried, setCarried] = useState(initialUpload);
  // 목록이 알려 준다(지점이 없는 계정은 올리지 못한다). 처음 읽기 전에는 단추 자리를 비워 둔다.
  const [canUpload, setCanUpload] = useState<boolean | null>(null);
  const uid = useId();
  const ids: TabIds<Tab> = {
    tab: (t) => `${uid}-tab-${t}`,
    panel: (t) => `${uid}-panel-${t}`,
  };
  if (screen.kind === "paper")
    return (
      <PaperScreen
        id={screen.id}
        autoStart={screen.autoStart}
        onOpenInStudio={onOpenInStudio}
      />
    );
  // 올리기 양식은 «시험지» 탭 안이다. 탭 줄은 한 자리에 그대로 둔다 — 화살표로 옮겨도 초점이 탭에 남는다.
  const tab: Tab = screen.kind === "trends" ? "trends" : "papers";
  return (
    <>
      <ListTop
        ids={ids}
        tab={tab}
        canUpload={canUpload}
        onTab={(next) => setScreen({ kind: next })}
        onUpload={() => setScreen({ kind: "upload" })}
      />
      <section
        role="tabpanel"
        id={ids.panel(tab)}
        aria-labelledby={ids.tab(tab)}
        tabIndex={0}
      >
        {screen.kind === "papers" && (
          <ListScreen
            onCanUpload={setCanUpload}
            onOpen={(id) => setScreen({ kind: "paper", id })}
          />
        )}
        {screen.kind === "trends" && <SchoolTrendsPanel />}
        {screen.kind === "upload" && (
          <UploadForm
            initialFiles={carried}
            onDone={(id) => {
              setCarried(undefined);
              setScreen({ kind: "paper", id, autoStart: true });
            }}
            onCancel={() => {
              setCarried(undefined);
              setScreen({ kind: "papers" });
            }}
          />
        )}
      </section>
    </>
  );
}

/* ───────────── 탭 줄의 키 — 수업 관리(`TeachingView` 의 moveTab)와 같다 ───────────── */

export type TabIds<T extends string> = {
  tab: (id: T) => string;
  panel: (id: T) => string;
};

/** 고른 탭만 Tab 차례에 있고(roving tabindex), ←/→ 는 돌아 옆 탭 · Home/End 는 처음 · 끝. 옮기면 그 탭을 고른다. */
function tabKeyTarget(
  key: string,
  index: number,
  length: number,
): number | null {
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  if (key === "ArrowRight") return (index + 1) % length;
  if (key === "ArrowLeft") return (index + length - 1) % length;
  return null;
}

function moveTab<T extends string>(
  event: KeyboardEvent<HTMLButtonElement>,
  order: readonly T[],
  current: T,
  ids: TabIds<T>,
  onChange: (next: T) => void,
) {
  const next = tabKeyTarget(event.key, order.indexOf(current), order.length);
  if (next === null) return;
  event.preventDefault();
  const target = order[next]!;
  if (target !== current) onChange(target);
  document.getElementById(ids.tab(target))?.focus();
}

/* ───────────── 머리 · 탭 ───────────── */

const PAGE_TABS: readonly (readonly [Tab, string])[] = [
  ["papers", "시험지"],
  ["trends", "학교 경향"],
];

/**
 * 목록 머리 — 오늘 영어 «기출분석»(2026-12-08)도 쓴다(탭 둘 같음). 탭이 하나뿐이면 탭 줄을 그리지 않는다.
 */
export function ListTop({
  ids,
  tab,
  canUpload,
  onTab,
  onUpload,
  tabs = PAGE_TABS,
}: {
  ids: TabIds<Tab>;
  tab: Tab;
  canUpload: boolean | null;
  onTab: (t: Tab) => void;
  onUpload: () => void;
  tabs?: readonly (readonly [Tab, string])[];
}) {
  const order = tabs.map(([id]) => id);
  return (
    <>
      <WorkspacePageHeader
        title="기출분석"
        description="시험지의 문항별 단원 · 난이도 · 유형을 분석합니다."
      >
        {canUpload === true && (
          <button type="button" className={w.primaryButton} onClick={onUpload}>
            <Icon name="upload" size={18} />
            시험지 올리기
          </button>
        )}
        {/* 지점이 없는 일반 계정은 올리면 403 이다 — 누를 수 있는데 막히는 단추 대신 까닭을 그 자리에.
            지점 없는 최고관리자는 서버가 canUpload 를 참으로 준다(«지점 없음» 시험지 · 원장님 2026-12-08) */}
        {canUpload === false && (
          <p className={s.uploadNote}>{EXAM_ANALYSIS_UPLOAD_NOTE}</p>
        )}
      </WorkspacePageHeader>
      {tabs.length > 1 && (
        <div role="tablist" aria-label="기출분석 메뉴" className={tv.tabs}>
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={ids.tab(id)}
              aria-selected={tab === id}
              aria-controls={ids.panel(id)}
              tabIndex={tab === id ? 0 : -1}
              onKeyDown={(e) => moveTab(e, order, tab, ids, onTab)}
              onClick={() => onTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/* ───────────── 목록 ───────────── */

type Tone = "ok" | "run" | "warn" | "err" | "plain";
const ANALYSIS_BADGE: Record<ExamPaperStatus, readonly [Tone, string]> = {
  COMPLETED: ["ok", "완료"],
  ANALYZING: ["run", "분석 중"],
  FAILED: ["err", "실패"],
  PENDING: ["plain", "대기"],
};
const SUMMARY_BADGE: Record<ExamCommentaryState, readonly [Tone, string]> = {
  ready: ["ok", "있음"],
  none: ["plain", "없음"],
  failed: ["err", "실패"],
};
function Badge({ status }: { status: readonly [Tone, string] }) {
  return (
    <span className={s.badge} data-tone={status[0]}>
      {status[1]}
    </span>
  );
}

/** 거르기 줄 — «내 시험지»의 거르기 줄과 같은 부품 · 같은 차례(거르기 칸 → 찾기 → 결과 수). 과목 칸은 없다(수학만). */
type Filters = {
  grade: string;
  status: string;
  commentary: string;
  teacherId: string;
  q: string;
};
const NO_FILTER: Filters = {
  grade: "",
  status: "",
  commentary: "",
  teacherId: "",
  q: "",
};
const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"] as const;
/** 목록 학제 칩의 고정 색(H1 — 에이와 학생 바퀴의 색 · 원장님 2026-12-13). 시험지가 달라도 학년은 같은 색 */
const GRADE_TONE: Record<string, string> = {
  중1: "#3fd3b8",
  중2: "#16a34a",
  중3: "#c9e03f",
  고1: "#0a84f0",
  고2: "#8b5cf6",
  고3: "#f386ce",
};
const PAGE_SIZE = 20;

const day = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * 시험지 목록 — 오늘 영어 «기출분석»(2026-12-08)도 쓴다: 과목 API(`api`) ·
 * 총평 칸(`commentary` — 영어 총평은 아직 없다).
 */
export function ListScreen({
  onOpen,
  onCanUpload,
  api,
  commentary = true,
}: {
  onOpen: (id: string) => void;
  onCanUpload: (can: boolean) => void;
  api?: string;
  commentary?: boolean;
}) {
  const [filters, setFilters] = useState<Filters>(NO_FILTER);
  const [query, setQuery] = useState(""); // 찾기 칸은 멈춘 뒤 0.3초에 반영
  const [page, setPage] = useState(1);
  // 지운 뒤 같은 조건으로 다시 읽는다
  const [reload, setReload] = useState(0);
  const uid = useId();
  // [만든 사람] — 범위가 넓으면 길어진다: 칸에는 고른 사람 한 줄, 목록은 고르기 창(D-159)
  const ownerOpener = useRef<HTMLButtonElement>(null);
  const [ownersOpen, setOwnersOpen] = useState(false);
  // 시험지 지우기 — 작업실의 확인 창(ConfirmDialog, «내 시험지» 지우기와 같은 부품)
  const removeOpener = useRef<HTMLButtonElement | null>(null);
  const [removing, setRemoving] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const params: ExamListParams = useMemo(
    () => ({
      page,
      grade: filters.grade,
      status: filters.status,
      commentary: filters.commentary,
      teacherId: filters.teacherId,
      q: query,
    }),
    [
      page,
      filters.grade,
      filters.status,
      filters.commentary,
      filters.teacherId,
      query,
    ],
  );
  const key = `${JSON.stringify(params)}#${reload}`;
  const [result, setResult] = useState<{
    key: string;
    data?: ExamPaperListResponse;
    error?: string;
  } | null>(null);
  useEffect(() => {
    const next = filters.q.trim();
    if (next === query) return;
    // 찾기 말이 바뀌면 첫 쪽부터
    const timer = setTimeout(() => {
      setQuery(next);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.q, query]);
  useEffect(() => {
    let alive = true;
    listExamPapers(params, api).then(
      (data) => {
        if (!alive) return;
        setResult({ key, data });
        onCanUpload(data.meta.canUpload);
      },
      (error: unknown) => {
        if (alive)
          setResult({
            key,
            error:
              error instanceof Error
                ? error.message
                : "목록을 불러오지 못했습니다.",
          });
      },
    );
    return () => {
      alive = false;
    };
  }, [key, params, onCanUpload, api]);

  const change = (next: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...next }));
    if (!("q" in next)) setPage(1);
  };
  const loading = result?.key !== key;
  const data = result?.data;
  const total = data?.meta.total ?? 0;
  const rows = data?.data ?? [];
  const pages = Math.max(1, data?.meta.totalPages ?? 1);
  const owners = data?.meta.owners ?? [];
  const ownerName = filters.teacherId
    ? (owners.find((o) => o.id === filters.teacherId)?.name ?? "고른 사람")
    : "전체";
  const remove = async () => {
    if (!removing) return;
    setRemoveBusy(true);
    setRemoveError(null);
    try {
      await deleteExamPaper(removing.id, api);
      setRemoving(null);
      // 쪽의 마지막 한 장을 지웠으면 앞 쪽으로
      if (rows.length === 1 && page > 1) setPage((n) => n - 1);
      else setReload((n) => n + 1);
    } catch (error) {
      setRemoveError(
        error instanceof Error ? error.message : "지우지 못했습니다.",
      );
    } finally {
      setRemoveBusy(false);
    }
  };
  const allFilterFields: readonly {
    key: Exclude<keyof Filters, "q" | "teacherId">;
    name: string;
    all: string;
    options: readonly (readonly [string, string])[];
  }[] = [
    {
      key: "grade",
      name: "학년",
      all: "전체 학년",
      options: GRADES.map((g) => [g, g]),
    },
    {
      key: "status",
      name: "분석",
      all: "전체",
      options: (["COMPLETED", "ANALYZING", "FAILED", "PENDING"] as const).map(
        (v) => [v, ANALYSIS_BADGE[v][1]],
      ),
    },
    {
      key: "commentary",
      name: "총평",
      all: "전체",
      options: (["ready", "none", "failed"] as const).map((v) => [
        v,
        SUMMARY_BADGE[v][1],
      ]),
    },
  ];
  const filterFields = commentary
    ? allFilterFields
    : allFilterFields.filter((f) => f.key !== "commentary");

  return (
    <>
      {/* 거르기 줄 · 표 — «내 시험지»(PrivateLibrary)와 같은 부품. 바깥 여백은 작업실 것을 쓰므로 0 */}
      <div className={lib.library} style={{ padding: 0 }}>
        <div className={lib.filterBar} role="group" aria-label="시험지 거르기">
          <div className={lib.filterSelects}>
            {filterFields.map((f) => (
              <span key={f.key} className={lib.filterField}>
                <span className={lib.filterName} aria-hidden="true">
                  {f.name}
                </span>
                <select
                  aria-label={f.name}
                  value={filters[f.key]}
                  onChange={(e) => change({ [f.key]: e.target.value })}
                >
                  <option value="">{f.all}</option>
                  {f.options.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </span>
            ))}
          </div>
          <PickField
            label="만든 사람"
            value={ownerName}
            opener={ownerOpener}
            onOpen={() => setOwnersOpen(true)}
          />
          <div className={lib.filterFind}>
            <input
              type="search"
              className={lib.filterSearch}
              aria-label="시험지 검색"
              placeholder="제목 · 학교로 찾기"
              maxLength={100}
              value={filters.q}
              onChange={(e) => change({ q: e.target.value })}
            />
            <span className={lib.filterEnd}>
              <p className={lib.filterCount} role="status">
                <strong>{total}</strong>개
              </p>
            </span>
          </div>
        </div>
        {loading && !data ? (
          <WorkProgress label="시험지 목록을 불러오는 중입니다…" />
        ) : result?.error ? (
          <p className={s.empty} role="alert">
            {result.error}
          </p>
        ) : (
          rows.length > 0 && (
            <div className={lib.board} aria-busy={loading || undefined}>
              <table className={lib.table} aria-label="시험지 목록">
                <thead>
                  <tr>
                    <th scope="col" className={lib.numberCell}>
                      번호
                    </th>
                    {/* 학제 · 문항은 따로 열 — 제목 아래 줄을 걷어 행을 한 줄로. 과목과 만점(전부 100점)은 안 적는다(원장님 2026-12-13). */}
                    <th scope="col" className={s.gradeCell}>
                      학제
                    </th>
                    <th scope="col" className={lib.titleCell}>
                      시험지
                    </th>
                    <th scope="col" className={s.countCell}>
                      문항
                    </th>
                    <th scope="col" className={s.statusCell}>
                      분석
                    </th>
                    {commentary && (
                      <th scope="col" className={s.statusCell}>
                        총평
                      </th>
                    )}
                    <th scope="col" className={s.ownerCell}>
                      만든 사람
                    </th>
                    <th scope="col" className={lib.updatedCell}>
                      올린 날
                    </th>
                    <th scope="col" className={s.openCell}>
                      <span className={s.sr}>열기</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p, i) => (
                    <tr key={p.id}>
                      <td className={lib.numberCell}>
                        {total - (page - 1) * PAGE_SIZE - i}
                      </td>
                      <td className={s.gradeCell}>
                        <span
                          className={s.gradeChip}
                          style={
                            GRADE_TONE[p.grade]
                              ? ({
                                  "--tone": GRADE_TONE[p.grade],
                                } as CSSProperties)
                              : undefined
                          }
                        >
                          {p.grade}
                        </span>
                      </td>
                      <td className={lib.titleCell}>
                        <button
                          type="button"
                          id={`${uid}-paper-${p.id}`}
                          className={lib.titleButton}
                          onClick={() => onOpen(p.id)}
                        >
                          {p.title}
                        </button>
                      </td>
                      <td className={s.countCell}>
                        {p.totalQuestions ? p.totalQuestions : "—"}
                      </td>
                      <td className={s.statusCell}>
                        <Badge status={ANALYSIS_BADGE[p.status]} />
                      </td>
                      {commentary && (
                        <td className={s.statusCell}>
                          <Badge status={SUMMARY_BADGE[p.commentary]} />
                        </td>
                      )}
                      <td className={s.ownerCell}>{p.teacher.name}</td>
                      <td className={lib.updatedCell}>{day(p.createdAt)}</td>
                      <td className={s.openCell}>
                        <span className={s.rowActions}>
                          <button
                            type="button"
                            className={w.outlineButton}
                            aria-label={`${p.title} 열기`}
                            onClick={() => onOpen(p.id)}
                          >
                            열기
                          </button>
                          {/* 열기와 따로 선 휴지통(mathlab ExamPaperList 의 자리) — 꼴은 «내 시험지» 행의 지우기 단추.
                              보이는 행 = 볼 수 있는 범위 = 지울 수 있는 범위(DELETE 가 같은 범위로 찾는다).
                              분석 중이면 끈다 — 서버도 409 로 거절한다. */}
                          <span className={lib.actions}>
                            <button
                              type="button"
                              aria-label="시험지 지우기"
                              aria-describedby={`${uid}-paper-${p.id}`}
                              title={
                                p.status === "ANALYZING"
                                  ? "분석 중에는 지울 수 없습니다"
                                  : "시험지 지우기"
                              }
                              disabled={p.status === "ANALYZING"}
                              onClick={(e) => {
                                removeOpener.current = e.currentTarget;
                                setRemoveError(null);
                                setRemoving({ id: p.id, title: p.title });
                              }}
                            >
                              <Icon name="trash" />
                            </button>
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
      {data && !result?.error && rows.length === 0 && (
        <p className={s.empty}>
          {Object.values(filters).some((v) => v.trim())
            ? "맞는 시험지가 없습니다."
            : "올린 시험지가 없습니다."}
        </p>
      )}
      {data && rows.length > 0 && (
        <div className={s.pager}>
          <span>
            {total}개 중 {(page - 1) * PAGE_SIZE + 1}–
            {(page - 1) * PAGE_SIZE + rows.length} · {page} / {pages}쪽
          </span>
          <span>
            <button
              type="button"
              className={`${w.outlineButton} ${s.pageButton}`}
              aria-label="앞 쪽"
              disabled={page <= 1 || loading}
              onClick={() => setPage((n) => n - 1)}
            >
              <span className={s.backIcon}>
                <Icon name="chevron" size={18} />
              </span>
            </button>
            <button
              type="button"
              className={`${w.outlineButton} ${s.pageButton}`}
              aria-label="다음 쪽"
              disabled={page >= pages || loading}
              onClick={() => setPage((n) => n + 1)}
            >
              <Icon name="chevron" size={18} />
            </button>
          </span>
        </div>
      )}
      {ownersOpen && (
        <PickerDialog
          title="만든 사람 고르기"
          size="fit"
          onClose={() => setOwnersOpen(false)}
          returnFocus={ownerOpener}
        >
          <PickList>
            {[{ id: "", name: "전체" }, ...owners].map((o) => (
              <PickOption
                key={o.id || "all"}
                pressed={o.id === filters.teacherId}
                onPick={() => {
                  if (o.id !== filters.teacherId) change({ teacherId: o.id });
                  setOwnersOpen(false);
                }}
              >
                {o.name}
              </PickOption>
            ))}
          </PickList>
        </PickerDialog>
      )}
      {removing && (
        <ConfirmDialog
          title={`‘${removing.title}’ 시험지를 지울까요?`}
          description="원본 파일과 분석 결과도 함께 지워집니다."
          confirmLabel="지우기"
          busy={removeBusy}
          error={removeError}
          returnFocus={removeOpener}
          onConfirm={() => void remove()}
          onCancel={() => setRemoving(null)}
        />
      )}
    </>
  );
}

/* ───────────── 시험지 한 장 — mathlab 시험지 화면 그대로(BasicAnalysis.tsx) ───────────── */

/** 문항 탭 — 탭을 하나 더하려면 이 차례에 한 줄을 더하고 아래 `PaperScreen` 의 본문 분기에 그 탭을 그린다.
 *  «학습 대책»은 mathlab 의 셋째 탭(수학 · 절 열하나 — `StudyStrategyTab`). */
type Sub = "basic" | "comments" | "strategy";
function paperTabs(
  qs: readonly AQ[],
): readonly (readonly [Sub, string, string?])[] {
  return [
    ["basic", "기본 분석"],
    ["comments", "AI 코멘트", String(qs.filter((q) => q.comment).length)],
    ["strategy", "학습 대책"],
  ];
}

/**
 * 방금 올린 시험지의 분석을 연다(원장님 2026-12-08 «업로드하면 바로 분석시작되게») — 그려지면 한 번 부른다.
 * 개발 모드가 효과를 두 번 돌려도 한 번만(ref). 부르는 쪽은 시험지를 읽은 뒤에만 그린다.
 */
export function AutoStart({ onStart }: { onStart: () => void }) {
  const start = useEffectEvent(onStart);
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    start();
  }, []);
  return null;
}

export function SubTabs<T extends string>({
  ids,
  items,
  value,
  onChange,
}: {
  ids: TabIds<T>;
  items: readonly (readonly [T, string, string?])[];
  value: T;
  onChange: (v: T) => void;
}) {
  const order = items.map(([id]) => id);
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
          id={ids.tab(id)}
          aria-selected={value === id}
          aria-controls={ids.panel(id)}
          tabIndex={value === id ? 0 : -1}
          onKeyDown={(e) => moveTab(e, order, value, ids, onChange)}
          onClick={() => onChange(id)}
        >
          {label}
          {count ? <span className={s.tabCount}>{count}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** «AI 코멘트» — 시안 목록 모양 그대로, 코멘트가 있는 문항 전부. `extra` 는 과목 화면이 문항 줄 끝에 더하는 것(영어 — 핵심 단어 · 구문 칩) */
export function CommentList({
  qs,
  extra,
}: {
  qs: readonly AQ[];
  extra?: (no: string) => ReactNode;
}) {
  const list = qs.filter((q) => q.comment);
  if (list.length === 0)
    return <p className={s.empty}>AI 코멘트가 있는 문항이 없습니다.</p>;
  return (
    <ul className={`${s.panel} ${s.comments}`}>
      {list.map((q) => (
        <li key={q.no}>
          <span>
            <b>{q.no}번</b>
            <small>
              {q.noPoints ? "배점 –" : `${q.points}점`} ·{" "}
              {q.diff === null ? "난이도 –" : `${q.diff}단계`}
            </small>
          </span>
          <span>
            {q.comment}
            <small>{q.topic.split(" > ").slice(1).join(" › ")}</small>
            {extra?.(q.no)}
          </span>
        </li>
      ))}
    </ul>
  );
}

const POLL_MS = 4000;

function PaperScreen({
  id,
  autoStart = false,
  onOpenInStudio,
}: {
  id: string;
  /** 방금 올린 시험지 — 열리면 [분석 실행]을 기다리지 않고 분석을 시작한다(한 번만 · 대기 상태일 때만) */
  autoStart?: boolean;
  onOpenInStudio?: (paperId: string) => void;
}) {
  const [detail, setDetail] = useState<ExamPaperDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sub, setSub] = useState<Sub>("basic");
  // 이 화면이 연 분석 — 끝날 때까지 상태를 몇 초마다 다시 읽어 단계를 보인다
  const [run, setRun] = useState<{ startedAt: number } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [patchError, setPatchError] = useState<string | null>(null);
  /** 머리의 [학교 공지 지표 입력]으로 연 입력 칸(원장님 2026-12-13 — 본문 위 열기 줄을 걷었다) */
  const [statsOpen, setStatsOpen] = useState(false);
  const statsOpener = useRef<HTMLButtonElement>(null);
  const uid = useId();
  const subIds: TabIds<Sub> = {
    tab: (t) => `${uid}-subtab-${t}`,
    panel: (t) => `${uid}-subpanel-${t}`,
  };

  useEffect(() => {
    let alive = true;
    readExamPaper(id).then(
      (d) => alive && setDetail(d),
      (error: unknown) =>
        alive &&
        setLoadError(
          error instanceof Error
            ? error.message
            : "시험지를 불러오지 못했습니다.",
        ),
    );
    return () => {
      alive = false;
    };
  }, [id]);

  // 다른 사람이 돌리는 분석(또는 이 화면의 분석)이 끝날 때까지 몇 초마다 다시 읽는다
  const analyzing = detail?.status === "ANALYZING" || run !== null;
  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      readExamPaper(id).then(setDetail, () => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [analyzing, id]);

  // 올린 직후 — 시험지를 읽으면 분석을 바로 시작한다(원장님 2026-12-08 «업로드하면 바로 분석시작되게»)
  const [autoPending, setAutoPending] = useState(autoStart);

  const qs = useMemo(
    () => (detail?.analysis?.questions ?? []).map(toAQ),
    [detail?.analysis?.questions],
  );
  const topicGroups = useMemo(
    () => topicGroupsOf(detail?.grade),
    [detail?.grade],
  );

  if (loadError)
    return (
      <p className={s.empty} role="alert">
        {loadError}
      </p>
    );
  if (!detail) return <WorkProgress label="시험지를 불러오는 중입니다…" />;

  const analysis = detail.analysis;
  const startAnalysis = async () => {
    // 총평이 있던 시험지의 재분석이면 총평까지 다시 만든다(mathlab «재분석 = 완전 최신화» — ea-commentary)
    const hadCommentary = detail.commentary.state !== "none";
    setRun({ startedAt: Date.now() });
    setRunError(null);
    let analyzed = false;
    try {
      await analyzeExamPaper(detail.id);
      analyzed = true;
    } catch (error) {
      setRunError(
        error instanceof Error ? error.message : "분석하지 못했습니다.",
      );
    } finally {
      setRun(null);
    }
    const fresh = await readExamPaper(detail.id).catch(() => null);
    if (fresh) setDetail(fresh);
    // 분석이 끝나면 총평 바탕(메타)을 미리 만든다 — 사전 게이트를 지날 때만(ea-commentary)
    if (analyzed && fresh?.analysis)
      void prepareCommentaryAfterAnalysis(
        fresh.id,
        {
          hadCommentary,
          questions: fresh.analysis.questions,
          totalPoints: fresh.analysis.totalPoints,
          summary: fresh.analysis.summary,
        },
        { generateCommentary, generateCommentaryMetadata },
      ).then((notice) => {
        if (notice) readExamPaper(fresh.id).then(setDetail, () => {});
      });
  };
  const refreshDetail = () => {
    readExamPaper(detail.id).then(setDetail, () => {});
  };
  // 재분석은 이 분석본에 매인 총평을 지우고(템플릿만 남는다) 끝나면 총평을 다시 만든다(mathlab 그대로) — 총평이 있을 때 한 줄로 알린다
  const reanalysisRebuildsCommentary = detail.commentary.state === "ready";
  const onPatch = (no: string, patch: Partial<AQ>) => {
    if (!analysis) return;
    const body = toQuestionPatch(patch, analysis.id);
    if (!body) return;
    setPatchError(null);
    // 먼저 화면을 바꾸고, 서버가 거절하면 서버 값으로 되돌린다(그 사이 재분석 · 범위 밖 값)
    setDetail((prev) =>
      prev?.analysis
        ? {
            ...prev,
            analysis: {
              ...prev.analysis,
              questions: prev.analysis.questions.map((q) =>
                String(q.question_number) === no
                  ? {
                      ...q,
                      ...(body.difficulty !== undefined && {
                        difficulty: body.difficulty,
                        ai_difficulty: q.ai_difficulty ?? q.difficulty,
                      }),
                      ...(body.question_type !== undefined && {
                        question_type: body.question_type,
                        ai_question_type: q.ai_question_type ?? q.question_type,
                      }),
                      ...(body.ability_domain !== undefined && {
                        ability_domain: body.ability_domain,
                        ai_ability_domain:
                          q.ai_ability_domain ?? q.ability_domain ?? null,
                      }),
                      ...(body.topic !== undefined && {
                        topic: body.topic,
                        ai_topic: q.ai_topic ?? q.topic,
                      }),
                      ...(body.points !== undefined && {
                        points: body.points,
                        ai_points: q.ai_points ?? q.points,
                      }),
                      manually_edited: true,
                    }
                  : q,
              ),
            },
          }
        : prev,
    );
    patchExamQuestion(detail.id, no, body).then(
      () => {},
      (error: unknown) => {
        setPatchError(
          error instanceof Error ? error.message : "고치지 못했습니다.",
        );
        readExamPaper(detail.id).then(setDetail, () => {});
      },
    );
  };
  const onSaveStats = async (next: ExamStats | null) => {
    setDetail(await saveExamStats(detail.id, next));
  };

  const step = Math.min(4, Math.max(1, detail.analysisStep || 1));
  const stale =
    analysis !== null && isStalePromptVersion(analysis.modelVersion, "MATH");
  const completeness = (analysis?.summary?.completeness ??
    null) as AnalysisCompleteness | null;
  const version = extractPromptVersion(analysis?.modelVersion);
  const canStart =
    !analyzing && (detail.status === "PENDING" || detail.status === "FAILED");

  return (
    <PaperFrame>
      {autoPending && detail.status === "PENDING" && (
        <AutoStart
          onStart={() => {
            setAutoPending(false);
            void startAnalysis();
          }}
        />
      )}
      <PaperHead
        title={detail.title}
        grade={detail.grade}
        qs={analysis ? qs : []}
        version={version ? `prompt ${version}` : null}
        actions={
          <>
            {/* A안(원장님 2026-12-07) — mathlab «문제은행에 추가» 자리. 공용 문제은행 대신 이 시험지 원본을 «문제 추출»로 연다.
                문제 추출은 분석 결과를 쓰지 않으므로 원본이 있으면 분석 상태와 상관없이 선다(시안 `/dev/exam-analysis-hifi`). */}
            {analysis && !detail.examStats && (
              <button
                ref={statsOpener}
                type="button"
                className={w.outlineButton}
                onClick={() => setStatsOpen(true)}
              >
                <SchoolStatsIcon size={18} />
                학교 공지 지표 입력
              </button>
            )}
            {onOpenInStudio && detail.fileCount > 0 && (
              <button
                type="button"
                className={w.outlineButton}
                onClick={() => onOpenInStudio(detail.id)}
              >
                <Icon name="crop" size={18} />
                문제 추출로 열기
              </button>
            )}
            {canStart && (
              <button
                type="button"
                className={w.primaryButton}
                onClick={() => void startAnalysis()}
              >
                분석 실행
              </button>
            )}
          </>
        }
      />
      {analyzing && (
        <WorkProgress
          label={
            analysis ? "다시 분석하는 중입니다" : "시험지를 분석하는 중입니다"
          }
          detail={ANALYZING_STEP_LOGS.MATH[step - 1]}
          completed={step}
          total={4}
          unit="단계"
          startedAt={run?.startedAt}
        />
      )}
      {runError && (
        <p className={s.alert} data-tone="danger" role="alert">
          {runError}
        </p>
      )}
      {!analyzing &&
        !runError &&
        detail.status === "FAILED" &&
        detail.errorMessage && (
          <p className={s.alert} data-tone="danger" role="alert">
            {detail.errorMessage}
          </p>
        )}
      {analysis && (
        <>
          <SchoolStats
            key={statsOpen ? "open" : "closed"}
            stats={detail.examStats}
            onSave={onSaveStats}
            startEditing={statsOpen}
            onClose={() => setStatsOpen(false)}
            returnFocus={statsOpener}
          />
          <CommentarySection
            key={detail.id}
            detail={detail}
            staleVersion={stale ? (version ?? "구버전") : null}
            analyzing={analyzing}
            onRefresh={refreshDetail}
          />
          {!analyzing && stale && (
            <div className={s.alert} data-tone="warning" role="status">
              <strong>
                이전 버전({version ?? "구버전"})으로 분석된 시험지입니다 — 현재{" "}
                {CURRENT_PROMPT_VERSION.MATH}
              </strong>
              <span>
                구버전 분석 데이터는 최신 난이도 · 단원 기준과 어긋날 수
                있습니다. 재분석으로 최신 분석을 받으세요. 재분석이 실패하면
                지금 분석이 그대로 남습니다.
              </span>
              {reanalysisRebuildsCommentary && (
                <span>
                  기존 분석 결과는 지우고 다시 분석합니다. 총평이 있던 시험지는
                  총평도 다시 만듭니다.
                </span>
              )}
              <button
                type="button"
                className={w.outlineButton}
                onClick={() => void startAnalysis()}
              >
                최신 버전으로 재분석
              </button>
            </div>
          )}
          {!analyzing && !stale && completeness?.status === "incomplete" && (
            <div className={s.alert} data-tone="warning" role="status">
              <strong>
                {completeness.pointsShortfall < 0
                  ? "분석된 배점이 시험지 만점과 맞지 않습니다"
                  : "자동 분석에서 문항이 누락되었습니다"}
              </strong>
              <span>
                {completeness.reason}
                {completeness.retried && " (재분석 1회 후에도 동일)"}
              </span>
              {completeness.filledQuestions > 0 && (
                <span>
                  누락된 자리에 임시 문항 {completeness.filledQuestions}개를
                  추가해 두었습니다. 시험지와 대조해 직접 채우거나, 재분석으로
                  다시 시도하세요.
                </span>
              )}
              {reanalysisRebuildsCommentary && (
                <span>
                  기존 분석 결과는 지우고 다시 분석합니다. 총평이 있던 시험지는
                  총평도 다시 만듭니다.
                </span>
              )}
              <button
                type="button"
                className={w.outlineButton}
                onClick={() => void startAnalysis()}
              >
                재분석
              </button>
            </div>
          )}
          {patchError && (
            <p className={s.alert} data-tone="danger" role="alert">
              {patchError}
            </p>
          )}
          <SubTabs<Sub>
            ids={subIds}
            items={paperTabs(qs)}
            value={sub}
            onChange={setSub}
          />
          <section
            role="tabpanel"
            id={subIds.panel(sub)}
            aria-labelledby={subIds.tab(sub)}
            tabIndex={0}
          >
            {sub === "basic" && (
              <BasicAnalysis
                qs={qs}
                totalPoints={analysis.totalPoints}
                topicGroups={topicGroups}
                onPatch={onPatch}
                feedback={
                  analysis
                    ? {
                        examPaperId: detail.id,
                        analysisId: analysis.id,
                        questions: analysis.questions,
                      }
                    : undefined
                }
              />
            )}
            {sub === "comments" && <CommentList qs={qs} />}
            {sub === "strategy" && (
              <StudyStrategyTab questions={analysis.questions} />
            )}
          </section>
        </>
      )}
    </PaperFrame>
  );
}
