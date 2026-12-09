"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PaperStrip } from "@/components/paper-strip/PaperStrip";
import type { TextbookSolutionsPreview } from "@/contracts/textbookServer.contract";
import type { TextbookStudioApi } from "@/lib/textbook/client";
import type { EditionDetail } from "./model";
import { TextbookPaperStyle } from "./paper/TextbookPaper";
import styles from "./textbook.module.css";

export function SolutionsPreview({
  api,
  edition,
  modes,
  dirty,
  panelId,
  tabLabelledBy,
}: {
  api: TextbookStudioApi;
  edition: EditionDetail;
  modes: ReactNode;
  dirty: boolean;
  panelId?: string;
  tabLabelledBy?: string;
}) {
  const { editionId, aggregateRevision } = edition;
  const [preview, setPreview] = useState<TextbookSolutionsPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!api.readSolutionsPreview) return;
    const controller = new AbortController();
    api
      .readSolutionsPreview(editionId, aggregateRevision, controller.signal)
      .then(
        (result) => {
          if (!controller.signal.aborted) setPreview(result);
        },
        (reason) => {
          if (!controller.signal.aborted)
            setError(
              reason instanceof Error
                ? reason.message
                : "정답과 해설을 불러오지 못했습니다.",
            );
        },
      );
    return () => controller.abort();
  }, [api, editionId, aggregateRevision]);

  return (
    <section
      id={panelId}
      role={tabLabelledBy ? "tabpanel" : undefined}
      aria-labelledby={tabLabelledBy}
      aria-label={tabLabelledBy ? undefined : "미리보기"}
      className={`${styles.panel} ${styles.bookPreview}`}
    >
      <TextbookPaperStyle />
      <div className={styles.previewHead}>
        <h2>미리보기</h2>
        {modes}
      </div>
      {dirty ? <p className={styles.muted}>저장된 원고 기준입니다.</p> : null}
      {!api.readSolutionsPreview ? (
        <p role="status">정답과 해설을 불러올 수 없습니다.</p>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      {api.readSolutionsPreview && !preview && !error ? (
        <p role="status">정답과 해설을 조판하고 있습니다.</p>
      ) : null}
      {preview ? (
        <PaperStrip
          label="정답과 해설 지면"
          hint={`옆으로 넘겨 보고, 쪽을 누르면 크게 볼 수 있습니다. · ${preview.pages.length}쪽`}
          pages={preview.pages.map(({ label, title, html }, index) => ({
            key: String(index),
            caption: <strong>{label ? `${label} · ${title}` : title}</strong>,
            enlargeLabel: `${label || title} 확대`,
            node: (
              <div className={styles.stripPage}>
                {/* 조판기가 만들고 원고는 이스케이프한 지면만 받는다. */}
                <div
                  data-textbook-paper-host
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </div>
            ),
          }))}
        />
      ) : null}
    </section>
  );
}
