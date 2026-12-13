"use client";

/** 원장님 «오늘 개념» H3. 게시 판정, 시청자 명단과 제작 지문은 서버가 확인한다. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  conceptBoardResponseSchema,
  conceptUnitLecturesResponseSchema,
  conceptUnitsResponseSchema,
  type ConceptBoard,
  type ConceptLectureAction,
  type ConceptLectureAdmin,
  type ConceptUnitLectures,
  type ConceptUnits,
  type ConceptWatch,
} from "@/contracts/conceptAdmin.contract";

import ConceptUnitPanel, { type PanelNotice } from "./ConceptUnitPanel";
import ConceptUnitTree, { catalogDescription } from "./ConceptUnitTree";
import ConceptBatch from "./ConceptBatch";
import { ConceptTabs, Flag } from "./ConceptParts";
import { ConceptWeek } from "./ConceptWeek";
import { formatDay, formatDayWithWeekday } from "./conceptFormat";
import { requestJson, messageOf, type Load } from "./conceptRequest";
import Icon from "./WorkspaceIcon";
import WorkProgress from "./WorkProgress";
import WorkspacePageHeader from "./WorkspacePageHeader";
import ws from "./Workroom.module.css";
import s from "./ConceptView.module.css";

const ACTION_DONE: Record<ConceptLectureAction["action"], string> = {
  publish: "게시했습니다.",
  archive: "게시를 내렸습니다.",
  review: "끝까지 봤다고 표시했습니다.",
  video: "영상 주소를 넣었습니다.",
};

/** 처음 고를 반 — 최근 진도 차시에 강의가 있는 첫 반(시안이 연 자리), 없으면 진도가 있는 첫 반 */
function defaultClassId(board: ConceptBoard): string | null {
  const withLectures = board.rows.find(
    (r) =>
      r.progress && board.lectures.some((l) => l.unitId === r.progress!.unitId),
  );
  return (withLectures ?? board.rows.find((r) => r.progress))?.classId ?? null;
}

/** 영상 임베드를 켤까 — 기본은 켠다. 개발용 시안 페이지(가짜 영상 ID)만 끈다 */
export const ConceptVideoEmbedContext = createContext(true);

export default function ConceptView({
  videoEmbed: videoEmbedProp,
  active = true,
}: {
  /** 없으면 `ConceptVideoEmbedContext`(기본 켬)를 따른다 */
  videoEmbed?: boolean;
  active?: boolean;
}) {
  const embedFromContext = useContext(ConceptVideoEmbedContext);
  const videoEmbed = active && (videoEmbedProp ?? embedFromContext);
  const [board, setBoard] = useState<Load<ConceptBoard>>({ status: "loading" });
  const [view, setView] = useState<"board" | "tree">("board");
  const [classId, setClassId] = useState<string | null>(null);
  const [units, setUnits] = useState<Load<ConceptUnits> | null>(null);
  const [treeUnitId, setTreeUnitId] = useState<string | null>(null);
  const [treeUnit, setTreeUnit] = useState<Load<ConceptUnitLectures> | null>(
    null,
  );
  const [next, setNext] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<PanelNotice | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const writing = useRef(false);
  const writeOutcome = useRef<"saved" | "unknown">("saved");
  const boardVersion = useRef(0);
  const treeVersion = useRef(0);
  const unitsVersion = useRef(0);

  const loadBoard = useCallback(async () => {
    const version = ++boardVersion.current;
    try {
      const body = conceptBoardResponseSchema.parse(
        await requestJson("/api/concept"),
      );
      if (version === boardVersion.current)
        setBoard({ status: "ready", data: body.data });
    } catch (error) {
      if (version === boardVersion.current)
        setBoard((previous) =>
          previous.status === "ready"
            ? previous
            : { status: "error", message: messageOf(error) },
        );
      throw error;
    }
  }, []);

  const loadUnits = useCallback(async () => {
    const version = ++unitsVersion.current;
    try {
      const body = conceptUnitsResponseSchema.parse(
        await requestJson("/api/concept/units"),
      );
      if (version === unitsVersion.current)
        setUnits({ status: "ready", data: body.data });
      return true;
    } catch (error) {
      if (version === unitsVersion.current)
        setUnits({ status: "error", message: messageOf(error) });
      return false;
    }
  }, []);

  const loadTreeUnit = useCallback(async (unitId: string) => {
    const version = ++treeVersion.current;
    try {
      const body = conceptUnitLecturesResponseSchema.parse(
        await requestJson(
          `/api/concept/lectures?unitId=${encodeURIComponent(unitId)}`,
        ),
      );
      if (version === treeVersion.current)
        setTreeUnit({ status: "ready", data: body.data });
      return true;
    } catch (error) {
      if (version === treeVersion.current)
        setTreeUnit({ status: "error", message: messageOf(error) });
      return false;
    }
  }, []);

  useEffect(() => {
    // 첫 화면을 불러온다 — 상태는 응답이 온 뒤에만 바뀐다.
    void loadBoard().catch(() => {});
  }, [loadBoard]);

  /** 쓰기 뒤 — 지금 보는 것을 다시 불러온다 */
  const refresh = useCallback(async () => {
    const reads: Promise<unknown>[] = [loadBoard()];
    if (view === "tree") reads.push(loadUnits());
    else {
      unitsVersion.current++;
      setUnits(null);
    }
    if (view === "tree" && treeUnitId) reads.push(loadTreeUnit(treeUnitId));
    const results = await Promise.allSettled(reads);
    const failed = results.some(
      (result) => result.status === "rejected" || result.value === false,
    );
    setRefreshError(
      failed
        ? writeOutcome.current === "unknown"
          ? "저장 결과를 확인하지 못했습니다. 연결을 확인한 뒤 최신 상태를 다시 조회해 주세요."
          : "변경은 저장했습니다. 최신 조회에 실패해 화면이 이전 상태일 수 있습니다."
        : null,
    );
  }, [loadBoard, loadTreeUnit, loadUnits, treeUnitId, view]);

  if (board.status !== "ready") {
    return (
      <div className={s.concept}>
        <WorkspacePageHeader
          title="오늘 개념"
          description="이번 주 진도에 닿는 차시와 그 강의"
        />
        {board.status === "loading" ? (
          <WorkProgress label="오늘 개념을 불러오는 중입니다…" />
        ) : (
          <div className={s.errorPanel}>
            <p role="alert">{board.message}</p>
            <button
              type="button"
              className={ws.outlineButton}
              onClick={() => {
                setBoard({ status: "loading" });
                void loadBoard().catch(() => {});
              }}
            >
              다시 불러오기
            </button>
          </div>
        )}
      </div>
    );
  }

  const data = board.data;
  const selectedId = data.rows.some((r) => r.classId === classId && r.progress)
    ? classId
    : defaultClassId(data);
  const selectedRow = data.rows.find((r) => r.classId === selectedId);
  const unitById = new Map(data.units.map((u) => [u.id, u]));
  const recent = selectedRow?.progress
    ? (unitById.get(selectedRow.progress.unitId) ?? null)
    : null;
  const inTree = view === "tree";
  const details =
    treeUnit?.status === "ready" && treeUnit.data.unit.id === treeUnitId
      ? treeUnit.data
      : null;
  const useNext = next && !!selectedRow?.nextUnitId;
  const panelUnit = inTree
    ? (details?.unit ?? null)
    : useNext
      ? (unitById.get(selectedRow.nextUnitId!) ?? null)
      : recent;
  const panelLectures = inTree
    ? (details?.lectures ?? [])
    : data.lectures.filter((l) => l.unitId === panelUnit?.id);
  const panelWatch = new Map<string, ConceptWatch>();
  if (!inTree && !useNext)
    for (const watch of selectedRow?.watch ?? [])
      panelWatch.set(watch.lectureId, watch);
  const context = inTree
    ? (panelUnit?.code ?? "")
    : selectedRow?.progress
      ? `${selectedRow.className} · ${useNext ? "다음 차시" : formatDay(selectedRow.progress.recordedAt) + " 진도"}`
      : "";
  function resetPanel() {
    setNotice(null);
    setPicked(null);
    setExpanded(null);
    setRegisterOpen(false);
  }
  function selectClass(id: string, isNext: boolean) {
    if (writing.current) return;
    resetPanel();
    setClassId(id);
    setNext(isNext);
  }
  function changeTab(tab: "board" | "tree") {
    if (writing.current || tab === view) return;
    resetPanel();
    setView(tab);
    if (tab === "tree" && units?.status !== "ready") {
      setUnits({ status: "loading" });
      void loadUnits();
    }
  }
  function selectTreeUnit(id: string | null) {
    if (writing.current) return;
    resetPanel();
    setTreeUnitId(id);
    if (!id) {
      treeVersion.current++;
      setTreeUnit(null);
      return;
    }
    setTreeUnit({ status: "loading" });
    void loadTreeUnit(id);
  }
  function toggleWatch(id: string, lectureId: string) {
    if (writing.current) return;
    const closing = selectedId === id && expanded === lectureId;
    selectClass(id, false);
    setPicked(lectureId);
    setExpanded(closing ? null : lectureId);
  }
  function openBatch() {
    if (writing.current || !data.canEdit) return;
    resetPanel();
    setBatchOpen(true);
  }

  async function write(run: () => Promise<unknown>, done: string) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await run();
      writeOutcome.current = "saved";
      setRegisterOpen(false);
      setNotice({ kind: "status", text: done });
      await refresh();
    } catch (error) {
      if (
        error instanceof TypeError ||
        error instanceof SyntaxError ||
        (error instanceof DOMException &&
          (error.name === "AbortError" || error.name === "TimeoutError"))
      ) {
        writeOutcome.current = "unknown";
        setNotice({ kind: "error", text: "저장 결과 확인이 필요합니다." });
        setRefreshError(
          "저장 결과를 확인하지 못했습니다. 최신 상태를 조회해 주세요.",
        );
      } else setNotice({ kind: "error", text: messageOf(error) });
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  const act = (lecture: ConceptLectureAdmin, action: ConceptLectureAction) =>
    write(
      () =>
        requestJson(`/api/concept/lectures/${encodeURIComponent(lecture.id)}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(action),
        }),
      action.action === "publish" && lecture.status === "archived"
        ? "다시 게시했습니다."
        : ACTION_DONE[action.action],
    );

  const register = (raw: string) =>
    write(
      () =>
        requestJson("/api/concept/lectures", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ raw, unitId: panelUnit?.id ?? null }),
        }),
      "초안으로 등록했습니다.",
    );

  const retry = refreshError ? (
    <div role="alert" className={s.errorPanel}>
      <span>{refreshError}</span>
      <button
        type="button"
        className={ws.outlineButton}
        disabled={busy}
        onClick={() => void refresh()}
      >
        최신 상태 다시 조회
      </button>
    </div>
  ) : null;
  if (batchOpen && data.canEdit) {
    return (
      <div className={s.concept}>
        {retry}
        <ConceptBatch
          unit={panelUnit}
          busy={busy}
          notice={notice}
          manual={registerOpen}
          onManual={(open) => {
            setRegisterOpen(open);
            setNotice(null);
          }}
          onRegister={register}
          onRefresh={async () => {
            writeOutcome.current = "saved";
            await refresh();
          }}
          onClose={() => {
            selectTreeUnit(null);
            setBatchOpen(false);
            setView("board");
          }}
        />
      </div>
    );
  }
  const panel = (
    <ConceptUnitPanel
      key={`${view}:${panelUnit?.id ?? selectedId ?? "none"}`}
      context={context}
      unit={panelUnit}
      lectures={panelLectures}
      watch={panelWatch}
      loading={inTree && treeUnit?.status === "loading"}
      loadError={
        inTree && treeUnit?.status === "error" ? treeUnit.message : null
      }
      onRetry={() => selectTreeUnit(treeUnitId)}
      canEdit={data.canEdit}
      videoEmbed={videoEmbed}
      busy={busy}
      notice={notice}
      onOpenBatch={openBatch}
      onAction={act}
      picked={picked}
      onPick={(id) => {
        setPicked(id);
        setExpanded(null);
        setNotice(null);
      }}
      expanded={expanded}
      onWatch={(id) => {
        if (selectedId) toggleWatch(selectedId, id);
      }}
    />
  );
  const progressCount = data.rows.filter((r) => r.progress).length;
  const summary = data.summary;
  return (
    <div className={s.concept}>
      <WorkspacePageHeader
        title="오늘 개념"
        description={
          inTree
            ? catalogDescription(
                units?.status === "ready" ? units.data.units : [],
              )
            : `${formatDayWithWeekday(data.today)} · 공통 진도 있음 ${progressCount}개 반 · 없음 ${data.rows.length - progressCount}개 반 · 최근 진도와 다음 차시에서 겹치는 차시는 한 번만 셉니다.`
        }
      >
        {data.canEdit && (
          <button
            type="button"
            className={ws.primaryButton}
            disabled={busy}
            onClick={openBatch}
          >
            <Icon name="plus" size={16} />
            강의 묶음 등록
          </button>
        )}
      </WorkspacePageHeader>
      {retry}
      <ConceptTabs
        label="오늘 개념 보기"
        selected={view}
        onChange={changeTab}
        disabled={busy}
        items={[
          { id: "board", name: "이번 주 진도" },
          {
            id: "tree",
            name: "전체 강의 현황",
            count: `${data.unitTotal}차시`,
          },
        ]}
      >
        {!inTree && (
          <section className={s.summary} aria-label="이번 주 요약">
            <b>{summary.units}차시</b>
            <Flag tone="pub">게시 {summary.published}</Flag>
            <Flag tone="draft">초안만 {summary.draftOnly}</Flag>
            <Flag>미등록·내림 {summary.none}</Flag>
          </section>
        )}
      </ConceptTabs>
      {!inTree ? (
        <div className={s.split}>
          <ConceptWeek
            data={data}
            selectedId={selectedId}
            next={useNext}
            expanded={expanded}
            onSelect={selectClass}
            onWatch={toggleWatch}
          />
          {panel}
        </div>
      ) : units?.status === "ready" ? (
        <ConceptUnitTree
          units={units.data.units}
          initial={recent}
          selectedId={treeUnitId}
          onSelect={selectTreeUnit}
          panel={panel}
          busy={busy}
        />
      ) : units?.status === "error" ? (
        <div className={s.errorPanel}>
          <p role="alert">{units.message}</p>
          <button
            type="button"
            className={ws.outlineButton}
            onClick={() => {
              setUnits({ status: "loading" });
              void loadUnits();
            }}
          >
            전체 차시 다시 불러오기
          </button>
        </div>
      ) : (
        <WorkProgress label="전체 차시를 불러오는 중입니다…" />
      )}
    </div>
  );
}
