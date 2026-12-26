"use client";
import { requestCourseNavigation } from "@/lib/math-srs/courseNavigation";
import { requestTextbookNavigation } from "@/lib/textbook/navigation";

import WorkspacePageHeader from "./WorkspacePageHeader";
import { moveWorksheetItem } from "./worksheetOrder";
import WorkspaceNavigation from "./WorkspaceNavigation";
import WorkProgress from "./WorkProgress";
import SavedWorksheetActions from "./SavedWorksheetActions";
import PrivateLibrary from "./PrivateLibrary";
import { useLibrarySaveConfirmation } from "./LibrarySaveDialog";
import { workspaceLibraryLabel } from "@/contracts/accountAccess.contract";
import type { DocumentSharing } from "@/contracts/privateWorkspace.contract";
import cloudStyles from "./PrivateLibrary.module.css";
import { accountSaveStatusText } from "./accountSaveStatus";
import {
  forgetPrivateExtraction,
  studioRecoveryScope,
} from "./privateStudioSessionStore";
import { WORKSPACE_PRODUCT_ATTRIBUTE } from "./workspaceProductBoot";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import type WorksheetEditorComponent from "./WorksheetEditor";
import { useFormStatus } from "react-dom";
import { signOutAction } from "@/app/actions/auth";
import { EXAM_PREP_LABEL } from "@/components/exam-prep/ExamPrep";
import RouteLinkStatus from "@/components/ui/RouteLinkStatus";
import {
  WORKSPACE_MENUS,
  WORKSPACE_PRODUCTS,
  canOutputFrom,
  englishExtractUsable,
  workspaceMenuInSidebar,
  workspaceMenusOf,
  type WorkspaceMenu,
  type WorkspaceProduct,
} from "@/contracts/accountAccess.contract";
import {
  englishViewMenu,
  isEnglishPanelView,
  isEnglishView,
  type EnglishPanelView,
  type TaskOpen,
  type TaskOpenRequest,
  type EnglishView,
} from "@/components/english/views";
import { ConfirmWorkspaceOwner } from "./WorkspaceMasked";
import { useWorkspaceAccess } from "./useWorkspaceAccess";
import { canUseExamStudy } from "@/lib/examStudyAccess";
import {
  EXAM_PRACTICE_VIEW,
  type ReasoningScope,
} from "@/lib/examStudy/reasoningScope";
import {
  introducesQuestionConflict,
  questionConflicts,
  questionIdentity,
} from "@/lib/problem/questionSelectionClient";
import type { BankData, StudioProblem } from "./types";
import type { StudioCrop } from "./studioHelpers";
import type { EnglishBankMakerSeed } from "@/contracts/englishBank.contract";
import {
  addToCart,
  forgetRemovals,
  rememberRemoval,
  removeAllFromCart,
  restoreToCart,
  reconcileStudioPageCart,
  type StudioCartPageIdentity,
} from "./studioCart";
import type { StudioOrderedPage } from "./studioPageOrder";
import { useWorkspaceDrafts } from "./useWorkspaceDrafts";
import { createPrintPresetsClient } from "./print/printPresetsClient";
import type { PrintPreset } from "@/contracts/printPreset.contract";
import type { WorkspaceWorkflowStep } from "@/contracts/workspaceWorkflow.contract";
import type { LibraryExtraSource, LibraryOpenOptions } from "./PrivateLibrary";
import { useListeningLibrarySource } from "@/components/english/listening/useListeningLibrarySource";
import { useTestLibrarySource } from "./useTestLibrarySource";
import type { HomeDocument } from "@/components/home/HomeParts";
import WorkroomHome, { formatDraftDate } from "./WorkroomHome";
import Icon, { type WorkspaceIconName } from "./WorkspaceIcon";
import TodayMathMark from "@/components/brand/TodayMathMark";
import { DevAiProvider } from "./useDevAi";
import s from "./Workroom.module.css";
import { useEnglishExtractCart } from "./useEnglishExtractCart";
import { ENGLISH_WORKSPACE_TITLE, holdDocumentTitle } from "./workspaceTitle";
import type { WorkspaceIdentity } from "./WorkspaceAccount";
import type { FadingGate } from "@/lib/fading/enabled";
import { SrsWorkspaceView } from "@/components/fading/teacher/SrsWorkspaceView";
import {
  examAnalysisStudioBridgeOpen,
  examPaperExtractionId,
  examPaperIdOfExtraction,
} from "@/lib/exam-analysis/studioBridge";
const loadMathBuilder = () =>
  import("@/components/exam-builder/MathExamBuilder");
const MathExamBuilder = dynamic(loadMathBuilder, {
  loading: () => (
    <WorkProgress
      className={s.loading}
      label="시험지 만들기를 여는 중입니다…"
    />
  ),
});
const ExamReportWorkspace = dynamic(
  () =>
    import("@/components/exam-report/ExamReportWorkspace").then(
      (module) => module.ExamReportWorkspace,
    ),
  { loading: () => <WorkProgress label="성적표를 여는 중입니다…" /> },
);
const ExamPracticeWorkspace = dynamic(
  () =>
    import("@/components/exam-practice/ExamPracticeWorkspace").then(
      (module) => module.ExamPracticeWorkspace,
    ),
  { loading: () => <WorkProgress label="학교별 내신 대비를 여는 중입니다…" /> },
);
const ArithmeticWorkbench = dynamic(
  () => import("@/components/arithmetic/ArithmeticWorkbench"),
  { loading: () => <WorkProgress label="연산대장을 여는 중입니다…" /> },
);
const loadStudioView = () => import("./StudioView");
const StudioView = dynamic(loadStudioView, {
  ssr: false,
  loading: () => (
    <WorkProgress
      className={s.loading}
      label="자료 작업실을 준비하는 중입니다…"
    />
  ),
});
const TeachingView = dynamic(() => import("./TeachingView"), {
  ssr: false,
  loading: () => (
    <WorkProgress
      className={s.loading}
      label="수업 정보를 확인하는 중입니다…"
    />
  ),
});
const TextbookView = dynamic(
  () =>
    import("@/components/textbook/TextbookStudioView").then(
      (module) => module.TextbookStudioView,
    ),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="교재 제작을 여는 중입니다…" />
    ),
  },
);
const WorksheetEditor = dynamic(() => import("./WorksheetEditor"), {
  loading: () => (
    <WorkProgress
      className={s.loading}
      label="시험지 미리보기를 준비하는 중입니다…"
    />
  ),
});
const ConceptView = dynamic(() => import("./ConceptView"), {
  ssr: false,
  loading: () => (
    <WorkProgress
      className={s.loading}
      label="오늘 개념을 불러오는 중입니다…"
    />
  ),
});
const ConceptBlankView = dynamic(
  () => import("@/components/concept-blank/ConceptBlankView"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="개념 백지를 여는 중입니다…" />
    ),
  },
);
const CourseDashboard = dynamic(
  () => import("@/components/math-srs/CourseDashboard"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress
        className={s.loading}
        label="기억 학습 현황을 불러오는 중입니다…"
      />
    ),
  },
);
const OntologyWorkspace = dynamic(
  () => import("@/components/math-ontology/OntologyWorkspace"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress
        className={s.loading}
        label="지식 작업실을 여는 중입니다…"
      />
    ),
  },
);
const ExamAnalysisView = dynamic(
  () => import("@/components/exam-analysis/ExamAnalysisView"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="기출분석을 여는 중입니다…" />
    ),
  },
);
/** 오늘 영어 «기출분석»(2026-12-08) — 수학 «기출분석» 화면의 영어판(같은 부품 · 오늘 영어 색) */
const EnglishExamAnalysisView = dynamic(
  () => import("@/components/english/exam-analysis/EnglishExamAnalysisView"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="기출분석을 여는 중입니다…" />
    ),
  },
);
const EnglishToday = dynamic(
  () => import("@/components/english/EnglishToday"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="오늘 수업을 여는 중입니다…" />
    ),
  },
);
const EnglishStudio = dynamic(
  () => import("@/components/english/EnglishStudio"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="오늘 영어를 여는 중입니다…" />
    ),
  },
);
/** 영어 «문제 추출» ④ — 수학 ④ 의 `WorksheetEditor` 를 영어 렌더러로 감싼 것(2026-12-08). 열 때 불러온다. */
const EnglishExtractOutput = dynamic(
  () => import("@/components/english/EnglishExtractOutput"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress
        className={s.loading}
        label="시험지 미리보기를 준비하는 중입니다…"
      />
    ),
  },
);
const ListeningStudio = dynamic(
  () => import("@/components/english/listening/ListeningStudio"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="영어듣기를 여는 중입니다…" />
    ),
  },
);
const EnglishResourceBank = dynamic(
  () => import("@/components/english/bank/EnglishResourceBank"),
  {
    ssr: false,
    loading: () => (
      <WorkProgress className={s.loading} label="자료은행을 여는 중입니다…" />
    ),
  },
);
/**
 * 영어 학교 메뉴는 기존 english 주소를 유지하고, 각 뷰는 개별 메뉴 권한을 본다.
 * 제품(수학 · 영어)은 뷰에서 파생하고 따로 저장하지 않는다(`productOf`).
 */
type View =
  | Exclude<WorkspaceMenu, "english-school">
  | EnglishView
  | "ontology"
  | typeof EXAM_PRACTICE_VIEW;
/**
 * 옆 메뉴의 짜임은 두 제품이 한 벌이다(원장님 2026-10-08 «왼쪽에 많은 탭을 둬도 되지만 편의상 수학 · 영어로
 * 구분한 것 — 통일»). **구분선이 기준이다**(원장님 2026-12-07 «공용 메뉴는 상단에, 별도 과목별 특색 메뉴는
 * 하단으로 · 구분선 기준»): `common` 은 두 제품에 다 있는 메뉴이고 금 위에, 같은 차례로 선다 —
 * 오늘 수업 → 시험지 만들기 → 문제 추출 → 기출분석 → 내 보관함 → 학교별 내신 대비. `own` 은 그 제품에만 있는 메뉴이고 금 아래에 선다.
 * 영어의 문제 추출 · 기출분석은 기능이 생길 때 같은 차례에 끼운다(그때까지 수학 «문제 추출»은 공용 자리에 둔다).
 * 🔴 수학 «기출분석»(`examAnalysis`)도 금 위 — «문제 추출» 다음 · «내 시험지» 앞이다(영어에도 생긴다).
 * 같은 자리의 메뉴는 그림(`icon`)과 좁은 화면의 짧은 이름(`short`)도 맞춘다.
 */
type NavItem = {
  id: View;
  label: string;
  short: string;
  icon: WorkspaceIconName;
  group: "common" | "own";
};
/** 화면에 보내는 «열기» 요청의 번호 — 앞 요청을 걷은 뒤에도 다음 번호가 앞 것과 겹치지 않는다. */
const requestStamp = () => Date.now();
const mathNav: NavItem[] = [
  {
    id: "home",
    label: "오늘 수업",
    short: "오늘 수업",
    icon: "home",
    group: "common",
  },
  {
    id: "bank",
    label: "시험지 만들기",
    short: "만들기",
    icon: "bank",
    group: "common",
  },
  {
    id: "studio",
    label: "문제 추출",
    short: "문제 추출",
    icon: "crop",
    group: "common",
  },
  // 2026-12-07 원장님 — 금 위(두 과목 공용 · 영어에도 생길 메뉴), «문제 추출» 바로 다음. 열기 전에는 최고관리자만(EXAM_ANALYSIS_OPEN)
  {
    id: "examAnalysis",
    label: "기출분석",
    short: "기출분석",
    icon: "exam",
    group: "common",
  },
  {
    id: "export",
    label: "시험지 · 내보내기",
    short: "시험지",
    icon: "paper",
    group: "common",
  },
  {
    id: "library",
    label: "내 시험지",
    short: "보관함",
    icon: "folder",
    group: "common",
  },
  // 전 이름 «기출 대비 연습» — 영어와 같은 이름 · 같은 화면 틀(원장님 2026-12-26 «학교별 내신대비도 수학/영어 같이 깔맞춤시켜»)
  {
    id: EXAM_PRACTICE_VIEW,
    label: EXAM_PREP_LABEL,
    short: "내신 대비",
    icon: "calendar",
    group: "common",
  },
  // 여기부터 수학만의 메뉴 — 금 아래
  // 연산대장은 수학만의 메뉴라 금 아래 첫 줄(원장님 2026-12-07 — 전에는 «시험지 만들기» 바로 아래였다)
  {
    id: "arithmetic",
    label: "연산대장",
    short: "연산대장",
    icon: "calculator",
    group: "own",
  },
  {
    id: "textbook",
    label: "교재 제작",
    short: "교재 제작",
    icon: "paper",
    group: "own",
  },
  {
    id: "teaching",
    label: "수업 · 학생 관리",
    short: "수업·학생",
    icon: "class",
    group: "own",
  },
  // D-124 ⑽ — «수업 · 학생 관리» 바로 아래
  {
    id: "concept",
    label: "오늘 개념",
    short: "개념",
    icon: "play",
    group: "own",
  },
  // D-150 — «오늘 개념» 바로 아래(원장님 캡처)
  {
    id: "conceptBlank",
    label: "개념 백지",
    short: "백지",
    icon: "pen",
    group: "own",
  },
  {
    id: "srs",
    label: "오늘의 기억 · SRS",
    short: "기억 학습",
    icon: "clock",
    group: "own",
  },
  {
    id: "ontology",
    label: "지식 작업실",
    short: "지식",
    icon: "search",
    group: "own",
  },
];
/** 오늘의 영어 옆 메뉴 — 위 셋은 수학의 같은 자리와 짝이고, 문제 제작 · 영어듣기 · 자료은행은 영어만의 메뉴다. */
const englishNav: NavItem[] = [
  {
    id: "english",
    label: "오늘 수업",
    short: "오늘 수업",
    icon: "home",
    group: "common",
  },
  {
    id: "english-questions",
    label: "시험지 만들기",
    short: "만들기",
    icon: "bank",
    group: "common",
  },
  // 수학 «문제 추출» 화면의 영어판(원장님 2026-12-07 «수학하고 같은 디자인») — 메뉴 값도 같은 studio
  {
    id: "english-studio",
    label: "문제 추출",
    short: "문제 추출",
    icon: "crop",
    group: "common",
  },
  // 수학 «기출분석»의 영어판(원장님 2026-12-08) — 수학과 같은 차례(«문제 추출» 다음 · «내 시험지» 앞) · 같은 그림 · 같은 메뉴 값 examAnalysis
  {
    id: "english-exam-analysis",
    label: "기출분석",
    short: "기출분석",
    icon: "exam",
    group: "common",
  },
  {
    id: "english-library",
    // 수학과 같은 이름(원장님 2026-12-08 «내 문제 세트 → 내 시험지로 · 수학과 동일») — 지점 계정은 «우리학원 시험지»
    label: "내 시험지",
    short: "보관함",
    icon: "folder",
    group: "common",
  },
  // 시험마다 자료를 모으고 준비를 보는 화면 — 전에는 홈의 본문이었다(원장님 2026-12-26). 수학의 같은 메뉴와 짝이다
  {
    id: "english-prep",
    label: EXAM_PREP_LABEL,
    short: "내신 대비",
    icon: "calendar",
    group: "common",
  },
  // 여기부터 영어만의 메뉴 — 금 아래
  // 문제 제작은 영어만의 메뉴라 금 아래 첫 줄(원장님 2026-12-07)
  {
    id: "english-maker",
    label: "문제 제작",
    short: "문제 제작",
    icon: "spark",
    group: "own",
  },
  {
    id: "english-listening",
    label: "영어듣기",
    short: "듣기",
    icon: "headphones",
    group: "own",
  },
  // 문제 제작의 «자료함» 탭(원장님 2026-12-22 «하나로 통일») — 옆 메뉴에는 따로 서지 않는다(`navTabParent`).
  // 권한 id 와 주소(#english-bank)는 그대로다.
  {
    id: "english-bank",
    label: "자료함",
    short: "자료함",
    icon: "paper",
    group: "own",
  },
];
/** 다른 메뉴의 탭으로 여는 뷰 → 옆 메뉴에서 그 자리를 맡는 뷰 */
const navTabParent = (id: View): View | null =>
  id === "english-bank" ? "english-maker" : null;
/** 접힌 옆 메뉴의 마크 귀퉁이 딱지 — 그림만 남은 메뉴에서 지금 제품을 알린다 */
const PRODUCT_BADGE: Record<WorkspaceProduct, string> = {
  math: "수",
  english: "Eng", // 원장님 2026-12-08 «영 -> Eng 로»
};
const navItemsOf: Record<WorkspaceProduct, NavItem[]> = {
  math: mathNav,
  english: englishNav,
};
const allNavItems = [...mathNav, ...englishNav];
const menuValid = (value: string): value is WorkspaceMenu =>
  WORKSPACE_MENUS.some((item) => item.id === value);
const viewValid = (value: string): value is View =>
  allNavItems.some((item) => item.id === value);
/** 뷰가 딸린 메뉴 — 권한은 이것으로 본다. «연산대장»은 제 메뉴 `arithmetic` 을 본다(2026-10-16 — bank 에 딸리지 않는다). */
const menuOf = (view: View): WorkspaceMenu =>
  view === "ontology"
    ? "srs"
    : view === EXAM_PRACTICE_VIEW
      ? "bank"
      : isEnglishView(view)
        ? englishViewMenu(view)
        : view;
const productOf = (view: View | null): WorkspaceProduct =>
  view &&
  (isEnglishView(view) ||
    view === "english-listening" ||
    view === "english-bank")
    ? "english"
    : "math";
/** 세트 딥링크 `/?set=<uuid>#english` 의 id 모양 */
const SET_LINK = /^[0-9a-f-]{36}$/i;
const WORKSHEET_DRAFT_MENUS = ["bank", "studio", "library"] as const;

function SidebarSignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? "로그아웃 중…" : "로그아웃"}
    </button>
  );
}

export default function UnifiedWorkspace({
  initialData,
  deferBankMetadata = false,
  storageScope,
  currentUser,
  allowedMenus,
  fadingGate = "off",
  listeningPractice = false,
  readingTask = false,
  assignedPrint = false,
  examReportTestId,
  examPracticeAllowed = false,
  examPracticeScope,
}: {
  initialData: BankData;
  deferBankMetadata?: boolean;
  storageScope?: string;
  currentUser?: WorkspaceIdentity;
  allowedMenus?: WorkspaceMenu[];
  fadingGate?: FadingGate;
  /** 듣기평가 연습 탭 — 서버 스위치 `ENGLISH_LISTENING_PRACTICE`(기본 꺼짐) */
  listeningPractice?: boolean;
  /** 영어 «내 시험지»의 «지문 과제» — 서버 스위치 `ENGLISH_READING_TASK`(기본 꺼짐) */
  readingTask?: boolean;
  assignedPrint?: boolean;
  examReportTestId?: string;
  examPracticeAllowed?: boolean;
  examPracticeScope?: ReasoningScope;
}) {
  const access = useWorkspaceAccess(currentUser, allowedMenus, storageScope);
  return (
    <ConfirmWorkspaceOwner value={access.confirmOwner}>
      <UnifiedWorkspaceContent
        key={storageScope ?? "development"}
        initialData={initialData}
        deferBankMetadata={deferBankMetadata}
        storageScope={storageScope}
        currentUser={access.currentUser}
        allowedMenus={access.allowedMenus}
        fadingGate={fadingGate}
        listeningPractice={listeningPractice}
        readingTask={readingTask}
        assignedPrint={assignedPrint}
        examReportTestId={examReportTestId}
        examPracticeAllowed={examPracticeAllowed}
        examPracticeScope={examPracticeScope}
      />
    </ConfirmWorkspaceOwner>
  );
}
function UnifiedWorkspaceContent({
  initialData,
  deferBankMetadata,
  storageScope,
  currentUser,
  allowedMenus,
  fadingGate,
  listeningPractice,
  readingTask,
  assignedPrint,
  examReportTestId,
  examPracticeAllowed,
  examPracticeScope,
}: {
  initialData: BankData;
  deferBankMetadata: boolean;
  storageScope?: string;
  currentUser?: WorkspaceIdentity;
  allowedMenus: WorkspaceMenu[];
  fadingGate: FadingGate;
  listeningPractice: boolean;
  readingTask: boolean;
  assignedPrint: boolean;
  examReportTestId?: string;
  examPracticeAllowed: boolean;
  examPracticeScope?: ReasoningScope;
}) {
  const router = useRouter();
  const menuKey = allowedMenus.join(",");
  const branchId = currentUser?.branchId;
  const libraryLabel = workspaceLibraryLabel(branchId);
  const enabledMenus = useMemo(
    () => new Set(menuKey.split(",").filter(menuValid)),
    [menuKey],
  );
  const canOutput = canOutputFrom([...enabledMenus]);
  const canPractice = examPracticeAllowed && canUseExamStudy(allowedMenus);
  const canUseWorksheetDrafts = WORKSHEET_DRAFT_MENUS.some((menu) =>
    enabledMenus.has(menu),
  );
  // `storageScope` 는 로그인한 계정의 번호다 — 서버 관문과 같은 «먼저 쓰는 계정» 판정을 화면도 쓴다
  const englishExtractOpen = englishExtractUsable({
    id: storageScope,
    isSuperAdmin: currentUser?.isSuperAdmin,
    menus: [...enabledMenus],
  });
  /** 영어 제품을 쓸 수 있나 — 메뉴 값이 수학과 같은 영어 «문제 추출»은 이것까지 본다. */
  const englishProduct = workspaceMenusOf("english").some((menu) =>
    enabledMenus.has(menu),
  );
  const can = useCallback(
    (view: View) =>
      view === "export"
        ? canOutput
        : view === EXAM_PRACTICE_VIEW
          ? canPractice
          : view === "english-studio"
            ? // 수학만 쓰는 계정이 주소로 영어 제품에 들어와 갇히지 않게 — 영어 메뉴가 하나는 있어야 한다.
              // 메뉴 · 열기 전 판정은 서버와 같은 `englishExtractUsable` 하나가 한다(먼저 쓰는 계정은 수학 메뉴 없이도)
              englishExtractOpen
            : view === "english-exam-analysis"
              ? // 메뉴 값이 수학과 같은 examAnalysis 다 — 영어 메뉴가 하나는 있어야 영어 제품으로 들어온다.
                // 열기 전(`EXAM_ANALYSIS_OPEN`)에는 서버가 최고관리자 밖의 메뉴에서 examAnalysis 를 이미 뺐다.
                englishProduct && enabledMenus.has("examAnalysis")
              : enabledMenus.has(menuOf(view)),
    [canOutput, canPractice, enabledMenus, englishProduct, englishExtractOpen],
  );
  const firstMenu = [...enabledMenus].find((menu) => menu !== "export");
  const defaultView: View | null =
    firstMenu === "english-school" ? "english" : (firstMenu ?? null);
  const hasMenus = defaultView !== null;
  const canCreate = canUseWorksheetDrafts;
  /**
   * 기출분석 ↔ 문제 추출(검토서 §6 A안 · 원장님 2026-12-07) — 🔴 계정의 실제 메뉴에 «문제 추출»과 «기출분석»이 둘 다
   * 켜졌을 때만 두 길을 넘긴다(열기 전에는 최고관리자만 — `examAnalysisAllowed`). 메뉴를 모르는 두 화면은 넘겨받을 때만
   * 단추를 세운다. 작업실은 승인된 계정에만 열리고, 원본을 읽는 라우트가 관문 · 범위를 다시 본다.
   */
  const examStudioBridge =
    Boolean(storageScope) &&
    examAnalysisStudioBridgeOpen({
      id: storageScope,
      branchId,
      approvalStatus: "approved",
      menus: allowedMenus,
      isSuperAdmin: currentUser?.isSuperAdmin === true,
    });
  // 영어 패널(`EnglishStudio`)을 띄우나 — 영어 «문제 추출»은 작업실의 영어판이 따로 띄운다.
  const canEnglish = englishNav.some(
    (item) => isEnglishPanelView(item.id) && can(item.id),
  );
  const canCreateEnglishExam = can("english-prep");
  const canOpenEnglishSet = can("english-library");
  const [requestedView, setView] = useState<View | null>(defaultView);
  const [navigationReady, setNavigationReady] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const reportView: View | null =
    examReportTestId && canOutput
      ? can("library")
        ? "library"
        : "export"
      : null;
  const view =
    reportView ??
    (requestedView && can(requestedView) ? requestedView : defaultView);
  const product = productOf(view);
  const productLabel =
    WORKSPACE_PRODUCTS.find((item) => item.id === product)?.label ??
    "오늘 수학";
  // 문서 맨 위 제품 표지(`workspaceProductBoot.ts`) — 그리기 전 스크립트가 주소를 보고 단 것을, 주소를 읽은 뒤에는 이
  // 작업실의 제품으로 고쳐 단다(그 전에는 건드리지 않는다 — 수학 첫 화면이 영어 표지를 지우면 다시 수학이 비친다).
  // 칠하기 전에 바꾼다 — 제품을 바꾼 화면과 표지의 색이 한 장면도 어긋나지 않게.
  useLayoutEffect(() => {
    if (!navigationReady) return;
    const root = document.documentElement;
    root.setAttribute(WORKSPACE_PRODUCT_ATTRIBUTE, product);
    return () => root.removeAttribute(WORKSPACE_PRODUCT_ATTRIBUTE);
  }, [navigationReady, product]);
  // 탭 제목 — 제품은 화면 안에서 바뀌어 서버 metadata(수학 제목)가 그대로 남는다(원장님 2026-12-08
  // «오늘 영어로 접속했는데 브라우저 탭에도 여전히 오늘 수학»). 영어인 동안 지키고(늦게 온 metadata 가 덮어도), 떠나면 수학 제목으로.
  useEffect(() => {
    if (product !== "english") return;
    return holdDocumentTitle(ENGLISH_WORKSPACE_TITLE);
  }, [product]);
  /** 권한 있는 제품만(25 §1.1) — 하나뿐이면 고르기 단추 없이 지금 모습 그대로 */
  const products = WORKSPACE_PRODUCTS.filter((item) =>
    workspaceMenusOf(item.id).some(
      (menu) => menu !== "export" && enabledMenus.has(menu),
    ),
  );
  // 출력은 각 출처 메뉴의 마지막 단계이며, 공용 export 뷰는 빠른 검색과 현재 시험지에서 연다.
  const availableNav = navItemsOf[product]
    .filter((item) => can(item.id) && workspaceMenuInSidebar(menuOf(item.id)))
    .flatMap((item) => {
      const parentId = navTabParent(item.id);
      if (!parentId)
        return item.id === "library" || item.id === "english-library"
          ? [{ ...item, label: libraryLabel }]
          : [item];
      // 탭의 부모가 켜져 있으면 그 메뉴가 대신한다. 꺼져 있으면 부모의 이름 · 그림으로 이 탭을 바로 연다.
      const parent = allNavItems.find((entry) => entry.id === parentId);
      return !parent || can(parentId) ? [] : [{ ...parent, id: item.id }];
    });
  /** 옆 메뉴에서 켜 보일 줄 */
  const viewTab = view && navTabParent(view);
  const navView = viewTab && can(viewTab) ? viewTab : view;
  // 금은 아래 묶음의 **첫 메뉴**에 붙는다(메뉴 id 에 박지 않는다 — 그 메뉴가 꺼진 계정에서 금이 사라졌다).
  // 위 묶음이 비어 있으면 가를 것이 없으므로 금도 없다.
  const ownStart = availableNav.some((item) => item.group === "common")
    ? availableNav.find((item) => item.group === "own")?.id
    : undefined;
  /**
   * 빠른 검색(Ctrl K)에는 두 제품이 다 선다. 두 제품이 같은 이름을 쓰는 메뉴(시험지 만들기 · 문제 추출 · 내 시험지 —
   * 원장님 2026-12-08 «수학과 동일»)는 이름 뒤에 제품을 붙여 가른다(«내 시험지 · 오늘 영어»).
   */
  const quickNamed = allNavItems
    .filter((item) => can(item.id))
    .map((item) =>
      item.id === "library" || item.id === "english-library"
        ? { ...item, label: libraryLabel }
        : item.id === "english-bank"
          ? { ...item, label: "문제 제작 · 자료함" }
          : item,
    );
  const quickNav = quickNamed.map((item) =>
    quickNamed.some(
      (other) =>
        other.label === item.label &&
        productOf(other.id) !== productOf(item.id),
    )
      ? {
          ...item,
          label: `${item.label} · ${
            WORKSPACE_PRODUCTS.find((entry) => entry.id === productOf(item.id))
              ?.label ?? ""
          }`,
        }
      : item,
  );
  const englishView: EnglishPanelView =
    view && isEnglishPanelView(view) ? view : "english-prep";
  const worksheetView =
    view === "bank" ||
    view === "studio" ||
    view === "export" ||
    view === "library";
  const [opened, setOpened] = useState<Set<View>>(() => new Set());
  const permissionsRef = useRef(enabledMenus);
  useEffect(() => {
    permissionsRef.current = enabledMenus;
  }, [enabledMenus]);
  const {
    draft,
    hydrated,
    recent,
    saveStatus,
    saveError,
    prepare: prepareDrafts,
    setTitle,
    setProblems: setSelected,
    setRemoved: updateRemovals,
    setColumns,
    setAnswers,
    setPrintOptions,
    setPrintMeta,
    seedNewSheet,
    setTag: setSheetTag,
    setWorkflow,
    getCurrentDraft,
    saveNow,
    visibility,
    createDraft,
    openDraft,
    renameDraft,
    deleteDraft,
    importDraft,
    forgetPrivateDraft,
  } = useWorkspaceDrafts(
    storageScope,
    canUseWorksheetDrafts,
    navigationReady &&
      (worksheetView || (product === "math" && view === "home")),
    branchId,
  );
  /**
   * 3단계 «내 양식»(W6) — 새 시험지 기본 양식이 있으면 새 시험지가 그 서식 · 머리 정보로 열린다.
   * 출력 메뉴(3단계를 여는 메뉴)가 있는 로그인 계정만 읽는다. 읽지 못하면 처음 값 그대로다.
   */
  const canPrintPresets = Boolean(storageScope) && canOutput;
  const startedMath =
    navigationReady &&
    (product === "math" ||
      [...opened].some((panel) => productOf(panel) === "math"));
  const printPresetClient = useMemo(() => createPrintPresetsClient(), []);
  const seedFromDefault = useCallback(
    (preset: PrintPreset | null) =>
      seedNewSheet(
        preset
          ? {
              printOptions: preset.preset.options,
              printMeta: preset.preset.head,
            }
          : null,
      ),
    [seedNewSheet],
  );
  useEffect(() => {
    if (!canPrintPresets || !startedMath) return;
    const controller = new AbortController();
    void printPresetClient
      .list(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted)
          seedFromDefault(items.find((item) => item.preset.isDefault) ?? null);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [canPrintPresets, startedMath, printPresetClient, seedFromDefault]);
  // The editor still waits for a validated draft, but its code can load while
  // restoration is in flight (also covers direct #bank / #studio entry).
  useEffect(() => {
    if (!navigationReady) return;
    if (view === "bank") void loadMathBuilder().catch(() => {});
    if (view === "studio" || view === "english-studio")
      void loadStudioView().catch(() => {});
  }, [navigationReady, view]);
  /**
   * `removed` — 이 시험지에서 뺀 문항과 그 자리. 어느 화면에서 뺐든(④·문제은행·작업실 목록) 여기 남는다.
   * 작업실이 받아 «담은 문항» 목록에 흐린 줄(«다시 담기»)로 남기고, 한꺼번에 담기가 건너뛴다
   * (원장님 2026-09-21 확정 «안 넣는다» — `studioCart.ts`). 시험지 초안에 같이 저장한다(트랙 47 —
   * 전에는 화면 상태라 새로 고치면 사라졌다). 시험지가 바뀌면 그 시험지의 기억을 읽는다.
   */
  const {
    title,
    problems: selected,
    removed,
    columns,
    answers,
    printOptions,
    printMeta,
    updatedAt: savedAt,
  } = draft;
  /**
   * 작업실이 알려 주는 자른 문제 수 — 시험지 화면의 「OCR · 디지털화」 탭 배지가 쓴다(안 A).
   * 작업실이 아직 안 떠 있으면 0 이다(그 탭은 흐리다 — `WorksheetEditor` 의 `cropCount` 주석).
   */
  const [studioCropCount, setStudioCropCount] = useState<number>();
  /** 시험지 화면의 단계 탭 — 작업실의 그 단계로 간다. */
  const [studioStepRequest, setStudioStepRequest] = useState<{
    id: number;
    step: "upload" | "crop" | "review";
  }>();
  const [studioExportRequest, setStudioExportRequest] = useState<{
    id: number;
  }>();
  const studioExportSequence = useRef(0);
  /**
   * 영어 «문제 추출» ④(2026-12-08 원장님 «수학과 동일한 프로그래스») — 담은 목록 · 서식은 수학 시험지(`selected` · 초안 ·
   * 문제은행 · 배지)와 따로 둔다(`useEnglishExtractCart`). ④ 는 영어 작업실과 같은 주소(#english-studio)에서 작업실을 숨기고
   * 띄운다 — 수학 ④ 가 작업실을 숨기고 뜨는 것과 같다. 단계 띠 «1 · 2»는 영어 작업실의 그 단계로 돌아간다.
   * 계정 저장(2026-12-08 원장님 승인): 작업은 영어 자료(`englishExtraction` — 주소 `?englishExtraction=`), ④ 는 영어 시험지
   * (`englishDraft`)로 자동 저장하고, 영어 «내 시험지»에서 골라 연다 — 수학 `extraction` · `draft` 와 같은 길이다.
   */
  const englishCart = useEnglishExtractCart(storageScope);
  const [englishExtraction, setEnglishExtraction] = useState<{
    id?: string;
    version: number;
  }>({ version: 0 });
  const [englishStage, setEnglishStage] = useState<"studio" | "export">(
    "studio",
  );
  const [englishStepRequest, setEnglishStepRequest] = useState<{
    id: number;
    step: "upload" | "crop" | "review";
  }>();
  const [englishCropCount, setEnglishCropCount] = useState<number>();
  /** 영어판 작업실의 지금 작업 문항 id — 영어 ④ «원본 편집»이 줄마다 켤지 정한다(`null` 이면 작업을 불러오는 중). */
  const [englishCropIds, setEnglishCropIds] = useState<
    readonly string[] | null
  >(null);
  /** 영어판 작업실의 판 — 다른 작업을 열면(`englishExtraction.version`) 작업실이 새로 선다. */
  const englishStudioKey = `english:${storageScope ?? "preview"}:${englishExtraction.version}`;
  /**
   * 영어 ④ «원본 편집»의 복원 요청(2026-12-08) — 수학 `studioRestoreRequest` 와 같다. 보낸 때의 작업실 판(`key`)을 같이
   * 적어 둔다: 다른 작업을 열어 작업실이 새로 서면 지난 요청을 그 새 작업에 다시 보내지 않는다.
   */
  const [englishRestoreRequest, setEnglishRestoreRequest] = useState<{
    id: number;
    crops: StudioCrop[];
    key: string;
  }>();
  const [extraction, setExtraction] = useState<{
    id?: string;
    version: number;
  }>({ version: 0 });
  const [bankIntentIssue, setBankIntentIssue] = useState<{
    draftId: string;
    issue: string | null;
  }>();
  const receiveBankIntentIssue = useCallback(
    (issue: string | null) => {
      setBankIntentIssue((current) =>
        current?.draftId === draft.id && current.issue === issue
          ? current
          : { draftId: draft.id, issue },
      );
    },
    [draft.id],
  );
  const [arithmeticDocument, setArithmeticDocument] = useState<{
    id?: string;
    version: number;
    initialStep?: WorkspaceWorkflowStep;
  }>({ version: 0 });
  const [arithmeticDirty, setArithmeticDirty] = useState(false);
  /** 내 시험지에서 연 개념 백지(26 §9 ⑾) — 판을 올려 같은 자료를 다시 열어도 개념 백지가 다시 읽는다. */
  const [blankDocument, setBlankDocument] = useState<{
    id: string;
    version: number;
  } | null>(null);
  /** 수학 작업실의 판 — 다른 추출 작업을 열면(`extraction.version`) 작업실이 새로 선다. */
  const mathStudioKey = `${storageScope ?? "preview"}:${extraction.version}`;
  /**
   * ④ «원본 편집»의 복원 요청. 보낸 때의 작업실 판(`key`)을 같이 적어 둔다 — 다른 작업을 열어 작업실이 새로 서면 지난 요청을
   * 그 새 작업에 다시 보내지 않는다(2026-12-08 — 새 작업실은 받은 요청 번호를 몰라 지난 문항을 새 그림 원본으로 다시 넣었다).
   */
  const [studioRestoreRequest, setStudioRestoreRequest] = useState<{
    id: number;
    crops: StudioCrop[];
    key: string;
  }>();
  // 기출분석에서 옆 메뉴 «기출분석»을 다시 누르면 목록으로(시험지 화면에 «목록으로» 단추를 두지 않는다 — 원장님 2026-12-07)
  const [examAnalysisHome, setExamAnalysisHome] = useState(0);
  const [englishExamAnalysisHome, setEnglishExamAnalysisHome] = useState(0);
  const [bankEntry, setBankEntry] = useState<{
    q?: string;
    grade?: string;
    version: number;
    initialStep?: WorkspaceWorkflowStep;
    preserveStoredOutput?: boolean;
  }>({ version: 0 });
  const [notice, setNoticeMessage] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [dismissedSaveError, setDismissedSaveError] = useState<string | null>(
    null,
  );
  const saveErrorKey = `${storageScope ?? "local"}:${draft.id}:${saveError ?? ""}`;
  const setNotice = useCallback((message: string, error = false) => {
    setNoticeMessage(message);
    setNoticeError(error);
  }, []);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  /**
   * 「되돌리기」 한 칸 — 뺀 문제를 다시 담거나(`remove`), 「순서 초기화」 직전의
   * 차례로 되돌린다(`order`). 알림 줄의 단추 하나가 둘을 다 맡는다.
   */
  const [undo, setUndo] = useState<
    | { kind: "remove"; problem: StudioProblem; index: number; draftId: string }
    | { kind: "order"; previous: StudioProblem[]; draftId: string }
    | { kind: "clear"; previous: StudioProblem[]; draftId: string }
    | null
  >(null);
  // «english-exam»(영어 «새 시험 등록»)은 셸의 <dialog> 가 아니라 영어 뷰가 제 창을 그린다.
  const [modal, setModal] = useState<
    "new" | "search" | "help" | "english-exam" | null
  >(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLButtonElement>(null);
  const pickerFocusPending = useRef(false);
  /** 세트 딥링크 — sync() 가 읽어 영어 뷰에 넘기고, 열리면(`forgetSetLink`) URL 에서 지운다 */
  const [openSet, setOpenSet] = useState<{ id?: string; version: number }>({
    version: 0,
  });
  const [bankMakerSeed, setBankMakerSeed] = useState<EnglishBankMakerSeed>();
  const [openListening, setOpenListening] = useState<{
    id: string;
    version: number;
  }>();
  /** 영어듣기 → 문제 제작 · 듣기: 고칠 자료 */
  const [editListening, setEditListening] = useState<{
    id: string;
    version: number;
  }>();
  /** 영어 «시험지 만들기»의 시험지 — 영어 «내 시험지»에서 열거나(`open…`) 지웠을 때(`forgotten…`) 그 화면에 알린다 */
  const [openEnglishSheet, setOpenEnglishSheet] = useState<{
    id: string;
    version: number;
    step?: WorkspaceWorkflowStep;
  }>();
  const [forgottenEnglishSheet, setForgottenEnglishSheet] = useState<{
    id: string;
    version: number;
  }>();
  const [newEnglishSheet, setNewEnglishSheet] = useState<{
    grade?: string;
    version: number;
  }>();
  /** 영어 홈 «오늘 수업»에서 연 것 — 지문 과제 · 듣기 과제 · 시험 */
  const [openReadingTask, setOpenReadingTask] = useState<TaskOpenRequest>();
  const [openListeningTask, setOpenListeningTask] = useState<TaskOpenRequest>();
  const [openEnglishExam, setOpenEnglishExam] = useState<{
    id: string;
    version: number;
  }>();
  const [newTitle, setNewTitle] = useState("");
  const [quickQuery, setQuickQuery] = useState("");
  const [libraryQuery, setLibraryQuery] = useState("");
  const [importRequest, setImportRequest] = useState<
    { id: number; files: File[] } | undefined
  >();
  const [englishImportRequest, setEnglishImportRequest] = useState<
    { id: number; files: File[] } | undefined
  >();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryRef = useRef<HTMLInputElement>(null);
  const newTitleRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const draftFileRef = useRef<HTMLInputElement>(null);
  const acceptedHref = useRef("");
  const performNavigation = useCallback(
    (next: View): boolean => {
      if (!can(next)) return false;
      if (examReportTestId) {
        if (
          !window.dispatchEvent(
            new Event("exam-report-before-leave", { cancelable: true }),
          )
        )
          return false;
        router.push(`/${next === "home" ? "" : `#${next}`}`);
        return true;
      }
      if (
        next !== "english-listening" &&
        !window.dispatchEvent(
          new Event("english-listening-before-leave", { cancelable: true }),
        )
      )
        return false;
      if (
        next !== "english-bank" &&
        !window.dispatchEvent(
          new Event("english-bank-before-leave", { cancelable: true }),
        )
      )
        return false;
      setView(next);
      if (next !== "studio") setStudioExportRequest(undefined);
      // 옆 메뉴 «문제 추출»(영어)은 작업실로 — 수학 메뉴가 ④ 에서 작업실로 돌아가는 것과 같다
      if (next === "english-studio") setEnglishStage("studio");
      setOpened((current) =>
        current.has(next) ? current : new Set([...current, next]),
      );
      setNotice("");
      setUndo(null);
      setModal(null);
      setPickerOpen(false);
      const url = new URL(window.location.href);
      url.hash = next === "home" ? "" : next;
      if (url.href !== window.location.href)
        window.history.pushState(null, "", url);
      acceptedHref.current = window.location.href;
      window.scrollTo({ top: 0, behavior: "instant" });
      return true;
    },
    [can, setNotice, setModal, examReportTestId, router],
  );
  const navigate = useCallback(
    (next: View): boolean => {
      if (!can(next)) return false;
      if (next === "export" && view === "studio") {
        setStudioExportRequest({ id: ++studioExportSequence.current });
        return true;
      }
      if (
        can("textbook") &&
        next !== "textbook" &&
        !requestTextbookNavigation(() => {
          performNavigation(next);
        })
      )
        return false;
      if (
        can("srs") &&
        next !== "srs" &&
        !requestCourseNavigation(() => {
          performNavigation(next);
        })
      )
        return false;
      return performNavigation(next);
    },
    [can, performNavigation, view],
  );
  useEffect(() => {
    try {
      // Restore a browser-only layout preference after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSidebarCollapsed(
        localStorage.getItem("today-math-sidebar-collapsed") === "true",
      );
    } catch {
      /* Layout remains usable when browser preferences are unavailable. */
    }
  }, []);
  const toggleSidebar = useCallback(() => {
    const value = !sidebarCollapsed;
    setSidebarCollapsed(value);
    setPickerOpen(false);
    try {
      localStorage.setItem("today-math-sidebar-collapsed", String(value));
    } catch {
      /* Optional preference. */
    }
  }, [sidebarCollapsed]);
  // 제품 고르기 목록(D-148 · 시안 C) — 키보드로 열면 첫 항목에 초점, 바깥을 누르면 닫힌다.
  useEffect(() => {
    if (!pickerOpen) return;
    if (pickerFocusPending.current) {
      pickerFocusPending.current = false;
      pickerRef.current
        ?.querySelector<HTMLButtonElement>('[role="option"]')
        ?.focus();
    }
    const away = (event: MouseEvent) => {
      if (!pickerRef.current?.contains(event.target as Node))
        setPickerOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [pickerOpen]);
  /** 고르면 그 제품의 첫 허용 뷰로 이동한다. */
  const chooseProduct = (next: WorkspaceProduct) => {
    setPickerOpen(false);
    const target: View | null =
      next === "english"
        ? (englishNav.find((item) => can(item.id))?.id ?? null)
        : defaultView && productOf(defaultView) === "math"
          ? defaultView
          : (mathNav.find((item) => can(item.id))?.id ?? null);
    if (target) navigate(target);
    brandRef.current?.focus();
  };
  const onPickerKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(
      pickerRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="option"]',
      ) ?? [],
    );
    if (!options.length) return;
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      options[(index + 1) % options.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      options[(index - 1 + options.length) % options.length].focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setPickerOpen(false);
      brandRef.current?.focus();
    } else if (event.key === "Enter" && index >= 0) {
      event.preventDefault();
      options[index].click();
    }
  };
  /** 영어 뷰가 세트를 열고 나면 URL 의 `set` 을 지운다 — 새로 고쳐도 같은 세트를 다시 열지 않는다 */
  const forgetSetLink = useCallback(() => {
    setOpenSet((current) => ({ version: current.version }));
    const url = new URL(window.location.href);
    if (!url.searchParams.has("set")) return;
    url.searchParams.delete("set");
    window.history.replaceState(null, "", url);
  }, []);
  const openNewExam = useCallback(() => setModal("english-exam"), [setModal]);
  const closeModal = useCallback(() => setModal(null), [setModal]);
  const englishNotice = useCallback(
    (message: string, tone: "status" | "alert" = "status") =>
      setNotice(message, tone === "alert"),
    [setNotice],
  );
  useEffect(() => {
    const sync = () => {
      const url = new URL(window.location.href);
      const value = url.hash.slice(1) || "home";
      let next = viewValid(value) && can(value) ? value : defaultView;
      // 세트 딥링크(D-148) — `extraction` 처럼 검색 인수를 읽는다. 영어 권한이 없으면 무시한다.
      const setId = url.searchParams.get("set");
      const setLinked = Boolean(
        setId && SET_LINK.test(setId) && can("english-library"),
      );
      if (setLinked) next = "english-library";
      const requestedHref = url.href;
      if (
        can("textbook") &&
        next !== "textbook" &&
        !requestTextbookNavigation(() => {
          window.history.replaceState(window.history.state, "", requestedHref);
          sync();
        })
      ) {
        const previous = new URL(acceptedHref.current || window.location.href);
        previous.hash = "textbook";
        window.history.replaceState(window.history.state, "", previous);
        return;
      }
      if (
        can("srs") &&
        next !== "srs" &&
        !requestCourseNavigation(() => {
          window.history.replaceState(window.history.state, "", requestedHref);
          sync();
        })
      ) {
        const previous = new URL(acceptedHref.current || window.location.href);
        previous.hash = "srs";
        window.history.replaceState(window.history.state, "", previous);
        return;
      }
      if (
        next !== "english-listening" &&
        !window.dispatchEvent(
          new Event("english-listening-before-leave", { cancelable: true }),
        )
      ) {
        url.hash = "english-listening";
        window.history.replaceState(null, "", url);
        return;
      }
      if (
        next !== "english-bank" &&
        !window.dispatchEvent(
          new Event("english-bank-before-leave", { cancelable: true }),
        )
      ) {
        url.hash = "english-bank";
        window.history.replaceState(null, "", url);
        return;
      }
      setView(next);
      setNavigationReady(true);
      setOpened(
        (current) => new Set([...current, ...(next ? [next] : [])].filter(can)),
      );
      if (setLinked && setId)
        setOpenSet((current) =>
          current.id === setId
            ? current
            : { id: setId, version: current.version + 1 },
        );
      const documentId = url.searchParams.get("extraction");
      if (
        storageScope &&
        documentId &&
        /^[A-Za-z0-9_-]{1,100}$/.test(documentId) &&
        can("studio")
      ) {
        setExtraction((current) =>
          current.id === documentId
            ? current
            : { id: documentId, version: current.version + 1 },
        );
      }
      // 영어 «문제 추출»의 작업 — 수학 `extraction` 과 같은 규칙, 영어판 작업실 권한으로만
      const englishDocumentId = url.searchParams.get("englishExtraction");
      if (
        storageScope &&
        englishDocumentId &&
        /^[A-Za-z0-9_-]{1,100}$/.test(englishDocumentId) &&
        can("english-studio")
      ) {
        setEnglishExtraction((current) =>
          current.id === englishDocumentId
            ? current
            : { id: englishDocumentId, version: current.version + 1 },
        );
      }
      url.hash = next && next !== "home" ? next : "";
      if (url.href !== window.location.href)
        window.history.replaceState(null, "", url);
      acceptedHref.current = window.location.href;
    };
    // Synchronize the browser's navigation state, including a directly opened hash.

    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    const rememberQuery = () => {
      acceptedHref.current = window.location.href;
    };
    window.addEventListener("screen-query-changed", rememberQuery);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("screen-query-changed", rememberQuery);
    };
  }, [can, defaultView, storageScope]);
  useEffect(() => {
    // Close controls immediately after the corresponding permission is revoked.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setModal((current) =>
      !hasMenus ||
      (current === "new" && !canCreate) ||
      (current === "english-exam" && !canCreateEnglishExam)
        ? null
        : current,
    );
  }, [hasMenus, canCreate, canCreateEnglishExam]);
  /** 셸의 <dialog> 가 그리는 창만 — «새 시험 등록»은 영어 뷰가 제 창을 그린다 */
  const shellModal = modal === "english-exam" ? null : modal;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (shellModal) {
      if (!dialog.open) dialog.showModal();
      if (shellModal === "search") queryRef.current?.focus();
      if (shellModal === "new") newTitleRef.current?.focus();
      if (shellModal === "help") dialog.querySelector("button")?.focus();
    }
    if (!shellModal && dialog.open) dialog.close();
  }, [shellModal]);
  const openBank = (filters: { q?: string; grade?: string } = {}) => {
    if (!can("bank")) return;
    void loadMathBuilder().catch(() => {});
    void prepareDrafts();
    setBankEntry((current) => ({ ...filters, version: current.version + 1 }));
    navigate("bank");
  };
  function toggle(problem: StudioProblem) {
    const index = selected.findIndex((p) => p.id === problem.id);
    if (
      index < 0 &&
      selected.some((p) => questionIdentity(p) === questionIdentity(problem))
    ) {
      setNotice(
        "같은 문항이 이미 담겨 있습니다. 문항 검토의 형식 변경을 사용해 주세요.",
        true,
      );
      return;
    }
    if (index < 0 && problem.eligible === false) {
      setNotice(problem.ineligibleReason || "출제할 수 없는 문항입니다.");
      return;
    }
    if (index >= 0) {
      setUndo({ kind: "remove", problem, index, draftId: draft.id });
      setNotice("시험지에서 문제를 뺐습니다.");
      // 시험지에 있던 판을 기억한다 — 문제은행 카드가 넘기는 것은 은행 쪽 판일 수 있다.
      const removedProblem = selected[index];
      updateRemovals((items) =>
        rememberRemoval(items, removedProblem, index, selected),
      );
    } else updateRemovals((items) => forgetRemovals(items, [problem.id]));
    setSelected((current) =>
      current.some((p) => p.id === problem.id)
        ? current.filter((p) => p.id !== problem.id)
        : [...current, problem],
    );
  }
  function undoLast() {
    if (!undo || undo.draftId !== draft.id) return;
    if (undo.kind === "clear") {
      // 뺀 뒤에 새로 담은 것은 뒤에 그대로 둔다.
      const previousIds = new Set(undo.previous.map((item) => item.id));
      const next = [
        ...undo.previous,
        ...selected.filter((item) => !previousIds.has(item.id)),
      ];
      if (questionConflicts(next).length) {
        setNotice(
          "같은 문항이 이미 담겨 있어 되돌릴 수 없습니다. 현재 선택은 유지했습니다.",
          true,
        );
        return;
      }
      setSelected(next);
      updateRemovals((items) => forgetRemovals(items, [...previousIds]));
      setUndo(null);
      setNotice("뺀 문제를 다시 담았습니다.");
      return;
    }
    if (undo.kind === "order") {
      if (questionConflicts(undo.previous).length) {
        setNotice(
          "되돌릴 목록에 같은 문항의 형식이 함께 있습니다. 현재 선택은 유지했습니다.",
          true,
        );
        return;
      }
      setSelected(undo.previous);
      setUndo(null);
      setNotice("문제 차례를 되돌렸습니다.");
      return;
    }
    if (undo.problem.eligible === false) return;
    if (
      selected.some(
        (item) => questionIdentity(item) === questionIdentity(undo.problem),
      )
    ) {
      setNotice("같은 문항이 이미 담겨 있어 되돌릴 수 없습니다.", true);
      return;
    }
    setSelected((current) =>
      restoreToCart(current, undo.problem, undo.index, removed),
    );
    updateRemovals((items) => forgetRemovals(items, [undo.problem.id]));
    setUndo(null);
    setNotice("문제를 다시 담았습니다.");
  }
  /** Bank composition changes keep replacement positions and recovery in one update. */
  function changeBankSelection(problems: StudioProblem[]) {
    const sameActualRows =
      problems.length === selected.length &&
      problems.every((item, index) => item.id === selected[index].id);
    if (!sameActualRows && introducesQuestionConflict(selected, problems)) {
      setNotice(
        "같은 문항의 형식 충돌을 먼저 해소해 주세요. 현재 선택은 유지했습니다.",
        true,
      );
      return;
    }
    setWorkflow({ source: "bank", step: "review" });
    const next = [
      ...new Map(
        problems
          .filter(
            (problem) =>
              problem.eligible !== false ||
              selected.some((item) => item.id === problem.id),
          )
          .map((problem) => [problem.id, problem]),
      ).values(),
    ];
    const nextIds = new Set(next.map((problem) => problem.id));
    updateRemovals((items) => {
      let changed = items;
      selected.forEach((problem, index) => {
        if (!nextIds.has(problem.id))
          changed = rememberRemoval(changed, problem, index, selected);
      });
      return forgetRemovals(changed, [...nextIds]);
    });
    setSelected(next);
    setUndo(null);
  }
  /** 작업실의 담기·반영 — 같은 id 는 제자리에서 갈고 새것은 뒤에(`addToCart`). */
  const add = (problems: StudioProblem[]) => {
    setWorkflow({
      source: "extraction",
      step: "review",
      sourceDocumentId: extraction.id,
    });
    setSelected((current) => addToCart(current, problems));
    updateRemovals((items) =>
      forgetRemovals(
        items,
        problems.map((problem) => problem.id),
      ),
    );
  };
  const changeStudioPageOrder = useCallback(
    (
      order: readonly StudioOrderedPage[],
      pageCrops: readonly StudioCartPageIdentity[],
    ) => {
      const current = getCurrentDraft();
      const next = reconcileStudioPageCart(
        current.problems,
        current.removed,
        order,
        pageCrops,
      );
      if (next.picked !== current.problems) setSelected(next.picked);
      if (next.removed !== current.removed) updateRemovals(next.removed);
    },
    [getCurrentDraft, setSelected, updateRemovals],
  );
  /** 작업실 «담은 문항» 목록의 «모두 빼기» — 시험지 전체를 뺀다. 알림 줄의 «되돌리기»로 한꺼번에 돌린다. */
  function removeAll() {
    if (!selected.length) return;
    const previous = selected;
    updateRemovals((items) => removeAllFromCart(previous, items).removed);
    setSelected([]);
    setUndo({ kind: "clear", previous, draftId: draft.id });
    setNotice(`시험지에서 ${previous.length}문항을 모두 뺐습니다.`);
  }
  /** 작업실 «담은 문항» 목록의 ×. 시험지에 있을 때만 뺀다 — 없는 것을 `toggle` 하면 담긴다. */
  function remove(problem: StudioProblem) {
    if (selected.some((item) => item.id === problem.id)) toggle(problem);
  }
  /**
   * 작업실 «담은 문항» 목록의 «다시 담기» — 뺀 자리로 되돌린다. 편집창 확대 중에는 위 알림 줄의
   * «되돌리기»가 inert 에 덮여 안 닿아, 되돌리기를 작업실 안에 둔 것이다(트랙 41 공통 ③).
   */
  function restoreRemoved(problem: StudioProblem) {
    if (problem.eligible === false) return;
    if (
      selected.some(
        (item) => questionIdentity(item) === questionIdentity(problem),
      )
    ) {
      setNotice("같은 문항이 이미 담겨 있습니다.", true);
      return;
    }
    const index =
      removed.find((item) => item.problem.id === problem.id)?.index ??
      selected.length;
    setSelected((current) => restoreToCart(current, problem, index, removed));
    updateRemovals((items) => forgetRemovals(items, [problem.id]));
    if (undo?.kind === "remove" && undo.problem.id === problem.id)
      setUndo(null);
    setNotice("문제를 다시 담았습니다.");
  }
  /**
   * 「순서 초기화」가 세운 차례를 통째로 적용한다. 지우는 것이 아니라 **되돌릴 수 있는**
   * 바꾸기라 확인 창은 두지 않고, 대신 알림 줄의 「되돌리기」를 한 칸 채운다.
   */
  function reorder(next: StudioProblem[]) {
    if (
      next.length === selected.length &&
      next.every((problem, index) => problem === selected[index])
    )
      return;
    setUndo({ kind: "order", previous: selected, draftId: draft.id });
    setSelected(next);
    setNotice("문제를 원본 차례로 되돌렸습니다.");
  }
  /** ↑ ↓ 는 ±1, 끌어 놓기는 놓은 자리까지 — 사이 문항은 한 칸씩 밀린다(`moveWorksheetItem`). */
  function move(index: number, direction: number) {
    setSelected((current) => moveWorksheetItem(current, index, direction));
  }
  const { requestSave: save, dialog: saveDialog } = useLibrarySaveConfirmation(
    branchId,
    "draft",
    persistWorksheet,
    visibility,
  );
  /*
   * 오늘 영어 «문제 추출»의 계정 저장(2026-12-08 원장님 승인 «영어 작업도 계정에») — 수학 «… 에 저장» · 내 시험지
   * 열기 · 지우기와 같은 길을 영어 자료 종류로 한 벌 더 건다. 영어 자료는 수학 목록 · 수학 ④ 에 들어가지 않는다.
   */
  const { requestSave: saveEnglishSheet, dialog: englishSaveDialog } =
    useLibrarySaveConfirmation(
      branchId,
      "englishDraft",
      async (sharing?: DocumentSharing) => {
        const saved = await englishCart.saveNow(sharing);
        if (saved) setNotice("내 계정에 작업을 저장했습니다.");
        return saved;
      },
      englishCart.visibility,
      englishCart.documentId,
    );
  const { setSource: setEnglishSource } = englishCart;
  const changeEnglishExtraction = useCallback(
    (id?: string) => {
      if (!storageScope) return;
      setEnglishExtraction((current) =>
        current.id === id ? current : { ...current, id },
      );
      // ④ 시험지가 어느 영어 작업에서 담았는지 — 수학 시험지의 `workflow.sourceDocumentId` 와 같다
      setEnglishSource(id);
      const url = new URL(window.location.href);
      if (id) url.searchParams.set("englishExtraction", id);
      else url.searchParams.delete("englishExtraction");
      window.history.replaceState(null, "", url);
    },
    [storageScope, setEnglishSource],
  );
  /** 영어 «내 시험지»의 «추출한 자료» — 수학 `onOpenExtraction` 과 같다(편집은 «2 문항 검토», 이어서 작업은 기록된 단계). */
  function openEnglishExtraction(id: string, options?: LibraryOpenOptions) {
    if (!storageScope || !can("english-studio")) return;
    setEnglishExtraction((current) => ({ id, version: current.version + 1 }));
    setEnglishStepRequest(
      options?.mode === "resume"
        ? undefined
        : { id: (englishStepRequest?.id ?? 0) + 1, step: "review" },
    );
    const url = new URL(window.location.href);
    url.searchParams.set("englishExtraction", id);
    window.history.replaceState(null, "", url);
    navigate("english-studio");
  }
  /** 영어 «내 시험지»의 «시험지» — 영어 ④ 로 연다(수학 시험지 열기와 같다). 못 열면 그 줄이 까닭을 알린다. */
  async function openEnglishDraft(id: string) {
    if (!storageScope || !can("english-studio")) return;
    await englishCart.open(id);
    if (!navigate("english-studio")) return;
    setEnglishStage("export");
    setNotice("저장한 시험지를 불러왔습니다.");
  }
  /** 영어 «시험지 만들기»에서 만든 시험지 — 그 화면으로 연다. */
  function openEnglishBankSheet(id: string, options?: LibraryOpenOptions) {
    if (!navigate("english-questions")) return;
    setOpenEnglishSheet({
      id,
      version: requestStamp(),
      step:
        options?.mode === "resume"
          ? (options.workflow?.step as WorkspaceWorkflowStep | undefined)
          : "output",
    });
  }
  /** 내 시험지에서 지운 뒤 — 이 브라우저의 복구 사본을 치우고, 지금 연 것이면 새 작업 · 빈 시험지로 돌아간다. */
  async function forgetEnglishDocument(item: { id: string; kind: string }) {
    if (!storageScope) return;
    if (item.kind === "englishDraft") {
      englishCart.forget(item.id);
      // 시험지 만들기에서 연 시험지일 수도 있다 — 그 화면도 같은 id 면 빈 새 시험지로 돌아간다
      setForgottenEnglishSheet((current) => ({
        id: item.id,
        version: (current?.version ?? 0) + 1,
      }));
      return;
    }
    if (item.kind !== "englishExtraction") return;
    await forgetPrivateExtraction(
      studioRecoveryScope(storageScope, "englishExtraction"),
      item.id,
    );
    const url = new URL(window.location.href);
    if (
      url.searchParams.get("englishExtraction") === item.id ||
      englishExtraction.id === item.id
    ) {
      url.searchParams.delete("englishExtraction");
      window.history.replaceState(null, "", url);
      setEnglishExtraction((current) => ({ version: current.version + 1 }));
    }
  }
  /*
   * 영어 «내 시험지»(2026-12-09 원장님 «수학/영어 통일» · «모든 담은 시험지들을 각 과목의 내 시험지에서») — 수학과 같은
   * 부품 하나에 계정 자료(문제 추출의 작업 · ④ 시험지) · AI 제작 세트(영어 패널이 넘긴다) · 듣기 세트를 같이 싣는다.
   * [새 시험지]는 영어 «시험지 만들기»로. 작업 파일 불러오기는 영어에 그 형식이 없어 넘기지 않는다.
   */
  const libraryScope = JSON.stringify([storageScope, branchId]);
  const listeningLibrary = useListeningLibrarySource({
    scope: libraryScope,
    active: view === "english-library" && can("english-listening"),
    onOpen: (id) => {
      if (navigate("english-listening"))
        setOpenListening({ id, version: Date.now() });
    },
  });
  /*
   * 수학 «내 시험지»의 «오늘의 테스트»(원장님 2026-12-09 «함께 보이게») — 자동 출제 · 오늘의 테스트 생성 · 장바구니 ·
   * 예측 문제지가 세운 시험을 같은 목록에 싣는다. 누르면 지금 쓰는 테스트 화면(`/tests/{id}`)을 연다. 시험 화면의 관문
   * (`/tests` · `/api/tests` — 출력 메뉴)과 같은 조건일 때만 읽는다.
   */
  const testLibrary = useTestLibrarySource({
    scope: libraryScope,
    active: view === "library" && canOutputFrom(allowedMenus),
    onOpen: (id) => router.push(`/tests/${id}`),
  });
  /** 시험지 만들기에 연 시험지가 있어도 빈 새 시험지로(연 것은 계정에 저장돼 있다). 학년을 고르면 그 학년의 범위가 열린다. */
  function startEnglishSheet(grade?: string) {
    if (navigate("english-questions"))
      setNewEnglishSheet({ grade, version: requestStamp() });
  }
  const renderEnglishLibrary = (
    sets: LibraryExtraSource,
    headerActions?: React.ReactNode,
  ) => (
    <PrivateLibrary
      product="english"
      headerActions={headerActions}
      storageScope={storageScope}
      branchId={branchId}
      canExport={can("english-studio")}
      canStudio={can("english-studio")}
      onOpenDraft={openEnglishDraft}
      onOpenExtraction={openEnglishExtraction}
      onOpenEnglishSheet={
        can("english-library") ? openEnglishBankSheet : undefined
      }
      onDeleted={forgetEnglishDocument}
      onNew={can("english-library") ? () => startEnglishSheet() : undefined}
      extras={listeningLibrary ? [sets, listeningLibrary] : [sets]}
    />
  );
  async function persistWorksheet(sharing?: DocumentSharing) {
    if (!canUseWorksheetDrafts) return false;
    setDismissedSaveError(null);
    setUndo(null);
    const isBankWorksheet =
      view === "bank" || draft.workflow?.source === "bank";
    if (
      isBankWorksheet &&
      !bankEntry.preserveStoredOutput &&
      bankIntentIssue?.draftId === draft.id &&
      bankIntentIssue.issue
    ) {
      setNotice(
        `${bankIntentIssue.issue}. 범위 설정에서 조건을 수정하거나 다시 구성해 주세요.`,
        true,
      );
      return false;
    }
    if (
      !bankEntry.preserveStoredOutput &&
      (isBankWorksheet
        ? selected.length > 0
        : selected.some((item) => item.questionId))
    ) {
      try {
        const { createMathExamBuilderSource } =
          await import("@/components/exam-builder/mathSource");
        await createMathExamBuilderSource({
          engineOnly: isBankWorksheet,
        }).prepareOutput?.(selected, new AbortController().signal);
      } catch (cause) {
        setNotice(
          cause instanceof Error
            ? cause.message
            : "저장할 실제 문항을 확인하지 못했습니다. 현재 작업은 유지했습니다.",
          true,
        );
        return false;
      }
    }
    const saved = await saveNow(sharing);
    if (saved)
      setNotice(
        storageScope
          ? "내 계정에 작업을 저장했습니다."
          : "이 브라우저에 작업을 저장했습니다.",
      );
    return saved;
  }
  const saveFromKeyboard = useEffectEvent(() => persistWorksheet());
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key === "\\") {
        event.preventDefault();
        toggleSidebar();
      }
      if (event.key.toLowerCase() === "k" && hasMenus) {
        event.preventDefault();
        setModal("search");
      }
      if (
        event.key.toLowerCase() === "s" &&
        canCreate &&
        worksheetView &&
        hydrated
      ) {
        event.preventDefault();
        void saveFromKeyboard();
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [toggleSidebar, hasMenus, canCreate, worksheetView, hydrated]);
  async function openSaved(id: string, options?: LibraryOpenOptions) {
    if (!canUseWorksheetDrafts) return;
    await prepareDrafts();
    if (!WORKSHEET_DRAFT_MENUS.some((menu) => permissionsRef.current.has(menu)))
      return;
    if (await openDraft(id)) {
      if (
        !WORKSHEET_DRAFT_MENUS.some((menu) => permissionsRef.current.has(menu))
      )
        return;
      setUndo(null);
      const openedDraft = getCurrentDraft();
      const workflow = openedDraft.workflow;
      const step =
        options?.mode === "resume" ? (workflow?.step ?? "output") : "output";
      if (
        workflow?.source === "extraction" &&
        step !== "output" &&
        can("studio")
      ) {
        setStudioExportRequest(undefined);
        setExtraction((current) => ({
          id: workflow.sourceDocumentId,
          version: current.version + 1,
        }));
        setStudioStepRequest((current) => ({
          id: (current?.id ?? 0) + 1,
          step: step === "review" ? "review" : "upload",
        }));
        navigate("studio");
      } else if (workflow?.source !== "extraction" && can("bank")) {
        setBankEntry((current) => ({
          version: current.version + 1,
          initialStep: step,
          preserveStoredOutput: step === "output",
        }));
        navigate("bank");
      } else navigate("export");
      setNotice("저장한 시험지를 불러왔습니다.");
    }
  }
  function openArithmetic(id: string, options?: LibraryOpenOptions) {
    if (!can("arithmetic")) return;
    if (
      arithmeticDirty &&
      !window.confirm(
        "저장하지 않은 연산 연습지를 닫고 선택한 자료를 여시겠습니까?",
      )
    )
      return;
    setArithmeticDocument((current) => ({
      id,
      version: current.version + 1,
      initialStep: options?.mode === "resume" ? undefined : "output",
    }));
    setArithmeticDirty(false);
    navigate("arithmetic");
  }
  function openExtraction(id: string, options?: LibraryOpenOptions) {
    if (!can("studio")) return;
    setStudioExportRequest(undefined);
    setStudioStepRequest(
      options?.mode === "resume"
        ? undefined
        : { id: requestStamp(), step: "review" },
    );
    setExtraction((current) => ({ id, version: current.version + 1 }));
    const url = new URL(window.location.href);
    url.searchParams.set("extraction", id);
    window.history.replaceState(null, "", url);
    navigate("studio");
  }
  function openConceptBlank(id: string) {
    if (!can("conceptBlank")) return;
    setBlankDocument((current) => ({
      id,
      version: (current?.version ?? 0) + 1,
    }));
    navigate("conceptBlank");
  }
  /** 두 제품의 홈 «이어하기» — 자료 종류마다 «내 시험지»와 같은 메뉴 조건 */
  function canOpenDocument({ kind, workflow }: HomeDocument) {
    switch (kind) {
      case "draft":
        return canOutputFrom(allowedMenus, "library");
      case "extraction":
        return can("studio");
      case "arithmeticSheet":
        return can("arithmetic");
      case "conceptBlank":
        return can("conceptBlank");
      case "englishDraft":
        return can(
          workflow?.source === "bank" ? "english-library" : "english-studio",
        );
      case "englishExtraction":
        return can("english-studio");
      default:
        return false;
    }
  }
  /** «내 시험지»의 «이어서 작업»과 같은 문으로 연다 */
  function openDocument(item: HomeDocument) {
    if (!canOpenDocument(item)) return;
    const { id, kind, workflow } = item;
    const resume = { mode: "resume", workflow } as const;
    if (kind === "draft") void openSaved(id, resume);
    else if (kind === "extraction") openExtraction(id, resume);
    else if (kind === "arithmeticSheet") openArithmetic(id, resume);
    else if (kind === "conceptBlank") openConceptBlank(id);
    else if (kind === "englishExtraction") openEnglishExtraction(id, resume);
    else if (workflow?.source === "bank") openEnglishBankSheet(id, resume);
    else void openEnglishDraft(id);
  }
  function restore() {
    if (!canUseWorksheetDrafts) return;
    if (recent.length) openSaved(recent[0].id);
    else draftFileRef.current?.click();
  }
  async function startNew(next: "bank" | "studio" | "export") {
    if (!canUseWorksheetDrafts || !can(next)) return;
    if (next === "bank") void loadMathBuilder().catch(() => {});
    if (next === "studio") void loadStudioView().catch(() => {});
    await prepareDrafts();
    if (
      next === "export"
        ? !WORKSHEET_DRAFT_MENUS.some((menu) =>
            permissionsRef.current.has(menu),
          )
        : !permissionsRef.current.has(next)
    )
      return;
    if (!(await createDraft())) return;
    setUndo(null);
    if (newTitle.trim()) setTitle(newTitle.trim());
    setNewTitle("");
    if (next === "bank") openBank();
    else navigate(next);
  }
  /** 홈에서 고르거나 끌어 놓은 자료 — 지금 제품의 «문제 추출»로 */
  function receiveFiles(files: File[]) {
    if (!files.length) return;
    if (product === "english") {
      if (navigate("english-studio"))
        setEnglishImportRequest({ id: requestStamp(), files });
      return;
    }
    if (!can("studio")) return;
    setImportRequest({ id: Date.now(), files });
    navigate("studio");
  }
  /**
   * 기출분석 시험지의 [문제 추출로 열기] — 시험지마다 정해진 «추출한 자료»(`exam-{시험지 id}`)를 연다.
   * 전에 만든 것이 있으면 그것을, 없으면 문제 추출이 시험지 원본으로 새로 시작한다(`newDocumentFiles`).
   */
  function openExamPaperInStudio(paperId: string) {
    const id = examPaperExtractionId(paperId);
    if (!examStudioBridge || !id) return;
    if (extraction.id !== id) {
      setStudioExportRequest(undefined);
      // 지난 단계 요청(«자료 가져오기» 등)을 지운다 — 새로 선 작업실은 받은 요청 번호를 몰라, 원본을 다 연 뒤 그 요청으로
      // 단계를 «가져오기»로 되돌렸다(원장님 2026-12-13 «문제 추출로 열기 — 열었다고 하는데 아무것도 없음»).
      setStudioStepRequest(undefined);
      setExtraction((current) => ({ id, version: current.version + 1 }));
    }
    navigate("studio");
  }
  /**
   * 오늘 영어 «기출분석» ↔ 영어 «문제 추출»(계획 문서 §4 6단계 · 2026-12-08) — 수학 다리와 같은 규칙:
   * 🔴 두 메뉴(«문제 추출» · «기출분석»)가 다 켜졌고 두 영어 화면을 다 쓸 수 있을 때만. 길은 영어 화면끼리 잇는다.
   */
  const englishExamStudioBridge =
    examStudioBridge && can("english-studio") && can("english-exam-analysis");
  /** 영어 기출분석 시험지의 [문제 추출로 열기] — 영어 작업 `exam-{시험지 id}` 를 연다(없으면 원본으로 새로) */
  function openEnglishExamPaperInStudio(paperId: string) {
    const id = examPaperExtractionId(paperId);
    if (!englishExamStudioBridge || !id) return;
    if (englishExtraction.id !== id) {
      // 수학 다리와 같다 — 지난 단계 요청이 새 작업실의 단계를 되돌리지 않게
      setEnglishStepRequest(undefined);
      setEnglishExtraction((current) => ({ id, version: current.version + 1 }));
    }
    const url = new URL(window.location.href);
    url.searchParams.set("englishExtraction", id);
    window.history.replaceState(null, "", url);
    navigate("english-studio");
  }
  const englishExamPaperOfExtraction =
    englishExamStudioBridge && englishExtraction.id
      ? examPaperIdOfExtraction(englishExtraction.id)
      : null;
  const englishExamPaperFiles = englishExamPaperOfExtraction
    ? () =>
        import("@/components/exam-analysis/studioBridgeClient").then((module) =>
          module.loadExamPaperStudioFiles(
            englishExamPaperOfExtraction,
            undefined,
            // 영어 시험지 원본은 영어 주소에서만(`/api/exam-analysis/english/[id]/files`)
            "/api/exam-analysis/english",
          ),
        )
    : undefined;
  /** 지금 연 자료가 기출분석 시험지의 것이면 — 아직 없을 때 그 원본으로 새로 시작한다(주소로 다시 열어도) */
  const examPaperOfExtraction =
    examStudioBridge && extraction.id
      ? examPaperIdOfExtraction(extraction.id)
      : null;
  const examPaperFiles = examPaperOfExtraction
    ? () =>
        import("@/components/exam-analysis/studioBridgeClient").then((module) =>
          module.loadExamPaperStudioFiles(examPaperOfExtraction),
        )
    : undefined;
  async function receiveDraft(file: File | undefined) {
    if (!canUseWorksheetDrafts || !file) return;
    try {
      if (file.size > 20 * 1024 * 1024)
        return setNotice("20 MB 이하의 작업 파일을 선택해 주세요.", true);
      const value = JSON.parse(await file.text());
      if (
        !WORKSHEET_DRAFT_MENUS.some((menu) => permissionsRef.current.has(menu))
      )
        return;
      await prepareDrafts();
      if (
        !WORKSHEET_DRAFT_MENUS.some((menu) => permissionsRef.current.has(menu))
      )
        return;
      if (await importDraft(value)) {
        if (
          !WORKSHEET_DRAFT_MENUS.some((menu) =>
            permissionsRef.current.has(menu),
          )
        )
          return;
        setUndo(null);
        navigate("export");
        setNotice("작업 파일을 불러왔습니다.");
      }
    } catch {
      setNotice(
        "작업 파일을 읽지 못했습니다. 오늘 수학에서 내보낸 JSON 파일인지 확인해 주세요.",
        true,
      );
    }
  }
  function download() {
    if (!canOutput) return;
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              version: 1,
              title,
              problems: selected,
              columns,
              answers,
              printOptions,
              printMeta,
              ...(draft.tag ? { tag: draft.tag } : {}),
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[<>:"/\\|?*]/g, "_") || "학습지"}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("원문과 편집 내용을 작업 파일로 내보냈습니다.");
  }
  const filteredDrafts = recent.filter((item) =>
    item.title.toLocaleLowerCase().includes(libraryQuery.toLocaleLowerCase()),
  );
  const editorProps: ComponentProps<typeof WorksheetEditorComponent> = {
    draftActions: canUseWorksheetDrafts,
    sheetTag: draft.tag ?? null,
    selected,
    title,
    columns,
    answers,
    printOptions,
    printMeta,
    setPrintOptions,
    setPrintMeta,
    savedAt,
    setTitle,
    setColumns,
    setAnswers,
    save,
    libraryLabel,
    restore,
    toggle,
    move,
    reorder,
    navigate,
    allowedMenus,
    cloudSaveStatus:
      storageScope && canUseWorksheetDrafts
        ? accountSaveStatusText(saveStatus, Boolean(savedAt))
        : undefined,
    onImportFiles: can("studio") ? () => fileRef.current?.click() : undefined,
    onEditSource: can("studio")
      ? (problem) => {
          if (!can("studio") || !problem.studioCrop) return;
          const crop = problem.studioCrop;
          setStudioRestoreRequest((current) => ({
            id: (current?.id ?? 0) + 1,
            crops: [crop],
            key: mathStudioKey,
          }));
          navigate("studio");
        }
      : undefined,
    cropCount: studioCropCount,
    onGoToStep: can("studio")
      ? (step) => {
          if (!can("studio")) return;
          setStudioStepRequest((request) => ({
            id: (request?.id ?? 0) + 1,
            step,
          }));
          navigate("studio");
        }
      : undefined,
  };
  const workspace = (
    <div
      className={s.workspace}
      data-sidebar-collapsed={sidebarCollapsed}
      data-authenticated={Boolean(currentUser)}
      data-menu-count={availableNav.length}
      // 지금 제품의 표지. 셸의 배치는 이것을 보지 않는다 — 옆 메뉴 · 접힌 머리 · 상단바는 두 제품이 한 벌이다
      data-product={product}
    >
      {saveDialog}
      {englishSaveDialog}
      <a
        className={s.skipLink}
        href="#workspace-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("workspace-content")?.focus();
        }}
      >
        본문으로 건너뛰기
      </a>
      {(can("studio") || can("english-studio")) && (
        <input
          ref={fileRef}
          hidden
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp,image/gif,image/bmp"
          multiple
          aria-label="홈에서 PDF 또는 이미지 가져오기"
          onChange={(event) => {
            receiveFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      )}
      {canUseWorksheetDrafts && (
        <input
          ref={draftFileRef}
          hidden
          type="file"
          accept="application/json,.json"
          aria-label="시험지 작업 파일 가져오기"
          onChange={(event) => {
            void receiveDraft(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      )}
      <aside className={s.sidebar}>
        <div className={s.productMenu} ref={pickerRef}>
          <div className={s.sideHeader}>
            {products.length > 1 ? (
              // 브랜드 자리가 곧 고르기 단추(D-148 · 시안 C) — 이름 옆 ▾, 누르면 바로 아래 제품 목록.
              <button
                ref={brandRef}
                className={s.brand}
                aria-haspopup="listbox"
                aria-expanded={pickerOpen}
                aria-controls={
                  pickerOpen ? "workspace-product-list" : undefined
                }
                aria-label={`제품 고르기 — ${productLabel}`}
                onClick={() => setPickerOpen((open) => !open)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    pickerFocusPending.current = true;
                    setPickerOpen(true);
                  } else if (event.key === "Escape" && pickerOpen) {
                    event.preventDefault();
                    setPickerOpen(false);
                  }
                }}
              >
                <span className={s.brandMark}>
                  <TodayMathMark size={36} inverse />
                  <span
                    className={s.productBadge}
                    data-testid="product-badge"
                    aria-hidden="true"
                  >
                    {PRODUCT_BADGE[product]}
                  </span>
                </span>
                <span className={s.brandName}>
                  {productLabel}
                  <span className={s.brandChevron}>
                    <Icon name="down" size={16} />
                  </span>
                </span>
              </button>
            ) : (
              <button
                className={s.brand}
                onClick={() => defaultView && navigate(defaultView)}
                aria-label={
                  defaultView === "home"
                    ? "오늘 수학 홈"
                    : `${productLabel} 작업실`
                }
                disabled={!hasMenus}
              >
                <span className={s.brandMark}>
                  <TodayMathMark size={36} inverse />
                  <span
                    className={s.productBadge}
                    data-testid="product-badge"
                    aria-hidden="true"
                  >
                    {PRODUCT_BADGE[product]}
                  </span>
                </span>
                <span>{productLabel}</span>
              </button>
            )}
            <button
              className={s.sidebarToggle}
              onClick={toggleSidebar}
              aria-label={
                sidebarCollapsed ? "왼쪽 메뉴 펼치기" : "왼쪽 메뉴 접기"
              }
              title={
                sidebarCollapsed
                  ? "메뉴 펼치기 (Ctrl+\\)"
                  : "메뉴 접기 (Ctrl+\\)"
              }
              aria-expanded={!sidebarCollapsed}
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
                <path
                  d={
                    sidebarCollapsed
                      ? "m5 6 6 6-6 6m7-12 6 6-6 6"
                      : "m19 6-6 6 6 6m-7-12-6 6 6 6"
                  }
                />
              </svg>
            </button>
          </div>
          {pickerOpen && (
            <div
              id="workspace-product-list"
              role="listbox"
              aria-label="제품"
              className={s.productPicker}
              onKeyDown={onPickerKey}
              onBlur={(event) => {
                // Tab 으로 초점이 목록 밖 요소로 나가면 닫는다 — 목록·브랜드 안에서 옮기는 것은 그대로
                const next = event.relatedTarget as Node | null;
                if (next && !pickerRef.current?.contains(next))
                  setPickerOpen(false);
              }}
            >
              {products.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={item.id === product}
                  className={item.id === product ? s.productCurrent : undefined}
                  onClick={() => chooseProduct(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {/* 옆 메뉴는 두 제품이 같은 짜임 — 브랜드 바로 아래가 메뉴다.
            영어의 «새 시험 등록» 단추는 걷었다(원장님 2026-12-07 «오늘 영어 좌측메뉴도 구조를 오늘 수학과 동일하게»).
            시험 등록은 «학교별 내신 대비» 머리의 단추로 연다 — 등록 권한(english-school)이 곧 그 화면의 권한이라 길이 끊기지 않는다.
            수학의 «새 시험지 만들기» 단추도 걷었다(원장님 2026-10-17) — 새 시험지는 홈 · «내 시험지»의 «새 시험지»로 만든다.
            🔴 수학은 둘 다 없는 계정(출력 · 자료 제작 메뉴만)에 새 시험지를 여는 길이 이것뿐이라 그때만 남긴다. */}
        {product === "math" && canCreate && !can("library") && !can("home") && (
          <button
            className={s.newButton}
            aria-label="새 시험지 만들기"
            title={sidebarCollapsed ? "새 시험지 만들기" : undefined}
            onClick={() => setModal("new")}
          >
            <Icon name="plus" />
            <span>새 시험지 만들기</span>
          </button>
        )}
        <WorkspaceNavigation
          items={availableNav}
          view={navView}
          ownStart={ownStart}
          collapsed={sidebarCollapsed}
          outputCount={selected.length}
          onNavigate={(id) => {
            if (id === "examAnalysis" && view === "examAnalysis")
              setExamAnalysisHome((n) => n + 1);
            if (
              id === "english-exam-analysis" &&
              view === "english-exam-analysis"
            )
              setEnglishExamAnalysisHome((n) => n + 1);
            navigate(id);
          }}
          onPrepare={(id) => {
            if (id === "bank" || id === "studio") {
              void (id === "bank" ? loadMathBuilder() : loadStudioView()).catch(
                () => {},
              );
              void prepareDrafts();
            }
          }}
        />
        {/* 담은 문항이 없으면 숨긴다 — 새로고침은 빈 시험지로 시작하는데 «0문항» 카드가 방금 만든 시험지가
            사라진 것처럼 보였다(원장님 2026-10-20). 지난 시험지는 «내 시험지»에서 연다 */}
        {worksheetView &&
          hydrated &&
          canUseWorksheetDrafts &&
          (selected.length > 0 || view === "studio") && (
            <div className={s.sideDraft}>
              <div>
                <span className={s.sideDraftIcon}>
                  <Icon name="paper" size={18} />
                </span>
                <span>현재 시험지</span>
                <b>{selected.length}문항</b>
              </div>
              <strong>{title || "제목 없는 시험지"}</strong>
              <button onClick={() => navigate("export")}>
                편집 이어가기
                <Icon name="arrow" size={17} />
              </button>
            </div>
          )}
        {(hasMenus || currentUser) && (
          <div className={s.sidebarFooter}>
            {hasMenus && (
              <button onClick={() => setModal("help")}>
                <Icon name="help" size={19} />
                작업실 사용 안내
                <Icon name="chevron" size={15} />
              </button>
            )}
            {currentUser && (
              <div className={s.profileMenu}>
                <button
                  type="button"
                  className={s.accountButton}
                  aria-label="내정보 메뉴"
                  aria-expanded={profileOpen}
                  title={sidebarCollapsed ? "내정보 메뉴" : undefined}
                  onClick={() => setProfileOpen((open) => !open)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setProfileOpen(false);
                  }}
                >
                  <span aria-hidden="true">
                    {currentUser.name?.trim().charAt(0) || "내"}
                  </span>
                  <span>
                    <strong>내정보</strong>
                    <small>프로필 · 비밀번호 설정</small>
                  </span>
                  <Icon name="chevron" size={16} />
                </button>
                {profileOpen && (
                  <div className={s.profilePanel}>
                    <p className={s.profileHeading}>내 계정</p>
                    {/* 상단 줄을 걷으며 옮겨 온 계정 표시와 관리 링크(원장님 2026-10-17) — 조건은 `WorkspaceAccount` 와 같다. */}
                    <p className={s.profileIdentity}>
                      <strong>{currentUser.name || "선생님"}</strong>
                      <span title={currentUser.email}>{currentUser.email}</span>
                    </p>
                    {currentUser.isSuperAdmin === true && (
                      <Link href="/admin">
                        관리
                        <RouteLinkStatus />
                      </Link>
                    )}
                    {currentUser.isAdmin === true &&
                      !currentUser.isSuperAdmin && (
                        <Link href="/branch">
                          지점관리
                          <RouteLinkStatus />
                        </Link>
                      )}
                    {!currentUser.isAdmin && currentUser.canManageClasses && (
                      <Link href="/classes/manage">
                        반 관리
                        <RouteLinkStatus />
                      </Link>
                    )}
                    <Link href="/account">
                      내정보 설정
                      <RouteLinkStatus />
                    </Link>
                    <form action={signOutAction}>
                      <SidebarSignOutButton />
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </aside>
      <div className={s.main}>
        {/* 상단 줄(경로 · 빠른 찾기 · 계정 · 화면 최대화)은 걷었다(원장님 2026-10-17) — 계정은 옆 메뉴 아래에 있고, 빠른 찾기는 Ctrl/⌘ K 로 연다. */}
        <div className={s.notifications}>
          {hasMenus &&
            notice &&
            (worksheetView || modal || product === "english") && (
              <div
                className={s.notice}
                data-error={noticeError}
                role={noticeError ? "alert" : "status"}
              >
                <Icon name={noticeError ? "warning" : "check"} size={18} />
                <span>{notice}</span>
                {undo && undo.draftId === draft.id && (
                  <button className={s.undoButton} onClick={undoLast}>
                    <Icon name="undo" size={16} />
                    되돌리기
                  </button>
                )}
                <button
                  className={s.dismiss}
                  onClick={() => {
                    setNotice("");
                    setUndo(null);
                  }}
                  aria-label="알림 닫기"
                >
                  <Icon name="close" size={17} />
                </button>
              </div>
            )}
        </div>
        <div id="workspace-content" className={s.content} tabIndex={-1}>
          {examReportTestId ? (
            canOutput ? (
              <ExamReportWorkspace
                key={examReportTestId}
                testId={examReportTestId}
              />
            ) : (
              <main className={s.noMenus}>
                <h1>성적표를 열 권한이 없습니다.</h1>
              </main>
            )
          ) : (
            <>
              {worksheetView && canCreate && saveError && (
                <div className={s.draftFeedback}>
                  {dismissedSaveError === saveErrorKey ? (
                    <button
                      type="button"
                      className={s.saveErrorTrigger}
                      onClick={() => setDismissedSaveError(null)}
                      aria-label="저장 오류 자세히 보기"
                    >
                      <Icon name="warning" size={16} />
                      시험지 저장 확인 필요
                    </button>
                  ) : (
                    <div
                      className={
                        storageScope ? cloudStyles.cloudError : s.saveError
                      }
                      role="alert"
                    >
                      <Icon name="warning" size={19} />
                      <p>{saveError}</p>
                      {canOutput && (
                        <button onClick={download}>작업 파일 내려받기</button>
                      )}
                      <button onClick={save}>다시 저장</button>
                      <button
                        type="button"
                        className={s.saveErrorDismiss}
                        aria-label="저장 오류 알림 닫기"
                        title="알림 닫기"
                        onClick={() => setDismissedSaveError(saveErrorKey)}
                      >
                        <Icon name="close" size={18} />
                      </button>
                    </div>
                  )}
                </div>
              )}
              {!hasMenus && (
                <main className={s.noMenus}>
                  <h1>사용할 수 있는 메뉴가 없습니다</h1>
                  <p>
                    관리자에게 메뉴 이용 권한을 요청해 주세요. 권한이 변경되면
                    이 화면에 자동으로 반영됩니다.
                  </p>
                </main>
              )}
              {view === "home" && (
                <WorkroomHome
                  data={initialData}
                  deferBankMetadata={deferBankMetadata}
                  navigationReady={navigationReady}
                  draft={draft}
                  recent={recent}
                  hydrated={hydrated}
                  cloudStorage={Boolean(storageScope)}
                  allowedMenus={allowedMenus}
                  libraryLabel={libraryLabel}
                  onNew={() => setModal("new")}
                  onBank={openBank}
                  onImport={() => fileRef.current?.click()}
                  onFiles={receiveFiles}
                  onOpen={openSaved}
                  onOpenDocument={openDocument}
                  canOpenDocument={canOpenDocument}
                  onNavigate={navigate}
                />
              )}
              {view === "english" && (
                <EnglishToday
                  ready={navigationReady}
                  libraryLabel={libraryLabel}
                  onNew={
                    can("english-questions")
                      ? () => startEnglishSheet()
                      : undefined
                  }
                  onGrade={
                    can("english-questions") ? startEnglishSheet : undefined
                  }
                  onOpenReading={
                    readingTask && can("english-library")
                      ? (open?: TaskOpen) => {
                          if (navigate("english-library"))
                            setOpenReadingTask({
                              open,
                              version: requestStamp(),
                            });
                        }
                      : undefined
                  }
                  onOpenListening={
                    listeningPractice && can("english-listening")
                      ? (open?: TaskOpen) => {
                          if (navigate("english-listening"))
                            setOpenListeningTask({
                              open,
                              version: requestStamp(),
                            });
                        }
                      : undefined
                  }
                  onOpenExam={(id) => {
                    if (navigate("english-prep"))
                      setOpenEnglishExam({ id, version: requestStamp() });
                  }}
                  onOpenLibrary={
                    can("english-library")
                      ? () => navigate("english-library")
                      : undefined
                  }
                  onImport={
                    can("english-studio")
                      ? () => fileRef.current?.click()
                      : undefined
                  }
                  onFiles={receiveFiles}
                  // 영어 자료의 목록은 «내 시험지» 메뉴가 있어야 읽힌다(관문 `accountRouteAccess.ts`)
                  documents={Boolean(storageScope) && can("english-library")}
                  canOpenDocument={canOpenDocument}
                  onOpenDocument={openDocument}
                />
              )}
              {navigationReady &&
                worksheetView &&
                view !== "library" &&
                !hydrated && (
                  <WorkProgress
                    className={s.loading}
                    label="시험지 작업을 불러오는 중입니다…"
                  />
                )}
              {canPractice &&
                (opened.has(EXAM_PRACTICE_VIEW) ||
                  view === EXAM_PRACTICE_VIEW) && (
                  <main
                    hidden={view !== EXAM_PRACTICE_VIEW}
                    className={s.viewContent}
                  >
                    <ExamPracticeWorkspace
                      allowedMenus={allowedMenus}
                      initialScope={examPracticeScope}
                    />
                  </main>
                )}
              {hydrated &&
                can("bank") &&
                (opened.has("bank") || view === "bank") && (
                  <main hidden={view !== "bank"} className={s.viewContent}>
                    <MathExamBuilder
                      key={`${draft.id}:${bankEntry.version}`}
                      initialData={initialData}
                      initialGroup={bankEntry.grade}
                      initialStep={bankEntry.initialStep}
                      preserveStoredOutput={bankEntry.preserveStoredOutput}
                      onBeginEdit={async () => {
                        const stored = getCurrentDraft();
                        const copied = await importDraft({
                          ...stored,
                          version: 1,
                          title: `${stored.title.slice(0, 75)} 사본`,
                        });
                        if (!copied) return false;
                        setBankEntry((current) => ({
                          ...current,
                          preserveStoredOutput: false,
                          initialStep: "review",
                        }));
                        setNotice(
                          "저장본을 유지하고 편집할 사본을 만들었습니다.",
                        );
                        return true;
                      }}
                      onStepChange={(step) => {
                        if (view === "bank")
                          setWorkflow({ source: "bank", step });
                      }}
                      onIntentIssueChange={receiveBankIntentIssue}
                      editor={editorProps}
                      onQuestionsChange={changeBankSelection}
                      canOutput={canOutputFrom(allowedMenus, "bank")}
                      sheetTag={{
                        value: draft.tag ?? null,
                        onChange: setSheetTag,
                      }}
                      printPresets={
                        canPrintPresets
                          ? {
                              client: printPresetClient,
                              onDefaultChange: seedFromDefault,
                            }
                          : undefined
                      }
                    />
                  </main>
                )}
              {navigationReady &&
                can("arithmetic") &&
                (opened.has("arithmetic") || view === "arithmetic") && (
                  <main
                    hidden={view !== "arithmetic"}
                    className={s.viewContent}
                  >
                    <ArithmeticWorkbench
                      key={`${storageScope ?? "preview"}:${arithmeticDocument.version}`}
                      storageScope={storageScope}
                      initialDocumentId={arithmeticDocument.id}
                      initialStep={arithmeticDocument.initialStep}
                      canOutput={canOutputFrom(allowedMenus, "arithmetic")}
                      academyName={printMeta.academyName || "오늘 수학"}
                      preview={!storageScope}
                      onDirtyChange={setArithmeticDirty}
                      onDocumentChange={(id) =>
                        setArithmeticDocument((current) => ({ ...current, id }))
                      }
                    />
                  </main>
                )}
              {hydrated &&
                can("studio") &&
                (opened.has("studio") || view === "studio") && (
                  <main hidden={view !== "studio"} className={s.studioContent}>
                    <StudioView
                      key={mathStudioKey}
                      active={view === "studio"}
                      picked={selected}
                      onPageOrderChange={changeStudioPageOrder}
                      removed={removed}
                      onAdd={add}
                      onRemove={remove}
                      onRemoveAll={removeAll}
                      onRestore={restoreRemoved}
                      onExport={() => {
                        setWorkflow({
                          source: "extraction",
                          step: "output",
                          sourceDocumentId: extraction.id,
                        });
                        performNavigation("export");
                      }}
                      exportRequest={studioExportRequest}
                      canExport={canOutputFrom(allowedMenus, "studio")}
                      importRequest={importRequest}
                      stepRequest={studioStepRequest}
                      onCropCountChange={setStudioCropCount}
                      restoreRequest={
                        studioRestoreRequest?.key === mathStudioKey
                          ? studioRestoreRequest
                          : undefined
                      }
                      storageScope={storageScope}
                      documentId={extraction.id}
                      newDocumentFiles={examPaperFiles}
                      branchId={branchId}
                      onDocumentChange={(id) => {
                        if (!storageScope) return;
                        setExtraction((current) =>
                          current.id === id ? current : { ...current, id },
                        );
                        const url = new URL(window.location.href);
                        if (id) url.searchParams.set("extraction", id);
                        else url.searchParams.delete("extraction");
                        window.history.replaceState(null, "", url);
                      }}
                    />
                  </main>
                )}
              {can("teaching") &&
                (opened.has("teaching") || view === "teaching") && (
                  <div
                    hidden={view !== "teaching"}
                    className={s.teachingContent}
                  >
                    <TeachingView />
                  </div>
                )}
              {can("concept") &&
                (opened.has("concept") || view === "concept") && (
                  <main hidden={view !== "concept"} className={s.viewContent}>
                    <ConceptView active={view === "concept"} />
                  </main>
                )}
              {can("conceptBlank") &&
                (opened.has("conceptBlank") || view === "conceptBlank") && (
                  <main
                    hidden={view !== "conceptBlank"}
                    className={s.viewContent}
                  >
                    <ConceptBlankView
                      assignedPrint={assignedPrint}
                      active={view === "conceptBlank"}
                      textbookEnabled={can("textbook")}
                      storageScope={storageScope}
                      openDocument={blankDocument}
                      branchId={branchId}
                    />
                  </main>
                )}
              {can("srs") && (opened.has("srs") || view === "srs") && (
                <main hidden={view !== "srs"} className={s.viewContent}>
                  <SrsWorkspaceView
                    fadingGate={fadingGate}
                    branchId={branchId}
                    legacy={
                      <CourseDashboard textbookEnabled={can("textbook")} />
                    }
                  />
                </main>
              )}
              {can("examAnalysis") &&
                (opened.has("examAnalysis") || view === "examAnalysis") && (
                  <main
                    hidden={view !== "examAnalysis"}
                    className={s.viewContent}
                  >
                    <ExamAnalysisView
                      key={examAnalysisHome}
                      onOpenInStudio={
                        examStudioBridge ? openExamPaperInStudio : undefined
                      }
                    />
                  </main>
                )}
              {can("english-exam-analysis") &&
                (opened.has("english-exam-analysis") ||
                  view === "english-exam-analysis") && (
                  <main
                    hidden={view !== "english-exam-analysis"}
                    className={s.viewContent}
                  >
                    <EnglishExamAnalysisView
                      key={englishExamAnalysisHome}
                      onOpenInStudio={
                        englishExamStudioBridge
                          ? openEnglishExamPaperInStudio
                          : undefined
                      }
                    />
                  </main>
                )}
              {can("ontology") &&
                (opened.has("ontology") || view === "ontology") && (
                  <main hidden={view !== "ontology"} className={s.viewContent}>
                    <OntologyWorkspace
                      branchId={branchId ?? undefined}
                      scopeKey={storageScope ?? "anonymous"}
                      canPublish={currentUser?.isSuperAdmin === true}
                    />
                  </main>
                )}
              {can("textbook") &&
                (opened.has("textbook") || view === "textbook") && (
                  <main hidden={view !== "textbook"} className={s.viewContent}>
                    <TextbookView />
                  </main>
                )}
              {/* 오늘의 영어(D-148) — 개념·SRS 블록과 같은 결로 마운트를 유지한다. `worksheetView` 에 넣지 않는다 */}
              {/*
                영어 «문제 추출»(2026-12-07) — 수학 작업실을 그대로 쓰는 영어판을 따로 띄운다. 기출분석 다리는 영어 기출분석으로
                (2026-12-08 — 수학과 같은 규칙 · 두 메뉴가 다 켜질 때만).
                수학 작업실과 상태를 나누지 않는다 — 담은 목록도 영어 것(④ — 2026-12-08), 계정 자료도 영어 종류다.
                수학 시험지 초안(`hydrated`)을 기다리지 않는다 — 영어는 그것을 쓰지 않고, `#english-studio` 로 바로 들어오면
                수학 초안을 읽지 않아(`worksheetView` 밖) 영영 뜨지 않았다(2026-12-08).
              */}
              {navigationReady &&
                can("english-studio") &&
                (opened.has("english-studio") || view === "english-studio") && (
                  <main
                    hidden={
                      view !== "english-studio" || englishStage === "export"
                    }
                    className={s.studioContent}
                  >
                    <StudioView
                      key={englishStudioKey}
                      subject="english"
                      active={
                        view === "english-studio" && englishStage === "studio"
                      }
                      picked={englishCart.picked}
                      removed={englishCart.removed}
                      onAdd={englishCart.add}
                      onRemove={englishCart.remove}
                      onRemoveAll={englishCart.removeAll}
                      onRestore={englishCart.restore}
                      onPageOrderChange={englishCart.pageOrderChange}
                      onExport={() => {
                        setEnglishStage("export");
                        window.scrollTo({ top: 0, behavior: "instant" });
                      }}
                      canExport={can("english-studio")}
                      importRequest={englishImportRequest}
                      stepRequest={englishStepRequest}
                      onCropCountChange={setEnglishCropCount}
                      onCropIdsChange={setEnglishCropIds}
                      restoreRequest={
                        englishRestoreRequest?.key === englishStudioKey
                          ? englishRestoreRequest
                          : undefined
                      }
                      storageScope={storageScope}
                      documentId={englishExtraction.id}
                      newDocumentFiles={englishExamPaperFiles}
                      branchId={branchId}
                      onDocumentChange={changeEnglishExtraction}
                    />
                  </main>
                )}
              {navigationReady &&
                can("english-studio") &&
                view === "english-studio" &&
                englishStage === "export" && (
                  <EnglishExtractOutput
                    picked={englishCart.picked}
                    onReorder={englishCart.reorder}
                    onRemove={englishCart.remove}
                    print={englishCart.print}
                    onTitleChange={englishCart.changeTitle}
                    onOptionsChange={englishCart.changeOptions}
                    onMetaChange={englishCart.changeMeta}
                    cropCount={englishCropCount}
                    onGoToStep={(step) => {
                      setEnglishStage("studio");
                      setEnglishStepRequest((current) => ({
                        id: (current?.id ?? 0) + 1,
                        step,
                      }));
                    }}
                    // «원본 편집» — 수학 ④ 의 `onEditSource` 와 같다. ③ 으로 가는 것 · 그 카드를 고르는 것은 작업실이 정한다
                    onEditSource={(problem) => {
                      const crop = problem.studioCrop;
                      if (!crop) return;
                      setEnglishRestoreRequest((current) => ({
                        id: (current?.id ?? 0) + 1,
                        crops: [crop],
                        key: englishStudioKey,
                      }));
                      setEnglishStage("studio");
                    }}
                    sourceInWork={(problem) =>
                      englishCropIds === null
                        ? null
                        : englishCropIds.includes(problem.id)
                    }
                    {...(storageScope
                      ? {
                          libraryLabel,
                          saveStatus: accountSaveStatusText(
                            englishCart.saveStatus === "idle"
                              ? "saved"
                              : englishCart.saveStatus,
                            englishCart.saveStatus !== "idle",
                          ),
                          onSave: saveEnglishSheet,
                          onRestore: can("english-library")
                            ? () => navigate("english-library")
                            : undefined,
                        }
                      : {})}
                  />
                )}
              {canEnglish &&
                ([...opened].some((item) => isEnglishPanelView(item)) ||
                  (view !== null && isEnglishPanelView(view))) && (
                  <main
                    hidden={view === null || !isEnglishPanelView(view)}
                    className={s.viewContent}
                  >
                    <EnglishStudio
                      active={view !== null && isEnglishPanelView(view)}
                      key={JSON.stringify([
                        branchId,
                        workspaceMenusOf("english").filter((menu) =>
                          enabledMenus.has(menu),
                        ),
                      ])}
                      view={englishView}
                      libraryLabel={libraryLabel}
                      allowedMenus={allowedMenus}
                      onNavigate={navigate}
                      newExamOpen={modal === "english-exam"}
                      onNewExam={openNewExam}
                      onNewExamClose={closeModal}
                      openSetRequest={
                        canOpenEnglishSet && openSet.id
                          ? (openSet as { id: string; version: number })
                          : undefined
                      }
                      onSetOpened={forgetSetLink}
                      bankSeed={
                        can("english-maker") ? bankMakerSeed : undefined
                      }
                      onBankSeedHandled={(requestId) =>
                        setBankMakerSeed((current) =>
                          current?.requestId === requestId
                            ? undefined
                            : current,
                        )
                      }
                      onOpenListening={
                        can("english-listening")
                          ? (id) => {
                              if (navigate("english-listening"))
                                setOpenListening({ id, version: Date.now() });
                            }
                          : undefined
                      }
                      editListeningRequest={editListening}
                      onEditListeningOpened={(version) =>
                        setEditListening((current) =>
                          current?.version === version ? undefined : current,
                        )
                      }
                      onNotice={englishNotice}
                      renderLibrary={renderEnglishLibrary}
                      readingTask={readingTask}
                      openTaskRequest={openReadingTask}
                      openExamRequest={openEnglishExam}
                      storageScope={storageScope}
                      openSheetRequest={openEnglishSheet}
                      forgottenSheet={forgottenEnglishSheet}
                      newSheetRequest={newEnglishSheet}
                      onSheetOpened={(version) =>
                        setOpenEnglishSheet((current) =>
                          current?.version === version ? undefined : current,
                        )
                      }
                    />
                  </main>
                )}
              {can("english-listening") &&
                (opened.has("english-listening") ||
                  view === "english-listening") && (
                  <main
                    hidden={view !== "english-listening"}
                    className={s.viewContent}
                  >
                    <ListeningStudio
                      active={view === "english-listening"}
                      practice={listeningPractice}
                      onEditInMaker={
                        can("english-maker")
                          ? (id) => {
                              if (navigate("english-maker"))
                                setEditListening({ id, version: Date.now() });
                            }
                          : undefined
                      }
                      openSetRequest={openListening}
                      openTaskRequest={openListeningTask}
                      onSetOpened={(version) =>
                        setOpenListening((current) =>
                          current?.version === version ? undefined : current,
                        )
                      }
                    />
                  </main>
                )}
              {can("english-bank") &&
                (opened.has("english-bank") || view === "english-bank") && (
                  <main
                    hidden={view !== "english-bank"}
                    className={s.viewContent}
                  >
                    <EnglishResourceBank
                      active={view === "english-bank"}
                      allowedMenus={allowedMenus}
                      onUsePassage={(seed) => {
                        if (navigate("english-maker")) setBankMakerSeed(seed);
                      }}
                      onOpenListening={(id) => {
                        if (navigate("english-listening"))
                          setOpenListening({ id, version: Date.now() });
                      }}
                      onOpenSet={(id) => {
                        if (navigate("english-library"))
                          setOpenSet((current) => ({
                            id,
                            version: current.version + 1,
                          }));
                      }}
                      onOpenMaker={
                        can("english-maker")
                          ? () => navigate("english-maker")
                          : undefined
                      }
                      onNotice={setNotice}
                    />
                  </main>
                )}
              {view === "export" && hydrated && (
                // 문제 추출 → 시험지도 시험지 만들기와 같은 틀 — 설정 칸 · 미리보기가 창 높이를 채운다
                // (원장님 2026-11-11 «서식 설정 칸이 페이지 공간에 비해 너무 이상하게» · «1920x1080 기준»).
                // 전에는 설정 칸만 높이 680px 상한에 안쪽 스크롤이라, 미리보기보다 한참 위에서 끝났다.
                <WorksheetEditor {...editorProps} builderScrollFrame />
              )}
              {view === "library" && storageScope && (
                <PrivateLibrary
                  storageScope={storageScope}
                  branchId={branchId}
                  canExport={canOutputFrom(allowedMenus, "library")}
                  canStudio={can("studio")}
                  canBank={can("bank")}
                  extras={testLibrary ? [testLibrary] : undefined}
                  canArithmetic={can("arithmetic")}
                  onOpenArithmetic={openArithmetic}
                  onOpenDraft={openSaved}
                  onOpenExtraction={openExtraction}
                  canConceptBlank={can("conceptBlank")}
                  onOpenConceptBlank={openConceptBlank}
                  onImport={
                    canOutputFrom(allowedMenus, "library")
                      ? () => draftFileRef.current?.click()
                      : undefined
                  }
                  onNew={canCreate ? () => setModal("new") : undefined}
                  onDeleted={async (item) => {
                    if (item.kind === "draft") {
                      forgetPrivateDraft(item.id);
                      return;
                    }
                    // 개념 백지는 고르기만 담는다 — 지울 것이 화면에 없다. 열어 둔 것이었으면 개념 백지 탭이 돌아올 때 다시 읽어 «저장됨»을 풀고, 다음 저장은 새 자료로 간다.
                    if (item.kind === "conceptBlank") return;
                    if (item.kind === "arithmeticSheet") {
                      if (arithmeticDocument.id === item.id) {
                        setArithmeticDocument((current) => ({
                          version: current.version + 1,
                        }));
                        setArithmeticDirty(false);
                      }
                      return;
                    }
                    await forgetPrivateExtraction(storageScope, item.id);
                    const url = new URL(window.location.href);
                    if (
                      url.searchParams.get("extraction") === item.id ||
                      extraction.id === item.id
                    ) {
                      url.searchParams.delete("extraction");
                      window.history.replaceState(null, "", url);
                      setExtraction((current) => ({
                        version: current.version + 1,
                      }));
                    }
                  }}
                />
              )}
              {view === "library" && !storageScope && (
                <main className={cloudStyles.library}>
                  <WorkspacePageHeader
                    title="내 시험지"
                    description="저장한 작업을 이어가거나 다른 기기의 작업 파일을 불러오세요."
                  >
                    {canOutputFrom(allowedMenus, "library") && (
                      <button
                        className={s.outlineButton}
                        onClick={() => draftFileRef.current?.click()}
                      >
                        <Icon name="upload" size={18} />
                        작업 파일 불러오기
                      </button>
                    )}
                    {canCreate && (
                      <button
                        className={s.primaryButton}
                        disabled={!hydrated}
                        onClick={() => setModal("new")}
                      >
                        <Icon name="plus" size={18} />새 시험지
                      </button>
                    )}
                  </WorkspacePageHeader>
                  <div className={s.libraryTools}>
                    <strong>
                      저장한 시험지 <span>{recent.length}</span>
                    </strong>
                    <label>
                      <Icon name="search" size={18} />
                      <input
                        value={libraryQuery}
                        onChange={(event) =>
                          setLibraryQuery(event.target.value)
                        }
                        placeholder="시험지 이름으로 찾기"
                        aria-label="저장한 시험지 검색"
                      />
                      {libraryQuery && (
                        <button
                          type="button"
                          aria-label="시험지 검색 지우기"
                          onClick={() => setLibraryQuery("")}
                        >
                          <Icon name="close" size={17} />
                        </button>
                      )}
                    </label>
                  </div>
                  {!hydrated ? (
                    <WorkProgress
                      className={s.loading}
                      label="저장한 시험지를 불러오는 중입니다…"
                    />
                  ) : filteredDrafts.length ? (
                    <div className={cloudStyles.board}>
                      <table
                        className={cloudStyles.table}
                        aria-label="저장한 시험지 목록"
                      >
                        <thead>
                          <tr>
                            <th scope="col" className={cloudStyles.numberCell}>
                              번호
                            </th>
                            <th scope="col" className={cloudStyles.kindCell}>
                              구분
                            </th>
                            <th scope="col" className={cloudStyles.titleCell}>
                              시험지 이름
                            </th>
                            <th scope="col" className={cloudStyles.countCell}>
                              문항 수
                            </th>
                            <th scope="col" className={cloudStyles.updatedCell}>
                              수정일
                            </th>
                            <th scope="col" className={cloudStyles.actionsCell}>
                              관리
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredDrafts.map((item, index) => (
                            <tr key={item.id}>
                              <td className={cloudStyles.numberCell}>
                                {index + 1}
                              </td>
                              <td className={cloudStyles.kindCell}>
                                <span className={cloudStyles.kindBadge}>
                                  {item.id === draft.id
                                    ? "현재 작업"
                                    : "시험지"}
                                </span>
                              </td>
                              <td className={cloudStyles.titleCell}>
                                {canOutputFrom(allowedMenus, "library") ? (
                                  <button
                                    type="button"
                                    className={cloudStyles.titleButton}
                                    aria-label={`${item.title || "제목 없는 시험지"} 편집`}
                                    onClick={() => openSaved(item.id)}
                                  >
                                    {item.title || "제목 없는 시험지"}
                                  </button>
                                ) : (
                                  <span className={cloudStyles.titleText}>
                                    {item.title || "제목 없는 시험지"}
                                  </span>
                                )}
                              </td>
                              <td className={cloudStyles.countCell}>
                                {item.problemCount}
                                <span className={cloudStyles.mobileLabel}>
                                  문항
                                </span>
                              </td>
                              <td className={cloudStyles.updatedCell}>
                                {formatDraftDate(item.updatedAt)}
                              </td>
                              <td className={cloudStyles.actionsCell}>
                                <SavedWorksheetActions
                                  compact
                                  title={item.title || "제목 없는 시험지"}
                                  current={item.id === draft.id}
                                  error={saveError}
                                  onRename={(name) => {
                                    const saved = renameDraft(item.id, name);
                                    if (saved)
                                      setNotice("시험지 이름을 변경했습니다.");
                                    return saved;
                                  }}
                                  onDelete={() => {
                                    const removed = deleteDraft(item.id);
                                    if (removed) {
                                      setUndo(null);
                                      setNotice("시험지를 삭제했습니다.");
                                    }
                                    return removed;
                                  }}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className={s.libraryEmpty}>
                      <span>
                        <Icon name="folder" size={42} />
                      </span>
                      <h2>
                        {libraryQuery
                          ? "검색한 시험지가 없습니다"
                          : "아직 저장한 시험지가 없어요"}
                      </h2>
                      <p>
                        {libraryQuery
                          ? "다른 이름으로 검색해 보세요."
                          : "문제를 담거나 편집하면 작업이 자동으로 저장됩니다."}
                      </p>
                      {(libraryQuery || canCreate) && (
                        <button
                          className={s.primaryButton}
                          onClick={() =>
                            libraryQuery ? setLibraryQuery("") : setModal("new")
                          }
                        >
                          {libraryQuery ? "검색 초기화" : "첫 시험지 만들기"}
                          <Icon name="arrow" size={18} />
                        </button>
                      )}
                    </div>
                  )}
                  <p className={s.libraryNote}>
                    <Icon name="save" size={15} />이 브라우저의 저장 공간을
                    사용합니다. 다른 기기로 옮길 때는 편집 화면에서 ‘작업 파일
                    내보내기’를 사용하세요.
                  </p>
                </main>
              )}
            </>
          )}
        </div>
      </div>
      <dialog
        ref={dialogRef}
        className={s.dialog}
        onCancel={() => setModal(null)}
        aria-labelledby="workspace-dialog-title"
      >
        <div className={s.dialogHeading}>
          <div>
            <span>
              {modal === "search"
                ? "빠른 실행"
                : modal === "new"
                  ? "새로운 수업 자료"
                  : "오늘 수학 작업실"}
            </span>
            <h2 id="workspace-dialog-title">
              {modal === "search"
                ? "무엇을 찾으시나요?"
                : modal === "new"
                  ? "어디서부터 시작할까요?"
                  : "수업 준비, 이렇게 이어가세요"}
            </h2>
          </div>
          <button aria-label="창 닫기" onClick={() => setModal(null)}>
            <Icon name="close" />
          </button>
        </div>
        {modal === "new" && canCreate && (
          <>
            <label className={s.newTitle}>
              시험지 이름 <small>나중에 바꿀 수 있어요</small>
              <input
                ref={newTitleRef}
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="오늘 수학 학습지"
                maxLength={80}
              />
            </label>
            <div className={s.startChoices}>
              {[
                {
                  view: "bank" as const,
                  icon: "bank" as const,
                  title: "시험지 만들기",
                  description: "학년·단원별 문제 선택",
                },
                {
                  view: "studio" as const,
                  icon: "crop" as const,
                  title: "내 자료로 만들기",
                  description: "PDF·이미지에서 문제 자르기",
                },
                {
                  view: "export" as const,
                  icon: "paper" as const,
                  title: "빈 시험지로 시작하기",
                  description: "문제는 나중에 담기",
                },
              ]
                .filter((item) => can(item.view))
                .map((item) => (
                  <button key={item.view} onClick={() => startNew(item.view)}>
                    <span>
                      <Icon name={item.icon} size={24} />
                    </span>
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.description}</small>
                    </span>
                    <Icon name="arrow" size={20} />
                  </button>
                ))}
            </div>
            {saveError && (
              <p className={s.modalError} role="alert">
                {saveError}
              </p>
            )}
            <p className={s.dialogFoot}>
              현재 작업은 저장한 후 새 시험지를 엽니다.
            </p>
          </>
        )}
        {modal === "search" && hasMenus && (
          <>
            {can("bank") && (
              <form
                className={s.commandSearch}
                onSubmit={(event) => {
                  event.preventDefault();
                  openBank({ q: quickQuery.trim() });
                }}
              >
                <Icon name="search" size={22} />
                <input
                  ref={queryRef}
                  value={quickQuery}
                  onChange={(event) => setQuickQuery(event.target.value)}
                  aria-label="빠른 문제 검색"
                  placeholder="문제 내용, 단원, 문제 번호"
                />
                <button type="submit">
                  검색
                  <Icon name="arrow" size={18} />
                </button>
              </form>
            )}
            <p className={s.commandCaption}>바로 이동</p>
            <div className={s.commandLinks}>
              {quickNav
                .filter((item) => item.id !== "home")
                .map((item) => (
                  <button key={item.id} onClick={() => navigate(item.id)}>
                    <Icon name={item.icon} size={20} />
                    <span>{item.label}</span>
                    <Icon name="arrow" size={17} />
                  </button>
                ))}
              <button onClick={() => setModal("help")}>
                <Icon name="help" size={20} />
                <span>작업실 사용 안내</span>
                <Icon name="arrow" size={17} />
              </button>
            </div>
            <p className={s.dialogFoot}>
              Ctrl / ⌘ K 빠른 찾기<span>Esc 닫기</span>
            </p>
          </>
        )}
        {modal === "help" && (
          <div className={s.helpContent}>
            <ol>
              <li>
                <b>01</b>
                <div>
                  <strong>문제은행 또는 내 자료에서 문제 담기</strong>
                  <p>
                    문제은행에서 학년과 단원을 고르거나, PDF·이미지에서 필요한
                    영역을 자르세요.
                  </p>
                </div>
              </li>
              <li>
                <b>02</b>
                <div>
                  <strong>시험지 순서와 배치 정하기</strong>
                  <p>
                    시험지 편집에서 제목, 문제 순서, 1·2단 배치와 정답지를
                    설정하세요.
                  </p>
                </div>
              </li>
              <li>
                <b>03</b>
                <div>
                  <strong>출력하고 다음 수업에 다시 사용하기</strong>
                  <p>
                    {storageScope
                      ? "인쇄 또는 PDF로 저장하세요. 담은 문제와 시험지 설정은 내 계정에 자동 저장됩니다."
                      : "인쇄 또는 PDF로 저장하세요. 담은 문제와 시험지 설정은 이 브라우저에 자동 저장됩니다."}
                  </p>
                </div>
              </li>
            </ol>
            <div>
              <strong>알아두면 편리해요</strong>
              <p>Ctrl / ⌘ K · 빠른 검색　 Ctrl / ⌘ S · 지금 저장</p>
              <p>
                {storageScope
                  ? "가져온 원본과 추출한 문제도 내 시험지에 저장됩니다. 저장 상태를 확인한 뒤 다른 기기에서 이어서 작업하세요."
                  : "문제 추출 작업은 이 브라우저에 저장됩니다. 다른 기기로 옮길 시험지는 작업 파일로 내보내세요."}
              </p>
            </div>
            <button className={s.primaryButton} onClick={() => setModal(null)}>
              작업실로 돌아가기
              <Icon name="arrow" size={18} />
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
  // 두 추출 화면만 연결 상태가 필요하다. 작업 중 다른 메뉴에 다녀올 때도 연결은 유지한다.
  const studioOpened =
    (can("studio") && (view === "studio" || opened.has("studio"))) ||
    (englishExtractOpen &&
      (view === "english-studio" || opened.has("english-studio")));
  return (
    <DevAiProvider enabled={navigationReady && studioOpened}>
      {workspace}
    </DevAiProvider>
  );
}
