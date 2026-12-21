"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

import {
  TextbookRequestError,
  httpTextbookApi,
  newRequestId,
  type PreviewMaterial,
  type TextbookStudioApi,
} from "@/lib/textbook/client";
import {
  applyEditionEdits,
  conceptManuscriptChanged,
  initialEditionFromLocation,
  captureExclusionNotice,
  lectureRefsFor,
  manuscriptLocked,
  mergeCapturedSection,
  orderBlankPicks,
  publishHeadline,
  sourceUnitIdsFor,
  withConceptLecture,
  type AssignmentRow,
  type Audience,
  type BookSummary,
  type ConceptDraft,
  type EditionDetail,
  type NamedChoice,
  type PaperPreviewInput,
  type PreviewMode,
  type PublishJob,
  type PublishStatus,
  type SectionBlock,
  type SectionDetail,
  type StudioIssue,
  type StudioPane,
  type VideoBinding,
} from "@/components/textbook/model";
import type { TextbookConcept } from "@/contracts/textbookConcept.contract";
import {
  AssignmentPanel,
  ConfigPanel,
  StudioNoticeContext,
  type DialogNotice,
  LectureLink,
  ObservationForm,
  PreviewModeButtons,
  PreviewPane,
  ReissuePanel,
  ReviewTable,
  SectionEditor,
  VideoPanel,
  paperInput,
  sectionStructureProblem,
} from "@/components/textbook/parts";
import {
  BookPreview,
  type BookPreviewCache,
} from "@/components/textbook/bookPreview";
import { SectionMeasure } from "@/components/textbook/measuredPreview";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import { SolutionsPreview } from "@/components/textbook/SolutionsPreview";
import { buildSectionPreview } from "@/components/textbook/previewModel";
import { simpleSectionLabels } from "@/components/textbook/simpleNavigation";
import styles from "@/components/textbook/textbook.module.css";
import { AutoCreatePanel, CreateBar, CreateFrame } from "./AutoCreatePanel";
import { BindingFilesButton } from "./binding/BindingDialog";
import type { BindingCoverFields } from "@/lib/textbook/binding/spread";
import { BookTable } from "./BookTable";
import {
  httpQuickCreateApi,
  type QuickCreateApi,
} from "@/lib/textbook/quickCreateClient";
import { finishTextbookPdf } from "@/lib/textbook/simplePublish";
import {
  TEXTBOOK_BEFORE_LEAVE,
  type TextbookLeaveDetail,
} from "@/lib/textbook/navigation";

export type { PaperPreviewInput };

/**
 * 세부 편집 «더 보기»의 판 — 원고 곁의 일은 창으로 연다(2026-12-10 Wire B2). «발행»은 바의 «PDF 만들기»와 같은 일이라 없다.
 * 배정 · 영상 · 다시 출제는 발행된 교재에서만 연다.
 */
type Sheet = "review" | "config" | "export" | "assign" | "video" | "reissue";

/**
 * 알림 한 줄. 글만이면 끝난 일 · 진행(초록), `warning(…)` 이면 막힘 · 실패(주의 노랑 — 2단계 «되돌릴 수 없음»과 같은
 * 색, 검토 2026-12-10). 상태 setter 를 그대로 쓰므로 훅 의존이 늘지 않는다.
 */
type Notice = string | { text: string; kind: "warn" };
function warning(text: string): Notice {
  return { text, kind: "warn" };
}
function noticeText(notice: Notice | null): string | null {
  return notice === null || typeof notice === "string" ? notice : notice.text;
}
/** 창에 찍는 꼴 — 창이 열려 있으면 알림은 그 창 머리 아래에 찍힌다(검토 2026-12-10 F1) */
function dialogNoticeOf(notice: Notice | null): DialogNotice {
  if (notice === null) return null;
  return typeof notice === "string"
    ? { text: notice, tone: "done" }
    : { text: notice.text, tone: "warn" };
}
/** «교재 설정» 창의 폼 — 창 머리의 [저장]이 이 폼을 보낸다 */
const CONFIG_FORM_ID = "textbook-config-form";

/**
 * 저장본과 다른 곳의 수 — 블록 하나 · 제목 · 시작 면 · 메모 …를 한 곳으로 센다(«저장 전 · N곳», 검토 2026-12-10 S3).
 * 새로 생긴 블록과 빠진 블록도 한 곳씩이다.
 */
function changedPlaces(draft: SectionDetail, saved: SectionDetail): number {
  const before = new Map(
    saved.blocks.map((block) => [block.id, JSON.stringify(block)]),
  );
  const now = new Set(draft.blocks.map((block) => block.id));
  let count = 0;
  for (const block of draft.blocks)
    if (before.get(block.id) !== JSON.stringify(block)) count += 1;
  for (const id of before.keys()) if (!now.has(id)) count += 1;
  const left = draft as unknown as Record<string, unknown>;
  const right = saved as unknown as Record<string, unknown>;
  for (const key of new Set([...Object.keys(left), ...Object.keys(right)]))
    if (
      key !== "blocks" &&
      JSON.stringify(left[key]) !== JSON.stringify(right[key])
    )
      count += 1;
  return count;
}
const SHEET_TITLES: Record<Sheet, string> = {
  review: "검수",
  config: "교재 설정",
  export: "내보내기",
  assign: "배정",
  video: "영상",
  reissue: "다시 출제",
};
/** 앞붙이(표지 · 목차 · 학습 안내 …)의 단원 — 세부 편집은 그 뒤 첫 본문 구획에서 연다 */
const FRONT_MATTER_UNIT = "front-matter";

/** 고칠 수 있는 초안인가 — 초안은 열면 곧장 세부 편집(교재 만들기 3단계)이다. 발행 · 보관본은 완성 보기 */
const draftViewOf = (next: EditionDetail, bookArchived: boolean) =>
  !manuscriptLocked(
    next.structureSource?.edition?.status,
    bookArchived || Boolean(next.structureSource?.book?.archivedAt),
  );

/**
 * 판본을 열 때 처음 읽을 구획 — 세부 편집은 앞붙이(표지 · 목차 · 학습 안내 …) 다음의 첫 본문 구획, 완성 보기는 맨 앞.
 * `first` 는 구별 이름표를 짓는 목차(맨 앞 구획)다 — 본문 구획에서 열면 따로 읽는다.
 */
function openingSections(next: EditionDetail, draftView: boolean) {
  const first = next.units.flatMap((unit) => unit.sections)[0] ?? null;
  const body = next.units
    .filter((unit) => unit.unitKey !== FRONT_MATTER_UNIT)
    .flatMap((unit) => unit.sections)[0];
  return { first, start: draftView ? (body ?? first) : first };
}

function messageOf(reason: unknown): string {
  return reason instanceof Error && reason.message
    ? reason.message
    : "교재를 불러오지 못했습니다.";
}

function serverTextOf(section: SectionDetail | null): string | null {
  if (!section) return null;
  for (const block of section.blocks) {
    if (block.kind === "dialogue") {
      const turn = block.turns[0];
      if (turn) return turn.text;
    }
  }
  return section.title;
}

function sameDraft(
  left: SectionDetail | null,
  right: SectionDetail | null,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

type PendingNav =
  | { kind: "section"; sectionId: string }
  | { kind: "list" }
  | { kind: "new-draft" }
  /** 작업실 밖으로 나가는 앱 안 링크 — 같은 출처의 경로만 담는다 */
  | { kind: "link"; href: string }
  /** 작업실이 다른 화면으로 바꾸려 한다 — 저장하거나 버린 뒤에만 `proceed` 를 부른다 */
  | { kind: "workspace"; proceed: () => void };

const hasConceptBlock = (section: SectionDetail, conceptKey: string) =>
  section.blocks.some(
    (block) => block.kind === "concept" && block.conceptKey === conceptKey,
  );

/** 원고(블록 · 제목 · 메모 …)만 견준다 — 개념 원고와 백지 고르기는 따로 저장하는 것이라 뺀다 */
const manuscriptDirty = (draft: SectionDetail, saved: SectionDetail) =>
  !sameDraft({ ...draft, concept: saved.concept, picks: saved.picks }, saved);

/** 응답을 받지 못한 실패(통신이 끊김) — 서버가 처리했는지 알 수 없다 */
const outcomeUnknown = (reason: unknown) =>
  !(reason instanceof TextbookRequestError) || reason.status === 0;

/**
 * 누른 것이 «이 화면을 떠나는 앱 안 링크»면 그 경로를, 아니면 null.
 * 새 탭 · 내려받기 · 다른 출처 · 같은 화면 안의 # 이동은 이 화면을 내리지 않으므로 막지 않는다.
 */
export function leavingHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return null;
  const anchor =
    event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.hasAttribute("download")) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  if (
    url.pathname === window.location.pathname &&
    url.search === window.location.search
  )
    return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function TextbookStudioView({
  api = httpTextbookApi,
  audience = "teacher",
  renderPaper,
  viewport,
  initialEditionId,
  quickApi = httpQuickCreateApi,
}: {
  api?: TextbookStudioApi;
  audience?: Audience;
  renderPaper?: (input: PaperPreviewInput) => ReactNode;
  viewport?: "desktop" | "mobile";
  initialEditionId?: string;
  quickApi?: QuickCreateApi;
}) {
  const router = useRouter();
  const editorTabsId = useId();
  const [books, setBooks] = useState<BookSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [edition, setEdition] = useState<EditionDetail | null>(null);
  const [draft, setDraft] = useState<SectionDetail | null>(null);
  const [saved, setSaved] = useState<SectionDetail | null>(null);
  const [navigationContents, setNavigationContents] =
    useState<SectionDetail | null>(null);
  const [conflict, setConflict] = useState<{
    message: string;
    serverText: string | null;
  } | null>(null);
  const [showServer, setShowServer] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** 창이 열려 있는 동안 그 창 머리 아래에 찍힌 알림 — 창이 닫힐 때 걷는다(2차 검토 N1) */
  const [noticeInDialog, setNoticeInDialog] = useState<Notice | null>(null);
  /** 지금 구획 지면의 쪽 수 — 판 머리 «이 구획만 · N쪽». 잰 지면(열쇠)이 지금 것일 때만 쓴다 */
  const [sectionPages, setSectionPages] = useState<{
    key: string;
    count: number;
  } | null>(null);
  const [mode, setMode] = useState<PreviewMode>("student");
  const [pane, setPane] = useState<StudioPane>("manuscript");
  /** 세부 편집 «더 보기»에서 연 판과 머리 · 바의 창들 — 열린 것만 그린다 */
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [removeOpen, setRemoveOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  /** «제목 바꾸기» 창의 입력 — null 이면 창이 닫혀 있다 */
  const [renameDraft, setRenameDraft] = useState<string | null>(null);
  /** 원고 열의 도구 창이 열려 있는 수 — 열려 있으면 알림은 그 창에 찍힌다(검토 2026-12-10 F1) */
  const [toolDialogs, setToolDialogs] = useState(0);
  /** «교재 설정» 창에서 칸을 고쳤다 · 닫기 전에 묻는 줄을 띄웠다(검토 2026-12-10 F2) */
  const [configEdited, setConfigEdited] = useState(false);
  const [configAsk, setConfigAsk] = useState(false);
  const noticeHost = useMemo(
    () => ({
      opened: () => {
        setNotice(null);
        setToolDialogs((count) => count + 1);
        return () => setToolDialogs((count) => Math.max(0, count - 1));
      },
    }),
    [],
  );
  const moreButton = useRef<HTMLButtonElement>(null);
  const moreWrap = useRef<HTMLDivElement>(null);
  const pickerButton = useRef<HTMLButtonElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const bookButton = useRef<HTMLButtonElement>(null);
  const renameButton = useRef<HTMLButtonElement>(null);
  const moreMenuId = useId();
  const [publishStatus, setPublishStatus] = useState<PublishStatus>("idle");
  const [pdfJob, setPdfJob] = useState<PublishJob | null>(null);
  const pdfRequest = useRef<{
    editionId: string;
    revision: number;
    requestId: string;
  } | null>(null);
  const [issues, setIssues] = useState<StudioIssue[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [videos, setVideos] = useState<VideoBinding[]>([]);
  const [loadedMaterial, setLoadedMaterial] = useState<{
    editionId: string;
    value: PreviewMaterial | null;
  } | null>(null);
  const material =
    edition && loadedMaterial?.editionId === edition.editionId
      ? loadedMaterial.value
      : null;
  /** 완성 보기의 띠가 측정해 둔 구획 — 판본이나 미리보기 재료가 바뀌면 버린다 */
  const bookCache = useMemo<BookPreviewCache>(
    () => new Map(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [edition?.editionId, loadedMaterial],
  );
  /** 완성 보기의 띠를 넘기다 맨 앞에 보이는 구획 — «세부 편집»이 그 구획에서 열린다 */
  const visibleSection = useRef<string | null>(null);
  const [reissueClasses, setReissueClasses] = useState<NamedChoice[]>([]);
  const [reissueUnits, setReissueUnits] = useState<NamedChoice[]>([]);
  const [diffSummary, setDiffSummary] = useState<string | null>(null);
  // 처리 중인 작업의 수 — 겹쳐 도는 작업 하나가 먼저 끝나도 나머지가 끝날 때까지 «처리 중» 이다.
  // (참/거짓 하나였을 때는 먼저 끝난 작업이 다른 작업의 표시를 껐다)
  const [busyCount, setBusyCount] = useState(0);
  /**
   * 판본별 PDF 조판(이어 가기 · 예약 · 조판 · 확정)이 도는 수 — 조판은 그 판본만 잠근다.
   * 다른 판본으로 옮기면 그 화면의 «PDF 만들기» · «목록»은 앞 판본의 조판에 잠기지 않는다(codex 셋째 재검토 3)
   */
  const [pdfRuns, setPdfRuns] = useState<Readonly<Record<string, number>>>({});
  const busy =
    busyCount > 0 ||
    (edition !== null && (pdfRuns[edition.editionId] ?? 0) > 0);
  // 수는 ref 가 정본이다 — 시작과 끝이 한 번에 묶여 그려져도(값이 0 → 1 → 0) 어긋나지 않고,
  // 늦게 끝난 요청의 함수도 «지금 처리 중인가» 를 그 자리에서 읽는다.
  const busyOps = useRef(0);
  const setBusy = useCallback((on: boolean) => {
    busyOps.current = Math.max(0, busyOps.current + (on ? 1 : -1));
    setBusyCount(busyOps.current);
  }, []);
  const setPdfRun = useCallback((editionId: string, on: boolean) => {
    setPdfRuns((current) => {
      const count = Math.max(0, (current[editionId] ?? 0) + (on ? 1 : -1));
      const next = { ...current };
      if (count) next[editionId] = count;
      else delete next[editionId];
      return next;
    });
  }, []);
  /** busy 가운데 «이 구획 저장» 이 도는 동안 — 이때만 원고 입력을 열어 둔다 */
  const [savingManuscript, setSavingManuscript] = useState(false);
  /** 교재 만들기 흐름(1 범위와 구성 · 2 구성 확인 · 3 세부 편집)이 열려 있다 — 목록 대신 그린다(2026-12-09 H1 · 12-10) */
  const [creating, setCreating] = useState(false);
  /**
   * 3단계 «세부 편집» — 흐름에서 초안을 담았거나 목록에서 초안 · «이어서 만들기»로 연 교재. 단계 띠 · 고치는 구획 · 원고 | 지면 ·
   * 아래 바(«PDF 만들기»)를 그린다. PDF 는 흐름 안에서 만들고, 끝나면 3단계에 머문 채 원고가 잠긴다(원장님 2026-12-10).
   */
  const [flowStage, setFlowStage] = useState<{ editionId: string } | null>(
    null,
  );
  /** 판본 열기의 차례 — 늦게 온 앞 열기(주소 · 목록)의 응답이 지금 연 판본을 덮지 않게 한다(codex 검토 5) */
  const openTurn = useRef(0);
  /**
   * 지금 화면에 올라 있는 판본 — 판본 열기 차례(openTurn, 늘기만 한다)와 따로 둔다. 조판의 진행 · 결과는
   * «이 판본이 아직 화면에 있나»로 거른다: 다른 판본 열기를 기다리는 동안이나 그 열기가 실패해 남아 있어도
   * 결과가 반영된다(codex 셋째 재검토 2 · 4). 판본을 바꾸는 setEdition 과 같은 자리에서 바로 적는다
   */
  const shownEdition = useRef<string | null>(null);
  const showing = (editionId: string) => shownEdition.current === editionId;
  /** 목록 읽기의 차례 — 늦게 온 갱신이 그사이 지운 · 만든 교재를 되돌리지 않게 한다(codex 검토 6) */
  const booksTurn = useRef(0);
  /** 연 교재가 내 것인가 — 공유 발행본에는 «새 초안»을 두지 않는다(주소로 열었으면 알 수 없어 둔다) */
  const [openedOwner, setOpenedOwner] = useState(true);
  /** 주소로 판본을 읽는 중 — 그동안 «교재 만들기»를 잠근다(codex 재검토 5) */
  const [addressReading, setAddressReading] = useState(0);
  /** 만들기 양식이 열려 있나 — 늦게 온 주소 응답이 양식을 닫지 않게 한다(비동기 응답이 지금 값을 읽는다) */
  const creatingRef = useRef(false);
  useEffect(() => {
    creatingRef.current = creating;
  }, [creating]);
  const [simplePreview, setSimplePreview] = useState(true);
  const [conceptSource, setConceptSource] = useState<TextbookConcept | null>(
    null,
  );
  const [conceptRevision, setConceptRevision] = useState(0);
  const [conceptLinks, setConceptLinks] = useState<TextbookConcept["links"]>(
    [],
  );
  const [savedLinks, setSavedLinks] = useState<TextbookConcept["links"]>([]);
  const [confirmLinkIds, setConfirmLinkIds] = useState<string[]>([]);
  const [confirmEntryIds, setConfirmEntryIds] = useState<string[]>([]);
  const [pendingNav, setPendingNav] = useState<PendingNav | null>(null);
  /** «저장 후 이동»이 도는 동안 — 같은 단추를 두 번 누르지 못하게 한다 */
  const [leaving, setLeaving] = useState(false);
  /** 내보낸 교환 파일 — 그 판본 · 그 revision 의 것만 보여 준다 */
  const [exportLink, setExportLink] = useState<{
    editionId: string;
    revision: number;
    href: string;
    label: string;
  } | null>(null);
  const exportEpoch = useRef(0);
  /**
   * 발행 확정이 성공한 판본들 — 판본을 다시 읽기 전에 먼저 잠근다. 판본별이다: 늦게 끝난 A 의 확정이
   * B 의 완료 표시를 덮지 않는다(codex 넷째 재검토 3). ref 는 늦은 응답이 «이 판본을 확정했나»를 읽는 정본이다
   */
  const [finalizedEditions, setFinalizedEditions] = useState<
    ReadonlySet<string>
  >(() => new Set());
  const finalizedRef = useRef<ReadonlySet<string>>(new Set());
  const markFinalized = useCallback((editionId: string) => {
    if (finalizedRef.current.has(editionId)) return;
    const next = new Set(finalizedRef.current).add(editionId);
    finalizedRef.current = next;
    setFinalizedEditions(next);
  }, []);
  /** 발행 뒤(또는 결과를 모르는 확정 뒤) 판본 다시 읽기가 실패한 상태 */
  const [publishRead, setPublishRead] = useState<{
    editionId: string;
    message: string;
    unknown: boolean;
  } | null>(null);
  /** 개념은 저장됐는데 구획에 잇지 못한 상태 — 다시 시도는 잇기만 한다 */
  const [conceptLink, setConceptLink] = useState<{
    sectionId: string;
    conceptKey: string;
    message: string;
  } | null>(null);
  const [videoChoices, setVideoChoices] = useState<NamedChoice[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  /**
   * 방금 승인한 작업실 이동. 넘겨받은 길(`proceed`)은 주소를 되돌려 놓고 같은 이동을 **다시 물어 올 수 있다**
   * (작업실의 # · 뒤로가기 동기화). 그때 이 화면은 아직 다시 그려지기 전이라 옛 상태를 본다 —
   * 승인이 살아 있는 동안에는 다시 붙잡지 않는다. 상태가 바뀌어 다시 그려지면 거둔다.
   */
  const approvedLeave = useRef(false);
  const [mediaNarrow, setMediaNarrow] = useState(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    )
      return false;
    return window.matchMedia("(max-width: 800px)").matches;
  });
  const narrow = viewport ? viewport === "mobile" : mediaNarrow;

  useEffect(() => {
    if (viewport || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(max-width: 800px)");
    const apply = () => setMediaNarrow(query.matches);
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [viewport]);

  async function loadBooks() {
    const turn = ++booksTurn.current;
    setLoadError(null);
    setBooks(null);
    try {
      const next = await api.listBooks();
      if (booksTurn.current === turn) setBooks(next);
    } catch (reason) {
      if (booksTurn.current !== turn) return;
      setBooks([]);
      setLoadError(messageOf(reason));
    }
  }

  useEffect(() => {
    let cancel = false;
    const turn = ++booksTurn.current;
    api
      .listBooks()
      .then((rows) => {
        if (!cancel && booksTurn.current === turn) setBooks(rows);
      })
      .catch((reason: unknown) => {
        if (!cancel && booksTurn.current === turn) {
          setBooks([]);
          setLoadError(messageOf(reason));
        }
      });
    return () => {
      cancel = true;
    };
  }, [api]);

  /** 구획 읽기의 차례 — 겹친 읽기 가운데 마지막 것만 화면에 올린다 */
  const loadTurn = useRef(0);
  const loadSection = useCallback(
    async function loadSection(nextEdition: EditionDetail, sectionId: string) {
      // 읽는 사이에 다른 구획 · 판본을 읽기 시작했으면(주소 동기화는 처리 중에도 판본을 연다) 이 읽기는 버린다 —
      // 늦게 온 앞 읽기가 뒤에 연 원고와 개념 상태를 덮지 않는다.
      const turn = ++loadTurn.current;
      let section: SectionDetail;
      try {
        section = await api.getSection(nextEdition.editionId, sectionId);
      } catch (reason) {
        // 지난 차례의 실패는 지금 화면의 일이 아니다 — 부른 쪽이 다른 판본에 오류를 띄우지 않게 삼킨다
        if (turn !== loadTurn.current) return;
        throw reason;
      }
      if (turn !== loadTurn.current) return;
      if (
        sectionId ===
        nextEdition.units.flatMap((unit) => unit.sections)[0]?.sectionId
      ) {
        setNavigationContents(section);
      }
      let aligned = {
        ...section,
        aggregateRevision: nextEdition.aggregateRevision,
      };
      const conceptBlock = aligned.blocks.find(
        (block) => block.kind === "concept",
      );
      if (conceptBlock && conceptBlock.kind === "concept") {
        try {
          const loaded = await api.readConcept(
            nextEdition.editionId,
            conceptBlock.conceptKey,
          );
          if (turn !== loadTurn.current) return;
          setConceptSource(loaded.concept);
          setConceptRevision(loaded.revision);
          setConceptLinks(loaded.concept.links);
          setSavedLinks(structuredClone(loaded.concept.links));
          setConfirmLinkIds([]);
          setConfirmEntryIds([]);
          aligned = { ...aligned, concept: loaded.draft };
        } catch (reason) {
          if (turn !== loadTurn.current) return;
          setConceptSource(null);
          setConceptRevision(0);
          setConceptLinks([]);
          setSavedLinks([]);
          setConfirmLinkIds([]);
          setConfirmEntryIds([]);
          setNotice(warning(messageOf(reason)));
        }
      } else {
        setConceptSource(null);
        setConceptRevision(0);
        setConceptLinks([]);
        setSavedLinks([]);
        setConfirmLinkIds([]);
        setConfirmEntryIds([]);
      }
      setDraft(aligned);
      setSaved(structuredClone(aligned));
      setConflict(null);
      setShowServer(false);
      setPendingNav(null);
      setDiffSummary(null);
      setConceptLink(null);
    },
    // 세터는 바뀌지 않는다 — 컴파일러가 추론한 의존을 그대로 적는다
    [
      api,
      setConceptSource,
      setConceptRevision,
      setConceptLinks,
      setSavedLinks,
      setConfirmLinkIds,
      setConfirmEntryIds,
      setPendingNav,
      setDiffSummary,
    ],
  );
  /**
   * 목차(맨 앞 구획)만 따로 읽는다 — 세부 편집은 첫 본문 구획에서 열리지만 구획의 구별 이름표는 목차가 짓는다.
   * 책 전체를 앞에서부터 읽지 않는다(«책 전체 보기» 창을 열 때만 읽는다).
   */
  const readContents = useCallback(
    (editionId: string, sectionId: string) => {
      api
        .getSection(editionId, sectionId)
        .then((section) => {
          if (shownEdition.current === editionId)
            setNavigationContents(section);
        })
        .catch(() => undefined);
    },
    [api, setNavigationContents],
  );

  /** 늦게 끝난 요청이 «지금 연 판본»의 것인지 견줄 때 본다 */
  const editionRef = useRef<EditionDetail | null>(null);
  useEffect(() => {
    editionRef.current = edition;
  }, [edition]);

  /** 판본 다시 읽기의 차례 — 겹친 읽기 가운데 마지막 것만 반영한다 */
  const publishReadTurn = useRef(0);

  /** 저장을 기다리는 사이에 원고를 더 고쳤는지 볼 때 쓴다 */
  const draftRef = useRef<SectionDetail | null>(null);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  /**
   * 간편 생성이 «시작한 때의 생성 양식» 에서 끝났는지 본다. 판본을 열거나, 목록으로 돌아오거나, 직접 원고 양식으로 바꾸면
   * 그 양식은 화면에서 사라지고(돌아와도 새 양식이다) 이 값이 오른다 — 그 뒤에 끝난 생성은 화면을 옮기지 않고
   * 만든 사실만 알리며, 실패도 사라진 양식 대신 지금 화면에 알린다.
   */
  const listEpoch = useRef(0);
  const openEditionId = edition?.editionId ?? null;
  useEffect(() => {
    listEpoch.current += 1;
  }, [openEditionId, creating]);
  const quickPreview = quickApi.preview;
  const trackedQuickApi = useMemo<QuickCreateApi>(
    () => ({
      listUnits: (scope) => quickApi.listUnits(scope),
      // 2단계 «크게 보기» — 실제 서버의 마른 실행(codex 검토 3)
      // 2단계 «크게 보기» — 실제 서버의 마른 실행(codex 검토 3)
      preview: quickPreview?.bind(quickApi),
      create: async (input) => {
        const epoch = listEpoch.current;
        try {
          return await quickApi.create(input);
        } catch (reason) {
          if (listEpoch.current !== epoch)
            setNotice(
              warning(`교재를 만들지 못했습니다. ${messageOf(reason)}`),
            );
          throw reason;
        }
      },
    }),
    [quickApi, quickPreview],
  );

  const dirtyRef = useRef(false);
  useEffect(() => {
    dirtyRef.current =
      (draft !== null && !sameDraft(draft, saved)) ||
      JSON.stringify(conceptLinks) !== JSON.stringify(savedLinks) ||
      confirmLinkIds.length > 0 ||
      confirmEntryIds.length > 0;
  }, [draft, saved, conceptLinks, savedLinks, confirmLinkIds, confirmEntryIds]);
  useEffect(() => {
    const id = initialEditionFromLocation(
      initialEditionId,
      typeof window === "undefined" ? "" : window.location.search,
    );
    if (!id || dirtyRef.current) return;
    let cancel = false;
    const turn = ++openTurn.current;
    // 읽는 동안의 표시 — 효과 안에서 바로 상태를 바꾸지 않고 다음 차례에 올린다(늘린 것만 줄인다)
    let settled = false;
    let counted = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      if (counted) setAddressReading((count) => Math.max(0, count - 1));
    };
    void Promise.resolve().then(() => {
      if (settled) return;
      counted = true;
      setAddressReading((count) => count + 1);
    });
    api
      .openEdition(id)
      .then((next) => {
        // 그사이 만들기 양식을 열었으면 그 양식을 닫지 않는다(codex 재검토 5)
        if (cancel || openTurn.current !== turn || creatingRef.current) return;
        shownEdition.current = next.editionId;
        // 앞 판본의 조판 진행 · 알림 · 사전 점검 결과를 새 판본에 남기지 않는다(codex 둘째 재검토 4)
        forgetExport();
        setPdfJob(null);
        pdfRequest.current = null;
        setPublishStatus("idle");
        setIssues([]);
        setNotice(null);
        setPublishRead(null);
        setEdition(next);
        // 초안은 곧장 세부 편집(교재 만들기 3단계) — 발행 · 보관본은 완성 보기(원장님 2026-12-10 · 리드 기본값)
        const draftView = draftViewOf(next, false);
        setFlowStage(draftView ? { editionId: next.editionId } : null);
        setSimplePreview(!draftView);
        setMode("student");
        setPane("manuscript");
        setNavigationContents(null);
        const { first, start } = openingSections(next, draftView);
        if (!first || !start) {
          // 읽을 구획이 없어도 앞서 시작한 읽기는 무효다 — 늦게 와서 빈 판본에 옛 원고를 세우지 않게 한다
          loadTurn.current += 1;
          setDraft(null);
          setSaved(null);
          return;
        }
        if (start.sectionId !== first.sectionId)
          readContents(next.editionId, first.sectionId);
        return loadSection(next, start.sectionId);
      })
      .catch((reason: unknown) => {
        if (cancel || openTurn.current !== turn) return;
        if (!creatingRef.current) setNotice(warning(messageOf(reason)));
        // 열지 못했다 — 화면에 남은 판본을 다시 읽는다(그사이 끝난 발행 결과 · PDF 링크를 놓치지 않게)
        if (shownEdition.current) void refreshPublished(shownEdition.current);
      })
      .finally(settle);
    return () => {
      cancel = true;
      settle();
    };
  }, [api, initialEditionId, loadSection, readContents]);

  useEffect(() => {
    if (!edition) return;
    const editionId = edition.editionId;
    let cancel = false;
    api
      .readPreviewMaterial(editionId)
      .then((next) => {
        if (!cancel) setLoadedMaterial({ editionId, value: next });
      })
      .catch(() => {
        if (!cancel) setLoadedMaterial({ editionId, value: null });
      });
    return () => {
      cancel = true;
    };
  }, [api, edition]);

  const loadUnits = useCallback(
    () =>
      api.listUnits().catch((reason: unknown) => {
        setNotice(warning(messageOf(reason)));
        return [];
      }),
    [api],
  );
  // 읽지 못한 것과 빈 목록은 다르다 — null 이면 가져오기 칸이 «없습니다» 라고 하지 않고 제출도 열지 않는다
  const loadProblems = useCallback(
    (unitId: string): Promise<NamedChoice[] | null> =>
      api.listUnitProblems(unitId).catch((reason: unknown) => {
        setNotice(warning(messageOf(reason)));
        return null;
      }),
    [api],
  );
  const loadClasses = useCallback(
    (purpose?: "test-source") =>
      api.listClasses(purpose).catch((reason: unknown) => {
        setNotice(warning(messageOf(reason)));
        return [];
      }),
    [api],
  );
  const loadStudents = useCallback(
    (classId: string) =>
      api.listStudents(classId).catch((reason: unknown) => {
        setNotice(warning(messageOf(reason)));
        return [];
      }),
    [api],
  );
  const loadTests = useCallback(
    (classId: string, studentId?: string): Promise<NamedChoice[] | null> =>
      api.listOwnedTests(classId, studentId).catch((reason: unknown) => {
        setNotice(warning(messageOf(reason)));
        return null;
      }),
    [api],
  );

  /**
   * 목록의 «이어서 만들기» — 조판 중인 교재를 열고, 그 판본에 열려 있는 발행 요청의 번호 · 단계를 그대로 이어 쓴다.
   * 새로 예약하지 않는다 — 새 예약은 열린 요청을 그만두게 해 다른 탭의 조판을 끊는다(codex 검토 2026-12-09 막음 1).
   */
  async function resumeBook(book: BookSummary) {
    const id = book.activeEditionId;
    if (!id) return;
    const opened = await openBook(book);
    if (opened === null) return;
    const openedId = opened.editionId;
    setFlowStage({ editionId: openedId });
    // 재개 조회를 기다리는 동안에도 그 판본은 조판 중이다 — «PDF 만들기»가 새 예약으로 다른 탭의 요청을 끊지 않게(codex 재검토 1)
    setPdfRun(openedId, true);
    try {
      let job: PublishJob | null;
      try {
        job = await api.readOpenJob(openedId);
      } catch (reason) {
        if (showing(openedId)) setNotice(warning(messageOf(reason)));
        return;
      }
      if (!showing(openedId)) return;
      if (!job || job.status === "failed") {
        // 이어 갈 요청이 없다 — 원고가 바뀌었거나 실패한 요청은 서버가 돌려주지 않는다. 초안 3단계로 연다
        setBooks((current) =>
          current
            ? current.map((row) =>
                row.bookId === book.bookId && row.status === "publishing"
                  ? { ...row, status: "draft" }
                  : row,
              )
            : current,
        );
        setNotice(
          warning(
            "이어 갈 조판이 없습니다. «PDF 만들기»를 눌러 새로 시작하세요.",
          ),
        );
        return;
      }
      await continuePdf(openedId, job);
    } finally {
      setPdfRun(openedId, false);
    }
  }

  /** 판본을 연다 — 열었으면 그 열기의 차례 번호, 못 열었거나 더 늦은 열기에 밀렸으면 null(실패는 알림에 남긴다) */
  async function openBook(
    book: BookSummary,
  ): Promise<{ editionId: string } | null> {
    if (!book.activeEditionId) return null;
    const turn = ++openTurn.current;
    setFlowStage(null);
    setBusy(true);
    setNotice(null);
    try {
      const next = await api.openEdition(book.activeEditionId);
      if (openTurn.current !== turn) return null;
      shownEdition.current = next.editionId;
      forgetExport();
      setPublishRead(null);
      setEdition(next);
      setOpenedOwner(book.isOwner !== false);
      setPdfJob(null);
      pdfRequest.current = null;
      setPublishStatus("idle");
      setIssues([]);
      closeWindows();
      // 초안은 곧장 세부 편집(교재 만들기 3단계) — 발행 · 보관본은 완성 보기(원장님 2026-12-10 · 리드 기본값)
      const draftView = draftViewOf(next, book.archived);
      if (draftView) setFlowStage({ editionId: next.editionId });
      setSimplePreview(!draftView);
      setMode("student");
      setPane("manuscript");
      setNavigationContents(null);
      const { first, start } = openingSections(next, draftView);
      if (!first || !start) {
        loadTurn.current += 1;
        setDraft(null);
        setSaved(null);
        return { editionId: next.editionId };
      }
      if (start.sectionId !== first.sectionId)
        readContents(next.editionId, first.sectionId);
      await loadSection(next, start.sectionId);
      return openTurn.current === turn ? { editionId: next.editionId } : null;
    } catch (reason) {
      if (openTurn.current === turn) {
        setNotice(warning(messageOf(reason)));
        // 열지 못했다 — 화면에 남은 판본을 다시 읽는다(codex 셋째 재검토 2)
        if (shownEdition.current) void refreshPublished(shownEdition.current);
      }
      return null;
    } finally {
      setBusy(false);
    }
  }

  /** 흐름의 3단계 뒤쪽 — 그 판본에 묶여 있다. 다른 판본이 열리면 흐름 화면이 아니다(codex 검토 5) */
  const inFlow =
    flowStage !== null && flowStage.editionId === edition?.editionId;
  const bookArchived =
    books?.find((row) => row.bookId === edition?.bookId)?.archived ?? false;
  /** 발행 확정이 성공했으면 판본을 다시 읽기 전에도 발행본으로 본다 */
  const finalizedHere =
    edition !== null && finalizedEditions.has(edition.editionId);
  const published =
    edition?.structureSource?.edition?.status === "published" || finalizedHere;
  const locked =
    manuscriptLocked(edition?.structureSource?.edition?.status, bookArchived) ||
    finalizedHere;
  const linksDirty =
    JSON.stringify(conceptLinks) !== JSON.stringify(savedLinks) ||
    confirmLinkIds.length > 0 ||
    confirmEntryIds.length > 0;
  const workDirty =
    (draft !== null && saved === null) ||
    (draft !== null && saved !== null && !sameDraft(draft, saved)) ||
    linksDirty;

  /** 확정 응답도 판본 읽기도 받지 못했다 — 발행됐는지 모르는 동안에는 고치지도, 다시 확정하지도 않는다 */
  const publishUnknown =
    publishRead !== null &&
    publishRead.unknown &&
    publishRead.editionId === edition?.editionId;
  /**
   * 처리 중에는 원고 입력과 구조 변경을 잠근다 — 늦은 응답이 덮거나 발행 잠금에 갇힐 «그사이의 수정» 을 만들지 않는다.
   * 구획 저장만은 열어 둔다: 가장 잦고 짧은 일이고, 그사이에 고친 것은 saveDraft 가 보존한다.
   */
  const frozen = leaving || (busy && !savingManuscript) || publishUnknown;

  /**
   * 원고나 구조를 바꾸는 작업은 한 번에 하나만 돈다. 진입은 ref 로 그 자리에서 가른다 — 같은 틱의 거듭 누르기나
   * 다시 그려지기 전의 다른 단추가 끼어들지 못한다. 끝낼 때는 `setBusy(false)` 를 부른다.
   */
  function begin(): boolean {
    if (publishUnknown) {
      setNotice(
        warning(
          "발행 결과를 확인하지 못했습니다. 판본 상태를 다시 불러와 확인해 주세요.",
        ),
      );
      return false;
    }
    if (busy || busyOps.current > 0) {
      setNotice(warning("처리 중입니다. 끝난 뒤 다시 눌러 주세요."));
      return false;
    }
    setBusy(true);
    return true;
  }
  /** 늦은 응답을 올리기 전에 — 요청한 판본이 아직 열려 있는가 */
  const editionOpen = (editionId: string) =>
    editionRef.current?.editionId === editionId;
  /** 늦은 응답을 올리기 전에 — 요청한 구획이 아직 화면의 원고인가(화면 안의 이동은 막혀도 주소 동기화는 판본을 바꾼다) */
  const sectionOpen = (target: SectionDetail) =>
    editionOpen(target.editionId) &&
    draftRef.current?.editionId === target.editionId &&
    draftRef.current.sectionId === target.sectionId;

  function refuseLocked(): boolean {
    if (!locked) return false;
    setNotice(
      warning(
        "발행되었거나 보관된 교재입니다. 원고를 고치려면 새 초안을 만드세요.",
      ),
    );
    return true;
  }

  async function openSection(sectionId: string) {
    if (!edition) return;
    setBusy(true);
    try {
      await loadSection(edition, sectionId);
    } catch (reason) {
      setNotice(warning(messageOf(reason)));
    } finally {
      setBusy(false);
    }
  }

  /** 세부 편집의 창 · 메뉴를 모두 닫는다 — 판본이 바뀌거나 목록으로 나갈 때 */
  function closeWindows() {
    setSheet(null);
    setMoreOpen(false);
    setPickerOpen(false);
    setRemoveOpen(false);
    setBookOpen(false);
    setRenameDraft(null);
  }

  /** 내보낸 파일 링크를 치운다 — 진행 중인 내보내기의 결과도 받지 않는다. 주소 해제는 아래 효과가 한다 */
  function forgetExport() {
    exportEpoch.current += 1;
    setExportLink(null);
  }

  function clearStudio() {
    // 목록으로 나간 뒤에 끝난 구획 읽기가 원고를 다시 세우지 않게 한다
    loadTurn.current += 1;
    forgetExport();
    shownEdition.current = null;
    setEdition(null);
    setDraft(null);
    setSaved(null);
    setConceptSource(null);
    setConceptRevision(0);
    setConceptLinks([]);
    setSavedLinks([]);
    setConfirmLinkIds([]);
    setConfirmEntryIds([]);
    setPendingNav(null);
    setConceptLink(null);
    setPublishRead(null);
    setFlowStage(null);
    closeWindows();
    setCreating(false);
    openTurn.current += 1;
    // 교재 화면의 알림(«…을 담았습니다» 등)은 목록에 따라오지 않는다
    setNotice(null);
    // 목록의 상태 열(초안 · 조판 중 · 발행)을 새로 읽는다 — 화면은 지우지 않고 바꿔 끼운다
    const turn = ++booksTurn.current;
    api
      .listBooks()
      .then((next) => {
        if (booksTurn.current === turn) setBooks(next);
      })
      .catch(() => undefined);
  }

  async function createDraftCopy() {
    if (!edition) return;
    setBusy(true);
    try {
      const next = await api.createEdition(
        edition.bookId,
        edition.editionId,
        newRequestId(),
      );
      forgetExport();
      setPublishRead(null);
      shownEdition.current = next.editionId;
      setEdition(next);
      setNotice("새 초안을 만들었습니다.");
      // 새 초안도 곧장 세부 편집이다
      closeWindows();
      setFlowStage({ editionId: next.editionId });
      setSimplePreview(false);
      setPane("manuscript");
      setNavigationContents(null);
      const { first, start } = openingSections(next, true);
      if (!first || !start) {
        loadTurn.current += 1;
        setDraft(null);
        setSaved(null);
        setConceptLinks([]);
        setSavedLinks([]);
        setConfirmLinkIds([]);
        setConfirmEntryIds([]);
        return;
      }
      if (start.sectionId !== first.sectionId)
        readContents(next.editionId, first.sectionId);
      await loadSection(next, start.sectionId);
    } catch (reason) {
      setNotice(warning(messageOf(reason)));
    } finally {
      setBusy(false);
    }
  }

  /**
   * 이 화면 안의 이동은 전부 여기를 지난다 — 완성 보기든 세부 편집이든 같다.
   * 저장하지 않은 수정이 있으면 묻고, 저장 · 조판이 도는 동안에는 대상을 바꾸지 않는다.
   */
  function requestNav(nav: PendingNav) {
    if (busy || leaving) {
      setNotice(warning("처리 중입니다. 끝난 뒤 다시 눌러 주세요."));
      return;
    }
    if (workDirty) {
      setPendingNav(nav);
      return;
    }
    void finishNav(nav);
  }

  async function finishNav(nav: PendingNav) {
    setPendingNav(null);
    if (nav.kind === "list") {
      clearStudio();
      return;
    }
    if (nav.kind === "new-draft") {
      await createDraftCopy();
      return;
    }
    if (nav.kind === "link") {
      clearStudio();
      router.push(nav.href);
      return;
    }
    if (nav.kind === "workspace") {
      // 작업실의 다른 화면으로 — 교재는 연 채로 남는다(이미 저장했거나 버렸다)
      approvedLeave.current = true;
      try {
        nav.proceed();
      } finally {
        // 보통은 아래 효과가 거둔다. 다시 그려질 일이 없어도 승인이 다음 이동까지 남지 않게 한다
        window.setTimeout(() => {
          approvedLeave.current = false;
        }, 0);
      }
      return;
    }
    await openSection(nav.sectionId);
  }

  function selectSection(sectionId: string) {
    requestNav({ kind: "section", sectionId });
  }

  async function saveDraft(base?: {
    draft: SectionDetail;
    saved: SectionDetail | null;
    /** 개념 · 연결을 방금 저장했다 — 아래 «아직 저장되지 않았습니다»를 내지 않는다 */
    conceptSaved?: boolean;
  }): Promise<boolean> {
    const target = base?.draft ?? draft;
    const targetSaved = base ? base.saved : saved;
    if (!edition || !target) return false;
    if (refuseLocked()) return false;
    const order = orderBlankPicks(target.picks);
    if (!order.ok) return false;
    // 조판이 거절하는 구조(판서 수식의 $ · 줄바꿈)는 저장하지 않는다 — 저장 후 이동도 이 길을 지난다
    const structureIssue = sectionStructureProblem(target);
    if (structureIssue) {
      setNotice(warning(structureIssue));
      return false;
    }
    const conceptStill =
      !base?.conceptSaved &&
      (JSON.stringify(target.concept) !==
        JSON.stringify(targetSaved?.concept ?? null) ||
        JSON.stringify(target.picks) !==
          JSON.stringify(targetSaved?.picks ?? []));
    const linksStill = !base?.conceptSaved && linksDirty;
    setBusy(true);
    // 화면의 «이 구획 저장» 만 입력을 열어 둔다 — 저장 후 이동은 이동이 끝날 때까지 잠근다
    if (!base) setSavingManuscript(true);
    try {
      const result = await api.saveSection({
        editionId: edition.editionId,
        sectionId: target.sectionId,
        expectedRevision: target.revision,
        requestId: newRequestId(),
        section: target,
      });
      const next = {
        ...target,
        revision: result.revision,
        aggregateRevision: result.aggregateRevision,
        status: "saved" as const,
      };
      // 응답은 요청 때의 원고(target)를 저장했을 뿐이다 — 기다리는 사이에 더 고친 원고를 그것으로 되돌리지 않는다.
      // 더 고친 원고는 새 revision 위에 «저장 전» 으로 남는다.
      const here = (current: SectionDetail | null): current is SectionDetail =>
        current !== null &&
        current.editionId === target.editionId &&
        current.sectionId === target.sectionId;
      // 응답이 왔을 때 화면이 다른 판본 · 구획이면 그 원고와 저장본은 건드리지 않는다 — 저장 자체는 끝났다
      if (!sectionOpen(target)) return true;
      // 저장 후 이동(base)은 입력을 잠근 채 돈다 — 그사이에 고칠 수 없다
      const edited = !base && draftRef.current !== target;
      setDraft((current) => {
        if (!here(current)) return current;
        return current === target
          ? next
          : {
              ...current,
              revision: result.revision,
              aggregateRevision: result.aggregateRevision,
            };
      });
      setSaved((current) =>
        structuredClone({
          ...next,
          concept: current?.concept ?? null,
          picks: current?.picks ?? [],
        }),
      );
      setEdition((current) =>
        current && current.editionId === edition.editionId
          ? {
              ...current,
              aggregateRevision: result.aggregateRevision,
              units: current.units.map((unit) => ({
                ...unit,
                sections: unit.sections.map((section) =>
                  section.sectionId === next.sectionId
                    ? {
                        ...section,
                        status:
                          conceptStill || linksStill || edited
                            ? section.status
                            : "saved",
                      }
                    : section,
                ),
              })),
            }
          : current,
      );
      setConflict(null);
      setNotice(
        edited
          ? "구획을 저장했습니다. 저장 중에 고친 내용은 아직 저장되지 않았습니다."
          : conceptStill || linksStill
            ? "구획을 저장했습니다. 개념 수정은 아직 저장되지 않았습니다."
            : "저장됨",
      );
      return true;
    } catch (reason) {
      if (reason instanceof TextbookRequestError && reason.status === 409) {
        setConflict({
          message: `${reason.message} 수정은 그대로 두었습니다.`,
          serverText: serverTextOf(reason.serverSection),
        });
        setNotice(null);
        return false;
      }
      setNotice(warning(messageOf(reason)));
      return false;
    } finally {
      setBusy(false);
      setSavingManuscript(false);
    }
  }

  /**
   * 구획에 개념 블록 **만** 붙인다 — 저장하지 않은 원고는 보내지 않는다(서버에 저장된 구획에 블록 하나를 더한다).
   * `fresh` 면 서버의 지금 구획을 먼저 읽는다: 이미 붙어 있으면 다시 쓰지 않고, 남이 고친 구획이면 그 revision 위에 붙인다.
   * 개념은 만들지 않는다 — 다시 시도해도 개념이 두 벌 생기지 않는다.
   */
  async function attachConcept(
    conceptKey: string,
    base: { draft: SectionDetail; saved: SectionDetail },
    fresh: boolean,
  ): Promise<
    | { ok: true; draft: SectionDetail; saved: SectionDetail }
    | { ok: false; message: string }
  > {
    if (!edition) return { ok: false, message: "판본을 열지 않았습니다." };
    try {
      const server = fresh
        ? await api.getSection(edition.editionId, base.saved.sectionId)
        : base.saved;
      const foreign = server.revision !== base.saved.revision;
      const dirty = manuscriptDirty(base.draft, base.saved);
      let linked = server;
      let block: SectionBlock | null = null;
      if (!hasConceptBlock(server, conceptKey)) {
        block = { id: crypto.randomUUID(), kind: "concept", conceptKey };
        const next = { ...server, blocks: [...server.blocks, block] };
        // 이 길은 저장본(또는 서버의 지금 구획)에 블록만 더해 보낸다 — 그 안에 조판이 거절하는 구조가 있으면 다시 싣지 않는다
        const structureIssue = sectionStructureProblem(next);
        if (structureIssue) return { ok: false, message: structureIssue };
        const result = await api.saveSection({
          editionId: edition.editionId,
          sectionId: server.sectionId,
          expectedRevision: server.revision,
          requestId: newRequestId(),
          section: next,
        });
        linked = {
          ...next,
          revision: result.revision,
          aggregateRevision: result.aggregateRevision,
        };
        setEdition((current) =>
          current && current.editionId === edition.editionId
            ? { ...current, aggregateRevision: result.aggregateRevision }
            : current,
        );
      }
      // 남이 고친 구획 위에 붙였고 내 원고에도 수정이 남아 있으면, 내 원고는 건드리지 않는다 —
      // 다음 저장이 409 로 그 사실을 알린다(원고는 그대로 남는다).
      if (foreign && dirty) return { ok: true, ...base };
      const saved = {
        ...linked,
        concept: base.saved.concept,
        picks: base.saved.picks,
      };
      const draft = dirty
        ? {
            ...base.draft,
            blocks: block ? [...base.draft.blocks, block] : base.draft.blocks,
            revision: linked.revision,
            aggregateRevision: linked.aggregateRevision,
          }
        : { ...saved, concept: base.draft.concept, picks: base.draft.picks };
      return { ok: true, draft, saved };
    } catch (reason) {
      return { ok: false, message: messageOf(reason) };
    }
  }

  /**
   * 개념 원고를 저장하고(개념 CAS), 이 구획에 아직 블록이 없으면 잇는다(구획 CAS). 둘은 따로 성공한다 —
   * 개념만 저장된 상태는 «개념 저장 완료 · 구획 연결 실패»로 남기고 conceptKey 와 원고를 보존한다.
   */
  async function persistConcept(): Promise<
    { ok: true; draft: SectionDetail; saved: SectionDetail } | { ok: false }
  > {
    if (!edition || !draft?.concept || !saved) return { ok: false };
    if (refuseLocked()) return { ok: false };
    const concept = draft.concept;
    const requested = draft;
    let savedConcept: Awaited<ReturnType<TextbookStudioApi["saveConcept"]>>;
    try {
      savedConcept = await api.saveConcept({
        editionId: edition.editionId,
        conceptKey: concept.conceptKey,
        expectedRevision: conceptRevision,
        requestId: newRequestId(),
        concept,
        picks: draft.picks,
        source: conceptSource,
        unitKey: draft.unitKey,
        sectionKey: draft.sectionKey,
        links: conceptLinks,
        confirmEntryIds: [
          ...new Set([
            ...confirmEntryIds.filter(
              (id) => !draft.picks.some((pick) => pick.entryId === id),
            ),
            ...draft.picks
              .filter((pick) => pick.confirmRequested)
              .map((pick) => pick.entryId),
          ]),
        ],
        confirmLinkIds,
      });
    } catch (reason) {
      setNotice(warning(messageOf(reason)));
      return { ok: false };
    }
    // 개념은 서버에 저장됐다 — 그사이 다른 판본이 열렸으면 그 화면의 개념 상태 · revision · 원고는 건드리지 않는다
    if (!sectionOpen(requested)) return { ok: false };
    const status = new Map(
      (savedConcept.concept.blankItems ?? []).map((item) => [
        `${item.entryKind}:${item.entryId}`,
        item.review.status,
      ]),
    );
    const nextLinks = savedConcept.concept.links ?? [];
    const nextConcept: ConceptDraft = {
      ...concept,
      title: savedConcept.concept.title,
      kind: savedConcept.concept.kind,
      blankForms: savedConcept.concept.blankForms
        ? [...savedConcept.concept.blankForms]
        : concept.blankForms,
    };
    const nextPicks = draft.picks.map((pick) => ({
      ...pick,
      confirmRequested: false,
      reviewStatus:
        status.get(`${pick.entryKind}:${pick.entryId}`) ?? pick.reviewStatus,
    }));
    setConceptSource(savedConcept.concept);
    setConceptRevision(savedConcept.revision);
    setConceptLinks(nextLinks);
    setSavedLinks(structuredClone(nextLinks));
    setConfirmLinkIds([]);
    setConfirmEntryIds([]);
    setEdition((current) =>
      current && current.editionId === edition.editionId
        ? { ...current, aggregateRevision: savedConcept.aggregateRevision }
        : current,
    );
    let nextDraft: SectionDetail = {
      ...draft,
      concept: nextConcept,
      picks: nextPicks,
    };
    let nextSaved: SectionDetail = {
      ...saved,
      concept: nextConcept,
      picks: nextPicks,
    };
    if (!hasConceptBlock(saved, concept.conceptKey)) {
      const linked = await attachConcept(
        concept.conceptKey,
        { draft: nextDraft, saved: nextSaved },
        false,
      );
      if (!sectionOpen(requested)) return { ok: false };
      if (!linked.ok) {
        // 개념은 저장됐다 — 그 사실과 원고를 남기고, 다시 시도는 잇기만 한다
        setDraft(nextDraft);
        setSaved(structuredClone(nextSaved));
        setConceptLink({
          sectionId: draft.sectionId,
          conceptKey: concept.conceptKey,
          message: linked.message,
        });
        setNotice(warning("개념 저장 완료 · 구획 연결 실패"));
        return { ok: false };
      }
      nextDraft = linked.draft;
      nextSaved = linked.saved;
    }
    setConceptLink(null);
    setDraft(nextDraft);
    setSaved(structuredClone(nextSaved));
    setNotice("개념을 저장했습니다.");
    return { ok: true, draft: nextDraft, saved: nextSaved };
  }

  /** «개념 저장 완료 · 구획 연결 실패» 뒤 — 개념은 다시 저장하지 않고 구획에 잇기만 한다 */
  async function retryConceptLink() {
    if (!conceptLink || !draft || !saved || busy) return;
    if (refuseLocked()) return;
    setBusy(true);
    const linked = await attachConcept(
      conceptLink.conceptKey,
      { draft, saved },
      true,
    );
    setBusy(false);
    if (!sectionOpen(draft)) return;
    if (!linked.ok) {
      setConceptLink({ ...conceptLink, message: linked.message });
      setNotice(warning("개념 저장 완료 · 구획 연결 실패"));
      return;
    }
    setConceptLink(null);
    setDraft(linked.draft);
    setSaved(structuredClone(linked.saved));
    setNotice("구획에 개념을 연결했습니다.");
  }

  /** 이 판본에 저장돼 있지만 어느 구획에도 놓이지 않은 개념을 이 구획에 잇는다 */
  async function attachExistingConcept(conceptKey: string) {
    if (!edition || !draft || !saved || busy) return;
    if (refuseLocked()) return;
    if (!conceptKey) {
      setNotice(warning("연결할 개념을 고르세요."));
      return;
    }
    setBusy(true);
    try {
      const linked = await attachConcept(conceptKey, { draft, saved }, true);
      if (!sectionOpen(draft)) return;
      if (!linked.ok) {
        setNotice(warning(`구획에 연결하지 못했습니다. ${linked.message}`));
        return;
      }
      let nextDraft = linked.draft;
      let nextSaved = linked.saved;
      try {
        const loaded = await api.readConcept(edition.editionId, conceptKey);
        if (!sectionOpen(draft)) return;
        setConceptSource(loaded.concept);
        setConceptRevision(loaded.revision);
        setConceptLinks(loaded.concept.links);
        setSavedLinks(structuredClone(loaded.concept.links));
        setConfirmLinkIds([]);
        setConfirmEntryIds([]);
        nextDraft = { ...nextDraft, concept: loaded.draft };
        nextSaved = { ...nextSaved, concept: loaded.draft };
        setNotice("구획에 개념을 연결했습니다.");
      } catch (reason) {
        if (!sectionOpen(draft)) return;
        setNotice(
          warning(
            `구획에 개념을 연결했습니다. 개념 원고는 불러오지 못했습니다. ${messageOf(reason)}`,
          ),
        );
      }
      if (!sectionOpen(draft)) return;
      setConceptLink(null);
      setDraft(nextDraft);
      setSaved(structuredClone(nextSaved));
    } finally {
      setBusy(false);
    }
  }

  async function saveThenLeave() {
    const nav = pendingNav;
    if (!nav || !draft || !saved || leaving) return;
    setLeaving(true);
    try {
      let current = { draft, saved };
      const conceptStill =
        JSON.stringify(draft.concept) !== JSON.stringify(saved.concept) ||
        JSON.stringify(draft.picks) !== JSON.stringify(saved.picks) ||
        linksDirty;
      if (conceptStill) {
        const result = await persistConcept();
        if (!result.ok) return;
        current = { draft: result.draft, saved: result.saved };
      }
      if (manuscriptDirty(current.draft, current.saved)) {
        const ok = await saveDraft({ ...current, conceptSaved: true });
        if (!ok) return;
      }
      await finishNav(nav);
    } finally {
      setLeaving(false);
    }
  }

  function discardAndLeave() {
    const nav = pendingNav;
    if (!nav || leaving) return;
    setDraft(saved);
    setConceptLinks(savedLinks);
    setConfirmLinkIds([]);
    setConfirmEntryIds([]);
    void finishNav(nav);
  }

  /**
   * 발행 확정이 성공한 뒤 — 먼저 잠그고(편집 · 다시 확정을 막는다) 판본을 다시 읽는다.
   * 다시 읽기가 실패해도 발행은 이미 끝났다. 그때는 읽기만 다시 시도하게 한다.
   */
  async function refreshPublished(editionId: string, unknown = false) {
    // 읽는 동안에는 앞 상태(결과 불명 · 읽기 실패)를 그대로 둔다 — 판본을 실제로 읽은 뒤에만 거둔다.
    // 거듭 눌러 겹친 읽기는 마지막 것만 반영한다.
    const turn = ++publishReadTurn.current;
    try {
      const next = await api.openEdition(editionId);
      if (turn !== publishReadTurn.current) return;
      if (editionRef.current?.editionId !== editionId) return;
      setPublishRead(null);
      setEdition(next);
      if (next.structureSource?.edition?.status === "published") {
        markFinalized(editionId);
        setPublishStatus("finalized");
      }
    } catch (reason) {
      if (turn !== publishReadTurn.current) return;
      if (editionRef.current?.editionId !== editionId) return;
      // «발행은 완료되었습니다»는 이 화면이 확정한 판본에만 — 그냥 다시 읽기(열기 실패 뒤)가 실패한 초안에는
      // 띄우지 않는다(codex 넷째 재검토 4). 결과를 모르는 확정 뒤에는 그대로 알린다
      if (!unknown && !finalizedRef.current.has(editionId)) return;
      setPublishRead({ editionId, message: messageOf(reason), unknown });
    }
  }

  /**
   * 예약한(또는 이어 받은) 발행 작업을 끝까지 조판하고 확정한다 — 바쁨 표시는 부르는 쪽이 진다.
   * 그사이 다른 판본을 열었으면(판본 열기 차례가 바뀌면) 진행 · 결과를 지금 화면에 올리지 않는다(codex 재검토 3).
   */
  async function followPdf(id: string, reserved: PublishJob) {
    const live = () => showing(id);
    const result = await finishTextbookPdf(api, id, reserved, (job) => {
      if (!live()) return;
      setPdfJob(job);
      setPublishStatus(job.status);
      setIssues(job.issues);
    });
    if (result.status === "finalized") {
      // 발행은 끝났다 — 판본 번호로 잠근다(다른 판본 화면에는 영향이 없다). 알림 · 다시 읽기는 그 화면에서만
      markFinalized(id);
      if (!live()) return;
      setNotice("PDF가 완성되었습니다. 필요한 지면을 내려받으세요.");
      await refreshPublished(id);
    } else if (live())
      setNotice(warning("PDF를 만들지 못했습니다. 아래 항목을 확인해 주세요."));
  }

  /** «이어서 만들기» — 열린 요청을 새로 예약하지 않고 그 번호로 이어 간다 */
  async function continuePdf(id: string, job: PublishJob) {
    pdfRequest.current = {
      editionId: id,
      revision: editionRef.current?.aggregateRevision ?? 0,
      requestId: job.jobId,
    };
    setPdfRun(id, true);
    setNotice("앞서 시작한 PDF 조판을 이어서 만들고 있습니다.");
    try {
      await followPdf(id, job);
    } catch (reason) {
      if (!showing(id)) return;
      setNotice(warning(messageOf(reason)));
      if (outcomeUnknown(reason)) await refreshPublished(id, true);
    } finally {
      setPdfRun(id, false);
    }
  }

  /** 완성 보기(발행본)의 «세부 편집» — 흐름 밖에서 원고를 연다. 초안은 흐름 3단계가 세부 편집이다(2026-12-10) */
  function openDetailEdit() {
    setFlowStage(null);
    setSimplePreview(false);
    setMode("student");
    setPane("manuscript");
    // 띠를 넘기다 보던 구획에서 편집이 열린다 — 저장 안 한 수정이 있으면 이동 가드가 먼저 묻는다.
    const seen = visibleSection.current;
    if (seen && seen !== draft?.sectionId) selectSection(seen);
  }

  /**
   * 발행을 예약하거나, 이 판본에 살아 있는 요청이 있으면 그것을 이어 받는다 — «PDF 만들기»와 세부 편집의 «예약»이
   * 같이 쓴다(codex 넷째 재검토 5). 예약 전에 열린 요청을 묻고, 예약에는 본 값을 실어 그사이 다른 창이 먼저 예약했으면
   * 서버가 끊지 않고 409(그 번호)로 알린다 — 그때 다시 묻고 그 요청을 이어 받는다.
   * `beforeReserve` 가 false 면 예약하지 않고 null(사전 점검이 막았다). 그 판본이 화면에서 내려가도 null.
   */
  async function reserveOrJoin(
    id: string,
    revision: number,
    beforeReserve?: () => Promise<boolean>,
  ): Promise<{ job: PublishJob; joined: boolean } | null> {
    let open: PublishJob | null;
    try {
      open = await api.readOpenJob(id);
    } catch (reason) {
      throw new TextbookRequestError(
        "조판 상태를 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.",
        reason instanceof TextbookRequestError && reason.status
          ? reason.status
          : 503,
      );
    }
    if (!showing(id)) return null;
    const join = (job: PublishJob) => {
      pdfRequest.current = { editionId: id, revision, requestId: job.jobId };
      return { job, joined: true };
    };
    if (open && open.status !== "failed") return join(open);
    if (beforeReserve && !(await beforeReserve())) return null;
    if (
      pdfRequest.current?.editionId !== id ||
      pdfRequest.current.revision !== revision ||
      pdfJob?.status === "failed"
    )
      pdfRequest.current = {
        editionId: id,
        revision,
        requestId: newRequestId(),
      };
    try {
      const job = await api.reserve(
        id,
        pdfRequest.current.requestId,
        revision,
        open?.jobId ?? null,
      );
      return { job, joined: false };
    } catch (reason) {
      if (!(reason instanceof TextbookRequestError) || !reason.openRequestId)
        throw reason;
      const other = await api.readOpenJob(id);
      if (!showing(id)) return null;
      if (!other || other.status === "failed") throw reason;
      return join(other);
    }
  }

  async function makeSimplePdf() {
    if (!edition || busy || publishUnknown || refuseLocked()) return;
    if (dirtyRef.current) {
      setNotice(warning("수정한 원고를 저장한 뒤 PDF를 만들어 주세요."));
      return;
    }
    const id = edition.editionId;
    setPdfRun(id, true);
    setNotice("교재를 확인하고 PDF를 만들고 있습니다.");
    try {
      const started = await reserveOrJoin(
        id,
        edition.aggregateRevision,
        async () => {
          const checked = await api.preflight(id, newRequestId());
          // 그사이 다른 판본을 열었으면 이 점검 결과는 그 화면의 것이 아니다(codex 둘째 재검토 4)
          if (!showing(id)) return false;
          setIssues(checked.issues);
          if (checked.ok) return true;
          setPublishStatus("preflight-failed");
          setNotice(warning("PDF를 만들기 전에 아래 항목을 확인해 주세요."));
          return false;
        },
      );
      if (!started || !showing(id)) return;
      if (started.joined)
        setNotice("앞서 시작한 PDF 조판을 이어서 만들고 있습니다.");
      await followPdf(id, started.job);
    } catch (reason) {
      if (!showing(id)) return;
      setNotice(warning(messageOf(reason)));
      // 응답을 못 받았으면 발행됐는지 알 수 없다 — 다시 만들기 전에 판본 상태부터 읽는다
      if (outcomeUnknown(reason)) await refreshPublished(id, true);
    } finally {
      setPdfRun(id, false);
    }
  }

  /** 아래 바 «제목 바꾸기» — 판본 설정의 제목만 바꿔 저장한다(2단계에서 받던 제목 칸을 여기로 옮겼다 — 2026-12-10) */
  async function renameEdition(title: string) {
    if (!edition) return;
    if (refuseLocked()) return;
    if (!edition.structureSource) {
      setNotice(warning("설정 원본이 없어 제목을 저장하지 않습니다."));
      return;
    }
    const trimmed = title.trim();
    if (!trimmed) {
      setNotice(warning("제목을 입력해 주세요."));
      return;
    }
    const edited = applyEditionEdits(edition.structureSource, {
      title: trimmed,
    });
    if (!edited.ok) {
      setNotice(warning(edited.message));
      return;
    }
    if (!begin()) return;
    const target = edition.editionId;
    try {
      const next = await api.patchEdition({
        editionId: target,
        expectedRevision: edition.structureRevision,
        requestId: newRequestId(),
        source: edited.source,
      });
      if (!editionOpen(target)) return;
      setEdition(next);
      setRenameDraft(null);
      booksTurn.current += 1;
      setBooks((current) =>
        current
          ? current.map((row) =>
              row.activeEditionId === target
                ? { ...row, title: next.title }
                : row,
            )
          : current,
      );
      setNotice("제목을 바꿨습니다.");
    } catch (reason) {
      if (editionOpen(target)) setNotice(warning(messageOf(reason)));
    } finally {
      setBusy(false);
    }
  }

  /**
   * «이 구획 빼기» — 확인 창에서 [빼기]를 눌렀다. 빼고 나면 판본을 다시 읽고 그 다음 구획(없으면 앞 구획)을 연다.
   * 빼는 동안 다른 구획을 열어 고치면 늦은 응답이 그 원고를 비운다 — 이동과 입력을 막는다.
   */
  function removeSection() {
    setRemoveOpen(false);
    if (!edition || !draft) return;
    if (refuseLocked()) return;
    if (!begin()) return;
    const target = edition.editionId;
    const order = edition.units.flatMap((unit) =>
      unit.sections.map((section) => section.sectionId),
    );
    const at = order.indexOf(draft.sectionId);
    api
      .deleteSection(target, draft.sectionId, draft.revision, newRequestId())
      .then(() => api.openEdition(target))
      .then(async (next) => {
        if (!editionOpen(target)) return;
        setEdition(next);
        const left = new Set(
          next.units.flatMap((unit) =>
            unit.sections.map((section) => section.sectionId),
          ),
        );
        const following =
          order.slice(at + 1).find((id) => left.has(id)) ??
          order
            .slice(0, Math.max(0, at))
            .reverse()
            .find((id) => left.has(id));
        if (following) await loadSection(next, following);
        else {
          loadTurn.current += 1;
          setDraft(null);
          setSaved(null);
        }
        // 그사이 다른 판본이 열렸으면 그 화면에 알리지 않는다
        if (editionOpen(target)) setNotice("구획을 뺐습니다.");
      })
      .catch((reason: unknown) => setNotice(warning(messageOf(reason))))
      .finally(() => setBusy(false));
  }

  /** «더 보기 › 검수»의 사전 점검 — PDF 를 만들 때 막을 항목을 미리 본다 */
  function runPreflight() {
    if (!edition || refuseLocked()) return;
    const target = edition.editionId;
    setBusy(true);
    api
      .preflight(target, newRequestId())
      .then((result) => {
        if (!editionOpen(target)) return;
        setIssues(result.issues);
        setPublishStatus(result.ok ? "idle" : "preflight-failed");
      })
      .catch((reason: unknown) => setNotice(warning(messageOf(reason))))
      .finally(() => setBusy(false));
  }

  /** «더 보기 › 내보내기» — 교환 파일을 만들어 창 안에 내려받기 링크로 둔다 */
  function startExport(): boolean {
    if (!edition) return false;
    if (workDirty) {
      setNotice(warning("수정한 원고를 저장한 뒤 내보내 주세요."));
      return false;
    }
    const epoch = ++exportEpoch.current;
    const asked = {
      editionId: edition.editionId,
      revision: edition.aggregateRevision,
      title: edition.title,
    };
    setExportLink(null);
    api
      .readExport(asked.editionId)
      .then((link) => {
        const now = editionRef.current;
        if (
          epoch !== exportEpoch.current ||
          now?.editionId !== asked.editionId ||
          now.aggregateRevision !== asked.revision
        ) {
          // 그사이 다른 판본으로 옮겼거나 원고가 바뀌었다 — 지난 결과는 올리지 않는다
          URL.revokeObjectURL(link.href);
          return;
        }
        setExportLink({
          editionId: asked.editionId,
          revision: asked.revision,
          href: link.href,
          label: `${asked.title} 교환 파일`,
        });
      })
      .catch((reason: unknown) => setNotice(warning(messageOf(reason))));
    return true;
  }

  /** «더 보기»의 한 줄을 눌렀다 — 메뉴를 닫고 그 판을 창으로 연다(필요한 목록은 그때 읽는다) */
  function openSheet(next: Sheet) {
    setMoreOpen(false);
    if (!edition) return;
    // 창을 열 때 앞일의 알림은 걷는다 — 창 안에는 그 창에서 생긴 알림만 찍힌다(검토 2026-12-10 F1)
    setNotice(null);
    setConfigEdited(false);
    setConfigAsk(false);
    if (next === "export" && !startExport()) return;
    if (next === "assign")
      api
        .listAssignments(edition.editionId)
        .then(setAssignments)
        .catch((reason: unknown) => setNotice(warning(messageOf(reason))));
    if (next === "reissue") {
      void loadClasses().then(setReissueClasses);
      void loadUnits().then(setReissueUnits);
    }
    if (next === "video") {
      const policy = edition.config.videoPolicy;
      api
        .listVideos(edition.editionId)
        .then((rows) => setVideos(rows.map((row) => ({ ...row, policy }))))
        .catch((reason: unknown) => setNotice(warning(messageOf(reason))));
      api
        .listVideoChoices()
        .then(setVideoChoices)
        .catch((reason: unknown) => setNotice(warning(messageOf(reason))));
    }
    setSheet(next);
  }

  function closeSheet() {
    if (sheet === "export") forgetExport();
    setSheet(null);
    setConfigEdited(false);
    setConfigAsk(false);
  }

  /** «교재 설정»의 [취소] · Esc — 고친 칸이 있으면 한 번 묻는다(검토 2026-12-10 F2) */
  function cancelSheet() {
    if (sheet === "config" && configEdited) {
      setConfigAsk(true);
      return;
    }
    closeSheet();
  }

  // «더 보기» 메뉴 — 바깥을 누르거나 Esc 면 닫는다
  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        moreWrap.current?.contains(event.target)
      )
        return;
      setMoreOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMoreOpen(false);
      moreButton.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  async function saveLecture(
    lectureId: string,
    conceptKey: string,
    linked: boolean,
  ) {
    if (refuseLocked()) return;
    if (!edition?.structureSource || !draft) return;
    const edited = withConceptLecture(
      edition.structureSource,
      draft.unitKey,
      lectureId,
      conceptKey,
      linked,
    );
    if (!edited.ok) {
      setNotice(warning(edited.message));
      return;
    }
    if (!begin()) return;
    const previous = edition;
    try {
      const next = await api.patchEdition({
        editionId: edition.editionId,
        expectedRevision: edition.structureRevision,
        requestId: newRequestId(),
        source: edited.source,
      });
      if (!editionOpen(previous.editionId)) return;
      setEdition(next);
      setNotice(linked ? "강의를 연결했습니다." : "강의 연결을 뺐습니다.");
    } catch (reason) {
      if (!editionOpen(previous.editionId)) return;
      setEdition(previous);
      setNotice(warning(messageOf(reason)));
    } finally {
      setBusy(false);
    }
  }

  /**
   * 문항 하나의 작업 결과를 원고에 올린다. 이 작업들은 이동을 막지 않으므로, 응답이 왔을 때
   * 요청한 판본 · 구획이 아직 열려 있을 때만 올린다 — 다른 구획의 목록에 끼워 넣지 않는다.
   */
  function rememberItem(
    result: {
      item: SectionDetail["items"][number];
      aggregateRevision: number;
    },
    target: { editionId: string; sectionId: string },
  ) {
    setEdition((current) =>
      current && current.editionId === target.editionId
        ? { ...current, aggregateRevision: result.aggregateRevision }
        : current,
    );
    setDraft((current) =>
      current &&
      current.editionId === target.editionId &&
      current.sectionId === target.sectionId
        ? {
            ...current,
            aggregateRevision: result.aggregateRevision,
            items: current.items.some(
              (row) => row.itemId === result.item.itemId,
            )
              ? current.items.map((row) =>
                  row.itemId === result.item.itemId ? result.item : row,
                )
              : [...current.items, result.item],
          }
        : current,
    );
  }

  // 새로고침 · 탭 닫기 — 브라우저 기본 경고만 낼 수 있다(저장 · 버리기를 고르게 할 수 없다).
  // 저장 · 조판이 도는 동안에도 경고한다 — 닫으면 결과를 보지 못한다.
  useEffect(() => {
    if (!workDirty && !leaving && !busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [workDirty, leaving, busy]);

  // 작업실이 이 화면을 떠나려 한다(옆 메뉴 · 단축키 · 주소의 # · 뒤로가기) — `requestTextbookNavigation`.
  // 저장하지 않은 수정이 있으면 붙잡아 같은 확인 칸을 띄우고, 저장 · 조판 중이면 붙잡기만 한다.
  // 이 화면이 가려져 있을 때(다른 화면 사이의 이동)는 붙잡지 않는다 — 확인 칸이 보이지 않는다.
  useEffect(() => {
    // 상태가 바뀌어 다시 그려졌다 — 지난 승인은 여기서 끝난다
    approvedLeave.current = false;
    if (!workDirty && !busy && !leaving) return;
    const onLeave = (event: Event) => {
      // 방금 승인한 이동이 다시 물어 온 것이다(이 닫힘은 아직 옛 상태를 본다) — 붙잡지 않는다
      if (approvedLeave.current) return;
      const root = rootRef.current;
      if (!root || root.closest("[hidden]")) return;
      event.preventDefault();
      if (busy || leaving) {
        setNotice(warning("처리 중입니다. 끝난 뒤 다시 눌러 주세요."));
        return;
      }
      const proceed = (event as CustomEvent<Partial<TextbookLeaveDetail>>)
        .detail?.proceed;
      // 떠날 길을 받지 못했으면 붙잡기만 한다 — 저장한 뒤에도 갈 곳을 모른다
      if (typeof proceed !== "function") {
        setNotice(
          warning("저장하지 않은 수정이 있습니다. 저장한 뒤 이동해 주세요."),
        );
        return;
      }
      setPendingNav({ kind: "workspace", proceed });
    };
    window.addEventListener(TEXTBOOK_BEFORE_LEAVE, onLeave);
    return () => window.removeEventListener(TEXTBOOK_BEFORE_LEAVE, onLeave);
  }, [workDirty, busy, leaving]);

  // 앱 안 링크 — 이 화면이 보이는 동안 다른 경로로 나가는 링크를 누르면 먼저 묻는다.
  // 작업실의 다른 화면에 가려져 있을 때는 막지 않는다(막아도 확인 칸이 보이지 않는다).
  useEffect(() => {
    if (!workDirty) return;
    const onClick = (event: MouseEvent) => {
      const root = rootRef.current;
      if (!root || root.closest("[hidden]")) return;
      const href = leavingHref(event);
      if (!href) return;
      event.preventDefault();
      setPendingNav({ kind: "link", href });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [workDirty]);

  // 내보낸 파일은 그 판본 · 그 revision 의 것일 때만 보여 주고, 아니게 되면 주소를 해제한다
  const exportVisible =
    exportLink !== null &&
    edition !== null &&
    exportLink.editionId === edition.editionId &&
    exportLink.revision === edition.aggregateRevision;
  useEffect(() => {
    if (!exportLink) return;
    const href = exportLink.href;
    if (!exportVisible) {
      URL.revokeObjectURL(href);
      return;
    }
    return () => URL.revokeObjectURL(href);
  }, [exportLink, exportVisible]);

  /** 이 판본에 저장돼 있지만 어느 구획에도 놓이지 않은 개념 */
  const unattachedConcepts: NamedChoice[] = (material?.concepts ?? [])
    .filter((concept) => concept.sectionKey === null)
    .map((concept) => ({
      id: concept.conceptKey,
      label: `${concept.title} · ${concept.conceptKey}`,
    }));
  /** 영상을 걸 문항 — 지금 이 화면이 읽어 둔 확정본의 내용과 그 해시 */
  const videoSnapshots = (material?.items ?? []).flatMap((item) => {
    const snapshot = material?.snapshots.find(
      (row) => row.snapshotId === item.snapshotId,
    );
    return snapshot
      ? [
          {
            snapshotId: snapshot.snapshotId,
            label: `${item.displayNumber}번`,
            content: snapshot.payload.content,
            answer: snapshot.payload.answer,
            contentHash: snapshot.contentHash,
          },
        ]
      : [];
  });

  const order = draft
    ? orderBlankPicks(draft.picks)
    : { ok: true as const, groups: [] };
  const previewVariant =
    audience === "teacher" && mode === "teacher" ? "teacher" : "student";
  const preview = useMemo(() => {
    if (!edition || !draft) return null;
    return buildSectionPreview({
      edition,
      section: draft,
      variant: previewVariant,
      material,
      conceptSource,
    });
  }, [conceptSource, edition, draft, material, previewVariant]);
  const sectionLabels = useMemo(
    () =>
      edition
        ? simpleSectionLabels(
            edition,
            draft?.sectionId === navigationContents?.sectionId
              ? draft
              : navigationContents,
          )
        : new Map<string, string>(),
    [edition, draft, navigationContents],
  );
  /** 완성 보기의 띠 아래에 두는 구획 정답 메모 — 지면 밖의 글이다(PDF 에 인쇄되지 않는다) */
  const simpleAnswerNote = (() => {
    if (!draft) return null;
    const input = paperInput(
      draft,
      audience,
      audience === "teacher" ? mode : "student",
      "fit",
      draft.title,
    );
    return input.answerPlacement === "sheet" && input.answer ? (
      <div className={styles.note} role="note" aria-label="구획 정답 메모">
        <p>구획 정답 메모 · PDF에 인쇄되지 않음</p>
        <p>{input.answer}</p>
      </div>
    ) : null;
  })();

  const modes =
    audience === "teacher" ? (
      <PreviewModeButtons current={mode} onMode={setMode} />
    ) : null;
  const showSolutions =
    audience === "teacher" && mode === "solutions" && edition;
  /** 정답과 해설 별책 — 세부 편집의 지면 판(탭 패널)에도, «책 전체 보기» 창에도 그린다. 창 안의 것은 탭 패널이 아니다. */
  const solutionsIn = (pane: boolean) =>
    showSolutions ? (
      <SolutionsPreview
        key={`${edition.editionId}:${edition.aggregateRevision}`}
        api={api}
        edition={edition}
        dirty={workDirty}
        panelId={
          pane && !simplePreview ? `${editorTabsId}-preview-panel` : undefined
        }
        tabLabelledBy={
          pane && narrow && !simplePreview
            ? `${editorTabsId}-preview-tab`
            : undefined
        }
        modes={modes}
      />
    ) : null;
  const solutions = solutionsIn(true);
  const downloadKinds = new Set(
    edition?.pdfKinds ??
      pdfJob?.artifacts?.map(({ kind }) => kind) ?? [
        "student-pdf",
        "answer-pdf",
      ],
  );
  const sectionMeasureKey = draft
    ? `${draft.sectionId}:${previewVariant}:${draft.revision}:${draft.parity}:${draft.title}`
    : "";
  const sectionPreviewPanel = draft ? (
    <>
      <PreviewPane
        pageCount={
          sectionPages?.key === sectionMeasureKey ? sectionPages.count : null
        }
        panelId={!simplePreview ? `${editorTabsId}-preview-panel` : undefined}
        tabLabelledBy={
          narrow && !simplePreview ? `${editorTabsId}-preview-tab` : undefined
        }
        input={paperInput(
          draft,
          audience,
          audience === "teacher" ? mode : "student",
          "fit",
          draft.title,
        )}
        showModes={audience === "teacher"}
        onMode={setMode}
        renderPaper={renderPaper}
        measured={
          preview?.ok ? (
            <SectionMeasure
              key={sectionMeasureKey}
              onPageCount={(count) =>
                setSectionPages((current) =>
                  current?.key === sectionMeasureKey && current.count === count
                    ? current
                    : { key: sectionMeasureKey, count },
                )
              }
              model={preview.model}
              recallMeasurementModel={preview.recallMeasurementModel}
              dialogueMeasurementModel={preview.dialogueMeasurementModel}
              resources={preview.resources}
              label={sectionLabels.get(draft.sectionId) ?? draft.title}
              provisionalNotice={preview.provisionalNotice}
            />
          ) : null
        }
        unavailable={preview && !preview.ok ? preview.message : null}
      />
    </>
  ) : (
    <p className={styles.muted}>미리볼 구획이 없습니다.</p>
  );
  // «책 전체 보기» 창이 열려 있으면 별책은 창 안에 — 뒤의 판에는 이 구획 지면을 둔다(같은 별책을 둘 읽지 않는다)
  const previewPanel = (bookOpen ? null : solutions) ?? sectionPreviewPanel;

  /** 교재 만들기 흐름(1 · 2단계, 3단계 세부 편집)의 머리 — «← 교재 목록» + «교재 만들기» */
  const flowEdit = edition !== null && inFlow && !simplePreview;
  const flowHead = (creating && !edition) || flowEdit;
  /**
   * 창이 열려 있으면 알림은 그 창 머리 아래에 찍히고 화면 머리에서는 숨는다 — 창 밖은 흐린 바탕 뒤라 보이지 않는다
   * (검토 2026-12-10 F1). 창을 열 때 앞일의 알림은 걷으므로, 창 안의 알림은 그 창에서 생긴 것뿐이고, 닫을 때 걷는다(N1).
   */
  const dialogOpen =
    pickerOpen ||
    removeOpen ||
    bookOpen ||
    sheet !== null ||
    renameDraft !== null ||
    toolDialogs > 0;
  // 창 안에서 이미 본 알림은 창을 닫을 때 화면 머리에 다시 세우지 않는다 — 다시 세우면 «새 알림»으로 읽혀 알림 줄로
  // 스크롤하고, 도구 줄에서 일하던 화면이 위로 튄다(2차 검토 N1 — 570 → 139). 렌더 중에 걷어 그 알림이 머리에 한 번도
  // 그려지지 않게 한다. 창이 닫히며 새로 생긴 알림(«설정을 저장했습니다.»)은 다른 값이라 그대로 선다.
  if (dialogOpen && notice !== null && notice !== noticeInDialog)
    setNoticeInDialog(notice);
  if (!dialogOpen && noticeInDialog !== null) {
    setNoticeInDialog(null);
    if (notice === noticeInDialog) setNotice(null);
  }
  const headNotice = dialogOpen ? null : notice;
  const noticeContext = useMemo(
    () => ({
      notice: dialogOpen ? dialogNoticeOf(notice) : null,
      host: noticeHost,
    }),
    [notice, dialogOpen, noticeHost],
  );
  const dialogNotice = noticeContext.notice;

  // 창 안 알림의 문맥 — 원고 열의 도구 창이 같은 알림을 읽고, 열리면 화면 머리를 비운다(검토 2026-12-10 F1)
  const view = (
    <div
      ref={rootRef}
      className={styles.studio}
      data-narrow={narrow ? "true" : "false"}
    >
      <header className={styles.studioHead}>
        {edition || creating ? (
          // 교재 만들기 · 세부 편집 · 완성 보기의 머리 — 12-09 만들기 흐름 Hi-fi H1 의 머리 그대로(원장님 2026-12-10)
          <button
            type="button"
            className={styles.back}
            // 저장 · PDF 조판이 도는 동안에는 떠나지 않는다 — 끝난 결과를 놓친다
            disabled={edition !== null && busy}
            onClick={() =>
              edition ? requestNav({ kind: "list" }) : setCreating(false)
            }
          >
            <span aria-hidden="true">←</span> 교재 목록
          </button>
        ) : null}
        <div className={styles.headTitle}>
          <h1 data-flow={flowHead ? "true" : undefined}>
            {flowHead ? "교재 만들기" : "교재 제작"}
          </h1>
          {!edition && !creating ? (
            <p>만든 교재를 열어 보거나 새 교재를 만듭니다.</p>
          ) : null}
        </div>
        <div className={styles.end}>
          {!edition && !creating && books !== null ? (
            <button
              type="button"
              className={styles.primary}
              disabled={busy || addressReading > 0}
              onClick={() => {
                setNotice(null);
                // 앞서 시작한 판본 열기(주소 · 목록)의 늦은 응답은 버린다
                openTurn.current += 1;
                creatingRef.current = true;
                setCreating(true);
              }}
            >
              교재 만들기
            </button>
          ) : null}
          {edition && !simplePreview && !inFlow ? (
            <button
              type="button"
              className={styles.button}
              onClick={() => {
                closeWindows();
                setSimplePreview(true);
                setMode("student");
              }}
            >
              완성 교재 보기
            </button>
          ) : null}
          {edition && !simplePreview ? (
            <>
              <button
                ref={bookButton}
                type="button"
                className={styles.button}
                onClick={() => {
                  setMoreOpen(false);
                  setNotice(null);
                  setBookOpen(true);
                }}
              >
                책 전체 보기
              </button>
              <div className={styles.moreWrap} ref={moreWrap}>
                <button
                  ref={moreButton}
                  type="button"
                  className={styles.button}
                  aria-expanded={moreOpen}
                  aria-controls={moreMenuId}
                  onClick={() => setMoreOpen((open) => !open)}
                >
                  더 보기
                  {issues.length ? (
                    <span className={styles.count}>{issues.length}</span>
                  ) : null}
                  <span aria-hidden="true" className={styles.caret}>
                    ▾
                  </span>
                </button>
                {moreOpen ? (
                  <div
                    id={moreMenuId}
                    role="group"
                    aria-label="더 보기"
                    className={styles.moreMenu}
                  >
                    {(
                      [
                        ["review", true],
                        ["config", true],
                        ["export", true],
                        ["assign", published],
                        ["video", published],
                        ["reissue", published],
                      ] as const
                    ).map(([key, open]) => (
                      <button
                        key={key}
                        type="button"
                        className={styles.menuItem}
                        disabled={!open}
                        onClick={() => openSheet(key)}
                      >
                        {SHEET_TITLES[key]}
                        {key === "review" && issues.length ? (
                          <small>{issues.length}건</small>
                        ) : null}
                        {!open ? <small>발행 뒤</small> : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
          {edition && locked && openedOwner ? (
            <button
              type="button"
              className={styles.button}
              onClick={() => requestNav({ kind: "new-draft" })}
            >
              새 초안
            </button>
          ) : null}
        </div>
      </header>
      {edition && locked ? (
        <p className={styles.muted}>
          발행되었거나 보관된 교재입니다. 원고를 고치려면 새 초안을 만드세요.
        </p>
      ) : null}
      {loadError ? (
        <p className={styles.alert} role="alert">
          {loadError}
          <button
            type="button"
            className={styles.button}
            onClick={() => void loadBooks()}
          >
            다시 시도
          </button>
        </p>
      ) : null}
      {headNotice && !flowEdit ? (
        <p role="status">{noticeText(headNotice)}</p>
      ) : null}
      {pendingNav ? (
        // 보기 분기 밖에 둔다 — 완성 보기에서도 세부 편집에서도 같은 자리에 뜬다
        <div
          className={styles.note}
          role="group"
          aria-label="저장하지 않은 수정"
        >
          <p>저장하지 않은 수정이 있습니다.</p>
          <button
            type="button"
            className={styles.button}
            disabled={leaving || busy}
            onClick={() => void saveThenLeave()}
          >
            저장 후 이동
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={leaving || busy}
            onClick={discardAndLeave}
          >
            버리고 이동
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={leaving}
            onClick={() => setPendingNav(null)}
          >
            계속 편집
          </button>
        </div>
      ) : null}
      {edition && publishRead?.editionId === edition.editionId ? (
        <div className={styles.note} role="alert">
          <p>
            {publishRead.unknown
              ? "발행 결과를 확인하지 못했습니다. 판본 상태를 다시 불러와 확인해 주세요."
              : "발행은 완료되었습니다. 최신 판본 상태를 불러오지 못했습니다."}
          </p>
          <p>{publishRead.message}</p>
          <button
            type="button"
            className={styles.button}
            onClick={() =>
              void refreshPublished(publishRead.editionId, publishRead.unknown)
            }
          >
            판본 다시 불러오기
          </button>
        </div>
      ) : null}
      {books === null && !edition ? <p>교재를 불러오는 중입니다.</p> : null}
      {books !== null && !edition ? (
        <div className={styles.stack}>
          {creating ? (
            <AutoCreatePanel
              api={trackedQuickApi}
              onCancel={() => setCreating(false)}
              onCreated={async (result) => {
                const book: BookSummary = {
                  bookId: result.book.id,
                  title: result.book.title,
                  shared: result.book.visibility === "branch",
                  archived: result.book.archivedAt !== null,
                  activeEditionId:
                    result.book.draftEditionId ??
                    result.book.latestPublishedEditionId,
                  overview: result.book.overview ?? null,
                  createdAt: result.book.createdAt,
                };
                booksTurn.current += 1;
                setBooks((current) => [
                  ...(current ?? []).filter(
                    (row) => row.bookId !== book.bookId,
                  ),
                  book,
                ]);
                // 지금 다른 교재를 열고 있거나 다른 작업이 도는 중이면 그 화면을 밀어내지 않고 알리기만 한다.
                // 목록에 있으면(잠깐 다른 교재를 봤다 돌아왔어도) 만든 교재를 바로 연다 — 생성 단추 화면으로 돌아오면
                // «안 만들어졌다» 로 읽혀 같은 교재를 거듭 만들게 된다(원장님 2026-12-04, 같은 교재 세 권).
                // 이 함수는 생성을 시작한 때의 것이라 지금 상태는 ref 로 본다.
                if (editionRef.current !== null || busyOps.current > 0) {
                  setNotice(
                    `${book.title} 교재를 만들었습니다. 목록에서 열 수 있습니다.${result.warnings.length ? ` ${result.warnings.join(" ")}` : ""}`,
                  );
                  return;
                }
                setCreating(false);
                const opened = await openBook(book);
                if (opened === null) {
                  // 만들기는 됐다 — 열기만 실패했다. «안 만들어졌다»로 읽혀 또 만들지 않게 알린다
                  setNotice((previous) => {
                    const reason = noticeText(previous);
                    return warning(
                      `${book.title} 교재를 만들었지만 열지 못했습니다. 목록에서 다시 여세요.${reason ? ` ${reason}` : ""}`,
                    );
                  });
                  return;
                }
                setFlowStage({ editionId: opened.editionId });
                setNotice(
                  `${result.problemCount}문제와 ${result.conceptCount}개 개념을 담았습니다. 고칠 구획을 골라 고치고, 다 되면 아래 «PDF 만들기»를 누릅니다.${result.warnings.length ? ` ${result.warnings.join(" ")}` : ""}`,
                );
              }}
            />
          ) : null}
          {!creating && books.length > 0 ? (
            <section className={styles.panel}>
              <h2 id="textbook-made-books">만든 교재</h2>
              <p className={styles.muted}>
                배정·학습 기록과 다른 교재의 파생 판본이 없는 교재는 발행 후에도
                삭제할 수 있습니다.
              </p>
              <BookTable
                books={books}
                busy={busy}
                onOpen={(book) => void openBook(book)}
                onResume={(book) => void resumeBook(book)}
                onDelete={(book) => {
                  if (
                    !window.confirm(
                      `«${book.title}» 교재를 삭제하시겠습니까? 삭제한 교재는 복구할 수 없으며, 인쇄한 QR은 더 이상 열리지 않습니다.`,
                    )
                  )
                    return;
                  setBusy(true);
                  api
                    .deleteBook(book.bookId)
                    .then(() => {
                      booksTurn.current += 1;
                      setBooks((current) =>
                        (current ?? []).filter(
                          (row) => row.bookId !== book.bookId,
                        ),
                      );
                      setNotice("교재를 지웠습니다.");
                    })
                    .catch((reason: unknown) =>
                      setNotice(warning(messageOf(reason))),
                    )
                    .finally(() => setBusy(false));
                }}
              />
            </section>
          ) : null}
          {!creating && books.length === 0 ? (
            <p className={styles.muted}>
              아직 만든 교재가 없습니다. «교재 만들기»로 시작하세요.
            </p>
          ) : null}
        </div>
      ) : null}
      {edition && simplePreview
        ? (() => {
            const actions = (
              <>
                <button
                  type="button"
                  className={styles.button}
                  onClick={openDetailEdit}
                >
                  세부 편집
                </button>
                {!locked ? (
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={busy || publishUnknown}
                    aria-describedby={`pdf-publish-note-${edition.editionId}`}
                    onClick={() => void makeSimplePdf()}
                  >
                    {busy ? "PDF를 만들고 있습니다…" : "PDF 만들기"}
                  </button>
                ) : null}
                {published ? (
                  <>
                    {(
                      [
                        ["student-pdf", "student", "학생용"],
                        ["teacher-pdf", "teacher", "교사용"],
                        ["solutions-pdf", "solutions", "정답과 해설"],
                        ["answer-pdf", "answers", "기존 답지"],
                      ] as const
                    )
                      .filter(([kind]) => downloadKinds.has(kind))
                      .map(([kind, view, label]) => (
                        <a
                          key={kind}
                          className={
                            view === "student" ? styles.primary : styles.button
                          }
                          href={`/api/textbook/editions/${edition.editionId}/pdf?kind=${view}`}
                          download
                        >
                          {label} PDF 내려받기
                        </a>
                      ))}
                    <BindingFilesButton
                      api={api}
                      editionId={edition.editionId}
                      cover={bindingCover(edition.structureSource?.config)}
                      className={styles.button}
                    />
                  </>
                ) : null}
              </>
            );
            const body = (
              <>
                {!locked ? (
                  <p
                    className={styles.muted}
                    id={`pdf-publish-note-${edition.editionId}`}
                  >
                    PDF가 완성되면 이 판본이 발행되어 원고가 잠깁니다.
                    수정하려면 새 초안을 만드세요.
                  </p>
                ) : null}
                {busy && pdfJob ? (
                  <p role="status">
                    PDF 조판 {pdfJob.completedSteps ?? 0}/
                    {pdfJob.totalSteps ?? "…"}
                  </p>
                ) : null}
                {issues.length ? <ReviewTable issues={issues} /> : null}
                {draft &&
                audience === "teacher" &&
                draft.templateKey.startsWith("auto-lesson") ? (
                  <p className={styles.muted}>
                    개념 원고 준비됨 · 어휘와 수업 흐름은 전체 편집 검수 전
                  </p>
                ) : null}
                {/* 교재 전체를 한 띠로 옆으로 넘겨 본다 — 구획 단추 벽 · 이전/다음 · 배율 단추를 대신한다 */}
                {solutions ?? (
                  <BookPreview
                    api={api}
                    edition={edition}
                    variant={previewVariant}
                    material={material}
                    materialReady={
                      loadedMaterial?.editionId === edition.editionId
                    }
                    labels={sectionLabels}
                    currentSectionId={draft?.sectionId ?? null}
                    seed={
                      draft
                        ? {
                            section: draft,
                            conceptSource,
                            conceptRevision,
                            dirty: workDirty,
                          }
                        : null
                    }
                    cache={bookCache}
                    modes={modes}
                    footer={simpleAnswerNote}
                    onVisibleSection={(sectionId) => {
                      visibleSection.current = sectionId;
                    }}
                  />
                )}
              </>
            );
            return (
              <div className={styles.stack}>
                <div className={styles.simpleHead}>
                  <h2>{edition.title}</h2>
                  <div className={styles.row}>{actions}</div>
                </div>
                {body}
              </div>
            );
          })()
        : null}
      {edition && !simplePreview
        ? (() => {
            // 3단계 «세부 편집»(원장님 2026-12-10 — Wire B2 · Hi-fi H1 + 대사 줄 색 띠): 위 «고치는 구획» 한 줄 +
            // 원고 | 지면 두 칸. 순서는 2단계에서만 정한다 — 위로/아래로 · 끌기 · 새 구획 · 새 단원이 없다.
            const all = edition.units.flatMap((unit) => unit.sections);
            const position = draft
              ? all.findIndex((row) => row.sectionId === draft.sectionId)
              : -1;
            const unitTitle = edition.units.find(
              (unit) => unit.unitKey === draft?.unitKey,
            )?.title;
            const labelOf = (sectionId: string, title: string) =>
              sectionLabels.get(sectionId) ?? title;
            const currentLabel = draft
              ? labelOf(draft.sectionId, draft.title)
              : "";
            const cur = (
              <div
                className={styles.curLine}
                role="group"
                aria-label="고치는 구획"
              >
                <span className={styles.curKey}>고치는 구획</span>
                {draft ? (
                  <>
                    {unitTitle ? (
                      <span className={styles.curUnit}>{unitTitle} ›</span>
                    ) : null}
                    <span className={styles.curTitle}>
                      <SectionName label={currentLabel} />
                    </span>
                    {position >= 0 ? (
                      <span className={styles.curPos}>
                        {all.length}구획 가운데 {position + 1}번째
                      </span>
                    ) : null}
                    {workDirty ? (
                      <span className={styles.dirtyTag}>저장 전</span>
                    ) : null}
                  </>
                ) : (
                  <span className={styles.muted}>구획이 없습니다.</span>
                )}
                <span className={styles.end}>
                  {draft && !locked ? (
                    <button
                      ref={removeButton}
                      type="button"
                      className={styles.dangerText}
                      disabled={frozen}
                      onClick={() => {
                        setNotice(null);
                        setRemoveOpen(true);
                      }}
                    >
                      이 구획 빼기
                    </button>
                  ) : null}
                  <button
                    ref={pickerButton}
                    type="button"
                    className={styles.button}
                    disabled={all.length === 0}
                    onClick={() => {
                      setPickerQuery("");
                      setNotice(null);
                      setPickerOpen(true);
                    }}
                  >
                    구획 고르기
                  </button>
                </span>
              </div>
            );
            const query = pickerQuery.trim();
            const pickerUnits = edition.units
              .map((unit) => ({
                unit,
                rows: unit.sections.filter((section) =>
                  labelOf(section.sectionId, section.title).includes(query),
                ),
              }))
              .filter(({ rows }) => rows.length > 0);
            const picker = pickerOpen ? (
              <PickerDialog
                title="구획 고르기"
                titleAside={
                  <span className={styles.muted}>{all.length}구획</span>
                }
                onClose={() => setPickerOpen(false)}
                returnFocus={pickerButton}
                notice={dialogNotice?.text}
                noticeTone={dialogNotice?.tone}
                footer={
                  <p className={styles.muted}>
                    순서는 2단계(구성 확인)에서 정했습니다. 여기서는 고칠 구획만
                    고릅니다.
                  </p>
                }
              >
                <div className={styles.pickerSearchRow}>
                  {/* 돋보기는 제품의 공용 아이콘(문제은행 · 영어 문제 찾기와 같은 것 — 2차 검토 S5) */}
                  <span className={styles.pickerSearchIcon} aria-hidden="true">
                    <Icon name="search" size={18} />
                  </span>
                  <input
                    type="search"
                    className={styles.pickerSearch}
                    aria-label="구획 이름으로 찾기"
                    placeholder="구획 이름으로 찾기"
                    value={pickerQuery}
                    onChange={(event) => setPickerQuery(event.target.value)}
                  />
                </div>
                <div
                  role="radiogroup"
                  aria-label="구획"
                  className={styles.pickerList}
                >
                  {pickerUnits.map(({ unit, rows }) => (
                    <div key={unit.unitKey}>
                      <p className={styles.pickerChapter}>{unit.title}</p>
                      {rows.map((section) => {
                        const label = labelOf(section.sectionId, section.title);
                        const current = section.sectionId === draft?.sectionId;
                        const flag =
                          current && workDirty
                            ? "저장 전"
                            : section.status === "needs-review"
                              ? "검수 필요"
                              : section.status === "error"
                                ? "오류"
                                : null;
                        return (
                          <label
                            key={section.sectionId}
                            className={styles.pickerOption}
                          >
                            <input
                              type="radio"
                              name="textbook-section-picker"
                              aria-label={label}
                              checked={current}
                              onChange={() => {
                                setPickerOpen(false);
                                selectSection(section.sectionId);
                              }}
                            />
                            <span>
                              <SectionName label={label} />
                            </span>
                            {flag ? (
                              <small className={styles.flag}>{flag}</small>
                            ) : current ? (
                              <small>지금 고치는 구획</small>
                            ) : null}
                          </label>
                        );
                      })}
                    </div>
                  ))}
                  {pickerUnits.length === 0 ? (
                    <p className={styles.muted}>찾는 구획이 없습니다.</p>
                  ) : null}
                </div>
              </PickerDialog>
            ) : null;
            const remove =
              removeOpen && draft ? (
                <PickerDialog
                  title="이 구획 빼기"
                  size="fit"
                  cancelLabel="취소"
                  doneLabel="빼기"
                  doneTone="danger"
                  doneDisabled={frozen}
                  onCancel={() => setRemoveOpen(false)}
                  onClose={removeSection}
                  returnFocus={removeButton}
                  notice={dialogNotice?.text}
                  noticeTone={dialogNotice?.tone}
                >
                  <div className={styles.dialogBody}>
                    <p>
                      <strong>{currentLabel}</strong> 구획을 이 교재에서 뺍니다.
                      담긴 문제 배치도 함께 빠지며 되돌릴 수 없습니다.
                    </p>
                  </div>
                </PickerDialog>
              ) : null;
            const wholeBook = bookOpen ? (
              <PickerDialog
                title="책 전체 보기"
                width="wide"
                onClose={() => setBookOpen(false)}
                returnFocus={bookButton}
                notice={dialogNotice?.text}
                noticeTone={dialogNotice?.tone}
              >
                {/* 완성 보기와 같이 — 별책을 고르면 띠 대신 별책 */}
                {solutionsIn(false) ?? (
                  <BookPreview
                    api={api}
                    edition={edition}
                    variant={previewVariant}
                    material={material}
                    materialReady={
                      loadedMaterial?.editionId === edition.editionId
                    }
                    labels={sectionLabels}
                    currentSectionId={draft?.sectionId ?? null}
                    seed={
                      draft
                        ? {
                            section: draft,
                            conceptSource,
                            conceptRevision,
                            dirty: workDirty,
                          }
                        : null
                    }
                    cache={bookCache}
                    modes={modes}
                    bare
                    onPickSection={(sectionId) => {
                      setBookOpen(false);
                      if (sectionId !== draft?.sectionId)
                        selectSection(sectionId);
                    }}
                  />
                )}
              </PickerDialog>
            ) : null;
            const sheetBody =
              sheet === "review" ? (
                <div className={styles.stack}>
                  <div className={styles.row}>
                    <p className={styles.muted}>
                      {publishHeadline(publishStatus)}
                    </p>
                    {!locked ? (
                      <button
                        type="button"
                        className={`${styles.button} ${styles.end}`}
                        disabled={busy || publishUnknown}
                        onClick={runPreflight}
                      >
                        사전 점검
                      </button>
                    ) : null}
                  </div>
                  <ReviewTable issues={issues} titled={false} />
                  {draft &&
                  audience === "teacher" &&
                  draft.templateKey.startsWith("auto-lesson") ? (
                    // 자동 수업 원고의 검수 상태 — 늘 같은 내부 상태라 지면 판이 아니라 검수에 둔다(검토 2026-12-10)
                    <p className={styles.muted}>
                      개념 원고 준비됨 · 어휘와 수업 흐름은 전체 편집 검수 전
                    </p>
                  ) : null}
                </div>
              ) : sheet === "config" ? (
                <>
                  {configAsk ? (
                    <div
                      className={`${styles.note} ${styles.askRow}`}
                      role="group"
                      aria-label="저장하지 않은 설정"
                    >
                      <p>저장하지 않은 설정이 있습니다.</p>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={() => setConfigAsk(false)}
                      >
                        계속 편집
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={closeSheet}
                      >
                        버리고 닫기
                      </button>
                    </div>
                  ) : null}
                  <ConfigPanel
                    formId={CONFIG_FORM_ID}
                    onEdit={() => setConfigEdited(true)}
                    frozen={frozen}
                    title={edition.title}
                    volumeCode={edition.config.volumeCode}
                    pageTarget={String(
                      edition.structureSource?.config.pageBudget.target ?? "",
                    )}
                    videoPolicy={edition.config.videoPolicy}
                    studentSolutionPolicy={edition.config.studentSolutionPolicy}
                    print={
                      edition.structureSource?.config.print
                        ? {
                            coverMode:
                              edition.structureSource.config.print.coverMode,
                            firstPhysicalPageIndex:
                              edition.structureSource.config.print
                                .firstPhysicalPageIndex,
                          }
                        : undefined
                    }
                    locked={locked}
                    onSave={(value) => {
                      if (refuseLocked()) return;
                      if (!edition.structureSource) {
                        setNotice(
                          warning("설정 원본이 없어 저장하지 않습니다."),
                        );
                        return;
                      }
                      if (
                        value.title.trim() === "" ||
                        value.volumeCode.trim() === ""
                      ) {
                        setNotice(warning("제목과 권 코드가 필요합니다."));
                        return;
                      }
                      const pages = Number(value.pageTarget);
                      if (
                        value.pageTarget.trim() !== "" &&
                        (!Number.isSafeInteger(pages) || pages < 1)
                      ) {
                        setNotice(warning("목표 쪽수는 1 이상의 정수입니다."));
                        return;
                      }
                      let firstPhysicalPageIndex: number | undefined;
                      if (value.firstPhysicalPageIndex !== undefined) {
                        const page = Number(value.firstPhysicalPageIndex);
                        if (
                          !Number.isInteger(page) ||
                          page < 1 ||
                          page > 1000
                        ) {
                          setNotice(warning("첫 쪽은 1부터 1000까지입니다."));
                          return;
                        }
                        firstPhysicalPageIndex = page;
                      }
                      const edited = applyEditionEdits(
                        edition.structureSource,
                        {
                          title: value.title.trim(),
                          volumeCode: value.volumeCode.trim(),
                          videoPolicy: value.videoPolicy,
                          studentSolutionPolicy: value.studentSolutionPolicy,
                          ...(value.pageTarget.trim() === ""
                            ? {}
                            : { pageTarget: pages }),
                          ...(value.coverMode
                            ? { coverMode: value.coverMode }
                            : {}),
                          ...(firstPhysicalPageIndex !== undefined
                            ? { firstPhysicalPageIndex }
                            : {}),
                        },
                      );
                      if (!edited.ok) {
                        setNotice(warning(edited.message));
                        return;
                      }
                      // 설정 저장도 판본을 바꾼다 — 다른 작업과 겹쳐 돌지 않고, 응답은 그 판본에만 올린다
                      if (!begin()) return;
                      const target = edition.editionId;
                      api
                        .patchEdition({
                          editionId: edition.editionId,
                          expectedRevision: edition.structureRevision,
                          requestId: newRequestId(),
                          source: edited.source,
                        })
                        .then((next) => {
                          if (!editionOpen(target)) return;
                          setEdition(next);
                          // 저장되면 창을 닫는다 — 결과는 화면 머리에(«제목 바꾸기»와 같다)
                          setSheet((current) =>
                            current === "config" ? null : current,
                          );
                          setConfigEdited(false);
                          setConfigAsk(false);
                          setNotice("설정을 저장했습니다.");
                        })
                        .catch((reason: unknown) => {
                          if (editionOpen(target))
                            setNotice(warning(messageOf(reason)));
                        })
                        .finally(() => setBusy(false));
                    }}
                  />
                </>
              ) : sheet === "export" ? (
                exportVisible && exportLink ? (
                  <a
                    className={styles.primary}
                    href={exportLink.href}
                    download={`textbook-${exportLink.editionId}-r${exportLink.revision}.json`}
                  >
                    {exportLink.label}
                  </a>
                ) : (
                  <p className={styles.muted}>교환 파일을 만드는 중입니다.</p>
                )
              ) : sheet === "assign" ? (
                <AssignmentPanel
                  rows={assignments}
                  unavailable={
                    published
                      ? null
                      : "발행한 판본만 배정할 수 있습니다. «PDF 만들기»로 발행한 뒤 배정하세요."
                  }
                  onLoadClasses={loadClasses}
                  onLoadStudents={loadStudents}
                  onCreate={(kind, id, label) => {
                    const target =
                      kind === "class"
                        ? { kind, classId: id, label }
                        : { kind, studentId: id, label };
                    api
                      .createAssignment({
                        editionId: edition.editionId,
                        requestId: newRequestId(),
                        target,
                        startsAt: new Date().toISOString(),
                        expiresAt: null,
                      })
                      .then((row) =>
                        setAssignments((current) => [...current, row]),
                      )
                      .catch((reason: unknown) =>
                        setNotice(warning(messageOf(reason))),
                      );
                  }}
                  onRevoke={(assignmentId) => {
                    api
                      .revokeAssignment(
                        edition.editionId,
                        assignmentId,
                        newRequestId(),
                      )
                      .then(() =>
                        setAssignments((current) =>
                          current.map((row) =>
                            row.assignmentId === assignmentId
                              ? { ...row, revoked: true }
                              : row,
                          ),
                        ),
                      )
                      .catch((reason: unknown) =>
                        setNotice(warning(messageOf(reason))),
                      );
                  }}
                />
              ) : sheet === "reissue" ? (
                <ReissuePanel
                  items={(material?.items ?? []).map((item) => ({
                    itemId: item.itemId,
                    label: item.displayNumber,
                  }))}
                  classes={reissueClasses}
                  units={reissueUnits}
                  onSubmit={(input) => {
                    if (input.itemIds.length === 0) {
                      setNotice(warning("문항을 고르세요."));
                      return;
                    }
                    api
                      .reissue({
                        editionId: edition.editionId,
                        requestId: newRequestId(),
                        itemIds: input.itemIds,
                        classId: input.classId,
                        ...(input.title ? { title: input.title } : {}),
                        testType: input.testType,
                        rangeEndUnitId: input.rangeEndUnitId,
                      })
                      .then((result) => {
                        setNotice(
                          `시험지 ${result.problemCount}문항을 만들었습니다. 제목은 저장되지 않았습니다.`,
                        );
                        const href = `/tests/${result.testId}`;
                        if (
                          /^\/tests\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
                            href,
                          )
                        ) {
                          router.push(href);
                        }
                      })
                      .catch((reason: unknown) =>
                        setNotice(warning(messageOf(reason))),
                      );
                  }}
                />
              ) : sheet === "video" ? (
                <VideoPanel
                  rows={videos}
                  choices={videoChoices}
                  snapshots={videoSnapshots}
                  onCreate={(title, providerVideoId) => {
                    if (!title || !providerVideoId) {
                      setNotice(
                        warning(
                          "영상 제목과 유튜브 주소(또는 영상 ID)가 필요합니다.",
                        ),
                      );
                      return;
                    }
                    api
                      .createVideo({
                        requestId: newRequestId(),
                        title,
                        providerVideoId,
                      })
                      .then((row) => {
                        setVideoChoices((current) => [
                          ...current.filter(
                            (choice) => choice.id !== row.videoId,
                          ),
                          {
                            id: row.videoId,
                            label: `${row.label} · ${providerVideoId}`,
                          },
                        ]);
                        setNotice(
                          "영상을 등록했습니다. 문항을 골라 연결하세요.",
                        );
                      })
                      .catch((reason: unknown) =>
                        setNotice(warning(messageOf(reason))),
                      );
                  }}
                  onBind={(snapshotId, videoId, contentHash) => {
                    if (!snapshotId || !videoId || !contentHash) {
                      setNotice(
                        warning(
                          "문항과 영상을 고르고 문항 내용을 확인해 주세요.",
                        ),
                      );
                      return;
                    }
                    api
                      .bindVideo({
                        snapshotId,
                        requestId: newRequestId(),
                        videoId,
                        startSeconds: 0,
                        endSeconds: null,
                        status: "draft",
                        contentHash,
                      })
                      .then((row) =>
                        setVideos((current) => [
                          ...current,
                          { ...row, policy: edition.config.videoPolicy },
                        ]),
                      )
                      .catch((reason: unknown) =>
                        setNotice(warning(messageOf(reason))),
                      );
                  }}
                  onUpdate={(bindingId, status, policy, contentHash) => {
                    const current = videos.find(
                      (row) => row.bindingId === bindingId,
                    );
                    if (!current) return;
                    api
                      .updateVideo({
                        bindingId,
                        requestId: newRequestId(),
                        status,
                        policy,
                        videoId: current.videoId,
                        startSeconds: current.startSeconds,
                        endSeconds: current.endSeconds,
                        // 검수자가 이 화면에서 본 내용의 해시 — 보낼 때 최신 값을 다시 읽어 채우지 않는다
                        contentHash,
                      })
                      .then((next) =>
                        setVideos((current) =>
                          current.map((row) =>
                            row.bindingId === next.bindingId ? next : row,
                          ),
                        ),
                      )
                      .catch((reason: unknown) =>
                        setNotice(warning(messageOf(reason))),
                      );
                  }}
                />
              ) : null;
            const sheetWindow = sheet ? (
              <PickerDialog
                title={SHEET_TITLES[sheet]}
                size={sheet === "export" || sheet === "config" ? "fit" : "fill"}
                onClose={closeSheet}
                returnFocus={moreButton}
                notice={dialogNotice?.text}
                noticeTone={dialogNotice?.tone}
                // 교재 설정은 «제목 바꾸기»와 같은 꼴 — [취소] [저장], 저장은 폼 제출(검토 2026-12-10 F2)
                {...(sheet === "config"
                  ? {
                      cancelLabel: "취소",
                      doneLabel: "저장",
                      doneForm: CONFIG_FORM_ID,
                      doneDisabled: locked || frozen || busy,
                      onCancel: cancelSheet,
                    }
                  : {})}
              >
                {sheet === "review" ||
                sheet === "export" ||
                sheet === "config" ? (
                  // 검수 · 내보내기 · 교재 설정은 판(.panel)이 아니다 — 창 몸통의 여백을 준다(F8)
                  <div className={styles.dialogBody}>{sheetBody}</div>
                ) : (
                  sheetBody
                )}
              </PickerDialog>
            ) : null;
            const rename =
              renameDraft !== null ? (
                <PickerDialog
                  title="제목 바꾸기"
                  size="fit"
                  cancelLabel="취소"
                  doneLabel="저장"
                  doneDisabled={busy || renameDraft.trim() === ""}
                  onCancel={() => setRenameDraft(null)}
                  onClose={() => void renameEdition(renameDraft)}
                  returnFocus={renameButton}
                  notice={dialogNotice?.text}
                  noticeTone={dialogNotice?.tone}
                >
                  <form
                    className={styles.dialogBody}
                    onSubmit={(event) => {
                      event.preventDefault();
                      void renameEdition(renameDraft);
                    }}
                  >
                    <label className={styles.field}>
                      <span>교재 제목</span>
                      <input
                        value={renameDraft}
                        maxLength={120}
                        onChange={(event) => setRenameDraft(event.target.value)}
                      />
                    </label>
                  </form>
                </PickerDialog>
              ) : null;
            const pdfStepsList =
              pdfJob || published ? (
                <ol
                  className={styles.pdfSteps}
                  aria-label="조판 진행"
                  aria-live="polite"
                >
                  {(
                    [
                      ["초안 담기", "done"],
                      [
                        "PDF 조판",
                        published
                          ? "done"
                          : busy && pdfJob
                            ? "running"
                            : "waiting",
                      ],
                      ["발행 · 내려받기", published ? "done" : "waiting"],
                    ] as const
                  ).map(([label, state]) => (
                    <li key={label} data-state={state}>
                      <span aria-hidden="true">
                        {state === "done"
                          ? "✓"
                          : state === "running"
                            ? "…"
                            : "·"}
                      </span>
                      {label}
                      {label === "PDF 조판" && state === "running" && pdfJob
                        ? ` ${pdfJob.completedSteps ?? 0}/${pdfJob.totalSteps ?? "…"}`
                        : ""}
                      <span className={styles.visuallyHidden}>
                        {state === "done"
                          ? " · 끝"
                          : state === "running"
                            ? " · 진행 중"
                            : " · 대기"}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : null;
            const body = (
              <div className={styles.stack}>
                {inFlow ? pdfStepsList : null}
                {issues.length && publishStatus === "preflight-failed" ? (
                  <ReviewTable issues={issues} />
                ) : null}
                {cur}
                <div
                  className={styles.tabs}
                  role="tablist"
                  aria-label="편집 칸"
                  onKeyDown={(event) => {
                    if (
                      event.altKey ||
                      event.ctrlKey ||
                      event.metaKey ||
                      !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                        event.key,
                      )
                    )
                      return;
                    event.preventDefault();
                    const next =
                      event.key === "Home"
                        ? "manuscript"
                        : event.key === "End"
                          ? "preview"
                          : pane === "manuscript"
                            ? "preview"
                            : "manuscript";
                    setPane(next);
                    event.currentTarget
                      .querySelector<HTMLButtonElement>(
                        `[data-editor-tab="${next}"]`,
                      )
                      ?.focus();
                  }}
                >
                  <button
                    type="button"
                    className={styles.tab}
                    role="tab"
                    id={`${editorTabsId}-manuscript-tab`}
                    data-editor-tab="manuscript"
                    aria-selected={pane === "manuscript"}
                    tabIndex={pane === "manuscript" ? 0 : -1}
                    aria-controls={`${editorTabsId}-manuscript-panel`}
                    onClick={() => setPane("manuscript")}
                  >
                    원고
                  </button>
                  <button
                    type="button"
                    className={styles.tab}
                    role="tab"
                    id={`${editorTabsId}-preview-tab`}
                    data-editor-tab="preview"
                    aria-selected={pane === "preview"}
                    tabIndex={pane === "preview" ? 0 : -1}
                    aria-controls={`${editorTabsId}-preview-panel`}
                    onClick={() => setPane("preview")}
                  >
                    지면
                  </button>
                </div>
                <div className={styles.workspace} data-pane={pane}>
                  <div
                    // 원고도 지면 열과 같은 판 — 시안 H1 은 같은 꼴의 판 둘(검토 2026-12-10 S4)
                    className={`${styles.panel} ${styles.manuscript}`}
                    id={`${editorTabsId}-manuscript-panel`}
                    role={narrow ? "tabpanel" : undefined}
                    aria-labelledby={
                      narrow ? `${editorTabsId}-manuscript-tab` : undefined
                    }
                  >
                    {draft ? (
                      <SectionEditor
                        draft={draft}
                        editionId={edition.editionId}
                        audience={audience}
                        locked={locked}
                        existingBlankItems={conceptSource?.blankItems ?? []}
                        confirmEntryIds={confirmEntryIds}
                        onConfirmEntries={setConfirmEntryIds}
                        conceptChanged={conceptManuscriptChanged(
                          saved?.concept ?? null,
                          draft.concept,
                        )}
                        conceptLinks={conceptLinks}
                        confirmLinkIds={confirmLinkIds}
                        onConceptLinks={(links, ids) => {
                          setConceptLinks(links);
                          setConfirmLinkIds(ids);
                        }}
                        conflictMessage={conflict?.message ?? null}
                        serverText={conflict?.serverText ?? null}
                        showServer={showServer}
                        orderMessage={order.ok ? null : order.message}
                        diffSummary={diffSummary}
                        saving={busy}
                        frozen={frozen}
                        savedBlocks={saved?.blocks}
                        onChange={(next) => {
                          if (
                            conceptManuscriptChanged(
                              draft.concept,
                              next.concept,
                            )
                          ) {
                            setConfirmLinkIds([]);
                            setConfirmEntryIds([]);
                            setDraft({
                              ...next,
                              picks: next.picks.map((pick) => ({
                                ...pick,
                                confirmRequested: false,
                              })),
                            });
                            return;
                          }
                          setDraft(next);
                        }}
                        onSave={() => void saveDraft()}
                        onToggleServer={() => setShowServer((value) => !value)}
                        onCopy={() => requestNav({ kind: "new-draft" })}
                        onCapture={(testId, problemIds) => {
                          if (refuseLocked()) return;
                          // 가져오기는 구획을 바꾼다 — 도는 동안 이동 · 입력 · 다시 누르기를 막아, 늦은 응답이 덮을 것을 만들지 않는다
                          if (!begin()) return;
                          const currentDraft = draft;
                          const currentSaved = saved;
                          // 화면 안의 이동은 busy 가 막지만, 주소 동기화는 다른 판본을 열 수 있다 — 응답을 올리기 전에 다시 본다
                          const here = () => sectionOpen(currentDraft);
                          api
                            .captureItems({
                              editionId: edition.editionId,
                              sectionId: draft.sectionId,
                              expectedRevision: edition.aggregateRevision,
                              requestId: newRequestId(),
                              testId: testId || null,
                              problemIds,
                            })
                            .then(async (result) => {
                              setEdition((current) =>
                                current &&
                                current.editionId === edition.editionId
                                  ? {
                                      ...current,
                                      aggregateRevision:
                                        result.aggregateRevision,
                                    }
                                  : current,
                              );
                              const excludedNotice = captureExclusionNotice(
                                result.excluded,
                              );
                              if (excludedNotice)
                                setNotice(warning(excludedNotice));
                              // 문항은 서버에 담겼다 — 지금 화면이 그 구획이 아니면 그 구획을 다시 열 때 보인다
                              if (!here()) return;
                              try {
                                const fresh = await api.getSection(
                                  edition.editionId,
                                  currentDraft.sectionId,
                                );
                                if (!here()) return;
                                // 다시 읽은 구획에는 개념 원고와 백지 선택이 없다(따로 저장한다) — 저장본의 것을 이어 둔다
                                const aligned = {
                                  ...fresh,
                                  aggregateRevision: result.aggregateRevision,
                                  concept: currentSaved?.concept ?? null,
                                  picks: currentSaved?.picks ?? [],
                                };
                                setDraft(
                                  currentSaved
                                    ? mergeCapturedSection(
                                        currentDraft,
                                        currentSaved,
                                        aligned,
                                      )
                                    : aligned,
                                );
                                setSaved(structuredClone(aligned));
                              } catch (reason) {
                                setNotice(
                                  warning(
                                    `${messageOf(reason)} 문항은 담겼습니다. 구획을 다시 열면 붙은 블록이 보입니다.`,
                                  ),
                                );
                                // 서버는 이번에 담은 문항만 돌려준다 — 이미 있던 목록에 더한다
                                setDraft((current) =>
                                  current &&
                                  current.editionId ===
                                    currentDraft.editionId &&
                                  current.sectionId === currentDraft.sectionId
                                    ? {
                                        ...current,
                                        items: [
                                          ...current.items.filter(
                                            (old) =>
                                              !result.items.some(
                                                (item) =>
                                                  item.itemId === old.itemId,
                                              ),
                                          ),
                                          ...result.items,
                                        ],
                                        aggregateRevision:
                                          result.aggregateRevision,
                                      }
                                    : current,
                                );
                              }
                            })
                            .catch((reason: unknown) =>
                              setNotice(warning(messageOf(reason))),
                            )
                            .finally(() => setBusy(false));
                        }}
                        onDiff={(itemId) => {
                          api
                            .diffItem(edition.editionId, itemId)
                            .then((diff) => setDiffSummary(diff.summary))
                            .catch((reason: unknown) =>
                              setNotice(warning(messageOf(reason))),
                            );
                        }}
                        onRecapture={(itemId) => {
                          if (refuseLocked()) return;
                          // 문항 하나의 작업도 원고를 바꾼다 — 다른 작업과 겹쳐 돌지 않는다
                          if (!begin()) return;
                          const target = {
                            editionId: edition.editionId,
                            sectionId: draft.sectionId,
                          };
                          api
                            .recaptureItem(
                              edition.editionId,
                              itemId,
                              newRequestId(),
                              edition.aggregateRevision,
                            )
                            .then((result) => rememberItem(result, target))
                            .catch((reason: unknown) =>
                              setNotice(warning(messageOf(reason))),
                            )
                            .finally(() => setBusy(false));
                        }}
                        onLoadLinks={async (itemId) => {
                          try {
                            const detail = await api.readItemDetail(
                              edition.editionId,
                              itemId,
                            );
                            if (detail.candidates.length === 0) {
                              setNotice(
                                warning("연결할 은행 문항이 없습니다."),
                              );
                            }
                            return detail.candidates;
                          } catch (reason) {
                            setNotice(warning(messageOf(reason)));
                            return [];
                          }
                        }}
                        onLink={(itemId, problemId) => {
                          if (refuseLocked()) return;
                          if (!problemId) {
                            setNotice(warning("연결할 은행 문항을 고르세요."));
                            return;
                          }
                          if (!begin()) return;
                          const target = {
                            editionId: edition.editionId,
                            sectionId: draft.sectionId,
                          };
                          api
                            .linkItem(
                              edition.editionId,
                              itemId,
                              newRequestId(),
                              edition.aggregateRevision,
                              problemId,
                            )
                            .then((result) => rememberItem(result, target))
                            .catch((reason: unknown) =>
                              setNotice(warning(messageOf(reason))),
                            )
                            .finally(() => setBusy(false));
                        }}
                        onRegister={async (itemId, fields) => {
                          if (refuseLocked()) return null;
                          if (!begin()) return null;
                          const target = {
                            editionId: edition.editionId,
                            sectionId: draft.sectionId,
                          };
                          try {
                            const result = await api.registerItem(
                              edition.editionId,
                              itemId,
                              newRequestId(),
                              edition.aggregateRevision,
                              fields,
                            );
                            rememberItem(result, target);
                            setNotice(
                              `검수 대기 문항 ${result.problem.problemCode}을 등록했습니다. 연결은 따로 고릅니다.`,
                            );
                            return result.candidates;
                          } catch (reason) {
                            setNotice(warning(messageOf(reason)));
                            return null;
                          } finally {
                            setBusy(false);
                          }
                        }}
                        onLoadUnits={loadUnits}
                        onLoadProblems={loadProblems}
                        onLoadClasses={() => loadClasses("test-source")}
                        onLoadStudents={loadStudents}
                        onLoadTests={loadTests}
                        onCreateConcept={(conceptKey, title) => {
                          if (refuseLocked()) return;
                          if (!conceptKey || !title) {
                            setNotice(warning("개념 키와 제목이 필요합니다."));
                            return;
                          }
                          const concept: ConceptDraft = {
                            conceptKey,
                            title,
                            kind: "정의",
                            goal: "",
                            prerequisites: "",
                            definition: "",
                            conditions: "",
                            examples: "",
                            counterexamples: "",
                            misconceptions: "",
                            explainPrompt: "",
                            blankForms: ["term", "cloze"],
                          };
                          setConceptSource(null);
                          setConceptRevision(0);
                          setConceptLinks([]);
                          setSavedLinks([]);
                          setConfirmLinkIds([]);
                          setConfirmEntryIds([]);
                          setDraft({ ...draft, concept });
                        }}
                        onSaveConcept={() => {
                          // 개념 저장도 원고를 덮는 응답이다 — 도는 동안 입력과 다시 누르기를 막는다
                          if (!begin()) return;
                          void persistConcept().finally(() => setBusy(false));
                        }}
                        unattachedConcepts={unattachedConcepts}
                        onAttachConcept={(conceptKey) =>
                          void attachExistingConcept(conceptKey)
                        }
                        conceptLinkFailure={
                          conceptLink?.sectionId === draft.sectionId
                            ? conceptLink.message
                            : null
                        }
                        onRetryConceptLink={() => void retryConceptLink()}
                        onSearchCatalog={(query) => {
                          // 찾은 항목은 찾기를 누른 구획에만 더한다 — 그사이 연 다른 구획에 섞지 않는다.
                          // 찾는 동안 다른 작업이 시작되면 늦게 온 항목이 그 작업의 결과에 섞인다 — 같이 줄을 세운다.
                          if (!begin()) return;
                          const target = {
                            editionId: draft.editionId,
                            sectionId: draft.sectionId,
                          };
                          api
                            .searchCatalog(query)
                            .then((picks) =>
                              setDraft((current) =>
                                current &&
                                current.editionId === target.editionId &&
                                current.sectionId === target.sectionId
                                  ? {
                                      ...current,
                                      picks: [...current.picks, ...picks],
                                    }
                                  : current,
                              ),
                            )
                            .catch((reason: unknown) =>
                              setNotice(warning(messageOf(reason))),
                            )
                            .finally(() => setBusy(false));
                        }}
                        dirty={workDirty}
                        dirtyPlaces={
                          saved
                            ? changedPlaces(draft, saved) + (linksDirty ? 1 : 0)
                            : 0
                        }
                        theme={edition.structureSource?.config.theme}
                        lectureLink={
                          <LectureLink
                            disabled={locked || frozen}
                            conceptKey={draft.concept?.conceptKey ?? null}
                            sourceUnitIds={sourceUnitIdsFor(
                              edition.structureSource,
                              draft.unitKey,
                            )}
                            refs={lectureRefsFor(
                              edition.structureSource,
                              draft.unitKey,
                            )}
                            onFind={async () => {
                              const unitIds = sourceUnitIdsFor(
                                edition.structureSource,
                                draft.unitKey,
                              );
                              try {
                                const rows = [];
                                for (const unitId of unitIds) {
                                  rows.push(
                                    ...(await api.listUnitLectures(unitId)),
                                  );
                                }
                                return rows;
                              } catch (reason) {
                                setNotice(warning(messageOf(reason)));
                                return [];
                              }
                            }}
                            onLink={(lectureId) => {
                              const conceptKey = draft.concept?.conceptKey;
                              if (!conceptKey) return;
                              void saveLecture(lectureId, conceptKey, true);
                            }}
                            onUnlink={(lectureId, conceptKey) => {
                              void saveLecture(lectureId, conceptKey, false);
                            }}
                          />
                        }
                        lectureSummary={(() => {
                          const conceptKey = draft.concept?.conceptKey;
                          if (!conceptKey) return undefined;
                          if (
                            sourceUnitIdsFor(
                              edition.structureSource,
                              draft.unitKey,
                            ).length === 0
                          )
                            return "연결할 차시 없음";
                          const count = lectureRefsFor(
                            edition.structureSource,
                            draft.unitKey,
                          ).filter(
                            (ref) => ref.conceptKey === conceptKey,
                          ).length;
                          return count > 0 ? `연결 ${count}개` : "없음";
                        })()}
                        observation={
                          edition.structureSource?.edition?.status ===
                            "published" && draft.concept ? (
                            <ObservationForm
                              onLoadClasses={loadClasses}
                              onLoadStudents={loadStudents}
                              onSubmit={(studentId, form, observation) => {
                                if (
                                  !studentId ||
                                  !observation ||
                                  !draft.concept
                                ) {
                                  setNotice(
                                    warning("학생과 관찰 내용이 필요합니다."),
                                  );
                                  return;
                                }
                                api
                                  .recordObservation({
                                    editionId: edition.editionId,
                                    conceptKey: draft.concept.conceptKey,
                                    requestId: newRequestId(),
                                    studentId,
                                    form,
                                    observation,
                                  })
                                  .then((saved) => {
                                    const state =
                                      saved.reviewStatus === "checked"
                                        ? "확인했습니다."
                                        : saved.reviewStatus === "needs-review"
                                          ? "다시 볼 기록입니다."
                                          : "검수 전입니다.";
                                    setNotice(
                                      `종이 활동을 기록했습니다. ${state}`,
                                    );
                                  })
                                  .catch((reason: unknown) =>
                                    setNotice(warning(messageOf(reason))),
                                  );
                              }}
                            />
                          ) : null
                        }
                      />
                    ) : (
                      <p className={styles.muted}>구획이 없습니다.</p>
                    )}
                  </div>
                  {previewPanel}
                </div>
                {picker}
                {remove}
                {wholeBook}
                {sheetWindow}
                {rename}
              </div>
            );
            if (!inFlow) return body;
            const pdfNoteId = `pdf-publish-note-${edition.editionId}`;
            return (
              <CreateFrame
                notice={noticeText(headNotice)}
                noticeKind={
                  headNotice !== null && typeof headNotice !== "string"
                    ? headNotice.kind
                    : undefined
                }
                noticeStamp={headNotice}
                bar={
                  <CreateBar
                    title={edition.title}
                    titleAction={
                      !locked ? (
                        <button
                          ref={renameButton}
                          type="button"
                          className={styles.textButton}
                          disabled={busy}
                          onClick={() => {
                            setNotice(null);
                            setRenameDraft(edition.title);
                          }}
                        >
                          제목 바꾸기
                        </button>
                      ) : null
                    }
                    detail={
                      published
                        ? "PDF 완성"
                        : busy && pdfJob
                          ? `PDF 조판 ${pdfJob.completedSteps ?? 0}/${pdfJob.totalSteps ?? "…"}`
                          : `초안 · ${all.length}구획${
                              // 시안 H1 «초안 · 15구획 · 24문제 · 9개 개념» — 판본의 재료를 읽은 뒤에(검토 2026-12-10 S1)
                              material
                                ? ` · ${material.items.length}문제 · ${material.concepts.length}개 개념`
                                : ""
                            }`
                    }
                  >
                    {!locked ? (
                      <>
                        <span className={styles.barNote} id={pdfNoteId}>
                          PDF가 완성되면 이 판본이 발행되어 원고가 잠깁니다.
                          수정하려면 새 초안을 만드세요.
                        </span>
                        <button
                          type="button"
                          className={styles.primary}
                          disabled={busy || publishUnknown}
                          aria-describedby={pdfNoteId}
                          onClick={() => void makeSimplePdf()}
                        >
                          {pdfRuns[edition.editionId]
                            ? "PDF를 만들고 있습니다…"
                            : "PDF 만들기"}
                        </button>
                      </>
                    ) : null}
                    {published
                      ? (
                          [
                            ["student-pdf", "student", "학생용"],
                            ["teacher-pdf", "teacher", "교사용"],
                            ["solutions-pdf", "solutions", "정답과 해설"],
                            ["answer-pdf", "answers", "기존 답지"],
                          ] as const
                        )
                          .filter(([kind]) => downloadKinds.has(kind))
                          .map(([kind, view, label]) => (
                            <a
                              key={kind}
                              className={
                                view === "student"
                                  ? styles.primary
                                  : styles.button
                              }
                              href={`/api/textbook/editions/${edition.editionId}/pdf?kind=${view}`}
                              download
                            >
                              {label} PDF 내려받기
                            </a>
                          ))
                      : null}
                    {published ? (
                      <BindingFilesButton
                        api={api}
                        editionId={edition.editionId}
                        cover={bindingCover(edition.structureSource?.config)}
                        className={styles.button}
                      />
                    ) : null}
                  </CreateBar>
                }
              >
                {body}
              </CreateFrame>
            );
          })()
        : null}
    </div>
  );
  return (
    <StudioNoticeContext.Provider value={noticeContext}>
      {view}
    </StudioNoticeContext.Provider>
  );
}

/** 구획의 구별 이름 — «소단원 · 갈래» 의 갈래는 옅게(Hi-fi H1 고치는 구획 줄 · 고르기 창) */
function SectionName({ label }: { label: string }) {
  const at = label.indexOf(" · ");
  if (at < 0) return <>{label}</>;
  return (
    <>
      {label.slice(0, at)}
      <i> · {label.slice(at + 3)}</i>
    </>
  );
}

/** «제본소 파일» 창이 앞표지 · 책등에 싣는 교재 설정 — 발행한 판본의 설정에서 */
function bindingCover(
  config:
    | {
        title: string;
        displayCode: string;
        schoolLevel: BindingCoverFields["schoolLevel"];
        grade: number;
        semester: 1 | 2;
        volume: number;
        academy?: BindingCoverFields["academy"];
      }
    | undefined,
): BindingCoverFields | null {
  if (!config) return null;
  return {
    title: config.title,
    displayCode: config.displayCode,
    schoolLevel: config.schoolLevel,
    grade: config.grade,
    semester: config.semester,
    volume: config.volume,
    academy: config.academy,
  };
}
