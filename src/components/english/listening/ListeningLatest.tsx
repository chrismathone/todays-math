import type { ListeningSetDetail } from "@/contracts/englishListeningHttp.contract";
import s from "./ListeningTeacherWorkspace.module.css";

/** 저장이 부딪혔을 때 최신 저장본을 보여 주고 고르게 한다 */
export function ListeningLatest({
  latest,
  onReplace,
  onKeep,
}: {
  latest: ListeningSetDetail;
  onReplace: () => void;
  onKeep: () => void;
}) {
  return (
    <section className={s.formSection} aria-label="최신 저장본 비교">
      <h2>최신 저장본 · 개정 {latest.revision}</h2>
      <p>{latest.document.title || "제목 없는 초안"}</p>
      <p>{latest.document.provenance.basis}</p>
      {latest.document.groups.map((group, i) => (
        <details key={group.id}>
          <summary>묶음 {i + 1} 저장된 대본과 문항</summary>
          <p className={s.transcript}>{group.transcript.text}</p>
          {group.questions.map((q) => (
            <p key={q.id}>{q.prompt}</p>
          ))}
        </details>
      ))}
      <div className={s.actions}>
        <button type="button" onClick={onReplace}>
          최신 저장본으로 바꾸기
        </button>
        <button type="button" onClick={onKeep}>
          현재 입력 유지
        </button>
      </div>
    </section>
  );
}
