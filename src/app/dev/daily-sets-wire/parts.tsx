"use client";

import { MathText } from "@/components/math/MathText";
import ws from "@/components/unified/Workroom.module.css";
import Icon from "@/components/unified/WorkspaceIcon";

import { ROUND_LABEL, type Sheet, type Unit } from "./fixture";
import s from "./Wire.module.css";

/** 난이도 단계 — 다섯 칸 중 몇 칸이 찼나. 글자 «3단계»를 같이 쓴다(색만으로 가르지 않는다). */
export function LevelMark({ level }: { level: number }) {
  return (
    <span className={s.level}>
      <span className={s.levelBars} aria-hidden>
        {[1, 2, 3, 4, 5].map((k) => (
          <i key={k} data-on={k <= level || undefined} />
        ))}
      </span>
      {level}단계
    </span>
  );
}

export function RoundTabs({
  round,
  onRound,
  states,
}: {
  round: number;
  onRound: (round: number) => void;
  /** 회차 아래 작은 글(«치름 12-22» 등) */
  states?: (string | undefined)[];
}) {
  return (
    <div className={s.rounds} role="group" aria-label="회차">
      {ROUND_LABEL.map((label, i) => (
        <button
          key={label}
          type="button"
          aria-pressed={round === i + 1}
          onClick={() => onRound(i + 1)}
        >
          <b>{label}</b>
          {states?.[i] && <small>{states[i]}</small>}
        </button>
      ))}
    </div>
  );
}

/** 한 회차 다섯 문항 — 단계 · 유형 · 문항 · 정답. */
export function SheetTable({
  sheet,
  compact = false,
}: {
  sheet: Sheet;
  compact?: boolean;
}) {
  return (
    <table className={s.sheet} data-compact={compact || undefined}>
      <thead>
        <tr>
          <th scope="col">번호</th>
          <th scope="col">단계</th>
          {!compact && <th scope="col">유형</th>}
          <th scope="col">문항</th>
          <th scope="col">정답</th>
        </tr>
      </thead>
      <tbody>
        {sheet.items.map((item) => (
          <tr key={item.level}>
            <td className={s.num}>{item.level}</td>
            <td>
              <LevelMark level={item.level} />
            </td>
            {!compact && <td className={s.type}>{item.type}</td>}
            <td className={s.content}>
              <MathText text={item.content} />
            </td>
            <td className={s.answer}>
              <MathText text={item.answer} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PrintButtons({
  round,
  copies,
}: {
  round?: number;
  copies?: number;
}) {
  const head = round ? `${round}회 ` : "";
  const tail = copies ? ` (${copies}부)` : "";
  return (
    <div className={s.printRow}>
      <button type="button" className={ws.primaryButton}>
        <Icon name="print" size={18} />
        {head}문제지 인쇄{tail}
      </button>
      <button type="button" className={ws.outlineButton}>
        {head}정답지 인쇄
      </button>
    </div>
  );
}

export const unitPath = (u: Unit) => `${u.grade} › ${u.chapter} › ${u.section}`;

export function Missing({ unit }: { unit: Unit }) {
  return (
    <div className={s.missing}>
      <strong>아직 없음</strong>
      <span>
        {unit.section} 차시는 일일테스트 시험지가 아직 없습니다. 다섯 단계를
        채울 문항이 모이면 만들어집니다.
      </span>
    </div>
  );
}

/** A4 지면 — 문제지 또는 정답지. 지면 띠가 내려 주는 배율로 줄어든다. */
export function SheetPaper({
  unit,
  sheet,
  answers,
}: {
  unit: Unit;
  sheet: Sheet;
  answers: boolean;
}) {
  return (
    <article className={s.paper}>
      <header>
        <span>일일테스트 · {answers ? "정답지" : "문제지"}</span>
        <h3>
          {unit.section} · {sheet.round}회
        </h3>
        <p>
          {unit.grade} › {unit.chapter}
          {!answers && <span className={s.nameLine}>이름</span>}
        </p>
      </header>
      <ol>
        {sheet.items.map((item) => (
          <li key={item.level}>
            <b>{item.level}.</b>
            <div>
              {answers ? (
                <MathText text={item.answer} />
              ) : (
                <MathText text={item.content} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}
