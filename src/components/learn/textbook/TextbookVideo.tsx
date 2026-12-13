"use client";
import { useContext, useEffect, useRef, useState } from "react";
import type { TextbookStudentQr } from "@/contracts/textbookStudent.contract";
import { PlayerFactoryContext, type PlayerHandle } from "../playerAdapter";
import { createWatchReporter } from "../watchEvidenceReporter";
import { LectureFrame } from "../LectureFrame";
import s from "./textbookLearn.module.css";

/** Uses the same player adapter as lectures. A clip never submits a fabricated lecture watch record. */
export function TextbookVideo({
  video,
  title,
  slug,
  studentId,
}: {
  video: TextbookStudentQr["video"];
  title: string;
  slug?: string;
  studentId?: string;
}) {
  const createPlayer = useContext(PlayerFactoryContext);
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<PlayerHandle | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [playing, setPlaying] = useState(false);
  const [retry, setRetry] = useState(0);
  const id = video.providerVideoId,
    start = video.startSeconds,
    end = video.endSeconds;
  const hasEvidence = video.state === "ready" && video.watchEvidence === true;
  useEffect(() => {
    if (!id || !host.current) return;
    const evidence =
      hasEvidence && slug
        ? createWatchReporter({ slug, providerVideoId: id }, { studentId })
        : null;
    let isPlaying = false;
    let cancelled = false;
    let handle: PlayerHandle | null = null;
    void createPlayer({
      host: host.current,
      videoUrl: `https://www.youtube.com/watch?v=${id}`,
      start,
      title,
      onEvent: (event) => {
        if (cancelled || (event === "buffering" && !evidence)) return;
        isPlaying = event === "playing";
        if (handle && document.visibilityState !== "hidden")
          evidence?.report(event, handle.currentTime(), 1);
        if (event === "error") setStatus("failed");
        if (event !== "buffering") setPlaying(event === "playing");
      },
    })
      .then((created) => {
        if (cancelled) {
          created.destroy();
          return;
        }
        handle = created;
        player.current = created;
        evidence?.start();
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });
    const timer = window.setInterval(() => {
      if (!handle) return;
      const time = handle.currentTime();
      if (end !== null && time >= end) {
        handle.pause();
        setPlaying(false);
      }
      if (time < start - 1) handle.seekTo(start);
    }, 250);
    const signal = (kind: "playing" | "hidden" | "heartbeat") => {
      if (isPlaying && handle)
        evidence?.report(kind, handle.currentTime(), 1, kind === "hidden");
    };
    const hide = () => signal("hidden");
    const visibility = () =>
      signal(document.visibilityState === "hidden" ? "hidden" : "playing");
    const heartbeat = evidence
      ? window.setInterval(() => {
          if (document.visibilityState !== "hidden") signal("heartbeat");
        }, 5000)
      : undefined;
    if (evidence) {
      document.addEventListener("visibilitychange", visibility);
      window.addEventListener("pagehide", hide);
    }
    return () => {
      hide();
      evidence?.close();
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", hide);
      cancelled = true;
      window.clearInterval(timer);
      handle?.destroy();
      player.current = null;
    };
  }, [
    id,
    start,
    end,
    title,
    createPlayer,
    retry,
    hasEvidence,
    slug,
    studentId,
  ]);
  if (video.state !== "ready")
    return (
      <p className={s.muted}>
        {video.state === "withdrawn"
          ? "영상 제공이 중단되었습니다."
          : "해설 영상을 준비하고 있습니다."}
      </p>
    );
  return (
    <section aria-label="교재 해설 영상" className={s.block}>
      <LectureFrame title={title}>
        <div ref={host} className={s.playerHost} />
      </LectureFrame>
      {status === "failed" ? (
        <>
          <p role="alert">영상을 불러오지 못했습니다.</p>
          <button
            onClick={() => {
              setStatus("loading");
              setRetry((value) => value + 1);
            }}
          >
            다시 불러오기
          </button>
        </>
      ) : (
        <button
          disabled={status !== "ready"}
          onClick={() => {
            const current = player.current;
            if (!current) return;
            if (playing) current.pause();
            else {
              if (end !== null && current.currentTime() >= end)
                current.seekTo(start);
              current.play();
            }
          }}
        >
          {status === "loading"
            ? "영상 준비 중…"
            : playing
              ? "일시 정지"
              : "해설 재생"}
        </button>
      )}
    </section>
  );
}
