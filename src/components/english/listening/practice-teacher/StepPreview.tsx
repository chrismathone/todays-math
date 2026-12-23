"use client";

/**
 * 단계 편집의 학생 화면 — 실제 문항 화면(`PracticeItemFlow`)을 폰 폭(390px)의 틀 안에 그린다. 학생 화면은 창의 폭으로 꼴이
 * 갈리므로 `iframe` 안에 세워 폰 폭을 준다(주소를 여는 것이 아니라 같은 화면을 그 문서에 그린다 — 원천도 메모리다).
 *
 * 보기만 할 때는 `inert` 이고 틀 문서의 `focus()` 도 막는다 — 학생 화면은 칸이 바뀔 때마다 제 제목에 초점을 옮겨서, 그대로 두면
 * 편집하던 단추에서 초점을 뺏고 고르기 창의 Esc 가 듣지 않는다(`inert` 만으로는 틀 안에서 부른 `focus()` 가 막히지 않는다 — 실측).
 * [눌러 보기]를 누르면 소리가 나고 학생처럼 그 칸부터 풀어 볼 수 있다.
 */
import { useCallback, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { PracticeFlowSteps } from "@/contracts/listeningPracticeSteps.contract";
import learn from "@/components/learn/learn.module.css";
import { PracticeItemFlow } from "@/components/learn/english-listening/practice/PracticeItemFlow";
import {
  createAudioSegmentPlayer,
  type SegmentPlayer,
} from "@/components/learn/english-listening/practice/segmentPlayer";
import { useLoaded } from "./parts";
import type { TeacherPracticeSource } from "./source";
import { prepareStepPreview, type StepPreviewAt } from "./previewWalk";
import { teacherPreviewCatalog } from "./studentPreviewSource";
import s from "@/components/check-sheet/checkSheet.module.css";

/** 소리도 끝도 없는 재생기 — 듣는 화면이 그 자리에 멈춰 있다 */
const STILL_PLAYER: SegmentPlayer = {
  play: () => ({ done: new Promise<boolean>(() => {}) }),
  stop: () => {},
  unlock: () => {},
};

export default function StepPreview({
  source,
  setId,
  steps,
  passMark,
  at,
}: {
  source: Pick<
    TeacherPracticeSource,
    "previewSets" | "previewSet" | "audioUrl" | "imageUrl"
  >;
  setId: string;
  steps: PracticeFlowSteps;
  passMark: number;
  at: StepPreviewAt;
}) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [turn, setTurn] = useState(0);
  const catalog = useMemo(() => teacherPreviewCatalog(source), [source]);
  const base = JSON.stringify([setId, steps, passMark, at]);
  // 눌러 보는 자리 — 단계나 고른 칸이 바뀌면 저절로 보기만으로 돌아온다
  const [liveAt, setLiveAt] = useState<string | null>(null);
  const live = liveAt === base;
  const [endedAt, setEndedAt] = useState<string | null>(null);
  const key = `${base}#${turn}`;
  const prepared = useLoaded(key, () =>
    prepareStepPreview({
      catalog,
      setId,
      steps,
      passMark,
      at,
      setAudioUrl: (set, asset) => source.audioUrl(set, asset),
      imageUrl: (set, _version, image) => source.imageUrl(set, image),
    }),
  );
  const player = useMemo(
    () => (live ? createAudioSegmentPlayer() : STILL_PLAYER),
    [live],
  );
  const restart = (on: boolean) => {
    setLiveAt(on ? base : null);
    setEndedAt(null);
    setTurn((n) => n + 1);
  };

  const attach = useCallback((frame: HTMLIFrameElement | null) => {
    const doc = frame?.contentDocument;
    if (!doc) return;
    // 빈 문서는 옛 배치 모드라 표준 문서로 새로 쓴다
    doc.open();
    doc.write(
      '<!doctype html><html lang="ko"><head></head><body></body></html>',
    );
    doc.close();
    doc.documentElement.className = document.documentElement.className;
    document
      .querySelectorAll('style, link[rel="stylesheet"]')
      .forEach((sheet) => doc.head.append(doc.importNode(sheet, true)));
    const proto = (frame.contentWindow as unknown as typeof globalThis)
      .HTMLElement.prototype;
    const { focus } = proto;
    proto.focus = function (this: HTMLElement, options?: FocusOptions) {
      if (!frame.hasAttribute("inert")) focus.call(this, options);
    };
    setBody(doc.body);
  }, []);

  return (
    <div className={s.phoneBox}>
      <div className={s.phone}>
        <iframe
          ref={attach}
          title="학생 화면 미리보기"
          inert={!live}
          className={s.phoneFrame}
        />
        {prepared.loading || !body ? (
          <p className={s.phoneNote}>학생 화면을 여는 중입니다.</p>
        ) : prepared.error ? (
          <p className={s.phoneNote}>{prepared.error}</p>
        ) : endedAt === key ? (
          <p className={s.phoneNote}>
            문항이 끝났습니다. 학생은 바로 다음 문항으로 넘어갑니다.
          </p>
        ) : null}
      </div>
      <div className={s.row}>
        <button
          type="button"
          className={`${s.btn} ${s.sm}`}
          onClick={() => restart(!live)}
        >
          {live ? "그만 누르기" : "눌러 보기"}
        </button>
        <span className={s.hint}>
          {live
            ? "학생처럼 누를 수 있고 소리가 납니다. 기록은 남지 않습니다."
            : "실제 회차의 문항으로 보입니다."}
        </span>
      </div>
      {body && prepared.value
        ? createPortal(
            <div className={learn.page}>
              <div style={{ padding: "16px 14px" }}>
                {endedAt === key ? null : (
                  <PracticeItemFlow
                    key={`${key}:${live}`}
                    source={prepared.value.source}
                    player={player}
                    spec={prepared.value.spec}
                    index={0}
                    onExit={() => restart(false)}
                    onDone={() => setEndedAt(key)}
                  />
                )}
              </div>
            </div>,
            body,
          )
        : null}
    </div>
  );
}
