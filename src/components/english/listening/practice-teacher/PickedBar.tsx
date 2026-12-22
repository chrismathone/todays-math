"use client";

/**
 * 담은 문항 — 화면 아래에 붙은 한 줄과 차례를 바꾸는 창(2026-12-22). 담은 차례가 푸는 차례다.
 * 끌기는 공용 `useReorder`(줄째 · 손잡이 없음 · 손가락은 길게 · Alt+↑ ↓), 단추로도 앞뒤로 옮긴다.
 */
import { useRef, useState } from "react";
import {
  ENGLISH_ITEM_DIFFICULTY_LABELS,
  type EnglishItemRow,
} from "@/contracts/englishItem.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { useReorder } from "@/components/reorder/useReorder";
import {
  durationOf,
  itemKey,
  lengthText,
  movePick,
  pickedSummary,
  sourceText,
} from "./itemsModel";
import { typeLabel } from "./model";
import s from "./items.module.css";

export interface BarNotice {
  tone: "done" | "warn";
  text: string;
}

export function PickedBar({
  picks,
  notice,
  waiting,
  onChange,
  onAssign,
}: {
  picks: readonly EnglishItemRow[];
  /** 방금 담은 결과 · 못 한 일 — 목록 위에 끼우면 줄이 밀려 다음 [담기]를 헛누른다 */
  notice: BarNotice | null;
  /** [과제로 출제]를 아직 누를 수 없는 까닭 — 없으면 누를 수 있다 */
  waiting: string | null;
  onChange: (picks: EnglishItemRow[]) => void;
  onAssign: () => void;
}) {
  const [open, setOpen] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const empty = picks.length === 0;
  return (
    <section
      className={s.bar}
      aria-label="담은 문항"
      data-empty={empty || undefined}
    >
      <p role="status">
        {empty ? (
          "담은 문항이 없습니다. 목록에서 [담기]를 누르세요."
        ) : (
          <>
            담은 문항 <b>{pickedSummary(picks)}</b>
          </>
        )}
      </p>
      {notice ? (
        <p
          role={notice.tone === "warn" ? "alert" : "status"}
          className={s.notice}
          data-tone={notice.tone}
        >
          {notice.text}
        </p>
      ) : null}
      {!empty && waiting ? <p className={s.waiting}>{waiting}</p> : null}
      <div className={s.barActions}>
        <button
          ref={openRef}
          type="button"
          className={s.button}
          disabled={empty}
          onClick={() => setOpen(true)}
        >
          담은 문항 보기
        </button>
        <button
          type="button"
          className={`${s.button} ${s.primary}`}
          disabled={empty || !!waiting}
          onClick={onAssign}
        >
          과제로 출제
        </button>
      </div>
      {open ? (
        <PickedDialog
          picks={picks}
          returnFocus={openRef}
          onChange={onChange}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </section>
  );
}

function PickedDialog({
  picks,
  returnFocus,
  onChange,
  onClose,
}: {
  picks: readonly EnglishItemRow[];
  returnFocus: React.RefObject<HTMLButtonElement | null>;
  onChange: (picks: EnglishItemRow[]) => void;
  onClose: () => void;
}) {
  const list = useRef<HTMLOListElement>(null);
  const move = (from: number, to: number) => {
    if (to >= 0 && to < picks.length) onChange(movePick(picks, from, to));
  };
  const reorder = useReorder({
    axis: "y",
    count: picks.length,
    root: list,
    ghost: true,
    label: (i) => `${i + 1}번`,
    onMove: ({ from, to }) => move(from, to),
  });
  return (
    <PickerDialog
      title="담은 문항"
      titleAside={<span className={s.aside}>{pickedSummary(picks)}</span>}
      size={picks.length > 8 ? "fill" : "fit"}
      onClose={onClose}
      returnFocus={returnFocus}
      footer={
        <>
          <span>
            위에서부터 풉니다. 줄을 끌어 차례를 바꿉니다(손가락은 길게
            누릅니다).
          </span>
          <button
            type="button"
            className={`${s.box} ${s.last}`}
            disabled={!picks.length}
            onClick={() => onChange([])}
          >
            모두 빼기
          </button>
        </>
      }
    >
      {picks.length ? (
        <ol ref={list} className={s.picked} aria-label="담은 문항 차례">
          {picks.map((row, i) => {
            const ms = durationOf(row);
            const grip = reorder.handleProps(i, {
              surface: true,
              className: s.pick,
            });
            return (
              <li key={itemKey(row)} {...reorder.itemProps(i)} {...grip}>
                <b className={s.order}>{i + 1}</b>
                <p>
                  <b>{row.prompt}</b>
                  <span>
                    {[
                      sourceText(row),
                      typeLabel(row.type),
                      row.difficulty
                        ? ENGLISH_ITEM_DIFFICULTY_LABELS[row.difficulty]
                        : "",
                      ms === null ? "" : lengthText(ms),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </p>
                <span className={s.pickActions}>
                  <button
                    type="button"
                    className={s.box}
                    disabled={i === 0}
                    aria-label={`${i + 1}번 앞으로`}
                    onClick={() => move(i, i - 1)}
                  >
                    앞으로
                  </button>
                  <button
                    type="button"
                    className={s.box}
                    disabled={i === picks.length - 1}
                    aria-label={`${i + 1}번 뒤로`}
                    onClick={() => move(i, i + 1)}
                  >
                    뒤로
                  </button>
                  <button
                    type="button"
                    className={s.box}
                    aria-label={`${i + 1}번 빼기`}
                    onClick={() => onChange(picks.filter((_, k) => k !== i))}
                  >
                    빼기
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className={s.none}>담은 문항이 없습니다.</p>
      )}
      {reorder.overlay}
    </PickerDialog>
  );
}
