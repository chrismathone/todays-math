"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import {
  editListeningDraft,
  emptyListeningEdit,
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
  ) {
    const next = value ? editListeningDraft(value.document) : empty;
    setSession((current) => current + 1);
    target.current = value;
    setSaved(value);
    setDraft(next);
    setBaseline(JSON.stringify(next));
    setLatest(null);
    setError("");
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
  async function persist(value: ListeningEdit, signal: AbortSignal) {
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
    confirmRights,
    inspectLatest,
    stop,
  };
}
