"use client";

/**
 * 고른 문항 — 듣기 · 보기와 정답 · 대본 · 메타데이터(2026-12-22). 난이도 · 유형 · 소재 · 주제어는 이 자리에서 고친다.
 * 대본의 꼴(그림 보기 · 말하는 사람)은 `ItemScript` 한 벌이 정한다.
 */
import { useId, useState } from "react";
import type {
  EnglishItemPatch,
  EnglishItemRow,
} from "@/contracts/englishItem.contract";
import { ItemScript, type ScriptFold } from "./ItemScript";
import {
  DIFFICULTY_OPTIONS,
  THEME_OPTIONS,
  TYPE_OPTIONS,
  classificationLines,
  durationOf,
  isEstimatedDifficulty,
  itemKey,
  lengthText,
  listeningOf,
  metadataGroups,
  sourceText,
  useText as usedText,
} from "./itemsModel";
import { Seg, useLoaded } from "./parts";
import {
  practiceErrorText,
  type BodyItem,
  type SetBody,
  type TeacherPracticeSource,
} from "./source";
import { RATES, usePosition, type ItemPlayer } from "./useItemPlayer";
import s from "./items.module.css";

export function ItemDetail({
  row,
  source,
  player,
  picked,
  uses,
  onPick,
  onMoveTo,
  onSaved,
  onUseRound,
  onEditMaterial,
}: {
  row: EnglishItemRow;
  source: TeacherPracticeSource;
  player: ItemPlayer;
  picked: boolean;
  /** 이 묶음을 지금 쓰는 과제의 대상 이름 */
  uses: readonly string[];
  onPick: () => void;
  /** 같은 묶음의 다른 문항으로 */
  onMoveTo: (itemId: string) => void;
  onSaved: (row: EnglishItemRow) => void;
  /** 회차를 통째로 과제에 — 연습 세트일 때만 */
  onUseRound: (() => void) | null;
  /** 내 자료를 문제 제작에서 연다 */
  onEditMaterial: (() => void) | null;
}) {
  const key = itemKey(row);
  const [fold, setFold] = useState<ScriptFold>({ script: true, korean: true });
  const body = useLoaded(`${key}@${row.ref.version}`, () =>
    player.body(row.ref),
  );
  const items = body.value?.items ?? [];
  const at = items.findIndex((i) => i.itemId === row.ref.itemId);
  const item = items[at] ?? null;
  return (
    <>
      <header className={s.detailHead}>
        <h3>{sourceText(row)}</h3>
        <p>
          {row.code} · {usedText(row.use)}
          {uses.length ? ` · 쓰는 과제 ${uses.join(" · ")}` : ""}
        </p>
        <div className={s.detailActions}>
          {row.assignable ? (
            <button
              type="button"
              className={`${s.box} ${picked ? "" : s.primary}`}
              onClick={onPick}
            >
              {picked ? "빼기" : "담기"}
            </button>
          ) : (
            <span className={s.blocked}>
              {row.blockedReason ?? "과제로 낼 수 없습니다"}
            </span>
          )}
          {onEditMaterial ? (
            <button type="button" className={s.box} onClick={onEditMaterial}>
              자료 고치기
            </button>
          ) : null}
          {onUseRound ? (
            <button type="button" className={s.box} onClick={onUseRound}>
              회차를 과제에 쓰기
            </button>
          ) : null}
          <span className={s.stepper}>
            <button
              type="button"
              className={s.box}
              disabled={at <= 0}
              onClick={() => onMoveTo(items[at - 1]!.itemId)}
            >
              앞 문항
            </button>
            <select
              aria-label="묶음의 문항"
              value={row.ref.itemId}
              disabled={items.length < 2}
              onChange={(e) => onMoveTo(e.target.value)}
            >
              {item ? null : (
                <option value={row.ref.itemId}>{row.number}번</option>
              )}
              {items.map((i) => (
                <option key={i.itemId} value={i.itemId}>
                  {i.number} / {items.length}번
                </option>
              ))}
            </select>
            <button
              type="button"
              className={s.box}
              disabled={at < 0 || at >= items.length - 1}
              onClick={() => onMoveTo(items[at + 1]!.itemId)}
            >
              뒤 문항
            </button>
          </span>
        </div>
      </header>
      <PlayerLine row={row} item={item} player={player} />
      {item && body.value ? (
        <Script
          row={row}
          item={item}
          imageUrl={body.value.imageUrl}
          player={player}
          fold={fold}
          onFold={setFold}
        />
      ) : (
        <div className={s.section}>
          <p className={s.promptText}>{row.prompt}</p>
          <p className={s.note} role={body.loading ? "status" : "alert"}>
            {body.loading
              ? "대본과 보기를 읽는 중입니다."
              : body.error || "이 문항의 대본과 보기를 아직 볼 수 없습니다."}
          </p>
        </div>
      )}
      {row.editable ? (
        <Classification key={key} row={row} source={source} onSaved={onSaved} />
      ) : null}
      <div className={s.meta}>
        {[
          ...(row.editable
            ? []
            : [{ title: "분류", lines: classificationLines(row) }]),
          ...metadataGroups(row),
        ].map((group) => (
          <section key={group.title}>
            <h4>{group.title}</h4>
            <dl>
              {group.lines.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}

function PlayerLine({
  row,
  item,
  player,
}: {
  row: EnglishItemRow;
  item: BodyItem | null;
  player: ItemPlayer;
}) {
  const key = itemKey(row);
  const mine = player.track?.key === key;
  const position = usePosition(player.position, mine);
  const state = mine ? player.track!.state : null;
  const length = item?.audio
    ? item.audio.endMs - item.audio.startMs
    : (durationOf(row) ?? 0);
  const silent = durationOf(row) === null;
  const sounding = state === "playing" || state === "loading";
  return (
    <div className={s.player} role="group" aria-label="듣기">
      <button
        type="button"
        className={s.button}
        disabled={silent}
        data-on={sounding || undefined}
        onClick={() => player.toggle(row)}
      >
        {state === "loading" ? "여는 중" : sounding ? "멈춤" : "재생"}
      </button>
      <input
        type="range"
        aria-label="재생 위치"
        min={0}
        max={Math.max(1, length)}
        step={100}
        value={Math.min(position, length)}
        aria-valuetext={`${lengthText(position)} / ${lengthText(length)}`}
        disabled={silent || !item?.audio}
        onChange={(e) => player.seek(row, Number(e.target.value))}
      />
      <span className={s.clock}>
        {lengthText(Math.min(position, length))} / {lengthText(length)}
      </span>
      <Seg
        label="빠르기"
        value={player.rate}
        options={RATES}
        onChange={player.setRate}
      />
      {player.error?.key === key ? (
        <p role="alert" className={s.playError}>
          {player.error.message}
        </p>
      ) : null}
    </div>
  );
}

function Script({
  row,
  item,
  imageUrl,
  player,
  fold,
  onFold,
}: {
  row: EnglishItemRow;
  item: BodyItem;
  imageUrl: SetBody["imageUrl"];
  player: ItemPlayer;
  fold: ScriptFold;
  onFold: (fold: ScriptFold) => void;
}) {
  const mine = player.track?.key === itemKey(row);
  const position = usePosition(player.position, mine);
  const now = (item.audio?.startMs ?? 0) + position;
  const playing =
    mine && player.track!.state === "playing"
      ? item.sentences.findIndex((x) => now >= x.startMs && now < x.endMs)
      : -1;
  return (
    <div className={s.section}>
      <ItemScript
        item={item}
        imageUrl={imageUrl}
        playingSentence={playing}
        onPlaySentence={
          durationOf(row) === null
            ? undefined
            : (index) =>
                playing === index
                  ? player.pause()
                  : void player.play(row, { sentence: index })
        }
        fold={fold}
        onFold={onFold}
      />
    </div>
  );
}

/** 교사가 고치는 칸 — 고르는 대로 저장한다. 고친 칸은 다시 재거나 분류해도 덮이지 않는다 */
function Classification({
  row,
  source,
  onSaved,
}: {
  row: EnglishItemRow;
  source: TeacherPracticeSource;
  onSaved: (row: EnglishItemRow) => void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [word, setWord] = useState("");
  const keywords = listeningOf(row)?.keywords ?? [];
  async function save(patch: EnglishItemPatch) {
    setBusy(true);
    setStatus("");
    setError("");
    try {
      onSaved(await source.patchItem(row.code, patch));
      setStatus("저장 완료");
      return true;
    } catch (cause) {
      setError(practiceErrorText(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const fixed = (key: string) =>
    row.metadata.provenance[key] === "teacher" ? <em>직접 고침</em> : null;
  return (
    <section className={s.classify} aria-label="분류" aria-busy={busy}>
      <h4>
        분류
        <span role="status">{busy ? "저장 중" : status}</span>
      </h4>
      <div className={s.fieldRow}>
        <span>
          난이도{" "}
          {isEstimatedDifficulty(row) ? <em>추정</em> : fixed("difficulty")}
        </span>
        <Seg
          label="난이도"
          value={row.difficulty}
          options={DIFFICULTY_OPTIONS}
          disabled={busy}
          onChange={(difficulty) => void save({ difficulty })}
        />
      </div>
      <div className={s.fieldRow}>
        <label htmlFor={`${id}-type`}>유형 {fixed("type")}</label>
        <select
          id={`${id}-type`}
          value={row.type}
          disabled={busy}
          onChange={(e) =>
            void save({ type: e.target.value as EnglishItemRow["type"] })
          }
        >
          {TYPE_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className={s.fieldRow}>
        <label htmlFor={`${id}-theme`}>소재 {fixed("theme")}</label>
        <select
          id={`${id}-theme`}
          value={row.theme ?? ""}
          disabled={busy}
          onChange={(e) =>
            void save({
              theme: (e.target.value || null) as EnglishItemRow["theme"],
            })
          }
        >
          <option value="">정하지 않음</option>
          {THEME_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <form
        className={s.fieldRow}
        onSubmit={async (e) => {
          e.preventDefault();
          const next = word.trim();
          if (!next || busy) return;
          if (
            keywords.includes(next) ||
            (await save({ keywords: [...keywords, next] }))
          )
            setWord("");
        }}
      >
        <label htmlFor={`${id}-word`}>주제어 {fixed("keywords")}</label>
        <div className={s.words}>
          {keywords.map((k) => (
            <button
              key={k}
              type="button"
              className={s.chip}
              disabled={busy}
              aria-label={`주제어 ${k} 지우기`}
              onClick={() =>
                void save({ keywords: keywords.filter((x) => x !== k) })
              }
            >
              {k} <span aria-hidden="true">×</span>
            </button>
          ))}
          <input
            id={`${id}-word`}
            value={word}
            maxLength={100}
            placeholder="더할 낱말"
            onChange={(e) => setWord(e.target.value)}
          />
          <button
            type="submit"
            className={s.box}
            disabled={busy || !word.trim() || keywords.length >= 30}
          >
            더하기
          </button>
        </div>
      </form>
      {error ? (
        <p role="alert" className={s.playError}>
          {error}
        </p>
      ) : null}
    </section>
  );
}
