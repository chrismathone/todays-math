"use client";
import { Fragment } from "react";
import { PaperText } from "@/components/concept-blank/paper/PaperParts";
import { PencilGlyph } from "@/components/concept-blank/scan/ScanVerdictMarks";
import {
  SCAN_LABEL_WORDS,
  scanSummaryWhy,
} from "@/components/concept-blank/scan/view";
import type { ScanRecordSummary } from "@/contracts/conceptBlankScanRecords.contract";
import s from "@/components/concept-blank/scan/scan.module.css";
import r from "./records.module.css";

const LABELS = ["correct", "partial", "incorrect", "review"] as const;

/**
 * 채점 기록의 요약 상세 — 반을 옮기거나 퇴원한 학생의 답안을 문항별 판정만으로 본다(원장님 2026-12-07 «요약 상세도 진행해»).
 * 답안 화면(`ScanResults`)의 문항 카드와 같은 짜임이되 사진 · 학생 답 · 판정 글 · 첨삭 · 고치기 · «사진에서 보기»가 없다.
 * 누르는 것이 없어 카드는 표면일 뿐이다(D-30).
 */
export function ScanRecordSummaryView({
  summary,
}: {
  summary: ScanRecordSummary;
}) {
  const { targets } = summary;
  const units = [...new Set(targets.map((t) => t.unit))];
  const reviews = targets.some((t) => t.label === "review");
  return (
    <section aria-label="문항별 판정">
      <p className={s.notice}>
        판정만 보는 요약입니다. 사진 · 답 · 첨삭은 열리지 않습니다.
      </p>
      {units.map((unit) => (
        <p className={s.counts} key={unit}>
          {LABELS.map(
            (label) =>
              [
                label,
                targets.filter((t) => t.unit === unit && t.label === label)
                  .length,
              ] as const,
          )
            .filter(([, count]) => count > 0)
            .map(([label, count], index) => (
              <Fragment key={label}>
                {index ? " · " : null}
                <span className={s.count}>
                  <PencilGlyph
                    label={label}
                    seed={`summary-count-${label}`}
                    className={s.countPencil}
                  />
                  {`${SCAN_LABEL_WORDS[label]} ${count}${unit}`}
                </span>
              </Fragment>
            ))}
        </p>
      ))}
      {reviews ? (
        <p className={s.meta}>확인 필요는 오답으로 세지 않습니다.</p>
      ) : null}
      {targets.length ? null : <p>공개된 판정이 없습니다.</p>}
      {targets.map((target) => (
        <article
          className={s.resultRow}
          key={target.targetId}
          data-summary-target=""
        >
          <header>
            <h3>
              {target.page}쪽 · 문항{" "}
              <span className={s.markedNumber} data-grade={target.label}>
                {target.questionNumber}
                <PencilGlyph
                  label={target.label}
                  seed={target.targetId}
                  className={s.numberPencil}
                />
              </span>
              {target.slotNumbers.length > 1 ? (
                <span className={s.meta}>
                  확인 번호 {target.slotNumbers.join(" · ")}
                </span>
              ) : null}
            </h3>
            <strong className={s.mark} data-grade={target.label}>
              {SCAN_LABEL_WORDS[target.label]}
            </strong>
          </header>
          <PaperText text={target.prompt} />
          {target.label === "review" ? (
            <div className={`${s.notice} ${r.summaryWhy}`} data-review-why="">
              {scanSummaryWhy(target).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          ) : null}
          {target.directlyEntered ? (
            <p className={s.tag}>직접 입력한 답 포함</p>
          ) : null}
          {target.origin === "teacher" ? (
            <p className={s.tag}>
              교사 수정 · {new Date(target.gradedAt).toLocaleString("ko-KR")}
            </p>
          ) : null}
        </article>
      ))}
    </section>
  );
}
