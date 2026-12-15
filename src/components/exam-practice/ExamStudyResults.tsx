import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import UnifiedProblem from "@/components/unified/UnifiedProblem";
import { MathText, SolutionText } from "@/components/math/MathText";
import { useRef, useState } from "react";
import { adoptReasoningForReview, studyProblem } from "./examStudyClient";
import s from "./ExamPracticeWorkspace.module.css";

const coverageText = {
  full: "완결 과제 연습",
  component: "기초 요소 연습",
  unverified: "대응 확인 전",
  unavailable: "현재 제공 없음",
} as const;

export function ExamStudyResults({
  result,
  busy,
  onRegenerate,
  onOutput,
  allowBankReview = false,
  adopting = false,
  setAdopting,
}: {
  allowBankReview?: boolean;
  adopting?: boolean;
  setAdopting?: (value: boolean) => void;
  result: ExamStudyGeneration;
  busy: boolean;
  onRegenerate: () => void;
  onOutput: () => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [handled, setHandled] = useState<string[]>([]);
  const [notice, setNotice] = useState<{
    error: boolean;
    message: string;
  } | null>(null);
  const inFlight = useRef(false);
  const scope = result.schoolEvidence;
  const canAdopt =
    allowBankReview &&
    setAdopting &&
    !scope &&
    result.status === "complete" &&
    result.recipe.format === "서술형" &&
    result.recipe.maxPerFamily === 1 &&
    !!result.questions.length &&
    result.questions.every(
      (q) =>
        q.familyId.startsWith("reasoning-") &&
        q.questionType === "서술형" &&
        q.rubric?.revision === 2,
    );
  const available = result.questions
    .map((q) => q.id)
    .filter((id) => !handled.includes(id));
  const changeChoice = (ids: string[]) => {
    setChosen(ids);
    setNotice(null);
  };
  const save = async () => {
    if (
      !canAdopt ||
      busy ||
      adopting ||
      inFlight.current ||
      !chosen.length ||
      !setAdopting
    )
      return;
    inFlight.current = true;
    setNotice(null);
    setAdopting(true);
    try {
      const counts = await adoptReasoningForReview(result, chosen);
      setHandled((previous) => [...previous, ...chosen]);
      setChosen([]);
      setNotice({
        error: false,
        message: [
          counts.created
            ? `${counts.created}문항을 검수 대기에 담았습니다.`
            : "",
          counts.existing
            ? `이미 담긴 ${counts.existing}문항은 기존 상태를 유지했습니다.`
            : "",
        ]
          .filter(Boolean)
          .join(" "),
      });
    } catch (e) {
      setNotice({
        error: true,
        message:
          e instanceof Error
            ? e.message
            : "문제은행에 담지 못했습니다. 다시 시도해 주세요.",
      });
    } finally {
      inFlight.current = false;
      setAdopting(false);
    }
  };
  const formats = result.questions.reduce<Record<string, number>>(
    (acc, item) => {
      acc[item.questionType] = (acc[item.questionType] ?? 0) + 1;
      return acc;
    },
    {},
  );
  return (
    <section
      className={s.results}
      aria-labelledby="study-result-title"
      aria-busy={busy || adopting}
    >
      <header className={s.resultHeader}>
        <div>
          <h2 id="study-result-title">만든 연습 {result.deliveredCount}문항</h2>
          <p className={s.muted}>
            {result.status === "complete"
              ? "선택한 연습 범위를 채웠습니다."
              : result.status === "partial"
                ? "현재 제공할 수 있는 범위의 연습입니다."
                : "선택한 조건으로 제공할 문항이 없습니다."}
          </p>
          {result.deliveredCount > 0 && (
            <p className={s.muted}>
              {Object.entries(formats)
                .map(([name, n]) => `${name} ${n}`)
                .join(" · ")}
            </p>
          )}
        </div>
        <button
          type="button"
          className={s.secondary}
          onClick={onRegenerate}
          disabled={busy || adopting}
        >
          이어서 새 문항 만들기
        </button>
      </header>
      {scope && (
        <p className={s.notice}>
          검토 자료: {scope.sourceYear}년 {scope.semester}학기 {scope.round} ·{" "}
          {scope.visibleCount}/{scope.totalCount}문항 확인
          {scope.unknownCount > 0
            ? ` · ${scope.unknownCount}문항은 확인 전`
            : ""}
          . 학교 전체의 출제 경향과 실측 난도는 확인 전입니다.
        </p>
      )}
      {result.warnings.length > 0 && (
        <ul className={s.notices}>
          {[...new Set(result.warnings)].map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      {result.requirements.length > 0 && (
        <details className={s.coverage}>
          <summary>연습 범위와 부족한 부분 확인</summary>
          <ul>
            {result.requirements.map((row) => (
              <li key={row.id}>
                <strong>{row.title}</strong>
                <span>
                  {coverageText[row.status]} · {row.delivered}/{row.requested}
                  문항
                </span>
                {row.reason && <p>{row.reason}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
      {canAdopt && (
        <div className={s.bankReview}>
          <strong>문제은행 검수 대기</strong>
          <p>
            담을 문항을 선택하세요. 검수에서 승인한 문항만 시험지와 교재에
            사용할 수 있습니다.
          </p>
          {available.length > 0 && (
            <div className={s.actions}>
              <button
                type="button"
                className={s.secondary}
                disabled={busy || adopting}
                onClick={() =>
                  changeChoice(
                    chosen.length === available.length ? [] : available,
                  )
                }
              >
                {chosen.length === available.length
                  ? "검수 선택 해제"
                  : "검수 전체 선택"}
              </button>
              <button
                type="button"
                className={s.primary}
                disabled={busy || adopting || !chosen.length}
                onClick={() => void save()}
              >
                {adopting
                  ? "담는 중…"
                  : `${chosen.length}문항 검수 대기에 담기`}
              </button>
            </div>
          )}
          {notice && (
            <p
              className={notice.error ? s.error : s.muted}
              role={notice.error ? "alert" : "status"}
            >
              {notice.message}
            </p>
          )}
        </div>
      )}
      <ol className={s.questions} key={result.digest}>
        {result.questions.map((item, index) => {
          const problem = studyProblem(item);
          return (
            <li className={s.question} key={item.logicalKey}>
              <header>
                <span className={s.questionNumber}>{index + 1}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>
                    {item.questionType} · {item.difficulty}
                  </p>
                </div>
                {canAdopt && (
                  <label className={s.bankChoice}>
                    {handled.includes(item.id) ? (
                      <span>담기 완료</span>
                    ) : (
                      <>
                        <input
                          type="checkbox"
                          aria-label={`${index + 1}번 검수 선택`}
                          disabled={busy || adopting}
                          checked={chosen.includes(item.id)}
                          onChange={(e) =>
                            changeChoice(
                              e.target.checked
                                ? [...chosen, item.id]
                                : chosen.filter((id) => id !== item.id),
                            )
                          }
                        />
                        검수 선택
                      </>
                    )}
                  </label>
                )}
              </header>
              <UnifiedProblem problem={problem} />
              <details className={s.answer}>
                <summary>정답·풀이 보기</summary>
                <p className={s.answerLabel}>정답</p>
                <MathText text={item.answer} as="div" />
                {problem.nativeDescriptive ? (
                  <>
                    <p className={s.answerLabel}>풀이</p>
                    <SolutionText
                      text={problem.nativeDescriptive.modelAnswer}
                    />
                    <p className={s.answerLabel}>난이도 판단 근거</p>
                    <MathText text={item.difficultyBasis.join(" ")} as="div" />
                    <p className={s.answerLabel}>
                      채점 기준 · 총{" "}
                      {problem.nativeDescriptive.rubric.totalPoints}점
                    </p>
                    <ol className={s.marks}>
                      {problem.nativeDescriptive.rubric.criteria.map(
                        (criterion) => (
                          <li key={criterion.criterionId}>
                            <strong>{criterion.points}점</strong>{" "}
                            <MathText
                              text={
                                criterion.role === "answer"
                                  ? criterion.scoring.full
                                  : criterion.expected
                              }
                            />
                            {criterion.scoring.partial.map((part) => (
                              <div key={part.points}>
                                {part.points}점 ·{" "}
                                <MathText text={part.condition} />
                              </div>
                            ))}
                            <div>
                              0점 · <MathText text={criterion.scoring.zero} />
                            </div>
                            <div>
                              다른 풀이 ·{" "}
                              <MathText
                                text={criterion.alternatives.join(" / ")}
                              />
                            </div>
                            <div>
                              흔한 오류 ·{" "}
                              <MathText text={criterion.errors.join(" / ")} />
                            </div>
                          </li>
                        ),
                      )}
                    </ol>
                    <p className={s.muted}>
                      앞에서 계산을 틀려도 그 값을 사용한 다음 추론이 옳으면
                      해당 방법 점수를 인정합니다.
                    </p>
                  </>
                ) : (
                  <>
                    <p className={s.answerLabel}>
                      풀이{item.rubric ? "와 채점 기준" : ""}
                    </p>
                    <SolutionText text={problem.solution} />
                  </>
                )}
              </details>
            </li>
          );
        })}
      </ol>
      {result.deliveredCount > 0 && (
        <div className={s.outputAction}>
          <button
            type="button"
            className={s.primary}
            disabled={busy || adopting}
            onClick={onOutput}
          >
            양식 구성·출력으로
          </button>
          {result.status !== "complete" && (
            <p className={s.muted}>
              제공된 {result.deliveredCount}문항을 범위 연습으로 출력합니다.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
