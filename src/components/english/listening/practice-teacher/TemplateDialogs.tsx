"use client";

/** 과제 출제 폼의 작은 창 셋 — 틀 고르기 · 이번만 고치기 · 틀로 저장(모두 공용 고르기 창) */
import { useId, useState, type RefObject } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  PRACTICE_TEMPLATE_NAME_MAX,
  type PracticeTemplate,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  practiceStepIssues,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";
import { StepsEditor } from "./StepsEditor";
import {
  BUILTIN_CHOICES,
  flowLine,
  savedChoice,
  templateConditions,
  type TemplateChoice,
} from "./templates";
import {
  practiceErrorText,
  type PreviewSetSummary,
  type TeacherPracticeSource,
} from "./source";
import s from "@/components/check-sheet/checkSheet.module.css";

export function TemplatePicker({
  templates,
  current,
  returnFocus,
  onApply,
  onCancel,
}: {
  templates: readonly PracticeTemplate[];
  current: string;
  returnFocus: RefObject<HTMLButtonElement | null>;
  onApply: (choice: TemplateChoice) => void;
  onCancel: () => void;
}) {
  const [picked, setPicked] = useState(current);
  const saved = templates.map(savedChoice);
  const all = [...BUILTIN_CHOICES, ...saved];
  const chosen = all.find((t) => t.id === picked) ?? null;
  const row = (t: TemplateChoice) => (
    <button
      key={t.id}
      type="button"
      className={s.cls}
      aria-pressed={t.id === picked}
      onClick={() => setPicked(t.id)}
    >
      {t.name}
      <span>{flowLine(t.mode, t.steps, t.settings?.passMark)}</span>
      {t.settings ? <span>{templateConditions(t.settings)}</span> : null}
    </button>
  );
  return (
    <PickerDialog
      title="과제 틀 고르기"
      size="fit"
      cancelLabel="취소"
      doneLabel="적용"
      doneDisabled={!chosen}
      onClose={() => chosen && onApply(chosen)}
      onCancel={onCancel}
      returnFocus={returnFocus}
    >
      <div className={`${s.root} ${s.pickerList}`} style={{ border: 0 }}>
        <p className={s.lbl}>기본 틀 · 단계만 채웁니다</p>
        {BUILTIN_CHOICES.map(row)}
        <p className={s.lbl} style={{ marginTop: 10 }}>
          저장한 틀 · {saved.length}
        </p>
        {saved.length ? (
          saved.map(row)
        ) : (
          <p className={s.mut}>
            저장한 틀이 없습니다. «과제 틀» 탭에서 만들거나 이 폼에서 «틀로
            저장»을 누르세요.
          </p>
        )}
      </div>
    </PickerDialog>
  );
}

export function StepsDialog({
  mode,
  steps,
  passMark,
  source,
  sets,
  previewSetId,
  returnFocus,
  onApply,
  onCancel,
}: {
  mode: PracticeHomeworkMode;
  steps: PracticeFlowSteps;
  passMark: number;
  source: TeacherPracticeSource;
  sets: readonly PreviewSetSummary[];
  previewSetId: string | null;
  returnFocus: RefObject<HTMLButtonElement | null>;
  onApply: (
    steps: PracticeFlowSteps,
    passMark: number,
    mode: PracticeHomeworkMode,
  ) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(steps);
  const [mark, setMark] = useState(passMark);
  const [way, setWay] = useState(mode);
  return (
    <PickerDialog
      title="이번 과제의 단계"
      width="wide"
      cancelLabel="취소"
      doneLabel="적용"
      doneDisabled={practiceStepIssues(draft.blocks).length > 0}
      onClose={() => onApply(draft, mark, way)}
      onCancel={onCancel}
      returnFocus={returnFocus}
      footer={
        <span className={s.pickerFoot}>
          이번에 내는 과제에만 씁니다. 고른 틀은 바뀌지 않습니다.
        </span>
      }
    >
      <div className={`${s.root} ${s.dialogPad}`}>
        <StepsEditor
          mode={way}
          steps={draft}
          passMark={mark}
          onMode={setWay}
          onChange={setDraft}
          onPassMark={setMark}
          source={source}
          sets={sets}
          previewSetId={previewSetId}
        />
      </div>
    </PickerDialog>
  );
}

export function SaveTemplateDialog({
  returnFocus,
  onSave,
  onCancel,
}: {
  returnFocus: RefObject<HTMLButtonElement | null>;
  /** 저장하고 끝나면 부르는 쪽이 창을 닫는다 — 실패하면 던진다(까닭을 이 창에 적는다) */
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = !!name.trim() && !busy;
  async function save() {
    if (!ready) return;
    setBusy(true);
    setError("");
    try {
      await onSave(name.trim());
    } catch (e) {
      setError(practiceErrorText(e));
      setBusy(false);
    }
  }
  return (
    <PickerDialog
      title="틀로 저장"
      size="fit"
      phone="fit"
      cancelLabel="취소"
      doneLabel="저장"
      doneDisabled={!ready}
      doneForm={`${id}-form`}
      onClose={() => void save()}
      onCancel={onCancel}
      returnFocus={returnFocus}
      notice={error || undefined}
      noticeTone="warn"
    >
      <form
        id={`${id}-form`}
        className={`${s.root} ${s.dialogPad}`}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className={s.field}>
          <label className={s.lbl} htmlFor={`${id}-name`}>
            틀 이름
          </label>
          <input
            id={`${id}-name`}
            className={s.input}
            value={name}
            maxLength={PRACTICE_TEMPLATE_NAME_MAX}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <p className={s.hint} style={{ margin: "10px 0 0" }}>
          단계와 범위 · 난이도 · 하루 문항 수 · 요일을 담습니다. 대상과 기간,
          담은 문항은 담지 않습니다.
        </p>
      </form>
    </PickerDialog>
  );
}
