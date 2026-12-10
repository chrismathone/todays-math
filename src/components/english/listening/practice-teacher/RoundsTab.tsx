"use client";

/**
 * 회차(final-9) — 학년 · 24회차 × 실제 기출 · 변형 하 · 중 · 상. 칸마다 [재생] · 상태 · 쓰는 숙제, 아래 재생 줄
 * (대본 보기 · 숙제에 쓰기 → 새 숙제 폼을 채워 연다 — final-10).
 * 🔴 상태는 «준비됨»(교사 미리 듣기 목록에 있는 세트)과 «준비 중» 둘뿐이다 — 저장소가 검수 대기 · 만드는 중을 가르지 않는다(store.md §8 ⑧).
 * «쓰는 숙제»는 지금 목록으로 숙제의 차례를 다시 짠 것이다(서버가 숙제마다 세트를 주지 않는다 — teacher-ui.md §5).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { ListeningPracticeGrade } from "@/contracts/listeningPractice.contract";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import {
  GRADES,
  KIND_LONG,
  KINDS,
  ROUNDS,
  gradeLabel,
  homeworkLive,
  homeworkSetIds,
  roundLabel,
  roundWhen,
  typeLabel,
} from "./model";
import { Seg } from "./parts";
import type { Prefill } from "./HomeworkForm";
import { homeworkTarget } from "./CheckSheetTab";
import {
  practiceErrorText,
  type ClassOption,
  type HomeworkDetail,
  type HomeworkSummary,
  type PreviewSet,
  type PreviewSetSummary,
  type TeacherPracticeSource,
} from "./source";
import s from "./practiceTeacher.module.css";

const clock = (ms: number) => {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

export function RoundsTab({
  source,
  sets,
  homeworks,
  details,
  classes,
  today,
  onUse,
}: {
  source: TeacherPracticeSource;
  sets: readonly PreviewSetSummary[];
  homeworks: readonly HomeworkSummary[];
  details: ReadonlyMap<string, HomeworkDetail>;
  classes: readonly ClassOption[];
  today: string;
  onUse: (prefill: Prefill) => void;
}) {
  const [grade, setGrade] = useState<ListeningPracticeGrade | "all">("all");
  const [current, setCurrent] = useState<PreviewSetSummary | null>(null);
  const [full, setFull] = useState<PreviewSet | null>(null);
  const [itemIndex, setItemIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [error, setError] = useState("");
  const [script, setScript] = useState(false);
  const scriptRef = useRef<HTMLButtonElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const wantPlay = useRef(false);

  const slot = (g: string, y: number, r: number, k: string) =>
    sets.find(
      (x) => x.grade === g && x.year === y && x.round === r && x.kind === k,
    ) ?? null;
  /** 세트마다 쓰는 숙제의 대상 이름 */
  const uses = useMemo(() => {
    const out = new Map<string, string[]>();
    const catalog: CatalogSetSummary[] = sets.map((x) => ({
      setId: x.setId,
      grade: x.grade,
      year: x.year,
      round: x.round,
      kind: x.kind,
      items: x.items,
    }));
    for (const h of homeworks) {
      if (!homeworkLive(h, today)) continue;
      const name = homeworkTarget(details.get(h.homeworkId), classes).name;
      for (const id of homeworkSetIds(h.settings, catalog))
        out.set(id, [...(out.get(id) ?? []), name]);
    }
    return out;
  }, [sets, homeworks, details, classes, today]);

  const item = full?.set.items[itemIndex] ?? null;
  const url =
    current && item ? source.audioUrl(current.setId, item.audio.assetId) : "";
  const length = item ? item.audio.endMs - item.audio.startMs : 0;

  async function open(x: PreviewSetSummary) {
    if (current?.setId === x.setId) {
      if (playing) pause();
      else void play();
      return;
    }
    pause();
    setCurrent(x);
    setFull(null);
    setItemIndex(0);
    setPosition(0);
    setError("");
    wantPlay.current = true;
    try {
      setFull(await source.previewSet(x.setId));
    } catch (e) {
      setError(practiceErrorText(e));
    }
  }
  function pause() {
    wantPlay.current = false;
    audio.current?.pause();
    setPlaying(false);
  }
  async function play(from?: number) {
    const el = audio.current;
    if (!el || !item || !url) return;
    try {
      if (el.getAttribute("src") !== url) el.src = url;
      el.currentTime = (item.audio.startMs + (from ?? position)) / 1000;
      setPlaying(true);
      await el.play();
    } catch {
      setPlaying(false);
      setError("음원을 재생하지 못했습니다.");
    }
  }
  // 세트를 읽으면 첫 문항부터 재생(음원이 있을 때)
  useEffect(() => {
    if (full && wantPlay.current && url) {
      wantPlay.current = false;
      void play(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);
  useEffect(() => () => audio.current?.pause(), []);

  const shownGrades = grade === "all" ? GRADES : [grade];
  const ready = sets.length;

  return (
    <>
      <div className={s.tools}>
        <Seg
          label="학년 보기"
          value={grade}
          options={[
            ["all", "전체"] as const,
            ...GRADES.map((g) => [g, gradeLabel(g)] as const),
          ]}
          onChange={setGrade}
        />
        <span className={s.summary}>
          24회차 · 96세트(실제 24 · 변형 72) · 준비됨 {ready}세트
        </span>
        <span className={s.legendDots}>
          <span>
            <span className={`${s.dot} ${s.dotOk}`} />
            준비됨
          </span>
          <span>
            <span className={s.dot} />
            준비 중
          </span>
        </span>
      </div>
      <div className={`${s.card} ${s.roundsWrap}`}>
        <table className={`${s.tb} ${s.rt}`} aria-label="회차">
          <colgroup>
            <col style={{ width: 196 }} />
            <col />
            <col />
            <col />
            <col />
            <col style={{ width: 124 }} />
          </colgroup>
          <thead>
            <tr>
              <th>회차</th>
              {KINDS.map((k) => (
                <th key={k}>{KIND_LONG[k]}</th>
              ))}
              <th>쓰는 숙제</th>
            </tr>
          </thead>
          <tbody>
            {shownGrades.map((g) => (
              <RoundGroup
                key={g}
                grade={g}
                slot={slot}
                current={current}
                playing={playing}
                uses={uses}
                onPlay={(x) => void open(x)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {current ? (
        <section className={s.player} aria-label="재생 줄">
          <button
            type="button"
            className={`${s.btn} ${s.pb}`}
            disabled={!url}
            onClick={() => (playing ? pause() : void play())}
          >
            {playing ? "일시정지" : "재생"}
          </button>
          <div className={s.playerInfo}>
            <b>
              {gradeLabel(current.grade)} ·{" "}
              {roundLabel(current.year, current.round)} ·{" "}
              {KIND_LONG[current.kind]}
            </b>
            <span>
              {item
                ? `${item.number}번 · ${typeLabel(item.type)} · 문장 ${item.sentences.length}개`
                : error || "세트를 읽는 중입니다."}
              {full && !url ? " · 음원이 없는 세트입니다" : ""}
            </span>
          </div>
          <select
            aria-label="문항"
            className={`${s.select} ${s.selSm} ${s.itemSel}`}
            value={itemIndex}
            disabled={!full}
            onChange={(e) => {
              pause();
              setItemIndex(Number(e.target.value));
              setPosition(0);
            }}
          >
            {(full?.set.items ?? []).map((x, i) => (
              <option key={x.itemId} value={i}>
                {x.number} / {full!.set.items.length}번
              </option>
            ))}
          </select>
          <input
            className={s.range}
            type="range"
            aria-label="재생 위치"
            min={0}
            max={Math.max(1, length)}
            step={100}
            value={Math.min(position, length)}
            disabled={!url}
            onChange={(e) => {
              const v = Number(e.target.value);
              setPosition(v);
              if (audio.current && item)
                audio.current.currentTime = (item.audio.startMs + v) / 1000;
            }}
          />
          <span className={s.tm}>
            {clock(position)} / {clock(length)}
          </span>
          <button
            ref={scriptRef}
            type="button"
            className={`${s.btn} ${s.sm}`}
            disabled={!item}
            onClick={() => setScript(true)}
          >
            대본 보기
          </button>
          <button
            type="button"
            className={`${s.btn} ${s.sm} ${s.pri}`}
            onClick={() => {
              pause();
              onUse({
                grade: current.grade,
                year: current.year as 2025 | 2026,
                round: current.round,
                kind: current.kind,
              });
            }}
          >
            숙제에 쓰기
          </button>
          <audio
            ref={audio}
            preload="none"
            onTimeUpdate={(e) => {
              if (!item) return;
              const at =
                e.currentTarget.currentTime * 1000 - item.audio.startMs;
              if (at >= length) {
                pause();
                setPosition(length);
              } else setPosition(Math.max(0, at));
            }}
            onPause={() => setPlaying(false)}
          />
        </section>
      ) : null}

      {script && item && current ? (
        <PickerDialog
          title={`대본 · ${gradeLabel(current.grade)} ${roundLabel(current.year, current.round)} ${
            KIND_LONG[current.kind]
          } ${item.number}번`}
          onClose={() => setScript(false)}
          returnFocus={scriptRef}
          size="fit"
        >
          <div
            className={`${s.root} ${s.script}`}
            style={{ padding: "16px 20px" }}
          >
            <section>
              <h3>{item.stemKo}</h3>
              {item.choices.map((c, i) => (
                <p key={i}>
                  <span>{i + 1}</span>
                  {c.kind === "text" ? c.text : (c.image.alt ?? "그림 보기")}
                  {i + 1 === item.answer ? <b className={s.ok}> 정답</b> : null}
                </p>
              ))}
            </section>
            <section>
              {item.sentences.map((x) => (
                <p key={x.index}>
                  <span>{x.speaker}</span>
                  {x.en}
                  <small>{x.ko}</small>
                </p>
              ))}
            </section>
          </div>
        </PickerDialog>
      ) : null}
    </>
  );
}

function RoundGroup({
  grade,
  slot,
  current,
  playing,
  uses,
  onPlay,
}: {
  grade: ListeningPracticeGrade;
  slot: (
    g: string,
    y: number,
    r: number,
    k: string,
  ) => PreviewSetSummary | null;
  current: PreviewSetSummary | null;
  playing: boolean;
  uses: ReadonlyMap<string, string[]>;
  onPlay: (set: PreviewSetSummary) => void;
}) {
  return (
    <>
      <tr className={s.gr}>
        <td colSpan={6}>
          {gradeLabel(grade)}
          <span>네 회차 · 16세트</span>
        </td>
      </tr>
      {ROUNDS.map((r) => {
        const row = KINDS.map((k) => slot(grade, r.year, r.round, k));
        const used = [
          ...new Set(row.flatMap((x) => (x ? (uses.get(x.setId) ?? []) : []))),
        ];
        return (
          <tr key={`${r.year}-${r.round}`}>
            <td>
              <b>{roundLabel(r.year, r.round)}</b>{" "}
              <span className={s.mut} style={{ fontSize: 12 }}>
                {roundWhen(r.year, r.round)}
              </span>
            </td>
            {KINDS.map((k, i) => {
              const x = row[i];
              const on = !!x && current?.setId === x.setId;
              const name = `${gradeLabel(grade)} ${roundLabel(r.year, r.round)} ${KIND_LONG[k]}`;
              return (
                <td key={k} className={`${s.lv} ${on ? s.cur : ""}`}>
                  <span className={s.lvc}>
                    <button
                      type="button"
                      className={`${s.btn} ${s.xs} ${on ? s.on : ""}`}
                      disabled={!x}
                      aria-label={`${name} ${on && playing ? "일시정지" : "재생"}`}
                      onClick={() => x && onPlay(x)}
                    >
                      {on && playing ? "일시정지" : "재생"}
                    </button>
                    <span>
                      <span className={`${s.dot} ${x ? s.dotOk : ""}`} />
                      {x ? "준비됨" : "준비 중"}
                    </span>
                  </span>
                </td>
              );
            })}
            <td className={s.uses}>{used.length ? used.join(" · ") : "—"}</td>
          </tr>
        );
      })}
    </>
  );
}
