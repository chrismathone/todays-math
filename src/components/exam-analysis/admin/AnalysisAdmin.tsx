"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";

import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import lib from "@/components/unified/PrivateLibrary.module.css";
import tv from "@/components/unified/TeachingView.module.css";
import w from "@/components/unified/Workroom.module.css";
import {
  ACTIVITY_LABELS,
  FEEDBACK_TYPE_LABELS,
  QTYPE_KO,
  QUESTION_TYPE_LABELS,
  STATUS_LABELS,
  STATUS_TONES,
  biasLabel,
  formatDate,
  formatRelative,
  formatTimestamp,
} from "@/lib/exam-analysis/admin/display";
import type { TeacherUsageRow } from "@/lib/exam-analysis/admin/teacherUsage";

import {
  listBranchOptions,
  listFeedback,
  listLearnedPatterns,
  listPendingReferences,
  listTeacherUsage,
  readCalibrationStats,
  readReferenceStats,
  readTeacherLog,
  recomputeCalibration,
  renameTeacher,
  reviewReference,
  runPatternLearning,
  setPatternActive,
  type BranchOption,
  type LearnedPattern,
} from "./adminClient";
import a from "./AnalysisAdmin.module.css";
import {
  ADMIN_TAB_KEYS,
  ADMIN_TAB_LABELS,
  adminTabSearch,
  type AdminTabKey,
} from "./adminTabs";
import {
  ConfidenceBadge,
  DifficultyBadge,
  Empty,
  Loading,
  RefreshButton,
  SectionHead,
  failText,
  useLoad,
  useNotice,
  type Notify,
} from "./parts";
import { QualityTab } from "./QualityTab";
import { SchoolsTab } from "./SchoolsTab";
import { UploadsTab } from "./UploadsTab";

/**
 * 관리 콘솔 «기출분석 관리»(최고관리자) — 시안 `dev/exam-analysis-hifi/AnalysisAdmin.tsx`(H1)를 실제 자료에 이었다.
 * 하위 탭 넷(레퍼런스 · 피드백/학습 · 난이도 보정 · 강사)은 mathlab «분석 관리» 그대로, 뒤의 셋(학교 · 업로드 정리 ·
 * 품질 지표)은 mathlab 최고관리자 화면 `admin/{schools,exam-uploads,evolution}` 의 짜임 · 문구다(조정자 2026-12-07 ①).
 * 탭마다 주소가 있다(`?tab=`) — 다시 열면 같은 탭이 선다. 강사 탭은 고른 지점도 주소에 둔다(`&branchId=`).
 * 과목 스위치는 없다(수학만). «문제은행 원문»은 옮기지 않았다(조정자 ⑤).
 * D-30: 원본의 «강사 행 눌러 활동 로그»는 행 끝의 «활동 로그» 단추로 바꿨다(시안 그대로).
 */

/* ══════════════════════════════════════
   레퍼런스 탭
   ══════════════════════════════════════ */

function ReferenceTab({ notify }: { notify: Notify }) {
  const { data, loading, failed, reload } = useLoad(
    async () => {
      const [stats, references] = await Promise.all([
        readReferenceStats(),
        listPendingReferences(),
      ]);
      return { stats, references };
    },
    () => notify("레퍼런스를 불러오지 못했습니다", "err"),
  );
  const [rejectNoteId, setRejectNoteId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);

  const cancelReject = () => {
    setRejectNoteId(null);
    setRejectNote("");
  };
  const handleApprove = async (id: string) => {
    setActionId(id);
    try {
      await reviewReference(id, { reviewStatus: "approved" });
      notify("승인되었습니다");
      reload();
    } catch (error) {
      notify(failText(error, "승인에 실패했습니다"), "err");
    } finally {
      setActionId(null);
    }
  };
  const handleReject = async (id: string) => {
    const note = rejectNote.trim();
    if (!note) {
      notify("거부 사유를 입력하세요", "warn");
      return;
    }
    setActionId(id);
    try {
      await reviewReference(id, { reviewStatus: "rejected", reviewNote: note });
      notify("거부되었습니다");
      cancelReject();
      reload();
    } catch (error) {
      notify(failText(error, "거부에 실패했습니다"), "err");
    } finally {
      setActionId(null);
    }
  };
  const onNoteKey = (e: KeyboardEvent<HTMLInputElement>, id: string) => {
    if (e.key === "Enter") void handleReject(id);
    if (e.key === "Escape") cancelReject();
  };

  if (!data)
    return loading ? (
      <Loading label="레퍼런스를 불러오는 중입니다." />
    ) : (
      <Empty alert={failed}>레퍼런스를 불러오지 못했습니다</Empty>
    );
  const { stats, references } = data;

  return (
    <div className={a.panel} data-tab="references">
      {/* 통계 카드 */}
      <dl className={a.stats} aria-label="검토 현황">
        <div className={a.stat}>
          <dt>대기</dt>
          <dd data-tone="warn">{stats.pending}</dd>
        </div>
        <div className={a.stat}>
          <dt>승인</dt>
          <dd data-tone="ok">{stats.approved}</dd>
        </div>
        <div className={a.stat}>
          <dt>거부</dt>
          <dd data-tone="err">{stats.rejected}</dd>
        </div>
      </dl>

      {/* 대기 중 레퍼런스 목록 */}
      <section aria-label="대기 중 레퍼런스" aria-busy={loading || undefined}>
        <SectionHead
          title={`대기 중 레퍼런스 (${references.length}건)`}
          action={
            <RefreshButton
              disabled={loading}
              onClick={() => {
                cancelReject();
                reload();
              }}
            />
          }
        />
        {references.length === 0 ? (
          <Empty>대기 중인 레퍼런스가 없습니다</Empty>
        ) : (
          <ul className={a.list}>
            {references.map((ref) => (
              <li key={ref.id} className={a.card}>
                <div className={a.refRow}>
                  <div className={a.refMain}>
                    <div className={a.refMeta}>
                      {ref.questionNumber != null && (
                        <b className={a.refNo}>{ref.questionNumber}번</b>
                      )}
                      {ref.confidence != null && (
                        <ConfidenceBadge confidence={ref.confidence} />
                      )}
                      <DifficultyBadge difficulty={ref.difficulty} />
                      {ref.questionType && (
                        <span className={a.chip}>
                          {QUESTION_TYPE_LABELS[ref.questionType] ??
                            ref.questionType}
                        </span>
                      )}
                    </div>

                    {ref.examPaperTitle && (
                      <p className={a.refPaper}>
                        {ref.examPaperTitle}
                        {ref.grade && (
                          <span className={a.faint}> · {ref.grade}</span>
                        )}
                      </p>
                    )}
                    {ref.topic && <p className={a.refTopic}>{ref.topic}</p>}
                    {ref.aiComment && (
                      <p className={a.refComment}>{ref.aiComment}</p>
                    )}

                    <p className={a.faint}>{formatDate(ref.createdAt)}</p>
                  </div>

                  <div className={a.refActions}>
                    {rejectNoteId === ref.id ? (
                      <>
                        <input
                          type="text"
                          className={a.noteInput}
                          aria-label="거부 사유"
                          placeholder="거부 사유"
                          maxLength={1000}
                          value={rejectNote}
                          onChange={(e) => setRejectNote(e.target.value)}
                          onKeyDown={(e) => onNoteKey(e, ref.id)}
                        />
                        <button
                          type="button"
                          className={`${w.primaryButton} ${a.dangerFill}`}
                          disabled={actionId !== null}
                          onClick={() => void handleReject(ref.id)}
                        >
                          확인
                        </button>
                        <button
                          type="button"
                          className={`${w.outlineButton} ${a.squareButton}`}
                          aria-label="거부 취소"
                          onClick={cancelReject}
                        >
                          <Icon name="close" size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={w.primaryButton}
                          disabled={actionId !== null}
                          onClick={() => void handleApprove(ref.id)}
                        >
                          <Icon name="check" size={16} />
                          승인
                        </button>
                        <button
                          type="button"
                          className={`${w.outlineButton} ${a.dangerText}`}
                          disabled={actionId !== null}
                          onClick={() => {
                            setRejectNoteId(ref.id);
                            setRejectNote("");
                          }}
                        >
                          <Icon name="close" size={16} />
                          거부
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ══════════════════════════════════════
   피드백/학습 탭
   ══════════════════════════════════════ */

function FeedbackLearningTab({ notify }: { notify: Notify }) {
  const feedback = useLoad(listFeedback, () =>
    notify("피드백을 불러오지 못했습니다", "err"),
  );
  const patterns = useLoad(listLearnedPatterns, () =>
    notify("학습 패턴을 불러오지 못했습니다", "err"),
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const result = await runPatternLearning();
      // 처리할 피드백이 없으면 원본 서버의 그 문장을 낸다(원본 화면은 늘 «완료»만 냈다)
      notify(result.message ?? "패턴 학습이 완료되었습니다");
      patterns.reload();
      feedback.reload();
    } catch (error) {
      notify(failText(error, "패턴 학습에 실패했습니다"), "err");
    } finally {
      setAnalyzing(false);
    }
  };
  const handleToggle = async (pattern: LearnedPattern) => {
    setTogglingId(pattern.id);
    try {
      await setPatternActive(pattern.id, !pattern.isActive);
      patterns.setData(
        (prev) =>
          prev?.map((p) =>
            p.id === pattern.id ? { ...p, isActive: !p.isActive } : p,
          ) ?? prev,
      );
    } catch (error) {
      notify(failText(error, "변경에 실패했습니다"), "err");
    } finally {
      setTogglingId(null);
    }
  };

  const feedbacks = feedback.data;
  const patternList = patterns.data;

  return (
    <div className={a.panel} data-tab="feedback">
      {/* 피드백 목록 */}
      <section
        aria-label="피드백 목록"
        aria-busy={feedback.loading || undefined}
      >
        <SectionHead
          title="피드백 목록"
          action={
            <RefreshButton
              disabled={feedback.loading}
              onClick={() => feedback.reload()}
            />
          }
        />
        {!feedbacks ? (
          feedback.loading ? (
            <Loading label="피드백을 불러오는 중입니다." />
          ) : (
            <Empty alert>피드백을 불러오지 못했습니다</Empty>
          )
        ) : feedbacks.length === 0 ? (
          <Empty>접수된 피드백이 없습니다</Empty>
        ) : (
          <div className={lib.library} style={{ padding: 0 }}>
            <div className={lib.board}>
              <table
                className={`${lib.table} ${a.table}`}
                aria-label="피드백 목록"
              >
                <colgroup>
                  <col className={a.colNo} />
                  <col className={a.colKind} />
                  <col className={a.colStatus} />
                  <col />
                  <col className={a.colDate} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">문항</th>
                    <th scope="col">유형</th>
                    <th scope="col">상태</th>
                    <th scope="col">코멘트</th>
                    <th scope="col" className={a.right}>
                      일시
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {feedbacks.map((fb) => (
                    <tr key={fb.id}>
                      <td className={a.strong}>
                        {fb.questionNumber != null
                          ? `${fb.questionNumber}번`
                          : "-"}
                      </td>
                      <td>
                        <span className={a.chip}>
                          {FEEDBACK_TYPE_LABELS[fb.feedbackType] ||
                            fb.feedbackType}
                        </span>
                      </td>
                      <td>
                        <span
                          className={a.chip}
                          data-tone={STATUS_TONES[fb.status] || undefined}
                        >
                          {STATUS_LABELS[fb.status] || fb.status}
                        </span>
                      </td>
                      <td className={a.ellipsis} title={fb.comment ?? ""}>
                        {fb.comment || "-"}
                      </td>
                      <td className={`${a.right} ${a.faint}`}>
                        {formatDate(fb.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 학습 패턴 */}
      <section aria-label="학습 패턴" aria-busy={patterns.loading || undefined}>
        <SectionHead
          title={`학습 패턴 (${patternList?.length ?? 0}개)`}
          action={
            <button
              type="button"
              className={w.primaryButton}
              disabled={analyzing}
              onClick={() => void handleAnalyze()}
            >
              {analyzing ? "학습 중…" : "패턴 학습 실행"}
            </button>
          }
        />
        {!patternList ? (
          patterns.loading ? (
            <Loading label="학습 패턴을 불러오는 중입니다." />
          ) : (
            <Empty alert>학습 패턴을 불러오지 못했습니다</Empty>
          )
        ) : patternList.length === 0 ? (
          <Empty>
            {'학습된 패턴이 없습니다. "패턴 학습 실행"을 클릭하세요.'}
          </Empty>
        ) : (
          <ul className={a.list}>
            {patternList.map((p) => (
              <li
                key={p.id}
                className={a.card}
                data-off={p.isActive ? undefined : true}
              >
                <div className={a.patternRow}>
                  <div className={a.patternMain}>
                    <div className={a.refMeta}>
                      <span className={a.patternType}>{p.patternType}</span>
                      <ConfidenceBadge confidence={p.confidence} />
                      {!p.isActive && <span className={a.chip}>비활성</span>}
                    </div>
                    <p className={a.refTopic}>{p.description}</p>
                    <p className={a.faint}>
                      {formatDate(p.updatedAt)} 업데이트
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={p.isActive}
                    aria-label={`${p.patternType} ${p.isActive ? "비활성화" : "활성화"}`}
                    title={p.isActive ? "비활성화" : "활성화"}
                    className={a.switchButton}
                    disabled={togglingId === p.id}
                    onClick={() => void handleToggle(p)}
                  >
                    <span className={a.track} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ══════════════════════════════════════
   난이도 보정 탭
   ══════════════════════════════════════ */

function CalibrationTab({ notify }: { notify: Notify }) {
  const {
    data: stats,
    loading,
    reload,
  } = useLoad(readCalibrationStats, () =>
    notify("보정 통계를 불러오지 못했습니다", "err"),
  );
  const [recomputing, setRecomputing] = useState(false);
  const recompute = async () => {
    setRecomputing(true);
    try {
      const result = await recomputeCalibration();
      notify(`편향 측정 갱신 완료 (버킷 ${result.appliedBuckets}개)`);
      reload();
    } catch (error) {
      notify(failText(error, "편향 측정 갱신에 실패했습니다"), "err");
    } finally {
      setRecomputing(false);
    }
  };

  if (!stats)
    return loading ? (
      <Loading label="보정 통계를 불러오는 중입니다." />
    ) : (
      <Empty>데이터가 없습니다.</Empty>
    );
  const bl = biasLabel(stats.globalBias);

  return (
    <div className={a.panel} data-tab="calibration">
      {/* 안내 + 재계산 */}
      <div className={a.guide}>
        <p>
          선생님 교정은 <strong>해당 시험 분석에 즉시 반영</strong>됩니다. 누적
          교정은 AI 난이도 품질을 <strong>측정하는 벤치마크</strong>로만 쓰이며,
          새 분석에 자동 반영되지 않습니다.
        </p>
        <button
          type="button"
          className={w.primaryButton}
          onClick={() => void recompute()}
          disabled={recomputing}
        >
          {recomputing ? "갱신 중…" : "편향 측정 갱신"}
        </button>
      </div>

      {/* KPI 카드 */}
      <dl className={a.kpis} aria-label="보정 요약">
        <div className={a.stat}>
          <dt>전역 편향</dt>
          <dd>
            {stats.globalBias >= 0 ? "+" : ""}
            {stats.globalBias.toFixed(2)}
          </dd>
          <dd className={a.kpiNote} data-tone={bl.tone}>
            {bl.text}
          </dd>
        </div>
        <div className={a.stat}>
          <dt>교정 표본</dt>
          <dd>{stats.totalCorrections.toLocaleString("ko-KR")}</dd>
          <dd className={a.kpiNote}>
            교정 비율 {(stats.correctionRate * 100).toFixed(1)}%
          </dd>
        </div>
        <div className={a.stat}>
          <dt>분석 문항</dt>
          <dd>{stats.totalAnalyzedQuestions.toLocaleString("ko-KR")}</dd>
          <dd className={a.kpiNote}>누적 분석 기준</dd>
        </div>
      </dl>

      {/* 버킷별 보정 */}
      <section aria-label="버킷별 편향">
        <SectionHead title="유형 × AI난이도 버킷별 편향(측정)" />
        {stats.buckets.length === 0 ? (
          <Empty>
            아직 교정 데이터가 없습니다. 분석본의 문항 난이도를 교정하면 측정이
            시작됩니다.
          </Empty>
        ) : (
          <div className={lib.library} style={{ padding: 0 }}>
            <div className={lib.board}>
              <table
                className={`${lib.table} ${a.table}`}
                aria-label="버킷별 편향"
              >
                <colgroup>
                  <col />
                  <col className={a.colNum} />
                  <col className={a.colNum} />
                  <col className={a.colWide} />
                  <col className={a.colNum} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">버킷 (유형 · AI난이도)</th>
                    <th scope="col" className={a.center}>
                      표본
                    </th>
                    <th scope="col" className={a.center}>
                      평균 Δ
                    </th>
                    <th scope="col" className={a.center}>
                      방향일관
                    </th>
                    <th scope="col" className={a.center}>
                      적용
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.buckets.map((b) => (
                    <tr key={b.key}>
                      <td>
                        {QTYPE_KO[b.questionType] || b.questionType} ·{" "}
                        {b.aiLevel}
                      </td>
                      <td className={`${a.center} ${a.numeric}`}>
                        {b.sampleCount}
                      </td>
                      <td
                        className={`${a.center} ${a.numeric} ${a.strong}`}
                        data-zero={b.meanDelta === 0 ? true : undefined}
                      >
                        {b.meanDelta >= 0 ? "+" : ""}
                        {b.meanDelta.toFixed(1)}
                      </td>
                      <td className={a.center}>
                        <span
                          aria-label={b.consistent ? "일관" : "일관하지 않음"}
                        >
                          {b.consistent ? "✓" : "–"}
                        </span>
                      </td>
                      <td className={a.center}>
                        {b.applied ? (
                          <span className={a.chip} data-tone="ok">
                            적용
                          </span>
                        ) : (
                          <span className={a.faint}>대기</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className={`${a.faint} ${a.note}`}>
          표본 5건 이상 + 방향 일관성 70% 이상 + |평균 Δ| ≥ 0.5 인 버킷만 자동
          적용됩니다(과보정 방지).
        </p>
      </section>
    </div>
  );
}

/* ══════════════════════════════════════
   강사 탭 — 지점 고르기 + 명단 + 이름 고치기 + 사용 현황 + 활동 로그 창
   ══════════════════════════════════════ */

type TeacherRef = { id: string; name: string; username: string };

/** 원본 TeacherActivityLogModal — 긴 목록 창은 공용 고르기 창 틀(PickerDialog)에 얹는다 */
function TeacherActivityLog({
  teacher,
  notify,
  onClose,
  returnFocus,
}: {
  teacher: TeacherRef;
  notify: Notify;
  onClose: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  const { data, loading } = useLoad(
    () => readTeacherLog(teacher.id),
    (error) =>
      notify(failText(error, "활동 로그를 불러오지 못했습니다"), "err"),
  );
  const events = data?.events ?? [];
  return (
    <PickerDialog
      title={`${teacher.name} 활동 로그`}
      titleAside={
        <span className={`${a.mono} ${a.titleAside}`}>{teacher.username}</span>
      }
      size="fit"
      onClose={onClose}
      returnFocus={returnFocus}
      footer={
        <>
          <span>총 {events.length}건 (최대 500건)</span>
          <span className={a.footRight}>분석 · 총평 · 글 작성 · 복사 통합</span>
        </>
      }
    >
      {loading && !data ? (
        <p className={`${a.empty} ${a.bare}`} role="status">
          활동 로그를 불러오는 중입니다.
        </p>
      ) : events.length === 0 ? (
        <Empty bare>활동 기록이 없습니다</Empty>
      ) : (
        <ol className={a.log}>
          {events.map((e, i) => (
            <li key={`${e.type}-${e.timestamp}-${i}`}>
              <span className={`${a.chip} ${a.logType}`}>
                {ACTIVITY_LABELS[e.type]}
              </span>
              <span className={a.mono}>{formatTimestamp(e.timestamp)}</span>
              <span className={a.logSchool}>
                {e.examPaper?.schoolName ?? "학교 미상"}
              </span>
              <span className={a.logTitle} title={e.examPaper?.title ?? ""}>
                {e.examPaper?.title ?? "(시험지 정보 없음)"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </PickerDialog>
  );
}

/** 지점 고르기 — 화면에는 고른 지점 한 줄과 단추 하나(D-159), 목록은 고르기 창 안 */
function BranchPicker({
  branches,
  selectedId,
  onPick,
  onClose,
  returnFocus,
}: {
  branches: readonly BranchOption[];
  selectedId: string | null;
  onPick: (branch: BranchOption) => void;
  onClose: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <PickerDialog
      title="강사 현황을 볼 지점 고르기"
      size="fit"
      doneLabel="닫기"
      doneTone="plain"
      onClose={onClose}
      returnFocus={returnFocus}
    >
      {branches.length === 0 ? (
        <Empty bare>등록된 지점이 없습니다</Empty>
      ) : (
        <ul className={a.pickList}>
          {branches.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                className={`${w.outlineButton} ${a.pickButton}`}
                aria-pressed={b.id === selectedId}
                onClick={() => onPick(b)}
              >
                {b.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </PickerDialog>
  );
}

function TeachersTab({
  notify,
  initialBranchId,
  onBranchChange,
}: {
  notify: Notify;
  initialBranchId: string | null;
  onBranchChange: (branchId: string) => void;
}) {
  const branches = useLoad(listBranchOptions, () =>
    notify("지점 목록을 불러오지 못했습니다", "err"),
  );
  const [branchId, setBranchId] = useState<string | null>(initialBranchId);
  const [tick, setTick] = useState(0);
  /** 받은 명단 — 어느 지점 · 몇 번째 요청의 것인지와 함께(읽는 중은 그 둘로 센다) */
  const [result, setResult] = useState<{
    key: string;
    branchId: string;
    rows: readonly TeacherUsageRow[] | null;
    failed: boolean;
    /** 「최근 활동 N분 전」의 기준 — 명단을 받은 때 */
    at: number;
  } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherRef | null>(
    null,
  );
  const [picking, setPicking] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const pickOpener = useRef<HTMLButtonElement | null>(null);

  const branchName =
    branches.data?.find((b) => b.id === branchId)?.name ?? null;
  const key = `${branchId}:${tick}`;
  useEffect(() => {
    if (!branchId) return;
    let alive = true;
    listTeacherUsage(branchId).then(
      (rows) => {
        if (alive)
          setResult({ key, branchId, rows, failed: false, at: Date.now() });
      },
      (error: unknown) => {
        if (!alive) return;
        setResult((prev) => ({
          key,
          branchId,
          rows: prev?.branchId === branchId ? prev.rows : null,
          failed: true,
          at: prev?.at ?? Date.now(),
        }));
        notify(failText(error, "강사 명단을 불러오지 못했습니다"), "err");
      },
    );
    return () => {
      alive = false;
    };
  }, [key, branchId, notify]);
  const current = result && result.branchId === branchId ? result : null;
  const rows = current?.rows ?? null;
  const failed = current?.failed ?? false;
  const loading = branchId !== null && result?.key !== key;

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };
  const pick = (branch: BranchOption) => {
    setPicking(false);
    cancelEdit();
    if (branch.id === branchId) return;
    setBranchId(branch.id);
    onBranchChange(branch.id);
  };

  const startEdit = (row: TeacherUsageRow) => {
    setEditingId(row.id);
    setEditName(row.name);
  };
  const saveEdit = async (row: TeacherUsageRow) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      notify("이름을 입력하세요", "warn");
      return;
    }
    setSaving(true);
    try {
      const saved = await renameTeacher(row.id, trimmed, row.updatedAt);
      notify("이름이 저장되었습니다");
      setResult(
        (prev) =>
          prev && {
            ...prev,
            rows:
              prev.rows?.map((r) =>
                r.id === row.id
                  ? { ...r, name: saved.name, updatedAt: saved.updatedAt }
                  : r,
              ) ?? null,
          },
      );
      cancelEdit();
    } catch (error) {
      notify(failText(error, "저장에 실패했습니다"), "err");
    } finally {
      setSaving(false);
    }
  };

  const count = (n: number) => (
    <span className={a.count} data-zero={n === 0 ? true : undefined}>
      {n}
    </span>
  );
  const now = current?.at ?? 0;

  return (
    <div className={a.panel} data-tab="teachers">
      <div>
        <div className={a.sectionHead}>
          <p className={a.lead}>
            {branchId && rows
              ? `${branchName ?? "고른 지점"} 강사 ${rows.length}명 · 분석/총평/글 작성 누적 통계`
              : "지점별 강사 · 분석/총평/글 작성 누적 통계"}
          </p>
          <span className={a.tools}>
            <span>
              <button
                type="button"
                className={w.outlineButton}
                disabled={!branches.data}
                onClick={(e) => {
                  pickOpener.current = e.currentTarget;
                  setPicking(true);
                }}
              >
                {branchName ? `지점 고르기 · ${branchName}` : "지점 고르기"}
              </button>
              {branchId && (
                <RefreshButton
                  disabled={loading}
                  onClick={() => {
                    cancelEdit();
                    setTick((t) => t + 1);
                  }}
                />
              )}
            </span>
          </span>
        </div>

        {!branchId ? (
          <Empty>지점을 고르세요</Empty>
        ) : !rows ? (
          loading ? (
            <Loading label="강사 명단을 불러오는 중입니다." />
          ) : (
            <Empty alert={failed}>강사 명단을 불러오지 못했습니다</Empty>
          )
        ) : rows.length === 0 ? (
          <Empty>등록된 강사가 없습니다</Empty>
        ) : (
          <div
            className={lib.library}
            style={{ padding: 0 }}
            aria-busy={loading || undefined}
          >
            <div className={lib.board}>
              <div className={a.scroll}>
                <table
                  className={`${lib.table} ${a.table} ${a.teacherTable}`}
                  aria-label="강사 사용 현황"
                >
                  <colgroup>
                    <col className={a.colId} />
                    <col />
                    <col className={a.colCount} />
                    <col className={a.colCount} />
                    <col className={a.colCount} />
                    <col className={a.colCount} />
                    <col className={a.colRecent} />
                    <col className={a.colLog} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">아이디</th>
                      <th scope="col">이름 (분석자 표시)</th>
                      <th scope="col" className={a.center}>
                        분석
                      </th>
                      <th scope="col" className={a.center}>
                        총평
                      </th>
                      <th scope="col" className={a.center}>
                        블로그 글
                      </th>
                      <th scope="col" className={a.center}>
                        총 작업
                      </th>
                      <th scope="col">최근 활동</th>
                      <th scope="col">
                        <span className={a.sr}>활동 로그</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id}>
                        <td className={a.mono}>{row.username}</td>
                        <td>
                          {editingId === row.id ? (
                            <div className={a.nameCell}>
                              <input
                                type="text"
                                className={a.nameInput}
                                aria-label="이름 (분석자 표시)"
                                maxLength={50}
                                value={editName}
                                disabled={saving}
                                onChange={(e) => setEditName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") void saveEdit(row);
                                  if (e.key === "Escape") cancelEdit();
                                }}
                              />
                              <button
                                type="button"
                                className={a.iconBtn}
                                aria-label="이름 저장"
                                title="저장"
                                disabled={saving}
                                onClick={() => void saveEdit(row)}
                              >
                                <Icon name="check" size={16} />
                              </button>
                              <button
                                type="button"
                                className={a.iconBtn}
                                aria-label="이름 고치기 취소"
                                title="취소"
                                disabled={saving}
                                onClick={cancelEdit}
                              >
                                <Icon name="close" size={16} />
                              </button>
                            </div>
                          ) : (
                            <div className={a.nameCell}>
                              <span className={a.nameText}>{row.name}</span>
                              <button
                                type="button"
                                className={a.iconBtn}
                                aria-label={`${row.name} 이름 수정`}
                                title="이름 수정"
                                onClick={() => startEdit(row)}
                              >
                                <Icon name="pen" size={16} />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className={`${a.center} ${a.numeric}`}>
                          {count(row.stats.analyzeCount)}
                        </td>
                        <td className={`${a.center} ${a.numeric}`}>
                          {count(row.stats.commentaryCount)}
                        </td>
                        <td className={`${a.center} ${a.numeric}`}>
                          {count(row.stats.articleCount)}
                        </td>
                        <td className={`${a.center} ${a.numeric} ${a.strong}`}>
                          {row.stats.totalActions}
                        </td>
                        <td className={a.faint}>
                          {formatRelative(row.stats.lastActivity, now)}
                        </td>
                        <td className={a.right}>
                          <button
                            type="button"
                            className={`${w.outlineButton} ${a.logButton}`}
                            aria-label={`${row.name} 활동 로그 보기`}
                            onClick={(e) => {
                              opener.current = e.currentTarget;
                              setSelectedTeacher({
                                id: row.id,
                                name: row.name,
                                username: row.username,
                              });
                            }}
                          >
                            활동 로그
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <p className={`${a.faint} ${a.note}`}>
          활동 로그 단추를 누르면 시간순 활동 로그를 볼 수 있고, 이름 옆 펜
          단추로 분석자 표시 이름을 바꿀 수 있습니다.
        </p>
      </div>

      {picking && branches.data && (
        <BranchPicker
          branches={branches.data}
          selectedId={branchId}
          onPick={pick}
          onClose={() => setPicking(false)}
          returnFocus={pickOpener}
        />
      )}
      {selectedTeacher && (
        <TeacherActivityLog
          teacher={selectedTeacher}
          notify={notify}
          onClose={() => setSelectedTeacher(null)}
          returnFocus={opener}
        />
      )}
    </div>
  );
}

/* ══════════════════════════════════════
   분석 관리 — 하위 탭
   ══════════════════════════════════════ */

/** 주소만 바꾼다(서버에 다시 묻지 않는다) — 다시 열면 같은 탭 · 같은 지점이 선다 */
function writeAddress(tab: AdminTabKey, branchId: string | null) {
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${adminTabSearch(tab, branchId)}`,
  );
}

export function AnalysisAdmin({
  initialTab = "references",
  initialBranchId = null,
}: {
  initialTab?: AdminTabKey;
  initialBranchId?: string | null;
}) {
  const [tab, setTab] = useState<AdminTabKey>(initialTab);
  const [branchId, setBranchId] = useState<string | null>(initialBranchId);
  const [notice, notify] = useNotice();
  const uid = useId();
  const tabRefs = useRef<
    Partial<Record<AdminTabKey, HTMLButtonElement | null>>
  >({});

  const choose = (next: AdminTabKey) => {
    setTab(next);
    writeAddress(next, branchId);
  };
  // 탭 줄의 화살표 — 고른 탭만 Tab 차례에 있다(시안 그대로) · 화살표로 옆 탭
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = ADMIN_TAB_KEYS.indexOf(tab);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const to =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? ADMIN_TAB_KEYS.length - 1
          : step
            ? (i + step + ADMIN_TAB_KEYS.length) % ADMIN_TAB_KEYS.length
            : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = ADMIN_TAB_KEYS[to];
    choose(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className={a.root}>
      <div
        role="tablist"
        aria-label="분석 관리"
        className={`${tv.tabs} ${a.tabs}`}
        onKeyDown={onTabKey}
      >
        {ADMIN_TAB_KEYS.map((id) => (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[id] = el;
            }}
            type="button"
            role="tab"
            id={`${uid}-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`${uid}-panel`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => choose(id)}
          >
            {ADMIN_TAB_LABELS[id]}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${uid}-panel`}
        aria-labelledby={`${uid}-tab-${tab}`}
        className={a.body}
      >
        {tab === "references" && <ReferenceTab notify={notify} />}
        {tab === "feedback" && <FeedbackLearningTab notify={notify} />}
        {tab === "calibration" && <CalibrationTab notify={notify} />}
        {tab === "teachers" && (
          <TeachersTab
            notify={notify}
            initialBranchId={branchId}
            onBranchChange={(id) => {
              setBranchId(id);
              writeAddress("teachers", id);
            }}
          />
        )}
        {tab === "schools" && <SchoolsTab notify={notify} />}
        {tab === "uploads" && <UploadsTab notify={notify} />}
        {tab === "quality" && <QualityTab notify={notify} />}
      </div>

      <p className={a.toast} role="status" data-tone={notice?.tone}>
        {notice?.text}
      </p>
    </div>
  );
}
