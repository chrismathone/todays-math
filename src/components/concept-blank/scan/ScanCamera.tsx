"use client";
import type { ScanIssueView } from "@/contracts/conceptBlankScanApi.contract";
import { ScanAssignmentBand } from "./ScanAssignmentBand";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ScanCapturePage } from "@/contracts/conceptBlankScanApi.contract";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import {
  readScanFrame,
  type ScanFrameContext,
  type ScanFrameReading,
} from "@/lib/concept-blank/scan/frame";
import { scanQrTemplates } from "@/lib/concept-blank/scan/qrMatch";
import type { ScanPoint } from "@/lib/concept-blank/scan/registration";
import {
  openScanCameraFeed,
  type ScanCameraFeed,
  type ScanCameraOpener,
} from "./cameraFeed";
import { scanPhotoRefusal } from "./ScanCornerGuide";
import s from "./scan.module.css";

/** 찍은 한 장을 받은 결과 — 저장 · (이름 읽기가 끝날 때까지) 담아 둠 · 거절. */
export type ScanShotResult =
  | { status: "saved"; page: number }
  | { status: "held"; page: number }
  | { status: "refused"; reason: string };

const CORNER_NAMES = ["왼쪽 위", "오른쪽 위", "오른쪽 아래", "왼쪽 아래"];
const CORNER_ARROWS = ["↖", "↗", "↘", "↙"];
const READY_HINT = "네 모서리가 보이면 찍기가 켜집니다";
const UNSEEN: ScanFrameReading = {
  corners: [null, null, null, null],
  qr: "unchecked",
  page: null,
  ready: false,
  paper: null,
};

type Seen = { reading: ScanFrameReading; width: number; height: number };
type Card = {
  tone: "warn" | "ok" | "saved" | "plain";
  badge?: string;
  title: string;
  detail?: string;
  action?: { label: string; run: () => void };
};

function cameraFailure(cause: unknown) {
  const name = cause instanceof Error ? cause.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "카메라 권한이 꺼져 있습니다. 브라우저 설정에서 카메라를 허용하거나 폰 카메라로 찍어 주세요.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "쓸 수 있는 카메라를 찾지 못했습니다. 폰 카메라로 찍어 주세요.";
  return "카메라를 켜지 못했습니다. 폰 카메라로 찍어 주세요.";
}

/**
 * 화면 안 카메라 — 원장님 2026-12-04 «전용 카메라 앱» · Wire B «모서리를 짚고, 찍기는 직접» ·
 * Hi-fi H5(종이 테두리) + H1(모서리 표기) · «qr은 한번만 하고 연속 촬영».
 * 네 모서리와 QR 이 다 읽혀야 찍기가 켜진다(자동 촬영 없음). 한 쪽을 저장하면 닫지 않고 다음 쪽을 기다린다.
 * 판정은 서버와 같은 코드(`frame.ts`)이고, 찍은 사진은 지금의 올리기 길을 그대로 탄다 — 마지막 판정은 서버다.
 */
export function ScanCamera({
  pages,
  sheetId,
  assignmentIssue,
  onMismatch,
  saved,
  needsFirst = false,
  retakePage,
  onShot,
  onClose,
  onPickFile,
  onNative,
  open = openScanCameraFeed,
  read = readScanFrame,
  interval = 250,
}: {
  /** 학생지 쪽(표식 넷 · QR 자리) */
  pages: readonly ScanCapturePage[];
  sheetId: string;
  assignmentIssue?: ScanIssueView;
  onMismatch?: () => void;
  /** 카메라를 열기 전에 이미 저장된 쪽 — 다시 찍을 수 있다. */
  saved: readonly number[];
  /** 1쪽의 이름으로 학생을 찾는 중 — 1쪽부터 찍는다. */
  needsFirst?: boolean;
  /** «N쪽 다시 찍기»로 연 쪽 — 저장한 쪽이라도 바로 찍는다. */
  retakePage?: number;
  onShot: (file: File, page: number) => Promise<ScanShotResult>;
  onClose: () => void;
  onPickFile: () => void;
  onNative: () => void;
  open?: ScanCameraOpener;
  read?: (
    frame: Parameters<typeof readScanFrame>[0],
    context: ScanFrameContext,
  ) => ScanFrameReading;
  interval?: number;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const feed = useRef<ScanCameraFeed | null>(null);
  const [failure, setFailure] = useState<string>();
  const [seen, setSeen] = useState<Seen>();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [taken, setTaken] = useState<{ page: number; held: boolean }[]>([]);
  const [sending, setSending] = useState<number>();
  const [refusal, setRefusal] = useState<string>();
  const [last, setLast] = useState<{ page: number; held: boolean }>();
  /** 열기 전에 저장한 쪽은 «다시 찍기»를 눌러야 다시 찍는다(Codex D5 — 넘기다 같은 쪽을 또 찍지 않게). */
  const [retake, setRetake] = useState<number | undefined>(retakePage);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => closeButton.current?.focus(), []);
  const assignmentId = assignmentIssue?.assignment?.id;
  const context = useMemo<ScanFrameContext>(() => {
    const origin =
      typeof window === "undefined"
        ? "http://localhost"
        : window.location.origin;
    const layout: ScanLayoutPage[] = pages.map((page) => ({
      part: "student",
      number: page.number,
      width: page.width,
      height: page.height,
      markers: page.markers,
      qr: page.qr,
      slots: [],
    }));
    const count = Math.max(...pages.map((p) => p.number));
    return {
      sheetId,
      origin,
      pages: layout,
      assignmentId,
      templates: scanQrTemplates(origin, sheetId, count, assignmentId),
    };
  }, [pages, sheetId, assignmentId]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      if (stopped || !feed.current) return;
      try {
        const frame = feed.current.frame();
        if (frame)
          setSeen({
            reading: read(frame, context),
            width: frame.small.width,
            height: frame.small.height,
          });
      } catch {
        // 못 읽은 프레임 — 직전의 «찍기 켜짐»을 남기지 않는다. 다음 프레임이 곧 온다.
        setSeen((prev) => prev && { ...prev, reading: UNSEEN });
      }
      timer = setTimeout(tick, interval);
    };
    open(video.current!).then(
      (opened) => {
        if (stopped) return opened.stop();
        feed.current = opened;
        tick();
      },
      (cause: unknown) => {
        if (!stopped) setFailure(cameraFailure(cause));
      },
    );
    return () => {
      stopped = true;
      clearTimeout(timer);
      feed.current?.stop();
      feed.current = null;
    };
  }, [open, read, context, interval]);

  useEffect(() => {
    const node = stage.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) =>
      setBox({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const numbers = pages.map((p) => p.number);
  const done = new Set([...saved, ...taken.map((t) => t.page)]);
  const takenHere = new Map(taken.map((t) => [t.page, t.held]));
  const next = numbers.find((n) => !done.has(n));
  const allDone = taken.length > 0 && next === undefined;
  useEffect(() => {
    if (allDone) onClose();
  }, [allDone, onClose]);

  const reading = seen?.reading;
  const page = reading?.page ?? null;
  const firstMissing =
    needsFirst && !takenHere.has(1) && page !== null && page !== 1;
  const savedBefore =
    page !== null &&
    saved.includes(page) &&
    !takenHere.has(page) &&
    retake !== page;
  const canShoot =
    !failure &&
    sending === undefined &&
    !!reading?.ready &&
    page !== null &&
    !takenHere.has(page) &&
    !savedBefore &&
    !firstMissing;
  const wasReady = useRef(false);
  useEffect(() => {
    if (canShoot && !wasReady.current) navigator.vibrate?.(30);
    wasReady.current = canShoot;
  }, [canShoot]);

  const savedCard = (entry: { page: number; held: boolean }): Card => ({
    tone: "saved",
    title: entry.held
      ? `${entry.page}쪽을 담아 두었습니다`
      : `${entry.page}쪽을 저장했습니다`,
    detail:
      next !== undefined
        ? `종이를 넘겨 ${next}쪽을 비춰 주세요`
        : entry.held
          ? "학생을 찾으면 올립니다"
          : undefined,
  });
  const found = reading?.corners.filter(Boolean).length ?? 0;
  const missing = reading
    ? reading.corners.flatMap((p, k) => (p ? [] : [k]))
    : [];
  const card: Card =
    sending !== undefined
      ? {
          tone: "plain",
          title: `${sending}쪽을 저장하는 중`,
          detail: "사진을 확인하고 있습니다",
        }
      : refusal
        ? {
            tone: "warn",
            badge: "!",
            title: "사진을 저장하지 못했습니다",
            detail: refusal,
          }
        : !reading
          ? { tone: "plain", title: "카메라를 켜는 중" }
          : page !== null && takenHere.has(page)
            ? savedCard({ page, held: takenHere.get(page)! })
            : savedBefore && reading.ready
              ? {
                  tone: "saved",
                  title: `${page}쪽은 저장했습니다`,
                  detail:
                    next !== undefined
                      ? `종이를 넘겨 ${next}쪽을 비춰 주세요`
                      : "바꾸려면 다시 찍기를 눌러 주세요",
                  action: {
                    label: `${page}쪽 다시 찍기`,
                    run: () => setRetake(page),
                  },
                }
              : last && !canShoot && (page === null || !reading.ready)
                ? savedCard(last)
                : missing.length === 4
                  ? {
                      tone: "warn",
                      badge: "0/4",
                      title: "종이의 네 모서리를 화면에 담아 주세요",
                      detail: "한 걸음 떨어져 종이 전체를 비춰 주세요",
                    }
                  : missing.length
                    ? {
                        tone: "warn",
                        badge: `${found}/4`,
                        title:
                          missing.length === 1
                            ? `${CORNER_NAMES[missing[0]]} 모서리가 안 보입니다`
                            : `모서리 ${missing.length}곳이 안 보입니다`,
                        detail: "한 걸음 떨어져 종이 전체를 비춰 주세요",
                      }
                    : reading.qr === "other-sheet"
                      ? {
                          tone: "warn",
                          badge: "!",
                          title: "다른 지면입니다",
                          detail: "이 지면의 답안을 비춰 주세요",
                        }
                      : reading.qr === "answer-key"
                        ? {
                            tone: "warn",
                            badge: "!",
                            title: "채점표입니다",
                            detail: "학생 답안을 비춰 주세요",
                          }
                        : reading.qr !== "read"
                          ? {
                              tone: "plain",
                              title: "QR 확인 중",
                              detail: "종이를 잠시 고정해 주세요",
                            }
                          : firstMissing
                            ? {
                                tone: "warn",
                                badge: "1",
                                title: "1쪽부터 찍어 주세요",
                                detail: "1쪽의 이름으로 학생을 찾습니다",
                              }
                            : !reading.ready
                              ? {
                                  tone: "warn",
                                  badge: "4/4",
                                  title: "모서리를 맞추는 중",
                                  detail: "종이를 평평하게 펴 주세요",
                                }
                              : {
                                  tone: "ok",
                                  title: "네 모서리 확인",
                                  detail:
                                    "QR 도 읽혔습니다. 지금 찍으면 됩니다",
                                };
  const shown = page !== null && !takenHere.has(page) ? page : (next ?? page);
  const hint =
    sending !== undefined
      ? "저장하는 중"
      : canShoot
        ? "찍어 주세요"
        : card.tone === "saved" && next !== undefined
          ? `${next}쪽을 찾는 중`
          : READY_HINT;

  const shoot = async () => {
    const current = feed.current;
    if (!current || !canShoot || page === null) return;
    setSending(page);
    setRefusal(undefined);
    try {
      const file = await current.shot();
      // 촬영 도중 카메라를 닫았으면 뒤늦게 빈 제출을 열지 않는다.
      if (feed.current !== current) return;
      const result = await onShot(file, page);
      if (result.status === "refused") setRefusal(result.reason);
      else {
        const entry = { page: result.page, held: result.status === "held" };
        setTaken((list) => [
          ...list.filter((t) => t.page !== entry.page),
          entry,
        ]);
        setLast(entry);
      }
    } catch (cause) {
      setRefusal(scanPhotoRefusal(cause));
    } finally {
      setSending(undefined);
    }
  };

  // 줄인 프레임 좌표 → 화면 좌표(영상은 object-fit: cover)
  const toScreen = (p: ScanPoint) => {
    if (!seen || !box.width || !box.height) return p;
    const k = Math.max(box.width / seen.width, box.height / seen.height);
    return {
      x: p.x * k + (box.width - seen.width * k) / 2,
      y: p.y * k + (box.height - seen.height * k) / 2,
    };
  };
  const corners = reading?.corners.map((p) => (p ? toScreen(p) : null)) ?? [];
  const outline = (() => {
    if (!reading || found < 2) return null;
    if (canShoot && reading.paper)
      return { closed: true, points: reading.paper.map(toScreen) };
    if (found === 4) return { closed: true, points: corners as ScanPoint[] };
    // 빠진 귀 바로 뒤부터 돌아 찾은 귀만 잇는다(열린 꺾은선)
    const start = (missing[0] + 1) % 4;
    const points = [0, 1, 2, 3]
      .map((i) => corners[(start + i) % 4])
      .filter((p): p is ScanPoint => !!p);
    return { closed: false, points };
  })();
  const line = outline?.points.map((p) => `${p.x},${p.y}`).join(" ");

  const top = (
    <div className={s.cameraTop}>
      <p>
        <b>{shown ?? 1}쪽 찍기</b>
        {shown ? (
          <span>
            {" "}
            · {shown}/{Math.max(...numbers)}쪽
          </span>
        ) : null}
      </p>
      <button
        type="button"
        ref={closeButton}
        className={s.cameraClose}
        aria-label="닫기"
        onClick={onClose}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6 L18 18 M18 6 L6 18" />
        </svg>
      </button>
    </div>
  );
  return (
    <div
      className={s.cameraLayer}
      data-assignment={!!assignmentIssue || undefined}
      role="dialog"
      aria-modal="true"
      aria-label={`${shown ?? 1}쪽 찍기`}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      {assignmentIssue ? (
        <div className={s.cameraIdentity}>
          {top}
          <ScanAssignmentBand issue={assignmentIssue} />
        </div>
      ) : null}
      <div className={s.cameraStage} ref={stage}>
        <video
          ref={video}
          className={s.cameraVideo}
          muted
          playsInline
          autoPlay
          aria-hidden="true"
        />
        {!failure ? (
          <svg className={s.cameraOverlay} aria-hidden="true">
            {line ? (
              outline!.closed ? (
                <polygon
                  points={line}
                  className={canShoot ? s.cameraPaperReady : s.cameraPaper}
                />
              ) : (
                <polyline points={line} className={s.cameraPaper} />
              )
            ) : null}
            {corners.map((p, k) =>
              p ? (
                <g key={k} transform={`translate(${p.x} ${p.y})`}>
                  <circle r="17" className={s.cameraCorner} />
                  <path d="M-7 0.5 L-2 5.5 L7.5 -5" className={s.cameraCheck} />
                </g>
              ) : null,
            )}
          </svg>
        ) : null}
        {!failure && reading && missing.length && missing.length < 4
          ? missing.map((k) => (
              <div key={k} className={s.cameraMissing} data-corner={k}>
                <span>
                  {CORNER_NAMES[k]} 모서리 {CORNER_ARROWS[k]}
                </span>
              </div>
            ))
          : null}
        {!assignmentIssue ? top : null}
        {failure ? (
          <div className={s.cameraFailed} role="alert">
            <strong>카메라를 켜지 못했습니다</strong>
            <p>{failure}</p>
            <div>
              <button type="button" className={s.primary} onClick={onNative}>
                폰 카메라로 찍기
              </button>
              <button type="button" onClick={onPickFile}>
                사진 파일 고르기
              </button>
            </div>
          </div>
        ) : (
          <div className={s.cameraCard} data-tone={card.tone} role="status">
            {card.tone === "ok" || card.tone === "saved" ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="11" />
                <path d="M6.5 12.5 L10.5 16.5 L17.5 8" />
              </svg>
            ) : card.badge ? (
              <span aria-hidden="true">{card.badge}</span>
            ) : null}
            <div>
              <strong>{card.title}</strong>
              {card.detail ? <p>{card.detail}</p> : null}
            </div>
            {card.action ? (
              <button
                type="button"
                className={s.cameraCardAction}
                onClick={card.action.run}
              >
                {card.action.label}
              </button>
            ) : null}
          </div>
        )}
      </div>
      <div className={s.cameraPanel}>
        <ul aria-label="찍은 쪽">
          {numbers.map((n) => {
            // 담아 둔 쪽은 서버가 받기 전이다 — 초록 체크는 저장된 쪽에만(Codex D4).
            const state = takenHere.get(n)
              ? "held"
              : done.has(n)
                ? "saved"
                : undefined;
            return (
              <li key={n} data-state={state}>
                {state === "saved" ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8.5 L6.5 12 L13 4.5" />
                  </svg>
                ) : null}
                {n}쪽
                {state === "saved" ? (
                  <span className={s.srOnly}> 저장함</span>
                ) : state === "held" ? (
                  <span> · 전송 대기</span>
                ) : null}
              </li>
            );
          })}
        </ul>
        <p data-ready={canShoot || undefined}>{failure ? "" : hint}</p>
        <div className={s.cameraRow}>
          <button type="button" className={s.cameraFile} onClick={onPickFile}>
            사진 파일 고르기
          </button>
          <button
            type="button"
            className={s.cameraShutter}
            disabled={!canShoot}
            aria-label={
              canShoot ? "찍기" : "찍기 — 네 모서리가 보이면 켜집니다"
            }
            onClick={() => void shoot()}
          >
            {assignmentIssue ? (
              <svg
                aria-hidden="true"
                width="27"
                height="27"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              >
                <path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            ) : null}
          </button>
          {onMismatch ? (
            <button
              type="button"
              className={s.cameraFile}
              disabled={sending !== undefined}
              onClick={onMismatch}
            >
              다른 학생 지면
            </button>
          ) : (
            <span />
          )}
        </div>
        {assignmentIssue ? (
          <small className={s.cameraPrivacy}>
            {assignmentIssue.assignment?.kind === "assigned"
              ? "이름·반·QR을 가린 답안 사본을 판독합니다."
              : "첫 쪽은 손글씨 이름을 남기고 반·QR을 가립니다."}
          </small>
        ) : null}
      </div>
    </div>
  );
}
