"use client";

/**
 * 총평 템플릿 편집기 — 테마 + 블록 구성(on/off · 순서 · variant).
 *
 * ⚠️ 저장 위치를 모르는 **controlled 컴포넌트**다.
 * value/onChange 만 다루고 localStorage·DB·API 를 직접 건드리지 않는다.
 * 덕분에 저장소를 바꿔도(로컬 → DB) 이 파일은 그대로 재사용된다.
 *
 * 오늘수학(ea-commentary): 차례 · 문구 · 판정은 mathlab 그대로, 틀(면 · 선 · 강조색 · 단추 · 아이콘)만 오늘의수학이다.
 */

import { useRef } from "react";
import Icon from "@/components/unified/WorkspaceIcon";
import { useReorder } from "@/components/reorder/useReorder";
import type {
  BlockAvailabilityInput,
  CommentaryTemplateConfig,
  TemplateBlockConfig,
} from "@/lib/exam-analysis/blocks/types";
import { DEFAULT_TEMPLATE } from "@/lib/exam-analysis/blocks/default-template";
import { COMMENTARY_THEMES } from "@/lib/exam-analysis/commentary-themes";
import {
  COMMENTARY_LAYOUTS,
  LAYOUT_GROUPS,
  VIZ_LABELS,
} from "@/lib/exam-analysis/commentary-layouts";
import { COMMENTARY_COPIES } from "@/lib/exam-analysis/commentary-copy";
import {
  COMMENTARY_PRESETS,
  presetToConfig,
  AUDIENCE_LABELS,
} from "@/lib/exam-analysis/commentary-presets";
import { getBlockDef } from "./registry";
import { normalizeTemplate } from "./resolve";
import t from "./TemplateEditor.module.css";

interface Props {
  value: CommentaryTemplateConfig;
  onChange: (next: CommentaryTemplateConfig) => void;
  /**
   * available() 판정용 — 데이터가 없는 블록은 비활성 표시.
   * 렌더가 받는 것과 **같은 입력**이어야 편집기의 "데이터 없음" 표시가 실제 결과와 일치한다.
   */
  input: BlockAvailabilityInput;
}

export function TemplateEditor({ value, onChange, input }: Props) {
  const config = normalizeTemplate(value);
  const blocksRef = useRef<HTMLUListElement>(null);

  const patchBlocks = (blocks: TemplateBlockConfig[]) =>
    onChange({ ...config, blocks });

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= config.blocks.length) return;
    const next = [...config.blocks];
    next.splice(to, 0, next.splice(from, 1)[0]);
    patchBlocks(next);
  };

  const defAt = (idx: number) => {
    const block = config.blocks[idx];
    return block ? getBlockDef(block.id) : undefined;
  };
  const lockedAt = (idx: number) => !!defAt(idx)?.locked;
  /*
   * 블록 순서 끌기 — 순서 바꾸기 공용 끌기(`useReorder`, 원장님 2026-12-08 «끌어 옮기기 방식이 두 가지 남았다 —
   * 하나로 합쳐»). 끄는 것은 블록 앞의 손잡이 하나(D-30), 놓을 자리는 블록의 반으로 앞 · 뒤, 키보드는 Alt+↑ ↓.
   * 고정 블록(헤더 · 푸터)은 끌지 않고, 그 자리로도 옮기지 않는다.
   */
  const reorder = useReorder({
    axis: "y",
    count: config.blocks.length,
    root: blocksRef,
    canDrag: (idx) => !lockedAt(idx),
    canDrop: ({ to }) => !lockedAt(to),
    label: (idx) => defAt(idx)?.label ?? "블록",
    onMove: ({ from, to }) => move(from, to),
  });

  const toggle = (idx: number) => {
    const next = [...config.blocks];
    next[idx] = { ...next[idx], enabled: !next[idx].enabled };
    patchBlocks(next);
  };

  const setVariant = (idx: number, variant: string) => {
    const next = [...config.blocks];
    next[idx] = { ...next[idx], variant };
    patchBlocks(next);
  };

  const enabledCount = config.blocks.filter((b) => {
    const def = getBlockDef(b.id);
    return b.enabled && def?.available(input);
  }).length;

  // 지금 구성이 어떤 프리셋과 정확히 같은지 — 사용자가 "여기서 뭘 건드렸나"를 알 수 있게.
  // 저장된 id 를 믿지 않고 실제 구성을 비교하므로 항상 화면과 일치한다.
  // ⚠️ 양쪽 모두 normalizeTemplate 을 거쳐야 한다. config 는 정규화 결과(레지스트리 전 블록)인데
  //    presetToConfig 는 기본 템플릿 + 델타만 내므로, 정규화 없이 비교하면 블록 수부터 달라
  //    **어떤 프리셋도 영원히 '선택됨'으로 표시되지 않는다.**
  const configJson = JSON.stringify(config);
  const activePresetId =
    COMMENTARY_PRESETS.find(
      (p) =>
        JSON.stringify(normalizeTemplate(presetToConfig(p))) === configJson,
    )?.id ?? null;

  return (
    <div className={t.editor}>
      {/* ── 프리셋 — 레이아웃·테마·문체·블록 구성을 한 묶음으로 적용. 아래 축들의 상위 개념이라 맨 위. ── */}
      <section>
        <div className={t.head}>
          <h4>
            프리셋{" "}
            <span className={t.count}>({COMMENTARY_PRESETS.length}종)</span>
          </h4>
          <span className={t.hint}>
            {activePresetId ? "아래 축을 바꾸면 해제됩니다" : "직접 구성 중"}
          </span>
        </div>
        <div className={t.grid}>
          {COMMENTARY_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(presetToConfig(preset))}
                title={preset.hint}
                className={t.choice}
                aria-pressed={active}
              >
                <span className={t.labelRow}>
                  <span className={t.label}>{preset.label}</span>
                  <span className={t.audience}>
                    {AUDIENCE_LABELS[preset.audience]}
                  </span>
                </span>
                <span className={t.desc}>{preset.hint}</span>
              </button>
            );
          })}
        </div>
      </section>
      {/* ── 레이아웃(골격) — 결과물 인상을 가장 크게 바꾸는 축이라 맨 위.
             25종이라 평면 나열이 불가능 → 그룹으로 묶는다. ── */}
      <section>
        <div className={t.head}>
          <h4>
            레이아웃{" "}
            <span className={t.count}>({COMMENTARY_LAYOUTS.length}종)</span>
          </h4>
          <span className={t.hint}>지면 골격·활자가 바뀝니다</span>
        </div>
        <div className={t.groups}>
          {LAYOUT_GROUPS.map((group) => (
            <div key={group}>
              <div className={t.group}>{group}</div>
              <div className={t.grid}>
                {COMMENTARY_LAYOUTS.filter((l) => l.group === group).map(
                  (layout) => {
                    const active = config.layoutId === layout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() =>
                          onChange({ ...config, layoutId: layout.id })
                        }
                        title={`${layout.description}
${layout.traits}`}
                        className={t.choice}
                        aria-pressed={active}
                      >
                        <span className={t.label}>{layout.label}</span>
                        <span className={t.desc}>
                          {layout.traits} · {VIZ_LABELS[layout.viz]}
                        </span>
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 문체 — 지면에 박히는 고정 문구(섹션 제목·안내문·작성자 표기) ── */}
      <section>
        <div className={t.head}>
          <h4>문체</h4>
          <span className={t.hint}>고정 문구가 바뀝니다</span>
        </div>
        <div className={t.grid}>
          {COMMENTARY_COPIES.map((c) => {
            const active = config.copyId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onChange({ ...config, copyId: c.id })}
                title={c.description}
                className={t.choice}
                aria-pressed={active}
              >
                <span className={t.label}>{c.label}</span>
                <span className={t.desc}>{c.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 테마 ── */}
      <section>
        <div className={t.head}>
          <h4>테마</h4>
          <span className={t.hint}>색 팔레트만 바뀝니다</span>
        </div>
        <div className={t.grid}>
          {COMMENTARY_THEMES.map((theme) => {
            const active = config.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onChange({ ...config, themeId: theme.id })}
                className={t.choice}
                aria-pressed={active}
                data-swatch
              >
                <span className={t.swatch} aria-hidden="true">
                  {[
                    theme.colors.surfaceDark,
                    theme.colors.accent,
                    theme.colors.gold,
                  ].map((c, i) => (
                    <span key={i} style={{ background: c }} />
                  ))}
                </span>
                <span className={t.choiceText}>
                  <span className={t.label}>{theme.label}</span>
                  <span className={t.desc}>{theme.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 블록 ── */}
      <section>
        <div className={t.head}>
          <h4>
            블록 <span className={t.count}>({enabledCount}개 표시)</span>
          </h4>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_TEMPLATE)}
            className={t.reset}
          >
            <Icon name="undo" size={12} />
            기본값
          </button>
        </div>

        <ul className={t.blocks} ref={blocksRef}>
          {config.blocks.map((bc, idx) => {
            const def = getBlockDef(bc.id);
            if (!def) return null;
            const hasData = def.available(input);
            const locked = !!def.locked;
            const dimmed = !hasData || !bc.enabled;

            return (
              <li
                key={bc.id}
                className={t.block}
                {...reorder.itemProps(idx)}
              >
                {/* 끄는 손잡이 — 고정 블록은 손잡이 대신 표지만 */}
                {locked ? (
                  <span
                    className={t.grip}
                    data-locked
                    title="고정 블록입니다"
                    aria-hidden="true"
                  >
                    <Icon name="menu" size={14} />
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-label={`${def.label} 끌어서 옮기기`}
                    title="끌어서 옮기기 · Alt+↑ ↓"
                    {...reorder.handleProps(idx, { className: t.grip })}
                  >
                    <Icon name="menu" size={14} />
                  </button>
                )}

                {/* on/off */}
                <input
                  type="checkbox"
                  checked={bc.enabled && hasData}
                  disabled={locked || !hasData}
                  onChange={() => toggle(idx)}
                  className={t.toggle}
                  aria-label={`${def.label} 표시`}
                  title={
                    locked
                      ? "끌 수 없는 블록입니다"
                      : !hasData
                        ? "이 분석본에 해당 데이터가 없습니다"
                        : undefined
                  }
                />

                {/* 라벨 */}
                <span className={t.blockText}>
                  <span
                    className={t.blockLabel}
                    data-dimmed={dimmed || undefined}
                  >
                    {def.label}
                    {locked && <span className={t.tag}>고정</span>}
                    {!hasData && (
                      <span className={t.tag} data-tone="warning">
                        데이터 없음
                      </span>
                    )}
                  </span>
                  {def.description && (
                    <span className={t.desc}>{def.description}</span>
                  )}
                </span>

                {/* variant */}
                {def.variants.length > 1 && (
                  <select
                    value={bc.variant}
                    disabled={!hasData || !bc.enabled}
                    onChange={(e) => setVariant(idx, e.target.value)}
                    title={def.variants.find((v) => v.id === bc.variant)?.hint}
                    className={t.variant}
                    aria-label={`${def.label} 표현`}
                  >
                    {def.variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                )}

                {/* 순서 (드래그가 어려운 환경 대비) */}
                {!locked && (
                  <span className={t.order}>
                    <button
                      type="button"
                      onClick={() => move(idx, idx - 1)}
                      disabled={idx === 0}
                      className={t.orderBtn}
                      title="위로"
                      aria-label={`${def.label} 위로`}
                    >
                      <span className={t.up}>
                        <Icon name="down" size={12} />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, idx + 1)}
                      disabled={idx === config.blocks.length - 1}
                      className={t.orderBtn}
                      title="아래로"
                      aria-label={`${def.label} 아래로`}
                    >
                      <Icon name="down" size={12} />
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {reorder.overlay}
      </section>
    </div>
  );
}

/** 편집기 하단 액션 (저장/취소) — 저장 주체는 부모가 결정 */
export function TemplateEditorActions({
  onSave,
  onCancel,
  saving,
  dirty,
}: {
  onSave: () => void;
  onCancel: () => void;
  saving?: boolean;
  dirty?: boolean;
}) {
  return (
    <div className={t.actions}>
      <button
        type="button"
        className={t.cancel}
        onClick={onCancel}
        disabled={saving}
      >
        취소
      </button>
      <button
        type="button"
        className={t.save}
        onClick={onSave}
        disabled={saving || !dirty}
      >
        {saving ? "저장 중" : "저장"}
      </button>
    </div>
  );
}
