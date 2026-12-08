"use client";

import { useId, useRef, type ReactNode, type Ref } from "react";
import type { StoredLibraryKind } from "@/contracts/privateWorkspace.contract";
import { DOCUMENT_KINDS } from "@/contracts/privateWorkspace.contract";
import {
  SHEET_TAGS,
  TAGGABLE_DOCUMENT_KINDS,
  type SheetTag,
} from "@/contracts/sheetTag.contract";
import s from "./PrivateLibrary.module.css";

/**
 * 내 자료의 거르기 줄 — 원장님 2026-10-21 «상단 정렬하자. 드랍다운으로 스타일 맞춰서 깔끔하게» ·
 * «행을 너무 많이 써서 공간낭비함». Wire C(드롭다운 넷 → 찾기 → 새로고침 · 결과 수) · Hi-fi H4(한 띠로 잇기) ·
 * 이름은 칸 안에 작게 · 차례는 종류 · 태그 · 보기 · 정렬(05 §8.26). 시안은 `/dev/library-filters-hifi`.
 *
 * 값과 수는 부모(`PrivateLibrary`)가 쥐고 센다 — 이 줄은 보이고 고른 것을 올려 보낼 뿐이다.
 */

/** 종류 값 — 저장본 종류 또는 과목 쪽이 더한 종류(영어 «AI 제작 세트» 같은 `extra.kind.id`). */
export type LibraryKindFilter = StoredLibraryKind | "all" | (string & {});
/** null 은 «태그 전체», "none" 은 «태그 없음»(시험지 · 연산 연습지 가운데 태그가 없는 것). */
export type LibraryTagFilter = SheetTag | "none" | null;
/**
 * ④ 보기 범위(Codex 합의 (가)) — 고를 때마다 도착할 범위를 고른다. 이전 범위는 기억하지 않는다.
 * all = 학원 자료 전체(내 자료 + 동료 공개) · mine = 내 자료만 · working = 내 작업 중만(학원 소속이면 내 자료만 받아 온다).
 */
export type LibraryScope = "all" | "mine" | "working";
export type LibrarySort = "newest" | "name" | "count";

const tagName = (tag: SheetTag | "none") =>
  tag === "none" ? "태그 없음" : tag;
/**
 * 태그가 붙는 종류와 그 까닭 글 — 수학은 시험지 · 연산 연습지(기본), 영어는 시험지 하나(과목 쪽이 넘긴다).
 * `only` 는 태그 없는 종류를 고르고 기억한 태그도 없을 때 꺼진 칸에 보이는 글, `note` 는 그 까닭.
 */
export type LibraryTagScope = {
  kinds: readonly string[];
  only: string;
  note: string;
};
const MATH_TAG_SCOPE: LibraryTagScope = {
  kinds: TAGGABLE_DOCUMENT_KINDS,
  only: "시험지 · 연산만",
  note: "태그는 시험지 · 연산 연습지에만 있습니다.",
};
/**
 * 기억한 태그가 쉬는 칸의 설명 — 닫힌 select 는 화살표 하나에도 값이 바뀌어(Windows) «태그 풀기»가 곧바로 일어나므로
 * 칸이 꺼지는 것을 바뀌기 전에 읽히게 한다(Codex 구현 검토 · WCAG 3.2.2).
 */
const pausedReason = (note: string) =>
  `${note} 그 종류를 고르면 다시 걸립니다. «태그 풀기»를 고르면 태그를 지우고 이 칸은 꺼집니다. 초점은 자료 종류 칸으로 옮겨 갑니다.`;
/**
 * 과목 쪽이 더한 좁히기 칸 하나(영어 «시험») — 값이 붙은 줄만 남긴다. `section` 으로 묶어(학교) 보인다.
 */
export type LibraryGroupFilter = {
  name: string;
  options: readonly { id: string; label: string; section?: string }[];
  counts: Partial<Record<string, number>>;
  value: string;
  onChange: (value: string) => void;
};

/**
 * 드롭다운 한 칸 — 넷이 이 하나를 쓴다(정렬과 같은 칸 · 새 킷 없음). 이름은 칸 안 왼쪽에 작게 보이고(aria-hidden),
 * 읽는 이름은 select 의 aria-label 이다. 이름을 누르면 그대로 드롭다운이 열린다(이름은 누름을 통과시킨다).
 */
function FilterSelect({
  name,
  label,
  value,
  onChange,
  active = false,
  paused = false,
  disabled = false,
  describedBy,
  title,
  selectRef,
  children,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** 기본값이 아닌 거르기가 걸린 칸 — 코발트 밑줄 */
  active?: boolean;
  /** 태그 없는 종류에서 기억만 하고 안 걸린 태그 칸 */
  paused?: boolean;
  disabled?: boolean;
  describedBy?: string;
  title?: string;
  selectRef?: Ref<HTMLSelectElement>;
  children: ReactNode;
}) {
  return (
    <span
      className={s.filterField}
      data-active={active || undefined}
      data-paused={paused || undefined}
    >
      <span className={s.filterName} aria-hidden="true">
        {name}
      </span>
      <select
        ref={selectRef}
        aria-label={label}
        aria-describedby={describedBy}
        title={title}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
    </span>
  );
}

export type LibraryFilterBarProps = {
  /** 고를 종류 — 수학 내 시험지는 넷(기본), 영어 «내 시험지»는 영어 둘 + AI 제작 세트(2026-12-09). */
  kinds?: readonly { id: string; label: string }[];
  /** 태그가 붙는 종류 · 까닭 글 — 기본은 수학(시험지 · 연산 연습지). */
  tagScope?: LibraryTagScope;
  /** 과목 쪽이 더한 좁히기 칸(영어 «시험») — 종류 칸 다음에 선다. 없으면 칸 넷 그대로. */
  group?: LibraryGroupFilter;
  /** 종류 칸 안 «담은 곳» 묶음 — 값은 부모가 종류 값과 가르게 지어 넘긴다(`from:bank` 등). 비면 묶음이 없다. */
  origins?: readonly { id: string; label: string; count: number }[];
  kind: LibraryKindFilter;
  onKindChange: (kind: LibraryKindFilter) => void;
  allCount: number;
  kindCounts: Partial<Record<string, number>>;
  /** 고른 태그 — 태그 없는 종류에서는 기억만 하고 걸리지 않는다(«· 미적용»). */
  tag: LibraryTagFilter;
  onTagChange: (tag: LibraryTagFilter) => void;
  tagCounts: Record<SheetTag, number>;
  noneCount: number;
  scope: LibraryScope;
  onScopeChange: (scope: LibraryScope) => void;
  /** 학원 소속 — «학원 자료 전체 · 내 자료만»이 있다. 아니면 «내 자료 전체»뿐(늘 내 자료만 받아 온다). */
  branch: boolean;
  /** 지금 검색 · 종류 · 걸린 태그에 맞는 내 작업 중 자료 수 */
  workingCount: number;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
  query: string;
  onQueryChange: (query: string) => void;
  loading: boolean;
  onRefresh: () => void;
  /** 받아 온 자료 수 */
  total: number;
  /** 거른 뒤 남은 수 */
  shown: number;
  /** 거르기 · 찾기가 하나라도 걸렸나 — 걸리면 «16개 중 3개» */
  filtered: boolean;
};

export default function LibraryFilterBar({
  kinds = DOCUMENT_KINDS,
  tagScope = MATH_TAG_SCOPE,
  group,
  origins = [],
  kind,
  onKindChange,
  allCount,
  kindCounts,
  tag,
  onTagChange,
  tagCounts,
  noneCount,
  scope,
  onScopeChange,
  branch,
  workingCount,
  sort,
  onSortChange,
  query,
  onQueryChange,
  loading,
  onRefresh,
  total,
  shown,
  filtered,
}: LibraryFilterBarProps) {
  const kindSelect = useRef<HTMLSelectElement>(null);
  const reasonId = useId();
  // «담은 곳»을 고르면 종류는 전체로 본다 — 태그 거름은 쉬지 않는다
  const tagRests =
    kind !== "all" &&
    !origins.some((origin) => origin.id === kind) &&
    !tagScope.kinds.includes(kind);
  const reason = tag ? pausedReason(tagScope.note) : tagScope.note;
  const sections = group
    ? [...new Set(group.options.map((option) => option.section ?? ""))]
    : [];
  const groupOption = (option: { id: string; label: string }) => (
    <option key={option.id} value={option.id}>
      {option.label} ({group?.counts[option.id] ?? 0})
    </option>
  );
  return (
    <div className={s.filterBar} role="group" aria-label="자료 거르기">
      <div className={s.filterSelects} data-fields={group ? 5 : undefined}>
        <FilterSelect
          name="종류"
          label="자료 종류"
          selectRef={kindSelect}
          active={kind !== "all"}
          value={kind}
          onChange={(value) => onKindChange(value as LibraryKindFilter)}
        >
          <option value="all">전체 자료 ({allCount})</option>
          {kinds.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.label} ({kindCounts[entry.id] ?? 0})
            </option>
          ))}
          {origins.length > 0 && (
            // «어디서 담아 만들었나»(원장님 2026-12-09) — 같은 종류 칸 안의 묶음 하나
            <optgroup label="담은 곳">
              {origins.map((origin) => (
                <option key={origin.id} value={origin.id}>
                  {origin.label}에서 ({origin.count})
                </option>
              ))}
            </optgroup>
          )}
        </FilterSelect>
        {group && (
          <FilterSelect
            name={group.name}
            label={group.name}
            active={group.value !== ""}
            value={group.value}
            onChange={group.onChange}
          >
            <option value="">모든 {group.name}</option>
            {sections.map((section) =>
              section ? (
                <optgroup key={section} label={section}>
                  {group.options
                    .filter((option) => option.section === section)
                    .map(groupOption)}
                </optgroup>
              ) : (
                group.options
                  .filter((option) => !option.section)
                  .map(groupOption)
              ),
            )}
          </FilterSelect>
        )}
        {tagRests ? (
          // 태그 없는 종류 — 고른 태그가 있으면 «숙제 · 미적용», 열면 «태그 풀기». 없으면 칸 글이 곧 까닭인
          // «시험지 · 연산만»으로 꺼진다(꺼진 칸은 Tab 이 안 닿아 숨은 설명만으로는 까닭이 안 보인다).
          // 풀면 칸이 꺼지므로 초점은 그 칸을 꺼지게 한 종류 칸으로 옮긴다.
          <FilterSelect
            name="태그"
            label="태그"
            paused={Boolean(tag)}
            value="paused"
            disabled={!tag}
            describedBy={reasonId}
            title={reason}
            onChange={(value) => {
              if (value !== "") return;
              onTagChange(null);
              kindSelect.current?.focus();
            }}
          >
            <option value="paused" disabled={Boolean(tag)}>
              {tag ? `${tagName(tag)} · 미적용` : tagScope.only}
            </option>
            {tag && <option value="">태그 풀기</option>}
          </FilterSelect>
        ) : (
          <FilterSelect
            name="태그"
            label="태그"
            active={tag !== null}
            value={tag ?? ""}
            onChange={(value) =>
              onTagChange((value || null) as LibraryTagFilter)
            }
          >
            <option value="">태그 전체</option>
            {SHEET_TAGS.map((entry) => (
              <option key={entry} value={entry}>
                {entry} ({tagCounts[entry]})
              </option>
            ))}
            <hr />
            <option value="none">태그 없음 ({noneCount})</option>
          </FilterSelect>
        )}
        <FilterSelect
          name="보기"
          label="보기 범위"
          active={scope !== "all"}
          value={scope}
          onChange={(value) => onScopeChange(value as LibraryScope)}
        >
          <option value="all">
            {branch ? "학원 자료 전체" : "내 자료 전체"}
          </option>
          {branch && <option value="mine">내 자료만</option>}
          <option value="working">내 작업 중만 ({workingCount})</option>
        </FilterSelect>
        <FilterSelect
          name="정렬"
          label="자료 정렬"
          value={sort}
          onChange={(value) => onSortChange(value as LibrarySort)}
        >
          <option value="newest">최근 수정순</option>
          <option value="name">이름순</option>
          <option value="count">문항 많은순</option>
        </FilterSelect>
      </div>
      <div className={s.filterFind}>
        <input
          type="search"
          className={s.filterSearch}
          aria-label="저장한 자료 검색"
          placeholder="자료 이름으로 찾기"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        <span className={s.filterEnd}>
          <button type="button" onClick={onRefresh} disabled={loading}>
            새로고침
          </button>
          <p className={s.filterCount} role="status">
            {filtered ? (
              <>
                {total}개 중 <strong>{shown}</strong>개
              </>
            ) : (
              <>
                <strong>{total}</strong>개
              </>
            )}
          </p>
        </span>
      </div>
      {/* 태그 칸의 까닭 — 칸 묶음 밖에 둔다(2 × 2 의 `:nth-child` 모서리를 흐트리지 않게). */}
      <span id={reasonId} hidden>
        {reason}
      </span>
    </div>
  );
}
