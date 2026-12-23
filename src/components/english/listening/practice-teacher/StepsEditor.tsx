"use client";

/**
 * 문제풀이 단계 편집(원장님 2026-12-22 «공용단계는 공용으로 냅두고, 안에 문제풀이 단계를 원하는대로 입맛대로 커스텀구성»).
 *
 * 맨 위에서 푸는 방식을 고른다 — «한 문항씩»(아래의 단계대로) · «실전처럼»(하루 문항을 이어 듣고 끝에 채점 · 단계 칸을 감춘다).
 *
 * 왼쪽: 가로로 이어진 칸 줄 — 앞뒤의 공용 칸(옅은 고정 칸)은 못 빼고, 그 사이의 칸을 넣고 · 빼고 · 옮긴다. 칸은 칸째 끈다(손잡이
 * 표지 없음 · 손가락은 길게 · Alt+화살표 — 공용 끌기 `useReorder`). 칸을 누르면 줄 아래에서 그 칸의 값을 고친다.
 * 오른쪽: 틀린 학생 · 맞힌 학생이 지나는 차례와 실제 학생 화면. 차례 · 막는 짝은 계약의 함수(`practicePath` ·
 * `practiceStepIssues`)로만 셈한다 — 서버와 같은 함수다.
 */
import dynamic from "next/dynamic";
import { Fragment, useRef, useState, type ReactNode } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { moveItem } from "@/components/reorder/reorderMath";
import { useReorder } from "@/components/reorder/useReorder";
import {
  PRACTICE_BLOCK_NAMES,
  PRACTICE_BLOCKS_MAX,
  PRACTICE_EXAM_RULES,
  PRACTICE_MODE_NAMES,
  PRACTICE_RETRY_RULE,
  practiceBlockDetail,
  practicePath,
  practiceStepIssues,
  type PracticeBlock,
  type PracticeBlockKind,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";
import { Field, Seg, Stepper } from "./parts";
import type { StepPreviewAt } from "./previewWalk";
import type { PreviewSetSummary, TeacherPracticeSource } from "./source";
import s from "@/components/check-sheet/checkSheet.module.css";

// 학생 화면 묶음은 편집을 열 때만 받는다
const StepPreview = dynamic(() => import("./StepPreview"), {
  ssr: false,
  loading: () => <p className={s.loading}>학생 화면을 여는 중입니다.</p>,
});

const WHO = [
  ["wrong", "틀린 문항만"],
  ["all", "모든 문항"],
] as const;
const whoText = (who: PracticeBlock["who"]) =>
  who === "all" ? "모든 문항" : "틀린 문항만";

const KINDS: readonly { kind: PracticeBlockKind; about: string }[] = [
  { kind: "notice", about: "틀렸다고 알리고 다음 단계로 이끕니다." },
  {
    kind: "relisten",
    about: "문장을 하나씩 다시 듣습니다. 대본 없이 · 영문 · 해석까지.",
  },
  { kind: "retry", about: "같은 문제를 다시 풉니다. 한 번 또는 맞힐 때까지." },
  {
    kind: "dictation",
    about: "들은 문장을 받아씁니다. 기본형 · 심화형.",
  },
  { kind: "explain", about: "정답과 대본 · 해석을 봅니다." },
];
function newBlock(
  kind: PracticeBlockKind,
  blocks: readonly PracticeBlock[],
): PracticeBlock {
  let n = 1;
  while (blocks.some((b) => b.id === `${kind}${n}`)) n++;
  const id = `${kind}${n}`;
  if (kind === "notice") return { id, kind, who: "wrong" };
  if (kind === "relisten")
    return { id, kind, who: "wrong", text: "en", advance: "manual" };
  if (kind === "retry") return { id, kind, who: "wrong", until: "once" };
  if (kind === "dictation")
    return {
      id,
      kind,
      who: "wrong",
      form: "basic",
      until: "correct",
      ko: true,
    };
  return { id, kind, who: "wrong" };
}

/** 고른 자리 — 듣기 · 문제 / 칸 / 문항 끝 */
const LISTEN = "listen";
const END = "end";

export function StepsEditor({
  mode,
  steps,
  passMark,
  onMode,
  onChange,
  onPassMark,
  source,
  sets,
  previewSetId,
  children,
}: {
  /** 푸는 방식 — «한 문항씩»이면 단계를 고치고, «실전처럼»이면 규칙과 합격선만 보인다 */
  mode: PracticeHomeworkMode;
  steps: PracticeFlowSteps;
  passMark: number;
  onMode: (mode: PracticeHomeworkMode) => void;
  onChange: (steps: PracticeFlowSteps) => void;
  onPassMark: (passMark: number) => void;
  source: TeacherPracticeSource;
  sets: readonly PreviewSetSummary[];
  /** 미리 볼 회차 — 없으면 목록의 첫 회차 */
  previewSetId?: string | null;
  /** 단계 아래에 이어 둘 칸(틀의 조건) */
  children?: ReactNode;
}) {
  const { blocks } = steps;
  // 처음에는 고른 칸이 없다 — 넣는 단계는 맨 끝에 이어진다(보이는 것은 듣기 · 문제)
  const [picked, setPicked] = useState<string>("");
  const [adding, setAdding] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const rowRef = useRef<HTMLOListElement>(null);
  const at = blocks.findIndex((b) => b.id === picked);
  const block = blocks[at] ?? null;
  const issues = practiceStepIssues(blocks);
  const bad = new Set(issues.map((issue) => issue.at));
  const wrongPath = practicePath(steps, "wrong");
  const rightPath = practicePath(steps, "right");
  const setBlocks = (next: PracticeBlock[]) =>
    onChange({ ...steps, blocks: next });
  const move = (from: number, offset: number) =>
    setBlocks(moveItem(blocks, from, offset));
  const patch = (value: Partial<PracticeBlock>) =>
    setBlocks(
      blocks.map((b, i) =>
        i === at ? ({ ...b, ...value } as PracticeBlock) : b,
      ),
    );
  const reorder = useReorder({
    axis: "x",
    count: blocks.length,
    root: rowRef,
    label: (index) => PRACTICE_BLOCK_NAMES[blocks[index]!.kind],
    onStart: (index) => setPicked(blocks[index]!.id),
    onMove: ({ from, offset }) => move(from, offset),
  });

  // 고른 칸 바로 뒤 — 고른 것이 없거나 문항 끝이면 맨 끝
  const insertAt = at >= 0 ? at + 1 : picked === LISTEN ? 0 : blocks.length;
  function add(kind: PracticeBlockKind) {
    const made = newBlock(kind, blocks);
    const to = insertAt;
    setBlocks([...blocks.slice(0, to), made, ...blocks.slice(to)]);
    setPicked(made.id);
    setAdding(false);
  }
  function remove() {
    setBlocks(blocks.filter((_, i) => i !== at));
    setPicked(blocks[at + 1]?.id ?? blocks[at - 1]?.id ?? LISTEN);
  }

  const pathText = (path: readonly number[]) =>
    [
      "듣기 · 문제",
      ...path.map((i) => {
        const b = blocks[i]!;
        const detail = practiceBlockDetail(b);
        return `${PRACTICE_BLOCK_NAMES[b.kind]}${detail ? `(${detail})` : ""}`;
      }),
      "다음 문항",
    ].join(" → ");
  const previewAt: StepPreviewAt = block
    ? { block: block.id }
    : picked === END
      ? "end"
      : "listen";
  const setId = previewSetId ?? sets[0]?.setId ?? null;
  const unseen = block && !wrongPath.includes(at);
  const issueLines = issues.map((issue) => (
    <p
      key={`${issue.at}-${issue.message}`}
      role="alert"
      className={s.error}
      style={{ margin: "12px 0 0" }}
    >
      {issue.at + 1}번째 {PRACTICE_BLOCK_NAMES[blocks[issue.at]!.kind]} —{" "}
      {issue.message}
    </p>
  ));
  const modeField = (
    <div style={{ marginBottom: 16 }}>
      <Field label="푸는 방식">
        <Seg
          label="푸는 방식"
          full
          value={mode}
          options={[
            ["steps", PRACTICE_MODE_NAMES.steps],
            ["exam", PRACTICE_MODE_NAMES.exam],
          ]}
          onChange={onMode}
        />
      </Field>
    </div>
  );

  // 실전처럼 — 단계 칸은 감추기만 한다(값은 그대로 · «한 문항씩»으로 돌아오면 고치던 그대로)
  if (mode === "exam")
    return (
      <div className={s.assign}>
        <div className={`${s.card} ${s.pad}`}>
          {modeField}
          <ul className={s.examRules} aria-label="실전처럼 푸는 규칙">
            {PRACTICE_EXAM_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          <Field label="합격선 · 결과와 검사표에 표시만 합니다">
            <span className={s.row}>
              <Stepper
                label="합격선"
                value={passMark}
                unit="점"
                min={50}
                max={100}
                step={5}
                onChange={onPassMark}
              />
            </span>
          </Field>
          {issues.length ? (
            <>
              {issueLines}
              <p className={s.note}>
                «한 문항씩»을 골라 단계를 고치면 저장할 수 있습니다.
              </p>
            </>
          ) : null}
          {children}
        </div>
        <section
          className={`${s.card} ${s.side} ${s.stickySide}`}
          aria-label="학생이 지나는 차례"
        >
          <div className={s.sideBody}>
            <div role="group" aria-label="모든 학생" className={s.pathLine}>
              <b>모든 학생</b>
              <span>
                안내 → 하루 문항 이어 듣고 풀기 → 한꺼번에 채점 → 결과
              </span>
            </div>
            <div
              role="group"
              aria-label="틀린 문항 연습하기"
              className={s.pathLine}
            >
              <b>틀린 문항</b>
              <span>{pathText(wrongPath)}</span>
            </div>
            <p className={s.note}>
              결과 화면의 «틀린 문항 연습하기»는 «한 문항씩»의 단계대로 돕니다.
              하지 않아도 과제는 끝난 것이고 점수도 바뀌지 않습니다.
            </p>
          </div>
        </section>
      </div>
    );

  return (
    <div className={s.assign}>
      <div className={`${s.card} ${s.pad}`}>
        {modeField}
        <div className={s.flowHead}>
          <p className={s.secH}>
            문제풀이 단계{" "}
            <small>칸을 누르면 고치고, 칸째 끌면 차례가 바뀝니다</small>
          </p>
          <button
            ref={addRef}
            type="button"
            className={`${s.btn} ${s.sm}`}
            disabled={blocks.length >= PRACTICE_BLOCKS_MAX}
            onClick={() => setAdding(true)}
          >
            단계 넣기
          </button>
        </div>
        <ol ref={rowRef} className={s.flow} aria-label="단계 차례">
          <li className={s.flowFixed}>과제 열기</li>
          <li>
            <button
              type="button"
              className={`${s.chipStep} ${s.chipShared}`}
              aria-pressed={picked === LISTEN}
              onClick={() => setPicked(LISTEN)}
            >
              <b>듣기 · 문제</b>
              <span>
                {steps.listen === "together" ? "함께 보기" : "듣고 나서 보기"}
              </span>
            </button>
          </li>
          {blocks.map((b, i) => (
            <li key={b.id} {...reorder.itemProps(i)}>
              <button
                type="button"
                {...reorder.handleProps(i, {
                  surface: true,
                  className: s.chipStep,
                })}
                aria-pressed={i === at}
                data-bad={bad.has(i) || undefined}
                onClick={() => setPicked(b.id)}
              >
                <i aria-hidden="true">{i + 1}</i>
                <b>{PRACTICE_BLOCK_NAMES[b.kind]}</b>
                {bad.has(i) ? (
                  <span className="sr-only">고칠 곳 있음</span>
                ) : null}
                {practiceBlockDetail(b) ? (
                  <span>{practiceBlockDetail(b)}</span>
                ) : null}
                <em data-all={b.who === "all" || undefined}>
                  {whoText(b.who)}
                </em>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={`${s.chipStep} ${s.chipShared}`}
              aria-pressed={picked === END}
              onClick={() => setPicked(END)}
            >
              <b>문항 끝</b>
            </button>
          </li>
          <li className={s.flowFixed}>과제 끝</li>
        </ol>
        {reorder.overlay}
        {issueLines}

        <section className={s.stepPanel} aria-label="고른 단계">
          <div className={s.flowHead}>
            <p className={s.secH}>
              {block
                ? `${at + 1}번째 · ${PRACTICE_BLOCK_NAMES[block.kind]}`
                : picked === END
                  ? "문항 끝"
                  : "듣기 · 문제"}{" "}
              <small>
                {block
                  ? KINDS.find((k) => k.kind === block.kind)!.about
                  : "늘 있는 단계입니다"}
              </small>
            </p>
            {block ? (
              <span className={s.rowActions}>
                <button
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  disabled={at === 0}
                  onClick={() => move(at, -1)}
                >
                  앞으로
                </button>
                <button
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  disabled={at === blocks.length - 1}
                  onClick={() => move(at, 1)}
                >
                  뒤로
                </button>
                <button
                  type="button"
                  className={`${s.btn} ${s.sm}`}
                  onClick={remove}
                >
                  빼기
                </button>
              </span>
            ) : null}
          </div>
          {block ? (
            <BlockFields
              block={block}
              passMark={passMark}
              onPatch={patch}
              onPassMark={onPassMark}
            />
          ) : picked === END ? (
            <p className={s.mut}>
              받아쓰기를 한 문항은 점수를 보여 주고, 아니면 바로 다음 문항으로
              넘어갑니다. 마지막 문항이면 과제 결과가 나옵니다.
            </p>
          ) : (
            <Field label="문제 보기">
              <Seg
                label="문제 보기"
                full
                value={steps.listen}
                options={[
                  ["together", "들으면서 함께 보기"],
                  ["after", "듣고 나서 보기"],
                ]}
                onChange={(listen) => onChange({ ...steps, listen })}
              />
            </Field>
          )}
          {unseen ? (
            <p className={s.note}>
              지금 차례로는 이 단계를 지나는 학생이 없습니다. 앞의 «맞힐 때까지»
              다시 풀기에서 모두 맞히고 오기 때문입니다.
            </p>
          ) : null}
        </section>
        {children}
      </div>

      <section
        className={`${s.card} ${s.side} ${s.stickySide}`}
        aria-label="학생이 지나는 차례"
      >
        <div className={s.sideBody}>
          <div
            role="group"
            aria-label="틀린 학생이 지나는 차례"
            className={s.pathLine}
          >
            <b>틀린 학생</b>
            <span>{pathText(wrongPath)}</span>
          </div>
          <div
            role="group"
            aria-label="맞힌 학생이 지나는 차례"
            className={s.pathLine}
          >
            <b>맞힌 학생</b>
            <span>{pathText(rightPath)}</span>
          </div>
          {blocks.some((b) => b.kind === "retry") ? (
            <p className={s.pathRule}>{PRACTICE_RETRY_RULE}</p>
          ) : null}
          {issues.length ? (
            <p className={s.note}>
              붉은 칸을 고치면 학생 화면이 여기에 나옵니다.
            </p>
          ) : unseen ? null : setId ? (
            <StepPreview
              source={source}
              setId={setId}
              steps={steps}
              passMark={passMark}
              at={previewAt}
            />
          ) : (
            <p className={s.note}>미리 볼 회차가 아직 없습니다.</p>
          )}
        </div>
      </section>

      {adding ? (
        <PickerDialog
          title="단계 넣기"
          doneLabel="닫기"
          doneTone="plain"
          size="fit"
          onClose={() => setAdding(false)}
          returnFocus={addRef}
          footer={
            <span className={s.pickerFoot}>
              {block
                ? `${at + 1}번째 ${PRACTICE_BLOCK_NAMES[block.kind]} 바로 뒤에 들어갑니다`
                : insertAt === 0
                  ? "듣기 · 문제 바로 뒤에 들어갑니다"
                  : "맨 끝에 들어갑니다"}{" "}
              · 같은 단계를 여러 번 넣을 수 있습니다
            </span>
          }
        >
          <div className={`${s.root} ${s.pickerList}`} style={{ border: 0 }}>
            {KINDS.map(({ kind, about }) => (
              <button
                key={kind}
                type="button"
                className={s.cls}
                onClick={() => add(kind)}
              >
                {PRACTICE_BLOCK_NAMES[kind]}
                <span>{about}</span>
              </button>
            ))}
          </div>
        </PickerDialog>
      ) : null}
    </div>
  );
}

/** 고른 칸의 값 */
function BlockFields({
  block,
  passMark,
  onPatch,
  onPassMark,
}: {
  block: PracticeBlock;
  passMark: number;
  onPatch: (value: Partial<PracticeBlock>) => void;
  onPassMark: (passMark: number) => void;
}) {
  return (
    <div className={s.g3}>
      {block.kind === "notice" ? (
        <p className={s.mut}>틀린 문항에만 나옵니다.</p>
      ) : (
        <Field label="누가">
          <Seg
            label="누가"
            full
            value={block.who}
            options={WHO}
            onChange={(who) => onPatch({ who } as Partial<PracticeBlock>)}
          />
        </Field>
      )}
      {block.kind === "relisten" ? (
        <Fragment>
          <Field label="넘어가기">
            <Seg
              label="넘어가기"
              full
              value={block.advance}
              options={[
                ["manual", "누를 때만"],
                ["auto", "저절로"],
              ]}
              onChange={(advance) => onPatch({ advance })}
            />
          </Field>
          <Field label="대본">
            <Seg
              label="대본"
              full
              value={block.text}
              options={[
                ["none", "대본 없이"],
                ["en", "영문만"],
                ["enKo", "영문과 해석"],
              ]}
              onChange={(text) => onPatch({ text })}
            />
          </Field>
        </Fragment>
      ) : null}
      {block.kind === "retry" ? (
        <Field label="또 틀리면">
          <Seg
            label="또 틀리면"
            full
            value={block.until}
            options={[
              ["once", "다음 단계로"],
              ["correct", "맞힐 때까지"],
            ]}
            onChange={(until) => onPatch({ until })}
          />
        </Field>
      ) : null}
      {block.kind === "dictation" ? (
        <Fragment>
          <Field label="받아쓰기 꼴">
            <Seg
              label="받아쓰기 꼴"
              full
              value={block.form}
              options={[
                ["basic", "기본형"],
                ["advanced", "심화형"],
              ]}
              onChange={(form) => onPatch({ form })}
            />
          </Field>
          <Field label="언제 마치나">
            <Seg
              label="언제 마치나"
              full
              value={block.until}
              options={[
                ["once", "한 번"],
                ["pass", "합격선까지"],
                ["correct", "맞힐 때까지"],
              ]}
              onChange={(until) => onPatch({ until })}
            />
            <p className={s.note}>
              {block.until === "correct"
                ? "맞힐 때까지 문장을 되풀이해 들려줍니다."
                : "학생 화면에 «다시 재생»과 «넘기기» 단추가 나옵니다."}
            </p>
          </Field>
          <Field label="해석">
            <Seg
              label="해석"
              full
              value={block.ko ? "on" : "off"}
              options={[
                ["on", "같이 보기"],
                ["off", "없음"],
              ]}
              onChange={(ko) => onPatch({ ko: ko === "on" })}
            />
          </Field>
          <Field label="합격선 · 이 과제의 모든 받아쓰기">
            <span className={s.row}>
              <Stepper
                label="합격선"
                value={passMark}
                unit="점"
                min={50}
                max={100}
                step={5}
                onChange={onPassMark}
              />
            </span>
          </Field>
        </Fragment>
      ) : null}
    </div>
  );
}
