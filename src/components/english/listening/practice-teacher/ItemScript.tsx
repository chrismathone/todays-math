"use client";

/**
 * 듣기 문항 하나와 대본 — 왼쪽은 학생이 보는 문항(그림 · 보기 · 정답), 오른쪽은 대본. 문장마다 시각이 없는 만든 자료는
 * 적어 둔 대본(`script`)을 읽기만 한다 — 문장의 듣기 단추가 없다.
 * 말하는 사람은 바뀔 때만 적고, 혼자 말하는 문항에는 적지 않는다(학생 화면의 `showSpeakers` 와 같은 규칙).
 */
import type {
  ListeningPracticeChoice,
  ListeningPracticeImageRef,
} from "@/contracts/listeningPractice.contract";
import type { MadeListeningItem } from "@/contracts/listeningPracticeOwn.contract";
import {
  isNumberOnly,
  showSpeakers,
  speakerName,
} from "@/components/learn/english-listening/practice/labels";
import { choiceTable } from "@/components/learn/english-listening/practice/choiceTable";
import type { BodyItem } from "./source";
import s from "./itemScript.module.css";

const CIRCLED = ["①", "②", "③", "④", "⑤"];

/** 접고 펴기 — 대본 · 해석. 고르는 문항이 바뀌어도 남도록 부르는 쪽이 들고 있는다 */
export interface ScriptFold {
  script: boolean;
  korean: boolean;
}

const numberOnly = (choice: ListeningPracticeChoice) =>
  choice.kind === "text" && isNumberOnly(choice.text);

export function ItemScript({
  item,
  imageUrl,
  playingSentence = -1,
  onPlaySentence,
  fold,
  onFold,
}: {
  item: Pick<
    BodyItem,
    "number" | "stemKo" | "stemImage" | "choices" | "answer" | "sentences"
  > &
    Pick<MadeListeningItem, "script">;
  imageUrl: (key: string) => string;
  /** 지금 들리는 문장(없으면 -1) — `onPlaySentence` 를 주면 문장마다 듣기 단추가 선다 */
  playingSentence?: number;
  onPlaySentence?: (index: number) => void;
  /** 주면 대본 머리에 접는 단추 둘이 선다. 없으면 다 편 채 */
  fold?: ScriptFold;
  onFold?: (fold: ScriptFold) => void;
}) {
  const picture = (image: ListeningPracticeImageRef, alt: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로(최적화 길을 타지 않는다)
    <img
      src={imageUrl(image.key)}
      alt={image.alt ?? alt}
      width={image.width}
      height={image.height}
    />
  );
  const timed = item.sentences.length > 0;
  const lines = timed ? item.sentences : (item.script ?? []);
  const named = showSpeakers(lines.map(({ speaker }) => speaker));
  const open = fold?.script ?? true;
  const korean = fold?.korean ?? true;
  // 표에서 고르는 문항은 보기 글이 번호뿐이다 — 번호를 두 번 적지 않고 한 줄로 놓는다
  const layout = item.choices.every(({ kind }) => kind === "image")
    ? s.pictures
    : item.choices.every(numberOnly)
      ? s.numbers
      : "";
  const table = choiceTable(item.stemKo, item.choices);
  return (
    <div className={s.frame}>
      <div className={s.item}>
        <section aria-label="문항">
          <h3>{table?.stem ?? item.stemKo}</h3>
          {item.stemImage ? (
            <div className={s.stem}>
              {picture(item.stemImage, `${item.number}번 그림`)}
            </div>
          ) : null}
          {table ? (
            <table className={s.table}>
              <thead>
                <tr>
                  <th aria-label="번호" />
                  {table.head.map((cell) => (
                    <th key={cell} scope="col">
                      {cell}
                    </th>
                  ))}
                  <th aria-label="정답" />
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i} data-answer={i + 1 === item.answer || undefined}>
                    <td className={s.number}>{CIRCLED[i] ?? i + 1}</td>
                    {row.map((cell, k) => (
                      <td key={k}>{cell}</td>
                    ))}
                    <td>{i + 1 === item.answer ? <b>정답</b> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <ol className={`${s.choices} ${layout}`}>
              {item.choices.map((choice, i) => {
                const right = i + 1 === item.answer;
                return (
                  <li key={i} data-answer={right || undefined}>
                    <span className={s.number}>{CIRCLED[i] ?? i + 1}</span>
                    {choice.kind === "text" ? (
                      numberOnly(choice) ? null : (
                        <span>{choice.text}</span>
                      )
                    ) : (
                      picture(choice.image, `보기 ${i + 1} 그림`)
                    )}
                    {right ? <b>정답</b> : null}
                  </li>
                );
              })}
            </ol>
          )}
        </section>
        <section
          aria-label="대본"
          className={[named && s.named, onPlaySentence && timed && s.playable]
            .filter(Boolean)
            .join(" ")}
        >
          {fold && onFold ? (
            <div className={s.fold}>
              <h3>대본</h3>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => onFold({ ...fold, script: !open })}
              >
                {open ? "대본 접기" : "대본 펴기"}
              </button>
              <button
                type="button"
                aria-pressed={korean}
                disabled={!open}
                onClick={() => onFold({ ...fold, korean: !korean })}
              >
                해석
              </button>
            </div>
          ) : null}
          {open
            ? lines.map((line, i) => {
                const turn = lines[i - 1]?.speaker !== line.speaker;
                const playing = playingSentence === i;
                return (
                  <p
                    key={i}
                    data-turn={(named && turn) || undefined}
                    data-playing={playing || undefined}
                  >
                    {named && turn && line.speaker ? (
                      <span className={s.speaker}>
                        {speakerName(line.speaker)}
                      </span>
                    ) : null}
                    {line.en}
                    {korean && line.ko ? <small>{line.ko}</small> : null}
                    {onPlaySentence && timed ? (
                      <button
                        type="button"
                        aria-label={`${i + 1}번째 문장 ${playing ? "멈춤" : "듣기"}`}
                        onClick={() => onPlaySentence(i)}
                      >
                        {playing ? (
                          <span className={s.stop} aria-hidden="true" />
                        ) : (
                          <svg
                            viewBox="0 0 12 12"
                            width="12"
                            aria-hidden="true"
                          >
                            <path d="M3 1.2v9.6L11 6Z" fill="currentColor" />
                          </svg>
                        )}
                      </button>
                    ) : null}
                  </p>
                );
              })
            : null}
          {open && !lines.length ? <p>적어 둔 대본이 없습니다.</p> : null}
        </section>
      </div>
    </div>
  );
}
