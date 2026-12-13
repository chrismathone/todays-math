"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { ScanNameCaptureView } from "@/contracts/conceptBlankScanName.contract";
import { encodeScanPhoto, SCAN_PHOTO_ACCEPT } from "./image";
import type { ScanSource } from "./api";
import s from "./scan.module.css";
import {
  ScanCornerGuide,
  ScanCornerRetry,
  scanPhotoRefusal,
} from "./ScanCornerGuide";
import { SCAN_CORNERS_MISSING } from "@/contracts/conceptBlankScanPhoto.contract";
import { SCAN_JOB_DETAIL, ScanProgress } from "./ScanProgress";
import type { ScanShotResult } from "./ScanCamera";
import { ScanPhotoNotice } from "./ScanAssignmentBand";

/** 화면 안 카메라(`ScanApp` 이 띄운다)가 1쪽을 이 화면의 이름 읽기로 보낼 때 쓰는 손잡이. */
export type ScanNameBridge = {
  send(file: File): Promise<ScanShotResult>;
  pickFile(): void;
  nativeCamera(): void;
};

export function ScanNameCapture({
  issueId,
  assignmentId,
  source,
  onLinked,
  onCamera,
  bridgeRef,
}: {
  issueId: string;
  assignmentId?: string;
  source: ScanSource;
  onLinked: (id: string) => Promise<void>;
  /** 있으면 «1쪽 찍기»가 화면 안 카메라를 연다. */
  onCamera?: () => void;
  bridgeRef?: MutableRefObject<ScanNameBridge | null>;
}) {
  const [captureId, setCaptureId] = useState<string | undefined>(() =>
    typeof window === "undefined"
      ? undefined
      : (new URL(window.location.href).searchParams.get("nameCapture") ??
        undefined),
  );
  const [view, setView] = useState<ScanNameCaptureView>();
  const [uploading, setUploading] = useState<number>();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [picker, setPicker] = useState(false),
    [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null),
    [cornerFile, setCornerFile] = useState<File>(),
    [refused, setRefused] = useState<string>(),
    opener = useRef<HTMLButtonElement>(null),
    autoOpened = useRef<string | null>(null),
    linking = useRef(false),
    inFlight = useRef(false);
  const linked = useRef(onLinked);
  useEffect(() => {
    linked.current = onLinked;
  }, [onLinked]);
  const receive = useCallback(
    async (next: ScanNameCaptureView) => {
      if (next.printedSheetId !== issueId || next.assignmentId !== assignmentId)
        throw new Error("이 지면의 이름 촬영 기록이 아닙니다.");
      setView(next);
      if (next.submissionId && !linking.current) {
        linking.current = true;
        try {
          await linked.current(next.submissionId);
        } finally {
          linking.current = false;
        }
      } else if (
        next.writtenName &&
        !next.job &&
        !next.submissionId &&
        !next.suggestion &&
        !next.lastError &&
        autoOpened.current !== next.id
      ) {
        autoOpened.current = next.id;
        setPicker(true);
      }
    },
    [issueId, assignmentId],
  );
  useEffect(() => {
    if (!captureId) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await source.nameGet(captureId, query, controller.signal);
        if (controller.signal.aborted) return;
        await receive(next);
        if (next.job) timer = setTimeout(() => void poll(), 2500);
      } catch (e) {
        if (!controller.signal.aborted)
          setError(
            e instanceof Error
              ? e.message
              : "이름 읽기 상태를 확인하지 못했습니다.",
          );
      }
    };
    timer = setTimeout(() => void poll(), query ? 250 : 0);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [captureId, query, source, receive, view?.job]);
  const act = async (task: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : "요청을 마치지 못했습니다.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  /** 1쪽을 올려 이름 읽기를 시작한다 — 받은 뒤의 화면 상태까지. 거절은 던진다. */
  const send = async (file: File) => {
    setUploading(Date.now());
    const result = await (async () => {
      try {
        const image = await encodeScanPhoto(file);
        return await source.nameStart({
          printedSheetId: issueId,
          ...(assignmentId ? { assignmentId } : {}),
          requestId: crypto.randomUUID(),
          imageDataUrl: image.dataUrl,
        });
      } finally {
        setUploading(undefined);
      }
    })();
    const url = new URL(window.location.href);
    url.searchParams.set("nameCapture", result.id);
    window.history.replaceState(null, "", url);
    setCaptureId(result.id);
    setView(undefined);
    setQuery("");
  };
  const photo = (file?: File) => {
    if (!file) return;
    setCornerFile(undefined);
    setRefused(undefined);
    void act(async () => {
      try {
        await send(file);
      } catch (cause) {
        // 모서리를 못 맞춘 사진 — AI 에 보내기 전에 멈췄다. 다시 찍기 창을 띄운다.
        if (cause instanceof Error && cause.message === SCAN_CORNERS_MISSING) {
          setCornerFile(file);
          return;
        }
        // 그 밖의 거절 — 까닭을 찍는 사람 눈앞에.
        setRefused(scanPhotoRefusal(cause));
        throw cause;
      }
    });
  };
  useEffect(() => {
    if (!bridgeRef) return;
    bridgeRef.current = {
      // 카메라가 띄운 쪽 — 거절의 까닭은 카메라의 상태 카드가 보여 준다.
      send: async (file) => {
        if (inFlight.current)
          return {
            status: "refused",
            reason: "앞선 사진을 올리는 중입니다. 잠시 뒤 다시 찍어 주세요.",
          };
        inFlight.current = true;
        setBusy(true);
        setError("");
        try {
          await send(file);
          return { status: "saved", page: 1 };
        } catch (cause) {
          return { status: "refused", reason: scanPhotoRefusal(cause) };
        } finally {
          inFlight.current = false;
          setBusy(false);
        }
      },
      pickFile: () => input.current?.click(),
      nativeCamera: () => camera.current?.click(),
    };
    return () => {
      bridgeRef.current = null;
    };
  });
  const choose = (studentId: string) =>
    void act(async () => {
      const result = await source.nameAction(captureId!, {
        action: "choose",
        studentId,
      });
      await linked.current(result.id);
    });
  const waiting = busy || !!view?.job;
  return (
    <section aria-label="1쪽 촬영">
      {cornerFile || refused ? (
        <ScanCornerRetry
          reason={cornerFile ? undefined : refused}
          onRetake={() => {
            setCornerFile(undefined);
            setRefused(undefined);
            if (onCamera) onCamera();
            else camera.current?.click();
          }}
          onCancel={() => {
            setCornerFile(undefined);
            setRefused(undefined);
          }}
        />
      ) : null}
      {view?.job ? (
        <ScanProgress
          label={
            view.job === "waiting"
              ? "앞선 요청을 기다리는 중"
              : "1쪽에서 이름과 답을 읽는 중"
          }
          detail={SCAN_JOB_DETAIL}
        />
      ) : uploading ? (
        <ScanProgress label="사진을 올리는 중" startedAt={uploading} />
      ) : null}
      <p className={s.notice}>
        채점하기 전의 답안을 1쪽부터 찍어 주세요. 1쪽의 이름을 읽어 학생을
        찾습니다.
      </p>
      <ScanCornerGuide />
      <ScanPhotoNotice kind={assignmentId ? "spare" : undefined} />
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      <div className={s.actions}>
        <button
          type="button"
          className={s.primary}
          disabled={waiting}
          onClick={() => (onCamera ? onCamera() : camera.current?.click())}
        >
          1쪽 찍기
        </button>
        <button
          type="button"
          disabled={waiting}
          onClick={() => input.current?.click()}
        >
          사진 파일 고르기
        </button>
      </div>
      <input
        className={s.hiddenInput}
        tabIndex={-1}
        aria-label="1쪽 카메라 사진"
        ref={camera}
        type="file"
        accept={SCAN_PHOTO_ACCEPT}
        capture="environment"
        disabled={waiting}
        onChange={(e) => {
          photo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        className={s.hiddenInput}
        tabIndex={-1}
        aria-label="1쪽 사진 파일"
        ref={input}
        type="file"
        accept={SCAN_PHOTO_ACCEPT}
        disabled={waiting}
        onChange={(e) => {
          photo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {captureId ? (
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void act(async () => receive(await source.nameGet(captureId)))
          }
        >
          새로 불러오기
        </button>
      ) : null}
      {view?.job ? (
        <p role="status">
          {view.job === "waiting"
            ? "앞선 요청을 기다리고 있습니다."
            : "1쪽에서 이름과 답을 읽고 있습니다."}{" "}
          화면을 떠나도 계속됩니다.
        </p>
      ) : null}
      {view?.lastError ? (
        <>
          <p role="alert">{view.lastError}</p>
          {!view.writtenName ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void act(async () => {
                  await source.nameAction(captureId!, { action: "retry" });
                  await receive(await source.nameGet(captureId!));
                })
              }
            >
              다시 읽기
            </button>
          ) : null}
        </>
      ) : null}
      {view?.writtenName && !view.submissionId ? (
        <>
          <p>
            {view.lastError ? (
              "다른 화면의 촬영을 확인한 뒤 학생을 다시 골라 주세요."
            ) : (
              <>
                이름으로 학생을 정하지 못했습니다.{" "}
                {view.writtenName.status === "blank"
                  ? "이름 칸이 비어 있습니다."
                  : view.writtenName.status === "read" && view.writtenName.text
                    ? `읽은 이름: ${view.writtenName.text} · ${
                        view.result === "ambiguous"
                          ? "같은 이름의 학생이 여럿입니다."
                          : "명단에 같은 이름이 없습니다."
                      }`
                    : "이름을 또렷하게 읽지 못했습니다."}
              </>
            )}
          </p>
          {view.suggestion ? (
            <>
              <p>
                비슷한 이름: {view.suggestion.name} ·{" "}
                {view.suggestion.className}
              </p>
              <button
                type="button"
                disabled={waiting}
                onClick={() => choose(view.suggestion!.id)}
              >
                {view.suggestion.name} 학생으로 연결
              </button>
            </>
          ) : null}
          <button
            ref={opener}
            type="button"
            disabled={waiting}
            onClick={() => setPicker(true)}
          >
            {view.suggestion ? "다른 학생 고르기" : "학생 고르기"}
          </button>
        </>
      ) : null}
      {picker && view ? (
        <PickerDialog
          title="학생 고르기"
          returnFocus={opener}
          onClose={() => setPicker(false)}
          size="fit"
        >
          <div className={s.pickerBody}>
            {view.writtenName?.text ? (
              <p>
                읽은 이름: {view.writtenName.text}.{" "}
                {view.students.some((student) => student.candidate)
                  ? "이름이 같은 학생을 위에 두었습니다."
                  : view.students.some((student) => student.similar)
                    ? "같은 이름은 없어 비슷한 이름을 위에 두었습니다."
                    : "명단에서 같은 이름을 찾지 못했습니다. 이름이나 반으로 찾아 주세요."}
              </p>
            ) : null}
            <label>
              이름·반으로 찾기
              <input value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            {error ? <p role="alert">{error}</p> : null}
            {view.students.map((student) => (
              <div className={s.rosterRow} key={student.id}>
                <span>
                  {student.candidate
                    ? "이름 같음 · "
                    : student.similar
                      ? "비슷한 이름 · "
                      : ""}
                  {student.name} · {student.className}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`${student.name} · ${student.className} 고르기`}
                  onClick={() => choose(student.id)}
                >
                  고르기
                </button>
              </div>
            ))}
            {!view.students.length ? (
              <p>찾는 학생이 없습니다. 이름이나 반으로 찾아 주세요.</p>
            ) : null}
            {view.hasMoreStudents ? (
              <p>더 있습니다. 이름이나 반을 입력해 좁혀 주세요.</p>
            ) : null}
          </div>
        </PickerDialog>
      ) : null}
    </section>
  );
}
