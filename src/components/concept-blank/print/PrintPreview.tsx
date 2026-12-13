"use client";
import { useMemo, useRef, useEffect, type ReactNode } from "react";
import QRCode from "qrcode";
import {
  PaperStrip,
  type PaperStripPage,
} from "@/components/paper-strip/PaperStrip";
import type { PrintPlan } from "@/lib/concept-blank/printPlan";
import type { PrintPart } from "@/lib/concept-blank/printNavigation";
import { issuedPaperPages } from "../IssuedPaper";
import type { PaperIdentity } from "../paper/PaperParts";
import s from "./assignedPrint.module.css";

const scaleVars = ["--cb-paper-scale"];
/** 미리보기 QR은 개인정보·실제 주소가 없는 안내 문구다. 발행 때 서버가 부와 쪽별로 바꾼다. */
function previewQr(ordinal: number, spare: boolean, page: number) {
  const { modules } = QRCode.create(
    `개념 백지 · 인쇄 전 미리보기 · ${spare ? "여분" : "배정"} ${ordinal} · ${page}쪽`,
    { errorCorrectionLevel: "M" },
  );
  const size = modules.size + 8;
  let path = "";
  for (let y = 0; y < modules.size; y++)
    for (let x = 0; x < modules.size; x++)
      if (modules.get(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${path}"/></svg>`;
  return {
    url: "",
    dataUrl: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
  };
}

export function usePrintPreview(
  version: PrintPlan["versions"][number] | undefined,
  identity: PaperIdentity | undefined,
  caption: string,
  part: PrintPart,
  code?: string,
) {
  return useMemo<PaperStripPage[]>(() => {
    if (!version || !identity) return [];
    const pages = (kind: "student" | "key") => {
      const student = kind === "student",
        label = student ? caption : "채점표";
      const qr = Array.from(
        { length: student ? version.studentPages : 0 },
        (_, i) => previewQr(identity.ordinal, identity.spare, i + 1),
      );
      const nodes = issuedPaperPages({
        sheets: version.sheets,
        identity,
        part: kind,
        qr,
        code,
      });
      return nodes.map((node, i) => ({
        key: kind + "-" + (i + 1),
        node,
        caption: (
          <>
            <strong>{label}</strong>
            <span>
              {i + 1} / {nodes.length}쪽
            </span>
          </>
        ),
        enlargeLabel: `${label} ${i + 1}쪽 확대`,
      }));
    };
    return [
      ...(part === "key" ? [] : pages("student")),
      ...(part === "student" ? [] : pages("key")),
    ];
  }, [version, identity, caption, part, code]);
}

export function PrintHeadPreview({ page }: { page: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const fit = () =>
      node.style.setProperty(
        "--cb-paper-scale",
        String(node.clientWidth / ((210 * 96) / 25.4)),
      );
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div className={s.sample} ref={ref} aria-hidden="true">
      {page}
    </div>
  );
}

export function StudentStrip({
  pages,
  large = false,
}: {
  pages: PaperStripPage[];
  large?: boolean;
}) {
  return (
    <div className={s.strip} data-large={large || undefined}>
      <PaperStrip
        pages={pages}
        maxScale={large ? 0.48 : 0.35}
        fill
        scaleVars={scaleVars}
        label="학생별 지면 미리보기"
        hint={
          <span>쪽을 누르면 크게 봅니다. 여러 쪽은 옆으로 넘겨 보세요.</span>
        }
      />
    </div>
  );
}
