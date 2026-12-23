"use client";
import { useRef, useState, type ReactNode, type MouseEvent } from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import {
  CONCEPT_BLANK_FORM_LABELS,
  CONCEPT_BLANK_FORMS,
  CONCEPT_BLANK_TITLE_MAX,
  CONCEPT_BLANK_LEVELS,
  type ConceptBlankSelection,
  type ConceptBlankBank,
} from "@/contracts/conceptBlank.contract";
import {
  printRecordsHref,
  type PrintPart,
} from "@/lib/concept-blank/printNavigation";
import { getBlankSection } from "@/lib/concept-blank/sections";
import { PaperText, printNumber } from "../paper/PaperParts";
import {
  PrintHeadPreview,
  StudentStrip,
  usePrintPreview,
} from "./PrintPreview";
import {
  PrintClassPicker,
  printPersonName,
  PrintStudentPicker,
  PrintPreviewPicker,
} from "./PrintPickers";
import { useAssignedPrint, type AssignedPrintState } from "./useAssignedPrint";
import s from "./assignedPrint.module.css";

type Props = {
  active: boolean;
  selection: ConceptBlankSelection | null;
  sections: string[];
  bank: ConceptBlankBank;
  manual: boolean;
  code?: string;
  part: PrintPart;
  setPart: (part: PrintPart) => void;
  title: string;
  date: string;
  autoTitle: string | null;
  update: (values: { title?: string; date?: string }) => void;
  units: ReactNode;
  forms: ReactNode;
  itemCount: number;
};
type Dialog =
  "classes" | "students" | "units" | "forms" | "preview" | "pages" | "print";
function Switch({
  name,
  labels,
  value,
  choose,
  disabled = false,
}: {
  name: string;
  labels: [string, string];
  value: boolean;
  choose: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className={s.segment} role="group" aria-label={name}>
      {labels.map((label, i) => (
        <button
          type="button"
          key={label}
          aria-pressed={value === !!i}
          disabled={disabled}
          onClick={() => choose(!!i)}
        >
          {value === !!i ? <Icon name="check" size={16} /> : null}
          {label}
        </button>
      ))}
    </div>
  );
}
function PrintSettings({
  model: m,
  manual,
  part,
}: {
  model: AssignedPrintState;
  manual: boolean;
  part: PrintPart;
}) {
  return (
    <section className={s.card} aria-label="인쇄 설정">
      <h2>인쇄 설정</h2>
      <div className={s.setting}>
        <span>문제</span>
        <Switch
          name="학생별 문제"
          labels={["같게", "다르게"]}
          value={m.variants}
          disabled={manual}
          choose={(variants) => m.options({ variants })}
        />
      </div>
      <div className={s.setting}>
        <span>여분</span>
        <div className={s.stepper}>
          <button
            type="button"
            className={s.button}
            aria-label="여분 한 부 줄이기"
            disabled={part === "key" || !m.spareCount}
            onClick={() => m.options({ spareCount: m.spareCount - 1 })}
          >
            −
          </button>
          <strong aria-live="polite">{m.spareCount}부</strong>
          <button
            type="button"
            className={s.button}
            aria-label="여분 한 부 늘리기"
            disabled={part === "key" || m.spareCount >= 99}
            onClick={() => m.options({ spareCount: m.spareCount + 1 })}
          >
            +
          </button>
        </div>
      </div>
      <div className={s.setting}>
        <span>이름</span>
        <Switch
          name="이름 인쇄"
          labels={["인쇄", "빈칸"]}
          value={!m.printName}
          disabled={part === "key"}
          choose={(blank) => m.options({ printName: !blank })}
        />
      </div>
      <div className={s.policy}>
        {manual ? (
          <p>직접 고른 문항과 2회부터는 같은 문제로 인쇄합니다.</p>
        ) : null}
        {part === "key" ? (
          <p>채점표만 인쇄하면 학생에게 배정하지 않습니다.</p>
        ) : (
          <>
            {m.variants && m.spareCount > 0 ? (
              <p>여분은 첫 문제 묶음으로 인쇄합니다.</p>
            ) : null}
            {m.variants && part === "both" ? (
              <p>채점표는 문제 묶음마다 한 부씩입니다.</p>
            ) : null}
            {!m.printName ? <p>이름을 비워도 배정 QR은 유지됩니다.</p> : null}
            <p>
              {m.spareCount
                ? "여분은 첫 쪽에서 이름을 읽습니다."
                : "여분 없이 인쇄합니다."}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
function UnitTitle({ sections }: { sections: string[] }) {
  const first = sections.length ? getBlankSection(sections[0]) : undefined;
  if (!first) return <>고른 단원 없음</>;
  const chapters = new Set(
    sections.map((key) => getBlankSection(key)?.chapter),
  );
  return (
    <>
      <strong>
        <PaperText text={first.chapter.replace(/^\S+\s+/, "")} />
        {chapters.size > 1 ? ` 외 ${chapters.size - 1}개` : ""}
      </strong>
      <small>
        {first.grade} · 소단원 {sections.length}개
      </small>
    </>
  );
}
function FormTitle({
  selection,
  itemCount,
}: {
  selection: Props["selection"];
  itemCount: number;
}) {
  if (!selection) return <>형식과 문항 수 선택</>;
  const [first, ...other] = selection.forms;
  const label = String.fromCharCode(
    65 + CONCEPT_BLANK_FORMS.indexOf(first.form),
  );
  return (
    <>
      <strong>
        {label} {CONCEPT_BLANK_FORM_LABELS[first.form]}
        {other.length ? " 외 " + other.length + "개" : ""} {itemCount}문항
      </strong>
      <small>
        {CONCEPT_BLANK_LEVELS.map(
          (k) =>
            k +
            " " +
            selection.forms.reduce((n, f) => n + f.counts[k] + f.extras[k], 0),
        ).join(" · ")}
      </small>
    </>
  );
}
function PrintChecklist({ state: m }: { state: AssignedPrintState }) {
  return (
    <table aria-label="부별 대조표" className={s.checklist}>
      <thead>
        <tr>
          <th scope="col">순서</th>
          <th scope="col">학생</th>
          <th scope="col">반</th>
          <th scope="col">문제</th>
          <th scope="col">이름 칸</th>
          <th scope="col">연결 방식</th>
        </tr>
      </thead>
      <tbody>
        {m.people.map((person) => (
          <tr key={person.id}>
            <td>{person.spare ? "—" : printNumber(person.ordinal)}</td>
            <th scope="row">
              {person.name}
              {person.rosterOrdinal ? (
                <small>명단 {printNumber(person.rosterOrdinal)}</small>
              ) : null}
            </th>
            <td>{m.roster?.group.name}</td>
            <td>
              {m.variants ? "문제 " + printNumber(person.version) : "공통"}
            </td>
            <td>{person.spare || !m.printName ? "빈칸" : "인쇄"}</td>
            <td>{person.spare ? "이름 읽기" : "배정 QR"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export default function AssignedPrint(props: Props) {
  const { bank, selection, part, manual } = props;
  const m = useAssignedPrint(bank, selection, manual, part, props.active);
  const opener = useRef<HTMLButtonElement>(null);
  const [dialog, setDialog] = useState<Dialog>();
  const open = (event: MouseEvent<HTMLButtonElement>, kind: Dialog) => {
    opener.current = event.currentTarget;
    m.resetError();
    setDialog(kind);
  };
  const close = () => {
    if (!m.pending) setDialog(undefined);
  };
  const picker = { returnFocus: opener, onClose: close };
  const { roster, activePerson: person } = m;
  const pages = usePrintPreview(
    m.plan?.versions[(person?.version ?? 1) - 1],
    m.identity,
    person?.name ?? "",
    part,
    m.variants ? undefined : props.code,
  );
  const names = m.people.slice(0, Math.min(m.chosen.length, 4));
  if (
    person &&
    !person.spare &&
    names.length === 4 &&
    !names.some((p) => p.id === person.id)
  )
    names[3] = person;
  const keyOnly = part === "key" && !m.variants;
  const partOptions = [
    ["student", "학생지"],
    ["key", "채점표"],
    ["both", "전체"],
  ] as const;
  const listKey = person?.id + "-" + part + "-" + pages.length;
  return (
    <div className={s.grid}>
      <div className={s.settings}>
        <section className={`${s.card} ${s.audience}`} aria-label="배정 대상">
          <h2>배정 대상</h2>
          <div className={s.field}>
            <span>반</span>
            <div>
              {roster ? (
                <>
                  <strong>
                    {roster.group.name} <span>· {roster.group.grade}</span>
                  </strong>
                  <small>배정 가능 {roster.students.length}명</small>
                </>
              ) : m.group ? (
                "명단 확인"
              ) : (
                "반을 고르세요"
              )}
            </div>
            <button
              type="button"
              className={s.button}
              aria-haspopup="dialog"
              onClick={(event) => open(event, "classes")}
            >
              반 고르기
              <Icon name="down" size={15} />
            </button>
          </div>
          <div className={s.field}>
            <span>학생</span>
            <div>
              {roster ? (
                <strong>
                  {m.chosen.length ? (m.all ? "전원 " : "일부 ") : ""}
                  {m.chosen.length}명 <span>/ {roster.students.length}명</span>
                </strong>
              ) : (
                "선택 전"
              )}
            </div>
            <div className={s.row}>
              <button
                type="button"
                className={s.button}
                aria-pressed={m.all}
                disabled={!roster?.students.length}
                onClick={() => m.select()}
              >
                전원
              </button>
              <button
                type="button"
                className={s.button}
                aria-pressed={!!m.chosen.length && !m.all}
                disabled={!roster?.students.length}
                aria-haspopup="dialog"
                onClick={(event) => open(event, "students")}
              >
                학생 고르기
              </button>
            </div>
            {names.length ? (
              <div className={s.nameList}>
                {names.map((p) =>
                  keyOnly ? (
                    <span key={p.id}>{printPersonName(p)}</span>
                  ) : (
                    <button
                      type="button"
                      key={p.id}
                      aria-label={printPersonName(p) + " 학생지 보기"}
                      aria-pressed={person?.id === p.id}
                      onClick={() => m.focus(p.id)}
                    >
                      {printPersonName(p)}
                    </button>
                  ),
                )}
                {m.chosen.length > names.length ? (
                  <span>외 {m.chosen.length - names.length}명</span>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
        <section className={s.card} aria-label="문항 구성">
          <h2>문항 구성</h2>
          <div className={s.field}>
            <span>단원</span>
            <div>
              <UnitTitle sections={props.sections} />
            </div>
            <button
              type="button"
              className={s.button}
              aria-haspopup="dialog"
              onClick={(event) => open(event, "units")}
            >
              단원 고르기
            </button>
          </div>
          <div className={s.field}>
            <span>형식</span>
            <div>
              <FormTitle selection={selection} itemCount={props.itemCount} />
            </div>
            <button
              type="button"
              className={s.button}
              aria-haspopup="dialog"
              onClick={(event) => open(event, "forms")}
            >
              문항 설정
            </button>
          </div>
          <label className={s.meta}>
            <span>제목</span>
            <input
              maxLength={CONCEPT_BLANK_TITLE_MAX}
              value={props.title}
              placeholder={props.autoTitle ?? "비우면 단원 이름을 씁니다"}
              onChange={(e) => props.update({ title: e.target.value })}
            />
          </label>
          <label className={s.meta}>
            <span>날짜</span>
            <input
              type="date"
              value={props.date}
              onChange={(e) => props.update({ date: e.target.value })}
            />
          </label>
        </section>
        <PrintSettings model={m} manual={manual} part={part} />
      </div>
      <section className={`${s.card} ${s.preview}`} aria-label="미리보기">
        <div className={s.spread}>
          <h2>미리보기</h2>
          <div className={s.segment} role="group" aria-label="인쇄할 지면">
            {partOptions.map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={part === value}
                onClick={() => props.setPart(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {person && m.chosen.length ? (
          <div className={s.person} data-spare={person.spare || undefined}>
            {keyOnly ? (
              <strong>공통 채점표</strong>
            ) : (
              <>
                <span className={s.number}>
                  {person.spare ? "여분" : printNumber(person.ordinal)}
                </span>
                <strong>
                  {person.spare && m.spareCount === 1
                    ? "학생 미지정"
                    : printPersonName(person)}
                </strong>
                <span>· {roster?.group.name}</span>
                {m.variants ? (
                  <span>문제 {printNumber(person.version)}</span>
                ) : null}
                <button
                  type="button"
                  className={s.button}
                  disabled={m.people.length < 2}
                  aria-haspopup="dialog"
                  onClick={(event) => open(event, "preview")}
                >
                  학생 바꾸기
                  <Icon name="down" size={15} />
                </button>
              </>
            )}
            <button
              type="button"
              className={s.enlarge}
              disabled={!pages.length}
              aria-haspopup="dialog"
              onClick={(event) => open(event, "pages")}
            >
              <Icon name="search" size={16} />
              지면 보기
            </button>
          </div>
        ) : null}
        {pages.length ? <PrintHeadPreview page={pages[0].node} /> : null}
        <div className={s.spread}>
          <div className={s.total} aria-live="polite">
            <span>{m.counts}</span>
            <strong>
              총 <b>{m.total}쪽</b>
            </strong>
          </div>
          <button
            className={s.primary}
            type="button"
            aria-haspopup="dialog"
            disabled={!m.total || m.pending}
            onClick={(event) => open(event, "print")}
          >
            <Icon name="print" size={18} />
            인쇄하기
          </button>
        </div>
        {m.receipt ? (
          <div className={s.receipt}>
            <span>{m.receipt.id ? "발행 완료" : "채점표 준비 완료"}</span>
            <a href={m.receipt.href} target="_blank" rel="noopener noreferrer">
              인쇄 창 열기
            </a>
            {m.receipt.id ? (
              <a
                href={printRecordsHref(m.receipt.id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                학생별 기록
              </a>
            ) : null}
          </div>
        ) : null}
        {m.reason ? (
          <div className={s.empty} role="status">
            {m.reason}
          </div>
        ) : null}
        {pages.length ? <StudentStrip key={listKey} pages={pages} /> : null}
      </section>

      {dialog === "classes" ? (
        <PrintClassPicker
          {...picker}
          selected={m.group?.classId}
          choose={(id) => {
            m.chooseClass(id);
            close();
          }}
        />
      ) : null}
      {dialog === "students" && roster ? (
        <PrintStudentPicker
          {...picker}
          roster={roster}
          selected={m.chosen.map((p) => p.id)}
          apply={(ids) => {
            m.select(ids);
            close();
          }}
        />
      ) : null}
      {dialog === "preview" && person ? (
        <PrintPreviewPicker
          {...picker}
          variants={m.variants}
          people={m.people.filter((p) => part !== "key" || !p.spare)}
          selected={person.id}
          choose={(id) => {
            m.focus(id);
            close();
          }}
        />
      ) : null}
      {dialog === "units" ? (
        <PickerDialog {...picker} title="단원 선택" doneLabel="선택 완료">
          {props.units}
        </PickerDialog>
      ) : null}
      {dialog === "forms" ? (
        <PickerDialog
          {...picker}
          title="문항 설정"
          size="fit"
          width="wide"
          doneLabel="설정 완료"
        >
          {props.forms}
        </PickerDialog>
      ) : null}
      {dialog === "pages" ? (
        <PickerDialog {...picker} title="학생별 지면" width="wide">
          <StudentStrip pages={pages} large />
        </PickerDialog>
      ) : null}
      {dialog === "print" ? (
        <PickerDialog
          returnFocus={opener}
          title="인쇄 확인"
          size="fit"
          phone="fit"
          cancelLabel={m.pending ? undefined : "취소"}
          onCancel={close}
          doneLabel={m.pending ? "준비 중…" : "인쇄 시작"}
          doneDisabled={m.pending || !m.total}
          onClose={() => {
            void m.confirm().then((done) => {
              if (done) setDialog(undefined);
            });
          }}
        >
          <div className={s.picker}>
            <div className={s.checkTitle}>
              <h3>
                {selection?.title || props.autoTitle || "개념 백지"} ·{" "}
                {roster?.group.name}
              </h3>
              <span>{m.counts}</span>
              <strong>
                총 <b>{m.total}</b>쪽
              </strong>
            </div>
            {part !== "key" ? (
              <>
                <PrintChecklist state={m} />
                {m.spareCount ? (
                  <p className={s.policy}>
                    여분은 첫 쪽에서 이름을 읽습니다.
                    {m.variants ? " 여분은 첫 문제 묶음입니다." : ""}
                  </p>
                ) : null}
                {part === "both" && m.plan ? (
                  <p>
                    교사용 채점표 {m.plan.versions.length}부 · {m.plan.keyPages}
                    쪽
                  </p>
                ) : null}
                <p>
                  <b>프린터 부수는 1부</b>로 두세요. 학생과 여분마다 다른 QR이
                  있습니다.
                </p>
                {m.receipt?.id ? (
                  <p>
                    다시 시작하면 새로 배정합니다. 같은 QR은 학생별 기록에서
                    다시 인쇄하세요.
                  </p>
                ) : null}
              </>
            ) : (
              <p>채점표만 인쇄합니다. 학생 배정은 만들지 않습니다.</p>
            )}
            {m.error ? <p role="alert">{m.error}</p> : null}
          </div>
        </PickerDialog>
      ) : null}
    </div>
  );
}
