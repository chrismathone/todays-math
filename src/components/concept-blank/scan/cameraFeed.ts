"use client";
import type { ScanFrame } from "@/lib/concept-blank/scan/frame";

/**
 * 화면 안 카메라의 영상 — 판정할 프레임과 찍은 사진을 내 준다. 시험에서는 가짜로 바꿔 끼운다.
 * 표식은 줄인 프레임(긴 변 SMALL_LONG)에서, QR 은 원본 해상도 조각에서 읽는다(`frame.ts`).
 */
export type ScanCameraFeed = {
  /** 지금 프레임 — 영상이 아직 안 섰으면 null */
  frame(): ScanFrame | null;
  /** 찍기 — 원본 해상도 사진 */
  shot(): Promise<File>;
  stop(): void;
};
export type ScanCameraOpener = (
  video: HTMLVideoElement,
) => Promise<ScanCameraFeed>;

const SMALL_LONG = 1280;

/** 폰 화면이면 화면 안 카메라를 쓴다 — 책상 컴퓨터는 지금처럼 파일을 고른다. */
export function scanCameraAvailable() {
  return (
    typeof window !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    window.matchMedia?.("(pointer: coarse)").matches === true
  );
}

type ImageCaptureLike = { takePhoto(): Promise<Blob> };

export const openScanCameraFeed: ScanCameraOpener = async (video) => {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 3840 },
      height: { ideal: 2160 },
    },
  });
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  try {
    await video.play();
  } catch (cause) {
    stream.getTracks().forEach((track) => track.stop());
    throw cause;
  }
  const full = document.createElement("canvas");
  const small = document.createElement("canvas");
  const fullContext = full.getContext("2d")!;
  const smallContext = small.getContext("2d", { willReadFrequently: true })!;
  const [track] = stream.getVideoTracks();
  const Capture = (
    window as unknown as {
      ImageCapture?: new (track: MediaStreamTrack) => ImageCaptureLike;
    }
  ).ImageCapture;
  const grab = () => {
    const width = video.videoWidth,
      height = video.videoHeight;
    if (!width || !height) return false;
    if (full.width !== width || full.height !== height) {
      full.width = width;
      full.height = height;
    }
    fullContext.drawImage(video, 0, 0, width, height);
    return true;
  };
  const toFile = (blob: Blob) =>
    new File([blob], `scan-${Date.now()}.jpg`, {
      type: blob.type || "image/jpeg",
    });
  return {
    frame() {
      // 한 프레임을 원본 캔버스에 먼저 붙잡는다 — 줄인 것과 조각이 같은 순간이어야 한다.
      if (!grab()) return null;
      const scale = Math.max(1, Math.max(full.width, full.height) / SMALL_LONG);
      const width = Math.round(full.width / scale),
        height = Math.round(full.height / scale);
      if (small.width !== width || small.height !== height) {
        small.width = width;
        small.height = height;
      }
      smallContext.drawImage(full, 0, 0, width, height);
      return {
        small: smallContext.getImageData(0, 0, width, height),
        scale: full.width / width,
        crop(rect) {
          const x = Math.max(0, Math.floor(rect.x)),
            y = Math.max(0, Math.floor(rect.y));
          const w = Math.max(
              1,
              Math.min(full.width, Math.ceil(rect.x + rect.width)) - x,
            ),
            h = Math.max(
              1,
              Math.min(full.height, Math.ceil(rect.y + rect.height)) - y,
            );
          return { image: fullContext.getImageData(x, y, w, h), x, y };
        },
      };
    },
    async shot() {
      // 안드로이드 크롬은 사진 한 장을 원본으로 · 그 밖(아이폰)은 영상 프레임을 원본 해상도로.
      if (Capture && track)
        try {
          return toFile(await new Capture(track).takePhoto());
        } catch {
          // 프레임으로 넘어간다
        }
      if (!grab()) throw new Error("카메라 영상이 아직 없습니다.");
      const blob = await new Promise<Blob | null>((done) =>
        full.toBlob(done, "image/jpeg", 0.92),
      );
      if (!blob) throw new Error("사진을 만들지 못했습니다.");
      return toFile(blob);
    },
    stop() {
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    },
  };
};
