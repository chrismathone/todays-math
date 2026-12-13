"use client";

/**
 * AI 시험 총평 띠 — mathlab `CommentarySection.tsx` + `AnalysisDetail.tsx` 의 총평 자리(켜진 길만).
 *
 * 띠(머리 · 단추 · 토글 · 접기 · 진행 로그)는 오늘의수학 틀 — 시안 `/dev/exam-analysis-hifi` H1 의 CommentaryBar 그대로.
 * 펼친 본문은 V3 총평지(원본 모양 — `./v3/v3-sheet.css` 가 `.v3` 뿌리 아래에만 걸린다).
 * 옮기지 않은 것: V4 보기 · V2 블로그 글 편집기(mathlab 에서 꺼져 있다) · 지점 기본 템플릿 칸 · 요금제 잠김 · 데모 계정 분기.
 * 구버전 분석본 안내는 이 띠가 아니라 시험지 화면의 재분석 띠가 한 번 한다(같은 말을 두 번 하지 않는다).
 *
 * 과목판(`subject` — 2026-12-09 «영어 총평도 수학급으로»): 영어 시험지도 이 띠 · 이 총평지 · 이 템플릿 · 이 블로그 복사를 쓴다.
 * 과목이 넘기는 것은 만들기 길 · 주소 뿌리 · 준비 판정 · 저장된 총평지 · 지면 이름 · 과목 알림뿐이다(영어 값은 영어 쪽에서).
 * 넘기지 않으면(수학) 지금과 글자 하나 다르지 않다. 비교(주변 · 연도) 토글은 수학만이다.
 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import type { CommentaryResult } from "@/lib/exam-analysis/agents/commentary-agent";
import type { CommentaryTemplateConfig } from "@/lib/exam-analysis/blocks/types";
import {
  buildNaverCaptureSig,
  NAVER_CAPTURE_VERSION,
} from "@/lib/exam-analysis/naver-capture-sig";
import {
  NAVER_BLOG_EXTENSION_VERSION,
  NAVER_BLOG_EXTENSION_ZIP_URL,
  type NaverBlogExtensionStatus,
  naverBlogExtensionStatusOf,
  naverBlogTitle,
  sendToNaverBlog,
  watchNaverBlogExtension,
} from "@/lib/exam-analysis/naverBlogBridge";
import { sumPoints } from "@/lib/exam-analysis/points";
import { checkAnalysisReadiness } from "@/lib/exam-analysis/readiness";
import { hasStudentAnswers } from "@/lib/exam-analysis/shared/student-answers";

import b from "../BasicAnalysis.module.css";
import {
  MATH_EXAM_API,
  countBlogSheetCopy,
  generateCommentary,
  generateCommentaryMetadata,
  readCommentaryTemplate,
  readNearbyCount,
  saveCommentaryTemplate,
  uploadBlogSheetImage,
  type ExamNearbyCount,
} from "../examAnalysisClient";
import {
  blogSheetCacheKey,
  blogSheetExamLabel,
  copyBlogSheet,
  hasBlogSheetCache,
  type BlogSheetNode,
} from "./blogSheet";
import c from "./Commentary.module.css";
import {
  runCommentary,
  useCommentaryNotice,
  useCommentaryRun,
  type CommentaryClient,
  type CommentaryNotice,
} from "./commentaryRuns";
import {
  FIRST_RUN_MILESTONES,
  REGEN_MILESTONES,
  useMilestoneLog,
} from "./progressLog";
import { COMMENTARY_BLOCKS } from "./v3/blocks/registry";
import {
  TemplateEditor,
  TemplateEditorActions,
} from "./v3/blocks/TemplateEditor";
import { SHEET_FONT_VARS } from "./v3/sheetFonts";
import { V3CommentaryView, type V3Meta } from "./v3/V3CommentaryView";
import "./v3/v3-sheet.css";

const client = { generateCommentary, generateCommentaryMetadata };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 자동으로 펼친 직후 그림이 덜 왔으면 빈 차트로 찍힌다 — 다 올 때까지(최대 timeoutMs) 기다린다 */
function waitForImages(el: HTMLElement, timeoutMs: number): Promise<void> {
  const pending = Array.from(el.querySelectorAll("img")).filter(
    (img) => !img.complete || img.naturalWidth === 0,
  );
  if (pending.length === 0) return Promise.resolve();
  return Promise.race([
    Promise.all(
      pending.map(
        (img) =>
          new Promise<void>((res) => {
            img.addEventListener("load", () => res(), { once: true });
            img.addEventListener("error", () => res(), { once: true });
          }),
      ),
    ).then(() => undefined),
    sleep(timeoutMs).then(() => undefined),
  ]);
}

/** 캡처 바탕색 — 블록이 투명이면 불투명한 조상까지 올라간다(어두운 테마는 뿌리에만 바탕이 있다) */
function nearestOpaqueBackground(el: HTMLElement): string {
  let cur: HTMLElement | null = el;
  while (cur) {
    const bg = getComputedStyle(cur).backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") return bg;
    cur = cur.parentElement;
  }
  return "#ffffff";
}

/** 복사 완료를 보인 뒤 네이버 글쓰기 창을 열기까지 */
const BLOG_HANDOFF_PAUSE_MS = 700;

async function writeClipboard(html: string, plain: string): Promise<boolean> {
  // 긴 캡처 뒤라 execCommand 의 사용자 동작이 만료됐을 수 있다 — Clipboard API 먼저(mathlab 그대로)
  if (navigator.clipboard && typeof window.ClipboardItem !== "undefined") {
    try {
      if (!document.hasFocus()) window.focus();
      await navigator.clipboard.write([
        new window.ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([plain], { type: "text/plain" }),
        }),
      ]);
      return true;
    } catch {
      /* execCommand 로 */
    }
  }
  const box = document.createElement("div");
  box.innerHTML = html;
  box.style.cssText =
    "position:fixed;left:-9999px;top:0;opacity:0;width:1000px;color:#333;text-align:left;";
  document.body.appendChild(box);
  try {
    const range = document.createRange();
    range.selectNodeContents(box);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    const ok = document.execCommand("copy");
    selection?.removeAllRanges();
    return ok;
  } finally {
    document.body.removeChild(box);
  }
}

type CaptureNode = BlogSheetNode & { el: HTMLElement };

const NO_NEARBY: ExamNearbyCount = {
  nearbyCount: 0,
  yearCount: 0,
  nearbySchools: [],
  years: [],
};

/** 과목판 — 넘기지 않으면 수학 그대로 */
export interface CommentarySubjectView {
  /** 지면의 과목 키(능력 · 유형 축이 과목마다 다르다) */
  subject: string;
  /** 지면에 박히는 이름(저자 줄 · 바닥글 · 서명) */
  brand: string;
  /** 템플릿 · 블로그 그림 · 복사 셈의 주소 뿌리 */
  api: string;
  /** 만들기 — 비교 토글 값은 과목이 쓰지 않아도 된다 */
  client: CommentaryClient;
  /** 저장된 행에서 과목이 고른 총평지 — 없으면 null */
  commentary: CommentaryResult | null;
  /** 만들기 전 확인(과목의 판정) */
  readiness: { ready: boolean; reasons: string[]; fixableReasons: string[] };
  /** «먼저 완성하세요» 상자의 고칠 곳 안내 */
  fixHint: string;
  /** 알림 줄 뒤에 그릴 과목의 알림 */
  notices?: ReactNode;
}

export function CommentarySection({
  detail,
  staleVersion,
  analyzing = false,
  onRefresh,
  subject,
}: {
  detail: ExamPaperDetail;
  /** 시험지 분석이 도는 중 — 끝나면 이 분석본이 바뀌므로 총평을 만들지 않는다(바뀐 분석본에 이어 만든다) */
  analyzing?: boolean;
  /** 구버전 분석본이면 그 버전 이름 — 총평 만들기를 막는다(재분석은 시험지 화면의 띠가 안내) */
  staleVersion: string | null;
  onRefresh: () => void;
  /** 과목판(영어 총평지) — 없으면 수학 */
  subject?: CommentarySubjectView;
}) {
  const analysis = detail.analysis!;
  const questions = analysis.questions;
  const api = subject?.api ?? MATH_EXAM_API;
  const commentary = subject
    ? subject.commentary
    : detail.commentary.state === "ready" && detail.commentary.result
      ? (detail.commentary.result as unknown as CommentaryResult)
      : null;

  const run = useCommentaryRun(detail.id);
  const notice = useCommentaryNotice(detail.id);
  const loading = run?.phase === "commentary";
  const metadataPending = run?.phase === "metadata";
  const regenLog = useMilestoneLog(
    commentary ? REGEN_MILESTONES : FIRST_RUN_MILESTONES,
    loading ? run!.startMs : null,
  );

  const [open, setOpen] = useState(false);
  const [includeNearby, setIncludeNearby] = useState(true);
  const [includeYearCompare, setIncludeYearCompare] = useState(true);
  const [nearbyRead, setNearby] = useState<ExamNearbyCount | null>(null);

  // 주변 · 연도 기출 건수(마우스를 올리면 학교 · 연도) — 학교가 없으면 묻지 않는다(칸도 안 보인다)
  const compares = !subject;
  useEffect(() => {
    if (!detail.schoolId || !compares) return;
    let alive = true;
    readNearbyCount({
      id: detail.id,
      schoolId: detail.schoolId,
      grade: detail.grade,
    }).then(
      (n) => alive && setNearby(n),
      () => alive && setNearby(NO_NEARBY),
    );
    return () => {
      alive = false;
    };
  }, [detail.id, detail.schoolId, detail.grade, compares]);
  const nearby = detail.schoolId ? nearbyRead : NO_NEARBY;

  const mathReadiness = useMemo(
    () =>
      checkAnalysisReadiness({
        questions,
        totalPoints: analysis.totalPoints,
        summary: analysis.summary,
      }),
    [questions, analysis.totalPoints, analysis.summary],
  );
  const readiness = subject?.readiness ?? mathReadiness;
  const isStale = staleVersion !== null;
  const commentaryReady =
    readiness.ready && !metadataPending && !isStale && !analyzing;
  const hasSchool = !!detail.schoolId && compares;
  // 과목판은 표지가 있는 총평지만 넘긴다 — Q&A 가 규칙에 걸려 빠져도 총평지다
  const useV3 = subject
    ? !!commentary
    : !!commentary?.blog_qa && commentary.blog_qa.length > 0;
  // 규칙 기반 대체 결과는 «총 N문항»으로 시작한다(mathlab 판정 그대로). 과목판은 대체 글을 저장하지 않는다
  const isFallback =
    !subject &&
    !!commentary?.overall_comment?.startsWith("총 ") &&
    !commentary.overall_comment.includes("이번 시험");

  const generate = () => {
    if (isStale || analyzing) return;
    void runCommentary(
      detail.id,
      {
        forceRegenerate: commentary !== null,
        includeNearby,
        includeYearCompare,
      },
      subject?.client ?? client,
    ).then(() => onRefresh());
  };

  // ── 템플릿(분석본 → 코드 기본) ──
  const [templateOpen, setTemplateOpen] = useState(false);
  const [savedTemplate, setSavedTemplate] =
    useState<CommentaryTemplateConfig | null>(null);
  const [draftTemplate, setDraftTemplate] =
    useState<CommentaryTemplateConfig | null>(null);
  const [templateSource, setTemplateSource] = useState<
    "analysis" | "default" | null
  >(null);
  const [templateSaving, setTemplateSaving] = useState(false);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const templateDirty =
    JSON.stringify(draftTemplate) !== JSON.stringify(savedTemplate);

  useEffect(() => {
    if (!useV3) return;
    let alive = true;
    readCommentaryTemplate(detail.id, api).then(
      (data) => {
        if (!alive || !data.config) return;
        const config = data.config as CommentaryTemplateConfig;
        setSavedTemplate(config);
        setDraftTemplate(config);
        setTemplateSource(data.source);
      },
      // 못 읽으면 기본 템플릿으로 그린다(조용히 넘기지 않고 남긴다 — mathlab 그대로)
      (error: unknown) =>
        console.warn("[총평 템플릿] 조회 실패 — 기본 템플릿으로 표시", error),
    );
    return () => {
      alive = false;
    };
  }, [detail.id, useV3, api]);

  const saveTemplate = async () => {
    if (!draftTemplate) return;
    setTemplateSaving(true);
    setTemplateError(null);
    try {
      const data = await saveCommentaryTemplate(detail.id, draftTemplate, api);
      const config = data.config as CommentaryTemplateConfig;
      setSavedTemplate(config);
      setDraftTemplate(config);
      setTemplateSource("analysis");
      setTemplateOpen(false);
    } catch (error) {
      setTemplateError(
        error instanceof Error && error.message
          ? error.message
          : "템플릿을 저장하지 못했습니다",
      );
    } finally {
      setTemplateSaving(false);
    }
  };
  const cancelTemplate = () => {
    setDraftTemplate(savedTemplate);
    setTemplateError(null);
    setTemplateOpen(false);
  };

  const meta: V3Meta = {
    examTitle: detail.title || "",
    subject: subject?.subject ?? "MATH",
    ...(subject ? { brand: subject.brand } : {}),
    grade: detail.grade || "",
    schoolName: detail.schoolName ?? null,
    analyzedAt: analysis.analyzedAt ?? null,
    totalQuestions: questions.length,
    totalPoints: sumPoints(questions.map((q) => q.points)),
    hasStudentData: hasStudentAnswers(questions),
  };

  // ── 블로그용 총평지 ──
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const copyingRef = useRef(false);
  const [copying, setCopying] = useState(false);
  const [copyProgress, setCopyProgress] = useState<string | null>(null);
  const [copyNotice, setCopyNotice] = useState<CommentaryNotice | null>(null);
  const [copyMode, setCopyMode] = useState<"make" | "copy">("make");

  /** 캡처 서명 — 내용 · 문항 · 메타 · 총평지 짜임(접혀 있어 모르면 빈 짜임) */
  const captureSig = (sheet: HTMLElement | null) => {
    const layoutSig = sheet
      ? `${sheet.className}|${sheet.getAttribute("data-template-signature") ?? ""}|${Array.from(
          sheet.children,
        )
          .map((el) => el.getAttribute("data-block-id") || el.className)
          .join(",")}`
      : "";
    return buildNaverCaptureSig({
      commentary,
      questions,
      meta: {
        examTitle: meta.examTitle,
        schoolName: meta.schoolName,
        grade: meta.grade,
        analyzedAt: meta.analyzedAt,
        totalQuestions: meta.totalQuestions,
        totalPoints: meta.totalPoints,
      },
      layoutSig,
      registryBlocks: COMMENTARY_BLOCKS,
      version: NAVER_CAPTURE_VERSION,
    });
  };
  const readCacheRaw = () => {
    try {
      return window.localStorage.getItem(blogSheetCacheKey(detail.id));
    } catch {
      return null;
    }
  };

  // 저장된 캡처가 맞으면 [블로그 총평 복사], 아니면 [블로그 총평 만들기](원장님 2026-12-14
  // «생성인지 복사인지 버튼 구분»). 저장소(localStorage)와 그려진 총평지를 바깥 저장소로 읽는다 —
  // 그릴 때마다 다시 견주고, 다른 탭이 저장하면 storage 알림으로 다시 견준다.
  const cacheReady = useSyncExternalStore(
    subscribeStorage,
    () => {
      if (!commentary) return false;
      const sheet = sheetRef.current?.querySelector<HTMLElement>(".v3") ?? null;
      return hasBlogSheetCache(
        readCacheRaw(),
        captureSig(sheet),
        Date.now(),
        sheet !== null,
      );
    },
    () => false,
  );

  const copyBlog = async () => {
    if (!commentary) return;
    if (copyingRef.current) {
      setCopyNotice({
        tone: "warning",
        message: "이미 복사 중입니다. 완료 후 다시 시도하세요.",
      });
      return;
    }
    copyingRef.current = true;
    setCopyMode(cacheReady ? "copy" : "make");
    setCopying(true);
    setCopyNotice(null);
    if (!open) setOpen(true);
    try {
      // 접혀 있으면 방금 펼쳤다 — 총평지가 붙을 때까지 기다린다(최대 2.5초)
      let root: HTMLElement | null = null;
      for (let i = 0; i < 25; i++) {
        root = sheetRef.current?.querySelector<HTMLElement>(".v3") ?? null;
        if (root) break;
        await sleep(100);
      }
      if (!root) {
        setCopyNotice({
          tone: "error",
          message: "총평 매거진을 찾을 수 없습니다. 다시 시도해 주세요.",
        });
        return;
      }
      await waitForImages(root, 4000);
      try {
        await Promise.race([
          document.fonts?.ready ?? Promise.resolve(),
          sleep(3000),
        ]);
      } catch {
        /* fonts API 없음 */
      }
      const sheet = root;
      const sig = captureSig(sheet);
      // 펼친 짜임으로 다시 본다 — 진행 글 «만드는 중 / 복사 중»
      setCopyMode(
        hasBlogSheetCache(readCacheRaw(), sig, Date.now(), true)
          ? "copy"
          : "make",
      );
      // 바닥글(만든 이)과 너무 작은 것은 뺀다
      const nodes: CaptureNode[] = (Array.from(sheet.children) as HTMLElement[])
        .filter(
          (el) =>
            el.tagName.toLowerCase() !== "footer" && el.offsetHeight >= 24,
        )
        .map((el) => ({
          el,
          caption: {
            declared: el.dataset?.blockSummary,
            heading:
              el
                .querySelector<HTMLElement>("h1,h2,h3,h4,.v3-section-sub")
                ?.innerText?.trim() || "",
            para: el.querySelector<HTMLElement>("p")?.innerText?.trim() || "",
          },
        }));
      let domToPng:
        | ((node: Node, options?: Record<string, unknown>) => Promise<string>)
        | null = null;
      const examLabel = blogSheetExamLabel(detail);
      // 복사된 것 그대로를 블로그 확장에 넘긴다(확장이 깔린 크롬만 — 없으면 복사만)
      let copiedSheet: { html: string; plain: string } | null = null;
      const outcome = await copyBlogSheet<CaptureNode>({
        paperId: detail.id,
        nodes,
        sig,
        examLabel,
        now: Date.now,
        storage: (() => {
          try {
            return {
              get: (k: string) => window.localStorage.getItem(k),
              set: (k: string, v: string) => window.localStorage.setItem(k, v),
              remove: (k: string) => window.localStorage.removeItem(k),
            };
          } catch {
            return null;
          }
        })(),
        capture: async (node) => {
          // 처음 그리기 묶음에 넣지 않는다 — 누를 때만 싣는다(리드 2026-12-07)
          domToPng ??= (await import("modern-screenshot")).domToPng;
          return domToPng(node.el, {
            scale: 2,
            backgroundColor: nearestOpaqueBackground(node.el),
            // 떠 있는 요소(템플릿 서랍 · 브라우저 확장 오버레이)는 찍지 않는다
            filter: (el: Node) =>
              !(
                el instanceof HTMLElement &&
                (getComputedStyle(el).position === "fixed" ||
                  el.hasAttribute("data-html2canvas-ignore"))
              ),
          });
        },
        upload: (section, dataUrl) =>
          uploadBlogSheetImage(detail.id, section, dataUrl, api),
        writeClipboard: async (html, plain) => {
          const ok = await writeClipboard(html, plain);
          if (ok) copiedSheet = { html, plain };
          return ok;
        },
        countCopy: () => countBlogSheetCopy(detail.id, api),
        onProgress: (current, total, reused) =>
          setCopyProgress(
            reused
              ? "저장된 캡처 재사용 — 복사 준비 중"
              : current === 0
                ? "실제 V3 화면 캡처·업로드 준비 중"
                : `섹션 캡처·업로드 중 (${current}/${total})`,
          ),
      });
      const sheetForBlog = copiedSheet as {
        html: string;
        plain: string;
      } | null;
      // 복사가 끝났음을 먼저 보이고 잠깐 뒤에 확장에 넘긴다 — 탭이 복사보다 먼저 넘어가는 것처럼
      // 보이지 않게(원장님 2026-12-14 «복사를 다 하고 탭을 이동해 붙여넣기가 되어야»)
      if (outcome.tone !== "error" && sheetForBlog !== null) {
        setCopyProgress("복사 완료");
        await sleep(BLOG_HANDOFF_PAUSE_MS);
      }
      const handedOff =
        outcome.tone !== "error" &&
        sheetForBlog !== null &&
        (await sendToNaverBlog(window, {
          title: naverBlogTitle(examLabel, meta.examTitle),
          ...sheetForBlog,
        }));
      // 확장이 글쓰기 창을 열었으면 «복사되었습니다» 알림은 띄우지 않는다 — 새 탭이 곧 알림이다
      // (원장님 2026-12-14 «이거 이제 필요없을듯»). 경고 · 오류는 그대로 알린다.
      if (handedOff && outcome.tone === "done") {
        setCopyNotice(null);
        return;
      }
      setCopyNotice({
        tone: outcome.tone,
        message: handedOff
          ? `${outcome.message.replace(/ 네이버 블로그에 붙여넣으세요\.$/, "")} 네이버 블로그 글쓰기 창에 붙여넣습니다. 확인한 뒤 발행하세요.`
          : outcome.message,
      });
    } catch (error) {
      setCopyNotice({
        tone: "error",
        message: `블로그 총평 복사 실패: ${error instanceof Error ? error.message : String(error)}`,
      });
    } finally {
      copyingRef.current = false;
      setCopying(false);
      setCopyProgress(null);
    }
  };

  const nearbyCount = nearby?.nearbyCount ?? null;
  const yearCount = nearby?.yearCount ?? null;
  const nearbyTitle = nearby?.nearbySchools.length
    ? `포함 학교: ${nearby.nearbySchools.join(", ")}`
    : "같은 지역 동일 시기 기출이 없습니다";
  const yearTitle = nearby?.years.length
    ? `비교 연도: ${nearby.years.map((y) => `${y}년`).join(", ")}`
    : "같은 학교 다른 연도 기출이 없습니다";

  const compareToggles = (
    <>
      <label className={b.check} title={nearbyTitle}>
        <input
          type="checkbox"
          checked={includeNearby && (nearbyCount ?? 0) > 0}
          onChange={(e) => setIncludeNearby(e.target.checked)}
          disabled={nearbyCount === 0}
        />
        주변{" "}
        {nearbyCount != null && (
          <span className={nearbyCount > 0 ? b.accentText : undefined}>
            ({nearbyCount}교)
          </span>
        )}
      </label>
      <label className={b.check} title={yearTitle}>
        <input
          type="checkbox"
          checked={includeYearCompare && (yearCount ?? 0) > 0}
          onChange={(e) => setIncludeYearCompare(e.target.checked)}
          disabled={yearCount === 0}
        />
        연도{" "}
        {yearCount != null && (
          <span className={yearCount > 0 ? b.accentText : undefined}>
            ({yearCount}건)
          </span>
        )}
      </label>
    </>
  );

  const progress = loading ? (
    <div className={c.progress}>
      <WorkProgress
        label={commentary ? "AI 총평 재분석 중" : "AI 분석 중"}
        detail={regenLog.at(-1)?.msg}
        startedAt={run!.startMs}
      />
      {regenLog.length > 0 && (
        <div className={c.log} aria-label="실행 로그">
          <div className={c.logHead}>
            <span>실행 로그</span>
            <span>{regenLog.length}개 항목</span>
          </div>
          <ol>
            {regenLog.map((entry) => (
              <li key={entry.msg}>
                <time>{entry.time}</time>
                <span>{entry.msg}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  ) : metadataPending ? (
    <div className={c.progress}>
      <WorkProgress
        label="V3 총평 준비 중"
        detail={`분석 기반 데이터를 생성하고 있습니다. ${
          run!.willChain
            ? "완료되면 자동으로 총평이 이어서 생성됩니다."
            : "완료되면 [총평지 생성]이 활성화됩니다."
        }`}
        startedAt={run!.startMs}
      />
    </div>
  ) : null;

  const notices = [notice, copyNotice]
    .filter((n): n is CommentaryNotice => !!n)
    .map((n) => (
      <p
        key={n.message}
        className={c.notice}
        data-tone={n.tone}
        role={n.tone === "error" ? "alert" : "status"}
      >
        {n.message}
      </p>
    ));

  // ── 총평이 아직 없다 ──
  if (!commentary) {
    return (
      <section className={b.commentary} aria-label="AI 시험 총평">
        <div className={b.commentaryHead}>
          <div className={b.commentaryTitle}>
            <span>
              <strong>AI 시험 총평</strong>
              {!loading && (
                <small>
                  시험 전체에 대한 전문가 수준의 종합 평가를 받아보세요
                </small>
              )}
            </span>
          </div>
          {!loading && !isStale && (
            <div className={b.commentaryControls}>
              <button
                type="button"
                className={`${b.mini} ${b.blogBtn}`}
                onClick={generate}
                disabled={!commentaryReady}
                title={
                  metadataPending
                    ? "V3 총평 준비 중입니다 (분석 기반 데이터 생성). 잠시 후 가능합니다."
                    : readiness.ready
                      ? "총평지 생성"
                      : `먼저 다음을 완성하세요:\n${readiness.reasons.map((r) => `• ${r}`).join("\n")}`
                }
              >
                {metadataPending ? "준비 중" : "총평지 생성"}
              </button>
              {hasSchool && compareToggles}
            </div>
          )}
        </div>
        {!isStale && !loading && readiness.fixableReasons.length > 0 && (
          <div className={c.reasons} role="status">
            <strong>총평지 생성 전 다음을 완성하세요:</strong>
            <ul>
              {readiness.fixableReasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <span>
              {subject
                ? subject.fixHint
                : "아래 문항 테이블에서 배점은 클릭하여 직접 입력, 단원은 아이콘으로 수정 가능합니다."}
            </span>
          </div>
        )}
        {progress}
        {notices}
        {subject?.notices}
      </section>
    );
  }

  // ── 총평이 있다 ──
  return (
    <section
      className={b.commentary}
      data-open={open || undefined}
      aria-label="AI 시험 총평"
    >
      <div className={b.commentaryHead}>
        <div className={b.commentaryTitle}>
          <span>
            <strong>AI 시험 총평</strong>
            {open && <small>전문가 수준의 종합 평가 및 인사이트</small>}
          </span>
        </div>
        {/* 접힘 · 펼침이 같은 한 벌을 같은 자리에 그린다(mathlab 2026-09-11 — 자리가 바뀌면 단추가 흔들린다) */}
        <div className={b.commentaryControls}>
          {open && useV3 && (
            <button
              type="button"
              className={`${b.mini} ${b.ghostBtn} ${c.templateBtn}`}
              aria-pressed={templateOpen}
              onClick={() => setTemplateOpen((v) => !v)}
              title="테마와 블록 구성(순서·표시·표현)을 바꿔 총평 레이아웃을 조합합니다"
            >
              템플릿
              {templateDirty && (
                <span className={c.dirtyDot} title="저장하지 않은 변경" />
              )}
            </button>
          )}
          {useV3 && (
            <button
              type="button"
              className={`${b.mini} ${b.blogBtn}`}
              onClick={() => void copyBlog()}
              disabled={copying}
              title={
                cacheReady
                  ? "저장된 총평 이미지를 블로그용으로 바로 복사 (네이버 블로그 붙여넣기용)"
                  : "총평을 섹션 이미지로 새로 만들어 블로그용으로 복사 (네이버 블로그 붙여넣기용 · 접혀 있으면 자동으로 펼칩니다)"
              }
            >
              {copying
                ? copyMode === "copy"
                  ? "복사 중"
                  : "만드는 중"
                : cacheReady
                  ? "블로그 총평 복사"
                  : "블로그 총평 만들기"}
            </button>
          )}
          {useV3 && <BlogExtensionInstall />}
          {!loading && (
            <button
              type="button"
              className={`${b.mini} ${b.ghostBtn}`}
              onClick={generate}
              disabled={isStale || analyzing}
              title={
                isStale
                  ? `이전 버전(${staleVersion})으로 분석됨 — 재분석 후 총평 가능`
                  : "총평 재생성"
              }
            >
              {isFallback ? "AI 재분석" : "재분석"}
            </button>
          )}
          {hasSchool && !loading && !isStale && compareToggles}
          <button
            type="button"
            className={`${b.mini} ${b.iconBtn}`}
            aria-expanded={open}
            aria-label={open ? "접기" : "펼치기"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className={b.chev} data-open={open || undefined}>
              <Icon name="down" size={16} />
            </span>
          </button>
        </div>
      </div>
      {copyProgress && (
        <p className={c.notice} role="status">
          {copyProgress}
        </p>
      )}
      {progress}
      {notices}
      {subject?.notices}
      {open && !isStale && isFallback && !loading && (
        <p className={c.notice} data-tone="warning" role="status">
          AI 총평지 생성에 실패하여 규칙 기반 요약으로 대체되었습니다. &quot;AI
          재분석&quot; 버튼으로 다시 시도할 수 있습니다.
        </p>
      )}
      {open && useV3 && (
        <div ref={sheetRef} className={`${c.sheet} ${SHEET_FONT_VARS}`}>
          <V3CommentaryView
            commentary={commentary}
            questions={questions}
            meta={meta}
            template={draftTemplate}
          />
        </div>
      )}
      {open && !useV3 && !isFallback && !isStale && !loading && (
        <div className={c.upgrade}>
          <strong>최신 양식(V3)으로 업그레이드하세요</strong>
          <span>
            이 총평은 구버전 양식입니다. 재생성하면 문항별 난이도 표 · 영역별
            분석 · Q&amp;A 인터뷰 · 단원별 피드백이 포함된 매거진 스타일로
            만들어집니다.
          </span>
          <button
            type="button"
            className={`${b.mini} ${b.blogBtn}`}
            onClick={generate}
          >
            최신 양식으로 재생성
          </button>
        </div>
      )}
      {/* 템플릿 서랍 — 떠 있는 요소라 블로그 캡처에서 빠진다. 옆에 붙이면 총평지 폭이 줄어 그림까지 좁아진다 */}
      {templateOpen && draftTemplate && (
        <aside className={c.drawer} aria-label="총평 템플릿">
          <div className={c.drawerHead}>
            <div>
              <h3>총평 템플릿</h3>
              <p>
                {templateSource === "default"
                  ? "기본 템플릿을 사용 중입니다"
                  : "이 분석본 전용 설정입니다"}
              </p>
            </div>
            <button
              type="button"
              className={`${b.mini} ${b.iconBtn}`}
              onClick={cancelTemplate}
              aria-label="닫기"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
          <div className={c.drawerBody}>
            <TemplateEditor
              value={draftTemplate}
              onChange={setDraftTemplate}
              input={{ commentary, questions, meta }}
            />
          </div>
          <div className={c.drawerFoot}>
            {templateError && (
              <p className={c.notice} data-tone="error" role="alert">
                {templateError}
              </p>
            )}
            <TemplateEditorActions
              onSave={() => void saveTemplate()}
              onCancel={cancelTemplate}
              saving={templateSaving}
              dirty={templateDirty}
            />
          </div>
        </aside>
      )}
    </section>
  );
}

/**
 * «확장 설치» — 블로그 붙여넣기 크롬 확장을 내려받고 설치하는 안내 창(원장님 2026-12-14 «파란 단추 옆»).
 * 확장이 있으면 «블로그용 총평지» 복사 뒤 네이버 글쓰기 창에 제목 · 본문을 붙여넣는다(`naverBlogBridge.ts`).
 */
/** 다른 탭이 저장한 캡처도 단추 이름에 비치도록 storage 알림을 듣는다 */
function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function BlogExtensionInstall() {
  const ref = useRef<HTMLDialogElement>(null);
  // 확장이 붙어 있고 판이 맞으면 «확장 설치됨»(흐리게). 없거나(옛 1.0.1 이하 · 시크릿 창 포함) 옛 판이면
  // 단추가 깜빡이고 화면 아래에 알림이 뜬다(원장님 2026-12-14 «설치 안되어있거나 버전이 낮으면 알림이 떠야지»).
  const [status, setStatus] = useState<NaverBlogExtensionStatus>({
    kind: "checking",
  });
  const [noticeClosed, setNoticeClosed] = useState(false);
  useEffect(
    () =>
      watchNaverBlogExtension(
        window,
        (version) => setStatus(naverBlogExtensionStatusOf(version)),
        () => setStatus({ kind: "missing" }),
      ),
    [],
  );
  const needed = status.kind === "missing" || status.kind === "outdated";
  const open = () => ref.current?.showModal();
  return (
    <>
      <button
        type="button"
        className={`${b.mini} ${b.ghostBtn} ${status.kind === "ok" ? "" : c.extNeeded}`}
        onClick={open}
        title={
          status.kind === "ok"
            ? `네이버 블로그 붙여넣기 확장 ${status.version} 이 연결되어 있습니다 — 설치 안내 보기`
            : "복사 뒤 네이버 블로그 글쓰기 창에 붙여넣는 크롬 확장 설치 안내"
        }
      >
        {status.kind === "ok"
          ? "확장 설치됨"
          : status.kind === "outdated"
            ? "확장 업데이트"
            : "확장 설치"}
      </button>
      {needed && !noticeClosed ? (
        <div className={c.extNotice} role="alert">
          <div className={c.extNoticeText}>
            <b>
              {status.kind === "outdated"
                ? `블로그 붙여넣기 확장이 옛 판${status.version ? `(${status.version})` : ""}입니다`
                : "블로그 붙여넣기 확장이 없습니다"}
            </b>
            <span>
              {status.kind === "outdated"
                ? `새 판(${NAVER_BLOG_EXTENSION_VERSION})으로 바꿔야 붙여넣기가 됩니다.`
                : "이미 설치했다면 옛 판이거나 시크릿 창입니다. 새 판을 받아 설치해 주세요."}
            </span>
          </div>
          <button
            type="button"
            className={`${b.mini} ${b.blogBtn}`}
            onClick={open}
          >
            {status.kind === "outdated" ? "바꾸는 법" : "설치 안내"}
          </button>
          <button
            type="button"
            className={`${b.mini} ${b.iconBtn}`}
            aria-label="알림 닫기"
            onClick={() => setNoticeClosed(true)}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ) : null}
      <dialog ref={ref} className={b.dialog} aria-labelledby="blog-ext-h">
        <div className={b.dialogHead}>
          <h3 id="blog-ext-h" className={b.dialogTitle}>
            네이버 블로그 붙여넣기 확장
          </h3>
          <button
            type="button"
            className={`${b.mini} ${b.iconBtn}`}
            aria-label="닫기"
            onClick={() => ref.current?.close()}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className={b.dialogBody}>
          <p>
            설치하면 [블로그 총평 만들기 · 복사]가 끝난 뒤 네이버 블로그 글쓰기
            창이 열리고 제목과 본문이 붙여넣어집니다. 발행은 내용을 확인한 뒤
            직접 누릅니다.
          </p>
          <p>
            <a
              className={`${b.mini} ${b.blogBtn} ${c.downloadLink}`}
              href={NAVER_BLOG_EXTENSION_ZIP_URL}
              download
            >
              확장 내려받기
            </a>
          </p>
          <ol className={c.installSteps}>
            <li>
              내려받은 파일을 풀면 <b>naver-blog</b> 폴더가 생깁니다.
            </li>
            <li>
              주소창에 <code>chrome://extensions</code>(웨일은{" "}
              <code>whale://extensions</code>)를 열고 «개발자 모드»를 켭니다.
            </li>
            <li>
              «압축해제된 확장 프로그램을 로드합니다»를 눌러 <b>naver-blog</b>{" "}
              폴더를 고릅니다.
            </li>
            <li>이 화면을 새로고침한 뒤 [블로그 총평 만들기]를 누릅니다.</li>
          </ol>
          <p>
            옛 판을 바꿀 때는 새로 받은 <b>naver-blog</b> 폴더로 옛 폴더를
            덮어쓰고, 확장 관리 화면에서 이 확장의 새로고침(↻)을 누른 뒤 이
            화면을 새로고침합니다.
          </p>
          <p className={b.dialogFoot}>
            시크릿 창에서는 동작하지 않습니다. 같은 브라우저에서 네이버에
            로그인되어 있어야 합니다.
          </p>
        </div>
      </dialog>
    </>
  );
}
