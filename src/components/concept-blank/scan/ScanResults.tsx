"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { PaperText } from "@/components/concept-blank/paper/PaperParts";
import { SCAN_GRADE_MARKS } from "@/contracts/conceptBlankScan.contract";
import type {
  ScanOverrideInput,
  ScanSubmissionView,
} from "@/contracts/conceptBlankScanApi.contract";
import { ScanWrittenName } from "./ScanWrittenName";
import { ScanPhoto, ScanPhotoPreview } from "./ScanPhoto";
import { ScanMarkupNotes } from "./ScanMarkupNotes";
import { PencilGlyph } from "./ScanVerdictMarks";
import type {
  ScanMarkupAction,
  ScanMarkupTarget,
} from "@/contracts/conceptBlankScanMarkup.contract";
import type { ScanPhotoMark } from "./ScanPhotoInk";
import type { ScanSource } from "./api";
import {
  latestScanGrades,
  SCAN_LABEL_WORDS,
  scanNumbers,
  scanReviewWhy,
} from "./view";
import s from "./scan.module.css";

/** 판정의 낱말 — ○ · △ · × 는 글자가 아니라 색연필 자국(`PencilGlyph`)으로 곁에 그린다. */
const LABEL_WORDS = SCAN_LABEL_WORDS;
type Tab = "photo" | "notes";
const TABS: { id: Tab; label: string }[] = [
  { id: "photo", label: "사진" },
  { id: "notes", label: "첨삭" },
];

/**
 * 결과 — «사진 | 첨삭» 두 탭(원장님 2026-12-04 «사진과 첨삭을 별도 탭으로 분리» · «상단 결과도 마찬가지»,
 * Codex 협의 C 가 안). 교사는 첨삭에서, 학생은 사진에서 시작한다. 탭 위에는 이름 예외와 개수 한 줄뿐.
 */
export function ScanResults({
  view,
  busy,
  source,
  save,
  onPage,
}: {
  view: ScanSubmissionView;
  busy: boolean;
  source: Pick<ScanSource, "photoUrl"> &
    Partial<Pick<ScanSource, "markup" | "changeMarkup">>;
  save: (input: ScanOverrideInput) => Promise<void>;
  onPage: (page: number) => void;
}) {
  const teacher = view.role === "teacher";
  const [onlyReview, setOnlyReview] = useState(false);
  const [photoPage, setPhotoPage] = useState(1);
  const [tab, setTab] = useState<Tab>(teacher ? "notes" : "photo");
  /** 첨삭 카드의 «사진에서 보기»가 가리키는 문항 — 사진 탭에서 그 칸을 짚고, 돌아올 카드를 기억한다. */
  /** 교사만 — 같은 쪽을 «첨삭 표시» ↔ «제출 사진»(원장님 2026-12-04 «업로드된 사진 데이터 및 첨삭 사진 데이터도 한번에»). */
  const [showInk, setShowInk] = useState(true);
  const [look, setLook] = useState<{
    targetId: string;
    page: number;
    question: number;
    slotIds: string[];
  }>();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lookHead = useRef<HTMLParagraphElement>(null);
  const grades = latestScanGrades(view);
  const reviews = grades.filter((g) => g.label === "review").length;
  const shown =
    onlyReview && reviews ? grades.filter((g) => g.label === "review") : grades;
  const units = [...new Set(grades.map((g) => g.unit))];
  const numbers = scanNumbers(view);
  const photo = view.photos.find((p) => p.page === photoPage);
  const { id, revision, role } = view;
  const [markup, setMarkup] = useState<{
    id: string;
    role: typeof role;
    targets: ScanMarkupTarget[];
  }>();
  useEffect(() => {
    const controller = new AbortController();
    void source.markup?.(id, controller.signal).then(
      ({ targets }) => {
        if (!controller.signal.aborted) setMarkup({ id, role, targets });
      },
      () => {
        if (!controller.signal.aborted) setMarkup(undefined);
      },
    );
    return () => controller.abort();
  }, [id, role, revision, source]);
  const currentMarkup =
    markup?.id === id && markup.role === role ? markup.targets : undefined;
  const targets = new Map(
    currentMarkup
      ?.filter((target) => teacher || !("sequence" in target))
      .map((target) => [target.gradeId, target]),
  );
  const changeMarkup = async (input: ScanMarkupAction) => {
    if (!source.changeMarkup || !source.markup) return;
    try {
      await source.changeMarkup(id, input);
    } finally {
      const { targets } = await source.markup(id);
      setMarkup({ id, role, targets });
    }
  };
  const marksForPage = (page: number) => {
    const marks = new Map<string, ScanPhotoMark>();
    for (const grade of grades.filter((item) => item.page === page)) {
      for (const note of targets.get(grade.id)?.notes ?? []) {
        const draft = "published" in note && !note.published;
        const previous = marks.get(note.slotId);
        marks.set(note.slotId, {
          slotId: note.slotId,
          number: numbers.get(note.slotId)!,
          draft: draft && (previous?.draft ?? true),
          says: [...(previous?.says ?? []), note.say],
          places: [...(previous?.places ?? []), note.place ?? null],
        });
      }
    }
    return [...marks.values()];
  };
  const select = (next: Tab, focus = true) => {
    setTab(next);
    if (focus)
      requestAnimationFrame(() =>
        tabRefs.current[TABS.findIndex((t) => t.id === next)]?.focus(),
      );
  };
  const lookAt = (grade: (typeof grades)[number], question: number) => {
    setLook({
      targetId: grade.targetId,
      page: grade.page,
      question,
      slotIds: grade.slotIds,
    });
    setPhotoPage(grade.page);
    onPage(grade.page);
    setTab("photo");
  };
  useEffect(() => {
    if (!look || tab !== "photo") return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`scan-result-page-${look.page}`)
        ?.scrollIntoView?.({ block: "start" });
      lookHead.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [look, tab]);
  const backToCard = () => {
    const target = look?.targetId;
    setTab("notes");
    requestAnimationFrame(() => {
      const card = target
        ? document.getElementById(`scan-grade-${target}`)
        : null;
      card?.scrollIntoView?.({ block: "center" });
      card?.focus();
    });
  };
  // 결과의 중심은 펜으로 첨삭한 사진 — 폰에서는 화면 폭에 맞춘 한 쪽(원장님 2026-12-03).
  const inked =
    !!currentMarkup &&
    view.photos.some((image) => image.registration.status === "matched");
  const inkedFigure = (image: ScanSubmissionView["photos"][number]) => (
    <figure key={image.id} id={`scan-result-page-${image.page}`}>
      <ScanPhotoPreview
        photo={image}
        submissionId={id}
        source={source}
        ink={
          teacher && !showInk
            ? undefined
            : {
                grades: grades.filter((item) => item.page === image.page),
                marks: marksForPage(image.page),
                spots: view.questionSpots ?? [],
                highlight: look?.page === image.page ? look.slotIds : [],
              }
        }
      />
      {view.photos.length > 1 ? <figcaption>{image.page}쪽</figcaption> : null}
    </figure>
  );
  const inkedPhotos = inked ? (
    <div className={s.inkedPhotos} aria-label="첨삭한 답안 사진">
      {view.photos.map(inkedFigure)}
    </div>
  ) : null;
  // 학생은 첨삭한 사진만(원장님 2026-12-03 «첨삭된 화면만 보여 주면 된다») — 그 쪽에 «확인 필요»가 있으면
  // 사진 바로 아래 까닭을 글로(원장님 2026-12-07 «학생 화면에도 까닭 넣어줘» · 리드 · Codex 협의 B).
  if (inked && !teacher)
    return (
      <section aria-label="답안 결과">
        <ScanWrittenName view={view} compact />
        {view.photos.map((image) => (
          <Fragment key={image.id}>
            <div className={s.inkedPhotos} aria-label="첨삭한 답안 사진">
              {inkedFigure(image)}
            </div>
            <ScanInkedReviewWhy view={view} page={image.page} grades={grades} />
          </Fragment>
        ))}
      </section>
    );
  const panel = (which: Tab) => ({
    role: "tabpanel" as const,
    id: `scan-result-${which}`,
    "aria-labelledby": `scan-result-tab-${which}`,
    hidden: tab !== which,
  });
  return (
    <section aria-label="답안 결과">
      <ScanWrittenName view={view} compact />
      {units.map((unit) => (
        <p className={s.counts} key={unit}>
          {(["correct", "partial", "incorrect", "review"] as const)
            .map(
              (label) =>
                [
                  label,
                  grades.filter((g) => g.unit === unit && g.label === label)
                    .length,
                ] as const,
            )
            .filter(([, count]) => count > 0)
            .map(([label, count], index) => (
              <Fragment key={label}>
                {index ? " · " : null}
                <span className={s.count}>
                  <PencilGlyph
                    label={label}
                    seed={`count-${label}`}
                    className={s.countPencil}
                  />
                  {`${LABEL_WORDS[label]} ${count}${unit}`}
                </span>
              </Fragment>
            ))}
        </p>
      ))}
      {reviews ? (
        <p className={s.meta}>확인 필요는 오답으로 세지 않습니다.</p>
      ) : null}
      <div className={s.resultTabs} role="tablist" aria-label="결과 보기">
        {TABS.map((t, index) => (
          <button
            key={t.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`scan-result-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`scan-result-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => select(t.id, false)}
            onKeyDown={(event) => {
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? TABS.length - 1
                    : event.key === "ArrowRight" || event.key === "ArrowLeft"
                      ? (index + 1) % TABS.length
                      : null;
              if (next === null) return;
              event.preventDefault();
              select(TABS[next].id);
            }}
          >
            {t.label}
            {t.id === "notes" && reviews ? ` · 확인 필요 ${reviews}` : ""}
          </button>
        ))}
      </div>
      <div {...panel("photo")}>
        {look ? (
          <div className={s.lookBar}>
            <p tabIndex={-1} ref={lookHead}>
              {look.page}쪽 · 문항 {look.question}
            </p>
            <button type="button" onClick={backToCard}>
              문항 {look.question} 첨삭으로
            </button>
          </div>
        ) : null}
        {inkedPhotos ? (
          <div className={s.inkSwitch} role="group" aria-label="사진 보기">
            {(
              [
                [true, "첨삭 표시"],
                [false, "제출 사진"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={showInk === value}
                onClick={() => setShowInk(value)}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
        {inkedPhotos ??
          (photo ? (
            <>
              {view.snapshot.pages.length > 1 ? (
                <label>
                  쪽
                  <select
                    value={photoPage}
                    onChange={(e) => {
                      setPhotoPage(Number(e.target.value));
                      onPage(Number(e.target.value));
                    }}
                  >
                    {view.snapshot.pages.map((p) => (
                      <option key={p.number} value={p.number}>
                        {p.number}쪽
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <ScanPhoto
                photo={photo}
                submissionId={view.id}
                source={source}
                numbers={numbers}
              />
            </>
          ) : (
            <p className={s.notice}>이 쪽의 사진이 없습니다.</p>
          ))}
      </div>
      <div {...panel("notes")}>
        {reviews ? (
          <label className={s.inline}>
            <input
              type="checkbox"
              checked={onlyReview}
              onChange={(e) => setOnlyReview(e.target.checked)}
            />
            확인 필요 {reviews}개만 보기
          </label>
        ) : null}
        {shown.map((grade) => {
          const page = view.snapshot.pages.find(
            (p) => p.number === grade.page,
          )!;
          const question = page.questions.find(
            (q) => q.id === grade.questionId,
          )!;
          const history = view.grades.filter(
            (g) => g.targetId === grade.targetId,
          );
          const markupTarget = targets.get(grade.id);
          const automatic = history.find((g) => g.origin !== "teacher");
          const answer = (slotId: string) => {
            const correction = view.corrections
              .filter((c) => c.slotId === slotId)
              .at(-1);
            if (correction)
              return correction.resolution === "text"
                ? correction.text
                : correction.resolution === "blank"
                  ? "빈 답"
                  : "확인하기 어려움";
            const read = view.readings.find((r) => r.slotId === slotId);
            return (
              read?.text || (read?.status === "blank" ? "빈 답" : "못 읽음")
            );
          };
          return (
            <article
              className={s.resultRow}
              key={grade.targetId}
              id={`scan-grade-${grade.targetId}`}
              tabIndex={-1}
            >
              <header>
                <h3>
                  {grade.page}쪽 · 문항{" "}
                  {/* 종이에 채점하듯 번호 위에 빨간 색연필(확인 필요는 번호 곁에 회색 «?») */}
                  <span className={s.markedNumber} data-grade={grade.label}>
                    {question.number}
                    <PencilGlyph
                      label={grade.label}
                      seed={grade.targetId}
                      className={s.numberPencil}
                    />
                  </span>
                  {grade.slotIds.length > 1 ? (
                    <span className={s.meta}>
                      확인 번호{" "}
                      {grade.slotIds.map((id) => numbers.get(id)).join(" · ")}
                    </span>
                  ) : null}
                </h3>
                <strong className={s.mark} data-grade={grade.label}>
                  {LABEL_WORDS[grade.label]}
                </strong>
              </header>
              <PaperText text={question.prompt} />
              {teacher ? (
                <dl className={s.answerLine}>
                  {grade.slotIds.map((slotId) => (
                    <div key={slotId}>
                      <dt>
                        학생 답
                        {grade.slotIds.length > 1
                          ? ` ${numbers.get(slotId)}`
                          : ""}
                      </dt>
                      <dd>{answer(slotId)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {grade.label === "review" ? (
                // 확인 필요는 어느 칸이 왜 걸렸는지 칸마다(원장님 2026-12-07)
                <div
                  className={`${s.notice} ${s.reviewWhy}`}
                  data-review-why=""
                >
                  {scanReviewWhy(view, grade).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  <p className={s.meta}>
                    {teacher
                      ? "사진에서 보고 판정을 고르세요."
                      : "선생님이 사진을 보고 판정합니다."}
                  </p>
                </div>
              ) : (
                <p className={grade.label === "partial" ? s.notice : undefined}>
                  {grade.reason}
                </p>
              )}
              {markupTarget ? (
                <ScanMarkupNotes
                  target={markupTarget}
                  numbers={numbers}
                  save={changeMarkup}
                  busy={busy}
                />
              ) : null}
              {grade.directlyEntered ? (
                <p className={s.tag}>직접 입력한 답 포함</p>
              ) : null}
              {grade.origin === "teacher" ? (
                <p className={s.tag}>
                  교사 수정 · {new Date(grade.at).toLocaleString("ko-KR")}
                </p>
              ) : null}
              <div className={s.actions}>
                <button
                  type="button"
                  aria-label={`${grade.page}쪽 문항 ${question.number} 사진에서 보기`}
                  onClick={() => lookAt(grade, question.number)}
                >
                  사진에서 보기
                </button>
                {teacher ? (
                  <GradeEdit
                    key={`${grade.targetId}:${grade.sequence}`}
                    view={view}
                    grade={grade}
                    busy={busy}
                    save={save}
                  />
                ) : null}
              </div>
              {teacher ? (
                <details>
                  <summary>읽기와 판정 이력</summary>
                  <dl className={s.evidence}>
                    {grade.slotIds.map((slotId) => {
                      const read = view.readings.find(
                        (r) => r.slotId === slotId,
                      );
                      const correction = view.corrections
                        .filter((c) => c.slotId === slotId)
                        .at(-1);
                      return (
                        <div key={slotId}>
                          <dt>
                            확인 번호 {numbers.get(slotId)} · 처음 읽은 글
                          </dt>
                          <dd>
                            {read?.text ||
                              (read?.status === "blank" ? "빈 답" : "못 읽음")}
                          </dd>
                          <dt>직접 입력</dt>
                          <dd>
                            {correction
                              ? correction.resolution === "text"
                                ? correction.text
                                : correction.resolution === "blank"
                                  ? "종이에도 빈 답"
                                  : "확인하기 어려움"
                              : "없음"}
                          </dd>
                        </div>
                      );
                    })}
                    <div>
                      <dt>처음 자동 판정</dt>
                      <dd>
                        {automatic
                          ? `${SCAN_GRADE_MARKS[automatic.label]} · ${automatic.reason}`
                          : "교사 확인"}
                      </dd>
                    </div>
                  </dl>
                  {history.map((entry) => (
                    <p key={entry.id}>
                      {entry.origin === "teacher" ? "교사 수정" : "자동 판정"} ·{" "}
                      {SCAN_GRADE_MARKS[entry.label]} · {entry.reason}
                    </p>
                  ))}
                </details>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * 학생 첨삭 사진 바로 아래 그 쪽의 «확인 필요» 까닭(리드 · Codex 협의 B, 2026-12-07).
 * 머리는 지면에 인쇄된 문항 번호 — 같은 문항의 여러 판정은 한 머리 아래에 모은다.
 * 확인 번호는 «읽은 답 확인» 화면의 순번이라 사진만 보는 학생에게는 짚을 곳이 없어 칸 이름부터 쓴다.
 * 끝줄은 쪽마다 한 번(교사 카드의 학생 문구와 같다). 누르는 것은 없다(D-30).
 */
function ScanInkedReviewWhy({
  view,
  page,
  grades,
}: {
  view: ScanSubmissionView;
  page: number;
  grades: ScanSubmissionView["grades"];
}) {
  const questions =
    view.snapshot.pages.find((p) => p.number === page)?.questions ?? [];
  const lines = new Map<string, string[]>();
  for (const grade of grades) {
    if (grade.page !== page || grade.label !== "review") continue;
    const into = lines.get(grade.questionId) ?? [];
    for (const line of scanReviewWhy(view, grade, { numbered: false }))
      if (!into.includes(line)) into.push(line);
    lines.set(grade.questionId, into);
  }
  const shown = questions.filter((question) => lines.has(question.id));
  if (!shown.length) return null;
  return (
    <div
      className={`${s.notice} ${s.reviewWhy} ${s.inkedWhy}`}
      data-review-why=""
    >
      {shown.map((question) => (
        <Fragment key={question.id}>
          <p className={s.inkedWhyHead}>
            문항 <span className={s.inkedWhyNumber}>{question.number}</span> ·
            확인 필요
          </p>
          {lines.get(question.id)!.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Fragment>
      ))}
      <p className={s.meta}>선생님이 사진을 보고 판정합니다.</p>
    </div>
  );
}

function GradeEdit({
  view,
  grade,
  busy,
  save,
}: {
  view: ScanSubmissionView;
  grade: ScanSubmissionView["grades"][number];
  busy: boolean;
  save: (input: ScanOverrideInput) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(grade.label);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  if (!editing)
    return (
      <button type="button" disabled={busy} onClick={() => setEditing(true)}>
        판정 고치기
      </button>
    );
  return (
    <form
      className={s.teacherEdit}
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        try {
          await save({
            revision: view.revision,
            targetId: grade.targetId,
            label,
            reason,
          });
          setEditing(false);
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : "판정을 저장하지 못했습니다.",
          );
        }
      }}
    >
      <fieldset disabled={busy}>
        <label>
          수정 판정
          <select
            value={label}
            onChange={(e) => setLabel(e.target.value as typeof label)}
          >
            {Object.entries(SCAN_GRADE_MARKS).map(([value, mark]) => (
              <option key={value} value={value}>
                {mark}
              </option>
            ))}
          </select>
        </label>
        <label>
          수정 이유
          <input
            required
            maxLength={240}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <div className={s.actions}>
          <button type="button" onClick={() => setEditing(false)}>
            취소
          </button>
          <button type="submit" disabled={!reason.trim()} className={s.primary}>
            판정 저장
          </button>
        </div>
      </fieldset>
      {error ? <p role="alert">{error}</p> : null}
    </form>
  );
}
