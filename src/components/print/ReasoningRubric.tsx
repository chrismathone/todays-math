import { MathText } from "@/components/math/MathText";
import { DescriptiveScore } from "./DescriptiveScore";
import { solutionParagraphs, type RubricPageItem } from "./reasoningLayout";
import s from "./DescriptivePaper.module.css";
import layout from "./ReasoningRubric.module.css";

/** The single-response strategy rubric awards method and answer separately.
 * Each criterion, its alternatives and its common errors share one row.
 * Its full score already contains the observable evidence. */
export function ReasoningRubric({ number, data, slice }: RubricPageItem) {
  const criteria = data.rubric.criteria;
  const paragraphs = solutionParagraphs(data.modelAnswer);
  const start = slice?.start ?? 0;
  const end = slice?.end ?? paragraphs.length + criteria.length;
  const first = start === 0;
  const last = end === paragraphs.length + criteria.length;
  const solution = paragraphs.slice(start, end);
  const rows = criteria.slice(
    Math.max(0, start - paragraphs.length),
    Math.max(0, end - paragraphs.length),
  );
  const answer = criteria.find((c) => c.role === "answer");
  const carry = [
    ...new Set(
      criteria
        .filter((c) => c.carryForward.fromFactKeys.length)
        .map((c) => c.carryForward.condition),
    ),
  ];
  return (
    <section
      className={`${s.rubric} ${layout.part}`}
      data-reasoning-rubric={number}
      data-reasoning-continuation={!first || undefined}
      data-dense-rubric="true"
    >
      <h3 className={layout.heading}>
        문 {number} ·{" "}
        {first ? "서술형" : solution.length ? "풀이 계속" : "채점표 계속"}
        {first && <DescriptiveScore points={data.rubric.totalPoints} />}
      </h3>
      {first && answer && (
        <div className={layout.conclusion} data-reasoning-answer>
          <strong>정답</strong> <MathText text={answer.expected} />
        </div>
      )}
      {solution.length > 0 && (
        <div className={layout.solution} data-reasoning-solution>
          {solution.map((paragraph, i) => (
            <div key={start + i} data-reasoning-paragraph={start + i}>
              <MathText text={paragraph} />
            </div>
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <div className={layout.table} data-reasoning-table>
          <table>
            <caption>문 {number}의 기준별 채점표</caption>
            <thead>
              <tr>
                <th scope="col">항목</th>
                <th scope="col">점수별 기준</th>
                <th scope="col">다른 풀이와 흔한 오류</th>
                <th scope="col">기록</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.criterionId} data-criterion={c.criterionId}>
                  <th scope="row">{c.role === "answer" ? "결론" : "과정"}</th>
                  <td>
                    <div>
                      <strong>{c.points}점</strong>{" "}
                      <MathText text={c.scoring.full} />
                    </div>
                    {c.scoring.partial.map((p) => (
                      <div key={p.points}>
                        <strong>{p.points}점</strong>{" "}
                        <MathText text={p.condition} />
                      </div>
                    ))}
                    <div>
                      <strong>0점</strong> <MathText text={c.scoring.zero} />
                    </div>
                  </td>
                  <td>
                    <div>
                      <strong>인정</strong>{" "}
                      <MathText text={c.alternatives.join(" / ")} />
                    </div>
                    <div>
                      <strong>주의</strong>{" "}
                      <MathText text={c.errors.join(" / ")} />
                    </div>
                  </td>
                  <td>
                    <div className={s.marks}>
                      {[
                        c.points,
                        ...c.scoring.partial.map((p) => p.points),
                        0,
                      ].map((n) => (
                        <span key={n}>□ {n}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {last && (
        <div className={layout.ending} data-reasoning-ending>
          {carry.map((text) => (
            <div key={text} className={s.reasoningCarry} data-reasoning-carry>
              <MathText text={text} /> 앞의 계산 오류를 다시 감점하지 않는다.
            </div>
          ))}
          <p className={s.total} data-reasoning-total>
            <strong>
              문 {number} 서술형 합계 ______ / {data.rubric.totalPoints}점
            </strong>
          </p>
        </div>
      )}
    </section>
  );
}
