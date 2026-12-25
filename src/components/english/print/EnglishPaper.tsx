/**
 * 오늘의 영어 — 학생용·교사용 A4 지면 (D-148 · 25 §5 · 브리프 english-print §1).
 *
 * **순수 컴포넌트**다 — 상태·효과 없이 세트(`EnglishSet`)와 쪽 나눔(`pages`)을 받아 `A4Page` 안에
 * **1단**으로 그린다. 수학 2단 폭(`PAPER_COLUMN_WIDTH`)·`.paperParity`·장당 2문항(D-28)은 쓰지 않는다.
 * 쪽 나눔은 `useEnglishPages` 가 숨은 틀에서 이 컴포넌트를 그대로 그려 재고(`data-measure-idx`),
 * `pages` 가 없으면 한 쪽에 전부 올린다(재기 전 · 시험).
 *
 * 배점은 **없다**(원장님 ⑻ · D-28 결) — 어디에도 점수 글자를 찍지 않는다.
 * 학생용은 서술형·원문 복원에 답란(50px 밑줄), 교사용은 그 자리에 정답·해설·근거 상자.
 *
 * 묶음(D-151 · 25 §12.11 3자 합의): 학생용은 `bundle` 을 받으면 **그 묶음의 문항**(독해 묶음이면 원 지문도)만 싣고,
 * 머리의 시험 줄 아래에 «문제 묶음 1 · 3~4번»을 찍는다 — 학생 종이에 운영 문장은 없다. 문항 번호는 세트 번호 그대로.
 * 🔴 교사용은 학생용 묶음과 관계없이 **모든 문항**을 싣고, 첫 쪽 머리에 안내 줄(`teacherNotes` — 배부 순서 · 답이 보이는 문항)을 둔다.
 * 밑줄 문항(어법 · 어휘)의 `<u>…</u>` 표기는 밑줄로 그린다(`underline.ts` — 글을 HTML 로 넣지 않는다 · 짝이 깨졌으면 글자 그대로).
 *
 * 한 학생에게 주는 지면(주간 오답 — `reading-task/weeklySheetPapers.ts`)도 이 부품으로 그린다. `exam` 자리에 이름 · 기간
 * (`EnglishPaperOwner`)을 주면 머리와 꼬리말이 바뀌고, 문항마다 원래 자리 · 학생 답(`questionNotes`)이 붙는다. 교사용도 묶음마다
 * 따로 서고(`bundle.teacher`), 한 쪽보다 긴 블록은 줄 사이에서 끊어 잇는다(`cuts`). 이 값들을 안 주면 위의 지면 그대로다.
 */
import type { ReactNode } from "react";

import { A4Page } from "@/components/print/A4Page";
import {
  ENGLISH_OPEN_TYPES,
  type EnglishExam,
  type EnglishQuestion,
  type EnglishSet,
} from "@/contracts/english.contract";
import { englishBundleLabel } from "@/lib/english/bundle";
import { englishNotice, type EnglishNotice } from "@/lib/english/notice";
import {
  ENGLISH_CHOICE_MARKS,
  englishOptionLayout,
} from "@/lib/english/options";

import { EnglishNoticeLines } from "../EnglishNotice";
import EnglishPromptText from "../EnglishPromptText";
import styles from "./EnglishPrint.module.css";
import {
  ENGLISH_BLOCK_GAP,
  ENGLISH_CONTINUED_HEIGHT,
  ENGLISH_PARAGRAPH_GAP,
  englishPaperBlocks,
  type EnglishPaperBlock,
  type EnglishPaperSelection,
} from "./englishPaperLayout";

export type EnglishPaperView = "student" | "teacher";

export const ENGLISH_VIEW_LABEL: Record<EnglishPaperView, string> = {
  student: "학생용",
  teacher: "교사용 · 정답 및 해설",
};

/** 학생용 묶음 — `no` 가 `null` 이면 묶음이 하나뿐인 세트다(가른 것이 없어 머리에 묶음 줄을 찍지 않는다) */
export interface EnglishPaperBundle extends EnglishPaperSelection {
  no: number | null;
  /** 교사용도 이 묶음만 싣는다 — 안 주면 교사용은 세트 전부 */
  teacher?: true;
}

/** 한 학생에게 주는 지면의 머리 — 시험 줄 · 검토 상태 · 이름 빈칸 자리에 이름 · 기간 · 실은 것을 적는다 */
export interface EnglishPaperOwner {
  /** 모르면 이름 줄을 빈칸으로 둔다 */
  name: string | null;
  period: string;
  /** 무엇을 실었나 — «남은 문항 5개» */
  note: string;
}

/** 여러 과제에서 모은 지면이 문항마다 덧붙이는 것 */
export interface EnglishQuestionNote {
  /** 원래 자리 — 과제 · 세트 · 번호 */
  origin: string;
  /** 교사용의 «학생 답» 줄 — 학생용에는 찍지 않는다 */
  studentAnswer?: string;
}

/** 교사용 머리의 안내 줄 — «배부 순서 — 묶음 1(3~4번) → …» */
export interface EnglishTeacherNote {
  label: string;
  text: string;
}

/** 이 지면에 실을 것 — 교사용은 `bundle.teacher` 가 없으면 세트 전부(`undefined`) */
export function englishPaperSelection(
  view: EnglishPaperView,
  bundle: EnglishPaperBundle | undefined,
): EnglishPaperSelection | undefined {
  return view === "student" || bundle?.teacher ? bundle : undefined;
}

export interface EnglishPaperProps {
  /** `status` 가 없으면 머리에 상태를 찍지 않는다 */
  set: Pick<EnglishSet, "title" | "passage" | "questions"> &
    Partial<Pick<EnglishSet, "status">>;
  exam: Pick<EnglishExam, "school" | "grade" | "title"> | EnglishPaperOwner;
  view: EnglishPaperView;
  academyName: string;
  /** 학생용 묶음 — 안 주면 세트 전부. 교사용은 `teacher` 가 있을 때만 쓴다 */
  bundle?: EnglishPaperBundle;
  /** 교사용 첫 쪽 머리의 안내 줄 — 학생용에는 찍지 않는다 */
  teacherNotes?: readonly EnglishTeacherNote[];
  /** Display numbers in a composed paper, while source indices remain unchanged. */
  questionNumbers?: readonly number[];
  /** 문항마다 덧붙이는 것 — 세트의 문항 순서 */
  questionNotes?: readonly EnglishQuestionNote[];
  /**
   * 쪽 나눔 — 쪽마다 블록 번호(`englishPaperBlocks` 순). 없으면 **한 쪽에 전부**.
   * 빈 배열 `[]` 인 쪽은 머리·꼬리만 그린다(측정 틀이 본문 높이를 잴 때 쓴다).
   */
  pages?: readonly (readonly number[])[];
  /** 끊어 이은 블록의 끊은 자리(px) — `packEnglishBlocks` 의 `cuts`. 그 블록은 `pages` 에 조각 수만큼 나온다 */
  cuts?: Readonly<Record<number, readonly number[]>>;
  /** 이 쪽(1부터)만 그린다 — 지면 띠는 쪽마다 따로 받는다 */
  only?: number;
}

/** 쪽에 놓인 블록 — 블록 번호(`englishPaperBlocks` 순)와 그 내용 */
type PassagePlaced = {
  index: number;
  block: Extract<EnglishPaperBlock, { kind: "passage" }>;
};
type QuestionPlaced = {
  index: number;
  block: Extract<EnglishPaperBlock, { kind: "question" }>;
};
type Placed = PassagePlaced | QuestionPlaced;
type Group =
  | { kind: "passage"; items: PassagePlaced[] }
  | { kind: "question"; item: QuestionPlaced };

function place(index: number, block: EnglishPaperBlock): Placed {
  return block.kind === "passage" ? { index, block } : { index, block };
}

/** 한 쪽의 블록을 «이어진 지문 문단 묶음»과 «문항 하나»로 나눈다 — 지문 상자는 묶음마다 하나 */
function groupBlocks(placed: Placed[]): Group[] {
  const groups: Group[] = [];
  for (const item of placed) {
    if (item.block.kind === "passage") {
      const passageItem: PassagePlaced = {
        index: item.index,
        block: item.block,
      };
      const last = groups[groups.length - 1];
      if (last?.kind === "passage") last.items.push(passageItem);
      else groups.push({ kind: "passage", items: [passageItem] });
    } else {
      groups.push({
        kind: "question",
        item: { index: item.index, block: item.block },
      });
    }
  }
  return groups;
}

function answerMark(question: EnglishQuestion): string {
  if (ENGLISH_OPEN_TYPES.includes(question.type)) return question.answer;
  const number = Number(question.answer);
  return ENGLISH_CHOICE_MARKS[number - 1] ?? question.answer;
}

/** 한 블록의 조각 — 몇째 조각인가(0부터)와 끊은 자리 */
interface BlockPart {
  part: number;
  cuts: readonly number[];
}

/** 끊은 블록의 한 조각 — 통째로 그린 블록을 창으로 잘라 보인다. 글을 나누지 않아 줄바꿈이 잰 것과 같다 */
function Slice({
  part: { part, cuts },
  children,
}: {
  part: BlockPart;
  children: ReactNode;
}) {
  const from = part ? cuts[part - 1]! : 0;
  const to = cuts[part];
  return (
    <div
      className={styles.slice}
      data-english-slice={part + 1}
      style={to === undefined ? undefined : { height: to - from }}
    >
      <div style={from ? { marginTop: -from } : undefined}>{children}</div>
    </div>
  );
}

function PassageBox({
  items,
  notice,
  continued,
  partOf,
}: {
  items: PassagePlaced[];
  /** 안내문이면 줄마다 가른 것 — 이 칸이 이미 상자라 테두리는 더하지 않는다 */
  notice: EnglishNotice | null;
  continued: boolean;
  partOf: (index: number) => BlockPart | null;
}) {
  return (
    <section
      aria-label={continued ? "지문 (이어짐)" : "지문"}
      className={styles.passageBox}
      data-english-passage={continued ? "continued" : "first"}
    >
      <div className={styles.passageLabel}>
        {continued ? "지문 (이어짐)" : "지문"}
      </div>
      {items.map(({ index, block }, order) => {
        const part = partOf(index);
        const lines = notice?.lines.filter(
          (line) => line.paragraph === block.paragraph,
        );
        const placed = {
          className: styles.passageText,
          "data-measure-idx": index,
          lang: "en",
          style: order === 0 ? undefined : { marginTop: ENGLISH_PARAGRAPH_GAP },
        };
        const paragraph = lines?.length ? (
          <div key={index} {...placed}>
            <EnglishNoticeLines lines={lines} />
          </div>
        ) : (
          <p key={index} {...placed}>
            {block.text}
          </p>
        );
        // 끊은 문단은 늘 상자의 첫 문단이다 — 앞 조각은 혼자 한 쪽을 쓰고, 마지막 조각은 새 쪽의 맨 위에 온다
        return part ? (
          <Slice key={index} part={part}>
            {paragraph}
          </Slice>
        ) : (
          paragraph
        );
      })}
    </section>
  );
}

function QuestionBlock({
  index,
  displayNumber,
  question,
  note,
  view,
}: {
  index: number;
  displayNumber?: number;
  question: EnglishQuestion;
  note?: EnglishQuestionNote;
  view: EnglishPaperView;
}) {
  const number = displayNumber ?? index + 1;
  const open = ENGLISH_OPEN_TYPES.includes(question.type);
  // 보기 줄 — 편집 화면과 같은 규칙(번호뿐인 보기는 발문 속 번호가 곧 보기 · 겹친 번호를 찍지 않는다)
  const options = englishOptionLayout(question);
  return (
    <article
      className={styles.question}
      data-english-question={number}
      data-english-type={question.type}
    >
      {note ? <p className={styles.origin}>{note.origin}</p> : null}
      <div className={styles.prompt}>
        <span className={styles.number}>{number}.</span>
        <span className={styles.promptText}>
          <EnglishPromptText
            question={question}
            underlineClassName={styles.underline}
          />
        </span>
      </div>
      {options.lines.length > 0 && !options.omitted ? (
        <ol
          aria-label={`${number}번 보기`}
          className={styles.choices}
          lang="en"
        >
          {options.lines.map((line, choice) => (
            <li key={choice}>
              <span>{line.mark}</span>
              <span className={styles.choiceText}>{line.text}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {open && view === "student" ? (
        <div
          aria-hidden="true"
          className={styles.answerBlank}
          data-english-answer-blank={number}
        />
      ) : null}
      {view === "teacher" ? (
        <section
          aria-label={`${number}번 정답 및 해설`}
          className={styles.teacherBox}
          data-english-teacher-box={number}
        >
          <div className={styles.teacherRow}>
            <span className={styles.teacherLabel}>정답</span>
            <span className={styles.teacherText}>{answerMark(question)}</span>
          </div>
          {note?.studentAnswer !== undefined ? (
            <div className={styles.teacherRow}>
              <span className={styles.teacherLabel}>학생 답</span>
              <span className={styles.teacherText}>{note.studentAnswer}</span>
            </div>
          ) : null}
          {question.explanation ? (
            <div className={styles.teacherRow}>
              <span className={styles.teacherLabel}>해설</span>
              <span className={styles.teacherText}>{question.explanation}</span>
            </div>
          ) : null}
          {question.evidence ? (
            <div className={styles.teacherRow}>
              <span className={styles.teacherLabel}>근거</span>
              <span className={styles.teacherText} lang="en">
                {question.evidence}
              </span>
            </div>
          ) : null}
        </section>
      ) : null}
    </article>
  );
}

export function EnglishPaper({
  set,
  exam,
  view,
  academyName,
  bundle,
  teacherNotes,
  questionNumbers,
  questionNotes,
  pages,
  cuts,
  only,
}: EnglishPaperProps) {
  const owner = "period" in exam ? exam : null;
  const selection = englishPaperSelection(view, bundle);
  const blocks = englishPaperBlocks(set, selection);
  const notice = englishNotice(set.passage);
  // 종이의 묶음 이름 — 화면의 묶음 번호와 같다. 묶음이 하나뿐이거나 세트 전부를 싣는 교사용이면 없다
  const bundleNo = selection ? (bundle?.no ?? null) : null;
  const bundleLabel =
    bundle && bundleNo !== null
      ? englishBundleLabel({
          no: bundleNo,
          questions: bundle.questions.map(
            (i) => (questionNumbers?.[i] ?? i + 1) - 1,
          ),
        })
      : null;
  const layout: readonly (readonly number[])[] = pages ?? [
    blocks.map((_, index) => index),
  ];
  const total = layout.length;
  const viewLabel = ENGLISH_VIEW_LABEL[view];
  const brand =
    "period" in exam && !academyName
      ? "오늘 영어"
      : `오늘 영어 · ${academyName}`;
  const headLine =
    "period" in exam
      ? `${exam.period} · ${exam.note}`
      : `${exam.school} ${exam.grade} · ${exam.title}`;
  const footLine =
    "period" in exam
      ? [academyName, exam.name, exam.period].filter(Boolean).join(" · ")
      : `${academyName} · ${exam.school} ${exam.grade}`;
  // 지문 문단이 처음 놓인 쪽 — 그보다 뒤 쪽의 지문 상자는 «이어짐»이다
  const firstPassagePage = layout.findIndex((indices) =>
    indices.some((index) => blocks[index]?.kind === "passage"),
  );

  return (
    <>
      {layout.map((indices, pageIndex) => {
        const page = pageIndex + 1;
        const placed = indices.flatMap((index) => {
          const block = blocks[index];
          return block ? [place(index, block)] : [];
        });
        const groups = groupBlocks(placed);
        const continuedHere =
          firstPassagePage !== -1 && pageIndex > firstPassagePage;
        const partOf = (index: number): BlockPart | null =>
          cuts?.[index]
            ? {
                part: layout
                  .slice(0, pageIndex)
                  .filter((before) => before.includes(index)).length,
                cuts: cuts[index],
              }
            : null;
        if (only !== undefined && only !== page) return null;

        return (
          <A4Page
            className={[
              styles.paper,
              page === 1 ? styles.paperFirst : styles.paperContinuation,
              ...(owner ? [styles.owned] : []),
            ].join(" ")}
            key={page}
            kind={view === "teacher" ? "answers" : "questions"}
            pageNumber={page}
          >
            {page === 1 ? (
              <header className={styles.head}>
                <div className={styles.headRow}>
                  <span className={styles.brand}>{brand}</span>
                  <span className={styles.viewTag}>
                    {set.status ? `${viewLabel} · ${set.status}` : viewLabel}
                  </span>
                </div>
                <h1 className={styles.title}>{set.title}</h1>
                <div className={styles.examLine}>{headLine}</div>
                {bundleLabel ? (
                  <div className={styles.bundleLine}>{bundleLabel}</div>
                ) : null}
                <div className={styles.nameLine}>
                  이름 {owner?.name ?? "________________"} · 날짜 ____ . ____ .
                  ____
                </div>
                {view === "teacher" && teacherNotes?.length ? (
                  <dl className={styles.teacherNotes}>
                    {teacherNotes.map((note) => (
                      <div className={styles.teacherNote} key={note.label}>
                        <dt>{note.label}</dt>
                        <dd>{note.text}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </header>
            ) : (
              <header className={styles.slimHead}>
                <span>오늘 영어 · {set.title}</span>
                <span>
                  {bundleNo === null
                    ? viewLabel
                    : `${view === "teacher" ? "교사용 · " : ""}문제 묶음 ${bundleNo}`}{" "}
                  · p. {page}
                </span>
              </header>
            )}

            <div
              className={styles.body}
              data-english-body={page}
              style={{ gap: ENGLISH_BLOCK_GAP }}
            >
              {/* 첫 문항이 머리가 큰 첫 쪽에만 안 들 때 — 빈 쪽이 잘못 찍힌 것으로 읽히지 않게 */}
              {owner && !groups.length && page < total ? (
                <p className={styles.origin}>문항은 다음 쪽에서 시작합니다.</p>
              ) : null}
              {groups.map((group, order) => {
                if (group.kind === "passage")
                  return (
                    <PassageBox
                      continued={continuedHere || order > 0}
                      items={group.items}
                      notice={notice}
                      key={`passage-${group.items[0]!.index}`}
                      partOf={partOf}
                    />
                  );
                const { index: number } = group.item.block;
                const part = partOf(group.item.index);
                const question = (
                  <QuestionBlock
                    index={number}
                    displayNumber={questionNumbers?.[number]}
                    note={questionNotes?.[number]}
                    question={set.questions[number]!}
                    view={view}
                  />
                );
                return (
                  <div
                    data-measure-idx={group.item.index}
                    key={`question-${number}`}
                  >
                    {part?.part ? (
                      <p
                        className={styles.continued}
                        style={{ height: ENGLISH_CONTINUED_HEIGHT }}
                      >
                        {questionNumbers?.[number] ?? number + 1}번 (이어짐)
                      </p>
                    ) : null}
                    {part ? <Slice part={part}>{question}</Slice> : question}
                  </div>
                );
              })}
            </div>

            <footer className={styles.footer}>
              <span>{footLine}</span>
              <span>
                p. {page} / {total}
              </span>
            </footer>
          </A4Page>
        );
      })}
    </>
  );
}
