"use client";

/**
 * 수학 홈 «오늘 수업» — 화면의 짜임은 두 과목 공용 `TodayScreen` 이 정하고, 여기는 수학의 자료와 행동만 넘긴다.
 * 본문은 그날의 수업과 시험지, 아래는 문제은행 학년 · 자료 끌어 놓기 · 이어하기.
 *
 * 켜진 메뉴만 묻고 그린다: 수업은 «수업 · 학생 관리», 시험지는 시험지를 볼 수 있는 계정, 이어하기는 «내 시험지».
 */
import { useEffect, useState } from "react";

import {
  HomeResume,
  useRecentDocuments,
  type HomeCheck,
  type HomeDocument,
} from "@/components/home/HomeParts";
import {
  BoardButton,
  BoardLink,
  useTodayPick,
  type TodaySubject,
} from "@/components/home/TodayBoard";
import TodayScreen, {
  GradeStart,
  SourceDrop,
} from "@/components/home/TodayScreen";
import { useHomeRead, useKstNow } from "@/components/home/useHomeRead";
import h from "@/components/home/Home.module.css";
import {
  WORKSPACE_MENUS,
  canOutputFrom,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import { homeLessonsResponseSchema } from "@/contracts/home.contract";
import { unifiedBankCurriculumSchema } from "@/contracts/unifiedBankBootstrap.contract";
import { replaceScreenQuery } from "@/hooks/useScreenQuery";
import { dayTitle } from "@/lib/home/day";
import { getStudioEndpoints } from "@/lib/studio-ai/endpoints";

import Icon from "./WorkspaceIcon";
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
  /** 보관함 이름 — 옆 메뉴와 같은 이름을 셸이 정한다(지점 계정은 «우리학원 시험지») */
  libraryLabel?: string;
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
  onBank: (filters?: { grade?: string }) => void;
  onImport: () => void;
  onFiles: (files: File[]) => void;
  onOpen: (id: string) => void;
  /** 계정 자료를 하던 단계로 연다. 종류마다의 메뉴는 `canOpenDocument` 가 본다. */
  onOpenDocument?: (item: HomeDocument) => void;
  canOpenDocument?: (item: HomeDocument) => boolean;
  onNavigate: (view: "export" | "teaching" | "library") => void;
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
const SUBJECT: TodaySubject = {
  unit: "수업",
  flag: "초안",
  offTime: "수업 외",
  loading: "수업을 불러오는 중입니다…",
  failed: "수업을 불러오지 못했습니다.",
  empty: "수업이 없는 날입니다.",
};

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
  libraryLabel = "내 시험지",
}: Props) {
  const can = (menu: WorkspaceMenu) => allowedMenus.includes(menu);
  const canOutput = canOutputFrom(allowedMenus);
  const canOpenSaved = canOutputFrom(allowedMenus, "library");
  const canCreate = can("bank") || can("studio") || can("library");
  const canTeach = can("teaching");

  const now = useKstNow();
  const pick = useTodayPick(now);
  const lessons = useHomeRead(
    canTeach && navigationReady && pick.day
      ? `/api/home/lessons?day=${pick.day}`
      : null,
    parseLessons,
  );
  const documents = useRecentDocuments(
    cloudStorage && navigationReady && can("library"),
  );

  const waiting = lessons.data?.drafts;
  const pastDay = waiting?.past ? waiting.pastDay : null;
  const checks: HomeCheck[] = [
    ...(now && waiting?.today
      ? [
          {
            id: "today",
            label: "오늘 시험지 초안",
            detail: "확정하면 인쇄할 수 있습니다",
            amount: `${waiting.today}장`,
            onOpen: () => pick.onReveal(now.day),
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
            onOpen: () => pick.onReveal(pastDay),
          },
        ]
      : []),
  ];
  const { total = 0, unscheduled = 0 } = lessons.data ?? {};

  const editing = hydrated && canOutput && draft.problems.length > 0;
  const local = (
    !cloudStorage && hydrated && canOpenSaved ? recent : []
  ).filter((item) => !editing || item.id !== draft.id);
  return (
    <TodayScreen
      description={
        canOutput
          ? "반마다 그날의 시험지와 진도를 확인합니다."
          : "반마다 그날 오는 학생과 진도를 확인합니다."
      }
      onNew={canCreate ? onNew : undefined}
      checks={checks}
      board={
        canTeach
          ? {
              read: lessons,
              now,
              pick,
              subject: SUBJECT,
              sheets: canOutput,
              nothing: lessons.data && !total ? "등록된 반이 없습니다." : null,
              note: !unscheduled
                ? null
                : unscheduled === total
                  ? "받은 수업 시간표가 없어 반을 모두 보입니다."
                  : `시간표가 없는 반 ${unscheduled}개는 시험지가 있는 날에만 보입니다.`,
              actions: (item, day) =>
                item && (
                  <>
                    <BoardButton
                      onClick={() => {
                        replaceScreenQuery({ teachingTab: "lessons" });
                        onNavigate("teaching");
                      }}
                    >
                      진도 기록
                    </BoardButton>
                    {canOutput && item.classId && now && day >= now.day && (
                      <BoardLink
                        href={`/tests/new?classId=${item.classId}`}
                        label={`${item.name} 시험지 만들기`}
                      >
                        시험지 만들기
                      </BoardLink>
                    )}
                  </>
                ),
            }
          : undefined
      }
      make={
        can("bank") && (
          <BankGrades
            data={data}
            deferred={deferBankMetadata}
            ready={navigationReady}
            onPick={(grade) => onBank({ grade })}
          />
        )
      }
      source={
        can("studio") && <SourceDrop onImport={onImport} onFiles={onFiles} />
      }
      resume={
        (can("library") || canOutput) && (
          <HomeResume
            documents={cloudStorage && can("library") ? documents : undefined}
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
                  <LocalRecent items={local} onOpen={onOpen} />
                </>
              ) : undefined
            }
            empty={
              cloudStorage || hydrated
                ? "아직 만든 자료가 없습니다."
                : `${libraryLabel}에서 저장한 자료를 엽니다.`
            }
            onAll={can("library") ? () => onNavigate("library") : undefined}
            allLabel={libraryLabel}
          />
        )
      }
    />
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

/** 문제은행에 문항이 있는 학년 — 처음 화면에 실려 오지 않았으면 이름만 따로 읽는다. */
function BankGrades({
  data: initial,
  deferred,
  ready,
  onPick,
}: {
  data: BankData;
  deferred: boolean;
  ready: boolean;
  onPick: (grade: string) => void;
}) {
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
  return (
    <GradeStart
      grades={grades}
      loading={deferred && !loaded}
      error={error}
      total={
        deferred || error
          ? undefined
          : initial.grades.reduce((sum, grade) => sum + grade.count, 0)
      }
      onPick={onPick}
    />
  );
}
