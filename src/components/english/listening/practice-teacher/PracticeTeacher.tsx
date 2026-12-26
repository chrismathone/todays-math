"use client";

/**
 * 듣기평가 연습 — 교사 화면(D-166 · Hi-fi H1 «지금 작업실 그대로» + A4 H4). 영어듣기 메뉴의 첫 화면.
 * 밑줄 탭 넷: 과제(출제한 과제 · 과제 출제) · 과제 틀 · 검사표 · 듣기 문항. 원천(`TeacherPracticeSource`)만 알고 서버 꼴은 `source.ts` 한 곳.
 * 선생님 한마디는 저장하지 않는다(feature.md §8) — 이 화면이 떠 있는 동안 학생마다 들고 있다가 A4 에 찍는다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onWindowReturn } from "../../onWindowReturn";
import type { TaskOpenRequest } from "../../views";
import type { PracticeTemplate } from "@/contracts/listeningPracticeHttp.contract";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import {
  CheckGrid,
  CheckSheetTab,
  homeworkTarget,
  sheetFormula,
} from "./CheckSheetTab";
import { ClassA4Dialog } from "./ClassA4Dialog";
import { HomeworkForm, type Prefill } from "./HomeworkForm";
import { ItemsTab } from "./ItemsTab";
import { homeworkHeadline, homeworkLine, homeworkLive, md } from "./model";
import { usePrinter } from "./print";
import { StudentReportDrawer } from "./StudentReportDrawer";
import { TemplatesTab } from "./TemplatesTab";
import { flowLine, type TemplateChoice } from "./templates";
import {
  PracticeRequestError,
  practiceErrorText,
  type ClassOption,
  type HomeworkDetail,
  type HomeworkSummary,
  type PreviewSetSummary,
  type TeacherPracticeSource,
} from "./source";
import s from "@/components/check-sheet/checkSheet.module.css";
import paper from "./reportPaper.module.css";

type Tab = "homework" | "templates" | "check" | "items";
const TABS: readonly (readonly [Tab, string])[] = [
  ["homework", "과제"],
  ["templates", "과제 틀"],
  ["check", "검사표"],
  ["items", "듣기 문항"],
];

export function PracticeTeacher({
  source,
  active = true,
  openRequest,
  onEditInMaker,
}: {
  source: TeacherPracticeSource;
  active?: boolean;
  /** 홈 «오늘 수업»에서 왔다 — 그 과제의 검사표 · «과제 출제» · 출제한 과제로 연다 */
  openRequest?: TaskOpenRequest;
  /** 내가 만든 듣기 자료를 문제 제작에서 연다 */
  onEditInMaker?: (setId: string) => void;
}) {
  const today = source.today();
  const [tab, setTab] = useState<Tab>("homework");
  const [view, setView] = useState<"list" | "form">("list");
  const [prefill, setPrefill] = useState<Prefill | null>(null);
  /** 과제 틀의 [출제]로 연 폼의 틀 */
  const [formTemplate, setFormTemplate] = useState<TemplateChoice | null>(null);
  /** 저장한 과제 틀 — null 이면 틀 표가 아직 없는 서버(틀 화면은 «준비 중», 과제 출제는 틀 없이) */
  const [templates, setTemplates] = useState<PracticeTemplate[] | null>(null);
  /** «듣기 문항» — 한 번 연 뒤에는 떠 있다(담은 문항 · 조건이 남는다) */
  const [itemsOpened, setItemsOpened] = useState(false);
  /** 담은 문항으로 과제를 낸 횟수 — 늘면 담은 것을 비운다 */
  const [pickedUsed, setPickedUsed] = useState(0);
  const [formKey, setFormKey] = useState(0);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkSummary[] | null>(null);
  const [details, setDetails] = useState<Map<string, HomeworkDetail>>(
    new Map(),
  );
  const [sets, setSets] = useState<PreviewSetSummary[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [checkId, setCheckId] = useState<string | null>(null);
  /** 이 화면에서 쓴 한마디(학생 · 기간 열쇠) — 서버 글보다 앞선다(저장이 안 됐어도 A4 에 나간다) */
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [drawer, setDrawer] = useState<{
    student: { id: string; name: string };
    homeworkId: string;
  } | null>(null);
  const [classA4, setClassA4] = useState<{
    homeworkId: string;
    students: { id: string; name: string }[];
  } | null>(null);
  const a4Ref = useRef<HTMLButtonElement>(null);
  const started = useRef(false);
  /** 다시 읽기 — 창에 돌아오거나 «듣기평가 연습» 탭을 다시 열면 숙제 목록 · 열린 검사표를 새로 읽는다 */
  const [refresh, setRefresh] = useState(0);
  const { print, portal } = usePrinter();

  const catalog: CatalogSetSummary[] = useMemo(
    () =>
      sets.map((x) => ({
        setId: x.setId,
        grade: x.grade,
        year: x.year,
        round: x.round,
        kind: x.kind,
        items: x.items,
      })),
    [sets],
  );

  const loadHomeworks = useCallback(async () => {
    const list = await source.homeworks();
    const full = await Promise.all(
      list.map((h) => source.homework(h.homeworkId)),
    );
    setDetails(new Map(full.map((d) => [d.homeworkId, d])));
    setHomeworks(list);
    return list;
  }, [source]);

  const loadTemplates = useCallback(async () => {
    try {
      setTemplates(await source.templates());
    } catch (e) {
      if (!(e instanceof PracticeRequestError && e.status === 503))
        setError(practiceErrorText(e));
      setTemplates(null);
    }
  }, [source]);

  // 처음 보일 때는 아래의 첫 읽기가 목록도 가져온다. started를 올리기 전에 재진입인지 본다.
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current && started.current)
      setRefresh((n) => n + 1);
    wasActive.current = active;
  }, [active]);

  useEffect(() => {
    if (!active || started.current) return;
    started.current = true;
    void (async () => {
      try {
        const [cls, list, previews] = await Promise.all([
          source.classes(),
          loadHomeworks(),
          source.previewSets().catch((e) => {
            setError(practiceErrorText(e));
            return [] as PreviewSetSummary[];
          }),
          loadTemplates(),
        ]);
        setClasses(cls);
        setSets(previews);
        // 처음 보이는 검사표 — 출제한 과제 가운데 가장 먼저 시작한 것(가장 오래 쌓인 반)
        const first = [...list]
          .filter((h) => homeworkLive(h, today))
          .sort((a, b) =>
            a.settings.startDate.localeCompare(b.settings.startDate),
          )[0];
        // 홈에서 고른 과제가 있으면 그것이 먼저다
        setCheckId((id) => id ?? (first ?? list[0])?.homeworkId ?? null);
      } catch (e) {
        setError(practiceErrorText(e));
        setHomeworks([]);
      }
    })();
  }, [active, source, loadHomeworks, loadTemplates, today]);

  // 탭을 다시 열었다(처음 연 뒤) · 창에 돌아왔다 — 학생이 그사이 푼 것 · 다른 화면에서 건 숙제
  useEffect(() => {
    if (!active) return;
    return onWindowReturn(() => setRefresh((n) => n + 1));
  }, [active]);
  useEffect(() => {
    if (!refresh) return;
    // 한 박자 뒤에 읽는다(효과 안에서 바로 상태를 바꾸지 않는다)
    void Promise.resolve()
      .then(loadHomeworks)
      .catch((e: unknown) => setError(practiceErrorText(e)));
  }, [refresh, loadHomeworks]);

  async function cancelHomework(homework: HomeworkSummary) {
    if (
      !window.confirm(
        "이 과제를 취소할까요? 학생 화면에서 과제가 사라지고 이미 푼 기록은 보존됩니다.",
      )
    )
      return;
    setStatus("");
    setError("");
    try {
      await source.cancelHomework(homework.homeworkId, homework.revision);
      await loadHomeworks();
      setStatus("과제를 취소했습니다.");
    } catch (e) {
      setError(practiceErrorText(e));
      // 남이 먼저 고쳤으면(409) 지금 판으로 다시 읽는다
      await loadHomeworks().catch(() => {});
    }
  }

  const live = (homeworks ?? []).filter((h) => homeworkLive(h, today));
  const liveDetails = live
    .map((h) => details.get(h.homeworkId))
    .filter((d): d is HomeworkDetail => !!d);
  const earliest =
    (homeworks ?? []).map((h) => h.settings.startDate).sort()[0] ?? null;
  const classOf = (homeworkId: string) =>
    homeworkTarget(details.get(homeworkId), classes).name;

  /** `fill` = 회차 통째 또는 담은 문항(`{ items, summary }`) · `template` = 과제 틀의 [출제] */
  function openForm(
    fill: Prefill | null,
    template: TemplateChoice | null = null,
  ) {
    setPrefill(fill);
    setFormTemplate(template);
    setFormKey((k) => k + 1);
    setStatus("");
    setView("form");
    setTab("homework");
  }

  const [seenRequest, setSeenRequest] = useState<number>();
  if (openRequest && openRequest.version !== seenRequest) {
    setSeenRequest(openRequest.version);
    const { open } = openRequest;
    if (open && "taskId" in open) {
      setCheckId(open.taskId);
      setTab("check");
    } else if (!open) {
      setTab("homework");
      setView("list");
    } else if (view === "form")
      // 쓰던 «과제 출제»를 다시 부르면 쓰던 그대로 둔다
      setTab("homework");
    else openForm(null);
  }

  return (
    <div className={s.root}>
      <nav className={s.utabs} role="tablist" aria-label="듣기평가 연습">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={s.ut}
            onClick={() => {
              setTab(key);
              setStatus("");
              if (key === "items") setItemsOpened(true);
              // 숙제 목록으로 돌아오면 새로 읽는다(검사표는 열 때마다 읽는다)
              if (key === "homework" && tab !== "homework")
                setRefresh((n) => n + 1);
              if (key === "templates") void loadTemplates();
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {error ? (
        <p role="alert" className={s.error}>
          {error}
        </p>
      ) : null}
      {status ? (
        <p role="status" className={s.status}>
          {status}
        </p>
      ) : null}
      {homeworks === null ? (
        <p className={s.loading}>과제를 읽는 중입니다.</p>
      ) : null}

      {homeworks && tab === "homework" && view === "list" ? (
        <HomeworkList
          homeworks={homeworks}
          live={live.length}
          details={details}
          classes={classes}
          catalog={catalog}
          today={today}
          onNew={() => openForm(null)}
          onCancel={(homework) => void cancelHomework(homework)}
          onCheck={(id) => {
            setCheckId(id);
            setTab("check");
          }}
        />
      ) : null}
      {homeworks && tab === "homework" && view === "form" ? (
        <HomeworkForm
          key={formKey}
          source={source}
          classes={classes}
          live={liveDetails}
          sets={sets}
          today={today}
          prefill={prefill}
          template={formTemplate}
          templates={templates}
          onTemplateSaved={(made) =>
            setTemplates((all) => (all ? [made, ...all] : all))
          }
          backLabel={
            formTemplate
              ? "과제 틀"
              : prefill
                ? "듣기 문항"
                : `출제한 과제 ${live.length}개`
          }
          onBack={() => {
            setView("list");
            if (formTemplate) setTab("templates");
            else if (prefill) setTab("items");
          }}
          known={homeworks.map((h) => h.homeworkId)}
          onCreated={async (result, already) => {
            await loadHomeworks();
            setView("list");
            if (prefill && "items" in prefill) setPickedUsed((n) => n + 1);
            setPrefill(null);
            setFormTemplate(null);
            setStatus(
              already
                ? `이미 출제됐습니다 — 앞서 보낸 요청이 들어가 있었습니다. 학생 ${result.students}명 · ${result.sequenceLength}문항 차례.`
                : `과제를 출제했습니다. 학생 ${result.students}명 · ${result.sequenceLength}문항 차례.`,
            );
          }}
        />
      ) : null}
      {homeworks && tab === "templates" ? (
        <TemplatesTab
          source={source}
          sets={sets}
          templates={templates}
          onReload={loadTemplates}
          onStatus={setStatus}
          onUse={(choice) => openForm(null, choice)}
        />
      ) : null}
      {homeworks && tab === "check" ? (
        <CheckSheetTab
          source={source}
          homeworks={homeworks}
          details={details}
          classes={classes}
          sets={sets}
          catalog={catalog}
          today={today}
          homeworkId={checkId}
          a4Ref={a4Ref}
          refresh={refresh}
          onSelectHomework={setCheckId}
          onOpenStudent={(student, homeworkId) =>
            setDrawer({ student, homeworkId })
          }
          onClassA4={(homeworkId, students) =>
            setClassA4({ homeworkId, students })
          }
          onPrintSheet={(sheet, title, headline, startDate) =>
            print(
              [
                <div
                  key="sheet"
                  // 표 모양은 `.root` 아래에만 걸린다 — 인쇄 뿌리(body)에서도 같은 뿌리로
                  className={`${s.root} ${s.landGrid} ${paper.landSheet}`}
                >
                  <h2>{title}</h2>
                  <p>
                    {headline} · {sheetFormula(sheet)}
                  </p>
                  <CheckGrid
                    sheet={sheet}
                    startDate={startDate}
                    withPass={sheet.dictationScope !== "none"}
                    lateRows={new Set()}
                  />
                </div>,
              ],
              true,
            )
          }
        />
      ) : null}
      {homeworks && itemsOpened ? (
        <div hidden={tab !== "items"}>
          <ItemsTab
            source={source}
            active={active && tab === "items"}
            refresh={refresh}
            sets={sets}
            homeworks={homeworks}
            details={details}
            classes={classes}
            today={today}
            clearedPicks={pickedUsed}
            onUseRound={openForm}
            onUsePicked={openForm}
            onEditMaterial={onEditInMaker}
          />
        </div>
      ) : null}

      {drawer ? (
        <StudentReportDrawer
          source={source}
          student={drawer.student}
          className={classOf(drawer.homeworkId)}
          sets={catalog}
          today={today}
          earliest={earliest}
          notes={notes}
          onNote={(key, note) => setNotes((all) => ({ ...all, [key]: note }))}
          onPrint={(node) => print([node])}
          onClose={() => setDrawer(null)}
        />
      ) : null}
      {classA4 ? (
        <ClassA4Dialog
          source={source}
          className={classOf(classA4.homeworkId)}
          students={classA4.students}
          notes={notes}
          sets={catalog}
          today={today}
          earliest={earliest}
          returnFocus={a4Ref}
          onPrint={(papers) => {
            print(papers);
            setClassA4(null);
          }}
          onClose={() => setClassA4(null)}
        />
      ) : null}
      {portal}
    </div>
  );
}

/** 출제한 과제 목록 — Hi-fi 에 그림이 없어 작업실 표 꼴로 지었다(teacher-ui.md §3) */
function HomeworkList({
  homeworks,
  live,
  details,
  classes,
  catalog,
  today,
  onNew,
  onCheck,
  onCancel,
}: {
  homeworks: readonly HomeworkSummary[];
  live: number;
  details: ReadonlyMap<string, HomeworkDetail>;
  classes: readonly ClassOption[];
  catalog: readonly CatalogSetSummary[];
  today: string;
  onNew: () => void;
  onCheck: (id: string) => void;
  /** 숙제 취소(되묻기는 부르는 쪽) — 아직 취소하지 않았고 끝나지 않은 숙제만 */
  onCancel: (homework: HomeworkSummary) => void;
}) {
  const ordered = [...homeworks].sort(
    (a, b) =>
      Number(homeworkLive(b, today)) - Number(homeworkLive(a, today)) ||
      a.settings.startDate.localeCompare(b.settings.startDate),
  );
  return (
    <>
      <div className={s.listHead}>
        <h2>출제한 과제 {live}개</h2>
        <button type="button" className={`${s.btn} ${s.pri}`} onClick={onNew}>
          과제 출제
        </button>
      </div>
      {ordered.length ? (
        <div className={s.card} style={{ overflow: "hidden" }}>
          <table className={`${s.tb} ${s.listTable}`}>
            <thead>
              <tr>
                <th>대상</th>
                <th>무엇을</th>
                <th>언제</th>
                <th>문제풀이 단계</th>
                <th>
                  <span className="sr-only">검사표</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((h) => {
                const t = homeworkTarget(details.get(h.homeworkId), classes);
                const state = h.cancelledAt
                  ? "취소함"
                  : h.settings.endDate < today
                    ? "끝남"
                    : h.settings.startDate > today
                      ? "시작 전"
                      : null;
                return (
                  <tr key={h.homeworkId}>
                    <td>
                      <b>{t.name}</b>
                      <span className={s.sub}>
                        {t.count}명{state ? ` · ${state}` : ""}
                      </span>
                    </td>
                    <td>{homeworkHeadline(h, catalog).split(" · ")[0]}</td>
                    <td>
                      {homeworkLine(h.settings)}
                      <span className={s.sub} style={{ display: "block" }}>
                        {md(h.settings.startDate)} ~ {md(h.settings.endDate)}
                      </span>
                    </td>
                    <td>
                      {h.steps
                        ? flowLine(h.mode, h.steps, h.settings.passMark, true)
                        : h.settings.dictationScope === "none"
                          ? "듣기 · 문제"
                          : "듣기 · 문제 → 받아쓰기"}
                    </td>
                    <td className={s.r}>
                      <span className={s.rowActions}>
                        <button
                          type="button"
                          className={`${s.btn} ${s.sm}`}
                          onClick={() => onCheck(h.homeworkId)}
                        >
                          검사표
                        </button>
                        {state === null || state === "시작 전" ? (
                          <button
                            type="button"
                            className={`${s.btn} ${s.sm}`}
                            onClick={() => onCancel(h)}
                          >
                            과제 취소
                          </button>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={s.note}>
          출제한 과제가 없습니다. «과제 출제»를 누르세요.
        </p>
      )}
    </>
  );
}
