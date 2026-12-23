"use client";

/**
 * 과제의 «문제풀이 단계»(원장님 2026-12-22)에서만 쓰는 칸 — 틀림 안내 · 정답 해설, 그리고 «다음에 무엇인지» 적는 글.
 * 다시 듣기 · 다시 풀기 · 받아쓰기 칸은 하던 화면(`PracticeItemFlow` · `PracticeDictation`)을 그대로 쓴다.
 */
import type { PracticeRunView } from "./types";
import { choiceTable } from "./choiceTable";
import {
  CIRCLED,
  isNumberOnly,
  nativeCount,
  showSpeakers,
  speakerName,
} from "./labels";
import { Step } from "./parts";
import s from "./practice.module.css";

type Next = NonNullable<NonNullable<PracticeRunView["steps"]>["next"]>;

/** 이 칸을 마치는 단추 — 다음 칸의 이름으로 */
export const NEXT_LABEL: Record<Next, string> = {
  notice: "다음",
  relisten: "다시 듣기 시작",
  retry: "다시 풀기",
  dictation: "받아쓰기 시작",
  explain: "정답 · 해설 보기",
  end: "다음 문항",
};
const NOTICE_LINE: Record<Next, string> = {
  notice: "이어서 다시 익힙니다.",
  relisten: "문장을 하나씩 다시 듣습니다.",
  retry: "문제를 한 번 더 풉니다.",
  dictation: "대화를 듣고 받아씁니다.",
  explain: "정답과 해설을 봅니다.",
  end: "다음 문항으로 넘어갑니다.",
};
/** 다시 듣기의 안내 줄 — «세 문장을 다 들으면 …» */
const AFTER_RELISTEN: Record<Next, string> = {
  notice: "다음으로 넘어갑니다.",
  relisten: "한 번 더 듣습니다.",
  retry: "문제를 다시 풉니다.",
  dictation: "받아쓰기로 넘어갑니다.",
  explain: "정답과 해설을 봅니다.",
  end: "다음 문항으로 넘어갑니다.",
};
export const relistenNote = (count: number, next: Next) =>
  `${nativeCount(count)} 문장을 다 들으면 ${AFTER_RELISTEN[next]}`;

/** 문장마다 시각이 없는 문항의 다시 듣기 — 음원을 통째로 듣고, 대본이 있으면 읽는다 */
export function WholeRelisten({
  run,
  next,
  onPlay,
}: {
  run: PracticeRunView;
  next: Next;
  onPlay: () => void;
}) {
  const p = run.practice;
  if (!p) return null;
  return (
    <>
      <div className={s.ctl}>
        <button type="button" className={s.play} onClick={onPlay}>
          다시
          <br />
          재생
        </button>
      </div>
      <p className={s.note}>
        {p.heard.length
          ? "다 들었습니다."
          : `음원을 끝까지 들으면 ${AFTER_RELISTEN[next]}`}
      </p>
      {p.sentences.length ? (
        <ScriptLines
          label="대본"
          lines={p.sentences}
          korean={p.translationOn}
        />
      ) : null}
    </>
  );
}

function ScriptLines({
  label,
  lines,
  korean,
}: {
  label: string;
  lines: readonly { index: number; speaker: string; en: string; ko?: string }[];
  korean: boolean;
}) {
  const named = showSpeakers(lines.map((x) => x.speaker));
  return (
    <ol className={s.explainScript} aria-label={label}>
      {lines.map((x) => (
        <li key={x.index}>
          {named ? (
            <span className={s.spk}>{speakerName(x.speaker)}</span>
          ) : null}
          <span lang="en">{x.en}</span>
          {korean && x.ko ? <span className={s.ko}>{x.ko}</span> : null}
        </li>
      ))}
    </ol>
  );
}

export function WrongNotice({ next, whole }: { next: Next; whole?: boolean }) {
  return (
    <div className={s.wrong}>
      <h2 tabIndex={-1} data-focus-head="true">
        틀렸습니다
      </h2>
      <p>
        {whole && next === "relisten"
          ? "음원을 처음부터 다시 듣습니다."
          : NOTICE_LINE[next]}
      </p>
    </div>
  );
}

/** 정답 · 해설 — 정답 · 처음 고른 답 · 대본 전체와 해석 */
export function ItemExplain({
  run,
  imageUrl,
}: {
  run: PracticeRunView;
  imageUrl: (key: string) => string;
}) {
  const explain = run.steps?.explain;
  const q = run.question;
  if (!explain || !q) return null;
  const first = run.answers[0];
  const table = choiceTable(q.stemKo, q.choices);
  const choice = (n: number) => {
    const c = q.choices[n - 1];
    // 표에서 고르는 문항 — 여기는 한 줄뿐이라 값마다 칸 이름을 붙인다
    const row = table?.rows[n - 1];
    return (
      <>
        <b>{CIRCLED[n - 1]}</b>
        {c?.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로
          <img
            className={s.explainPic}
            src={imageUrl(c.image.key)}
            alt={c.image.alt ?? `${n}번 그림`}
            width={c.image.width}
            height={c.image.height}
          />
        ) : c && !isNumberOnly(c.text) ? (
          <span>
            {row
              ? row.map((cell, k) => `${table!.head[k]} ${cell}`).join(" · ")
              : c.text}
          </span>
        ) : null}
      </>
    );
  };
  return (
    <>
      <Step>정답 · 해설</Step>
      <div className={`${s.grow} ${s.explain}`}>
        <div className={s.explainAnswer}>
          <p className={s.legend}>
            {q.number}. {table?.stem ?? q.stemKo}
          </p>
          {q.stemImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로
            <img
              className={s.stemImage}
              src={imageUrl(q.stemImage.key)}
              alt={q.stemImage.alt ?? `${q.number}번 그림`}
              width={q.stemImage.width}
              height={q.stemImage.height}
            />
          ) : null}
          <dl>
            <div data-answer="true">
              <dt>정답</dt>
              <dd>{choice(explain.correctAnswer)}</dd>
            </div>
            {first !== undefined && first !== explain.correctAnswer ? (
              <div>
                <dt>처음 고른 답</dt>
                <dd>{choice(first)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        <ScriptLines label="대본과 해석" lines={explain.script} korean />
      </div>
    </>
  );
}
