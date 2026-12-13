"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import w from "@/components/unified/Workroom.module.css";

import {
  achievementSum,
  examStatsAttribution,
  hasAchievement,
  readExamStats,
  toStoredExamStats,
  type ExamStats,
} from "@/lib/exam-analysis/shared/exam-stats";
import {
  checkPointsReliable,
  headDifficulty,
  type AQ,
  type Level,
  type QFormat,
  type TopicGroup,
} from "./analysisView";
import b from "./BasicAnalysis.module.css";
import {
  MATH_DIFF_COLORS,
  diffColorIn,
  inkOn,
  useExamSubject,
  type ExamAxisItem,
} from "./examSubject";
import v from "./ExamAnalysisView.module.css";
import { PickGroup, PickList, PickOption } from "./PickField";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  QUESTION_FEEDBACK_TYPES,
  questionFeedbackBody,
  sendQuestionFeedback,
  type QuestionFeedbackTarget,
} from "./questionFeedback";
import type { ExamFeedbackType } from "@/contracts/examAnalysisAdmin.contract";
import { TYPE_TO_DOMAIN } from "@/lib/exam-analysis/math/constants";
import { renderInlineMath } from "@/lib/exam-analysis/rendering";

/**
 * 기출분석 시험지 한 장 — 시안 `/dev/exam-analysis-hifi/BasicAnalysis.tsx`(Hi-fi H1 «mathlab 화면 그대로»)를 옮겼다.
 * 원본은 mathlab
 *   app/(teacher)/exam-analysis/math/AnalysisDetail.tsx (머리 · 시험 난이도 칸 · 총평 띠 · 탭)
 *   components/exam-analysis/math/AnalysisResultView.tsx (기본 분석) 와 그 차트 · 절 부품.
 * 섹션 차례 · 문구 · 계산식 · 자료 색(난이도 1~5 녹→빨, 능력 넷)은 원본 값 그대로다.
 * 틀(글꼴 · 테두리 · 단추 · 탭 · 강조색)만 오늘의수학 것이다.
 * 원본의 «마우스를 올리면 밝아지는 범례 · 표 행»은 D-30(누르는 것만 반응)에 따라 뺐다.
 * 시안과 다른 곳: 문항 꼴은 `analysisView.ts` 가 저장된 분석에서 만든다 · 판독 못 한 난이도(null)는 분포 ·
 * 평균에서 빼고 «–» 로 보인다 · 학교 공지 지표는 저장한다 · 총평 띠는 저장된 총평을 읽기만 한다(만들기 · 블로그 ·
 * 주변 · 연도는 다른 갈래) · 단원 고르기는 학년의 교육과정 표 · «피드백» 칸은 `POST /api/exam-analysis/feedback` 에
 * 보낸다(신고 때 문항 스냅숏 포함 — `questionFeedback.ts`) · 받을 시험지 · 분석을 모르면(`feedback` 없음) 칸을 그리지 않는다.
 */

/* ───────────── 원본 상수 ───────────── */

/** 수학의 난이도 색 계단(`examSubject.ts`) — 총평 · 학교 경향 · 관리 콘솔이 이 이름으로 읽는다.
 *  이 화면 안에서는 과목 판(`useExamSubject().diffColors`)을 쓴다(수학 · 영어 같은 H1 신호등). */
export const DIFF_COLORS: Record<Level, string> = MATH_DIFF_COLORS;
/** 난이도 칸 위 글자색 — 그 과목 색 계단의 밝기로(수학 H1 은 연두 · 금이 밝다) */
export const diffInk = (
  lv: number,
  colors: Record<Level, string> = DIFF_COLORS,
) => inkOn(diffColorIn(colors, lv));
const LEVELS: readonly Level[] = [1, 2, 3, 4, 5];
const DIFF_SHORT: Record<Level, string> = {
  1: "기본",
  2: "표준",
  3: "응용",
  4: "심화",
  5: "최고",
};
const DIFF_LEVEL_LABELS: Record<Level, string> = {
  1: "기본",
  2: "표준",
  3: "응용",
  4: "심화",
  5: "최고난도",
};

/** 유형 · 능력 축은 과목 판(`examSubject.ts`)에 있다 */
/** 형식은 분류라 색을 쓰지 않는다 — 배점 원그래프의 조각만 회색 밝기로 가른다 */
const FORMATS: readonly { key: QFormat; label: string; color: string }[] = [
  { key: "objective", label: "객관식", color: "var(--learn-ink)" },
  { key: "short_answer", label: "단답형", color: "var(--learn-muted)" },
  { key: "essay", label: "서술형", color: "var(--learn-control)" },
];
/** 단원 막대 — 분류에는 색을 쓰지 않는다(코발트 한 색) */
const CHART_COLORS = ["var(--learn-accent)"];

/* ───────────── 원본 계산 ───────────── */

const round1 = (n: number) => Math.round(n * 10) / 10;
const pts = (n: number) => String(round1(n));
const sum = (ns: readonly number[]) => round1(ns.reduce((a, v) => a + v, 0));

export const avgConfidence = (qs: readonly AQ[]) =>
  qs.length
    ? Math.round((qs.reduce((a, q) => a + q.conf, 0) / qs.length) * 100)
    : 0;

/** helpers::interpolateDifficultyColor — 1.0~5.0 사이 인접 두 색을 섞는다(수학 계단) */
export function diffColor(level: number) {
  return diffColorIn(DIFF_COLORS, level);
}
const confTone = (pct: number) =>
  pct >= 90 ? "high" : pct >= 70 ? "mid" : "low";
const middleOf = (topic: string) => topic.split(" > ").slice(0, 2).join(" > ");
const lastOf = (topic: string) => topic.split(" > ").pop() ?? topic;

/** 원 위 한 점 — 원본(recharts)처럼 3시 방향에서 반시계로 잰 각 */
const polar = (cx: number, cy: number, r: number, deg: number) =>
  [
    cx + r * Math.cos((deg * Math.PI) / 180),
    cy - r * Math.sin((deg * Math.PI) / 180),
  ] as const;

/** d3 curveMonotoneX — 원본 꺾은선(type="monotone")과 같은 곡선 */
function monotonePath(p: readonly (readonly [number, number])[]) {
  const n = p.length;
  if (n < 2) return "";
  const dx = p.slice(1).map((v, i) => v[0] - p[i][0]);
  const m = p.slice(1).map((v, i) => (v[1] - p[i][1]) / dx[i]);
  const sign = (v: number) => (v < 0 ? -1 : 1);
  const t = p.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [s0, s1, h0, h1] = [m[i - 1], m[i], dx[i - 1], dx[i]];
    const q = (s0 * h1 + s1 * h0) / (h0 + h1);
    return (
      (sign(s0) + sign(s1)) *
        Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(q)) || 0
    );
  });
  const t0 = n > 2 ? (3 * m[0] - t[1]) / 2 : m[0];
  const tn = n > 2 ? (3 * m[n - 2] - t[n - 2]) / 2 : m[n - 2];
  const tan = t.map((v, i) => (i === 0 ? t0 : i === n - 1 ? tn : v));
  const seg = p.slice(1).map(([x1, y1], i) => {
    const [x0, y0] = p[i];
    const h = (x1 - x0) / 3;
    return `C${x0 + h},${y0 + h * tan[i]} ${x1 - h},${y1 - h * tan[i + 1]} ${x1},${y1}`;
  });
  return `M${p[0][0]},${p[0][1]}${seg.join("")}`;
}

/* ───────────── 작은 부품 ───────────── */

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open, close]);
  return ref;
}

/** lucide Pencil — 원본 표의 연필과 같은 꼴(작업실 «edit» 아이콘은 네모 칸이라 체크 칸처럼 읽힌다) */
function Pencil({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z" />
      <path d="m15 5 4 4" />
    </svg>
  );
}

/** 절 하나(제목 · 작은 부제 · 속) — 과목 화면이 더하는 절(`BasicAnalysis` 의 `slots`)도 이 틀을 쓴다 */
export function Card({
  title,
  sub,
  actions,
  children,
}: {
  title: string;
  sub?: string;
  /** 머리 오른쪽 단추(영어 «분석표 복사») — 없으면 그리지 않는다 */
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={b.card} aria-label={title}>
      <div className={b.cardHead}>
        <h3>{title}</h3>
        {sub && <span className={b.cardSub}>{sub}</span>}
        {actions && <div className={b.cardActions}>{actions}</div>}
      </div>
      {children}
    </section>
  );
}

function Seg<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className={b.seg} role="group" aria-label={label}>
      {items.map(([id, text]) => (
        <button
          key={id}
          type="button"
          className={`${b.mini} ${b.segBtn}`}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Help({
  title,
  heading = "도움말",
  children,
}: {
  title: string;
  /** 창 머리 글 — 도움말 대신 다른 것을 보일 때(신뢰도 구간) */
  heading?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className={`${b.mini} ${b.help}`}
        aria-label={`${title} 도움말`}
        onClick={() => ref.current?.showModal()}
      >
        <Icon name="help" size={12} />
      </button>
      <dialog ref={ref} className={b.dialog} aria-label={`${title} 도움말`}>
        <div className={b.dialogHead}>
          <span>{heading}</span>
          <button
            type="button"
            className={`${b.mini} ${b.iconBtn}`}
            aria-label="닫기"
            onClick={() => ref.current?.close()}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className={b.dialogBody}>{children}</div>
      </dialog>
    </>
  );
}

/**
 * 머리 한 줄 «객관식 N문항 · N점 / 서술형 N문항 · N점»(과목 판 `formatLine` — 영어 · 계획 §6.4).
 * 묶음은 문항 표의 형식 묶음과 같다(객관식 · 단답형 · 서술형 — 단답형은 문항이 있을 때만). 못 읽은 배점은 0 으로 센다(머리 «만점»과 같다).
 */
export function formatLineOf(qs: readonly AQ[]): string | null {
  if (qs.length === 0) return null;
  return FORMATS.flatMap((f) => {
    const list = qs.filter((q) => q.format === f.key);
    if (list.length === 0 && f.key === "short_answer") return [];
    return [
      `${f.label} ${list.length}문항 · ${sum(list.map((q) => q.points))}점`,
    ];
  }).join(" / ");
}

/** 막대 절 한 줄 — `BarSection` */
export type BarRow = {
  key: string;
  label: string;
  count: number;
  /** 막대 오른쪽 칸(«12점» · «8점 + 미확인») */
  points: string;
  /** 줄 아래 작은 글(확인 상태 · 문항 번호) */
  note?: string;
};

/**
 * 막대 절 — «단원별 출제현황»과 같은 줄 꼴(이름 · 막대 안 문항 수 · 배점). 펼침이 없는 판이다.
 * 과목 화면이 더하는 집계 절(영어 «출처별 · 세부 유형별 출제 현황»)이 쓴다.
 */
export function BarSection({
  title,
  sub,
  rows,
}: {
  title: string;
  sub?: string;
  rows: readonly BarRow[];
}) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <section className={b.card} aria-label={title}>
      <div className={b.cardHead}>
        <h3>{title}</h3>
        {sub && <span className={b.cardSub}>{sub}</span>}
      </div>
      <ul className={b.topics}>
        {rows.map((r) => (
          <li key={r.key}>
            <div className={b.topicRow}>
              <span className={b.barLabel}>{r.label}</span>
              <span className={b.topicTrack}>
                <span
                  style={{
                    width: `${Math.max((r.count / max) * 100, 12)}%`,
                    background: CHART_COLORS[0],
                  }}
                >
                  {r.count}문항
                </span>
              </span>
              <span className={b.barPts}>{r.points}</span>
            </div>
            {r.note && <p className={b.barNote}>{r.note}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 작은 표 — 문항별 분석 표와 같은 꼴(머리 줄 · 칸 줄). 칸 머리가 `center` 면 가운데 맞춤 */
export function PartTable({
  label,
  head,
  rows,
}: {
  label: string;
  head: readonly { text: string; center?: boolean; width?: number }[];
  rows: readonly { key: string; cells: readonly ReactNode[] }[];
}) {
  return (
    <div className={b.tableScroll}>
      <table className={b.qTable} aria-label={label}>
        <thead>
          <tr>
            {head.map((h) => (
              <th
                key={h.text}
                style={h.width ? { width: h.width } : undefined}
                data-c={h.center ? "" : undefined}
              >
                {h.text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((cell, i) => (
                <td key={i} data-c={head[i]?.center ? "" : undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ───────────── 시험지 머리 — AnalysisDetail 헤더 ───────────── */

function NumberLine({
  avg,
  aiAvg,
  wide = false,
  unread = false,
}: {
  avg: number;
  aiAvg?: number;
  wide?: boolean;
  /** 판독한 문항이 없다 — 눈금만 그리고 표지는 세우지 않는다 */
  unread?: boolean;
}) {
  const pos = (v: number) => ((Math.max(1, Math.min(5, v)) - 1) / 4) * 100;
  const shift =
    !unread &&
    aiAvg !== undefined &&
    aiAvg > 0 &&
    Math.abs(aiAvg - avg) >= 0.05;
  return (
    <span className={b.line} data-wide={wide || undefined}>
      <span className={b.lineMarks}>
        {!unread && (
          <span className={b.lineMark} style={{ left: `${pos(avg)}%` }}>
            {avg.toFixed(1)}
            <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
              <polygon points="5,6 0,0 10,0" fill="currentColor" />
            </svg>
          </span>
        )}
      </span>
      <span className={b.lineTrack} />
      {shift && aiAvg !== undefined && (
        <span className={b.lineMarks}>
          <span className={b.lineMarkAi} style={{ left: `${pos(aiAvg)}%` }}>
            <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
              <polygon points="5,0 0,6 10,6" fill="currentColor" />
            </svg>
            AI {aiAvg.toFixed(1)}
          </span>
        </span>
      )}
      <span className={b.lineTicks}>
        {LEVELS.map((lv) => (
          <span key={lv} style={{ left: `${pos(lv)}%` }}>
            {lv}
            {wide && <small>{DIFF_SHORT[lv]}</small>}
          </span>
        ))}
      </span>
    </span>
  );
}

export function PaperHead({
  title,
  grade,
  qs,
  version,
  actions,
  notes,
}: {
  title: string;
  grade: string;
  qs: readonly AQ[];
  /** 형식 줄 옆에 더하는 줄(과목 화면 — 영어 «복수 정답형 · 조합형 · 개수형» · «선지 언어») */
  notes?: readonly string[];
  /** 분석에 쓴 지시문 판(`modelVersion` 의 «prompt v…») — 없으면 안 보인다 */
  version?: string | null;
  actions?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // 공용 weightedAverageDifficulty(analysisView.headDifficulty) — 유효 배점이 하나라도 있으면 배점 가중, 없으면 영향력 가중
  const head = headDifficulty(qs);
  const avg = head.avg;
  const aiAvg = headDifficulty(qs, true).avg;
  // 판독한 문항이 없으면 «0.0단계» 대신 «미판독»(원본 v3 UNKNOWN_LABEL)
  const unread = head.total === 0;
  const avgLabel = head.usedPoints ? "배점·영향력 가중평균" : "영향력 가중평균";
  const conf = avgConfidence(qs);
  const total = sum(qs.map((q) => q.points));
  const counts = LEVELS.map((lv) => qs.filter((q) => q.diff === lv).length);
  const corrections = qs.filter(
    (q) => q.aiDiff !== undefined && q.aiDiff !== q.diff,
  );
  const level = Math.min(5, Math.max(1, Math.round(avg))) as Level;
  const subject = useExamSubject();
  const formats = subject.formatLine ? formatLineOf(qs) : null;
  return (
    <div className={b.head}>
      <div className={b.headCopy}>
        <h1 className={b.title}>{title}</h1>
        <div className={b.meta}>
          <span className={b.tag} data-t="grade">
            {grade}
          </span>
          <span className={b.tag} data-t="subject">
            {subject.label}
          </span>
          {qs.length > 0 && (
            <>
              <span>
                총 {qs.length}문항 · {total}점 만점
              </span>
              <span
                className={b.confTag}
                data-tone={conf >= 85 ? "high" : conf >= 70 ? "mid" : "low"}
              >
                신뢰도 {conf}%
              </span>
            </>
          )}
          {version && <span className={b.version}>{version}</span>}
        </div>
        {formats && <p className={b.formatLine}>{formats}</p>}
        {notes?.map((line) => (
          <p key={line} className={b.formatLine}>
            {line}
          </p>
        ))}
      </div>
      <div className={b.headSide}>
        {actions}
        {/* 분석이 없으면(올린 뒤 · 처음 분석 실패) 난이도 칸을 그리지 않는다 — mathlab 과 같다 */}
        {qs.length > 0 && (
          <button
            type="button"
            className={b.diffCard}
            aria-label="시험 난이도 판단 기준 보기"
            onClick={() => dialog.current?.showModal()}
          >
            <span className={b.diffLeft}>
              <span className={b.diffLabel}>{subject.headDiffLabel}</span>
              <NumberLine avg={avg} unread={unread} />
            </span>
            <span className={b.diffRight}>
              <span className={b.diffValue}>
                {unread ? "미판독" : `${avg.toFixed(1)}단계`}
              </span>
              {!unread && (
                <span className={b.diffNote}>
                  {head.total}문항 {avgLabel}
                </span>
              )}
              {corrections.length > 0 && (
                <span className={b.diffEdited}>
                  선생님 교정 {corrections.length}건 반영
                </span>
              )}
            </span>
          </button>
        )}
      </div>

      <dialog ref={dialog} className={b.dialog} aria-labelledby="diff-h">
        <div className={b.dialogHead}>
          <div>
            <h3 id="diff-h" className={b.dialogTitle}>
              시험 난이도{" "}
              {unread ? (
                <span>미판독</span>
              ) : (
                <>
                  <span>{avg.toFixed(1)}단계</span>
                  <span className={b.mutedText}>
                    {" "}
                    ({DIFF_LEVEL_LABELS[level]})
                  </span>
                </>
              )}
            </h3>
            {!unread && (
              <p className={b.small}>
                {avgLabel} {avg.toFixed(2)}/5 · 총 {head.total}문항
              </p>
            )}
          </div>
          <button
            type="button"
            className={`${b.mini} ${b.iconBtn}`}
            aria-label="닫기"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className={b.dialogBody}>
          <p>
            AI가 시험지의 모든 문항을 <strong>1~5단계</strong> (1=기본 · 2=표준
            · 3=응용 · 4=심화 · 5=최고난도) 로 분류한 뒤, 각 문항에{" "}
            <strong>배점</strong>과 <strong>난이도별 영향력 가중치</strong>
            (3단계 2배 · 4단계 5배 · 5단계 10배)를 함께 곱해 가중평균을 냅니다.
            어려운 문항일수록 종합 난이도를 강하게 끌어올립니다 — 변별 문항이
            시험의 체감 난이도를 좌우하기 때문입니다. (배점이 인식되지 않으면
            영향력 가중치만 적용)
          </p>
          <div className={b.dialogLine}>
            <NumberLine avg={avg} aiAvg={aiAvg} wide unread={unread} />
          </div>
          {!unread && (
            <p className={b.center}>
              {Math.abs(aiAvg - avg) >= 0.05 && aiAvg > 0 ? (
                <>
                  AI 분석 <s className={b.mutedText}>{aiAvg.toFixed(1)}</s> →
                  선생님 교정 후 <strong>{avg.toFixed(1)}단계</strong>
                  <span className={b.mutedText}>
                    {" "}
                    ({corrections.length}건 반영)
                  </span>
                </>
              ) : (
                <>
                  {avgLabel} <strong>{avg.toFixed(2)}</strong> / 5단계
                </>
              )}
            </p>
          )}
          <p className={b.small}>난이도별 문항 분포</p>
          <ul className={b.distList}>
            {LEVELS.map((lv, i) => (
              <li key={lv}>
                <span>
                  <i
                    style={{
                      background: subject.diffColors[lv],
                      color: diffInk(lv, subject.diffColors),
                    }}
                  >
                    {lv}
                  </i>
                  {DIFF_LEVEL_LABELS[lv]}
                </span>
                <b>{counts[i]}문항</b>
              </li>
            ))}
          </ul>
          {corrections.length > 0 && (
            <div className={b.corrBox}>
              <p>✎ 선생님 난이도 보정 {corrections.length}건 반영됨</p>
              <div>
                {corrections.map((q) => (
                  <span key={q.no}>
                    <b>{q.no}번</b> <s>{q.aiDiff ?? "–"}</s> →{" "}
                    <strong>{q.diff ?? "–"}</strong>
                  </span>
                ))}
              </div>
              <small>
                AI 원본 난이도를 선생님이 직접 교정한 문항입니다. 종합 난이도는
                교정값 기준으로 재계산됩니다.
              </small>
            </div>
          )}
          <p className={b.dialogFoot}>
            평균 2.5점 미만은 평이한 시험(Lv 1~2), 3.5점 이상은 변별력이 높은
            시험(Lv 4~5)으로 봅니다. 4·5단계 문항 비율이 높을수록 상위권 변별
            의도가 강한 시험입니다.
          </p>
          <div className={b.dialogActions}>
            <button
              type="button"
              className={w.outlineButton}
              onClick={() => dialog.current?.close()}
            >
              닫기
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

/* ───────────── 학교 공지 지표 — ExamStatsPanel ───────────── */

type Stats = {
  subjectAverage: string;
  examinees: string;
  standardDeviation: string;
  A: string;
  B: string;
  C: string;
  D: string;
  E: string;
  source: string;
};
const EMPTY: Stats = {
  subjectAverage: "",
  examinees: "",
  standardDeviation: "",
  A: "",
  B: "",
  C: "",
  D: "",
  E: "",
  source: "",
};
const GRADES = ["A", "B", "C", "D", "E"] as const;
const text = (v: number | null | undefined) => (v == null ? "" : String(v));
const toNum = (v: string) => {
  if (!v.trim()) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
function draftOf(stats: ExamStats | null): Stats {
  if (!stats) return EMPTY;
  return {
    subjectAverage: text(stats.subjectAverage),
    examinees: text(stats.examinees),
    standardDeviation: text(stats.standardDeviation),
    A: text(stats.achievement?.A),
    B: text(stats.achievement?.B),
    C: text(stats.achievement?.C),
    D: text(stats.achievement?.D),
    E: text(stats.achievement?.E),
    source: stats.source ?? "",
  };
}
/** 입력 칸 → 저장 값. 칸의 범위 밖 값은 readExamStats 가 버린다(입력자 · 시각은 서버가 찍는다) */
function statsOf(d: Stats): ExamStats | null {
  return toStoredExamStats(
    readExamStats({
      subjectAverage: toNum(d.subjectAverage),
      examinees: toNum(d.examinees),
      standardDeviation: toNum(d.standardDeviation),
      achievement: Object.fromEntries(GRADES.map((g) => [g, toNum(d[g])])),
      source: d.source.trim() || null,
    }),
  );
}

/** 학교 공지 지표의 막대 표지 — 본문 열기 줄과 머리 단추가 같이 쓴다 */
export function SchoolStatsIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 3v18h18M8 17v-5m5 5V8m5 9v-3" />
    </svg>
  );
}

export function SchoolStats({
  stats,
  onSave,
  startEditing = false,
  onClose,
  returnFocus,
}: {
  stats: ExamStats | null;
  /** 저장 · 지우기(null). 실패하면 문장을 던진다 — 창은 열린 채 남는다 */
  onSave: (next: ExamStats | null) => Promise<void>;
  /**
   * 머리의 [학교 공지 지표 입력]으로 열 때(원장님 2026-12-13 — 본문 위 한 줄을 걷고 «문제 추출로 열기» 옆으로).
   * 입력 창으로 바로 열리고, 값이 없을 때 본문의 열기 줄은 그리지 않는다.
   */
  startEditing?: boolean;
  /** 입력 창이 닫힐 때(저장 · 취소 · Esc) — 머리 단추로 연 쪽이 자리를 걷는다 */
  onClose?: () => void;
  /** 머리 단추로 열 때 그 단추 — 창이 닫히면 초점이 돌아간다(없으면 본문의 [수정]) */
  returnFocus?: RefObject<HTMLButtonElement | null>;
}) {
  const [draft, setDraft] = useState<Stats>(() =>
    startEditing ? draftOf(stats) : EMPTY,
  );
  const [editing, setEditingState] = useState(startEditing);
  const setEditing = (next: boolean) => {
    setEditingState(next);
    if (!next) onClose?.();
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const linkRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const formId = useId();
  // 창의 틀(PickerDialog)은 열 때 머리 단추에 초점을 둔다 — 부모의 효과가 뒤에 돌아 첫 칸으로 옮긴다
  useEffect(() => {
    if (editing) firstRef.current?.focus();
  }, [editing]);
  const open = () => {
    setDraft(draftOf(stats));
    setError(null);
    setEditing(true);
  };
  const close = () => {
    if (!busy) setEditing(false);
  };
  const num = (v: string) => v.replace(/[^0-9.]/g, "");
  const save = async (next: ExamStats | null) => {
    setBusy(true);
    setError(null);
    try {
      await onSave(next);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  let dialog: ReactNode = null;
  if (editing) {
    const ach = GRADES.map((g) => draft[g])
      .filter(Boolean)
      .map(Number);
    const achSum = ach.length ? round1(ach.reduce((a, v) => a + v, 0)) : null;
    const field = (
      label: string,
      key: "subjectAverage" | "examinees" | "standardDeviation",
      unit: string,
      ph: string,
      first = false,
    ) => (
      <label className={b.statField}>
        <span>{label}</span>
        <input
          ref={first ? firstRef : undefined}
          inputMode="decimal"
          aria-label={label}
          data-size={key}
          value={draft[key]}
          placeholder={ph}
          onChange={(e) => setDraft({ ...draft, [key]: num(e.target.value) })}
        />
        {unit && <small>{unit}</small>}
      </label>
    );
    dialog = (
      <div className={b.statsDialogWidth}>
        <PickerDialog
          title="학교 공지 지표 입력"
          size="fit"
          phone="fit"
          cancelLabel="취소"
          doneLabel={busy ? "저장 중…" : "저장"}
          doneDisabled={busy}
          doneForm={formId}
          returnFocus={
            startEditing && returnFocus
              ? returnFocus
              : stats
                ? editRef
                : linkRef
          }
          onCancel={close}
          onClose={close}
        >
          <form
            id={formId}
            className={b.statsForm}
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) void save(statsOf(draft));
            }}
          >
            <p className={b.small}>
              학교가 공지한 값만 적고, 모르는 항목은 비워 둡니다.
            </p>
            <div className={b.statRow}>
              {field("과목평균", "subjectAverage", "점", "73.4", true)}
              {field("응시자 수", "examinees", "명", "188")}
              {field("표준편차", "standardDeviation", "", "15.2")}
            </div>
            <div role="group" aria-labelledby={`${formId}-ach`}>
              <p id={`${formId}-ach`} className={b.statLegend}>
                성취도 분포
                {achSum !== null && (
                  <span
                    className={
                      Math.abs(achSum - 100) > 3 ? b.warnText : b.mutedText
                    }
                  >
                    {" "}
                    합 {achSum}%
                    {Math.abs(achSum - 100) > 3 && " — 확인해 보세요"}
                  </span>
                )}
              </p>
              <div className={b.statRow}>
                {GRADES.map((g) => (
                  <label key={g} className={b.statField}>
                    <span>{g}</span>
                    <input
                      inputMode="decimal"
                      aria-label={`성취도 ${g} 비율`}
                      data-size="grade"
                      value={draft[g]}
                      onChange={(e) =>
                        setDraft({ ...draft, [g]: num(e.target.value) })
                      }
                    />
                    <small>%</small>
                  </label>
                ))}
              </div>
            </div>
            <label className={b.statField}>
              <span>출처</span>
              <input
                aria-label="출처"
                data-size="source"
                value={draft.source}
                placeholder="학교 공지 / 성적표"
                maxLength={60}
                onChange={(e) => setDraft({ ...draft, source: e.target.value })}
              />
            </label>
            {error && (
              <p className={b.warnText} role="alert">
                {error}
              </p>
            )}
            {stats && (
              <div className={b.statActions}>
                <button
                  type="button"
                  className={`${b.mini} ${b.textLink}`}
                  disabled={busy}
                  onClick={() => void save(null)}
                >
                  지우기
                </button>
              </div>
            )}
          </form>
        </PickerDialog>
      </div>
    );
  }

  if (!stats) {
    if (onClose) return dialog;
    return (
      <>
        <button
          ref={linkRef}
          type="button"
          className={`${b.mini} ${b.statsLink}`}
          onClick={open}
        >
          <SchoolStatsIcon />
          학교 공지 지표 입력 (과목평균·성취도 분포)
        </button>
        {dialog}
      </>
    );
  }

  const attribution = examStatsAttribution(stats);
  const achieved = hasAchievement(stats)
    ? GRADES.filter((g) => stats.achievement![g] !== null)
    : [];
  const total = achievementSum(stats);
  return (
    <>
      <section className={b.statsBox} aria-label="학교 공지 지표">
        <div className={b.statsHead}>
          <strong>학교 공지 지표</strong>
          <button
            ref={editRef}
            type="button"
            className={`${b.mini} ${b.iconBtn}`}
            aria-label="수정"
            onClick={open}
          >
            <Icon name="edit" size={15} />
          </button>
        </div>
        <dl className={b.statValues}>
          {stats.subjectAverage !== null && (
            <div>
              <dt>과목평균</dt>
              <dd>
                {stats.subjectAverage}
                <small>점</small>
              </dd>
            </div>
          )}
          {stats.examinees !== null && (
            <div>
              <dt>응시자</dt>
              <dd>
                {stats.examinees}
                <small>명</small>
              </dd>
            </div>
          )}
          {stats.standardDeviation !== null && (
            <div>
              <dt>표준편차</dt>
              <dd>{stats.standardDeviation}</dd>
            </div>
          )}
        </dl>
        {achieved.length > 0 && (
          <div
            className={b.achRow}
            title={total !== null ? `합 ${total}%` : undefined}
          >
            {achieved.map((g) => (
              <span key={g}>
                <small>{g}</small>
                {stats.achievement![g]}%
              </span>
            ))}
          </div>
        )}
        {attribution && <p className={b.attribution}>{attribution}</p>}
      </section>
      {dialog}
    </>
  );
}

/* ───────────── 기본 분석 ① 신뢰도 줄 ───────────── */

function ConfidenceRow({ qs }: { qs: readonly AQ[] }) {
  const avg = avgConfidence(qs);
  const tone = confTone(avg);
  return (
    <section className={b.confBox}>
      <div className={b.confRow}>
        <span>AI 분석 신뢰도</span>
        {/* «?» 창에는 도움말 글 대신 신뢰도 구간 막대(원장님 2026-12-08 «? 눌렀을 때 오버레이 창에서 도움말 대신 신뢰도 구간 막대») */}
        <Help title="AI 분석 신뢰도" heading="AI 분석 신뢰도 구간">
          <ConfidenceBands qs={qs} />
        </Help>
        <b className={b.confValue} data-tone={tone}>
          {avg}%
        </b>
        <span className={b.confMsg}>
          {tone === "high"
            ? "분석 결과를 신뢰할 수 있습니다."
            : tone === "mid"
              ? "대부분 신뢰할 수 있습니다."
              : "일부 문항의 정확도가 낮습니다."}
        </span>
      </div>
    </section>
  );
}

/**
 * 신뢰도 구간 — 막대 하나에 구간 셋, 이 시험지의 자리 표지, 구간마다 까닭 · 신뢰 정도 · 이 시험지 문항 수
 * (원장님 2026-12-08 «신뢰도 막대 구간을 넣고, 이 시험지의 신뢰도가 어디인지 막대에서 표시하고 막대별 신뢰도
 * 구간의 이유와 신뢰정도를 표현»). 구간은 지금 색 기준(90 · 70) 그대로. 막대의 칸은 같은 폭이고, 표지는
 * 제 구간 안에서 값 비율로 선다(0~70 · 70~90 · 90~100 — 높음 구간이 좁아 글이 안 들어가지 않게).
 */
const CONF_BANDS = [
  {
    tone: "low",
    range: "70% 미만",
    trust: "신뢰 낮음",
    reason:
      "글이 흐리거나 형식이 낯설거나 배점 표기가 없어 AI 가 여러 문항을 확신하지 못했습니다. 문항마다 직접 확인한 뒤 쓰세요.",
    lo: 0,
    hi: 70,
  },
  {
    tone: "mid",
    range: "70~89%",
    trust: "신뢰 보통",
    reason:
      "대부분은 판별했지만 일부 문항의 단원 · 유형 · 배점이 불확실합니다. 문항 표에서 신뢰도가 낮은 문항부터 확인하세요.",
    lo: 70,
    hi: 90,
  },
  {
    tone: "high",
    range: "90% 이상",
    trust: "신뢰 높음",
    reason:
      "글이 선명하고 출제 형식이 표준적이라 AI 가 거의 모든 문항을 확신했습니다. 정답과 대조한 정확도는 아니니 눈에 띄는 문항만 확인하세요.",
    lo: 90,
    hi: 100,
  },
] as const;

function ConfidenceBands({ qs }: { qs: readonly AQ[] }) {
  const avg = avgConfidence(qs);
  const tone = confTone(avg);
  const at = CONF_BANDS.findIndex((band) => band.tone === tone);
  const band = CONF_BANDS[at]!;
  const within = Math.min(
    1,
    Math.max(0, (avg - band.lo) / (band.hi - band.lo)),
  );
  const left = ((at + within) / CONF_BANDS.length) * 100;
  const counts = CONF_BANDS.map(
    (bd) =>
      qs.filter((q) => confTone(Math.round(q.conf * 100)) === bd.tone).length,
  );
  return (
    <div className={b.confBands}>
      <div
        className={b.confBar}
        role="img"
        aria-label={`AI 분석 신뢰도 구간 — 이 시험지 ${avg}%, ${band.trust.replace("신뢰 ", "")} 구간`}
      >
        {CONF_BANDS.map((bd) => (
          <span
            key={bd.tone}
            data-tone={bd.tone}
            data-current={bd.tone === tone || undefined}
          />
        ))}
        <span
          className={b.confMarker}
          data-conf-marker
          data-band={tone}
          style={{ left: `${left}%` }}
        >
          <b>이 시험지 {avg}%</b>
          <i aria-hidden />
        </span>
      </div>
      <ul className={b.confBandList} aria-label="신뢰도 구간별 뜻">
        {CONF_BANDS.map((bd, i) => (
          <li
            key={bd.tone}
            data-band={bd.tone}
            data-current={bd.tone === tone || undefined}
          >
            <strong>
              <i data-tone={bd.tone} />
              {bd.range} · {bd.trust}
            </strong>
            <p>{bd.reason}</p>
            <small>이 시험지 {counts[i]}문항</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────── ② 난이도 / 배점 분포 — DifficultyDonutChart ───────────── */

function arcPath(
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number,
) {
  const large = a1 - a0 > 180 ? 1 : 0;
  const [ox0, oy0] = polar(cx, cy, r1, a0);
  const [ox1, oy1] = polar(cx, cy, r1, a1);
  const [ix1, iy1] = polar(cx, cy, r0, a1);
  const [ix0, iy0] = polar(cx, cy, r0, a0);
  return `M${ox0},${oy0}A${r1},${r1} 0 ${large} 0 ${ox1},${oy1}L${ix1},${iy1}A${r0},${r0} 0 ${large} 1 ${ix0},${iy0}Z`;
}

function Pie({
  data,
  label,
}: {
  data: readonly { key: string; value: number; color: string }[];
  label: string;
}) {
  const live = data.filter((d) => d.value > 0);
  const total = live.reduce((a, d) => a + d.value, 0);
  const pad = live.length > 1 ? 2 : 0;
  const span = 360 - pad * live.length;
  const starts = live.map((_, i) =>
    live.slice(0, i).reduce((a, d) => a + (d.value / total) * span + pad, 0),
  );
  return (
    <svg className={b.pie} viewBox="0 0 220 220" role="img" aria-label={label}>
      {live.map((d, i) => (
        <path
          key={d.key}
          d={arcPath(
            110,
            110,
            55,
            85,
            starts[i],
            starts[i] + (d.value / total) * span,
          )}
          fill={d.color}
        />
      ))}
    </svg>
  );
}

function DifficultyDonut({
  qs,
  showPoints,
}: {
  qs: readonly AQ[];
  /** 배점 신뢰 조건을 지났나 — 못 지나면 배점 분포를 숨긴다(원본은 `pointsData` 를 넘기지 않는다) */
  showPoints: boolean;
}) {
  const [picked, setMode] = useState<"difficulty" | "points">("difficulty");
  const mode = showPoints ? picked : "difficulty";
  const { diffColors } = useExamSubject();
  const diff = LEVELS.map((lv) => {
    const count = qs.filter((q) => q.diff === lv).length;
    return {
      key: String(lv),
      lv,
      count,
      color: diffColors[lv],
      pct: Math.round((count / qs.length) * 100),
    };
  });
  const fmts = FORMATS.map((f) => {
    const list = qs.filter((q) => q.format === f.key);
    const total = sum(list.map((q) => q.points));
    return {
      ...f,
      count: list.length,
      total,
      avg: list.length ? round1(total / list.length) : 0,
    };
  });
  const totalPts = sum(fmts.map((f) => f.total));
  return (
    <section
      className={b.card}
      aria-label={mode === "difficulty" ? "난이도 분포" : "배점 분포"}
    >
      <div className={b.chartHead}>
        <h3>{mode === "difficulty" ? "난이도 분포" : "배점 분포"}</h3>
        <span className={b.pill}>
          {mode === "difficulty" ? `총 ${qs.length}문항` : `총 ${totalPts}점`}
        </span>
        {showPoints && (
          <Seg
            label="분포 기준"
            items={[
              ["difficulty", "난이도"],
              ["points", "배점"],
            ]}
            value={mode}
            onChange={setMode}
          />
        )}
      </div>
      <div className={b.chartBody}>
        <div className={b.chartArea}>
          {mode === "difficulty" ? (
            <Pie
              data={diff.map((d) => ({
                key: d.key,
                value: d.count,
                color: d.color,
              }))}
              label={`난이도 분포: ${diff.map((d) => `${d.lv}단계 ${d.count}문항`).join(", ")}`}
            />
          ) : (
            <Pie
              data={fmts.map((f) => ({
                key: f.key,
                value: f.total,
                color: f.color,
              }))}
              label={`배점 분포: ${fmts.map((f) => `${f.label} ${f.total}점`).join(", ")}`}
            />
          )}
        </div>
        <ul className={b.legend}>
          {mode === "difficulty"
            ? diff.map((d) => (
                <li key={d.key}>
                  <i style={{ background: d.color }} />
                  <span>
                    {d.lv}단계 {DIFF_SHORT[d.lv]}
                  </span>
                  <b>{d.count}</b>
                  <small>{d.pct}%</small>
                </li>
              ))
            : fmts.map((f) => (
                <li key={f.key} className={b.legendTall}>
                  <span className={b.legendLine}>
                    <i style={{ background: f.color }} />
                    <span>{f.label}</span>
                    <b>{f.count}</b>
                    <small>
                      {totalPts ? Math.round((f.total / totalPts) * 100) : 0}%
                    </small>
                  </span>
                  {f.count > 0 && (
                    <small className={b.legendSub}>
                      {f.total}점 · 평균 {f.avg}점
                    </small>
                  )}
                </li>
              ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────── ③ 능력 영역 / 유형 분포 — TypeRadarChart ───────────── */

/** 오각형 꼭짓점 이름 — 다섯 글자를 넘고 띄어쓰기가 있으면 마지막 낱말을 둘째 줄로(«중심 내용 / 파악») */
export function radarLabelLines(label: string): string[] {
  const at = label.lastIndexOf(" ");
  if (label.length <= 5 || at <= 0) return [label];
  return [label.slice(0, at), label.slice(at + 1)];
}

function AbilityRadar({ qs }: { qs: readonly AQ[] }) {
  const [mode, setMode] = useState<"ability" | "type">("ability");
  const subject = useExamSubject();
  // 문항에 있을 때만 드는 유형(영어 «듣기» — mathlab TypeRadarChart)
  const types = [
    ...subject.types,
    ...subject.extraTypes.filter((t) =>
      qs.some((q) => subject.typeKeyOf(q.type) === t.key),
    ),
  ];
  const items = (mode === "ability" ? subject.abilities : types).map((it) => ({
    ...it,
    value: qs.filter(
      (q) =>
        (mode === "ability" ? q.ability : subject.typeKeyOf(q.type)) === it.key,
    ).length,
  }));
  const total = items.reduce((a, i) => a + i.value, 0);
  const active = items.filter((i) => i.value > 0);
  const max = Math.max(...active.map((i) => i.value), 1);
  const [cx, cy, R] = [130, 110, 71];
  const angle = (i: number) => 90 - (i * 360) / active.length;
  const ring = (f: number) =>
    active
      .map((_, i) => polar(cx, cy, R * f, angle(i)))
      .map(([x, y]) => `${x},${y}`)
      .join(" ");
  return (
    <section
      className={b.card}
      aria-label={mode === "ability" ? "능력 영역 분포" : "유형 분포"}
    >
      <div className={b.chartHead}>
        <h3>{mode === "ability" ? "능력 영역 분포" : "유형 분포"}</h3>
        <span className={b.headGap} />
        <Seg
          label="분포 기준"
          items={[
            ["ability", "능력"],
            ["type", "유형"],
          ]}
          value={mode}
          onChange={setMode}
        />
      </div>
      <div className={b.chartBody}>
        <div className={b.chartArea}>
          {active.length >= 3 ? (
            <svg
              className={b.radar}
              viewBox="0 0 260 220"
              role="img"
              aria-label={`${mode === "ability" ? "능력 영역" : "유형"} 분포: ${items.map((i) => `${i.label} ${i.value}문항`).join(", ")}`}
            >
              <polygon
                points={ring(1)}
                fill="var(--learn-bg)"
                stroke="var(--learn-track)"
                strokeDasharray="3 3"
              />
              {[0.75, 0.5, 0.25].map((f) => (
                <polygon
                  key={f}
                  points={ring(f)}
                  fill="none"
                  stroke="var(--learn-track)"
                  strokeDasharray="3 3"
                />
              ))}
              {active.map((_, i) => {
                const [x, y] = polar(cx, cy, R, angle(i));
                return (
                  <line
                    key={i}
                    x1={cx}
                    y1={cy}
                    x2={x}
                    y2={y}
                    stroke="var(--learn-track)"
                    strokeDasharray="3 3"
                  />
                );
              })}
              <polygon
                points={active
                  .map((it, i) => polar(cx, cy, (R * it.value) / max, angle(i)))
                  .map(([x, y]) => `${x},${y}`)
                  .join(" ")}
                fill="var(--learn-accent)"
                fillOpacity={0.14}
                stroke="var(--learn-accent)"
                strokeWidth={2}
              />
              {/* 꼭짓점 점은 그 능력의 고정 색(H1 — 범례 점과 같은 색) */}
              {active.map((it, i) => {
                const [x, y] = polar(cx, cy, (R * it.value) / max, angle(i));
                return (
                  <circle
                    key={it.key}
                    cx={x}
                    cy={y}
                    r={4}
                    fill={it.color}
                    stroke="var(--learn-surface)"
                    strokeWidth={1.5}
                  />
                );
              })}
              {active.map((it, i) => {
                // 꼭짓점 이름은 꼭짓점 «바깥» 쪽으로 붙인다 — 가운데 맞춤이면 긴 이름(«중심 내용 파악»)이 오각형 안으로 파고든다(원장님 2026-12-08)
                const [x, y] = polar(cx, cy, R + 10, angle(i));
                const dx = x - cx;
                const dy = y - cy;
                const anchor = dx > 4 ? "start" : dx < -4 ? "end" : "middle";
                const lines = radarLabelLines(it.label);
                const lineH = 14;
                // 위 꼭짓점은 글의 아래가, 아래 꼭짓점은 글의 위가 꼭짓점에 닿게 · 옆은 가운데
                const top =
                  dy < -R * 0.6
                    ? y - (lines.length - 1) * lineH - 4
                    : dy > R * 0.6
                      ? y + 10
                      : y - ((lines.length - 1) * lineH) / 2;
                return (
                  <text
                    key={it.key}
                    x={x}
                    y={top}
                    textAnchor={anchor}
                    dominantBaseline="central"
                    className={b.radarLabel}
                  >
                    {lines.map((line, j) => (
                      <tspan key={j} x={x} dy={j === 0 ? 0 : lineH}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                );
              })}
            </svg>
          ) : (
            <div className={b.typeBars}>
              {active.length === 0 ? (
                <p className={b.small}>데이터가 없습니다</p>
              ) : (
                active.map((it) => {
                  const pct = total ? Math.round((it.value / total) * 100) : 0;
                  return (
                    <div key={it.key}>
                      <span className={b.typeBarHead}>
                        <span>{it.label}</span>
                        <b>
                          {it.value}문항 ({pct}%)
                        </b>
                      </span>
                      <span className={b.typeTrack}>
                        <i
                          style={{
                            width: `${pct}%`,
                            background: it.color,
                          }}
                        />
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
        <ul className={`${b.legend} ${b.legendWide}`}>
          {items.map((it) => (
            <li key={it.key}>
              <i style={{ background: it.color }} />
              <span>{it.label}</span>
              <b>{it.value}</b>
              <small>{total ? Math.round((it.value / total) * 100) : 0}%</small>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────── ④ 단원별 출제현황 — TopicSection ───────────── */

function TopicSection({ qs }: { qs: readonly AQ[] }) {
  const groups = useMemo(() => {
    const map = new Map<
      string,
      {
        count: number;
        pts: number;
        minors: Map<string, { count: number; pts: number }>;
      }
    >();
    for (const q of qs) {
      const mid = middleOf(q.topic);
      const minor = q.topic.split(" > ")[2] ?? "";
      const g = map.get(mid) ?? { count: 0, pts: 0, minors: new Map() };
      g.count += 1;
      g.pts += q.points;
      if (minor) {
        const m = g.minors.get(minor) ?? { count: 0, pts: 0 };
        g.minors.set(minor, { count: m.count + 1, pts: m.pts + q.points });
      }
      map.set(mid, g);
    }
    return [...map.entries()]
      .map(([full, g]) => ({
        full,
        name: lastOf(full),
        count: g.count,
        pts: round1(g.pts),
        minors: [...g.minors.entries()].map(([n, m]) => ({
          name: n,
          count: m.count,
          pts: round1(m.pts),
        })),
      }))
      .sort((a, z) => z.count - a.count);
  }, [qs]);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const max = Math.max(...groups.map((g) => g.count), 1);
  const toggle = (k: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  return (
    <section className={b.card} aria-label="단원별 출제현황">
      <div className={b.cardHead}>
        <h3>단원별 출제현황</h3>
        <span className={b.cardSub}>
          {groups.length}개 중단원 · {qs.length}문항
        </span>
      </div>
      <ul className={b.topics}>
        {groups.map((g, i) => {
          const color = CHART_COLORS[i % CHART_COLORS.length];
          const isOpen = open.has(g.full);
          return (
            <li key={g.full}>
              <div className={b.topicRow}>
                <button
                  type="button"
                  className={`${b.mini} ${b.topicToggle}`}
                  aria-expanded={isOpen}
                  onClick={() => toggle(g.full)}
                >
                  <span className={b.chevRight} data-open={isOpen || undefined}>
                    <Icon name="chevron" size={14} />
                  </span>
                  <span>{g.name}</span>
                </button>
                <span className={b.topicTrack}>
                  <span
                    style={{
                      width: `${Math.max((g.count / max) * 100, 12)}%`,
                      background: color,
                    }}
                  >
                    {g.count}문항
                  </span>
                </span>
                <span className={b.topicPts}>{g.pts}점</span>
              </div>
              {isOpen && (
                <ul className={b.minors}>
                  {g.minors.map((m) => (
                    <li key={m.name}>
                      <i />
                      <span>{m.name}</span>
                      <small>{m.count}문항</small>
                      <small>{m.pts}점</small>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <div className={b.rightAlign}>
        <button
          type="button"
          className={`${b.mini} ${b.textLink}`}
          onClick={() =>
            setOpen(
              open.size > 0 ? new Set() : new Set(groups.map((g) => g.full)),
            )
          }
        >
          {open.size > 0 ? "모두 접기" : "모두 펼치기"}
        </button>
      </div>
    </section>
  );
}

/* ───────────── ⑤ 서술형 문항 집중 분석 — EssayAnalysisSection ───────────── */

const ESSAY_LABELS: Record<Level, string> = {
  1: "1(기본)",
  2: "2(표준)",
  3: "3(응용)",
  4: "4(심화)",
  5: "5(최고)",
};

function EssaySection({
  qs,
  extra,
}: {
  qs: readonly AQ[];
  /** 과목 화면이 더하는 서술형 목록(영어 — 세부 유형 · 조건 · 배점) */
  extra?: ReactNode;
}) {
  const subject = useExamSubject();
  const essays = qs.filter((q) => q.format === "essay");
  if (essays.length === 0) return null;
  const totalPts = sum(qs.map((q) => q.points));
  const ePts = sum(essays.map((q) => q.points));
  const ptsPct = totalPts ? Math.round((ePts / totalPts) * 100) : 0;
  const known = essays.flatMap((q) => (q.diff === null ? [] : [q.diff]));
  const avgLv = known.length
    ? known.reduce((a, lv) => a + lv, 0) / known.length
    : 0;
  const avgKey: Level =
    avgLv >= 4.5
      ? 5
      : avgLv >= 3.5
        ? 4
        : avgLv >= 2.5
          ? 3
          : avgLv >= 1.5
            ? 2
            : 1;
  const dist = LEVELS.map((lv) => ({
    lv,
    count: essays.filter((q) => q.diff === lv).length,
  })).filter((d) => d.count > 0);
  const maxD = Math.max(...dist.map((d) => d.count), 1);
  const topicMap = new Map<string, { count: number; pts: number }>();
  for (const q of essays) {
    const k = lastOf(q.topic);
    const t = topicMap.get(k) ?? { count: 0, pts: 0 };
    topicMap.set(k, { count: t.count + 1, pts: t.pts + q.points });
  }
  const topics = [...topicMap.entries()]
    .map(([name, t]) => ({ name, ...t }))
    .sort((a, z) => z.count - a.count);
  const stats = [
    [
      "문항 수",
      `${essays.length}문항`,
      `전체의 ${Math.round((essays.length / qs.length) * 100)}%`,
      undefined,
    ],
    ["총 배점", `${ePts}점`, `전체의 ${ptsPct}%`, undefined],
    [
      "평균 난이도",
      known.length ? ESSAY_LABELS[avgKey] : "–",
      subject.essayAverageNote,
      undefined,
    ],
    [
      "문항당 배점",
      `${(ePts / essays.length).toFixed(1)}점`,
      "평균",
      undefined,
    ],
  ] as const;
  return (
    <section
      className={`${b.card} ${b.essay}`}
      aria-label="서술형 문항 집중 분석"
    >
      <div className={b.essayHead}>
        <span className={b.essayTitle}>
          <h3>서술형 문항 집중 분석</h3>
        </span>
        <span className={b.essayBadge}>배점 가중치 {ptsPct}%</span>
      </div>
      <div className={b.essayStats}>
        {stats.map(([label, value, subText, color]) => (
          <div key={label}>
            <small>{label}</small>
            <b style={color ? { color } : undefined}>{value}</b>
            <small>{subText}</small>
          </div>
        ))}
      </div>
      <div className={b.essayGrid}>
        <div className={b.essayBox}>
          <h4>난이도 분포</h4>
          {dist.map((d) => (
            <div key={d.lv} className={b.essayBarRow}>
              <span>{ESSAY_LABELS[d.lv]}</span>
              <span className={b.essayTrack}>
                <i
                  style={{
                    width: `${Math.max((d.count / maxD) * 100, 18)}%`,
                    background: subject.diffColors[d.lv],
                    color: diffInk(d.lv, subject.diffColors),
                  }}
                >
                  {d.count}
                </i>
              </span>
              <small>{Math.round((d.count / essays.length) * 100)}%</small>
            </div>
          ))}
        </div>
        <div className={b.essayBox}>
          <h4>단원별 출제 현황</h4>
          <ol className={b.essayTopics}>
            {topics.map((t, i) => (
              <li key={t.name}>
                <i>{i + 1}</i>
                <span>{t.name}</span>
                <small>{t.count}문항</small>
                <small>{round1(t.pts)}점</small>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {extra}
      <p className={b.essayNote}>{subject.essayNote(ptsPct)}</p>
    </section>
  );
}

/* ───────────── ⑥ 문항별 배점 — QuestionPointsChart ───────────── */

function niceTicks(max: number) {
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((s) => s * mag >= raw) ?? 10) * mag;
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) =>
    round1(i * step),
  );
}

function PointsChart({ qs }: { qs: readonly AQ[] }) {
  const { diffColors } = useExamSubject();
  // 원본(recharts ResponsiveContainer height=260)처럼 높이 · 글자는 그대로 두고 옆으로만 늘린다
  const boxRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(960);
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) =>
      setW(Math.max(320, Math.round(e.contentRect.width))),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const data = qs.map((q, i) => ({
    name: Number.isNaN(parseInt(q.no, 10))
      ? String(i + 1)
      : String(parseInt(q.no, 10)),
    points: q.points,
    lv: q.diff,
    color: q.diff === null ? "var(--learn-track)" : diffColors[q.diff],
  }));
  const maxPts = Math.max(...data.map((d) => d.points), 4);
  const top = Math.ceil(maxPts * 1.15);
  const ticks = niceTicks(top);
  const H = 260;
  const [x0, x1, y0, y1] = [60, W - 35 - 60, 8, H - 4 - 30];
  const band = (x1 - x0) / data.length;
  const xAt = (i: number) => x0 + band * (i + 0.5);
  const yPts = (v: number) => y1 - (v / top) * (y1 - y0);
  const yLv = (v: number) => y1 - ((v - 0.5) / 5) * (y1 - y0);
  const barW = data.length > 25 ? 12 : 20;

  // 원본의 AI 코멘트 · 배점-난이도 갭 분석 계산 그대로
  const avgByLv = LEVELS.map((lv) => {
    const list = data.filter((d) => d.lv === lv);
    return list.length
      ? list.reduce((a, d) => a + d.points, 0) / list.length
      : 0;
  });
  const gaps = data
    .flatMap((d) => (d.lv === null ? [] : [{ ...d, lv: d.lv }]))
    .map((d) => {
      const expected = avgByLv[d.lv - 1] || 3;
      const gap = d.points - expected;
      return { ...d, gap, ratio: expected > 0 ? Math.abs(gap) / expected : 0 };
    })
    .filter((d) => d.ratio > 0.3)
    .sort((a, z) => Math.abs(z.gap) - Math.abs(a.gap))
    .slice(0, 5);
  const totalPts = data.reduce((a, d) => a + d.points, 0);
  const avgPts = totalPts / data.length;
  const maxItem = data.reduce((m, d) => (d.points > m.points ? d : m), data[0]);
  const minItem = data.reduce((m, d) => (d.points < m.points ? d : m), data[0]);
  const over = gaps.filter((g) => g.gap > 0);
  const under = gaps.filter((g) => g.gap <= 0);
  let comment: string;
  if (maxItem.points - minItem.points <= 2) {
    comment = `문항당 평균 ${avgPts.toFixed(1)}점으로 배점이 균일하게 분포되어 있어 한 문항의 실수가 미치는 영향이 일정합니다.`;
  } else if (maxItem.points >= avgPts * 2) {
    comment = `${maxItem.name}번 문항(${maxItem.points}점)이 평균(${avgPts.toFixed(1)}점)의 2배 이상으로 고배점 문항입니다. ${under.length > 0 ? `난이도 대비 배점이 높은 문항이 ${over.length}개 있어 전략적 접근이 가능합니다.` : ""}`;
  } else {
    comment = `배점 범위 ${minItem.points}~${maxItem.points}점, 평균 ${avgPts.toFixed(1)}점입니다. ${gaps.length > 0 ? `배점-난이도 격차가 큰 문항이 ${gaps.length}개 발견되어 전략적 시간 배분이 중요합니다.` : ""}`;
  }

  const bar = (i: number, v: number) => {
    const x = xAt(i) - barW / 2;
    const y = yPts(v);
    const r = Math.min(3, y1 - y);
    return `M${x},${y1}V${y + r}Q${x},${y} ${x + r},${y}H${x + barW - r}Q${x + barW},${y} ${x + barW},${y + r}V${y1}Z`;
  };
  return (
    <section className={b.card} aria-label="문항별 배점">
      <div className={b.chartHead}>
        <h3>문항별 배점</h3>
      </div>
      <div className={b.pointsLegend}>
        {LEVELS.map((lv) => (
          <span key={lv}>
            <i style={{ background: diffColors[lv] }} />
            {lv}
          </span>
        ))}
        <span>
          <i className={b.lineKey} />
          난이도
        </span>
      </div>
      <div ref={boxRef}>
        <svg
          className={b.pointsSvg}
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`문항별 배점과 난이도: ${data.map((d) => `${d.name}번 ${d.points}점 ${d.lv === null ? "난이도 미판독" : `${d.lv}단계`}`).join(", ")}`}
        >
          {ticks.map((t) => (
            <line
              key={`g${t}`}
              x1={x0}
              x2={x1}
              y1={yPts(t)}
              y2={yPts(t)}
              stroke="var(--learn-neutral)"
              strokeDasharray="3 3"
            />
          ))}
          {LEVELS.map((lv) => (
            <line
              key={`r${lv}`}
              x1={x0}
              x2={x1}
              y1={yLv(lv)}
              y2={yLv(lv)}
              stroke="var(--learn-track)"
              strokeDasharray="4 4"
            />
          ))}
          {ticks.map((t) => (
            <text
              key={`t${t}`}
              x={x0 - 8}
              y={yPts(t)}
              textAnchor="end"
              dominantBaseline="central"
              className={b.axisText}
            >
              {t}
            </text>
          ))}
          {LEVELS.map((lv) => (
            <text
              key={`l${lv}`}
              x={x1 + 8}
              y={yLv(lv)}
              dominantBaseline="central"
              className={b.axisTextSm}
            >
              {lv}
            </text>
          ))}
          <text x={x0 + 10} y={y0 + 4} className={b.axisTextSm}>
            배점
          </text>
          {data.map((d, i) => (
            <path
              key={`b${i}`}
              d={bar(i, d.points)}
              fill={d.color}
              fillOpacity={0.85}
            />
          ))}
          <line x1={x0} x2={x1} y1={y1} y2={y1} stroke="var(--learn-track)" />
          {data.map((d, i) => (
            <text
              key={`x${i}`}
              x={xAt(i)}
              y={y1 + 16}
              textAnchor="middle"
              className={b.axisText}
            >
              {d.name}
            </text>
          ))}
          <path
            d={monotonePath(
              data.flatMap((d, i) =>
                d.lv === null ? [] : [[xAt(i), yLv(d.lv)] as const],
              ),
            )}
            fill="none"
            stroke="var(--learn-ink)"
            strokeWidth={2}
          />
          {data.map((d, i) =>
            d.lv === null ? null : (
              <circle
                key={`d${i}`}
                cx={xAt(i)}
                cy={yLv(d.lv)}
                r={3}
                fill="var(--learn-ink)"
                stroke="var(--learn-surface)"
                strokeWidth={2}
              />
            ),
          )}
        </svg>
      </div>
      <p className={b.aiComment}>
        <b>AI</b>
        {comment}
      </p>
      {gaps.length > 0 && (
        <div className={b.gapBlock}>
          <h4>
            배점-난이도 갭 분석<span>배점과 난이도 사이 격차가 큰 문항</span>
          </h4>
          <div className={b.twoCol}>
            {over.length > 0 && (
              <div>
                <p className={b.barTitle} data-tone="amber">
                  난이도 대비 배점 높음
                </p>
                {over.map((g, k) => (
                  <div key={k} className={b.qCard}>
                    <span className={b.qCardTop}>
                      <b>{g.name}번</b>
                      <span>
                        {g.points}점<i data-tone="amber">+{g.gap.toFixed(1)}</i>
                      </span>
                    </span>
                    <small>
                      {g.lv} 난이도에 비해 배점이 높아 쉽게 점수를 얻을 수
                      있습니다
                    </small>
                  </div>
                ))}
              </div>
            )}
            {under.length > 0 && (
              <div>
                <p className={b.barTitle} data-tone="accent">
                  배점 대비 난이도 높음
                </p>
                {under.map((g, k) => (
                  <div key={k} className={b.qCard}>
                    <span className={b.qCardTop}>
                      <b>{g.name}번</b>
                      <span>
                        {g.points}점<i data-tone="accent">{g.gap.toFixed(1)}</i>
                      </span>
                    </span>
                    <small>
                      {g.lv} 난이도인데 배점이 낮아 노력 대비 점수 효율이
                      낮습니다
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* ───────────── ⑦ 변별력 분석 — DiscriminationSection ───────────── */

const GRADE_INFO = {
  excellent: {
    label: "우수",
    color: "var(--learn-done)",
    bg: "var(--learn-done-bg)",
    border: "var(--learn-track)",
    text: "적절한 난이도와 높은 배점으로 실력 차이가 잘 드러납니다",
  },
  good: {
    label: "양호",
    color: "var(--learn-accent)",
    bg: "var(--learn-soft)",
    border: "var(--learn-track)",
    text: "적절한 난이도로 우리 아이 실력을 잘 평가할 수 있습니다",
  },
  fair: {
    label: "보통",
    color: "var(--learn-muted)",
    bg: "var(--learn-neutral)",
    border: "var(--learn-track)",
    text: "배점이 낮아 점수 차이에 큰 영향이 없습니다",
  },
  poor: {
    label: "주의",
    color: "var(--learn-warning)",
    bg: "var(--learn-warning-bg)",
    border: "var(--learn-track)",
    text: "쉬운 문항으로 실력 차이가 잘 드러나지 않습니다",
  },
} as const;
type Grade = keyof typeof GRADE_INFO;
const gradeOf = (n: number): Grade =>
  n >= 80 ? "excellent" : n >= 60 ? "good" : n >= 40 ? "fair" : "poor";
function discScore(q: AQ) {
  const p = q.points || 3;
  // 원본: 못 읽은 난이도는 0.5
  const mult =
    q.diff === null ? 0.5 : { 1: 0.3, 2: 0.5, 3: 0.65, 4: 0.8, 5: 1.0 }[q.diff];
  const essay = q.format === "essay" ? 1.2 : 1;
  const easyHigh = q.diff !== null && q.diff <= 2 && p >= 5 ? 0.7 : 1;
  const hardFit = q.diff !== null && q.diff >= 4 && p >= 4 ? 1.15 : 1;
  return Math.min(
    100,
    Math.max(
      0,
      Math.round(((p * mult) / 10) * 100 * essay * easyHigh * hardFit),
    ),
  );
}

function DiscriminationSection({ qs }: { qs: readonly AQ[] }) {
  const scored = qs.map((q) => ({
    q,
    score: discScore(q),
    grade: gradeOf(discScore(q)),
  }));
  const avg = Math.round(
    scored.reduce((a, s) => a + s.score, 0) / scored.length,
  );
  const overall = GRADE_INFO[gradeOf(avg)];
  const sorted = [...scored].sort((a, z) => z.score - a.score);
  const list = (items: typeof scored) =>
    items.map(({ q, grade }) => (
      <div key={q.no} className={b.qCard}>
        <span className={b.qCardTop}>
          <b>{q.no}번</b>
          <span>
            {q.points}점
            <i
              style={{
                background: GRADE_INFO[grade].bg,
                color: GRADE_INFO[grade].color,
              }}
            >
              {GRADE_INFO[grade].label}
            </i>
          </span>
        </span>
        <small>{GRADE_INFO[grade].text}</small>
      </div>
    ));
  return (
    <section className={b.card} aria-label="변별력 분석">
      <div className={b.discHead}>
        <span>
          <h3>변별력 분석</h3>
          <Help title="변별력">
            <p>
              <strong>변별력이란?</strong>
            </p>
            <p>
              시험이 실력에 따라 점수 차이를 잘 만들어내는 정도입니다. 적절한
              난이도의 문항이 많을수록 높습니다.
            </p>
          </Help>
        </span>
        <p className={b.small}>
          시험 문항이 아이의 실력을 얼마나 정확하게 반영하는지 평가합니다
        </p>
      </div>
      <div className={b.discBanner} style={{ borderColor: overall.border }}>
        <i style={{ background: overall.bg, color: overall.color }}>
          {overall.label}
        </i>
        <span>
          <b>
            평균 변별력 지수:{" "}
            <span style={{ color: overall.color }}>{avg}점</span>
          </b>
          <small>{overall.text}</small>
        </span>
      </div>
      <div className={b.discGrades}>
        {(Object.keys(GRADE_INFO) as Grade[]).map((g) => {
          const n = scored.filter((s) => s.grade === g).length;
          return (
            <div key={g}>
              <i
                style={{
                  background: GRADE_INFO[g].bg,
                  color: GRADE_INFO[g].color,
                }}
              >
                {GRADE_INFO[g].label}
              </i>
              <b>
                {n}
                <small>문항</small>
              </b>
              <small>{Math.round((n / scored.length) * 100)}%</small>
            </div>
          );
        })}
      </div>
      <div className={b.twoCol}>
        <div>
          <p className={b.barTitle} data-tone="green">
            실력을 잘 반영하는 문항 (상위 5개)
          </p>
          {list(sorted.slice(0, 5))}
        </div>
        <div>
          <p className={b.barTitle} data-tone="red">
            점수 차이가 나기 어려운 문항 (하위 5개)
          </p>
          {list([...sorted].reverse().slice(0, 5))}
        </div>
      </div>
    </section>
  );
}

/* ───────────── ⑧ 문항별 분석 표 — QRow · 칸마다 고치기 ───────────── */

type Patch = (no: string, patch: Partial<AQ>) => void;

function DifficultyCell({
  q,
  onPatch,
  colored = false,
}: {
  q: AQ;
  onPatch: Patch;
  /** «AI 코멘트» 표의 칩 — 난이도 색(과목 판)으로 칠하고, 못 읽은 난이도는 «미정»(mathlab 코멘트 탭) */
  colored?: boolean;
}) {
  const { diffColors } = useExamSubject();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const paint =
    colored && q.diff !== null
      ? { background: diffColors[q.diff], color: diffInk(q.diff, diffColors) }
      : undefined;
  return (
    <div className={b.pop} ref={ref}>
      <button
        type="button"
        className={`${b.mini} ${b.diffBadge}`}
        data-colored={colored ? "" : undefined}
        data-unset={colored && q.diff === null ? "" : undefined}
        style={paint}
        aria-label={`${q.no}번 난이도 ${q.diff ?? "미판독"} — 눌러서 고치기`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {q.diff ?? (colored ? "미정" : "–")}
      </button>
      {open && (
        <div className={b.popPanel} data-row="">
          {LEVELS.map((lv) => (
            <button
              key={lv}
              type="button"
              className={`${b.mini} ${b.diffPick}`}
              aria-pressed={lv === q.diff}
              onClick={() => {
                if (lv !== q.diff)
                  onPatch(q.no, { diff: lv, aiDiff: q.aiDiff ?? q.diff });
                setOpen(false);
              }}
            >
              {lv}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function EnumCell({
  q,
  value,
  ai,
  options,
  field,
  onPatch,
}: {
  q: AQ;
  value: string;
  ai?: string;
  options: readonly ExamAxisItem[];
  field: "type" | "ability";
  onPatch: Patch;
}) {
  const subject = useExamSubject();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useOutside(open, close);
  // 옛 분석의 옛 유형 키(algebra …)는 새 영역 이름으로 읽는다
  const labelOf = (key: string) =>
    options.find((o) => o.key === key)?.label ??
    (field === "type" ? subject.typeLabelOf(key) : undefined) ??
    (key || "–");
  const edited = ai !== undefined && ai !== value;
  return (
    <div className={b.pop} ref={ref}>
      <button
        type="button"
        className={`${b.mini} ${b.enumBtn}`}
        aria-expanded={open}
        title={
          edited ? `선생님 수정 (AI 원본: ${labelOf(ai)})` : "클릭하여 수정"
        }
        onClick={() => setOpen((v) => !v)}
      >
        {labelOf(value)}
      </button>
      {edited && (
        <span className={b.editedMark} aria-label="선생님 수정">
          <Pencil size={10} />
        </span>
      )}
      {open && (
        <div className={b.popPanel} data-menu="">
          {options.map((o) => (
            <button
              key={o.key}
              type="button"
              className={`${b.mini} ${b.menuItem}`}
              aria-pressed={o.key === value}
              onClick={() => {
                if (o.key !== value)
                  onPatch(
                    q.no,
                    field === "type"
                      ? { type: o.key, aiType: q.aiType ?? q.type }
                      : {
                          ability: o.key,
                          aiAbility: q.aiAbility ?? q.ability,
                        },
                  );
                setOpen(false);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** 단원 칸 — 지금 단원 한 줄 + 연필. 고르는 일은 표 밖의 고르기 창(D-159 — 학년의 단원표가 길다) */
function TopicCell({
  q,
  canEdit,
  onEdit,
}: {
  q: AQ;
  canEdit: boolean;
  onEdit: (q: AQ, opener: HTMLButtonElement) => void;
}) {
  return (
    <div className={b.cellWithEdit}>
      <span className={b.clamp1}>{q.topic || "–"}</span>
      {canEdit && (
        <button
          type="button"
          className={`${b.mini} ${b.pencil}`}
          aria-label={`${q.no}번 단원 수정`}
          aria-haspopup="dialog"
          onClick={(e) => onEdit(q, e.currentTarget)}
        >
          <Pencil size={12} />
        </button>
      )}
    </div>
  );
}

/** 문항 단원 고르기 창 — 학년의 교육과정 표(대단원 묶음 · 소단원 줄). 고르면 바로 고치고 닫는다 */
function TopicPicker({
  q,
  groups,
  opener,
  onPatch,
  onClose,
}: {
  q: AQ;
  groups: readonly TopicGroup[];
  opener: RefObject<HTMLButtonElement | null>;
  onPatch: Patch;
  onClose: () => void;
}) {
  return (
    <PickerDialog
      title={`${q.no}번 단원 고르기`}
      onClose={onClose}
      returnFocus={opener}
    >
      <PickList>
        {groups.map((g) => (
          <PickGroup key={g.label} name={g.label}>
            {g.options.map((o) => (
              <PickOption
                key={o.value}
                pressed={o.value === q.topic}
                onPick={() => {
                  if (o.value !== q.topic) onPatch(q.no, { topic: o.value });
                  onClose();
                }}
              >
                {o.label}
              </PickOption>
            ))}
          </PickGroup>
        ))}
      </PickList>
    </PickerDialog>
  );
}

function PointsCell({
  q,
  onPatch,
  inline = false,
}: {
  q: AQ;
  onPatch: Patch;
  /** 번호 칸 안 한 줄(영어 «3번 · 3.5점») — 가운데 맞춤 대신 글줄에 붙이고 «점»을 단다 */
  inline?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const save = () => {
    const n = round1(parseFloat(value));
    if (Number.isFinite(n) && n >= 0 && n <= 100) onPatch(q.no, { points: n });
    setEditing(false);
  };
  if (editing) {
    return (
      <div className={b.editRow} data-center={inline ? undefined : ""}>
        <input
          className={b.ptsInput}
          inputMode="decimal"
          aria-label={`${q.no}번 배점`}
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^0-9.]/g, ""))}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            else if (e.key === "Escape") setEditing(false);
          }}
        />
        <button
          type="button"
          className={`${b.mini} ${b.iconBtn}`}
          data-tone="ok"
          aria-label="저장"
          onClick={save}
        >
          <Icon name="check" size={13} />
        </button>
        <button
          type="button"
          className={`${b.mini} ${b.iconBtn}`}
          aria-label="취소"
          onClick={() => setEditing(false)}
        >
          <Icon name="close" size={13} />
        </button>
      </div>
    );
  }
  return (
    <div
      className={b.cellWithEdit}
      data-center={inline ? undefined : ""}
      data-inline={inline ? "" : undefined}
    >
      <span>{q.noPoints ? "–" : `${pts(q.points)}${inline ? "점" : ""}`}</span>
      <button
        type="button"
        className={`${b.mini} ${b.pencil}`}
        aria-label={`${q.no}번 배점 수정`}
        onClick={() => {
          setValue(String(q.points));
          setEditing(true);
        }}
      >
        <Pencil size={12} />
      </button>
    </div>
  );
}

/**
 * 문항 피드백 — mathlab `QuestionFeedbackButton`(유형 고르기 → 내용(선택) → 제출). 꼴은 시안 H1 의 칸 그대로.
 * 신고 때의 문항 스냅숏을 같이 보낸다(`questionFeedbackBody`). 거절되면 서버 문장을 창 안에 보이고 다시 낼 수 있다.
 */
function FeedbackCell({
  q,
  target,
}: {
  q: AQ;
  target: QuestionFeedbackTarget;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<ExamFeedbackType | null>(null);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);
  const close = () => {
    setOpen(false);
    setPicked(null);
    setComment("");
    setError(null);
  };
  const ref = useOutside(open, close);
  // 유형을 고르면 메뉴 단추가 사라진다 — 초점을 내용 칸으로
  useEffect(() => {
    if (picked) text.current?.focus();
  }, [picked]);
  if (sent)
    return (
      <span className={b.sent}>
        <Icon name="check" size={12} />
        완료
      </span>
    );
  const submit = async () => {
    if (!picked) return;
    setSending(true);
    setError(null);
    try {
      await sendQuestionFeedback(
        questionFeedbackBody(target, q.no, picked, comment),
      );
      setSent(true);
      setOpen(false);
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : "피드백 접수에 실패했습니다",
      );
    } finally {
      setSending(false);
    }
  };
  return (
    <div className={b.pop} ref={ref}>
      <button
        type="button"
        className={`${b.mini} ${b.feedbackBtn}`}
        aria-expanded={open}
        aria-label={`${q.no}번 피드백`}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <Icon name="warning" size={12} />
        피드백
      </button>
      {open && (
        <div className={b.popPanel} data-menu="" data-end="">
          {picked ? (
            <div className={b.feedbackForm}>
              <span>
                {QUESTION_FEEDBACK_TYPES.find((f) => f.value === picked)?.label}
              </span>
              <textarea
                ref={text}
                aria-label={`${q.no}번 피드백 내용`}
                rows={3}
                maxLength={2000}
                placeholder={
                  "상세 내용 입력 (선택사항)\n예: 단원이 잘못 분류됨"
                }
                value={comment}
                disabled={sending}
                onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") close();
                }}
              />
              {error && (
                <p className={b.feedbackError} role="alert">
                  {error}
                </p>
              )}
              <button
                type="button"
                className={`${b.mini} ${b.submitBtn}`}
                disabled={sending}
                onClick={() => void submit()}
              >
                {sending ? "전송중..." : "제출"}
              </button>
            </div>
          ) : (
            QUESTION_FEEDBACK_TYPES.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`${b.mini} ${b.menuItem}`}
                onClick={() => setPicked(f.value)}
              >
                <i
                  className={b.dot}
                  style={{ background: "var(--learn-muted)" }}
                />
                {f.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function QuestionTable({
  qs,
  groups,
  onPatch,
  feedback,
  extras,
}: {
  qs: readonly AQ[];
  groups: readonly TopicGroup[];
  onPatch: Patch;
  feedback?: QuestionFeedbackTarget;
  extras?: QuestionTableExtras;
}) {
  const columns = extras?.columns ?? [];
  const pointsInNo = extras?.pointsInNo ?? false;
  const colCount =
    7 - (pointsInNo ? 1 : 0) + columns.length + (feedback ? 1 : 0);
  const edited = qs.filter(
    (q) => q.aiDiff !== undefined && q.aiDiff !== q.diff,
  );
  // 단원 고르기 창 — 표 밖에 하나(칸 안에 그리면 표 칸의 글자 설정을 물려받는다)
  const [topicFor, setTopicFor] = useState<string | null>(null);
  const topicOpener = useRef<HTMLButtonElement | null>(null);
  const editTopic = (q: AQ, opener: HTMLButtonElement) => {
    topicOpener.current = opener;
    setTopicFor(q.no);
  };
  const topicQ = topicFor ? qs.find((q) => q.no === topicFor) : undefined;
  const sections = (["objective", "short_answer", "essay"] as const)
    .map((f) => ({ f, list: qs.filter((q) => q.format === f) }))
    .filter((g) => g.list.length > 0);
  return (
    <Card title="문항별 분석" actions={extras?.headActions}>
      {edited.length > 0 && (
        <p className={b.editedLine}>
          <span>
            <Pencil size={12} />
            선생님 난이도 보정 {edited.length}문항
          </span>
          <span aria-hidden="true">·</span>
          <span className={b.mutedText}>
            {edited.map((q) => q.no).join(" · ")}
          </span>
        </p>
      )}
      <div className={b.tableScroll}>
        <table className={b.qTable}>
          <thead>
            <tr>
              {pointsInNo ? (
                <th style={{ width: 112 }}>문항·배점</th>
              ) : (
                <th style={{ width: 56 }}>번호</th>
              )}
              <th style={{ width: 64 }} data-c="">
                난이도
              </th>
              <th style={{ width: 96 }} data-c="">
                유형
              </th>
              <th style={{ width: 88 }} data-c="">
                능력
              </th>
              <th>단원</th>
              {columns.map((c) => (
                <th
                  key={c.key}
                  style={c.width ? { width: c.width } : undefined}
                >
                  {c.head}
                </th>
              ))}
              {!pointsInNo && (
                <th style={{ width: 72 }} data-c="">
                  배점
                </th>
              )}
              <th style={{ width: 72 }} data-c="">
                신뢰도
              </th>
              {feedback && (
                <th style={{ width: 80 }} data-c="">
                  피드백
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {sections.map(({ f, list }) => (
              <GroupRows
                key={f}
                format={f}
                list={list}
                canEditTopic={groups.length > 0}
                onEditTopic={editTopic}
                onPatch={onPatch}
                feedback={feedback}
                colCount={colCount}
                extras={extras}
              />
            ))}
          </tbody>
        </table>
      </div>
      {topicQ && (
        <TopicPicker
          q={topicQ}
          groups={groups}
          opener={topicOpener}
          onPatch={onPatch}
          onClose={() => setTopicFor(null)}
        />
      )}
    </Card>
  );
}

function GroupRows({
  format,
  list,
  canEditTopic,
  onEditTopic,
  onPatch,
  feedback,
  colCount,
  extras,
}: {
  format: QFormat;
  list: readonly AQ[];
  canEditTopic: boolean;
  onEditTopic: (q: AQ, opener: HTMLButtonElement) => void;
  onPatch: Patch;
  feedback?: QuestionFeedbackTarget;
  colCount: number;
  extras?: QuestionTableExtras;
}) {
  const subject = useExamSubject();
  const pointsInNo = extras?.pointsInNo ?? false;
  return (
    <>
      <tr className={b.groupRow} data-f={format}>
        <td colSpan={colCount}>
          <b>{FORMATS.find((f) => f.key === format)?.label}</b>
          <small>{list.length}문항</small>
        </td>
      </tr>
      {list.map((q) => {
        const pct = Math.round(q.conf * 100);
        const diffEdited = q.aiDiff !== undefined && q.aiDiff !== q.diff;
        const editDot = diffEdited && (
          <i
            className={b.editDot}
            title={`선생님 난이도 보정 (AI 원본 ${q.aiDiff ?? "–"} → ${q.diff ?? "–"})`}
          />
        );
        const detail = extras?.rowDetail?.(q.no);
        const hasDetail =
          detail !== undefined && detail !== null && detail !== false;
        return (
          <Fragment key={q.no}>
            <tr data-has-detail={hasDetail ? "" : undefined}>
              {pointsInNo ? (
                <td className={b.qNo}>
                  <span className={b.noPoints}>
                    {/^\d+$/.test(q.no) ? `${q.no}번` : q.no}
                    {editDot}
                    {" · "}
                    <PointsCell q={q} onPatch={onPatch} inline />
                  </span>
                </td>
              ) : (
                <td className={b.qNo}>
                  {q.no}
                  {editDot}
                </td>
              )}
              <td data-c="">
                <DifficultyCell q={q} onPatch={onPatch} />
              </td>
              <td data-c="">
                <EnumCell
                  q={q}
                  value={q.type}
                  ai={q.aiType}
                  options={[
                    ...subject.types,
                    // 문항이 그 유형일 때만(영어 «듣기» — mathlab 영어 표)
                    ...subject.extraTypes.filter(
                      (t) => subject.typeKeyOf(q.type) === t.key,
                    ),
                  ]}
                  field="type"
                  onPatch={onPatch}
                />
              </td>
              <td data-c="">
                <EnumCell
                  q={q}
                  value={q.ability}
                  ai={q.aiAbility}
                  options={subject.abilities}
                  field="ability"
                  onPatch={onPatch}
                />
              </td>
              <td className={b.topicCell}>
                <TopicCell q={q} canEdit={canEditTopic} onEdit={onEditTopic} />
              </td>
              {extras?.columns?.map((c) => (
                <td key={c.key} className={b.extraCell}>
                  {c.cell(q.no)}
                </td>
              ))}
              {!pointsInNo && (
                <td data-c="" className={b.ptsCell}>
                  <PointsCell q={q} onPatch={onPatch} />
                </td>
              )}
              <td data-c="">
                <span className={b.confPill} data-tone={confTone(pct)}>
                  {pct}%
                </span>
              </td>
              {feedback && (
                <td data-c="">
                  <FeedbackCell q={q} target={feedback} />
                </td>
              )}
            </tr>
            {hasDetail && (
              <tr className={b.detailRow}>
                <td colSpan={colCount}>{detail}</td>
              </tr>
            )}
          </Fragment>
        );
      })}
    </>
  );
}

/* ───────────── «AI 코멘트» 탭 — mathlab `math|english/AnalysisCommentTab` ───────────── */

/** 인쇄된 번호의 숫자 차례(원본 정렬 — 숫자가 아닌 번호는 뒤로) */
const numberOrder = (no: string) => {
  const n = parseInt(no, 10);
  return Number.isNaN(n) ? 999 : n;
};

/** 유형 · 능력 칩 — 고정 색(과목 판의 `color`)을 옅게 깐 바탕에 그 색 글자(원본 `${color}20`) */
function AxisChip({
  item,
  fallback,
}: {
  item?: ExamAxisItem;
  fallback: string;
}) {
  return (
    <span
      className={b.axisChip}
      style={
        item ? { color: item.color, background: `${item.color}20` } : undefined
      }
    >
      {item?.label ?? fallback}
    </span>
  );
}

/**
 * «AI 코멘트» — 원본 표 그대로: 머리 «번호 · 단원 · AI 코멘트 · 피드백», 행마다 굵은 번호(보정 점) · 단원 마지막 마디 ·
 * 칩 줄(난이도 — 눌러서 고치기 · 유형 · 능력 · 배점) 아래 코멘트, 오른쪽 «피드백». 머리 오른쪽 [난이도 분석 (N)]은
 * 행마다 난이도 근거를 펼친다. 코멘트가 없는 문항도 행이 선다(원본). 칸 · 칩 · 피드백은 «문항별 분석» 표의 것이다.
 * 원본의 «행에 마우스를 올리면 밝아짐»은 D-30 에 따라 뺐다. `extra` 는 과목 화면이 코멘트 아래 더하는 것(영어 — 핵심 단어 · 구문).
 */
export function CommentTable({
  qs,
  onPatch,
  feedback,
  extra,
}: {
  qs: readonly AQ[];
  onPatch: Patch;
  /** 문항별 «피드백» 을 받을 시험지 · 분석 — 없으면 그 칸을 그리지 않는다 */
  feedback?: QuestionFeedbackTarget;
  extra?: (no: string) => ReactNode;
}) {
  const subject = useExamSubject();
  const [showReason, setShowReason] = useState(false);
  const sorted = useMemo(
    () =>
      qs
        .map((q, i) => ({ q, i }))
        .sort((a, z) => numberOrder(a.q.no) - numberOrder(z.q.no) || a.i - z.i)
        .map(({ q }) => q),
    [qs],
  );
  if (qs.length === 0) return <p className={b.small}>AI 코멘트가 없습니다.</p>;
  const edited = qs.filter(
    (q) => q.aiDiff !== undefined && q.aiDiff !== q.diff,
  );
  const typeItems = [...subject.types, ...subject.extraTypes];
  const reasonLabel =
    subject.subject === "ENGLISH" ? "추정 난이도 분석" : "난이도 분석";
  return (
    <section className={`${b.card} ${b.commentCard}`} aria-label="AI 코멘트">
      <div className={b.cardHead}>
        <span className={b.cardSub}>
          AI가 각 문항에 대해 분석한 코멘트입니다.
        </span>
        <div className={b.cardActions}>
          <button
            type="button"
            className={`${b.mini} ${b.reasonToggle}`}
            aria-pressed={showReason}
            onClick={() => setShowReason((v) => !v)}
          >
            {reasonLabel} ({qs.length})
          </button>
        </div>
      </div>
      {edited.length > 0 && (
        <p className={b.editedLine}>
          <span>
            <Pencil size={12} />
            선생님 난이도 보정 {edited.length}문항
          </span>
          <span aria-hidden="true">·</span>
          <span className={b.mutedText}>
            {edited.map((q) => q.no).join(" · ")}
          </span>
        </p>
      )}
      <div className={b.tableScroll}>
        <table className={`${b.qTable} ${b.commentTable}`}>
          <thead>
            <tr>
              <th style={{ width: 56 }} data-c="">
                번호
              </th>
              <th style={{ width: 140 }}>단원</th>
              <th>AI 코멘트</th>
              {feedback && (
                <th style={{ width: 80 }} data-c="">
                  피드백
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {sorted.map((q) => {
              const typeItem = typeItems.find(
                (t) => t.key === subject.typeKeyOf(q.type),
              );
              const abilityKey =
                q.ability ||
                (subject.subject === "MATH" ? TYPE_TO_DOMAIN[q.type] : "") ||
                "";
              const abilityItem = subject.abilities.find(
                (a) => a.key === abilityKey,
              );
              return (
                <tr key={q.no}>
                  <td className={b.qNo} data-c="">
                    {q.no}
                    {q.aiDiff !== undefined && q.aiDiff !== q.diff && (
                      <i
                        className={b.editDot}
                        title={`선생님 난이도 보정 (AI 원본 ${q.aiDiff ?? "–"} → ${q.diff ?? "–"})`}
                      />
                    )}
                  </td>
                  <td className={b.topicCell}>{lastOf(q.topic) || "–"}</td>
                  <td>
                    <div className={b.chipLine}>
                      <span className={b.chipKey}>난이도</span>
                      <DifficultyCell q={q} onPatch={onPatch} colored />
                      <span className={b.chipSep} aria-hidden="true">
                        ·
                      </span>
                      <span className={b.chipKey}>유형</span>
                      <AxisChip
                        item={typeItem}
                        fallback={
                          subject.typeLabelOf(q.type) ?? (q.type || "–")
                        }
                      />
                      <span className={b.chipSep} aria-hidden="true">
                        ·
                      </span>
                      <span className={b.chipKey}>능력</span>
                      <AxisChip
                        item={abilityItem}
                        fallback={abilityKey || "–"}
                      />
                      {!q.noPoints && (
                        <>
                          <span className={b.chipSep} aria-hidden="true">
                            ·
                          </span>
                          <span className={b.chipKey}>배점</span>
                          <b className={b.chipPoints}>{`${pts(q.points)}점`}</b>
                        </>
                      )}
                    </div>
                    {q.comment && (
                      <p className={b.commentText}>
                        {renderInlineMath(q.comment, `ac-${q.no}`, {
                          disableHighlight: true,
                        })}
                      </p>
                    )}
                    {showReason && q.diffReason && (
                      <p className={b.reasonText}>
                        난이도 근거:{" "}
                        {renderInlineMath(q.diffReason, `dr-${q.no}`, {
                          disableHighlight: true,
                        })}
                      </p>
                    )}
                    {extra?.(q.no)}
                  </td>
                  {feedback && (
                    <td data-c="">
                      <FeedbackCell q={q} target={feedback} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ───────────── 기본 분석 — 원본 차례 그대로 ───────────── */

/** 과목 화면이 더하는 절(영어 §6.4) — 수학 화면은 넘기지 않는다. 영어 값은 영어 화면 묶음이 만든다(이 파일은 영어 모듈을 모른다) */
export type BasicSlots = {
  /** «단원별 출제현황» 다음 */
  afterTopics?: ReactNode;
  /** «서술형 문항 집중 분석» 안, 끝 알림 앞 */
  essay?: ReactNode;
  /** «문항별 분석» 표에 덧붙이는 칸 · 행 아래 줄 · 머리 단추(영어 근거 — 원장님 2026-12-08 «문항별 분석과 병합») */
  questionTable?: QuestionTableExtras;
};

/** «문항별 분석» 표에 끼우는 칸 하나 — 값은 과목 화면이 문항 번호로 그린다 */
export type QuestionColumn = {
  key: string;
  head: string;
  width?: number;
  cell: (no: string) => ReactNode;
};

/**
 * «문항별 분석» 표에 과목 화면이 덧붙이는 것(영어 — 원장님 2026-12-08 근거 분석표를 이 표에 합침).
 * 🔴 수학은 넘기지 않는다 — 넘기지 않으면 표는 그대로다(번호 칸 · 배점 칸 · 행 · 머리). 이 파일은 영어 모듈을 모른다.
 */
export type QuestionTableExtras = {
  /** 카드 머리 오른쪽(영어 «분석표 복사») */
  headActions?: ReactNode;
  /** 번호 칸에 배점을 붙여 한 줄로(«3번 · 3.5점») — 따로 선 «배점» 칸은 뺀다 */
  pointsInNo?: boolean;
  /** «단원» 칸 다음에 끼우는 칸 */
  columns?: readonly QuestionColumn[];
  /** 문항 행 아래 한 줄(모든 칸에 걸침) — null 이면 그 문항은 줄이 없다 */
  rowDetail?: (no: string) => ReactNode;
};

export function BasicAnalysis({
  qs,
  totalPoints = null,
  topicGroups,
  onPatch,
  feedback,
  slots,
}: {
  qs: readonly AQ[];
  /** 분석의 만점(`analysis.totalPoints`) — 배점 신뢰 조건의 기준. 없으면 100 */
  totalPoints?: number | null;
  /** 단원 고르기 — 시험지 학년의 교육과정(`topicGroupsOf`) */
  topicGroups: readonly TopicGroup[];
  onPatch: Patch;
  /** 문항별 «피드백» 을 받을 시험지 · 분석 — 없으면 그 칸을 그리지 않는다 */
  feedback?: QuestionFeedbackTarget;
  slots?: BasicSlots;
}) {
  if (qs.length === 0)
    return <p className={b.small}>분석된 문항이 없습니다.</p>;
  // 배점 신뢰 조건(원본 AnalysisResultView `checkPointsReliable`) — 못 지나면 배점 기반 넷을 숨기고 까닭을 적는다.
  // 표의 배점 교정은 그대로다(고치면 다시 잰다).
  return (
    <BasicSections
      qs={qs}
      totalPoints={totalPoints}
      topicGroups={topicGroups}
      onPatch={onPatch}
      feedback={feedback}
      slots={slots}
    />
  );
}

function BasicSections({
  qs,
  totalPoints,
  topicGroups,
  onPatch,
  feedback,
  slots,
}: {
  qs: readonly AQ[];
  totalPoints: number | null;
  topicGroups: readonly TopicGroup[];
  onPatch: Patch;
  feedback?: QuestionFeedbackTarget;
  slots?: BasicSlots;
}) {
  const subject = useExamSubject();
  const pointsCheck = checkPointsReliable(qs, totalPoints);
  const reliable = pointsCheck.reliable;
  return (
    <div className={`${b.root} ${b.basic}`}>
      <ConfidenceRow qs={qs} />
      {!reliable && (
        <div className={v.alert} data-tone="warning" role="status">
          <strong>배점 인식 불안정</strong>
          <span>
            {pointsCheck.reason} — 배점 기반 분석(배점 분포, 서술형 분석, 문항별
            배점, 변별력)이 숨겨집니다. 난이도·유형·단원 분석은 정상 표시됩니다.
          </span>
        </div>
      )}
      <div className={b.grid2}>
        <DifficultyDonut qs={qs} showPoints={reliable} />
        <AbilityRadar qs={qs} />
      </div>
      <TopicSection qs={qs} />
      {slots?.afterTopics}
      {reliable && <EssaySection qs={qs} extra={slots?.essay} />}
      {reliable && <PointsChart qs={qs} />}
      {reliable && subject.discrimination && <DiscriminationSection qs={qs} />}
      {subject.estimateNote && (
        // mathlab 영어 화면의 회색 알림 — 색 없는 알림 띠(테두리만)
        <p className={v.alert}>{subject.estimateNote}</p>
      )}
      <QuestionTable
        qs={qs}
        groups={topicGroups}
        onPatch={onPatch}
        feedback={feedback}
        extras={slots?.questionTable}
      />
    </div>
  );
}

/** PaperHead · SchoolStats · 총평 띠(`commentary/CommentarySection`)도 같은 틀(.root) 안에 넣어 쓴다 */
export function PaperFrame({ children }: { children: ReactNode }) {
  return <div className={`${b.root} ${b.frame}`}>{children}</div>;
}
