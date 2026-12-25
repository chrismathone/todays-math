"use client";

/**
 * 오늘 영어 «시험지 만들기» — 지문 문항 은행에서 담는 시험지(2026-12-26 원장님 «수학처럼»).
 * 흐름은 수학과 같은 `ExamBuilder` 이고, 문항의 모습은 «문제 추출» ④ 의 지면 부품 그대로다 — 검토한 모습이 곧 종이다.
 */
import dynamic from "next/dynamic";
import { useMemo, useState, type ReactNode } from "react";

import ExamBuilder from "@/components/exam-builder/ExamBuilder";
import panel from "@/components/exam-builder/ExamBuilder.module.css";
import type { StudioProblem } from "@/components/unified/types";
import {
  bankSheetKey,
  ENGLISH_BANK_SHEET_GRADES,
  ENGLISH_BANK_SHEET_MAX,
  ENGLISH_BANK_SHEET_TIERS,
} from "@/contracts/englishBankSheet.contract";

import {
  bankPreviewProblems,
  bankQuestionFacts,
  bankSheetProblems,
  bankSheetSiblings,
  settleBankSheet,
  type EnglishBankSheetQuestion,
} from "./englishBankSheet";
import {
  createEnglishBankExamSource,
  renewBankSheet,
} from "./englishBankExamSource";
import { englishExtractSheetProblems } from "./englishExtractSheet";
import type { EnglishExamSheetContent } from "./englishExamSheetCloud";
import { EnglishExtractAnswer } from "./print/EnglishExtractAnswer";
import {
  EnglishExtractHeads,
  EnglishExtractQuestion,
  EnglishExtractText,
} from "./print/EnglishExtractQuestion";
import type { useEnglishExamSheet } from "./useEnglishExamSheet";
import s from "./EnglishBankExamBuilder.module.css";

const loadOutput = () => import("./EnglishBankExamOutput");
const EnglishBankExamOutput = dynamic(loadOutput);

type BankContent = Extract<EnglishExamSheetContent, { source: "bank" }>;

/** 지면의 모습 — 같이 쓰는 지문은 첫 문항 앞에 한 번 */
function Paper({ problems }: { problems: readonly StudioProblem[] }) {
  return (
    <div className={s.paper}>
      {problems.map(({ id, englishExtract }, index) => (
        <div key={id} className={s.item}>
          <EnglishExtractHeads heads={englishExtract!.drawHeads ?? []} />
          {problems.length > 1 && <strong>{index + 1}.</strong>}
          <EnglishExtractQuestion content={englishExtract!} />
        </div>
      ))}
    </div>
  );
}

function Answer({ problem }: { problem: StudioProblem }) {
  const content = problem.englishExtract!;
  return (
    <aside
      className={panel.answerPanel}
      aria-label="정답과 해설"
      data-exam-answer
    >
      <section>
        <h4>정답</h4>
        <EnglishExtractAnswer content={content} part="value" />
      </section>
      <section>
        <h4>해설</h4>
        <EnglishExtractAnswer content={content} part="heads" />
        <EnglishExtractAnswer content={content} part="body" />
      </section>
    </aside>
  );
}

export default function EnglishBankExamBuilder({
  sheet,
  content,
  status,
  initialGroup,
  saveStatus,
  libraryLabel,
  onSave,
  onRestore,
}: {
  sheet: ReturnType<typeof useEnglishExamSheet>;
  content: BankContent;
  status: ReactNode;
  initialGroup?: string;
  saveStatus?: string;
  libraryLabel?: string;
  onSave?: () => void;
  onRestore?: () => void;
}) {
  const { questions } = content;
  const source = useMemo(
    () => createEnglishBankExamSource(sheet.documentId),
    [sheet.documentId],
  );
  const problems = useMemo(
    () => englishExtractSheetProblems(bankSheetProblems(questions)),
    [questions],
  );
  const placed = useMemo(
    () => new Map(questions.map((one, i) => [bankSheetKey(one), problems[i]!])),
    [questions, problems],
  );
  const change = (next: EnglishBankSheetQuestion[]) =>
    sheet.setQuestions(settleBankSheet(questions, next));
  const [renewal, setRenewal] = useState<"idle" | "busy" | string>("idle");
  async function renew(items: readonly EnglishBankSheetQuestion[]) {
    setRenewal("busy");
    try {
      const wanted = new Set(items.map(bankSheetKey));
      const fresh = await renewBankSheet(items);
      const queue = [...fresh];
      change(
        questions.map((one) =>
          wanted.has(bankSheetKey(one)) ? queue.shift()! : one,
        ),
      );
      setRenewal("idle");
    } catch (cause) {
      setRenewal(
        cause instanceof Error && cause.message
          ? cause.message
          : "고친 판을 불러오지 못했습니다.",
      );
    }
  }
  /** 고친 판이 나왔거나 거둔 지문 — 담은 글은 그대로 두고 알린다 */
  function stale(items: readonly EnglishBankSheetQuestion[], label = "") {
    const updated = items.filter(({ source }) => source.state === "updated");
    const retired = items.some(({ source }) => source.state === "retired");
    if (!updated.length && !retired) return null;
    return (
      <div className={s.notice} role="status">
        {retired && (
          <p>
            {label}은행에서 거둔 문항입니다. 내용을 확인하고 다른 문항으로 바꿔
            주세요.
          </p>
        )}
        {updated.length > 0 && (
          <p>
            {label}고친 판이 있습니다.{" "}
            <button
              type="button"
              disabled={renewal === "busy"}
              onClick={() => void renew(updated)}
            >
              고친 판으로 바꾸기
            </button>
          </p>
        )}
        {renewal !== "idle" && renewal !== "busy" && (
          <p role="alert">{renewal}</p>
        )}
      </div>
    );
  }
  const numbersOf = (state: "updated" | "retired") =>
    questions.flatMap(({ source }, i) =>
      source.state === state ? [`${i + 1}번`] : [],
    );

  return (
    <ExamBuilder
      source={source}
      questions={questions}
      onQuestionsChange={change}
      title={content.title}
      onTitleChange={sheet.setTitle}
      difficulties={ENGLISH_BANK_SHEET_TIERS}
      maxQuestions={ENGLISH_BANK_SHEET_MAX}
      reviewSorting
      initialStep={sheet.version ? content.step : undefined}
      onStepChange={sheet.setStep}
      onOutputIntent={() => void loadOutput()}
      initialGroup={ENGLISH_BANK_SHEET_GRADES.find(
        (grade) => grade === initialGroup,
      )}
      status={status}
      renderQuestion={(item) => {
        const problem = placed.get(bankSheetKey(item));
        if (!problem) return <Paper problems={bankPreviewProblems(item)} />;
        const { heads, drawHeads } = problem.englishExtract!;
        const siblings = bankSheetSiblings(questions, item);
        return (
          <>
            {stale([item])}
            {heads.length > 0 && !drawHeads?.length && (
              <details className={s.passage}>
                <summary>앞 문항과 같은 지문 보기</summary>
                <div className={s.paper}>
                  <EnglishExtractHeads heads={heads} />
                </div>
              </details>
            )}
            <Paper problems={[problem]} />
            {siblings.length > 0 && (
              <div className={s.siblings}>
                <span>이 지문의 다른 문항</span>
                {siblings.map((one) => (
                  <button
                    type="button"
                    key={one.q}
                    disabled={questions.length >= ENGLISH_BANK_SHEET_MAX}
                    onClick={() => change([...questions, one])}
                  >
                    + {bankQuestionFacts(one).type}
                  </button>
                ))}
              </div>
            )}
          </>
        );
      }}
      renderCandidate={(item) => {
        const [first] = bankPreviewProblems(item);
        const { question, drawHeads } = first!.englishExtract!;
        return (
          <>
            <EnglishExtractText text={question!.prompt} />{" "}
            <span lang="en">
              <EnglishExtractText
                text={
                  question!.passage || (drawHeads?.[0]?.fields?.passage ?? "")
                }
              />
            </span>
          </>
        );
      }}
      renderAnswer={(item) => {
        const problem = placed.get(bankSheetKey(item));
        return problem && <Answer problem={problem} />;
      }}
      renderOutput={(props) => (
        <EnglishBankExamOutput
          {...props}
          options={content.options}
          meta={content.meta}
          setOptions={sheet.setOptions}
          setMeta={sheet.setMeta}
          saveStatus={saveStatus}
          libraryLabel={libraryLabel}
          onSave={onSave}
          onRestore={onRestore}
          notice={
            <>
              {numbersOf("retired").length > 0 &&
                stale(
                  questions.filter(({ source }) => source.state === "retired"),
                  `${numbersOf("retired").join(" · ")}은 `,
                )}
              {numbersOf("updated").length > 0 &&
                stale(
                  questions.filter(({ source }) => source.state === "updated"),
                  `${numbersOf("updated").join(" · ")}은 `,
                )}
            </>
          }
        />
      )}
    />
  );
}
