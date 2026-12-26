"use client";

/**
 * 오늘의 영어 — 뷰 셋의 공통 뿌리 (D-148 · 25 §1.2 · 셸 브리프 §2.1).
 *
 * 시험 목록(`GET /api/english/exams`)을 **한 번** 읽어 학교 칩 + 시험 고르기 상태를 세 뷰(학교별 내신 대비 ·
 * 문제 만들기 · 문제 보관함)가 나눠 쓴다 — 셸이 `hidden` 으로 마운트를 유지하므로 뷰를 오가도 상태가 산다.
 * 고른 시험은 localStorage(`today-english-exam`)에 남긴다. 편집 화면은 라우트가 아니라 «문제 보관함» 뷰 안
 * 상태(`editor`)다. 알림은 셸의 알림 줄(`onNotice`)로 — 토스트 없음.
 *
 * 🔴 이 화면은 서버가 낸 것을 그린다 — 오류 문구도 서버 것을 그대로 올린다(`englishClient.ts`).
 */
import dynamic from "next/dynamic";
import {
  WorkspaceMasked,
  ConfirmWorkspaceOwner,
} from "@/components/unified/WorkspaceMasked";
import { readFailure } from "../readFailure";
import { onWindowReturn } from "./onWindowReturn";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ALL_WORKSPACE_MENUS,
  normalizeWorkspaceMenus,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";

import PrivateLibrary, {
  type LibraryExtraSource,
} from "@/components/unified/PrivateLibrary";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import w from "@/components/unified/Workroom.module.css";
import {
  ENGLISH_GRADES,
  englishExamListResponseSchema,
  englishExamResponseSchema,
  englishMaterialListResponseSchema,
  englishSetListResponseSchema,
  englishSetResponseSchema,
  type EnglishExam,
  type EnglishGrade,
  type EnglishMaterial,
  type EnglishSet,
  type EnglishSetSummary,
} from "@/contracts/english.contract";

import EnglishDialog from "./EnglishDialog";
import EnglishEditor, { type EnglishEditorHandle } from "./EnglishEditor";
import EnglishExamBuilder, {
  type EnglishExamSetRequest,
  type EnglishExamSheetRequest,
} from "./EnglishExamBuilder";
import EnglishMakerView from "./EnglishMakerView";
import MakerHead from "./maker/MakerHead";
import MakerKinds, { type MakerKind } from "./maker/MakerKinds";
import MakerTabs from "./maker/MakerTabs";
import m from "./maker/maker.module.css";
import EnglishPrepView from "./EnglishPrepView";
import { useEnglishHome } from "./englishHome";
import h from "@/components/home/Home.module.css";
import type { HomeDocument } from "@/components/home/HomeParts";
import type { ReadingSetOption } from "./reading-task/source";
import {
  SOURCE_LABEL,
  examLabel,
  jsonInit,
  messageOf,
  readStoredExam,
  requestEnglish,
  statusOf,
  storeExam,
  type Load,
} from "./englishClient";
import type { EnglishNotice, EnglishPanelView, EnglishView } from "./views";
import type { EnglishBankMakerSeed } from "@/contracts/englishBank.contract";
import s from "./EnglishStudio.module.css";

export type { EnglishNotice, EnglishPanelView, EnglishView } from "./views";

/** 듣기 만들기 — 고를 때만 싣는다 */
const ListeningMaker = dynamic(() => import("./maker/ListeningMaker"), {
  ssr: false,
});
/** «지문 과제» — 열 때만 싣는다 */
const ReadingTaskPanel = dynamic(
  () => import("./reading-task/ReadingTaskPanel"),
  { ssr: false },
);

export type EnglishStudioProps = {
  view: EnglishPanelView;
  active?: boolean;
  /** 보관함 이름 — 수학 «내 시험지»와 같은 함수(`workspaceLibraryLabel`)가 정한다(원장님 2026-12-08). */
  libraryLabel?: string;
  allowedMenus?: WorkspaceMenu[];
  /** «english-bank» 는 문제 제작의 자료함 — 셸이 그린다 */
  onNavigate: (
    view: EnglishView | "english-bank" | "english-listening",
  ) => void;
  /** 셸 modal «english-exam» — 창은 여기서 그린다(셸 `<dialog>` 가 아니다) */
  newExamOpen: boolean;
  onNewExam: () => void;
  onNewExamClose: () => void;
  /** 딥링크 `/?set=<uuid>#english` — 셸 `sync()` 가 넘긴다. 열고 나면 `onSetOpened` 로 URL 의 set 을 지운다 */
  openSetRequest?: { id: string; version: number };
  onSetOpened: () => void;
  bankSeed?: EnglishBankMakerSeed;
  onBankSeedHandled?: (requestId: string) => void;
  /** 만든 듣기 자료를 영어듣기에서 연다(검수 · 발행 · 과제) */
  onOpenListening?: (setId: string) => void;
  /** 영어듣기에서 고치러 온 자료 — 문장으로 나뉜 대본은 문제 제작이 고친다 */
  editListeningRequest?: { id: string; version: number };
  onEditListeningOpened?: (version: number) => void;
  onNotice: EnglishNotice;
  /**
   * 영어 «내 시험지»(2026-12-09 원장님 «내 시험지 화면을 수학/영어 통일») — 수학 내 시험지와 같은 부품(`PrivateLibrary`)
   * 하나에 계정 자료(영어 «문제 추출»의 작업 · ④ 시험지)와 AI 제작 세트를 같이 세운다. 셸이 계정 자료 쪽(열기 · 지우기 ·
   * 저장소)을 붙여 그리고, 이 화면은 AI 제작 세트 줄(`sets`)을 넘긴다. 없으면(시험 틀 · 계정 저장소 없음) 세트만 선다.
   */
  renderLibrary?: (
    sets: LibraryExtraSource,
    headerActions?: ReactNode,
  ) => ReactNode;
  /**
   * «내 시험지» 머리에 «지문 과제»로 들어가는 길을 둘까 — 서버 스위치 `ENGLISH_READING_TASK`(`readingTaskEnabled`)가
   * 정한다. 기본은 꺼짐이고, 꺼져 있으면 단추도 요청도 없다.
   */
  readingTask?: boolean;
  /** 듣기평가 연습이 열린 서버인가 — «오늘 작업»에 듣기 과제를 싣는다. 기본은 꺼짐(요청도 없다). */
  listeningPractice?: boolean;
  /** «오늘 작업»의 이어하기 — 자료 종류마다 여는 문과 메뉴 조건은 셸이 안다 */
  canOpenDocument?: (item: HomeDocument) => boolean;
  onOpenDocument?: (item: HomeDocument) => void;
  /**
   * «시험지 만들기»의 계정 저장(원장님 2026-12-09 «저장되게 만든다») — 셸의 계정 저장소. 없으면 그 화면에만 둔다.
   * `openSheetRequest` 는 영어 «내 시험지»의 «시험지»(시험지 만들기에서 만든 것) 줄을 눌렀을 때, `forgottenSheet` 는 지웠을 때.
   */
  storageScope?: string;
  openSheetRequest?: EnglishExamSheetRequest;
  forgottenSheet?: { id: string; version: number };
  /** 영어 «내 시험지»의 [새 시험지] — 바뀔 때마다 시험지 만들기가 빈 새 시험지로 선다 */
  newSheetRequest?: number;
  onSheetOpened?: (version: number) => void;
};

type EditorSeed = {
  id: string;
  examId: string;
  set?: EnglishSet;
  /** 이 세트로 «과제 내기»를 열었다 — 편집 화면은 숨길 뿐이라 돌아오면 보던 그대로다 */
  assign?: ReadingSetOption;
};

/** Mount on first visit, then keep drafts and in-flight saves across menu changes. */
function PersistentView({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const [visited, setVisited] = useState(active);
  if (active && !visited) setVisited(true);
  return <div hidden={!active}>{active || visited ? children : null}</div>;
}

const HEADERS: Record<
  EnglishPanelView,
  { title: string; description: string }
> = {
  english: {
    title: "오늘 작업",
    description: "과제와 시험 준비를 이어갑니다.",
  },
  "english-maker": {
    title: "문제 제작",
    description:
      "새 원문부터 문항과 해설까지 만들고, 결과를 확인해 저장하세요.",
  },
  "english-library": {
    title: "내 시험지",
    description: "이 시험의 문제 세트를 찾고, 열어 검토합니다.",
  },
  "english-questions": {
    title: "시험지 만들기",
    description: "문제은행에서 문항을 찾아 수업에 맞게 구성하세요.",
  },
};

// 계정·지점이 바뀌면 셸도 작업실을 새로 세운다. 단독으로 열 때도 계정을 경계로 둔다.
export default function EnglishStudio(props: EnglishStudioProps) {
  return <EnglishStudioBody key={props.storageScope} {...props} />;
}

function EnglishStudioBody(props: EnglishStudioProps) {
  const [locked, setLocked] = useState(false);
  const hide = useCallback(() => setLocked(true), []);
  const confirmOwner = useContext(ConfirmWorkspaceOwner);
  const { onNotice } = props;
  // 거절된 조회만 같은 호출 자리에서 이어 간다. 두 목록이 막히면 둘 다 확인한 뒤 연다.
  const waiting = useRef(new Map<symbol, () => void>());
  const retry = useCallback(async () => {
    // 다른 탭에서 계정을 바꾼 직후, 셸의 권한 확인보다 목록이 먼저 오더라도 지난 초안을 열지 않는다.
    if (!(await confirmOwner())) return;
    // 가려진 사이 경로가 바뀌어 기다리던 조회가 모두 취소돼도 계정을 확인한 뒤 연다.
    if (!waiting.current.size) setLocked(false);
    for (const resume of waiting.current.values()) resume();
  }, [confirmOwner]);
  useEffect(() => {
    if (locked) return onWindowReturn(retry);
  }, [locked, retry]);
  const get = useCallback(
    async (path: string, { signal }: { signal?: AbortSignal } = {}) => {
      try {
        return await requestEnglish(path, { signal });
      } catch (error) {
        if (signal?.aborted || statusOf(error) !== 401) throw error;
        const token = Symbol(path);
        setLocked(true);
        try {
          while (!signal?.aborted) {
            await new Promise<void>((resolve) => {
              const resume = () => {
                signal?.removeEventListener("abort", resume);
                resolve();
              };
              waiting.current.set(token, resume);
              signal?.addEventListener("abort", resume, { once: true });
            });
            if (signal?.aborted) break;
            try {
              const result = await requestEnglish(path, { signal });
              if (signal?.aborted) break;
              return result;
            } catch (again) {
              // 계정은 이미 확인했다. 그 시험이 지워졌거나 막힌 것은 몇 번을 물어도 같으니 목록의 오류로 넘기고 연다.
              if (readFailure(again) === "refused") throw again;
              // 다음 복귀 또는 직접 확인까지 가려 둔다. 실패한 GET만 다시 확인한다.
            }
          }
          throw error;
        } finally {
          waiting.current.delete(token);
          if (!signal?.aborted && !waiting.current.size) setLocked(false);
        }
      }
    },
    [],
  );
  useEffect(() => {
    if (locked) onNotice("");
  }, [locked, onNotice]);
  return (
    <>
      <WorkspaceMasked value={locked}>
        <div
          hidden={locked}
          inert={locked}
          style={{ display: locked ? "none" : "contents" }}
        >
          <EnglishStudioContent
            {...props}
            read={get}
            onLoginRequired={hide}
            onNotice={locked ? ignoreNotice : onNotice}
          />
        </div>
      </WorkspaceMasked>
      {locked && (
        <div className={s.studio}>
          <div role="alert" className={s.loadError}>
            <Icon name="warning" size={18} />
            <span>로그인 확인이 필요합니다.</span>
            <button type="button" className={w.outlineButton} onClick={retry}>
              다시 시도
            </button>
          </div>
        </div>
      )}
    </>
  );
}
const ignoreNotice: EnglishNotice = () => undefined;

function EnglishStudioContent({
  read,
  onLoginRequired,
  view,
  active = true,
  libraryLabel = "내 시험지",
  allowedMenus = ALL_WORKSPACE_MENUS,
  onNavigate,
  onOpenListening,
  editListeningRequest,
  onEditListeningOpened,
  newExamOpen,
  onNewExam,
  onNewExamClose,
  openSetRequest,
  onSetOpened,
  bankSeed,
  onBankSeedHandled,
  onNotice,
  renderLibrary,
  readingTask = false,
  listeningPractice = false,
  canOpenDocument,
  onOpenDocument,
  storageScope,
  openSheetRequest,
  forgottenSheet,
  newSheetRequest,
  onSheetOpened,
}: EnglishStudioProps & {
  read: (path: string, options?: { signal?: AbortSignal }) => Promise<unknown>;
  onLoginRequired: () => void;
}) {
  const menus = normalizeWorkspaceMenus(allowedMenus);
  const canListening = menus.includes("english-listening");
  const [makerKind, setMakerKind] = useState<MakerKind>("passage");
  const kind = canListening ? makerKind : "passage";
  const [seenEdit, setSeenEdit] = useState<number>();
  if (editListeningRequest && editListeningRequest.version !== seenEdit) {
    setSeenEdit(editListeningRequest.version);
    setMakerKind("listening");
  }
  const canSchool = menus.includes("english-school");
  const canMake = menus.includes("english-maker");
  const canLibrary = menus.includes("english-library");
  const [exams, setExams] = useState<Load<EnglishExam[]>>({
    status: "loading",
  });
  const [requestedExamId, setRequestedExamId] = useState<string | null>(
    readStoredExam,
  );
  const [materials, setMaterials] = useState<
    Record<string, Load<EnglishMaterial[]> | undefined>
  >({});
  const [sets, setSets] = useState<
    Record<string, Load<EnglishSetSummary[]> | undefined>
  >({});
  const [taskOpen, setTaskOpen] = useState(false);
  const [editor, setEditor] = useState<EditorSeed | null>(null);
  const editorRef = useRef<EnglishEditorHandle>(null);
  const editorId = useRef<string | null>(null);
  useEffect(() => {
    editorId.current = editor?.id ?? null;
  }, [editor?.id]);
  const [bankVersion, setBankVersion] = useState(0);
  const [readyBankSeed, setReadyBankSeed] = useState<EnglishBankMakerSeed>();
  const examsVersion = useRef(0);
  // null은 읽기 완료. 조회 중에는 아직 목록이 확인하지 못한 등록분을 다음 조회로 넘긴다.
  const pendingExams = useRef<EnglishExam[] | null>(null);
  // 저장 직후 갱신은 이전 GET을 대체한다. 취소를 무시한 응답도 쓰지 않는다.
  const inflight = useRef(new Map<string, AbortController>());
  // 셸이 주는 콜백은 렌더마다 바뀔 수 있다 — 딥링크 효과가 그것 때문에 다시 돌지 않게 최신 것을 ref 로 본다.
  const callbacks = useRef({
    onNotice,
    onSetOpened,
    onNavigate,
    onBankSeedHandled,
    view,
  });
  useEffect(() => {
    callbacks.current = {
      onNotice,
      onSetOpened,
      onNavigate,
      onBankSeedHandled,
      view,
    };
  });

  const loadExams = useCallback(
    async (created: EnglishExam[] = []) => {
      pendingExams.current = created;
      const version = ++examsVersion.current;
      try {
        const body = englishExamListResponseSchema.parse(
          await read("/api/english/exams"),
        );
        if (version !== examsVersion.current) return;
        const added = created.filter(
          (exam) => !body.data.some((item) => item.id === exam.id),
        );
        setExams({ status: "ready", data: [...added, ...body.data] });
      } catch (error) {
        // 이미 보이는 목록(등록 직후 등)은 지우지 않는다 — 오류는 목록이 없을 때만 보인다
        if (version === examsVersion.current)
          setExams((previous) =>
            previous.status === "ready"
              ? previous
              : { status: "error", message: messageOf(error) },
          );
      } finally {
        if (version === examsVersion.current) pendingExams.current = null;
      }
    },
    [read],
  );
  // 자료함에서 바로 들어오면 아래 대상 확인이 같은 목록을 최신 값으로 읽는다.
  const needExamList = exams.status === "loading" && !(bankSeed && canMake);
  useEffect(() => {
    if (needExamList) void loadExams();
  }, [needExamList, loadExams]);

  // Validate the bank's target against a fresh exam list. The maker changes the
  // exam only after accepting the seed, so cancelling preserves its old draft.
  useEffect(() => {
    if (!bankSeed || !canMake) return;
    const controller = new AbortController();
    const version = ++examsVersion.current;
    pendingExams.current = [];
    void read("/api/english/exams", { signal: controller.signal })
      .then((value) => {
        const body = englishExamListResponseSchema.parse(value);
        if (controller.signal.aborted || version !== examsVersion.current)
          return;
        setExams({ status: "ready", data: body.data });
        if (
          bankSeed.examId &&
          !body.data.some((item) => item.id === bankSeed.examId)
        )
          throw new Error(
            "대상 시험을 찾을 수 없습니다. 자료함에서 지문을 다시 선택해 주세요.",
          );
        setReadyBankSeed(bankSeed);
        setMakerKind("passage");
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (version !== examsVersion.current) return;
        setExams((previous) =>
          previous.status === "ready"
            ? previous
            : {
                status: "error",
                message: messageOf(error),
              },
        );
        callbacks.current.onNotice(messageOf(error), "alert");
        callbacks.current.onBankSeedHandled?.(bankSeed.requestId);
      })
      .finally(() => {
        if (version === examsVersion.current) pendingExams.current = null;
      });
    return () => controller.abort();
  }, [bankSeed, canMake, read]);

  const examList = exams.status === "ready" ? exams.data : [];
  const exam =
    (requestedExamId && examList.find((item) => item.id === requestedExamId)) ||
    examList[0] ||
    null;
  const examId = exam?.id ?? null;
  /** 열어 둔 세트의 시험 */
  const editorExam =
    editor && examList.find((item) => item.id === editor.examId);

  const selectExam = useCallback((id: string | null) => {
    setRequestedExamId(id);
    storeExam(id);
  }, []);
  /** 세트에서 연 «과제 내기»를 닫는다 — 보던 세트가 선다 */
  const closeAssign = useCallback(
    () => setEditor((now) => now && { ...now, assign: undefined }),
    [],
  );
  const requestEditor = useCallback(
    (next: EditorSeed) => {
      const open = () => {
        selectExam(next.examId);
        setEditor(next);
        callbacks.current.onNavigate("english-library");
      };
      // Reopening the same set only reveals its preserved draft.
      if (editorId.current === next.id) {
        closeAssign();
        callbacks.current.onNavigate("english-library");
      } else if (editorRef.current) {
        editorRef.current.requestLeave(open);
      } else {
        open();
      }
    },
    [selectExam, closeAssign],
  );
  const acceptBankSeed = useCallback(
    (id?: string) => {
      if (id) selectExam(id);
      // An older save may have opened its editor while this seed waited for it.
      callbacks.current.onNavigate("english-maker");
    },
    [selectExam],
  );

  useEffect(() => {
    const running = inflight.current;
    return () => {
      for (const controller of running.values()) controller.abort();
      running.clear();
    };
  }, []);
  const loadMaterials = useCallback(
    async (id: string) => {
      const key = `materials:${id}`;
      inflight.current.get(key)?.abort();
      const controller = new AbortController();
      inflight.current.set(key, controller);
      try {
        const body = englishMaterialListResponseSchema.parse(
          await read(`/api/english/exams/${id}/materials`, {
            signal: controller.signal,
          }),
        );
        if (controller.signal.aborted) return;
        setMaterials((current) => ({
          ...current,
          [id]: { status: "ready", data: body.data },
        }));
      } catch (error) {
        if (controller.signal.aborted) return;
        setMaterials((current) => ({
          ...current,
          [id]: { status: "error", message: messageOf(error) },
        }));
      } finally {
        if (inflight.current.get(key) === controller)
          inflight.current.delete(key);
      }
    },
    [read],
  );
  const loadSets = useCallback(
    async (id: string) => {
      const key = `sets:${id}`;
      inflight.current.get(key)?.abort();
      const controller = new AbortController();
      inflight.current.set(key, controller);
      try {
        const body = englishSetListResponseSchema.parse(
          await read(`/api/english/exams/${id}/sets`, {
            signal: controller.signal,
          }),
        );
        if (controller.signal.aborted) return;
        setSets((current) => ({
          ...current,
          [id]: { status: "ready", data: body.data },
        }));
      } catch (error) {
        if (controller.signal.aborted) return;
        setSets((current) => ({
          ...current,
          [id]: { status: "error", message: messageOf(error) },
        }));
      } finally {
        if (inflight.current.get(key) === controller)
          inflight.current.delete(key);
      }
    },
    [read],
  );
  // 고른 시험의 자료·세트는 처음 필요할 때 한 번 읽는다(항목이 없으면 «읽는 중»으로 본다).
  const materialsLoad = examId ? materials[examId] : undefined;
  const setsLoad = examId ? sets[examId] : undefined;
  const schoolVisible = active && view === "english" && canSchool;
  const needsMaterials =
    schoolVisible ||
    (active && view === "english-maker" && kind === "passage" && canMake);
  useEffect(() => {
    if (!examId) return;
    if (
      needsMaterials &&
      !materialsLoad &&
      !inflight.current.has(`materials:${examId}`)
    )
      void loadMaterials(examId);
    if (schoolVisible && !setsLoad && !inflight.current.has(`sets:${examId}`))
      void loadSets(examId);
  }, [
    examId,
    materialsLoad,
    setsLoad,
    loadMaterials,
    loadSets,
    needsMaterials,
    schoolVisible,
  ]);

  const refreshMaterials = useCallback(
    (id: string) => {
      setMaterials((current) => ({ ...current, [id]: { status: "loading" } }));
      void loadMaterials(id);
    },
    [loadMaterials],
  );
  const refreshSets = useCallback(
    (id: string) => {
      setBankVersion((version) => version + 1);
      setSets((current) => ({ ...current, [id]: { status: "loading" } }));
      void loadSets(id);
    },
    [loadSets],
  );

  // «내 시험지»는 시험 하나가 아니라 모든 시험의 세트를 한 목록에 싣는다 — 보일 때 아직 안 읽은 시험만 읽는다.
  const libraryVisible = active && view === "english-library" && canLibrary;
  useEffect(() => {
    if (!libraryVisible || exams.status !== "ready") return;
    for (const item of exams.data)
      if (!sets[item.id] && !inflight.current.has(`sets:${item.id}`))
        void loadSets(item.id);
  }, [libraryVisible, exams, sets, loadSets]);

  // 딥링크 — 세트를 읽어 그 시험으로 맞추고 편집 화면을 연다. 없으면 알림 줄. 어느 쪽이든 URL 의 set 을 지운다.
  const linkedId = openSetRequest?.id;
  const linkedVersion = openSetRequest?.version;
  useEffect(() => {
    if (!linkedId || !linkedVersion || !canLibrary) return;
    const controller = new AbortController();
    (async () => {
      try {
        const body = englishSetResponseSchema.parse(
          await requestEnglish(`/api/english/sets/${linkedId}`, {
            signal: controller.signal,
          }),
        );
        if (controller.signal.aborted) return;
        requestEditor({
          id: body.data.id,
          examId: body.data.examId,
          set: body.data,
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        if (statusOf(error) === 401) return onLoginRequired();
        callbacks.current.onNotice(
          statusOf(error) === 404
            ? "문제 세트를 찾을 수 없습니다."
            : messageOf(error),
          "alert",
        );
      } finally {
        if (!controller.signal.aborted) callbacks.current.onSetOpened();
      }
    })();
    return () => {
      controller.abort();
    };
  }, [linkedId, linkedVersion, requestEditor, canLibrary, onLoginRequired]);

  const openSet = useCallback(
    (id: string) => {
      if (!canLibrary || !examId) return;
      requestEditor({ id, examId });
    },
    [requestEditor, canLibrary, examId],
  );

  const addMaterial = useCallback(
    (material: EnglishMaterial) => {
      if (inflight.current.has(`materials:${material.examId}`))
        refreshMaterials(material.examId);
      setMaterials((current) => {
        const list = current[material.examId];
        return {
          ...current,
          [material.examId]: {
            status: "ready",
            data: [material, ...(list?.status === "ready" ? list.data : [])],
          },
        };
      });
    },
    [refreshMaterials],
  );

  const patchExam = useCallback((next: EnglishExam) => {
    setExams((current) =>
      current.status === "ready"
        ? {
            status: "ready",
            data: current.data.map((item) =>
              item.id === next.id ? next : item,
            ),
          }
        : current,
    );
  }, []);

  const header =
    view === "english-library"
      ? { ...HEADERS[view], title: libraryLabel }
      : HEADERS[view];

  /**
   * «내 시험지»의 AI 제작 세트 줄 — 따로 카드 · 학교 칩 · 시험 고르기로 두지 않고 같은 목록의 한 종류로 싣는다.
   * 학교 · 시험으로 좁히는 일은 거르기 줄의 «시험» 칸이 한다. 누르면 지금처럼 세트 편집 화면을 연다. [시험지 만들기]는 그 세트를
   * 미리 고른 새 시험지다(원장님 2026-12-26 — «시험지 만들기»의 «저장된 문제 세트» 탭이 하던 일).
   */
  const [setRequest, setSetRequest] = useState<EnglishExamSetRequest>();
  const setSource = useMemo<LibraryExtraSource>(() => {
    const examRows = exams.status === "ready" ? exams.data : [];
    const rows = examRows.flatMap((item) => {
      const load = sets[item.id];
      if (load?.status !== "ready") return [];
      return load.data.map((set) => ({
        key: set.id,
        title: set.title,
        problemCount: set.questionCount,
        createdAt: set.createdAt,
        updatedAt: set.updatedAt,
        status: set.status,
        context: `${item.school} · ${examLabel(item)} · ${SOURCE_LABEL[set.source]}`,
        group: item.id,
        onOpen: () => requestEditor({ id: set.id, examId: item.id }),
        action: {
          label: "시험지 만들기",
          onClick: () => {
            setSetRequest({
              scopeId: set.id,
              group: item.grade,
              count: set.questionCount,
              version: Date.now(),
            });
            callbacks.current.onNavigate("english-questions");
          },
        },
      }));
    });
    const failed = examRows
      .map((item) => sets[item.id])
      .find((load) => load?.status === "error");
    return {
      kind: { id: "englishSet", label: "AI 제작 세트" },
      rows,
      loading:
        exams.status === "loading" ||
        examRows.some(
          (item) => !sets[item.id] || sets[item.id]?.status === "loading",
        ),
      error:
        exams.status === "error"
          ? exams.message
          : failed?.status === "error"
            ? failed.message
            : undefined,
      onRefresh: () => {
        if (exams.status === "error") {
          setExams({ status: "loading" });
          return;
        }
        for (const item of examRows) refreshSets(item.id);
      },
      groupName: "시험",
      groups: examRows.map((item) => ({
        id: item.id,
        section: item.school,
        label: examLabel(item),
      })),
    };
  }, [exams, sets, requestEditor, refreshSets]);
  // «지문 과제»는 시험 목록을 읽은 뒤에만 — 읽는 중의 화면은 갈래가 달라, 열어 둔 과제가 도중에 걷힌다.
  const canTask = readingTask && canLibrary && exams.status === "ready";
  const showTask = canTask && taskOpen && view === "english-library" && !editor;
  const assign = canTask ? editor?.assign : undefined;
  const showAssign = !!assign && view === "english-library";
  const home = useEnglishHome({
    active: schoolVisible,
    read,
    exams: examList,
    onSelectExam: selectExam,
    onOpenReading:
      readingTask && canLibrary
        ? () => {
            setTaskOpen(true);
            onNavigate("english-library");
          }
        : undefined,
    onOpenListening:
      listeningPractice && canListening
        ? () => onNavigate("english-listening")
        : undefined,
    onOpenLibrary: canLibrary ? () => onNavigate("english-library") : undefined,
    libraryLabel,
    // 영어 자료의 목록은 «내 시험지» 메뉴가 있어야 읽힌다(관문 `accountRouteAccess.ts`)
    documents: !!storageScope && canLibrary,
    canOpenDocument,
    onOpenDocument,
  });
  const libraryActions = canTask ? (
    <button type="button" onClick={() => setTaskOpen(true)}>
      지문 과제
    </button>
  ) : undefined;
  // 셸이 계정 자료 쪽을 붙여 그린다. 없으면(시험 틀 · 계정 저장소 없음) 같은 부품에 세트 줄만.
  const library = renderLibrary ? (
    renderLibrary(setSource, libraryActions)
  ) : (
    <PrivateLibrary
      product="english"
      headerActions={libraryActions}
      canExport={false}
      canStudio={false}
      onOpenDraft={() => undefined}
      onOpenExtraction={() => undefined}
      onNew={() => onNavigate("english-questions")}
      extras={[setSource]}
    />
  );

  // «새 시험 등록» 창은 목록이 «읽는 중»·«오류»여도 그린다(등록은 목록 없이도 된다 — 검토 #5).
  const newExamDialog = canSchool && newExamOpen && (
    <NewExamDialog
      onClose={onNewExamClose}
      onCreated={(created) => {
        const hadList = exams.status === "ready";
        setExams((current) =>
          current.status === "ready"
            ? { status: "ready", data: [created, ...current.data] }
            : { status: "ready", data: [created] },
        );
        // 첫 등록 직후에는 목록이 이미 보인다. 뒤이어 등록해도 앞서 보낸 목록을 교체한다.
        if (!hadList || pendingExams.current)
          void loadExams([created, ...(pendingExams.current ?? [])]);
        selectExam(created.id);
        onNewExamClose();
        onNotice("시험을 등록했습니다.");
      }}
    />
  );

  // 시험 목록이 와도 같은 자리에 둔다. 계정 목록을 다시 읽거나 입력한 검색어를 잃지 않는다.
  // 주소로 들어온 세트와 시험 목록은 따로 도착한다. 시험을 확인할 때까지 목록의 새로고침을 살려 둔다.
  const libraryPanel = canLibrary && (
    <PersistentView active={view === "english-library" && !editorExam}>
      {library}
    </PersistentView>
  );
  const makerNav = (
    <>
      <MakerTabs screen="english-maker" menus={menus} onOpen={onNavigate} />
      {canListening ? <MakerKinds kind={kind} onChange={setMakerKind} /> : null}
    </>
  );

  if (view !== "english-library" && exams.status === "loading")
    return (
      <div className={s.studio}>
        {view === "english-maker" && (
          <div className={m.maker}>
            <MakerHead nav={makerNav} />
          </div>
        )}
        <WorkProgress
          className={w.loading}
          label="시험 목록을 불러오는 중입니다…"
        />
        {newExamDialog}
      </div>
    );
  if (view !== "english-library" && exams.status === "error")
    return (
      <div className={s.studio}>
        {view === "english-maker" ? (
          <div className={m.maker}>
            <MakerHead nav={makerNav} />
          </div>
        ) : (
          <WorkspacePageHeader
            title={header.title}
            description={header.description}
          />
        )}
        <div role="alert" className={s.loadError}>
          <Icon name="warning" size={18} />
          <span>{exams.message}</span>
          <button
            type="button"
            className={w.outlineButton}
            onClick={() => {
              setExams({ status: "loading" });
            }}
          >
            다시 시도
          </button>
        </div>
        {newExamDialog}
      </div>
    );

  return (
    <div className={s.studio}>
      {canLibrary && (
        <PersistentView active={view === "english-questions"}>
          <EnglishExamBuilder
            exams={examList}
            refreshKey={bankVersion}
            onMake={canMake ? () => onNavigate("english-maker") : undefined}
            onOpenSet={(item) => {
              requestEditor({ id: item.setId, examId: item.examId });
            }}
            storageScope={storageScope}
            libraryLabel={libraryLabel}
            openRequest={openSheetRequest}
            forgottenId={forgottenSheet}
            newRequest={newSheetRequest}
            setRequest={setRequest}
            onNotice={onNotice}
            onOpened={(version) => {
              onSheetOpened?.(version);
              onNotice("저장한 시험지를 불러왔습니다.");
            }}
            onOpenFailed={(message) => onNotice(message, "alert")}
            onOpenLibrary={() => onNavigate("english-library")}
          />
        </PersistentView>
      )}
      {/* 시험이 없어도 만들 수 있다 — 첫 시험을 등록해도 쓰던 초안이 남게 시험 갈래 밖에 둔다 */}
      {canMake && (
        <PersistentView active={view === "english-maker" && kind === "passage"}>
          <EnglishMakerView
            nav={makerNav}
            exam={exam}
            exams={examList}
            onSelectExam={selectExam}
            onNewExam={canSchool ? onNewExam : undefined}
            canBank={menus.includes("english-bank")}
            canPhoto={canSchool}
            bankSeed={
              readyBankSeed?.requestId === bankSeed?.requestId
                ? readyBankSeed
                : undefined
            }
            onBankSeedAccepted={acceptBankSeed}
            onBankSeedHandled={onBankSeedHandled}
            materials={
              materialsLoad?.status === "ready" ? materialsLoad.data : []
            }
            onMaterialAdded={addMaterial}
            onSaved={(id) => {
              if (exam) refreshSets(exam.id);
              if (canLibrary && callbacks.current.view === "english-maker")
                openSet(id);
              else onNotice("문제 세트를 저장했습니다.");
            }}
            onNotice={(message, tone) => onNotice(message, tone)}
          />
        </PersistentView>
      )}
      {/* 지문과 듣기는 따로 살아 있다 — 오가도 쓰던 것이 남는다 */}
      {canMake && canListening && (
        <PersistentView
          active={view === "english-maker" && kind === "listening"}
        >
          <ListeningMaker
            active={view === "english-maker" && kind === "listening"}
            nav={makerNav}
            defaultGrade={exam?.grade}
            openRequest={editListeningRequest}
            onOpened={onEditListeningOpened}
            onOpenListening={onOpenListening}
          />
        </PersistentView>
      )}
      {/* 시험이 있든 없든 같은 자리에 — 숨길 뿐 걷지 않아 쓰던 과제가 남는다 */}
      {canTask && (
        <PersistentView active={showTask}>
          <ReadingTaskPanel
            active={showTask}
            backLabel={libraryLabel}
            onBack={() => setTaskOpen(false)}
          />
        </PersistentView>
      )}
      {/* 세트에서 연 것은 따로 산다 — 보관함에서 쓰던 과제를 덮지 않는다 */}
      {assign && (
        <div hidden={!showAssign}>
          <ReadingTaskPanel
            key={assign.id}
            active={showAssign}
            set={assign}
            backLabel="보던 세트"
            onBack={closeAssign}
          />
        </div>
      )}
      <div
        hidden={
          view === "english-questions" ||
          view === "english-maker" ||
          showTask ||
          showAssign
        }
      >
        {!exam && view === "english-library" ? null : !exam ? (
          <>
            <WorkspacePageHeader
              title={header.title}
              description={home.description}
            >
              {canSchool && (
                <button
                  type="button"
                  className={w.primaryButton}
                  onClick={onNewExam}
                >
                  <Icon name="plus" size={18} />새 시험 등록
                </button>
              )}
            </WorkspacePageHeader>
            <div className={h.columns}>
              <div className={h.column}>
                {home.lead}
                <section className={`${s.card} ${s.empty}`}>
                  <h2>
                    {canSchool
                      ? "첫 시험을 등록해 주세요"
                      : "등록된 시험이 없습니다"}
                  </h2>
                  <p>
                    {canSchool
                      ? "학교 · 학년 · 시험 이름을 적으면 자료와 문제 세트를 모을 자리가 생깁니다."
                      : "학교별 내신 대비 권한이 있는 계정에서 시험을 등록해 주세요."}
                  </p>
                  {canSchool && (
                    <button
                      type="button"
                      className={w.primaryButton}
                      onClick={onNewExam}
                    >
                      새 시험 등록
                      <Icon name="arrow" size={18} />
                    </button>
                  )}
                </section>
              </div>
              <aside className={`${h.column} ${h.side}`}>{home.side}</aside>
            </div>
          </>
        ) : (
          <>
            {canLibrary && editor && editorExam && (
              <div hidden={view !== "english-library"}>
                <EnglishEditor
                  ref={editorRef}
                  key={editor.id}
                  setId={editor.id}
                  initialSet={editor.set}
                  exam={editorExam}
                  onBack={() => setEditor(null)}
                  onNotice={(message) => onNotice(message)}
                  onAssign={
                    canTask
                      ? (set) =>
                          setEditor({
                            ...editor,
                            assign: {
                              id: set.id,
                              title: set.title,
                              examId: set.examId,
                              exam: `${editorExam.school} · ${examLabel(editorExam)}`,
                              status: set.status,
                              questions: set.questions.length,
                            },
                          })
                      : undefined
                  }
                  onSaved={(saved) => {
                    setBankVersion((version) => version + 1);
                    setEditor((current) =>
                      current?.id === saved.id
                        ? { ...current, set: saved }
                        : current,
                    );
                    if (inflight.current.has(`sets:${saved.examId}`))
                      refreshSets(saved.examId);
                    setSets((current) => {
                      const list = current[saved.examId];
                      if (!list || list.status !== "ready") return current;
                      const {
                        passage: _passage,
                        questions: _questions,
                        ...summary
                      } = saved;
                      void _passage;
                      void _questions;
                      return {
                        ...current,
                        [saved.examId]: {
                          status: "ready",
                          data: list.data.map((item) =>
                            item.id === saved.id ? summary : item,
                          ),
                        },
                      };
                    });
                    onNotice("저장했습니다.");
                  }}
                  onDeleted={(id) => {
                    setBankVersion((version) => version + 1);
                    if (inflight.current.has(`sets:${editor.examId}`))
                      refreshSets(editor.examId);
                    setSets((current) => {
                      const list = current[editor.examId];
                      if (!list || list.status !== "ready") return current;
                      return {
                        ...current,
                        [editor.examId]: {
                          status: "ready",
                          data: list.data.filter((item) => item.id !== id),
                        },
                      };
                    });
                    setEditor(null);
                    onNotice("문제 세트를 삭제했습니다.");
                  }}
                />
              </div>
            )}
            {canSchool && (
              <PersistentView active={view === "english"}>
                <EnglishPrepView
                  description={home.description}
                  lead={home.lead}
                  side={home.side}
                  exam={exam}
                  exams={examList}
                  onSelectExam={selectExam}
                  onNewExam={onNewExam}
                  materials={materialsLoad ?? { status: "loading" }}
                  onRetryMaterials={() => refreshMaterials(exam.id)}
                  sets={setsLoad ?? { status: "loading" }}
                  onRetrySets={() => refreshSets(exam.id)}
                  onMaterialAdded={(material) => {
                    addMaterial(material);
                    onNotice("자료를 더했습니다.");
                  }}
                  onMaterialRemoved={(id) => {
                    if (inflight.current.has(`materials:${exam.id}`))
                      refreshMaterials(exam.id);
                    setMaterials((current) => {
                      const list = current[exam.id];
                      if (!list || list.status !== "ready") return current;
                      return {
                        ...current,
                        [exam.id]: {
                          status: "ready",
                          data: list.data.filter((item) => item.id !== id),
                        },
                      };
                    });
                    onNotice("자료를 삭제했습니다.");
                  }}
                  onExamChange={(next) => {
                    patchExam(next);
                    onNotice("출제 설정을 저장했습니다.");
                  }}
                  onExamDeleted={(id) => {
                    setBankVersion((version) => version + 1);
                    const remaining = examList.filter((item) => item.id !== id);
                    setExams({ status: "ready", data: remaining });
                    selectExam(remaining[0]?.id ?? null);
                    onNotice("시험을 삭제했습니다.");
                  }}
                  onOpenSet={openSet}
                  onNavigate={onNavigate}
                  canMake={canMake}
                  canLibrary={canLibrary}
                />
              </PersistentView>
            )}
          </>
        )}
        {libraryPanel}
      </div>
      {newExamDialog}
    </div>
  );
}

/** 계약이 내보내지 않는 상한 — `english.contract.ts` 의 `schoolSchema.max(80)` · `examTitleSchema.max(100)` 와 같은 값 */
const SCHOOL_MAX = 80;
const EXAM_TITLE_MAX = 100;

/** «새 시험 등록» 창 — 학교 이름(필수 · 80) · 학년 · 시험 날짜(선택) · 시험 이름(기본 «2학기 중간고사») */
function NewExamDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (exam: EnglishExam) => void;
}) {
  const [school, setSchool] = useState("");
  const [grade, setGrade] = useState<EnglishGrade>("중3");
  const [examDate, setExamDate] = useState("");
  const [title, setTitle] = useState("2학기 중간고사");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!school.trim()) return setError("학교 이름을 입력해 주세요.");
    if (!title.trim()) return setError("시험 이름을 입력해 주세요.");
    setBusy(true);
    setError(null);
    try {
      const body = englishExamResponseSchema.parse(
        await requestEnglish(
          "/api/english/exams",
          jsonInit("POST", {
            school: school.trim(),
            grade,
            title: title.trim(),
            examDate: examDate || null,
          }),
        ),
      );
      onCreated(body.data);
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setBusy(false);
    }
  };
  return (
    <EnglishDialog
      title="새 시험 등록"
      kicker="오늘 영어"
      busy={busy}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className={s.field}>
          학교 이름
          <input
            value={school}
            maxLength={SCHOOL_MAX}
            onChange={(event) => setSchool(event.target.value)}
            placeholder="침산중학교"
          />
        </label>
        <label className={s.field}>
          학년
          <select
            value={grade}
            onChange={(event) => setGrade(event.target.value as EnglishGrade)}
          >
            {ENGLISH_GRADES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          시험 날짜 <small>없어도 됩니다</small>
          <input
            type="date"
            aria-label="시험 날짜"
            value={examDate}
            onChange={(event) => setExamDate(event.target.value)}
          />
        </label>
        <label className={s.field}>
          시험 이름
          <input
            value={title}
            maxLength={EXAM_TITLE_MAX}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        {error && (
          <p className={s.formError} role="alert">
            {error}
          </p>
        )}
        <div className={s.formActions}>
          <button
            type="button"
            className={w.outlineButton}
            disabled={busy}
            onClick={onClose}
          >
            취소
          </button>
          <button type="submit" className={w.primaryButton} disabled={busy}>
            등록
          </button>
        </div>
      </form>
    </EnglishDialog>
  );
}
