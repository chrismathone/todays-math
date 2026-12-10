"use client";

/** 받아쓰기 — 첫 이정표에서는 자리만(글자마다 받는 화면은 다음 커밋). */
import type { PracticeSource } from "./source";
import type { SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeItemRecord,
  PracticeRunEvent,
  PracticeRunView,
} from "./types";
import { Step } from "./parts";
import s from "./practice.module.css";

export function PracticeDictation({
  header,
  run,
  alert,
  onNext,
}: {
  header: React.ReactNode;
  run: PracticeRunView;
  source: PracticeSource;
  player: SegmentPlayer;
  send: (event: PracticeRunEvent) => Promise<PracticeRunView | null>;
  alert: React.ReactNode;
  onNext: () => void;
  onDone: (record: PracticeItemRecord | null) => void;
}) {
  const form = run.dictation?.form === "advanced" ? "심화형" : "기본형";
  return (
    <>
      {header}
      <Step>받아쓰기 · {form}</Step>
      <div className={`${s.grow} ${s.middle}`}>
        <p className={s.listenNote}>받아쓰기 화면은 다음 판에서 붙습니다.</p>
      </div>
      {alert}
      <button
        type="button"
        className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
        onClick={onNext}
      >
        다음 문항
      </button>
    </>
  );
}
