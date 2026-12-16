"use client";

import { useRef, useState } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { LECTURE_QR_OPTIONS, lectureQrSvg } from "@/lib/learn/lectureQrGraphic";
import { isLectureUnitCode, lectureQrUrl } from "@/lib/learn/lectureQrPaths";
import ws from "./Workroom.module.css";
import s from "./ConceptLectureQrButton.module.css";

export function ConceptLectureQrButton({
  code,
  title,
  published,
}: {
  code: string;
  title: string;
  published: boolean;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const disabled = !published || !isLectureUnitCode(code);
  const url = disabled ? null : lectureQrUrl([code]);

  async function copyAddress(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setNotice({ text: "주소를 복사했습니다." });
    } catch {
      setNotice({ text: "주소 입력란에서 복사해 주세요.", error: true });
    }
  }

  async function downloadPng(address: string) {
    try {
      const { default: qrCode } = await import("qrcode");
      const href = await qrCode.toDataURL(address, {
        ...LECTURE_QR_OPTIONS,
        type: "image/png",
        scale: 30,
      });
      const download = document.createElement("a");
      download.href = href;
      download.download = `lecture-${code}.png`;
      download.click();
    } catch {
      setNotice({
        text: "PNG를 만들지 못했습니다. 다시 시도하세요.",
        error: true,
      });
    }
  }

  return (
    <div className={s.root}>
      <button
        ref={opener}
        type="button"
        className={`${ws.outlineButton} ${s.trigger}`}
        disabled={disabled}
        title={disabled ? "게시된 강의가 없습니다." : undefined}
        aria-label={`${title} 강의 QR`}
        aria-haspopup="dialog"
        onClick={() => {
          if (!url) return;
          setNotice(undefined);
          setSvg(lectureQrSvg(url));
        }}
      >
        QR
      </button>
      {url && svg && (
        <PickerDialog
          title="강의 QR"
          doneTone="plain"
          size="fit"
          phone="fit"
          returnFocus={opener}
          onClose={() => setSvg(null)}
          notice={notice?.text}
          noticeTone={notice?.error ? "warn" : "done"}
        >
          <div className={s.content}>
            <p>
              {title} · {code}
            </p>
            <div
              className={s.code}
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <input
              aria-label="강의 QR 주소"
              className={s.address}
              value={url}
              readOnly
            />
            <div className={s.actions}>
              <button
                type="button"
                className={ws.outlineButton}
                onClick={() => void copyAddress(url)}
              >
                주소 복사
              </button>
              <a
                className={ws.outlineButton}
                href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
                download={`lecture-${code}.svg`}
              >
                SVG 내려받기
              </a>
              <button
                type="button"
                className={ws.outlineButton}
                onClick={() => void downloadPng(url)}
              >
                PNG 내려받기
              </button>
            </div>
          </div>
        </PickerDialog>
      )}
    </div>
  );
}
