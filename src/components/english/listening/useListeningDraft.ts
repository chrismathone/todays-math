"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import {
  listeningSpeechResponseSchema,
  type ListeningSpeechRequest,
} from "@/contracts/englishListeningGenerate.contract";
import {
  editListeningDraft,
  emptyListeningEdit,
  isListeningAiSource,
  listeningReadyGap,
  needsListeningSpeech,
  tidyListeningLines,
  type ListeningEdit,
} from "./listeningDraft";
import {
  ListeningRequestError,
  listeningError,
  listeningRequest,
} from "./listeningClient";
import { uploadListeningAudio } from "./listeningUpload";

/**
 * 듣기 초안 하나의 저장 · 음원 올리기 · 권리 확인 · 충돌 확인 — 영어듣기(`ListeningStudio`)와 문제 제작(`maker/ListeningMaker`)이
 * 같이 쓴다. 요청은 한 번에 하나다(`run` 이 앞 요청을 끊는다) — 쓰던 입력은 실패해도 남는다.
 */
export function useListeningDraft({
  initialPending = "",
  onAdopt,
  afterSave,
}: {
  initialPending?: string;
  /** 서버가 돌려준 저장본을 받았을 때 — 두 함수 모두 바뀌지 않는 것을 넘긴다 */
  onAdopt?: (detail: ListeningSetDetail) => void;
  afterSave?: (signal: AbortSignal) => Promise<void>;
} = {}) {
  const [draft, setDraft] = useState<ListeningEdit | null>(null);
  const [session, setSession] = useState(0);
  const [saved, setSaved] = useState<ListeningSetDetail | null>(null);
  const [baseline, setBaseline] = useState("");
  const [pending, setPending] = useState(initialPending);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [latest, setLatest] = useState<ListeningSetDetail | null>(null);
  const target = useRef<ListeningSetDetail | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const speakingRef = useRef(false);
  const [speaking, setSpeaking] = useState(false);
  const dirty = draft !== null && JSON.stringify(draft) !== baseline;

  const run = useCallback(
    async (label: string, task: (signal: AbortSignal) => Promise<void>) => {
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setPending(label);
      setError("");
      setNotice("");
      setConflict(false);
      try {
        await task(controller.signal);
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(listeningError(cause));
          setConflict(
            cause instanceof ListeningRequestError && cause.status === 409,
          );
        }
      } finally {
        if (requestRef.current === controller && !controller.signal.aborted)
          setPending("");
      }
    },
    [],
  );
  useEffect(() => () => requestRef.current?.abort(), []);

  /** 저장본을 열거나(값) 빈 초안을 시작한다(null) — 쓰던 입력을 버려도 되는지는 부르는 쪽이 묻는다 */
  function begin(
    value: ListeningSetDetail | null,
    empty: ListeningEdit = emptyListeningEdit(),
    /** 시작부터 «저장하지 않음»인 초안 — AI 가 만들어 준 것 */
    unsaved = false,
  ) {
    const next = value ? editListeningDraft(value.document) : empty;
    setSession((current) => current + 1);
    target.current = value;
    setSaved(value);
    setDraft(next);
    setBaseline(unsaved ? "" : JSON.stringify(next));
    setLatest(null);
    setError("");
    setConflict(false);
  }
  /** 초안을 닫는다 */
  const clear = useCallback(() => {
    setDraft(null);
    target.current = null;
    setSaved(null);
    setLatest(null);
  }, []);
  function adopt(detail: ListeningSetDetail) {
    target.current = detail;
    setSaved(detail);
    onAdopt?.(detail);
    const next = editListeningDraft(detail.document);
    setDraft(next);
    setBaseline(JSON.stringify(next));
    setLatest(null);
  }
  async function persist(input: ListeningEdit, signal: AbortSignal) {
    const value = tidyListeningLines(input);
    let current = target.current;
    if (!current) {
      const { title, level, examId, rights, basis } = value;
      current = await listeningRequest<ListeningSetDetail>(
        "/sets",
        signal,
        "POST",
        { title, level, examId, rights, basis },
      );
      signal.throwIfAborted();
      target.current = current;
      setSaved(current);
    }
    const stored = await listeningRequest<ListeningSetDetail>(
      `/sets/${encodeURIComponent(current.id)}`,
      signal,
      "PATCH",
      { ...value, expectedRevision: current.revision },
    );
    signal.throwIfAborted();
    target.current = stored;
    setSaved(stored);
    if (isListeningAiSource(value) && !stored.document.rightsReview)
      await listeningRequest(
        `/sets/${encodeURIComponent(stored.id)}/review`,
        signal,
        "POST",
        {
          expectedRevision: stored.revision,
          kind: "rights",
          basis: value.basis,
        },
      );
    const authoritative = await listeningRequest<ListeningSetDetail>(
      `/sets/${encodeURIComponent(stored.id)}`,
      signal,
    );
    signal.throwIfAborted();
    adopt(authoritative);
    return authoritative;
  }
  function save() {
    if (!draft) return;
    void run("초안을 저장하는 중입니다.", async (signal) => {
      await persist(draft, signal);
      setNotice("초안을 저장했습니다.");
      await afterSave?.(signal);
    });
  }
  function upload(groupId: string, file: File) {
    if (!draft || !target.current) return;
    void run("음원을 올리는 중입니다.", async (signal) => {
      const current = dirty ? await persist(draft, signal) : target.current!;
      const audio = await uploadListeningAudio(
        current.id,
        file,
        signal,
        (message) => {
          if (!signal.aborted) setPending(message);
        },
      );
      signal.throwIfAborted();
      const withAudio = {
        ...editListeningDraft(current.document),
        groups: draft.groups.map((group) =>
          group.id === groupId ? { ...group, audio } : group,
        ),
      };
      setDraft(withAudio);
      await persist(withAudio, signal);
      setNotice("음원을 등록하고 초안을 저장했습니다.");
      await afterSave?.(signal);
    });
  }
  /**
   * 묶음들의 음성을 차례로 만든다 — 문장마다 돈이 든다. 도는 동안 다시 눌러도 하나만 돌고(`speaking`), 사기 전에 저장본을
   * 다시 읽어 앞 요청이 이미 만들어 놓은 묶음은 건너뛴다(응답만 잃은 경우). 중간에 실패해도 앞 묶음의 음성은 남는다.
   */
  function speak(
    groupIds: readonly string[],
    paceOf: (
      groupId: string,
    ) => Pick<ListeningSpeechRequest, "grade" | "difficulty">,
  ) {
    if (!draft || speakingRef.current) return;
    speakingRef.current = true;
    setSpeaking(true);
    void run("음성을 준비하는 중입니다.", async (signal) => {
      const read = (id: string) =>
        listeningRequest<ListeningSetDetail>(
          `/sets/${encodeURIComponent(id)}`,
          signal,
        );
      let current: ListeningSetDetail;
      if (dirty || !target.current) current = await persist(draft, signal);
      else {
        current = await read(target.current.id);
        signal.throwIfAborted();
        adopt(current);
      }
      let bought = 0;
      let reused = 0;
      for (const [index, groupId] of groupIds.entries()) {
        const at = current.document.groups.findIndex(
          ({ id }) => id === groupId,
        );
        const group = editListeningDraft(current.document).groups[at];
        if (!group || !needsListeningSpeech(group, group)) continue;
        setPending(
          `묶음 ${at + 1} 음성을 만드는 중입니다.${
            groupIds.length > 1 ? ` (${index + 1}/${groupIds.length})` : ""
          }`,
        );
        try {
          const result = listeningSpeechResponseSchema.shape.data.parse(
            await listeningRequest("/generate/speech", signal, "POST", {
              setId: current.id,
              groupId,
              expectedRevision: current.revision,
              ...paceOf(groupId),
            } satisfies ListeningSpeechRequest),
          );
          bought += result.boughtLines;
          reused += result.reusedLines;
        } catch (cause) {
          if (cause instanceof ListeningRequestError && cause.status !== 409)
            throw new ListeningRequestError(
              `묶음 ${at + 1} · ${cause.message}`,
              cause.status,
              cause.code,
            );
          throw cause;
        }
        current = await read(current.id);
        signal.throwIfAborted();
        adopt(current);
      }
      setNotice(
        bought
          ? `음성을 만들었습니다. 새 문장 ${bought}개${reused ? ` · 그대로 쓴 문장 ${reused}개` : ""}`
          : "음성이 준비되어 있습니다.",
      );
      await afterSave?.(signal);
    }).finally(() => {
      speakingRef.current = false;
      setSpeaking(false);
    });
  }
  /** 적은 출처 · 사용 허락을 확인했다고 남긴다 — 저장하지 않은 입력은 먼저 저장한다 */
  function confirmRights() {
    if (!draft) return;
    void run("검수 확인을 기록하는 중입니다.", async (signal) => {
      const value = target.current;
      const current = dirty || !value ? await persist(draft, signal) : value;
      await listeningRequest(
        `/sets/${encodeURIComponent(current.id)}/review`,
        signal,
        "POST",
        {
          expectedRevision: current.revision,
          kind: "rights",
          basis: current.document.provenance.basis,
        },
      );
      const detail = await listeningRequest<ListeningSetDetail>(
        `/sets/${encodeURIComponent(current.id)}`,
        signal,
      );
      signal.throwIfAborted();
      adopt(detail);
      setNotice("검수 확인을 기록했습니다.");
    });
  }
  /** 선생님이 확인을 마쳤다 — 검수 기록과 발행을 한 번에. 저장하지 않은 입력은 먼저 저장한다 */
  function ready() {
    if (!draft) return;
    void run("과제에 쓸 수 있게 하는 중입니다.", async (signal) => {
      const value = target.current;
      const current = dirty || !value ? await persist(draft, signal) : value;
      const gap = listeningReadyGap(current.document);
      if (gap) {
        adopt(current);
        setError(gap);
        return;
      }
      const detail = await listeningRequest<ListeningSetDetail>(
        `/sets/${encodeURIComponent(current.id)}/ready`,
        signal,
        "POST",
        { expectedRevision: current.revision },
      );
      signal.throwIfAborted();
      adopt(detail);
      setNotice(
        "과제에 쓸 수 있습니다. 영어듣기 «듣기 문항»에서 담아 출제하세요.",
      );
      await afterSave?.(signal);
    });
  }
  function inspectLatest(fallbackId?: string) {
    const id = target.current?.id ?? fallbackId;
    if (!id) return;
    void run("최신 저장본을 확인하는 중입니다.", async (signal) => {
      const detail = await listeningRequest<ListeningSetDetail>(
        `/sets/${encodeURIComponent(id)}`,
        signal,
      );
      signal.throwIfAborted();
      setLatest(detail);
    });
  }
  function stop() {
    requestRef.current?.abort();
    setPending("");
    setError(
      "작업을 중단했습니다. 입력은 보존했습니다. 저장 여부는 최신 저장본에서 확인하세요.",
    );
  }
  const rightsReviewed =
    saved !== null &&
    draft !== null &&
    saved.document.rightsReview !== null &&
    draft.basis === saved.document.provenance.basis &&
    JSON.stringify(draft.rights) === JSON.stringify(saved.document.rights);
  /** 지금 내용 그대로 과제에 쓸 수 있다 — 고치면 다시 확인해야 한다 */
  const usable =
    saved !== null &&
    !dirty &&
    saved.publications.some(
      ({ document }) => document.revision === saved.document.revision,
    );
  return {
    draft,
    setDraft,
    session,
    /** 이 초안의 저장본 — 아직 저장하지 않았으면 null */
    saved,
    dirty,
    rightsReviewed,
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
    begin,
    clear,
    adopt,
    save,
    upload,
    /** 음성을 만드는 중 — 산 것을 잃지 않게 이때는 중단 단추를 두지 않는다 */
    speaking,
    speak,
    confirmRights,
    ready,
    usable,
    inspectLatest,
    stop,
  };
}
