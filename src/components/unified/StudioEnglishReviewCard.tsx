"use client";
/**
 * 오늘 영어 «문제 추출» ③ 문항 검토의 카드(2026-12-08 · 원장님 «수학하고 같은 디자인하면되잖아»).
 *
 * 수학 검수 카드(`StudioReviewPane` 의 `ReviewCard`)와 같은 꼴 · 같은 클래스다 — 머리 줄(번호 · 인식 상태 · 검수 상태 ·
 * «문자 인식» · «내용 수정»), 진행 · 실패 줄, 읽기 보기 + 고치기 칸, 경고 줄, 바닥의 «검수 완료». 영어에서 다른 것은 칸뿐이다.
 *  - 같이 쓰는 머리(발문 줄 · 공통 지문 · 각주)를 문항 칸 위에 한 번. 고치면 그 머리를 쓰는 문항 모두에 반영된다(한 줄로 알린다).
 *  - 문항 칸 — 발문 · 배점 · 주어진 문장 · 지문 · 각주 · 보기 ①~⑤(표 보기는 머리줄 + 칸) · 도표 설명.
 *  - 읽기 보기는 `<u>…</u>` 만 밑줄로(`EnglishUnderlineText`), 다른 꺾쇠는 글자 그대로 — HTML 로 넣지 않는다.
 *    빈칸 `_____` · `(   )` · `[x/y]` · 문단 사이 빈 줄 · 대화 줄바꿈은 그대로(`white-space: pre-wrap`).
 *  - 정답 · 해설(2026-12-08 «영어도 전체 해설 생성») — 수학 카드의 «정답» · «해설» 자리에 정답 · 해석 · 해설 · 오답 풀이 · 어휘,
 *    머리의 해석 · 어휘는 «같이 쓰는 머리» 상자 아래 한 번. 바닥의 «해설 생성 / 해설 다시 생성»은 수학 카드와 같은 자리 · 같은
 *    잠금. 읽은 칸을 고쳐 글이 바뀌면 «해설 다시 생성 필요»(해설은 지우지 않는다). 글은 KaTeX 로 그리지 않는다(글자 그대로).
 *    유형명(`kind`)은 보이지 않는다(데이터에만).
 *  - 수학 칸(LaTeX · 난이도)은 없다. 도형은 수학 카드와 같다(2026-12-08 «필요한건 당겨써야지») — 그림을 눌러
 *    도형 편집기 · «도형 N개» 칸의 SVG 생성 · 진행 · 실패. 그림 자리는 지면처럼 주어진 문장과 지문 사이다. «그림 다시 찾기»만
 *    없다(이어 붙인 크롭 위의 자리는 쪽으로 못 돌린다 — 영어 도형은 쪽 인식 · ② «도형 추가»가 정한다).
 *  - 바닥의 «출력»(원본 이미지 · 인식한 텍스트)과 «담음 · 반영 전 · 반영»은 수학 카드와 같은 자리(④ — 2026-12-08). 지금 조각을 다
 *    읽은 문항만 «인식한 텍스트»를 고를 수 있다(`studioEnglishOutput.ts`).
 *  - 수학 카드에서 가져온 것(2026-12-08 원장님 «수학의 기능 중에 가져오지 않은 기능 … 전부 가져와서»):
 *    머리의 문제 유형(② «문제 유형»과 같은 `questionType` — «내용 수정»에서 고친다) · 고칠 때 머리의 번호 칸(이름 — 묶은 문항은
 *    작업의 영역에 `onRename`, 손으로 그린 문항은 크롭에) · 도형 AI 경고 줄(`aiWarnings` — 읽기 경고와 같은 문장은 한 번) ·
 *    고치는 동안에도 도형을 보고 눌러 고친다(고친 도형은 저장할 때 같이 · 취소하면 버린다 — 수학 `draftFigures` 와 같다).
 */
import { useMemo, useState, type ReactNode } from "react";

import type {
  EnglishExtractDistractor,
  EnglishExtractGroupFields,
  EnglishExtractHeadSolution,
  EnglishExtractQuestionFields,
  EnglishExtractVocabulary,
} from "@/contracts/englishExtract.contract";
import EnglishNoticeBox from "@/components/english/EnglishNotice";
import { EnglishUnderlineText } from "@/components/english/EnglishPromptText";
import {
  EnglishExtractAnswerLines,
  EnglishExtractBoxes,
} from "@/components/english/print/EnglishExtractQuestion";
import AutoGrowTextarea from "@/components/ui/AutoGrowTextarea";
import { englishNotice } from "@/lib/english/notice";
import { SourceEditorDisplay } from "@/components/math/editor/SourceEditorDisplay";
import {
  studioEnglishLabelInput,
  studioEnglishTitle,
  studioEnglishPartsSignature,
} from "./studioEnglishExtract";
import type {
  StudioEnglishHeadRead,
  StudioEnglishHeadSolution,
} from "./studioEnglishExtract";
import {
  studioEnglishHeadSolutionDraft,
  studioEnglishHeadSolutionFromDraft,
  studioEnglishHeadSolutionState,
  studioEnglishSolutionBasis,
  studioEnglishSolutionDraft,
  studioEnglishSolutionFromDraft,
  studioEnglishSolutionInput,
  studioEnglishSolutionState,
  type StudioEnglishHeadSolutionDraft,
  type StudioEnglishSolutionDraft,
} from "./studioEnglishSolution";
import {
  studioEnglishCropHeads,
  studioEnglishCropReadState,
  studioEnglishHeadDraft,
  studioEnglishHeadFromDraft,
  studioEnglishOptionCells,
  studioEnglishPointsValue,
  studioEnglishQuestionDraft,
  studioEnglishQuestionFromDraft,
  studioEnglishReadBundle,
  type StudioEnglishHeadDraft,
} from "./studioEnglishRead";
import {
  STUDIO_QUESTION_TYPES,
  studioFigureLabel,
  visibleStudioWarnings,
  type StudioCrop,
  type StudioEnglishPart,
  type StudioFigure,
} from "./studioHelpers";
import type { StudioFigureJob } from "./useStudioFigureAi";
import { studioCartLabel, type StudioCartState } from "./studioCart";
import { StudioCartChip } from "./StudioCartPanel";
import {
  englishExtractReadOf,
  studioEnglishOutputMode,
} from "./studioEnglishOutput";
import { studioCropWorkKind, studioWorkName } from "./studioWorkNames";
import WorkProgress from "./WorkProgress";
import {
  STUDIO_ENGLISH_LABEL_FORMAT_REASON,
  STUDIO_ENGLISH_POINTS_REASON,
  STUDIO_ENGLISH_STALE_REASON,
  STUDIO_ENGLISH_UNREAD_REASON,
  STUDIO_LOCKED_REASON,
  STUDIO_NO_AI_REASON,
  studioCardReason,
  studioCardReviewReason,
} from "./studioButtonReasons";
import styles from "./StudioReviewPane.module.css";

type Action = "ocr" | "figures" | "solution";
const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩";
/** 수학 카드와 같은 말 — 꺼진 단추의 다른 까닭도 같은 함수로(`studioButtonReasons.ts`) */
const LOCKED_HINT = STUDIO_LOCKED_REASON;
const READ_ARRIVED =
  "편집하는 동안 새 인식 결과가 들어왔습니다. 다시 저장하면 고친 내용으로 덮습니다.";
/** 편집을 연 뒤 칸이 바뀌었나 견주는 열쇠 */
const readKey = (read: unknown) => JSON.stringify(read ?? null);

/**
 * 편집을 열 때의 모습(리드 검토 3) — `origin` 은 «원장님이 이 칸을 고쳤나»를, `seen` 은 «편집을 연 뒤(또는 알린 뒤) 읽기
 * 결과가 들어왔나»를 견준다. 안 고친 칸은 저장하지 않고(새 결과가 남는다), 고친 칸 위에 새 결과가 들어왔으면 덮지 않고 알린다.
 */
interface EditBase {
  origin: { question: string; heads: Record<string, string> };
  seen: { question: string; heads: Record<string, string> };
}

/** 영어판 검수가 `StudioReviewPane` 에 더 넘기는 것 */
export interface StudioReviewEnglish {
  /** 머리 열쇠마다 읽은 칸(영어 작업의 `heads`) */
  heads?: Readonly<Record<string, StudioEnglishHeadRead>>;
  /** 머리 이름표 «[3~4]» */
  headLabel: (key: string) => string;
  /** 그 머리를 쓰는 문항 이름(목록 차례) */
  headUsers: (key: string) => string[];
  onSaveHead: (
    key: string,
    fields: EnglishExtractGroupFields,
    parts: readonly StudioEnglishPart[],
  ) => void;
  /** 머리 열쇠마다 만든 해석 · 어휘(영어 작업의 `headSolutions` — ③ 해설) */
  headSolutions?: Readonly<Record<string, StudioEnglishHeadSolution>>;
  /** 머리 해석 · 어휘를 손으로 고쳤다 — 지금 머리 글(`fields` — 없으면 만든 때 그대로)을 본 것으로 적는다 */
  onSaveHeadSolution?: (
    key: string,
    solution: EnglishExtractHeadSolution,
    fields: EnglishExtractGroupFields | undefined,
  ) => void;
  /**
   * 도형 다시 그리기 · 편집을 보낼 수 있나(`useStudioAi().figureAvailable`) — 영어 읽기(`available`)와 길이 다르다:
   * 도형은 수학과 같은 AI 연결로 간다.
   */
  figureAvailable?: boolean;
  /**
   * 묶은 문항(`english.key`)의 문제 번호를 고쳤다 — 작업의 영역에 적는다(`studioEnglishRenameWork` · 다시 묶으면 크롭 이름 · 머리가
   * 따라온다). 없으면 묶은 문항의 번호 칸을 세우지 않는다. 손으로 그린 문항은 카드가 크롭에 바로 적는다.
   */
  onRename?: (crop: StudioCrop, label: string) => void;
  /** 이 번호로 고쳐도 되나 — 안 되면 그 까닭(`studioEnglishRenameReason` — 같은 번호 · 다른 문항이 바뀜). 꼴은 카드가 먼저 본다. */
  renameReason?: (crop: StudioCrop, label: string) => string | null;
}

/** 카드의 도형 — 수학 카드와 같은 손잡이(`StudioReviewPane` 의 `ReviewCard`) */
interface FigureHandlers {
  /** 이 문항의 도형 작업(진행 · 실패) */
  figureJobs?: StudioFigureJob[];
  /** 도형 이름의 문제 자리 «도형 6-1» (`studioFigureOwner`) */
  figureOwner?: number | string;
  /** 고치는 중이면 `onApply` 로 고친 도형을 돌려받는다(수학 카드와 같다 — 저장할 때 같이 들어간다). */
  onEditFigure?: (
    crop: StudioCrop,
    figure: StudioFigure,
    onApply?: (figure: StudioFigure) => void,
  ) => void;
  onRenderFigure?: (cropId: string, figureId: string) => void;
  onCancelFigure?: (cropId: string, figureId: string) => void;
}

interface Job {
  cropId: string;
  action: Action;
  state: string;
  startedAt?: number;
  error?: string;
}

/**
 * 읽은 글 — `<u>` 만 밑줄, 줄바꿈 · 빈칸 · 여러 칸 띄어쓰기는 그대로.
 * `prompt` — 발문(머리의 발문 줄)이면 부정어를 굵은 밑줄로 — ④ 지면과 같은 부품 · 같은 속성(`lib/promptNegation.ts`).
 */
function EnglishText({
  text,
  prompt = false,
}: {
  text: string;
  prompt?: boolean;
}) {
  return (
    <div className={styles.englishText}>
      <EnglishUnderlineText text={text} emphasizeNegation={prompt} />
    </div>
  );
}

/** 지문 — 안내문이면 ④ 지면과 같은 상자 */
function PassageText({ text }: { text: string }) {
  const notice = englishNotice(text);
  return notice ? (
    <div className={styles.englishText}>
      <EnglishNoticeBox notice={notice} />
    </div>
  ) : (
    <EnglishText text={text} />
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.answer}>
      <strong>{label}</strong>
      {children}
    </div>
  );
}

/** 우리말 해석 · 해설 — 글자 그대로(줄바꿈 · 괄호 표기 «(→ 바른 말)» 를 지킨다). KaTeX 를 타지 않는다. */
function PlainText({ text }: { text: string }) {
  return <div className={styles.englishText}>{text}</div>;
}

const vocabularyText = (vocabulary: readonly EnglishExtractVocabulary[]) =>
  vocabulary.map((item) => `${item.term} ${item.meaning}`.trim()).join("\n");
const distractorText = (distractors: readonly EnglishExtractDistractor[]) =>
  distractors.map((item) => `${item.mark} ${item.reason}`.trim()).join("\n");

/** 머리의 해석 · 어휘 — 머리 상자 아래 한 번 */
function HeadSolution({
  solution,
  stale,
}: {
  solution: EnglishExtractHeadSolution;
  stale: boolean;
}) {
  return (
    <>
      {stale && (
        <p className={styles.warning}>
          해설 다시 생성 필요 — 머리 글이 바뀌었습니다.
        </p>
      )}
      {solution.translation.trim() && (
        <Field label="공통 지문 해석">
          <PlainText text={solution.translation} />
        </Field>
      )}
      {solution.vocabulary.length > 0 && (
        <Field label="공통 지문 어휘">
          <PlainText text={vocabularyText(solution.vocabulary)} />
        </Field>
      )}
      {solution.warnings.map((warning, index) => (
        <p className={styles.warning} key={index}>
          {warning}
        </p>
      ))}
    </>
  );
}

function HeadFields({ fields }: { fields: EnglishExtractGroupFields }) {
  return (
    <>
      {fields.instruction.trim() && (
        <EnglishText text={fields.instruction} prompt />
      )}
      {fields.passage.trim() && <PassageText text={fields.passage} />}
      {fields.notes.length > 0 && (
        <EnglishText text={fields.notes.join("\n")} />
      )}
      {fields.warnings.map((warning, index) => (
        <p className={styles.warning} key={index}>
          {warning}
        </p>
      ))}
    </>
  );
}

function Options({ fields }: { fields: EnglishExtractQuestionFields }) {
  const header = fields.optionHeader;
  const rows = fields.options.map((option) =>
    studioEnglishOptionCells(option, header),
  );
  if (header?.length && rows.some(Boolean))
    return (
      <table className={styles.englishOptionTable}>
        <thead>
          <tr>
            <td />
            {header.map((cell, index) => (
              <th scope="col" key={index}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fields.options.map((option, index) => (
            <tr key={index}>
              <th scope="row">{CIRCLED[index] ?? index + 1}</th>
              {rows[index] ? (
                rows[index]!.map((cell, order) => (
                  <td key={order}>
                    <EnglishUnderlineText text={cell} />
                  </td>
                ))
              ) : (
                <td colSpan={header.length}>
                  <EnglishUnderlineText text={option} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    );
  return (
    <div className={styles.englishText}>
      {fields.options.map((option, index) => (
        <div key={index}>
          {CIRCLED[index] ?? `${index + 1}.`}{" "}
          <EnglishUnderlineText text={option} />
        </div>
      ))}
    </div>
  );
}

function QuestionFields({
  fields,
  figures,
}: {
  fields: EnglishExtractQuestionFields;
  /** 그림 자리 — 지면 차례(발문 → 주어진 문장 → 도표 → 지문 → 각주 → 보기)와 같이 주어진 문장과 지문 사이 */
  figures?: ReactNode;
}) {
  return (
    <>
      {(fields.prompt.trim() || fields.points !== null) && (
        <Field label="발문">
          <div className={styles.englishText}>
            {/* 발문 — 부정어는 굵은 밑줄(④ 지면 `EnglishExtractText prompt` 와 같은 속성) */}
            <EnglishUnderlineText text={fields.prompt} emphasizeNegation />
            {fields.points !== null && ` [${fields.points}점]`}
          </div>
        </Field>
      )}
      {fields.given.trim() && (
        <Field label="주어진 문장">
          <EnglishText text={fields.given} />
        </Field>
      )}
      {figures}
      {fields.passage.trim() && (
        <Field label="지문">
          <PassageText text={fields.passage} />
        </Field>
      )}
      {fields.notes.length > 0 && (
        <Field label="각주">
          <EnglishText text={fields.notes.join("\n")} />
        </Field>
      )}
      {/* 〈보기〉·〈조건〉 상자와 답 줄은 지면과 같은 부품으로 — 카드에서 본 꼴이 지면의 꼴이다 */}
      {(fields.boxes ?? []).some((box) => box.text.trim()) && (
        <Field label="상자">
          <EnglishExtractBoxes boxes={fields.boxes} />
        </Field>
      )}
      {fields.options.length > 0 && (
        <Field label="보기">
          <Options fields={fields} />
        </Field>
      )}
      {(fields.answerLines ?? []).some((line) => line.trim()) && (
        <Field label="답란">
          <EnglishExtractAnswerLines lines={fields.answerLines} />
        </Field>
      )}
      {fields.figure?.trim() && (
        <Field label="도표 설명">
          <EnglishText text={fields.figure} />
        </Field>
      )}
    </>
  );
}

export default function StudioEnglishReviewCard({
  crop,
  activeId,
  jobs: allJobs,
  available,
  english: review,
  onSelect,
  onUpdate,
  onRun,
  onCancel,
  onRetry,
  cartState,
  onReflect,
  figureJobs: allFigureJobs = [],
  figureOwner = 1,
  onEditFigure,
  onRenderFigure,
  onCancelFigure,
}: FigureHandlers & {
  crop: StudioCrop;
  activeId: string;
  jobs: Job[];
  available: boolean;
  english: StudioReviewEnglish;
  onSelect: (id: string) => void;
  onUpdate: (id: string, patch: Partial<StudioCrop>) => void;
  onRun: (action: Action, ids: string[]) => void;
  onCancel: (id: string, action: Action) => void;
  onRetry: (id: string, action: Action) => void;
  /** 담은 목록에서 이 문항의 자리(«담음» · «반영 전») — 수학 카드와 같다 */
  cartState?: (crop: StudioCrop) => StudioCartState;
  onReflect?: (id: string) => void;
}) {
  const english = crop.english!;
  // 수학 카드와 같은 이름 «문제 3»(원장님 2026-12-08 «모든 과정을 시험지만 다르고 일치하게»)
  const title = studioEnglishTitle(english);
  const heads = studioEnglishCropHeads(english, review.heads);
  const state = studioEnglishCropReadState(english, review.heads);
  // ④ 로 나갈 방식 — 지금 조각을 다 읽지 않았으면 원본 이미지(수학 «인식 전»과 같다)
  const output = studioEnglishOutputMode(
    crop,
    englishExtractReadOf(crop, review.heads),
  );
  const cart = cartState?.(crop);
  const fields = english.read?.fields;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => studioEnglishQuestionDraft(fields));
  const [headDrafts, setHeadDrafts] = useState<
    Record<string, StudioEnglishHeadDraft>
  >({});
  const [base, setBase] = useState<EditBase | null>(null);
  const [arrived, setArrived] = useState(false);
  // 수학 카드와 같은 고치기 칸 — 도형 초안 · 문제 유형 · 문제 번호.
  // 도형은 고친 것만 id 로 들고 있다 — 고치는 동안 뒤에서 끝난 SVG 생성을 안 고친 도형까지 옛것으로 덮지 않게
  const [figureEdits, setFigureEdits] = useState<Record<string, StudioFigure>>(
    {},
  );
  const draftFigures = useMemo(
    () =>
      Object.keys(figureEdits).length
        ? crop.figures?.map((figure) => figureEdits[figure.id] ?? figure)
        : crop.figures,
    [crop.figures, figureEdits],
  );
  const [draftType, setDraftType] = useState(crop.questionType);
  const [draftLabel, setDraftLabel] = useState(english.label);
  // ③ 해설 — 정답 · 해석 · 해설 · 오답 풀이 · 어휘, 머리마다 해석 · 어휘
  const solution = crop.englishSolution;
  const solutionState = studioEnglishSolutionState(crop, review.heads);
  const solutionInput = studioEnglishSolutionInput(crop, review.heads);
  const [solutionDraft, setSolutionDraft] =
    useState<StudioEnglishSolutionDraft>(() =>
      studioEnglishSolutionDraft(crop.answer, solution),
    );
  const [headSolutionDrafts, setHeadSolutionDrafts] = useState<
    Record<string, StudioEnglishHeadSolutionDraft>
  >({});
  const [solutionOrigin, setSolutionOrigin] = useState<{
    question: string;
    heads: Record<string, string>;
  } | null>(null);
  const jobs = allJobs.filter((job) => job.cropId === crop.id);
  const activeJob = jobs.find((job) =>
    ["queued", "running"].includes(job.state),
  );
  const failed = jobs.find((job) => job.state === "error");
  const figureJobs = allFigureJobs.filter((job) => job.cropId === crop.id);
  const figureBusy = figureJobs.some((job) =>
    ["queued", "running"].includes(job.state),
  );
  const busy = Boolean(activeJob) || figureBusy;
  const locked = Boolean(crop.reviewed);
  const figureAvailable = Boolean(review.figureAvailable && onRenderFigure);
  // 수학 카드와 같은 그림 — SVG 가 있으면 SVG, 없으면 잘라 둔 원본. 눌러 도형 편집기를 연다
  const displayedFigures = editing ? draftFigures : crop.figures;
  const visualFigures = useMemo(
    () =>
      displayedFigures?.map((figure, index) => ({
        svg: figure.svg,
        imageData: figure.image,
        label: studioFigureLabel(figureOwner, index),
      })),
    [displayedFigures, figureOwner],
  );
  const figureRunning = (figure: StudioFigure | undefined) =>
    figureJobs.some(
      (job) =>
        job.figureId === figure?.id &&
        ["queued", "running"].includes(job.state),
    );
  const canEditFigure = (index: number) => {
    const figure = displayedFigures?.[index];
    return Boolean(figure && onEditFigure) && !locked && !figureRunning(figure);
  };
  const openFigure = (index: number) => {
    const figure = displayedFigures?.[index];
    if (!figure || !canEditFigure(index)) return;
    onSelect(crop.id);
    if (!editing) {
      onEditFigure!(crop, figure);
      return;
    }
    // 고치는 중 — 고친 도형은 초안으로 받고 «저장»할 때 같이 들어간다(수학 카드와 같다)
    onEditFigure!({ ...crop, figures: draftFigures }, figure, (result) =>
      setFigureEdits((edits) => ({ ...edits, [figure.id]: result })),
    );
  };
  const figureDisplay = displayedFigures?.length ? (
    <Field label="도표">
      <div className={styles.content}>
        <SourceEditorDisplay
          value=""
          figures={visualFigures}
          onFigureClick={openFigure}
          isFigureEditable={canEditFigure}
        />
      </div>
    </Field>
  ) : null;
  // 꺼진 단추의 까닭 — 단추를 끄는 조건(AI 연결 · 잠금 · 고치는 중 · 이 문항 작업)과 같은 것을 본다(수학 카드와 같다)
  const card = {
    noAi: available ? null : STUDIO_NO_AI_REASON,
    locked,
    editing,
    busyWork: activeJob
      ? studioWorkName(studioCropWorkKind(activeJob.action)).running
      : figureBusy
        ? studioWorkName("svg").running
        : null,
  };
  /** «문자 인식» · «다시 시도» — `!available || busy || editing || locked` */
  const actionTitle = studioCardReason(card) ?? undefined;
  const validPoints = studioEnglishPointsValue(draft.points) !== undefined;
  const warnings = [
    ...(fields?.warnings ?? []),
    ...heads.flatMap((head) => head.read?.fields.warnings ?? []),
  ];
  // 도형 AI 경고(수학 카드의 `aiWarnings` 줄) — 읽기 경고로 이미 보이는 문장은 한 번만(고치는 동안은 읽기 경고가 숨는다)
  const aiWarnings = [
    ...new Set(visibleStudioWarnings(crop.aiWarnings)),
  ].filter((warning) => editing || !warnings.includes(warning));
  // 번호 칸 — 묶은 문항은 적을 곳(`onRename`)이 있어야 세운다
  const canRename = !english.key || Boolean(review.onRename);
  const nextLabel = studioEnglishLabelInput(draftLabel);
  const labelReason = !canRename
    ? null
    : nextLabel === null
      ? STUDIO_ENGLISH_LABEL_FORMAT_REASON
      : nextLabel === english.label
        ? null
        : (review.renameReason?.(crop, nextLabel) ?? null);

  const seenNow = (): EditBase["seen"] => ({
    question: readKey(english.read),
    heads: Object.fromEntries(
      heads.map((head) => [head.key, readKey(head.read)]),
    ),
  });
  const startEdit = () => {
    if (busy) return;
    onSelect(crop.id);
    const questionDraft = studioEnglishQuestionDraft(fields);
    const drafts = Object.fromEntries(
      heads.map((head) => [
        head.key,
        studioEnglishHeadDraft(head.read?.fields),
      ]),
    );
    setDraft(questionDraft);
    setHeadDrafts(drafts);
    setFigureEdits({});
    setDraftType(crop.questionType);
    setDraftLabel(english.label);
    const solutionNow = studioEnglishSolutionDraft(crop.answer, solution);
    const headSolutionsNow = Object.fromEntries(
      heads.flatMap((head) =>
        review.headSolutions?.[head.key]
          ? [
              [
                head.key,
                studioEnglishHeadSolutionDraft(review.headSolutions[head.key]),
              ],
            ]
          : [],
      ),
    );
    setSolutionDraft(solutionNow);
    setHeadSolutionDrafts(headSolutionsNow);
    setSolutionOrigin({
      question: JSON.stringify(solutionNow),
      heads: Object.fromEntries(
        Object.entries(headSolutionsNow).map(([key, value]) => [
          key,
          JSON.stringify(value),
        ]),
      ),
    });
    setBase({
      origin: {
        question: JSON.stringify(questionDraft),
        heads: Object.fromEntries(
          Object.entries(drafts).map(([key, value]) => [
            key,
            JSON.stringify(value),
          ]),
        ),
      },
      seen: seenNow(),
    });
    setArrived(false);
    setEditing(true);
  };
  const closeEdit = () => {
    setEditing(false);
    setArrived(false);
    setBase(null);
    setSolutionOrigin(null);
  };
  const saveEdit = () => {
    const next = studioEnglishQuestionFromDraft(draft, fields);
    if (!next || !base || labelReason) return;
    // 원장님이 고친 칸만 저장한다 — 안 고친 칸은 그사이 들어온 읽기 결과를 그대로 둔다
    const questionChanged = JSON.stringify(draft) !== base.origin.question;
    const changedHeads = heads.filter(
      (head) =>
        headDrafts[head.key] &&
        JSON.stringify(headDrafts[head.key]) !== base.origin.heads[head.key],
    );
    // 고친 칸 위에 읽기 결과가 들어왔으면 덮지 않고 알린다 — 한 번 알린 뒤 다시 저장하면 고친 내용으로 덮는다
    const seen = seenNow();
    if (
      (questionChanged && seen.question !== base.seen.question) ||
      changedHeads.some(
        (head) => seen.heads[head.key] !== base.seen.heads[head.key],
      )
    ) {
      setBase({ ...base, seen });
      setArrived(true);
      return;
    }
    // 해설 칸 — 고친 것만. 손으로 고친 해설은 지금 읽은 글(이번에 고친 글 포함)을 본 것으로 적는다
    const solutionChanged =
      solutionOrigin !== null &&
      JSON.stringify(solutionDraft) !== solutionOrigin.question;
    const changedHeadSolutions = heads.filter(
      (head) =>
        solutionOrigin !== null &&
        headSolutionDrafts[head.key] &&
        JSON.stringify(headSolutionDrafts[head.key]) !==
          solutionOrigin.heads[head.key],
    );
    for (const head of changedHeads)
      review.onSaveHead(
        head.key,
        studioEnglishHeadFromDraft(headDrafts[head.key], head.read?.fields),
        head.parts,
      );
    for (const head of changedHeadSolutions)
      review.onSaveHeadSolution?.(
        head.key,
        studioEnglishHeadSolutionFromDraft(
          headSolutionDrafts[head.key],
          review.headSolutions?.[head.key],
        ),
        changedHeads.includes(head)
          ? studioEnglishHeadFromDraft(headDrafts[head.key], head.read?.fields)
          : head.read?.fields,
      );
    const readNow = questionChanged
      ? {
          fields: next,
          parts: studioEnglishPartsSignature(
            studioEnglishReadBundle(english).own,
          ),
          edited: true as const,
        }
      : english.read;
    const solutionPatch = solutionChanged
      ? studioEnglishSolutionFromDraft(
          solutionDraft,
          solution,
          // 이번에 고친 읽은 칸(문항 · 머리)까지 넣은 지문
          readNow && solutionInput
            ? studioEnglishSolutionBasis({
                question: readNow.fields,
                heads: solutionInput.heads.map((head) => {
                  const edited = changedHeads.find(
                    (item) => item.key === head.key,
                  );
                  return edited
                    ? {
                        key: head.key,
                        fields: studioEnglishHeadFromDraft(
                          headDrafts[head.key],
                          edited.read?.fields,
                        ),
                      }
                    : head;
                }),
              })
            : (solution?.basis ?? ""),
        )
      : null;
    // 수학 카드에서 가져온 칸 — 바뀐 것만. 번호는 손으로 그린 문항이면 크롭에, 묶은 문항이면 작업에(`onRename`)
    const typeChanged = draftType !== crop.questionType;
    const figuresChanged = Object.keys(figureEdits).length > 0;
    const label =
      canRename && nextLabel !== null && nextLabel !== english.label
        ? nextLabel
        : null;
    const ownLabel = label !== null && !english.key;
    if (
      questionChanged ||
      solutionPatch ||
      typeChanged ||
      figuresChanged ||
      ownLabel
    ) {
      onSelect(crop.id);
      onUpdate(crop.id, {
        ...(questionChanged || ownLabel
          ? {
              english: {
                ...english,
                // 고친 칸은 지금 본문 조각을 읽은 것으로, 손으로 고친 것으로 적는다 — 자동 읽기가 덮지 않는다
                ...(questionChanged ? { read: readNow } : {}),
                ...(ownLabel ? { label: label! } : {}),
              },
            }
          : {}),
        ...(solutionPatch ?? {}),
        ...(typeChanged ? { questionType: draftType } : {}),
        ...(figuresChanged ? { figures: draftFigures } : {}),
      });
    }
    if (label !== null && english.key) review.onRename?.(crop, label);
    closeEdit();
  };
  const setHead = (key: string, patch: Partial<StudioEnglishHeadDraft>) =>
    setHeadDrafts((previous) => ({
      ...previous,
      [key]: { ...previous[key], ...patch },
    }));
  const setHeadSolution = (
    key: string,
    patch: Partial<StudioEnglishHeadSolutionDraft>,
  ) =>
    setHeadSolutionDrafts((previous) => ({
      ...previous,
      [key]: { ...previous[key], ...patch },
    }));

  return (
    <article
      className={styles.card}
      data-crop-id={crop.id}
      data-selected={activeId === crop.id}
      aria-label={`${title} 인식 결과`}
    >
      <div className={styles.cardHeading}>
        {editing && canRename ? (
          // 수학 카드의 «문제 번호» 칸 자리 — 영어 이름은 «3» · «서술형 1»(빈칸은 번호 없음)
          <input
            type="text"
            className={`${styles.sourceNumber} ${styles.englishLabel}`}
            aria-label="문제 번호"
            placeholder="번호 없음"
            maxLength={12}
            value={draftLabel}
            aria-invalid={Boolean(labelReason)}
            title={labelReason ?? undefined}
            onChange={(event) => setDraftLabel(event.target.value)}
          />
        ) : (
          <button
            type="button"
            className={styles.number}
            onClick={() => onSelect(crop.id)}
          >
            {title}
          </button>
        )}
        {state !== "unread" && (
          <span>
            {state === "stale"
              ? "다시 읽기 필요"
              : warnings.length && !crop.reviewed
                ? "인식 확인 필요"
                : "인식 완료"}
          </span>
        )}
        {/* 수학 카드와 같은 자리 · 같은 말 — ② «문제 유형»과 같은 값 */}
        <span>
          {crop.questionType
            ? STUDIO_QUESTION_TYPES[crop.questionType]
            : "유형 미확인"}
        </span>
        <span className={crop.reviewed ? styles.confirmed : styles.pending}>
          {crop.reviewed ? "검수 완료" : "검수 전"}
        </span>
        <div className={styles.actions}>
          <button
            type="button"
            disabled={!available || busy || editing || locked}
            title={actionTitle}
            onClick={() => onRun("ocr", [crop.id])}
          >
            {english.read ? "다시 인식" : "문자 인식"}
          </button>
          {editing ? (
            <>
              <button type="button" onClick={closeEdit}>
                취소
              </button>
              <button
                type="button"
                className={styles.saveEdit}
                onClick={saveEdit}
                disabled={!validPoints || Boolean(labelReason)}
                title={
                  labelReason ??
                  (validPoints ? undefined : STUDIO_ENGLISH_POINTS_REASON)
                }
              >
                저장
              </button>
            </>
          ) : (
            <button
              type="button"
              aria-expanded={editing}
              disabled={busy || locked}
              title={studioCardReason({ ...card, noAi: null }) ?? undefined}
              onClick={startEdit}
            >
              내용 수정
            </button>
          )}
        </div>
      </div>
      {activeJob && (
        <WorkProgress
          label={`${studioWorkName(studioCropWorkKind(activeJob.action)).long} ${activeJob.state === "queued" ? "대기 중" : "중"}`}
          variant="inline"
          startedAt={activeJob.startedAt}
          onCancel={() => onCancel(crop.id, activeJob.action)}
          cancelLabel="취소"
        />
      )}
      {failed && (
        <div className={styles.error} role="alert">
          {failed.error}
          <button
            type="button"
            disabled={!available || busy || editing || locked}
            title={actionTitle}
            onClick={() => onRetry(crop.id, failed.action)}
          >
            다시 시도
          </button>
        </div>
      )}
      {state === "stale" && !busy && (
        <p className={styles.warning}>
          조각이 바뀌었습니다. 다시 인식해 주세요.
        </p>
      )}
      {editing && arrived && (
        <p className={styles.warning} role="status">
          {READ_ARRIVED}
        </p>
      )}
      {heads.map((head) => (
        <section
          key={head.key}
          className={styles.answer}
          aria-label={`같이 쓰는 머리 ${review.headLabel(head.key)}`}
        >
          <strong>같이 쓰는 머리 {review.headLabel(head.key)}</strong>
          {editing ? (
            <div className={`${styles.editor} ${styles.englishEditor}`}>
              <p className={styles.lockNote}>
                이 머리를 고치면 문항 {review.headUsers(head.key).join(" · ")}에
                같이 반영됩니다.
              </p>
              <label>
                발문 줄
                <AutoGrowTextarea
                  value={headDrafts[head.key]?.instruction ?? ""}
                  onChange={(event) =>
                    setHead(head.key, { instruction: event.target.value })
                  }
                />
              </label>
              <label>
                공통 지문
                <AutoGrowTextarea
                  value={headDrafts[head.key]?.passage ?? ""}
                  onChange={(event) =>
                    setHead(head.key, { passage: event.target.value })
                  }
                />
              </label>
              <label>
                공통 지문 각주 (줄마다 하나)
                <AutoGrowTextarea
                  value={headDrafts[head.key]?.notes ?? ""}
                  onChange={(event) =>
                    setHead(head.key, { notes: event.target.value })
                  }
                />
              </label>
              {headSolutionDrafts[head.key] && (
                <>
                  <label>
                    공통 지문 해석
                    <AutoGrowTextarea
                      value={headSolutionDrafts[head.key].translation}
                      onChange={(event) =>
                        setHeadSolution(head.key, {
                          translation: event.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    공통 지문 어휘 (줄마다 하나 · 낱말 뜻)
                    <AutoGrowTextarea
                      value={headSolutionDrafts[head.key].vocabulary}
                      onChange={(event) =>
                        setHeadSolution(head.key, {
                          vocabulary: event.target.value,
                        })
                      }
                    />
                  </label>
                </>
              )}
            </div>
          ) : head.read ? (
            <>
              <HeadFields fields={head.read.fields} />
              {review.headSolutions?.[head.key] && (
                <HeadSolution
                  solution={review.headSolutions[head.key]}
                  stale={
                    studioEnglishHeadSolutionState(
                      review.headSolutions[head.key],
                      head.read.fields,
                    ) === "stale"
                  }
                />
              )}
            </>
          ) : (
            <p className={styles.muted}>아직 읽지 않았습니다.</p>
          )}
        </section>
      ))}
      {editing ? (
        <div className={`${styles.editor} ${styles.englishEditor}`}>
          <label>
            발문
            <AutoGrowTextarea
              value={draft.prompt}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  prompt: event.target.value,
                }))
              }
            />
          </label>
          <label>
            배점
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step={0.1}
              value={draft.points}
              aria-invalid={!validPoints}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  points: event.target.value,
                }))
              }
            />
          </label>
          <label>
            주어진 문장
            <AutoGrowTextarea
              value={draft.given}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  given: event.target.value,
                }))
              }
            />
          </label>
          {/* 고치는 동안에도 도형을 보고 눌러 고친다 — 지면 차례(주어진 문장 → 도표 → 지문) 그대로 */}
          {figureDisplay}
          <label>
            지문
            <AutoGrowTextarea
              value={draft.passage}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  passage: event.target.value,
                }))
              }
            />
          </label>
          <label>
            각주 (줄마다 하나)
            <AutoGrowTextarea
              value={draft.notes}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  notes: event.target.value,
                }))
              }
            />
          </label>
          <label>
            상자 (첫 줄에 &lt;보기&gt; · &lt;조건&gt;, 항목은 줄마다)
            <AutoGrowTextarea
              value={draft.boxes}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  boxes: event.target.value,
                }))
              }
            />
          </label>
          {draft.options.map((option, index) => (
            <label key={index}>
              보기 {CIRCLED[index] ?? index + 1}
              <AutoGrowTextarea
                value={option}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    options: previous.options.map((item, order) =>
                      order === index ? event.target.value : item,
                    ),
                  }))
                }
              />
            </label>
          ))}
          <label>
            답란 (줄마다 하나, 빈칸은 _____)
            <AutoGrowTextarea
              value={draft.answerLines}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  answerLines: event.target.value,
                }))
              }
            />
          </label>
          <label>
            도표 설명
            <AutoGrowTextarea
              value={draft.figure}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  figure: event.target.value,
                }))
              }
            />
          </label>
          {/* 수학 카드의 «문제 유형» 칸 — ② 의 «문제 유형»과 같은 값 */}
          <label>
            문제 유형
            <select
              value={draftType ?? ""}
              onChange={(event) =>
                setDraftType(
                  (event.target.value ||
                    undefined) as StudioCrop["questionType"],
                )
              }
            >
              <option value="">유형 미확인</option>
              {Object.entries(STUDIO_QUESTION_TYPES).map(([value, name]) => (
                <option value={value} key={value}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {/* 수학 카드의 «정답» · «풀이» 칸 자리 — 해설지의 칸 차례 그대로 */}
          <label>
            정답
            <AutoGrowTextarea
              value={solutionDraft.answer}
              onChange={(event) =>
                setSolutionDraft((previous) => ({
                  ...previous,
                  answer: event.target.value,
                }))
              }
            />
          </label>
          <label>
            해석
            <AutoGrowTextarea
              value={solutionDraft.translation}
              onChange={(event) =>
                setSolutionDraft((previous) => ({
                  ...previous,
                  translation: event.target.value,
                }))
              }
            />
          </label>
          <label>
            해설
            <AutoGrowTextarea
              value={solutionDraft.explanation}
              onChange={(event) =>
                setSolutionDraft((previous) => ({
                  ...previous,
                  explanation: event.target.value,
                }))
              }
            />
          </label>
          <label>
            오답 풀이 (줄마다 하나 · 번호 까닭)
            <AutoGrowTextarea
              value={solutionDraft.distractors}
              onChange={(event) =>
                setSolutionDraft((previous) => ({
                  ...previous,
                  distractors: event.target.value,
                }))
              }
            />
          </label>
          <label>
            어휘 (줄마다 하나 · 낱말 뜻)
            <AutoGrowTextarea
              value={solutionDraft.vocabulary}
              onChange={(event) =>
                setSolutionDraft((previous) => ({
                  ...previous,
                  vocabulary: event.target.value,
                }))
              }
            />
          </label>
        </div>
      ) : fields ? (
        <QuestionFields fields={fields} figures={figureDisplay} />
      ) : (
        <>
          <p className={styles.muted}>
            아직 문자 인식 결과가 없습니다. 원본을 인식하거나 내용을 직접 입력해
            주세요.
          </p>
          {figureDisplay}
        </>
      )}
      {/*
        수학 카드의 «도형 N개» 칸 그대로 — 진행 · 실패 · SVG 생성. SVG 가 끝난 도형은 그림을 눌러 고친다.
        도형이 없는 문항에는 칸째 세우지 않는다(원장님 2026-12-08 «영어는 대부분의 문제에서 '도형'이 존재하지 않기 때문에 ·
        필요할때만» — ② 검수 칸의 «내부 도형»과 같은 규칙). 도표는 ② «도형 추가»로 잡으면 이 칸이 선다.
      */}
      {displayedFigures?.length ? (
        <div className={styles.figures}>
          <div className={styles.figureHeading}>
            <strong>도형 {displayedFigures.length}개</strong>
          </div>
          {displayedFigures.length
            ? displayedFigures.map((figure, index) => {
                const job = figureJobs.find(
                  (job) => job.figureId === figure.id,
                );
                const drawing =
                  job && ["queued", "running"].includes(job.state);
                if (figure.svg && !drawing) return null;
                return (
                  <figure key={figure.id}>
                    {drawing && (
                      <WorkProgress
                        label={
                          job.state === "queued"
                            ? "SVG 생성 대기 중"
                            : (job.stage ?? "SVG 생성 중")
                        }
                        variant="inline"
                        startedAt={job.startedAt}
                        onCancel={() => onCancelFigure?.(crop.id, figure.id)}
                        cancelLabel="이 도형 취소"
                      />
                    )}
                    {job?.state === "error" && (
                      <p
                        className={styles.warning}
                        role="alert"
                        title={job.errorDetail}
                      >
                        {job.error}
                      </p>
                    )}
                    {!figure.svg && (
                      <figcaption>
                        <span>
                          {studioFigureLabel(figureOwner, index)} ·{" "}
                          {drawing
                            ? "원본 · SVG 생성 중"
                            : "원본 크롭 · SVG 미생성"}
                        </span>
                        <button
                          type="button"
                          disabled={
                            !figureAvailable || busy || editing || locked
                          }
                          title={
                            studioCardReason({
                              ...card,
                              noAi: figureAvailable
                                ? null
                                : STUDIO_NO_AI_REASON,
                            }) ?? undefined
                          }
                          onClick={() => onRenderFigure?.(crop.id, figure.id)}
                        >
                          {job?.state === "error"
                            ? "SVG 다시 시도"
                            : "SVG 생성"}
                        </button>
                      </figcaption>
                    )}
                  </figure>
                );
              })
            : null}
        </div>
      ) : null}
      {/* 도형 AI 경고 — 수학 카드와 같은 자리(도형 칸 아래) · 같은 꼴 */}
      {aiWarnings.map((warning, index) => (
        <p className={styles.warning} key={`ai-${index}`}>
          {warning}
        </p>
      ))}
      {/* 수학 카드의 «정답» · «해설» 자리 — 해설지의 칸 차례(정답 → 해석 → 해설 → 오답 풀이 → 어휘). 유형명은 보이지 않는다. */}
      {!editing && solutionState === "stale" && !busy && (
        <p className={styles.warning}>
          해설 다시 생성 필요 — 읽은 글이 바뀌었습니다.
        </p>
      )}
      {!editing && crop.answer.trim() && (
        <Field label="정답">
          <PlainText text={crop.answer} />
        </Field>
      )}
      {!editing && solution && (
        <>
          {solution.translation.trim() && (
            <Field label="해석">
              <PlainText text={solution.translation} />
            </Field>
          )}
          {solution.explanation.trim() && (
            <Field label="해설">
              <PlainText text={solution.explanation} />
            </Field>
          )}
          {solution.distractors.length > 0 && (
            <Field label="오답 풀이">
              <PlainText text={distractorText(solution.distractors)} />
            </Field>
          )}
          {solution.vocabulary.length > 0 && (
            <Field label="어휘">
              <PlainText text={vocabularyText(solution.vocabulary)} />
            </Field>
          )}
          {solution.warnings.map((warning, index) => (
            <p className={styles.warning} key={`solution-${index}`}>
              {warning}
            </p>
          ))}
        </>
      )}
      {/* 모델이 «읽기 어려웠던 곳»으로 적은 줄 — 수학 경고 줄 꼴. 머리의 경고는 머리 칸 안에 있다. */}
      {!editing &&
        (fields?.warnings ?? []).map((warning, index) => (
          <p className={styles.warning} key={index}>
            {warning}
          </p>
        ))}
      <div className={styles.cardFooter}>
        <label>
          출력
          <select
            aria-label={`${title} 출력 방식`}
            value={output.mode}
            disabled={editing || locked}
            title={
              studioCardReason({ ...card, noAi: null, busyWork: null }) ??
              undefined
            }
            onChange={(event) =>
              onUpdate(crop.id, {
                mode: event.target.value as StudioCrop["mode"],
              })
            }
          >
            <option value="image">원본 이미지</option>
            <option value="text" disabled={!output.canText}>
              인식한 텍스트
            </option>
          </select>
        </label>
        {/* 수학 카드와 같은 자리 · 같은 잠금 — 지금 조각을 다 읽은 문항만(수학 «내용이 있어야») */}
        <button
          type="button"
          disabled={!available || busy || editing || locked || !solutionInput}
          title={
            studioCardReason({
              ...card,
              missing: solutionInput
                ? null
                : state === "stale"
                  ? STUDIO_ENGLISH_STALE_REASON
                  : STUDIO_ENGLISH_UNREAD_REASON,
            }) ?? undefined
          }
          onClick={() => onRun("solution", [crop.id])}
        >
          {solution ? "해설 다시 생성" : "해설 생성"}
        </button>
        {locked && <span className={styles.lockNote}>{LOCKED_HINT}</span>}
        <button
          type="button"
          disabled={busy || editing}
          title={studioCardReviewReason(card) ?? undefined}
          onClick={() => onUpdate(crop.id, { reviewed: !locked })}
        >
          {locked ? "검수 완료 취소" : "이 문제 검수 완료"}
        </button>
        {/* 수학 카드와 같은 자리 — 표시와 «반영»은 한 덩어리로 줄 오른쪽 끝 */}
        {cart && studioCartLabel(cart) && (
          <span className={styles.cartSlot} data-studio-cart-slot>
            <StudioCartChip state={cart} />
            {cart === "stale" && onReflect && (
              <button
                type="button"
                aria-label={`${title} 고친 내용 반영`}
                disabled={busy || editing}
                onClick={() => onReflect(crop.id)}
              >
                반영
              </button>
            )}
          </span>
        )}
      </div>
    </article>
  );
}
