"use client";

/**
 * 과제에 담을 은행 문항 고르기 — 공용 고르기 창의 세 칸: 거르기 | 지문 목록 | 고른 지문과 그 문항.
 *
 * 줄은 문항이 아니라 지문이다. 발문은 어느 문항이나 같아서(«다음 글의 요지로 가장 적절한 것은?») 글을 보고 고른다. 줄의 [담기]는
 * 지금 조건에 맞는 문항을, 오른쪽의 네모는 그 문항 하나를 담는다. 늘 같이 내는 지문은 어디를 눌러도 다 담긴다.
 * 오른쪽의 글은 학생이 볼 모습이다 — 담은 문항이 있으면 그 문항의 표시만 드러낸다(과제를 얼리는 것과 같은 함수).
 * [적용]을 눌러야 걸리고 [취소] · Esc 는 버린다.
 */
import { useMemo, useRef, useState, type RefObject } from "react";

import s from "@/components/check-sheet/checkSheet.module.css";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  ENGLISH_ITEM_DIFFICULTY_LABELS,
  ENGLISH_ITEM_THEMES,
  ENGLISH_PICKED_ITEMS_MAX,
  type EnglishItemRow,
  type EnglishItemSetRow,
} from "@/contracts/englishItem.contract";
import {
  bankItemNumber,
  ENGLISH_READING_UNITS_MAX,
} from "@/contracts/englishReadingBank.contract";
import { useDebounced } from "@/hooks/useDebounced";
import { englishNotice } from "@/lib/english/notice";
import { englishOptionLayout } from "@/lib/english/options";
import type { StoredReadingUnit } from "@/lib/english/reading-bank/store";
import { bankUnitView } from "@/lib/english/reading-bank/unit";
import { splitEnglishUnderline } from "@/lib/english/underline";
import { svgDataUrl } from "@/lib/svgDataUrl";

import EnglishNoticeBox from "../EnglishNotice";
import { Facet } from "../listening/practice-teacher/ItemsFilters";
import i from "../listening/practice-teacher/items.module.css";
import { MoreRows, moveRow } from "../listening/practice-teacher/ItemsList";
import { itemKey } from "../listening/practice-teacher/itemsModel";
import { useItemPages } from "../listening/practice-teacher/useItemPages";
import {
  addBankPicks,
  BANK_FACETS,
  bankQuery,
  givenTogether,
  NO_BANK_FILTERS,
  pickedUnits,
  typesText,
  type BankFacetKey,
  type BankFilters,
} from "./bankPicks";
import { keyText } from "./model";
import t from "./readingTask.module.css";
import { readingErrorText, type ReadingTaskSource } from "./source";
import { useReading } from "./useReading";

export function BankPicker({
  source,
  initial,
  returnFocus,
  onApply,
  onCancel,
}: {
  source: ReadingTaskSource;
  /** 이미 담은 문항 */
  initial: readonly EnglishItemRow[];
  returnFocus: RefObject<HTMLButtonElement | null>;
  onApply: (rows: EnglishItemRow[]) => void;
  onCancel: () => void;
}) {
  const [filters, setFilters] = useState<BankFilters>(NO_BANK_FILTERS);
  const [picks, setPicks] = useState<EnglishItemRow[]>([...initial]);
  /** 지금 담은 것 — [담기]가 문항을 읽는 사이에 고른 것을 옛 목록으로 덮지 않게 */
  const latest = useRef(picks);
  const [opened, setOpened] = useState<string | null>(
    initial[0]?.ref.setId ?? null,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [activeRow, setActiveRow] = useState("");
  const scroll = useRef<HTMLDivElement>(null);

  // 치는 동안에는 읽지 않고, 고르는 칸은 바로 읽는다
  const q = useDebounced(filters.q, 300);
  const query = useMemo(() => bankQuery({ ...filters, q }), [filters, q]);
  const sets = useMemo(() => ({ ...query, view: "sets" as const }), [query]);
  const pages = useItemPages(source, sets, true, 0, readingErrorText);

  const units = pickedUnits(picks);
  const current = opened ?? pages.sets[0]?.setId ?? null;
  const change = (next: BankFilters) => {
    setFilters(next);
    setNotice("");
  };
  const put = (next: EnglishItemRow[], problem = "") => {
    latest.current = next;
    setPicks(next);
    setNotice(problem);
  };
  const add = (rows: readonly EnglishItemRow[]) => {
    const { picks: next, problem } = addBankPicks(latest.current, rows);
    put(next, problem);
  };
  const drop = (gone: (row: EnglishItemRow) => boolean) =>
    put(latest.current.filter((row) => !gone(row)));
  /** 줄의 [담기] — 조건에 맞는 문항을 읽어 담는다. 늘 같이 내는 지문은 조건과 상관없이 다 */
  async function pickSet(set: EnglishItemSetRow) {
    if (units.some(({ setId }) => setId === set.setId))
      return drop(({ ref }) => ref.setId === set.setId);
    setBusy(set.setId);
    try {
      const read = async (from: typeof query) =>
        (
          await source.items({
            ...from,
            view: "items",
            setId: set.setId,
            limit: 100,
          })
        ).items;
      const rows = await read(query);
      add(
        rows.some(givenTogether) && rows.length < set.itemCount
          ? await read({ skill: "reading" })
          : rows,
      );
    } catch (cause) {
      setNotice(readingErrorText(cause));
    } finally {
      setBusy(null);
    }
  }

  const tabRow = pages.sets.some(({ setId }) => setId === activeRow)
    ? activeRow
    : pages.sets[0]?.setId;
  return (
    <PickerDialog
      title="문항 고르기"
      titleAside={
        <span className={i.aside}>
          담은 문항 {picks.length}개 · 지문 {units.length}편
        </span>
      }
      width="wide"
      cancelLabel="취소"
      doneLabel="적용"
      doneDisabled={busy !== null}
      onClose={() => onApply(picks)}
      onCancel={onCancel}
      returnFocus={returnFocus}
      notice={notice || undefined}
      noticeTone="warn"
      footer={
        <span className={s.pickerFoot}>
          담은 차례대로 풉니다 · {ENGLISH_PICKED_ITEMS_MAX}문항, 지문{" "}
          {ENGLISH_READING_UNITS_MAX}편까지
        </span>
      }
    >
      <div className={`${s.root} ${i.board} ${t.bank}`}>
        <form
          role="search"
          aria-label="은행 문항 찾기"
          className={`${i.filters} ${t.bankFilters}`}
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="search"
            className={i.search}
            aria-label="지문 · 소재 · 낱말 · 코드로 찾기"
            placeholder="지문 · 소재 · 낱말 · 코드"
            maxLength={100}
            value={filters.q}
            onChange={(e) => change({ ...filters, q: e.target.value })}
          />
          <label className={i.option}>
            <input
              type="checkbox"
              checked={filters.unused}
              onChange={(e) => change({ ...filters, unused: e.target.checked })}
            />
            <span>과제로 낸 적 없는 것만</span>
          </label>
          {BANK_FACETS.map(([key, title, columns, options]) => (
            <Facet
              key={key}
              title={title}
              columns={columns}
              options={options as readonly (readonly [string, string])[]}
              selected={filters[key]}
              counts={pages.facets?.[key]}
              onToggle={(value) => change(toggle(filters, key, value))}
            />
          ))}
        </form>
        <div className={t.bankMain}>
          <p className={`${i.total} ${t.bankTotal}`} role="status">
            {pages.error
              ? "지문을 읽지 못했습니다."
              : pages.first
                ? "지문을 읽는 중입니다."
                : `지문 ${pages.total.toLocaleString("ko-KR")}편`}
          </p>
          {pages.error ? (
            <div className={i.blank}>
              <p role="alert">{pages.error.message}</p>
              <button type="button" className={i.button} onClick={pages.reload}>
                다시 읽기
              </button>
            </div>
          ) : (
            <div
              ref={scroll}
              className={i.scroll}
              data-stale={(pages.loading && !pages.first) || undefined}
            >
              {pages.sets.length ? (
                <ul
                  className={i.rows}
                  aria-label="은행 지문"
                  onKeyDown={moveRow}
                >
                  {pages.sets.map((set) => (
                    <UnitRow
                      key={set.setId}
                      set={set}
                      current={set.setId === current}
                      picked={
                        units.find(({ setId }) => setId === set.setId)?.rows
                          .length ?? 0
                      }
                      busy={busy !== null}
                      tab={set.setId === tabRow ? 0 : -1}
                      onOpen={() => setOpened(set.setId)}
                      onPick={() => void pickSet(set)}
                      onActive={() => setActiveRow(set.setId)}
                    />
                  ))}
                </ul>
              ) : pages.loading ? null : (
                <p className={i.none}>조건에 맞는 지문이 없습니다.</p>
              )}
              {pages.nextCursor ? (
                <MoreRows
                  root={scroll}
                  loading={pages.loadingMore}
                  error={pages.moreError}
                  onMore={pages.loadMore}
                />
              ) : null}
            </div>
          )}
        </div>
        <section className={t.bankUnit} aria-label="고른 지문">
          {current ? (
            <UnitPanel
              key={current}
              source={source}
              unitId={current}
              picks={picks}
              onAdd={add}
              onDrop={drop}
            />
          ) : (
            <p className={i.none}>지문을 고르면 글과 문항이 보입니다.</p>
          )}
        </section>
      </div>
    </PickerDialog>
  );
}

const toggle = (
  filters: BankFilters,
  key: BankFacetKey,
  value: string,
): BankFilters => ({
  ...filters,
  [key]: filters[key].includes(value)
    ? filters[key].filter((one) => one !== value)
    : [...filters[key], value],
});

function UnitRow({
  set,
  current,
  picked,
  busy,
  tab,
  onOpen,
  onPick,
  onActive,
}: {
  set: EnglishItemSetRow;
  current: boolean;
  /** 이 지문에서 담은 문항 수 */
  picked: number;
  busy: boolean;
  tab: 0 | -1;
  onOpen: () => void;
  onPick: () => void;
  onActive: () => void;
}) {
  // 같은 글로 만든 지문은 제목이 같다 — 유형까지 읽어 주어야 가려진다
  const name = `${set.title}(${typesText(set.types)})`;
  const facts = [
    set.grade,
    set.difficulty
      ? `난이도 ${ENGLISH_ITEM_DIFFICULTY_LABELS[set.difficulty]}`
      : "",
    set.matched < set.itemCount
      ? `${set.matched} / ${set.itemCount}문항`
      : `${set.itemCount}문항`,
    set.assignments ? `과제 ${set.assignments}번` : "",
  ].filter(Boolean);
  return (
    <li
      className={t.bankRow}
      data-row={set.setId}
      data-selected={current || undefined}
      onFocus={onActive}
    >
      <button
        type="button"
        data-col="open"
        tabIndex={tab}
        className={`${i.prompt} ${t.bankName}`}
        aria-current={current || undefined}
        aria-label={`${name} 보기`}
        onClick={onOpen}
      >
        <b>{set.title}</b>
        <span>{typesText(set.types)}</span>
        <span>{facts.join(" · ")}</span>
      </button>
      <button
        type="button"
        data-col="pick"
        tabIndex={tab}
        className={i.box}
        aria-pressed={picked > 0}
        aria-label={picked ? `${name} 빼기` : `${name} ${set.matched}문항 담기`}
        disabled={busy}
        onClick={onPick}
      >
        {picked ? `담음 ${picked}` : "담기"}
      </button>
    </li>
  );
}

function UnitPanel({
  source,
  unitId,
  picks,
  onAdd,
  onDrop,
}: {
  source: ReadingTaskSource;
  unitId: string;
  picks: readonly EnglishItemRow[];
  onAdd: (rows: readonly EnglishItemRow[]) => void;
  onDrop: (gone: (row: EnglishItemRow) => boolean) => void;
}) {
  const read = useReading(unitId, async (signal) => {
    const [unit, page] = await Promise.all([
      source.bankUnit(unitId, signal),
      source.items({ skill: "reading", setId: unitId, limit: 100 }, signal),
    ]);
    return {
      unit,
      rows: [...page.items].sort((a, b) => a.number - b.number),
    };
  });
  if (!read.value)
    return read.error ? (
      <div className={i.blank}>
        <p role="alert">{read.error}</p>
        <button type="button" className={i.button} onClick={read.reload}>
          다시 읽기
        </button>
      </div>
    ) : (
      <p className={i.none}>지문을 읽는 중입니다.</p>
    );
  return (
    <UnitDetail
      {...read.value}
      picked={
        new Set(picks.filter(({ ref }) => ref.setId === unitId).map(itemKey))
      }
      onAdd={onAdd}
      onDrop={onDrop}
    />
  );
}

const numberOf = (row: EnglishItemRow) => bankItemNumber(row.ref.itemId) ?? 0;

function UnitDetail({
  unit: { unit },
  rows,
  picked,
  onAdd,
  onDrop,
}: {
  unit: StoredReadingUnit;
  /** 이 지문의 문항 전부 — 번호 차례 */
  rows: readonly EnglishItemRow[];
  picked: ReadonlySet<string>;
  onAdd: (rows: readonly EnglishItemRow[]) => void;
  onDrop: (gone: (row: EnglishItemRow) => boolean) => void;
}) {
  const together = rows.some(givenTogether);
  const all = unit.slot.questions.map(({ q }) => q);
  const chosen = rows.filter((row) => picked.has(itemKey(row))).map(numberOf);
  const seen = chosen.length ? chosen : all;
  const view = bankUnitView(unit, seen);
  const notice = englishNotice(view.passage);
  // 담지 않은 문항은 저 혼자 낸 모습으로 — 늘 같이 내는 지문은 갈리지 않는다
  const questionOf = (q: number) =>
    (seen.includes(q) ? view : bankUnitView(unit, [q])).questions.find(
      (one) => one.q === q,
    );
  const words =
    rows[0]?.metadata.skill === "reading" ? rows[0].metadata.passage.words : 0;
  return (
    <>
      <header className={i.detailHead}>
        <h3>{unit.title}</h3>
        <p>
          {[
            unit.slot.grade,
            ENGLISH_ITEM_THEMES[unit.slot.theme],
            words ? `${words}낱말` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>
      <article className={t.bankPassage} aria-label="지문">
        {view.figure ? (
          // eslint-disable-next-line @next/next/no-img-element -- 지문에 딸린 도표(SVG 데이터 주소)다
          <img src={svgDataUrl(view.figure)} alt="도표" />
        ) : null}
        {notice ? (
          <EnglishNoticeBox notice={notice} />
        ) : (
          <p>
            <Marked text={view.passage} />
          </p>
        )}
      </article>
      {together ? (
        <p className={t.bankRule}>
          이 지문의 문항 {rows.length}개는 늘 같이 냅니다.
        </p>
      ) : null}
      <ul className={t.bankQuestions} aria-label="문항">
        {rows.map((row) => {
          const question = questionOf(numberOf(row));
          if (!question) return null;
          const on = picked.has(itemKey(row));
          const mine = together ? rows : [row];
          return (
            <li key={itemKey(row)}>
              <label className={i.option}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() =>
                    on
                      ? onDrop((one) =>
                          mine.some((my) => itemKey(my) === itemKey(one)),
                        )
                      : onAdd(mine)
                  }
                />
                <span>
                  {row.type}
                  {row.difficulty
                    ? ` · ${ENGLISH_ITEM_DIFFICULTY_LABELS[row.difficulty]}`
                    : ""}
                </span>
              </label>
              <p className={t.bankPrompt}>
                <Marked text={question.prompt} />
              </p>
              <Options prompt={question.prompt} options={question.options} />
              <p className={t.bankAnswer}>
                <b>정답 {keyText(question.key)}</b> {question.explanation}
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** 밑줄 표기(`<u>`)를 밑줄로 */
function Marked({ text }: { text: string }) {
  return (splitEnglishUnderline(text) ?? [{ text, underline: false }]).map(
    (part, order) =>
      part.underline ? (
        <u key={order}>{part.text}</u>
      ) : (
        <span key={order}>{part.text}</span>
      ),
  );
}

function Options({ prompt, options }: { prompt: string; options: string[] }) {
  const { lines } = englishOptionLayout({ prompt, options });
  // 번호뿐인 보기는 글 속 자리를 고르는 것이라 줄로 적지 않는다
  return lines.some(({ text }) => text) ? (
    <ol className={t.bankOptions}>
      {lines.map(({ mark, text }) => (
        <li key={mark}>
          <span>{mark}</span>
          <span>{text}</span>
        </li>
      ))}
    </ol>
  ) : null;
}
