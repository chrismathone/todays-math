import { CONCEPT_BLANK_ROUND_MAX } from "@/contracts/conceptBlank.contract";

import s from "./concept-blank.module.css";

const earlier = (round: number) =>
  round === 1
    ? "처음 내는 지면입니다"
    : round === 2
      ? "1회에 나온 문항을 뺐습니다"
      : `1회부터 ${round - 1}회까지 나온 문항을 뺐습니다`;

/** 회차 단추(원장님 2026-12-23 · Hi-fi H1) — 문항이 모자라는 첫 회차까지 보이고, 그 회차는 눌리지 않는다. */
export default function ConceptBlankRoundPicker({
  round,
  max,
  short,
  direct,
  onChange,
}: {
  round: number;
  max: number;
  /** 다음 회차에서 모자라는 자리의 이름 — «개념 질문 «상»». */
  short: string | null;
  /** 직접 고른 형식이 있다. */
  direct: boolean;
  onChange: (round: number) => void;
}) {
  if (direct)
    return (
      <div className={s.roundRow}>
        <span className={s.roundLabel}>회차</span>
        <span>직접 고른 형식이 있으면 회차를 나누지 않습니다</span>
      </div>
    );
  const shown = Math.min(short ? max + 1 : max, CONCEPT_BLANK_ROUND_MAX);
  return (
    <>
      <div className={s.roundRow}>
        <span className={s.roundLabel}>회차</span>
        <div className={s.roundSegment} role="group" aria-label="회차">
          {Array.from({ length: shown }, (_, i) => i + 1).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === round}
              disabled={value > max}
              onClick={() => onChange(value)}
            >
              {value}회
            </button>
          ))}
        </div>
        <span role="status">{earlier(round)}</span>
      </div>
      {short && (
        <p className={s.roundNote}>
          {max + 1}회부터는 {short} 문항이 모자랍니다
          {max === 1 ? " — 문항 수를 줄이면 회차가 늘어납니다" : ""}
        </p>
      )}
    </>
  );
}
