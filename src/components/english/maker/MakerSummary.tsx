"use client";

/** 만든 뒤의 조건 한 줄 — 이 결과를 만든 조건이다(지금 고치는 중인 조건이 아니다). */
import WorkProgress from "@/components/unified/WorkProgress";

import MakerProblems from "./MakerProblems";
import {
  METHOD_LABEL,
  type EnglishMakerState,
  type MakerBundle,
} from "./useEnglishMaker";
import s from "./maker.module.css";

const MODE_LABEL = {
  new: "AI가 쓴 원문",
  original: "원문 유지",
  variation: "원문 변형",
} as const;

function summary({ meta, grade }: MakerBundle) {
  const cloze = meta.path === "cloze";
  return [
    METHOD_LABEL[cloze ? "cloze" : "api"],
    meta.mode && MODE_LABEL[meta.mode],
    grade,
    meta.difficulty,
    meta.count && (cloze ? `최대 ${meta.count}문항` : `${meta.count}문항`),
    ...(meta.types ?? []),
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function MakerSummary({
  maker,
  bundle,
}: {
  maker: EnglishMakerState;
  bundle: MakerBundle;
}) {
  const making = maker.busy === "make";
  return (
    <div className={s.summaryBlock}>
      <section className={s.summary} aria-label="만든 조건">
        <p>
          <strong>{bundle.draft.title || "제목 없는 초안"}</strong>
          <span>{summary(bundle)}</span>
        </p>
        <button
          type="button"
          className={s.outline}
          disabled={maker.busy !== null}
          onClick={() => maker.setComposing(true)}
        >
          조건 펴기
        </button>
        <button
          type="button"
          className={s.outline}
          disabled={maker.busy !== null || !maker.hasInput}
          onClick={() => void maker.make()}
        >
          {making ? (
            <WorkProgress
              variant="inline"
              label="만드는 중…"
              startedAt={maker.startedAt}
            />
          ) : (
            "다시 만들기"
          )}
        </button>
        {making ? (
          <button
            type="button"
            className={s.outline}
            onClick={maker.cancelMake}
          >
            만들기 취소
          </button>
        ) : null}
      </section>
      <MakerProblems maker={maker} />
    </div>
  );
}
