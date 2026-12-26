"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ListeningSetDetail,
  ListeningSetSummary,
} from "@/contracts/englishListeningHttp.contract";
import { englishListeningDocumentSchema } from "@/contracts/englishListening.contract";
import {
  ListeningTeacherWorkspace,
  TeacherWorkbench,
} from "./ListeningTeacherWorkspace";
import { ListeningDraftEditor } from "./ListeningDraftEditor";
import {
  ListeningReviewPanel,
  type ListeningReviewKind,
} from "./ListeningReviewPanel";
import { ListeningAssignments } from "./ListeningAssignments";
import { ListeningLatest } from "./ListeningLatest";
import { listeningError, listeningRequest } from "./listeningClient";
import { useListeningDraft } from "./useListeningDraft";
import type { TaskOpenRequest } from "../views";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import { replaceScreenQuery, useScreenQuery } from "@/hooks/useScreenQuery";
import s from "./ListeningTeacherWorkspace.module.css";
import tabs from "../EnglishTabs.module.css";

/** 듣기평가 연습(D-166) — 스위치가 켜졌을 때만 그리므로 그때만 싣는다(통합 검토 S3) */
const PracticeTeacherPanel = dynamic(
  () => import("./practice-teacher/PracticeTeacherPanel"),
  { ssr: false },
);

type Area = "materials" | "create" | "assignments" | "practice";

export default function ListeningStudio({
  active = true,
  openSetRequest,
  onSetOpened,
  openTaskRequest,
  onEditInMaker,
  practice = false,
}: {
  active?: boolean;
  /** 듣기평가 연습(숙제) 화면을 열까 — 서버 스위치 `ENGLISH_LISTENING_PRACTICE`(`listeningPracticeEnabled`)가 정한다 · 기본은 꺼짐 */
  practice?: boolean;
  openSetRequest?: { id: string; version: number };
  onSetOpened?: (version: number) => void;
  /** 홈 «오늘 수업»에서 연 듣기 과제 */
  openTaskRequest?: TaskOpenRequest;
  /** 문장으로 나뉜 대본(AI 만들기)은 문제 제작에서 고친다 — 음성을 거기서 만든다 */
  onEditInMaker?: (setId: string) => void;
}) {
  /**
   * 연습 스위치가 켜져 있으면 이 메뉴는 숙제 화면 하나다(원장님 2026-12-22 «영어듣기 내부에서도 필요없는 메뉴들 정리»).
   * 옛 듣기 자료는 «내 시험지» · «자료은행»에서 고른 것(`openSetRequest`)만 여기서 열고, 다 보면 숙제로 돌아간다.
   */
  const [area, setArea] = useState<Area>(practice ? "practice" : "materials");
  const [seenRequest, setSeenRequest] = useState<number>();
  if (openSetRequest && openSetRequest.version !== seenRequest) {
    setSeenRequest(openSetRequest.version);
    if (area === "practice") setArea("materials");
  }
  const [seenTask, setSeenTask] = useState<number>();
  if (openTaskRequest && openTaskRequest.version !== seenTask) {
    setSeenTask(openTaskRequest.version);
    if (practice && area !== "practice") setArea("practice");
  }
  const inPractice = area === "practice";
  // 교사의 «학생 화면»(`/english/listening/practice/student`)에서 «선생님»으로 돌아오면 숙제 화면을 연다 — 꼬리는 읽고 걷는다
  const requestedArea = useScreenQuery().get("listeningArea");
  if (requestedArea === "practice" && practice && area !== "practice")
    setArea("practice");
  useEffect(() => {
    if (requestedArea) replaceScreenQuery({ listeningArea: null });
  }, [requestedArea]);
  const [materials, setMaterials] = useState<ListeningSetSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<ListeningSetDetail | null>(null);
  const [assignmentDirty, setAssignmentDirty] = useState(false);
  const refreshList = useCallback(async (signal: AbortSignal) => {
    const items = await listeningRequest<ListeningSetSummary[]>(
      "/sets",
      signal,
    );
    signal.throwIfAborted();
    if (!Array.isArray(items)) throw new Error("invalid list");
    setMaterials(items);
    setLoaded(true);
  }, []);
  const editor = useListeningDraft({
    initialPending: "듣기 자료를 불러오는 중입니다.",
    onAdopt: setSelected,
    afterSave: refreshList,
  });
  const {
    draft,
    setDraft,
    dirty,
    pending,
    setPending,
    notice,
    setNotice,
    error,
    setError,
    conflict,
    latest,
    setLatest,
    requestRef,
    run,
    clear,
    adopt,
  } = editor;

  useEffect(() => {
    // 숙제 화면에서는 옛 자료 목록을 읽지 않는다
    if (!active || inPractice) return;
    const controller = new AbortController();
    requestRef.current = controller;
    void listeningRequest<ListeningSetSummary[]>("/sets", controller.signal)
      .then((items) => {
        controller.signal.throwIfAborted();
        if (!Array.isArray(items)) throw new Error("invalid list");
        setMaterials(items);
        setLoaded(true);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(listeningError(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted && requestRef.current === controller)
          setPending("");
      });
    return () => {
      controller.abort();
      requestRef.current?.abort();
    };
  }, [active, inPractice, requestRef, setError, setPending]);

  useEffect(() => {
    if (!dirty && !assignmentDirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty, assignmentDirty]);

  useEffect(() => {
    if (!active || (!dirty && !assignmentDirty)) return;
    const beforeLeave = (event: Event) => {
      if (
        !window.confirm(
          "저장하지 않은 입력이 있습니다. 다른 메뉴로 이동할까요? 돌아오면 이어서 편집할 수 있습니다.",
        )
      )
        event.preventDefault();
    };
    window.addEventListener("english-listening-before-leave", beforeLeave);
    return () =>
      window.removeEventListener("english-listening-before-leave", beforeLeave);
  }, [active, dirty, assignmentDirty]);

  function allowDiscard() {
    return !dirty || window.confirm("저장하지 않은 입력을 버릴까요?");
  }
  function beginEdit(value: ListeningSetDetail | null) {
    if (
      value &&
      onEditInMaker &&
      value.document.groups.some((group) => group.transcript.lines)
    )
      return onEditInMaker(value.id);
    if (!allowDiscard()) return;
    editor.begin(value);
    setArea("create");
  }
  const select = useCallback(
    async (id: string) => {
      if (dirty && !window.confirm("저장하지 않은 입력을 버릴까요?")) return;
      if (
        assignmentDirty &&
        !window.confirm("배정 입력을 보존하고 자료를 열까요?")
      )
        return;
      await run("자료를 불러오는 중입니다.", async (signal) => {
        const detail = await listeningRequest<ListeningSetDetail>(
          `/sets/${encodeURIComponent(id)}`,
          signal,
        );
        signal.throwIfAborted();
        setSelected(detail);
        clear();
        setArea("materials");
      });
    },
    [dirty, assignmentDirty, run, clear],
  );

  const consumedRequest = useRef<number | undefined>(undefined);
  const openedCallback = useRef(onSetOpened);
  useEffect(() => {
    openedCallback.current = onSetOpened;
  }, [onSetOpened]);
  useEffect(() => {
    // Let the list finish first: run() replaces the current request controller.
    if (
      !active ||
      !loaded ||
      pending ||
      !openSetRequest ||
      consumedRequest.current === openSetRequest.version
    )
      return;
    const { id, version } = openSetRequest;
    consumedRequest.current = version;
    void select(id).finally(() => openedCallback.current?.(version));
  }, [active, loaded, pending, openSetRequest, select]);
  function review(kind: ListeningReviewKind, groupId?: string) {
    if (!selected) return;
    void run("검수 확인을 기록하는 중입니다.", async (signal) => {
      await listeningRequest(
        `/sets/${encodeURIComponent(selected.id)}/review`,
        signal,
        "POST",
        {
          expectedRevision: selected.revision,
          kind,
          ...(groupId ? { groupId } : {}),
          ...(kind === "rights"
            ? { basis: selected.document.provenance.basis }
            : {}),
        },
      );
      const detail = await listeningRequest<ListeningSetDetail>(
        `/sets/${encodeURIComponent(selected.id)}`,
        signal,
      );
      signal.throwIfAborted();
      setSelected(detail);
      setNotice("검수 확인을 기록했습니다.");
    });
  }
  function publish() {
    if (!selected) return;
    void run("자료를 발행하는 중입니다.", async (signal) => {
      await listeningRequest(
        `/sets/${encodeURIComponent(selected.id)}/publish`,
        signal,
        "POST",
        { expectedRevision: selected.revision },
      );
      const detail = await listeningRequest<ListeningSetDetail>(
        `/sets/${encodeURIComponent(selected.id)}`,
        signal,
      );
      signal.throwIfAborted();
      setSelected(detail);
      setNotice("자료를 발행했습니다.");
      await refreshList(signal);
    });
  }
  const complete = selected
    ? englishListeningDocumentSchema.safeParse(selected.document)
    : null;
  const busy = active && !inPractice && Boolean(pending);
  return (
    <section
      className={`${s.studio} ${s.workspace}`}
      aria-label="영어듣기 스튜디오"
    >
      <div className={s.workspace}>
        {inPractice ? (
          <WorkspacePageHeader
            title="영어듣기"
            description="반에 과제를 내고 검사표로 확인합니다."
          >
            {/* 새 창 — 숙제를 만들던 화면을 그대로 두고 나란히 본다(원장님 «학생용 화면을 같이 띄우면서») */}
            <Link
              href="/english/listening/practice/student"
              prefetch={false}
              target="_blank"
              rel="noopener"
              className={s.headerLink}
            >
              학생 화면
            </Link>
          </WorkspacePageHeader>
        ) : (
          <WorkspacePageHeader
            title={practice ? "듣기 자료" : "영어듣기"}
            description={
              practice
                ? "직접 만든 듣기 자료를 열어 보고 고칩니다."
                : "듣기 자료를 준비하고 수업·학습·짧은 연습평가에 사용합니다."
            }
          >
            {/* 연습 스위치가 켜지면 탭 줄이 없다 — 발행한 자료를 낼 길은 이 단추 하나다 */}
            {practice && area !== "create" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  setArea(area === "assignments" ? "materials" : "assignments")
                }
              >
                {area === "assignments" ? "듣기 자료" : "과제와 결과"}
              </button>
            ) : null}
            {practice ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (!allowDiscard()) return;
                  setDraft(null);
                  setArea("practice");
                }}
              >
                과제로 돌아가기
              </button>
            ) : null}
            <button
              type="button"
              disabled={busy}
              onClick={() => beginEdit(null)}
            >
              새 자료 만들기
            </button>
          </WorkspacePageHeader>
        )}
        {practice ? null : (
          <nav
            className={`${tabs.tabs} ${s.areaTabs}`}
            aria-label="영어듣기 영역"
          >
            {(
              [
                ["materials", "듣기 자료"],
                ["create", "만들기"],
                ["assignments", "과제와 결과"],
              ] as const
            ).map(([key, label]) => (
              <button
                type="button"
                key={key}
                className={tabs.tab}
                aria-pressed={area === key}
                disabled={busy}
                onClick={() => {
                  if (key === "create" && !draft) beginEdit(null);
                  else setArea(key);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
        )}
        {pending && !inPractice ? (
          <div role="status" className={s.notice}>
            {pending}
            <button type="button" onClick={editor.stop}>
              작업 중단
            </button>
          </div>
        ) : null}
        {notice && !inPractice ? (
          <p role="status" className={s.notice}>
            {notice}
          </p>
        ) : null}
        {error && !inPractice ? (
          <div role="alert" className={s.error}>
            <p>{error}</p>
            {conflict ? (
              <button
                type="button"
                onClick={() => editor.inspectLatest(selected?.id)}
              >
                최신 저장본 확인
              </button>
            ) : null}
            {!loaded ? (
              <button
                type="button"
                onClick={() =>
                  void run("자료를 다시 불러오는 중입니다.", refreshList)
                }
              >
                자료 목록 다시 시도
              </button>
            ) : null}
          </div>
        ) : null}
        {latest ? (
          <ListeningLatest
            latest={latest}
            onReplace={() => {
              if (!allowDiscard()) return;
              if (draft) adopt(latest);
              else {
                setSelected(latest);
                setLatest(null);
              }
            }}
            onKeep={() => setLatest(null)}
          />
        ) : null}
      </div>
      {area === "materials" && loaded ? (
        <ListeningTeacherWorkspace
          embedded
          materials={materials.map((material) => ({
            ...material,
            title: material.title || "제목 없는 초안",
          }))}
          selectedDocument={null}
          selectedMaterialId={selected?.id}
          mediaUrlsByAssetId={selected?.mediaUrlsByAssetId ?? {}}
          onSelectMaterial={select}
          selectedContent={
            selected ? (
              <>
                <div className={s.documentHeading}>
                  <h2>{selected.document.title || "제목 없는 초안"}</h2>
                  <p className={s.eyebrow}>
                    {selected.document.level ?? "수준 미지정"} ·{" "}
                    {selected.document.groups.length}묶음 · 개정{" "}
                    {selected.revision}
                  </p>
                </div>
                <dl className={s.metadata}>
                  <dt>제작 출처</dt>
                  <dd>
                    {selected.document.provenance.basis ||
                      "아직 작성하지 않았습니다."}
                  </dd>
                </dl>
                {active && complete?.success ? (
                  <TeacherWorkbench
                    key={`workbench:${selected.id}:${selected.revision}`}
                    document={complete.data}
                    mediaUrlsByAssetId={selected.mediaUrlsByAssetId}
                    playbackEpoch={busy ? 1 : 0}
                    busy={busy}
                  />
                ) : (
                  <p className={s.notice}>
                    작성 중인 초안입니다. 음원과 문항을 채워 주세요.
                  </p>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => beginEdit(selected)}
                >
                  자료 수정
                </button>
                <ListeningReviewPanel
                  key={`reviews:${selected.id}:${selected.revision}`}
                  detail={selected}
                  busy={busy}
                  onReview={review}
                  onPublish={publish}
                />
              </>
            ) : (
              <p className={s.empty}>
                목록에서 자료를 선택하거나 새 자료를 만드세요.
              </p>
            )
          }
        />
      ) : null}
      {area === "create" && draft ? (
        <div className={s.workspace}>
          <ListeningDraftEditor
            key={editor.session}
            draft={draft}
            source={editor.saved?.document.source}
            setDraft={setDraft}
            saved={editor.saved !== null}
            busy={busy || !active}
            mediaUrls={active ? (editor.saved?.mediaUrlsByAssetId ?? {}) : {}}
            onSave={editor.save}
            onUpload={editor.upload}
            onConfirmRights={editor.confirmRights}
            rightsReviewed={editor.rightsReviewed}
            onClose={() => {
              if (allowDiscard()) {
                setDraft(null);
                setArea("materials");
              }
            }}
          />
          <p className={s.muted} role="status">
            {dirty
              ? "저장하지 않은 변경이 있습니다."
              : "현재 입력과 저장본이 같습니다."}
          </p>
        </div>
      ) : null}
      <div hidden={area !== "assignments"}>
        <ListeningAssignments
          active={active && area === "assignments"}
          materials={materials}
          onDirtyChange={setAssignmentDirty}
        />
      </div>
      {practice ? (
        <div hidden={area !== "practice"}>
          <PracticeTeacherPanel
            active={active && area === "practice"}
            openRequest={openTaskRequest}
            onEditInMaker={onEditInMaker}
          />
        </div>
      ) : null}
    </section>
  );
}
