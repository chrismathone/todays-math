import {
  DEFAULT_TEXTBOOK_THEME,
  themeAccentFamily,
  themeBubbleEdge,
  type TextbookTheme,
} from "@/contracts/textbookQuickCreateLayout.contract";

/**
 * 사용자 지면 색(교재 만들기 «구성 확인», 원장님 확정 2026-12-08 E안).
 *
 * 블록 CSS 는 칸마다 변수를 읽고(기본값은 지금 색), 교재에 저장된 색이 있으면 쪽(`article.tb-paper`)이
 * 그 변수를 인라인으로 덮어쓴다. 기본과 같은 칸은 내보내지 않는다 — 색을 고르지 않은 교재의 지면은 한 바이트도 안 바뀐다.
 *
 * 강조는 단계마다 다시 정의되는 `--tb-accent` 갈래(editorialCss · recoveryFrameCss …)를 덮어야 해서, 강조를 고른 쪽에만
 * `data-tb-theme~="accent"` 를 달고 그 아래 모든 요소에서 `!important` 로 갈래를 바꾼다. 색만 바꾼다 — 크기 · 여백은 그대로다.
 * 칸 이름은 형식 갈래(강의형 · 개념서형 `--tb-format-*`)의 칸도 같이 채운다.
 */
export const TEXTBOOK_THEME_CSS = `:is(.tb-paper,.tb-measure)[data-tb-theme~="accent"],:is(.tb-paper,.tb-measure)[data-tb-theme~="accent"] *{--tb-accent:var(--tb-theme-accent)!important;--tb-dark:var(--tb-theme-dark)!important;--tb-soft:var(--tb-theme-soft)!important;--tb-light:var(--tb-theme-light)!important;--tb-signal:var(--tb-theme-signal)!important;--tb-format-accent:var(--tb-theme-accent)!important}`;

/** The custom properties a theme sets, slot by slot, only where it differs from today's page. */
export function textbookThemeVariables(theme: TextbookTheme | undefined): {
  accent: boolean;
  variables: [string, string][];
} {
  const variables: [string, string][] = [];
  if (!theme) return { accent: false, variables };
  const differs = (slot: keyof TextbookTheme) =>
    theme[slot] !== DEFAULT_TEXTBOOK_THEME[slot];
  const accent = differs("accent");
  if (accent) {
    const family = themeAccentFamily(theme.accent);
    variables.push(
      ["--tb-theme-accent", family.accent],
      ["--tb-theme-dark", family.dark],
      ["--tb-theme-soft", family.soft],
      ["--tb-theme-light", family.light],
      ["--tb-theme-signal", family.signal],
    );
  }
  for (const slot of ["student1", "student2"] as const)
    if (differs(slot)) {
      const edge = themeBubbleEdge(slot, theme[slot]);
      variables.push(
        [`--tb-${slot}-bubble`, theme[slot]],
        [`--tb-${slot}-line`, edge],
      );
      if (slot === "student2")
        variables.push(["--tb-format-student2-bubble", theme[slot]]);
      variables.push([`--tb-format-${slot}-line`, edge]);
    }
  if (differs("teacher"))
    variables.push(
      ["--tb-teacher-bubble", theme.teacher],
      ["--tb-teacher-line", themeBubbleEdge("teacher", theme.teacher)],
    );
  if (differs("board"))
    variables.push(
      ["--tb-board-bg", theme.board],
      ["--tb-format-board-bg", theme.board],
    );
  // The default concept box is the default accent's soft panel: a new accent repaints it too,
  // with the colour the slot shows, never a shade the user did not see.
  if (differs("conceptBox") || accent)
    variables.push(
      ["--tb-concept-box", theme.conceptBox],
      ["--tb-format-definition", theme.conceptBox],
    );
  return { accent, variables };
}

/** Attributes for a page or measure root: `""` without a theme or with today's colours. */
export function textbookThemeAttributes(
  theme: TextbookTheme | undefined,
): string {
  const { accent, variables } = textbookThemeVariables(theme);
  if (!variables.length) return "";
  if (variables.some(([, value]) => !/^#[0-9a-f]{6}$/.test(value)))
    throw new Error("지면 색 값이 올바르지 않습니다.");
  // Values are validated `#rrggbb` (textbookThemeSchema); names are fixed above.
  return `${accent ? ' data-tb-theme="accent"' : ""} style="${variables
    .map(([name, value]) => `${name}:${value}`)
    .join(";")}"`;
}
