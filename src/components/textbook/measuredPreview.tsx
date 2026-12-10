"use client";

import { useEffect, useMemo, useState } from "react";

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

import { withBrowserQrImages } from "./browserQr";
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
}: {
  model: TextbookRenderModel;
  recallMeasurementModel?: TextbookRenderModel;
  dialogueMeasurementModel?: TextbookRenderModel;
  resources: PreviewResources;
  /** 쪽 아래에 적는 구획 이름(구별 이름). */
  label: string;
  provisionalNotice: string | null;
}) {
  const [state, setState] = useState<MeasureState>({ status: "pending" });

  useEffect(() => {
    const controller = new AbortController();
    let cancel = false;
    withBrowserQrImages(model, resources)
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
            caption: (
              <>
                <strong>{label}</strong>
                {ready.pages.length > 1 ? (
                  <span>
                    {index + 1}/{ready.pages.length}
                  </span>
                ) : null}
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
