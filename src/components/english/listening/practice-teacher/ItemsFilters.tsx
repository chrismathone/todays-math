"use client";

/**
 * «듣기 문항»의 거르기 칸 — 개수를 보고 고른다. 칸 안은 «또는», 칸끼리는 «그리고»(2026-12-22).
 * 넓은 화면에서는 왼쪽 칸, 태블릿 · 폰에서는 창 안에 같은 것이 선다.
 */
import { useId, useState } from "react";
import type { EnglishItemPage } from "@/contracts/englishItem.contract";
import {
  ABILITY_OPTIONS,
  DIFFICULTY_OPTIONS,
  GRADE_OPTIONS,
  LENGTH_BANDS,
  ORIGIN_OPTIONS,
  ROUND_OPTIONS,
  SPEED_BANDS,
  THEME_OPTIONS,
  TYPE_OPTIONS,
  toggleFilter,
  type ItemFilters,
  type LengthBand,
  type ManyKey,
  type SpeedBand,
} from "./itemsModel";
import s from "./items.module.css";

type Facets = EnglishItemPage["facets"];

/** 거르기의 한 칸 — 지문 은행의 «문항 고르기»도 쓴다 */
export function Facet<V extends string | number>({
  title,
  options,
  selected,
  counts,
  columns,
  onToggle,
}: {
  title: string;
  options: readonly (readonly [V, string])[];
  selected: readonly V[];
  /** 없으면 개수를 적지 않고 다 고를 수 있다(아직 읽는 중) */
  counts?: Record<string, number> | null;
  columns: 1 | 2 | 3;
  onToggle: (value: V) => void;
}) {
  return (
    <fieldset className={s.facet}>
      <legend>{title}</legend>
      <div className={s.options} data-columns={columns}>
        {options.map(([value, label]) => {
          const on = selected.includes(value);
          const count = counts ? (counts[String(value)] ?? 0) : null;
          return (
            <label key={value} className={s.option}>
              <input
                type="checkbox"
                checked={on}
                disabled={count === 0 && !on}
                onChange={() => onToggle(value)}
              />
              <span>{label}</span>
              {count === null ? null : <em>{count.toLocaleString("ko-KR")}</em>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ItemsFilters({
  filters,
  facets,
  onChange,
}: {
  filters: ItemFilters;
  facets: Facets | null;
  onChange: (filters: ItemFilters) => void;
}) {
  const id = useId();
  const extra =
    filters.years.length +
    filters.rounds.length +
    filters.abilities.length +
    [filters.speed, filters.length, filters.unused, filters.mine].filter(
      Boolean,
    ).length;
  const [open, setOpen] = useState(extra > 0);
  const toggle =
    <K extends ManyKey>(key: K) =>
    (value: ItemFilters[K][number]) =>
      onChange(toggleFilter(filters, key, value));
  const years = [
    ...new Set([
      ...Object.keys(facets?.years ?? {}).map(Number),
      ...filters.years,
    ]),
  ].sort((a, b) => b - a);
  // «유형 미분류»는 있을 때만 보인다
  const types = TYPE_OPTIONS.filter(
    ([type]) =>
      type !== "unknown" ||
      !!facets?.types.unknown ||
      filters.types.includes("unknown"),
  );
  return (
    <form
      role="search"
      aria-label="듣기 문항 찾기"
      className={s.filters}
      onSubmit={(e) => e.preventDefault()}
    >
      <input
        type="search"
        className={s.search}
        aria-label="발문 · 묶음 · 소재 · 낱말 · 코드로 찾기"
        placeholder="발문 · 소재 · 낱말 · 코드"
        maxLength={100}
        value={filters.q}
        onChange={(e) => onChange({ ...filters, q: e.target.value })}
      />
      <Facet
        title="출처"
        columns={1}
        options={ORIGIN_OPTIONS}
        selected={filters.origins}
        counts={facets?.origins}
        onToggle={toggle("origins")}
      />
      <Facet
        title="학년"
        columns={2}
        options={GRADE_OPTIONS}
        selected={filters.grades}
        counts={facets?.grades}
        onToggle={toggle("grades")}
      />
      <Facet
        title="난이도"
        columns={3}
        options={DIFFICULTY_OPTIONS}
        selected={filters.difficulties}
        counts={facets?.difficulties}
        onToggle={toggle("difficulties")}
      />
      <Facet
        title="유형"
        columns={2}
        options={types}
        selected={filters.types}
        counts={facets?.types}
        onToggle={toggle("types")}
      />
      <Facet
        title="소재"
        columns={1}
        options={THEME_OPTIONS}
        selected={filters.themes}
        counts={facets?.themes}
        onToggle={toggle("themes")}
      />
      <button
        type="button"
        className={s.box}
        aria-expanded={open}
        aria-controls={`${id}-more`}
        onClick={() => setOpen(!open)}
      >
        {open ? "간단히" : "더 보기"}
        {extra ? ` · ${extra}` : ""}
      </button>
      <div id={`${id}-more`} className={s.more} hidden={!open}>
        {years.length ? (
          <Facet
            title="해"
            columns={2}
            options={years.map((y) => [y, String(y)] as const)}
            selected={filters.years}
            counts={facets?.years}
            onToggle={toggle("years")}
          />
        ) : null}
        <Facet
          title="회"
          columns={2}
          options={ROUND_OPTIONS}
          selected={filters.rounds}
          counts={facets?.rounds}
          onToggle={toggle("rounds")}
        />
        <Facet
          title="평가 요소"
          columns={1}
          options={ABILITY_OPTIONS}
          selected={filters.abilities}
          counts={facets?.abilities}
          onToggle={toggle("abilities")}
        />
        <label className={s.band}>
          <span>빠르기</span>
          <select
            value={filters.speed ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                speed: (e.target.value || null) as SpeedBand | null,
              })
            }
          >
            <option value="">모두</option>
            {Object.entries(SPEED_BANDS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {filters.speed ? (
          <p className={s.note} role="status">
            빠르기를 잰 문항만 나옵니다. 실제 기출은 재지 않았습니다.
          </p>
        ) : null}
        <label className={s.band}>
          <span>길이</span>
          <select
            value={filters.length ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                length: (e.target.value || null) as LengthBand | null,
              })
            }
          >
            <option value="">모두</option>
            {Object.entries(LENGTH_BANDS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className={s.options} data-columns={1}>
          <label className={s.option}>
            <input
              type="checkbox"
              checked={filters.unused}
              onChange={(e) =>
                onChange({ ...filters, unused: e.target.checked })
              }
            />
            <span>과제로 낸 적 없는 것만</span>
          </label>
          <label className={s.option}>
            <input
              type="checkbox"
              checked={filters.mine}
              onChange={(e) => onChange({ ...filters, mine: e.target.checked })}
            />
            <span>내 것만</span>
          </label>
        </div>
      </div>
    </form>
  );
}
