"use client";

import { useState, type ReactNode } from "react";

import w from "@/components/unified/Workroom.module.css";
import {
  FEEDBACK_TYPE_LABELS,
  FIELD_KO,
  PATTERN_KO,
  STATUS_LABELS,
  biasLabelShort,
  formatDate,
  formatTimestamp,
} from "@/lib/exam-analysis/admin/display";

import { readEvolution, recomputeCalibration } from "./adminClient";
import a from "./AnalysisAdmin.module.css";
import {
  Empty,
  Loading,
  RefreshButton,
  failText,
  useLoad,
  type Notify,
} from "./parts";

/**
 * 품질 지표 — mathlab `admin/evolution`(교정 벤치마크 콘솔)의 절 차례 · 문구 · 계산.
 * 교사 교정이 얼마나 쌓였고 AI 품질이 어떤지 보는 «측정» 화면이다 — 새 분석에 자동 반영하지 않는다.
 * 원본 절의 색(초록 · 주황 · 회색)은 왼쪽 줄 하나로 줄였다(작동 · 수집 · 참고).
 */

const EDIT_FIELDS = [
  "difficulty",
  "points",
  "topic",
  "question_type",
  "ability_domain",
] as const;
const LOG_FIELDS = [
  "difficulty",
  "topic",
  "points",
  "question_type",
  "ability_domain",
] as const;
const REFERENCE_STATUS: Record<string, string> = {
  pending: "대기",
  approved: "승인",
  rejected: "거부",
};

function Kpi({
  label,
  value,
  ok,
}: {
  label: string;
  value: number;
  ok?: boolean;
}) {
  return (
    <div className={a.stat}>
      <dt>{label}</dt>
      <dd className={a.statSmall} data-tone={ok ? "ok" : undefined}>
        {value.toLocaleString("ko-KR")}
      </dd>
    </div>
  );
}

function Section({
  tone,
  title,
  desc,
  children,
}: {
  tone?: "ok" | "warn";
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <section className={a.section} data-tone={tone} aria-label={title}>
      <header>
        <h3>{title}</h3>
        <p>{desc}</p>
      </header>
      {children}
    </section>
  );
}

const lastTopic = (topic: string) => topic.split(" > ").pop();

export function QualityTab({ notify }: { notify: Notify }) {
  const { data, loading, reload } = useLoad(readEvolution, (error) =>
    notify(failText(error, "관측 데이터를 불러오지 못했습니다"), "err"),
  );
  const [recomputing, setRecomputing] = useState(false);
  const recompute = async () => {
    setRecomputing(true);
    try {
      const r = await recomputeCalibration();
      notify(`편향 측정 갱신 완료 (버킷 ${r.appliedBuckets}개)`);
      reload();
    } catch (error) {
      notify(failText(error, "편향 측정 갱신에 실패했습니다"), "err");
    } finally {
      setRecomputing(false);
    }
  };

  if (!data)
    return loading ? (
      <Loading label="관측 데이터를 불러오는 중입니다." />
    ) : (
      <div className={a.panel} data-tab="quality">
        <Empty alert>관측 데이터를 불러오지 못했습니다</Empty>
        <span>
          <button
            type="button"
            className={w.outlineButton}
            onClick={() => reload()}
          >
            다시 시도
          </button>
        </span>
      </div>
    );

  const { collected, correctionLog: log } = data;

  return (
    <div
      className={a.panel}
      data-tab="quality"
      aria-busy={loading || undefined}
    >
      <div className={a.sectionHead}>
        <p className={a.lead}>
          교사 교정 누적 측정 — 무엇이 수집되고, AI 품질이 어떤지 (자동 반영
          아님)
        </p>
        <RefreshButton disabled={loading} onClick={() => reload()} />
      </div>

      {/* 규모 */}
      <dl className={a.kpis} data-cols="4" aria-label="규모">
        <Kpi label="분석본" value={data.scale.analyses} />
        <Kpi label="분석 문항" value={data.scale.totalQuestions} />
        <Kpi label="시험지" value={data.scale.examPapers} />
        <Kpi label="학교 DB" value={data.scale.schools} />
      </dl>

      {/* 작동 중 — 전 필드 편향 측정 */}
      <Section
        tone="ok"
        title="측정 — 교사 교정 누적 편향"
        desc="선생님 교정 → 누적 → 편향 측정. 난이도·배점(수치) + 단원·유형·능력(범주). 새 분석에 자동 적용하지 않음(측정 전용)."
      >
        <span>
          <button
            type="button"
            className={w.primaryButton}
            disabled={recomputing}
            onClick={() => void recompute()}
          >
            {recomputing ? "갱신 중…" : "전 필드 편향 측정 갱신"}
          </button>
        </span>

        <div>
          <p className={a.subHead}>수치형 (델타 보정)</p>
          <div className={a.fieldGrid}>
            {data.numericFields.map((f) => {
              const bl = biasLabelShort(f.applied.globalBias);
              return (
                <div key={f.field} className={a.fieldCard}>
                  <div className={a.fieldCardHead}>
                    <span>{FIELD_KO[f.field] || f.field}</span>
                    <span data-tone={bl.tone}>{bl.text}</span>
                  </div>
                  <p className={a.faint}>
                    편향{" "}
                    <b className={a.bias}>
                      {f.applied.globalBias >= 0 ? "+" : ""}
                      {f.applied.globalBias.toFixed(2)}
                    </b>{" "}
                    · 버킷 {f.applied.appliedBuckets} · 표본{" "}
                    {f.applied.totalCorrections}
                  </p>
                  <p className={a.faint}>
                    현재 누적 {f.live.totalCorrections}건
                    {f.pendingDelta > 0 && (
                      <span className={a.warnLine}>
                        {" "}
                        · +{f.pendingDelta} 측정 전(갱신 권장)
                      </span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <p className={a.subHead}>범주형 (혼동맵)</p>
          <ul className={a.list}>
            {data.categoricalFields.map((f) => (
              <li key={f.field} className={a.fieldCard}>
                <div className={a.fieldCardHead}>
                  <span>{f.ko}</span>
                  <span>
                    교정 {f.totalCorrections}건 · 적용 혼동 {f.appliedGroups}
                  </span>
                </div>
                {f.topConfusions.length === 0 ? (
                  <p className={a.faint}>아직 혼동 데이터 없음</p>
                ) : (
                  <ul className={a.chips}>
                    {f.topConfusions.map((c, i) => (
                      <li key={i} className={a.pair}>
                        <span className={a.faint}>{c.ai || "∅"}</span>
                        <span className={a.arrow} aria-hidden="true">
                          →
                        </span>
                        <b>
                          <span>{c.dominant}</span>
                        </b>
                        <span className={a.faint}>
                          {Math.round(c.dominantFrac * 100)}%·{c.total}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>

        {data.recentCorrections.length > 0 && (
          <div>
            <p className={a.subHead}>최근 교정 내역 (AI → 선생님)</p>
            <ul className={a.chips}>
              {data.recentCorrections.map((c, i) => (
                <li
                  key={i}
                  className={a.pair}
                  title={
                    c.school
                      ? `${c.school}${c.at ? ` · ${formatDate(c.at)}` : ""}`
                      : ""
                  }
                >
                  <span className={a.faint}>
                    {FIELD_KO[c.field] || c.field}
                  </span>
                  <span className={a.mono}>{c.ai}</span>
                  <span className={a.arrow} aria-hidden="true">
                    →
                  </span>
                  <b className={a.mono}>{c.teacher}</b>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      {/* 수집 중 */}
      <Section
        tone="warn"
        title="수집 — 교사 교정·피드백 (측정·검토용)"
        desc="교사 교정·피드백이 DB에 누적됩니다. 새 분석에 자동 반영하지 않고, 분석 화면의 수동 교정과 AI 품질 측정에만 사용."
      >
        <dl className={a.kpis} data-cols="6" aria-label="수동 교정">
          <Kpi
            label="총 교정 문항"
            value={collected.manualEdits.totalEditedQuestions}
          />
          {EDIT_FIELDS.map((f) => {
            const n = collected.manualEdits.perField[f] ?? 0;
            return <Kpi key={f} label={FIELD_KO[f]} value={n} ok={n > 0} />;
          })}
        </dl>

        <div className={a.fieldCard}>
          <div className={a.fieldCardHead}>
            <span>피드백 (ExamFeedback)</span>
            <span>총 {collected.feedback.total}건</span>
          </div>
          <ul className={a.chips}>
            {Object.entries(collected.feedback.byType).map(([k, v]) => (
              <li key={k} className={a.chip}>
                {FEEDBACK_TYPE_LABELS[k] || k} {v}
              </li>
            ))}
            {Object.entries(collected.feedback.byStatus).map(([k, v]) => (
              <li key={k} className={a.chip}>
                {STATUS_LABELS[k] || k} {v}
              </li>
            ))}
          </ul>
          {collected.feedback.total > 0 &&
            collected.feedback.withCorrectionValue === 0 && (
              <p className={a.warnLine}>
                구체 교정값(correction) 0건 — UI가 유형/텍스트만 전송. 행동
                가능한 신호로 미전환.
              </p>
            )}
        </div>

        <div className={a.fieldCard}>
          <div className={a.fieldCardHead}>
            <span>학습 패턴 (LearnedPattern)</span>
            <span>
              총 {collected.patterns.total} · 자동적용{" "}
              {collected.patterns.autoApplied}
            </span>
          </div>
          {collected.patterns.total === 0 ? (
            <p className={a.faint}>
              아직 생성된 패턴이 없습니다 (피드백 3건↑ 누적 시 생성).
            </p>
          ) : (
            <>
              <ul className={a.rows}>
                {collected.patterns.list.slice(0, 8).map((p, i) => (
                  <li key={i}>
                    <b>{PATTERN_KO[p.patternType] || p.patternType}</b>
                    <span className={a.faint}>
                      신뢰 {Math.round(p.confidence * 100)}% · {p.sourceCount}건
                    </span>
                    {p.isAutoApplied && (
                      <span className={a.chip} data-tone="info">
                        자동적용
                      </span>
                    )}
                    {!p.hasConcreteRule && (
                      <span className={a.chip} data-tone="warn">
                        텍스트 지시만
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {collected.patterns.concreteRuleCount === 0 && (
                <p className={a.warnLine}>
                  구체 보정값 없음 — 프롬프트에 모호한 텍스트만 주입돼 효과
                  불확실(빈 껍데기).
                </p>
              )}
            </>
          )}
        </div>

        <div className={a.fieldCard}>
          <div className={a.fieldCardHead}>
            <span>레퍼런스 앵커 (ExamQuestionReference)</span>
            <span>총 {collected.references.total}건</span>
          </div>
          {collected.references.total === 0 ? (
            <p className={a.faint}>수집된 레퍼런스 없음</p>
          ) : (
            <ul className={a.chips}>
              {Object.entries(collected.references.byStatus).map(([k, v]) => (
                <li
                  key={k}
                  className={a.chip}
                  data-tone={
                    k === "approved"
                      ? "ok"
                      : k === "pending"
                        ? "warn"
                        : undefined
                  }
                >
                  {REFERENCE_STATUS[k] || k} {v}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>

      {/* 참고 신호 */}
      <Section
        title="참고 신호 — 생성물 품질 대용 지표"
        desc="재생성·복사 횟수는 생성물(총평·블로그) 품질의 대용 지표. 측정·검토 참고용."
      >
        <dl className={a.kpis} aria-label="참고 신호">
          <Kpi
            label="총평지 생성/재생성"
            value={data.generative.commentaryRuns}
          />
          <Kpi label="블로그 글 생성" value={data.generative.articleRuns} />
          <Kpi
            label="글 복사(품질 통과 신호)"
            value={data.generative.copyEvents}
            ok
          />
        </dl>
        <p className={a.faint}>
          복사 이벤트 = 「이 글을 실제 사용함」 → 좋은 출력 신호. 향후 few-shot
          앵커로 활용 가능.
        </p>
      </Section>

      {/* 교정 수집 로그 */}
      <Section
        tone="ok"
        title={`교정 수집 로그 — 자주 보정되는 패턴 (총 ${log.total.toLocaleString("ko-KR")}건)`}
        desc="선생님이 보정한 모든 이벤트를 불변 기록(빈도·반복·시계열). AI 자동 반영 없음 — 측정·관측 + 향후 안전한 고도화 토대."
      >
        {log.total === 0 ? (
          <p className={a.faint}>
            아직 수집된 교정 이벤트가 없습니다. (난이도·단원·배점·유형·능력 보정
            시 자동 기록됨)
          </p>
        ) : (
          <>
            <dl className={a.kpis} data-cols="5" aria-label="필드별 교정">
              {LOG_FIELDS.map((f) => {
                const n = log.perField[f] ?? 0;
                return <Kpi key={f} label={FIELD_KO[f]} value={n} ok={n > 0} />;
              })}
            </dl>

            <div>
              <p className={a.subHead}>자주 보정되는 패턴 TOP</p>
              {log.patternRanking.length === 0 ? (
                <p className={a.faint}>—</p>
              ) : (
                <ul className={a.rows}>
                  {log.patternRanking.map((p, i) => (
                    <li key={i}>
                      <span className={a.chip} data-tone="info">
                        {FIELD_KO[p.field] ?? p.field}
                      </span>
                      <span className={a.mono}>
                        {p.ai ?? "–"} → <b>{p.to ?? "–"}</b>
                      </span>
                      {p.topic && (
                        <span className={a.faint}>· {lastTopic(p.topic)}</span>
                      )}
                      <span className={a.push}>{p.count}회</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className={a.subHead}>반복 교정 문항 (2회 이상)</p>
              {log.repeatQuestions.length === 0 ? (
                <p className={a.faint}>반복 교정된 문항 없음</p>
              ) : (
                <ul className={a.chips}>
                  {log.repeatQuestions.map((r, i) => (
                    <li key={i} className={a.pair}>
                      <span>{r.school ?? "?"}</span>
                      <b>{r.questionNumber}번</b>
                      <span className={a.faint}>
                        {FIELD_KO[r.field] ?? r.field}
                      </span>
                      <b className={a.warnLine}>{r.count}회</b>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className={a.subHead}>최근 교정 이벤트</p>
              <ul className={a.events}>
                {log.recentEvents.map((e, i) => (
                  <li key={i}>
                    <span className={a.chip}>
                      {FIELD_KO[e.field] ?? e.field}
                    </span>
                    <span className={a.mono}>
                      {e.from ?? e.ai ?? "–"} → <b>{e.to ?? "–"}</b>
                    </span>
                    {e.topic && (
                      <span className={a.faint}>{lastTopic(e.topic)}</span>
                    )}
                    <span className={a.faint}>
                      · {e.school ?? "?"} {e.questionNumber}번
                    </span>
                    <span className={`${a.push} ${a.faint}`}>
                      {formatTimestamp(e.at)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </Section>
    </div>
  );
}
