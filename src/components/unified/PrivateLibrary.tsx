"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CONCEPT_BLANK_TITLE_MAX } from "@/contracts/conceptBlank.contract";
import type {
  DocumentKind,
  PrivateDocument,
  PrivateDocumentSummary,
  StoredLibraryKind,
} from "@/contracts/privateWorkspace.contract";
import {
  DOCUMENT_KINDS,
  ENGLISH_DOCUMENT_KIND_ENTRIES,
  documentKey,
  isEnglishDocumentKind,
  pairedDocumentKind,
  storedDocumentKindLabel,
} from "@/contracts/privateWorkspace.contract";
import type { DocumentWorkflow } from "@/contracts/workspaceWorkflow.contract";
import { workspaceLibraryLabel } from "@/contracts/accountAccess.contract";
import ConfirmDialog from "./ConfirmDialog";
import { ConfirmWorkspaceOwner } from "./WorkspaceMasked";
import { onWindowReturn } from "../onWindowReturn";
import { readFailure } from "../readFailure";
import { PrivateCloudClient, cloudError } from "./privateCloudClient";
import WorkspacePageHeader from "./WorkspacePageHeader";
import { formatDraftDate } from "./WorkroomHome";
import WorkProgress from "./WorkProgress";
import Icon from "./WorkspaceIcon";
import ListPager, { LIST_PAGE_SIZE, pageCount } from "./ListPager";
import { libraryDocumentInfo } from "./libraryDocumentInfo";
import LibraryFilterBar, {
  type LibraryKindFilter,
  type LibraryScope,
  type LibrarySort,
  type LibraryTagFilter,
  type LibraryTagScope,
} from "./LibraryFilterBar";
import {
  SHEET_TAGS,
  TAGGABLE_DOCUMENT_KINDS,
  type SheetTag,
} from "@/contracts/sheetTag.contract";
import {
  PendingGradingStrip,
  PublishDialog,
  issuedClassCount,
  GradedExamReportLinks,
} from "./ExamPublicationParts";
import { loadExamPublications } from "./examPublicationClient";
import type { ExamPublicationList } from "@/contracts/examPublication.contract";
import p from "./ExamPublication.module.css";
import s from "./PrivateLibrary.module.css";
import o from "./print/OutputExtras.module.css";

export type LibraryOpenOptions = {
  mode: "resume";
  workflow?: DocumentWorkflow;
};
const STAGE_LABEL: Record<DocumentWorkflow["step"], string> = {
  import: "원본 가져오기",
  order: "쪽 순서",
  crop: "문제 잘라내기",
  scope: "1 범위 설정",
  review: "2 문항 검토",
  output: "3 양식 구성·출력",
};
/**
 * 수정 아이콘이 실제로 닿는 자리 — 작업실의 열기 배선과 같아야 한다(2026-10-16 외부 검토 P2).
 * 시험지 · 연산은 출력 설정, 추출 자료는 문항 검토 단계(`onOpenExtraction` 이 `step: "review"`), 개념 백지는 그 탭.
 */
const EDIT_TITLE: Readonly<Record<DocumentKind, string>> = {
  draft: "수정 · 출력 설정 열기",
  arithmeticSheet: "수정 · 출력 설정 열기",
  extraction: "수정 · 문항 검토 열기",
  conceptBlank: "수정 · 개념 백지 열기",
};
/**
 * 저장본 한 줄 — 수학 종류 넷 또는 오늘 영어의 둘(`product="english"`). 영어 종류는 짝인 수학 종류
 * (`pairedDocumentKind` — 영어 시험지 ↔ 시험지 · 영어 작업 ↔ 추출한 자료)의 규칙으로 열고 고친다.
 */
type LibrarySummary = PrivateDocumentSummary<StoredLibraryKind>;
/** 연산 쓰기 문이 닫혀 있을 때 — 읽기는 되고 바꾸는 것만 막는다(`arithmeticDocumentPolicy`). */
const ARITHMETIC_READ_ONLY = "연산 연습지 저장 준비 중 · 지금은 읽기만 됩니다";
/** 태그 거름(W8) — null 은 «태그 전체», "none" 은 «태그 없음»(시험지 · 연산 연습지 가운데 태그가 없는 것). */
type TagFilter = LibraryTagFilter;
/** 태그가 붙는 종류 — 수학은 시험지 · 연산 연습지, 영어는 시험지(영어 ④ 도 수학 시험지와 같은 꼴이다). */
const MATH_TAGS: LibraryTagScope = {
  kinds: TAGGABLE_DOCUMENT_KINDS,
  only: "시험지 · 연산만",
  note: "태그는 시험지 · 연산 연습지에만 있습니다.",
};
const ENGLISH_TAGS: LibraryTagScope = {
  kinds: ["englishDraft"],
  only: "시험지만",
  note: "태그는 시험지에만 있습니다.",
};
/**
 * «어디서 담아 만들었나»(원장님 2026-12-09 «분류도 잘 되게 어디에서 담아서 완성한건지») — 시험지가 기록한 출처 길
 * (`workflow.source`)로만 읽는다. 기록이 없는 옛 시험지는 표지 없이 둔다(지어내지 않는다).
 */
export type LibraryOrigin = { id: string; label: string };
const BANK_ORIGIN: LibraryOrigin = { id: "bank", label: "문제은행" };
const EXTRACTION_ORIGIN: LibraryOrigin = {
  id: "extraction",
  label: "문제 추출",
};
/**
 * 영어 «시험지 만들기»(2026-12-09 «저장되게 만든다»)가 저장한 시험지 — 수학 «시험지 만들기»와 같은 기록(`source = "bank"`)이다.
 * 문항의 출처는 둘이다 — 지문 문항 은행(`englishBank` 표지 · 2026-12-26)과 저장된 문제 세트(AI 제작 세트).
 */
const ENGLISH_BANK_ORIGIN: LibraryOrigin = {
  id: "englishBank",
  label: "지문 문항 은행",
};
const ENGLISH_SET_ORIGIN: LibraryOrigin = {
  id: "englishSet",
  label: "AI 제작 세트",
};
/** 영어 «시험지 만들기»의 시험지인가 — 여는 길이 «문제 추출» ④ 가 아니라 그 화면이다. */
const isEnglishExamSheet = (item: LibrarySummary) =>
  item.kind === "englishDraft" && item.workflow?.source === "bank";
function documentOrigin(item: LibrarySummary): LibraryOrigin | undefined {
  if (pairedDocumentKind(item.kind) !== "draft") return undefined;
  if (item.workflow?.source === "bank")
    return !isEnglishDocumentKind(item.kind)
      ? BANK_ORIGIN
      : item.workflow.englishBank
        ? ENGLISH_BANK_ORIGIN
        : ENGLISH_SET_ORIGIN;
  if (item.workflow?.source === "extraction") return EXTRACTION_ORIGIN;
  return undefined;
}
/** 거르기 값 — 종류 칸의 «담은 곳» 묶음은 `from:` 을 붙여 종류 값과 가른다. */
const ORIGIN_PREFIX = "from:";
/**
 * 과목 쪽이 같은 목록에 더하는 줄(영어 «AI 제작 세트» — 2026-12-09 «내 시험지 화면을 수학/영어 통일»).
 * 계정 자료가 아니라 이름 고치기 · 지우기는 그 줄의 편집 화면이 진다 — 목록은 여는 단추만 세운다.
 */
export type LibraryExtraRow = {
  key: string;
  title: string;
  problemCount: number;
  createdAt: string;
  updatedAt: string;
  /** 상태 표지(영어 세트의 «초안 · 검토 중 · 검토 완료») */
  status?: string;
  /** 이름에 덧붙이는 정보 — 영어 세트는 «학교 · 학년 · 시험» */
  context?: string;
  /** `groups` 의 id — 좁히기 칸이 고른 값과 같을 때만 남는다 */
  group?: string;
  origin?: LibraryOrigin;
  /**
   * 이 계정의 자료인가 — «내 자료만»이 거른다. 없으면 이 계정의 것으로 본다(영어 세트 · 듣기 세트는 계정의 범위로 읽어 온다).
   * 수학 «오늘의 테스트»는 학원 범위로 읽어 와 동료의 시험이 섞이므로 줄마다 적는다.
   */
  owned?: boolean;
  /** 수정 아이콘의 풀이 — 없으면 «수정 · 편집 화면 열기» */
  openTitle?: string;
  onOpen?: () => void;
  /** 관리 칸의 글자 단추 — 영어 세트의 «시험지 만들기» */
  action?: { label: string; onClick: () => void };
};
export type LibraryExtraSource = {
  kind: { id: string; label: string };
  rows: readonly LibraryExtraRow[];
  unauthorized?: boolean;
  loading: boolean;
  error?: string;
  onRefresh: () => void;
  /** 목록 아래 한 줄 안내(오늘의 테스트 «최근 200개만») */
  notice?: string;
  /** «담은 곳» 묶음에 더할 출처 — 줄의 `origin` 과 같은 값 */
  origins?: readonly LibraryOrigin[];
  /** 좁히기 칸 이름(영어 «시험») — `groups` 가 비면 칸을 세우지 않는다 */
  groupName?: string;
  groups?: readonly { id: string; label: string; section?: string }[];
};
/** 목록의 한 줄 — 계정 자료(`doc`) 또는 과목 쪽이 더한 줄(`extra`). 거르기 · 세기는 이 꼴 하나로 한다. */
type Entry = {
  key: string;
  id: string;
  kind: string;
  title: string;
  tag?: SheetTag;
  updatedAt: string;
  problemCount: number;
  origin?: LibraryOrigin;
  group?: string;
  doc?: LibrarySummary;
  extra?: LibraryExtraRow;
  /** 과목 쪽 줄의 종류 이름(표지) */
  extraLabel?: string;
};
const NO_EXTRAS: readonly LibraryExtraSource[] = [];
function isWorkingDocument(item: LibrarySummary) {
  return Boolean(
    item.workflow &&
    !(item.kind === "arithmeticSheet" && item.workflow.step === "output"),
  );
}
type PrivateLibraryProps = {
  /**
   * 오늘 영어 «내 시험지»(2026-12-08 «영어 작업도 계정에» · 2026-12-09 «수학/영어 통일») — 영어 작업 · 영어 시험지만 받아 오고,
   * 머리 · 단추 · 거르기 줄 · 목록은 수학과 같다(과목 낱말만 다르다). 반에 내기 · 작업 파일 불러오기는 영어에 길이 없어 세우지 않는다.
   */
  product?: "english";
  /** 계정 저장소 — 없으면(개발 모드) 계정 자료를 읽지 않고 `extras` 줄만 선다. */
  storageScope?: string;
  /** 과목 쪽이 같은 목록에 더하는 줄 — 영어 AI 제작 세트 · 듣기 세트. 종류 하나에 묶음 하나. */
  extras?: readonly LibraryExtraSource[];
  branchId?: string | null;
  canExport: boolean;
  canStudio: boolean;
  /** 문제은행 메뉴 — 은행에서 만든 시험지의 범위 · 검토 단계는 이 메뉴가 있어야 되돌아간다. */
  canBank?: boolean;
  onOpenDraft: (
    id: string,
    options?: LibraryOpenOptions,
  ) => void | Promise<void>;
  onOpenExtraction: (id: string, options?: LibraryOpenOptions) => void;
  /** 개념 백지 메뉴가 있나 — 없으면 저장한 개념 백지를 열 수 없다(이름 변경 · 삭제는 된다). */
  canConceptBlank?: boolean;
  onOpenConceptBlank?: (id: string) => void | Promise<void>;
  canArithmetic?: boolean;
  onOpenArithmetic?: (
    id: string,
    options?: LibraryOpenOptions,
  ) => void | Promise<void>;
  /**
   * 영어 «시험지 만들기»의 시험지를 그 화면에서 연다(2026-12-09) — 없으면 그 줄은 열 수 없다(이름 변경 · 삭제는 된다).
   * 편집은 «3 양식 구성·출력», 이어서 작업은 기록된 단계(`options.workflow.step`).
   */
  onOpenEnglishSheet?: (
    id: string,
    options?: LibraryOpenOptions,
  ) => void | Promise<void>;
  onImport?: () => void;
  onNew?: () => void;
  /** 과목 쪽이 머리 단추 줄에 더하는 것 — 영어 «지문 과제» */
  headerActions?: ReactNode;
  /** 서버 삭제가 끝난 뒤 이 브라우저에 남은 복구 자료를 치운다 — 실패해도 삭제는 되돌아오지 않는다. */
  onDeleted?: (item: LibrarySummary) => void | Promise<void>;
};

export default function PrivateLibrary(props: PrivateLibraryProps) {
  // Account changes must discard the previous owner's rows and pending dialogs.
  return (
    <PrivateLibraryContent
      key={`${props.product ?? "math"}:${props.storageScope ?? ""}:${props.branchId ?? ""}`}
      {...props}
    />
  );
}

type CleanupFailure = {
  key: string;
  item: LibrarySummary;
  message: string;
  retrying: boolean;
};

function PrivateLibraryContent({
  product,
  storageScope,
  extras = NO_EXTRAS,
  branchId,
  canExport,
  canStudio,
  canBank = false,
  onOpenDraft,
  onOpenExtraction,
  canConceptBlank = false,
  onOpenConceptBlank,
  canArithmetic = false,
  onOpenArithmetic,
  onOpenEnglishSheet,
  onImport,
  onNew,
  headerActions,
  onDeleted,
}: PrivateLibraryProps) {
  const client = useMemo(
    () => (storageScope ? new PrivateCloudClient(storageScope) : null),
    [storageScope],
  );
  const english = product === "english";
  const headingId = useId();
  const tagScope = english ? ENGLISH_TAGS : MATH_TAGS;
  const isTaggable = useCallback(
    (kind: string) => tagScope.kinds.includes(kind),
    [tagScope],
  );
  const kindEntries = useMemo(
    () => [
      ...(english ? ENGLISH_DOCUMENT_KIND_ENTRIES : DOCUMENT_KINDS),
      ...extras.map((source) => source.kind),
    ],
    [english, extras],
  );
  const origins = useMemo(
    () => [
      ...(english
        ? [EXTRACTION_ORIGIN, ENGLISH_BANK_ORIGIN, ENGLISH_SET_ORIGIN]
        : [BANK_ORIGIN, EXTRACTION_ORIGIN]),
      ...extras.flatMap((source) => source.origins ?? []),
    ],
    [english, extras],
  );
  const [items, setItems] = useState<LibrarySummary[]>([]);
  const [arithmeticWritable, setArithmeticWritable] = useState(true);
  const [loading, setLoading] = useState(Boolean(storageScope));
  const [error, setError] = useState("");
  const [libraryDenied, setLibraryDenied] = useState(false);
  const [publicationDenied, setPublicationDenied] = useState(false);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<LibraryKindFilter>("all");
  const [group, setGroup] = useState("");
  const [tag, setTag] = useState<TagFilter>(null);
  /** 종류 칸의 값 — «담은 곳»을 고르면 종류는 전체로 본다(태그 거름이 쉬지 않는다). */
  const originFilter = kind.startsWith(ORIGIN_PREFIX)
    ? kind.slice(ORIGIN_PREFIX.length)
    : null;
  const kindFilter = originFilter === null ? kind : "all";
  /** 태그가 없는 종류(추출한 자료 · 개념 백지)를 고르면 태그 거름은 잠시 쉰다 — 기억했다가 돌아오면 다시 걸린다. */
  const tagFor = useCallback(
    (view: string) => (view === "all" || isTaggable(view) ? tag : null),
    [tag, isTaggable],
  );
  const tagMatches = useCallback(
    (entry: Entry, filter: TagFilter) =>
      filter === null
        ? true
        : filter === "none"
          ? isTaggable(entry.kind) && !entry.tag
          : entry.tag === filter,
    [isTaggable],
  );
  const activeTag = tagFor(kindFilter);
  const [workingOnly, setWorkingOnly] = useState(false);
  const [sort, setSort] = useState<LibrarySort>("newest");
  const [mineOnly, setMineOnly] = useState(false);
  /**
   * ④ 보기 범위(05 §8.26 · Codex 합의 (가)) — 고를 때마다 도착할 범위를 고른다. 이전 범위는 기억하지 않는다.
   * «내 작업 중만»은 학원 소속이면 내 자료만 받아 온다(작업 중은 내 것만 센다 — `isMyWork`).
   * 서버를 다시 읽는 것은 학원 자료 전체 ↔ 내 자료만 · 내 작업 중만 사이뿐이다(`refresh` 가 `mineOnly` 를 본다).
   */
  const scope: LibraryScope = workingOnly
    ? "working"
    : mineOnly
      ? "mine"
      : "all";
  const setScope = (next: LibraryScope) => {
    setWorkingOnly(next === "working");
    setMineOnly(Boolean(branchId) && next !== "all");
  };
  const [cleanupFailures, setCleanupFailures] = useState<CleanupFailure[]>([]);
  // 월말평가 M1 — 낸 기록 · 낼 수 있는 반(출력 메뉴가 있을 때만). 못 읽으면 띠 · 딱지 · 단추를 숨긴다(목록은 그대로).
  const [publications, setPublications] = useState<ExamPublicationList | null>(
    null,
  );
  const publicationRequest = useRef(0);
  const invalidatePublications = useCallback(
    () => ++publicationRequest.current,
    [],
  );
  const refreshPublications = useCallback(async () => {
    const version = invalidatePublications();
    // 반에 내기는 수학 시험지만(월말평가) — 영어 자료에는 없다
    if (!canExport || english) return;
    try {
      const result = await loadExamPublications();
      if (version !== publicationRequest.current) return;
      setPublications(result);
      setPublicationDenied(false);
    } catch (cause) {
      if (version !== publicationRequest.current) return;
      if (readFailure(cause) === "login") setPublicationDenied(true);
      setPublications(null);
    }
  }, [canExport, english, invalidatePublications]);
  const requestId = useRef(0);
  /** 지금 읽고 있는 번호 — 창에 돌아올 때 겹쳐 읽지 않게 한다. */
  const reading = useRef(0);
  const returnQueued = useRef(false);
  const invalidateReads = useCallback(() => ++requestId.current, []);
  // Background refreshes preserve rows and dialogs. Only the latest read may
  // update the list, including when a mutation completes during an older read.
  const refresh = useCallback(
    async function readLibrary(quiet = false) {
      const request = invalidateReads();
      if (!client) return;
      reading.current = request;
      returnQueued.current = false;
      if (!quiet) setLoading(true);
      try {
        const next = await client.library<StoredLibraryKind>(
          undefined,
          !branchId || mineOnly,
          english ? "english" : undefined,
        );
        if (request !== requestId.current) return;
        setLibraryDenied(false);
        setItems(next.items);
        setArithmeticWritable(next.arithmeticWriteEnabled);
        setError("");
      } catch (cause) {
        if (request !== requestId.current) return;
        if (readFailure(cause) === "login") {
          returnQueued.current = false;
          setLibraryDenied(true);
        }
        if (readFailure(cause) === "refused") setItems([]);
        setError(cloudError(cause));
      } finally {
        if (reading.current === request) reading.current = 0;
        if (request === requestId.current) {
          setLoading(false);
          if (returnQueued.current) void readLibrary(true);
        }
      }
    },
    [client, invalidateReads, branchId, mineOnly, english],
  );
  // 계정·발행·추가 목록은 따로 확인한다. 늦게 성공한 한 목록이 다른 목록의 401을 풀 수 없다.
  const loginRequired =
    libraryDenied ||
    publicationDenied ||
    extras.some((extra) => extra.unauthorized);
  const confirmOwner = useContext(ConfirmWorkspaceOwner);
  const retryDenied = async () => {
    if (!(await confirmOwner())) return;
    if (libraryDenied && reading.current === 0) void refresh(true);
    if (publicationDenied) void refreshPublications();
    for (const source of extras) if (source.unauthorized) source.onRefresh();
  };
  const returned = useEffectEvent(() => {
    if (loginRequired) return void retryDenied();
    // 읽는 동안 다른 탭에서 저장했을 수 있다. 복귀 신호가 겹쳐도 이번 응답이 끝난 뒤 한 번만 더 확인한다.
    if (reading.current !== 0 && reading.current === requestId.current) {
      returnQueued.current = true;
      return;
    }
    void refresh(true);
    void refreshPublications();
  });
  useEffect(() => {
    // This effect starts the account's remote library subscription.
    void refresh();
    void refreshPublications();
    const changed = (event: Event) => {
      if ((event as CustomEvent).detail === storageScope) void refresh(true);
    };
    // 읽는 중에 다시 부르면 먼저 간 읽기를 버리게 되어, 느린 때일수록 첫 목록이 더 늦는다.
    const stop = onWindowReturn(() => returned());
    window.addEventListener("private-library-change", changed);
    return () => {
      invalidateReads();
      invalidatePublications();
      window.removeEventListener("private-library-change", changed);
      stop();
    };
  }, [
    refresh,
    refreshPublications,
    storageScope,
    invalidateReads,
    invalidatePublications,
  ]);
  /** 줄을 지우거나 고쳤다 — 그 전에 떠난 읽기는 버린다. 읽는 중이었으면 다시 읽어 «불러오는 중»을 끝맺는다. */
  const rowsChanged = () => {
    const pending =
      reading.current !== 0 && reading.current === requestId.current;
    invalidateReads();
    if (pending) void refresh(true);
  };
  const owned = useCallback(
    (item: LibrarySummary) =>
      item.ownerId ? item.ownerId === storageScope : item.isOwner !== false,
    [storageScope],
  );
  const isMyWork = useCallback(
    (item: LibrarySummary) => isWorkingDocument(item) && owned(item),
    [owned],
  );
  /** 과목 쪽 줄은 이 계정이 여는 자료다(영어 세트는 계정의 시험 범위로 읽어 온다) — «내 자료»에 들고, 작업 중은 아니다. */
  const entries = useMemo<Entry[]>(
    () => [
      ...items.map((item) => ({
        key: documentKey(item),
        id: item.id,
        kind: item.kind,
        title: item.title,
        tag: item.tag,
        updatedAt: item.updatedAt,
        problemCount: item.problemCount,
        origin: documentOrigin(item),
        doc: item,
      })),
      ...extras.flatMap((source) =>
        source.rows.map((row) => ({
          key: `${source.kind.id}:${row.key}`,
          id: row.key,
          kind: source.kind.id,
          title: row.title,
          updatedAt: row.updatedAt,
          problemCount: row.problemCount,
          origin: row.origin,
          group: row.group,
          extra: row,
          extraLabel: source.kind.label,
        })),
      ),
    ],
    [items, extras],
  );
  const entryOwned = useCallback(
    (entry: Entry) =>
      entry.doc ? owned(entry.doc) : entry.extra?.owned !== false,
    [owned],
  );
  const entryWorking = useCallback(
    (entry: Entry) => (entry.doc ? isMyWork(entry.doc) : false),
    [isMyWork],
  );
  // 종류 × 내 작업 중 × 검색 × 내 자료는 교집합이다. 종류 수는 «그 종류를 고르면 몇 개가 남나»,
  // 작업 중 수는 «그 토글을 켜면 몇 개가 남나» — 어느 단추의 수도 다른 단추의 수에 더해지지 않는다.
  // «내 자료만 · 내 작업 중만»이면 화면에서도 내 것만 남긴다 — 범위를 바꾸며 읽기가 실패하면 앞 범위(학원 전체)의
  // 목록이 남는데, 내 자료만 ↔ 작업 중은 다시 읽지 않아 동료 자료가 «내 자료만» 아래 보였다(2026-10-21 Codex 구현 검토).
  const scoped = useMemo(
    () => (mineOnly ? entries.filter(entryOwned) : entries),
    [entries, mineOnly, entryOwned],
  );
  // 좁히기 칸(영어 «시험»)도 같은 교집합이다 — 고르면 그 값이 붙은 줄만 남는다(값이 없는 계정 자료는 빠진다).
  const extrasLoading = extras.some((source) => source.loading);
  const groupSource = extras.find((source) => source.groups?.length);
  const groupOptions = groupSource?.groups ?? null;
  const activeGroup =
    groupOptions && groupOptions.some((option) => option.id === group)
      ? group
      : "";
  const searched = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return scoped.filter((entry) =>
      entry.title.toLocaleLowerCase().includes(search),
    );
  }, [scoped, query]);
  const grouped = useMemo(
    () =>
      activeGroup
        ? searched.filter((entry) => entry.group === activeGroup)
        : searched,
    [searched, activeGroup],
  );
  const base = useMemo(
    () => (workingOnly ? grouped.filter(entryWorking) : grouped),
    [grouped, workingOnly, entryWorking],
  );
  const kindMatches = useCallback(
    (entry: Entry) =>
      originFilter !== null
        ? entry.origin?.id === originFilter
        : kindFilter === "all" || entry.kind === kindFilter,
    [originFilter, kindFilter],
  );
  // 태그(W8)도 같은 교집합이다 — 종류 수는 «그 종류를 고르면 몇 개 남나»(태그가 없는 종류는 태그 거름이 쉰다),
  // 태그 수는 «종류 · 내 작업 중 · 검색을 건 채 그 태그를 고르면 몇 개 남나».
  const kindCounts = useMemo(() => {
    const counts: Partial<Record<string, number>> = Object.fromEntries(
      kindEntries.map((entry) => [entry.id, 0]),
    );
    for (const entry of base)
      if (tagMatches(entry, tagFor(entry.kind)))
        counts[entry.kind] = (counts[entry.kind] ?? 0) + 1;
    return counts;
  }, [base, tagFor, tagMatches, kindEntries]);
  /** «담은 곳» 수 — 종류를 전체로 본 채 «그 출처를 고르면 몇 개 남나» */
  const originCounts = useMemo(() => {
    const counts: Partial<Record<string, number>> = Object.fromEntries(
      origins.map((origin) => [origin.id, 0]),
    );
    for (const entry of base)
      if (entry.origin && tagMatches(entry, tagFor("all")))
        counts[entry.origin.id] = (counts[entry.origin.id] ?? 0) + 1;
    return counts;
  }, [base, tagFor, tagMatches, origins]);
  const allCount = useMemo(
    () => base.filter((entry) => tagMatches(entry, tagFor("all"))).length,
    [base, tagFor, tagMatches],
  );
  const workingCount = useMemo(
    () =>
      grouped.filter(
        (entry) =>
          kindMatches(entry) &&
          tagMatches(entry, activeTag) &&
          entryWorking(entry),
      ).length,
    [grouped, kindMatches, activeTag, tagMatches, entryWorking],
  );
  const groupCounts = useMemo(() => {
    const counts: Partial<Record<string, number>> = {};
    const pool = workingOnly ? searched.filter(entryWorking) : searched;
    for (const entry of pool)
      if (entry.group && kindMatches(entry) && tagMatches(entry, activeTag))
        counts[entry.group] = (counts[entry.group] ?? 0) + 1;
    return counts;
  }, [searched, workingOnly, entryWorking, kindMatches, tagMatches, activeTag]);
  const ofKind = useMemo(() => base.filter(kindMatches), [base, kindMatches]);
  const tagCounts = useMemo(() => {
    const counts = Object.fromEntries(SHEET_TAGS.map((t) => [t, 0])) as Record<
      SheetTag,
      number
    >;
    for (const item of ofKind) if (item.tag) counts[item.tag] += 1;
    return counts;
  }, [ofKind]);
  const noneCount = useMemo(
    () => ofKind.filter((entry) => tagMatches(entry, "none")).length,
    [ofKind, tagMatches],
  );
  const filtered = useMemo(
    () =>
      ofKind
        .filter((entry) => tagMatches(entry, activeTag))
        .sort((a, b) => {
          if (sort === "name") return a.title.localeCompare(b.title, "ko");
          if (sort === "count" && a.problemCount !== b.problemCount)
            return b.problemCount - a.problemCount;
          return (
            b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id)
          );
        }),
    [ofKind, activeTag, sort, tagMatches],
  );
  // 한 쪽 20줄(원장님 2026-12-26). 거르기 · 정렬이 바뀌면 1쪽으로, 줄이 줄어 쪽이 사라지면 마지막 쪽으로.
  const [page, setPage] = useState(1);
  const pages = pageCount(filtered.length);
  const currentPage = Math.min(page, pages);
  const pageStart = (currentPage - 1) * LIST_PAGE_SIZE;
  const pageRows = filtered.slice(pageStart, pageStart + LIST_PAGE_SIZE);
  useEffect(() => {
    setPage(1);
  }, [query, kind, activeGroup, mineOnly, workingOnly, activeTag, sort]);
  const hasFilters =
    Boolean(query.trim()) ||
    kind !== "all" ||
    activeGroup !== "" ||
    mineOnly ||
    workingOnly ||
    activeTag !== null;
  const openDocument = async (
    item: LibrarySummary,
    open: (id: string) => void | Promise<void>,
  ) => {
    if (!client) return;
    const document = owned(item)
      ? item
      : await client.copy(item.id, item.ownerId!);
    await open(document.id);
  };
  /** 기록된 source · step 을 이 계정의 메뉴로 실제 되돌릴 수 있을 때만 «이어서 작업»을 건다. */
  const resumeOpener = (
    item: LibrarySummary,
  ): (() => Promise<void>) | undefined => {
    const workflow = item.workflow;
    if (!workflow || !isWorkingDocument(item) || !owned(item)) return undefined;
    const kind = pairedDocumentKind(item.kind);
    if (isEnglishExamSheet(item))
      return onOpenEnglishSheet
        ? () =>
            openDocument(item, (id) =>
              onOpenEnglishSheet(id, { mode: "resume", workflow }),
            )
        : undefined;
    if (kind === "draft") {
      if (!canExport) return undefined;
      const restorable =
        workflow.step === "output" ||
        (workflow.source === "extraction" ? canStudio : canBank);
      return restorable
        ? () =>
            openDocument(item, (id) =>
              onOpenDraft(id, { mode: "resume", workflow }),
            )
        : undefined;
    }
    if (kind === "arithmeticSheet")
      return canArithmetic && onOpenArithmetic
        ? () =>
            openDocument(item, (id) =>
              onOpenArithmetic(id, { mode: "resume", workflow }),
            )
        : undefined;
    if (kind === "extraction")
      return canStudio
        ? () =>
            openDocument(item, (id) =>
              onOpenExtraction(id, { mode: "resume", workflow }),
            )
        : undefined;
    return undefined;
  };
  const editOpener = (
    item: LibrarySummary,
  ): (() => Promise<void>) | undefined => {
    const kind = pairedDocumentKind(item.kind);
    // 동료 자료는 사본을 만들어 연다 — 연산 쓰기 문이 닫혀 있으면 사본도 못 만든다.
    if (!owned(item) && kind === "arithmeticSheet" && !arithmeticWritable)
      return undefined;
    if (isEnglishExamSheet(item))
      return onOpenEnglishSheet
        ? () => openDocument(item, (id) => onOpenEnglishSheet(id))
        : undefined;
    if (kind === "draft")
      return canExport ? () => openDocument(item, onOpenDraft) : undefined;
    if (kind === "conceptBlank")
      return canConceptBlank && onOpenConceptBlank
        ? () => openDocument(item, onOpenConceptBlank)
        : undefined;
    if (kind === "arithmeticSheet")
      return canArithmetic && onOpenArithmetic
        ? () => openDocument(item, onOpenArithmetic)
        : undefined;
    return canStudio ? () => openDocument(item, onOpenExtraction) : undefined;
  };
  const cleanupAfterDelete = async (item: LibrarySummary) => {
    const key = documentKey(item);
    setCleanupFailures((previous) =>
      previous.map((failure) =>
        failure.key === key ? { ...failure, retrying: true } : failure,
      ),
    );
    try {
      await onDeleted?.(item);
      setCleanupFailures((previous) =>
        previous.filter((failure) => failure.key !== key),
      );
    } catch (cause) {
      setCleanupFailures((previous) => [
        ...previous.filter((failure) => failure.key !== key),
        { key, item, message: cloudError(cause), retrying: false },
      ]);
    }
  };
  // 영어 «내 시험지»는 영어 패널(`<main>`) 안에 선다 — 겹친 main 을 피해 section 으로(모양 · 머리는 수학과 같다)
  const Frame = english ? "section" : "main";
  if (loginRequired) {
    return (
      <Frame className={s.library}>
        <div role="alert" className={s.error}>
          로그인 확인이 필요합니다.{" "}
          <button type="button" onClick={retryDenied}>
            새로고침
          </button>
        </div>
      </Frame>
    );
  }
  return (
    <Frame
      className={s.library}
      aria-labelledby={english ? headingId : undefined}
    >
      <WorkspacePageHeader
        titleId={english ? headingId : undefined}
        title={workspaceLibraryLabel(branchId)}
      >
        {/* 작업 파일(JSON) 내보내기 · 불러오기는 수학 시험지 형식뿐이다 — 영어에는 그 길이 없다 */}
        {!english && canExport && onImport && (
          <button onClick={onImport}>작업 파일 불러오기</button>
        )}
        {headerActions}
        {onNew && <button onClick={onNew}>새 시험지</button>}
      </WorkspacePageHeader>
      <LibraryFilterBar
        kinds={kindEntries}
        origins={origins.map((origin) => ({
          id: `${ORIGIN_PREFIX}${origin.id}`,
          label: origin.label,
          count: originCounts[origin.id] ?? 0,
        }))}
        tagScope={tagScope}
        group={
          groupOptions
            ? {
                name: groupSource?.groupName ?? "묶음",
                options: groupOptions,
                counts: groupCounts,
                value: activeGroup,
                onChange: setGroup,
              }
            : undefined
        }
        kind={kind}
        onKindChange={setKind}
        allCount={allCount}
        kindCounts={kindCounts}
        tag={tag}
        onTagChange={setTag}
        tagCounts={tagCounts}
        noneCount={noneCount}
        scope={scope}
        onScopeChange={setScope}
        branch={Boolean(branchId)}
        workingCount={workingCount}
        sort={sort}
        onSortChange={setSort}
        query={query}
        onQueryChange={setQuery}
        loading={loading || extrasLoading}
        onRefresh={() => {
          void refresh();
          for (const source of extras) source.onRefresh();
        }}
        total={scoped.length}
        shown={filtered.length}
        filtered={hasFilters}
      />
      {workingOnly && (
        <p className={s.note}>
          진행 단계가 기록된 내 자료입니다. ‘이어서 작업’은 기록된 단계로
          엽니다.
        </p>
      )}
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {extras.map((source) =>
        source.error ? (
          <p key={source.kind.id} className={s.error} role="alert">
            {source.error}
          </p>
        ) : null,
      )}
      {cleanupFailures.map((failure) => (
        <div key={failure.key} className={s.cleanupNotice} role="alert">
          <p>
            ‘{failure.item.title}’ 자료는 삭제됐습니다. 이 브라우저에 남은 복구
            자료를 정리하지 못했습니다. {failure.message}
          </p>
          <button
            type="button"
            disabled={failure.retrying}
            onClick={() => void cleanupAfterDelete(failure.item)}
          >
            다시 정리
          </button>
          <button
            type="button"
            disabled={failure.retrying}
            onClick={() =>
              setCleanupFailures((previous) =>
                previous.filter((entry) => entry.key !== failure.key),
              )
            }
          >
            닫기
          </button>
        </div>
      ))}
      {publications && (
        <PendingGradingStrip publications={publications.publications} />
      )}
      <div className={`${s.board} ${s.documentsBoard}`} aria-busy={loading}>
        {/* 이미 받은 목록은 다시 읽는 동안에도 가리지 않는다(2026-12-26). */}
        {(loading || (extrasLoading && !filtered.length)) && (
          <div className={s.loading}>
            <WorkProgress label="저장한 자료를 불러오는 중입니다…" />
          </div>
        )}
        {filtered.length ? (
          <table
            className={`${s.table} ${s.documentsTable}`}
            aria-label="저장한 자료 목록"
            role="table"
            // 관리 칸에 글자 단추가 서는 목록(«반에 내기» · 세트의 «시험지 만들기») — 그 칸을 넓힌다
            data-publish={
              publications ||
              extras.some(({ rows }) => rows.some(({ action }) => action))
                ? "true"
                : undefined
            }
          >
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" className={s.numberCell}>
                  번호
                </th>
                <th scope="col" className={s.kindCell}>
                  종류
                </th>
                <th scope="col" className={s.titleCell}>
                  자료 이름
                </th>
                <th scope="col" className={s.countCell}>
                  문항 수
                </th>
                <th scope="col" className={s.stageCell}>
                  진행 단계
                </th>
                <th scope="col" className={s.authorCell}>
                  작성자
                </th>
                <th scope="col" className={s.updatedCell}>
                  최근 수정
                </th>
                <th scope="col" className={s.actionsCell}>
                  관리
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {pageRows.map((entry, pageIndex) => {
                const index = pageStart + pageIndex;
                if (entry.extra)
                  return (
                    <ExtraItem
                      key={entry.key}
                      row={entry.extra}
                      kindLabel={entry.extraLabel ?? ""}
                      origin={entry.origin}
                      number={index + 1}
                    />
                  );
                const item = entry.doc;
                if (!item || !client) return null;
                return (
                  <LibraryItem
                    key={entry.key}
                    item={item}
                    origin={entry.origin}
                    owned={owned(item)}
                    showVisibility={Boolean(branchId)}
                    readOnlyReason={
                      item.kind === "arithmeticSheet" && !arithmeticWritable
                        ? ARITHMETIC_READ_ONLY
                        : undefined
                    }
                    number={index + 1}
                    client={client}
                    onResume={resumeOpener(item)}
                    onDeleted={() => {
                      rowsChanged();
                      setItems((previous) =>
                        previous.filter(
                          (value) => documentKey(value) !== documentKey(item),
                        ),
                      );
                      void cleanupAfterDelete(item);
                    }}
                    onChanged={(next) => {
                      rowsChanged();
                      setItems((previous) =>
                        previous.map((value) =>
                          documentKey(value) === documentKey(next)
                            ? next
                            : value,
                        ),
                      );
                    }}
                    onOpen={editOpener(item)}
                    publish={
                      publications && item.kind === "draft" && owned(item)
                        ? {
                            issued: issuedClassCount(
                              publications.publications,
                              item.id,
                            ),
                            classes: publications.classes,
                            reports: publications.publications.filter(
                              (publication) =>
                                publication.documentId === item.id,
                            ),
                            onPublished: () => void refreshPublications(),
                          }
                        : undefined
                    }
                  />
                );
              })}
            </tbody>
          </table>
        ) : error && !loading ? (
          <div className={s.empty}>
            <h2>자료 목록을 불러오지 못했습니다</h2>
            <p>연결 상태를 확인한 뒤 새로고침해 주세요.</p>
            <button type="button" onClick={() => void refresh()}>
              다시 불러오기
            </button>
          </div>
        ) : loading || extrasLoading ? null : (
          <div className={s.empty}>
            <h2>
              {hasFilters
                ? "조건에 맞는 자료가 없습니다"
                : "아직 저장한 자료가 없어요"}
            </h2>
            <p>
              {hasFilters
                ? "자료 이름이나 종류 · 태그 · 보기를 바꿔 다시 찾아보세요."
                : english
                  ? "영어 문제 추출에서 작업하거나 시험지를 만들면 여기에 저장됩니다."
                  : "시험지를 편집하거나 내 자료에서 문제를 추출하면 여기에 저장됩니다."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setKind("all");
                  setGroup("");
                  setTag(null);
                  setWorkingOnly(false);
                  setMineOnly(false);
                }}
              >
                검색 조건 초기화
              </button>
            )}
            {!hasFilters && onNew && (
              <button type="button" onClick={onNew}>
                새 시험지 만들기
              </button>
            )}
          </div>
        )}
      </div>
      {filtered.length > 0 && (
        <ListPager
          total={filtered.length}
          page={currentPage}
          shown={pageRows.length}
          onPage={setPage}
        />
      )}
      {extras.map((source) =>
        source.notice ? (
          <p key={`${source.kind.id}:notice`} className={s.note}>
            {source.notice}
          </p>
        ) : null,
      )}
      <p className={s.note}>
        {branchId
          ? "비공개 자료는 작성자만 볼 수 있습니다. 동료의 공개 자료는 사본으로 열어 내 계정에 비공개 저장합니다."
          : "이 계정의 비공개 자료입니다. 저장이 완료되면 다른 브라우저나 기기에서도 열 수 있습니다."}
      </p>
    </Frame>
  );
}

function KindCell({
  kind,
  label,
  origin,
}: {
  kind: DocumentKind | "extra";
  label: string;
  origin?: LibraryOrigin;
}) {
  return (
    <td className={s.kindCell} role="cell">
      <span className={s.kindInfo}>
        <span className={s.kindBadge} data-kind={kind}>
          {label}
        </span>
        {origin && (
          <span className={s.originBadge} data-origin={origin.id}>
            {origin.label}
          </span>
        )}
      </span>
    </td>
  );
}

/** 과목 쪽이 더한 줄(영어 AI 제작 세트 · 듣기 세트) — 계정 자료 줄과 같은 칸 · 같은 모양. 여는 단추와 그 줄의 동작 하나만 세운다. */
function ExtraItem({
  row,
  kindLabel,
  origin,
  number,
}: {
  row: LibraryExtraRow;
  kindLabel: string;
  origin?: LibraryOrigin;
  number: number;
}) {
  return (
    <tr role="row">
      <td className={s.numberCell} role="cell">
        {number}
      </td>
      <KindCell kind="extra" label={kindLabel} origin={origin} />
      <td className={s.titleCell} role="cell">
        <div className={s.titleLine}>
          {row.onOpen ? (
            <button
              className={s.titleButton}
              aria-label={`${row.title} 열기`}
              onClick={row.onOpen}
            >
              {row.title}
            </button>
          ) : (
            <span className={s.titleText}>{row.title}</span>
          )}
          {row.context && <small>{row.context}</small>}
        </div>
        {!row.onOpen && <small>열기 권한 없음</small>}
      </td>
      <td className={s.countCell} role="cell">
        {row.problemCount}
        <span className={s.mobileLabel}>문항</span>
      </td>
      <td className={s.stageCell} role="cell">
        {row.status ? <span className={s.statusBadge}>{row.status}</span> : "—"}
      </td>
      <td className={s.authorCell} role="cell">
        —
      </td>
      <td className={s.updatedCell} role="cell">
        <span className={s.mobileLabel}>수정 </span>
        <time dateTime={row.updatedAt}>{formatDraftDate(row.updatedAt)}</time>
      </td>
      <td className={s.actionsCell} role="cell">
        <div className={s.actions}>
          {row.action && (
            <button
              type="button"
              className={s.publishButton}
              aria-label={`${row.title} ${row.action.label}`}
              onClick={row.action.onClick}
            >
              {row.action.label}
            </button>
          )}
          {row.onOpen && (
            <button
              type="button"
              aria-label={`${row.title} 수정`}
              title={row.openTitle ?? "수정 · 편집 화면 열기"}
              onClick={row.onOpen}
            >
              <Icon name="edit" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function LibraryItem({
  item,
  origin,
  owned,
  showVisibility,
  readOnlyReason,
  number,
  client,
  onOpen,
  onResume,
  onChanged,
  onDeleted,
  publish,
}: {
  /** 월말평가 M1 — 내 시험지(시험지 종류)일 때만: 낸 반 수 · 낼 수 있는 반 · 낸 뒤 다시 읽기. */
  publish?: {
    issued: number;
    classes: ExamPublicationList["classes"];
    reports: ExamPublicationList["publications"];
    onPublished: () => void;
  };
  item: LibrarySummary;
  /** 어디서 담아 만들었나 — 시험지가 기록한 출처 길(없으면 표지 없음) */
  origin?: LibraryOrigin;
  owned: boolean;
  /** 학원 소속일 때만 공개 범위를 붙인다 — 혼자 쓰는 계정에는 뜻이 없다. */
  showVisibility: boolean;
  /** 있으면 이 행은 읽기만 된다 — 이름 변경 · 삭제 · 사본을 잠그고 까닭을 옆에 적는다. */
  readOnlyReason?: string;
  number: number;
  client: PrivateCloudClient;
  onOpen?: () => void | Promise<void>;
  onResume?: () => void | Promise<void>;
  onChanged: (next: LibrarySummary) => void;
  /** 서버 삭제가 성공한 직후 — 행을 걷고 뒷정리는 부모가 따로 한다. */
  onDeleted: () => void;
}) {
  const [action, setAction] = useState<{
    kind: "info" | "delete";
    revision: number;
    title: string;
  } | null>(null);
  const [name, setName] = useState(item.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [details, setDetails] =
    useState<PrivateDocument<StoredLibraryKind> | null>(null);
  /** 영어 종류는 짝인 수학 종류의 규칙 · 모양으로(이름 상한 · 수정 풀이 · 종류 띠의 색) */
  const kind = pairedDocumentKind(item.kind);
  const stage = item.workflow && STAGE_LABEL[item.workflow.step];
  const stageId = useId();
  const [detailsLoading, setDetailsLoading] = useState(false);
  const detailsRequest = useRef(0);
  const renameButton = useRef<HTMLButtonElement>(null);
  const publishButton = useRef<HTMLButtonElement>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const canRename = owned && !readOnlyReason;
  // Keep the confirmed revision even if another device refreshes this row while
  // its dialog is open: the existing API conflict protects unseen changes.
  const dialogOpen = action !== null;
  const closeDialog = () => {
    detailsRequest.current++;
    setAction(null);
    setError("");
  };
  const openInfo = async () => {
    const request = ++detailsRequest.current;
    setName(item.title);
    setError("");
    setDetails(null);
    setDetailsLoading(true);
    setAction({ kind: "info", revision: item.revision, title: item.title });
    try {
      const document = await client.get<StoredLibraryKind>(
        item.id,
        item.ownerId,
      );
      if (request === detailsRequest.current) setDetails(document);
    } catch (cause) {
      if (request === detailsRequest.current) setError(cloudError(cause));
    } finally {
      if (request === detailsRequest.current) setDetailsLoading(false);
    }
  };
  const perform = async (work: () => void | Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await work();
      setAction(null);
    } catch (cause) {
      setError(cloudError(cause));
    } finally {
      setBusy(false);
    }
  };
  return (
    <tr role="row">
      <td className={s.numberCell} role="cell">
        {number}
      </td>
      <KindCell
        kind={kind}
        label={storedDocumentKindLabel(item.kind)}
        origin={origin}
      />
      <td className={s.titleCell} role="cell">
        <div className={s.titleLine}>
          {onOpen ? (
            <button
              className={s.titleButton}
              aria-label={`${item.title} ${owned ? "열기" : "사본으로 열기"}`}
              disabled={busy}
              onClick={() => void perform(onOpen)}
            >
              {item.title}
            </button>
          ) : (
            <span className={s.titleText}>{item.title}</span>
          )}
          {!owned && onOpen && <small>사본으로 열기</small>}
          {item.tag && (
            <span className={o.tagBadge} data-sheet-tag>
              {item.tag}
            </span>
          )}
          {publish && publish.issued > 0 && (
            <span className={p.issuedBadge}>{publish.issued}개 반에 냄</span>
          )}
          {publish && <GradedExamReportLinks publications={publish.reports} />}
        </div>
        {!onOpen && (
          <small>
            {!owned && readOnlyReason ? readOnlyReason : "열기 권한 없음"}
          </small>
        )}
        {owned && readOnlyReason && <small>{readOnlyReason}</small>}
        {busy && !dialogOpen && <small role="status">처리 중…</small>}
        {error && !dialogOpen && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}
      </td>
      <td className={s.countCell} role="cell">
        {item.problemCount}
        <span className={s.mobileLabel}>문항</span>
      </td>
      <td className={s.stageCell} role="cell">
        {stage && owned && onResume ? (
          <button
            type="button"
            className={s.resumeButton}
            disabled={busy}
            aria-label={`${item.title} 이어서 작업`}
            aria-describedby={stageId}
            onClick={() => void perform(onResume)}
          >
            <span id={stageId}>{stage}</span>
            <span>
              이어서 작업 <Icon name="arrow" size={14} />
            </span>
          </button>
        ) : (
          (stage ?? "—")
        )}
      </td>
      <td className={s.authorCell} role="cell">
        <span>
          {item.ownerName ?? "선생님"}
          {owned ? " (나)" : ""}
        </span>
        {showVisibility && (
          <small>
            {item.visibility === "branch" ? "학원에 공개" : "학원에 비공개"}
          </small>
        )}
      </td>
      <td className={s.updatedCell} role="cell">
        <span className={s.mobileLabel}>수정 </span>
        <time dateTime={item.updatedAt}>{formatDraftDate(item.updatedAt)}</time>
      </td>
      <td className={s.actionsCell} role="cell">
        <div className={s.actions}>
          {publish && (
            <button
              ref={publishButton}
              type="button"
              className={s.publishButton}
              disabled={busy}
              onClick={() => setPublishOpen(true)}
            >
              반에 내기
            </button>
          )}
          <button
            ref={renameButton}
            aria-label={`${item.title} 정보`}
            title={canRename ? "정보 · 이름 수정" : "정보"}
            disabled={busy}
            onClick={() => void openInfo()}
          >
            <Icon name="info" />
          </button>
          {onOpen && (
            <button
              type="button"
              aria-label={`${item.title} 수정`}
              title={owned ? EDIT_TITLE[kind] : "사본으로 수정"}
              disabled={busy}
              onClick={() => void perform(onOpen)}
            >
              <Icon name="edit" />
            </button>
          )}
          {owned && (
            <button
              ref={deleteButton}
              aria-label={`${item.title} 삭제`}
              title={readOnlyReason ? `삭제 불가 · ${readOnlyReason}` : "삭제"}
              disabled={busy || Boolean(readOnlyReason)}
              onClick={() => {
                setError("");
                setAction({
                  kind: "delete",
                  revision: item.revision,
                  title: item.title,
                });
              }}
            >
              <Icon name="trash" />
            </button>
          )}
        </div>
        {publish && publishOpen && !isEnglishDocumentKind(item.kind) && (
          <PublishDialog
            // 반에 내기는 수학 시험지만 — 영어 자료에는 `publish` 를 주지 않는다
            item={item as PrivateDocumentSummary}
            classes={publish.classes}
            returnFocus={publishButton}
            onClose={() => setPublishOpen(false)}
            onPublished={publish.onPublished}
          />
        )}
        {action?.kind === "info" && (
          <ConfirmDialog
            title="시험지 정보"
            field={
              canRename
                ? {
                    label: "자료 이름",
                    value: name,
                    maxLength:
                      kind === "draft"
                        ? 80
                        : kind === "conceptBlank"
                          ? CONCEPT_BLANK_TITLE_MAX
                          : 200,
                    onChange: setName,
                  }
                : undefined
            }
            confirmLabel={canRename ? "이름 저장" : "닫기"}
            busy={busy}
            error={error}
            returnFocus={renameButton}
            onConfirm={() =>
              void perform(async () => {
                if (!canRename || name.trim() === action.title) return;
                onChanged(
                  await client.rename(item.id, name.trim(), action.revision),
                );
              })
            }
            onCancel={closeDialog}
          >
            {!canRename && <p>{item.title}</p>}
            {owned && readOnlyReason && (
              <p className={s.readOnlyNote}>{readOnlyReason}</p>
            )}
            <dl className={s.infoList}>
              <div>
                <dt>진행 단계</dt>
                <dd>
                  {item.workflow
                    ? STAGE_LABEL[item.workflow.step]
                    : "기록 없음"}
                </dd>
              </div>
              <div>
                <dt>종류</dt>
                <dd>{storedDocumentKindLabel(item.kind)}</dd>
              </div>
              <div>
                <dt>문항 수</dt>
                <dd>{item.problemCount}문항</dd>
              </div>
              <div>
                <dt>저장일</dt>
                <dd>{formatDraftDate(item.createdAt)}</dd>
              </div>
              <div>
                <dt>최근 수정</dt>
                <dd>{formatDraftDate(item.updatedAt)}</dd>
              </div>
              {details &&
                libraryDocumentInfo(details).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
            {detailsLoading && (
              <WorkProgress label="시험지 정보를 확인하는 중입니다…" />
            )}
          </ConfirmDialog>
        )}
        {action?.kind === "delete" && (
          <ConfirmDialog
            title={`‘${action.title}’ 자료를 삭제할까요?`}
            confirmLabel="삭제 확인"
            busy={busy}
            error={error}
            returnFocus={deleteButton}
            onConfirm={() =>
              void perform(async () => {
                // 서버 삭제가 서면 행은 바로 걷힌다 — 이 브라우저의 뒷정리가 실패해도 다시 삭제를 보내지 않는다(409).
                await client.remove(item.id, action.revision);
                onDeleted();
              })
            }
            onCancel={closeDialog}
          />
        )}
      </td>
    </tr>
  );
}
