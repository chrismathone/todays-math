"use client";

/**
 * 오른쪽 차시 판 — 영상 · 강의와 함께 풀기 · 실린 교재 · 끝까지 본 학생(H3).
 *
 * - 게시 조건은 서버가 낸 `gate`(게시 관문 `checkPublish`)를 **그대로** 그린다. 막는 것은 ✗ 와
 *   관문의 문구, 알리는 것(끝까지 보기 — 권장)은 ! 와 관문의 문구. ✓ 는 막히지 않은 조건이다.
 * - 단추는 전이표(`LECTURE_TRANSITIONS` · `VIDEO_EDITABLE_STATUSES`)로 고른다 — 라우트가 부르는
 *   규칙과 같은 표다. 관리자가 아니면 단추 대신 «관리자만 바꿀 수 있습니다» 한 줄(D-124 ⑼).
 * - 영상은 차시를 미리 보는 자리다. 재생·멈춤만 제공한다.
 * - «AI 보충 강의» 고지는 이 화면에만(D-124 ⑹).
 */
import { useContext, useEffect, useRef, useState } from "react";

import {
  PlayerFactoryContext,
  type PlayerHandle,
} from "@/components/learn/playerAdapter";
import type {
  ConceptLectureAction,
  ConceptLectureAdmin,
  ConceptUnit,
  ConceptWatch,
} from "@/contracts/conceptAdmin.contract";
import {
  LECTURE_TRANSITIONS,
  VIDEO_EDITABLE_STATUSES,
} from "@/lib/concept/lectureTransition";
import { parseYouTubeId } from "@/lib/concept/youtube";

import { formatInstantDay, lectureStateLabel, mmss } from "./conceptFormat";
import { ConceptChecks } from "./ConceptChecks";
import { Flag, UnitFlag } from "./ConceptParts";
import Icon from "./WorkspaceIcon";
import WorkProgress from "./WorkProgress";
import ws from "./Workroom.module.css";
import s from "./ConceptView.module.css";

export type PanelNotice = { kind: "status" | "error"; text: string };

type Check = { kind: "ok" | "bad" | "warn"; text: string };

const SYMBOL: Record<Check["kind"], string> = { ok: "✓", bad: "✗", warn: "!" };

// 보류 사유만 있던 응답도 같은 방식으로 보호한다.
const videoHeld = (lecture: ConceptLectureAdmin) =>
  !!(lecture.productionHeld || lecture.productionIssue);

function unregisteredLectureNote(production: ConceptUnit["production"]) {
  if (!production)
    return "제작 목록이 없어 유튜브 업로드 여부를 확인할 수 없습니다.";
  if (production.mismatch)
    return "유튜브에 올린 영상과 현재 제작본이 다릅니다.";
  if (production.uploaded) return "제작 목록에 유튜브 업로드 기록이 있습니다.";
  if (production.produced) return "제작 목록에서 이 차시의 강의를 확인하세요.";
  return "강의를 제작하면 목록에서 고를 수 있습니다.";
}

/** 게시 관문의 판정 → 조건 줄. ✗ · ! 의 문구는 관문의 것 그대로다 */
export function publishChecks(lecture: ConceptLectureAdmin): Check[] {
  const blocked = new Map(
    lecture.gate.blockers.map((b) => [b.code, b.message]),
  );
  const out: Check[] = [];
  const shown = new Set<string>();
  const bad = (code: string) => {
    shown.add(code);
    out.push({ kind: "bad", text: blocked.get(code as never)! });
  };

  const basics = (["title", "seconds"] as const).filter((c) => blocked.has(c));
  if (basics.length > 0) basics.forEach(bad);
  else out.push({ kind: "ok", text: `제목 · 길이 ${mmss(lecture.seconds)}` });

  const video = (["video_missing", "video_invalid"] as const).find((c) =>
    blocked.has(c),
  );
  if (videoHeld(lecture)) {
    // 보류 안내가 영상 칸을 대신한다. 주소를 직접 넣으라는 안내를 중복하지 않는다.
    if (video) shown.add(video);
  } else if (video === "video_missing" && lecture.productionAction) {
    shown.add(video);
    out.push({ kind: "bad", text: "제작 목록에서 업로드를 확인하세요." });
  } else if (video) bad(video);
  else out.push({ kind: "ok", text: "유튜브 주소" });

  if (blocked.has("disclosure")) bad("disclosure");
  else if (lecture.disclosure)
    out.push({ kind: "ok", text: `AI 고지 «${lecture.disclosure}»` });

  // 관문에 새 조건이 생겨도 빠뜨리지 않는다 — 모르는 것은 문구 그대로 싣는다.
  for (const b of lecture.gate.blockers)
    if (!shown.has(b.code) && !basics.includes(b.code as never))
      out.push({ kind: "bad", text: b.message });

  const review = lecture.gate.warnings.find((w) => w.code === "review");
  if (review && !videoHeld(lecture))
    out.push({ kind: "warn", text: review.message });
  else if (lecture.reviewedAt)
    out.push({
      kind: "ok",
      text: `끝까지 봄 — ${formatInstantDay(lecture.reviewedAt)}`,
    });
  for (const w of lecture.gate.warnings)
    if (w.code !== "review") out.push({ kind: "warn", text: w.message });
  return out;
}

export default function ConceptUnitPanel({
  context,
  unit,
  lectures,
  watch,
  loading,
  loadError,
  onRetry,
  canEdit,
  videoEmbed,
  busy,
  notice,
  onOpenBatch,
  picked,
  onPick,
  expanded,
  onWatch,
  onAction,
}: {
  context: string;
  unit: ConceptUnit | null;
  lectures: ConceptLectureAdmin[];
  /** 고른 반의 게시 강의별 «끝까지 본 학생» — 표에서 연 판에만 */
  watch: ReadonlyMap<string, ConceptWatch>;
  loading: boolean;
  loadError: string | null;
  onRetry: () => void;
  canEdit: boolean;
  videoEmbed: boolean;
  busy: boolean;
  notice: PanelNotice | null;
  onOpenBatch: () => void;
  picked: string | null;
  onPick: (id: string) => void;
  expanded: string | null;
  onWatch: (id: string) => void;
  onAction: (
    lecture: ConceptLectureAdmin,
    action: ConceptLectureAction,
  ) => Promise<void>;
}) {
  const selected =
    lectures.find((l) => l.id === picked) ??
    lectures.find((l) => l.status === "draft") ??
    lectures[0] ??
    null;

  const noticeLine = notice ? (
    <p
      role={notice.kind === "error" ? "alert" : "status"}
      className={notice.kind === "error" ? s.noticeError : s.noticeOk}
    >
      {notice.text}
    </p>
  ) : null;

  const state = selected ? lectureStateLabel(selected.status) : null;
  const privacy = selected?.uploadPrivacy;
  const privacyLabel = privacy
    ? {
        unlisted: "일부 공개",
        private: "비공개",
        public: "전체 공개",
        unknown: "공개 범위 미확인",
      }[privacy]
    : null;
  const currentWatch = selected ? watch.get(selected.id) : undefined;
  const singleTitle =
    lectures.length === 1 &&
    selected?.title &&
    selected.title !== unit?.section;
  return (
    <aside className={s.side} aria-label="차시 판">
      <header>
        <div className={s.pair}>
          <p className={s.sideKicker}>{context || unit?.code || "차시 판"}</p>
          {state ? (
            <Flag tone={state.key}>{state.label}</Flag>
          ) : unit ? (
            <UnitFlag unit={unit} />
          ) : null}
        </div>
        {unit && (
          <>
            <h2 className={s.sideTitle}>
              {singleTitle ? selected.title : unit.section}
            </h2>
            <p className={s.sideMeta}>
              {[
                unit.grade,
                unit.chapter,
                singleTitle ? unit.section : null,
                selected && mmss(selected.seconds),
                privacyLabel && "유튜브 " + privacyLabel,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </>
        )}
      </header>
      {loading ? (
        <WorkProgress label="차시의 강의를 불러오는 중입니다…" />
      ) : loadError ? (
        <div className={s.errorPanel}>
          <p role="alert">{loadError}</p>
          <button type="button" className={ws.outlineButton} onClick={onRetry}>
            차시 강의 다시 불러오기
          </button>
        </div>
      ) : !unit ? (
        <p className={s.sideNote}>
          반 공통 진도가 없어 차시를 표시할 수 없습니다.
        </p>
      ) : !selected ? (
        <>
          <div className={s.sideEmpty}>
            <b>이 차시에는 등록한 강의가 없습니다.</b>
            <span>{unregisteredLectureNote(unit.production)}</span>
          </div>
          {canEdit ? (
            <button
              type="button"
              className={ws.outlineButton}
              onClick={onOpenBatch}
            >
              제작 목록 보기
            </button>
          ) : (
            <p className={s.sideNote}>관리자만 바꿀 수 있습니다.</p>
          )}
        </>
      ) : (
        <>
          {lectures.length > 1 && (
            <ul className={s.lectures}>
              {lectures.map((l) => {
                const label = lectureStateLabel(l.status);
                return (
                  <li key={l.id} data-selected={l.id === selected.id}>
                    <Flag tone={label.key}>{label.label}</Flag>
                    <button
                      type="button"
                      className={s.link}
                      disabled={busy}
                      aria-pressed={l.id === selected.id}
                      onClick={() => onPick(l.id)}
                    >
                      {l.title || "제목 없음"}
                    </button>
                    <small>{mmss(l.seconds)}</small>
                  </li>
                );
              })}
            </ul>
          )}
          {videoHeld(selected) ? (
            <p className={s.noticeError}>
              {canEdit && selected.productionIssue
                ? selected.productionIssue
                : "영상 공개 보류"}
            </p>
          ) : (
            <VideoFrame
              key={`${selected.id}:${selected.videoUrl}:${videoEmbed}`}
              lecture={selected}
              embed={videoEmbed}
            />
          )}
          <ConceptChecks key={selected.id} lecture={selected} />
          {currentWatch && (
            <WatchLine
              watch={currentWatch}
              title={selected.title}
              expanded={expanded === selected.id}
              onToggle={() => onWatch(selected.id)}
            />
          )}
          {selected.status !== "published" && (
            <ul className={s.checks} aria-label="게시 조건">
              {publishChecks(selected).map((c, i) => (
                <li key={i} data-kind={c.kind}>
                  <span aria-hidden="true">{SYMBOL[c.kind]}</span>
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
          )}
          <div
            className={
              selected.status === "published"
                ? s.publishedActions
                : s.draftActions
            }
          >
            {selected.disclosure && (
              <p className={s.sideNote}>{selected.disclosure}</p>
            )}
            {canEdit ? (
              <LectureActions
                key={selected.id}
                lecture={selected}
                onOpenBatch={onOpenBatch}
                busy={busy}
                onAction={onAction}
              />
            ) : (
              <p className={s.sideNote}>관리자만 바꿀 수 있습니다.</p>
            )}
          </div>
        </>
      )}
      {noticeLine}
    </aside>
  );
}

function WatchLine({
  watch,
  title,
  expanded,
  onToggle,
}: {
  watch: ConceptWatch;
  title: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className={s.watch}>
      <div className={s.pair}>
        <strong>끝까지 본 학생</strong>
        <button
          type="button"
          className={s.link}
          aria-expanded={expanded}
          onClick={onToggle}
        >
          {watch.total <= 30 && (
            <span className={s.meter} aria-hidden="true">
              {Array.from({ length: watch.total }, (_, n) => (
                <i key={n} data-done={n < watch.watched} />
              ))}
            </span>
          )}
          <span>
            {watch.watched}/{watch.total}명
          </span>
          <Icon name="down" size={14} />
        </button>
      </div>
      {expanded && (
        <div className={s.pending}>
          {watch.pending.length ? (
            <>
              <small>아직 끝까지 안 본 학생 {watch.pending.length}명</small>
              <ul aria-label={`«${title}» 아직 끝까지 안 본 학생`}>
                {watch.pending.map((student) => (
                  <li key={student.id}>{student.name}</li>
                ))}
              </ul>
            </>
          ) : (
            <small>모두 끝까지 봤습니다.</small>
          )}
        </div>
      )}
    </div>
  );
}

function VideoFrame({
  lecture,
  embed,
}: {
  lecture: ConceptLectureAdmin;
  embed: boolean;
}) {
  const createPlayer = useContext(PlayerFactoryContext);
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<PlayerHandle | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<
    "idle" | "loading" | "playing" | "paused" | "ended" | "failed"
  >("idle");
  const { videoUrl, title } = lecture;
  const canPlay = embed && !!videoUrl && !!parseYouTubeId(videoUrl);

  useEffect(() => {
    if (!attempt || !canPlay || !videoUrl || !host.current) return;
    let alive = true;
    const dispose = () => {
      alive = false;
      const current = player.current;
      player.current = null;
      current?.destroy();
    };
    const fail = () => {
      if (!alive) return;
      dispose();
      setStatus("failed");
    };

    void createPlayer({
      host: host.current,
      videoUrl,
      title,
      start: 0,
      onEvent: (event) => {
        if (!alive || event === "buffering") return;
        if (event === "error") fail();
        else setStatus(event);
      },
    })
      .then((created) => {
        if (!alive) {
          created.destroy();
          return;
        }
        player.current = created;
        setStatus("paused");
        created.play();
      })
      .catch(fail);
    return dispose;
  }, [attempt, canPlay, createPlayer, title, videoUrl]);

  function togglePlay() {
    const current = player.current;
    if (!current) {
      setStatus("loading");
      setAttempt((count) => count + 1);
    } else if (status === "playing") current.pause();
    else {
      if (status === "ended") current.seekTo(0);
      current.play();
    }
  }

  const playing = status === "playing";
  const loading = status === "loading";
  return (
    <div className={s.frame}>
      <div className={s.frameIn}>
        <p className={s.frameTitle} aria-hidden="true">
          {title}
        </p>
        {!videoUrl && (
          <p className={s.frameNote} aria-hidden="true">
            영상 주소가 아직 없습니다
          </p>
        )}
        {status === "failed" && <p role="alert">영상을 불러오지 못했습니다.</p>}
        {canPlay && (
          <button
            type="button"
            className={playing ? s.framePause : ws.outlineButton}
            aria-label={playing ? "멈춤" : undefined}
            disabled={loading}
            onClick={togglePlay}
          >
            {playing ? null : loading ? "영상 준비 중…" : "재생"}
          </button>
        )}
      </div>
      {canPlay && <div ref={host} className={s.frameHost} />}
    </div>
  );
}

function LectureActions({
  lecture,
  busy,
  onAction,
  onOpenBatch,
}: {
  onOpenBatch: () => void;
  lecture: ConceptLectureAdmin;
  busy: boolean;
  onAction: (
    lecture: ConceptLectureAdmin,
    action: ConceptLectureAction,
  ) => Promise<void>;
}) {
  const [videoOpen, setVideoOpen] = useState(false);
  const [url, setUrl] = useState("");
  const status = lecture.status;
  const publishable = (
    LECTURE_TRANSITIONS.publish.from as readonly string[]
  ).includes(status);
  const archivable = (
    LECTURE_TRANSITIONS.archive.from as readonly string[]
  ).includes(status);
  const held = videoHeld(lecture);
  const needsVideo = held || lecture.videoUrl === null;
  const fromList = held || !!lecture.productionAction;
  const editingVideo = videoOpen && !fromList;

  if (archivable) {
    return (
      <div className={s.actions}>
        <button
          type="button"
          className={ws.outlineButton}
          title={
            lecture.publishedAt
              ? formatInstantDay(lecture.publishedAt) + " 게시"
              : undefined
          }
          disabled={busy}
          onClick={() => void onAction(lecture, { action: "archive" })}
        >
          게시 내리기
        </button>
      </div>
    );
  }

  return (
    <>
      {editingVideo ? (
        <form
          className={s.inlineForm}
          onSubmit={(event) => {
            event.preventDefault();
            void onAction(lecture, { action: "video", videoUrl: url.trim() });
          }}
        >
          <label className={s.field}>
            <span>영상 주소</span>
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://www.youtube.com/watch?v=…"
              inputMode="url"
              autoComplete="off"
              maxLength={200}
            />
          </label>
          <div className={s.actions}>
            <button
              type="submit"
              className={ws.primaryButton}
              disabled={busy || !url.trim()}
            >
              저장
            </button>
            <button
              type="button"
              className={ws.outlineButton}
              onClick={() => setVideoOpen(false)}
            >
              취소
            </button>
          </div>
        </form>
      ) : null}
      <div className={s.actions}>
        {needsVideo &&
        VIDEO_EDITABLE_STATUSES.includes(status) &&
        !editingVideo ? (
          <button
            type="button"
            className={ws.primaryButton}
            disabled={busy}
            onClick={fromList ? onOpenBatch : () => setVideoOpen(true)}
          >
            {fromList
              ? lecture.productionAction === "attach"
                ? "묶음 등록에서 확인"
                : "업로드 확인"
              : "주소 넣기"}
          </button>
        ) : null}
        {!needsVideo && lecture.reviewedAt === null ? (
          <button
            type="button"
            className={ws.outlineButton}
            disabled={busy}
            onClick={() => void onAction(lecture, { action: "review" })}
          >
            끝까지 봤다
          </button>
        ) : null}
        {publishable ? (
          <button
            type="button"
            className={needsVideo ? ws.outlineButton : ws.primaryButton}
            disabled={busy || held || !lecture.gate.canPublish}
            onClick={() => void onAction(lecture, { action: "publish" })}
          >
            {status === "archived" ? "다시 게시" : "게시"}
          </button>
        ) : null}
      </div>
      {needsVideo ? (
        <p className={s.sideNote}>
          {fromList
            ? "제작본과 일치하는 영상만 묶음 등록에서 연결합니다."
            : "올린 영상의 주소를 넣으면 게시할 수 있습니다."}
        </p>
      ) : lecture.reviewedAt === null ? (
        <p className={s.sideNote}>
          끝까지 보지 않아도 게시할 수 있습니다 — 권장입니다.
        </p>
      ) : null}
      {status === "archived" && lecture.publishedAt ? (
        <p className={s.sideNote}>
          게시를 내렸습니다 · 마지막 게시{" "}
          {formatInstantDay(lecture.publishedAt)}
        </p>
      ) : null}
    </>
  );
}

export function RegisterForm({
  unit,
  busy,
  onSubmit,
  onCancel,
}: {
  unit: ConceptUnit | null;
  busy: boolean;
  onSubmit: (raw: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [raw, setRaw] = useState("");
  return (
    <form
      className={s.register}
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit(raw);
      }}
    >
      <p className={s.sideKicker}>한 편만 등록</p>
      <h2 className={s.sideTitle}>meta.json으로 초안 등록</h2>
      <p className={s.sideMeta}>
        차시는 meta.json 의 unitCode 를 따릅니다.
        {unit
          ? ` 없으면 «${unit.section}»(${unit.code})에 붙입니다.`
          : " 없으면 차시를 먼저 고르세요."}
      </p>
      <label className={s.field}>
        <span>meta.json 내용</span>
        <textarea
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
          rows={9}
          spellCheck={false}
          placeholder='{"lessonTitle": "…", "fps": 30, "totalFrames": …}'
        />
      </label>
      <div className={s.actions}>
        <button
          type="submit"
          className={ws.primaryButton}
          disabled={busy || !raw.trim()}
        >
          초안으로 등록
        </button>
        <button type="button" className={ws.outlineButton} onClick={onCancel}>
          취소
        </button>
      </div>
      <p className={s.sideNote}>
        등록한 강의는 초안입니다. 게시는 따로 합니다.
      </p>
    </form>
  );
}
