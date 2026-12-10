"use client";

import { useId } from "react";

import type {
  SchoolTrendCardView,
  TrendDashboardView,
  TrendInsightState,
} from "@/contracts/examAnalysisTrends.contract";
import Icon from "@/components/unified/WorkspaceIcon";
import lib from "@/components/unified/PrivateLibrary.module.css";
import {
  TREND_DIFF_LABELS,
  TREND_FORMAT_LABELS,
  TREND_TYPE_LABELS,
} from "@/lib/exam-analysis/trendKeys";

import { BranchPickerField, type BranchPickerProps } from "./BranchPicker";
import { useExamSubject } from "../examSubject";
import { useLevelColors } from "./levelColors";
import t from "./SchoolTrends.module.css";
import { KST_OFFSET_MS } from "@/lib/kstDate";

/**
 * 기출분석 «학교 경향» 탭의 화면 — 시안 H1 `/dev/exam-analysis-hifi` «학교 경향»을 그대로 옮겼다
 * (원본: mathlab `exam-analysis/admin/trends/page.tsx` 출제 경향 분석).
 * 차례(필터 바 → 통계 4칸 → 난이도 · 유형 · 형식 → 과목·학년별 → 출제 특징 → 단원 TOP 10 → AI 인사이트 →
 * 학교별 경향)와 문구는 원본, 틀은 오늘의수학 것, 난이도만 코발트 밝기 계단이다.
 *
 * 원장님 2026-12-07: [인사이트 생성] · [데이터 집계] 단추가 없다 — 시험지 분석이 끝나면 배치가 저절로 다시
 * 만든다. 집계 · 인사이트 모두 같은 시험은 한 장만 센다.
 *
 * 이 파일은 그리기만 한다 — 읽기는 `SchoolTrendsPanel`, 시안은 지어낸 자료를 같은 화면에 넣는다.
 */

const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"] as const;

/** 학교별 난이도 판정(상 · 중상 · 중 · 하) 4단계를 같은 계단에 얹는다 — 하 1 · 중 3 · 중상 4 · 상 5 */
const SCHOOL_LEVEL_STEP: Record<string, number> = {
  하: 1,
  중: 3,
  중상: 4,
  상: 5,
};

/** «12월 7일 14:20» — 한국 시각. 읽을 수 없으면 null */
export function formatInsightTime(iso: string): string | null {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  const k = new Date(ms + KST_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}`;
}

export interface SchoolTrendsViewProps {
  grade: string;
  onGradeChange(grade: string): void;
  schoolSearch: string;
  onSchoolSearchChange(search: string): void;
  onRefresh(): void;
  /** null = 아직 못 읽었다 */
  dashboard: TrendDashboardView | null;
  insight: TrendInsightState | null;
  schoolTrends: SchoolTrendCardView[] | null;
  schoolExpanded: boolean;
  onSchoolExpandedChange(open: boolean): void;
  error?: string | null;
  /** 최고관리자만 — 어느 지점을 볼지 고른다(원장 · 강사는 주지 않는다) */
  branchPicker?: BranchPickerProps;
  /** 빈 화면의 «시험지를 업로드하고…» 줄 — 올릴 지점이 없는 최고관리자는 끈다 */
  uploadHint?: boolean;
}

export function SchoolTrendsView(props: SchoolTrendsViewProps) {
  const panelId = useId();
  // 과목 판 — 수학이 기본, 오늘 영어 «기출분석»(2026-12-08)은 영어 유형 라벨 · 장미색 난이도 계단
  const subject = useExamSubject();
  const { levelColor, levelInk } = useLevelColors();
  const typeLabel = (key: string) =>
    subject.typeLabelOf(key) ?? TREND_TYPE_LABELS[key] ?? key;
  const { dashboard: data, insight: state, schoolExpanded } = props;
  const stats = data?.stats;
  const insight = state?.kind === "scope" ? state.insight : null;
  const insightTime =
    state?.kind === "scope" && state.generatedAt
      ? formatInsightTime(state.generatedAt)
      : null;
  const schoolTrends = props.schoolTrends ?? [];

  return (
    <div className={t.root}>
      {/* ── 필터 바 ── */}
      <div className={lib.library} style={{ padding: 0 }}>
        <div
          className={`${lib.filterBar} ${t.bar}`}
          role="group"
          aria-label="출제 경향 거르기"
        >
          {props.branchPicker && <BranchPickerField {...props.branchPicker} />}
          <div className={lib.filterSelects}>
            <span
              className={`${lib.filterField} ${t.only}`}
              data-active={props.grade ? true : undefined}
            >
              <span className={lib.filterName} aria-hidden="true">
                학년
              </span>
              <select
                aria-label="학년"
                value={props.grade}
                onChange={(e) => props.onGradeChange(e.target.value)}
              >
                <option value="">전체 학년</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </span>
          </div>
          <div className={lib.filterFind}>
            <input
              type="search"
              className={lib.filterSearch}
              aria-label="학교명 검색"
              placeholder="학교명 검색..."
              value={props.schoolSearch}
              onChange={(e) => props.onSchoolSearchChange(e.target.value)}
            />
            <span className={lib.filterEnd}>
              <button type="button" onClick={props.onRefresh}>
                새로고침
              </button>
            </span>
          </div>
        </div>
      </div>

      {props.error && (
        <p className={lib.error} role="alert">
          {props.error}
        </p>
      )}

      {data && stats && (
        <>
          {/* ── 통계 카드 4개 ── */}
          <section className={t.stats} aria-label="분석 요약">
            <StatCard
              label="분석된 시험지"
              value={`${stats.totalExams}개`}
              note={
                data.duplicatesSkipped > 0
                  ? `같은 시험 사본 ${data.duplicatesSkipped}장 제외`
                  : undefined
              }
            />
            <StatCard
              label="전체 문항 수"
              value={`${stats.totalQuestions}문항`}
            />
            <StatCard
              label="시험지당 평균"
              value={`${stats.avgQuestionsPerExam}문항`}
            />
            <StatCard
              label="평균 신뢰도"
              value={`${stats.avgConfidence}%`}
              accent
            />
          </section>

          {stats.totalExams > 0 && (
            <>
              {/* ── 분포 셋 — 난이도 · 유형 · 형식 (원장님 2026-12-07 «카드 크기 맞게 · 디자인 개편 괜찮음»).
                   셋 다 같은 막대 줄로 그리고 한 줄에 나란히 세워 높이를 맞춘다. 난이도만 코발트 계단,
                   유형 · 형식은 분류라 코발트 한 색 */}
              <div className={t.trio}>
                <section className={t.card} aria-labelledby={`${panelId}-diff`}>
                  <h3 id={`${panelId}-diff`} className={t.title}>
                    난이도 분포
                  </h3>
                  <ul className={t.diffList}>
                    {data.distributions.difficulty.map((d) => (
                      <DistRow
                        key={d.difficulty}
                        name={TREND_DIFF_LABELS[d.difficulty] || d.difficulty}
                        count={d.count}
                        pct={d.pct}
                        extra={`평균 ${d.avgPoints}점`}
                        color={levelColor(d.difficulty)}
                        ink={levelInk(d.difficulty)}
                      />
                    ))}
                  </ul>
                </section>

                <section className={t.card} aria-labelledby={`${panelId}-type`}>
                  <h3 id={`${panelId}-type`} className={t.title}>
                    문항 유형 분포
                  </h3>
                  <ul className={t.diffList}>
                    {data.distributions.questionType.map((x) => (
                      <DistRow
                        key={x.questionType}
                        name={typeLabel(x.questionType)}
                        count={x.count}
                        pct={x.pct}
                        extra={`난이도 ${TREND_DIFF_LABELS[x.avgDifficulty] || x.avgDifficulty}`}
                        extraTitle="평균 난이도"
                      />
                    ))}
                  </ul>
                </section>

                <section className={t.card} aria-labelledby={`${panelId}-fmt`}>
                  <h3 id={`${panelId}-fmt`} className={t.title}>
                    문항 형식 분포
                  </h3>
                  <ul className={t.diffList}>
                    {data.distributions.questionFormat.map((f) => (
                      <DistRow
                        key={f.format}
                        name={TREND_FORMAT_LABELS[f.format] || f.format}
                        count={f.count}
                        pct={f.pct}
                        extra={`평균 ${f.avgPoints}점`}
                      />
                    ))}
                  </ul>
                </section>
              </div>

              {/* ── 과목·학년별 출제 분포 — 한 줄 전체 · 줄마다 막대와 포함 단원 (topic 첫 세그먼트 집계이지 교과서가 아니다) ── */}
              {data.subjectTrends.length > 0 && (
                <section className={t.card} aria-labelledby={`${panelId}-subj`}>
                  <h3 id={`${panelId}-subj`} className={t.title}>
                    과목·학년별 출제 분포
                  </h3>
                  <ul className={t.subjects}>
                    {data.subjectTrends.map((x) => (
                      <li key={x.subject} className={t.subjectRow}>
                        <span className={t.diffName}>{x.subject}</span>
                        <span className={t.track}>
                          <span
                            className={t.fill}
                            style={{
                              width: `${Math.max(x.pct, 5)}%`,
                              background: "var(--learn-accent)",
                              color: "var(--learn-on-accent)",
                            }}
                          >
                            {x.count}문항
                          </span>
                        </span>
                        <span className={t.subjectPct}>{x.pct}%</span>
                        <span className={t.subjectChapters}>
                          {x.chapters.length > 0 && (
                            <>
                              포함 단원:{" "}
                              {x.chapters
                                .slice(0, 4)
                                .map((c) => `· ${c}`)
                                .join(" ")}
                              {x.chapters.length > 4 &&
                                ` 외 ${x.chapters.length - 4}개`}
                            </>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* ── 출제 특징 통계 4카드 ── */}
              {data.featureCards.length > 0 && (
                <section className={t.card} aria-labelledby={`${panelId}-feat`}>
                  <h3 id={`${panelId}-feat`} className={t.title}>
                    출제 특징 통계
                  </h3>
                  <ul className={t.features}>
                    {data.featureCards.map((c) => (
                      <li key={c.key} className={t.tile}>
                        <div className={t.muted}>{c.label}</div>
                        <div className={t.featureValue}>{c.value}</div>
                        <div className={t.muted}>{c.description}</div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* ── 단원별 출제 빈도 TOP 10 ── */}
              {data.topicFrequency.length > 0 && (
                <section
                  className={`${t.card} ${t.cardFlush}`}
                  aria-labelledby={`${panelId}-top`}
                >
                  <h3
                    id={`${panelId}-top`}
                    className={`${t.title} ${t.flushTitle}`}
                  >
                    단원별 출제 빈도 TOP 10
                  </h3>
                  <div className={t.tableWrap}>
                    <table
                      className={lib.table}
                      aria-labelledby={`${panelId}-top`}
                    >
                      <thead>
                        <tr>
                          <th scope="col" className={lib.numberCell}>
                            순위
                          </th>
                          <th scope="col">단원</th>
                          <th
                            scope="col"
                            className={`${t.center} ${t.colCount}`}
                          >
                            문항 수
                          </th>
                          <th scope="col" className={`${t.center} ${t.colPct}`}>
                            비율
                          </th>
                          <th
                            scope="col"
                            className={`${t.center} ${t.colDiff}`}
                          >
                            평균 난이도
                          </th>
                          <th
                            scope="col"
                            className={`${t.right} ${t.colPoints}`}
                          >
                            배점 합계
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.topicFrequency.map((x, i) => (
                          <tr key={x.topic}>
                            <td className={`${lib.numberCell} ${t.rank}`}>
                              {i + 1}
                            </td>
                            <td>{x.topic}</td>
                            <td className={t.center}>{x.count}문항</td>
                            <td className={`${t.center} ${t.mutedCell}`}>
                              {x.pct}%
                            </td>
                            <td className={t.center}>
                              <span
                                className={t.badge}
                                style={{
                                  background: levelColor(x.avgDifficulty),
                                  color: levelInk(x.avgDifficulty),
                                }}
                              >
                                {/* 원본: shared DIFFICULTY_LABELS(숫자 그대로)가 먼저 잡힌다 */}
                                {x.avgDifficulty}
                              </span>
                            </td>
                            <td className={`${t.right} ${t.strong}`}>
                              {x.totalPoints}점
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* ── AI 트렌드 인사이트 ── */}
              <section className={t.card} aria-labelledby={`${panelId}-ai`}>
                <div className={t.cardHead}>
                  <h3 id={`${panelId}-ai`} className={t.title}>
                    AI 트렌드 인사이트
                  </h3>
                  {insight && state?.kind === "scope" && (
                    <span className={t.muted}>
                      시험지 {state.sampleSize}장 기준
                      {insightTime ? ` · ${insightTime} 갱신` : ""}
                    </span>
                  )}
                </div>

                {insight ? (
                  <div className={t.insight}>
                    <p className={t.lead}>{insight.overallTrend}</p>
                    <div className={t.insightCols}>
                      <div>
                        <h4 className={t.subTitle}>핵심 출제 패턴</h4>
                        <ul className={t.bullets}>
                          {insight.keyPatterns.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className={t.subTitle}>시험 대비 팁</h4>
                        <ul className={t.bullets}>
                          {insight.preparationTips.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <p className={t.note}>{insight.difficultyAnalysis}</p>
                    <p className={t.note}>{insight.topicFocus}</p>
                  </div>
                ) : (
                  <p className={t.hint}>
                    {state?.kind === "manySchools"
                      ? `학교 ${state.count}곳이 검색됐습니다. 학교를 하나로 좁히면 그 학교의 인사이트가 보입니다.`
                      : "이 조건의 인사이트가 없습니다."}
                  </p>
                )}
                <p className={t.foot}>
                  시험지 분석이 끝나면 저절로 다시 만듭니다. 같은 시험은 한 장만
                  셉니다.
                </p>
              </section>

              {/* ── 학교별 출제 경향 (접이식) ── */}
              <section
                className={`${t.card} ${t.cardFlush}`}
                aria-label="학교별 출제 경향"
              >
                <h3 className={t.accTitle}>
                  <button
                    type="button"
                    className={t.accButton}
                    aria-expanded={schoolExpanded}
                    aria-controls={panelId}
                    onClick={() =>
                      props.onSchoolExpandedChange(!schoolExpanded)
                    }
                  >
                    학교별 출제 경향
                    <span
                      className={t.chev}
                      data-open={schoolExpanded || undefined}
                    >
                      <Icon name="down" size={18} />
                    </span>
                  </button>
                </h3>

                {schoolExpanded && (
                  <div id={panelId} className={t.accBody}>
                    <p className={`${t.aggRow} ${t.muted}`}>
                      {schoolTrends.length}개 학교 데이터 · 시험지 분석이 끝나면
                      저절로 다시 집계합니다
                    </p>

                    {schoolTrends.length > 0 ? (
                      <ul className={t.schoolGrid}>
                        {schoolTrends.map((x) => (
                          <li key={x.id}>
                            <SchoolTrendCard trend={x} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={t.hint}>집계된 데이터가 없습니다.</p>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {stats.totalExams === 0 && (
            <div className={t.empty}>
              <p>분석된 시험지가 없습니다</p>
              {props.uploadHint !== false && (
                <p className={t.muted}>시험지를 업로드하고 분석을 실행하세요</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ───────────── 서브 컴포넌트 ───────────── */

/** 분포 한 줄 — 이름 · 막대(문항 수) · 비율 · 덧말. 난이도 · 유형 · 형식이 같은 줄을 쓴다 */
function DistRow({
  name,
  count,
  pct,
  extra,
  extraTitle,
  color = "var(--learn-accent)",
  ink = "var(--learn-on-accent)",
}: {
  name: string;
  count: number;
  pct: number;
  extra: string;
  extraTitle?: string;
  color?: string;
  ink?: string;
}) {
  return (
    <li className={t.diffRow}>
      <span className={t.diffName}>{name}</span>
      <span className={t.track}>
        <span
          className={t.fill}
          style={{
            width: `${Math.max(pct, 5)}%`,
            background: color,
            color: ink,
          }}
        >
          {count}문항
        </span>
      </span>
      <span className={t.muted}>{pct}%</span>
      <span className={t.muted} title={extraTitle}>
        {extra}
      </span>
    </li>
  );
}

function StatCard({
  label,
  value,
  accent,
  note,
}: {
  label: string;
  value: string;
  accent?: boolean;
  note?: string;
}) {
  return (
    <div className={t.stat}>
      <p className={t.muted}>{label}</p>
      <p className={t.statValue} data-accent={accent || undefined}>
        {value}
      </p>
      {note && <p className={t.muted}>{note}</p>}
    </div>
  );
}

function SchoolTrendCard({ trend }: { trend: SchoolTrendCardView }) {
  const { levelColor, levelInk } = useLevelColors();
  const dist = Object.entries(trend.difficultyDistribution).filter(
    ([, v]) => v > 0,
  );
  const total = Object.values(trend.difficultyDistribution).reduce(
    (s, n) => s + n,
    0,
  );
  const step = trend.difficultyLevel
    ? SCHOOL_LEVEL_STEP[trend.difficultyLevel]
    : undefined;
  const summary = dist
    .map(([k, v]) => `${TREND_DIFF_LABELS[k] || k} ${v}문항`)
    .join(", ");
  return (
    <article className={t.school}>
      <div className={t.schoolHead}>
        <span>
          <span className={t.tileName}>{trend.schoolName || "전체"}</span>
          <span className={t.muted}>
            {" "}
            {trend.grade} · {trend.period}
          </span>
        </span>
        {trend.difficultyLevel && step !== undefined && (
          <span
            className={t.badge}
            style={{ background: levelColor(step), color: levelInk(step) }}
          >
            난이도 {trend.difficultyLevel}
          </span>
        )}
      </div>

      <p className={t.muted}>표본 {trend.sampleSize}건</p>

      {/* 난이도 분포 미니 바 */}
      <div
        className={t.miniBar}
        role="img"
        aria-label={`난이도 분포 — ${summary}`}
      >
        {dist.map(([k, v]) => (
          <span
            key={k}
            title={`${TREND_DIFF_LABELS[k] || k}: ${v}문항`}
            style={{
              width: `${(v / Math.max(total, 1)) * 100}%`,
              background: levelColor(k),
            }}
          />
        ))}
      </div>

      {/* 집중 단원 */}
      {trend.focusAreas.length > 0 && (
        <ul className={t.chips}>
          {trend.focusAreas.slice(0, 3).map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
