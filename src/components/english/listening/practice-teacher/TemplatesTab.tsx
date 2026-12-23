"use client";

/**
 * 과제 틀(원장님 2026-12-22 «이 각종 단계를 출제할 과제마다 커스텀해서 미리 만들어놓고 반에 출제할 수 있게»).
 * 틀 = 대상과 기간을 뺀 과제 전부 + 문제풀이 단계 + 이름. 기본 틀은 코드에 들어 있어 고치지 못하고 복사해서 쓴다.
 * 고쳐도 이미 낸 과제는 바뀌지 않는다(낼 때 단계를 얼린다).
 */
import { useId, useRef, useState } from "react";
import {
  PRACTICE_TEMPLATE_NAME_MAX,
  type PracticeTemplate,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  PRACTICE_DEFAULT_STEPS,
  practiceStepIssues,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";
import {
  DayPicks,
  EMPTY_RANGE,
  RangeFields,
  rangeOf,
  rangeSettings,
  type RangeValue,
} from "./RangeFields";
import { StepsEditor } from "./StepsEditor";
import { Field, Icon, Stepper, useRequestIdFor } from "./parts";
import {
  BUILTIN_CHOICES,
  flowLine,
  previewSetFor,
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

interface Draft {
  /** 고치는 틀 — 새로 만드는 것이면 null */
  saved: PracticeTemplate | null;
  name: string;
  mode: PracticeHomeworkMode;
  steps: PracticeFlowSteps;
  range: RangeValue;
  itemsPerDay: number;
  weekdays: number[];
  passMark: number;
}
function draftOf(
  choice: TemplateChoice | null,
  saved: PracticeTemplate | null,
): Draft {
  const settings = choice?.settings ?? null;
  return {
    saved,
    name: !choice
      ? ""
      : saved
        ? choice.name
        : `${choice.name} 사본`.slice(0, PRACTICE_TEMPLATE_NAME_MAX),
    mode: choice?.mode ?? "steps",
    steps: choice?.steps ?? PRACTICE_DEFAULT_STEPS,
    range: settings ? rangeOf(settings) : { ...EMPTY_RANGE, scope: "none" },
    itemsPerDay: settings?.itemsPerDay ?? 5,
    weekdays: settings?.weekdays ?? [],
    passMark: settings?.passMark ?? 70,
  };
}

export function TemplatesTab({
  source,
  sets,
  templates,
  onReload,
  onStatus,
  onUse,
}: {
  source: TeacherPracticeSource;
  sets: readonly PreviewSetSummary[];
  /** null = 표가 아직 없는 서버(준비 중) */
  templates: readonly PracticeTemplate[] | null;
  /** 저장 · 삭제 뒤 목록을 다시 읽는다 */
  onReload: () => Promise<void>;
  onStatus: (text: string) => void;
  /** [출제] — 이 틀로 폼을 채워 연다 */
  onUse: (choice: TemplateChoice) => void;
}) {
  const [editing, setEditing] = useState<{ key: number; draft: Draft } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const opened = useRef(0);
  const open = (draft: Draft) => {
    onStatus("");
    setError("");
    setEditing({ key: ++opened.current, draft });
  };

  if (!templates)
    return (
      <p className={s.note}>
        과제 틀은 준비 중입니다. 과제 출제는 지금처럼 쓸 수 있습니다.
      </p>
    );
  if (editing)
    return (
      <TemplateEditor
        key={editing.key}
        source={source}
        sets={sets}
        initial={editing.draft}
        onBack={() => setEditing(null)}
        onSaved={async () => {
          await onReload();
          setEditing(null);
          onStatus("틀을 저장했습니다. 이미 낸 과제는 바뀌지 않습니다.");
        }}
      />
    );

  async function remove(template: PracticeTemplate) {
    if (
      busy ||
      !window.confirm(
        `«${template.name}» 틀을 지울까요? 이미 낸 과제는 바뀌지 않습니다.`,
      )
    )
      return;
    setBusy(true);
    setError("");
    onStatus("");
    try {
      await source.deleteTemplate(template.templateId, template.revision);
      onStatus("틀을 지웠습니다.");
    } catch (e) {
      setError(practiceErrorText(e));
    } finally {
      // 남이 먼저 고쳤거나 지웠어도 지금 목록으로
      await onReload();
      setBusy(false);
    }
  }

  const row = (choice: TemplateChoice, saved: PracticeTemplate | null) => (
    <tr key={choice.id}>
      <td>
        <b>{choice.name}</b>
        <span className={s.sub}>
          {choice.settings ? templateConditions(choice.settings) : choice.about}
        </span>
      </td>
      <td>{flowLine(choice.mode, choice.steps, choice.settings?.passMark)}</td>
      <td className={s.r}>
        <span className={s.rowActions}>
          <button
            type="button"
            className={`${s.btn} ${s.sm}`}
            onClick={() => onUse(choice)}
          >
            출제
          </button>
          {saved ? (
            <button
              type="button"
              className={`${s.btn} ${s.sm}`}
              onClick={() => open(draftOf(choice, saved))}
            >
              고치기
            </button>
          ) : null}
          <button
            type="button"
            className={`${s.btn} ${s.sm}`}
            onClick={() => open(draftOf(choice, null))}
          >
            복사
          </button>
          {saved ? (
            <button
              type="button"
              className={`${s.btn} ${s.sm}`}
              disabled={busy}
              onClick={() => void remove(saved)}
            >
              삭제
            </button>
          ) : null}
        </span>
      </td>
    </tr>
  );
  const table = (label: string, rows: React.ReactNode) => (
    <div className={s.card} style={{ overflow: "hidden" }}>
      <table
        className={`${s.tb} ${s.listTable} ${s.templateTable}`}
        aria-label={label}
      >
        <colgroup>
          <col style={{ width: "34%" }} />
          <col />
          <col style={{ width: 290 }} />
        </colgroup>
        <thead>
          <tr>
            <th>이름</th>
            <th>단계</th>
            <th>
              <span className="sr-only">할 일</span>
            </th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );

  return (
    <>
      <div className={s.listHead}>
        <h2>저장한 틀 {templates.length}개</h2>
        <button
          type="button"
          className={`${s.btn} ${s.pri}`}
          onClick={() => open(draftOf(null, null))}
        >
          새 틀 만들기
        </button>
      </div>
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      {templates.length ? (
        table(
          "저장한 틀",
          templates.map((t) => row(savedChoice(t), t)),
        )
      ) : (
        <p className={s.note}>
          저장한 틀이 없습니다. 아래 기본 틀을 복사하거나 «새 틀 만들기»를
          누르세요.
        </p>
      )}
      <div className={`${s.listHead} ${s.plainHead}`}>
        <h2>기본 틀</h2>
      </div>
      {table(
        "기본 틀",
        BUILTIN_CHOICES.map((choice) => row(choice, null)),
      )}
    </>
  );
}

function TemplateEditor({
  source,
  sets,
  initial,
  onBack,
  onSaved,
}: {
  source: TeacherPracticeSource;
  sets: readonly PreviewSetSummary[];
  initial: Draft;
  onBack: () => void;
  onSaved: () => Promise<void>;
}) {
  const id = useId();
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestIdFor = useRequestIdFor();
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const name = draft.name.trim();
  const ready =
    !!name && !busy && practiceStepIssues(draft.steps.blocks).length === 0;

  async function save() {
    if (!ready) return;
    setBusy(true);
    setError("");
    const body = {
      name,
      steps: draft.steps,
      // 이 칸을 모르는 서버(배포가 엇갈린 사이)는 모르는 열쇠를 거절한다 — «실전처럼»이거나 거기서 돌아올 때만 싣는다
      ...(draft.mode === "exam" || draft.saved?.mode === "exam"
        ? { mode: draft.mode }
        : {}),
      settings: {
        ...rangeSettings(draft.range),
        itemsPerDay: draft.itemsPerDay,
        weekdays: [...draft.weekdays].sort((a, b) => a - b),
        passMark: draft.passMark,
      },
    };
    try {
      if (draft.saved)
        await source.updateTemplate(draft.saved.templateId, {
          revision: draft.saved.revision,
          ...body,
        });
      else
        await source.createTemplate({ requestId: requestIdFor(body), ...body });
      await onSaved();
    } catch (e) {
      setError(practiceErrorText(e));
      setBusy(false);
    }
  }

  return (
    <>
      <div className={s.editHead}>
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onBack}>
          <Icon name="chevron" size={14} flip />
          과제 틀
        </button>
        <label className={s.nameBox}>
          <span className={s.lbl}>틀 이름</span>
          <input
            id={`${id}-name`}
            className={s.input}
            value={draft.name}
            maxLength={PRACTICE_TEMPLATE_NAME_MAX}
            placeholder="예: 중2 평일 과제"
            onChange={(e) => set({ name: e.target.value })}
          />
        </label>
        <span className={`${s.row} ${s.end}`}>
          <button type="button" className={s.btn} onClick={onBack}>
            취소
          </button>
          <button
            type="button"
            className={`${s.btn} ${s.pri}`}
            disabled={!ready}
            onClick={() => void save()}
          >
            저장하기
          </button>
        </span>
      </div>
      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      <StepsEditor
        mode={draft.mode}
        steps={draft.steps}
        passMark={draft.passMark}
        onMode={(mode) => set({ mode })}
        onChange={(steps) => set({ steps })}
        onPassMark={(passMark) => set({ passMark })}
        source={source}
        sets={sets}
        previewSetId={previewSetFor(draft.range, sets)}
      >
        <div className={s.sep} />
        <p className={s.secH}>
          과제 조건 <small>대상과 기간은 출제할 때 고릅니다</small>
        </p>
        <RangeFields
          value={draft.range}
          onChange={(range) => set({ range })}
          allowNone
        >
          <div className={s.daysField}>
            <Field label="과제 요일 · 비워 둘 수 있음">
              <DayPicks
                value={draft.weekdays}
                onChange={(weekdays) => set({ weekdays })}
              />
            </Field>
          </div>
          <Field label="하루 문항 수">
            <span className={s.row}>
              <Stepper
                label="하루 문항 수"
                value={draft.itemsPerDay}
                unit="문항"
                min={1}
                max={20}
                onChange={(itemsPerDay) => set({ itemsPerDay })}
              />
            </span>
          </Field>
        </RangeFields>
      </StepsEditor>
    </>
  );
}
