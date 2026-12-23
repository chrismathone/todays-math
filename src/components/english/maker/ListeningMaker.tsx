"use client";

/**
 * 오늘 영어 — «문제 제작»의 만들기 · 듣기 (Hi-fi H3 2026-12-22).
 *
 * 저장 · 음원 올리기 · 권리 확인은 영어듣기와 같은 `useListeningDraft`, 문제지 PDF 는 자료함과 같은 `ListeningAssessmentImport` 다 —
 * AI 만들기의 조건과 요청은 `useListeningGenerate` 다. 이 파일은 배치만 정한다. 방식마다 초안이 따로라 오가도 남는다. 저장한 자료의 검수 · 발행 · 과제는 영어듣기에서 한다(`onOpenListening`).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  ENGLISH_GRADES,
  englishGradeSchema,
  type EnglishGrade,
} from "@/contracts/english.contract";
import {
  LISTENING_AI_BASIS,
  LISTENING_DIFFICULTIES,
  LISTENING_DIFFICULTY_LABELS,
  type ListeningDifficulty,
} from "@/contracts/englishListeningGenerate.contract";
import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import type { EnglishV2Use } from "@/contracts/englishV2.contract";
import { usesWholeSourceAssessmentAudio } from "@/lib/english/listening/wholeSource";

import { ListeningAssessmentImport } from "../bank/ListeningAssessmentImport";
import { ListeningLatest } from "../listening/ListeningLatest";
import { ListeningLines } from "../listening/ListeningLines";
import { ListeningTeacherAudio } from "../listening/ListeningTeacherAudio";
import {
  emptyListeningEdit,
  isListeningAiSource,
  needsListeningSpeech,
  newListeningGroup,
  newListeningQuestion,
  withoutListeningLines,
  type ListeningEdit,
  type ListeningEditGroup,
  type ListeningEditQuestion,
} from "../listening/listeningDraft";
import { listeningRequest } from "../listening/listeningClient";
import { useListeningDraft } from "../listening/useListeningDraft";
import ListeningCompose from "./ListeningCompose";
import ListeningQuestionFields from "./ListeningQuestionFields";
import { FieldRow, Segmented } from "./MakerFields";
import MakerHead from "./MakerHead";
import { useBoardTop } from "./useBoardTop";
import {
  listeningRequestLine,
  useListeningGenerate,
} from "./useListeningGenerate";
import l from "./listening.module.css";
import s from "./maker.module.css";

/** 만드는 방식 — 늘리면 조건 칸에 그대로 선다 */
const METHODS = [
  { value: "ai", label: "AI로 만들기" },
  { value: "write", label: "직접 쓰기" },
  { value: "file", label: "문제지 PDF" },
] as const;
type Method = (typeof METHODS)[number]["value"];

const USES: [EnglishV2Use, string][] = [
  ["store_original", "원본 보관"],
  ["teacher_review", "교사 재생"],
  ["distribution", "학생 배정"],
];

const blank = (): ListeningEdit => ({
  ...emptyListeningEdit(),
  groups: [newListeningGroup(5)],
});

export default function ListeningMaker({
  active,
  nav,
  defaultGrade = "중2",
  openRequest,
  onOpened,
  onOpenListening,
}: {
  active: boolean;
  nav?: ReactNode;
  /** 고른 시험의 학년 */
  defaultGrade?: EnglishGrade;
  /** 영어듣기 · 자료함에서 고치러 온 자료(문장으로 나뉜 대본) */
  openRequest?: { id: string; version: number };
  onOpened?: (version: number) => void;
  /** 저장한 자료를 영어듣기에서 연다 — 검수 · 발행 · 과제 */
  onOpenListening?: (setId: string) => void;
}) {
  const [method, setMethod] = useState<Method>("ai");
  const [nationalImport, setNationalImport] = useState(false);
  const [importState, setImportState] = useState({ dirty: false, busy: false });
  const [infoOpen, setInfoOpen] = useState(true);
  const [groupIndex, setGroupIndex] = useState(0);
  const [rightsChecked, setRightsChecked] = useState(false);
  const [spokenOpen, setSpokenOpen] = useState(false);
  const board = useBoardTop();
  const root = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const write = useListeningDraft();
  const ai = useListeningDraft();
  /** AI 초안을 두고 조건을 다시 펴 놓았나 */
  const [composing, setComposing] = useState(false);
  const [madeLine, setMadeLine] = useState("");
  /** 묶음마다 바꿔 고른 음성의 빠르기 — 안 바꾸면 자료에 적힌 값(`speechPace`)이다 */
  const [paces, setPaces] = useState<Record<string, ListeningDifficulty>>({});
  const generate = useListeningGenerate({
    defaultGrade,
    onMade: (edit, request) => {
      ai.begin(null, edit, true);
      ai.setNotice("");
      setMadeLine(listeningRequestLine(request));
      setPaces({});
      setComposing(false);
      setGroupIndex(0);
      setInfoOpen(false);
      setSpokenOpen(false);
      // 칸을 쌓는 좁은 화면에서는 [만들기]가 아래에 있다 — 결과는 머리부터 보인다
      if (root.current?.getClientRects().length)
        root.current.scrollIntoView?.({ block: "start" });
    },
  });
  const editor = method === "ai" ? ai : write;
  const { draft, setDraft, saved, dirty, pending } = editor;
  const { begin } = write;
  // 첫 초안 — 빈 묶음 하나와 보기 다섯짜리 문항 하나
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (started) return;
    queueMicrotask(() => {
      setStarted(true);
      begin(null, blank());
    });
  }, [started, begin]);
  // 전국 원본 등록 칸을 열지는 은행 응답이 정한다(자료함과 같다)
  const askNational = active && method === "file" && !nationalImport;
  useEffect(() => {
    if (!askNational) return;
    const controller = new AbortController();
    void fetch("/api/english/listening/bank?limit=1", {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (body?.meta?.nationalImport === true) setNationalImport(true);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [askNational]);
  // 고치러 온 자료 — 만들던 AI 초안이 있으면 먼저 묻는다
  const openedRef = useRef<number | undefined>(undefined);
  const aiBusy = Boolean(ai.pending) || generate.busy;
  useEffect(() => {
    if (
      !active ||
      !openRequest ||
      aiBusy ||
      openedRef.current === openRequest.version
    )
      return;
    const { id, version } = openRequest;
    openedRef.current = version;
    queueMicrotask(() => {
      onOpened?.(version);
      setMethod("ai");
      if (
        ai.dirty &&
        !window.confirm("저장하지 않은 AI 초안을 버리고 자료를 열까요?")
      )
        return;
      void ai.run("자료를 여는 중입니다.", async (signal) => {
        const detail = await listeningRequest<ListeningSetDetail>(
          `/sets/${encodeURIComponent(id)}`,
          signal,
        );
        signal.throwIfAborted();
        ai.begin(detail);
        setMadeLine("");
        setPaces({});
        setComposing(false);
        setGroupIndex(0);
        setInfoOpen(false);
      });
    });
  }, [active, openRequest, onOpened, aiBusy, ai]);
  const unsaved = write.dirty || ai.dirty || importState.dirty;
  useEffect(() => {
    if (!unsaved) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [unsaved]);

  const busy = Boolean(pending);
  const isAi = draft?.basis === LISTENING_AI_BASIS;
  const group = draft?.groups[groupIndex] ?? draft?.groups[0] ?? null;
  const groupAt = group && draft ? draft.groups.indexOf(group) : 0;
  const wholeAudio = Boolean(
    group &&
    usesWholeSourceAssessmentAudio({
      source: saved?.document.source,
      groups: [group],
    }),
  );
  const uses = draft?.rights.allowedUses ?? [];
  const canUpload =
    saved !== null &&
    editor.rightsReviewed &&
    uses.includes("store_original" as never);

  function change(patch: Partial<ListeningEdit>) {
    if (patch.basis !== undefined || patch.rights !== undefined)
      setRightsChecked(false);
    setDraft((value) => (value ? { ...value, ...patch } : value));
  }
  function changeGroup(
    update: (value: ListeningEditGroup) => ListeningEditGroup,
  ) {
    if (!group) return;
    setDraft((value) =>
      value
        ? {
            ...value,
            groups: value.groups.map((item) =>
              item.id === group.id ? update(item) : item,
            ),
          }
        : value,
    );
  }
  const changeScript = (patch: Partial<ListeningEditGroup["transcript"]>) =>
    changeGroup((value) => ({
      ...value,
      transcript: { ...value.transcript, ...patch },
    }));
  const changeQuestion = (id: string, patch: Partial<ListeningEditQuestion>) =>
    changeGroup((value) => ({
      ...value,
      questions: value.questions.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  function addGroup() {
    if (!draft) return;
    change({ groups: [...draft.groups, newListeningGroup(5)] });
    setGroupIndex(draft.groups.length);
  }
  function removeGroup() {
    if (!draft || !group) return;
    if (!window.confirm(`묶음 ${groupAt + 1}과 문항을 지울까요?`)) return;
    change({ groups: draft.groups.filter((item) => item.id !== group.id) });
    setGroupIndex(Math.max(0, groupAt - 1));
  }
  /** 음성을 만들어야 하는 묶음들 */
  const waiting = (draft?.groups ?? []).filter((item) =>
    needsListeningSpeech(
      item,
      saved
        ? (saved.document.groups.find(({ id }) => id === item.id) as
            ListeningEditGroup | undefined)
        : undefined,
    ),
  );
  const speechGrade = englishGradeSchema.safeParse(draft?.level);
  const paceOf = (item?: ListeningEditGroup): ListeningDifficulty =>
    (item && paces[item.id]) ??
    item?.transcript.speechPace?.difficulty ??
    "mid";
  function speak(ids: string[]) {
    if (!speechGrade.success) return;
    editor.speak(ids, (id) => {
      const item = draft?.groups.find((one) => one.id === id);
      return {
        // 음성이 있으면 그 음성의 학년으로 — 자료의 학년만 고쳐도 모든 문장을 다시 사지 않는다
        grade:
          (item?.audio && item.transcript.speechPace?.grade) ||
          speechGrade.data,
        difficulty: paceOf(item),
      };
    });
  }
  function useOwnRecording() {
    if (
      !group ||
      !window.confirm(
        "직접 녹음한 음원을 쓸까요? 이 묶음은 문장 나눔이 풀려 AI 음성을 만들 수 없습니다.",
      )
    )
      return;
    changeGroup(withoutListeningLines);
    change({
      basis: `${LISTENING_AI_BASIS.replace(" · 합성 음성", "")} · 직접 녹음`,
    });
    setInfoOpen(true);
  }
  function make() {
    if (
      ai.dirty &&
      !window.confirm(
        "아직 저장하지 않은 초안을 새로 만든 결과로 바꾸시겠습니까?",
      )
    )
      return;
    void generate.make();
  }
  function startNew() {
    if (dirty && !window.confirm("저장하지 않은 입력을 버릴까요?")) return;
    begin(null, blank());
    editor.setNotice("");
    setGroupIndex(0);
    setInfoOpen(true);
    setRightsChecked(false);
  }
  /** 문제지에서 등록한 자료를 이 화면의 편집 칸으로 연다 — 쓰던 직접 쓰기 초안이 있으면 먼저 묻는다 */
  function openImported(id: string) {
    void editor.run("등록한 자료를 여는 중입니다.", async (signal) => {
      const detail = await listeningRequest<ListeningSetDetail>(
        `/sets/${encodeURIComponent(id)}`,
        signal,
      );
      signal.throwIfAborted();
      if (
        dirty &&
        !window.confirm(
          "듣기 자료를 등록했습니다. 저장하지 않은 직접 쓰기 입력을 버리고 열까요?",
        )
      ) {
        editor.setNotice(
          "듣기 자료를 등록했습니다. 자료함에서 열 수 있습니다.",
        );
        return;
      }
      begin(detail);
      setGroupIndex(0);
      setMethod("write");
      setInfoOpen(false);
      editor.setNotice("듣기 자료를 등록했습니다.");
    });
  }

  const writing =
    draft !== null && (method === "write" || (method === "ai" && !composing));
  const methods = (
    <Segmented
      options={METHODS}
      value={method}
      disabled={busy || importState.busy || generate.busy}
      onChange={(next) => {
        editor.setNotice("");
        setMethod(next);
        setGroupIndex(0);
        setRightsChecked(false);
        setInfoOpen(next === "write" && !write.saved);
      }}
    />
  );
  return (
    <div ref={root} className={s.maker}>
      <MakerHead nav={nav}>
        {writing ? (
          <>
            {saved ? (
              <>
                {method === "write" ? (
                  <button
                    type="button"
                    className={s.outline}
                    disabled={busy}
                    onClick={startNew}
                  >
                    새로 만들기
                  </button>
                ) : null}
                {onOpenListening ? (
                  <button
                    type="button"
                    className={s.outline}
                    disabled={busy || dirty}
                    title={
                      dirty ? "초안을 저장한 뒤 열 수 있습니다" : undefined
                    }
                    onClick={() => onOpenListening(saved.id)}
                  >
                    영어듣기에서 열기
                  </button>
                ) : null}
                {editor.usable ? (
                  <span className={s.badge} data-tone="done">
                    과제에 쓸 수 있음
                  </span>
                ) : (
                  <button
                    type="button"
                    className={s.outline}
                    disabled={busy}
                    title="대본 · 정답 · 음성을 직접 확인한 뒤 누르세요"
                    onClick={editor.ready}
                  >
                    확인 끝 · 과제에 쓰기
                  </button>
                )}
              </>
            ) : null}
            <button
              type="button"
              className={s.primary}
              disabled={busy}
              onClick={editor.save}
            >
              초안 저장
            </button>
          </>
        ) : null}
      </MakerHead>
      {pending ? (
        <div role="status" className={s.strip}>
          <span>{pending}</span>
          {editor.speaking ? null : (
            <button type="button" className={s.outline} onClick={editor.stop}>
              작업 중단
            </button>
          )}
        </div>
      ) : editor.notice ? (
        <p role="status" className={s.strip}>
          {editor.notice}
        </p>
      ) : null}
      {editor.error ? (
        <div role="alert" className={s.strip} data-tone="danger">
          <span>{editor.error}</span>
          {editor.conflict ? (
            <button
              type="button"
              className={s.outline}
              onClick={() => editor.inspectLatest()}
            >
              최신 저장본 확인
            </button>
          ) : null}
        </div>
      ) : null}
      {editor.latest ? (
        <div className={l.latest}>
          <ListeningLatest
            latest={editor.latest}
            onReplace={() => {
              if (
                editor.latest &&
                (!dirty || window.confirm("저장하지 않은 입력을 버릴까요?"))
              )
                editor.adopt(editor.latest);
            }}
            onKeep={() => editor.setLatest(null)}
          />
        </div>
      ) : null}
      {method === "file" ? (
        <div className={`${s.summary} ${l.methodLine}`}>
          <FieldRow label="방식">{methods}</FieldRow>
        </div>
      ) : writing && infoOpen ? (
        <fieldset
          disabled={busy}
          className={l.info}
          aria-label="자료 정보와 사용 권리"
        >
          <FieldRow label="방식">{methods}</FieldRow>
          <label className={l.field}>
            <span>제목</span>
            <input
              aria-label="자료 제목"
              maxLength={200}
              value={draft.title}
              onChange={(event) => change({ title: event.target.value })}
            />
          </label>
          <label className={l.field}>
            <span>학년</span>
            <select
              aria-label="학년"
              className={s.select}
              value={draft.level ?? ""}
              onChange={(event) =>
                change({ level: event.target.value || null })
              }
            >
              <option value="">미지정</option>
              {draft.level &&
              !(ENGLISH_GRADES as readonly string[]).includes(draft.level) ? (
                <option>{draft.level}</option>
              ) : null}
              {ENGLISH_GRADES.map((grade) => (
                <option key={grade}>{grade}</option>
              ))}
            </select>
          </label>
          <label className={l.field}>
            <span>출처</span>
            <input
              aria-label="제작 출처·사용 허락 근거"
              maxLength={1000}
              placeholder="직접 작성 · 직접 녹음"
              value={draft.basis}
              readOnly={isListeningAiSource(draft)}
              onChange={(event) => change({ basis: event.target.value })}
            />
          </label>
          <div className={l.rights}>
            <FieldRow label="용도">
              <div className={s.chips}>
                {USES.map(([use, label]) => (
                  <label key={use}>
                    <input
                      type="checkbox"
                      aria-label={label}
                      disabled={isListeningAiSource(draft)}
                      checked={uses.includes(use as never)}
                      onChange={(event) => {
                        const next = event.target.checked
                          ? [...uses, use]
                          : uses.filter((item) => item !== use);
                        change({
                          rights: next.length
                            ? {
                                rightsStatus: "approved",
                                allowedUses: next as typeof uses,
                              }
                            : { rightsStatus: "unknown", allowedUses: [] },
                        });
                      }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </FieldRow>
            {isListeningAiSource(draft) ? (
              <span className={s.hint}>
                AI가 새로 쓴 글이라 저장할 때 사용 권리를 함께 기록합니다.
              </span>
            ) : editor.rightsReviewed ? (
              <span className={s.badge} data-tone="done">
                사용 권리 확인됨
              </span>
            ) : (
              <>
                <label className={l.check}>
                  <input
                    type="checkbox"
                    checked={rightsChecked}
                    onChange={(event) => setRightsChecked(event.target.checked)}
                  />
                  적은 출처와 사용 허락을 직접 확인했습니다
                </label>
                <button
                  type="button"
                  className={s.outline}
                  disabled={
                    !rightsChecked || !draft.basis.trim() || !uses.length
                  }
                  onClick={() => {
                    setRightsChecked(false);
                    editor.confirmRights();
                  }}
                >
                  저장하고 권리 확인
                </button>
              </>
            )}
            <button
              type="button"
              className={`${s.outline} ${l.fold}`}
              onClick={() => setInfoOpen(false)}
            >
              자료 정보 접기
            </button>
          </div>
        </fieldset>
      ) : writing ? (
        <div className={`${s.summary} ${l.line}`}>
          <p>
            <strong>{draft.title || "제목 없는 초안"}</strong>
            <span>
              {(isAi
                ? ["AI로 만들기", madeLine || (draft.level ?? "학년 미지정")]
                : [
                    method === "ai" ? "AI로 만들기" : "직접 쓰기",
                    draft.level ?? "학년 미지정",
                    draft.basis || "출처 미입력",
                    USES.filter(([use]) => uses.includes(use as never))
                      .map(([, label]) => label)
                      .join(" · ") || "용도 미지정",
                    editor.rightsReviewed ? "권리 확인됨" : "권리 확인 전",
                  ]
              ).join(" · ")}
            </span>
          </p>
          {method === "ai" ? (
            <button
              type="button"
              className={s.outline}
              disabled={busy}
              onClick={() => setComposing(true)}
            >
              조건 펴기
            </button>
          ) : null}
          <button
            type="button"
            className={s.outline}
            onClick={() => setInfoOpen(true)}
          >
            자료 정보 펴기
          </button>
        </div>
      ) : null}
      <div ref={board} className={s.board} aria-busy={busy}>
        <div className={`${l.panel} ${l.import}`} hidden={method !== "file"}>
          <ListeningAssessmentImport
            active={active && method === "file"}
            nationalImport={nationalImport}
            open={method === "file"}
            onState={(nextDirty, nextBusy) =>
              setImportState((value) =>
                value.dirty === nextDirty && value.busy === nextBusy
                  ? value
                  : { dirty: nextDirty, busy: nextBusy },
              )
            }
            onImported={openImported}
          />
        </div>
        {method === "ai" && !writing ? (
          <ListeningCompose
            state={generate}
            methods={methods}
            locked={busy}
            onMake={make}
            onResult={draft ? () => setComposing(false) : undefined}
          />
        ) : null}
        {writing ? (
          <fieldset
            key={`${method}:${editor.session}`}
            disabled={busy}
            className={l.panel}
            aria-label="듣기 문제"
          >
            <div className={l.bar}>
              {draft.groups.length ? (
                <div role="group" aria-label="묶음" className={s.seg}>
                  {draft.groups.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={index === groupAt}
                      onClick={() => setGroupIndex(index)}
                    >
                      {/* 묶음이 많으면 번호만 — 이름은 읽어 준다 */}
                      {draft.groups.length > 4 ? (
                        <>
                          <span className={s.srOnly}>묶음 </span>
                          {index + 1}
                        </>
                      ) : (
                        `묶음 ${index + 1}`
                      )}
                    </button>
                  ))}
                </div>
              ) : null}
              <button
                type="button"
                className={s.outline}
                disabled={draft.groups.length >= 30}
                onClick={addGroup}
              >
                묶음 추가
              </button>
              {group ? (
                <>
                  <div className={l.audio}>
                    {group.audio ? (
                      <ListeningTeacherAudio
                        key={`${group.audio.assetId}:${group.audio.sha256}:${active ? (saved?.mediaUrlsByAssetId[group.audio.assetId] ?? "") : ""}`}
                        compact
                        url={
                          active
                            ? saved?.mediaUrlsByAssetId[group.audio.assetId]
                            : undefined
                        }
                        durationMs={group.audio.durationMs}
                        disabled={busy}
                      />
                    ) : (
                      <p className={s.hint}>
                        {group.transcript.lines
                          ? "음성 없음 · 대본을 다 고친 뒤 만드세요."
                          : canUpload
                            ? "음원 없음 · MP3 · WAV, 최대 64MB · 30분"
                            : "음원은 원본 보관을 고르고 사용 권리를 확인한 뒤 올립니다."}
                      </p>
                    )}
                  </div>
                  {group.transcript.lines ? (
                    <>
                      {waiting.includes(group) ? (
                        <>
                          <select
                            aria-label="읽는 빠르기"
                            title="앞 음성과 다른 빠르기를 고르면 모든 문장을 다시 만듭니다"
                            className={s.select}
                            value={paceOf(group)}
                            onChange={(event) =>
                              setPaces({
                                ...paces,
                                [group.id]: event.target
                                  .value as ListeningDifficulty,
                              })
                            }
                          >
                            {LISTENING_DIFFICULTIES.map((value) => (
                              <option key={value} value={value}>
                                빠르기 {LISTENING_DIFFICULTY_LABELS[value]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className={s.primary}
                            disabled={!speechGrade.success}
                            title={
                              speechGrade.success
                                ? undefined
                                : "자료 정보에서 학년을 고르세요"
                            }
                            onClick={() => speak([group.id])}
                          >
                            {group.audio ? "고친 문장만 다시" : "음성 만들기"}
                          </button>
                        </>
                      ) : null}
                      {waiting.length > 1 ? (
                        <button
                          type="button"
                          className={s.outline}
                          disabled={!speechGrade.success}
                          onClick={() => speak(waiting.map(({ id }) => id))}
                        >
                          {waiting.length}묶음 모두 만들기
                        </button>
                      ) : null}
                      {group.audio ? null : (
                        <button
                          type="button"
                          className={s.outline}
                          onClick={useOwnRecording}
                        >
                          직접 녹음
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <input
                        ref={file}
                        type="file"
                        hidden
                        aria-label={`묶음 ${groupAt + 1} 음원 (MP3·WAV)`}
                        accept=".mp3,.wav,audio/mpeg,audio/wav"
                        disabled={!canUpload}
                        onChange={(event) => {
                          const chosen = event.target.files?.[0];
                          if (chosen) editor.upload(group.id, chosen);
                          event.target.value = "";
                        }}
                      />
                      <button
                        type="button"
                        className={s.outline}
                        disabled={!canUpload}
                        onClick={() => file.current?.click()}
                      >
                        {group.audio ? "음원 바꾸기" : "음원 올리기"}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className={s.outline}
                    onClick={removeGroup}
                  >
                    묶음 삭제
                  </button>
                </>
              ) : null}
            </div>
            {group ? (
              <div className={l.body}>
                {group.transcript.lines ? (
                  <div className={l.script}>
                    <ListeningLines
                      group={group}
                      prefix={`묶음 ${groupAt + 1}`}
                      onChange={(next) => changeGroup(() => next)}
                    />
                  </div>
                ) : (
                  <div className={l.script}>
                    <label>
                      <span>영어 대본</span>
                      <textarea
                        aria-label={`묶음 ${groupAt + 1} 영어 대본`}
                        lang="en"
                        maxLength={40000}
                        placeholder={"M: \nW: "}
                        value={group.transcript.text}
                        onChange={(event) =>
                          changeScript({
                            text: event.target.value,
                            // 발음용을 따로 쓰지 않았으면 같이 간다
                            ...(group.transcript.spokenText ===
                            group.transcript.text
                              ? { spokenText: event.target.value }
                              : {}),
                          })
                        }
                      />
                    </label>
                    <label>
                      <span>해석</span>
                      <textarea
                        aria-label={`묶음 ${groupAt + 1} 해석`}
                        maxLength={40000}
                        value={group.transcript.translation ?? ""}
                        onChange={(event) =>
                          changeScript({
                            translation: event.target.value || null,
                          })
                        }
                      />
                    </label>
                    {spokenOpen ||
                    group.transcript.spokenText !== group.transcript.text ? (
                      <label>
                        <span className={l.spokenHead}>
                          발음용 대본
                          <button
                            type="button"
                            className={s.textButton}
                            onClick={() => {
                              changeScript({
                                spokenText: group.transcript.text,
                              });
                              setSpokenOpen(false);
                            }}
                          >
                            영어 대본과 같게
                          </button>
                        </span>
                        <textarea
                          aria-label={`묶음 ${groupAt + 1} 발음용 대본`}
                          lang="en"
                          maxLength={40000}
                          value={group.transcript.spokenText}
                          onChange={(event) =>
                            changeScript({ spokenText: event.target.value })
                          }
                        />
                      </label>
                    ) : (
                      <p className={l.spoken}>
                        <strong>발음용 대본</strong>
                        <span>영어 대본과 같음</span>
                        <button
                          type="button"
                          className={`${s.outline} ${l.small}`}
                          onClick={() => setSpokenOpen(true)}
                        >
                          따로 쓰기
                        </button>
                      </p>
                    )}
                  </div>
                )}
                <div className={l.questions}>
                  <div className={l.questionsHead}>
                    <h2>문항</h2>
                    <span>{group.questions.length}개</span>
                    <button
                      type="button"
                      className={`${s.outline} ${l.small}`}
                      disabled={group.questions.length >= 30}
                      onClick={() =>
                        changeGroup((value) => ({
                          ...value,
                          questions: [
                            ...value.questions,
                            {
                              ...newListeningQuestion(5),
                              ...(value.transcript.lines
                                ? { evidenceLineIds: [] }
                                : {}),
                            },
                          ],
                        }))
                      }
                    >
                      문항 추가
                    </button>
                  </div>
                  <div className={l.grid}>
                    {group.questions.map((question, index) => {
                      const prefix = `묶음 ${groupAt + 1} 문항 ${index + 1}`;
                      return (
                        <ListeningQuestionFields
                          key={question.id}
                          question={question}
                          number={question.sourceNumber ?? index + 1}
                          prefix={prefix}
                          wholeAudio={wholeAudio}
                          audioMs={group.audio?.durationMs ?? null}
                          lines={group.transcript.lines}
                          onPatch={(patch) =>
                            changeQuestion(question.id, patch)
                          }
                          onRemove={() => {
                            if (window.confirm(`${prefix}을 지울까요?`))
                              changeGroup((value) => ({
                                ...value,
                                questions: value.questions.filter(
                                  (item) => item.id !== question.id,
                                ),
                              }));
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className={s.empty}>
                <p>묶음을 추가하세요</p>
              </div>
            )}
          </fieldset>
        ) : null}
      </div>
    </div>
  );
}
