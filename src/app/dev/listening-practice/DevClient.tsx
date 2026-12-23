"use client";

/** `/dev/listening-practice` 의 손 — 메모리 원천을 짓고 학생 화면을 띄운다(학생 앱의 판 · 토큰 안에서). */
import { ListeningRoleSwitch } from "./RoleSwitch";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  listeningPracticeSetSchema,
  type ListeningPracticeGrade,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  ListeningPracticeApp,
  type PracticeDevOpen,
} from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import {
  PracticeSourceError,
  type PracticeSource,
} from "@/components/learn/english-listening/practice/source";
import {
  memoryPracticeCatalog,
  type PracticeCatalog,
} from "@/lib/english/listening/practice/catalog";
import {
  LISTENING_PRACTICE_DEV_PATH,
  practiceDirectorPreviewPaths,
} from "@/lib/english/listening/practice/mediaPaths";
import { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";
import {
  devStageAvailable,
  isPracticeDevStage,
  prepareDevStage,
  PRACTICE_DEV_STAGES,
  summarizeDevSet,
  type PracticeDevSetSummary,
  type PracticeDevStageGroup,
  type PracticeDevStageId,
} from "@/lib/english/listening/practiceDevStages";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import { kstDateOf } from "@/lib/kstDate";
import learn from "@/components/learn/learn.module.css";

const MEDIA = `${LISTENING_PRACTICE_DEV_PATH}/media`;
const encodeKey = (key: string) =>
  key.split("/").map(encodeURIComponent).join("/");
const folderMedia = {
  setAudioUrl: (_setId: string, assetId: string) =>
    `${MEDIA}/audio/${encodeURIComponent(assetId)}`,
  imageUrl: (_setId: string, _version: number, key: string) =>
    `${MEDIA}/image/${encodeKey(key)}`,
};
const directorMedia = {
  setAudioUrl: practiceDirectorPreviewPaths.audio,
  imageUrl: (setId: string, _version: number, key: string) =>
    practiceDirectorPreviewPaths.image(setId, key),
};

/** 연 회차만 가져오고, 같은 화면의 연습과 여러 단계에서는 같은 판을 쓴다. */
function directorCatalog(summaries: PracticeDevSetSummary[]): PracticeCatalog {
  const known = new Set(summaries.map((set) => set.setId));
  const opened = new Map<string, Promise<ListeningPracticeSet>>();
  return {
    summaries: async () => summaries,
    async get(setId) {
      if (!known.has(setId)) return null;
      const pending = opened.get(setId);
      if (pending) return pending;
      const load = fetch(practiceDirectorPreviewPaths.set(setId), {
        cache: "no-store",
      })
        .then(async (response) => {
          if (response.status === 404)
            throw new PracticeSourceError(
              404,
              "NOT_FOUND",
              "듣기평가 연습을 찾을 수 없습니다.",
            );
          if (!response.ok) throw new Error("회차를 읽지 못했습니다.");
          const { set } = await response.json();
          return listeningPracticeSetSchema.parse(set);
        })
        .catch((error: unknown) => {
          opened.delete(setId);
          throw error;
        });
      opened.set(setId, load);
      return load;
    },
  };
}

/** 단계 바로 가기로 지은 화면 — 단계마다 새 원천 · 화면은 `nonce` 로 새로 선다 */
interface StageView {
  stage: PracticeDevStageId;
  source: PracticeSource;
  open: PracticeDevOpen | null;
  /** 수정안을 학생처럼 처음부터 */
  revised?: boolean;
  nonce: number;
}

export function ListeningPracticeDevClient({
  sets,
  storedSets,
  labels,
  grade,
  originNote,
  skipped,
  startSetId,
  startNo,
  startStage = null,
  fake = false,
  demoViewer = false,
}: {
  labels: Record<string, string>;
  grade: ListeningPracticeGrade;
  originNote: string;
  skipped: string[];
  startSetId: string | null;
  startNo: number | null;
  /** `?stage=` — 그 단계로 바로 연다(단계 바로 가기) */
  startStage?: string | null;
  /** `?fake=1` 로 열었다 — 바로 열기 · 목록이 지어낸 세트를 지킨다(검토 S11 — 실제 세트의 글로 바뀌지 않게) */
  fake?: boolean;
  /** 시연 계정(최고관리자 아님) — 학생 메뉴 단추를 숨긴다 */
  demoViewer?: boolean;
} & (
  | { sets: ListeningPracticeSet[]; storedSets?: never }
  | { sets?: never; storedSets: PracticeDevSetSummary[] }
)) {
  const summaries = useMemo(
    () => storedSets ?? sets!.map(summarizeDevSet),
    [sets, storedSets],
  );
  const media = storedSets ? directorMedia : folderMedia;
  // 바로 열 자리는 처음 그릴 때 «지금 주소»에서 읽는다 — 문항을 옮길 때마다 주소를 갱신하니,
  // 개발 서버가 화면을 다시 그려도(빠른 새로 고침) 주소의 첫 번호(1번)로 돌아가지 않고 지금 문항에서 연다.
  const [startAt] = useState(() => {
    const query =
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search);
    const setId = query ? query.get("set") : startSetId;
    const no = query ? Number(query.get("no")) : startNo;
    return setId && no ? { setId, number: no } : undefined;
  });
  const onPosition = useCallback(
    (at: { setId: string; number: number } | null) => {
      const url = new URL(window.location.href);
      const stage = url.searchParams.get("stage");
      // 단계를 연 채 다른 문항으로 가면 단계를 걷는다 — 새로 고침이 새 번호에서 그 단계를 다시 감지 않게(검토 S4).
      // 문항 밖(null — 목록 · 실전)으로 가는 것은 단계가 연 자리일 수 있어 기준 세트 · 번호를 남긴다
      if (stage && !at) return;
      if (
        stage &&
        at &&
        (url.searchParams.get("set") !== at.setId ||
          url.searchParams.get("no") !== String(at.number))
      )
        url.searchParams.delete("stage");
      if (at) {
        url.searchParams.set("set", at.setId);
        url.searchParams.set("no", String(at.number));
      } else {
        url.searchParams.delete("set");
        url.searchParams.delete("no");
      }
      window.history.replaceState(window.history.state, "", url);
    },
    [],
  );
  // 원천은 한 번만 짓는다 — 서버가 세트를 다시 읽어 배열이 새로 와도 푸는 중인 기록(메모리)을 잃지 않는다
  const [homework] = useState(() => demoHomework(summaries, grade));
  const [catalog] = useState(() =>
    storedSets ? directorCatalog(storedSets) : memoryPracticeCatalog(sets!),
  );
  const [source] = useState(() =>
    createLocalPracticeSource({
      catalog,
      grade,
      homework,
      ...media,
    }),
  );
  // 단계 바로 가기 — 주소의 `stage=` 로 처음부터 그 단계를 연다(새로 고침해도 그 단계 · 서버가 주소에서 읽어 준다)
  const [initialStage] = useState(() =>
    isPracticeDevStage(startStage) ? startStage : null,
  );
  // 띠가 «이 세트에 있나»를 볼 세트 — 처음은 주소의 세트, 단계를 열면 그 단계의 기준 세트
  const [baseSetId, setBaseSetId] = useState(startSetId);
  const [view, setView] = useState<StageView | null>(null);
  const [preparing, setPreparing] = useState<PracticeDevStageId | null>(
    initialStage,
  );
  const [stageError, setStageError] = useState("");
  const jumpForm = useRef<HTMLFormElement>(null);
  const nonce = useRef(0);
  /** 기준 문항 — 아래 «문항 바로 열기»에서 고른 세트 · 번호(없으면 주소 · 그 학년 첫 세트 1번) */
  const basis = useCallback(() => {
    const form = jumpForm.current ? new FormData(jumpForm.current) : null;
    const query = new URLSearchParams(window.location.search);
    const setId =
      String(form?.get("set") ?? "") || query.get("set") || startSetId;
    const no = Number(form?.get("no") ?? query.get("no") ?? startNo);
    return {
      setId: summaries.some((x) => x.setId === setId) ? setId : null,
      number: Number.isInteger(no) && no > 0 ? no : null,
    };
  }, [summaries, startSetId, startNo]);
  const goStage = useCallback(
    async (stage: PracticeDevStageId) => {
      setPreparing(stage);
      setStageError("");
      const at = basis();
      try {
        const prepared = await prepareDevStage({
          stage,
          catalog,
          grade,
          homework,
          setId: at.setId,
          number: at.number,
          ...media,
        });
        const url = new URL(window.location.href);
        url.searchParams.set("stage", stage);
        if (at.setId) url.searchParams.set("set", at.setId);
        if (at.number) url.searchParams.set("no", String(at.number));
        window.history.replaceState(window.history.state, "", url);
        setBaseSetId(at.setId);
        setView({ stage, ...prepared, nonce: ++nonce.current });
      } catch (reason) {
        setStageError(
          `단계를 열지 못했습니다 — ${reason instanceof Error ? reason.message : String(reason)}`,
        );
      } finally {
        setPreparing(null);
      }
    },
    [basis, catalog, grade, homework, media],
  );
  useEffect(() => {
    if (initialStage) void Promise.resolve().then(() => goStage(initialStage));
    // 처음 한 번
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const baseSet =
    summaries.find((x) => x.setId === baseSetId) ??
    summaries.find((x) => x.grade === grade) ??
    summaries[0];
  return (
    <div className={learn.page} data-dev-listening-practice="true">
      <StageBar
        current={view?.stage ?? null}
        preparing={preparing}
        error={stageError}
        available={(stage) => devStageAvailable(stage, baseSet, homework)}
        onPick={(stage) => void goStage(stage)}
      />
      {initialStage && !view ? (
        <p style={{ maxWidth: 760, margin: "16px auto", padding: "0 12px" }}>
          {stageError ? null : "단계를 준비하는 중입니다."}
        </p>
      ) : view ? (
        <StudentAppShell
          key={view.nonce}
          student={{ name: "시연 학생" }}
          enabled={["english-listening"]}
          preview
          hideNav={demoViewer}
          previewPath="/learn/english-listening/practice"
        >
          <ListeningPracticeApp
            source={view.source}
            originNote={originNote}
            devOpen={view.open ?? undefined}
            revised={view.revised}
            revisedLabel={view.revised}
            onPosition={onPosition}
          />
        </StudentAppShell>
      ) : (
        <StudentAppShell
          student={{ name: "시연 학생" }}
          enabled={["english-listening"]}
          preview
          hideNav={demoViewer}
          previewPath="/learn/english-listening/practice"
        >
          <ListeningPracticeApp
            source={source}
            originNote={originNote}
            startAt={startAt}
            onPosition={onPosition}
          />
        </StudentAppShell>
      )}
      <ListeningRoleSwitch at="student" />
      <DevJump
        formRef={jumpForm}
        onSetChange={setBaseSetId}
        sets={summaries}
        labels={labels}
        grade={grade}
        skipped={skipped}
        setId={startSetId}
        no={startNo}
        fake={fake}
      />
    </div>
  );
}

/** 개발 전용 — 세트 · 번호를 골라 주소 꼬리로 다시 연다(학생 화면 밖 · 아래). */
function DevJump({
  formRef,
  onSetChange,
  sets,
  labels,
  grade,
  skipped,
  setId,
  no,
  fake,
}: {
  formRef: React.RefObject<HTMLFormElement | null>;
  /** 고른 세트가 바뀌었다 — 띠가 «이 세트에 있는 단계»를 다시 본다 */
  onSetChange: (setId: string) => void;
  sets: PracticeDevSetSummary[];
  labels: Record<string, string>;
  grade: ListeningPracticeGrade;
  skipped: string[];
  setId: string | null;
  no: number | null;
  fake: boolean;
}) {
  const ordered = [...sets].sort((a, b) =>
    (labels[a.setId] ?? "").localeCompare(labels[b.setId] ?? "", "ko"),
  );
  return (
    <form
      ref={formRef}
      method="get"
      action={LISTENING_PRACTICE_DEV_PATH}
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center",
        maxWidth: 760,
        margin: "0 auto",
        padding: "16px 12px 32px",
        fontSize: 13,
      }}
    >
      <b>개발 · 문항 바로 열기</b>
      <input type="hidden" name="grade" value={grade} />
      {fake ? <input type="hidden" name="fake" value="1" /> : null}
      <select
        name="set"
        defaultValue={
          setId ?? (ordered.find((x) => x.grade === grade) ?? ordered[0])?.setId
        }
        onChange={(event) => onSetChange(event.target.value)}
      >
        {ordered.map((set) => (
          <option key={set.setId} value={set.setId}>
            {labels[set.setId] ?? set.setId} · {set.items.length}문항
          </option>
        ))}
      </select>
      <input
        type="number"
        name="no"
        min={1}
        max={20}
        defaultValue={no ?? 1}
        style={{ width: 64 }}
        aria-label="번호"
      />
      <button type="submit">열기</button>
      <a
        href={`${LISTENING_PRACTICE_DEV_PATH}?grade=${grade}${fake ? "&fake=1" : ""}`}
      >
        목록
      </a>
      {skipped.length ? (
        <details style={{ flexBasis: "100%" }}>
          <summary>건너뛴 세트 {skipped.length}개</summary>
          <ul>
            {skipped.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </form>
  );
}

const GROUP_NAME: Record<PracticeDevStageGroup, string> = {
  self: "혼자 연습",
  exam: "실전처럼",
  revised: "수정안",
  homework: "과제",
};

/**
 * 개발 전용 — 학생 화면의 단계를 한 줄(넘치면 감김)로 늘어놓고 누르면 그 단계로 곧장(화면 맨 위에 붙어 있다).
 * 기준 문항은 아래 «문항 바로 열기»에서 고른 세트 · 번호.
 */
function StageBar({
  current,
  preparing,
  error,
  available,
  onPick,
}: {
  current: PracticeDevStageId | null;
  preparing: PracticeDevStageId | null;
  error: string;
  available: (stage: PracticeDevStageId) => boolean;
  onPick: (stage: PracticeDevStageId) => void;
}) {
  const [folded, setFolded] = useState(false);
  const groups = (Object.keys(GROUP_NAME) as PracticeDevStageGroup[]).map(
    (group) => ({
      group,
      stages: PRACTICE_DEV_STAGES.filter((x) => x.group === group),
    }),
  );
  return (
    <nav
      aria-label="개발 · 단계 바로 가기"
      data-dev-stage-bar="true"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "#fffdf7",
        borderBottom: "1px solid #d9d4c7",
        padding: "6px 10px",
        fontSize: 12,
        lineHeight: 1.3,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "4px 6px",
          alignItems: "center",
          maxWidth: 960,
          margin: "0 auto",
        }}
      >
        <b>개발 · 단계</b>
        <button
          type="button"
          onClick={() => setFolded((x) => !x)}
          aria-expanded={!folded}
          style={{ fontSize: 12, padding: "1px 6px" }}
        >
          {folded ? "펴기" : "접기"}
        </button>
        {preparing ? <span role="status">준비 중</span> : null}
        {error ? <span role="alert">{error}</span> : null}
        {folded
          ? null
          : groups.map(({ group, stages }) => (
              <span
                key={group}
                role="group"
                aria-label={GROUP_NAME[group]}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 4,
                  alignItems: "center",
                  flexBasis: "100%",
                }}
              >
                <span style={{ color: "#6b6555", minWidth: 52 }}>
                  {GROUP_NAME[group]}
                </span>
                {stages.map((stage, k) => {
                  const on = stage.id === current;
                  const open = available(stage.id);
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      aria-current={on ? "step" : undefined}
                      disabled={!open || preparing !== null}
                      title={open ? undefined : "이 세트에 없는 단계"}
                      onClick={() => onPick(stage.id)}
                      style={{
                        fontSize: 12,
                        padding: "2px 6px",
                        border: on ? "2px solid #1f2a44" : "1px solid #bdb6a4",
                        background: on ? "#1f2a44" : "#fff",
                        color: on ? "#fff" : open ? "#222" : "#999",
                        fontWeight: on ? 700 : 400,
                        borderRadius: 4,
                      }}
                    >
                      {k + 1}. {stage.label}
                    </button>
                  );
                })}
              </span>
            ))}
        {folded ? null : (
          <span style={{ flexBasis: "100%", color: "#6b6555" }}>
            상태 알림(빨리 감기로는 못 엶) — 소리가 멈췄습니다: 듣기 · 실전 중
            소리를 밖에서 멈춤 · 영문 자판으로 바꿔 주세요: 받아쓰기에서 한글
            입력 · 안 들은 문장: 다시 듣기에서 [다음]으로 건너뛴 뒤
          </span>
        )}
      </div>
    </nav>
  );
}

/**
 * 시연의 «오늘 숙제» 하나 — 그 학년의 첫 변형(없으면 첫 세트) 앞 다섯 문항 · 받아쓰기 심화형 · 틀린 문항만 · 70 미만 다시.
 * 숙제 칸(final-1)을 보이려는 것이다 — 교사가 낸 숙제가 아니다.
 */
function demoHomework(
  sets: PracticeDevSetSummary[],
  grade: ListeningPracticeGrade,
) {
  const own = sets.filter((s) => s.grade === grade);
  const set = own.find((s) => s.kind !== "original") ?? own[0];
  if (!set) return null;
  return {
    homeworkId: "6e2d9c1b-0a3f-4b5e-8d7c-1f2e3a4b5c6d",
    date: kstDateOf(new Date()),
    setId: set.setId,
    itemIds: [...set.items]
      .sort((a, b) => a.number - b.number)
      .slice(0, 5)
      .map((i) => i.itemId),
    policy: {
      dictationScope: "wrongOnly" as const,
      dictationForm: "advanced" as const,
      passMark: 70,
      retryBelowPass: true,
    },
  };
}
