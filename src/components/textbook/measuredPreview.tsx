"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  PaperStrip,
  type PaperStripPage,
} from "@/components/paper-strip/PaperStrip";
import { TextbookLayoutError } from "@/lib/textbook/layout/paginate";
import { measureTextbookPreview } from "@/lib/textbook/render/browser";
import type { TextbookRenderModel } from "@/lib/textbook/render/model";
import {
  TextbookPageHost,
  TextbookPaperStyle,
} from "@/components/textbook/paper/TextbookPaper";

import { prepareBrowserTextbookResources } from "./browserFigureWidths";
import type { PreviewResources } from "./previewModel";
import styles from "./textbook.module.css";

type MeasureState =
  | { status: "pending" }
  | { status: "empty" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      pages: Awaited<ReturnType<typeof measureTextbookPreview>>["pages"];
      issues: Awaited<ReturnType<typeof measureTextbookPreview>>["issues"];
      resources: PreviewResources;
    };

export function messageOf(reason: unknown): string {
  if (reason instanceof TextbookLayoutError) {
    const text = reason.issues.map((issue) => issue.message).join(" ");
    return text || reason.message;
  }
  if (reason instanceof Error && reason.message) return reason.message;
  return "지면을 측정하지 못했습니다.";
}

/**
 * 세부 편집의 지면 — 지금 고치는 구획의 쪽만 재서 공용 지면 띠(`PaperStrip`)로 옆으로 넘겨 본다(2026-12-10 Wire B2).
 * 이전 · 다음 쪽 단추와 배율 단추는 없다(규칙 11). 쪽을 누르면 띠가 크게 보여 준다.
 * 쪽 아래에는 구획 이름과 그 구획 안의 차례만 적는다 — 책 전체의 쪽 번호는 PDF 를 만들 때 정해진다.
 */
export function SectionMeasure({
  model,
  recallMeasurementModel,
  dialogueMeasurementModel,
  resources,
  label,
  provisionalNotice,
  onPageCount,
}: {
  model: TextbookRenderModel;
  recallMeasurementModel?: TextbookRenderModel;
  dialogueMeasurementModel?: TextbookRenderModel;
  resources: PreviewResources;
  /** 쪽 아래에 적는 구획 이름(구별 이름). */
  label: string;
  provisionalNotice: string | null;
  /** 쪽 수를 잰 뒤 알린다 — 판 머리 «이 구획만 · N쪽» */
  onPageCount?: (count: number) => void;
}) {
  const [state, setState] = useState<MeasureState>({ status: "pending" });
  const pageCount =
    state.status === "ready"
      ? state.pages.length
      : state.status === "empty"
        ? 0
        : null;
  // 알리는 함수는 그릴 때마다 새로 온다 — 쪽 수가 바뀔 때만 알린다
  const reportPages = useRef(onPageCount);
  useEffect(() => {
    reportPages.current = onPageCount;
  });
  useEffect(() => {
    if (pageCount !== null) reportPages.current?.(pageCount);
  }, [pageCount]);

  useEffect(() => {
    const controller = new AbortController();
    let cancel = false;
    prepareBrowserTextbookResources(model, resources)
      .then((prepared) => {
        if (cancel) return null;
        return measureTextbookPreview(model, prepared, {
          signal: controller.signal,
          recallMeasurementModel,
          dialogueMeasurementModel,
        }).then((layout) => ({ layout, prepared }));
      })
      .then((result) => {
        if (cancel || !result) return;
        if (result.layout.pages.length === 0) {
          setState({ status: "empty" });
          return;
        }
        setState({
          status: "ready",
          pages: result.layout.pages,
          issues: result.layout.issues,
          resources: result.prepared,
        });
      })
      .catch((reason: unknown) => {
        if (cancel) return;
        if (reason instanceof Error && reason.message === "Preview aborted") {
          return;
        }
        setState({ status: "error", message: messageOf(reason) });
      });
    return () => {
      cancel = true;
      controller.abort();
    };
  }, [model, resources, recallMeasurementModel, dialogueMeasurementModel]);

  const ready = state.status === "ready" ? state : null;
  const pages = useMemo<PaperStripPage[]>(
    () =>
      ready
        ? ready.pages.map((page, index) => ({
            key: String(page.physicalPageIndex),
            node: (
              <div className={styles.stripPage}>
                <TextbookPageHost
                  page={page}
                  pages={ready.pages}
                  model={model}
                  resources={ready.resources}
                />
              </div>
            ),
            // 쪽 아래는 «1 / 2» — 구획 이름은 «고치는 구획» 줄에 있다(Hi-fi H1-3)
            caption: (
              <>
                <strong>{index + 1}</strong> / {ready.pages.length}
              </>
            ),
            enlargeLabel: `${label} ${index + 1}쪽 확대`,
          }))
        : [],
    [label, model, ready],
  );

  if (state.status === "pending") return <p>지면을 그리는 중입니다.</p>;
  if (state.status === "empty") return <p>그린 쪽이 없습니다.</p>;
  if (state.status === "error") return <p>{state.message}</p>;
  return (
    <div className={styles.measureHost}>
      <TextbookPaperStyle />
      {provisionalNotice ? (
        <p className={styles.muted}>{provisionalNotice}</p>
      ) : null}
      <PaperStrip
        label="이 구획 지면"
        pages={pages}
        // 띠의 배율은 «띠 위끝 아래 남은 화면 높이»로 띠가 설 때 한 번 잰다 — 아래로 내린 채 «초안 담기»로 들어오면
        // 띠 위끝이 화면 위에 붙어 쪽 하나가 띠를 채웠다(480px · 검토 2026-12-10 S11). 시안 H1 처럼 두 쪽이 나란히 서게
        // 배율의 위끝을 묶는다(쪽 폭 약 222px — 옆 메뉴가 있는 1440 화면의 지면 열에 두 쪽이 들어간다).
        maxScale={0.28}
        hint="옆으로 넘겨 보고, 쪽을 누르면 크게 볼 수 있습니다."
      />
      {state.issues.length > 0 ? (
        <ul>
          {state.issues.map((issue) => (
            <li key={`${issue.code}:${issue.message}`}>{issue.message}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
