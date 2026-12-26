"use client";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { aiImageReducedWarning } from "@/components/unified/aiImageBudget";
import type {
  ScanIssueView,
  ScanSubmissionView,
} from "@/contracts/conceptBlankScanApi.contract";
import {
  scanDestination,
  type ScanDestination,
} from "@/lib/concept-blank/scan/navigation";
import { ScanAssignmentBand, ScanPhotoNotice } from "./ScanAssignmentBand";
import { ScanNameCapture, type ScanNameBridge } from "./ScanNameCapture";
import { ScanCamera, type ScanShotResult } from "./ScanCamera";
import { scanCameraAvailable, type ScanCameraOpener } from "./cameraFeed";
import { ScanWrittenName } from "./ScanWrittenName";
import { ScanRequestError, scanSource, type ScanSource } from "./api";
import { readFailure } from "../../readFailure";
import { pollRead } from "../../pollRead";
import { encodeScanPhoto, SCAN_PHOTO_ACCEPT } from "./image";
import { SCAN_STATE_NAMES, scanIsPublished } from "./view";
import { ScanPhotoPreview } from "./ScanPhoto";
import { ScanResults } from "./ScanResults";
import { SCAN_JOB_DETAIL, ScanProgress, scanJobLabel } from "./ScanProgress";
import s from "./scan.module.css";
import {
  ScanCornerGuide,
  ScanCornerRetry,
  scanPhotoRefusal,
} from "./ScanCornerGuide";
import { SCAN_CORNERS_MISSING } from "@/contracts/conceptBlankScanPhoto.contract";

const stateName = SCAN_STATE_NAMES;
const ENDED_CAPTURE =
  "이 촬영은 종료됐습니다. 같은 지면에서 다시 시작해 주세요.";
const notFound = (error: unknown) =>
  error instanceof ScanRequestError && error.status === 404;
export default function ScanApp({
  destination,
  source = scanSource,
  liveCamera,
}: {
  destination: ScanDestination;
  source?: ScanSource;
  /** 시험용 — 화면 안 카메라를 쓸지와 가짜 영상 */
  liveCamera?: {
    available: boolean;
    open?: ScanCameraOpener;
    read?: Parameters<typeof ScanCamera>[0]["read"];
    interval?: number;
  };
}) {
  const [issue, setIssue] = useState<ScanIssueView>();
  const [stopped, setStopped] = useState(false);
  const assigned = issue?.assignment?.kind === "assigned";
  const issuedId = useRef<string>(undefined);
  const [view, setView] = useState<ScanSubmissionView>();
  const [student, setStudent] = useState<ScanIssueView["students"][number]>();
  const [page, setPage] = useState(destination.page);
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState("");
  const [loginRequired, setLoginRequired] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ label: string; at: number }>();
  const [deleting, setDeleting] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  const [observedAt, setObservedAt] = useState(0);
  const inFlight = useRef(false);
  const pickerButton = useRef<HTMLButtonElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [cornerFile, setCornerFile] = useState<File>();
  const [refused, setRefused] = useState<string>();
  const upload = useRef<HTMLInputElement>(null);
  // 화면 안 카메라(원장님 2026-12-04) — 1쪽 이름 읽기 동안 찍은 2쪽 이후는 학생이 정해질 때까지 담아 둔다.
  const [cameraOpen, setCameraOpen] = useState(false);
  const [retakePage, setRetakePage] = useState<number>();
  const nameBridge = useRef<ScanNameBridge | null>(null);
  const held = useRef<{ file: File; page: number }[]>([]);
  const [nameSent, setNameSent] = useState(false);
  const latest = useRef<ScanSubmissionView>(undefined);
  const uploads = useRef<Promise<unknown>>(Promise.resolve());
  const startKey = useRef<{ studentId?: string; requestId: string }>(undefined);
  // 원장님 2026-12-04 «전혀 이어서 찍기가 되지 않고 첫화면부터» — 2쪽 이후의 QR 로 열었고
  // 찍다 만 답안이 하나뿐이면 그 답안을 바로 연다. 여럿이면 펼친 «이전에 찍은 답안»에서 고른다.
  const resume = useRef(
    !destination.submission && !destination.nameCapture && destination.page > 1,
  );
  const acceptView = useCallback(
    (next: ScanSubmissionView) => {
      if (
        next.printedSheetId !== (destination.p ?? issuedId.current) ||
        next.assignmentId !== destination.a
      )
        throw new Error("이 지면에 제출한 답안이 아닙니다.");
      latest.current = next;
      setView(next);
      setObservedAt(Date.now());
    },
    [destination.p, destination.a],
  );
  // 취소되거나 만료된 제출 번호만 버린다. 원래 부·쪽은 유지하고 다음 시작에 새 번호를 쓴다.
  const leaveSubmission = useCallback(
    (id: string) => {
      if (!destination.a || (latest.current && latest.current.id !== id))
        return;
      latest.current = undefined;
      startKey.current = undefined;
      held.current = [];
      setView(undefined);
      setRefused(undefined);
      setCornerFile(undefined);
      setRetakePage(undefined);
      setCameraOpen(false);
      setNameSent(false);
      setNotice("");
      setIssue(
        (prev) =>
          prev && {
            ...prev,
            submissions: prev.submissions.filter((item) => item.id !== id),
          },
      );
      window.history.replaceState(
        null,
        "",
        scanDestination({
          a: destination.a,
          page: destination.page,
          part: destination.part,
        }),
      );
    },
    [destination.a, destination.page, destination.part],
  );
  const readSubmission = useCallback(
    async (id: string, signal?: AbortSignal) => {
      try {
        return await (signal ? source.get(id, signal) : source.get(id));
      } catch (cause) {
        if (destination.a && !signal?.aborted && notFound(cause)) {
          leaveSubmission(id);
          throw new ScanRequestError(ENDED_CAPTURE, 404);
        }
        throw cause;
      }
    },
    [destination.a, leaveSubmission, source],
  );
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const next =
          destination.a !== undefined
            ? await source.assignment(destination.a, "", controller.signal)
            : await source.issue(destination.p, "", controller.signal);
        if (
          next.assignment?.id !== destination.a ||
          (next.assignment?.kind === "assigned" && next.students.length !== 1)
        )
          throw new Error("배정된 학생지를 다시 확인해 주세요.");
        if (destination.page > next.pageCount)
          throw new Error("지면의 쪽 번호를 확인해 주세요.");
        if (controller.signal.aborted) return;
        issuedId.current = next.id;
        setIssue(next);
        if (next.role === "student" || next.assignment?.kind === "assigned")
          setStudent(next.students[0]);
        const capturing =
          resume.current && next.role === "teacher"
            ? next.submissions.filter((entry) => entry.state === "capturing")
            : [];
        const resumeId =
          next.assignment && next.submissions.length === 1
            ? next.submissions[0].id
            : capturing.length === 1
              ? capturing[0].id
              : undefined;
        resume.current = false;
        const opening = destination.submission ?? resumeId;
        if (opening) {
          const nextView = await readSubmission(opening, controller.signal);
          if (controller.signal.aborted) return;
          acceptView(nextView);
          if (resumeId)
            window.history.replaceState(
              null,
              "",
              scanDestination({
                ...(destination.a !== undefined
                  ? { a: destination.a }
                  : { p: destination.p }),
                page: destination.page,
                part: destination.part,
                submission: resumeId,
              }),
            );
        }
      } catch (cause) {
        if (!controller.signal.aborted)
          setError(
            cause instanceof Error ? cause.message : "지면을 열지 못했습니다.",
          );
      }
    })();
    return () => controller.abort();
  }, [
    destination.p,
    destination.a,
    destination.page,
    destination.part,
    destination.submission,
    source,
    acceptView,
    readSubmission,
    loadVersion,
  ]);
  const refresh = useCallback(async () => {
    if (view) acceptView(await readSubmission(view.id));
  }, [view, readSubmission, acceptView]);
  const refreshAndFinish = async (missingId?: string) => {
    try {
      await refresh();
    } catch (cause) {
      // 사진 요청이 404였으면 뒤이은 일시 장애로 사라진 제출에 갇히지 않게 한다.
      if (missingId && !notFound(cause)) {
        leaveSubmission(missingId);
        throw new ScanRequestError(ENDED_CAPTURE, 404);
      }
      throw cause;
    } finally {
      setProgress(undefined);
    }
  };
  const pollingId = view?.id;
  const pollingKind = view?.job?.kind;
  useEffect(() => {
    if (!pollingId || !pollingKind) return;
    const controller = new AbortController();
    const stop = pollRead(
      async () => {
        const next = await readSubmission(pollingId, controller.signal);
        if (controller.signal.aborted) return false;
        setLoginRequired(false);
        acceptView(next);
        return next.job?.kind === pollingKind;
      },
      () => 2500,
      (cause) => {
        if (readFailure(cause) === "login") {
          setLoginRequired(true);
          return;
        }
        setError(
          cause instanceof Error
            ? cause.message
            : "처리 상태를 확인하지 못했습니다.",
        );
      },
      1200,
    );
    return () => {
      stop();
      controller.abort();
    };
  }, [pollingId, pollingKind, readSubmission, acceptView]);
  const run = async (task: () => Promise<void>, propagate = false) => {
    if (inFlight.current) {
      if (propagate) throw new Error("앞선 저장을 마친 뒤 다시 시도해 주세요.");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "요청을 마치지 못했습니다.",
      );
      if (propagate) throw cause;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  // 카메라를 닫을 때 먼저 보낸 사진이 있으면 그 결과를 기다린다. 서버도 같은
  // 교사·배정지와 사진 유무를 잠금 안에서 검사하므로 다른 탭의 사진은 지워지지 않는다.
  const cancelEmpty = () => {
    if (issue?.assignment?.kind !== "assigned" || issue.role !== "teacher")
      return;
    const copy = issue.assignment.id;
    void run(async () => {
      await uploads.current;
      const target = latest.current;
      if (
        !target ||
        target.assignmentId !== copy ||
        target.state !== "capturing" ||
        target.photos.length ||
        target.job
      )
        return;
      try {
        await source.cancelEmpty(target.id, copy);
      } catch (cause) {
        if (notFound(cause)) {
          leaveSubmission(target.id);
          return;
        }
        // 다른 탭이 사진을 먼저 저장했다면 그 사진을 재확인할 수 있게 한다.
        if (cause instanceof ScanRequestError && cause.status === 409) {
          const saved = await readSubmission(target.id);
          if (latest.current?.id !== target.id) return;
          acceptView(saved);
          if (saved.photos.length || saved.job || saved.state !== "capturing")
            return;
        }
        throw cause;
      }
      leaveSubmission(target.id);
    });
  };
  const cancelPicker = useEffectEvent(cancelEmpty);
  useEffect(() => {
    if (!assigned || !view?.id) return;
    const inputs = [camera.current, upload.current];
    const onCancel = () => cancelPicker();
    // 파일 선택창의 cancel은 React의 input 이벤트 속성에 없다.
    for (const input of inputs) input?.addEventListener("cancel", onCancel);
    return () => {
      for (const input of inputs)
        input?.removeEventListener("cancel", onCancel);
    };
  }, [assigned, view?.id, stopped]);
  const stopAssignment = () => {
    setCameraOpen(false);
    setStopped(true);
    cancelEmpty();
  };
  const open = async (id: string) => {
    acceptView(await readSubmission(id));
    window.history.replaceState(
      null,
      "",
      scanDestination({ ...destination, submission: id }),
    );
  };
  const begin = async () => {
    if (!issue) throw new Error("지면을 먼저 확인해 주세요.");
    if (!startKey.current || startKey.current.studentId !== student?.id)
      startKey.current = {
        studentId: student?.id,
        requestId: crypto.randomUUID(),
      };
    const result = await source
      .start({
        printedSheetId: issue.id,
        ...(issue.assignment ? { assignmentId: issue.assignment.id } : {}),
        ...(issue.role === "teacher" && !assigned
          ? { studentId: student?.id }
          : {}),
        requestId: startKey.current.requestId,
      })
      .catch((cause: unknown) => {
        if (cause instanceof ScanRequestError && cause.status === 409)
          startKey.current = undefined;
        throw cause;
      });
    await open(result.id);
  };
  const start = () =>
    run(async () => {
      // 배정지를 대조만 한 경우에는 빈 제출을 만들지 않는다.
      if (!assigned || !cameraReady) await begin();
      if (cameraReady) setCameraOpen(true);
    });
  const photoInput = (file?: File) => {
    if (!file || !view) return;
    setCornerFile(undefined);
    setRefused(undefined);
    void run(async () => {
      setProgress({ label: "사진을 올리는 중", at: Date.now() });
      let missingId: string | undefined;
      try {
        const encoded = await encodeScanPhoto(file).catch((cause: unknown) => {
          setRefused(scanPhotoRefusal(cause));
          throw cause;
        });
        const result = await source
          .photo(view.id, {
            revision: view.revision,
            imageDataUrl: encoded.dataUrl,
          })
          .catch((cause: unknown) => {
            if (view.assignmentId && notFound(cause)) {
              missingId = view.id;
              throw cause;
            }
            // 모서리를 못 맞춘 사진 — 오류 줄 대신 다시 찍기 창을 띄운다.
            if (
              cause instanceof Error &&
              cause.message === SCAN_CORNERS_MISSING
            ) {
              setCornerFile(file);
              return null;
            }
            // 그 밖의 거절 — 까닭을 찍는 사람 눈앞에(이유 줄은 찍기 단추 위로 밀려 안 보인다).
            setRefused(scanPhotoRefusal(cause));
            throw cause;
          });
        if (!result) return;
        setPage(result.page);
        setNotice(
          [
            `${result.page}쪽 사진을 저장했습니다.`,
            result.page !== page ? "사진의 QR을 보고 그 쪽에 넣었습니다." : "",
            encoded.reducedTo ? aiImageReducedWarning(encoded.reducedTo) : "",
          ]
            .filter(Boolean)
            .join(" "),
        );
      } finally {
        await refreshAndFinish(missingId);
      }
    });
  };
  /** 카메라가 찍은 한 장을 올린다 — 거절은 카메라의 상태 카드로 돌려준다(오류 줄 · 창을 띄우지 않는다). */
  const uploadShot = useCallback(
    async (file: File): Promise<ScanShotResult> => {
      const target = latest.current;
      if (!target)
        return { status: "refused", reason: "답안을 아직 열지 못했습니다." };
      try {
        const encoded = await encodeScanPhoto(file);
        const saved = await source.photo(target.id, {
          revision: target.revision,
          imageDataUrl: encoded.dataUrl,
        });
        const next = await readSubmission(target.id);
        acceptView(next);
        setPage(saved.page);
        return { status: "saved", page: saved.page };
      } catch (cause) {
        if (target.assignmentId && notFound(cause)) {
          leaveSubmission(target.id);
          setError(ENDED_CAPTURE);
        }
        return { status: "refused", reason: scanPhotoRefusal(cause) };
      }
    },
    [source, readSubmission, leaveSubmission, acceptView],
  );
  // 올리기는 한 줄로 — 담아 둔 쪽과 새로 찍은 쪽이 같은 판(revision)을 들고 겹치지 않게.
  const serialUpload = useCallback(
    (file: File) => {
      const task = uploads.current.then(() => uploadShot(file));
      uploads.current = task;
      return task;
    },
    [uploadShot],
  );
  const cameraShot = async (
    file: File,
    shotPage: number,
  ): Promise<ScanShotResult> => {
    if (assigned && !latest.current) {
      const first = uploads.current.then(async (): Promise<ScanShotResult> => {
        try {
          if (!latest.current) await begin();
          return uploadShot(file);
        } catch (cause) {
          return { status: "refused", reason: scanPhotoRefusal(cause) };
        }
      });
      uploads.current = first;
      return first;
    }
    if (latest.current) return serialUpload(file);
    if (shotPage === 1 && !nameSent && nameBridge.current) {
      const result = await nameBridge.current.send(file);
      if (result.status !== "refused") setNameSent(true);
      return result;
    }
    held.current = [
      ...held.current.filter((shot) => shot.page !== shotPage),
      { file, page: shotPage },
    ];
    return { status: "held", page: shotPage };
  };
  const reportFileResult = (result: ScanShotResult) => {
    if (result.status === "refused") setRefused(result.reason);
  };
  // 이름으로 학생이 정해지면 담아 둔 쪽을 차례로 올린다.
  const heldFor = view?.id;
  useEffect(() => {
    if (!heldFor || !held.current.length) return;
    const shots = held.current;
    held.current = [];
    setProgress({ label: "담아 둔 사진을 올리는 중", at: Date.now() });
    void Promise.all(
      shots.map((shot) =>
        serialUpload(shot.file).then((result) => {
          if (result.status === "refused")
            setRefused(`${shot.page}쪽: ${result.reason}`);
        }),
      ),
    ).finally(() => setProgress(undefined));
  }, [heldFor, cameraOpen, serialUpload]);
  const cameraReady =
    (liveCamera?.available ?? scanCameraAvailable()) &&
    !!issue?.capture?.length;
  const openCamera = (fallback: () => void) => {
    if (cameraReady) setCameraOpen(true);
    else fallback();
  };
  const job = (kind: "read" | "grade") =>
    run(async () => {
      if (!view) return;
      setProgress({
        label: kind === "read" ? "사진에서 답을 읽는 중" : "답을 채점하는 중",
        at: Date.now(),
      });
      try {
        await source.job(view.id, { revision: view.revision, kind });
      } finally {
        await refreshAndFinish();
      }
    });
  // 1쪽짜리 지면처럼 읽기가 촬영 때 끝난 답안도 바로 채점한다(운영 작업 줄은 읽기 뒤 채점을 스스로 잇는다).
  const autoGraded = useRef<string | null>(null);
  useEffect(() => {
    if (
      !view ||
      stopped ||
      view.state !== "checking" ||
      view.job ||
      view.lastError ||
      busy ||
      autoGraded.current === view.id
    )
      return;
    autoGraded.current = view.id;
    void job("grade");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 답안마다 한 번만 시작한다.
  }, [view?.id, view?.state, view?.job, view?.lastError, busy, stopped]);
  const published = view ? scanIsPublished(view) : false;
  const locked = busy || !!view?.job;
  const photo = view?.photos.find((p) => p.page === page);
  const missing =
    view?.snapshot.pages
      .filter(
        (p) =>
          !view.photos.some(
            (image) => image.page === p.number && image.available,
          ),
      )
      .map((p) => p.number) ?? [];
  const canReclaim =
    !!view?.job &&
    !view.job.waiting &&
    observedAt - Date.parse(view.job.startedAt) >= 360_000;
  const stage = published
    ? "결과"
    : view?.state === "checking"
      ? "읽은 답 확인"
      : "답안 촬영";
  const jobStarted = view?.job ? Date.parse(view.job.startedAt) : undefined;
  if (loginRequired)
    return (
      <main className={s.app}>
        <p className={s.error} role="alert">
          로그인 확인이 필요합니다.
        </p>
      </main>
    );
  return (
    <main className={s.app}>
      {cameraOpen && issue?.capture?.length ? (
        <ScanCamera
          pages={issue.capture}
          sheetId={issue.id}
          assignmentIssue={issue.assignment ? issue : undefined}
          onMismatch={assigned ? stopAssignment : undefined}
          saved={[
            ...new Set(
              view?.photos.filter((p) => p.available).map((p) => p.page) ?? [],
            ),
          ]}
          needsFirst={!assigned && !view && !nameSent}
          retakePage={retakePage}
          onShot={cameraShot}
          onClose={() => {
            setCameraOpen(false);
            setRetakePage(undefined);
            cancelEmpty();
          }}
          onPickFile={() => {
            setCameraOpen(false);
            if (view || assigned) upload.current?.click();
            else nameBridge.current?.pickFile();
          }}
          onNative={() => {
            setCameraOpen(false);
            if (view || assigned) camera.current?.click();
            else nameBridge.current?.nativeCamera();
          }}
          open={liveCamera?.open}
          read={liveCamera?.read}
          interval={liveCamera?.interval}
        />
      ) : null}
      {cornerFile || refused ? (
        <ScanCornerRetry
          reason={cornerFile ? undefined : refused}
          onRetake={() => {
            setCornerFile(undefined);
            setRefused(undefined);
            openCamera(() => camera.current?.click());
          }}
          onCancel={() => {
            setCornerFile(undefined);
            setRefused(undefined);
            cancelEmpty();
          }}
        />
      ) : null}
      {view?.job && !canReclaim ? (
        <ScanProgress
          label={scanJobLabel(view.job)}
          detail={SCAN_JOB_DETAIL}
          startedAt={jobStarted}
        />
      ) : progress ? (
        <ScanProgress label={progress.label} startedAt={progress.at} />
      ) : null}
      <section
        hidden={cameraOpen && !!issue?.capture?.length}
        inert={cameraOpen && !!issue?.capture?.length}
        className={`${s.surface} ${view?.role === "teacher" && published ? s.teacher : ""}`}
      >
        <header className={s.head}>
          <p>오늘 수학 · 개념 백지</p>
          <h1>{stage}</h1>
          {/* 기본 제목은 위 줄의 «개념 백지»와 같다 — 고유한 지면 제목만 보인다(Codex 협의 B3). */}
          {!issue ? (
            <p>발행 지면 확인</p>
          ) : issue.title !== "개념 백지" ? (
            <p>{issue.title}</p>
          ) : null}
        </header>
        <div className={s.body}>
          {error ? (
            <p className={s.error} role="alert">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p className={s.notice} role="status">
              {notice}
            </p>
          ) : null}
          {issue?.assignment && !published ? (
            <ScanAssignmentBand issue={issue} />
          ) : null}
          {stopped ? (
            <section role="alert">
              <h2>연결을 멈췄습니다</h2>
              <p>
                본인 지면이나 여분에 다시 작성한 뒤 그 지면의 QR을 열어 주세요.
              </p>
              {view?.photos.length ? (
                <p>
                  저장한 사진은 다른 학생에게 옮기지 않습니다. 잘못 찍은 사진은
                  해당 답안에서 삭제해 주세요.
                </p>
              ) : null}
              <button
                type="button"
                disabled={busy}
                onClick={() => setStopped(false)}
              >
                같은 지면 다시 확인
              </button>
            </section>
          ) : !issue ? (
            <div className={s.empty}>
              {error ? (
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setLoadVersion((v) => v + 1);
                  }}
                >
                  다시 열기
                </button>
              ) : (
                <p role="status">지면을 확인하고 있습니다.</p>
              )}
            </div>
          ) : !view ? (
            <>
              {issue.role === "teacher" && !assigned ? (
                // 원장님 2026-11-25: 이름 칸을 따로 찍지 않는다 — 1쪽 전체를 찍으면 이름을 읽어 학생을 찾는다.
                <ScanNameCapture
                  issueId={issue.id}
                  assignmentId={issue.assignment?.id}
                  source={source}
                  onLinked={open}
                  onCamera={
                    cameraReady
                      ? () => {
                          setNameSent(false);
                          held.current = [];
                          setCameraOpen(true);
                        }
                      : undefined
                  }
                  bridgeRef={nameBridge}
                />
              ) : (
                <>
                  {!assigned ? (
                    <div className={s.owner}>
                      <p>
                        {student
                          ? `${student.name} · ${student.className}`
                          : "학생 정보를 불러오고 있습니다."}
                      </p>
                    </div>
                  ) : null}
                  <p className={s.notice}>채점하기 전의 답안을 찍어 주세요.</p>
                  <ScanCornerGuide />
                  {issue.assignment ? (
                    <ScanPhotoNotice kind={issue.assignment.kind} />
                  ) : null}
                  <button
                    type="button"
                    className={s.primary}
                    disabled={busy || !student}
                    onClick={() => void start()}
                  >
                    답안 촬영 시작
                  </button>
                  {assigned ? (
                    <>
                      <button
                        type="button"
                        className={s.mismatch}
                        disabled={busy}
                        onClick={stopAssignment}
                      >
                        다른 학생 지면
                      </button>
                      <input
                        hidden
                        ref={camera}
                        type="file"
                        accept={SCAN_PHOTO_ACCEPT}
                        capture="environment"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file)
                            void cameraShot(file, page).then(reportFileResult);
                          e.target.value = "";
                        }}
                      />
                      <input
                        hidden
                        ref={upload}
                        type="file"
                        accept={SCAN_PHOTO_ACCEPT}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file)
                            void cameraShot(file, page).then(reportFileResult);
                          e.target.value = "";
                        }}
                      />
                    </>
                  ) : null}
                </>
              )}
              {issue.submissions.length ? (
                <details
                  open={issue.submissions.some(
                    (entry) => entry.state === "capturing",
                  )}
                >
                  <summary>이전에 찍은 답안</summary>
                  <ul className={s.checklist}>
                    {issue.submissions.map((entry) => (
                      <li key={entry.id}>
                        <span>
                          {entry.studentName} · {stateName[entry.state]}
                          <span className={s.meta}>
                            {new Date(entry.createdAt).toLocaleDateString(
                              "ko-KR",
                            )}
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void run(() => open(entry.id))}
                        >
                          {entry.state === "capturing"
                            ? "이어 찍기"
                            : "답안 열기"}
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </>
          ) : (
            <>
              {!assigned || published ? (
                <div className={s.owner}>
                  <p>
                    <b>{view.student.name}</b> · {view.student.className}
                  </p>
                  <span>{stateName[view.state]}</span>
                </div>
              ) : null}
              {!published && !assigned ? <ScanWrittenName view={view} /> : null}
              {assigned && !published ? (
                <button
                  type="button"
                  disabled={locked}
                  onClick={stopAssignment}
                >
                  다른 학생 지면
                </button>
              ) : null}
              {view.canChangeStudent ? (
                <button
                  type="button"
                  ref={pickerButton}
                  disabled={locked}
                  onClick={() => setPicker(true)}
                >
                  학생 바꾸기
                </button>
              ) : null}
              {view.lastError ? (
                <p className={s.error} role="alert">
                  {view.lastError} 저장된 사진과 읽은 답은 유지됩니다.
                </p>
              ) : null}
              {view.job ? (
                <div className={s.notice} role="status">
                  <p>
                    {view.job.waiting
                      ? "앞선 요청을 기다리고 있습니다."
                      : view.job.kind === "read"
                        ? "사진에서 답을 읽고 있습니다."
                        : "확인한 답을 채점하고 있습니다."}{" "}
                    화면을 떠나도 계속됩니다.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void run(refresh)}
                  >
                    새로 불러오기
                  </button>
                  {canReclaim ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void job(view.job!.kind)}
                    >
                      멈춘 처리 다시 시작
                    </button>
                  ) : null}
                </div>
              ) : null}
              {published ? (
                <ScanResults
                  view={view}
                  busy={busy}
                  source={source}
                  onPage={setPage}
                  save={(input) =>
                    run(async () => {
                      await source.override(view.id, input);
                      await refresh();
                    }, true)
                  }
                />
              ) : (
                <>
                  <label>
                    현재 쪽
                    <select
                      value={page}
                      disabled={busy}
                      onChange={(e) => setPage(Number(e.target.value))}
                    >
                      {view.snapshot.pages.map((p) => (
                        <option value={p.number} key={p.number}>
                          {p.number}/{view.snapshot.pageCount}쪽
                        </option>
                      ))}
                    </select>
                  </label>
                  {view.state === "checking" ? (
                    // 원장님 2026-11-25 «지금은 채점만 하면 됨» — 읽은 답을 고치는 단계 없이 바로 채점한다.
                    <div className={s.notice}>
                      {view.job ? null : view.lastError ? (
                        <p>답은 읽었습니다. 채점을 다시 시도해 주세요.</p>
                      ) : (
                        <p role="status">답을 읽었습니다. 채점을 시작합니다.</p>
                      )}
                      {view.job ? null : (
                        <button
                          className={s.primary}
                          type="button"
                          disabled={locked}
                          onClick={() => void job("grade")}
                        >
                          {view.lastError ? "다시 채점하기" : "채점하기"}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className={s.camera}>
                      {/* 다 찍으면 주 행동은 아래 «답 읽기» 하나(Codex 협의 B5). */}
                      <h2>
                        {missing.length
                          ? `${missing[0]}쪽 찍기`
                          : "모든 쪽을 찍었습니다"}
                      </h2>
                      {missing.length ? (
                        <>
                          <ScanCornerGuide />
                          <p>기울어져도 반듯하게 펴서 저장합니다.</p>
                        </>
                      ) : null}
                      <div className={s.actions}>
                        <button
                          className={missing.length ? s.primary : undefined}
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            openCamera(() => camera.current?.click())
                          }
                        >
                          {missing.length ? "사진 찍기" : "다시 찍기"}
                        </button>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => upload.current?.click()}
                        >
                          사진 파일 고르기
                        </button>
                      </div>
                    </div>
                  )}
                  <input
                    className={s.hiddenInput}
                    tabIndex={-1}
                    aria-label="카메라 사진"
                    ref={camera}
                    type="file"
                    accept={SCAN_PHOTO_ACCEPT}
                    capture="environment"
                    disabled={locked}
                    onChange={(e) => {
                      photoInput(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <input
                    className={s.hiddenInput}
                    tabIndex={-1}
                    aria-label="사진 파일"
                    ref={upload}
                    type="file"
                    accept={SCAN_PHOTO_ACCEPT}
                    disabled={locked}
                    onChange={(e) => {
                      photoInput(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <ScanPhotoNotice kind={issue.assignment?.kind} />
                  {view.photos.length ? (
                    <PaperStrip
                      label="찍은 쪽"
                      hint="누르면 크게 봅니다"
                      maxScale={0.18}
                      pages={view.photos.map((image) => ({
                        key: image.id,
                        node: (
                          <ScanPhotoPreview
                            photo={image}
                            submissionId={view.id}
                            source={source}
                          />
                        ),
                        caption: `${image.page}쪽 · ${image.available ? "촬영됨" : "지워짐"}`,
                        enlargeLabel: image.available
                          ? `${image.page}쪽 사진 확대`
                          : undefined,
                      }))}
                    />
                  ) : null}
                  <ul className={s.checklist}>
                    {view.snapshot.pages.map((p) => (
                      <li key={p.number}>
                        <span>
                          {p.number}쪽 ·{" "}
                          {missing.includes(p.number) ? "촬영 필요" : "촬영됨"}
                        </span>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => {
                            setPage(p.number);
                            if (missing.includes(p.number))
                              upload.current?.click();
                            else {
                              // «N쪽 다시 찍기»는 카메라로 — 그 쪽은 바로 다시 찍을 수 있게 연다.
                              setRetakePage(p.number);
                              openCamera(() => camera.current?.click());
                            }
                          }}
                        >
                          {missing.includes(p.number)
                            ? `${p.number}쪽 사진 고르기`
                            : `${p.number}쪽 다시 찍기`}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {missing.length ? (
                    <p className={s.notice}>
                      {missing.join(" · ")}쪽이 빠졌습니다. 모든 쪽을 찍어야
                      답을 읽습니다.
                    </p>
                  ) : null}
                </>
              )}
              {/* 원장님 2026-12-04 — 폰에서 «답 읽기 · 다른 답안 보기 · 새로 불러오기»를 한 줄에. */}
              <div className={s.actions}>
                {!published && view.state !== "checking" ? (
                  <button
                    type="button"
                    className={s.primary}
                    disabled={locked || !!missing.length}
                    onClick={() => void job("read")}
                  >
                    {view.lastError ? "다시 읽기" : "답 읽기"}
                  </button>
                ) : null}
                {!issue.assignment ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      window.location.assign(
                        // 1쪽으로 — 2쪽 QR 로 연 화면이 같은 답안을 다시 열지 않게(resume).
                        scanDestination({
                          ...destination,
                          page: 1,
                          submission: undefined,
                          nameCapture: undefined,
                        }),
                      )
                    }
                  >
                    다른 답안 보기
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(refresh)}
                >
                  새로 불러오기
                </button>
                {view.role === "teacher" && photo?.available ? (
                  <button
                    type="button"
                    ref={deleteButton}
                    disabled={locked}
                    onClick={() => setDeleting(true)}
                  >
                    {page}쪽 사진 삭제
                  </button>
                ) : null}
              </div>
            </>
          )}
        </div>
      </section>
      {picker && issue ? (
        <StudentPicker
          issue={issue}
          source={source}
          opener={pickerButton}
          close={() => setPicker(false)}
          choose={(value) => {
            setPicker(false);
            if (view)
              void run(async () => {
                await source.assignStudent(view.id, {
                  studentId: value.id,
                  revision: view.revision,
                });
                await refresh();
              });
            else setStudent(value);
          }}
        />
      ) : null}
      {deleting && view && photo ? (
        <PickerDialog
          title={`${page}쪽 사진 삭제`}
          returnFocus={deleteButton}
          onClose={() => setDeleting(false)}
          size="fit"
        >
          <div className={s.pickerBody}>
            <p>
              이 사진을 삭제하면 다시 대조할 수 없습니다. 읽은 글·직접 입력·판정
              이력은 남습니다.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const result = await source.remove(
                    view.id,
                    photo.id,
                    view.revision,
                  );
                  await refresh();
                  setDeleting(false);
                  setNotice(
                    result.deleted
                      ? "사진을 삭제했습니다."
                      : "사진 열람을 막았습니다. 삭제는 다음 정리에서 다시 시도합니다.",
                  );
                })
              }
            >
              사진 삭제 확인
            </button>
          </div>
        </PickerDialog>
      ) : null}
    </main>
  );
}

function StudentPicker({
  issue,
  source,
  opener,
  close,
  choose,
}: {
  issue: ScanIssueView;
  source: ScanSource;
  opener: RefObject<HTMLButtonElement | null>;
  close: () => void;
  choose: (student: ScanIssueView["students"][number]) => void;
}) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(issue);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        void (
          issue.assignment
            ? source.assignment(issue.assignment.id, query, controller.signal)
            : source.issue(issue.id, query, controller.signal)
        ).then(setResult, (cause) => {
          if (!controller.signal.aborted)
            setError(
              cause instanceof Error
                ? cause.message
                : "학생을 찾지 못했습니다.",
            );
        }),
      250,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [source, issue.id, issue.assignment, query]);
  return (
    <PickerDialog
      title="학생 고르기"
      returnFocus={opener}
      onClose={close}
      size="fit"
    >
      <div className={s.pickerBody}>
        <label>
          이름·반으로 찾기
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setError("");
            }}
          />
        </label>
        {error ? <p role="alert">{error}</p> : null}
        {result.students.map((student) => (
          <div className={s.rosterRow} key={student.id}>
            <span>
              {student.name} · {student.className}
            </span>
            <button
              type="button"
              aria-label={`${student.name} · ${student.className} 고르기`}
              onClick={() => choose(student)}
            >
              고르기
            </button>
          </div>
        ))}
        {!result.students.length ? (
          <p>이 지면에 제출할 수 있는 학생이 없습니다.</p>
        ) : null}
        {result.hasMoreStudents ? (
          <p>더 있습니다. 이름이나 반을 입력해 좁혀 주세요.</p>
        ) : null}
      </div>
    </PickerDialog>
  );
}
