"use client";

/**
 * 듣기 문항 하나와 대본 — 왼쪽은 학생이 보는 문항(그림 · 보기 · 정답), 오른쪽은 대본.
 * 말하는 사람은 바뀔 때만 적고, 혼자 말하는 문항에는 적지 않는다(학생 화면의 `showSpeakers` 와 같은 규칙).
 */
import type {
  ListeningPracticeChoice,
  ListeningPracticeImageRef,
} from "@/contracts/listeningPractice.contract";
import {
  isNumberOnly,
  showSpeakers,
  speakerName,
} from "@/components/learn/english-listening/practice/labels";
import type { PreviewSet } from "./source";
import s from "./itemScript.module.css";

const CIRCLED = ["①", "②", "③", "④", "⑤"];

const numberOnly = (choice: ListeningPracticeChoice) =>
  choice.kind === "text" && isNumberOnly(choice.text);

export function ItemScript({
  item,
  imageUrl,
}: {
  item: Pick<
    PreviewSet["set"]["items"][number],
    "number" | "stemKo" | "stemImage" | "choices" | "answer" | "sentences"
  >;
  imageUrl: (key: string) => string;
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
  const named = showSpeakers(item.sentences.map(({ speaker }) => speaker));
  // 표에서 고르는 문항은 보기 글이 번호뿐이다 — 번호를 두 번 적지 않고 한 줄로 놓는다
  const layout = item.choices.every(({ kind }) => kind === "image")
    ? s.pictures
    : item.choices.every(numberOnly)
      ? s.numbers
      : "";
  return (
    <div className={s.item}>
      <section aria-label="문항">
        <h3>{item.stemKo}</h3>
        {item.stemImage ? (
          <div className={s.stem}>
            {picture(item.stemImage, `${item.number}번 그림`)}
          </div>
        ) : null}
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
      </section>
      <section aria-label="대본" className={named ? s.named : undefined}>
        {item.sentences.map((line, i) => {
          const turn = item.sentences[i - 1]?.speaker !== line.speaker;
          return (
            <p key={line.index} data-turn={(named && turn) || undefined}>
              {named && turn ? (
                <span className={s.speaker}>{speakerName(line.speaker)}</span>
              ) : null}
              {line.en}
              {line.ko ? <small>{line.ko}</small> : null}
            </p>
          );
        })}
      </section>
    </div>
  );
}
