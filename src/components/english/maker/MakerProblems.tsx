import type { EnglishDraftIssue } from "@/contracts/english.contract";

import type { EnglishMakerState } from "./useEnglishMaker";
import s from "./maker.module.css";

export function IssueList({ issues }: { issues: EnglishDraftIssue[] }) {
  return (
    <ul>
      {issues.map((issue, index) => (
        <li key={index}>
          <b>
            {issue.question === null ? "초안" : `${issue.question + 1}번 문항`}
          </b>{" "}
          {issue.message}
        </li>
      ))}
    </ul>
  );
}

/** 만들지 못한 까닭 — 조건이 모자란 것과 요청이 실패한 것 */
export default function MakerProblems({ maker }: { maker: EnglishMakerState }) {
  const { issues, makeFailure } = maker;
  if (!issues.length && !makeFailure) return null;
  return (
    <div role="alert" className={s.alert}>
      {issues.map((message) => (
        <p key={message}>{message}</p>
      ))}
      {makeFailure ? <p>{makeFailure.message}</p> : null}
      {makeFailure?.issues.length ? (
        <IssueList issues={makeFailure.issues} />
      ) : null}
    </div>
  );
}
