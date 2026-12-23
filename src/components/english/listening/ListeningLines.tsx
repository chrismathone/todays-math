"use client";

import {
  LISTENING_SPEAKERS,
  type ListeningTranscriptLine,
} from "@/contracts/englishListening.contract";
import { newListeningLine } from "@/lib/english/listening/generate/toGroup";
import { withListeningLines, type ListeningEditGroup } from "./listeningDraft";
import s from "./ListeningLines.module.css";

const SPEAKER_LABEL = {
  M: "남자",
  W: "여자",
  B: "남학생",
  G: "여학생",
  N: "안내",
} as const;

/** 문장으로 나뉜 대본 — 화자 · 영어 · 해석을 문장마다 고친다(음성도 문장마다 만든다) */
export function ListeningLines({
  group,
  prefix,
  onChange,
}: {
  group: ListeningEditGroup;
  /** 칸 이름의 앞머리 — «묶음 1» */
  prefix: string;
  onChange: (group: ListeningEditGroup) => void;
}) {
  const lines = group.transcript.lines ?? [];
  const patch = (id: string, value: Partial<ListeningTranscriptLine>) =>
    onChange(
      withListeningLines(
        group,
        lines.map((line) => (line.id === id ? { ...line, ...value } : line)),
      ),
    );
  function addAfter(index: number) {
    const before = lines[index];
    // 대화면 앞앞 사람이 이어 말한다
    const speaker = lines[index - 1]?.speaker ?? before.speaker;
    onChange(
      withListeningLines(group, [
        ...lines.slice(0, index + 1),
        newListeningLine({
          speaker: speaker === "N" ? before.speaker : speaker,
          text: "",
          translation: null,
        }),
        ...lines.slice(index + 1),
      ]),
    );
  }
  return (
    <ol className={s.lines} aria-label={`${prefix} 대본`}>
      {lines.map((line, index) => {
        const name = `${prefix} 문장 ${index + 1}`;
        return (
          <li key={line.id}>
            <span className={s.number}>{index + 1}</span>
            <select
              aria-label={`${name} 화자`}
              value={line.speaker}
              onChange={(event) =>
                patch(line.id, {
                  speaker: event.target
                    .value as ListeningTranscriptLine["speaker"],
                })
              }
            >
              {LISTENING_SPEAKERS.map((speaker) => (
                <option key={speaker} value={speaker}>
                  {SPEAKER_LABEL[speaker]}
                </option>
              ))}
            </select>
            <textarea
              aria-label={`${name} 영어`}
              lang={line.speaker === "N" ? "ko" : "en"}
              rows={1}
              maxLength={1000}
              value={line.text}
              onChange={(event) => patch(line.id, { text: event.target.value })}
            />
            <textarea
              className={s.translation}
              aria-label={`${name} 해석`}
              rows={1}
              maxLength={1000}
              placeholder="해석"
              value={line.translation ?? ""}
              onChange={(event) =>
                patch(line.id, { translation: event.target.value || null })
              }
            />
            <span className={s.actions}>
              <button
                type="button"
                aria-label={`${name} 아래에 문장 추가`}
                disabled={lines.length >= 40}
                onClick={() => addAfter(index)}
              >
                추가
              </button>
              <button
                type="button"
                aria-label={`${name} 삭제`}
                disabled={lines.length < 2}
                onClick={() =>
                  onChange(
                    withListeningLines(
                      group,
                      lines.filter((item) => item.id !== line.id),
                    ),
                  )
                }
              >
                빼기
              </button>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
