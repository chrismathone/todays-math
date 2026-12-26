"use client";

/**
 * 수학 홈 «오늘 작업» — 오늘 수업과 그날의 시험지가 본문이고, 오른쪽에 확인할 것과 이어하기.
 * 문제은행 검색 · 학년 · 자료 끌어 놓기는 본문 아래 «시험지 만들기»에 모은다.
 *
 * 켜진 메뉴만 묻고 그린다: 수업은 «수업 · 학생 관리», 시험지는 시험지를 볼 수 있는 계정, 이어하기는 «내 시험지».
 */
import { useEffect, useRef, useState } from "react";

import HomeLessons from "@/components/home/HomeLessons";
import {
  HomePanel,
  HomeResume,
  HomeTodo,
  useRecentDocuments,
  type HomeDocument,
  type HomeTodoItem,
} from "@/components/home/HomeParts";
import { useHomeRead, useKstNow } from "@/components/home/useHomeRead";
import h from "@/components/home/Home.module.css";
import {
  WORKSPACE_MENUS,
  canOutputFrom,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import { homeLessonsResponseSchema } from "@/contracts/home.contract";
import { unifiedBankCurriculumSchema } from "@/contracts/unifiedBankBootstrap.contract";
import { dayTitle } from "@/lib/home/day";
import { getStudioEndpoints } from "@/lib/studio-ai/endpoints";

import Icon from "./WorkspaceIcon";
import WorkProgress from "./WorkProgress";
import WorkspacePageHeader from "./WorkspacePageHeader";
import type { BankData, StudioProblem } from "./types";
import w from "./Workroom.module.css";

export interface RecentWorksheet {
  id: string;
  title: string;
  problemCount: number;
  updatedAt: string;
}
interface Props {
  /** 내 자료가 계정에 보관되는가 — 아니면 «이어하기»는 이 브라우저의 시험지다 */
  cloudStorage?: boolean;
  allowedMenus?: WorkspaceMenu[];
  data: BankData;
  deferBankMetadata?: boolean;
  navigationReady?: boolean;
  draft: {
    id: string;
    title: string;
    problems: StudioProblem[];
    updatedAt: string;
  };
  recent: RecentWorksheet[];
  hydrated: boolean;
  onNew: () => void;
  onBank: (filters?: { q?: string; grade?: string }) => void;
  onImport: () => void;
  onFiles: (files: File[]) => void;
  onOpen: (id: string) => void;
  /** 계정 자료를 하던 단계로 연다. 종류마다의 메뉴는 `canOpenDocument` 가 본다. */
  onOpenDocument?: (item: HomeDocument) => void;
  canOpenDocument?: (item: HomeDocument) => boolean;
  onNavigate: (
    view: "bank" | "studio" | "export" | "teaching" | "library",
  ) => void;
}
export function formatDraftDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "방금 전"
    : new Intl.DateTimeFormat("ko-KR", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
}
const parseLessons = (body: unknown) =>
  homeLessonsResponseSchema.parse(body).data;

export default function WorkroomHome({
  data,
  deferBankMetadata = false,
  navigationReady = true,
  draft,
  recent,
  hydrated,
  cloudStorage = false,
  onNew,
  onBank,
  onImport,
  onFiles,
  onOpen,
  onOpenDocument,
  canOpenDocument,
  onNavigate,
  allowedMenus = WORKSPACE_MENUS.map((menu) => menu.id),
}: Props) {
  const can = (menu: WorkspaceMenu) => allowedMenus.includes(menu);
  const canOutput = canOutputFrom(allowedMenus);
  const canOpenSaved = canOutputFrom(allowedMenus, "library");
  const canCreate = can("bank") || can("studio") || can("library");
  const canTeach = can("teaching");

  const now = useKstNow();
  /** 고른 날 — null 이면 오늘. 자정을 넘겨도 오늘을 따라간다. */
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<string | null>(null);
  const lessonsHeading = useRef<HTMLHeadingElement>(null);
  const day = now && (picked ?? now.day);
  const lessons = useHomeRead(
    canTeach && navigationReady && day ? `/api/home/lessons?day=${day}` : null,
    parseLessons,
  );
  const documents = useRecentDocuments(
    cloudStorage && navigationReady && can("library"),
  );

  const openDay = (next: string) => {
    setPicked(next === now?.day ? null : next);
    setRevealed(null);
  };
  /** 할 일 → 그날의 초안을 모두 펼친 시간표 */
  const reveal = (next: string) => {
    openDay(next);
    setRevealed(next);
    lessonsHeading.current?.focus({ preventScroll: true });
    lessonsHeading.current?.scrollIntoView?.({ block: "start" });
  };
  const waiting = lessons.data?.drafts;
  const pastDay = waiting?.past ? waiting.pastDay : null;
  const todo: HomeTodoItem[] = [
    ...(now && waiting?.today
      ? [
          {
            id: "today",
            label: "오늘 시험지 초안",
            detail: "반별로 펼쳐 확인합니다",
            amount: `${waiting.today}장`,
            onOpen: () => reveal(now.day),
          },
        ]
      : []),
    ...(waiting && pastDay
      ? [
          {
            id: "past",
            label: "확인하지 않고 지난 초안",
            detail: `최근 7일 · 마지막 ${dayTitle(pastDay)}`,
            amount: `${waiting.past}장`,
            onOpen: () => reveal(pastDay),
          },
        ]
      : []),
  ];

  const editing = hydrated && canOutput && draft.problems.length > 0;
  const local = !cloudStorage && hydrated && canOpenSaved ? recent : [];
  const showTodo = canTeach && canOutput;
  const showResume = can("library") || canOutput;
  const showMain = canTeach || can("bank") || can("studio");
  const showSide = showTodo || showResume;
  return (
    <main className={h.home}>
      <WorkspacePageHeader
        title="오늘 작업"
        description={now ? dayTitle(now.day) : "\u00a0"}
      >
        {canCreate && (
          <button type="button" className={w.primaryButton} onClick={onNew}>
            <Icon name="plus" size={18} />새 시험지 만들기
          </button>
        )}
      </WorkspacePageHeader>
      {!showMain && !showSide && (
        <p className={h.none}>
          이용 가능한 작업 메뉴가 없습니다. 관리자에게 메뉴 이용 권한을 요청해
          주세요.
        </p>
      )}
      <div
        className={h.columns}
        data-single={!showMain || !showSide || undefined}
      >
        {showMain && (
          <div className={h.column}>
            {canTeach &&
              (now && day ? (
                <HomeLessons
                  read={lessons}
                  day={day}
                  today={now.day}
                  time={now.time}
                  onDay={openDay}
                  revealed={revealed}
                  headingRef={lessonsHeading}
                  canOutput={canOutput}
                />
              ) : (
                <HomePanel title="오늘 수업">
                  <WorkProgress
                    label="수업을 불러오는 중입니다…"
                    showElapsed={false}
                  />
                </HomePanel>
              ))}
            {can("bank") && (
              <QuickBank
                data={data}
                deferred={deferBankMetadata}
                ready={navigationReady}
                onBank={onBank}
              />
            )}
            {can("studio") && (
              <SourceDrop onImport={onImport} onFiles={onFiles} />
            )}
          </div>
        )}
        {showSide && (
          <aside className={`${h.column} ${h.side}`}>
            {showTodo && (
              <HomeTodo
                items={todo}
                loading={!lessons.data && !lessons.failed}
                failed={!lessons.data && lessons.failed}
              />
            )}
            {showResume && (
              <HomeResume
                documents={
                  cloudStorage && can("library") ? documents : undefined
                }
                canOpen={canOpenDocument ?? (() => false)}
                onOpen={(item) => onOpenDocument?.(item)}
                today={now?.day}
                leadId={editing ? draft.id : undefined}
                lead={
                  editing || local.length ? (
                    <>
                      {editing && (
                        <div className={h.current}>
                          <div className={h.rowText}>
                            <strong>{draft.title || "제목 없는 시험지"}</strong>
                            <small>
                              만들고 있는 시험지 · {draft.problems.length}문항
                            </small>
                          </div>
                          <button
                            type="button"
                            className={w.outlineButton}
                            onClick={() => onNavigate("export")}
                          >
                            시험지 편집 이어가기
                          </button>
                        </div>
                      )}
                      <LocalRecent
                        items={local.filter(
                          (item) => !editing || item.id !== draft.id,
                        )}
                        onOpen={onOpen}
                      />
                    </>
                  ) : undefined
                }
                empty={
                  cloudStorage || hydrated
                    ? "아직 만든 자료가 없습니다."
                    : "내 시험지에서 저장한 자료를 엽니다."
                }
                onAll={can("library") ? () => onNavigate("library") : undefined}
                allLabel="내 시험지"
              />
            )}
          </aside>
        )}
      </div>
    </main>
  );
}

/** 계정 저장소가 없을 때 — 이 브라우저에 보관한 시험지 */
function LocalRecent({
  items,
  onOpen,
}: {
  items: RecentWorksheet[];
  onOpen: (id: string) => void;
}) {
  if (!items.length) return null;
  return (
    <ul className={h.resume}>
      {items.slice(0, 6).map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onOpen(item.id)}>
            <Icon name="paper" size={20} />
            <span className={h.rowText}>
              <strong>{item.title || "제목 없는 시험지"}</strong>
              <small>
                {item.problemCount}문항 · {formatDraftDate(item.updatedAt)}
              </small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const GRADE_GROUPS = [
  { prefix: "초", label: "초등" },
  { prefix: "중", label: "중등" },
];

/** 문제은행으로 바로 — 검색하거나 학년을 고르면 그 조건으로 «시험지 만들기»가 열린다. */
function QuickBank({
  data: initial,
  deferred,
  ready,
  onBank,
}: {
  data: BankData;
  deferred: boolean;
  ready: boolean;
  onBank: Props["onBank"];
}) {
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState<{ grades: string[]; error?: string }>();
  useEffect(() => {
    if (!deferred || !ready) return;
    const controller = new AbortController();
    // Home links need grade names, not all lesson inventories or a global tally.
    void fetch(
      `${getStudioEndpoints().problems}?identity=question&view=curriculum`,
      {
        signal: controller.signal,
        cache: "no-store",
        credentials: "same-origin",
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("bank unavailable");
        const value = unifiedBankCurriculumSchema.parse(await response.json());
        if (!controller.signal.aborted) setLoaded(value);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setLoaded({
            grades: initial.grades.map((item) => item.grade),
            error:
              "문제은행 연결을 확인해 주세요. 문제 추출은 바로 사용할 수 있습니다.",
          });
      });
    return () => controller.abort();
  }, [deferred, ready, initial]);
  const { grades, error } = loaded ?? {
    grades: initial.grades.map((item) => item.grade),
    error: initial.error,
  };
  const loading = deferred && !loaded;
  const known = GRADE_GROUPS.map((group) => ({
    ...group,
    grades: grades
      .filter((grade) => grade.startsWith(group.prefix))
      .sort((a, b) => a.localeCompare(b, "ko")),
  }));
  const high = grades.filter(
    (grade) => !GRADE_GROUPS.some((group) => grade.startsWith(group.prefix)),
  );
  const groups = [...known, { prefix: "고", label: "고등", grades: high }];
  return (
    <HomePanel
      title="시험지 만들기"
      titleId="quick-bank-title"
      action={
        !deferred &&
        !error && (
          <span className={h.total}>
            <b>
              {initial.grades
                .reduce((sum, grade) => sum + grade.count, 0)
                .toLocaleString()}
            </b>
            문항
          </span>
        )
      }
    >
      <form
        className={h.search}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          onBank({ q: query.trim() });
        }}
      >
        <Icon name="search" size={20} />
        <input
          id="workspace-home-search"
          aria-label="문제은행 바로 검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="문제 내용, 단원, 문제 번호로 검색"
        />
        <button type="submit" className={w.outlineButton}>
          문제 찾기
        </button>
      </form>
      {loading ? (
        <WorkProgress label="시험지 만들기를 여는 중입니다…" />
      ) : (
        <div className={h.grades}>
          {groups
            .filter((group) => group.grades.length)
            .map((group) => (
              <div className={h.gradeRow} key={group.prefix}>
                <strong>{group.label}</strong>
                <div>
                  {group.grades.map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      aria-label={`${grade} 문제 찾기`}
                      onClick={() => onBank({ grade })}
                    >
                      {/^[초중고]\d$/.test(grade) ? `${grade[1]}학년` : grade}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
      {error && (
        <p className={h.notice} role="status">
          {error}
        </p>
      )}
    </HomePanel>
  );
}

/** 내 PDF · 이미지에서 문제를 잘라 온다 — 끌어 놓아도 되고 골라도 된다. */
function SourceDrop({
  onImport,
  onFiles,
}: Pick<Props, "onImport" | "onFiles">) {
  const [over, setOver] = useState(false);
  return (
    <section
      className={h.drop}
      data-over={over || undefined}
      aria-labelledby="source-import-title"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const files = Array.from(event.dataTransfer.files);
        if (files.length) onFiles(files);
      }}
    >
      <div>
        <h2 id="source-import-title">내 자료에서 문제 추출</h2>
        <p>PDF나 이미지를 이 칸에 끌어 놓아도 됩니다.</p>
      </div>
      <button type="button" className={w.outlineButton} onClick={onImport}>
        <Icon name="upload" size={18} />
        자료 가져오기
      </button>
    </section>
  );
}
