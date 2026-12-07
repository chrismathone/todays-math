"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import w from "@/components/unified/Workroom.module.css";

import {
  TOPIC_OPTIONS,
  TOTAL,
  TOTAL_NOTE,
  type Ability,
  type AQ,
  type Level,
  type QFormat,
  type QType,
} from "./fixtures";
import b from "./BasicAnalysis.module.css";

/**
 * mathlab 시험지 화면을 그대로 옮긴 시안 — 원본은 mathlab
 *   app/(teacher)/exam-analysis/math/AnalysisDetail.tsx (머리 · 시험 난이도 칸 · 총평 띠 · 탭)
 *   components/exam-analysis/math/AnalysisResultView.tsx (기본 분석) 와 그 차트 · 절 부품.
 * 섹션 차례 · 문구 · 계산식 · 자료 색(난이도 1~5 녹→빨, 능력 넷)은 원본 값 그대로다.
 * 틀(글꼴 · 테두리 · 단추 · 탭 · 강조색)만 오늘의수학 것이다.
 * 원본의 «마우스를 올리면 밝아지는 범례 · 표 행»은 D-30(누르는 것만 반응)에 따라 뺐다.
 * ⚠️ 저장 · 호출 없음. 고치기는 이 화면 안에서만 바뀐다.
 */

/* ───────────── 원본 상수 ───────────── */

export const DIFF_COLORS: Record<Level, string> = {
  1: "#22C55E",
  2: "#84CC16",
  3: "#F59E0B",
  4: "#F97316",
  5: "#EF4444",
};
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
const LEVEL_WEIGHTS: Record<Level, number> = { 1: 1, 2: 1, 3: 2, 4: 5, 5: 10 };

const ABILITIES: readonly { key: Ability; label: string; color: string }[] = [
  { key: "calculation", label: "계산력", color: "#3B82F6" },
  { key: "understanding", label: "이해력", color: "#10B981" },
  { key: "problem_solving", label: "문제해결력", color: "#F97316" },
  { key: "reasoning", label: "추론력", color: "#8B5CF6" },
];
const TYPES: readonly { key: QType; label: string; color: string }[] = [
  { key: "number", label: "수와 연산", color: "#6366F1" },
  { key: "change_relation", label: "변화와 관계", color: "#8B5CF6" },
  { key: "shape_measure", label: "도형과 측정", color: "#14B8A6" },
  { key: "data_possibility", label: "자료와 가능성", color: "#F59E0B" },
];
const FORMATS: readonly { key: QFormat; label: string; color: string }[] = [
  { key: "objective", label: "객관식", color: "#3b82f6" },
  { key: "short_answer", label: "단답형", color: "#f59e0b" },
  { key: "essay", label: "서술형", color: "#8b5cf6" },
];
const CHART_COLORS = [
  "#3b82f6",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#10b981",
  "#06b6d4",
  "#ef4444",
  "#84cc16",
];
const FEEDBACK_TYPES = [
  { value: "wrong_recognition", label: "인식오류", color: "#f87171" },
  { value: "wrong_topic", label: "단원오류", color: "#fbbf24" },
  { value: "wrong_difficulty", label: "난이도오류", color: "#60a5fa" },
  { value: "other", label: "기타", color: "#9ca3af" },
] as const;

/* ───────────── 원본 계산 ───────────── */

const round1 = (n: number) => Math.round(n * 10) / 10;
const pts = (n: number) => String(round1(n));
const sum = (ns: readonly number[]) => round1(ns.reduce((a, v) => a + v, 0));

/** shared/difficulty::weightedAverageDifficulty — 배점 × 영향력(3단계 2배 · 4단계 5배 · 5단계 10배) */
export function weightedAverage(qs: readonly AQ[], useAi = false) {
  let num = 0;
  let den = 0;
  for (const q of qs) {
    const lv = useAi ? (q.aiDiff ?? q.diff) : q.diff;
    const wgt = LEVEL_WEIGHTS[lv] * q.points;
    num += wgt * lv;
    den += wgt;
  }
  return den > 0 ? num / den : 0;
}
export const avgConfidence = (qs: readonly AQ[]) =>
  qs.length
    ? Math.round((qs.reduce((a, q) => a + q.conf, 0) / qs.length) * 100)
    : 0;

function hexToRgb(hex: string) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
/** helpers::interpolateDifficultyColor — 1.0~5.0 사이 인접 두 색을 섞는다 */
export function diffColor(level: number) {
  const c = Math.max(1, Math.min(5, level));
  const i = Math.floor(c - 1);
  const f = c - 1 - i;
  if (f === 0 || i >= 4) return DIFF_COLORS[(Math.min(i, 4) + 1) as Level];
  const a = hexToRgb(DIFF_COLORS[(i + 1) as Level]);
  const z = hexToRgb(DIFF_COLORS[(i + 2) as Level]);
  return `#${a
    .map((v, k) =>
      Math.round(v + (z[k] - v) * f)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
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

function Card({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  return (
    <section className={b.card} aria-label={title}>
      <div className={b.cardHead}>
        <h3>{title}</h3>
        {sub && <span className={b.cardSub}>{sub}</span>}
      </div>
      {children}
    </section>
  );
}

function RoundIcon({
  tone,
  children,
}: {
  tone: "teal" | "violet";
  children: ReactNode;
}) {
  return (
    <span className={b.roundIcon} data-tone={tone} aria-hidden="true">
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </span>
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

function Help({ title, children }: { title: string; children: ReactNode }) {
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
          <span>도움말</span>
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

/* ───────────── 시험지 머리 — AnalysisDetail 헤더 ───────────── */

function NumberLine({
  avg,
  aiAvg,
  wide = false,
}: {
  avg: number;
  aiAvg?: number;
  wide?: boolean;
}) {
  const pos = (v: number) => ((Math.max(1, Math.min(5, v)) - 1) / 4) * 100;
  const color = diffColor(avg);
  const shift = aiAvg !== undefined && Math.abs(aiAvg - avg) >= 0.05;
  return (
    <span className={b.line} data-wide={wide || undefined}>
      <span className={b.lineMarks}>
        <span className={b.lineMark} style={{ left: `${pos(avg)}%`, color }}>
          {avg.toFixed(1)}
          <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
            <polygon points="5,6 0,0 10,0" fill={color} />
          </svg>
        </span>
      </span>
      <span className={b.lineTrack} />
      {shift && aiAvg !== undefined && (
        <span className={b.lineMarks}>
          <span className={b.lineMarkAi} style={{ left: `${pos(aiAvg)}%` }}>
            <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
              <polygon points="5,0 0,6 10,6" fill="#94A3B8" />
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
  actions,
}: {
  title: string;
  grade: string;
  qs: readonly AQ[];
  actions?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const avg = weightedAverage(qs);
  const aiAvg = weightedAverage(qs, true);
  const color = diffColor(avg);
  const conf = avgConfidence(qs);
  const total = sum(qs.map((q) => q.points));
  const counts = LEVELS.map((lv) => qs.filter((q) => q.diff === lv).length);
  const corrections = qs.filter(
    (q) => q.aiDiff !== undefined && q.aiDiff !== q.diff,
  );
  const level = Math.round(avg) as Level;
  return (
    <div className={b.head}>
      <div className={b.headCopy}>
        <h1 className={b.title}>{title}</h1>
        <div className={b.meta}>
          <span className={b.tag} data-t="grade">
            {grade}
          </span>
          <span className={b.tag} data-t="subject">
            수학
          </span>
          <span>
            총 {qs.length}문항 · {total}점 만점
          </span>
          <span
            className={b.confTag}
            data-tone={conf >= 85 ? "high" : conf >= 70 ? "mid" : "low"}
          >
            신뢰도 {conf}%
          </span>
          <span className={b.version}>prompt v1.6.0</span>
        </div>
      </div>
      <div className={b.headSide}>
        {actions}
        <button
          type="button"
          className={b.diffCard}
          style={{ borderColor: `${color}66`, backgroundColor: `${color}12` }}
          aria-label="시험 난이도 판단 기준 보기"
          onClick={() => dialog.current?.showModal()}
        >
          <span className={b.diffLeft}>
            <span className={b.diffLabel}>시험 난이도</span>
            <NumberLine avg={avg} />
          </span>
          <span className={b.diffRight} style={{ borderColor: `${color}40` }}>
            <span className={b.diffValue} style={{ color }}>
              {avg.toFixed(1)}단계
            </span>
            <span className={b.diffNote}>
              {qs.length}문항 배점·영향력 가중평균
            </span>
            {corrections.length > 0 && (
              <span className={b.diffEdited}>
                선생님 교정 {corrections.length}건 반영
              </span>
            )}
          </span>
        </button>
      </div>

      <dialog ref={dialog} className={b.dialog} aria-labelledby="diff-h">
        <div className={b.dialogHead}>
          <div>
            <h3 id="diff-h" className={b.dialogTitle}>
              시험 난이도 <span style={{ color }}>{avg.toFixed(1)}단계</span>
              <span className={b.mutedText}> ({DIFF_LEVEL_LABELS[level]})</span>
            </h3>
            <p className={b.small}>
              배점·영향력 가중평균 {avg.toFixed(2)}/5 · 총 {qs.length}문항
            </p>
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
            <NumberLine avg={avg} aiAvg={aiAvg} wide />
          </div>
          <p className={b.center}>
            {Math.abs(aiAvg - avg) >= 0.05 ? (
              <>
                AI 분석 <s className={b.mutedText}>{aiAvg.toFixed(1)}</s> →
                선생님 교정 후{" "}
                <strong style={{ color }}>{avg.toFixed(1)}단계</strong>
                <span className={b.mutedText}>
                  {" "}
                  ({corrections.length}건 반영)
                </span>
              </>
            ) : (
              <>
                배점·영향력 가중평균{" "}
                <strong style={{ color }}>{avg.toFixed(2)}</strong> / 5단계
              </>
            )}
          </p>
          <p className={b.small}>난이도별 문항 분포</p>
          <ul className={b.distList}>
            {LEVELS.map((lv, i) => (
              <li key={lv}>
                <span>
                  <i style={{ background: diffColor(lv) }}>{lv}</i>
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
                    <b>{q.no}번</b> <s>{q.aiDiff}</s> →{" "}
                    <strong style={{ color: diffColor(q.diff) }}>
                      {q.diff}
                    </strong>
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

export function SchoolStats() {
  const [saved, setSaved] = useState<Stats | null>(null);
  const [draft, setDraft] = useState<Stats>(EMPTY);
  const [editing, setEditing] = useState(false);
  const open = () => {
    setDraft(saved ?? EMPTY);
    setEditing(true);
  };
  const num = (v: string) => v.replace(/[^0-9.]/g, "");

  if (editing) {
    const ach = GRADES.map((g) => draft[g])
      .filter(Boolean)
      .map(Number);
    const achSum = ach.length ? round1(ach.reduce((a, v) => a + v, 0)) : null;
    const field = (
      label: string,
      key: keyof Stats,
      unit: string,
      ph: string,
    ) => (
      <label className={b.statField}>
        <span>{label}</span>
        <span>
          <input
            inputMode="decimal"
            value={draft[key]}
            placeholder={ph}
            onChange={(e) => setDraft({ ...draft, [key]: num(e.target.value) })}
          />
          <small>{unit}</small>
        </span>
      </label>
    );
    return (
      <section className={b.statsBox} aria-label="학교 공지 지표 입력">
        <div className={b.statsHead}>
          <strong>학교 공지 지표 입력</strong>
          <button
            type="button"
            className={`${b.mini} ${b.iconBtn}`}
            aria-label="닫기"
            onClick={() => setEditing(false)}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
        <p className={b.small}>
          학교가 공지한 값만 적으세요.{" "}
          <strong>모르는 항목은 비워 두면 됩니다</strong> — 빈 칸은 저장되지
          않고, 총평도 아는 값만 사용합니다.
        </p>
        <div className={b.statGrid3}>
          {field("과목평균", "subjectAverage", "점", "73.4")}
          {field("응시자 수", "examinees", "명", "188")}
          {field("표준편차", "standardDeviation", "", "15.2")}
        </div>
        <p className={b.small}>
          성취도 분포 (%)
          {achSum !== null && (
            <span
              className={Math.abs(achSum - 100) > 3 ? b.warnText : b.mutedText}
            >
              {" "}
              합 {achSum}%{Math.abs(achSum - 100) > 3 && " — 확인해 보세요"}
            </span>
          )}
        </p>
        <div className={b.statGrid5}>
          {GRADES.map((g) => (
            <label key={g} className={b.statGrade}>
              <span>{g}</span>
              <input
                inputMode="decimal"
                aria-label={`성취도 ${g} 비율`}
                value={draft[g]}
                onChange={(e) =>
                  setDraft({ ...draft, [g]: num(e.target.value) })
                }
              />
            </label>
          ))}
        </div>
        <label className={b.statField}>
          <span>출처</span>
          <input
            value={draft.source}
            placeholder="학교 공지 / 성적표"
            maxLength={60}
            onChange={(e) => setDraft({ ...draft, source: e.target.value })}
          />
        </label>
        <div className={b.statActions}>
          <button
            type="button"
            className={w.primaryButton}
            onClick={() => {
              setSaved(Object.values(draft).some(Boolean) ? draft : null);
              setEditing(false);
            }}
          >
            저장
          </button>
          <button
            type="button"
            className={w.outlineButton}
            onClick={() => setEditing(false)}
          >
            취소
          </button>
          {saved && (
            <button
              type="button"
              className={`${b.mini} ${b.textLink}`}
              onClick={() => {
                setSaved(null);
                setEditing(false);
              }}
            >
              지우기
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!saved) {
    return (
      <button
        type="button"
        className={`${b.mini} ${b.statsLink}`}
        onClick={open}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M3 3v18h18M8 17v-5m5 5V8m5 9v-3" />
        </svg>
        학교 공지 지표 입력 (과목평균·성취도 분포)
      </button>
    );
  }

  return (
    <section className={b.statsBox} aria-label="학교 공지 지표">
      <div className={b.statsHead}>
        <strong>학교 공지 지표</strong>
        <button
          type="button"
          className={`${b.mini} ${b.iconBtn}`}
          aria-label="수정"
          onClick={open}
        >
          <Icon name="edit" size={15} />
        </button>
      </div>
      <dl className={b.statValues}>
        {saved.subjectAverage && (
          <div>
            <dt>과목평균</dt>
            <dd>
              {saved.subjectAverage}
              <small>점</small>
            </dd>
          </div>
        )}
        {saved.examinees && (
          <div>
            <dt>응시자</dt>
            <dd>
              {saved.examinees}
              <small>명</small>
            </dd>
          </div>
        )}
        {saved.standardDeviation && (
          <div>
            <dt>표준편차</dt>
            <dd>{saved.standardDeviation}</dd>
          </div>
        )}
      </dl>
      {GRADES.some((g) => saved[g]) && (
        <div className={b.achRow}>
          {GRADES.filter((g) => saved[g]).map((g) => (
            <span key={g}>
              <small>{g}</small>
              {saved[g]}%
            </span>
          ))}
        </div>
      )}
      <p className={b.attribution}>
        {saved.source ? `${saved.source} · ` : ""}원장 입력 · 2026.12.07
      </p>
    </section>
  );
}

/* ───────────── AI 시험 총평 띠 — CommentarySection(접힘) ───────────── */

export function CommentaryBar() {
  const [open, setOpen] = useState(false);
  return (
    <section
      className={b.commentary}
      data-open={open || undefined}
      aria-label="AI 시험 총평"
    >
      <div className={b.commentaryHead}>
        <div className={b.commentaryTitle}>
          <span className={b.sparkle} aria-hidden="true">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2" />
            </svg>
          </span>
          <span>
            <strong>AI 시험 총평</strong>
            {open && <small>전문가 수준의 종합 평가 및 인사이트</small>}
          </span>
        </div>
        <div className={b.commentaryControls}>
          <button
            type="button"
            className={`${b.mini} ${b.blogBtn}`}
            onClick={() => setOpen(true)}
            title="총평을 섹션 이미지로 캡처해 블로그용 총평지로 복사 (접혀 있으면 자동으로 펼칩니다)"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="9" y="9" width="12" height="12" rx="2" />
              <path d="M5 15V5a2 2 0 0 1 2-2h10" />
            </svg>
            블로그용 총평지
          </button>
          <button
            type="button"
            className={`${b.mini} ${b.ghostBtn}`}
            title="총평 재생성"
          >
            재분석
          </button>
          <label className={b.check} title="포함 학교: 다온중, 별빛중, 바른중">
            <input type="checkbox" defaultChecked />
            주변 <span className={b.accentText}>(3교)</span>
          </label>
          <label className={b.check} title="비교 연도: 2025년, 2024년">
            <input type="checkbox" defaultChecked />
            연도 <span className={b.accentText}>(2건)</span>
          </label>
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
      {open && (
        <div className={b.commentaryBody}>
          <p>{TOTAL}</p>
          <small>
            {TOTAL_NOTE} · 펼친 총평 본문(매거진 꼴)과 블로그용 총평지 복사는
            총평 시안에서 따로 고른다.
          </small>
        </div>
      )}
    </section>
  );
}

/* ───────────── 기본 분석 ① 신뢰도 줄 ───────────── */

function ConfidenceRow({ qs }: { qs: readonly AQ[] }) {
  const avg = avgConfidence(qs);
  const tone = confTone(avg);
  return (
    <div className={b.confRow}>
      <span>AI 분석 신뢰도</span>
      <Help title="AI 분석 신뢰도">
        <p>
          <strong>신뢰도란?</strong>
        </p>
        <p>
          AI가 각 문항의 <strong>메타데이터(난이도·유형·단원·배점)</strong>를
          판별하면서 <strong>스스로 매긴</strong> 확신도의 평균입니다.
        </p>
        <p>
          정답과 대조해 측정한 정확도가 <strong>아니므로</strong>, 이 수치가
          높다고 분석이 맞다는 보장은 아닙니다.{" "}
          <strong>어느 문항부터 검토할지 고를 때</strong> 쓰세요 — 난이도·단원은
          문항별로 직접 교정할 수 있습니다.
        </p>
        <p>
          <strong>신뢰도가 낮아지는 경우:</strong>
        </p>
        <ul>
          <li>문항 텍스트가 불명확하거나 스캔 품질이 낮음</li>
          <li>비정형적인 문제 유형이나 출제 형식</li>
          <li>교육과정에 없는 내용이 포함됨</li>
          <li>배점이 추정값인 경우 (시험지에 점수 표기 누락)</li>
          <li>출제범위 외 단원이 의심되는 경우</li>
        </ul>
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
      <span className={b.confLegend}>
        <span>
          <i data-tone="high" />
          90%+
        </span>
        <span>
          <i data-tone="mid" />
          70-89%
        </span>
        <span>
          <i data-tone="low" />
          &lt;70%
        </span>
      </span>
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

function DifficultyDonut({ qs }: { qs: readonly AQ[] }) {
  const [mode, setMode] = useState<"difficulty" | "points">("difficulty");
  const diff = LEVELS.map((lv) => {
    const count = qs.filter((q) => q.diff === lv).length;
    return {
      key: String(lv),
      lv,
      count,
      color: DIFF_COLORS[lv],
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
        <RoundIcon tone="teal">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a10 10 0 0 1 0 20" />
        </RoundIcon>
        <h3>{mode === "difficulty" ? "난이도 분포" : "배점 분포"}</h3>
        <span className={b.pill}>
          {mode === "difficulty" ? `총 ${qs.length}문항` : `총 ${totalPts}점`}
        </span>
        <Seg
          label="분포 기준"
          items={[
            ["difficulty", "난이도"],
            ["points", "배점"],
          ]}
          value={mode}
          onChange={setMode}
        />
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

function AbilityRadar({ qs }: { qs: readonly AQ[] }) {
  const [mode, setMode] = useState<"ability" | "type">("ability");
  const items = (mode === "ability" ? ABILITIES : TYPES).map((it) => ({
    ...it,
    value: qs.filter(
      (q) => (mode === "ability" ? q.ability : q.type) === it.key,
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
        <RoundIcon tone="violet">
          <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5" />
        </RoundIcon>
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
              <defs>
                <linearGradient id="radarGradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#818CF8" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <polygon
                points={ring(1)}
                fill="#F8FAFC"
                stroke="#E2E8F0"
                strokeDasharray="3 3"
              />
              {[0.75, 0.5, 0.25].map((f) => (
                <polygon
                  key={f}
                  points={ring(f)}
                  fill="none"
                  stroke="#E2E8F0"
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
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                  />
                );
              })}
              <polygon
                points={active
                  .map((it, i) => polar(cx, cy, (R * it.value) / max, angle(i)))
                  .map(([x, y]) => `${x},${y}`)
                  .join(" ")}
                fill="url(#radarGradient)"
                stroke="#7C3AED"
                strokeWidth={2}
              />
              {active.map((it, i) => {
                const [x, y] = polar(cx, cy, R + 20, angle(i));
                return (
                  <text
                    key={it.key}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={b.radarLabel}
                  >
                    {it.label}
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
                            background: `linear-gradient(90deg, ${it.color}CC, ${it.color}99)`,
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
                  <i style={{ background: color }} />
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

function EssaySection({ qs }: { qs: readonly AQ[] }) {
  const essays = qs.filter((q) => q.format === "essay");
  if (essays.length === 0) return null;
  const totalPts = sum(qs.map((q) => q.points));
  const ePts = sum(essays.map((q) => q.points));
  const ptsPct = totalPts ? Math.round((ePts / totalPts) * 100) : 0;
  const avgLv = essays.reduce((a, q) => a + q.diff, 0) / essays.length;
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
    ["평균 난이도", ESSAY_LABELS[avgKey], "5단계 기준", DIFF_COLORS[avgKey]],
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
          <span className={b.essayIcon} aria-hidden="true">
            <Icon name="paper" size={16} />
          </span>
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
                    background: DIFF_COLORS[d.lv],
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
      <p className={b.essayNote}>
        서술형 문항은 배점이 높고 변별력이 큰 문항입니다. 전체 배점의 {ptsPct}
        %로 {ptsPct >= 30 ? "높은" : ptsPct >= 15 ? "적절한" : "낮은"} 비중을
        차지하고 있습니다.
      </p>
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
    color: DIFF_COLORS[q.diff],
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
        <RoundIcon tone="violet">
          <rect x="3" y="3" width="4" height="18" rx="1" />
          <rect x="10" y="8" width="4" height="13" rx="1" />
          <rect x="17" y="5" width="4" height="16" rx="1" />
        </RoundIcon>
        <h3>문항별 배점</h3>
      </div>
      <div className={b.pointsLegend}>
        {LEVELS.map((lv) => (
          <span key={lv}>
            <i style={{ background: DIFF_COLORS[lv] }} />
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
          aria-label={`문항별 배점과 난이도: ${data.map((d) => `${d.name}번 ${d.points}점 ${d.lv}단계`).join(", ")}`}
        >
          {ticks.map((t) => (
            <line
              key={`g${t}`}
              x1={x0}
              x2={x1}
              y1={yPts(t)}
              y2={yPts(t)}
              stroke="#F1F5F9"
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
              stroke="#E2E8F0"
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
              key={`b${d.name}`}
              d={bar(i, d.points)}
              fill={d.color}
              fillOpacity={0.85}
            />
          ))}
          <line x1={x0} x2={x1} y1={y1} y2={y1} stroke="#E2E8F0" />
          {data.map((d, i) => (
            <text
              key={`x${d.name}`}
              x={xAt(i)}
              y={y1 + 16}
              textAnchor="middle"
              className={b.axisText}
            >
              {d.name}
            </text>
          ))}
          <path
            d={monotonePath(data.map((d, i) => [xAt(i), yLv(d.lv)] as const))}
            fill="none"
            stroke="#8b5cf6"
            strokeWidth={2}
          />
          {data.map((d, i) => (
            <circle
              key={`d${d.name}`}
              cx={xAt(i)}
              cy={yLv(d.lv)}
              r={3}
              fill="#8b5cf6"
              stroke="#fff"
              strokeWidth={2}
            />
          ))}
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
                {over.map((g) => (
                  <div key={g.name} className={b.qCard}>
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
                {under.map((g) => (
                  <div key={g.name} className={b.qCard}>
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
    color: "#22c55e",
    bg: "#F0FDF4",
    border: "#BBF7D0",
    text: "적절한 난이도와 높은 배점으로 실력 차이가 잘 드러납니다",
  },
  good: {
    label: "양호",
    color: "#3b82f6",
    bg: "#EFF6FF",
    border: "#BFDBFE",
    text: "적절한 난이도로 우리 아이 실력을 잘 평가할 수 있습니다",
  },
  fair: {
    label: "보통",
    color: "#f59e0b",
    bg: "#FFFBEB",
    border: "#FDE68A",
    text: "배점이 낮아 점수 차이에 큰 영향이 없습니다",
  },
  poor: {
    label: "주의",
    color: "#ef4444",
    bg: "#FEF2F2",
    border: "#FECACA",
    text: "쉬운 문항으로 실력 차이가 잘 드러나지 않습니다",
  },
} as const;
type Grade = keyof typeof GRADE_INFO;
const gradeOf = (n: number): Grade =>
  n >= 80 ? "excellent" : n >= 60 ? "good" : n >= 40 ? "fair" : "poor";
function discScore(q: AQ) {
  const p = q.points || 3;
  const mult = { 1: 0.3, 2: 0.5, 3: 0.65, 4: 0.8, 5: 1.0 }[q.diff];
  const essay = q.format === "essay" ? 1.2 : 1;
  const easyHigh = q.diff <= 2 && p >= 5 ? 0.7 : 1;
  const hardFit = q.diff >= 4 && p >= 4 ? 1.15 : 1;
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
            <i style={{ background: GRADE_INFO[grade].color }}>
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
      <div
        className={b.discBanner}
        style={{ background: overall.bg, borderColor: overall.border }}
      >
        <i style={{ background: overall.color }}>{overall.label}</i>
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
            <div key={g} style={{ background: GRADE_INFO[g].bg }}>
              <i style={{ background: GRADE_INFO[g].color }}>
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

function DifficultyCell({ q, onPatch }: { q: AQ; onPatch: Patch }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  return (
    <div className={b.pop} ref={ref}>
      <button
        type="button"
        className={`${b.mini} ${b.diffBadge}`}
        style={{ background: DIFF_COLORS[q.diff] }}
        aria-label={`${q.no}번 난이도 ${q.diff} — 눌러서 고치기`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {q.diff}
      </button>
      {open && (
        <div className={b.popPanel} data-row="">
          {LEVELS.map((lv) => (
            <button
              key={lv}
              type="button"
              className={`${b.mini} ${b.diffPick}`}
              style={{ background: DIFF_COLORS[lv] }}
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

function EnumCell<K extends string>({
  q,
  value,
  ai,
  options,
  field,
  colored,
  onPatch,
}: {
  q: AQ;
  value: K;
  ai?: K;
  options: readonly { key: K; label: string; color: string }[];
  field: "type" | "ability";
  colored?: boolean;
  onPatch: Patch;
}) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const cur = options.find((o) => o.key === value);
  const edited = ai !== undefined && ai !== value;
  return (
    <div className={b.pop} ref={ref}>
      <button
        type="button"
        className={`${b.mini} ${b.enumBtn}`}
        style={colored ? { color: cur?.color } : undefined}
        aria-expanded={open}
        title={
          edited
            ? `선생님 수정 (AI 원본: ${options.find((o) => o.key === ai)?.label})`
            : "클릭하여 수정"
        }
        onClick={() => setOpen((v) => !v)}
      >
        {cur?.label}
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
                      ? { type: o.key as QType, aiType: q.aiType ?? q.type }
                      : {
                          ability: o.key as Ability,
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

function TopicCell({ q, onPatch }: { q: AQ; onPatch: Patch }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  if (editing) {
    return (
      <div className={b.editRow}>
        <select
          aria-label={`${q.no}번 단원`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        >
          <option value="">선택</option>
          {TOPIC_OPTIONS.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.items.map((it) => (
                <option key={it} value={`${g.group} > ${it}`}>
                  {it}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          type="button"
          className={`${b.mini} ${b.iconBtn}`}
          data-tone="ok"
          aria-label="저장"
          onClick={() => {
            if (value) onPatch(q.no, { topic: `중1 수학 > ${value}` });
            setEditing(false);
          }}
        >
          <Icon name="check" size={14} />
        </button>
        <button
          type="button"
          className={`${b.mini} ${b.iconBtn}`}
          aria-label="취소"
          onClick={() => setEditing(false)}
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    );
  }
  return (
    <div className={b.cellWithEdit}>
      <span className={b.clamp1}>{q.topic}</span>
      <button
        type="button"
        className={`${b.mini} ${b.pencil}`}
        aria-label={`${q.no}번 단원 수정`}
        onClick={() => {
          setValue(q.topic.split(" > ").slice(1).join(" > "));
          setEditing(true);
        }}
      >
        <Pencil size={12} />
      </button>
    </div>
  );
}

function PointsCell({ q, onPatch }: { q: AQ; onPatch: Patch }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const save = () => {
    const n = round1(parseFloat(value));
    if (Number.isFinite(n) && n >= 0 && n <= 100) onPatch(q.no, { points: n });
    setEditing(false);
  };
  if (editing) {
    return (
      <div className={b.editRow} data-center="">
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
    <div className={b.cellWithEdit} data-center="">
      <span>{pts(q.points)}</span>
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

function FeedbackCell({ q }: { q: AQ }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  if (sent)
    return (
      <span className={b.sent}>
        <Icon name="check" size={12} />
        완료
      </span>
    );
  return (
    <div className={b.pop} ref={ref}>
      <button
        type="button"
        className={`${b.mini} ${b.feedbackBtn}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setPicked(null);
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
                {FEEDBACK_TYPES.find((f) => f.value === picked)?.label}
              </span>
              <textarea
                aria-label={`${q.no}번 피드백 내용`}
                rows={3}
                placeholder={
                  "상세 내용 입력 (선택사항)\n예: 단원이 잘못 분류됨"
                }
              />
              <button
                type="button"
                className={`${b.mini} ${b.submitBtn}`}
                onClick={() => {
                  setSent(true);
                  setOpen(false);
                }}
              >
                제출
              </button>
            </div>
          ) : (
            FEEDBACK_TYPES.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`${b.mini} ${b.menuItem}`}
                onClick={() => setPicked(f.value)}
              >
                <i className={b.dot} style={{ background: f.color }} />
                {f.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function QuestionTable({ qs, onPatch }: { qs: readonly AQ[]; onPatch: Patch }) {
  const edited = qs.filter(
    (q) => q.aiDiff !== undefined && q.aiDiff !== q.diff,
  );
  const groups = (["objective", "short_answer", "essay"] as const)
    .map((f) => ({ f, list: qs.filter((q) => q.format === f) }))
    .filter((g) => g.list.length > 0);
  return (
    <Card title="문항별 분석">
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
              <th style={{ width: 56 }}>번호</th>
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
              <th style={{ width: 72 }} data-c="">
                배점
              </th>
              <th style={{ width: 72 }} data-c="">
                신뢰도
              </th>
              <th style={{ width: 80 }} data-c="">
                피드백
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map(({ f, list }) => (
              <GroupRows key={f} format={f} list={list} onPatch={onPatch} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function GroupRows({
  format,
  list,
  onPatch,
}: {
  format: QFormat;
  list: readonly AQ[];
  onPatch: Patch;
}) {
  return (
    <>
      <tr className={b.groupRow} data-f={format}>
        <td colSpan={8}>
          <b>{FORMATS.find((f) => f.key === format)?.label}</b>
          <small>{list.length}문항</small>
        </td>
      </tr>
      {list.map((q) => {
        const pct = Math.round(q.conf * 100);
        const diffEdited = q.aiDiff !== undefined && q.aiDiff !== q.diff;
        return (
          <tr key={q.no}>
            <td className={b.qNo}>
              {q.no}
              {diffEdited && (
                <i
                  className={b.editDot}
                  title={`선생님 난이도 보정 (AI 원본 ${q.aiDiff} → ${q.diff})`}
                />
              )}
            </td>
            <td data-c="">
              <DifficultyCell q={q} onPatch={onPatch} />
            </td>
            <td data-c="">
              <EnumCell
                q={q}
                value={q.type}
                ai={q.aiType}
                options={TYPES}
                field="type"
                onPatch={onPatch}
              />
            </td>
            <td data-c="">
              <EnumCell
                q={q}
                value={q.ability}
                ai={q.aiAbility}
                options={ABILITIES}
                field="ability"
                colored
                onPatch={onPatch}
              />
            </td>
            <td className={b.topicCell}>
              <TopicCell q={q} onPatch={onPatch} />
            </td>
            <td data-c="" className={b.ptsCell}>
              <PointsCell q={q} onPatch={onPatch} />
            </td>
            <td data-c="">
              <span className={b.confPill} data-tone={confTone(pct)}>
                {pct}%
              </span>
            </td>
            <td data-c="">
              <FeedbackCell q={q} />
            </td>
          </tr>
        );
      })}
    </>
  );
}

/* ───────────── 기본 분석 — 원본 차례 그대로 ───────────── */

export function BasicAnalysis({
  qs,
  onPatch,
}: {
  qs: readonly AQ[];
  onPatch: Patch;
}) {
  return (
    <div className={`${b.root} ${b.basic}`}>
      <ConfidenceRow qs={qs} />
      <div className={b.grid2}>
        <DifficultyDonut qs={qs} />
        <AbilityRadar qs={qs} />
      </div>
      <TopicSection qs={qs} />
      <EssaySection qs={qs} />
      <PointsChart qs={qs} />
      <DiscriminationSection qs={qs} />
      <QuestionTable qs={qs} onPatch={onPatch} />
    </div>
  );
}

/** PaperHead · SchoolStats · CommentaryBar 도 같은 틀(.root) 안에 넣어 쓴다 */
export function PaperFrame({
  children,
  style,
}: {
  children: ReactNode;
  /** 시안의 «폭» 고르기용 — 기본은 .frame 의 1,040px 왼쪽 붙임 */
  style?: CSSProperties;
}) {
  return (
    <div className={`${b.root} ${b.frame}`} style={style}>
      {children}
    </div>
  );
}
