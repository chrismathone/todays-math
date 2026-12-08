"use client";
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import StudioStepBar, { type StudioStepNavigation } from "./StudioStepBar";
import WorkProgress from "./WorkProgress";
import {
  PrintOptionsPanel,
  type PrintOptionsSlots,
} from "./print/PrintOptionsPanel";
import { WorksheetPrint } from "./print/WorksheetPrint";
import {
  DEFAULT_PRINT_META,
  DEFAULT_PRINT_OPTIONS,
  type PrintMeta,
  type PrintOptions,
} from "./print/types";
import Icon from "./WorkspaceIcon";
import type { StudioProblem } from "./types";
import {
  WORKSPACE_MENUS,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import {
  dropOffset,
  isSourceOrdered,
  sortBySourceOrder,
  worksheetRowLabel,
} from "./worksheetOrder";
import s from "./WorksheetEditor.module.css";
import { useBuilderScrollFrame } from "../exam-builder/useBuilderScrollFrame";
import { arithmeticOutputGroups } from "@/lib/arithmeticOutputLayout";
import { MathText } from "@/components/math/MathText";
import { arithmeticTypeTitle } from "@/lib/arithmetic-v2/presentation/text";
import type { SheetTag } from "@/contracts/sheetTag.contract";
interface Props {
  /** Opt in only from the exam builder; other editors keep their layout. */
  builderScrollFrame?: boolean;
  /** Existing draft/presentation tag, rendered without adding it to printMeta storage. */
  sheetTag?: SheetTag | null;
  /** 서식 설정 탭의 덧붙임(W6 내 양식 · W7 제목 추천 · W8 태그) — 그 화면이 꽂는다. */
  settingsSlots?: PrintOptionsSlots;
  /** Arithmetic output has a key only, with no solution pages. */
  answersOnly?: boolean;
  /** 정답이 없는 지면(오늘 영어 «문제 추출») — 서식 설정에 «정답 · 해설» 칸이 없다. */
  noAnswerKey?: boolean;
  /** Saved retry plans preserve both designated slots and cannot add, remove, or reorder. */
  fixedComposition?: boolean;
  /** Read-only plans have no workspace draft storage actions. */
  draftActions?: boolean;
  /** Subject-specific acknowledgement/revision/content guard, for every output path. */
  beforeOutput?: (kind: "print" | "pdf" | "hwpx") => Promise<void>;
  outputNotice?: ReactNode;
  headerTitle?: string;
  stepNavigation?: StudioStepNavigation;
  libraryLabel?: string;
  cloudSaveStatus?: string;
  allowedMenus?: WorkspaceMenu[];
  selected: StudioProblem[];
  title: string;
  columns: number;
  answers: boolean;
  savedAt: string;
  printOptions?: PrintOptions;
  printMeta?: PrintMeta;
  setPrintOptions?: (patch: Partial<PrintOptions>) => void;
  setPrintMeta?: (patch: Partial<PrintMeta>) => void;
  setTitle: (value: string) => void;
  setColumns: (value: number) => void;
  setAnswers: (value: boolean) => void;
  save: () => void;
  /** «저장한 작업 불러오기» — 없으면 단추를 세우지 않는다(영어 «내 시험지» 메뉴가 없는 계정의 영어 ④). */
  restore?: () => void;
  /** «작업 파일 내보내기» — 없으면 단추를 세우지 않는다(영어 ④ 는 작업 파일 길이 없다). */
  download?: () => void;
  toggle: (problem: StudioProblem) => void;
  /**
   * `index` 의 문항을 `direction` 칸 옮긴다 — 사이 문항은 한 칸씩 밀린다(`moveWorksheetItem`).
   * ↑ ↓ 단추 · 손잡이의 Alt+↑ ↓ 는 ±1, 끌어 놓기는 놓은 자리까지의 칸 수를 넘긴다(원장님 2026-12-08).
   */
  move: (index: number, direction: number) => void;
  /** 「순서 초기화」가 세운 차례를 통째로 적용한다 — 되돌리기는 부모가 맡는다. */
  reorder: (next: StudioProblem[]) => void;
  navigate: (view: "bank" | "studio") => void;
  /**
   * 작업실의 자른 문제 수 — 「OCR · 디지털화」 탭의 배지이자 눌림 조건(안 A, 2026-09-21).
   * 작업실이 아직 안 떠 있으면 0 으로 온다. 그때 그 탭은 흐리고, 「원본 가져오기」로 들어가면
   * 작업실이 되살아나 다시 열린다 — 막힌 길은 아니고 한 번 더 누르는 길이다.
   */
  cropCount?: number;
  /** 단계 탭 — 작업실의 그 단계로 간다. 전에 있던 「이전 검토 단계」가 하던 일이다. */
  onGoToStep?: (step: "upload" | "crop" | "review") => void;
  onImportFiles?: () => void;
  onEditSource?: (problem: StudioProblem) => void;
  /**
   * 줄마다 «원본 편집»을 끄는 까닭 — 있으면 단추를 끄고 `title` 로 알린다(`studioButtonReasons`). 영어 ④ 가 지금 열린
   * 작업에 없는 문항을 거른다(2026-12-08). 안 넘기면 수학 그대로 다 켜진다.
   */
  editSourceReason?: (problem: StudioProblem) => string | null;
}
export default function WorksheetEditor({
  builderScrollFrame = false,
  sheetTag,
  settingsSlots,
  answersOnly = false,
  noAnswerKey = false,
  fixedComposition = false,
  draftActions = true,
  beforeOutput,
  outputNotice,
  headerTitle,
  stepNavigation,
  selected,
  title,
  columns,
  answers,
  savedAt,
  cloudSaveStatus,
  libraryLabel,
  printOptions,
  printMeta,
  setPrintOptions,
  setPrintMeta,
  setTitle,
  setColumns,
  setAnswers,
  save,
  restore,
  download,
  toggle,
  move,
  reorder,
  navigate,
  cropCount,
  onGoToStep,
  onImportFiles,
  onEditSource,
  editSourceReason,
  allowedMenus = WORKSPACE_MENUS.map((menu) => menu.id),
}: Props) {
  const can = (menu: WorkspaceMenu) => allowedMenus.includes(menu);
  const editorRef = useRef<HTMLElement>(null);
  const { rootRef, bandRef } = useBuilderScrollFrame(
    "output",
    builderScrollFrame,
  );
  const [exportProgress, setExportProgress] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const outputBusy = useRef(false);
  const orderListRef = useRef<HTMLOListElement>(null);
  const addFromBankRef = useRef<HTMLButtonElement>(null);
  const removedIndexRef = useRef<number | null>(null);
  const [tab, setTab] = useState<"settings" | "order">("settings");
  /*
   * 「문제 순서」 끌어 옮기기 — ① «쪽 순서»(`StudioPageOrderStep`)와 같은 방식이다(원장님 2026-12-08
   * «문제 순서를 드래그드랍으로 이동 가능하게»): HTML 끌어 놓기로 끌고, 대상 행의 반을 넘었나로 앞 · 뒤를 가르고,
   * 제자리 틈이면 놓을 자리를 그리지 않는다. 놓으면 ↑ ↓ 와 같은 `move` 를 부른다 — 미리보기 · 저장 · 「순서 초기화」가
   * 그 길을 그대로 따라온다. 끄는 것은 행 앞의 손잡이 하나다(D-30 — 잡는 손 커서도 거기에만).
   */
  const dragIdRef = useRef<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<{
    target: string;
    edge: "before" | "after";
  } | null>(null);
  // 「순서 초기화」는 이미 원본 차례이면 할 일이 없다 — 그때는 흐리게 둔다.
  const sourceOrdered = isSourceOrdered(selected);
  const arithmeticRounds = useMemo(
    () =>
      selected.length > 0 && selected.every((problem) => problem.arithmetic)
        ? arithmeticOutputGroups(selected)
        : null,
    [selected],
  );
  // Archived concept callers still work; the live workspace persists through its draft store.
  const [localOptions, setLocalOptions] = useState(() => ({
    ...DEFAULT_PRINT_OPTIONS,
    columns: columns === 1 ? (1 as const) : (2 as const),
    showAnswers: answers,
  }));
  const [localMeta, setLocalMeta] = useState(() => ({ ...DEFAULT_PRINT_META }));
  const options = printOptions ?? localOptions;
  const meta = useMemo(
    () => ({ ...(printMeta ?? localMeta), sheetTag: sheetTag ?? undefined }),
    [printMeta, localMeta, sheetTag],
  );
  const [prepared, setPrepared] = useState<{
    selected: StudioProblem[];
    title: string;
    options: PrintOptions;
    meta: PrintMeta;
  } | null>(null);
  // Readiness belongs to this exact draft. A previous layout must not leave
  // print enabled during the first render after a formatting or content change.
  const printReady =
    prepared?.selected === selected &&
    prepared.title === title &&
    prepared.options === options &&
    prepared.meta === meta;
  const currentOutput = useRef({
    selected,
    title,
    options,
    meta,
    printReady,
    beforeOutput,
  });
  useLayoutEffect(() => {
    currentOutput.current = {
      selected,
      title,
      options,
      meta,
      printReady,
      beforeOutput,
    };
  });
  async function preflight(kind: "print" | "pdf" | "hwpx") {
    const snapshot = currentOutput.current;
    await beforeOutput?.(kind);
    const current = currentOutput.current;
    if (
      !editorRef.current ||
      !current.printReady ||
      snapshot.selected !== current.selected ||
      snapshot.title !== current.title ||
      snapshot.options !== current.options ||
      snapshot.beforeOutput !== current.beforeOutput ||
      snapshot.meta !== current.meta
    )
      throw new Error(
        "시험지 구성이 변경되었습니다. 미리보기가 준비되면 다시 출력해 주세요.",
      );
  }
  async function printDocument() {
    if (!printReady || outputBusy.current) return;
    outputBusy.current = true;
    setExporting(true);
    setExportError("");
    try {
      await preflight("print");
      window.print();
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "인쇄 전 확인에 실패했습니다.",
      );
    } finally {
      outputBusy.current = false;
      setExporting(false);
    }
  }
  const setPrintReady = useCallback(
    (ready: boolean) =>
      setPrepared(ready ? { selected, title, options, meta } : null),
    [selected, title, options, meta],
  );
  function updateOptions(patch: Partial<PrintOptions>) {
    if (setPrintOptions) setPrintOptions(patch);
    else {
      setLocalOptions((previous) => ({ ...previous, ...patch }));
      if (patch.columns) setColumns(patch.columns);
      if (patch.showAnswers !== undefined) setAnswers(patch.showAnswers);
    }
  }
  function updateMeta(patch: Partial<PrintMeta>) {
    if (setPrintMeta) setPrintMeta(patch);
    else setLocalMeta((previous) => ({ ...previous, ...patch }));
  }

  useLayoutEffect(() => {
    if (removedIndexRef.current === null) return;
    const index = Math.min(removedIndexRef.current, selected.length - 1);
    const nextButton =
      orderListRef.current?.children[index]?.querySelector<HTMLButtonElement>(
        "button:last-child",
      );
    (nextButton || addFromBankRef.current)?.focus({ preventScroll: true });
    removedIndexRef.current = null;
  }, [selected]);

  function clearDrag() {
    dragIdRef.current = null;
    setDragging(null);
    setDrop(null);
  }
  /** 이 행 위에 놓으면 어디로 가나 — 제자리 틈이거나 목록 밖에서 끌려 온 것이면 `null`. */
  function dropTarget(event: DragEvent<HTMLElement>, index: number) {
    const moving = dragIdRef.current;
    const from = moving
      ? selected.findIndex((problem) => problem.id === moving)
      : -1;
    if (from < 0) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2;
    const offset = dropOffset(from, index, after);
    return offset === null
      ? null
      : {
          from,
          offset,
          edge: after ? ("after" as const) : ("before" as const),
        };
  }
  function rowDragProps(problem: StudioProblem, index: number) {
    return {
      "data-dragging": dragging === problem.id || undefined,
      "data-drop": drop?.target === problem.id ? drop.edge : undefined,
      onDragOver: (event: DragEvent<HTMLLIElement>) => {
        const next = dropTarget(event, index);
        if (drop?.target !== problem.id || drop.edge !== next?.edge)
          setDrop(next ? { target: problem.id, edge: next.edge } : null);
        if (!next) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      },
      onDrop: (event: DragEvent<HTMLLIElement>) => {
        const next = dropTarget(event, index);
        if (next) {
          event.preventDefault();
          move(next.from, next.offset);
        }
        clearDrag();
      },
      onDragLeave: (event: DragEvent<HTMLLIElement>) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        )
          setDrop((current) =>
            current?.target === problem.id ? null : current,
          );
      },
    };
  }
  function handleDragStart(
    event: DragEvent<HTMLButtonElement>,
    problem: StudioProblem,
  ) {
    dragIdRef.current = problem.id;
    setDragging(problem.id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", problem.id);
    const row = event.currentTarget.closest("li");
    if (row) event.dataTransfer.setDragImage(row, 16, 16);
  }
  /** 키보드로 옮기기 — 손잡이에서 Alt+↑ ↓(① «쪽 순서»의 Alt+← → 와 같은 짝). */
  function handleKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (
      !event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.nativeEvent.isComposing ||
      (event.key !== "ArrowUp" && event.key !== "ArrowDown")
    )
      return;
    event.preventDefault();
    const direction = event.key === "ArrowUp" ? -1 : 1;
    if (index + direction < 0 || index + direction >= selected.length) return;
    move(index, direction);
  }

  function removeProblem(problem: StudioProblem, index: number) {
    // The parent still owns draft changes and undo; restore keyboard focus after
    // the active row is removed, including the transition to an empty worksheet.
    removedIndexRef.current = index;
    toggle(problem);
  }

  async function exportDocument(kind: "hwpx" | "pdf") {
    const document = editorRef.current?.querySelector<HTMLElement>(
      "[data-mathgen-document]",
    );
    if (!document || !printReady || outputBusy.current) return;
    outputBusy.current = true;
    setExporting(true);
    setExportError("");
    setExportProgress(`${kind.toUpperCase()} 문서를 준비하고 있습니다…`);
    try {
      await preflight(kind);
      const { exportPreviewHwpx, downloadExport } =
        await import("@/lib/export/hwpxClient");
      const blob =
        kind === "hwpx"
          ? await exportPreviewHwpx(document, title, (current, total) =>
              setExportProgress(`HWPX 문서 구성 ${current}/${total}쪽…`),
            )
          : await (
              await import("@/lib/export/pdfClient")
            ).exportPreviewPdf(document, title);
      downloadExport(blob, `${title || "시험지"}.${kind}`);
      setExportProgress(`${kind.toUpperCase()} 파일을 내려받았습니다.`);
    } catch (error) {
      setExportProgress("");
      setExportError(
        error instanceof Error ? error.message : "파일 생성에 실패했습니다.",
      );
    } finally {
      outputBusy.current = false;
      setExporting(false);
    }
  }

  return (
    <main
      className={`${s.exportContent} ${builderScrollFrame ? s.builderFrame : ""}`}
      ref={(node) => {
        editorRef.current = node;
        rootRef.current = node;
      }}
    >
      {/*
        자료 제작 네 단계의 제목 줄 — 작업실과 **같은 띠**다(원장님 2026-09-21 안 A 확정).
        전에 있던 큰 제목 「시험지 구성하기」·설명 줄과 「이전 검토 단계」 단추는 없앴다 —
        탭 「OCR · 디지털화」가 그 일을 한다. 되살리지 말 것.
        앞 세 탭은 셈이 아니라 «자료 제작을 쓸 수 있는 계정인가»로 막는다 — 여기서는 작업실의
        셈을 모를 수 있고(작업실이 아직 안 떴다), 셈으로 막으면 돌아가는 길이 막힌다.
      */}
      <StudioStepBar
        barRef={bandRef}
        headerTitle={headerTitle}
        stepNavigation={stepNavigation}
        step="export"
        cropCount={cropCount}
        pickedCount={selected.length}
        canCrop={can("studio")}
        canReview={can("studio")}
        canStudio={can("studio") && Boolean(onGoToStep)}
        canExport
        onStep={(next) => {
          if (next === "export") return;
          onGoToStep?.(next === "order" ? "crop" : next);
        }}
      >
        {draftActions && (
          <button
            className={s.secondaryButton}
            onClick={save}
            disabled={!selected.length}
          >
            <Icon name="save" size={18} />{" "}
            {libraryLabel ? `${libraryLabel}에 저장` : "작업 저장"}
          </button>
        )}
        <button
          className={s.primaryButton}
          disabled={!selected.length || !printReady || exporting}
          aria-busy={selected.length > 0 && !printReady}
          onClick={() => void printDocument()}
        >
          {selected.length > 0 && !printReady ? (
            <WorkProgress variant="inline" label="인쇄 준비 중…" />
          ) : (
            <>
              <Icon name="print" size={18} />
              인쇄 / PDF 저장
            </>
          )}
        </button>
        <button
          className={s.secondaryButton}
          disabled={!selected.length || !printReady || exporting}
          onClick={() => void exportDocument("hwpx")}
        >
          HWPX 내보내기
        </button>
        <button
          className={s.secondaryButton}
          disabled={!selected.length || !printReady || exporting}
          onClick={() => void exportDocument("pdf")}
        >
          PDF 내려받기
        </button>
      </StudioStepBar>
      {outputNotice}
      {(exportProgress || exportError) && (
        <div className={s.exportNotification} data-error={Boolean(exportError)}>
          {exportError ? (
            <p role="alert">{exportError}</p>
          ) : (
            <p role="status" aria-live="polite">
              {exportProgress}
            </p>
          )}
          <button
            type="button"
            aria-label="내보내기 알림 닫기"
            onClick={() => {
              setExportProgress("");
              setExportError("");
            }}
          >
            <Icon name="close" size={17} />
          </button>
        </div>
      )}
      {!selected.length ? (
        <div className={s.emptyExport}>
          <h2>시험지에 문제를 담아 주세요</h2>
          <p>
            {can("bank") || can("studio")
              ? "문제은행에서 고르거나 내 자료를 가져오세요."
              : "저장한 작업 파일을 불러와 시험지를 편집할 수 있어요."}
          </p>
          <div>
            {can("bank") && (
              <button
                className={s.primaryButton}
                ref={addFromBankRef}
                onClick={() => navigate("bank")}
              >
                문제은행에서 담기 <Icon name="arrow" size={18} />
              </button>
            )}
            {can("studio") && (
              <button
                className={s.secondaryButton}
                onClick={onImportFiles ?? (() => navigate("studio"))}
              >
                자료 가져오기
              </button>
            )}
          </div>
          {draftActions && restore && (
            <button className={s.textButton} onClick={restore}>
              저장한 작업 불러오기
            </button>
          )}
        </div>
      ) : (
        <div
          className={s.exportGrid}
          data-output-layout={builderScrollFrame ? "" : undefined}
        >
          <aside className={s.exportInspector} aria-label="시험지 설정">
            <div
              className={s.inspectorTabs}
              role="tablist"
              aria-label="시험지 편집 도구"
              onKeyDown={(event) => {
                if (
                  !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                    event.key,
                  )
                )
                  return;
                event.preventDefault();
                const next =
                  event.key === "Home"
                    ? "settings"
                    : event.key === "End"
                      ? "order"
                      : tab === "settings"
                        ? "order"
                        : "settings";
                setTab(next);
                event.currentTarget
                  .querySelector<HTMLButtonElement>(`#worksheet-${next}-tab`)
                  ?.focus();
              }}
            >
              <button
                role="tab"
                id="worksheet-settings-tab"
                aria-selected={tab === "settings"}
                tabIndex={tab === "settings" ? 0 : -1}
                aria-controls="worksheet-settings-panel"
                onClick={() => setTab("settings")}
              >
                서식 설정
              </button>
              <button
                role="tab"
                id="worksheet-order-tab"
                aria-selected={tab === "order"}
                tabIndex={tab === "order" ? 0 : -1}
                aria-controls="worksheet-order-panel"
                onClick={() => setTab("order")}
              >
                {arithmeticRounds ? "유형별 구성" : "문제 순서"} ·{" "}
                {selected.length}
              </button>
            </div>
            <button
              className={s.previewJump}
              onClick={() => {
                const preview = document.getElementById("worksheet-preview");
                preview?.scrollIntoView({ block: "start" });
                preview?.focus({ preventScroll: true });
              }}
            >
              미리보기 보기 ↓
            </button>
            <div
              id="worksheet-settings-panel"
              role="tabpanel"
              aria-labelledby="worksheet-settings-tab"
              hidden={tab !== "settings"}
              className={s.settingsPanel}
            >
              <PrintOptionsPanel
                answersOnly={answersOnly}
                noAnswerKey={noAnswerKey}
                englishTextFlow={selected.some(
                  (problem) => problem.englishExtract?.mode === "text",
                )}
                groupedArithmetic={Boolean(arithmeticRounds)}
                title={title}
                setTitle={setTitle}
                options={options}
                meta={meta}
                onOptions={updateOptions}
                onMeta={updateMeta}
                slots={settingsSlots}
              />
            </div>
            <div
              id="worksheet-order-panel"
              role="tabpanel"
              aria-labelledby="worksheet-order-tab"
              hidden={tab !== "order"}
              className={s.orderPanel}
            >
              <div className={s.orderHeading}>
                <h3>{arithmeticRounds ? "유형별 구성" : "문제 순서"}</h3>
                <span>{selected.length}문항</span>
                {!fixedComposition && !arithmeticRounds && (
                  <button
                    type="button"
                    className={`${s.secondaryButton} ${s.orderReset}`}
                    disabled={sourceOrdered}
                    onClick={() => reorder(sortBySourceOrder(selected))}
                  >
                    순서 초기화
                  </button>
                )}
              </div>
              {arithmeticRounds ? (
                <div className={s.composition}>
                  {arithmeticRounds.map((round) => (
                    <section
                      key={round.round}
                      aria-label={`${round.round}회차 구성`}
                    >
                      <header>
                        <h4>{round.round}회차</h4>
                        <span>
                          {round.groups.length}개 유형 묶음 · {round.count}문항
                        </span>
                      </header>
                      <ul>
                        {round.groups.map((group) => (
                          <li key={group.problems[0].id}>
                            <strong>
                              <MathText
                                text={arithmeticTypeTitle(group.title)}
                              />
                            </strong>
                            <span>{group.problems.length}문항</span>
                            <small>
                              {group.problems[0].arithmetic?.number}
                              {group.problems.length > 1
                                ? `–${group.problems.at(-1)?.arithmetic?.number}`
                                : ""}
                              번
                            </small>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              ) : (
                <ol className={s.orderList} ref={orderListRef}>
                  {selected.map((p, i) => {
                    const row = worksheetRowLabel(p);
                    // 한 행: 손잡이 · 번호 · 이름 · 부가 정보(흐린 글자, 좁으면 말줄임) · 단추(원장님 2026-12-08
                    // «너무 카드가 거대하다. 한 행으로 해도 충분할 듯»)
                    return (
                      <li
                        key={p.id}
                        {...(fixedComposition ? {} : rowDragProps(p, i))}
                      >
                        {!fixedComposition && (
                          <button
                            type="button"
                            className={s.orderHandle}
                            draggable
                            aria-label={`${i + 1}번 문제 끌어서 옮기기`}
                            title="끌어서 옮기기 · Alt+↑ ↓"
                            onDragStart={(event) => handleDragStart(event, p)}
                            onDragEnd={clearDrag}
                            onKeyDown={(event) => handleKeys(event, i)}
                          >
                            <span aria-hidden="true">⠿</span>
                          </button>
                        )}
                        <span className={s.orderNumber}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <strong title={row.title}>{row.text}</strong>
                        <small>
                          {p.grade ? `${p.grade} · ` : ""}
                          {p.difficulty || "내 자료"}
                        </small>
                        {!fixedComposition && (
                          <div className={s.orderActions}>
                            {can("studio") && p.studioCrop && onEditSource && (
                              <button
                                type="button"
                                className={`${s.secondaryButton} ${s.orderEdit}`}
                                aria-label={`${i + 1}번 원본 편집`}
                                disabled={Boolean(editSourceReason?.(p))}
                                title={editSourceReason?.(p) ?? undefined}
                                onClick={() => onEditSource(p)}
                              >
                                <span>원본 편집</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className={s.orderStep}
                              disabled={i === 0}
                              aria-label={`${i + 1}번 문제 위로`}
                              onClick={() => move(i, -1)}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className={s.orderStep}
                              disabled={i === selected.length - 1}
                              aria-label={`${i + 1}번 문제 아래로`}
                              onClick={() => move(i, 1)}
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className={s.orderStep}
                              aria-label={`${i + 1}번 문제 빼기`}
                              onClick={() => removeProblem(p, i)}
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
            {(can("bank") || (draftActions && download)) && (
              <div className={s.bottomActions}>
                {can("bank") && (
                  <button
                    className={s.addMore}
                    ref={addFromBankRef}
                    onClick={() => navigate("bank")}
                  >
                    <Icon name="plus" size={16} /> 문제 더 담기
                  </button>
                )}
                {draftActions && download && (
                  <button className={s.secondaryButton} onClick={download}>
                    <Icon name="save" size={18} /> 작업 파일 내보내기
                  </button>
                )}
              </div>
            )}
            {cloudSaveStatus ? (
              <p role="status">{cloudSaveStatus}</p>
            ) : (
              savedAt && (
                <p className={s.subtle}>
                  이 브라우저에 저장됨 ·{" "}
                  {new Date(savedAt).toLocaleTimeString("ko-KR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              )
            )}
          </aside>
          <WorksheetPrint
            selected={selected}
            title={title}
            options={options}
            printMeta={meta}
            onReady={setPrintReady}
            // 미리보기에서 바로 끌어 옮기기 — «문제 순서» 탭이 열려 있을 때만(원장님 2026-12-08). 목록과 같은 move.
            onMove={
              tab === "order" && !fixedComposition && !arithmeticRounds
                ? move
                : undefined
            }
          />
        </div>
      )}
    </main>
  );
}
