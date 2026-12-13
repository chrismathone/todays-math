"use client";

import { BackButton } from "@/components/ui/BackLink";

/* Local image data must stay in the browser, bypassing the Next image optimizer. */
/* eslint-disable @next/next/no-img-element */

import StudioStepBar from "./StudioStepBar";
import StudioPageOrder from "./StudioPageOrderStep";
import {
  activePageOrder,
  commitPageOrder,
  createPageOrderHistory,
  initialPageOrder,
  movePage,
  reconcilePageOrder,
  studioPageKey,
  togglePageOut,
  undoPageOrder,
  type StudioOrderedPage,
} from "./studioPageOrder";
import {
  renderStudioPagePreview,
  type StudioPagePreview,
} from "./studioPagePreview";
import StudioCropOverlay from "./StudioCropOverlay";
import WorkProgress from "./WorkProgress";
import StudioQueueStatus from "./StudioQueueStatus";
import { summarizePageWarnings } from "./pageWarningSummary";
import StudioProgressStrip from "./StudioProgressStrip";
import { studioCropWorkKind, studioWorkName } from "./studioWorkNames";
import {
  STUDIO_ENGLISH_NOT_IN_WORK_REASON,
  STUDIO_NO_AI_REASON,
  studioAddReason,
  studioCartToggleReason,
  studioDigitizeReason,
  studioExportReason,
  studioRecognizeAllReason,
  studioRecognizePageReason,
  studioSolveAllReason,
  type StudioComposeState,
} from "./studioButtonReasons";
import { applyStudioCropEdit, studioCropStatusOnly } from "./studioCropEdit";
import { retainStudioFigures } from "./studioFigureReferences";
import StudioFigureFailures, {
  studioFailedFigureItems,
} from "./StudioFigureFailures";
import StudioReviewPane from "./StudioReviewPane";
import StudioPageEmpty from "./StudioPageEmpty";
import {
  StudioSessionStore,
  type StudioSessionData,
} from "./studioSessionStore";
import { useLibrarySaveConfirmation } from "./LibrarySaveDialog";
import { workspaceLibraryLabel } from "@/contracts/accountAccess.contract";
import { resolveStudioGrade, studioGradeLevel } from "./studioGrade";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  SVGProps,
} from "react";
import { flushSync } from "react-dom";
import { studioPageChoices } from "./studioPageChoices";
import {
  clampStudioZoom,
  parseStudioZoom,
  studioWheelFactor,
  studioZoomOptions,
} from "./studioZoom";
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist";
import {
  useStudioAi,
  type StudioAiCropReader,
  type StudioAiCropReadMode,
  type StudioAiPageRecognizer,
  type StudioAiPageTask,
} from "./useStudioAi";
import {
  EMPTY_STUDIO_ENGLISH_WORK,
  requestStudioEnglishPage,
  studioEnglishCrops,
  studioEnglishExam,
  studioEnglishForgetRemoved,
  studioEnglishLabel,
  studioEnglishTitle,
  studioEnglishMergePage,
  studioEnglishMoveRegion,
  studioEnglishImageParts,
  studioEnglishImageSignature,
  studioEnglishNeedsStitch,
  studioEnglishPageBoxes,
  studioEnglishPartsSignature,
  studioEnglishQuestions,
  studioEnglishRect,
  studioEnglishRegionAt,
  studioEnglishRenameReason,
  studioEnglishRenameWork,
  studioEnglishGroupLabel,
  studioEnglishHeadAsQuestion,
  studioEnglishHeadIsQuestion,
  studioEnglishStitch,
  studioEnglishWithIds,
  type StudioEnglishFreshRegion,
  type StudioEnglishQuestion,
  type StudioEnglishWork,
} from "./studioEnglishExtract";
import {
  studioEnglishClipFigures,
  studioEnglishFigurePart,
  studioEnglishPageFigures,
  studioEnglishPartAt,
} from "./studioEnglishFigures";
import {
  requestStudioEnglishRead,
  studioEnglishCropReadState,
  studioEnglishHeadEdited,
  studioEnglishHeadSignature,
  studioEnglishHeadTextChanged,
  studioEnglishNeedsRead,
  studioEnglishReadBundle,
  studioEnglishReadImage,
  studioEnglishReadKey,
  studioEnglishReadPatch,
  studioEnglishPartsSettled,
  studioEnglishReadTargets,
  studioEnglishSaveHead,
  StudioEnglishSharedReads,
} from "./studioEnglishRead";
import {
  englishExtractReadOf,
  studioEnglishCartState,
  studioEnglishExtractProblem,
  studioEnglishOutputMode,
} from "./studioEnglishOutput";
import {
  requestStudioEnglishSolution,
  studioEnglishHeadSolutionBasis,
  studioEnglishHeadSolutionRequest,
  studioEnglishQuestionSolutionRequest,
  studioEnglishSaveHeadSolution,
  studioEnglishSolutionBasis,
  studioEnglishSolutionInput,
  studioEnglishSolutionNeedsImage,
  studioEnglishSolutionPatch,
  studioEnglishSolutionTargets,
  studioEnglishSolved,
} from "./studioEnglishSolution";
import type { DevAiDetectedGrade } from "@/lib/dev-ai/contracts";
import { drawStudioEnglishSample } from "./studioEnglishSample";
import {
  studioEnglishPageHasWork,
  studioEnglishPageReadText,
  studioEnglishTextLayerWarning,
} from "./studioEnglishPageCheck";
import { useStudioDemo, useStudioDemoFile } from "./useStudioDemo";
import {
  studioCropImage,
  studioImageCanvas,
  studioRotateCanvas,
} from "./studioAiHelpers";
import { getStudioEndpoints } from "@/lib/studio-ai/endpoints";
import { studioFilesForExamAnalysis } from "@/lib/exam-analysis/studioBridge";
import type { SchoolLevel, StudioProblem, StudioViewProps } from "./types";
import {
  studioCartAddLabel,
  studioCartPending,
  studioCartState,
  onlySolutionChanged,
  useStudioCart,
  type StudioCartRemoval,
  type StudioCartPageIdentity,
} from "./studioCart";
import StudioCartPanel, { StudioCartChip } from "./StudioCartPanel";
import {
  clamp,
  drawStudioSample,
  STUDIO_GRADES,
  STUDIO_QUESTION_TYPES,
  studioCropDigitized,
  studioDeleteWarning,
  studioFigureLabel,
  studioCropNumber,
  studioFigureOwner,
  studioFigureProgressDetail,
  studioPixelRect,
  studioProblem,
  studioRectBetween,
  studioRereadAfterCrop,
} from "./studioHelpers";
import type { StudioCrop, StudioRect, StudioFigure } from "./studioHelpers";
import styles from "./StudioView.module.css";

const StudioFigureEditor = lazy(() => import("./figure-editor"));

function StudioEmptyPageStamp() {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={styles.emptyPageStamp}
      data-loaded={loaded}
      role="status"
      aria-label="자동 인식 완료: 문제가 없는 빈 페이지"
    >
      <img
        src="/images/studio/empty-page-stamp.png"
        width={1774}
        height={887}
        alt=""
        aria-hidden="true"
        draggable={false}
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}

interface StudioSource {
  id: string;
  name: string;
  kind: "image" | "pdf" | "sample";
  pages: number;
  grade?: string;
  level?: SchoolLevel;
  gradeManual?: boolean;
  pageRotations?: Record<number, number>;
  original?: File;
  image?: HTMLImageElement | HTMLCanvasElement;
  pdf?: PDFDocumentProxy;
}

/** Background rendering owns its canvas and cancellation, independently of the viewport. */
async function renderAiPage(
  source: StudioSource,
  page: number,
  signal: AbortSignal,
  extraRotation = 0,
) {
  const check = () => {
    if (signal.aborted) throw new DOMException("작업 취소", "AbortError");
  };
  check();
  const canvas = document.createElement("canvas");
  let referenceText: string | undefined;
  if (source.pdf) {
    const pdfPage = await source.pdf.getPage(page);
    check();
    try {
      const text = await pdfPage.getTextContent();
      referenceText = text.items
        .flatMap((item) => ("str" in item ? [item.str] : []))
        .join(" ");
    } catch {
      /* A scanned/image-only PDF has no usable text reference. */
    }
    check();
    const base = pdfPage.getViewport({ scale: 1 });
    const viewport = pdfPage.getViewport({
      scale: Math.min(2.5, 2200 / Math.max(base.width, base.height)),
    });
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("지면을 불러오지 못했습니다.");
    const task = pdfPage.render({ canvas, canvasContext: context, viewport });
    const abort = () => task.cancel();
    signal.addEventListener("abort", abort, { once: true });
    try {
      await task.promise;
    } finally {
      signal.removeEventListener("abort", abort);
    }
  } else if (source.image) {
    canvas.width =
      source.image instanceof HTMLImageElement
        ? source.image.naturalWidth
        : source.image.width;
    canvas.height =
      source.image instanceof HTMLImageElement
        ? source.image.naturalHeight
        : source.image.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("지면을 불러오지 못했습니다.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source.image, 0, 0);
  } else throw new Error("원본 파일을 다시 불러와 주세요.");
  check();
  const result = studioRotateCanvas(
    canvas,
    (source.pageRotations?.[page] ?? 0) + extraRotation,
  );
  return {
    canvas: result,
    imageDataUrl: result.toDataURL("image/png"),
    referenceText,
  };
}

interface RenderedPage {
  sourceId: string;
  number: number;
  canvas: HTMLCanvasElement;
  url: string;
}

interface StudioSession {
  generation: number;
  importing: AbortController | null;
  loadingPdfs: Set<PDFDocumentLoadingTask>;
  documents: Set<PDFDocumentProxy>;
  renderTask: RenderTask | null;
}

function releaseSession(session: StudioSession) {
  // Fence every async continuation before releasing its browser resources.
  session.generation += 1;
  session.importing?.abort();
  session.importing = null;
  session.renderTask?.cancel();
  session.renderTask = null;
  for (const loading of session.loadingPdfs)
    void loading.destroy().catch(() => {});
  session.loadingPdfs.clear();
  for (const pdf of session.documents)
    void pdf.loadingTask.destroy().catch(() => {});
  session.documents.clear();
}

function Icon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & {
  name:
    | "upload"
    | "crop"
    | "file"
    | "check"
    | "arrow"
    | "plus"
    | "trash"
    | "restart";
}) {
  const paths = {
    upload: "M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5",
    crop: "M6 3v15h15M3 6h15v15",
    file: "M14 2H5a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8Zm0 0v6h6M8 13h8M8 17h6",
    check: "m5 12 4 4L19 6",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    plus: "M12 5v14M5 12h14",
    trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
    restart: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  };
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}

const STUDIO_ENGLISH_GRADE = /^(초[1-6]|중[1-3]|고[1-3])$/;

function readImage(file: File, signal: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Import cancelled", "AbortError"));
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    const cleanup = () => {
      image.onload = null;
      image.onerror = null;
      signal.removeEventListener("abort", cancel);
      URL.revokeObjectURL(url);
    };
    const cancel = () => {
      cleanup();
      image.src = "";
      reject(new DOMException("Import cancelled", "AbortError"));
    };
    image.onload = () => {
      cleanup();
      resolve(image);
    };
    image.onerror = () => {
      cleanup();
      reject(
        new Error(
          "이미지를 열 수 없습니다. PNG, JPG 또는 WebP 파일을 확인해 주세요.",
        ),
      );
    };
    signal.addEventListener("abort", cancel, { once: true });
    image.src = url;
  });
}

export default function StudioView({
  onAdd,
  onExport,
  importRequest,
  active = true,
  restoreRequest,
  storageScope,
  branchId,
  documentId,
  onDocumentChange,
  onCropCountChange,
  onCropIdsChange,
  canExport = true,
  picked,
  removed,
  onRemove,
  onRemoveAll,
  onRestore,
  pickedCount,
  stepRequest,
  exportRequest,
  onPageOrderChange,
  onExamAnalysis,
  newDocumentFiles,
  subject = "math",
}: StudioViewProps & {
  /**
   * 오늘 영어 «문제 추출»(2026-12-07 원장님 «수학하고 같은 디자인») — 같은 화면의 영어판. ①②③ 을 한다:
   * 쪽 인식은 `POST /api/english/extract/page`, 시험지 전체를 묶어 문항 하나 = 크롭 하나. ③ 은 수학 검수 화면에
   * 영어 칸을 넣었다(읽기 `POST /api/english/extract/read` — 2026-12-08 `studioEnglishRead.ts`). 해설은 수학 «해설 생성»과
   * 같은 단추 · 같은 작업으로 `POST /api/english/extract/solution` 을 부른다(2026-12-08 `studioEnglishSolution.ts`).
   * 기출분석은 세우지 않는다. 작업은 수학처럼 계정에 자동 저장한다(2026-12-08 원장님 승인 — 아래 줄 ·
   * 바닥 글이 수학과 같다). 계정 자료의 종류만 영어 것(`englishExtraction`)이라 영어 «내 시험지»에 선다.
   */
  subject?: "math" | "english";
  /**
   * 문제 추출 → 기출분석(검토서 §6 A안 · 원장님 2026-12-07 안 1) — 단계 띠 «새로 시작» 왼쪽의
   * [기출분석 하기]가 이 작업의 파일 전부를 넘긴다. 작업실은 메뉴를 모른다: 껍데기가 계정의 실제 메뉴에
   * «문제 추출»과 «기출분석»이 둘 다 켜졌을 때만 넘긴다(`examAnalysisStudioBridgeOpen`). 안 넘기면 단추도 없다.
   */
  onExamAnalysis?: (files: File[]) => void;
  /**
   * 기출분석 시험지의 [문제 추출로 열기] — 고른 자료(`documentId` = `exam-{시험지 id}`)가 계정에 아직 없으면
   * 그 id 로 새 작업을 시작하고, 이 함수가 내준 시험지 원본을 가져온다. 있으면 부르지 않고 그 자료를 연다.
   */
  newDocumentFiles?: () => Promise<File[]>;
  canExport?: boolean;
  active?: boolean;
  /**
   * 시험지의 담은 목록 — `UnifiedWorkspace` 의 `selected` **그대로**(원장님 2026-09-21 확정, 트랙 44).
   * 작업실의 «담음»·«N문항 담기»·«M문항 담음»·«담은 문항» 목록·「시험지 구성」 탭 배지가 모두
   * 이것에서 센다(`studioCart.ts`). 작업실이 제 안에서 따로 세면 ④·문제은행과 갈린다(트랙 41 어긋남 1~4).
   * 안 넘기면(작업실만 띄우는 시험 하네스) 같은 규칙으로 제 안에 한 벌 둔다.
   */
  picked?: StudioProblem[];
  /** 이 시험지에서 뺀 문항과 그 자리 — 한꺼번에 담기가 건너뛰고, 목록이 흐린 줄로 남긴다. */
  removed?: StudioCartRemoval[];
  /** 목록 줄의 × — ④·문제은행과 같은 빼기 길(`UnifiedWorkspace` 의 `toggle`). */
  onRemove?: (problem: StudioProblem) => void;
  /** «담은 문항» 목록의 «모두 빼기» — 시험지 전체를 뺀다. */
  onRemoveAll?: () => void;
  /** 목록 줄의 «다시 담기» — 뺀 자리로. */
  onRestore?: (problem: StudioProblem) => void;
  /**
   * 「시험지 구성」 탭 배지 — `picked` 를 넘기면 쓰지 않는다. 장부 없이 배지만 보는 옛 하네스용.
   */
  pickedCount?: number;
  /** 시험지 화면의 단계 탭이 보내는 요청 — 그 단계로 간다. */
  stepRequest?: { id: number; step: "upload" | "crop" | "review" };
  /** Shell composition uses the local handoff; clear this request on completion or source change. */
  exportRequest?: { id: number };
  /** 자른 문제 수를 밖에 알린다 — 시험지 화면의 탭 배지가 쓴다(안 A). */
  onCropCountChange?: (count: number) => void;
  /**
   * 지금 작업에 있는 문항 id(쪽 차례) — 영어 ④ 의 «원본 편집»이 줄마다 켤지 정한다(2026-12-08). 저장된 작업을 되살리는
   * 동안은 `null`(«모름») — ④ 가 그동안 «작업에 없다»고 말하지 않게.
   */
  onCropIdsChange?: (ids: readonly string[] | null) => void;
  onPageOrderChange?: (
    order: readonly StudioOrderedPage[],
    pageCrops: readonly StudioCartPageIdentity[],
  ) => void;
  restoreRequest?: { id: number; crops: StudioCrop[] };
  storageScope?: string;
  branchId?: string | null;
  documentId?: string;
  onDocumentChange?: (id?: string) => void;
}) {
  const english = subject === "english";
  // 계정 저장소를 쓰나 — 영어판도 수학처럼 계정에(2026-12-08). 로그인 없는 미리보기만 이 브라우저에 둔다.
  const cloudScope = storageScope;
  const handledStep = useRef<number | null>(null);
  const handledExport = useRef<number | null>(null);
  const handledRestore = useRef<number | null>(null);
  const handledImport = useRef<number | null>(null);
  const [sources, setSources] = useState<StudioSource[]>([]);
  const [sourceId, setSourceId] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [rendered, setRendered] = useState<RenderedPage | null>(null);
  const [selection, setSelection] = useState<StudioRect | null>(null);
  const [storedCrops, setCrops] = useState<StudioCrop[]>([]);
  /** 영어판의 묶기 재료 — 쪽마다 인식한 영역 · 지운 문항. 수학은 비어 있다. */
  const [englishWork, setEnglishWork] = useState<StudioEnglishWork>(
    EMPTY_STUDIO_ENGLISH_WORK,
  );
  /*
   * 영어판 읽기의 때(2026-12-08 고침 — 원장님 «진행 막대 포함 모든 과정을 시험지만 다르고 일치하게»). 수학 ② 가 쪽 인식에 이어
   * 문제 인식을 바로 돌리듯, 쪽 인식이 끝나면(`commit`) 켜서 그 쪽 문항을 ② 에서 바로 읽는다 — 진행 띠가 «페이지» 다음
   * «문제»를 보인다. ② 에서는 쪽 인식이 세운 안 읽은 문항만 읽고, 손으로 그린 문항 · 상자를 고쳐 «다시 읽기 필요»가 된
   * 문항은 ③ 에서 읽는다(아래 `runEnglishReads`). ③ 으로 넘어갈 때도 켠다(`armEnglishReads`).
   * 되살린 작업은 켜지 않는다 — 열기만으로 유료 호출을 하지 않는다(수학도 되살릴 때 인식하지 않는다).
   */
  const englishReadsArmed = useRef(false);
  /** 자동 읽기가 시도한 조각 묶음(`studioEnglishReadKey`) — 같은 묶음은 한 번만. ③ 에 다시 들어서면 비운다. */
  const englishReadsTried = useRef(new Map<string, string>());
  /**
   * 원장님이 누른 읽기 가운데 이어 붙이기를 기다리는 것(문항 → 읽기의 뜻, 또는 실패한 작업의 다시 시도). 이어 붙이기 전에
   * 보내면 읽는 사이 그림이 바뀌어 «읽는 동안 고친 문항»으로 결과를 버린다 — 돈만 든다(리드 검토 6). ③ 을 떠나면 비운다.
   */
  const englishReadsWaiting = useRef(
    new Map<string, StudioAiCropReadMode | "retry">(),
  );
  /** 쪽 인식이 끝난 쪽(«원본:쪽») — 지금 보는 쪽이면 그 쪽 첫 문제를 고른다(수학 `onDetected` 와 같다). */
  const englishDetected = useRef<string[]>([]);
  /**
   * 수학 — 크롭을 고친 문제를 새 크롭으로 다시 읽는다(원장님 2026-12-13 «크롭을 조정하기도 전에 인식돼 버려 크롭 조정이
   * 의미가 없다»). 쪽 인식은 크롭을 넣자마자 문자 인식을 건다 — 크롭이 꼬리말까지 내려왔으면 저작권 안내가 본문에
   * 섞인다. 고친 뒤에도 옛 크롭의 글이 남았다. 도는 읽기는 옛 크롭이라 판이 바뀌어 결과를 버리므로(`cropSnapshotMatches`),
   * 그 읽기가 끝나기를 기다렸다가 다시 건다. 원장님이 손으로 고친 글(`contentEdited`)은 덮지 않는다.
   */
  const mathRereadAfterCrop = useRef(new Set<string>());
  // ③ 에 들어설 때 켠다(되살린 작업은 쪽 인식 없이 ③ 으로 갈 수 있다). 시도한 묶음은 비우지 않는다 — ② 에서 실패한 읽기를
  // ③ 에 들어설 때마다 저절로 다시 부르지 않는다(수학도 실패한 인식은 «다시 시도»로만 · 유료 호출).
  const armEnglishReads = () => {
    if (!english) return;
    englishReadsArmed.current = true;
  };
  // 쪽 인식이 끝난 뒤 그 쪽의 손으로 그린 영역을 피하려고 — 결과는 요청을 보낸 뒤의 화면에 들어간다.
  const latestCrops = useRef(storedCrops);
  useEffect(() => {
    latestCrops.current = storedCrops;
  }, [storedCrops]);
  const [orderHistory, setOrderHistory] = useState(() =>
    createPageOrderHistory([]),
  );
  const pageOrder = useMemo(
    () => reconcilePageOrder(orderHistory.present, sources),
    [orderHistory.present, sources],
  );
  const livePages = useMemo(() => activePageOrder(pageOrder), [pageOrder]);
  const currentPageIndex = livePages.findIndex(
    (page) => page.sourceId === sourceId && page.page === pageNumber,
  );
  const livePageKeys = useMemo(
    () => new Set(livePages.map(studioPageKey)),
    [livePages],
  );
  const crops = useMemo(() => {
    const ranks = new Map(
      livePages.map((page, index) => [studioPageKey(page), index]),
    );
    return storedCrops
      .filter((crop) => ranks.has(studioPageKey(crop)))
      .sort(
        (a, b) => ranks.get(studioPageKey(a))! - ranks.get(studioPageKey(b))!,
      );
  }, [storedCrops, livePages]);
  const [previews, setPreviews] = useState<
    Record<
      string,
      StudioPagePreview & { loading?: boolean; checking?: boolean }
    >
  >({});
  const previewCache = useRef(new Map<string, StudioPagePreview>());
  const previewController = useRef<AbortController | null>(null);
  /** «이 순서로 시작»이 걸어 둔 전체 자동 인식 — 쪽이 그려지고 AI 가 준비되면 한 번 돈다. */
  const autoRecognizeOnStart = useRef(false);
  const previewRequests = useRef(new Map<string, AbortSignal>());
  // One user-retry lane beside the serial initial pass bounds expensive renders.
  const previewRetries = useRef<{
    signal: AbortSignal;
    pending: { source: StudioSource; page: number }[];
    running: boolean;
  } | null>(null);
  const autoAnalyzeSources = useRef(new Set<string>());
  const analyzedPages = useRef(new Set<string>());
  // Manual inclusion/exclusion survives undo and preview retries for this work.
  const manualOutPages = useRef(new Set<string>());
  const [orderToast, setOrderToast] = useState("");
  const [activeCropId, setActiveCropId] = useState("");
  const [cropTool, setCropTool] = useState<
    "select" | "add-problem" | "add-figure" | "delete"
  >("add-problem");
  const [selectedBoxId, setSelectedBoxId] = useState("");
  const [inspectedPages, setInspectedPages] = useState<Record<string, string>>(
    {},
  );
  const [step, setStep] = useState<"upload" | "order" | "crop" | "review">(
    "upload",
  );
  const isPageOrder = step === "order";
  const pendingThumbnails =
    isPageOrder &&
    sources.some((source) =>
      initialPageOrder([source]).some((page) => {
        const preview = previews[studioPageKey(page)];
        return (
          !preview ||
          preview.loading ||
          preview.rotation !== (source.pageRotations?.[page.page] ?? 0)
        );
      }),
    );
  const pendingConfirmations =
    isPageOrder && Object.values(previews).some((preview) => preview.checking);
  /*
   * 시험지 화면의 단계 탭이 보내는 요청 — 그 단계로 간다. 2026-09-21 안 A 전에는
   * 「이전 검토 단계」 단추만 있어 `reviewRequest`(검수로만 가는 셈)였다. 탭이 넷이 되면서
   * 어느 단계로든 갈 수 있어야 해 단계까지 실어 나른다.
   * 검수 패널은 건드리지 않는다 — 원장님이 접어 둔 것을 펴지 않는다.
   */
  const [level, setLevel] = useState<SchoolLevel>("secondary");
  const [grade, setGrade] = useState("미지정");
  const [zoom, setZoom] = useState(100);
  /** 숫자 칸에 적고 있는 글 — Enter · blur 에서 적용하고, 아니면 `null`(칸은 지금 비율을 보인다). */
  const [zoomDraft, setZoomDraft] = useState<string | null>(null);
  const [importingBusy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(
    () => Boolean(cloudScope) || typeof indexedDB !== "undefined",
  );
  const stepRequested = useEffectEvent((next: "upload" | "crop" | "review") => {
    if (next === "crop" && isPageOrder) stopPendingPageAnalysis();
    if (next === "review") armEnglishReads();
    setStep(next);
  });
  useEffect(() => {
    if (restoring || !stepRequest || handledStep.current === stepRequest.id)
      return;
    handledStep.current = stepRequest.id;
    stepRequested(stepRequest.step);
  }, [stepRequest, restoring]);
  const busy = importingBusy || restoring;
  const [sessionStore] = useState(() =>
    english
      ? storageScope
        ? // 수학처럼 영어 «내 시험지»에서 골라 연다. 그동안 이 브라우저에만 두던 작업은 한 번 계정으로 옮긴다.
          new StudioSessionStore(storageScope, documentId, {
            autoResume: false,
            kind: "englishExtraction",
            importLegacyOnce: true,
            // 영어 기출분석 시험지에서 연 자료(`exam-{시험지 id}`)가 없으면 그 원본으로 새로 — 수학과 같다(2026-12-08)
            ...(newDocumentFiles ? { createIfMissing: true } : {}),
          })
        : // 로그인 없는 미리보기 — 수학 미리보기와 다른 이름의 이 브라우저 저장소에 두고 이어 한다
          new StudioSessionStore("english-extract:preview", undefined, {
            autoResume: true,
            localOnly: true,
          })
      : new StudioSessionStore(
          storageScope,
          documentId,
          newDocumentFiles
            ? { autoResume: false, createIfMissing: true }
            : { autoResume: false },
        ),
  );
  const reportDocument = useEffectEvent(() =>
    onDocumentChange?.(sessionStore.documentId),
  );
  const latestSave = useRef<(() => void) | undefined>(undefined);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const storageReady = useRef(false);
  const storageEpoch = useRef(0);
  const [sessionSave, setSessionSave] = useState(() =>
    restoring ? "불러오는 중" : "저장소 사용 불가",
  );
  const [savedSessionData, setSavedSessionData] =
    useState<StudioSessionData | null>(null);
  const [storageVersion, setStorageVersion] = useState(0);
  const [importProgress, setImportProgress] = useState<{
    done: number;
    total: number;
    name: string;
    startedAt: number;
    /** 계정에 저장된 작업을 되살리는 중 — 새 파일을 여는 것과 문구가 다르다(원장님 2026-09-18). */
    restoring?: boolean;
  } | null>(null);
  // 들어오자마자 계정에 저장된 작업을 되살린다 — 그동안 «파일 여는 중»이면 새 파일을 여는 것처럼 보인다.
  const busyLabel =
    restoring || importProgress?.restoring
      ? "이전 작업 불러오는 중…"
      : "파일 여는 중…";
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [coordinatesOpen, setCoordinatesOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);
  const [figureEditor, setFigureEditor] = useState<{
    cropId: string;
    figureId: string;
    draftFigure?: StudioFigure;
    onApply?: (next: StudioFigure) => void;
  } | null>(null);
  function openFigureEditor(
    crop: StudioCrop,
    figure: StudioFigure,
    onApply?: (next: StudioFigure) => void,
  ) {
    setFigureEditor({
      cropId: crop.id,
      figureId: figure.id,
      draftFigure: onApply ? figure : undefined,
      onApply,
    });
  }
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const studio = useRef<HTMLElement>(null);
  const focusButton = useRef<HTMLButtonElement>(null);
  const restartButton = useRef<HTMLButtonElement>(null);
  const restartDialog = useRef<HTMLDialogElement>(null);
  const cancelRestartButton = useRef<HTMLButtonElement>(null);
  const pageViewport = useRef<HTMLDivElement>(null);
  const pageSizer = useRef<HTMLDivElement>(null);
  /** 휠로 쌓는 소수 비율 — 상태는 정수라 작은 휠(트랙패드 오므리기)이 반올림에 먹히지 않게 여기에 쌓는다. */
  const zoomExact = useRef<number | null>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const [chromeHeight, setChromeHeight] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  /** 영어판 «도형 추가» — 끌기를 시작한 본문 조각의 열쇠(도형은 그 조각 안에 둔다 · `figureBounds`). */
  const figurePartKey = useRef<string | null>(null);
  const session = useRef<StudioSession>({
    generation: 0,
    importing: null,
    loadingPdfs: new Set(),
    documents: new Set(),
    renderTask: null,
  });
  const mounted = useRef(true);
  /**
   * 영어판 쪽 인식 — 수학과 같은 대기열 · 진행 띠 · 다시 시도 · 취소에 실려 돈다(`useStudioAi`).
   * 영역마다 쪽 그림에서 잘라 두고, 끝나면 그 쪽의 영역을 바꾼다 — 고친 영역 · 손으로 그린 영역은 지킨다.
   */
  const recognizeEnglishPage: StudioAiPageRecognizer = async (page, signal) => {
    const response = await requestStudioEnglishPage(
      { imageDataUrl: page.imageDataUrl, sourceName: page.sourceLabel },
      signal,
    );
    const regions = response.regions.flatMap(
      (region): StudioEnglishFreshRegion[] => {
        try {
          // 문항 안의 도표 · 그림 — 수학 쪽 인식처럼 지금 잘라 «내부 도형»의 씨앗으로 둔다(묶기가 옮긴다)
          const { figures, ...rest } = region;
          const figureSeeds = (figures ?? []).flatMap((box) => {
            const rect = studioEnglishRect(box);
            try {
              return [
                {
                  id: crypto.randomUUID(),
                  rect,
                  image: studioCropImage(page.canvas, rect),
                },
              ];
            } catch {
              return [];
            }
          });
          return [
            {
              ...rest,
              image: studioCropImage(
                page.canvas,
                studioEnglishRect(region.box),
              ),
              ...(figureSeeds.length ? { figureSeeds } : {}),
            },
          ];
        } catch {
          return [];
        }
      },
    );
    const grade = response.detectedGrade;
    const key = studioPageKey(page);
    return {
      empty: !regions.length,
      warnings: response.warnings,
      // 뒤집힌 쪽은 수학처럼 한 번만 돌려 다시 인식한다 — 그 쪽에 이미 문항이 있으면 돌리지 않는다(`studioEnglishPageCheck.ts`)
      upsideDown: response.upsideDown,
      keepOrientation: studioEnglishPageHasWork(
        latestEnglishWork.current.pages,
        latestCrops.current,
        key,
      ),
      detectedGrade:
        grade && STUDIO_ENGLISH_GRADE.test(grade.grade)
          ? ({ ...grade } as DevAiDetectedGrade)
          : undefined,
      commit: () => {
        // 수학처럼 쪽이 끝나면 그 쪽 문제를 바로 읽고(②), 지금 보는 쪽이면 첫 문제를 고른다(`onDetected`)
        englishReadsArmed.current = true;
        englishDetected.current.push(`${page.sourceId}:${page.page}`);
        const fixed = latestCrops.current
          .filter(
            (crop) =>
              crop.english && !crop.english.key && studioPageKey(crop) === key,
          )
          .map((crop) => crop.rect);
        setEnglishWork((work) => ({
          ...work,
          pages: {
            ...work.pages,
            [key]: studioEnglishMergePage(work.pages[key], regions, fixed),
          },
          removed: studioEnglishForgetRemoved(work.removed, key),
        }));
      },
    };
  };
  /*
   * 영어판 ③ 읽기(2026-12-08) — 수학 «문자 인식»(`ocr`) 자리의 크롭 작업으로 돈다(대기열 · 진행 띠 · 다시 시도 · 취소가 같다).
   * 문항 하나의 작업: 붙은 머리 가운데 지금 조각을 안 읽은 것을 먼저 읽고(같은 머리는 한 번 — `englishHeadReads` 가 묶는다),
   * 본문 조각만 이어 붙여 읽는다. 머리 칸은 머리 열쇠마다 영어 작업에, 문항 칸은 크롭의 `english.read` 에 둔다.
   * 무엇을 읽을지는 그 작업의 뜻(`mode` — 작업 항목에만 붙어 끝나면 사라진다 · 리드 검토 2026-12-08)이 정한다:
   * 자동은 손으로 고친 칸을 두고, 카드의 «다시 인식»은 덮고, 다 읽은 문항의 «다시 인식»은 머리까지 처음부터 읽는다.
   */
  const latestEnglishWork = useRef(englishWork);
  useEffect(() => {
    latestEnglishWork.current = englishWork;
  }, [englishWork]);
  const [englishHeadReads] = useState(() => new StudioEnglishSharedReads());
  /**
   * 머리마다 이 화면에서 마지막으로 읽은 조각 지문(머리 열쇠 → 지문). 머리 칸은 상태(`englishWork`)로 들어가 다음 그림
   * 뒤에야 `latestEnglishWork` 에 보인다 — 그 사이 대기열의 다음 문항이 같은 머리를 또 읽지 않게 바로 적어 둔다.
   * 머리마다 하나라 조각이 A → B → A 로 돌아오면 다시 읽는다(리드 검토 5).
   */
  const englishHeadsRead = useRef(new Map<string, string>());
  /** 읽어 보니 문항 번호 줄이라 문항으로 되돌린 머리 열쇠 — 그 머리를 기다리던 본문 읽기를 멈춘다 */
  const englishHeadsAsQuestion = useRef(new Set<string>());
  const readEnglishCrop: StudioAiCropReader = async (crop, signal, mode) => {
    const work = latestEnglishWork.current;
    const target = crop.english;
    if (!target) throw new Error("문항을 찾지 못했습니다.");
    const bundle = studioEnglishReadBundle(target);
    for (const head of bundle.heads) {
      const before = work.heads?.[head.key];
      const signature = studioEnglishPartsSignature(head.parts);
      if (
        !studioEnglishNeedsRead(before, head.parts, mode) ||
        (mode !== "force" &&
          englishHeadsRead.current.get(head.key) === signature)
      )
        continue;
      const id = `${head.key}\n${signature}`;
      await englishHeadReads.read(
        id,
        async (shared) => {
          const response = await requestStudioEnglishRead(
            {
              imageDataUrl: await studioEnglishReadImage(
                head.parts,
                work.pages,
                "",
                shared,
              ),
              kind: "group",
              label: null,
            },
            shared,
          );
          if (response.kind !== "group" || !mounted.current) return;
          // 읽는 사이 머리 조각이 바뀌었으면 버린다 — «다시 읽기 필요»로 남아 자동 읽기가 새 조각을 읽는다.
          // 판(출력 방식 · 검수 표시)은 보지 않는다 — 읽은 조각 지문으로만 가린다(리드 검토 ③)
          if (
            studioEnglishHeadSignature(latestCrops.current, head.key) !==
            signature
          )
            return;
          englishHeadsRead.current.set(head.key, signature);
          // 머리가 아니라 문항 번호 줄(«서술형1. 다음 글을 …»)이었다 — 그 영역을 문항으로 되돌린다. 다시 묶으면 뒤의 같은
          // 번호 조각이 붙고 다른 문항에서 머리가 떨어진다(`studioEnglishHeadAsQuestion` · 경명여고 1-1 기말 2026-12-08)
          const asQuestion = studioEnglishHeadIsQuestion(
            response.fields.instruction,
          );
          if (asQuestion) {
            englishHeadsAsQuestion.current.add(head.key);
            setEnglishWork((current) =>
              studioEnglishHeadAsQuestion(current, head.key, asQuestion),
            );
            return;
          }
          // 읽는 동안 원장님이 머리를 고쳤으면 덮지 않는다(수학 «고친 문항은 덮지 않는다»)
          if (latestEnglishWork.current.heads?.[head.key] !== before) return;
          const fields = response.fields;
          setEnglishWork((current) =>
            current.heads?.[head.key] !== before
              ? current
              : studioEnglishSaveHead(current, head.key, fields, head.parts),
          );
          // 머리 글이 바뀌었으면 그 머리를 쓰는 검수 완료 문항의 검수를 푼다 — 손으로 고친 것과 같은 규칙(리드 검토 2)
          if (studioEnglishHeadTextChanged(before?.fields, fields))
            setCrops((previous) => studioEnglishHeadEdited(previous, head.key));
        },
        signal,
      );
    }
    // 붙은 머리가 문항으로 되돌아갔다 — 다시 묶은 문항을 자동 읽기가 새로 읽는다(지금 본문을 읽으면 버려질 수 있는 유료 호출)
    if (
      bundle.heads.some((head) => englishHeadsAsQuestion.current.has(head.key))
    )
      return {};
    if (!studioEnglishNeedsRead(target.read, bundle.own, mode)) return {};
    const response = await requestStudioEnglishRead(
      {
        imageDataUrl: await studioEnglishReadImage(
          bundle.own,
          work.pages,
          crop.image,
          signal,
        ),
        kind: "question",
        label: target.label,
      },
      signal,
    );
    if (response.kind !== "question") return {};
    // 넣을 때의 문항에 `read` 만 — 읽는 사이 바뀐 이름을 되돌리지 않는다(리드 검토 6). 맞는지는 판이 아니라 본문 조각
    // 지문으로 가린다(리드 검토 ③) — 출력 방식 · 검수 표시를 바꿔도 넣고, 조각이 바뀌었으면 버린다(«다시 읽기 필요»)
    return studioEnglishReadPatch(target, {
      fields: response.fields,
      parts: studioEnglishPartsSignature(bundle.own),
    });
  };
  /*
   * 영어판 ③ 해설(2026-12-08 «영어도 전체 해설 생성») — 수학 «해설 생성»(`solution`) 자리의 크롭 작업으로 돈다(대기열 · 동시 2 ·
   * 진행 띠 · 다시 시도 · 취소 · 끝 문구가 같다). 문항 하나의 작업: 붙은 머리 가운데 해석이 없거나 머리 글이 바뀐 것을 먼저
   * 만들고(같은 머리는 한 번 — `englishHeadSolutions` 가 묶는다), 문항의 해설을 만든다. 그림은 도표 문항만 같이 보낸다.
   * 정답은 크롭의 `answer`, 해설은 크롭의 `englishSolution`, 머리 해석은 영어 작업의 `headSolutions` 에 둔다.
   */
  const [englishHeadSolutions] = useState(() => new StudioEnglishSharedReads());
  /** 머리마다 이 화면에서 마지막으로 해석을 만든 머리 글의 지문 — 상태가 다음 그림에 보이기 전에 같은 머리를 또 만들지 않게 */
  const englishHeadsSolved = useRef(new Map<string, string>());
  const solveEnglishCrop: StudioAiCropReader = async (crop, signal) => {
    const work = latestEnglishWork.current;
    const input = studioEnglishSolutionInput(crop, work.heads);
    if (!crop.english || !input)
      throw new Error("문제 내용을 먼저 문자 인식해 주세요.");
    for (const head of input.heads) {
      const basis = studioEnglishHeadSolutionBasis(head.fields);
      if (
        work.headSolutions?.[head.key]?.basis === basis ||
        englishHeadsSolved.current.get(head.key) === basis
      )
        continue;
      await englishHeadSolutions.read(
        `${head.key}\n${basis}`,
        async (shared) => {
          const response = await requestStudioEnglishSolution(
            studioEnglishHeadSolutionRequest(
              latestCrops.current,
              head.key,
              englishHeadLabel(head.key),
              head.fields,
            ),
            shared,
          );
          if (response.kind !== "group" || !mounted.current) return;
          // 만드는 사이 머리 글이 바뀌었으면 버린다 — «다시 생성 필요»로 남는다
          const now = latestEnglishWork.current.heads?.[head.key];
          if (!now || studioEnglishHeadSolutionBasis(now.fields) !== basis)
            return;
          englishHeadsSolved.current.set(head.key, basis);
          const solution = response.solution;
          setEnglishWork((current) =>
            studioEnglishSaveHeadSolution(current, head.key, solution, basis),
          );
        },
        signal,
      );
    }
    const imageDataUrl = studioEnglishSolutionNeedsImage(crop, input)
      ? await studioEnglishReadImage(
          studioEnglishReadBundle(crop.english).own,
          work.pages,
          crop.image,
          signal,
        )
      : undefined;
    const response = await requestStudioEnglishSolution(
      studioEnglishQuestionSolutionRequest(crop, input, imageDataUrl),
      signal,
    );
    if (response.kind !== "question")
      throw new Error("해설 결과를 확인하지 못했습니다. 다시 시도해 주세요.");
    // 넣을 때의 문항에 정답 · 해설만 — 만드는 사이 읽은 글이 바뀌었거나 해설을 손으로 고쳤으면 버린다
    return studioEnglishSolutionPatch(
      crop,
      studioEnglishSolutionBasis(input),
      response.solution,
      () => latestEnglishWork.current.heads,
    );
  };
  const studioAi = useStudioAi({
    pageRecognizer: english ? recognizeEnglishPage : undefined,
    cropReader: english ? readEnglishCrop : undefined,
    cropSolver: english ? solveEnglishCrop : undefined,
    crops,
    setCrops,
    activePages: livePages,
    contextKey: `${sourceId}:${pageNumber}`,
    active,
    // 도형 생성은 ② 영역 지정이 끝난 뒤에 — 크롭과 같이 돌리면 칸을 고친 뒤 두 번 만든다(원장님 2026-09-21).
    figuresDeferred: step !== "review",
    onRotatePage: (id, page, delta) => {
      if (!livePageKeys.has(studioPageKey({ sourceId: id, page }))) return;
      setSources((previous) =>
        previous.map((source) =>
          source.id === id
            ? {
                ...source,
                pageRotations: {
                  ...source.pageRotations,
                  [page]: ((source.pageRotations?.[page] ?? 0) + delta) % 360,
                },
              }
            : source,
        ),
      );
      setInspectedPages((previous) => {
        const next = { ...previous };
        delete next[`${id}:${page}`];
        return next;
      });
      setSelection(null);
      setNotice(`${page}쪽의 뒤집힌 방향을 바로잡고 다시 인식합니다.`);
    },
    onDetected: (id) => {
      setActiveCropId(id);
      setSelectedBoxId(id);
      setCropTool("select");
      setSelection(null);
      setInspectorOpen(true);
    },
  });
  const activePageJobs = studioAi.pageJobs.filter((job) =>
    livePageKeys.has(studioPageKey(job)),
  );
  // 문제 추출 시연(원장님 2026-11-11) — 시연 계정이 시연 PDF 를 열면 AI 응답을 녹화본으로 답한다(`useStudioDemo.ts`).
  useStudioDemo(sources);
  // 시연 계정에게만 — 서버에 둔 시연 시험지를 이 PC 에 파일 없이 연다(원장님 2026-11-11 «어디서든 아이디로»)
  const demoFile = useStudioDemoFile(!english);
  // 예제 지면은 과목마다 — 같은 자리 · 같은 크기의 한 장(원장님 2026-12-08 «수학은 수학 예제, 영어는 영어 예제»)
  const drawSample = english ? drawStudioEnglishSample : drawStudioSample;
  const recognizingPage = studioAi.isPageBusy(sourceId, pageNumber);
  /** 담은 문항 장부 — 시험지의 담은 목록 하나에서 센다(`studioCart.ts`). */
  const cart = useStudioCart({
    picked,
    removed,
    onAdd,
    onRemove,
    onRemoveAll,
    onRestore,
    pageOrder,
    pageCrops: storedCrops,
    onPageOrderChange,
  });
  /**
   * 크롭 → 시험지 문항. 영어판은 영어 칸(`englishExtract`)을 싣는다 — 글 모드는 ③ 에서 읽은 칸, 아니면 이어 붙인 한 장
   * (④ — 2026-12-08 `studioEnglishOutput.ts`). 영어 글은 수학 본문(`content`)에 넣지 않는다.
   */
  const toProblem = (crop: StudioCrop) =>
    english
      ? studioEnglishExtractProblem(
          crop,
          // 쪽 영역까지 — 읽지 않은 머리는 원본 머리 조각 그림으로 묶음 위에 한 번(크롭에는 머리가 없다)
          englishExtractReadOf(
            crop,
            englishWork.heads,
            englishWork.pages,
            englishWork.headSolutions,
          ),
        )
      : studioProblem(crop);
  // 영어판은 담은 판의 영어 칸까지 견준다 — 머리를 고치면 문항 판 번호는 그대로라 판 번호만 보면 옛 머리가 나간다.
  const cartState = (crop: StudioCrop) =>
    english
      ? studioEnglishCartState(
          crop,
          englishExtractReadOf(
            crop,
            englishWork.heads,
            englishWork.pages,
            englishWork.headSolutions,
          ),
          cart.picked,
          cart.removed,
        )
      : studioCartState(crop, cart.picked, cart.removed);
  const [cartOpen, setCartOpen] = useState(false);
  const cartToggle = useRef<HTMLButtonElement>(null);
  const cartPanelId = useId();
  // 수학판 · 영어판이 한 화면에 같이 떠 있다 — 고정 id 면 서로의 설명을 읽는다(리드 검토 F)
  const domId = useId();
  const keyboardHelpId = `${domId}-crop-keyboard-help`;
  const restartTitleId = `${domId}-restart-title`;
  const restartDescriptionId = `${domId}-restart-description`;
  // 시험지에 이 판 그대로 담긴 것은 한꺼번에 인식·해설에서 뺀다(전에는 `crop.added` 가 그 일을 했다).
  const unreadCrops = crops.filter(
    (crop) => !crop.content.trim() && cartState(crop) !== "picked",
  );
  // 해설은 담은 뒤에 만들어도 시험지에 저절로 들어간다(아래 효과) — 담은 문항도 «해설 없는 N개 생성»에 든다.
  // 뺀 문항만 건너뛴다(원장님 2026-11-11).
  // 영어판은 지금 조각을 다 읽은 문항이 «내용이 있는» 문항이다(영어 글은 `content` 에 없다)
  const unsolvedCrops = crops.filter((crop) =>
    english
      ? studioEnglishSolutionInput(crop, englishWork.heads) !== null &&
        !studioEnglishSolved(crop) &&
        cartState(crop) !== "removed"
      : crop.content.trim() &&
        !crop.solution.trim() &&
        cartState(crop) !== "removed",
  );
  /**
   * 해설 생성이 끝난 담은 문항은 시험지의 같은 자리에 새 판을 넣는다(원장님 2026-11-11 «해설은 자동 반영»).
   * 전에는 해설이 작업실에만 들어가고 시험지에는 해설 없는 판이 남아 «해설 없음»으로 나갔다.
   * 본문·보기·그림까지 바뀐 문항은 그대로 «반영 전» — 원장님이 «반영»을 누른다.
   */
  const solutionJobsDone = studioAi.cropJobs
    .filter((job) => job.action === "solution" && job.state === "complete")
    .map((job) => job.cropId)
    .join(",");
  useEffect(() => {
    if (!solutionJobsDone) return;
    const done = new Set(solutionJobsDone.split(","));
    const reflect = crops.filter((crop) => {
      if (
        !done.has(crop.id) ||
        !(crop.english ? studioEnglishSolved(crop) : crop.solution.trim())
      )
        return false;
      const entry = cart.picked.find((problem) => problem.id === crop.id);
      return Boolean(
        entry?.studioCrop &&
        (entry.studioCrop.revision ?? 0) !== (crop.revision ?? 0) &&
        onlySolutionChanged(entry.studioCrop, crop),
      );
    });
    if (reflect.length) cart.add(reflect.map(toProblem));
    // 장부(`cart`)는 매 렌더 새 객체다 — 판이 바뀐 문항이 있을 때만 위에서 걸러 넣는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solutionJobsDone, crops, cart.picked]);

  // The workspace keeps inactive views mounted; leaving must release modal state.
  if (!active && focusMode) setFocusMode(false);
  if (!active && restartOpen) setRestartOpen(false);
  if (!active && cartOpen) setCartOpen(false);

  const currentSource = sources.find((item) => item.id === sourceId);
  const sourceJobs = activePageJobs.filter((job) => job.sourceId === sourceId);
  const sourceRecognizing = sourceJobs.some((job) =>
    ["queued", "rendering", "running"].includes(job.state),
  );
  const currentPageJob = sourceJobs.find((job) => job.page === pageNumber);
  const editing = Boolean(
    currentSource && (step === "crop" || step === "review"),
  );
  /*
   * 편집창 확대는 원장님 선택에만 따른다 — 단계가 바뀐다고 건드리지 않는다.
   * 원장님 2026-09-21 «편집창 확대/축소도 자동으로 하지말고 사용자 선택에 놔둘것»:
   * 2026-09-19 에 고르신 시안 B(«검수에 들어서면 확대, 잘라내기로 돌아가면 되돌림»)를
   * 2026-09-21 에 물린 것이다. 되살리지 말 것 — 켜고 끄는 길은 띠의 «편집창 확대/축소»
   * 단추와 Esc 뿐이고, 고른 상태는 단계를 오가도 그대로 남는다.
   * (작업실을 떠나면 푸는 것은 위 `!active` 줄이 한다 — 확대는 바깥을 inert 로 덮는다.)
   */
  const activeCrop = crops.find((item) => item.id === activeCropId);
  const figureCrop = crops.find((crop) => crop.id === figureEditor?.cropId);
  const editedFigure =
    figureEditor?.draftFigure ??
    figureCrop?.figures?.find((figure) => figure.id === figureEditor?.figureId);
  const editedFigureIndex =
    figureCrop?.figures?.findIndex(
      (figure) => figure.id === editedFigure?.id,
    ) ?? -1;
  const activeCropIndex = crops.findIndex((item) => item.id === activeCropId);
  const pageCrops = crops.filter((crop) =>
    english && crop.english
      ? // 영어 문항은 단 · 쪽을 넘는다 — 본문 조각이 이 쪽에 하나라도 있으면 이 쪽의 문항이다.
        crop.english.parts.some(
          (part) =>
            part.role === "own" &&
            part.sourceId === sourceId &&
            part.page === pageNumber,
        )
      : crop.sourceId === sourceId && crop.page === pageNumber,
  );
  const reviewedCount = crops.filter((crop) => crop.reviewed).length;
  const pageKey = `${sourceId}:${pageNumber}`;
  const pageSignature = JSON.stringify(
    pageCrops.map((crop) => [
      crop.id,
      crop.rect,
      crop.figures?.map((figure) => [figure.id, figure.rect]),
      ...(crop.english
        ? [crop.english.parts.map((part) => [part.key, part.rect])]
        : []),
    ]),
  );
  const pageInspected = Boolean(
    pageCrops.length && inspectedPages[pageKey] === pageSignature,
  );
  /** 영어판 쪽 위 상자 — 이 쪽에 있는 문항 조각 전부, 같이 쓰는 머리는 한 번만. */
  const englishBoxes = english
    ? studioEnglishPageBoxes(crops, englishWork.pages, sourceId, pageNumber)
    : [];
  /** 영어판 쪽 위 도형 상자 — 제 본문 조각이 이 쪽에 있는 도형(울타리는 그 조각 · `studioEnglishFigures.ts`). */
  const englishFigures = english
    ? studioEnglishPageFigures(crops, sourceId, pageNumber)
    : [];
  /** «영역 편집»의 «N도형» — 이 쪽 위에 선 도형 상자 수(수학은 이 쪽 문제의 도형) */
  const pageFigureCount = english
    ? englishFigures.length
    : pageCrops.reduce((total, crop) => total + (crop.figures?.length ?? 0), 0);
  /**
   * «도형» 말(쪽 셈 «N도형» · 범례 «내부 도형»)을 세우나 — 수학은 늘. 영어는 대부분의 문항에 도형이 없어
   * (원장님 2026-12-08 «특별히 도형을 크롭한다는 이런 문구는 없애도 될거같은데»), 이 쪽에 도형이 있거나
   * «도형 추가»를 고른 동안에만 선다.
   */
  const showFigureWords =
    !english || pageFigureCount > 0 || cropTool === "add-figure";
  const pageReady = Boolean(
    currentPageIndex >= 0 &&
    rendered &&
    rendered.sourceId === sourceId &&
    rendered.number === pageNumber,
  );
  /*
   * «전체 보기»의 쪽 폭(px) — 쪽 한 장이 스크롤 칸에 다 들어오는 크기. «너비 맞춤»(100%)의 폭은 칸의 안쪽 폭
   * (`viewportSize.width`)이라, 전체 보기가 지금 몇 %로 보이는지는 둘의 비다(숫자 칸이 그 값을 보이고,
   * Ctrl + 휠은 거기서 출발한다).
   */
  const fitPageWidth =
    rendered && rendered.canvas.height > 0
      ? Math.max(
          1,
          Math.min(
            viewportSize.width - 24,
            ((viewportSize.height - 24) * rendered.canvas.width) /
              rendered.canvas.height,
          ),
        )
      : 1;
  const fitPagePercent =
    viewportSize.width > 0
      ? Math.max(1, Math.round((fitPageWidth / viewportSize.width) * 100))
      : 100;
  /** 지금 지면이 쪽 폭의 몇 %로 보이는가 — 전체 보기(0)도 실제 비율로 센다. */
  const effectiveZoom = zoom === 0 ? fitPagePercent : zoom;
  // «N문항 담기»·«담고 내보내기»가 담을 것 — 뺀 것·고친 뒤 반영 전인 것은 없다(`studioCartPending`).
  const pendingCrops = studioCartPending(crops, cart.picked, cart.removed);
  const pendingCount = pendingCrops.length;
  const compositionBlocked =
    busy || studioAi.running || sessionSave === "복원 실패";
  // 바닥 «M문항 담음» — 작업실 문항 가운데 시험지에 있는 것(고친 뒤 반영 전 포함).
  const pickedHereCount = crops.filter((crop) =>
    cart.picked.some((problem) => problem.id === crop.id),
  ).length;
  // 시험지 화면의 「OCR · 디지털화」 탭 배지가 이 값을 쓴다(안 A).
  const reportCropCount = useEffectEvent(() =>
    onCropCountChange?.(crops.length),
  );
  useEffect(reportCropCount, [crops.length, reportCropCount]);
  // 영어 ④ «원본 편집»이 이 값을 쓴다 — 되살리는 동안은 «모름»(null), 문항이 바뀔 때만 알린다
  const cropIdsKey = restoring ? null : crops.map((crop) => crop.id).join("\n");
  const reportCropIds = useEffectEvent(() =>
    onCropIdsChange?.(
      cropIdsKey === null ? null : crops.map((crop) => crop.id),
    ),
  );
  useEffect(() => {
    reportCropIds();
  }, [cropIdsKey]);
  const readyToCrop =
    pageReady && selection && rendered
      ? studioPixelRect(
          selection,
          rendered.canvas.width,
          rendered.canvas.height,
        )
      : null;
  const validSelection = Boolean(
    readyToCrop && readyToCrop.width >= 8 && readyToCrop.height >= 8,
  );

  /**
   * 이어 붙인 문항 그림 — 본문 조각만(머리는 크롭에 넣지 않는다 · 원장님 2026-12-08 «문항 크롭에서 빼고 한 번만»).
   * 그동안 본문 조각이 또 바뀌었으면 버린다(늦게 온 옛 그림이 새 조각을 덮지 않게).
   * 그림과 함께 어느 조각 묶음으로 만들었는지(`imageParts`)를 적는다 — 실패했거나 끝나기 전에 닫혀 저장된 크롭은
   * 이것이 비어 있어, 다음 묶기(되살린 뒤 포함)가 다시 붙인다. 같은 묶음을 붙이는 중이면 또 시작하지 않는다.
   */
  const stitching = useRef(new Map<string, string>());
  function stitchEnglishCrop(question: StudioEnglishQuestion) {
    const expected = studioEnglishImageSignature(question);
    if (stitching.current.get(question.id) === expected) return;
    stitching.current.set(question.id, expected);
    const settle = () => {
      if (stitching.current.get(question.id) === expected)
        stitching.current.delete(question.id);
    };
    void studioEnglishStitch(
      studioEnglishImageParts(question.parts).map((part) => part.image),
    )
      .then((image) => {
        settle();
        if (!mounted.current) return;
        setCrops((previous) =>
          previous.map((crop) =>
            crop.id === question.id &&
            crop.english &&
            studioEnglishImageSignature(crop.english) === expected
              ? {
                  ...crop,
                  image,
                  english: { ...crop.english, imageParts: expected },
                }
              : crop,
          ),
        );
      })
      .catch((cause: unknown) => {
        settle();
        if (mounted.current)
          setError(
            cause instanceof Error
              ? cause.message
              : "문제 이미지를 만들 수 없습니다.",
          );
      });
  }
  /*
   * 영어판 묶기 — 쪽 영역이 바뀔 때마다(쪽 인식이 하나 끝날 때마다 · 고칠 때마다) 시험지 전체를 다시 묶는다.
   * 끝에 한 번이 아니라 매번인 까닭: 원장님은 진행을 쪽마다 확인한다 — 수학도 쪽이 끝나면 그 쪽 문항이 바로 선다.
   * 크롭은 앞의 갱신 위에 얹는다(함수 갱신) · 학년 맞추기(아래)보다 먼저 선언해 새 문항에도 학년이 들어가게 한다.
   */
  const deriveEnglish = useEffectEvent(() => {
    const questions = studioEnglishQuestions(
      studioEnglishExam(livePages, englishWork.pages),
      englishWork.pages,
      englishWork.removed,
    );
    const meta = (id: string) => {
      const source = sources.find((item) => item.id === id);
      return {
        name: source?.name ?? "",
        grade: source?.grade ?? "미지정",
        level: source?.level ?? ("secondary" as const),
      };
    };
    const { stitch } = studioEnglishCrops(storedCrops, questions, meta);
    setCrops((previous) => studioEnglishCrops(previous, questions, meta).crops);
    const byId = new Map(questions.map((question) => [question.id, question]));
    for (const crop of stitch) {
      const question = byId.get(crop.id);
      if (question) stitchEnglishCrop(question);
    }
  });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 쪽 영역에서 문항 크롭을 다시 묶는다
    if (english) deriveEnglish();
  }, [english, englishWork, livePages]);

  // 인식 중인 쪽 — 그 쪽에 조각이 있거나 그 쪽으로 이어지는 문항은 아직 읽지 않는다(`studioEnglishPartsSettled`).
  const englishBusyPages = new Set(
    studioAi.pageJobs
      .filter((job) => ["queued", "rendering", "running"].includes(job.state))
      .map((job) => studioPageKey(job)),
  );
  const englishBusyKey = [...englishBusyPages].join("|");
  const nextLivePage = (key: string) => {
    const index = livePages.findIndex((page) => studioPageKey(page) === key);
    return index >= 0 && livePages[index + 1]
      ? studioPageKey(livePages[index + 1])
      : undefined;
  };
  // 이어 붙이기가 끝난 문항 — 읽는 동안 그림이 바뀌면 «읽는 동안 고친 문항»으로 결과를 버린다
  const englishStitched = (crop: StudioCrop) =>
    Boolean(
      crop.english &&
      (!studioEnglishNeedsStitch(crop.english) ||
        crop.english.imageParts === studioEnglishImageSignature(crop.english)),
    );
  const runEnglishReads = useEffectEvent(() => {
    // 수학처럼 단계를 떠나도 읽기를 끊지 않는다 — 쪽마다 바로 읽는다(원장님 2026-12-08 «진행 막대 포함 모든 과정을 일치하게»)
    if (!studioAi.available) return;
    // 원장님이 누른 읽기 가운데 이어 붙이기가 끝난 것
    const ready = new Map<StudioAiCropReadMode, string[]>();
    for (const [id, mode] of englishReadsWaiting.current) {
      const crop = crops.find((item) => item.id === id);
      if (!crop?.english) {
        englishReadsWaiting.current.delete(id);
        continue;
      }
      if (!englishStitched(crop) || studioAi.isCropBusy(id)) continue;
      englishReadsWaiting.current.delete(id);
      if (mode === "retry") void studioAi.retryCrop(id, "ocr", { first: true });
      else ready.set(mode, [...(ready.get(mode) ?? []), id]);
    }
    // 원장님이 누른 읽기 — 기다리는 해설 앞에 선다(`requestEnglishReads`)
    for (const [mode, ids] of ready)
      void studioAi.processCrops("ocr", ids, mode, { first: true });
    if (!englishReadsArmed.current) return;
    const targets = studioEnglishReadTargets(crops, englishWork.heads).filter(
      (crop) =>
        !studioAi.isCropBusy(crop.id) &&
        !englishReadsWaiting.current.has(crop.id) &&
        englishStitched(crop) &&
        studioEnglishPartsSettled(
          crop.english!,
          englishWork.pages,
          englishBusyPages,
          nextLivePage,
        ) &&
        // ② 에서는 쪽 인식이 세운 문항(열쇠가 있다) 가운데 안 읽은 것만 — 수학 ② 의 «문제 인식»과 같다. 손으로 그린
        // 문항과 상자를 고친 뒤의 «다시 읽기 필요»는 ③ 에서 읽는다(고치는 동안 같은 문항을 거듭 읽지 않는다 · 유료 호출)
        (step === "review" ||
          (Boolean(crop.english!.key) &&
            studioEnglishCropReadState(crop.english!, englishWork.heads) ===
              "unread")) &&
        englishReadsTried.current.get(crop.id) !==
          studioEnglishReadKey(crop.english!),
    );
    if (!targets.length) return;
    for (const crop of targets)
      englishReadsTried.current.set(
        crop.id,
        studioEnglishReadKey(crop.english!),
      );
    void studioAi.processCrops(
      "ocr",
      targets.map((crop) => crop.id),
      "auto",
    );
  });
  const runMathRereads = useEffectEvent(() => {
    if (english || !studioAi.available) return;
    const ready: string[] = [];
    for (const id of mathRereadAfterCrop.current) {
      const crop = crops.find((item) => item.id === id);
      if (!crop || crop.ocr?.contentEdited) {
        mathRereadAfterCrop.current.delete(id);
        continue;
      }
      // 옛 크롭의 읽기가 도는 중 — 끝나면(판이 달라 버려진다) 다시 건다
      if (studioAi.isCropBusy(id, "ocr")) continue;
      mathRereadAfterCrop.current.delete(id);
      ready.push(id);
    }
    if (ready.length)
      void studioAi.processCrops("ocr", ready, undefined, { first: true });
  });
  useEffect(() => {
    runMathRereads();
  }, [crops, studioAi.cropJobs]);
  useEffect(() => {
    if (english) runEnglishReads();
  }, [
    english,
    step,
    crops,
    englishWork,
    englishBusyKey,
    studioAi.available,
    studioAi.cropJobs,
  ]);
  // PDF 글자층 대조(2026-12-08 — 수학과 같은 확인) — 그 쪽 문항 · 머리 읽기가 다 끝나면 읽은 글을 견줘 그 쪽 작업에 단다
  const settleEnglishTextLayers = useEffectEvent(() => {
    for (const job of studioAi.pageJobs) {
      if (job.state !== "complete") continue;
      const text = studioEnglishPageReadText(
        crops,
        englishWork.heads,
        studioPageKey(job),
        (id) => studioAi.isCropBusy(id, "ocr"),
      );
      if (text !== null)
        studioAi.settlePageTextLayer(
          job.sourceId,
          job.page,
          text,
          studioEnglishTextLayerWarning,
        );
    }
  });
  useEffect(() => {
    if (english) settleEnglishTextLayers();
  }, [english, crops, englishWork.heads, studioAi.pageJobs, studioAi.cropJobs]);
  // 쪽 인식이 끝났고 지금 그 쪽을 보고 있으면 그 쪽 첫 문제를 고른다 — 수학 `onDetected` 와 같다
  // (전에는 아무것도 안 골라 ③ 이 «인식된 문제가 없습니다»를 보였다). 크롭은 묶기 뒤에 서서 그때까지 기다린다.
  const selectEnglishDetected = useEffectEvent(() => {
    if (!englishDetected.current.length || recognizingPage) return;
    if (!englishDetected.current.includes(`${sourceId}:${pageNumber}`)) {
      englishDetected.current = [];
      return;
    }
    // 이미 이 쪽 문제를 고르고 있으면 그대로 둔다 — 쪽을 다시 인식해도 고른 문제가 남는다(리드 검토 B)
    if (pageCrops.some((crop) => crop.id === activeCropId)) {
      englishDetected.current = [];
      return;
    }
    const box = englishBoxes.find((item) => item.part.role === "own");
    if (!box) return;
    englishDetected.current = [];
    selectEnglishBox(box.id);
    setSelection(null);
    setInspectorOpen(true);
  });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 묶기가 크롭을 세운 뒤에야 고를 문제가 있다(`deriveEnglish` 도 효과)
    if (english) selectEnglishDetected();
  }, [english, crops, recognizingPage]);
  /**
   * 원장님이 누른 읽기 — 이어 붙이기가 끝난 문항은 바로, 아니면 끝나기를 기다렸다가(`englishReadsWaiting`) 보낸다.
   * `mode` 를 안 주면 카드의 뜻: 다 읽은 문항이면 머리까지 처음부터(force), 아니면 손으로 고친 칸도 다시(explicit).
   * 기다리는 해설 앞에 선다(`first` — 2026-12-08 원장님 «전체 디지털화 — 눌러도 아무 일이 없다»: 해설 생성 중에 누르면
   * 같은 대기열의 해설이 다 끝난 뒤에야 읽었다). 읽기는 해설의 재료다.
   */
  function requestEnglishReads(
    ids: readonly string[],
    mode?: StudioAiCropReadMode | "retry",
  ) {
    const now = new Map<StudioAiCropReadMode, string[]>();
    for (const id of ids) {
      const crop = crops.find((item) => item.id === id);
      if (!crop?.english) continue;
      const next =
        mode ??
        (studioEnglishCropReadState(crop.english, englishWork.heads) === "read"
          ? "force"
          : "explicit");
      if (!englishStitched(crop)) englishReadsWaiting.current.set(id, next);
      else if (next === "retry")
        void studioAi.retryCrop(id, "ocr", { first: true });
      else now.set(next, [...(now.get(next) ?? []), id]);
    }
    for (const [next, list] of now)
      void studioAi.processCrops("ocr", list, next, { first: true });
  }
  /** 머리 이름표 «[3~4]» — 머리의 첫 영역이 범위를 안다. */
  const englishHeadLabel = (key: string) => {
    const head = studioEnglishRegionAt(englishWork.pages, key);
    return studioEnglishGroupLabel(head?.from ?? null, head?.to ?? null);
  };
  /** 같이 쓰는 머리를 고쳤다 — 머리 칸 한 벌을 바꾸고, 그 머리를 쓰는 문항의 검수 완료를 푼다. */
  function saveEnglishHead(
    key: string,
    fields: Parameters<typeof studioEnglishSaveHead>[2],
    parts: Parameters<typeof studioEnglishSaveHead>[3],
  ) {
    setEnglishWork((work) =>
      studioEnglishSaveHead(work, key, fields, parts, true),
    );
    setCrops((previous) => studioEnglishHeadEdited(previous, key));
  }

  const reconcileGrades = useEffectEvent(() => {
    const decisions = new Map(
      sources.flatMap((source) => {
        const jobs = activePageJobs.filter((job) => job.sourceId === source.id);
        if (
          source.gradeManual ||
          !jobs.length ||
          jobs.some((job) =>
            ["queued", "rendering", "running"].includes(job.state),
          )
        )
          return [];
        return [[source.id, resolveStudioGrade(source, jobs)] as const];
      }),
    );
    if (!decisions.size) return;
    setSources((previous) =>
      previous.map((source) => {
        const result = decisions.get(source.id);
        return result && source.grade !== result.grade
          ? {
              ...source,
              grade: result.grade,
              level: studioGradeLevel(result.grade),
            }
          : source;
      }),
    );
    setCrops((previous) =>
      previous.map((crop) => {
        const result = decisions.get(crop.sourceId);
        const nextGrade = result?.grade ?? "미지정";
        return livePageKeys.has(studioPageKey(crop)) &&
          result &&
          crop.grade !== nextGrade
          ? {
              ...crop,
              grade: nextGrade,
              level: studioGradeLevel(result.grade),
              reviewed: false,
              revision: (crop.revision ?? 0) + 1,
            }
          : crop;
      }),
    );
    const selected = decisions.get(sourceId);
    if (selected) {
      setGrade(selected.grade ?? "미지정");
      setLevel(studioGradeLevel(selected.grade));
    }
  });
  useEffect(() => {
    // Reconcile the completed external AI queue into the file and its existing crops.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reconcileGrades();
  }, [studioAi.pageJobs]);

  useEffect(() => {
    const dialog = restartDialog.current;
    if (!dialog) return;
    if (restartOpen && active) {
      if (!dialog.open) dialog.showModal();
      cancelRestartButton.current?.focus();
    } else if (dialog.open) dialog.close();
  }, [restartOpen, active]);

  useEffect(() => {
    const viewport = pageViewport.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) =>
      setViewportSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [editing, step, pageReady]);

  /*
   * Ctrl(맥 ⌘) + 휠 확대 — 원장님 2026-12-08 «컨트롤+스크롤 (맥윈도우 관계없이)».
   * React 의 `onWheel` 은 수동(passive) 리스너라 `preventDefault` 가 안 먹어 브라우저가 화면 전체를 같이
   * 확대한다 — 네이티브 리스너를 `passive: false` 로 직접 단다. Ctrl · ⌘ 이 없는 휠은 건드리지 않아
   * 지금처럼 스크롤한다. 트랙패드 오므리기는 브라우저가 Ctrl 이 눌린 휠로 보내므로 같이 된다.
   */
  const zoomByWheel = useEffectEvent((event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const base = clampStudioZoom(
      zoomExact.current !== null &&
        Math.round(zoomExact.current) === effectiveZoom
        ? zoomExact.current
        : effectiveZoom,
    );
    const next = clampStudioZoom(base * studioWheelFactor(event));
    zoomExact.current = next;
    changeZoom(Math.round(next), { x: event.clientX, y: event.clientY });
  });
  useEffect(() => {
    const viewport = pageViewport.current;
    if (!viewport) return;
    const onWheel = (event: WheelEvent) => zoomByWheel(event);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [editing, step, pageReady]);

  useEffect(() => {
    if (!focusMode) return;
    const background: { element: HTMLElement; inert: boolean }[] = [];
    let branch = studio.current;
    while (branch?.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (
          sibling instanceof HTMLElement &&
          !(sibling instanceof HTMLDialogElement) &&
          sibling !== branch
        ) {
          background.push({ element: sibling, inert: sibling.inert });
          sibling.inert = true;
        }
      }
      branch = branch.parentElement;
      if (branch === document.body) break;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const trigger = focusButton.current;
    trigger?.focus({ preventScroll: true });
    const close = (event: WindowEventMap["keydown"]) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector("dialog[open]")
      )
        setFocusMode(false);
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
      document.body.style.overflow = overflow;
      for (const { element, inert } of background) element.inert = inert;
      if (trigger?.isConnected && !trigger.closest("[hidden]"))
        trigger.focus({ preventScroll: true });
    };
  }, [focusMode]);

  // 작업 칸이 화면 높이에서 빼야 하는 것은 그 밖의 줄 전부다 — 머리 띠(꺾이면 두 줄) · 안내 줄 ·
  // 오류 줄 · 바닥 줄. 머리 띠만 재고 나머지를 상수로 빼던 때는 없어진 위 띠까지 빼서 아래가 비었다
  // (원장님 2026-11-11 «하단 여백이 너무 쓸데없이 많은데 페이지 확장시켜»). 확대 중에는 스튜디오가
  // 화면을 덮는 고정 칸이라 «전체 − 작업 칸»이 줄 높이가 아니다 — 재지 않고 확대 전 값을 둔다.
  // 확대 효과(위)가 `studio` 둘레를 바꾸므로 이 효과는 그 뒤에 둔다(react-hooks/immutability).
  useEffect(() => {
    const root = studio.current;
    const area = workspace.current;
    if (!root || !area) return;
    const observer = new ResizeObserver(() => {
      if (root.getAttribute("role") === "dialog") return;
      setChromeHeight(root.offsetHeight - area.offsetHeight);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    mounted.current = true;
    const resources = session.current;
    return () => {
      mounted.current = false;
      releaseSession(resources);
      // Strict Mode replays mount effects; allow the cancelled initial request to retry.
      handledImport.current = null;
    };
  }, []);

  useEffect(() => {
    if (!currentSource || isPageOrder) return;
    const resources = session.current;
    const generation = resources.generation;
    let cancelled = false;
    let task: RenderTask | undefined;
    const stale = () => cancelled || generation !== resources.generation;
    async function renderPage() {
      const canvas = document.createElement("canvas");
      try {
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("이 브라우저에서 지면을 표시할 수 없습니다.");
        if (currentSource!.pdf) {
          const page = await currentSource!.pdf.getPage(pageNumber);
          if (stale()) return;
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({
            scale: Math.min(2.5, 2200 / Math.max(base.width, base.height)),
          });
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          task = page.render({ canvas, canvasContext: ctx, viewport });
          resources.renderTask = task;
          await task.promise;
        } else if (currentSource!.image) {
          const image = currentSource!.image;
          canvas.width =
            image instanceof HTMLImageElement
              ? image.naturalWidth
              : image.width;
          canvas.height =
            image instanceof HTMLImageElement
              ? image.naturalHeight
              : image.height;
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0);
        }
        const pageCanvas = studioRotateCanvas(
          canvas,
          currentSource!.pageRotations?.[pageNumber] ?? 0,
        );
        if (!stale())
          setRendered({
            sourceId: currentSource!.id,
            number: pageNumber,
            canvas: pageCanvas,
            url: pageCanvas.toDataURL("image/png"),
          });
      } catch (cause) {
        if (!stale())
          setError(
            cause instanceof Error
              ? cause.message
              : "페이지를 열 수 없습니다. 다른 원본을 선택해 주세요.",
          );
      }
    }
    void renderPage();
    return () => {
      cancelled = true;
      task?.cancel();
      if (resources.renderTask === task) resources.renderTask = null;
    };
  }, [currentSource, pageNumber, isPageOrder]);

  function chooseSource(id: string, requestedPage?: number) {
    const first = livePages.find(
      (item) =>
        item.sourceId === id &&
        (requestedPage === undefined || item.page === requestedPage),
    );
    if (sources.some((source) => source.id === id) && !first) return;
    const page = first?.page ?? requestedPage ?? 1;
    const next =
      (activeCrop?.sourceId === id && activeCrop.page === page
        ? activeCrop
        : undefined) ??
      crops.find((crop) => crop.sourceId === id && crop.page === page);
    setSourceId(id);
    const source = sources.find((item) => item.id === id);
    setGrade(source?.grade ?? "미지정");
    setLevel(source?.level ?? "secondary");
    setPageNumber(page);
    setSelection(null);
    drag.current = null;
    setActiveCropId(next?.id ?? "");
    setSelectedBoxId(next?.id ?? "");
    setError("");
    setStep((previous) => (previous === "review" ? "review" : "crop"));
  }

  function rotateCurrentPage() {
    if (
      currentPageIndex < 0 ||
      !currentSource ||
      !pageReady ||
      busy ||
      studioAi.running
    )
      return;
    if (
      pageCrops.length &&
      !window.confirm(
        "현재 페이지의 문제 영역과 인식 내용을 지우고 90도 회전할까요? 시험지에 이미 담은 문제는 유지됩니다.",
      )
    )
      return;
    if (!studioAi.forgetPage(sourceId, pageNumber)) return;
    setCrops((previous) =>
      previous.filter(
        (crop) => crop.sourceId !== sourceId || crop.page !== pageNumber,
      ),
    );
    if (english) {
      const key = studioPageKey({ sourceId, page: pageNumber });
      setEnglishWork((work) => {
        const pages = { ...work.pages };
        delete pages[key];
        return {
          ...work,
          pages,
          removed: studioEnglishForgetRemoved(work.removed, key),
        };
      });
    }
    setSources((previous) =>
      previous.map((source) =>
        source.id === sourceId
          ? {
              ...source,
              pageRotations: {
                ...source.pageRotations,
                [pageNumber]:
                  ((source.pageRotations?.[pageNumber] ?? 0) + 90) % 360,
              },
            }
          : source,
      ),
    );
    setInspectedPages((previous) => {
      const next = { ...previous };
      delete next[`${sourceId}:${pageNumber}`];
      return next;
    });
    setActiveCropId("");
    setSelectedBoxId("");
    setSelection(null);
    setStep("crop");
    setNotice(`${pageNumber}쪽을 시계 방향으로 90도 회전했습니다.`);
  }

  function orderedLabel(key: string) {
    const page = pageOrder.find((item) => studioPageKey(item) === key);
    return page
      ? `${sources.find((source) => source.id === page.sourceId)?.name} 원본 ${page.page}쪽`
      : "쪽";
  }
  // Settle an excluded selection before any crop controls commit to the screen.
  if (
    sources.length &&
    currentPageIndex < 0 &&
    (sourceId || livePages.length)
  ) {
    const index = pageOrder.findIndex(
      (page) => page.sourceId === sourceId && page.page === pageNumber,
    );
    const next =
      pageOrder.slice(index + 1).find((page) => !page.out) ?? livePages[0];
    const crop =
      next && crops.find((item) => studioPageKey(item) === studioPageKey(next));
    setSourceId(next?.sourceId ?? "");
    setPageNumber(next?.page ?? 1);
    const source = sources.find((item) => item.id === next?.sourceId);
    setGrade(source?.grade ?? "미지정");
    setLevel(source?.level ?? "secondary");
    setActiveCropId(crop?.id ?? "");
    setSelectedBoxId(crop?.id ?? "");
    setSelection(null);
  }
  function changeOrder(next: typeof pageOrder, message: string) {
    if (
      studioAi.running ||
      busy ||
      JSON.stringify(next) === JSON.stringify(pageOrder)
    )
      return;
    const previousOut = new Map(
      pageOrder.map((page) => [studioPageKey(page), page.out]),
    );
    for (const page of next) {
      const key = studioPageKey(page);
      if (previousOut.get(key) !== page.out) manualOutPages.current.add(key);
    }
    setOrderHistory((history) =>
      commitPageOrder({ ...history, present: pageOrder }, next),
    );
    setOrderToast(message);
  }
  function undoOrder() {
    setOrderHistory((history) => undoPageOrder(history));
    setOrderToast("");
  }
  function stopPendingPageAnalysis() {
    // Starting takes ownership of all remaining pages. Reopening order may retry
    // thumbnails, but must never resume automatic exclusions for these sources.
    for (const source of sources) autoAnalyzeSources.current.delete(source.id);
    previewController.current?.abort();
  }
  function startOrderedPages() {
    if (busy || studioAi.running || !livePages.length) return;
    stopPendingPageAnalysis();
    const first = livePages[0];
    chooseSource(first.sourceId, first.page);
    setStep("crop");
    setOrderToast("");
    // 원장님 2026-12-04 «'이 순서로 시작' 하면 자동으로 전체 인식 진행» — 쪽이 그려지고
    // AI 연결이 확인되면 아래 효과가 «전체 페이지 자동 인식»과 같은 길로 한 번 넣는다.
    autoRecognizeOnStart.current = true;
  }
  useEffect(() => {
    if (!orderToast) return;
    const timer = window.setTimeout(() => setOrderToast(""), 6000);
    return () => window.clearTimeout(timer);
  }, [orderToast, orderHistory.present]);

  const acceptPagePreview = useCallback(
    (source: StudioSource, page: number, preview: StudioPagePreview) => {
      const key = studioPageKey({ sourceId: source.id, page });
      setPreviews((previous) => ({
        ...previous,
        [key]: {
          ...preview,
          url:
            preview.url ||
            (preview.error &&
            previous[key]?.rotation === (source.pageRotations?.[page] ?? 0)
              ? (previous[key]?.url ?? "")
              : ""),
          rotation: source.pageRotations?.[page] ?? 0,
          loading: false,
          checking: false,
        },
      }));
      if (
        preview.error ||
        !preview.url ||
        !autoAnalyzeSources.current.has(source.id) ||
        analyzedPages.current.has(key)
      )
        return;
      analyzedPages.current.add(key);
      if (preview.autoOut)
        setOrderHistory((history) => {
          if (
            manualOutPages.current.has(key) ||
            !autoAnalyzeSources.current.has(source.id)
          )
            return history;
          return {
            ...history,
            present: reconcilePageOrder(history.present, sources).map(
              (entry) =>
                studioPageKey(entry) === key
                  ? { ...entry, out: true, autoOut: preview.autoOut }
                  : entry,
            ),
          };
        });
    },
    [sources],
  );
  const loadPagePreview = useCallback(
    async (source: StudioSource, page: number, signal: AbortSignal) => {
      const pageKey = studioPageKey({ sourceId: source.id, page });
      const rotation = source.pageRotations?.[page] ?? 0;
      const key = `${pageKey}:${rotation}`;
      if (signal.aborted || previewRequests.current.get(key)?.aborted === false)
        return;
      let preview = previewCache.current.get(key);
      if (!preview) {
        previewRequests.current.set(key, signal);
        let thumbnail: StudioPagePreview | undefined;
        setPreviews((previous) => {
          const current = previous[pageKey];
          const url = current?.rotation === rotation ? current.url : "";
          return {
            ...previous,
            [pageKey]: {
              ...current,
              url,
              rotation,
              loading: !url,
              checking: Boolean(url),
            },
          };
        });
        const currentRequest = () =>
          !signal.aborted && previewRequests.current.get(key) === signal;
        try {
          preview = await renderStudioPagePreview(source, page, signal, {
            onPreview: (value) => {
              if (!currentRequest()) return;
              thumbnail = {
                url: value.url,
                inkRatio: value.inkRatio,
                rotation,
              };
              const ready = { ...thumbnail, loading: false, checking: true };
              setPreviews((previous) =>
                currentRequest() ? { ...previous, [pageKey]: ready } : previous,
              );
            },
          });
          if (!currentRequest()) return;
          if (!preview.url && thumbnail?.url)
            preview = { ...preview, url: thumbnail.url };
        } catch (cause) {
          if (!currentRequest()) return;
          preview = {
            ...thumbnail,
            url: thumbnail?.url ?? "",
            error:
              cause instanceof Error
                ? cause.message
                : "쪽 그림을 불러오지 못했습니다.",
          };
        } finally {
          // An old aborted request must not clear a newer request's lock.
          if (previewRequests.current.get(key) === signal)
            previewRequests.current.delete(key);
        }
        if (signal.aborted) return;
        // A rendered thumbnail can still carry a retryable verification error.
        if (preview.url && !preview.error)
          previewCache.current.set(key, preview);
      }
      if (!signal.aborted) acceptPagePreview(source, page, preview);
    },
    [acceptPagePreview],
  );
  useEffect(() => {
    if (!isPageOrder) return;
    const controller = new AbortController();
    previewController.current = controller;
    const retries = { signal: controller.signal, pending: [], running: false };
    previewRetries.current = retries;
    void (async () => {
      for (const source of sources) {
        for (let page = 1; page <= source.pages; page++) {
          await loadPagePreview(source, page, controller.signal);
          if (controller.signal.aborted) return;
        }
      }
    })();
    return () => {
      controller.abort();
      if (previewController.current === controller)
        previewController.current = null;
      if (previewRetries.current === retries) previewRetries.current = null;
    };
  }, [sources, isPageOrder, loadPagePreview]);

  function retryPagePreview(key: string) {
    const controller = previewController.current;
    if (!isPageOrder || !controller || controller.signal.aborted) return;
    const page = pageOrder.find((entry) => studioPageKey(entry) === key);
    const source = sources.find((entry) => entry.id === page?.sourceId);
    if (!source || !page) return;
    const cacheKey = `${key}:${source.pageRotations?.[page.page] ?? 0}`;
    if (previewRequests.current.get(cacheKey)?.aborted === false) return;
    const retries = previewRetries.current;
    if (
      !retries ||
      retries.signal !== controller.signal ||
      retries.pending.some(
        (entry) => entry.source.id === source.id && entry.page === page.page,
      )
    )
      return;
    // Explicit retry also recovers an image that failed to decode in the browser.
    previewCache.current.delete(cacheKey);
    retries.pending.push({ source, page: page.page });
    if (retries.running) {
      setPreviews((previous) => ({
        ...previous,
        [key]: {
          ...previous[key],
          url: previous[key]?.url ?? "",
          loading: !previous[key]?.url,
          checking: Boolean(previous[key]?.url),
        },
      }));
      return;
    }
    retries.running = true;
    void (async () => {
      try {
        while (!retries.signal.aborted && retries.pending.length) {
          const next = retries.pending.shift()!;
          await loadPagePreview(next.source, next.page, retries.signal);
        }
      } finally {
        retries.running = false;
      }
    })();
  }

  async function importFiles(files: File[], restored?: StudioSessionData) {
    const resources = session.current;
    if ((!files.length && !restored) || resources.importing) return;
    const controller = new AbortController();
    const generation = resources.generation;
    resources.importing = controller;
    const stale = () => !mounted.current || generation !== resources.generation;
    setBusy(true);
    const startedAt = Date.now();
    setImportProgress({
      done: 0,
      total: files.length,
      name: files[0]?.name ?? "이전 작업",
      startedAt,
      restoring: Boolean(restored),
    });
    setError("");
    const loaded: StudioSource[] = (restored?.sources ?? [])
      .filter((source) => source.kind === "sample")
      .map((source) => ({ ...source, image: drawSample() }));
    const restoredFiles = restored?.sources.filter(
      (source) => source.kind !== "sample",
    );
    const errors: string[] = [];
    for (const [fileIndex, file] of files.entries()) {
      if (stale()) return;
      setImportProgress({
        done: loaded.length + errors.length,
        total: files.length,
        name: file.name,
        startedAt,
        restoring: Boolean(restored),
      });
      try {
        if (file.size > 40 * 1024 * 1024)
          throw new Error("40 MB 이하 파일을 선택해 주세요.");
        const savedSource = restoredFiles?.[fileIndex];
        const id = savedSource?.id ?? crypto.randomUUID();
        if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
          const pdfjs = await import("pdfjs-dist");
          if (stale()) return;
          const endpoints = getStudioEndpoints();
          pdfjs.GlobalWorkerOptions.workerSrc = `${endpoints.pdfWorker}?v=${pdfjs.version}`;
          const data = await file.arrayBuffer();
          if (stale()) return;
          const loading = pdfjs.getDocument({
            data,
            useSystemFonts: true,
            cMapUrl: `${endpoints.pdfAssets}cmaps/`,
            cMapPacked: true,
            standardFontDataUrl: `${endpoints.pdfAssets}standard_fonts/`,
            // Scanned exam text can be a CCITT/JBIG2 image mask, separate
            // from the visible background. Missing WASM silently drops it.
            wasmUrl: `${endpoints.pdfAssets}wasm/`,
          });
          resources.loadingPdfs.add(loading);
          // Password-protected files fail clearly instead of opening an unseen prompt.
          const pdf = await loading.promise.catch(async (cause: unknown) => {
            if (resources.loadingPdfs.delete(loading))
              await loading.destroy().catch(() => {});
            if (cause instanceof Error && cause.name === "PasswordException")
              throw new Error("암호를 해제한 PDF를 선택해 주세요.");
            throw new Error(
              "PDF를 열 수 없습니다. 파일과 PDF 뷰어 연결을 확인해 주세요.",
            );
          });
          resources.loadingPdfs.delete(loading);
          if (stale()) {
            await pdf.loadingTask.destroy().catch(() => {});
            return;
          }
          resources.documents.add(pdf);
          loaded.push({
            ...savedSource,
            id,
            name: file.name,
            kind: "pdf",
            original: file,
            pages: pdf.numPages,
            pdf,
          });
        } else if (
          /^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type) ||
          /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)
        ) {
          const image = await readImage(file, controller.signal);
          if (stale()) return;
          if (image.naturalWidth * image.naturalHeight > 48_000_000)
            throw new Error(
              "이미지가 너무 큽니다. 4,800만 화소 이하로 줄여 주세요.",
            );
          loaded.push({
            ...savedSource,
            id,
            name: file.name,
            kind: "image",
            original: file,
            pages: 1,
            image,
          });
        } else
          throw new Error(
            "PDF, PNG, JPG, WebP, GIF, BMP 파일을 선택해 주세요.",
          );
      } catch (cause) {
        if (stale()) return;
        errors.push(
          `${file.name}: ${cause instanceof Error ? cause.message : "파일을 열 수 없습니다."}`,
        );
      }
    }
    if (!stale()) {
      if (restored && errors.length) {
        releaseSession(resources);
        resources.importing = null;
        setBusy(false);
        setImportProgress(null);
        throw new Error(
          `이전 원본을 복원하지 못했습니다. 저장된 작업은 유지됩니다. ${errors.join(" ")}`,
        );
      }
      const ordered = restored
        ? restored.sources.map((source) =>
            loaded.find((item) => item.id === source.id)!,
          )
        : loaded;
      if (loaded.length) {
        setSources((previous) =>
          restored ? ordered : [...previous, ...ordered],
        );
        if (!restored) {
          loaded.forEach((source) => autoAnalyzeSources.current.add(source.id));
          setOrderHistory((history) => ({
            present: reconcilePageOrder(history.present, [
              ...sources,
              ...ordered,
            ]),
            past: history.past.map((past) =>
              reconcilePageOrder(past, [...sources, ...ordered]),
            ),
          }));
          chooseSource(loaded[0].id);
          setStep("order");
        }
        setNotice(
          `원본 ${loaded.length}개를 열었습니다. 쪽 순서를 확인해 주세요.`,
        );
      }
      if (restored) {
        const restoredOrder = reconcilePageOrder(restored.pageOrder, ordered);
        setOrderHistory(createPageOrderHistory(restoredOrder));
        setCrops(restored.crops);
        const restoredPage =
          activePageOrder(restoredOrder).find(
            (page) =>
              page.sourceId === restored.sourceId &&
              page.page === restored.pageNumber,
          ) ?? activePageOrder(restoredOrder)[0];
        setSourceId(restoredPage?.sourceId ?? restored.sourceId);
        setPageNumber(restoredPage?.page ?? restored.pageNumber);
        setActiveCropId(restored.activeCropId);
        setSelectedBoxId(restored.activeCropId);
        setInspectedPages(restored.inspectedPages);
        setGrade(restored.grade);
        setLevel(restored.level);
        setStep(
          !activePageOrder(restoredOrder).length && restored.step !== "upload"
            ? "order"
            : restored.step,
        );
        studioAi.restorePageJobs(restored.completedPages ?? []);
        if (english)
          setEnglishWork(
            studioEnglishWithIds(restored.english ?? EMPTY_STUDIO_ENGLISH_WORK),
          );
        setNotice("이전 문제 추출 작업을 복원했습니다.");
      }
      setError(errors.join("\n"));
      setBusy(false);
      setImportProgress(null);
      resources.importing = null;
    }
  }

  const restoreSaved = useEffectEvent(
    async (data: StudioSessionData, originals: Map<string, Blob>) => {
      const files = data.sources
        .filter((source) => source.kind !== "sample")
        .map(
          (source) =>
            new File([originals.get(source.id)!], source.name, {
              type: originals.get(source.id)!.type,
            }),
        );
      await importFiles(files, data);
    },
  );
  /** 기출분석 시험지에서 연 자료가 아직 없다 — 시험지 원본을 가져와 새 작업으로 연다(`newDocumentFiles`). */
  const startNewDocument = useEffectEvent(async (current: () => boolean) => {
    if (!newDocumentFiles) return;
    const files = await newDocumentFiles();
    if (current() && files.length) await importFiles(files);
  });
  useEffect(() => {
    let cancelled = false;
    const epoch = storageEpoch.current;
    if (!cloudScope && typeof indexedDB === "undefined") return;
    void (async () => {
      try {
        const saved = await sessionStore.load();
        if (cancelled || epoch !== storageEpoch.current) return;
        if (saved?.data.sources.length)
          await restoreSaved(saved.data, saved.originals);
        else
          await startNewDocument(
            () => !cancelled && epoch === storageEpoch.current,
          );
        if (cancelled || epoch !== storageEpoch.current) return;
        storageReady.current = true;
        setSessionSave("저장됨");
        reportDocument();
      } catch (cause) {
        if (!cancelled && epoch === storageEpoch.current) {
          setSessionSave("복원 실패");
          setError(
            cause instanceof Error
              ? cause.message
              : "저장된 자료를 불러오지 못했습니다.",
          );
        }
      } finally {
        if (!cancelled && epoch === storageEpoch.current) setRestoring(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionStore, cloudScope, loadAttempt]);

  const sessionData = useMemo<StudioSessionData>(
    () => ({
      sources: sources.map(
        ({
          id,
          name,
          kind,
          pages,
          grade,
          level,
          gradeManual,
          pageRotations,
        }) => ({
          id,
          name,
          kind,
          pages,
          grade,
          level,
          gradeManual,
          pageRotations,
        }),
      ),
      crops: storedCrops,
      pageOrder,
      sourceId,
      pageNumber,
      activeCropId,
      inspectedPages,
      step,
      grade,
      level,
      completedPages: studioAi.pageJobs.filter(
        (job) => job.state === "complete" || job.state === "empty",
      ),
      ...(english ? { english: englishWork } : {}),
    }),
    [
      english,
      englishWork,
      sources,
      storedCrops,
      pageOrder,
      sourceId,
      pageNumber,
      activeCropId,
      inspectedPages,
      step,
      grade,
      level,
      studioAi.pageJobs,
    ],
  );
  const sessionStatus =
    sessionSave === "저장됨" &&
    sources.length &&
    savedSessionData !== sessionData
      ? "저장 중"
      : sessionSave;

  useEffect(() => {
    if (!storageReady.current || restoring || importingBusy) return;
    const epoch = storageEpoch.current;
    let disposed = false;
    let started = false;
    const originals = new Map(
      sources
        .filter((source) => source.original)
        .map((source) => [source.id, source.original!]),
    );
    const save = () => {
      if (started || epoch !== storageEpoch.current) return;
      started = true;
      void sessionStore
        .save(sessionData, originals)
        .then(() => {
          if (!disposed && epoch === storageEpoch.current) {
            setSavedSessionData(sessionData);
            setSessionSave("저장됨");
            reportDocument();
          }
        })
        .catch((cause: unknown) => {
          if (!disposed && epoch === storageEpoch.current) {
            setSessionSave("저장 실패");
            setError(
              cause instanceof Error
                ? cause.message
                : "자료 저장 공간을 확인해 주세요.",
            );
          }
        });
    };
    latestSave.current = save;
    const timer = window.setTimeout(save, 400);
    window.addEventListener("pagehide", save);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", save);
    };
  }, [
    sources,
    sessionData,
    restoring,
    importingBusy,
    sessionStore,
    storageVersion,
  ]);

  useEffect(() => {
    sessionStore.retain();
    return () => {
      latestSave.current?.();
      sessionStore.release();
    };
  }, [sessionStore]);

  useEffect(() => {
    if (sessionStatus !== "저장 중" && sessionStatus !== "저장 실패") return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sessionStatus]);

  const { requestSave: saveLibrary, dialog: saveDialog } =
    useLibrarySaveConfirmation(
      branchId,
      english ? "englishExtraction" : "extraction",
      async (sharing) => {
        if (!storageReady.current || restoring || importingBusy) return false;
        setSessionSave("저장 중");
        try {
          await sessionStore.save(
            sessionData,
            new Map(
              sources
                .filter((source) => source.original)
                .map((source) => [source.id, source.original!]),
            ),
            sharing,
          );
          onDocumentChange?.(sessionStore.documentId);
          setSessionSave("저장됨");
          return true;
        } catch (cause) {
          setSessionSave("저장 실패");
          setError(
            cause instanceof Error
              ? cause.message
              : "자료를 저장하지 못했습니다.",
          );
          throw cause;
        }
      },
      sessionStore.sharedBranchId === branchId
        ? sessionStore.visibility
        : "private",
    );

  async function startOver() {
    if (cloudScope) {
      storageEpoch.current += 1;
      storageReady.current = false;
      setRestoring(true);
      setSessionSave("저장 중");
      try {
        await sessionStore.save(
          sessionData,
          new Map(
            sources
              .filter((source) => source.original)
              .map((source) => [source.id, source.original!]),
          ),
        );
        await sessionStore.clear();
        onDocumentChange?.(sessionStore.documentId);
      } catch (cause) {
        storageReady.current = true;
        setRestoring(false);
        setSessionSave("저장 실패");
        setError(
          cause instanceof Error
            ? cause.message
            : "자료를 저장하지 못했습니다. 다시 시도해 주세요.",
        );
        return;
      }
    }
    storageEpoch.current += 1;
    const epoch = storageEpoch.current;
    storageReady.current = false;
    setRestoring(false);
    setSessionSave("저장 중");
    void (cloudScope ? Promise.resolve() : sessionStore.clear())
      .then(() => {
        if (epoch === storageEpoch.current) {
          storageReady.current = true;
          setStorageVersion((version) => version + 1);
          setSessionSave("저장됨");
        }
      })
      .catch((cause: unknown) => {
        if (epoch === storageEpoch.current) {
          setSessionSave("저장 실패");
          setError(
            cause instanceof Error
              ? cause.message
              : "이전 자료 삭제를 완료하지 못했습니다.",
          );
        }
      });
    studioAi.cancel(true);
    releaseSession(session.current);
    // A queued external import belongs to the workspace being discarded, too.
    if (importRequest) handledImport.current = importRequest.id;
    const pointerId = drag.current?.pointerId;
    drag.current = null;
    if (
      pointerId !== undefined &&
      surface.current?.hasPointerCapture(pointerId)
    )
      surface.current.releasePointerCapture(pointerId);
    if (fileInput.current) fileInput.current.value = "";
    setSources([]);
    setOrderHistory(createPageOrderHistory([]));
    setPreviews({});
    previewCache.current.clear();
    previewController.current?.abort();
    previewRequests.current.clear();
    previewRetries.current = null;
    autoAnalyzeSources.current.clear();
    analyzedPages.current.clear();
    manualOutPages.current.clear();
    setOrderToast("");
    setImportProgress(null);
    setSourceId("");
    setPageNumber(1);
    setRendered(null);
    setSelection(null);
    setCrops([]);
    setEnglishWork(EMPTY_STUDIO_ENGLISH_WORK);
    englishReadsArmed.current = false;
    englishReadsTried.current.clear();
    englishReadsWaiting.current.clear();
    englishHeadsRead.current.clear();
    setActiveCropId("");
    setSelectedBoxId("");
    setCropTool("add-problem");
    setInspectedPages({});
    setStep("upload");
    setLevel("secondary");
    setGrade("미지정");
    setZoom(100);
    setBusy(false);
    setDragOver(false);
    setError("");
    setNotice("");
    setInspectorOpen(true);
    setCoordinatesOpen(false);
    setFocusMode(false);
    setViewportSize({ width: 0, height: 0 });
    setRestartOpen(false);
    setFigureEditor(null);
  }

  function requestStartOver() {
    if (
      sources.length ||
      crops.length ||
      selection ||
      session.current.importing
    )
      setRestartOpen(true);
    else startOver();
  }

  const importRequested = useEffectEvent((files: File[]) => {
    void importFiles(files);
  });
  useEffect(() => {
    if (!importRequest || handledImport.current === importRequest.id || busy)
      return;
    handledImport.current = importRequest.id;
    importRequested(importRequest.files);
  }, [importRequest, busy]);

  const reopenRequested = useEffectEvent(async (snapshots: StudioCrop[]) => {
    const generation = session.current.generation;
    setBusy(true);
    setError("");
    try {
      const restoredCrops: StudioCrop[] = [];
      const restoredSources: StudioSource[] = [];
      for (const snapshot of snapshots) {
        const existing = storedCrops.find((crop) => crop.id === snapshot.id);
        if (existing) {
          restoredCrops.push(existing);
          continue;
        }
        if (sources.some((source) => source.id === snapshot.sourceId)) {
          restoredCrops.push(structuredClone(snapshot));
          continue;
        }
        // A portable worksheet contains the original problem crop, not the full PDF.
        const canvas = await studioImageCanvas(snapshot.image);
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (value) =>
              value
                ? resolve(value)
                : reject(new Error("저장된 원본 이미지를 읽지 못했습니다.")),
            "image/png",
          ),
        );
        if (!mounted.current || generation !== session.current.generation)
          return;
        const id = crypto.randomUUID();
        const name = `${snapshot.sourceLabel} · ${snapshot.page}쪽 문제`;
        const rect = snapshot.rect;
        const restored: StudioCrop = {
          ...structuredClone(snapshot),
          sourceId: id,
          sourceLabel: name,
          page: 1,
          rect: { x: 0, y: 0, width: 1, height: 1 },
          sourceSize: { width: canvas.width, height: canvas.height },
          sourceWidthMm: snapshot.sourceWidthMm
            ? snapshot.sourceWidthMm * rect.width
            : undefined,
          figures: snapshot.figures?.map((figure) => ({
            ...figure,
            rect: {
              x: clamp((figure.rect.x - rect.x) / rect.width),
              y: clamp((figure.rect.y - rect.y) / rect.height),
              width: clamp(figure.rect.width / rect.width),
              height: clamp(figure.rect.height / rect.height),
            },
          })),
        };
        restoredSources.push({
          id,
          name,
          kind: "image",
          pages: 1,
          grade: snapshot.grade,
          level: snapshot.level,
          gradeManual: true,
          image: canvas,
          original: new File([blob], `${name}.png`, { type: "image/png" }),
        });
        restoredCrops.push(restored);
      }
      if (!mounted.current || generation !== session.current.generation) return;
      setSources((previous) => [...previous, ...restoredSources]);
      setCrops((previous) => [
        ...previous,
        ...restoredCrops.filter(
          (crop) => !previous.some((item) => item.id === crop.id),
        ),
      ]);
      const first = restoredCrops[0];
      if (first) {
        setSourceId(first.sourceId);
        setPageNumber(first.page);
        setActiveCropId(first.id);
        setSelectedBoxId(first.id);
        setGrade(first.grade);
        setLevel(first.level);
        setStep("review");
        setInspectorOpen(true);
        setNotice("저장한 문제의 원본과 검수 내용을 열었습니다.");
      }
    } catch (cause) {
      if (mounted.current && generation === session.current.generation)
        setError(
          cause instanceof Error
            ? cause.message
            : "저장한 문제를 열지 못했습니다.",
        );
    } finally {
      if (mounted.current && generation === session.current.generation)
        setBusy(false);
    }
  });
  /**
   * 영어 ④ «원본 편집»(2026-12-08) — 지금 작업에 있는 문항이면 그 쪽 · ③ 카드를 고른다(수학의 «있는 크롭» 길과 같다).
   * 없는 문항은 되살리지 않는다: 영어 문항은 쪽 영역에서 묶여 나와(`deriveEnglish`) 담은 크롭 한 장으로 새 그림 원본을
   * 만들면(수학의 길) 묶기 밖의 손으로 그린 문항이 작업에 하나 는다. ④ 는 그런 줄의 단추를 꺼 두고(`onCropIdsChange`),
   * 여기서는 그래도 온 요청을 까닭과 함께 거른다.
   */
  const reopenEnglish = useEffectEvent((snapshots: StudioCrop[]) => {
    const first = snapshots
      .map((snapshot) => crops.find((crop) => crop.id === snapshot.id))
      .find((crop) => crop !== undefined);
    if (!first) {
      setError(STUDIO_ENGLISH_NOT_IN_WORK_REASON);
      return;
    }
    setError("");
    setSourceId(first.sourceId);
    setPageNumber(first.page);
    setActiveCropId(first.id);
    setSelectedBoxId(first.id);
    setGrade(first.grade);
    setLevel(first.level);
    // ③ 에 들어서는 다른 길(단계 띠 · 마지막 쪽 확인)과 같이 읽기를 켠다
    armEnglishReads();
    setStep("review");
    setInspectorOpen(true);
    setNotice("저장한 문제의 원본과 검수 내용을 열었습니다.");
  });
  useEffect(() => {
    if (!restoreRequest || handledRestore.current === restoreRequest.id || busy)
      return;
    handledRestore.current = restoreRequest.id;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 셸의 한 번짜리 요청(번호로 한 번만)을 받아 그 문항을 고른다
    if (english) reopenEnglish(restoreRequest.crops);
    else void reopenRequested(restoreRequest.crops);
  }, [restoreRequest, busy, english]);

  function loadSample() {
    if (busy) return;
    const existing = sources.find((item) => item.kind === "sample");
    if (existing) {
      chooseSource(existing.id);
      return;
    }
    try {
      const sample: StudioSource = {
        id: crypto.randomUUID(),
        name: english ? "오늘 영어 · 연습용 예제" : "오늘 수학 · 연습용 예제",
        kind: "sample",
        pages: 1,
        image: drawSample(),
      };
      setSources((previous) => [...previous, sample]);
      chooseSource(sample.id);
      setNotice(
        "브라우저에서 그린 예제입니다. 원하는 문제를 드래그해 잘라 보세요.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "예제를 열 수 없습니다.",
      );
    }
  }

  /**
   * 확대를 바꾼다 — 바꾸기 전에 «기준 점»(포인터 아래, 없으면 보던 칸의 가운데)이 쪽 그림의 어느 비율 자리인지
   * 재 두고, 새 크기가 그려진 뒤 그 점이 같은 화면 자리에 오도록 스크롤을 보정한다. 보정은 새 레이아웃을
   * 읽어야 해서 `flushSync` 로 그 자리에서 그린다(휠 이벤트마다 부르므로 늘 한 번에 한 칸씩 맞는다).
   */
  function changeZoom(next: number, anchor?: { x: number; y: number }) {
    const scroller = pageViewport.current;
    const page = pageSizer.current;
    if (!scroller || !page) {
      setZoom(next);
      setZoomDraft(null);
      return;
    }
    const view = scroller.getBoundingClientRect();
    const point = anchor ?? {
      x: view.left + view.width / 2,
      y: view.top + view.height / 2,
    };
    const before = page.getBoundingClientRect();
    const fx = before.width > 0 ? (point.x - before.left) / before.width : 0.5;
    const fy = before.height > 0 ? (point.y - before.top) / before.height : 0.5;
    flushSync(() => {
      setZoom(next);
      setZoomDraft(null);
    });
    const after = pageSizer.current?.getBoundingClientRect();
    if (!after || after.width <= 0 || after.height <= 0) return;
    scroller.scrollLeft += after.left + fx * after.width - point.x;
    scroller.scrollTop += after.top + fy * after.height - point.y;
  }

  /** 숫자 칸의 글을 적용한다 — 25~400 의 수만 받고, 아니면 칸을 직전 비율로 되돌린다. */
  function commitZoomDraft() {
    if (zoomDraft === null) return;
    const value = parseStudioZoom(zoomDraft);
    if (value === null) setZoomDraft(null);
    else changeZoom(value);
  }

  function pointAt(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const parent = cropTool === "add-figure" ? figureBounds()?.rect : undefined;
    return {
      x: clamp(
        (event.clientX - bounds.left) / bounds.width,
        parent?.x ?? 0,
        parent ? parent.x + parent.width : 1,
      ),
      y: clamp(
        (event.clientY - bounds.top) / bounds.height,
        parent?.y ?? 0,
        parent ? parent.y + parent.height : 1,
      ),
    };
  }

  function beginCrop(event: PointerEvent<HTMLDivElement>) {
    if (
      recognizingPage ||
      (cropTool !== "add-problem" && cropTool !== "add-figure") ||
      !pageReady ||
      event.button !== 0 ||
      !event.isPrimary
    )
      return;
    if (english && cropTool === "add-figure") {
      // 누른 자리의 본문 조각 — 없으면 이 쪽의 첫 본문 조각(수학이 문제 영역 밖을 누르면 가장자리에 붙이는 것과 같다)
      const area = event.currentTarget.getBoundingClientRect();
      const part =
        activeCrop &&
        (studioEnglishPartAt(activeCrop, sourceId, pageNumber, {
          x: (event.clientX - area.left) / area.width,
          y: (event.clientY - area.top) / area.height,
        }) ??
          studioEnglishPartAt(activeCrop, sourceId, pageNumber));
      if (!part) return;
      figurePartKey.current = part.key;
    }
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointAt(event);
    drag.current = { ...point, pointerId: event.pointerId };
    setSelection({ ...point, width: 0, height: 0 });
    setStep("crop");
  }

  function moveCrop(event: PointerEvent<HTMLDivElement>) {
    if (
      recognizingPage ||
      (cropTool !== "add-problem" && cropTool !== "add-figure") ||
      !drag.current ||
      drag.current.pointerId !== event.pointerId
    )
      return;
    setSelection(studioRectBetween(drag.current, pointAt(event)));
  }

  function endCrop(event: PointerEvent<HTMLDivElement>) {
    if (
      recognizingPage ||
      !drag.current ||
      drag.current.pointerId !== event.pointerId
    )
      return;
    const next = studioRectBetween(drag.current, pointAt(event));
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (
      next.width < 0.005 &&
      next.height < 0.005 &&
      cropTool === "add-problem"
    ) {
      const hit = (rect: StudioRect) =>
        next.x >= rect.x &&
        next.x <= rect.x + rect.width &&
        next.y >= rect.y &&
        next.y <= rect.y + rect.height;
      if (english) {
        // 누른 상자를 이 쪽에서 고른다 — 쪽을 넘는 문항의 뒤 조각이어도 첫 조각 쪽으로 넘기지 않는다
        const box = englishBoxes.find((item) => hit(item.part.rect));
        if (box) {
          selectEnglishBox(box.id);
          return;
        }
      } else {
        const crop = pageCrops.find((crop) => hit(crop.rect));
        if (crop) {
          selectBox(crop.id);
          setCropTool("select");
          return;
        }
      }
    }
    saveCrop(next);
  }

  function cancelSelection() {
    const pointerId = drag.current?.pointerId;
    drag.current = null;
    setSelection(null);
    if (
      pointerId !== undefined &&
      surface.current?.hasPointerCapture(pointerId)
    )
      surface.current.releasePointerCapture(pointerId);
  }

  function saveCrop(rect: StudioRect | null = selection) {
    const pixels =
      rect && rendered
        ? studioPixelRect(rect, rendered.canvas.width, rendered.canvas.height)
        : null;
    if (
      recognizingPage ||
      !rect ||
      !rendered ||
      !currentSource ||
      !pixels ||
      pixels.width < 8 ||
      pixels.height < 8
    )
      return;
    try {
      if (cropTool === "add-figure" && english) {
        // 영어판 — 도형은 본문 조각 하나 위에 선다(조각 열쇠를 단다 · 쪽을 다시 인식해도 손으로 그린 도형은 지킨다)
        const bounds = figureBounds();
        const bounded = bounds?.part && intersectRect(rect, bounds.rect);
        if (!activeCrop || !bounds?.part || !bounded) return;
        const figure: StudioFigure = {
          id: crypto.randomUUID(),
          part: bounds.part,
          rect: bounded,
          image: studioCropImage(rendered.canvas, bounded),
        };
        updateCrop({ figures: [...(activeCrop.figures ?? []), figure] });
        setSelectedBoxId(figure.id);
        setSelection(null);
        return;
      }
      if (cropTool === "add-figure") {
        if (
          !activeCrop ||
          activeCrop.sourceId !== sourceId ||
          activeCrop.page !== pageNumber
        )
          return;
        const figure = {
          id: crypto.randomUUID(),
          rect: { ...rect },
          image: studioCropImage(rendered.canvas, rect),
        };
        updateCrop({ figures: [...(activeCrop.figures ?? []), figure] });
        setSelectedBoxId(figure.id);
        setSelection(null);
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = pixels.width;
      canvas.height = pixels.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("문제 이미지를 만들 수 없습니다.");
      ctx.drawImage(
        rendered.canvas,
        pixels.x,
        pixels.y,
        pixels.width,
        pixels.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      const id = crypto.randomUUID();
      const crop: StudioCrop = {
        id,
        sourceId,
        sourceLabel: currentSource.name,
        page: pageNumber,
        rect: { ...rect },
        image: canvas.toDataURL("image/png"),
        content: "",
        answer: "",
        solution: "",
        level,
        grade,
        mode: "image",
        sourceSize: {
          width: rendered.canvas.width,
          height: rendered.canvas.height,
        },
        // 영어판 — 손으로 그린 영역은 이름 없는 한 조각 문항이다(묶기가 만들지 않으니 다시 묶어도 남는다).
        ...(english
          ? {
              english: {
                label: "",
                groupKeys: [],
                parts: [
                  {
                    key: id,
                    sourceId,
                    page: pageNumber,
                    rect: { ...rect },
                    role: "own" as const,
                  },
                ],
              },
            }
          : {}),
      };
      setCrops((previous) => [...previous, crop]);
      setActiveCropId(crop.id);
      setSelectedBoxId(crop.id);
      setSelection(null);
      setError("");
      setNotice("문제를 잘랐습니다. 원본을 보며 내용을 검수해 주세요.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "문제를 자를 수 없습니다.",
      );
    }
  }

  function keyboardCrop(event: KeyboardEvent<HTMLDivElement>) {
    if (recognizingPage) return;
    if (event.key === "Escape") {
      if (selection || drag.current) event.preventDefault();
      cancelSelection();
      return;
    }
    if (cropTool !== "add-problem" && cropTool !== "add-figure") return;
    if (event.key === "Enter") {
      event.preventDefault();
      saveCrop();
      return;
    }
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
    )
      return;
    event.preventDefault();
    const delta = event.shiftKey ? 0.02 : 0.005;
    setSelection((previous) => {
      const bounds = (cropTool === "add-figure" && figureBounds()?.rect) || {
        x: 0,
        y: 0,
        width: 1,
        height: 1,
      };
      const rect =
        previous ??
        (cropTool === "add-figure" && figureBounds()
          ? {
              x: bounds.x + bounds.width * 0.2,
              y: bounds.y + bounds.height * 0.2,
              width: bounds.width * 0.6,
              height: bounds.height * 0.6,
            }
          : { x: 0.08, y: 0.15, width: 0.84, height: 0.2 });
      return {
        ...rect,
        x: clamp(
          rect.x +
            (event.key === "ArrowRight"
              ? delta
              : event.key === "ArrowLeft"
                ? -delta
                : 0),
          bounds.x,
          bounds.x + bounds.width - rect.width,
        ),
        y: clamp(
          rect.y +
            (event.key === "ArrowDown"
              ? delta
              : event.key === "ArrowUp"
                ? -delta
                : 0),
          bounds.y,
          bounds.y + bounds.height - rect.height,
        ),
      };
    });
  }

  function adjustSelection(key: keyof StudioRect, value: number) {
    if (recognizingPage || !Number.isFinite(value)) return;
    setSelection((previous) => {
      if (!previous) return previous;
      const next = { ...previous, [key]: clamp(value / 100) };
      if (key === "x" || key === "y") {
        next.x = clamp(next.x, 0, 1 - next.width);
        next.y = clamp(next.y, 0, 1 - next.height);
      } else {
        next.width = clamp(next.width, 0.001, 1 - next.x);
        next.height = clamp(next.height, 0.001, 1 - next.y);
      }
      const bounds = cropTool === "add-figure" ? figureBounds() : undefined;
      return bounds ? intersectRect(next, bounds.rect) : next;
    });
  }

  /**
   * «도형 추가»의 울타리 — 수학은 고른 문제 영역, 영어는 이 쪽에 있는 고른 문항의 본문 조각(끌기를 시작한 조각 —
   * 없으면 이 쪽의 첫 본문 조각). 영어 문항은 단 · 쪽을 넘어 도형이 어느 조각 위인지(`part`) 알아야 한다.
   */
  function figureBounds(): { rect: StudioRect; part?: string } | undefined {
    if (!activeCrop) return undefined;
    if (!english) return { rect: activeCrop.rect };
    const part =
      activeCrop.english?.parts.find(
        (item) =>
          item.key === figurePartKey.current &&
          item.role === "own" &&
          item.sourceId === sourceId &&
          item.page === pageNumber,
      ) ?? studioEnglishPartAt(activeCrop, sourceId, pageNumber);
    return part ? { rect: part.rect, part: part.key } : undefined;
  }

  function intersectRect(
    rect: StudioRect,
    bounds: StudioRect,
  ): StudioRect | null {
    const x = Math.max(rect.x, bounds.x);
    const y = Math.max(rect.y, bounds.y);
    const right = Math.min(rect.x + rect.width, bounds.x + bounds.width);
    const bottom = Math.min(rect.y + rect.height, bounds.y + bounds.height);
    return right > x && bottom > y
      ? { x, y, width: right - x, height: bottom - y }
      : null;
  }

  function chooseTool(tool: typeof cropTool) {
    if (recognizingPage) return;
    cancelSelection();
    setCropTool(tool);
    setStep("crop");
    figurePartKey.current = null;
    if (tool === "add-figure" && activeCrop) {
      // 영어 문항은 이 쪽에 본문 조각이 있으면 그대로(쪽을 넘는 문항의 뒤 조각에도 도형을 둔다)
      const here = english
        ? Boolean(studioEnglishPartAt(activeCrop, sourceId, pageNumber))
        : activeCrop.sourceId === sourceId && activeCrop.page === pageNumber;
      if (!here) chooseSource(activeCrop.sourceId, activeCrop.page);
      setSelectedBoxId(activeCrop.id);
    }
  }

  function commitBox(id: string, rect: StudioRect) {
    if (!pageReady || !rendered || recognizingPage) return;
    const crop = pageCrops.find(
      (item) =>
        item.id === id || item.figures?.some((figure) => figure.id === id),
    );
    if (!crop) return;
    try {
      const problemRect = crop.id === id ? rect : crop.rect;
      const figures = (crop.figures ?? []).flatMap((figure) => {
        const bounded = intersectRect(
          figure.id === id ? rect : figure.rect,
          problemRect,
        );
        if (!bounded) return [];
        const pixels = studioPixelRect(
          bounded,
          rendered.canvas.width,
          rendered.canvas.height,
        );
        return pixels.width >= 8 && pixels.height >= 8
          ? [
              {
                ...figure,
                rect: bounded,
                ...(JSON.stringify(bounded) === JSON.stringify(figure.rect)
                  ? {}
                  : {
                      image: studioCropImage(rendered.canvas, bounded),
                      originalImage: undefined,
                      svg: undefined,
                      spec: undefined,
                      engine: undefined,
                      figureReview: undefined,
                    }),
              },
            ]
          : [];
      });
      const image = studioCropImage(rendered.canvas, problemRect);
      if (
        !english &&
        crop.id === id &&
        studioRereadAfterCrop(crop, problemRect, {
          ocrBusy: studioAi.isCropBusy(crop.id, "ocr"),
        })
      )
        mathRereadAfterCrop.current.add(crop.id);
      setCrops((previous) =>
        previous.map((item) =>
          item.id === crop.id
            ? {
                ...item,
                rect: problemRect,
                image,
                ...retainStudioFigures(item, figures),
                sourceSize: {
                  width: rendered.canvas.width,
                  height: rendered.canvas.height,
                },
                reviewed: false,
                revision: (item.revision ?? 0) + 1,
              }
            : item,
        ),
      );
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "영역을 수정하지 못했습니다.",
      );
    }
  }

  function selectBox(id: string) {
    const crop = pageCrops.find(
      (item) =>
        item.id === id || item.figures?.some((figure) => figure.id === id),
    );
    if (!crop || recognizingPage) return;
    selectCrop(crop.id);
    setSelectedBoxId(id);
  }

  /**
   * 영어판 상자를 고른다 — 그 문항과 상자만 고르고 쪽은 그대로 둔다(리드 검토 A). 쪽을 넘는 문항의 뒤 조각 · 다른 쪽에서
   * 시작하는 문항의 머리를 눌러 첫 조각의 쪽으로 넘어가면 누른 상자가 사라져 끌 수 없다.
   * 목록 · 앞뒤 단추로 문항을 고를 때만 첫 조각의 쪽으로 간다(`selectCrop`).
   */
  function selectEnglishBox(id: string) {
    const box = englishBoxes.find((item) => item.id === id);
    const crop = box && crops.find((item) => item.id === box.cropId);
    if (!crop || recognizingPage) return;
    cancelSelection();
    setActiveCropId(crop.id);
    setSelectedBoxId(id);
    setCropTool("select");
    setLevel(crop.level);
    setGrade(crop.grade);
  }

  /**
   * 영어판 상자를 옮기거나 키웠다 — 묶기가 만든 조각은 그 영역을 고치고(«고침» — 쪽을 다시 인식해도 지킨다),
   * 그 조각을 쓰는 문항(머리면 그 머리의 문항 전부)은 다시 묶여 그림을 다시 이어 붙인다.
   * 손으로 그린 문항은 수학처럼 그 크롭을 고친다.
   */
  function commitEnglishBox(id: string, rect: StudioRect) {
    const box = englishBoxes.find((item) => item.id === id);
    if (!box || !pageReady || !rendered || recognizingPage) return;
    try {
      const image = studioCropImage(rendered.canvas, rect);
      // 그 조각 위의 도형은 새 상자 안으로 자른다(수학 `commitBox` — 문제 영역을 고치면 도형을 그 안으로)
      const clip = (crop: StudioCrop) =>
        crop.figures?.some((figure) => figure.part === box.part.key)
          ? retainStudioFigures(
              crop,
              studioEnglishClipFigures(
                crop.figures,
                box.part.key,
                rect,
                (bounded) =>
                  studioPixelRect(
                    bounded,
                    rendered.canvas.width,
                    rendered.canvas.height,
                  ),
                (bounded) => studioCropImage(rendered.canvas, bounded),
              ),
            )
          : {};
      if (box.manual)
        setCrops((previous) =>
          previous.map((crop) =>
            crop.id === box.cropId && crop.english
              ? {
                  ...crop,
                  ...clip(crop),
                  rect,
                  image,
                  english: {
                    ...crop.english,
                    parts: crop.english.parts.map((part) => ({
                      ...part,
                      rect,
                    })),
                  },
                  sourceSize: {
                    width: rendered.canvas.width,
                    height: rendered.canvas.height,
                  },
                  reviewed: false,
                  revision: (crop.revision ?? 0) + 1,
                }
              : crop,
          ),
        );
      else {
        setEnglishWork((work) =>
          studioEnglishMoveRegion(work, box.part.key, rect, image),
        );
        if (box.part.role === "own")
          setCrops((previous) =>
            previous.map((crop) =>
              crop.id === box.cropId ? { ...crop, ...clip(crop) } : crop,
            ),
          );
      }
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "영역을 수정하지 못했습니다.",
      );
    }
  }

  /** 영어판 도형 상자를 고른다 — 그 문항과 도형을 고르고 쪽은 그대로 둔다(상자 고르기 `selectEnglishBox` 와 같다). */
  function selectEnglishFigure(id: string) {
    const crop = crops.find(
      (item) =>
        item.english && item.figures?.some((figure) => figure.id === id),
    );
    if (!crop || recognizingPage) return;
    cancelSelection();
    setActiveCropId(crop.id);
    setSelectedBoxId(id);
    setCropTool("select");
    setLevel(crop.level);
    setGrade(crop.grade);
  }

  /**
   * 영어판 도형 상자를 옮기거나 키웠다 — 그 도형이 선 본문 조각 안으로 자르고, 자리가 바뀌면 쪽에서 다시 잘라 SVG 를
   * 지운다(수학 `commitBox` 의 도형과 같다). 옮긴 도형은 손댄 도형이 되어 쪽을 다시 인식해도 지킨다.
   */
  function commitEnglishFigure(id: string, rect: StudioRect) {
    if (!pageReady || !rendered || recognizingPage) return;
    const crop = crops.find(
      (item) =>
        item.english && item.figures?.some((figure) => figure.id === id),
    );
    const figure = crop?.figures?.find((item) => item.id === id);
    const part = crop && figure && studioEnglishFigurePart(crop, figure);
    if (
      !crop ||
      !figure ||
      !part ||
      part.sourceId !== sourceId ||
      part.page !== pageNumber
    )
      return;
    try {
      const figures = studioEnglishClipFigures(
        (crop.figures ?? []).map((item) =>
          item.id === id && !item.part ? { ...item, part: part.key } : item,
        ),
        part.key,
        part.rect,
        (bounded) =>
          studioPixelRect(
            bounded,
            rendered.canvas.width,
            rendered.canvas.height,
          ),
        (bounded) => studioCropImage(rendered.canvas, bounded),
        { id, rect },
      );
      setCrops((previous) =>
        previous.map((item) =>
          item.id === crop.id
            ? {
                ...item,
                ...retainStudioFigures(item, figures),
                reviewed: false,
                revision: (item.revision ?? 0) + 1,
              }
            : item,
        ),
      );
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "영역을 수정하지 못했습니다.",
      );
    }
  }

  /** 영어판 상자 지우기 — 본문 조각은 그 문항을(수학 삭제 길), 머리 조각은 그 머리를 문항들에서 뗀다. */
  function deleteEnglishBox(id: string) {
    const box = englishBoxes.find((item) => item.id === id);
    if (!box || recognizingPage) return;
    if (box.part.role === "own") {
      deleteBox(box.cropId);
      return;
    }
    const group = box.part.group;
    if (!group) return;
    setEnglishWork((work) => ({ ...work, removed: [...work.removed, group] }));
    cancelSelection();
  }

  function deleteBox(id: string) {
    if (recognizingPage) return;
    const crop = crops.find(
      (item) =>
        item.id === id || item.figures?.some((figure) => figure.id === id),
    );
    if (!crop) return;
    // 모든 삭제 길(페이지 위 ×·Delete 키·지우기 도구·검사 칸 휴지통·도형 ×)이 여기로 모인다.
    // 취소하면 선택 상태까지 그대로 둔다 — 그래서 무엇이든 바꾸기 전에 묻는다.
    const warning = studioDeleteWarning(crops, id);
    if (warning && !window.confirm(warning)) return;
    if (crop.id === id) {
      const index = crops.indexOf(crop);
      const next = crops[index + 1] ?? crops[index - 1];
      setCrops((previous) => previous.filter((item) => item.id !== id));
      // 영어판 — 묶기가 만든 문항은 지운 표시를 남긴다(다시 묶어도 되살리지 않는다).
      const removedKey = crop.english?.key;
      if (english && removedKey)
        setEnglishWork((work) => ({
          ...work,
          removed: [...work.removed, removedKey],
        }));
      if (activeCropId === id) {
        setActiveCropId(next?.id ?? "");
        setSelectedBoxId(next?.id ?? "");
        if (!next) setStep(currentSource ? "crop" : "upload");
      }
      if (cartState(crop) === "picked" || cartState(crop) === "stale")
        setNotice(
          "원본 작업에서 삭제했습니다. 이미 담은 문항은 내 시험지에서 관리해 주세요.",
        );
    } else {
      setCrops((previous) =>
        previous.map((item) =>
          item.id === crop.id
            ? {
                ...item,
                ...retainStudioFigures(
                  item,
                  (item.figures ?? []).filter((figure) => figure.id !== id),
                ),
                reviewed: false,
                revision: (item.revision ?? 0) + 1,
              }
            : item,
        ),
      );
      setSelectedBoxId(crop.id);
    }
    cancelSelection();
  }

  function updateCrop(patch: Partial<StudioCrop>) {
    updateCropById(activeCropId, patch);
  }

  function updateCropById(id: string, patch: Partial<StudioCrop>) {
    if (!crops.some((crop) => crop.id === id)) return;
    setCrops((previous) =>
      previous.map((crop) =>
        crop.id === id ? applyStudioCropEdit(crop, patch) : crop,
      ),
    );
    // 검수 완료·취소는 상태라 판을 안 올린다(«담음» 그대로). 시험지 판이 이 판과 같으면 상태만 같이
    // 적어 둔다 — ④ «원본 편집»으로 이 문항을 다시 열 때 검수 상태가 되살아나게.
    const crop = crops.find((item) => item.id === id);
    if (crop && studioCropStatusOnly(patch) && cartState(crop) === "picked")
      cart.add([toProblem(applyStudioCropEdit(crop, patch))]);
  }

  function selectCrop(id: string) {
    const crop = crops.find((item) => item.id === id);
    if (!crop || studioAi.isPageBusy(crop.sourceId, crop.page)) return;
    cancelSelection();
    setActiveCropId(id);
    setSelectedBoxId(id);
    setCropTool("select");
    setLevel(crop.level);
    setGrade(crop.grade);
    if (crop.sourceId !== sourceId || crop.page !== pageNumber) {
      setSourceId(crop.sourceId);
      setPageNumber(crop.page);
    }
  }

  function inspectPage() {
    if (!pageCrops.length || !pageReady || recognizingPage) return;
    setInspectedPages((previous) => ({
      ...previous,
      [pageKey]: pageSignature,
    }));
    if (currentPageIndex >= 0 && currentPageIndex < livePages.length - 1) {
      const next = livePages[currentPageIndex + 1];
      chooseSource(next.sourceId, next.page);
    } else {
      // 영어판은 이 쪽의 첫 상자를 고른다 — 앞 쪽에서 이어진 문항이어도 앞 쪽으로 돌려보내지 않는다(리드 검토 A)
      const box = english
        ? englishBoxes.find((item) => item.part.role === "own")
        : undefined;
      if (box) selectEnglishBox(box.id);
      else selectCrop(pageCrops[0].id);
      // 다른 쪽이나 도형 · 읽기가 아직 도는 동안에는 넘기지 않는다 — 아래 막대 단추로 넘어간다.
      // 영어판도 수학과 같이 마지막 쪽에서 ③ 으로 넘어간다(원장님 2026-12-08 «모든 과정을 일치하게»).
      if (!studioAi.running) {
        if (english) armEnglishReads();
        setStep("review");
      }
    }
  }

  function changeSourceGrade(value: string) {
    if (!currentSource || sourceRecognizing) return;
    const manual = value !== "auto";
    const nextGrade = manual
      ? value
      : resolveStudioGrade(
          { ...currentSource, gradeManual: false, grade: undefined },
          sourceJobs,
        ).grade;
    const nextLevel = studioGradeLevel(nextGrade);
    setLevel(nextLevel);
    setGrade(nextGrade ?? "미지정");
    setSources((previous) =>
      previous.map((source) =>
        source.id === sourceId
          ? {
              ...source,
              grade: nextGrade,
              level: nextLevel,
              gradeManual: manual,
            }
          : source,
      ),
    );
    setCrops((previous) =>
      previous.map((crop) =>
        livePageKeys.has(studioPageKey(crop)) &&
        crop.sourceId === sourceId &&
        crop.grade !== (nextGrade ?? "미지정")
          ? {
              ...crop,
              grade: nextGrade ?? "미지정",
              level: nextLevel,
              reviewed: false,
              revision: (crop.revision ?? 0) + 1,
            }
          : crop,
      ),
    );
  }

  function recognizeSource(allPages = true, auto = false) {
    if (!currentSource) return;
    const pages = (
      allPages
        ? livePages
        : livePages.filter(
            (page) => page.sourceId === sourceId && page.page === pageNumber,
          )
    ).filter(
      // 자동 시작은 이미 문항 상자가 있는 쪽을 다시 부르지 않는다(유료 호출 · 고친 상자 보존).
      (page) =>
        !auto ||
        (english
          ? !(studioPageKey(page) in englishWork.pages)
          : !crops.some((crop) => studioPageKey(crop) === studioPageKey(page))),
    );
    if (!pages.length) return;
    const tasks: StudioAiPageTask[] = pages.map(({ sourceId: id, page }) => {
      const source = sources.find((item) => item.id === id)!;
      return {
        sourceId: id,
        sourceLabel: source.name,
        page,
        grade: source.gradeManual ? (source.grade ?? "미지정") : "미지정",
        level: source.level ?? level,
        load: (signal, extraRotation = 0) =>
          renderAiPage(source, page, signal, extraRotation),
      };
    });
    void studioAi.recognizePages(tasks, {
      // 자동 시작은 강제하지 않는다 — 이미 끝난 쪽·도는 쪽은 `enqueuePage` 가 건너뛴다.
      force: !auto && (!allPages || livePages.length === 1),
    });
  }
  const autoRecognizeReady =
    step === "crop" &&
    pageReady &&
    studioAi.available &&
    !sourceRecognizing &&
    !busy;
  const runAutoRecognize = useEffectEvent(() => recognizeSource(true, true));
  useEffect(() => {
    if (!autoRecognizeOnStart.current) return;
    // 시작 뒤 영역 지정을 떠나면(쪽 순서로 되돌아가는 등) 미뤄 둔 자동 인식은 버린다.
    if (step !== "crop" || !active) {
      autoRecognizeOnStart.current = false;
      return;
    }
    if (!autoRecognizeReady) return;
    autoRecognizeOnStart.current = false;
    runAutoRecognize();
  }, [step, active, autoRecognizeReady]);

  /** Every composition entry appends pending crops without replacing the existing worksheet. */
  function addProblems(exportAfter = false) {
    if (exportAfter && !canExport) return;
    if (compositionBlocked) return;
    if (!crops.length && !exportAfter) return;
    cart.syncPageOrder();
    // 뺀 것은 건너뛴다 — 원장님 2026-09-21 확정 «안 넣는다». 뺀 것은 목록의 «다시 담기»로만.
    if (pendingCrops.length) {
      cart.add(pendingCrops.map(toProblem));
      setNotice(`${pendingCrops.length}문항을 내 시험지에 담았습니다.`);
    }
    if (exportAfter && (cart.picked.length || pendingCrops.length)) {
      setFocusMode(false);
      onExport();
    }
  }

  const handleExportRequest = useEffectEvent(() => addProblems(true));
  useEffect(() => {
    if (
      !exportRequest ||
      handledExport.current === exportRequest.id ||
      !active ||
      compositionBlocked
    )
      return;
    handledExport.current = exportRequest.id;
    handleExportRequest();
  }, [exportRequest, active, compositionBlocked]);

  /** 카드의 «반영» — 담은 뒤 고친 문항의 새 판을 시험지의 같은 자리에 갈아 넣는다. */
  function reflectCrop(id: string) {
    const crop = crops.find((item) => item.id === id);
    if (!crop || cartState(crop) !== "stale") return;
    cart.add([toProblem(crop)]);
    setNotice("고친 내용을 시험지에 반영했습니다.");
  }

  /** 목록 줄의 × — 시험지에서 뺀다. 작업실 문항은 그대로 남는다. */
  function removeFromCart(problem: StudioProblem) {
    cart.remove(problem);
    setNotice("시험지에서 문제를 뺐습니다.");
  }

  /** 목록 머리의 «모두 빼기» — 시험지 전체를 뺀다. 뺀 줄은 흐리게 남아 하나씩 «다시 담기»로 돌린다. */
  function removeAllFromStudioCart() {
    const count = cart.picked.length;
    if (!count) return;
    cart.removeAll();
    setNotice(`시험지에서 ${count}문항을 모두 뺐습니다.`);
  }

  /** 목록 줄의 «다시 담기» — 작업실에 그 문항이 있으면 지금 판을, 없으면 뺄 때의 판을 되돌린다. */
  function restoreToCartFromStudio(problem: StudioProblem) {
    const crop = crops.find((item) => item.id === problem.id);
    cart.restore(crop ? toProblem(crop) : problem);
    setNotice("문제를 다시 담았습니다.");
  }

  function digitizeAll() {
    setStep("review");
    setCrops((previous) =>
      previous.map((crop) =>
        livePageKeys.has(studioPageKey(crop)) &&
        crop.content.trim() &&
        !crop.modeManual &&
        crop.mode !== "text"
          ? // 출력 방식이 바뀌면 시험지에 실리는 것이 바뀐다 — 판을 올려 «고친 뒤 반영 전»이 보이게.
            {
              ...crop,
              mode: "text",
              reviewed: false,
              revision: (crop.revision ?? 0) + 1,
            }
          : crop,
      ),
    );
    // 원장님이 누른 읽기 — 기다리는 해설 앞에 선다(영어 `requestEnglishReads` 와 같다)
    void studioAi.processCrops(
      "ocr",
      crops.filter((crop) => !crop.content.trim()).map((crop) => crop.id),
      undefined,
      { first: true },
    );
    void studioAi.figureAi.run(
      crops.filter((crop) => crop.content.trim()).map((crop) => crop.id),
    );
  }
  /*
   * 영어판 도형 다시 그리기 — 수학처럼 ② 에서는 미루고 ③ 에 들어오면 만든다(원장님 2026-09-21 · `figuresDeferred`).
   * 영어 문항은 쪽 인식 대기열(`useStudioAi`)이 아니라 묶기가 세우므로, ③ 에 있는 동안 SVG 없는 도형을 여기서 보낸다
   * (수학 «다음»이 SVG 없는 도형을 모두 보내는 것과 같다). 이 화면에서 한 번 보낸 도형(같은 그림)은 다시 보내지 않는다 —
   * 실패 · 취소는 카드의 «SVG 생성»으로 다시 한다. ② 에서 상자를 옮겨 그림이 바뀐 도형은 새 도형으로 다시 보낸다.
   */
  const englishFiguresSent = useRef(new Set<string>());
  const sendEnglishFigures = useEffectEvent(() => {
    if (!english || step !== "review" || !studioAi.figureAvailable) return;
    for (const crop of crops)
      for (const figure of crop.figures ?? []) {
        const key = JSON.stringify([crop.id, figure.id, figure.image]);
        if (figure.svg || englishFiguresSent.current.has(key)) continue;
        englishFiguresSent.current.add(key);
        void studioAi.figureAi.run([crop.id], figure.id);
      }
  });
  useEffect(sendEnglishFigures, [
    english,
    step,
    crops,
    studioAi.figureAvailable,
    sendEnglishFigures,
  ]);
  const figureJobs = studioAi.figureAi?.jobs ?? [];
  const figurePending = figureJobs.filter((job) =>
    ["queued", "running"].includes(job.state),
  );
  // 실패는 어느 칸에도 안 들어가 분모에서만 사라졌다(2+2+0 인데 총 5) — 따로 센다.
  const failedFigures = figureJobs.filter((job) => job.state === "error");
  const doneFigures = figureJobs.filter(
    (job) => job.state === "complete",
  ).length;
  const englishReadTargets = english
    ? studioEnglishReadTargets(crops, englishWork.heads)
    : [];
  /** «전체 디지털화»가 실제로 보낼 것 — 이미 작업이 도는(대기 · 진행) 문항은 뺀다 */
  const englishDigitizeIdle = englishReadTargets.filter(
    (crop) => !studioAi.isCropBusy(crop.id),
  );
  // 영어판은 «지금 조각을 다 읽은 문항» 수(머리 포함) — 수학의 디지털화 셈과 같은 자리
  const digitalCount = english
    ? crops.filter(
        (crop) =>
          crop.english &&
          studioEnglishCropReadState(crop.english, englishWork.heads) ===
            "read",
      ).length
    : crops.filter(studioCropDigitized).length;
  /*
   * 원장님 2026-09-20 «전체 해설 생성. 순서대로 해설 생성» — 목록 차례대로 보낸다.
   * 이미 해설이 있으면 건너뛰고, 검수 완료된 문항은 건드리지 않는다(검수 완료 잠금과 같은 규칙).
   * 본문이 없으면 보낼 것이 없다 — 한 문항 «해설 생성» 도 그때 안 눌린다.
   * 줄 세우기·진행·취소·실패는 `studioAi.processCrops` 가 이미 하던 그대로 쓴다.
   */
  // 영어판 — 같은 규칙을 영어 칸으로(해설 없음 · 검수 전 · 지금 조각을 다 읽음 — `studioEnglishSolutionTargets`)
  const solutionTargets = english
    ? studioEnglishSolutionTargets(crops, englishWork.heads)
    : crops.filter(
        (crop) =>
          !crop.solution.trim() &&
          !crop.reviewed &&
          Boolean(crop.content.trim()),
      );
  /*
   * 꺼진 단추의 까닭(원장님 2026-12-08 «담고 내보내기가 꺼져 있었는데 마우스를 올려도 이유가 안 나왔다 … 이런 걸 알 수
   * 있도록») — 꺼진 단추의 `title` 에 한 문장. 조건 → 문장은 `studioButtonReasons.ts` 한 곳에서 짓는다(수학 · 영어 같다).
   */
  const noAi = studioAi.available
    ? null
    : studioAi.unavailableReason || STUDIO_NO_AI_REASON;
  /** 지금 도는 작업 — `studioAi.running` 과 같은 것을 단계마다 가른다(아래 줄 «담기» · «내보내기»가 기다리는 것) */
  const runningWork = {
    pages: studioAi.pageProgress.queued + studioAi.pageProgress.running > 0,
    ocr: (studioAi.cropJobs ?? []).some(
      (job) =>
        job.action === "ocr" && ["queued", "running"].includes(job.state),
    ),
    figures: (studioAi.cropJobs ?? []).some(
      (job) =>
        job.action === "figures" && ["queued", "running"].includes(job.state),
    ),
    svg: Boolean(studioAi.figureAi?.running),
    solution: (studioAi.cropJobs ?? []).some(
      (job) =>
        job.action === "solution" && ["queued", "running"].includes(job.state),
    ),
  };
  /*
   * «전체 해설 생성»이 실제로 보낼 것 — 이미 해설을 만드는 중(대기 · 진행)인 문항은 뺀다. 대상이 다 줄에 섰으면 단추를
   * 끈다(전에는 켜진 채 눌러도 같은 작업을 돌려받아 아무 일이 없었다 · 원장님 2026-12-08 «전체 디지털화»와 같은 자리).
   */
  const solutionIdle = solutionTargets.filter(
    (crop) => !studioAi.isCropBusy(crop.id, "solution"),
  );
  // 대상이 없을 때 까닭을 가르는 셈 — 해설이 없는 문항, 그 가운데 검수 전인데 재료(본문 · 읽은 칸)가 아직 없는 문항
  const unsolved = crops.filter((crop) =>
    english
      ? Boolean(crop.english) && !studioEnglishSolved(crop)
      : !crop.solution.trim(),
  );
  /** 아래 줄 «N문항 담기» · «담고 내보내기»의 꺼진 까닭이 보는 것 — `compositionBlocked` 와 같은 조건을 가른다 */
  const composeState: StudioComposeState = {
    restoreFailed: sessionSave === "복원 실패",
    loading: busy,
    running: runningWork,
    crops: crops.length,
    pending: pendingCount,
    picked: cart.picked.length,
    removed: crops.some((crop) => cartState(crop) === "removed"),
  };
  const englishDigitizeReason = studioDigitizeReason({
    noAi,
    targets: englishReadTargets.length,
    idle: englishDigitizeIdle.length,
    empty: "읽을 문항이 없습니다.",
  });
  const solveAllReason = studioSolveAllReason({
    noAi,
    targets: solutionTargets.length,
    idle: solutionIdle.length,
    unsolved: unsolved.length,
    unready: unsolved.filter(
      (crop) => !crop.reviewed && !solutionTargets.includes(crop),
    ).length,
  });
  // 다음 단계로 넘어가기 전에 남은 일. 실패·취소는 studioAi.running 에 없으므로 여기서 멈추지 않는다.
  const busyPages =
    studioAi.pageProgress.queued + studioAi.pageProgress.running;
  const busyCrops = (studioAi.cropJobs ?? []).filter((job) =>
    ["queued", "running"].includes(job.state),
  ).length;
  const remainingLabel = [
    busyPages ? `${busyPages}쪽` : "",
    busyCrops ? `문항 ${busyCrops}개` : "",
    figurePending.length ? `도형 ${figurePending.length}개` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const detectedGrade = currentSource
    ? resolveStudioGrade(currentSource, sourceJobs)
    : undefined;
  const selectedGrade = currentSource?.gradeManual
    ? currentSource.grade
    : "auto";
  /*
   * 안 A(원장님 2026-09-21 확정) — 제목 줄은 네 단계가 똑같고, 단계별 도구는 **모두 둘째 줄**이다.
   * 파일·학년도 그 줄로 내려왔다(전에는 검수 단계만 제목 줄에 있었다).
   * 둘째 줄은 캔버스 칸 «밖» 전폭에 선다 — 안에 두면 검수 패널만큼 좁아져 ②만 먼저 꺾였다
   * (실측 1516px: 캔버스 안 1170px vs 전폭 1490px).
   */
  const toolRowShown =
    Boolean(currentSource) && (step === "crop" || step === "review");
  /*
   * 학년은 자동 인식이 서면 조용히 둔다(원장님 2026-09-21 «확인 필요할 때만 드러내기»).
   * 고칠 길은 어느 상태에서도 남는다 — 학년은 문항에 저장되는 실제 데이터이고(대분수 표시·출제
   * 조건이 이것을 본다) 자동 인식이 틀렸을 때 고칠 자리가 여기뿐이다.
   */
  const gradeState = detectedGrade?.needsReview ? "review" : "quiet";
  // 쪽 고르기 선택지 — 새 쪽 번호만(파일이 둘 이상이면 펼친 목록의 묶음 머리가 파일 · 원본 쪽을 말한다).
  const pageChoiceRuns = studioPageChoices(
    livePages,
    Object.fromEntries(sources.map((source) => [source.id, source.name])),
  );
  // 쪽 이동 — 잘라내기는 제목 줄에, 검수는 문제 이동과 같은 둘째 줄에 선다.
  const pageNavigation = currentSource ? (
    <div className={styles.pageTools} data-studio-page-tools>
      <button
        type="button"
        className={styles.pageNavigationButton}
        aria-label="이전 페이지"
        disabled={currentPageIndex <= 0}
        onClick={() => {
          const page = livePages[currentPageIndex - 1];
          if (page) chooseSource(page.sourceId, page.page);
        }}
      >
        이전 쪽
      </button>
      <label className={styles.navPick}>
        <span className={styles.srOnly}>페이지</span>
        {/*
          고른 줄은 «3 / 8» — 새 쪽 번호 하나다(원장님 2026-12-08 «그냥 3/8 이렇게 … 어차피 파일 이름이 있어»).
          원본 파일이 둘 이상일 때만 펼친 목록에서 묶음 머리가 «어느 파일 몇 쪽»을 말한다(`studioPageChoices`).
        */}
        <select
          className={styles.navSelect}
          aria-label="페이지 선택"
          title={
            pageChoiceRuns
              .flatMap((run) => run.items)
              .find((item) => item.index === currentPageIndex)?.title
          }
          value={currentPageIndex}
          onChange={(event) => {
            const page = livePages[Number(event.target.value)];
            if (page) chooseSource(page.sourceId, page.page);
          }}
        >
          {pageChoiceRuns.map((run) => {
            const options = run.items.map((item) => (
              <option
                key={studioPageKey(livePages[item.index])}
                value={item.index}
                title={item.title}
              >
                {item.text}
              </option>
            ));
            return run.label ? (
              <optgroup key={run.items[0].index} label={run.label}>
                {options}
              </optgroup>
            ) : (
              options
            );
          })}
        </select>
        <span>/ {livePages.length}</span>
      </label>
      <button
        type="button"
        className={styles.pageNavigationButton}
        aria-label="다음 페이지"
        disabled={
          currentPageIndex < 0 || currentPageIndex >= livePages.length - 1
        }
        onClick={() => {
          const page = livePages[currentPageIndex + 1];
          if (page) chooseSource(page.sourceId, page.page);
        }}
      >
        다음 쪽
      </button>
      {/*
        회전은 **잘라내기 단계에만** 둔다(원장님 2026-09-21 «OCR 단계에서 '페이지 회전'이 왜
        필요한가? 필요없음»). 근거는 `rotateCurrentPage` 에 있다 — 이 쪽의 영역과 인식 결과를
        지우고 잘라내기 단계로 되돌린다. 검수 화면에서 누르면 검수하러 온 그것을 버린다.
      */}
      {step === "crop" && (
        <>
          <span className={styles.divider} />
          <button
            type="button"
            className={styles.pageNavigationButton}
            aria-label="현재 페이지 90도 회전"
            onClick={rotateCurrentPage}
            disabled={!pageReady || busy || studioAi.running}
          >
            회전
          </button>
        </>
      )}
    </div>
  ) : null;
  /*
   * 전체 작업 셋 — 원장님 2026-09-21 «전체 페이지 자동 인식, 전체 디지털화, 전체 해설 생성은
   * 같은 행에». 잘라내기는 제목 줄, 검수는 둘째 줄에 함께 선다. 제목 줄에 두면 1516px 에서
   * 줄이 꺾여(잰 값 94px) 파일 이름에 줄 자리가 없어진다 — 쪽 이동과 같은 줄로 내렸다.
   * 상단의 «AI 연결» 칸은 없앴고(왼쪽 탭의 AI 상태판이 그 일을 한다), 그 안에 있던
   * «현재 쪽만 다시 인식»은 이 묶음에 남긴다.
   */
  /** «전체 해설 생성» — 수학 · 영어판이 같은 단추 · 같은 자리 · 같은 툴팁(영어는 대상만 영어 칸으로 센다) */
  const solutionButton = (
    <button
      type="button"
      className={styles.secondaryButton}
      disabled={Boolean(solveAllReason)}
      title={solveAllReason ?? undefined}
      onClick={() =>
        void studioAi.processCrops(
          "solution",
          solutionIdle.map((crop) => crop.id),
        )
      }
    >
      전체 해설 생성
    </button>
  );
  const bulkActions = currentSource ? (
    <div className={styles.bulkActions} data-studio-bulk>
      <button
        type="button"
        className={`${styles.secondaryButton} ${styles.pageAiButton}`}
        disabled={
          !pageReady || !studioAi.available || sourceRecognizing || busy
        }
        title={
          studioRecognizeAllReason({
            noAi,
            loading: busy,
            recognizing: sourceRecognizing,
            pageReady,
          }) ??
          "전체 페이지를 대기열에 넣어 최대 2쪽씩 인식합니다. 기존 영역은 유지합니다."
        }
        aria-busy={sourceRecognizing}
        onClick={() => recognizeSource()}
      >
        {livePages.length > 1 ? "전체 페이지 자동 인식" : "페이지 자동 인식"}
      </button>
      {livePages.length > 1 ? (
        <button
          type="button"
          className={styles.secondaryButton}
          aria-label={`현재 ${pageNumber}쪽만 다시 인식`}
          disabled={!pageReady || recognizingPage || !studioAi.available}
          title={
            studioRecognizePageReason({
              noAi,
              recognizing: recognizingPage,
              pageReady,
            }) ?? undefined
          }
          onClick={() => recognizeSource(false)}
        >
          이 쪽 다시 인식
        </button>
      ) : null}
      {step === "review" && english ? (
        // 영어판 — 수학 «전체 디지털화» · «전체 해설 생성» 자리. 안 읽었거나 다시 읽기가 필요한 문항만 읽는다(머리는 한 번).
        // 쓰임(2026-12-08 확인): 읽기는 쪽 인식이 끝나면 저절로 돌고 문항마다 한 번만 시도한다(`englishReadsTried`) —
        // 이 단추는 그 뒤에 남은 것(실패 · 취소 · 읽는 사이 고쳐 버린 결과 · 되살린 작업의 안 읽은 문항)을 한꺼번에 읽는다.
        // 대상이 다 이미 도는 중이면 끈다 — 눌러도 보낼 것이 없다(원장님 «눌러도 아무 일이 없다»).
        <>
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={Boolean(englishDigitizeReason)}
            title={englishDigitizeReason ?? undefined}
            onClick={() =>
              requestEnglishReads(
                englishDigitizeIdle.map((crop) => crop.id),
                "auto",
              )
            }
          >
            전체 디지털화
          </button>
          {solutionButton}
        </>
      ) : step === "review" ? (
        <>
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={!studioAi.available || !crops.length}
            title={
              studioDigitizeReason({
                noAi,
                targets: crops.length,
                idle: crops.length,
                empty: "자른 문제가 없습니다.",
              }) ?? undefined
            }
            onClick={digitizeAll}
          >
            전체 디지털화
          </button>
          {solutionButton}
        </>
      ) : null}
    </div>
  ) : null;
  /** 문제 이동 — 검수 단계의 둘째 줄에만 선다. */
  const cropNavigation = activeCrop ? (
    <>
      <span className={styles.divider} />
      <button
        type="button"
        className={styles.secondaryButton}
        aria-label="이전 문제 검수"
        disabled={activeCropIndex <= 0 || recognizingPage}
        onClick={() => selectCrop(crops[activeCropIndex - 1].id)}
      >
        이전 문제
      </button>
      {/*
        문제 고르기 — 쪽 고르기와 같은 꼴 · 같은 클래스(원장님 2026-12-08 «쪽수도 쪽수지만 문제도 드랍다운으로 이동할 수
        있게»). 이름은 카드 제목과 같다(수학 «문제 {인쇄 번호}» · 영어 `studioEnglishTitle`). 고르면 «이전 문제 · 다음
        문제»와 같은 `selectCrop`. 긴 목록 고르기의 공용 부품은 «고르기 창»(CLAUDE.md 11)이지만 원장님이 «드롭다운»을
        집으셨고 바로 옆 쪽 고르기가 드롭다운이라 그 꼴을 같이 쓴다.
      */}
      <label className={styles.navPick}>
        <span className={styles.srOnly}>문제</span>
        <select
          className={styles.navSelect}
          aria-label="문제 선택"
          value={activeCropIndex}
          disabled={recognizingPage}
          onChange={(event) => {
            const crop = crops[Number(event.target.value)];
            if (crop) selectCrop(crop.id);
          }}
        >
          {crops.map((crop, index) => (
            <option key={crop.id} value={index}>
              {crop.english
                ? studioEnglishTitle(crop.english)
                : `문제 ${studioCropNumber(crop, index + 1)}`}
            </option>
          ))}
        </select>
        <span>/ {crops.length}</span>
      </label>
      <button
        type="button"
        className={styles.secondaryButton}
        aria-label="다음 문제 검수"
        disabled={activeCropIndex >= crops.length - 1 || recognizingPage}
        onClick={() => selectCrop(crops[activeCropIndex + 1].id)}
      >
        다음 문제
      </button>
    </>
  ) : null;
  /*
   * 확대 칸 — 원장님 2026-12-08: 파일 이름을 줄이고 **그 오른쪽**에 두어 수기로도 지정한다. 숫자(25~400)와
   * 고르기(전체 보기 · 너비 맞춤 · …) 둘이 한 값을 같이 쓴다. ② 잘라내기에서만 선다(검수 화면은 확대를 안 쓴다).
   * Ctrl(⌘) + 휠은 쪽 그림 칸이 받는다(`zoomByWheel`).
   */
  const zoomControl =
    currentSource && step === "crop" ? (
      <div className={styles.zoomControl} data-studio-zoom>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          aria-label="원본 확대 비율(%)"
          title="25 ~ 400 · Enter 로 적용 · 지면 위에서 Ctrl(⌘) + 휠로도 조절"
          value={zoomDraft ?? String(effectiveZoom)}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setZoomDraft(event.currentTarget.value)}
          onBlur={commitZoomDraft}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitZoomDraft();
            } else if (event.key === "Escape" && zoomDraft !== null) {
              // 적던 것만 버린다 — 편집창 확대를 푸는 Esc 로 새지 않게
              event.preventDefault();
              setZoomDraft(null);
            }
          }}
        />
        <span aria-hidden="true">%</span>
        <select
          aria-label="원본 확대 비율"
          value={zoom}
          onChange={(event) => changeZoom(Number(event.target.value))}
        >
          {studioZoomOptions(zoom).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    ) : null;
  const sourceToolbar = (
    <>
      <div className={styles.sourcePicker} data-studio-band-tools>
        <Icon name="file" />
        {sources.length ? (
          <select
            aria-label="원본 파일"
            title={currentSource?.name}
            value={sourceId}
            onChange={(event) => chooseSource(event.target.value)}
          >
            {sources.map((source) => (
              <option
                key={source.id}
                value={source.id}
                disabled={
                  !livePages.some((page) => page.sourceId === source.id)
                }
              >
                {source.name}
              </option>
            ))}
          </select>
        ) : (
          <span>원본 지면</span>
        )}
      </div>
      {zoomControl}
      {currentSource ? (
        <label
          className={styles.sourceGrade}
          data-grade={gradeState}
          title={detectedGrade?.evidence ?? "이 파일의 모든 문제에 적용"}
        >
          <span className={gradeState === "quiet" ? styles.srOnly : undefined}>
            학년
          </span>
          <select
            aria-label="시험지 학년"
            value={selectedGrade}
            disabled={sourceRecognizing}
            onChange={(event) => changeSourceGrade(event.target.value)}
          >
            <option value="auto">
              {detectedGrade?.needsReview
                ? "학년 확인 필요"
                : (detectedGrade?.grade ?? "자동 인식")}
            </option>
            <optgroup label="초등">
              {STUDIO_GRADES.elementary.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </optgroup>
            <optgroup label="중·고등">
              {STUDIO_GRADES.secondary.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      ) : null}
      {currentSource ? (
        <>
          {pageNavigation}
          {step === "review" && cropNavigation}
          <span className={styles.divider} />
          {bulkActions}
          {step === "crop" && (
            <button
              className={styles.preciseButton}
              type="button"
              onClick={() => {
                setStep("crop");
                setCropTool("add-problem");
                setSelection({
                  x: 0.08,
                  y: 0.15,
                  width: 0.84,
                  height: 0.2,
                });
                requestAnimationFrame(() =>
                  surface.current?.focus({ preventScroll: true }),
                );
              }}
              disabled={!pageReady || recognizingPage}
              aria-label="키보드로 영역 지정"
            >
              영역 지정
            </button>
          )}
        </>
      ) : (
        <span className={styles.toolbarMeta}>PDF · 이미지</span>
      )}
    </>
  );
  const progressStrip = (
    <StudioProgressStrip
      hasFeedback={!!studioAi.message || !!studioAi.error}
      summaries={[
        ...(activePageJobs.length
          ? [
              {
                id: "pages",
                label: studioWorkName("pages").short,
                done: activePageJobs.filter(
                  (job) => job.state === "complete" || job.state === "empty",
                ).length,
                total: activePageJobs.length,
                active: activePageJobs.some((job) =>
                  ["queued", "rendering", "running"].includes(job.state),
                ),
              },
            ]
          : []),
        ...(studioAi.progress
          ? [
              {
                id: "crops",
                label: studioWorkName(
                  studioCropWorkKind(studioAi.progress.action),
                ).short,
                done: studioAi.progress.done,
                total: studioAi.progress.total,
                active: true,
              },
            ]
          : []),
        ...(figureJobs.length
          ? [
              {
                id: "figures",
                label: studioWorkName("svg").short,
                done: doneFigures,
                total: figureJobs.length,
                active: figurePending.length > 0,
              },
            ]
          : []),
        // 검수 줄의 진행 요약 «도형 N/M · 디지털화 N/M» — 옛 디지털화 줄의 셈을 여기로 옮겼다.
        ...(step === "review" && crops.length
          ? [
              {
                id: "digital",
                label: studioWorkName("digital").short,
                done: digitalCount,
                total: crops.length,
                active: false,
              },
            ]
          : []),
      ]}
      warningCount={
        activePageJobs.reduce(
          (count, job) =>
            count +
            // 쪽당 한 줄로 요약하니 개수도 쪽 단위 — 공통 안내(자동 인식 후보)는 세지 않는다.
            Number(
              summarizePageWarnings(job.warnings ?? []).details.length > 0,
            ) +
            Number(!!job.textLayerWarning) +
            Number(job.state === "error"),
          0,
        ) +
        failedFigures.length +
        Number(!!studioAi.error)
      }
    >
      <StudioQueueStatus
        jobs={activePageJobs}
        startedAt={studioAi.pageProgress.startedAt ?? undefined}
        sources={sources}
        onCancel={() => studioAi.cancel()}
        onRetry={() => void studioAi.retryPages()}
        onNavigate={chooseSource}
      />
      {figurePending.length > 0 ? (
        <WorkProgress
          label={studioWorkName("svg").short}
          fullLabel={studioWorkName("svg").running}
          detail={studioFigureProgressDetail(
            crops,
            figurePending,
            failedFigures.length,
          )}
          completed={doneFigures}
          total={figureJobs.length}
          startedAt={figurePending.find((job) => job.startedAt)?.startedAt}
          onCancel={() => studioAi.figureAi.cancel()}
          cancelLabel="취소"
          cancelName={`${studioWorkName("svg").long} 취소`}
        />
      ) : failedFigures.length ? (
        <>
          <div className={styles.queueSummary} role="status">
            <strong>
              도형 {doneFigures} / {figureJobs.length} 완료 · 실패{" "}
              {failedFigures.length}개
            </strong>
            <button
              type="button"
              disabled={!studioAi.available || studioAi.running}
              onClick={() =>
                void studioAi.figureAi.run([
                  ...new Set(failedFigures.map((job) => job.cropId)),
                ])
              }
            >
              실패 {failedFigures.length}개 다시 생성
            </button>
          </div>
          {/*
            원장님 2026-09-20 «전부 완료인데 도형 2/4 이니까 어딘지 알 수가 없음» ·
            «실패한 문항을 누르면 그 문항 검수 창으로 이동» — 셈만 있던 자리에 이름을
            하나씩 적고, 누르면 검수 단계로 옮겨 그 문항을 고른다(`selectCrop`).
          */}
          <StudioFigureFailures
            items={studioFailedFigureItems(crops, failedFigures)}
            onSelect={(cropId) => {
              setStep("review");
              selectCrop(cropId);
            }}
          />
        </>
      ) : figureJobs.length ? (
        <div className={styles.queueSummary} role="status">
          <strong>
            도형 {doneFigures} / {figureJobs.length} 완료
          </strong>
          {figureJobs.some((job) => job.state === "cancelled") ? (
            <span>취소한 도형은 그림 편집에서 다시 생성할 수 있습니다.</span>
          ) : null}
        </div>
      ) : null}
      {currentPageJob?.state === "error" ? (
        <div className={styles.aiFeedback} role="alert">
          <span>
            {pageNumber}쪽 · {currentPageJob.error}
          </span>
          <button
            type="button"
            disabled={!studioAi.available}
            onClick={() => recognizeSource(false)}
          >
            이 페이지 재시도
          </button>
        </div>
      ) : null}
      {studioAi.progress ? (
        <WorkProgress
          label={
            studioWorkName(studioCropWorkKind(studioAi.progress.action)).short
          }
          fullLabel={
            studioWorkName(studioCropWorkKind(studioAi.progress.action)).running
          }
          completed={studioAi.progress.done}
          total={studioAi.progress.total}
          unit="문항"
          startedAt={studioAi.progress.startedAt}
          onCancel={() => studioAi.cancelCrop()}
          cancelLabel="취소"
          cancelName={`${
            studioWorkName(studioCropWorkKind(studioAi.progress.action)).long
          } 취소`}
        />
      ) : null}
      {!studioAi.progress && (studioAi.message || studioAi.error) ? (
        <div
          className={styles.aiFeedback}
          role={studioAi.error ? "alert" : "status"}
        >
          <span>{studioAi.error || studioAi.message}</span>
          {studioAi.error ? (
            <button
              type="button"
              disabled={!studioAi.available || studioAi.running}
              onClick={studioAi.retry}
            >
              다시 시도
            </button>
          ) : (
            <button
              type="button"
              aria-label="AI 결과 안내 닫기"
              onClick={() => studioAi.cancelCrop(true)}
            >
              ×
            </button>
          )}
        </div>
      ) : null}
    </StudioProgressStrip>
  );

  return (
    <section
      ref={studio}
      className={`${styles.studio} ${step === "order" ? styles.pageOrderMode : ""} ${editing ? styles.editing : ""} ${focusMode ? styles.focusMode : ""} ${!inspectorOpen ? styles.panelClosed : ""} ${step === "review" ? styles.reviewMode : ""}`}
      aria-label="문제 제작 스튜디오"
      style={
        chromeHeight
          ? ({
              "--studio-chrome-height": `${chromeHeight}px`,
            } as CSSProperties)
          : undefined
      }
      role={focusMode ? "dialog" : undefined}
      aria-modal={focusMode || undefined}
      onKeyDown={(event) => {
        if (
          !focusMode ||
          event.key !== "Tab" ||
          document.querySelector("dialog[open]")
        )
          return;
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
          ),
        ).filter((element) => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
    >
      {/*
        자료 제작 네 단계의 제목 줄 — 원장님 2026-09-21 «4단계 헤더 구성 일치화 시킬것.
        각 단계에서 필요없는 헤더는 지울것. 단계마다 헤더 구조가 바뀌는 치명적인 ux 고칠것»
        → **안 A 확정**. 네 단계가 같은 띠를 쓰고, 단계별 도구는 아래 둘째 줄에 선다.
        전에 여기 있던 큰 제목(「내 자료로 만드는 문제」)·설명 줄·원형 체크 막대(.workflow)는
        없앴다 — 탭 넷이 그 일을 한다. 되살리지 말 것.
      */}
      <div className={styles.studioHeader} data-studio-header>
        <StudioStepBar
          step={step}
          cropCount={crops.length}
          pickedCount={
            cart.controlled
              ? cart.picked.length
              : (pickedCount ?? cart.picked.length)
          }
          canOrder={sources.length > 0 && !studioAi.running && !busy}
          canCrop={livePages.length > 0 && !busy && !studioAi.running}
          // ③ 은 문항이 있으면 연다(영어판도 같다 — 넘어갈 때 읽는다). 영어판 ④ 는 셸이 열어 줄 때만 세운다
          // (갈 수 없는 자리는 흐리게도 세우지 않는다 — 수학은 늘 세우고 권한으로 흐린다).
          canReview={crops.length > 0}
          showExport={!english || canExport}
          // 영어는 대부분의 문항에 도형이 없다 — «도형을 자른다»는 말을 탭에 세우지 않는다(원장님 2026-12-08).
          // 도표가 있는 문항은 «도형 추가» 도구와 쪽 인식이 찾은 상자로 그대로 다룬다.
          cropStepLabel={english ? "문제 잘라내기" : undefined}
          canExport={canExport && !compositionBlocked}
          canCompose={cart.picked.length + pendingCount > 0}
          onStep={(next) => {
            if (next === "export") {
              addProblems(true);
              return;
            }
            if (next === "crop" && step === "order") startOrderedPages();
            else setStep(next);
            if (next === "review") {
              armEnglishReads();
              setInspectorOpen(true);
            }
          }}
        >
          {step === "order" && (
            <>
              <button
                type="button"
                disabled={!orderHistory.past.length || busy || studioAi.running}
                onClick={undoOrder}
              >
                되돌리기
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  studioAi.running ||
                  JSON.stringify(pageOrder) ===
                    JSON.stringify(initialPageOrder(sources))
                }
                onClick={() =>
                  changeOrder(
                    initialPageOrder(sources),
                    "처음 차례로 돌렸습니다.",
                  )
                }
              >
                처음 차례로
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                disabled={busy || studioAi.running || !livePages.length}
                onClick={startOrderedPages}
              >
                이 순서로 시작 →
              </button>
            </>
          )}
          {step === "upload" ? (
            <>
              {/*
              «예제로 시작»은 걷었다(원장님 2026-12-08 «어차피 중앙에서 시작 가능하니까») — 예제는 가운데
              «예제 지면 둘러보기» 하나로 연다. 수학은 수학 예제, 영어는 영어 예제.
            */}
              {/*
              띠의 «파일 가져오기»는 지름길이다 — 이 단계의 본 자리(끌어 놓기 칸)에
              «내 컴퓨터에서 선택»이 그대로 있다. 그래서 채운 단추로 세우지 않는다
              (한 줄에 파란 단추 둘이 서지 않게 — 채운 단추는 «편집창 확대» 하나다).
            */}
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={busy}
              >
                <Icon name="upload" />
                {busy ? busyLabel : "파일 가져오기"}
              </button>
            </>
          ) : null}
          {/*
          문제 추출 → 기출분석(원장님 2026-12-07 안 1 — «새로 시작» 왼쪽). 원본이 있을 때만 서고,
          영어판도 같다(오늘 영어 «기출분석»으로 — 2026-12-08 · 작업실이 넘길 때만).
          «새로 시작»처럼 쪽 순서 단계에서는 숨는다. 넘기는 것은 이 작업의 파일 전부(쪽 순서 차례) —
          기출분석 «시험지 업로드» 양식이 파일이 붙은 채 열리고, 분석은 선생님이 [업로드]를 눌러야 시작한다.
        */}
          {onExamAnalysis &&
            sources.some(
              (source) => source.kind !== "sample" && source.original,
            ) && (
              <button
                hidden={step === "order"}
                type="button"
                disabled={busy}
                onClick={() =>
                  onExamAnalysis(studioFilesForExamAnalysis(sources, pageOrder))
                }
              >
                기출분석 하기
              </button>
            )}
          <button
            hidden={step === "order"}
            ref={restartButton}
            type="button"
            onClick={requestStartOver}
          >
            <Icon name="restart" />
            새로 시작
          </button>
          {step === "crop" && (
            <button
              aria-pressed={inspectorOpen}
              aria-label={inspectorOpen ? "검수 패널 접기" : "검수 패널 열기"}
              onClick={() => setInspectorOpen((value) => !value)}
            >
              검수 패널
            </button>
          )}
          {/*
          ①에도 둔다(원장님 2026-09-21 확정) — 확대를 켠 채 «원본 가져오기»로 오면
          이 단추가 없어 Esc 말고는 풀 길이 없었다. 띠가 네 단계에 다 서면서 사라진 덫이다.
        */}
          <button
            ref={focusButton}
            hidden={step === "order"}
            className={styles.primaryButton}
            aria-pressed={focusMode}
            onClick={() => setFocusMode((value) => !value)}
          >
            {focusMode ? "편집창 축소" : "편집창 확대"}
          </button>
        </StudioStepBar>

        {/*
        둘째 줄 — 그 단계의 도구. 캔버스 칸 «밖»이라 ②③ 이 같은 폭을 쓴다(안 A).
        검수 단계는 문제 이동과 「N문항 검수 완료」가 더 붙는다.
      */}
        {toolRowShown && (
          <div
            className={styles.reviewNavigation}
            data-studio-tool-row
            aria-label={step === "review" ? "문항 검수 이동" : "지면 도구"}
          >
            {sourceToolbar}
            {progressStrip}
            {step === "review" && crops.length > 0 && (
              <span className={styles.reviewProgress}>
                {reviewedCount}문항 검수 완료
              </span>
            )}
          </div>
        )}
      </div>

      <input
        ref={fileInput}
        className={styles.hiddenInput}
        type="file"
        tabIndex={-1}
        aria-label="PDF 또는 이미지 파일 가져오기"
        accept="application/pdf,image/png,image/jpeg,image/webp,image/gif,image/bmp,.pdf,.png,.jpg,.jpeg,.webp,.gif,.bmp"
        multiple
        disabled={busy}
        onChange={(event) => {
          void importFiles(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }}
      />

      {error ? (
        <div className={styles.error} role="alert">
          {error}
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="오류 메시지 닫기"
          >
            ×
          </button>
        </div>
      ) : null}
      <div
        className={`${styles.announcement} ${editing ? styles.srOnly : ""}`}
        role="status"
        aria-live="polite"
      >
        <Icon name={crops.length ? "check" : "file"} />
        <span>
          {notice || "파일을 가져오거나 예제 지면으로 자르기를 연습하세요."}
        </span>
      </div>

      {step === "order" && (
        <>
          <StudioPageOrder
            sources={sources}
            order={pageOrder}
            previews={previews}
            busy={busy || studioAi.running}
            onRetryPreview={retryPagePreview}
            onMove={(key, direction) =>
              changeOrder(
                movePage(pageOrder, key, direction),
                `${orderedLabel(key)}을 옮겼습니다.`,
              )
            }
            onToggle={(key) =>
              changeOrder(
                togglePageOut(pageOrder, key),
                `${orderedLabel(key)}을 ${pageOrder.find((page) => studioPageKey(page) === key)?.out ? "되살렸습니다." : "뺐습니다."}`,
              )
            }
          />
          {pendingThumbnails && <p role="status">쪽 그림을 불러오는 중…</p>}
          {pendingConfirmations && <p role="status">빈 쪽인지 확인하는 중…</p>}
          {orderToast && (
            <div className={styles.pageOrderToast} role="status">
              <span>{orderToast}</span>
              <button
                type="button"
                disabled={!orderHistory.past.length}
                onClick={undoOrder}
              >
                되돌리기
              </button>
            </div>
          )}
        </>
      )}
      <div
        hidden={step === "order"}
        ref={workspace}
        className={styles.workspace}
        data-studio-workspace
      >
        <div className={styles.canvasColumn}>
          {importProgress ? (
            <WorkProgress
              label={
                importProgress.restoring
                  ? "이전 작업 불러오는 중"
                  : "파일 불러오는 중"
              }
              detail={importProgress.name}
              completed={importProgress.done}
              total={importProgress.total}
              unit="파일"
              startedAt={importProgress.startedAt}
            />
          ) : null}
          {/* ②③ 은 둘째 줄이 진행 띠를 안고 있다 — ① 에만 여기 남는다. */}
          {step === "upload" && progressStrip}

          {step === "review" ? (
            <>
              <StudioReviewPane
                crops={pageCrops}
                allCrops={crops}
                activeId={activeCropId}
                // 수학과 같이 쪽 전체 — 영어 크롭에는 같이 쓰는 머리가 없어(2026-12-08), 머리까지 보려면 쪽을 본다
                original={pageReady ? rendered?.url : undefined}
                page={pageNumber}
                pageJob={currentPageJob}
                jobs={studioAi.cropJobs ?? []}
                figureJobs={figureJobs}
                available={studioAi.available}
                unavailableReason={noAi ?? undefined}
                // 영어 카드를 고르면 그 쪽에 머문다 — 쪽을 넘는 문항이 시작하는 쪽으로 옮기지 않는다(②의 리드 검토 A 와 같다)
                onSelect={english ? setActiveCropId : selectCrop}
                onUpdate={updateCropById}
                // 카드에서 누른 읽기는 기다리는 해설 앞에 선다(`requestEnglishReads` · `digitizeAll` 과 같다)
                onRun={(action, ids) =>
                  english && action === "ocr"
                    ? requestEnglishReads(ids)
                    : void studioAi.processCrops(action, ids, undefined, {
                        first: action === "ocr",
                      })
                }
                onCancel={(id, action) => studioAi.cancelCropJob(id, action)}
                onRetry={(id, action) =>
                  english && action === "ocr"
                    ? requestEnglishReads([id], "retry")
                    : void studioAi.retryCrop(id, action, {
                        first: action === "ocr",
                      })
                }
                onCrop={(crop, figure) => {
                  if (crop) selectCrop(crop.id);
                  setStep("crop");
                  setInspectorOpen(true);
                  setCropTool(crop ? "select" : "add-problem");
                  if (figure) setSelectedBoxId(figure.id);
                }}
                onEditFigure={openFigureEditor}
                onRetryPage={() => recognizeSource(false)}
                onRenderFigure={(cropId, figureId) =>
                  void studioAi.figureAi.run([cropId], figureId)
                }
                onCancelFigure={(cropId, figureId) =>
                  studioAi.figureAi.cancel(cropId, figureId)
                }
                cartState={cartState}
                onReflect={reflectCrop}
                english={
                  english
                    ? {
                        heads: englishWork.heads,
                        headLabel: englishHeadLabel,
                        headUsers: (key) =>
                          crops
                            .filter((crop) =>
                              crop.english?.groupKeys.includes(key),
                            )
                            .map((crop) => studioEnglishLabel(crop.english!)),
                        onSaveHead: saveEnglishHead,
                        headSolutions: englishWork.headSolutions,
                        onSaveHeadSolution: (key, solution, fields) =>
                          setEnglishWork((work) =>
                            studioEnglishSaveHeadSolution(
                              work,
                              key,
                              solution,
                              fields
                                ? studioEnglishHeadSolutionBasis(fields)
                                : (work.headSolutions?.[key]?.basis ?? ""),
                            ),
                          ),
                        figureAvailable: studioAi.figureAvailable,
                        // ③ 문제 번호 고치기(2026-12-08) — 묶은 문항은 그 영역에 적고 다시 묶는다(머리 배정이 따라온다)
                        onRename: (crop, label) =>
                          crop.english?.key &&
                          setEnglishWork((work) =>
                            studioEnglishRenameWork(
                              work,
                              crop.english!.key!,
                              label,
                            ),
                          ),
                        renameReason: (crop, label) =>
                          studioEnglishRenameReason(
                            englishWork,
                            livePages,
                            crops,
                            crop.id,
                            label,
                          ),
                      }
                    : undefined
                }
              />
            </>
          ) : step === "upload" || !currentSource ? (
            <div
              className={`${styles.uploadArea} ${dragOver ? styles.dragOver : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={(event) => {
                if (
                  !event.currentTarget.contains(
                    event.relatedTarget as Node | null,
                  )
                )
                  setDragOver(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragOver(false);
                void importFiles(Array.from(event.dataTransfer.files));
              }}
            >
              <div className={styles.uploadIllustration} aria-hidden="true">
                <Icon name="upload" width="32" height="32" />
              </div>
              <div className={styles.uploadCopy}>
                <h2>문제로 만들 자료를 가져오세요</h2>
                <p>
                  PDF나 이미지를 여기에 놓아 주세요.
                  <br />
                  문제와 도형을 원본 그대로 잘라 사용할 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => fileInput.current?.click()}
                disabled={busy}
              >
                <Icon name="plus" />
                {busy ? busyLabel : "내 컴퓨터에서 선택"}
              </button>
              <span className={styles.fileHint}>
                PDF, JPG, PNG, WebP 등 · 파일당 최대 40 MB
              </span>
              <div className={styles.sampleLink}>
                준비한 자료가 없나요?{" "}
                <button type="button" onClick={loadSample} disabled={busy}>
                  예제 지면 둘러보기 <span aria-hidden="true">↗</span>
                </button>
              </div>
              {demoFile ? (
                <div className={styles.sampleLink}>
                  시연 계정{" "}
                  <button
                    type="button"
                    title={demoFile.name}
                    disabled={busy}
                    onClick={() =>
                      void demoFile
                        .open()
                        .then((file) => importFiles([file]))
                        .catch(() =>
                          setError(
                            "시연 시험지를 받지 못했습니다. 다시 시도해 주세요.",
                          ),
                        )
                    }
                  >
                    시연 시험지 열기
                  </button>
                </div>
              ) : null}
              {currentSource ? (
                <BackButton type="button" onClick={() => setStep("crop")}>
                  열어 둔 원본으로 돌아가기
                </BackButton>
              ) : null}
            </div>
          ) : (
            <>
              <div className={styles.cropHint}>
                <Icon name="crop" />
                <span>문제·보기·도형을 포함해 영역을 드래그하세요.</span>
                <button
                  type="button"
                  onClick={() => {
                    setCropTool("add-problem");
                    setSelection({
                      x: 0.08,
                      y: 0.15,
                      width: 0.84,
                      height: 0.2,
                    });
                    surface.current?.focus();
                  }}
                  disabled={!pageReady || recognizingPage}
                >
                  키보드로 영역 지정
                </button>
              </div>
              <div
                ref={pageViewport}
                className={styles.pageViewport}
                aria-busy={recognizingPage || (!pageReady && !error)}
              >
                {pageReady && rendered ? (
                  <div
                    ref={pageSizer}
                    className={styles.pageSizer}
                    style={{
                      width: zoom === 0 ? `${fitPageWidth}px` : `${zoom}%`,
                    }}
                  >
                    <div
                      ref={surface}
                      className={styles.pageSurface}
                      data-tool={cropTool}
                      tabIndex={0}
                      role="group"
                      aria-label="문제 자르기 영역"
                      aria-busy={recognizingPage}
                      aria-disabled={recognizingPage}
                      aria-describedby={keyboardHelpId}
                      onPointerDown={beginCrop}
                      onPointerMove={moveCrop}
                      onPointerUp={endCrop}
                      onPointerCancel={cancelSelection}
                      onContextMenu={(event) => {
                        if (!selection && !drag.current) return;
                        event.preventDefault();
                        cancelSelection();
                      }}
                      onLostPointerCapture={() => {
                        drag.current = null;
                      }}
                      onKeyDown={keyboardCrop}
                    >
                      <img
                        src={rendered.url}
                        width={rendered.canvas.width}
                        height={rendered.canvas.height}
                        alt={`${currentSource.name}, ${pageNumber}쪽 원본`}
                        draggable={false}
                      />
                      {currentPageJob?.state === "empty" &&
                      !pageCrops.length ? (
                        <StudioEmptyPageStamp
                          key={`${currentSource.id}:${pageNumber}`}
                        />
                      ) : null}
                      {englishBoxes.map((box) => (
                        <StudioCropOverlay
                          key={box.id}
                          id={box.id}
                          rect={box.part.rect}
                          // 본문 상자는 수학과 같은 이름 «문제 3 · 객관식», 다 읽은 문제는 완료 표시 — 머리는 «[3~4]»
                          label={(() => {
                            const crop = crops.find(
                              (item) => item.id === box.cropId,
                            );
                            return box.part.role === "own" && crop?.english
                              ? `${studioEnglishTitle(crop.english)}${crop.questionType ? ` · ${STUDIO_QUESTION_TYPES[crop.questionType]}` : ""}`
                              : box.label;
                          })()}
                          done={(() => {
                            const crop = crops.find(
                              (item) => item.id === box.cropId,
                            );
                            return (
                              box.part.role === "own" &&
                              Boolean(crop?.english) &&
                              studioEnglishCropReadState(
                                crop!.english!,
                                englishWork.heads,
                              ) === "read"
                            );
                          })()}
                          kind="problem"
                          selected={
                            selectedBoxId === box.id ||
                            (box.part.role === "own" &&
                              selectedBoxId === box.cropId)
                          }
                          disabled={recognizingPage}
                          tool={cropTool}
                          onSelect={selectEnglishBox}
                          onCommit={commitEnglishBox}
                          onDelete={deleteEnglishBox}
                        />
                      ))}
                      {/* 영어판 내부 도형 — 수학 도형 상자 그대로, 울타리는 그 도형이 선 본문 조각 */}
                      {englishFigures.map(({ crop, figure, index, bounds }) => (
                        <StudioCropOverlay
                          key={figure.id}
                          id={figure.id}
                          rect={figure.rect}
                          bounds={bounds}
                          label={studioFigureLabel(
                            studioFigureOwner(crops, crops.indexOf(crop)),
                            index,
                          )}
                          kind="figure"
                          done={Boolean(figure.svg)}
                          selected={selectedBoxId === figure.id}
                          disabled={recognizingPage}
                          tool={cropTool}
                          onSelect={selectEnglishFigure}
                          onCommit={commitEnglishFigure}
                          onDelete={deleteBox}
                        />
                      ))}
                      {!english &&
                        pageCrops.map((crop) => (
                          <StudioCropOverlay
                            key={crop.id}
                            id={crop.id}
                            rect={crop.rect}
                            label={`문제 ${crops.indexOf(crop) + 1}${crop.questionType ? ` · ${STUDIO_QUESTION_TYPES[crop.questionType]}` : ""}`}
                            kind="problem"
                            done={studioCropDigitized(crop)}
                            selected={selectedBoxId === crop.id}
                            disabled={recognizingPage}
                            tool={cropTool}
                            onSelect={selectBox}
                            onCommit={commitBox}
                            onDelete={deleteBox}
                          />
                        ))}
                      {!english &&
                        pageCrops.flatMap((crop) =>
                          (crop.figures ?? []).map((figure, index) => (
                            <StudioCropOverlay
                              key={figure.id}
                              id={figure.id}
                              rect={figure.rect}
                              bounds={crop.rect}
                              label={studioFigureLabel(
                                crops.indexOf(crop) + 1,
                                index,
                              )}
                              kind="figure"
                              done={Boolean(figure.svg)}
                              selected={selectedBoxId === figure.id}
                              disabled={recognizingPage}
                              tool={cropTool}
                              onSelect={selectBox}
                              onCommit={commitBox}
                              onDelete={deleteBox}
                            />
                          )),
                        )}
                      {selection ? (
                        <div
                          className={styles.rectangle}
                          style={{
                            left: `${selection.x * 100}%`,
                            top: `${selection.y * 100}%`,
                            width: `${selection.width * 100}%`,
                            height: `${selection.height * 100}%`,
                          }}
                        >
                          <i />
                          <i />
                          <i />
                          <i />
                          <span>선택 영역</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className={styles.loading}>
                    {error ? (
                      "원본을 표시할 수 없습니다."
                    ) : (
                      <WorkProgress
                        key={`${sourceId}:${pageNumber}`}
                        label="지면을 불러오는 중"
                        variant="inline"
                        showElapsed
                      />
                    )}
                  </div>
                )}
              </div>
              <div id={keyboardHelpId} className={styles.keyboardHelp}>
                방향키: 이동 · Shift + 방향키: 크게 이동 · Enter: 자르기 ·
                우클릭 / Esc: 취소
              </div>
              {selection && coordinatesOpen ? (
                <div className={styles.coordinates}>
                  {(
                    [
                      ["x", "왼쪽"],
                      ["y", "위쪽"],
                      ["width", "너비"],
                      ["height", "높이"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <span>
                        <input
                          type="number"
                          disabled={recognizingPage}
                          aria-label={`자르기 영역 ${label} (%)`}
                          min={0}
                          max={100}
                          step={0.1}
                          value={Math.round(selection[key] * 1000) / 10}
                          onChange={(event) =>
                            adjustSelection(
                              key,
                              event.currentTarget.valueAsNumber,
                            )
                          }
                        />
                        %
                      </span>
                    </label>
                  ))}
                  <button
                    type="button"
                    className={styles.textButton}
                    onClick={cancelSelection}
                    disabled={recognizingPage}
                  >
                    선택 해제
                  </button>
                </div>
              ) : null}
            </>
          )}
          <div className={styles.canvasFootnote}>
            <span>
              {sources.length
                ? `원본 ${sources.length}개 보관 중`
                : cloudScope
                  ? ""
                  : "파일을 열면 브라우저에서 원본을 보관합니다."}
            </span>
            <span>
              {cloudScope
                ? "작업은 계정에 자동 저장됩니다."
                : english
                  ? "작업은 이 브라우저에 저장됩니다."
                  : "새로고침하면 작업 내용이 초기화됩니다."}
            </span>
          </div>
        </div>

        <aside
          className={styles.inspector}
          aria-label="자른 문제 검수"
          // 원본이 없으면 이 칸에 보일 것이 없다 — 빈 흰 칸(좁으면 캔버스 아래 빈 띠)으로 서던 것을 걷었다
          // (원장님 2026-12-08 «정리해도 되는 버튼들 … 한번에»). 칸이 숨으면 캔버스가 폭을 다 쓴다(CSS `:has`).
          hidden={
            step === "review" || (editing && !inspectorOpen) || !currentSource
          }
        >
          <h2 className={styles.srOnly}>문제 검수</h2>
          <div className={styles.inspectorScroll}>
            {step === "crop" && currentSource ? (
              <div className={styles.cropEditTools}>
                <div className={styles.cropEditHeading}>
                  <strong>영역 편집</strong>
                  <span>
                    {pageCrops.length}문제
                    {showFigureWords ? ` · ${pageFigureCount}도형` : ""}
                  </span>
                </div>
                <div
                  className={styles.cropToolButtons}
                  aria-label="영역 편집 도구"
                >
                  {(
                    [
                      ["select", "선택"],
                      ["add-problem", "문제 추가"],
                      ["add-figure", "도형 추가"],
                      ["delete", "삭제"],
                    ] as const
                  ).map(([tool, label]) => (
                    <button
                      type="button"
                      key={tool}
                      aria-pressed={cropTool === tool}
                      disabled={
                        recognizingPage ||
                        !pageReady ||
                        (tool === "add-figure" && !activeCrop)
                      }
                      onClick={() => chooseTool(tool)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className={styles.cropLegend}>
                  <span>문제 영역</span>
                  {showFigureWords && <span>내부 도형</span>}
                  <small>우클릭 · Esc 취소</small>
                </div>
              </div>
            ) : null}
            {/* 영어판은 «해설 없는 N개 생성»만 — 읽기는 쪽 인식이 끝나면 저절로 돈다(③ 의 «전체 디지털화») */}
            {(english ? 0 : unreadCrops.length) > 1 ||
            unsolvedCrops.length > 1 ? (
              <div className={styles.aiBatch} aria-label="대기 문항 AI 처리">
                {!english && unreadCrops.length > 1 ? (
                  <button
                    type="button"
                    disabled={!unreadCrops.length || !studioAi.available}
                    onClick={() =>
                      void studioAi.processCrops(
                        "ocr",
                        unreadCrops.map((crop) => crop.id),
                      )
                    }
                  >
                    미인식 {unreadCrops.length}개 인식
                  </button>
                ) : null}
                {unsolvedCrops.length > 1 ? (
                  <button
                    type="button"
                    disabled={!unsolvedCrops.length || !studioAi.available}
                    title={
                      english
                        ? "검수한 문제 내용으로 해설을 차례로 생성합니다. 도표 문항은 원본 이미지를 같이 보냅니다."
                        : "검수한 문제 내용과 원본 이미지로 해설을 차례로 생성합니다."
                    }
                    onClick={() =>
                      void studioAi.processCrops(
                        "solution",
                        unsolvedCrops.map((crop) => crop.id),
                      )
                    }
                  >
                    해설 없는 {unsolvedCrops.length}개 생성
                  </button>
                ) : null}
              </div>
            ) : null}
            {crops.length ? (
              <div className={styles.cropList} aria-label="자른 문제 목록">
                {crops.map((crop, index) => {
                  const title = crop.english
                    ? studioEnglishTitle(crop.english, true)
                    : `문제 ${String(index + 1).padStart(2, "0")}`;
                  // 영어판은 ④ 로 나갈 방식(읽은 칸이 있어야 텍스트) — 영어 글은 `content` 에 없다
                  const textOut = crop.english
                    ? studioEnglishOutputMode(
                        crop,
                        englishExtractReadOf(crop, englishWork.heads),
                      ).mode === "text"
                    : crop.mode === "text" && crop.content.trim();
                  const detail = `${crop.page}쪽 · ${crop.grade} · ${textOut ? "텍스트" : "이미지"}`;
                  return (
                    <button
                      key={crop.id}
                      type="button"
                      className={styles.cropItem}
                      aria-pressed={activeCropId === crop.id}
                      disabled={studioAi.isPageBusy(crop.sourceId, crop.page)}
                      onClick={() => selectCrop(crop.id)}
                    >
                      <img src={crop.image} alt="" />
                      {/* 좁은 목록에서는 줄바꿈 대신 말줄임 — 전체 글자는 title 로(원장님 2026-09-19). */}
                      <span>
                        <strong title={title}>{title}</strong>
                        <small title={detail}>{detail}</small>
                      </span>
                      {studioAi.isCropBusy?.(crop.id) ? (
                        <span className={styles.draftBadge}>
                          {studioAi.cropJobs?.some(
                            (job) =>
                              job.cropId === crop.id && job.state === "running",
                          )
                            ? "인식 중"
                            : "대기 중"}
                        </span>
                      ) : figurePending.some(
                          (job) => job.cropId === crop.id,
                        ) ? (
                        <span className={styles.draftBadge}>도형 생성 중</span>
                      ) : cartState(crop) !== "pending" ? (
                        // 카드 바닥 표시와 같은 글자·같은 모양(모든 화면 일치).
                        <StudioCartChip state={cartState(crop)} />
                      ) : crop.reviewed ? (
                        <span className={styles.addedBadge}>검수 완료</span>
                      ) : (
                        <span className={styles.draftBadge}>검수 중</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {activeCrop ? (
              <div className={styles.editor}>
                <div className={styles.editorHeading}>
                  <h3>
                    {activeCrop.english
                      ? studioEnglishTitle(activeCrop.english, true)
                      : `문제 ${String(
                          crops.findIndex((crop) => crop.id === activeCropId) +
                            1,
                        ).padStart(2, "0")}`}
                  </h3>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label="선택한 자른 문제 삭제"
                    disabled={recognizingPage}
                    onClick={() => deleteBox(activeCropId)}
                  >
                    <Icon name="trash" width="16" height="16" />
                  </button>
                </div>
                {/* 영어는 도형이 없는 문항에 «내부 도형 0 / 지정한 도형이 없습니다» 묶음을 세우지 않는다(수학은 그대로). */}
                {!english || activeCrop.figures?.length ? (
                  <div
                    className={styles.figureReview}
                    aria-label="내부 도형 검수"
                  >
                    <div className={styles.cropEditHeading}>
                      <strong>
                        내부 도형 {activeCrop.figures?.length ?? 0}
                      </strong>
                      {/* 영어판 — 크롭 그림이 조각을 이어 붙인 한 장이라 그 위에서 찾은 자리를 쪽으로 되돌릴 수 없다.
                          영어 도형은 쪽 인식(«다시 인식»)이 찾고, 모자라면 «도형 추가»로 긋는다 */}
                      {!english && (
                        <button
                          type="button"
                          className={styles.textButton}
                          disabled={
                            studioAi.isCropBusy?.(activeCrop.id) ||
                            !studioAi.available
                          }
                          onClick={() =>
                            void studioAi.processCrops("figures", [
                              activeCropId,
                            ])
                          }
                        >
                          그림 다시 찾기
                        </button>
                      )}
                    </div>
                    {activeCrop.figures?.length ? (
                      <div className={styles.figureList}>
                        {activeCrop.figures.map((figure, index) => (
                          <div key={figure.id}>
                            <button
                              type="button"
                              aria-pressed={selectedBoxId === figure.id}
                              disabled={recognizingPage}
                              onClick={() => {
                                // 영어 도형은 제 본문 조각이 있는 쪽으로
                                const at = english
                                  ? studioEnglishFigurePart(activeCrop, figure)
                                  : activeCrop;
                                if (
                                  at &&
                                  (at.sourceId !== sourceId ||
                                    at.page !== pageNumber)
                                )
                                  chooseSource(at.sourceId, at.page);
                                setStep("crop");
                                setCropTool("select");
                                setSelectedBoxId(figure.id);
                              }}
                            >
                              <img src={figure.image} alt="" />
                              {studioFigureLabel(
                                studioFigureOwner(crops, activeCropIndex),
                                index,
                              )}
                            </button>
                            <button
                              type="button"
                              aria-label={`${studioFigureLabel(studioFigureOwner(crops, activeCropIndex), index)} 삭제`}
                              disabled={recognizingPage}
                              onClick={() => deleteBox(figure.id)}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className={styles.figureEmpty}>
                        지정한 도형이 없습니다
                      </span>
                    )}
                  </div>
                ) : null}
                <label className={styles.compactType}>
                  문제 유형
                  <select
                    value={activeCrop.questionType ?? ""}
                    onChange={(event) =>
                      updateCrop({
                        questionType: (event.target.value ||
                          undefined) as StudioCrop["questionType"],
                      })
                    }
                  >
                    <option value="">유형 미확인</option>
                    {Object.entries(STUDIO_QUESTION_TYPES).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <div className={styles.cropPreview}>
                  <img src={activeCrop.image} alt="검수할 자른 원본 문제" />
                </div>
              </div>
            ) : currentSource ? (
              <StudioPageEmpty
                job={currentPageJob}
                page={pageNumber}
                onAdd={() => chooseTool("add-problem")}
                onRetry={() => recognizeSource(false)}
                canRetry={studioAi.available}
              />
            ) : null}
          </div>
        </aside>
        {/*
          담은 문항 목록 — 안 D(원장님 2026-09-21 확정). 바닥 막대에서 위로 펼친다(문제은행이 좁을 때
          쓰는 바구니와 같은 결). 시험지 전체를 보이고(문제은행에서 담은 것까지, 출처 표시), 뺀 줄은
          흐리게 남아 «다시 담기»로 제자리에 돌린다 — 편집창 확대 중에도 닿는 되돌리기다.
        */}
        {cartOpen && step !== "crop" && (
          <StudioCartPanel
            id={cartPanelId}
            crops={crops}
            picked={cart.picked}
            removed={cart.removed}
            canExport={canExport}
            stateOf={english ? cartState : undefined}
            onJump={(id) => {
              setCartOpen(false);
              setStep("review");
              armEnglishReads();
              selectCrop(id);
            }}
            onRemove={removeFromCart}
            onRemoveAll={removeAllFromStudioCart}
            onRestore={restoreToCartFromStudio}
            onClose={(returnFocus) => {
              setCartOpen(false);
              if (returnFocus) cartToggle.current?.focus();
            }}
            onExport={() => {
              if (compositionBlocked) return;
              setCartOpen(false);
              addProblems(true);
            }}
          />
        )}
      </div>
      {active && figureCrop && editedFigure && (
        <Suspense
          fallback={
            <WorkProgress label="도형 편집기 여는 중" variant="inline" />
          }
        >
          <StudioFigureEditor
            image={editedFigure.image}
            originalImage={editedFigure.originalImage}
            initialSvg={editedFigure.svg}
            index={editedFigureIndex}
            label={studioFigureLabel(
              studioFigureOwner(crops, crops.indexOf(figureCrop)),
              editedFigureIndex,
            )}
            onClose={() => setFigureEditor(null)}
            onSave={({ svg, dataUrl, originalImage }) => {
              if (figureEditor?.onApply) {
                figureEditor.onApply({
                  ...editedFigure,
                  svg,
                  image: dataUrl,
                  originalImage,
                  spec: undefined,
                  engine: undefined,
                  figureReview: undefined,
                });
                return;
              }
              setCrops((previous) =>
                previous.map((crop) =>
                  crop.id === figureCrop.id
                    ? {
                        ...crop,
                        figures: crop.figures?.map((figure) =>
                          figure.id === editedFigure.id
                            ? {
                                ...figure,
                                svg,
                                image: dataUrl,
                                originalImage,
                                spec: undefined,
                                engine: undefined,
                                figureReview: undefined,
                              }
                            : figure,
                        ),
                        mode:
                          crop.content.trim() && !crop.modeManual
                            ? "text"
                            : crop.mode,
                        reviewed: false,
                        revision: (crop.revision ?? 0) + 1,
                      }
                    : crop,
                ),
              );
            }}
            onRedraw={
              studioAi.figureAvailable
                ? async ({ originalImage, svg, instructions, signal }) => {
                    // 대기열 맨 앞으로 — 일괄 생성이 도는 동안 바로 보내면 서버가 429 로 거절한다
                    const response = await studioAi.runInteractive(
                      {
                        action: "figure-redraw",
                        imageDataUrl: originalImage,
                        svg,
                        content:
                          instructions.trim() ||
                          (figureCrop.english
                            ? "원본의 인쇄된 도표 · 그림을 정확하게 다시 그려 주세요. 손글씨와 채점 표시는 제외하고 글자와 수치를 그대로 보존하세요."
                            : "원본의 인쇄된 도형을 정확하게 다시 그려 주세요. 손글씨와 채점 표시는 제외하고 수학 기호와 조건을 보존하세요."),
                        grade: figureCrop.grade,
                      },
                      signal,
                    );
                    if (!response.result.svg)
                      throw new Error(
                        "도형 응답이 비어 있습니다. 다시 시도해 주세요.",
                      );
                    return {
                      svg: response.result.svg,
                      warnings: response.result.warnings,
                    };
                  }
                : undefined
            }
            onEdit={
              studioAi.figureAvailable
                ? async ({ imageDataUrl, figure, instructions, signal }) => {
                    const response = await studioAi.runInteractive(
                      {
                        action: "figure-edit",
                        imageDataUrl,
                        figure,
                        content: instructions,
                        grade: figureCrop.grade,
                      },
                      signal,
                    );
                    if (!response.result.edits?.length)
                      throw new Error(
                        "수정 명령을 받지 못했습니다. 다시 시도해 주세요.",
                      );
                    return {
                      edits: response.result.edits,
                      warnings: response.result.warnings,
                    };
                  }
                : undefined
            }
          />
        </Suspense>
      )}
      <footer
        hidden={step === "order"}
        className={styles.actionBar}
        aria-label="문제 제작 주요 작업"
      >
        {saveDialog}
        {/*
          아래 줄 정리(원장님 2026-12-08 «필요한 버튼, 중복 버튼, 정리해도 되는 버튼들, 줄바꿈 수정 등 한번에»):
          원본이 없는 처음 자리에는 누를 수 없는 단추 넷(저장 · 담은 문항 0 · 시험지에 담기 · 내보내기)과
          가운데 «자료를 가져오세요»를 되풀이하는 안내 줄이 섰다 — 저장 상태 하나만 남긴다.
          검수 단계의 «N문항 검수 완료»는 위 도구 줄에 같은 수가 있어 여기서는 뺀다.
        */}
        {cloudScope && sources.length > 0 && (
          <button onClick={saveLibrary} disabled={busy}>
            {workspaceLibraryLabel(branchId)}에 저장
          </button>
        )}
        <span role="status" aria-label="문제 추출 저장 상태">
          {cloudScope && sessionStatus === "저장됨"
            ? sources.length
              ? "계정에 저장됨"
              : "작업 준비 완료"
            : sessionStatus}
        </span>
        {cloudScope &&
          (sessionStatus === "저장 실패" || sessionStatus === "복원 실패") && (
            <button
              onClick={() => {
                if (storageReady.current)
                  setStorageVersion((version) => version + 1);
                else {
                  setRestoring(true);
                  setLoadAttempt((attempt) => attempt + 1);
                }
              }}
            >
              다시 시도
            </button>
          )}
        <div className={styles.selectionAction}>
          {step === "crop" &&
          currentSource &&
          (selection ||
            cropTool === "add-problem" ||
            cropTool === "add-figure" ||
            recognizingPage) ? (
            <>
              <div className={styles.selectionStatus}>
                <strong>
                  {recognizingPage
                    ? studioWorkName("pages").running
                    : validSelection
                      ? "선택 영역"
                      : cropTool === "add-figure"
                        ? "도형 영역 지정"
                        : "영역 선택 대기"}
                </strong>
                <span>
                  {recognizingPage
                    ? "완료 후 영역을 선택할 수 있습니다"
                    : selection && readyToCrop
                      ? `${readyToCrop.width} × ${readyToCrop.height} px`
                      : "드래그하면 추가 · 우클릭으로 취소"}
                </span>
              </div>
              <button
                type="button"
                className={styles.primaryButton}
                disabled={!validSelection || recognizingPage}
                onClick={() => saveCrop()}
              >
                <Icon name="crop" />
                {cropTool === "add-figure"
                  ? "도형 영역 저장"
                  : "선택 영역 자르기"}
              </button>
              <button
                type="button"
                className={styles.coordinateToggle}
                aria-expanded={coordinatesOpen}
                onClick={() => setCoordinatesOpen((value) => !value)}
                disabled={!selection || recognizingPage}
              >
                {coordinatesOpen ? "좌표 접기" : "세부 좌표"}
              </button>
            </>
          ) : step === "crop" && currentSource ? (
            <>
              <div className={styles.selectionStatus}>
                <strong>
                  {pageNumber}쪽 · {pageCrops.length}문제
                </strong>
                <span>
                  {pageInspected
                    ? "영역 확인 완료"
                    : cropTool === "delete"
                      ? "삭제할 영역을 클릭하세요"
                      : "박스 이동 · 모서리로 크기 조절"}
                </span>
              </div>
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={!pageCrops.length || !pageReady || recognizingPage}
                onClick={inspectPage}
              >
                {currentPageIndex < livePages.length - 1
                  ? "영역 확인 · 다음 쪽"
                  : "영역 확인 · 문항 검수"}
              </button>
            </>
          ) : crops.length ? (
            <div className={styles.selectionStatus}>
              <strong>자른 문제 {crops.length}문항</strong>
              <span>
                {[
                  step !== "review" && `${reviewedCount}문항 검수 완료`,
                  ...(english && !canExport
                    ? []
                    : [
                        `이 원본 ${pickedHereCount}문항 담음`,
                        `${pendingCount}문항 추가 예정`,
                      ]),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
          ) : null}
        </div>
        <div className={styles.outputActions}>
          {step === "crop" ? (
            <>
              {studioAi.running && remainingLabel ? (
                <span className={styles.buttonHint}>{remainingLabel} 남음</span>
              ) : null}
              <button
                type="button"
                className={styles.primaryButton}
                disabled={!crops.length || recognizingPage || studioAi.running}
                title={
                  studioAi.running
                    ? "자동 인식이 끝나면 넘어갈 수 있습니다. 도형 생성은 다음 단계에서 시작합니다."
                    : undefined
                }
                onClick={
                  english
                    ? () => {
                        armEnglishReads();
                        setStep("review");
                      }
                    : digitizeAll
                }
              >
                다음: OCR · 디지털화 <Icon name="arrow" />
              </button>
            </>
          ) : (english && !canExport) ||
            (!crops.length &&
              !cart.picked.length &&
              !cart.removed.length) ? null : (
            <>
              {/* 시험지 전체의 담은 수 — 1280px 에서 위 «M문항 담음» 줄이 숨어도 개수가 여기 남는다. */}
              <button
                ref={cartToggle}
                type="button"
                className={styles.secondaryButton}
                aria-expanded={cartOpen}
                aria-controls={cartPanelId}
                disabled={!cart.picked.length && !cart.removed.length}
                title={
                  studioCartToggleReason({
                    picked: cart.picked.length,
                    removed: cart.removed.length,
                  }) ?? undefined
                }
                onClick={() => setCartOpen((value) => !value)}
              >
                담은 문항 <b>{cart.picked.length}</b>{" "}
                <span aria-hidden="true">{cartOpen ? "▾" : "▴"}</span>
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={!pendingCount || compositionBlocked}
                title={studioAddReason(composeState) ?? undefined}
                onClick={() => addProblems()}
              >
                <Icon name="plus" />
                {/* 뺀 것만 남았으면 «담을 문항 없음», 다 담겼으면 «모두 담았습니다»(`studioCartAddLabel`). */}
                {studioCartAddLabel(crops, cart.picked, cart.removed)}
              </button>
              {canExport && (
                <button
                  type="button"
                  className={styles.primaryButton}
                  disabled={
                    !(cart.picked.length + pendingCount) || compositionBlocked
                  }
                  title={
                    studioExportReason(composeState) ??
                    (pendingCount
                      ? `추출 ${pendingCount}문항을 추가합니다. 현재 시험지 ${cart.picked.length}문항은 유지됩니다.`
                      : `현재 시험지 ${cart.picked.length}문항을 구성합니다.`)
                  }
                  onClick={() => addProblems(true)}
                >
                  {pendingCount ? "담고 내보내기" : "내보내기"}{" "}
                  <Icon name="arrow" width="18" height="18" />
                </button>
              )}
            </>
          )}
        </div>
      </footer>
      <dialog
        ref={restartDialog}
        className={styles.restartDialog}
        aria-labelledby={restartTitleId}
        aria-describedby={restartDescriptionId}
        onCancel={(event) => {
          event.preventDefault();
          setRestartOpen(false);
        }}
        onClose={() => {
          requestAnimationFrame(() => {
            if (
              !active ||
              !studio.current ||
              studio.current.closest("[hidden], [inert]") ||
              document.querySelector("dialog[open]")
            )
              return;
            // 띠가 네 단계에 다 서므로 「새로 시작」 단추는 늘 있다(안 A) — 대역이 필요 없다.
            restartButton.current?.focus({ preventScroll: true });
          });
        }}
      >
        <h2 id={restartTitleId}>새로 시작할까요?</h2>
        <p id={restartDescriptionId}>
          원본과 자른 문제, 검수 내용을 지웁니다.
          {(!english || canExport) && (
            <>
              <br />
              이미 내 시험지에 담은 문항은 유지됩니다.
            </>
          )}
        </p>
        <div className={styles.restartActions}>
          <button
            ref={cancelRestartButton}
            type="button"
            className={styles.secondaryButton}
            onClick={() => setRestartOpen(false)}
          >
            취소
          </button>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={startOver}
          >
            새로 시작
          </button>
        </div>
      </dialog>
    </section>
  );
}
