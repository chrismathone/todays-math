import { MathText } from "@/components/math/MathText";
import type { DescriptivePrintItem } from "@/lib/print/descriptive";
import { DescriptiveScore } from "./DescriptiveScore";
import s from "./DescriptivePaper.module.css";

/** The single-response strategy rubric awards method and answer separately.
 * Each criterion, its alternatives and its common errors share one row.
 * Its full score already contains the observable evidence. */
export function ReasoningRubric({ number, data }: DescriptivePrintItem) {
  const criteria = data.rubric.criteria;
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
      className={s.rubric}
      data-reasoning-rubric
      data-dense-rubric="true"
    >
      <h3>
        문 {number} · 서술형{" "}
        <DescriptiveScore points={data.rubric.totalPoints} />
      </h3>
      {answer && (
        <div className={s.conclusion}>
          <strong>정답</strong> <MathText text={answer.expected} />
        </div>
      )}
      <div className={s.reasoningSteps} data-reasoning-solution>
        {data.modelAnswer.split("\n").map((step, i) => (
          <div key={i}>
            <MathText text={step} />
          </div>
        ))}
      </div>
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
          {criteria.map((c, i) => (
            <tr key={c.criterionId} data-criterion={c.criterionId}>
              <th scope="row">
                {c.role === "answer" ? "결론" : "과정 " + (i + 1)}
              </th>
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
                  <strong>주의</strong> <MathText text={c.errors.join(" / ")} />
                </div>
              </td>
              <td>
                <div className={s.marks}>
                  {[c.points, ...c.scoring.partial.map((p) => p.points), 0].map(
                    (n) => (
                      <span key={n}>□ {n}</span>
                    ),
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {carry.map((text) => (
        <div key={text} className={s.reasoningCarry}>
          <MathText text={text} /> 앞의 계산 오류를 다시 감점하지 않는다.
        </div>
      ))}
    </section>
  );
}
